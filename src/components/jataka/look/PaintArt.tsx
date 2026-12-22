// Painted pieces of the "Chitrit Patrika" look, like a hand-painted horoscope scroll: the chart in the style of
// the birth state, sun and moon, the auspicious pot, vines and flower rows, painted columns and the dasha tree.
// All drawn by the app. Whatever stands for a number is given by whoever draws it; the rest is ornament.
import React from 'react';
import type { BirthChartData, PlanetName } from '../../../types/jataka';
import { GRAHA_COLOUR, dashaRibbon } from '../../../core/jataka/kundaliLook';
import { GrahaGlobe, moonShadow } from './GrahaArt';
import { GRAHA_NAME, GRAHA_SHORT, SIGN_NAME, dayText, say, yearOf, type Lang } from './lookWords';
import { CHART_BOX, paintedCells, type PaintedStyle } from './patrikaChart';

export const PAINT = {
  red: '#9c1c14',
  gold: '#d9982b',
  green: '#1f6b52',
  ink: '#4a1a0c',
  paper: '#fffaf0',
  cream: '#fbe3a9',
  lagna: '#f4bd4f',
} as const;

/** A globe kept inside its own room: the ring of Shani and the tail of Ketu do not cross into the next cell. */
export const PaintedGlobe: React.FC<{ planet: PlanetName; x: number; y: number; r: number; phase?: number }> = ({ planet, x, y, r, phase }) => {
  if (planet === 'Ketu') return <GrahaGlobe planet={planet} x={x - r * 0.4} y={y + r * 0.3} r={r * 0.62} />;
  return <GrahaGlobe planet={planet} x={x} y={y} r={planet === 'Shani' ? r * 0.72 : planet === 'Rahu' ? r * 0.88 : planet === 'Surya' ? r * 0.87 : r} glow={false} phase={phase} />;
};

export const Flower: React.FC<{ x: number; y: number; r: number; petal?: string; heart?: string; petals?: number }> = ({ x, y, r, petal = PAINT.red, heart = '#f0b429', petals = 6 }) => (
  <g>
    {Array.from({ length: petals }, (_, i) => (
      <path key={i} transform={`translate(${x} ${y}) rotate(${(i * 360) / petals})`} d={`M0 0Q${r * 0.5} ${-r * 0.6} 0 ${-r}Q${-r * 0.5} ${-r * 0.6} 0 0`} fill={petal} />
    ))}
    <circle cx={x} cy={y} r={r * 0.26} fill={heart} />
  </g>
);

/** A wavy stem with leaves and buds. */
export const PaintedVine: React.FC<{ width?: number; className?: string; style?: React.CSSProperties }> = ({ width = 260, className, style }) => {
  const n = Math.max(2, Math.round(width / 86) * 2);
  const w = width / n;
  return (
    <svg viewBox={`0 0 ${width} 22`} className={className} style={style} aria-hidden="true">
      <path d={`M2 11${Array.from({ length: n }, (_, i) => `Q${(i + 0.5) * w} ${i % 2 ? 21 : 1} ${(i + 1) * w - (i === n - 1 ? 2 : 0)} 11`).join('')}`} fill="none" stroke={PAINT.green} strokeWidth={1.6} />
      {Array.from({ length: n }, (_, i) => {
        const up = i % 2 === 0;
        const x = (i + 0.5) * w;
        const s = up ? 1 : -1;
        return (
          <g key={i}>
            <path d={`M${x - 15} ${11 - 3 * s}q5 ${7 * s} 12 ${3 * s}q-6 ${-6 * s} -12 ${-3 * s}M${x + 15} ${11 - 3 * s}q-5 ${7 * s} -12 ${3 * s}q6 ${-6 * s} 12 ${-3 * s}`} fill={PAINT.green} />
            <Flower x={x} y={up ? 6 : 16} r={5} />
          </g>
        );
      })}
    </svg>
  );
};

/** The Sun of old scrolls: a face of light with pointed and wavy rays. */
export const PaintedSun: React.FC<{ x: number; y: number; r: number }> = ({ x, y, r }) => (
  <g>
    {Array.from({ length: 16 }, (_, i) => (
      <path
        key={i}
        transform={`translate(${x} ${y}) rotate(${i * 22.5})`}
        d={i % 2 ? `M${-r * 0.1} ${-r * 0.6}Q${r * 0.16} ${-r * 0.75} 0 ${-r * 0.98}Q${r * 0.24} ${-r * 0.78} ${r * 0.12} ${-r * 0.6}z` : `M${-r * 0.15} ${-r * 0.6}L0 ${-r}L${r * 0.15} ${-r * 0.6}z`}
        fill={i % 2 ? '#e0611a' : PAINT.red}
      />
    ))}
    <circle cx={x} cy={y} r={r * 0.62} fill="#f6b73c" stroke={PAINT.red} strokeWidth={r * 0.05} />
    <circle cx={x} cy={y} r={r * 0.5} fill="#ffd774" />
    <g stroke={PAINT.ink} strokeWidth={r * 0.045} strokeLinecap="round" fill="none">
      <path d={`M${x - r * 0.3} ${y - r * 0.12}q${r * 0.1} ${-r * 0.09} ${r * 0.2} 0M${x + r * 0.1} ${y - r * 0.12}q${r * 0.1} ${-r * 0.09} ${r * 0.2} 0`} />
      <path d={`M${x} ${y - r * 0.1}v${r * 0.17}q${-r * 0.05} ${r * 0.05} ${-r * 0.07} 0M${x - r * 0.15} ${y + r * 0.2}q${r * 0.15} ${r * 0.12} ${r * 0.3} 0`} />
      <path d={`M${x} ${y - r * 0.42}v${r * 0.14}`} stroke={PAINT.red} strokeWidth={r * 0.08} />
    </g>
  </g>
);

/** The Moon as it was lit at the birth, in a ring of flowers. */
export const PaintedMoon: React.FC<{ x: number; y: number; r: number; phase: number }> = ({ x, y, r, phase }) => (
  <g>
    {Array.from({ length: 14 }, (_, i) => {
      const a = (i * 2 * Math.PI) / 14;
      return <circle key={i} cx={(x + r * 0.87 * Math.cos(a)).toFixed(2)} cy={(y + r * 0.87 * Math.sin(a)).toFixed(2)} r={r * 0.11} fill={i % 2 ? PAINT.green : PAINT.gold} />;
    })}
    <circle cx={x} cy={y} r={r * 0.66} fill="#fffbe9" stroke={PAINT.green} strokeWidth={r * 0.06} />
    <path d={moonShadow(x, y, r * 0.63, phase)} fill="#23406b" />
  </g>
);

/** The full pot with mango leaves and a coconut. `x`, `y` = middle of its foot. */
export const PaintedKalash: React.FC<{ x: number; y: number; h: number }> = ({ x, y, h }) => (
  <g transform={`translate(${x} ${y}) scale(${h / 100})`}>
    <path d="M-20 0H20L15 -7H-15z" fill={PAINT.green} stroke={PAINT.ink} strokeWidth={1.4} />
    <path d="M-15 -7C-40 -16 -38 -48 -14 -52H14C38 -48 40 -16 15 -7z" fill={PAINT.red} stroke={PAINT.ink} strokeWidth={1.6} />
    <path d="M-30.6 -36Q0 -27 30.6 -36L32 -30Q0 -21 -32 -30z" fill={PAINT.gold} />
    <path d="M-28 -17Q0 -9 28 -17" fill="none" stroke={PAINT.gold} strokeWidth={2.4} />
    <Flower x={0} y={-21} r={6.4} petal="#ffe2a0" petals={8} />
    <path d="M-18 -52H18V-58H-18z" fill={PAINT.gold} stroke={PAINT.ink} strokeWidth={1.2} />
    {[-62, -34, 34, 62].map((a) => (
      <path key={a} transform={`translate(0 -57) rotate(${a})`} d="M0 0C-9 -10 -8 -24 0 -34C8 -24 9 -10 0 0" fill={Math.abs(a) > 50 ? '#2b7d49' : '#3b9a59'} stroke="#17512f" strokeWidth={1} />
    ))}
    <path d="M-12 -58C-16 -76 -7 -88 0 -90C7 -88 16 -76 12 -58z" fill="#a9632a" stroke={PAINT.ink} strokeWidth={1.4} />
    <path d="M-3 -88L0 -100L3 -88M-6 -86L-7 -96L-2 -89M6 -86L7 -96L2 -89" fill="#c98540" stroke={PAINT.ink} strokeWidth={0.8} />
    <path d="M-7 -80Q-9 -70 -7 -62M0 -84V-62M7 -80Q9 -70 7 -62" stroke="#7a431a" strokeWidth={1.2} fill="none" />
  </g>
);

/** A block of colour with a row of diamonds, as on the borders of old scrolls. */
export const PaintedColumn: React.FC<{ x: number; top: number; foot: number; w: number; colour: string }> = ({ x, top, foot, w, colour }) => {
  const step = w * 0.72;
  const n = Math.max(0, Math.floor((foot - top - 6) / step));
  const d = w * 0.24;
  return (
    <g>
      <rect x={x - w / 2} y={top} width={w} height={Math.max(0, foot - top)} fill={colour} stroke={PAINT.red} strokeWidth={w > 12 ? 1.5 : 0.8} />
      {Array.from({ length: n }, (_, i) => (
        <path key={i} d={`M${x} ${(foot - 5 - i * step).toFixed(1)}l${d} ${-d}l${-d} ${-d}l${-d} ${d}z`} fill="#fff6dc" opacity={0.72} />
      ))}
    </g>
  );
};

/** The lotus with the name of the Lagna in the middle of a South or East Indian chart. */
export const ChartHeart: React.FC<{ style: PaintedStyle; line?: string; gold?: string }> = ({ style, line = PAINT.red, gold = PAINT.gold }) => {
  if (style === 'north') return null;
  const mid = CHART_BOX / 2;
  const south = style === 'south';
  const y = mid - (south ? 14 : 10);
  return (
    <g>
      {south && <rect x={82} y={82} width={136} height={136} fill="none" stroke={gold} strokeWidth={1.4} />}
      {Array.from({ length: 12 }, (_, i) => (
        <path key={i} transform={`translate(${mid} ${y}) rotate(${i * 30}) scale(${south ? 1 : 0.72})`} d="M0 0Q9 -18 0 -38Q-9 -18 0 0" fill={i % 2 ? gold : line} stroke={PAINT.paper} strokeWidth={0.8} />
      ))}
      <circle cx={mid} cy={y} r={south ? 9 : 6.5} fill="#f6b73c" stroke={line} strokeWidth={1.2} />
    </g>
  );
};

/** The birth chart as it was painted by hand. A tap on a house picks it. */
export const PaintedChart: React.FC<{
  chart: BirthChartData;
  style: PaintedStyle;
  l: Lang;
  num: (n: number) => string;
  phase?: number;
  /** House that is lit, 1–12. */
  picked?: number;
  onPick?: (house: number) => void;
}> = ({ chart, style, l, num, phase, picked, onPick }) => {
  const cells = React.useMemo(
    () =>
      paintedCells({
        style,
        lagna: chart.ascendantSignIndex,
        signOf: (p) => chart.planets[p].signIndex,
        names: GRAHA_NAME[l],
        short: GRAHA_SHORT[l],
        signNames: SIGN_NAME[l],
        num,
        font: l === 'en' ? 12 : 13,
      }),
    [chart, style, l, num]
  );
  const S = CHART_BOX;
  const mid = S / 2;
  const lagna = SIGN_NAME[l][chart.ascendantSignIndex];
  return (
    <svg viewBox="-13 -13 326 326" className="mx-auto block h-auto w-full" role="group" aria-label={say(l, 'ଜନ୍ମ କୁଣ୍ଡଳୀ ଚକ୍ର', 'जन्म कुण्डली चक्र', 'Birth chart')} data-testid="kundali-painted-chart" data-chart-style={style}>
      <rect x={-11} y={-11} width={S + 22} height={S + 22} fill={PAINT.paper} stroke={PAINT.red} strokeWidth={3.4} />
      <rect x={-5.5} y={-5.5} width={S + 11} height={S + 11} fill="none" stroke={PAINT.gold} strokeWidth={1.8} />
      {cells.map((c) => {
        const strong = style === 'north' ? c.house % 3 === 1 : c.sign % 2 === 0;
        return <polygon key={c.house} points={c.points.map((p) => p.join(',')).join(' ')} fill={c.house === 1 ? PAINT.lagna : strong ? PAINT.cream : PAINT.paper} stroke={PAINT.red} strokeWidth={1.7} />;
      })}
      {/* The picked house: a green line inside its cell */}
      {cells.filter((c) => c.house === picked).map((c) => {
        const cx = c.points.reduce((s, p) => s + p[0], 0) / c.points.length;
        const cy = c.points.reduce((s, p) => s + p[1], 0) / c.points.length;
        return <polygon key="on" points={c.points.map(([x, y]) => `${(cx + (x - cx) * 0.985).toFixed(1)},${(cy + (y - cy) * 0.985).toFixed(1)}`).join(' ')} fill="none" stroke={PAINT.green} strokeWidth={2.2} />;
      })}
      <ChartHeart style={style} />
      {style !== 'north' && (
        <text x={mid} y={style === 'south' ? mid + 48 : mid + 36} textAnchor="middle" fontSize={style === 'south' ? 14 : 12} fontWeight={700} fill={PAINT.red}>
          {say(l, `${lagna} ଲଗ୍ନ`, `${lagna} लग्न`, style === 'south' ? `${lagna} Lagna` : lagna)}
        </text>
      )}
      {cells.map((c) => (
        <g key={c.house} data-testid={`painted-house-${c.house}`}>
          {c.grahas.map((g) => (
            <g key={g.planet} data-painted-graha={g.planet}>
              {g.r > 0 && <PaintedGlobe planet={g.planet} x={g.x} y={g.y} r={g.r} phase={g.planet === 'Chandra' ? phase : undefined} />}
              <text x={g.textX.toFixed(1)} y={g.textY.toFixed(1)} fontSize={g.fontSize} fontWeight={700} fill={PAINT.ink} textAnchor="middle" dominantBaseline="central">{g.text}</text>
            </g>
          ))}
          <text x={c.label.x.toFixed(1)} y={c.label.y.toFixed(1)} fontSize={c.label.fontSize} fontWeight={700} fill={PAINT.green} textAnchor="middle" dominantBaseline="central">{c.label.text}</text>
        </g>
      ))}
      {onPick &&
        cells.map((c) => (
          <polygon
            key={c.house}
            points={c.points.map((p) => p.join(',')).join(' ')}
            fill="#fff"
            fillOpacity={0}
            className="cursor-pointer outline-none focus-visible:stroke-[#1f6b52] focus-visible:[stroke-width:3]"
            role="button"
            tabIndex={0}
            aria-pressed={picked === c.house}
            aria-label={say(l, `ଭାବ ${num(c.house)}, ${SIGN_NAME.or[c.sign]}`, `भाव ${num(c.house)}, ${SIGN_NAME.hi[c.sign]}`, `House ${c.house}, ${SIGN_NAME.en[c.sign]}`)}
            data-testid={`kundali-house-${c.house}`}
            onClick={() => onPick(c.house)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onPick(c.house);
              }
            }}
          />
        ))}
    </svg>
  );
};

/** Height of the dasha tree (viewBox 390 wide). */
export const DASHA_TREE_H = 520;

/** The nine Mahadashas as branches of one tree, from the birth at the top; a longer period has a higher board. */
export const DashaTree: React.FC<{ chart: BirthChartData; l: Lang; num: (n: number | string) => string; now: number }> = ({ chart, l, num, now }) => {
  const list = chart.dashas.filter((d) => d.startMs !== undefined && d.endMs !== undefined).slice(0, 9);
  if (list.length === 0) return null;
  const birth = new Date(chart.dateTime).getTime();
  const spans = list.map((d, i) => (d.endMs as number) - (i === 0 ? Math.max(birth, d.startMs as number) : (d.startMs as number)));
  const total = spans.reduce((a, b) => a + b, 0);
  const least = 40;
  const room = DASHA_TREE_H - 34 - list.length * least;
  const run = dashaRibbon(chart, now);
  let y = 14;
  const rows = list.map((d, i) => {
    const h = least + (spans[i] / total) * room;
    const row = { d, y, h, on: (d.startMs as number) <= now && now < (d.endMs as number) };
    y += h;
    return row;
  });
  return (
    <>
      <path d={`M60 ${DASHA_TREE_H - 6}C52 380 68 260 58 8`} fill="none" stroke="#6b3a17" strokeWidth={9} strokeLinecap="round" />
      <path d={`M59 ${DASHA_TREE_H - 8}C51 380 67 260 57 10`} fill="none" stroke="#a9682f" strokeWidth={2.4} strokeLinecap="round" />
      <path d={`M60 ${DASHA_TREE_H - 8}q-16 0 -26 8M60 ${DASHA_TREE_H - 8}q14 1 26 8`} fill="none" stroke="#6b3a17" strokeWidth={5} strokeLinecap="round" />
      {rows.map(({ d, y: top, h, on }, i) => {
        const mid = top + h / 2 - 2;
        const name = GRAHA_NAME[l][d.planet];
        const from = i === 0 ? Math.max(birth, d.startMs as number) : (d.startMs as number);
        return (
          <g key={d.planet} data-testid={on ? 'dasha-tree-now' : undefined}>
            <path d={`M60 ${mid + 8}Q86 ${mid + 6} 108 ${mid}`} fill="none" stroke="#6b3a17" strokeWidth={3.4} strokeLinecap="round" />
            {[[44, 12, -150], [93, -7, -50], [88, 13, 30]].map(([x, dy, a]) => (
              <path key={x} transform={`translate(${x} ${mid + dy}) rotate(${a})`} d="M0 0Q8 -7 17 0Q8 7 0 0" fill={i % 2 ? '#2b7d49' : '#3b9a59'} stroke="#17512f" strokeWidth={0.7} />
            ))}
            <rect x={108} y={top + 2} width={270} height={h - 7} fill={on ? PAINT.cream : PAINT.paper} stroke={PAINT.red} strokeWidth={on ? 3 : 1.4} />
            {on && <rect x={113} y={top + 7} width={260} height={h - 17} fill="none" stroke={PAINT.gold} strokeWidth={1.2} />}
            <circle cx={60} cy={mid} r={on ? 23 : 17.5} fill={PAINT.paper} stroke={on ? PAINT.red : GRAHA_COLOUR[d.planet]} strokeWidth={on ? 3 : 2.4} />
            <PaintedGlobe planet={d.planet} x={60} y={mid} r={on ? 18 : 13.5} />
            <text x={122} y={on ? mid - 3 : mid} dominantBaseline={on ? undefined : 'central'} fontSize={on ? 17 : 15} fontWeight={700} fill={on ? PAINT.red : PAINT.ink}>
              {say(l, `${name} ମହାଦଶା`, `${name} महादशा`, on ? `${name} Mahadasha` : name)}
            </text>
            {on && run.antar && (
              <text x={122} y={mid + 16} fontSize={12.5} fontWeight={700} fill={PAINT.ink}>
                {say(l, `ଏବେ ${GRAHA_NAME.or[run.antar]} ଅନ୍ତର`, `अभी ${GRAHA_NAME.hi[run.antar]} अंतर`, `Now ${GRAHA_NAME.en[run.antar]} Antar`)}
                {run.antarEndMs !== undefined ? say(l, `, ${dayText(run.antarEndMs, l, num)} ପର୍ଯ୍ୟନ୍ତ`, `, ${dayText(run.antarEndMs, l, num)} तक`, `, until ${dayText(run.antarEndMs, l, num)}`) : ''}
              </text>
            )}
            <text x={368} y={on ? mid - 3 : mid} dominantBaseline={on ? undefined : 'central'} textAnchor="end" fontSize={13} fontWeight={600} fill={PAINT.ink}>
              {num(yearOf(from))}–{num(yearOf(d.endMs as number))}
            </text>
          </g>
        );
      })}
    </>
  );
};
