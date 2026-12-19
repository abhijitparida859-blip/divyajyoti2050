import React, { useEffect, useLayoutEffect, useRef } from 'react';
import { APP_PLAY_STORE_URL } from '../../core/appLinks';
const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;
import { useI18n } from '../../localization/i18n';
import { AdvancedMilanResult } from '../../types/milan';
import { BirthChartData, PlanetName } from '../../types/jataka';
import { calculateBirthChart, calculateNavamshaSign, ZODIAC_SIGNS } from '../../core/jataka/kundali_engine';
import { MilanChartsView } from './MilanChartsView';
import { MilanSynastryMandalaSvg } from './MilanSynastry3D';
import { RashiEmblem } from '../jataka/RashiEmblem';
import { useCommerce } from '../../core/commerce/useCommerce';
import { entitlementService } from '../../core/commerce/entitlementService';
import { brandLogoUrl } from '../common/DivyaJyotiBrandLogo';
import { DivyaJyotiCoBrandStamp, OfflineQrBadge } from '../common/DivyaJyotiCoBrandStamp';
import { resolveSmartQrTarget } from '../../core/qr/offlineQrGenerator';

import { fitMilanPages } from '../../core/ui/sheetFit';
import { MilanPdfCover } from './MilanPdfCover';

export type MilanPdfTheme = 'sindoor_gold' | 'rose_prem' | 'kashi_saffron' | 'royal_indigo';
export type MilanPdfEdition = 'grantha_4p' | 'love_2p' | 'summary_1p';
export type MilanChartStyle = 'east' | 'north' | 'south';

const PLAY_STORE_QR_URL = APP_PLAY_STORE_URL;

interface Props {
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

const CHOUKA_CELLS: { house: number; col: number; row: number }[] = [
  { house: 1, col: 0, row: 0 },
  { house: 2, col: 1, row: 0 },
  { house: 3, col: 2, row: 0 },
  { house: 4, col: 3, row: 0 },
  { house: 5, col: 3, row: 1 },
  { house: 6, col: 3, row: 2 },
  { house: 7, col: 3, row: 3 },
  { house: 8, col: 2, row: 3 },
  { house: 9, col: 1, row: 3 },
  { house: 10, col: 0, row: 3 },
  { house: 11, col: 0, row: 2 },
  { house: 12, col: 0, row: 1 },
];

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
 * Pure SVG Odia / East-Indian 4x4 Chouka Kundali Chakra.
 * Renders real astronomical D1 Lagna, Chandra (with Lagna placed in its TRUE house from Moon),
 * or D9 Navamsha house placements cleanly in both live dark UI and A4 print/PDF modes.
 */
export const MilanChoukaSvg: React.FC<{
  chart: BirthChartData;
  title: string;
  subtitle?: string;
  mode?: 'D1' | 'Chandra' | 'D9';
  dark?: boolean;
  accent?: 'sky' | 'pink';
  maxHeightClass?: string;
}> = ({ chart, title, subtitle, mode = 'D1', dark = false, accent = 'sky', maxHeightClass = 'max-h-[146px]' }) => {
  const { language, formatNumber } = useI18n();
  const langKey = (language === 'or' || language === 'hi' ? language : 'en') as 'or' | 'hi' | 'en';
  const abbr = PLANET_ABBR[langKey];
  const rashiShort = RASHI_SHORT[langKey];

  const baseSignIdx =
    mode === 'D1'
      ? chart.ascendantSignIndex
      : mode === 'Chandra'
      ? chart.planets.Chandra.signIndex
      : calculateNavamshaSign(chart.ascendantDegree).signIndex;

  const occupantsByHouse: Record<number, { label: string; isLagna?: boolean; isRetro?: boolean }[]> = {};
  for (let h = 1; h <= 12; h++) occupantsByHouse[h] = [];

  // Place Lagna in its TRUE house: House 1 in D1 & D9, or actual relative house from Moon in Chandra chart!
  if (mode === 'Chandra') {
    const lagnaFromMoon = ((chart.ascendantSignIndex - baseSignIdx + 12) % 12) + 1;
    occupantsByHouse[lagnaFromMoon].push({ label: abbr.Lagna, isLagna: true });
  } else {
    occupantsByHouse[1].push({ label: abbr.Lagna, isLagna: true });
  }

  for (const pName of PLANET_ORDER) {
    const pos = chart.planets[pName];
    const pSignIdx = mode === 'D9' ? calculateNavamshaSign(pos.longitude).signIndex : pos.signIndex;
    const h = ((pSignIdx - baseSignIdx + 12) % 12) + 1;
    occupantsByHouse[h].push({
      label: abbr[pName] + (pos.isRetrograde ? '*' : ''),
      isRetro: pos.isRetrograde,
    });
  }

  const modeBadge =
    mode === 'D1'
      ? langKey === 'or' ? 'ଲଗ୍ନ (D1)' : langKey === 'hi' ? 'लग्न (D1)' : 'Lagna D1'
      : mode === 'Chandra'
      ? langKey === 'or' ? 'ଚନ୍ଦ୍ର କୁଣ୍ଡଳୀ' : langKey === 'hi' ? 'चन्द्र कुण्डली' : 'Moon Chart'
      : langKey === 'or' ? 'ନବାଂଶ (D9)' : langKey === 'hi' ? 'नवांश (D9)' : 'Navamsha D9';

  const W = 336;
  const H = 196;
  const cellW = W / 4;
  const cellH = H / 4;

  const borderCol = dark
    ? accent === 'sky' ? '#38bdf8' : '#f472b6'
    : accent === 'sky' ? '#0369a1' : '#be185d';
  const cellBg = dark ? 'rgba(15, 23, 42, 0.78)' : '#fffdf8';
  const house1Bg = dark
    ? accent === 'sky' ? 'rgba(56, 189, 248, 0.14)' : 'rgba(244, 114, 182, 0.14)'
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

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={`w-full h-auto ${maxHeightClass}`}>
      <rect x="1" y="1" width={W - 2} height={H - 2} rx="5" fill={cellBg} stroke={borderCol} strokeWidth="2" />
      {CHOUKA_CELLS.map(({ house, col, row }) => {
        const x = col * cellW;
        const y = row * cellH;
        const signIdx = (baseSignIdx + house - 1) % 12;
        const occ = occupantsByHouse[house];
        const rows = [occ.slice(0, 3), occ.slice(3, 6), occ.slice(6)].filter(r => r.length > 0);
        return (
          <g key={house}>
            <rect
              x={x}
              y={y}
              width={cellW}
              height={cellH}
              fill={house === 1 ? house1Bg : cellBg}
              stroke={borderCol}
              strokeOpacity="0.6"
              strokeWidth="0.9"
            />
            <text x={x + 4} y={y + 11.5} fontSize="7.8" fontWeight="800" fill={metaInk}>
              {formatNumber(house)}·{rashiShort[signIdx]}
            </text>
            <line x1={x + 3} y1={y + 14.5} x2={x + cellW - 3} y2={y + 14.5} stroke={borderCol} strokeOpacity="0.22" strokeWidth="0.6" />
            {rows.length > 0 ? (
              rows.map((rowItems, rIdx) => (
                <text
                  key={rIdx}
                  x={x + cellW / 2}
                  y={y + 25.5 + rIdx * 10}
                  fontSize={rows.length >= 3 ? '8.2' : '8.9'}
                  fontWeight="800"
                  fill={bodyInk}
                  textAnchor="middle"
                >
                  {rowItems.map((item, idx) => (
                    <tspan
                      key={idx}
                      fill={item.isLagna ? lagnaInk : bodyInk}
                      fontWeight={item.isLagna ? '900' : '800'}
                    >
                      {idx > 0 ? ' · ' : ''}
                      {item.label}
                    </tspan>
                  ))}
                </text>
              ))
            ) : (
              <text x={x + cellW / 2} y={y + 33} fontSize="9.5" fill={subInk} opacity="0.4" textAnchor="middle">
                —
              </text>
            )}
          </g>
        );
      })}

      {/* Center 2x2 Royal Seal */}
      <rect x={cellW} y={cellH} width={cellW * 2} height={cellH * 2} fill={centerBg} stroke={borderCol} strokeWidth="1.5" />
      <rect x={cellW + 4} y={cellH + 4} width={cellW * 2 - 8} height={cellH * 2 - 8} rx="3" fill="none" stroke={borderCol} strokeOpacity="0.3" strokeWidth="0.8" />
      <text x={W / 2} y={H / 2 - 14} fontSize="8.8" fontWeight="900" fill={metaInk} textAnchor="middle">
        {modeBadge}
      </text>
      <text x={W / 2} y={H / 2 + 2} fontSize="12" fontWeight="900" fill={bodyInk} textAnchor="middle">
        {title.slice(0, 18)}
      </text>
      <text x={W / 2} y={H / 2 + 17} fontSize="8.5" fontWeight="700" fill={subInk} textAnchor="middle">
        {rashiShort[baseSignIdx]}{subtitle ? ` • ${subtitle}` : ''}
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
 * Preserves 100% real sidereal D1 / Chandra / D9 placements across screen & A4 PDF!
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
}> = ({
  chart,
  title,
  subtitle,
  mode = 'D1',
  chartStyle = 'east',
  dark = false,
  accent = 'sky',
  maxHeightClass = 'max-h-[146px]',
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
        />
      </div>
    );
  }

  const langKey = (language === 'or' || language === 'hi' ? language : 'en') as 'or' | 'hi' | 'en';
  const abbr = PLANET_ABBR[langKey];
  const rashiShort = RASHI_SHORT[langKey];

  const baseSignIdx =
    mode === 'D1'
      ? chart.ascendantSignIndex
      : mode === 'Chandra'
      ? chart.planets.Chandra.signIndex
      : calculateNavamshaSign(chart.ascendantDegree).signIndex;

  const occupantsByHouse: Record<number, { label: string; isLagna?: boolean }[]> = {};
  const occupantsBySign: Record<number, { label: string; isLagna?: boolean }[]> = {};
  for (let h = 1; h <= 12; h++) occupantsByHouse[h] = [];
  for (let s = 0; s < 12; s++) occupantsBySign[s] = [];

  const lagnaSignIdx = mode === 'D9' ? calculateNavamshaSign(chart.ascendantDegree).signIndex : chart.ascendantSignIndex;
  const lagnaHouse = mode === 'Chandra' ? ((chart.ascendantSignIndex - baseSignIdx + 12) % 12) + 1 : 1;
  occupantsByHouse[lagnaHouse].push({ label: abbr.Lagna, isLagna: true });
  occupantsBySign[lagnaSignIdx].push({ label: abbr.Lagna, isLagna: true });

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

  const modeBadge =
    mode === 'D1'
      ? langKey === 'or' ? 'ଲଗ୍ନ (D1)' : langKey === 'hi' ? 'लग्न (D1)' : 'Lagna D1'
      : mode === 'Chandra'
      ? langKey === 'or' ? 'ଚନ୍ଦ୍ର କୁଣ୍ଡଳୀ' : langKey === 'hi' ? 'चन्द्र कुण्डली' : 'Moon Chart'
      : langKey === 'or' ? 'ନବାଂଶ (D9)' : langKey === 'hi' ? 'नवांश (D9)' : 'Navamsha D9';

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
 * Milan Print Sheet — Royal 3-Page Colorful A4 Grantha Publication Layout.
 * Zero vertical crowding, vibrant royal Vedic typography & color-coded chapters,
 * complete app-to-PDF data parity across Odia, Hindi & English.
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
}) => {
  const { language, formatNumber, tNakshatra, tRashi, tGraha, tVerdict } = useI18n();
  const langKey = (language === 'or' || language === 'hi' ? language : 'en') as 'en' | 'hi' | 'or';
  const pick = (o: { en: string; hi: string; or: string }) => formatNumber(o[langKey] || o.en);
  const genDate = formatNumber(new Date().toLocaleDateString('en-GB'));
  const pct = result.compatibilityIndex;
  const totalPageCount = edition === 'summary_1p' ? 1 : edition === 'love_2p' ? 2 : 4;
  const isOdishaPrint = /odisha|orissa|puri|bhubaneswar|cuttack|ଓଡ଼ିଶା|ପୁରୀ|ଭୁବନେଶ୍ୱର/i.test(
    `${groomCity || ''} ${brideCity || ''}`
  );
  const sheetRef = useRef<HTMLDivElement>(null);

  const resolvedGroomChart =
    groomChart || calculateBirthChart(result.groomName || 'Groom', new Date(), 20.2961, 85.8245, 'Bhubaneswar', 'male');
  const resolvedBrideChart =
    brideChart || calculateBirthChart(result.brideName || 'Bride', new Date(), 19.8135, 85.8312, 'Puri', 'female');

  // Auto-fit each A4 page cleanly so long custom names/cities or notes never clip or spill
  useIsomorphicLayoutEffect(() => {
    const root = sheetRef.current;
    if (!root) return;
    fitMilanPages(Array.from(root.querySelectorAll<HTMLElement>('.milan-sheet-page:not(.milan-sheet-cover)')));
  }, [result, langKey, activePageFilter, previewMode]);

  const statusLabel = (s: string) => {
    if (s === 'auspicious') return langKey === 'or' ? 'ଶୁଭ' : langKey === 'hi' ? 'शुभ' : 'Auspicious';
    if (s === 'good') return langKey === 'or' ? 'ଉତ୍ତମ' : langKey === 'hi' ? 'उत्तम' : 'Good';
    if (s === 'mixed') return langKey === 'or' ? 'ମଧ୍ୟମ' : langKey === 'hi' ? 'मध्यम' : 'Average';
    return langKey === 'or' ? 'ଦୋଷ' : langKey === 'hi' ? 'दोष' : 'Dosha';
  };

  const statusBadgeClass = (s: string) => {
    if (s === 'auspicious') return 'status-badge badge-auspicious';
    if (s === 'good') return 'status-badge badge-good';
    if (s === 'mixed') return 'status-badge badge-mixed';
    return 'status-badge badge-dosha';
  };

  const overallStatus =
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

  const gotraGroomDisplay = result.gotra.gotraGroomI18n ? pick(result.gotra.gotraGroomI18n) : result.gotra.gotraGroom;
  const gotraBrideDisplay = result.gotra.gotraBrideI18n ? pick(result.gotra.gotraBrideI18n) : result.gotra.gotraBride;
  const taraGroomDisplay = result.taraTiming.taraGroomI18n ? pick(result.taraTiming.taraGroomI18n) : result.taraTiming.taraGroomFromBride;
  const taraBrideDisplay = result.taraTiming.taraBrideI18n ? pick(result.taraTiming.taraBrideI18n) : result.taraTiming.taraBrideFromGroom;
  const groomPlanets = result.groomSummary?.planets || [];
  const bridePlanets = result.brideSummary?.planets || [];
  const upcomingDates = (result.muhurta.upcomingVivahaDates || []).slice(0, 4);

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
        {formatNumber(result.totalScore)}/{formatNumber(36)} {langKey === 'or' ? 'ଗୁଣ' : langKey === 'hi' ? 'गुण' : 'Guna'} •{' '}
        {formatNumber(pct)}% • {tVerdict(result.verdict)}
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
  const acharyaBrand = entitlementService.getActiveAcharyaBranding();
  const acharyaQrTarget = acharyaBrand
    ? resolveSmartQrTarget(acharyaBrand.qrLink, acharyaBrand.phone)
    : '';

  const sealFooter = (pageNum: number) => (
    <div className="footer-seal" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px', flexWrap: 'wrap' }}>
      <span>
        ✦ {acharyaBrand
          ? [acharyaBrand.studioName, acharyaBrand.astrologerName, acharyaBrand.phone].filter(Boolean).join(' • ')
          : langKey === 'or'
          ? 'ଦିବ୍ୟଜ୍ୟୋତି • ବୈଦିକ ବିବାହ ମେଳକ (Google Play)'
          : langKey === 'hi'
          ? 'दिव्यज्योति • वैदिक विवाह मिलान (Google Play)'
          : 'DivyaJyoti • Vedic Vivaha Milan (Google Play)'} •{' '}
        {langKey === 'or' ? 'ଲାହିରୀ ଅୟନାଂଶ • ନିରୟଣ ଗଣନା' : langKey === 'hi' ? 'लाहिड़ी अयनांश • निरयन गणना' : 'Lahiri Ayanamsha • Sidereal Engine'}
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

  const domainBarColor = (score: number) =>
    score >= 75 ? '#059669' : score >= 55 ? '#0284c7' : score >= 40 ? '#d97706' : '#dc2626';

  const disclaimerBox = (
    <div className="book-disclaimer" data-disclaimer="jyotish" style={{ marginTop: '4px', padding: '4px 7px', fontSize: '7.6px', lineHeight: 1.32 }}>
      <b>
        {langKey === 'or'
          ? 'ଶାସ୍ତ୍ରୀୟ ବୈଦିକ ଜ୍ୟୋତିଷ ସୂଚନା (Disclaimer):'
          : langKey === 'hi'
          ? 'शास्त्रीय वैदिक ज्योतिष सूचना (Disclaimer):'
          : 'Vedic Jyotish Disclaimer:'}
      </b>{' '}
      {langKey === 'or'
        ? 'ଏହି ଯୋତକ ମେଳକ ରିପୋର୍ଟ ଶୁଦ୍ଧ ଲାହିରି ଚିତ୍ରପକ୍ଷ ଅୟନାଂଶ ଓ ଅଷ୍ଟକୂଟ-ନବାଂଶ ଶାସ୍ତ୍ରୀୟ ଗଣନା ଉପରେ ଆଧାରିତ. ଏହା କେବଳ ଶିକ୍ଷାଗତ, ଆଧ୍ୟାତ୍ମିକ ଓ ସାଂସ୍କୃତିକ ମାର୍ଗଦର୍ଶନ ନିମନ୍ତେ ଉଦ୍ଦିଷ୍ଟ — ଚିକିତ୍ସା, ଆଇନଗତ କିମ୍ବା ବ୍ୟକ୍ତିଗତ ନିଷ୍ପତ୍ତିର ବିକଳ୍ପ ନୁହେଁ.'
        : langKey === 'hi'
        ? 'यह गुण-मिलान रिपोर्ट शुद्ध लाहिड़ी चित्रपक्ष अयनांश व अष्टकूट-नवांश शास्त्रीय गणना पर आधारित है। यह केवल शैक्षणिक, आध्यात्मिक व सांस्कृतिक मार्गदर्शन हेतु है — चिकित्सा, कानूनी या व्यक्तिगत निर्णय का विकल्प नहीं है।'
        : 'This compatibility report is mathematically computed using Lahiri Chitra-Paksha sidereal ephemeris and classical Ashtakoota-Navamsha rules for educational, spiritual, and cultural guidance only; it does not substitute medical, legal, or personal counseling.'}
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
          verdict={tVerdict(result.verdict)}
          invocation={
            isOdishaPrint
              ? langKey === 'or' ? '॥ ଶ୍ରୀ ଗଣେଶାୟ ନମଃ ॥ ॥ ଶ୍ରୀଜଗନ୍ନାଥାୟ ନମଃ ॥' : langKey === 'hi' ? '॥ श्री गणेशाय नमः ॥ ॥ श्री जगन्नाथाय नमः ॥' : '॥ SRI GANESHAYA NAMAH ॥ ॥ SRI JAGANNATHAYA NAMAH ॥'
              : langKey === 'or' ? '॥ ଶ୍ରୀ ଗଣେଶାୟ ନମଃ ॥' : langKey === 'hi' ? '॥ श्री गणेशाय नमः ॥' : '॥ SRI GANESHAYA NAMAH ॥'
          }
          logoUrl={acharyaBrand?.logoDataUrl || brandLogoUrl}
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
                        alt="DivyaJyoti Vedic Panchang Official Logo"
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
                          ? 'ପ୍ରେମ ବିବାହ ଓ ପରିବାର ସମ୍ମତି ଶାସ୍ତ୍ରୀୟ ବିବରଣୀ'
                          : langKey === 'hi'
                          ? 'प्रेम विवाह एवं परिवार सहमति शास्त्रीय रिपोर्ट'
                          : 'Love Marriage & Family-Approval Shastra Report'
                        : langKey === 'or'
                        ? 'କୁଣ୍ଡଳୀ ଯୋଟକ ମେଳକ ବିବରଣୀ (ରାଜକୀୟ ଗ୍ରନ୍ଥ)'
                        : langKey === 'hi'
                        ? 'कुण्डली योटक मिलान विवरण (राजकीय ग्रन्थ)'
                        : 'Royal Vedic Kundali Matching Grantha'}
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
                    {formatNumber(result.totalScore)} / {formatNumber(36)}{' '}
                    <span style={{ fontSize: '9px', fontWeight: 700, color: '#b45309' }}>({formatNumber(result.percentage)}%)</span>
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
                    {langKey === 'or' ? 'ସମଗ୍ର ସୂଚକାଙ୍କ' : langKey === 'hi' ? 'समग्र सूचकांक' : 'Holistic Index'}
                  </div>
                  <div style={{ fontSize: '13.5px', fontWeight: 900, color: '#312e81', marginTop: '1px' }}>
                    {formatNumber(pct)}%
                    {result.navamshaCompatibility && (
                      <span style={{ fontSize: '8.5px', fontWeight: 700, color: '#4338ca' }}>
                        {' '}· D9 {formatNumber(result.navamshaCompatibility.score)}%
                      </span>
                    )}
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
                    {langKey === 'or' ? 'ଶାସ୍ତ୍ରୀୟ ନିର୍ଣ୍ଣୟ' : langKey === 'hi' ? 'शास्त्रीय निर्णय' : 'Vedic Verdict'}
                  </div>
                  <div style={{ fontSize: '11.5px', fontWeight: 900, color: verdictPalette.text, marginTop: '2px', lineHeight: 1.25 }}>
                    {tVerdict(result.verdict)}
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
                    {langKey === 'or' ? 'ରିପୋର୍ଟ ତାରିଖ' : langKey === 'hi' ? 'रिपोर्ट तिथि' : 'Report Date'}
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
                    : 'Chapter 1 — Birth Profiles & Dual Lagna Kundali Chakras'}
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
                    <td className="font-bold bg-amber-50/60">{langKey === 'or' ? 'ଜନ୍ମ ତାରିଖ ଓ ସମୟ' : langKey === 'hi' ? 'जन्म तिथि और समय' : 'Birth Date & Time'}</td>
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
                      {result.groomSummary?.navamshaLagnaSign ? ` · D9 ${shortRashi(result.groomSummary.navamshaLagnaSign)}` : ''}
                    </td>
                    <td>
                      {brideLagna}
                      {result.brideSummary?.navamshaLagnaSign ? ` · D9 ${shortRashi(result.brideSummary.navamshaLagnaSign)}` : ''}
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
              <div className="milan-dual-chakra-row">
                <div className="milan-chakra-box" style={{ borderColor: '#0284c7', background: '#f8fafc' }}>
                  <MilanRegionalChakraSvg
                    chart={resolvedGroomChart}
                    title={result.groomName}
                    subtitle={langKey === 'or' ? 'ବର ଜନ୍ମ ଚକ୍ର' : langKey === 'hi' ? 'वर जन्म चक्र' : 'Groom D1'}
                    mode="D1"
                    chartStyle={chartStyle}
                    dark={false}
                    accent="sky"
                    maxHeightClass="max-h-[146px]"
                  />
                </div>
                <div className="milan-chakra-box" style={{ borderColor: '#db2777', background: '#fdf2f8' }}>
                  <MilanRegionalChakraSvg
                    chart={resolvedBrideChart}
                    title={result.brideName}
                    subtitle={langKey === 'or' ? 'କନ୍ୟା ଜନ୍ମ ଚକ୍ର' : langKey === 'hi' ? 'कन्या जन्म चक्र' : 'Bride D1'}
                    mode="D1"
                    chartStyle={chartStyle}
                    dark={false}
                    accent="pink"
                    maxHeightClass="max-h-[146px]"
                  />
                </div>
              </div>

              {/* Chapter 2: Ashtakoot 8-Kootas Table */}
              <div className="milan-sec-head milan-sec-head-indigo">
                <span>
                  {langKey === 'or'
                    ? 'ଅଧ୍ୟାୟ ୨ — ଅଷ୍ଟକୂଟ ବିଶ୍ଳେଷଣ (୩୬ ଗୁଣ)'
                    : langKey === 'hi'
                    ? 'अध्याय २ — अष्टकूट विश्लेषण (३६ गुण)'
                    : 'Chapter 2 — Classical Ashtakoot 8-Kootas Analysis'}
                </span>
                <span className="milan-sec-sub-light">
                  {langKey === 'or'
                    ? `ମୋଟ: ${formatNumber(result.totalScore)}/${formatNumber(36)} ଗୁଣ`
                    : langKey === 'hi'
                    ? `कुल: ${formatNumber(result.totalScore)}/${formatNumber(36)} गुण`
                    : `Total: ${result.totalScore}/36 Guna`}
                </span>
              </div>
              <table className="milan-table">
                <thead>
                  <tr>
                    <th style={{ width: '18%' }}>{langKey === 'or' ? 'କୂଟ' : langKey === 'hi' ? 'कूट' : 'Koota'}</th>
                    <th style={{ width: '15%', textAlign: 'center' }}>{langKey === 'or' ? 'ଅଙ୍କ' : langKey === 'hi' ? 'अंक' : 'Score'}</th>
                    <th style={{ width: '14%', textAlign: 'center' }}>{langKey === 'or' ? 'ସ୍ଥିତି' : langKey === 'hi' ? 'स्थिति' : 'Status'}</th>
                    <th style={{ width: '53%' }}>{langKey === 'or' ? 'ବିବରଣୀ ଓ ଫଳାଫଳ' : langKey === 'hi' ? 'विवरण एवं फलादेश' : 'Analysis & Interpretation'}</th>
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
                      {formatNumber(result.totalScore)}/{formatNumber(36)}
                    </td>
                    <td style={{ textAlign: 'center', background: '#fef3c7' }}>
                      <span className={statusBadgeClass(overallStatus)}>{tVerdict(result.verdict)}</span>
                    </td>
                    <td style={{ color: '#78350f', background: '#fef3c7' }}>
                      {langKey === 'or'
                        ? result.totalScore >= 18
                          ? `ପାରମ୍ପରିକ ୧୮-ଗୁଣ ସୀମା ପୂରଣ (${formatNumber(result.percentage)}%)। ଏହା ଶାସ୍ତ୍ରୀୟ ମେଳକ ସୂଚକ।`
                          : `ପାରମ୍ପରିକ ୧୮-ଗୁଣ ସୀମା ପୂରଣ ହୋଇନାହିଁ (${formatNumber(result.percentage)}%)। ବିସ୍ତୃତ ଜ୍ୟୋତିଷ ବିଚାର କରନ୍ତୁ।`
                        : langKey === 'hi'
                        ? result.totalScore >= 18
                          ? `पारंपरिक १८-गुण सीमा पूर्ण (${formatNumber(result.percentage)}%)। यह शास्त्रीय मिलान संकेतक है।`
                          : `पारंपरिक १८-गुण सीमा पूर्ण नहीं (${formatNumber(result.percentage)}%)। विस्तृत परामर्श आवश्यक है।`
                        : result.totalScore >= 18
                        ? `Traditional 18-guna threshold achieved (${result.percentage}%). Classical Vedic compatibility indicator.`
                        : `Below 18-guna threshold (${result.percentage}%). Detailed astrological consultation recommended.`}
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
                    ? '✦ ଦିବ୍ୟଜ୍ୟୋତି ମାଗଣା ସଂକ୍ଷିପ୍ତ ବିବରଣୀ • ସମ୍ପୂର୍ଣ୍ଣ ୪-ପୃଷ୍ଠା ଗ୍ରନ୍ଥ ପାଇଁ Google Play ଆପ୍ ଖୋଲନ୍ତୁ ✦'
                    : langKey === 'hi'
                    ? '✦ दिव्यज्योति निःशुल्क संक्षिप्त रिपोर्ट • संपूर्ण ४-पृष्ठ ग्रंथ हेतु Google Play ऐप खोलें ✦'
                    : '✦ DivyaJyoti Free Summary Edition • Unlock Ad-Free 2P/4P Royal PDF in App ✦'}
                </div>
              )}
              {edition === 'summary_1p' && disclaimerBox}
            </div>
            {sealFooter(1)}
          </div>
        </div>

      {/* ================= EDITION B: PAGE 2 OF 2-PAGE LOVE MARRIAGE & FAMILY APPROVAL CERTIFICATE ================= */}
      {edition === 'love_2p' && (
        <div className={`milan-sheet-page milan-sheet-page-2 ${activePageFilter !== 0 && activePageFilter !== 2 ? 'milan-page-screen-hidden' : ''}`}>
          <div className="milan-page-border-frame">
            <RoyalCornerOrnament pos="tl" />
            <RoyalCornerOrnament pos="tr" />
            <RoyalCornerOrnament pos="bl" />
            <RoyalCornerOrnament pos="br" />
            <div className="milan-page-content-fit">
              {runningBanner(2)}
              {/* The love "soulmate %" section had no classical source (shastra check, 19 Dec 2026) */}
              {result.loveMarriageAnalysis && (<>

              <div className="milan-sec-head milan-sec-head-royal" style={{ marginTop: 0 }}>
                <span>
                  {langKey === 'or'
                    ? 'ପ୍ରେମ ବିବାହ, ଆତ୍ମ-ସଂଯୋଗ (D9 + ଜୈମିନୀ) ଓ ପରିବାର ସମ୍ମତି ବିଶ୍ଳେଷଣ'
                    : langKey === 'hi'
                    ? 'प्रेम विवाह, आत्म-संयोग (D9 + जैमिनी) एवं परिवार सहमति विश्लेषण'
                    : 'Love Marriage, Soulmate Synergy (D9 + Jaimini) & Family Approval Dossier'}
                </span>
                <span className="milan-sec-sub-light">
                  {formatNumber(result.loveMarriageAnalysis.soulmateScore)}% • {pick(result.loveMarriageAnalysis.verdictBadge)}
                </span>
              </div>

              <div className="milan-note-box" style={{ background: '#fdf2f8', borderColor: '#f472b6', borderLeftColor: '#db2777', color: '#500724' }}>
                <b>
                  {langKey === 'or'
                    ? 'ମାତା-ପିତା ଓ ଗୁରୁଜନଙ୍କ ପାଇଁ ଶାସ୍ତ୍ରୀୟ ଆଶ୍ୱାସନା:'
                    : langKey === 'hi'
                    ? 'माता-पिता व वरिष्ठजनों हेतु शास्त्रीय आश्वासन:'
                    : 'Shastric Reassurance for Parents & Elders:'}
                </b>{' '}
                {pick(result.loveMarriageAnalysis.parentsReassurance)}
              </div>

              <table className="milan-table">
                <thead>
                  <tr>
                    <th style={{ width: '26%' }}>{langKey === 'or' ? 'ପ୍ରେମ ଓ ଦାମ୍ପତ୍ୟ ସ୍ତମ୍ଭ' : langKey === 'hi' ? 'प्रेम व दांपत्य स्तंभ' : 'Couple Harmony Pillar'}</th>
                    <th style={{ width: '14%', textAlign: 'center' }}>{langKey === 'or' ? 'ଶକ୍ତି' : langKey === 'hi' ? 'बल' : 'Score'}</th>
                    <th style={{ width: '60%' }}>{langKey === 'or' ? 'ସକାରାତ୍ମକ ଶାସ୍ତ୍ରୀୟ ଫଳାଫଳ' : langKey === 'hi' ? 'सकारात्मक शास्त्रीय फलादेश' : 'Vedic Insight'}</th>
                  </tr>
                </thead>
                <tbody>
                  {result.loveMarriageAnalysis.cards.map((c) => (
                    <tr key={c.id}>
                      <td className="font-bold bg-amber-50/50">
                        <div>{pick(c.title)}</div>
                        <div style={{ fontSize: '8px', color: '#92400e', marginTop: '1px' }}>{pick(c.astroBasis)}</div>
                      </td>
                      <td style={{ textAlign: 'center', fontWeight: 900, color: domainBarColor(c.score) }}>
                        {formatNumber(c.score)}%
                      </td>
                      <td>{pick(c.body)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              </>)}
              {upcomingDates.length > 0 && (
                <>
                  <div className="milan-sec-head milan-sec-head-teal">
                    <span>
                      {langKey === 'or'
                        ? 'ଗୁରୁ-ଶୁକ୍ର ଉଦୟ ଓ ତାରା-ଶୁଦ୍ଧ ଆଗାମୀ ବିବାହ ମୁହୂର୍ତ୍ତ'
                        : langKey === 'hi'
                        ? 'गुरु-शुक्र उदय व तारा-शुद्ध आगामी शुभ विवाह मुहूर्त'
                        : 'Upcoming Guru-Shukra Pure Auspicious Wedding Muhurtas'}
                    </span>
                  </div>
                  <table className="milan-table">
                    <thead>
                      <tr>
                        <th>{langKey === 'or' ? 'ତାରିଖ' : langKey === 'hi' ? 'तिथि' : 'Date'}</th>
                        <th>{langKey === 'or' ? 'ବାର' : langKey === 'hi' ? 'वार' : 'Day'}</th>
                        <th>{langKey === 'or' ? 'ପକ୍ଷ ଓ ତିଥି' : langKey === 'hi' ? 'पक्ष व तिथि' : 'Paksha & Tithi'}</th>
                        <th>{langKey === 'or' ? 'ନକ୍ଷତ୍ର ଓ ଶୁଦ୍ଧତା' : langKey === 'hi' ? 'नक्षत्र व शुद्धता' : 'Star & Purity'}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {upcomingDates.map((m) => (
                        <tr key={m.dateIso}>
                          <td className="font-bold">{pick(m.displayDate)}</td>
                          <td>{pick(m.weekday)}</td>
                          <td>{pick(m.tithi)}</td>
                          <td>{tNakshatra(m.nakshatra)} ({formatNumber(m.auspiciousScore)}%)</td>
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
                        ? 'ସରଳ ମଙ୍ଗଳ ଆଶୀର୍ବାଦ ଓ ଶାନ୍ତି ବିଧି'
                        : langKey === 'hi'
                        ? 'सरल मंगल आशीर्वाद एवं शांति उपाय विधि'
                        : 'Simple Shastric Harmony & Blessing Protocol'}
                    </span>
                  </div>
                  <table className="milan-table">
                    <tbody>
                      {result.shastricUpayaPlan.items.slice(0, 3).map((it) => (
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

      {/* ================= PAGE 2: SYNASTRY MANDALA + YOGAS + D9 + KALATRA + 4 CHARTS + 8 DOMAINS ================= */}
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
                    ? 'ଅଧ୍ୟାୟ ୩ — ଗ୍ରହ ମେଳକ ମଣ୍ଡଳ, ନବାଂଶ (D9) ଓ କଳତ୍ର ଭାବ'
                    : langKey === 'hi'
                    ? 'अध्याय ३ — ग्रह मिलान मण्डल, नवांश (D9) व कलत्र भाव'
                    : 'Chapter 3 — Cosmic Synastry Mandala, D9 & 7th House Yogas'}
                </span>
                <span className="milan-sec-sub-light">
                  {langKey === 'or'
                    ? 'ରଜ୍ଜୁ • ବେଧ • ମହେନ୍ଦ୍ର • ସ୍ତ୍ରୀ ଦୀର୍ଘ • D9'
                    : langKey === 'hi'
                    ? 'रज्जु • वेध • महेन्द्र • स्त्री दीर्घ • D9'
                    : 'Rajju • Vedha • Mahendra • D9 • 7th'}
                </span>
              </div>

              <div className="milan-synastry-row">
                <div className="milan-synastry-mandala-box">
                  <div className="text-[9px] font-black text-amber-950 text-center mb-0.5">
                    {langKey === 'or'
                      ? 'ନିରୟଣ ଗ୍ରହ ମେଳକ ମଣ୍ଡଳ (☽ ♀ ♂ L)'
                      : langKey === 'hi'
                      ? 'निरयन ग्रह मिलान मण्डल (☽ ♀ ♂ L)'
                      : 'Sidereal Synastry Mandala (☽ ♀ ♂ L)'}
                  </div>
                  <MilanSynastryMandalaSvg
                    groomChart={resolvedGroomChart}
                    brideChart={resolvedBrideChart}
                    result={result}
                    dark={false}
                  />
                  <div className="flex items-center justify-center gap-3 text-[8.5px] font-bold text-stone-700 mt-1 pb-1 leading-normal">
                    <span><PartnerDot color="#0284c7" size={7} />{result.groomName}</span>
                    <span><PartnerDot color="#db2777" size={7} />{result.brideName}</span>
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
                          {formatNumber(result.mahendra.valueText)}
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
                          {formatNumber(result.streeDeergha.valueText)}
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
                      <span className={statusBadgeClass(result.gotra.sameGotra ? 'dosha' : 'auspicious')}>
                        {result.gotra.sameGotra
                          ? langKey === 'or' ? 'ସମାନ ଗୋତ୍ର' : langKey === 'hi' ? 'समान गोत्र' : 'Same Gotra'
                          : statusLabel('auspicious')}
                      </span>
                    </div>
                    <div className="text-[8.4px] text-stone-700 mt-0.5">{pick(result.gotra.note)}</div>
                  </div>
                </div>
              </div>

              {(result.navamshaCompatibility || result.kalatraAnalysis) && (
                <div style={{ display: 'grid', gridTemplateColumns: result.navamshaCompatibility && result.kalatraAnalysis ? '1fr 1fr' : '1fr', gap: '6px', marginBottom: '5px' }}>
                  {result.navamshaCompatibility && (
                    <div className="milan-note-box" style={{ margin: 0, background: '#eef2ff', borderColor: '#a5b4fc', borderLeftColor: '#4f46e5', color: '#1e1b4b' }}>
                      <b>
                        {langKey === 'or'
                          ? `ନବାଂଶ (D9) ବଳ (${formatNumber(result.navamshaCompatibility.score)}%):`
                          : langKey === 'hi'
                          ? `नवांश (D9) बल (${formatNumber(result.navamshaCompatibility.score)}%):`
                          : `Navamsha (D9) Synergy (${result.navamshaCompatibility.score}%):`}
                      </b>{' '}
                      {pick(result.navamshaCompatibility.lagnaRelation)} • {pick(result.navamshaCompatibility.moonRelation)}
                    </div>
                  )}
                  {result.kalatraAnalysis && (
                    <div className="milan-note-box" style={{ margin: 0, background: '#fdf2f8', borderColor: '#f9a8d4', borderLeftColor: '#db2777', color: '#500724' }}>
                      <b>
                        {langKey === 'or'
                          ? `୭ମ ଭାବ / କଳତ୍ର ବଳ (${formatNumber(result.kalatraAnalysis.score)}%):`
                          : langKey === 'hi'
                          ? `सप्तम भाव / कलत्र बल (${formatNumber(result.kalatraAnalysis.score)}%):`
                          : `7th House / Kalatra Strength (${result.kalatraAnalysis.score}%):`}
                      </b>{' '}
                      {pick(result.kalatraAnalysis.lordRelation)} — {pick(result.kalatraAnalysis.note)}
                    </div>
                  )}
                </div>
              )}

              {/* Chapter 4: 4 Visual Charts */}
              <div className="milan-sec-head milan-sec-head-indigo">
                <span>
                  {langKey === 'or'
                    ? 'ଅଧ୍ୟାୟ ୪ — ଚତୁର୍ବିଧ ଜ୍ୟୋତିଷ ଚିତ୍ରଲେଖ (ଗ୍ରାଫ୍)'
                    : langKey === 'hi'
                    ? 'अध्याय ४ — चतुर्विध ज्योतिष आलेख (ग्राफ़)'
                    : 'Chapter 4 — Visual Analytical Charts'}
                </span>
                <span className="milan-sec-sub-light">
                  {langKey === 'or' ? '୪ ଗ୍ରାଫିକ୍ସ ଆଲେଖ୍ୟ' : langKey === 'hi' ? '४ ग्राफ़िक्स विश्लेषण' : '4 Charts'}
                </span>
              </div>
              <MilanChartsView result={result} printMode={true} compactPrint={true} />

              {/* Chapter 5: 6 life areas (health and children were removed, 19 Dec 2026) */}
              {result.lifeDomains.length > 0 && (<>
              <div className="milan-sec-head milan-sec-head-teal">
                <span>
                  {langKey === 'or'
                    ? 'ଅଧ୍ୟାୟ ୫ — ଜୀବନର ୬ କ୍ଷେତ୍ର ଅନୁକୂଳତା'
                    : langKey === 'hi'
                    ? 'अध्याय ५ — जीवन के ६ क्षेत्र अनुकूलता'
                    : 'Chapter 5 — 6 Life Areas Compatibility'}
                </span>
                <span className="milan-sec-sub-light">
                  {langKey === 'or' ? '୦–୧୦୦% ସୂଚକ' : langKey === 'hi' ? '०–१००% सूचक' : '0–100% Score'}
                </span>
              </div>
              <table className="milan-table">
                <thead>
                  <tr>
                    <th style={{ width: '24%' }}>{langKey === 'or' ? 'ଜୀବନ କ୍ଷେତ୍ର' : langKey === 'hi' ? 'जीवन क्षेत्र' : 'Life Domain'}</th>
                    <th style={{ width: '20%', textAlign: 'center' }}>{langKey === 'or' ? 'ଅନୁକୂଳତା' : langKey === 'hi' ? 'अनुकूलता' : 'Score'}</th>
                    <th style={{ width: '56%' }}>{langKey === 'or' ? 'ଶାସ୍ତ୍ରୀୟ ବିଶ୍ଳେଷଣ' : langKey === 'hi' ? 'शास्त्रीय विश्लेषण' : 'Astrological Basis'}</th>
                  </tr>
                </thead>
                <tbody>
                  {result.lifeDomains.map(d => (
                    <tr key={d.key}>
                      <td className="font-bold bg-amber-50/40">{pick(d.label)}</td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <div style={{ flex: 1, height: '6px', background: '#e2e8f0', borderRadius: '99px', overflow: 'hidden' }}>
                            <div style={{ width: `${d.score}%`, height: '100%', background: domainBarColor(d.score), borderRadius: '99px' }} />
                          </div>
                          <span style={{ fontWeight: 900, fontSize: '9px', color: domainBarColor(d.score), minWidth: '28px', textAlign: 'right' }}>
                            {formatNumber(d.score)}%
                          </span>
                        </div>
                      </td>
                      <td>{pick(d.note)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              </>)}
            </div>
            {sealFooter(2)}
          </div>
        </div>

      {/* ================= PAGE 3: 7 DOSHAS + 9 PLANETS (+D9) + UPCOMING VIVAHA MUHURTAS + REMEDIES ================= */}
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
                    : 'Chapter 5 — Comprehensive 7-Dosha Checks & Mitigations'}
                </span>
                <span className="milan-sec-sub-light">
                  {langKey === 'or'
                    ? 'ମାଙ୍ଗଳିକ • ନାଡ଼ି • ଭକୂଟ • ଗଣ • ରଜ୍ଜୁ • ବେଧ • ଗୋତ୍ର'
                    : langKey === 'hi'
                    ? 'मांगलिक • नाड़ी • भकूट • गण • रज्जु • वेध • गोत्र'
                    : 'All 7 Dosha Checks'}
                </span>
              </div>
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
                        <td className="font-bold" style={{ background: rowBg, color: ok ? '#065f46' : '#991b1b' }}>{pick(d.label)}</td>
                        <td style={{ textAlign: 'center', background: rowBg }}>
                          <span className={d.unsure ? 'status-badge' : ok ? 'status-badge badge-auspicious' : 'status-badge badge-dosha'}>
                            {d.unsure
                              ? langKey === 'or' ? 'ନିଶ୍ଚିତ ନୁହେଁ' : langKey === 'hi' ? 'पक्का नहीं' : 'Not sure'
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

              {/* Chapter 7: 9-Planet Partner Planetary + D9 Tables */}
              {groomPlanets.length > 0 && bridePlanets.length > 0 && (
                <>
                  <div className="milan-sec-head milan-sec-head-indigo">
                    <span>
                      {langKey === 'or'
                        ? 'ଅଧ୍ୟାୟ ୬ — ବର ଓ କନ୍ୟାଙ୍କ ନବଗ୍ରହ ନିରୟଣ ସ୍ଫୁଟ ଓ ନବାଂଶ (D9)'
                        : langKey === 'hi'
                        ? 'अध्याय ६ — वर व कन्या की नवग्रह निरयन स्थिति व नवांश (D9)'
                        : 'Chapter 6 — Partner 9-Planet Sidereal & Navamsha (D9) Table'}
                    </span>
                    <span className="milan-sec-sub-light">
                      {langKey === 'or' ? 'ରାଶି • ଅଂଶ/ଭା • ନକ୍ଷତ୍ର • D9 (*ବକ୍ରୀ)' : langKey === 'hi' ? 'राशि • अंश/भा • नक्षत्र • D9 (*वक्री)' : 'Sign • Deg/H • Star • D9 (*Retro)'}
                    </span>
                  </div>
                  <div className="milan-planet-grid">
                    {[
                      {
                        title: `${result.groomName} • ${groomLagna}`,
                        dot: '#0284c7',
                        headerBg: '#e0f2fe',
                        headerText: '#0c4a6e',
                        borderCol: '#0284c7',
                        boxBg: '#f8fafc',
                        list: groomPlanets,
                      },
                      {
                        title: `${result.brideName} • ${brideLagna}`,
                        dot: '#db2777',
                        headerBg: '#fce7f3',
                        headerText: '#831843',
                        borderCol: '#db2777',
                        boxBg: '#fdf2f8',
                        list: bridePlanets,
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
                                  <td className="text-center">
                                    {formatNumber(p.degreeInSign.toFixed(1))}°/{formatNumber(p.house)}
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

              {/* Chapter 8: Dasha Sync, Real Astronomical Vivaha Muhurtas & Remedies */}
              <div className="milan-sec-head milan-sec-head-teal">
                <span>
                  {langKey === 'or'
                    ? 'ଅଧ୍ୟାୟ ୭ — ଗୁରୁ-ଶୁକ୍ର ଶୁଦ୍ଧ ବିବାହ ମୁହୂର୍ତ୍ତ ଓ ବୈଦିକ ଉପାୟ'
                    : langKey === 'hi'
                    ? 'अध्याय ७ — गुरु-शुक्र शुद्ध विवाह मुहूर्त व वैदिक उपाय'
                    : 'Chapter 7 — Pure Vivaha Muhurtas & Vedic Remedies'}
                </span>
              </div>

              <div className="milan-note-box">
{result.dashaSync && (
<>
                <b>{langKey === 'or' ? 'ବିଂଶୋତ୍ତରୀ ଦଶା:' : langKey === 'hi' ? 'विंशोत्तरी दशा:' : 'Dasha Sync:'}</b>{' '}
                {pick(result.dashaSync!.note)}
                {result.dashaSync!.nextTransitions.length > 0 && (
                  <span>
                    {' • '}
                    {result.dashaSync!.nextTransitions
                      .map(tr => `${tr.who === 'groom' ? result.groomName : result.brideName}: ${formatNumber(tr.date)} → ${tGraha(tr.to)}`)
                      .join(' | ')}
                  </span>
                )}
</>
)}
                {result.muhurta.dashaSandhiWarnings.length > 0 && (
                  <span>
                    {' • '}
                    <b style={{ color: '#b91c1c' }}>{langKey === 'or' ? 'ସନ୍ଧି:' : langKey === 'hi' ? 'संधि:' : 'Sandhi:'}</b>{' '}
                    {result.muhurta.dashaSandhiWarnings.map(w => pick(w)).join(' ')}
                  </span>
                )}
              </div>

              {upcomingDates.length > 0 && (
                <table className="milan-table">
                  <thead>
                    <tr>
                      <th style={{ width: '21%', background: '#ecfdf5', color: '#065f46' }}>{langKey === 'or' ? 'ଶୁଭ ବିବାହ ତାରିଖ' : langKey === 'hi' ? 'शुभ विवाह तिथि' : 'Auspicious Date'}</th>
                      <th style={{ width: '13%', background: '#ecfdf5', color: '#065f46' }}>{langKey === 'or' ? 'ବାର' : langKey === 'hi' ? 'वार' : 'Day'}</th>
                      <th style={{ width: '23%', background: '#ecfdf5', color: '#065f46' }}>{langKey === 'or' ? 'ତିଥି' : langKey === 'hi' ? 'तिथि' : 'Tithi'}</th>
                      <th style={{ width: '19%', background: '#ecfdf5', color: '#065f46' }}>{langKey === 'or' ? 'ନକ୍ଷତ୍ର' : langKey === 'hi' ? 'नक्षत्र' : 'Nakshatra'}</th>
                      <th style={{ width: '24%', background: '#ecfdf5', color: '#065f46' }}>{langKey === 'or' ? 'ବର / ବଧୂ ତାରା (ଶୁଦ୍ଧ)' : langKey === 'hi' ? 'वर / वधू तारा (शुद्ध)' : 'Partner Tara & Purity'}</th>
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
                          {pick(m.groomTara)} / {pick(m.brideTara)}{' '}
                          <span className="status-badge badge-auspicious" style={{ padding: '0px 5px 3px 5px', fontSize: '8px' }}>
                            {formatNumber(m.auspiciousScore)}%
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}

              <table className="milan-table">
                <thead>
                  <tr>
                    <th style={{ width: '7%', textAlign: 'center', background: '#fef3c7', color: '#78350f' }}>#</th>
                    <th style={{ width: '93%', background: '#fef3c7', color: '#78350f' }}>
                      {langKey === 'or'
                        ? 'ଶାସ୍ତ୍ରୋକ୍ତ ଶୁଭ ଫଳପ୍ରଦ ବୈଦିକ ଉପଚାର ଓ ଆଶୀର୍ବାଦ'
                        : langKey === 'hi'
                        ? 'शास्त्रोक्त शुभ फलप्रद वैदिक उपाय एवं आशीर्वाद'
                        : 'Prescribed Shastriya Vedic Remedies'}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {result.remedies.slice(0, 4).map((r, i) => (
                    <tr key={i}>
                      <td className="text-center font-bold bg-amber-50/60" style={{ color: '#92400e' }}>{formatNumber(i + 1)}</td>
                      <td>✦ {pick(r)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {sealFooter(3)}
          </div>
        </div>

      {/* ================= PAGE 4: POST-MARRIAGE DAMPATYA FORECAST + TIMELINE + SHASTRIYA UPAYA PROTOCOL ================= */}
      <div className={`milan-sheet-page milan-sheet-page-4 ${activePageFilter !== 0 && activePageFilter !== 4 ? 'milan-page-screen-hidden' : ''}`}>
        <div className="milan-page-border-frame">
          <RoyalCornerOrnament pos="tl" />
          <RoyalCornerOrnament pos="tr" />
          <RoyalCornerOrnament pos="bl" />
          <RoyalCornerOrnament pos="br" />
          <div className="milan-page-content-fit">
            {runningBanner(4)}

            {/* Chapter 9: Post-Marriage Married Life Forecast (Dampatya Jibana Phala) */}
            {result.dampatyaForecast && (<>
            <div className="milan-sec-head milan-sec-head-royal" style={{ marginTop: 0 }}>
              <span>
                {langKey === 'or'
                  ? 'ଅଧ୍ୟାୟ ୯ — ବିବାହ ପରବର୍ତ୍ତୀ ଦାମ୍ପତ୍ୟ ଜୀବନ ଫଳାଫଳ (୫ ସ୍ତମ୍ଭ ଓ ମହାଦଶା କାଳଚକ୍ର)'
                  : langKey === 'hi'
                  ? 'अध्याय ९ — विवाह उपरांत दांपत्य जीवन फल (५ स्तंभ व महादशा कालचक्र)'
                  : 'Chapter 9 — Post-Marriage Married Life Forecast (Dampatya Jibana Phala)'}
              </span>
              <span className="milan-sec-sub-light">
                {langKey === 'or' ? 'ଗ୍ରହ ଆଧାରିତ ଗଣନା' : langKey === 'hi' ? 'ग्रह आधारित गणना' : 'Chart-based Forecast'}
              </span>
            </div>
            </>)}

            {result.dampatyaForecast && (
              <>
                <div
                  className="milan-note-box"
                  style={{
                    background: '#fffbeb',
                    borderColor: '#f59e0b',
                    borderLeftColor: '#b45309',
                    color: '#451a03',
                    marginBottom: '5px',
                  }}
                >
                  <b>
                    {langKey === 'or'
                      ? 'ସମଗ୍ର ଦାମ୍ପତ୍ୟ ସାରାଂଶ:'
                      : langKey === 'hi'
                      ? 'समग्र दांपत्य सारांश:'
                      : 'Married Life Summary:'}
                  </b>{' '}
                  {pick(result.dampatyaForecast.summary)}
                </div>

                {/* 5 Core Marital Pillars Table */}
                <table className="milan-table">
                  <thead>
                    <tr>
                      <th style={{ width: '21%', background: '#fef3c7', color: '#78350f' }}>
                        {langKey === 'or' ? 'ଦାମ୍ପତ୍ୟ ସ୍ତମ୍ଭ' : langKey === 'hi' ? 'दांपत्य स्तंभ' : 'Marital Pillar'}
                      </th>
                      <th style={{ width: '16%', textAlign: 'center', background: '#fef3c7', color: '#78350f' }}>
                        {langKey === 'or' ? 'ଶକ୍ତି' : langKey === 'hi' ? 'बल' : 'Strength'}
                      </th>
                      <th style={{ width: '43%', background: '#fef3c7', color: '#78350f' }}>
                        {langKey === 'or' ? 'ବିବାହ ପରବର୍ତ୍ତୀ ଫଳାଫଳ' : langKey === 'hi' ? 'विवाह उपरांत फलादेश' : 'Post-Marriage Outlook'}
                      </th>
                      <th style={{ width: '20%', background: '#fef3c7', color: '#78350f' }}>
                        {langKey === 'or' ? 'ଜ୍ୟୋତିଷ ଆଧାର' : langKey === 'hi' ? 'ज्योतिष आधार' : 'Astrological Basis'}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.dampatyaForecast.pillars.map((pillar) => (
                      <tr key={pillar.key}>
                        <td className="font-bold bg-amber-50/40" style={{ color: '#78350f' }}>
                          {pick(pillar.title)}
                        </td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                            <div style={{ flex: 1, height: '5px', background: '#e2e8f0', borderRadius: '99px', overflow: 'hidden' }}>
                              <div
                                style={{
                                  width: `${pillar.score}%`,
                                  height: '100%',
                                  background: domainBarColor(pillar.score),
                                  borderRadius: '99px',
                                }}
                              />
                            </div>
                            <span style={{ fontWeight: 900, fontSize: '8.5px', color: domainBarColor(pillar.score) }}>
                              {formatNumber(pillar.score)}%
                            </span>
                          </div>
                        </td>
                        <td>{pick(pillar.prediction)}</td>
                        <td style={{ fontSize: '8.2px', color: '#57534e' }}>{pick(pillar.astroBasis)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {/* 3 Real Vimshottari Mahadasha Timeline Phases */}
                {result.dampatyaForecast.timelinePhases.length > 0 && (
                  <>
                    <div className="milan-sec-head milan-sec-head-indigo">
                      <span>
                        {langKey === 'or'
                          ? 'ବିବାହ ପରବର୍ତ୍ତୀ ବିଂଶୋତ୍ତରୀ ମହାଦଶା କାଳଚକ୍ର (ବର ଓ କନ୍ୟା)'
                          : langKey === 'hi'
                          ? 'विवाह उपरांत विंशोत्तरी महादशा कालचक्र (वर व वधू)'
                          : 'Post-Marriage Real Vimshottari Mahadasha Timeline'}
                      </span>
                      <span className="milan-sec-sub-light">
                        {langKey === 'or' ? '୩ କାଳଖଣ୍ଡ' : langKey === 'hi' ? '३ कालखंड' : '3 Life Phases'}
                      </span>
                    </div>
                    <table className="milan-table">
                      <thead>
                        <tr>
                          <th style={{ width: '18%', background: '#eef2ff', color: '#312e81' }}>
                            {langKey === 'or' ? 'କାଳଖଣ୍ଡ' : langKey === 'hi' ? 'कालखंड' : 'Phase & Years'}
                          </th>
                          <th style={{ width: '24%', background: '#eef2ff', color: '#312e81' }}>
                            {langKey === 'or' ? 'ବର / କନ୍ୟା ମହାଦଶା' : langKey === 'hi' ? 'वर / वधू महादशा' : 'Active Mahadashas'}
                          </th>
                          <th style={{ width: '58%', background: '#eef2ff', color: '#312e81' }}>
                            {langKey === 'or' ? 'ଦାମ୍ପତ୍ୟ ଓ ଭାଗ୍ୟୋଦୟ ଫଳାଫଳ' : langKey === 'hi' ? 'दांपत्य व भाग्योदय फलादेश' : 'Phase Forecast & Guidance'}
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {result.dampatyaForecast.timelinePhases.map((ph, idx) => (
                          <tr key={idx}>
                            <td className="font-bold" style={{ background: '#f5f3ff', color: '#312e81' }}>
                              <div>{pick(ph.periodLabel)}</div>
                              <div style={{ fontSize: '8px', color: '#4338ca' }}>{formatNumber(ph.yearsRange)}</div>
                            </td>
                            <td>
                              <div>
                                <PartnerDot color="#0284c7" size={6} />
                                <b>{tGraha(ph.groomPlanet)}</b>
                              </div>
                              <div>
                                <PartnerDot color="#db2777" size={6} />
                                <b>{tGraha(ph.bridePlanet)}</b>
                              </div>
                            </td>
                            <td>{pick(ph.outlook)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </>
                )}
              </>
            )}

            {/* Chapter 10: Shastriya Dosha-Nivaran & Marital Harmony Protocol */}
            {result.shastricUpayaPlan && (
              <>
                <div className="milan-sec-head milan-sec-head-teal">
                  <span>
                    {langKey === 'or'
                      ? 'ଅଧ୍ୟାୟ ୮ — ଶାସ୍ତ୍ରସମ୍ମତ ଦୋଷ ନିବାରଣ ଓ ଦାମ୍ପତ୍ୟ ସୁଖ ବିଧି'
                      : langKey === 'hi'
                      ? 'अध्याय ८ — शास्त्रसम्मत दोष निवारण व दांपत्य सुख उपाय विधि'
                      : 'Chapter 8 — Shastriya Dosha-Nivaran & Marital Harmony Protocol'}
                  </span>
                  <span className="milan-sec-sub-light">
                    {result.shastricUpayaPlan.needsSpecialParihara
                      ? (langKey === 'or' ? 'ପରିହାର ପ୍ରୋଟୋକଲ୍' : langKey === 'hi' ? 'परिहार विधि' : 'Parihara Active')
                      : (langKey === 'or' ? 'ମଙ୍ଗଳ ଆଶୀର୍ବାଦ' : langKey === 'hi' ? 'मंगल आशीर्वाद' : 'Blessing Rituals')}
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

                <table className="milan-table">
                  <thead>
                    <tr>
                      <th style={{ width: '22%', background: '#f0fdfa', color: '#115e59' }}>
                        {langKey === 'or' ? 'ଉପାୟ ଓ ପ୍ରାଥମିକତା' : langKey === 'hi' ? 'उपाय व प्राथमिकता' : 'Upaya & Priority'}
                      </th>
                      <th style={{ width: '43%', background: '#f0fdfa', color: '#115e59' }}>
                        {langKey === 'or' ? 'ଶାସ୍ତ୍ରୀୟ ପୂଜା / ମନ୍ତ୍ର ବିଧି' : langKey === 'hi' ? 'शास्त्रीय पूजा / मंत्र विधि' : 'Classical Shastric Procedure'}
                      </th>
                      <th style={{ width: '16%', background: '#f0fdfa', color: '#115e59' }}>
                        {langKey === 'or' ? 'ଶୁଭ ବାର ଓ ପ୍ରମାଣ' : langKey === 'hi' ? 'शुभ वार व प्रमाण' : 'Timing & Shastra'}
                      </th>
                      <th style={{ width: '19%', background: '#f0fdfa', color: '#115e59' }}>
                        {langKey === 'or' ? 'ଦାମ୍ପତ୍ୟ ସୁଫଳ' : langKey === 'hi' ? 'दांपत्य सुफल' : 'Benefit'}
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
                          ? (langKey === 'or' ? 'ଅତ୍ୟାବଶ୍ୟକ' : langKey === 'hi' ? 'अत्यावश्यक' : 'Essential')
                          : item.priority === 'recommended'
                          ? (langKey === 'or' ? 'ପରାମର୍ଶିତ' : langKey === 'hi' ? 'परामर्शित' : 'Recommended')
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
                </table>
              </>
            )}

            {/* Royal Closing Sankalpa & Ashirvada Box */}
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
    </div>
  );
};
