// ============================================================================
//  PRINTED CALENDAR — what goes on each page (no drawing here)
//  Every value comes from the Panchang engine for the chosen place. The design a
//  state starts with is only a suggestion; all designs work for every state.
// ============================================================================
import { sceneForState } from '../../core/ui/regionalScenes';
import { addCivilDays, istInstantFromMinutes } from '../../core/astronomy/istTime';
import { tithiNumberAt } from '../../core/panjika/monthlyVrats';
import type { MonthData } from '../calendar/calendarShared';
import { MONTH_NAMES, WEEKDAY_SHORT, cellTithiName, clockMinutes, compactLabel, festName, isGovtHoliday } from '../calendar/calendarShared';
import type { DynamicOdiaDayInfo } from '../../core/panjika/odia_calendar_engine';
import type { ScenicLandscapeKind } from '../../core/social/scenicFramesCatalog';
import { localScriptFor, type LocalScript } from '../../core/print/localScript';
import { getNorthSamvatsaraForYear } from '../../core/panjika/regionalCalendars';

/** Weekdays in English, under the local ones on the page with weekdays at the side. */
export const WEEKDAYS_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

export type PrintLang = 'or' | 'hi' | 'en';
/** Letters of the printed page (paper does not follow the app's font or text size). */
export const PAPER_FONT =
  "'Outfit', 'Noto Sans Devanagari', 'Noto Sans Oriya', 'Noto Sans Bengali', 'Noto Sans Tamil', 'Noto Sans Telugu', 'Noto Sans Kannada', 'Noto Sans Malayalam', 'Noto Sans Gujarati', 'Noto Sans Gurmukhi', 'Nirmala UI', sans-serif";
type Tri = { or: string; hi: string; en: string };
export type PrintDesignId = 'regional' | 'agent' | 'picture' | 'big' | 'daily';

export const PRINT_DESIGNS: ReadonlyArray<{ id: PrintDesignId; name: Tri; note: Tri; monthOnly?: boolean }> = [
  {
    id: 'regional',
    name: { or: 'ରାଜ୍ୟ ଢଙ୍ଗ', hi: 'राज्य का ढंग', en: 'State style' },
    note: { or: 'ଆପଣଙ୍କ ରାଜ୍ୟରେ ଯେମିତି ଛପା ହୁଏ', hi: 'जैसा आपके राज्य में छपता है', en: 'Laid out the way your state prints it' },
  },
  {
    id: 'agent',
    name: { or: 'ନାମ ଓ ବିଜ୍ଞାପନ', hi: 'नाम व विज्ञापन', en: 'Name and advert' },
    note: { or: 'ଉପରେ ବଡ଼ ନାମ, ବାର ବାମରେ, ଡାହାଣରେ ପର୍ବ, ତଳେ ବିଜ୍ଞାପନ', hi: 'ऊपर बड़ा नाम, बाएँ वार, दाएँ पर्व, नीचे विज्ञापन', en: 'Large name on top, weekdays at the side, festivals right, advert below' },
  },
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
];

/** The design we suggest first: the state's own way of printing, in every state. */
export function suggestedDesign(_stateEn: string): PrintDesignId {
  return 'regional';
}

// ── State styles ────────────────────────────────────────────────────────────
// How wall calendars are usually laid out in each region: which second date a day carries, whether
// the Tithi or the Nakshatra is read, and what the bottom of the page holds. The art (border motif)
// is drawn by the app; no printer's design, name or picture is copied.
export type PrintStyleId = 'odia' | 'purba' | 'tamil' | 'kerala' | 'deccan' | 'marathi' | 'gujarati' | 'punjabi' | 'north';
export type PrintBottom = 'lists' | 'kaal' | 'choghadiya' | 'notes';
export interface PrintStyle {
  id: PrintStyleId;
  name: Tri;
  /** What the page shows, in one line, for the design card. */
  note: Tri;
  /** What a day cell reads under its date. */
  cell: 'tithi' | 'nakshatra' | 'both';
  /** The regional solar date in its own box beside the civil date. */
  solarBox: boolean;
  bottom: PrintBottom;
}
/** Each region's own page colour until the user picks one, so neighbouring states never print alike. */
export const REGION_INK: Record<PrintStyleId, string> = {
  odia: 'sindoor', purba: 'jamun', tamil: 'kesar', kerala: 'tulsi', deccan: 'neel',
  marathi: 'kesar', gujarati: 'jamun', punjabi: 'neel', north: 'sindoor',
};
export const PRINT_STYLES: Record<PrintStyleId, PrintStyle> = {
  odia: {
    id: 'odia', cell: 'tithi', solarBox: true, bottom: 'lists',
    name: { or: 'ଓଡ଼ିଶା ପାଞ୍ଜି ଢଙ୍ଗ', hi: 'ओड़िशा पांजी ढंग', en: 'Odisha panji style' },
    note: { or: 'ଓଡ଼ିଆ ସୌର ଦିନ, ତିଥି, ପର୍ବ, ପଟ୍ଟଚିତ୍ର ଧାଡ଼ି', hi: 'ओड़िया सौर दिन, तिथि, पर्व, पट्टचित्र किनारी', en: 'Odia solar day, Tithi, festivals, pattachitra border' },
  },
  purba: {
    id: 'purba', cell: 'tithi', solarBox: true, bottom: 'lists',
    name: { or: 'ବଙ୍ଗ-ଅସମ ଢଙ୍ଗ', hi: 'बंगाल-असम ढंग', en: 'Bengal and Assam style' },
    note: { or: 'ସୌର ମାସର ଦିନ, ତିଥି, ଆଲପନା ଧାଡ଼ି', hi: 'सौर मास का दिन, तिथि, अल्पना किनारी', en: 'Solar month day, Tithi, alpana border' },
  },
  tamil: {
    id: 'tamil', cell: 'both', solarBox: true, bottom: 'kaal',
    name: { or: 'ତାମିଲ ଢଙ୍ଗ', hi: 'तमिल ढंग', en: 'Tamil style' },
    note: { or: 'ତାମିଲ ମାସ ଦିନ, ତିଥି-ନକ୍ଷତ୍ର, ରାହୁ-ଯମ-ଗୁଳିକ ସାରଣୀ', hi: 'तमिल मास दिन, तिथि-नक्षत्र, राहु-यम-गुलिक सारणी', en: 'Tamil month day, Tithi and Nakshatra, Rahu-Yama-Gulika table' },
  },
  kerala: {
    id: 'kerala', cell: 'nakshatra', solarBox: true, bottom: 'kaal',
    name: { or: 'କେରଳ ଢଙ୍ଗ', hi: 'केरल ढंग', en: 'Kerala style' },
    note: { or: 'ମଲୟାଳମ ମାସ ଦିନ, ନକ୍ଷତ୍ର, କସବୁ ଧାଡ଼ି', hi: 'मलयालम मास दिन, नक्षत्र, कसवु किनारी', en: 'Malayalam month day, Nakshatra, kasavu border' },
  },
  deccan: {
    id: 'deccan', cell: 'both', solarBox: false, bottom: 'kaal',
    name: { or: 'ତେଲୁଗୁ-କନ୍ନଡ଼ ଢଙ୍ଗ', hi: 'तेलुगु-कन्नड़ ढंग', en: 'Telugu and Kannada style' },
    note: { or: 'ତିଥି-ନକ୍ଷତ୍ର, ରାହୁ-ଯମ-ଗୁଳିକ ସାରଣୀ, ମୁଗ୍ଗୁଲୁ ଧାଡ଼ି', hi: 'तिथि-नक्षत्र, राहु-यम-गुलिक सारणी, मुग्गुलु किनारी', en: 'Tithi and Nakshatra, Rahu-Yama-Gulika table, muggulu border' },
  },
  marathi: {
    id: 'marathi', cell: 'tithi', solarBox: false, bottom: 'notes',
    name: { or: 'ମରାଠୀ ଢଙ୍ଗ', hi: 'मराठी ढंग', en: 'Marathi style' },
    note: { or: 'ତିଥି, ପର୍ବ, ଲେଖିବା ପାଇଁ ଟିପ୍ପଣୀ ଘର', hi: 'तिथि, पर्व, लिखने के लिए नोट्स की जगह', en: 'Tithi, festivals, ruled space for notes' },
  },
  gujarati: {
    id: 'gujarati', cell: 'tithi', solarBox: false, bottom: 'choghadiya',
    name: { or: 'ଗୁଜରାଟୀ ଢଙ୍ଗ', hi: 'गुजराती ढंग', en: 'Gujarati style' },
    note: { or: 'ତିଥି, ବାର ଅନୁସାରେ ଚୌଘଡ଼ିଆ ସାରଣୀ, ବାନ୍ଧନୀ ଧାଡ଼ି', hi: 'तिथि, वार के अनुसार चौघड़िया सारणी, बांधनी किनारी', en: 'Tithi, Choghadiya table by weekday, bandhani border' },
  },
  punjabi: {
    id: 'punjabi', cell: 'tithi', solarBox: true, bottom: 'lists',
    name: { or: 'ପଞ୍ଜାବୀ ଢଙ୍ଗ', hi: 'पंजाबी ढंग', en: 'Punjabi style' },
    note: { or: 'ସଂଗ୍ରାନ୍ଦ, ପୂରନମାସୀ, ମସ୍ୟା, ଫୁଲକାରୀ ଧାଡ଼ି', hi: 'संगरांद, पूरनमाशी, मस्या, फुलकारी किनारी', en: 'Sangrand, Puranmashi, Masya, phulkari border' },
  },
  north: {
    id: 'north', cell: 'tithi', solarBox: false, bottom: 'lists',
    name: { or: 'ଉତ୍ତର ଭାରତ ଢଙ୍ଗ', hi: 'उत्तर भारत ढंग', en: 'North India style' },
    note: { or: 'ବଡ଼ ତାରିଖ, ତିଥି, ବିବାହ ଦିନ, ତୋରଣ ଧାଡ଼ି', hi: 'बड़ी तारीख, तिथि, विवाह के दिन, तोरण किनारी', en: 'Big dates, Tithi, wedding days, toran border' },
  },
};
const STYLE_OF_STATE: Record<string, PrintStyleId> = {
  Odisha: 'odia',
  'West Bengal': 'purba', Tripura: 'purba', 'Andaman and Nicobar Islands': 'purba', Assam: 'purba', 'Arunachal Pradesh': 'purba',
  Meghalaya: 'purba', Manipur: 'purba', Mizoram: 'purba', Nagaland: 'purba', Sikkim: 'purba',
  'Tamil Nadu': 'tamil', Puducherry: 'tamil',
  Kerala: 'kerala', Lakshadweep: 'kerala',
  'Andhra Pradesh': 'deccan', Telangana: 'deccan', Karnataka: 'deccan',
  Maharashtra: 'marathi', Goa: 'marathi',
  Gujarat: 'gujarati', 'Dadra and Nagar Haveli and Daman and Diu': 'gujarati',
  Punjab: 'punjabi', Chandigarh: 'punjabi',
};
/** The print style of a state; every other state and UT reads the North Indian way. */
export function printStyleFor(stateEn: string): PrintStyle {
  return PRINT_STYLES[STYLE_OF_STATE[stateEn] ?? 'north'];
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
  { id: 'gulabi', name: { or: 'ରାଣୀ ଗୋଲାପୀ', hi: 'रानी गुलाबी', en: 'Rani pink' }, main: '#a0185a', gold: '#d99a1c', red: '#c81e1e', tint: '#fff3f8', text: '#33101f' },
  { id: 'samudra', name: { or: 'ସମୁଦ୍ର ନୀଳ', hi: 'समुद्री', en: 'Teal' }, main: '#0b5f6b', gold: '#cf8f17', red: '#b91c1c', tint: '#effafa', text: '#0f2a2e' },
  { id: 'gerua', name: { or: 'ଗେରୁଆ', hi: 'गेरुआ', en: 'Earth brown' }, main: '#7c3f10', gold: '#c98d14', red: '#b91c1c', tint: '#fdf6ee', text: '#2e1a0c' },
  { id: 'kajal', name: { or: 'କଜ୍ଜଳ', hi: 'काजल', en: 'Charcoal' }, main: '#2b2b33', gold: '#c49a2c', red: '#c81e1e', tint: '#f6f5f2', text: '#1c1c22' },
];

// ── Pictures: app-drawn scenes, one for each month ──────────────────────────
const SCENES: readonly ScenicLandscapeKind[] = [
  'sunflower_meadow', 'lotus_pond', 'rose_jharokha', 'parijat_blossom', 'himalayan_dawn', 'puri_sunrise',
  'peacock_garden', 'bansuri_plume', 'marigold_arch', 'kalash_aarti', 'diya_toran', 'swarna_mandir',
];
/** The state's own scene first (core/ui/regionalScenes: places are shown only in their own state). */
export function sceneForMonth(month: number, stateEn: string): ScenicLandscapeKind {
  const own = sceneForState(month, stateEn);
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
  /** Tithi at sunrise, 1–15 Shukla, 16–30 Krishna (draws the Moon's shape). */
  tithiNo: number;
  ekadashi: boolean;
  wedding: boolean;
  housewarming: boolean;
  /** Name of the public holiday of the day ('' on an ordinary Sunday). */
  holidayName: string;
  /** The regional solar month whose first day this is ('' on other days). */
  newMonth: string;
  /** Short clock times for the day box ("6:12"). */
  sunrise: string;
  sunset: string;
  rahu: string;
  /** The family's own Tithi dates that fall on this day. */
  family: string[];
  /** Sign of the Moon at sunrise. */
  moonSign: string;
  /** Second or fourth Saturday: banks are closed all over India (since September 2015). */
  bankSaturday: boolean;
}
/** What a day box of the State style page shows. */
export type PrintShowKey = 'tithi' | 'moon' | 'fest' | 'wedding' | 'family' | 'nakshatra' | 'sun' | 'rahu';
export type PrintShow = Record<PrintShowKey, boolean>;
export const PRINT_SHOW_KEYS: readonly PrintShowKey[] = ['tithi', 'moon', 'fest', 'wedding', 'family', 'nakshatra', 'sun', 'rahu'];
/** What a style shows before the user changes it. */
export function defaultShow(style: PrintStyle, design: PrintDesignId = 'regional'): PrintShow {
  const both = design === 'agent';
  return { tithi: both || style.cell !== 'nakshatra', moon: true, fest: true, wedding: true, family: true, nakshatra: both || style.cell !== 'tithi', sun: false, rahu: false };
}
/** A small month (the one before and after, and the year page). */
export interface PrintMiniMonth {
  month: number;
  year: number;
  title: string;
  firstWd: number;
  nums: string[];
}
export interface PrintMonth {
  year: number;
  month: number;
  yearNum: string;
  monthName: string;
  monthNameEn: string;
  weekdays: readonly string[];
  local: LocalScript | null;
  /** "Margashirsha – Pausha" */
  regionalSpan: string;
  era: string;
  /** The year in every count the state uses: its own first, then Vikram, Shaka and Kali. */
  eras: string[];
  /** Name of the year in the cycle of 60 ('' where the state does not use one). */
  samvatsara: string;
  days: PrintDay[];
  /** Festival list: "16 Dhanu Sankranti". */
  festivals: { num: string; text: string; holiday: boolean }[];
  /** The same list with a name that comes back (a weekly vrat) written once: "3, 10, 17 Manabasa Gurubara". */
  festGroups: { nums: string; text: string; holiday: boolean }[];
  /** Everything the days carry, Ekadashi and monthly vrats too, for a page with a long festival column. */
  dayList: { nums: string; text: string; holiday: boolean }[];
  /** Writes a number in the page's numerals. */
  numOf: (n: number) => string;
  /** Sunrise and sunset of days 1, 8, 15, 22 and 29. */
  sunRows: { num: string; rise: string; set: string }[];
  prev: PrintMiniMonth;
  next: PrintMiniMonth;
  /** Dates of the months before and after that fill the empty boxes of the first and last week. */
  lead: string[];
  trail: string[];
  /** 1 … 8 in the reader's numbers (Choghadiya table head). */
  partNums: string[];
  ekadashi: string;
  purnima: string;
  amavasya: string;
  wedding: string;
  housewarming: string;
  upanayana: string;
  /** Days on which a regional solar month begins (Sangrand in Punjab). */
  solarStarts: string;
  /** Rahu, Yama and Gulika of the first day of each weekday in the month. */
  kaal: PrintKaalRow[];
  /** The eight day Choghadiyas of the first day of each weekday, with start times. */
  chogha: PrintChoghaRow[];
  /** Start times of the eight day parts on one day near the middle of the month. */
  choghaTimes: { date: string; starts: string[] } | null;
}
export interface PrintKaalRow { wd: number; date: string; rahu: string; yama: string; gulika: string }
export interface PrintChoghaRow { wd: number; date: string; slots: { name: string; start: string; nature: 'shubh' | 'ashubh' | 'char' }[] }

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

const moonSignOf = (d: DynamicOdiaDayInfo, lang: PrintLang) => {
  const r = d.chandraRashiInfo;
  return lang === 'or' ? r.rashiOr : lang === 'hi' ? r.rashiHi : /\((\w+)\)/.exec(r.rashiEn)?.[1] ?? r.rashiEn;
};
/** The state's own years first ("Gajapati 5 Anka • Amli 1434" gives two), then the common ones it does not name already. */
function erasOf(d: DynamicOdiaDayInfo, lang: PrintLang, num: Num): string[] {
  const c = d.regionalCalendar;
  const own = [c.primaryEra, c.secondaryEra].flatMap((e) => (e ? e[lang].split(' • ') : []));
  const en = `${c.primaryEra.en} ${c.secondaryEra?.en ?? ''}`;
  const word = (or: string, hi: string, english: string, n: number) => `${lang === 'or' ? or : lang === 'hi' ? hi : english} ${num(n)}`;
  if (!/Vikram|Bikrami/.test(en)) own.push(word('ବିକ୍ରମ ସମ୍ବତ୍', 'विक्रम संवत्', 'Vikram Samvat', c.vikramSamvatYear));
  if (!/Shaka/.test(en)) own.push(word('ଶକାବ୍ଦ', 'शक संवत्', 'Shaka', c.shakaSamvatYear));
  own.push(word('କଳି ଯୁଗ', 'कलियुग', 'Kali Yuga', c.kaliyugaYear));
  return [...new Set(own)];
}
/** Odisha's printed calendars carry the northern name of the year (2083 = Raudra). */
function samvatsaraOf(d: DynamicOdiaDayInfo, lang: PrintLang): string {
  const c = d.regionalCalendar;
  const name = c.samvatsara ?? (d.stateEn === 'Odisha' ? getNorthSamvatsaraForYear(c.vikramSamvatYear - 57) : undefined);
  return name ? `${name[lang]} ${lang === 'or' ? 'ସମ୍ବତ୍ସର' : lang === 'hi' ? 'संवत्सर' : 'Samvatsara'}` : '';
}

/** The engine marks both days when a Purnima / Amavasya is there at two sunrises; a printed
 *  calendar names one, the first (the tithi fills that whole day: Amavasya 2 Sep 2024, Purnima 29 Jun 2026). */
export function isOneMoonDay(days: DynamicOdiaDayInfo[], i: number, kind: 'isPurnima' | 'isAmavasya'): boolean {
  const d = days[i];
  if (!d[kind]) return false;
  const prev = days[i - 1];
  if (prev) return !prev[kind];
  // First day of the list: was the same tithi already there at yesterday's sunrise?
  const before = addCivilDays({ year: d.gregorianYear, month: d.gregorianMonth, day: d.dayOfMonth }, -1);
  const tithi = kind === 'isPurnima' ? 15 : 30;
  return !(d.tithiNumber === tithi && tithiNumberAt(istInstantFromMinutes(before, clockMinutes(d.panjika.sunrise) ?? 360)) === tithi);
}

/** The weeks as five columns: the days of a sixth week stand in the empty boxes of the first one, as wall calendars print them. */
export function fiveColumns(days: PrintDay[]): (PrintDay | null)[][] {
  const weeks = printWeeks(days);
  return weeks.length < 6 ? weeks : [weeks[0].map((d, i) => d ?? weeks[5][i]), ...weeks.slice(1, 5)];
}

/** Dates as a list, days in a row written once: "2, 3, 9–11, 25–28". */
export function dateRuns(dates: readonly number[], num: Num): string {
  const all = [...new Set(dates)].sort((x, y) => x - y);
  const out: string[] = [];
  for (let i = 0; i < all.length; ) {
    let j = i;
    while (all[j + 1] === all[j] + 1) j++;
    if (j - i >= 2) out.push(`${num(all[i])}–${num(all[j])}`);
    else for (let k = i; k <= j; k++) out.push(num(all[k]));
    i = j + 1;
  }
  return out.join(', ');
}

export function buildPrintMonth(data: MonthData, opts: {
  stateEn: string;
  language: PrintLang;
  num: Num;
  tithiName: (key: string) => string;
  nakshatraName: (key: string) => string;
  useLocalScript: boolean;
  /** Writes a clock time ("06:12 AM") in the reader's numbers; plain when left out. */
  time?: (clock: string) => string;
  /** The family's Tithi dates of this month by day of the month (already in the reader's words). */
  family?: Record<number, string[]>;
}): PrintMonth {
  const { language: lang, num } = opts;
  const first = data.days[0];
  const { gregorianYear: year, gregorianMonth: month } = first;
  const weddingDays = new Set(data.muhurtas.filter((m) => m.type === 'vivaha').map((m) => Number(m.dateStr.slice(8, 10))));
  const upanayana = data.muhurtas.filter((m) => m.type === 'bratopanayana').map((m) => Number(m.dateStr.slice(8, 10)));
  const homeDays = new Set(data.muhurtas.filter((m) => m.type === 'gruhapravesha').map((m) => Number(m.dateStr.slice(8, 10))));

  const oneDay = (i: number, kind: 'isPurnima' | 'isAmavasya') => isOneMoonDay(data.days, i, kind);
  const days = data.days.map((d, i): PrintDay => {
    // A low cell has room for one name only: public holidays first, then festivals, then Sankranti
    const rank = (f: (typeof d.festivals)[number]) => (f.isGovernmentHoliday ? 0 : /sankranti/i.test(f.nameEn) ? 2 : 1);
    const names = [...d.festivals].sort((a, b) => rank(a) - rank(b)).map((f) => compactLabel(festName(f, lang)));
    if (d.isEkadashi && !names.some((n) => /ଏକାଦଶୀ|एकादशी|ekadashi/i.test(n))) names.push(compactLabel(d.ekadashiName?.[lang] || ''));
    for (const v of data.vrats[i]) names.push(compactLabel(v.name[lang]));
    const solar = solarDayOf(d);
    const govt = [...d.festivals].filter((f) => f.isGovernmentHoliday)[0];
    const sunMin = clockMinutes(d.panjika.sunrise);
    const setMin = clockMinutes(d.panjika.sunset);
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
      tithiNo: d.tithiNumber,
      ekadashi: Boolean(d.isEkadashi),
      wedding: weddingDays.has(d.dayOfMonth),
      housewarming: homeDays.has(d.dayOfMonth),
      holidayName: govt ? compactLabel(festName(govt, lang)) : '',
      newMonth: solar === 1 ? regionalMonthOf(d, lang) : '',
      sunrise: sunMin === null ? '' : shortClock(sunMin, num),
      sunset: setMin === null ? '' : shortClock(setMin, num),
      rahu: shortRange(d.advanceMuhurtas?.rahuKaal.en ?? '', num),
      family: opts.family?.[d.dayOfMonth] ?? [],
      moonSign: moonSignOf(d, lang),
      bankSaturday: d.weekdayIdx === 6 && year >= 2016 && [2, 4].includes(Math.ceil(d.dayOfMonth / 7)),
    };
  });

  const datesOf = (pick: (d: DynamicOdiaDayInfo, i: number) => boolean) => data.days.filter(pick).map((d) => num(d.dayOfMonth)).join(', ');
  const clock = (min: number) => {
    const m = ((Math.round(min) % 1440) + 1440) % 1440;
    const h = Math.floor(m / 60);
    const text = `${String(h % 12 || 12).padStart(2, '0')}:${String(m % 60).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
    return opts.time ? opts.time(text) : text;
  };
  // The first day of each weekday stands for its weekday in the tables (its date is printed with it)
  const firstOfWeekday = [0, 1, 2, 3, 4, 5, 6].map((wd) => data.days.find((d) => d.weekdayIdx === wd)).filter((d): d is DynamicOdiaDayInfo => Boolean(d));
  const kaal: PrintKaalRow[] = firstOfWeekday.flatMap((d) => {
    const a = d.advanceMuhurtas;
    return a ? [{ wd: d.weekdayIdx, date: num(d.dayOfMonth), rahu: a.rahuKaal[lang], yama: a.yamaganda[lang], gulika: a.gulikaKaal[lang] }] : [];
  });
  const mid = data.days[Math.min(14, data.days.length - 1)];
  const midSlots = mid.choghadiya?.dayChoghadiya ?? [];
  const choghaTimes = midSlots.length ? { date: num(mid.dayOfMonth), starts: midSlots.map((x) => clock(x.startMinutes)) } : null;
  const chogha: PrintChoghaRow[] = firstOfWeekday.flatMap((d) => {
    const c = d.choghadiya?.dayChoghadiya;
    if (!c?.length) return [];
    return [{
      wd: d.weekdayIdx,
      date: num(d.dayOfMonth),
      slots: c.map((s) => ({ name: lang === 'or' ? s.nameOr : lang === 'hi' ? s.nameHi : s.nameEn, start: clock(s.startMinutes), nature: s.nature })),
    }];
  });
  const last = data.days[data.days.length - 1];
  const festivals = data.days.flatMap((d) =>
    d.festivals.map((f) => ({ num: num(d.dayOfMonth), text: compactLabel(festName(f, lang)), holiday: Boolean(f.isGovernmentHoliday) }))
  );
  const groups = new Map<string, { nums: string[]; holiday: boolean }>();
  for (const f of festivals) {
    const g = groups.get(f.text) ?? { nums: [], holiday: false };
    if (!g.nums.includes(f.num)) g.nums.push(f.num);
    g.holiday ||= f.holiday;
    groups.set(f.text, g);
  }
  const listed = new Map<string, { nums: number[]; holiday: boolean }>();
  data.days.forEach((d, i) => {
    const own = d.festivals.map((f) => ({ text: compactLabel(festName(f, lang)), holiday: Boolean(f.isGovernmentHoliday) }));
    for (const f of [...own, ...days[i].names.filter((n) => !own.some((o) => o.text === n)).map((text) => ({ text, holiday: false }))]) {
      const g = listed.get(f.text) ?? { nums: [], holiday: false };
      if (!g.nums.includes(d.dayOfMonth)) g.nums.push(d.dayOfMonth);
      g.holiday ||= f.holiday;
      listed.set(f.text, g);
    }
  });
  const prev = miniMonth(month === 0 ? year - 1 : year, (month + 11) % 12, lang, num);
  const next = miniMonth(month === 11 ? year + 1 : year, (month + 1) % 12, lang, num);
  const lead = Array.from({ length: first.weekdayIdx }, (_, i) => prev.nums[prev.nums.length - first.weekdayIdx + i]);
  const trailCount = (7 - ((first.weekdayIdx + data.days.length) % 7)) % 7;
  const a = regionalMonthOf(first, lang);
  const b = regionalMonthOf(last, lang);
  return {
    year,
    month,
    yearNum: num(year),
    monthName: MONTH_NAMES[lang][month],
    monthNameEn: MONTH_NAMES.en[month],
    weekdays: WEEKDAY_SHORT[lang],
    local: opts.useLocalScript ? localScriptFor(opts.stateEn, lang) : null,
    regionalSpan: a === b ? a : `${a} – ${b}`,
    era: last.regionalCalendar.primaryEra[lang],
    eras: erasOf(last, lang, num),
    samvatsara: samvatsaraOf(last, lang),
    days,
    festivals,
    numOf: (n) => num(n),
    dayList: [...listed].map(([text, g]) => ({ text, nums: dateRuns(g.nums, num), holiday: g.holiday })),
    festGroups: [...groups].map(([text, g]) => ({ text, nums: g.nums.join(', '), holiday: g.holiday })),
    sunRows: [0, 7, 14, 21, 28]
      .filter((i) => i < data.days.length)
      .map((i) => ({ num: num(data.days[i].dayOfMonth), rise: opts.time ? opts.time(data.days[i].panjika.sunrise) : data.days[i].panjika.sunrise, set: opts.time ? opts.time(data.days[i].panjika.sunset) : data.days[i].panjika.sunset })),
    prev,
    next,
    lead,
    trail: next.nums.slice(0, trailCount),
    partNums: [1, 2, 3, 4, 5, 6, 7, 8].map((n) => num(n)),
    ekadashi: datesOf((d) => d.isEkadashi),
    purnima: datesOf((_, i) => oneDay(i, 'isPurnima')),
    amavasya: datesOf((_, i) => oneDay(i, 'isAmavasya')),
    wedding: dateRuns([...weddingDays], num),
    housewarming: dateRuns([...homeDays], num),
    upanayana: dateRuns(upanayana, num),
    solarStarts: datesOf((d) => solarDayOf(d) === 1),
    kaal,
    chogha,
    choghaTimes,
  };
}

/** "6:12" from minutes after midnight (12-hour clock, as wall calendars print it). */
function shortClock(min: number, num: Num): string {
  const m = ((Math.round(min) % 1440) + 1440) % 1440;
  return num(`${Math.floor(m / 60) % 12 || 12}:${String(m % 60).padStart(2, '0')}`);
}
/** "10:30–12:00" from the engine's "10:30 AM - 12:00 PM". */
function shortRange(en: string, num: Num): string {
  const parts = [...en.matchAll(/(\d{1,2}):(\d{2})\s*(AM|PM)/gi)].map((x) => ((Number(x[1]) % 12) + (/PM/i.test(x[3]) ? 12 : 0)) * 60 + Number(x[2]));
  return parts.length === 2 ? `${shortClock(parts[0], num)}–${shortClock(parts[1], num)}` : '';
}

/** A month as a small table: the weekday of the 1st and its dates. */
export function miniMonth(year: number, month: number, lang: PrintLang, num: Num): PrintMiniMonth {
  const n = new Date(year, month + 1, 0).getDate();
  return {
    year,
    month,
    title: `${MONTH_NAMES[lang][month]} ${num(year)}`,
    firstWd: new Date(year, month, 1).getDay(),
    nums: Array.from({ length: n }, (_, i) => num(i + 1)),
  };
}

// ── The year page ───────────────────────────────────────────────────────────
export interface PrintGlanceMonth extends PrintMiniMonth {
  /** Per date: 'h' public holiday, 'f' festival, '' other. */
  marks: ('h' | 'f' | '')[];
  moons: ('full' | 'new' | null)[];
}
export interface PrintGlance {
  months: PrintGlanceMonth[];
  /** Public holidays of the year in order: "26 January · Republic Day". */
  holidays: { when: string; text: string }[];
}
/** Twelve months on one page, from the same printed months as the month pages. */
export function buildGlance(months: PrintMonth[]): PrintGlance {
  return {
    months: months.map((m) => ({
      year: m.year,
      month: m.month,
      title: m.monthName,
      firstWd: m.days[0]?.wd ?? 0,
      nums: m.days.map((d) => d.num),
      marks: m.days.map((d) => (d.holidayName ? 'h' : d.names.length ? 'f' : '')),
      moons: m.days.map((d) => d.moon),
    })),
    holidays: months.flatMap((m) => m.days.filter((d) => d.holidayName).map((d) => ({ when: `${d.num} ${m.monthName}`, text: d.holidayName }))),
  };
}

// ── Paper ───────────────────────────────────────────────────────────────────
export type PrintPaperId = 'a4' | 'a3' | 'p13x19' | 'a5';
export const PRINT_PAPERS: ReadonlyArray<{ id: PrintPaperId; w: number; h: number; name: Tri; note: Tri }> = [
  { id: 'a4', w: 210, h: 297, name: { or: 'A4', hi: 'A4', en: 'A4' }, note: { or: 'ଘର ପ୍ରିଣ୍ଟର', hi: 'घर का प्रिंटर', en: 'Home printer' } },
  { id: 'a3', w: 297, h: 420, name: { or: 'A3', hi: 'A3', en: 'A3' }, note: { or: 'A4 ର ଦୁଇଗୁଣ', hi: 'A4 से दुगुना', en: 'Twice A4' } },
  { id: 'p13x19', w: 330, h: 483, name: { or: '୧୩×୧୯"', hi: '१३×१९"', en: '13×19"' }, note: { or: 'ପ୍ରେସର ବଡ଼ କାଗଜ', hi: 'प्रेस का बड़ा काग़ज़', en: 'Press sheet' } },
  { id: 'a5', w: 148, h: 210, name: { or: 'ଟେବୁଲ', hi: 'टेबल', en: 'Desk' }, note: { or: 'A5, ଟେବୁଲ କ୍ୟାଲେଣ୍ଡର', hi: 'A5, मेज़ वाला', en: 'A5, for a desk' } },
];
export const paperOf = (id: string) => PRINT_PAPERS.find((p) => p.id === id) ?? PRINT_PAPERS[0];
/** Bleed and the room for cut marks around the page, in mm, when made for a print shop. */
export const BLEED_MM = 3;
export const MARK_ROOM_MM = 10;

// ── Where the 12 months start ───────────────────────────────────────────────
export type PrintYearStart = 'january' | 'chaitra' | 'state';
/** The state's own new year where it is not Chaitra Shukla Pratipada (which every other state keeps). */
export const STATE_NEW_YEAR: Partial<Record<PrintStyleId, { kind: 'mesha' | 'simha' | 'kartika'; name: Tri }>> = {
  odia: { kind: 'mesha', name: { or: 'ପଣା ସଂକ୍ରାନ୍ତି', hi: 'पणा संक्रांति', en: 'Pana Sankranti' } },
  purba: { kind: 'mesha', name: { or: 'ମେଷ ସଂକ୍ରାନ୍ତି', hi: 'मेष संक्रांति', en: 'Mesha Sankranti' } },
  tamil: { kind: 'mesha', name: { or: 'ପୁଥାଣ୍ଡୁ', hi: 'पुथांडु', en: 'Puthandu' } },
  punjabi: { kind: 'mesha', name: { or: 'ବୈଶାଖୀ', hi: 'वैसाखी', en: 'Vaisakhi' } },
  kerala: { kind: 'simha', name: { or: 'ଚିଙ୍ଗମ୍ ୧', hi: 'चिंगम १', en: 'Chingam 1' } },
  gujarati: { kind: 'kartika', name: { or: 'ବେସ୍ତୁ ବରସ', hi: 'बेसतु वरस', en: 'Bestu Varas' } },
};
/** True on the first day of the new year of that kind, from the engine's own month and Tithi. */
export function isNewYearDay(d: DynamicOdiaDayInfo, kind: 'chaitra' | 'mesha' | 'simha' | 'kartika'): boolean {
  if (kind === 'mesha') return d.odiaSolarMonth.index === 0 && d.odiaSolarDay === 1;
  if (kind === 'simha') return d.odiaSolarMonth.index === 4 && d.odiaSolarDay === 1;
  // Amanta months: 11 = Chaitra, 6 = Kartika; the first Shukla day (a Pratipada missing at sunrise falls to Dwitiya)
  const want = kind === 'chaitra' ? 11 : 6;
  return d.amantaMonthIdx === want && !d.isAdhikaMasa && d.tithiNumber <= 2;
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
  if (gowri?.length) rows.push({ label: L('ନଲ୍ଲ ନେରମ୍', 'नल्ल नेरम', 'Nalla Neram'), value: gowri.slice(0, 2).map((g) => g.window[lang].replace(/ /g, '\u00a0')).join(', '), tone: 'good' });
  else if (adv && adv.abhijit.isAuspicious !== false) rows.push({ label: L('ଅଭିଜିତ୍', 'अभिजित', 'Abhijit'), value: adv.abhijit[lang], tone: 'good' });
  if (adv) {
    rows.push({ label: L('ରାହୁ କାଳ', 'राहु काल', 'Rahu Kaal'), value: adv.rahuKaal[lang], tone: 'bad' });
    rows.push({ label: L('ଯମଗଣ୍ଡ', 'यमगंड', 'Yamaganda'), value: adv.yamaganda[lang], tone: 'bad' });
  }
  return rows;
}

/** Which year a 12-month calendar starts with: from October people print next year's. */
export const defaultPrintYear = (today: Date) => today.getFullYear() + (today.getMonth() >= 9 ? 1 : 0);
