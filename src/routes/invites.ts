// Beta invites (getting into the test) and partner invites (linking a couple).
import { Hono } from "hono";
import { z } from "zod";
import type { AppVars, Env } from "../env";
import { sendPartnerInviteEmail } from "../email";
import { activeCouple, coupleMembers } from "../lib/couple";
import { DAY_MS, isEmail, newId, newToken, normaliseBetaCode, normaliseEmail, sha256 } from "../lib/util";
import { requireUser } from "./guards";

export const invites = new Hono<{ Bindings: Env; Variables: AppVars }>();

const emailSchema = z.string().trim().max(254).transform(normaliseEmail).refine(isEmail, "Enter a valid email");

async function hasAccount(env: Env, email: string) {
  return (await env.DB.prepare('select 1 from "user" where email = ?').bind(email).first()) !== null;
}

// ---------- Beta invites ----------

/**
 * Claim a beta code for an email. That email may then create an account with
 * Google or a magic link. Codes are single-use; claiming is atomic.
 */
invites.post("/beta/claim", async (c) => {
  const body = z.object({ code: z.string().max(40), email: emailSchema }).safeParse(await c.req.json().catch(() => null));
  if (!body.success) return c.json({ error: "invalid_input", message: "Enter your invite code and email." }, 400);

  const code = normaliseBetaCode(body.data.code);
  const email = body.data.email;
  if (!code) return c.json({ error: "bad_code", message: "That code doesn't look right. It's like HUM-XXXX-XXXX-XXXX." }, 400);

  // Already in: no need to spend the code.
  if (await hasAccount(c.env, email)) return c.json({ ok: true, status: "has_account" });
  const already = await c.env.DB.prepare("select 1 from beta_access where email = ?").bind(email).first();
  if (already) return c.json({ ok: true, status: "already_claimed" });

  const now = Date.now();
  const hash = await sha256(code);
  // Consume the code only if it is unused, unrevoked, unexpired and (if locked to an email) matches.
  const claim = await c.env.DB.prepare(
    `update beta_invite set used_at = ?1, used_by_email = ?2
      where code_hash = ?3 and used_at is null and revoked_at is null and expires_at > ?1
        and (email is null or email = ?2)
      returning id`,
  )
    .bind(now, email, hash)
    .first<{ id: string }>();

  if (!claim) {
    return c.json({ error: "code_unavailable", message: "This code is used, expired, or meant for a different email." }, 400);
  }
  await c.env.DB.prepare("insert or ignore into beta_access (email, source, ref_id, created_at) values (?, 'beta', ?, ?)")
    .bind(email, claim.id, now)
    .run();
  return c.json({ ok: true, status: "claimed" });
});

// ---------- Profile ----------

/** Set the name your partner sees. Email sign-ups start without one. */
invites.post("/profile/name", requireUser, async (c) => {
  const body = z
    .object({ name: z.string().trim().min(1).max(40).refine((n) => !/[<>]/.test(n), "No < or > please") })
    .safeParse(await c.req.json().catch(() => null));
  if (!body.success) return c.json({ error: "invalid_input", message: "Use 1 to 40 characters." }, 400);
  await c.env.DB.prepare('update "user" set name = ?, "updatedAt" = ? where id = ?')
    .bind(body.data.name, new Date().toISOString(), c.get("user")!.id)
    .run();
  // If the partner has the app open, their screen updates right away.
  const couple = await activeCouple(c.env, c.get("user")!.id);
  if (couple) await c.env.ROOM.get(c.env.ROOM.idFromName(couple.coupleId)).renamed(c.get("user")!.id, body.data.name);
  return c.json({ ok: true, name: body.data.name });
});

// ---------- Couple ----------

/** Start a couple space (the first partner). Idempotent. */
invites.post("/couple", requireUser, async (c) => {
  const user = c.get("user")!;
  const existing = await activeCouple(c.env, user.id);
  if (existing) return c.json({ ok: true, coupleId: existing.coupleId });

  const id = newId();
  const now = Date.now();
  try {
    await c.env.DB.batch([
      c.env.DB.prepare("insert into couple (id, status, created_at) values (?, 'active', ?)").bind(id, now),
      c.env.DB.prepare("insert into couple_member (couple_id, user_id, joined_at) values (?, ?, ?)").bind(id, user.id, now),
    ]);
  } catch {
    // Lost a race with another tab creating the couple: return the one that exists.
    const again = await activeCouple(c.env, user.id);
    if (again) return c.json({ ok: true, coupleId: again.coupleId });
    throw new Error("could not create couple");
  }
  return c.json({ ok: true, coupleId: id });
});

/**
 * Make a partner invite link. Only one live invite per couple: a new one
 * revokes the old. Optionally emails it to the partner.
 */
invites.post("/couple/invite", requireUser, async (c) => {
  const user = c.get("user")!;
  const body = z.object({ partnerEmail: emailSchema.optional() }).safeParse(await c.req.json().catch(() => ({})));
  if (!body.success) return c.json({ error: "invalid_input", message: "Enter a valid email or leave it empty." }, 400);

  if (!user.name.trim()) return c.json({ error: "name_required", message: "Add your name first so your partner knows who invited them." }, 400);
  const couple = await activeCouple(c.env, user.id);
  if (!couple) return c.json({ error: "no_couple", message: "Start your space first." }, 400);
  const members = await coupleMembers(c.env, couple.coupleId);
  if (members.length >= 2) return c.json({ error: "couple_full", message: "Your partner has already joined." }, 400);

  const token = newToken();
  const now = Date.now();
  const days = Number(c.env.PARTNER_INVITE_DAYS) || 7;
  await c.env.DB.batch([
    c.env.DB.prepare("update partner_invite set revoked_at = ? where couple_id = ? and consumed_at is null and revoked_at is null").bind(now, couple.coupleId),
    c.env.DB.prepare(
      "insert into partner_invite (id, couple_id, token_hash, created_by, created_at, expires_at) values (?, ?, ?, ?, ?, ?)",
    ).bind(newId(), couple.coupleId, await sha256(token), user.id, now, now + days * DAY_MS),
  ]);

  const url = `${c.env.APP_URL}/pair/${token}`;
  if (body.data.partnerEmail) {
    await sendPartnerInviteEmail(c.env, body.data.partnerEmail, user.name || "Your partner", url);
  }
  return c.json({ ok: true, url, expiresInDays: days, emailed: Boolean(body.data.partnerEmail) });
});

async function liveInvite(env: Env, token: string) {
  return env.DB.prepare(
    `select p.id, p.couple_id as coupleId, u.name as inviterName
       from partner_invite p join "user" u on u.id = p.created_by
      where p.token_hash = ? and p.consumed_at is null and p.revoked_at is null and p.expires_at > ?`,
  )
    .bind(await sha256(token), Date.now())
    .first<{ id: string; coupleId: string; inviterName: string }>();
}

/** What the partner sees when opening the link. Reveals only the inviter's first name. */
invites.get("/pair/:token", async (c) => {
  const invite = await liveInvite(c.env, c.req.param("token"));
  if (!invite) return c.json({ valid: false });
  const first = (invite.inviterName || "").trim().split(/\s+/)[0] || null;
  return c.json({ valid: true, inviterName: first });
});

/** A partner without an account names the email they will sign in with. */
invites.post("/pair/claim", async (c) => {
  const body = z.object({ token: z.string().max(100), email: emailSchema }).safeParse(await c.req.json().catch(() => null));
  if (!body.success) return c.json({ error: "invalid_input", message: "Enter a valid email." }, 400);

  const invite = await liveInvite(c.env, body.data.token);
  if (!invite) return c.json({ error: "invite_unavailable", message: "This invite is used or expired. Ask for a new one." }, 400);

  const email = body.data.email;
  if (await hasAccount(c.env, email)) return c.json({ ok: true, status: "has_account" });

  const now = Date.now();
  await c.env.DB.batch([
    c.env.DB.prepare("insert or ignore into beta_access (email, source, ref_id, created_at) values (?, 'partner', ?, ?)").bind(email, invite.id, now),
    c.env.DB.prepare("update partner_invite set claimed_email = ? where id = ?").bind(email, invite.id),
  ]);
  return c.json({ ok: true, status: "claimed" });
});

/** The signed-in partner accepts and joins the couple. Single-use and atomic. */
invites.post("/pair/accept", requireUser, async (c) => {
  const user = c.get("user")!;
  const body = z.object({ token: z.string().max(100) }).safeParse(await c.req.json().catch(() => null));
  if (!body.success) return c.json({ error: "invalid_input" }, 400);

  const invite = await liveInvite(c.env, body.data.token);
  if (!invite) return c.json({ error: "invite_unavailable", message: "This invite is used or expired. Ask for a new one." }, 400);

  const mine = await activeCouple(c.env, user.id);
  if (mine?.coupleId === invite.coupleId) return c.json({ error: "own_invite", message: "That's your own invite. Send it to your partner." }, 400);
  if (mine) {
    // Leave an empty solo space quietly; refuse if they already have a partner.
    const members = await coupleMembers(c.env, mine.coupleId);
    if (members.length > 1) return c.json({ error: "already_paired", message: "You're already linked with someone." }, 400);
    await c.env.DB.batch([
      c.env.DB.prepare("update couple_member set left_at = ? where couple_id = ? and user_id = ?").bind(Date.now(), mine.coupleId, user.id),
      c.env.DB.prepare("update couple set status = 'unlinked', unlinked_at = ? where id = ?").bind(Date.now(), mine.coupleId),
    ]);
  }

  const now = Date.now();
  const consumed = await c.env.DB.prepare(
    `update partner_invite set consumed_at = ?1, consumed_by = ?2
      where id = ?3 and consumed_at is null and revoked_at is null and expires_at > ?1
      returning couple_id as coupleId`,
  )
    .bind(now, user.id, invite.id)
    .first<{ coupleId: string }>();
  if (!consumed) return c.json({ error: "invite_unavailable", message: "This invite was just used. Ask for a new one." }, 409);

  const members = await coupleMembers(c.env, consumed.coupleId);
  if (members.length >= 2) return c.json({ error: "couple_full", message: "This couple is already complete." }, 409);

  await c.env.DB.prepare("insert into couple_member (couple_id, user_id, joined_at) values (?, ?, ?)").bind(consumed.coupleId, user.id, now).run();
  return c.json({ ok: true, coupleId: consumed.coupleId });
});

/**
 * Unlink. Both people leave; the couple is marked unlinked. Each person's own
 * items stay theirs; shared canvas items are archived for 30 days (handled by
 * the room and the cleanup job).
 */
invites.post("/couple/unlink", requireUser, async (c) => {
  const user = c.get("user")!;
  const body = z.object({ confirm: z.literal("UNLINK") }).safeParse(await c.req.json().catch(() => null));
  if (!body.success) return c.json({ error: "confirm_required", message: 'Send {"confirm":"UNLINK"} to unlink.' }, 400);

  const couple = await activeCouple(c.env, user.id);
  if (!couple) return c.json({ error: "no_couple" }, 400);
  const now = Date.now();
  await c.env.DB.batch([
    c.env.DB.prepare("update couple_member set left_at = ? where couple_id = ? and left_at is null").bind(now, couple.coupleId),
    c.env.DB.prepare("update couple set status = 'unlinked', unlinked_at = ? where id = ?").bind(now, couple.coupleId),
    c.env.DB.prepare("update partner_invite set revoked_at = ? where couple_id = ? and consumed_at is null and revoked_at is null").bind(now, couple.coupleId),
  ]);
  // Tell the room so open sockets close right away.
  await c.env.ROOM.get(c.env.ROOM.idFromName(couple.coupleId)).closeAll("unlinked");
  return c.json({ ok: true });
});
