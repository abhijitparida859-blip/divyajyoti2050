// ============================================================================
//  CHOGHADIYA HUD — 3D Astadala Auspicious Clock (Day & Night)
//  • Real sunrise/sunset math driving the 8-fold Day and Night Choghadiya cycles
//  • Authentic pre-dawn Vedic weekday alignment (00:00–Sunrise belongs to previous night!)
//  • Hoisted memoized ChoghadiyaColumn (ZERO 1-second DOM remount thrashing!)
// ============================================================================
import { CHOGHADIYA_SOURCE } from '../../core/panjika/bookTexts';
import React, { useEffect, useMemo, useState } from 'react';
import { useI18n } from '../../localization/i18n';
import { DayPanjika } from '../../types/panjika';
import { useVisibilitySafeInterval } from '../../core/perf/useFrameThrottle';
import { Moon, Sun, Clock } from 'lucide-react';
import { timeRange } from '../../core/ui/timeRange';
import { toClockLabel } from './divineTime';
import { formatTimeLeft } from './LimbProgressTile';
import { TwinkleStars } from '../common/TwinkleStars';
import { SevaBadge } from '../layout/SevaIcons';
import { FinishedToggle } from './FinishedToggle';
import { avoidPartsIn, istMinutesToClock, type AvoidWindow } from '../panjika/PanjikaTodayCards';
import {
  CHOGHADIYA_NAME_TR as NAME_TR,
  CHOGHADIYA_QUALITY as QUALITY,
  CHOGHADIYA_RULER_TR as RULER_TR,
  buildChoghadiyaClock,
  isIstToday,
} from './choghadiyaClock';

interface Props {
  panjika: DayPanjika;
  tomorrowSunrise: string;
  yesterdaySunset: string;
  selectedDate?: string;
  /** Rahu Kaal and Yamaganda: named on every Choghadiya they touch. */
  avoid?: AvoidWindow[];
}

const NO_AVOID: AvoidWindow[] = [];
const istMin = (d: Date) => (Math.round(d.getTime() / 60000) + 330) % 1440;

const DOT: Record<string, string> = {
  good: 'bg-dj-good',
  travel: 'bg-dj-info',
  bad: 'bg-dj-bad',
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
  language: 'or' | 'hi' | 'en';
  formatNumber: (n: number | string) => string;
  formatTime: (s: string) => string;
  /** Extra classes (used to hide the non-selected column on phones). */
  className?: string;
  testId?: string;
  avoid: AvoidWindow[];
}

// Hoisted outside ChoghadiyaHUD so React reconciles in-place instead of remounting 16 DOM rows every second!
const ChoghadiyaColumn: React.FC<ColumnProps> = React.memo(
  ({ title, icon, slots, language, formatNumber, formatTime, className = '', testId, avoid }) => {
    const L = (or: string, hi: string, en: string) =>
      language === 'or' ? or : language === 'hi' ? hi : en;
    // On phones the running one comes first: finished ones wait behind one button
    const [showDone, setShowDone] = useState(false);
    const isOver = (s: Slot) => !s.live && s.progressPct >= 100;
    const doneCount = slots.filter(isOver).length;
    const foldable = doneCount > 0 && doneCount < slots.length;

    return (
      <div data-testid={testId} className={`rounded-2xl border border-dj-line bg-dj-surface-2 p-3 ${className}`}>
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <span className="flex items-center gap-1.5 text-sm font-semibold text-dj-text">
            {icon}
            {title}
          </span>
          {slots.some((s) => s.live) && (
            <span className="rounded-full bg-dj-good/15 px-2.5 py-0.5 text-xs font-semibold text-dj-good">
              ● {L('ବର୍ତ୍ତମାନ ସକ୍ରିୟ', 'अभी चालू', 'Active now')}
            </span>
          )}
        </div>

        {foldable && <FinishedToggle language={language} count={doneCount} open={showDone} onToggle={() => setShowDone((v) => !v)} testId={`${testId}-finished`} />}
        <div className="space-y-1.5">
          {slots.map((s, i) => {
            const q = QUALITY[s.name];
            const over = isOver(s);
            const inBad = istMin(s.end) > istMin(s.start) ? avoidPartsIn(istMin(s.start), istMin(s.end), avoid) : [];
            return (
              <div
                key={i}
                className={`relative overflow-hidden rounded-xl border px-3 py-2 transition-colors duration-200 ${
                  s.live ? 'border-dj-accent bg-dj-accent/10' : 'border-dj-line bg-dj-surface'
                } ${over ? 'opacity-60' : ''} ${foldable && over && !showDone ? 'max-md:hidden' : ''}`}
              >
                <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5">
                  <div className="flex items-center gap-2">
                    <span
                      className={`h-2.5 w-2.5 shrink-0 rounded-full ${DOT[q] ?? 'bg-dj-muted'} ${
                        s.live ? 'animate-pulse' : ''
                      }`}
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-1.5">
                        <span className="text-sm font-semibold text-dj-text leading-snug">
                          {NAME_TR[s.name]?.[language] ?? s.name}
                        </span>
                      </div>
                      <div className="text-xs text-dj-muted leading-snug">{RULER_TR[s.name]?.[language]}</div>
                    </div>
                  </div>

                  <div className="ml-auto max-w-full text-right">
                    <div className="text-sm font-medium text-dj-text tabular-nums">
                      {timeRange(formatTime(toClockLabel(s.start)), formatTime(toClockLabel(s.end)))}
                    </div>
                  </div>
                </div>

                {inBad.map((w) => (
                  <div key={w.label} className="mt-0.5 text-xs font-semibold leading-snug text-dj-bad">
                    {w.label} {timeRange(formatTime(istMinutesToClock(w.startMin)), formatTime(istMinutesToClock(w.endMin)))}
                  </div>
                ))}

                {s.live && (
                  <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-dj-line" aria-hidden="true">
                    <div className="h-full rounded-full bg-dj-accent" style={{ width: `${Math.max(4, s.progressPct)}%` }} />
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
  avoid = NO_AVOID,
}) => {
  const { language, formatNumber, formatTime } = useI18n();
  const L = (or: string, hi: string, en: string) =>
    language === 'or' ? or : language === 'hi' ? hi : en;

  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    setNow(new Date());
  }, [selectedDate, panjika.date]);

  const isViewingToday = useMemo(
    () => isIstToday(selectedDate || panjika.date, now),
    [selectedDate, panjika.date, now]
  );

  // Only tick every 1s when viewing today & tab is visible
  useVisibilitySafeInterval(() => setNow(new Date()), isViewingToday ? 1000 : null);

  // Shared IST clock math (also drives the Panjika "Now" card) — see choghadiyaClock.ts
  const { inDay, morningNight, daySlots, nightSlots, activeSlots, liveIdx, activeIdx, activeSlot } = buildChoghadiyaClock({
    panjika,
    tomorrowSunrise,
    yesterdaySunset,
    selectedDate,
    now,
  });

  // Pointer angle on the 8-Sector 3D Astadala Chakra (live needle today; Sunrise slot 1 preview for other dates)
  const dialFraction =
    liveIdx >= 0 && activeSlot ? (liveIdx + activeSlot.progressPct / 100) / 8 : 0.0625;
  const pointerDeg = dialFraction * 360 - 90;

  // Phones show one list at a time (day or night); the running half is picked by default.
  const [pickedHalf, setPickedHalf] = useState<'day' | 'night' | null>(null);
  useEffect(() => {
    setPickedHalf(null);
  }, [selectedDate, panjika.date]);
  const half: 'day' | 'night' = pickedHalf ?? (isViewingToday && !inDay ? 'night' : 'day');
  const toggleBtn = (id: 'day' | 'night', label: string, icon: React.ReactNode) => (
    <button
      type="button"
      role="tab"
      aria-selected={half === id}
      data-testid={`choghadiya-toggle-${id}`}
      onClick={() => setPickedHalf(id)}
      className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-full px-3 min-h-[2.75rem] text-sm font-semibold cursor-pointer transition-colors ${
        half === id ? 'bg-dj-accent text-dj-on-accent' : 'text-dj-text hover:bg-dj-surface'
      }`}
    >
      {icon}
      {label}
    </button>
  );

  return (
    <section
      data-testid="choghadiya-card"
      className="dj-gloss relative overflow-hidden rounded-3xl border border-dj-line bg-dj-surface text-dj-text p-4 sm:p-5"
    >
      {/* Header */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 data-card-title="" className="flex items-center gap-2 text-base font-semibold">
          <SevaBadge id="choghadiya" />
          {L('ଚୌଘଡ଼ିଆ (ଦିନ ଓ ରାତି)', 'चौघड़िया (दिन व रात)', 'Choghadiya (day & night)')}
          <TwinkleStars seed={11} />
        </h3>
        <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-dj-muted">
          <span className="flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-dj-good" aria-hidden="true" />
            {L('ଶୁଭ / ଅମୃତ / ଲାଭ', 'शुभ / अमृत / लाभ', 'Auspicious')}
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-dj-info" aria-hidden="true" />
            {L('ଚଳ (ଯାତ୍ରା)', 'चल (यात्रा)', 'Travel')}
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-dj-bad" aria-hidden="true" />
            {L('ଅଶୁଭ (ବର୍ଜନ)', 'अशुभ (वर्जित)', 'Avoid')}
          </span>
        </span>
      </div>

      {/* Live 3D Astadala Choghadiya Summary Banner */}
      {activeSlot && (
        <div className="mb-3 flex flex-col sm:flex-row items-center justify-between gap-3 rounded-2xl border border-dj-line bg-dj-surface-2 p-3.5">
          <div className="flex items-center gap-4 min-w-0">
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

            <div className="min-w-0">
              <div className="text-xs font-semibold text-dj-good flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>
                  {!isViewingToday
                    ? L('ସୂର୍ଯ୍ୟୋଦୟରେ ପ୍ରଥମ ଚୌଘଡ଼ିଆ', 'सूर्योदय पर पहला चौघड़िया', 'First Choghadiya at sunrise')
                    : L('ଏବେ ଚାଲିଛି', 'अभी चल रहा है', 'Running now')}
                </span>
              </div>
              <div className="text-base sm:text-lg font-semibold text-dj-text mt-0.5 leading-snug">
                {NAME_TR[activeSlot.name]?.[language]} — {RULER_TR[activeSlot.name]?.[language]}
              </div>
              <div className="text-sm text-dj-muted tabular-nums">
                {timeRange(formatTime(toClockLabel(activeSlot.start)), formatTime(toClockLabel(activeSlot.end)))}
              </div>
            </div>
          </div>

          {isViewingToday && (
            <div data-testid="choghadiya-time-left" className="rounded-xl border border-dj-accent/30 bg-dj-accent/10 px-3.5 py-2 text-center text-base font-semibold tabular-nums shrink-0 max-w-full">
              {formatTimeLeft(language, formatNumber, activeSlot.remainingSec * 1000)}
            </div>
          )}
        </div>
      )}

      {/* Day / Night switch — phones only (tablets show both lists side by side) */}
      <div
        role="tablist"
        aria-label={L('ଦିବା ବା ରାତ୍ରି ଚୌଘଡ଼ିଆ', 'दिन या रात चौघड़िया', 'Day or night Choghadiya')}
        className="md:hidden mb-3 flex gap-1 rounded-full border border-dj-line bg-dj-surface-2 p-1"
      >
        {toggleBtn('day', L('ଦିବା', 'दिन', 'Day'), <Sun className="h-4 w-4" aria-hidden="true" />)}
        {toggleBtn('night', L('ରାତ୍ରି', 'रात', 'Night'), <Moon className="h-4 w-4" aria-hidden="true" />)}
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <ChoghadiyaColumn
          testId="choghadiya-day-list"
          className={half === 'day' ? '' : 'hidden md:block'}
          title={L('ଦିନର ଚୌଘଡ଼ିଆ', 'दिन का चौघड़िया', 'Day Choghadiya')}
          icon={<Sun className="h-4 w-4 text-amber-500" aria-hidden="true" />}
          slots={daySlots}
          avoid={avoid}
          language={language}
          formatNumber={formatNumber}
          formatTime={formatTime}
        />
        <ChoghadiyaColumn
          testId="choghadiya-night-list"
          className={half === 'night' ? '' : 'hidden md:block'}
          title={
            morningNight
              ? L('ଚାଲୁଥିବା ରାତିର ଚୌଘଡ଼ିଆ', 'चल रही रात का चौघड़िया', 'Night Choghadiya (running)')
              : L('ରାତିର ଚୌଘଡ଼ିଆ', 'रात का चौघड़िया', 'Night Choghadiya')
          }
          icon={<Moon className="h-4 w-4 text-dj-info" aria-hidden="true" />}
          slots={nightSlots}
          avoid={avoid}
          language={language}
          formatNumber={formatNumber}
          formatTime={formatTime}
        />
      </div>
      <p data-testid="choghadiya-source" className="mt-3 text-xs leading-snug text-dj-muted">{CHOGHADIYA_SOURCE[language]}</p>
    </section>
  );
});
export default ChoghadiyaHUD;
