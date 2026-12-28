// The couple's shared canvas: what is pinned where, and the ledger of their
// photos and videos. Lives inside the CoupleRoom's own storage; the files
// themselves are in R2 under c/<coupleId>/<mediaId>.
import { z } from "zod";

export const MB = 1024 * 1024;
export const COUPLE_BYTES = 40 * MB; // photos and videos per couple, including the 24-hour undo
export const PHOTO_BYTES = 2 * MB;
export const VIDEO_BYTES = 12 * MB;
const MAX_ITEMS = 150;
const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
export const MEDIA_LIFE = 60 * DAY; // then the photo or video leaves the canvas
export const UNDO_FOR = 24 * HOUR; // removed things can come back for this long, then are erased
const ORPHAN_AFTER = HOUR; // uploads that never made it onto the canvas

/** Shared records (see shared.ts). Declared here because the media ledger has to know which photos they use. */
export const REC_TABLE = `create table if not exists rec (
  app text not null, id text not null, by text not null, data text not null, media text,
  created_at integer not null, updated_at integer not null, deleted_at integer, primary key (app, id)
)`;
/** True for a file that neither the canvas nor a shared record uses. */
const UNUSED = `not exists (select 1 from canvas_item i where i.media = media.id) and not exists (select 1 from rec where rec.media = media.id)`;

const id = z.string().regex(/^[A-Za-z0-9_-]{8,40}$/);
const colour = z.string().regex(/^#[0-9a-f]{6}$/i);
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const time = z.string().regex(/^(\d{2}:\d{2})?$/);
const art = z.string().regex(/^[a-z0-9_-]{1,32}(:[a-z0-9_-]{1,32})?$/i);
const ratio = z.number().min(0.05).max(12);

const place = {
  x: z.number().min(0).max(1),
  y: z.number().min(0).max(1),
  w: z.number().min(0.05).max(1.6),
  rot: z.number().min(-720).max(720),
  z: z.number().min(-1e6).max(1e6),
};
const textStyle = z.object({
  text: z.string().trim().min(1).max(300),
  font: z.string().max(16),
  color: colour,
  bg: z.enum(["none", "solid", "soft"]),
  align: z.enum(["left", "center", "right"]),
  wrap: z.number().min(2).max(40),
});
// What each kind of item may say. Unknown fields are dropped.
const DATA = {
  photo: z.object({ iar: ratio, cap: z.string().trim().max(60).optional() }),
  video: z.object({ iar: ratio, cap: z.string().trim().max(60).optional() }),
  note: z.object({ text: z.string().trim().min(1).max(200), date, color: colour }),
  reminder: z.object({ text: z.string().trim().min(1).max(100), date, time, done: z.boolean().optional() }),
  sticker: z.union([z.object({ art }), z.object({ spec: textStyle })]),
};
type Kind = keyof typeof DATA;
const placeSchema = z.object(place);
const addSchema = z.object({ id, type: z.enum(["photo", "video", "note", "reminder", "sticker"]), media: id.optional(), data: z.unknown(), ...place });

type Row = {
  id: string;
  type: string;
  by: string;
  data: string;
  media: string | null;
  x: number;
  y: number;
  w: number;
  rot: number;
  z: number;
  created_at: number;
  removed_at: number | null;
  expires_at: number | null;
};
const ROW = `select i.id, i.type, i.by, i.data, i.media, i.x, i.y, i.w, i.rot, i.z, i.created_at, i.removed_at, m.expires_at
  from canvas_item i left join media m on m.id = i.media`;

export type CanvasItem = ReturnType<typeof shape>;
function shape(r: Row) {
  return {
    id: r.id,
    type: r.type,
    by: r.by,
    data: JSON.parse(r.data) as Record<string, unknown>,
    media: r.media,
    x: r.x,
    y: r.y,
    w: r.w,
    rot: r.rot,
    z: r.z,
    at: r.created_at,
    removedAt: r.removed_at,
    expiresAt: r.expires_at,
  };
}

/** Result of an operation: something to tell everyone, or why it was refused. */
export type Outcome = { tell?: unknown; error?: string; metric?: string };

export class Canvas {
  constructor(private sql: SqlStorage) {
    sql.exec(REC_TABLE);
    sql.exec(`
      create table if not exists canvas_item (
        id text primary key, type text not null, by text not null, data text not null, media text unique,
        x real not null, y real not null, w real not null, rot real not null, z real not null,
        created_at integer not null, removed_at integer
      );
      create table if not exists media (
        id text primary key, by text not null, kind text not null, mime text not null, bytes integer not null,
        ready integer not null default 0, created_at integer not null, expires_at integer not null
      );
    `);
  }

  private row(itemId: unknown): Row | null {
    if (typeof itemId !== "string") return null;
    return this.sql.exec<Row>(`${ROW} where i.id = ?`, itemId).toArray()[0] ?? null;
  }

  all() {
    const rows = this.sql.exec<Row>(`${ROW} order by i.created_at`).toArray().map(shape);
    return { items: rows.filter((r) => !r.removedAt), removed: rows.filter((r) => (r.removedAt ?? 0) > 1) };
  }

  apply(me: string, op: any): Outcome {
    switch (op?.t) {
      case "cv.add": {
        const p = addSchema.safeParse(op.item);
        if (!p.success) return { error: "bad_item" };
        const it = p.data;
        const had = this.row(it.id);
        if (had) return had.by === me ? {} : { error: "bad_item" }; // a resend of something we already have
        const data = DATA[it.type as Kind].safeParse(it.data);
        if (!data.success) return { error: "bad_item" };
        if (this.sql.exec<{ n: number }>("select count(*) as n from canvas_item where removed_at is null").one().n >= MAX_ITEMS) return { error: "canvas_full" };
        let media: string | null = null;
        if (it.type === "photo" || it.type === "video") {
          const m = this.sql.exec<{ id: string }>("select id from media where id = ? and by = ? and kind = ? and ready = 1", it.media ?? "", me, it.type).toArray()[0];
          if (!m || this.sql.exec("select 1 from canvas_item where media = ? union all select 1 from rec where media = ?", m.id, m.id).toArray().length) return { error: "bad_media" };
          media = m.id;
        }
        this.sql.exec(
          "insert into canvas_item (id, type, by, data, media, x, y, w, rot, z, created_at) values (?,?,?,?,?,?,?,?,?,?,?)",
          it.id, it.type, me, JSON.stringify(data.data), media, it.x, it.y, it.w, it.rot, it.z, Date.now(),
        );
        return { tell: { t: "cv.item", item: shape(this.row(it.id)!), fresh: true }, metric: `pin_${it.type}` };
      }
      case "cv.edit": {
        const r = this.row(op.id);
        if (!r || r.removed_at) return { error: "gone" };
        const data = DATA[r.type as Kind].safeParse(op.data);
        if (!data.success) return { error: "bad_item" };
        this.sql.exec("update canvas_item set data = ? where id = ?", JSON.stringify(data.data), r.id);
        return { tell: { t: "cv.item", item: shape(this.row(r.id)!) } };
      }
      case "cv.move": {
        const p = placeSchema.safeParse(op);
        const r = this.row(op.id);
        if (!p.success) return { error: "bad_item" };
        if (!r || r.removed_at) return { error: "gone" };
        const { x, y, w, rot, z: depth } = p.data;
        this.sql.exec("update canvas_item set x = ?, y = ?, w = ?, rot = ?, z = ? where id = ?", x, y, w, rot, depth, r.id);
        return { tell: { t: "cv.move", id: r.id, x, y, w, rot, z: depth } };
      }
      case "cv.del": {
        const r = this.row(op.id);
        if (!r) return {};
        // "for good" skips the undo, and only for something you added yourself.
        if (op.forGood === true) {
          if (r.by !== me) return { error: "not_yours" };
          this.sql.exec("update canvas_item set removed_at = 1 where id = ?", r.id);
          return { tell: { t: "cv.erased", id: r.id } };
        }
        if (!r.removed_at) this.sql.exec("update canvas_item set removed_at = ? where id = ?", Date.now(), r.id);
        return { tell: { t: "cv.item", item: shape(this.row(r.id)!) } };
      }
      case "cv.undo": {
        const r = this.row(op.id);
        if (!r || r.removed_at === 1) return { error: "gone" };
        this.sql.exec("update canvas_item set removed_at = null where id = ?", r.id);
        return { tell: { t: "cv.item", item: shape(this.row(r.id)!) } };
      }
    }
    return { error: "unknown" };
  }

  // ----- Media ledger -----

  /** Set space aside before the file is stored, so two uploads can't both squeeze into the last megabyte. */
  reserve(m: { id: string; by: string; kind: "photo" | "video"; mime: string; bytes: number }): boolean {
    const used = this.sql.exec<{ n: number | null }>("select sum(bytes) as n from media").one().n ?? 0;
    if (used + m.bytes > COUPLE_BYTES) return false;
    const now = Date.now();
    this.sql.exec(
      "insert into media (id, by, kind, mime, bytes, created_at, expires_at) values (?,?,?,?,?,?,?)",
      m.id, m.by, m.kind, m.mime, m.bytes, now, now + MEDIA_LIFE,
    );
    return true;
  }

  ready(mediaId: string) {
    this.sql.exec("update media set ready = 1 where id = ?", mediaId);
  }

  drop(mediaId: string) {
    this.sql.exec("delete from media where id = ?", mediaId);
  }

  /** Things whose time is up. Returns the files to delete from R2; call forget() once they are gone. */
  due(now: number) {
    const gone = this.sql
      .exec<{ id: string }>(
        `select i.id from canvas_item i left join media m on m.id = i.media
          where i.removed_at <= ? or m.expires_at <= ?`,
        now - UNDO_FOR, now,
      )
      .toArray();
    for (const g of gone) {
      // Zero the upload time so the file counts as abandoned right away.
      this.sql.exec("update media set created_at = 0 where id = (select media from canvas_item where id = ?)", g.id);
      this.sql.exec("delete from canvas_item where id = ?", g.id);
    }
    const files = this.sql
      .exec<{ id: string }>(
        `select id from media where ${UNUSED}
           and (expires_at <= ? or created_at <= ?)`,
        now, now - ORPHAN_AFTER,
      )
      .toArray()
      .map((r) => r.id);
    return { erased: gone.map((g) => g.id), files };
  }

  /** When does something next need erasing? */
  nextDue(): number | null {
    const r = this.sql
      .exec<{ at: number | null }>(
        `select min(at) as at from (
           select removed_at + ${UNDO_FOR} as at from canvas_item where removed_at is not null
           union all select expires_at from media
           union all select created_at + ${ORPHAN_AFTER} from media where ${UNUSED})`,
      )
      .one();
    return r.at;
  }

  /** Everything, for when a couple's 30-day archive ends. */
  wipe(): string[] {
    const files = this.sql.exec<{ id: string }>("select id from media").toArray().map((r) => r.id);
    this.sql.exec("delete from canvas_item");
    return files;
  }
}
