// Japa history from the real day-by-day counts that the Mala keeps (anushthanaEngine
// `loadJapaDailyHistory`: { 'YYYY-MM-DD': chants }). Nothing here is made up: a day with no
// entry counts as 0, and every total is a plain sum of what was tapped on the phone.
import { formatLocalDateKey } from './anushthanaEngine';

export interface JapaHistoryDay {
  key: string;
  date: Date;
  count: number;
}

export interface JapaHistoryMonth {
  /** 'YYYY-MM' */
  key: string;
  year: number;
  /** 0–11 */
  month: number;
  count: number;
  activeDays: number;
}

export interface JapaHistorySummary {
  days: JapaHistoryDay[];
  total: number;
  activeDays: number;
  /** Mean over the days with any japa (0 when none). */
  averageActive: number;
  best: JapaHistoryDay | null;
  /** The last 7 days (ending today) against the 7 days before them. */
  thisWeek: number;
  lastWeek: number;
}

const dayAt = (ref: Date, back: number) => new Date(ref.getFullYear(), ref.getMonth(), ref.getDate() - back);

/** The last `n` days, oldest first, ending with `ref` (today). */
export function buildJapaHistory(history: Record<string, number>, n = 30, ref = new Date()): JapaHistorySummary {
  const count = (d: Date) => {
    const v = history[formatLocalDateKey(d)];
    return typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0;
  };
  const days: JapaHistoryDay[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = dayAt(ref, i);
    days.push({ key: formatLocalDateKey(d), date: d, count: count(d) });
  }
  const total = days.reduce((s, d) => s + d.count, 0);
  const active = days.filter(d => d.count > 0);
  let best: JapaHistoryDay | null = null;
  for (const d of active) if (!best || d.count > best.count) best = d;
  let thisWeek = 0;
  let lastWeek = 0;
  for (let i = 0; i < 14; i++) {
    const c = count(dayAt(ref, i));
    if (i < 7) thisWeek += c;
    else lastWeek += c;
  }
  return {
    days,
    total,
    activeDays: active.length,
    averageActive: active.length ? Math.round(total / active.length) : 0,
    best,
    thisWeek,
    lastWeek,
  };
}

/** The last `n` calendar months, oldest first, ending with the month of `ref`. */
export function buildJapaMonths(history: Record<string, number>, n = 12, ref = new Date()): JapaHistoryMonth[] {
  const out: JapaHistoryMonth[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(ref.getFullYear(), ref.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    out.push({ key, year: d.getFullYear(), month: d.getMonth(), count: 0, activeDays: 0 });
  }
  const byKey = new Map(out.map(m => [m.key, m]));
  for (const [k, v] of Object.entries(history)) {
    const m = byKey.get(k.slice(0, 7));
    if (!m || typeof v !== 'number' || !Number.isFinite(v) || v <= 0) continue;
    m.count += Math.floor(v);
    m.activeDays += 1;
  }
  return out;
}

/** Longest run of days in a row with any japa, over the whole history. */
export function longestJapaStreak(history: Record<string, number>): number {
  const keys = Object.keys(history)
    .filter(k => /^\d{4}-\d{2}-\d{2}$/.test(k) && (history[k] || 0) > 0)
    .sort();
  let best = 0;
  let run = 0;
  let prev: Date | null = null;
  for (const k of keys) {
    const [y, m, d] = k.split('-').map(Number);
    const cur = new Date(y, m - 1, d);
    if (prev && Math.round((cur.getTime() - prev.getTime()) / 86400000) === 1) run += 1;
    else run = 1;
    if (run > best) best = run;
    prev = cur;
  }
  return best;
}
