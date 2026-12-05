// ============================================================================
//  CHOGHADIYA HUD — 3D Astadala Auspicious Clock (Day & Night)
//  • Real sunrise/sunset math driving the 8-fold Day and Night Choghadiya cycles
//  • Authentic pre-dawn Vedic weekday alignment (00:00–Sunrise belongs to previous night!)
//  • Hoisted memoized ChoghadiyaColumn (ZERO 1-second DOM remount thrashing!)
// ============================================================================
import React, { useEffect, useMemo, useState } from 'react';
import { useI18n } from '../../localization/i18n';
import { DayPanjika } from '../../types/panjika';
import { WEEKDAYS } from '../../core/panjika/panjika_engine';
import { getIstCivilDateParts } from '../../core/astronomy/istTime';
import { useVisibilitySafeInterval } from '../../core/perf/useFrameThrottle';
import { Moon, Sparkles, Sun, Clock } from 'lucide-react';
import { clockToIstInstant, pad2, toClockLabel } from './divineTime';

interface Props {
  panjika: DayPanjika;
  tomorrowSunrise: string;
  yesterdaySunset: string;
  selectedDate?: string;
}

const DAY_CYCLE = ['Udveg', 'Chal', 'Labh', 'Amrit', 'Kaal', 'Shubh', 'Rog'];
const DAY_START = [0, 3, 6, 2, 5, 1, 4]; // Ravivara..Shanivara
const NIGHT_CYCLE = ['Shubh', 'Amrit', 'Chal', 'Rog', 'Kaal', 'Labh', 'Udveg'];
const NIGHT_START = [0, 2, 4, 6, 1, 3, 5];

const QUALITY: Record<string, 'good' | 'travel' | 'bad'> = {
  Amrit: 'good',
  Shubh: 'good',
  Labh: 'good',
  Chal: 'travel',
  Udveg: 'bad',
  Rog: 'bad',
  Kaal: 'bad',
};

const NAME_TR: Record<string, Record<'or' | 'hi' | 'en', string>> = {
  Amrit: { or: 'ଅମୃତ ଚୌଘଡ଼ିଆ', hi: 'अमृत चौघड़िया', en: 'Amrit Choghadiya' },
  Shubh: { or: 'ଶୁଭ ଚୌଘଡ଼ିଆ', hi: 'शुभ चौघड़िया', en: 'Shubh Choghadiya' },
  Labh: { or: 'ଲାଭ ଚୌଘଡ଼ିଆ', hi: 'लाभ चौघड़िया', en: 'Labh Choghadiya' },
  Chal: { or: 'ଚଳ ଚୌଘଡ଼ିଆ', hi: 'चल चौघड़िया', en: 'Chal Choghadiya' },
  Udveg: { or: 'ଉଦ୍ବେଗ ଚୌଘଡ଼ିଆ', hi: 'उद्वेग चौघड़िया', en: 'Udveg Choghadiya' },
  Rog: { or: 'ରୋଗ ଚୌଘଡ଼ିଆ', hi: 'रोग चौघड़िया', en: 'Rog Choghadiya' },
  Kaal: { or: 'କାଳ ଚୌଘଡ଼ିଆ', hi: 'काल चौघड़िया', en: 'Kaal Choghadiya' },
};

const RULER_TR: Record<string, Record<'or' | 'hi' | 'en', string>> = {
  Amrit: { or: 'ଚନ୍ଦ୍ର (ସର୍ବଶ୍ରେଷ୍ଠ)', hi: 'चंद्र (सर्वश्रेष्ठ)', en: 'Moon · Best' },
  Shubh: { or: 'ଗୁରୁ (ମଙ୍ଗଳକାରୀ)', hi: 'गुरु (मंगलकारी)', en: 'Jupiter · Auspicious' },
  Labh: { or: 'ବୁଧ (ଧନ ଓ ବିଦ୍ୟା)', hi: 'बुध (धन व विद्या)', en: 'Mercury · Gain' },
  Chal: { or: 'ଶୁକ୍ର (ଯାତ୍ରା ଶୁଭ)', hi: 'शुक्र (यात्रा शुभ)', en: 'Venus · Travel' },
  Udveg: { or: 'ସୂର୍ଯ୍ୟ (ଉଦ୍ବେଗ)', hi: 'सूर्य (उद्वेग)', en: 'Sun · Avoid' },
  Rog: { or: 'ମଙ୍ଗଳ (କଷ୍ଟକାରକ)', hi: 'मंगल (कष्टकारक)', en: 'Mars · Avoid' },
  Kaal: { or: 'ଶନି (ବିଘ୍ନକାରକ)', hi: 'शनि (विघ्नकारक)', en: 'Saturn · Avoid' },
};

const DOT: Record<string, string> = {
  good: 'bg-emerald-400',
  travel: 'bg-sky-400',
  bad: 'bg-rose-500',
};

interface Slot {
  name: string;
  start: Date;
  end: Date;
  live: boolean;
  progressPct: number;
  remainingSec: number;
}

interface ColumnProps {
  title: string;
  icon: React.ReactNode;
  slots: Slot[];
  accent: string;
  language: 'or' | 'hi' | 'en';
  formatNumber: (n: number | string) => string;
  formatTime: (s: string) => string;
}

// Hoisted outside ChoghadiyaHUD so React reconciles in-place instead of remounting 16 DOM rows every second!
const ChoghadiyaColumn: React.FC<ColumnProps> = React.memo(
  ({ title, icon, slots, accent, language, formatNumber, formatTime }) => {
    const L = (or: string, hi: string, en: string) =>
      language === 'or' ? or : language === 'hi' ? hi : en;

    return (
      <div className="rounded-2xl border border-slate-700/60 bg-gradient-to-b from-slate-900/80 to-black/60 p-3.5 shadow-inner">
        <div className="mb-2.5 flex items-center justify-between">
          <span className={`flex items-center gap-1.5 text-xs font-black uppercase tracking-widest ${accent}`}>
            {icon}
            {title}
          </span>
          {slots.some((s) => s.live) && (
            <span className="rounded-full border border-emerald-400/50 bg-emerald-500/20 px-2.5 py-0.5 text-[9px] font-black uppercase tracking-wider text-emerald-300">
              ● {L('ବର୍ତ୍ତମାନ ସକ୍ରିୟ', 'वर्तमान चालू', 'ACTIVE NOW')}
            </span>
          )}
        </div>

        <div className="space-y-1.5">
          {slots.map((s, i) => {
            const q = QUALITY[s.name];
            return (
              <div
                key={i}
                className={`relative overflow-hidden rounded-xl border px-3 py-2 transition-colors duration-200 ${
                  s.live
                    ? 'border-amber-400/80 bg-gradient-to-r from-amber-500/20 via-amber-500/10 to-indigo-500/15 shadow-[0_0_20px_-6px_rgba(251,191,36,0.55)]'
                    : 'border-slate-800/80 bg-slate-900/60 hover:border-amber-400/40'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      className={`h-2 w-2 shrink-0 rounded-full ${DOT[q] ?? 'bg-slate-500'} ${
                        s.live ? 'animate-pulse' : ''
                      }`}
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`truncate text-xs font-black ${
                            s.live ? 'text-amber-100' : 'text-slate-200'
                          }`}
                        >
                          {NAME_TR[s.name]?.[language] ?? s.name}
                        </span>
                        {s.live && (
                          <span className="shrink-0 rounded-full bg-amber-500/30 border border-amber-400/50 px-1.5 py-0.2 text-[8px] font-black text-amber-200">
                            {formatNumber(s.progressPct)}%
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] text-slate-400 truncate">
                        {RULER_TR[s.name]?.[language]}
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div
                      className={`text-[10px] sm:text-[11px] font-bold text-slate-200 ${
                        language === 'en' ? 'font-mono' : 'font-sans'
                      }`}
                    >
                      {formatTime(toClockLabel(s.start))} – {formatTime(toClockLabel(s.end))}
                    </div>
                    {s.live && (
                      <div className="text-[9px] font-bold text-emerald-300 tabular-nums">
                        {L('ବାକି:', 'शेष:', 'Left:')}{' '}
                        {formatNumber(
                          `${pad2(Math.floor(s.remainingSec / 60))}:${pad2(s.remainingSec % 60)}`
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {s.live && (
                  <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-slate-950">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-amber-400 via-emerald-400 to-cyan-300"
                      style={{ width: `${Math.max(4, s.progressPct)}%` }}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }
);

function describeAstadalaSector(
  cx: number,
  cy: number,
  innerR: number,
  outerR: number,
  startDeg: number,
  endDeg: number
): string {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const x1 = cx + outerR * Math.cos(toRad(startDeg));
  const y1 = cy + outerR * Math.sin(toRad(startDeg));
  const x2 = cx + outerR * Math.cos(toRad(endDeg));
  const y2 = cy + outerR * Math.sin(toRad(endDeg));
  const x3 = cx + innerR * Math.cos(toRad(endDeg));
  const y3 = cy + innerR * Math.sin(toRad(endDeg));
  const x4 = cx + innerR * Math.cos(toRad(startDeg));
  const y4 = cy + innerR * Math.sin(toRad(startDeg));
  return [
    `M ${x1.toFixed(2)} ${y1.toFixed(2)}`,
    `A ${outerR} ${outerR} 0 0 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`,
    `L ${x3.toFixed(2)} ${y3.toFixed(2)}`,
    `A ${innerR} ${innerR} 0 0 0 ${x4.toFixed(2)} ${y4.toFixed(2)}`,
    'Z',
  ].join(' ');
}

export const ChoghadiyaHUD: React.FC<Props> = React.memo(({
  panjika,
  tomorrowSunrise,
  yesterdaySunset,
  selectedDate,
}) => {
  const { language, formatNumber, formatTime } = useI18n();
  const L = (or: string, hi: string, en: string) =>
    language === 'or' ? or : language === 'hi' ? hi : en;

  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    setNow(new Date());
  }, [selectedDate, panjika.date]);

  const isViewingToday = useMemo(() => {
    const target = selectedDate || panjika.date;
    const ist = getIstCivilDateParts(now);
    const todayIso = `${ist.year}-${String(ist.month + 1).padStart(2, '0')}-${String(ist.day).padStart(2, '0')}`;
    return !target || target === todayIso;
  }, [selectedDate, panjika.date, now]);

  // Only tick every 1s when viewing today & tab is visible
  useVisibilitySafeInterval(() => setNow(new Date()), isViewingToday ? 1000 : null);

  const targetParts = useMemo(() => {
    const target = selectedDate || panjika.date;
    if (!isViewingToday && target) {
      const [y, m, d] = target.split('-').map(Number);
      if (y && m && d) return { year: y, month: m - 1, day: d };
    }
    return getIstCivilDateParts(now);
  }, [isViewingToday, selectedDate, panjika.date, now]);

  const sunrise = clockToIstInstant(targetParts, panjika.sunrise, 0);
  const sunset = clockToIstInstant(targetParts, panjika.sunset, 0);
  let nextRise = clockToIstInstant(targetParts, tomorrowSunrise, 1);
  if (nextRise && sunset && nextRise <= sunset) nextRise = new Date(nextRise.getTime() + 86400000);
  let prevSet = clockToIstInstant(targetParts, yesterdaySunset, -1);
  if (prevSet && sunrise && prevSet >= sunrise) prevSet = new Date(prevSet.getTime() - 86400000);

  const wdIdx = Math.max(0, WEEKDAYS.indexOf(panjika.vaara));
  const inDay = isViewingToday && !!(sunrise && sunset && now >= sunrise && now < sunset);
  const morningNight = isViewingToday && !!(sunrise && now < sunrise);
  const nightFrom = morningNight
    ? prevSet ?? (sunset ? new Date(sunset.getTime() - 86400000) : null)
    : sunset;
  const nightTo = morningNight ? sunrise : nextRise;
  const inNight = isViewingToday && !!(nightFrom && nightTo && now >= nightFrom && now < nightTo);

  // Authentic Vedic Varapravritti: pre-dawn hours (00:00–Sunrise) belong to the PREVIOUS weekday's night!
  const nightWdIdx = morningNight ? (wdIdx + 6) % 7 : wdIdx;

  const build = (
    from: Date | null,
    to: Date | null,
    cycle: string[],
    startIdx: number,
    liveNow: boolean
  ): Slot[] => {
    if (!from || !to || to <= from) return [];
    const slotLen = (to.getTime() - from.getTime()) / 8;
    return Array.from({ length: 8 }, (_, i) => {
      const start = new Date(from.getTime() + i * slotLen);
      const end = new Date(from.getTime() + (i + 1) * slotLen);
      const isLive = liveNow && now >= start && now < end;
      const progressPct = isLive
        ? Math.min(100, Math.max(0, Math.round(((now.getTime() - start.getTime()) / slotLen) * 100)))
        : liveNow && now >= end
          ? 100
          : 0;
      const remainingSec = isLive ? Math.max(0, Math.floor((end.getTime() - now.getTime()) / 1000)) : 0;
      return {
        name: cycle[(startIdx + i) % cycle.length],
        start,
        end,
        live: isLive,
        progressPct,
        remainingSec,
      };
    });
  };

  const daySlots = build(sunrise, sunset, DAY_CYCLE, DAY_START[wdIdx], inDay);
  const nightSlots = build(nightFrom, nightTo, NIGHT_CYCLE, NIGHT_START[nightWdIdx], inNight);

  const activeSlots = isViewingToday ? (inDay ? daySlots : nightSlots) : daySlots;
  const liveIdx = activeSlots.findIndex((s) => s.live);
  const activeIdx = liveIdx >= 0 ? liveIdx : 0;
  const activeSlot = activeSlots[activeIdx] || null;

  // Pointer angle on the 8-Sector 3D Astadala Chakra (live needle today; Sunrise slot 1 preview for other dates)
  const dialFraction =
    liveIdx >= 0 && activeSlot ? (liveIdx + activeSlot.progressPct / 100) / 8 : 0.0625;
  const pointerDeg = dialFraction * 360 - 90;

  return (
    <section
      className="relative overflow-hidden rounded-3xl border border-amber-400/35 p-4 sm:p-5 shadow-2xl"
      style={{
        background:
          'radial-gradient(ellipse at 50% 0%, rgba(16,185,129,0.12), transparent 60%), radial-gradient(ellipse at 85% 100%, rgba(245,158,11,0.14), transparent 55%), linear-gradient(145deg, #090d20, #0d1228)',
      }}
    >
      {/* Header */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-amber-400/20 pb-2.5">
        <span className="flex items-center gap-2 text-xs font-black uppercase tracking-[0.22em] text-amber-200">
          <Sparkles className="h-4 w-4 text-amber-300" />
          {L('ଅଷ୍ଟଦଳ ଚୌଘଡ଼ିଆ କାଳଚକ୍ର (ଦିବା ଓ ରାତ୍ରି)', 'अष्टदल चौघड़िया कालचक्र (दिन व रात्रि)', 'Astadala Choghadiya Auspicious Clock')}
        </span>
        <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] font-bold uppercase tracking-wider text-slate-300">
          <span className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            {L('ଶୁଭ / ଅମୃତ / ଲାଭ', 'शुभ / अमृत / लाभ', 'Auspicious')}
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-sky-400" />
            {L('ଚଳ (ଯାତ୍ରା)', 'चल (यात्रा)', 'Travel')}
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-rose-500" />
            {L('ଅଶୁଭ (ବର୍ଜନ)', 'अशुभ (वर्जित)', 'Avoid')}
          </span>
        </span>
      </div>

      {/* Live 3D Astadala Choghadiya Summary Banner */}
      {activeSlot && (
        <div className="mb-4 flex flex-col sm:flex-row items-center justify-between gap-4 rounded-2xl border border-amber-400/35 bg-gradient-to-r from-slate-950/90 via-indigo-950/50 to-slate-950/90 p-3.5 shadow-lg">
          <div className="flex items-center gap-4">
            <div
              className="relative h-20 w-20 sm:h-24 sm:w-24 shrink-0 flex items-center justify-center rounded-full border border-amber-400/50 bg-[#050816] shadow-[0_0_32px_rgba(245,158,11,0.34),inset_0_0_18px_rgba(56,189,248,0.16)]"
              style={{ transform: 'perspective(320px) rotateX(14deg)' }}
            >
              <svg viewBox="0 0 120 120" className="h-[76px] w-[76px] sm:h-[90px] sm:w-[90px] overflow-visible">
                <defs>
                  <radialGradient id="dialHubGrad" cx="35%" cy="30%" r="70%">
                    <stop offset="0%" stopColor="#fef08a" />
                    <stop offset="55%" stopColor="#f59e0b" />
                    <stop offset="100%" stopColor="#92400e" />
                  </radialGradient>
                  <linearGradient id="needleGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#ffffff" />
                    <stop offset="50%" stopColor="#fde047" />
                    <stop offset="100%" stopColor="#d97706" />
                  </linearGradient>
                </defs>

                {/* Smoothly Rotating Outer 24-Tick Vedic Kaal-Chakra Ring */}
                <g>
                  <circle
                    cx="60"
                    cy="60"
                    r="54"
                    fill="none"
                    stroke="rgba(251,191,36,0.45)"
                    strokeWidth="1.2"
                    strokeDasharray="2 5.06"
                  />
                  <animateTransform
                    attributeName="transform"
                    type="rotate"
                    from="0 60 60"
                    to="360 60 60"
                    dur="40s"
                    repeatCount="indefinite"
                  />
                </g>

                {/* Outer Brass Rim */}
                <circle cx="60" cy="60" r="50.5" fill="none" stroke="rgba(251,191,36,0.42)" strokeWidth="1.6" />

                {/* 8 Live Color-Coded Astadala Choghadiya Energy Wedges */}
                {Array.from({ length: 8 }, (_, idx) => {
                  const startDeg = idx * 45 - 90;
                  const endDeg = startDeg + 45;
                  const midRad = ((startDeg + 22.5) * Math.PI) / 180;
                  const divRad = (startDeg * Math.PI) / 180;
                  const isCurrent = idx === activeIdx;
                  const slotQuality = QUALITY[activeSlots[idx]?.name || 'Chal'] || 'travel';
                  const sectorFill =
                    slotQuality === 'good'
                      ? isCurrent
                        ? 'rgba(16,185,129,0.52)'
                        : 'rgba(16,185,129,0.14)'
                      : slotQuality === 'travel'
                        ? isCurrent
                          ? 'rgba(56,189,248,0.5)'
                          : 'rgba(56,189,248,0.13)'
                        : isCurrent
                          ? 'rgba(244,63,94,0.48)'
                          : 'rgba(244,63,94,0.13)';
                  const nodeColor =
                    slotQuality === 'good'
                      ? '#34d399'
                      : slotQuality === 'travel'
                        ? '#38bdf8'
                        : '#fb7185';
                  const nx = 60 + 40 * Math.cos(midRad);
                  const ny = 60 + 40 * Math.sin(midRad);

                  return (
                    <g key={idx}>
                      <path
                        d={describeAstadalaSector(60, 60, 27, 49.5, startDeg + 1.4, endDeg - 1.4)}
                        fill={sectorFill}
                        stroke={isCurrent ? nodeColor : 'rgba(148,163,184,0.16)'}
                        strokeWidth={isCurrent ? '1.3' : '0.6'}
                      />
                      <line
                        x1="60"
                        y1="60"
                        x2={60 + 50 * Math.cos(divRad)}
                        y2={60 + 50 * Math.sin(divRad)}
                        stroke={isCurrent ? '#fbbf24' : 'rgba(148,163,184,0.22)'}
                        strokeWidth={isCurrent ? '1.4' : '0.7'}
                      />
                      {isCurrent && (
                        <circle cx={nx} cy={ny} r="6.5" fill="none" stroke={nodeColor} strokeWidth="1.2" opacity="0.7">
                          <animate attributeName="r" values="3.8;8.6;3.8" dur="2.1s" repeatCount="indefinite" />
                          <animate attributeName="opacity" values="0.85;0.1;0.85" dur="2.1s" repeatCount="indefinite" />
                        </circle>
                      )}
                      <circle
                        cx={nx}
                        cy={ny}
                        r={isCurrent ? '4.2' : '2.3'}
                        fill={isCurrent ? nodeColor : 'rgba(148,163,184,0.65)'}
                        stroke={isCurrent ? '#ffffff' : 'none'}
                        strokeWidth="0.9"
                      />
                    </g>
                  );
                })}

                {/* Counter-Rotating Inner Sacred Geometry Ring */}
                <g>
                  <circle
                    cx="60"
                    cy="60"
                    r="23"
                    fill="rgba(15,23,42,0.75)"
                    stroke="rgba(56,189,248,0.4)"
                    strokeWidth="1"
                    strokeDasharray="3 2.5"
                  />
                  <animateTransform
                    attributeName="transform"
                    type="rotate"
                    from="360 60 60"
                    to="0 60 60"
                    dur="24s"
                    repeatCount="indefinite"
                  />
                </g>

                {/* Live 1-Second Sweeping Pulse Ray (Today) */}
                {isViewingToday && (
                  <line
                    x1="60"
                    y1="60"
                    x2={60 + 46 * Math.cos(((now.getUTCSeconds() * 6 - 90) * Math.PI) / 180)}
                    y2={60 + 46 * Math.sin(((now.getUTCSeconds() * 6 - 90) * Math.PI) / 180)}
                    stroke="rgba(56,189,248,0.65)"
                    strokeWidth="1.1"
                    strokeLinecap="round"
                  />
                )}

                {/* Sculpted 3D Golden Choghadiya Hand (Exact pointerDeg Preserved!) */}
                <g transform={`rotate(${pointerDeg + 90} 60 60)`}>
                  <polygon points="60,18 63.2,58 60,70 56.8,58" fill="url(#needleGrad)" />
                </g>

                {/* 3D Jewel Center Hub */}
                <circle cx="60" cy="60" r="6.5" fill="url(#dialHubGrad)" stroke="#fef08a" strokeWidth="1" />
                <circle cx="60" cy="60" r="2.2" fill="#34d399" />
              </svg>
            </div>

            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-300 flex items-center gap-1.5">
                <Clock className="h-3 w-3" />
                <span>
                  {!isViewingToday
                    ? L(
                        `ସୂର୍ଯ୍ୟୋଦୟ ଦିବା ଚୌଘଡ଼ିଆ (ଖଣ୍ଡ ${formatNumber(1)}/${formatNumber(8)})`,
                        `सूर्योदय दिन चौघड़िया (खंड ${formatNumber(1)}/${formatNumber(8)})`,
                        'Sunrise Day Choghadiya (Slot 1/8)'
                      )
                    : inDay
                      ? L(
                          `ବର୍ତ୍ତମାନ ଦିବା ଚୌଘଡ଼ିଆ (ଖଣ୍ଡ ${formatNumber(activeIdx + 1)}/${formatNumber(8)})`,
                          `वर्तमान दिन चौघड़िया (खंड ${formatNumber(activeIdx + 1)}/${formatNumber(8)})`,
                          `Live Day Choghadiya ${activeIdx + 1}/8`
                        )
                      : L(
                          `ବର୍ତ୍ତମାନ ରାତ୍ରି ଚୌଘଡ଼ିଆ (ଖଣ୍ଡ ${formatNumber(activeIdx + 1)}/${formatNumber(8)})`,
                          `वर्तमान रात्रि चौघड़िया (खंड ${formatNumber(activeIdx + 1)}/${formatNumber(8)})`,
                          `Live Night Choghadiya ${activeIdx + 1}/8`
                        )}
                </span>
              </div>
              <div className="font-serif text-base sm:text-lg font-black text-amber-100 mt-0.5">
                {NAME_TR[activeSlot.name]?.[language]} — {RULER_TR[activeSlot.name]?.[language]}
              </div>
              <div className="text-xs text-slate-300 font-medium">
                {formatTime(toClockLabel(activeSlot.start))} – {formatTime(toClockLabel(activeSlot.end))}
                {isViewingToday ? ` (${formatNumber(activeSlot.progressPct)}% ${L('ସମ୍ପନ୍ନ', 'संपन्न', 'elapsed')})` : ''}
              </div>
            </div>
          </div>

          {isViewingToday ? (
            <div className="rounded-xl border border-amber-400/35 bg-amber-500/15 px-3.5 py-2 text-center shrink-0">
              <div className="text-[10px] font-bold uppercase text-amber-200/80">
                {L('ପରବର୍ତ୍ତୀ ଚୌଘଡ଼ିଆ ପାଇଁ ବାକି', 'अगले चौघड़िया में शेष', 'Next Slot In')}
              </div>
              <div className="font-mono text-base font-black text-amber-100 tabular-nums">
                {formatNumber(
                  `${pad2(Math.floor(activeSlot.remainingSec / 60))}:${pad2(activeSlot.remainingSec % 60)}`
                )}{' '}
                <span className="text-[10px] text-amber-300">{L('ମି:ସେ', 'मि:से', 'm:s')}</span>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-cyan-400/30 bg-cyan-500/10 px-3.5 py-2 text-center shrink-0">
              <div className="text-[10px] font-bold uppercase text-cyan-200/90">
                {L('ଅଷ୍ଟଦଳ ଚୌଘଡ଼ିଆ ଚକ୍ର', 'अष्टदल चौघड़िया चक्र', '8-Slot Day Dial')}
              </div>
              <div className="text-xs font-bold text-slate-200 mt-0.5">
                {L('ସୂର୍ଯ୍ୟୋଦୟରୁ ସୂର୍ଯ୍ୟାସ୍ତ', 'सूर्योदय से सूर्यास्त', 'Sunrise to Sunset')}
              </div>
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <ChoghadiyaColumn
          title={L(
            `ଦିବା ଚୌଘଡ଼ିଆ (${formatNumber(8)} ଖଣ୍ଡ)`,
            `दिन चौघड़िया (${formatNumber(8)} खंड)`,
            'Day Choghadiya (8 Slots)'
          )}
          icon={<Sun className="h-4 w-4 text-amber-400" />}
          slots={daySlots}
          accent="text-amber-300"
          language={language}
          formatNumber={formatNumber}
          formatTime={formatTime}
        />
        <ChoghadiyaColumn
          title={
            morningNight
              ? L('ଚାଲୁଥିବା ରାତ୍ରି ଚୌଘଡ଼ିଆ', 'चल रही रात्रि चौघड़िया', 'Current Night Choghadiya')
              : L(
                  `${isViewingToday ? 'ଆଜିର ' : ''}ରାତ୍ରି ଚୌଘଡ଼ିଆ (${formatNumber(8)} ଖଣ୍ଡ)`,
                  `रात्रि चौघड़िया (${formatNumber(8)} खंड)`,
                  'Night Choghadiya (8 Slots)'
                )
          }
          icon={<Moon className="h-4 w-4 text-indigo-300" />}
          slots={nightSlots}
          accent="text-indigo-300"
          language={language}
          formatNumber={formatNumber}
          formatTime={formatTime}
        />
      </div>
    </section>
  );
});
export default ChoghadiyaHUD;
