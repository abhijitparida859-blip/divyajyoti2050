// ============================================================================
//  PICTURES OF THE KUNDALI BOOK (PDF)
//  • GrahaPic / GrahaWord: the real globe of a graha (small pictures painted once from the app's own
//    planet textures, so that 40 pages stay quick), beside its name in the tables.
//  • ChapterHead: the painted head of a chapter: night sky, a graha in a gold ring, number and name.
//  • BirthWindow: the sky at the minute and place of birth, seen through a palace arch.
//  html2canvas limits kept here: letters are HTML (an SVG in the PDF picture cannot use the page's font),
//  pictures are <img> (an SVG cannot load files there), no gradient to `transparent`, plain hex colours.
// ============================================================================
import React from 'react';
import type { BirthChartData, PlanetName } from '../../types/jataka';
import { mandalPoint, moonElongation, type KundaliLook } from '../../core/jataka/kundaliLook';
import { seededRandom } from '../../core/ui/starfield';
import { birthMood } from './look/BirthSky';
import { shrineOf } from '../home/sky/shrinePicture';
import { GrahaGem, moonShadow } from './look/GrahaArt';
import { nameWidth } from './look/lookWords';
import { layoutFitted } from './look/wheelLayout';
import { PatrikaHead } from './look/PatrikaHead';

type Lang = 'or' | 'hi' | 'en';
type BookTheme = 'sindoor_gold' | 'kashi_saffron' | 'royal_indigo' | 'ivory_maroon';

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

export const COVER_PALETTES: Record<BookTheme, CoverPalette> = {
  sindoor_gold: { deep: '#3f0a0d', deep2: '#7c1d18', gold: '#e9b949', goldSoft: '#f8dc93', ink: '#fff7e3', inkSoft: '#f3d9a4', panel: '#5a1014' },
  kashi_saffron: { deep: '#5c1d07', deep2: '#b3440f', gold: '#f6c445', goldSoft: '#fde3a0', ink: '#fff8ec', inkSoft: '#fcd9a8', panel: '#7a2a0a' },
  royal_indigo: { deep: '#100c3c', deep2: '#2d2a87', gold: '#e6b842', goldSoft: '#f7dd96', ink: '#f8f6ff', inkSoft: '#d7d3f7', panel: '#1d1959' },
  // Ink saver: a light cover with maroon ink, so the printer spends little colour.
  ivory_maroon: { deep: '#fffdf8', deep2: '#fbf3e2', gold: '#a16207', goldSoft: '#c08a2c', ink: '#450a0a', inkSoft: '#7f1d1d', panel: '#fdf6e6' },
};

/** Colour theme of the book, for the drawn parts inside its pages. */
export const BookThemeContext = React.createContext<BookTheme>('sindoor_gold');

/** Look of the Kundali page the book is made from: gems instead of globes in "Ratna Mandal", painted paper in "Chitrit Patrika". */
export const BookLookContext = React.createContext<KundaliLook>('aakash');

export const GRAHA_ORDER: readonly PlanetName[] = ['Surya', 'Chandra', 'Mangala', 'Budha', 'Guru', 'Shukra', 'Shani', 'Rahu', 'Ketu'];

const PICTURE: Record<PlanetName, string> = {
  Surya: '/textures/graha/surya.webp',
  Chandra: '/textures/graha/chandra.webp',
  Mangala: '/textures/graha/mangala.webp',
  Budha: '/textures/graha/budha.webp',
  Guru: '/textures/graha/guru.webp',
  Shukra: '/textures/graha/shukra.webp',
  Shani: '/textures/graha/shani.webp',
  Rahu: '/textures/graha/rahu.webp',
  Ketu: '/textures/graha/ketu.webp',
};
/** Balls fill 3/4 of their picture; the ring of Shani and the tail of Ketu need the rest, so those two are drawn larger. */
const LARGER: Partial<Record<PlanetName, number>> = { Shani: 1.45, Ketu: 1.5, Rahu: 1.05 };

export const GrahaPic: React.FC<{ planet: PlanetName; size: number; style?: React.CSSProperties }> = ({ planet, size, style }) => (
  <img src={PICTURE[planet]} alt="" width={size} height={size} style={{ width: size, height: size, display: 'block', flexShrink: 0, maxWidth: 'none', ...style }} />
);

/** The name of a graha with its globe before it. */
export const GrahaWord: React.FC<{ planet: PlanetName; size?: number; children: React.ReactNode }> = ({ planet, size = 14, children }) => (
  <span style={{ display: 'flex', alignItems: 'center', gap: 5, minWidth: 0 }}>
    <GrahaPic planet={planet} size={size} />
    <span style={{ minWidth: 0 }}>{children}</span>
  </span>
);

/** "अध्याय २ — name" → number and name; a head without a number stays whole. */
export function splitHead(text: string): { no: string; name: string } {
  const i = text.indexOf(' — ');
  return i > 0 && i < 26 ? { no: text.slice(0, i), name: text.slice(i + 3) } : { no: '', name: text };
}

/** Seven stars joined by lines, only for beauty. */
const STARS: [number, number, number][] = [[8, 24, 1.6], [26, 11, 2.2], [47, 20, 1.5], [66, 8, 1.8], [84, 22, 2.4], [103, 14, 1.5], [122, 27, 1.9]];

/** `half`: two chapters stand side by side, so the title gets the room of the stars. */
export const ChapterHead: React.FC<{ graha?: PlanetName; half?: boolean; children: React.ReactNode }> = ({ graha = 'Guru', half, children }) => {
  const theme = React.useContext(BookThemeContext);
  const look = React.useContext(BookLookContext);
  const gems = look === 'ratna';
  const pal = COVER_PALETTES[theme];
  const light = theme === 'ivory_maroon';
  const text = React.Children.toArray(children).join('');
  const { no, name } = splitHead(text);
  if (look === 'patrika') return <PatrikaHead theme={theme} pic={<GrahaPic planet={graha} size={32} />} no={no} name={name} heading={text} />;
  return (
    <div
      className="book-head-art"
      data-book-head={text}
      style={{
        position: 'relative',
        display: 'flex',
        alignItems: 'center',
        minHeight: 42,
        marginBottom: 8,
        padding: '4px 64px 5px 62px',
        borderRadius: 8,
        border: `1.5px solid ${pal.gold}`,
        background: light ? '#fffaf0' : `linear-gradient(100deg, ${pal.deep} 0%, ${pal.panel} 46%, ${pal.deep2} 100%)`,
        overflow: 'hidden',
      }}
    >
      {!half && <svg width={134} height={36} viewBox="0 0 134 36" style={{ position: 'absolute', right: 10, top: 3, display: 'block' }}>
        <path d={`M${STARS.map(([x, y]) => `${x} ${y}`).join('L')}`} fill="none" stroke={pal.goldSoft} strokeOpacity={light ? 0.5 : 0.4} strokeWidth={0.8} />
        {STARS.map(([x, y, r]) => (
          <path key={x} d={`M${x} ${y - r * 2}L${x + r * 0.6} ${y - r * 0.6}L${x + r * 2} ${y}L${x + r * 0.6} ${y + r * 0.6}L${x} ${y + r * 2}L${x - r * 0.6} ${y + r * 0.6}L${x - r * 2} ${y}L${x - r * 0.6} ${y - r * 0.6}z`} fill={pal.goldSoft} />
        ))}
      </svg>}
      <div style={{ position: 'absolute', left: 3, right: 3, top: 3, bottom: 3, border: `0.7px solid ${pal.goldSoft}`, borderRadius: 5, opacity: 0.6 }} />
      <div style={{ position: 'absolute', left: 12, top: '50%', marginTop: -18, width: 36, height: 36, borderRadius: 18, border: `1.6px solid ${pal.gold}`, background: light ? '#1d1235' : '#0c0a20', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
        {gems ? (
          <svg width={34} height={34} viewBox="0 0 34 34" style={{ display: 'block' }}>
            <GrahaGem planet={graha} x={17} y={17} r={10.5} />
          </svg>
        ) : (
          <GrahaPic planet={graha} size={34} />
        )}
      </div>
      <div style={{ position: 'relative', flex: 1, minWidth: 0 }}>
        {no && <div style={{ fontSize: 9, lineHeight: 1.3, fontWeight: 800, color: light ? pal.inkSoft : pal.gold }}>{no}</div>}
        <div style={{ fontSize: no ? 13.2 : 13.8, lineHeight: 1.32, fontWeight: 900, color: pal.ink, overflowWrap: 'anywhere' }}>{name}</div>
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------
//  The sky at birth through a palace arch
// ---------------------------------------------------------------------------
export const WINDOW_W = 600;
export const WINDOW_H = 474;
const W = WINDOW_W;
const H = WINDOW_H;
const CX = 300;
const CY = 258;
const RING_IN = 141;
const RING_OUT = 177;
const ROOM = 128;
const BALL = 15;

/** A cusped arch: nine small bows along a pointed curve. */
function archPath(inset = 0): string {
  const left = 26 + inset;
  const right = W - left;
  const spring = 206;
  const top = 12 + inset * 1.3;
  const at = (t: number): [number, number] => {
    const c = Math.cos(t);
    const s = Math.sin(t);
    // A little point in the middle
    return [CX - (CX - left) * c, spring - (spring - top) * (s * 0.94 + 0.06 * Math.pow(s, 14))];
  };
  const n = 11;
  let d = `M${left} ${H}V${spring}`;
  for (let i = 0; i < n; i++) {
    const [x1, y1] = at((Math.PI * i) / n);
    const [x2, y2] = at((Math.PI * (i + 1)) / n);
    const [mx, my] = at((Math.PI * (i + 0.5)) / n);
    const len = Math.hypot(x2 - x1, y2 - y1) || 1;
    const nx = (y2 - y1) / len;
    const ny = -(x2 - x1) / len;
    const out = i === 5 ? 16 : 13;
    d += `Q${(mx + nx * out).toFixed(1)} ${(my + ny * out).toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
  }
  return `${d}V${H}`;
}

export const Lotus: React.FC<{ x: number; y: number; r: number; pal: CoverPalette; petals?: number }> = ({ x, y, r, pal, petals = 8 }) => (
  <g>
    {Array.from({ length: petals }, (_, i) => {
      const a = (i * 2 * Math.PI) / petals;
      const p = (k: number, da: number) => `${(x + r * k * Math.cos(a + da)).toFixed(1)} ${(y + r * k * Math.sin(a + da)).toFixed(1)}`;
      return <path key={i} d={`M${x} ${y}Q${p(0.75, -0.42)} ${p(1, 0)}Q${p(0.75, 0.42)} ${x} ${y}z`} fill={i % 2 ? pal.gold : pal.goldSoft} stroke={pal.deep} strokeWidth={0.5} />;
    })}
    <circle cx={x} cy={y} r={r * 0.26} fill={pal.deep2} stroke={pal.goldSoft} strokeWidth={1} />
  </g>
);

/** A curl of a vine with leaves, for the corners above the arch. */
export const Vine: React.FC<{ pal: CoverPalette; flip?: boolean }> = ({ pal, flip }) => (
  <g transform={flip ? `translate(${W} 0) scale(-1 1)` : undefined} fill="none" stroke={pal.gold} strokeWidth={1.6} strokeLinecap="round">
    <path d="M44 44C78 60 110 52 122 30C128 18 114 10 106 20C100 28 110 36 118 30" />
    <path d="M44 44C58 78 48 112 32 126C22 134 14 122 22 114C30 108 38 116 32 126" />
    <path d="M122 30C146 34 164 26 176 16" />
    {[[70, 53, 14, 6], [94, 48, 13, -20], [52, 74, 13, 70], [50, 98, 12, 100], [150, 31, 12, -18]].map(([x, y, l, a]) => (
      <path key={`${x}`} d={`M0 0Q${l * 0.5} ${-l * 0.42} ${l} 0Q${l * 0.5} ${l * 0.42} 0 0z`} transform={`translate(${x} ${y}) rotate(${a})`} fill={pal.goldSoft} stroke="none" />
    ))}
  </g>
);

export const Lbl: React.FC<{ x: number; y: number; w: number; style?: React.CSSProperties; children: React.ReactNode }> = ({ x, y, w, style, children }) => (
  <div style={{ position: 'absolute', left: x - w / 2, top: y - 8, width: w, height: 16, lineHeight: '16px', textAlign: 'center', whiteSpace: 'nowrap', ...style }}>{children}</div>
);

const LIGHT_SKY: [string, string, string] = ['#f9ecc9', '#fbe3b4', '#fff5da'];

export const BirthWindow: React.FC<{
  chartData: BirthChartData;
  /** Width in px; the height is 0.79 of it. */
  width: number;
  pal: CoverPalette;
  light: boolean;
  language: Lang;
  stateEn?: string;
  graha: (p: PlanetName) => string;
  rashi: (sign: string) => string;
}> = ({ chartData, width, pal, light, language, stateEn, graha, rashi }) => {
  const id = `bw-${React.useId().replace(/[^a-zA-Z0-9]/g, '_')}`;
  const k = width / W;
  const height = Math.round(H * k);
  const mood = birthMood(chartData);
  const sky = light ? LIGHT_SKY : mood.colours;
  const night = mood.night && !light;
  const asc = chartData.ascendantDegree;
  const lagna = chartData.ascendantSignIndex;
  const shrine = shrineOf(stateEn);
  const sh = 104;
  const sw = shrine ? sh * shrine.ratio : 0;
  const font = Math.max(9.4, 11.4 * k);
  const names = GRAHA_ORDER.map(graha);
  const { spots, size: ball } = layoutFitted(
    GRAHA_ORDER.map((p, i) => ({ id: p, longitude: chartData.planets[p].longitude, labelWidth: (nameWidth(names[i], font) + 5) / k })),
    { ascendant: asc, cx: CX, cy: CY, from: 24, to: ROOM - 6, labelHeight: 15 / k, keepFree: shrine ? [{ x0: CX - 32, x1: CX + 32, y0: CY - 92, y1: CY }] : undefined },
    [BALL, 13, 11.2, 9.8]
  );
  const at = (lon: number, r: number) => mandalPoint(lon, asc, r, CX, CY);
  const f = (n: number) => n.toFixed(1);
  const signAt = (i: number) => rashi(chartData.houses.find((h) => h.signIndex === i)?.sign ?? '').replace(/\s*(ରାଶି|राशि)$/, '');
  const rnd = seededRandom(27);
  const stars = Array.from({ length: 120 }, (_, i) => ({ x: rnd() * W, y: i < 55 ? rnd() * (CY - 20) : CY + 14 + rnd() * (H - CY - 14), r: 0.4 + rnd() * 1.1, a: 0.3 + rnd() * 0.65, up: i < 55 }));
  const say = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);
  const arch = archPath();
  const box: React.CSSProperties = { position: 'absolute', left: 0, top: 0, display: 'block' };
  const pill = light ? '#fffdf6' : '#0d1030';
  return (
    <div data-testid="kundali-cover-mandala" data-sky={mood.night ? 'night' : mood.glow > 0.3 ? 'glow' : 'day'} style={{ position: 'relative', width, height, flexShrink: 0, overflow: 'hidden' }}>
      {/* 1. The sky above the horizon, and the part of the sky that lies below it */}
      <svg width={width} height={height} viewBox={`0 0 ${W} ${H}`} style={box}>
        <defs>
          <linearGradient id={`${id}-up`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2={CY}>
            <stop offset="0" stopColor={sky[0]} />
            <stop offset=".62" stopColor={sky[1]} />
            <stop offset="1" stopColor={sky[2]} />
          </linearGradient>
          <linearGradient id={`${id}-down`} gradientUnits="userSpaceOnUse" x1="0" y1={CY} x2="0" y2={H}>
            <stop offset="0" stopColor={light ? '#f1dfb8' : '#2b2350'} />
            <stop offset="1" stopColor={light ? '#fbf1da' : '#0c0a22'} />
          </linearGradient>
          <radialGradient id={`${id}-warm`} gradientUnits="userSpaceOnUse" cx={CX} cy={CY} r="250">
            <stop offset="0" stopColor={night ? '#8fa2ff' : '#ffe9a8'} stopOpacity={night ? 0.24 : 0.6} />
            <stop offset="1" stopColor={night ? '#8fa2ff' : '#ffe9a8'} stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect x="0" y="0" width={W} height={CY + 1} fill={`url(#${id}-up)`} />
        <rect x="0" y="0" width={W} height={CY} fill={`url(#${id}-warm)`} />
        <rect x="0" y={CY} width={W} height={H - CY} fill={`url(#${id}-down)`} />
        {!light &&
          stars.map((s, i) => {
            const a = s.up ? s.a * (night ? 1 : mood.day < 0.25 ? 0.3 : 0) : s.a;
            return a > 0.05 ? <circle key={i} cx={f(s.x)} cy={f(s.y)} r={s.r.toFixed(2)} fill="#fff" opacity={a.toFixed(2)} /> : null;
          })}
        {!night &&
          [[78, CY - 52, 1], [522, CY - 74, 0.9], [420, CY - 190, 0.7], [176, CY - 176, 0.6]].map(([x, y, s]) => (
            <g key={x} fill={light ? '#ffffff' : mood.tone('#787dbe', '#ffd2b8', '#ffffff')} opacity={0.5} transform={`translate(${x} ${y}) scale(${s})`}>
              <ellipse rx="46" ry="8" />
              <ellipse cx="-12" cy="-7" rx="20" ry="10" />
              <ellipse cx="14" cy="-9" rx="24" ry="13" />
            </g>
          ))}
      </svg>
      {/* 2. The shrine of the birth state on the horizon */}
      {shrine && <div style={{ position: 'absolute', left: (CX - sw / 2) * k, top: (CY + 3 - sh) * k, width: sw * k, height: sh * k, backgroundImage: `url("${shrine.href}")`, backgroundSize: 'contain', backgroundPosition: '50% 100%', backgroundRepeat: 'no-repeat', opacity: night ? 0.85 : 1 }} />}
      {/* 3. Ground, horizon, ring of the twelve signs, and the palace arch round it all */}
      <svg width={width} height={height} viewBox={`0 0 ${W} ${H}`} style={box}>
        <path d={`M0 ${CY}q80 -8 160 -2t150 0 150 -1t140 2V${CY + 9}H0z`} fill={light ? '#b98b46' : mood.tone('#17223f', '#4a3047', '#3c6a3a')} />
        <path d={`M0 ${CY + 2}H${W}`} stroke={light ? '#a16207' : '#ffe2a0'} strokeWidth={1.6} />
        {Array.from({ length: 36 }, (_, i) => {
          const a = at(i * 10, RING_OUT + 1);
          const b = at(i * 10 + 10, RING_OUT + 1);
          const tip = at(i * 10 + 5, RING_OUT + 13);
          return <path key={i} d={`M${f(a.x)} ${f(a.y)}Q${f(at(i * 10 + 1, RING_OUT + 9).x)} ${f(at(i * 10 + 1, RING_OUT + 9).y)} ${f(tip.x)} ${f(tip.y)}Q${f(at(i * 10 + 9, RING_OUT + 9).x)} ${f(at(i * 10 + 9, RING_OUT + 9).y)} ${f(b.x)} ${f(b.y)}z`} fill={i % 2 ? pal.gold : pal.goldSoft} stroke={light ? '#fffdf8' : pal.deep} strokeWidth={0.7} />;
        })}
        {Array.from({ length: 12 }, (_, i) => {
          const a = at(i * 30, RING_IN);
          const b = at(i * 30 + 30, RING_IN);
          const c = at(i * 30 + 30, RING_OUT);
          const d = at(i * 30, RING_OUT);
          const lit = i === lagna;
          return (
            <path
              key={i}
              d={`M${f(a.x)} ${f(a.y)}A${RING_IN} ${RING_IN} 0 0 0 ${f(b.x)} ${f(b.y)}L${f(c.x)} ${f(c.y)}A${RING_OUT} ${RING_OUT} 0 0 1 ${f(d.x)} ${f(d.y)}z`}
              fill={lit ? pal.gold : i % 2 ? pal.panel : light ? '#f7e8c6' : pal.deep}
              stroke={pal.gold}
              strokeWidth={1.2}
            />
          );
        })}
        {Array.from({ length: 27 }, (_, i) => {
          const a = at((i * 360) / 27, RING_IN);
          const b = at((i * 360) / 27, RING_IN - 5);
          return <path key={i} d={`M${f(a.x)} ${f(a.y)}L${f(b.x)} ${f(b.y)}`} stroke={pal.goldSoft} strokeWidth={0.9} />;
        })}
        {/* From the exact degree on the ring to the graha */}
        {GRAHA_ORDER.map((p, i) => {
          const t = at(chartData.planets[p].longitude, RING_IN - 3);
          return (
            <g key={p}>
              <path d={`M${f(t.x)} ${f(t.y)}L${f(spots[i].x)} ${f(spots[i].y)}`} stroke={pal.goldSoft} strokeWidth={0.8} strokeOpacity={0.7} strokeDasharray="2 3" />
              <circle cx={f(t.x)} cy={f(t.y)} r={2.6} fill={pal.goldSoft} stroke={pal.deep2} strokeWidth={0.7} />
            </g>
          );
        })}
        <path d={`M0 0H${W}V${H}H0zM26 ${H}${arch.slice(arch.indexOf('V'))}z`} fill={pal.deep2} fillRule="evenodd" />
        <path d={arch} fill="none" stroke={pal.gold} strokeWidth={6} strokeLinejoin="round" />
        <path d={arch} fill="none" stroke={light ? '#fff8e6' : pal.deep} strokeWidth={1.4} strokeLinejoin="round" />
        <path d={archPath(9)} fill="none" stroke={pal.goldSoft} strokeWidth={1.1} strokeLinejoin="round" />
        <Vine pal={pal} />
        <Vine pal={pal} flip />
        <Lotus x={44} y={44} r={22} pal={pal} />
        <Lotus x={W - 44} y={44} r={22} pal={pal} />
        <rect x={1} y={1} width={W - 2} height={H - 2} fill="none" stroke={pal.gold} strokeWidth={2} />
      </svg>
      {/* 4. The grahas and all the letters */}
      {GRAHA_ORDER.map((p, i) => {
        const s = (ball * 2.67 * (LARGER[p] ?? 1)) * k;
        // The balls of Shani and Ketu do not stand in the middle of their pictures
        const dx = p === 'Ketu' ? 0.15 * s : 0;
        const dy = p === 'Ketu' ? -0.15 * s : 0;
        return <GrahaPic key={p} planet={p} size={s} style={{ position: 'absolute', left: spots[i].x * k - s / 2 + dx, top: spots[i].y * k - s / 2 + dy }} />;
      })}
      <svg width={width} height={height} viewBox={`0 0 ${W} ${H}`} style={box}>
        <path d={moonShadow(spots[1].x, spots[1].y, ball + 0.3, moonElongation(chartData))} fill="#0b1030" opacity={0.74} />
      </svg>
      {Array.from({ length: 12 }, (_, i) => {
        const p = at(i * 30 + 15, (RING_IN + RING_OUT) / 2);
        return (
          <Lbl key={i} x={p.x * k} y={p.y * k} w={70} style={{ fontSize: font, fontWeight: 800, color: i === lagna ? (light ? '#ffffff' : pal.deep) : pal.ink }}>
            {signAt(i)}
          </Lbl>
        );
      })}
      {GRAHA_ORDER.map((p, i) => {
        const w = nameWidth(names[i], font) + 5;
        return (
          <Lbl key={p} x={spots[i].labelX * k} y={spots[i].labelY * k} w={w} style={{ height: 15, lineHeight: '14px', top: spots[i].labelY * k - 7.5, fontSize: font, fontWeight: 800, color: light ? pal.ink : '#fff3cf', background: pill, borderRadius: 7 }}>
            {names[i]}
          </Lbl>
        );
      })}
      <Lbl x={70 * k} y={(CY - 9) * k} w={70} style={{ fontSize: font, fontWeight: 800, color: light || !night ? '#3b1206' : pal.goldSoft }}>{say('ପୂର୍ବ', 'पूर्व', 'East')}</Lbl>
      <Lbl x={70 * k} y={(CY + 19) * k} w={70} style={{ fontSize: font, fontWeight: 800, color: light ? pal.ink : pal.goldSoft }}>{say('ଲଗ୍ନ', 'लग्न', 'Lagna')}</Lbl>
      <Lbl x={(W - 70) * k} y={(CY - 9) * k} w={70} style={{ fontSize: font, fontWeight: 800, color: light || !night ? '#3b1206' : pal.goldSoft }}>{say('ପଶ୍ଚିମ', 'पश्चिम', 'West')}</Lbl>
    </div>
  );
};

/** State of a birth place written as "City, State" (the states that have a drawn or cut-out shrine). */
export function stateOfPlace(place: string | undefined, states: readonly string[]): string | undefined {
  const words = (place ?? '').toLowerCase();
  return states.filter((s) => words.includes(s.toLowerCase())).sort((a, b) => b.length - a.length)[0];
}
