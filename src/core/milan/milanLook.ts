// The three looks of the phone page of Marriage Match (owner's choice, 22 Dec 2026: "teeno rakho, user chune"):
// "Deep Setu" (default: a bridge of eight lamps, one for each koot), "Varmala Mandap" (a garland of 36 flowers)
// and "Kamal Yantra" (a wheel of 36 petals). Same data and tools in all three; the pick is kept on the phone.
// The pictures count the gun of the match itself: nothing here is a score of its own.
import type { ExtendedKootaDetail, MatchSeverity } from '../../types/milan';

export type MilanLook = 'setu' | 'mandap' | 'yantra';
export const MILAN_LOOKS: readonly MilanLook[] = ['setu', 'mandap', 'yantra'];
export const MILAN_LOOK_KEY = 'divyajyoti_milan_look_v1';
export const DEFAULT_MILAN_LOOK: MilanLook = 'setu';
/** Mandap is a light page in every theme, the other two are dark ones. */
export const milanLookIsDark = (look: MilanLook): boolean => look !== 'mandap';

export function loadMilanLook(): MilanLook {
  try {
    const v = (typeof localStorage !== 'undefined' ? localStorage.getItem(MILAN_LOOK_KEY) : null) ?? '';
    return (MILAN_LOOKS as readonly string[]).includes(v) ? (v as MilanLook) : DEFAULT_MILAN_LOOK;
  } catch {
    return DEFAULT_MILAN_LOOK;
  }
}

export function saveMilanLook(look: MilanLook): void {
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(MILAN_LOOK_KEY, look);
  } catch {
    /* storage blocked: the look is kept for this visit only */
  }
}

/** The eight koots in the order of the match, with the gun each can give (36 in all). */
export const KOOT_MAX: ReadonlyArray<{ key: ExtendedKootaDetail['key']; max: number }> = [
  { key: 'varna', max: 1 },
  { key: 'vashya', max: 2 },
  { key: 'tara', max: 3 },
  { key: 'yoni', max: 4 },
  { key: 'grahaMaitri', max: 5 },
  { key: 'gana', max: 6 },
  { key: 'bhakoot', max: 7 },
  { key: 'nadi', max: 8 },
];

type Lang = 'or' | 'hi' | 'en';
const SHORT: Record<ExtendedKootaDetail['key'], Record<Lang, string>> = {
  varna: { or: 'ବର୍ଣ୍ଣ', hi: 'वर्ण', en: 'Varna' },
  vashya: { or: 'ବଶ୍ୟ', hi: 'वश्य', en: 'Vashya' },
  tara: { or: 'ତାରା', hi: 'तारा', en: 'Tara' },
  yoni: { or: 'ଯୋନି', hi: 'योनि', en: 'Yoni' },
  grahaMaitri: { or: 'ମୈତ୍ରୀ', hi: 'मैत्री', en: 'Maitri' },
  gana: { or: 'ଗଣ', hi: 'गण', en: 'Gana' },
  bhakoot: { or: 'ଭକୂଟ', hi: 'भकूट', en: 'Bhakut' },
  nadi: { or: 'ନାଡ଼ି', hi: 'नाड़ी', en: 'Nadi' },
};
export const kootShort = (key: ExtendedKootaDetail['key'], language: string): string => SHORT[key][language === 'or' || language === 'hi' ? language : 'en'];

/** One entry for each gun of a koot: 1 = given, 0.5 = half given, 0 = not given. */
export function gunUnits(points: number, max: number): (0 | 0.5 | 1)[] {
  return Array.from({ length: max }, (_, i) => (points - i >= 1 ? 1 : points - i >= 0.5 ? 0.5 : 0));
}

/** What the pictures need of a koot; no points = the couple is not filled in yet. */
export interface KootLight {
  key: ExtendedKootaDetail['key'];
  max: number;
  points: number | null;
  /** How the match itself rates the koot: the colour of its petals and of its tag. */
  status: MatchSeverity | null;
}
export const kootLights = (kootas?: readonly ExtendedKootaDetail[]): KootLight[] =>
  KOOT_MAX.map(({ key, max }) => {
    const k = kootas?.find((x) => x.key === key);
    return { key, max, points: k?.points ?? null, status: k?.status ?? null };
  });

/**
 * Moves balls on a ring apart until none covers another: angles in degrees, at least `gap` between
 * neighbours (all the way round). The order is kept and each stays as near to its true place as it can;
 * the wheel draws a line from the ball to the true place.
 */
export function spreadAngles(angles: readonly number[], gap: number): number[] {
  const n = angles.length;
  if (n < 2) return [...angles];
  const g = Math.min(gap, 360 / n - 0.01);
  const norm = (a: number) => ((a % 360) + 360) % 360;
  const order = angles.map((a, i) => ({ i, a: norm(a) })).sort((p, q) => p.a - q.a);
  // Start after the widest empty stretch, so that a crowd is never cut in two
  let cut = 0;
  let widest = -1;
  order.forEach((p, k) => {
    const free = k ? p.a - order[k - 1].a : p.a + 360 - order[n - 1].a;
    if (free > widest) [widest, cut] = [free, k];
  });
  const row = [...order.slice(cut), ...order.slice(0, cut).map((p) => ({ ...p, a: p.a + 360 }))];
  // Neighbours that are too close form a block that stands around its own middle
  const blocks: { sum: number; from: number; size: number }[] = [];
  const start = (b: { sum: number; size: number }) => b.sum / b.size - ((b.size - 1) * g) / 2;
  row.forEach((p, k) => {
    let b = { sum: p.a, from: k, size: 1 };
    while (blocks.length && start(blocks[blocks.length - 1]) + blocks[blocks.length - 1].size * g > start(b)) {
      const last = blocks.pop()!;
      b = { sum: last.sum + b.sum, from: last.from, size: last.size + b.size };
    }
    blocks.push(b);
  });
  const out = new Array<number>(n);
  for (const b of blocks) for (let k = 0; k < b.size; k++) out[row[b.from + k].i] = norm(start(b) + k * g);
  return out;
}
