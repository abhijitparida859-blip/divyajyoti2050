// ============================================================================
//  TIBETAN CALENDAR (Phugpa) — the days of the Buddhist festivals of Sikkim, Ladakh and Arunachal
//  Losar, Saga Dawa, Drukpa Tshezi, Pang Lhabsol, Lhabab Duchen and Losoong are counted in this calendar. Its leap
//  months fall in other years than the Hindu Adhika Masa, so they must never be tied to a Hindu month: in 2026
//  that put six of them a month late.
//  Formulas: Svante Janson, "Tibetan calendar mathematics" (arXiv:1401.6285), Phugpa tradition, epoch 1987.
//  Checked: 25 dates of the holiday lists of the Government of Sikkim for 2021, 2024, 2026 (Notification
//  89/Home/2025) and 2027 and of Ladakh 2026 / 2027, every one the same day (`tibetanCalendar.test.ts`).
//  In a leap month and on a repeated day the first of the two is kept, as those lists do (Drukpa Tshezi 9 July 2024).
// ============================================================================
import type { CivilDateParts } from '../astronomy/istTime';

const MONTH = 167025 / 5656; // mean lunar month in days
const EPOCH = 2446914 + 135 / 707; // Julian day of the start of month 3, 1987
const SUN_PER_MONTH = 65 / 804;
const MOON_ANOMALY_PER_MONTH = 253 / 3528;
const MOON_ANOMALY_EPOCH = 38 / 49;
const MOON_TABLE = [0, 5, 10, 15, 19, 22, 24, 25];
const SUN_TABLE = [0, 6, 10, 11];

/** The traditional correction tables: `half` steps up and down, then the same with a minus. */
function fromTable(x: number, table: readonly number[], half: number): number {
  let t = ((x % (2 * half)) + 2 * half) % (2 * half);
  let sign = 1;
  if (t >= half) {
    t -= half;
    sign = -1;
  }
  const at = (i: number) => (i < table.length ? table[i] : table[half - i]);
  const i = Math.floor(t);
  return sign * (at(i) + (t - i) * (at(Math.min(i + 1, half)) - at(i)));
}

/** Julian day number on which lunar day `day` of the month with true count `n` ends. */
function endOfLunarDay(n: number, day: number): number {
  const mean = n * MONTH + (day * MONTH) / 30 + EPOCH;
  const sun = n * SUN_PER_MONTH + (day * SUN_PER_MONTH) / 30;
  const anomaly = n * MOON_ANOMALY_PER_MONTH + day / 28 + MOON_ANOMALY_EPOCH;
  // (the tiny addition keeps an exact whole number from falling to the day before through rounding)
  return Math.floor(mean + fromTable(28 * anomaly, MOON_TABLE, 14) / 60 - fromTable(12 * (sun - 0.25), SUN_TABLE, 6) / 60 + 1e-9);
}

/** Civil day of day `day` of month `month` (1-12) in the Tibetan year that begins in the western year `year`. */
export function tibetanDate(year: number, month: number, day: number): CivilDateParts {
  const count = 12 * (year - 1987) + (month - 3);
  const leapIndex = ((2 * count) % 65 + 65) % 65;
  let n = Math.floor((67 * count + 17) / 65);
  if (leapIndex === 48 || leapIndex === 49) n -= 1; // a leap month stands before the month it repeats
  const before = day > 1 ? endOfLunarDay(n, day - 1) : endOfLunarDay(n - 1, 30);
  const jd = Math.min(before + 1, endOfLunarDay(n, day));
  const d = new Date((jd - 2440588) * 86400000);
  return { year: d.getUTCFullYear(), month: d.getUTCMonth(), day: d.getUTCDate() };
}

/** Is this civil day the given day of the Tibetan calendar? */
export function isTibetanDay(parts: CivilDateParts, month: number, day: number): boolean {
  // The 11th month can begin in January of the next western year (Losoong on 3 January 2022).
  return [parts.year, parts.year - 1].some((y) => {
    const t = tibetanDate(y, month, day);
    return t.year === parts.year && t.month === parts.month && t.day === parts.day;
  });
}
