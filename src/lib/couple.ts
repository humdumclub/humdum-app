import type { Env } from "../env";
import { DAY_MS, KEEP_DAYS } from "./util";

export type Membership = { coupleId: string; joinedAt: number };

/** The user's active couple, or null. This is the only way handlers learn a couple id. */
export async function activeCouple(env: Env, userId: string): Promise<Membership | null> {
  const row = await env.DB.prepare(
    `select m.couple_id as coupleId, m.joined_at as joinedAt
       from couple_member m join couple c on c.id = m.couple_id
      where m.user_id = ? and m.left_at is null and c.status = 'active'`,
  )
    .bind(userId)
    .first<Membership>();
  return row ?? null;
}

export type Member = { id: string; name: string; email: string; image: string | null; joinedAt: number };

export async function coupleMembers(env: Env, coupleId: string): Promise<Member[]> {
  const { results } = await env.DB.prepare(
    `select u.id, u.name, u.email, u.image, m.joined_at as joinedAt
       from couple_member m join "user" u on u.id = m.user_id
      where m.couple_id = ? and m.left_at is null
      order by m.joined_at`,
  )
    .bind(coupleId)
    .all<Member>();
  return results;
}

/** Close a couple's space for both, now. The room erases itself in 30 days. */
export async function unlink(env: Env, coupleId: string) {
  const now = Date.now();
  await env.DB.batch([
    env.DB.prepare("update couple_member set left_at = ? where couple_id = ? and left_at is null").bind(now, coupleId),
    env.DB.prepare("update couple set status = 'unlinked', unlinked_at = ? where id = ?").bind(now, coupleId),
    env.DB.prepare("update partner_invite set revoked_at = ? where couple_id = ? and consumed_at is null and revoked_at is null").bind(now, coupleId),
  ]);
  // Tell the room so open sockets close right away.
  await env.ROOM.get(env.ROOM.idFromName(coupleId)).archive();
}

/** Spaces this person can still take their own things from: the one they're in, and any closed in the last 30 days. */
export async function keepable(env: Env, userId: string): Promise<{ coupleId: string; until: number | null }[]> {
  const { results } = await env.DB.prepare(
    `select c.id as coupleId, c.unlinked_at as closed from couple_member m join couple c on c.id = m.couple_id
      where m.user_id = ?1 and exists (select 1 from partner_invite p where p.couple_id = c.id and p.consumed_at is not null)
        and (c.status = 'active' or c.unlinked_at > ?2)
      order by c.unlinked_at is not null, c.unlinked_at desc`,
  )
    .bind(userId, Date.now() - KEEP_DAYS * DAY_MS)
    .all<{ coupleId: string; closed: number | null }>();
  return results.map((r) => ({ coupleId: r.coupleId, until: r.closed ? r.closed + KEEP_DAYS * DAY_MS : null }));
}
