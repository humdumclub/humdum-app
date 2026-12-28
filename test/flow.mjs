// End-to-end test of the invite-only flow against a local `wrangler dev`.
// Run `npm run dev > dev.log 2>&1 &` first (with DEV_LOG_EMAIL=1 in .dev.vars),
// then `npm test`. Emails are read from dev.log instead of being sent.
import { readFileSync } from "node:fs";
import WebSocket from "ws";

const BASE = process.env.BASE ?? "http://localhost:8787";
const LOG = process.env.DEV_LOG ?? "dev.log";
const ADMIN = "ankitjha.90@gmail.com";
const A = `a.${Date.now()}@example.com`;
const B = `b.${Date.now()}@example.com`;
const C = `c.${Date.now()}@example.com`;

let failures = 0;
function check(name, cond, extra) {
  console.log(`${cond ? "PASS" : "FAIL"}  ${name}${cond || extra === undefined ? "" : "  " + JSON.stringify(extra)}`);
  if (!cond) failures++;
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function api(path, { method = "GET", body, cookie } = {}) {
  const res = await fetch(BASE + path, {
    method,
    redirect: "manual",
    headers: { "content-type": "application/json", origin: BASE, ...(cookie ? { cookie } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {}
  return { status: res.status, json, headers: res.headers };
}

function lastLinkFor(email) {
  const log = readFileSync(LOG, "utf8");
  const re = new RegExp(`\\[dev email\\] to=${email.replace(/[.+]/g, "\\$&")} subject=[^\\n]*\\n[^\\n]*\\n(\\S+)`, "g");
  let m, last = null;
  while ((m = re.exec(log))) last = m[1];
  return last;
}

/** Magic-link sign-in. Returns the session cookie, or null if no email arrived. */
async function signIn(email) {
  const before = lastLinkFor(email);
  const r = await api("/api/auth/sign-in/magic-link", { method: "POST", body: { email, callbackURL: "/" } });
  if (r.status !== 200) return { cookie: null, status: r.status, json: r.json };
  await sleep(400);
  const link = lastLinkFor(email);
  if (!link || link === before) return { cookie: null, noEmail: true };
  const res = await fetch(link, { redirect: "manual" });
  const setCookie = res.headers.getSetCookie().map((c) => c.split(";")[0]).join("; ");
  return { cookie: setCookie || null, location: res.headers.get("location") };
}

function openSocket(cookie) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(BASE.replace("http", "ws") + "/api/room/ws", { headers: { cookie, origin: BASE } });
    const inbox = [];
    ws.on("message", (d) => inbox.push(JSON.parse(d.toString())));
    ws.on("open", () => resolve({ ws, inbox }));
    ws.on("unexpected-response", (_req, res) => reject(new Error("ws status " + res.statusCode)));
    ws.on("error", reject);
  });
}

// ---------------------------------------------------------------------------

const health = await api("/api/health");
check("server is up", health.status === 200);

// Admin signs in (admins are always allowed).
const admin = await signIn(ADMIN);
check("admin gets a sign-in link and a session", Boolean(admin.cookie), admin);

// Strangers get no email and cannot create an account.
const stranger = await signIn(C);
check("uninvited email gets no sign-in link", stranger.noEmail === true, stranger);

// Non-admins cannot reach admin endpoints.
check("admin API refuses signed-out callers", (await api("/api/admin/invites")).status === 401);

// Admin makes two codes: one open, one locked to B's email.
const made = await api("/api/admin/invites", { method: "POST", cookie: admin.cookie, body: { count: 1, note: "Test couple A" } });
check("admin creates a beta code", made.status === 200 && /^HUM-/.test(made.json?.invites?.[0]?.code), made.json);
const codeA = made.json.invites[0].code;
const locked = await api("/api/admin/invites", { method: "POST", cookie: admin.cookie, body: { email: "someone.else@example.com" } });
const lockedCode = locked.json.invites[0].code;

// A claims the open code; a second claim of the same code fails.
let r = await api("/api/beta/claim", { method: "POST", body: { code: codeA.toLowerCase().replaceAll("-", " "), email: A } });
check("A claims the code (typed loosely)", r.json?.status === "claimed", r.json);
r = await api("/api/beta/claim", { method: "POST", body: { code: codeA, email: C } });
check("a used code can't be claimed again", r.json?.error === "code_unavailable", r.json);
r = await api("/api/beta/claim", { method: "POST", body: { code: lockedCode, email: C } });
check("an email-locked code refuses other emails", r.json?.error === "code_unavailable", r.json);

// A signs in and starts the couple.
const a = await signIn(A);
check("invited A can sign in", Boolean(a.cookie), a);
r = await api("/api/couple", { method: "POST", cookie: a.cookie });
check("A starts a couple", r.json?.ok === true, r.json);
r = await api("/api/couple/invite", { method: "POST", cookie: a.cookie, body: {} });
check("an email sign-up must add a name before inviting", r.json?.error === "name_required", r.json);
r = await api("/api/profile/name", { method: "POST", cookie: a.cookie, body: { name: "Ankit Jha" } });
check("A sets a name", r.json?.ok === true, r.json);
r = await api("/api/couple/invite", { method: "POST", cookie: a.cookie, body: {} });
check("A makes a partner invite link", r.json?.url?.includes("/pair/"), r.json);
const token = r.json.url.split("/pair/")[1];

// B opens the link, names their email, signs in, accepts.
r = await api(`/api/pair/${token}`);
check("the link shows A's first name", r.json?.valid === true && r.json.inviterName === "Ankit", r.json);
r = await api("/api/pair/claim", { method: "POST", body: { token, email: B } });
check("B claims the partner invite", r.json?.status === "claimed", r.json);
const b = await signIn(B);
check("B can sign in after claiming", Boolean(b.cookie), b);
r = await api("/api/pair/accept", { method: "POST", cookie: a.cookie, body: { token } });
check("A can't accept their own invite", r.json?.error === "own_invite", r.json);
r = await api("/api/pair/accept", { method: "POST", cookie: b.cookie, body: { token } });
check("B joins A's couple", r.json?.ok === true, r.json);
r = await api("/api/me", { cookie: a.cookie });
check("A now sees a paired couple with B", r.json?.couple?.paired === true && Boolean(r.json?.partner), r.json);

// The link is single-use.
r = await api(`/api/pair/${token}`);
check("a used partner link is no longer valid", r.json?.valid === false, r.json);

// Live chat between A and B, with retry safety.
const sa = await openSocket(a.cookie);
const sb = await openSocket(b.cookie);
await sleep(300);
sa.ws.send(JSON.stringify({ t: "msg", clientId: "c1", kind: "text", body: "hi from A" }));
sa.ws.send(JSON.stringify({ t: "msg", clientId: "c1", kind: "text", body: "hi from A" })); // retry
sa.ws.send(JSON.stringify({ t: "msg", clientId: "c2", kind: "sticker", body: "classics:love" }));
await sleep(500);
const gotB = sb.inbox.filter((m) => m.t === "msg");
check("B receives A's messages live", gotB.some((m) => m.m.body === "hi from A"), sb.inbox);
check("a retried message isn't duplicated", gotB.filter((m) => m.m.clientId === "c1").length === 1, gotB);
r = await api("/api/room/messages", { cookie: b.cookie });
check("history returns both messages", r.json?.messages?.length === 2, r.json);

// A signed-out or uncoupled person can't open a room.
let refused = false;
try {
  await openSocket("");
} catch {
  refused = true;
}
check("signed-out socket is refused", refused);

// Unlinking closes the sockets and revokes access.
const closed = new Promise((res) => sb.ws.on("close", (code) => res(code)));
r = await api("/api/couple/unlink", { method: "POST", cookie: a.cookie, body: { confirm: "UNLINK" } });
check("A unlinks", r.json?.ok === true, r.json);
// The local dev proxy can leave the TCP side half-open, so accept "closing" (2)
// as proof the room sent the close frame. In production the close completes.
const code = await Promise.race([closed, sleep(3000).then(() => "state:" + sb.ws.readyState)]);
check("B's open socket closes on unlink", code === 4001 || code === "state:2" || code === "state:3", code);
r = await api("/api/room/messages", { cookie: b.cookie });
check("B loses access to the old room", r.status === 403, r.json);

sa.ws.close();
console.log(failures ? `\n${failures} check(s) failed` : "\nAll checks passed");
process.exit(failures ? 1 : 0);
