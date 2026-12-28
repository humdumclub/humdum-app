// Each person's own app settings: theme, handedness, favourite stickers and
// the packs they've added. Nothing here is about the couple.
import { Hono } from "hono";
import { z } from "zod";
import type { AppVars, Env } from "../env";
import { requireUser } from "./guards";

export const settings = new Hono<{ Bindings: Env; Variables: AppVars }>();

const id = z.string().regex(/^[a-z0-9_-]{1,32}$/i);
const sticker = z.string().regex(/^[a-z0-9_-]{1,32}(:[a-z0-9_-]{1,32})?$/i);

// `owned` is only what the person has switched on during the free test. Before
// payments go live, ownership must come from verified purchases instead.
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
const settingsSchema = z
  .object({
    theme: z.enum(["auto", "dawn", "dusk"]),
    skin: id,
    hand: z.enum(["l", "r"]),
    owned: z.object({ packs: z.array(id).max(60), themes: z.array(id).max(60) }).strict(),
    favs: z.array(sticker).max(200),
    quiet: z.object({ on: z.boolean(), from: time, to: time }).strict(),
  })
  .partial()
  .strict();

export async function readSettings(env: Env, userId: string) {
  const row = await env.DB.prepare("select adult_at as adultAt, settings from user_settings where user_id = ?")
    .bind(userId)
    .first<{ adultAt: number | null; settings: string }>();
  return { adult: Boolean(row?.adultAt), settings: row ? (JSON.parse(row.settings) as z.infer<typeof settingsSchema>) : {} };
}

settings.post("/settings", requireUser, async (c) => {
  const body = settingsSchema.safeParse(await c.req.json().catch(() => null));
  if (!body.success) return c.json({ error: "invalid_input" }, 400);
  // json_patch merges the changed keys in one atomic statement.
  await c.env.DB.prepare(
    `insert into user_settings (user_id, settings, updated_at) values (?1, ?2, ?3)
     on conflict (user_id) do update set settings = json_patch(settings, ?2), updated_at = ?3`,
  )
    .bind(c.get("user")!.id, JSON.stringify(body.data), Date.now())
    .run();
  return c.json({ ok: true });
});

/** Humdum is 18+. Record when the person confirmed it. */
settings.post("/profile/adult", requireUser, async (c) => {
  const body = z.object({ adult: z.literal(true) }).safeParse(await c.req.json().catch(() => null));
  if (!body.success) return c.json({ error: "adult_required", message: "Humdum is for adults only." }, 400);
  const now = Date.now();
  await c.env.DB.prepare(
    `insert into user_settings (user_id, adult_at, updated_at) values (?1, ?2, ?2)
     on conflict (user_id) do update set adult_at = coalesce(adult_at, ?2), updated_at = ?2`,
  )
    .bind(c.get("user")!.id, now)
    .run();
  return c.json({ ok: true });
});
