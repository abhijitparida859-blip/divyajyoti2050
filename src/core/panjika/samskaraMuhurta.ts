// ============================================================================
//  GOOD DAYS FOR WEDDINGS, HOUSEWARMING AND OTHER WORK
//  A day counts when a favourable nakshatra, tithi and yoga stand together for long enough, without
//  Bhadra (not only at the moment of sunrise), in the right season; weddings, housewarming and
//  Upanayana also need Guru and Shukra to be visible. The wedding and housewarming rules are those of
//  the common almanacs, checked against the 2026 lists published by Drik Panchang
//  (src/tests/samskaraMuhurta.test.ts).
// ============================================================================
import { calculatePlanetaryPositions, normalizeDegrees } from '../astronomy/ephemeris';

export type SamskaraKind = 'vivaha' | 'gruhapravesha' | 'bratopanayana' | 'vahana' | 'vyavasaya' | 'namakarana' | 'bhoomipuja';

export interface SamskaraWindow {
  /** Longest favourable stretch, epoch ms. */
  from: number;
  to: number;
  /** Nakshatra (0 = Ashwini) and tithi (1–30) in the middle of it. */
  nakshatra: number;
  tithi: number;
}

const DAY_MS = 86400000;
const NAK = 360 / 27;
const apart = (a: number, b: number) => {
  const d = normalizeDegrees(a - b);
  return d > 180 ? 360 - d : d;
};

/** Guru and Shukra are visible: not lost in the Sun's light now, nor (Shukra) in the last three days, nor (Guru) in the next three. */
export function areGuruShukraVisible(ms: number): boolean {
  const ok = (t: number, guru: boolean) => {
    const p = calculatePlanetaryPositions(new Date(t));
    // Shukra is seen again about 6° from the Sun on the far side and 8° on the near (retrograde) side.
    const limit = p.isRetrograde?.venus ? 8 : 6.3;
    return apart(p.venus, p.sun) >= limit && (!guru || apart(p.jupiter, p.sun) >= 11);
  };
  return ok(ms, true) && ok(ms - 3 * DAY_MS, false) && ok(ms + 3 * DAY_MS, true);
}

// 0 = Vishkambha … 26 = Vaidhriti: Shula, Ganda, Vajra, Vyatipata, Parigha, Vaidhriti
const BAD_YOGAS = new Set([8, 9, 14, 16, 18, 26]);

interface Rule {
  /** 0 = Ashwini … 26 = Revati */
  nakshatras: ReadonlySet<number>;
  tithi: (t: number) => boolean;
  /** 0 = Sunday */
  weekdays: ReadonlySet<number>;
  guruShukra: boolean;
  /** Shortest useful window, hours. */
  minHours: number;
  /** Only between sunrise and sunset. */
  dayOnly: boolean;
  season: (day: SamskaraDay, sunSign: number, sunSignNext: number) => boolean;
}
const set = (...n: number[]) => new Set(n);
const EVERY_DAY = set(0, 1, 2, 3, 4, 5, 6);
const notAdhika = (d: SamskaraDay) => !d.isAdhikaMasa;

const RULES: Record<SamskaraKind, Rule> = {
  vivaha: {
    nakshatras: set(3, 4, 9, 11, 12, 14, 16, 18, 20, 25, 26),
    // Not on Krishna Chaturdashi and Amavasya.
    tithi: (t) => t !== 29 && t !== 30,
    weekdays: EVERY_DAY,
    guruShukra: true,
    minHours: 1.75,
    dayOnly: false,
    // The Sun in Mesha, Vrishabha, Mithuna, Vrischika, Makara or Kumbha from midnight to midnight (not the day of a Sankranti).
    season: (d, a, b) => notAdhika(d) && !d.isChaturmas && a === b && [0, 1, 2, 7, 9, 10].includes(a),
  },
  gruhapravesha: {
    nakshatras: set(3, 4, 11, 13, 16, 20, 25, 26),
    tithi: (t) => [2, 3, 5, 7, 10, 11, 13, 17, 18, 20, 22, 25, 26].includes(t),
    weekdays: set(1, 3, 4, 5, 6),
    guruShukra: true,
    minHours: 0.75,
    dayOnly: false,
    // Vaishakha, Jyeshtha, Kartika, Margashirsha, Magha, Phalguna
    season: (d) => notAdhika(d) && [0, 1, 6, 7, 9, 10].includes(d.amantaMonth),
  },
  bratopanayana: {
    nakshatras: set(0, 3, 4, 6, 7, 12, 13, 14, 16, 21, 22, 23),
    tithi: (t) => [2, 3, 5, 7, 10, 11].includes(t),
    weekdays: set(0, 1, 3, 4, 5),
    guruShukra: true,
    minHours: 1.75,
    dayOnly: true,
    // Uttarayana, up to the Sun in Vrishabha
    season: (d, a) => notAdhika(d) && [9, 10, 11, 0, 1].includes(a),
  },
  vahana: {
    nakshatras: set(0, 3, 6, 7, 12, 14, 21, 23),
    tithi: (t) => ![4, 9, 14, 19, 24, 29, 30].includes(t),
    weekdays: set(0, 1, 3, 4, 5),
    guruShukra: false,
    minHours: 1.75,
    dayOnly: true,
    season: () => true,
  },
  vyavasaya: {
    nakshatras: set(7, 11, 12, 13, 16, 26),
    tithi: (t) => [2, 3, 5, 7, 10, 11].includes(t),
    weekdays: set(1, 3, 4, 5),
    guruShukra: false,
    minHours: 1.75,
    dayOnly: true,
    season: () => true,
  },
  namakarana: {
    nakshatras: set(0, 3, 4, 6, 7, 12, 16, 21, 26),
    tithi: (t) => [2, 3, 5, 7, 10, 12].includes(t),
    weekdays: set(1, 3, 4, 5),
    guruShukra: false,
    minHours: 1.75,
    dayOnly: true,
    season: () => true,
  },
  bhoomipuja: {
    nakshatras: set(3, 4, 11, 12, 13, 16, 20, 25),
    tithi: (t) => [2, 3, 5, 7, 10, 13].includes(t),
    weekdays: set(1, 3, 4, 5),
    guruShukra: false,
    minHours: 1.75,
    dayOnly: true,
    // Not with the Sun in Vrishabha, Mithuna or Mina
    season: (d, a) => notAdhika(d) && ![1, 2, 11].includes(a),
  },
};

export interface SamskaraDay {
  /** Epoch ms of sunrise and of the next sunrise. */
  sunrise: number;
  sunset: number;
  nextSunrise: number;
  weekday: number;
  isAdhikaMasa: boolean;
  /** Chaturmas: from Ashadha Shukla Ekadashi to Kartika Shukla Ekadashi. */
  isChaturmas: boolean;
  /** Month from Amavasya to Amavasya, 0 = Vaishakha … 11 = Chaitra. */
  amantaMonth: number;
}

/** Chaturmas from the month and the tithi at sunrise: Ashadha Shukla Ekadashi … Kartika Shukla Dashami. */
export const isChaturmasDay = (amantaMonth: number, tithiAtSunrise: number): boolean =>
  (amantaMonth === 2 && tithiAtSunrise >= 11) || (amantaMonth > 2 && amantaMonth < 6) || (amantaMonth === 6 && tithiAtSunrise < 11);

/** Month (Amavasya to Amavasya, 0 = Vaishakha), Adhika Masa and tithi at a moment. */
export function lunarMonthAt(ms: number): { amantaMonth: number; isAdhikaMasa: boolean; tithi: number } {
  const elongation = (t: number) => {
    const p = calculatePlanetaryPositions(new Date(t));
    return { e: normalizeDegrees(p.moon - p.sun), sun: p.sun };
  };
  const now = elongation(ms);
  const amavasya = (guess: number) => {
    let t = guess;
    for (let i = 0; i < 6; i++) {
      const { e } = elongation(t);
      t -= ((e > 180 ? e - 360 : e) / 12.19) * DAY_MS;
    }
    return Math.floor(elongation(t).sun / 30) % 12;
  };
  const before = amavasya(ms - (now.e / 12.19) * DAY_MS);
  const after = amavasya(ms + ((360 - now.e) / 12.19) * DAY_MS);
  return { amantaMonth: before, isAdhikaMasa: before === after, tithi: Math.floor(now.e / 12) + 1 };
}

/** The good windows of one day; null for a kind of work that has none. */
export function samskaraWindows(day: SamskaraDay): Record<SamskaraKind, SamskaraWindow | null> {
  const a = calculatePlanetaryPositions(new Date(day.sunrise));
  const c = calculatePlanetaryPositions(new Date(day.nextSunrise));
  // Sign of the Sun from midnight to midnight (a Sankranti up to about 2 am still belongs to the day before)
  const signBefore = Math.floor(normalizeDegrees(a.sun - 0.25) / 30);
  const signAfter = Math.floor(normalizeDegrees(a.sun + 0.85) / 30);
  const visible = areGuruShukraVisible(day.sunrise);

  // Sun and Moon at sunrise, midway and next sunrise; a parabola through them is good to a few arc seconds.
  const span = day.nextSunrise - day.sunrise;
  const b = calculatePlanetaryPositions(new Date(day.sunrise + span / 2));
  const path = (x: number, y: number, z: number) => {
    const p = normalizeDegrees(y - x);
    const q = normalizeDegrees(z - x);
    return (f: number) => x + (4 * p - q) * f + (2 * q - 4 * p) * f * f;
  };
  const moonAt = path(a.moon, b.moon, c.moon);
  const sunAt = path(a.sun, b.sun, c.sun);
  const stateAt = (f: number) => {
    const moon = moonAt(f);
    const sun = sunAt(f);
    const elong = normalizeDegrees(moon - sun);
    const karana = Math.floor(elong / 6);
    return {
      nakshatra: Math.floor(normalizeDegrees(moon) / NAK) % 27,
      tithi: Math.floor(elong / 12) + 1,
      yoga: Math.floor(normalizeDegrees(moon + sun) / NAK) % 27,
      bhadra: karana >= 1 && karana <= 56 && (karana - 1) % 7 === 6,
    };
  };
  const good = (rule: Rule, f: number) => {
    const s = stateAt(f);
    return !s.bhadra && !BAD_YOGAS.has(s.yoga) && rule.nakshatras.has(s.nakshatra) && rule.tithi(s.tithi);
  };
  const steps = Math.round(span / 120000);
  const daySteps = Math.round((day.sunset - day.sunrise) / 120000);
  const find = (rule: Rule): SamskaraWindow | null => {
    if (!rule.weekdays.has(day.weekday) || (rule.guruShukra && !visible)) return null;
    if (!rule.season(day, signBefore, signAfter)) return null;
    // The month changes during the day: the new one has not been checked.
    if (rule === RULES.gruhapravesha && stateAt(0).tithi === 30) return null;
    const end = rule.dayOnly ? daySteps : steps;
    let best: [number, number] | null = null;
    let start = -1;
    for (let i = 0; i <= end; i++) {
      const ok = i < end && good(rule, (i + 0.5) / steps);
      if (ok && start < 0) start = i;
      if (!ok && start >= 0) {
        if (!best || i - start > best[1] - best[0]) best = [start, i];
        start = -1;
      }
    }
    if (!best) return null;
    const from = day.sunrise + (best[0] / steps) * span;
    const to = day.sunrise + (best[1] / steps) * span;
    if (to - from < rule.minHours * 3600000) return null;
    const mid = stateAt((best[0] + best[1]) / 2 / steps);
    return { from, to, nakshatra: mid.nakshatra, tithi: mid.tithi };
  };
  return Object.fromEntries((Object.keys(RULES) as SamskaraKind[]).map((k) => [k, find(RULES[k])])) as Record<SamskaraKind, SamskaraWindow | null>;
}
