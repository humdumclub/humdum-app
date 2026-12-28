// Small shared helpers: ids, tokens, hashing, time.

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O/1/I, easy to read aloud

/** Random id for database rows. */
export function newId(): string {
  return crypto.randomUUID();
}

/** High-entropy URL-safe token (for partner invite links). 32 bytes = 256 bits. */
export function newToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}

/** Readable beta code like HUM-7KQ2-MX9P-4TRA (60 bits of entropy). */
export function newBetaCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(12));
  const chars = Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join("");
  return `HUM-${chars.slice(0, 4)}-${chars.slice(4, 8)}-${chars.slice(8, 12)}`;
}

/** Normalise a beta code typed by a person: uppercase, strip spaces, fix dashes. */
export function normaliseBetaCode(input: string): string {
  const raw = input.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const body = raw.startsWith("HUM") ? raw.slice(3) : raw;
  if (body.length !== 12) return "";
  return `HUM-${body.slice(0, 4)}-${body.slice(4, 8)}-${body.slice(8, 12)}`;
}

export async function sha256(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

export function normaliseEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 254;
}

export const DAY_MS = 24 * 60 * 60 * 1000;

/** YYYY-MM-DD in India Standard Time (UTC+5:30). */
export function istDay(ms: number = Date.now()): string {
  return new Date(ms + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

export function adminEmails(list: string): Set<string> {
  return new Set(list.split(",").map(normaliseEmail).filter(Boolean));
}

export function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]!);
}

/** After an unlink each person can take their own things for this long. */
export const KEEP_DAYS = 30;
