// The canvas clock: undo after 24 hours, photos after 60 days, abandoned uploads
// after an hour. Runs the real class on SQLite with a pretend "now".
import { DatabaseSync } from "node:sqlite";
import { build } from "esbuild";

const out = await build({ entryPoints: ["src/canvas.ts"], bundle: true, format: "esm", write: false });
const { Canvas, COUPLE_BYTES } = await import("data:text/javascript;base64," + Buffer.from(out.outputFiles[0].text).toString("base64"));

let failures = 0;
const check = (name, ok, extra) => { console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : "  " + JSON.stringify(extra)}`); if (!ok) failures++; };
const db = new DatabaseSync(":memory:");
const sql = { exec(q, ...a) {
  if (!a.length && /;\s*create|^\s*create/i.test(q)) { db.exec(q); return; }
  const rows = db.prepare(q).all(...a);
  return { toArray: () => rows, one: () => rows[0] };
} };
const c = new Canvas(sql);
const H = 3600e3, D = 24 * H, now = Date.now();
const id = (s) => s.padEnd(12, "0");
const pos = { x: 0.5, y: 0.5, w: 0.4, rot: 0, z: 1 };
const photo = (n, by = "a") => { c.reserve({ id: id("m" + n), by, kind: "photo", mime: "image/jpeg", bytes: 1000 }); c.ready(id("m" + n)); return c.apply(by, { t: "cv.add", item: { id: id("i" + n), type: "photo", media: id("m" + n), data: { iar: 1 }, ...pos } }); };

check("a photo is pinned", photo(1).tell?.item?.by === "a");
check("the partner can't pin someone else's upload", (c.reserve({ id: id("mx"), by: "a", kind: "photo", mime: "image/jpeg", bytes: 1 }), c.ready(id("mx")), c.apply("b", { t: "cv.add", item: { id: id("ix"), type: "photo", media: id("mx"), data: { iar: 1 }, ...pos } }).error) === "bad_media");
c.apply("b", { t: "cv.del", id: id("i1") });
check("nothing is erased within 24 hours", c.due(now + 23 * H).erased.length === 0);
check("removed things are listed for undo", c.all().removed.length === 1 && c.all().items.length === 0);
c.apply("a", { t: "cv.undo", id: id("i1") });
check("undo puts it back", c.all().items.length === 1);
let d = c.due(now + 2 * H);
check("an upload that was never pinned goes after an hour", d.files.length === 1 && d.files[0] === id("mx"), d);
c.drop(id("mx"));
c.apply("a", { t: "cv.del", id: id("i1") });
d = c.due(now + 25 * H);
check("after 24 hours the item and its file go", d.erased[0] === id("i1") && d.files[0] === id("m1"), d);
check("a file stays in the ledger until storage confirms", c.due(now + 25 * H).files.length === 1);
c.drop(id("m1"));
photo(2);
check("only the owner can delete for good", c.apply("b", { t: "cv.del", id: id("i2"), forGood: true }).error === "not_yours");
check("a photo is safe on day 59", c.due(now + 59 * D).erased.length === 0);
check("next wake-up is the photo's last day", Math.abs(c.nextDue() - (now + 60 * D)) < 5000);
d = c.due(now + 60 * D + 5000);
check("a photo leaves after 60 days, file and all", d.erased.length === 1 && d.files.length === 1, d);
c.drop(id("m2"));
photo(3); c.apply("a", { t: "cv.del", id: id("i3"), forGood: true });
check("deleted for good means now", c.due(Date.now()).files[0] === id("m3") && c.all().removed.length === 0);
c.drop(id("m3"));
check("40 MB is the limit", c.reserve({ id: id("big"), by: "a", kind: "video", mime: "video/mp4", bytes: COUPLE_BYTES }) && !c.reserve({ id: id("one"), by: "b", kind: "photo", mime: "image/jpeg", bytes: 1 }));
c.apply("a", { t: "cv.add", item: { id: id("note"), type: "note", data: { text: "hi", date: "2026-12-28", color: "#FFE9A8", evil: 1 }, ...pos } });
check("notes never expire, and unknown fields are dropped", c.due(now + 900 * D).erased.length === 0 && !("evil" in c.all().items[0].data));
console.log(failures ? `\n${failures} failed` : "\nAll canvas checks passed");
process.exit(failures ? 1 : 0);
