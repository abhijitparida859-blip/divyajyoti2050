// ============================================================================
//  COVER PICTURE OF THE KUNDALI BOOK IN THE "CHITRIT PATRIKA" LOOK
//  A painted paper: the birth chart in the chosen style (North, South or East India), every graha as its globe
//  inside its own cell, the Sun and the Moon as it stood at birth, full pots, vines and a flower border.
//  Same size as BirthWindow, so either one fits the cover. The html2canvas limits of KundaliPdfArt.tsx hold
//  here too: letters are HTML, pictures <img>, plain hex colours.
// ============================================================================
import React from 'react';
import type { BirthChartData, PlanetName } from '../../types/jataka';
import { moonElongation } from '../../core/jataka/kundaliLook';
import { GrahaPic, Lbl, WINDOW_H as H, WINDOW_W as W } from './KundaliPdfArt';
import { ChartHeart, Flower, PAINT, PaintedKalash, PaintedMoon, PaintedSun } from './look/PaintArt';
import { moonShadow } from './look/GrahaArt';
import { PATRIKA_LINE, type PatrikaTheme } from './look/PatrikaHead';
import { GRAHA_SHORT, type Lang } from './look/lookWords';
import { CHART_BOX, paintedCells, type PaintedStyle } from './look/patrikaChart';

/** Chart units to window units, and where its corner stands. */
const K = 1.24;
const X0 = (W - CHART_BOX * K) / 2;
const Y0 = (H - CHART_BOX * K) / 2;
const BAND = 21;

export const PatrikaWindow: React.FC<{
  chartData: BirthChartData;
  /** Width in px; the height is 0.79 of it. */
  width: number;
  theme: PatrikaTheme;
  chartStyle: PaintedStyle;
  language: Lang;
  num: (n: number) => string;
  graha: (p: PlanetName) => string;
  rashi: (sign: string) => string;
}> = ({ chartData, width, theme, chartStyle, language, num, graha, rashi }) => {
  const k = width / W;
  const height = Math.round(H * k);
  const line = PATRIKA_LINE[theme];
  const light = theme === 'ivory_maroon';
  const lagna = chartData.ascendantSignIndex;
  const signNames = Array.from({ length: 12 }, (_, i) => rashi(chartData.houses.find((h) => h.signIndex === i)?.sign ?? '').replace(/\s*(ରାଶି|राशि)$/, ''));
  const planets = Object.keys(GRAHA_SHORT.en) as PlanetName[];
  const cells = paintedCells({
    style: chartStyle,
    lagna,
    signOf: (p) => chartData.planets[p].signIndex,
    names: Object.fromEntries(planets.map((p) => [p, graha(p)])) as Record<PlanetName, string>,
    short: GRAHA_SHORT[language],
    signNames,
    num,
    font: language === 'en' ? 11.4 : 12,
  });
  const box: React.CSSProperties = { position: 'absolute', left: 0, top: 0, display: 'block' };
  // From the chart to the pixels of the sheet
  const px = (x: number) => (X0 + x * K) * k;
  const py = (y: number) => (Y0 + y * K) * k;
  const u = K * k;
  const phase = moonElongation(chartData);
  const across = Math.floor((W - 24) / 24);
  const down = Math.floor((H - 24) / 24);
  const word = (key: string, x: number, y: number, size: number, colour: string, text: string) => (
    <Lbl key={key} x={px(x)} y={py(y)} w={100} style={{ fontSize: size * u, fontWeight: 800, color: colour }}>{text}</Lbl>
  );
  return (
    <div data-testid="kundali-cover-patrika" data-chart-style={chartStyle} style={{ position: 'relative', width, height, flexShrink: 0, overflow: 'hidden' }}>
      <svg width={width} height={height} viewBox={`0 0 ${W} ${H}`} style={box}>
        <rect x={0} y={0} width={W} height={H} fill={light ? '#fffdf8' : line} />
        {Array.from({ length: across + 1 }, (_, i) => 12 + (i * (W - 24)) / across).map((x, i) => [11, H - 11].map((y) => <Flower key={`${i}-${y}`} x={x} y={y} r={7.4} petal={light ? line : '#ffd98a'} />))}
        {Array.from({ length: down - 1 }, (_, i) => 12 + ((i + 1) * (H - 24)) / down).map((y, i) => [11, W - 11].map((x) => <Flower key={`${i}-${x}`} x={x} y={y} r={7.4} petal={light ? line : '#ffd98a'} />))}
        <rect x={BAND} y={BAND} width={W - 2 * BAND} height={H - 2 * BAND} fill={light ? '#fffdf8' : '#fdf1d0'} stroke={PAINT.gold} strokeWidth={2.4} />
        <rect x={BAND + 5} y={BAND + 5} width={W - 2 * BAND - 10} height={H - 2 * BAND - 10} fill="none" stroke={PAINT.green} strokeWidth={1.3} />
        {/* Sun, Moon of the birth, vines and full pots at both sides */}
        <PaintedSun x={65} y={88} r={34} />
        <PaintedMoon x={W - 65} y={88} r={34} phase={phase} />
        {[65, W - 65].map((x) => (
          <g key={x}>
            <g transform={`translate(${x - 11} 150) rotate(90) translate(0 -22)`}>
              <SideVine line={line} />
            </g>
            <PaintedKalash x={x} y={H - 34} h={99} />
          </g>
        ))}
        {/* The chart */}
        <g transform={`translate(${X0} ${Y0}) scale(${K})`}>
          <rect x={-9} y={-9} width={CHART_BOX + 18} height={CHART_BOX + 18} fill={PAINT.paper} stroke={line} strokeWidth={3} />
          <rect x={-4.6} y={-4.6} width={CHART_BOX + 9.2} height={CHART_BOX + 9.2} fill="none" stroke={PAINT.gold} strokeWidth={1.6} />
          {cells.map((c) => (
            <polygon key={c.house} points={c.points.map((p) => p.join(',')).join(' ')} fill={c.house === 1 ? PAINT.lagna : (chartStyle === 'north' ? c.house % 3 === 1 : c.sign % 2 === 0) ? PAINT.cream : PAINT.paper} stroke={line} strokeWidth={1.6} />
          ))}
          <ChartHeart style={chartStyle} line={line} />
        </g>
      </svg>
      {cells.map((c) => (
        <React.Fragment key={c.house}>
          {c.grahas.map((g) => {
            // A ball fills 3/4 of its picture; the ring of Shani and the tail of Ketu stay inside the cell
            const larger = g.planet === 'Shani' ? 1.04 : g.planet === 'Ketu' ? 0.95 : g.planet === 'Rahu' ? 0.92 : g.planet === 'Surya' ? 0.9 : 1;
            const s = 2.67 * g.r * u * larger;
            return (
              <React.Fragment key={g.planet}>
                {g.r > 0 && <GrahaPic planet={g.planet} size={s} style={{ position: 'absolute', left: px(g.x) - s / 2, top: py(g.y) - s / 2 }} />}
                {word(`n-${g.planet}`, g.textX, g.textY, g.fontSize, PAINT.ink, g.text)}
              </React.Fragment>
            );
          })}
          {word(`s-${c.house}`, c.label.x, c.label.y, c.label.fontSize, PAINT.green, c.label.text)}
        </React.Fragment>
      ))}
      {chartStyle !== 'north' && word('lagna', CHART_BOX / 2, chartStyle === 'south' ? 196 : 183, chartStyle === 'south' ? 14 : 11.5, line, signNames[lagna])}
      <svg width={width} height={height} viewBox={`0 0 ${W} ${H}`} style={box}>
        {cells.flatMap((c) => c.grahas).filter((g) => g.planet === 'Chandra' && g.r > 0).map((g) => (
          <path key="moon" d={moonShadow(X0 + g.x * K, Y0 + g.y * K, g.r * K + 0.3, phase)} fill="#0b1030" opacity={0.74} />
        ))}
      </svg>
    </div>
  );
};

/** A straight stem with leaves and flowers, 180 long (turned upright by the sheet itself). */
const SideVine: React.FC<{ line: string }> = ({ line }) => (
  <g>
    <path d="M2 11Q22 1 45 11T90 11T135 11T178 11" fill="none" stroke={PAINT.green} strokeWidth={1.8} />
    {[22, 67, 112, 157].map((x, i) => {
      const s = i % 2 ? -1 : 1;
      return (
        <g key={x}>
          <path d={`M${x - 16} ${11 - 3 * s}q5 ${8 * s} 13 ${3 * s}q-6 ${-7 * s} -13 ${-3 * s}M${x + 16} ${11 - 3 * s}q-5 ${8 * s} -13 ${3 * s}q6 ${-7 * s} 13 ${-3 * s}`} fill={PAINT.green} />
          <Flower x={x} y={i % 2 ? 16 : 6} r={6.4} petal={line} />
        </g>
      );
    })}
  </g>
);
