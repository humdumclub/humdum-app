import { createMiddleware } from "hono/factory";
import type { AppVars, Env } from "../env";
import { adminEmails } from "../lib/util";

export const requireUser = createMiddleware<{ Bindings: Env; Variables: AppVars }>(async (c, next) => {
  if (!c.get("user")) return c.json({ error: "signed_out", message: "Please sign in." }, 401);
  await next();
});

export const requireAdmin = createMiddleware<{ Bindings: Env; Variables: AppVars }>(async (c, next) => {
  const user = c.get("user");
  if (!user) return c.json({ error: "signed_out", message: "Please sign in." }, 401);
  if (!adminEmails(c.env.ADMIN_EMAILS).has(user.email.toLowerCase())) return c.json({ error: "forbidden" }, 403);
  await next();
});
