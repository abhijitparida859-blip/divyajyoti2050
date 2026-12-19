// ============================================================================
//  PANCHAK, BHADRA, GAND MOOL — exact start and end of the stretches people ask for
//  • Panchak: the Moon in Kumbha and Meena (sidereal 300°–360°)
//  • Bhadra: Vishti Karana, eight half-tithis of a lunar month. Where it "lives" follows the
//    Moon's sign (Muhurta Chintamani): Mesha, Vrishabha, Mithuna, Vrishchika = heaven;
//    Kanya, Tula, Dhanu, Makara = the world below; Karka, Simha, Kumbha, Meena = the earth.
//  • Gand Mool: the three pairs Ashlesha–Magha, Jyeshtha–Mula, Revati–Ashwini
//  Checked against times published for New Delhi 2026 (src/tests/doshaWindows.test.tsx).
// ============================================================================
import { calculateSiderealLongitudes, normalizeDegrees } from '../astronomy/ephemeris';
import { getCivilWeekday, getIstCivilDateParts } from '../astronomy/istTime';

export type DoshaKind = 'panchak' | 'bhadra' | 'gandmool';
export type BhadraLoka = 'swarga' | 'patala' | 'prithvi';
/** Named by the weekday it starts on; Wednesday and Thursday have no name of their own. */
export type PanchakType = 'rog' | 'raja' | 'agni' | 'chor' | 'mrityu';

export interface DoshaWindow {
  kind: DoshaKind;
  /** Epoch ms. */
  from: number;
  to: number;
  panchakType?: PanchakType | null;
  /** Bhadra: where it lives at the start, and from `lokaChangeAt` on (when the Moon changes sign). */
  loka?: BhadraLoka;
  lokaAfter?: BhadraLoka;
  lokaChangeAt?: number;
  /** Gand Mool: nakshatra index 0…26 of both halves, and when the second one starts. */
  nakshatras?: [number, number];
  middle?: number;
}

const DAY = 86400000;
const NAK = 360 / 27;
type Angle = { at: (ms: number) => number; perDay: number };

const MOON: Angle = { at: (ms) => calculateSiderealLongitudes(new Date(ms)).moon, perDay: 13.176 };
const ELONGATION: Angle = {
  at: (ms) => {
    const p = calculateSiderealLongitudes(new Date(ms));
    return normalizeDegrees(p.moon - p.sun);
  },
  perDay: 12.191,
};

/** The nearest time before (-1) or after (1) `from` at which the angle has the value `deg`. */
function crossing(angle: Angle, deg: number, from: number, dir: 1 | -1): number {
  const gap = normalizeDegrees(dir * (deg - angle.at(from)));
  let t = from + (dir * gap * DAY) / angle.perDay;
  for (let i = 0; i < 14; i++) {
    const off = ((deg - angle.at(t) + 540) % 360) - 180;
    t += (off * DAY) / angle.perDay;
    if (Math.abs(off) < 1e-5) break;
  }
  return t;
}

/** The stretch start…end that is running at `ms`, or the next one. */
function stretch(angle: Angle, start: number, width: number, ms: number): [number, number] {
  const inside = normalizeDegrees(angle.at(ms) - start) < width;
  const from = crossing(angle, start, ms, inside ? -1 : 1);
  return [from, crossing(angle, normalizeDegrees(start + width), inside ? ms : from + 1, 1)];
}

const LOKA: readonly BhadraLoka[] = [
  'swarga', 'swarga', 'swarga', 'prithvi', 'prithvi', 'patala', 'patala', 'swarga', 'patala', 'patala', 'prithvi', 'prithvi',
];
const PANCHAK_TYPE: readonly (PanchakType | null)[] = ['rog', 'raja', 'agni', null, null, 'chor', 'mrityu'];
const signAt = (ms: number) => Math.floor(MOON.at(ms) / 30) % 12;

function panchakAt(ms: number): DoshaWindow {
  const [from, to] = stretch(MOON, 300, 60, ms);
  return { kind: 'panchak', from, to, panchakType: PANCHAK_TYPE[getCivilWeekday(getIstCivilDateParts(new Date(from)))] };
}

function gandMoolAt(ms: number): DoshaWindow {
  const all = [8, 17, 26].map((n): DoshaWindow => {
    const [from, to] = stretch(MOON, n * NAK, 2 * NAK, ms);
    return { kind: 'gandmool', from, to, nakshatras: [n, (n + 1) % 27], middle: crossing(MOON, normalizeDegrees((n + 1) * NAK), from + 1, 1) };
  });
  return all.sort((a, b) => a.from - b.from)[0];
}

function bhadraAt(ms: number): DoshaWindow {
  // Vishti is every seventh half-tithi from the eighth one on: 7, 14 … 56 of 0…59
  const all = [7, 14, 21, 28, 35, 42, 49, 56].map((k) => ({ k, ahead: normalizeDegrees(k * 6 - ELONGATION.at(ms)) }));
  const running = all.find((x) => x.ahead > 354);
  const { k } = running ?? all.sort((a, b) => a.ahead - b.ahead)[0];
  const [from, to] = stretch(ELONGATION, k * 6, 6, ms);
  const before = signAt(from + 1000);
  const after = signAt(to - 1000);
  const w: DoshaWindow = { kind: 'bhadra', from, to, loka: LOKA[before] };
  if (after !== before && LOKA[after] !== LOKA[before]) {
    w.lokaAfter = LOKA[after];
    w.lokaChangeAt = crossing(MOON, after * 30, from, 1);
  }
  return w;
}

const AT: Record<DoshaKind, (ms: number) => DoshaWindow> = { panchak: panchakAt, bhadra: bhadraAt, gandmool: gandMoolAt };

/** The stretches that touch the civil day beginning at `dayStartMs` (IST midnight). */
export function doshaOnDay(kind: DoshaKind, dayStartMs: number): DoshaWindow[] {
  return doshaWindows(kind, dayStartMs, 3).filter((w) => w.from < dayStartMs + DAY);
}

/** The running stretch (if any) and those after it, `count` in all. */
export function doshaWindows(kind: DoshaKind, fromMs: number, count: number): DoshaWindow[] {
  const out: DoshaWindow[] = [];
  let at = fromMs;
  while (out.length < count) {
    const w = AT[kind](at);
    out.push(w);
    at = w.to + 60000;
  }
  return out;
}
