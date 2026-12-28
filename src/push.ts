// Web push: sends a small encrypted note to a phone's browser (RFC 8291, 8188
// and 8292), using only the crypto built into Workers.
// A notification says who and what kind of thing. It never carries the words.
import type { Env } from "./env";
import { sha256 } from "./lib/util";

const enc = new TextEncoder();
type Bytes = Uint8Array<ArrayBuffer>;

export function b64url(bytes: ArrayBuffer | Uint8Array): string {
  let s = "";
  for (const b of new Uint8Array(bytes as ArrayBuffer)) s += String.fromCharCode(b);
  return btoa(s).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}
export function unb64url(s: string): Bytes {
  const bin = atob(s.replaceAll("-", "+").replaceAll("_", "/"));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}
function join(...parts: Uint8Array[]): Bytes {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}

/** Only the browser makers' own push services: an endpoint comes from a phone, and we fetch it. */
export function allowedEndpoint(env: Env, url: string): boolean {
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return false;
  }
  if (env.DEV_LOG_EMAIL === "1" && u.hostname === "127.0.0.1") return true;
  if (u.protocol !== "https:" || u.port || u.username) return false;
  const h = u.hostname;
  return (
    h === "fcm.googleapis.com" ||
    // The same Google service under another name; Chromium browsers other than stable Chrome can be given it.
    h === "jmt17.google.com" ||
    h.endsWith(".push.services.mozilla.com") ||
    h.endsWith(".push.apple.com") ||
    h.endsWith(".notify.windows.com")
  );
}

type Vapid = { pub: string; key: JsonWebKey };

/** The signing key identifies this server to push services. Made once, on first use. */
async function vapid(env: Env): Promise<Vapid> {
  const read = () => env.DB.prepare("select value from server_key where name = 'vapid'").first<{ value: string }>();
  let row = await read();
  if (!row) {
    const pair = (await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"])) as CryptoKeyPair;
    const v: Vapid = {
      pub: b64url((await crypto.subtle.exportKey("raw", pair.publicKey)) as ArrayBuffer),
      key: (await crypto.subtle.exportKey("jwk", pair.privateKey)) as JsonWebKey,
    };
    // If two requests race, the first one's key wins and both read it back.
    await env.DB.prepare("insert or ignore into server_key (name, value, created_at) values ('vapid', ?, ?)").bind(JSON.stringify(v), Date.now()).run();
    row = await read();
  }
  return JSON.parse(row!.value) as Vapid;
}
export async function publicKey(env: Env): Promise<string> {
  return (await vapid(env)).pub;
}

async function authorization(env: Env, endpoint: string): Promise<string> {
  const v = await vapid(env);
  const key = await crypto.subtle.importKey("jwk", v.key, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const part = (o: unknown) => b64url(enc.encode(JSON.stringify(o)));
  const body = `${part({ typ: "JWT", alg: "ES256" })}.${part({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: env.APP_URL })}`;
  const sig = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, enc.encode(body));
  return `vapid t=${body}.${b64url(sig)}, k=${v.pub}`;
}

async function hkdf(salt: Bytes, ikm: Bytes, info: Uint8Array, length: number): Promise<Bytes> {
  const key = await crypto.subtle.importKey("raw", ikm, "HKDF", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt, info: info as Bytes }, key, length * 8));
}

/** Encrypt so that only this browser can read it. */
export async function seal(p256dh: string, auth: string, text: string): Promise<Bytes> {
  const theirs = unb64url(p256dh);
  const theirKey = await crypto.subtle.importKey("raw", theirs, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const pair = (await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"])) as CryptoKeyPair;
  const ours = new Uint8Array((await crypto.subtle.exportKey("raw", pair.publicKey)) as ArrayBuffer);
  // Workers' types call this field $public; the runtime takes the standard name.
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: theirKey } as any, pair.privateKey, 256));
  const ikm = await hkdf(unb64url(auth), shared, join(enc.encode("WebPush: info\0"), theirs, ours), 32);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(salt, ikm, enc.encode("Content-Encoding: aes128gcm\0"), 16);
  const nonce = await hkdf(salt, ikm, enc.encode("Content-Encoding: nonce\0"), 12);
  const key = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]);
  const body = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce }, key, join(enc.encode(text), new Uint8Array([2]))));
  return join(salt, new Uint8Array([0, 0, 16, 0]), new Uint8Array([ours.length]), ours, body);
}

export type Note = {
  title: string;
  /** Where a tap goes: "chat", "us", "tasks" or an activity's name. */
  go: string;
  /** A newer note with the same tag replaces the older one on the lock screen. */
  tag: string;
};

export async function subId(endpoint: string) {
  return sha256(endpoint);
}

/** Send to every browser this person has switched on. Browsers that are gone are forgotten. */
export async function notify(env: Env, userId: string, note: Note, only?: string): Promise<{ sent: number; why: string[] }> {
  const { results } = await env.DB.prepare("select id, endpoint, p256dh, auth from push_sub where user_id = ?1 and (?2 is null or id = ?2)")
    .bind(userId, only ?? null)
    .all<{ id: string; endpoint: string; p256dh: string; auth: string }>();
  let sent = 0;
  const why: string[] = [];
  await Promise.all(
    results.map(async (s) => {
      try {
        if (!allowedEndpoint(env, s.endpoint)) return;
        const res = await fetch(s.endpoint, {
          method: "POST",
          redirect: "manual",
          headers: {
            Authorization: await authorization(env, s.endpoint),
            "Content-Encoding": "aes128gcm",
            "Content-Type": "application/octet-stream",
            TTL: "43200",
            Urgency: "high",
          },
          body: await seal(s.p256dh, s.auth, JSON.stringify(note)),
          signal: AbortSignal.timeout(8000),
        });
        if (res.status === 404 || res.status === 410) await env.DB.prepare("delete from push_sub where id = ?").bind(s.id).run();
        else if (res.ok) sent++;
        if (!res.ok) {
          why.push(String(res.status));
          // Push services explain themselves in the body; it holds nothing of the couple's.
          console.warn("push refused", res.status, new URL(s.endpoint).hostname, (await res.text()).slice(0, 200));
        } else await res.body?.cancel();
      } catch (err) {
        why.push(err instanceof Error ? err.name : "error");
        console.warn("push failed", err);
      }
    }),
  );
  return { sent, why };
}
