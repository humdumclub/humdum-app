// Upload and view the couple's photos and videos. A file can only ever be
// reached through the couple it belongs to: the couple id comes from the
// signed-in person's membership, never from the request.
import { Hono } from "hono";
import { PHOTO_BYTES, VIDEO_BYTES } from "../canvas";
import type { AppVars, Env } from "../env";
import { activeCouple } from "../lib/couple";
import { newId } from "../lib/util";
import { requireUser } from "./guards";

export const media = new Hono<{ Bindings: Env; Variables: AppVars }>();

const room = (env: Env, coupleId: string) => env.ROOM.get(env.ROOM.idFromName(coupleId));

/** Go by what the file is, not by what it says it is. */
function sniff(b: Uint8Array): { kind: "photo" | "video"; mime: string } | null {
  const at = (i: number, s: string) => [...s].every((ch, k) => b[i + k] === ch.charCodeAt(0));
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { kind: "photo", mime: "image/jpeg" };
  if (at(0, "RIFF") && at(8, "WEBP")) return { kind: "photo", mime: "image/webp" };
  if (at(4, "ftyp") && !/^(hei|hev|mif|msf|avi)/.test(String.fromCharCode(b[8]!, b[9]!, b[10]!))) return { kind: "video", mime: "video/mp4" };
  return null;
}

media.post("/", requireUser, async (c) => {
  const user = c.get("user")!;
  const couple = await activeCouple(c.env, user.id);
  if (!couple) return c.json({ error: "no_couple" }, 403);

  const said = Number(c.req.header("content-length") ?? 0);
  if (said > VIDEO_BYTES) return c.json({ error: "too_big", message: "That file is too big." }, 413);
  const body = await c.req.arrayBuffer();
  const type = body.byteLength > 12 ? sniff(new Uint8Array(body, 0, 12)) : null;
  if (!type) return c.json({ error: "bad_type", message: "That kind of file can't be pinned." }, 415);
  if (body.byteLength > (type.kind === "photo" ? PHOTO_BYTES : VIDEO_BYTES)) return c.json({ error: "too_big", message: "That file is too big." }, 413);

  const id = newId();
  const stub = room(c.env, couple.coupleId);
  if (!(await stub.reserveMedia({ id, by: user.id, bytes: body.byteLength, ...type }))) {
    return c.json({ error: "no_space", message: "Your canvas is out of space. Remove a photo or video for good first." }, 507);
  }
  try {
    await c.env.MEDIA.put(`c/${couple.coupleId}/${id}`, body, { httpMetadata: { contentType: type.mime } });
  } catch (err) {
    console.error("media put failed", err);
    await stub.dropMedia(id);
    return c.json({ error: "upload_failed", message: "That didn't upload. Try again." }, 502);
  }
  await stub.mediaReady(id);
  return c.json({ ok: true, id, kind: type.kind });
});

media.get("/:id", requireUser, async (c) => {
  const id = c.req.param("id");
  if (!/^[A-Za-z0-9_-]{8,40}$/.test(id)) return c.json({ error: "not_found" }, 404);
  const couple = await activeCouple(c.env, c.get("user")!.id);
  if (!couple) return c.json({ error: "no_couple" }, 403);

  // Videos are asked for in pieces; iPhones refuse to play them otherwise.
  const m = /^bytes=(\d*)-(\d*)$/.exec(c.req.header("range") ?? "");
  let range: R2Range | undefined;
  if (m && (m[1] || m[2])) {
    range = m[1] ? { offset: Number(m[1]), ...(m[2] ? { length: Number(m[2]) - Number(m[1]) + 1 } : {}) } : { suffix: Number(m[2]) };
    if ("length" in range && (range.length ?? 1) < 1) range = undefined;
  }
  const key = `c/${couple.coupleId}/${id}`;
  let obj: R2ObjectBody | null;
  try {
    obj = await c.env.MEDIA.get(key, range ? { range } : undefined);
  } catch {
    return new Response(null, { status: 416 });
  }
  if (!obj) return c.json({ error: "not_found" }, 404);

  const headers = new Headers({
    "Content-Type": obj.httpMetadata?.contentType ?? "application/octet-stream",
    "Cache-Control": "private, max-age=604800",
    "Accept-Ranges": "bytes",
    "Content-Security-Policy": "default-src 'none'; sandbox",
    ETag: obj.httpEtag,
  });
  if (range) {
    const start = "suffix" in range ? Math.max(0, obj.size - range.suffix) : (range.offset ?? 0);
    const end = Math.min(obj.size, "length" in range && range.length ? start + range.length : obj.size) - 1;
    headers.set("Content-Range", `bytes ${start}-${end}/${obj.size}`);
    headers.set("Content-Length", String(end - start + 1));
    return new Response(obj.body, { status: 206, headers });
  }
  headers.set("Content-Length", String(obj.size));
  return new Response(obj.body, { headers });
});
