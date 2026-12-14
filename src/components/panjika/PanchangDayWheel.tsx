// ============================================================================
//  THE DAY AS A WHEEL — one page of the Panchang book
//  A 24-hour clock: noon on top, midnight below, sunrise on the left, sunset on the right.
//  Ring: the 16 Choghadiyas. Outside it: Rahu Kaal, Yamaganda, Gulika, Abhijit …
//  The times are the ones of the two tables in the same book (see `panchangBook.ts`).
//  Letters are HTML placed in %, not SVG text, so the PDF picture uses the right fonts.
// ============================================================================
import React from 'react';
import type { BookTone, BookWheel } from './panchangBook';

const SIZE = 348;
const C = SIZE / 2;
const RING_OUT = 137;
const RING_IN = 96;
const ARC_R = 147;
/** Distance to the second track, for a time that overlaps another one. */
const TRACK = 13;

const SLOT: Record<BookTone, { fill: string; ink: string }> = {
  good: { fill: '#B9E6C3', ink: '#14532D' },
  info: { fill: '#C9DEFB', ink: '#1E3A8A' },
  bad: { fill: '#F9CCC2', ink: '#7F1D1D' },
  neutral: { fill: '#EFE3C8', ink: '#3B2614' },
};
/** One strong colour per time outside the ring; greens for good, warm and dark ones to avoid. */
const SPAN_COLORS = { good: ['#15803D', '#0F766E', '#4D7C0F'], bad: ['#B91C1C', '#C2410C', '#7C3AED', '#334155'] };

/** Minutes after midnight → degrees, clockwise from noon at the top. */
export const wheelAngle = (minutes: number) => ((((minutes - 720) / 1440) * 360) % 360 + 360) % 360;

const at = (minutes: number, r: number) => {
  const a = ((wheelAngle(minutes) - 90) * Math.PI) / 180;
  return { x: C + r * Math.cos(a), y: C + r * Math.sin(a) };
};
const length = (from: number, to: number) => (((to - from) % 1440) + 1440) % 1440;
const f = (n: number) => n.toFixed(2);

function band(from: number, to: number, rOut: number, rIn: number) {
  const [a, b, c, d] = [at(from, rOut), at(to, rOut), at(to, rIn), at(from, rIn)];
  const big = length(from, to) > 720 ? 1 : 0;
  return `M${f(a.x)} ${f(a.y)}A${rOut} ${rOut} 0 ${big} 1 ${f(b.x)} ${f(b.y)}L${f(c.x)} ${f(c.y)}A${rIn} ${rIn} 0 ${big} 0 ${f(d.x)} ${f(d.y)}Z`;
}
/** The part of the inner disc between two times. */
function pie(from: number, to: number, r: number) {
  const [a, b] = [at(from, r), at(to, r)];
  return `M${C} ${C}L${f(a.x)} ${f(a.y)}A${r} ${r} 0 ${length(from, to) > 720 ? 1 : 0} 1 ${f(b.x)} ${f(b.y)}Z`;
}

const Text: React.FC<{ x: number; y: number; className?: string; color: string; children: React.ReactNode }> = ({ x, y, className = '', color, children }) => (
  <span
    className={`absolute flex h-[1.5em] w-[7em] items-center justify-center whitespace-nowrap leading-none ${className}`}
    style={{ left: `${(x / SIZE) * 100}%`, top: `${(y / SIZE) * 100}%`, margin: '-0.75em 0 0 -3.5em', color }}
  >
    {children}
  </span>
);

export const PanchangDayWheel: React.FC<{ wheel: BookWheel; formatNumber: (n: number | string) => string; print: boolean }> = ({
  wheel,
  formatNumber,
  print,
}) => {
  const { sunrise, sunset, slots, spans, labels } = wheel;
  const used = { good: 0, bad: 0 };
  const marks = spans.map((s) => {
    const tone = s.tone === 'good' ? 'good' : 'bad';
    const color = SPAN_COLORS[tone][used[tone]++ % SPAN_COLORS[tone].length];
    // Two times that share an hour lie on two tracks
    return { ...s, color };
  });
  const tracks = marks.map((m, i) =>
    marks.slice(0, i).some((o) => length(o.from, m.from) < length(o.from, o.to) || length(m.from, o.from) < length(m.from, m.to)) ? 1 : 0
  );
  return (
    <div className="mt-[0.5em]">
      {/* On screen the letters also follow the width of the wheel, so the largest text size still fits in it */}
      <div className="mx-auto" style={{ width: print ? '33em' : 'min(100%, 26em)', containerType: print ? undefined : 'inline-size' }}>
      <div className="relative w-full" style={{ aspectRatio: '1 / 1', fontSize: print ? undefined : 'min(1em, 5.7cqw)' }}>
        <svg viewBox={`0 0 ${SIZE} ${SIZE}`} aria-hidden="true" style={{ display: 'block', width: '100%', height: '100%' }}>
          <path d={pie(sunrise, sunset, RING_IN)} fill="#FFE7A8" />
          <path d={pie(sunset, sunrise, RING_IN)} fill="#2B2F6B" />
          {[
            [40, 62], [78, 84], [-52, 70], [-76, 34], [36, 80], [62, 28], [-20, 50],
          ].map(([x, y], i) => (
            <circle key={i} cx={C + x} cy={C + y} r={i % 2 ? 1.1 : 1.7} fill="#FDE68A" />
          ))}
          {/* Sun by day, crescent by night */}
          {Array.from({ length: 12 }, (_, i) => {
            const a = (i * Math.PI) / 6;
            return (
              <line
                key={i}
                x1={C + 17 * Math.cos(a)}
                y1={C - 43 + 17 * Math.sin(a)}
                x2={C + 23 * Math.cos(a)}
                y2={C - 43 + 23 * Math.sin(a)}
                stroke="#EA8A0B"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
            );
          })}
          <circle cx={C} cy={C - 43} r="13" fill="#F59E0B" stroke="#EA8A0B" strokeWidth="1.5" />
          <path d={`M${C + 6} ${C + 27}a14 14 0 1 0 6 24a12 12 0 0 1 -6 -24Z`} fill="#FDF3D0" />
          {slots.map((s, i) => (
            <path key={i} d={band(s.from, s.to, RING_OUT, RING_IN)} fill={SLOT[s.tone].fill} stroke="#FFFBF1" strokeWidth="1.6" />
          ))}
          <circle cx={C} cy={C} r={RING_IN} fill="none" stroke="#C8963E" strokeWidth="2" />
          <circle cx={C} cy={C} r={RING_OUT} fill="none" stroke="#C8963E" strokeWidth="1.4" />
          {marks.map((m, i) => (
            <path key={m.label} d={band(m.from, m.to, ARC_R + 5 + tracks[i] * TRACK, ARC_R - 5 + tracks[i] * TRACK)} fill={m.color} />
          ))}
          {Array.from({ length: 24 }, (_, h) => {
            const a = at(h * 60, RING_IN);
            const b = at(h * 60, RING_IN - (h % 6 === 0 ? 8 : 4));
            const night = length(sunrise, h * 60) > length(sunrise, sunset);
            return <line key={h} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={night ? '#FDE68A' : '#9A3412'} strokeWidth={h % 6 === 0 ? 1.8 : 1} />;
          })}
          {[sunrise, sunset].map((m) => {
            const a = at(m, RING_OUT + 4);
            const b = at(m, 30);
            return <line key={m} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#C2410C" strokeWidth="2" />;
          })}
        </svg>
        {slots.map((s, i) => {
          const p = at(s.from + length(s.from, s.to) / 2, (RING_OUT + RING_IN) / 2);
          return (
            <Text key={i} x={p.x} y={p.y} color={SLOT[s.tone].ink} className="text-[0.6875em] font-bold">
              {s.name}
            </Text>
          );
        })}
        <Text x={C} y={C - 77} color="#7C2D12" className="text-[0.6875em] font-semibold">{labels.noon}</Text>
        <Text x={C} y={C + 73} color="#FDE68A" className="text-[0.6875em] font-semibold">{labels.midnight}</Text>
        <Text x={C - 54} y={C - 50} color="#7C2D12" className="text-[0.6875em] font-semibold">{labels.sunrise}</Text>
        <Text x={C - 54} y={C - 36} color="#7C2D12" className="text-[0.75em] font-bold">{labels.sunriseTime}</Text>
        <Text x={C + 54} y={C - 50} color="#7C2D12" className="text-[0.6875em] font-semibold">{labels.sunset}</Text>
        <Text x={C + 54} y={C - 36} color="#7C2D12" className="text-[0.75em] font-bold">{labels.sunsetTime}</Text>
        {marks.map((m, i) => {
          const p = at(m.from + length(m.from, m.to) / 2, ARC_R + tracks[i] * TRACK);
          return (
            <span
              key={m.label}
              className="absolute flex h-[1.6em] w-[1.6em] items-center justify-center rounded-full text-[0.6875em] font-bold leading-none"
              style={{
                left: `${(p.x / SIZE) * 100}%`,
                top: `${(p.y / SIZE) * 100}%`,
                margin: '-0.8em 0 0 -0.8em',
                background: m.color,
                color: '#FFFBF1',
                border: '1px solid #FFFBF1',
              }}
            >
              {formatNumber(i + 1)}
            </span>
          );
        })}
      </div>
      </div>
      <ul className={`mt-[0.6em] grid gap-x-[0.9em] gap-y-[0.35em] ${print ? 'grid-cols-2' : 'grid-cols-1 sm:grid-cols-2'}`}>
        {marks.map((m, i) => (
          <li key={m.label} className="flex items-start gap-[0.5em]" data-wheel-time="">
            <span
              className="flex h-[1.6em] w-[1.6em] shrink-0 items-center justify-center rounded-full text-[0.6875em] font-bold leading-none"
              style={{ background: m.color, color: '#FFFBF1' }}
            >
              {formatNumber(i + 1)}
            </span>
            <span className="min-w-0 flex-1 text-[0.8125em] leading-snug">
              <span className="font-semibold">{m.label}</span>{' '}
              <span className="whitespace-nowrap font-semibold tabular-nums" style={{ color: m.color }}>{m.window}</span>
            </span>
          </li>
        ))}
      </ul>
      <div className="mt-[0.7em] flex flex-wrap items-center justify-center gap-x-[1em] gap-y-[0.2em] text-[0.75em]">
        {(['good', 'info', 'bad'] as const).map((k) => (
          <span key={k} className="flex items-center gap-[0.4em]">
            <span className="h-[0.9em] w-[0.9em] rounded-[0.2em]" style={{ background: SLOT[k].fill, border: `1px solid ${SLOT[k].ink}` }} />
            {labels[k]}
          </span>
        ))}
      </div>
    </div>
  );
};
