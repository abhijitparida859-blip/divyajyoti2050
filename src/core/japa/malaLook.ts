// The three looks of the Jap Mala phone page (owner's choice, 23 Dec 2026: "Teeno banao", the user picks):
// "Tapovan Mala" (default: the whole string of beads in a forest), "Deep Stambh" (a lamp tower, one lamp for
// each japa) and "Pushp Archana" (a brass plate, one flower for each japa). The count belongs to the page;
// a look only draws it, so changing the look in the middle of a mala changes no number.
import { BEADS_PER_MALA } from './japaCount';

export type MalaLook = 'tapovan' | 'stambh' | 'pushp';
export const MALA_LOOKS: readonly MalaLook[] = ['tapovan', 'stambh', 'pushp'];
export const MALA_LOOK_KEY = 'divyajyoti_mala_look_v1';
export const DEFAULT_MALA_LOOK: MalaLook = 'tapovan';

export function loadMalaLook(): MalaLook {
  try {
    const v = (typeof localStorage !== 'undefined' ? localStorage.getItem(MALA_LOOK_KEY) : null) ?? '';
    return (MALA_LOOKS as readonly string[]).includes(v) ? (v as MalaLook) : DEFAULT_MALA_LOOK;
  } catch {
    return DEFAULT_MALA_LOOK;
  }
}

export function saveMalaLook(look: MalaLook): void {
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(MALA_LOOK_KEY, look);
  } catch {
    /* storage blocked: the look is kept for this visit only */
  }
}

export interface MalaRound {
  /** Beads, lamps or flowers in the picture: the target itself, or 108 for a longer one. */
  beads: number;
  /** How many of them are counted. */
  pos: number;
  /** Malas finished before this one (0 for targets up to 108). */
  before: number;
  done: boolean;
}

/** What the picture shows of a count. A target of 1008 goes round after round of 108. */
export function malaRound(count: number, target: number): MalaRound {
  const t = Math.max(1, Math.floor(target));
  const n = Math.min(t, Math.max(0, Math.floor(count)));
  const done = n >= t;
  if (t <= BEADS_PER_MALA) return { beads: t, pos: n, before: 0, done };
  if (n === 0) return { beads: BEADS_PER_MALA, pos: 0, before: 0, done };
  const before = Math.floor((n - 1) / BEADS_PER_MALA);
  return { beads: BEADS_PER_MALA, pos: done ? BEADS_PER_MALA : n - before * BEADS_PER_MALA, before, done };
}

/** Two touches closer than this are one touch of a trembling thumb, not two japa. */
export const TAP_GAP_MS = 120;
export const isNewTap = (lastMs: number, nowMs: number): boolean => nowMs - lastMs >= TAP_GAP_MS || nowMs < lastMs;

/** A thumb that rested on the picture and was lifted at the same place: one japa too. */
export const HOLD_MS = 400;
export const isRestingTap = (down: { x: number; y: number; at: number }, up: { x: number; y: number; at: number }): boolean =>
  up.at - down.at >= HOLD_MS && Math.hypot(up.x - down.x, up.y - down.y) <= 14;

// ---- Tapovan Mala: a closed string that is large under the thumb and small at the top
export interface LoopBead {
  x: number;
  y: number;
  /** Diameter. */
  d: number;
  /** Direction of the thread, radians. */
  a: number;
}
const LOOP = { cx: 195, cy: 322, a: 150, b: 168, big: 80, fall: 0.752, steps: 900 };
let arc: { pts: [number, number][]; len: number[] } | null = null;
/** Right half of the string from the thumb (bottom) to the top, with the way walked so far. */
function loopArc() {
  if (arc) return arc;
  const pts: [number, number][] = [];
  const len: number[] = [];
  for (let i = 0; i <= LOOP.steps; i++) {
    const th = (i / LOOP.steps) * Math.PI;
    const p: [number, number] = [LOOP.a * Math.sin(th) * (1 - 0.1 * Math.cos(th)), LOOP.cy + LOOP.b * Math.cos(th)];
    len.push(i ? len[i - 1] + Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0);
    pts.push(p);
  }
  arc = { pts, len };
  return arc;
}

/** Place of the bead that is k beads after the one under the thumb (k < 0: already counted). */
export function loopPlace(beads: number): (k: number) => LoopBead {
  const { pts, len } = loopArc();
  const half = (beads + 1) / 2;
  const { big, fall } = LOOP;
  const ln = -Math.log(fall);
  const grown = (k: number) => (1 - Math.pow(fall, k)) / ln;
  // The small beads take what the large ones leave free, so any number of beads fills the string exactly
  const rest = (len[len.length - 1] - big * grown(half)) / (half - grown(half));
  return (k) => {
    const s = k < 0 ? -1 : 1;
    const n = Math.min(Math.abs(k), half);
    const way = rest * n + (big - rest) * grown(n);
    let lo = 0;
    let hi = len.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (len[mid] < way) lo = mid;
      else hi = mid;
    }
    const p = pts[lo];
    const q = pts[hi];
    const shrink = Math.pow(fall, n);
    return {
      x: LOOP.cx + s * p[0],
      y: p[1],
      d: Math.min(rest + (big - rest) * shrink, 34 + (big - 34) * shrink),
      a: Math.atan2(q[1] - p[1], s * (q[0] - p[0])),
    };
  };
}

// ---- Deep Stambh: twelve floors; 108 lamps are nine on each
export const TOWER = { cx: 118, top: 200, base: 492, r0: 100, r1: 36, floors: 12 };
export interface LampPlace {
  x: number;
  y: number;
  /** Size, 1 on the lowest floor. */
  s: number;
  floor: number;
}
/** Which floors carry lamps and how many: 11 → one on each of 11, 21 → 3×7, 27 → 3×9, 54 → 6×9, 108 → 12×9. */
export function lampFloors(beads: number): { floors: number[]; each: number } {
  const F = TOWER.floors;
  if (beads < 12) return { floors: Array.from({ length: beads }, (_, i) => i), each: 1 };
  const rows = beads % 7 === 0 && beads < 54 ? beads / 7 : Math.min(F, Math.ceil(beads / 9));
  const each = Math.ceil(beads / rows);
  const gap = F / rows;
  return { floors: Array.from({ length: rows }, (_, i) => Math.round((i + 1) * gap) - 1), each };
}
export function lampPlaces(beads: number): LampPlace[] {
  const { floors, each } = lampFloors(beads);
  const { cx, top, base, r0, r1, floors: F } = TOWER;
  const step = (base - top) / F;
  return Array.from({ length: beads }, (_, i) => {
    const row = Math.floor(i / each);
    const floor = floors[row];
    const onRow = Math.min(each, beads - row * each);
    const u = onRow === 1 ? 0 : ((i % each) / (onRow - 1)) * 2 - 1;
    const r = r0 + (r1 - r0) * ((floor + 0.12) / F);
    const lip = (floor + 1) % 3 === 0 ? 6.5 : 3.6;
    return { x: cx + u * r * 0.95, y: base - floor * step - lip + Math.cos(Math.asin(u * 0.95)) * r * 0.13 - 1, s: 1 - 0.38 * (floor / F), floor };
  });
}

// ---- Pushp Archana: seats on the plate in the spiral of a sunflower
export const PLATE = { x: 195, y: 338, r: 166, hub: 63 };
export interface FlowerSeat {
  x: number;
  y: number;
  a: number;
}
export const flowerSize = (beads: number): number => Math.min(50, 28 * Math.sqrt(BEADS_PER_MALA / beads));
/** Seats measured from the middle of the plate; the first flowers lie next to the count. */
export function flowerSeats(beads: number): FlowerSeat[] {
  const size = flowerSize(beads);
  const r0 = PLATE.hub + size * 0.29;
  const r1 = PLATE.r - 16 - size / 2;
  return Array.from({ length: beads }, (_, k) => {
    const r = Math.sqrt(r0 * r0 + ((r1 * r1 - r0 * r0) * (k + 0.5)) / beads);
    const a = (k + 1) * 2.399963 - Math.PI / 2;
    return { x: Math.cos(a) * r, y: Math.sin(a) * r, a };
  });
}

/** Columns of textures/mala/flowers.webp. */
export type FlowerId = 'genda' | 'kamal' | 'safed' | 'bel' | 'gudhal' | 'tulsi' | 'gulab' | 'neel';
export const FLOWER_ORDER: readonly FlowerId[] = ['genda', 'kamal', 'safed', 'bel', 'gudhal', 'tulsi', 'gulab', 'neel'];
export type FlowerSet = readonly (readonly [FlowerId, 0 | 1])[];
const SETS = {
  shiva: [['bel', 0], ['safed', 0], ['bel', 1], ['genda', 1], ['bel', 0]],
  vishnu: [['tulsi', 0], ['genda', 1], ['tulsi', 1], ['safed', 0], ['genda', 0]],
  lakshmi: [['kamal', 0], ['genda', 1], ['kamal', 1], ['safed', 0], ['gulab', 0]],
  devi: [['gudhal', 0], ['gulab', 0], ['gudhal', 1], ['safed', 0], ['genda', 0]],
  ganesh: [['gudhal', 0], ['genda', 0], ['gudhal', 1], ['genda', 1], ['safed', 0]],
  hanuman: [['genda', 0], ['gudhal', 0], ['genda', 0], ['genda', 1], ['gulab', 0]],
  surya: [['gudhal', 0], ['genda', 0], ['genda', 1], ['gudhal', 1], ['kamal', 0]],
  white: [['safed', 0], ['kamal', 0], ['safed', 1], ['safed', 0], ['kamal', 1]],
  red: [['gudhal', 0], ['gulab', 0], ['genda', 0], ['gudhal', 1], ['gulab', 1]],
  green: [['tulsi', 0], ['safed', 0], ['tulsi', 1], ['genda', 1], ['tulsi', 0]],
  yellow: [['genda', 1], ['genda', 0], ['genda', 1], ['safed', 0], ['genda', 1]],
  blue: [['neel', 0], ['safed', 0], ['neel', 1], ['neel', 0], ['genda', 1]],
  mixed: [['genda', 0], ['safed', 0], ['gulab', 0], ['genda', 1], ['kamal', 0]],
} as const satisfies Record<string, FlowerSet>;
export type FlowerSetId = keyof typeof SETS;
/** Flowers by the deity of the mantra, as they are commonly offered; for a graha, flowers of its colour. */
const SET_OF: Record<string, FlowerSetId> = {
  'beej-om': 'white', 'beej-aim': 'white', 'beej-hreem': 'devi', 'beej-shreem': 'lakshmi', 'beej-kreem': 'devi', 'beej-hum': 'shiva',
  'suktam-gayatri': 'surya', 'suktam-mrityunjaya': 'shiva', 'suktam-shrisuktam': 'lakshmi', 'suktam-purusha': 'vishnu',
  'suktam-ganapati-atharva': 'ganesh', 'suktam-rudra': 'shiva',
  'deity-jagannath': 'vishnu', 'deity-shivaya': 'shiva', 'deity-harekrishna': 'vishnu', 'deity-ganapati': 'ganesh', 'deity-saraswati': 'white',
  'deity-lakshmi': 'lakshmi', 'deity-hanuman': 'hanuman', 'deity-vasudevaya': 'vishnu', 'deity-durga-navarna': 'devi',
  'graha-surya': 'surya', 'graha-chandra': 'white', 'graha-mangala': 'red', 'graha-budha': 'green', 'graha-guru': 'yellow',
  'graha-shukra': 'white', 'graha-shani': 'blue', 'graha-rahu': 'blue', 'graha-ketu': 'mixed',
  'stotra-jagannathashtakam': 'vishnu', 'stotra-lingashtakam': 'shiva', 'stotra-mahalakshmi': 'lakshmi', 'stotra-ramaraksha': 'vishnu',
  'stotra-hanuman-chalisa': 'hanuman', 'stotra-kanakadhara': 'lakshmi', 'stotra-kalabhairava': 'shiva', 'stotra-dasharatha-shani': 'blue',
};
/** An own mantra gets mixed flowers: nothing is guessed about its deity. */
export const flowerSetId = (mantraId: string): FlowerSetId => SET_OF[mantraId] ?? 'mixed';
export const flowersFor = (mantraId: string): FlowerSet => SETS[flowerSetId(mantraId)];
