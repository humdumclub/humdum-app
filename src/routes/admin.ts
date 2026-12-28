// Admin: beta invite codes and a few headline numbers. Admins are listed in ADMIN_EMAILS.
import { Hono } from "hono";
import { z } from "zod";
import type { AppVars, Env } from "../env";
import { DAY_MS, isEmail, newBetaCode, newId, normaliseEmail, sha256 } from "../lib/util";
import { nightly } from "../nightly";
import { requireAdmin } from "./guards";

export const admin = new Hono<{ Bindings: Env; Variables: AppVars }>();
admin.use("*", requireAdmin);

/** List invites, newest first. Codes are never shown again after creation. */
admin.get("/invites", async (c) => {
  const { results } = await c.env.DB.prepare(
    `select id, note, email, created_at as createdAt, expires_at as expiresAt,
            used_at as usedAt, used_by_email as usedByEmail, revoked_at as revokedAt
       from beta_invite order by created_at desc limit 500`,
  ).all();
  return c.json({ invites: results });
});

/** Create one or more codes. The plain codes are returned once, here only. */
admin.post("/invites", async (c) => {
  const body = z
    .object({
      count: z.number().int().min(1).max(50).default(1),
      note: z.string().trim().max(120).optional(),
      email: z.string().trim().max(254).transform(normaliseEmail).refine(isEmail, "Invalid email").optional(),
      days: z.number().int().min(1).max(90).optional(),
    })
    .safeParse(await c.req.json().catch(() => ({})));
  if (!body.success) return c.json({ error: "invalid_input", issues: body.error.issues }, 400);
  if (body.data.email && body.data.count > 1) return c.json({ error: "invalid_input", message: "An email-locked invite is one code." }, 400);

  const user = c.get("user")!;
  const now = Date.now();
  const days = body.data.days ?? (Number(c.env.BETA_INVITE_DAYS) || 14);
  const created: { id: string; code: string; link: string; note: string | null; email: string | null; expiresAt: number }[] = [];
  const stmts: D1PreparedStatement[] = [];
  for (let i = 0; i < body.data.count; i++) {
    const id = newId();
    const code = newBetaCode();
    const expiresAt = now + days * DAY_MS;
    stmts.push(
      c.env.DB.prepare(
        "insert into beta_invite (id, code_hash, note, email, created_by, created_at, expires_at) values (?, ?, ?, ?, ?, ?, ?)",
      ).bind(id, await sha256(code), body.data.note ?? null, body.data.email ?? null, user.id, now, expiresAt),
    );
    created.push({ id, code, link: `${c.env.APP_URL}/join/${code}`, note: body.data.note ?? null, email: body.data.email ?? null, expiresAt });
  }
  await c.env.DB.batch(stmts);
  return c.json({ invites: created });
});

admin.post("/invites/:id/revoke", async (c) => {
  const res = await c.env.DB.prepare("update beta_invite set revoked_at = ? where id = ? and used_at is null and revoked_at is null")
    .bind(Date.now(), c.req.param("id"))
    .run();
  return c.json({ ok: res.meta.changes === 1 });
});

/** Headline numbers for the beta. Counts only; no content. */
admin.get("/overview", async (c) => {
  const [users, couples, paired, invitesOpen] = await c.env.DB.batch<{ n: number }>([
    c.env.DB.prepare('select count(*) as n from "user"'),
    c.env.DB.prepare("select count(*) as n from couple where status = 'active'"),
    c.env.DB.prepare(
      "select count(*) as n from (select couple_id from couple_member where left_at is null group by couple_id having count(*) = 2)",
    ),
    c.env.DB.prepare("select count(*) as n from beta_invite where used_at is null and revoked_at is null and expires_at > ?").bind(Date.now()),
  ]);
  return c.json({
    users: users.results[0]?.n ?? 0,
    activeCouples: couples.results[0]?.n ?? 0,
    pairedCouples: paired.results[0]?.n ?? 0,
    openInvites: invitesOpen.results[0]?.n ?? 0,
  });
});

// ----- Reports -----

admin.get("/reports", async (c) => {
  const { results } = await c.env.DB.prepare(
    `select r.id, r.kind, r.reason, r.note, r.content, r.media is not null as hasMedia, r.created_at as createdAt, r.closed_at as closedAt,
            a.email as fromEmail, b.email as aboutEmail
       from report r left join "user" a on a.id = r.reporter_id left join "user" b on b.id = r.about_id
      order by r.closed_at is not null, r.reason <> 'unsafe', r.created_at desc limit 200`,
  ).all();
  return c.json({ reports: results });
});

admin.post("/reports/:id/close", async (c) => {
  const res = await c.env.DB.prepare("update report set closed_at = ? where id = ? and closed_at is null").bind(Date.now(), c.req.param("id")).run();
  return c.json({ ok: res.meta.changes === 1 });
});

admin.get("/reports/:id/media", async (c) => {
  const row = await c.env.DB.prepare("select media from report where id = ?").bind(c.req.param("id")).first<{ media: string | null }>();
  const obj = row?.media ? await c.env.MEDIA.get(row.media) : null;
  if (!obj) return c.json({ error: "not_found" }, 404);
  return new Response(obj.body, { headers: { "Content-Type": obj.httpMetadata?.contentType ?? "application/octet-stream", "Content-Security-Policy": "default-src 'none'; sandbox" } });
});

// ----- Usage and recovery -----

admin.get("/usage", async (c) => {
  const row = await c.env.DB.prepare("select value from server_key where name = 'usage'").first<{ value: string }>();
  const { objects } = await c.env.MEDIA.list({ prefix: "b/" });
  return c.json({ usage: row ? JSON.parse(row.value) : null, lastCopy: objects.at(-1)?.key.slice(2, 12) ?? null });
});

/** Run the nightly job now. */
admin.post("/nightly", async (c) => {
  await nightly(c.env);
  return c.json({ ok: true });
});

/** Put one couple's space back to an earlier moment, or undo that. */
admin.post("/restore", async (c) => {
  const body = z
    .object({ confirm: z.literal("RESTORE"), email: z.string().max(254).transform(normaliseEmail), at: z.number().int().optional(), undo: z.string().max(64).optional() })
    .refine((b) => (b.at == null) !== (b.undo == null))
    .safeParse(await c.req.json().catch(() => null));
  if (!body.success) return c.json({ error: "invalid_input", message: "Fill in the email and the time." }, 400);
  const { email, at, undo } = body.data;
  if (at != null && (at > Date.now() || at < Date.now() - 30 * DAY_MS)) return c.json({ error: "invalid_input", message: "Pick a time in the last 30 days." }, 400);
  const couple = await c.env.DB.prepare(
    `select m.couple_id as id from couple_member m join "user" u on u.id = m.user_id where u.email = ? and m.left_at is null`,
  ).bind(email).first<{ id: string }>();
  if (!couple) return c.json({ error: "not_found", message: "No linked couple has that email." }, 404);
  let to: number | string = at ?? 0;
  if (undo) {
    const row = await c.env.DB.prepare("select detail from admin_log where id = ?").bind(undo).first<{ detail: string }>();
    const was = row ? (JSON.parse(row.detail) as { couple: string; undo: string }) : null;
    if (!was || was.couple !== couple.id) return c.json({ error: "not_found" }, 404);
    to = was.undo;
  }
  const r = await c.env.ROOM.get(c.env.ROOM.idFromName(couple.id)).rewind(to);
  if (r.error || !r.undo) {
    return c.json({ error: r.error, message: r.error === "forgotten" ? "Someone deleted their data since then, so this can't go back." : "Cloudflare didn't allow that restore. Nothing changed." }, 409);
  }
  const id = newId();
  await c.env.DB.prepare("insert into admin_log (id, admin_id, what, detail, created_at) values (?, ?, 'restore', ?, ?)")
    .bind(id, c.get("user")!.id, JSON.stringify({ couple: couple.id, to, undo: r.undo }), Date.now())
    .run();
  return c.json({ ok: true, undoId: id });
});
