// Rules both sides must agree on: how the balcony grows and what the maze looks
// like. The room uses this file directly; the phone uses the same code, bundled
// to public/app/rules.js by `npm run build:rules`.

export const HOUR = 36e5;
export const DAY = 864e5;

/* ---------- Our Balcony ---------- */
type Plant = { n: string; d: number; cols?: string[]; cn?: string[]; att: string[]; fit: string; pack?: string };
/** d: days from seed to bloom. fit: pot sizes (S, M, L, b railing box, h hanging basket). */
export const PLANTS: Record<string, Plant> = {
  marigold: { n: "Marigold", d: 1, cols: ["#F08A1C", "#F7C21B", "#A3301F"], cn: ["Saffron", "Sunny", "Maroon"], att: ["butterfly", "bee"], fit: "SMLbh" },
  petunia: { n: "Petunia", d: 1, cols: ["#8E3FB5", "#E35D9C", "#F4F0EA"], cn: ["Violet", "Pink", "White"], att: ["butterfly"], fit: "SMLbh" },
  tulsi: { n: "Tulsi", d: 1.5, att: ["grasshopper", "bee"], fit: "SMLb" },
  money: { n: "Money plant", d: 1, att: [], fit: "SMLh" },
  aloe: { n: "Aloe", d: 1, att: ["grasshopper"], fit: "SML" },
  jasmine: { n: "Mogra", d: 2, cols: ["#FBFAF2"], cn: ["White"], att: ["moth", "bee"], fit: "SMLb" },
  sunflower: { n: "Sunflower", d: 2, cols: ["#F3B814", "#E0701C", "#F4D96B"], cn: ["Gold", "Rust", "Lemon"], att: ["bee", "bird"], fit: "ML" },
  hibiscus: { n: "Hibiscus", d: 3, cols: ["#D3182F", "#F06FA0", "#F5B521"], cn: ["Red", "Pink", "Yellow"], att: ["butterfly", "sunbird"], fit: "ML" },
  rose: { n: "Rose", d: 3, cols: ["#B3122C", "#F29BB0", "#F7F1E6", "#F6A77A"], cn: ["Red", "Pink", "Ivory", "Peach"], att: ["ladybird"], fit: "SML" },
  lavender: { n: "Lavender", d: 2, cols: ["#8A78C8", "#B7A2E0"], cn: ["Deep", "Soft"], att: ["bee", "butterfly"], fit: "SMLb", pack: "monsoon" },
  bougain: { n: "Bougainvillea", d: 3, cols: ["#C8207E", "#F07A2C", "#F2EEE8"], cn: ["Magenta", "Orange", "White"], att: ["sunbird", "butterfly"], fit: "ML", pack: "monsoon" },
};
export const SLOTS: Record<string, string> = { L1: "L", L2: "M", L3: "S", L4: "S", C1: "M", C2: "L", C3: "M", R1: "L", R2: "M", R3: "b", R4: "h" };
export const PROPS: Record<string, { n: string; pack?: string }> = {
  fairy: { n: "Fairy lights" }, lantern: { n: "Brass lantern" }, chairs: { n: "Cane chairs" }, feeder: { n: "Bird feeder" },
  rug: { n: "Dhurrie rug" }, chime: { n: "Wind chime" }, swing: { n: "Jhoola swing", pack: "jhoola" },
};
export const SKINS: Record<string, { n: string; pack?: string }> = {
  blr: { n: "Bangalore balcony" }, sea: { n: "Sea-facing high-rise", pack: "sea" }, hill: { n: "Hill cottage", pack: "hill" }, goa: { n: "Goa terrace", pack: "goa" },
};
export const PACKS = ["monsoon", "sea", "hill", "goa", "jhoola"];

/** k kind, g growth 0..1, col colour, at planted, lw last watered, lt growth worked out up to, by who, warn drooping already noted */
export type Pot = { k: string; g: number; col: number; at: number; lw: number; lt: number; by: string; warn?: 1 };
export type LogLine = { t: number; who: string; txt: string; s?: string };
export type Garden = { skin: string; created: number; props: Record<string, number>; owned: Record<string, number>; pots: Record<string, Pot | null>; log: LogLine[] };

const THIRST = 2 * DAY; // stops growing and droops
const DRIED = 6 * DAY; // the pot is empty again
const LOG_MAX = 60;
const STAGES: [number, (p: Plant, n: string) => string | null][] = [
  [0.12, (_p, n) => `The ${n} sprouted`],
  [0.4, () => null],
  [0.7, (_p, n) => `The ${n} has buds`],
  [0.92, (p, n) => (p.cols ? `The ${n} bloomed` : `The ${n} is full grown`)],
];

export function lower(k: string): string {
  return PLANTS[k]!.n.toLowerCase();
}
export function note(g: Garden, line: LogLine): LogLine {
  g.log.push(line);
  g.log.sort((a, b) => a.t - b.t);
  if (g.log.length > LOG_MAX) g.log.splice(0, g.log.length - LOG_MAX);
  return line;
}
/** Bring every pot up to time t. Returns what happened on the way, each with the moment it happened. */
export function grow(g: Garden, t: number): LogLine[] {
  const out: LogLine[] = [];
  for (const id of Object.keys(SLOTS)) {
    const p = g.pots[id];
    if (!p) continue;
    const kind = PLANTS[p.k]!;
    const end = Math.min(t, p.lw + THIRST);
    if (end > p.lt) {
      const g1 = Math.min(1, p.g + (end - p.lt) / (kind.d * DAY));
      for (const [at, say] of STAGES) {
        if (p.g < at && g1 >= at) {
          const txt = say(kind, lower(p.k));
          if (txt) out.push({ t: Math.round(p.lt + (at - p.g) * kind.d * DAY), who: "sys", txt, s: id });
        }
      }
      p.g = g1;
    }
    if (t > p.lt) p.lt = t;
    if (t - p.lw >= THIRST && !p.warn) {
      p.warn = 1;
      out.push({ t: p.lw + THIRST, who: "sys", txt: `The ${lower(p.k)} is drooping. It needs water.`, s: id });
    }
    if (t - p.lw >= DRIED) {
      out.push({ t: p.lw + DRIED, who: "sys", txt: `The ${lower(p.k)} dried out. Its pot is empty now.`, s: id });
      g.pots[id] = null;
    }
  }
  out.sort((a, b) => a.t - b.t).forEach((l) => note(g, l));
  return out;
}
/** A new couple's balcony: lights, chairs, a rug, and three young plants. */
export function newGarden(t: number, by: string): Garden {
  const p = (k: string, g: number): Pot => ({ k, g, col: 0, at: t, lw: t, lt: t, by });
  return {
    skin: "blr", created: t, owned: {}, log: [],
    props: { fairy: 1, lantern: 1, chairs: 1, feeder: 0, rug: 1, chime: 0, swing: 0 },
    pots: { C1: p("marigold", 0.72), L2: p("tulsi", 0.42), R4: p("money", 0.45) },
  };
}

/* ---------- Meet Halfway ---------- */
export const STEPS = 160; // each person's steps a day
const DX = [0, 1, 0, -1];
const DY = [-1, 0, 1, 0];
const BIT = [1, 2, 4, 8];
const OPP = [4, 8, 1, 2];
export function mazeSize(lv: number) {
  return { w: 21 + lv * 4, h: 31 + lv * 6 };
}
/** Which walls are open in every cell: 1 up, 2 right, 4 down, 8 left. */
export function genMaze(w: number, h: number, seed: number): Uint8Array {
  let s = (seed % 2147483646) + 1;
  const r = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
  const c = new Uint8Array(w * h);
  const vis = new Uint8Array(w * h);
  const stack = [0];
  vis[0] = 1;
  while (stack.length) {
    const i = stack[stack.length - 1]!;
    const x = i % w;
    const y = (i / w) | 0;
    const opts: number[] = [];
    for (let d = 0; d < 4; d++) {
      const nx = x + DX[d]!;
      const ny = y + DY[d]!;
      if (nx >= 0 && ny >= 0 && nx < w && ny < h && !vis[ny * w + nx]) opts.push(d);
    }
    if (!opts.length) {
      stack.pop();
      continue;
    }
    const d = opts[(r() * opts.length) | 0]!;
    const j = (y + DY[d]!) * w + x + DX[d]!;
    c[i]! |= BIT[d]!;
    c[j]! |= OPP[d]!;
    vis[j] = 1;
    stack.push(j);
  }
  return c;
}
/** Can you step straight from cell a to cell b? */
export function joined(c: Uint8Array, w: number, a: number, b: number): boolean {
  for (let d = 0; d < 4; d++) if (c[a]! & BIT[d]! && a + DX[d]! + DY[d]! * w === b) return true;
  return false;
}
/** The cells someone has walked, as one bit per cell in base64. */
export function packCells(cells: Iterable<number>, size: number): string {
  const b = new Uint8Array(Math.ceil(size / 8));
  for (const i of cells) b[i >> 3]! |= 1 << (i & 7);
  return btoa(String.fromCharCode(...b));
}
export function unpackCells(s: string): Set<number> {
  const out = new Set<number>();
  const b = atob(s);
  for (let i = 0; i < b.length; i++) for (let k = 0; k < 8; k++) if (b.charCodeAt(i) & (1 << k)) out.add(i * 8 + k);
  return out;
}
