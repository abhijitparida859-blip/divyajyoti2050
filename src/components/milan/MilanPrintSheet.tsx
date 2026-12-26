import React, { useEffect, useLayoutEffect, useRef } from 'react';
import { APP_PLAY_STORE_URL } from '../../core/appLinks';
const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;
import { useI18n } from '../../localization/i18n';
import { AdvancedMilanResult } from '../../types/milan';
import { BirthChartData, PlanetName } from '../../types/jataka';
import { calculateNavamshaSign, ZODIAC_SIGNS } from '../../core/jataka/kundali_engine';
import { dateText } from '../../core/jataka/jataka_localization';
import { EAST_INDIAN_CELLS } from '../jataka/KundaliCharts';
import { MilanSynastryMandalaSvg } from './MilanSynastryMandala';
import { RashiEmblem } from '../jataka/RashiEmblem';
import { useCommerce } from '../../core/commerce/useCommerce';
import { entitlementService, type PdfAccess } from '../../core/commerce/entitlementService';
import { brandLogoUrl } from '../common/DivyaJyotiBrandLogo';
import { DivyaJyotiCoBrandStamp, OfflineQrBadge } from '../common/DivyaJyotiCoBrandStamp';
import { resolveSmartQrTarget } from '../../core/qr/offlineQrGenerator';

import { fitMilanPages } from '../../core/ui/sheetFit';
import { gunText, gunVaries, gunVariesLabel, plainScoreNote } from '../../core/milan/gunText';
import { MilanPdfCover, MILAN_COVER_PALETTES } from './MilanPdfCover';
import { AcharyaCardPage } from '../brand/AcharyaCardPage';
import { hasCardPage } from '../../core/commerce/acharyaBrand';

export type MilanPdfTheme = 'sindoor_gold' | 'rose_prem' | 'kashi_saffron' | 'royal_indigo';
export type MilanPdfEdition = 'grantha_4p' | 'love_2p' | 'summary_1p';
export type MilanChartStyle = 'east' | 'north' | 'south';

const PLAY_STORE_QR_URL = APP_PLAY_STORE_URL;

interface Props {
  /** Whose name is printed: decided with the access of this very match. */
  access?: PdfAccess;
  result: AdvancedMilanResult;
  groomLagna: string;
  brideLagna: string;
  groomBirth: string;
  brideBirth: string;
  groomCity?: string;
  brideCity?: string;
  groomCoordinates: string;
  brideCoordinates: string;
  groomChart?: BirthChartData;
  brideChart?: BirthChartData;
  activePageFilter?: 0 | 1 | 2 | 3 | 4;
  previewMode?: boolean;
  pdfTheme?: MilanPdfTheme;
  edition?: MilanPdfEdition;
  chartStyle?: MilanChartStyle;
  watermark?: boolean;
}

const PLANET_ORDER: PlanetName[] = ['Surya', 'Chandra', 'Mangala', 'Budha', 'Guru', 'Shukra', 'Shani', 'Rahu', 'Ketu'];

const PLANET_ABBR: Record<'or' | 'hi' | 'en', Record<PlanetName | 'Lagna', string>> = {
  or: {
    Lagna: 'ଲଗ୍ନ',
    Surya: 'ସୂ',
    Chandra: 'ଚ',
    Mangala: 'ମ',
    Budha: 'ବୁ',
    Guru: 'ଗୁ',
    Shukra: 'ଶୁ',
    Shani: 'ଶ',
    Rahu: 'ରା',
    Ketu: 'କେ',
  },
  hi: {
    Lagna: 'लग्न',
    Surya: 'सू',
    Chandra: 'चं',
    Mangala: 'मं',
    Budha: 'बु',
    Guru: 'गु',
    Shukra: 'शु',
    Shani: 'श',
    Rahu: 'रा',
    Ketu: 'के',
  },
  en: {
    Lagna: 'Asc',
    Surya: 'Su',
    Chandra: 'Mo',
    Mangala: 'Ma',
    Budha: 'Me',
    Guru: 'Ju',
    Shukra: 'Ve',
    Shani: 'Sa',
    Rahu: 'Ra',
    Ketu: 'Ke',
  },
};

const RASHI_SHORT: Record<'or' | 'hi' | 'en', string[]> = {
  or: ['ମେଷ', 'ବୃଷ', 'ମିଥୁନ', 'କର୍କଟ', 'ସିଂହ', 'କନ୍ୟା', 'ତୁଳା', 'ବିଛା', 'ଧନୁ', 'ମକର', 'କୁମ୍ଭ', 'ମୀନ'],
  hi: ['मेष', 'वृष', 'मिथुन', 'कर्क', 'सिंह', 'कन्या', 'तुला', 'वृश्चिक', 'धनु', 'मकर', 'कुंभ', 'मीन'],
  en: ['Ari', 'Tau', 'Gem', 'Can', 'Leo', 'Vir', 'Lib', 'Sco', 'Sag', 'Cap', 'Aqu', 'Pis'],
};

const DIGNITY_SHORT: Record<string, { or: string; hi: string; en: string; col: string }> = {
  Exalted: { or: 'ଉଚ୍ଚ', hi: 'उच्च', en: 'Exalt', col: '#047857' },
  Moolatrikona: { or: 'ମୂଳ', hi: 'मूल', en: 'Moola', col: '#0f766e' },
  Own: { or: 'ସ୍ୱ', hi: 'स्व', en: 'Own', col: '#0369a1' },
  Debilitated: { or: 'ନୀଚ', hi: 'नीच', en: 'Debil', col: '#b91c1c' },
};

/** Crisp vector partner medallion dot (replaces blurry OS emoji in PDF & Print) */
const PartnerDot: React.FC<{ color: string; size?: number }> = ({ color, size = 8 }) => (
  <span
    style={{
      display: 'inline-block',
      width: `${size}px`,
      height: `${size}px`,
      borderRadius: '9999px',
      backgroundColor: color,
      border: '1.2px solid rgba(255,255,255,0.85)',
      verticalAlign: 'middle',
      marginRight: '4px',
      boxShadow: '0 0 0 1px rgba(0,0,0,0.12)',
    }}
  />
);

/** Sacred golden lotus corner flourish for every A4 Grantha page */
const RoyalCornerOrnament: React.FC<{ pos: 'tl' | 'tr' | 'bl' | 'br' }> = ({ pos }) => {
  const rot = pos === 'tl' ? 0 : pos === 'tr' ? 90 : pos === 'br' ? 180 : 270;
  const style: React.CSSProperties = {
    position: 'absolute',
    width: '22px',
    height: '22px',
    pointerEvents: 'none',
    ...(pos.includes('t') ? { top: '3px' } : { bottom: '3px' }),
    ...(pos.includes('l') ? { left: '3px' } : { right: '3px' }),
    transform: `rotate(${rot}deg)`,
  };
  return (
    <div style={style} aria-hidden="true">
      <svg viewBox="0 0 24 24" width="22" height="22" style={{ display: 'block' }}>
      <path d="M2 2 L16 2 M2 2 L2 16" stroke="#b45309" strokeWidth="1.8" strokeLinecap="round" fill="none" />
      <path d="M2 2 Q8 4 10 10 Q4 8 2 2 Z" fill="#d97706" fillOpacity="0.32" stroke="#92400e" strokeWidth="0.8" />
      <circle cx="5.5" cy="5.5" r="1.4" fill="#991b1b" />
      </svg>
    </div>
  );
};

/**
 * First house of a chart. With the birth time not known there is no Lagna: the houses are then
 * counted from the Moon and no Lagna mark is drawn.
 */
const milanChartBase = (chart: BirthChartData, mode: 'D1' | 'Chandra' | 'D9', noLagna: boolean): number =>
  mode === 'D9'
    ? calculateNavamshaSign(noLagna ? chart.planets.Chandra.longitude : chart.ascendantDegree).signIndex
    : mode === 'Chandra' || noLagna
    ? chart.planets.Chandra.signIndex
    : chart.ascendantSignIndex;

const milanChartBadge = (mode: 'D1' | 'Chandra' | 'D9', noLagna: boolean, l: 'or' | 'hi' | 'en'): string =>
  mode === 'D1'
    ? noLagna
      ? l === 'or' ? 'ଚନ୍ଦ୍ରରୁ (ସମୟ ନାହିଁ)' : l === 'hi' ? 'चंद्र से (समय नहीं)' : 'From Moon (no time)'
      : l === 'or' ? 'ଲଗ୍ନ (D1)' : l === 'hi' ? 'लग्न (D1)' : 'Lagna D1'
    : mode === 'Chandra'
    ? l === 'or' ? 'ଚନ୍ଦ୍ର କୁଣ୍ଡଳୀ' : l === 'hi' ? 'चन्द्र कुण्डली' : 'Moon Chart'
    : l === 'or' ? 'ନବାଂଶ (D9)' : l === 'hi' ? 'नवांश (D9)' : 'Navamsha D9';

/**
 * Where the lines of text stand in a cell of the East chart, for a W × H box cut in three both ways.
 * A corner is halved by a diagonal, so each line is centred in the width the triangle has there:
 * cells that hug the top edge carry the sign on the first line, those at the bottom on the last.
 */
function eastLines(sign: number, a: number, b: number): { label: [number, number]; rows: [number, number][] } {
  const cell = EAST_INDIAN_CELLS[sign];
  const pts = cell.poly.split(' ').map((p) => p.split(',').map(Number));
  const x0 = (Math.min(...pts.map((p) => p[0])) / 100) * a;
  const y0 = (Math.min(...pts.map((p) => p[1])) / 100) * b;
  if (pts.length === 4) return { label: [x0 + a / 2, y0 + 12], rows: [[x0 + a / 2, y0 + 25], [x0 + a / 2, y0 + 36], [x0 + a / 2, y0 + 47], [x0 + a / 2, y0 + 58]] };
  const at = (x: number, y: number) => pts.some((p) => p[0] === x && p[1] === y);
  const X = Math.min(...pts.map((p) => p[0]));
  const Y = Math.min(...pts.map((p) => p[1]));
  const top = at(X, Y) && at(X + 100, Y);
  const right = at(X + 100, Y) && at(X + 100, Y + 100);
  const line = (y: number): [number, number] => {
    const w = top ? a * (1 - y / b) : (a * (y - 7)) / b;
    return [right ? x0 + a - w / 2 : x0 + w / 2, y0 + y];
  };
  return top
    ? { label: line(10), rows: [line(20.5), line(30.5), line(40.5)] }
    : { label: line(61.5), rows: [line(51), line(41), line(31)] };
}

/**
 * East Indian chart (Odisha, Bengal): the signs stay in their cells, Mesha in the middle of the top row
 * and the others anticlockwise, as in the Kundali; the number is the house. D1, from the Moon, or D9.
 */
export const MilanChoukaSvg: React.FC<{
  chart: BirthChartData;
  title: string;
  subtitle?: string;
  mode?: 'D1' | 'Chandra' | 'D9';
  dark?: boolean;
  accent?: 'sky' | 'pink';
  maxHeightClass?: string;
  noLagna?: boolean;
}> = ({ chart, title, subtitle, mode = 'D1', dark = false, accent = 'sky', maxHeightClass = 'max-h-[146px]', noLagna = false }) => {
  const { language, formatNumber } = useI18n();
  const langKey = (language === 'or' || language === 'hi' ? language : 'en') as 'or' | 'hi' | 'en';
  const abbr = PLANET_ABBR[langKey];
  const rashiShort = RASHI_SHORT[langKey];
  const baseSignIdx = milanChartBase(chart, mode, noLagna);
  const signOf = (longitude: number, sign: number) => (mode === 'D9' ? calculateNavamshaSign(longitude).signIndex : sign);

  const bySign: { label: string; isLagna?: boolean }[][] = Array.from({ length: 12 }, () => []);
  if (!noLagna) bySign[signOf(chart.ascendantDegree, chart.ascendantSignIndex)].push({ label: abbr.Lagna, isLagna: true });
  for (const p of PLANET_ORDER) {
    const pos = chart.planets[p];
    bySign[signOf(pos.longitude, pos.signIndex)].push({ label: abbr[p] + (pos.isRetrograde ? '*' : '') });
  }

  const W = 336;
  const H = 196;
  const a = W / 3;
  const b = H / 3;
  const sky = accent === 'sky';
  const borderCol = dark ? (sky ? '#38bdf8' : '#f472b6') : sky ? '#0369a1' : '#be185d';
  const cellBg = dark ? 'rgba(15, 23, 42, 0.78)' : '#fffdf8';
  const firstBg = dark ? (sky ? 'rgba(56, 189, 248, 0.14)' : 'rgba(244, 114, 182, 0.14)') : sky ? '#e0f2fe' : '#fce7f3';
  const centerBg = dark ? (sky ? 'rgba(14, 116, 144, 0.28)' : 'rgba(157, 23, 77, 0.28)') : sky ? '#eff6ff' : '#fdf2f8';
  const metaInk = dark ? (sky ? '#7dd3fc' : '#f9a8d4') : sky ? '#075985' : '#9d174d';
  const lagnaInk = dark ? '#fbbf24' : '#991b1b';
  const bodyInk = dark ? '#f8fafc' : '#1c1917';
  const subInk = dark ? '#cbd5e1' : '#57534e';
  const name = title.slice(0, 18);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={`w-full h-auto ${maxHeightClass}`}>
      <rect x="1" y="1" width={W - 2} height={H - 2} rx="5" fill={cellBg} stroke={borderCol} strokeWidth="2" />
      {EAST_INDIAN_CELLS.map((cell, sign) => {
        const house = ((sign - baseSignIdx + 12) % 12) + 1;
        const occ = bySign[sign];
        const spots = eastLines(sign, a, b);
        const wide = cell.poly.split(' ').length === 4;
        const rows = wide
          ? [occ.slice(0, 4), occ.slice(4, 8), occ.slice(8)]
          : [occ.slice(0, 4), occ.slice(4, 7), occ.slice(7)];
        return (
          <g key={sign} data-east-sign={sign}>
            <polygon
              points={cell.poly.split(' ').map((p) => p.split(',').map((v, i) => (Number(v) / 100) * (i ? b : a)).join(',')).join(' ')}
              fill={house === 1 ? firstBg : cellBg}
              stroke={borderCol}
              strokeOpacity="0.6"
              strokeWidth="0.9"
            />
            <text x={spots.label[0]} y={spots.label[1]} fontSize="7.6" fontWeight="800" fill={metaInk} textAnchor="middle">
              {formatNumber(house)}·{rashiShort[sign]}
            </text>
            {rows.map((row, r) =>
              row.length === 0 ? null : (
                <text key={r} x={spots.rows[r][0]} y={spots.rows[r][1]} fontSize={wide || row.length < 4 ? '8.9' : '8.3'} fontWeight="800" fill={bodyInk} textAnchor="middle">
                  {row.map((item, i) => (
                    <tspan key={i} fill={item.isLagna ? lagnaInk : bodyInk} fontWeight={item.isLagna ? '900' : '800'}>
                      {i > 0 ? ' · ' : ''}
                      {item.label}
                    </tspan>
                  ))}
                </text>
              )
            )}
          </g>
        );
      })}
      <rect x={a} y={b} width={a} height={b} fill={centerBg} stroke={borderCol} strokeWidth="1.5" />
      <text x={W / 2} y={H / 2 - 13} fontSize="8.4" fontWeight="900" fill={metaInk} textAnchor="middle">
        {milanChartBadge(mode, noLagna, langKey)}
      </text>
      <text x={W / 2} y={H / 2 + 3} fontSize={Math.min(12, 158 / Math.max(1, name.length))} fontWeight="900" fill={bodyInk} textAnchor="middle">
        {name}
      </text>
      <text x={W / 2} y={H / 2 + 17} fontSize="8" fontWeight="700" fill={subInk} textAnchor="middle">
        {subtitle && mode === 'D1' ? subtitle : rashiShort[baseSignIdx]}
      </text>
    </svg>
  );
};

const SOUTH_FIXED_CELLS: { signIdx: number; col: number; row: number }[] = [
  { signIdx: 11, col: 0, row: 0 }, // Meena
  { signIdx: 0, col: 1, row: 0 },  // Mesha
  { signIdx: 1, col: 2, row: 0 },  // Vrishabha
  { signIdx: 2, col: 3, row: 0 },  // Mithuna
  { signIdx: 3, col: 3, row: 1 },  // Karka
  { signIdx: 4, col: 3, row: 2 },  // Simha
  { signIdx: 5, col: 3, row: 3 },  // Kanya
  { signIdx: 6, col: 2, row: 3 },  // Tula
  { signIdx: 7, col: 1, row: 3 },  // Vrischika
  { signIdx: 8, col: 0, row: 3 },  // Dhanu
  { signIdx: 9, col: 0, row: 2 },  // Makara
  { signIdx: 10, col: 0, row: 1 }, // Kumbha
];

/**
 * All-India Regional Kundali Chakra Renderer (North Diamond • South Box • East Chouka).
 * The same places on the screen and in the PDF.
 */
export const MilanRegionalChakraSvg: React.FC<{
  chart: BirthChartData;
  title: string;
  subtitle?: string;
  mode?: 'D1' | 'Chandra' | 'D9';
  chartStyle?: MilanChartStyle;
  dark?: boolean;
  accent?: 'sky' | 'pink';
  maxHeightClass?: string;
  /** The birth time is not known. */
  noLagna?: boolean;
}> = ({
  chart,
  title,
  subtitle,
  mode = 'D1',
  chartStyle = 'east',
  dark = false,
  accent = 'sky',
  maxHeightClass = 'max-h-[146px]',
  noLagna = false,
}) => {
  const { language, formatNumber } = useI18n();
  if (chartStyle === 'east') {
    return (
      <div data-milan-chart-style="east">
        <MilanChoukaSvg
          chart={chart}
          title={title}
          subtitle={subtitle}
          mode={mode}
          dark={dark}
          accent={accent}
          maxHeightClass={maxHeightClass}
          noLagna={noLagna}
        />
      </div>
    );
  }

  const langKey = (language === 'or' || language === 'hi' ? language : 'en') as 'or' | 'hi' | 'en';
  const abbr = PLANET_ABBR[langKey];
  const rashiShort = RASHI_SHORT[langKey];

  const baseSignIdx = milanChartBase(chart, mode, noLagna);

  const occupantsByHouse: Record<number, { label: string; isLagna?: boolean }[]> = {};
  const occupantsBySign: Record<number, { label: string; isLagna?: boolean }[]> = {};
  for (let h = 1; h <= 12; h++) occupantsByHouse[h] = [];
  for (let s = 0; s < 12; s++) occupantsBySign[s] = [];

  const lagnaSignIdx = mode === 'D9' ? calculateNavamshaSign(chart.ascendantDegree).signIndex : chart.ascendantSignIndex;
  const lagnaHouse = mode === 'Chandra' ? ((chart.ascendantSignIndex - baseSignIdx + 12) % 12) + 1 : 1;
  if (!noLagna) {
    occupantsByHouse[lagnaHouse].push({ label: abbr.Lagna, isLagna: true });
    occupantsBySign[lagnaSignIdx].push({ label: abbr.Lagna, isLagna: true });
  }

  for (const pName of PLANET_ORDER) {
    const pos = chart.planets[pName];
    const pSignIdx = mode === 'D9' ? calculateNavamshaSign(pos.longitude).signIndex : pos.signIndex;
    const h = ((pSignIdx - baseSignIdx + 12) % 12) + 1;
    const lbl = abbr[pName] + (pos.isRetrograde ? '*' : '');
    occupantsByHouse[h].push({ label: lbl });
    occupantsBySign[pSignIdx].push({ label: lbl });
  }

  const borderCol = dark
    ? accent === 'sky' ? '#38bdf8' : '#f472b6'
    : accent === 'sky' ? '#0369a1' : '#be185d';
  const cellBg = dark ? 'rgba(15, 23, 42, 0.82)' : '#fffdf8';
  const house1Bg = dark
    ? accent === 'sky' ? 'rgba(56, 189, 248, 0.16)' : 'rgba(244, 114, 182, 0.16)'
    : accent === 'sky' ? '#e0f2fe' : '#fce7f3';
  const centerBg = dark
    ? accent === 'sky' ? 'rgba(14, 116, 144, 0.28)' : 'rgba(157, 23, 77, 0.28)'
    : accent === 'sky' ? '#eff6ff' : '#fdf2f8';
  const metaInk = dark
    ? accent === 'sky' ? '#7dd3fc' : '#f9a8d4'
    : accent === 'sky' ? '#075985' : '#9d174d';
  const lagnaInk = dark ? '#fbbf24' : '#991b1b';
  const bodyInk = dark ? '#f8fafc' : '#1c1917';
  const subInk = dark ? '#cbd5e1' : '#57534e';

  const modeBadge = milanChartBadge(mode, noLagna, langKey);

  const W = 336;
  const H = 196;

  if (chartStyle === 'south') {
    const cellW = W / 4;
    const cellH = H / 4;
    return (
      <div data-milan-chart-style="south">
        <svg viewBox={`0 0 ${W} ${H}`} className={`w-full h-auto ${maxHeightClass}`}>
          <rect x="1" y="1" width={W - 2} height={H - 2} rx="5" fill={cellBg} stroke={borderCol} strokeWidth="2" />
          {SOUTH_FIXED_CELLS.map(({ signIdx, col, row }) => {
            const x = col * cellW;
            const y = row * cellH;
            const isBase = signIdx === baseSignIdx;
            const occ = occupantsBySign[signIdx];
            const rows = [occ.slice(0, 3), occ.slice(3, 6), occ.slice(6)].filter(r => r.length > 0);
            const hNum = ((signIdx - baseSignIdx + 12) % 12) + 1;
            return (
              <g key={signIdx}>
                <rect
                  x={x}
                  y={y}
                  width={cellW}
                  height={cellH}
                  fill={isBase ? house1Bg : cellBg}
                  stroke={borderCol}
                  strokeOpacity="0.6"
                  strokeWidth="0.9"
                />
                <text x={x + 4} y={y + 11.5} fontSize="7.6" fontWeight="800" fill={metaInk}>
                  {rashiShort[signIdx]} ({formatNumber(hNum)})
                </text>
                <line x1={x + 3} y1={y + 14.5} x2={x + cellW - 3} y2={y + 14.5} stroke={borderCol} strokeOpacity="0.22" strokeWidth="0.6" />
                {rows.length > 0 ? (
                  rows.map((rowItems, rIdx) => (
                    <text
                      key={rIdx}
                      x={x + cellW / 2}
                      y={y + 25.5 + rIdx * 10}
                      fontSize={rows.length >= 3 ? '8.1' : '8.8'}
                      fontWeight="800"
                      fill={bodyInk}
                      textAnchor="middle"
                    >
                      {rowItems.map((item, idx) => (
                        <tspan key={idx} fill={item.isLagna ? lagnaInk : bodyInk} fontWeight={item.isLagna ? '900' : '800'}>
                          {idx > 0 ? ' · ' : ''}
                          {item.label}
                        </tspan>
                      ))}
                    </text>
                  ))
                ) : (
                  <text x={x + cellW / 2} y={y + 33} fontSize="9.5" fill={subInk} opacity="0.4" textAnchor="middle">—</text>
                )}
              </g>
            );
          })}
          <rect x={cellW} y={cellH} width={cellW * 2} height={cellH * 2} fill={centerBg} stroke={borderCol} strokeWidth="1.5" />
          <text x={W / 2} y={H / 2 - 14} fontSize="8.8" fontWeight="900" fill={metaInk} textAnchor="middle">{modeBadge}</text>
          <text x={W / 2} y={H / 2 + 2} fontSize="12" fontWeight="900" fill={bodyInk} textAnchor="middle">{title.slice(0, 18)}</text>
          <text x={W / 2} y={H / 2 + 17} fontSize="8.5" fontWeight="700" fill={subInk} textAnchor="middle">
            {rashiShort[baseSignIdx]}{subtitle ? ` • ${subtitle}` : ''}
          </text>
        </svg>
      </div>
    );
  }

  // North-Indian Diamond Chart (chartStyle === 'north')
  const northCenters: { x: number; y: number }[] = [
    { x: W * 0.50, y: H * 0.24 }, // H1
    { x: W * 0.25, y: H * 0.12 }, // H2
    { x: W * 0.11, y: H * 0.26 }, // H3
    { x: W * 0.25, y: H * 0.50 }, // H4
    { x: W * 0.11, y: H * 0.74 }, // H5
    { x: W * 0.25, y: H * 0.88 }, // H6
    { x: W * 0.50, y: H * 0.76 }, // H7
    { x: W * 0.75, y: H * 0.88 }, // H8
    { x: W * 0.89, y: H * 0.74 }, // H9
    { x: W * 0.75, y: H * 0.50 }, // H10
    { x: W * 0.89, y: H * 0.26 }, // H11
    { x: W * 0.75, y: H * 0.12 }, // H12
  ];

  return (
    <div data-milan-chart-style="north">
      <div className="flex items-center justify-between text-[9px] font-extrabold mb-0.5 px-0.5" style={{ color: metaInk }}>
        <span>{title.slice(0, 20)}{subtitle ? ` • ${subtitle}` : ''}</span>
        <span>{modeBadge} • {rashiShort[baseSignIdx]}</span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className={`w-full h-auto ${maxHeightClass}`}>
        <rect x="1.5" y="1.5" width={W - 3} height={H - 3} rx="5" fill={cellBg} stroke={borderCol} strokeWidth="2" />
        <polygon points={`${W / 2},2 2,${H / 2} ${W / 2},${H - 2} ${W - 2},${H / 2}`} fill={house1Bg} fillOpacity="0.35" stroke={borderCol} strokeWidth="1.5" />
        <line x1="2" y1="2" x2={W - 2} y2={H - 2} stroke={borderCol} strokeWidth="1.2" strokeOpacity="0.85" />
        <line x1={W - 2} y1="2" x2="2" y2={H - 2} stroke={borderCol} strokeWidth="1.2" strokeOpacity="0.85" />
        {northCenters.map((pt, idx) => {
          const house = idx + 1;
          const signNum = ((baseSignIdx + idx) % 12) + 1;
          const occ = occupantsByHouse[house].filter(it => !(house === 1 && it.isLagna && mode !== 'Chandra'));
          const lines = [occ.slice(0, 3).map(o => o.label).join(' '), occ.slice(3).map(o => o.label).join(' ')].filter(Boolean);
          const baseY = pt.y - (lines.length > 1 ? 4 : 0);
          return (
            <g key={house}>
              <text
                x={pt.x}
                y={baseY - 4}
                fontSize={house === 1 ? '8.5' : '7.6'}
                fontWeight="900"
                fill={house === 1 ? lagnaInk : metaInk}
                textAnchor="middle"
              >
                {formatNumber(signNum)}
              </text>
              {lines.map((ln, lIdx) => (
                <text
                  key={lIdx}
                  x={pt.x}
                  y={baseY + 6.5 + lIdx * 9}
                  fontSize="8.2"
                  fontWeight="800"
                  fill={bodyInk}
                  textAnchor="middle"
                >
                  {ln}
                </text>
              ))}
            </g>
          );
        })}
      </svg>
    </div>
  );
};

/**
 * The sheets of the marriage match PDF: short report (1 page), love report (2), match book (4).
 */
export const MilanPrintSheet: React.FC<Props> = ({
  result,
  groomLagna,
  brideLagna,
  groomBirth,
  brideBirth,
  groomCity,
  brideCity,
  groomCoordinates,
  brideCoordinates,
  groomChart,
  brideChart,
  activePageFilter = 0,
  previewMode = false,
  pdfTheme = 'sindoor_gold',
  edition = 'grantha_4p',
  chartStyle = 'east',
  watermark = false,
  access,
}) => {
  const { language, formatNumber, tNakshatra, tRashi, tGraha, tVerdict } = useI18n();
  const langKey = (language === 'or' || language === 'hi' ? language : 'en') as 'en' | 'hi' | 'or';
  const pick = (o: { en: string; hi: string; or: string }) => formatNumber(o[langKey] || o.en);
  const genDate = formatNumber(new Date().toLocaleDateString('en-GB'));
  const pct = result.percentage;
  const doshaLeft = result.doshaChecks.filter(d => d.active && !d.cancelled).length;
  const doshaUnsure = result.doshaChecks.filter(d => d.unsure && d.key !== 'gotra').length;
  const totalPageCount = edition === 'summary_1p' ? 1 : edition === 'love_2p' ? 2 : 4;
  const isOdishaPrint = /odisha|orissa|puri|bhubaneswar|cuttack|ଓଡ଼ିଶା|ପୁରୀ|ଭୁବନେଶ୍ୱର/i.test(
    `${groomCity || ''} ${brideCity || ''}`
  );
  const sheetRef = useRef<HTMLDivElement>(null);

  // Auto-fit each A4 page cleanly so long custom names/cities or notes never clip or spill
  useIsomorphicLayoutEffect(() => {
    const root = sheetRef.current;
    if (!root) return;
    fitMilanPages(Array.from(root.querySelectorAll<HTMLElement>('.milan-sheet-page:not(.milan-sheet-cover)')));
  }, [result, langKey, activePageFilter, previewMode]);

  const statusLabel = (s: string) => {
    if (s === 'auspicious') return langKey === 'or' ? 'ଶୁଭ' : langKey === 'hi' ? 'शुभ' : 'Auspicious';
    if (s === 'good') return langKey === 'or' ? 'ଠିକ୍' : langKey === 'hi' ? 'ठीक' : 'Good';
    if (s === 'mixed') return langKey === 'or' ? 'ମଧ୍ୟମ' : langKey === 'hi' ? 'मध्यम' : 'Average';
    return langKey === 'or' ? 'ଦୋଷ' : langKey === 'hi' ? 'दोष' : 'Dosha';
  };

  const statusBadgeClass = (s: string) => {
    if (s === 'auspicious') return 'status-badge badge-auspicious';
    if (s === 'good') return 'status-badge badge-good';
    if (s === 'mixed') return 'status-badge badge-mixed';
    return 'status-badge badge-dosha';
  };

  /** With a birth time not known the gun is a range: then no percent and no verdict word. */
  const varies = gunVaries(result);
  const gun = gunText(result);
  const verdictText = varies ? gunVariesLabel(langKey) : tVerdict(result.verdict);
  const plainNote = plainScoreNote(result, langKey);
  const lagnaTitle = (label: string, unsure?: boolean) =>
    unsure ? label : `${langKey === 'or' ? 'ଲଗ୍ନ' : langKey === 'hi' ? 'लग्न' : 'Lagna'}: ${label}`;

  const notChecked = langKey === 'or' ? 'ଯାଞ୍ଚ ହୋଇନାହିଁ' : langKey === 'hi' ? 'जाँचा नहीं' : 'Not checked';

  const overallStatus = varies ? 'mixed' :
    result.totalScore >= 28 ? 'auspicious' : result.totalScore >= 21 ? 'good' : result.totalScore >= 18 ? 'mixed' : 'dosha';

  const verdictPalette =
    result.verdict === 'Excellent'
      ? { bg: '#ecfdf5', border: '#10b981', text: '#047857', label: '#065f46' }
      : result.verdict === 'Very Good'
      ? { bg: '#eff6ff', border: '#0284c7', text: '#0369a1', label: '#075985' }
      : result.verdict === 'Average'
      ? { bg: '#fffbeb', border: '#d97706', text: '#b45309', label: '#92400e' }
      : { bg: '#fef2f2', border: '#dc2626', text: '#b91c1c', label: '#991b1b' };

  const manglikLabel = (summary?: AdvancedMilanResult['groomSummary']) => {
    if (!summary) return '—';
    if (summary.manglikUnsure) {
      return langKey === 'or' ? 'ମାଙ୍ଗଳିକ: ନିଶ୍ଚିତ ନୁହେଁ (ଜନ୍ମ ସମୟ ଜଣା ନାହିଁ)' : langKey === 'hi' ? 'मांगलिक: पक्का नहीं (जन्म समय पता नहीं)' : 'Manglik: not sure (birth time not known)';
    }
    if (!summary.manglikActive) {
      return langKey === 'or' ? 'ଅମାଙ୍ଗଳିକ (ଶୁଭ)' : langKey === 'hi' ? 'अमांगलिक (शुभ)' : 'Non-Manglik (Clear)';
    }
    if (summary.manglikCancelled) {
      return langKey === 'or' ? 'ମାଙ୍ଗଳିକ ଭଙ୍ଗ (ଶୁଭ)' : langKey === 'hi' ? 'मांगलिक भंग (शुभ)' : 'Manglik (Cancelled)';
    }
    const sevMap: Record<string, { or: string; hi: string; en: string }> = {
      High: { or: 'ଉଚ୍ଚ', hi: 'उच्च', en: 'High' },
      Moderate: { or: 'ମଧ୍ୟମ', hi: 'मध्यम', en: 'Moderate' },
      Medium: { or: 'ମଧ୍ୟମ', hi: 'मध्यम', en: 'Medium' },
      Mild: { or: 'ମୃଦୁ', hi: 'सौम्य', en: 'Mild' },
      Low: { or: 'ସ୍ୱଳ୍ପ', hi: 'अल्प', en: 'Low' },
    };
    const sTxt = sevMap[summary.manglikSeverity]?.[langKey] || summary.manglikSeverity;
    return langKey === 'or' ? `ମାଙ୍ଗଳିକ (${sTxt})` : langKey === 'hi' ? `मांगलिक (${sTxt})` : `Manglik (${sTxt})`;
  };

  const gotraUnsure = Boolean(result.doshaChecks.find(d => d.key === 'gotra')?.unsure);
  const gotraGroomDisplay = result.gotra.gotraGroomI18n ? pick(result.gotra.gotraGroomI18n) : result.gotra.gotraGroom;
  const gotraBrideDisplay = result.gotra.gotraBrideI18n ? pick(result.gotra.gotraBrideI18n) : result.gotra.gotraBride;
  const taraGroomDisplay = result.taraTiming.taraGroomI18n ? pick(result.taraTiming.taraGroomI18n) : result.taraTiming.taraGroomFromBride;
  const taraBrideDisplay = result.taraTiming.taraBrideI18n ? pick(result.taraTiming.taraBrideI18n) : result.taraTiming.taraBrideFromGroom;
  const groomPlanets = result.groomSummary?.planets || [];
  const bridePlanets = result.brideSummary?.planets || [];
  const upcomingDates = (result.muhurta.upcomingVivahaDates || []).slice(0, edition === 'love_2p' ? 6 : 10);

  const runningBanner = (pageNum: number) => (
    <div
      className="milan-running-banner"
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        background: 'linear-gradient(90deg, #7c1d18 0%, #9a2a16 50%, #b45309 100%)',
        color: '#fffbeb',
        borderRadius: '5px',
        padding: '4px 10px 6px 10px',
        marginBottom: '6px',
        fontSize: '9.2px',
        fontWeight: 800,
        border: '1px solid #d97706',
      }}
    >
      <span style={{ color: '#fde68a' }}>
        ✦ {result.groomName} ♡ {result.brideName}
      </span>
      <span style={{ color: '#ffffff' }}>
        {formatNumber(gun)}/{formatNumber(36)} {langKey === 'or' ? 'ଗୁଣ' : langKey === 'hi' ? 'गुण' : 'Guna'} •{' '}
        {varies ? '' : `${formatNumber(pct)}% • `}{verdictText}
      </span>
      <span
        style={{
          background: 'rgba(255,255,255,0.16)',
          color: '#fef3c7',
          padding: '1px 7px 3px 7px',
          borderRadius: '999px',
          fontSize: '8.5px',
        }}
      >
        {langKey === 'or' ? `ପୃଷ୍ଠା ${formatNumber(pageNum)} / ${formatNumber(totalPageCount)}` : langKey === 'hi' ? `पृष्ठ ${formatNumber(pageNum)} / ${formatNumber(totalPageCount)}` : `Page ${pageNum} / ${totalPageCount}`}
      </span>
    </div>
  );

  useCommerce();
  const acharyaBrand = entitlementService.getActiveAcharyaBranding('milan', access);
  const acharyaQrTarget = acharyaBrand
    ? resolveSmartQrTarget(acharyaBrand.qrLink, acharyaBrand.phone)
    : '';

  const sealFooter = (pageNum: number) => (
    <div className="footer-seal" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px', flexWrap: 'wrap' }}>
      <span>
        ✦ {acharyaBrand
          ? [acharyaBrand.studioName, acharyaBrand.astrologerName, acharyaBrand.phone].filter(Boolean).join(' • ')
          : langKey === 'or'
          ? 'ବିବାହ ମେଳକ'
          : langKey === 'hi'
          ? 'विवाह मिलान'
          : 'Marriage match'} •{' '}
        {langKey === 'or' ? 'ଲାହିରି ଅୟନାଂଶରେ ଗଣନା' : langKey === 'hi' ? 'लाहिरी अयनांश से गणना' : 'computed with the Lahiri ayanamsha'}
      </span>
      <DivyaJyotiCoBrandStamp language={langKey} compact />
      <span>
        {langKey === 'or' ? `ପୃଷ୍ଠା ${formatNumber(pageNum)} / ${formatNumber(totalPageCount)}` : langKey === 'hi' ? `पृष्ठ ${formatNumber(pageNum)} / ${formatNumber(totalPageCount)}` : `Page ${pageNum} / ${totalPageCount}`} ✦
      </span>
    </div>
  );

  const shortRashi = (canonicalSign: string) => {
    const idx = ZODIAC_SIGNS.indexOf(canonicalSign as any);
    return idx >= 0 ? RASHI_SHORT[langKey][idx] : tRashi(canonicalSign);
  };

  const kootaBarColor = (s: string) =>
    s === 'auspicious' ? '#059669' : s === 'good' ? '#0284c7' : s === 'mixed' ? '#d97706' : '#dc2626';

  const dayPlace = result.muhurta.place ? ` (${pick(result.muhurta.place)})` : '';

  // Moon chart and Navamsha of both: page 4 of the book, page 2 of the love report
  const moonAndD9Charts = (['Chandra', 'D9'] as const).map((mode) => (
      <div key={mode} className="milan-dual-chakra-row">
        {[
          { chart: groomChart, name: result.groomName, accent: 'sky' as const, border: '#0284c7', bg: '#f8fafc', noLagna: result.groomSummary?.manglikUnsure },
          { chart: brideChart, name: result.brideName, accent: 'pink' as const, border: '#db2777', bg: '#fdf2f8', noLagna: result.brideSummary?.manglikUnsure },
        ].map((c) => c.chart && (
          <div key={c.accent} className="milan-chakra-box" style={{ borderColor: c.border, background: c.bg }}>
            <MilanRegionalChakraSvg
              chart={c.chart}
              title={c.name}
              subtitle={
                mode === 'D9'
                  ? langKey === 'or' ? 'ନବାଂଶ (D9)' : langKey === 'hi' ? 'नवांश (D9)' : 'Navamsha (D9)'
                  : langKey === 'or' ? 'ଚନ୍ଦ୍ର କୁଣ୍ଡଳୀ' : langKey === 'hi' ? 'चंद्र कुण्डली' : 'Moon chart'
              }
              mode={mode}
              chartStyle={chartStyle}
              dark={false}
              accent={c.accent}
              maxHeightClass="max-h-[170px]"
              noLagna={c.noLagna}
            />
          </div>
        ))}
      </div>
    ));

  const doshaTable = (
    <table className="milan-table">
      <thead>
        <tr>
          <th style={{ width: '19%' }}>{langKey === 'or' ? 'ଦୋଷ' : langKey === 'hi' ? 'दोष' : 'Dosha'}</th>
          <th style={{ width: '19%', textAlign: 'center' }}>{langKey === 'or' ? 'ସ୍ଥିତି' : langKey === 'hi' ? 'स्थिति' : 'Status'}</th>
          <th style={{ width: '40%' }}>{langKey === 'or' ? 'କାରଣ ଓ ଖଣ୍ଡନ ବିଚାର' : langKey === 'hi' ? 'कारण व परिहार विवरण' : 'Explanation'}</th>
          <th style={{ width: '22%' }}>{langKey === 'or' ? 'ପ୍ରତିକାର' : langKey === 'hi' ? 'उपाय' : 'Remedy'}</th>
        </tr>
      </thead>
      <tbody>
        {result.doshaChecks.map(d => {
          const ok = !d.active || d.cancelled;
          const rowBg = d.unsure ? '#f5f5f4' : ok ? '#f0fdf4' : '#fef2f2';
          return (
            <tr key={d.key}>
              <td className="font-bold" style={{ background: rowBg, color: d.unsure ? '#44403c' : ok ? '#065f46' : '#991b1b' }}>{pick(d.label)}</td>
              <td style={{ textAlign: 'center', background: rowBg }}>
                <span className={d.unsure ? 'status-badge' : ok ? 'status-badge badge-auspicious' : 'status-badge badge-dosha'}>
                  {d.unsure
                    ? d.key === 'gotra'
                      ? notChecked
                      : langKey === 'or' ? 'ନିଶ୍ଚିତ ନୁହେଁ' : langKey === 'hi' ? 'पक्का नहीं' : 'Not sure'
                    : ok
                    ? d.cancelled
                      ? langKey === 'or' ? 'ଖଣ୍ଡିତ (ଶୁଭ)' : langKey === 'hi' ? 'परिहार (शुभ)' : 'Cancelled (OK)'
                      : langKey === 'or' ? 'ଦୋଷମୁକ୍ତ (ଶୁଭ)' : langKey === 'hi' ? 'दोषमुक्त (शुभ)' : 'Clear'
                    : langKey === 'or' ? 'ସକ୍ରିୟ — ଉପାୟ' : langKey === 'hi' ? 'सक्रिय — उपाय' : 'Active'}
                </span>
              </td>
              <td style={{ background: rowBg }}>{pick(d.note)}</td>
              <td style={{ background: rowBg }}>{d.remedy && !ok ? pick(d.remedy) : '—'}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );

  /** Where Mars stands in both charts: what the Manglik check looks at. */
  const marsTable = groomChart && brideChart && (
    <table className="milan-table" data-testid="milan-mars-table">
      <thead>
        <tr>
          <th style={{ width: '22%' }}>{langKey === 'or' ? 'ମଙ୍ଗଳଙ୍କ ସ୍ଥାନ' : langKey === 'hi' ? 'मंगल का स्थान' : 'Place of Mars'}</th>
          <th>{langKey === 'or' ? 'ରାଶି' : langKey === 'hi' ? 'राशि' : 'Sign'}</th>
          <th>{langKey === 'or' ? 'ଲଗ୍ନରୁ ଭାବ' : langKey === 'hi' ? 'लग्न से भाव' : 'House from Lagna'}</th>
          <th>{langKey === 'or' ? 'ଚନ୍ଦ୍ରରୁ ଭାବ' : langKey === 'hi' ? 'चंद्र से भाव' : 'House from Moon'}</th>
          <th>{langKey === 'or' ? 'ଗୁରୁଙ୍କ ରାଶି' : langKey === 'hi' ? 'गुरु की राशि' : 'Sign of Jupiter'}</th>
        </tr>
      </thead>
      <tbody>
        {[
          { name: result.groomName, chart: groomChart, unsure: result.groomSummary?.manglikUnsure },
          { name: result.brideName, chart: brideChart, unsure: result.brideSummary?.manglikUnsure },
        ].map((c, i) => (
          <tr key={i}>
            <td className="font-bold bg-amber-50/40">{c.name}</td>
            <td>{tRashi(c.chart.planets.Mangala.sign)}</td>
            <td>{c.unsure ? '—' : formatNumber(c.chart.planets.Mangala.house)}</td>
            <td>{c.unsure ? '—' : formatNumber(((c.chart.planets.Mangala.signIndex - c.chart.planets.Chandra.signIndex + 12) % 12) + 1)}</td>
            <td>{tRashi(c.chart.planets.Guru.sign)}</td>
          </tr>
        ))}
        <tr>
          <td colSpan={5}>
            {langKey === 'or'
              ? 'ଲଗ୍ନ ବା ଚନ୍ଦ୍ରରୁ ୧, ୨, ୪, ୭, ୮ ବା ୧୨ ଭାବରେ ମଙ୍ଗଳ ଥିଲେ ମାଙ୍ଗଳିକ। ମଙ୍ଗଳ ନିଜ ବା ଉଚ୍ଚ ରାଶିରେ ଥିଲେ, କିମ୍ବା ଗୁରୁ ସାଥିରେ ଥିଲେ ବା ଦେଖୁଥିଲେ, ପରମ୍ପରାରେ ଏହା କଟିଯାଏ।'
              : langKey === 'hi'
              ? 'लग्न या चंद्र से १, २, ४, ७, ८ या १२ भाव में मंगल हो तो मांगलिक। मंगल अपनी या उच्च राशि में हो, या गुरु साथ हों या देखते हों, तो परंपरा में यह कट जाता है।'
              : 'Manglik: Mars in house 1, 2, 4, 7, 8 or 12 from the Lagna or the Moon. By tradition it is cancelled when Mars is in its own or exalted sign, or Jupiter is with it or aspects it.'}
          </td>
        </tr>
      </tbody>
    </table>
  );

  /** The running Vimshottari dasha of both: dates only, no judgement of the match by them. */
  const dashaTable = groomChart && brideChart && (
    <table className="milan-table" data-testid="milan-dasha-table">
      <thead>
        <tr>
          <th style={{ width: '22%' }}>{langKey === 'or' ? 'ନାମ' : langKey === 'hi' ? 'नाम' : 'Name'}</th>
          <th>{langKey === 'or' ? 'ମହାଦଶା' : langKey === 'hi' ? 'महादशा' : 'Mahadasha'}</th>
          <th>{langKey === 'or' ? 'ଅନ୍ତର୍ଦ୍ଦଶା' : langKey === 'hi' ? 'अंतर्दशा' : 'Antardasha'}</th>
          <th>{langKey === 'or' ? 'ପରବର୍ତ୍ତୀ ମହାଦଶା' : langKey === 'hi' ? 'अगली महादशा' : 'Next Mahadasha'}</th>
        </tr>
      </thead>
      <tbody>
        {[
          { name: result.groomName, chart: groomChart, unsure: result.groomSummary?.manglikUnsure },
          { name: result.brideName, chart: brideChart, unsure: result.brideSummary?.manglikUnsure },
        ].map((c, i) => {
          const run = c.chart.currentDasha;
          const at = c.chart.dashas.findIndex((d) => d.planet === run.mahadasha && d.startDate <= run.startDate && d.endDate >= run.endDate);
          const maha = c.chart.dashas[at];
          const next = c.chart.dashas[at + 1];
          const until = (iso: string) => {
            const d = formatNumber(dateText(iso.slice(0, 10), langKey));
            return langKey === 'or' ? `${d} ପର୍ଯ୍ୟନ୍ତ` : langKey === 'hi' ? `${d} तक` : `until ${d}`;
          };
          return (
            <tr key={i}>
              <td className="font-bold bg-amber-50/40">{c.name}</td>
              {c.unsure || !maha ? (
                <td colSpan={3}>
                  {langKey === 'or' ? 'ଜନ୍ମ ସମୟ ବିନା ଦଶାର ତାରିଖ ନିଶ୍ଚିତ ନୁହେଁ।' : langKey === 'hi' ? 'जन्म समय के बिना दशा की तारीखें पक्की नहीं।' : 'Without the birth time the dates of the dasha are not sure.'}
                </td>
              ) : (
                <>
                  <td><b>{tGraha(run.mahadasha).split(' ')[0]}</b> • {until(maha.endDate)}</td>
                  <td><b>{tGraha(run.antardasha).split(' ')[0]}</b> • {until(run.endDate)}</td>
                  <td>{next ? tGraha(next.planet).split(' ')[0] : '—'}</td>
                </>
              )}
            </tr>
          );
        })}
      </tbody>
    </table>
  );

  /** Ruled lines to write on after the talk with the priest, when the page has the room. */
  const notesBox = (result.shastricUpayaPlan?.items.length ?? 0) <= 2 && (
    <div style={{ border: '1px solid #fcd34d', borderRadius: 6, padding: '6px 10px 10px', margin: '6px 0', background: '#fffdf5' }} data-testid="milan-notes-lines">
      <div style={{ fontSize: '9.2px', fontWeight: 900, color: '#7c2d12' }}>
        {langKey === 'or' ? 'ପଣ୍ଡିତଙ୍କ ସହ ସ୍ଥିର କଥା (ହାତରେ ଲେଖନ୍ତୁ)' : langKey === 'hi' ? 'पंडित जी के साथ तय बातें (हाथ से लिखें)' : 'Settled with the priest (write by hand)'}
      </div>
      {[
        langKey === 'or' ? 'ବିବାହ ତାରିଖ ଓ ଲଗ୍ନ' : langKey === 'hi' ? 'विवाह की तारीख और लग्न' : 'Wedding date and Lagna',
        langKey === 'or' ? 'ପୂଜା ଓ ବିଧି' : langKey === 'hi' ? 'पूजा और विधि' : 'Puja and rites',
        langKey === 'or' ? 'ଅନ୍ୟ କଥା' : langKey === 'hi' ? 'अन्य बातें' : 'Other notes',
      ].map((label) => (
        <div key={label} style={{ borderBottom: '1px solid #d6b98a', fontSize: '8.4px', color: '#78350f', paddingTop: 13, paddingBottom: 3 }}>{label}:</div>
      ))}
    </div>
  );

  const disclaimerBox = (
    <div className="book-disclaimer" data-disclaimer="jyotish" style={{ marginTop: '4px', padding: '4px 7px', fontSize: '7.6px', lineHeight: 1.32 }}>
      <b>
        {langKey === 'or'
          ? 'ସୂଚନା:'
          : langKey === 'hi'
          ? 'सूचना:'
          : 'Please note:'}
      </b>{' '}
      {langKey === 'or'
        ? 'ଏହି ଯୋତକ ମେଳକ ରିପୋର୍ଟ ଲାହିରି ଅୟନାଂଶ ଓ ଅଷ୍ଟକୂଟ ଗଣନା ଉପରେ ଆଧାରିତ। ଏହା କେବଳ ଶିକ୍ଷାଗତ, ଆଧ୍ୟାତ୍ମିକ ଓ ସାଂସ୍କୃତିକ ମାର୍ଗଦର୍ଶନ ନିମନ୍ତେ ଉଦ୍ଦିଷ୍ଟ — ଚିକିତ୍ସା, ଆଇନଗତ କିମ୍ବା ବ୍ୟକ୍ତିଗତ ନିଷ୍ପତ୍ତିର ବିକଳ୍ପ ନୁହେଁ।'
        : langKey === 'hi'
        ? 'यह गुण-मिलान रिपोर्ट लाहिरी अयनांश व अष्टकूट गणना पर आधारित है। यह केवल शैक्षणिक, आध्यात्मिक व सांस्कृतिक मार्गदर्शन हेतु है — चिकित्सा, कानूनी या व्यक्तिगत निर्णय का विकल्प नहीं है।'
        : 'This compatibility report is worked out with the Lahiri ayanamsha and the Ashtakoota rules, for educational, spiritual, and cultural guidance only; it does not substitute medical, legal, or personal counseling.'}
    </div>
  );

  return (
    <div
      ref={sheetRef}
      data-milan-theme={pdfTheme}
      data-milan-edition={edition}
      className={`milan-report-sheet vedic-book kundali-print-sheet bg-white text-black ${previewMode ? 'milan-preview-mode' : ''}`}
      style={{
        fontFamily:
          langKey === 'or'
            ? "'Noto Sans Oriya', sans-serif"
            : langKey === 'hi'
            ? "'Noto Sans Devanagari', sans-serif"
            : "'Outfit', 'Noto Sans Oriya', sans-serif",
      }}
    >
      {/* ================= FRONT COVER (not numbered, never scaled) ================= */}
      <div className={`milan-sheet-page milan-sheet-cover ${activePageFilter !== 0 && activePageFilter !== 1 ? 'milan-page-screen-hidden' : ''}`} style={{ padding: 0 }}>
        <MilanPdfCover
          result={result}
          language={langKey}
          theme={pdfTheme}
          edition={edition}
          formatNumber={(v) => formatNumber(String(v))}
          kootaName={(k) => k.name[langKey] || k.name.en}
          rashi={(sign) => tRashi(sign)}
          nakshatra={(n) => tNakshatra(n)}
          verdict={verdictText}
          invocation={
            isOdishaPrint
              ? langKey === 'or' ? '॥ ଶ୍ରୀ ଗଣେଶାୟ ନମଃ ॥ ॥ ଶ୍ରୀଜଗନ୍ନାଥାୟ ନମଃ ॥' : langKey === 'hi' ? '॥ श्री गणेशाय नमः ॥ ॥ श्री जगन्नाथाय नमः ॥' : '॥ SRI GANESHAYA NAMAH ॥ ॥ SRI JAGANNATHAYA NAMAH ॥'
              : langKey === 'or' ? '॥ ଶ୍ରୀ ଗଣେଶାୟ ନମଃ ॥' : langKey === 'hi' ? '॥ श्री गणेशाय नमः ॥' : '॥ SRI GANESHAYA NAMAH ॥'
          }
          logoUrl={acharyaBrand?.logoDataUrl || acharyaBrand?.photoDataUrl || brandLogoUrl}
          brand={acharyaBrand ? { name: acharyaBrand.studioName.trim(), line: [acharyaBrand.astrologerName, acharyaBrand.phone].map((s) => s.trim()).filter(Boolean).join(' · ') } : null}
          groomLine={[groomBirth, groomCity].filter(Boolean).join(' · ')}
          brideLine={[brideBirth, brideCity].filter(Boolean).join(' · ')}
          madeOn={genDate}
        />
      </div>

      {/* ================= PAGE 1: ROYAL COVER BANNER + PROFILES + DUAL KUNDALIS + 8-KOOTA ================= */}
      <div className={`milan-sheet-page milan-sheet-page-1 ${activePageFilter !== 0 && activePageFilter !== 1 ? 'milan-page-screen-hidden' : ''}`}>
        <div className="milan-page-border-frame">
          <RoyalCornerOrnament pos="tl" />
          <RoyalCornerOrnament pos="tr" />
          <RoyalCornerOrnament pos="bl" />
          <RoyalCornerOrnament pos="br" />
          <div className="milan-page-content-fit">
              {/* Illuminated Royal Crimson & 24K Gold Grantha Header */}
              <div
                className="milan-header-box"
                style={{
                  background: 'linear-gradient(135deg, #6b1414 0%, #8e1e19 42%, #b45309 100%)',
                  border: '2px solid #d97706',
                  borderRadius: '8px',
                  padding: '8px 14px 10px 14px',
                  marginBottom: '7px',
                  boxShadow: '0 3px 10px rgba(107, 20, 20, 0.22)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
                    <RashiEmblem sign={result.groomMoon.sign} size={38} variant="print" />
                    <div
                      style={{
                        width: '44px',
                        height: '44px',
                        borderRadius: '9999px',
                        overflow: 'hidden',
                        border: '2px solid #fde68a',
                        boxShadow: '0 2px 8px rgba(0, 0, 0, 0.35)',
                        flexShrink: 0,
                        background: '#451a03',
                      }}
                    >
                      <img
                        src={acharyaBrand?.logoDataUrl || brandLogoUrl}
                        alt=""
                        width={44}
                        height={44}
                        loading="eager"
                        decoding="sync"
                        style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                      />
                    </div>
                  </div>

                  <div style={{ flex: 1, textAlign: 'center' }}>
                    <div style={{ fontSize: '9px', fontWeight: 800, color: '#fde68a', letterSpacing: '0.04em' }}>
                      {isOdishaPrint
                        ? langKey === 'or'
                          ? '॥ ଶ୍ରୀ ଗଣେଶାୟ ନମଃ ॥ ॥ ଶ୍ରୀଜଗନ୍ନାଥାୟ ନମଃ ॥'
                          : langKey === 'hi'
                          ? '॥ श्री गणेशाय नमः ॥ ॥ श्री जगन्नाथाय नमः ॥'
                          : '॥ SRI GANESHAYA NAMAH ॥ ॥ SRI JAGANNATHAYA NAMAH ॥'
                        : langKey === 'or'
                        ? '॥ ଶ୍ରୀ ଗଣେଶାୟ ନମଃ ॥ ॥ ଶ୍ରୀ ଲକ୍ଷ୍ମୀ-ନାରାୟଣାୟ ନମଃ ॥'
                        : langKey === 'hi'
                        ? '॥ श्री गणेशाय नमः ॥ ॥ श्री लक्ष्मी-नारायणाय नमः ॥'
                        : '॥ SRI GANESHAYA NAMAH ॥ ॥ SRI LAKSHMI-NARAYANAYA NAMAH ॥'}
                    </div>
                    <h1 style={{ fontSize: '15px', fontWeight: 900, color: '#ffffff', marginTop: '2px', lineHeight: 1.25 }}>
                      {acharyaBrand?.studioName
                        ? acharyaBrand.studioName
                        : edition === 'love_2p'
                        ? langKey === 'or'
                          ? 'ପ୍ରେମ ବିବାହ ଗୁଣ ମେଳକ ବିବରଣୀ'
                          : langKey === 'hi'
                          ? 'प्रेम विवाह गुण मिलान रिपोर्ट'
                          : 'Love Marriage Guna Match Report'
                        : langKey === 'or'
                        ? `କୁଣ୍ଡଳୀ ଯୋଟକ ମେଳକ ବିବରଣୀ${edition === 'summary_1p' ? '' : ' (ସମ୍ପୂର୍ଣ୍ଣ ଗ୍ରନ୍ଥ)'}`
                        : langKey === 'hi'
                        ? `कुण्डली योटक मिलान विवरण${edition === 'summary_1p' ? '' : ' (संपूर्ण ग्रंथ)'}`
                        : edition === 'summary_1p' ? 'Kundali Match Summary' : 'Kundali Match Book'}
                    </h1>
                    {acharyaBrand && (acharyaBrand.astrologerName || acharyaBrand.phone || acharyaBrand.address) && (
                      <div style={{ fontSize: '8.8px', fontWeight: 700, color: '#fde68a', marginTop: '1px' }}>
                        {[acharyaBrand.astrologerName, acharyaBrand.address, acharyaBrand.phone].filter(Boolean).join(' • ')}
                      </div>
                    )}
                    <div
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '8px',
                        marginTop: '4px',
                        background: 'rgba(255, 251, 235, 0.14)',
                        border: '1px solid rgba(253, 230, 138, 0.45)',
                        borderRadius: '999px',
                        padding: '2px 14px 4px 14px',
                        fontSize: '12px',
                        fontWeight: 900,
                        color: '#fef3c7',
                      }}
                    >
                      <span>
                        <PartnerDot color="#38bdf8" size={8} />
                        {result.groomName}
                      </span>
                      <span style={{ color: '#fbbf24', fontSize: '11px' }}>✦ ♡ ✦</span>
                      <span>
                        <PartnerDot color="#f472b6" size={8} />
                        {result.brideName}
                      </span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
                    <OfflineQrBadge
                      value={acharyaQrTarget || PLAY_STORE_QR_URL}
                      size={38}
                      caption={
                        acharyaQrTarget
                          ? langKey === 'or' ? 'ସ୍କାନ୍' : langKey === 'hi' ? 'स्कैन' : 'SCAN'
                          : langKey === 'or' ? 'ଆପ୍ ପାଆନ୍ତୁ' : langKey === 'hi' ? 'ऐप पाएं' : 'GET APP'
                      }
                    />
                    <RashiEmblem sign={result.brideMoon.sign} size={38} variant="print" />
                  </div>
                </div>
              </div>

              {/* 4 Vibrant Color-Coded KPI Cards */}
              <div className="milan-score-grid" style={{ marginBottom: '6px' }}>
                <div
                  className="milan-score-card"
                  style={{
                    background: 'linear-gradient(180deg, #fffbeb 0%, #fef3c7 100%)',
                    border: '1.5px solid #d97706',
                    borderTop: '3.5px solid #d97706',
                    padding: '4px 6px 6px 6px',
                  }}
                >
                  <div style={{ fontSize: '8.2px', fontWeight: 800, color: '#92400e', textTransform: 'uppercase' }}>
                    {langKey === 'or' ? '୩୬ ଗୁଣ ମେଳକ' : langKey === 'hi' ? '३६ गुण मिलान' : '36-Guna Ashtakoot'}
                  </div>
                  <div style={{ fontSize: '13.5px', fontWeight: 900, color: '#78350f', marginTop: '1px' }}>
                    {formatNumber(gun)} / {formatNumber(36)}{' '}
                    {!varies && <span style={{ fontSize: '9px', fontWeight: 700, color: '#b45309' }}>({formatNumber(result.percentage)}%)</span>}
                  </div>
                </div>

                <div
                  className="milan-score-card"
                  style={{
                    background: 'linear-gradient(180deg, #eef2ff 0%, #e0e7ff 100%)',
                    border: '1.5px solid #6366f1',
                    borderTop: '3.5px solid #4f46e5',
                    padding: '4px 6px 6px 6px',
                  }}
                >
                  <div style={{ fontSize: '8.2px', fontWeight: 800, color: '#3730a3', textTransform: 'uppercase' }}>
                    {langKey === 'or' ? 'ବାକି ଦୋଷ' : langKey === 'hi' ? 'बाकी दोष' : 'Doshas left'}
                  </div>
                  <div style={{ fontSize: '13.5px', fontWeight: 900, color: '#312e81', marginTop: '1px' }}>
                    {formatNumber(doshaLeft)}{' '}
                    <span style={{ fontSize: '9px', fontWeight: 700, color: '#4338ca' }}>
                      ({doshaUnsure > 0
                        ? langKey === 'or' ? `${formatNumber(doshaUnsure)} ନିଶ୍ଚିତ ନୁହେଁ` : langKey === 'hi' ? `${formatNumber(doshaUnsure)} पक्के नहीं` : `${doshaUnsure} not sure`
                        : langKey === 'or' ? 'ପରିହାର ପରେ' : langKey === 'hi' ? 'परिहार के बाद' : 'after parihar'})
                    </span>
                  </div>
                </div>

                <div
                  className="milan-score-card"
                  style={{
                    background: verdictPalette.bg,
                    border: `1.5px solid ${verdictPalette.border}`,
                    borderTop: `3.5px solid ${verdictPalette.border}`,
                    padding: '4px 6px 6px 6px',
                  }}
                >
                  <div style={{ fontSize: '8.2px', fontWeight: 800, color: verdictPalette.label, textTransform: 'uppercase' }}>
                    {langKey === 'or' ? 'ଗୁଣ ଅନୁସାରେ' : langKey === 'hi' ? 'गुण के अनुसार' : 'By the gun'}
                  </div>
                  <div style={{ fontSize: '11.5px', fontWeight: 900, color: verdictPalette.text, marginTop: '2px', lineHeight: 1.25 }}>
                    {verdictText}
                  </div>
                </div>

                <div
                  className="milan-score-card"
                  style={{
                    background: 'linear-gradient(180deg, #f0fdfa 0%, #ccfbf1 100%)',
                    border: '1.5px solid #0d9488',
                    borderTop: '3.5px solid #0f766e',
                    padding: '4px 6px 6px 6px',
                  }}
                >
                  <div style={{ fontSize: '8.2px', fontWeight: 800, color: '#115e59', textTransform: 'uppercase' }}>
                    {langKey === 'or' ? 'ରିପୋର୍ଟ ତାରିଖ' : langKey === 'hi' ? 'रिपोर्ट की तारीख' : 'Report Date'}
                  </div>
                  <div style={{ fontSize: '11.5px', fontWeight: 900, color: '#134e4a', marginTop: '2px' }}>{genDate}</div>
                </div>
              </div>

              {/* Chapter 1: Birth Profiles & Dual Lagna Chakras */}
              <div className="milan-sec-head milan-sec-head-royal">
                <span>
                  {langKey === 'or'
                    ? 'ଅଧ୍ୟାୟ ୧ — ଜନ୍ମ ବିବରଣୀ ଓ ଲଗ୍ନ ରାଶି ଚକ୍ର'
                    : langKey === 'hi'
                    ? 'अध्याय १ — जन्म विवरण एवं लग्न राशि चक्र'
                    : 'Chapter 1 — Birth details and Lagna charts'}
                </span>
                <span className="milan-sec-sub-light">
                  {langKey === 'or' ? 'ବର ଓ କନ୍ୟା ତୁଳନା' : langKey === 'hi' ? 'वर व वधू तुलना' : 'Groom & Bride'}
                </span>
              </div>
              <table className="milan-table">
                <thead>
                  <tr>
                    <th style={{ width: '24%', background: '#fef3c7', color: '#78350f' }}>
                      {langKey === 'or' ? 'ତଥ୍ୟ / ଲକ୍ଷଣ' : langKey === 'hi' ? 'तथ्य / लक्षण' : 'Parameter'}
                    </th>
                    <th style={{ width: '38%', background: '#e0f2fe', color: '#0c4a6e' }}>
                      <PartnerDot color="#0284c7" size={7} />
                      {result.groomName} ({langKey === 'or' ? 'ବର' : langKey === 'hi' ? 'वर' : 'Groom'})
                    </th>
                    <th style={{ width: '38%', background: '#fce7f3', color: '#831843' }}>
                      <PartnerDot color="#db2777" size={7} />
                      {result.brideName} ({langKey === 'or' ? 'କନ୍ୟା' : langKey === 'hi' ? 'कन्या' : 'Bride'})
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="font-bold bg-amber-50/60">{langKey === 'or' ? 'ଜନ୍ମ ତାରିଖ ଓ ସମୟ' : langKey === 'hi' ? 'जन्म तारीख और समय' : 'Birth Date & Time'}</td>
                    <td>{formatNumber(groomBirth)}</td>
                    <td>{formatNumber(brideBirth)}</td>
                  </tr>
                  <tr>
                    <td className="font-bold bg-amber-50/60">{langKey === 'or' ? 'ଜନ୍ମ ସ୍ଥାନ ଓ ନିର୍ଦ୍ଦେଶାଙ୍କ' : langKey === 'hi' ? 'जन्म स्थान व निर्देशांक' : 'Place & Coordinates'}</td>
                    <td>{groomCity || '—'} ({formatNumber(groomCoordinates)})</td>
                    <td>{brideCity || '—'} ({formatNumber(brideCoordinates)})</td>
                  </tr>
                  <tr>
                    <td className="font-bold bg-amber-50/60">{langKey === 'or' ? 'ଲଗ୍ନ ଓ ନବାଂଶ (D9)' : langKey === 'hi' ? 'लग्न व नवांश (D9)' : 'Lagna & D9 Sign'}</td>
                    <td>
                      {groomLagna}
                      {result.groomSummary?.navamshaLagnaSign && !result.groomSummary.manglikUnsure ? ` · D9 ${shortRashi(result.groomSummary.navamshaLagnaSign)}` : ''}
                    </td>
                    <td>
                      {brideLagna}
                      {result.brideSummary?.navamshaLagnaSign && !result.brideSummary.manglikUnsure ? ` · D9 ${shortRashi(result.brideSummary.navamshaLagnaSign)}` : ''}
                    </td>
                  </tr>
                  <tr>
                    <td className="font-bold bg-amber-50/60">{langKey === 'or' ? 'ଚନ୍ଦ୍ର ରାଶି ଓ ନକ୍ଷତ୍ର' : langKey === 'hi' ? 'चन्द्र राशि व नक्षत्र' : 'Moon Sign & Star'}</td>
                    <td>
                      {tRashi(result.groomMoon.sign)} • {tNakshatra(result.groomMoon.nakshatra)}-{formatNumber(result.groomMoon.pada)}
                    </td>
                    <td>
                      {tRashi(result.brideMoon.sign)} • {tNakshatra(result.brideMoon.nakshatra)}-{formatNumber(result.brideMoon.pada)}
                    </td>
                  </tr>
                  <tr>
                    <td className="font-bold bg-amber-50/60">{langKey === 'or' ? 'ରଜ୍ଜୁ ଓ ଗୋତ୍ର' : langKey === 'hi' ? 'रज्जु व गोत्र' : 'Rajju & Gotra'}</td>
                    <td>{pick(result.rajjuVedha.rajjuGroom)} • {gotraGroomDisplay}</td>
                    <td>{pick(result.rajjuVedha.rajjuBride)} • {gotraBrideDisplay}</td>
                  </tr>
                  <tr>
                    <td className="font-bold bg-amber-50/60">{langKey === 'or' ? 'ମାଙ୍ଗଳିକ' : langKey === 'hi' ? 'मांगलिक' : 'Manglik'}</td>
                    <td>{manglikLabel(result.groomSummary)}</td>
                    <td>{manglikLabel(result.brideSummary)}</td>
                  </tr>
                </tbody>
              </table>

              {/* Dual Regional Lagna Kundali Chakras SVG (North / South / East) */}
              {groomChart && brideChart && <div className="milan-dual-chakra-row">
                <div className="milan-chakra-box" style={{ borderColor: '#0284c7', background: '#f8fafc' }}>
                  <MilanRegionalChakraSvg
                    chart={groomChart}
                    title={result.groomName}
                    subtitle={langKey === 'or' ? 'ବର ଜନ୍ମ ଚକ୍ର' : langKey === 'hi' ? 'वर जन्म चक्र' : 'Groom D1'}
                    mode="D1"
                    chartStyle={chartStyle}
                    dark={false}
                    accent="sky"
                    maxHeightClass="max-h-[146px]"
                    noLagna={result.groomSummary?.manglikUnsure}
                  />
                </div>
                <div className="milan-chakra-box" style={{ borderColor: '#db2777', background: '#fdf2f8' }}>
                  <MilanRegionalChakraSvg
                    chart={brideChart}
                    title={result.brideName}
                    subtitle={langKey === 'or' ? 'କନ୍ୟା ଜନ୍ମ ଚକ୍ର' : langKey === 'hi' ? 'कन्या जन्म चक्र' : 'Bride D1'}
                    mode="D1"
                    chartStyle={chartStyle}
                    dark={false}
                    accent="pink"
                    maxHeightClass="max-h-[146px]"
                    noLagna={result.brideSummary?.manglikUnsure}
                  />
                </div>
              </div>}

              {/* Chapter 2: Ashtakoot 8-Kootas Table */}
              <div className="milan-sec-head milan-sec-head-indigo">
                <span>
                  {langKey === 'or'
                    ? 'ଅଧ୍ୟାୟ ୨ — ଅଷ୍ଟକୂଟ ବିଶ୍ଳେଷଣ (୩୬ ଗୁଣ)'
                    : langKey === 'hi'
                    ? 'अध्याय २ — अष्टकूट विश्लेषण (३६ गुण)'
                    : 'Chapter 2 — The eight Kootas (36 gun)'}
                </span>
                <span className="milan-sec-sub-light">
                  {langKey === 'or'
                    ? `ମୋଟ: ${formatNumber(gun)}/${formatNumber(36)} ଗୁଣ`
                    : langKey === 'hi'
                    ? `कुल: ${formatNumber(gun)}/${formatNumber(36)} गुण`
                    : `Total: ${gun}/36 Guna`}
                </span>
              </div>
              <table className="milan-table">
                <thead>
                  <tr>
                    <th style={{ width: '18%' }}>{langKey === 'or' ? 'କୂଟ' : langKey === 'hi' ? 'कूट' : 'Koota'}</th>
                    <th style={{ width: '15%', textAlign: 'center' }}>{langKey === 'or' ? 'ଅଙ୍କ' : langKey === 'hi' ? 'अंक' : 'Score'}</th>
                    <th style={{ width: '14%', textAlign: 'center' }}>{langKey === 'or' ? 'ସ୍ଥିତି' : langKey === 'hi' ? 'स्थिति' : 'Status'}</th>
                    <th style={{ width: '53%' }}>{langKey === 'or' ? 'କ’ଣ ମିଳିଲା' : langKey === 'hi' ? 'क्या मिला' : 'What was found'}</th>
                  </tr>
                </thead>
                <tbody>
                  {result.kootas.map(k => {
                    const barPct = Math.round((k.points / k.maxPoints) * 100);
                    return (
                      <tr key={k.key}>
                        <td className="font-bold bg-amber-50/40">{pick(k.name)}</td>
                        <td style={{ textAlign: 'center' }}>
                          <div style={{ fontWeight: 900, fontSize: '9.5px', color: '#1c1917' }}>
                            {formatNumber(k.points)}/{formatNumber(k.maxPoints)}
                          </div>
                          <div style={{ width: '100%', height: '4px', background: '#e2e8f0', borderRadius: '99px', marginTop: '2px', overflow: 'hidden' }}>
                            <div style={{ width: `${barPct}%`, height: '100%', background: kootaBarColor(k.status), borderRadius: '99px' }} />
                          </div>
                        </td>
                        <td className="text-center">
                          <span className={statusBadgeClass(k.status)}>{statusLabel(k.status)}</span>
                        </td>
                        <td>
                          <b>{pick(k.headline)}</b> — {pick(k.detail)}
                          {k.remedy ? ` ✦ ${pick(k.remedy)}` : ''}
                        </td>
                      </tr>
                    );
                  })}
                  <tr style={{ background: '#fef3c7', fontWeight: 900 }}>
                    <td style={{ background: '#fef3c7', color: '#78350f' }}>
                      {langKey === 'or' ? 'ସର୍ବମୋଟ ଗୁଣ' : langKey === 'hi' ? 'कुल गुण योग' : 'Total Guna'}
                    </td>
                    <td style={{ textAlign: 'center', color: '#78350f', fontSize: '10.5px', background: '#fef3c7' }}>
                      {formatNumber(gun)}/{formatNumber(36)}
                    </td>
                    <td style={{ textAlign: 'center', background: '#fef3c7' }}>
                      <span className={statusBadgeClass(overallStatus)}>{verdictText}</span>
                    </td>
                    <td style={{ color: '#78350f', background: '#fef3c7' }}>
                      {varies
                        ? langKey === 'or'
                          ? 'ଜନ୍ମ ସମୟ ଜଣା ନାହିଁ: ଉପରର ୮ କୂଟ ଦିନ ୧୨ଟାର ଚନ୍ଦ୍ରରୁ; ସେହି ଦିନର ଅନ୍ୟ ସମୟରେ ଗୁଣ ବଦଳିପାରେ।'
                          : langKey === 'hi'
                          ? 'जन्म का समय पता नहीं: ऊपर के ८ कूट दोपहर १२ बजे के चंद्र से हैं; उस दिन के दूसरे समय में गुण बदल सकते हैं।'
                          : 'Birth time not known: the 8 Kootas above use the Moon at noon; at another hour of that day the gun can differ.'
                        : langKey === 'or'
                        ? result.totalScore >= 18
                          ? 'ପରମ୍ପରାରେ ୧୮ ବା ଅଧିକ ଗୁଣ ବିବାହ ପାଇଁ ଠିକ୍ ମାନାଯାଏ।'
                          : 'ପରମ୍ପରାରେ ୧୮ରୁ କମ୍ ଗୁଣ କମ୍ ମାନାଯାଏ; ନିଜ ପଣ୍ଡିତଙ୍କୁ ପଚାରନ୍ତୁ।'
                        : langKey === 'hi'
                        ? result.totalScore >= 18
                          ? 'परंपरा में १८ या अधिक गुण विवाह के लिए ठीक माने जाते हैं।'
                          : 'परंपरा में १८ से कम गुण कम माने जाते हैं; अपने पंडित जी से पूछें।'
                        : result.totalScore >= 18
                        ? 'By tradition 18 gun or more are taken as enough for a marriage.'
                        : 'By tradition fewer than 18 gun are taken as low; please ask your priest.'}
                      {plainNote ? ` ${formatNumber(plainNote)}` : ''}
                    </td>
                  </tr>
                </tbody>
              </table>

              <div className="milan-note-box">
                <b>{langKey === 'or' ? 'ତାରା ବଳ ବିଚାର:' : langKey === 'hi' ? 'तारा बल विचार:' : 'Tara Strength:'}</b>{' '}
                {taraGroomDisplay} • {taraBrideDisplay} — {pick(result.taraTiming.note)}
              </div>

              {/* Vedic Blessing Callout */}
              <div className="blessing-box">
                <div style={{ fontSize: '9.8px', fontWeight: 900, color: '#7c1d18' }}>
                  {langKey === 'or'
                    ? '॥ ମାଙ୍ଗଲ୍ୟଂ ଭଗବାନ୍ ବିଷ୍ଣୁଃ ମଙ୍ଗଲଂ ଗରୁଡ଼ଧ୍ୱଜଃ । ମଙ୍ଗଲଂ ପୁଣ୍ଡରୀକାକ୍ଷୋ ମଙ୍ଗଲାୟ ତନୋ ହରିଃ ॥'
                    : langKey === 'hi'
                    ? '॥ मंगलं भगवान विष्णुः मंगलं गरुड़ध्वजः । मंगलं पुण्डरीकाक्षो मंगलाय तनो हरिः ॥'
                    : '॥ Mangalam Bhagavan Vishnuh Mangalam Garudadhvajah । Mangalam Pundarikaksho Mangalaya Tano Harih ॥'}
                </div>
                <div style={{ fontSize: '8.8px', color: '#78350f', fontWeight: 700, marginTop: '1px' }}>
                  ✦{' '}
                  {isOdishaPrint
                    ? langKey === 'or'
                      ? 'ଶ୍ରୀଜଗନ୍ନାଥ ମହାପ୍ରଭୁଙ୍କ କୃପାରୁ ଉଭୟଙ୍କ ଦାମ୍ପତ୍ୟ ଜୀବନ ସୁଖ, ସମୃଦ୍ଧି ଓ ଆନନ୍ଦମୟ ହେଉ'
                      : langKey === 'hi'
                      ? 'श्रीजगन्नाथ महाप्रभु की कृपा से दोनों का दाम्पत्य जीवन सुख, समृद्धि एवं आनन्दमय हो'
                      : 'May Lord Jagannath bless the couple with abundant happiness, longevity, and marital bliss'
                    : langKey === 'or'
                    ? 'ଶ୍ରୀ ଲକ୍ଷ୍ମୀ-ନାରାୟଣ ଓ ଗୌରୀ-ଶଙ୍କରଙ୍କ କୃପାରୁ ଉଭୟଙ୍କ ଦାମ୍ପତ୍ୟ ଜୀବନ ସୁଖ, ସମୃଦ୍ଧି ଓ ଆନନ୍ଦମୟ ହେଉ'
                    : langKey === 'hi'
                    ? 'श्री लक्ष्मी-नारायण एवं गौरी-शंकर की कृपा से दोनों का दाम्पत्य जीवन सुख, समृद्धि एवं आनन्दमय हो'
                    : 'May Sri Lakshmi-Narayana & Gauri-Shankara bless the couple with lifelong love, harmony, and prosperity'}{' '}
                  ✦
                </div>
              </div>
              {watermark && (
                <div style={{ textAlign: 'center', fontSize: '8.2px', fontWeight: 800, color: '#92400e', marginTop: '3px' }}>
                  {langKey === 'or'
                    ? '✦ ଦିବ୍ୟଜ୍ୟୋତି ମାଗଣା ସଂକ୍ଷିପ୍ତ ବିବରଣୀ • ୪ ପୃଷ୍ଠାର ପୂରା ବହି ଆପ୍‌ରେ ଅଛି ✦'
                    : langKey === 'hi'
                    ? '✦ दिव्यज्योति निःशुल्क संक्षिप्त रिपोर्ट • ४ पृष्ठ की पूरी किताब ऐप में है ✦'
                    : '✦ DivyaJyoti free short report • the full book of 4 pages is in the app ✦'}
                </div>
              )}
              {edition === 'summary_1p' && disclaimerBox}
            </div>
            {sealFooter(1)}
          </div>
        </div>

      {/* ================= EDITION B: PAGE 2 OF THE 2-PAGE LOVE MARRIAGE REPORT ================= */}
      {edition === 'love_2p' && (
        <div className={`milan-sheet-page milan-sheet-page-2 ${activePageFilter !== 0 && activePageFilter !== 2 ? 'milan-page-screen-hidden' : ''}`}>
          <div className="milan-page-border-frame">
            <RoyalCornerOrnament pos="tl" />
            <RoyalCornerOrnament pos="tr" />
            <RoyalCornerOrnament pos="bl" />
            <RoyalCornerOrnament pos="br" />
            <div className="milan-page-content-fit">
              {runningBanner(2)}
              <div className="milan-sec-head milan-sec-head-royal" style={{ marginTop: 0 }}>
                <span>{langKey === 'or' ? 'ଦୋଷ ଯାଞ୍ଚ' : langKey === 'hi' ? 'दोष जाँच' : 'Dosha check'}</span>
              </div>
              {doshaTable}

              <div className="milan-sec-head milan-sec-head-indigo">
                <span>{langKey === 'or' ? 'ଚନ୍ଦ୍ର କୁଣ୍ଡଳୀ ଓ ନବାଂଶ (D9)' : langKey === 'hi' ? 'चंद्र कुण्डली व नवांश (D9)' : 'Moon chart & Navamsha (D9)'}</span>
              </div>
              {moonAndD9Charts}

              {upcomingDates.length > 0 && (
                <>
                  <div className="milan-sec-head milan-sec-head-teal">
                    <span>
                      {langKey === 'or'
                        ? `ଦୁହିଁଙ୍କ ପାଇଁ ଆଗାମୀ ଶୁଭ ବିବାହ ଦିନ${dayPlace}`
                        : langKey === 'hi'
                        ? `दोनों के लिए आने वाले शुभ विवाह दिन${dayPlace}`
                        : `Coming good wedding days for both${dayPlace}`}
                    </span>
                  </div>
                  <table className="milan-table">
                    <thead>
                      <tr>
                        <th style={{ width: '16%' }}>{langKey === 'or' ? 'ତାରିଖ' : langKey === 'hi' ? 'तारीख' : 'Date'}</th>
                        <th style={{ width: '13%' }}>{langKey === 'or' ? 'ବାର' : langKey === 'hi' ? 'वार' : 'Day'}</th>
                        <th style={{ width: '20%' }}>{langKey === 'or' ? 'ପକ୍ଷ ଓ ତିଥି' : langKey === 'hi' ? 'पक्ष व तिथि' : 'Paksha & Tithi'}</th>
                        <th>{langKey === 'or' ? 'ନକ୍ଷତ୍ର ଓ ସମୟ' : langKey === 'hi' ? 'नक्षत्र व समय' : 'Nakshatra & time'}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {upcomingDates.map((m) => (
                        <tr key={m.dateIso}>
                          <td className="font-bold">{pick(m.displayDate)}</td>
                          <td>{pick(m.weekday)}</td>
                          <td>{pick(m.tithi)}</td>
                          <td>{tNakshatra(m.nakshatra)} • <b>{pick(m.time)}</b></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </>
              )}

              {result.shastricUpayaPlan && (
                <>
                  <div className="milan-sec-head milan-sec-head-indigo">
                    <span>
                      {langKey === 'or'
                        ? 'ପରମ୍ପରାରୁ ଉପାୟ'
                        : langKey === 'hi'
                        ? 'परंपरा से उपाय'
                        : 'Traditional remedies'}
                    </span>
                  </div>
                  <div className="milan-note-box">{pick(result.shastricUpayaPlan.headline)}</div>
                  <table className="milan-table">
                    <tbody>
                      {result.shastricUpayaPlan.items.slice(0, 5).map((it) => (
                        <tr key={it.id}>
                          <td className="font-bold bg-amber-50/40" style={{ width: '28%' }}>✦ {pick(it.title)}</td>
                          <td>{pick(it.ritual)} ({pick(it.timing)})</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </>
              )}

              {disclaimerBox}
            </div>
            {sealFooter(2)}
          </div>
        </div>
      )}

      {edition === 'grantha_4p' && (
        <>

      {/* ================= PAGE 2: MANDALA, RAJJU-VEDHA-GOTRA, MOON CHART AND NAVAMSHA ================= */}
      <div className={`milan-sheet-page milan-sheet-page-2 ${activePageFilter !== 0 && activePageFilter !== 2 ? 'milan-page-screen-hidden' : ''}`}>
        <div className="milan-page-border-frame">
          <RoyalCornerOrnament pos="tl" />
          <RoyalCornerOrnament pos="tr" />
          <RoyalCornerOrnament pos="bl" />
          <RoyalCornerOrnament pos="br" />
          <div className="milan-page-content-fit">
              {runningBanner(2)}

              {/* Chapter 3: Synastry Sphere Mandala + Classical Yoga Checks */}
              <div className="milan-sec-head milan-sec-head-royal" style={{ marginTop: 0 }}>
                <span>
                  {langKey === 'or'
                    ? 'ଅଧ୍ୟାୟ ୩ — ଗ୍ରହ ମେଳକ ମଣ୍ଡଳ, ରଜ୍ଜୁ-ବେଧ ଓ ଗୋତ୍ର'
                    : langKey === 'hi'
                    ? 'अध्याय ३ — ग्रह मिलान मण्डल, रज्जु-वेध व गोत्र'
                    : 'Chapter 3 — Planet Mandala, Rajju-Vedha & Gotra'}
                </span>
                <span className="milan-sec-sub-light">
                  {langKey === 'or'
                    ? 'ରଜ୍ଜୁ • ବେଧ • ମହେନ୍ଦ୍ର • ସ୍ତ୍ରୀ ଦୀର୍ଘ • ଗୋତ୍ର'
                    : langKey === 'hi'
                    ? 'रज्जु • वेध • महेन्द्र • स्त्री दीर्घ • गोत्र'
                    : 'Rajju • Vedha • Mahendra • Stree Deergha • Gotra'}
                </span>
              </div>

              <div className="milan-synastry-row">
                <div className="milan-synastry-mandala-box">
                  <div className="text-[9px] font-black text-amber-950 text-center mb-0.5">
                    {langKey === 'or'
                      ? 'ଦୁହିଁଙ୍କ ଗ୍ରହ ଗୋଟିଏ ଚକ୍ରରେ'
                      : langKey === 'hi'
                      ? 'दोनों के ग्रह एक चक्र में'
                      : 'Planets of both in one wheel'}
                  </div>
                  {groomChart && brideChart && (
                    <MilanSynastryMandalaSvg groomChart={groomChart} brideChart={brideChart} result={result} dark={false} />
                  )}
                  <div className="flex items-center justify-center gap-3 text-[8.5px] font-bold text-stone-700 mt-1 pb-1 leading-normal">
                    <span><PartnerDot color="#0284c7" size={7} />{result.groomName}</span>
                    <span><PartnerDot color="#db2777" size={7} />{result.brideName}</span>
                  </div>
                  <div className="text-[7.8px] text-stone-600 text-center leading-snug">
                    {langKey === 'or'
                      ? 'ବାହାର ବୃତ୍ତ ବର, ଭିତର ବୃତ୍ତ କନ୍ୟା • ☽ ଚନ୍ଦ୍ର ♀ ଶୁକ୍ର ♂ ମଙ୍ଗଳ L ଲଗ୍ନ • ମୋଟା ରେଖା ଦୁଇ ଚନ୍ଦ୍ରକୁ ଯୋଡ଼େ'
                      : langKey === 'hi'
                      ? 'बाहरी घेरा वर, भीतरी घेरा कन्या • ☽ चंद्र ♀ शुक्र ♂ मंगल L लग्न • मोटी रेखा दोनों चंद्र को जोड़ती है'
                      : 'Outer ring groom, inner ring bride • ☽ Moon ♀ Venus ♂ Mars L Lagna • the thick line joins the two Moons'}
                  </div>
                </div>

                <div className="milan-yoga-checks-box">
                  <div className="milan-yoga-item" style={{ borderLeft: '3px solid #d97706' }}>
                    <div className="flex items-center justify-between">
                      <span className="font-black text-amber-950 text-[9.5px]">
                        {langKey === 'or' ? 'ରଜ୍ଜୁ ଓ ବେଧ ପରୀକ୍ଷା' : langKey === 'hi' ? 'रज्जु व वेध परीक्षा' : 'Rajju & Vedha Check'}
                      </span>
                      <span className={statusBadgeClass(result.rajjuVedha.rajjuClash || result.rajjuVedha.vedhaClash ? 'dosha' : 'auspicious')}>
                        {result.rajjuVedha.rajjuClash || result.rajjuVedha.vedhaClash
                          ? langKey === 'or' ? 'ସତର୍କତା' : langKey === 'hi' ? 'सतर्कता' : 'Caution'
                          : statusLabel('auspicious')}
                      </span>
                    </div>
                    <div className="text-[8.4px] text-stone-700 mt-0.5">{pick(result.rajjuVedha.note)}</div>
                  </div>

                  {result.mahendra && (
                    <div className="milan-yoga-item" style={{ borderLeft: '3px solid #4f46e5' }}>
                      <div className="flex items-center justify-between">
                        <span className="font-black text-indigo-950 text-[9.5px]">
                          {langKey === 'or' ? 'ମହେନ୍ଦ୍ର ଯୋଗ' : langKey === 'hi' ? 'महेन्द्र योग' : 'Mahendra Yoga'}
                        </span>
                        <span className={statusBadgeClass(result.mahendra.auspicious ? 'auspicious' : 'mixed')}>
                          {result.mahendra.auspicious ? (langKey === 'or' ? 'ଅଛି' : langKey === 'hi' ? 'है' : 'Yes') : (langKey === 'or' ? 'ନାହିଁ' : langKey === 'hi' ? 'नहीं' : 'No')}
                        </span>
                      </div>
                      <div className="text-[8.4px] text-stone-700 mt-0.5">{pick(result.mahendra.note)}</div>
                    </div>
                  )}

                  {result.streeDeergha && (
                    <div className="milan-yoga-item" style={{ borderLeft: '3px solid #db2777' }}>
                      <div className="flex items-center justify-between">
                        <span className="font-black text-rose-950 text-[9.5px]">
                          {langKey === 'or' ? 'ସ୍ତ୍ରୀ ଦୀର୍ଘ ଯୋଗ' : langKey === 'hi' ? 'स्त्री दीर्घ योग' : 'Stree Deergha'}
                        </span>
                        <span className={statusBadgeClass(result.streeDeergha.auspicious ? 'auspicious' : 'mixed')}>
                          {result.streeDeergha.auspicious ? (langKey === 'or' ? 'ଅଛି' : langKey === 'hi' ? 'है' : 'Yes') : (langKey === 'or' ? 'ନାହିଁ' : langKey === 'hi' ? 'नहीं' : 'No')}
                        </span>
                      </div>
                      <div className="text-[8.4px] text-stone-700 mt-0.5">{pick(result.streeDeergha.note)}</div>
                    </div>
                  )}

                  <div className="milan-yoga-item" style={{ borderLeft: '3px solid #0d9488' }}>
                    <div className="flex items-center justify-between">
                      <span className="font-black text-teal-950 text-[9.5px]">
                        {langKey === 'or' ? 'ଗୋତ୍ର ବିଚାର' : langKey === 'hi' ? 'गोत्र विचार' : 'Gotra Check'}
                      </span>
                      <span className={gotraUnsure ? 'status-badge' : statusBadgeClass(result.gotra.sameGotra ? 'dosha' : 'auspicious')}>
                        {gotraUnsure
                          ? notChecked
                          : result.gotra.sameGotra
                          ? langKey === 'or' ? 'ସମାନ ଗୋତ୍ର' : langKey === 'hi' ? 'समान गोत्र' : 'Same Gotra'
                          : statusLabel('auspicious')}
                      </span>
                    </div>
                    <div className="text-[8.4px] text-stone-700 mt-0.5">{pick(result.gotra.note)}</div>
                  </div>
                </div>
              </div>

              {/* Chapter 4: Moon chart and Navamsha of both */}
              <div className="milan-sec-head milan-sec-head-indigo">
                <span>
                  {langKey === 'or' ? 'ଅଧ୍ୟାୟ ୪ — ଚନ୍ଦ୍ର କୁଣ୍ଡଳୀ ଓ ନବାଂଶ (D9)' : langKey === 'hi' ? 'अध्याय ४ — चंद्र कुण्डली व नवांश (D9)' : 'Chapter 4 — Moon chart & Navamsha (D9)'}
                </span>
              </div>
              {moonAndD9Charts}
              <div className="milan-note-box">
                {langKey === 'or'
                  ? 'ଚନ୍ଦ୍ର କୁଣ୍ଡଳୀ: ଜନ୍ମ ଚନ୍ଦ୍ର ରାଶି ପ୍ରଥମ ଭାବ। ନବାଂଶ: ପ୍ରତି ରାଶିର ନଅ ଭାଗ; ପରମ୍ପରାରେ ବିବାହ ବିଚାରରେ ଦେଖାଯାଏ। ତାରା ଚିହ୍ନ (*) ଅର୍ଥ ଗ୍ରହ ବକ୍ରୀ।'
                  : langKey === 'hi'
                  ? 'चंद्र कुण्डली: जन्म की चंद्र राशि पहला भाव। नवांश: हर राशि के नौ भाग; परंपरा में विवाह के विचार में देखा जाता है। तारे (*) का अर्थ: ग्रह वक्री।'
                  : 'Moon chart: the birth sign of the Moon is the first house. Navamsha: each sign in nine parts; tradition looks at it for marriage. A star (*) means the planet is retrograde.'}
              </div>
            </div>
            {sealFooter(2)}
          </div>
        </div>

      {/* ================= PAGE 3: THE SEVEN DOSHAS, MARS OF BOTH, NINE PLANETS OF BOTH ================= */}
      <div className={`milan-sheet-page milan-sheet-page-3 ${activePageFilter !== 0 && activePageFilter !== 3 ? 'milan-page-screen-hidden' : ''}`}>
        <div className="milan-page-border-frame">
          <RoyalCornerOrnament pos="tl" />
          <RoyalCornerOrnament pos="tr" />
          <RoyalCornerOrnament pos="bl" />
          <RoyalCornerOrnament pos="br" />
          <div className="milan-page-content-fit">
              {runningBanner(3)}

              {/* Chapter 6: Comprehensive Dosha Checks */}
              <div className="milan-sec-head milan-sec-head-royal" style={{ marginTop: 0 }}>
                <span>
                  {langKey === 'or'
                    ? 'ଅଧ୍ୟାୟ ୫ — ସପ୍ତବିଧ ଦୋଷ ବିଚାର, ଖଣ୍ଡନ ଓ ଉପଚାର'
                    : langKey === 'hi'
                    ? 'अध्याय ५ — सप्तविध दोष जांच, परिहार एवं उपाय'
                    : 'Chapter 5 — The seven dosha checks'}
                </span>
                <span className="milan-sec-sub-light">
                  {langKey === 'or'
                    ? 'ମାଙ୍ଗଳିକ • ନାଡ଼ି • ଭକୂଟ • ଗଣ • ରଜ୍ଜୁ • ବେଧ • ଗୋତ୍ର'
                    : langKey === 'hi'
                    ? 'मांगलिक • नाड़ी • भकूट • गण • रज्जु • वेध • गोत्र'
                    : 'Manglik • Nadi • Bhakoot • Gana • Rajju • Vedha • Gotra'}
                </span>
              </div>
              {doshaTable}
              {marsTable}

              {/* Chapter 6: the nine planets of both, with D9 */}
              {groomPlanets.length > 0 && bridePlanets.length > 0 && (
                <>
                  <div className="milan-sec-head milan-sec-head-indigo">
                    <span>
                      {langKey === 'or'
                        ? 'ଅଧ୍ୟାୟ ୬ — ବର ଓ କନ୍ୟାଙ୍କ ନବଗ୍ରହ ନିରୟଣ ସ୍ଫୁଟ ଓ ନବାଂଶ (D9)'
                        : langKey === 'hi'
                        ? 'अध्याय ६ — वर व कन्या की नवग्रह निरयन स्थिति व नवांश (D9)'
                        : 'Chapter 6 — The nine planets of both, with Navamsha (D9)'}
                    </span>
                    <span className="milan-sec-sub-light">
                      {langKey === 'or' ? 'ରାଶି • ଅଂଶ/ଭା • ନକ୍ଷତ୍ର • D9 (*ବକ୍ରୀ)' : langKey === 'hi' ? 'राशि • अंश/भा • नक्षत्र • D9 (*वक्री)' : 'Sign • Deg/H • Star • D9 (*Retro)'}
                    </span>
                  </div>
                  <div className="milan-planet-grid">
                    {[
                      {
                        title: `${result.groomName} • ${lagnaTitle(groomLagna, result.groomSummary?.manglikUnsure)}`,
                        dot: '#0284c7',
                        headerBg: '#e0f2fe',
                        headerText: '#0c4a6e',
                        borderCol: '#0284c7',
                        boxBg: '#f8fafc',
                        list: groomPlanets,
                        unsure: result.groomSummary?.manglikUnsure,
                      },
                      {
                        title: `${result.brideName} • ${lagnaTitle(brideLagna, result.brideSummary?.manglikUnsure)}`,
                        dot: '#db2777',
                        headerBg: '#fce7f3',
                        headerText: '#831843',
                        borderCol: '#db2777',
                        boxBg: '#fdf2f8',
                        list: bridePlanets,
                        unsure: result.brideSummary?.manglikUnsure,
                      },
                    ].map((col, idx) => (
                      <div key={idx} className="milan-planet-col" style={{ borderColor: col.borderCol, background: col.boxBg }}>
                        <div
                          style={{
                            fontSize: '9.2px',
                            fontWeight: 900,
                            color: col.headerText,
                            background: col.headerBg,
                            borderRadius: '4px',
                            padding: '3px 7px 5px 7px',
                            marginBottom: '4px',
                          }}
                        >
                          <PartnerDot color={col.dot} size={7} />
                          {col.title}
                        </div>
                        <table className="milan-table" style={{ margin: 0, fontSize: '8.4px' }}>
                          <thead>
                            <tr>
                              <th style={{ width: '21%' }}>{langKey === 'or' ? 'ଗ୍ରହ' : langKey === 'hi' ? 'ग्रह' : 'Planet'}</th>
                              <th style={{ width: '22%' }}>{langKey === 'or' ? 'ରାଶି' : langKey === 'hi' ? 'राशि' : 'Sign'}</th>
                              <th style={{ width: '16%', textAlign: 'center' }}>{langKey === 'or' ? 'ଅଂଶ/ଭା' : langKey === 'hi' ? 'अंश/भा' : 'Deg/H'}</th>
                              <th style={{ width: '26%' }}>{langKey === 'or' ? 'ନକ୍ଷତ୍ର' : langKey === 'hi' ? 'नक्षत्र' : 'Star'}</th>
                              <th style={{ width: '15%' }}>D9</th>
                            </tr>
                          </thead>
                          <tbody>
                            {col.list.map(p => {
                              const digMeta = p.dignity ? DIGNITY_SHORT[p.dignity] : undefined;
                              return (
                                <tr key={p.planet}>
                                  <td className="font-bold bg-amber-50/40">
                                    {tGraha(p.planet).split(' ')[0]}
                                    {p.isRetrograde ? <span style={{ color: '#b91c1c', fontWeight: 900 }}>*</span> : ''}
                                  </td>
                                  <td>
                                    {shortRashi(p.sign)}
                                    {digMeta && (
                                      <span style={{ color: digMeta.col, fontWeight: 900, fontSize: '7.2px', marginLeft: '2px' }}>
                                        ({digMeta[langKey]})
                                      </span>
                                    )}
                                  </td>
                                  <td className="text-center" style={{ whiteSpace: 'nowrap', paddingLeft: 1, paddingRight: 1 }}>
                                    {formatNumber(p.degreeInSign.toFixed(1))}°{col.unsure ? '' : `/${formatNumber(p.house)}`}
                                  </td>
                                  <td>
                                    {tNakshatra(p.nakshatra)}-{formatNumber(p.pada)}
                                  </td>
                                  <td className="font-bold text-amber-900">{p.navamshaSign ? shortRashi(p.navamshaSign) : '—'}</td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    ))}
                  </div>
                </>
              )}

            </div>
            {sealFooter(3)}
          </div>
        </div>

      {/* ================= PAGE 4: GOOD WEDDING DAYS, TRADITIONAL REMEDIES ================= */}
      <div className={`milan-sheet-page milan-sheet-page-4 ${activePageFilter !== 0 && activePageFilter !== 4 ? 'milan-page-screen-hidden' : ''}`}>
        <div className="milan-page-border-frame">
          <RoyalCornerOrnament pos="tl" />
          <RoyalCornerOrnament pos="tr" />
          <RoyalCornerOrnament pos="bl" />
          <RoyalCornerOrnament pos="br" />
          <div className="milan-page-content-fit">
              {runningBanner(4)}
              <div className="milan-sec-head milan-sec-head-teal" style={{ marginTop: 0 }}>
                <span>
                  {langKey === 'or'
                    ? 'ଅଧ୍ୟାୟ ୭ — ଦୁହିଁଙ୍କ ପାଇଁ ଶୁଭ ବିବାହ ଦିନ'
                    : langKey === 'hi'
                    ? 'अध्याय ७ — दोनों के लिए शुभ विवाह दिन'
                    : 'Chapter 7 — Good wedding days for both'}
                </span>
              </div>

              <div className="milan-note-box">{pick(result.muhurta.classicalDates)}{dayPlace}<br />{pick(result.muhurta.seasonNote)}</div>

              {upcomingDates.length > 0 && (
                <table className="milan-table">
                  <thead>
                    <tr>
                      <th style={{ width: '15%', background: '#ecfdf5', color: '#065f46' }}>{langKey === 'or' ? 'ତାରିଖ' : langKey === 'hi' ? 'तारीख' : 'Date'}</th>
                      <th style={{ width: '11%', background: '#ecfdf5', color: '#065f46' }}>{langKey === 'or' ? 'ବାର' : langKey === 'hi' ? 'वार' : 'Day'}</th>
                      <th style={{ width: '17%', background: '#ecfdf5', color: '#065f46' }}>{langKey === 'or' ? 'ତିଥି' : langKey === 'hi' ? 'तिथि' : 'Tithi'}</th>
                      <th style={{ width: '17%', background: '#ecfdf5', color: '#065f46' }}>{langKey === 'or' ? 'ନକ୍ଷତ୍ର' : langKey === 'hi' ? 'नक्षत्र' : 'Nakshatra'}</th>
                      <th style={{ width: '40%', background: '#ecfdf5', color: '#065f46' }}>{langKey === 'or' ? 'ସମୟ • ବର / ବଧୂ ତାରା' : langKey === 'hi' ? 'समय • वर / वधू तारा' : 'Time • Tara of both'}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {upcomingDates.map(m => (
                      <tr key={m.dateIso}>
                        <td className="font-bold" style={{ background: '#f0fdf4', color: '#065f46' }}>{pick(m.displayDate)}</td>
                        <td>{pick(m.weekday)}</td>
                        <td>{pick(m.tithi)}</td>
                        <td>{tNakshatra(m.nakshatra)}</td>
                        <td>
                          <b>{pick(m.time)}</b> • {pick(m.groomTara)} / {pick(m.brideTara)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}

            {/* Chapter 8: the running dasha of both */}
            {dashaTable && (
              <>
                <div className="milan-sec-head milan-sec-head-indigo">
                  <span>
                    {langKey === 'or' ? 'ଅଧ୍ୟାୟ ୮ — ଦୁହିଁଙ୍କ ଚାଲୁଥିବା ଦଶା' : langKey === 'hi' ? 'अध्याय ८ — दोनों की चल रही दशा' : 'Chapter 8 — The running dasha of both'}
                  </span>
                </div>
                {dashaTable}
              </>
            )}

            {/* Chapter 9: what tradition does for a dosha that is left */}
            {result.shastricUpayaPlan && (
              <>
                <div className="milan-sec-head milan-sec-head-teal">
                  <span>
                    {langKey === 'or'
                      ? 'ଅଧ୍ୟାୟ ୯ — ପରମ୍ପରାରୁ ଉପାୟ'
                      : langKey === 'hi'
                      ? 'अध्याय ९ — परंपरा से उपाय'
                      : 'Chapter 9 — Traditional remedies'}
                  </span>
                </div>

                <div
                  className="milan-note-box"
                  style={{
                    background: result.shastricUpayaPlan.needsSpecialParihara ? '#fff7ed' : '#ecfdf5',
                    borderColor: result.shastricUpayaPlan.needsSpecialParihara ? '#fb923c' : '#34d399',
                    borderLeftColor: result.shastricUpayaPlan.needsSpecialParihara ? '#ea580c' : '#059669',
                    color: result.shastricUpayaPlan.needsSpecialParihara ? '#7c2d12' : '#064e3b',
                  }}
                >
                  ✦ {pick(result.shastricUpayaPlan.headline)}
                </div>

                {result.shastricUpayaPlan.items.length > 0 && <table className="milan-table">
                  <thead>
                    <tr>
                      <th style={{ width: '22%', background: '#f0fdfa', color: '#115e59' }}>
                        {langKey === 'or' ? 'ଉପାୟ' : langKey === 'hi' ? 'उपाय' : 'Remedy'}
                      </th>
                      <th style={{ width: '43%', background: '#f0fdfa', color: '#115e59' }}>
                        {langKey === 'or' ? 'ପୂଜା / ମନ୍ତ୍ର ବିଧି' : langKey === 'hi' ? 'पूजा / मंत्र विधि' : 'What is done'}
                      </th>
                      <th style={{ width: '16%', background: '#f0fdfa', color: '#115e59' }}>
                        {langKey === 'or' ? 'ଦିନ ଓ ଆଧାର' : langKey === 'hi' ? 'दिन व आधार' : 'Day & source'}
                      </th>
                      <th style={{ width: '19%', background: '#f0fdfa', color: '#115e59' }}>
                        {langKey === 'or' ? 'କାହିଁକି' : langKey === 'hi' ? 'क्यों' : 'Why'}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.shastricUpayaPlan.items.slice(0, 6).map((item) => {
                      const pClass =
                        item.priority === 'essential'
                          ? 'status-badge badge-dosha'
                          : item.priority === 'recommended'
                          ? 'status-badge badge-mixed'
                          : 'status-badge badge-auspicious';
                      const pLabel =
                        item.priority === 'essential'
                          ? (langKey === 'or' ? 'ମୁଖ୍ୟ' : langKey === 'hi' ? 'मुख्य' : 'Main')
                          : item.priority === 'recommended'
                          ? (langKey === 'or' ? 'ଚାହିଁଲେ' : langKey === 'hi' ? 'चाहें तो' : 'If you wish')
                          : (langKey === 'or' ? 'ଶୁଭ ବିଧି' : langKey === 'hi' ? 'शुभ विधि' : 'Blessing');
                      return (
                        <tr key={item.id}>
                          <td className="font-bold bg-amber-50/40" style={{ color: '#78350f' }}>
                            <div>✦ {pick(item.title)}</div>
                            <div style={{ marginTop: '2px' }}>
                              <span className={pClass} style={{ fontSize: '7.5px', padding: '0px 5px 3px 5px' }}>
                                {pLabel}
                              </span>
                            </div>
                          </td>
                          <td>{pick(item.ritual)}</td>
                          <td style={{ fontSize: '8.2px' }}>
                            <div><b>{pick(item.timing)}</b></div>
                            <div style={{ color: '#78350f', marginTop: '2px' }}>{pick(item.shastraRef)}</div>
                          </td>
                          <td style={{ color: '#065f46', fontWeight: 700, fontSize: '8.3px' }}>{pick(item.benefit)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>}
              </>
            )}

            {notesBox}

            {/* Closing blessing */}
            <div className="blessing-box" style={{ marginTop: '5px' }}>
              <div style={{ fontSize: '9.4px', fontWeight: 900, color: '#7c1d18' }}>
                {langKey === 'or'
                  ? '॥ ସର୍ବେ ଭବନ୍ତୁ ସୁଖିନଃ ସର୍ବେ ସନ୍ତୁ ନିରାମୟାଃ । ଶୁଭଂ ଭବତୁ କଲ୍ୟାଣମ୍ ଆରୋଗ୍ୟଂ ଧନସମ୍ପଦଃ ॥'
                  : langKey === 'hi'
                  ? '॥ सर्वे भवन्तु सुखिनः सर्वे सन्तु निरामयाः । शुभं भवतु कल्याणम् आरोग्यं धनसम्पदः ॥'
                  : '॥ Sarve Bhavantu Sukhinah Sarve Santu Niramayah । Shubham Bhavatu Kalyanam Arogyam Dhanasampadah ॥'}
              </div>
              <div style={{ fontSize: '8.4px', color: '#78350f', fontWeight: 700, marginTop: '1px' }}>
                ✦ {result.groomName} ♡ {result.brideName} —{' '}
                {langKey === 'or'
                  ? 'ଦିବ୍ୟଜ୍ୟୋତି ଆପ୍‌ରେ ପ୍ରସ୍ତୁତ ବୈଦିକ ମେଳକ ବିବରଣୀ'
                  : langKey === 'hi'
                  ? 'दिव्यज्योति ऐप से बनी वैदिक मिलान रिपोर्ट'
                  : 'Vedic match report made with the DivyaJyoti app'}{' '}
                ✦
              </div>
            </div>

            {disclaimerBox}
          </div>
          {sealFooter(4)}
        </div>
      </div>
        </>
      )}

      {/* ================= OWN PAGE OF THE PANDIT OR BUREAU (not numbered, never scaled) ================= */}
      {acharyaBrand && hasCardPage(acharyaBrand) && (
        <div className={`milan-sheet-page milan-sheet-cover milan-sheet-brand ${activePageFilter !== 0 ? 'milan-page-screen-hidden' : ''}`} style={{ padding: 0 }}>
          <AcharyaCardPage brand={acharyaBrand} language={langKey} palette={MILAN_COVER_PALETTES[pdfTheme] || MILAN_COVER_PALETTES.sindoor_gold} />
        </div>
      )}
    </div>
  );
};
