// ============================================================================
//  PRINTED CALENDAR — what goes on each page (no drawing here)
//  Every value comes from the Panchang engine for the chosen place. The design a
//  state starts with is only a suggestion; all designs work for every state.
// ============================================================================
import { sceneForState } from '../../core/ui/regionalScenes';
import type { MonthData } from '../calendar/calendarShared';
import { MONTH_NAMES, WEEKDAY_SHORT, cellTithiName, clockMinutes, compactLabel, festName, isGovtHoliday } from '../calendar/calendarShared';
import type { DynamicOdiaDayInfo } from '../../core/panjika/odia_calendar_engine';
import type { ScenicLandscapeKind } from '../../core/social/scenicFramesCatalog';
import { localScriptFor, type LocalScript } from '../../core/print/localScript';

export type PrintLang = 'or' | 'hi' | 'en';
type Tri = { or: string; hi: string; en: string };
export type PrintDesignId = 'regional' | 'picture' | 'big' | 'daily' | 'table';

export const PRINT_DESIGNS: ReadonlyArray<{ id: PrintDesignId; name: Tri; note: Tri; monthOnly?: boolean }> = [
  {
    id: 'regional',
    name: { or: 'ରାଜ୍ୟ ଢଙ୍ଗ', hi: 'राज्य का ढंग', en: 'State style' },
    note: { or: 'ଆପଣଙ୍କ ରାଜ୍ୟରେ ଯେମିତି ଛପା ହୁଏ', hi: 'जैसा आपके राज्य में छपता है', en: 'Laid out the way your state prints it' },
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
  {
    id: 'table',
    name: { or: 'ପୂରା ପାଞ୍ଜି', hi: 'पूरा पंचांग', en: 'Full Panchang' },
    note: { or: 'ସବୁ ବିବରଣୀ, ଛୋଟ ଅକ୍ଷର', hi: 'सारी जानकारी, छोटे अक्षर', en: 'Every detail, small print' },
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
  /** Writes a clock time ("06:12 AM") in the reader's numbers; plain when left out. */
  time?: (clock: string) => string;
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
    solarStarts: datesOf((d) => solarDayOf(d) === 1),
    kaal,
    chogha,
    choghaTimes,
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
