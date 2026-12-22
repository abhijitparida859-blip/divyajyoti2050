// "Deep Setu": a bridge of eight stones over a river at dusk, a lamp on each. A lamp burns as high as the
// share of its koot; a koot with no gun has no flame. The shrines on the banks are those of the two birth
// states; sky, water and hills are only there for beauty.
import React from 'react';
import { kootShort, type KootLight } from '../../../core/milan/milanLook';
import { seededRandom } from '../../../core/ui/starfield';
import { shrineOf } from '../../home/sky/shrinePicture';
import type { HeroArtProps, LookArtProps } from './artTypes';

const WATER = 104;
const deck = (x: number) => 78 - 26 * (1 - ((x - 195) / 195) ** 2);
const f1 = (n: number) => n.toFixed(1);

const Defs: React.FC<{ id: string }> = ({ id }) => (
  <>
    <radialGradient id={`${id}-glow`}>
      <stop stopColor="#ffe9a8" stopOpacity=".95" />
      <stop offset=".35" stopColor="#ffb648" stopOpacity=".5" />
      <stop offset="1" stopColor="#ff9a3c" stopOpacity="0" />
    </radialGradient>
    <linearGradient id={`${id}-flame`} x2="0" y2="1">
      <stop stopColor="#fff" />
      <stop offset=".45" stopColor="#ffe27a" />
      <stop offset="1" stopColor="#ff8a1e" />
    </linearGradient>
    <linearGradient id={`${id}-brass`} x2="0" y2="1">
      <stop stopColor="#ffe7a6" />
      <stop offset=".5" stopColor="#d99632" />
      <stop offset="1" stopColor="#7c4410" />
    </linearGradient>
  </>
);

/** A lamp whose wick stands at 0,0; `share` 0–1 is the height of its flame. */
const Lamp: React.FC<{ id: string; share: number; size?: number; smoke?: boolean }> = ({ id, share, size = 1, smoke }) => {
  const h = 9 + 11 * share;
  return (
    <g transform={`scale(${size})`}>
      {share > 0 && <circle cy={-9} r={18 + 20 * share} fill={`url(#${id}-glow)`} opacity={0.55 + 0.45 * share} />}
      <path d="M-10 0Q0 3 10 0Q7 10 0 10T-10 0z" fill={`url(#${id}-brass)`} opacity={share > 0 ? 1 : 0.6} />
      {share > 0 ? (
        <path className="dj-diya-flame" d={`M0 ${-h}Q5.5 -2 0 1Q-5.5 -2 0 ${-h}z`} fill={`url(#${id}-flame)`} />
      ) : (
        <>
          <path d="M0 1v-5" stroke="#1d123c" strokeWidth={1.6} />
          {smoke && <path d="M0 -6q4 -5 0 -9t1 -9" fill="none" stroke="#e9dcff" strokeOpacity={0.5} strokeWidth={1.2} />}
        </>
      )}
    </g>
  );
};

const Bank: React.FC<{ state?: string; side: 'left' | 'right' }> = ({ state, side }) => {
  const shrine = React.useMemo(() => shrineOf(state), [state]);
  if (!shrine) return null;
  // The pictures of temples are tall and narrow, the app's own drawings are wide
  const w = shrine.ratio > 1.2 ? 132 : 84;
  return <image data-testid={`milan-setu-shrine-${side}`} href={shrine.href} x={side === 'left' ? 9 - w / 2 : 381 - w / 2} y={WATER + 4 - 138} width={w} height={138} preserveAspectRatio="xMidYMax meet" />;
};

const Bridge: React.FC<HeroArtProps> = ({ language, num, lights, label, groomState, brideState }) => {
  const id = `dj-setu-${React.useId().replace(/[^a-zA-Z0-9]/g, '_')}`;
  const stars = React.useMemo(() => {
    const rnd = seededRandom(31);
    return Array.from({ length: 110 }, () => ({ x: rnd() * 1000 - 305, y: rnd() * 330 - 340, r: 0.4 + rnd(), a: 0.3 + rnd() * 0.6 }));
  }, []);
  const ripples = React.useMemo(() => {
    const rnd = seededRandom(8);
    return Array.from({ length: 24 }, () => ({ x: rnd() * 370, y: WATER + 8 + rnd() * 84, w: 10 + rnd() * 38, a: 0.1 + rnd() * 0.2 }));
  }, []);
  const at = (i: number) => 32 + i * 46.57;
  const half = 23.28;
  const scene = (
    <>
      <Bank state={groomState} side="left" />
      <Bank state={brideState} side="right" />
      {lights.map((k, i) => {
        const x = at(i);
        const lit = (k.points ?? 0) > 0;
        const [a, b] = [x - half, x + half];
        return (
          <path
            key={k.key}
            d={`M${f1(a)} ${f1(deck(a) + 3)}L${f1(b)} ${f1(deck(b) + 3)}V${f1(deck(b) + 47)}Q${f1(x)} ${f1(deck(x) + 32)} ${f1(a)} ${f1(deck(a) + 47)}z`}
            fill={`url(#${id}-${lit ? 'lit' : 'stone'})`}
            stroke="#2a1c4d"
          />
        );
      })}
    </>
  );
  return (
    <svg data-testid="milan-hero-setu" viewBox="0 0 390 184" className="mx-auto block h-auto w-full max-w-[36rem]" style={{ overflow: 'visible' }} role="img" aria-label={label}>
      <defs>
        <Defs id={id} />
        <linearGradient id={`${id}-sky`} gradientUnits="userSpaceOnUse" x1="0" y1="-300" x2="0" y2={WATER}>
          <stop stopColor="#0c0d38" />
          <stop offset=".42" stopColor="#2d2a73" />
          <stop offset=".72" stopColor="#7c4585" />
          <stop offset=".9" stopColor="#d97a72" />
          <stop offset="1" stopColor="#ffbd7c" />
        </linearGradient>
        <linearGradient id={`${id}-water`} gradientUnits="userSpaceOnUse" x1="0" y1={WATER} x2="0" y2={WATER + 100}>
          <stop stopColor="#e78f78" />
          <stop offset=".25" stopColor="#8a4c86" />
          <stop offset="1" stopColor="#1e1c54" />
        </linearGradient>
        <linearGradient id={`${id}-veil`} gradientUnits="userSpaceOnUse" x1="0" y1={WATER} x2="0" y2={WATER + 88}>
          <stop stopColor="#8a4c86" stopOpacity=".5" />
          <stop offset=".8" stopColor="#1e1c54" />
        </linearGradient>
        <linearGradient id={`${id}-stone`} x2="0" y2="1">
          <stop stopColor="#8d6a8f" />
          <stop offset=".18" stopColor="#5d4278" />
          <stop offset="1" stopColor="#35275c" />
        </linearGradient>
        <linearGradient id={`${id}-lit`} x2="0" y2="1">
          <stop stopColor="#ffd9a0" />
          <stop offset=".16" stopColor="#a95a34" />
          <stop offset="1" stopColor="#5e2f50" />
        </linearGradient>
      </defs>
      <rect x={-1200} y={-900} width={2800} height={WATER + 901} fill={`url(#${id}-sky)`} />
      {stars.map((s, i) => (
        <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#fff" opacity={(s.a * Math.min(1, -s.y / 120)).toFixed(2)} />
      ))}
      <path d={`M-1200 ${WATER + 2}V74H-60Q60 52 120 76T240 74T390 66H1600V${WATER + 2}z`} fill="#5a356f" opacity={0.75} />
      <g fill="#ffd2b8" opacity={0.16}>
        <ellipse cx={120} cy={32} rx={90} ry={7} />
        <ellipse cx={290} cy={18} rx={80} ry={6} />
      </g>
      <rect x={-1200} y={WATER} width={2800} height={600} fill={`url(#${id}-water)`} />
      <g transform={`matrix(1 0 0 -1 0 ${2 * WATER + 6})`} aria-hidden="true">
        {scene}
      </g>
      <rect x={-1200} y={WATER} width={2800} height={600} fill={`url(#${id}-veil)`} />
      {ripples.map((r, i) => (
        <rect key={i} x={r.x} y={r.y} width={r.w} height={1} fill="#ffe2c4" opacity={r.a} />
      ))}
      {scene}
      {lights.map((k, i) => {
        const x = at(i);
        const y = deck(x);
        return (
          <g key={k.key}>
            <g transform={`translate(${f1(x)} ${f1(y - 4)})`}>
              <Lamp id={id} share={(k.points ?? 0) / k.max} smoke={k.points !== null} />
            </g>
            <g textAnchor="middle" fontSize={12} fontWeight={700}>
              <text x={x} y={y + 19} fill="#fff">
                {kootShort(k.key, language)}
              </text>
              <text x={x} y={y + 32} fill={k.points === null ? '#e6dcff' : k.points > 0 ? '#ffe7a6' : '#ffc0ca'}>
                {k.points === null ? num(k.max) : `${num(k.points)}/${num(k.max)}`}
              </text>
            </g>
          </g>
        );
      })}
    </svg>
  );
};

const KootLamp: React.FC<{ light: KootLight }> = ({ light }) => {
  const id = `dj-lamp-${React.useId().replace(/[^a-zA-Z0-9]/g, '_')}`;
  return (
    <svg viewBox="-38 -52 76 76" className="block h-auto w-full overflow-visible" aria-hidden="true">
      <defs>
        <Defs id={id} />
      </defs>
      <Lamp id={id} share={(light.points ?? 0) / light.max} size={1.5} smoke />
    </svg>
  );
};

const SetuArt: React.FC<LookArtProps> = (p) => (p.part === 'hero' ? <Bridge {...p} /> : <KootLamp light={p.light} />);
export default SetuArt;
