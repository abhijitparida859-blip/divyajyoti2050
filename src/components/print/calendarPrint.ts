// ============================================================================
//  PRINTED CALENDAR — what goes on each page (no drawing here)
//  Every value comes from the Panchang engine for the chosen place. The design a
//  state starts with is only a suggestion; all designs work for every state.
// ============================================================================
import type { MonthData } from '../calendar/calendarShared';
import { MONTH_NAMES, WEEKDAY_SHORT, cellTithiName, clockMinutes, compactLabel, festName, isGovtHoliday } from '../calendar/calendarShared';
import type { DynamicOdiaDayInfo } from '../../core/panjika/odia_calendar_engine';
import type { ScenicLandscapeKind } from '../../core/social/scenicFramesCatalog';
import { localScriptFor, type LocalScript } from '../../core/print/localScript';

export type PrintLang = 'or' | 'hi' | 'en';
type Tri = { or: string; hi: string; en: string };
export type PrintDesignId = 'picture' | 'big' | 'daily' | 'table';

export const PRINT_DESIGNS: ReadonlyArray<{ id: PrintDesignId; name: Tri; note: Tri; monthOnly?: boolean }> = [
  {
    id: 'picture',
    name: { or: 'ଚିତ୍ର କ୍ୟାଲେଣ୍ଡର', hi: 'चित्र वाला', en: 'Picture' },
    note: { or: 'ଉପରେ ଚିତ୍ର, ତଳେ ମାସ', hi: 'ऊपर चित्र, नीचे महीना', en: 'Picture on top, month below' },
  },
  {
    id: 'big',
    name: { or: 'ବଡ଼ ଅଙ୍କ', hi: 'बड़े अंक', en: 'Big dates' },
    note: { or: 'ଦୂରରୁ ପଢ଼ି ହେବ', hi: 'दूर से पढ़े जाएँ', en: 'Readable from far' },
  },
  {
    id: 'daily',
    name: { or: 'ଦିନକୁ ଗୋଟିଏ ପୃଷ୍ଠା', hi: 'रोज़ का पन्ना', en: 'Daily slips' },
    note: { or: 'କାଟି ପ୍ୟାଡ୍ କରନ୍ତୁ', hi: 'काटकर पैड बनाएँ', en: 'Cut and pin as a pad' },
    monthOnly: true,
  },
  {
    id: 'table',
    name: { or: 'ପୂରା ପାଞ୍ଜି', hi: 'पूरा पंचांग', en: 'Full Panchang' },
    note: { or: 'ସବୁ ବିବରଣୀ, ଛୋଟ ଅକ୍ଷର', hi: 'सारी जानकारी, छोटे अक्षर', en: 'Every detail, small print' },
  },
];

const BIG_STATES = new Set([
  'Uttar Pradesh', 'Madhya Pradesh', 'Bihar', 'Jharkhand', 'Chhattisgarh', 'Rajasthan', 'Uttarakhand', 'Haryana', 'Himachal Pradesh', 'Delhi', 'Chandigarh',
  'Andhra Pradesh', 'Telangana',
]);

/** The design we suggest first in a state. */
export function suggestedDesign(stateEn: string): PrintDesignId {
  if (stateEn === 'Tamil Nadu' || stateEn === 'Puducherry') return 'daily';
  return BIG_STATES.has(stateEn) ? 'big' : 'picture';
}

// ── Colours ─────────────────────────────────────────────────────────────────
export interface PrintInk {
  id: string;
  name: Tri;
  /** Title bar and shop band. */
  main: string;
  /** Thin lines and small accents. */
  gold: string;
  /** Holidays and Sundays. */
  red: string;
  /** Light paper tint. */
  tint: string;
  text: string;
}
export const PRINT_INKS: readonly PrintInk[] = [
  { id: 'sindoor', name: { or: 'ସିନ୍ଦୂର', hi: 'सिंदूरी', en: 'Crimson' }, main: '#9b1c1c', gold: '#d99a1c', red: '#c81e1e', tint: '#fff6ea', text: '#2b1a12' },
  { id: 'neel', name: { or: 'ନୀଳ', hi: 'नीला', en: 'Blue' }, main: '#1e3a8a', gold: '#d99a1c', red: '#c81e1e', tint: '#f2f6ff', text: '#14203f' },
  { id: 'tulsi', name: { or: 'ତୁଳସୀ ସବୁଜ', hi: 'तुलसी हरा', en: 'Green' }, main: '#0f5b41', gold: '#cf8f17', red: '#b91c1c', tint: '#f1faf4', text: '#12291f' },
  { id: 'kesar', name: { or: 'କେଶରୀ', hi: 'केसरिया', en: 'Saffron' }, main: '#b4440c', gold: '#8a1c1c', red: '#b91c1c', tint: '#fff5ea', text: '#331a0c' },
  { id: 'jamun', name: { or: 'ଜାମୁ', hi: 'जामुनी', en: 'Purple' }, main: '#5b1f7a', gold: '#c98d14', red: '#be123c', tint: '#faf4ff', text: '#2a1338' },
];

// ── Pictures: app-drawn scenes, one for each month ──────────────────────────
const SCENES: readonly ScenicLandscapeKind[] = [
  'sunflower_meadow', 'lotus_pond', 'rose_jharokha', 'parijat_blossom', 'himalayan_dawn', 'puri_sunrise',
  'peacock_garden', 'bansuri_plume', 'marigold_arch', 'kalash_aarti', 'diya_toran', 'swarna_mandir',
];
/** Scenes that show a place of one state are used only there. */
const STATE_SCENES: Record<string, Partial<Record<number, ScenicLandscapeKind>>> = {
  Odisha: { 0: 'konark_beach', 1: 'chilika_swans' },
  'Uttar Pradesh': { 0: 'varanasi_ghat', 5: 'marble_reflection' },
};
export function sceneForMonth(month: number, stateEn: string): ScenicLandscapeKind {
  const own = STATE_SCENES[stateEn]?.[month];
  if (own) return own;
  const s = SCENES[month];
  return s === 'puri_sunrise' && stateEn !== 'Odisha' ? 'hibiscus_temple' : s;
}

// ── The month as printed ────────────────────────────────────────────────────
export interface PrintDay {
  d: number;
  wd: number;
  num: string;
  /** Day of the regional solar month (Odia, Bengali, Tamil…), where the state counts by it. */
  regional: string;
  regionalMonth: string;
  tithi: string;
  nakshatra: string;
  /** Festivals first, then Ekadashi and monthly vrats. */
  names: string[];
  holiday: boolean;
  moon: 'full' | 'new' | null;
}
export interface PrintMonth {
  year: number;
  month: number;
  yearNum: string;
  monthName: string;
  weekdays: readonly string[];
  local: LocalScript | null;
  /** "Margashirsha – Pausha" */
  regionalSpan: string;
  era: string;
  days: PrintDay[];
  /** Festival list: "16 Dhanu Sankranti". */
  festivals: { num: string; text: string; holiday: boolean }[];
  ekadashi: string;
  purnima: string;
  amavasya: string;
  wedding: string;
  housewarming: string;
}

type Num = (n: number | string) => string;

/** Weeks of the month: each one has 7 places, empty ones are null. */
export function printWeeks(days: PrintDay[]): (PrintDay | null)[][] {
  const cells: (PrintDay | null)[] = [...Array<null>(days[0]?.wd ?? 0).fill(null), ...days];
  while (cells.length % 7) cells.push(null);
  return Array.from({ length: cells.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7));
}

const solarDayOf = (d: DynamicOdiaDayInfo) =>
  d.stateEn === 'Odisha' ? d.odiaSolarDay : d.regionalCalendar.isSolarPrimary ? d.regionalCalendar.primaryDayNumber : undefined;
const bareMonth = (s: string) => s.replace(/\s*\([^)]*\)/g, '').replace(/\s*(ଚାନ୍ଦ୍ରମାସ|चंद्र मास|Lunar Month)/g, '').trim();
const regionalMonthOf = (d: DynamicOdiaDayInfo, lang: PrintLang) =>
  bareMonth(d.stateEn === 'Odisha'
    ? (lang === 'or' ? d.odiaSolarMonth.nameOr : lang === 'hi' ? d.odiaSolarMonth.nameHi : d.odiaSolarMonth.nameEn)
    : d.regionalCalendar.primaryMonthName[lang]);

/** The engine marks both days when a Purnima / Amavasya is there at two sunrises; a printed
 *  calendar names one, the day of the vrat (the second one). */
export function isOneMoonDay(days: DynamicOdiaDayInfo[], i: number, kind: 'isPurnima' | 'isAmavasya'): boolean {
  const d = days[i];
  if (!d[kind]) return false;
  const next = days[i + 1];
  if (next) return !next[kind];
  const t = d.tithiTiming;
  const again = (t.endsNextDay || t.endHour >= 24) && (t.endHour % 24) * 60 + t.endMinute > (clockMinutes(d.panjika.sunrise) ?? 360);
  return !(again && d.tithiNumber === (kind === 'isPurnima' ? 15 : 30));
}

export function buildPrintMonth(data: MonthData, opts: {
  stateEn: string;
  language: PrintLang;
  num: Num;
  tithiName: (key: string) => string;
  nakshatraName: (key: string) => string;
  useLocalScript: boolean;
}): PrintMonth {
  const { language: lang, num } = opts;
  const first = data.days[0];
  const { gregorianYear: year, gregorianMonth: month } = first;
  const weddingDays = new Set(data.muhurtas.filter((m) => m.type === 'vivaha').map((m) => Number(m.dateStr.slice(8, 10))));
  const homeDays = new Set(data.muhurtas.filter((m) => m.type === 'gruhapravesha').map((m) => Number(m.dateStr.slice(8, 10))));

  const oneDay = (i: number, kind: 'isPurnima' | 'isAmavasya') => isOneMoonDay(data.days, i, kind);
  const days = data.days.map((d, i): PrintDay => {
    // A low cell has room for one name only: public holidays first, then festivals, then Sankranti
    const rank = (f: (typeof d.festivals)[number]) => (f.isGovernmentHoliday ? 0 : /sankranti/i.test(f.nameEn) ? 2 : 1);
    const names = [...d.festivals].sort((a, b) => rank(a) - rank(b)).map((f) => compactLabel(festName(f, lang)));
    if (d.isEkadashi && !names.some((n) => /ଏକାଦଶୀ|एकादशी|ekadashi/i.test(n))) names.push(compactLabel(d.ekadashiName?.[lang] || ''));
    for (const v of data.vrats[i]) names.push(compactLabel(v.name[lang]));
    const solar = solarDayOf(d);
    return {
      d: d.dayOfMonth,
      wd: d.weekdayIdx,
      num: num(d.dayOfMonth),
      regional: solar ? num(solar) : '',
      regionalMonth: regionalMonthOf(d, lang),
      tithi: `${d.isShukla ? (lang === 'or' ? 'ଶୁ.' : lang === 'hi' ? 'शु.' : 'S.') : lang === 'or' ? 'କୃ.' : lang === 'hi' ? 'कृ.' : 'K.'} ${cellTithiName(d.tithiNumber, opts.tithiName(d.panjika.tithi.nameKey), lang)}`,
      nakshatra: opts.nakshatraName(d.panjika.nakshatra.nameKey),
      names: [...new Set(names.filter(Boolean))],
      holiday: d.weekdayIdx === 0 || isGovtHoliday(d),
      moon: oneDay(i, 'isPurnima') ? 'full' : oneDay(i, 'isAmavasya') ? 'new' : null,
    };
  });

  const datesOf = (pick: (d: DynamicOdiaDayInfo, i: number) => boolean) => data.days.filter(pick).map((d) => num(d.dayOfMonth)).join(', ');
  const last = data.days[data.days.length - 1];
  const a = regionalMonthOf(first, lang);
  const b = regionalMonthOf(last, lang);
  return {
    year,
    month,
    yearNum: num(year),
    monthName: MONTH_NAMES[lang][month],
    weekdays: WEEKDAY_SHORT[lang],
    local: opts.useLocalScript ? localScriptFor(opts.stateEn, lang) : null,
    regionalSpan: a === b ? a : `${a} – ${b}`,
    era: last.regionalCalendar.primaryEra[lang],
    days,
    festivals: data.days.flatMap((d) =>
      d.festivals.map((f) => ({ num: num(d.dayOfMonth), text: compactLabel(festName(f, lang)), holiday: Boolean(f.isGovernmentHoliday) }))
    ),
    ekadashi: datesOf((d) => d.isEkadashi),
    purnima: datesOf((_, i) => oneDay(i, 'isPurnima')),
    amavasya: datesOf((_, i) => oneDay(i, 'isAmavasya')),
    wedding: [...weddingDays].sort((x, y) => x - y).map(num).join(', '),
    housewarming: [...homeDays].sort((x, y) => x - y).map(num).join(', '),
  };
}

/** Rows of one daily slip. Times are for the chosen place. */
export interface PrintSlipRow { label: string; value: string; tone?: 'good' | 'bad' }
export function slipRows(d: DynamicOdiaDayInfo, opts: {
  language: PrintLang;
  time: (clock: string) => string;
  tithiName: (key: string) => string;
  nakshatraName: (key: string) => string;
}): PrintSlipRow[] {
  const { language: lang } = opts;
  const L = (or: string, hi: string, en: string) => (lang === 'or' ? or : lang === 'hi' ? hi : en);
  const until = (t: DynamicOdiaDayInfo['tithiTiming'] | DynamicOdiaDayInfo['nakshatraTiming']) => {
    const h = ((t.endHour % 24) + 24) % 24;
    const clock = opts.time(`${String(h % 12 || 12).padStart(2, '0')}:${String(t.endMinute).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`);
    const next = t.endsNextDay || t.endHour >= 24;
    return L(`${next ? 'ପରଦିନ ' : ''}${clock} ପର୍ଯ୍ୟନ୍ତ`, `${next ? 'अगले दिन ' : ''}${clock} तक`, `until ${clock}${next ? ' next day' : ''}`);
  };
  const rows: PrintSlipRow[] = [
    { label: L('ତିଥି', 'तिथि', 'Tithi'), value: `${opts.tithiName(d.panjika.tithi.nameKey)} · ${until(d.tithiTiming)}` },
    { label: L('ନକ୍ଷତ୍ର', 'नक्षत्र', 'Nakshatra'), value: `${opts.nakshatraName(d.panjika.nakshatra.nameKey)} · ${until(d.nakshatraTiming)}` },
    { label: L('ସୂର୍ଯ୍ୟ', 'सूर्य', 'Sun'), value: `${opts.time(d.panjika.sunrise)} – ${opts.time(d.panjika.sunset)}` },
  ];
  const gowri = d.regionalCalendar.tamilTimings?.gowriDay;
  const adv = d.advanceMuhurtas;
  if (gowri?.length) rows.push({ label: L('ନଲ୍ଲ ନେରମ୍', 'नल्ल नेरम', 'Nalla Neram'), value: gowri.slice(0, 2).map((g) => g.window[lang]).join(', '), tone: 'good' });
  else if (adv && adv.abhijit.isAuspicious !== false) rows.push({ label: L('ଅଭିଜିତ୍', 'अभिजित', 'Abhijit'), value: adv.abhijit[lang], tone: 'good' });
  if (adv) {
    rows.push({ label: L('ରାହୁ କାଳ', 'राहु काल', 'Rahu Kaal'), value: adv.rahuKaal[lang], tone: 'bad' });
    rows.push({ label: L('ଯମଗଣ୍ଡ', 'यमगंड', 'Yamaganda'), value: adv.yamaganda[lang], tone: 'bad' });
  }
  return rows;
}

/** Which year a 12-month calendar starts with: from October people print next year's. */
export const defaultPrintYear = (today: Date) => today.getFullYear() + (today.getMonth() >= 9 ? 1 : 0);
