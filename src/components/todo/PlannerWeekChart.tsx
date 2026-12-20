// Meri pragati: last 7 days as bars (share done) with a gold percent line (Dec 2026 redesign).
// Every bar is the real done/planned count of that day; a day with nothing planned stays empty.
import React from 'react';
import { buildWeekChart } from '../../core/todo/plannerView';

export interface PlannerWeekRow {
  key: string;
  label: string;
  done: number;
  scheduled: number;
  isToday: boolean;
  isSelected?: boolean;
}

export interface PlannerWeekChartProps {
  rows: PlannerWeekRow[];
  fmtN: (n: number | string) => string;
  allDoneLabel: string;
  ariaLabel: string;
  onPick?: (key: string) => void;
}

const W = 336;
const TOP = 40;
const BOTTOM = 150;
const BAR_W = 30;

export const PlannerWeekChart: React.FC<PlannerWeekChartProps> = ({ rows, fmtN, allDoneLabel, ariaLabel, onPick }) => {
  const chart = buildWeekChart(rows, { width: W, plotTop: TOP, plotBottom: BOTTOM, barW: BAR_W });
  return (
    <div data-testid="todo-week-chart">
      <svg viewBox={`0 0 ${W} 180`} className="w-full h-auto" role="img" aria-label={ariaLabel}>
        <defs>
          <linearGradient id="djWeekBar" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#7CC4FF" />
            <stop offset="1" stopColor="#2D5BD8" />
          </linearGradient>
          <linearGradient id="djWeekBarToday" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#FFE39A" />
            <stop offset="1" stopColor="#C98A1E" />
          </linearGradient>
          <linearGradient id="djWeekArea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#F6D27A" stopOpacity="0.35" />
            <stop offset="1" stopColor="#F6D27A" stopOpacity="0" />
          </linearGradient>
        </defs>
        <line x1="4" y1={TOP} x2={W - 4} y2={TOP} strokeDasharray="4 4" style={{ stroke: 'rgb(var(--dj-line))' }} />
        <text x={W - 4} y={TOP - 6} textAnchor="end" fontSize="10" style={{ fill: 'rgb(var(--dj-muted))' }}>
          {allDoneLabel}
        </text>
        {rows.map((r, i) => {
          const p = chart.points[i];
          return (
            <g key={r.key} onClick={onPick ? () => onPick(r.key) : undefined} style={onPick ? { cursor: 'pointer' } : undefined}>
              <rect x={p.x} y={TOP} width={BAR_W} height={BOTTOM - TOP} rx="8" style={{ fill: 'rgb(var(--dj-surface-2))' }} stroke={r.isSelected ? '#E8B64C' : 'none'} />
              {p.barH > 0 && (
                <rect
                  data-testid={`todo-week-bar-${r.key}`}
                  x={p.x}
                  y={BOTTOM - p.barH}
                  width={BAR_W}
                  height={p.barH}
                  rx="8"
                  fill={r.isToday ? 'url(#djWeekBarToday)' : 'url(#djWeekBar)'}
                />
              )}
              <text x={p.cx} y={Math.min(BOTTOM - p.barH - 6, BOTTOM - 10)} textAnchor="middle" fontSize="11" fontWeight="700" style={{ fill: 'rgb(var(--dj-text))' }}>
                {fmtN(r.done)}/{fmtN(r.scheduled)}
              </text>
              <text x={p.cx} y="170" textAnchor="middle" fontSize="12" fontWeight={r.isToday ? 700 : 400} style={{ fill: r.isToday ? 'rgb(var(--dj-accent))' : 'rgb(var(--dj-muted))' }}>
                {r.label}
              </text>
            </g>
          );
        })}
        {chart.area && <path d={chart.area} fill="url(#djWeekArea)" />}
        {chart.line && <path d={chart.line} fill="none" stroke="#E8B64C" strokeWidth="2.2" strokeLinejoin="round" />}
        {chart.points.map((p, i) => (
          <circle key={rows[i].key} cx={p.cx} cy={p.py} r="3.5" stroke="#E8B64C" strokeWidth="2" style={{ fill: 'rgb(var(--dj-bg))' }} />
        ))}
      </svg>
    </div>
  );
};
