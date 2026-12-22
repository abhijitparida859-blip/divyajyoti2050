// Gold work of the "Ratna Mandal" look: lotus petals, corner pieces and pillars. All drawn by the app, only
// for beauty (a pillar's height is a number of the chart, given by whoever draws it).
import React from 'react';

/** The gold of every setting, ring and pillar. */
export const GoldGradient: React.FC<{ id: string; /** Across (pillars) instead of from corner to corner. */ across?: boolean }> = ({ id, across }) =>
  across ? (
    <linearGradient id={id} x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stopColor="#8f5712" />
      <stop offset=".3" stopColor="#fbe7a6" />
      <stop offset=".55" stopColor="#d79c37" />
      <stop offset="1" stopColor="#87500f" />
    </linearGradient>
  ) : (
    <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stopColor="#fff2b8" />
      <stop offset=".35" stopColor="#e5b04a" />
      <stop offset=".6" stopColor="#a8691a" />
      <stop offset="1" stopColor="#f7dc8d" />
    </linearGradient>
  );

/** An id that is safe inside url(#…). */
export function useGoldId(): string {
  return `dj-gold-${React.useId().replace(/[^a-zA-Z0-9]/g, '_')}`;
}

/** A ring of petals that stand on a circle of radius `r`; `fill` is a gold gradient. */
export const Petals: React.FC<{ cx: number; cy: number; r: number; count: number; length: number; fill: string; opacity?: number }> = ({ cx, cy, r, count, length, fill, opacity = 1 }) => (
  <g opacity={opacity}>
    {Array.from({ length: count }, (_, i) => (
      <path
        key={i}
        transform={`rotate(${((i * 360) / count).toFixed(2)} ${cx} ${cy})`}
        d={`M${cx} ${cy - r}q${length * 0.42} ${-length * 0.5} 0 ${-length}q${-length * 0.42} ${length * 0.5} 0 ${length}`}
        fill={fill}
        stroke="#ffe9a8"
        strokeWidth={0.6}
      />
    ))}
  </g>
);

/** The two corner pieces above a wheel, for a picture `width` wide. */
export const GoldCorners: React.FC<{ width: number; y: number; scale?: number; fill: string }> = ({ width, y, scale = 0.8, fill }) => {
  const d = 'M0 0h54q-22 5 -26 22q-6 -8 -14 -8q0 8 8 14q-17 4 -22 26z';
  return (
    <g fill={fill} opacity={0.92}>
      <path transform={`translate(8 ${y}) scale(${scale})`} d={d} />
      <path transform={`translate(${width - 8} ${y}) scale(${-scale} ${scale})`} d={d} />
    </g>
  );
};

/** A fluted pillar from `foot` up to `top`; `shaft` = gradient across, `gold` = gradient of head and base. */
export const Pillar: React.FC<{ x: number; top: number; foot: number; w: number; shaft: string; gold: string }> = ({ x, top, foot, w, shaft, gold }) => {
  const head = Math.min(9, Math.max(2, (foot - top) * 0.3));
  const base = 6;
  const wide = w * 0.68;
  const from = top + head;
  return (
    <g>
      <rect x={x - w / 2} y={from} width={w} height={Math.max(0, foot - from)} fill={shaft} />
      {foot - from > 18 &&
        [-0.24, 0, 0.24].map((k) => <path key={k} d={`M${(x + k * w).toFixed(1)} ${from + 4}V${foot - 4}`} stroke="#7d4a0f" strokeOpacity={0.55} strokeWidth={w > 20 ? 1 : 0.7} />)}
      <path d={`M${x - wide} ${top}h${wide * 2}l${-w * 0.18} ${head}h${-(wide * 2 - w * 0.36)}z`} fill={gold} stroke="#7d4a0f" strokeOpacity={0.4} strokeWidth={0.5} />
      <rect x={x - wide} y={foot} width={wide * 2} height={base} rx={1} fill={gold} />
    </g>
  );
};
