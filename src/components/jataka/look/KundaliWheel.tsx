// The zodiac wheel of the three Kundali looks: the Lagna on the left (the eastern
// horizon), the signs anticlockwise, every graha in its true direction. What is above the middle line had
// risen (houses 7-12), what is below had not (houses 1-6).
import React from 'react';
import type { PlanetName } from '../../../types/jataka';
import { MANDAL_GRAHAS, mandalPoint } from '../../../core/jataka/kundaliLook';
import { GrahaGem, GrahaGlobe } from './GrahaArt';
import { GRAHA_NAME, SIGN_NAME, nameWidth, type Lang } from './lookWords';
import { layoutFitted, type WheelBox } from './wheelLayout';

export type WheelStyle = 'aakash' | 'ratna' | 'patrika';

export interface WheelBody {
  id: string;
  longitude: number;
  label: string;
  planet?: PlanetName;
  /** For a point that is no graha (a special Lagna…): the colour of its star. */
  colour?: string;
  /** Drawn pale: only there for comparison. */
  faint?: boolean;
}

interface WheelProps {
  language: Lang;
  /** Longitude that stands on the left. */
  ascendant: number;
  /** Sign that is lit. */
  litSign: number;
  look: WheelStyle;
  cx: number;
  cy: number;
  /** Outer edge of the room for the grahas; the ring of signs lies from r + 13 to r + 36. */
  r: number;
  bodies: readonly WheelBody[];
  /** Largest radius of a ball; a full sky gets smaller ones. */
  size?: number;
  keepFree?: readonly WheelBox[];
  moonPhase?: number;
  /** Middle of the wheel. */
  hub?: React.ReactNode;
  hubRadius?: number;
  /** Body that is lit. */
  picked?: string;
}

export function bodiesOf(planets: Record<PlanetName, { longitude: number }>, l: Lang, faint = false): WheelBody[] {
  return MANDAL_GRAHAS.map((p) => ({ id: p, planet: p, longitude: planets[p].longitude, label: GRAHA_NAME[l][p], faint }));
}

const GOLD = ['#6d1430', '#0f4a45', '#1e2f6b'];
const PAINTED = ['#9c1c14', '#1f6b52', '#8a5a12'];

const Star: React.FC<{ x: number; y: number; r: number; colour: string; edge: string }> = ({ x, y, r, colour, edge }) => (
  <g>
    <circle cx={x} cy={y} r={r} fill={colour} fillOpacity={0.3} />
    <path
      d={`M${x} ${y - r}L${x + r * 0.26} ${y - r * 0.26}L${x + r} ${y}L${x + r * 0.26} ${y + r * 0.26}L${x} ${y + r}L${x - r * 0.26} ${y + r * 0.26}L${x - r} ${y}L${x - r * 0.26} ${y - r * 0.26}z`}
      fill={colour}
      stroke={edge}
      strokeWidth={0.8}
    />
  </g>
);

export const KundaliWheel: React.FC<WheelProps> = ({ language, ascendant, litSign, look, cx, cy, r, bodies, size: largest = 11.5, keepFree, moonPhase, hub, hubRadius = 0, picked }) => {
  const gid = `dj-wheel-${React.useId().replace(/[^a-zA-Z0-9]/g, '_')}`;
  const ratna = look === 'ratna';
  const paint = look === 'patrika';
  const solid = ratna || paint;
  const fontSize = language === 'en' ? 11 : 12;
  const rim = ratna ? 3.5 : 0;
  const { spots, size: ball } = React.useMemo(
    () =>
      layoutFitted(
        bodies.map((b) => ({ id: b.id, longitude: b.longitude, labelWidth: nameWidth(b.label, fontSize) })),
        { ascendant, cx, cy, from: hubRadius ? hubRadius + largest + rim + 3 : 20, to: r - 5, labelHeight: fontSize + 1.5, keepFree },
        [1, 0.86, 0.74, 0.64].map((k) => largest * k + rim)
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [bodies, ascendant, cx, cy, r, largest, rim, hubRadius, fontSize]
  );
  const size = ball - rim;
  const at = (lon: number, rad: number) => mandalPoint(lon, ascendant, rad, cx, cy);
  const f = (n: number) => n.toFixed(2);
  const r1 = r + 12;
  const r2 = r + 36;
  const signSize = language === 'en' ? 9.8 : 12.5;
  return (
    <g data-testid="kundali-wheel">
      {ratna && (
        <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff2b8" />
          <stop offset=".35" stopColor="#e5b04a" />
          <stop offset=".6" stopColor="#a8691a" />
          <stop offset="1" stopColor="#f7dc8d" />
        </linearGradient>
      )}
      {SIGN_NAME[language].map((name, i) => {
        const a = at(i * 30, r1);
        const b = at(i * 30 + 30, r1);
        const c = at(i * 30 + 30, r2);
        const d = at(i * 30, r2);
        const m = at(i * 30 + 15, (r1 + r2) / 2);
        const up = m.y < cy;
        const lit = i === litSign;
        let turn = (Math.atan2(m.y - cy, m.x - cx) * 180) / Math.PI + 90;
        if (turn > 90 && turn < 270) turn += 180;
        const inner = at(i * 30, hubRadius ? hubRadius + 14 : 44);
        return (
          <g key={name} data-testid={`wheel-sign-${i}`}>
            {solid && <path d={`M${f(inner.x)} ${f(inner.y)}L${f(a.x)} ${f(a.y)}`} stroke={paint ? '#9c1c14' : '#e5b04a'} strokeOpacity={0.3} />}
            <path
              d={`M${f(a.x)} ${f(a.y)}A${r1} ${r1} 0 0 0 ${f(b.x)} ${f(b.y)}L${f(c.x)} ${f(c.y)}A${r2} ${r2} 0 0 1 ${f(d.x)} ${f(d.y)}z`}
              fill={solid ? (lit ? (paint ? '#f4bd4f' : '#d49a35') : (paint ? PAINTED : GOLD)[i % 3]) : lit ? '#ffd87a' : up ? '#ffffff' : '#8f86ff'}
              fillOpacity={solid ? 1 : lit ? 0.62 : i % 2 ? 0.13 : 0.22}
              stroke={ratna ? `url(#${gid})` : paint ? '#ffe2a0' : '#fff'}
              strokeOpacity={solid ? 1 : 0.55}
              strokeWidth={solid ? 1.6 : 0.8}
            />
            <text
              x={f(m.x)}
              y={f(m.y)}
              fontSize={signSize}
              fontWeight={700}
              fill={solid ? (lit ? '#2f0719' : paint ? '#fff6dc' : '#ffeec2') : '#fff'}
              textAnchor="middle"
              dominantBaseline="central"
              transform={`rotate(${f(turn)} ${f(m.x)} ${f(m.y)})`}
              stroke={solid ? undefined : '#0a1e48'}
              strokeOpacity={solid ? undefined : 0.6}
              strokeWidth={solid ? undefined : 2.4}
              style={{ paintOrder: 'stroke' }}
            >
              {name}
            </text>
          </g>
        );
      })}
      {ratna && <circle cx={cx} cy={cy} r={r1} fill="none" stroke={`url(#${gid})`} strokeWidth={2.4} />}
      {paint && <circle cx={cx} cy={cy} r={r1} fill="none" stroke="#9c1c14" strokeWidth={2} />}
      {hub}
      {/* balls first, then all the names, so that no ball lies on a name */}
      {bodies.map((b, i) => {
        const s = spots[i];
        return (
          <g key={b.id} data-testid={`wheel-body-${b.id}`} opacity={b.faint ? 0.42 : 1}>
            {picked === b.id && <circle cx={s.x} cy={s.y} r={size + 6.6} fill="#fff3c4" fillOpacity={0.3} stroke="#fff3c4" strokeWidth={1.6} />}
            {!b.planet ? (
              <Star x={s.x} y={s.y} r={size} colour={b.colour ?? '#ffe08a'} edge={paint ? '#4a1a0c' : '#fff'} />
            ) : ratna ? (
              <GrahaGem planet={b.planet} x={s.x} y={s.y} r={size} />
            ) : (
              <GrahaGlobe planet={b.planet} x={s.x} y={s.y} r={size} phase={b.planet === 'Chandra' ? moonPhase : undefined} />
            )}
          </g>
        );
      })}
      {bodies.map((b, i) => (
        <text
          key={b.id}
          x={f(spots[i].labelX)}
          y={f(spots[i].labelY)}
          fontSize={fontSize}
          fontWeight={700}
          fill={paint ? '#4a1a0c' : picked === b.id ? '#ffd975' : ratna ? '#fff3cf' : '#fff'}
          textAnchor="middle"
          dominantBaseline="central"
          stroke={paint ? '#fffaf0' : ratna ? '#2a0615' : '#07183d'}
          strokeOpacity={solid ? 1 : 0.8}
          strokeWidth={3}
          style={{ paintOrder: 'stroke' }}
          opacity={b.faint ? 0.6 : 1}
        >
          {b.label}
        </text>
      ))}
    </g>
  );
};
