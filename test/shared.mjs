// Shared records: who sees what, what the clock allows, and what a tampered
// phone can't do. Runs the real classes on SQLite with a pretend "now".
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { build } from "esbuild";

const load = async (code) => {
  const out = await build({ stdin: { contents: code, resolveDir: "src", loader: "ts" }, bundle: true, format: "esm", write: false });
  return import("data:text/javascript;base64," + Buffer.from(out.outputFiles[0].text).toString("base64"));
};
const { Canvas, Shared, R } = await load('export { Canvas } from "./canvas"; export { Shared } from "./shared"; export * as R from "./rules";');

let failures = 0;
const check = (name, ok, extra) => { console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : "  " + JSON.stringify(extra)}`); if (!ok) failures++; };
const H = 3600e3, D = 24 * H;
let now = Date.UTC(2026, 11, 28, 6);
Date.now = () => now;

function fresh() {
  const db = new DatabaseSync(":memory:");
  const sql = { exec(q, ...a) {
    if (!a.length && /^\s*create/i.test(q)) { db.exec(q); return; }
    const rows = db.prepare(q).all(...a);
    return { toArray: () => rows, one: () => rows[0] };
  } };
  const canvas = new Canvas(sql), s = new Shared(sql);
  s.setMembers(["bob", "ann"]);
  const act = (me, app, id, a, data, more) => s.apply(me, { app, id, act: a, data, ...more });
  const photo = (id, by) => { canvas.reserve({ id, by, kind: "photo", mime: "image/jpeg", bytes: 1000 }); canvas.ready(id); return id; };
  const expiry = (id) => sql.exec("select expires_at as e from media where id = ?", id).toArray()[0]?.e;
  return { s, canvas, act, photo, expiry, see: (who, app, id) => s.view(who, app, id) };
}

// ----- Calendar -----
let { s, canvas, act, photo, expiry, see } = fresh();
const task = { t: "Bin day", cat: "Home", date: "2026-12-28", time: "21:00", who: "any", days: [2, 2], evil: 1 };
check("a task is added, unknown fields dropped", !act("ann", "task", "task0001", "put", task).error && !("evil" in see("bob", "task", "task0001").data));
check("the partner can change it", !act("bob", "task", "task0001", "put", { ...task, who: "bob" }).error && see("ann", "task", "task0001").data.who === "bob" && see("ann", "task", "task0001").by === "ann");
check("a task can't be given to a stranger", act("ann", "task", "task0002", "put", { ...task, who: "eve" }).error === "bad_item");
check("a made-up date is refused", act("ann", "task", "task0002", "put", { ...task, date: "2026-13-45" }).error === "bad_item");
check("a stranger can't write at all", act("eve", "task", "task0003", "put", task).error === "bad_item");
act("bob", "tick", "task0001.2026-12-28", "put", {});
check("a done mark is per day and says who", see("ann", "tick", "task0001.2026-12-28").by === "bob");
act("ann", "tick", "task0001.2026-12-28", "del");
check("and can be taken back", see("ann", "tick", "task0001.2026-12-28") === null);
act("bob", "task", "task0001", "del");
check("a deleted task is gone for both", !see("ann", "task", "task0001") && s.all("ann").recs.length === 0);
check("undo brings it back", !act("ann", "task", "task0001", "undo").error && !!see("bob", "task", "task0001"));
act("bob", "task", "task0001", "del"); now += 25 * H; s.due(now);
check("after 24 hours it is erased", act("ann", "task", "task0001", "undo").error === "gone");
act("ann", "task", "oldtask01", "put", { ...task, date: "2026-01-05", days: [] });
check("past tasks aren't sent", !s.all("ann").recs.some((r) => r.id === "oldtask01"));

// ----- Plans -----
photo("photoaaa1", "ann");
check("a trip with your own photo", !act("ann", "trip", "trip00001", "put", { name: "Gokarna" }, { media: "photoaaa1" }).error);
check("an undated plan keeps its photo", expiry("photoaaa1") > now + 1000 * D && canvas.due(now + 300 * D).files.length === 0);
check("a photo can't be used twice", act("ann", "trip", "trip00002", "put", { name: "X" }, { media: "photoaaa1" }).error === "bad_media");
check("nor pinned to the canvas as well", canvas.apply("ann", { t: "cv.add", item: { id: "canvas001", type: "photo", media: "photoaaa1", data: { iar: 1 }, x: 0.5, y: 0.5, w: 0.4, rot: 0, z: 1 } }).error === "bad_media");
photo("photobbb1", "bob");
check("nor someone else's upload", act("ann", "trip", "trip00002", "put", { name: "X" }, { media: "photobbb1" }).error === "bad_media");
act("bob", "trip", "trip00001", "put", { name: "Gokarna", y: 2027, m: 1 }, { media: "photoaaa1" });
check("the partner can date it; the photo stays 60 days past the month", expiry("photoaaa1") === Date.UTC(2027, 2, 1) + 60 * D && see("ann", "trip", "trip00001").media === "photoaaa1");
now = Date.UTC(2027, 4, 5);
const lapsed = s.due(now);
check("then the photo goes and the plan stays", lapsed.some((r) => r.id === "trip00001") && see("ann", "trip", "trip00001").media === null && canvas.due(now).files.includes("photoaaa1"), lapsed);
check("a link must be a web address", act("ann", "date", "date00001", "put", { name: "Dinner", link: "javascript:alert(1)" }).error === "bad_item");
check("a plan needs a name or a photo", act("ann", "date", "date00001", "put", { name: "" }).error === "bad_item");

// ----- Open When -----
({ s, canvas, act, photo, expiry, see } = fresh());
photo("photolet1", "ann");
const letter = { when: "you miss me", text: "SECRET", color: "rose", unlockAt: now + 3 * D };
act("ann", "letter", "letter001", "put", letter, { media: "photolet1" });
let v = see("bob", "letter", "letter001");
check("a sealed letter shows only the envelope", v.data.when === "you miss me" && !JSON.stringify(v).includes("SECRET") && !JSON.stringify(v).includes("photolet1"), v);
check("nothing slips out in the full list either", !JSON.stringify(s.all("bob")).includes("SECRET") && JSON.stringify(s.all("ann")).includes("SECRET"));
check("it can't be opened early", act("bob", "letter", "letter001", "open").error === "sealed");
check("the sender can't open it", act("ann", "letter", "letter001", "open").error === "not_yours");
check("a sent letter can't be reworded", (act("ann", "letter", "letter001", "put", { ...letter, text: "other", unlockAt: 0 }), see("ann", "letter", "letter001").data.text === "SECRET"));
check("the reader can't take it back", act("bob", "letter", "letter001", "del").error === "not_yours");
now += 3 * D + 1;
act("bob", "letter", "letter001", "open");
v = see("bob", "letter", "letter001");
check("on the day it opens, photo and all", v.data.text === "SECRET" && v.media === "photolet1" && v.data.openedAt === now);
check("an opened letter's photo has 60 days", expiry("photolet1") === now + 60 * D);
check("an opened letter can't be taken back", act("ann", "letter", "letter001", "del").error === "opened");
photo("photolet2", "ann");
act("ann", "letter", "letter002", "put", { ...letter, unlockAt: now + D }, { media: "photolet2" });
act("ann", "letter", "letter002", "del");
check("a taken-back letter's photo is erased", canvas.due(now).files.includes("photolet2"));

// ----- Do you know me? -----
const cards = ["l1", "l2", "l3", "l4", "l5"].map((q, i) => ({ q, a: i % 3 }));
act("ann", "round", "round0001", "put", { lv: "light", cards });
v = see("bob", "round", "round0001");
check("answers stay hidden from the guesser", v.data.cards.every((c) => !("a" in c)), v.data.cards);
check("you can't guess your own", act("ann", "round", "round0001", "guess", { i: 0, g: 0 }).error === "not_yours");
check("guesses go in order", act("bob", "round", "round0001", "guess", { i: 3, g: 0 }).error === "bad_item");
const first = act("bob", "round", "round0001", "guess", { i: 0, g: 2 });
check("a guess shows that answer only", first.value.a === 0 && see("bob", "round", "round0001").data.cards.filter((c) => "a" in c).length === 1);
check("a guess can't be changed", act("bob", "round", "round0001", "guess", { i: 0, g: 0 }).value.g === 2);
check("the owner sees progress, not guesses", see("ann", "round", "round0001").data.cards[0].g === -1);
for (let i = 1; i < 5; i++) act("bob", "round", "round0001", "guess", { i, g: 0 });
check("then both see everything", see("ann", "round", "round0001").data.cards[0].g === 2 && see("ann", "round", "round0001").data.done === now);
check("only the guesser asks why, only the owner answers", !act("bob", "round", "round0001", "why", { i: 0 }).error && act("bob", "round", "round0001", "rep", { i: 0, text: "x" }).error && !act("ann", "round", "round0001", "rep", { i: 0, text: "Because" }).error);
check("Deep stays locked until five rounds", act("ann", "round", "round0002", "put", { lv: "deep", cards }).error === "locked");

// ----- Jar -----
const give = (me, app, n, t = "Tea") => act(me, app, "", "give", { id: `${app}${me}${n}`.padEnd(10, "_"), c: "amber", t });
give("ann", "jar", 1, "HIDDEN");
check("their note is sealed until you add one", !("t" in see("bob", "jar", "1").data.h[0]) && see("ann", "jar", "1").data.h[0].t === "HIDDEN");
const r1 = give("bob", "jar", 1);
check("give one, open one", r1.value.opened === "jarann1___" && see("bob", "jar", "1").data.h[0].t === "HIDDEN");
check("a resend adds nothing", (give("bob", "jar", 1), see("bob", "jar", "1").data.h.length === 2));
for (let i = 2; i < 20; i++) give("ann", "jar", i);
check("at 20 the jar is full and everything opens", see("bob", "jar", "1").data.full === 1 && see("bob", "jar", "1").data.h.every((h) => h.t));
act("ann", "jar", "1", "keep", { id: "jarbob1___" });
check("one keepsake each", act("ann", "jar", "1", "keep", { id: "jarann1___" }).error === "bad_item" && !act("bob", "jar", "1", "keep", { id: "jarann1___" }).error);
act("ann", "jar", "1", "next");
check("the full jar waits until both have seen it", !!see("bob", "jar", "1"));
give("ann", "jar", 30);
check("meanwhile a new one starts", see("ann", "jar", "2").data.h.length === 1);
act("bob", "jar", "1", "next");
check("then it is cleared away", see("ann", "jar", "1") === null && see("ann", "jar", "2").data.h.length === 1);
for (let i = 0; i < 12; i++) give(i % 2 ? "ann" : "bob", "pot", i);
act("ann", "pot", "1", "next"); act("bob", "pot", "1", "next"); give("ann", "pot", 50);
check("the pot fills at 12 and its number is never reused", see("ann", "pot", "2")?.data.h.length === 1 && !see("ann", "pot", "1"));

// ----- Balcony -----
const tend = (me, data) => act(me, "garden", "g", "tend", data), garden = () => see("ann", "garden", "g").data;
tend("ann", { do: "start" }); tend("bob", { do: "start" });
check("one balcony, three young plants", Object.values(garden().pots).filter(Boolean).length === 3 && see("bob", "garden", "g").by === "ann");
check("only plants that fit", tend("bob", { do: "plant", slot: "L3", k: "sunflower", col: 0 }).error === "bad_item");
check("locked seeds need their pack", tend("bob", { do: "plant", slot: "L1", k: "bougain", col: 0 }).error === "locked" && !tend("bob", { do: "unlock", k: "monsoon" }).error && !tend("bob", { do: "plant", slot: "L1", k: "bougain", col: 2 }).error);
check("no planting over a plant", tend("ann", { do: "plant", slot: "L1", k: "rose", col: 0 }).error === "taken");
const t0 = now;
now += 1.5 * D; tend("ann", { do: "water", slots: ["L1"] });
check("it grew while nobody looked", Math.abs(garden().pots.L1.g - 0.5) < 0.01, garden().pots.L1);
const bloom = garden().log.find((l) => l.txt === "The marigold bloomed");
check("events carry the moment they happened", bloom && Math.abs(bloom.t - (t0 + 0.2 * D)) < 2000, bloom);
now += 5 * D; tend("ann", { do: "water", slots: ["L1"] });
check("unwatered plants dry out, watered ones wait", garden().pots.C1 === null && garden().pots.L1.g > 0.99 && garden().log.some((l) => l.txt.includes("marigold dried out")), garden().pots);
check("the diary keeps who did what", garden().log.some((l) => l.who === "bob" && l.txt === "planted bougainvillea seeds"));

// ----- Maze -----
act("ann", "maze", "0", "walk", { start: 1 });
let mz = see("ann", "maze", "0").data;
const walls = R.genMaze(mz.w, mz.h, mz.seed);
// shortest way between the two corners
const bfs = (from, to) => { const prev = new Map([[from, -1]]), qu = [from]; while (qu.length) { const c = qu.shift(); if (c === to) break; for (const n of [c - 1, c + 1, c - mz.w, c + mz.w]) if (n >= 0 && n < mz.w * mz.h && !prev.has(n) && R.joined(walls, mz.w, c, n)) { prev.set(n, c); qu.push(n); } } const p = []; for (let c = to; c !== -1; c = prev.get(c)) p.unshift(c); return p; };
const way = bfs(mz.pl.ann.pos, mz.pl.bob.pos);
check("the two start in opposite corners, with a way through", way.length > 40, way.length);
check("no walking through walls", act("ann", "maze", "0", "walk", { path: [way[2]] }).error === "bad_item");
const legs = way.slice(1, 101);
act("ann", "maze", "0", "walk", { path: legs });
check("the lantern has 160 steps a day", legs.length < 100 || act("ann", "maze", "0", "walk", { path: Array.from({ length: 61 }, (_, i) => way[(i % 2 ? 100 : 99)]) }).error === "dark");
let guard = 0;
while (!see("ann", "maze", "0").data.met && guard++ < 30) { now += D; const pos = see("ann", "maze", "0").data.pl.ann.pos, rest = way.slice(way.indexOf(pos) + 1, way.indexOf(pos) + 161); act("ann", "maze", "0", "walk", { path: rest }); }
check("they meet, and the next maze is longer", see("bob", "maze", "0").data.met && see("bob", "maze", "1").data.w === 25);
act("ann", "maze", "0", "ack"); check("the meeting waits for both", !!see("bob", "maze", "0"));
act("bob", "maze", "0", "ack"); check("then clears", !see("bob", "maze", "0"));

// ----- Puzzle -----
photo("photojig1", "bob");
check("a puzzle needs a photo", act("bob", "jig", "jigsaw001", "put", { cols: 3, rows: 3, note: "Goa" }).error === "bad_media");
act("bob", "jig", "jigsaw001", "put", { cols: 3, rows: 3, note: "Goa" }, { media: "photojig1" });
check("the note waits until it's solved", !("note" in see("ann", "jig", "jigsaw001").data));
check("you can't solve your own", act("bob", "jig", "jigsaw001", "solve", { t: 60, moves: 9 }).error === "not_yours");
act("ann", "jig", "jigsaw001", "solve", { t: 60, moves: 9 });
check("solved: note for one, result for the other", see("ann", "jig", "jigsaw001").data.note === "Goa" && see("bob", "jig", "jigsaw001").data.solved.moves === 9);
now += 60 * D + 1; s.due(now);
check("a puzzle leaves with its photo", !see("ann", "jig", "jigsaw001") && canvas.due(now).files.includes("photojig1"));
for (const evil of [{}, { app: "task" }, { app: "__proto__", id: "x", act: "put" }, { app: "garden", id: "g", act: "tend", data: { do: "plant", slot: "L4", k: "constructor", col: 0 } }, { app: "constructor", id: "abcdefgh", act: "put", data: {} }]) if (!s.apply("ann", evil).error) check("nonsense is refused", false, evil);
s.wipe(); check("a wiped room holds nothing", s.all("ann").recs.length === 0);

// The phone's copy of the rules is the one the server uses.
const built = await build({ entryPoints: ["src/rules.ts"], bundle: true, minify: true, format: "iife", globalName: "HumRules", target: "es2020", write: false });
check("public/app/rules.js is up to date (npm run build:rules)", readFileSync("public/app/rules.js", "utf8") === built.outputFiles[0].text);
console.log(failures ? `\n${failures} failed` : "\nAll shared checks passed");
process.exit(failures ? 1 : 0);
