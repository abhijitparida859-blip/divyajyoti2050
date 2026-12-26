// ============================================================================
//  Graha Gochar (planetary transits) — everything derived from the ephemeris
//  • When each graha entered its present Rashi and when it moves to the next one
//  • Next Vakri (retrograde) / Margi (direct) station of Mangala … Shani
//  • Daily motion, Asta (combustion) by the classical orbs, Uchcha / Neecha / own sign
//  • Yuti (grahas sharing a Rashi) and transit houses counted from the user's Moon sign
//  No date or position here is stored or typed in: each one is searched for in time
//  with calculateSiderealLongitudes (Lahiri sidereal) and refined by bisection.
// ============================================================================

import { calculateLunarNodesSidereal, calculateSiderealLongitudes, calculateSunMoonSidereal, normalizeDegrees } from './ephemeris';

export type GrahaField = 'sun' | 'moon' | 'mars' | 'mercury' | 'jupiter' | 'venus' | 'saturn' | 'rahu' | 'ketu';

export const GRAHA_FIELDS: readonly GrahaField[] = ['sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn', 'rahu', 'ketu'];

const DAY_MS = 86400000;
const MINUTE_MS = 60000;

export const rashiIndexOf = (lon: number): number => Math.floor(normalizeDegrees(lon) / 30) % 12;

export function longitudeAt(field: GrahaField, at: Date | number): number {
  const d = typeof at === 'number' ? new Date(at) : at;
  if (field === 'sun' || field === 'moon') return calculateSunMoonSidereal(d)[field];
  return normalizeDegrees(calculateSiderealLongitudes(d)[field]);
}

/** Shortest signed arc a → b in degrees (−180 … +180). */
export function signedArc(a: number, b: number): number {
  let d = (b - a) % 360;
  if (d > 180) d -= 360;
  if (d < -180) d += 360;
  return d;
}

/** Apparent motion in degrees per day (negative = Vakri), by a ±12 h central difference. */
export function dailyMotion(field: GrahaField, at: Date | number): number {
  const t = typeof at === 'number' ? at : at.getTime();
  return signedArc(longitudeAt(field, t - DAY_MS / 2), longitudeAt(field, t + DAY_MS / 2));
}

/**
 * Scan step (days) and how far to look (days). The step is far shorter than the
 * time any graha needs to cross a whole Rashi; the horizon covers its longest stay
 * in one Rashi, including a retrograde loop.
 */
const SIGN_SCAN: Record<GrahaField, { step: number; horizon: number }> = {
  moon: { step: 0.25, horizon: 4 },
  sun: { step: 1, horizon: 35 },
  mercury: { step: 1, horizon: 140 },
  venus: { step: 1, horizon: 260 },
  mars: { step: 2, horizon: 260 },
  jupiter: { step: 4, horizon: 460 },
  saturn: { step: 6, horizon: 1100 },
  rahu: { step: 6, horizon: 620 },
  ketu: { step: 6, horizon: 620 },
};

/**
 * How precisely a Rashi-change moment may be shown, from checks against published Panchang
 * dates and NASA/JPL Horizons (src/tests/grahaGochar.test.ts, src/tests/ephemerisJpl.test.ts):
 * Sun / Moon / Venus with the time; the others by date (Swiss Ephemeris, 23 Dec 2026: Sun and Moon within
 * a minute, Venus, Mars and Mercury within 3 minutes; Guru and Shani move so slowly that a second of arc
 * is some minutes, so no clock time is shown for them).
 */
export const INGRESS_PRECISION: Record<GrahaField, 'time' | 'date'> = {
  sun: 'time',
  moon: 'time',
  venus: 'time',
  mercury: 'date',
  mars: 'date',
  rahu: 'date',
  ketu: 'date',
  jupiter: 'date',
  saturn: 'date',
};

export interface SignChange {
  /** The moment the graha crosses into `toRashi` (to the minute). */
  at: Date;
  fromRashi: number;
  toRashi: number;
}

/**
 * Next (direction 1) or previous (direction −1) moment the graha changes Rashi.
 * For direction −1, `fromRashi` is the Rashi it came from and `toRashi` the present one.
 */
export function findSignChange(field: GrahaField, from: Date, direction: 1 | -1 = 1): SignChange | null {
  const { step, horizon } = SIGN_SCAN[field];
  return scanSignChange((t) => longitudeAt(field, t), step, horizon, from, direction);
}

function scanSignChange(lonAt: (t: number) => number, step: number, horizon: number, from: Date, direction: 1 | -1): SignChange | null {
  const t0 = from.getTime();
  const r0 = rashiIndexOf(lonAt(t0));
  let inside = t0; // last sample still in r0
  for (let d = step; d <= horizon + 1e-9; d += step) {
    const t = t0 + direction * d * DAY_MS;
    if (rashiIndexOf(lonAt(t)) === r0) {
      inside = t;
      continue;
    }
    let lo = inside;
    let hi = t;
    // To 50 ms, so that two cards that start from different moments show the same minute
    while (Math.abs(hi - lo) > 50) {
      const mid = (lo + hi) / 2;
      if (rashiIndexOf(lonAt(mid)) === r0) lo = mid;
      else hi = mid;
    }
    const other = rashiIndexOf(lonAt(hi));
    // Forward: the moment it leaves r0. Backward: the moment it entered r0 (just after `hi`).
    return direction === 1
      ? { at: new Date(hi), fromRashi: r0, toRashi: other }
      : { at: new Date(lo), fromRashi: other, toRashi: r0 };
  }
  return null;
}

/** Sidereal longitude of Spashta (true) Rahu or Ketu. */
export function trueNodeLongitudeAt(node: 'rahu' | 'ketu', at: Date | number): number {
  const d = typeof at === 'number' ? new Date(at) : at;
  const { trueRahu } = calculateLunarNodesSidereal(d);
  return normalizeDegrees(node === 'rahu' ? trueRahu : trueRahu + 180);
}

/**
 * Rashi change of Spashta (true) Rahu / Ketu. The true node wobbles around the mean one
 * (up to ~1.7°, sometimes moving forward for a few days), so it is scanned every 6 hours.
 */
export function findTrueNodeSignChange(node: 'rahu' | 'ketu', from: Date, direction: 1 | -1 = 1): SignChange | null {
  return scanSignChange((t) => trueNodeLongitudeAt(node, t), 0.25, 680, from, direction);
}

export type StationGraha = 'mars' | 'mercury' | 'jupiter' | 'venus' | 'saturn';

const STATION_SCAN: Record<StationGraha, { step: number; horizon: number }> = {
  mercury: { step: 1, horizon: 130 },
  venus: { step: 2, horizon: 600 },
  mars: { step: 2, horizon: 820 },
  jupiter: { step: 3, horizon: 420 },
  saturn: { step: 3, horizon: 400 },
};

export const isStationGraha = (field: GrahaField): field is StationGraha => field in STATION_SCAN;

export interface Station {
  /** The moment the graha stands still and turns. */
  at: Date;
  becomes: 'retro' | 'direct';
}

/** Next time the graha turns Vakri (retrograde) or Margi (direct). Sun, Moon and the nodes never station. */
export function findNextStation(field: GrahaField, from: Date): Station | null {
  if (!isStationGraha(field)) return null;
  const { step, horizon } = STATION_SCAN[field];
  const t0 = from.getTime();
  const retro0 = dailyMotion(field, t0) < 0;
  let same = t0;
  for (let d = step; d <= horizon + 1e-9; d += step) {
    const t = t0 + d * DAY_MS;
    if (dailyMotion(field, t) < 0 === retro0) {
      same = t;
      continue;
    }
    let lo = same;
    let hi = t;
    while (hi - lo > MINUTE_MS) {
      const mid = (lo + hi) / 2;
      if (dailyMotion(field, mid) < 0 === retro0) lo = mid;
      else hi = mid;
    }
    return { at: new Date(hi), becomes: retro0 ? 'direct' : 'retro' };
  }
  return null;
}

// ── Classical dignity & combustion (Brihat Parashara Hora Shastra / Surya Siddhanta) ──

/** Uchcha (exaltation) Rashi index; Neecha is the opposite Rashi. Rahu/Ketu are left out (texts differ). */
export const UCHCHA_RASHI: Partial<Record<GrahaField, number>> = {
  sun: 0, // Mesha
  moon: 1, // Vrishabha
  mars: 9, // Makara
  mercury: 5, // Kanya
  jupiter: 3, // Karka
  venus: 11, // Meena
  saturn: 6, // Tula
};

/** Own Rashis (Svakshetra). */
export const OWN_RASHIS: Partial<Record<GrahaField, readonly number[]>> = {
  sun: [4],
  moon: [3],
  mars: [0, 7],
  mercury: [2, 5],
  jupiter: [8, 11],
  venus: [1, 6],
  saturn: [9, 10],
};

export type Dignity = 'uchcha' | 'neecha' | 'own' | null;

export function dignityOf(field: GrahaField, rashiIdx: number): Dignity {
  const u = UCHCHA_RASHI[field];
  if (u === undefined) return null;
  if (rashiIdx === u) return 'uchcha';
  if (rashiIdx === (u + 6) % 12) return 'neecha';
  if (OWN_RASHIS[field]?.includes(rashiIdx)) return 'own';
  return null;
}

/** Asta (combustion) orb in degrees from the Sun; Budha and Shukra have smaller orbs while Vakri. */
export function astaOrb(field: GrahaField, retro: boolean): number | null {
  switch (field) {
    case 'moon':
      return 12;
    case 'mars':
      return 17;
    case 'mercury':
      return retro ? 12 : 14;
    case 'jupiter':
      return 11;
    case 'venus':
      return retro ? 8 : 10;
    case 'saturn':
      return 15;
    default:
      return null;
  }
}

// ── Transit from the Moon sign (Phaladeepika ch. 26) ──

/** Houses from the natal Moon sign where each graha's transit is classically favourable. */
export const GOCHARA_FAVOURABLE_FROM_MOON: Record<GrahaField, readonly number[]> = {
  sun: [3, 6, 10, 11],
  moon: [1, 3, 6, 7, 10, 11],
  mars: [3, 6, 11],
  mercury: [2, 4, 6, 8, 10, 11],
  jupiter: [2, 5, 7, 9, 11],
  venus: [1, 2, 3, 4, 5, 8, 9, 11, 12],
  saturn: [3, 6, 11],
  rahu: [3, 6, 11],
  ketu: [3, 6, 11],
};

export const houseFromRashi = (transitRashi: number, moonRashi: number): number => ((transitRashi - moonRashi + 12) % 12) + 1;

/** Shani's Sade Sati phase (12th, 1st, 2nd from the Moon sign) or Dhaiya (4th = Kantaka, 8th = Ashtama). */
export type ShaniPhase = 'sade_sati_1' | 'sade_sati_2' | 'sade_sati_3' | 'kantaka' | 'ashtama' | null;

export function shaniPhase(saturnRashi: number, moonRashi: number): ShaniPhase {
  const h = houseFromRashi(saturnRashi, moonRashi);
  if (h === 12) return 'sade_sati_1';
  if (h === 1) return 'sade_sati_2';
  if (h === 2) return 'sade_sati_3';
  if (h === 4) return 'kantaka';
  if (h === 8) return 'ashtama';
  return null;
}

// ── One graha, one moment ──

export interface GrahaState {
  field: GrahaField;
  lon: number;
  rashi: number;
  degInRashi: number;
  nakshatra: number;
  pada: number;
  /** Degrees per day; negative while Vakri. */
  speed: number;
  retro: boolean;
  dignity: Dignity;
  /** Distance from the Sun in degrees (null for the Sun). */
  sunGap: number | null;
  asta: boolean;
}

export function grahaStatesAt(at: Date): GrahaState[] {
  const t = at.getTime();
  const now = calculateSiderealLongitudes(at);
  const before = calculateSiderealLongitudes(new Date(t - DAY_MS / 2));
  const after = calculateSiderealLongitudes(new Date(t + DAY_MS / 2));
  const sun = normalizeDegrees(now.sun);
  return GRAHA_FIELDS.map((field) => {
    const lon = normalizeDegrees(now[field]);
    const speed = signedArc(before[field], after[field]);
    // Mean nodes always move backwards.
    const retro = field === 'rahu' || field === 'ketu' ? true : speed < 0;
    const rashi = rashiIndexOf(lon);
    const nakExact = lon / (360 / 27);
    const nakshatra = Math.floor(nakExact) % 27;
    const pada = Math.min(4, Math.floor((nakExact - Math.floor(nakExact)) * 4) + 1);
    const sunGap = field === 'sun' || field === 'rahu' || field === 'ketu' ? null : Math.abs(signedArc(sun, lon));
    const orb = astaOrb(field, retro);
    return {
      field,
      lon,
      rashi,
      degInRashi: lon % 30,
      nakshatra,
      pada,
      speed,
      retro,
      dignity: dignityOf(field, rashi),
      sunGap,
      asta: orb !== null && sunGap !== null && sunGap <= orb,
    };
  });
}

/** Grahas that share a Rashi (Yuti), largest group first. */
export function findYutis(states: readonly GrahaState[]): { rashi: number; fields: GrahaField[] }[] {
  const byRashi = new Map<number, GrahaField[]>();
  for (const s of states) byRashi.set(s.rashi, [...(byRashi.get(s.rashi) || []), s.field]);
  return Array.from(byRashi.entries())
    .filter(([, f]) => f.length > 1)
    .map(([rashi, fields]) => ({ rashi, fields }))
    .sort((a, b) => b.fields.length - a.fields.length || a.rashi - b.rashi);
}

export interface UpcomingIngress extends SignChange {
  field: GrahaField;
}

/** Next Rashi change of every graha, soonest first. */
export function upcomingIngresses(from: Date): UpcomingIngress[] {
  const out: UpcomingIngress[] = [];
  for (const field of GRAHA_FIELDS) {
    const next = findSignChange(field, from, 1);
    if (next) out.push({ ...next, field });
  }
  return out.sort((a, b) => a.at.getTime() - b.at.getTime());
}

/**
 * Points along a graha's path for the coming days (for the 3D trail).
 * Longitude is real; the radius grows slowly with time so a Vakri loop shows as a visible kink.
 */
export function pathAhead(field: GrahaField, from: Date, days: number, samples = 96): { lon: number; frac: number }[] {
  const t0 = from.getTime();
  const pts: { lon: number; frac: number }[] = [];
  for (let i = 0; i <= samples; i++) {
    const frac = i / samples;
    pts.push({ lon: longitudeAt(field, t0 + frac * days * DAY_MS), frac });
  }
  return pts;
}

/** Days shown in the 3D path for each graha (about one visible stretch of its motion). */
export const PATH_DAYS: Record<GrahaField, number> = {
  sun: 30,
  moon: 27,
  mars: 120,
  mercury: 90,
  jupiter: 240,
  venus: 120,
  saturn: 300,
  rahu: 300,
  ketu: 300,
};
