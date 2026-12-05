// ============================================================================
//  DIVINE COMMAND CENTER — "Day's Kalachakra" (Real-Time Vedic & Astronomical HUD)
//  • Live IST Clock + Authentic Vedic Dandatmaka Clock (Danda : Pala : Vipala from Sunrise)
//  • 3D-Styled Celestial Horizon Arc tracking Sun (Day) / Moon (Night) transit (dark sky panel)
//  • Live 6-Window Muhurta & Bela Status Matrix with real-time countdowns (theme cards)
//  • `part` renders only the clock ('clock'), only the 6 windows ('events') or both ('all')
// ============================================================================
import React, { useEffect, useMemo, useState } from 'react';
import { useI18n } from '../../localization/i18n';
import { DayPanjika, MuhurtaWindow } from '../../types/panjika';
import { MoonStar, Sunrise, Sunset, Sparkles, ShieldAlert, Clock, Calendar } from 'lucide-react';
import { clockToIstInstant, pad2, parseClock } from './divineTime';
import { TwinkleStars } from '../common/TwinkleStars';
import type { NavTab } from '../layout/NavigationBar';
import {
  CivilDateParts,
  IST_OFFSET_MS,
  addCivilDays,
  getCivilWeekday,
  getIstCivilDateParts,
} from '../../core/astronomy/istTime';
import {
  FULL_MONTHS_I18N,
  WEEKDAYS_FULL_I18N,
  useVisibilitySafeInterval,
} from '../../core/perf/useFrameThrottle';

interface Props {
  panjika: DayPanjika;
  tomorrowSunrise: string;
  yesterdaySunset?: string;
  selectedDate?: string;
  /** @deprecated Shortcuts now live in one bridges row on the Muhurat tab; kept for API compatibility. */
  onNavigate?: (tab: NavTab) => void;
  /** Which part to render: the sky clock, the 6 key windows, or both (default). */
  part?: 'all' | 'clock' | 'events';
}

type Status = 'live' | 'soon' | 'done' | 'scheduled';

interface EventRow {
  key: string;
  win: MuhurtaWindow;
  good: boolean;
  label: string;
  subLabel: string;
  status: Status;
  remainingMs: number;
  progressPct: number;
}

export const DivineCommandCenter: React.FC<Props> = React.memo(({ panjika, tomorrowSunrise, yesterdaySunset, selectedDate, part = 'all' }) => {
  const { language, formatNumber, formatTime } = useI18n();
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    setNow(new Date());
  }, [selectedDate, panjika.date]);

  const targetDateStr = selectedDate || panjika.date;
  const istNowParts = getIstCivilDateParts(now);
  const todayIso = `${istNowParts.year}-${pad2(istNowParts.month + 1)}-${pad2(istNowParts.day)}`;
  const isViewingToday = !targetDateStr || targetDateStr === todayIso;

  useVisibilitySafeInterval(() => setNow(new Date()), isViewingToday ? 1000 : null);

  const L = (or: string, hi: string, en: string) =>
    language === 'or' ? or : language === 'hi' ? hi : en;

  const targetParts: CivilDateParts = useMemo(() => {
    if (!isViewingToday && targetDateStr) {
      const [y, m, d] = targetDateStr.split('-').map(Number);
      if (y && m && d) return { year: y, month: m - 1, day: d };
    }
    return istNowParts;
  }, [isViewingToday, targetDateStr, istNowParts.year, istNowParts.month, istNowParts.day]);

  const sunrise = clockToIstInstant(targetParts, panjika.sunrise, 0);
  const sunset = clockToIstInstant(targetParts, panjika.sunset, 0);
  const isDay = isViewingToday ? !!(sunrise && sunset && now >= sunrise && now < sunset) : true;
  const isPreDawn = isViewingToday && !!(sunrise && now < sunrise);

  const nextRise = isPreDawn
    ? sunrise
    : clockToIstInstant(targetParts, tomorrowSunrise, 1);

  const nextTarget = isDay ? sunset : nextRise;
  const nextLabel = !isViewingToday
    ? L('ଦିନମାନ ଅବଧି', 'दिनमान अवधि', 'Daylight Span')
    : isDay
      ? L('ସୂର୍ଯ୍ୟାସ୍ତ ପର୍ଯ୍ୟନ୍ତ', 'सूर्यास्त तक', 'Until Sunset')
      : L('ସୂର୍ଯ୍ୟୋଦୟ ପର୍ଯ୍ୟନ୍ତ', 'सूर्योदय तक', 'Until Sunrise');

  const nightStart = isPreDawn
    ? (yesterdaySunset
        ? clockToIstInstant(addCivilDays(targetParts, -1), yesterdaySunset, 0)
        : sunset
          ? new Date(sunset.getTime() - 86400000)
          : null)
    : sunset;
  const cycleStart = isDay ? sunrise : nightStart;
  const cycleEnd = isDay ? sunset : nextRise;
  const progress = !isViewingToday
    ? 0.5
    : cycleStart && cycleEnd && cycleEnd > cycleStart
      ? Math.min(1, Math.max(0, (now.getTime() - cycleStart.getTime()) / (cycleEnd.getTime() - cycleStart.getTime())))
      : 0;

  // Authentic Vedic Ishta-Kala (Danda : Pala : Vipala elapsed since Sunrise in IST)
  const lastSunrise = sunrise
    ? now >= sunrise
      ? sunrise
      : new Date(sunrise.getTime() - 86400000)
    : new Date(now.getTime() - 21600000);
  const secSinceSunrise = isViewingToday ? Math.max(0, (now.getTime() - lastSunrise.getTime()) / 1000) : 0;
  const danda = Math.floor(secSinceSunrise / 1440) % 60;
  const pala = Math.floor((secSinceSunrise % 1440) / 24);
  const vipala = Math.floor(((secSinceSunrise % 24) / 24) * 60);

  // Derive Vijaya Muhurta window dynamically (11th Muhurta of 15-Muhurta Dinamana, synced with odia_calendar_engine)
  const vijayaWindow: MuhurtaWindow = useMemo(() => {
    const sr = parseClock(panjika.sunrise);
    const ss = parseClock(panjika.sunset);
    const srMin = sr ? sr.h * 60 + sr.m : 360;
    const ssMin = ss && (ss.h * 60 + ss.m) > srMin ? ss.h * 60 + ss.m : srMin + 720;
    const dayMin = ssMin - srMin;
    const vStartMin = Math.round(srMin + (dayMin * 10) / 15);
    const vEndMin = Math.round(srMin + (dayMin * 11) / 15);
    const fmt = (totMin: number) => {
      const h = Math.floor(totMin / 60) % 24;
      const m = totMin % 60;
      const ap = h >= 12 ? 'PM' : 'AM';
      const h12 = h % 12 === 0 ? 12 : h % 12;
      return `${pad2(h12)}:${pad2(m)} ${ap}`;
    };
    return { nameKey: 'vijaya', start: fmt(vStartMin), end: fmt(vEndMin), isAuspicious: true };
  }, [panjika.sunrise, panjika.sunset]);

  const isAbhijitGood = panjika.muhurtas.abhijit.isAuspicious !== false;

  const events: EventRow[] = [
    {
      key: 'brahma',
      win: panjika.muhurtas.brahmaMuhurta,
      good: true,
      label: L('ବ୍ରହ୍ମ ମୁହୂର୍ତ୍ତ', 'ब्रह्म मुहूर्त', 'Brahma Muhurta'),
      subLabel: L('ଧ୍ୟାନ ଓ ବେଦ ପାଠ', 'ध्यान व वेद पाठ', 'Meditation & Study'),
      status: 'done',
      remainingMs: 0,
      progressPct: 100,
    },
    {
      key: 'abhijit',
      win: panjika.muhurtas.abhijit,
      good: isAbhijitGood,
      label: L('ଅଭିଜିତ୍ ମୁହୂର୍ତ୍ତ', 'अभिजित् मुहूर्त', 'Abhijit Muhurta'),
      subLabel: isAbhijitGood
        ? L('ସର୍ବକାର୍ଯ୍ୟ ସିଦ୍ଧି', 'सर्वकार्य सिद्धि', 'All Auspicious Works')
        : L('ବୁଧବାର ବର୍ଜ୍ୟ (ଅଶୁଭ)', 'बुधवार को वर्जित', 'Avoid on Wednesdays'),
      status: 'done',
      remainingMs: 0,
      progressPct: 100,
    },
    {
      key: 'vijaya',
      win: vijayaWindow,
      good: true,
      label: L('ବିଜୟ ମୁହୂର୍ତ୍ତ', 'विजय मुहूर्त', 'Vijaya Muhurta'),
      subLabel: L('ଯାତ୍ରା ଓ ବିଜୟ ଯୋଗ', 'यात्रा व विजय योग', 'Victory & Enterprise'),
      status: 'done',
      remainingMs: 0,
      progressPct: 100,
    },
    {
      key: 'rahu',
      win: panjika.muhurtas.rahuKaal,
      good: false,
      label: L('ରାହୁ କାଳ', 'राहु काल', 'Rahu Kaal'),
      subLabel: L('ଶୁଭ କାର୍ଯ୍ୟ ବର୍ଜନୀୟ', 'शुभ कार्य वर्जित', 'Avoid New Starts'),
      status: 'done',
      remainingMs: 0,
      progressPct: 100,
    },
    {
      key: 'yama',
      win: panjika.muhurtas.yamaganda,
      good: false,
      label: L('ୟମଗଣ୍ଡ କାଳ', 'यमगण्ड काल', 'Yamaganda'),
      subLabel: L('ଯାତ୍ରା ଓ ମଙ୍ଗଳ ବର୍ଜନ', 'यात्रा व मंगल वर्जित', 'Inauspicious Period'),
      status: 'done',
      remainingMs: 0,
      progressPct: 100,
    },
    {
      key: 'gulika',
      win: panjika.muhurtas.gulika,
      good: false,
      label: L('ଗୁଳିକ କାଳ', 'गुलिक काल', 'Gulika Kaal'),
      subLabel: L('ଶୁଭ ଆରମ୍ଭ ସତର୍କତା', 'शुभ आरंभ में सावधानी', 'Caution • Non-Auspicious'),
      status: 'done',
      remainingMs: 0,
      progressPct: 100,
    },
  ].map((e) => {
    if (!isViewingToday) {
      return { ...e, status: 'scheduled' as Status, remainingMs: 0, progressPct: 0 };
    }
    const start = clockToIstInstant(targetParts, e.win.start, 0);
    const end = clockToIstInstant(targetParts, e.win.end, 0);
    let status: Status = 'done';
    let remainingMs = 0;
    let progressPct = 100;
    if (start && end) {
      if (now >= start && now < end) {
        status = 'live';
        remainingMs = end.getTime() - now.getTime();
        progressPct = Math.round(((now.getTime() - start.getTime()) / Math.max(1, end.getTime() - start.getTime())) * 100);
      } else if (now < start) {
        status = 'soon';
        remainingMs = start.getTime() - now.getTime();
        progressPct = 0;
      }
    }
    return { ...e, status, remainingMs, progressPct };
  });

  const fmtMs = (ms: number): string => {
    const total = Math.max(0, Math.floor(ms / 1000));
    return formatNumber(
      `${pad2(Math.floor(total / 3600))}:${pad2(Math.floor(total / 60) % 60)}:${pad2(total % 60)}`
    );
  };

  // Pure IST clock readout (100% accurate regardless of phone/browser timezone!)
  const istShiftedNow = new Date(now.getTime() + IST_OFFSET_MS);
  const clockH24 = istShiftedNow.getUTCHours();
  const clockStr = formatNumber(
    `${pad2(clockH24 % 12 === 0 ? 12 : clockH24 % 12)}:${pad2(istShiftedNow.getUTCMinutes())}:${pad2(istShiftedNow.getUTCSeconds())}`
  );
  const ampm =
    language === 'en'
      ? clockH24 >= 12
        ? 'PM'
        : 'AM'
      : clockH24 < 4
        ? L('ନିଶୀଥ', 'निशीथ', 'AM')
        : clockH24 < 7
          ? L('ପ୍ରାତଃ', 'प्रातः', 'AM')
          : clockH24 < 12
            ? L('ପୂର୍ବାହ୍ନ', 'पूर्वाह्न', 'AM')
            : clockH24 < 17
              ? L('ଅପରାହ୍ନ', 'अपराह्न', 'PM')
              : clockH24 < 20
                ? L('ସନ୍ଧ୍ୟା', 'सायं', 'PM')
                : L('ରାତ୍ରି', 'रात्रि', 'PM');
  const targetWeekday = getCivilWeekday(targetParts);
  const dateStr = `${WEEKDAYS_FULL_I18N[language][targetWeekday]}, ${formatNumber(targetParts.day)} ${FULL_MONTHS_I18N[language][targetParts.month]} ${formatNumber(targetParts.year)}`;
  const daySpanMs = sunrise && sunset && sunset > sunrise ? sunset.getTime() - sunrise.getTime() : 0;

  // 3D Celestial Arc Orb coordinates (angle from PI to 0 along semi-circle)
  const arcAngle = Math.PI * (1 - progress);
  const orbX = 110 + 82 * Math.cos(arcAngle);
  const orbY = 66 - 50 * Math.sin(arcAngle);

  // ── Sky panel: 3D horizon arc + live IST & Vedic clock (stays dark in every theme — it is the sky) ──
  const clockPanel = (
    <div
      data-testid="dcc-sky-panel"
      className="flex w-full min-w-0 flex-col items-center justify-between rounded-2xl border border-amber-400/25 p-4 shadow-inner"
      style={{ background: 'linear-gradient(180deg, #10162f 0%, #070a17 100%)' }}
    >
      {/* 3D Celestial Horizon Dome SVG */}
      <div className="relative w-full max-w-[250px] pt-1">
        <svg viewBox="0 0 220 90" className="w-full overflow-visible" aria-hidden="true">
          <defs>
            <linearGradient id="horizonArcGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor={isDay ? '#fb923c' : '#818cf8'} stopOpacity="0.65" />
              <stop offset="50%" stopColor={isDay ? '#fef08a' : '#38bdf8'} stopOpacity="1" />
              <stop offset="100%" stopColor={isDay ? '#ea580c' : '#a78bfa'} stopOpacity="0.7" />
            </linearGradient>
            <linearGradient id="skyDomeFill" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor={isDay ? '#fbbf24' : '#6366f1'} stopOpacity="0.18" />
              <stop offset="70%" stopColor={isDay ? '#f97316' : '#312e81'} stopOpacity="0.06" />
              <stop offset="100%" stopColor="#020617" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="horizonDiscGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="rgba(251,191,36,0.06)" />
              <stop offset="50%" stopColor="rgba(56,189,248,0.16)" />
              <stop offset="100%" stopColor="rgba(251,191,36,0.06)" />
            </linearGradient>
            <radialGradient id="orbGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={isDay ? '#ffffff' : '#f0f9ff'} stopOpacity="0.95" />
              <stop offset="35%" stopColor={isDay ? '#fbbf24' : '#38bdf8'} stopOpacity="0.6" />
              <stop offset="100%" stopColor="#000000" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="orbSphere" cx="35%" cy="32%" r="65%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="45%" stopColor={isDay ? '#fde047' : '#bae6fd'} />
              <stop offset="100%" stopColor={isDay ? '#d97706' : '#0284c7'} />
            </radialGradient>
            <filter id="orbDropGlow" x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="2.2" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Soft Twilight Celestial Sky Dome */}
          <path d="M 28 66 A 82 50 0 0 1 192 66 Z" fill="url(#skyDomeFill)" />

          {/* 3D Layered Perspective Horizon Stage */}
          <ellipse cx="110" cy="66" rx="90" ry="12" fill="url(#horizonDiscGrad)" stroke="rgba(251,191,36,0.28)" strokeWidth="0.9" />
          <ellipse cx="110" cy="66" rx="64" ry="7" fill="none" stroke="rgba(148,163,184,0.2)" strokeWidth="0.7" strokeDasharray="2 3" />
          <line x1="20" y1="66" x2="200" y2="66" stroke="rgba(148,163,184,0.22)" strokeWidth="0.8" />

          {/* Background Celestial Orbit Path & Degree Ticks */}
          <path d="M 28 66 A 82 50 0 0 1 192 66" fill="none" stroke="rgba(148,163,184,0.22)" strokeWidth="2.4" strokeDasharray="3.5 3.5" />
          {[30, 60, 90, 120, 150].map((deg) => {
            const rad = (deg * Math.PI) / 180;
            return (
              <line
                key={deg}
                x1={110 + 78 * Math.cos(rad)}
                y1={66 - 47.5 * Math.sin(rad)}
                x2={110 + 85 * Math.cos(rad)}
                y2={66 - 52 * Math.sin(rad)}
                stroke={deg === 90 ? 'rgba(251,191,36,0.7)' : 'rgba(148,163,184,0.3)'}
                strokeWidth={deg === 90 ? '1.3' : '0.8'}
              />
            );
          })}

          {/* Zenith Abhijit Peak Diamond */}
          <polygon points="110,12 113,16 110,20 107,16" fill="#fde047" opacity="0.85" />

          {/* Active Traversed Path */}
          <path
            d="M 28 66 A 82 50 0 0 1 192 66"
            pathLength={100}
            fill="none"
            stroke="url(#horizonArcGrad)"
            strokeWidth="3.2"
            strokeDasharray={100}
            strokeDashoffset={100 * (1 - progress)}
            strokeLinecap="round"
          />

          {/* Vertical Altitude Projection Beam & Horizon Ground Shadow */}
          <line
            x1={orbX}
            y1={orbY}
            x2={orbX}
            y2={66}
            stroke={isDay ? 'rgba(253,224,71,0.38)' : 'rgba(56,189,248,0.38)'}
            strokeWidth="0.9"
            strokeDasharray="2 2"
          />
          <ellipse cx={orbX} cy={66} rx="6.5" ry="2.2" fill={isDay ? 'rgba(251,191,36,0.45)' : 'rgba(56,189,248,0.45)'} />

          {/* Live 3D Specular Sun / Moon Orb with Rotating Corona Mandala */}
          <circle cx={orbX} cy={orbY} r="17" fill="url(#orbGlow)" />
          <g transform={`translate(${orbX} ${orbY})`}>
            <circle cx="0" cy="0" r="10.5" fill="none" stroke={isDay ? '#fde047' : '#7dd3fc'} strokeWidth="1" strokeDasharray="2.5 2.5" opacity="0.8">
              <animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="16s" repeatCount="indefinite" />
            </circle>
          </g>
          <circle cx={orbX} cy={orbY} r="6.2" fill="url(#orbSphere)" stroke="#ffffff" strokeWidth="0.9" filter="url(#orbDropGlow)" />

          {/* East (Sunrise) & West (Sunset) Horizon Beacon Nodes */}
          <circle cx="28" cy="66" r="4.2" fill="rgba(251,146,60,0.28)" />
          <circle cx="28" cy="66" r="2.2" fill="#fb923c" />
          <circle cx="192" cy="66" r="4.2" fill="rgba(244,63,94,0.28)" />
          <circle cx="192" cy="66" r="2.2" fill="#f43f5e" />

          <text x="28" y="83" textAnchor="middle" fill="#fdba74" fontSize="7.2" fontWeight="bold">
            {isDay ? L('ଉଦୟ', 'उदय', 'RISE') : L('ଅସ୍ତ', 'अस्त', 'SET')}
          </text>
          <text x="192" y="83" textAnchor="middle" fill="#fda4af" fontSize="7.2" fontWeight="bold">
            {isDay ? L('ଅସ୍ତ', 'अस्त', 'SET') : L('ଉଦୟ', 'उदय', 'RISE')}
          </text>
        </svg>
      </div>

      {/* Live Ticking Clock (Today) OR Selected Date Sunrise-Sunset Headline */}
      <div className="text-center my-1">
        {isViewingToday ? (
          <div className="max-w-full whitespace-nowrap leading-none font-bold tracking-tight text-amber-100 tabular-nums text-center text-[clamp(1.5rem,7vw,2.25rem)] drop-shadow-[0_2px_12px_rgba(251,191,36,0.3)]">
            {clockStr}
            <span className="ml-1.5 text-base text-amber-300/90">{ampm}</span>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-center gap-x-2 text-base font-bold text-amber-100 tabular-nums">
            <span className="inline-flex items-center gap-1">
              <Sunrise className="h-4 w-4 text-amber-300" aria-hidden="true" />
              {formatTime(panjika.sunrise)}
            </span>
            <span>–</span>
            <span className="inline-flex items-center gap-1">
              <Sunset className="h-4 w-4 text-orange-300" aria-hidden="true" />
              {formatTime(panjika.sunset)}
            </span>
          </div>
        )}
        <div className="mt-1.5 text-center text-sm font-medium text-slate-300 text-balance px-1">{dateStr}</div>
      </div>

      {/* Next Milestone Countdown Box */}
      <div className="mt-2 w-full rounded-xl border border-amber-400/35 bg-amber-500/10 px-3 py-2 text-center">
        <div className="text-xs font-semibold text-amber-300">{nextLabel}</div>
        <div className="text-lg font-bold text-amber-100 tabular-nums">
          {isViewingToday
            ? nextTarget
              ? fmtMs(nextTarget.getTime() - now.getTime())
              : '--:--:--'
            : daySpanMs > 0
              ? fmtMs(daySpanMs)
              : '--:--:--'}
        </div>
      </div>

      {/* Cycle Progress Bar */}
      <div className="mt-2.5 w-full">
        <div className="mb-1 flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-xs font-semibold text-slate-300">
          <span className="whitespace-nowrap tabular-nums">
            {formatTime(isDay ? panjika.sunrise : isPreDawn ? (yesterdaySunset || panjika.sunset) : panjika.sunset)}
          </span>
          <span className="shrink-0 text-amber-300 font-bold">
            {!isViewingToday
              ? L('ସୂର୍ଯ୍ୟୋଦୟ – ସୂର୍ଯ୍ୟାସ୍ତ', 'सूर्योदय – सूर्यास्त', 'Sunrise – Sunset')
              : `${isDay ? L('ଦିବା', 'दिन', 'Day') : L('ରାତ୍ରି', 'रात्रि', 'Night')} ${formatNumber(Math.round(progress * 100))}%`}
          </span>
          <span className="whitespace-nowrap text-right tabular-nums">
            {formatTime(isDay ? panjika.sunset : isPreDawn ? panjika.sunrise : tomorrowSunrise)}
          </span>
        </div>
        <div className="h-2 overflow-hidden rounded-full border border-slate-700/70 bg-slate-900 p-[1px]">
          <div
            className={`h-full rounded-full transition-all duration-1000 ${
              isDay
                ? 'bg-gradient-to-r from-orange-500 via-amber-400 to-yellow-200'
                : 'bg-gradient-to-r from-indigo-500 via-cyan-400 to-amber-200'
            }`}
            style={{ width: `${Math.max(3, Math.round(progress * 100))}%` }}
          />
        </div>
      </div>
    </div>
  );

  // ── 6 key windows (Brahma, Abhijit, Vijaya, Rahu, Yamaganda, Gulika) with live status ──
  const eventsGrid = (
    <div className={`grid min-w-0 grid-cols-1 gap-2 sm:grid-cols-2 ${part === 'events' ? 'lg:grid-cols-3' : ''}`}>
      {events.map((e) => {
        const tone = e.good ? 'good' : 'bad';
        return (
          <div
            key={e.key}
            data-testid={`dcc-event-${e.key}`}
            className={`relative rounded-2xl border p-3 flex flex-col justify-between gap-1 transition-colors ${
              e.status === 'live'
                ? tone === 'good'
                  ? 'border-dj-good bg-dj-good/10'
                  : 'border-dj-bad bg-dj-bad/10'
                : e.status === 'done'
                  ? 'border-dj-line bg-dj-surface-2 opacity-60'
                  : 'border-dj-line bg-dj-surface-2'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <span
                className={`flex min-w-0 items-center gap-1.5 text-sm font-semibold leading-snug ${
                  e.good ? 'text-dj-good' : 'text-dj-bad'
                }`}
              >
                {e.good ? (
                  <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
                ) : (
                  <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
                )}
                <span className="break-words">{e.label}</span>
              </span>
              <span
                className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ${
                  e.status === 'live'
                    ? e.good
                      ? 'bg-dj-good/15 text-dj-good'
                      : 'bg-dj-bad/15 text-dj-bad'
                    : e.status === 'soon'
                      ? 'bg-dj-accent/15 text-dj-accent'
                      : e.status === 'scheduled'
                        ? e.good
                          ? 'bg-dj-good/15 text-dj-good'
                          : 'bg-dj-bad/15 text-dj-bad'
                        : 'bg-dj-line text-dj-muted'
                }`}
              >
                {e.status === 'live'
                  ? L('● ଚାଲିଛି', '● चालू', '● LIVE')
                  : e.status === 'soon'
                    ? L('ଆସୁଛି', 'आगामी', 'SOON')
                    : e.status === 'scheduled'
                      ? e.good
                        ? L('ଶୁଭ', 'शुभ', 'GOOD')
                        : L('ବର୍ଜନ', 'वर्जित', 'AVOID')
                      : L('ସମ୍ପନ୍ନ', 'समाप्त', 'DONE')}
              </span>
            </div>

            <div className="text-base font-semibold text-dj-text leading-snug tabular-nums">
              {formatTime(e.win.start)} – {formatTime(e.win.end)}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-x-2 text-xs">
              <span className="min-w-0 text-dj-muted leading-snug">{e.subLabel}</span>
              {(e.status === 'live' || e.status === 'soon' || e.status === 'done') && (
                <span
                  className={`shrink-0 font-semibold tabular-nums ${
                    e.status === 'live' ? 'text-dj-text' : e.status === 'soon' ? 'text-dj-accent' : 'text-dj-muted'
                  }`}
                >
                  {e.status === 'live'
                    ? `${L('ଶେଷ:', 'शेष:', 'Left:')} ${fmtMs(e.remainingMs)}`
                    : e.status === 'soon'
                      ? `${L('ଆରମ୍ଭ:', 'प्रारंभ:', 'In:')} ${fmtMs(e.remainingMs)}`
                      : L('ସରିଗଲା', 'समाप्त', 'Ended')}
                </span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );

  if (part === 'events') {
    return (
      <section data-testid="dcc-events-card" className="dj-gloss rounded-3xl border border-dj-line bg-dj-surface text-dj-text p-4 sm:p-5">
        <h3 className="mb-2.5 text-base font-semibold flex items-center gap-2">
          {L('ମୁଖ୍ୟ ମୁହୂର୍ତ୍ତ ଓ ବର୍ଜିତ କାଳ', 'मुख्य मुहूर्त व वर्जित काल', 'Key muhurats & times to avoid')}
          <TwinkleStars seed={12} />
        </h3>
        {eventsGrid}
      </section>
    );
  }

  return (
    <section
      data-testid="dcc-kalachakra-card"
      className="dj-gloss relative overflow-hidden rounded-3xl border border-dj-line bg-dj-surface text-dj-text flex flex-col"
    >
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-dj-line px-4 py-2.5 sm:px-5">
        <h3 className="flex items-center gap-2 text-base font-semibold">
          {isViewingToday ? (
            <span className="relative flex h-2.5 w-2.5 shrink-0" aria-hidden="true">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-dj-good opacity-60" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-dj-good" />
            </span>
          ) : (
            <Calendar className="h-4 w-4 shrink-0 text-dj-info" aria-hidden="true" />
          )}
          {isViewingToday
            ? L('ଦିନର କାଳଚକ୍ର', 'दिन का कालचक्र', "Day's Kalachakra")
            : L('ଚୟନିତ ଦିନର କାଳଚକ୍ର', 'चयनित दिन का कालचक्र', 'Kalachakra of the selected day')}
        </h3>

        <div className="flex flex-wrap items-center gap-1.5">
          {isViewingToday ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-dj-accent/30 bg-dj-accent/10 px-2.5 py-0.5 text-xs font-semibold text-dj-accent tabular-nums">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {L('ଇଷ୍ଟ କାଳ:', 'इष्ट काल:', 'Vedic Time:')} {formatNumber(pad2(danda))}:{formatNumber(pad2(pala))}:{formatNumber(pad2(vipala))}{' '}
                <span className="font-normal opacity-80">{L('ଦ:ପ:ବି', 'दं:प:वि', 'D:P:V')}</span>
              </span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full border border-dj-info/30 bg-dj-info/10 px-2.5 py-0.5 text-xs font-semibold text-dj-info">
              <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{L('ଚୟନିତ ତାରିଖ', 'चयनित तिथि', 'Selected Date')}</span>
            </span>
          )}
          <span className="inline-flex items-center gap-1 rounded-full border border-dj-line bg-dj-surface-2 px-2.5 py-0.5 text-xs font-semibold text-dj-text">
            {isDay ? <Sunrise className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" /> : <MoonStar className="h-3.5 w-3.5 text-dj-info" aria-hidden="true" />}
            {!isViewingToday
              ? L('ମୁହୂର୍ତ୍ତ ସାରଣୀ', 'मुहूर्त सारणी', 'Almanac')
              : isDay
                ? L('ଦିବା ମାନ', 'दिवा मान', 'Daytime')
                : L('ରାତ୍ରି ମାନ', 'रात्रि मान', 'Night')}
          </span>
        </div>
      </div>

      {part === 'clock' ? (
        <div className="p-3 sm:p-4">{clockPanel}</div>
      ) : (
        <div className="grid grid-cols-1 gap-3 p-3 sm:p-4 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-5 flex">{clockPanel}</div>
          <div className="lg:col-span-7">{eventsGrid}</div>
        </div>
      )}
    </section>
  );
});
export default DivineCommandCenter;
