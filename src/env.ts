import type { CoupleRoom } from "./room";

export interface Env {
  DB: D1Database;
  MEDIA: R2Bucket;
  ROOM: DurableObjectNamespace<CoupleRoom>;
  EMAIL: SendEmail;
  ASSETS: Fetcher;

  APP_URL: string;
  MAIL_FROM: string;
  MAIL_FROM_NAME: string;
  ADMIN_EMAILS: string;
  BETA_INVITE_DAYS: string;
  PARTNER_INVITE_DAYS: string;

  BETTER_AUTH_SECRET: string;
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  /** Local development only: print emails to the console instead of sending. */
  DEV_LOG_EMAIL?: string;
}

export type SessionUser = { id: string; email: string; name: string };

export type AppVars = { user: SessionUser | null };
