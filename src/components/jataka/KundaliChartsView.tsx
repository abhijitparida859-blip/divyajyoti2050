import React, { useMemo } from 'react';
import { useI18n } from '../../localization/i18n';
import { BirthChartData, PlanetName } from '../../types/jataka';
import { calculateYearlyForecast } from '../../core/jataka/yearly_forecast_engine';
import { RATING_FILL, type DayRating } from './KundaliYearScoreMap';
import { DAY_CLASS } from '../../core/jataka/traditionWords';

interface Props { chartData: BirthChartData; printMode?: boolean; subset?: 'all' | 'part1' | 'part2' | 'strength'; }

const PLANETS: PlanetName[] = ['Surya', 'Chandra', 'Mangala', 'Budha', 'Guru', 'Shukra', 'Shani'];
const PS_LOCAL: Record<'en' | 'hi' | 'or', Record<string, string>> = {
  en: { Surya: 'Su', Chandra: 'Mo', Mangala: 'Ma', Budha: 'Me', Guru: 'Ju', Shukra: 'Ve', Shani: 'Sa' },
  hi: { Surya: 'सू', Chandra: 'चं', Mangala: 'मं', Budha: 'बु', Guru: 'गु', Shukra: 'शु', Shani: 'श' },
  or: { Surya: 'ସୂ', Chandra: 'ଚ', Mangala: 'ମ', Budha: 'ବୁ', Guru: 'ଗୁ', Shukra: 'ଶୁ', Shani: 'ଶ' },
};
export const MONTH_SHORT: Record<'en' | 'hi' | 'or', string[]> = {
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  hi: ['जन', 'फर', 'मार', 'अप्र', 'मई', 'जून', 'जुल', 'अग', 'सित', 'अक्ट', 'नव', 'दिस'],
  or: ['ଜାନୁ', 'ଫେବୃ', 'ମାର୍ଚ୍ଚ', 'ଅପ୍ରେ', 'ମେ', 'ଜୁନ', 'ଜୁଲା', 'ଅଗ', 'ସେପ୍ଟେ', 'ଅକ୍ଟୋ', 'ନଭେ', 'ଡିସେ'],
};

const GRADE_LOCAL: Record<'en' | 'hi' | 'or', Record<string, string>> = {
  en: { Purna: 'Full', Madhyama: 'Medium', Alpa: 'Low', Heena: 'Very low' },
  hi: { Purna: 'पूर्ण', Madhyama: 'मध्यम', Alpa: 'कम', Heena: 'बहुत कम' },
  or: { Purna: 'ପୂର୍ଣ୍ଣ', Madhyama: 'ମଧ୍ୟମ', Alpa: 'କମ୍', Heena: 'ବହୁତ କମ୍' },
};

/** Pure-SVG chart gallery — renders identically on screen and in print. */
export const KundaliChartsView: React.FC<Props> = ({ chartData, printMode = false, subset = 'all' }) => {
  const showPart1 = subset !== 'part2';
  const showPart2 = subset !== 'part1';
  /** The days of the year have their own chapter in the book. */
  const showDays = subset === 'all' || subset === 'part2';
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

  /** A strong graha stands past 100 %: the scale goes as far as the longest bar. */
  const shadTop = Math.max(100, Math.ceil(Math.max(...shadbalaRows.map((r) => r.pct)) / 50) * 50);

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

  /** Of every month: how many days fall in each class of the day count. */
  const months = useMemo(() => {
    const m = new Map<string, Record<string, number>>();
    for (const d of year.days) {
      const k = d.dateStr.slice(0, 7);
      const c = m.get(k) ?? {};
      c[d.rating] = (c[d.rating] ?? 0) + 1;
      m.set(k, c);
    }
    return [...m.entries()];
  }, [year.days]);

  const ishtaRows = PLANETS.map((p) => ({
    p,
    ishta: chartData.vimsopakaBala.planets[p].ishtaPhala,
    kashta: chartData.vimsopakaBala.planets[p].kashtaPhala,
  }));

  const ratingCounts = [
    { r: 'Excellent', v: year.excellent }, { r: 'Good', v: year.good },
    { r: 'Average', v: year.average }, { r: 'Caution', v: year.caution }, { r: 'Avoid', v: year.avoid },
  ].filter((x) => x.v > 0);
  const donutTotal = ratingCounts.reduce((s, x) => s + x.v, 0) || 1;

  const barCol = (pct: number) => (pct >= 100 ? '#15803d' : pct >= 70 ? '#65a30d' : pct >= 40 ? '#ca8a04' : '#b91c1c');
  const gradeCol = (g: string) => (g === 'Purna' ? '#15803d' : g === 'Madhyama' ? '#65a30d' : g === 'Alpa' ? '#ca8a04' : '#b91c1c');

  return (
    <div className={printMode ? 'book-charts-grid' : 'grid grid-cols-1 xl:grid-cols-2 gap-4'}>

      {showPart1 && (<>
      {/* ===== 1. SHADBALA BAR CHART ===== */}
      <div className={boxCls}>
        <div className={titleCls}>{L('ଷଡ଼ବଳ ଗ୍ରାଫ୍ — ଗ୍ରହ ଶକ୍ତି', 'षड्बल ग्राफ — ग्रह शक्ति', 'Shadbala Graph — Planetary Strength')}</div>
        <div className={subCls}>{L('ଆବଶ୍ୟକ ରୂପର % • ଗାଢ଼ ରେଖା = ୧୦୦% (ଯେତିକି ଆବଶ୍ୟକ)', 'आवश्यक रूप का % • गहरी रेखा = १००% (जितना ज़रूरी)', '% of the rupas needed • dark line = 100% (what is needed)')}</div>
        <svg viewBox="0 0 340 205" className="w-full h-auto">
          {Array.from({ length: shadTop / 50 + 1 }, (_, k) => k * 50).map((g) => {
            const x = 42 + (g / shadTop) * 238;
            return (
              <g key={g}>
                <line x1={x} y1={12} x2={x} y2={182} stroke={grid} strokeDasharray={g === 0 ? undefined : '2 2'} />
                <text x={x} y={195} fontSize="9.4" fill={axis} textAnchor="middle">{formatNumber(g)}%</text>
              </g>
            );
          })}
          {shadbalaRows.map((r, i) => {
            const y = 14 + i * 24;
            const w = Math.max(3, (Math.max(0, r.pct) / shadTop) * 238);
            const past = w - (100 / shadTop) * 238;
            const labelInside = w >= 42 && !(past > 0 && past < 40);
            return (
              <g key={r.p}>
                <text x={36} y={y + 12} fontSize="11.3" fill={ink} fontWeight="700" textAnchor="end">{PS[r.p]}</text>
                <rect x={42} y={y} width={238} height={17} fill={track} stroke={grid} rx="2" />
                <rect x={42} y={y} width={w} height={17} fill={barCol(r.pct)} opacity="0.9" rx="2" />
                <text
                  x={labelInside ? 42 + w - 4 : 42 + w + 4}
                  y={y + 11.5}
                  fontSize="10"
                  fill={labelInside ? '#ffffff' : ink}
                  fontWeight="800"
                  textAnchor={labelInside ? 'end' : 'start'}
                >
                  {formatNumber(r.pct)}%
                </text>
                <text x={336} y={y + 11.5} fontSize="9.4" fill={axis} textAnchor="end">#{formatNumber(r.rank)} • {formatNumber(r.rupas)}</text>
              </g>
            );
          })}
          <line x1={42 + (100 / shadTop) * 238} y1={10} x2={42 + (100 / shadTop) * 238} y2={184} stroke={ink} strokeWidth="1.4" />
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
              <text x={26} y={y + 3} fontSize="10" fill={axis} textAnchor="end">{formatNumber(g)}</text>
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
                <text x={x + 9.5} y={171 - h} fontSize="10.6" fill={ink} fontWeight="800" textAnchor="middle">{formatNumber(v)}</text>
                <text x={x + 9.5} y={186} fontSize="10" fill={axis} textAnchor="middle">{formatNumber(item.houseNumber)}</text>
              </g>
            );
          })}
          <text x={182} y={201} fontSize="10" fill={axis} textAnchor="middle">{L('ଭାବ (୧–୧୨)', 'भाव (१–१२)', 'House (1–12)')}</text>
        </svg>
      </div>

      {/* ===== 3. VIMSHOPAK BAR CHART ===== */}
      <div className={boxCls}>
        <div className={titleCls}>{L('ବିଂଶୋପକ ବଳ ଗ୍ରାଫ୍ — ସଂଯୁକ୍ତ ଶକ୍ତି', 'विंशोपक बल ग्राफ — संयुक्त शक्ति', 'Vimsopaka Graph — Composite Strength')}</div>
        <div className={subCls}>{L('୨୦ ବିନ୍ଦୁ ମଧ୍ୟରୁ • ଉଚ୍ଚତମ ପ୍ରଥମ', '२० में से अंक • उच्चतम प्रथम', 'Out of 20 points • highest first')}</div>
        <svg viewBox="0 0 340 190" className="w-full h-auto">
          {[0, 5, 10, 15, 20].map((g) => {
            const x = 42 + (g / 20) * 238;
            return <g key={g}>
              <line x1={x} y1={12} x2={x} y2={162} stroke={grid} strokeDasharray={g === 0 ? undefined : '2 2'} />
              <text x={x} y={174} fontSize="10" fill={axis} textAnchor="middle">{formatNumber(g)}</text>
            </g>;
          })}
          {vimRows.map((r, i) => {
            const y = 12 + i * 21;
            const w = Math.max(3, (r.score / 20) * 238);
            const labelInside = w >= 36;
            return (
              <g key={r.p}>
                <text x={36} y={y + 12} fontSize="10.6" fill={ink} fontWeight="700" textAnchor="end">{PS[r.p]}</text>
                <rect x={42} y={y} width={238} height={16} fill={track} stroke={grid} rx="2" />
                <rect x={42} y={y} width={w} height={16} fill={gradeCol(r.grade)} opacity="0.88" rx="2" />
                <text
                  x={labelInside ? 42 + w - 4 : 42 + w + 4}
                  y={y + 11.5}
                  fontSize="10"
                  fill={labelInside ? '#ffffff' : ink}
                  fontWeight="800"
                  textAnchor={labelInside ? 'end' : 'start'}
                >
                  {formatNumber(r.score)}
                </text>
                <text x={336} y={y + 11.5} fontSize="9.4" fill={axis} textAnchor="end">{GRADE_LOCAL[language][r.grade] ?? r.grade}</text>
              </g>
            );
          })}
        </svg>
      </div>
      </>)}

      {showPart2 && (<>
      {/* ===== 4. ISHTA AND KASHTA PHALA ===== */}
      <div className={boxCls}>
        <div className={titleCls}>{L('ଇଷ୍ଟ ଓ କଷ୍ଟ ଫଳ', 'इष्ट व कष्ट फल', 'Ishta and Kashta Phala')}</div>
        <div className={subCls}>{L('ଉଚ୍ଚ ବଳ ଓ ଚେଷ୍ଟା ବଳରୁ (ପରାଶର), ୦–୬୦ • ସବୁଜ = ଇଷ୍ଟ • ଲାଲ = କଷ୍ଟ', 'उच्च बल और चेष्टा बल से (पराशर), ०–६० • हरा = इष्ट • लाल = कष्ट', 'From Uchcha and Cheshta Bala (Parashara), 0–60 • green = Ishta • red = Kashta')}</div>
        <svg viewBox="0 0 340 190" className="w-full h-auto">
          {[0, 20, 40, 60].map((g) => {
            const y = 160 - (g / 60) * 140;
            return <g key={g}>
              <line x1={30} y1={y} x2={335} y2={y} stroke={g === 0 ? axis : grid} strokeWidth={g === 0 ? 1.5 : 1} />
              <text x={26} y={y + 3} fontSize="10" fill={axis} textAnchor="end">{formatNumber(g)}</text>
            </g>;
          })}
          {ishtaRows.map((r, i) => {
            const x = 36 + i * 43;
            const hi = Math.max(1.5, (r.ishta / 60) * 140);
            const hk = Math.max(1.5, (r.kashta / 60) * 140);
            return (
              <g key={r.p}>
                <rect x={x} y={160 - hi} width={16} height={hi} fill="#15803d" opacity="0.88" rx="2" />
                <rect x={x + 18} y={160 - hk} width={16} height={hk} fill="#b91c1c" opacity="0.8" rx="2" />
                <text x={x + 8} y={156 - hi} fontSize="9.4" fill={ink} fontWeight="700" textAnchor="middle">{formatNumber(Math.round(r.ishta))}</text>
                <text x={x + 26} y={156 - hk} fontSize="9.4" fill={ink} fontWeight="700" textAnchor="middle">{formatNumber(Math.round(r.kashta))}</text>
                <text x={x + 17} y={175} fontSize="11.3" fill={ink} fontWeight="700" textAnchor="middle">{PS[r.p]}</text>
              </g>
            );
          })}
        </svg>
      </div>

      </>)}

      {showDays && (<>
      {/* ===== 5. THE DAYS OF EACH MONTH ===== */}
      <div className={boxCls}>
        <div className={titleCls}>{L('ପ୍ରତି ମାସର ଦିନ', 'हर महीने के दिन', 'The days of each month')}</div>
        <div className={subCls}>{L('ସୂର୍ଯ୍ୟୋଦୟରେ ତାରା, ଚନ୍ଦ୍ର ଓ ତିଥିରୁ କେତୋଟି ଶୁଭ • ସଂଖ୍ୟା = ତିନୋଟି ଶୁଭ ଥିବା ଦିନ', 'सूर्योदय पर तारा, चंद्र और तिथि में से कितने शुभ • संख्या = तीनों शुभ वाले दिन', 'How many of Tara, Moon and Tithi are good at sunrise • number = days with all three')}</div>
        <svg viewBox="0 0 340 190" className="w-full h-auto">
          <line x1={26} y1={162} x2={335} y2={162} stroke={axis} strokeWidth="1.5" />
          {months.map(([ym, c], i) => {
            const pitch = 306 / Math.max(1, months.length);
            const barW = pitch - 5;
            const x = 29 + i * pitch;
            let y = 162;
            return (
              <g key={ym}>
                {(['Excellent', 'Good', 'Average', 'Caution', 'Avoid'] as const).map((r) => {
                  const h = ((c[r] ?? 0) / 31) * 140;
                  y -= h;
                  return h > 0 ? <rect key={r} x={x} y={y} width={barW} height={h} fill={RATING_FILL[r]} opacity="0.9" stroke={printMode ? '#ffffff' : 'rgb(var(--dj-surface))'} strokeWidth="0.6" /> : null;
                })}
                <text x={x + barW / 2} y={y - 4} fontSize="10.6" fill={RATING_FILL.Excellent} fontWeight="800" textAnchor="middle">{formatNumber(c.Excellent ?? 0)}</text>
                <text x={x + barW / 2} y={174} fontSize="8.1" fill={axis} textAnchor="middle">{MONTH_SHORT[language][Number(ym.slice(5, 7)) - 1]}</text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* ===== 6. THE YEAR IN ONE RING ===== */}
      <div className={boxCls}>
        <div className={titleCls}>{L('ଆଗାମୀ ୩୬୫ ଦିନ', 'आगे के ३६५ दिन', 'The next 365 days')}</div>
        <div className={subCls}>{L('ତାରା, ଚନ୍ଦ୍ର ଓ ତିଥି: କେତୋଟି ଶୁଭ', 'तारा, चंद्र और तिथि: कितने शुभ', 'Tara, Moon and Tithi: how many are good')}</div>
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
                    fill={RATING_FILL[rc.r as DayRating]} opacity="0.9" stroke={printMode ? '#ffffff' : 'rgb(var(--dj-surface))'} strokeWidth="1" />
                );
              });
            })()}
            <text x={0} y={-2} fontSize="16.3" fill={ink} fontWeight="900" textAnchor="middle">{formatNumber(donutTotal)}</text>
            <text x={0} y={12} fontSize="10" fill={axis} textAnchor="middle">{L('ଦିନ', 'दिन', 'days')}</text>
          </g>
          <g transform="translate(165,32)">
            {ratingCounts.map((rc, i) => (
              <g key={`l${rc.r}`} transform={`translate(0,${i * 24})`}>
                <rect width="12" height="12" fill={RATING_FILL[rc.r as DayRating]} rx="2" />
                <text x={18} y={10} fontSize="11.3" fill={ink} fontWeight="700">
                  {DAY_CLASS[rc.r as DayRating][language]}
                </text>
                <text x={165} y={10} fontSize="11.3" fill={axis} textAnchor="end">{formatNumber(rc.v)} • {formatNumber(Math.round((rc.v / donutTotal) * 100))}%</text>
              </g>
            ))}
          </g>
        </svg>
      </div>
      </>)}
    </div>
  );
};
