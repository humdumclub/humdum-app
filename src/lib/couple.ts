import type { Env } from "../env";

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
