// The gold 24-hour ring of the Planner: noon on top. On the first page it goes round the 3D watch and
// carries the day's tasks; in "New task" the badge on it is pulled to the time of the task.
import React, { useMemo, useRef } from 'react';
import { Check } from 'lucide-react';
import { RING_BOX, minutesAt, ringArc, ringPoint, type RingSegment } from '../../core/todo/dayRing';
import type { TaskKind } from './plannerKinds';

export interface DayRingBadge {
  id: string;
  minutes: number;
  kind: TaskKind;
  done: boolean;
  /** Tasks in this badge; above 1 the number is written instead of the icon. */
  count: number;
  selected: boolean;
  /** Just put into the watch: it drops into its place. */
  fresh?: boolean;
  label: string;
}

export interface DayRingProps {
  segments: RingSegment[];
  /** Minutes of the day; the light part of the ring. */
  sunrise: number;
  sunset: number;
  /** White needle, null when the day shown is not today. */
  now: number | null;
  badges?: DayRingBadge[];
  onBadge?: (id: string) => void;
  /** Turns the ring into a time picker. */
  pick?: { minutes: number; kind: TaskKind; onChange: (minutes: number) => void; label: string; valueText: string };
  /** Hours written inside the ring (only where the middle is free). */
  hours?: (h: number) => string;
  ariaLabel: string;
  fmtN: (n: number | string) => string;
  className?: string;
  style?: React.CSSProperties;
  testId?: string;
  children?: React.ReactNode;
}

const C = RING_BOX / 2;
const R = 156;
const SEG: Record<RingSegment['kind'], { stroke: string; width: number; opacity: number }> = {
  choghadiya: { stroke: '#35d38c', width: 5, opacity: 0.6 },
  muhurta: { stroke: '#3fe39a', width: 10, opacity: 1 },
  avoid: { stroke: '#ff6a5e', width: 10, opacity: 1 },
};
const pct = (v: number) => `${(v / RING_BOX) * 100}%`;

/** The still part of the ring; drawn again only when the day or the place changes. */
const RingFace: React.FC<Pick<DayRingProps, 'segments' | 'sunrise' | 'sunset'>> = React.memo(({ segments, sunrise, sunset }) => (
  <g>
    <circle cx={C} cy={C} r="174" fill="#0a1330" />
    <circle cx={C} cy={C} r="176" fill="none" stroke="url(#djRingGold)" strokeWidth="3.5" />
    <circle cx={C} cy={C} r={R} fill="none" stroke="#1b2a66" strokeWidth="30" />
    <path d={ringArc(sunrise, sunset, R)} fill="none" stroke="#2c66a8" strokeWidth="30" />
    {segments.map((s) => (
      <path key={`${s.from}-${s.kind}`} data-kind={s.kind} d={ringArc(s.from, s.to, R)} fill="none" stroke={SEG[s.kind].stroke} strokeWidth={SEG[s.kind].width} opacity={SEG[s.kind].opacity} />
    ))}
    {Array.from({ length: 24 }, (_, h) => {
      const big = h % 6 === 0;
      const a = ringPoint(h * 60, 171);
      const b = ringPoint(h * 60, big ? 161 : 166);
      return <line key={h} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#ffe29a" strokeWidth={big ? 2.6 : 1.2} />;
    })}
    <circle cx={C} cy={C} r="139" fill="#0a1330" stroke="url(#djRingGold)" strokeWidth="2.5" />
  </g>
));

export const DayRing: React.FC<DayRingProps> = ({
  segments,
  sunrise,
  sunset,
  now,
  badges = [],
  onBadge,
  pick,
  hours,
  ariaLabel,
  fmtN,
  className = '',
  style,
  testId = 'planner-day-ring',
  children,
}) => {
  const box = useRef<HTMLDivElement | null>(null);
  const dragging = useRef(false);
  const needle = useMemo(() => (now === null ? null : { a: ringPoint(now, 139), b: ringPoint(now, 173) }), [now]);

  const moveTo = (e: React.PointerEvent) => {
    const r = box.current?.getBoundingClientRect();
    if (!r || !pick) return;
    const next = minutesAt(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2));
    if (next !== pick.minutes) pick.onChange(next);
  };
  const nudge = (e: React.KeyboardEvent) => {
    if (!pick) return;
    const by = { ArrowRight: 5, ArrowUp: 5, ArrowLeft: -5, ArrowDown: -5, PageUp: 60, PageDown: -60 }[e.key];
    if (!by) return;
    e.preventDefault();
    pick.onChange((pick.minutes + by + 1440) % 1440);
  };
  const pickAt = pick ? ringPoint(pick.minutes, R) : null;

  return (
    <div ref={box} data-testid={testId} className={`relative aspect-square select-none ${className}`} style={style}>
      <svg viewBox={`0 0 ${RING_BOX} ${RING_BOX}`} className="absolute inset-0 h-full w-full" role="img" aria-label={ariaLabel}>
        <defs>
          <linearGradient id="djRingGold" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#fff0b8" />
            <stop offset="0.3" stopColor="#c9922e" />
            <stop offset="0.55" stopColor="#ffe29a" />
            <stop offset="1" stopColor="#7a4d10" />
          </linearGradient>
        </defs>
        <RingFace segments={segments} sunrise={sunrise} sunset={sunset} />
        {needle && (
          <g data-testid="planner-ring-now">
            <line x1={needle.a.x} y1={needle.a.y} x2={needle.b.x} y2={needle.b.y} stroke="#0a1330" strokeWidth="6" strokeLinecap="round" />
            <line x1={needle.a.x} y1={needle.a.y} x2={needle.b.x} y2={needle.b.y} stroke="#fff" strokeWidth="3" strokeLinecap="round" />
            <circle cx={needle.b.x} cy={needle.b.y} r="5.5" fill="#fff" />
          </g>
        )}
      </svg>
      {hours &&
        [0, 3, 6, 9, 12, 15, 18, 21].map((h) => {
          const p = ringPoint(h * 60, 121);
          return (
            <span key={h} aria-hidden="true" className="absolute -translate-x-1/2 -translate-y-1/2 text-[min(0.75rem,3.4vw)] font-semibold leading-none text-dj-muted" style={{ left: pct(p.x), top: pct(p.y) }}>
              {hours(h)}
            </span>
          );
        })}
      {pick && (
        // The whole band takes the finger; the middle below lies on top and keeps the page scrolling.
        <div
          role="slider"
          tabIndex={0}
          data-testid="planner-ring-pick"
          data-no-lens=""
          aria-label={pick.label}
          aria-valuemin={0}
          aria-valuemax={1435}
          aria-valuenow={pick.minutes}
          aria-valuetext={pick.valueText}
          onKeyDown={nudge}
          onPointerDown={(e) => {
            dragging.current = true;
            try {
              e.currentTarget.setPointerCapture(e.pointerId);
            } catch {
              /* older WebViews */
            }
            moveTo(e);
          }}
          onPointerMove={(e) => dragging.current && moveTo(e)}
          onPointerUp={() => (dragging.current = false)}
          onPointerCancel={() => (dragging.current = false)}
          className="absolute inset-[-2%] cursor-grab touch-none rounded-full outline-none focus-visible:ring-2 focus-visible:ring-dj-accent active:cursor-grabbing"
        />
      )}
      <div className="pointer-events-none absolute inset-[12.4%] grid place-items-center rounded-full">{children}</div>
      {badges.map((b) => {
        const p = ringPoint(b.minutes, R);
        return (
          <button
            key={b.id}
            type="button"
            data-testid={`planner-badge-${b.id}`}
            aria-label={b.label}
            aria-pressed={b.selected}
            onClick={() => onBadge?.(b.id)}
            className="absolute grid -translate-x-1/2 -translate-y-1/2 cursor-pointer place-items-center rounded-full"
            style={{ left: pct(p.x), top: pct(p.y), width: 44, height: 44, zIndex: b.selected ? 3 : b.done ? 1 : 2 }}
          >
            <span
              className={`dj-ring-badge ${b.done ? 'dj-ring-badge-done' : ''} ${b.selected ? 'dj-ring-badge-on' : ''} ${b.fresh ? 'dj-ring-badge-new' : ''}`}
              style={b.done ? undefined : { backgroundColor: b.kind.color }}
            >
              {b.count > 1 ? (
                <b className="text-[0.8125rem] leading-none">{fmtN(b.count)}</b>
              ) : b.done ? (
                <Check className="h-4 w-4" strokeWidth={3} aria-hidden="true" />
              ) : (
                <b.kind.Icon className="h-4 w-4" aria-hidden="true" />
              )}
            </span>
          </button>
        );
      })}
      {pick && pickAt && (
        <span
          aria-hidden="true"
          className="dj-ring-badge dj-ring-badge-on pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
          style={{ left: pct(pickAt.x), top: pct(pickAt.y), backgroundColor: pick.kind.color, width: 44, height: 44 }}
        >
          <pick.kind.Icon className="h-5 w-5" />
        </span>
      )}
    </div>
  );
};
