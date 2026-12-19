// Small shared helpers for the daily features (Family Tithi dates, "For you today", the vrat and
// japa journey, the morning reminder): the user's saved place with its Panchang tradition, date
// keys and dates written out in Odia, Hindi or English.
import { getSavedPanjikaEdition, getSavedUserLocation } from '../geo/mobileLocationService';
import {
  ALL_PANCHANG_EDITIONS,
  ODIA_PANJIKA_EDITIONS,
  ODISHA_CITIES,
  getRecommendedPanjikaForState,
  inferStateFromLocation,
  isPanIndiaPanchangId,
} from '../panjika/odia_calendar_engine';
import { FULL_MONTHS_I18N, WEEKDAYS_FULL_I18N } from '../perf/useFrameThrottle';

export type Lang = 'or' | 'hi' | 'en';
export type Tri = { or: string; hi: string; en: string };

export interface DailyPlace {
  lat: number;
  lon: number;
  stateEn: string;
  editionId: string;
  /** City name as saved (for a line such as "at Puri"). */
  name: Tri;
}

/** The place picked in the top bar, with the tradition its Calendar uses (same rule as the Calendar page). */
export function dailyPlace(): DailyPlace {
  const loc = getSavedUserLocation() || ODISHA_CITIES[0];
  const stateEn = inferStateFromLocation(loc);
  let editionId: string;
  if (stateEn === 'Odisha') editionId = ODIA_PANJIKA_EDITIONS[0].id;
  else {
    const saved = getSavedPanjikaEdition();
    const hit = saved ? ALL_PANCHANG_EDITIONS.find((e) => e.id === saved && isPanIndiaPanchangId(e.id)) : undefined;
    editionId = hit ? hit.id : getRecommendedPanjikaForState(stateEn);
  }
  return { lat: loc.lat, lon: loc.lon, stateEn, editionId, name: { or: loc.nameOr, hi: loc.nameHi, en: loc.nameEn } };
}

/** Short key of a place, so a saved result is used again only for the same place and tradition. */
export const placeKey = (p: DailyPlace): string => `${p.lat.toFixed(2)},${p.lon.toFixed(2)},${p.stateEn},${p.editionId}`;

const pad2 = (n: number) => String(n).padStart(2, '0');

/** 'YYYY-MM-DD' of a local date. */
export const dateKey = (d: Date): string => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;

/** Local date (noon, so a time-zone shift never moves the day) from 'YYYY-MM-DD'. */
export function fromKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0, 0);
}

export const addDays = (d: Date, n: number): Date => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, 12, 0, 0, 0);

/** Whole days from `from` to `to` (both 'YYYY-MM-DD'). */
export function daysBetween(from: string, to: string): number {
  return Math.round((fromKey(to).getTime() - fromKey(from).getTime()) / 86400000);
}

const DEV = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];
const ODIA = ['୦', '୧', '୨', '୩', '୪', '୫', '୬', '୭', '୮', '୯'];

/** Digits in the script of the language (as the rest of the app writes them). */
export function localDigits(lang: Lang, v: number | string): string {
  const s = String(v);
  if (lang === 'hi') return s.replace(/\d/g, (d) => DEV[+d]);
  if (lang === 'or') return s.replace(/\d/g, (d) => ODIA[+d]);
  return s;
}

/** "Sunday, 21 August" / "रविवार, 21 अगस्त" (digits in the language's script). */
export function longDate(lang: Lang, key: string, withYear = false): string {
  const d = fromKey(key);
  const day = localDigits(lang, d.getDate());
  const month = FULL_MONTHS_I18N[lang][d.getMonth()];
  const year = withYear ? ` ${localDigits(lang, d.getFullYear())}` : '';
  return `${WEEKDAYS_FULL_I18N[lang][d.getDay()]}, ${day} ${month}${year}`;
}

/** "21 Aug" style short date. */
export function shortDate(lang: Lang, key: string): string {
  const d = fromKey(key);
  return `${localDigits(lang, d.getDate())} ${FULL_MONTHS_I18N[lang][d.getMonth()]}`;
}

/** "today", "tomorrow", "in 5 days". */
export function whenWords(lang: Lang, days: number): string {
  if (days <= 0) return lang === 'or' ? 'ଆଜି' : lang === 'hi' ? 'आज' : 'today';
  if (days === 1) return lang === 'or' ? 'କାଲି' : lang === 'hi' ? 'कल' : 'tomorrow';
  const n = localDigits(lang, days);
  return lang === 'or' ? `${n} ଦିନ ପରେ` : lang === 'hi' ? `${n} दिन बाद` : `in ${n} days`;
}

export function readJson<T>(key: string, fallback: T): T {
  try {
    if (typeof localStorage === 'undefined') return fallback;
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function writeJson(key: string, value: unknown): void {
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage full or blocked: the screen still works for this visit */
  }
}

export const DAILY_DATA_CHANGED_EVENT = 'divyajyoti:daily-data-changed';

/** Tells open screens (and the reminder planner) that family dates, vrat ticks or reminder settings changed. */
export function announceDailyChange(): void {
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
    window.dispatchEvent(new Event(DAILY_DATA_CHANGED_EVENT));
  }
}
