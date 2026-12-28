// Runs once a night (3 am in India): a spare copy of the accounts database,
// tidying up, and a look at how close the app is to the free plan's limits.
// It emails the admin only when something needs attention.
import type { Env } from "./env";
import { sendAdminEmail } from "./email";
import { DAY_MS, istDay } from "./lib/util";

const MB = 1024 * 1024;
const GB = 1024 * MB;
const WARN = 0.7;
const COPIES = 14; // days
/** Not copied: sign-in sessions, one-time links, keys and phone addresses. */
const TABLES: Record<string, string> = {
  user: 'select * from "user"',
  account: 'select id, "accountId", "providerId", "userId", "createdAt", "updatedAt" from "account"',
  user_settings: "select * from user_settings",
  couple: "select * from couple",
  couple_member: "select * from couple_member",
  beta_invite: "select * from beta_invite",
  beta_access: "select * from beta_access",
  partner_invite: "select * from partner_invite",
  couple_daily_stats: "select * from couple_daily_stats",
  report: "select * from report",
};

export type Usage = { at: number; bars: { name: string; used: number; of: number; unit: "bytes" | "count" }[] };

async function backup(env: Env) {
  const out: Record<string, unknown> = { madeAt: Date.now() };
  for (const [name, sql] of Object.entries(TABLES)) out[name] = (await env.DB.prepare(sql).all()).results;
  await env.MEDIA.put(`b/${istDay()}.json`, JSON.stringify(out), { httpMetadata: { contentType: "application/json" } });
  const old = istDay(Date.now() - COPIES * DAY_MS);
  const { objects } = await env.MEDIA.list({ prefix: "b/" });
  const gone = objects.filter((o) => o.key.slice(2, 12) < old).map((o) => o.key);
  if (gone.length) await env.MEDIA.delete(gone);
}

async function tidy(env: Env) {
  const now = Date.now();
  const { results } = await env.DB.prepare("select media from report where closed_at < ? and media is not null").bind(now - 90 * DAY_MS).all<{ media: string }>();
  if (results.length) await env.MEDIA.delete(results.map((r) => r.media));
  await env.DB.batch([
    env.DB.prepare("delete from report where closed_at < ?").bind(now - 90 * DAY_MS),
    env.DB.prepare('delete from "session" where "expiresAt" < ?').bind(new Date(now).toISOString()),
    env.DB.prepare('delete from "verification" where "expiresAt" < ?').bind(new Date(now).toISOString()),
    env.DB.prepare('delete from "rateLimit" where "lastRequest" < ?').bind(now - DAY_MS),
  ]);
}

async function measure(env: Env): Promise<Usage> {
  let files = 0;
  let cursor: string | undefined;
  for (let i = 0; i < 20; i++) {
    const page = await env.MEDIA.list({ cursor });
    for (const o of page.objects) files += o.size;
    if (!page.truncated) break;
    cursor = page.cursor;
  }
  const db = (await env.DB.prepare("select 1").run()).meta.size_after ?? 0;
  const rooms = await env.DB.prepare(
    `select coalesce(sum(n), 0) as n from couple_daily_stats s where metric = '_bytes'
       and day = (select max(day) from couple_daily_stats x where x.couple_id = s.couple_id and x.metric = '_bytes')`,
  ).first<{ n: number }>();
  const acts = await env.DB.prepare("select coalesce(sum(n), 0) as n from couple_daily_stats where day = ? and metric not like '\\_%' escape '\\'")
    .bind(istDay(Date.now() - DAY_MS))
    .first<{ n: number }>();
  return {
    at: Date.now(),
    bars: [
      { name: "Photos and videos", used: files, of: 10 * GB, unit: "bytes" },
      { name: "Accounts database", used: db, of: 500 * MB, unit: "bytes" },
      { name: "Couples' spaces", used: rooms?.n ?? 0, of: 5 * GB, unit: "bytes" },
      // Each thing someone does costs up to about ten stored rows; the free plan allows 100,000 a day.
      { name: "Writes yesterday (estimate)", used: (acts?.n ?? 0) * 10, of: 100_000, unit: "count" },
    ],
  };
}

/** At most one warning a week about the same thing. */
async function warnOnce(env: Env, name: string, line: string, out: string[]) {
  const last = await env.DB.prepare("select sent_at from alert_sent where name = ?").bind(name).first<{ sent_at: number }>();
  if (last && last.sent_at > Date.now() - 6.5 * DAY_MS) return;
  await env.DB.prepare("insert into alert_sent (name, sent_at) values (?1, ?2) on conflict (name) do update set sent_at = ?2").bind(name, Date.now()).run();
  out.push(line);
}

export async function nightly(env: Env) {
  const lines: string[] = [];
  const step = async (name: string, job: () => Promise<void>) => {
    try {
      await job();
    } catch (err) {
      console.error(`nightly ${name} failed`, err);
      await warnOnce(env, `failed-${name}`, `The nightly ${name} didn't finish. The Worker's logs in Cloudflare say why.`, lines).catch(() => {});
    }
  };
  await step("tidy-up", () => tidy(env));
  await step("backup", () => backup(env));
  await step("usage check", async () => {
    const usage = await measure(env);
    await env.DB.prepare("insert into server_key (name, value, created_at) values ('usage', ?1, ?2) on conflict (name) do update set value = ?1, created_at = ?2")
      .bind(JSON.stringify(usage), usage.at)
      .run();
    for (const b of usage.bars) {
      const share = b.used / b.of;
      if (share >= WARN) await warnOnce(env, `use-${b.name}-${share >= 0.9 ? 90 : 70}`, `${b.name}: ${Math.round(share * 100)}% of the free plan's limit.`, lines);
    }
    const waiting = await env.DB.prepare("select count(*) as n from report where closed_at is null and created_at < ?").bind(Date.now() - 2 * DAY_MS).first<{ n: number }>();
    if (waiting?.n) await warnOnce(env, "reports", `${waiting.n} report${waiting.n === 1 ? " has" : "s have"} been open for more than two days.`, lines);
  });
  if (lines.length) await sendAdminEmail(env, "Humdum: needs a look", lines);
}
