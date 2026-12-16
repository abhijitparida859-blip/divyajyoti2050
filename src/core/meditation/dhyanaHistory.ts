// Meditation history from the real seconds that the Meditation page keeps per day
// ('dj_sadhana_v1' → days: { 'YYYY-MM-DD': seconds }). Nothing is made up: a day with no entry
// counts as 0 and every total is a plain sum of finished sessions on this phone. The day and month
// sums reuse the japa history maths, which only add numbers per date key.
import { buildJapaHistory, buildJapaMonths, longestJapaStreak } from '../japa/japaHistory';
import type { JapaHistoryMonth, JapaHistorySummary } from '../japa/japaHistory';

export type DhyanaHistorySummary = JapaHistorySummary;
export type DhyanaHistoryMonth = JapaHistoryMonth;

/** Keeps only real day keys with a positive, finite number of seconds. */
export function cleanDhyanaDays(days: Record<string, number> | undefined | null): Record<string, number> {
  const out: Record<string, number> = {};
  if (!days) return out;
  for (const [k, v] of Object.entries(days)) {
    if (/^\d{4}-\d{2}-\d{2}$/.test(k) && typeof v === 'number' && Number.isFinite(v) && v > 0) out[k] = Math.floor(v);
  }
  return out;
}

/** The last `n` days (seconds per day), oldest first, ending with `ref`. */
export function buildDhyanaHistory(days: Record<string, number>, n = 30, ref = new Date()): DhyanaHistorySummary {
  return buildJapaHistory(cleanDhyanaDays(days), n, ref);
}

/** The last `n` months (seconds per month), oldest first, ending with the month of `ref`. */
export function buildDhyanaMonths(days: Record<string, number>, n = 12, ref = new Date()): DhyanaHistoryMonth[] {
  return buildJapaMonths(cleanDhyanaDays(days), n, ref);
}

/** Longest run of days in a row with any meditation. */
export function longestDhyanaStreak(days: Record<string, number>): number {
  return longestJapaStreak(cleanDhyanaDays(days));
}

/** Seconds → whole minutes for display; a short session under a minute shows as 1, never as 0. */
export function dhyanaMinutes(sec: number): number {
  if (!Number.isFinite(sec) || sec <= 0) return 0;
  return Math.max(1, Math.round(sec / 60));
}
