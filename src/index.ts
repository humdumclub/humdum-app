import { Hono } from "hono";
import { createAuth } from "./auth";
import type { AppVars, Env } from "./env";
import { activeCouple, coupleMembers, keepable } from "./lib/couple";
import { adminEmails } from "./lib/util";
import { nightly } from "./nightly";
import { admin } from "./routes/admin";
import { care } from "./routes/care";
import { requireUser } from "./routes/guards";
import { media } from "./routes/media";
import { invites } from "./routes/invites";
import { readSettings, settings } from "./routes/settings";

export { CoupleRoom } from "./room";

const app = new Hono<{ Bindings: Env; Variables: AppVars }>();

// Security headers on every API response.
app.use("/api/*", async (c, next) => {
  await next();
  if (!c.res.headers.has("Cache-Control")) c.header("Cache-Control", "no-store");
  c.header("X-Content-Type-Options", "nosniff");
  c.header("Referrer-Policy", "same-origin");
});

// Better Auth handles everything under /api/auth.
app.on(["GET", "POST"], "/api/auth/*", async (c) => {
  const res = await createAuth(c.env).handler(c.req.raw);
  if (!c.req.path.endsWith("/sign-out")) return res;
  // Signing out also clears the couple's photos from this browser's cache.
  const out = new Response(res.body, res);
  out.headers.set("Clear-Site-Data", '"cache"');
  return out;
});

// Everything else: resolve the session once.
app.use("/api/*", async (c, next) => {
  const session = await createAuth(c.env).api.getSession({ headers: c.req.raw.headers });
  c.set("user", session ? { id: session.user.id, email: session.user.email, name: session.user.name } : null);
  await next();
});

// Reject cross-site writes. Browsers send Origin on POST; it must be our app.
app.use("/api/*", async (c, next) => {
  if (c.req.method !== "GET" && c.req.method !== "HEAD") {
    const origin = c.req.header("origin");
    if (origin && origin !== c.env.APP_URL) return c.json({ error: "bad_origin" }, 403);
  }
  await next();
});

app.get("/api/health", (c) => c.json({ ok: true }));

/** Who am I, and where am I in setup? The app uses this to decide which screen to show. */
app.get("/api/me", async (c) => {
  const user = c.get("user");
  if (!user) return c.json({ signedIn: false });
  const couple = await activeCouple(c.env, user.id);
  const members = couple ? await coupleMembers(c.env, couple.coupleId) : [];
  const partner = members.find((m) => m.id !== user.id) ?? null;
  const own = await readSettings(c.env, user.id);
  const kept = couple && members.length === 2 ? [] : (await keepable(c.env, user.id)).filter((k) => k.until);
  return c.json({
    signedIn: true,
    user,
    adult: own.adult,
    settings: own.settings,
    isAdmin: adminEmails(c.env.ADMIN_EMAILS).has(user.email.toLowerCase()),
    couple: couple ? { id: couple.coupleId, paired: members.length === 2 } : null,
    // A space that closed in the last 30 days, while your own things can still be taken from it.
    closed: kept[0] ?? null,
    partner: partner ? { id: partner.id, name: partner.name, image: partner.image } : null,
  });
});

app.route("/api", invites);
app.route("/api", settings);
app.route("/api", care);
app.route("/api/media", media);
app.route("/api/admin", admin);

// ----- Couple room: live socket and history -----

app.get("/api/room/ws", requireUser, async (c) => {
  if (c.req.header("upgrade") !== "websocket") return c.json({ error: "expected_websocket" }, 426);
  const origin = c.req.header("origin");
  if (origin && origin !== c.env.APP_URL) return c.json({ error: "bad_origin" }, 403);
  const user = c.get("user")!;
  const couple = await activeCouple(c.env, user.id);
  if (!couple) return c.json({ error: "no_couple" }, 403);
  if (!(await readSettings(c.env, user.id)).adult) return c.json({ error: "adult_required" }, 403);
  const stub = c.env.ROOM.get(c.env.ROOM.idFromName(couple.coupleId));
  const headers = new Headers(c.req.raw.headers);
  headers.set("x-user-id", user.id);
  headers.set("x-couple-id", couple.coupleId);
  headers.set("x-members", (await coupleMembers(c.env, couple.coupleId)).map((m) => m.id).join(","));
  return stub.fetch(new Request(c.req.raw.url, { headers }));
});

/** Everything the chat needs when the app opens: latest messages, read position, this week's counts. */
app.get("/api/room/open", requireUser, async (c) => {
  const user = c.get("user")!;
  const couple = await activeCouple(c.env, user.id);
  if (!couple) return c.json({ error: "no_couple" }, 403);
  return c.json(await c.env.ROOM.get(c.env.ROOM.idFromName(couple.coupleId)).open(user.id, (await coupleMembers(c.env, couple.coupleId)).map((m) => m.id)));
});

app.get("/api/room/messages", requireUser, async (c) => {
  const user = c.get("user")!;
  const couple = await activeCouple(c.env, user.id);
  if (!couple) return c.json({ error: "no_couple" }, 403);
  const before = c.req.query("before");
  const stub = c.env.ROOM.get(c.env.ROOM.idFromName(couple.coupleId));
  const messages = await stub.history(before ? Number(before) : null, Number(c.req.query("limit") ?? 50));
  return c.json({ messages });
});

app.notFound((c) => (c.req.path.startsWith("/api/") ? c.json({ error: "not_found" }, 404) : c.env.ASSETS.fetch(c.req.raw)));

app.onError((err, c) => {
  console.error("unhandled", err);
  return c.json({ error: "server_error", message: "Something went wrong. Try again." }, 500);
});

export default {
  fetch: app.fetch,
  scheduled: (_event, env, ctx) => ctx.waitUntil(nightly(env)),
} satisfies ExportedHandler<Env>;
