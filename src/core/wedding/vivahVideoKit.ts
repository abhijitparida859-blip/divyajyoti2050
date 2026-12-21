// ============================================================================
//  ADVANCE WEDDING VIDEO FORMATS: the shared machinery.
//  The classic video (vivahVideo.ts) keeps one scene order and one motion; only its colours and
//  painted backgrounds change with the look. An advance format brings its own structure: how a
//  scene enters and leaves (page turn, scroll, pan, iris, swipe…), where the words sit, how each
//  line arrives (typed, stamped, popped, written…), how the ceremonies are listed, and what moves
//  around them. The words themselves are always the family's own (names, date, ceremonies, venue,
//  guest); a part they left empty gets no scene.
//  Every picture is drawn by the app (Canvas 2D). Still backgrounds are painted once and reused,
//  nothing is blurred, so a small phone can record 30 frames a second.
//  Text is made smaller and wrapped, never cut.
// ============================================================================
import { CARD_WORDS, dateWords, clockWords, occasionTitle, pick, type DateWords, type VivahInvite } from './vivahInvite';
import { SANS, SERIF, nameFont, ritualIcon, mix, hexRgb, vGrad, roundRect, type Ctx } from './vivahDecor';
import { coverPhoto, groomName, brideName, parentNames, programmeRows, type PhotoImage, type ProgrammeRow } from './vivahArt';
import type { Language } from '../../localization/i18n';

export type Tri = { or: string; hi: string; en: string };
export const TAU = Math.PI * 2;
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const ease = (x: number) => 1 - (1 - clamp01(x)) ** 3;
export const smooth = (x: number) => {
  const c = clamp01(x);
  return c * c * (3 - 2 * c);
};
/** Ease with a small overshoot, for things that pop in. */
export const back = (x: number) => {
  const c = clamp01(x);
  const s = 1.70158;
  return 1 + (s + 1) * (c - 1) ** 3 + s * (c - 1) ** 2;
};
/** A bounce at the end, for things that drop in. */
export const bounce = (x: number) => {
  const c = clamp01(x);
  if (c < 1 / 2.75) return 7.5625 * c * c;
  if (c < 2 / 2.75) return 7.5625 * (c - 1.5 / 2.75) ** 2 + 0.75;
  if (c < 2.5 / 2.75) return 7.5625 * (c - 2.25 / 2.75) ** 2 + 0.9375;
  return 7.5625 * (c - 2.625 / 2.75) ** 2 + 0.984375;
};
/** A repeatable 0..1 number for decoration (no Math.random, so every recording is the same). */
export const hash = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

// ── Colours ──────────────────────────────────────────────────────────────────

export interface Palette {
  /** Background, top → bottom. */
  bg: [string, string];
  /** Main words. */
  ink: string;
  /** Second lines. */
  soft: string;
  /** Small headings, lines and ornaments. */
  accent: string;
  /** A second ornament colour. */
  accent2: string;
  /** The couple's names and big words (gradient stops). */
  foil: readonly string[];
  /** Shadow under foil words ('' for none). */
  shadow: string;
  /** A paper or panel colour some formats put the words on. */
  paper: string;
}

// ── The scenes (beats) of a format ───────────────────────────────────────────

export type BeatId = 'open' | 'names' | 'family' | 'photo' | 'date' | 'programme' | 'ritual' | 'venue' | 'guest' | 'close';
export interface Beat {
  id: BeatId;
  /** Ceremony index for a 'ritual' beat. */
  row: number;
  from: number;
  to: number;
}

const BASE_WEIGHT: Record<BeatId, number> = { open: 1, names: 1.25, family: 1, photo: 1.1, date: 1, programme: 1, ritual: 0.8, venue: 1, guest: 1.2, close: 1.1 };

/** The scenes of an advance video and their times; a scene with nothing to show is left out. */
export function formatBeats(inv: VivahInvite, hasPhoto: boolean, duration: number, weights: Partial<Record<BeatId, number>> = {}): Beat[] {
  const rows = programmeRows(inv).length;
  const long = duration >= 30;
  const w = (id: BeatId) => weights[id] ?? BASE_WEIGHT[id];
  const list: [BeatId, number, number][] = [['open', 0, w('open')]];
  if (long && (inv.groomParents.trim() || inv.brideParents.trim())) list.push(['family', 0, w('family')]);
  list.push(['names', 0, w('names')]);
  if (long && hasPhoto) list.push(['photo', 0, w('photo')]);
  if (inv.date) list.push(['date', 0, w('date')]);
  if (rows) {
    if (duration >= 60) for (let i = 0; i < rows; i++) list.push(['ritual', i, w('ritual')]);
    else list.push(['programme', 0, w('programme') + rows * 0.08]);
  }
  if (inv.venue.trim()) list.push(['venue', 0, w('venue')]);
  list.push(['guest', 0, w('guest')]);
  if (duration >= 60) list.push(['close', 0, w('close')]);
  const sum = list.reduce((a, [, , x]) => a + x, 0);
  let at = 0;
  return list.map(([id, row, x]) => {
    const from = at;
    at += (x / sum) * duration;
    return { id, row, from, to: at };
  });
}

// ── The family's words ───────────────────────────────────────────────────────

export interface Words {
  lang: Language;
  title: string;
  invocation: string;
  groom: string;
  bride: string;
  and: string;
  /** "Aditya & Ananya" (typed names only; '' when none typed). */
  couple: string;
  groomSide: string;
  brideSide: string;
  groomParents: string[];
  brideParents: string[];
  date: DateWords | null;
  lagnaLabel: string;
  lagna: string;
  programmeTitle: string;
  rows: ProgrammeRow[];
  venueTitle: string;
  venue: string;
  address: string;
  dear: string;
  guest: string;
  allInvited: string;
  blessing: string;
}

export function wordsOf(inv: VivahInvite, guest: string): Words {
  const lang = inv.lang;
  const and = pick(CARD_WORDS.and, lang);
  return {
    lang,
    title: occasionTitle(inv),
    invocation: pick(CARD_WORDS.invocation, lang),
    groom: groomName(inv),
    bride: brideName(inv),
    and,
    couple: [inv.groom.trim(), inv.bride.trim()].filter(Boolean).join(` ${and} `),
    groomSide: pick(CARD_WORDS.groomSide, lang),
    brideSide: pick(CARD_WORDS.brideSide, lang),
    groomParents: parentNames(inv.groomParents),
    brideParents: parentNames(inv.brideParents),
    date: dateWords(inv.date, lang),
    lagnaLabel: pick(CARD_WORDS.lagna, lang),
    lagna: clockWords(inv.lagna, lang),
    programmeTitle: pick(CARD_WORDS.programme, lang),
    rows: programmeRows(inv),
    venueTitle: pick(CARD_WORDS.venue, lang),
    venue: inv.venue.trim(),
    address: inv.address.trim(),
    dear: lang === 'or' ? 'ପ୍ରିୟ' : lang === 'hi' ? 'प्रिय' : 'Dear',
    guest: guest.trim(),
    allInvited: pick(CARD_WORDS.allInvited, lang),
    blessing: pick(CARD_WORDS.blessing, lang),
  };
}

/** First letter of a name as a reader sees it (keeps श्री, ক্ষ…). */
export function initial(name: string): string {
  const s = name.trim();
  if (!s) return '';
  const Seg = (Intl as unknown as { Segmenter?: new (l?: string, o?: { granularity: string }) => { segment: (t: string) => Iterable<{ segment: string }> } }).Segmenter;
  if (Seg) {
    for (const g of new Seg(undefined, { granularity: 'grapheme' }).segment(s)) return g.segment;
  }
  const m = /^.[\u0900-\u097F\u0B00-\u0B7F]*?(?:[\u094D\u0B4D].)*[\u0900-\u0903\u093A-\u094F\u0B01-\u0B03\u0B3C-\u0B57]*/u.exec(s);
  return m ? m[0] : Array.from(s)[0];
}

// ── Text that is never cut ───────────────────────────────────────────────────

export type Role = 'ink' | 'soft' | 'accent' | 'foil' | 'paper' | 'light';
export interface Line {
  text: string;
  /** Biggest size, in units of W/100. */
  size: number;
  /** Smallest size before the line wraps. */
  min?: number;
  weight?: string;
  family?: string;
  role?: Role;
  /** Space above, in units. */
  gap?: number;
  /** Most lines it may wrap to (it shrinks further rather than being cut). */
  lines?: number;
  /** A name: drawn in the letters the family picked. */
  name?: boolean;
  /** A short ornament rule instead of words. */
  rule?: boolean;
}

export interface Placed {
  line: Line;
  rows: string[];
  size: number;
  family: string;
  weight: string;
  /** Baseline of the first row. */
  y: number;
  h: number;
}

function wrapWords(ctx: Ctx, text: string, maxW: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const out: string[] = [];
  let cur = '';
  for (const w of words) {
    const test = cur ? `${cur} ${w}` : w;
    if (!cur || ctx.measureText(test).width <= maxW) cur = test;
    else {
      out.push(cur);
      cur = w;
    }
  }
  if (cur) out.push(cur);
  return out;
}

/**
 * Picks a size and the rows for one line: as big as fits on one row; when even the smallest size
 * is too wide it wraps (up to `lines` rows) and, if it must, gets smaller still. Never cut.
 */
export function fitRows(ctx: Ctx, text: string, maxW: number, max: number, min: number, weight: string, family: string, lines = 2): { size: number; rows: string[] } {
  let size = max;
  const set = (s: number) => (ctx.font = `${weight} ${Math.round(s)}px ${family}`);
  for (; size > min; size *= 0.94) {
    set(size);
    if (ctx.measureText(text).width <= maxW) return { size, rows: [text] };
  }
  size = min;
  for (let k = 0; k < 14; k++) {
    set(size);
    const rows = wrapWords(ctx, text, maxW);
    const wide = rows.some((r) => ctx.measureText(r).width > maxW);
    if (rows.length <= lines && !wide) return { size, rows };
    if (size < 9) return { size, rows: shrinkRows(ctx, rows, maxW, weight, family) };
    size *= 0.9;
  }
  set(size);
  return { size, rows: wrapWords(ctx, text, maxW) };
}

/** A single word longer than the width (a long name) is split by letters as a last resort. */
function shrinkRows(ctx: Ctx, rows: string[], maxW: number, weight: string, family: string): string[] {
  void weight;
  void family;
  const out: string[] = [];
  for (const r of rows) {
    if (ctx.measureText(r).width <= maxW) {
      out.push(r);
      continue;
    }
    let cur = '';
    for (const ch of Array.from(r)) {
      if (cur && ctx.measureText(cur + ch).width > maxW) {
        out.push(cur);
        cur = ch;
      } else cur += ch;
    }
    if (cur) out.push(cur);
  }
  return out;
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Lays the lines out in a box: sizes come down together until the whole stack fits its height. */
export function placeLines(ctx: Ctx, lines: Line[], box: Rect, u: number, inv: VivahInvite, valign: 'middle' | 'top' = 'middle'): Placed[] {
  let k = 1;
  let out: Placed[] = [];
  for (let pass = 0; pass < 7; pass++) {
    out = [];
    let y = 0;
    for (const line of lines) {
      const gap = (line.gap ?? 1.6) * u * k;
      if (line.rule) {
        out.push({ line, rows: [], size: 0, family: '', weight: '', y: y + gap, h: gap + u * 3 * k });
        y += gap + u * 3 * k;
        continue;
      }
      const f = line.name ? nameFont(inv.nameStyle, line.text) : { weight: line.weight || '700', family: line.family || SERIF };
      const cursive = /Great Vibes/.test(f.family) ? 1.25 : 1;
      const max = line.size * u * k * cursive;
      const min = Math.min(max, (line.min ?? line.size * 0.55) * u * Math.max(0.75, k));
      const { size, rows } = fitRows(ctx, line.text, box.w, max, min, f.weight, f.family, line.lines ?? 2);
      const lh = size * (/[\u0900-\u0D7F]/.test(line.text) ? 1.42 : 1.22);
      const h = gap + lh * rows.length;
      out.push({ line, rows, size, family: f.family, weight: f.weight, y: y + gap + size * 0.95, h });
      y += h;
    }
    if (y <= box.h || k < 0.45) {
      const top = valign === 'top' ? box.y : box.y + Math.max(0, (box.h - y) / 2);
      for (const p of out) p.y += top;
      return out;
    }
    k *= Math.max(0.6, Math.min(0.95, box.h / y));
  }
  return out;
}

export function roleColour(pal: Palette, role: Role | undefined): string {
  switch (role) {
    case 'soft':
      return pal.soft;
    case 'accent':
      return pal.accent;
    case 'paper':
      return pal.paper;
    case 'light':
      return '#ffffff';
    default:
      return pal.ink;
  }
}

/** Draws one placed line, centred on cx (or from the left edge with align 'left'). */
export function drawPlaced(ctx: Ctx, p: Placed, pal: Palette, cx: number, align: CanvasTextAlign = 'center', rowsShown = Infinity) {
  if (p.line.rule) {
    const y = p.y;
    ctx.strokeStyle = pal.accent;
    ctx.fillStyle = pal.accent;
    ctx.lineWidth = Math.max(1, p.h * 0.06);
    const half = p.h * 3.2;
    const x0 = align === 'left' ? cx : cx - half;
    ctx.beginPath();
    ctx.moveTo(x0, y);
    ctx.lineTo(x0 + half * 2, y);
    ctx.stroke();
    const mid = x0 + half;
    ctx.beginPath();
    ctx.moveTo(mid, y - p.h * 0.22);
    ctx.lineTo(mid + p.h * 0.22, y);
    ctx.lineTo(mid, y + p.h * 0.22);
    ctx.lineTo(mid - p.h * 0.22, y);
    ctx.closePath();
    ctx.fill();
    return;
  }
  ctx.font = `${p.weight} ${Math.round(p.size)}px ${p.family}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  const lh = p.rows.length > 1 ? (p.h - (p.line.gap ?? 1.6) * 0) / p.rows.length : 0;
  const step = p.rows.length > 1 ? p.size * (/[\u0900-\u0D7F]/.test(p.line.text) ? 1.42 : 1.22) : 0;
  void lh;
  p.rows.forEach((row, i) => {
    if (i >= rowsShown) return;
    const y = p.y + i * step;
    if (p.line.role === 'foil') {
      if (pal.shadow) {
        ctx.fillStyle = pal.shadow;
        ctx.fillText(row, cx + p.size * 0.02, y + p.size * 0.05);
      }
      ctx.fillStyle = vGrad(ctx, y - p.size * 0.95, y + p.size * 0.28, pal.foil);
    } else ctx.fillStyle = roleColour(pal, p.line.role);
    ctx.fillText(row, cx, y);
  });
}

// ── How a line arrives ───────────────────────────────────────────────────────

export type Entrance = 'rise' | 'fade' | 'track' | 'type' | 'pop' | 'slide' | 'drop' | 'mask' | 'glow' | 'punch' | 'stamp' | 'write';

/** Draws a line as it comes in (k: 0 → 1). */
export function enter(ctx: Ctx, kind: Entrance, k: number, p: Placed, pal: Palette, cx: number, align: CanvasTextAlign, W: number, u: number) {
  if (k <= 0) return;
  const done = k >= 1;
  ctx.save();
  const top = p.y - p.size;
  const bottom = p.y + (p.rows.length - 1) * p.size * 1.4 + p.size * 0.4;
  const pivotY = (top + bottom) / 2;
  if (!done)
    switch (kind) {
      case 'rise':
        ctx.globalAlpha *= k;
        ctx.translate(0, (1 - k) * u * 6);
        break;
      case 'fade':
        ctx.globalAlpha *= k;
        break;
      case 'track': {
        ctx.globalAlpha *= k;
        const s = 1 + (1 - k) * 0.35;
        ctx.translate(cx, pivotY);
        ctx.scale(s, 1);
        ctx.translate(-cx, -pivotY);
        break;
      }
      case 'type':
      case 'write': {
        const x0 = align === 'left' ? cx : cx - W / 2;
        ctx.beginPath();
        ctx.rect(x0, top - p.size * 0.6, (align === 'left' ? W - cx : W) * k, bottom - top + p.size * 1.2);
        ctx.clip();
        if (kind === 'write') ctx.globalAlpha *= 0.4 + 0.6 * k;
        break;
      }
      case 'pop':
      case 'stamp': {
        const s = kind === 'stamp' ? 1 + (1 - ease(k)) * 1.2 : 0.4 + 0.6 * back(k);
        ctx.globalAlpha *= Math.min(1, k * 2.5);
        ctx.translate(cx, pivotY);
        ctx.scale(s, s);
        if (kind === 'stamp') ctx.rotate((1 - k) * -0.12);
        ctx.translate(-cx, -pivotY);
        break;
      }
      case 'slide':
        ctx.globalAlpha *= k;
        ctx.translate(-(1 - ease(k)) * W * 0.35, 0);
        break;
      case 'drop':
        ctx.globalAlpha *= Math.min(1, k * 3);
        ctx.translate(0, -(1 - bounce(k)) * u * 18);
        break;
      case 'mask':
        ctx.beginPath();
        ctx.rect(0, top - p.size * 0.5, W, bottom - top + p.size * 0.9);
        ctx.clip();
        ctx.translate(0, (1 - ease(k)) * (bottom - top + p.size));
        break;
      case 'glow':
        ctx.globalAlpha *= k;
        break;
      case 'punch': {
        const s = 1 + (1 - ease(k)) * 0.6;
        ctx.globalAlpha *= Math.min(1, k * 2);
        ctx.translate(cx, pivotY);
        ctx.scale(s, s);
        ctx.translate(-cx, -pivotY);
        break;
      }
    }
  drawPlaced(ctx, p, pal, cx, align);
  ctx.restore();
}

// ── Pictures painted once ────────────────────────────────────────────────────

const pictures = new Map<string, HTMLCanvasElement>();

/** Paints a picture once and keeps it; without a document (tests) it is painted straight onto ctx. */
export function cached(ctx: Ctx, key: string, w: number, h: number, paint: (c: Ctx) => void): HTMLCanvasElement | null {
  const hit = pictures.get(key);
  if (hit) {
    pictures.delete(key);
    pictures.set(key, hit);
    return hit;
  }
  const c = typeof document !== 'undefined' ? document.createElement('canvas') : null;
  const g = c?.getContext?.('2d');
  if (!c || !g) {
    paint(ctx);
    return null;
  }
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  paint(g);
  pictures.set(key, c);
  if (pictures.size > 18) pictures.delete(pictures.keys().next().value as string);
  return c;
}

export const dropFormatPictures = () => pictures.clear();

// ── The frame a format draws in ──────────────────────────────────────────────

export interface Frame {
  ctx: Ctx;
  W: number;
  H: number;
  u: number;
  /** Seconds into the video. */
  t: number;
  dur: number;
  beats: Beat[];
  /** Index of the beat being drawn. */
  i: number;
  beat: Beat;
  /** Seconds into this beat, and its length. */
  at: number;
  len: number;
  /** 0 → 1 over the beat. */
  p: number;
  words: Words;
  pal: Palette;
  inv: VivahInvite;
  photo: PhotoImage;
  /** Key for cached pictures of this format, colour and size. */
  key: string;
}

export type Transition = 'fade' | 'slideUp' | 'slideLeft' | 'iris' | 'wipeDown' | 'flash' | 'zoom' | 'spin' | 'cut' | 'custom';

export type RowsKind = 'list' | 'cards' | 'timeline' | 'chips' | 'ledger';

export interface TextStyle {
  /** Box the words sit in. */
  box: (f: Frame) => Rect;
  align?: 'center' | 'left';
  entrance: Entrance;
  /** Seconds between lines. */
  stagger?: number;
  /** Seconds one line takes to arrive. */
  speed?: number;
  /** How the programme is listed. */
  rows: RowsKind;
  /** Head and body letters. */
  head?: string;
  body?: string;
  /** Size scale of the words. */
  scale?: number;
}

export interface FormatSpec {
  id: string;
  name: Tri;
  /** Region or kind, a few words. */
  tag: Tri;
  /** What makes it different, one short line. */
  about: Tri;
  palettes: readonly [Palette, Palette, Palette];
  weights?: Partial<Record<BeatId, number>>;
  text: TextStyle;
  transition: Transition;
  /** Seconds the change between two scenes takes. */
  cross?: number;
  /** Still picture behind everything (painted once). */
  backdrop: (c: Ctx, f: Frame) => void;
  /** What moves behind the words, every frame. */
  behind?: (f: Frame) => void;
  /** Pictures around the words of one beat (drawn with the beat, so they move with its transition). */
  decor?: (f: Frame) => void;
  /** Replaces the usual words of a beat; return true when it drew the beat itself. */
  custom?: (f: Frame) => boolean;
  /** What moves over the words, every frame. */
  over?: (f: Frame) => void;
  /** For transition 'custom': draws the change between the previous beat and this one. */
  swap?: (f: Frame, q: number, prev: () => void, cur: () => void) => void;
  /** The words of every beat are kept inside this box (a scroll, a window, a page). */
  clip?: (f: Frame) => Rect | null;
  /** Photo shape for the photo and names beats. */
  photoShape?: 'circle' | 'arch' | 'rect' | 'oval';
  /** Writing on the app's mark. */
  markInk?: (pal: Palette) => string;
}

/** The usual words of each beat. */
export function beatLines(f: Frame, st: TextStyle): Line[] {
  const w = f.words;
  const s = st.scale ?? 1;
  const head = st.head || SERIF;
  const body = st.body || SANS;
  const L = (text: string, size: number, more: Partial<Line> = {}): Line => ({ text, size: size * s, family: head, ...more });
  const B = (text: string, size: number, more: Partial<Line> = {}): Line => ({ text, size: size * s, family: body, weight: '600', role: 'soft', ...more });
  const out: Line[] = [];
  switch (f.beat.id) {
    case 'open':
      out.push(B(w.invocation, 4.6, { role: 'accent', weight: '700', family: head }));
      out.push({ text: '', size: 0, rule: true, gap: 2.5 });
      out.push(L(w.title, 12, { role: 'foil', gap: 3, lines: 2 }));
      if (w.date) out.push(B(w.date.long, 4.4, { gap: 3 }));
      break;
    case 'names':
      out.push(L(w.groom, 15, { role: 'foil', name: true, min: 7 }));
      out.push(L(w.and, 6, { role: 'accent', gap: 1.5, weight: '600' }));
      out.push(L(w.bride, 15, { role: 'foil', name: true, gap: 1.5, min: 7 }));
      break;
    case 'family':
      out.push(B(w.groomSide, 4.4, { role: 'accent' }));
      (w.groomParents.length ? w.groomParents : [w.groom]).slice(0, 3).forEach((n, k) => out.push(L(n, 6.2, { gap: k ? 0.6 : 1.4, lines: 2 })));
      out.push({ text: '', size: 0, rule: true, gap: 3 });
      out.push(B(w.brideSide, 4.4, { role: 'accent', gap: 3 }));
      (w.brideParents.length ? w.brideParents : [w.bride]).slice(0, 3).forEach((n, k) => out.push(L(n, 6.2, { gap: k ? 0.6 : 1.4, lines: 2 })));
      break;
    case 'photo':
      if (w.couple) out.push(L(w.couple, 8, { role: 'foil', name: true, lines: 2 }));
      if (w.date) out.push(B(w.date.long, 4.2, { gap: 1.4 }));
      break;
    case 'date':
      if (w.date) {
        out.push(B(w.date.weekday, 6, { family: head, weight: '700' }));
        out.push(L(w.date.day, 34, { role: 'foil', gap: 1, lines: 1, min: 20 }));
        out.push(L(`${w.date.month} ${w.date.year}`, 9, { gap: 0.6 }));
        if (w.lagna) {
          out.push({ text: '', size: 0, rule: true, gap: 3 });
          out.push(B(w.lagnaLabel, 4.4, { role: 'accent', gap: 2.5 }));
          out.push(L(w.lagna, 8, { gap: 0.8 }));
        }
      }
      break;
    case 'venue':
      out.push(B(w.venueTitle, 4.6, { role: 'accent', family: head, weight: '700' }));
      out.push(L(w.venue, 10, { gap: 2.4, lines: 3 }));
      if (w.address) out.push(B(w.address, 4.6, { gap: 2, lines: 3, weight: '500' }));
      break;
    case 'ritual': {
      const r = w.rows[f.beat.row];
      if (r) {
        out.push(L(r.label, 12, { role: 'foil', lines: 2 }));
        if (r.when) out.push(B(r.when, 5.4, { role: 'ink', gap: 2 }));
        if (r.place) out.push(B(r.place, 4.6, { gap: 1, lines: 2, weight: '500' }));
      }
      break;
    }
    case 'guest':
      if (w.guest) {
        out.push(L(w.dear, 6, { role: 'soft', weight: '600' }));
        out.push(L(w.guest, 12, { role: 'foil', gap: 1, lines: 2 }));
      } else out.push(L(w.title, 10, { role: 'foil', lines: 2 }));
      out.push(B(w.allInvited, 5.2, { role: 'ink', gap: 3, lines: 3 }));
      out.push({ text: '', size: 0, rule: true, gap: 3 });
      if (w.couple) out.push(L(w.couple, 7, { gap: 2.4, name: true, lines: 2 }));
      if (w.date) out.push(B(w.date.long, 4.2, { gap: 1.2 }));
      if (w.venue) out.push(B(w.venue, 4, { gap: 0.8, weight: '500', lines: 2 }));
      break;
    case 'close':
      out.push(L(w.groom, 11, { role: 'foil', name: true }));
      out.push(L(w.and, 5, { role: 'accent', gap: 1, weight: '600' }));
      out.push(L(w.bride, 11, { role: 'foil', name: true, gap: 1 }));
      out.push(B(w.blessing, 5.2, { role: 'ink', gap: 4, lines: 3 }));
      if (w.date) out.push(B(w.date.long, 4.2, { gap: 2.4 }));
      break;
    case 'programme':
      break;
  }
  return out;
}

/** The usual words of the beat, laid out in the format's box and brought in line by line. */
export function drawBeatWords(f: Frame, st: TextStyle, lines = beatLines(f, st), box = st.box(f), entrance = st.entrance) {
  const { ctx, u, W } = f;
  const placed = placeLines(ctx, lines, box, u, f.inv);
  const align: CanvasTextAlign = st.align === 'left' ? 'left' : 'center';
  const cx = align === 'left' ? box.x : box.x + box.w / 2;
  const speed = st.speed ?? 0.7;
  const gap = st.stagger ?? 0.18;
  placed.forEach((p, n) => {
    const k = (f.at - 0.15 - n * gap) / speed;
    if (entrance === 'glow' && k > 0 && p.line.role === 'foil') {
      const g = ctx.createRadialGradient(cx, p.y - p.size * 0.35, 0, cx, p.y - p.size * 0.35, p.size * 2.2);
      g.addColorStop(0, `rgba(${hexRgb(f.pal.accent)},${0.35 * clamp01(k)})`);
      g.addColorStop(1, `rgba(${hexRgb(f.pal.accent)},0)`);
      ctx.fillStyle = g;
      ctx.fillRect(cx - p.size * 2.2, p.y - p.size * 2.6, p.size * 4.4, p.size * 4.4);
    }
    enter(ctx, entrance, Math.min(1, k), p, f.pal, cx, align, W, u);
  });
  return placed;
}

/** The programme, as the format lists it. */
export function drawRows(f: Frame, st: TextStyle, box: Rect, kind: RowsKind = st.rows) {
  const { ctx, u, pal } = f;
  const rows = f.words.rows;
  if (!rows.length) return;
  const head = st.head || SERIF;
  const body = st.body || SANS;
  const titleH = u * 13;
  const t = (f.at - 0.1) / 0.6;
  if (t > 0) {
    ctx.save();
    ctx.globalAlpha *= clamp01(t);
    const { size, rows: tr } = fitRows(ctx, f.words.programmeTitle, box.w, u * 9, u * 5, '700', head, 1);
    ctx.font = `700 ${Math.round(size)}px ${head}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = vGrad(ctx, box.y + u * 2, box.y + u * 10, pal.foil);
    ctx.fillText(tr[0], box.x + box.w / 2, box.y + u * 8.5);
    ctx.restore();
  }
  const top = box.y + titleH;
  const room = box.h - titleH;
  const gap = kind === 'cards' || kind === 'chips' ? u * 2.2 : u * 1;
  const rowH = Math.min(u * 21, (room - gap * (rows.length - 1)) / rows.length);
  const used = rowH * rows.length + gap * (rows.length - 1);
  const y0 = top + (room - used) / 2;
  const each = Math.min(0.42, (f.len * 0.45) / rows.length);
  rows.forEach((r, n) => {
    const k = ease((f.at - 0.4 - n * each) / 0.55);
    if (k <= 0) return;
    const y = y0 + n * (rowH + gap);
    ctx.save();
    ctx.globalAlpha *= k;
    const slideX = (1 - k) * u * (kind === 'chips' ? 0 : 10) * (kind === 'timeline' ? 1 : -1);
    ctx.translate(slideX, kind === 'chips' ? (1 - k) * u * 6 : 0);
    let x = box.x;
    let w = box.w;
    if (kind === 'cards' || kind === 'chips') {
      roundRect(ctx, box.x, y, box.w, rowH, kind === 'chips' ? rowH / 2 : u * 2.5);
      ctx.fillStyle = kind === 'chips' ? mix(r.tone, '#ffffff', 0.8) : pal.paper;
      ctx.fill();
      ctx.lineWidth = Math.max(1, u * 0.35);
      ctx.strokeStyle = kind === 'chips' ? r.tone : pal.accent;
      ctx.stroke();
      x += u * 2;
      w -= u * 4;
    }
    if (kind === 'timeline') {
      const lx = box.x + u * 3;
      ctx.strokeStyle = pal.accent;
      ctx.lineWidth = u * 0.5;
      if (n < rows.length - 1) {
        ctx.beginPath();
        ctx.moveTo(lx, y + rowH / 2);
        ctx.lineTo(lx, y + rowH + gap + rowH / 2);
        ctx.stroke();
      }
      ctx.fillStyle = r.tone;
      ctx.beginPath();
      ctx.arc(lx, y + rowH / 2, u * 1.6, 0, TAU);
      ctx.fill();
      x += u * 7;
      w -= u * 7;
    }
    if (kind === 'ledger') {
      ctx.strokeStyle = pal.accent;
      ctx.globalAlpha *= 0.6;
      ctx.lineWidth = Math.max(1, u * 0.25);
      ctx.beginPath();
      ctx.moveTo(box.x, y + rowH + gap / 2);
      ctx.lineTo(box.x + box.w, y + rowH + gap / 2);
      ctx.stroke();
      ctx.globalAlpha /= 0.6;
    }
    const rad = Math.min(u * 6.8, rowH * 0.38);
    if (kind !== 'ledger') {
      ritualIcon(ctx, r.id, x + rad + u * 0.5, y + rowH / 2, rad, r.tone);
      x += rad * 2 + u * 3;
      w -= rad * 2 + u * 3;
    }
    const roomy = rowH > u * 13;
    const a = fitRows(ctx, r.label, w, Math.min(u * 7, rowH * 0.36), u * 3.6, '700', head, 1);
    ctx.textAlign = 'left';
    const sub = [r.when, kind === 'ledger' || !roomy ? '' : r.place].filter(Boolean).join(' · ');
    const b = sub ? fitRows(ctx, sub, w, Math.min(u * 4.4, rowH * 0.22), u * 3.2, '600', body, roomy ? 2 : 1) : { size: 0, rows: [] as string[] };
    const blockH = a.size + (b.rows.length ? u * 1.2 + b.size * 1.35 * b.rows.length : 0);
    let by = y + (rowH - blockH) / 2 + a.size * 0.9;
    ctx.font = `700 ${Math.round(a.size)}px ${head}`;
    ctx.fillStyle = kind === 'chips' ? mix(r.tone, '#000000', 0.35) : pal.ink;
    ctx.fillText(a.rows[0], x, by);
    by += u * 1.2 + b.size * 1.1;
    ctx.font = `600 ${Math.round(b.size)}px ${body}`;
    ctx.fillStyle = kind === 'chips' ? mix(r.tone, '#000000', 0.5) : pal.soft;
    b.rows.forEach((row, j) => ctx.fillText(row, x, by + j * b.size * 1.35));
    ctx.restore();
  });
}

/** The couple's photo in a shape, or their initials when there is no photo. */
export function photoOrMonogram(f: Frame, shape: 'circle' | 'arch' | 'rect' | 'oval', box: Rect, zoom = 1) {
  const { ctx, u, pal } = f;
  ctx.save();
  ctx.beginPath();
  if (shape === 'circle') ctx.arc(box.x + box.w / 2, box.y + box.h / 2, Math.min(box.w, box.h) / 2, 0, TAU);
  else if (shape === 'oval') ctx.ellipse(box.x + box.w / 2, box.y + box.h / 2, box.w / 2, box.h / 2, 0, 0, TAU);
  else if (shape === 'arch') {
    const r = box.w / 2;
    ctx.moveTo(box.x, box.y + box.h);
    ctx.lineTo(box.x, box.y + r);
    ctx.arc(box.x + r, box.y + r, r, Math.PI, 0);
    ctx.lineTo(box.x + box.w, box.y + box.h);
    ctx.closePath();
  } else ctx.rect(box.x, box.y, box.w, box.h);
  ctx.save();
  ctx.clip();
  if (f.photo) coverPhoto(ctx, f.photo, box.x, box.y, box.w, box.h, zoom);
  else {
    ctx.fillStyle = vGrad(ctx, box.y, box.y + box.h, [mix(pal.accent, pal.paper, 0.75), mix(pal.accent, pal.paper, 0.5)]);
    ctx.fillRect(box.x, box.y, box.w, box.h);
    const mono = `${initial(f.words.groom)} ${f.words.and} ${initial(f.words.bride)}`;
    const { size } = fitRows(ctx, mono, box.w * 0.8, Math.min(box.h * 0.32, u * 20), u * 6, '700', SERIF, 1);
    ctx.font = `700 ${Math.round(size)}px ${SERIF}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = mix(pal.accent, '#000000', 0.25);
    ctx.fillText(mono, box.x + box.w / 2, box.y + box.h / 2 + size * 0.35);
  }
  ctx.restore();
  ctx.lineWidth = Math.max(2, u * 0.9);
  ctx.strokeStyle = pal.accent;
  ctx.stroke();
  ctx.restore();
}

/** The app's name, small, in a corner. */
export function mark(ctx: Ctx, W: number, H: number, color: string) {
  ctx.save();
  ctx.font = `600 ${Math.round(W * 0.019)}px ${SANS}`;
  ctx.fillStyle = color;
  ctx.globalAlpha = 0.7;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('DivyaJyoti', W - W * 0.035, H - H * 0.018);
  ctx.restore();
}

/** Short labels some formats print, in the card's language. */
export const FORMAT_WORDS = {
  saveDate: { or: 'ତାରିଖ ମନେରଖନ୍ତୁ', hi: 'तारीख़ याद रखें', en: 'Save the date' },
  shubhSamachar: { or: 'ଶୁଭ ସମାଚାର', hi: 'शुभ समाचार', en: 'Happy News' },
  specialEdition: { or: 'ବିଶେଷ ସଂସ୍କରଣ', hi: 'विशेष संस्करण', en: 'Special edition' },
  chapter: { or: 'ଅଧ୍ୟାୟ', hi: 'अध्याय', en: 'Chapter' },
  step: { or: 'ପାଦ', hi: 'पग', en: 'Step' },
  groomHome: { or: 'ବର ଘର', hi: 'वर का घर', en: "Groom's home" },
  brideHome: { or: 'କନ୍ୟା ଘର', hi: 'वधू का घर', en: "Bride's home" },
  together: { or: 'ଏକାଠି', hi: 'साथ-साथ', en: 'Together' },
  presents: { or: 'ଦୁଇ ପରିବାର ଆପଣଙ୍କୁ ଆମନ୍ତ୍ରଣ କରନ୍ତି', hi: 'दो परिवार आपको आमंत्रित करते हैं', en: 'Two families invite you' },
} as const;
export const say = (t: Tri, lang: Language) => pick(t, lang);

const DIGITS: Record<string, string> = { hi: '०१२३४५६७८९', or: '୦୧୨୩୪୫୬୭୮୯' };
/** Numbers in the card's own digits. */
export function digitsOf(n: number | string, lang: Language): string {
  const d = DIGITS[lang];
  return d ? String(n).replace(/[0-9]/g, (c) => d[Number(c)]) : String(n);
}
