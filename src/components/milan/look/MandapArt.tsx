// "Varmala Mandap": a garland of 36 marigolds hangs between the two frames, in eight groups, one for each
// koot. A flower that bloomed is a gun that was given, half a flower half a gun, a pale bud none.
import React from 'react';
import { gunUnits, kootShort, type KootLight } from '../../../core/milan/milanLook';
import type { HeroArtProps, LookArtProps } from './artTypes';

const f1 = (n: number) => n.toFixed(1);
const ring = (n: number, r: number, len: number, w: number, fill: string) =>
  Array.from({ length: n }, (_, i) => <ellipse key={`${fill}${i}`} cy={-r} rx={w} ry={len} transform={`rotate(${f1((i * 360) / n)})`} fill={fill} />);

/** Drawn once at radius 10; every flower of a garland is a <use> of it. */
const FlowerDefs: React.FC<{ id: string }> = ({ id }) => (
  <>
    <g id={`${id}-bloom`}>
      <circle r={10} fill="#d9590a" />
      {ring(11, 7.2, 3.6, 2.7, '#f27c12')}
      {ring(9, 4.5, 3.3, 2.4, '#ffa92b')}
      {ring(6, 2, 2.4, 1.8, '#ffd45c')}
    </g>
    <g id={`${id}-rose`}>
      <circle r={10} fill="#c2185b" />
      {ring(11, 7.2, 3.6, 2.7, '#e0397a')}
      {ring(9, 4.5, 3.3, 2.4, '#ff7aa8')}
      {ring(6, 2, 2.4, 1.8, '#ffc1d6')}
    </g>
    <g id={`${id}-bud`}>
      <circle r={8} fill="#f4e7cf" stroke="#b8965f" strokeWidth={1.2} />
      <path d="M-4.5 2.5Q0 -7.5 4.5 2.5M0 -5V4" stroke="#b8965f" strokeWidth={1.1} fill="none" />
    </g>
    <path id={`${id}-leaf`} d="M0 0Q6 -5 12 0Q6 5 0 0z" fill="#2a8a45" stroke="#1d6b35" strokeWidth={0.6} />
    <clipPath id={`${id}-half`}>
      <rect x={-12} y={-12} width={12} height={24} />
    </clipPath>
  </>
);

const Flower: React.FC<{ id: string; unit: 0 | 0.5 | 1; x: number; y: number; size: number; turn?: number }> = ({ id, unit, x, y, size, turn = 0 }) => (
  <g transform={`translate(${f1(x)} ${f1(y)}) scale(${size})`} data-gun={unit}>
    {unit < 1 && <use href={`#${id}-bud`} />}
    {unit === 1 && <use href={`#${id}-bloom`} transform={`rotate(${turn})`} />}
    {unit === 0.5 && (
      <g clipPath={`url(#${id}-half)`}>
        <use href={`#${id}-bloom`} />
      </g>
    )}
  </g>
);

// The thread of the garland, a cubic curve measured once
const [A, B, C, D] = [
  [80, 16],
  [64, 196],
  [326, 196],
  [310, 16],
];
const POINTS = Array.from({ length: 401 }, (_, i) => {
  const t = i / 400;
  const u = 1 - t;
  return [0, 1].map((j) => u * u * u * A[j] + 3 * u * u * t * B[j] + 3 * u * t * t * C[j] + t * t * t * D[j]) as [number, number];
});
const LENGTHS = POINTS.reduce<number[]>((sum, p, i) => [...sum, i ? sum[i - 1] + Math.hypot(p[0] - POINTS[i - 1][0], p[1] - POINTS[i - 1][1]) : 0], []);
const TOTAL = LENGTHS[LENGTHS.length - 1];
/** Point and direction (radians) at a length of the thread. */
function along(l: number): [number, number, number] {
  const i = Math.max(1, LENGTHS.findIndex((v) => v >= l));
  const [a, b] = [POINTS[i - 1], POINTS[i]];
  return [b[0], b[1], Math.atan2(b[1] - a[1], b[0] - a[0])];
}
const GAP = 5;
const STEP = (TOTAL - 7 * GAP) / 36;

const Garland: React.FC<HeroArtProps> = ({ language, num, lights, label }) => {
  const id = `dj-mala-${React.useId().replace(/[^a-zA-Z0-9]/g, '_')}`;
  let l = STEP / 2;
  const groups = lights.map((k, i) => {
    const from = l;
    const flowers = gunUnits(k.points ?? 0, k.max).map((unit, j) => {
      const [x, y] = along(l);
      l += STEP;
      return <Flower key={j} id={id} unit={unit} x={x} y={y} size={0.77} turn={j * 23} />;
    });
    const [mx, my, dir] = along((from + l - STEP) / 2);
    const [lx, ly, ldir] = along(l - STEP / 2 + GAP / 2);
    l += GAP;
    const nx = mx - Math.sin(dir) * 22;
    const ny = my + Math.cos(dir) * 22;
    const low = ny > 140;
    const anchor = low ? 'middle' : nx < 195 ? 'end' : 'start';
    const deg = (ldir * 180) / Math.PI;
    const value = k.points === null ? num(k.max) : `${num(k.points)}/${num(k.max)}`;
    const tone = k.points === null ? '#7a5a34' : k.points > 0 ? '#9a4a00' : '#b3164f';
    // The first group is one flower long: name and number on one line
    const oneLine = i === 0;
    return (
      <g key={k.key}>
        {flowers}
        {i < 7 && [62, -118].map((t) => <use key={t} href={`#${id}-leaf`} transform={`translate(${f1(lx)} ${f1(ly)}) rotate(${f1(deg + t)})`} />)}
        <text x={f1(nx)} y={f1(ny + (low ? 7 : i === 1 ? -2 : 0))} textAnchor={anchor} fontSize={12} fontWeight={700} fill="#4a0f2c">
          {kootShort(k.key, language)}
          <tspan {...(oneLine ? { dx: 4 } : { x: f1(nx), dy: 13 })} fill={tone}>
            {value}
          </tspan>
        </text>
      </g>
    );
  });
  return (
    <svg data-testid="milan-hero-mandap" viewBox="0 0 390 196" className="mx-auto block h-auto w-full max-w-[36rem]" style={{ overflow: 'visible' }} role="img" aria-label={label}>
      <defs>
        <FlowerDefs id={id} />
      </defs>
      <path d={`M${A}C${B} ${C} ${D}`} fill="none" stroke="#2f8a4c" strokeWidth={2} />
      {groups}
      {[80, 310].map((x) => (
        <g key={x} transform={`translate(${x} 10)`}>
          <use href={`#${id}-leaf`} transform="translate(-6 3) rotate(150) scale(1.1)" />
          <use href={`#${id}-leaf`} transform="translate(6 3) rotate(30) scale(1.1)" />
          <use href={`#${id}-rose`} transform="scale(1.1)" />
        </g>
      ))}
    </svg>
  );
};

const KootGarland: React.FC<{ light: KootLight }> = ({ light }) => {
  const id = `dj-kmala-${React.useId().replace(/[^a-zA-Z0-9]/g, '_')}`;
  const w = light.max * 23.5 + 30;
  return (
    <svg viewBox={`0 0 ${w} 26`} style={{ width: `${w / 16}rem` }} className="block h-auto max-w-full" aria-hidden="true">
      <defs>
        <FlowerDefs id={id} />
      </defs>
      <path d={`M8 13H${w - 8}`} stroke="#2f8a4c" strokeWidth={1.6} />
      {[[12, 200], [12, 160], [w - 13, -22], [w - 13, 22]].map(([x, r], i) => (
        <use key={i} href={`#${id}-leaf`} transform={`translate(${x} 13) rotate(${r})`} />
      ))}
      {gunUnits(light.points ?? 0, light.max).map((unit, j) => (
        <Flower key={j} id={id} unit={unit} x={27 + j * 23.5} y={13} size={1.05} turn={j * 23} />
      ))}
    </svg>
  );
};

const MandapArt: React.FC<LookArtProps> = (p) => (p.part === 'hero' ? <Garland {...p} /> : <KootGarland light={p.light} />);
export default MandapArt;
