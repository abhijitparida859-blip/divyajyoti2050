// Shared pieces of the Calendar page: names, month data (worked out a few days at a time),
// filters, and the texts that go to WhatsApp, Google Calendar and .ics files.
import { useEffect, useReducer, useRef } from 'react';
import type { Language } from '../../localization/i18n';
import {
  calculateMonthMuhurtas,
  calculateOdiaCalendarDay,
  PANJIKA_MAX_YEAR,
  PANJIKA_MIN_YEAR,
  type DynamicOdiaDayInfo,
  type ShubhaMuhurta,
} from '../../core/panjika/odia_calendar_engine';
import { extraVratsOf, type MonthlyVrat } from '../../core/panjika/monthlyVrats';

export type Tri = { or: string; hi: string; en: string };
export const pickTri = (language: Language, or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);

export const MONTH_NAMES: Record<Language, string[]> = {
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  hi: ['जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'],
  or: ['ଜାନୁଆରୀ', 'ଫେବୃଆରୀ', 'ମାର୍ଚ୍ଚ', 'ଏପ୍ରିଲ', 'ମେ', 'ଜୁନ୍', 'ଜୁଲାଇ', 'ଅଗଷ୍ଟ', 'ସେପ୍ଟେମ୍ବର', 'ଅକ୍ଟୋବର', 'ନଭେମ୍ବର', 'ଡିସେମ୍ବର'],
};

export const WEEKDAY_SHORT: Record<Language, string[]> = {
  en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
  hi: ['रवि', 'सोम', 'मंगल', 'बुध', 'गुरु', 'शुक्र', 'शनि'],
  or: ['ରବି', 'ସୋମ', 'ମଙ୍ଗଳ', 'ବୁଧ', 'ଗୁରୁ', 'ଶୁକ୍ର', 'ଶନି'],
};

/** English Tithi names are too wide for a phone cell; Odia and Hindi names fit as they are. */
const TITHI_CELL_EN = [
  'Pratip.', 'Dwitiya', 'Tritiya', 'Chaturthi', 'Panchami', 'Shashthi', 'Saptami', 'Ashtami', 'Navami', 'Dashami',
  'Ekadashi', 'Dwadashi', 'Trayod.', 'Chaturd.',
];

/** Tithi name of a phone cell (no paksha word: the cell tint shows the paksha). */
export function cellTithiName(tithiNumber: number, fullName: string, language: Language): string {
  if (language === 'en') {
    if (tithiNumber === 15) return 'Purnima';
    if (tithiNumber === 30) return 'Amavas.';
    return TITHI_CELL_EN[(tithiNumber - 1) % 15] || fullName;
  }
  if (language === 'hi' && tithiNumber === 30) return 'अमावस'; // the short everyday form fits the cell
  const words = fullName.trim().split(/\s+/);
  return words[words.length - 1] || fullName;
}

/** Short festival name for a calendar cell: without the note in brackets or after a slash. */
export function compactLabel(raw: string): string {
  if (!raw) return '';
  const clean = raw.replace(/\s*\([^)]*\)/g, '').replace(/\s*\/.*$/, '').trim();
  return clean.length >= 4 ? clean : raw.trim();
}

export const festName = (f: DynamicOdiaDayInfo['festivals'][number], language: Language) =>
  language === 'or' ? f.nameOr : language === 'hi' ? f.nameHi || f.nameEn : f.nameEn;
export const festNote = (f: DynamicOdiaDayInfo['festivals'][number], language: Language) =>
  language === 'or' ? f.descriptionOr : language === 'hi' ? f.descriptionHi || f.descriptionEn : f.descriptionEn;

/** "12:05 PM" → minutes from midnight. */
export function clockMinutes(s: string): number | null {
  const m = /(\d{1,2}):(\d{2})\s*(AM|PM)/i.exec(s || '');
  if (!m) return null;
  return ((Number(m[1]) % 12) + (/PM/i.test(m[3]) ? 12 : 0)) * 60 + Number(m[2]);
}

// ── Months ──────────────────────────────────────────────────────────────────
export interface CalendarPlace {
  lat: number;
  lon: number;
  editionId: string;
  stateEn: string;
}

/** A month as one number (year × 12 + month), so "next page" is simply + 1. */
export const monthIndex = (year: number, month: number) => year * 12 + month;
export const monthOf = (index: number) => ({ year: Math.floor(index / 12), month: ((index % 12) + 12) % 12 });
export const MIN_MONTH_INDEX = monthIndex(PANJIKA_MIN_YEAR, 0);
export const MAX_MONTH_INDEX = monthIndex(PANJIKA_MAX_YEAR, 11);
export const clampMonthIndex = (i: number) => Math.max(MIN_MONTH_INDEX, Math.min(MAX_MONTH_INDEX, i));
export const daysInMonth = (year: number, month: number) => new Date(year, month + 1, 0).getDate();

export interface MonthData {
  index: number;
  days: DynamicOdiaDayInfo[];
  /** Monthly vrats (Pradosh, Sankashti …) of each day that the festival list does not already name. */
  vrats: MonthlyVrat[][];
  muhurtas: ShubhaMuhurta[];
  muhurtaDays: Set<number>;
}

function finishMonth(place: CalendarPlace, index: number, days: DynamicOdiaDayInfo[], vrats: MonthlyVrat[][]): MonthData {
  const { year, month } = monthOf(index);
  const muhurtas = calculateMonthMuhurtas(year, month, place.lat, place.lon, place.editionId, days, place.stateEn);
  return { index, days, vrats, muhurtas, muhurtaDays: new Set(muhurtas.map((m) => m.date.getDate())) };
}

function addDay(place: CalendarPlace, index: number, days: DynamicOdiaDayInfo[], vrats: MonthlyVrat[][]): void {
  const { year, month } = monthOf(index);
  const day = calculateOdiaCalendarDay(new Date(year, month, days.length + 1), place.lat, place.lon, place.editionId, place.stateEn);
  days.push(day);
  vrats.push(extraVratsOf(day, place.lat, place.lon));
}

export function buildMonth(place: CalendarPlace, index: number): MonthData {
  const { year, month } = monthOf(index);
  const days: DynamicOdiaDayInfo[] = [];
  const vrats: MonthlyVrat[][] = [];
  for (let n = daysInMonth(year, month); days.length < n; ) addDay(place, index, days, vrats);
  return finishMonth(place, index, days, vrats);
}

/** The months of the last place, kept while another page is open: coming back works nothing out again. */
let kept: { key: string; map: Map<number, MonthData> } | null = null;

/**
 * Month data by index. The month on screen at the start is ready at once; every other month is
 * worked out a few days at a time (so turning pages never freezes a small phone), the one on
 * screen first, then its neighbours. A month that is not ready yet returns undefined.
 */
export function useCalendarMonths(place: CalendarPlace, current: number): (index: number) => MonthData | undefined {
  const key = `${place.lat},${place.lon},${place.editionId},${place.stateEn}`;
  const store = useRef<{ key: string; map: Map<number, MonthData> } | null>(null);
  const [, redraw] = useReducer((n: number) => n + 1, 0);
  if (!store.current || store.current.key !== key) {
    const map = kept?.key === key ? kept.map : new Map<number, MonthData>();
    if (!map.has(current)) map.set(current, buildMonth(place, current));
    store.current = kept = { key, map };
  }
  const map = store.current.map;

  useEffect(() => {
    const wanted = [current, current + 1, current - 1].filter(
      (i) => i >= MIN_MONTH_INDEX && i <= MAX_MONTH_INDEX && !map.has(i)
    );
    if (!wanted.length) return;
    let timer = 0;
    let days: DynamicOdiaDayInfo[] = [];
    let vrats: MonthlyVrat[][] = [];
    const slice = () => {
      const index = wanted[0];
      const { year, month } = monthOf(index);
      const total = daysInMonth(year, month);
      const until = Date.now() + 12;
      while (days.length < total && Date.now() < until) addDay(place, index, days, vrats);
      if (days.length >= total) {
        map.set(index, finishMonth(place, index, days, vrats));
        if (map.size > 26) {
          const far = [...map.keys()].sort((a, b) => Math.abs(b - current) - Math.abs(a - current))[0];
          map.delete(far);
        }
        wanted.shift();
        days = [];
        vrats = [];
        redraw();
      }
      if (wanted.length) timer = window.setTimeout(slice, 8);
    };
    // Neighbours wait until the page has landed; the month on screen starts at once.
    timer = window.setTimeout(slice, wanted[0] === current ? 0 : 350);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, current]);

  return (index) => map.get(index);
}

// ── Filters (their colours are the legend of the month page) ────────────────
export type DayFilter = 'all' | 'festival' | 'ekadashi' | 'purnima_amavasya' | 'sankranti' | 'besha' | 'muhurta' | 'holiday' | 'bank';

export const FILTERS: ReadonlyArray<{ id: DayFilter; label: Tri; color: string; odishaOnly?: boolean }> = [
  { id: 'festival', label: { or: 'ପର୍ବ', hi: 'पर्व', en: 'Festivals' }, color: 'rgb(var(--dj-accent))' },
  { id: 'ekadashi', label: { or: 'ଏକାଦଶୀ', hi: 'एकादशी', en: 'Ekadashi' }, color: '#8b5cf6' },
  { id: 'purnima_amavasya', label: { or: 'ପୂର୍ଣ୍ଣିମା-ଅମାବାସ୍ୟା', hi: 'पूर्णिमा-अमावस्या', en: 'Purnima-Amavasya' }, color: '#94a3b8' },
  { id: 'sankranti', label: { or: 'ସଂକ୍ରାନ୍ତି', hi: 'संक्रांति', en: 'Sankranti' }, color: '#f97316' },
  { id: 'besha', label: { or: 'ଶ୍ରୀମନ୍ଦିର ବେଶ', hi: 'श्रीमंदिर वेश', en: 'Srimandir Besha' }, color: '#d4a017', odishaOnly: true },
  { id: 'holiday', label: { or: 'ସରକାରୀ ଛୁଟି', hi: 'सरकारी छुट्टी', en: 'Govt holiday' }, color: 'rgb(var(--dj-bad))' },
  { id: 'bank', label: { or: 'ବ୍ୟାଙ୍କ ଛୁଟି', hi: 'बैंक छुट्टी', en: 'Bank holiday' }, color: '#0ea5e9' },
  { id: 'muhurta', label: { or: 'ଶୁଭ ମୁହୂର୍ତ୍ତ', hi: 'शुभ मुहूर्त', en: 'Shubh muhurta' }, color: 'rgb(var(--dj-good))' },
];

export const isGovtHoliday = (d: DynamicOdiaDayInfo) => d.festivals.some((f) => f.isGovernmentHoliday);

export function matchesFilter(day: DynamicOdiaDayInfo, data: MonthData | undefined, filter: DayFilter, isOdisha: boolean): boolean {
  switch (filter) {
    case 'all': return true;
    case 'festival': return day.festivals.length > 0;
    case 'ekadashi': return day.isEkadashi;
    case 'purnima_amavasya': return day.isPurnima || day.isAmavasya;
    case 'sankranti': return day.isSankranti;
    case 'besha': return isOdisha && Boolean(day.jagannathBesha);
    case 'holiday': return isGovtHoliday(day);
    case 'bank': return day.isSecondOrFourthSaturday || isGovtHoliday(day);
    case 'muhurta': return Boolean(data?.muhurtaDays.has(day.dayOfMonth));
  }
}

/** Dots under a date while nothing is picked: at most four, in the order of the legend. */
export function dotsOf(day: DynamicOdiaDayInfo, isOdisha: boolean): DayFilter[] {
  const out: DayFilter[] = [];
  if (day.festivals.length > 0) out.push('festival');
  if (day.isEkadashi) out.push('ekadashi');
  if (day.isSankranti) out.push('sankranti');
  if (isOdisha && day.jagannathBesha) out.push('besha');
  return out.slice(0, 4);
}

// ── Solar / regional date ───────────────────────────────────────────────────
/** Number of the solar day used in the state (Odia, Tamil, Bengali … calendars), else undefined. */
export function solarDayNumber(day: DynamicOdiaDayInfo, isOdisha: boolean): number | undefined {
  if (isOdisha) return day.odiaSolarDay;
  return day.regionalCalendar?.isSolarPrimary ? day.regionalCalendar.primaryDayNumber : undefined;
}

export function solarDateLine(day: DynamicOdiaDayInfo, isOdisha: boolean, language: Language, n: (v: number | string) => string): string {
  if (isOdisha) return `${n(day.odiaSolarDay)} ${pickTri(language, day.odiaSolarMonth.nameOr, day.odiaSolarMonth.nameHi, day.odiaSolarMonth.nameEn)}`;
  return day.regionalCalendar?.isSolarPrimary ? day.regionalCalendar.fullDateLine[language] : '';
}

const spanOf = (names: string[]) => {
  const seen = names.filter((x, i) => x && names.indexOf(x) === i);
  return seen.length <= 1 ? seen[0] || '' : `${seen[0]} – ${seen[seen.length - 1]}`;
};

/** "Margashira – Pausha": lunar (or solar) months that fall in a Gregorian month. */
export function monthSpan(data: MonthData, isOdisha: boolean, language: Language): { lunar: string; solar: string; era: string } {
  // "(Amanta)" is said once, after the last month
  const amanta = /\s*\((ଅମାନ୍ତ|अमांत|Amanta)\)\s*$/;
  const bare = spanOf(data.days.map((d) => d.lunarMonthName[language].replace(amanta, '').replace(/\s*(ଚାନ୍ଦ୍ରମାସ|ମାସ|चंद्र मास|मास|Lunar Month)\s*$/i, '').trim()));
  const lunar = data.days.some((d) => amanta.test(d.lunarMonthName[language])) ? `${bare} ${pickTri(language, '(ଅମାନ୍ତ)', '(अमांत)', '(Amanta)')}` : bare;
  const solar = isOdisha
    ? spanOf(data.days.map((d) => pickTri(language, d.odiaSolarMonth.nameOr, d.odiaSolarMonth.nameHi, d.odiaSolarMonth.nameEn)))
    : data.days[0]?.regionalCalendar?.isSolarPrimary
      ? spanOf(data.days.map((d) => d.regionalCalendar.primaryMonthName[language]))
      : '';
  const mid = data.days[14];
  return { lunar, solar, era: mid?.regionalCalendar?.primaryEra?.[language] || '' };
}

// ── Share / calendar event ──────────────────────────────────────────────────
const pad = (v: number) => String(v).padStart(2, '0');
const ymd = (d: Date) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
const nextDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1);

export function googleCalendarUrl(title: string, date: Date, details: string, place: string): string {
  return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(title)}&dates=${ymd(date)}/${ymd(nextDay(date))}&details=${encodeURIComponent(details)}&location=${encodeURIComponent(place)}`;
}

/** In the Android app and on phones an event opens in Google Calendar; on a PC it is an .ics file. */
export function eventGoesToGoogle(): boolean {
  const w = typeof window !== 'undefined' ? (window as unknown as { AndroidShareBridge?: unknown; AndroidPrintBridge?: unknown }) : null;
  return (
    Boolean(w?.AndroidShareBridge || w?.AndroidPrintBridge) ||
    (typeof navigator !== 'undefined' && /Android|iPhone|iPad|iPod/i.test(navigator.userAgent))
  );
}

const icsEscape = (s: string) => s.replace(/\\/g, '\\\\').replace(/([,;])/g, '\\$1').replace(/\n/g, '\\n');

export function icsText(title: string, date: Date, details: string, stampMs: number): string {
  const s = new Date(stampMs);
  const stamp = `${s.getUTCFullYear()}${pad(s.getUTCMonth() + 1)}${pad(s.getUTCDate())}T${pad(s.getUTCHours())}${pad(s.getUTCMinutes())}${pad(s.getUTCSeconds())}Z`;
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//DivyaJyoti Vedic Panchang//Calendar//EN',
    'BEGIN:VEVENT',
    `UID:event-${stampMs}@divyajyoti.panjika`,
    `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${ymd(date)}`,
    `DTEND;VALUE=DATE:${ymd(nextDay(date))}`,
    `SUMMARY:${icsEscape(title)}`,
    `DESCRIPTION:${icsEscape(details)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}

export function addToCalendar(title: string, date: Date, details: string, place: string): 'google' | 'ics' {
  if (eventGoesToGoogle()) {
    window.open(googleCalendarUrl(title, date, details, place), '_blank', 'noopener,noreferrer');
    return 'google';
  }
  const url = URL.createObjectURL(new Blob([icsText(title, date, details, Date.now())], { type: 'text/calendar;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = `${title.replace(/[\\/:*?"<>|\s]+/g, '_')}_${ymd(date)}.ics`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 5000);
  return 'ics';
}

export function openWhatsApp(text: string): void {
  window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
}
