// Notifications on a phone, taking your own things, deleting your account and
// reporting something.
import { Hono } from "hono";
import { z } from "zod";
import type { AppVars, Env } from "../env";
import { QUIET, quietUntil, type Quiet } from "../care";
import { sendAdminEmail } from "../email";
import { activeCouple, keepable, unlink } from "../lib/couple";
import { newId } from "../lib/util";
import { allowedEndpoint, notify, publicKey, subId } from "../push";
import { requireUser } from "./guards";
import { readSettings } from "./settings";

export const care = new Hono<{ Bindings: Env; Variables: AppVars }>();
const room = (env: Env, coupleId: string) => env.ROOM.get(env.ROOM.idFromName(coupleId));
const PHONES = 6;

// ----- Notifications -----

care.get("/push/key", requireUser, async (c) => c.json({ key: await publicKey(c.env) }));

care.post("/push/on", requireUser, async (c) => {
  const body = z
    .object({
      endpoint: z.url().max(1000),
      keys: z.object({ p256dh: z.string().regex(/^[\w-]{87}=?$/), auth: z.string().regex(/^[\w-]{22}={0,2}$/) }),
      hello: z.boolean().optional(),
    })
    .safeParse(await c.req.json().catch(() => null));
  if (!body.success || !allowedEndpoint(c.env, body.data.endpoint)) {
    const host = body.success ? new URL(body.data.endpoint).hostname : "unreadable";
    console.warn("push address refused", host);
    return c.json({ error: "bad_browser", message: `This browser's notification service isn't supported yet (${host}).` }, 400);
  }
  const user = c.get("user")!;
  const { endpoint, keys, hello } = body.data;
  await c.env.DB.batch([
    // The same browser may have belonged to someone else before.
    c.env.DB.prepare(
      `insert into push_sub (id, user_id, endpoint, p256dh, auth, created_at) values (?, ?, ?, ?, ?, ?)
       on conflict (id) do update set user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth, created_at = excluded.created_at`,
    ).bind(await subId(endpoint), user.id, endpoint, keys.p256dh, keys.auth, Date.now()),
    c.env.DB.prepare("delete from push_sub where user_id = ?1 and id not in (select id from push_sub where user_id = ?1 order by created_at desc limit ?2)").bind(user.id, PHONES),
  ]);
  if (!hello) return c.json({ ok: true });
  // Try this phone straight away, and say how it went.
  const r = await notify(c.env, user.id, { title: "Notifications are on", go: "us", tag: "hello" }, await subId(endpoint));
  const quiet: Quiet = { ...QUIET, ...((await readSettings(c.env, user.id)).settings.quiet ?? {}) };
  return c.json({ ok: true, sent: r.sent, why: r.why, quiet: quietUntil(quiet, Date.now()) ? quiet.to : null });
});

care.post("/push/off", requireUser, async (c) => {
  const body = z.object({ endpoint: z.string().max(1000) }).safeParse(await c.req.json().catch(() => null));
  if (!body.success) return c.json({ error: "invalid_input" }, 400);
  await c.env.DB.prepare("delete from push_sub where id = ? and user_id = ?").bind(await subId(body.data.endpoint), c.get("user")!.id).run();
  return c.json({ ok: true });
});

// ----- Taking your own things -----

/** The couple in the address must be one this person was in and can still take things from. */
async function mayKeep(env: Env, userId: string, coupleId: string) {
  return (await keepable(env, userId)).some((k) => k.coupleId === coupleId);
}

care.get("/mine/:couple", requireUser, async (c) => {
  const user = c.get("user")!;
  const coupleId = c.req.param("couple");
  if (!(await mayKeep(c.env, user.id, coupleId))) return c.json({ error: "not_found" }, 404);
  return c.json({ name: user.name, email: user.email, savedAt: Date.now(), ...JSON.parse(await room(c.env, coupleId).own(user.id)) });
});

care.get("/mine/:couple/:media", requireUser, async (c) => {
  const user = c.get("user")!;
  const { couple, media } = c.req.param();
  if (!(await mayKeep(c.env, user.id, couple)) || !(await room(c.env, couple).ownsMedia(user.id, media))) return c.json({ error: "not_found" }, 404);
  const obj = await c.env.MEDIA.get(`c/${couple}/${media}`);
  if (!obj) return c.json({ error: "not_found" }, 404);
  return new Response(obj.body, {
    headers: { "Content-Type": obj.httpMetadata?.contentType ?? "application/octet-stream", "Content-Length": String(obj.size), "Content-Security-Policy": "default-src 'none'; sandbox" },
  });
});

// ----- Deleting an account -----

care.post("/me/delete", requireUser, async (c) => {
  const body = z.object({ confirm: z.literal("DELETE") }).safeParse(await c.req.json().catch(() => null));
  if (!body.success) return c.json({ error: "confirm_required", message: "Type DELETE to confirm." }, 400);
  const user = c.get("user")!;
  const email = user.email.toLowerCase();
  const DB = c.env.DB;

  // Close the shared space first. Every step can safely run again if a later one fails.
  const current = await activeCouple(c.env, user.id);
  const { results: spaces } = await DB.prepare(
    `select m.couple_id as id, (select count(*) from couple_member x where x.couple_id = m.couple_id and x.user_id <> ?1) as others
       from couple_member m where m.user_id = ?1`,
  )
    .bind(user.id)
    .all<{ id: string; others: number }>();
  if (current && spaces.some((s) => s.id === current.coupleId && s.others > 0)) await unlink(c.env, current.coupleId);
  for (const s of spaces) {
    // The partner keeps 30 days to take their own things. With nobody left, the space goes now.
    if (s.others > 0) await room(c.env, s.id).forget(user.id, s.id);
    else {
      await DB.prepare(
        `delete from beta_access where source = 'partner' and ref_id in (select id from partner_invite where couple_id = ?)
           and email not in (select email from "user")`,
      ).bind(s.id).run();
      await room(c.env, s.id).erase(s.id);
    }
  }
  await DB.batch([
    DB.prepare("update report set reporter_id = null where reporter_id = ?").bind(user.id),
    DB.prepare("update beta_invite set used_by_email = null where used_by_email = ?").bind(email),
    DB.prepare("update beta_invite set email = null where email = ? and used_at is not null").bind(email),
    DB.prepare("update partner_invite set claimed_email = null where claimed_email = ?").bind(email),
    DB.prepare("delete from beta_access where email = ?").bind(email),
    DB.prepare("delete from push_sub where user_id = ?").bind(user.id),
    DB.prepare("delete from user_settings where user_id = ?").bind(user.id),
    DB.prepare('delete from "session" where "userId" = ?').bind(user.id),
    DB.prepare('delete from "account" where "userId" = ?').bind(user.id),
    DB.prepare("delete from couple_member where user_id = ?").bind(user.id),
    DB.prepare('delete from "user" where id = ?').bind(user.id),
  ]);
  c.header("Clear-Site-Data", '"cache", "cookies", "storage"');
  return c.json({ ok: true });
});

// ----- Reporting -----

care.post("/report", requireUser, async (c) => {
  const body = z
    .object({
      kind: z.enum(["message", "canvas", "letter", "app"]),
      id: z.string().regex(/^[A-Za-z0-9_-]{2,40}$/).optional(),
      reason: z.enum(["unsafe", "harass", "intimate", "other", "bug"]),
      note: z.string().trim().max(1000).optional(),
    })
    .safeParse(await c.req.json().catch(() => null));
  if (!body.success) return c.json({ error: "invalid_input" }, 400);
  const user = c.get("user")!;
  const { kind, id, reason, note } = body.data;
  if (kind === "app" ? !note : !id) return c.json({ error: "invalid_input", message: "Write a line about what happened." }, 400);

  const today = await c.env.DB.prepare("select count(*) as n from report where reporter_id = ? and created_at > ?").bind(user.id, Date.now() - 864e5).first<{ n: number }>();
  if ((today?.n ?? 0) >= 20) return c.json({ error: "too_many", message: "That's a lot of reports today. Email dev.nexus@humdum.club instead." }, 429);

  const couple = await activeCouple(c.env, user.id);
  const reportId = newId();
  let copy: { about: string; content: string; media: string | null } | null = null;
  let kept: string | null = null;
  if (kind !== "app") {
    if (!couple) return c.json({ error: "no_couple" }, 403);
    // The room makes the copy, so what is reported is what was really there.
    copy = await room(c.env, couple.coupleId).reportCopy(user.id, kind, id!);
    if (!copy) return c.json({ error: "gone", message: "That isn't there any more." }, 404);
    if (copy.media) {
      const obj = await c.env.MEDIA.get(`c/${couple.coupleId}/${copy.media}`);
      if (obj) {
        kept = `r/${reportId}`;
        await c.env.MEDIA.put(kept, await obj.arrayBuffer(), { httpMetadata: obj.httpMetadata });
      }
    }
  }
  await c.env.DB.prepare(
    "insert into report (id, reporter_id, about_id, couple_id, kind, reason, note, content, media, created_at) values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
  )
    .bind(reportId, user.id, copy?.about ?? null, couple?.coupleId ?? null, kind, reason, note || null, copy?.content ?? null, kept, Date.now())
    .run();
  c.executionCtx.waitUntil(
    sendAdminEmail(c.env, reason === "unsafe" ? "Humdum: someone feels unsafe" : "Humdum: a new report", ["Someone sent a report. What it says is on the admin page only."]).catch((err) =>
      console.error("report email failed", err),
    ),
  );
  return c.json({ ok: true });
});
