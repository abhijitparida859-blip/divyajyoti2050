// ============================================================================
//  PANCHANG BOOK — data for the page-turn "book" of one day (and its PDF)
//  Every value comes from the astronomical engine for the chosen date and city
//  (calculateOdiaCalendarDay → udaya / sunrise panchang), exactly as on the page:
//  5 limbs, Sun/Moon, Shubh-Ashubh, rules, Choghadiya, 24 Horas, 12 Lagnas,
//  12-Rashi Chandrabala, festivals and the two Gita verses of the day.
//  Nothing here is invented: this file only arranges and labels engine output.
// ============================================================================
import type { Language } from '../../localization/i18n';
import { timeRange } from '../../core/ui/timeRange';
import { DISHAS, dishashoolDirection } from '../../core/panjika/yatraDisha';
import { TITHI_FOOD_SOURCE } from '../../core/panjika/bookTexts';
import {
  getTarabalaChandrabalaI18n,
  getTithiFoodRestrictionI18n,
  type DynamicOdiaDayInfo,
} from '../../core/panjika/odia_calendar_engine';
import { calculatePanjika } from '../../core/panjika/panjika_engine';
import { addCivilDays, civilDate, formatIstClock } from '../../core/astronomy/istTime';
import { buildChoghadiyaClock, CHOGHADIYA_NAME_TR, CHOGHADIYA_QUALITY } from '../home/choghadiyaClock';
import { extraVratsOf } from '../../core/panjika/monthlyVrats';
import { TWELVE_RASHIS, computeDailyRashiReading, resolveRashiIndexFromKey } from '../../core/panjika/dailyRashiEngine';
import { formatGitaReference, getDailyGitaShloka, getSecondaryDailyGitaShloka } from '../../core/panjika/daily_gita_shlokas';
import { buildShubhAshubhItems, istMinutesToClock, type FestivalPreviewItem } from './PanjikaTodayCards';

type Tr = { or: string; hi: string; en: string };
const pick = (language: Language, t: Tr) => (language === 'or' ? t.or : language === 'hi' ? t.hi : t.en);

/** Weekday lords (Vaara adhipati) — classical, fixed for each weekday. */
export const VAARA_LORDS: Record<string, Tr> = {
  Ravivara: { or: 'ସୂର୍ଯ୍ୟ ଦେବ (ରବି)', hi: 'सूर्य देव (रवि)', en: 'Surya (Sun)' },
  Somavara: { or: 'ଚନ୍ଦ୍ର ଦେବ (ସୋମ)', hi: 'चंद्र देव (सोम)', en: 'Chandra (Moon)' },
  Mangalavara: { or: 'ମଙ୍ଗଳ ଦେବ (ଭୌମ)', hi: 'मंगल देव (भौम)', en: 'Mangala (Mars)' },
  Budhavara: { or: 'ବୁଧ ଦେବ (ସୌମ୍ୟ)', hi: 'बुध देव (सौम्य)', en: 'Budha (Mercury)' },
  Guruvara: { or: 'ବୃହସ୍ପତି (ଗୁରୁ)', hi: 'बृहस्पति (गुरु)', en: 'Brihaspati (Jupiter)' },
  Shukravara: { or: 'ଶୁକ୍ରାଚାର୍ଯ୍ୟ (ଭୃଗୁ)', hi: 'शुक्राचार्य (भृगु)', en: 'Shukra (Venus)' },
  Shanivara: { or: 'ଶନି ଦେବ (ସୌରି)', hi: 'शनि देव (सौरि)', en: 'Shani (Saturn)' },
};

/** Cover, contents, 12 chapters and the closing page. */
export const PANCHANG_BOOK_PAGE_COUNT = 15;

export type BookTone = 'good' | 'bad' | 'neutral' | 'info';

export interface BookRow {
  label: string;
  value: string;
  note?: string;
  tone?: BookTone;
}

export interface BookSection {
  title?: string;
  rows: BookRow[];
}

export type BookPageKind = 'cover' | 'contents' | 'sections' | 'wheel' | 'shloka' | 'back';

/** The day as a 24-hour wheel. All times are minutes after midnight (IST). */
export interface BookWheel {
  sunrise: number;
  sunset: number;
  slots: Array<{ name: string; from: number; to: number; tone: BookTone }>;
  spans: Array<{ label: string; window: string; from: number; to: number; tone: BookTone }>;
  labels: Record<'noon' | 'midnight' | 'sunrise' | 'sunset' | 'sunriseTime' | 'sunsetTime' | 'good' | 'info' | 'bad', string>;
}

export interface BookPage {
  id: string;
  kind: BookPageKind;
  /** Chapter title shown in the page header and in the contents list. */
  chapter: string;
  intro?: string;
  sections?: BookSection[];
  wheel?: BookWheel;
  shlokas?: Array<{ heading: string; sanskrit: string; meaning: string; reference: string }>;
  paragraphs?: string[];
}

export interface PanchangBookData {
  language: Language;
  title: string;
  dateLabel: string;
  weekdayLabel: string;
  placeLabel: string;
  regionalDateLine: string;
  paddhatiLabel: string;
  tithiLine: string;
  brandLine: string;
  pages: BookPage[];
  fileName: string;
}

export interface PanchangBookI18n {
  language: Language;
  t: (key: string) => string;
  tVaara: (v: string) => string;
  tNakshatra: (n: string) => string;
  tYoga: (y: string) => string;
  tKarana: (k: string) => string;
  tKaranaType: (type: 'chara' | 'sthira') => string;
  tTithiFromKey: (k: string) => string;
  tGraha: (g: string) => string;
  formatNumber: (n: number | string) => string;
  formatTime: (s: string) => string;
}

export interface PanchangBookInput {
  i18n: PanchangBookI18n;
  dayInfo: DynamicOdiaDayInfo;
  /** YYYY-MM-DD (IST civil date). */
  selectedDate: string;
  latitude: number;
  longitude: number;
  isOdishaState: boolean;
  isViewingToday: boolean;
  placeLabel: string;
  dateLabel: string;
  regionalDateLine: string;
  paddhatiLabel: string;
  /** Next festivals (scanned when the book opens); null while still loading. */
  upcoming?: FestivalPreviewItem[] | null;
}

/** Strips leading emoji / symbols from engine badges ("✨ श्रेष्ठ चंद्रबल" → "श्रेष्ठ चंद्रबल"). */
function plainText(s: string): string {
  return (s || '').replace(/^[^\p{L}\p{N}]+/u, '').trim();
}

function clip(s: string, max: number): string {
  const txt = (s || '').replace(/\s+/g, ' ').trim();
  return txt.length > max ? `${txt.slice(0, max - 1).trimEnd()}…` : txt;
}

export function buildPanchangBook(input: PanchangBookInput): PanchangBookData {
  const { i18n, dayInfo, selectedDate, latitude, longitude, isOdishaState, isViewingToday } = input;
  const { language, t, tVaara, tNakshatra, tYoga, tKarana, tKaranaType, tTithiFromKey, tGraha, formatNumber, formatTime } = i18n;
  const L = (or: string, hi: string, en: string) => pick(language, { or, hi, en });
  const p = dayInfo.panjika;
  const tri = (x?: Tr) => (x ? pick(language, x) : '');
  const nextDay = (flag?: boolean) => (flag ? L(' (ପରଦିନ)', ' (अगला दिन)', ' (+1 day)') : '');
  const durationStr = (x: { durationStrOr: string; durationStrHi: string; durationStrEn: string }) =>
    language === 'or' ? x.durationStrOr : language === 'hi' ? x.durationStrHi : x.durationStrEn;

  const weekdayLabel = tVaara(p.vaara);
  const pakshaLabel = p.tithi.paksha === 'Shukla' ? L('ଶୁକ୍ଳ ପକ୍ଷ', 'शुक्ल पक्ष', 'Shukla Paksha') : L('କୃଷ୍ଣ ପକ୍ଷ', 'कृष्ण पक्ष', 'Krishna Paksha');
  const lunarMonth = `${tri(dayInfo.lunarMonthName)}${dayInfo.isAdhikaMasa ? L(' (ଅଧିକ)', ' (अधिक)', ' (Adhika)') : ''}`;
  // tTithiFromKey already names the paksha ("कृष्ण पक्ष द्वादशी"); the month is added only
  // when the regional date line below it on the cover does not already show it.
  const tithiName = tTithiFromKey(p.tithi.nameKey);
  const monthName = tri(dayInfo.lunarMonthName);
  const tithiLine =
    monthName && (input.regionalDateLine || '').includes(monthName) ? tithiName : `${tithiName} · ${lunarMonth}`;
  const title = isViewingToday
    ? L('ଆଜିର ପାଞ୍ଜି', 'आज का पंचांग', "Today's Panchang")
    : L('ଦୈନିକ ପାଞ୍ଜି', 'दैनिक पंचांग', 'Daily Panchang');
  const brandLine = L('ଦିବ୍ୟଜ୍ୟୋତି ବୈଦିକ ପଞ୍ଚାଙ୍ଗ', 'दिव्यज्योति वैदिक पंचांग', 'DivyaJyoti Vedic Panchang');

  // ── 1. Five limbs + month & era ──
  const isBhadra = p.karana.nameKey === 'Vishti';
  /** "05:15 PM तक, उपरांत शुक्ल योग", the words in the order of each language, as for the Tithi. */
  const untilThen = (clock: string, next?: string) =>
    L(
      `${clock} ପର୍ଯ୍ୟନ୍ତ${next ? `, ତଦନ୍ତେ ${next}` : ''}`,
      `${clock} तक${next ? `, उपरांत ${next}` : ''}`,
      `Until ${clock}${next ? `, then ${next}` : ''}`
    );
  const limbs: BookRow[] = [
    {
      label: t('tithi'),
      value: tithiName,
      note: durationStr(dayInfo.tithiTiming),
    },
    {
      label: L('ବାର', 'वार', 'Vaara (weekday)'),
      value: weekdayLabel,
      note: `${L('ଅଧିପତି', 'अधिपति', 'Lord')}: ${tri(VAARA_LORDS[p.vaara] || VAARA_LORDS.Ravivara)}`,
    },
    {
      label: t('nakshatra'),
      value: `${tNakshatra(p.nakshatra.nameKey)} · ${t('pada_label')} ${formatNumber(p.nakshatra.pada)}`,
      note: `${t('ruler_label')}: ${tGraha(p.nakshatra.ruler)} · ${durationStr(dayInfo.nakshatraTiming)}`,
    },
    {
      label: t('yoga'),
      value: tYoga(p.yoga.nameKey),
      note: p.yoga.endTime
        ? untilThen(`${formatTime(p.yoga.endTime)}${nextDay(p.yoga.endTimeNextDay)}`, p.yoga.nextNameKey ? tYoga(p.yoga.nextNameKey) : undefined)
        : undefined,
    },
    {
      label: t('karana'),
      value: `${tKarana(p.karana.nameKey)} (${tKaranaType(p.karana.type)})${isBhadra ? ` · ${L('ଭଦ୍ରା', 'भद्रा', 'Bhadra')}` : ''}`,
      note: p.karana.endTime
        ? untilThen(`${formatTime(p.karana.endTime)}${nextDay(p.karana.endTimeNextDay)}`, p.karana.secondNameKey ? tKarana(p.karana.secondNameKey) : undefined)
        : undefined,
      tone: isBhadra ? 'bad' : undefined,
    },
  ];
  const rc = dayInfo.regionalCalendar;
  const monthEra: BookRow[] = [
    { label: L('ଚାନ୍ଦ୍ର ମାସ', 'चंद्र मास', 'Lunar month'), value: lunarMonth },
    { label: L('ପକ୍ଷ', 'पक्ष', 'Paksha'), value: pakshaLabel },
  ];
  if (isOdishaState) {
    monthEra.push({
      label: L('ଓଡ଼ିଆ ସୌର ତାରିଖ', 'ओड़िया सौर तिथि', 'Odia solar date'),
      value:
        language === 'or'
          ? `${dayInfo.odiaSolarMonth.nameOr} ${formatNumber(dayInfo.odiaSolarDay)} ଦିନ`
          : language === 'hi'
            ? `${dayInfo.odiaSolarMonth.nameHi} ${formatNumber(dayInfo.odiaSolarDay)}`
            : `${dayInfo.odiaSolarMonth.nameEn} day ${dayInfo.odiaSolarDay}`,
    });
  }
  // Odisha's own date is the row above already
  if (rc?.fullDateLine && !monthEra.some((r) => r.value.toLowerCase() === tri(rc.fullDateLine).toLowerCase())) {
    monthEra.push({ label: tri(rc.calendarName), value: tri(rc.fullDateLine) });
  }
  if (rc?.primaryEra) monthEra.push({ label: L('ସମ୍ବତ୍', 'संवत्', 'Era'), value: tri(rc.primaryEra) });
  // Tamil Nadu and Maharashtra name the Samvatsara in the era itself
  if (rc?.samvatsara && !(rc.primaryEra && tri(rc.primaryEra).includes(tri(rc.samvatsara)))) monthEra.push({ label: L('ସମ୍ବତ୍ସର', 'संवत्सर', 'Samvatsara'), value: tri(rc.samvatsara) });
  if (rc && Number.isFinite(rc.vikramSamvatYear)) {
    monthEra.push({
      label: L('ବିକ୍ରମ · ଶକ · କଳି', 'विक्रम · शक · कलि', 'Vikram · Shaka · Kali'),
      value: `${formatNumber(rc.vikramSamvatYear)} · ${formatNumber(rc.shakaSamvatYear)} · ${formatNumber(rc.kaliyugaYear)}`,
    });
  }

  // ── 2. Sun, Moon & season ──
  const moonrise = p.noMoonrise
    ? L('ଆଜି ଚନ୍ଦ୍ରୋଦୟ ନାହିଁ', 'आज चंद्रोदय नहीं', 'No moonrise today')
    : `${formatTime(p.moonrise)}${nextDay(p.moonriseNextDay)}`;
  const moonset = p.noMoonset || !p.moonset
    ? L('ଆଜି ଚନ୍ଦ୍ରାସ୍ତ ନାହିଁ', 'आज चंद्रास्त नहीं', 'No moonset today')
    : `${formatTime(p.moonset)}${nextDay(p.moonsetNextDay)}`;
  const sunMoon: BookRow[] = [
    { label: L('ସୂର୍ଯ୍ୟୋଦୟ', 'सूर्योदय', 'Sunrise'), value: formatTime(p.sunrise) },
    { label: L('ସୂର୍ଯ୍ୟାସ୍ତ', 'सूर्यास्त', 'Sunset'), value: formatTime(p.sunset) },
    { label: L('ଚନ୍ଦ୍ରୋଦୟ', 'चंद्रोदय', 'Moonrise'), value: moonrise },
    { label: L('ଚନ୍ଦ୍ରାସ୍ତ', 'चंद्रास्त', 'Moonset'), value: moonset },
  ];
  if (dayInfo.dinamana) {
    sunMoon.push({
      label: L('ଦିନମାନ', 'दिनमान', 'Day length'),
      value: language === 'or' ? dayInfo.dinamana.strOr : language === 'hi' ? dayInfo.dinamana.strHi : dayInfo.dinamana.strEn,
    });
  }
  if (dayInfo.ratrimana) {
    sunMoon.push({
      label: L('ରାତ୍ରିମାନ', 'रात्रिमान', 'Night length'),
      value: language === 'or' ? dayInfo.ratrimana.strOr : language === 'hi' ? dayInfo.ratrimana.strHi : dayInfo.ratrimana.strEn,
    });
  }
  const sr = dayInfo.suryaRashiInfo;
  const cr = dayInfo.chandraRashiInfo;
  const grahaRows: BookRow[] = [
    {
      label: L('ସୂର୍ଯ୍ୟ ରାଶି', 'सूर्य राशि', 'Sun sign'),
      value: language === 'or' ? `${sr.rashiOr} (${sr.degreesStrOr})` : language === 'hi' ? `${sr.rashiHi} (${formatNumber(sr.degreesStrEn)})` : `${sr.rashiEn} (${sr.degreesStrEn})`,
    },
    {
      label: L('ଚନ୍ଦ୍ର ରାଶି', 'चंद्र राशि', 'Moon sign'),
      value: language === 'or' ? `${cr.rashiOr} (${cr.degreesStrOr})` : language === 'hi' ? `${cr.rashiHi} (${formatNumber(cr.degreesStrEn)})` : `${cr.rashiEn} (${cr.degreesStrEn})`,
    },
    { label: L('ଋତୁ', 'ऋतु', 'Season'), value: tri(dayInfo.rituInfo) },
    {
      label: L('ଅୟନାଂଶ (ଲାହିଡ଼ୀ)', 'अयनांश (लाहिड़ी)', 'Ayanamsa (Lahiri)'),
      value: `${formatNumber(p.ayanamsa.toFixed(2))}°`,
    },
  ];

  // ── 3. Shubh / Ashubh ──
  const adv = dayInfo.advanceMuhurtas;
  const isAbhijitAuspicious = p.muhurtas.abhijit.isAuspicious !== false;
  const timing = buildShubhAshubhItems({ language, adv, mu: p.muhurtas, isAbhijitAuspicious, formatTime });
  const advWindow = (w?: { or: string; hi: string; en: string }) => (w ? pick(language, w) : '');
  const timingRows: BookRow[] = [];
  const brahma = adv?.brahmaMuhurta
    ? advWindow(adv.brahmaMuhurta)
    : timeRange(formatTime(p.muhurtas.brahmaMuhurta.start), formatTime(p.muhurtas.brahmaMuhurta.end));
  timingRows.push({ label: L('ବ୍ରହ୍ମ ମୁହୂର୍ତ୍ତ', 'ब्रह्म मुहूर्त', 'Brahma Muhurta'), value: brahma, tone: 'good' });
  for (const it of timing) {
    timingRows.push({ label: it.label, value: it.window, note: it.note, tone: it.tone === 'neutral' ? 'neutral' : it.tone });
  }
  if (adv?.godhuli) {
    timingRows.push({ label: L('ଗୋଧୂଳି ମୁହୂର୍ତ୍ତ', 'गोधूलि मुहूर्त', 'Godhuli Muhurta'), value: advWindow(adv.godhuli), tone: 'good' });
  }
  const belaRows: BookRow[] = [];
  if (isOdishaState) {
    const b = dayInfo.belas;
    const belaStr = (base: string, or?: string, hi?: string, en?: string) =>
      language === 'or' ? or || base : language === 'hi' ? hi || en || base : en || base;
    belaRows.push(
      { label: L('କାଳ ବେଳା', 'काल बेला', 'Kala Bela'), value: belaStr(b.kalaBela, b.kalaBelaOr, b.kalaBelaHi, b.kalaBelaEn), tone: 'bad' },
      { label: L('ବାର ବେଳା', 'वार बेला', 'Vara Bela'), value: belaStr(b.varaBela, b.varaBelaOr, b.varaBelaHi, b.varaBelaEn), tone: 'bad' }
    );
  }

  // ── 4. Travel, rules & strength of the day ──
  const dg = dayInfo.digashula;
  const tc = getTarabalaChandrabalaI18n(dayInfo, false);
  const ruleRows: BookRow[] = [
    {
      label: L('ଦିଗଶୂଳ', 'दिशाशूल', 'Disha Shool'),
      value: DISHAS[dishashoolDirection(dayInfo.weekdayIdx)].label[language],
      note: language === 'or' ? dg.remedyOr : language === 'hi' ? dg.remedyHi : dg.remedyEn,
      tone: 'bad',
    },
    { label: L('ଆହାର ନିୟମ', 'आहार नियम', 'Food rule'), value: pick(language, getTithiFoodRestrictionI18n(p.tithi.number)), note: pick(language, TITHI_FOOD_SOURCE) },
    { label: t('chandrabala_label'), value: pick(language, tc.chandrabala) },
    { label: t('tarabala_label'), value: pick(language, tc.tarabala) },
  ];

  // ── 5. Choghadiya (sunrise → next sunrise) ──
  const parts = selectedDate.split('-').map(Number);
  const civil = { year: parts[0], month: (parts[1] || 1) - 1, day: parts[2] || 1 };
  const next = addCivilDays(civil, 1);
  const prev = addCivilDays(civil, -1);
  const tomorrowSunrise = calculatePanjika(civilDate(next.year, next.month, next.day), latitude, longitude).sunrise;
  const yesterdaySunset = calculatePanjika(civilDate(prev.year, prev.month, prev.day), latitude, longitude).sunset;
  // The book is the printed-panchang view of the day: day = sunrise → sunset,
  // night = sunset → next sunrise. A "now" outside the app's 1900–2150 range keeps
  // the clock in that fixed (not live) mode, so the book never changes while it is open.
  const clock = buildChoghadiyaClock({
    panjika: p,
    tomorrowSunrise,
    yesterdaySunset,
    selectedDate,
    now: new Date(Date.UTC(2300, 0, 1)),
  });
  const choghadiyaTone = (name: string): BookTone => {
    const q = CHOGHADIYA_QUALITY[name];
    return q === 'good' ? 'good' : q === 'bad' ? 'bad' : 'info';
  };
  const choghadiyaRow = (s: { name: string; start: Date; end: Date }): BookRow => ({
    label: CHOGHADIYA_NAME_TR[s.name]?.[language] ?? s.name,
    value: timeRange(formatTime(formatIstClock(s.start)), formatTime(formatIstClock(s.end))),
    tone: choghadiyaTone(s.name),
  });

  // The same day as a wheel: these 16 Choghadiyas and the good / bad times listed before them
  const istMinutes = (d: Date) => Math.round((((d.getTime() / 60000 + 330) % 1440) + 1440) % 1440);
  const wheel: BookWheel | undefined =
    clock.daySlots.length && clock.nightSlots.length
      ? {
          sunrise: istMinutes(clock.daySlots[0].start),
          sunset: istMinutes(clock.nightSlots[0].start),
          slots: [...clock.daySlots, ...clock.nightSlots].map((s) => ({
            name: (CHOGHADIYA_NAME_TR[s.name]?.[language] ?? s.name).split(' ')[0],
            from: istMinutes(s.start),
            to: istMinutes(s.end),
            tone: choghadiyaTone(s.name),
          })),
          spans: timing.flatMap((it) =>
            it.startMin === undefined || it.endMin === undefined || it.tone === 'neutral'
              ? []
              : [{ label: it.label, window: it.window, from: it.startMin, to: it.endMin, tone: it.tone }]
          ),
          labels: {
            noon: L('ଦିନ ୧୨', 'दिन १२', '12 noon'),
            midnight: L('ରାତି ୧୨', 'रात १२', '12 night'),
            sunrise: L('ସୂର୍ଯ୍ୟୋଦୟ', 'सूर्योदय', 'Sunrise'),
            sunset: L('ସୂର୍ଯ୍ୟାସ୍ତ', 'सूर्यास्त', 'Sunset'),
            // Only the clock: "sunrise" and "sunset" already say morning or evening
            sunriseTime: formatTime(p.sunrise).split(' ')[0],
            sunsetTime: formatTime(p.sunset).split(' ')[0],
            good: L('ଶୁଭ', 'शुभ', 'Good'),
            info: L('ଯାତ୍ରା ପାଇଁ', 'यात्रा के लिए', 'For travel'),
            bad: L('ବର୍ଜନୀୟ', 'वर्जित', 'Avoid'),
          },
        }
      : undefined;

  // ── 6. Horas ──
  const horaNature: Record<'shubh' | 'ashubh' | 'sam', { label: string; tone: BookTone }> = {
    shubh: { label: L('ଶୁଭ', 'शुभ', 'Good'), tone: 'good' },
    ashubh: { label: L('ଅଶୁଭ', 'अशुभ', 'Avoid'), tone: 'bad' },
    sam: { label: L('ସାଧାରଣ', 'सामान्य', 'Neutral'), tone: 'info' },
  };
  const horas = dayInfo.planetaryHoras ?? [];
  const horaRow = (h: (typeof horas)[number]): BookRow => ({
    label: `${language === 'or' ? h.planetNameOr : language === 'hi' ? h.planetNameHi : h.planetNameEn} · ${horaNature[h.nature].label}`,
    value: timeRange(formatTime(istMinutesToClock(h.startMinutes)), formatTime(istMinutesToClock(h.endMinutes))),
    tone: horaNature[h.nature].tone,
  });

  // ── 7. Lagnas ──
  const lagnaNature: Record<'chara' | 'sthira' | 'dwiswabhava', string> = {
    chara: L('ଚର', 'चर', 'Movable'),
    sthira: L('ସ୍ଥିର', 'स्थिर', 'Fixed'),
    dwiswabhava: L('ଦ୍ୱିସ୍ୱଭାବ', 'द्विस्वभाव', 'Dual'),
  };
  const lagnaRows: BookRow[] = (dayInfo.dailyLagnas ?? []).map((l) => {
    const h = Math.floor(l.durationMinutes / 60);
    const m = Math.round(l.durationMinutes % 60);
    const dur = h === 0 ? L(`${formatNumber(m)} ମି`, `${formatNumber(m)} मि`, `${m} min`) : L(`${formatNumber(h)} ଘଣ୍ଟା ${formatNumber(m)} ମି`, `${formatNumber(h)} घं ${formatNumber(m)} मि`, `${h} h ${m} min`);
    const lord = language === 'or' ? l.lordOr : language === 'hi' ? l.lordHi : l.lordEn;
    return {
      label: `${TWELVE_RASHIS[l.rashiIdx]?.name[language] ?? l.rashiNameEn} · ${lagnaNature[l.nature]}`,
      value: timeRange(formatTime(istMinutesToClock(l.startMinutes)), formatTime(istMinutesToClock(l.endMinutes))),
      note: `${L('ସ୍ୱାମୀ', 'स्वामी', 'Lord')}: ${lord} · ${dur}`,
      tone: l.nature === 'sthira' ? 'good' : undefined,
    };
  });

  // ── 8. Rashifal: Chandrabala of all 12 Rashis at sunrise ──
  const moonIdx = resolveRashiIndexFromKey(cr.rashiEn);
  const ghata = dayInfo.ghataChakra;
  const rashiRows: BookRow[] = TWELVE_RASHIS.map((r) => {
    const reading = computeDailyRashiReading(r.index, moonIdx, {
      isGhataVara: Boolean(ghata?.[r.index]?.isGhataVara),
      isGhataTithi: Boolean(ghata?.[r.index]?.isGhataTithi),
    });
    return {
      label: r.name[language],
      value: reading.statusBadge[language],
      // A Ghata day lowers a good sign to "average": say why, or it argues with the Chandrabala list
      note: reading.ghataNote
        ? `${reading.headline[language]} · ${L('ଘାତ ବାର/ତିଥି', 'घात वार/तिथि', 'Ghata day')}`
        : reading.headline[language],
      tone: reading.tone === 'shubha' ? 'good' : reading.tone === 'caution' ? 'bad' : 'info',
    };
  });

  // ── 9. Festivals ──
  const todayFest: BookRow[] = (dayInfo.festivals || []).map((f) => ({
    label: language === 'or' ? f.nameOr : language === 'hi' ? f.nameHi || f.nameEn : f.nameEn,
    value: f.isGovernmentHoliday ? L('ଛୁଟି', 'अवकाश', 'Holiday') : '',
    note: clip(language === 'or' ? f.descriptionOr : language === 'hi' ? f.descriptionHi || f.descriptionEn : f.descriptionEn, 200),
    tone: 'good',
  }));
  for (const v of extraVratsOf(dayInfo, latitude, longitude)) {
    todayFest.push({ label: v.name[language], value: '', note: v.note[language], tone: 'good' });
  }
  const upcomingRows: BookRow[] = (input.upcoming || []).map((f) => ({
    label: f.title,
    value: f.dateLabel,
    note:
      f.daysAway === 1 && isViewingToday
        ? L('କାଲି', 'कल', 'Tomorrow')
        : L(`${formatNumber(f.daysAway)} ଦିନ ପରେ`, `${formatNumber(f.daysAway)} दिन बाद`, `in ${f.daysAway} ${f.daysAway === 1 ? 'day' : 'days'}`),
    tone: f.isHoliday ? 'good' : undefined,
  }));

  // ── 10. Gita verses ──
  const verse = (s: ReturnType<typeof getDailyGitaShloka>, heading: string) => ({
    heading,
    sanskrit: language === 'or' ? s.saOr : language === 'hi' ? s.saHi : s.saEn,
    meaning: language === 'or' ? s.meaningOr : language === 'hi' ? s.meaningHi : s.meaningEn,
    reference: formatGitaReference(s, language, formatNumber),
  });

  const latLon = `${formatNumber(Math.abs(latitude).toFixed(2))}° ${latitude >= 0 ? L('ଉ', 'उ', 'N') : L('ଦ', 'द', 'S')}, ${formatNumber(
    Math.abs(longitude).toFixed(2)
  )}° ${longitude >= 0 ? L('ପୂ', 'पू', 'E') : L('ପ', 'प', 'W')}`;

  const pages: BookPage[] = [
    { id: 'cover', kind: 'cover', chapter: L('ମୁଖପୃଷ୍ଠା', 'मुखपृष्ठ', 'Cover') },
    { id: 'contents', kind: 'contents', chapter: L('ସୂଚୀପତ୍ର', 'अनुक्रमणिका', 'Contents') },
    {
      id: 'limbs',
      kind: 'sections',
      chapter: L('ପଞ୍ଚାଙ୍ଗର ପାଞ୍ଚ ଅଙ୍ଗ', 'पंचांग के पाँच अंग', 'The five limbs'),
      intro: L(
        'ସୂର୍ଯ୍ୟୋଦୟ ସମୟର ତିଥି, ବାର, ନକ୍ଷତ୍ର, ଯୋଗ ଓ କରଣ — ସମାପ୍ତି ସମୟ ସହିତ।',
        'सूर्योदय के समय की तिथि, वार, नक्षत्र, योग व करण — समाप्ति समय सहित।',
        'Tithi, weekday, Nakshatra, Yoga and Karana at sunrise, with their end times.'
      ),
      sections: [{ rows: limbs }, { title: L('ମାସ ଓ ସମ୍ବତ୍', 'मास व संवत्', 'Month & era'), rows: monthEra }],
    },
    {
      id: 'sun-moon',
      kind: 'sections',
      chapter: L('ସୂର୍ଯ୍ୟ, ଚନ୍ଦ୍ର ଓ ଋତୁ', 'सूर्य, चंद्र व ऋतु', 'Sun, Moon & season'),
      sections: [{ rows: sunMoon }, { title: L('ଗ୍ରହ ସ୍ଥିତି', 'ग्रह स्थिति', 'Positions at sunrise'), rows: grahaRows }],
    },
    {
      id: 'timings',
      kind: 'sections',
      chapter: L('ଶୁଭ ଓ ଅଶୁଭ ସମୟ', 'शुभ व अशुभ समय', 'Good & bad times'),
      intro: L(
        'ଶୁଭ ସମୟରେ ନୂଆ କାମ ଆରମ୍ଭ କରନ୍ତୁ; ରାହୁ କାଳ, ଯମଗଣ୍ଡ ଓ ଗୁଳିକରେ ନୂଆ ଆରମ୍ଭ ବର୍ଜନ କରନ୍ତୁ।',
        'शुभ समय में नया काम शुरू करें; राहु काल, यमगण्ड व गुलिक में नई शुरुआत न करें।',
        'Start new work in the good windows; avoid new beginnings in Rahu Kaal, Yamaganda and Gulika.'
      ),
      sections: belaRows.length
        ? [{ rows: timingRows }, { title: L('ଓଡ଼ିଆ ବେଳା', 'ओड़िया बेला', 'Odia Belas'), rows: belaRows }]
        : [{ rows: timingRows }],
    },
    {
      id: 'day-wheel',
      kind: 'wheel',
      chapter: L('ଦିନର ରଙ୍ଗ-ଚକ୍ର', 'दिन का रंग-चक्र', 'The day in colour'),
      intro: L(
        'ଗୋଲ ଘଣ୍ଟା: ଉପରେ ଦିନ ୧୨ଟା, ତଳେ ରାତି ୧୨ଟା। ମଝି ପଟିରେ ଚୌଘଡ଼ିଆ, ବାହାର ପଟିରେ ନମ୍ବର ଥିବା ସମୟ।',
        'गोल घड़ी: ऊपर दिन के १२, नीचे रात के १२। बीच की पट्टी में चौघड़िया, बाहर की पट्टी में नंबर वाले समय।',
        'A 24-hour clock: noon on top, midnight below. The ring shows the Choghadiyas, the numbers outside the times listed here.'
      ),
      wheel,
    },
    {
      id: 'rules',
      kind: 'sections',
      chapter: L('ଯାତ୍ରା, ନିୟମ ଓ ବଳ', 'यात्रा, नियम व बल', 'Travel, rules & strength'),
      sections: [{ rows: ruleRows }],
    },
    {
      id: 'choghadiya',
      kind: 'sections',
      chapter: L('ଚୌଘଡ଼ିଆ', 'चौघड़िया', 'Choghadiya'),
      intro: L(
        'ଅମୃତ, ଶୁଭ ଓ ଲାଭ ଶୁଭ; ଚଳ ଯାତ୍ରା ପାଇଁ; ଉଦ୍ବେଗ, ରୋଗ ଓ କାଳ ବର୍ଜନୀୟ।',
        'अमृत, शुभ व लाभ शुभ; चल यात्रा के लिए; उद्वेग, रोग व काल वर्जित।',
        'Amrit, Shubh and Labh are good; Chal suits travel; avoid Udveg, Rog and Kaal.'
      ),
      sections: [
        { title: L('ଦିବା ଚୌଘଡ଼ିଆ', 'दिन का चौघड़िया', 'Day Choghadiya'), rows: clock.daySlots.map(choghadiyaRow) },
        { title: L('ରାତ୍ରି ଚୌଘଡ଼ିଆ', 'रात का चौघड़िया', 'Night Choghadiya'), rows: clock.nightSlots.map(choghadiyaRow) },
      ],
    },
    {
      id: 'hora-day',
      kind: 'sections',
      chapter: L('ଦିବା ହୋରା', 'दिन की होरा', 'Day Horas'),
      intro: L(
        'ସୂର୍ଯ୍ୟୋଦୟରୁ ପ୍ରତି ଘଣ୍ଟାର ଅଧିପତି ଗ୍ରହ। ଶୁଭ ଗ୍ରହର ହୋରାରେ କାମ ଆରମ୍ଭ କରନ୍ତୁ।',
        'सूर्योदय से हर घंटे का स्वामी ग्रह। शुभ ग्रह की होरा में काम शुरू करें।',
        'The ruling planet of each hour from sunrise. Start work in a good planet’s Hora.'
      ),
      sections: [{ rows: horas.filter((h) => h.period === 'day').map(horaRow) }],
    },
    {
      id: 'hora-night',
      kind: 'sections',
      chapter: L('ରାତ୍ରି ହୋରା', 'रात की होरा', 'Night Horas'),
      sections: [{ rows: horas.filter((h) => h.period === 'night').map(horaRow) }],
    },
    {
      id: 'lagna',
      kind: 'sections',
      chapter: L('ଲଗ୍ନ ସାରଣୀ', 'लग्न सारणी', 'Lagna table'),
      intro: L(
        'ସୂର୍ଯ୍ୟୋଦୟରୁ ପରଦିନ ସୂର୍ଯ୍ୟୋଦୟ ପର୍ଯ୍ୟନ୍ତ ଉଦୟ ହେଉଥିବା ଲଗ୍ନ। ସ୍ଥିର ଲଗ୍ନ ବିବାହ ଓ ଗୃହପ୍ରବେଶ ପାଇଁ ଶ୍ରେଷ୍ଠ।',
        'सूर्योदय से अगले सूर्योदय तक उदय होने वाले लग्न। स्थिर लग्न विवाह व गृह प्रवेश के लिए श्रेष्ठ।',
        'The rising signs from sunrise to the next sunrise. Fixed Lagnas are best for marriage and housewarming.'
      ),
      sections: [{ rows: lagnaRows }],
    },
    {
      id: 'rashifal',
      kind: 'sections',
      chapter: L('୧୨ ରାଶିର ଚନ୍ଦ୍ରବଳ', '१२ राशियों का चंद्रबल', 'Chandrabala of the 12 Rashis'),
      intro: L(
        `ସୂର୍ଯ୍ୟୋଦୟ ସମୟରେ ଚନ୍ଦ୍ର ${cr.rashiOr} ରାଶିରେ — ଆପଣଙ୍କ ରାଶିରୁ ଚନ୍ଦ୍ରଙ୍କ ସ୍ଥାନ ଅନୁସାରେ ଦିନର ଫଳ।`,
        `सूर्योदय के समय चंद्र ${cr.rashiHi} राशि में — आपकी राशि से चंद्र के स्थान के अनुसार दिन का फल।`,
        `At sunrise the Moon is in ${cr.rashiEn} — the day's outlook from the Moon's house counted from your Rashi.`
      ),
      sections: [{ rows: rashiRows }],
    },
    {
      id: 'festivals',
      kind: 'sections',
      chapter: L('ପର୍ବ ଓ ବ୍ରତ', 'पर्व व व्रत', 'Festivals & vrats'),
      sections: [
        {
          title: isViewingToday ? L('ଆଜି', 'आज', 'Today') : L('ଏହି ଦିନ', 'इस दिन', 'On this day'),
          rows: todayFest.length
            ? todayFest
            : [{ label: L('କୌଣସି ପ୍ରମୁଖ ପର୍ବ ନାହିଁ', 'कोई प्रमुख पर्व नहीं', 'No major festival'), value: '' }],
        },
        ...(upcomingRows.length ? [{ title: L('ଆଗାମୀ ପର୍ବ ଓ ବ୍ରତ', 'आगामी पर्व व व्रत', 'Coming festivals & vrats'), rows: upcomingRows }] : []),
      ],
    },
    {
      id: 'gita',
      kind: 'shloka',
      chapter: L('ଗୀତା ଶ୍ଳୋକ', 'गीता श्लोक', 'Gita verses'),
      shlokas: [
        verse(getDailyGitaShloka(selectedDate), L('ଆଜିର ଶ୍ଳୋକ', 'आज का श्लोक', 'Verse of the day')),
        verse(getSecondaryDailyGitaShloka(selectedDate), L('ଦ୍ୱିତୀୟ ଶ୍ଳୋକ', 'दूसरा श्लोक', 'Second verse')),
      ],
    },
    {
      id: 'back',
      kind: 'back',
      chapter: L('ଗଣନା ଓ ସୂଚନା', 'गणना व सूचना', 'Method & note'),
      paragraphs: [
        L(
          `ଏହି ପାଞ୍ଜି ${input.placeLabel} (${latLon}) ପାଇଁ ଚିତ୍ରାପକ୍ଷ ଲାହିଡ଼ୀ ଅୟନାଂଶ ଓ ପ୍ରକୃତ ସୂର୍ଯ୍ୟୋଦୟରୁ ଗଣିତ। ପରମ୍ପରା: ${input.paddhatiLabel}।`,
          `यह पंचांग ${input.placeLabel} (${latLon}) के लिए चित्रापक्ष लाहिड़ी अयनांश व वास्तविक सूर्योदय से गणित है। परंपरा: ${input.paddhatiLabel}।`,
          `Computed for ${input.placeLabel} (${latLon}) with Chitrapaksha Lahiri ayanamsa and the true local sunrise. Tradition: ${input.paddhatiLabel}.`
        ),
        L(
          'ଆଞ୍ଚଳିକ ପରମ୍ପରା (ଅମାନ୍ତ, ପୂର୍ଣ୍ଣିମାନ୍ତ ବା ସୌର) ଓ ଉଦୟ-ତିଥି ନିୟମ ଯୋଗୁଁ କିଛି ପର୍ବ-ବ୍ରତରେ ସ୍ଥାନୀୟ ଭିନ୍ନତା ରହିପାରେ। ବିବାହ, ଉପନୟନ, ଗୃହପ୍ରବେଶ ବା ଶ୍ରାଦ୍ଧ ପୂର୍ବରୁ ସ୍ଥାନୀୟ ପଣ୍ଡିତଙ୍କ ପରାମର୍ଶ ନିଅନ୍ତୁ।',
          'क्षेत्रीय परंपरा (अमांत, पूर्णिमांत या सौर) व उदया-तिथि नियमों के कारण कुछ पर्व-व्रतों में स्थानीय भिन्नता संभव है। विवाह, उपनयन, गृहप्रवेश या श्राद्ध से पहले स्थानीय आचार्य से परामर्श लें।',
          'Some festivals can differ locally between Amanta, Purnimanta and solar traditions and Udaya-tithi rules. Consult a local Acharya before marriage, upanayana, housewarming or shraddha.'
        ),
      ],
    },
  ];

  return {
    language,
    title,
    dateLabel: input.dateLabel,
    weekdayLabel,
    placeLabel: input.placeLabel,
    regionalDateLine: input.regionalDateLine,
    paddhatiLabel: input.paddhatiLabel,
    tithiLine,
    brandLine,
    pages,
    fileName: `DivyaJyoti_Panchang_${selectedDate}.pdf`,
  };
}
