// ============================================================================
//  FRONT COVER OF THE KUNDALI BOOK (short, year and whole-life reports)
//  A real book cover: the report's colour theme, a double gold frame with drawn corners, and
//  through a palace arch the sky at the minute and place of birth (BirthWindow, KundaliPdfArt.tsx):
//  its light, the shrine of the birth state, the 12 Rashis with the Lagna on the eastern horizon
//  and the nine grahas in their true direction. In the "Ratna Mandal" look a gold wheel with gems
//  stands there instead (GemWindow, KundaliPdfGem.tsx), in "Chitrit Patrika" the painted chart
//  (PatrikaWindow, KundaliPdfPatrika.tsx). Every value comes from the chart.
//  Colours are plain hex chosen from the theme (an SVG copied into the PDF picture cannot
//  read CSS variables). Letters are HTML, so Odia / Hindi use the page's own font.
// ============================================================================
import React from 'react';
import type { BirthChartData, PlanetName } from '../../types/jataka';
import { BirthWindow, BookLookContext, COVER_PALETTES, stateOfPlace, type CoverPalette } from './KundaliPdfArt';
import { GemWindow } from './KundaliPdfGem';
import { PatrikaWindow } from './KundaliPdfPatrika';
import { paintedStyleOf } from './look/patrikaChart';
import { STATE_LOOKS } from '../home/sky/stateLooks';
import type { KundaliPdfTheme } from './KundaliPrintView';

export { COVER_PALETTES, type CoverPalette };

type Lang = 'or' | 'hi' | 'en';

export interface CoverProps {
  chartData: BirthChartData;
  language: Lang;
  theme: KundaliPdfTheme;
  landscape: boolean;
  /** State of birth in English, for the shrine on the horizon. */
  stateEn?: string;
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
  /** Year book: days of each month on which Tara, Moon and Tithi are all good. */
  monthBars?: { label: string; days: number; shown: string }[];
  monthBarsTitle?: string;
  footerLeft: string;
  footerRight: string;
  /** Chart style and numerals, for the painted chart. */
  chartStyle: string;
  num: (n: number) => string;
}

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
  const tracking = p.language === 'en' ? '0.16em' : '0';
  const windowWidth = p.landscape ? 500 : p.monthBars?.length ? 520 : 610;
  const titleFont = p.language === 'or' ? "'Baloo Bhaina 2', 'Noto Sans Oriya', sans-serif" : "'Rozha One', 'Noto Serif Devanagari', serif";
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
      <div data-testid="kundali-cover-title" style={{ fontFamily: titleFont, fontSize: p.landscape ? 40 : 50, fontWeight: p.language === 'or' ? 800 : 400, color: pal.gold, lineHeight: 1.22, marginTop: 6 }}>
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
              const h = Math.max(4, Math.round((m.days / Math.max(1, ...p.monthBars!.map((x) => x.days))) * 52));
              return (
                <div key={m.label} style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end', height: '100%' }}>
                  <div style={{ fontSize: 8.5, fontWeight: 800, color: pal.ink, lineHeight: 1.1 }}>{m.shown}</div>
                  <div style={{ width: '70%', height: h, background: pal.gold, borderRadius: '3px 3px 0 0', border: `1px solid ${pal.goldSoft}`, borderBottom: 'none', marginTop: 2 }} />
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

  const look = React.useContext(BookLookContext);
  const mandala = look === 'patrika' ? (
    <PatrikaWindow chartData={p.chartData} width={windowWidth} theme={p.theme} chartStyle={paintedStyleOf(p.chartStyle)} language={p.language} num={p.num} graha={p.graha} rashi={p.rashi} />
  ) : look === 'ratna' ? (
    <GemWindow chartData={p.chartData} width={windowWidth} pal={pal} light={p.theme === 'ivory_maroon'} lagnaWord={p.facts[0]?.label ?? ''} graha={p.graha} rashi={p.rashi} />
  ) : (
    <BirthWindow chartData={p.chartData} width={windowWidth} pal={pal} light={p.theme === 'ivory_maroon'} language={p.language} stateEn={p.stateEn ?? stateOfPlace(p.placeLine, Object.keys(STATE_LOOKS))} graha={p.graha} rashi={p.rashi} />
  );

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
        <div style={{ position: 'absolute', inset: '40px 52px 30px', display: 'grid', gridTemplateColumns: `${windowWidth}px minmax(0, 1fr)`, gap: 26, alignItems: 'center' }}>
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
