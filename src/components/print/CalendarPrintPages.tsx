// The printed pages themselves: A4 portrait at 96 dpi (794 × 1123). Sizes are px on purpose — paper
// does not follow the app's text size — and only styles that html2canvas can draw are used.
import React from 'react';
import { OfflineQrBadge } from '../common/DivyaJyotiCoBrandStamp';
import { resolveSmartQrTarget } from '../../core/qr/offlineQrGenerator';
import type { PrintShop } from '../../core/print/printShops';
import { MoonPhase } from './CalendarPrintArt';
import { PAPER_FONT, fiveColumns, printWeeks, type PrintShow, type PrintDay, type PrintInk, type PrintLang, type PrintMonth, type PrintSlipRow } from './calendarPrint';

export const PAGE_W = 794;
export const PAGE_H = 1123;
export const EDGE = 18;
export { PAPER_FONT };

/** Whose name is on the page: the app's own line, a shop's band, or an empty band for a stamp. */
export type PrintOwner = { kind: 'home'; family: string } | { kind: 'shop'; shop: PrintShop } | { kind: 'blank' };
/** Picture shape of each design (width × height in page px). */
export const PICTURE_BOX = { picture: { w: PAGE_W - EDGE * 2, h: 318 }, big: { w: PAGE_W - EDGE * 2, h: 118 }, regional: { w: 428, h: 248 }, agent: { w: 746, h: 128 }, cover: { w: 620, h: 520 }, coverShop: { w: 620, h: 502 }, coverHome: { w: 620, h: 640 } } as const;

export const tri = (lang: PrintLang, or: string, hi: string, en: string) => (lang === 'or' ? or : lang === 'hi' ? hi : en);
export const page: React.CSSProperties = { width: PAGE_W, height: PAGE_H, boxSizing: 'border-box', background: '#ffffff', fontFamily: PAPER_FONT, lineHeight: 1.25, overflow: 'hidden', position: 'relative' };

/** Letters a reader sees (vowel signs do not count), used to size a name so that it fills its place. */
const letters = (s: string) => Math.max(1, Array.from(s.replace(/\p{M}/gu, '')).length);
const fit = (s: string, width: number, max: number, min: number) => Math.round(Math.max(min, Math.min(max, (width / letters(s)) * 1.62)));

// Width of a text on paper. In a browser the real font is measured on a canvas; elsewhere (tests)
// a wide guess per letter is used. A small margin covers a fallback font that is a little wider.
let measureCtx: CanvasRenderingContext2D | null | undefined;
export function paperTextWidth(text: string, size: number, weight = 500): number {
  if (measureCtx === undefined) {
    try {
      measureCtx = typeof document !== 'undefined' ? document.createElement('canvas').getContext('2d') : null;
    } catch {
      measureCtx = null;
    }
  }
  if (measureCtx) {
    measureCtx.font = `${weight} ${size}px ${PAPER_FONT}`;
    const w = measureCtx.measureText(text).width;
    if (w > 0) return w * 1.06;
  }
  return letters(text) * size * 0.62;
}

/** Largest size from max down to min (half steps) at which one line of text fits the width; min if none. */
export function fitLine(text: string, width: number, max: number, min: number, weight = 500): number {
  for (let size = max; size > min; size -= 0.5) if (paperTextWidth(text, size, weight) <= width) return size;
  return min;
}

/** Lines that words take when wrapped into the width (a word wider than the line takes its own line). */
export function wrapLines(text: string, width: number, size: number, weight = 500): number {
  const space = paperTextWidth(' ', size, weight);
  let lines = 1;
  let used = 0;
  for (const word of text.split(/[ \n\t]+/).filter(Boolean)) {
    const w = paperTextWidth(word, size, weight);
    if (used > 0 && used + space + w > width) {
      lines += Math.ceil(w / width) || 1;
      used = w % width || w;
    } else {
      used += (used > 0 ? space : 0) + w;
      if (used > width) {
        lines += Math.ceil(used / width) - 1;
        used = used % width;
      }
    }
  }
  return lines;
}

/**
 * Festival names of a day cell: the biggest size (max down to min) at which every name fits in the
 * given lines; if even the smallest size cannot hold them all, whole names are kept and the rest is
 * counted as "+N" (the list under the grid names them all). A name is never cut in the middle.
 */
export function fitNames(names: string[], width: number, height: number, max: number, min: number): { text: string; size: number; lines: number } {
  const linesAt = (size: number) => Math.max(1, Math.floor(height / Math.round(size * 1.28)));
  // A little room is kept: the browser breaks lines a touch earlier than the estimate
  width *= 0.92;
  if (!names.length) return { text: '', size: max, lines: linesAt(max) };
  const all = names.join(', ');
  for (let size = max; size >= min; size -= 0.5) {
    if (wrapLines(all, width, size, 700) <= linesAt(size)) return { text: all, size, lines: linesAt(size) };
  }
  for (let keep = names.length - 1; keep >= 1; keep--) {
    const text = `${names.slice(0, keep).join(', ')} +${names.length - keep}`;
    if (wrapLines(text, width, min, 700) <= linesAt(min)) return { text, size: min, lines: linesAt(min) };
  }
  // One very long name (several festivals named together): as many whole words as fit, then "…"
  const words = names[0].split(/\s+/);
  const more = names.length > 1 ? ` +${names.length - 1}` : '';
  for (let keep = words.length - 1; keep >= 1; keep--) {
    const text = `${words.slice(0, keep).join(' ').replace(/[,&·]+$/, '')}…${more}`;
    if (wrapLines(text, width, min, 700) <= linesAt(min)) return { text, size: min, lines: linesAt(min) };
  }
  return { text: names[0], size: min, lines: linesAt(min) };
}

export interface FestRow {
  nums: string;
  text: string;
  holiday: boolean;
  /** Width kept for the dates. */
  numW: number;
  numSize: number;
  size: number;
  lh: number;
  h: number;
}
/**
 * Festivals of the month in one or two columns. A long name takes two lines instead of being cut;
 * what does not fit at all is counted in `more` (it stands in its day box), public holidays last.
 */
export function layFestivals(groups: PrintMonth['festGroups'], width: number, height: number, gap = 8, oneColumn = false): { cols: FestRow[][]; colW: number; more: number } {
  // A month with few festivals gets larger lines, a full one lower lines before anything is left out
  const row = (g: PrintMonth['festGroups'][number], colW: number, fitTo: 'large' | 'usual' | 'tight'): FestRow => {
    const tight = fitTo === 'tight';
    const large = fitTo === 'large';
    const numSize = large ? 13 : 10.5;
    const numW = Math.min(colW * 0.42, Math.max(tight ? 16 : large ? 26 : 20, paperTextWidth(g.nums, numSize, 800) + 5));
    const w = colW - numW - 2;
    const weight = g.holiday ? 700 : 500;
    const one = fitLine(g.text, w, tight ? 9.5 : large ? 13 : 10.5, tight ? 8 : large ? 11 : 9, weight);
    const lineH = tight ? 13 : large ? 19 : 15;
    if (paperTextWidth(g.text, one, weight) <= w) return { ...g, numW, numSize, size: one, lh: lineH, h: lineH };
    if (large) return { ...g, numW, numSize, size: 11, lh: 14, h: 3 + 14 * Math.max(2, wrapLines(g.text, w * 0.96, 11, weight)) };
    if (tight) return { ...g, numW, numSize, size: 8.5, lh: 11, h: 1 + 11 * Math.max(2, Math.min(4, wrapLines(g.text, w * 0.96, 8.5, weight))) };
    const size = [10, 9.5, 9].find((s) => wrapLines(g.text, w * 0.96, s, weight) <= 2) ?? 9;
    return { ...g, numW, numSize, size, lh: 12, h: 2 + 12 * Math.max(2, Math.min(4, wrapLines(g.text, w * 0.96, size, weight))) };
  };
  const fill = (list: PrintMonth['festGroups'], n: number, colW: number, spare: number, fitTo: 'large' | 'usual' | 'tight' = 'usual'): FestRow[][] | null => {
    const cols: FestRow[][] = Array.from({ length: n }, () => []);
    let c = 0;
    let used = 0;
    for (const g of list) {
      const r = row(g, colW, fitTo);
      while (used + r.h > height - (c === n - 1 ? spare : 0)) {
        if (++c >= n) return null;
        used = 0;
      }
      cols[c].push(r);
      used += r.h;
    }
    return cols;
  };
  const one = fill(groups, 1, width, 0, 'large') ?? fill(groups, 1, width, 0);
  if (one) return { cols: one, colW: width, more: 0 };
  const n = oneColumn ? 1 : 2;
  const colW = oneColumn ? width : (width - gap) / 2;
  let list = groups;
  for (let more = 0; ; more++) {
    const cols = (more || oneColumn ? null : fill(list, n, colW, 0, 'large') ?? fill(list, n, colW, 0)) ?? fill(list, n, colW, more ? 15 : 0, 'tight');
    if (cols || !list.length) return { cols: cols ?? [], colW, more };
    let drop = list.length - 1;
    for (let i = list.length - 1; i >= 0; i--) if (!list[i].holiday) { drop = i; break; }
    list = list.filter((_, i) => i !== drop);
  }
}
export const FestColumns: React.FC<{ groups: PrintMonth['festGroups']; ink: PrintInk; lang: PrintLang; num: (n: number) => string; width: number; height: number; oneColumn?: boolean }> = ({ groups, ink, lang, num, width, height, oneColumn = false }) => {
  const { cols, colW, more } = layFestivals(groups, width, height, 8, oneColumn);
  return (
    <div style={{ display: 'flex', gap: 8 }}>
      {cols.map((c, i) => (
        <div key={i} style={{ width: colW }}>
          {c.map((f) => (
            <div key={f.text} style={{ display: 'flex', height: f.h, lineHeight: `${f.lh}px`, overflow: 'hidden' }}>
              <span style={{ width: f.numW, flexShrink: 0, fontWeight: 800, color: ink.main, whiteSpace: 'nowrap', fontSize: fitLine(f.nums, f.numW - 3, f.numSize, 8, 800) }}>{f.nums}</span>
              <span style={{ flex: 1, minWidth: 0, color: f.holiday ? ink.red : ink.text, fontWeight: f.holiday ? 700 : 500, fontSize: f.size, whiteSpace: f.h > f.lh ? 'normal' : 'nowrap' }}>{f.text}</span>
            </div>
          ))}
          {more > 0 && i === cols.length - 1 && (
            <div style={{ height: 15, lineHeight: '15px', fontSize: 10, fontWeight: 700, color: ink.main, whiteSpace: 'nowrap' }}>{tri(lang, `ଆଉ ${num(more)}ଟି ଦିନ ଘରେ ଅଛି`, `और ${num(more)} दिन के खाने में`, `${num(more)} more in the day boxes`)}</div>
          )}
        </div>
      ))}
    </div>
  );
};

export const Moon: React.FC<{ kind: 'full' | 'new'; size: number }> = ({ kind, size }) => (
  <span style={{ display: 'inline-block', width: size, height: size, borderRadius: size, background: kind === 'full' ? '#fff7d6' : '#1f2937', border: `1.5px solid ${kind === 'full' ? '#c98d14' : '#1f2937'}`, boxSizing: 'border-box' }} />
);

// ── The name band ───────────────────────────────────────────────────────────
/** `noName`: the shop's name is already printed big right above (the shop cover), so the band skips it. */
export const NameBand: React.FC<{ owner: PrintOwner; ink: PrintInk; lang: PrintLang; height: number; width?: number; noName?: boolean }> = ({ owner, ink, lang, height, width = PAGE_W - EDGE * 2, noName = false }) => {
  if (owner.kind === 'home') {
    if (!owner.family.trim()) return null;
    return (
      <div data-print-band="home" data-no-translit="true" style={{ height: 34, lineHeight: '34px', textAlign: 'center', borderRadius: 8, background: ink.tint, border: `1px solid ${ink.gold}`, color: ink.main, fontWeight: 700, fontSize: fit(owner.family, 700, 19, 12), overflow: 'hidden', whiteSpace: 'nowrap' }}>
        {owner.family}
      </div>
    );
  }
  if (owner.kind === 'blank') {
    return <div data-print-band="blank" style={{ height, boxSizing: 'border-box', borderRadius: 10, border: `2px solid ${ink.main}`, background: '#ffffff' }} />;
  }
  const { shop } = owner;
  const name = shop.name.trim() || tri(lang, 'ଆପଣଙ୍କ ଦୋକାନର ନାମ', 'आपकी दुकान का नाम', 'Your shop name');
  const qr = shop.link.trim() || shop.phone.trim() ? resolveSmartQrTarget(shop.link.trim() || undefined, shop.phone) : '';
  const pic = height - 22;
  const room = width - 32 - (shop.logo ? pic + 12 : 0) - (shop.photo ? pic + 12 : 0) - (qr ? pic + 12 : 0);
  // The name gives way when all the other lines are filled in, so that nothing is cut off
  const nameMax = [shop.line, shop.address + shop.phone, shop.offer].filter((s) => s.trim()).length > 2 ? 32 : 42;
  const box: React.CSSProperties = { width: pic, height: pic, borderRadius: 8, background: '#ffffff', flexShrink: 0, overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' };
  return (
    <div data-print-band="shop" data-no-translit="true" style={{ height, boxSizing: 'border-box', borderRadius: 10, background: ink.main, color: '#ffffff', display: 'flex', alignItems: 'center', gap: 12, padding: '0 16px', overflow: 'hidden' }}>
      {shop.logo && <div style={box}><img src={shop.logo} alt="" style={{ maxWidth: pic, maxHeight: pic, display: 'block' }} /></div>}
      <div style={{ flex: 1, minWidth: 0, textAlign: 'center' }}>
        {!noName && <div style={{ fontSize: fit(name, room, nameMax, 20), fontWeight: 800, lineHeight: 1.2, color: '#ffe9b0', whiteSpace: letters(name) > 42 ? 'normal' : 'nowrap' }}>{name}</div>}
        {shop.line.trim() && <div style={{ fontSize: noName ? 19 : 15, fontWeight: 600, lineHeight: 1.3 }}>{shop.line}</div>}
        {(shop.address.trim() || shop.phone.trim()) && (
          <div style={{ fontSize: 14, lineHeight: 1.35 }}>
            {shop.address}
            {shop.address.trim() && shop.phone.trim() ? ' · ' : ''}
            {shop.phone.trim() && <span style={{ fontWeight: 800, fontSize: 17, whiteSpace: 'nowrap' }}>{shop.phone}</span>}
          </div>
        )}
        {shop.offer.trim() && <div style={{ fontSize: 13, lineHeight: 1.3, color: '#ffe9b0' }}>{shop.offer}</div>}
      </div>
      {shop.photo && <div style={box}><img src={shop.photo} alt="" style={{ maxWidth: pic, maxHeight: pic, display: 'block' }} /></div>}
      {qr && <div style={box}><OfflineQrBadge value={qr} size={pic - 8} /></div>}
    </div>
  );
};

export const Source: React.FC<{ lang: PrintLang; place: string }> = ({ lang, place }) => (
  <div style={{ fontSize: 9, lineHeight: '13px', color: '#6b5b4b', textAlign: 'center', whiteSpace: 'nowrap', overflow: 'hidden' }}>
    {tri(
      lang,
      `ଦିବ୍ୟଜ୍ୟୋତି ବୈଦିକ ପଞ୍ଚାଙ୍ଗ · ${place}ର ସୂର୍ଯ୍ୟୋଦୟ ଅନୁସାରେ · ଛୁଟି ତାଲିକା ସରକାରୀ ଘୋଷଣା ସହ ମିଳାନ୍ତୁ`,
      `दिव्यज्योति वैदिक पंचांग · ${place} के सूर्योदय के अनुसार · छुट्टियाँ सरकारी सूची से मिला लें`,
      `DivyaJyoti Vedic Panchang · by the sunrise at ${place} · check holidays with the official list`
    )}
  </div>
);

export const Heading: React.FC<{ m: PrintMonth; ink: PrintInk }> = ({ m, ink }) => (
  <div style={{ height: 66, display: 'flex', alignItems: 'center', gap: 14, borderRadius: 10, background: ink.main, color: '#ffffff', padding: '0 18px', boxSizing: 'border-box', overflow: 'hidden' }}>
    <div style={{ fontSize: 38, fontWeight: 800, lineHeight: 1.2, whiteSpace: 'nowrap' }}>{m.monthName}</div>
    {m.local && <div style={{ fontSize: 22, fontWeight: 700, lineHeight: 1.3, color: '#ffe9b0', whiteSpace: 'nowrap' }}>{m.local.months[m.month]}</div>}
    <div style={{ flex: 1, textAlign: 'right', fontSize: 13, lineHeight: 1.35 }}>
      <div style={{ fontWeight: 700 }}>{m.regionalSpan}</div>
      <div style={{ color: '#ffe9b0' }}>{m.era}</div>
    </div>
    <div style={{ fontSize: 34, fontWeight: 800, lineHeight: 1.2, whiteSpace: 'nowrap' }}>{m.yearNum}</div>
  </div>
);

type ShareBox = { x: number; y: number; w: number; h: number };
const ARCH_SAFE: ShareBox = { x: 0.2, y: 0.16, w: 0.6, h: 0.72 };
/** The part of each picture box that nothing covers: arches cut the corners, the plate hides the middle. */
export function pictureSafe(box: keyof typeof PICTURE_BOX, owner: PrintOwner): ShareBox {
  if (box === 'picture') return { x: 0.03, y: 0.05, w: 0.94, h: 0.9 };
  if (box === 'big') return { x: 0.03, y: 0.03, w: 0.94, h: 0.94 };
  if (box !== 'agent') return ARCH_SAFE;
  const { w, h } = PICTURE_BOX.agent;
  const side = (h - 4) / w;
  const logo = owner.kind === 'shop' && owner.shop.logo;
  const photo = owner.kind === 'shop' && owner.shop.photo;
  // Both sides carry the shop's own pictures: the photo is only the ground behind them
  if (logo && photo) return { x: 0, y: 0, w: 1, h: 1 };
  return { x: logo ? 1 - side - 0.004 : 0.004, y: 0.03, w: side, h: 0.92 };
}

export const Picture: React.FC<{ src: string; h: number; gold: string; w?: number }> = ({ src, h, gold, w = PAGE_W - EDGE * 2 }) => (
  <div style={{ width: w, height: h, borderRadius: 10, overflow: 'hidden', border: `2px solid ${gold}`, boxSizing: 'border-box' }}>
    {src && <img src={src} alt="" style={{ width: w - 4, height: h - 4, display: 'block' }} />}
  </div>
);

/** Text of at most `lines` lines; the rest is cut, never spilled over the next cell. */
export const Lines: React.FC<{ lines: number; size: number; children: React.ReactNode; style?: React.CSSProperties }> = ({ lines, size, children, style }) => {
  const lh = Math.round(size * 1.28);
  // Two pixels more below, so the tails of the last line's letters are not cut
  return <div style={{ fontSize: size, lineHeight: `${lh}px`, boxSizing: 'border-box', maxHeight: lh * lines + 2, paddingBottom: 2, marginBottom: -2, overflow: 'hidden', ...style }}>{children}</div>;
};

/** Festival names of a day, sized to fit their lines whole. */
export const Names: React.FC<{ names: string[]; lines: number; size: number; width: number; color: string }> = ({ names, lines, size, width, color }) => {
  const shown = fitNames(names, width, lines * Math.round(size * 1.28), size, 8.5);
  return <Lines lines={shown.lines} size={shown.size} style={{ fontWeight: 700, color }}>{shown.text}</Lines>;
};

export const Lists: React.FC<{ m: PrintMonth; ink: PrintInk; lang: PrintLang; height: number; facts?: [string, string][]; width?: number }> = ({ m, ink, lang, height, facts: own, width = PAGE_W - EDGE * 2 }) => {
  const facts: [string, string][] = own ?? [
    [tri(lang, 'ଏକାଦଶୀ', 'एकादशी', 'Ekadashi'), m.ekadashi],
    [tri(lang, 'ପୂର୍ଣ୍ଣିମା', 'पूर्णिमा', 'Purnima'), m.purnima],
    [tri(lang, 'ଅମାବାସ୍ୟା', 'अमावस्या', 'Amavasya'), m.amavasya],
    [tri(lang, 'ବିବାହ ମୁହୂର୍ତ୍ତ', 'विवाह मुहूर्त', 'Wedding days'), m.wedding || '—'],
    [tri(lang, 'ଗୃହ ପ୍ରବେଶ', 'गृह प्रवेश', 'Housewarming'), m.housewarming || '—'],
  ];
  const listW = width - 250 - 8 - 20 - 2;
  // Values of the facts box: the biggest size at which all of them fit the box
  const factW = 250 - 20 - 2 - 102;
  const factSize = [13, 12.5, 12, 11.5, 11, 10.5, 10, 9.5, 9, 8.5].find((size) => facts.reduce((n, [, v]) => n + wrapLines(v, factW, size), 0) * Math.round(size * 1.42) <= height - 14) ?? 8.5;
  const factLh = Math.round(factSize * 1.42);
  return (
    <div style={{ height, display: 'flex', gap: 8, fontSize: 11, lineHeight: '16px', color: ink.text }}>
      <div style={{ flex: 1, minWidth: 0, borderRadius: 8, background: ink.tint, border: `1px solid ${ink.gold}`, padding: '6px 10px', boxSizing: 'border-box', overflow: 'hidden' }}>
        <FestColumns groups={m.festGroups} ink={ink} lang={lang} num={(n) => m.numOf(n)} width={listW} height={height - 14} />
      </div>
      <div style={{ width: 250, flexShrink: 0, borderRadius: 8, border: `1px solid ${ink.gold}`, padding: '6px 10px', boxSizing: 'border-box', overflow: 'hidden' }}>
        {facts.map(([k, v]) => (
          <div key={k} style={{ display: 'flex', gap: 6, fontSize: factSize, lineHeight: `${factLh}px` }}>
            <span style={{ width: 96, flexShrink: 0, fontWeight: 700, color: ink.main, whiteSpace: 'nowrap', overflow: 'hidden' }}>{k}</span>
            <span style={{ flex: 1, minWidth: 0 }}>{v}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export interface MonthPageProps {
  /** What the day boxes show (State style page); the style's own choice when left out. */
  show?: PrintShow;
  m: PrintMonth;
  ink: PrintInk;
  lang: PrintLang;
  owner: PrintOwner;
  place: string;
  picture: string;
}

export const GAP = 7;
export const bandSpace = (owner: PrintOwner, big: number) => (owner.kind === 'home' ? (owner.family.trim() ? 34 + GAP : 0) : big + GAP);

/** Design 1 — picture on top, seven columns below. */
export const PicturePage: React.FC<MonthPageProps> = ({ m, ink, lang, owner, place, picture }) => {
  const weeks = printWeeks(m.days);
  const band = 104;
  const lists = 110;
  const picH = PICTURE_BOX.picture.h;
  // Whatever the picture, heading, lists and name band leave is shared by the weeks.
  const rowH = Math.floor((PAGE_H - EDGE * 2 - picH - 66 - 28 - 2 - lists - 13 - GAP * 4 - bandSpace(owner, band)) / weeks.length);
  const colW = (PAGE_W - EDGE * 2) / 7;
  return (
    <div data-no-translit="true" data-print-page="picture" style={{ ...page, padding: EDGE, display: 'flex', flexDirection: 'column', gap: GAP, color: ink.text }}>
      <Picture src={picture} h={picH} gold={ink.gold} />
      <Heading m={m} ink={ink} />
      <div style={{ border: `1px solid ${ink.main}`, borderRadius: 8, overflow: 'hidden' }}>
        <div style={{ display: 'flex', background: ink.tint, height: 28 }}>
          {m.weekdays.map((w, i) => (
            <div key={w} style={{ width: colW, textAlign: 'center', lineHeight: '28px', fontWeight: 800, fontSize: 13, color: i === 0 ? ink.red : ink.main, whiteSpace: 'nowrap', overflow: 'hidden' }}>
              {w}
              {m.local && <span style={{ fontSize: 11, fontWeight: 600, color: ink.text }}> {m.local.weekdays[i]}</span>}
            </div>
          ))}
        </div>
        {weeks.map((week, r) => (
          <div key={r} style={{ display: 'flex', height: rowH }}>
            {week.map((d, c) => (
              <div key={c} style={{ width: colW, height: rowH, boxSizing: 'border-box', borderTop: `1px solid ${ink.gold}`, borderLeft: c ? `1px solid ${ink.gold}` : 'none', padding: '2px 5px', background: d?.holiday ? ink.tint : '#ffffff', overflow: 'hidden' }}>
                {d && <PictureCell d={d} ink={ink} room={rowH - 4} width={colW - 12} />}
              </div>
            ))}
          </div>
        ))}
      </div>
      <Lists m={m} ink={ink} lang={lang} height={lists} />
      <NameBand owner={owner} ink={ink} lang={lang} height={band} />
      <Source lang={lang} place={place} />
    </div>
  );
};

const PictureCell: React.FC<{ d: PrintDay; ink: PrintInk; room: number; width: number }> = ({ d, ink, room, width }) => {
  const num = 36;
  // A month of six weeks has lower cells: smaller text there
  const roomy = room >= 74;
  const wide = room >= 92;
  const tithiH = wide ? 19 : roomy ? 16 : 13;
  const nameSize = wide ? 13 : roomy ? 11 : 10;
  return (
    <>
      <div style={{ display: 'flex', height: 38, gap: 5 }}>
        <div style={{ fontSize: num, lineHeight: '38px', fontWeight: 800, color: d.holiday ? ink.red : ink.text }}>{d.num}</div>
        <div style={{ flex: 1, minWidth: 0, textAlign: 'right', paddingTop: 2 }}>
          <div style={{ fontSize: 11, lineHeight: '13px', fontWeight: 700, color: ink.main, whiteSpace: 'nowrap' }}>{d.regional}</div>
          {d.moon && <Moon kind={d.moon} size={13} />}
        </div>
      </div>
      <div style={{ fontSize: fitLine(d.tithi, width + 2, wide ? 15 : roomy ? 13 : 11, 10), lineHeight: `${tithiH}px`, height: tithiH, color: '#4b3b2d', whiteSpace: 'nowrap' }}>{d.tithi}</div>
      <Names names={d.names} lines={Math.max(1, Math.floor((room - 38 - tithiH) / Math.round(nameSize * 1.28)))} size={nameSize} width={width} color={ink.red} />
    </>
  );
};

/** Design 2 — weekdays down the side, weeks side by side in five columns, very large dates for a far wall or weak eyes. */
export const BigPage: React.FC<MonthPageProps> = ({ m, ink, lang, owner, place, picture }) => {
  const weeks = fiveColumns(m.days);
  const band = 104;
  const lists = 110;
  const picH = PICTURE_BOX.big.h;
  const rowH = Math.floor((PAGE_H - EDGE * 2 - picH - 66 - lists - 13 - GAP * 4 - 6 - bandSpace(owner, band)) / 7);
  const dayW = 86;
  const colW = Math.floor((PAGE_W - EDGE * 2 - dayW - 4) / weeks.length);
  const wide = rowH >= 98;
  const tithiH = wide ? 20 : 17;
  const nameSize = wide ? 13 : 11.5;
  const numH = wide ? 60 : 54;
  return (
    <div data-no-translit="true" data-print-page="big" style={{ ...page, padding: EDGE, display: 'flex', flexDirection: 'column', gap: GAP, color: ink.text }}>
      <Picture src={picture} h={picH} gold={ink.gold} />
      <Heading m={m} ink={ink} />
      <div style={{ border: `2px solid ${ink.main}`, borderRadius: 8, overflow: 'hidden' }}>
        {m.weekdays.map((w, r) => (
          <div key={w} style={{ display: 'flex', height: rowH, borderTop: r ? `1px solid ${ink.gold}` : 'none', boxSizing: 'border-box', background: r === 0 ? ink.tint : '#ffffff' }}>
            <div style={{ width: dayW, flexShrink: 0, background: r === 0 ? ink.red : ink.main, color: '#ffffff', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', overflow: 'hidden' }}>
              <div style={{ fontSize: 21, fontWeight: 800, lineHeight: 1.3 }}>{w}</div>
              {m.local && <div style={{ fontSize: 13, fontWeight: 600, lineHeight: 1.3, color: '#ffe9b0' }}>{m.local.weekdays[r]}</div>}
            </div>
            {weeks.map((week, c) => {
              const d = week[r];
              return (
                <div key={c} style={{ width: colW, height: rowH, boxSizing: 'border-box', borderLeft: `1px solid ${ink.gold}`, padding: '1px 6px', overflow: 'hidden' }}>
                  {d && (
                    <>
                      <div style={{ display: 'flex', height: numH }}>
                        <div style={{ fontSize: numH + 2, lineHeight: `${numH + 3}px`, height: numH, fontWeight: 800, whiteSpace: 'nowrap', color: d.holiday ? ink.red : ink.text }}>{d.num}</div>
                        <div style={{ flex: 1, textAlign: 'right', paddingTop: 4 }}>
                          <div style={{ fontSize: 14, lineHeight: '16px', fontWeight: 700, color: ink.main }}>{d.regional}</div>
                          {d.moon && <Moon kind={d.moon} size={18} />}
                        </div>
                      </div>
                      <div style={{ fontSize: fitLine(d.tithi, colW - 13, wide ? 16 : 13, 10), lineHeight: `${tithiH}px`, height: tithiH, color: '#4b3b2d', whiteSpace: 'nowrap' }}>{d.tithi}</div>
                      <Names names={d.names} lines={Math.max(1, Math.floor((rowH - 3 - numH - tithiH) / Math.round(nameSize * 1.28)))} size={nameSize} width={colW - 14} color={ink.red} />
                    </>
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>
      <Lists m={m} ink={ink} lang={lang} height={lists} />
      <NameBand owner={owner} ink={ink} lang={lang} height={band} />
      <Source lang={lang} place={place} />
    </div>
  );
};

export const SLIPS_PER_PAGE = 4;
export interface SlipData {
  day: PrintDay;
  rows: PrintSlipRow[];
}

/** Design 3 — four daily slips on a page, to be cut along the dashed lines. */
export const SlipsPage: React.FC<{ m: PrintMonth; slips: SlipData[]; ink: PrintInk; lang: PrintLang; owner: PrintOwner; place: string }> = ({ m, slips, ink, lang, owner, place }) => (
  <div data-no-translit="true" data-print-page="daily" style={{ ...page, display: 'flex', flexWrap: 'wrap', alignContent: 'flex-start', color: ink.text }}>
    {slips.map(({ day, rows }, i) => {
      const fitted = slipText(rows, owner);
      return (
      <div key={day.d} style={{ width: 397, height: 561, boxSizing: 'border-box', padding: 14, borderRight: i % 2 === 0 ? '1px dashed #9ca3af' : 'none', borderBottom: i < 2 ? '1px dashed #9ca3af' : 'none' }}>
        <div style={{ height: '100%', boxSizing: 'border-box', border: `2px solid ${ink.main}`, borderRadius: 12, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
          <SlipTop owner={owner} ink={ink} lang={lang} />
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '5px 12px', fontSize: 15, fontWeight: 700, color: ink.main }}>
            <span>{m.monthName} {m.yearNum}</span>
            {m.local && <span>{m.local.months[m.month]}</span>}
          </div>
          <div style={{ position: 'relative', textAlign: 'center', fontSize: 148, lineHeight: '156px', fontWeight: 800, color: day.holiday ? ink.red : ink.text }}>
            {day.num}
            <div style={{ position: 'absolute', right: 16, top: 8, lineHeight: 0 }}><MoonPhase tithi={day.tithiNo} size={38} /></div>
          </div>
          <div style={{ textAlign: 'center', fontSize: 25, lineHeight: '34px', fontWeight: 800, color: day.holiday ? ink.red : ink.main }}>
            {m.weekdays[day.wd]}
            {m.local && <span style={{ fontSize: 19, fontWeight: 700, color: ink.text }}> · {m.local.weekdays[day.wd]}</span>}
          </div>
          <div style={{ textAlign: 'center', fontSize: 14, lineHeight: '19px', color: '#4b3b2d' }}>
            {day.regionalMonth}{day.regional && ` · ${day.regional}`}
          </div>
          <div style={{ height: 34, margin: '2px 12px 4px', textAlign: 'center', overflow: 'hidden', fontSize: 13, lineHeight: '17px', fontWeight: 800, color: ink.red }}>{day.names.join(' · ')}</div>
          <div style={{ flex: 1, background: ink.tint, borderTop: `1px solid ${ink.gold}`, padding: '6px 12px', fontSize: fitted.size, lineHeight: `${fitted.lh}px`, display: 'flex', flexDirection: 'column', justifyContent: 'space-evenly' }}>
            {rows.map((r) => (
              <div key={r.label} style={{ display: 'flex', gap: 8 }}>
                <span style={{ width: fitted.labelW, whiteSpace: 'nowrap', flexShrink: 0, fontWeight: 700, color: r.tone === 'good' ? '#15703f' : r.tone === 'bad' ? ink.red : ink.main }}>{r.label}</span>
                <span style={{ flex: 1, minWidth: 0 }}>{r.value}</span>
              </div>
            ))}
          </div>
          <div style={{ fontSize: 8.5, lineHeight: '13px', textAlign: 'center', color: '#6b5b4b', background: ink.tint }}>
            {tri(lang, 'ଦିବ୍ୟଜ୍ୟୋତି ବୈଦିକ ପଞ୍ଚାଙ୍ଗ', 'दिव्यज्योति वैदिक पंचांग', 'DivyaJyoti Vedic Panchang')} · {place}
          </div>
        </div>
      </div>
      );
    })}
  </div>
);

/** Size of the lines at the foot of a slip: the largest at which all of them fit. */
function slipText(rows: PrintSlipRow[], owner: PrintOwner): { size: number; lh: number; labelW: number } {
  const named = owner.kind === 'shop' || (owner.kind === 'home' && Boolean(owner.family.trim()));
  const topH = owner.kind === 'blank' || (owner.kind === 'shop' && Boolean(owner.shop.line.trim() || owner.shop.phone.trim())) ? 66 : named ? 42 : 8;
  const height = 561 - 28 - 4 - topH - 30 - 156 - 34 - 19 - 40 - 13 - 14;
  const at = (size: number) => ({ size, lh: Math.round(size * 1.34), labelW: Math.max(...rows.map((r) => paperTextWidth(r.label, size, 700))) + 4 });
  for (let size = 17.5; size > 11.5; size -= 0.5) {
    const t = at(size);
    const lines = rows.reduce((n, r) => n + wrapLines(r.value, (397 - 28 - 4 - 24 - 8 - t.labelW) * 0.97, size), 0);
    if (lines * t.lh + rows.length * 2 <= height) return t;
  }
  return at(11.5);
}

const SlipTop: React.FC<{ owner: PrintOwner; ink: PrintInk; lang: PrintLang }> = ({ owner, ink, lang }) => {
  if (owner.kind === 'blank') return <div data-print-band="blank" style={{ height: 66, borderBottom: `1px solid ${ink.gold}` }} />;
  const name = owner.kind === 'shop' ? owner.shop.name.trim() || tri(lang, 'ଆପଣଙ୍କ ଦୋକାନର ନାମ', 'आपकी दुकान का नाम', 'Your shop name') : owner.family.trim();
  if (!name) return <div style={{ height: 8, background: ink.main }} />;
  const sub = owner.kind === 'shop' ? [owner.shop.line, owner.shop.phone].map((s) => s.trim()).filter(Boolean).join(' · ') : '';
  return (
    <div data-print-band={owner.kind} style={{ height: sub ? 66 : 42, boxSizing: 'border-box', padding: '5px 10px', background: ink.main, color: '#ffffff', textAlign: 'center', overflow: 'hidden' }}>
      <div style={{ fontSize: fit(name, 340, 25, 13), lineHeight: '32px', fontWeight: 800, color: '#ffe9b0', whiteSpace: 'nowrap' }}>{name}</div>
      {sub && <div style={{ fontSize: fit(sub, 340, 14, 9), lineHeight: '20px', whiteSpace: 'nowrap' }}>{sub}</div>}
    </div>
  );
};
