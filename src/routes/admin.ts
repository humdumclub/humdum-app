// Admin: beta invite codes and a few headline numbers. Admins are listed in ADMIN_EMAILS.
import { Hono } from "hono";
import { z } from "zod";
import type { AppVars, Env } from "../env";
import { DAY_MS, isEmail, newBetaCode, newId, normaliseEmail, sha256 } from "../lib/util";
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
