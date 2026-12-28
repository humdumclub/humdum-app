// Notifications, quiet hours, own things and being forgotten: the real
// functions on SQLite with a pretend "now", and the push encryption read back
// the way a browser would.
import { DatabaseSync } from "node:sqlite";
import { build } from "esbuild";
import { createDecipheriv, createECDH, createHmac, randomBytes } from "node:crypto";

const out = await build({ stdin: { contents: 'export { Canvas } from "./canvas"; export { Shared } from "./shared"; export * from "./care"; export * from "./push";', resolveDir: "src", loader: "ts" }, bundle: true, format: "esm", write: false });
const M = await import("data:text/javascript;base64," + Buffer.from(out.outputFiles[0].text).toString("base64"));

let failures = 0;
const check = (name, ok, extra) => { console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : "  " + JSON.stringify(extra)}`); if (!ok) failures++; };
const ist = (s) => Date.parse(s + ":00+05:30");
const H = 36e5, D = 24 * H;
let now = ist("2026-12-29T10:00"); // a Tuesday
Date.now = () => now;

// ----- Quiet hours -----
const q = { on: true, from: "23:00", to: "07:00" };
check("loud in the day", M.quietUntil(q, ist("2026-12-29T12:00")) === null);
check("quiet late at night, until the next morning", M.quietUntil(q, ist("2026-12-29T23:30")) === ist("2026-12-30T07:00"));
check("quiet after midnight, until the same morning", M.quietUntil(q, ist("2026-12-30T03:00")) === ist("2026-12-30T07:00"));
check("quiet starts on the minute and ends on it", M.quietUntil(q, ist("2026-12-29T23:00")) !== null && M.quietUntil(q, ist("2026-12-30T07:00")) === null);
check("daytime sleepers work too", M.quietUntil({ on: true, from: "09:00", to: "16:00" }, ist("2026-12-29T10:00")) === ist("2026-12-29T16:00"));
check("off means off", M.quietUntil({ ...q, on: false }, ist("2026-12-30T03:00")) === null);

// ----- A room -----
const db = new DatabaseSync(":memory:");
const sql = { exec(s, ...a) {
  if (!a.length && /^\s*create/i.test(s)) { db.exec(s); return; }
  const rows = db.prepare(s).all(...a);
  return { toArray: () => rows, one: () => rows[0] };
} };
sql.exec(`create table message (seq integer primary key autoincrement, id text, sender text, kind text, body text, created_at integer, deleted_at integer)`);
sql.exec(`create table reaction (message_id text, user_id text, sticker text, rev integer)`);
sql.exec(`create table seen (user_id text, seq integer)`);
sql.exec(`create table activity (actor text)`);
const canvas = new M.Canvas(sql), s = new M.Shared(sql), two = ["ann", "bob"];
s.setMembers(two);
const put = (me, app, id, data, media) => { const r = s.apply(me, { app, id, act: "put", data, media }); if (r.error) throw new Error(app + " " + r.error); };
const between = (a, b) => M.dueBetween(sql, two, ist(a), ist(b));
const task = { t: "SECRET bins", cat: "Home", date: "2026-12-29", time: "21:00", who: "bob", days: [] };

put("ann", "task", "task0001", task);
let d = between("2026-12-29T20:59", "2026-12-29T21:00");
check("a task rings at its time, for whoever does it", d.length === 1 && d[0].to.join() === "bob" && d[0].note.title === "On your calendar: 9:00 pm", d);
check("the words stay out of it", !JSON.stringify(d).includes("SECRET"));
check("it is the next thing to wake for", M.nextDueAt(sql, two, now) === ist("2026-12-29T21:00"));
put("bob", "tick", "task0001.2026-12-29", {});
check("not if it's done already", between("2026-12-29T20:59", "2026-12-29T21:00").length === 0);
put("ann", "task", "task0002", { ...task, time: "08:00", who: "us", days: [2] });
check("a repeating one rings on its days, for both", between("2026-12-30T07:59", "2026-12-30T08:00")[0]?.to.length === 2 && between("2026-12-31T07:59", "2026-12-31T08:00").length === 0 && between("2027-01-06T07:59", "2027-01-06T08:00").length === 1);
put("ann", "task", "task0003", { ...task, time: "09:55" });
check("a time already gone when it was added stays silent", between("2026-12-29T09:50", "2026-12-29T10:00").length === 0);
put("ann", "date", "date0001", { name: "Dinner", d: "2027-01-02", tm: "20:00" });
check("a date rings an hour before", between("2027-01-02T18:59", "2027-01-02T19:00")[0]?.note.title === "Your date is in an hour");
canvas.apply("ann", { t: "cv.add", item: { id: "canvasrem", type: "reminder", data: { text: "SECRET", date: "2026-12-29", time: "18:00" }, x: 0.5, y: 0.5, w: 0.3, rot: 0, z: 1 } });
check("a pinned reminder rings", between("2026-12-29T17:59", "2026-12-29T18:00").length === 1);
put("ann", "letter", "letter01", { when: "SECRET", text: "SECRET words", color: "sky", unlockAt: ist("2026-12-31T21:00") });
d = between("2026-12-31T20:59", "2026-12-31T21:00");
check("a letter rings for its reader when it opens", d[0]?.to.join() === "bob" && d[0].note.go === "Open When" && !JSON.stringify(d).includes("SECRET"), d);
put("ann", "letter", "letter02", { when: "now", text: "hi", color: "sky", unlockAt: 0 });
check("a letter for right away doesn't ring twice", between("2026-12-29T09:59", "2026-12-29T10:02").length === 0);
check("no notification text can carry content", Object.values(M.TELL).every((t) => t.text("Ann").length < 60));

// ----- Own things, reports, being forgotten -----
const photo = (id, by) => { canvas.reserve({ id, by, kind: "photo", mime: "image/jpeg", bytes: 10 }); canvas.ready(id); return id; };
const say = (id, who, body) => sql.exec("insert into message (id, sender, kind, body, created_at) values (?, ?, 'text', ?, ?)", id, who, body, now);
say("m-ann", "ann", "from ann"); say("m-bob", "bob", "from bob");
sql.exec("insert into reaction values ('m-bob', 'ann', 'love', 1), ('m-ann', 'bob', 'love', 2)");
const pin = (by, id, media) => canvas.apply(by, { t: "cv.add", item: { id, type: "photo", media, data: { iar: 1 }, x: 0.5, y: 0.5, w: 0.3, rot: 0, z: 1 } });
pin("ann", "canvasann", photo("mediaann1", "ann")); pin("bob", "canvasbob", photo("mediabob1", "bob"));
const cards = ["a1", "a2", "a3", "a4", "a5"].map((k) => ({ q: k, a: 1 }));
put("bob", "round", "roundbob1", { lv: "light", cards });
for (let i = 0; i < 5; i++) s.apply("ann", { app: "round", id: "roundbob1", act: "guess", data: { i, g: 3 } });
s.apply("ann", { app: "jar", id: "1", act: "give", data: { id: "noteann01", c: "rose", t: "thanks from ann" } });
s.apply("bob", { app: "jar", id: "1", act: "give", data: { id: "notebob01", c: "rose", t: "thanks from bob" } });

const bob = JSON.stringify(M.ownThings(sql, "bob")), ann = JSON.stringify(M.ownThings(sql, "ann"));
check("each person's copy has their own things", bob.includes("from bob") && bob.includes("mediabob1") && bob.includes("thanks from bob") && ann.includes("SECRET words") && ann.includes("thanks from ann"));
check("and none of the other's", !/ann/.test(bob.replaceAll("canvasann", "")) && !bob.includes("SECRET") && !ann.includes("from bob") && !ann.includes("mediabob1"), bob);
check("the partner's guesses aren't in it", !bob.includes('"g"'));

check("a report copies what was really said", M.copyFor(sql, "bob", "message", "m-ann").content.includes("from ann") && M.copyFor(sql, "bob", "message", "m-ann").about === "ann");
check("a report can't open a sealed letter", M.copyFor(sql, "bob", "letter", "letter01") === null);
check("or find what isn't there", M.copyFor(sql, "bob", "canvas", "nope") === null);

const files = M.forget(sql, "ann");
const left = JSON.stringify([...["message", "reaction", "canvas_item", "rec"].map((t) => sql.exec(`select * from ${t}`).toArray())]);
check("forgetting returns the person's files", files.join() === "mediaann1", files);
check("nothing they added is left", !/ann/.test(left) && !left.includes("SECRET"), left);
check("the partner's things are untouched", JSON.stringify(M.ownThings(sql, "bob")).includes("thanks from bob") && left.includes("from bob") && left.includes("roundbob1"));
check("their guesses are gone from the partner's round", !left.includes('\\"g\\":3'), left);

// ----- Push encryption, read back as a browser would (RFC 8291) -----
const phone = createECDH("prime256v1"); phone.generateKeys();
const auth = randomBytes(16), b64 = (b) => Buffer.from(b).toString("base64url");
const sealed = Buffer.from(await M.seal(b64(phone.getPublicKey()), b64(auth), '{"title":"hello"}'));
const hk = (salt, ikm, info, n) => createHmac("sha256", createHmac("sha256", salt).update(ikm).digest()).update(Buffer.concat([Buffer.from(info), Buffer.from([1])])).digest().subarray(0, n);
const salt = sealed.subarray(0, 16), sender = sealed.subarray(21, 86), body = sealed.subarray(86);
const ikm = hk(auth, phone.computeSecret(sender), Buffer.concat([Buffer.from("WebPush: info\0"), phone.getPublicKey(), sender]), 32);
const dec = createDecipheriv("aes-128-gcm", hk(salt, ikm, "Content-Encoding: aes128gcm\0", 16), hk(salt, ikm, "Content-Encoding: nonce\0", 12));
dec.setAuthTag(body.subarray(-16));
const plain = Buffer.concat([dec.update(body.subarray(0, -16)), dec.final()]);
check("the phone can read the notification", sealed[20] === 65 && plain.at(-1) === 2 && plain.subarray(0, -1).toString() === '{"title":"hello"}', plain.toString());
const live = {}, ok = (u) => M.allowedEndpoint(live, u);
check("only real push services are ever called", ok("https://fcm.googleapis.com/fcm/send/x") && ok("https://jmt17.google.com/fcm/send/x") && ok("https://web.push.apple.com/x") && ok("https://wns2-pn1p.notify.windows.com/w/?token=x") && !ok("http://fcm.googleapis.com/x") && !ok("https://127.0.0.1/x") && !ok("http://127.0.0.1/x") && !ok("https://evil.com/fcm.googleapis.com") && !ok("https://fcm.googleapis.com.evil.com/") && !ok("https://a@fcm.googleapis.com/") && !ok("https://evilpush.apple.com/"));

console.log(failures ? `\n${failures} care check(s) failed` : "\nAll care checks passed");
process.exit(failures ? 1 : 0);
