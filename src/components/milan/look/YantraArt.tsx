// "Kamal Yantra": a brass wheel with 36 petals in eight groups, one for each koot. A coloured petal is a gun
// that was given. The same wheel can show the grahas of both charts: the groom's outside, the bride's inside,
// each with a line to its true place. Every number comes from the match and the two charts.
import React from 'react';
import { gunUnits, kootShort, spreadAngles, type KootLight } from '../../../core/milan/milanLook';
import { GRAHA_COLOUR } from '../../../core/jataka/kundaliLook';
import type { PlanetName } from '../../../types/jataka';
import type { MatchSeverity, PartnerChartSummary } from '../../../types/milan';
import { GRAHA_SHORT, SIGN_NAME } from '../../jataka/look/lookWords';
import type { HeroArtProps, LookArtProps } from './artTypes';

const C = 178;
const rad = (deg: number) => (deg * Math.PI) / 180;
const at = (r: number, deg: number) => `${(C + r * Math.cos(rad(deg))).toFixed(2)} ${(C + r * Math.sin(rad(deg))).toFixed(2)}`;
const band = (r0: number, r1: number, a0: number, a1: number) =>
  `M${at(r1, a0)}A${r1} ${r1} 0 0 1 ${at(r1, a1)}L${at(r0, a1)}A${r0} ${r0} 0 0 0 ${at(r0, a0)}z`;
const PETAL = 'M0 -52C-9 -78 -11.5 -104 0 -129C11.5 -104 9 -78 0 -52z';

const TONES: Record<MatchSeverity, [string, string]> = {
  auspicious: ['#8df5cb', '#14a06f'],
  good: ['#ffe489', '#d69a1c'],
  mixed: ['#ffc78a', '#e0782a'],
  dosha: ['#ff9fb0', '#c62f50'],
};

const Defs: React.FC<{ id: string }> = ({ id }) => (
  <>
    <linearGradient id={`${id}-gold`} x2="1" y2="1">
      <stop stopColor="#fff3c4" />
      <stop offset=".35" stopColor="#c88f38" />
      <stop offset=".55" stopColor="#ffe9a8" />
      <stop offset="1" stopColor="#8a5a18" />
    </linearGradient>
    <radialGradient id={`${id}-hub`} cx=".38" cy=".3" r=".85">
      <stop stopColor="#fff3c4" />
      <stop offset=".5" stopColor="#dba84c" />
      <stop offset="1" stopColor="#86561a" />
    </radialGradient>
    <radialGradient id={`${id}-plate`} cx=".45" cy=".35" r=".75">
      <stop stopColor="#0f5b4a" />
      <stop offset="1" stopColor="#021713" />
    </radialGradient>
    <linearGradient id={`${id}-off`} x2="0" y2="1">
      <stop stopColor="#0f4a3d" />
      <stop offset="1" stopColor="#06271f" />
    </linearGradient>
    {(Object.keys(TONES) as MatchSeverity[]).map((t) => (
      <linearGradient key={t} id={`${id}-${t}`} x2="0" y2="1">
        <stop stopColor={TONES[t][0]} />
        <stop offset="1" stopColor={TONES[t][1]} />
      </linearGradient>
    ))}
    <clipPath id={`${id}-half`}>
      <rect x={-20} y={-140} width={20} height={140} />
    </clipPath>
  </>
);

const Rim: React.FC<{ id: string }> = ({ id }) => (
  <>
    <circle cx={C} cy={C + 5} r={168} fill="#000" opacity={0.28} />
    <circle cx={C} cy={C} r={167} fill={`url(#${id}-gold)`} />
    <circle cx={C} cy={C} r={162} fill="#052a23" />
    <path
      d={Array.from({ length: 72 }, (_, i) => `M${at(160, i * 5)}L${at(i % 6 ? 157.5 : 155.5, i * 5)}`).join('')}
      stroke="#f3d48a"
      strokeOpacity={0.55}
      strokeWidth={0.9}
    />
    <circle cx={C} cy={C} r={134.5} fill={`url(#${id}-gold)`} />
    <circle cx={C} cy={C} r={132} fill={`url(#${id}-plate)`} />
  </>
);

/** Words along the band, always the right way up. */
const RingText: React.FC<{ id: string; from: number; to: number; fill: string; children: React.ReactNode }> = ({ id, from, to, fill, children }) => {
  const low = Math.sin(rad((from + to) / 2)) > 0.05;
  const r = low ? 149.5 : 140.6;
  const [a, b] = low ? [to + 6, from - 6] : [from - 6, to + 6];
  return (
    <>
      <path id={id} d={`M${at(r, a)}A${r} ${r} 0 0 ${low ? 0 : 1} ${at(r, b)}`} fill="none" />
      <text fontSize={12} fontWeight={800} fill={fill}>
        <textPath href={`#${id}`} startOffset="50%" textAnchor="middle">
          {children}
        </textPath>
      </text>
    </>
  );
};

// The one petal of Varna stands in a wider place, so that its name fits
const GROUP_GAP = 2.2;
const FIRST_EXTRA = 8;
const UNIT = (360 - 8 * GROUP_GAP - FIRST_EXTRA) / 36;

const GunWheel: React.FC<HeroArtProps & { id: string }> = ({ id, language, num, lights, selected, onPick }) => {
  let a = -90;
  const groups = lights.map((k, i) => {
    const pad = i === 0 ? FIRST_EXTRA / 2 : 0;
    const from = a;
    const to = a + 2 * pad + k.max * UNIT;
    a = to + GROUP_GAP;
    return { k, i, from, to, pad };
  });
  const drawn = [...groups.filter((g) => g.i !== selected), ...groups.filter((g) => g.i === selected)];
  return (
    <>
      {drawn.map(({ k, i, from, to, pad }) => {
        const filled = k.points !== null;
        const tone = k.status ?? 'dosha';
        const on = i === selected && filled;
        return (
          <g key={k.key} data-koot={k.key} onClick={onPick ? () => onPick(i) : undefined} className={onPick ? 'cursor-pointer' : undefined}>
            <path d={band(50, 156, from, to)} fill={on ? TONES[tone][0] : '#000'} opacity={on ? 0.17 : 0} />
            <path d={band(136.5, 154.5, from, to)} fill={filled ? `url(#${id}-${tone})` : '#12594a'} stroke="#032019" />
            {on && <path d={band(50, 156.5, from, to)} fill="none" stroke={TONES[tone][0]} strokeWidth={2} />}
            {gunUnits(k.points ?? 0, k.max).map((unit, j) => (
              <g key={j} data-gun={unit} transform={`translate(${C} ${C}) rotate(${(from + pad + (j + 0.5) * UNIT + 90).toFixed(2)})`}>
                {unit < 1 && <path d={PETAL} fill={`url(#${id}-off)`} stroke="#d9b25f" strokeOpacity={filled ? 0.45 : 0.75} strokeWidth={0.9} />}
                {unit > 0 && <path d={PETAL} fill={`url(#${id}-${tone})`} stroke="#fff3c4" strokeWidth={0.8} clipPath={unit < 1 ? `url(#${id}-half)` : undefined} />}
                {unit === 1 && <path d="M0 -60C-3.5 -82 -4.5 -100 -.5 -120" stroke="#fff" strokeOpacity={0.6} strokeWidth={1.4} fill="none" />}
              </g>
            ))}
            <RingText id={`${id}-w${i}`} from={from} to={to} fill={filled ? '#04211d' : '#f3d48a'}>
              {kootShort(k.key, language)}
              {i > 2 && ` ${filled ? `${num(k.points!)}/${num(k.max)}` : num(k.max)}`}
            </RingText>
          </g>
        );
      })}
    </>
  );
};

/** Mesha at the top, the signs anticlockwise, as on the wheels of the Kundali page. */
const signAngle = (longitude: number) => -90 - longitude;

const PlanetRing: React.FC<{ chart: PartnerChartSummary; r: number; dots: number; line: string; language: 'or' | 'hi' | 'en'; who: string }> = ({ chart, r, dots, line, language, who }) => {
  const trueAt = chart.planets.map((p) => signAngle(p.longitude));
  const placed = spreadAngles(trueAt, (22.5 / r) * (180 / Math.PI));
  return (
    <g data-ring={who}>
      {chart.planets.map((p, i) => (
        <path key={`l${p.planet}`} d={`M${at(dots, trueAt[i])}L${at(r, placed[i])}`} stroke={line} strokeWidth={1.2} strokeOpacity={0.75} />
      ))}
      {chart.planets.map((p, i) => {
        const [x, y] = at(r, placed[i]).split(' ').map(Number);
        return (
          <g key={p.planet} data-graha={p.planet}>
            <circle cx={Number(at(dots, trueAt[i]).split(' ')[0])} cy={Number(at(dots, trueAt[i]).split(' ')[1])} r={2.4} fill={line} />
            <circle cx={x} cy={y} r={11} fill={GRAHA_COLOUR[p.planet as PlanetName] ?? '#7c8aa0'} stroke={line} strokeWidth={1.8} />
            <text x={x} y={y + 4} textAnchor="middle" fontSize={11.5} fontWeight={800} fill="#fff" stroke="#04211d" strokeWidth={2} style={{ paintOrder: 'stroke' }}>
              {GRAHA_SHORT[language][p.planet as PlanetName] ?? p.planet.slice(0, 2)}
            </text>
          </g>
        );
      })}
    </g>
  );
};

const PlanetWheel: React.FC<HeroArtProps & { id: string }> = ({ id, language, planets }) => {
  if (!planets) return null;
  return (
    <>
      {Array.from({ length: 12 }, (_, s) => {
        const to = signAngle(s * 30);
        const from = to - 30;
        return (
          <g key={s}>
            <path d={band(136.5, 154.5, from + 0.6, to - 0.6)} fill={s % 2 ? '#0f4d40' : '#12604f'} />
            <path d={`M${at(50, to)}L${at(132, to)}`} stroke="#d9b25f" strokeOpacity={0.28} />
            <RingText id={`${id}-s${s}`} from={from} to={to} fill="#f7dfa0">
              {SIGN_NAME[language][s].slice(0, language === 'en' ? 6 : undefined)}
            </RingText>
          </g>
        );
      })}
      <circle cx={C} cy={C} r={90} fill="none" stroke="#d9b25f" strokeOpacity={0.35} strokeDasharray="2 4" />
      <PlanetRing chart={planets.groom} r={109} dots={129} line="#9cd2ff" language={language} who="groom" />
      <PlanetRing chart={planets.bride} r={71} dots={52} line="#ffb3d1" language={language} who="bride" />
    </>
  );
};

const Wheel: React.FC<HeroArtProps> = (p) => {
  const id = `dj-yantra-${React.useId().replace(/[^a-zA-Z0-9]/g, '_')}`;
  return (
    <div className="relative mx-auto w-full max-w-[27rem]">
      <svg data-testid="milan-hero-yantra" data-wheel={p.planets ? 'planets' : 'gun'} viewBox="4 4 348 350" className="block h-auto w-full" role="img" aria-label={p.label}>
        <defs>
          <Defs id={id} />
        </defs>
        <Rim id={id} />
        {p.planets ? <PlanetWheel {...p} id={id} /> : <GunWheel {...p} id={id} />}
        <circle cx={C} cy={C} r={p.planets ? 47 : 48} fill={`url(#${id}-hub)`} />
        <circle cx={C} cy={C} r={43} fill="none" stroke="#6b4312" strokeOpacity={0.5} />
      </svg>
      <div className="pointer-events-none absolute left-1/2 top-[49.7%] flex w-[24%] -translate-x-1/2 -translate-y-1/2 flex-col items-center text-center font-bold leading-tight text-[#0a2a22]">{p.hub}</div>
    </div>
  );
};

const KootPetals: React.FC<{ light: KootLight; num: (n: number | string) => string }> = ({ light, num }) => {
  const id = `dj-kpetal-${React.useId().replace(/[^a-zA-Z0-9]/g, '_')}`;
  const points = light.points ?? 0;
  const tone = light.status ?? 'dosha';
  const turn = Math.min(26, 150 / light.max);
  const w = light.max > 5 ? 9 : 11;
  const petal = `M0 -20C-${w} -36 -${w} -50 0 -64C${w} -50 ${w} -36 0 -20z`;
  return (
    <svg viewBox="0 0 150 100" className="mx-auto block h-auto w-full max-w-[11rem]" aria-hidden="true">
      <defs>
        <Defs id={id} />
      </defs>
      {gunUnits(points, light.max).map((unit, j) => (
        <g key={j} data-gun={unit} transform={`translate(75 76) rotate(${(j - (light.max - 1) / 2) * turn})`}>
          {unit < 1 && <path d={petal} fill={`url(#${id}-off)`} stroke="#d9b25f" strokeOpacity={0.6} strokeWidth={0.9} />}
          {unit > 0 && <path d={petal} fill={`url(#${id}-${tone})`} stroke="#fff3c4" strokeWidth={0.8} clipPath={unit < 1 ? `url(#${id}-half)` : undefined} />}
        </g>
      ))}
      <circle cx={75} cy={76} r={22} fill={`url(#${id}-hub)`} stroke="#6b4312" strokeWidth={0.6} />
      <text x={75} y={81.5} textAnchor="middle" fontSize={15.5} fontWeight={800} fill="#0a2a22">
        {num(points)}
        <tspan fontSize={12}>/{num(light.max)}</tspan>
      </text>
    </svg>
  );
};

const YantraArt: React.FC<LookArtProps> = (p) => (p.part === 'hero' ? <Wheel {...p} /> : <KootPetals light={p.light} num={p.num} />);
export default YantraArt;
