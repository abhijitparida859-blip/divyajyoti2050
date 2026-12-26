import { POLAR_NOTE, isPolarBirth } from './PolarNote';
import { dateText } from '../../core/jataka/jataka_localization';
import { EAST_INDIAN_CELLS } from './KundaliCharts';
import { FRUIT_SHARE } from '../../core/jataka/planetary_avasthas_engine';
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { APP_PLAY_STORE_URL } from '../../core/appLinks';
const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;
import { KARANA_MAP, useI18n, YOGA_MAP } from '../../localization/i18n';
import { getLocalizedNativeName } from '../../localization/nameTransliteration';
import { BirthChartData, PlanetName } from '../../types/jataka';
import {
  buildLifetimeRoadmap,
  calculateTajikaVarshaphala,
  calculateYearlyForecast,
  getDashaPhala,
} from '../../core/jataka/yearly_forecast_engine';
import { ZODIAC_SIGNS } from '../../core/jataka/kundali_engine';
import { DASHA_JUDGED, DAY_CLASS, DAY_COUNT_NOTE, GOCHARA_RULE } from '../../core/jataka/traditionWords';
import { SUPPORT_RULE } from '../../core/jataka/remedies_engine';
import { ageOn, ageSpanText, spanText } from '../../core/jataka/spanText';
import { lifeSteps, phaseOf, sadeSatiRounds } from '../../core/jataka/lifeTransits';
import { findSignChange, type GrahaField } from '../../core/astronomy/grahaGochar';
import { getCivilDateInTimezone } from '../../core/jataka/daily_horoscope_service';
import {
  formatHouseOrdinal,
  formatLatLonHemisphere,
  formatSignDMS,
  TITHI_NAMES_TRILINGUAL
} from '../../core/jataka/jataka_localization';
import { KundaliChartsView, MONTH_SHORT } from './KundaliChartsView';
import { RashiEmblem } from './RashiEmblem';
import { fitKundaliPages } from '../../core/ui/sheetFit';
import type { KundaliLook } from '../../core/jataka/kundaliLook';
import { BookLookContext, BookThemeContext, ChapterHead, GrahaPic, GrahaWord } from './KundaliPdfArt';
import { BhavaLordColumns, BinduColumns, DashaRibbon, ShadbalaBars, TattvaBars, ZodiacWheel } from './KundaliPdfGraphs';
import { KundaliPdfCover } from './KundaliPdfCover';
import { buildMahaPages, MAHA_CONTENTS, MahaContents } from './KundaliMahaPages';
import { yogasNotFormed } from '../../core/jataka/yogaRules';
import { YearScoreMap } from './KundaliYearScoreMap';
import { useCommerce } from '../../core/commerce/useCommerce';
import { buildProfileKey, entitlementService } from '../../core/commerce/entitlementService';
import { brandLogoUrl } from '../common/DivyaJyotiBrandLogo';
import { DivyaJyotiCoBrandStamp, OfflineQrBadge } from '../common/DivyaJyotiCoBrandStamp';
import { resolveSmartQrTarget } from '../../core/qr/offlineQrGenerator';
import { Printer } from 'lucide-react';
import { PrintMode } from './PrintControls';

export type PrintOrientation = 'portrait' | 'landscape';
export type PrintChartStyle = 'east' | 'north' | 'south' | 'west' | '3d';
export type KundaliPdfTheme = 'sindoor_gold' | 'kashi_saffron' | 'royal_indigo' | 'ivory_maroon';

const PLAY_STORE_QR_URL = APP_PLAY_STORE_URL;

interface Props {
  chartData: BirthChartData;
  onPrint: () => void;
  hideHeader?: boolean;
  /** short = 5-page essentials • full = complete 18-chapter Grantha • year = chosen year's day-by-day calendar */
  mode?: PrintMode;
  year?: number;
  orientation?: PrintOrientation;
  /** Exact chart diagram style selected by the user (East/North/South/West/3D) */
  chartStyle?: PrintChartStyle;
  /** Royal A4 color theme */
  pdfTheme?: KundaliPdfTheme;
  /** State of birth in English, for the shrine on the cover. */
  birthStateEn?: string;
  /** Look of the Kundali page: decides the cover picture and the chapter heads. */
  look?: KundaliLook;
  /** Disable responsive viewport zoom inside offscreen 1:1 capture portal or manual zoom */
  disableAutoViewportScale?: boolean;
}

const PLANET_ORDER: PlanetName[] = [
  'Surya', 'Chandra', 'Mangala', 'Budha', 'Guru', 'Shukra', 'Shani', 'Rahu', 'Ketu',
];

const VIM_ORDER: PlanetName[] = ['Surya', 'Chandra', 'Mangala', 'Budha', 'Guru', 'Shukra', 'Shani'];

const DIGNITY_LABELS: Record<string, { or: string; hi: string; en: string }> = {
  Exalted: { or: 'ଉଚ୍ଚ', hi: 'उच्च', en: 'Exalted' },
  Moolatrikona: { or: 'ମୂଳତ୍ରିକୋଣ', hi: 'मूलत्रिकोण', en: 'Moolatrikona' },
  Own: { or: 'ସ୍ୱଗୃହୀ', hi: 'स्वगृही', en: 'Own' },
  Friendly: { or: 'ମିତ୍ର', hi: 'मित्र', en: 'Friendly' },
  Neutral: { or: 'ସମ', hi: 'सम', en: 'Neutral' },
  Enemy: { or: 'ଶତ୍ରୁ', hi: 'शत्रु', en: 'Enemy' },
  Debilitated: { or: 'ନୀଚ', hi: 'नीच', en: 'Debilitated' },
};

const YOGA_TYPE_LABELS: Record<string, { or: string; hi: string; en: string }> = {
  Auspicious: { or: 'ଶୁଭ ଯୋଗ', hi: 'शुभ योग', en: 'Auspicious' },
  Inauspicious: { or: 'ଦୋଷ / ଅଶୁଭ', hi: 'दोष / अशुभ', en: 'Dosha' },
  Rajayoga: { or: 'ରାଜଯୋଗ', hi: 'राजयोग', en: 'Rajayoga' },
};

const TRANSIT_EFFECT_LABELS: Record<string, { or: string; hi: string; en: string }> = {
  Auspicious: { or: 'ଶୁଭ', hi: 'शुभ', en: 'Good' },
  Neutral: { or: 'ମଧ୍ୟମ', hi: 'मध्यम', en: 'Middling' },
  Inauspicious: { or: 'ସତର୍କ', hi: 'सतर्क', en: 'Caution' },
};

const TARA_TYPE_LABELS: Record<string, { or: string; hi: string; en: string }> = {
  Janma: { or: 'ଜନ୍ମ', hi: 'जन्म', en: 'Janma' },
  Sampat: { or: 'ସମ୍ପତ୍', hi: 'सम्पत्', en: 'Sampat' },
  Vipat: { or: 'ବିପତ୍', hi: 'विपत्', en: 'Vipat' },
  Kshema: { or: 'କ୍ଷେମ', hi: 'क्षेम', en: 'Kshema' },
  Pratyak: { or: 'ପ୍ରତ୍ୟକ୍', hi: 'प्रत्यक्', en: 'Pratyak' },
  Pratyari: { or: 'ପ୍ରତ୍ୟରି', hi: 'प्रत्यरि', en: 'Pratyari' },
  Sadhaka: { or: 'ସାଧକ', hi: 'साधक', en: 'Sadhaka' },
  Naidhana: { or: 'ନୈଧନ', hi: 'नैधन', en: 'Naidhana' },
  Vadha: { or: 'ବଧ', hi: 'वध', en: 'Vadha' },
  Mitra: { or: 'ମିତ୍ର', hi: 'मित्र', en: 'Mitra' },
  ParamaMitra: { or: 'ପରମ ମିତ୍ର', hi: 'परम मित्र', en: 'Parama Mitra' },
  'Parama Mitra': { or: 'ପରମ ମିତ୍ର', hi: 'परम मित्र', en: 'Parama Mitra' },
};

const COMPACT_GRAHA: Record<PlanetName, { or: string; hi: string; en: string }> = {
  Surya: { or: 'ସୂର୍ଯ୍ୟ', hi: 'सूर्य', en: 'Sun' },
  Chandra: { or: 'ଚନ୍ଦ୍ର', hi: 'चन्द्र', en: 'Moon' },
  Mangala: { or: 'ମଙ୍ଗଳ', hi: 'मंगल', en: 'Mars' },
  Budha: { or: 'ବୁଧ', hi: 'बुध', en: 'Merc' },
  Guru: { or: 'ଗୁରୁ', hi: 'गुरु', en: 'Jup' },
  Shukra: { or: 'ଶୁକ୍ର', hi: 'शुक्र', en: 'Ven' },
  Shani: { or: 'ଶନି', hi: 'शनि', en: 'Sat' },
  Rahu: { or: 'ରାହୁ', hi: 'राहु', en: 'Rahu' },
  Ketu: { or: 'କେତୁ', hi: 'केतु', en: 'Ketu' },
};

const COMPACT_RASHI_EN: Record<string, string> = {
  Mesha: 'Mesha', Vrishabha: 'Vrishabha', Mithuna: 'Mithuna', Karka: 'Karka',
  Simha: 'Simha', Kanya: 'Kanya', Tula: 'Tula', Vrischika: 'Vrischika',
  Dhanu: 'Dhanu', Makara: 'Makara', Kumbha: 'Kumbha', Meena: 'Meena',
};

const GRAHA_FIELD: Record<PlanetName, GrahaField> = {
  Surya: 'sun', Chandra: 'moon', Mangala: 'mars', Budha: 'mercury', Guru: 'jupiter', Shukra: 'venus', Shani: 'saturn', Rahu: 'rahu', Ketu: 'ketu',
};
const DAY_PILL: Record<keyof typeof DAY_CLASS, string> = {
  Excellent: 'k-pill-exc', Good: 'k-pill-good', Average: 'k-pill-avg', Caution: 'k-pill-caut', Avoid: 'k-pill-avoid',
};
const WEEKDAY: Record<'or' | 'hi' | 'en', string[]> = {
  or: ['ରବି', 'ସୋମ', 'ମଙ୍ଗଳ', 'ବୁଧ', 'ଗୁରୁ', 'ଶୁକ୍ର', 'ଶନି'],
  hi: ['रवि', 'सोम', 'मंगल', 'बुध', 'गुरु', 'शुक्र', 'शनि'],
  en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
};

/** Contents with page numbers; reads the numbers when it draws, after every page is known. */
const TocWithPages: React.FC<{ items: string[]; pages: (number | null)[]; formatNumber: (v: string | number) => string }> = ({ items, pages, formatNumber }) => (
  <div className="book-toc-grid">
    {items.map((it, i) => (
      <div key={i} className="book-toc-row">
        <span className="book-toc-name">{it}</span>
        <span className="book-toc-dots" />
        <span className="book-toc-no">{pages[i] ? formatNumber(pages[i] as number) : ''}</span>
      </div>
    ))}
  </div>
);

export const KundaliPrintView: React.FC<Props> = ({
  chartData,
  hideHeader = false,
  mode = 'full',
  year: chosenYear,
  orientation = 'portrait',
  chartStyle = 'east',
  pdfTheme = 'sindoor_gold',
  birthStateEn,
  look = 'aakash',
  disableAutoViewportScale = false,
}) => {
  const { language, tRashi, tGraha, tNakshatra, formatNumber } = useI18n();
  useCommerce();
  // The pandit's name is printed when this very book comes from a pandit pass
  const bookOf = buildProfileKey(chartData.nativeName, chartData.dateTime.slice(0, 10), chartData.dateTime.slice(11, 16));
  const acharyaBrand = entitlementService.getActiveAcharyaBranding('kundali', entitlementService.canExportKundaliPdf(mode, bookOf, chosenYear));
  const L = (orText: string, hiText: string, enText: string) =>
    language === 'or' ? orText : language === 'hi' ? hiText : enText;

  const isLandscape = orientation === 'landscape';
  const displayNativeName = getLocalizedNativeName(chartData.nativeName, language) || chartData.nativeName;
  const civilToday = getCivilDateInTimezone(chartData.timezone);
  const selYear = chosenYear ?? civilToday.getFullYear();
  const viewportRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const [screenScale, setScreenScale] = useState<number>(() => {
    if (disableAutoViewportScale || typeof window === 'undefined') return 1;
    const targetW = isLandscape ? 1123 : 794;
    const availW = Math.max(240, window.innerWidth - 28);
    return availW < targetW + 10 ? Math.max(0.32, Number(((availW - 8) / targetW).toFixed(4))) : 1;
  });

  // Scale screen preview proportionally inside narrower containers so Landscape (1123px) NEVER clips on the right!
  useIsomorphicLayoutEffect(() => {
    if (disableAutoViewportScale || typeof window === 'undefined') {
      setScreenScale(1);
      return;
    }
    const vp = viewportRef.current;
    if (!vp || vp.closest('.kundali-offscreen-capture')) {
      setScreenScale(1);
      return;
    }
    const targetW = isLandscape ? 1123 : 794;
    const updateScale = () => {
      const vpW = vp.clientWidth || 0;
      const winW = typeof window !== 'undefined' ? Math.max(240, window.innerWidth - 28) : vpW;
      const availW = vpW > 80 ? Math.min(vpW, winW) : winW;
      if (!availW || availW < 80) return;
      if (availW < targetW + 10) {
        const next = Math.max(0.32, Number(((availW - 8) / targetW).toFixed(4)));
        setScreenScale(next);
      } else {
        setScreenScale(1);
      }
    };
    updateScale();
    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(updateScale);
      ro.observe(vp);
    }
    window.addEventListener('resize', updateScale);
    return () => {
      window.removeEventListener('resize', updateScale);
      ro?.disconnect();
    };
  }, [isLandscape, disableAutoViewportScale]);

  // Smart two-pass live A4 auto-balance + auto-fit: fills sparse pages cleanly AND eliminates bottom/right clipping
  useIsomorphicLayoutEffect(() => {
    const root = sheetRef.current;
    if (!root || typeof window === 'undefined') return;

    const applyFit = () => fitKundaliPages(root);

    applyFit();
    applyFit();
    let cancelled = false;
    const fontsObj = (document as Document & { fonts?: { ready: Promise<unknown> } }).fonts;
    if (fontsObj?.ready) {
      fontsObj.ready.then(() => {
        if (!cancelled) applyFit();
      }).catch(() => {});
    }
    window.addEventListener('beforeprint', applyFit);
    window.addEventListener('resize', applyFit);
    return () => {
      cancelled = true;
      window.removeEventListener('beforeprint', applyFit);
      window.removeEventListener('resize', applyFit);
    };
  }, [mode, orientation, selYear, chartStyle, language, chartData.dateTime, chartData.ascendantDegree, displayNativeName]);

  // Skip heavy 365-day calculation in Short mode (10x faster PDF & preview); decoupled from nativeName!
  const year = useMemo(() => {
    if (mode === 'short' || mode === 'maha') return null;
    return calculateYearlyForecast(
      chartData.planets.Chandra.signIndex,
      chartData.planets.Chandra.nakshatraIndex - 1,
      chartData.dashas as any[],
      mode === 'year' ? new Date(selYear, 0, 1) : civilToday,
      chartData.latitude,
      chartData.longitude,
      chartData.timezone,
      365
    );
  }, [
    chartData.planets.Chandra.signIndex,
    chartData.planets.Chandra.nakshatraIndex,
    chartData.dashas,
    chartData.latitude,
    chartData.longitude,
    chartData.timezone,
    mode,
    selYear,
  ]);

  const tajikaYear = useMemo(
    () => (mode === 'short' || mode === 'maha' ? null : calculateTajikaVarshaphala(chartData, selYear)),
    [chartData.ascendantSignIndex, chartData.planets.Chandra.signIndex, chartData.dateTime, chartData.dashas, mode, selYear]
  );

  const lifetimeRoadmap = useMemo(
    () => (mode === 'full' ? buildLifetimeRoadmap(chartData) : []),
    [chartData.dashas, chartData.planets, chartData.shadbala, chartData.dateTime, mode]
  );

  const birthMs = new Date(chartData.dateTime).getTime();
  /** Civil date of an instant by the clock of the birth place. */
  const isoOf = (at: number) => new Date(at + Math.round((chartData.timezone ?? 5.5) * 3600000)).toISOString().slice(0, 10);
  /** The day each planet leaves the sign it stands in today. */
  const leavesSignOn = useMemo(() => {
    if (mode === 'year' || mode === 'maha') return {} as Partial<Record<PlanetName, string>>;
    const now = new Date();
    return Object.fromEntries(PLANET_ORDER.map((p) => {
      const change = findSignChange(GRAHA_FIELD[p], now);
      return [p, change ? isoOf(change.at.getTime()) : ''];
    })) as Partial<Record<PlanetName, string>>;
  }, [mode, chartData.timezone]);

  const monthGroups = useMemo(() => {
    if (!year) return [] as [string, typeof year extends null ? never : NonNullable<typeof year>['days']][];
    const g: Record<string, typeof year.days> = {};
    for (const d of year.days) {
      const k = d.dateStr.slice(0, 7);
      (g[k] = g[k] ?? []).push(d);
    }
    return Object.entries(g);
  }, [year]);

  const MONTH_LONG_NAMES: Record<'or' | 'hi' | 'en', string[]> = {
    or: ['ଜାନୁଆରୀ', 'ଫେବୃଆରୀ', 'ମାର୍ଚ୍ଚ', 'ଅପ୍ରେଲ', 'ମଇ', 'ଜୁନ', 'ଜୁଲାଇ', 'ଅଗଷ୍ଟ', 'ସେପ୍ଟେମ୍ବର', 'ଅକ୍ଟୋବର', 'ନଭେମ୍ବର', 'ଡିସେମ୍ବର'],
    hi: ['जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'],
    en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  };

  const monthLabel = (ym: string) => {
    const [yy, mm] = ym.split('-').map(Number);
    const mName = MONTH_LONG_NAMES[language][(mm || 1) - 1];
    if (mName && yy) {
      return `${mName} ${formatNumber(yy)}`;
    }
    return formatNumber(ym);
  };

  const mapTok = (dict: Record<string, { or: string; hi: string; en: string }>, key: string) =>
    dict[key]?.[language] ?? key;

  const genderLabel =
    chartData.gender === 'female'
      ? L('ମହିଳା', 'महिला', 'Female')
      : chartData.gender === 'other'
      ? L('ଅନ୍ୟ', 'अन्य', 'Other')
      : L('ପୁରୁଷ', 'पुरुष', 'Male');

  const maha = chartData.currentDasha.mahadasha;
  const genDate = formatNumber(new Date().toLocaleDateString('en-GB'));
  const yesNo = (flag: boolean) => (flag ? L('ହଁ', 'हाँ', 'Yes') : L('ନାହିଁ', 'नहीं', 'No'));
  const birthDateRaw = chartData.dateTime.slice(0, 10);
  const birthDateShown = formatNumber(dateText(birthDateRaw, language));
  const birthTimeRaw = chartData.dateTime.length >= 16 ? chartData.dateTime.slice(11, 16) : '';
  const birthSecNum = chartData.dateTime.length >= 19 ? Number(chartData.dateTime.slice(17, 19)) || 0 : 0;
  const birthTzRaw = chartData.dateTime.length >= 25 ? chartData.dateTime.slice(19) : '';
  const birthTimeFormatted = (() => {
    if (!birthTimeRaw) return '';
    const [hhStr, mmStr] = birthTimeRaw.split(':');
    const hh = Number(hhStr);
    const mm = Number(mmStr);
    if (!Number.isFinite(hh) || !Number.isFinite(mm)) return birthTimeRaw;
    const isPM = hh >= 12;
    const h12 = hh % 12 || 12;
    const suffix = isPM ? L('ଅପରାହ୍ନ', 'अपराह्न', 'PM') : L('ପୂର୍ବାହ୍ନ', 'पूर्वाह्न', 'AM');
    const tzTag = birthTzRaw === '+05:30' ? 'IST' : birthTzRaw ? `UTC${birthTzRaw}` : '';
    const secPart = birthSecNum > 0 ? `:${formatNumber(String(birthSecNum).padStart(2, '0'))}` : '';
    return `${formatNumber(String(h12).padStart(2, '0'))}:${formatNumber(String(mm).padStart(2, '0'))}${secPart} ${suffix}${tzTag ? ` (${tzTag})` : ''}`;
  })();
  const ascDMS = formatSignDMS(chartData.ascendantDegree, false, formatNumber);
  const latStr = `${formatNumber(Math.abs(chartData.latitude).toFixed(4))}° ${chartData.latitude >= 0 ? 'N' : 'S'}`;
  const lonStr = `${formatNumber(Math.abs(chartData.longitude).toFixed(4))}° ${chartData.longitude >= 0 ? 'E' : 'W'}`;
  const isOdishaSeva = /besha|jagannath|srimandir|ବେଶ|ଜଗନ୍ନାଥ/i.test(
    `${chartData.remedies.jagannathRemedy.beshaLocalized?.en || ''} ${chartData.remedies.jagannathRemedy.stotraLocalized?.en || ''} ${chartData.remedies.jagannathRemedy.besha || ''}`
  );
  const acharyaQrTarget = acharyaBrand
    ? resolveSmartQrTarget(acharyaBrand.qrLink, acharyaBrand.phone)
    : '';

  const brandHeaderText = acharyaBrand
    ? acharyaBrand.studioName
    : L(
        'ଦିବ୍ୟଜ୍ୟୋତି • ବୈଦିକ ଜନ୍ମ କୁଣ୍ଡଳୀ ଗ୍ରନ୍ଥ',
        'दिव्यज्योति • वैदिक जन्म कुण्डली ग्रंथ',
        'DivyaJyoti • Vedic Janma Kundali Grantha'
      );

  const brandFooterText = acharyaBrand
    ? [acharyaBrand.studioName, acharyaBrand.astrologerName, acharyaBrand.phone].filter(Boolean).join(' • ')
    : L(
        'ଲାହିରି ଅୟନାଂଶରେ ଗଣନା',
        'लाहिरी अयनांश से गणना',
        'Computed with the Lahiri ayanamsha'
      );

  /** Houses with the most and the fewest bindus, ties named together. */
  const savExtremes = (() => {
    const rows = chartData.bhavaAnalysis.bhavas.map((b) => ({ n: b.houseNumber, v: b.savBindus }));
    const named = (v: number) => `${rows.filter((r) => r.v === v).map((r) => formatNumber(r.n)).join(', ')} (${formatNumber(v)})`;
    return { most: named(Math.max(...rows.map((r) => r.v))), fewest: named(Math.min(...rows.map((r) => r.v))) };
  })();

  /** The three things of a day, each with its own mark, so the count can be checked. */
  const dayMarks = (d: { taraGood: boolean; moonGood: boolean; tithiGood: boolean }) => (
    <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', columnGap: 4, fontSize: 6.8, fontWeight: 700, marginTop: 1.5 }}>
      {([
        [L('ତାରା', 'तारा', 'Tara'), d.taraGood],
        [L('ଚନ୍ଦ୍ର', 'चंद्र', 'Moon'), d.moonGood],
        [L('ତିଥି', 'तिथि', 'Tithi'), d.tithiGood],
      ] as const).map(([name, ok]) => (
        <span key={name} style={{ whiteSpace: 'nowrap', color: ok ? '#047857' : '#b91c1c' }}>{name} {ok ? '✓' : '✕'}</span>
      ))}
    </div>
  );

  const editionLabel =
    mode === 'short'
      ? L('ସଂକ୍ଷିପ୍ତ ସଂସ୍କରଣ (ଜରୁରୀ ବିଷୟ)', 'संक्षिप्त संस्करण (आवश्यक विषय)', 'Short Edition (Essentials)')
      : mode === 'year'
      ? L(`ସନ୍ ${formatNumber(selYear)} — ସମ୍ପୂର୍ଣ୍ଣ ବର୍ଷ ସଂସ୍କରଣ`, `सन् ${formatNumber(selYear)} — संपूर्ण वर्ष संस्करण`, `Year ${selYear} — Complete Year Edition`)
      : mode === 'maha'
      ? L('ମହା ଗ୍ରନ୍ଥ (୧୨ ଅଧ୍ୟାୟ, ସ୍ରୋତ ସହ)', 'महा ग्रंथ (१२ अध्याय, स्रोत सहित)', 'Great Book (12 chapters, with sources)')
      : L('ସମ୍ପୂର୍ଣ୍ଣ ଜୀବନ ସଂସ୍କରଣ (୧୮ ଅଧ୍ୟାୟ)', 'संपूर्ण जीवन संस्करण (१८ अध्याय)', 'Full Life Edition (18 Chapters)');

  const tocItems = useMemo(() => {
    if (mode === 'maha') return MAHA_CONTENTS.map((c) => c.name[language]);
    if (mode === 'year') {
      return [
        L('ଜନ୍ମ ବିବରଣୀ, ଲଗ୍ନ କୁଣ୍ଡଳୀ ଓ ଜନ୍ମ ପଞ୍ଚାଙ୍ଗ', 'जन्म विवरण, लग्न कुंडली और जन्म पंचांग', 'Birth details, Lagna chart and Janma Panchanga'),
        L(`ସନ୍ ${formatNumber(selYear)} ଏକ ନଜରରେ: ମୁନ୍ଥା, ଦଶା ଓ ୩୬୫ ଦିନର ମାନଚିତ୍ର`, `सन् ${formatNumber(selYear)} एक नज़र में: मुंथा, दशा और ३६५ दिन का नक्शा`, `${selYear} at a glance: Muntha, dashas and the map of 365 days`),
        L('ବାର ମାସ, ପ୍ରତି ଦିନର ତିଥି, ନକ୍ଷତ୍ର, ତାରା ଓ ଚନ୍ଦ୍ର', 'बारह महीने, हर दिन की तिथि, नक्षत्र, तारा और चंद्र', 'Twelve months: Tithi, nakshatra, Tara and Moon of every day'),
      ];
    }
    if (mode === 'short') {
      return [
        L('ଅଧ୍ୟାୟ ୧ — ଜନ୍ମ ବିବରଣୀ ଓ ଜନ୍ମ ପଞ୍ଚାଙ୍ଗ (୫ ଅଙ୍ଗ)', 'अध्याय १ — जन्म विवरण एवं जन्म पंचांग (५ अंग)', 'Chapter 1 — Birth Profile & Janma Panchanga'),
        L('ଅଧ୍ୟାୟ ୨ — ଲଗ୍ନ ଓ ନବାଂଶ ଚକ୍ର ଏବଂ ୯ ଗ୍ରହ ସ୍ଫୁଟ', 'अध्याय २ — लग्न एवं नवांश चक्र तथा ९ ग्रह स्फुट', 'Chapter 2 — Lagna and Navamsha charts, places of the 9 grahas'),
        L('ଅଧ୍ୟାୟ ୩ — ପଞ୍ଚସ୍ତରୀୟ ବିଂଶୋତ୍ତରୀ ଦଶା ଓ ଫଳ', 'अध्याय ३ — पंचस्तरीय विंशोत्तरी दशा एवं फल', 'Chapter 3 — 5-Tier Vimshottari Dasha & Phala'),
        L('ଅଧ୍ୟାୟ ୪ — ରାଜଯୋଗ, ମାଙ୍ଗଳିକ, କାଳସର୍ପ ଓ ସାଢ଼େସାତି', 'अध्याय ४ — राजयोग, मांगलिक, कालसर्प एवं साढ़ेसाती', 'Chapter 4 — Yogas, Manglik, Kala-Sarpa & Sade-Sati'),
        L('ଅଧ୍ୟାୟ ୫ — ଷଡ଼ବଳ, ବିଂଶୋପକ ଓ ସର୍ବାଷ୍ଟକବର୍ଗ (୩୩୭ ବିନ୍ଦୁ)', 'अध्याय ५ — षड्बल, विंशोपक एवं सर्वाष्टकवर्ग (३३७ बिंदु)', 'Chapter 5 — Shadbala, Vimsopaka & 337-Bindu Ashtakavarga'),
        L('ଅଧ୍ୟାୟ ୬ — ଜୀବନର ୬ କ୍ଷେତ୍ର', 'अध्याय ६ — जीवन के ६ क्षेत्र', 'Chapter 6 — Six areas of life'),
      ];
    }
    return [
      L('ଅଧ୍ୟାୟ ୧ — ଜନ୍ମ ବିବରଣୀ ଓ ଜନ୍ମ ପଞ୍ଚାଙ୍ଗ', 'अध्याय १ — जन्म विवरण एवं जन्म पंचांग', 'Ch. 1 — Birth Profile & Panchanga'),
      L('ଅଧ୍ୟାୟ ୨ — ଲଗ୍ନ ଓ ନବାଂଶ ଚକ୍ର ଏବଂ ୯ ଗ୍ରହ ସ୍ଫୁଟ', 'अध्याय २ — लग्न एवं नवांश चक्र तथा ९ ग्रह स्फुट', 'Ch. 2 — Charts and places of the grahas'),
      L('ଅଧ୍ୟାୟ ୩ — ପଞ୍ଚସ୍ତରୀୟ ବିଂଶୋତ୍ତରୀ ଦଶା', 'अध्याय ३ — पंचस्तरीय विंशोत्तरी दशा', 'Ch. 3 — 5-Tier Dasha & Phala'),
      L('ଅଧ୍ୟାୟ ୪ — ରାଜଯୋଗ ଓ ଦୋଷ ପରୀକ୍ଷା', 'अध्याय ४ — राजयोग एवं दोष परीक्षा', 'Ch. 4 — Yogas & Doshas'),
      L('ଅଧ୍ୟାୟ ୫ — ଷଡ଼ବଳ, ବିଂଶୋପକ ଓ ଅଷ୍ଟକବର୍ଗ', 'अध्याय ५ — षड्बल, विंशोपक एवं अष्टकवर्ग', 'Ch. 5 — Shadbala & Ashtakavarga'),
      L('ଅଧ୍ୟାୟ ୫.୫ — ଗ୍ରହ ବଳ ଓ ବିନ୍ଦୁର ଗ୍ରାଫ୍', 'अध्याय ५.५ — ग्रह बल और बिंदु के ग्राफ', 'Ch. 5B — Graphs of strength and bindus'),
      L('ଅଧ୍ୟାୟ ୬ — ଜୀବନ କ୍ଷେତ୍ର, ରତ୍ନ ଓ ଉପାୟ', 'अध्याय ६ — जीवन क्षेत्र, रत्न एवं उपाय', 'Ch. 6 — Life Domains & Remedies'),
      L('ଅଧ୍ୟାୟ ୭ — ବିଶେଷ ଲଗ୍ନ, ଇନ୍ଦୁ ଲଗ୍ନ ଓ ଉପଗ୍ରହ', 'अध्याय ७ — विशेष लग्न, इंदु लग्न एवं उपग्रह', 'Ch. 7 — Special Lagnas & Upagrahas'),
      L('ଅଧ୍ୟାୟ ୮ — ଅଵକହଡ଼ା ଚକ୍ର', 'अध्याय ८ — अवकहड़ा चक्र', 'Ch. 8 — Avakhada Chakra'),
      L('ଅଧ୍ୟାୟ ୯ — ଗ୍ରହ ଅବସ୍ଥା (୩-ସ୍ତରୀୟ)', 'अध्याय ९ — ग्रह अवस्था (३-स्तरीय)', 'Ch. 9 — Planetary Avasthas'),
      L('ଅଧ୍ୟାୟ ୧୦ — ଭୃଗୁ ନନ୍ଦୀ ନାଡ଼ୀ', 'अध्याय १० — भृगु नंदी नाड़ी', 'Ch. 10 — Bhrigu Nandi Nadi'),
      L('ଅଧ୍ୟାୟ ୧୧ — କୃଷ୍ଣମୂର୍ତ୍ତି ପଦ୍ଧତି (କେପି)', 'अध्याय ११ — कृष्णमूर्ति पद्धति (केपी)', 'Ch. 11 — KP System & Cusps'),
      L('ଅଧ୍ୟାୟ ୧୨ — ଜୈମିନୀ ଦର୍ଶନ', 'अध्याय १२ — जैमिनी दर्शन', 'Ch. 12 — Jaimini Chara Karakas'),
      L('ଅଧ୍ୟାୟ ୧୩ — ଭାବ ଚଳିତ (ଶ୍ରୀପତି)', 'अध्याय १३ — भाव चलित (श्रीपति)', 'Ch. 13 — Bhava Chalit'),
      L('ଅଧ୍ୟାୟ ୧୪ — ୧୨ ଭାବ ବିଶ୍ଳେଷଣ', 'अध्याय १४ — १२ भाव विश्लेषण', 'Ch. 14 — 12-Bhava Analysis'),
      L('ଅଧ୍ୟାୟ ୧୫ — ଆଜିର ଗୋଚର', 'अध्याय १५ — आज का गोचर', 'Ch. 15 — Transits today'),
      L('ଅଧ୍ୟାୟ ୧୬ — ପବିତ୍ର ନକ୍ଷତ୍ର', 'अध्याय १६ — पवित्र नक्षत्र', 'Ch. 16 — Sacred Nakshatra'),
      L('ଅଧ୍ୟାୟ ୧୭ — ସ୍ୱଭାବ, ଧର୍ମ ଓ ସାଢ଼େସାତୀର ବର୍ଷ', 'अध्याय १७ — स्वभाव, धर्म और साढ़ेसाती के वर्ष', 'Ch. 17 — Nature, dharma and the years of Sade Sati'),
      L('ଅଧ୍ୟାୟ ୧୮ — ୩୬୫-ଦିନ ବାର୍ଷିକ ଫଳ', 'अध्याय १८ — ३६५-दिन वार्षिक फल', 'Ch. 18 — 365-Day Varshaphala'),
    ];
  }, [mode, selYear, language, formatNumber]);

  const sheetPages: { id: string; title: string; body: React.ReactNode }[] = [];
  /** Page number of each chapter of the whole-life book, filled in once all pages are known. */
  const tocPageNumbers: (number | null)[] = [];

  const shortRashi = (s: string) =>
    language === 'en' ? (COMPACT_RASHI_EN[s] || s) : tRashi(s as any).replace(/\s*(राशि|ରାଶି)$/, '');

  const SOUTH_CELLS = [
    { signIdx: 11, r: 1, c: 1 }, { signIdx: 0, r: 1, c: 2 }, { signIdx: 1, r: 1, c: 3 }, { signIdx: 2, r: 1, c: 4 },
    { signIdx: 10, r: 2, c: 1 }, { signIdx: 3, r: 2, c: 4 },
    { signIdx: 9, r: 3, c: 1 }, { signIdx: 4, r: 3, c: 4 },
    { signIdx: 8, r: 4, c: 1 }, { signIdx: 7, r: 4, c: 2 }, { signIdx: 6, r: 4, c: 3 }, { signIdx: 5, r: 4, c: 4 },
  ];

  const renderPrintChakra = (title: string, housesData: typeof chartData.houses, ascSign: string, compact = false, small = false) => {
    // `small`: many charts on one page. Taller for their width, with letters large for their size.
    const svgW = 360;
    const smallShape = isLandscape ? '1 / 0.74' : '1 / 0.88';
    const svgH = small ? (isLandscape ? 266 : 312) : compact ? (isLandscape ? 186 : 228) : (isLandscape ? 204 : 244);

    if (chartStyle === 'north') {
      const H = svgH;
      const centers: { x: number; y: number }[] = [
        { x: 180, y: H * 0.24 },
        { x: 92, y: H * 0.12 },
        { x: 42, y: H * 0.26 },
        { x: 92, y: H * 0.50 },
        { x: 42, y: H * 0.74 },
        { x: 92, y: H * 0.88 },
        { x: 180, y: H * 0.76 },
        { x: 268, y: H * 0.88 },
        { x: 318, y: H * 0.74 },
        { x: 268, y: H * 0.50 },
        { x: 318, y: H * 0.26 },
        { x: 268, y: H * 0.12 },
      ];
      return (
        <div data-chart-style="north">
          <div className="text-[10.5px] font-extrabold text-amber-900 mb-1 flex items-center justify-between">
            <span>{title}</span>
            <span>{tRashi(ascSign as any)}</span>
          </div>
          <svg
            viewBox={`0 0 ${svgW} ${H}`}
            className="w-full h-auto rounded border-2 border-[#92400e] bg-[#fffdf7]"
            style={compact && isLandscape ? { maxHeight: '215px' } : undefined}
          >
            <rect x="1.5" y="1.5" width={svgW - 3} height={H - 3} rx="4" fill="#fffdf7" stroke="#92400e" strokeWidth="1.6" />
            <line x1="2" y1="2" x2={svgW - 2} y2={H - 2} stroke="#b45309" strokeWidth="1.15" />
            <line x1={svgW - 2} y1="2" x2="2" y2={H - 2} stroke="#b45309" strokeWidth="1.15" />
            <polygon
              points={`180,2 2,${H / 2} 180,${H - 2} ${svgW - 2},${H / 2}`}
              fill="none"
              stroke="#991b1b"
              strokeWidth="1.25"
            />
            {housesData.map((h, i) => {
              const pt = centers[i];
              const occs = h.planets.map(g => COMPACT_GRAHA[g][language]);
              // Next to the upper and lower edge a house is widest at the edge, at the sides it is narrow
              const side = [2, 4, 8, 10].includes(i);
              const perLine = small ? (occs.length > 4 && !side ? 3 : 2) : 2;
              const lines = small
                ? Array.from({ length: Math.ceil(occs.length / perLine) }, (_, k) => occs.slice(k * perLine, (k + 1) * perLine).join(' '))
                : [occs.slice(0, 2).join(' '), occs.slice(2, 4).join(' '), occs.slice(4).join(' ')].filter(Boolean);
              const size = small ? (occs.length > 4 || (side && occs.length > 2) ? 9.6 : 11.5) : 8.1;
              const step = small ? size * 1.24 : 9.5;
              const baseOffset = lines.length > 0 ? -(lines.length * step * 0.42) : 0;
              const x = small && side ? (pt.x < 180 ? 34 : 326) : pt.x;
              return (
                <g key={h.houseNumber}>
                  <text
                    x={x}
                    y={pt.y + baseOffset - 4}
                    fontSize={small ? 10.4 : i === 0 ? '8.5' : '7.6'}
                    fontWeight="800"
                    fill={i === 0 ? '#991b1b' : '#92400e'}
                    textAnchor="middle"
                  >
                    {formatNumber(h.signIndex + 1)}
                    {i === 0 ? ` (${L('ଲ', 'ल', 'A')})` : ''}
                  </text>
                  {lines.map((ln, lIdx) => (
                    <text
                      key={lIdx}
                      x={x}
                      y={pt.y + baseOffset + (small ? step - 3 : 7) + lIdx * step}
                      fontSize={size}
                      fontWeight="700"
                      fill="#1c1917"
                      textAnchor="middle"
                    >
                      {ln}
                    </text>
                  ))}
                </g>
              );
            })}
          </svg>
        </div>
      );
    }

    if (chartStyle === 'south') {
      return (
        <div data-chart-style="south">
          <div className="text-[10.5px] font-extrabold text-amber-900 mb-1 flex items-center justify-between">
            <span>{title}</span>
            <span>{tRashi(ascSign as any)}</span>
          </div>
          <div
            className={`kundali-chouka-mini${small ? ' chouka-small' : ''}`}
            style={small ? { aspectRatio: smallShape, maxHeight: 'none' } : compact ? { aspectRatio: isLandscape ? '1 / 0.54' : '1 / 0.80' } : undefined}
          >
            {SOUTH_CELLS.map(cell => {
              const house = housesData.find(h => h.signIndex === cell.signIdx) || housesData[cell.signIdx];
              const isLagna = house.houseNumber === 1;
              const occ = house.planets.map(g => COMPACT_GRAHA[g][language]).join(small ? ' ' : ' • ');
              const denseClass = small && house.planets.length >= 4 ? '!text-[7.2px] !leading-[1.15]' : house.planets.length >= 4 ? '!text-[7.8px] !leading-[1.18]' : house.planets.length === 3 ? '!text-[8.2px]' : '';
              return (
                <div
                  key={cell.signIdx}
                  className="chouka-cell"
                  style={{
                    gridRow: cell.r,
                    gridColumn: cell.c,
                    backgroundColor: isLagna ? '#fef3c7' : undefined,
                  }}
                >
                  <div className="chouka-meta">
                    {shortRashi(house.sign)} {isLagna ? `${small ? '' : '• '}${L('ଲଗ୍ନ', 'लग्न', 'Asc')}` : `(${formatNumber(house.houseNumber)})`}
                  </div>
                  <div className={`chouka-planets ${denseClass}`}>{occ || '—'}</div>
                </div>
              );
            })}
            <div className="chouka-center">
              <div className="text-[10px] font-extrabold text-amber-950 leading-tight">{displayNativeName}</div>
              <div className="text-[8.2px] text-stone-700 font-semibold mt-0.5">{title}</div>
              <div className="text-[8.5px] font-extrabold text-amber-900 mt-0.5">{L('ଦକ୍ଷିଣ ଚକ୍ର', 'दक्षिण चक्र', 'South Chart')}</div>
            </div>
          </div>
        </div>
      );
    }

    if (chartStyle === 'west' || chartStyle === '3d') {
      const H = svgH;
      const cx = svgW / 2;
      const cy = H / 2;
      const outerR = Math.min(cx - 12, cy - 10);
      const midR = outerR * 0.78;
      const hubR = outerR * 0.30;
      const is3D = chartStyle === '3d';
      const ringCol = is3D ? '#4338ca' : '#92400e';
      const innerRingCol = is3D ? '#d97706' : '#b45309';
      return (
        <div data-chart-style={chartStyle}>
          <div className="text-[10.5px] font-extrabold text-amber-900 mb-1 flex items-center justify-between">
            <span>{title}</span>
            <span>{tRashi(ascSign as any)}</span>
          </div>
          <svg
            viewBox={`0 0 ${svgW} ${H}`}
            className="w-full h-auto rounded border-2 border-[#92400e] bg-[#fffdf7]"
            style={compact && isLandscape ? { maxHeight: '215px' } : undefined}
          >
            <rect x="1.5" y="1.5" width={svgW - 3} height={H - 3} rx="6" fill={is3D ? '#fdfbf5' : '#fffdf7'} stroke={ringCol} strokeWidth="1.5" />
            <circle cx={cx} cy={cy} r={outerR} fill="none" stroke={ringCol} strokeWidth="1.6" />
            <circle cx={cx} cy={cy} r={midR} fill={is3D ? '#eef2ff' : '#fffbeb'} fillOpacity="0.45" stroke={innerRingCol} strokeWidth="1" />
            {is3D && <circle cx={cx} cy={cy} r={outerR * 0.56} fill="none" stroke="#818cf8" strokeWidth="0.7" strokeDasharray="3 2" />}
            <circle cx={cx} cy={cy} r={hubR} fill="#fffbeb" stroke={ringCol} strokeWidth="1.3" />

            {Array.from({ length: 12 }).map((_, i) => {
              const deg = 180 - i * 30;
              const rad = (deg * Math.PI) / 180;
              return (
                <line
                  key={i}
                  x1={cx + hubR * Math.cos(rad)}
                  y1={cy + hubR * Math.sin(rad)}
                  x2={cx + outerR * Math.cos(rad)}
                  y2={cy + outerR * Math.sin(rad)}
                  stroke={i === 0 ? '#991b1b' : innerRingCol}
                  strokeWidth={i === 0 ? '1.6' : '0.65'}
                  strokeOpacity={i === 0 ? '0.95' : '0.45'}
                />
              );
            })}

            {housesData.map((h, i) => {
              const midDeg = 180 - i * 30 - 15;
              const midRad = (midDeg * Math.PI) / 180;
              const rSign = (outerR + midR) / 2;
              const rNum = hubR + (midR - hubR) * 0.25;
              const rPlan = hubR + (midR - hubR) * 0.68;
              const occs = h.planets.map(g => COMPACT_GRAHA[g][language]);
              const lines = [occs.slice(0, 2).join(' '), occs.slice(2).join(' ')].filter(Boolean);
              const sx = cx + rSign * Math.cos(midRad);
              const sy = cy + rSign * Math.sin(midRad);
              const nx = cx + rNum * Math.cos(midRad);
              const ny = cy + rNum * Math.sin(midRad);
              const px = cx + rPlan * Math.cos(midRad);
              const py = cy + rPlan * Math.sin(midRad);
              return (
                <g key={h.houseNumber}>
                  <text x={sx} y={sy + 2.5} fontSize="6.7" fontWeight="800" fill={ringCol} textAnchor="middle">
                    {language === 'en' ? shortRashi(h.sign).slice(0, 4) : shortRashi(h.sign)}
                  </text>
                  <text x={nx} y={ny + 2.5} fontSize="6.5" fontWeight="800" fill={i === 0 ? '#991b1b' : '#78350f'} textAnchor="middle">
                    {formatNumber(h.houseNumber)}
                  </text>
                  {is3D && occs.length > 0 && (
                    <circle cx={px} cy={py - 1} r="2.6" fill="#d97706" stroke="#7c2d12" strokeWidth="0.7" />
                  )}
                  {lines.map((ln, lIdx) => (
                    <text
                      key={lIdx}
                      x={px}
                      y={py + (is3D ? 6 : 2) + lIdx * 7.5}
                      fontSize="6.7"
                      fontWeight="800"
                      fill="#1c1917"
                      textAnchor="middle"
                    >
                      {ln}
                    </text>
                  ))}
                </g>
              );
            })}

            <polygon
              points={`${cx - outerR - 5},${cy} ${cx - outerR + 3},${cy - 3.5} ${cx - outerR + 3},${cy + 3.5}`}
              fill="#991b1b"
            />
            <text x={cx} y={cy - 2} fontSize="7.4" fontWeight="900" fill="#7c1d18" textAnchor="middle">
              {is3D ? L('୩D ବ୍ରହ୍ମାଣ୍ଡ', '३D ब्रह्मांड', '3D Mandala') : L('ଭାଚକ୍ର', 'भचक्र', 'Wheel')}
            </text>
            <text x={cx} y={cy + 8} fontSize="6.8" fontWeight="800" fill="#78350f" textAnchor="middle">
              {shortRashi(ascSign)}
            </text>
          </svg>
        </div>
      );
    }

    return (
      <div data-chart-style="east">
        <div className="text-[10.5px] font-extrabold text-amber-900 mb-1 flex items-center justify-between">
          <span>{title}</span>
          <span>{tRashi(ascSign as any)}</span>
        </div>
        <div className="kundali-chouka-mini" data-east="1" style={small ? { aspectRatio: smallShape, maxHeight: 'none' } : compact ? { aspectRatio: isLandscape ? '1 / 0.54' : '1 / 0.80' } : undefined}>
          <svg viewBox="0 0 300 300" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden="true">
            {EAST_INDIAN_CELLS.map((cell, signIdx) => (
              <polygon
                key={signIdx}
                points={cell.poly}
                fill={housesData[0].signIndex === signIdx ? '#fde9b0' : '#fffdf7'}
                stroke="#b45309"
                strokeWidth="1"
                vectorEffect="non-scaling-stroke"
              />
            ))}
          </svg>
          {EAST_INDIAN_CELLS.map((cell, signIdx) => {
            const house = housesData.find((h) => h.signIndex === signIdx) ?? housesData[0];
            const occ = house.planets.map((g) => COMPACT_GRAHA[g][language]);
            const corner = cell.poly.split(' ').length === 3;
            // Half a square with much to hold (or a flat landscape chart): the words start in its right angle, where it is widest
            const points = cell.poly.split(' ').map((pt) => pt.split(',').map(Number));
            const angle = corner && (occ.length > 2 || (small ? language === 'en' : isLandscape))
              ? points.find(([x, y], i) => points.some(([px], k) => k !== i && px === x) && points.some(([, py], k) => k !== i && py === y))
              : undefined;
            const perLine = corner && !angle ? 2 : 3;
            const right = !!angle && angle[0] > Math.min(...points.map(([x]) => x));
            const low = !!angle && angle[1] > Math.min(...points.map(([, y]) => y));
            return (
              <div
                key={signIdx}
                data-east-sign={signIdx}
                data-house={house.houseNumber}
                className={`absolute flex flex-col ${angle ? '' : 'items-center justify-center text-center'}`}
                style={
                  angle
                    ? { [right ? 'right' : 'left']: `${(right ? 300 - angle[0] : angle[0]) / 3 + 1.4}%`, [low ? 'bottom' : 'top']: `${(low ? 300 - angle[1] : angle[1]) / 3 + 1.6}%`, width: '30%', textAlign: right ? 'right' : 'left' }
                    : { left: `${cell.x / 3 - (corner ? 11 : 16)}%`, top: `${cell.y / 3 - 13}%`, width: corner ? '22%' : '32%', height: '26%' }
                }
              >
                <div style={{ fontSize: 7.6, fontWeight: 800, color: '#92400e', lineHeight: 1.25, whiteSpace: 'nowrap' }}>
                  {shortRashi(house.sign)} {house.houseNumber === 1 ? L('ଲଗ୍ନ', 'लग्न', 'Asc') : formatNumber(house.houseNumber)}
                </div>
                {occ.length > 0 && (
                  <div style={{ fontSize: corner && occ.length > 4 ? (language === 'en' ? 6 : 6.6) : occ.length > 3 ? 7 : corner ? 7.8 : 8.6, fontWeight: 700, color: '#1c1917', lineHeight: 1.22 }}>
                    {Array.from({ length: Math.ceil(occ.length / perLine) }, (_, k) => <div key={k} style={{ whiteSpace: 'nowrap' }}>{occ.slice(k * perLine, (k + 1) * perLine).join(' ')}</div>)}
                  </div>
                )}
              </div>
            );
          })}
          <div className="absolute flex flex-col items-center justify-center text-center" style={{ left: '34.5%', top: '35%', width: '31%', height: '30%' }}>
            <div className="text-[9.5px] font-extrabold text-amber-950 leading-tight">{displayNativeName}</div>
            <div className="text-[8px] text-stone-700 font-semibold mt-0.5">{title}</div>
          </div>
        </div>
      </div>
    );
  };

  // Shared Reusable Section Blocks
  const ch1CoreBlock = (
    <>
      <ChapterHead graha="Chandra">
        {L('ଅଧ୍ୟାୟ ୧ — ଜନ୍ମ ବିବରଣୀ ଓ ଜନ୍ମ ପଞ୍ଚାଙ୍ଗ', 'अध्याय १ — जन्म विवरण एवं जन्म पंचांग', 'Chapter 1 — Birth Profile & Janma Panchanga')}
      </ChapterHead>
      <table className="book-table">
        <tbody>
          <tr>
            <td className="k">{L('ନାମ', 'नाम', 'Name')}</td>
            <td>
              <span className="inline-flex items-center gap-2">
                {chartData.photoDataUrl && (
                  <img
                    src={chartData.photoDataUrl}
                    alt={displayNativeName}
                    className="w-7 h-7 rounded-full object-cover border border-amber-700 shrink-0"
                  />
                )}
                <span>{displayNativeName}</span>
              </span>
            </td>
            <td className="k">{L('ଲିଙ୍ଗ', 'लिंग', 'Gender')}</td><td>{genderLabel}</td>
          </tr>
          <tr>
            <td className="k">{L('ଜନ୍ମ ତାରିଖ ଓ ସମୟ', 'जन्म तिथि व समय', 'Birth Date & Time')}</td><td>{birthDateShown}{birthTimeFormatted ? ` • ${birthTimeFormatted}` : ''}</td>
            <td className="k">{L('ଜନ୍ମ ସ୍ଥାନ', 'जन्म स्थान', 'Birth Place')}</td><td>{chartData.birthPlace}</td>
          </tr>
          <tr>
            <td className="k">{L('ଅକ୍ଷାଂଶ / ଦ୍ରାଘିମା', 'अक्षांश / देशांतर', 'Lat / Lon')}</td><td>{formatLatLonHemisphere(chartData.latitude, chartData.longitude, 4, formatNumber)}</td>
            <td className="k">{L('ଅୟନାଂଶ', 'अयनांश', 'Ayanamsa')}</td><td>{formatNumber(chartData.ayanamsa)}° ({L('ଲାହିରି', 'लाहिरी', 'Lahiri')})</td>
          </tr>
          <tr>
            <td className="k">{L('ଲଗ୍ନ', 'लग्न', 'Ascendant')}</td><td>{tRashi(chartData.ascendantSign)} ({ascDMS})</td>
            <td className="k">{L('ଚନ୍ଦ୍ର ରାଶି ଓ ନକ୍ଷତ୍ର', 'चन्द्र राशि व नक्षत्र', 'Moon & Nakshatra')}</td><td>{tRashi(chartData.planets.Chandra.sign)} • {tNakshatra(chartData.planets.Chandra.nakshatra)}-{formatNumber(chartData.planets.Chandra.pada)}</td>
          </tr>
        </tbody>
      </table>

      <div className="book-subhead">{L('ଜନ୍ମ ପଞ୍ଚାଙ୍ଗ — ୫ ପବିତ୍ର ଅଙ୍ଗ', 'जन्म पंचांग — ५ पवित्र अंग', 'Janma Panchanga — 5 Sacred Pillars')}</div>
      <table className="book-table">
        <tbody>
          {[
            chartData.janmaPanchanga.tithi,
            chartData.janmaPanchanga.vara,
            chartData.janmaPanchanga.nakshatra,
            chartData.janmaPanchanga.yoga,
            chartData.janmaPanchanga.karana,
          ].map((pl, i) => (
            <tr key={i}>
              <td className="k" style={{ width: '22%' }}>{pl.name[language]}</td>
              <td style={{ width: '34%' }}>{pl.value[language]}</td>
              <td className="k" style={{ width: '14%' }}>{L('ସ୍ୱାମୀ', 'स्वामी', 'Lord')}</td>
              <td>
                {typeof pl.rulingLord === 'string'
                  ? (PLANET_ORDER as string[]).includes(pl.rulingLord)
                    ? tGraha(pl.rulingLord as PlanetName)
                    : pl.rulingLord
                  : '—'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
  const ch2ChartsPlanetsBlock = (
    <>
      <ChapterHead graha="Surya">
        {L('ଅଧ୍ୟାୟ ୨ — ଲଗ୍ନ ଓ ନବାଂଶ ଚକ୍ର ଏବଂ ୯ ଗ୍ରହ ସ୍ଫୁଟ', 'अध्याय २ — लग्न एवं नवांश चक्र तथा ९ ग्रह स्फुट', 'Chapter 2 — Lagna and Navamsha charts, places of the 9 grahas')}
      </ChapterHead>
      <div className="kundali-dual-charts">
        {renderPrintChakra(L('ଲଗ୍ନ କୁଣ୍ଡଳୀ (D1)', 'लग्न कुण्डली (D1)', 'Lagna Kundali (D1)'), chartData.houses, chartData.ascendantSign)}
        {renderPrintChakra(
          L('ନବାଂଶ କୁଣ୍ଡଳୀ (D9)', 'नवांश कुण्डली (D9)', 'Navamsha Kundali (D9)'),
          chartData.navamshaHouses,
          chartData.vargas?.D9?.ascendantSign || chartData.ascendantSign
        )}
      </div>
      <div className="book-subhead">{L('ଗ୍ରହ ସ୍ଫୁଟ ତାଲିକା (DMS)', 'ग्रह स्फुट तालिका (DMS)', 'Planetary Positions (DMS)')}</div>
      <table className="book-table">
        <thead>
          <tr>
            <th>{L('ଗ୍ରହ', 'ग्रह', 'Graha')}</th>
            <th>{L('ରାଶି', 'राशि', 'Rashi')}</th>
            <th>{L('ଅଂଶ-କଳା', 'अंश-कला', 'DMS')}</th>
            <th>{L('ନକ୍ଷତ୍ର-ପାଦ', 'नक्षत्र-पाद', 'Nakshatra-Pada')}</th>
            <th style={{ width: '7%' }}>{L('ଭାବ', 'भाव', 'H')}</th>
            <th>{L('ଅବସ୍ଥା', 'स्थिति', 'Dignity')}</th>
            <th style={{ width: '9%' }}>{L('ବକ୍ରୀ', 'वक्री', 'Vakri')}</th>
            <th>{L('ନବାଂଶ', 'नवांश', 'D9')}</th>
          </tr>
        </thead>
        <tbody>
          {PLANET_ORDER.map(g => {
            const p = chartData.planets[g];
            return (
              <tr key={g}>
                <td className="font-bold"><GrahaWord planet={g}>{tGraha(g)}</GrahaWord></td>
                <td>{tRashi(p.sign)}</td>
                <td>{formatNumber(String(p.deg).padStart(2, '0'))}°{formatNumber(String(p.min).padStart(2, '0'))}'{formatNumber(String(p.sec).padStart(2, '0'))}"</td>
                <td>{tNakshatra(p.nakshatra)}-{formatNumber(p.pada)}</td>
                <td>{formatNumber(p.house)}</td>
                <td>
                  {mapTok(DIGNITY_LABELS, p.dignity)}
                  {p.isCombust ? ` + ${L('ଅସ୍ତ', 'अस्त', 'Combust')}` : ''}
                </td>
                <td>{p.isRetrograde ? L('ବକ୍ରୀ', 'वक्री', 'R') : '—'}</td>
                <td>{tRashi(p.navamshaSign)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </>
  );

  /** `parts`: the Antardashas of the running Mahadasha, or the Pratyantardashas of the running Antardasha. */
  const ch3DashaBlock = (parts: 'none' | 'antar' | 'prat' = 'none', datesOnly = false) => {
    const activeMahaObj = chartData.dashas.find(d => d.planet === maha);
    const nowAntar = chartData.currentDasha.antardasha;
    const antars = (parts === 'antar' ? activeMahaObj?.subDashas : parts === 'prat' ? activeMahaObj?.subDashas?.find((a) => a.planet === nowAntar)?.subDashas : undefined) ?? [];
    const running = parts === 'prat' ? chartData.currentDasha.pratyantardasha : nowAntar;
    const day = (iso: string) => formatNumber(dateText(parts === 'prat' ? iso.slice(0, 10) : iso.slice(0, 7), language));
    return (
      <>
        <ChapterHead graha={maha as PlanetName}>
          {datesOnly
            ? L('ଅଧ୍ୟାୟ ୩ — ଏବେର ବିଂଶୋତ୍ତରୀ ଦଶା', 'अध्याय ३ — अभी की विंशोत्तरी दशा', 'Chapter 3 — The Vimshottari dasha now')
            : L('ଅଧ୍ୟାୟ ୩ — ପଞ୍ଚସ୍ତରୀୟ ବିଂଶୋତ୍ତରୀ ଦଶା ଓ ଫଳ', 'अध्याय ३ — पंचस्तरीय विंशोत्तरी दशा एवं फल', 'Chapter 3 — 5-Tier Vimshottari Dasha & Phala')}
        </ChapterHead>
        <div className="book-note">
          <b>{L('ବର୍ତ୍ତମାନ ଦଶା ଶୃଙ୍ଖଳା:', 'वर्तमान दशा श्रृंखला:', 'Current Chain:')}</b>{' '}
          {tGraha(maha)} → {tGraha(chartData.currentDasha.antardasha)} →{' '}
          {chartData.currentDasha.pratyantardasha ? tGraha(chartData.currentDasha.pratyantardasha) : '—'} →{' '}
          {chartData.currentDasha.sookshmasha ? tGraha(chartData.currentDasha.sookshmasha) : '—'} →{' '}
          {chartData.currentDasha.pranadasha ? tGraha(chartData.currentDasha.pranadasha) : '—'}
          <br />
          {L(`${tGraha(nowAntar)}ଙ୍କ ଅନ୍ତର୍ଦ୍ଦଶା`, `${tGraha(nowAntar)} की अंतर्दशा`, `Antardasha of ${tGraha(nowAntar)}`)}: {formatNumber(dateText(chartData.currentDasha.startDate, language))} – {formatNumber(dateText(chartData.currentDasha.endDate, language))}{' '}
          ({formatNumber(chartData.currentDasha.progressPercentage)}% {L('ବିତିଛି', 'बीत चुकी', 'over')})
        </div>
        <table className="book-table">
          <thead>
            <tr>
              <th>{L('ମହାଦଶା', 'महादशा', 'Mahadasha')}</th>
              <th>{L('ଆରମ୍ଭ', 'प्रारंभ', 'Start')}</th>
              <th>{L('ସମାପ୍ତି', 'समाप्ति', 'End')}</th>
              <th style={{ width: '16%' }}>{L('ଅବଧି', 'अवधि', 'Length')}</th>
            </tr>
          </thead>
          <tbody>
            {chartData.dashas.map(d => (
              <tr key={d.planet} className={d.planet === maha ? 'row-active' : ''}>
                <td className="font-bold">
                  <GrahaWord planet={d.planet}>
                    {tGraha(d.planet)}
                    {d.planet === maha ? ` (${L('ଚାଲୁ', 'चल रही', 'Running')})` : ''}
                  </GrahaWord>
                </td>
                <td>{formatNumber(dateText(d.startDate, language))}</td>
                <td>{formatNumber(dateText(d.endDate, language))}</td>
                <td>{formatNumber(spanText((d.endMs ?? 0) - Math.max(d.startMs ?? 0, birthMs), language))}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {antars.length > 0 && (
          <>
            <div className="book-subhead">
              {parts === 'prat'
                ? `${tGraha(maha)} – ${tGraha(nowAntar)}: ${L('ପ୍ରତ୍ୟନ୍ତର୍ଦ୍ଦଶା', 'प्रत्यंतर्दशाएँ', 'Pratyantardashas')}`
                : `${tGraha(maha)}: ${L('ଅନ୍ତର୍ଦ୍ଦଶା', 'अंतर्दशाएँ', 'Antardashas')}`}
            </div>
            <div className="grid grid-cols-3 gap-2">
              {[0, 3, 6].map(startIdx => (
                <table key={startIdx} className="book-table book-whole !my-0">
                  <thead>
                    <tr>
                      <th style={{ width: '33%' }}>{L('ଗ୍ରହ', 'ग्रह', 'Graha')}</th>
                      <th>{L('ସମୟ', 'अवधि', 'Period')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {antars.slice(startIdx, startIdx + 3).map((ad, k) => (
                      <tr key={k} className={ad.planet === running ? 'row-active' : ''}>
                        <td className="font-bold"><GrahaWord planet={ad.planet}>{COMPACT_GRAHA[ad.planet]?.[language] || tGraha(ad.planet)}</GrahaWord></td>
                        <td className="text-[8.2px]">{day(ad.startDate)} – {day(ad.endDate)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ))}
            </div>
          </>
        )}
        {!datesOnly && <div className="book-note"><b>{tGraha(maha)}:</b> {getDashaPhala(maha as PlanetName)[language]}</div>}
        {/* The same graha for both: once is enough */}
        {!datesOnly && chartData.currentDasha.antardasha !== maha && <div className="book-note"><b>{tGraha(chartData.currentDasha.antardasha)}:</b> {getDashaPhala(chartData.currentDasha.antardasha)[language]}</div>}
      </>
    );
  };

  const buildDoshaBlock = () => (
    <>
      <div className="book-subhead">{L('ବିଶେଷ ଦୋଷ ପରୀକ୍ଷା', 'विशेष दोष परीक्षा', 'Special Dosha Tests')}</div>
      <div className="book-note">
        <b>{L('ମାଙ୍ଗଳିକ ଦୋଷ:', 'मांगलिक दोष:', 'Manglik:')}</b> {yesNo(chartData.manglik.isManglik)} — {chartData.manglik.description[language]}
      </div>
      <div className="book-note">
        <b>{L('କାଳସର୍ପ ଯୋଗ:', 'कालसर्प योग:', 'Kala Sarpa:')}</b> {chartData.kalaSarpa.hasDosha ? chartData.kalaSarpa.name[language] : L('ନାହିଁ', 'नहीं', 'No')} — {chartData.kalaSarpa.description[language]}
      </div>
      <div className="book-note">
        <b>{L('ଶନି ସାଢ଼େସାତି:', 'शनि साढ़ेसाती:', 'Sade Sati:')}</b> {formatNumber(chartData.gochara.sadeSati.description[language])}
        {chartData.gochara.sadeSati.isActive ? ` ${chartData.gochara.sadeSati.remedy[language]}` : ''}
      </div>
    </>
  );

  /** Where the planets stand today, how the tradition counts it, and until when. */
  const transitTable = (list: PlanetName[]) => (
    <>
      <table className="book-table" data-testid="kundali-transit-table">
        <thead>
          <tr>
            <th style={{ width: '17%' }}>{L('ଗ୍ରହ', 'ग्रह', 'Graha')}</th>
            <th style={{ width: '15%' }}>{L('ରାଶି', 'राशि', 'Sign')}</th>
            <th style={{ width: '11%' }}>{L('ଅଂଶ', 'अंश', 'Degree')}</th>
            <th style={{ width: '10%' }}>{L('ଲଗ୍ନରୁ', 'लग्न से', 'From Lagna')}</th>
            <th style={{ width: '10%' }}>{L('ଚନ୍ଦ୍ରରୁ', 'चंद्र से', 'From Moon')}</th>
            <th style={{ width: '10%' }}>{L('ବିନ୍ଦୁ', 'बिंदु', 'Bindus')}</th>
            <th style={{ width: '13%' }}>{L('ସ୍ଥାନ', 'स्थान', 'Place')}</th>
            <th>{L('ଏହି ରାଶିରେ କେବେ ଯାଏ', 'इस राशि में कब तक', 'In this sign until')}</th>
          </tr>
        </thead>
        <tbody>
          {list.map((g) => {
            const tp = chartData.gochara.planets[g];
            return (
              <tr key={g}>
                <td className="font-bold"><GrahaWord planet={g}>{tGraha(g)}</GrahaWord></td>
                <td>{tRashi(tp.sign)}</td>
                <td>{formatNumber(tp.degreeInSign.toFixed(1))}°</td>
                <td>{formatNumber(tp.houseFromLagna)}</td>
                <td>{formatNumber(tp.houseFromMoon)}</td>
                <td>{formatNumber(tp.savPointsInHouse)}</td>
                <td className="font-bold">{mapTok(TRANSIT_EFFECT_LABELS, tp.transitEffect)}</td>
                <td>{leavesSignOn[g] ? formatNumber(dateText(leavesSignOn[g] as string, language)) : '—'}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <div className="book-note !mt-1">{formatNumber(GOCHARA_RULE[language])}</div>
    </>
  );
  const transitDay = formatNumber(dateText(chartData.gochara.transitDate, language));

  /** Why a gem is not simply to be worn: only for those the tradition is careful about. */
  const gemNotes = (() => {
    const careful = chartData.remedies.gemstones.filter((g) => g.wearingMode === 'trial_or_mantra' && g.safetyNote);
    return careful.length === 0 ? null : (
      <div className="book-note" data-testid="kundali-gem-notes">
        {careful.map((g) => <div key={g.type}><b>{g.gemstone[language]}:</b> {formatNumber(g.safetyNote![language])}</div>)}
      </div>
    );
  })();

  /** Gifts and Rudraksha of the three planets, with the rule that chose them. */
  const supportTable = (
    <>
      <table className="book-table">
        <thead>
          <tr>
            <th style={{ width: '22%' }}>{L('କାହା ପାଇଁ', 'किसके लिए', 'For')}</th>
            <th style={{ width: '16%' }}>{L('ବାର', 'दिन', 'Day')}</th>
            <th>{L('ଦାନ', 'दान', 'Gift')}</th>
            <th style={{ width: '16%' }}>{L('ରୁଦ୍ରାକ୍ଷ', 'रुद्राक्ष', 'Rudraksha')}</th>
          </tr>
        </thead>
        <tbody>
          {chartData.remedies.daanaRemedies.map((dn, i) => {
            const r = chartData.remedies.rudrakshas[i];
            return (
              <tr key={i}>
                <td className="k">{dn.target[language]}</td>
                <td>{dn.day[language]}</td>
                <td>{dn.item[language]}</td>
                <td>{r ? `${formatNumber(r.mukhi)} ${L('ମୁଖୀ', 'मुखी', 'Mukhi')}` : '—'}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <div className="book-note">
        {SUPPORT_RULE[language]}
        <br />
        <b>{isOdishaSeva ? L('ଶ୍ରୀଜଗନ୍ନାଥ ଉପାସନା:', 'श्रीजगन्नाथ उपासना:', 'Worship of Jagannath:') : L('ଇଷ୍ଟଦେବ ଉପାସନା:', 'इष्ट देव उपासना:', 'Worship of the Ishta Devata:')}</b>{' '}
        {chartData.remedies.jagannathRemedy.stotraLocalized?.[language] ?? chartData.remedies.jagannathRemedy.stotra}
      </div>
    </>
  );

  const ch5VimsopakaBlock = (
    <>
      <div className="book-subhead">{L('ବିଂଶୋପକ ବଳ ଓ ଇଷ୍ଟ-କଷ୍ଟ ଫଳ (୨୦ ବିନ୍ଦୁ)', 'विंशोपक बल एवं इष्ट-कष्ट फल (२० बिंदु)', 'Vimsopaka Bala & Ishta/Kashta Phala (20-Pt)')}</div>
      <div className="grid grid-cols-2 gap-2.5" style={{ alignItems: 'start' }}>
        {[VIM_ORDER.slice(0, 4), VIM_ORDER.slice(4)].map((grp, grpIdx) => (
          <table key={grpIdx} className="book-table !my-0">
            <thead>
              <tr>
                <th>{L('ଗ୍ରହ', 'ग्रह', 'Graha')}</th>
                <th>{L('ଅଙ୍କ (୨୦ରୁ)', 'अंक (२० में)', 'Out of 20')}</th>
                <th>{L('ଶ୍ରେଣୀ', 'श्रेणी', 'Grade')}</th>
                <th>{L('ଇଷ୍ଟ / କଷ୍ଟ', 'इष्ट / कष्ट', 'Ishta / Kashta')}</th>
              </tr>
            </thead>
            <tbody>
              {grp.map(g => {
                const vb = chartData.vimsopakaBala.planets[g];
                return (
                  <tr key={g}>
                    <td className="font-bold"><GrahaWord planet={g}>{COMPACT_GRAHA[g][language]}</GrahaWord></td>
                    <td className="font-bold">{formatNumber(vb.vimsopakaScore)}</td>
                    <td>{vb.gradeName[language]}</td>
                    <td>{`${formatNumber(vb.ishtaPhala)} / ${formatNumber(vb.kashtaPhala)}`}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ))}
      </div>
    </>
  );

  const ch5BhinnaBlock = (
    <>
      <div className="book-subhead">{L('ଭିନ୍ନ ଅଷ୍ଟକବର୍ଗ ମ୍ୟାଟ୍ରିକ୍ସ (୭ ଗ୍ରହ × ୧୨ ଭାବ)', 'भिन्नाष्टकवर्ग तालिका (७ ग्रह × १२ भाव)', 'Bhinna Ashtakavarga Matrix (7 Grahas × 12 Houses)')}</div>
      <table className="book-table">
        <thead>
          <tr>
            <th style={{ width: '13%' }}>{L('ଗ୍ରହ', 'ग्रह', 'Graha')}</th>
            {chartData.houses.map(h => (
              <th key={h.houseNumber} style={{ textAlign: 'center', paddingLeft: '2px', paddingRight: '2px' }}>
                {formatNumber(h.houseNumber)}
              </th>
            ))}
            <th style={{ width: '8%', textAlign: 'center' }}>{L('ମୋଟ', 'कुल', 'Sum')}</th>
          </tr>
        </thead>
        <tbody>
          {VIM_ORDER.map(g => {
            const bav = chartData.ashtakavarga.bav[g];
            if (!bav) return null;
            return (
              <tr key={g}>
                <td className="font-bold"><GrahaWord planet={g}>{COMPACT_GRAHA[g][language]}</GrahaWord></td>
                {chartData.houses.map(h => {
                  const val = bav.bindus[h.signIndex] ?? 0;
                  return (
                    <td
                      key={h.houseNumber}
                      className={`text-center ${val >= 5 ? 'font-bold bg-emerald-50 text-emerald-900' : val <= 2 ? 'text-rose-800' : ''}`}
                      style={{ paddingLeft: '2px', paddingRight: '2px' }}
                    >
                      {formatNumber(val)}
                    </td>
                  );
                })}
                <td className="font-bold text-center">{formatNumber(bav.totalBindus)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </>
  );

  const graphProps = {
    chartData,
    language,
    formatNumber,
    graha: (p: PlanetName) => COMPACT_GRAHA[p][language],
    rashi: shortRashi,
  };
  const strengthGraphs = (
    <div className="grid grid-cols-2 gap-4">
      <ShadbalaBars {...graphProps} />
      <BinduColumns {...graphProps} />
    </div>
  );

  const ch5AshtakavargaBlock = (
    <>
      <div className="book-subhead">{L('ସର୍ବାଷ୍ଟକବର୍ଗ (୩୩୭ ବିନ୍ଦୁ — ଭାବ ଅନୁସାରେ)', 'सर्वाष्टकवर्ग (३३७ बिंदु — भाव क्रमानुसार)', 'Sarvashtakavarga (337 Bindus by House)')}</div>
      <table className="book-table">
        <thead>
          <tr>
            {chartData.houses.map(h => (
              <th key={h.houseNumber}>
                <div>{formatNumber(h.houseNumber)}</div>
                <div className="book-whole font-semibold opacity-80" style={{ fontSize: language === 'en' ? 6.6 : 7, letterSpacing: 0 }}>{shortRashi(h.sign)}</div>
              </th>
            ))}
            <th>{L('ମୋଟ', 'कुल', 'Total')}</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            {chartData.houses.map(h => {
              const b = chartData.ashtakavarga.sarvashtakavarga[h.signIndex] ?? 0;
              return (
                <td key={h.houseNumber} className={b >= 30 ? 'font-bold bg-amber-50 text-center' : 'text-center'}>
                  {formatNumber(b)}
                </td>
              );
            })}
            <td className="font-bold text-center">{formatNumber(chartData.ashtakavarga.totalBindus)}</td>
          </tr>
        </tbody>
      </table>
      <div className="book-note">
        {L('ଶୋଧନ ପରେ ୭ ଗ୍ରହର ଯୋଗ (ଭାବ ୧ରୁ ୧୨)।', 'शोधन के बाद ७ ग्रहों का योग (भाव १ से १२)।', 'Sum of the 7 grahas after the reductions (houses 1 to 12).')}{' '}
        {L('ତ୍ରିକୋଣ ଶୋଧନ:', 'त्रिकोण शोधन:', 'Trikona Shodhana:')} {chartData.houses.map(h => formatNumber(chartData.ashtakavarga.trikonaShodhana[h.signIndex] ?? 0)).join(', ')} •{' '}
        {L('ଏକାଧିପତ୍ୟ ଶୋଧନ:', 'एकाधिपत्य शोधन:', 'Ekadhipatya Shodhana:')} {chartData.houses.map(h => formatNumber(chartData.ashtakavarga.ekadhipatyaShodhana[h.signIndex] ?? 0)).join(', ')}
      </div>
    </>
  );

  const ch5StrengthBlock = (includeVimsopakaTable: boolean, includeSarvashtakavarga = true, includeBhinna = false) => (
    <>
      <ChapterHead graha="Mangala">
        {includeSarvashtakavarga
          ? L('ଅଧ୍ୟାୟ ୫ — ଷଡ଼ବଳ, ବିଂଶୋପକ ଓ ସର୍ବାଷ୍ଟକବର୍ଗ', 'अध्याय ५ — षड्बल, विंशोपक एवं सर्वाष्टकवर्ग', 'Chapter 5 — Shadbala, Vimsopaka & 337-Bindu Ashtakavarga')
          : L('ଅଧ୍ୟାୟ ୫ — ଷଡ଼ବଳ ଓ ବିଂଶୋପକ', 'अध्याय ५ — षड्बल और विंशोपक', 'Chapter 5 — Shadbala and Vimsopaka')}
      </ChapterHead>
      <div className="book-subhead">{L('ଷଡ଼ବଳ (୬-ସ୍ତରୀୟ ଗ୍ରହ ବଳ)', 'षड्बल (६-स्तरीय ग्रह बल)', 'Shadbala (6-Fold Strength)')}</div>
      <table className="book-table">
        <thead>
          <tr>
            <th style={{ width: '13%' }}>{L('ଗ୍ରହ', 'ग्रह', 'Graha')}</th>
            <th>{L('ସ୍ଥାନ', 'स्थान', 'Sthana')}</th>
            <th>{L('ଦିଗ୍', 'दिग्', 'Dig')}</th>
            <th>{L('କାଳ', 'काल', 'Kaala')}</th>
            <th>{L('ଚେଷ୍ଟା', 'चेष्टा', 'Chesta')}</th>
            <th>{L('ନୈସର୍ଗିକ', 'नैसर्गिक', 'Nature')}</th>
            <th>{L('ଦୃକ୍', 'दृक्', 'Drik')}</th>
            <th>{L('ମୋଟ ରୂପ', 'कुल रूप', 'Rupas')}</th>
            <th>%</th>
            <th>{L('କ୍ରମ', 'रैंक', 'Rank')}</th>
          </tr>
        </thead>
        <tbody>
          {VIM_ORDER.map(g => {
            const s = chartData.shadbala.planets[g];
            return (
              <tr key={g}>
                <td className="font-bold"><GrahaWord planet={g}>{COMPACT_GRAHA[g][language]}</GrahaWord></td>
                <td>{formatNumber(s.sthanaBala)}</td>
                <td>{formatNumber(s.digBala)}</td>
                <td>{formatNumber(s.kaalaBala)}</td>
                <td>{formatNumber(s.chestaBala)}</td>
                <td>{formatNumber(s.naisargikaBala)}</td>
                <td>{formatNumber(s.drikBala)}</td>
                <td className="font-bold">{formatNumber(s.totalRupas)}</td>
                <td>{formatNumber(s.strengthPercentage)}%</td>
                <td>{formatNumber(s.rank)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <div className="book-note">
        {L('ଆବଶ୍ୟକ ବଳର ସର୍ବାଧିକ %:', 'ज़रूरी बल का सबसे अधिक %:', 'Most of the strength it needs:')} <b>{tGraha(chartData.shadbala.strongestPlanet)}</b> •{' '}
        {L('ସବୁଠୁ କମ୍ %:', 'सबसे कम %:', 'least:')} <b>{tGraha(chartData.shadbala.weakestPlanet)}</b> •{' '}
        {L('ବିଂଶୋପକ ଶ୍ରେଷ୍ଠ:', 'विंशोपक श्रेष्ठ:', 'Highest Vimsopaka:')} <b>{tGraha(chartData.vimsopakaBala.highestVimsopakaPlanet)}</b>
      </div>

      {includeVimsopakaTable && ch5VimsopakaBlock}
      {includeSarvashtakavarga && ch5AshtakavargaBlock}
      {includeBhinna && ch5BhinnaBlock}
    </>
  );

  // ============ PAGE 1: ROYAL COVER (ZERO EMPTY GAPS + RASHI EMBLEM SEALS) ============
  sheetPages.push({
    id: 'cover',
    title: L('ମୂଳ ପୃଷ୍ଠା', 'मुख्य पृष्ठ', 'Cover'),
    body: (
      <div className="book-cover-inner">
        {/* Top Crest Header with Twin Exact Rashi SVG Seals */}
        <div>
          <div className="flex items-center justify-between gap-3 px-1">
            <div className="flex flex-col items-center shrink-0">
              <RashiEmblem sign={chartData.planets.Chandra.sign} size={isLandscape ? 42 : 52} variant="print" />
              <span className="text-[8px] font-extrabold text-amber-900 mt-0.5 leading-tight">
                {L('ଜନ୍ମ ରାଶି:', 'जन्म राशि:', 'Moon:')} {shortRashi(chartData.planets.Chandra.sign)}
              </span>
            </div>

            <div className="flex-1 min-w-0 text-center">
              <div className="mx-auto mb-1 inline-flex items-center justify-center rounded-full p-[2px] bg-gradient-to-br from-amber-500 via-yellow-300 to-amber-700 shadow-sm">
                <img
                  src={acharyaBrand?.logoDataUrl || brandLogoUrl}
                  alt="DivyaJyoti Vedic Panchang Official Logo"
                  crossOrigin="anonymous"
                  className={`${isLandscape ? 'w-10 h-10' : 'w-12 h-12'} object-cover rounded-full bg-[#140927]`}
                />
              </div>
              <div className="text-[10px] tracking-[0.18em] uppercase mt-0.5 font-extrabold text-amber-800">
                {acharyaBrand?.tagline || L('ଓଁ ଶ୍ରୀ ଗଣେଶାୟ ନମଃ', 'ॐ श्री गणेशाय नमः', 'Om Shri Ganeshaya Namah')}
              </div>
              <h1 className="book-title">{brandHeaderText}</h1>
              {acharyaBrand && (acharyaBrand.astrologerName || acharyaBrand.address || acharyaBrand.phone) && (
                <div className="text-[9px] font-bold text-stone-700 mt-0.5 flex items-center justify-center gap-2 flex-wrap">
                  <span>{[acharyaBrand.astrologerName, acharyaBrand.address, acharyaBrand.phone].filter(Boolean).join(' • ')}</span>
                </div>
              )}
            </div>

            <OfflineQrBadge
              value={acharyaQrTarget || PLAY_STORE_QR_URL}
              size={isLandscape ? 38 : 44}
              caption={acharyaQrTarget ? L('ସ୍କାନ୍', 'स्कैन', 'SCAN') : L('ଆପ୍ ପାଆନ୍ତୁ', 'ऐप पाएं', 'GET APP')}
            />

            <div className="flex flex-col items-center shrink-0">
              <RashiEmblem sign={chartData.ascendantSign} size={isLandscape ? 42 : 52} variant="print" />
              <span className="text-[8px] font-extrabold text-amber-900 mt-0.5 leading-tight">
                {L('ଲଗ୍ନ:', 'लग्न:', 'Lagna:')} {shortRashi(chartData.ascendantSign)}
              </span>
            </div>
          </div>
          <div className="book-rule" />
        </div>

        {/* Native Identity Hero Banner (with Optional Royal Portrait Photo!) */}
        <div className="rounded-lg border border-amber-500/70 bg-gradient-to-r from-amber-50 via-yellow-50/70 to-amber-50 px-4 py-2.5 shadow-sm flex items-center justify-center gap-3.5">
          {chartData.photoDataUrl && (
            <img
              data-testid="kundali-print-native-photo"
              src={chartData.photoDataUrl}
              alt={displayNativeName}
              className={`${isLandscape ? 'w-12 h-12' : 'w-14 h-14'} rounded-full object-cover border-2 border-amber-600 shadow-md shrink-0`}
            />
          )}
          <div className={chartData.photoDataUrl ? 'text-left min-w-0' : 'text-center'}>
            <div className="text-2xl sm:text-3xl font-extrabold text-stone-900 leading-tight">{displayNativeName}</div>
            <div className="text-[11.5px] font-bold text-amber-900 mt-1">
              {L('ଲଗ୍ନ:', 'लग्न:', 'Lagna:')} {tRashi(chartData.ascendantSign)} ({ascDMS}) •{' '}
              {L('ଚନ୍ଦ୍ର ରାଶି:', 'चन्द्र राशि:', 'Moon Rashi:')} {tRashi(chartData.planets.Chandra.sign)} •{' '}
              {tNakshatra(chartData.planets.Chandra.nakshatra)} ({L('ପାଦ', 'पाद', 'Pada')} {formatNumber(chartData.planets.Chandra.pada)})
            </div>
          </div>
        </div>

        {/* 4 High-Contrast Birth Telemetry Cards */}
        <div className="book-cover-grid">
          <div className="px-2.5 py-1.5 rounded-md border border-amber-500/60 bg-amber-50/60">
            <div className="text-[8.5px] uppercase text-amber-900 font-extrabold leading-tight">{L('ଜନ୍ମ ତାରିଖ ଓ ସମୟ', 'जन्म तिथि व समय', 'Birth Date & Time')}</div>
            <div className="font-bold text-stone-900 text-[10px] mt-0.5 leading-snug">{birthDateShown}{birthTimeFormatted ? ` • ${birthTimeFormatted}` : ''}</div>
          </div>
          <div className="px-2.5 py-1.5 rounded-md border border-amber-500/60 bg-amber-50/60">
            <div className="text-[8.5px] uppercase text-amber-900 font-extrabold leading-tight">{L('ଜନ୍ମ ସ୍ଥାନ', 'जन्म स्थान', 'Birth Place')}</div>
            <div className="font-bold text-stone-900 text-[10.5px] mt-0.5 leading-snug">{chartData.birthPlace}</div>
          </div>
          <div className="px-2.5 py-1.5 rounded-md border border-amber-500/60 bg-amber-50/60">
            <div className="text-[8.5px] uppercase text-amber-900 font-extrabold leading-tight">{L('ଅକ୍ଷାଂଶ', 'अक्षांश', 'Latitude')}</div>
            <div className="font-bold text-stone-900 text-[10.5px] mt-0.5 leading-snug">{latStr}</div>
          </div>
          <div className="px-2.5 py-1.5 rounded-md border border-amber-500/60 bg-amber-50/60">
            <div className="text-[8.5px] uppercase text-amber-900 font-extrabold leading-tight">{L('ଦ୍ରାଘିମା', 'देशांतर', 'Longitude')}</div>
            <div className="font-bold text-stone-900 text-[10.5px] mt-0.5 leading-snug">{lonStr}</div>
          </div>
        </div>

        {/* Core Lagna Chart + Panchanga Summary */}
        <div className="grid grid-cols-2 gap-3 text-left items-stretch">
          {renderPrintChakra(L('ଲଗ୍ନ କୁଣ୍ଡଳୀ (D1)', 'लग्न कुण्डली (D1)', 'Lagna Kundali (D1)'), chartData.houses, chartData.ascendantSign, true)}
          <div className="flex flex-col">
            <div className="text-[10.5px] font-extrabold text-amber-900 border-b border-amber-400 pb-0.5 mb-1">
              {L('ଜନ୍ମ ପଞ୍ଚାଙ୍ଗ ସାରାଂଶ', 'जन्म पंचांग सारांश', 'Janma Panchanga Glance')}
            </div>
            <table className="book-table book-table-fill !my-0" data-testid="kundali-glance-table">
              <tbody>
                <tr><td className="k" style={{ width: '38%' }}>{L('ତିଥି', 'तिथि', 'Tithi')}</td><td>{chartData.janmaPanchanga.tithi.value[language]}</td></tr>
                <tr><td className="k">{L('ବାର', 'वार', 'Vara')}</td><td>{chartData.janmaPanchanga.vara.value[language]}</td></tr>
                <tr><td className="k">{L('ନକ୍ଷତ୍ର', 'नक्षत्र', 'Nakshatra')}</td><td>{chartData.janmaPanchanga.nakshatra.value[language]}</td></tr>
                <tr><td className="k">{L('ଯୋଗ', 'योग', 'Yoga')}</td><td>{chartData.janmaPanchanga.yoga.value[language]}</td></tr>
                <tr><td className="k">{L('କରଣ', 'करण', 'Karana')}</td><td>{chartData.janmaPanchanga.karana.value[language]}</td></tr>
                <tr><td className="k">{L('ଲିଙ୍ଗ', 'लिंग', 'Gender')}</td><td>{genderLabel}</td></tr>
                <tr><td className="k">{L('ବର୍ତ୍ତମାନ ଦଶା', 'वर्तमान दशा', 'Active Dasha')}</td><td>{tGraha(maha)} / {tGraha(chartData.currentDasha.antardasha)}</td></tr>
                <tr><td className="k">{L('ଅୟନାଂଶ', 'अयनांश', 'Ayanamsa')}</td><td>{formatNumber(chartData.ayanamsa)}° ({L('ଲାହିରି', 'लाहिरी', 'Lahiri')})</td></tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* The sky at birth in colour: free space on the portrait cover */}
        {!isLandscape && <ZodiacWheel {...graphProps} />}

        {/* Lower Constitution & Avakahada Matrix (Eliminates Lower Blank Void cleanly!) */}
        {!isLandscape ? (
          <div className="text-left space-y-1.5">
            <div className="text-[10.5px] font-extrabold text-amber-900 border-b border-amber-400 pb-0.5 flex items-center justify-between">
              <span>{L('ଅବକହଡ଼ା ଚକ୍ର', 'अवकहड़ा चक्र', 'Avakahada table')}</span>
              {mode !== 'maha' && (
                <span className="text-[9px] font-bold text-stone-600">
                  {chartData.nakshatraSacred.deity.name[language]} • {formatNumber(chartData.janmaPanchanga.elementalBalance.dominantElement[language])}
                </span>
              )}
            </div>
            <table className="book-table !my-0">
              <tbody>
                <tr>
                  <td className="k" style={{ width: '16%' }}>{L('ବର୍ଣ୍ଣ / ବଶ୍ୟ', 'वर्ण / वश्य', 'Varna / Vashya')}</td>
                  <td style={{ width: '34%' }}>{chartData.avakhada.varna[language]} • {chartData.avakhada.vashya[language]}</td>
                  <td className="k" style={{ width: '16%' }}>{L('ଗଣ / ନାଡ଼ୀ', 'गण / नाड़ी', 'Gana / Nadi')}</td>
                  <td>{chartData.avakhada.gana[language]} • {chartData.avakhada.nadi[language]}</td>
                </tr>
                <tr>
                  <td className="k">{L('ଯୋନି / ତତ୍ତ୍ୱ', 'योनि / तत्त्व', 'Yoni / Tatwa')}</td>
                  <td>{chartData.avakhada.yoni[language]} • {chartData.avakhada.tatwa[language]}</td>
                  <td className="k">{L('ନାମ ଅକ୍ଷର', 'नाम अक्षर', 'Name Letters')}</td>
                  <td>{(chartData.avakhada.namaAksharasLocalized?.[language] ?? chartData.avakhada.namaAksharas).join(', ')} ({L('ପାଦ', 'पाद', 'Pada')} {formatNumber(chartData.avakhada.pada)})</td>
                </tr>
                {mode !== 'maha' && <tr>
                  <td className="k">{L('ନକ୍ଷତ୍ର ଦେବତା', 'नक्षत्र देवता', 'Star deity')}</td>
                  <td>{chartData.nakshatraSacred.deity.name[language]}</td>
                  <td className="k">{L('ଦେବତାଙ୍କ ମନ୍ତ୍ର', 'देवता का मंत्र', 'Its mantra')}</td>
                  <td className="font-semibold">{chartData.nakshatraSacred.deity.mantraLocalized?.[language] ?? chartData.nakshatraSacred.deity.mantra}</td>
                </tr>}
              </tbody>
            </table>
          </div>
        ) : (
          <table className="book-table !my-0 text-left">
            <tbody>
              <tr>
                <td className="k" style={{ width: '12%' }}>{L('ବର୍ଣ୍ଣ / ଗଣ', 'वर्ण / गण', 'Varna / Gana')}</td>
                <td style={{ width: '38%' }}>
                  {chartData.avakhada.varna[language]} • {chartData.avakhada.vashya[language]} • {chartData.avakhada.gana[language]} • {chartData.avakhada.nadi[language]}
                </td>
                <td className="k" style={{ width: '13%' }}>{L('ଯୋନି / ଅକ୍ଷର', 'योनि / अक्षर', 'Yoni / Letters')}</td>
                <td style={{ width: '37%' }}>
                  {chartData.avakhada.yoni[language]} • {chartData.avakhada.tatwa[language]} • {(chartData.avakhada.namaAksharasLocalized?.[language] ?? chartData.avakhada.namaAksharas).join(', ')} ({formatNumber(chartData.avakhada.pada)})
                </td>
              </tr>
              {mode !== 'maha' && <tr>
                <td className="k">{L('ଦେବତା / ତତ୍ତ୍ୱ', 'देवता / तत्त्व', 'Deity / Elem')}</td>
                <td>
                  {chartData.nakshatraSacred.deity.name[language]} • {formatNumber(chartData.janmaPanchanga.elementalBalance.dominantElement[language])}
                </td>
                <td className="k">{L('ମନ୍ତ୍ର', 'मंत्र', 'Mantra')}</td>
                <td>
                  {chartData.nakshatraSacred.deity.mantraLocalized?.[language] ?? chartData.nakshatraSacred.deity.mantra}
                </td>
              </tr>}
            </tbody>
          </table>
        )}

        {/* Regal Bottom Colophon Seal */}
        <div>
          <div className="book-rule" />
          <div className="text-[10px] text-stone-700 leading-snug pt-0.5">
            <b>{editionLabel}</b> •{' '}
            {L('ଚିତ୍ରପକ୍ଷ (ଲାହିରି) ଅୟନାଂଶ • ପ୍ରସ୍ତୁତ ତାରିଖ', 'चित्रपक्ष (लाहिरी) अयनांश • तैयार होने की तारीख', 'Chitra-paksha (Lahiri) ayanamsha • Made on')}: {genDate}
          </div>
        </div>
      </div>
    ),
  });

  // ============ SHORT EDITION (5 RICH FULL-FRAME PAGES) ============
  if (mode === 'short') {
    sheetPages.push({
      id: 'ch1',
      title: L('ଅଧ୍ୟାୟ ୧ — ଜନ୍ମ', 'अध्याय १ — जन्म', 'Ch. 1 — Birth'),
      body: (
        <div>
          {ch1CoreBlock}
          {!isLandscape ? (
            <>
              <div className="book-subhead">{L('ପବିତ୍ର ନକ୍ଷତ୍ର ଦେବତା, ବୃକ୍ଷ ଓ ରତ୍ନ ପରାମର୍ଶ', 'पवित्र नक्षत्र देवता, वृक्ष एवं रत्न परामर्श', 'Sacred Nakshatra & Gemstone Recommendations')}</div>
              <table className="book-table">
                <tbody>
                  <tr>
                    <td className="k" style={{ width: '20%' }}>{L('ନକ୍ଷତ୍ର ଦେବତା', 'नक्षत्र देवता', 'Deity')}</td>
                    <td style={{ width: '30%' }}>{chartData.nakshatraSacred.deity.name[language]} ({chartData.nakshatraSacred.deity.mantraLocalized?.[language] ?? chartData.nakshatraSacred.deity.mantra})</td>
                    <td className="k" style={{ width: '20%' }}>{L('ପବିତ୍ର ବୃକ୍ଷ', 'पवित्र वृक्ष', 'Sacred Tree')}</td>
                    <td>{chartData.nakshatraSacred.sacredTree.localizedName?.[language] ?? (language === 'or' ? chartData.nakshatraSacred.sacredTree.odiaName : chartData.nakshatraSacred.sacredTree.englishName)} ({chartData.nakshatraSacred.sacredTree.botanicalName})</td>
                  </tr>
                  <tr>
                    <td className="k">{L('ପ୍ରତୀକ ଓ ପ୍ରାଣୀ', 'प्रतीक व प्राणी', 'Symbol & Fauna')}</td>
                    <td>{chartData.nakshatraSacred.symbol[language]} • {chartData.nakshatraSacred.animal[language]}</td>
                    <td className="k">{L('ତତ୍ତ୍ୱ ସନ୍ତୁଳନ', 'तत्त्व संतुलन', 'Element Balance')}</td>
                    <td>{formatNumber(chartData.janmaPanchanga.elementalBalance.dominantElement[language])}</td>
                  </tr>
                </tbody>
              </table>
              <table className="book-table">
                <thead>
                  <tr>
                    <th style={{ width: '16%' }}>{L('ରତ୍ନ ପ୍ରକାର', 'रत्न प्रकार', 'Category')}</th>
                    <th style={{ width: '20%' }}>{L('ରତ୍ନ', 'रत्न', 'Gemstone')}</th>
                    <th style={{ width: '14%' }}>{L('ଗ୍ରହ', 'ग्रह', 'Graha')}</th>
                    <th style={{ width: '14%' }}>{L('ଧାତୁ', 'धातु', 'Metal')}</th>
                    <th style={{ width: '16%' }}>{L('ଆଙ୍ଗୁଠି', 'उंगली', 'Finger')}</th>
                    <th>{L('ଧାରଣ ବାର', 'धारण दिन', 'Day')}</th>
                  </tr>
                </thead>
                <tbody>
                  {chartData.remedies.gemstones.slice(0, 3).map((gm, i) => (
                    <tr key={i}>
                      <td>{gm.typeName[language]}</td>
                      <td className="font-bold">
                        {gm.gemstone[language]}
                      </td>
                      <td>{tGraha(gm.rulingPlanet)}</td>
                      <td>{gm.metal[language]}</td>
                      <td>{gm.finger[language]}</td>
                      <td>{gm.dayToWear[language]}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {gemNotes}
              <TattvaBars {...graphProps} />
              <DashaRibbon {...graphProps} />
            </>
          ) : (
            <div className="grid grid-cols-2 gap-3 mt-1.5">
              <div>
                <div className="book-subhead">{L('ପବିତ୍ର ନକ୍ଷତ୍ର ଦେବତା ଓ ବୃକ୍ଷ', 'पवित्र नक्षत्र देवता व वृक्ष', 'Sacred Nakshatra & Element')}</div>
                <table className="book-table !my-0">
                  <tbody>
                    <tr>
                      <td className="k" style={{ width: '32%' }}>{L('ନକ୍ଷତ୍ର ଦେବତା', 'नक्षत्र देवता', 'Deity')}</td>
                      <td>{chartData.nakshatraSacred.deity.name[language]} ({chartData.nakshatraSacred.deity.mantraLocalized?.[language] ?? chartData.nakshatraSacred.deity.mantra})</td>
                    </tr>
                    <tr>
                      <td className="k">{L('ପବିତ୍ର ବୃକ୍ଷ', 'पवित्र वृक्ष', 'Sacred Tree')}</td>
                      <td>{chartData.nakshatraSacred.sacredTree.localizedName?.[language] ?? (language === 'or' ? chartData.nakshatraSacred.sacredTree.odiaName : chartData.nakshatraSacred.sacredTree.englishName)} ({chartData.nakshatraSacred.sacredTree.botanicalName})</td>
                    </tr>
                    <tr>
                      <td className="k">{L('ପ୍ରତୀକ / ତତ୍ତ୍ୱ', 'प्रतीक / तत्त्व', 'Symbol / Elem')}</td>
                      <td>{chartData.nakshatraSacred.symbol[language]} • {chartData.nakshatraSacred.animal[language]} • {formatNumber(chartData.janmaPanchanga.elementalBalance.dominantElement[language])}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <div>
                <div className="book-subhead">{L('ରତ୍ନ ପରାମର୍ଶ', 'रत्न परामर्श', 'Gemstone Advice')}</div>
                <table className="book-table !my-0">
                  <thead>
                    <tr>
                      <th>{L('ପ୍ରକାର', 'प्रकार', 'Type')}</th>
                      <th>{L('ରତ୍ନ', 'रत्न', 'Gem')}</th>
                      <th>{L('ଗ୍ରହ / ଧାତୁ', 'ग्रह / धातु', 'Graha / Metal')}</th>
                      <th>{L('ଆଙ୍ଗୁଠି / ବାର', 'उंगली / दिन', 'Finger / Day')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {chartData.remedies.gemstones.slice(0, 3).map((gm, i) => (
                      <tr key={i}>
                        <td>{gm.typeName[language]}</td>
                        <td className="font-bold">
                        {gm.gemstone[language]}
                      </td>
                        <td>{tGraha(gm.rulingPlanet)} • {gm.metal[language]}</td>
                        <td>{gm.finger[language]} ({gm.dayToWear[language]})</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {gemNotes}
              </div>
            </div>
          )}
        </div>
      ),
    });

    sheetPages.push({
      id: 'ch2',
      title: L('ଅଧ୍ୟାୟ ୨ — କୁଣ୍ଡଳୀ ଓ ଗ୍ରହ', 'अध्याय २ — कुण्डली व ग्रह', 'Ch. 2 — Charts & DMS'),
      body: (
        <div>
          {ch2ChartsPlanetsBlock}
          <div className="grid grid-cols-2 gap-2.5 mt-1.5">
            <div>
              <div className="book-subhead">{L('ଜୈମିନୀ ଚରକାରକ', 'जैमिनी चरकारक', 'Jaimini Chara Karakas')}</div>
              <table className="book-table !my-0">
                <thead>
                  <tr>
                    <th style={{ width: '18%' }}>{L('କାରକ', 'कारक', 'Krk')}</th>
                    <th>{L('ଗ୍ରହ', 'ग्रह', 'Graha')}</th>
                    <th>{L('ରାଶି', 'राशि', 'Rashi')}</th>
                    <th style={{ width: '18%' }}>{L('ଅଂଶ', 'अंश', 'Deg')}</th>
                  </tr>
                </thead>
                <tbody>
                  {chartData.jaimini.charaKarakas.slice(0, 7).map(k => (
                    <tr key={k.karaka}>
                      <td className="font-bold">{k.karaka}</td>
                      <td>{COMPACT_GRAHA[k.planet][language]}</td>
                      <td>{shortRashi(k.sign)}</td>
                      <td>{formatNumber(k.degreeInSign.toFixed(1))}°</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div>
              <div className="book-subhead">{L('ବିଶେଷ ଓ ଇନ୍ଦୁ ଲଗ୍ନ', 'विशेष व इंदु लग्न', 'Special & Indu Lagnas')}</div>
              <table className="book-table !my-0">
                <thead>
                  <tr>
                    <th>{L('ଲଗ୍ନ', 'लग्न', 'Lagna')}</th>
                    <th>{L('ରାଶି', 'राशि', 'Rashi')}</th>
                    <th style={{ width: '18%' }}>{L('ଭାବ', 'भाव', 'H')}</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    chartData.specialLagnas.sriLagna,
                    chartData.specialLagnas.horaLagna,
                    chartData.specialLagnas.ghatiLagna,
                    chartData.specialLagnas.pranapadaLagna,
                    chartData.specialLagnas.karakamshaLagna,
                  ].map((sl, i) => (
                    <tr key={i}>
                      <td className="font-bold">{sl.name[language]}</td>
                      <td>{shortRashi(sl.sign)}</td>
                      <td>{formatNumber(sl.house)}</td>
                    </tr>
                  ))}
                  <tr>
                    <td className="font-bold">{L('ଇନ୍ଦୁ ଲଗ୍ନ (ଧନ)', 'इंदु लग्न (धन)', 'Indu Lagna')}</td>
                    <td>{shortRashi(chartData.specialLagnas.induLagna.sign)}</td>
                    <td>{formatNumber(chartData.specialLagnas.induLagna.houseFromLagna)}</td>
                  </tr>
                  <tr>
                    <td className="font-bold">{L('ଆରୂଢ଼ / ଉପପଦ', 'आरूढ़ / उपपद', 'Arudha / UL')}</td>
                    <td>{shortRashi(chartData.jaimini.arudhaLagna.sign)} / {shortRashi(chartData.jaimini.upapadaLagna.sign)}</td>
                    <td>{formatNumber(chartData.jaimini.arudhaLagna.house)}/{formatNumber(chartData.jaimini.upapadaLagna.house)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ),
    });

    const splitYogasShort = isLandscape;
    if (!splitYogasShort) {
      sheetPages.push({
        id: 'ch3_4',
        title: L('ଅଧ୍ୟାୟ ୩–୪ — ଦଶା ଓ ଯୋଗ', 'अध्याय ३–४ — दशा एवं योग', 'Ch. 3–4 — Dasha & Yogas'),
        body: (
          <div className="space-y-2.5">
            {ch3DashaBlock('none')}
            <div>
              <ChapterHead graha="Shukra">
                {L('ଅଧ୍ୟାୟ ୪ — ରାଜଯୋଗ ଓ ଦୋଷ ପରୀକ୍ଷା', 'अध्याय ४ — राजयोग एवं दोष परीक्षा', 'Chapter 4 — Yogas, Manglik, Kala-Sarpa & Sade-Sati')}
              </ChapterHead>
              <table className="book-table">
                <thead>
                  <tr>
                    <th style={{ width: '6%' }}>#</th>
                    <th style={{ width: '25%' }}>{L('ଯୋଗ', 'योग', 'Yoga')}</th>
                    <th style={{ width: '15%' }}>{L('ପ୍ରକାର', 'प्रकार', 'Type')}</th>
                    <th style={{ width: '16%' }}>{L('ଗ୍ରହ', 'ग्रह', 'Grahas')}</th>
                    <th>{L('ଫଳ', 'फल', 'Effect')}</th>
                  </tr>
                </thead>
                <tbody>
                  {chartData.yogas.slice(0, 6).map((y, i) => (
                    <tr key={y.id + i}>
                      <td>{formatNumber(i + 1)}</td>
                      <td className="font-bold">{y.name[language]}</td>
                      <td>{mapTok(YOGA_TYPE_LABELS, y.type)}</td>
                      <td>{y.planetsInvolved.map(g => tGraha(g)).join(', ')}</td>
                      <td>{formatNumber(y.effect[language])}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {buildDoshaBlock()}
              <div className="book-subhead">{L('ବର୍ତ୍ତମାନ ଗୋଚର ସ୍ଥିତି', 'अभी की गोचर स्थिति', 'Transits now')} ({transitDay})</div>
              {transitTable(['Guru', 'Shani', 'Rahu', 'Ketu'])}
            </div>
          </div>
        ),
      });
    } else {
      sheetPages.push({
        id: 'ch3',
        title: L('ଅଧ୍ୟାୟ ୩ — ଦଶା', 'अध्याय ३ — दशा', 'Ch. 3 — Dasha'),
        body: <div>{ch3DashaBlock('antar')}</div>,
      });
      sheetPages.push({
        id: 'ch4',
        title: L('ଅଧ୍ୟାୟ ୪ — ଯୋଗ ଓ ଦୋଷ', 'अध्याय ४ — योग व दोष', 'Ch. 4 — Yogas & Doshas'),
        body: (
          <div>
            <ChapterHead graha="Shukra">
              {L('ଅଧ୍ୟାୟ ୪ — ରାଜଯୋଗ ଓ ଦୋଷ ପରୀକ୍ଷା', 'अध्याय ४ — राजयोग एवं दोष परीक्षा', 'Chapter 4 — Yogas & Doshas')}
            </ChapterHead>
            <div className={isLandscape ? 'grid grid-cols-[1fr_1.25fr] gap-3' : ''}>
              <div>
                <table className="book-table">
                  <thead>
                    <tr>
                      <th style={{ width: '6%' }}>#</th>
                      <th style={{ width: '22%' }}>{L('ଯୋଗ', 'योग', 'Yoga')}</th>
                      <th style={{ width: '19%' }}>{L('ପ୍ରକାର', 'प्रकार', 'Type')}</th>
                      <th style={{ width: '19%' }}>{L('ଗ୍ରହ', 'ग्रह', 'Grahas')}</th>
                      <th>{L('ଫଳ', 'फल', 'Effect')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {chartData.yogas.map((y, i) => (
                      <tr key={y.id + i}>
                        <td>{formatNumber(i + 1)}</td>
                        <td className="font-bold">{y.name[language]}</td>
                        <td>{mapTok(YOGA_TYPE_LABELS, y.type)}</td>
                        <td>{y.planetsInvolved.map(g => tGraha(g)).join(', ')}</td>
                        <td>{formatNumber(y.effect[language])}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div>
                {buildDoshaBlock()}
                <div className="book-subhead">{L('ବର୍ତ୍ତମାନ ଗୋଚର ସ୍ଥିତି', 'अभी की गोचर स्थिति', 'Transits now')} ({transitDay})</div>
                {transitTable(['Guru', 'Shani', 'Rahu', 'Ketu'])}
              </div>
            </div>
          </div>
        ),
      });
    }

    sheetPages.push({
      id: 'ch5_6',
      title: L('ଅଧ୍ୟାୟ ୫–୬ — ବଳ ଓ ଜୀବନର କ୍ଷେତ୍ର', 'अध्याय ५–६ — बल व जीवन के क्षेत्र', 'Ch. 5–6 — Strength & areas of life'),
      body: (
        <div className="space-y-2.5">
          {ch5StrengthBlock(false)}
          {!isLandscape && strengthGraphs}
          <div>
            <ChapterHead graha="Guru">
              {L('ଅଧ୍ୟାୟ ୬ — ଜୀବନର ୬ କ୍ଷେତ୍ର', 'अध्याय ६ — जीवन के ६ क्षेत्र', 'Chapter 6 — Six areas of life')}
            </ChapterHead>
            <div className={isLandscape ? 'grid grid-cols-2 gap-3' : ''}>
              <table className="book-table">
                <tbody>
                  <tr><td className="k" style={{ width: '24%' }}>{L('ବ୍ୟକ୍ତିତ୍ୱ ଓ ସ୍ୱଭାବ', 'व्यक्तित्व एवं स्वभाव', 'Personality')}</td><td>{formatNumber(chartData.predictions.personality[language])}</td></tr>
                  <tr><td className="k">{L('କ୍ୟାରିଅର ଓ ବୃତ୍ତି', 'करियर एवं वृत्ति', 'Career')}</td><td>{formatNumber(chartData.predictions.career[language])}</td></tr>
                  <tr><td className="k">{L('ଧନ ଓ ସମ୍ପଦ', 'धन एवं संपदा', 'Wealth')}</td><td>{formatNumber(chartData.predictions.wealth[language])}</td></tr>
                  <tr><td className="k">{L('ସମ୍ପର୍କ ଓ ପରିବାର', 'संबंध एवं परिवार', 'Relationships')}</td><td>{formatNumber(chartData.predictions.relationships[language])}</td></tr>
                  <tr><td className="k">{L('ଶରୀର ଓ ଓଜ', 'शरीर एवं ओज', 'Body & vitality')}</td><td>{formatNumber(chartData.predictions.health[language])}</td></tr>
                  <tr><td className="k">{L('ଧର୍ମ ଓ ମୋକ୍ଷ', 'धर्म एवं मोक्ष', 'Dharma & Moksha')}</td><td>{formatNumber(chartData.predictions.spirituality[language])}</td></tr>
                </tbody>
              </table>
              <div>
                <div className="book-subhead">{L('ପରମ୍ପରାର ଦାନ, ରୁଦ୍ରାକ୍ଷ ଓ ପୂଜା', 'परंपरा का दान, रुद्राक्ष और पूजा', 'Daana, Rudraksha and worship by tradition')}</div>
                {supportTable}
              </div>
            </div>
          </div>
        </div>
      ),
    });
  }

  // ============ GREAT BOOK: every reading with its source (KundaliMahaPages.tsx) ============
  if (mode === 'maha') {
    const maha12 = buildMahaPages({
      chartData, language, landscape: isLandscape, num: formatNumber, graha: tGraha, shortGraha: (g) => COMPACT_GRAHA[g][language], rashi: shortRashi, star: tNakshatra,
      chart: (title, houses, asc) => renderPrintChakra(title, houses, asc, false, true), now: Date.now(),
    });
    sheetPages.push({
      id: 'maha_toc',
      title: L('ସୂଚୀ', 'सूची', 'Contents'),
      body: (
        <div className={isLandscape ? 'grid grid-cols-2 gap-4 items-start' : 'space-y-4'}>
          <div className="book-toc-box">
            <div className="book-toc-title">{L('ସୂଚୀପତ୍ର — ୧୨ ଅଧ୍ୟାୟ', 'सूचीपत्र — १२ अध्याय', 'Contents — 12 chapters')}</div>
            <MahaContents language={language} pages={tocPageNumbers} num={formatNumber} />
          </div>
          {maha12.howToRead}
        </div>
      ),
    });
    sheetPages.push({ id: 'maha_ch1', title: L('ଅଧ୍ୟାୟ ୧', 'अध्याय १', 'Ch. 1'), body: <div>{ch1CoreBlock}{maha12.methodTable}</div> });
    sheetPages.push({ id: 'ch2', title: L('ଅଧ୍ୟାୟ ୨', 'अध्याय २', 'Ch. 2'), body: <div>{ch2ChartsPlanetsBlock}</div> });
    sheetPages.push({ id: 'ch3', title: L('ଅଧ୍ୟାୟ ୩', 'अध्याय ३', 'Ch. 3'), body: <div>{ch3DashaBlock('antar', true)}{!isLandscape && <DashaRibbon {...graphProps} />}</div> });
    sheetPages.push(...maha12.readings);
    sheetPages.push({ id: 'ch5', title: L('ଅଧ୍ୟାୟ ୫', 'अध्याय ५', 'Ch. 5'), body: <div>{ch5StrengthBlock(true, false, false)}{!isLandscape && <ShadbalaBars {...graphProps} />}</div> });
    sheetPages.push({
      id: 'ch5_bav',
      title: L('ଅଷ୍ଟକବର୍ଗ', 'अष्टकवर्ग', 'Ashtakavarga'),
      body: (
        <div>
          <ChapterHead graha="Guru">{L('ଅଧ୍ୟାୟ ୫ — ଅଷ୍ଟକବର୍ଗ', 'अध्याय ५ — अष्टकवर्ग', 'Chapter 5 — Ashtakavarga')}</ChapterHead>
          {ch5AshtakavargaBlock}
          {ch5BhinnaBlock}
          {!isLandscape && <BinduColumns {...graphProps} />}
          {!isLandscape && <BhavaLordColumns {...graphProps} />}
        </div>
      ),
    });
    sheetPages.push(...maha12.rest);
  }

  // ============ FULL LIFE EDITION ============
  if (mode === 'full') {
    if (isLandscape) {
      sheetPages.push({
        id: 'toc_ch1',
        title: L('ସୂଚୀ ଓ ଅଧ୍ୟାୟ ୧', 'सूची एवं अध्याय १', 'TOC & Ch. 1'),
        body: (
          <div className="grid grid-cols-[1.05fr_1fr] gap-3 items-start">
            <div>
              <div className="book-toc-box mb-2" data-testid="kundali-toc-pages">
                <div className="book-toc-title">{L('ସୂଚୀପତ୍ର — ୧୮ ଅଧ୍ୟାୟ', 'सूचीपत्र — १८ अध्याय', 'Contents — 18 Chapters')}</div>
                <TocWithPages items={tocItems} pages={tocPageNumbers} formatNumber={formatNumber} />
              </div>
              <ChapterHead graha="Chandra">{L('ଅଧ୍ୟାୟ ୧ — ଜନ୍ମ ବିବରଣୀ', 'अध्याय १ — जन्म विवरण', 'Chapter 1 — Birth Profile')}</ChapterHead>
              <table className="book-table !my-0">
                <tbody>
                  <tr><td className="k" style={{ width: '28%' }}>{L('ନାମ / ଲିଙ୍ଗ', 'नाम / लिंग', 'Name / Gender')}</td><td>{displayNativeName} • {genderLabel}</td></tr>
                  <tr><td className="k">{L('ଜନ୍ମ ତାରିଖ ଓ ସମୟ', 'जन्म तिथि व समय', 'Date & Time')}</td><td>{birthDateShown}{birthTimeFormatted ? ` • ${birthTimeFormatted}` : ''}</td></tr>
                  <tr><td className="k">{L('ଜନ୍ମ ସ୍ଥାନ', 'जन्म स्थान', 'Birth Place')}</td><td>{chartData.birthPlace}</td></tr>
                  <tr><td className="k">{L('ଅକ୍ଷାଂଶ / ଦ୍ରାଘିମା', 'अक्षांश / देशांतर', 'Lat / Lon')}</td><td>{formatLatLonHemisphere(chartData.latitude, chartData.longitude, 4, formatNumber)}</td></tr>
                  <tr><td className="k">{L('ଲଗ୍ନ / ଅୟନାଂଶ', 'लग्न / अयनांश', 'Lagna / Ayan')}</td><td>{tRashi(chartData.ascendantSign)} ({ascDMS}) • {formatNumber(chartData.ayanamsa)}°</td></tr>
                  <tr><td className="k">{L('ଚନ୍ଦ୍ର ରାଶି / ନକ୍ଷତ୍ର', 'चन्द्र राशि / नक्षत्र', 'Moon & Star')}</td><td>{tRashi(chartData.planets.Chandra.sign)} • {tNakshatra(chartData.planets.Chandra.nakshatra)}-{formatNumber(chartData.planets.Chandra.pada)}</td></tr>
                </tbody>
              </table>
            </div>
            <div>
              <div className="book-subhead !mt-0">{L('ଜନ୍ମ ପଞ୍ଚାଙ୍ଗ — ୫ ପବିତ୍ର ଅଙ୍ଗ', 'जन्म पंचांग — ५ पवित्र अंग', 'Janma Panchanga — 5 Sacred Pillars')}</div>
              <table className="book-table !my-0">
                <tbody>
                  {[
                    chartData.janmaPanchanga.tithi,
                    chartData.janmaPanchanga.vara,
                    chartData.janmaPanchanga.nakshatra,
                    chartData.janmaPanchanga.yoga,
                    chartData.janmaPanchanga.karana,
                  ].map((pl, i) => (
                    <tr key={i}>
                      <td className="k" style={{ width: '22%' }}>{pl.name[language]}</td>
                      <td style={{ width: '40%' }}>{pl.value[language]}</td>
                      <td className="k" style={{ width: '14%' }}>{L('ସ୍ୱାମୀ', 'स्वामी', 'Lord')}</td>
                      <td>
                        {typeof pl.rulingLord === 'string'
                          ? (PLANET_ORDER as string[]).includes(pl.rulingLord)
                            ? tGraha(pl.rulingLord as PlanetName)
                            : pl.rulingLord
                          : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <TattvaBars {...graphProps} />
            </div>
          </div>
        ),
      });
    } else {
      sheetPages.push({
        id: 'toc_ch1',
        title: L('ସୂଚୀ ଓ ଅଧ୍ୟାୟ ୧', 'सूची एवं अध्याय १', 'TOC & Ch. 1'),
        body: (
          <div className="space-y-3">
            <div className="book-toc-box" data-testid="kundali-toc-pages">
              <div className="book-toc-title">{L('ସୂଚୀପତ୍ର — ୧୮ ଅଧ୍ୟାୟ', 'सूचीपत्र — १८ अध्याय', 'Contents — 18 Chapters')}</div>
              <TocWithPages items={tocItems} pages={tocPageNumbers} formatNumber={formatNumber} />
            </div>
            {ch1CoreBlock}
          </div>
        ),
      });
    }

    sheetPages.push({ id: 'ch2', title: L('ଅଧ୍ୟାୟ ୨', 'अध्याय २', 'Ch. 2'), body: <div>{ch2ChartsPlanetsBlock}{!isLandscape && <TattvaBars {...graphProps} />}</div> });
    sheetPages.push({ id: 'ch3', title: L('ଅଧ୍ୟାୟ ୩', 'अध्याय ३', 'Ch. 3'), body: <div>{ch3DashaBlock('prat')}{!isLandscape && <DashaRibbon {...graphProps} />}</div> });

    if (lifetimeRoadmap.length > 0) {
      const roadmapSlices =
        isLandscape && lifetimeRoadmap.length > 5
          ? [lifetimeRoadmap.slice(0, 5), lifetimeRoadmap.slice(5)]
          : [lifetimeRoadmap];
      roadmapSlices.forEach((sliceRows, rIdx) => {
        const partTag = roadmapSlices.length > 1 ? ` (${formatNumber(rIdx + 1)}/${formatNumber(roadmapSlices.length)})` : '';
        sheetPages.push({
          id: rIdx === 0 ? 'ch3_lifetime' : `ch3_lifetime_${rIdx + 1}`,
          title: L('୧୨୦ ବର୍ଷର ଦଶା', '१२० वर्ष की दशा', 'Ch. 3B — The 120 years') + partTag,
          body: (
            <div data-testid="kundali-lifetime-dashas">
              <ChapterHead graha="Guru">
                {L(
                  'ଅଧ୍ୟାୟ ୩ (ଖ) — ୧୨୦-ବର୍ଷ ଜୀବନ ଦଶା: ପ୍ରତି ମହାଦଶା ଓ ତାହାର ଅନ୍ତର୍ଦ୍ଦଶା',
                  'अध्याय ३ (ख) — १२०-वर्ष जीवन दशा: हर महादशा और उसकी अंतर्दशाएँ',
                  'Chapter 3B — The 120-year dasha: every Mahadasha and its Antardashas'
                )}{partTag}
              </ChapterHead>
              <table className="book-table">
                <thead>
                  <tr>
                    <th style={{ width: '19%' }}>{L('ମହାଦଶା', 'महादशा', 'Mahadasha')}</th>
                    <th style={{ width: '41%' }}>{L('ଗ୍ରହର ସ୍ଥାନ ଓ ବିଷୟ', 'ग्रह का स्थान और विषय', 'Place and matters of the planet')}</th>
                    <th>{L('ଅନ୍ତର୍ଦ୍ଦଶା ଆରମ୍ଭ', 'अंतर्दशा कब शुरू', 'Antardashas begin')}</th>
                  </tr>
                </thead>
                <tbody>
                  {sliceRows.map((lp) => (
                    <tr key={lp.planet} className={lp.planet === maha ? 'row-active' : ''}>
                      <td className="font-bold">
                        <GrahaWord planet={lp.planet}>{tGraha(lp.planet)}</GrahaWord>
                        <div className="text-[8px]">{formatNumber(dateText(isoOf(lp.startMs).slice(0, 7), language))} – {formatNumber(dateText(isoOf(lp.endMs).slice(0, 7), language))}</div>
                        <div className="text-[8px] text-stone-600">
                          {formatNumber(ageSpanText(birthMs, lp.startMs, lp.endMs, language))}
                          {lp.ageEnd > 0 && <> ({formatNumber(spanText(lp.endMs - lp.startMs, language))})</>}
                        </div>
                      </td>
                      <td className="text-[8.6px]" style={{ fontWeight: 500 }}>
                        <div>
                          <b>{formatNumber(lp.place[language])}</b>
                          {lp.shadbalaPct !== null && <> • {L('ଷଡ଼ବଳ', 'षड्बल', 'Shadbala')} {formatNumber(lp.shadbalaPct)}%</>}
                        </div>
                        <div>{lp.matters[language]}</div>
                        <div>{L('ଏହି ଭାବର ବିଷୟ:', 'इस भाव के विषय:', 'The house stands for:')} {lp.houseMatters[language]}</div>
                      </td>
                      <td style={{ fontWeight: 500 }}>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '1px 6px', fontSize: 8, lineHeight: 1.4 }}>
                          {lp.antars.map((a) => (
                            <span key={a.planet} style={{ whiteSpace: 'nowrap', fontWeight: lp.planet === maha && a.planet === chartData.currentDasha.antardasha ? 800 : undefined }}>
                              <b>{COMPACT_GRAHA[a.planet][language]}</b> {formatNumber(isoOf(a.startMs).slice(5, 7))}/{formatNumber(isoOf(a.startMs).slice(0, 4))}
                            </span>
                          ))}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="book-note">
                {DASHA_JUDGED[language]} {L('ଅନ୍ତର୍ଦ୍ଦଶା ପାଖରେ ମାସ/ବର୍ଷ; ପରଟି ଆରମ୍ଭ ହେଲେ ଆଗରଟି ଶେଷ। ରାହୁ ଓ କେତୁଙ୍କ ଷଡ଼ବଳ ହୁଏ ନାହିଁ।', 'अंतर्दशा के पास महीना/वर्ष है; अगली शुरू होते ही पिछली पूरी होती है। राहु और केतु का षड्बल नहीं होता।', 'Month/year stands beside each Antardasha; one ends when the next begins. Rahu and Ketu have no Shadbala.')}
              </div>
            </div>
          ),
        });
      });
    }

    const firstYogas = chartData.yogas.slice(0, 7);
    const extraYogas = chartData.yogas.slice(7);
    const notFormed = yogasNotFormed(chartData.yogas, language);
    const notFormedBlock = notFormed.length > 0 && (
      <div data-testid="kundali-yogas-not-formed">
        <div className="book-subhead">{L('ଦେଖାଯାଇଛି, କିନ୍ତୁ ଏହି କୁଣ୍ଡଳୀରେ ନାହିଁ', 'जाँचे गए, पर इस कुंडली में नहीं हैं', 'Looked for, but not in this chart')}</div>
        <table className="book-table">
          <thead>
            <tr>
              <th style={{ width: '38%' }}>{L('ଯୋଗ', 'योग', 'Yoga')}</th>
              <th>{L('କେବେ ହୁଏ', 'कब बनता है', 'When it is formed')}</th>
            </tr>
          </thead>
          <tbody>
            {notFormed.map((y) => (
              <tr key={y.name}>
                <td className="font-bold">{y.name}</td>
                <td>{formatNumber(y.rule)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
    sheetPages.push({
      id: 'ch4',
      title: L('ଅଧ୍ୟାୟ ୪', 'अध्याय ४', 'Ch. 4'),
      body: (
        <div>
          <ChapterHead graha="Shukra">{L('ଅଧ୍ୟାୟ ୪ — ରାଜଯୋଗ ଓ ଦୋଷ ପରୀକ୍ଷା', 'अध्याय ४ — राजयोग एवं दोष परीक्षा', 'Chapter 4 — Yogas, Manglik, Kala-Sarpa & Sade-Sati')}</ChapterHead>
          <table className="book-table">
            <thead>
              <tr>
                <th style={{ width: '5%' }}>#</th>
                <th style={{ width: '20%' }}>{L('ଯୋଗ', 'योग', 'Yoga')}</th>
                <th style={{ width: '14%' }}>{L('ଗ୍ରହ', 'ग्रह', 'Grahas')}</th>
                <th style={{ width: '31%' }}>{L('କେମିତି ହେଲା', 'कैसे बना', 'How it is formed')}</th>
                <th>{L('ପରମ୍ପରା କ’ଣ କହେ', 'परंपरा क्या कहती है', 'What tradition says')}</th>
              </tr>
            </thead>
            <tbody>
              {firstYogas.map((y, i) => (
                <tr key={y.id + i}>
                  <td>{formatNumber(i + 1)}</td>
                  <td><b>{y.name[language]}</b><div style={{ fontSize: '0.88em', color: '#78716c' }}>{mapTok(YOGA_TYPE_LABELS, y.type)}</div></td>
                  <td>{y.planetsInvolved.map(g => tGraha(g)).join(', ')}</td>
                  <td>{formatNumber(y.description[language])}</td>
                  <td>{formatNumber(y.effect[language])}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {extraYogas.length === 0 && buildDoshaBlock()}
          {firstYogas.length < 7 && !isLandscape && notFormedBlock}
        </div>
      ),
    });

    if (extraYogas.length > 0) {
      sheetPages.push({
        id: 'ch4b',
        title: L('ଅଧ୍ୟାୟ ୪ (ଖ)', 'अध्याय ४ (ख)', 'Ch. 4B'),
        body: (
          <div>
            <ChapterHead graha="Shukra">{L('ଅଧ୍ୟାୟ ୪ (ଖ) — ଅବଶିଷ୍ଟ ଯୋଗ ଓ ଦୋଷ', 'अध्याय ४ (ख) — शेष योग एवं दोष', 'Chapter 4B — Remaining Yogas & Doshas')}</ChapterHead>
            <table className="book-table">
              <thead>
                <tr>
                  <th style={{ width: '5%' }}>#</th>
                  <th style={{ width: '20%' }}>{L('ଯୋଗ', 'योग', 'Yoga')}</th>
                  <th style={{ width: '14%' }}>{L('ଗ୍ରହ', 'ग्रह', 'Grahas')}</th>
                  <th style={{ width: '31%' }}>{L('କେମିତି ହେଲା', 'कैसे बना', 'How it is formed')}</th>
                  <th>{L('ପରମ୍ପରା କ’ଣ କହେ', 'परंपरा क्या कहती है', 'What tradition says')}</th>
                </tr>
              </thead>
              <tbody>
                {extraYogas.map((y, i) => (
                  <tr key={y.id + i}>
                    <td>{formatNumber(i + 8)}</td>
                    <td><b>{y.name[language]}</b><div style={{ fontSize: '0.88em', color: '#78716c' }}>{mapTok(YOGA_TYPE_LABELS, y.type)}</div></td>
                    <td>{y.planetsInvolved.map(g => tGraha(g)).join(', ')}</td>
                    <td>{formatNumber(y.description[language])}</td>
                    <td>{formatNumber(y.effect[language])}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {buildDoshaBlock()}
          </div>
        ),
      });
    }

    if (isLandscape) {
      sheetPages.push({
        id: 'ch5',
        title: L('ଅଧ୍ୟାୟ ୫ (କ) — ଷଡ଼ବଳ ଓ ବିଂଶୋପକ', 'अध्याय ५ (क) — षड्बल व विंशोपक', 'Ch. 5A — Shadbala & Vimsopaka'),
        body: <div>{ch5StrengthBlock(true, false, false)}</div>,
      });
      sheetPages.push({
        id: 'ch5_bav',
        title: L('ଅଧ୍ୟାୟ ୫ (ଖ) — ସର୍ବାଷ୍ଟକବର୍ଗ ଓ ଭିନ୍ନ ଅଷ୍ଟକବର୍ଗ', 'अध्याय ५ (ख) — सर्वाष्टकवर्ग व भिन्नाष्टकवर्ग', 'Ch. 5B — SAV & BAV Matrix'),
        body: (
          <div>
            <ChapterHead graha="Mangala">
              {L('ଅଧ୍ୟାୟ ୫ (ଖ) — ସର୍ବାଷ୍ଟକବର୍ଗ (୩୩୭) ଓ ଭିନ୍ନ ଅଷ୍ଟକବର୍ଗ ମ୍ୟାଟ୍ରିକ୍ସ', 'अध्याय ५ (ख) — सर्वाष्टकवर्ग (३३७) व भिन्नाष्टकवर्ग तालिका', 'Chapter 5B — Sarvashtakavarga & 7×12 Bhinna Ashtakavarga Matrix')}
            </ChapterHead>
            {ch5AshtakavargaBlock}
            {ch5BhinnaBlock}
          </div>
        ),
      });
    } else {
      sheetPages.push({
        id: 'ch5',
        title: L('ଅଧ୍ୟାୟ ୫', 'अध्याय ५', 'Ch. 5'),
        body: <div>{ch5StrengthBlock(true, true, true)}</div>,
      });
    }

    // How to read the four graphs, each with what it shows in this very chart.
    const seven = (['Surya', 'Chandra', 'Mangala', 'Budha', 'Guru', 'Shukra', 'Shani'] as PlanetName[]);
    const short = (g: PlanetName) => tGraha(g).split(' ')[0];
    const named = (list: PlanetName[]) => list.map(short).join(', ');
    const shadPct = (g: PlanetName) => Math.round(chartData.shadbala.planets[g].strengthPercentage);
    const byShad = [...seven].sort((a, b) => chartData.shadbala.planets[a].rank - chartData.shadbala.planets[b].rank);
    const weak = byShad.filter((g) => chartData.shadbala.planets[g].strengthPercentage < 100);
    const vim = (g: PlanetName) => chartData.vimsopakaBala.planets[g].vimsopakaScore;
    const byVim = [...seven].sort((a, b) => vim(b) - vim(a));
    const houseBindus = chartData.houses.map((h) => ({ n: h.houseNumber, v: chartData.ashtakavarga.sarvashtakavarga[h.signIndex] ?? 0 }));
    const most = Math.max(...houseBindus.map((h) => h.v));
    const least = Math.min(...houseBindus.map((h) => h.v));
    const housesAt = (v: number) => houseBindus.filter((h) => h.v === v).map((h) => h.n).join(', ');
    const moreIshta = seven.filter((g) => chartData.vimsopakaBala.planets[g].ishtaPhala > chartData.vimsopakaBala.planets[g].kashtaPhala);
    const none = L('କେହି ନାହିଁ', 'कोई नहीं', 'none');
    const notes: [string, string, string][] = [
      [
        L('ଷଡ଼ବଳ', 'षड्बल', 'Shadbala'),
        L('ସ୍ଥାନ, ଦିଗ, କାଳ, ଚେଷ୍ଟା, ନୈସର୍ଗିକ ଓ ଦୃଷ୍ଟି: ଛଅ ପ୍ରକାର ବଳର ଯୋଗ। ପ୍ରତି ଗ୍ରହ ପାଇଁ ଯେତିକି ଆବଶ୍ୟକ, ତାହା 100%।', 'स्थान, दिशा, काल, चेष्टा, नैसर्गिक और दृष्टि: छह तरह के बल का जोड़। हर ग्रह के लिए जितना ज़रूरी है, वह 100% है।', 'The sum of six strengths: place, direction, time, motion, nature and aspect. What each planet needs is 100%.'),
        L(`ସବୁଠୁ ଅଧିକ: ${short(byShad[0])} (${shadPct(byShad[0])}%)। ସବୁଠୁ କମ୍: ${short(byShad[6])} (${shadPct(byShad[6])}%)। 100%ରୁ ତଳେ: ${weak.length ? named(weak) : none}।`, `सबसे ज़्यादा: ${short(byShad[0])} (${shadPct(byShad[0])}%)। सबसे कम: ${short(byShad[6])} (${shadPct(byShad[6])}%)। 100% से नीचे: ${weak.length ? named(weak) : none}।`, `Highest: ${short(byShad[0])} (${shadPct(byShad[0])}%). Lowest: ${short(byShad[6])} (${shadPct(byShad[6])}%). Below 100%: ${weak.length ? named(weak) : none}.`),
      ],
      [
        L('ସର୍ବାଷ୍ଟକବର୍ଗ', 'सर्वाष्टकवर्ग', 'Sarvashtakavarga'),
        L('ସାତ ଗ୍ରହ ଓ ଲଗ୍ନରୁ ପ୍ରତି ଭାବକୁ ମିଳୁଥିବା ବିନ୍ଦୁ। ମୋଟ 337, ହାରାହାରି 28।', 'सात ग्रहों और लग्न से हर भाव को मिले बिंदु। कुल 337, औसत 28।', 'The points each house gets from the seven planets and the Lagna. 337 in all, 28 on average.'),
        L(`ସବୁଠୁ ଅଧିକ ବିନ୍ଦୁ: ଭାବ ${housesAt(most)} (${most})। ସବୁଠୁ କମ୍: ଭାବ ${housesAt(least)} (${least})।`, `सबसे ज़्यादा बिंदु: भाव ${housesAt(most)} (${most})। सबसे कम: भाव ${housesAt(least)} (${least})।`, `Most points: house ${housesAt(most)} (${most}). Fewest: house ${housesAt(least)} (${least}).`),
      ],
      [
        L('ବିଂଶୋପକ ବଳ', 'विंशोपक बल', 'Vimsopaka'),
        L('ବର୍ଗ କୁଣ୍ଡଳୀଗୁଡ଼ିକରେ ଗ୍ରହ କାହାର ରାଶିରେ ଅଛି, ତାହାରୁ 20 ମଧ୍ୟରୁ ଅଙ୍କ।', 'वर्ग कुंडलियों में ग्रह किसकी राशि में है, उससे 20 में से अंक।', 'Points out of 20, from whose signs the planet stands in across the divisional charts.'),
        L(`ସବୁଠୁ ଅଧିକ: ${short(byVim[0])} (${vim(byVim[0])})। ସବୁଠୁ କମ୍: ${short(byVim[6])} (${vim(byVim[6])})।`, `सबसे ज़्यादा: ${short(byVim[0])} (${vim(byVim[0])})। सबसे कम: ${short(byVim[6])} (${vim(byVim[6])})।`, `Highest: ${short(byVim[0])} (${vim(byVim[0])}). Lowest: ${short(byVim[6])} (${vim(byVim[6])}).`),
      ],
      [
        L('ଇଷ୍ଟ ଓ କଷ୍ଟ', 'इष्ट व कष्ट', 'Ishta and Kashta'),
        L('ପରମ୍ପରାରେ ଯାହାର ଇଷ୍ଟ କଷ୍ଟରୁ ଅଧିକ, ସେ ଗ୍ରହର ଫଳ ଅନୁକୂଳ ମାନାଯାଏ।', 'परंपरा में जिस ग्रह का इष्ट कष्ट से ज़्यादा हो, उसका फल अनुकूल माना जाता है।', 'By tradition a planet whose Ishta is more than its Kashta is taken as favourable.'),
        L(`ଇଷ୍ଟ ଅଧିକ: ${moreIshta.length ? named(moreIshta) : none}।`, `इष्ट ज़्यादा: ${moreIshta.length ? named(moreIshta) : none}।`, `More Ishta: ${moreIshta.length ? named(moreIshta) : none}.`),
      ],
    ];
    const graphNotes = isLandscape ? (
      <div data-testid="kundali-graph-notes">
        {notes.map(([name, what, here]) => (
          <div key={name} className="book-note !mt-0">
            <b>{name}</b>
            <div>{formatNumber(what)}</div>
            <div className="font-bold">{formatNumber(here)}</div>
          </div>
        ))}
      </div>
    ) : (
      <div style={{ marginTop: 10 }} data-testid="kundali-graph-notes">
        <div className="book-subhead">{L('ଗ୍ରାଫ୍ କେମିତି ପଢ଼ିବେ, ଓ ଆପଣଙ୍କ କୁଣ୍ଡଳୀରେ କ’ଣ ଅଛି', 'ग्राफ कैसे पढ़ें, और आपकी कुंडली में क्या है', 'How to read the graphs, and what this chart has')}</div>
        <table className="book-table">
          <thead>
            <tr>
              <th style={{ width: '20%' }}>{L('ଗ୍ରାଫ୍', 'ग्राफ', 'Graph')}</th>
              <th style={{ width: '42%' }}>{L('ଏହା କ’ଣ', 'यह क्या है', 'What it is')}</th>
              <th>{L('ଆପଣଙ୍କ କୁଣ୍ଡଳୀରେ', 'आपकी कुंडली में', 'In this chart')}</th>
            </tr>
          </thead>
          <tbody>
            {notes.map(([name, what, here]) => (
              <tr key={name}>
                <td className="font-bold">{name}</td>
                <td>{formatNumber(what)}</td>
                <td>{formatNumber(here)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );

    // The four graphs of strength on one page; the days of the year have chapter 18.
    sheetPages.push({
        id: 'ch5b',
        title: L('ଅଧ୍ୟାୟ ୫.୫', 'अध्याय ५.५', 'Ch. 5B'),
        body: (
          <div className="book-graphs-page">
            <ChapterHead graha="Mangala">{L('ଅଧ୍ୟାୟ ୫.୫ — ଗ୍ରହ ବଳ ଓ ବିନ୍ଦୁର ଗ୍ରାଫ୍', 'अध्याय ५.५ — ग्रह बल और बिंदु के ग्राफ', 'Chapter 5B — Graphs of strength and bindus')}</ChapterHead>
            <div className="book-graphs-body">
              <KundaliChartsView chartData={chartData} printMode subset="strength" />
              {graphNotes}
            </div>
          </div>
        ),
      });

    const domainsNode = (
      <>
        <ChapterHead graha="Guru">{L('ଅଧ୍ୟାୟ ୬ — ଜୀବନ କ୍ଷେତ୍ର, ରତ୍ନ ଓ ଉପାୟ', 'अध्याय ६ — जीवन क्षेत्र, रत्न एवं उपाय', 'Chapter 6 — Life Domains & Remedies')}</ChapterHead>
        <table className="book-table">
          <thead>
            <tr>
              <th style={{ width: '16%' }}>{L('କ୍ଷେତ୍ର', 'क्षेत्र', 'Domain')}</th>
              <th style={{ width: '11%' }}>{L('ଭାବ', 'भाव', 'Houses')}</th>
              <th style={{ width: '40%' }}>{L('ବିଶ୍ଳେଷଣ', 'विश्लेषण', 'Analysis')}</th>
              <th>{L('ପରମ୍ପରାର ପୂଜା', 'परंपरा की पूजा', 'Worship')}</th>
            </tr>
          </thead>
          <tbody>
            {chartData.lifeDomains.domains.map(dm => (
              <tr key={dm.domainId}>
                <td className="font-bold">{dm.title[language]}</td>
                <td>{dm.auspiciousHouses.map(h => formatNumber(h)).join(', ')}</td>
                <td>{formatNumber(dm.analysis[language])}</td>
                <td>{dm.strategicRemedy[language]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </>
    );

    const remediesNode = (
      <>
        <div className="book-subhead">{L('ରତ୍ନ, ରୁଦ୍ରାକ୍ଷ ଓ ଦାନ ଉପାୟ', 'रत्न, रुद्राक्ष एवं दान उपाय', 'Gemstones, Rudraksha & Daana Remedies')}</div>
        <table className="book-table">
          <thead>
            <tr>
              <th>{L('ପ୍ରକାର', 'प्रकार', 'Type')}</th>
              <th>{L('ରତ୍ନ', 'रत्न', 'Stone')}</th>
              <th>{L('ଗ୍ରହ', 'ग्रह', 'Planet')}</th>
              <th>{L('ଧାତୁ', 'धातु', 'Metal')}</th>
              <th>{L('ଆଙ୍ଗୁଠି', 'उंगली', 'Finger')}</th>
              <th>{L('ବାର', 'दिन', 'Day')}</th>
              <th>{L('ମନ୍ତ୍ର', 'मंत्र', 'Mantra')}</th>
            </tr>
          </thead>
          <tbody>
            {chartData.remedies.gemstones.map((gm, i) => (
              <tr key={i}>
                <td>{gm.typeName[language]}</td>
                <td className="font-bold">{gm.gemstone[language]}</td>
                <td>{tGraha(gm.rulingPlanet)}</td>
                <td>{gm.metal[language]}</td>
                <td>{gm.finger[language]}</td>
                <td>{gm.dayToWear[language]}</td>
                <td>{gm.mantraLocalized?.[language] ?? gm.mantra}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {gemNotes}
        {supportTable}
      </>
    );

    if (isLandscape) {
      sheetPages.push({ id: 'ch6a', title: L('ଅଧ୍ୟାୟ ୬ (କ)', 'अध्याय ६ (क)', 'Ch. 6A'), body: <div>{domainsNode}</div> });
      sheetPages.push({ id: 'ch6b', title: L('ଅଧ୍ୟାୟ ୬ (ଖ)', 'अध्याय ६ (ख)', 'Ch. 6B'), body: <div><ChapterHead graha="Guru">{L('ଅଧ୍ୟାୟ ୬ (ଖ) — ରତ୍ନ, ରୁଦ୍ରାକ୍ଷ ଓ ଦାନ', 'अध्याय ६ (ख) — रत्न, रुद्राक्ष व दान', 'Chapter 6B — Remedies')}</ChapterHead>{remediesNode}</div> });
    } else {
      sheetPages.push({ id: 'ch6', title: L('ଅଧ୍ୟାୟ ୬', 'अध्याय ६', 'Ch. 6'), body: <div className="space-y-2">{domainsNode}{remediesNode}</div> });
    }

    const specialLagnasNode = (
      <>
        <ChapterHead graha="Rahu" half={isLandscape}>{L('ଅଧ୍ୟାୟ ୭ — ବିଶେଷ ଲଗ୍ନ, ଇନ୍ଦୁ ଲଗ୍ନ ଓ ଉପଗ୍ରହ', 'अध्याय ७ — विशेष लग्न, इंदु लग्न एवं उपग्रह', 'Chapter 7 — Special Lagnas, Indu Lagna & Upagrahas')}</ChapterHead>
        <table className="book-table">
          <thead>
            <tr>
              <th style={{ width: '19%' }}>{L('ଲଗ୍ନ', 'लग्न', 'Lagna')}</th>
              <th style={{ width: '18%' }}>{L('ରାଶି', 'राशि', 'Rashi')}</th>
              <th style={{ width: '12%' }}>{L('ଅଂଶ', 'अंश', 'Deg')}</th>
              <th style={{ width: '8%' }}>{L('ଭାବ', 'भाव', 'H')}</th>
              <th style={{ width: '14%' }}>{L('ସ୍ୱାମୀ', 'स्वामी', 'Lord')}</th>
              <th>{L('ମହତ୍ତ୍ୱ', 'महत्व', 'Significance')}</th>
            </tr>
          </thead>
          <tbody>
            {[
              chartData.specialLagnas.sriLagna,
              chartData.specialLagnas.horaLagna,
              chartData.specialLagnas.ghatiLagna,
              chartData.specialLagnas.pranapadaLagna,
              chartData.specialLagnas.karakamshaLagna,
              chartData.specialLagnas.mandi,
              chartData.specialLagnas.gulika,
            ].map((sl, i) => (
              <tr key={i}>
                <td className="font-bold">{sl.name[language]}</td>
                <td>{tRashi(sl.sign)}</td>
                <td>{formatNumber(sl.degreeInSign.toFixed(2))}°</td>
                <td>{formatNumber(sl.house)}</td>
                <td>{tGraha(sl.signLord)}</td>
                <td>{formatNumber(sl.significance[language])}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="book-note">
          <b>{L('ଇନ୍ଦୁ ଲଗ୍ନ (ଧନ ବିନ୍ଦୁ):', 'इंदु लग्न (धन बिंदु):', 'Indu Lagna:')}</b> {tRashi(chartData.specialLagnas.induLagna.sign)} ({formatNumber(chartData.specialLagnas.induLagna.degreeInSign.toFixed(2))}°) •{' '}
          {formatNumber(chartData.specialLagnas.induLagna.reading[language])}
        </div>
      </>
    );

    const upagrahasNode = (
      <>
        <div className="book-subhead">{L('ଅପ୍ରକାଶ ଉପଗ୍ରହ ବିଶ୍ଳେଷଣ', 'अप्रकाश उपग्रह विश्लेषण', 'Shadow Upagrahas')}</div>
        <table className="book-table">
          <thead>
            <tr>
              <th style={{ width: '6%' }}>#</th>
              <th style={{ width: '19%' }}>{L('ନାମ', 'नाम', 'Name')}</th>
              <th style={{ width: '18%' }}>{L('ରାଶି', 'राशि', 'Rashi')}</th>
              <th style={{ width: '12%' }}>{L('ଅଂଶ', 'अंश', 'Deg')}</th>
              <th style={{ width: '8%' }}>{L('ଭାବ', 'भाव', 'H')}</th>
              <th>{L('ପ୍ରଭାବ', 'प्रभाव', 'Effect')}</th>
            </tr>
          </thead>
          <tbody>
            {chartData.specialLagnas.upagrahas.map((u, i) => (
              <tr key={i}>
                <td>{formatNumber(i + 1)}</td>
                <td className="font-bold">{u.name[language]}</td>
                <td>{tRashi(u.sign)}</td>
                <td>{formatNumber(u.degreeInSign.toFixed(2))}°</td>
                <td>{formatNumber(u.house)}</td>
                <td>{formatNumber(u.effect[language])}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </>
    );

    if (isLandscape) {
      sheetPages.push({
        id: 'ch7',
        title: L('ଅଧ୍ୟାୟ ୭ — ବିଶେଷ ଲଗ୍ନ ଓ ଉପଗ୍ରହ', 'अध्याय ७ — विशेष लग्न व उपग्रह', 'Ch. 7 — Special Lagnas & Upagrahas'),
        body: <div className="grid grid-cols-2 gap-3 items-start"><div>{specialLagnasNode}</div><div>{upagrahasNode}</div></div>,
      });
    } else {
      sheetPages.push({ id: 'ch7', title: L('ଅଧ୍ୟାୟ ୭', 'अध्याय ७', 'Ch. 7'), body: <div>{specialLagnasNode}{upagrahasNode}</div> });
    }

    // Chapters 8 & 9: Include ALL 7 Ghataka fields + combine cleanly in a crisp Landscape 2-col spread
    const ch8AvakhadaNode = (
      <div>
        <ChapterHead graha="Chandra" half={isLandscape}>{L('ଅଧ୍ୟାୟ ୮ — ଅଵକହଡ଼ା ଓ ଘାତକ ଚକ୍ର', 'अध्याय ८ — अवकहड़ा व घातक चक्र', 'Chapter 8 — Avakhada & Ghataka Chakra')}</ChapterHead>
        <table className="book-table">
          <tbody>
            <tr>
              <td className="k" style={{ width: '23%' }}>{L('ବର୍ଣ୍ଣ / ବଶ୍ୟ', 'वर्ण / वश्य', 'Varna / Vashya')}</td><td>{chartData.avakhada.varna[language]} • {chartData.avakhada.vashya[language]}</td>
              <td className="k" style={{ width: '23%' }}>{L('ଯୋନି / ତତ୍ତ୍ୱ', 'योनि / तत्त्व', 'Yoni / Tatwa')}</td><td>{chartData.avakhada.yoni[language]} • {chartData.avakhada.tatwa[language]}</td>
            </tr>
            <tr>
              <td className="k">{L('ଗଣ', 'गण', 'Gana')}</td><td>{chartData.avakhada.gana[language]} — {chartData.avakhada.gana.trait[language]}</td>
              <td className="k">{L('ନାଡ଼ୀ', 'नाड़ी', 'Nadi')}</td><td>{chartData.avakhada.nadi[language]}</td>
            </tr>
            <tr>
              <td className="k">{L('ପାଦ', 'पाद', 'Pada')}</td><td>{formatNumber(chartData.avakhada.pada)}</td>
              <td className="k">{L('ନାମ ଅକ୍ଷର', 'नाम अक्षर', 'Name Letters')}</td><td>{(chartData.avakhada.namaAksharasLocalized?.[language] ?? chartData.avakhada.namaAksharas).join(', ')}</td>
            </tr>
            <tr>
              <td className="k">{L('ଘାତକ ରାଶି / ବାର', 'घातक राशि / वार', 'Ghataka Sign / Day')}</td><td>{tRashi(chartData.ghataka.ghatakaRashi)} • {chartData.ghataka.ghatakaVaraLocalized?.[language] ?? chartData.ghataka.ghatakaVara}</td>
              <td className="k">{L('ଘାତକ ମାସ / ତିଥି', 'घातक मास / तिथि', 'Ghataka Month / Tithi')}</td><td>{chartData.ghataka.ghatakaMasaLocalized?.[language] ?? chartData.ghataka.ghatakaMasa} • {chartData.ghataka.ghatakaTithiLocalized?.[language] ?? chartData.ghataka.ghatakaTithi}</td>
            </tr>
            <tr>
              <td className="k">{L('ଘାତକ ନକ୍ଷତ୍ର', 'घातक नक्षत्र', 'Ghataka Star')}</td><td>{chartData.ghataka.ghatakaNakshatraLocalized?.[language] ?? tNakshatra(chartData.ghataka.ghatakaNakshatra as any)}</td>
              <td className="k">{L('ଘାତକ ପ୍ରହର', 'घातक प्रहर', 'Ghataka Prahar')}</td><td>{chartData.ghataka.ghatakaPraharLocalized?.[language] ?? chartData.ghataka.ghatakaPrahar}</td>
            </tr>
          </tbody>
        </table>
        <div className="book-note">{chartData.ghataka.cautionGuidance[language]}</div>
      </div>
    );

    const ch9AvasthaNode = (
      <div>
        <ChapterHead graha="Budha" half={isLandscape}>{L('ଅଧ୍ୟାୟ ୯ — ଗ୍ରହ ଅବସ୍ଥା (ବାଲାଦି, ଦୀପ୍ତାଦି, ଜାଗ୍ରତାଦି)', 'अध्याय ९ — ग्रह अवस्था (बालादि, दीप्तादि, जाग्रतादि)', 'Chapter 9 — Planetary Avasthas')}</ChapterHead>
        <table className="book-table">
          <thead>
            <tr>
              <th style={{ width: '17%' }}>{L('ଗ୍ରହ', 'ग्रह', 'Graha')}</th>
              <th style={{ width: '13%' }}>{L('ବାଲାଦି', 'बालादि', 'Bala-Adi')}</th>
              <th style={{ width: '11%' }}>{L('ଫଳ%', 'फल%', 'Fruit%')}</th>
              <th style={{ width: '14%' }}>{L('ଦୀପ୍ତାଦି', 'दीप्तादि', 'Deepta')}</th>
              <th style={{ width: '13%' }}>{L('ଜାଗ୍ରତାଦି', 'जाग्रतादि', 'Jagrata')}</th>
              <th>{L('ବ୍ୟାଖ୍ୟା', 'व्याख्या', 'Interpretation')}</th>
            </tr>
          </thead>
          <tbody>
            {PLANET_ORDER.map(g => {
              const a = chartData.planetaryAvasthas.avasthas[g];
              if (!a) return null;
              return (
                <tr key={g}>
                  <td className="font-bold"><GrahaWord planet={g}>{tGraha(g)}</GrahaWord></td>
                  <td>{a.baladiName[language]}</td>
                  <td>{FRUIT_SHARE[a.baladiAvastha][language as 'en' | 'hi' | 'or']}</td>
                  <td>{a.deeptadiName[language]}</td>
                  <td>{a.jagradadiName[language]}</td>
                  <td>{a.interpretation[language]}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    );

    if (isLandscape) {
      sheetPages.push({
        id: 'ch8_9',
        title: L('ଅଧ୍ୟାୟ ୮–୯ — ଅଵକହଡ଼ା ଓ ଅବସ୍ଥା', 'अध्याय ८–९ — अवकहड़ा व अवस्था', 'Ch. 8–9 — Avakhada & Avasthas'),
        body: <div className="grid grid-cols-[1fr_1.5fr] gap-3 items-start">{ch8AvakhadaNode}{ch9AvasthaNode}</div>,
      });
    } else {
      sheetPages.push({
        id: 'ch8_9',
        title: L('ଅଧ୍ୟାୟ ୮–୯ — ଅଵକହଡ଼ା ଓ ଅବସ୍ଥା', 'अध्याय ८–९ — अवकहड़ा व अवस्था', 'Ch. 8–9 — Avakhada & Avasthas'),
        body: <div className="space-y-2.5">{ch8AvakhadaNode}{ch9AvasthaNode}</div>,
      });
    }

    // Chapters 10 & 11 (Zero Nadi slice truncation; split cleanly in Landscape)
    const ch10NadiNode = (
      <div>
        <ChapterHead graha="Ketu" half={isLandscape}>{L('ଅଧ୍ୟାୟ ୧୦ — ଭୃଗୁ ନନ୍ଦୀ ନାଡ଼ୀ', 'अध्याय १० — भृगु नंदी नाड़ी', 'Chapter 10 — Bhrigu Nandi Nadi')}</ChapterHead>
        <div className="book-note"><b>{L('ସାର:', 'सार:', 'In short:')}</b> {formatNumber(chartData.nadiAstrology.karmicMissionSummary[language])}</div>
        <table className="book-table">
          <thead>
            <tr>
              <th style={{ width: '6%' }}>#</th>
              <th style={{ width: '25%' }}>{L('ସଂଯୋଗ', 'संयोग', 'Combination')}</th>
              <th style={{ width: '21%' }}>{L('ଗ୍ରହ', 'ग्रह', 'Planets')}</th>
              <th>{L('କୁଣ୍ଡଳୀରେ ଓ ପରମ୍ପରାରେ', 'कुंडली में और परंपरा में', 'In the chart and in tradition')}</th>
            </tr>
          </thead>
          <tbody>
            {chartData.nadiAstrology.combinations.map((c, idx) => (
              <tr key={c.id + idx}>
                <td>{formatNumber(idx + 1)}</td>
                <td className="font-bold">{c.title[language]}</td>
                <td>{c.planets.map(p => tGraha(p)).join(', ')}</td>
                <td>{formatNumber(c.karmicManifestation[language])} {formatNumber(c.destinyPattern[language])}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );

    const ch11KpNode = (
      <div>
        <ChapterHead graha="Budha">{L('ଅଧ୍ୟାୟ ୧୧ — କୃଷ୍ଣମୂର୍ତ୍ତି ପଦ୍ଧତି (କେପି)', 'अध्याय ११ — कृष्णमूर्ति पद्धति (केपी)', 'Chapter 11 — KP System (Star Lord & Sub Lord)')}</ChapterHead>
        <div className="grid grid-cols-2 gap-2.5">
          <table className="book-table">
            <thead>
              <tr><th>{L('ଗ୍ରହ', 'ग्रह', 'Graha')}</th><th>{L('ନକ୍ଷତ୍ର ସ୍ୱାମୀ', 'नक्षत्र स्वामी', 'Star Lord')}</th><th>{L('ଉପସ୍ୱାମୀ', 'उपस्वामी', 'Sub Lord')}</th></tr>
            </thead>
            <tbody>
              {PLANET_ORDER.map(g => {
                const kp = chartData.kpSystem.planets[g];
                return <tr key={g}><td className="font-bold"><GrahaWord planet={g}>{tGraha(g)}</GrahaWord></td><td>{tGraha(kp.starLord)}</td><td className="font-bold">{tGraha(kp.subLord)}</td></tr>;
              })}
            </tbody>
          </table>
          <table className="book-table">
            <thead>
              <tr><th>{L('କୁସ୍ପ', 'कुस्प', 'Cusp')}</th><th>{L('ଅଂଶ', 'अंश', 'Deg')}</th><th>{L('ରାଶି', 'राशि', 'Rashi')}</th><th>{L('ଉପସ୍ୱାମୀ', 'उपस्वामी', 'Sub')}</th></tr>
            </thead>
            <tbody>
              {chartData.kpSystem.cusps.map((c, idx) => (
                <tr key={idx}><td className="font-bold">{formatNumber(idx + 1)}</td><td>{formatNumber(c.longitude.toFixed(1))}°</td><td>{tRashi(c.sign)}</td><td>{tGraha(c.subLord)}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
        {isPolarBirth(chartData.latitude) && <div className="book-note">{L(POLAR_NOTE.or, POLAR_NOTE.hi, POLAR_NOTE.en)}</div>}
        <div className="book-note">{L('କେପି ଅୟନାଂଶ ଓ ପ୍ଲାସିଡସ୍ ଭାବ ଆରମ୍ଭ (କୁସ୍ପ): କୃଷ୍ଣମୂର୍ତ୍ତି ପଦ୍ଧତିର ନିଜ ନିୟମ। ତେଣୁ ଭାବ ଚଳିତ (ଅଧ୍ୟାୟ ୧୩) ସହ ସାମାନ୍ୟ ଫରକ ରହେ।', 'केपी अयनांश और प्लेसिडस भाव आरंभ (कुस्प): कृष्णमूर्ति पद्धति का अपना नियम। इसलिए भाव चलित (अध्याय १३) से थोड़ा अंतर रहता है।', 'KP ayanamsha and Placidus cusps, the own rule of the Krishnamurti Paddhati: they differ a little from the Bhava Chalit of chapter 13.')}</div>
      </div>
    );

    sheetPages.push({
      id: 'ch10_11',
      title: L('ଅଧ୍ୟାୟ ୧୦–୧୧ — ନାଡ଼ୀ ଓ କେପି', 'अध्याय १०–११ — नाड़ी व केपी', 'Ch. 10–11 — Nadi & KP'),
      body: <div className={isLandscape ? 'grid grid-cols-[0.78fr_1.22fr] gap-3 items-start' : 'space-y-2.5'}>{ch10NadiNode}{ch11KpNode}</div>,
    });

    // Chapters 12 & 13
    const jaiminiNode = (
      <div>
        <ChapterHead graha="Surya" half={isLandscape}>{L('ଅଧ୍ୟାୟ ୧୨ — ଜୈମିନୀ ଦର୍ଶନ (ଚରକାରକ ଓ ଆରୂଢ଼)', 'अध्याय १२ — जैमिनी दर्शन (चरकारक व आरूढ़)', 'Chapter 12 — Jaimini System')}</ChapterHead>
        <table className="book-table">
          <thead>
            <tr>
              <th style={{ width: '13%' }}>{L('କାରକ', 'कारक', 'Karaka')}</th>
              <th style={{ width: '21%' }}>{L('ନାମ', 'नाम', 'Name')}</th>
              <th style={{ width: '14%' }}>{L('ଗ୍ରହ', 'ग्रह', 'Planet')}</th>
              <th style={{ width: '12%' }}>{L('ଅଂଶ', 'अंश', 'Deg')}</th>
              <th style={{ width: '18%' }}>{L('ରାଶି', 'राशि', 'Rashi')}</th>
              <th>{L('ବିଷୟ', 'विषय', 'Signification')}</th>
            </tr>
          </thead>
          <tbody>
            {chartData.jaimini.charaKarakas.map(k => (
              <tr key={k.karaka}>
                <td className="font-bold">{k.karaka}</td>
                <td>{k.karakaName[language]}</td>
                <td>{tGraha(k.planet)}</td>
                <td>{formatNumber(k.degreeInSign.toFixed(2))}°</td>
                <td>{tRashi(k.sign)}</td>
                <td>{k.signification[language]}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="book-note">
          <b>{L('ଆରୂଢ଼ ଲଗ୍ନ (AL):', 'आरूढ़ लग्न (AL):', 'Arudha Lagna (AL):')}</b> {tRashi(chartData.jaimini.arudhaLagna.sign)} ({L('ଭାବ', 'भाव', 'H')} {formatNumber(chartData.jaimini.arudhaLagna.house)}) •{' '}
          <b>{L('ଉପପଦ ଲଗ୍ନ (UL):', 'उपपद लग्न (UL):', 'Upapada Lagna (UL):')}</b> {tRashi(chartData.jaimini.upapadaLagna.sign)} ({L('ଭାବ', 'भाव', 'H')} {formatNumber(chartData.jaimini.upapadaLagna.house)}) •{' '}
          <b>{L('କାରକାଂଶ:', 'कारकांश:', 'Karakamsha:')}</b> {tRashi(chartData.jaimini.karakamsha.navamshaSign)}
        </div>
      </div>
    );

    const chalitNode = (
      <div>
        <ChapterHead graha="Shukra" half={isLandscape}>{L('ଅଧ୍ୟାୟ ୧୩ — ଭାବ ଚଳିତ (କୁସ୍ପ ଓ ପରିବର୍ତ୍ତିତ ଗ୍ରହ)', 'अध्याय १३ — भाव चलित (कुस्प एवं परिवर्तित ग्रह)', 'Chapter 13 — Bhava Chalit')}</ChapterHead>
        <table className="book-table">
          <thead>
            <tr>
              <th style={{ width: '9%' }}>{L('ଭାବ', 'भाव', 'H')}</th>
              <th style={{ width: '14%' }}>{L('ଆରମ୍ଭ', 'प्रारंभ', 'Arambha')}</th>
              <th style={{ width: '14%' }}>{L('ମଧ୍ୟ', 'मध्य', 'Madhya')}</th>
              <th style={{ width: '14%' }}>{L('ଅନ୍ତ', 'अंत', 'Anta')}</th>
              <th style={{ width: '19%' }}>{L('ରାଶି', 'राशि', 'Rashi')}</th>
              <th style={{ width: '30%' }}>{L('ଗ୍ରହ', 'ग्रह', 'Planets')}</th>
            </tr>
          </thead>
          <tbody>
            {chartData.bhavaChalit.cusps.map(c => (
              <tr key={c.houseNumber}>
                <td className="font-bold">{formatNumber(c.houseNumber)}</td>
                <td>{formatNumber(c.bhavaArambha.toFixed(2))}°</td>
                <td>{formatNumber(c.bhavaMadhya.toFixed(2))}°</td>
                <td>{formatNumber(c.bhavaAnta.toFixed(2))}°</td>
                <td>{tRashi(c.sign)}</td>
                <td>{c.planetsInBhava.length ? c.planetsInBhava.map(p => tGraha(p)).join(', ') : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );

    if (isLandscape) {
      sheetPages.push({
        id: 'ch12_13',
        title: L('ଅଧ୍ୟାୟ ୧୨–୧୩ — ଜୈମିନୀ ଓ ଚଳିତ', 'अध्याय १२–१३ — जैमिनी व चलित', 'Ch. 12–13 — Jaimini & Chalit'),
        body: <div className="grid grid-cols-2 gap-3 items-start">{jaiminiNode}{chalitNode}</div>,
      });
    } else {
      sheetPages.push({ id: 'ch12_13', title: L('ଅଧ୍ୟାୟ ୧୨–୧୩', 'अध्याय १२–१३', 'Ch. 12–13'), body: <div className="space-y-2">{jaiminiNode}{chalitNode}</div> });
    }

    // Chapter 14
    sheetPages.push({
      id: 'ch14a',
      title: L('ଅଧ୍ୟାୟ ୧୪ (କ)', 'अध्याय १४ (क)', 'Ch. 14A'),
      body: (
        <div>
          <ChapterHead graha="Guru">{L('ଅଧ୍ୟାୟ ୧୪ (କ) — ୧୨ ଭାବ ସାରାଂଶ ବିଶ୍ଳେଷଣ', 'अध्याय १४ (क) — १२ भाव सारांश विश्लेषण', 'Chapter 14A — 12-Bhava Strength Matrix')}</ChapterHead>
          <div className="book-note">
            {L('ସର୍ବାଷ୍ଟକବର୍ଗରେ ସର୍ବାଧିକ ବିନ୍ଦୁ: ଭାବ', 'सर्वाष्टकवर्ग में सबसे अधिक बिंदु: भाव', 'Most bindus in the Sarvashtakavarga: house')} <b>{savExtremes.most}</b> •{' '}
            {L('ସର୍ବନିମ୍ନ: ଭାବ', 'सबसे कम: भाव', 'fewest: house')} <b>{savExtremes.fewest}</b> •{' '}
            {L('ହାରାହାରି ୨୮', 'औसत २८', 'average 28')}
          </div>
          <table className="book-table">
            <thead>
              <tr>
                <th style={{ width: '21%' }}>{L('ଭାବ', 'भाव', 'Bhava')}</th>
                <th style={{ width: '13%' }}>{L('ରାଶି', 'राशि', 'Rashi')}</th>
                <th style={{ width: '13%' }}>{L('ସ୍ୱାମୀ', 'स्वामी', 'Lord')}</th>
                <th style={{ width: '7%' }}>{L('ସ୍ଥିତି', 'स्थिति', 'Pos')}</th>
                <th style={{ width: '14%' }}>{L('ଅଧିକାର', 'स्थिति बल', 'Dignity')}</th>
                <th>{L('ଗ୍ରହ', 'ग्रह', 'Occupants')}</th>
                <th style={{ width: '7%' }}>SAV</th>
                <th style={{ width: '11%' }}>{L('ସ୍ୱାମୀଙ୍କ ଷଡ଼ବଳ', 'स्वामी का षड्बल', "Lord's Shadbala")}</th>
              </tr>
            </thead>
            <tbody>
              {chartData.bhavaAnalysis.bhavas.map(b => (
                <tr key={b.houseNumber}>
                  <td className="font-bold">{formatNumber(b.houseNumber)} — {b.houseName[language]}</td>
                  <td>{tRashi(b.sign)}</td>
                  <td>{tGraha(b.lord)}</td>
                  <td>{formatNumber(b.lordPlacementHouse)}</td>
                  <td>{mapTok(DIGNITY_LABELS, b.lordDignity)}</td>
                  <td>{b.occupants.length ? b.occupants.map(o => tGraha(o)).join(', ') : '—'}</td>
                  <td>{formatNumber(b.savBindus)}</td>
                  <td className="font-bold">{formatNumber(Math.round(chartData.shadbala.planets[b.lord].strengthPercentage))}%</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!isLandscape && <BhavaLordColumns {...graphProps} />}
        </div>
      ),
    });

    // All 12 houses fit on one portrait page; a landscape page holds six.
    const bhavaDetailGroups = isLandscape
      ? [chartData.bhavaAnalysis.bhavas.slice(0, 6), chartData.bhavaAnalysis.bhavas.slice(6, 12)]
      : [chartData.bhavaAnalysis.bhavas];
    bhavaDetailGroups.forEach((grp, idx) => {
      sheetPages.push({
        id: `ch14b_${idx}`,
        title: L('ଅଧ୍ୟାୟ ୧୪ (ଖ)', 'अध्याय १४ (ख)', 'Ch. 14B'),
        body: (
          <div>
            <ChapterHead graha="Guru">
              {L(`ଅଧ୍ୟାୟ ୧୪ (${idx === 0 ? 'ଖ' : 'ଗ'}) — ୧୨ ଭାବ ବିସ୍ତାରରେ`, `अध्याय १४ (${idx === 0 ? 'ख' : 'ग'}) — १२ भाव विस्तार से`, 'Chapter 14B — The 12 houses in detail')}
            </ChapterHead>
            <table className="book-table">
              <tbody>
                {grp.map(b => (
                  <tr key={b.houseNumber}>
                    <td className="k" style={{ width: '28%' }}>
                      {formatNumber(b.houseNumber)} — {b.houseName[language]}
                      <div className="text-[8.5px] font-normal text-stone-600">{b.keyThemes[language]}</div>
                    </td>
                    <td>{formatNumber(b.detailedPrediction[language])}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ),
      });
    });

    // Chapters 15 & 16
    const gocharaNode = (
      <div>
        <ChapterHead graha="Shani">{L(`ଅଧ୍ୟାୟ ୧୫ — ଆଜିର ଗୋଚର (${transitDay})`, `अध्याय १५ — आज का गोचर (${transitDay})`, `Chapter 15 — Transits today (${transitDay})`)}</ChapterHead>
        {transitTable(PLANET_ORDER)}
        <div className="book-subhead mt-2">{L('ଜନ୍ମର ଗ୍ରହ ଓ ଆଜିର ଗ୍ରହ, ରାଶି ଅନୁସାରେ', 'जन्म के ग्रह और आज के ग्रह, राशि के अनुसार', 'Planets at birth and planets today, sign by sign')}</div>
        <div data-testid="kundali-transit-strip" style={{ display: 'grid', gridTemplateColumns: `repeat(${isLandscape ? 12 : 6}, 1fr)`, gap: 5 }}>
          {Array.from({ length: 12 }, (_, h) => {
            const sign = ZODIAC_SIGNS[(ZODIAC_SIGNS.indexOf(chartData.planets.Chandra.sign) + h) % 12];
            const born = PLANET_ORDER.filter((g) => chartData.planets[g].sign === sign);
            const now = PLANET_ORDER.filter((g) => chartData.gochara.planets[g].sign === sign);
            const row = (list: PlanetName[], label: string, tint: string) => (
              <div style={{ background: tint, borderRadius: 4, padding: '3px 2px', minHeight: isLandscape ? 34 : 40, marginTop: 3 }}>
                <div style={{ fontSize: 7, fontWeight: 700, color: '#6b4a2b' }}>{label}</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 3, marginTop: 2 }}>
                  {list.map((g) => <GrahaPic key={g} planet={g} size={isLandscape ? 13 : 19} />)}
                </div>
              </div>
            );
            return (
              <div key={sign} style={{ border: '1px solid #d9a441', borderRadius: 6, padding: 4, textAlign: 'center', background: '#fffdf6' }}>
                <div style={{ fontSize: 9, fontWeight: 800, color: '#6b1010', lineHeight: 1.35 }}>{formatNumber(h + 1)} · {shortRashi(sign)}</div>
                {row(born, L('ଜନ୍ମ', 'जन्म', 'Birth'), '#fdf0cf')}
                {row(now, L('ଆଜି', 'आज', 'Today'), '#e3eefb')}
              </div>
            );
          })}
        </div>
        <div style={{ fontSize: 8, color: '#6b4a2b', marginTop: 4 }}>{L('୧ = ଆପଣଙ୍କ ଜନ୍ମ ଚନ୍ଦ୍ରର ରାଶି। ଆଜି = ଗୋଚର ତାରିଖ।', '१ = आपके जन्म के चंद्र की राशि। आज = ऊपर लिखी गोचर तिथि।', '1 = the sign of your birth Moon. Today = the transit date above.')}</div>
      </div>
    );

    const sacredNakNode = (
      <div>
        <ChapterHead graha="Chandra">{L('ଅଧ୍ୟାୟ ୧୬ — ପବିତ୍ର ନକ୍ଷତ୍ର (ବୃକ୍ଷ, ଦେବତା, ପ୍ରତୀକ)', 'अध्याय १६ — पवित्र नक्षत्र (वृक्ष, देवता, प्रतीक)', 'Chapter 16 — Sacred Nakshatra')}</ChapterHead>
        <table className="book-table">
          <tbody>
            <tr>
              <td className="k" style={{ width: '20%' }}>{L('ନକ୍ଷତ୍ର / ପାଦ', 'नक्षत्र / पाद', 'Nakshatra')}</td><td>{chartData.nakshatraSacred.nakshatraName[language]} ({formatNumber(chartData.nakshatraSacred.pada)})</td>
              <td className="k" style={{ width: '20%' }}>{L('ପବିତ୍ର ବୃକ୍ଷ', 'पवित्र वृक्ष', 'Sacred Tree')}</td><td>{chartData.nakshatraSacred.sacredTree.localizedName?.[language] ?? (language === 'or' ? chartData.nakshatraSacred.sacredTree.odiaName : chartData.nakshatraSacred.sacredTree.englishName)}{language === 'en' ? ` (${chartData.nakshatraSacred.sacredTree.botanicalName})` : ''}</td>
            </tr>
            <tr>
              <td className="k">{L('ଦେବତା', 'देवता', 'Deity')}</td><td>{chartData.nakshatraSacred.deity.name[language]}</td>
              <td className="k">{L('ମନ୍ତ୍ର', 'मंत्र', 'Mantra')}</td><td>{chartData.nakshatraSacred.deity.mantraLocalized?.[language] ?? chartData.nakshatraSacred.deity.mantra}</td>
            </tr>
            <tr>
              <td className="k">{L('ପ୍ରତୀକ / ଯୋନି', 'प्रतीक / योनि', 'Symbol / Yoni')}</td><td>{chartData.nakshatraSacred.symbol[language]} • {chartData.nakshatraSacred.animal[language]}</td>
              <td className="k">{L('ପାଦ', 'चरण', 'Pada')}</td><td>{formatNumber(chartData.nakshatraSacred.padaDestiny[language])}</td>
            </tr>
          </tbody>
        </table>
      </div>
    );

    sheetPages.push({ id: 'ch15', title: L('ଅଧ୍ୟାୟ ୧୫ — ଗୋଚର', 'अध्याय १५ — गोचर', 'Ch. 15 — Transits'), body: gocharaNode });

    // Chapter 17: what chapter 6 has not said, and the years of Sade Sati and Dhaiya
    const moonSign = chartData.planets.Chandra.signIndex;
    const shani = lifeSteps('saturn', birthMs, moonSign);
    const dhaiya = shani
      .map((s, i) => ({ from: s.at, to: shani[i + 1]?.at ?? null, phase: phaseOf(s, moonSign), house: s.fromMoon }))
      .filter((s) => s.phase === 'kantaka' || s.phase === 'ashtama');
    const nowMs = Date.now();
    const spanRow = (from: number, to: number | null, house?: number) => (
      <tr key={from} className={nowMs >= from && nowMs < (to ?? Infinity) ? 'row-active' : ''}>
        {house !== undefined && <td>{formatNumber(house)}</td>}
        <td>{from === birthMs ? L('ଜନ୍ମରୁ', 'जन्म से', 'from birth') : formatNumber(dateText(isoOf(from), language))}</td>
        <td>{to ? formatNumber(dateText(isoOf(to), language)) : '—'}</td>
        <td>{formatNumber(ageOn(birthMs, from))}{to && ageOn(birthMs, to) !== ageOn(birthMs, from) ? `–${formatNumber(ageOn(birthMs, to))}` : ''}</td>
      </tr>
    );
    /** The day Shani first enters the 12th, the 1st and the 2nd sign from the Moon in a round. */
    const partOf = (r: { from: number; to: number | null }, house: number) => {
      const s = shani.find((x) => x.fromMoon === house && x.at >= r.from && x.at < (r.to ?? Infinity));
      return !s ? '—' : s.at === birthMs ? L('ଜନ୍ମରୁ', 'जन्म से', 'from birth') : formatNumber(dateText(isoOf(s.at), language));
    };
    const dhaiyaCols = isLandscape ? 3 : 2;
    const dhaiyaRows = Math.ceil(dhaiya.length / dhaiyaCols);
    const spanHead = (first?: string) => (
      <thead>
        <tr>
          {first && <th style={{ width: '16%' }}>{first}</th>}
          <th>{L('କେବେଠାରୁ', 'कब से', 'From')}</th>
          <th>{L('କେବେ ଯାଏ', 'कब तक', 'Until')}</th>
          <th style={{ width: '18%' }}>{L('ବୟସ', 'उम्र', 'Age')}</th>
        </tr>
      </thead>
    );
    const ch17PredictionsNode = (
      <div>
        <ChapterHead graha="Shani">{L('ଅଧ୍ୟାୟ ୧୭ — ସ୍ୱଭାବ, ଧର୍ମ ଓ ସାଢ଼େସାତୀର ବର୍ଷ', 'अध्याय १७ — स्वभाव, धर्म और साढ़ेसाती के वर्ष', 'Chapter 17 — Nature, dharma and the years of Sade Sati')}</ChapterHead>
        <table className="book-table">
          <tbody>
            <tr><td className="k" style={{ width: '18%' }}>{L('ସ୍ୱଭାବ', 'स्वभाव', 'Nature')}</td><td>{formatNumber(chartData.predictions.personality[language])}</td></tr>
            <tr><td className="k">{L('ଧର୍ମ', 'धर्म', 'Dharma')}</td><td>{formatNumber(chartData.predictions.spirituality[language])}</td></tr>
          </tbody>
        </table>
        <div data-testid="kundali-shani-years">
          <div className="book-subhead">{L('ସାଢ଼େସାତୀର ପର୍ଯ୍ୟାୟ', 'साढ़ेसाती के दौर', 'Rounds of Sade Sati')}</div>
          <table className="book-table !my-0">
            <thead>
              <tr>
                {[12, 1, 2].map((h, i) => (
                  <th key={h} style={{ width: '22%' }}>
                    {L(['ପ୍ରଥମ ଭାଗ', 'ମଝି ଭାଗ', 'ଶେଷ ଭାଗ'][i], ['पहला भाग', 'बीच का भाग', 'आख़िरी भाग'][i], ['First part', 'Middle part', 'Last part'][i])}: {formatNumber(L(`ଚନ୍ଦ୍ରରୁ ${h}`, `चंद्र से ${h}`, `${['12th', '1st', '2nd'][i]} from the Moon`))}
                  </th>
                ))}
                <th>{L('କେବେ ଯାଏ', 'कब तक', 'Until')}</th>
                <th style={{ width: '13%' }}>{L('ବୟସ', 'उम्र', 'Age')}</th>
              </tr>
            </thead>
            <tbody>
              {sadeSatiRounds(shani).map((r) => (
                <tr key={r.from} className={nowMs >= r.from && nowMs < (r.to ?? Infinity) ? 'row-active' : ''}>
                  {[12, 1, 2].map((h) => <td key={h}>{partOf(r, h)}</td>)}
                  <td>{r.to ? formatNumber(dateText(isoOf(r.to), language)) : '—'}</td>
                  <td>{formatNumber(ageOn(birthMs, r.from))}{r.to ? `–${formatNumber(ageOn(birthMs, r.to))}` : ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="book-subhead">{L('ଢାୟା', 'ढैया', 'Dhaiya')}</div>
          <div className="grid gap-3 items-start" style={{ gridTemplateColumns: `repeat(${dhaiyaCols}, minmax(0, 1fr))` }}>
            {Array.from({ length: dhaiyaCols }, (_, k) => dhaiya.slice(k * dhaiyaRows, (k + 1) * dhaiyaRows)).filter((rows) => rows.length > 0).map((rows) => (
              <table key={rows[0].from} className="book-table !my-0">{spanHead(L('ଚନ୍ଦ୍ରରୁ', 'चंद्र से', 'From Moon'))}<tbody>{rows.map((r) => spanRow(r.from, r.to, r.house))}</tbody></table>
            ))}
          </div>
        </div>
        <div className="book-note mt-2">
          {formatNumber(L('ଜନ୍ମରୁ 100 ବର୍ଷ, ଶନିଙ୍କ ରାଶି ବଦଳର ଗଣନାରୁ। ସାଢ଼େସାତୀ: ଜନ୍ମ ଚନ୍ଦ୍ରରୁ 12, 1 ଓ 2 ରାଶିରେ ଶନି; ଢାୟା: 4 ଓ 8 ରେ। ଶନି ବକ୍ରୀ ହୋଇ ଫେରିଲେ ଢାୟା ଦୁଇ ଭାଗରେ ଲେଖା ଅଛି। ଏହା ସ୍ଥାନର ନାମ, ଭୟର କଥା ନୁହେଁ।', 'जन्म से 100 वर्ष, शनि के राशि बदलने की गणना से। साढ़ेसाती: जन्म चंद्र से 12, 1 और 2 राशि में शनि; ढैया: 4 और 8 में। शनि वक्री होकर लौटे तो ढैया दो हिस्सों में लिखी है। ये स्थान के नाम हैं, डर की बात नहीं।', '100 years from birth, worked out from the sign changes of Saturn. Sade Sati: Saturn in the 12th, 1st and 2nd sign from the birth Moon; Dhaiya: in the 4th and 8th. Where Saturn goes back in retrograde, a Dhaiya stands in two parts. These are names of places, nothing to fear.'))}
        </div>
      </div>
    );

    sheetPages.push({
      id: 'ch16_17',
      title: L('ଅଧ୍ୟାୟ ୧୬–୧୭', 'अध्याय १६–१७', 'Ch. 16–17'),
      body: <div className="space-y-3">{sacredNakNode}{ch17PredictionsNode}</div>,
    });
  }

  // ============ VARSHAPHALA YEAR SUMMARY + MONTH PAGES (FULL & YEAR EDITIONS) ============
  if (year) {
    /** Stretches of days with the same three dashas. */
    const pratRuns = (days: typeof year.days) => {
      const runs: { maha: PlanetName; antar: PlanetName; prat: PlanetName; from: string; to: string; remedy: (typeof days)[number]['remedy'] }[] = [];
      for (const d of days) {
        const last = runs[runs.length - 1];
        if (last && last.maha === d.maha && last.antar === d.antar && last.prat === d.prat) last.to = d.dateStr;
        else runs.push({ maha: d.maha, antar: d.antar, prat: d.prat, from: d.dateStr, to: d.dateStr, remedy: d.remedy });
      }
      return runs;
    };
    const varshaHead =
      mode === 'year'
        ? L(`ସନ୍ ${formatNumber(selYear)} — ବର୍ଷଫଳ ସାରାଂଶ`, `सन् ${formatNumber(selYear)} — वर्षफल सारांश`, `Year ${selYear} — Varshaphala summary`)
        : L('ଅଧ୍ୟାୟ ୧୮ — ୩୬୫-ଦିନ ବର୍ଷଫଳ ସାରାଂଶ', 'अध्याय १८ — ३६५-दिन वर्षफल सारांश', 'Chapter 18 — 365-Day Varshaphala Summary');

    const varshaSummaryNode = (
      <div>
        <ChapterHead graha="Surya">{varshaHead}</ChapterHead>
        {tajikaYear && (
          <div className="book-note" style={{ background: '#eef2ff', borderColor: '#818cf8', borderLeftColor: '#4338ca' }}>
            <div className="font-bold">
              {L('ଜନ୍ମଦିନରୁ ଆରମ୍ଭ ହେଉଥିବା ବର୍ଷ', 'जन्मदिन से शुरू होने वाला वर्ष', 'The year that begins on the birthday')}: {formatNumber(dateText(tajikaYear.beginsOn, language))}
            </div>
            <div>
              <b>{L('ତାଜିକ ମୁନ୍ଥା:', 'ताजिक मुंथा:', 'Tajika Muntha:')}</b>{' '}
              {tRashi(tajikaYear.munthaSign)} ({formatNumber(formatHouseOrdinal(tajikaYear.munthaHouseFromLagna, language))},{' '}
              {L('ସ୍ୱାମୀ', 'स्वामी', 'Lord')} {tGraha(tajikaYear.munthaLord)}) •{' '}
              <b>{L('ବୟସ:', 'आयु:', 'Age:')}</b> {formatNumber(tajikaYear.ageCompleted)} •{' '}
              <b>{L('ସେଦିନର ଦଶା:', 'उस दिन की दशा:', 'Dasha that day:')}</b> {tGraha(tajikaYear.yearMaha)}/{tGraha(tajikaYear.yearAntar)}
            </div>
            <div className="mt-0.5">{formatNumber(tajikaYear.munthaHouseInterpretation[language])}</div>
            <div className="mt-0.5 text-[8.8px] font-semibold">
              {tajikaYear.majorTransits.map(tr => `${tGraha(tr.planet)}: ${formatNumber(tr.verdict[language])}`).join(' ')}
            </div>
          </div>
        )}
        <div className="grid grid-cols-5 gap-2 my-2 text-center">
          <div className="p-2 rounded border border-emerald-400 bg-emerald-50">
            <div className="text-[9px] font-bold text-emerald-800">{DAY_CLASS.Excellent[language]}</div>
            <div className="text-lg font-black text-emerald-950">{formatNumber(year.excellent)}</div>
          </div>
          <div className="p-2 rounded border border-teal-400 bg-teal-50">
            <div className="text-[9px] font-bold text-teal-800">{DAY_CLASS.Good[language]}</div>
            <div className="text-lg font-black text-teal-950">{formatNumber(year.good)}</div>
          </div>
          <div className="p-2 rounded border border-amber-400 bg-amber-50">
            <div className="text-[9px] font-bold text-amber-800">{DAY_CLASS.Average[language]}</div>
            <div className="text-lg font-black text-amber-950">{formatNumber(year.average)}</div>
          </div>
          <div className="p-2 rounded border border-orange-400 bg-orange-50">
            <div className="text-[9px] font-bold text-orange-800">{DAY_CLASS.Caution[language]}</div>
            <div className="text-lg font-black text-orange-950">{formatNumber(year.caution)}</div>
          </div>
          <div className="p-2 rounded border border-rose-400 bg-rose-50">
            <div className="text-[9px] font-bold text-rose-800">{DAY_CLASS.Avoid[language]}</div>
            <div className="text-lg font-black text-rose-950">{formatNumber(year.avoid)}</div>
          </div>
        </div>

        <div className="mt-2">
          <div className="book-subhead">{L('ତିନୋଟି ଶୁଭ: ପ୍ରଥମ ୬ ଦିନ', 'तीनों शुभ: पहले ६ दिन', 'All three good: the first 6 days')}</div>
          <div className="grid grid-cols-6 gap-1.5">
            {year.bestDays.slice(0, 6).map((bd) => (
              <div key={bd.dateStr} className="rounded border border-emerald-400 bg-emerald-50 px-1 py-1.5 text-center leading-tight">
                <div className="text-[10px] font-black text-emerald-950">{formatNumber(dateText(bd.dateStr, language))}</div>
                <div className="text-[8.2px] font-semibold text-emerald-900 mt-0.5">{TITHI_NAMES_TRILINGUAL[bd.tithiName]?.[language] ?? bd.tithiName}</div>
                <div className="text-[8.2px] font-semibold text-emerald-900">{tNakshatra(bd.nakshatra)}</div>
              </div>
            ))}
          </div>
        </div>
        {monthGroups.length > 0 && (
          <div className="mt-2">
            <div className="book-subhead">{L('ପ୍ରତି ମାସରେ ତିନୋଟି ଶୁଭ ଥିବା ଦିନ', 'हर महीने के तीनों शुभ वाले दिन', 'Days of each month with all three good')}</div>
            <div className="grid grid-cols-6 gap-1.5">
              {monthGroups.map(([ym, mDays]) => {
                const three = mDays.filter(d => d.rating === 'Excellent').length;
                const two = mDays.filter(d => d.rating === 'Good').length;
                const shortMo = MONTH_SHORT[language][Number(ym.slice(5, 7)) - 1];
                return (
                  <div key={ym} className="rounded border border-amber-300 bg-amber-50/50 px-1.5 py-1 text-center">
                    <div className="text-[8px] font-bold text-stone-600">{shortMo}</div>
                    <div className="text-[10.5px] font-black" style={{ color: '#047857' }}>{formatNumber(three)}</div>
                    <div className="text-[7.2px] text-emerald-800 font-semibold">{DAY_CLASS.Good[language]} {formatNumber(two)}</div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
        <YearScoreMap
          months={monthGroups}
          monthName={(ym) => {
            const [yy, mm] = ym.split('-').map(Number);
            return `${MONTH_LONG_NAMES[language][(mm || 1) - 1] ?? ym}${mode === 'full' ? ` ${formatNumber(String(yy).slice(2))}` : ''}`;
          }}
          ratingName={(r) => DAY_CLASS[r][language]}
          formatNumber={formatNumber}
          title={L('୩୬୫ ଦିନର ରଙ୍ଗ-ମାନଚିତ୍ର — ପ୍ରତି ଦିନ ଗୋଟିଏ ଘର', '३६५ दिन का रंग-नक्शा — हर दिन एक खाना', '365-day colour map — one square per day')}
        />
        <div className="book-note !mt-1.5">{formatNumber(DAY_COUNT_NOTE[language])}</div>
        <div className="mt-2" data-testid="kundali-year-dashas">
          <div className="book-subhead">{L('ଏହି ଦିନଗୁଡ଼ିକର ଦଶା: ମହା / ଅନ୍ତର / ପ୍ରତ୍ୟନ୍ତର', 'इन दिनों की दशा: महा / अंतर / प्रत्यंतर', 'Dashas of these days: Maha / Antar / Pratyantar')}</div>
          <div className="grid grid-cols-3 gap-x-3 gap-y-0.5 text-[9.4px]">
            {pratRuns(year.days).map((r) => (
              <div key={r.from} className="flex justify-between gap-2">
                <b>{[r.maha, r.antar, r.prat].map((g) => COMPACT_GRAHA[g][language]).join(' / ')}</b>
                <span>{formatNumber(dateText(r.from, language))}</span>
              </div>
            ))}
          </div>
          <div className="text-[8.4px] text-stone-600">{L('ତାରିଖ = ଆରମ୍ଭ; ପରଟି ଆରମ୍ଭ ହେଲେ ଆଗରଟି ଶେଷ', 'तारीख = शुरू; अगली शुरू होते ही पिछली पूरी', 'Date = start; one ends when the next begins')}</div>
        </div>
      </div>
    );

    sheetPages.push({
      id: 'varsha_summary',
      title: L('ବାର୍ଷିକ ସାରାଂଶ', 'वार्षिक सारांश', 'Year Summary'),
      body: varshaSummaryNode,
    });

    monthGroups.forEach(([ym, days]) => {
      // Even 2-half pagination eliminates 6-day orphan trailing sheets in both Portrait and Landscape
      const mid = Math.ceil(days.length / 2);
      const dayChunks = days.length > 16 ? [days.slice(0, mid), days.slice(mid)] : [days];
      dayChunks.forEach((sliceDays, partIdx) => {
        const partLabel = dayChunks.length > 1 ? ` (${formatNumber(partIdx + 1)}/${formatNumber(dayChunks.length)})` : '';
        const countOf = (r: keyof typeof DAY_CLASS) => sliceDays.filter(d => d.rating === r).length;
        const threeGoodDates = sliceDays.filter(d => d.rating === 'Excellent').map(d => formatNumber(`${d.dateStr.slice(8)}/${d.dateStr.slice(5, 7)}`)).join(', ');
        sheetPages.push({
          id: `month_${ym}_${partIdx}`,
          title: `${monthLabel(ym)}${partLabel}`,
          body: (
            <div>
              <ChapterHead graha="Chandra">{`${displayNativeName} — ${monthLabel(ym)}${partLabel}`}</ChapterHead>
              <table className="book-table book-days">
                <thead>
                  <tr>
                    <th style={{ width: '9%' }}>{L('ତାରିଖ', 'दिनांक', 'Date')}</th>
                    <th style={{ width: '15%' }}>{L('ତିଥି / ନକ୍ଷତ୍ର', 'तिथि / नक्षत्र', 'Tithi / nakshatra')}</th>
                    <th style={{ width: '15%' }}>{L('ଯୋଗ / କରଣ', 'योग / करण', 'Yoga / karana')}</th>
                    <th style={{ width: '13%' }}>{L('ଚନ୍ଦ୍ର ରାଶି', 'चंद्र राशि', 'Moon sign')}</th>
                    <th style={{ width: '14%', textAlign: 'center' }}>{L('କେତୋଟି ଶୁଭ', 'कितने शुभ', 'How many good')}</th>
                    <th>{L('କରଣୀୟ ଓ ବର୍ଜନୀୟ', 'क्या करें और क्या न करें', 'Do and avoid')}</th>
                  </tr>
                </thead>
                <tbody>
                  {sliceDays.map((d) => (
                    <tr key={d.dateStr}>
                      <td className="font-bold">
                        {formatNumber(`${d.dateStr.slice(8)}/${d.dateStr.slice(5, 7)}`)}
                        <div className="text-[7.2px] font-semibold">{WEEKDAY[language][d.weekday]}</div>
                      </td>
                      <td>
                        <div>{d.paksha === 'Shukla' ? L('ଶୁ', 'शु', 'S') : L('କୃ', 'कृ', 'K')} {TITHI_NAMES_TRILINGUAL[d.tithiName]?.[language] ?? d.tithiName}</div>
                        <div className="text-[7.2px] text-amber-900 font-semibold">{tNakshatra(d.nakshatra)}-{formatNumber(d.nakshatraPada)}</div>
                      </td>
                      <td>
                        <div>{(YOGA_MAP[d.yoga]?.[language] ?? d.yoga).replace(/ (ଯୋଗ|योग)$/, '')}</div>
                        <div className="text-[7.2px] text-stone-600 font-semibold">{KARANA_MAP[d.karana]?.[language] ?? d.karana}</div>
                      </td>
                      <td>
                        <div>{shortRashi(d.moonSign)}</div>
                        <div className="text-[7.2px] text-stone-600 font-semibold">{L('ଜନ୍ମ ଚନ୍ଦ୍ରରୁ', 'जन्म चंद्र से', 'from birth Moon')} {formatNumber(d.chandraHouse)}</div>
                      </td>
                      <td className="text-center">
                        <span className={DAY_PILL[d.rating]}>{DAY_CLASS[d.rating][language]}</span>
                        {dayMarks(d)}
                      </td>
                      <td>
                        <div><b style={{ color: '#047857' }}>✓</b> {formatNumber(d.whatToDo[language])}</div>
                        <div><b style={{ color: '#b91c1c' }}>✕</b> {formatNumber(d.whatToAvoid[language])}</div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="book-note !py-1 !px-2 !mt-1 text-[8px]" data-testid="kundali-month-dashas">
                <b>{L('ଦଶା ଓ ପରମ୍ପରାର ଉପାୟ:', 'दशा और परंपरा के उपाय:', 'Dasha and the custom named for it:')}</b>
                {pratRuns(sliceDays).map((r) => (
                  <div key={r.from}>
                    {formatNumber(`${r.from.slice(8)}/${r.from.slice(5, 7)}`)}{r.to !== r.from ? `–${formatNumber(`${r.to.slice(8)}/${r.to.slice(5, 7)}`)}` : ''}: <b>{[r.maha, r.antar, r.prat].map((g) => COMPACT_GRAHA[g][language]).join(' / ')}</b> • {r.remedy[language]}
                  </div>
                ))}
              </div>
              <div className="book-note !py-1 !px-2 !mt-1 text-[8px] flex flex-wrap items-center justify-between gap-2">
                <span>
                  <b>{L('ଏହି ଅର୍ଦ୍ଧ-ମାସ ସାରାଂଶ:', 'इस पखवाड़े का सारांश:', 'Half-Month Snapshot:')}</b>{' '}
                  {(Object.keys(DAY_CLASS) as (keyof typeof DAY_CLASS)[]).filter(r => countOf(r) > 0).map(r => `${DAY_CLASS[r][language]} ${formatNumber(countOf(r))}`).join(' • ')}
                </span>
                <span>
                  <b>{L('ତିନୋଟି ଶୁଭ ଥିବା ତାରିଖ:', 'तीनों शुभ वाली तारीखें:', 'All three good on:')}</b> {threeGoodDates || '—'}
                </span>
              </div>
            </div>
          ),
        });
      });
    });
  }

  // ============ FRONT COVER: a real book cover with the native's own sky ============
  {
    const coverPages = sheetPages.length + 1;
    const monthBars =
      mode === 'year'
        ? monthGroups.map(([ym, mDays]) => ({
            label: MONTH_SHORT[language][Number(ym.slice(5, 7)) - 1],
            days: mDays.filter((d) => d.rating === 'Excellent').length,
          })).map((m) => ({ ...m, shown: formatNumber(m.days) }))
        : undefined;
    sheetPages.unshift({
      id: 'front',
      title: L('ମୁଖ ପୃଷ୍ଠା', 'मुख पृष्ठ', 'Front cover'),
      body: (
        <KundaliPdfCover
        chartStyle={chartStyle}
        num={formatNumber}
          chartData={chartData}
          language={language}
          theme={pdfTheme}
          landscape={isLandscape}
          stateEn={birthStateEn}
          graha={(g) => COMPACT_GRAHA[g][language]}
          rashi={shortRashi}
          invocation={acharyaBrand?.tagline || L('ଓଁ ଶ୍ରୀ ଗଣେଶାୟ ନମଃ', 'ॐ श्री गणेशाय नमः', 'Om Shri Ganeshaya Namah')}
          brandName={acharyaBrand?.studioName || L('ଦିବ୍ୟଜ୍ୟୋତି', 'दिव्यज्योति', 'DivyaJyoti')}
          logoUrl={acharyaBrand?.logoDataUrl || brandLogoUrl}
          bookTitle={L('ଜନ୍ମ କୁଣ୍ଡଳୀ', 'जन्म कुण्डली', 'Janma Kundali')}
          editionTitle={
            mode === 'short'
              ? L('ସଂକ୍ଷିପ୍ତ ସଂସ୍କରଣ', 'संक्षिप्त संस्करण', 'Short Edition')
              : mode === 'year'
              ? L(`ବର୍ଷଫଳ ${formatNumber(selYear)}`, `वर्षफल ${formatNumber(selYear)}`, `Varshaphala ${selYear}`)
              : mode === 'maha'
              ? L('ମହା ଗ୍ରନ୍ଥ — ସ୍ରୋତ ସହ', 'महा ग्रंथ — स्रोत सहित', 'Great Book, with sources')
              : L('ସମ୍ପୂର୍ଣ୍ଣ ଜୀବନ ଗ୍ରନ୍ଥ', 'सम्पूर्ण जीवन ग्रंथ', 'Whole-Life Book')
          }
          name={displayNativeName}
          birthLine={`${L('ଜନ୍ମ', 'जन्म', 'Born')}: ${birthDateShown}${birthTimeFormatted ? ` • ${birthTimeFormatted}` : ''}`}
          placeLine={chartData.birthPlace}
          facts={[
            { label: L('ଲଗ୍ନ', 'लग्न', 'Lagna'), value: tRashi(chartData.ascendantSign) },
            { label: L('ଚନ୍ଦ୍ର ରାଶି', 'चन्द्र राशि', 'Moon'), value: tRashi(chartData.planets.Chandra.sign) },
            { label: L('ନକ୍ଷତ୍ର', 'नक्षत्र', 'Nakshatra'), value: `${tNakshatra(chartData.planets.Chandra.nakshatra)}-${formatNumber(chartData.planets.Chandra.pada)}` },
          ]}
          contentsTitle={L('ଏହି ପୁସ୍ତକରେ', 'इस पुस्तक में', 'In this book')}
          contents={tocItems}
          monthBars={monthBars}
          monthBarsTitle={L(`ସନ୍ ${formatNumber(selYear)} — ପ୍ରତି ମାସରେ ତାରା, ଚନ୍ଦ୍ର ଓ ତିଥି ତିନୋଟି ଶୁଭ ଥିବା ଦିନ`, `सन् ${formatNumber(selYear)} — हर महीने के वे दिन जब तारा, चंद्र और तिथि तीनों शुभ`, `${selYear} — days of each month when Tara, Moon and Tithi are all good`)}
          footerLeft={`${formatNumber(coverPages)} ${L('ପୃଷ୍ଠା', 'पृष्ठ', 'pages')}`}
          footerRight={`${L('ପ୍ରସ୍ତୁତ', 'तैयार', 'Made on')}: ${genDate}`}
        />
      ),
    });
  }

  const totalPages = sheetPages.length;
  if (mode === 'full') {
    const at = (...ids: string[]) => {
      const i = sheetPages.findIndex((pg) => ids.includes(pg.id));
      return i >= 0 ? i + 1 : null;
    };
    tocPageNumbers.splice(
      0,
      tocPageNumbers.length,
      at('toc_ch1'), at('ch2'), at('ch3'), at('ch4'), at('ch5'), at('ch5b'), at('ch6', 'ch6a', 'ch5_6'),
      at('ch7'), at('ch8_9'), at('ch8_9'), at('ch10', 'ch10_11'), at('ch11', 'ch10_11'), at('ch12_13'), at('ch12_13'),
      at('ch14a'), at('ch15'), at('ch16_17'), at('ch16_17'), at('varsha_summary'),
    );
  }

  if (mode === 'maha') {
    tocPageNumbers.splice(0, tocPageNumbers.length, ...MAHA_CONTENTS.map((c) => sheetPages.findIndex((pg) => pg.id === c.page) + 1 || null));
  }

  /** The great book says this beside its contents, where it is read first. */
  const jyotishDisclaimerNode = mode === 'maha' ? null : (
    <div className="book-disclaimer" data-disclaimer="jyotish">
      <b>{L('ସୂଚନା:', 'सूचना:', 'Please note:')}</b>{' '}
      {L(
        'ଏହି କୁଣ୍ଡଳୀ ରିପୋର୍ଟ ଲାହିରି ଚିତ୍ରପକ୍ଷ ଅୟନାଂଶ, ପରାଶରୀ ହୋରା, ତାଜିକ ଓ ଖଗୋଳୀୟ ଗଣିତୀୟ ସୂତ୍ର ଆଧାରରେ ପ୍ରସ୍ତୁତ। ଏହା କେବଳ ଶିକ୍ଷାଗତ, ଆଧ୍ୟାତ୍ମିକ ଓ ସାଂସ୍କୃତିକ ମାର୍ଗଦର୍ଶନ ନିମନ୍ତେ ଉଦ୍ଦିଷ୍ଟ — ଚିକିତ୍ସା, ଆଇନଗତ କିମ୍ବା ଆର୍ଥିକ ବିନିଯୋଗ ପରାମର୍ଶର ବିକଳ୍ପ ନୁହେଁ। ସଠିକ୍ ଜନ୍ମ ସମୟ ଓ ସ୍ଥାନର ସୂକ୍ଷ୍ମ ପରିବର୍ତ୍ତନ ଲଗ୍ନ-ଦଶାରେ ପ୍ରଭାବ ପକାଇପାରେ।',
        'यह कुण्डली रिपोर्ट लाहिरी चित्रपक्ष अयनांश, पाराशरी होरा, ताजिक व खगोलीय गणितीय सूत्रों पर आधारित है। यह केवल शैक्षणिक, आध्यात्मिक व सांस्कृतिक मार्गदर्शन हेतु है — चिकित्सा, कानूनी या वित्तीय निवेश सलाह का विकल्प नहीं है। जन्म समय या स्थान के सूक्ष्म अंतर से लग्न व दशा में परिवर्तन संभव है।',
        'This horoscope report is mathematically computed using Lahiri Chitra-Paksha sidereal ephemeris, classical Parashari Hora, and Tajika calculations for educational, spiritual, and cultural guidance only. It does not substitute licensed medical, legal, or financial advice, and exact birth time or location accuracy directly affects Lagna and Dasha timings.'
      )}
    </div>
  );

  return (
    <BookLookContext.Provider value={look}>
    <BookThemeContext.Provider value={pdfTheme}>
    <div className="space-y-4 w-full max-w-full overflow-x-hidden">
      {!hideHeader && (
        <div className="rounded-3xl border border-cosmic-gold/40 bg-cosmic-900/60 p-4 sm:p-6 print:hidden">
          <h3 className="text-base font-black text-slate-100 flex items-center gap-2">
            <Printer className="w-5 h-5 text-cosmic-gold" /> {editionLabel} ({formatNumber(totalPages)} {L('ପୃଷ୍ଠା', 'पृष्ठ', 'Pages')})
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            {L(
              'ପ୍ରତି ପୃଷ୍ଠା A4 କାଗଜ ପାଇଁ ପ୍ରସ୍ତୁତ, ଠିଆ ଓ ଆଡ଼ା ଉଭୟରେ।',
              'हर पृष्ठ A4 कागज़ के लिए बना है, खड़ा और आड़ा दोनों में।',
              'Every page is laid out for A4 paper, upright and wide.'
            )}
          </p>
        </div>
      )}

      <div ref={viewportRef} className={`kundali-scroll-viewport w-full max-w-full ${disableAutoViewportScale ? 'overflow-x-auto' : 'overflow-x-hidden'}`}>
        <div
          ref={sheetRef}
          data-kundali-theme={pdfTheme}
          style={!disableAutoViewportScale && screenScale < 0.999 ? { zoom: screenScale } : undefined}
          className={`kundali-report-sheet vedic-book kundali-print-sheet ${
            isLandscape ? 'kundali-orient-landscape-root' : ''
          } ${disableAutoViewportScale ? 'kundali-manual-zoom' : ''}`}
        >
          {sheetPages.map((pg, idx) => (
            <div
              key={pg.id}
              data-page-id={pg.id}
              data-book-title={pg.title}
              className={`kundali-sheet-page ${isLandscape ? 'kundali-orient-landscape' : ''}`}
            >
              <div className="kundali-page-border-frame">
                <div className="kundali-page-content-fit">
                  <div className="kundali-page-inner">
                    {pg.body}
                    {idx === totalPages - 1 && jyotishDisclaimerNode}
                  </div>
                </div>
                <div className="kundali-page-footer">
                  <span className="inline-flex items-center gap-1.5 flex-wrap">
                    <span>{brandFooterText} • {displayNativeName}</span>
                    <DivyaJyotiCoBrandStamp language={language} compact />
                  </span>
                  <span>
                    {L('ପୃଷ୍ଠା', 'पृष्ठ', 'Page')} {formatNumber(idx + 1)} / {formatNumber(totalPages)}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
    </BookThemeContext.Provider>
    </BookLookContext.Provider>
  );
};
