// Naya kaam (advanced form, Dec 2026): one strip for the day, 4 AM to 10 PM. Green = Brahma,
// Abhijit and Vijaya muhurtas, gold = sunrise, red = Rahu Kaal and Yamaganda, purple = Godhuli.
// A white mark shows the time chosen for the task.
import React from 'react';
import { timeStrToMinutes, type DayWindows } from '../../core/todo/todoPlanner';

export interface ShubhStripProps {
  windows: DayWindows;
  chosenTime?: string;
  fmtN: (n: number | string) => string;
  ariaLabel: string;
}

const START = 4 * 60;
const END = 22 * 60;
const W = 330;

export function stripX(minutes: number): number {
  const t = Math.min(1, Math.max(0, (minutes - START) / (END - START)));
  return Math.round(t * W * 10) / 10;
}

export const ShubhStrip: React.FC<ShubhStripProps> = ({ windows, chosenTime, fmtN, ariaLabel }) => {
  const band = (a: string, b: string | null, color: string, key: string) => {
    const s = timeStrToMinutes(a);
    const e = b ? timeStrToMinutes(b) : s + 15;
    if (s < 0 || e < 0) return null;
    const x = stripX(s);
    return <rect key={key} data-testid={`todo-strip-${key}`} x={x} y="18" width={Math.max(4, stripX(e) - x)} height="16" rx="4" fill={color} />;
  };
  const chosen = chosenTime ? timeStrToMinutes(chosenTime) : -1;
  const hours: Array<[number, number]> = [[4, 4], [8, 8], [12, 12], [16, 4], [20, 8]];
  return (
    <svg viewBox={`0 0 ${W} 60`} className="w-full h-auto" role="img" aria-label={ariaLabel} data-testid="todo-shubh-strip">
      <rect x="0" y="18" width={W} height="16" rx="8" style={{ fill: 'rgb(var(--dj-bg))' }} />
      {band(windows.brahma.start, windows.brahma.end, '#4ADE80', 'brahma')}
      {band(windows.sunrise, null, '#FCD34D', 'sunrise')}
      {windows.abhijit.isAuspicious && band(windows.abhijit.start, windows.abhijit.end, '#4ADE80', 'abhijit')}
      {band(windows.vijaya.start, windows.vijaya.end, '#4ADE80', 'vijaya')}
      {band(windows.rahu.start, windows.rahu.end, '#F87171', 'rahu')}
      {band(windows.yamaganda.start, windows.yamaganda.end, '#F87171', 'yamaganda')}
      {band(windows.godhuli.start, windows.godhuli.end, '#A78BFA', 'godhuli')}
      {chosen >= START && chosen <= END && (
        <g data-testid="todo-strip-mark">
          <line x1={stripX(chosen)} y1="8" x2={stripX(chosen)} y2="44" strokeWidth="2.5" style={{ stroke: 'rgb(var(--dj-text))' }} />
          <circle cx={stripX(chosen)} cy="8" r="5" style={{ fill: 'rgb(var(--dj-text))' }} />
        </g>
      )}
      {hours.map(([h, label]) => (
        <text key={h} x={Math.min(W - 6, Math.max(6, stripX(h * 60)))} y="56" textAnchor="middle" fontSize="10" style={{ fill: 'rgb(var(--dj-muted))' }}>
          {fmtN(label)}
        </text>
      ))}
    </svg>
  );
};
