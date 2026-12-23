// The glass yogi and what is drawn on it, in the units of the figure (540 x 645). The user looks into a mirror:
// the left of the screen is the user's own left side.
import React from 'react';

export const FIG_W = 540;
export const FIG_H = 645;
const C = FIG_W / 2;
const YOGI = '/textures/dhyan/yogi.webp';
export const LEFT = '#9fe3ff';
export const RIGHT = '#ffc65a';

/** The seven centres of the yoga tradition: colour and height on the figure. */
export const CENTRES: readonly (readonly [string, number])[] = [
  ['#ff5a5a', 0.745],
  ['#ff9a3c', 0.665],
  ['#ffd84a', 0.565],
  ['#5fe08a', 0.42],
  ['#4ac3ff', 0.285],
  ['#8a7bff', 0.172],
  ['#d99bff', 0.06],
].map(([c, y]) => [c as string, Math.round((y as number) * FIG_H)] as const);

const NOSE = 0.214 * FIG_H;
export const MOUTH = 0.237 * FIG_H;

/** Ida (left, -1) and Pingala (right, 1): they cross at every centre and end at the nostril. */
export const channelPath = (side: -1 | 1): string => {
  const y = CENTRES.map((k) => k[1]);
  let d = `M${C} ${y[0]}`;
  for (let i = 0; i < 4; i++) d += `Q${C + (i % 2 ? -1 : 1) * side * FIG_W * 0.075} ${(y[i] + y[i + 1]) / 2} ${C} ${y[i + 1]}`;
  return `${d}C${C + side * 16.2} ${0.27 * FIG_H} ${C + side * 16.2} ${0.24 * FIG_H} ${C + side * 6.5} ${0.216 * FIG_H}`;
};
/** The air from outside to one nostril. */
export const airPath = (side: -1 | 1): string =>
  `M${C + side * FIG_W * 0.47} ${0.12 * FIG_H}C${C + side * FIG_W * 0.36} ${0.02 * FIG_H} ${C + side * FIG_W * 0.27} ${0.3 * FIG_H} ${C + side * 6.5} ${NOSE}`;

const line = { fill: 'none', strokeLinecap: 'round' as const };

export const Channels: React.FC<{ active?: -1 | 0 | 1 }> = ({ active = 0 }) => (
  <g {...line}>
    <path d={`M${C} ${CENTRES[0][1]}V${CENTRES[6][1]}`} stroke="#fff" opacity=".35" strokeWidth="2.2" />
    {([-1, 1] as const).map((s) => {
      const col = s < 0 ? LEFT : RIGHT;
      return active === s ? (
        <g key={s} stroke={col}>
          <path d={channelPath(s)} strokeWidth="14" opacity=".25" />
          <path d={channelPath(s)} strokeWidth="5.4" />
        </g>
      ) : (
        <path key={s} d={channelPath(s)} stroke={col} strokeWidth="2.8" opacity=".5" />
      );
    })}
  </g>
);

export const Centres: React.FC = () => (
  <g>
    {CENTRES.map(([col, y]) => (
      <g key={y} fill={col}>
        <circle cx={C} cy={y} r="18" opacity=".28" />
        <circle cx={C} cy={y} r="7" stroke="#fff" strokeWidth="1.6" />
      </g>
    ))}
  </g>
);

export const Air: React.FC<{ side: -1 | 1 }> = ({ side }) => (
  <g {...line} stroke={side < 0 ? LEFT : RIGHT}>
    <path d={airPath(side)} strokeWidth="46" opacity=".1" />
    <path d={airPath(side)} strokeWidth="22" opacity=".2" />
    <path d={airPath(side)} strokeWidth="9" strokeDasharray="1 22" />
  </g>
);

/** Humming round the ears. */
export const Hum: React.FC = () => (
  <g {...line} stroke="#ffd27a" strokeWidth="7">
    {[1, 2, 3].map((k) =>
      [-1, 1].map((s) => (
        <path key={`${k}${s}`} opacity={1.1 - 0.25 * k} d={`M${C + s * FIG_W * (0.1 + 0.045 * k)} ${FIG_H * (0.18 - 0.03 * k)}q${s * FIG_W * 0.035 * k} ${FIG_H * 0.03 * k} 0 ${FIG_H * 0.06 * k}`} />
      )),
    )}
  </g>
);
export const Throat: React.FC = () => (
  <g {...line} stroke="#7fe0ff" strokeWidth="6">
    {[1, 2, 3].map((k) => (
      <path key={k} opacity={1.1 - 0.25 * k} d={`M${C - FIG_W * 0.045 * k} ${FIG_H * (0.272 + 0.012 * k)}q${FIG_W * 0.045 * k} ${FIG_H * 0.02 * k} ${FIG_W * 0.09 * k} 0`} />
    ))}
  </g>
);
/** Air at the mouth; `out` = the warm breath leaving it. */
export const MouthAir: React.FC<{ out?: boolean }> = ({ out }) => (
  <g {...line} stroke={out ? '#ffc65a' : '#9ff1ff'} strokeWidth="8" strokeDasharray="1 17">
    {[-1, 0, 1].map((k) => (
      <path key={k} d={`M${C + k * FIG_W * 0.075} ${FIG_H * 0.37}Q${C + k * FIG_W * 0.04} ${FIG_H * 0.3} ${C} ${MOUTH}`} />
    ))}
  </g>
);
/** Air drawn in between the teeth, from both sides. */
const TeethAir: React.FC = () => (
  <g {...line} stroke="#9ff1ff" strokeWidth="7" strokeDasharray="1 15">
    {[-1, 1].map((s) => (
      <path key={s} d={`M${C + s * 92} ${MOUTH + 16}Q${C + s * 46} ${MOUTH + 22} ${C + s * 9} ${MOUTH}`} />
    ))}
    <path d={`M${C - 15} ${MOUTH}h30`} stroke="#fff" strokeWidth="6" strokeDasharray="4 5" strokeLinecap="butt" />
  </g>
);
export const Rings: React.FC<{ y: number; col: string; step?: number }> = ({ y, col, step = 27 }) => (
  <g {...line} stroke={col} strokeWidth="7">
    {[1, 2, 3].map((k) => (
      <circle key={k} cx={C} cy={y} r={step * k} opacity={1.1 - 0.28 * k} />
    ))}
  </g>
);
const Parts: React.FC = () => (
  <g fill="none" strokeWidth="6">
    {([['#ffb35a', 0.6], ['#7fe0a8', 0.48], ['#7fe0ff', 0.37]] as const).map(([c, y]) => (
      <ellipse key={y} cx={C} cy={y * FIG_H} rx="62" ry="30" stroke={c} fill={c} fillOpacity=".22" />
    ))}
  </g>
);

type Crop = { w: number; y: number; marks: React.ReactNode };
const CROPS: Record<string, Crop> = {
  'nadi-shodhana': { w: 200, y: 0.19, marks: <><Air side={-1} /><Air side={1} /></> },
  bhramari: { w: 250, y: 0.2, marks: <Hum /> },
  ujjayi: { w: 200, y: 0.25, marks: <Throat /> },
  p478: { w: 200, y: 0.24, marks: <MouthAir out /> },
  kapalabhati: { w: 290, y: 0.56, marks: <Rings y={0.6 * FIG_H} col="#ffb35a" /> },
  sheetali: { w: 200, y: 0.24, marks: <MouthAir /> },
  'sama-vritti': { w: 330, y: 0.33, marks: <path d={`M${C - 92} ${0.33 * FIG_H - 92}h184v184h-184z`} fill="none" stroke="#a9b4ff" strokeWidth="9" strokeLinejoin="round" strokeDasharray="172 12" /> },
  bhastrika: { w: 300, y: 0.42, marks: <><Rings y={0.4 * FIG_H} col="#ff9a5a" step={34} /></> },
  sheetkari: { w: 170, y: 0.22, marks: <TeethAir /> },
  dirgha: { w: 340, y: 0.47, marks: <Parts /> },
  own: { w: 300, y: 0.3, marks: <Centres /> },
  hold: { w: 270, y: 0.24, marks: <><Channels /><Centres /></> },
  left: { w: 270, y: 0.24, marks: <><Channels active={-1} /><Centres /><Air side={-1} /></> },
  right: { w: 270, y: 0.24, marks: <><Channels active={1} /><Centres /><Air side={1} /></> },
};

/** A part of the figure with the mark of one practice: a different picture for each of them. */
export const PracticePicture: React.FC<{ id: string; className?: string }> = ({ id, className = '' }) => {
  const k = CROPS[id] ?? CROPS.own;
  return (
    <span aria-hidden="true" data-practice-picture={id} className={`dj-dhyan-pic block shrink-0 overflow-hidden ${className}`}>
      <svg viewBox={`${C - k.w / 2} ${k.y * FIG_H - k.w / 2} ${k.w} ${k.w}`} className="block h-full w-full">
        <image href={YOGI} width={FIG_W} height={FIG_H} />
        {k.marks}
      </svg>
    </span>
  );
};

/** The whole figure; children are drawn on it in its own units. */
export const Figure = React.forwardRef<SVGSVGElement, { className?: string; children?: React.ReactNode; box?: string }>(({ className, children, box = `0 0 ${FIG_W} ${FIG_H}` }, ref) => (
  <svg ref={ref} viewBox={box} aria-hidden="true" className={className} style={{ overflow: 'visible' }}>
    <image href={YOGI} width={FIG_W} height={FIG_H} />
    {children}
  </svg>
));
Figure.displayName = 'Figure';
