// ============================================================================
//  DIVINE HERO SECTION — Aaj (Today) page hero, phone-first & theme-aware
//  • Sculpted 3D Vedic Kalachakra emblem (SacredHeroEmblem3D) + big Tithi
//  • 100% Live-Time Accurate Ephemeris (respecting user's selected city lat/lon)
//  • 4 Panchanga limbs, Sun/Moon timings, regional month & era, daily Gita shloka
//  • Uses dj-* theme tokens + rem text so all 5 themes & 4 text sizes apply
// ============================================================================
import React, { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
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
import { formatIstClock, getIstCivilDateParts, getIstClockMinutes } from '../../core/astronomy/istTime';
import { useVisibilitySafeInterval } from '../../core/perf/useFrameThrottle';
import { LimbProgressTile, istDaysBetween } from './LimbProgressTile';
import { SacredHeroEmblem3D } from './SacredHeroEmblem3D';
import { TwinkleStars } from '../common/TwinkleStars';
import { SevaBadge } from '../layout/SevaIcons';
import { DetailScreen } from '../ui/DetailScreen';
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
  /** Detailed 5-limb tiles shown when the user taps "Full details" in the Panchang card. */
  limbsDetailSlot?: React.ReactNode;
  /** Opens the 3D Moon view (link inside the Sun & Moon card). */
  onOpenMoon3D?: () => void;
  /** Second Gita verse of the day (shown as verse 2 of 2 in the Gita card). */
  secondaryShlokaVerse?: {
    sanskrit: string;
    meaning: string;
    reference: string;
  };
  /** Phones & tablets: only the first screen (temple + Tithi, now, limbs); the rest opens as `detail`. */
  compact?: boolean;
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
  const { tTithiFromKey, tNakshatra, tYoga, tKarana } = useI18n();
  const L = (orText: string, hiText: string, enText: string) =>
    language === 'or' ? orText : language === 'hi' ? hiText : enText;

  const lat = p.latitude ?? 19.8135;
  const lon = p.longitude ?? 85.8312;

  // "Full details" of the 5 limbs (collapsed by default so the page stays short)
  const [limbsDetailOpen, setLimbsDetailOpen] = useState(false);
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
    const totalPalas = Math.round((mins / 24) * 60);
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

  const limbTile = 'rounded-2xl bg-dj-surface-2 px-3 py-2.5 min-w-0';
  // flex-wrap + break-words: at "Extra large" text on 360px phones the badges and
  // "(+next day)" suffixes must wrap inside the tile instead of spilling past it.
  const limbLabel = 'flex flex-wrap items-center gap-1.5 text-xs font-semibold text-dj-muted';
  const limbValue = 'mt-1 text-base font-semibold leading-snug break-words';
  const limbSub = 'mt-0.5 text-xs text-dj-muted leading-snug break-words';

  const makeEmblem = (size?: 'compact' | 'large') => (
    <SacredHeroEmblem3D
      compact={size === 'compact'}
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
  const compactEmblem = makeEmblem('compact');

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

  const limbsCard = (
      <section data-testid="hero-limbs-card" className={cardCls}>
        <h3 className="text-base font-semibold mb-2.5 flex items-center gap-2">
          <SevaBadge id="calendar" />
          {L('ଆଜିର ପଞ୍ଚାଙ୍ଗ', 'पंचांग', 'Panchang')}
          <TwinkleStars seed={1} />
        </h3>
        <div
          data-testid="hero-vaara-line"
          className="mb-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 rounded-2xl bg-dj-surface-2 px-3 py-2.5 text-sm"
        >
          <span className="flex flex-wrap items-center gap-1.5 font-semibold">
            <Calendar className="w-4 h-4 shrink-0 text-dj-accent" aria-hidden="true" />
            {p.vaaraLabel}
            {liveAstro.isPreDawn && (
              <span className="rounded-full bg-dj-bg px-1.5 py-0.5 text-[0.6875rem] font-semibold text-dj-muted">
                {L('ଉଦୟ ପୂର୍ବ', 'उदय पूर्व', 'Pre-Sun')}
              </span>
            )}
          </span>
          <span className="text-dj-muted">
            {p.vaaraLordLabel
              ? L(`ଅଧିପତି: ${p.vaaraLordLabel}`, `स्वामी: ${p.vaaraLordLabel}`, `Lord: ${p.vaaraLordLabel}`)
              : p.formattedDateLabel || ''}
          </span>
        </div>
        {activePanjika && (
          <div className="grid grid-cols-1 min-[340px]:grid-cols-2 lg:grid-cols-4 gap-2">
            <LimbProgressTile
              {...tileBase}
              {...activePanjika.tithi}
              testId="hero-limb-tithi"
              icon={<Moon className="w-3.5 h-3.5 shrink-0 text-dj-accent" aria-hidden="true" />}
              title={L('ତିଥି', 'तिथि', 'Tithi')}
              value={displayedTithiLabel}
              next={tTithiFromKey(nextTithiKey(activePanjika.tithi.number))}
            />
            <LimbProgressTile
              {...tileBase}
              {...activePanjika.nakshatra}
              testId="hero-limb-nakshatra"
              icon={<Sparkles className="w-3.5 h-3.5 shrink-0 text-dj-accent" aria-hidden="true" />}
              title={L('ନକ୍ଷତ୍ର', 'नक्षत्र', 'Nakshatra')}
              value={displayedNakshatraLabel}
              note={`${L('ପାଦ', 'पाद', 'Pada')} ${formatNumber(displayedPada)}${
                liveAstro.hasNakshatraTransitioned
                  ? liveAstro.isPreDawn
                    ? L(` • ଆସନ୍ତା ଉଦୟ: ${p.nakshatraLabel}`, ` • आगामी उदया: ${p.nakshatraLabel}`, ` • Upcoming: ${p.nakshatraLabel}`)
                    : L(` • ଉଦୟ: ${p.nakshatraLabel}`, ` • उदय: ${p.nakshatraLabel}`, ` • Udaya: ${p.nakshatraLabel}`)
                  : ''
              }`}
              next={tNakshatra(NAKSHATRA_NAMES[activePanjika.nakshatra.number % 27])}
            />
            <LimbProgressTile
              {...tileBase}
              {...activePanjika.yoga}
              testId="hero-limb-yoga"
              icon={<Orbit className="w-3.5 h-3.5 shrink-0 text-dj-accent" aria-hidden="true" />}
              title={L('ଯୋଗ', 'योग', 'Yoga')}
              value={displayedYogaLabel}
              next={activePanjika.yoga.nextNameKey ? tYoga(activePanjika.yoga.nextNameKey) : undefined}
            />
            <LimbProgressTile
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
              next={secondKaranaLabel}
            />
          </div>
        )}

        {/* Full 5-limb details (Tithi paksha & progress, Nakshatra lord, Yoga index, Karana type …) */}
        {p.compact && p.limbsDetailSlot && <div data-testid="hero-limbs-detail" className="mt-2.5">{p.limbsDetailSlot}</div>}
        {!p.compact && p.limbsDetailSlot && (
          <>
            <button
              type="button"
              data-testid="hero-limbs-detail-toggle"
              aria-expanded={limbsDetailOpen}
              onClick={() => setLimbsDetailOpen((v) => !v)}
              className="mt-2.5 w-full inline-flex items-center justify-center gap-1.5 rounded-2xl border border-dj-line px-3 min-h-[2.75rem] text-sm font-semibold text-dj-accent hover:bg-dj-surface-2 cursor-pointer active:scale-[0.99]"
            >
              <span>
                {limbsDetailOpen
                  ? L('ବିବରଣୀ ବନ୍ଦ କରନ୍ତୁ', 'विवरण बंद करें', 'Hide details')
                  : L('ପୂରା ବିବରଣୀ', 'पूरा विवरण', 'Full details')}
              </span>
              <ChevronDown
                className={`w-4 h-4 transition-transform ${limbsDetailOpen ? 'rotate-180' : ''}`}
                aria-hidden="true"
              />
            </button>
            {limbsDetailOpen && (
              <div data-testid="hero-limbs-detail" className="mt-2.5">
                {p.limbsDetailSlot}
              </div>
            )}
          </>
        )}
      </section>
  );

  const sunMoonCard = sunTimes && (
        <section data-testid="hero-sun-moon-card" className={cardCls}>
          <div className="flex flex-wrap items-center justify-between gap-x-2 mb-1.5">
            <h3 className="text-base font-semibold flex items-center gap-2">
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
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
            <div className={limbTile}>
              <div className={limbLabel}>
                <Sunrise className="w-4 h-4 shrink-0 text-amber-500" aria-hidden="true" />
                <span>{L('ସୂର୍ଯ୍ୟୋଦୟ', 'सूर्योदय', 'Sunrise')}</span>
              </div>
              <div className="mt-1 text-lg font-semibold tabular-nums">{sunTimes.rise}</div>
              {p.suryaRashiLabel && <div className={`${limbSub} truncate`}>{p.suryaRashiLabel}</div>}
            </div>

            <div className={limbTile}>
              <div className={limbLabel}>
                <Sunset className="w-4 h-4 shrink-0 text-orange-500" aria-hidden="true" />
                <span>{L('ସୂର୍ଯ୍ୟାସ୍ତ', 'सूर्यास्त', 'Sunset')}</span>
              </div>
              <div className="mt-1 text-lg font-semibold tabular-nums">{sunTimes.set}</div>
              <div className={`${limbSub} flex items-center gap-1`}>
                <Compass className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span>
                  {L('ଅୟନାଂଶ', 'अयनांश', 'Ayanamsa')}{' '}
                  {formatNumber((activePanjika?.ayanamsa ?? 24.13).toFixed(2))}°
                </span>
              </div>
            </div>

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
              <div className={`${limbSub} truncate`}>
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
                {(p.chandraRashiLabel || '—').split(' (')[0]}
              </div>
              {p.chandraRashiLabel && p.chandraRashiLabel.includes(' (') && (
                <div className={`${limbSub} tabular-nums`}>
                  {p.chandraRashiLabel.slice(p.chandraRashiLabel.indexOf(' (') + 2).replace(/\)$/, '')}
                </div>
              )}
            </div>
          </div>

          {/* Regional solar date (Odisha solar day / Bengali, Tamil, Malayalam … calendars) */}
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

          {dayLength && (
            <div className="mt-2 flex items-center justify-center gap-2 text-xs text-dj-muted text-center">
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-dj-accent" aria-hidden="true" />
              <span>
                {L(
                  `ଦିନମାନ: ${formatNumber(dayLength.h)} ଘଣ୍ଟା ${formatNumber(dayLength.m)} ମିନିଟ୍ (${formatNumber(dayLength.ghati)} ଘଟୀ ${formatNumber(dayLength.pala)} ପଳ)`,
                  `दिनमान: ${formatNumber(dayLength.h)} घंटे ${formatNumber(dayLength.m)} मिनट (${formatNumber(dayLength.ghati)} घटी ${formatNumber(dayLength.pala)} पल)`,
                  `Day Length: ${formatNumber(dayLength.h)}h ${formatNumber(dayLength.m)}m (${formatNumber(dayLength.ghati)} Ghati ${formatNumber(dayLength.pala)} Pala)`
                )}
              </span>
            </div>
          )}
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
    /** "until tomorrow 09:12 AM": seen from now when today is shown, else from the date shown. */
    const until = (limb?: { endTime?: string; endTimeNextDay?: boolean; endAt?: number }) => {
      if (!limb?.endTime) return '';
      const time = formatTime(limb.endTime);
      const days = liveAstro.isViewingToday && limb.endAt !== undefined ? istDaysBetween(effectiveNow.getTime(), limb.endAt) : limb.endTimeNextDay ? 1 : 0;
      if (days <= 0) return L(`${time} ପର୍ଯ୍ୟନ୍ତ`, `${time} तक`, `until ${time}`);
      if (!liveAstro.isViewingToday) return L(`ପରଦିନ ${time} ପର୍ଯ୍ୟନ୍ତ`, `अगले दिन ${time} तक`, `until next day ${time}`);
      return days === 1
        ? L(`କାଲି ${time} ପର୍ଯ୍ୟନ୍ତ`, `कल ${time} तक`, `until tomorrow ${time}`)
        : L(`ପଅରଦିନ ${time} ପର୍ଯ୍ୟନ୍ତ`, `परसों ${time} तक`, `until ${time} (+2d)`);
    };
    const cells: Array<{ id: string; title: string; value: string; note?: string; bad?: boolean }> = activePanjika
      ? [
          { id: 'nakshatra', title: L('ନକ୍ଷତ୍ର', 'नक्षत्र', 'Nakshatra'), value: displayedNakshatraLabel, note: until(activePanjika.nakshatra) },
          { id: 'yoga', title: L('ଯୋଗ', 'योग', 'Yoga'), value: displayedYogaLabel, note: until(activePanjika.yoga) },
          {
            id: 'karana',
            title: L('କରଣ', 'करण', 'Karana'),
            value: activePanjika.karana.nameKey === 'Vishti' ? `${displayedKaranaLabel} (${L('ଭଦ୍ରା', 'भद्रा', 'Bhadra')})` : displayedKaranaLabel,
            note: until(activePanjika.karana),
            bad: activePanjika.karana.nameKey === 'Vishti',
          },
        ]
      : [];
    const open = (id: PanjikaDetailId) => () => p.onOpenDetail?.(id);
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
            {limbsCard}
          </>
        ),
      },
      sun: { title: L('ସୂର୍ଯ୍ୟ ଓ ଚନ୍ଦ୍ର', 'सूर्य व चंद्र', 'Sun & Moon'), body: sunMoonCard },
      gita: {
        title: L('ଗୀତା ଶ୍ଳୋକ', 'गीता श्लोक', 'Gita verse'),
        body: (
          <>
            {gitaCard}
            {shareButton}
          </>
        ),
      },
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
          </section>
        ),
      },
    };
    const screen = p.detail ? screens[p.detail] : undefined;

    return (
      <>
        <section
          data-testid="panjika-hero-card"
          className="dj-gloss relative overflow-hidden rounded-3xl border border-dj-line bg-dj-surface text-dj-text p-3 md:p-5"
        >
          <div className="relative z-10 grid grid-cols-[auto,minmax(0,1fr)] items-center gap-3 md:gap-8">
            <button
              type="button"
              data-testid="hero-temple-btn"
              onClick={open('temple')}
              aria-label={L(`${shrine.shrineName.or} ବଡ଼ କରି ଦେଖନ୍ତୁ`, `${shrine.shrineName.hi} बड़ा करके देखें`, `See ${shrine.shrineName.en} in full size`)}
              className="cursor-pointer rounded-full active:scale-[0.98]"
            >
              {p.detail === 'temple' ? <span className="block w-[160px] h-[160px] md:w-[220px] md:h-[220px]" /> : compactEmblem}
            </button>
            <button type="button" data-testid="hero-tithi-btn" onClick={open('limbs')} className="min-w-0 text-left cursor-pointer space-y-1">
              <span data-testid="hero-tithi-title" className="block font-serif text-[1.625rem] md:text-[2.5rem] font-bold leading-tight break-words">
                {displayedTithiLabel}
              </span>
              <span className="flex items-start gap-1.5 text-sm font-medium leading-snug">
                <Clock className="w-4 h-4 mt-0.5 shrink-0 text-dj-accent" aria-hidden="true" />
                <span>
                  {until(activePanjika?.tithi) || p.tithiDurationStr}
                </span>
              </span>
              {liveAstro.hasTithiTransitioned && (
                <span className="block text-xs font-semibold text-dj-muted leading-snug">
                  {liveAstro.isPreDawn
                    ? L(`ଆସନ୍ତା ଉଦୟ: ${p.tithiLabel}`, `आगामी सूर्योदय: ${p.tithiLabel}`, `Upcoming Sunrise: ${p.tithiLabel}`)
                    : L(`ଉଦୟ ତିଥି: ${p.tithiLabel}`, `उदय तिथि: ${p.tithiLabel}`, `Sunrise Tithi: ${p.tithiLabel}`)}
                </span>
              )}
              {monthEraLine && (
                <span data-testid="hero-month-era" className="block text-xs text-dj-muted leading-snug">
                  {monthEraLine}
                </span>
              )}
            </button>
          </div>
          {p.festivals && p.festivals.length > 0 && (
            <div data-testid="hero-festivals-ribbon" className="relative z-10 mt-2 flex flex-wrap justify-center gap-1.5">
              {p.festivals.slice(0, 2).map((f) => (
                <span key={f} className="inline-flex items-center gap-1.5 rounded-full bg-dj-accent text-dj-on-accent px-3 py-1 text-sm font-semibold">
                  <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  {f}
                </span>
              ))}
            </div>
          )}
        </section>

        {p.nowSlot}

        <section data-testid="hero-limbs-compact" className="dj-gloss rounded-3xl border border-dj-line bg-dj-surface text-dj-text p-2">
          <button type="button" data-testid="hero-limbs-open" onClick={open('limbs')} className="grid w-full grid-cols-3 gap-1 text-left cursor-pointer">
            {cells.map((c) => (
              <span key={c.id} data-testid={`hero-cell-${c.id}`} className="block min-w-0 rounded-xl bg-dj-surface-2 px-2 py-1.5">
                <span className="block text-xs text-dj-muted">{c.title}</span>
                <span className={`block text-sm font-semibold leading-tight break-words ${c.bad ? 'text-dj-bad' : 'text-dj-accent'}`}>{c.value}</span>
                {c.note && <span className="mt-0.5 block text-[0.6875rem] leading-tight text-dj-muted">{c.note}</span>}
              </span>
            ))}
          </button>
          {sunTimes && (
            <button type="button" data-testid="hero-sun-open" onClick={open('sun')} className="mt-1 grid w-full grid-cols-3 gap-1 text-left cursor-pointer">
              {[
                { id: 'sunrise', icon: <Sunrise className="w-4 h-4 shrink-0 text-amber-500" aria-hidden="true" />, title: L('ସୂର୍ଯ୍ୟୋଦୟ', 'सूर्योदय', 'Sunrise'), value: sunTimes.rise },
                { id: 'sunset', icon: <Sunset className="w-4 h-4 shrink-0 text-orange-500" aria-hidden="true" />, title: L('ସୂର୍ଯ୍ୟାସ୍ତ', 'सूर्यास्त', 'Sunset'), value: sunTimes.set },
                {
                  id: 'moonrise',
                  icon: <MoonStar className="w-4 h-4 shrink-0 text-sky-500" aria-hidden="true" />,
                  title: L('ଚନ୍ଦ୍ରୋଦୟ', 'चंद्रोदय', 'Moonrise'),
                  value: sunTimes.noMoonrise
                    ? L('ଆଜି ନାହିଁ', 'इस दिन नहीं', 'None')
                    : `${sunTimes.moonrise}${sunTimes.moonriseNextDay ? L(' (ପରଦିନ)', ' (अगले दिन)', ' (+1d)') : ''}`,
                },
              ].map((c) => (
                <span key={c.id} data-testid={`hero-cell-${c.id}`} className="block min-w-0 rounded-xl bg-dj-surface-2 px-2 py-1.5">
                  <span className="flex items-center gap-1 text-xs text-dj-muted">
                    {c.icon}
                    <span className="min-w-0 break-words leading-tight">{c.title}</span>
                  </span>
                  <span className="block text-sm font-semibold leading-tight tabular-nums">{c.value}</span>
                </span>
              ))}
            </button>
          )}
        </section>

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
                    {L('ସକ୍ରିୟ ଶେଷ:', 'सक्रिय समाप्ति:', 'Active until:')}{' '}
                    {formatTime(activePanjika.tithi.endTime)}
                    {activePanjika.tithi.endTimeNextDay ? L(' (+ପରଦିନ)', ' (+अगला दिन)', ' (+1d)') : ''}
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
