import React from 'react';
import { useI18n } from '../../localization/i18n';
import { AdvancedMilanResult } from '../../types/milan';
import { gunText, gunVaries } from '../../core/milan/gunText';

interface Props {
  result: AdvancedMilanResult;
  printMode?: boolean;
}

const KOOTA_COLORS = ['#f59e0b', '#f97316', '#ef4444', '#ec4899', '#a855f7', '#8b5cf6', '#3b82f6', '#10b981'];

/** Milan Graphs — pure SVG, renders identically on screen and in the print book. */
export const MilanChartsView: React.FC<Props> = ({ result, printMode = false }) => {
  const { language, formatNumber } = useI18n();
  const gun = formatNumber(gunText(result));
  const varies = gunVaries(result);

  const ink = printMode ? '#78350f' : 'rgb(var(--dj-text))';
  const axis = printMode ? '#78716c' : 'rgb(var(--dj-muted))';
  const gold = printMode ? '#b45309' : 'rgb(var(--dj-accent))';
  const grid = printMode ? '#e7e5e4' : 'rgb(var(--dj-line))';
  const boxCls = printMode
    ? 'book-chart-box'
    : 'rounded-2xl border border-dj-accent/30 bg-dj-surface p-4 shadow-[0_14px_34px_rgba(2,6,23,0.55),inset_0_1px_0_rgba(255,255,255,0.06)] hover:border-amber-400/50 transition-all';
  const titleCls = printMode ? 'book-chart-title' : 'text-sm font-black text-dj-text mb-1';
  const subCls = printMode ? 'book-chart-sub' : 'text-[11px] text-dj-muted mb-2';

  const pick = (o: { en: string; hi: string; or: string }) => o[language as 'or'] || o.en;
  const shortKootaName = (k: { key: string; name: { en: string; hi: string; or: string } }) => {
    if (k.key === 'grahaMaitri') {
      return language === 'or' ? 'ମୈତ୍ରୀ' : language === 'hi' ? 'मैत्री' : 'Maitri';
    }
    return pick(k.name).split(' ')[0];
  };

  // ---- 2. Donut of 36-guna distribution ----
  const donut = (() => {
    const cx = 130, cy = 105, R = 74, r = 44;
    let acc = 0;
    const p = (rad: number) => `${(cx + R * Math.cos(rad)).toFixed(1)},${(cy + R * Math.sin(rad)).toFixed(1)}`;
    const q = (rad: number) => `${(cx + r * Math.cos(rad)).toFixed(1)},${(cy + r * Math.sin(rad)).toFixed(1)}`;
    const segs = result.kootas
      .map((k, i) => {
        if (k.points <= 0) return null;
        const frac = k.points / 36;
        const a0 = acc * Math.PI * 2 - Math.PI / 2;
        acc += frac;
        const span = Math.min(frac * Math.PI * 2, Math.PI * 2 - 0.002);
        const a1 = a0 + span;
        const large = span > Math.PI ? 1 : 0;
        return {
          k,
          i,
          d: `M ${p(a0)} A ${R} ${R} 0 ${large} 1 ${p(a1)} L ${q(a1)} A ${r} ${r} 0 ${large} 0 ${q(a0)} Z`,
          col: KOOTA_COLORS[i % KOOTA_COLORS.length],
        };
      })
      .filter((s): s is NonNullable<typeof s> => s !== null);
    return { cx, cy, segs };
  })();

  // ---- 3. Koota horizontal bars ----
  const kootaBars = result.kootas.map((k, i) => ({ ...k, pct: Math.round((k.points / k.maxPoints) * 100), col: KOOTA_COLORS[i % KOOTA_COLORS.length] }));

  const statusCol = (s: string) => {
    if (printMode) {
      return s === 'auspicious' ? '#047857' : s === 'good' ? '#b45309' : s === 'mixed' ? '#c2410c' : '#b91c1c';
    }
    return s === 'auspicious' ? '#10b981' : s === 'good' ? '#f59e0b' : s === 'mixed' ? '#f97316' : '#ef4444';
  };

  const statusText = (s: string) => {
    if (language === 'or') {
      return s === 'auspicious' ? 'ଶୁଭ' : s === 'good' ? 'ଠିକ୍' : s === 'mixed' ? 'ମଧ୍ୟମ' : 'ଦୋଷ';
    }
    if (language === 'hi') {
      return s === 'auspicious' ? 'शुभ' : s === 'good' ? 'ठीक' : s === 'mixed' ? 'मध्यम' : 'दोष';
    }
    return s === 'auspicious' ? 'Auspicious' : s === 'good' ? 'Good' : s === 'mixed' ? 'Mixed' : 'Dosha';
  };

  return (
    <div className={printMode ? 'book-charts-grid' : 'grid grid-cols-1 xl:grid-cols-2 gap-4'}>

      {/* Life-area radar and the composite gauge were removed on 19 Dec 2026: no basis in the Muhurta texts. */}
      {/* ===== 2. 36-GUNA DONUT ===== */}
      <div className={boxCls}>
        <div className={titleCls}>{language === 'or' ? 'ଅଷ୍ଟକୂଟ ଡୋନଟ' : language === 'hi' ? 'अष्टकूट डोनट' : 'Ashtakoot Donut'}</div>
        <div className={subCls}>{language === 'or' ? 'ମୋଟ ୩୬ ଗୁଣର ବିତରଣ' : language === 'hi' ? 'कुल 36 गुण का वितरण' : `Distribution of ${gun}/${formatNumber(36)} Guna`}</div>
        <svg viewBox="0 0 260 210" className="w-full h-auto">
          <circle cx={donut.cx} cy={donut.cy} r={59} fill="none" stroke={printMode ? '#f3e8d2' : 'rgb(var(--dj-line))'} strokeWidth="30" />
          {donut.segs.map(s => (
            <path key={s.k.key} d={s.d} fill={s.col} fillOpacity="0.9" stroke={printMode ? '#fff' : 'rgb(var(--dj-surface))'} strokeWidth="1.5">
              <title>{`${pick(s.k.name)}: ${s.k.points}/${s.k.maxPoints}`}</title>
            </path>
          ))}
          <text x={donut.cx} y={donut.cy - 2} fontSize={varies ? 18 : 26} fill={gold} fontWeight="900" textAnchor="middle">{gun}</text>
          <text x={donut.cx} y={donut.cy + 14} fontSize="11" fill={axis} textAnchor="middle">/ {formatNumber(36)}{varies ? '' : ` • ${formatNumber(result.percentage)}%`}</text>
        </svg>
        <div className="flex flex-wrap gap-x-3 gap-y-1 mt-1">
          {result.kootas.map((k, i) => (
            <span key={k.key} className="flex items-center gap-1 text-[0.6875rem]" style={{ color: ink }}>
              <span className="w-2.5 h-2.5 rounded-sm inline-block" style={{ background: KOOTA_COLORS[i % KOOTA_COLORS.length] }} />
              {shortKootaName(k)} {formatNumber(k.points)}/{formatNumber(k.maxPoints)}
            </span>
          ))}
        </div>
      </div>
      {/* ===== 3. KOOTA BARS ===== */}
      <div className={boxCls}>
        <div className={titleCls}>{language === 'or' ? 'କୂଟ ଗ୍ରାଫ' : language === 'hi' ? 'कूट ग्राफ' : 'Koota Strength Bars'}</div>
        <div className={subCls}>{language === 'or' ? 'ପ୍ରତ୍ୟେକ କୂଟର ଅଧିକୃତ ପଏଣ୍ଟ' : language === 'hi' ? 'प्रत्येक कूट के प्राप्त अंक' : 'Obtained points per koota'}</div>
        <svg viewBox="0 0 340 230" className="w-full h-auto">
          {kootaBars.map((k, i) => {
            const y = 14 + i * 27;
            const w = k.pct <= 0 ? 0 : Math.max(4, (k.pct / 100) * 198);
            const isZeroOrSmall = w < 38;
            return (
              <g key={k.key}>
                <text x={62} y={y + 13} fontSize="11" fill={ink} fontWeight="700" textAnchor="end">{shortKootaName(k)}</text>
                <rect x={68} y={y} width={198} height={18} fill={printMode ? '#fafaf9' : 'rgb(var(--dj-surface-2, var(--dj-surface)))'} stroke={grid} rx="3" />
                {w > 0 && <rect x={68} y={y} width={w} height={18} fill={k.col} opacity="0.9" rx="3" />}
                <text x={isZeroOrSmall ? 68 + w + 6 : 74} y={y + 12.5} fontSize="11" fill={isZeroOrSmall ? ink : '#ffffff'} fontWeight="800">
                  {formatNumber(k.points)}/{formatNumber(k.maxPoints)}
                </text>
                <text x={335} y={y + 12.5} fontSize="11" fill={statusCol(k.status)} fontWeight="800" textAnchor="end">{statusText(k.status)}</text>
              </g>
            );
          })}
        </svg>
      </div>

    </div>
  );
};


