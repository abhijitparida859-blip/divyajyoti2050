// ============================================================================
//  HOME SCREEN WIDGET (Android app): the app works out the coming WIDGET_DAYS days of the Panchang
//  at the user's own place and hands them to the phone (AndroidWidgetBridge.setDays). The widget
//  (native/android/java/PanchangWidget.java) then needs neither the app nor the internet: from this
//  list it picks the Tithi that is running at the moment, as the Panchang page does, and the day of
//  the Indian date. Every value comes from the engine of the Panchang page. When no place is picked
//  the widget says so; it never shows another town's times as the user's.
// ============================================================================
import { calculateOdiaCalendarDay } from '../panjika/odia_calendar_engine';
import { calculatePanjika } from '../panjika/panjika_engine';
import { extraVratsOf } from '../panjika/monthlyVrats';
import { addCivilDays, civilDate, getIstCivilDateParts, istInstantFromMinutes, type CivilDateParts } from '../astronomy/istTime';
import type { DailyPlace, Lang } from '../daily/dailyCommon';

/** Days kept on the phone (today and the coming days). */
export const WIDGET_DAYS = 60;
/** With at least this many days left nothing is worked out again when the app opens. */
export const WIDGET_DAYS_ENOUGH = 45;
/** Goes up when the shape of the list changes; PanchangWidget.java reads only its own version. */
export const WIDGET_DATA_VERSION = 2;

/** One Tithi or Nakshatra from its beginning to its end. */
export interface WidgetSpan {
  n: number;
  name: string;
  /** Exact end (ms). */
  end: number;
  /** The end as a clock time in the user's language. */
  clock: string;
}

export interface WidgetDay {
  /** 'YYYY-MM-DD', Indian date. */
  date: string;
  /** Weekday and date; the short one ("Wed, 23 Dec") for the small sizes. */
  head: string;
  headShort: string;
  /** Lunar month, or the state's own solar date line. */
  month: string;
  /** Number and name of the Tithi at sunrise (festivals and vrats go by it). */
  t: number;
  tName: string;
  /** Sunrise in minutes of the Indian day. */
  rise: number;
  sun: string;
  rahu: string;
  /** The same Rahu Kaal with the part of the day only once, for the small sizes. */
  rahuShort: string;
  /** Only the two times, for the very smallest size. */
  rahuBare: string;
  /** Festivals and vrats of the day, joined; empty when none. */
  fest: string;
}

export interface WidgetWordsOut {
  rahu: string;
  /** The running Tithi ends today / tomorrow / the day after; {t} = clock. */
  until: [string, string, string];
  /** {n} = the Tithi that follows. */
  next: string;
  /** Tithi at sunrise, when another one is running: after sunrise / before it. */
  udaya: string;
  udayaSoon: string;
  nakshatra: string;
  /** Said when the phone's clock is not on Indian time. */
  ist: string;
}

export interface WidgetPayload {
  v: number;
  /** What the list was made for (place, tradition, language, app build). */
  sig: string;
  title: string;
  /** Shown when the days have run out. */
  stale: string;
  /** Set when the widget cannot show times yet (no place picked): the sentence to show. */
  need?: string;
  place: string;
  words: WidgetWordsOut;
  tithis: WidgetSpan[];
  naks: WidgetSpan[];
  days: WidgetDay[];
}

export interface WidgetWords {
  tTithiFromKey: (key: string) => string;
  tNakshatra: (key: string) => string;
  formatTime: (s: string) => string;
  formatNumber: (n: number | string) => string;
}

const tr = (l: Lang, or: string, hi: string, en: string) => (l === 'or' ? or : l === 'hi' ? hi : en);
const pad = (n: number) => String(n).padStart(2, '0');
const iso = (p: CivilDateParts) => `${p.year}-${pad(p.month + 1)}-${pad(p.day)}`;

const WEEKDAYS: Record<Lang, string[]> = {
  or: ['ରବିବାର', 'ସୋମବାର', 'ମଙ୍ଗଳବାର', 'ବୁଧବାର', 'ଗୁରୁବାର', 'ଶୁକ୍ରବାର', 'ଶନିବାର'],
  hi: ['रविवार', 'सोमवार', 'मंगलवार', 'बुधवार', 'गुरुवार', 'शुक्रवार', 'शनिवार'],
  en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
};
const WEEKDAYS_SHORT: Record<Lang, string[]> = {
  or: ['ରବି', 'ସୋମ', 'ମଙ୍ଗଳ', 'ବୁଧ', 'ଗୁରୁ', 'ଶୁକ୍ର', 'ଶନି'],
  hi: ['रवि', 'सोम', 'मंगल', 'बुध', 'गुरु', 'शुक्र', 'शनि'],
  en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
};
const MONTHS: Record<Lang, string[]> = {
  or: ['ଜାନୁଆରୀ', 'ଫେବୃଆରୀ', 'ମାର୍ଚ୍ଚ', 'ଏପ୍ରିଲ୍', 'ମେ', 'ଜୁନ୍', 'ଜୁଲାଇ', 'ଅଗଷ୍ଟ', 'ସେପ୍ଟେମ୍ବର', 'ଅକ୍ଟୋବର', 'ନଭେମ୍ବର', 'ଡିସେମ୍ବର'],
  hi: ['जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
};

/** Minutes of the day of an engine clock ("06:17 AM"). */
function clockMinutes(s: string): number {
  const m = /(\d+):(\d+)\s*(AM|PM)/i.exec(s);
  if (!m) return 360;
  return (Number(m[1]) % 12) * 60 + Number(m[2]) + (m[3].toUpperCase() === 'PM' ? 720 : 0);
}

/** One day of the widget. */
export function widgetDayAt(place: DailyPlace, parts: CivilDateParts, lang: Lang, w: WidgetWords): WidgetDay {
  const day = calculateOdiaCalendarDay(civilDate(parts.year, parts.month, parts.day), place.lat, place.lon, place.editionId, place.stateEn);
  const p = day.panjika;
  // The same names in the same order as on the Panchang page
  const names = [
    ...day.festivals.map((f) => (lang === 'or' ? f.nameOr : lang === 'hi' ? f.nameHi || f.nameEn : f.nameEn)),
    ...extraVratsOf(day, place.lat, place.lon).map((v) => v.name[lang]),
  ].filter(Boolean);
  // The Ekadashi of the day is often a vrat of the engine, not a festival entry.
  const ekadashi = day.isEkadashi ? day.ekadashiName?.[lang] : undefined;
  if (ekadashi && !names.some((n) => n.includes(ekadashi))) names.unshift(ekadashi);
  const fest = names.slice(0, 2).join(' · ');
  const month = place.stateEn !== 'Odisha' && day.regionalCalendar.isSolarPrimary ? day.regionalCalendar.fullDateLine[lang] : day.lunarMonthName[lang];
  const rahu = day.advanceMuhurtas?.rahuKaal;
  // "11:45 – 01:06 PM": the part of the day once, at the end, so a morning and an evening Rahu Kaal never look alike
  const at = (min: number) => `${pad(Math.floor(min / 60) % 12 || 12)}:${pad(min % 60)}`;
  const shortRahu = (from: number, to: number) => `${w.formatNumber(at(from))} – ${w.formatTime(`${at(to)} ${to < 720 ? 'AM' : 'PM'}`)}`;
  return {
    date: iso(parts),
    head: `${WEEKDAYS[lang][day.weekdayIdx]}, ${w.formatNumber(parts.day)} ${MONTHS[lang][parts.month]}`,
    headShort: `${WEEKDAYS_SHORT[lang][day.weekdayIdx]}, ${w.formatNumber(parts.day)} ${lang === 'en' ? MONTHS.en[parts.month].slice(0, 3) : MONTHS[lang][parts.month]}`,
    month,
    t: p.tithi.number,
    tName: w.tTithiFromKey(p.tithi.nameKey),
    rise: clockMinutes(p.sunrise),
    sun: `${tr(lang, 'ସୂର୍ଯ୍ୟୋଦୟ', 'सूर्योदय', 'Sunrise')} ${w.formatTime(p.sunrise)} · ${tr(lang, 'ସୂର୍ଯ୍ୟାସ୍ତ', 'सूर्यास्त', 'Sunset')} ${w.formatTime(p.sunset)}`,
    rahu: rahu?.[lang] ?? '',
    rahuShort: rahu ? shortRahu(rahu.startMin, rahu.endMin) : '',
    rahuBare: rahu ? w.formatNumber(`${at(rahu.startMin)} – ${at(rahu.endMin)}`) : '',
    fest,
  };
}

/** Every Tithi and Nakshatra that runs in `count` days from the Indian midnight of `from`. */
export function widgetSpans(place: DailyPlace, from: CivilDateParts, count: number, w: WidgetWords): { tithis: WidgetSpan[]; naks: WidgetSpan[] } {
  const last = istInstantFromMinutes(addCivilDays(from, count)).getTime();
  const walk = (pick: (p: ReturnType<typeof calculatePanjika>) => { number: number; nameKey: string; endAt?: number; endTime?: string }, name: (k: string) => string) => {
    const out: WidgetSpan[] = [];
    let at = istInstantFromMinutes(from).getTime();
    while (at < last) {
      const s = pick(calculatePanjika(new Date(at), place.lat, place.lon));
      if (!s.endAt || s.endAt <= at) break;
      out.push({ n: s.number, name: name(s.nameKey), end: s.endAt, clock: w.formatTime(s.endTime ?? '') });
      at = s.endAt + 60000; // a minute into the next one
    }
    return out;
  };
  return { tithis: walk((p) => p.tithi, w.tTithiFromKey), naks: walk((p) => p.nakshatra, w.tNakshatra) };
}

export function widgetWordsOut(lang: Lang): WidgetWordsOut {
  return {
    rahu: tr(lang, 'ରାହୁ କାଳ', 'राहु काल', 'Rahu Kaal'),
    // The same words as limbUntilLabel() on the Panchang page (homeWidget.test.ts compares them)
    until: [
      tr(lang, '{t} ପର୍ଯ୍ୟନ୍ତ', '{t} तक', 'until {t}'),
      tr(lang, 'କାଲି {t} ପର୍ଯ୍ୟନ୍ତ', 'कल {t} तक', 'until tomorrow {t}'),
      tr(lang, 'ପଅରଦିନ {t} ପର୍ଯ୍ୟନ୍ତ', 'परसों {t} तक', 'until {t} (+2d)'),
    ],
    next: tr(lang, 'ତା’ ପରେ {n}', 'फिर {n}', 'then {n}'),
    udaya: tr(lang, 'ଉଦୟ ତିଥି: {n}', 'उदय तिथि: {n}', 'Sunrise Tithi: {n}'),
    udayaSoon: tr(lang, 'ଆସନ୍ତା ଉଦୟ: {n}', 'आगामी सूर्योदय: {n}', 'Upcoming Sunrise: {n}'),
    nakshatra: tr(lang, 'ନକ୍ଷତ୍ର', 'नक्षत्र', 'Nakshatra'),
    ist: tr(lang, 'ଭାରତୀୟ ସମୟ', 'भारतीय समय', 'Indian time'),
  };
}

/** The list without its days: they are added by the maker below, or stay out when a place is needed. */
function frame(lang: Lang, sig: string, place: string): WidgetPayload {
  return {
    v: WIDGET_DATA_VERSION,
    sig,
    place,
    title: tr(lang, 'ଦିବ୍ୟଜ୍ୟୋତି ପାଞ୍ଜି', 'दिव्यज्योति पंचांग', 'DivyaJyoti Panchang'),
    stale: tr(lang, 'ଆଜିର ପାଞ୍ଜି ପାଇଁ ଆପ୍ ଥରେ ଖୋଲନ୍ତୁ', 'आज का पंचांग देखने के लिए ऐप एक बार खोलें', "Open the app once for today's Panchang"),
    words: widgetWordsOut(lang),
    tithis: [],
    naks: [],
    days: [],
  };
}

/** What the widget says while the user has not picked a place. */
export function widgetNeedsPlace(lang: Lang, sig = ''): WidgetPayload {
  return {
    ...frame(lang, sig, ''),
    need: tr(lang, 'ତିଥି ଓ ରାହୁ କାଳ ପାଇଁ ଆପ୍‌ରେ ନିଜ ଜାଗା ବାଛନ୍ତୁ', 'तिथि और राहु काल के लिए ऐप में अपनी जगह चुनें', 'Pick your place in the app to see the Tithi and Rahu Kaal'),
  };
}

/** Works the list out a day at a time, so a slow phone stays smooth: call `step()` until it gives true. */
export function widgetPayloadMaker(place: DailyPlace, today: CivilDateParts, lang: Lang, w: WidgetWords, count = WIDGET_DAYS, sig = ''): { step: () => boolean; payload: () => WidgetPayload } {
  const out = frame(lang, sig, place.name[lang]);
  return {
    step: () => {
      if (out.days.length < count) out.days.push(widgetDayAt(place, addCivilDays(today, out.days.length), lang, w));
      return out.days.length >= count;
    },
    payload: () => ({ ...out, days: [...out.days], ...widgetSpans(place, today, out.days.length, w) }),
  };
}

/** The whole list the widget keeps: today and the next `count - 1` days. */
export function buildWidgetPayload(place: DailyPlace, today: CivilDateParts, lang: Lang, w: WidgetWords, count = WIDGET_DAYS, sig = ''): WidgetPayload {
  const maker = widgetPayloadMaker(place, today, lang, w, count, sig);
  while (!maker.step());
  return maker.payload();
}

/** What the phone says about the widget (AndroidWidgetBridge.info). */
export interface WidgetInfo {
  /** Widgets now on the home screen. */
  count: number;
  /** The phone can put the widget on the home screen from a button in the app. */
  canPin: boolean;
  /** Signature and last day of the list it holds. */
  sig: string;
  until: string;
}

export interface WidgetBridge {
  setDays: (json: string) => boolean;
  setLook?: (json: string) => boolean;
  info?: () => string;
  pin?: () => boolean;
  clear?: () => void;
}

/** The phone's widget bridge, only in the Android app. */
export function widgetBridge(win: unknown = typeof window !== 'undefined' ? window : undefined): WidgetBridge | null {
  const b = (win as { AndroidWidgetBridge?: WidgetBridge } | undefined)?.AndroidWidgetBridge;
  return b && typeof b.setDays === 'function' ? b : null;
}

export function widgetInfo(bridge: WidgetBridge | null = widgetBridge()): WidgetInfo | null {
  try {
    const i = JSON.parse(bridge?.info?.() ?? '') as Partial<WidgetInfo>;
    return { count: Number(i.count) || 0, canPin: i.canPin === true, sig: String(i.sig ?? ''), until: String(i.until ?? '') };
  } catch {
    return null;
  }
}

/** True when the phone still holds enough days made for exactly this place, language and build. */
export function widgetListIsFresh(info: WidgetInfo | null, sig: string, today: CivilDateParts): boolean {
  if (!info || info.sig !== sig || !/^\d{4}-\d{2}-\d{2}$/.test(info.until)) return false;
  return info.until >= iso(addCivilDays(today, WIDGET_DAYS_ENOUGH - 1));
}

/** What the widget says at one moment. */
export interface WidgetNow {
  head: string;
  place: string;
  month: string;
  tithiNo: number;
  tithi: string;
  until: string;
  next: string;
  udaya: string;
  nakshatra: string;
  sun: string;
  rahuLabel: string;
  rahu: string;
  rahuShort: string;
  fest: string;
  /** The next moment at which something above changes (ms). */
  changeAt: number;
}

/**
 * The list read at one moment: the same rules as WidgetMoment.java (null where the widget would ask
 * for a place or to open the app). Used by the small picture in Settings and by the tests.
 */
export function widgetNow(p: WidgetPayload, now: number): WidgetNow | null {
  if (p.need) return null;
  const today = getIstCivilDateParts(new Date(now));
  const day = p.days.find((d) => d.date === iso(today));
  const ti = p.tithis.findIndex((s) => s.end > now);
  const ni = p.naks.findIndex((s) => s.end > now);
  if (!day || ti < 0 || ni < 0) return null;
  const midnight = istInstantFromMinutes(today).getTime();
  const sunrise = midnight + day.rise * 60000;
  const until = (s: WidgetSpan) => p.words.until[Math.max(0, Math.min(2, Math.floor((s.end - midnight) / 86400000)))].replace('{t}', s.clock);
  const t = p.tithis[ti];
  const n = p.naks[ni];
  const after = p.tithis[ti + 1];
  const other = day.t !== t.n;
  return {
    head: day.head,
    place: p.place,
    month: day.month,
    tithiNo: t.n,
    tithi: t.name,
    until: until(t),
    next: after ? p.words.next.replace('{n}', after.name) : '',
    udaya: other ? (now < sunrise ? p.words.udayaSoon : p.words.udaya).replace('{n}', day.tName) : '',
    nakshatra: `${p.words.nakshatra}: ${n.name}, ${until(n)}`,
    sun: day.sun,
    rahuLabel: p.words.rahu,
    rahu: day.rahu,
    rahuShort: day.rahuShort,
    fest: day.fest,
    changeAt: Math.min(midnight + 86400000, t.end, n.end, other && now < sunrise ? sunrise : Infinity),
  };
}
