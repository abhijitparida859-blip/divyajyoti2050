// ============================================================================
//  FRONT COVER OF THE KUNDALI BOOK (short, year and whole-life reports)
//  A real book cover: the report's colour theme, a double gold frame with drawn corners,
//  and a mandala of the native's own sky — the 12 Rashis, the Lagna Rashi lit up and the
//  nine grahas at their exact degree. Every value comes from the chart.
//  Colours are plain hex chosen from the theme (an SVG copied into the PDF picture cannot
//  read CSS variables). Letters are HTML, so Odia / Hindi use the page's own font.
// ============================================================================
import React from 'react';
import type { BirthChartData, PlanetName } from '../../types/jataka';
import { GRAHA_COLOR, onWheel, spreadOnWheel } from './KundaliPdfGraphs';
import type { KundaliPdfTheme } from './KundaliPrintView';

type Lang = 'or' | 'hi' | 'en';

export interface CoverPalette {
  /** Dark part of the cover background (or the paper for the ink-saver theme). */
  deep: string;
  /** Lighter part of the background. */
  deep2: string;
  gold: string;
  goldSoft: string;
  /** Main letters on the cover. */
  ink: string;
  /** Quieter letters. */
  inkSoft: string;
  /** Fill of the boxes on the cover. */
  panel: string;
}

export const COVER_PALETTES: Record<KundaliPdfTheme, CoverPalette> = {
  sindoor_gold: { deep: '#3f0a0d', deep2: '#7c1d18', gold: '#e9b949', goldSoft: '#f8dc93', ink: '#fff7e3', inkSoft: '#f3d9a4', panel: '#5a1014' },
  kashi_saffron: { deep: '#5c1d07', deep2: '#b3440f', gold: '#f6c445', goldSoft: '#fde3a0', ink: '#fff8ec', inkSoft: '#fcd9a8', panel: '#7a2a0a' },
  royal_indigo: { deep: '#100c3c', deep2: '#2d2a87', gold: '#e6b842', goldSoft: '#f7dd96', ink: '#f8f6ff', inkSoft: '#d7d3f7', panel: '#1d1959' },
  // Ink saver: a light cover with maroon ink, so the printer spends little colour.
  ivory_maroon: { deep: '#fffdf8', deep2: '#fbf3e2', gold: '#a16207', goldSoft: '#c08a2c', ink: '#450a0a', inkSoft: '#7f1d1d', panel: '#fdf6e6' },
};

const ORDER: PlanetName[] = ['Surya', 'Chandra', 'Mangala', 'Budha', 'Guru', 'Shukra', 'Shani', 'Rahu', 'Ketu'];
const TWELVE = Array.from({ length: 12 }, (_, i) => i);

export interface CoverProps {
  chartData: BirthChartData;
  language: Lang;
  theme: KundaliPdfTheme;
  landscape: boolean;
  /** Short graha and rashi names, as in the charts of the book. */
  graha: (p: PlanetName) => string;
  rashi: (sign: string) => string;
  invocation: string;
  brandName: string;
  logoUrl: string;
  /** "Janma Kundali", the kind of book. */
  bookTitle: string;
  /** Short, year or whole-life edition. */
  editionTitle: string;
  name: string;
  birthLine: string;
  placeLine: string;
  facts: { label: string; value: string }[];
  contentsTitle: string;
  contents: string[];
  /** Year report: the twelve months by average day score. */
  monthBars?: { label: string; avg: number; shown?: string }[];
  monthBarsTitle?: string;
  footerLeft: string;
  footerRight: string;
}

const Lbl: React.FC<{ x: number; y: number; w: number; style?: React.CSSProperties; children: React.ReactNode }> = ({ x, y, w, style, children }) => (
  <div style={{ position: 'absolute', left: x - w / 2, top: y - 8, width: w, height: 16, lineHeight: '16px', textAlign: 'center', whiteSpace: 'nowrap', ...style }}>{children}</div>
);

/** The native's sky as a lotus mandala. */
export const CoverMandala: React.FC<{ chartData: BirthChartData; size: number; pal: CoverPalette; graha: (p: PlanetName) => string; rashi: (s: string) => string; lagnaWord: string }> = ({
  chartData,
  size,
  pal,
  graha,
  rashi,
  lagnaWord,
}) => {
  const c = size / 2;
  const petalOut = c - 2;
  const ringOut = c * 0.8;
  const ringIn = c * 0.62;
  const planetR = c * 0.47;
  const core = c * 0.27;
  const lons = ORDER.map((p) => chartData.planets[p].longitude);
  const spots = spreadOnWheel(lons, 24);
  const lagnaIdx = chartData.ascendantSignIndex;
  const signAt = (i: number) => rashi(chartData.houses.find((h) => h.signIndex === i)?.sign ?? '').replace(/\s*(ରାଶି|राशि)$/, '');
  const arc = (from: number, to: number, ro: number, ri: number) => {
    const a = onWheel(from, ro, c);
    const b = onWheel(to, ro, c);
    const d = onWheel(to, ri, c);
    const e = onWheel(from, ri, c);
    return `M${a.x} ${a.y}A${ro} ${ro} 0 0 1 ${b.x} ${b.y}L${d.x} ${d.y}A${ri} ${ri} 0 0 0 ${e.x} ${e.y}Z`;
  };
  // 24 lotus petals between the Rashi ring and the edge.
  const petals = Array.from({ length: 24 }, (_, i) => {
    const mid = i * 15 + 7.5;
    const base1 = onWheel(mid - 7.5, ringOut + 1, c);
    const base2 = onWheel(mid + 7.5, ringOut + 1, c);
    const tip = onWheel(mid, petalOut, c);
    const ctl1 = onWheel(mid - 6, petalOut - (petalOut - ringOut) * 0.25, c);
    const ctl2 = onWheel(mid + 6, petalOut - (petalOut - ringOut) * 0.25, c);
    return `M${base1.x} ${base1.y}Q${ctl1.x} ${ctl1.y} ${tip.x} ${tip.y}Q${ctl2.x} ${ctl2.y} ${base2.x} ${base2.y}Z`;
  });
  const lagnaPt = onWheel(lagnaIdx * 30 + (chartData.ascendantDegree % 30), ringIn, c);
  const lagnaCore = onWheel(lagnaIdx * 30 + (chartData.ascendantDegree % 30), core, c);
  return (
    <div data-testid="kundali-cover-mandala" style={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ display: 'block' }}>
        {petals.map((d, i) => (
          <path key={i} d={d} fill={i % 2 ? pal.panel : pal.deep2} stroke={pal.gold} strokeWidth={1} />
        ))}
        <circle cx={c} cy={c} r={ringOut} fill={pal.panel} stroke={pal.gold} strokeWidth={2} />
        {TWELVE.map((i) => (
          <path
            key={i}
            d={arc(i * 30, (i + 1) * 30, ringOut, ringIn)}
            fill={i === lagnaIdx ? pal.gold : i % 2 ? pal.deep : pal.deep2}
            stroke={pal.gold}
            strokeWidth={0.9}
          />
        ))}
        <circle cx={c} cy={c} r={ringIn} fill={pal.deep} stroke={pal.gold} strokeWidth={1.4} />
        {Array.from({ length: 27 }, (_, i) => {
          const a = onWheel((i * 360) / 27, ringIn, c);
          const b = onWheel((i * 360) / 27, ringIn - 6, c);
          return <line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={pal.goldSoft} strokeWidth={0.8} />;
        })}
        <circle cx={c} cy={c} r={planetR + 17} fill="none" stroke={pal.gold} strokeWidth={0.6} strokeDasharray="2 4" />
        <line x1={lagnaCore.x} y1={lagnaCore.y} x2={lagnaPt.x} y2={lagnaPt.y} stroke={pal.gold} strokeWidth={1.6} strokeDasharray="5 3" />
        {ORDER.map((p, i) => {
          const tick = onWheel(lons[i], ringIn - 7, c);
          const at = onWheel(spots[i], planetR, c);
          return (
            <g key={p}>
              <line x1={tick.x} y1={tick.y} x2={at.x} y2={at.y} stroke={GRAHA_COLOR[p]} strokeWidth={1.2} />
              <circle cx={tick.x} cy={tick.y} r={2.8} fill={GRAHA_COLOR[p]} stroke={pal.goldSoft} strokeWidth={0.6} />
              <circle cx={at.x} cy={at.y} r={size > 380 ? 16 : 14} fill={GRAHA_COLOR[p]} stroke={pal.goldSoft} strokeWidth={1.6} />
            </g>
          );
        })}
        <circle cx={c} cy={c} r={core} fill={pal.deep2} stroke={pal.gold} strokeWidth={2.2} />
        <circle cx={c} cy={c} r={core - 6} fill="none" stroke={pal.goldSoft} strokeWidth={0.8} />
      </svg>
      {TWELVE.map((i) => {
        const at = onWheel(i * 30 + 15, (ringOut + ringIn) / 2, c);
        return (
          <Lbl key={i} x={at.x} y={at.y} w={62} style={{ fontSize: size > 380 ? 11.5 : 10, fontWeight: 800, color: i === lagnaIdx ? pal.deep : pal.ink }}>
            {signAt(i)}
          </Lbl>
        );
      })}
      {ORDER.map((p, i) => {
        const at = onWheel(spots[i], planetR, c);
        return (
          <Lbl key={p} x={at.x} y={at.y} w={36} style={{ fontSize: size > 380 ? 10.5 : 9.5, fontWeight: 800, color: '#ffffff' }}>
            {graha(p)}
          </Lbl>
        );
      })}
      <Lbl x={c} y={c - 9} w={core * 2 - 14} style={{ fontSize: 10.5, fontWeight: 700, color: pal.goldSoft }}>
        {lagnaWord}
      </Lbl>
      <Lbl x={c} y={c + 9} w={core * 2 - 10} style={{ fontSize: 14, fontWeight: 900, color: pal.ink }}>
        {signAt(lagnaIdx)}
      </Lbl>
    </div>
  );
};

/** One drawn corner flourish; `flipX` / `flipY` mirror it inside the SVG (no CSS rotation). */
const Corner: React.FC<{ pal: CoverPalette; flipX?: boolean; flipY?: boolean; style: React.CSSProperties }> = ({ pal, flipX, flipY, style }) => (
  <svg width={64} height={64} viewBox="0 0 64 64" style={{ position: 'absolute', display: 'block', ...style }}>
    <g transform={`translate(${flipX ? 64 : 0} ${flipY ? 64 : 0}) scale(${flipX ? -1 : 1} ${flipY ? -1 : 1})`} fill="none" stroke={pal.gold} strokeLinecap="round">
      <path d="M4 60 V14 Q4 4 14 4 H60" strokeWidth={2} />
      <path d="M11 60 V20 Q11 11 20 11 H60" strokeWidth={0.9} />
      <path d="M18 18 Q30 22 30 34 Q22 32 18 18 Z" fill={pal.gold} stroke="none" />
      <path d="M18 18 Q22 30 34 30 Q32 22 18 18 Z" fill={pal.goldSoft} stroke="none" />
      <circle cx={18} cy={18} r={3.2} fill={pal.gold} stroke="none" />
      <circle cx={40} cy={7.5} r={1.8} fill={pal.gold} stroke="none" />
      <circle cx={7.5} cy={40} r={1.8} fill={pal.gold} stroke="none" />
    </g>
  </svg>
);

/** A thin gold rule with a small lotus bud in the middle. */
const Divider: React.FC<{ pal: CoverPalette; width?: number }> = ({ pal, width = 240 }) => (
  <svg width={width} height={14} viewBox={`0 0 ${width} 14`} style={{ display: 'block', margin: '0 auto' }}>
    <line x1={0} y1={7} x2={width / 2 - 16} y2={7} stroke={pal.gold} strokeWidth={1} />
    <line x1={width / 2 + 16} y1={7} x2={width} y2={7} stroke={pal.gold} strokeWidth={1} />
    <path d={`M${width / 2} 1 Q${width / 2 + 9} 7 ${width / 2} 13 Q${width / 2 - 9} 7 ${width / 2} 1 Z`} fill={pal.gold} />
    <circle cx={width / 2 - 12} cy={7} r={1.6} fill={pal.gold} />
    <circle cx={width / 2 + 12} cy={7} r={1.6} fill={pal.gold} />
  </svg>
);

export const KundaliPdfCover: React.FC<CoverProps> = (p) => {
  const pal = COVER_PALETTES[p.theme] ?? COVER_PALETTES.sindoor_gold;
  const lagnaWord = p.language === 'or' ? 'ଲଗ୍ନ' : p.language === 'hi' ? 'लग्न' : 'Lagna';
  const tracking = p.language === 'en' ? '0.16em' : '0';
  const mandalaSize = p.landscape ? 340 : p.monthBars?.length ? 400 : 440;
  const contentsCols = p.contents.length > 9 ? 3 : p.contents.length > 3 ? 2 : 1;

  const head = (
    <div style={{ textAlign: 'center' }}>
      <div style={{ fontSize: 12, fontWeight: 800, color: pal.inkSoft, letterSpacing: tracking, textTransform: p.language === 'en' ? 'uppercase' : 'none' }}>
        {p.invocation}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 8 }}>
        <span style={{ display: 'inline-block', width: 34, height: 34, borderRadius: 17, border: `1.5px solid ${pal.gold}`, overflow: 'hidden', background: '#140927', flexShrink: 0 }}>
          <img src={p.logoUrl} alt="" crossOrigin="anonymous" width={34} height={34} style={{ width: 34, height: 34, objectFit: 'cover', display: 'block' }} />
        </span>
        <span style={{ fontSize: 13.5, fontWeight: 800, color: pal.gold }}>{p.brandName}</span>
      </div>
      <div data-testid="kundali-cover-title" style={{ fontSize: p.landscape ? 36 : 42, fontWeight: 900, color: pal.gold, lineHeight: 1.25, marginTop: 10 }}>
        {p.bookTitle}
      </div>
      <div style={{ fontSize: 15, fontWeight: 700, color: pal.ink, marginTop: 4 }}>{p.editionTitle}</div>
      <div style={{ marginTop: 8 }}>
        <Divider pal={pal} />
      </div>
    </div>
  );

  const namePlate = (
    <div style={{ textAlign: 'center', border: `1.5px solid ${pal.gold}`, borderRadius: 10, background: pal.panel, padding: '12px 16px 13px' }}>
      <div data-testid="kundali-cover-name" style={{ fontSize: p.landscape ? 26 : 30, fontWeight: 900, color: pal.ink, lineHeight: 1.25, overflowWrap: 'anywhere' }}>
        {p.name}
      </div>
      <div style={{ fontSize: 12.5, fontWeight: 700, color: pal.inkSoft, marginTop: 5, lineHeight: 1.45 }}>{p.birthLine}</div>
      <div style={{ fontSize: 12.5, fontWeight: 700, color: pal.inkSoft, lineHeight: 1.45, overflowWrap: 'anywhere' }}>{p.placeLine}</div>
      <div style={{ display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: 8, marginTop: 9 }}>
        {p.facts.map((f) => (
          <span key={f.label} style={{ display: 'inline-block', border: `1px solid ${pal.gold}`, borderRadius: 999, padding: '3px 11px 4px', fontSize: 11, lineHeight: 1.35, color: pal.ink, background: pal.deep }}>
            <span style={{ color: pal.goldSoft, fontWeight: 700 }}>{f.label}</span> <b>{f.value}</b>
          </span>
        ))}
      </div>
    </div>
  );

  const contents = (
    <div style={{ border: `1px solid ${pal.gold}`, borderRadius: 10, padding: '9px 14px 10px', background: pal.panel }}>
      <div style={{ fontSize: 12, fontWeight: 900, color: pal.gold, textAlign: 'center', marginBottom: 6 }}>{p.contentsTitle}</div>
      <div data-testid="kundali-cover-contents" style={{ display: 'grid', gridTemplateColumns: `repeat(${contentsCols}, minmax(0, 1fr))`, gap: '3px 14px' }}>
        {p.contents.map((c) => (
          <div key={c} style={{ fontSize: contentsCols === 3 ? 9.6 : 10.5, lineHeight: 1.4, color: pal.ink, overflowWrap: 'anywhere' }}>
            <span style={{ color: pal.gold }}>✦</span> {c}
          </div>
        ))}
      </div>
      {p.monthBars && p.monthBars.length > 0 && (
        <div style={{ marginTop: 9 }}>
          <div style={{ fontSize: 10.5, fontWeight: 800, color: pal.goldSoft, textAlign: 'center', marginBottom: 4 }}>{p.monthBarsTitle}</div>
          <div data-testid="kundali-cover-month-bars" style={{ display: 'flex', alignItems: 'flex-end', gap: 5, height: 74 }}>
            {p.monthBars.map((m) => {
              const h = Math.max(6, Math.round((m.avg / 100) * 52));
              const col = m.avg >= 68 ? '#10b981' : m.avg >= 52 ? '#38bdf8' : '#f59e0b';
              return (
                <div key={m.label} style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end', height: '100%' }}>
                  <div style={{ fontSize: 8.5, fontWeight: 800, color: pal.ink, lineHeight: 1.1 }}>{m.shown ?? m.avg}</div>
                  <div style={{ width: '70%', height: h, background: col, borderRadius: '3px 3px 0 0', border: `1px solid ${pal.goldSoft}`, borderBottom: 'none', marginTop: 2 }} />
                  <div style={{ fontSize: 8.5, fontWeight: 700, color: pal.inkSoft, lineHeight: 1.3, whiteSpace: 'nowrap' }}>{m.label}</div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );

  const foot = (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, fontSize: 10.5, fontWeight: 700, color: pal.inkSoft, borderTop: `1px solid ${pal.gold}`, paddingTop: 7 }}>
      <span>{p.footerLeft}</span>
      <span>{p.footerRight}</span>
    </div>
  );

  const mandala = <CoverMandala chartData={p.chartData} size={mandalaSize} pal={pal} graha={p.graha} rashi={p.rashi} lagnaWord={lagnaWord} />;

  return (
    <div
      data-testid="kundali-pdf-cover"
      className="kundali-cover"
      style={{ position: 'relative', width: '100%', height: '100%', background: `linear-gradient(165deg, ${pal.deep2} 0%, ${pal.deep} 48%, ${pal.deep} 100%)`, borderRadius: 6, overflow: 'hidden' }}
    >
      <div style={{ position: 'absolute', inset: 7, border: `2px solid ${pal.gold}`, borderRadius: 5 }} />
      <div style={{ position: 'absolute', inset: 13, border: `0.8px solid ${pal.goldSoft}`, borderRadius: 3 }} />
      <Corner pal={pal} style={{ left: 9, top: 9 }} />
      <Corner pal={pal} flipX style={{ right: 9, top: 9 }} />
      <Corner pal={pal} flipY style={{ left: 9, bottom: 9 }} />
      <Corner pal={pal} flipX flipY style={{ right: 9, bottom: 9 }} />
      {p.landscape ? (
        <div style={{ position: 'absolute', inset: '40px 52px 30px', display: 'grid', gridTemplateColumns: `${mandalaSize}px minmax(0, 1fr)`, gap: 30, alignItems: 'center' }}>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14 }}>
            {mandala}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, minWidth: 0 }}>
            {head}
            {namePlate}
            {contents}
            {foot}
          </div>
        </div>
      ) : (
        <div style={{ position: 'absolute', inset: '44px 52px 32px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', alignItems: 'stretch', gap: 10 }}>
          {head}
          <div style={{ display: 'flex', justifyContent: 'center' }}>{mandala}</div>
          {namePlate}
          {contents}
          {foot}
        </div>
      )}
    </div>
  );
};
