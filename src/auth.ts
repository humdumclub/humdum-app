import { betterAuth } from "better-auth";
import { magicLink } from "better-auth/plugins";
import type { Env } from "./env";
import { sendMagicLinkEmail } from "./email";
import { adminEmails, normaliseEmail } from "./lib/util";

/**
 * May this email create an account? Admins always may; everyone else needs a
 * claimed beta invite or partner invite (a row in beta_access).
 */
export async function isAllowedToSignUp(env: Env, rawEmail: string): Promise<boolean> {
  const email = normaliseEmail(rawEmail);
  if (adminEmails(env.ADMIN_EMAILS).has(email)) return true;
  const row = await env.DB.prepare("select 1 from beta_access where email = ?").bind(email).first();
  return row !== null;
}

async function userExists(env: Env, email: string): Promise<boolean> {
  const row = await env.DB.prepare('select 1 from "user" where email = ?').bind(normaliseEmail(email)).first();
  return row !== null;
}

/**
 * Build the Better Auth instance for one request. Workers can't share I/O
 * across requests, so nothing here is kept at module scope.
 */
export function createAuth(env: Env) {
  const google =
    env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET
      ? { google: { clientId: env.GOOGLE_CLIENT_ID, clientSecret: env.GOOGLE_CLIENT_SECRET, prompt: "select_account" as const } }
      : undefined;

  return betterAuth({
    database: env.DB,
    baseURL: env.APP_URL,
    basePath: "/api/auth",
    secret: env.BETTER_AUTH_SECRET,
    trustedOrigins: [env.APP_URL],
    socialProviders: google,
    session: {
      expiresIn: 60 * 60 * 24 * 60, // 60 days: couples shouldn't have to sign in often
      updateAge: 60 * 60 * 24, // refresh once a day of use
    },
    // Per-IP limits. Off in local dev so tests from one machine don't trip them.
    // Indian mobile networks share IPs widely, so the magic-link limit is kept generous.
    rateLimit: { enabled: env.DEV_LOG_EMAIL !== "1", storage: "database" },
    advanced: {
      ipAddress: { ipAddressHeaders: ["cf-connecting-ip"] },
    },
    user: {
      // The invite-only gate. Runs before any new account is created, for
      // Google and magic link alike.
      validateUserInfo: async ({ user, source }) => {
        if (source.action !== "create-user") return;
        const email = typeof user.email === "string" ? user.email : "";
        if (!email || !(await isAllowedToSignUp(env, email))) {
          return {
            error: "not_invited",
            errorDescription: "Humdum is invite-only for now. Use the email you claimed your invite with.",
          };
        }
      },
    },
    plugins: [
      magicLink({
        expiresIn: 15 * 60,
        storeToken: "hashed",
        rateLimit: { window: 60, max: 10 },
        sendMagicLink: async ({ email, url }) => {
          // Only send links to people who have an account or are invited.
          // Everyone else gets the same "check your email" screen, so the
          // form doesn't reveal who is on Humdum.
          if (!(await userExists(env, email)) && !(await isAllowedToSignUp(env, email))) return;
          await sendMagicLinkEmail(env, email, url);
        },
      }),
    ],
  });
}

export type Auth = ReturnType<typeof createAuth>;
