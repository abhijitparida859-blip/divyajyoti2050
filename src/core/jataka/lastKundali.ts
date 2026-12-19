// The Kundali page remembers the birth details that were entered last, so the chart is there
// again when the app is opened later (without the user having to save a profile first).
// Kept on the phone only. The photo is left out, because it can be large.
import type { PrimaryDailyProfile } from './daily_horoscope_service';

export const LAST_KUNDALI_KEY = 'divyajyoti_kundali_last_v1';

export type LastKundali = Omit<PrimaryDailyProfile, 'photoDataUrl'>;

export function loadLastKundali(): LastKundali | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(LAST_KUNDALI_KEY);
    if (!raw) return null;
    const p = JSON.parse(raw) as Partial<LastKundali>;
    if (
      !p ||
      typeof p.dob !== 'string' ||
      !/^\d{4}-\d{2}-\d{2}$/.test(p.dob) ||
      typeof p.tob !== 'string' ||
      !Number.isFinite(p.lat) ||
      !Number.isFinite(p.lon)
    ) {
      return null;
    }
    return {
      nativeName: typeof p.nativeName === 'string' ? p.nativeName : '',
      dob: p.dob,
      tob: p.tob,
      gender: p.gender === 'female' || p.gender === 'other' ? p.gender : 'male',
      locId: typeof p.locId === 'string' ? p.locId : 'last-kundali-loc',
      locName: typeof p.locName === 'string' ? p.locName : '',
      lat: p.lat as number,
      lon: p.lon as number,
      tz: Number.isFinite(p.tz) ? (p.tz as number) : 5.5,
      ...(typeof p.tzName === 'string' && p.tzName ? { tzName: p.tzName } : {}),
      ...(p.birthClock === 'local' || p.birthClock === 'ist' ? { birthClock: p.birthClock } : {}),
      savedAt: typeof p.savedAt === 'string' ? p.savedAt : '',
    };
  } catch {
    return null;
  }
}

export function saveLastKundali(p: Omit<LastKundali, 'savedAt'>): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(LAST_KUNDALI_KEY, JSON.stringify({ ...p, savedAt: new Date().toISOString() }));
  } catch {
    /* storage full or blocked: nothing to do */
  }
}

export function clearLastKundali(): void {
  try {
    if (typeof localStorage !== 'undefined') localStorage.removeItem(LAST_KUNDALI_KEY);
  } catch {
    /* ignore */
  }
}
