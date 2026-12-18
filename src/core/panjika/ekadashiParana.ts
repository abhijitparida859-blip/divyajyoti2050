// ============================================================================
//  EKADASHI PARANA — when the Ekadashi fast is broken (the day after the fast)
//  Rules as published by Drik Panchang (ekadashi pages) and Prokerala:
//  • after sunrise of the next day, and while Dwadashi lasts (unless Dwadashi ended before sunrise);
//  • never in Hari Vasara, the first quarter of Dwadashi;
//  • best in Pratahkal, the first fifth of the day (sunrise → sunset split in 5);
//  • if Pratahkal is not free of Hari Vasara, after Madhyahna, i.e. in the fourth fifth (Aparahna).
//  Checked: Rama Ekadashi 2026, New Delhi, 6 Nov 06:37–08:48 (Drik); Yogini Ekadashi 2026,
//  Ujjain, 11 Jul 13:52–16:32 with Hari Vasara to 10:33 (Prokerala). See src/tests/ekadashiParana.test.ts.
// ============================================================================
import { IST_OFFSET_MINUTES, addCivilDays, civilDate, formatIstClock, istInstantFromTotalMinutes, type CivilDateParts } from '../astronomy/istTime';
import { calculateSunTimes } from '../astronomy/solar_lunar';
import { tithiNumberAt } from './monthlyVrats';

export interface EkadashiParana {
  /** The civil day of the Parana (the day after the fast). */
  date: CivilDateParts;
  /** IST minutes of that day (can pass 1440 only for dwadashiEnd). */
  from: number;
  to: number;
  /** pratah: the morning window; aparahna: after midday (Hari Vasara lasts past the morning);
   *  dwadashi: only up to the end of Dwadashi; afterSunrise: Dwadashi was over before sunrise. */
  kind: 'pratah' | 'aparahna' | 'dwadashi' | 'afterSunrise';
  /** End of Hari Vasara, when it is after sunrise of the Parana day. */
  hariVasaraEnd?: number;
  /** End of Dwadashi when it falls on the Parana day after sunrise. */
  dwadashiEnd?: number;
}

const clockMin = (s: string): number => {
  const m = /(\d{1,2}):(\d{2})\s*(AM|PM)/i.exec(s);
  if (!m) return 0;
  return (parseInt(m[1], 10) % 12) * 60 + parseInt(m[2], 10) + (m[3].toUpperCase() === 'PM' ? 720 : 0);
};

/** First minute (IST minutes of `day`) in [lo, hi] where `test` turns true; `test(lo)` must be false. */
function firstTrue(day: CivilDateParts, lo: number, hi: number, test: (t: number) => boolean): number {
  while (hi - lo > 0.5) {
    const mid = (lo + hi) / 2;
    if (test(mid)) hi = mid;
    else lo = mid;
  }
  return hi;
}

/** Start and end of the Dwadashi (12 or 27) that follows the Ekadashi of `fastDay`, in minutes of the Parana day. */
function dwadashiSpan(paranaDay: CivilDateParts, dwadashi: number): { start: number; end: number } | null {
  const at = (t: number) => tithiNumberAt(istInstantFromTotalMinutes(paranaDay, t));
  // Dwadashi starts at most ~1.5 days before the Parana sunrise and ends at most ~1.5 days after.
  const STEP = 30;
  let t = -1440 - 720;
  while (t < 1440 * 2 && at(t) !== dwadashi) t += STEP;
  if (at(t) !== dwadashi) return null;
  const start = firstTrue(paranaDay, t - STEP, t, (x) => at(x) === dwadashi);
  let u = t;
  while (u < 1440 * 3 && at(u) === dwadashi) u += STEP;
  const end = firstTrue(paranaDay, u - STEP, u, (x) => at(x) !== dwadashi);
  return { start, end };
}

/**
 * Parana of the Ekadashi fast kept on `fastDay` (the day the calendar engine marks as Ekadashi),
 * at the given place. `ekadashiTithi` is 11 (Shukla) or 26 (Krishna).
 */
export function ekadashiParana(fastDay: CivilDateParts, ekadashiTithi: 11 | 26, lat: number, lon: number): EkadashiParana | null {
  const date = addCivilDays(fastDay, 1);
  const sun = calculateSunTimes(civilDate(date.year, date.month, date.day), lat, lon, IST_OFFSET_MINUTES);
  const rise = clockMin(sun.sunrise);
  const set = clockMin(sun.sunset);
  if (!(set > rise)) return null;
  const fifth = (set - rise) / 5;
  const pratahEnd = rise + fifth;
  const madhyahnaEnd = rise + 3 * fifth;
  const aparahnaEnd = rise + 4 * fifth;
  const span = dwadashiSpan(date, ekadashiTithi + 1);
  if (!span) return null;
  const round = (x: number) => Math.round(x);
  const hv = span.start + (span.end - span.start) / 4;
  const dwEnd = span.end;
  const extra = {
    hariVasaraEnd: hv > rise ? round(hv) : undefined,
    dwadashiEnd: dwEnd > rise && dwEnd < 1440 ? round(dwEnd) : undefined,
  };
  if (dwEnd <= rise) {
    return { date, from: rise, to: round(pratahEnd), kind: 'afterSunrise', ...extra };
  }
  const morningFrom = Math.max(rise, hv);
  if (morningFrom < pratahEnd && morningFrom < dwEnd) {
    const to = Math.min(pratahEnd, dwEnd);
    return { date, from: round(morningFrom), to: round(to), kind: to < pratahEnd ? 'dwadashi' : 'pratah', ...extra };
  }
  const afterFrom = Math.max(madhyahnaEnd, hv);
  if (afterFrom < aparahnaEnd && afterFrom < dwEnd) {
    return { date, from: round(afterFrom), to: round(Math.min(aparahnaEnd, dwEnd)), kind: 'aparahna', ...extra };
  }
  // Dwadashi ends before Madhyahna is over: break the fast as soon as Hari Vasara ends.
  if (hv < dwEnd) return { date, from: round(Math.max(rise, hv)), to: round(dwEnd), kind: 'dwadashi', ...extra };
  return null;
}

/** Parana of a day the calendar engine marks as Ekadashi (null on any other day). */
export function paranaOfDay(
  day: { isEkadashi?: boolean; gregorianYear: number; gregorianMonth: number; dayOfMonth: number; panjika: { tithi: { number: number } } },
  lat: number,
  lon: number,
): EkadashiParana | null {
  if (!day.isEkadashi) return null;
  const tithi: 11 | 26 = day.panjika.tithi.number <= 15 ? 11 : 26;
  return ekadashiParana({ year: day.gregorianYear, month: day.gregorianMonth, day: day.dayOfMonth }, tithi, lat, lon);
}

/** "06:37 AM" style clock of `min` IST minutes of `date`. */
export function paranaClock(date: CivilDateParts, min: number): string {
  return formatIstClock(istInstantFromTotalMinutes(date, min));
}
