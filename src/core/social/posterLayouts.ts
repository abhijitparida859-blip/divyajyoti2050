// ============================================================================
//  POSTER LAYOUTS — six more ways to lay out a Status Studio photo (1080×1350)
//  The classic palace-arch poster stays in statusCardRenderer.ts; these six
//  change the whole composition, not just the colours:
//   • Bold     — scene on top, few facts in letters that can be read in a chat list
//   • Verse    — the Gita verse (or the greeting) alone, large
//   • Mandala  — one big round medallion with the day (or greeting) inside it
//   • Patra    — an old paper scroll on wooden rods, letter-style signature + seal
//   • Modern   — scene on top, bold diagonal panel, giant date number
//   • Toran    — marigold toran across the top, rangoli corners, diyas
//  Every layout keeps the app logo, the app name and the Play Store QR footer.
//  Text comes from posterContent.ts (engine values only), colours from the
//  chosen scene/colour palette, so all 23 designs work with every layout.
// ============================================================================
import { generateQrMatrix } from '../qr/offlineQrGenerator';
import type { TrilingualString } from './royalWishCatalog';
import type { LuxuryThemePalette } from './royalWishVideoEngine';
import type { ScenicFrameMeta } from './scenicFramesCatalog';
import type { PosterContent, PosterRow, PosterRowTone } from './posterContent';
import { drawDiyaLamp, drawFlowerBlossom, drawLeafToran, drawRangoliMandala, drawScenicLandscape } from './scenicCanvasPainter';
import { APP_PLAY_STORE_URL } from '../appLinks';
import { drawPosterLayoutPlus, type PosterLayoutPlusId } from './posterLayoutsPlus';
import { firstLetter } from './firstLetter';

export { firstLetter };

export type PosterLayoutId = 'bold' | 'verse' | 'classic' | 'mandala' | 'patra' | 'modern' | 'toran' | PosterLayoutPlusId;

const PLUS_IDS: readonly PosterLayoutPlusId[] = ['photoframe', 'family', 'shop', 'folkart', 'festive', 'scenefull', 'fullstatus'];
export const isPlusLayout = (id: PosterLayoutId): id is PosterLayoutPlusId => (PLUS_IDS as readonly string[]).includes(id);

export const POSTER_LAYOUTS: readonly { id: PosterLayoutId; emoji: string; label: TrilingualString }[] = [
  { id: 'bold', emoji: '🌅', label: { or: 'ବଡ଼ ଅକ୍ଷର', hi: 'बड़े अक्षर', en: 'Large letters' } },
  // Second set (owner's pick, 21 Dec 2026): posterLayoutsPlus.ts
  { id: 'photoframe', emoji: '🖼️', label: { or: 'ଫଟୋ ଫ୍ରେମ୍', hi: 'फ़ोटो फ़्रेम', en: 'Photo frame' } },
  { id: 'family', emoji: '🪔', label: { or: 'ପରିବାର ତରଫରୁ', hi: 'परिवार की ओर से', en: 'From the family' } },
  { id: 'shop', emoji: '🏪', label: { or: 'ଦୋକାନ ତରଫରୁ', hi: 'दुकान की ओर से', en: 'From the shop' } },
  { id: 'folkart', emoji: '🎨', label: { or: 'ଲୋକକଳା', hi: 'लोक कला', en: 'Folk art' } },
  { id: 'festive', emoji: '🎉', label: { or: 'ପର୍ବ ବିଶେଷ', hi: 'त्योहार ख़ास', en: 'Festival special' } },
  { id: 'scenefull', emoji: '🌄', label: { or: 'ପୂରା ଦୃଶ୍ୟ', hi: 'पूरा दृश्य', en: 'Full scene' } },
  { id: 'fullstatus', emoji: '📱', label: { or: 'ପୂରା ସ୍କ୍ରିନ୍', hi: 'पूरी स्क्रीन', en: 'Full screen' } },
  { id: 'verse', emoji: '📖', label: { or: 'ଗୀତା ଶ୍ଳୋକ', hi: 'गीता श्लोक', en: 'Gita verse' } },
  { id: 'classic', emoji: '🏛️', label: { or: 'ମହଲ ଝରୋଖା', hi: 'महल झरोखा', en: 'Palace arch' } },
  { id: 'mandala', emoji: '🌼', label: { or: 'ମଣ୍ଡଳ', hi: 'मंडल', en: 'Mandala' } },
  { id: 'patra', emoji: '📜', label: { or: 'ପତ୍ର', hi: 'पत्र', en: 'Scroll' } },
  { id: 'modern', emoji: '✨', label: { or: 'ଆଧୁନିକ', hi: 'आधुनिक', en: 'Modern' } },
  { id: 'toran', emoji: '🎊', label: { or: 'ତୋରଣ', hi: 'तोरण', en: 'Toran' } },
];

/**
 * Designs of the second set that are made for special occasions (owner's pick, 21 Dec 2026):
 * 1 ad = 1 photo, or the Shubh Pack / VIP. Folk art and full screen stay free with today's Panchang.
 * While the app is all free nothing is locked.
 */
export const PREMIUM_POSTER_LAYOUTS: readonly PosterLayoutId[] = ['photoframe', 'family', 'shop', 'festive', 'scenefull'];
export const isPremiumPosterLayout = (id: PosterLayoutId): boolean => PREMIUM_POSTER_LAYOUTS.includes(id);

export function isPosterLayoutId(v: unknown): v is PosterLayoutId {
  return POSTER_LAYOUTS.some((l) => l.id === v);
}

export interface PosterLayoutImages {
  logo: HTMLImageElement | null;
  recipient: HTMLImageElement | null;
  sender: HTMLImageElement | null;
}

const PLAY_STORE_URL = APP_PLAY_STORE_URL;
const SANS = 'system-ui, "Noto Sans Oriya", "Noto Sans Devanagari", sans-serif';
const SERIF = 'Georgia, "Noto Serif Oriya", "Noto Serif Devanagari", serif';

type Ctx = CanvasRenderingContext2D;

/** Slanted letters only in English: in Odia and Hindi they are hard to read (the danda looks like a slash). */
const slant = (c: PosterContent): string => (c.lang === 'en' ? 'italic ' : '');

// ── Small text helpers ─────────────────────────────────────────────────────

/** Makes the current font smaller (down to `minRatio` of it) until `text` fits; true when it fits. */
export function shrinkFontToFit(ctx: Ctx, text: string, maxW: number, minRatio = 0.6): boolean {
  const m = /(\d+(?:\.\d+)?)px/.exec(ctx.font);
  if (!m) return ctx.measureText(text).width <= maxW;
  const base = parseFloat(m[1]);
  let px = base;
  while (ctx.measureText(text).width > maxW && px > base * minRatio) {
    px -= 1;
    ctx.font = ctx.font.replace(/(\d+(?:\.\d+)?)px/, `${px}px`);
  }
  return ctx.measureText(text).width <= maxW;
}

/** The text as it fits: the letters get smaller first (owner: words are never cut); "…" only past that. */
function fit(ctx: Ctx, text: string, maxW: number): string {
  const clean = (text || '').trim();
  if (!clean || ctx.measureText(clean).width <= maxW) return clean;
  if (shrinkFontToFit(ctx, clean, maxW)) return clean;
  const glyphs = Array.from(clean);
  let lo = 1;
  let hi = glyphs.length;
  let best = `${glyphs[0]}…`;
  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2);
    const cand = `${glyphs.slice(0, mid).join('').trimEnd()}…`;
    if (ctx.measureText(cand).width <= maxW) {
      best = cand;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return best;
}

function wrap(ctx: Ctx, text: string, maxW: number, maxLines: number): string[] {
  const words = (text || '').replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
  const lines: string[] = [];
  let cur = '';
  for (let i = 0; i < words.length; i++) {
    const cand = cur ? `${cur} ${words[i]}` : words[i];
    if (!cur || ctx.measureText(cand).width <= maxW) {
      cur = cand;
      continue;
    }
    lines.push(cur);
    cur = words[i];
    if (lines.length === maxLines - 1) {
      const rest = words.slice(i).join(' ');
      lines.push(fit(ctx, rest, maxW));
      return lines;
    }
  }
  if (cur) lines.push(fit(ctx, cur, maxW));
  return lines.slice(0, maxLines);
}

function text(ctx: Ctx, s: string, x: number, y: number, font: string, color: string, maxW: number, align: CanvasTextAlign = 'center') {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.fillText(fit(ctx, s, maxW), x, y);
}

function toneColor(tone: PosterRowTone, light: boolean, plain: string): string {
  if (tone === 'good') return light ? '#15803D' : '#86EFAC';
  if (tone === 'bad') return light ? '#B91C1C' : '#FCA5A5';
  return plain;
}

function circleImage(ctx: Ctx, img: HTMLImageElement, cx: number, cy: number, r: number, ring: string, ringW: number) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.closePath();
  ctx.clip();
  const s = Math.min(img.width || 1, img.height || 1);
  ctx.drawImage(img, ((img.width || s) - s) / 2, ((img.height || s) - s) / 2, s, s, cx - r, cy - r, r * 2, r * 2);
  ctx.restore();
  if (ringW > 0) {
    ctx.save();
    ctx.strokeStyle = ring;
    ctx.lineWidth = ringW;
    ctx.beginPath();
    ctx.arc(cx, cy, r + ringW / 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function qr(ctx: Ctx, x: number, y: number, size: number) {
  try {
    const m = generateQrMatrix(PLAY_STORE_URL);
    const n = m.length;
    if (!n) return;
    ctx.save();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(x - 6, y - 6, size + 12, size + 12, 12);
    ctx.fill();
    const cell = size / n;
    ctx.fillStyle = '#050738';
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (m[r][c]) ctx.fillRect(x + Math.floor(c * cell), y + Math.floor(r * cell), Math.ceil(cell), Math.ceil(cell));
      }
    }
    ctx.restore();
  } catch {
    /* QR is decoration; never block the poster */
  }
}

/** The app footer every poster carries: name, "scan the QR" line and the Play Store QR. */
function footerBand(
  ctx: Ctx,
  c: PosterContent,
  pal: LuxuryThemePalette,
  box: { x: number; y: number; w: number; h: number; r: number },
  qrSize = 94
) {
  ctx.save();
  ctx.fillStyle = pal.footerBg;
  ctx.beginPath();
  ctx.roundRect(box.x, box.y, box.w, box.h, box.r);
  ctx.fill();
  if (box.r > 0) {
    ctx.strokeStyle = pal.goldMain;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  const qx = box.x + box.w - qrSize - 22;
  const qy = box.y + (box.h - qrSize) / 2;
  qr(ctx, qx, qy, qrSize);
  const tx = box.x + 26;
  const tw = qx - tx - 24;
  bigLine(ctx, c.footer.title, tx, box.y + box.h / 2 - 8, '900', 31, 25, SANS, pal.footerInk, tw, 'left');
  bigLine(ctx, c.footer.sub, tx, box.y + box.h / 2 + 30, 'bold', 26, 23, SANS, pal.footerInk, tw, 'left');
  ctx.restore();
}

function backdrop(ctx: Ctx, W: number, H: number, pal: LuxuryThemePalette, frame: ScenicFrameMeta | undefined) {
  if (frame) {
    drawScenicLandscape(ctx, W, H, frame, 1.8, false);
    return;
  }
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, pal.outerBg[0]);
  g.addColorStop(0.5, pal.outerBg[1]);
  g.addColorStop(1, pal.outerBg[2]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
}

// ── LARGE LETTERS: "bold" and "verse" ──────────────────────────────────────
// Nothing on these two is smaller than 26 px of 1080, so a phone shows every word clearly.

/** Draws one line as large as it fits between `size` and `min` px. */
function bigLine(ctx: Ctx, s: string, x: number, y: number, weight: string, size: number, min: number, family: string, color: string, maxW: number, align: CanvasTextAlign = 'center') {
  let px = size;
  ctx.font = `${weight} ${px}px ${family}`;
  while (px > min && ctx.measureText(s).width > maxW) {
    px -= 2;
    ctx.font = `${weight} ${px}px ${family}`;
  }
  text(ctx, s, x, y, `${weight} ${px}px ${family}`, color, maxW, align);
}

/** Lines of a text (its own line breaks kept) at the largest size that fits the box. */
function fitBlock(ctx: Ctx, s: string, weight: string, family: string, size: number, min: number, maxW: number, maxH: number, lead: number) {
  const breakAll = () => s.split('\n').flatMap((part) => wrap(ctx, part, maxW, 12));
  let px = size;
  for (;;) {
    ctx.font = `${weight} ${px}px ${family}`;
    const lines = breakAll();
    // Past `min` only to keep every word (to 70 % of it), never past that
    if (lines.length * px * lead <= maxH || px <= Math.floor(min * 0.7)) {
      const max = Math.max(1, Math.floor(maxH / (px * lead)));
      return { px, lh: px * lead, lines: lines.length > max ? [...lines.slice(0, max - 1), fit(ctx, lines.slice(max - 1).join(' '), maxW)] : lines };
    }
    px -= 2;
  }
}

function drawBlock(ctx: Ctx, s: string, x: number, y: number, weight: string, family: string, size: number, min: number, color: string, maxW: number, maxH: number, lead = 1.45, align: CanvasTextAlign = 'center'): number {
  const b = fitBlock(ctx, s, weight, family, size, min, maxW, maxH, lead);
  ctx.font = `${weight} ${b.px}px ${family}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  b.lines.forEach((ln, i) => ctx.fillText(ln, x, y + b.px + i * b.lh));
  return y + b.lines.length * b.lh;
}

/** Time and place of an invitation: a long address gets a second line, never tiny letters. `last` is the base of its lowest line; gives the room it took above it. */
function eventBlock(ctx: Ctx, c: PosterContent, pal: Ink, x: number, last: number, size: number, maxW: number, align: CanvasTextAlign = 'center'): number {
  if (!c.eventLine) return 0;
  let px = size;
  ctx.font = `900 ${px}px ${SANS}`;
  while (px > 28 && ctx.measureText(c.eventLine).width > maxW) {
    px -= 2;
    ctx.font = `900 ${px}px ${SANS}`;
  }
  if (ctx.measureText(c.eventLine).width <= maxW) {
    text(ctx, c.eventLine, x, last, `900 ${px}px ${SANS}`, pal.inkAccent, maxW, align);
    return 54;
  }
  const b = fitBlock(ctx, c.eventLine, '900', SANS, Math.min(size, 34), 26, maxW, 84, 1.26);
  b.lines.forEach((ln, i) => text(ctx, ln, x, last - (b.lines.length - 1 - i) * b.lh, `900 ${b.px}px ${SANS}`, pal.inkAccent, maxW, align));
  return 12 + b.lines.length * b.lh;
}

/** Solid card in the colours of the scene, with a gold edge. */
function solidCard(ctx: Ctx, pal: LuxuryThemePalette, x: number, y: number, w: number, h: number, r: number) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = 34;
  ctx.fillStyle = pal.isLightPaper ? '#FFFBF3' : '#12101E';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = pal.cardFill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
  ctx.strokeStyle = pal.goldMain;
  ctx.lineWidth = 4;
  ctx.stroke();
}

function bigHeader(ctx: Ctx, W: number, c: PosterContent, img: PosterLayoutImages) {
  const shade = ctx.createLinearGradient(0, 0, 0, 480);
  shade.addColorStop(0, 'rgba(0,0,0,0.62)');
  shade.addColorStop(0.6, 'rgba(0,0,0,0.34)');
  shade.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, W, 480);
  if (img.logo) circleImage(ctx, img.logo, 92, 92, 42, '#ffffff', 3);
  bigLine(ctx, c.appName, 156, 106, '900', 40, 30, SANS, '#ffffff', W - 210, 'left');
}

function bigFooter(ctx: Ctx, W: number, c: PosterContent, pal: LuxuryThemePalette) {
  const box = { x: 40, y: 1198, w: W - 80, h: 124 };
  ctx.fillStyle = pal.footerBg;
  ctx.beginPath();
  ctx.roundRect(box.x, box.y, box.w, box.h, 26);
  ctx.fill();
  const q = 92;
  qr(ctx, box.x + box.w - q - 22, box.y + 16, q);
  const tw = box.w - q - 80;
  bigLine(ctx, c.footer.title, box.x + 28, box.y + 54, '900', 32, 26, SANS, pal.footerInk, tw, 'left');
  bigLine(ctx, c.footer.sub, box.x + 28, box.y + 94, 'bold', 27, 24, SANS, pal.footerInk, tw, 'left');
}

/** "With love from …" when the user gave a name. */
function bigSender(ctx: Ctx, c: PosterContent, pal: LuxuryThemePalette, img: PosterLayoutImages, cx: number, y: number, maxW: number) {
  if (!c.sender.custom && !img.sender) return;
  if (img.sender) circleImage(ctx, img.sender, 118, y - 12, 44, pal.goldMain, 3);
  bigLine(ctx, `${c.sender.kicker}: ${c.sender.title}`, cx + (img.sender ? 40 : 0), y, 'bold', 34, 26, SANS, pal.inkAccent, maxW - (img.sender ? 130 : 0));
}

type Ink = Pick<LuxuryThemePalette, 'isLightPaper' | 'goldMain' | 'inkPrimary' | 'inkSecondary' | 'inkAccent'>;

/** Names or title, a gold line and the wish: as large as they fit, in the middle of `from`…`to`. */
function greetingBody(ctx: Ctx, c: PosterContent, pal: Ink, cx: number, from: number, to: number, inner: number, body: string) {
  const room = to - from;
  const couple = c.couple;
  const it = slant(c);
  const parents = couple?.parents ? fitBlock(ctx, couple.parents, '600', SANS, 32, 26, inner, 88, 1.3) : null;
  const title = couple ? null : fitBlock(ctx, c.title, '900', SERIF, 92, 46, inner, Math.min(260, room * 0.42), 1.28);
  const headH = title ? title.lines.length * title.lh + (c.recipientName ? 88 : 0) : 306 + (parents ? parents.lines.length * parents.lh : 0);
  const gap = 64;
  const bodyMax = Math.max(60, room - headH - gap);
  const wish = fitBlock(ctx, body, `${it}600`, SERIF, 60, 28, inner, bodyMax, 1.4);
  let y = from + Math.max(0, room - headH - gap - wish.lines.length * wish.lh) / 2;
  if (couple) {
    bigLine(ctx, couple.intro, cx, y + 36, '900', 46, 28, SANS, pal.inkSecondary, inner);
    bigLine(ctx, couple.p1, cx, y + 130, `${it}900`, 84, 48, SERIF, pal.inkAccent, inner);
    bigLine(ctx, '&', cx, y + 194, 'italic 900', 52, 52, SERIF, pal.goldMain, inner);
    bigLine(ctx, couple.p2, cx, y + 280, `${it}900`, 84, 48, SERIF, pal.inkAccent, inner);
    if (couple.parents) drawBlock(ctx, couple.parents, cx, y + 306, '600', SANS, 32, 26, pal.inkSecondary, inner, 88, 1.3);
  } else {
    const end = drawBlock(ctx, c.title, cx, y, '900', SERIF, 92, 46, pal.inkAccent, inner, Math.min(260, room * 0.42), 1.28);
    if (c.recipientName) bigLine(ctx, c.recipientName, cx, end + 60, `${it}900`, 60, 40, SERIF, pal.inkPrimary, inner);
  }
  y += headH;
  ctx.fillStyle = pal.goldMain;
  ctx.fillRect(cx - 80, y + 24, 160, 4);
  drawBlock(ctx, body, cx, y + gap, `${it}600`, SERIF, 60, 28, pal.inkPrimary, inner, bodyMax, 1.4);
}

/** Where a page puts its words: the middle line, the width and the first and last y. */
export interface BodyBox {
  cx: number;
  w: number;
  from: number;
  to: number;
}

/** The first four facts of the day in tiles, two in a row; returns the y after them. */
function dayTiles(ctx: Ctx, c: PosterContent, pal: Ink, box: BodyBox, y: number, h: number): number {
  const rows: PosterRow[] = [{ label: c.rows[1]?.label ?? '', value: c.nakshatra, tone: 'plain' as PosterRowTone }, ...c.rows.slice(2)].slice(0, 4);
  const tw = (box.w - 16) / 2;
  rows.forEach((row, i) => {
    const x = box.cx - box.w / 2 + (i % 2) * (tw + 16);
    const ty = y + Math.floor(i / 2) * (h + 14);
    ctx.fillStyle = pal.isLightPaper ? 'rgba(120,53,15,0.08)' : 'rgba(255,255,255,0.09)';
    ctx.beginPath();
    ctx.roundRect(x, ty, tw, h, 20);
    ctx.fill();
    bigLine(ctx, row.label, x + tw / 2, ty + 38, 'bold', 28, 24, SANS, pal.inkSecondary, tw - 24);
    drawBlock(ctx, row.value, x + tw / 2, ty + 42, '900', SANS, 36, 25, toneColor(row.tone, pal.isLightPaper, pal.inkPrimary), tw - 20, h - 50, 1.16);
  });
  return y + Math.ceil(rows.length / 2) * (h + 14) - 14;
}

/** Date, Tithi, the facts of the day and (where there is room) the verse, filling the box. */
function panchangBody(ctx: Ctx, c: PosterContent, pal: Ink, box: BodyBox, withVerse: boolean) {
  const { cx, w } = box;
  const room = box.to - box.from;
  const verse = withVerse && c.verse && room > 660 ? c.verse : null;
  const need = 520 + (verse ? 150 : 0);
  const air = Math.max(0, Math.min(46, (room - need) / 5));
  const tileH = Math.min(132, 112 + Math.max(0, room - need - air * 5) / 4);
  let y = box.from + Math.max(0, room - need - air * 5 - (tileH - 112) * 2) / 2;
  // Day number with the weekday and month beside it
  ctx.font = `900 150px ${SERIF}`;
  const dw = ctx.measureText(c.date.day).width;
  ctx.font = `900 52px ${SANS}`;
  const sideW = Math.min(w - dw - 30, Math.max(ctx.measureText(c.date.weekday).width, 300));
  const x0 = cx - (dw + 30 + sideW) / 2;
  text(ctx, c.date.day, x0, y + 122, `900 150px ${SERIF}`, pal.inkAccent, dw + 4, 'left');
  bigLine(ctx, c.date.weekday, x0 + dw + 30, y + 62, '900', 52, 32, SANS, pal.inkPrimary, sideW, 'left');
  bigLine(ctx, `${c.date.month} ${c.date.year}`, x0 + dw + 30, y + 116, 'bold', 40, 28, SANS, pal.inkSecondary, sideW, 'left');
  y += 150 + air;
  bigLine(ctx, c.tithi, cx, y + 60, '900', 70, 42, SERIF, pal.inkAccent, w);
  bigLine(ctx, `${c.pakshaLine} · ${c.locText}`, cx, y + 106, 'bold', 29, 24, SANS, pal.inkSecondary, w);
  y = dayTiles(ctx, c, pal, box, y + 130 + air, tileH) + air;
  if (verse) {
    ctx.fillStyle = pal.goldMain;
    ctx.fillRect(cx - 60, y + 10, 120, 3);
    const left = box.to - y - 20 - 40;
    const end = drawBlock(ctx, verse.meaning || verse.sanskrit, cx, y + 20, `${slant(c)}600`, SERIF, 38, 26, pal.inkPrimary, w, Math.max(80, left), 1.34);
    bigLine(ctx, verse.title, cx, end + 32, 'bold', 27, 24, SANS, pal.inkAccent, w);
  }
}

/** All the words of a poster, in large letters, filling the free part of any page (five designs and the videos share it). */
export function drawPosterBody(ctx: Ctx, c: PosterContent, pal: Ink, box: BodyBox, img: { recipient: HTMLImageElement | null }, o: { verse?: boolean; date?: boolean; whole?: boolean } = {}) {
  if (c.kind === 'panchang' && !o.whole) {
    panchangBody(ctx, c, pal, box, o.verse !== false);
    return;
  }
  let from = box.from;
  let to = box.to;
  if (o.date !== false) {
    bigLine(ctx, `${c.dateText} · ${c.tithi}`, box.cx, to - 8, 'bold', 31, 24, SANS, pal.inkSecondary, box.w);
    to -= 56;
  }
  to -= eventBlock(ctx, c, pal, box.cx, to - 4, 35, box.w);
  const wholeVerse = c.verse && !c.recipientName && (c.kind === 'panchang' || (c.occasion === 'gita_suvichar' && !c.kicker));
  if (c.verse && wholeVerse) {
    bigLine(ctx, c.verse.title, box.cx, from + 44, '900', 42, 30, SANS, pal.inkAccent, box.w);
    from += 66;
    const room = to - from;
    const sa = fitBlock(ctx, c.verse.sanskrit, '900', SERIF, 62, 32, box.w, room * 0.48, 1.48);
    const saH = sa.lines.length * sa.lh;
    const me = fitBlock(ctx, c.verse.meaning, '600', SERIF, 48, 28, box.w, room - saH - 60, 1.4);
    const spare = Math.max(0, room - saH - 60 - me.lines.length * me.lh);
    const y = drawBlock(ctx, c.verse.sanskrit, box.cx, from + spare / 2, '900', SERIF, 62, 32, pal.inkPrimary, box.w, room * 0.48, 1.48);
    ctx.fillStyle = pal.goldMain;
    ctx.fillRect(box.cx - 80, y + 20, 160, 4);
    drawBlock(ctx, c.verse.meaning, box.cx, y + 46, '600', SERIF, 48, 28, pal.inkSecondary, box.w, room - saH - 60, 1.4);
    return;
  }
  if (img.recipient) {
    const r = Math.min(120, (to - from) * 0.17);
    circleImage(ctx, img.recipient, box.cx, from + r + 4, r, pal.goldMain, 6);
    from += r * 2 + 26;
  }
  greetingBody(ctx, c, pal, box.cx, from, to, box.w, c.blessing);
}

/** A page of the date alone (second half of the videos): big day, month, weekday, Tithi, place and time, and who sends it. */
export function drawPosterDatePage(ctx: Ctx, c: PosterContent, pal: Ink, box: BodyBox, img: { sender: HTMLImageElement | null }, extra: string[] = []) {
  const lines = [c.eventLine, ...extra].filter(Boolean);
  const named = c.sender.custom || Boolean(img.sender);
  const need = 470 + lines.length * 84 + (named ? 190 + (img.sender ? 150 : 0) : 0);
  let y = box.from + Math.max(0, box.to - box.from - need) / 2;
  bigLine(ctx, c.date.weekday, box.cx, y + 56, '900', 62, 38, SANS, pal.inkPrimary, box.w);
  text(ctx, c.date.day, box.cx, y + 270, `900 230px ${SERIF}`, pal.inkAccent, box.w);
  bigLine(ctx, `${c.date.month} ${c.date.year}`, box.cx, y + 344, 'bold', 56, 36, SERIF, pal.inkPrimary, box.w);
  bigLine(ctx, c.tithi, box.cx, y + 418, '900', 48, 32, SERIF, pal.inkAccent, box.w);
  bigLine(ctx, c.pakshaLine, box.cx, y + 462, 'bold', 30, 25, SANS, pal.inkSecondary, box.w);
  y += 490;
  for (const ln of lines) {
    y = drawBlock(ctx, ln, box.cx, y, '900', SANS, 38, 28, pal.inkPrimary, box.w, 104, 1.3) + 10;
  }
  if (!named) return;
  ctx.fillStyle = pal.goldMain;
  ctx.fillRect(box.cx - 80, y + 14, 160, 4);
  y += 34;
  if (img.sender) {
    circleImage(ctx, img.sender, box.cx, y + 70, 68, pal.goldMain, 5);
    y += 150;
  }
  bigLine(ctx, c.sender.kicker, box.cx, y + 34, 'bold', 32, 26, SANS, pal.inkSecondary, box.w);
  bigLine(ctx, c.sender.title, box.cx, y + 92, '900', 52, 34, SERIF, pal.inkAccent, box.w);
  bigLine(ctx, c.sender.sub, box.cx, y + 134, 'bold', 30, 25, SANS, pal.inkSecondary, box.w);
}

/** The first verse of the page in one short block, or the place, for a page's lower ribbon. */
const verseLine = (c: PosterContent): string => (c.verse ? `${c.verse.meaning || c.verse.sanskrit} — ${c.verse.title}` : '');

function drawBold(ctx: Ctx, W: number, H: number, c: PosterContent, pal: LuxuryThemePalette, frame: ScenicFrameMeta | undefined, img: PosterLayoutImages) {
  backdrop(ctx, W, H, pal, frame);
  bigHeader(ctx, W, c, img);
  const cx = W / 2;
  const light = pal.isLightPaper;
  const inner = W - 160;

  if (c.kind === 'panchang') {
    // Date over the scene
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.75)';
    ctx.shadowBlur = 18;
    ctx.font = `900 210px ${SANS}`;
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'left';
    ctx.fillText(c.date.day, 60, 372);
    const dx = 60 + ctx.measureText(c.date.day).width + 34;
    bigLine(ctx, c.date.weekday, dx, 282, '900', 68, 44, SANS, '#FFE08A', W - dx - 50, 'left');
    bigLine(ctx, `${c.date.month} ${c.date.year}`, dx, 358, 'bold', 52, 36, SANS, '#ffffff', W - dx - 50, 'left');
    ctx.restore();

    solidCard(ctx, pal, 40, 436, W - 80, 740, 40);
    bigLine(ctx, c.tithi, cx, 548, '900', 88, 52, SERIF, pal.inkAccent, inner);
    bigLine(ctx, `${c.pakshaLine} · ${c.locText}`, cx, 602, 'bold', 32, 26, SANS, pal.inkSecondary, inner);

    const tiles: PosterRow[] = [
      { label: c.rows[1]?.label ?? '', value: c.nakshatra, tone: 'plain' as PosterRowTone },
      ...c.rows.slice(2),
    ].slice(0, 4);
    const tw = (W - 80 - 60 - 20) / 2;
    tiles.forEach((row, i) => {
      const x = 70 + (i % 2) * (tw + 20);
      const y = 634 + Math.floor(i / 2) * 142;
      ctx.fillStyle = light ? 'rgba(120,53,15,0.08)' : 'rgba(255,255,255,0.09)';
      ctx.beginPath();
      ctx.roundRect(x, y, tw, 128, 22);
      ctx.fill();
      bigLine(ctx, row.label, x + tw / 2, y + 44, 'bold', 30, 26, SANS, pal.inkSecondary, tw - 30);
      const tone = toneColor(row.tone, light, pal.inkPrimary);
      drawBlock(ctx, row.value, x + tw / 2, y + 48, '900', SANS, 40, 27, tone, tw - 28, 72, 1.2);
    });

    let y = 936;
    if (c.verse) {
      ctx.fillStyle = pal.goldMain;
      ctx.fillRect(cx - 60, y, 120, 3);
      y = drawBlock(ctx, c.verse.meaning || c.verse.sanskrit, cx, y + 16, `${slant(c)}600`, SERIF, 36, 27, pal.inkPrimary, inner, c.sender.custom ? 128 : 164, 1.35);
      bigLine(ctx, c.verse.title, cx, y + 36, 'bold', 28, 26, SANS, pal.inkAccent, inner);
    }
    bigSender(ctx, c, pal, img, cx, 1150, inner);
  } else {
    const photo = img.recipient;
    const top = photo ? 470 : 400;
    solidCard(ctx, pal, 40, top, W - 80, 1176 - top, 40);
    if (photo) circleImage(ctx, photo, cx, 356, 168, pal.goldMain, 8);
    const last = c.sender.custom || img.sender ? 1100 : 1150;
    const event = eventBlock(ctx, c, pal, cx, last - 48, 36, inner);
    greetingBody(ctx, c, pal, cx, top + (photo ? 76 : 30), last - 50 - event, inner, c.blessing);
    bigLine(ctx, `${c.dateText} · ${c.tithi}`, cx, last, 'bold', 32, 26, SANS, pal.inkSecondary, inner);
    bigSender(ctx, c, pal, img, cx, 1152, inner);
  }
  bigFooter(ctx, W, c, pal);
}

function drawVerse(ctx: Ctx, W: number, H: number, c: PosterContent, pal: LuxuryThemePalette, frame: ScenicFrameMeta | undefined, img: PosterLayoutImages) {
  // An invitation has names, a date and a place to show: that is the "bold" arrangement.
  if (c.couple) {
    drawBold(ctx, W, H, c, pal, frame, img);
    return;
  }
  backdrop(ctx, W, H, pal, frame);
  bigHeader(ctx, W, c, img);
  const cx = W / 2;
  const top = 250;
  solidCard(ctx, pal, 40, top, W - 80, 1176 - top, 40);
  ctx.strokeStyle = pal.goldSoft;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(58, top + 18, W - 116, 1176 - top - 36, 28);
  ctx.stroke();
  drawFlowerBlossom(ctx, cx, top, 34, 10, pal.floralPrimary, pal.goldMain);
  const inner = W - 200;
  const named = c.sender.custom || Boolean(img.sender);
  const last = named ? 1086 : 1138;

  // "Daily Gita verse" without a greeting (no kicker) shows the whole verse, like the Panchang day does
  const wholeVerse = c.kind === 'panchang' || (c.occasion === 'gita_suvichar' && !c.kicker);
  if (c.verse && !c.recipientName && wholeVerse) {
    bigLine(ctx, c.verse.title, cx, top + 100, '900', 44, 32, SANS, pal.inkAccent, inner);
    // Both texts together sit in the middle of the space between the title and the date
    const from = top + 124;
    const room = last - 64 - from;
    const sa = fitBlock(ctx, c.verse.sanskrit, '900', SERIF, 66, 36, inner, room * 0.5, 1.5);
    const saH = sa.lines.length * sa.lh;
    const me = fitBlock(ctx, c.verse.meaning, '600', SERIF, 50, 28, inner, room - saH - 64, 1.42);
    const spare = Math.max(0, room - saH - 64 - me.lines.length * me.lh);
    let y = drawBlock(ctx, c.verse.sanskrit, cx, from + spare / 2, '900', SERIF, 66, 36, pal.inkPrimary, inner, room * 0.5, 1.5);
    ctx.fillStyle = pal.goldMain;
    ctx.fillRect(cx - 80, y + 24, 160, 4);
    y += 52;
    drawBlock(ctx, c.verse.meaning, cx, y, '600', SERIF, 50, 28, pal.inkSecondary, inner, room - saH - 64, 1.42);
  } else {
    const body = c.verse && c.verse.meaning ? `${c.verse.meaning}\n— ${c.verse.title}` : c.blessing;
    greetingBody(ctx, c, pal, cx, top + 50, last - 58 - eventBlock(ctx, c, pal, cx, last - 48, 34, inner), inner, body);
  }
  bigLine(ctx, `${c.dateText} · ${c.tithi}`, cx, last, 'bold', 32, 26, SANS, pal.inkAccent, inner);
  bigSender(ctx, c, pal, img, cx, 1140, inner - 40);
  bigFooter(ctx, W, c, pal);
}

// ── 1. MANDALA ─────────────────────────────────────────────────────────────

function drawMandala(ctx: Ctx, W: number, H: number, c: PosterContent, pal: LuxuryThemePalette, frame: ScenicFrameMeta | undefined, img: PosterLayoutImages) {
  backdrop(ctx, W, H, pal, frame);
  const cx = W / 2;
  const cy = 560;
  const R = 455;
  const light = pal.isLightPaper;

  // Petal border, gold rings and the disc.
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 30;
  ctx.fillStyle = pal.cardFill;
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  for (let i = 0; i < 40; i++) {
    const a = (i * Math.PI * 2) / 40;
    ctx.save();
    ctx.translate(cx + Math.cos(a) * (R + 14), cy + Math.sin(a) * (R + 14));
    ctx.rotate(a);
    ctx.fillStyle = i % 2 ? pal.floralPrimary : pal.goldMain;
    ctx.beginPath();
    ctx.ellipse(0, 0, 26, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = pal.cardFill;
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = pal.goldMain;
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.strokeStyle = pal.goldSoft;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, R - 22, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = pal.goldMain;
  for (let i = 0; i < 72; i++) {
    const a = (i * Math.PI * 2) / 72;
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * (R - 36), cy + Math.sin(a) * (R - 36), 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
  // Faint mandala inside, behind the words.
  ctx.save();
  ctx.globalAlpha = light ? 0.07 : 0.09;
  drawRangoliMandala(ctx, cx, cy, 300, [pal.goldMain, pal.goldMain, pal.goldMain, pal.goldMain], 0.2);
  ctx.restore();

  // Crest: the logo rests on the rim, so the whole disc is free for the words
  if (img.logo) circleImage(ctx, img.logo, cx, cy - R + 62, 42, pal.goldMain, 3);
  bigLine(ctx, c.appName, cx, cy - R + 142, '900', 30, 24, SANS, pal.inkAccent, 420);
  drawPosterBody(ctx, c, pal, { cx, w: c.kind === 'panchang' ? 660 : 640, from: 272, to: 884 }, img, { verse: false });

  // Ribbon under the medallion: the sender, else the verse, else the place.
  const rx = 150;
  const rw = W - 300;
  const ry = 1030;
  const rh = 118;
  ctx.save();
  ctx.fillStyle = pal.goldMain;
  for (const side of [-1, 1]) {
    const ex = side < 0 ? rx : rx + rw;
    ctx.beginPath();
    ctx.moveTo(ex, ry + 14);
    ctx.lineTo(ex + side * 56, ry + 14);
    ctx.lineTo(ex + side * 34, ry + rh / 2 + 7);
    ctx.lineTo(ex + side * 56, ry + rh);
    ctx.lineTo(ex, ry + rh);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = pal.cardFill;
  ctx.beginPath();
  ctx.roundRect(rx, ry, rw, rh, 16);
  ctx.fill();
  ctx.fill();
  ctx.strokeStyle = pal.goldMain;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.restore();
  if (c.sender.custom || img.sender) {
    let tx = W / 2;
    let tw = rw - 40;
    let align: CanvasTextAlign = 'center';
    if (img.sender) {
      circleImage(ctx, img.sender, rx + 62, ry + rh / 2, 40, pal.goldMain, 3);
      tx = rx + 120;
      tw = rw - 140;
      align = 'left';
    }
    bigLine(ctx, `${c.sender.kicker}: ${c.sender.title}`, tx, ry + 54, '900', 36, 26, SERIF, pal.inkPrimary, tw, align);
    bigLine(ctx, c.sender.sub, tx, ry + 94, 'bold', 27, 24, SANS, pal.inkSecondary, tw, align);
  } else if (c.kind === 'panchang' && c.verse) {
    const b = fitBlock(ctx, verseLine(c), '600', SERIF, 30, 22, rw - 36, rh - 16, 1.26);
    drawBlock(ctx, verseLine(c), W / 2, ry + (rh - b.lines.length * b.lh) / 2 - 2, '600', SERIF, 30, 22, pal.inkPrimary, rw - 36, rh - 16, 1.26);
  } else {
    bigLine(ctx, c.mantra, W / 2, ry + 52, '900', 32, 25, SERIF, pal.inkPrimary, rw - 40);
    bigLine(ctx, c.locText, W / 2, ry + 94, 'bold', 28, 24, SANS, pal.inkSecondary, rw - 40);
  }

  footerBand(ctx, c, pal, { x: 78, y: 1166, w: W - 156, h: 124, r: 22 });
}

// ── 2. PATRA (scroll) ──────────────────────────────────────────────────────

const P_INK = '#3B2614';
const P_MAROON = '#8B1E1E';
const P_MUTED = '#6F5134';
const P_GOLD = '#A16207';

function scrollRod(ctx: Ctx, x0: number, x1: number, y: number) {
  const g = ctx.createLinearGradient(0, y - 20, 0, y + 20);
  g.addColorStop(0, '#5b210b');
  g.addColorStop(0.45, '#c2410c');
  g.addColorStop(1, '#4a1a08');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.roundRect(x0, y - 20, x1 - x0, 40, 20);
  ctx.fill();
  for (const kx of [x0 - 6, x1 + 6]) {
    const k = ctx.createRadialGradient(kx - 8, y - 8, 3, kx, y, 28);
    k.addColorStop(0, '#fef3c7');
    k.addColorStop(0.5, '#f59e0b');
    k.addColorStop(1, '#92400e');
    ctx.fillStyle = k;
    ctx.beginPath();
    ctx.arc(kx, y, 27, 0, Math.PI * 2);
    ctx.fill();
  }
}

function inkDivider(ctx: Ctx, cx: number, y: number, half: number) {
  ctx.save();
  ctx.strokeStyle = P_GOLD;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(cx - half, y);
  ctx.lineTo(cx - 18, y);
  ctx.moveTo(cx + 18, y);
  ctx.lineTo(cx + half, y);
  ctx.stroke();
  ctx.fillStyle = P_MAROON;
  ctx.beginPath();
  ctx.moveTo(cx, y - 9);
  ctx.lineTo(cx + 9, y);
  ctx.lineTo(cx, y + 9);
  ctx.lineTo(cx - 9, y);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawPatra(ctx: Ctx, W: number, H: number, c: PosterContent, pal: LuxuryThemePalette, frame: ScenicFrameMeta | undefined, img: PosterLayoutImages) {
  backdrop(ctx, W, H, pal, frame);
  const px = 120;
  const pw = W - 240;
  const py = 132;
  const ph = 960;
  const cx = W / 2;

  // Paper with soft edges and a shadow.
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = 34;
  ctx.shadowOffsetY = 10;
  const paper = ctx.createLinearGradient(0, py, 0, py + ph);
  paper.addColorStop(0, '#FFF8E7');
  paper.addColorStop(1, '#F3E0BC');
  ctx.fillStyle = paper;
  ctx.fillRect(px, py, pw, ph);
  ctx.restore();
  for (const [x0, x1] of [
    [px, px + 46],
    [px + pw, px + pw - 46],
  ]) {
    const e = ctx.createLinearGradient(x0, 0, x1, 0);
    e.addColorStop(0, 'rgba(120, 72, 20, 0.22)');
    e.addColorStop(1, 'rgba(120, 72, 20, 0)');
    ctx.fillStyle = e;
    ctx.fillRect(Math.min(x0, x1), py, 46, ph);
  }
  ctx.strokeStyle = 'rgba(161, 98, 7, 0.45)';
  ctx.lineWidth = 2;
  ctx.strokeRect(px + 22, py + 30, pw - 44, ph - 60);
  scrollRod(ctx, px - 30, px + pw + 30, py);
  scrollRod(ctx, px - 30, px + pw + 30, py + ph);

  if (img.logo) circleImage(ctx, img.logo, cx, 212, 36, P_GOLD, 3);
  bigLine(ctx, c.appName, cx, 292, '900', 34, 26, SERIF, P_MAROON, pw - 100);
  inkDivider(ctx, cx, 322, 220);
  const ink: Ink = { isLightPaper: true, goldMain: P_GOLD, inkPrimary: P_INK, inkSecondary: P_MUTED, inkAccent: P_MAROON };
  drawPosterBody(ctx, c, ink, { cx, w: pw - 120, from: 348, to: 976 }, img);

  // Letter-style signature and a wax seal.
  bigLine(ctx, `— ${c.sender.title}`, px + pw - 60, 1030, `${slant(c)}900`, 34, 26, SERIF, P_MAROON, pw - 240, 'right');
  bigLine(ctx, c.sender.sub, px + pw - 60, 1064, 'bold', 26, 24, SANS, P_MUTED, pw - 240, 'right');
  const sx = px + 92;
  const sy = 1036;
  ctx.save();
  ctx.fillStyle = '#9f1239';
  ctx.beginPath();
  for (let i = 0; i <= 24; i++) {
    const a = (i * Math.PI * 2) / 24;
    const rr = 44 + (i % 2 ? 3 : -2);
    const xx = sx + Math.cos(a) * rr;
    const yy = sy + Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(xx, yy);
    else ctx.lineTo(xx, yy);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  if (img.sender) circleImage(ctx, img.sender, sx, sy, 30, '#fda4af', 2);
  else if (img.logo) circleImage(ctx, img.logo, sx, sy, 30, '#fda4af', 2);

  footerBand(ctx, c, pal, { x: 78, y: 1166, w: W - 156, h: 124, r: 22 });
}

// ── 3. MODERN ──────────────────────────────────────────────────────────────

function drawModern(ctx: Ctx, W: number, H: number, c: PosterContent, pal: LuxuryThemePalette, frame: ScenicFrameMeta | undefined, img: PosterLayoutImages) {
  backdrop(ctx, W, H, pal, frame);
  const light = pal.isLightPaper;
  const top = ctx.createLinearGradient(0, 0, 0, 280);
  top.addColorStop(0, 'rgba(0,0,0,0.6)');
  top.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = top;
  ctx.fillRect(0, 0, W, 280);
  if (img.logo) circleImage(ctx, img.logo, 96, 100, 34, '#ffffff', 3);
  bigLine(ctx, c.appName, 148, 94, '900', 38, 28, SANS, '#ffffff', W - 220, 'left');
  bigLine(ctx, c.mantra, 148, 132, 'bold', 26, 24, SANS, 'rgba(255,255,255,0.9)', W - 220, 'left');

  // Diagonal panel.
  const yL = 560;
  const yR = 440;
  const panel = () => {
    ctx.beginPath();
    ctx.moveTo(0, yL);
    ctx.lineTo(W, yR);
    ctx.lineTo(W, H);
    ctx.lineTo(0, H);
    ctx.closePath();
  };
  ctx.fillStyle = light ? '#FFFBF3' : '#0F1324';
  panel();
  ctx.fill();
  ctx.fillStyle = pal.cardFill;
  panel();
  ctx.fill();
  ctx.strokeStyle = pal.goldMain;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(0, yL);
  ctx.lineTo(W, yR);
  ctx.stroke();

  const x = 72;
  const maxW = W - 144;
  const photo = img.recipient || (c.kind !== 'panchang' ? img.sender : null);
  if (photo && c.kind !== 'panchang') {
    circleImage(ctx, photo, W - 210, 450, 128, '#ffffff', 8);
    ctx.strokeStyle = pal.goldMain;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(W - 210, 450, 142, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (c.kind === 'panchang') {
    ctx.font = `900 200px ${SANS}`;
    ctx.fillStyle = pal.inkAccent;
    ctx.textAlign = 'left';
    ctx.fillText(c.date.day, x - 6, 766);
    const dw = ctx.measureText(c.date.day).width;
    const sx = x + dw + 30;
    bigLine(ctx, c.date.weekday, sx, 678, '900', 58, 38, SANS, pal.inkPrimary, W - sx - 60, 'left');
    bigLine(ctx, `${c.date.month} ${c.date.year}`, sx, 746, 'bold', 46, 32, SANS, pal.inkSecondary, W - sx - 60, 'left');
    bigLine(ctx, c.tithi, x, 852, '900', 66, 42, SERIF, pal.inkAccent, maxW, 'left');
    bigLine(ctx, `${c.pakshaLine} · ${c.locText}`, x, 898, 'bold', 30, 24, SANS, pal.inkSecondary, maxW, 'left');
    const cells: PosterRow[] = [{ label: c.rows[1]?.label ?? '', value: c.nakshatra, tone: 'plain' as PosterRowTone }, ...c.rows.slice(2)].slice(0, 4);
    const colW = (maxW - 30) / 2;
    cells.forEach((row, i) => {
      const cxl = x + (i % 2) * (colW + 30);
      const cy = 960 + Math.floor(i / 2) * 116;
      ctx.fillStyle = pal.goldMain;
      ctx.fillRect(cxl, cy - 24, 5, 92);
      bigLine(ctx, row.label, cxl + 20, cy, 'bold', 28, 24, SANS, pal.inkSecondary, colW - 26, 'left');
      drawBlock(ctx, row.value, cxl + 20, cy + 6, '900', SANS, 36, 25, toneColor(row.tone, light, pal.inkPrimary), colW - 26, 72, 1.14, 'left');
    });
  } else if (c.kind === 'couple' && c.couple) {
    const cp = c.couple;
    if (!photo) {
      // No photo: a gold monogram seal sits on the diagonal instead.
      const mx = W - 220;
      const my = 450;
      const R = 116;
      ctx.save();
      ctx.fillStyle = light ? '#FFF7E6' : '#1A1F38';
      ctx.beginPath();
      ctx.arc(mx, my, R, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = pal.goldMain;
      ctx.lineWidth = 6;
      ctx.stroke();
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(mx, my, R - 14, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = pal.goldMain;
      for (let k = 0; k < 40; k++) {
        const a = (k / 40) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(mx + Math.cos(a) * (R + 16), my + Math.sin(a) * (R + 16), k % 2 ? 2.2 : 3.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      text(ctx, `${firstLetter(cp.p1)} & ${firstLetter(cp.p2)}`, mx, my + 20, `900 60px ${SERIF}`, pal.inkAccent, 2 * R - 44);
    }
    const it = slant(c);
    bigLine(ctx, cp.intro, x, 636, '900', 42, 26, SANS, pal.inkSecondary, W - 440, 'left');
    bigLine(ctx, cp.p1, x, 734, `${it}900`, 82, 46, SERIF, pal.inkAccent, maxW, 'left');
    bigLine(ctx, '&', x, 796, 'italic 900', 52, 52, SERIF, pal.goldMain, 80, 'left');
    bigLine(ctx, cp.p2, x, 880, `${it}900`, 82, 46, SERIF, pal.inkAccent, maxW, 'left');
    let y = 900;
    if (cp.parents) y = drawBlock(ctx, cp.parents, x, y, '600', SANS, 29, 24, pal.inkSecondary, maxW, 72, 1.25, 'left') + 6;
    bigLine(ctx, `${c.date.day} ${c.date.month} ${c.date.year} · ${c.date.weekday}`, x, y + 44, '900', 42, 30, SANS, pal.inkPrimary, maxW, 'left');
    y += 62;
    ctx.fillStyle = pal.goldMain;
    ctx.fillRect(x, y + 8, 6, 1104 - y - 8);
    drawBlock(ctx, c.eventLine || c.blessing, x + 24, y, `${c.eventLine ? '' : it}600`, SERIF, 42, 27, pal.inkPrimary, maxW - 24, 1104 - y, 1.34, 'left');
  } else {
    // Title beside the photo, the wish under it at the full width: as large as they fit
    const it = slant(c);
    const titleW = photo ? W - 440 : maxW;
    let y = 610;
    if (c.kicker && !photo) {
      bigLine(ctx, c.kicker, x, y + 26, '900', 32, 26, SANS, pal.inkSecondary, titleW, 'left');
      y += 40;
    }
    y = drawBlock(ctx, c.title, x, y, '900', SERIF, 84, 44, pal.inkAccent, titleW, photo ? 200 : 210, 1.22, 'left');
    if (c.recipientName) {
      bigLine(ctx, c.recipientName, x, y + 52, `${it}900`, 60, 40, SERIF, pal.inkPrimary, maxW, 'left');
      y += 74;
    }
    const last = 1100;
    bigLine(ctx, `${c.dateText} · ${c.tithi}`, x, last, 'bold', 31, 24, SANS, pal.inkSecondary, maxW, 'left');
    const end = last - 50 - eventBlock(ctx, c, pal, x, last - 50, 34, maxW, 'left');
    y += 26;
    const wish = fitBlock(ctx, c.blessing, `${it}600`, SERIF, 54, 28, maxW - 26, end - y, 1.38);
    const h = wish.lines.length * wish.lh;
    y += Math.max(0, end - y - h) / 3;
    ctx.fillStyle = pal.goldMain;
    ctx.fillRect(x, y + 8, 6, h);
    drawBlock(ctx, c.blessing, x + 26, y, `${it}600`, SERIF, 54, 28, pal.inkPrimary, maxW - 26, end - y, 1.38, 'left');
  }

  if (c.kind !== 'panchang') {
    bigLine(ctx, `— ${c.sender.title} · ${c.sender.sub}`, W - 72, 1152, 'bold', 30, 24, SANS, pal.inkAccent, maxW, 'right');
  }
  footerBand(ctx, c, pal, { x: 0, y: 1180, w: W, h: H - 1180, r: 0 }, 108);
}

// ── 4. TORAN ───────────────────────────────────────────────────────────────

function marigold(ctx: Ctx, x: number, y: number, r: number, i: number) {
  drawFlowerBlossom(ctx, x, y, r, 10, i % 2 ? '#fbbf24' : '#f97316', '#b45309', i * 0.5);
}

function drawToran(ctx: Ctx, W: number, H: number, c: PosterContent, pal: LuxuryThemePalette, frame: ScenicFrameMeta | undefined, img: PosterLayoutImages) {
  backdrop(ctx, W, H, pal, frame);
  const card = { x: 64, y: 212, w: W - 128, h: 930 };
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 26;
  ctx.fillStyle = pal.cardFill;
  ctx.beginPath();
  ctx.roundRect(card.x, card.y, card.w, card.h, 36);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = pal.cardFill;
  ctx.beginPath();
  ctx.roundRect(card.x, card.y, card.w, card.h, 36);
  ctx.fill();
  ctx.strokeStyle = pal.goldMain;
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.strokeStyle = pal.goldSoft;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(card.x + 14, card.y + 14, card.w - 28, card.h - 28, 26);
  ctx.stroke();
  const rc: [string, string, string, string] = [pal.floralPrimary, pal.goldMain, pal.floralSecondary, '#fff7ed'];
  for (const [rxx, ryy] of [
    [card.x + 10, card.y + 10],
    [card.x + card.w - 10, card.y + 10],
    [card.x + 10, card.y + card.h - 10],
    [card.x + card.w - 10, card.y + card.h - 10],
  ]) {
    drawRangoliMandala(ctx, rxx, ryy, 40, rc, 0.3);
  }

  // Marigold swags with hanging strands across the top.
  drawLeafToran(ctx, W, H, 0, false);
  const anchors = [0, W / 3, (2 * W) / 3, W];
  for (let s = 0; s < 3; s++) {
    const x0 = anchors[s];
    const x1 = anchors[s + 1];
    for (let k = 0; k <= 10; k++) {
      const u = k / 10;
      const xx = x0 + (x1 - x0) * u;
      const yy = 112 + 70 * 4 * u * (1 - u);
      marigold(ctx, xx, yy, 17, k + s);
    }
  }
  for (let a = 1; a < 3; a++) {
    for (let k = 0; k < 4; k++) marigold(ctx, anchors[a], 136 + k * 30, 14, k);
    ctx.fillStyle = '#15803d';
    ctx.beginPath();
    ctx.moveTo(anchors[a], 248);
    ctx.quadraticCurveTo(anchors[a] + 14, 270, anchors[a], 296);
    ctx.quadraticCurveTo(anchors[a] - 14, 270, anchors[a], 248);
    ctx.fill();
  }

  const cx = W / 2;
  if (img.logo) circleImage(ctx, img.logo, cx, 284, 38, pal.goldMain, 3);
  bigLine(ctx, c.appName, cx, 366, '900', 34, 26, SERIF, pal.inkAccent, card.w - 200);
  for (let i = -4; i <= 4; i++) {
    ctx.fillStyle = i % 2 ? pal.goldMain : pal.floralPrimary;
    ctx.beginPath();
    ctx.arc(cx + i * 22, 392, i === 0 ? 6 : 4, 0, Math.PI * 2);
    ctx.fill();
  }
  drawPosterBody(ctx, c, pal, { cx, w: card.w - 130, from: 408, to: 1030 }, img);

  // Diyas at the card's foot, the sender between them.
  drawDiyaLamp(ctx, card.x + 72, card.y + card.h - 34, 22, 0, false, 0);
  drawDiyaLamp(ctx, card.x + card.w - 72, card.y + card.h - 34, 22, 0, false, 1.3);
  const sLine = c.sender.custom ? `${c.sender.kicker}: ${c.sender.title}` : c.sender.title;
  bigLine(ctx, sLine, cx, card.y + card.h - 58, '900', 32, 25, SERIF, pal.inkPrimary, card.w - 240);
  bigLine(ctx, c.sender.sub, cx, card.y + card.h - 26, 'bold', 25, 24, SANS, pal.inkSecondary, card.w - 240);

  footerBand(ctx, c, pal, { x: 78, y: 1166, w: W - 156, h: 124, r: 22 });
}

/** The words of the classic palace arch: the same large letters, between the arch's crest and the footer. */
export function drawClassicBody(ctx: Ctx, W: number, c: PosterContent, pal: LuxuryThemePalette, img: PosterLayoutImages, box: { margin: number; from: number }) {
  ctx.save();
  ctx.textBaseline = 'alphabetic';
  const w = W - box.margin * 2;
  const named = c.sender.custom || Boolean(img.sender);
  const to = named ? 1016 : 1140;
  drawPosterBody(ctx, c, pal, { cx: W / 2, w, from: box.from, to }, img);
  if (named) {
    ctx.fillStyle = pal.cardFill;
    ctx.strokeStyle = pal.goldMain;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(box.margin, 1034, w, 112, 22);
    ctx.fill();
    ctx.stroke();
    if (img.sender) circleImage(ctx, img.sender, box.margin + 66, 1090, 44, pal.goldMain, 3);
    const x = img.sender ? box.margin + 130 : W / 2;
    const tw = img.sender ? w - 150 : w - 40;
    const align: CanvasTextAlign = img.sender ? 'left' : 'center';
    bigLine(ctx, `${c.sender.kicker}: ${c.sender.title}`, x, 1084, '900', 36, 26, SERIF, pal.inkPrimary, tw, align);
    bigLine(ctx, c.sender.sub, x, 1124, 'bold', 27, 24, SANS, pal.inkSecondary, tw, align);
  }
  ctx.restore();
}

/** Draws a whole poster in one of the extra layouts (not 'classic'). */
export function drawPosterLayout(
  ctx: Ctx,
  W: number,
  H: number,
  layout: Exclude<PosterLayoutId, 'classic'>,
  content: PosterContent,
  pal: LuxuryThemePalette,
  frame: ScenicFrameMeta | undefined,
  images: PosterLayoutImages
): void {
  ctx.save();
  ctx.textBaseline = 'alphabetic';
  if (isPlusLayout(layout)) drawPosterLayoutPlus(ctx, W, H, layout, content, pal, frame, images);
  else if (layout === 'bold') drawBold(ctx, W, H, content, pal, frame, images);
  else if (layout === 'verse') drawVerse(ctx, W, H, content, pal, frame, images);
  else if (layout === 'mandala') drawMandala(ctx, W, H, content, pal, frame, images);
  else if (layout === 'patra') drawPatra(ctx, W, H, content, pal, frame, images);
  else if (layout === 'modern') drawModern(ctx, W, H, content, pal, frame, images);
  else drawToran(ctx, W, H, content, pal, frame, images);
  ctx.restore();
}
