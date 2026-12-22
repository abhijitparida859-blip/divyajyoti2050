// ============================================================================
//  DIVINE HERO SECTION — Aaj (Today) page hero, phone-first & theme-aware
//  • Sculpted 3D Vedic Kalachakra emblem (SacredHeroEmblem3D) + big Tithi
//  • 100% Live-Time Accurate Ephemeris (respecting user's selected city lat/lon)
//  • 4 Panchanga limbs, Sun/Moon timings, regional month & era, daily Gita shloka
//  • Uses dj-* theme tokens + rem text so all 5 themes & 4 text sizes apply
// ============================================================================
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Calendar,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  Moon,
  MoonStar,
  Orbit,
  Share2,
  Sparkles,
  Sun,
  Sunrise,
  Sunset,
  Zap,
} from 'lucide-react';
import { DayPanjika } from '../../types/panjika';
import { useI18n } from '../../localization/i18n';
import { NAKSHATRA_NAMES, TITHI_NAMES, calculatePanjika } from '../../core/panjika/panjika_engine';
import { formatIstClock, getIstCivilDateParts, getIstClockMinutes, istInstantFromMinutes } from '../../core/astronomy/istTime';
import { useVisibilitySafeInterval } from '../../core/perf/useFrameThrottle';
import { LimbProgressTile, istDaysBetween, limbUntilLabel } from './LimbProgressTile';
import { moonRashiSpanAt, sunriseInstant, vaaraSpanAt } from '../../core/panjika/dayLimbs';
import { MoonPhaseDisc, SunDayArc } from './SunMoonPicture';
import { SacredHeroEmblem3D } from './SacredHeroEmblem3D';
import { LiveSky } from './LiveSky';
import { TwinkleStars } from '../common/TwinkleStars';
import { SevaBadge } from '../layout/SevaIcons';
import { DetailScreen } from '../ui/DetailScreen';
import { FlowBook, type FlowItem } from '../book/FlowBook';
import { getStateSacredShrine } from '../../core/panjika/stateSacredShrines';
import type { PanjikaDetailId } from '../panjika/PanjikaMoreGrid';

export interface HeroDayInfo {
  panjika: DayPanjika;
  dayOfMonth: number;
}

const HERO_STARS: Array<{ x: string; y: string; s: number; d: string }> = [
  { x: '6%', y: '16%', s: 2, d: '0s' },
  { x: '15%', y: '72%', s: 2, d: '1.1s' },
  { x: '26%', y: '24%', s: 1.5, d: '1.8s' },
  { x: '38%', y: '11%', s: 2.5, d: '2.4s' },
  { x: '48%', y: '82%', s: 1.5, d: '0.5s' },
  { x: '61%', y: '15%', s: 2, d: '1.4s' },
  { x: '73%', y: '66%', s: 2, d: '2.7s' },
  { x: '84%', y: '22%', s: 2.5, d: '1.9s' },
  { x: '93%', y: '44%', s: 2, d: '0.7s' },
  { x: '90%', y: '12%', s: 1.5, d: '3.1s' },
];

interface Props {
  day: HeroDayInfo | null;
  language: 'or' | 'hi' | 'en';
  formatNumber: (n: number | string) => string;
  formatTime: (timeStr: string) => string;
  tithiLabel: string;
  nakshatraLabel: string;
  vaaraLabel: string;
  vaaraLordLabel?: string;
  greeting: string;
  formattedDateLabel?: string;
  odiaEraSubtitle?: string;
  shloka: string;
  shlokaVerse?: {
    sanskrit: string;
    meaning: string;
    reference: string;
  };
  festivals?: string[];
  tithiDurationStr?: string;
  latitude?: number;
  longitude?: number;
  odiaSolarLabel?: string;
  lunarMonthLabel?: string;
  chandraRashiLabel?: string;
  /** "until 09:12 PM, then Kumbha" — already localized. */
  chandraRashiUntil?: string;
  suryaRashiLabel?: string;
  isOdishaState?: boolean;
  stateEn?: string;
  regionalDateTitle?: string;
  regionalDateLabel?: string;
  regionalEraSubtitle?: string;
  /** Place the Panchang is computed for (shown as a quiet line; the city is changed from the app header). */
  locationBadgeLabel?: string;
  /** @deprecated City is now changed from the app header; kept for API compatibility. */
  onOpenLocation?: () => void;
  /** Opens the share-poster studio; `shlokaMode` says which Gita verse the user was reading. */
  onOpenSharePoster?: (shlokaMode: 'primary' | 'secondary') => void;
  syncedLivePanjika?: DayPanjika;
  syncedLiveNow?: Date;
  /** Card shown right under the hero (e.g. the live "Now" card). */
  nowSlot?: React.ReactNode;
  /** Panchang tradition chip, shown under the month/era line it decides. */
  paddhatiSlot?: React.ReactNode;
  /** Night length and season, shown under the Sun & Moon tiles. */
  nightLabel?: string;
  rituLabel?: string;
  /** Opens the 3D Moon view (link inside the Sun & Moon card). */
  onOpenMoon3D?: () => void;
  /** Second Gita verse of the day (shown as verse 2 of 2 in the Gita card). */
  secondaryShlokaVerse?: {
    sanskrit: string;
    meaning: string;
    reference: string;
  };
  /** Phones & tablets: only the first screen (live sky + Tithi, now, limbs); the rest opens as `detail`. */
  compact?: boolean;
  /** Compact: date bar on the sky, tiles under the limbs, English festival names (they dress the sky). */
  dateSlot?: React.ReactNode;
  tilesSlot?: React.ReactNode;
  festivalsEn?: readonly string[];
  /** Compact: the running night, sunset to sunrise (the ribbon of the Now card shows it), when it is night. */
  night?: { sunset: string; sunrise: string; preDawn: boolean };
  /** Compact: a window lies over the page, the sky holds still. */
  skyPaused?: boolean;
  /** Which topic is open on its own screen (compact only). */
  detail?: PanjikaDetailId | null;
  onOpenDetail?: (id: PanjikaDetailId) => void;
  onCloseDetail?: () => void;
  /** Cards shown after the Sun/Moon card and before the Gita shloka. */
  children?: React.ReactNode;
}

/** Strip leading emojis from greeting prop so we pair crisp text with Lucide vector icons */
function cleanGreetingText(raw: string): string {
  return raw.replace(/^[^\p{L}\p{N}]+/u, '').trim() || raw;
}

/** Key of the Tithi after `number` (1…30), in the engine's "Shukla Panchami" form. */
export function nextTithiKey(number: number): string {
  const next = (number % 30) + 1;
  const paksha = next <= 15 ? 'Shukla' : 'Krishna';
  return `${paksha} ${next === 30 ? 'Amavasya' : TITHI_NAMES[(next - 1) % 15]}`;
}

const cardCls = 'dj-gloss rounded-3xl border border-dj-line bg-dj-surface text-dj-text p-4 sm:p-5';

export const DivineHeroSection: React.FC<Props> = (p) => {
  const { day, language, formatNumber, formatTime } = p;
  const { tTithiFromKey, tNakshatra, tYoga, tKarana, tKaranaType, tGraha, tVaara, tRashi } = useI18n();
  const L = (orText: string, hiText: string, enText: string) =>
    language === 'or' ? orText : language === 'hi' ? hiText : enText;

  const lat = p.latitude ?? 19.8135;
  const lon = p.longitude ?? 85.8312;

  // Which Gita verse of the day is shown (1 = primary, 2 = secondary)
  const [shlokaIdx, setShlokaIdx] = useState<0 | 1>(0);
  useEffect(() => {
    setShlokaIdx(0);
  }, [day?.panjika?.date]);

  // Live clock ticker (pauses when tab is hidden, when viewing non-today dates, or when synced from parent)
  const [liveNow, setLiveNow] = useState<Date>(() => new Date());
  useEffect(() => {
    setLiveNow(new Date());
  }, [day?.panjika?.date, p.syncedLivePanjika]);
  const effectiveNow = p.syncedLivePanjika && p.syncedLiveNow ? p.syncedLiveNow : liveNow;
  const isTodayProp = useMemo(() => {
    const istParts = getIstCivilDateParts(effectiveNow);
    const todayIso = `${istParts.year}-${String(istParts.month + 1).padStart(2, '0')}-${String(istParts.day).padStart(2, '0')}`;
    return !day?.panjika?.date || day.panjika.date === todayIso;
  }, [day?.panjika?.date, effectiveNow]);

  useVisibilitySafeInterval(() => {
    setLiveNow(new Date());
  }, isTodayProp && !p.syncedLivePanjika ? 30000 : null);

  const parseClockMinutes = (s?: string): number | null => {
    if (!s) return null;
    const m = s.match(/(\d+):(\d+)\s*(AM|PM)/i);
    if (!m) return null;
    let h = parseInt(m[1], 10);
    const min = parseInt(m[2], 10);
    const ap = m[3].toUpperCase();
    if (ap === 'PM' && h !== 12) h += 12;
    if (ap === 'AM' && h === 12) h = 0;
    return h * 60 + min;
  };

  const sunriseMinVal = parseClockMinutes(day?.panjika?.sunrise) ?? 360;
  const sunsetMinVal = parseClockMinutes(day?.panjika?.sunset) ?? 1080;

  const liveAstro = useMemo(() => {
    const istParts = getIstCivilDateParts(effectiveNow);
    const todayIso = `${istParts.year}-${String(istParts.month + 1).padStart(2, '0')}-${String(istParts.day).padStart(2, '0')}`;
    const isViewingToday = !day?.panjika?.date || day.panjika.date === todayIso;
    const isPreDawn = isViewingToday && getIstClockMinutes(effectiveNow) < sunriseMinVal;
    const livePanjika = isViewingToday
      ? (p.syncedLivePanjika || calculatePanjika(effectiveNow, lat, lon))
      : day?.panjika;
    const liveIstTimeStr = formatIstClock(effectiveNow);
    const refPanjika = livePanjika || day?.panjika;
    return {
      isViewingToday,
      isPreDawn,
      livePanjika,
      liveIstTimeStr,
      liveTithiLabel: refPanjika ? tTithiFromKey(refPanjika.tithi.nameKey) : p.tithiLabel,
      liveNakshatraLabel: refPanjika ? tNakshatra(refPanjika.nakshatra.nameKey) : p.nakshatraLabel,
      liveYogaLabel: refPanjika ? tYoga(refPanjika.yoga.nameKey) : '—',
      liveKaranaLabel: refPanjika ? tKarana(refPanjika.karana.nameKey) : '—',
      hasTithiTransitioned:
        isViewingToday &&
        !!day?.panjika?.tithi?.nameKey &&
        !!livePanjika?.tithi?.nameKey &&
        livePanjika.tithi.nameKey !== day.panjika.tithi.nameKey,
      hasNakshatraTransitioned:
        isViewingToday &&
        !!day?.panjika?.nakshatra?.nameKey &&
        !!livePanjika?.nakshatra?.nameKey &&
        livePanjika.nakshatra.nameKey !== day.panjika.nakshatra.nameKey,
    };
  }, [effectiveNow, p.syncedLivePanjika, p.tithiLabel, p.nakshatraLabel, day, lat, lon, sunriseMinVal, tTithiFromKey, tNakshatra, tYoga, tKarana]);

  const activePanjika = liveAstro.isViewingToday ? liveAstro.livePanjika : day?.panjika;

  const sunTimes = useMemo(() => {
    if (!day) return null;
    const mrStr = day.panjika.moonrise || activePanjika?.moonrise;
    const msStr = day.panjika.moonset || activePanjika?.moonset;
    return {
      rise: formatTime(day.panjika.sunrise),
      set: formatTime(day.panjika.sunset),
      moonrise: formatTime(mrStr || ''),
      moonriseNextDay: Boolean(day.panjika.moonriseNextDay ?? activePanjika?.moonriseNextDay),
      noMoonrise: Boolean(day.panjika.noMoonrise ?? activePanjika?.noMoonrise),
      moonset: msStr ? formatTime(msStr) : undefined,
      moonsetNextDay: Boolean(day.panjika.moonsetNextDay ?? activePanjika?.moonsetNextDay),
    };
  }, [day, activePanjika, formatTime]);

  const dayLength = useMemo(() => {
    if (!day) return null;
    const r = parseClockMinutes(day.panjika.sunrise);
    const s = parseClockMinutes(day.panjika.sunset);
    if (r == null || s == null || s <= r) return null;
    const mins = s - r;
    const totalPalas = Math.ceil((mins / 24) * 60 - 0.5); // halves go to the night, so both add up to 60 Ghati
    const ghati = Math.floor(totalPalas / 60);
    const pala = totalPalas % 60;
    return { h: Math.floor(mins / 60), m: mins % 60, ghati, pala };
  }, [day]);

  const pakshaInfo = useMemo(() => {
    if (!activePanjika) return null;
    const isShukla = activePanjika.tithi.paksha === 'Shukla';
    const num = activePanjika.tithi.number;
    const stepInPaksha = ((num - 1) % 15) + 1;
    const label = L(
      isShukla ? 'ଶୁକ୍ଳ ପକ୍ଷ' : 'କୃଷ୍ଣ ପକ୍ଷ',
      isShukla ? 'शुक्ल पक्ष' : 'कृष्ण पक्ष',
      `${activePanjika.tithi.paksha} Paksha`
    );
    const rawPct = (activePanjika.moonPhase || 0) * 100;
    const illumPct =
      rawPct > 0.05 && rawPct < 10 ? rawPct.toFixed(1) : String(Math.round(rawPct));
    return { isShukla, num, stepInPaksha, label, illumPct };
  }, [activePanjika, language]);

  const displayedTithiLabel = liveAstro.isViewingToday ? liveAstro.liveTithiLabel : p.tithiLabel;
  const displayedNakshatraLabel = liveAstro.isViewingToday
    ? liveAstro.liveNakshatraLabel
    : p.nakshatraLabel;
  const displayedPada = activePanjika?.nakshatra?.pada ?? day?.panjika?.nakshatra?.pada ?? 1;
  const displayedYogaLabel = activePanjika ? tYoga(activePanjika.yoga.nameKey) : '—';
  const displayedKaranaLabel = activePanjika ? tKarana(activePanjika.karana.nameKey) : '—';
  const secondKaranaLabel = activePanjika?.karana?.secondNameKey
    ? tKarana(activePanjika.karana.secondNameKey)
    : undefined;
  const tileBase = {
    language,
    formatNumber,
    formatTime,
    nowMs: liveAstro.isViewingToday ? effectiveNow.getTime() : undefined,
  };
  // Vaara (sunrise to sunrise) and Chandra Rashi as running limbs: for today at this minute, for any
  // other date at that day's sunrise. Both come from the astronomy code (core/panjika/dayLimbs.ts).
  const refMs = useMemo(() => {
    if (liveAstro.isViewingToday || !day?.panjika?.date) return effectiveNow.getTime();
    const [y, m, d] = day.panjika.date.split('-').map(Number);
    return sunriseInstant(y, m - 1, d, lat, lon) + 60000;
  }, [liveAstro.isViewingToday, day?.panjika?.date, effectiveNow, lat, lon]);
  const vaaraSpan = useMemo(() => vaaraSpanAt(refMs, lat, lon), [refMs, lat, lon]);
  const moonSpan = useMemo(() => moonRashiSpanAt(refMs), [Math.floor(refMs / 60000)]);
  const spanUntil = (endAt: number): string | undefined => {
    if (liveAstro.isViewingToday) return undefined;
    const days = istDaysBetween(refMs, endAt);
    if (days < 2) return undefined;
    const t = formatTime(formatIstClock(new Date(endAt)));
    const dp = getIstCivilDateParts(new Date(endAt));
    const date = new Intl.DateTimeFormat(language === 'or' ? 'or-IN' : language === 'hi' ? 'hi-IN' : 'en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' })
      .format(new Date(Date.UTC(dp.year, dp.month, dp.day)));
    return L(`${formatNumber(date)} ${t} ପର୍ଯ୍ୟନ୍ତ`, `${formatNumber(date)} ${t} तक`, `until ${date}, ${t}`);
  };
  const spanTile = (s: { endAt: number; percentage: number }) => ({
    endAt: s.endAt,
    endTime: formatIstClock(new Date(s.endAt)),
    endTimeNextDay: istDaysBetween(refMs, s.endAt) >= 1,
    percentage: s.percentage,
    untilOverride: spanUntil(s.endAt),
  });
  const istMinNow = getIstClockMinutes(effectiveNow);
  // Real astronomical daytime check anchored to actual city Sunrise & Sunset
  const isDayHour = istMinNow >= sunriseMinVal && istMinNow < sunsetMinVal;

  const shownVerse = shlokaIdx === 1 && p.secondaryShlokaVerse ? p.secondaryShlokaVerse : p.shlokaVerse;

  const shareLabel = liveAstro.isViewingToday
    ? L('ଆଜିର ପଞ୍ଚାଙ୍ଗ ପଠାନ୍ତୁ', 'आज का पंचांग भेजें', "Share today's Panchang")
    : L('ଏହି ଦିନର ପଞ୍ଚାଙ୍ଗ ପଠାନ୍ତୁ', 'इस दिन का पंचांग भेजें', "Share this day's Panchang");

  // Month / era line under the Tithi (regional calendar aware, never leaks Odia text outside Odisha)
  const isOdisha = p.isOdishaState ?? true;
  const monthEraLine = [
    isOdisha ? p.lunarMonthLabel : p.regionalDateLabel || p.lunarMonthLabel,
    isOdisha ? p.odiaEraSubtitle : p.regionalEraSubtitle,
  ]
    .filter(Boolean)
    .join(' · ');

  // "Makara (Capricorn) (17° 18′)" -> name + degrees: only the last bracket holds the degrees
  const [, moonRashiName = p.chandraRashiLabel, moonRashiDegrees = ''] = (p.chandraRashiLabel || '').match(/^(.*) \(([^()]*)\)$/) || [];
  const limbTile = 'rounded-2xl bg-dj-surface-2 px-3 py-2.5 min-w-0';
  // flex-wrap + break-words: at "Extra large" text on 360px phones the badges and
  // "(+next day)" suffixes must wrap inside the tile instead of spilling past it.
  const limbLabel = 'flex flex-wrap items-center gap-1.5 text-xs font-semibold text-dj-muted';
  const limbSub = 'mt-0.5 text-xs text-dj-muted leading-snug break-words';

  const sceneRef = useRef<HTMLButtonElement | null>(null);

  const makeEmblem = (size?: 'large') => (
    <SacredHeroEmblem3D
      large={size === 'large'}
      isShukla={pakshaInfo?.isShukla ?? true}
      tithiNumber={pakshaInfo?.num ?? 1}
      language={language}
      isOdishaState={p.isOdishaState ?? true}
      stateEn={p.stateEn}
      selectedDate={day?.panjika?.date}
      sunriseMinutes={sunriseMinVal}
    />
  );
  const emblem = makeEmblem();

  const pakshaStrip = pakshaInfo && (
              <div
                data-testid="hero-paksha-strip"
                className={`${p.compact ? '' : 'mt-2 '}inline-flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 rounded-full border border-dj-line bg-dj-surface-2 px-3.5 py-1 text-xs font-semibold`}
              >
                <Moon className="w-3.5 h-3.5 text-dj-accent" aria-hidden="true" />
                <span>{pakshaInfo.label}</span>
                <span className="text-dj-muted">·</span>
                <span className="text-dj-muted">
                  {L(
                    `ଦିନ ${formatNumber(pakshaInfo.stepInPaksha)}/${formatNumber(15)}`,
                    `दिन ${formatNumber(pakshaInfo.stepInPaksha)}/${formatNumber(15)}`,
                    `Day ${pakshaInfo.stepInPaksha}/15`
                  )}
                </span>
                <span className="text-dj-muted">·</span>
                <span className="tabular-nums">
                  {L(
                    `ଚନ୍ଦ୍ର ଆଲୋକ ${formatNumber(pakshaInfo.illumPct)}%`,
                    `चंद्र प्रकाश ${formatNumber(pakshaInfo.illumPct)}%`,
                    `Moon ${pakshaInfo.illumPct}% lit`
                  )}
                </span>
              </div>
            );

  const sunriseNote = (name: string) =>
    liveAstro.isPreDawn
      ? L(`ଆସନ୍ତା ସୂର୍ଯ୍ୟୋଦୟରେ: ${name}`, `आने वाले सूर्योदय पर: ${name}`, `At the coming sunrise: ${name}`)
      : L(`ସୂର୍ଯ୍ୟୋଦୟରେ: ${name}`, `सूर्योदय पर: ${name}`, `At sunrise: ${name}`);
  const limbTiles = activePanjika
    ? [
        <LimbProgressTile
      key="vaara"
      {...tileBase}
      {...spanTile(vaaraSpan)}
      testId="hero-limb-vaara"
      icon={<Calendar className="w-3.5 h-3.5 shrink-0 text-dj-accent" aria-hidden="true" />}
      title={L('ବାର', 'वार', 'Vaara')}
      badge={
        liveAstro.isPreDawn ? (
          <span className="rounded-full bg-dj-bg px-1.5 py-0.5 text-[0.6875rem] font-semibold text-dj-muted whitespace-nowrap">
            {L('ଉଦୟ ପୂର୍ବ', 'उदय पूर्व', 'Pre-Sun')}
          </span>
        ) : undefined
      }
      value={tVaara(vaaraSpan.key)}
      note={p.vaaraLordLabel && !liveAstro.isPreDawn ? L(`ଅଧିପତି: ${p.vaaraLordLabel}`, `स्वामी: ${p.vaaraLordLabel}`, `Lord: ${p.vaaraLordLabel}`) : L('ସୂର୍ଯ୍ୟୋଦୟରୁ ସୂର୍ଯ୍ୟୋଦୟ', 'सूर्योदय से सूर्योदय', 'Sunrise to sunrise')}
      next={tVaara(vaaraSpan.nextKey)}
    />,
        <LimbProgressTile
      key="tithi"
      {...tileBase}
      {...activePanjika.tithi}
      testId="hero-limb-tithi"
      icon={<Moon className="w-3.5 h-3.5 shrink-0 text-dj-accent" aria-hidden="true" />}
      title={L('ତିଥି', 'तिथि', 'Tithi')}
      value={displayedTithiLabel}
      sunriseNote={liveAstro.hasTithiTransitioned ? sunriseNote(p.tithiLabel) : undefined}
      next={tTithiFromKey(nextTithiKey(activePanjika.tithi.number))}
    />,
        <LimbProgressTile
      key="nakshatra"
      {...tileBase}
      {...activePanjika.nakshatra}
      testId="hero-limb-nakshatra"
      icon={<Sparkles className="w-3.5 h-3.5 shrink-0 text-dj-accent" aria-hidden="true" />}
      title={L('ନକ୍ଷତ୍ର', 'नक्षत्र', 'Nakshatra')}
      value={displayedNakshatraLabel}
      note={`${L('ପାଦ', 'पाद', 'Pada')} ${formatNumber(displayedPada)} · ${L('ସ୍ୱାମୀ', 'स्वामी', 'Lord')} ${tGraha(activePanjika.nakshatra.ruler)}`}
      sunriseNote={liveAstro.hasNakshatraTransitioned ? sunriseNote(p.nakshatraLabel) : undefined}
      next={tNakshatra(NAKSHATRA_NAMES[activePanjika.nakshatra.number % 27])}
    />,
        <LimbProgressTile
      key="yoga"
      {...tileBase}
      {...activePanjika.yoga}
      testId="hero-limb-yoga"
      icon={<Orbit className="w-3.5 h-3.5 shrink-0 text-dj-accent" aria-hidden="true" />}
      title={L('ଯୋଗ', 'योग', 'Yoga')}
      value={displayedYogaLabel}
      note={L(
        `${formatNumber(27)} ଯୋଗରୁ ${formatNumber(activePanjika.yoga.number)} ନମ୍ବର`,
        `${formatNumber(27)} योगों में ${formatNumber(activePanjika.yoga.number)}वाँ`,
        `${activePanjika.yoga.number} of 27`
      )}
      next={activePanjika.yoga.nextNameKey ? tYoga(activePanjika.yoga.nextNameKey) : undefined}
    />,
        <LimbProgressTile
      key="karana"
      {...tileBase}
      {...activePanjika.karana}
      testId="hero-limb-karana"
      icon={<Zap className="w-3.5 h-3.5 shrink-0 text-dj-accent" aria-hidden="true" />}
      title={L('କରଣ', 'करण', 'Karana')}
      badge={
        activePanjika.karana.nameKey === 'Vishti' ? (
          <span className="rounded-full bg-dj-bad/15 px-1.5 py-0.5 text-[0.6875rem] font-semibold text-dj-bad whitespace-nowrap">
            ⚠️ {L('ଭଦ୍ରା', 'भद्रा', 'Bhadra')}
          </span>
        ) : undefined
      }
      value={displayedKaranaLabel}
      note={tKaranaType(activePanjika.karana.type)}
      next={secondKaranaLabel}
    />,
        ...(moonSpan ? [<LimbProgressTile
      key="moonrashi"
      {...tileBase}
      {...spanTile(moonSpan)}
      testId="hero-limb-moonrashi"
      icon={<MoonStar className="w-3.5 h-3.5 shrink-0 text-dj-accent" aria-hidden="true" />}
      title={L('ଚନ୍ଦ୍ର ରାଶି', 'चंद्र राशि', 'Moon sign')}
      value={tRashi(moonSpan.key)}
      note={L('ଚନ୍ଦ୍ର ଏହି ରାଶିରେ', 'चंद्रमा इस राशि में', 'The Moon is in this sign')}
      next={tRashi(moonSpan.nextKey)}
    />] : []),
      ]
    : [];
  const limbHelp = [
              [L('ତିଥି', 'तिथि', 'Tithi'), L('ଚନ୍ଦ୍ରଙ୍କ ଦିନ; ମାସରେ ୩୦ଟି। ପର୍ବ ଓ ବ୍ରତ ଏଥିରୁ ଠିକ୍ ହୁଏ।', 'चंद्रमा का दिन; महीने में ३०। पर्व और व्रत इसी से तय होते हैं।', 'The lunar day, 30 in a month. Festivals and vrats are fixed by it.')],
              [L('ବାର', 'वार', 'Vaara'), L('ସୂର୍ଯ୍ୟୋଦୟରୁ ପରଦିନ ସୂର୍ଯ୍ୟୋଦୟ ପର୍ଯ୍ୟନ୍ତ ସପ୍ତାହର ଦିନ।', 'सूर्योदय से अगले सूर्योदय तक सप्ताह का दिन।', 'The weekday, from one sunrise to the next.')],
              [L('ନକ୍ଷତ୍ର', 'नक्षत्र', 'Nakshatra'), L('ଚନ୍ଦ୍ର ଯେଉଁ ତାରା ସମୂହରେ ଅଛନ୍ତି; ୨୭ଟି। ନାମକରଣ ଓ ମୁହୂର୍ତ୍ତରେ ଦେଖାଯାଏ।', 'चंद्रमा जिस तारा-समूह में हैं; कुल २७। नामकरण और मुहूर्त में देखा जाता है।', 'The star group the Moon is in, 27 in all. Used for naming and muhurta.')],
              [L('ଯୋଗ', 'योग', 'Yoga'), L('ସୂର୍ଯ୍ୟ ଓ ଚନ୍ଦ୍ରଙ୍କ ସ୍ଥିତିର ଯୋଗଫଳ; ୨୭ଟି।', 'सूर्य और चंद्रमा की स्थिति का जोड़; कुल २७।', 'The sum of the places of the Sun and the Moon, 27 in all.')],
              [L('କରଣ', 'करण', 'Karana'), L('ଅଧା ତିଥି। ବିଷ୍ଟି କରଣକୁ ଭଦ୍ରା କହନ୍ତି; ସେଥିରେ ଶୁଭ କାମ ହୁଏ ନାହିଁ।', 'आधी तिथि। विष्टि करण को भद्रा कहते हैं; उसमें शुभ काम नहीं करते।', 'Half a Tithi. Vishti Karana is Bhadra, avoided for auspicious work.')],
            ];
  const limbsCard = (
      <section data-testid="hero-limbs-card" className={cardCls}>
        <h3 data-card-title="" className="text-base font-semibold mb-2.5 flex items-center gap-2">
          <SevaBadge id="calendar" />
          {L('ଆଜିର ପଞ୍ଚାଙ୍ଗ', 'पंचांग', 'Panchang')}
          <TwinkleStars seed={1} />
        </h3>
        {activePanjika && (
          <div className="grid grid-cols-1 min-[340px]:grid-cols-2 lg:grid-cols-3 gap-2">
            {limbTiles}
          </div>
        )}

        <details data-testid="hero-limbs-help" className="group mt-2.5 rounded-2xl border border-dj-line px-3 text-sm">
          <summary className="flex min-h-[2.75rem] items-center justify-between gap-2 font-semibold list-none [&::-webkit-details-marker]:hidden text-dj-accent cursor-pointer">
            {L('ଏହି ପାଞ୍ଚ ଅଙ୍ଗ କ’ଣ?', 'ये पाँच अंग क्या हैं?', 'What are these five limbs?')}
            <ChevronDown className="h-4 w-4 shrink-0 transition-transform group-open:rotate-180" aria-hidden="true" />
          </summary>
          <ul className="space-y-1.5 pb-3 text-dj-muted leading-snug">
            {limbHelp.map(([name, text]) => (
              <li key={name}>
                <span className="font-semibold text-dj-text">{name}:</span> {text}
              </li>
            ))}
          </ul>
        </details>
      </section>
  );

  const sunArc = sunTimes && (
    <>
      <SunDayArc
        sunriseMin={sunriseMinVal}
        sunsetMin={sunsetMinVal}
        nowMin={liveAstro.isViewingToday ? istMinNow : null}
        riseLabel={sunTimes.rise}
        setLabel={sunTimes.set}
        ariaLabel={L(
          `ସୂର୍ଯ୍ୟୋଦୟ ${sunTimes.rise}, ସୂର୍ଯ୍ୟାସ୍ତ ${sunTimes.set}`,
          `सूर्योदय ${sunTimes.rise}, सूर्यास्त ${sunTimes.set}`,
          `Sunrise ${sunTimes.rise}, sunset ${sunTimes.set}`
        )}
      />
    </>
  );
  const moonPhaseRow = sunTimes && (
    <>
      {pakshaInfo && (
        <div data-testid="hero-moon-phase" className="my-2 flex items-center gap-3 rounded-2xl bg-dj-surface-2 p-2.5">
          <MoonPhaseDisc
            illum={activePanjika?.moonPhase ?? 0}
            waxing={pakshaInfo.isShukla}
            ariaLabel={L(
              `ଚନ୍ଦ୍ର ଆଲୋକ ${formatNumber(pakshaInfo.illumPct)}%`,
              `चंद्र प्रकाश ${formatNumber(pakshaInfo.illumPct)}%`,
              `Moon ${pakshaInfo.illumPct}% lit`
            )}
          />
          <div className="min-w-0 leading-snug">
            <div className="text-base font-semibold break-words">{displayedTithiLabel}</div>
            <div className="text-sm text-dj-muted">
              {L(
                `ଚନ୍ଦ୍ର ${formatNumber(pakshaInfo.illumPct)}% ଆଲୋକିତ · ${pakshaInfo.isShukla ? 'ବଢ଼ୁଛନ୍ତି' : 'ଛୋଟ ହେଉଛନ୍ତି'}`,
                `चंद्रमा ${formatNumber(pakshaInfo.illumPct)}% प्रकाशित · ${pakshaInfo.isShukla ? 'बढ़ रहे हैं' : 'घट रहे हैं'}`,
                `Moon ${pakshaInfo.illumPct}% lit · ${pakshaInfo.isShukla ? 'waxing' : 'waning'}`
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
  const sunTiles = sunTimes && (
    <>
      <div className={limbTile}>
        <div className={limbLabel}>
          <Sunrise className="w-4 h-4 shrink-0 text-amber-500" aria-hidden="true" />
          <span>{L('ସୂର୍ଯ୍ୟୋଦୟ', 'सूर्योदय', 'Sunrise')}</span>
        </div>
        <div className="mt-1 text-lg font-semibold tabular-nums">{sunTimes.rise}</div>
        {p.suryaRashiLabel && <div className={`${limbSub} break-words`}>{p.suryaRashiLabel}</div>}
      </div>

      <div className={limbTile}>
        <div className={limbLabel}>
          <Sunset className="w-4 h-4 shrink-0 text-orange-500" aria-hidden="true" />
          <span>{L('ସୂର୍ଯ୍ୟାସ୍ତ', 'सूर्यास्त', 'Sunset')}</span>
        </div>
        <div className="mt-1 text-lg font-semibold tabular-nums">{sunTimes.set}</div>
      </div>
    </>
  );
  const moonTiles = sunTimes && (
    <>
      <div className={limbTile}>
        <div className={`${limbLabel} justify-between`}>
          <span className="flex items-center gap-1.5">
            <MoonStar className="w-4 h-4 shrink-0 text-sky-500" aria-hidden="true" />
            <span>{L('ଚନ୍ଦ୍ରୋଦୟ', 'चंद्रोदय', 'Moonrise')}</span>
          </span>
          {!sunTimes.noMoonrise && sunTimes.moonriseNextDay && (
            <span className="rounded-full bg-dj-bg px-1.5 py-0.5 text-[0.6875rem] font-semibold whitespace-nowrap">
              {L('+ ପରଦିନ', '+ अगला दिन', '+ Next Day')}
            </span>
          )}
        </div>
        <div className="mt-1 text-lg font-semibold tabular-nums">
          {sunTimes.noMoonrise ? L('ଚନ୍ଦ୍ରୋଦୟ ନାହିଁ', 'चंद्रोदय नहीं', 'No Rise') : sunTimes.moonrise}
        </div>
        <div className={`${limbSub} break-words`}>
          {sunTimes.noMoonrise
            ? sunTimes.moonrise
              ? `${sunTimes.moonrise} ${L('(+୧ଦ)', '(+१दि)', '(+1d)')}`
              : L('ପରଦିନ', 'अगला दिन', 'Next Day')
            : sunTimes.moonset
              ? `${L('ଚନ୍ଦ୍ରାସ୍ତ', 'चंद्रास्त', 'Set')}: ${sunTimes.moonset}${
                  sunTimes.moonsetNextDay ? L(' (+୧ଦ)', ' (+१दि)', ' (+1d)') : ''
                }`
              : ''}
        </div>
      </div>

      <div className={limbTile}>
        <div className={limbLabel}>
          <Moon className="w-4 h-4 shrink-0 text-dj-accent" aria-hidden="true" />
          <span>{L('ଚନ୍ଦ୍ର ରାଶି', 'चंद्र राशि', 'Moon Rashi')}</span>
        </div>
        <div className="mt-1 text-base font-semibold leading-snug break-words">
          {moonRashiName || '—'}
        </div>
        {moonRashiDegrees && (
          <div className={`${limbSub} tabular-nums`}>
            {moonRashiDegrees}
          </div>
        )}
        {p.chandraRashiUntil && <div data-testid="hero-moon-rashi-until" className={`${limbSub} tabular-nums`}>{p.chandraRashiUntil}</div>}
      </div>
    </>
  );
  const regionalDate = sunTimes && (
    <>
      {(() => {
        const regionalTitle = isOdisha
          ? L('ସୌର ମାସ ଓ ତାରିଖ', 'सौर मास व दिनांक', 'Solar Date')
          : p.regionalDateTitle;
        const regionalValue = isOdisha ? p.odiaSolarLabel : p.regionalDateLabel;
        if (!regionalTitle || !regionalValue || regionalValue === p.lunarMonthLabel) return null;
        return (
          <div
            data-testid="hero-regional-date"
            className="mt-2 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 rounded-2xl bg-dj-surface-2 px-3 py-2.5"
          >
            <span className="text-xs font-semibold text-dj-muted">{regionalTitle}</span>
            <span className="text-sm font-semibold">{regionalValue}</span>
          </div>
        );
      })()}
    </>
  );
  const sunMore = sunTimes && (
    <>
      <dl data-testid="hero-sun-more" className="mt-2 divide-y divide-dj-line rounded-2xl bg-dj-surface-2 px-3 text-sm">
        {[
          dayLength && {
            k: L('ଦିନମାନ', 'दिनमान', 'Day length'),
            v: L(
              `${formatNumber(dayLength.h)} ଘଣ୍ଟା ${formatNumber(dayLength.m)} ମିନିଟ୍ (${formatNumber(dayLength.ghati)} ଘଟୀ ${formatNumber(dayLength.pala)} ପଳ)`,
              `${formatNumber(dayLength.h)} घंटे ${formatNumber(dayLength.m)} मिनट (${formatNumber(dayLength.ghati)} घटी ${formatNumber(dayLength.pala)} पल)`,
              `${dayLength.h}h ${dayLength.m}m (${dayLength.ghati} Ghati ${dayLength.pala} Pala)`
            ),
          },
          p.nightLabel && { k: L('ରାତ୍ରିମାନ', 'रात्रिमान', 'Night length'), v: p.nightLabel },
          p.rituLabel && { k: L('ଋତୁ', 'ऋतु', 'Season'), v: p.rituLabel },
          activePanjika && {
            k: L('ଅୟନାଂଶ (ଲାହିଡ଼ୀ)', 'अयनांश (लाहिड़ी)', 'Ayanamsa (Lahiri)'),
            v: `${formatNumber(activePanjika.ayanamsa.toFixed(2))}°`,
          },
        ]
          .filter((r): r is { k: string; v: string } => Boolean(r))
          .map((r) => (
            <div key={r.k} className="flex flex-wrap items-baseline justify-between gap-x-3 py-2">
              <dt className="text-dj-muted">{r.k}</dt>
              <dd className="font-semibold">{r.v}</dd>
            </div>
          ))}
      </dl>
    </>
  );
  const sunMoonCard = sunTimes && (
        <section data-testid="hero-sun-moon-card" className={cardCls}>
          <div className="flex flex-wrap items-center justify-between gap-x-2 mb-1.5">
            <h3 data-card-title="" className="text-base font-semibold flex items-center gap-2">
              <SevaBadge id="lagna" />
              {L('ସୂର୍ଯ୍ୟ ଓ ଚନ୍ଦ୍ର', 'सूर्य व चंद्र', 'Sun & Moon')}
              <TwinkleStars seed={2} />
            </h3>
            {p.onOpenMoon3D && (
              <button
                type="button"
                data-testid="hero-open-moon-3d"
                onClick={p.onOpenMoon3D}
                className="shrink-0 inline-flex items-center gap-1 rounded-full px-3 min-h-[2.75rem] text-sm font-semibold text-dj-accent hover:bg-dj-surface-2 cursor-pointer active:scale-95"
              >
                <Orbit className="w-4 h-4" aria-hidden="true" />
                <span>{L('3D ଚନ୍ଦ୍ର ଦେଖନ୍ତୁ', '3D चंद्र देखें', 'See 3D Moon')}</span>
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>
          {sunArc}
          {moonPhaseRow}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
            {sunTiles}
            {moonTiles}
          </div>

          {/* Regional solar date (Odisha solar day / Bengali, Tamil, Malayalam … calendars) */}
          {regionalDate}
          {sunMore}
        </section>
      );

  const gitaCard = (
      <blockquote data-testid="hero-gita-shloka" className={`${cardCls} border-l-4 border-l-dj-accent`}>
        {shownVerse ? (
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-semibold text-dj-accent inline-flex items-center gap-2">
                {liveAstro.isViewingToday
                  ? L('ଆଜିର ଗୀତା ଶ୍ଳୋକ', 'आज का गीता श्लोक', "Today's Gita Shloka")
                  : L('ଦିବ୍ୟ ଗୀତା ଶ୍ଳୋକ', 'दिव्य गीता श्लोक', 'Sacred Gita Shloka')}
                <TwinkleStars seed={3} />
              </span>
              <span className="rounded-full bg-dj-surface-2 px-2.5 py-0.5 text-xs font-semibold text-dj-muted">
                {shownVerse.reference}
              </span>
            </div>
            <p className="whitespace-pre-line font-serif text-base leading-relaxed">{shownVerse.sanskrit}</p>
            <p className="text-sm italic leading-relaxed text-dj-muted">“{shownVerse.meaning}”</p>
            {p.shlokaVerse && p.secondaryShlokaVerse && (
              <div className="flex items-center justify-end gap-1 pt-1" data-testid="hero-gita-switch">
                <button
                  type="button"
                  data-testid="hero-gita-prev"
                  onClick={() => setShlokaIdx(0)}
                  disabled={shlokaIdx === 0}
                  aria-label={L('ପ୍ରଥମ ଶ୍ଳୋକ', 'पहला श्लोक', 'First verse')}
                  className="w-11 h-11 rounded-full flex items-center justify-center bg-dj-surface-2 text-dj-text disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer active:scale-95"
                >
                  <ChevronLeft className="w-5 h-5" aria-hidden="true" />
                </button>
                <span className="min-w-[3.5rem] text-center text-sm font-semibold tabular-nums text-dj-muted" aria-live="polite">
                  {formatNumber(shlokaIdx + 1)} / {formatNumber(2)}
                </span>
                <button
                  type="button"
                  data-testid="hero-gita-next"
                  onClick={() => setShlokaIdx(1)}
                  disabled={shlokaIdx === 1}
                  aria-label={L('ଦ୍ୱିତୀୟ ଶ୍ଳୋକ', 'दूसरा श्लोक', 'Second verse')}
                  className="w-11 h-11 rounded-full flex items-center justify-center bg-dj-surface-2 text-dj-text disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer active:scale-95"
                >
                  <ChevronRight className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        ) : (
          <p className="text-sm italic leading-relaxed">“{p.shloka}”</p>
        )}
      </blockquote>
  );

  const shareButton = p.onOpenSharePoster && (
        <button
          type="button"
          data-testid="hero-whatsapp-poster-btn"
          onClick={() => p.onOpenSharePoster?.(shlokaIdx === 1 && p.secondaryShlokaVerse ? 'secondary' : 'primary')}
          className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white px-5 min-h-[3.25rem] text-base font-semibold shadow-md cursor-pointer active:scale-[0.98] transition-colors"
        >
          <Share2 className="w-5 h-5" aria-hidden="true" />
          <span>{shareLabel}</span>
        </button>
      );

  // ═══ PHONES & TABLETS: first screen only; everything else opens on its own screen ═══
  if (p.compact) {
    const shrine = getStateSacredShrine(p.stateEn || (isOdisha ? 'Odisha' : 'Delhi'));
    const until = (limb?: { endTime?: string; endTimeNextDay?: boolean; endAt?: number }) =>
      limbUntilLabel(language, formatTime, limb, liveAstro.isViewingToday ? effectiveNow.getTime() : undefined);
    const cells: Array<{ id: string; title: string; value: string; note?: string; bad?: boolean; pct?: number }> = activePanjika
      ? [
          { id: 'nakshatra', title: L('ନକ୍ଷତ୍ର', 'नक्षत्र', 'Nakshatra'), value: displayedNakshatraLabel, note: until(activePanjika.nakshatra), pct: activePanjika.nakshatra.percentage },
          { id: 'yoga', title: L('ଯୋଗ', 'योग', 'Yoga'), value: displayedYogaLabel, note: until(activePanjika.yoga), pct: activePanjika.yoga.percentage },
          {
            id: 'karana',
            title: L('କରଣ', 'करण', 'Karana'),
            value: displayedKaranaLabel,
            note: until(activePanjika.karana),
            bad: activePanjika.karana.nameKey === 'Vishti',
            pct: activePanjika.karana.percentage,
          },
        ]
      : [];
    const open = (id: PanjikaDetailId) => () => p.onOpenDetail?.(id);
    // The full Panchang is read as a small book: limbs, Sun and Moon, and what the five limbs are
    const fullTitle: Record<string, [string, string]> = {
      limbs: [L('ପଞ୍ଚାଙ୍ଗ', 'पंचांग', 'Panchang'), L('ପଞ୍ଚାଙ୍ଗ', 'पंचांग', 'Panchang')],
      sun: [L('ସୂର୍ଯ୍ୟ ଓ ଚନ୍ଦ୍ର', 'सूर्य व चंद्र', 'Sun & Moon'), L('ସୂର୍ଯ୍ୟ ଓ ଚନ୍ଦ୍ର', 'सूर्य व चंद्र', 'Sun & Moon')],
      help: [L('ଏହି ପାଞ୍ଚ ଅଙ୍ଗ କ’ଣ?', 'ये पाँच अंग क्या हैं?', 'What are these five limbs?'), L('ଅର୍ଥ', 'मतलब', 'Meanings')],
    };
    const daySig = activePanjika
      ? [day?.panjika?.date, activePanjika.tithi.number, activePanjika.nakshatra.number, activePanjika.yoga.number, activePanjika.karana.nameKey, moonSpan?.key, liveAstro.isPreDawn, liveAstro.isViewingToday].join('|')
      : '';
    const row = (key: string, group: string, node: React.ReactNode): FlowItem => ({ key: `${key}|${daySig}`, group, node });
    const fullPanchang: FlowItem[] = p.detail !== 'limbs' ? [] : [
      ...[0, 2, 4].filter((i) => limbTiles[i]).map((i) => row(`limb${i}`, 'limbs', <div className="grid grid-cols-1 gap-2 min-[340px]:grid-cols-2">{limbTiles.slice(i, i + 2)}</div>)),
      ...(sunTimes ? [row('solar', 'limbs', <div>{regionalDate}</div>), row('more', 'limbs', <div>{sunMore}</div>)] : []),
      ...(sunTimes
        ? [
            row('arc', 'sun', <div>{sunArc}</div>),
            row('phase', 'sun', <div>{moonPhaseRow}</div>),
            row('sun', 'sun', <div className="grid grid-cols-2 gap-2">{sunTiles}</div>),
            row('moon', 'sun', <div className="grid grid-cols-2 gap-2">{moonTiles}</div>),
          ]
        : []),
      ...limbHelp.map(([name, text]) =>
        row(name, 'help', (
          <p className="rounded-2xl bg-dj-surface-2 px-3 py-2.5 text-sm leading-relaxed">
            <span className="block text-base font-semibold text-dj-accent">{name}</span>
            {text}
          </p>
        ))
      ),
    ];
    const screens: Partial<Record<PanjikaDetailId, { title: string; body: React.ReactNode }>> = {
      limbs: {
        title: L('ପୂରା ପାଞ୍ଜି', 'पूरा पंचांग', 'Full Panchang'),
        body: (
          <>
            <div className="flex flex-col items-center gap-2 text-center">
              {pakshaStrip}
              {monthEraLine && <div className="text-sm text-dj-muted leading-snug">{monthEraLine}</div>}
              {p.paddhatiSlot && <div className="max-w-full">{p.paddhatiSlot}</div>}
            </div>
            <section data-testid="hero-limbs-card" className={cardCls}>
              <FlowBook testId="full-panchang-book" items={fullPanchang} groupTitle={(g) => fullTitle[g][0]} groupTab={(g) => fullTitle[g][1]} />
            </section>
          </>
        ),
      },
      sun: { title: L('ସୂର୍ଯ୍ୟ ଓ ଚନ୍ଦ୍ର', 'सूर्य व चंद्र', 'Sun & Moon'), body: sunMoonCard },
      temple: {
        title: shrine.shrineName[language],
        body: (
          <section data-testid="hero-emblem-card" className={`${cardCls} flex flex-col items-center gap-3 text-center`}>
            {makeEmblem('large')}
            <div className="inline-flex items-start gap-1.5 text-sm font-semibold">
              <MapPin className="w-4 h-4 mt-0.5 shrink-0 text-dj-accent" aria-hidden="true" />
              {shrine.sacredPlace[language]}
            </div>
            <p className="text-sm text-dj-muted leading-snug">
              {L(
                'ଜାଗା ବଦଳାଇଲେ ସେହି ରାଜ୍ୟର ମନ୍ଦିର ଦେଖାଯିବ। ଚାରିପାଖରେ ନବଗ୍ରହ ଏହି ଦିନର ନିଜ ନିଜ ଦିଗରେ ଅଛନ୍ତି।',
                'जगह बदलने पर उस राज्य का मंदिर दिखेगा। चारों ओर नवग्रह इस दिन की अपनी-अपनी दिशा में हैं।',
                'Change the place to see the temple of that state. The nine grahas around it stand in their directions for this day.'
              )}
            </p>
            <button
              type="button"
              data-testid="hero-temple-sky"
              onClick={open('sky')}
              className="w-full max-w-sm inline-flex items-center justify-center gap-2 rounded-2xl border border-dj-line bg-dj-surface-2 px-4 min-h-[3rem] text-base font-semibold text-dj-accent cursor-pointer active:scale-[0.98]"
            >
              <Orbit className="w-5 h-5" aria-hidden="true" />
              {L('ଚନ୍ଦ୍ର ଓ ଗ୍ରହ 3D ରେ ଦେଖନ୍ତୁ', 'चंद्र और ग्रह 3D में देखें', 'See the Moon and planets in 3D')}
            </button>
          </section>
        ),
      },
    };
    const screen = p.detail ? screens[p.detail] : undefined;

    // The sky of the shown day at this minute of the clock
    const [sy, sm, sd] = (day?.panjika?.date || '').split('-').map(Number);
    const skyAt = liveAstro.isViewingToday || !sd ? effectiveNow : istInstantFromMinutes({ year: sy, month: sm - 1, day: sd }, istMinNow);
    const monthLabel = isOdisha ? p.lunarMonthLabel : p.regionalDateLabel || p.lunarMonthLabel;
    const era = isOdisha ? p.odiaEraSubtitle : p.regionalEraSubtitle;
    // Some states write the year with the date already: not twice
    const eraYear = /[\d०-९୦-୯]{4}/.exec(era || '')?.[0];
    const eraLabel = eraYear && monthLabel?.includes(eraYear) ? undefined : era;
    const monthPaksha = [monthLabel, pakshaInfo?.label].filter(Boolean).join(' · ');
    const fest = (p.festivals || []).slice(0, 2);
    const tithiName = displayedTithiLabel.trim().split(/\s+/).pop() || '';
    // In the order of the ribbon above it: sunrise first by day, sunset first at night
    const night = liveAstro.isViewingToday ? p.night : undefined;
    const sunriseCell = {
      id: 'sunrise',
      icon: <Sunrise className="h-4 w-4 shrink-0 text-amber-500" aria-hidden="true" />,
      title: night && !night.preDawn ? L('କାଲି ସୂର୍ଯ୍ୟୋଦୟ', 'कल सूर्योदय', 'Sunrise (+1d)') : L('ସୂର୍ଯ୍ୟୋଦୟ', 'सूर्योदय', 'Sunrise'),
      value: night ? night.sunrise : sunTimes?.rise,
    };
    const sunsetCell = {
      id: 'sunset',
      icon: <Sunset className="h-4 w-4 shrink-0 text-orange-500" aria-hidden="true" />,
      title: night?.preDawn ? L('ଗତ ସୂର୍ଯ୍ୟାସ୍ତ', 'बीता सूर्यास्त', 'Last sunset') : L('ସୂର୍ଯ୍ୟାସ୍ତ', 'सूर्यास्त', 'Sunset'),
      value: night ? night.sunset : sunTimes?.set,
    };
    const moonCell = {
      id: 'moonrise',
      icon: <MoonStar className="h-4 w-4 shrink-0 text-sky-500" aria-hidden="true" />,
      title: L('ଚନ୍ଦ୍ରୋଦୟ', 'चंद्रोदय', 'Moonrise'),
      value: sunTimes?.noMoonrise
        ? L('ଆଜି ନାହିଁ', 'इस दिन नहीं', 'None')
        : !sunTimes?.moonriseNextDay
          ? sunTimes?.moonrise
          : liveAstro.isViewingToday
            ? L(`କାଲି ${sunTimes.moonrise}`, `कल ${sunTimes.moonrise}`, `${sunTimes.moonrise} (+1d)`)
            : L(`${sunTimes.moonrise} (ପରଦିନ)`, `${sunTimes.moonrise} (अगले दिन)`, `${sunTimes.moonrise} (+1d)`),
    };
    const sunRow = night ? [sunsetCell, moonCell, sunriseCell] : [sunriseCell, moonCell, sunsetCell];
    const shrineShort = shrine.shrineName[language].replace(/\s*\(.*\)/, '');

    return (
      <>
        <section data-testid="panjika-hero-card" className="dj-sky-hero relative flex flex-col text-white">
          <LiveSky
            language={language}
            at={skyAt}
            now={istMinNow}
            sunrise={sunriseMinVal}
            sunset={sunsetMinVal}
            latitude={lat}
            longitude={lon}
            stateEn={p.stateEn || (isOdisha ? 'Odisha' : 'Delhi')}
            festivalsEn={p.festivalsEn || []}
            sceneRef={sceneRef}
            paused={p.skyPaused || Boolean(p.detail)}
          />
          <div className="relative z-10 flex flex-1 flex-col">
            {p.dateSlot && <div className="mx-auto w-full max-w-3xl px-3 pt-1">{p.dateSlot}</div>}
            <button type="button" data-testid="hero-tithi-btn" onClick={open('limbs')} className="dj-sky-words mx-auto block w-full max-w-2xl px-4 pt-1.5 text-center cursor-pointer">
              {fest.length > 0 ? (
                <span data-testid="hero-festivals-ribbon" className="flex flex-wrap justify-center gap-1.5">
                  {fest.map((f) => (
                    <span key={f} className="inline-flex items-center gap-1.5 rounded-full bg-[#ffd36a] px-3 py-1 text-sm font-bold leading-snug text-[#4a1c06] [text-shadow:none]">
                      <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      {f}
                    </span>
                  ))}
                </span>
              ) : (
                <span className="block text-base font-semibold leading-snug text-[#ffe7a8]">{monthPaksha}</span>
              )}
              <span data-testid="hero-tithi-title" className={`dj-tithi-display block break-words ${tithiName.includes('ର୍') ? 'dj-tithi-reph' : ''}`}>
                {tithiName}
              </span>
              <span className="block text-[0.9375rem] font-medium leading-snug">{until(activePanjika?.tithi) || p.tithiDurationStr}</span>
              {liveAstro.hasTithiTransitioned && (
                <span className="block text-[0.8125rem] font-medium leading-snug text-white/90">
                  {liveAstro.isPreDawn
                    ? L(`ଆସନ୍ତା ଉଦୟ: ${p.tithiLabel}`, `आगामी सूर्योदय: ${p.tithiLabel}`, `Upcoming Sunrise: ${p.tithiLabel}`)
                    : L(`ଉଦୟ ତିଥି: ${p.tithiLabel}`, `उदय तिथि: ${p.tithiLabel}`, `Sunrise Tithi: ${p.tithiLabel}`)}
                </span>
              )}
              {(fest.length > 0 || eraLabel) && (
                <span data-testid="hero-month-era" className="block text-[0.8125rem] leading-snug text-white/90">
                  {[fest.length > 0 ? monthPaksha : '', eraLabel].filter(Boolean).join(' · ')}
                </span>
              )}
            </button>
            {/* The shrine stands here in the painting: a tap opens it in 3D */}
            <button
              ref={sceneRef}
              type="button"
              data-testid="hero-temple-btn"
              data-state-slug={shrine.slug}
              onClick={open('temple')}
              aria-label={L(`${shrine.shrineName.or} 3D ରେ ଦେଖନ୍ତୁ`, `${shrine.shrineName.hi} 3D में देखें`, `See ${shrine.shrineName.en} in 3D`)}
              className="relative dj-sky-scene mb-7 flex w-full flex-1 items-end justify-center px-4 pb-1.5 cursor-pointer"
            >
              <span className="inline-flex max-w-full items-center gap-1 rounded-full bg-[rgba(12,10,48,0.5)] py-0.5 pl-2 pr-1.5 text-xs font-semibold text-white">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-[#ffd98a]" aria-hidden="true" />
                <span className="truncate">{shrineShort}</span>
                <span className="shrink-0 rounded-full bg-[#ffd36a] px-1.5 text-[0.6875rem] font-bold text-[#4a1c06]">3D</span>
              </span>
            </button>
          </div>
        </section>

        <div data-testid="hero-sheet" className="dj-sky-sheet relative z-10 -mt-7 rounded-t-[1.75rem] border-t border-dj-line bg-dj-surface text-dj-text">
          <div className="mx-auto max-w-3xl px-3.5 pb-3.5 pt-3.5 sm:px-5">
            {p.nowSlot}

            {sunTimes && (
              <button type="button" data-testid="hero-sun-open" onClick={open('sun')} className="grid min-h-[2.75rem] w-full grid-cols-3 gap-1 cursor-pointer">
                {sunRow.map((c, i) => (
                  <span key={c.id} data-testid={`hero-cell-${c.id}`} className={`flex min-w-0 flex-col justify-center ${['items-start text-left', 'items-center text-center', 'items-end text-right'][i]}`}>
                    <span className="flex max-w-full items-center gap-1 text-xs text-dj-muted">
                      {c.icon}
                      <span className="min-w-0 break-words leading-tight">{c.title}</span>
                    </span>
                    <span className="block text-sm font-semibold leading-tight tabular-nums">{c.value}</span>
                  </span>
                ))}
              </button>
            )}

            <button
              type="button"
              data-testid="hero-limbs-compact"
              onClick={open('limbs')}
              className="mt-1 grid w-full grid-cols-3 divide-x divide-dj-line border-y border-dj-line py-1.5 text-center cursor-pointer"
            >
              {cells.map((c) => (
                <span key={c.id} data-testid={`hero-cell-${c.id}`} className="block min-w-0 px-1.5">
                  <span className="block text-xs text-dj-muted">{c.title}</span>
                  <span className={`block text-base font-bold leading-tight break-words ${c.bad ? 'text-dj-bad' : ''}`}>{c.value}</span>
                  {c.note && <span className="mt-0.5 block text-[0.6875rem] leading-tight text-dj-muted">{c.note}</span>}
                  {liveAstro.isViewingToday && typeof c.pct === 'number' && (
                    <span data-testid={`hero-cell-bar-${c.id}`} aria-hidden="true" className="mx-auto mt-1 block h-1 w-4/5 overflow-hidden rounded-full bg-dj-line">
                      <span className={`block h-full rounded-full ${c.bad ? 'bg-dj-bad' : 'bg-dj-accent'}`} style={{ width: `${Math.min(100, Math.max(3, c.pct))}%` }} />
                    </span>
                  )}
                </span>
              ))}
            </button>

            {p.tilesSlot && <div className="mt-2">{p.tilesSlot}</div>}
          </div>
        </div>

        {p.detail && screen && (
          <DetailScreen language={language} title={screen.title} subtitle={p.formattedDateLabel} onClose={() => p.onCloseDetail?.()} testId={`panjika-detail-${p.detail}`}>
            {screen.body}
          </DetailScreen>
        )}
      </>
    );
  }


  return (
    <div className="space-y-3">
      {/* ═══ HERO: 3D Kalachakra + big Tithi ═══ */}
      <section
        data-testid="panjika-hero-card"
        className="dj-gloss relative overflow-hidden rounded-3xl border border-dj-line bg-dj-surface text-dj-text px-4 pt-4 pb-5 sm:p-6"
        style={{
          // Glaze (diagonal streak + top reflection) + the accent glow (inline, so it replaces .dj-gloss's own sheen here).
          // The streak follows --dj-sheen-x, so it glides like every other .dj-gloss card (index.css).
          backgroundImage:
            'linear-gradient(115deg, rgb(255 255 255 / 0) calc(var(--dj-sheen-x) - 9%), rgb(255 255 255 / 0.1) calc(var(--dj-sheen-x) - 1%), rgb(255 255 255 / 0.03) calc(var(--dj-sheen-x) + 6%), rgb(255 255 255 / 0) calc(var(--dj-sheen-x) + 13%)), linear-gradient(180deg, rgb(255 255 255 / 0.14) 0%, rgb(255 255 255 / 0.05) 14%, rgb(255 255 255 / 0) 38%), radial-gradient(ellipse 90% 60% at 50% 0%, rgb(var(--dj-accent) / 0.16), transparent 70%), radial-gradient(ellipse 60% 50% at 100% 100%, rgb(var(--dj-accent-2) / 0.10), transparent 70%)',
        }}
      >
        {/* Quiet starfield (dark themes only — hidden in light themes via index.css) */}
        <div aria-hidden="true" className="dj-hero-stars pointer-events-none absolute inset-0 overflow-hidden">
          {HERO_STARS.map((st, idx) => (
            <span
              key={idx}
              className="absolute rounded-full bg-amber-100/80 animate-cosmic-twinkle"
              style={{
                left: st.x,
                top: st.y,
                width: `${st.s}px`,
                height: `${st.s}px`,
                animationDelay: st.d,
                boxShadow: '0 0 6px rgba(254,240,138,0.85)',
              }}
            />
          ))}
        </div>

        {/* Subtle sacred mandala watermark in the theme accent colour */}
        <svg
          viewBox="0 0 240 240"
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 w-[23.75rem] h-[23.75rem] opacity-[0.06] text-dj-accent animate-spin-slower"
        >
          <circle cx="120" cy="120" r="110" fill="none" stroke="currentColor" strokeWidth="0.9" strokeDasharray="3 4" />
          <circle cx="120" cy="120" r="82" fill="none" stroke="currentColor" strokeWidth="0.7" />
          {Array.from({ length: 16 }, (_, i) => {
            const a = (i * 22.5 * Math.PI) / 180;
            return (
              <line
                key={i}
                x1={120 + 26 * Math.cos(a)}
                y1={120 + 26 * Math.sin(a)}
                x2={120 + 110 * Math.cos(a)}
                y2={120 + 110 * Math.sin(a)}
                stroke="currentColor"
                strokeWidth="0.6"
              />
            );
          })}
        </svg>

        <div className="relative z-10 grid grid-cols-1 md:grid-cols-[auto,1fr] gap-3 md:gap-8 items-center">
          {/* 3D Vedic Kalachakra emblem */}
          <div className="order-2 md:order-1 flex flex-col items-center justify-center">
            {emblem}

            {/* Paksha & lunar Kala strip */}
            {pakshaStrip}
          </div>

          {/* Big Tithi + duration + festivals + month/era + tradition chip */}
          <div className="order-1 md:order-2 flex flex-col items-center md:items-start text-center md:text-left gap-2 min-w-0">
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-dj-accent/15 px-3 py-1 text-sm font-semibold text-dj-accent">
                {!liveAstro.isViewingToday ? (
                  <Calendar className="w-4 h-4" aria-hidden="true" />
                ) : isDayHour ? (
                  <Sun className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Moon className="w-4 h-4" aria-hidden="true" />
                )}
                <span>
                  {liveAstro.isViewingToday
                    ? cleanGreetingText(p.greeting)
                    : p.formattedDateLabel || (day?.panjika?.date ? formatNumber(day.panjika.date) : cleanGreetingText(p.greeting))}
                </span>
              </span>

              {liveAstro.isViewingToday && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-dj-good/15 px-3 py-1 text-sm font-semibold text-dj-text">
                  <span className="h-2 w-2 rounded-full bg-dj-good animate-pulse" aria-hidden="true" />
                  <span className="tabular-nums">
                    {L(
                      `ବର୍ତ୍ତମାନ ${formatTime(liveAstro.liveIstTimeStr)} · ତିଥି ${formatNumber(activePanjika?.tithi.percentage ?? 0)}% ଅତିକ୍ରାନ୍ତ`,
                      `अभी ${formatTime(liveAstro.liveIstTimeStr)} · तिथि ${formatNumber(activePanjika?.tithi.percentage ?? 0)}% बीती`,
                      `Now ${formatTime(liveAstro.liveIstTimeStr)} · Tithi ${activePanjika?.tithi.percentage ?? 0}% done`
                    )}
                  </span>
                </span>
              )}
            </div>

            <h2
              data-testid="hero-tithi-title"
              className="font-serif text-[2.125rem] sm:text-[2.75rem] font-bold leading-tight tracking-tight text-dj-text break-words"
            >
              {displayedTithiLabel}
            </h2>

            {/* Tithi duration & Udaya clarity line */}
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
              {liveAstro.hasTithiTransitioned && activePanjika?.tithi?.endTime ? (
                <div className="inline-flex items-center gap-1.5 text-sm font-medium">
                  <Clock className="w-4 h-4 text-dj-accent shrink-0" aria-hidden="true" />
                  <span>
                    {limbUntilLabel(language, formatTime, activePanjika.tithi, liveAstro.isViewingToday ? effectiveNow.getTime() : undefined)}
                  </span>
                </div>
              ) : (
                p.tithiDurationStr && (
                  <div className="inline-flex items-center gap-1.5 text-sm font-medium">
                    <Clock className="w-4 h-4 text-dj-accent shrink-0" aria-hidden="true" />
                    <span>{p.tithiDurationStr}</span>
                  </div>
                )
              )}

              {liveAstro.hasTithiTransitioned && (
                <span className="inline-flex items-center gap-1 rounded-full bg-dj-surface-2 px-2.5 py-0.5 text-xs font-semibold text-dj-muted">
                  {liveAstro.isPreDawn
                    ? L(
                        `ଆସନ୍ତା ଉଦୟ: ${p.tithiLabel}`,
                        `आगामी सूर्योदय: ${p.tithiLabel}`,
                        `Upcoming Sunrise: ${p.tithiLabel}`
                      )
                    : L(
                        `ଉଦୟ ତିଥି: ${p.tithiLabel}`,
                        `उदय तिथि: ${p.tithiLabel}`,
                        `Sunrise Tithi: ${p.tithiLabel}`
                      )}
                </span>
              )}
            </div>

            {/* Festivals ribbon (when present) — right under the Tithi so it is seen first */}
            {p.festivals && p.festivals.length > 0 && (
              <div data-testid="hero-festivals-ribbon" className="flex flex-wrap items-center justify-center md:justify-start gap-1.5">
                {p.festivals.slice(0, 3).map((f) => (
                  <span
                    key={f}
                    className="inline-flex items-center gap-1.5 rounded-full bg-dj-accent text-dj-on-accent px-3 py-1 text-sm font-semibold"
                  >
                    <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{f}</span>
                  </span>
                ))}
              </div>
            )}

            {monthEraLine && (
              <div data-testid="hero-month-era" className="text-sm text-dj-muted leading-snug">
                {monthEraLine}
              </div>
            )}

            {/* Panchang tradition chip (Purnimanta / Amanta / Odia Panji …) — it decides the month name above */}
            {p.paddhatiSlot && <div className="max-w-full">{p.paddhatiSlot}</div>}

            {/* Which place this Panchang is computed for (changed from the app header) */}
            {p.locationBadgeLabel && (
              <div
                data-testid="hero-location-label"
                className="inline-flex items-center gap-1 text-sm text-dj-muted leading-snug max-w-full"
              >
                <MapPin className="w-4 h-4 shrink-0 text-dj-accent" aria-hidden="true" />
                <span className="truncate">{p.locationBadgeLabel}</span>
              </div>
            )}
          </div>
        </div>
      </section>

      {p.nowSlot}

      {/* ═══ 4 PANCHANGA LIMBS ═══ */}
      {limbsCard}

      {/* ═══ SUN & MOON ═══ */}
      {sunMoonCard}

      {p.children}

      {/* ═══ DAILY BHAGAVAD GITA — both verses of the day in one card (1 / 2) ═══ */}
      {gitaCard}

      {/* ═══ ONE share button (WhatsApp / status poster studio) — carries the verse being read ═══ */}
      {shareButton}
    </div>
  );
};
