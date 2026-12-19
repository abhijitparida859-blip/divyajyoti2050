// ============================================================================
//  HOME SCREEN WIDGET (Android app) — the web app works out a few days of the Panchang at the
//  saved place and hands them to the phone (AndroidWidgetBridge.setDays). The widget
//  (native/android/java/PanchangWidget.java) shows the entry of the phone's date, so it stays
//  right after midnight without the app. Every value comes from the calendar engine; when the
//  days run out, the widget asks to open the app.
// ============================================================================
import { calculateOdiaCalendarDay } from '../panjika/odia_calendar_engine';
import { addCivilDays, civilDate, type CivilDateParts } from '../astronomy/istTime';
import type { DailyPlace, Lang } from '../daily/dailyCommon';

/** Days sent at a time (today and the coming days). */
export const WIDGET_DAYS = 8;

export interface WidgetDay {
  /** 'YYYY-MM-DD' of the civil day. */
  date: string;
  /** Big line: weekday and date. */
  head: string;
  /** Tithi with paksha (or the festival of the day). */
  tithi: string;
  nakshatra: string;
  sun: string;
  rahu: string;
  /** Festivals and vrats of the day, joined; empty when none. */
  fest: string;
}

export interface WidgetPayload {
  place: string;
  /** Shown when the phone's date is past the last day sent. */
  stale: string;
  /** Label above the list ("Panchang"). */
  title: string;
  days: WidgetDay[];
}

export interface WidgetWords {
  tTithiFromKey: (key: string) => string;
  tNakshatra: (key: string) => string;
  formatTime: (s: string) => string;
  formatNumber: (n: number) => string;
}

const tr = (l: Lang, or: string, hi: string, en: string) => (l === 'or' ? or : l === 'hi' ? hi : en);
const pad = (n: number) => String(n).padStart(2, '0');
const iso = (p: CivilDateParts) => `${p.year}-${pad(p.month + 1)}-${pad(p.day)}`;

const WEEKDAYS: Record<Lang, string[]> = {
  or: ['ରବିବାର', 'ସୋମବାର', 'ମଙ୍ଗଳବାର', 'ବୁଧବାର', 'ଗୁରୁବାର', 'ଶୁକ୍ରବାର', 'ଶନିବାର'],
  hi: ['रविवार', 'सोमवार', 'मंगलवार', 'बुधवार', 'गुरुवार', 'शुक्रवार', 'शनिवार'],
  en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
};
const MONTHS: Record<Lang, string[]> = {
  or: ['ଜାନୁଆରୀ', 'ଫେବୃଆରୀ', 'ମାର୍ଚ୍ଚ', 'ଏପ୍ରିଲ୍', 'ମେ', 'ଜୁନ୍', 'ଜୁଲାଇ', 'ଅଗଷ୍ଟ', 'ସେପ୍ଟେମ୍ବର', 'ଅକ୍ଟୋବର', 'ନଭେମ୍ବର', 'ଡିସେମ୍ବର'],
  hi: ['जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
};

/** One day of the widget. */
export function widgetDayAt(place: DailyPlace, parts: CivilDateParts, lang: Lang, w: WidgetWords): WidgetDay {
  const day = calculateOdiaCalendarDay(civilDate(parts.year, parts.month, parts.day), place.lat, place.lon, place.editionId, place.stateEn);
  const p = day.panjika;
  const names = day.festivals.map((f) => (lang === 'or' ? f.nameOr : lang === 'hi' ? f.nameHi || f.nameEn : f.nameEn)).filter(Boolean);
  // The Ekadashi of the day is often a vrat of the engine, not a festival entry.
  const ekadashi = day.isEkadashi ? day.ekadashiName?.[lang] : undefined;
  if (ekadashi && !names.some((n) => n.includes(ekadashi))) names.unshift(ekadashi);
  const fest = names.slice(0, 2).join(' · ');
  const rahu = day.advanceMuhurtas?.rahuKaal?.[lang] ?? '';
  return {
    date: iso(parts),
    head: `${WEEKDAYS[lang][day.weekdayIdx]}, ${w.formatNumber(parts.day)} ${MONTHS[lang][parts.month]}`,
    tithi: `${w.tTithiFromKey(p.tithi.nameKey)} · ${day.lunarMonthName[lang]}`,
    nakshatra: `${tr(lang, 'ନକ୍ଷତ୍ର', 'नक्षत्र', 'Nakshatra')}: ${w.tNakshatra(p.nakshatra.nameKey)}`,
    sun: `${tr(lang, 'ସୂର୍ଯ୍ୟୋଦୟ', 'सूर्योदय', 'Sunrise')} ${w.formatTime(p.sunrise)} · ${tr(lang, 'ସୂର୍ଯ୍ୟାସ୍ତ', 'सूर्यास्त', 'Sunset')} ${w.formatTime(p.sunset)}`,
    rahu: rahu ? `${tr(lang, 'ରାହୁ କାଳ', 'राहु काल', 'Rahu Kaal')}: ${rahu}` : '',
    fest,
  };
}

/** The whole list the widget keeps: today and the next WIDGET_DAYS - 1 days. */
export function buildWidgetPayload(place: DailyPlace, today: CivilDateParts, lang: Lang, w: WidgetWords, count = WIDGET_DAYS): WidgetPayload {
  const days: WidgetDay[] = [];
  for (let i = 0; i < count; i += 1) days.push(widgetDayAt(place, addCivilDays(today, i), lang, w));
  return {
    place: place.name[lang],
    title: tr(lang, 'ଦିବ୍ୟଜ୍ୟୋତି ପାଞ୍ଜି', 'दिव्यज्योति पंचांग', 'DivyaJyoti Panchang'),
    stale: tr(lang, 'ଆଜିର ପାଞ୍ଜି ପାଇଁ ଆପ୍ ଖୋଲନ୍ତୁ', 'आज का पंचांग देखने के लिए ऐप खोलें', "Open the app for today's Panchang"),
    days,
  };
}

interface WidgetBridge {
  setDays?: (json: string) => boolean;
}

/** The phone's widget bridge, only in the Android app. */
export function widgetBridge(win: unknown = typeof window !== 'undefined' ? window : undefined): WidgetBridge | null {
  const b = (win as { AndroidWidgetBridge?: WidgetBridge } | undefined)?.AndroidWidgetBridge;
  return b && typeof b.setDays === 'function' ? b : null;
}
