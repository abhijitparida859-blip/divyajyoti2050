// The saved profile and the switch of the daily Rashifal. Read when the app opens, so nothing of the
// Kundali engine is imported here; the note itself is made in daily_horoscope_service.ts.
import { announceDailyChange } from '../daily/dailyCommon';
import { bigStore } from '../storage/bigStore';

export const PRIMARY_PROFILE_KEY = 'divyajyoti_primary_jataka_profile_v1';
export const DAILY_NOTIF_PREFS_KEY = 'divyajyoti_daily_notif_prefs_v1';

export interface PrimaryDailyProfile {
  nativeName: string;
  dob: string;
  tob: string;
  gender: 'male' | 'female' | 'other';
  locId: string;
  locName: string;
  lat: number;
  lon: number;
  tz: number;
  /** IANA zone of a birth outside India (summer time on the birth date). */
  tzName?: string;
  /** Mumbai / Kolkata births of the old city-clock years: the clock the time was written in. */
  birthClock?: 'local' | 'ist';
  photoDataUrl?: string;
  savedAt: string;
}

export interface DailyNotificationPrefs {
  enabled: boolean;
  timeHHMM: string; // e.g. '07:00'
  lastNotifiedDate?: string; // YYYY-MM-DD in local time
}

export const DEFAULT_NOTIF_PREFS: DailyNotificationPrefs = {
  enabled: false,
  timeHHMM: '07:00',
};

function getStorage(): Storage | null {
  if (typeof window !== 'undefined' && window.localStorage) return window.localStorage;
  if (typeof localStorage !== 'undefined') return localStorage;
  return null;
}

export function loadPrimaryDailyProfile(): PrimaryDailyProfile | null {
  try {
    const store = getStorage();
    if (!store) return null;
    const raw = bigStore.getItem(PRIMARY_PROFILE_KEY);
    if (!raw) return null;
    const p = JSON.parse(raw);
    if (p && typeof p.dob === 'string' && typeof p.tob === 'string' && typeof p.lat === 'number' && typeof p.lon === 'number') {
      return p as PrimaryDailyProfile;
    }
    return null;
  } catch {
    return null;
  }
}

export function savePrimaryDailyProfile(profile: PrimaryDailyProfile): void {
  try {
    const store = getStorage();
    if (!store) return;
    bigStore.setItem(PRIMARY_PROFILE_KEY, JSON.stringify(profile));
  } catch { /* ignore quota errors */ }
  announceDailyChange();
}

export function clearPrimaryDailyProfile(): void {
  try {
    const store = getStorage();
    if (!store) return;
    bigStore.removeItem(PRIMARY_PROFILE_KEY);
  } catch { /* ignore */ }
  announceDailyChange();
}

export function loadDailyNotifPrefs(): DailyNotificationPrefs {
  try {
    const store = getStorage();
    if (!store) return DEFAULT_NOTIF_PREFS;
    const raw = store.getItem(DAILY_NOTIF_PREFS_KEY);
    if (!raw) return DEFAULT_NOTIF_PREFS;
    const parsed = JSON.parse(raw);
    // Only what is still used: an own ringtone (up to 2 MB) of older versions is let go.
    return {
      enabled: parsed?.enabled === true,
      timeHHMM: /^\d{2}:\d{2}$/.test(parsed?.timeHHMM) ? parsed.timeHHMM : DEFAULT_NOTIF_PREFS.timeHHMM,
      ...(typeof parsed?.lastNotifiedDate === 'string' ? { lastNotifiedDate: parsed.lastNotifiedDate } : {}),
    };
  } catch {
    return DEFAULT_NOTIF_PREFS;
  }
}

export function saveDailyNotifPrefs(prefs: DailyNotificationPrefs): void {
  try {
    const store = getStorage();
    if (!store) return;
    store.setItem(DAILY_NOTIF_PREFS_KEY, JSON.stringify(prefs));
  } catch { /* ignore */ }
  announceDailyChange();
}

export function getLocalDateStr(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function shouldFireTodayNotification(prefs: DailyNotificationPrefs, now: Date = new Date()): boolean {
  if (!prefs.enabled) return false;
  const todayStr = getLocalDateStr(now);
  if (prefs.lastNotifiedDate === todayStr) return false;
  const [targetH, targetM] = (prefs.timeHHMM || '07:00').split(':').map(n => Number(n) || 0);
  const nowMins = now.getHours() * 60 + now.getMinutes();
  const targetMins = targetH * 60 + targetM;
  return nowMins >= targetMins;
}

export function markTodayNotified(todayStr: string = getLocalDateStr()): DailyNotificationPrefs {
  const prefs = loadDailyNotifPrefs();
  const next = { ...prefs, lastNotifiedDate: todayStr };
  saveDailyNotifPrefs(next);
  return next;
}
