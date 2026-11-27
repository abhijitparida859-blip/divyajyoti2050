import React from 'react';
import { useI18n } from '../../localization/i18n';

interface KarmaChakra3DProps {
  /** 0..100 overall completion percentage */
  progress: number;
  /** Incrementing pulse counter for celebration glow when a task is completed */
  pulse?: number;
  /** Real Sattva completion percentage (0..100) */
  sattvaPct?: number;
  /** Real Rajas completion percentage (0..100) */
  rajasPct?: number;
  /** Real Tamas completion percentage (0..100) */
  tamasPct?: number;
  /** Real completed task count on active date */
  doneCount?: number;
  /** Real total scheduled task count on active date */
  totalCount?: number;
}

const RingArc: React.FC<{
  radius: number;
  strokeWidth: number;
  pct: number;
  gradientId: string;
  trackColor: string;
  showTip?: boolean;
  tipColor?: string;
}> = ({ radius, strokeWidth, pct, gradientId, trackColor, showTip = false, tipColor = '#FDE047' }) => {
  const clamped = Math.max(0, Math.min(100, pct));
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - clamped / 100);
  // Tip coordinates on circle starting at 12 o'clock (-90 deg)
  const angleRad = ((clamped / 100) * 360 - 90) * (Math.PI / 180);
  const tipX = 130 + Math.cos(angleRad) * radius;
  const tipY = 130 + Math.sin(angleRad) * radius;

  return (
    <g>
      <circle
        cx="130"
        cy="130"
        r={radius}
        fill="none"
        stroke={trackColor}
        strokeWidth={strokeWidth}
      />
      <circle
        cx="130"
        cy="130"
        r={radius}
        fill="none"
        stroke={`url(#${gradientId})`}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={dashOffset}
        transform="rotate(-90 130 130)"
        style={{
          transition: 'stroke-dashoffset 700ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      />
      {showTip && clamped > 1 && (
        <circle
          cx={tipX}
          cy={tipY}
          r={strokeWidth * 0.42}
          fill="#FFFFFF"
          stroke={tipColor}
          strokeWidth={2}
          style={{
            filter: `drop-shadow(0 0 6px ${tipColor})`,
            transition: 'cx 700ms cubic-bezier(0.22, 1, 0.36, 1), cy 700ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        />
      )}
    </g>
  );
};

/**
 * Luxury Precision Multi-Ring Daily Karma Telemetry Dial
 * Displays 100% real overall daily completion + concentric Sattva/Rajas/Tamas Guna rings
 * framed by a 27-Nakshatra architectural precision scale.
 */
export const KarmaChakra3D: React.FC<KarmaChakra3DProps> = ({
  progress,
  pulse = 0,
  sattvaPct = 0,
  rajasPct = 0,
  tamasPct = 0,
  doneCount = 0,
  totalCount = 0,
}) => {
  const { language, formatNumber } = useI18n();
  const L = (orText: string, hiText: string, enText: string) =>
    language === 'or' ? orText : language === 'hi' ? hiText : enText;

  const pct = Math.max(0, Math.min(100, Math.round(progress)));
  const activeTicks = Math.round((pct / 100) * 27);

  const stageLabel =
    pct === 100 && totalCount > 0
      ? L('ଆଜିର କର୍ମ ସିଦ୍ଧି!', 'आज का कर्म पूर्ण!', 'Day Mastered!')
      : pct >= 70
        ? L('ଉତ୍କୃଷ୍ଟ ପ୍ରଗତି', 'उत्कृष्ट प्रगति', 'Strong Momentum')
        : pct >= 35
          ? L('ସୁନ୍ଦର ଗତିରେ ଅଗ୍ରସର', 'अच्छी गति में', 'Building Flow')
          : pct > 0
            ? L('ଶୁଭାରମ୍ଭ ହୋଇଛି', 'शुभ आरंभ हुआ', 'Underway')
            : L('ଆଜିର ଯାତ୍ରା ଆରମ୍ଭ କରନ୍ତୁ', 'आज की यात्रा शुरू करें', 'Ready to Begin');

  return (
    <div className="w-full flex flex-col items-center justify-center py-1 select-none">
      <div className="relative w-[224px] h-[224px] sm:w-[244px] sm:h-[244px] flex items-center justify-center">
        {/* Soft ambient aura that intensifies as daily karma completes */}
        <div
          key={pulse}
          className="absolute inset-4 rounded-full pointer-events-none transition-all duration-700"
          style={{
            background:
              pct >= 75
                ? 'radial-gradient(circle, rgba(16,185,129,0.22) 0%, rgba(245,158,11,0.08) 55%, transparent 72%)'
                : 'radial-gradient(circle, rgba(245,158,11,0.16) 0%, rgba(56,189,248,0.06) 55%, transparent 72%)',
          }}
        />

        <svg
          viewBox="0 0 260 260"
          className="w-full h-full drop-shadow-[0_12px_32px_rgba(2,6,23,0.65)]"
          role="img"
          aria-label={`${pct}%`}
        >
          <defs>
            <linearGradient id="karmaOverallGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FEF08A" />
              <stop offset="50%" stopColor="#F59E0B" />
              <stop offset="100%" stopColor="#10B981" />
            </linearGradient>
            <linearGradient id="karmaSattvaGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#7DD3FC" />
              <stop offset="100%" stopColor="#3B82F6" />
            </linearGradient>
            <linearGradient id="karmaRajasGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FDE047" />
              <stop offset="100%" stopColor="#F97316" />
            </linearGradient>
            <linearGradient id="karmaTamasGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#DDD6FE" />
              <stop offset="100%" stopColor="#8B5CF6" />
            </linearGradient>
            <radialGradient id="karmaCenterBg" cx="50%" cy="40%" r="60%">
              <stop offset="0%" stopColor="#131F3D" />
              <stop offset="100%" stopColor="#050914" />
            </radialGradient>
          </defs>

          {/* Outer 27-Nakshatra Precision Tick Scale */}
          {Array.from({ length: 27 }).map((_, i) => {
            const angle = ((i * 360) / 27 - 90) * (Math.PI / 180);
            const isLit = i < activeTicks;
            const isMajor = i % 9 === 0;
            const rOuter = 123;
            const rInner = isMajor ? 114 : 117;
            return (
              <line
                key={i}
                x1={130 + Math.cos(angle) * rInner}
                y1={130 + Math.sin(angle) * rInner}
                x2={130 + Math.cos(angle) * rOuter}
                y2={130 + Math.sin(angle) * rOuter}
                stroke={isLit ? '#FDE047' : 'rgba(148, 163, 184, 0.25)'}
                strokeWidth={isMajor ? 2.2 : 1.4}
                strokeLinecap="round"
              />
            );
          })}

          {/* Primary Overall Karma Ring */}
          <RingArc
            radius={101}
            strokeWidth={11}
            pct={pct}
            gradientId="karmaOverallGrad"
            trackColor="rgba(255, 255, 255, 0.065)"
            showTip={true}
            tipColor="#FDE047"
          />

          {/* Concentric Sattva Ring */}
          <RingArc
            radius={84}
            strokeWidth={6}
            pct={sattvaPct}
            gradientId="karmaSattvaGrad"
            trackColor="rgba(56, 189, 248, 0.1)"
          />

          {/* Concentric Rajas Ring */}
          <RingArc
            radius={72}
            strokeWidth={6}
            pct={rajasPct}
            gradientId="karmaRajasGrad"
            trackColor="rgba(245, 158, 11, 0.1)"
          />

          {/* Concentric Tamas Ring */}
          <RingArc
            radius={60}
            strokeWidth={6}
            pct={tamasPct}
            gradientId="karmaTamasGrad"
            trackColor="rgba(167, 139, 250, 0.1)"
          />

          {/* Crisp Obsidian Center Medallion (Zero Visual Collision with Text!) */}
          <circle
            cx="130"
            cy="130"
            r="49"
            fill="url(#karmaCenterBg)"
            stroke="rgba(245, 198, 72, 0.32)"
            strokeWidth="1.2"
          />
        </svg>

        {/* Centered Razor-Sharp Numeric Readout */}
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
          <div className="text-3xl sm:text-[34px] font-black font-mono tabular-nums tracking-tight bg-gradient-to-b from-white via-amber-100 to-amber-300 bg-clip-text text-transparent leading-none">
            {formatNumber(pct)}%
          </div>
          <div className="mt-1 text-[10.5px] font-bold text-slate-300 tracking-wide">
            {formatNumber(doneCount)} / {formatNumber(totalCount)}{' '}
            {L('ସମ୍ପୂର୍ଣ୍ଣ', 'पूर्ण', 'Done')}
          </div>
        </div>
      </div>

      {/* Stage Status Pill + 3-Guna Concentric Ring Legend */}
      <div className="mt-1 flex flex-col items-center gap-2">
        <span
          className={`px-3 py-0.5 rounded-full text-[11px] font-bold border ${
            pct === 100 && totalCount > 0
              ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200'
              : pct > 0
                ? 'bg-amber-500/12 border-amber-400/30 text-amber-200'
                : 'bg-white/[0.04] border-white/10 text-slate-300'
          }`}
        >
          {stageLabel}
        </span>

        <div className="flex items-center justify-center gap-3 text-[10px] font-semibold text-slate-400">
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-sky-400" />
            {L('ସତ୍ତ୍ୱ', 'सत्त्व', 'Sattva')} {formatNumber(Math.round(sattvaPct))}%
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-amber-400" />
            {L('ରଜଃ', 'रजः', 'Rajas')} {formatNumber(Math.round(rajasPct))}%
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-violet-400" />
            {L('ତମଃ', 'तमः', 'Tamas')} {formatNumber(Math.round(tamasPct))}%
          </span>
        </div>
      </div>
    </div>
  );
};
