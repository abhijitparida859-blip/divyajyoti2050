// ============================================================================
//  COVER PICTURE OF THE KUNDALI BOOK IN THE "RATNA MANDAL" LOOK
//  A gold wheel on velvet: the Lagna on the left (the eastern horizon), the twelve signs anticlockwise, a gem
//  for every graha in its true direction. Same size as BirthWindow, so either one fits the cover.
//  The html2canvas limits of KundaliPdfArt.tsx hold here too: letters are HTML, plain hex colours.
// ============================================================================
import React from 'react';
import type { BirthChartData, PlanetName } from '../../types/jataka';
import { mandalPoint } from '../../core/jataka/kundaliLook';
import { GRAHA_ORDER, Lbl, Lotus, Vine, WINDOW_H as H, WINDOW_W as W, type CoverPalette } from './KundaliPdfArt';
import { GoldGradient, Petals, useGoldId } from './look/GoldArt';
import { GrahaGem } from './look/GrahaArt';
import { nameWidth } from './look/lookWords';
import { isCrowded, layoutFitted } from './look/wheelLayout';

const CX = W / 2;
const CY = H / 2;
const RING_IN = 164;
const RING_OUT = 198;
const HUB = 34;
const VELVET = ['#6d1430', '#0f4a45', '#1e2f6b'];
/** Pale tints for the ink-saver theme. */
const PAPER = ['#f6dedf', '#dcefe8', '#e0e6f8'];

export const GemWindow: React.FC<{
  chartData: BirthChartData;
  /** Width in px; the height is 0.79 of it. */
  width: number;
  pal: CoverPalette;
  light: boolean;
  lagnaWord: string;
  graha: (p: PlanetName) => string;
  rashi: (sign: string) => string;
}> = ({ chartData, width, pal, light, lagnaWord, graha, rashi }) => {
  const gold = useGoldId();
  const k = width / W;
  const height = Math.round(H * k);
  const asc = chartData.ascendantDegree;
  const lagna = chartData.ascendantSignIndex;
  const font = Math.max(9.4, 11.8 * k);
  const names = GRAHA_ORDER.map(graha);
  const lons = GRAHA_ORDER.map((p) => chartData.planets[p].longitude);
  const crowded = isCrowded(lons);
  const { spots, size } = layoutFitted(
    GRAHA_ORDER.map((p, i) => ({ id: p, longitude: lons[i], labelWidth: (nameWidth(names[i], font) + 5) / k })),
    { ascendant: asc, cx: CX, cy: CY, from: crowded ? 20 : HUB + 22, to: RING_IN - 22, labelHeight: 15 / k },
    [18.5, 16, 14, 12.5]
  );
  const gem = size - 4.5;
  const at = (lon: number, r: number) => mandalPoint(lon, asc, r, CX, CY);
  const f = (n: number) => n.toFixed(1);
  const signAt = (i: number) => rashi(chartData.houses.find((h) => h.signIndex === i)?.sign ?? '').replace(/\s*(ରାଶି|राशि)$/, '');
  const box: React.CSSProperties = { position: 'absolute', left: 0, top: 0, display: 'block' };
  const ink = light ? pal.ink : '#fff3cf';
  return (
    <div data-testid="kundali-cover-gems" style={{ position: 'relative', width, height, flexShrink: 0, overflow: 'hidden' }}>
      <svg width={width} height={height} viewBox={`0 0 ${W} ${H}`} style={box}>
        <GoldGradient id={gold} />
        <radialGradient id={`${gold}-velvet`} gradientUnits="userSpaceOnUse" cx={CX} cy={CY} r="370">
          <stop offset="0" stopColor={light ? '#fffaf0' : pal.deep2} />
          <stop offset=".62" stopColor={light ? '#fbf0d8' : pal.panel} />
          <stop offset="1" stopColor={light ? '#f5e4bf' : pal.deep} />
        </radialGradient>
        <rect x={0} y={0} width={W} height={H} fill={`url(#${gold}-velvet)`} />
        <Vine pal={pal} />
        <Vine pal={pal} flip />
        <g transform={`translate(0 ${H}) scale(1 -1)`}>
          <Vine pal={pal} />
          <Vine pal={pal} flip />
        </g>
        {[44, W - 44].map((x) => [44, H - 44].map((y) => <Lotus key={`${x}-${y}`} x={x} y={y} r={24} pal={pal} />))}
        <Petals cx={CX} cy={CY} r={RING_OUT + 10} count={40} length={20} fill={`url(#${gold})`} />
        <circle cx={CX} cy={CY} r={RING_OUT + 7} fill={light ? '#fffdf8' : '#33081b'} stroke={`url(#${gold})`} strokeWidth={5} />
        {Array.from({ length: 12 }, (_, i) => {
          const a = at(i * 30, RING_IN);
          const b = at(i * 30 + 30, RING_IN);
          const c = at(i * 30 + 30, RING_OUT);
          const d = at(i * 30, RING_OUT);
          const mid = at(i * 30, crowded ? 40 : HUB + 14);
          return (
            <g key={i}>
              <path d={`M${f(mid.x)} ${f(mid.y)}L${f(a.x)} ${f(a.y)}`} stroke={pal.gold} strokeWidth={0.9} strokeOpacity={0.45} />
              <path
                d={`M${f(a.x)} ${f(a.y)}A${RING_IN} ${RING_IN} 0 0 0 ${f(b.x)} ${f(b.y)}L${f(c.x)} ${f(c.y)}A${RING_OUT} ${RING_OUT} 0 0 1 ${f(d.x)} ${f(d.y)}z`}
                fill={i === lagna ? '#d49a35' : (light ? PAPER : VELVET)[i % 3]}
                stroke={pal.gold}
                strokeWidth={1.4}
              />
            </g>
          );
        })}
        <circle cx={CX} cy={CY} r={RING_IN} fill="none" stroke={`url(#${gold})`} strokeWidth={3} />
        {!crowded && (
          <g>
            <Petals cx={CX} cy={CY} r={HUB - 3} count={18} length={15} fill={`url(#${gold})`} opacity={0.7} />
            <circle cx={CX} cy={CY} r={HUB} fill={light ? '#fffdf8' : '#2f0719'} stroke={`url(#${gold})`} strokeWidth={3} />
          </g>
        )}
        {/* From the exact degree on the ring to the gem */}
        {GRAHA_ORDER.map((p, i) => {
          const t = at(lons[i], RING_IN - 2);
          return (
            <g key={p}>
              <path d={`M${f(t.x)} ${f(t.y)}L${f(spots[i].x)} ${f(spots[i].y)}`} stroke={pal.gold} strokeWidth={0.9} strokeOpacity={0.75} strokeDasharray="2 3" />
              <circle cx={f(t.x)} cy={f(t.y)} r={2.8} fill={pal.goldSoft} stroke={pal.deep2} strokeWidth={0.7} />
            </g>
          );
        })}
        {GRAHA_ORDER.map((p, i) => <GrahaGem key={p} planet={p} x={spots[i].x} y={spots[i].y} r={gem} />)}
        <path d={`M${CX - RING_OUT - 1} ${CY}l12 -7v14z`} fill="#fff6d6" stroke="#2f0719" strokeWidth={1} />
        <rect x={1} y={1} width={W - 2} height={H - 2} fill="none" stroke={pal.gold} strokeWidth={2} />
      </svg>
      {Array.from({ length: 12 }, (_, i) => {
        const m = at(i * 30 + 15, (RING_IN + RING_OUT) / 2);
        return (
          <Lbl key={i} x={m.x * k} y={m.y * k} w={76} style={{ fontSize: signAt(i).length > 7 && !/[^ -~]/.test(signAt(i)) ? font * 0.82 : font, fontWeight: 800, color: i === lagna ? '#2f0719' : light ? pal.ink : '#ffeec2' }}>
            {signAt(i)}
          </Lbl>
        );
      })}
      {!crowded && (
        <>
          <Lbl x={CX * k} y={(CY - 7) * k} w={70} style={{ fontSize: font * 1.1, fontWeight: 900, color: ink }}>{signAt(lagna)}</Lbl>
          <Lbl x={CX * k} y={(CY + 12) * k} w={70} style={{ fontSize: font * 0.92, fontWeight: 700, color: ink }}>{lagnaWord}</Lbl>
        </>
      )}
      {GRAHA_ORDER.map((p, i) => (
        <Lbl key={p} x={spots[i].labelX * k} y={spots[i].labelY * k} w={nameWidth(names[i], font) + 5} style={{ height: 15, lineHeight: '14px', top: spots[i].labelY * k - 7.5, fontSize: font, fontWeight: 800, color: ink, background: light ? '#fffdf6' : '#2a0615', borderRadius: 7 }}>
          {names[i]}
        </Lbl>
      ))}
    </div>
  );
};
