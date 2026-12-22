import React, { useMemo } from 'react';
import {
  DynamicOdiaDayInfo,
  OdiaPanjikaEdition,
  OdishaCityLocation,
  OdiaSolarMonthInfo,
  ShubhaMuhurta,
  calculateOdiaCalendarDay,
  calculateMonthMuhurtas,
  formatOdiaNum,
  formatTimeInOdia,
  getOdiaTithiOnly,
  getGajapatiAnkaAndAmli,
  getTithiFoodRestrictionI18n,
  isPanIndiaPanchangId,
  getPanjikaEditionMetaI18n,
  inferStateFromLocation,
  getStateTrilingualName,
  formatCityWithState,
  stripStateSuffix,
  getDefaultStateForPanchangEdition,
  DIGASHULA_DATA,
  NAKSHATRA_OR_MAP
} from '../../core/panjika/odia_calendar_engine';
import { getRepresentativeLocationForState } from '../../core/geo/mobileLocationService';
import { getIstCivilDateParts, getCivilWeekday } from '../../core/astronomy/istTime';
import { DivyaJyotiBrandLogo } from '../common/DivyaJyotiBrandLogo';
import { isOneMoonDay } from '../print/calendarPrint';
import {
  Compass,
  Sparkles,
  Sun,
  RefreshCw,
  Flame,
  Moon,
  Heart,
  Home,
  Car,
  ScrollText
} from 'lucide-react';

export type PrintOrientation = 'auto' | 'landscape' | 'portrait';
type SupportedLang = 'or' | 'hi' | 'en';

interface OdiaPrintableWallCalendarProps {
  currentYear: number;
  currentMonth: number; // 0-11
  selectedCity: OdishaCityLocation;
  selectedPanjika: OdiaPanjikaEdition;
  monthDays: DynamicOdiaDayInfo[];
  monthMuhurtas: ShubhaMuhurta[];
  primaryOdiaSolarMonth: OdiaSolarMonthInfo;
  isPreviewModal?: boolean;
  language?: SupportedLang;
  orientation?: PrintOrientation;
  /** Shown on screen (and captured) by the print studio; otherwise only a hidden print host. */
  embedded?: boolean;
  themeId?: CalendarPrintThemeId;
}

const GREGORIAN_MONTH_NAMES: Record<SupportedLang, string[]> = {
  or: [
    'ଜାନୁଆରୀ', 'ଫେବୃଆରୀ', 'ମାର୍ଚ୍ଚ', 'ଏପ୍ରିଲ', 'ମେ', 'ଜୁନ୍',
    'ଜୁଲାଇ', 'ଅଗଷ୍ଟ', 'ସେପ୍ଟେମ୍ବର', 'ଅକ୍ଟୋବର', 'ନଭେମ୍ବର', 'ଡିସେମ୍ବର'
  ],
  hi: [
    'जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून',
    'जुलाई', 'अगस्त', 'सितम्बर', 'अक्टूबर', 'नवम्बर', 'दिसम्बर'
  ],
  en: [
    'JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE',
    'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER'
  ]
};

const WEEKDAY_HEADERS = [
  { or: 'ରବିବାର', hi: 'रविवार', en: 'SUNDAY', shortHi: 'रवि', shortOr: 'ରବି', isRed: true },
  { or: 'ସୋମବାର', hi: 'सोमवार', en: 'MONDAY', shortHi: 'सोम', shortOr: 'ସୋମ', isRed: false },
  { or: 'ମଙ୍ଗଳବାର', hi: 'मंगलवार', en: 'TUESDAY', shortHi: 'मंगल', shortOr: 'ମଙ୍ଗଳ', isRed: false },
  { or: 'ବୁଧବାର', hi: 'बुधवार', en: 'WEDNESDAY', shortHi: 'बुध', shortOr: 'ବୁଧ', isRed: false },
  { or: 'ଗୁରୁବାର', hi: 'गुरुवार', en: 'THURSDAY', shortHi: 'गुरु', shortOr: 'ଗୁରୁ', isRed: false },
  { or: 'ଶୁକ୍ରବାର', hi: 'शुक्रवार', en: 'FRIDAY', shortHi: 'शुक्र', shortOr: 'ଶୁକ୍ର', isRed: false },
  { or: 'ଶନିବାର', hi: 'शनिवार', en: 'SATURDAY', shortHi: 'शनि', shortOr: 'ଶନି', isRed: false }
];

const HI_NUMS = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];
const toLocalizedDigits = (val: number | string, lang: SupportedLang): string => {
  const s = String(val);
  if (lang === 'or') return formatOdiaNum(s);
  if (lang === 'hi') return s.replace(/\d/g, (d) => HI_NUMS[parseInt(d, 10)] ?? d);
  return s;
};

const formatPrintCoords = (lat: number, lon: number, lang: SupportedLang): string => {
  const absLat = Math.abs(lat).toFixed(2);
  const absLon = Math.abs(lon).toFixed(2);
  if (lang === 'or') {
    const ns = lat >= 0 ? 'ଉ' : 'ଦ';
    const ew = lon >= 0 ? 'ପୂ' : 'ପ';
    return `${formatOdiaNum(absLat)}°${ns}, ${formatOdiaNum(absLon)}°${ew}`;
  }
  if (lang === 'hi') {
    const ns = lat >= 0 ? 'उ.' : 'द.';
    const ew = lon >= 0 ? 'पू.' : 'प.';
    return `${toLocalizedDigits(absLat, 'hi')}°${ns}, ${toLocalizedDigits(absLon, 'hi')}°${ew}`;
  }
  const ns = lat >= 0 ? 'N' : 'S';
  const ew = lon >= 0 ? 'E' : 'W';
  return `${absLat}°${ns}, ${absLon}°${ew}`;
};

const TITHI_NAMES_HI = [
  'प्रतिपदा', 'द्वितीया', 'तृतीया', 'चतुर्थी', 'पंचमी',
  'षष्ठी', 'सप्तमी', 'अष्टमी', 'नवमी', 'दशमी',
  'एकादशी', 'द्वादशी', 'त्रयोदशी', 'चतुर्दशी', 'पूर्णिमा'
];

const TITHI_NAMES_EN = [
  'Pratipada', 'Dwitiya', 'Tritiya', 'Chaturthi', 'Panchami',
  'Shashthi', 'Saptami', 'Ashtami', 'Navami', 'Dashami',
  'Ekadashi', 'Dwadashi', 'Trayodashi', 'Chaturdashi', 'Purnima'
];

const NAKSHATRA_HI_MAP: Record<string, string> = {
  'Ashwini': 'अश्विनी', 'Bharani': 'भरणी', 'Krittika': 'कृत्तिका', 'Rohini': 'रोहिणी',
  'Mrigashira': 'मृगशिरा', 'Ardra': 'आर्द्रा', 'Punarvasu': 'पुनर्वसु', 'Pushya': 'पुष्य',
  'Ashlesha': 'आश्लेषा', 'Magha': 'मघा', 'Purva Phalguni': 'पूर्वाफाल्गुनी', 'Uttara Phalguni': 'उत्तराफाल्गुनी',
  'Hasta': 'हस्त', 'Chitra': 'चित्रा', 'Swati': 'स्वाती', 'Vishakha': 'विशाखा',
  'Anuradha': 'अनुराधा', 'Jyeshtha': 'ज्येष्ठा', 'Mula': 'मूल', 'Purva Ashadha': 'पूर्वाषाढ़ा',
  'Uttara Ashadha': 'उत्तराषाढ़ा', 'Shravana': 'श्रवण', 'Dhanishta': 'धनिष्ठा', 'Shatabhisha': 'शतभिषा',
  'Purva Bhadrapada': 'पूर्वभाद्रपद', 'Uttara Bhadrapada': 'उत्तरभाद्रपद', 'Revati': 'रेवती'
};

const formatEndTimeCompact = (hour24: number, min: number, lang: SupportedLang, endsNextDay = false): string => {
  const h = ((Math.floor(hour24) % 24) + 24) % 24;
  const m = ((Math.floor(min) % 60) + 60) % 60;
  const h12 = h % 12 || 12;
  const pad = (n: number) => String(n).padStart(2, '0');
  const clockRaw = `${pad(h12)}:${pad(m)}`;
  // After the next sunrise the clock time alone would read as this morning
  const next = endsNextDay && h >= 5;
  const clockLoc = `${next ? (lang === 'or' ? 'ପରଦିନ ' : lang === 'hi' ? 'अगले दिन ' : '') : ''}${toLocalizedDigits(clockRaw, lang)}`;

  if (lang === 'or') {
    const period = h < 5 || h >= 20 ? 'ରା.' : h < 12 ? 'ପୂର୍ବା.' : h < 17 ? 'ଅପ.' : 'ସନ୍ଧ୍ୟା';
    return `${clockLoc} ${period} ଯାଏ`;
  }
  if (lang === 'hi') {
    const period = h < 5 || h >= 20 ? 'रात्रि' : h < 12 ? 'प्रातः' : h < 17 ? 'दोप.' : 'सायं';
    return `${clockLoc} ${period} तक`;
  }
  return `till ${clockRaw} ${h >= 12 ? 'PM' : 'AM'}${next ? ' next day' : ''}`;
};

export type CalendarPrintThemeId =
  | 'crimson_gold'
  | 'royal_indigo'
  | 'emerald_sandal'
  | 'saffron_maroon'
  | 'royal_plum';

export interface CalendarPrintThemeSpec {
  id: CalendarPrintThemeId;
  labelOr: string;
  labelHi: string;
  labelEn: string;
  swatchPrimary: string;
  swatchAccent: string;
  borderMain: string;
  titleColor: string;
  brandSubColor: string;
  eraBg: string;
  eraBorder: string;
  eraText: string;
  weekdayBg: string;
  sundayHeaderBg: string;
  sundayCellBg: string;
  holidayCellBg: string;
  holidayText: string;
  suchiHeaderBg: string;
  suchiHeaderText: string;
  suchiBg: string;
  suchiRowBorder: string;
  suchiVivahaBg: string;
  solarBadgeBg: string;
  solarBadgeText: string;
  solarBadgeBorder: string;
  astroHeaderColor: string;
  bottomHeaderColor: string;
  festivalTextColor: string;
  headerBg: string;
  accentBar: string;
  accentText: string;
}

export const CALENDAR_PRINT_THEMES: Record<CalendarPrintThemeId, CalendarPrintThemeSpec> = {
  crimson_gold: {
    id: 'crimson_gold',
    labelOr: 'ସିନ୍ଦୂର ଲାଲ୍ ଓ ସୁନା',
    labelHi: 'सिंदूरी लाल व सोना',
    labelEn: 'Crimson & Gold',
    swatchPrimary: '#991b1b',
    swatchAccent: '#f59e0b',
    borderMain: '#991b1b',
    titleColor: '#7f1d1d',
    brandSubColor: '#92400e',
    eraBg: '#fef2f2',
    eraBorder: '#fca5a5',
    eraText: '#450a0a',
    weekdayBg: '#0f172a',
    sundayHeaderBg: '#991b1b',
    sundayCellBg: '#fef2f2',
    holidayCellBg: '#fffbeb',
    holidayText: '#b91c1c',
    suchiHeaderBg: '#991b1b',
    suchiHeaderText: '#fef3c7',
    suchiBg: '#fffbeb',
    suchiRowBorder: '#fde68a',
    suchiVivahaBg: '#fef08a',
    solarBadgeBg: '#fef3c7',
    solarBadgeText: '#78350f',
    solarBadgeBorder: '#f59e0b',
    astroHeaderColor: '#7f1d1d',
    bottomHeaderColor: '#7f1d1d',
    festivalTextColor: '#991b1b',
    headerBg: 'linear-gradient(90deg, #fef2f2 0%, #ffffff 50%, #fffbeb 100%)',
    accentBar: '#991b1b',
    accentText: '#fef08a',
  },
  royal_indigo: {
    id: 'royal_indigo',
    labelOr: 'ନୀଳ ଓ ସ୍ୱର୍ଣ୍ଣ',
    labelHi: 'रॉयल नीला व स्वर्ण',
    labelEn: 'Royal Indigo & Gold',
    swatchPrimary: '#1e3a8a',
    swatchAccent: '#eab308',
    borderMain: '#1e3a8a',
    titleColor: '#1e3a8a',
    brandSubColor: '#b45309',
    eraBg: '#eff6ff',
    eraBorder: '#93c5fd',
    eraText: '#172554',
    weekdayBg: '#0f172a',
    sundayHeaderBg: '#1e3a8a',
    sundayCellBg: '#eff6ff',
    holidayCellBg: '#fefce8',
    holidayText: '#1d4ed8',
    suchiHeaderBg: '#1e3a8a',
    suchiHeaderText: '#fef9c3',
    suchiBg: '#f8fafc',
    suchiRowBorder: '#bfdbfe',
    suchiVivahaBg: '#dbeafe',
    solarBadgeBg: '#fef9c3',
    solarBadgeText: '#713f12',
    solarBadgeBorder: '#eab308',
    astroHeaderColor: '#1e3a8a',
    bottomHeaderColor: '#1e3a8a',
    festivalTextColor: '#1e40af',
    headerBg: 'linear-gradient(90deg, #eff6ff 0%, #ffffff 50%, #fef9c3 100%)',
    accentBar: '#1e3a8a',
    accentText: '#fde047',
  },
  emerald_sandal: {
    id: 'emerald_sandal',
    labelOr: 'ସବୁଜ ଓ ଚନ୍ଦନ',
    labelHi: 'हरित व चंदन',
    labelEn: 'Emerald & Sandal',
    swatchPrimary: '#065f46',
    swatchAccent: '#d97706',
    borderMain: '#065f46',
    titleColor: '#064e3b',
    brandSubColor: '#92400e',
    eraBg: '#ecfdf5',
    eraBorder: '#6ee7b7',
    eraText: '#022c22',
    weekdayBg: '#064e3b',
    sundayHeaderBg: '#b45309',
    sundayCellBg: '#fefce8',
    holidayCellBg: '#ecfdf5',
    holidayText: '#047857',
    suchiHeaderBg: '#065f46',
    suchiHeaderText: '#fef3c7',
    suchiBg: '#f0fdf4',
    suchiRowBorder: '#a7f3d0',
    suchiVivahaBg: '#fef3c7',
    solarBadgeBg: '#fef3c7',
    solarBadgeText: '#78350f',
    solarBadgeBorder: '#d97706',
    astroHeaderColor: '#064e3b',
    bottomHeaderColor: '#064e3b',
    festivalTextColor: '#065f46',
    headerBg: 'linear-gradient(90deg, #ecfdf5 0%, #ffffff 50%, #fefce8 100%)',
    accentBar: '#065f46',
    accentText: '#fde68a',
  },
  saffron_maroon: {
    id: 'saffron_maroon',
    labelOr: 'ଭଗୱା ଓ ମେରୁନ୍',
    labelHi: 'केसरिया व मैरून',
    labelEn: 'Kashi Saffron & Maroon',
    swatchPrimary: '#c2410c',
    swatchAccent: '#7f1d1d',
    borderMain: '#9a3412',
    titleColor: '#7c2d12',
    brandSubColor: '#9a3412',
    eraBg: '#fff7ed',
    eraBorder: '#fdba74',
    eraText: '#431407',
    weekdayBg: '#431407',
    sundayHeaderBg: '#c2410c',
    sundayCellBg: '#fff7ed',
    holidayCellBg: '#fef2f2',
    holidayText: '#c2410c',
    suchiHeaderBg: '#9a3412',
    suchiHeaderText: '#ffedd5',
    suchiBg: '#fff7ed',
    suchiRowBorder: '#fed7aa',
    suchiVivahaBg: '#ffedd5',
    solarBadgeBg: '#ffedd5',
    solarBadgeText: '#7c2d12',
    solarBadgeBorder: '#ea580c',
    astroHeaderColor: '#9a3412',
    bottomHeaderColor: '#7c2d12',
    festivalTextColor: '#b91c1c',
    headerBg: 'linear-gradient(90deg, #fff7ed 0%, #ffffff 50%, #fef2f2 100%)',
    accentBar: '#7c2d12',
    accentText: '#fed7aa',
  },
  royal_plum: {
    id: 'royal_plum',
    labelOr: 'ମୟୂର ବାଇଗଣୀ ଓ ସୁନା',
    labelHi: 'शाही बैंगनी व स्वर्ण',
    labelEn: 'Royal Purple & Gold',
    swatchPrimary: '#581c87',
    swatchAccent: '#ca8a04',
    borderMain: '#6b21a8',
    titleColor: '#581c87',
    brandSubColor: '#a16207',
    eraBg: '#faf5ff',
    eraBorder: '#d8b4fe',
    eraText: '#3b0764',
    weekdayBg: '#3b0764',
    sundayHeaderBg: '#7e22ce',
    sundayCellBg: '#faf5ff',
    holidayCellBg: '#fefce8',
    holidayText: '#7e22ce',
    suchiHeaderBg: '#581c87',
    suchiHeaderText: '#fef08a',
    suchiBg: '#faf5ff',
    suchiRowBorder: '#e9d5ff',
    suchiVivahaBg: '#fef08a',
    solarBadgeBg: '#fef9c3',
    solarBadgeText: '#713f12',
    solarBadgeBorder: '#ca8a04',
    astroHeaderColor: '#581c87',
    bottomHeaderColor: '#581c87',
    festivalTextColor: '#6b21a8',
    headerBg: 'linear-gradient(90deg, #faf5ff 0%, #ffffff 50%, #fefce8 100%)',
    accentBar: '#581c87',
    accentText: '#fef08a',
  },
};

const formatLocalizedPunyakala = (rawOrStr: string, lang: SupportedLang): string => {
  if (lang === 'or') return rawOrStr;
  const asciiDigits = rawOrStr.replace(/[୦-୯]/g, (ch) => String('୦୧୨୩୪୫୬୭୮୯'.indexOf(ch)));
  const rangeRe = /(ପ୍ରାତଃ|ପୂର୍ବାହ୍ନ|ମଧ୍ୟାହ୍ନ|ଅପରାହ୍ନ|ସନ୍ଧ୍ୟା|ରାତ୍ରି)?\s*(\d{1,2}:\d{2})/g;
  const tokens: { period: string; time: string }[] = [];
  let match: RegExpExecArray | null;
  while ((match = rangeRe.exec(asciiDigits)) !== null) {
    tokens.push({ period: match[1] || '', time: match[2] });
  }
  const hasSnanaDana = asciiDigits.includes('ସ୍ନାନ');
  if (tokens.length >= 2) {
    const mapPeriodEn = (p: string) =>
      p === 'ପ୍ରାତଃ' || p === 'ପୂର୍ବାହ୍ନ' ? 'AM' : p ? 'PM' : '';
    const mapPeriodHi = (p: string) =>
      p === 'ପ୍ରାତଃ'
        ? 'प्रातः'
        : p === 'ପୂର୍ବାହ୍ନ'
        ? 'पूर्व.'
        : p === 'ମଧ୍ୟାହ୍ନ'
        ? 'दोप.'
        : p === 'ଅପରାହ୍ନ'
        ? 'अपर.'
        : p === 'ସନ୍ଧ୍ୟା'
        ? 'सायं'
        : p === 'ରାତ୍ରି'
        ? 'रात्रि'
        : '';
    if (lang === 'en') {
      const s = `${tokens[0].time}${mapPeriodEn(tokens[0].period) ? ` ${mapPeriodEn(tokens[0].period)}` : ''}`;
      const e = `${tokens[1].time}${mapPeriodEn(tokens[1].period) ? ` ${mapPeriodEn(tokens[1].period)}` : ''}`;
      return `${s} – ${e}${hasSnanaDana ? ' (Snana-Dana)' : ''}`;
    }
    const s = `${toLocalizedDigits(tokens[0].time, 'hi')}${mapPeriodHi(tokens[0].period) ? ` ${mapPeriodHi(tokens[0].period)}` : ''}`;
    const e = `${toLocalizedDigits(tokens[1].time, 'hi')}${mapPeriodHi(tokens[1].period) ? ` ${mapPeriodHi(tokens[1].period)}` : ''}`;
    return `${s} – ${e}${hasSnanaDana ? ' (स्नान-दान)' : ''}`;
  }
  return lang === 'hi' ? toLocalizedDigits(rawOrStr, 'hi') : asciiDigits;
};

interface SuchiEntry {
  dayNum: number;
  label: string;
  isMajor: boolean;
}

function buildMonthSuchiEntries(
  days: DynamicOdiaDayInfo[],
  lang: SupportedLang,
  isOdishaState: boolean = true
): SuchiEntry[] {
  const entries: SuchiEntry[] = [];
  const seenKeys = new Set<string>();

  const pushEntry = (dayNum: number, rawLabel: string, isMajor: boolean) => {
    const clean = rawLabel.trim();
    if (!clean) return;
    const key = `${dayNum}|${clean.toLowerCase()}`;
    if (seenKeys.has(key)) return;
    seenKeys.add(key);
    entries.push({ dayNum, label: clean, isMajor });
  };

  for (const [i, d] of days.entries()) {
    for (const f of d.festivals) {
      const baseLbl = lang === 'or' ? f.nameOr : lang === 'hi' ? f.nameHi : f.nameEn;
      const bankTag =
        f.isGovernmentHoliday && !/ବ୍ୟାଙ୍କ|बैंक|bank/i.test(baseLbl)
          ? lang === 'or'
            ? ' (ବ୍ୟା.ଛୁ.)'
            : lang === 'hi'
            ? ' (बैंक बंद)'
            : ' (Bank Off)'
          : '';
      pushEntry(d.dayOfMonth, `${baseLbl}${bankTag}`, f.type === 'major' || Boolean(f.isGovernmentHoliday));
    }
    if (d.isSecondOrFourthSaturday) {
      const ord = Math.ceil(d.dayOfMonth / 7);
      const bankLabel =
        lang === 'or'
          ? `${ord === 2 ? '୨ୟ' : '୪ର୍ଥ'} ଶନିବାର ବ୍ୟାଙ୍କ ଛୁଟି`
          : lang === 'hi'
          ? `${ord === 2 ? 'दूसरा' : 'चौथा'} शनिवार बैंक अवकाश`
          : `${ord === 2 ? '2nd' : '4th'} Sat Bank Holiday`;
      pushEntry(d.dayOfMonth, bankLabel, false);
    }
    if (d.isSankranti) {
      const sName =
        d.sankrantiName?.[lang] ||
        (lang === 'or'
          ? `${d.odiaSolarMonth.nameOr} ସଂକ୍ରାନ୍ତି`
          : lang === 'hi'
          ? `${d.odiaSolarMonth.nameHi} संक्रांति`
          : `${d.odiaSolarMonth.nameEn} Sankranti`);
      pushEntry(d.dayOfMonth, sName, true);
    }
    if (d.isEkadashi) {
      const ekLbl =
        d.ekadashiName?.[lang] ||
        (lang === 'or' ? 'ଏକାଦଶୀ ବ୍ରତ' : lang === 'hi' ? 'एकादशी व्रत' : 'Ekadashi');
      pushEntry(d.dayOfMonth, ekLbl, false);
    }
    if (d.festivals.length === 0 && isOneMoonDay(days, i, 'isPurnima')) {
      pushEntry(
        d.dayOfMonth,
        lang === 'or' ? 'ପୂର୍ଣ୍ଣିମା' : lang === 'hi' ? 'पूर्णिमा' : 'Purnima',
        false
      );
    }
    if (d.festivals.length === 0 && isOneMoonDay(days, i, 'isAmavasya')) {
      pushEntry(
        d.dayOfMonth,
        lang === 'or' ? 'ଅମାବାସ୍ୟା' : lang === 'hi' ? 'अमावस्या' : 'Amavasya',
        false
      );
    }
  }

  // Add distinctive Beshas if index still has generous space (Odisha only)
  if (isOdishaState && entries.length < 16) {
    for (const d of days) {
      if (d.jagannathBesha && !entries.some((e) => e.dayNum === d.dayOfMonth)) {
        pushEntry(d.dayOfMonth, d.jagannathBesha[lang], false);
      }
      if (entries.length >= 20) break;
    }
  }

  entries.sort((a, b) => a.dayNum - b.dayNum);
  return entries.slice(0, 22);
}

export const OdiaPrintableWallCalendar: React.FC<OdiaPrintableWallCalendarProps> = ({
  currentYear,
  currentMonth,
  selectedCity,
  selectedPanjika,
  monthDays,
  monthMuhurtas,
  primaryOdiaSolarMonth,
  isPreviewModal = false,
  language = 'or',
  orientation: controlledOrientation,
  embedded = false,
  themeId,
}) => {
  const orientation = controlledOrientation ?? 'auto';
  const previewShapeInAuto = 'landscape' as 'landscape' | 'portrait';
  const colorMode: string = 'color';
  const showAstroBoxes = true;
  const showSuchi = true;
  const showBottomTables = true;
  const showFoodRestrictions = true;
  const showBesha = true;
  const printThemeId: CalendarPrintThemeId = themeId ?? 'crimson_gold';

  const activeTheme = CALENDAR_PRINT_THEMES[printThemeId] || CALENDAR_PRINT_THEMES.crimson_gold;
  const rawStateEn = inferStateFromLocation(selectedCity);
  const isPanIndiaEdition = isPanIndiaPanchangId(selectedPanjika.id);
  const mappedStateForEdition =
    isPanIndiaEdition && rawStateEn === 'Odisha'
      ? getDefaultStateForPanchangEdition(selectedPanjika.id, 'Odisha')
      : null;
  const selectedStateEn = mappedStateForEdition || rawStateEn;
  const effectiveCity = useMemo<OdishaCityLocation>(() => {
    if (mappedStateForEdition && rawStateEn === 'Odisha') {
      return getRepresentativeLocationForState(mappedStateForEdition);
    }
    return selectedCity;
  }, [mappedStateForEdition, rawStateEn, selectedCity]);
  const isOdishaState = selectedStateEn === 'Odisha';
  const selectedStateLabel = getStateTrilingualName(selectedStateEn);
  const activeEditionMeta = getPanjikaEditionMetaI18n(selectedPanjika, language);

  // Guarantee single-month print preview & standalone print NEVER mix Odisha festivals when state differs from passed monthDays
  const { effectiveMonthDays, effectiveMonthMuhurtas, effectivePrimarySolar } = useMemo(() => {
    if (monthDays.length > 0 && monthDays[0].stateEn === selectedStateEn) {
      return {
        effectiveMonthDays: monthDays,
        effectiveMonthMuhurtas: monthMuhurtas,
        effectivePrimarySolar: primaryOdiaSolarMonth,
      };
    }
    const dim = new Date(currentYear, currentMonth + 1, 0).getDate();
    const mDays: DynamicOdiaDayInfo[] = [];
    for (let d = 1; d <= dim; d++) {
      mDays.push(
        calculateOdiaCalendarDay(
          new Date(currentYear, currentMonth, d),
          effectiveCity.lat,
          effectiveCity.lon,
          selectedPanjika.id,
          selectedStateEn
        )
      );
    }
    const mMuhurtas = calculateMonthMuhurtas(
      currentYear,
      currentMonth,
      effectiveCity.lat,
      effectiveCity.lon,
      selectedPanjika.id,
      mDays,
      selectedStateEn
    );
    const midDay = mDays[Math.min(14, Math.max(0, mDays.length - 1))];
    return {
      effectiveMonthDays: mDays,
      effectiveMonthMuhurtas: mMuhurtas,
      effectivePrimarySolar: midDay?.odiaSolarMonth || primaryOdiaSolarMonth,
    };
  }, [
    monthDays,
    monthMuhurtas,
    primaryOdiaSolarMonth,
    currentYear,
    currentMonth,
    effectiveCity.lat,
    effectiveCity.lon,
    selectedPanjika.id,
    selectedStateEn,
  ]);

  const effectivePreviewShape = orientation === 'auto' ? previewShapeInAuto : orientation;

  const formatSunClock = (timeStr: string) => {
    if (language === 'or') return formatTimeInOdia(timeStr);
    if (language === 'hi') {
      const m = /^(\d{1,2}):(\d{2})\s*(AM|PM)?/i.exec((timeStr || '').trim());
      if (!m) return toLocalizedDigits(timeStr, 'hi');
      let h = Number(m[1]);
      const minStr = m[2];
      const mer = (m[3] || '').toUpperCase();
      if (mer === 'PM' && h !== 12) h += 12;
      if (mer === 'AM' && h === 12) h = 0;
      const h12 = h % 12 || 12;
      const clock = `${String(h12).padStart(2, '0')}:${minStr}`;
      const period = h < 5 ? 'रात्रि' : h < 12 ? 'प्रातः' : h < 17 ? 'अप.' : 'सायं';
      return `${toLocalizedDigits(clock, 'hi')} ${period}`;
    }
    return timeStr;
  };

  const panjikaTitle =
    language === 'or' ? selectedPanjika.nameOr : language === 'hi' ? selectedPanjika.nameHi : selectedPanjika.nameEn;
  const cityLabel =
    language === 'or' ? effectiveCity.nameOr : language === 'hi' ? effectiveCity.nameHi : effectiveCity.nameEn;

  const getTithiDisplay = (day: DynamicOdiaDayInfo) => {
    // The cell names the sunrise tithi (its end time is printed below it). On a Kshaya day isPurnima /
    // isAmavasya mark the observance, not the tithi at sunrise.
    if (day.tithiNumber === 30) {
      return language === 'or' ? 'ଅମାବାସ୍ୟା' : language === 'hi' ? 'अमावस्या' : 'Amavasya';
    }
    if (day.tithiNumber === 15) {
      return language === 'or' ? 'ପୂର୍ଣ୍ଣିମା' : language === 'hi' ? 'पूर्णिमा' : 'Purnima';
    }
    const idx = (day.tithiNumber - 1) % 15;
    if (language === 'or') {
      const prefix = day.isShukla ? 'ଶୁ.' : 'କୃ.';
      if (day.isEarlyTithiChange && day.dominantTithiNameOr) {
        return `${prefix} ${getOdiaTithiOnly(day.tithiNumber)}/${day.dominantTithiNameOr}`;
      }
      return `${prefix} ${getOdiaTithiOnly(day.tithiNumber)}`;
    }
    if (language === 'hi') {
      const prefix = day.isShukla ? 'शु.' : 'कृ.';
      return `${prefix} ${TITHI_NAMES_HI[idx] || ''}`;
    }
    const prefix = day.isShukla ? 'S.' : 'K.';
    return `${prefix} ${TITHI_NAMES_EN[idx] || ''}`;
  };

  const getNakshatraLabel = (nameKey: string) => {
    if (language === 'or') return (NAKSHATRA_OR_MAP[nameKey] || nameKey).replace('ଦ୍ୱିଜା / ', '');
    if (language === 'hi') return NAKSHATRA_HI_MAP[nameKey] || nameKey;
    return nameKey;
  };

  const getMuhurtaCivilParts = (m: ShubhaMuhurta) => {
    const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(m.dateStr || '');
    if (match) {
      return {
        year: Number(match[1]),
        month: Number(match[2]) - 1,
        day: Number(match[3]),
      };
    }
    return getIstCivilDateParts(m.date);
  };

  const formatMuhurtaDates = (list: ShubhaMuhurta[]) =>
    list
      .map((m) => {
        const parts = getMuhurtaCivilParts(m);
        const wd = WEEKDAY_HEADERS[getCivilWeekday(parts)];
        const dayStr = toLocalizedDigits(parts.day, language);
        const wdLabel = language === 'or' ? wd.shortOr : language === 'hi' ? wd.shortHi : wd.en.slice(0, 3);
        return `${dayStr} (${wdLabel})`;
      })
      .join(', ');

  const renderMonthSheet = (
    mIdx: number,
    mDays: DynamicOdiaDayInfo[],
    mMuhurtas: ShubhaMuhurta[],
    mPrimarySolar: OdiaSolarMonthInfo,
    options: { addYearBreak?: boolean; hideOnScreenInYear?: boolean }
  ) => {
    const mFirstDayWeekday = mDays[0]?.weekdayIdx ?? new Date(currentYear, mIdx, 1).getDay();
    const totalCells = mFirstDayWeekday + mDays.length;
    const mRowCount = Math.ceil(totalCells / 7);

    const repDay = mDays[Math.min(14, Math.max(0, mDays.length - 1))];
    const eraData = (() => {
      if (!repDay) {
        return {
          ankaNumber: null as number | null,
          amliYear: currentYear - 592,
          vikramYear: mIdx < 3 ? currentYear + 56 : currentYear + 57,
          shakaYear: mIdx < 3 ? currentYear - 79 : currentYear - 78,
          kaliYear: (mIdx < 3 ? currentYear - 1 : currentYear) + 3101
        };
      }
      const { ankaNumber, amliYear } = getGajapatiAnkaAndAmli(
        repDay.gregorianYear,
        repDay.gregorianMonth,
        repDay.lunarMonthId,
        repDay.isShukla,
        repDay.tithiNumber
      );
      const rc = repDay.regionalCalendar;
      const isBeforeHinduNewYear =
        repDay.gregorianMonth < 3 &&
        ['pausha', 'magha', 'phalguna', 'chaitra'].includes(repDay.lunarMonthId);
      const eraBase = isBeforeHinduNewYear ? repDay.gregorianYear - 1 : repDay.gregorianYear;
      return {
        ankaNumber,
        amliYear,
        vikramYear: rc?.vikramSamvatYear ?? eraBase + 57,
        shakaYear: rc?.shakaSamvatYear ?? eraBase - 78,
        kaliYear: rc?.kaliyugaYear ?? eraBase + 3101
      };
    })();

    const mSolarSpanText = (() => {
      const first = mDays[0]?.odiaSolarMonth || mPrimarySolar;
      const last = mDays[mDays.length - 1]?.odiaSolarMonth || mPrimarySolar;
      const getM = (m: OdiaSolarMonthInfo) =>
        language === 'or' ? m.nameOr : language === 'hi' ? m.nameHi : m.nameEn;
      if (first.id === last.id) {
        return language === 'or' ? `${getM(first)} ମାସ` : language === 'hi' ? `${getM(first)} मास` : `${getM(first)} Month`;
      }
      return language === 'or'
        ? `${getM(first)} – ${getM(last)} ମାସ`
        : language === 'hi'
        ? `${getM(first)} – ${getM(last)} मास`
        : `${getM(first)} – ${getM(last)}`;
    })();

    const mHeaderSpanText = (() => {
      if (isOdishaState && !isPanIndiaEdition) return mSolarSpanText;
      const firstRc = mDays[0]?.regionalCalendar;
      const lastRc = mDays[mDays.length - 1]?.regionalCalendar;
      if (!isOdishaState && firstRc?.isSolarPrimary && lastRc?.isSolarPrimary) {
        const fName = firstRc.primaryMonthName[language];
        const lName = lastRc.primaryMonthName[language];
        return fName === lName ? fName : `${fName} – ${lName}`;
      }
      const firstRaw = mDays[0]?.lunarMonthName[language] || '';
      const lastRaw = mDays[mDays.length - 1]?.lunarMonthName[language] || '';
      const cleanName = (s: string) =>
        s
          .replace(/\s*ଚାନ୍ଦ୍ରମାସ/g, '')
          .replace(/\s*चंद्र मास/g, '')
          .replace(/\s*Lunar Month/g, '')
          .trim();
      const fClean = cleanName(firstRaw);
      const lClean = cleanName(lastRaw);
      if (!lClean || fClean === lClean) return firstRaw;
      const suffix = firstRaw.includes('(ଅମାନ୍ତ)')
        ? ' (ଅମାନ୍ତ)'
        : firstRaw.includes('(अमांत)')
        ? ' (अमांत)'
        : firstRaw.includes('(Amanta)')
        ? ' (Amanta)'
        : '';
      const fBase = fClean.replace(/\s*\([^)]*\)\s*$/, '').trim();
      const lBase = lClean.replace(/\s*\([^)]*\)\s*$/, '').trim();
      return `${fBase} – ${lBase}${suffix}`;
    })();

    const mSeasonLabel =
      language === 'or'
        ? `${mPrimarySolar.seasonOr} ଋତୁ`
        : language === 'hi'
        ? `${mPrimarySolar.seasonHi} ऋतु`
        : `${mPrimarySolar.seasonEn} Season`;

    const mQuarterSunTimes = [
      { dayNum: 1, info: mDays[0] },
      { dayNum: Math.min(10, mDays.length), info: mDays[Math.min(9, mDays.length - 1)] },
      { dayNum: Math.min(20, mDays.length), info: mDays[Math.min(19, mDays.length - 1)] },
      { dayNum: mDays.length, info: mDays[mDays.length - 1] }
    ];

    const mSankrantiDay = mDays.find((d) => d.isSankranti);
    const mEkadashis = mDays.filter((d) => d.isEkadashi);
    // Support months with two Purnimas or two Amavasyas (e.g. May 2026: May 1 & May 31)
    const mAmavasyaDays = mDays.filter((_, i) => isOneMoonDay(mDays, i, 'isAmavasya'));
    const mPurnimaDays = mDays.filter((_, i) => isOneMoonDay(mDays, i, 'isPurnima'));

    const mVivahaMuhurtas = mMuhurtas.filter((m) => m.type === 'vivaha');
    const mBratopanayanaMuhurtas = mMuhurtas.filter((m) => m.type === 'bratopanayana');
    const mGruhapraveshaMuhurtas = mMuhurtas.filter((m) => m.type === 'gruhapravesha');
    const mVahanaMuhurtas = mMuhurtas.filter((m) => m.type === 'vahana');

    const suchiEntries = buildMonthSuchiEntries(mDays, language, isOdishaState);

    const compatPrintHeight = mRowCount === 6 ? 'print:h-[42px]' : 'print:h-[50px]';
    const cellHeightClass =
      effectivePreviewShape === 'portrait'
        ? `odia-cal-cell ${compatPrintHeight} min-h-[104px] sm:min-h-[116px]`
        : `odia-cal-cell ${compatPrintHeight} min-h-[78px] sm:min-h-[88px]`;

    const orientClass =
      orientation === 'portrait'
        ? 'odia-orient-portrait'
        : orientation === 'landscape'
        ? 'odia-orient-landscape'
        : isPreviewModal
        ? `odia-orient-auto ${previewShapeInAuto === 'portrait' ? 'odia-screen-preview-portrait' : 'odia-screen-preview-landscape'}`
        : 'odia-orient-auto';

    const rowClass = mRowCount >= 6 ? 'odia-rows-6' : 'odia-rows-5';
    const coordLabel = formatPrintCoords(effectiveCity.lat, effectiveCity.lon, language);

    return (
      <div
        key={`sheet-${currentYear}-${mIdx}`}
        data-theme-id={printThemeId}
        className={`odia-print-sheet ${orientClass} ${rowClass} ${
          options.addYearBreak ? 'odia-year-page-break' : ''
        } ${
          options.hideOnScreenInYear ? 'hidden print:block' : ''
        } bg-white text-slate-900 mx-auto border border-slate-700 print:border-none print:shadow-none print:max-w-none print:w-full leading-snug font-sans flex flex-col justify-between ${
          colorMode === 'bw' ? 'bw-mode grayscale' : 'color-mode'
        } ${
          effectivePreviewShape === 'portrait'
            ? 'p-3 max-w-[820px] w-full text-[10.5px]'
            : 'p-2.5 max-w-[1160px] w-full text-[10px]'
        }`}
      >
        {/* 1. Invocation, name of the tradition, month and place */}
        <div
          className="border-b-2 pb-1.5 mb-1.5"
          style={{ borderColor: colorMode === 'bw' ? '#0f172a' : activeTheme.borderMain }}
        >
          <div
            className="text-[9.5px] print:text-[8.5px] font-bold tracking-wide flex flex-wrap items-center justify-center gap-2 sm:gap-4"
            style={{ color: colorMode === 'bw' ? '#000000' : activeTheme.titleColor }}
          >
            {language === 'or' ? (
              isOdishaState ? (
                <>
                  <span>॥ ଶ୍ରୀ ଗଣେଶାୟ ନମଃ ॥</span>
                  <span>•</span>
                  <span>॥ ନୀଳାଦ୍ରୌ ଶଙ୍ଖମଧ୍ୟେ ଶତଦଳକମଳେ ରତ୍ନସିଂହାସନସ୍ଥମ୍ ॥</span>
                  <span>•</span>
                  <span>॥ ଶ୍ରୀ ଜଗନ୍ନାଥ ସ୍ୱାମୀ ନୟନ ପଥଗାମୀ ଭବତୁ ମେ ॥</span>
                </>
              ) : (
                <>
                  <span>॥ ଶ୍ରୀ ଗଣେଶାୟ ନମଃ ॥</span>
                  <span>•</span>
                  <span>॥ ଲୋକଃ ସମସ୍ତଃ ସୁଖିନୋ ଭବନ୍ତୁ ॥</span>
                  <span>•</span>
                  <span>॥ ସର୍ବମଙ୍ଗଳ ମାଙ୍ଗଲ୍ୟେ ଶିବେ ସର୍ବାର୍ଥ ସାଧିକେ ॥</span>
                </>
              )
            ) : language === 'hi' ? (
              <>
                <span>॥ श्री गणेशाय नमः ॥</span>
                <span>•</span>
                <span>
                  {isOdishaState
                    ? '॥ नीलाद्रौ शंखमध्ये शतदलकमले रत्नसिंहासनस्थम् ॥'
                    : '॥ लोकाः समस्ताः सुखिनो भवन्तु ॥'}
                </span>
                <span>•</span>
                <span>॥ सर्वमंगल मांगल्ये शिवे सर्वार्थ साधिके ॥</span>
              </>
            ) : (
              <>
                <span>|| Om Sri Ganeshaya Namah ||</span>
                <span>•</span>
                <span>|| Shubham Bhavatu Kalyanam ||</span>
                <span>•</span>
                <span>|| Lokah Samastah Sukhino Bhavantu ||</span>
              </>
            )}
          </div>

          <div className="grid grid-cols-3 items-center mt-1 px-1 gap-2">
            {/* Logo, month of the tradition, season, place */}
            <div className="flex items-center gap-2 text-left min-w-0">
              <DivyaJyotiBrandLogo size="sm" className="shrink-0" />
              <div className="min-w-0">
                <div
                  className="text-xs sm:text-sm print:text-[11px] font-black font-serif leading-tight truncate"
                  style={{ color: colorMode === 'bw' ? '#000000' : activeTheme.titleColor }}
                >
                  {mHeaderSpanText}
                </div>
                <div className="text-[9px] print:text-[8px] font-bold text-slate-800 mt-0.5 truncate">
                  {language === 'or'
                    ? `ଋତୁ: ${mSeasonLabel} • ${formatCityWithState(cityLabel, selectedStateLabel.or)}`
                    : language === 'hi'
                    ? `ऋतु: ${mSeasonLabel} • ${formatCityWithState(cityLabel, selectedStateLabel.hi)}`
                    : `${mSeasonLabel} • ${formatCityWithState(cityLabel, selectedStateLabel.en)}`}
                </div>
              </div>
            </div>

            {/* Center Masthead: DivyaJyoti Brand + Canonical Panjika Tradition */}
            <div className="text-center">
              <div
                className="text-[8px] print:text-[7px] font-black uppercase tracking-[0.14em]"
                style={{ color: colorMode === 'bw' ? '#0f172a' : activeTheme.brandSubColor }}
              >
                {language === 'or'
                  ? 'ଦିବ୍ୟଜ୍ୟୋତି ବୈଦିକ ପଞ୍ଚାଙ୍ଗ'
                  : language === 'hi'
                  ? 'दिव्यज्योति वैदिक पंचांग'
                  : 'DivyaJyoti Vedic Panchang'}
              </div>
              <h1
                className="text-base sm:text-lg print:text-[14px] font-black font-serif tracking-wide leading-tight"
                style={{ color: colorMode === 'bw' ? '#000000' : activeTheme.titleColor }}
              >
                {panjikaTitle}
              </h1>
              <div className="text-[10px] print:text-[8.5px] font-bold text-slate-900 tracking-wide leading-tight">
                {language === 'or'
                  ? isPanIndiaEdition || !isOdishaState
                    ? `ବୈଦିକ କାନ୍ଥ କ୍ୟାଲେଣ୍ଡର (${formatOdiaNum(currentYear)})`
                    : `ଓଡ଼ିଆ କାନ୍ଥ କ୍ୟାଲେଣ୍ଡର (${formatOdiaNum(currentYear)})`
                  : language === 'hi'
                  ? `वैदिक पंचांग कैलेंडर (${toLocalizedDigits(currentYear, 'hi')})`
                  : `Vedic Wall Calendar (${currentYear})`}
              </div>
              <div className="text-[8px] print:text-[7px] text-slate-700 font-semibold truncate">
                {activeEditionMeta.authority} • {activeEditionMeta.tradition}
              </div>
            </div>

            {/* Right Metadata: Gregorian Month, Year & Exact Lat/Lon */}
            <div className="text-right">
              <div className="text-xs sm:text-sm print:text-[11.5px] font-black text-slate-950 leading-tight">
                {GREGORIAN_MONTH_NAMES[language][mIdx]} - {toLocalizedDigits(currentYear, language)}
              </div>
              <div className="text-[9px] print:text-[8px] font-bold text-slate-700 mt-0.5">
                {coordLabel}
              </div>
            </div>
          </div>

          {/* Authentic Historical Eras Bar (IST & Panjika Tradition Anchored) */}
          <div
            className="mt-1 py-0.5 px-2 text-[9px] print:text-[8px] font-bold flex flex-wrap items-center justify-around gap-x-2 gap-y-0.5 border-y"
            style={
              colorMode === 'bw'
                ? { backgroundColor: '#f1f5f9', borderColor: '#64748b', color: '#000000' }
                : { backgroundColor: activeTheme.eraBg, borderColor: activeTheme.eraBorder, color: activeTheme.eraText }
            }
          >
            {isPanIndiaEdition || !isOdishaState ? (
              <>
                <span>
                  {repDay?.regionalCalendar?.isSolarPrimary
                    ? language === 'or'
                      ? `ସୌର ମାସ: ${mHeaderSpanText}`
                      : language === 'hi'
                      ? `सौर मास: ${mHeaderSpanText}`
                      : `Solar Span: ${mHeaderSpanText}`
                    : language === 'or'
                    ? `ଚାନ୍ଦ୍ର ମାସ: ${mHeaderSpanText}`
                    : language === 'hi'
                    ? `चंद्र मास: ${mHeaderSpanText}`
                    : `Lunar Span: ${mHeaderSpanText}`}
                </span>
                <span>•</span>
                <span>
                  {repDay?.regionalCalendar?.primaryEra[language] ||
                    (language === 'or'
                      ? `ବିକ୍ରମ ସମ୍ବତ୍: ${formatOdiaNum(eraData.vikramYear)}`
                      : language === 'hi'
                      ? `विक्रम संवत्: ${toLocalizedDigits(eraData.vikramYear, 'hi')}`
                      : `Vikram Samvat: ${eraData.vikramYear}`)}
                </span>
                {repDay?.regionalCalendar?.secondaryEra && (
                  <>
                    <span>•</span>
                    <span>{repDay.regionalCalendar.secondaryEra[language]}</span>
                  </>
                )}
                {repDay?.regionalCalendar?.samvatsara && !repDay.regionalCalendar.primaryEra[language].includes(repDay.regionalCalendar.samvatsara[language]) && (
                  <>
                    <span>•</span>
                    <span>{repDay.regionalCalendar.samvatsara[language]}</span>
                  </>
                )}
                <span>•</span>
                <span>
                  {language === 'or'
                    ? `କଳିଯୁଗାବ୍ଦ: ${formatOdiaNum(eraData.kaliYear)}`
                    : language === 'hi'
                    ? `कलियुगाब्द: ${toLocalizedDigits(eraData.kaliYear, 'hi')}`
                    : `Kaliyuga: ${eraData.kaliYear}`}
                </span>
              </>
            ) : (
              <>
                {eraData.ankaNumber !== null && (
                  <>
                    <span>
                      {language === 'or'
                        ? `ରାଜାଙ୍କ ଅଙ୍କ: ଶ୍ରୀଦିବ୍ୟସିଂହଦେବ ମହାରାଜାଙ୍କ ${formatOdiaNum(eraData.ankaNumber)} ଅଙ୍କ`
                        : language === 'hi'
                        ? `गजपति श्रीदिव्यसिंहदेव अंक: ${toLocalizedDigits(eraData.ankaNumber, 'hi')} (पुरी)`
                        : `Gajapati Dibyasingha Deva Anka: ${eraData.ankaNumber}`}
                    </span>
                    <span>•</span>
                  </>
                )}
                <span>
                  {language === 'or'
                    ? `ଆମଳି ସାଲ: ${formatOdiaNum(eraData.amliYear)}`
                    : language === 'hi'
                    ? `अमली सन: ${toLocalizedDigits(eraData.amliYear, 'hi')}`
                    : `Amli Sal: ${eraData.amliYear}`}
                </span>
                <span>•</span>
                <span>
                  {language === 'or'
                    ? `ବିକ୍ରମାବ୍ଦ: ${formatOdiaNum(eraData.vikramYear)}`
                    : language === 'hi'
                    ? `विक्रम संवत्: ${toLocalizedDigits(eraData.vikramYear, 'hi')}`
                    : `Vikram Samvat: ${eraData.vikramYear}`}
                </span>
                <span>•</span>
                <span>
                  {language === 'or'
                    ? `ଶକାବ୍ଦ: ${formatOdiaNum(eraData.shakaYear)}`
                    : language === 'hi'
                    ? `शक संवत्: ${toLocalizedDigits(eraData.shakaYear, 'hi')}`
                    : `Shaka: ${eraData.shakaYear}`}
                </span>
                <span>•</span>
                <span>
                  {language === 'or'
                    ? `କଳିଯୁଗାବ୍ଦ: ${formatOdiaNum(eraData.kaliYear)}`
                    : language === 'hi'
                    ? `कलियुगाब्द: ${toLocalizedDigits(eraData.kaliYear, 'hi')}`
                    : `Kaliyuga: ${eraData.kaliYear}`}
                </span>
              </>
            )}
          </div>
        </div>

        {/* 2. TOP ASTRONOMICAL TABLES */}
        {showAstroBoxes && (
          <div className="odia-print-astro-grid mb-1.5 text-[9px] print:text-[8px]">
            {/* Box A: Sunrise & Sunset */}
            <div className="border border-slate-400 rounded p-1.5 bg-slate-50">
              <div
                className="font-bold border-b border-slate-300 pb-0.5 mb-0.5 flex items-center justify-between gap-1"
                style={{ color: colorMode === 'bw' ? '#000000' : activeTheme.astroHeaderColor }}
              >
                <span>
                  <Sun className="w-3 h-3 inline-block mr-1 -mt-0.5 shrink-0" />
                  {language === 'or' ? 'ସୂର୍ଯ୍ୟୋଦୟ ଓ ଅସ୍ତ' : language === 'hi' ? 'सूर्योदय एवं अस्त' : 'Sunrise & Sunset'}
                </span>
                <span className="text-[8px] text-slate-700 font-semibold">{cityLabel}</span>
              </div>
              <div className="space-y-0.5">
                {mQuarterSunTimes.map((item, idx) => {
                  const sr = item.info ? formatSunClock(item.info.panjika.sunrise) : '';
                  const ss = item.info ? formatSunClock(item.info.panjika.sunset) : '';
                  return (
                    <div key={idx} className="flex justify-between items-center text-[8.5px] print:text-[7.5px] leading-tight">
                      <span className="font-bold text-slate-800">
                        {toLocalizedDigits(item.dayNum, language)} {language === 'or' ? 'ତା:' : language === 'hi' ? 'ता:' : ':'}
                      </span>
                      <span className="text-slate-900 font-semibold">
                        {language === 'or' ? `ଉ: ${sr} | ଅ: ${ss}` : language === 'hi' ? `उ: ${sr} | अ: ${ss}` : `R: ${sr} | S: ${ss}`}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Box B: Sankranti Ingress */}
            <div className="border border-slate-400 rounded p-1.5 bg-amber-50/50">
              <div
                className="font-bold border-b border-amber-300 pb-0.5 mb-0.5 flex items-center gap-1"
                style={{ color: colorMode === 'bw' ? '#000000' : activeTheme.astroHeaderColor }}
              >
                <RefreshCw className="w-3 h-3 shrink-0" />
                <span>{language === 'or' ? 'ସଂକ୍ରାନ୍ତି ବିବରଣୀ' : language === 'hi' ? 'संक्रांति विवरण' : 'Sankranti Ingress'}</span>
              </div>
              {mSankrantiDay ? (
                <div className="space-y-0.5 text-[8.5px] print:text-[7.5px] leading-snug">
                  <div className={`font-bold ${colorMode === 'bw' ? 'text-black' : 'text-red-900'}`}>
                    {mSankrantiDay.sankrantiName?.[language] ||
                      (language === 'or'
                        ? `${mSankrantiDay.odiaSolarMonth.nameOr} ସଂକ୍ରାନ୍ତି`
                        : language === 'hi'
                        ? `${mSankrantiDay.odiaSolarMonth.nameHi} संक्रांति`
                        : `${mSankrantiDay.odiaSolarMonth.nameEn} Sankranti`)}
                  </div>
                  <div className="text-slate-900 font-semibold">
                    {toLocalizedDigits(mSankrantiDay.dayOfMonth, language)}{' '}
                    {language === 'or'
                      ? `ତାରିଖ (${WEEKDAY_HEADERS[mSankrantiDay.weekdayIdx].or})`
                      : language === 'hi'
                      ? `तारीख (${WEEKDAY_HEADERS[mSankrantiDay.weekdayIdx].hi})`
                      : `(${WEEKDAY_HEADERS[mSankrantiDay.weekdayIdx].en})`}
                  </div>
                  {mSankrantiDay.sankrantiPunyakala && (
                    <div className="text-slate-700 font-medium">
                      {language === 'or'
                        ? `ପୁଣ୍ୟକାଳ: ${mSankrantiDay.sankrantiPunyakala}`
                        : language === 'hi'
                        ? `पुण्यकाल: ${formatLocalizedPunyakala(mSankrantiDay.sankrantiPunyakala, 'hi')}`
                        : `Punyakala: ${formatLocalizedPunyakala(mSankrantiDay.sankrantiPunyakala, 'en')}`}
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-[8.5px] print:text-[7.5px] text-slate-800 pt-0.5 leading-snug">
                  {isOdishaState
                    ? language === 'or'
                      ? `ଏହି ମାସ ସାରା ${mPrimarySolar.nameOr} ପ୍ରଚଳିତ।`
                      : language === 'hi'
                      ? `इस माह ${mPrimarySolar.nameHi} मास प्रचलित रहेगा।`
                      : `${mPrimarySolar.nameEn} solar month runs throughout.`
                    : repDay?.regionalCalendar?.isSolarPrimary
                    ? language === 'or'
                      ? `${mHeaderSpanText} ସୌର ମାସ ପ୍ରଚଳିତ।`
                      : language === 'hi'
                      ? `${mHeaderSpanText} सौर मास प्रचलित।`
                      : `${mHeaderSpanText} solar month.`
                    : language === 'or'
                    ? `${mHeaderSpanText} ଚାନ୍ଦ୍ରମାସ ପ୍ରଚଳିତ।`
                    : language === 'hi'
                    ? `${mHeaderSpanText} चंद्र मास प्रचलित।`
                    : `${mHeaderSpanText} lunar cycle.`}
                </div>
              )}
            </div>

            {/* Box C: Ekadashi & Parana */}
            <div className="border border-slate-400 rounded p-1.5 bg-emerald-50/50">
              <div
                className="font-bold border-b border-emerald-300 pb-0.5 mb-0.5 flex items-center gap-1"
                style={{ color: colorMode === 'bw' ? '#000000' : activeTheme.astroHeaderColor }}
              >
                <Flame className="w-3 h-3 shrink-0" />
                <span>{language === 'or' ? 'ମାସିକ ଏକାଦଶୀ ଓ ପାରଣା' : language === 'hi' ? 'मासिक एकादशी एवं पारणा' : 'Monthly Ekadashi Dates'}</span>
              </div>
              {mEkadashis.length > 0 ? (
                <div className="space-y-0.5 text-[8.5px] print:text-[7.5px] leading-snug">
                  {mEkadashis.map((ek, idx) => {
                    const wd = WEEKDAY_HEADERS[ek.weekdayIdx];
                    const vaaraStr = language === 'or' ? wd.or : language === 'hi' ? wd.hi : wd.en.slice(0, 3);
                    const ekFest = ek.festivals.find(
                      (f) => f.id.includes('ekadashi') || f.nameOr.includes('ଏକାଦଶୀ')
                    );
                    const festName = ekFest
                      ? (language === 'or' ? ekFest.nameOr : language === 'hi' ? ekFest.nameHi : ekFest.nameEn)
                      : ek.ekadashiName?.[language] || (language === 'or' ? 'ଏକାଦଶୀ ବ୍ରତ' : language === 'hi' ? 'एकादशी व्रत' : 'Ekadashi');
                    return (
                      <div key={idx} className="border-b border-emerald-200/70 pb-0.5 last:border-none">
                        <span className={`font-bold ${colorMode === 'bw' ? 'text-black' : 'text-emerald-900'}`}>
                          {toLocalizedDigits(ek.dayOfMonth, language)} ({vaaraStr}):
                        </span>{' '}
                        <span className="text-slate-900 font-semibold">{festName}</span>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-[8.5px] print:text-[7.5px] text-slate-700 pt-0.5">
                  {language === 'or' ? 'ପରବର୍ତ୍ତୀ ମାସରେ ଦ୍ରଷ୍ଟବ୍ୟ।' : language === 'hi' ? 'अगले माह में द्रष्टव्य।' : 'See next month.'}
                </div>
              )}
            </div>

            {/* Box D: Amavasya & Purnima */}
            <div className="border border-slate-400 rounded p-1.5 bg-indigo-50/50">
              <div
                className="font-bold border-b border-indigo-300 pb-0.5 mb-0.5 flex items-center gap-1"
                style={{ color: colorMode === 'bw' ? '#000000' : activeTheme.astroHeaderColor }}
              >
                <Moon className="w-3 h-3 shrink-0" />
                <span>{language === 'or' ? 'ଅମାବାସ୍ୟା ଓ ପୂର୍ଣ୍ଣିମା' : language === 'hi' ? 'अमावस्या एवं पूर्णिमा' : 'Amavasya & Purnima'}</span>
              </div>
              <div className="space-y-1 text-[8.5px] print:text-[7.5px] leading-snug">
                {mAmavasyaDays.map((mAmavasyaDay) => (
                  <div key={`ama-${mAmavasyaDay.dayOfMonth}`}>
                    <span className="font-bold text-slate-900">
                      🌑 {language === 'or' ? 'ଅମାବାସ୍ୟା:' : language === 'hi' ? 'अमावस्या:' : 'Amavasya:'}
                    </span>{' '}
                    <span className="text-slate-900 font-semibold">
                      {toLocalizedDigits(mAmavasyaDay.dayOfMonth, language)} (
                      {language === 'or' ? WEEKDAY_HEADERS[mAmavasyaDay.weekdayIdx].or : language === 'hi' ? WEEKDAY_HEADERS[mAmavasyaDay.weekdayIdx].hi : WEEKDAY_HEADERS[mAmavasyaDay.weekdayIdx].en.slice(0, 3)}
                      )
                    </span>
                    {mAmavasyaDay.tithiNumber === 30 && (
                      <span className="block text-[7.5px] text-slate-700">
                        {formatEndTimeCompact(mAmavasyaDay.tithiTiming.endHour, mAmavasyaDay.tithiTiming.endMinute, language, mAmavasyaDay.tithiTiming.endsNextDay)}
                      </span>
                    )}
                  </div>
                ))}
                {mPurnimaDays.map((mPurnimaDay) => (
                  <div key={`pur-${mPurnimaDay.dayOfMonth}`}>
                    <span className={`font-bold ${colorMode === 'bw' ? 'text-black' : 'text-amber-900'}`}>
                      🌕 {language === 'or' ? 'ପୂର୍ଣ୍ଣିମା:' : language === 'hi' ? 'पूर्णिमा:' : 'Purnima:'}
                    </span>{' '}
                    <span className="text-slate-900 font-semibold">
                      {toLocalizedDigits(mPurnimaDay.dayOfMonth, language)} (
                      {language === 'or' ? WEEKDAY_HEADERS[mPurnimaDay.weekdayIdx].or : language === 'hi' ? WEEKDAY_HEADERS[mPurnimaDay.weekdayIdx].hi : WEEKDAY_HEADERS[mPurnimaDay.weekdayIdx].en.slice(0, 3)}
                      )
                    </span>
                    {mPurnimaDay.tithiNumber === 15 && (
                      <span className="block text-[7.5px] text-slate-700">
                        {formatEndTimeCompact(mPurnimaDay.tithiTiming.endHour, mPurnimaDay.tithiTiming.endMinute, language, mPurnimaDay.tithiTiming.endsNextDay)}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* 3. AUTHENTIC 7-COLUMN CALENDAR GRID + RIGHT-SIDE PARBA-PARBANI SUCHI INDEX (Wall Calendar Layout) */}
        <div
          className={`mb-1.5 grid gap-1.5 ${
            showSuchi
              ? effectivePreviewShape === 'portrait'
                ? 'grid-cols-1 sm:grid-cols-[minmax(0,1fr)_168px] print:grid-cols-[minmax(0,1fr)_165px]'
                : 'grid-cols-1 sm:grid-cols-[minmax(0,1fr)_205px] print:grid-cols-[minmax(0,1fr)_190px]'
              : 'grid-cols-1'
          }`}
        >
          {/* Left: 7-Column Calendar Date Grid */}
          <div
            className="border-2 bg-white min-w-0"
            style={{ borderColor: colorMode === 'bw' ? '#334155' : activeTheme.borderMain }}
          >
            <div
              className="grid grid-cols-7 border-b-2 text-center font-bold"
              style={{ borderColor: colorMode === 'bw' ? '#334155' : activeTheme.borderMain }}
            >
              {WEEKDAY_HEADERS.map((w, idx) => (
                <div
                  key={idx}
                  className="py-1 px-0.5 border-r border-slate-500 last:border-r-0 text-white"
                  style={{
                    backgroundColor:
                      colorMode === 'bw'
                        ? w.isRed
                          ? '#020617'
                          : '#1e293b'
                        : w.isRed
                        ? activeTheme.sundayHeaderBg
                        : activeTheme.weekdayBg
                  }}
                >
                  <div className="text-[10.5px] print:text-[9.5px] font-serif leading-tight">
                    {language === 'or' ? w.or : language === 'hi' ? w.hi : w.en}
                  </div>
                  {language !== 'en' && (
                    <div className="text-[7.5px] print:text-[7px] font-mono tracking-wider text-slate-200 leading-none">
                      {w.en}
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7">
              {Array.from({ length: mFirstDayWeekday }).map((_, idx) => (
                <div
                  key={`empty-${idx}`}
                  className={`${cellHeightClass} border-r border-b border-slate-400 bg-slate-100/70 p-1`}
                />
              ))}

              {mDays.map((day) => {
                const isSunday = day.weekdayIdx === 0;
                const isHoliday = isSunday || day.festivals.some((f) => f.isGovernmentHoliday);
                const displayFestivals = day.festivals.slice(0, 2);
                const foodItem = getTithiFoodRestrictionI18n(day.tithiNumber);
                const foodConcise =
                  foodItem[language]
                    .replace(/ଭକ୍ଷଣ ନିଷେଧ|ଭୋଜନ ନିଷେଧ|ସେବନ ନିଷେଧ|ନିଷେଧ/g, '')
                    .replace(/सेवन निषेध|भक्षण निषेध|निषेध/g, '')
                    .replace(/strictly forbidden|forbidden|prohibited|avoided/gi, '')
                    .replace(/\(\s*\)/g, '')
                    .trim();

                return (
                  <div
                    key={day.dayOfMonth}
                    className={`${cellHeightClass} border-r border-b border-slate-500 p-1 flex flex-col justify-between gap-0.5`}
                    style={{
                      backgroundColor:
                        colorMode === 'bw'
                          ? '#ffffff'
                          : isSunday
                          ? activeTheme.sundayCellBg
                          : isHoliday
                          ? activeTheme.holidayCellBg
                          : '#ffffff'
                    }}
                  >
                    <div className="flex items-start justify-between gap-1 leading-none">
                      <div className="flex items-baseline gap-1">
                        <span
                          className={`text-[13px] print:text-[12px] font-black font-sans ${
                            colorMode === 'bw' && isHoliday ? 'underline text-black' : ''
                          }`}
                          style={
                            colorMode === 'bw'
                              ? undefined
                              : { color: isHoliday ? activeTheme.holidayText : '#020617' }
                          }
                        >
                          {day.dayOfMonth}
                        </span>
                        {language !== 'en' && (
                          <span className="text-[9px] print:text-[8px] font-bold text-slate-700">
                            ({toLocalizedDigits(day.dayOfMonth, language)})
                          </span>
                        )}
                      </div>

                      <span
                        className="text-[8px] print:text-[7.5px] font-bold px-1 py-0.5 rounded border whitespace-nowrap"
                        style={
                          colorMode === 'bw'
                            ? { backgroundColor: '#f1f5f9', color: '#000000', borderColor: '#64748b' }
                            : {
                                backgroundColor: activeTheme.solarBadgeBg,
                                color: activeTheme.solarBadgeText,
                                borderColor: activeTheme.solarBadgeBorder
                              }
                        }
                      >
                        {isOdishaState ? (
                          <>
                            {toLocalizedDigits(day.odiaSolarDay, language)}{' '}
                            {language === 'or'
                              ? 'ତା'
                              : language === 'hi'
                              ? day.odiaSolarMonth.nameHi
                              : day.odiaSolarMonth.nameEn.slice(0, 3)}
                          </>
                        ) : day.regionalCalendar?.isSolarPrimary ? (
                          day.regionalCalendar.compactCellBadge[language]
                        ) : (
                          `${
                            day.isShukla
                              ? language === 'or'
                                ? 'ଶୁ'
                                : language === 'hi'
                                ? 'शु'
                                : 'S'
                              : language === 'or'
                              ? 'କୃ'
                              : language === 'hi'
                              ? 'कृ'
                              : 'K'
                          }.${toLocalizedDigits(day.tithiNumber === 30 ? 30 : ((day.tithiNumber - 1) % 15) + 1, language)}`
                        )}
                      </span>
                    </div>

                    <div className="text-[8.5px] print:text-[7.8px] leading-[1.2] break-words">
                      <div className="font-extrabold text-slate-950">
                        {getTithiDisplay(day)}
                      </div>
                      {day.tithiTiming && (
                        <div className="text-[7.8px] print:text-[7.2px] text-slate-800 font-medium leading-[1.18]">
                          {formatEndTimeCompact(day.tithiTiming.endHour, day.tithiTiming.endMinute, language, day.tithiTiming.endsNextDay)}
                        </div>
                      )}
                    </div>

                    <div className="text-[7.8px] print:text-[7.2px] text-slate-900 font-semibold leading-[1.18] flex items-start justify-between gap-1">
                      <span className="break-words">
                        {getNakshatraLabel(day.panjika.nakshatra.nameKey)} ({toLocalizedDigits(day.nakshatraTiming?.pada || 1, language)})
                      </span>
                      <span className="text-indigo-950 font-bold shrink-0">
                        {day.chandraRashiInfo
                          ? language === 'or'
                            ? day.chandraRashiInfo.rashiOr.replace(' ରାଶି', '')
                            : language === 'hi'
                            ? day.chandraRashiInfo.rashiHi.replace(' राशि', '')
                            : day.chandraRashiInfo.rashiEn.slice(0, 3)
                          : ''}
                      </span>
                    </div>

                    {(displayFestivals.length > 0 || (isOdishaState && showBesha && day.jagannathBesha) || showFoodRestrictions) && (
                      <div className="space-y-0.5 pt-0.5 border-t border-slate-200/80">
                        {isOdishaState && showBesha && day.jagannathBesha && (
                          <div
                            className={`text-[7.8px] print:text-[7px] font-bold px-1 py-0.5 rounded border leading-[1.15] break-words ${
                              colorMode === 'bw'
                                ? 'bg-slate-100 text-black border-slate-500'
                                : 'bg-amber-100/90 text-amber-950 border-amber-400'
                            }`}
                          >
                            👑 {day.jagannathBesha[language]}
                          </div>
                        )}

                        {displayFestivals.map((fest) => (
                          <div
                            key={fest.id}
                            className={`text-[8px] print:text-[7.2px] font-black leading-[1.15] break-words ${
                              colorMode === 'bw' ? 'text-black underline' : ''
                            }`}
                            style={colorMode === 'bw' ? undefined : { color: activeTheme.festivalTextColor }}
                          >
                            🚩 {language === 'or' ? fest.nameOr : language === 'hi' ? fest.nameHi : fest.nameEn}
                          </div>
                        ))}

                        {showFoodRestrictions && day.foodRestrictionOr && (
                          <div className="text-[7.5px] print:text-[6.8px] text-slate-700 font-medium leading-[1.15] break-words">
                            {language === 'or' ? `ନିଷେଧ: ${foodConcise}` : language === 'hi' ? `निषेध: ${foodConcise}` : `Avoid: ${foodConcise}`}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right: Dedicated Parba-Parbani Suchi / Festivals Index Column */}
          {showSuchi && (
            <div
              className="border-2 flex flex-col justify-between min-w-0"
              style={
                colorMode === 'bw'
                  ? { borderColor: '#334155', backgroundColor: '#ffffff' }
                  : { borderColor: activeTheme.borderMain, backgroundColor: activeTheme.suchiBg }
              }
            >
              <div>
                <div
                  className="py-1 px-1.5 text-center font-black border-b-2 text-[10px] print:text-[9px] tracking-wide"
                  style={
                    colorMode === 'bw'
                      ? { backgroundColor: '#0f172a', color: '#ffffff', borderColor: '#334155' }
                      : {
                          backgroundColor: activeTheme.suchiHeaderBg,
                          color: activeTheme.suchiHeaderText,
                          borderColor: activeTheme.borderMain
                        }
                  }
                >
                  {language === 'or'
                    ? 'ପର୍ବପର୍ବାଣୀ ସୂଚୀ'
                    : language === 'hi'
                    ? 'पर्व-त्योहार सूची'
                    : 'FESTIVALS INDEX'}
                </div>

                <div className="p-1.5 space-y-1 text-[8px] print:text-[7.2px] leading-tight">
                  {suchiEntries.length > 0 ? (
                    suchiEntries.map((entry, idx) => (
                      <div
                        key={idx}
                        className="flex items-start gap-1 border-b pb-0.5 last:border-none"
                        style={
                          colorMode === 'bw'
                            ? { borderColor: '#cbd5e1' }
                            : { borderColor: activeTheme.suchiRowBorder }
                        }
                      >
                        <span
                          className="font-black shrink-0 tabular-nums"
                          style={{
                            color:
                              colorMode === 'bw'
                                ? '#000000'
                                : entry.isMajor
                                ? activeTheme.holidayText
                                : '#0f172a'
                          }}
                        >
                          {toLocalizedDigits(String(entry.dayNum).padStart(2, '0'), language)}:
                        </span>
                        <span
                          className={`break-words ${entry.isMajor ? 'font-extrabold' : 'font-semibold text-slate-900'}`}
                          style={colorMode !== 'bw' && entry.isMajor ? { color: activeTheme.titleColor } : undefined}
                        >
                          {entry.label}
                        </span>
                      </div>
                    ))
                  ) : (
                    <div className="text-slate-700 italic">
                      {language === 'or'
                        ? 'ଏହି ମାସର ମୁଖ୍ୟ ପର୍ବ ତାଲିକା'
                        : language === 'hi'
                        ? 'इस माह के प्रमुख पर्व'
                        : 'Monthly sacred observances'}
                    </div>
                  )}
                </div>
              </div>

              {/* Bottom Vivaha & Brata Highlight Box (Just like traditional Wall Calendars) */}
              <div
                className="border-t-2 p-1.5 text-[7.8px] print:text-[7px] space-y-0.5"
                style={
                  colorMode === 'bw'
                    ? { backgroundColor: '#f1f5f9', color: '#000000', borderColor: '#334155' }
                    : { backgroundColor: activeTheme.suchiVivahaBg, color: '#020617', borderColor: activeTheme.borderMain }
                }
              >
                <div>
                  <span className="font-black text-red-900">
                    {language === 'or' ? 'ବିବାହ:' : language === 'hi' ? 'विवाह:' : 'Vivaha:'}
                  </span>{' '}
                  <span className="font-bold">
                    {mVivahaMuhurtas.length > 0
                      ? mVivahaMuhurtas
                          .map((m) => toLocalizedDigits(getMuhurtaCivilParts(m).day, language))
                          .join(', ')
                      : language === 'or'
                      ? 'ନାହିଁ'
                      : language === 'hi'
                      ? 'नहीं'
                      : 'None'}
                  </span>
                </div>
                <div>
                  <span className="font-black text-emerald-950">
                    {language === 'or' ? 'ବ୍ରତୋପନୟନ:' : language === 'hi' ? 'उपनयन:' : 'Upanayana:'}
                  </span>{' '}
                  <span className="font-bold">
                    {mBratopanayanaMuhurtas.length > 0
                      ? mBratopanayanaMuhurtas
                          .map((m) => toLocalizedDigits(getMuhurtaCivilParts(m).day, language))
                          .join(', ')
                      : language === 'or'
                      ? 'ନାହିଁ'
                      : language === 'hi'
                      ? 'नहीं'
                      : 'None'}
                  </span>
                </div>
                <div>
                  <span className="font-black text-amber-950">
                    {language === 'or' ? 'ଗୃହପ୍ରବେଶ:' : language === 'hi' ? 'गृहप्रवेश:' : 'Griha Pravesh:'}
                  </span>{' '}
                  <span className="font-bold">
                    {mGruhapraveshaMuhurtas.length > 0
                      ? mGruhapraveshaMuhurtas
                          .map((m) => toLocalizedDigits(getMuhurtaCivilParts(m).day, language))
                          .join(', ')
                      : language === 'or'
                      ? 'ନାହିଁ'
                      : language === 'hi'
                      ? 'नहीं'
                      : 'None'}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* 4. BOTTOM SUTRAS & SHUBHA MUHURTA REFERENCE TABLES */}
        {showBottomTables && (
          <div className="odia-print-bottom-grid border border-slate-600 p-1.5 bg-slate-50 text-[8.5px] print:text-[7.5px] leading-snug">
            {/* Table 1: Shubha Muhurtas */}
            <div className="border-r border-slate-300 pr-2 last:border-r-0">
              <div
                className="font-bold border-b border-slate-300 pb-0.5 mb-1 flex items-center gap-1"
                style={{ color: colorMode === 'bw' ? '#000000' : activeTheme.bottomHeaderColor }}
              >
                <Sparkles className="w-3 h-3 shrink-0" />
                <span>{language === 'or' ? 'ମାସର ପ୍ରମୁଖ ଶୁଭ ମୁହୂର୍ତ୍ତ' : language === 'hi' ? 'माह के प्रमुख शुभ मुहूर्त' : 'Monthly Shubha Muhurtas'}</span>
              </div>

              <div className="space-y-0.5">
                <div>
                  <span className={`font-bold ${colorMode === 'bw' ? 'text-black' : 'text-red-900'}`}>
                    <Heart className="w-2.5 h-2.5 inline-block mr-1 -mt-0.5 shrink-0" />
                    {language === 'or' ? 'ଶୁଭ ବିବାହ:' : language === 'hi' ? 'विवाह:' : 'Marriage:'}{' '}
                  </span>
                  <span className="text-slate-900 font-medium">
                    {mVivahaMuhurtas.length > 0
                      ? formatMuhurtaDates(mVivahaMuhurtas)
                      : language === 'or'
                      ? 'ଏହି ମାସରେ ବିବାହ ମୁହୂର୍ତ୍ତ ନାହିଁ'
                      : language === 'hi'
                      ? 'इस माह विवाह मुहूर्त नहीं है'
                      : 'None this month'}
                  </span>
                </div>

                <div>
                  <span className={`font-bold ${colorMode === 'bw' ? 'text-black' : 'text-emerald-900'}`}>
                    ✦ {language === 'or' ? 'ବ୍ରତୋପନୟନ:' : language === 'hi' ? 'उपनयन:' : 'Upanayana:'}{' '}
                  </span>
                  <span className="text-slate-900 font-medium">
                    {mBratopanayanaMuhurtas.length > 0
                      ? formatMuhurtaDates(mBratopanayanaMuhurtas)
                      : language === 'or'
                      ? 'ଏହି ମାସରେ ବ୍ରତ ନାହିଁ'
                      : language === 'hi'
                      ? 'इस माह उपनयन नहीं है'
                      : 'None this month'}
                  </span>
                </div>

                <div>
                  <span className={`font-bold ${colorMode === 'bw' ? 'text-black' : 'text-amber-900'}`}>
                    <Home className="w-2.5 h-2.5 inline-block mr-1 -mt-0.5 shrink-0" />
                    {language === 'or' ? 'ଗୃହପ୍ରବେଶ:' : language === 'hi' ? 'गृहप्रवेश:' : 'Gruhapravesha:'}{' '}
                  </span>
                  <span className="text-slate-900 font-medium">
                    {mGruhapraveshaMuhurtas.length > 0
                      ? formatMuhurtaDates(mGruhapraveshaMuhurtas)
                      : language === 'or'
                      ? 'ଏହି ମାସରେ ଗୃହପ୍ରବେଶ ନାହିଁ'
                      : language === 'hi'
                      ? 'इस माह गृहप्रवेश नहीं है'
                      : 'None this month'}
                  </span>
                </div>

                <div>
                  <span className={`font-bold ${colorMode === 'bw' ? 'text-black' : 'text-indigo-900'}`}>
                    <Car className="w-2.5 h-2.5 inline-block mr-1 -mt-0.5 shrink-0" />
                    {language === 'or' ? 'ଯାନବାହନ:' : language === 'hi' ? 'वाहन क्रय:' : 'Vehicle:'}{' '}
                  </span>
                  <span className="text-slate-900 font-medium">
                    {mVahanaMuhurtas.length > 0
                      ? mVahanaMuhurtas.map((m) => toLocalizedDigits(getMuhurtaCivilParts(m).day, language)).join(', ')
                      : language === 'or'
                      ? 'ଶୁକ୍ଳ ପକ୍ଷ ଶୁଭ ଦିନ ମାନଙ୍କରେ ପ୍ରଶସ୍ତ'
                      : language === 'hi'
                      ? 'शुक्ल पक्ष शुभ तिथियाँ प्रशस्त'
                      : 'Shukla Paksha auspicious days'}
                  </span>
                </div>
              </div>
            </div>

            {/* Table 2: Weekly Digashula & Remedies */}
            <div className="border-r border-slate-300 pr-2 last:border-r-0">
              <div
                className="font-bold border-b border-slate-300 pb-0.5 mb-1 flex items-center gap-1"
                style={{ color: colorMode === 'bw' ? '#000000' : activeTheme.bottomHeaderColor }}
              >
                <Compass className="w-3 h-3 shrink-0" />
                <span>{language === 'or' ? 'ସାପ୍ତାହିକ ଦିଗଶୂଳ ଓ ଯାତ୍ରା ପ୍ରତିକାର' : language === 'hi' ? 'साप्ताहिक दिशाशूल एवं यात्रा उपाय' : 'Weekly Digashula & Remedies'}</span>
              </div>

              <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 text-[8px] print:text-[7.2px] leading-snug">
                {[0, 1, 2, 3, 4, 5, 6].map((d) => {
                  const w = WEEKDAY_HEADERS[d];
                  const dData = DIGASHULA_DATA[d];
                  const dirRaw = language === 'or' ? dData.directionOr : language === 'hi' ? dData.directionHi : dData.directionEn;
                  const remRaw = language === 'or' ? dData.remedyOr : language === 'hi' ? dData.remedyHi : dData.remedyEn;
                  const dirShort = dirRaw.replace(/\s*\([^)]*\)/g, '').trim();
                  const remShort = remRaw.replace(/^(ପ୍ରତିକାର:\s*|उपाय:\s*|Remedy:\s*)/i, '').trim();
                  const wdTitle = language === 'or' ? w.shortOr : language === 'hi' ? w.shortHi : w.en.slice(0, 3);
                  return (
                    <div key={d} className={d === 6 ? 'col-span-2' : ''}>
                      <span className="font-bold text-slate-950">{wdTitle}:</span>{' '}
                      <span className="text-slate-800">{dirShort} • {remShort}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Table 3: Panjika Shastric Notes */}
            <div className="odia-print-shastric-box">
              <div
                className="font-bold border-b border-slate-300 pb-0.5 mb-1 flex items-center gap-1"
                style={{ color: colorMode === 'bw' ? '#000000' : activeTheme.bottomHeaderColor }}
              >
                <ScrollText className="w-3 h-3 shrink-0" />
                <span>{language === 'or' ? 'ପାଞ୍ଜିକା ବିଶେଷ ଶାସ୍ତ୍ର ବିଧି' : language === 'hi' ? 'पंचांग विशेष शास्त्र विधि' : 'Shastric Almanac Notes'}</span>
              </div>

              <p className="text-[8px] print:text-[7.2px] text-slate-800 leading-snug mb-1">
                {isPanIndiaEdition || !isOdishaState
                  ? language === 'or'
                    ? `${selectedPanjika.nameOr} (${selectedStateLabel.or}): ସୂର୍ଯ୍ୟୋଦୟ, ତିଥି, ନକ୍ଷତ୍ର, ରାଜ୍ୟ ପର୍ବ ଓ ବ୍ୟାଙ୍କ ଛୁଟି ${stripStateSuffix(cityLabel, selectedStateLabel.or)} (${coordLabel}) ର ପ୍ରକୃତ ଅକ୍ଷାଂଶ-ଦ୍ରାଘିମାରୁ ଗଣିତ।`
                    : language === 'hi'
                    ? `${selectedPanjika.nameHi} (${selectedStateLabel.hi}): सूर्योदय, तिथि, नक्षत्र, राजकीय पर्व व बैंक अवकाश ${stripStateSuffix(cityLabel, selectedStateLabel.hi)} (${coordLabel}) के वास्तविक अक्षांश-देशांतर पर आधारित हैं।`
                    : `${selectedPanjika.nameEn} (${selectedStateLabel.en}): Sunrise, Sunset, Tithi, Nakshatra, Regional Festivals & RBI Bank Holidays are computed directly from ${stripStateSuffix(cityLabel, selectedStateLabel.en)} (${coordLabel}).`
                  : language === 'or'
                  ? 'ମହାପ୍ରଭୁ ଶ୍ରୀଜଗନ୍ନାଥଙ୍କ ନୀତି, ଏକାଦଶୀ ବ୍ରତ, ପୂର୍ଣ୍ଣିମା ଓ ଅମାବାସ୍ୟା ଉଦୟ ତିଥି ଓ ଶାସ୍ତ୍ରୀୟ ବିଦ୍ଧା ନିୟମାନୁସାରେ ନିର୍ଣ୍ଣୀତ।'
                  : language === 'hi'
                  ? 'महाप्रभु श्रीजगन्नाथ की नीति, एकादशी व्रत, पूर्णिमा एवं अमावस्या उदया तिथि व शास्त्रीय नियमों पर आधारित हैं।'
                  : 'Sri Jagannath Niti, Ekadashi, Purnima, Amavasya & Muhurtas follow classical Udaya-Tithi rules anchored to selected city coordinates.'}
              </p>
              <div className="text-[7.5px] print:text-[7px] text-slate-700 font-semibold">
                {activeEditionMeta.authority} • {toLocalizedDigits(currentYear, language)} • {formatCityWithState(cityLabel, selectedStateLabel[language])} ({coordLabel})
              </div>
            </div>
          </div>
        )}

        {/* 5. Name and place */}
          <div className="mt-1.5 pt-1 border-t border-slate-300 flex items-center justify-between gap-2 text-[7.8px] print:text-[7px] text-slate-700 font-semibold">
            <div className="flex items-center gap-1.5">
              <DivyaJyotiBrandLogo size="xs" />
              <span className="font-bold text-slate-900">
                {language === 'or'
                  ? 'ଦିବ୍ୟଜ୍ୟୋତି ବୈଦିକ ପଞ୍ଚାଙ୍ଗ'
                  : language === 'hi'
                  ? 'दिव्यज्योति वैदिक पंचांग'
                  : 'DivyaJyoti Vedic Panchang'}
              </span>
            </div>
            <span>
              {GREGORIAN_MONTH_NAMES[language][mIdx]} {toLocalizedDigits(currentYear, language)} • {formatCityWithState(cityLabel, selectedStateLabel[language])} ({coordLabel})
            </span>
          </div>

        {/* 6. How it is calculated; holidays must be checked with the official list */}
        <div
          data-testid="calendar-print-disclaimer"
          className="mt-1 pt-0.5 border-t border-slate-300 text-[7px] print:text-[6.2px] leading-tight text-slate-700 text-center"
        >
          {language === 'or'
            ? 'ବିଧିବଦ୍ଧ ସୂଚନା (Disclaimer): ଲାହିଡ଼ୀ ଅୟନାଂଶ ଓ ସ୍ଥାନୀୟ ଅକ୍ଷାଂଶ-ଦ୍ରାଘିମା ଅନୁସାରେ ଗଣିତ। ଆଞ୍ଚଳିକ ପଞ୍ଚାଙ୍ଗ ଓ ଉଦୟ-ତିଥି ଭେଦ ଅନୁଯାୟୀ ବ୍ରତ-ପର୍ବରେ ସାମାନ୍ୟ ପାର୍ଥକ୍ୟ ହୋଇପାରେ — ମାଙ୍ଗଳିକ କର୍ମ ପାଇଁ ସ୍ଥାନୀୟ ପଣ୍ଡିତ ଏବଂ ସରକାରୀ/ବ୍ୟାଙ୍କ ଛୁଟି ପାଇଁ ରାଜ୍ୟ ଗେଜେଟ୍ ଓ RBI ତାଲିକା ଯାଞ୍ଚ କରନ୍ତୁ।'
            : language === 'hi'
            ? 'अस्वीकरण (Disclaimer): लाहिड़ी अयनांश व स्थानीय अक्षांश-देशांतर पर आधारित खगोलीय गणना। क्षेत्रीय मतांतर से व्रत-तिथि में अंतर संभव है — शुभ कर्मों हेतु स्थानीय आचार्य तथा राजकीय/बैंक अवकाश की पुष्टि हेतु राज्य राजपत्र व RBI सूचना अवश्य देखें।'
            : 'Disclaimer: Calculated via Lahiri Ayanamsa for exact selected city coordinates; minor regional Panchang/Udaya-Tithi variations may occur. Consult local priests for rituals and verify Government/Bank holidays with State Gazette & RBI.'}
        </div>
      </div>
    );
  };

  // Scoped @page directive
  const dynamicPageStyle = (
    <style>{`
      @media print {
        @page {
          size: ${
            orientation === 'landscape'
              ? 'A4 landscape'
              : orientation === 'portrait'
              ? 'A4 portrait'
              : 'auto'
          };
          margin: ${orientation === 'portrait' ? '4.5mm 4mm' : '4mm'};
        }
      }
    `}</style>
  );

  // The print studio shows the sheet itself
  if (embedded) return renderMonthSheet(currentMonth, effectiveMonthDays, effectiveMonthMuhurtas, effectivePrimarySolar, {});

  // Standalone hidden print host (fast single-month SSR/print host)
  return (
    <div className="hidden print:block odia-print-standalone-host w-full">
      {dynamicPageStyle}
      {renderMonthSheet(currentMonth, effectiveMonthDays, effectiveMonthMuhurtas, effectivePrimarySolar, {})}
    </div>
  );
};
