// The real count of each day. Read by the journey and the reminders when the app opens, so the
// mantra library is not imported here.
const HISTORY_KEY = 'divyajyoti_japa_daily_history_v1';

export function formatLocalDateKey(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function loadJapaDailyHistory(): Record<string, number> {
  try {
    if (typeof localStorage === 'undefined') return {};
    const raw = localStorage.getItem(HISTORY_KEY);
    return raw ? (JSON.parse(raw) as Record<string, number>) : {};
  } catch {
    return {};
  }
}

export function recordDailyJapaHistory(chantsDelta = 1, todayKey = formatLocalDateKey()): Record<string, number> {
  const hist = loadJapaDailyHistory();
  const next = {
    ...hist,
    [todayKey]: (hist[todayKey] || 0) + chantsDelta,
  };
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
    }
  } catch {
    /* ignore */
  }
  return next;
}

export function computeJapaStreakDays(history: Record<string, number>, refDate = new Date()): number {
  let streak = 0;
  const cursor = new Date(refDate.getFullYear(), refDate.getMonth(), refDate.getDate());
  // Allow streak to continue if today hasn't started yet but yesterday was active
  const todayK = formatLocalDateKey(cursor);
  if ((history[todayK] || 0) === 0) {
    cursor.setDate(cursor.getDate() - 1);
  }
  while (streak < 1000) {
    const k = formatLocalDateKey(cursor);
    if ((history[k] || 0) > 0) {
      streak += 1;
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
  }
  return streak;
}
