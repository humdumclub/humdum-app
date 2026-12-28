// One CoupleRoom per couple. It holds the couple's chat history and activity
// log in its own SQLite storage (so no single database fills up as couples
// grow), delivers live events over WebSockets, and rolls up daily counts
// into D1 for analytics. It never sees anyone outside the couple: the Worker
// checks the session and membership before forwarding a connection here.
import { DurableObject } from "cloudflare:workers";
import { Canvas } from "./canvas";
import { copyFor, dueBetween, forget, morning, nextDueAt, ownThings, QUIET, quietUntil, TELL, type Quiet } from "./care";
import type { Env } from "./env";
import { istDay } from "./lib/util";
import { notify, type Note } from "./push";
import { Shared } from "./shared";

/** away: the app is open but not on screen. at: when this phone connected. */
type Attachment = { userId: string; away?: boolean; at?: number };

export type ChatMessage = {
  seq: number;
  id: string;
  clientId: string;
  sender: string;
  kind: "text" | "sticker";
  body: string;
  createdAt: number;
  deletedAt: number | null;
  /** Reactions on this message: user id to sticker key. */
  re?: Record<string, string>;
};

type MessageRow = Omit<ChatMessage, "re">;

const STICKER = /^[a-z0-9_-]{1,32}(:[a-z0-9_-]{1,32})?$/i;
/** Content-free usage counts the app may report. Never says who, only how often per couple. */
const TRACK = new Set(["open_adjust", "open_mood", "open_translator", "add_pack", "add_theme"]);
const IST_MS = 5.5 * 60 * 60 * 1000;
const DAY = 24 * 60 * 60 * 1000;

const MAX_TEXT = 4000;
const ROLLUP_EVERY_MS = 60 * 60 * 1000; // flush daily counts to D1 hourly

export class CoupleRoom extends DurableObject<Env> {
  private sql: SqlStorage;
  private canvas!: Canvas;
  private shared!: Shared;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    ctx.blockConcurrencyWhile(async () => {
      this.prepare();
    });
    // Answer keep-alive pings without waking the object.
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('{"t":"ping"}', '{"t":"pong"}'));
  }

  private prepare() {
    this.migrate();
    this.canvas = new Canvas(this.sql);
    this.shared = new Shared(this.sql);
    this.shared.setMembers(this.members());
  }
  private members(): string[] {
    return JSON.parse(this.meta("members") ?? "[]");
  }

  private migrate() {
    this.sql.exec(`
      create table if not exists meta (key text primary key, value text not null);
      create table if not exists message (
        seq integer primary key autoincrement,
        id text not null unique,
        client_id text not null unique,
        sender text not null,
        kind text not null,
        body text not null,
        created_at integer not null,
        deleted_at integer
      );
      create table if not exists activity (
        seq integer primary key autoincrement,
        actor text not null,
        type text not null,
        meta text,
        created_at integer not null
      );
      create index if not exists activity_created on activity (created_at);
      -- One reaction per person per message. A removed reaction keeps its row with no
      -- sticker, so a phone that was offline learns about the removal from its rev.
      create table if not exists reaction (
        message_id text not null,
        user_id text not null,
        sticker text,
        rev integer not null,
        primary key (message_id, user_id)
      );
      create index if not exists reaction_rev on reaction (rev);
      create table if not exists seen (user_id text primary key, seq integer not null);
      create table if not exists daily (day text not null, metric text not null, n integer not null, primary key (day, metric));
      -- When each person was last notified about each kind of thing, and what quiet hours are holding back.
      create table if not exists pinged (user_id text not null, kind text not null, at integer not null, primary key (user_id, kind));
      create table if not exists held (user_id text not null, kind text not null, due integer not null, primary key (user_id, kind));
    `);
  }

  private coupleId(): string | null {
    const row = this.sql.exec<{ value: string }>("select value from meta where key = 'couple_id'").toArray()[0];
    return row?.value ?? null;
  }

  private bump(metric: string) {
    this.sql.exec(
      "insert into daily (day, metric, n) values (?, ?, 1) on conflict (day, metric) do update set n = n + 1",
      istDay(),
      metric,
    );
  }

  private async ensureAlarm() {
    await this.wakeBy(Date.now() + ROLLUP_EVERY_MS);
  }

  /** There is one alarm per room: keep the earliest reason to wake. */
  private async wakeBy(at: number | null) {
    if (at === null) return;
    const set = await this.ctx.storage.getAlarm();
    if (set === null || set > at) await this.ctx.storage.setAlarm(Math.max(at, Date.now() + 1000));
  }

  private meta(key: string): string | null {
    return this.sql.exec<{ value: string }>("select value from meta where key = ?", key).toArray()[0]?.value ?? null;
  }
  private setMeta(key: string, value: string) {
    this.sql.exec("insert into meta (key, value) values (?, ?) on conflict (key) do update set value = excluded.value", key, value);
  }

  /** Who the two are. The Worker says so each time, from the membership table. */
  private know(members: string[]) {
    const now = JSON.stringify([...members].sort());
    if (members.length !== 2 || this.meta("members") === now) return;
    this.setMeta("members", now);
    this.shared.setMembers(members);
  }

  /** Send changed records to every phone but one, each person getting only what they may see. */
  private tell(refs: { app: string; id: string }[], except?: WebSocket) {
    const views = new Map<string, string>();
    for (const ws of this.ctx.getWebSockets()) {
      const who = (ws.deserializeAttachment() as Attachment | null)?.userId;
      if (!who || ws === except) continue;
      if (!views.has(who)) views.set(who, JSON.stringify({ t: "rec", recs: this.viewAll(who, refs) }));
      try {
        ws.send(views.get(who)!);
      } catch {
        /* socket closing */
      }
    }
  }
  private viewAll(who: string, refs: { app: string; id: string }[]) {
    return refs.map((r) => this.shared.view(who, r.app, r.id) ?? { ...r, gone: true });
  }

  private broadcast(payload: unknown, except?: WebSocket) {
    const text = JSON.stringify(payload);
    for (const ws of this.ctx.getWebSockets()) {
      if (ws === except) continue;
      try {
        ws.send(text);
      } catch {
        /* socket closing */
      }
    }
  }

  private online(except?: WebSocket): string[] {
    const ids = new Set<string>();
    for (const ws of this.ctx.getWebSockets()) {
      if (ws === except) continue;
      const a = ws.deserializeAttachment() as Attachment | null;
      if (a) ids.add(a.userId);
    }
    return [...ids];
  }

  // ----- WebSocket entry (called by the Worker after it checked membership) -----

  async fetch(request: Request): Promise<Response> {
    const userId = request.headers.get("x-user-id");
    const coupleId = request.headers.get("x-couple-id");
    if (!userId || !coupleId || request.headers.get("upgrade") !== "websocket") {
      return new Response("expected websocket", { status: 400 });
    }
    this.know((request.headers.get("x-members") ?? "").split(",").filter(Boolean));
    if (!this.coupleId()) this.sql.exec("insert into meta (key, value) values ('couple_id', ?)", coupleId);

    const { 0: client, 1: server } = new WebSocketPair();
    this.ctx.acceptWebSocket(server, [userId]);
    server.serializeAttachment({ userId, at: Date.now() } satisfies Attachment);
    this.caughtUp(userId);
    server.send(JSON.stringify({ t: "hello", you: userId, online: this.online(), lastSeq: this.lastSeq() }));
    this.broadcast({ t: "presence", online: this.online() }, server);
    await this.wake();
    return new Response(null, { status: 101, webSocket: client });
  }

  private lastSeq(): number {
    const row = this.sql.exec<{ s: number | null }>("select max(seq) as s from message").toArray()[0];
    return row?.s ?? 0;
  }

  private lastRev(): number {
    return this.sql.exec<{ r: number | null }>("select max(rev) as r from reaction").one().r ?? 0;
  }

  private seenSeq(userId: string): number {
    return this.sql.exec<{ seq: number }>("select seq from seen where user_id = ?", userId).toArray()[0]?.seq ?? 0;
  }

  private withReactions(rows: ChatMessage[]): ChatMessage[] {
    if (!rows.length) return rows;
    const seqs = rows.map((r) => r.seq);
    const found = this.sql
      .exec<{ id: string; who: string; k: string }>(
        `select r.message_id as id, r.user_id as who, r.sticker as k
           from reaction r join message m on m.id = r.message_id
          where r.sticker is not null and m.seq between ? and ?`,
        Math.min(...seqs),
        Math.max(...seqs),
      )
      .toArray();
    const by = new Map<string, Record<string, string>>();
    for (const f of found) by.set(f.id, { ...by.get(f.id), [f.who]: f.k });
    return rows.map((r) => (by.has(r.id) ? { ...r, re: by.get(r.id) } : r));
  }

  /** This week's shared counts for the nudge strip. */
  private pulse(userId: string) {
    const now = Date.now();
    const n = (sql: string, ...args: (string | number)[]) => this.sql.exec<{ n: number }>(sql, ...args).one().n;
    const stickers = n("select count(*) as n from message where kind = 'sticker' and created_at > ?", now - 7 * DAY);
    const fav = this.sql
      .exec<{ k: string }>(
        `select body as k from message where kind = 'sticker' and sender <> ? and created_at > ?
          group by body order by count(*) desc, max(seq) desc limit 1`,
        userId,
        now - 14 * DAY,
      )
      .toArray()[0];
    // Days (IST) on which both people sent something, counted back from today without a gap.
    const both = new Set(
      this.sql
        .exec<{ d: number }>(
          `select cast((created_at + ?) / ? as integer) as d from message where created_at > ?
            group by d having count(distinct sender) = 2`,
          IST_MS,
          DAY,
          now - 60 * DAY,
        )
        .toArray()
        .map((r) => r.d),
    );
    let day = Math.floor((now + IST_MS) / DAY);
    if (!both.has(day)) day--; // today isn't over yet
    let streak = 0;
    while (both.has(day)) {
      streak++;
      day--;
    }
    return { stickers, partnerFav: fav?.k ?? null, streak };
  }

  async webSocketMessage(ws: WebSocket, data: string | ArrayBuffer) {
    const me = (ws.deserializeAttachment() as Attachment | null)?.userId;
    if (!me || typeof data !== "string" || data.length > 16_000) return;
    let msg: any;
    try {
      msg = JSON.parse(data);
    } catch {
      return;
    }

    switch (msg?.t) {
      case "msg": {
        const kind = msg.kind === "sticker" ? "sticker" : "text";
        const body = typeof msg.body === "string" ? msg.body : "";
        const clientId = typeof msg.clientId === "string" ? msg.clientId.slice(0, 64) : "";
        if (!clientId || !body.trim()) return ws.send(JSON.stringify({ t: "error", code: "empty", clientId }));
        if (kind === "text" && body.length > MAX_TEXT) return ws.send(JSON.stringify({ t: "error", code: "too_long", clientId }));
        if (kind === "sticker" && !STICKER.test(body)) {
          return ws.send(JSON.stringify({ t: "error", code: "bad_sticker", clientId }));
        }
        // Idempotent: a retry with the same clientId never creates a duplicate.
        const existing = this.sql.exec<MessageRow>(
          "select seq, id, client_id as clientId, sender, kind, body, created_at as createdAt, deleted_at as deletedAt from message where client_id = ?",
          clientId,
        ).toArray()[0];
        if (existing && existing.sender !== me) return ws.send(JSON.stringify({ t: "error", code: "bad_id", clientId }));
        if (existing) return ws.send(JSON.stringify({ t: "msg", m: existing }));

        const m = {
          id: crypto.randomUUID(),
          clientId,
          sender: me,
          kind,
          body,
          createdAt: Date.now(),
        };
        const seq = this.sql
          .exec<{ seq: number }>(
            "insert into message (id, client_id, sender, kind, body, created_at) values (?, ?, ?, ?, ?, ?) returning seq",
            m.id,
            m.clientId,
            m.sender,
            m.kind,
            m.body,
            m.createdAt,
          )
          .one().seq;
        this.bump(kind === "sticker" ? "sticker" : "msg");
        await this.ensureAlarm();
        this.broadcast({ t: "msg", m: { ...m, seq, deletedAt: null } });
        this.tellPartner(me, kind === "sticker" ? "sticker" : "msg");
        return;
      }
      case "sync": {
        // Reconnect: send everything after the last seq the client saw.
        const after = Number.isFinite(msg.afterSeq) ? Number(msg.afterSeq) : 0;
        const rows = this.sql
          .exec<MessageRow>(
            "select seq, id, client_id as clientId, sender, kind, body, created_at as createdAt, deleted_at as deletedAt from message where seq > ? order by seq limit 200",
            after,
          )
          .toArray();
        const afterRev = Number.isFinite(msg.afterRev) ? Number(msg.afterRev) : 0;
        const reactions = this.sql
          .exec<{ id: string; who: string; k: string | null }>(
            "select message_id as id, user_id as who, sticker as k from reaction where rev > ? order by rev",
            afterRev,
          )
          .toArray();
        return ws.send(
          JSON.stringify({ t: "sync", messages: this.withReactions(rows), more: rows.length === 200, reactions, rev: this.lastRev() }),
        );
      }
      case "react": {
        // k is a sticker key, or null to take the reaction back.
        const id = typeof msg.id === "string" ? msg.id : "";
        const k = msg.k === null ? null : typeof msg.k === "string" && STICKER.test(msg.k) ? msg.k : undefined;
        if (k === undefined) return;
        if (!this.sql.exec("select 1 from message where id = ? and deleted_at is null", id).toArray().length) return;
        const rev = this.lastRev() + 1;
        this.sql.exec(
          `insert into reaction (message_id, user_id, sticker, rev) values (?, ?, ?, ?)
           on conflict (message_id, user_id) do update set sticker = excluded.sticker, rev = excluded.rev`,
          id,
          me,
          k,
          rev,
        );
        if (k) {
          this.bump("reaction");
          await this.ensureAlarm();
        }
        return this.broadcast({ t: "react", id, who: me, k, rev });
      }
      case "seen": {
        // How far this person has read. Only their own devices are told: there are no read receipts.
        const seq = Math.min(Number.isFinite(msg.seq) ? Math.floor(msg.seq) : 0, this.lastSeq());
        if (seq <= this.seenSeq(me)) return;
        this.sql.exec("insert into seen (user_id, seq) values (?, ?) on conflict (user_id) do update set seq = excluded.seq", me, seq);
        this.sql.exec("delete from pinged where user_id = ? and kind = 'chat'", me);
        for (const other of this.ctx.getWebSockets(me)) if (other !== ws) other.send(JSON.stringify({ t: "seen", seq }));
        return;
      }
      case "track": {
        if (!TRACK.has(msg.type)) return;
        this.bump(`app_${msg.type}`);
        return this.ensureAlarm();
      }
      case "cv.all":
        return ws.send(JSON.stringify({ t: "cv.all", ...this.canvas.all(), since: this.meta("since") }));
      case "cv.add":
      case "cv.edit":
      case "cv.move":
      case "cv.del":
      case "cv.undo": {
        const op = typeof msg.op === "string" ? msg.op.slice(0, 64) : "";
        const r = this.canvas.apply(me, msg);
        if (r.metric) this.bump(r.metric);
        // Others hear it before the sender is told it's done, so both phones settle on the same order.
        if (r.tell) this.broadcast(r.tell, ws);
        ws.send(JSON.stringify({ t: "cv.ok", op, error: r.error, tell: r.error ? undefined : r.tell }));
        if (r.metric) await this.ensureAlarm();
        if (r.metric) this.tellPartner(me, r.metric);
        return this.wake();
      }
      case "rec.all":
        return ws.send(JSON.stringify({ t: "rec.all", ...this.shared.all(me) }));
      case "rec.do": {
        const op = typeof msg.op === "string" ? msg.op.slice(0, 64) : "";
        const r = this.shared.apply(me, msg);
        for (const m of r.metrics ?? []) this.bump(m);
        if (r.touched && !r.error) this.tell(r.touched, ws);
        ws.send(JSON.stringify({ t: "rec.ok", op, error: r.error, value: r.value, recs: this.viewAll(me, r.touched ?? []), now: Date.now() }));
        if (r.metrics?.length) await this.ensureAlarm();
        for (const m of r.metrics ?? []) this.tellPartner(me, m);
        // A walk or a watering changes nothing that is waiting on the clock.
        return msg.app === "garden" || msg.app === "maze" ? undefined : this.wake();
      }
      case "since": {
        // The day they got together, shared by both.
        if (typeof msg.date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(msg.date)) return;
        this.setMeta("since", msg.date);
        return this.broadcast({ t: "since", date: msg.date });
      }
      case "away": {
        // The app went off screen or came back. Someone looking at the app needs no notification.
        ws.serializeAttachment({ userId: me, at: Date.now(), away: msg.on === true } satisfies Attachment);
        if (msg.on !== true) this.caughtUp(me);
        return;
      }
      case "typing":
        return this.broadcast({ t: "typing", who: me }, ws);
      default:
        return;
    }
  }

  async webSocketClose(ws: WebSocket, code: number) {
    try {
      ws.close(code, "bye");
    } catch {
      /* already closed */
    }
    this.broadcast({ t: "presence", online: this.online(ws) }, ws);
  }

  async webSocketError(ws: WebSocket) {
    this.broadcast({ t: "presence", online: this.online(ws) }, ws);
  }

  // ----- RPC from the Worker -----

  /** Snapshot for opening the app. Newest message first. */
  async open(userId: string, members: string[]) {
    this.know(members);
    return {
      messages: await this.history(null, 50),
      rev: this.lastRev(),
      seen: this.seenSeq(userId),
      pulse: this.pulse(userId),
      canvas: this.canvas.all(),
      since: this.meta("since"),
      shared: this.shared.all(userId),
    };
  }

  async renamed(who: string, name: string) {
    this.broadcast({ t: "name", who, name });
  }

  /** Older messages for scrolling up. Newest first. */
  async history(beforeSeq: number | null, limit = 50): Promise<ChatMessage[]> {
    const n = Math.min(Math.max(limit, 1), 100);
    const rows = this.sql
      .exec<MessageRow>(
        `select seq, id, client_id as clientId, sender, kind, body, created_at as createdAt, deleted_at as deletedAt
           from message where (? is null or seq < ?) order by seq desc limit ?`,
        beforeSeq,
        beforeSeq,
        n,
      )
      .toArray();
    return this.withReactions(rows).map((r) => (r.deletedAt ? { ...r, body: "" } : r));
  }

  /** Record a couple activity (task done, garden watered...). Content-free. */
  async logActivity(actor: string, type: string, meta?: Record<string, string | number>) {
    this.sql.exec(
      "insert into activity (actor, type, meta, created_at) values (?, ?, ?, ?)",
      actor,
      type.slice(0, 40),
      meta ? JSON.stringify(meta).slice(0, 500) : null,
      Date.now(),
    );
    this.bump(`act_${type.slice(0, 32)}`);
    await this.ensureAlarm();
    this.broadcast({ t: "activity", actor, type });
  }

  // ----- Photos and videos: the Worker stores the file, the room keeps the ledger -----

  async reserveMedia(m: { id: string; by: string; kind: "photo" | "video"; mime: string; bytes: number }) {
    const ok = this.canvas.reserve(m);
    await this.wakeBy(this.canvas.nextDue());
    return ok;
  }
  async mediaReady(id: string) {
    this.canvas.ready(id);
  }
  async dropMedia(id: string) {
    this.canvas.drop(id);
  }

  /** The couple unlinked: everything is kept, unreachable, for 30 days and then erased. */
  async archive() {
    this.setMeta("erase_at", String(Date.now() + 30 * DAY));
    this.sql.exec("delete from held");
    await this.wakeBy(Date.now() + 30 * DAY);
    await this.closeAll("unlinked");
  }

  // ----- Looking after people -----

  /** Everything this person added, as JSON. */
  async own(who: string): Promise<string> {
    return JSON.stringify({ since: this.meta("since"), ...ownThings(this.sql, who) });
  }
  async ownsMedia(who: string, id: string) {
    return this.sql.exec("select 1 from media where id = ? and by = ? and ready = 1", id, who).toArray().length > 0;
  }
  async reportCopy(who: string, kind: string, id: string) {
    return copyFor(this.sql, who, kind, id);
  }

  /** Someone deleted their account. The space is already closed; take out everything they added. */
  async forget(who: string, coupleId: string) {
    const files = forget(this.sql, who);
    this.setMeta("forgot_at", String(Date.now()));
    for (let i = 0; i < files.length; i += 500) await this.env.MEDIA.delete(files.slice(i, i + 500).map((id) => `c/${coupleId}/${id}`));
    for (const id of files) this.canvas.drop(id);
  }

  /** The end of a space: files first, then the counts and the couple itself, then this room's storage. */
  async erase(coupleId: string) {
    for (;;) {
      const page = await this.env.MEDIA.list({ prefix: `c/${coupleId}/`, limit: 500 });
      if (page.objects.length) await this.env.MEDIA.delete(page.objects.map((o) => o.key));
      if (!page.truncated) break;
    }
    const DB = this.env.DB;
    await DB.batch([
      DB.prepare("delete from couple_daily_stats where couple_id = ?").bind(coupleId),
      DB.prepare("delete from partner_invite where couple_id = ?").bind(coupleId),
      DB.prepare("delete from couple_member where couple_id = ?").bind(coupleId),
      DB.prepare("delete from couple where id = ?").bind(coupleId),
    ]);
    await this.ctx.storage.deleteAlarm();
    await this.ctx.storage.deleteAll();
    this.prepare();
  }

  /**
   * Put this room back to how it was at a moment in the last 30 days (admin only).
   * Gives back a bookmark that undoes it. Refused if someone has been forgotten
   * since then, because going back would bring their things back.
   */
  async rewind(to: number | string): Promise<{ undo?: string; error?: string }> {
    if (typeof to === "number" && Number(this.meta("forgot_at") ?? 0) > to) return { error: "forgotten" };
    try {
      const mark = typeof to === "string" ? to : await this.ctx.storage.getBookmarkForTime(to);
      const undo = await this.ctx.storage.onNextSessionRestoreBookmark(mark);
      // Restart only after the answer has left.
      setTimeout(() => this.ctx.abort("rewind"), 200);
      return { undo };
    } catch (err) {
      console.error("rewind failed", err);
      return { error: "unavailable" };
    }
  }

  // ----- Notifications -----

  /** Is this person looking at the app right now? */
  private here(who: string): boolean {
    return this.ctx.getWebSockets(who).some((ws) => {
      const a = ws.deserializeAttachment() as Attachment | null;
      // A phone that lost signal can look connected for minutes, but its pings stop.
      const heard = Math.max(this.ctx.getWebSocketAutoResponseTimestamp(ws)?.getTime() ?? 0, a?.at ?? 0);
      return ws.readyState === WebSocket.OPEN && !a?.away && Date.now() - heard < 60_000;
    });
  }
  private caughtUp(who: string) {
    this.sql.exec("delete from pinged where user_id = ?", who);
    this.sql.exec("delete from held where user_id = ?", who);
  }

  private tellPartner(from: string, what: string) {
    const about = Object.hasOwn(TELL, what) ? TELL[what]! : null;
    const to = this.members().find((m) => m !== from);
    if (!about || !to || this.here(to)) return;
    const last = this.sql.exec<{ at: number }>("select at from pinged where user_id = ? and kind = ?", to, about.kind).toArray()[0]?.at ?? 0;
    if (Date.now() - last < about.everyMin * 60_000 && !what.endsWith("_full")) return;
    this.later(this.ping(to, about.kind, (name) => ({ title: about.text(name), go: about.go, tag: about.kind })));
  }
  private later(p: Promise<unknown>) {
    this.ctx.waitUntil(p.catch((err) => console.warn("notify failed", err instanceof Error ? err.message : "error")));
  }

  /** Send now, or hold it until this person's quiet hours are over. */
  private async ping(to: string, kind: string, note: (partner: string) => Note) {
    const who = await this.env.DB.prepare(
      `select (select settings from user_settings where user_id = ?1) as settings,
              (select name from "user" where id = ?2) as partner,
              exists(select 1 from push_sub where user_id = ?1) as listening`,
    )
      .bind(to, this.members().find((m) => m !== to) ?? "")
      .first<{ settings: string | null; partner: string | null; listening: number }>();
    if (!who?.listening) return;
    const quiet: Quiet = { ...QUIET, ...(JSON.parse(who.settings ?? "{}").quiet ?? {}) };
    const until = quietUntil(quiet, Date.now());
    if (until) {
      this.sql.exec("insert into held (user_id, kind, due) values (?, ?, ?) on conflict (user_id, kind) do update set due = excluded.due", to, kind, until);
      return this.wakeBy(until);
    }
    this.sql.exec("insert into pinged (user_id, kind, at) values (?, ?, ?) on conflict (user_id, kind) do update set at = excluded.at", to, kind, Date.now());
    await notify(this.env, to, note((who.partner ?? "").trim().split(/\s+/)[0] || "Your partner"));
  }

  /** Timed things that are due, and what quiet hours held back. */
  private async remind(now: number) {
    const from = Math.max(Number(this.meta("told_at") ?? now), now - 60 * 60_000);
    this.setMeta("told_at", String(now));
    const seen = new Set<string>();
    for (const d of dueBetween(this.sql, this.members(), from, now)) {
      for (const who of d.to) {
        // Several things at once need one buzz.
        if (seen.has(who + d.note.tag) || this.here(who)) continue;
        seen.add(who + d.note.tag);
        await this.ping(who, d.note.tag === "due" ? "due" : d.note.tag, () => d.note);
      }
    }
    const held = this.sql.exec<{ user_id: string; kind: string }>("select user_id, kind from held where due <= ?", now).toArray();
    this.sql.exec("delete from held where due <= ?", now);
    for (const who of new Set(held.map((h) => h.user_id))) {
      if (this.here(who)) continue;
      const kinds = held.filter((h) => h.user_id === who).map((h) => h.kind);
      await this.ping(who, "morning", (name) => morning(name, kinds));
    }
  }

  /** Set the alarm for whatever comes first. */
  private async wake() {
    const now = Date.now();
    const eraseAt = Number(this.meta("erase_at") ?? 0);
    await this.wakeBy(this.canvas.nextDue());
    await this.wakeBy(this.shared.nextDue());
    if (eraseAt) return this.wakeBy(eraseAt);
    if (!this.meta("told_at")) this.setMeta("told_at", String(now));
    await this.wakeBy(nextDueAt(this.sql, this.members(), now));
    await this.wakeBy(this.sql.exec<{ at: number | null }>("select min(due) as at from held").one().at);
  }

  /** Close every socket, e.g. after the couple unlinks. */
  async closeAll(reason: string) {
    for (const ws of this.ctx.getWebSockets()) {
      try {
        ws.close(4001, reason);
      } catch {
        /* ignore */
      }
    }
  }

  private async eraseDue() {
    const now = Date.now();
    const coupleId = this.coupleId();
    const lapsed = this.shared.due(now);
    if (lapsed.length) this.tell(lapsed);
    const { erased, files } = this.canvas.due(now);
    for (const id of erased) this.broadcast({ t: "cv.erased", id });
    if (!coupleId || !files.length) return;
    // The ledger row goes only after the file is really gone, so a failed delete is retried.
    await this.env.MEDIA.delete(files.map((id) => `c/${coupleId}/${id}`));
    for (const id of files) this.canvas.drop(id);
  }

  // ----- Alarm: erase what's due, and roll daily counts up into D1 -----

  async alarm() {
    const coupleId = this.coupleId();
    const eraseAt = Number(this.meta("erase_at") ?? 0);
    if (coupleId && eraseAt && eraseAt <= Date.now()) return this.erase(coupleId);
    await this.eraseDue();
    if (!eraseAt) await this.remind(Date.now()).catch((err) => console.warn("remind failed", err));
    const rows = this.sql.exec<{ day: string; metric: string; n: number }>("select day, metric, n from daily").toArray();
    // "_bytes" is this room's size on disk, for the nightly usage check.
    if (rows.length) rows.push({ day: istDay(), metric: "_bytes", n: this.sql.databaseSize });
    if (coupleId && rows.length) {
      await this.env.DB.batch(
        rows.map((r) =>
          this.env.DB.prepare(
            `insert into couple_daily_stats (couple_id, day, metric, n) values (?, ?, ?, ?)
             on conflict (couple_id, day, metric) do update set n = excluded.n`,
          ).bind(coupleId, r.day, r.metric, r.n),
        ),
      );
      // Keep only today's running counts here; past days are final in D1.
      this.sql.exec("delete from daily where day < ?", istDay());
    }
    // Keep rolling up while the couple is active today.
    const today = this.sql.exec<{ c: number }>("select count(*) as c from daily").one().c;
    if (today > 0) await this.wakeBy(Date.now() + ROLLUP_EVERY_MS);
    await this.wake();
  }
}
