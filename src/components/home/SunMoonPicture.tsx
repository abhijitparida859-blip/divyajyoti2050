// ============================================================================
//  SUN & MOON PICTURE — the Sun's way across the day and the Moon's real phase
//  • SunDayArc: sunrise → sunset arc; today the Sun stands where it is now (below the line at night)
//  • MoonPhaseDisc: lit part drawn from the illuminated fraction, waxing side on the right
//    (as seen from India); plain SVG, always on a dark sky
// ============================================================================
import React, { useId } from 'react';

interface ArcProps {
  sunriseMin: number;
  sunsetMin: number;
  /** IST minutes now; null for any other date (the Sun is drawn at midday). */
  nowMin: number | null;
  riseLabel: string;
  setLabel: string;
  ariaLabel: string;
}

const W = 320;
const H = 132;
const X0 = 34;
const X1 = W - 34;
const HORIZON = 98;
const PEAK = 78;

/** Point of the Sun on the picture: fraction 0 = sunrise, 1 = sunset. */
export function sunArcPoint(fraction: number): { x: number; y: number } {
  const f = Math.max(0, Math.min(1, fraction));
  return { x: X0 + (X1 - X0) * f, y: HORIZON - PEAK * Math.sin(Math.PI * f) };
}

export const SunDayArc: React.FC<ArcProps> = ({ sunriseMin, sunsetMin, nowMin, riseLabel, setLabel, ariaLabel }) => {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const span = Math.max(1, sunsetMin - sunriseMin);
  const isDay = nowMin === null || (nowMin >= sunriseMin && nowMin <= sunsetMin);
  const f = nowMin === null ? 0.5 : (nowMin - sunriseMin) / span;
  const p = sunArcPoint(f);
  const path = Array.from({ length: 41 }, (_, i) => {
    const q = sunArcPoint(i / 40);
    return `${i ? 'L' : 'M'}${q.x.toFixed(1)} ${q.y.toFixed(1)}`;
  }).join(' ');
  return (
    <svg data-testid="sun-day-arc" data-day={isDay ? 'day' : 'night'} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={ariaLabel} className="block w-full rounded-2xl">
      <defs>
        <linearGradient id={`sky${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={isDay ? '#2b6cb0' : '#0b1030'} />
          <stop offset="1" stopColor={isDay ? '#f3b169' : '#27245a'} />
        </linearGradient>
        <radialGradient id={`sun${id}`}>
          <stop offset="0" stopColor="#fff7d6" />
          <stop offset="0.5" stopColor="#ffc24a" />
          <stop offset="1" stopColor="#ffb02e" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width={W} height={H} fill={`url(#sky${id})`} />
      {!isDay &&
        [[40, 22], [78, 46], [120, 18], [166, 34], [214, 16], [252, 44], [290, 24], [146, 60], [196, 66]].map(([x, y]) => (
          <circle key={`${x}`} cx={x} cy={y} r="1.1" fill="#f6ecd2" opacity="0.8" />
        ))}
      <path d={path} fill="none" stroke="#fff3d0" strokeOpacity="0.75" strokeWidth="1.6" strokeDasharray="4 5" />
      {isDay && (
        <>
          <circle cx={p.x} cy={p.y} r="20" fill={`url(#sun${id})`} />
          <circle cx={p.x} cy={p.y} r="8.5" fill="#ffcf5c" stroke="#fff7d6" strokeWidth="1" />
        </>
      )}
      <rect y={HORIZON} width={W} height={H - HORIZON} fill="#1d1430" opacity="0.82" />
      <line x1="0" x2={W} y1={HORIZON} y2={HORIZON} stroke="#f5c262" strokeWidth="1.2" />
      <circle cx={X0} cy={HORIZON} r="3.5" fill="#f5c262" />
      <circle cx={X1} cy={HORIZON} r="3.5" fill="#f08a1c" />
      <text x={8} y={H - 12} fill="#ffe9bd" fontSize="13" fontWeight="600">
        {riseLabel}
      </text>
      <text x={W - 8} y={H - 12} textAnchor="end" fill="#ffe9bd" fontSize="13" fontWeight="600">
        {setLabel}
      </text>
    </svg>
  );
};

/** SVG path of the lit part of a disc of radius r around 0,0. */
export function litMoonPath(r: number, illum: number, waxing: boolean): string {
  const k = Math.max(0, Math.min(1, illum));
  const rx = (r * Math.abs(1 - 2 * k)).toFixed(2);
  const limb = waxing ? 1 : 0;
  // Terminator: bulges towards the lit side for a crescent, away from it when gibbous.
  const back = k < 0.5 ? 1 - limb : limb;
  return `M0 ${-r} A${r} ${r} 0 0 ${limb} 0 ${r} A${rx} ${r} 0 0 ${back} 0 ${-r} Z`;
}

/** `large`: without its own sky, for the place of the 3D Moon on a phone that cannot draw 3D. */
export const MoonPhaseDisc: React.FC<{ illum: number; waxing: boolean; ariaLabel: string; large?: boolean }> = ({
  illum,
  waxing,
  ariaLabel,
  large = false,
}) => (
  <svg
    data-testid="moon-phase-disc"
    viewBox="-40 -40 80 80"
    role="img"
    aria-label={ariaLabel}
    className={large ? 'h-full w-full' : 'h-[4.5rem] w-[4.5rem] shrink-0 rounded-2xl'}
  >
    {!large && <rect x="-40" y="-40" width="80" height="80" fill="#0b1030" />}
    <circle r="27" fill="#2a2f4d" />
    <path d={litMoonPath(27, illum, waxing)} fill="#f4eed8" />
    <g fill="#8d8a86" opacity="0.28">
      <circle cx="-8" cy="-9" r="6" />
      <circle cx="7" cy="-4" r="4" />
      <circle cx="-3" cy="9" r="5" />
      <circle cx="12" cy="10" r="3" />
    </g>
  </svg>
);
