// Dincharya header (Dec 2026 redesign): the sun's path over today with the five marks the
// routines use (Brahma, sunrise, Abhijit, Vijaya, Godhuli), from the day's real windows.
import React from 'react';
import type { DayWindows } from '../../core/todo/todoPlanner';
import { dayArcMarks, fractionOfDay, pointOnArc } from '../../core/todo/plannerView';

export interface DayArcProps {
  windows: DayWindows;
  nowMinutes: number;
  label: (key: 'brahma' | 'sunrise' | 'abhijit' | 'vijaya' | 'godhuli') => string;
  fmtT: (t: string) => string;
  title: string;
}

const COLORS = { brahma: '#A78BFA', sunrise: '#F59E0B', abhijit: '#4ADE80', vijaya: '#60A5FA', godhuli: '#F472B6' } as const;
const X0 = 15, Y0 = 95, XC = 165, YC = -25, X1 = 315, Y1 = 95;

export const DayArc: React.FC<DayArcProps> = ({ windows, nowMinutes, label, fmtT, title }) => {
  const marks = dayArcMarks(windows);
  if (marks.length < 2) return null;
  const start = marks[0].minutes;
  const end = Math.max(marks[marks.length - 1].minutes + 30, start + 60);
  const tNow = fractionOfDay(nowMinutes, start, end);
  const sun = pointOnArc(tNow, X0, Y0, XC, YC, X1, Y1);
  // The lit part of the path, drawn as many short steps up to the sun
  const steps = Math.max(1, Math.round(tNow * 40));
  const lit = Array.from({ length: steps + 1 }, (_, i) => pointOnArc((tNow * i) / steps, X0, Y0, XC, YC, X1, Y1))
    .map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');
  return (
    <div data-testid="todo-day-arc" className="rounded-2xl border border-dj-line bg-dj-surface-2 px-3 pt-3 pb-1">
      <p className="text-[0.8125rem] font-semibold text-dj-accent">{title}</p>
      <svg viewBox="0 0 330 112" className="w-full h-auto" role="img" aria-label={marks.map(m => `${label(m.key)} ${fmtT(m.time)}`).join(', ')}>
        <path d={`M${X0} ${Y0} Q${XC} ${YC} ${X1} ${Y1}`} fill="none" strokeWidth="2" strokeDasharray="4 5" style={{ stroke: 'rgb(var(--dj-line))' }} />
        {tNow > 0 && <path d={lit} fill="none" stroke="#E8B64C" strokeWidth="3" />}
        <line x1="0" y1={Y0} x2="330" y2={Y0} strokeWidth="1" style={{ stroke: 'rgb(var(--dj-line))' }} />
        {tNow > 0 && tNow < 1 && (
          <g>
            <circle cx={sun.x} cy={sun.y} r="15" fill="#FFD36B" opacity="0.2" />
            <circle cx={sun.x} cy={sun.y} r="9" fill="#FFD36B" />
          </g>
        )}
        {marks.map((m, i) => {
          const p = pointOnArc(fractionOfDay(m.minutes, start, end), X0, Y0, XC, YC, X1, Y1);
          const below = m.key === 'brahma' || m.key === 'sunrise' || m.key === 'godhuli';
          const anchor = m.key === 'abhijit' || m.key === 'godhuli' ? 'end' : 'start';
          return (
            <g key={m.key}>
              <circle cx={p.x} cy={p.y} r="5" fill={COLORS[m.key]} />
              <text
                x={p.x + (m.key === 'abhijit' ? -6 : m.key === 'sunrise' || m.key === 'vijaya' ? 6 : 0)}
                y={below ? Math.min(108, p.y + 16) : p.y - 9}
                fontSize="11"
                textAnchor={anchor}
                style={{ fill: 'rgb(var(--dj-text))' }}
              >
                {label(m.key)} {fmtT(m.time)}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};
