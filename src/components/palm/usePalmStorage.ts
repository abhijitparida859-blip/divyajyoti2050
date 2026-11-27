import { useState } from 'react';

// Palm reader persistence: daily streak, history, favorites, mood — reactive & quota-safe localStorage.
const STORE = {
  STREAK: 'palm_streak',
  LAST: 'palm_last_read',
  HISTORY: 'palm_history',
  FAV: 'palm_favorites',
  MOOD: 'palm_mood',
  NOTIF: 'palm_notif',
} as const;

export type PalmSavedReading = {
  id: string;
  date: string;
  lang: string;
  auto: any | null;
  out: any | null;
  photo?: string;
  mood?: string;
};

function getSafeStore(): Storage | null {
  if (typeof window !== 'undefined' && window.localStorage) return window.localStorage;
  if (typeof localStorage !== 'undefined') return localStorage;
  return null;
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const store = getSafeStore();
    if (!store) return fallback;
    const raw = store.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown): boolean {
  try {
    const store = getSafeStore();
    if (!store) return false;
    store.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function usePalmStorage() {
  const today = () => new Date().toISOString().slice(0, 10);

  const [streak, setStreakState] = useState<number>(() => readJson<number>(STORE.STREAK, 0));
  const [lastRead, setLastReadState] = useState<string>(() => readJson<string>(STORE.LAST, ''));
  const [history, setHistoryState] = useState<PalmSavedReading[]>(() => readJson<PalmSavedReading[]>(STORE.HISTORY, []));
  const [favorites, setFavState] = useState<string[]>(() => readJson<string[]>(STORE.FAV, []));
  const [mood, setMoodState] = useState<string>(() => readJson<string>(STORE.MOOD, ''));
  const [notif, setNotifState] = useState<boolean>(() => readJson<boolean>(STORE.NOTIF, false));

  const streakDay = (d: string) => d === today();

  const incrementStreak = () => {
    const next = streakDay(lastRead) ? streak : lastRead ? (today() === lastRead ? streak : streak + 1) : 1;
    const td = today();
    writeJson(STORE.STREAK, next);
    writeJson(STORE.LAST, td);
    setStreakState(next);
    setLastReadState(td);
    return next;
  };

  const addReading = (r: Omit<PalmSavedReading, 'id' | 'date'>) => {
    const id =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `palm_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    // Avoid overflowing 5MB localStorage quota with raw multi-MB camera photos
    const safePhoto = r.photo && r.photo.length <= 95000 ? r.photo : undefined;
    const reading: PalmSavedReading = { ...r, photo: safePhoto, id, date: today() };
    const next = [reading, ...history].slice(0, 20);
    if (!writeJson(STORE.HISTORY, next)) {
      const stripped = next.map(item => ({ ...item, photo: undefined }));
      writeJson(STORE.HISTORY, stripped);
      setHistoryState(stripped);
    } else {
      setHistoryState(next);
    }
    const td = today();
    const nextStreak = streakDay(lastRead) ? streak : streak + 1;
    writeJson(STORE.LAST, td);
    writeJson(STORE.STREAK, nextStreak);
    setLastReadState(td);
    setStreakState(nextStreak);
    return reading;
  };

  const clearHistory = () => {
    try {
      getSafeStore()?.removeItem(STORE.HISTORY);
    } catch { /* ignore */ }
    setHistoryState([]);
  };

  const toggleFav = (id: string) => {
    const next = favorites.includes(id) ? favorites.filter((x) => x !== id) : [...favorites, id];
    writeJson(STORE.FAV, next);
    setFavState(next);
  };

  const setMood = (m: string) => {
    writeJson(STORE.MOOD, m);
    setMoodState(m);
  };

  const setNotif = (v: boolean) => {
    writeJson(STORE.NOTIF, v);
    setNotifState(v);
  };

  return {
    streak,
    lastRead,
    history,
    favorites,
    mood,
    notif,
    today,
    incrementStreak,
    addReading,
    clearHistory,
    toggleFav,
    setMood,
    setNotif,
  };
}
