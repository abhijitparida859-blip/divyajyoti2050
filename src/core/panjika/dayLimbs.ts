// Vaara and Chandra Rashi as running spans, like the other limbs (start, end, progress, what next).
//  • Vaara: a Vedic weekday runs from one local sunrise to the next (NOAA sunrise, same as the page).
//  • Chandra Rashi: the Moon's sidereal sign (Lahiri), with the exact moments it entered and leaves it,
//    found by the same ephemeris search as the 3D observatory (findSignChange, to the minute).
// Nothing here is a table or a guess: every instant comes from the astronomy code.
import { calculateSunTimes } from '../astronomy/solar_lunar';
import { findSignChange, longitudeAt, rashiIndexOf } from '../astronomy/grahaGochar';
import { WEEKDAYS } from './panjika_engine';

const IST_MIN = 330;
const DAY_MS = 86400000;

export const RASHI_KEYS = [
  'Mesha', 'Vrishabha', 'Mithuna', 'Karka', 'Simha', 'Kanya',
  'Tula', 'Vrishchika', 'Dhanu', 'Makara', 'Kumbha', 'Meena',
] as const;

export interface LimbSpan {
  /** Key of the limb now (WEEKDAYS / RASHI_KEYS entry). */
  key: string;
  nextKey: string;
  startAt: number;
  endAt: number;
  /** 0–100 of the span gone at `at`. */
  percentage: number;
}

const pct = (at: number, a: number, b: number) => (b > a ? Math.max(0, Math.min(100, ((at - a) / (b - a)) * 100)) : 0);

/**
 * Whether the Tithi running now lies in the lunar month before (-1) or after (1) the month of the
 * day's sunrise. On the night of Purnima (Purnimanta) or Amavasya (Amanta) the new month has
 * already begun, and "Margasira, Krishna Paksha" would name the month that is over.
 */
export function lunarMonthShift(sunriseTithi: number, liveTithi: number, amanta: boolean): -1 | 0 | 1 {
  const place = (n: number) => (amanta ? n : ((n + 14) % 30) + 1);
  const step = place(liveTithi) - place(sunriseTithi);
  return step < -15 ? 1 : step > 15 ? -1 : 0;
}

/** Sunrise instant (epoch ms) of an IST civil date given as Y, M (0-based), D. */
export function sunriseInstant(y: number, m: number, d: number, lat: number, lon: number): number {
  const st = calculateSunTimes(new Date(y, m, d), lat, lon, IST_MIN);
  return Date.UTC(y, m, d) + (st.sunriseMinutes - IST_MIN) * 60000;
}

const civilOf = (ms: number) => {
  const t = new Date(ms + IST_MIN * 60000);
  return { y: t.getUTCFullYear(), m: t.getUTCMonth(), d: t.getUTCDate() };
};

/** The Vaara running at `at` (before sunrise it is still the previous day's Vaara). */
export function vaaraSpanAt(at: number, lat: number, lon: number): LimbSpan {
  const c = civilOf(at);
  let start = sunriseInstant(c.y, c.m, c.d, lat, lon);
  if (at < start) {
    const p = civilOf(Date.UTC(c.y, c.m, c.d) - DAY_MS);
    start = sunriseInstant(p.y, p.m, p.d, lat, lon);
  }
  const sc = civilOf(start + 6 * 3600000);
  const n = civilOf(Date.UTC(sc.y, sc.m, sc.d) + DAY_MS);
  const end = sunriseInstant(n.y, n.m, n.d, lat, lon);
  const wd = new Date(Date.UTC(sc.y, sc.m, sc.d)).getUTCDay();
  return { key: WEEKDAYS[wd], nextKey: WEEKDAYS[(wd + 1) % 7], startAt: start, endAt: end, percentage: pct(at, start, end) };
}

/** The Moon's sidereal Rashi at `at`, with when it entered and when it leaves. */
export function moonRashiSpanAt(at: number): LimbSpan | null {
  const date = new Date(at);
  const r = rashiIndexOf(longitudeAt('moon', date));
  const prev = findSignChange('moon', date, -1);
  const next = findSignChange('moon', date, 1);
  if (!prev || !next) return null;
  const startAt = prev.at.getTime();
  const endAt = next.at.getTime();
  return { key: RASHI_KEYS[r], nextKey: RASHI_KEYS[next.toRashi], startAt, endAt, percentage: pct(at, startAt, endAt) };
}
