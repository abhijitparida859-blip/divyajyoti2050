// ============================================================================
//  COLOUR GRAPHS OF THE KUNDALI PDF
//  Zodiac wheel (grahas at their exact longitude), share of the four Tattvas,
//  the Vimshottari Dasha as a ribbon by age, Shadbala bars, Sarvashtakavarga columns.
//  Every value comes from the chart; nothing is estimated here.
//  Fixed px sizes (an A4 sheet is 794 px wide). Letters are HTML, not SVG text, so the
//  PDF picture uses the same Odia / Hindi font as the rest of the page.
// ============================================================================
import React from 'react';
import type { BirthChartData, PlanetName } from '../../types/jataka';
import { GrahaPic } from './KundaliPdfArt';

type Lang = 'or' | 'hi' | 'en';
interface Props {
  chartData: BirthChartData;
  language: Lang;
  formatNumber: (v: string | number) => string;
  /** Short names, as used in the charts of the PDF. */
  graha: (p: PlanetName) => string;
  rashi: (sign: string) => string;
}

export const GRAHA_COLOR: Record<PlanetName, string> = {
  Surya: '#ea580c', Chandra: '#0891b2', Mangala: '#dc2626', Budha: '#15803d', Guru: '#b7791f',
  Shukra: '#db2777', Shani: '#1e40af', Rahu: '#475569', Ketu: '#7c3aed',
};
const ORDER: PlanetName[] = ['Surya', 'Chandra', 'Mangala', 'Budha', 'Guru', 'Shukra', 'Shani', 'Rahu', 'Ketu'];
const SEVEN = ORDER.slice(0, 7);
const TWELVE = Array.from({ length: 12 }, (_, i) => i);
/** Fire, earth, air, water: Mesha is fire, then they repeat. */
const TATTVA = [
  { or: 'ଅଗ୍ନି', hi: 'अग्नि', en: 'Fire', soft: '#fee2d5', deep: '#ea580c' },
  { or: 'ପୃଥ୍ୱୀ', hi: 'पृथ्वी', en: 'Earth', soft: '#e4f0cf', deep: '#4d7c0f' },
  { or: 'ବାୟୁ', hi: 'वायु', en: 'Air', soft: '#d9f1f5', deep: '#0891b2' },
  { or: 'ଜଳ', hi: 'जल', en: 'Water', soft: '#dfe3fb', deep: '#4338ca' },
];
const tri = (l: Lang, or: string, hi: string, en: string) => (l === 'or' ? or : l === 'hi' ? hi : en);

/** Point on a circle; 0° Mesha is at the top, degrees go clockwise. */
export const onWheel = (longitude: number, r: number, c: number) => {
  const a = ((longitude - 90) * Math.PI) / 180;
  return { x: c + r * Math.cos(a), y: c + r * Math.sin(a) };
};

/**
 * Where the graha names stand on the wheel: each as near to its true degree as possible, and
 * `gap` degrees from its neighbours. The order around the wheel never changes; a thin line
 * joins the name to the exact degree.
 */
export function spreadOnWheel(longitudes: number[], gap = 19): number[] {
  const n = longitudes.length;
  const order = longitudes.map((_, i) => i).sort((a, b) => longitudes[a] - longitudes[b]);
  // Cut the circle at the widest empty stretch, so a group around 0° stays together.
  let cut = 0;
  let widest = -1;
  order.forEach((o, k) => {
    const prev = longitudes[order[(k + n - 1) % n]];
    const space = (longitudes[o] - prev + 360) % 360 || (n === 1 ? 360 : 0);
    if (space > widest) {
      widest = space;
      cut = k;
    }
  });
  const line = order.map((_, k) => order[(cut + k) % n]);
  const start = longitudes[line[0]];
  const at = line.map((o) => (longitudes[o] - start + 360) % 360);
  const groups: { items: number[]; sum: number }[] = [];
  const first = (g: { items: number[]; sum: number }) => g.sum / g.items.length;
  at.forEach((x, k) => {
    groups.push({ items: [k], sum: x });
    while (groups.length > 1) {
      const b = groups[groups.length - 1];
      const a = groups[groups.length - 2];
      if (first(b) >= first(a) + a.items.length * gap) break;
      // The two groups touch: one group, centred on the true degrees of all its members.
      const m = a.items.length;
      groups.splice(-2, 2, { items: [...a.items, ...b.items], sum: a.sum + b.sum - b.items.length * m * gap });
    }
  });
  const out = new Array<number>(n).fill(0);
  groups.forEach((g) => g.items.forEach((k, j) => (out[line[k]] = (((start + first(g) + j * gap) % 360) + 360) % 360)));
  return out;
}

const Label: React.FC<{ x: number; y: number; w?: number; className?: string; style?: React.CSSProperties; children: React.ReactNode }> = ({ x, y, w = 60, className = '', style, children }) => (
  <div className={className} style={{ position: 'absolute', left: x - w / 2, top: y - 8, width: w, height: 16, lineHeight: '16px', textAlign: 'center', whiteSpace: 'nowrap', ...style }}>
    {children}
  </div>
);

const Title: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="mb-1 border-b border-amber-400 pb-0.5 text-[10.5px] font-extrabold text-amber-900">{children}</div>
);

export const ZodiacWheel: React.FC<Props & { size?: number }> = ({ chartData, language, formatNumber, graha, rashi, size = 250 }) => {
  const c = size / 2;
  const outer = c - 2;
  const inner = outer - 27;
  const core = 34;
  const lons = ORDER.map((p) => chartData.planets[p].longitude);
  const spots = spreadOnWheel(lons);
  // Names without the word "Rashi": they stand in narrow boxes.
  const signAt = (i: number) => rashi(chartData.houses.find((h) => h.signIndex === i)?.sign ?? '').replace(/\s*(ରାଶି|राशि)$/, '');
  const lagna = onWheel(chartData.ascendantSignIndex * 30 + (chartData.ascendantDegree % 30), inner, c);
  const sector = (i: number) => {
    const a = onWheel(i * 30, outer, c);
    const b = onWheel((i + 1) * 30, outer, c);
    const d = onWheel((i + 1) * 30, inner, c);
    const e = onWheel(i * 30, inner, c);
    return `M${a.x} ${a.y}A${outer} ${outer} 0 0 1 ${b.x} ${b.y}L${d.x} ${d.y}A${inner} ${inner} 0 0 0 ${e.x} ${e.y}Z`;
  };
  return (
    <div className="flex items-center gap-4">
      <div style={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ display: 'block' }}>
          <circle cx={c} cy={c} r={inner} fill="#fffdf6" />
          {TWELVE.map((i) => (
            <path key={i} d={sector(i)} fill={TATTVA[i % 4].soft} stroke="#b45309" strokeWidth={i === chartData.ascendantSignIndex ? 2.4 : 0.8} />
          ))}
          {TWELVE.map((i) => {
            const a = onWheel(i * 30, inner, c);
            const b = onWheel(i * 30, core, c);
            return <line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#e7d3a6" strokeWidth={0.7} />;
          })}
          <circle cx={c} cy={c} r={inner} fill="none" stroke="#b45309" strokeWidth={1.2} />
          <circle cx={c} cy={c} r={outer} fill="none" stroke="#7c1d18" strokeWidth={1.8} />
          <line x1={c} y1={c} x2={lagna.x} y2={lagna.y} stroke="#7c1d18" strokeWidth={1.6} strokeDasharray="4 3" />
          <circle cx={c} cy={c} r={core} fill="#7c1d18" stroke="#d97706" strokeWidth={2} />
          {ORDER.map((p, i) => {
            const tick = onWheel(lons[i], inner, c);
            const at = onWheel(spots[i], inner - 25, c);
            return (
              <g key={p}>
                <line x1={tick.x} y1={tick.y} x2={at.x} y2={at.y} stroke={GRAHA_COLOR[p]} strokeWidth={1} />
                <circle cx={tick.x} cy={tick.y} r={2.6} fill={GRAHA_COLOR[p]} />
              </g>
            );
          })}
        </svg>
        {TWELVE.map((i) => {
          const at = onWheel(i * 30 + 15, (outer + inner) / 2, c);
          return (
            <Label key={i} x={at.x} y={at.y} w={46} className="text-[8.5px] font-bold" style={{ color: TATTVA[i % 4].deep }}>
              {signAt(i)}
            </Label>
          );
        })}
        {ORDER.map((p, i) => {
          const at = onWheel(spots[i], inner - 21, c);
          const name = onWheel(spots[i], inner - 41, c);
          return (
            <React.Fragment key={p}>
              <GrahaPic planet={p} size={26} style={{ position: 'absolute', left: at.x - 13, top: at.y - 13 }} />
              <Label x={name.x} y={name.y} w={26} className="text-[8px] font-extrabold" style={{ color: GRAHA_COLOR[p], background: '#fffdf6', height: 11, lineHeight: '11px', marginTop: 2.5 }}>
                {graha(p)}
              </Label>
            </React.Fragment>
          );
        })}
        <Label x={c} y={c - 7} className="text-[8.5px] font-bold" style={{ color: '#fde68a' }}>
          {tri(language, 'ଲଗ୍ନ', 'लग्न', 'Lagna')}
        </Label>
        <Label x={c} y={c + 7} className="text-[9.5px] font-extrabold" style={{ color: '#fff' }}>
          {signAt(chartData.ascendantSignIndex)}
        </Label>
      </div>
      <div className="min-w-0 flex-1">
        <Title>{tri(language, 'ଜନ୍ମ ସମୟର ଆକାଶ — ଗ୍ରହଙ୍କ ଅଂଶ', 'जन्म समय का आकाश — ग्रहों के अंश', 'The sky at birth — degrees of the grahas')}</Title>
        {ORDER.map((p) => {
          const pos = chartData.planets[p];
          const deg = pos.longitude % 30;
          return (
            <div key={p} className="flex items-center gap-2 text-[9.5px] leading-[19px]">
              <GrahaPic planet={p} size={17} />
              <span className="font-bold" style={{ width: 46 }}>{graha(p)}</span>
              <span style={{ width: 62 }}>{rashi(pos.sign)}</span>
              <span style={{ position: 'relative', flex: 1, height: 7, borderRadius: 4, background: '#f3e7cd' }}>
                <span style={{ position: 'absolute', left: 0, top: 0, height: 7, width: `${(deg / 30) * 100}%`, borderRadius: 4, background: GRAHA_COLOR[p] }} />
              </span>
              <span className="text-right font-semibold" style={{ width: 40 }}>{formatNumber(deg.toFixed(1))}°</span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/**
 * Share of each Tattva. The same count as `elementalBalance` of the Janma Panchang engine:
 * nine grahas, the Lagna counted twice and the Moon once more.
 */
export function tattvaShares(planets: Record<PlanetName, { signIndex: number }>, lagnaSignIndex: number) {
  const total = ORDER.length + 3;
  return TATTVA.map((t, i) => {
    const here = ORDER.filter((p) => planets[p].signIndex % 4 === i);
    const lagna = lagnaSignIndex % 4 === i;
    const points = here.length + (lagna ? 2 : 0) + (here.includes('Chandra') ? 1 : 0);
    return { ...t, here, lagna, points, total, percent: Math.round((points / total) * 100) };
  });
}

export const TattvaBars: React.FC<Props> = ({ chartData, language, formatNumber, graha }) => (
  <div>
    <div className="book-subhead">{tri(language, 'ଚାରି ତତ୍ତ୍ୱର ସନ୍ତୁଳନ', 'चार तत्त्वों का संतुलन', 'Balance of the four elements')}</div>
    <div className="grid grid-cols-4 gap-2">
      {tattvaShares(chartData.planets, chartData.ascendantSignIndex).map((t) => (
        <div key={t.en} className="rounded-md px-2 py-1.5" style={{ background: t.soft, border: `1px solid ${t.deep}` }}>
          <div className="flex items-center justify-between text-[10px] font-extrabold" style={{ color: t.deep }}>
            <span>{t[language]}</span>
            <span className="text-[14px] leading-[18px]">{formatNumber(t.percent)}%</span>
          </div>
          <div className="my-1 flex gap-[2px]">
            {Array.from({ length: t.total }, (_, k) => (
              <span key={k} style={{ flex: 1, height: 6, borderRadius: 2, background: k < t.points ? t.deep : '#ffffff' }} />
            ))}
          </div>
          <div className="text-[8.5px] font-semibold leading-snug text-stone-700">
            {[...(t.lagna ? [tri(language, 'ଲଗ୍ନ', 'लग्न', 'Lagna')] : []), ...t.here.map(graha)].join(', ') || '—'}
          </div>
        </div>
      ))}
    </div>
    <div className="mt-0.5 text-[8.5px] font-semibold text-stone-600">
      {tri(language, '୯ ଗ୍ରହ ଓ ଲଗ୍ନ; ଲଗ୍ନ ଓ ଚନ୍ଦ୍ର ଦୁଇଥର ଗଣା ହୋଇଛି', '९ ग्रह और लग्न; लग्न और चंद्र दो बार गिने गए हैं', 'Nine grahas and the Lagna; the Lagna and the Moon count twice')}
    </div>
  </div>
);

const YEAR = 365.2425 * 86400000;
const ms = (iso: string) => Date.parse(`${iso.slice(0, 10)}T00:00:00Z`);

export const DashaRibbon: React.FC<Props> = ({ chartData, language, formatNumber, graha }) => {
  const birth = ms(chartData.dateTime);
  const parts = chartData.dashas
    .map((d) => ({ planet: d.planet, from: Math.max(birth, ms(d.startDate)), to: ms(d.endDate) }))
    .filter((d) => Number.isFinite(d.from) && Number.isFinite(d.to) && d.to > d.from);
  if (!Number.isFinite(birth) || !parts.length) return null;
  const end = parts[parts.length - 1].to;
  const at = (t: number) => ((t - birth) / (end - birth)) * 100;
  const age = (t: number) => Math.round((t - birth) / YEAR);
  const now = Date.now();
  return (
    <div>
      <div className="book-subhead">{tri(language, '୧୨୦ ବର୍ଷର ବିଂଶୋତ୍ତରୀ ଚକ୍ର — କେଉଁ ବୟସରେ କାହାର ମହାଦଶା', '१२० वर्ष का विंशोत्तरी चक्र — किस उम्र में किसकी महादशा', 'The 120-year Vimshottari cycle — whose Mahadasha at what age')}</div>
      <div style={{ position: 'relative', height: 66, marginTop: 4 }}>
        {parts.map((d, i) => {
          const w = at(d.to) - at(d.from);
          return (
            <div key={`${d.planet}${d.from}`} style={{ position: 'absolute', left: `${at(d.from)}%`, width: `${w}%`, top: 14, height: 28, background: GRAHA_COLOR[d.planet], borderRight: '1.5px solid #fff' }}>
              <div className="text-center text-[9px] font-extrabold" style={{ color: '#fff', lineHeight: '28px', whiteSpace: 'nowrap', overflow: 'hidden' }}>{w > 4.2 ? graha(d.planet) : ''}</div>
              <div className="text-[8.5px] font-bold text-stone-700" style={{ position: 'absolute', right: i === parts.length - 1 ? 0 : -14, top: 31, width: 28, textAlign: i === parts.length - 1 ? 'right' : 'center' }}>{formatNumber(age(d.to))}</div>
            </div>
          );
        })}
        {now > birth && now < end && (
          <div style={{ position: 'absolute', left: `${at(now)}%`, top: 12, height: 32, width: 2, marginLeft: -1, background: '#111827' }}>
            <div className="text-[8.5px] font-extrabold text-stone-900" style={{ position: 'absolute', top: -14, left: at(now) < 8 ? 0 : -24, width: 50, textAlign: at(now) < 8 ? 'left' : 'center' }}>{tri(language, 'ଏବେ', 'अभी', 'Now')}</div>
          </div>
        )}
      </div>
      <div className="text-center text-[8.5px] font-semibold text-stone-600">{tri(language, 'ତଳର ସଂଖ୍ୟା = ମହାଦଶା ଶେଷ ହେବା ବେଳର ବୟସ (ବର୍ଷ)', 'नीचे की संख्या = महादशा पूरी होने पर उम्र (वर्ष)', 'Numbers below = age in years when that Mahadasha ends')}</div>
    </div>
  );
};

/** Shadbala against the strength each graha needs (100%). */
export const ShadbalaBars: React.FC<Props> = ({ chartData, language, formatNumber, graha }) => {
  const rows = SEVEN.map((p) => ({ p, v: chartData.shadbala.planets[p].strengthPercentage }));
  const max = Math.max(130, ...rows.map((r) => r.v));
  return (
    <div>
      <div className="book-subhead">{tri(language, 'ଷଡ଼ବଳ ଗ୍ରାଫ୍ (ଆବଶ୍ୟକ ବଳର %)', 'षड्बल ग्राफ (ज़रूरी बल का %)', 'Shadbala (% of the strength needed)')}</div>
      <div style={{ position: 'relative' }}>
        {rows.map(({ p, v }) => (
          <div key={p} className="flex items-center gap-2 text-[9.5px]" style={{ height: 19 }}>
            <span className="font-bold" style={{ width: 44 }}>{graha(p)}</span>
            <span style={{ position: 'relative', flex: 1, height: 11, borderRadius: 3, background: '#f3ead6' }}>
              <span style={{ position: 'absolute', left: 0, top: 0, height: 11, width: `${(v / max) * 100}%`, borderRadius: 3, background: GRAHA_COLOR[p], opacity: v >= 100 ? 1 : 0.55 }} />
              <span style={{ position: 'absolute', left: `${(100 / max) * 100}%`, top: -4, height: 19, width: 1.5, background: '#111827' }} />
            </span>
            <span className="text-right font-bold" style={{ width: 34 }}>{formatNumber(v)}%</span>
          </div>
        ))}
      </div>
      <div className="text-[8.5px] font-semibold text-stone-600">{tri(language, 'କଳା ରେଖା = ୧୦୦% (ଶାସ୍ତ୍ରରେ କୁହାଯାଇଥିବା ନ୍ୟୂନତମ ବଳ)', 'काली रेखा = १००% (शास्त्र में बताया न्यूनतम बल)', 'Black line = 100%, the minimum named in the texts')}</div>
    </div>
  );
};

export const BinduColumns: React.FC<Props> = ({ chartData, language, formatNumber, rashi }) => {
  const rows = chartData.houses.map((h) => ({ n: h.houseNumber, sign: h.sign, v: chartData.ashtakavarga.sarvashtakavarga[h.signIndex] ?? 0 }));
  const max = Math.max(40, ...rows.map((r) => r.v));
  const H = 104;
  return (
    <div>
      <div className="book-subhead">{tri(language, '୧୨ ଭାବର ବିନ୍ଦୁ (ସର୍ବାଷ୍ଟକବର୍ଗ)', '१२ भाव के बिंदु (सर्वाष्टकवर्ग)', 'Bindus of the 12 houses')}</div>
      <div style={{ position: 'relative', height: H + 28 }}>
        <div style={{ position: 'absolute', left: 0, right: 0, top: H - (28 / max) * (H - 14), height: 1, background: '#78716c' }} />
        <div className="flex gap-[3px]" style={{ height: H + 28 }}>
          {rows.map((r) => {
            const h = (r.v / max) * (H - 14);
            return (
              <div key={r.n} style={{ position: 'relative', flex: 1 }}>
                <div style={{ position: 'absolute', left: 1, right: 1, top: H - h, height: h, borderRadius: '3px 3px 0 0', background: r.v >= 28 ? '#0f766e' : '#c2410c' }} />
                <div className="text-center text-[9px] font-extrabold" style={{ position: 'absolute', left: 0, right: 0, bottom: 34, lineHeight: '12px', color: '#fff' }}>{formatNumber(r.v)}</div>
                <div className="text-center text-[9px] font-extrabold text-stone-800" style={{ position: 'absolute', left: 0, right: 0, top: H + 1, lineHeight: '13px' }}>{formatNumber(r.n)}</div>
                <div className="text-center text-[6.5px] font-semibold text-stone-600" style={{ position: 'absolute', left: -2, right: -2, top: H + 14, lineHeight: '12px', whiteSpace: 'nowrap', overflow: 'hidden' }}>{rashi(r.sign)}</div>
              </div>
            );
          })}
        </div>
      </div>
      <div className="text-[8.5px] font-semibold text-stone-600">{tri(language, 'ରେଖା = ୨୮, ହାରାହାରି (୩୩୭ ÷ ୧୨)', 'रेखा = २८, औसत (३३७ ÷ १२)', 'Line = 28, the average (337 ÷ 12)')}</div>
    </div>
  );
};

/** Shadbala of the lord of each house, as a share of what Parashara asks of that planet (100% = enough). */
export const BhavaLordColumns: React.FC<Props> = ({ chartData, language, formatNumber, rashi }) => {
  const rows = chartData.bhavaAnalysis.bhavas.map((b) => ({ n: b.houseNumber, sign: b.sign, v: Math.round(chartData.shadbala.planets[b.lord].strengthPercentage) }));
  const H = 120;
  const top = Math.max(100, ...rows.map((r) => r.v));
  const colour = (v: number) => (v >= 100 ? '#047857' : '#c2410c');
  return (
    <div data-testid="kundali-bhava-lord-graph">
      <div className="book-subhead">{tri(language, 'ପ୍ରତି ଭାବର ସ୍ୱାମୀଙ୍କ ଷଡ଼ବଳ (ଆବଶ୍ୟକ ବଳର %)', 'हर भाव के स्वामी का षड्बल (आवश्यक बल का %)', 'Shadbala of the lord of each house (% of the strength asked for)')}</div>
      <div style={{ position: 'relative', height: H + 30 }}>
        {[100].map((g) => (
          <div key={g} style={{ position: 'absolute', left: 0, right: 0, top: H - (g / top) * (H - 14), height: 0, borderTop: '1px dashed #a8a29e' }} />
        ))}
        <div className="flex gap-[4px]" style={{ height: H + 30 }}>
          {rows.map((r) => {
            const h = Math.max(4, (r.v / top) * (H - 14));
            return (
              <div key={r.n} style={{ position: 'relative', flex: 1 }}>
                <div style={{ position: 'absolute', left: 2, right: 2, top: H - h, height: h, borderRadius: '3px 3px 0 0', background: colour(r.v) }} />
                <div className="text-center text-[9px] font-extrabold" style={{ position: 'absolute', left: 0, right: 0, top: H - h - 13, lineHeight: '12px', color: colour(r.v) }}>{formatNumber(r.v)}</div>
                <div className="text-center text-[9px] font-extrabold text-stone-800" style={{ position: 'absolute', left: 0, right: 0, top: H + 1, lineHeight: '13px' }}>{formatNumber(r.n)}</div>
                <div className="text-center text-[7px] font-semibold text-stone-600" style={{ position: 'absolute', left: 0, right: 0, top: H + 15, lineHeight: '12px', whiteSpace: 'nowrap', overflow: 'hidden' }}>{rashi(r.sign)}</div>
              </div>
            );
          })}
        </div>
      </div>
      <div className="flex flex-wrap gap-x-4 text-[8.5px] font-semibold text-stone-600">
        <span><span style={{ color: '#047857' }}>■</span> {tri(language, '୧୦୦% ବା ଅଧିକ: ପରାଶରଙ୍କ ଆବଶ୍ୟକ ବଳ ଅଛି', '१००% या अधिक: पराशर का आवश्यक बल है', '100% or more: has the strength Parashara asks for')}</span>
        <span><span style={{ color: '#c2410c' }}>■</span> {tri(language, '୧୦୦% ତଳେ', '१००% से कम', 'below 100%')}</span>
      </div>
    </div>
  );
};
