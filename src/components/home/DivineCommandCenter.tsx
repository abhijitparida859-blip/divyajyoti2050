// ============================================================================
//  DIVINE COMMAND CENTER — Real-Time Vedic & Astronomical Observatory HUD
//  • Live IST Clock + Authentic Vedic Dandatmaka Clock (Danda : Pala : Vipala from Sunrise)
//  • 3D-Styled Celestial Horizon Arc tracking Sun (Day) / Moon (Night) transit
//  • Live 6-Window Muhurta & Bela Status Matrix with real-time countdowns
// ============================================================================
import React, { useMemo, useState } from 'react';
import { useI18n } from '../../localization/i18n';
import { DayPanjika, MuhurtaWindow } from '../../types/panjika';
import { MoonStar, Sunrise, Sparkles, ShieldAlert, Clock, ArrowUpRight, Calendar } from 'lucide-react';
import { clockToIstInstant, pad2, parseClock } from './divineTime';
import type { NavTab } from '../layout/NavigationBar';
import {
  CivilDateParts,
  IST_OFFSET_MS,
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
  selectedDate?: string;
  onNavigate?: (tab: NavTab) => void;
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

export const DivineCommandCenter: React.FC<Props> = React.memo(({ panjika, tomorrowSunrise, selectedDate, onNavigate }) => {
  const { language, formatNumber, formatTime } = useI18n();
  const [now, setNow] = useState(() => new Date());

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

  const nightStart = sunset
    ? isPreDawn
      ? new Date(sunset.getTime() - 86400000)
      : sunset
    : null;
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

  // Derive Vijaya Muhurta window dynamically from sunrise-sunset in pure IST minutes
  const vijayaWindow: MuhurtaWindow = useMemo(() => {
    const sr = parseClock(panjika.sunrise);
    const ss = parseClock(panjika.sunset);
    if (!sr || !ss) {
      return { nameKey: 'vijaya', start: '02:12 PM', end: '03:00 PM', isAuspicious: true };
    }
    const srMin = sr.h * 60 + sr.m;
    const ssMin = ss.h * 60 + ss.m;
    if (ssMin <= srMin) {
      return { nameKey: 'vijaya', start: '02:12 PM', end: '03:00 PM', isAuspicious: true };
    }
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
      good: true,
      label: L('ଅଭିଜିତ୍ ମୁହୂର୍ତ୍ତ', 'अभिजित् मुहूर्त', 'Abhijit Muhurta'),
      subLabel: L('ସର୍ବକାର୍ଯ୍ୟ ସିଦ୍ଧି', 'सर्वकार्य सिद्धि', 'All Auspicious Works'),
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
      good: true,
      label: L('ଗୁଳିକ କାଳ', 'गुलिक काल', 'Gulika Kaal'),
      subLabel: L('ସଞ୍ଚୟ ଓ ପୁନରାବୃତ୍ତି', 'संचय व पुनरावृत्ति', 'Accumulation & Repeat'),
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
    clockH24 >= 12 ? L('ଅପରାହ୍ଣ', 'अपराह्न', 'PM') : L('ପୂର୍ବାହ୍ନ', 'पूर्वाह्न', 'AM');
  const targetWeekday = getCivilWeekday(targetParts);
  const dateStr = `${WEEKDAYS_FULL_I18N[language][targetWeekday]}, ${formatNumber(targetParts.day)} ${FULL_MONTHS_I18N[language][targetParts.month]} ${formatNumber(targetParts.year)}`;
  const daySpanMs = sunrise && sunset && sunset > sunrise ? sunset.getTime() - sunrise.getTime() : 0;

  // 3D Celestial Arc Orb coordinates (angle from PI to 0 along semi-circle)
  const arcAngle = Math.PI * (1 - progress);
  const orbX = 110 + 82 * Math.cos(arcAngle);
  const orbY = 66 - 50 * Math.sin(arcAngle);

  return (
    <section
      className="relative h-full overflow-hidden rounded-3xl border border-amber-400/35 shadow-[0_24px_80px_-28px_rgba(245,158,11,0.45)] flex flex-col justify-between"
      style={{
        background:
          'radial-gradient(ellipse at 20% 0%, rgba(251,191,36,0.14), transparent 60%), radial-gradient(ellipse at 85% 90%, rgba(56,189,248,0.12), transparent 55%), linear-gradient(145deg, #090c1e, #0f122b)',
      }}
    >
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-400/20 px-4 py-2.5 sm:px-5 bg-black/20">
        <span className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.25em] text-amber-200">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
          </span>
          {L('ପ୍ରତ୍ୟକ୍ଷ ସମୟ ଓ ମୁହୂର୍ତ୍ତ କେନ୍ଦ୍ର (କାଳଚକ୍ର)', 'लाइव कमांड सेंटर (कालचक्र)', 'Live Command Center')}
        </span>

        <div className="flex items-center gap-2">
          {isViewingToday ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/35 bg-amber-500/15 px-2.5 py-0.5 text-[10px] font-bold text-amber-200">
              <Clock className="h-3 w-3 text-amber-300" />
              <span>
                {L('ଇଷ୍ଟ କାଳ:', 'इष्ट काल:', 'Vedic Time:')} {formatNumber(pad2(danda))}:{formatNumber(pad2(pala))}:{formatNumber(pad2(vipala))}{' '}
                <span className="text-[9px] text-amber-300/80">{L('ଦ:ପ:ବି', 'दं:प:वि', 'D:P:V')}</span>
              </span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full border border-cyan-400/35 bg-cyan-500/15 px-2.5 py-0.5 text-[10px] font-bold text-cyan-200">
              <Calendar className="h-3 w-3 text-cyan-300" />
              <span>{L('ଚୟନିତ ତାରିଖ', 'चयनित तिथि', 'Selected Date')}</span>
            </span>
          )}
          <span
            className={`flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider ${
              isDay
                ? 'border-amber-400/40 bg-amber-950/50 text-amber-300'
                : 'border-indigo-400/40 bg-indigo-950/50 text-indigo-300'
            }`}
          >
            {isDay ? <Sunrise className="h-3 w-3" /> : <MoonStar className="h-3 w-3" />}
            {!isViewingToday
              ? L('ମୁହୂର୍ତ୍ତ ସାରଣୀ', 'मुहूर्त सारणी', 'Almanac')
              : isDay
                ? L('ଦିବା ମାନ', 'दिवा मान', 'Daytime')
                : L('ରାତ୍ରି ମାନ', 'रात्रि मान', 'Night')}
          </span>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 gap-4 p-4 sm:p-5 lg:grid-cols-12 items-stretch">
        {/* Left Column: 3D Horizon Arc + Live Digital & Vedic Clock (5 cols) */}
        <div className="flex w-full min-w-0 flex-col items-center justify-between rounded-2xl border border-amber-400/25 bg-gradient-to-b from-slate-900/80 to-black/60 p-4 lg:col-span-5 shadow-inner">
          {/* 3D Celestial Horizon Dome SVG */}
          <div className="relative w-full max-w-[230px] pt-1">
            <svg viewBox="0 0 220 78" className="w-full overflow-visible">
              <defs>
                <linearGradient id="horizonArcGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor={isDay ? '#f97316' : '#6366f1'} stopOpacity="0.35" />
                  <stop offset="50%" stopColor={isDay ? '#facc15' : '#38bdf8'} stopOpacity="0.95" />
                  <stop offset="100%" stopColor={isDay ? '#ea580c' : '#818cf8'} stopOpacity="0.35" />
                </linearGradient>
                <radialGradient id="orbGlow" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor={isDay ? '#fef08a' : '#e0f2fe'} stopOpacity="1" />
                  <stop offset="45%" stopColor={isDay ? '#f59e0b' : '#38bdf8'} stopOpacity="0.65" />
                  <stop offset="100%" stopColor="#000000" stopOpacity="0" />
                </radialGradient>
              </defs>

              {/* 3D Perspective Equatorial Grid Ellipses */}
              <ellipse
                cx="110"
                cy="66"
                rx="86"
                ry="10"
                fill="none"
                stroke="rgba(148,163,184,0.22)"
                strokeWidth="0.9"
                strokeDasharray="3 3"
              />
              {/* Background Semi-Circular Celestial Track */}
              <path
                d="M 28 66 A 82 50 0 0 1 192 66"
                fill="none"
                stroke="rgba(148,163,184,0.2)"
                strokeWidth="2.5"
                strokeDasharray="4 4"
              />
              {/* Active Traversed Path */}
              <path
                d="M 28 66 A 82 50 0 0 1 192 66"
                fill="none"
                stroke="url(#horizonArcGrad)"
                strokeWidth="3"
                strokeDasharray="240"
                strokeDashoffset={240 * (1 - progress)}
                strokeLinecap="round"
              />

              {/* Live 3D Sun / Moon Orb on Horizon Arc */}
              <circle cx={orbX} cy={orbY} r="13" fill="url(#orbGlow)" />
              <circle
                cx={orbX}
                cy={orbY}
                r="5.5"
                fill={isDay ? '#fde047' : '#bae6fd'}
                stroke="#ffffff"
                strokeWidth="1.2"
              />

              {/* East / West Horizon Labels */}
              <text x="16" y="74" fill="#94a3b8" fontSize="8" fontWeight="bold">
                {isDay ? '🌅' : '🌇'}
              </text>
              <text x="194" y="74" fill="#94a3b8" fontSize="8" fontWeight="bold">
                {isDay ? '🌇' : '🌅'}
              </text>
            </svg>
          </div>

          {/* Live Ticking Clock (Today) OR Selected Date Sunrise-Sunset Headline */}
          <div className="text-center my-1">
            {isViewingToday ? (
              <div
                className={`max-w-full whitespace-nowrap leading-none font-black tracking-tight text-amber-100 tabular-nums text-center drop-shadow-[0_2px_12px_rgba(251,191,36,0.3)] ${
                  language === 'en'
                    ? 'font-mono text-[clamp(1.6rem,3.4vw,2.35rem)]'
                    : 'font-sans text-[clamp(1.35rem,2.8vw,2rem)]'
                }`}
              >
                {clockStr}
                <span
                  className={`ml-1.5 text-amber-300/90 ${
                    language === 'en' ? 'text-sm sm:text-base' : 'text-[13px]'
                  }`}
                >
                  {ampm}
                </span>
              </div>
            ) : (
              <div className="text-sm sm:text-base font-black text-amber-100">
                🌅 {formatTime(panjika.sunrise)} – 🌇 {formatTime(panjika.sunset)}
              </div>
            )}
            <div className="mt-1 text-center text-[11px] font-semibold text-slate-300 text-balance px-1">
              {dateStr}
            </div>
          </div>

          {/* Next Milestone Countdown Box */}
          <div className="mt-2 w-full rounded-xl border border-amber-400/35 bg-gradient-to-r from-amber-500/10 via-amber-500/20 to-amber-500/10 px-3 py-2 text-center shadow-sm">
            <div className="text-[10px] font-black uppercase tracking-[0.15em] text-amber-300/90">
              {nextLabel}
            </div>
            <div
              className={`text-base sm:text-[17px] font-black text-amber-100 ${
                language === 'en' ? 'font-mono' : 'font-sans'
              }`}
            >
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
            <div className="mb-1 flex items-center justify-between gap-2 text-[10px] font-bold uppercase text-slate-400">
              <span className="whitespace-nowrap">
                {formatTime(isDay ? panjika.sunrise : panjika.sunset)}
              </span>
              <span className="shrink-0 text-amber-300 font-black">
                {!isViewingToday
                  ? L('ସୂର୍ଯ୍ୟୋଦୟ – ସୂର୍ଯ୍ୟାସ୍ତ', 'सूर्योदय – सूर्यास्त', 'Sunrise – Sunset')
                  : `${isDay ? L('ଦିବା', 'दिन', 'Day') : L('ରାତ୍ରି', 'रात्रि', 'Night')} ${formatNumber(Math.round(progress * 100))}%`}
              </span>
              <span className="whitespace-nowrap text-right">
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

        {/* Right Column: 6-Card Live Muhurta & Bela Matrix (7 cols) */}
        <div className="grid min-w-0 grid-cols-1 gap-2.5 sm:grid-cols-2 lg:col-span-7">
          {events.map((e) => (
            <div
              key={e.key}
              className={`group relative overflow-hidden rounded-2xl border p-3 transition-all duration-300 flex flex-col justify-between ${
                e.status === 'live'
                  ? e.good
                    ? 'border-emerald-400/70 bg-gradient-to-br from-emerald-950/60 to-slate-950/90 shadow-[0_0_28px_-6px_rgba(16,185,129,0.55)] scale-[1.01]'
                    : 'border-rose-400/70 bg-gradient-to-br from-rose-950/60 to-slate-950/90 shadow-[0_0_28px_-6px_rgba(244,63,94,0.55)] scale-[1.01]'
                  : e.status === 'soon' || e.status === 'scheduled'
                    ? 'border-amber-400/30 bg-slate-900/70 hover:border-amber-400/50'
                    : 'border-slate-800/80 bg-slate-950/55 opacity-75 hover:opacity-100'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-1.5">
                  <span
                    className={`flex items-center gap-1 text-xs font-black truncate ${
                      e.good ? 'text-emerald-300' : 'text-rose-300'
                    }`}
                  >
                    {e.good ? (
                      <Sparkles className="h-3 w-3 shrink-0" />
                    ) : (
                      <ShieldAlert className="h-3 w-3 shrink-0" />
                    )}
                    <span className="truncate">{e.label}</span>
                  </span>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[9px] font-black uppercase tracking-wider ${
                      e.status === 'live'
                        ? e.good
                          ? 'bg-emerald-500/30 text-emerald-200 border border-emerald-400/50 animate-pulse'
                          : 'bg-rose-500/30 text-rose-200 border border-rose-400/50 animate-pulse'
                        : e.status === 'soon'
                          ? 'bg-amber-500/20 text-amber-200 border border-amber-400/30'
                          : e.status === 'scheduled'
                            ? e.good
                              ? 'bg-emerald-500/15 text-emerald-200 border border-emerald-400/30'
                              : 'bg-rose-500/15 text-rose-200 border border-rose-400/30'
                            : 'bg-slate-800 text-slate-400'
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

                <div
                  className={`mt-1 text-xs sm:text-[13px] font-bold text-slate-100 leading-snug ${
                    language === 'en' ? 'font-mono' : 'font-sans'
                  }`}
                >
                  {formatTime(e.win.start)} – {formatTime(e.win.end)}
                </div>
              </div>

              <div className="mt-1.5 flex items-center justify-between gap-2 text-[10px] font-semibold">
                <span className="text-slate-400 truncate">{e.subLabel}</span>
                <span
                  className={`shrink-0 font-bold ${
                    e.status === 'live'
                      ? 'text-amber-200'
                      : e.status === 'soon'
                        ? 'text-cyan-300'
                        : e.status === 'scheduled'
                          ? 'text-amber-300/80'
                          : 'text-slate-500'
                  }`}
                >
                  {e.status === 'live'
                    ? `${L('ଶେଷ:', 'शेष:', 'Left:')} ${fmtMs(e.remainingMs)}`
                    : e.status === 'soon'
                      ? `${L('ଆରମ୍ଭ:', 'प्रारंभ:', 'In:')} ${fmtMs(e.remainingMs)}`
                      : e.status === 'scheduled'
                        ? ''
                        : L('ସରିଗଲା', 'समाप्त', 'Ended')}
                </span>
              </div>

              {onNavigate && (e.key === 'brahma' || e.key === 'abhijit' || e.key === 'vijaya' || e.key === 'rahu') && (
                <button
                  type="button"
                  onClick={() =>
                    onNavigate(e.key === 'brahma' ? 'meditation' : e.key === 'rahu' ? 'mala' : 'todo')
                  }
                  className="mt-2 pt-1.5 border-t border-white/10 w-full flex items-center justify-between text-[10px] font-bold text-amber-200/90 hover:text-amber-100 cursor-pointer"
                >
                  <span>
                    {e.key === 'brahma'
                      ? L('🧘 ଧ୍ୟାନ ଓ ପ୍ରାଣାୟାମ ଆରମ୍ଭ', '🧘 ध्यान शुरू करें', '🧘 Start Meditation')
                      : e.key === 'rahu'
                        ? L('📿 ୧୦୮ ରକ୍ଷା ମନ୍ତ୍ର ଜପନ୍ତୁ', '📿 १०८ रक्षा मंत्र जपें', '📿 Chant 108 Shield Mantra')
                        : L('✅ ଏହି ମୁହୂର୍ତ୍ତରେ କାର୍ଯ୍ୟ ଯୋଡ଼ନ୍ତୁ', '✅ इस मुहूर्त में कार्य जोड़ें', '✅ Plan Task in This Window')}
                  </span>
                  <ArrowUpRight className="h-3 w-3 shrink-0" />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
});
export default DivineCommandCenter;
