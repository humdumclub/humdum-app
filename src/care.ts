// The parts of the couple's room that look after people rather than features:
// what is worth a notification and when, quiet hours, taking your own things
// with you, and being forgotten. Plain functions over the room's storage, so
// they can be tested with a pretend clock (test/care.mjs).
import type { Note } from "./push";

const MIN = 60e3;
const DAY = 864e5;
const IST = 5.5 * 36e5;

// ----- What is worth telling the partner -----
// Keyed by the content-free names the room already counts. Anything not listed
// (watering, ticks, opened letters) stays inside the app.

type Told = { kind: string; go: string; text: (from: string) => string; everyMin: number };
const told = (kind: string, go: string, text: (from: string) => string, everyMin = 1): Told => ({ kind, go, text, everyMin });
export const TELL: Record<string, Told> = {
  msg: told("chat", "chat", (n) => `${n} sent you a message`),
  sticker: told("chat", "chat", (n) => `${n} sent you a sticker`),
  letter_send: told("letter", "Open When", (n) => `${n} sealed a letter for you`),
  round_send: told("round", "Do you know me?", (n) => `${n} answered 5 for you to guess`),
  round_done: told("round", "Do you know me?", (n) => `${n} finished guessing you`),
  jig_send: told("jig", "Piece of Us", (n) => `A puzzle from ${n}`),
  jig_solved: told("jig", "Piece of Us", (n) => `${n} solved your puzzle`),
  jar_add: told("jar", "Thank-you Jar", (n) => `${n} dropped a thank-you in the jar`, 15),
  jar_full: told("jar", "Thank-you Jar", () => "Your jar is full"),
  pot_add: told("pot", "Compliments", (n) => `${n} planted a compliment`, 15),
  pot_full: told("pot", "Compliments", () => "Your pot is in full bloom"),
  maze_met: told("maze", "Meet Halfway", () => "You two met in the maze"),
  task_add: told("task", "tasks", (n) => `${n} added to your calendar`, 15),
  date_add: told("plan", "Date Plans", (n) => `${n} added a date plan`, 15),
  trip_add: told("plan", "Travel Plans", (n) => `${n} added a travel plan`, 15),
  pin_photo: told("canvas", "us", (n) => `${n} pinned a photo`, 15),
  pin_video: told("canvas", "us", (n) => `${n} pinned a video`, 15),
  pin_note: told("canvas", "us", (n) => `${n} pinned a memory`, 15),
  pin_reminder: told("canvas", "us", (n) => `${n} pinned a reminder`, 15),
};

/** One line for everything held back during quiet hours. */
export function morning(from: string, kinds: string[]): Note {
  const only = kinds.length === 1 ? kinds[0] : null;
  if (only === "chat") return { title: `New messages from ${from}`, go: "chat", tag: "chat" };
  if (only === "due") return { title: "Something on your calendar was due", go: "tasks", tag: "due" };
  return { title: `A few things are waiting for you`, go: "us", tag: "morning" };
}

// ----- Quiet hours (India time) -----

export type Quiet = { on: boolean; from: string; to: string };
export const QUIET: Quiet = { on: true, from: "23:00", to: "07:00" };
const mins = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));

/** When the current quiet hours end, or null if it isn't quiet now. */
export function quietUntil(q: Quiet, now: number): number | null {
  const from = mins(q.from);
  const to = mins(q.to);
  if (!q.on || from === to) return null;
  const midnight = Math.floor((now + IST) / DAY) * DAY - IST;
  const m = (now - midnight) / MIN;
  const inside = from < to ? m >= from && m < to : m >= from || m < to;
  if (!inside) return null;
  return midnight + to * MIN + (m >= to ? DAY : 0);
}

// ----- Things that happen at a time -----

export type Due = { at: number; to: string[]; note: Note };
const istKey = (ms: number) => new Date(ms + IST).toISOString().slice(0, 10);
const atIst = (day: string, time: string) => Date.parse(`${day}T${time}:00+05:30`);
const clock = (t: string) => `${Number(t.slice(0, 2)) % 12 || 12}:${t.slice(3)} ${Number(t.slice(0, 2)) < 12 ? "am" : "pm"}`;

/** Every moment in (from, to] that someone asked to be reminded of. */
export function dueBetween(sql: SqlStorage, members: string[], from: number, to: number): Due[] {
  const out: Due[] = [];
  const add = (at: number, who: string[], note: Note) => {
    if (at > from && at <= to && who.length) out.push({ at, to: who, note });
  };
  const rows = sql
    .exec<{ app: string; id: string; by: string; data: string; made: number }>(
      "select app, id, by, data, updated_at as made from rec where app in ('task','date','letter') and deleted_at is null",
    )
    .toArray();
  const ticked = (recId: string, day: string) => sql.exec("select 1 from rec where app = 'tick' and id = ?", `${recId}.${day}`).toArray().length > 0;
  const days: string[] = [];
  for (let t = from - DAY; t <= to + DAY; t += DAY) days.push(istKey(t));

  for (const r of rows) {
    const d = JSON.parse(r.data);
    if (r.app === "letter") {
      // A letter that opened the moment it was sent needs no second note.
      if (!d.openedAt && d.unlockAt > r.made + MIN) add(d.unlockAt, members.filter((m) => m !== r.by), { title: "A letter is ready to open", go: "Open When", tag: "letter-ready" });
    } else if (r.app === "date") {
      const at = d.d && d.tm ? atIst(d.d, d.tm) - 60 * MIN : 0;
      if (at > r.made && !ticked(r.id, d.d)) add(at, members, { title: "Your date is in an hour", go: "Date Plans", tag: "due" });
    } else if (d.time) {
      const on = d.days.length ? days.filter((k) => k >= d.date && d.days.includes((new Date(k).getUTCDay() + 6) % 7)) : [d.date];
      const who = d.who === "us" || d.who === "any" ? members : members.filter((m) => m === d.who);
      for (const k of on) {
        const at = atIst(k, d.time);
        if (at > r.made && at > from && at <= to && !ticked(r.id, k)) add(at, who, { title: `On your calendar: ${clock(d.time)}`, go: "tasks", tag: "due" });
      }
    }
  }
  for (const r of sql.exec<{ data: string; made: number }>("select data, created_at as made from canvas_item where type = 'reminder' and removed_at is null").toArray()) {
    const d = JSON.parse(r.data);
    const at = d.time ? atIst(d.date, d.time) : 0;
    if (at > r.made && !d.done) add(at, members, { title: `On your calendar: ${clock(d.time)}`, go: "us", tag: "due" });
  }
  return out.sort((a, b) => a.at - b.at);
}

/** The next such moment, looking far enough to catch anything that repeats weekly. */
export function nextDueAt(sql: SqlStorage, members: string[], now: number): number | null {
  const soon = dueBetween(sql, members, now, now + 8 * DAY)[0];
  return soon ? soon.at : null;
}

// ----- Taking your own things with you -----

/** Everything this person added, and nothing their partner did. */
export function ownThings(sql: SqlStorage, who: string) {
  const parse = (r: { data: string }) => JSON.parse(r.data) as any;
  const messages = sql
    .exec<{ at: number; kind: string; body: string }>("select created_at as at, kind, body from message where sender = ? and deleted_at is null order by seq", who)
    .toArray();
  const canvas = sql
    .exec<{ type: string; data: string; media: string | null; at: number }>(
      "select type, data, media, created_at as at from canvas_item where by = ? and removed_at is null order by created_at",
      who,
    )
    .toArray()
    .map((r) => ({ type: r.type, at: r.at, media: r.media, ...parse(r) }));
  const recs = sql
    .exec<{ app: string; id: string; by: string; data: string; media: string | null; at: number }>(
      "select app, id, by, data, media, created_at as at from rec where deleted_at is null and app in ('task','md','trip','date','letter','round','jig','jar','pot') order by created_at",
    )
    .toArray();
  const mine = recs.filter((r) => r.by === who && r.app !== "jar" && r.app !== "pot").map((r) => {
    const d = parse(r);
    // The partner's guesses are theirs.
    if (r.app === "round") return { app: r.app, at: r.at, media: null, level: d.lv, answers: d.cards.map((c: any) => ({ q: c.q, a: c.a, ...(c.rep ? { said: c.rep } : {}) })) };
    if (r.app === "jig") return { app: r.app, at: r.at, media: r.media, note: d.note };
    return { app: r.app, at: r.at, media: r.media, ...(r.app === "md" ? { day: r.id } : {}), ...d };
  });
  const notes = recs
    .filter((r) => r.app === "jar" || r.app === "pot")
    .flatMap((r) => parse(r).h.filter((h: any) => h.by === who).map((h: any) => ({ app: r.app, at: h.at, text: h.t })));
  const media = sql.exec<{ id: string; kind: string; mime: string }>("select id, kind, mime from media where by = ? and ready = 1", who).toArray();
  return { messages, canvas, records: [...mine, ...notes], media };
}

// ----- Being forgotten -----

/** Remove everything one person added to a space that is already closed. Returns their files. */
export function forget(sql: SqlStorage, who: string): string[] {
  const files = sql.exec<{ id: string }>("select id from media where by = ?", who).toArray().map((r) => r.id);
  sql.exec("delete from reaction where user_id = ? or message_id in (select id from message where sender = ?)", who, who);
  sql.exec("delete from message where sender = ?", who);
  sql.exec("delete from seen where user_id = ?", who);
  sql.exec("delete from activity where actor = ?", who);
  sql.exec("delete from canvas_item where by = ?", who);
  for (const r of sql.exec<{ app: string; id: string; by: string; data: string }>("select app, id, by, data from rec").toArray()) {
    const d = JSON.parse(r.data);
    if (r.app === "jar" || r.app === "pot") {
      d.h = d.h.filter((h: any) => h.by !== who);
      delete d.ack[who];
      delete d.kept[who];
    }
    else if (r.by === who || r.app === "garden" || r.app === "maze" || r.app === "tick") {
      sql.exec("delete from rec where app = ? and id = ?", r.app, r.id);
      continue;
    } else if (r.app === "round") d.cards = d.cards.map((c: any) => ({ q: c.q, a: c.a, g: null }));
    else continue;
    sql.exec("update rec set data = ?, by = case when by = ? then '' else by end where app = ? and id = ?", JSON.stringify(d), who, r.app, r.id);
  }
  return files;
}

// ----- Reporting -----

/** A copy of the reported thing, if this person can see it. */
export function copyFor(sql: SqlStorage, who: string, kind: string, id: string): { about: string; content: string; media: string | null } | null {
  if (kind === "message") {
    const m = sql.exec<{ sender: string; kind: string; body: string; at: number }>("select sender, kind, body, created_at as at from message where id = ? and deleted_at is null", id).toArray()[0];
    if (!m) return null;
    return { about: m.sender, content: JSON.stringify({ kind: m.kind, text: m.body, at: m.at }), media: null };
  }
  if (kind === "canvas") {
    const i = sql.exec<{ type: string; by: string; data: string; media: string | null; at: number }>("select type, by, data, media, created_at as at from canvas_item where id = ?", id).toArray()[0];
    return i ? { about: i.by, content: JSON.stringify({ kind: i.type, ...JSON.parse(i.data), at: i.at }), media: i.media } : null;
  }
  const l = sql.exec<{ by: string; data: string; media: string | null; at: number }>("select by, data, media, created_at as at from rec where app = 'letter' and id = ?", id).toArray()[0];
  if (!l || (l.by !== who && !JSON.parse(l.data).openedAt)) return null;
  return { about: l.by, content: JSON.stringify({ kind: "letter", ...JSON.parse(l.data), at: l.at }), media: l.media };
}
