// Everything the couple shares apart from the chat and the canvas: calendar,
// plans, letters, question rounds, the jar and the pot, the balcony, the maze
// and puzzles. One table of records in the CoupleRoom's own storage.
//
// A record is only ever sent through view(), which decides what each of the two
// may see. A sealed letter's words, answers still to be guessed and unopened
// notes therefore never leave the server early.
import { z } from "zod";
import { REC_TABLE } from "./canvas";
import { istDay } from "./lib/util";
import * as R from "./rules";

const HOUR = 36e5;
const DAY = 24 * HOUR;
export const UNDO_FOR = DAY; // a deleted task or plan can come back for this long
const KEEP = 4102444800000; // "no end date" for a photo still waiting for its day (year 2100)
const PHOTO_LIFE = 60 * DAY;
const SHOW_PAST = 60 * DAY; // done marks and past tasks older than this stay stored but aren't sent
const FULL = { jar: 20, pot: 12 } as const;
const DEEP_AFTER = 5;

const id = z.string().regex(/^[A-Za-z0-9_-]{2,40}$/);
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((s) => !Number.isNaN(Date.parse(s)));
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
const line = (max: number) => z.string().trim().max(max);
const link = z.url({ protocol: /^https?$/ }).max(500);
const slot = z.enum(Object.keys(R.SLOTS) as [string, ...string[]]);
const q = z.string().regex(/^[a-z]\d{1,2}$/);
const pick = z.number().int().min(0).max(3);

/** What a phone may write as a whole record. Unknown fields are dropped. */
const PUT = {
  task: z.object({
    t: line(60).min(1),
    cat: z.enum(["Home", "Family", "Help", "Meals", "Closeness", "Us"]),
    date,
    time: time.nullable(),
    who: z.string().max(64), // "us", "any" or a person's id
    days: z.array(z.number().int().min(0).max(6)).max(7), // Monday is 0; empty means just once
  }),
  tick: z.object({}),
  md: z.object({ t: line(60).min(1) }),
  trip: z.object({ name: line(40), y: z.number().int().min(2000).max(2100).optional(), m: z.number().int().min(0).max(11).optional() }),
  date: z.object({ name: line(40), d: date.optional(), tm: time.optional(), link: link.optional() }),
  letter: z.object({
    when: line(60).min(1),
    text: line(1500),
    link: link.optional(),
    color: z.enum(["sky", "peri", "lilac", "rose", "aqua", "butter"]),
    unlockAt: z.number().int().min(0).max(KEEP),
  }),
  round: z.object({ lv: z.enum(["light", "cozy", "deep"]), cards: z.array(z.object({ q, a: pick })).length(5) }),
  jig: z.object({ cols: z.number().int().min(2).max(5), rows: z.number().int().min(2).max(5), note: line(80) }),
};
type App = keyof typeof PUT | "jar" | "pot" | "garden" | "maze";
const MAX: Partial<Record<App, number>> = { task: 1000, tick: 20000, md: 2000, trip: 60, date: 200, letter: 300, round: 500, jig: 60 };
/** Either of the two can change or remove these, and removing can be undone. */
const COMMON = new Set<string>(["task", "trip", "date"]);
const PHOTO = new Set<string>(["trip", "date", "letter", "jig"]);

type Row = { app: App; id: string; by: string; data: string; media: string | null; created_at: number; updated_at: number; deleted_at: number | null };
export type Rec = { app: App; id: string; by: string; at: number; data: any; media: string | null; gone?: true };
type Ref = { app: string; id: string };
/** touched: records both phones need to hear about. value: a direct answer to the person who asked. */
export type Result = { error?: string; touched?: Ref[]; value?: unknown; metrics?: string[] };

type Round = { lv: string; cards: { q: string; a: number; g: number | null; why?: 1; rep?: string; rx?: string }[]; done?: number };
type Note = { id: string; c: string; t: string; by: string; at: number; open: 0 | 1 };
type Vessel = { h: Note[]; full: 0 | 1; ack: Record<string, 1>; kept: Record<string, string> };
type Maze = {
  seed: number; w: number; h: number; met: number | null; ack: Record<string, 1>;
  pl: Record<string, { pos: number; seen: string; used: number; day: string; walked: number }>;
};

const no = (error: string): Result => ({ error });

export class Shared {
  private members: string[] = [];

  constructor(private sql: SqlStorage) {
    sql.exec(REC_TABLE);
  }

  setMembers(ids: string[]) {
    this.members = [...ids].sort();
  }
  private other(me: string): string {
    return this.members.find((m) => m !== me) ?? "";
  }

  // ----- Storage -----

  private row(app: string, recId: string): Row | null {
    return this.sql.exec<Row>("select * from rec where app = ? and id = ?", app, recId).toArray()[0] ?? null;
  }
  private rows(app: string): Row[] {
    return this.sql.exec<Row>("select * from rec where app = ? and deleted_at is null order by created_at, id", app).toArray();
  }
  private write(app: string, recId: string, by: string, data: unknown, media: string | null = null) {
    const now = Date.now();
    this.sql.exec(
      `insert into rec (app, id, by, data, media, created_at, updated_at) values (?,?,?,?,?,?,?)
       on conflict (app, id) do update set data = excluded.data, media = excluded.media, updated_at = excluded.updated_at, deleted_at = null`,
      app, recId, by, JSON.stringify(data), media, now, now,
    );
  }
  private remove(app: string, recId: string) {
    this.sql.exec("delete from rec where app = ? and id = ?", app, recId);
  }
  /** Nothing uses this file any more: let the clean-up take it. */
  private abandon(media: string | null) {
    if (media) this.sql.exec("update media set created_at = 0 where id = ?", media);
  }
  private keepUntil(media: string | null, at: number) {
    if (media) this.sql.exec("update media set expires_at = ? where id = ?", at, media);
  }
  /** Only your own finished upload, and only in one place at a time. */
  private freshPhoto(me: string, media: string): boolean {
    return (
      this.sql.exec("select 1 from media where id = ? and by = ? and kind = 'photo' and ready = 1", media, me).toArray().length > 0 &&
      !this.sql.exec("select 1 from canvas_item where media = ? union all select 1 from rec where media = ?", media, media).toArray().length
    );
  }

  // ----- What each person may see -----

  view(who: string, app: string, recId: string): Rec | null {
    const r = this.row(app, recId);
    return r && !r.deleted_at ? this.show(who, r) : null;
  }
  private show(who: string, r: Row): Rec {
    const out: Rec = { app: r.app, id: r.id, by: r.by, at: r.created_at, data: JSON.parse(r.data), media: r.media };
    const mine = r.by === who;
    const d = out.data;
    if (r.app === "letter" && !mine && !d.openedAt) {
      out.data = { when: d.when, color: d.color, unlockAt: d.unlockAt };
      out.media = null;
    } else if (r.app === "round") {
      for (const c of (d as Round).cards as any[]) {
        if (mine && !d.done && c.g != null) c.g = -1; // guessed, but not what
        if (!mine && c.g == null) delete c.a;
      }
    } else if ((r.app === "jar" || r.app === "pot") && !d.full) {
      for (const h of (d as Vessel).h as any[]) if (h.by !== who && !h.open) delete h.t;
    } else if (r.app === "jig" && !mine && !d.solved) {
      delete d.note;
    }
    return out;
  }

  /** Everything one person's phone needs, plus the server's clock. */
  all(who: string) {
    const old = istDay(Date.now() - SHOW_PAST);
    const recs = this.sql
      .exec<Row>("select * from rec where deleted_at is null order by created_at, id")
      .toArray()
      .filter((r) => {
        if (r.app === "tick") return r.id.slice(-10) >= old;
        if (r.app === "md") return r.id >= old;
        if (r.app !== "task") return true;
        const d = JSON.parse(r.data);
        return d.days.length > 0 || d.date >= old;
      })
      .map((r) => this.show(who, r));
    return { recs, now: Date.now() };
  }

  // ----- Changes -----

  apply(me: string, msg: any): Result {
    const app = String(msg?.app);
    const recId = String(msg?.id);
    if (!this.members.includes(me)) return no("bad_item");
    switch (msg?.act) {
      case "put":
        return this.put(me, app, recId, msg);
      case "del":
        return this.del(me, app, recId);
      case "undo": {
        const r = this.row(app, recId);
        if (!r || !COMMON.has(app)) return no("gone");
        this.sql.exec("update rec set deleted_at = null where app = ? and id = ?", app, recId);
        return { touched: [{ app, id: recId }] };
      }
      case "open":
        return app === "letter" ? this.openLetter(me, recId) : no("unknown");
      case "guess":
      case "why":
      case "rep":
      case "rx":
        return app === "round" ? this.playRound(me, recId, msg.act, msg.data) : no("unknown");
      case "give":
      case "keep":
      case "next":
        return app === "jar" || app === "pot" ? this.vessel(me, app, recId, msg.act, msg.data) : no("unknown");
      case "solve": {
        const p = z.object({ t: z.number().min(1).max(1e6), moves: z.number().int().min(1).max(1e5) }).safeParse(msg.data);
        const r = this.row("jig", recId);
        if (app !== "jig" || !p.success) return no("bad_item");
        if (!r) return no("gone");
        const d = JSON.parse(r.data);
        if (r.by === me) return no("not_yours");
        if (d.solved) return { touched: [{ app, id: recId }] };
        this.write(app, recId, r.by, { ...d, solved: { ...p.data, at: Date.now() } }, r.media);
        return { touched: [{ app, id: recId }], metrics: ["jig_solved"] };
      }
      case "tend":
        return app === "garden" ? this.tend(me, msg.data) : no("unknown");
      case "walk":
      case "ack":
        return app === "maze" ? this.maze(me, recId, msg.act, msg.data) : no("unknown");
    }
    return no("unknown");
  }

  private put(me: string, app: string, recId: string, msg: any): Result {
    const schema = Object.hasOwn(PUT, app) ? PUT[app as keyof typeof PUT] : null;
    if (!schema) return no("unknown");
    const okId = app === "tick" ? /^[A-Za-z0-9_-]{2,40}\.\d{4}-\d{2}-\d{2}$/ : app === "md" ? /^\d{4}-\d{2}-\d{2}$/ : /^[A-Za-z0-9_-]{8,40}$/;
    if (!okId.test(recId)) return no("bad_item");
    const p = schema.safeParse(msg.data);
    if (!p.success) return no("bad_item");
    const data = p.data as any;
    const had = this.row(app, recId);
    const ref = [{ app, id: recId }];
    // A letter, a round or a puzzle can't be changed once it is on its way; a resend changes nothing.
    if (had && (app === "letter" || app === "round" || app === "jig")) return had.by === me ? { touched: ref } : no("bad_item");
    if (had?.deleted_at) return no("gone");
    if (!had && this.sql.exec<{ n: number }>("select count(*) as n from rec where app = ?", app).one().n >= (MAX[app as App] ?? 0)) return no("too_many");

    let media: string | null = null;
    if (PHOTO.has(app) && typeof msg.media === "string") {
      if (had?.media !== msg.media && !this.freshPhoto(me, msg.media)) return no("bad_media");
      media = msg.media;
    }
    const metrics: string[] = [];
    switch (app) {
      case "task":
        if (data.who !== "us" && data.who !== "any" && !this.members.includes(data.who)) return no("bad_item");
        data.days = [...new Set(data.days as number[])].sort();
        if (!had) metrics.push("task_add");
        break;
      case "tick":
        if (had) return { touched: ref };
        metrics.push("task_done");
        break;
      case "md":
        if (!had) metrics.push("md_set");
        break;
      case "trip":
        if (!data.name && !media) return no("bad_item");
        if (data.y == null || data.m == null) delete data.y, delete data.m;
        this.keepUntil(media, data.y == null ? KEEP : Date.UTC(data.y, data.m + 1, 1) + PHOTO_LIFE);
        if (!had) metrics.push("trip_add");
        break;
      case "date":
        if (!data.name && !media) return no("bad_item");
        if (!data.d) delete data.tm;
        this.keepUntil(media, data.d ? Date.parse(data.d) + DAY + PHOTO_LIFE : KEEP);
        if (!had) metrics.push("date_add");
        break;
      case "letter":
        if (!data.text && !data.link && !media && !data.when) return no("bad_item");
        data.unlockAt = Math.max(data.unlockAt, Date.now());
        this.keepUntil(media, KEEP);
        metrics.push("letter_send");
        break;
      case "round":
        if (new Set(data.cards.map((c: { q: string }) => c.q)).size !== 5) return no("bad_item");
        if (data.lv === "deep" && this.roundsDone() < DEEP_AFTER) return no("locked");
        for (const c of data.cards) c.g = null;
        metrics.push("round_send");
        break;
      case "jig":
        if (!media) return no("bad_media");
        this.keepUntil(media, Date.now() + PHOTO_LIFE);
        metrics.push("jig_send");
        break;
    }
    if (had && had.media !== media) this.abandon(had.media);
    this.write(app, recId, had?.by ?? me, data, media);
    return { touched: ref, metrics };
  }

  private del(me: string, app: string, recId: string): Result {
    const r = this.row(app, recId);
    const ref = [{ app, id: recId }];
    if (!r) return { touched: ref };
    if (COMMON.has(app)) {
      if (!r.deleted_at) this.sql.exec("update rec set deleted_at = ? where app = ? and id = ?", Date.now(), app, recId);
      return { touched: ref };
    }
    if (app === "tick" || app === "md") {
      this.remove(app, recId);
      return { touched: ref };
    }
    if (app === "letter" || app === "jig") {
      if (r.by !== me) return no("not_yours");
      if (app === "letter" && JSON.parse(r.data).openedAt) return no("opened");
      this.remove(app, recId);
      this.abandon(r.media);
      return { touched: ref };
    }
    return no("unknown");
  }

  // ----- Open When -----

  private openLetter(me: string, recId: string): Result {
    const r = this.row("letter", recId);
    if (!r) return no("gone");
    const d = JSON.parse(r.data);
    const ref = [{ app: "letter", id: recId }];
    if (r.by === me) return no("not_yours");
    if (d.openedAt) return { touched: ref };
    if (Date.now() < d.unlockAt) return no("sealed");
    d.openedAt = Date.now();
    this.write("letter", recId, r.by, d, r.media);
    this.keepUntil(r.media, Date.now() + PHOTO_LIFE);
    return { touched: ref, metrics: ["letter_open"] };
  }

  // ----- Do you know me? -----

  private roundsDone(): number {
    return this.rows("round").filter((r) => JSON.parse(r.data).done).length;
  }

  private playRound(me: string, recId: string, act: string, raw: unknown): Result {
    const p = z.object({ i: z.number().int().min(0).max(4), g: pick.optional(), text: line(280).optional(), e: z.enum(["😂", "😮", "🥹", "❤️"]).nullable().optional() }).safeParse(raw);
    if (!p.success) return no("bad_item");
    const r = this.row("round", recId);
    if (!r) return no("gone");
    const d = JSON.parse(r.data) as Round;
    const c = d.cards[p.data.i]!;
    const mine = r.by === me;
    const metrics: string[] = [];
    let value: unknown;
    if (act === "guess") {
      if (mine || p.data.g == null) return no("not_yours");
      if (c.g == null) {
        if (d.cards.findIndex((x) => x.g == null) !== p.data.i) return no("bad_item"); // in order
        c.g = p.data.g;
        if (d.cards.every((x) => x.g != null)) {
          d.done = Date.now();
          metrics.push("round_done");
        }
      }
      value = { a: c.a, g: c.g };
    } else if (!d.done) return no("bad_item");
    else if (act === "why") {
      if (mine) return no("not_yours");
      c.why = 1;
    } else if (act === "rep") {
      if (!mine || !c.why || !p.data.text) return no("bad_item");
      c.rep = p.data.text;
    } else {
      if (!mine) return no("not_yours");
      if (p.data.e) c.rx = p.data.e;
      else delete c.rx;
    }
    this.write("round", recId, r.by, d);
    return { touched: [{ app: "round", id: recId }], value, metrics };
  }

  // ----- Thank-you Jar and Compliments -----
  // One record per jar, numbered. A full one stays until both have seen it opened.

  private vessel(me: string, app: "jar" | "pot", recId: string, act: string, raw: unknown): Result {
    const load = (r: Row) => JSON.parse(r.data) as Vessel;
    if (act === "give") {
      const p = z.object({ id: z.string().regex(/^[A-Za-z0-9_-]{8,40}$/), c: z.string().regex(/^[a-z]{2,8}$/), t: line(80).min(1) }).safeParse(raw);
      if (!p.success) return no("bad_item");
      const all = this.rows(app);
      const again = all.find((r) => load(r).h.some((h) => h.id === p.data.id));
      if (again) return { touched: [{ app, id: again.id }] };
      const last = all.sort((a, b) => Number(a.id) - Number(b.id)).at(-1);
      const n = last ? (load(last).full ? Number(last.id) + 1 : Number(last.id)) : 1;
      const v: Vessel = last && String(n) === last.id ? load(last) : { h: [], full: 0, ack: {}, kept: {} };
      v.h.push({ ...p.data, by: me, at: Date.now(), open: 0 });
      // Give one, open one: the oldest of theirs that is still closed.
      const opened = v.h.find((h) => h.by !== me && !h.open);
      if (opened) opened.open = 1;
      const metrics = [`${app}_add`];
      if (v.h.length >= FULL[app]) {
        v.full = 1;
        metrics.push(`${app}_full`);
      }
      this.write(app, String(n), last && String(n) === last.id ? last.by : me, v);
      return { touched: [{ app, id: String(n) }], value: { n, opened: opened?.id ?? null }, metrics };
    }
    const r = this.row(app, recId);
    if (!r) return { touched: [{ app, id: recId }] };
    const v = load(r);
    if (!v.full) return no("bad_item");
    if (act === "keep") {
      const h = v.h.find((x) => x.id === (raw as any)?.id);
      if (!h || v.kept[me]) return no("bad_item");
      v.kept[me] = h.id;
    } else {
      v.ack[me] = 1;
      if (this.members.every((m) => v.ack[m])) {
        // The number must not be used again, so a finished jar leaves an empty next one behind.
        const n = String(Number(recId) + 1);
        const fresh = this.row(app, n) ? [] : [{ app, id: n }];
        if (fresh.length) this.write(app, n, me, { h: [], full: 0, ack: {}, kept: {} } satisfies Vessel);
        this.remove(app, recId);
        return { touched: [{ app, id: recId }, ...fresh] };
      }
    }
    this.write(app, recId, r.by, v);
    return { touched: [{ app, id: recId }] };
  }

  // ----- Our Balcony -----

  private tend(me: string, raw: unknown): Result {
    const p = z
      .discriminatedUnion("do", [
        z.object({ do: z.literal("start") }),
        z.object({ do: z.literal("water"), slots: z.array(slot).min(1).max(11) }),
        z.object({ do: z.literal("plant"), slot, k: z.string().max(12), col: z.number().int().min(0).max(5) }),
        z.object({ do: z.literal("colour"), slot, col: z.number().int().min(0).max(5) }),
        z.object({ do: z.literal("remove"), slot }),
        z.object({ do: z.literal("prop"), k: z.string().max(12), on: z.boolean() }),
        z.object({ do: z.literal("skin"), k: z.string().max(12) }),
        z.object({ do: z.literal("unlock"), k: z.string().max(12) }),
      ])
      .safeParse(raw);
    if (!p.success) return no("bad_item");
    const a = p.data;
    const now = Date.now();
    const r = this.row("garden", "g");
    const ref = [{ app: "garden", id: "g" }];
    if (!r && a.do !== "start") return no("gone");
    if (r && a.do === "start") return { touched: ref };
    const g: R.Garden = r ? JSON.parse(r.data) : R.newGarden(now, me);
    const metrics: string[] = [];
    R.grow(g, now);
    const say = (txt: string, s?: string) => R.note(g, { t: now, who: me, txt, s });
    const owns = (pack?: string) => !pack || Boolean(g.owned[pack]);
    switch (a.do) {
      case "water": {
        let n = 0;
        for (const s of new Set(a.slots)) {
          const pot = g.pots[s];
          if (!pot) continue;
          if (now - pot.lw > 10 * 60e3 || !g.log.some((l) => l.s === s && l.txt.startsWith("watered") && l.t >= pot.lw)) say(`watered the ${R.lower(pot.k)}`, s);
          pot.lw = now;
          delete pot.warn;
          n++;
        }
        if (!n) return { error: "gone", touched: ref };
        metrics.push("garden_water");
        break;
      }
      case "plant": {
        const kind = Object.hasOwn(R.PLANTS, a.k) ? R.PLANTS[a.k]! : null;
        if (!kind || !kind.fit.includes(R.SLOTS[a.slot]!)) return no("bad_item");
        if (!owns(kind.pack)) return no("locked");
        if (g.pots[a.slot]) return { error: "taken", touched: ref };
        g.pots[a.slot] = { k: a.k, g: 0, col: kind.cols ? a.col % kind.cols.length : 0, at: now, lw: now, lt: now, by: me };
        say(`planted ${R.lower(a.k)} seeds`, a.slot);
        metrics.push("garden_plant");
        break;
      }
      case "colour": {
        const pot = g.pots[a.slot];
        const kind = pot && R.PLANTS[pot.k];
        if (!pot || !kind) return { error: "gone", touched: ref };
        if (!kind.cols || a.col >= kind.cols.length) return no("bad_item");
        if (pot.col !== a.col) {
          pot.col = a.col;
          say(`made the ${R.lower(pot.k)} ${kind.cn![a.col]!.toLowerCase()}`, a.slot);
        }
        break;
      }
      case "remove": {
        const pot = g.pots[a.slot];
        if (!pot) break;
        say(`pulled out the ${R.lower(pot.k)}`, a.slot);
        g.pots[a.slot] = null;
        break;
      }
      case "prop": {
        const prop = Object.hasOwn(R.PROPS, a.k) ? R.PROPS[a.k]! : null;
        if (!prop) return no("bad_item");
        if (!owns(prop.pack)) return no("locked");
        if (Boolean(g.props[a.k]) !== a.on) {
          g.props[a.k] = a.on ? 1 : 0;
          say(`${a.on ? "put up" : "took down"} the ${prop.n.toLowerCase()}`);
        }
        break;
      }
      case "skin": {
        const skin = Object.hasOwn(R.SKINS, a.k) ? R.SKINS[a.k]! : null;
        if (!skin) return no("bad_item");
        if (!owns(skin.pack)) return no("locked");
        if (g.skin !== a.k) {
          g.skin = a.k;
          say(`switched the balcony to ${skin.n}`);
        }
        break;
      }
      case "unlock":
        // Free during the test. Before payments, this must check a real purchase.
        if (!R.PACKS.includes(a.k)) return no("bad_item");
        g.owned[a.k] = 1;
        metrics.push("garden_pack");
        break;
    }
    this.write("garden", "g", r?.by ?? me, g);
    return { touched: ref, metrics };
  }

  // ----- Meet Halfway -----
  // One record per maze, numbered by level. A solved one stays until both have seen it.

  private newMaze(lv: number): Maze {
    const { w, h } = R.mazeSize(lv);
    const pl: Maze["pl"] = {};
    this.members.forEach((m, i) => {
      const pos = i ? w - 1 : (h - 1) * w; // opposite corners
      pl[m] = { pos, seen: R.packCells([pos], w * h), used: 0, day: istDay(), walked: 0 };
    });
    return { seed: 1 + Math.floor(Math.random() * 1e9), w, h, met: null, ack: {}, pl };
  }

  private maze(me: string, recId: string, act: string, raw: any): Result {
    if (act === "walk" && raw?.start) {
      const all = this.rows("maze");
      if (all.length) return { touched: all.map((r) => ({ app: "maze", id: r.id })) };
      this.write("maze", "0", me, this.newMaze(0));
      return { touched: [{ app: "maze", id: "0" }] };
    }
    const r = this.row("maze", recId);
    const ref = [{ app: "maze", id: recId }];
    if (!r) return { error: act === "ack" ? undefined : "gone", touched: ref };
    const m = JSON.parse(r.data) as Maze;
    if (act === "ack") {
      if (!m.met) return no("bad_item");
      m.ack[me] = 1;
      if (this.members.every((x) => m.ack[x])) this.remove("maze", recId);
      else this.write("maze", recId, r.by, m);
      return { touched: ref };
    }
    if (m.met) return { error: "met", touched: ref };
    const path = z.array(z.number().int().min(0)).min(1).max(R.STEPS).safeParse(raw?.path);
    const p = m.pl[me];
    const them = m.pl[this.other(me)];
    if (!path.success || !p || !them) return no("bad_item");
    if (p.day !== istDay()) {
      p.day = istDay();
      p.used = 0;
    }
    if (p.used + path.data.length > R.STEPS) return { error: "dark", touched: ref };
    const walls = R.genMaze(m.w, m.h, m.seed);
    const mine = R.unpackCells(p.seen);
    const theirs = R.unpackCells(them.seen);
    for (const cell of path.data) {
      if (cell >= m.w * m.h || !R.joined(walls, m.w, p.pos, cell)) return { error: "bad_item", touched: ref };
      p.pos = cell;
      p.used++;
      p.walked++;
      mine.add(cell);
      if (theirs.has(cell)) {
        m.met = Date.now();
        break;
      }
    }
    p.seen = R.packCells(mine, m.w * m.h);
    this.write("maze", recId, r.by, m);
    const metrics = ["maze_walk"];
    if (m.met) {
      const next = String(Number(recId) + 1);
      this.write("maze", next, me, this.newMaze(Number(next)));
      ref.push({ app: "maze", id: next });
      metrics.push("maze_met");
    }
    return { touched: ref, metrics };
  }

  // ----- Clean-up -----

  /** Deleted things past their undo, and photos past their day. Run before the canvas clean-up, which finds the files. */
  due(now: number): Ref[] {
    const touched: Ref[] = [];
    for (const r of this.sql.exec<Row>("select * from rec where deleted_at <= ?", now - UNDO_FOR).toArray()) {
      this.abandon(r.media);
      this.remove(r.app, r.id);
    }
    for (const r of this.sql.exec<Row>("select rec.* from rec join media m on m.id = rec.media where m.expires_at <= ?", now).toArray()) {
      this.abandon(r.media);
      if (r.app === "jig") this.remove(r.app, r.id); // a puzzle is nothing without its photo
      else this.sql.exec("update rec set media = null where app = ? and id = ?", r.app, r.id);
      touched.push({ app: r.app, id: r.id });
    }
    return touched;
  }

  nextDue(): number | null {
    return this.sql.exec<{ at: number | null }>(`select min(deleted_at) + ${UNDO_FOR} as at from rec where deleted_at is not null`).one().at;
  }

  wipe() {
    this.sql.exec("delete from rec");
  }
}
