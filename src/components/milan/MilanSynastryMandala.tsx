// The synastry circle as a drawing: page 2 of the printed Milan, and what stands in where 3D does not open.
// It has its own file so that a print does not bring the 3D library with it.
import React from 'react';
import { BirthChartData } from '../../types/jataka';
import { AdvancedMilanResult } from '../../types/milan';
import { useI18n } from '../../localization/i18n';
import { gunText, gunVaries } from '../../core/milan/gunText';

export const RASHI_SHORT: Record<'or' | 'hi' | 'en', string[]> = {
  or: ['ମେଷ', 'ବୃଷ', 'ମିଥୁନ', 'କର୍କଟ', 'ସିଂହ', 'କନ୍ୟା', 'ତୁଳା', 'ବିଛା', 'ଧନୁ', 'ମକର', 'କୁମ୍ଭ', 'ମୀନ'],
  hi: ['मेष', 'वृष', 'मिथुन', 'कर्क', 'सिंह', 'कन्या', 'तुला', 'वृश्चिक', 'धनु', 'मकर', 'कुंभ', 'मीन'],
  en: ['ARI', 'TAU', 'GEM', 'CAN', 'LEO', 'VIR', 'LIB', 'SCO', 'SAG', 'CAP', 'AQU', 'PIS'],
};

/**
 * Pure SVG Vector Synastry Mandala (used identically as 3D fallback & inside Page 2 of A4 PDF/Print).
 */
export const MilanSynastryMandalaSvg: React.FC<{
  groomChart: BirthChartData;
  brideChart: BirthChartData;
  result: AdvancedMilanResult;
  dark?: boolean;
}> = ({ groomChart, brideChart, result, dark = false }) => {
  const { language, formatNumber } = useI18n();
  const langKey = (language === 'or' || language === 'hi' ? language : 'en') as 'or' | 'hi' | 'en';
  const cx = 130;
  const cy = 124;
  const rOuter = 94;
  const rGroom = 74;
  const rBride = 53;

  const pt = (deg: number, r: number) => {
    const a = ((deg - 90) * Math.PI) / 180;
    return { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) };
  };

  const gMoon = pt(groomChart.planets.Chandra.longitude, rGroom);
  const bMoon = pt(brideChart.planets.Chandra.longitude, rBride);
  const gVenus = pt(groomChart.planets.Shukra.longitude, rGroom);
  const bMars = pt(brideChart.planets.Mangala.longitude, rBride);
  const gMars = pt(groomChart.planets.Mangala.longitude, rGroom);
  const bVenus = pt(brideChart.planets.Shukra.longitude, rBride);
  const noLagna = Boolean(result.groomSummary?.manglikUnsure || result.brideSummary?.manglikUnsure);
  const gLagna = pt(groomChart.ascendantDegree, rGroom);
  const bLagna = pt(brideChart.ascendantDegree, rBride);

  const ink = dark ? '#f8fafc' : '#78350f';
  const sub = dark ? '#94a3b8' : '#57534e';
  const ringCol = dark ? '#334155' : '#d97706';
  const signs = RASHI_SHORT[langKey];

  const moonStroke =
    result.totalScore >= 28 ? '#059669' : result.totalScore >= 21 ? '#0284c7' : result.totalScore >= 18 ? '#d97706' : '#dc2626';

  return (
    <svg viewBox="0 0 260 250" className="w-full h-full max-h-[168px]">
      <defs>
        <radialGradient id={dark ? 'synBgDark' : 'synBgLight'} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={dark ? '#1e1b4b' : '#fef3c7'} />
          <stop offset="62%" stopColor={dark ? '#0f172a' : '#fffbeb'} />
          <stop offset="100%" stopColor={dark ? '#060a17' : '#ffedd5'} />
        </radialGradient>
        <radialGradient id={dark ? 'synCoreDark' : 'synCoreLight'} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={dark ? '#312e81' : '#fde68a'} />
          <stop offset="100%" stopColor={dark ? '#1e293b' : '#fef3c7'} />
        </radialGradient>
      </defs>
      {/* Outer Zodiac Halo Ring */}
      <circle cx={cx} cy={cy} r={rOuter + 18} fill={dark ? '#090e1f' : '#fff7ed'} stroke={dark ? '#475569' : '#e11d48'} strokeOpacity="0.28" strokeWidth="1" />
      <circle cx={cx} cy={cy} r={rOuter} fill={`url(#${dark ? 'synBgDark' : 'synBgLight'})`} stroke="#b45309" strokeWidth="1.8" />
      <circle cx={cx} cy={cy} r={rGroom} fill="none" stroke="#0284c7" strokeOpacity="0.58" strokeWidth="1.2" strokeDasharray="3.5 2" />
      <circle cx={cx} cy={cy} r={rBride} fill="none" stroke="#db2777" strokeOpacity="0.58" strokeWidth="1.2" strokeDasharray="3.5 2" />
      <circle cx={cx} cy={cy} r="23" fill={`url(#${dark ? 'synCoreDark' : 'synCoreLight'})`} stroke="#b45309" strokeWidth="1.3" />

      {signs.map((s, i) => {
        const divP1 = pt(i * 30, rBride - 10);
        const divP2 = pt(i * 30, rOuter);
        const lblP = pt(i * 30 + 15, rOuter + 10);
        return (
          <g key={s}>
            <line x1={divP1.x} y1={divP1.y} x2={divP2.x} y2={divP2.y} stroke={ringCol} strokeOpacity="0.45" strokeWidth="0.7" />
            <text x={lblP.x} y={lblP.y + 2.5} fontSize="6.8" fontWeight="800" fill={ink} textAnchor="middle">
              {s}
            </text>
          </g>
        );
      })}

      {/* Synastry Chords */}
      {!noLagna && <line x1={gLagna.x} y1={gLagna.y} x2={bLagna.x} y2={bLagna.y} stroke="#ca8a04" strokeWidth="1.2" strokeDasharray="2.5 2" />}
      <line x1={gVenus.x} y1={gVenus.y} x2={bMars.x} y2={bMars.y} stroke="#ec4899" strokeWidth="1.25" strokeOpacity="0.8" />
      <line x1={gMars.x} y1={gMars.y} x2={bVenus.x} y2={bVenus.y} stroke="#f97316" strokeWidth="1.25" strokeOpacity="0.8" />
      <line x1={gMoon.x} y1={gMoon.y} x2={bMoon.x} y2={bMoon.y} stroke={moonStroke} strokeWidth="2.6" strokeLinecap="round" />

      {/* Center Guna Core */}
      <text x={cx} y={cy - 1} fontSize="11" fontWeight="900" fill={dark ? '#fbbf24' : '#7c1d18'} textAnchor="middle">
        {formatNumber(gunText(result))}/{formatNumber(36)}
      </text>
      <text x={cx} y={cy + 10} fontSize="6.8" fontWeight="800" fill={sub} textAnchor="middle">
        {gunVaries(result) ? '' : `${formatNumber(result.percentage)}%`}
      </text>

      {/* Nodes */}
      {[
        { p: gMoon, col: '#0284c7', lbl: '☽' },
        { p: bMoon, col: '#db2777', lbl: '☽' },
        { p: gVenus, col: '#0ea5e9', lbl: '♀' },
        { p: bVenus, col: '#e11d48', lbl: '♀' },
        { p: gMars, col: '#1d4ed8', lbl: '♂' },
        { p: bMars, col: '#9d174d', lbl: '♂' },
        ...(noLagna
          ? []
          : [
              { p: gLagna, col: '#b45309', lbl: 'L' },
              { p: bLagna, col: '#7c3aed', lbl: 'L' },
            ]),
      ].map((n, idx) => (
        <g key={idx}>
          <circle cx={n.p.x} cy={n.p.y} r="6.4" fill={n.col} stroke="#ffffff" strokeWidth="1.2" />
          <text x={n.p.x} y={n.p.y + 2.3} fontSize="6.2" fontWeight="900" fill="#ffffff" textAnchor="middle">
            {n.lbl}
          </text>
        </g>
      ))}
    </svg>
  );
};
