import React, { useMemo } from 'react';
import { useI18n } from '../../localization/i18n';
import { BirthChartData, PlanetName } from '../../types/jataka';
import { calculateYearlyForecast } from '../../core/jataka/yearly_forecast_engine';

interface Props { chartData: BirthChartData; printMode?: boolean; subset?: 'all' | 'part1' | 'part2'; }

const PLANETS: PlanetName[] = ['Surya', 'Chandra', 'Mangala', 'Budha', 'Guru', 'Shukra', 'Shani'];
const PS_LOCAL: Record<'en' | 'hi' | 'or', Record<string, string>> = {
  en: { Surya: 'Su', Chandra: 'Mo', Mangala: 'Ma', Budha: 'Me', Guru: 'Ju', Shukra: 'Ve', Shani: 'Sa' },
  hi: { Surya: 'सू', Chandra: 'चं', Mangala: 'मं', Budha: 'बु', Guru: 'गु', Shukra: 'शु', Shani: 'श' },
  or: { Surya: 'ସୂ', Chandra: 'ଚ', Mangala: 'ମ', Budha: 'ବୁ', Guru: 'ଗୁ', Shukra: 'ଶୁ', Shani: 'ଶ' },
};
const RATING_COLOR: Record<string, string> = { Excellent: '#15803d', Good: '#65a30d', Average: '#ca8a04', Caution: '#ea580c', Avoid: '#b91c1c' };
const RATING_LOCAL: Record<'en' | 'hi' | 'or', Record<string, string>> = {
  en: { Excellent: 'Excellent', Good: 'Good', Average: 'Average', Caution: 'Caution', Avoid: 'Avoid' },
  hi: { Excellent: 'उत्तम', Good: 'शुभ', Average: 'मध्यम', Caution: 'सावधान', Avoid: 'टालें' },
  or: { Excellent: 'ଉତ୍ତମ', Good: 'ଶୁଭ', Average: 'ମଧ୍ୟମ', Caution: 'ସତର୍କ', Avoid: 'ବର୍ଜନ' },
};
const MONTH_SHORT: Record<'en' | 'hi' | 'or', string[]> = {
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  hi: ['जन', 'फर', 'मार', 'अप्र', 'मई', 'जून', 'जुल', 'अग', 'सित', 'अक्ट', 'नव', 'दिस'],
  or: ['ଜାନୁ', 'ଫେବୃ', 'ମାର୍ଚ୍ଚ', 'ଏପ୍ରି', 'ମେ', 'ଜୁନ', 'ଜୁଲା', 'ଅଗ', 'ସେପ୍ଟେ', 'ଅକ୍ଟୋ', 'ନଭେ', 'ଡିସେ'],
};

const GRADE_LOCAL: Record<'en' | 'hi' | 'or', Record<string, string>> = {
  en: { Purna: 'Purna', Uttama: 'Uttama', Madhyama: 'Madhyama', Heena: 'Heena' },
  hi: { Purna: 'पूर्ण', Uttama: 'उत्तम', Madhyama: 'मध्यम', Heena: 'हीन' },
  or: { Purna: 'ପୂର୍ଣ୍ଣ', Uttama: 'ଉତ୍ତମ', Madhyama: 'ମଧ୍ୟମ', Heena: 'ହୀନ' },
};

/** Pure-SVG chart gallery — renders identically on screen and in print. */
export const KundaliChartsView: React.FC<Props> = ({ chartData, printMode = false, subset = 'all' }) => {
  const showPart1 = subset !== 'part2';
  const showPart2 = subset !== 'part1';
  const { language, formatNumber } = useI18n();
  const L = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);
  const PS = PS_LOCAL[language];
  const year = useMemo(
    () => calculateYearlyForecast(
      chartData.planets.Chandra.signIndex,
      chartData.planets.Chandra.nakshatraIndex - 1,
      chartData.dashas as any[],
      new Date(),
      chartData.latitude,
      chartData.longitude,
      chartData.timezone,
    ),
    [
      chartData.planets.Chandra.signIndex,
      chartData.planets.Chandra.nakshatraIndex,
      chartData.dashas,
      chartData.latitude,
      chartData.longitude,
      chartData.timezone,
    ],
  );

  // On screen the graphs follow the app theme (light and dark); the PDF keeps its own paper colours.
  const ink = printMode ? '#78350f' : 'rgb(var(--dj-text))';
  const axis = printMode ? '#78716c' : 'rgb(var(--dj-muted))';
  const gold = printMode ? '#b45309' : 'rgb(var(--dj-accent))';
  const grid = printMode ? '#e7e5e4' : 'rgb(var(--dj-line))';
  const track = printMode ? '#f5f5f4' : 'rgb(var(--dj-surface))';
  const boxCls = printMode ? 'book-chart-box' : 'rounded-2xl border border-dj-accent/30 bg-dj-surface-2/60 p-4';
  const titleCls = printMode ? 'book-chart-title' : 'text-sm font-black text-dj-text mb-1';
  const subCls = printMode ? 'book-chart-sub' : 'text-[0.6875rem] text-dj-muted mb-2';

  const shadbalaRows = PLANETS.map((p) => ({
    p,
    pct: Math.round(chartData.shadbala.planets[p].strengthPercentage),
    rupas: Math.round(chartData.shadbala.planets[p].totalRupas * 100) / 100,
    rank: chartData.shadbala.planets[p].rank,
  })).sort((a, b) => a.rank - b.rank);

  // Align SAV bindus to House 1..12 starting from Native's Ascendant Sign
  const savByHouse = chartData.houses.map((h) => ({
    houseNumber: h.houseNumber,
    bindus: chartData.ashtakavarga.sarvashtakavarga[h.signIndex] ?? 0,
  }));

  const vimRows = PLANETS.map((p) => ({
    p,
    score: chartData.vimsopakaBala.planets[p].vimsopakaScore,
    grade: chartData.vimsopakaBala.planets[p].vimsopakaGrade,
  })).sort((a, b) => b.score - a.score);

  const scores = year.days.map((d) => d.score);

  const monthAvg = useMemo(() => {
    const m = new Map<string, { sum: number; n: number }>();
    for (const d of year.days) {
      const k = d.dateStr.slice(0, 7);
      const c = m.get(k) ?? { sum: 0, n: 0 };
      c.sum += d.score; c.n += 1; m.set(k, c);
    }
    return [...m.entries()].map(([month, v]) => ({ month, avg: Math.round(v.sum / v.n) }));
  }, [year.days]);

  const domains = chartData.lifeDomains.domains;
  const radarPts = useMemo(() => {
    const cx = 100, cy = 100, R = 68, n = domains.length;
    return domains.map((d, i) => {
      const ang = (Math.PI * 2 * i) / n - Math.PI / 2;
      const rr = (Math.max(1, Math.min(5, d.rating)) / 5) * R;
      return { x: cx + rr * Math.cos(ang), y: cy + rr * Math.sin(ang), d, ang, cx, cy, R };
    });
  }, [domains]);

  const ratingCounts = [
    { r: 'Excellent', v: year.excellent }, { r: 'Good', v: year.good },
    { r: 'Average', v: year.average }, { r: 'Caution', v: year.caution }, { r: 'Avoid', v: year.avoid },
  ].filter((x) => x.v > 0);
  const donutTotal = ratingCounts.reduce((s, x) => s + x.v, 0) || 1;

  const barCol = (pct: number) => (pct >= 100 ? '#15803d' : pct >= 70 ? '#65a30d' : pct >= 40 ? '#ca8a04' : '#b91c1c');
  const gradeCol = (g: string) => (g === 'Purna' ? '#15803d' : g === 'Uttama' ? '#65a30d' : g === 'Madhyama' ? '#ca8a04' : '#b91c1c');

  return (
    <div className={printMode ? 'book-charts-grid' : 'grid grid-cols-1 xl:grid-cols-2 gap-4'}>

      {showPart1 && (<>
      {/* ===== 1. SHADBALA BAR CHART ===== */}
      <div className={boxCls}>
        <div className={titleCls}>{L('ଷଡ଼ବଳ ଗ୍ରାଫ୍ — ଗ୍ରହ ଶକ୍ତି', 'षड्बल ग्राफ — ग्रह शक्ति', 'Shadbala Graph — Planetary Strength')}</div>
        <div className={subCls}>{L('ଆବଶ୍ୟକ ରୂପ ତୁଳନାରେ ଶକ୍ତି % • ମାନ୍ୟତା ୧ = ସର୍ବବଳବାନ', 'आवश्यक रूप तुलना में शक्ति % • रैंक १ = सर्वाधिक बली', 'Strength % vs required rupas • Rank 1 = strongest')}</div>
        <svg viewBox="0 0 340 205" className="w-full h-auto">
          {[0, 25, 50, 75, 100].map((g) => {
            const x = 42 + (g / 100) * 238;
            return (
              <g key={g}>
                <line x1={x} y1={12} x2={x} y2={182} stroke={grid} strokeDasharray={g === 0 ? undefined : '2 2'} />
                <text x={x} y={195} fontSize="7.5" fill={axis} textAnchor="middle">{formatNumber(g)}%</text>
              </g>
            );
          })}
          {shadbalaRows.map((r, i) => {
            const y = 14 + i * 24;
            const cappedPct = Math.max(0, Math.min(100, r.pct));
            const w = Math.max(3, (cappedPct / 100) * 238);
            const labelInside = w >= 42;
            return (
              <g key={r.p}>
                <text x={36} y={y + 12} fontSize="9" fill={ink} fontWeight="700" textAnchor="end">{PS[r.p]}</text>
                <rect x={42} y={y} width={238} height={17} fill={track} stroke={grid} rx="2" />
                <rect x={42} y={y} width={w} height={17} fill={barCol(r.pct)} opacity="0.9" rx="2" />
                <text
                  x={labelInside ? 42 + w - 4 : 42 + w + 4}
                  y={y + 11.5}
                  fontSize="8"
                  fill={labelInside ? '#ffffff' : ink}
                  fontWeight="800"
                  textAnchor={labelInside ? 'end' : 'start'}
                >
                  {formatNumber(r.pct)}%
                </text>
                <text x={336} y={y + 11.5} fontSize="7.5" fill={axis} textAnchor="end">#{formatNumber(r.rank)} • {formatNumber(r.rupas)}</text>
              </g>
            );
          })}
        </svg>
      </div>
      {/* ===== 2. SAV COLUMN CHART ===== */}
      <div className={boxCls}>
        <div className={titleCls}>{L('ସର୍ବାଷ୍ଟକବର୍ଗ ଗ୍ରାଫ୍ — ଭାବ ବିନ୍ଦୁ', 'सर्वाष्टकवर्ग ग्राफ — भाव बिंदु', 'Sarvashtakavarga Graph — House Bindus')}</div>
        <div className={subCls}>{L('୧୨-ଭାବ ବିନ୍ଦୁ ସ୍ତମ୍ଭ • ମୋଟ ୩୩୭ • ସବୁଜ ≥୩୦ • ଲାଲ ≤୨୪', '१२-भाव बिंदु स्तंभ • कुल ३३७ • हरा ≥३० • लाल ≤२४', '12-house bindu columns • total 337 • green ≥30 • red ≤24')}</div>
        <svg viewBox="0 0 340 210" className="w-full h-auto">
          {[0, 25, 50].map((g) => {
            const y = 175 - (g / 50) * 155;
            return <g key={g}>
              <line x1={30} y1={y} x2={335} y2={y} stroke={grid} />
              <text x={26} y={y + 3} fontSize="8" fill={axis} textAnchor="end">{formatNumber(g)}</text>
            </g>;
          })}
          <line x1={30} y1={175} x2={335} y2={175} stroke={axis} strokeWidth="1.5" />
          {savByHouse.map((item, i) => {
            const v = item.bindus;
            const x = 34 + i * 25;
            const h = Math.max(2, (v / 50) * 155);
            const col = v >= 30 ? '#15803d' : v >= 25 ? '#65a30d' : '#b91c1c';
            return (
              <g key={item.houseNumber}>
                <rect x={x} y={175 - h} width={19} height={h} fill={col} opacity="0.88" rx="2" />
                <text x={x + 9.5} y={171 - h} fontSize="8.5" fill={ink} fontWeight="800" textAnchor="middle">{formatNumber(v)}</text>
                <text x={x + 9.5} y={186} fontSize="8" fill={axis} textAnchor="middle">{formatNumber(item.houseNumber)}</text>
              </g>
            );
          })}
          <text x={182} y={201} fontSize="8" fill={axis} textAnchor="middle">{L('ଭାବ (୧–୧୨)', 'भाव (१–१२)', 'House (1–12)')}</text>
        </svg>
      </div>

      {/* ===== 3. VIMSHOPAK BAR CHART ===== */}
      <div className={boxCls}>
        <div className={titleCls}>{L('ବିଂଶୋପକ ବଳ ଗ୍ରାଫ୍ — ସଂଯୁକ୍ତ ଶକ୍ତି', 'विंशोपक बल ग्राफ — संयुक्त शक्ति', 'Vimsopaka Graph — Composite Strength')}</div>
        <div className={subCls}>{L('୨୦ ବିନ୍ଦୁ ମଧ୍ୟରୁ • ଉଚ୍ଚତମ ପ୍ରଥମ', '२० में से अंक • उच्चतम प्रथम', 'Out of 20 rupas • sorted highest first')}</div>
        <svg viewBox="0 0 340 190" className="w-full h-auto">
          {[0, 5, 10, 15, 20].map((g) => {
            const x = 42 + (g / 20) * 238;
            return <g key={g}>
              <line x1={x} y1={12} x2={x} y2={162} stroke={grid} strokeDasharray={g === 0 ? undefined : '2 2'} />
              <text x={x} y={174} fontSize="8" fill={axis} textAnchor="middle">{formatNumber(g)}</text>
            </g>;
          })}
          {vimRows.map((r, i) => {
            const y = 12 + i * 21;
            const w = Math.max(3, (r.score / 20) * 238);
            const labelInside = w >= 36;
            return (
              <g key={r.p}>
                <text x={36} y={y + 12} fontSize="8.5" fill={ink} fontWeight="700" textAnchor="end">{PS[r.p]}</text>
                <rect x={42} y={y} width={238} height={16} fill={track} stroke={grid} rx="2" />
                <rect x={42} y={y} width={w} height={16} fill={gradeCol(r.grade)} opacity="0.88" rx="2" />
                <text
                  x={labelInside ? 42 + w - 4 : 42 + w + 4}
                  y={y + 11.5}
                  fontSize="8"
                  fill={labelInside ? '#ffffff' : ink}
                  fontWeight="800"
                  textAnchor={labelInside ? 'end' : 'start'}
                >
                  {formatNumber(r.score)}
                </text>
                <text x={336} y={y + 11.5} fontSize="7.5" fill={axis} textAnchor="end">{GRADE_LOCAL[language][r.grade] ?? r.grade}</text>
              </g>
            );
          })}
        </svg>
      </div>
      {/* ===== 4. 365-DAY SCORE LINE CHART ===== */}
      <div className={boxCls}>
        <div className={titleCls}>{L('୩୬୫-ଦିନ ସ୍କୋର ରେଖା — ବାର୍ଷିକ ଧାରା', '३६५-दिन स्कोर रेखा — वार्षिक प्रवृत्ति', '365-Day Score Trend — Yearly Forecast')}</div>
        <div className={subCls}>{L('ଆଜିଠାରୁ ଦୈନିକ ଶୁଭ ସ୍କୋର ୦–୧୦୦ • ● ଶ୍ରେଷ୍ଠ • ● ସତର୍କ', 'दैनिक स्कोर ०–१०० • ● श्रेष्ठ दिवस • ● कठिन दिवस', 'Daily auspicious score 0-100 • ● best • ● tough')}</div>
        <svg viewBox="0 0 340 190" className="w-full h-auto">
          <rect x={30} y={12} width={305} height={41} fill="#15803d" opacity="0.10" />
          <rect x={30} y={53} width={305} height={41} fill="#65a30d" opacity="0.08" />
          <rect x={30} y={130} width={305} height={26} fill="#b91c1c" opacity="0.10" />
          {[0, 50, 100].map((g) => {
            const y = 156 - (g / 100) * 144;
            return <g key={g}>
              <line x1={30} y1={y} x2={335} y2={y} stroke={grid} strokeWidth="0.8" />
              <text x={26} y={y + 3} fontSize="8" fill={axis} textAnchor="end">{formatNumber(g)}</text>
            </g>;
          })}
          <polyline
            fill="none" stroke={gold} strokeWidth="1.6"
            points={scores.map((s, i) => `${30 + (i / Math.max(1, scores.length - 1)) * 305},${156 - (s / 100) * 144}`).join(' ')}
          />
          {year.bestDays.slice(0, 4).map((d) => (
            <circle key={`b${d.dateStr}`} cx={30 + ((d.dayIndex - 1) / Math.max(1, scores.length - 1)) * 305} cy={156 - (d.score / 100) * 144} r="2.6" fill="#15803d" />
          ))}
          {year.toughDays.slice(0, 4).map((d) => (
            <circle key={`t${d.dateStr}`} cx={30 + ((d.dayIndex - 1) / Math.max(1, scores.length - 1)) * 305} cy={156 - (d.score / 100) * 144} r="2.6" fill="#b91c1c" />
          ))}
          <text x={182} y={184} fontSize="8" fill={axis} textAnchor="middle">{L('● ଶ୍ରେଷ୍ଠ ଦିବସ • ● କଠିନ ଦିବସ', '● श्रेष्ठ दिवस • ● कठिन दिवस', '● Best days • ● Tough days')}</text>
        </svg>
      </div>
      </>)}

      {showPart2 && (<>
      {/* ===== 5. MONTHLY AVG BAR CHART ===== */}
      <div className={boxCls}>
        <div className={titleCls}>{L('ମାସିକ ହାରାହାରି ସ୍କୋର', 'मासिक औसत स्कोर', 'Monthly Average Score')}</div>
        <div className={subCls}>{L('୧୨ ମାସର ହାରାହାରି ଦୈନିକ ସ୍କୋର', 'सभी १२ महीनों का औसत दैनिक स्कोर', 'Average daily score across all 12 months')}</div>
        <svg viewBox="0 0 340 180" className="w-full h-auto">
          <line x1={30} y1={150} x2={335} y2={150} stroke={axis} strokeWidth="1.5" />
          {[50, 100].map((g) => {
            const y = 150 - (g / 100) * 138;
            return <g key={g}>
              <line x1={30} y1={y} x2={335} y2={y} stroke={grid} />
              <text x={26} y={y + 3} fontSize="8" fill={axis} textAnchor="end">{formatNumber(g)}</text>
            </g>;
          })}
          {monthAvg.map((m, i) => {
            const pitch = Math.min(25, Math.floor(302 / Math.max(1, monthAvg.length)));
            const barW = Math.max(12, pitch - 5);
            const x = 34 + i * pitch;
            const h = Math.max(2, (m.avg / 100) * 138);
            const col = m.avg >= 78 ? '#15803d' : m.avg >= 62 ? '#65a30d' : m.avg >= 45 ? '#ca8a04' : m.avg >= 30 ? '#ea580c' : '#b91c1c';
            const calMonthIdx = Math.max(0, Math.min(11, (parseInt(m.month.slice(5, 7), 10) || (i + 1)) - 1));
            const lbl = MONTH_SHORT[language][calMonthIdx] ?? formatNumber(calMonthIdx + 1);
            return (
              <g key={m.month}>
                <rect x={x} y={150 - h} width={barW} height={h} fill={col} opacity="0.88" rx="2" />
                <text x={x + barW / 2} y={146 - h} fontSize="7.5" fill={ink} fontWeight="700" textAnchor="middle">{formatNumber(m.avg)}</text>
                <text x={x + barW / 2} y={162} fontSize="6.5" fill={axis} textAnchor="middle">{lbl}</text>
              </g>
            );
          })}
        </svg>
      </div>
      {/* ===== 6. LIFE DOMAIN RADAR ===== */}
      <div className={boxCls}>
        <div className={titleCls}>{L('ଜୀବନ କ୍ଷେତ୍ର ରଡାର୍', 'जीवन क्षेत्र रडार', 'Life Domain Radar')}</div>
        <div className={subCls}>{L(`${formatNumber(domains.length)}ଟି କ୍ଷେତ୍ର (୧–୫★ ରେଟିଂ)`, `${formatNumber(domains.length)} क्षेत्र (१–५★ रेटिंग)`, `${domains.length} domains rated 1-5★ from natal chart lords`)}</div>
        <svg viewBox="-84 0 368 212" className="w-full h-auto max-h-[260px]">
          {[1, 2, 3, 4, 5].map((lv) => {
            const R = (lv / 5) * 68;
            const pts = radarPts.map((p) => `${p.cx + R * Math.cos(p.ang)},${p.cy + R * Math.sin(p.ang)}`).join(' ');
            return <polygon key={lv} points={pts} fill="none" stroke={grid} strokeWidth="0.8" />;
          })}
          {radarPts.map((p) => (
            <line key={`a${p.d.domainId}`} x1={p.cx} y1={p.cy} x2={p.cx + p.R * Math.cos(p.ang)} y2={p.cy + p.R * Math.sin(p.ang)} stroke={grid} strokeWidth="0.8" />
          ))}
          <polygon points={radarPts.map((p) => `${p.x},${p.y}`).join(' ')} fill={gold} fillOpacity="0.3" stroke={gold} strokeWidth="2" />
          {radarPts.map((p) => {
            const shortTitle = p.d.title[language].split(/[,&]/)[0].trim();
            return (
              <g key={`p${p.d.domainId}`}>
                <circle cx={p.x} cy={p.y} r="3" fill={gold} />
                <text
                  x={p.cx + 80 * Math.cos(p.ang)} y={p.cy + 80 * Math.sin(p.ang)}
                  fontSize="7.5" fill={ink} fontWeight="700"
                  textAnchor={Math.abs(Math.cos(p.ang)) < 0.3 ? 'middle' : Math.cos(p.ang) > 0 ? 'start' : 'end'}
                  dominantBaseline="middle"
                >{shortTitle} {formatNumber(p.d.rating)}★</text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* ===== 7. RATING DONUT ===== */}
      <div className={boxCls}>
        <div className={titleCls}>{L('୩୬୫-ଦିନ ଶୁଭାଶୁଭ ବିଭାଜନ', '३६५-दिन रेटिंग वितरण', '365-Day Rating Distribution')}</div>
        <div className={subCls}>{L(`${formatNumber(donutTotal)} ଦିନର ବର୍ଗୀକରଣ`, `कुल ${formatNumber(donutTotal)} दिनों का वितरण`, `Days falling in each rating band out of ${donutTotal}`)}</div>
        <svg viewBox="0 0 340 180" className="w-full h-auto">
          <g transform="translate(85,90)">
            {(() => {
              let acc = 0;
              const R = 60, r = 32;
              return ratingCounts.map((rc) => {
                const frac = rc.v / donutTotal;
                const a0 = acc * 2 * Math.PI - Math.PI / 2;
                acc += frac;
                const a1 = acc * 2 * Math.PI - Math.PI / 2;
                const large = frac > 0.5 ? 1 : 0;
                const x0o = R * Math.cos(a0), y0o = R * Math.sin(a0);
                const x1o = R * Math.cos(a1), y1o = R * Math.sin(a1);
                const x1i = r * Math.cos(a1), y1i = r * Math.sin(a1);
                const x0i = r * Math.cos(a0), y0i = r * Math.sin(a0);
                return (
                  <path key={rc.r}
                    d={`M ${x0o} ${y0o} A ${R} ${R} 0 ${large} 1 ${x1o} ${y1o} L ${x1i} ${y1i} A ${r} ${r} 0 ${large} 0 ${x0i} ${y0i} Z`}
                    fill={RATING_COLOR[rc.r]} opacity="0.9" stroke={printMode ? '#ffffff' : 'rgb(var(--dj-surface))'} strokeWidth="1" />
                );
              });
            })()}
            <text x={0} y={-2} fontSize="13" fill={ink} fontWeight="900" textAnchor="middle">{formatNumber(donutTotal)}</text>
            <text x={0} y={12} fontSize="8" fill={axis} textAnchor="middle">{L('ଦିନ', 'दिन', 'days')}</text>
          </g>
          <g transform="translate(165,32)">
            {ratingCounts.map((rc, i) => (
              <g key={`l${rc.r}`} transform={`translate(0,${i * 24})`}>
                <rect width="12" height="12" fill={RATING_COLOR[rc.r]} rx="2" />
                <text x={18} y={10} fontSize="9" fill={ink} fontWeight="700">
                  {RATING_LOCAL[language][rc.r] ?? rc.r}
                </text>
                <text x={165} y={10} fontSize="9" fill={axis} textAnchor="end">{formatNumber(rc.v)} • {formatNumber(Math.round((rc.v / donutTotal) * 100))}%</text>
              </g>
            ))}
          </g>
        </svg>
      </div>
      </>)}
    </div>
  );
};
