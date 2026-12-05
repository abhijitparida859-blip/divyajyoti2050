// ============================================================================
//  DIVINE HERO SECTION — Royal Srimandir & Celestial Vedic Almanac Hero
//  • Sculpted 3D Puri Srimandir Sanctum + Live Three.js Navagraha Armillary Orrery
//  • 100% Live-Time Accurate Ephemeris (respecting user's selected city lat/lon)
//  • Authentic Odia Solar Month/Day, Lunar Month, Surya/Chandra Rashi & Sun/Moon timings
// ============================================================================
import React, { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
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
import { calculatePanjika } from '../../core/panjika/panjika_engine';
import { formatIstClock, getIstCivilDateParts, getIstClockMinutes } from '../../core/astronomy/istTime';
import { useVisibilitySafeInterval } from '../../core/perf/useFrameThrottle';
import { SacredHeroEmblem3D } from './SacredHeroEmblem3D';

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
  locationBadgeLabel?: string;
  onOpenLocation?: () => void;
  onOpenSharePoster?: () => void;
  syncedLivePanjika?: DayPanjika;
  syncedLiveNow?: Date;
}

/** Strip leading emojis from greeting prop so we pair crisp text with Lucide vector icons */
function cleanGreetingText(raw: string): string {
  return raw.replace(/^[^\p{L}\p{N}]+/u, '').trim() || raw;
}

export const DivineHeroSection: React.FC<Props> = (p) => {
  const { day, language, formatNumber, formatTime } = p;
  const { tTithiFromKey, tNakshatra, tYoga, tKarana } = useI18n();
  const L = (orText: string, hiText: string, enText: string) =>
    language === 'or' ? orText : language === 'hi' ? hiText : enText;

  const lat = p.latitude ?? 19.8135;
  const lon = p.longitude ?? 85.8312;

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
  const istMinNow = getIstClockMinutes(effectiveNow);
  const istHourNow = Math.floor(istMinNow / 60);
  // Real astronomical daytime check anchored to actual city Sunrise & Sunset
  const isDayHour = istMinNow >= sunriseMinVal && istMinNow < sunsetMinVal;

  const posterCtaLabel = !liveAstro.isViewingToday
    ? L('ପଞ୍ଚାଙ୍ଗ ପୋଷ୍ଟର ଶେୟାର', 'पंचांग पोस्टर शेयर', 'Share Panchang Poster')
    : istHourNow < 5 || istHourNow >= 20
      ? L('ଶୁଭ ରାତ୍ରି ପୋଷ୍ଟର', 'शुभ रात्रि पोस्टर', 'Night Poster')
      : istHourNow < 12
        ? L('ସୁପ୍ରଭାତ ପୋଷ୍ଟର ଶେୟାର', 'सुप्रभात पोस्टर शेयर', 'Morning Poster')
        : istHourNow < 17
          ? L('ଶୁଭ ଅପରାହ୍ଣ ପୋଷ୍ଟର', 'शुभ अपराह्न पोस्टर', 'Afternoon Poster')
          : L('ଶୁଭ ସନ୍ଧ୍ୟା ପୋଷ୍ଟର', 'शुभ संध्या पोस्टर', 'Evening Poster');

  return (
    <section
      className="relative overflow-hidden rounded-[28px] border border-amber-300/30 p-5 sm:p-7 lg:p-8 shadow-[0_30px_90px_-24px_rgba(2,6,23,0.9)]"
      style={{
        background:
          'radial-gradient(ellipse 65% 60% at 24% 34%, rgba(245,179,56,0.14), transparent 68%), radial-gradient(ellipse 55% 55% at 88% 18%, rgba(56,189,248,0.11), transparent 65%), radial-gradient(ellipse 60% 50% at 75% 95%, rgba(99,102,241,0.12), transparent 65%), linear-gradient(155deg, #050918 0%, #09132E 48%, #060B1D 100%)',
      }}
    >
      {/* Fine 24K Champagne-Gold Top Rim Highlight & Architectural Corner Brackets */}
      <div className="pointer-events-none absolute inset-x-10 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-amber-300/75 to-transparent" />
      <div className="pointer-events-none absolute inset-x-16 bottom-0 h-[1px] bg-gradient-to-r from-transparent via-amber-400/35 to-transparent" />
      <div className="pointer-events-none absolute top-3.5 left-3.5 w-6 h-6 border-t border-l border-amber-300/35 rounded-tl-xl" />
      <div className="pointer-events-none absolute top-3.5 right-3.5 w-6 h-6 border-t border-r border-amber-300/35 rounded-tr-xl" />
      <div className="pointer-events-none absolute bottom-3.5 left-3.5 w-6 h-6 border-b border-l border-amber-300/25 rounded-bl-xl" />
      <div className="pointer-events-none absolute bottom-3.5 right-3.5 w-6 h-6 border-b border-r border-amber-300/25 rounded-br-xl" />

      {/* Quiet Celestial Starfield */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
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

      {/* Subtle Sacred Mandala Watermark in Upper-Right Cosmic Void */}
      <svg
        viewBox="0 0 240 240"
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-24 w-[380px] h-[380px] opacity-[0.045] animate-spin-slower"
      >
        <circle cx="120" cy="120" r="110" fill="none" stroke="#FDE68A" strokeWidth="0.9" strokeDasharray="3 4" />
        <circle cx="120" cy="120" r="82" fill="none" stroke="#F59E0B" strokeWidth="0.7" />
        {Array.from({ length: 16 }, (_, i) => {
          const a = (i * 22.5 * Math.PI) / 180;
          return (
            <line
              key={i}
              x1={120 + 26 * Math.cos(a)}
              y1={120 + 26 * Math.sin(a)}
              x2={120 + 110 * Math.cos(a)}
              y2={120 + 110 * Math.sin(a)}
              stroke="#FDE68A"
              strokeWidth="0.6"
            />
          );
        })}
      </svg>

      {/* ═══ MAIN CINEMATIC 2-COLUMN HERO STAGE ═══ */}
      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
        {/* ── LEFT STAGE: Sculpted 3D Puri Srimandir Sanctum & Live Navagraha Kalachakra ── */}
        <div className="lg:col-span-5 flex flex-col items-center justify-center">
          <SacredHeroEmblem3D
            isShukla={pakshaInfo?.isShukla ?? true}
            tithiNumber={pakshaInfo?.num ?? 1}
            language={language}
            isOdishaState={p.isOdishaState ?? true}
            stateEn={p.stateEn}
            selectedDate={day?.panjika?.date}
            sunriseMinutes={sunriseMinVal}
          />

          {/* Compact Paksha & Lunar Kala Medallion Strip */}
          {pakshaInfo && (
            <div className="mt-2.5 inline-flex items-center gap-2 rounded-full border border-white/10 bg-[#081026]/85 px-3.5 py-1 text-[11px] font-bold shadow-sm backdrop-blur-md">
              <Moon className="w-3.5 h-3.5 text-amber-300" />
              <span className="text-amber-100">{pakshaInfo.label}</span>
              <span className="text-white/25">•</span>
              <span className="text-sky-300">
                {L(
                  `କଳା ${formatNumber(pakshaInfo.stepInPaksha)}/${formatNumber(15)}`,
                  `कला ${formatNumber(pakshaInfo.stepInPaksha)}/${formatNumber(15)}`,
                  `Kala ${pakshaInfo.stepInPaksha}/15`
                )}
              </span>
              <span className="text-white/25">•</span>
              <span className="text-amber-300 font-mono">
                {formatNumber(pakshaInfo.illumPct)}%
              </span>
            </div>
          )}
        </div>

        {/* ── RIGHT EDITORIAL STAGE: Monumental Tithi + 4-Pillar Panchanga + Sacred Shloka ── */}
        <div className="lg:col-span-7 flex flex-col items-center lg:items-start text-center lg:text-left space-y-4">
          {/* Clean Top Eyebrow Row (Time-of-day & Date Aware!) */}
          <div className="flex flex-wrap items-center justify-center lg:justify-start gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/30 bg-amber-400/10 px-3 py-1 text-[11px] font-bold text-amber-200">
              {!liveAstro.isViewingToday ? (
                <Calendar className="w-3.5 h-3.5 text-amber-300" />
              ) : isDayHour ? (
                <Sun className="w-3.5 h-3.5 text-amber-300" />
              ) : (
                <Moon className="w-3.5 h-3.5 text-amber-300" />
              )}
              <span>
                {liveAstro.isViewingToday
                  ? cleanGreetingText(p.greeting)
                  : p.formattedDateLabel || (day?.panjika?.date ? formatNumber(day.panjika.date) : cleanGreetingText(p.greeting))}
              </span>
            </span>

            {p.locationBadgeLabel && (
              <button
                type="button"
                data-testid="hero-location-state-pill"
                onClick={p.onOpenLocation}
                className={`inline-flex items-center gap-1.5 rounded-full border border-cyan-400/35 bg-cyan-500/12 px-3 py-1 text-[11px] font-bold text-cyan-200 ${
                  p.onOpenLocation ? 'hover:bg-cyan-500/25 hover:border-cyan-300 cursor-pointer transition-colors' : ''
                }`}
              >
                <MapPin className="w-3 h-3 text-cyan-300 shrink-0" />
                <span>{p.locationBadgeLabel}</span>
                {p.onOpenLocation && (
                  <span className="text-[9px] text-amber-300/90 uppercase font-black ml-0.5">
                    ({L('ବଦଳାନ୍ତୁ', 'बदलें', 'Edit')})
                  </span>
                )}
              </button>
            )}

            {p.onOpenSharePoster && (
              <button
                type="button"
                data-testid="hero-whatsapp-poster-btn"
                onClick={p.onOpenSharePoster}
                className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/50 bg-emerald-500/18 hover:bg-emerald-500/30 px-3 py-1 text-[11px] font-black text-emerald-200 cursor-pointer transition-all shadow-sm active:scale-[0.97]"
              >
                <Share2 className="w-3 h-3 text-emerald-300 shrink-0" />
                <span>{posterCtaLabel}</span>
              </button>
            )}

            {p.lunarMonthLabel && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-400/25 bg-sky-500/10 px-3 py-1 text-[11px] font-bold text-sky-200">
                <Sparkles className="w-3 h-3 text-sky-300" />
                <span>{p.lunarMonthLabel}</span>
              </span>
            )}

            {liveAstro.isViewingToday && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-500/12 px-3 py-1 text-[11px] font-bold text-emerald-200">
                <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399] animate-pulse" />
                <span>
                  {L(
                    `ସକ୍ରିୟ (${formatTime(liveAstro.liveIstTimeStr)}) • ${formatNumber(activePanjika?.tithi.percentage ?? 0)}%`,
                    `सक्रिय (${formatTime(liveAstro.liveIstTimeStr)}) • ${formatNumber(activePanjika?.tithi.percentage ?? 0)}%`,
                    `Live (${formatTime(liveAstro.liveIstTimeStr)}) • ${activePanjika?.tithi.percentage ?? 0}%`
                  )}
                </span>
              </span>
            )}
          </div>

          {/* Monumental Royal Tithi Headline */}
          <div className="space-y-1.5 w-full">
            <h2 className="font-serif text-[clamp(1.85rem,4.6vw,3.1rem)] font-black leading-[1.2] tracking-tight bg-gradient-to-b from-white via-amber-100 to-amber-300 bg-clip-text text-transparent drop-shadow-[0_6px_24px_rgba(245,158,11,0.28)]">
              {displayedTithiLabel}
            </h2>

            {/* Tithi Duration & Udaya Clarity Line */}
            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-2 pt-0.5">
              {liveAstro.hasTithiTransitioned && activePanjika?.tithi?.endTime ? (
                <div className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-200/95">
                  <Clock className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                  <span>
                    {L('ସକ୍ରିୟ ଶେଷ:', 'सक्रिय समाप्ति:', 'Active until:')}{' '}
                    {formatTime(activePanjika.tithi.endTime)}
                    {activePanjika.tithi.endTimeNextDay ? L(' (+ପରଦିନ)', ' (+अगला दिन)', ' (+1d)') : ''}
                  </span>
                </div>
              ) : (
                p.tithiDurationStr && (
                  <div className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-200/90">
                    <Clock className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span>{p.tithiDurationStr}</span>
                  </div>
                )
              )}

              {liveAstro.hasTithiTransitioned && (
                <span className="inline-flex items-center gap-1 rounded-full border border-sky-400/35 bg-sky-500/12 px-2.5 py-0.5 text-[10.5px] font-bold text-sky-200">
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
          </div>

          {/* Festivals Golden Ribbon (when present) */}
          {p.festivals && p.festivals.length > 0 && (
            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-1.5">
              {p.festivals.slice(0, 3).map((f) => (
                <span
                  key={f}
                  className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/45 bg-gradient-to-r from-amber-500/20 to-orange-500/15 px-3 py-1 text-[11px] font-bold text-amber-100 shadow-sm"
                >
                  <Sparkles className="w-3 h-3 text-amber-300" />
                  <span>{f}</span>
                </span>
              ))}
            </div>
          )}

          {/* Unified Architectural 4-Pillar Panchanga Matrix (Zero Redundant ISO Dates or Filler Labels!) */}
          <div className="w-full grid grid-cols-2 sm:grid-cols-4 gap-2">
            <div className="rounded-2xl border border-white/10 bg-[#081128]/90 px-3 py-2.5 text-left">
              <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-sky-300/80">
                <Sparkles className="w-3 h-3 shrink-0" />
                <span>{L('ନକ୍ଷତ୍ର', 'नक्षत्र', 'Nakshatra')}</span>
              </div>
              <div className="mt-1 text-xs sm:text-[13px] font-extrabold text-slate-100 leading-snug">
                {displayedNakshatraLabel}
              </div>
              <div className="text-[10px] text-slate-400 font-semibold mt-0.5 leading-snug">
                {L(
                  `ପାଦ ${formatNumber(displayedPada)}`,
                  `पाद ${formatNumber(displayedPada)}`,
                  `Pada ${displayedPada}`
                )}
                {liveAstro.hasNakshatraTransitioned
                  ? ` • ${
                      liveAstro.isPreDawn
                        ? L(`ଆସନ୍ତା ଉଦୟ: ${p.nakshatraLabel}`, `आगामी उदया: ${p.nakshatraLabel}`, `Upcoming: ${p.nakshatraLabel}`)
                        : L(`ଉଦୟ: ${p.nakshatraLabel}`, `उदय: ${p.nakshatraLabel}`, `Udaya: ${p.nakshatraLabel}`)
                    }`
                  : activePanjika?.nakshatra?.endTime
                    ? ` • ${L('ପର୍ଯ୍ୟନ୍ତ', 'तक', 'til')} ${formatTime(activePanjika.nakshatra.endTime)}${
                        activePanjika.nakshatra.endTimeNextDay ? L(' (+ପରଦିନ)', ' (+अगला दिन)', ' (+1d)') : ''
                      }`
                    : ''}
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#081128]/90 px-3 py-2.5 text-left">
              <div className="flex items-center justify-between gap-1 text-[10px] font-bold uppercase tracking-wider text-amber-300/85">
                <span className="flex items-center gap-1.5">
                  <Calendar className="w-3 h-3 shrink-0" />
                  <span>{L('ବାର', 'वार', 'Weekday')}</span>
                </span>
                {liveAstro.isPreDawn && (
                  <span className="rounded-full border border-indigo-400/40 bg-indigo-500/15 px-1.5 py-0.2 text-[8.5px] font-bold normal-case tracking-normal text-indigo-200">
                    {L('ଉଦୟ ପୂର୍ବ', 'उदय पूर्व', 'Pre-Sun')}
                  </span>
                )}
              </div>
              <div className="mt-1 text-xs sm:text-[13px] font-extrabold text-amber-100 leading-snug">
                {p.vaaraLabel}
              </div>
              <div className="text-[10px] text-slate-400 font-semibold mt-0.5 truncate">
                {p.vaaraLordLabel
                  ? L(`ଅଧିପତି: ${p.vaaraLordLabel}`, `स्वामी: ${p.vaaraLordLabel}`, `Lord: ${p.vaaraLordLabel}`)
                  : p.formattedDateLabel || ''}
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#081128]/90 px-3 py-2.5 text-left">
              <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-violet-300/85">
                <Orbit className="w-3 h-3 shrink-0" />
                <span>{L('ଯୋଗ', 'योग', 'Yoga')}</span>
              </div>
              <div className="mt-1 text-xs sm:text-[13px] font-extrabold text-slate-100 truncate">
                {displayedYogaLabel}
              </div>
              <div className="text-[10px] text-slate-400 font-semibold mt-0.5 leading-snug">
                {activePanjika?.yoga?.endTime
                  ? `${L('ପର୍ଯ୍ୟନ୍ତ', 'तक', 'Until')} ${formatTime(activePanjika.yoga.endTime)}${
                      activePanjika.yoga.endTimeNextDay ? L(' (+ପରଦିନ)', ' (+अगला दिन)', ' (+1d)') : ''
                    }`
                  : L('ପଞ୍ଚାଙ୍ଗ ଯୋଗ', 'पंचांग योग', 'Vedic Yoga')}
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#081128]/90 px-3 py-2.5 text-left">
              <div className="flex items-center justify-between gap-1 text-[10px] font-bold uppercase tracking-wider text-emerald-300/85">
                <span className="flex items-center gap-1.5">
                  <Zap className="w-3 h-3 shrink-0" />
                  <span>{L('କରଣ', 'करण', 'Karana')}</span>
                </span>
                {activePanjika?.karana?.nameKey === 'Vishti' && (
                  <span className="rounded-full border border-rose-400/50 bg-rose-500/20 px-1.5 py-0.2 text-[8.5px] font-black normal-case tracking-normal text-rose-200 whitespace-nowrap">
                    ⚠️ {L('ଭଦ୍ରା', 'भद्रा', 'Bhadra')}
                  </span>
                )}
              </div>
              <div className="mt-1 text-xs sm:text-[13px] font-extrabold text-slate-100 leading-snug">
                {displayedKaranaLabel}
              </div>
              <div className="text-[10px] text-slate-400 font-semibold mt-0.5 leading-snug flex flex-wrap items-center gap-x-1">
                {secondKaranaLabel ? (
                  <>
                    <span className="whitespace-nowrap">→ {secondKaranaLabel}</span>
                    {activePanjika?.karana?.endTime && (
                      <span className="whitespace-nowrap text-slate-300">
                        ({formatTime(activePanjika.karana.endTime)}
                        {activePanjika.karana.endTimeNextDay ? L(' (+ପରଦିନ)', ' (+अगला दिन)', ' (+1d)') : ''})
                      </span>
                    )}
                  </>
                ) : activePanjika?.karana?.endTime ? (
                  <span>
                    {L('ପର୍ଯ୍ୟନ୍ତ', 'तक', 'Until')} {formatTime(activePanjika.karana.endTime)}
                    {activePanjika.karana.endTimeNextDay ? L(' (+ପରଦିନ)', ' (+अगला दिन)', ' (+1d)') : ''}
                  </span>
                ) : (
                  <span>{L('ଅର୍ଦ୍ଧ-ତିଥି', 'अर्ध-तिथि', 'Half-Tithi')}</span>
                )}
              </div>
            </div>
          </div>

          {/* Illuminated Complete Daily Bhagavad Gita Shloka Medallion */}
          <blockquote
            data-testid="hero-gita-shloka"
            className="w-full rounded-2xl border border-amber-300/20 border-l-2 border-l-amber-400/80 bg-[#070f25]/85 px-4 py-3 text-left"
          >
            {p.shlokaVerse ? (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-black uppercase tracking-[0.18em] text-amber-300/90">
                    {liveAstro.isViewingToday
                      ? L('ଆଜିର ଗୀତା ଶ୍ଳୋକ', 'आज का गीता श्लोक', "Today's Gita Shloka")
                      : L('ଦିବ୍ୟ ଗୀତା ଶ୍ଳୋକ', 'दिव्य गीता श्लोक', 'Sacred Gita Shloka')}
                  </span>
                  <span className="rounded-full border border-amber-300/30 bg-amber-400/10 px-2 py-0.5 text-[9.5px] font-bold text-amber-200">
                    {p.shlokaVerse.reference}
                  </span>
                </div>
                <p className="whitespace-pre-line font-serif text-[13px] sm:text-sm leading-[1.7] text-amber-100">
                  {p.shlokaVerse.sanskrit}
                </p>
                <p className="text-[11.5px] sm:text-xs italic leading-relaxed text-slate-300/90">
                  “{p.shlokaVerse.meaning}”
                </p>
              </div>
            ) : (
              <p className="text-xs sm:text-[12.5px] italic leading-relaxed text-amber-100/85">
                “{p.shloka}”
              </p>
            )}
          </blockquote>
        </div>
      </div>

      {/* ═══ BOTTOM CELESTIAL TELEMETRY DOCK (4 Cohesive Architectural Glass Pillars) ═══ */}
      {sunTimes && (
        <div className="relative z-10 mt-6 pt-5 border-t border-white/10 grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
          {/* Pillar 1: Sunrise & Surya Rashi */}
          <div className="group relative overflow-hidden rounded-2xl border border-white/10 hover:border-amber-400/40 bg-[#081128]/85 px-3.5 py-3 text-left transition-all">
            <div className="absolute inset-x-4 top-0 h-[2px] bg-gradient-to-r from-transparent via-amber-400/75 to-transparent" />
            <div className="flex items-center justify-between">
              <span className="text-[10px] uppercase tracking-wider font-bold text-amber-300/85">
                {L('ସୂର୍ଯ୍ୟୋଦୟ', 'सूर्योदय', 'Sunrise')}
              </span>
              <Sunrise className="h-4 w-4 text-amber-300" />
            </div>
            <div className="mt-1 text-sm sm:text-base font-black text-white tabular-nums whitespace-nowrap">
              {sunTimes.rise}
            </div>
            {p.suryaRashiLabel && (
              <div className="mt-0.5 text-[10.5px] text-slate-400 truncate">
                {p.suryaRashiLabel}
              </div>
            )}
          </div>

          {/* Pillar 2: Regional Solar Date / Regional Calendar & Era */}
          <div className="group relative overflow-hidden rounded-2xl border border-amber-300/25 hover:border-amber-300/55 bg-gradient-to-b from-amber-500/[0.08] to-[#081128]/90 px-3.5 py-3 text-left transition-all">
            <div className="absolute inset-x-4 top-0 h-[2px] bg-gradient-to-r from-transparent via-yellow-300/85 to-transparent" />
            <div className="flex items-center justify-between">
              <span className="text-[10px] uppercase tracking-wider font-bold text-amber-200/90 truncate pr-1">
                {(p.isOdishaState ?? true)
                  ? L('ସୌର ମାସ ଓ ତାରିଖ', 'सौर मास व दिनांक', 'Solar Date')
                  : p.regionalDateTitle || L('ଚାନ୍ଦ୍ର ମାସ ଓ ପକ୍ଷ', 'चंद्र मास व पक्ष', 'Lunar Month')}
              </span>
              <Calendar className="h-4 w-4 text-amber-300 shrink-0" />
            </div>
            <div className="mt-1 font-serif text-sm sm:text-base font-black text-amber-100 truncate">
              {(p.isOdishaState ?? true)
                ? p.odiaSolarLabel ||
                  (day ? `${L('ତାରିଖ', 'दिनांक', 'Day')} ${formatNumber(day.dayOfMonth)}` : '')
                : p.regionalDateLabel ||
                  p.lunarMonthLabel ||
                  (day ? `${L('ତାରିଖ', 'दिनांक', 'Day')} ${formatNumber(day.dayOfMonth)}` : '')}
            </div>
            <div className="mt-0.5 text-[10.5px] text-amber-300/80 font-semibold truncate">
              {!(p.isOdishaState ?? true) && p.regionalEraSubtitle
                ? p.regionalEraSubtitle
                : p.odiaEraSubtitle || p.formattedDateLabel || (day?.panjika?.date ? formatNumber(day.panjika.date) : '')}
            </div>
          </div>

          {/* Pillar 3: Moonrise (+ Next Day / No Rise indicator), Moonset & Chandra Rashi */}
          <div className="group relative overflow-hidden rounded-2xl border border-white/10 hover:border-sky-400/40 bg-[#081128]/85 px-3.5 py-3 text-left transition-all">
            <div className="absolute inset-x-4 top-0 h-[2px] bg-gradient-to-r from-transparent via-sky-400/75 to-transparent" />
            <div className="flex items-center justify-between gap-1">
              <span className="text-[10px] uppercase tracking-wider font-bold text-sky-300/85">
                {L('ଚନ୍ଦ୍ରୋଦୟ', 'चंद्रोदय', 'Moonrise')}
              </span>
              {sunTimes.noMoonrise ? (
                <span className="rounded-full border border-amber-400/35 bg-amber-500/15 px-1.5 py-0.5 text-[8.5px] font-bold text-amber-200 whitespace-nowrap">
                  {sunTimes.moonrise ? `${sunTimes.moonrise} ${L('(+୧ଦ)', '(+१दि)', '(+1d)')}` : L('ପରଦିନ', 'अगला दिन', 'Next Day')}
                </span>
              ) : sunTimes.moonriseNextDay ? (
                <span className="rounded-full border border-sky-400/35 bg-sky-500/15 px-1.5 py-0.5 text-[8.5px] font-bold text-sky-200 whitespace-nowrap">
                  {L('+ ପରଦିନ', '+ अगला दिन', '+ Next Day')}
                </span>
              ) : (
                <MoonStar className="h-4 w-4 text-sky-300" />
              )}
            </div>
            <div className="mt-1 text-sm sm:text-base font-black text-white tabular-nums whitespace-nowrap">
              {sunTimes.noMoonrise ? L('ଚନ୍ଦ୍ରୋଦୟ ନାହିଁ', 'चंद्रोदय नहीं', 'No Rise') : sunTimes.moonrise}
            </div>
            <div className="mt-0.5 text-[10.5px] text-slate-400 truncate">
              {sunTimes.moonset
                ? `${L('ଚନ୍ଦ୍ରାସ୍ତ', 'चंद्रास्त', 'Set')}: ${sunTimes.moonset}${
                    sunTimes.moonsetNextDay ? L(' (+୧ଦ)', ' (+१दि)', ' (+1d)') : ''
                  }${p.chandraRashiLabel ? ` • ${p.chandraRashiLabel}` : ''}`
                : p.chandraRashiLabel || ''}
            </div>
          </div>

          {/* Pillar 4: Sunset & Lahiri Ayanamsa */}
          <div className="group relative overflow-hidden rounded-2xl border border-white/10 hover:border-indigo-400/40 bg-[#081128]/85 px-3.5 py-3 text-left transition-all">
            <div className="absolute inset-x-4 top-0 h-[2px] bg-gradient-to-r from-transparent via-indigo-400/75 to-transparent" />
            <div className="flex items-center justify-between">
              <span className="text-[10px] uppercase tracking-wider font-bold text-indigo-300/85">
                {L('ସୂର୍ଯ୍ୟାସ୍ତ', 'सूर्यास्त', 'Sunset')}
              </span>
              <Sunset className="h-4 w-4 text-indigo-300" />
            </div>
            <div className="mt-1 text-sm sm:text-base font-black text-white tabular-nums whitespace-nowrap">
              {sunTimes.set}
            </div>
            <div className="mt-0.5 text-[10.5px] text-slate-400 truncate flex items-center gap-1">
              <Compass className="h-3 w-3 text-indigo-300 shrink-0" />
              <span>
                {L('ଅୟନାଂଶ', 'अयनांश', 'Ayanamsa')}{' '}
                {formatNumber((activePanjika?.ayanamsa ?? 24.13).toFixed(2))}°
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Serene Vedic Dinamana (Day Length & Danda-Pala) Footer */}
      {dayLength && (
        <div className="relative z-10 mt-4 flex items-center justify-center gap-2.5 text-[10.5px] sm:text-[11px] font-bold text-amber-200/85">
          <span className="h-px flex-1 max-w-[140px] bg-gradient-to-r from-transparent to-amber-300/40" />
          <Sparkles className="h-3.5 w-3.5 text-amber-300 shrink-0" />
          <span className="tracking-wide text-center">
            {L(
              `ଦିନମାନ: ${formatNumber(dayLength.h)} ଘଣ୍ଟା ${formatNumber(dayLength.m)} ମିନିଟ୍ (${formatNumber(dayLength.ghati)} ଘଟୀ ${formatNumber(dayLength.pala)} ପଳ)`,
              `दिनमान: ${formatNumber(dayLength.h)} घंटे ${formatNumber(dayLength.m)} मिनट (${formatNumber(dayLength.ghati)} घटी ${formatNumber(dayLength.pala)} पल)`,
              `Day Length: ${formatNumber(dayLength.h)}h ${formatNumber(dayLength.m)}m (${formatNumber(dayLength.ghati)} Ghati ${formatNumber(dayLength.pala)} Pala)`
            )}
          </span>
          <Sparkles className="h-3.5 w-3.5 text-amber-300 shrink-0" />
          <span className="h-px flex-1 max-w-[140px] bg-gradient-to-l from-transparent to-amber-300/40" />
        </div>
      )}
    </section>
  );
};
