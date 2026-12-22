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

/** First letter of a name as the reader sees it (keeps Odia/Devanagari
 *  vowel signs and conjuncts together, e.g. "श्री" → "श्री", not "श"). */
export function firstLetter(name: string): string {
  const chars = Array.from((name || '').trim());
  if (!chars.length) return '';
  let out = chars[0];
  let i = 1;
  while (i < chars.length && /[\p{M}‌‍]/u.test(chars[i])) {
    const mark = chars[i];
    out += mark;
    i += 1;
    // A virama joins the next consonant into the same letter (क्ष, श्री, ଶ୍ରୀ).
    if (/[्্੍્୍்్್്]/.test(mark) && i < chars.length) {
      out += chars[i];
      i += 1;
    }
  }
  return out;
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

/** Wrapped lines; returns the y after the last line. */
function para(
  ctx: Ctx,
  s: string,
  x: number,
  y: number,
  font: string,
  color: string,
  maxW: number,
  lh: number,
  maxLines: number,
  align: CanvasTextAlign = 'center'
): number {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  // Smaller letters before a cut word: shrink until every word fits in maxLines (to 70 %)
  const m = /(\d+(?:\.\d+)?)px/.exec(ctx.font);
  if (m) {
    const base = parseFloat(m[1]);
    let px = base;
    while (px > base * 0.7 && wrap(ctx, s, maxW, 99).length > maxLines) {
      px -= 1;
      ctx.font = ctx.font.replace(/(\d+(?:\.\d+)?)px/, `${px}px`);
    }
  }
  const lines = wrap(ctx, s, maxW, maxLines);
  lines.forEach((ln, i) => ctx.fillText(ln, x, y + i * lh));
  return y + lines.length * lh;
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
  text(ctx, c.footer.title, tx, box.y + box.h / 2 - 6, `900 25px ${SANS}`, pal.footerInk, tw, 'left');
  text(ctx, c.footer.sub, tx, box.y + box.h / 2 + 30, `bold 19px ${SANS}`, pal.footerInk, tw, 'left');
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

/** Rows worth a small tile: everything except the tithi (shown big already). */
function detailRows(c: PosterContent, max: number): PosterRow[] {
  return c.rows.filter((r, i) => i !== 0).slice(0, max);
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

function drawBlock(ctx: Ctx, s: string, x: number, y: number, weight: string, family: string, size: number, min: number, color: string, maxW: number, maxH: number, lead = 1.45): number {
  const b = fitBlock(ctx, s, weight, family, size, min, maxW, maxH, lead);
  ctx.font = `${weight} ${b.px}px ${family}`;
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  b.lines.forEach((ln, i) => ctx.fillText(ln, x, y + b.px + i * b.lh));
  return y + b.lines.length * b.lh;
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

/** Names or title, a gold line and the wish: as large as they fit, in the middle of `from`…`to`. */
function greetingBody(ctx: Ctx, c: PosterContent, pal: LuxuryThemePalette, cx: number, from: number, to: number, inner: number, body: string) {
  const room = to - from;
  const couple = c.couple;
  const parents = couple?.parents ? fitBlock(ctx, couple.parents, '600', SANS, 32, 26, inner, 88, 1.3) : null;
  const title = couple ? null : fitBlock(ctx, c.title, '900', SERIF, 92, 46, inner, 260, 1.28);
  const headH = title ? title.lines.length * title.lh + (c.recipientName ? 88 : 0) : 306 + (parents ? parents.lines.length * parents.lh : 0);
  const gap = 64;
  const bodyMax = Math.max(60, room - headH - gap);
  const wish = fitBlock(ctx, body, 'italic 600', SERIF, 60, 28, inner, bodyMax, 1.4);
  let y = from + Math.max(0, room - headH - gap - wish.lines.length * wish.lh) / 2;
  if (couple) {
    bigLine(ctx, couple.intro, cx, y + 34, 'bold', 32, 26, SANS, pal.inkSecondary, inner);
    bigLine(ctx, couple.p1, cx, y + 130, 'italic 900', 84, 48, SERIF, pal.inkAccent, inner);
    bigLine(ctx, '&', cx, y + 194, 'italic 900', 52, 52, SERIF, pal.goldMain, inner);
    bigLine(ctx, couple.p2, cx, y + 280, 'italic 900', 84, 48, SERIF, pal.inkAccent, inner);
    if (couple.parents) drawBlock(ctx, couple.parents, cx, y + 306, '600', SANS, 32, 26, pal.inkSecondary, inner, 88, 1.3);
  } else {
    const end = drawBlock(ctx, c.title, cx, y, '900', SERIF, 92, 46, pal.inkAccent, inner, 260, 1.28);
    if (c.recipientName) bigLine(ctx, c.recipientName, cx, end + 60, 'italic 900', 60, 40, SERIF, pal.inkPrimary, inner);
  }
  y += headH;
  ctx.fillStyle = pal.goldMain;
  ctx.fillRect(cx - 80, y + 24, 160, 4);
  drawBlock(ctx, body, cx, y + gap, 'italic 600', SERIF, 60, 28, pal.inkPrimary, inner, bodyMax, 1.4);
}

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
      y = drawBlock(ctx, c.verse.meaning || c.verse.sanskrit, cx, y + 16, 'italic 600', SERIF, 36, 27, pal.inkPrimary, inner, c.sender.custom ? 128 : 164, 1.35);
      bigLine(ctx, c.verse.title, cx, y + 36, 'bold', 28, 26, SANS, pal.inkAccent, inner);
    }
    bigSender(ctx, c, pal, img, cx, 1150, inner);
  } else {
    const photo = img.recipient;
    const top = photo ? 470 : 400;
    solidCard(ctx, pal, 40, top, W - 80, 1176 - top, 40);
    if (photo) circleImage(ctx, photo, cx, 356, 168, pal.goldMain, 8);
    const last = c.sender.custom || img.sender ? 1100 : 1150;
    greetingBody(ctx, c, pal, cx, top + (photo ? 76 : 30), last - (c.eventLine ? 98 : 50), inner, c.blessing);
    if (c.eventLine) {
      bigLine(ctx, c.eventLine, cx, last - 48, '900', 36, 26, SANS, pal.inkAccent, inner);
    }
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
    greetingBody(ctx, c, pal, cx, top + 50, last - (c.eventLine ? 106 : 58), inner, body);
    if (c.eventLine) bigLine(ctx, c.eventLine, cx, last - 48, '900', 34, 26, SANS, pal.inkAccent, inner);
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

  const Rin = R - 48;
  const span = (y: number) => {
    const dy = Math.abs(y - cy);
    return dy >= Rin ? 120 : 2 * Math.sqrt(Rin * Rin - dy * dy) - 30;
  };

  // Crest
  if (img.logo) circleImage(ctx, img.logo, cx, 178, 32, pal.goldMain, 3);
  text(ctx, c.appName, cx, 250, `900 28px ${SERIF}`, pal.inkAccent, span(250));
  text(ctx, c.mantra, cx, 282, `bold 17px ${SANS}`, pal.inkSecondary, span(282));
  ctx.strokeStyle = pal.goldMain;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - 150, 304);
  ctx.lineTo(cx - 14, 304);
  ctx.moveTo(cx + 14, 304);
  ctx.lineTo(cx + 150, 304);
  ctx.stroke();
  drawFlowerBlossom(ctx, cx, 304, 10, 8, pal.floralPrimary, pal.goldMain);

  if (c.kind === 'panchang') {
    text(ctx, c.kicker ? `${c.date.weekday} · ${c.kicker}` : c.date.weekday, cx, 360, `bold 28px ${SANS}`, pal.inkSecondary, span(360));
    text(ctx, c.date.day, cx, 478, `900 130px ${SERIF}`, pal.inkAccent, 400);
    text(ctx, `${c.date.month} ${c.date.year}`, cx, 528, `bold 34px ${SERIF}`, pal.inkPrimary, span(528));
    text(ctx, c.tithi, cx, 584, `900 34px ${SERIF}`, pal.inkAccent, span(584));
    text(ctx, c.pakshaLine, cx, 620, `bold 22px ${SANS}`, pal.inkSecondary, span(620));
    const tiles = detailRows(c, 4);
    const tw = 320;
    const th = 78;
    tiles.forEach((row, i) => {
      const x = i % 2 === 0 ? cx - tw - 7 : cx + 7;
      const y = 650 + Math.floor(i / 2) * (th + 14);
      ctx.fillStyle = light ? 'rgba(255,255,255,0.6)' : 'rgba(255,255,255,0.08)';
      ctx.strokeStyle = pal.goldSoft;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(x, y, tw, th, 18);
      ctx.fill();
      ctx.stroke();
      text(ctx, row.label, x + tw / 2, y + 28, `bold 16px ${SANS}`, pal.inkSecondary, tw - 24);
      text(ctx, row.value, x + tw / 2, y + 60, `bold 21px ${SANS}`, toneColor(row.tone, light, pal.inkPrimary), tw - 24);
    });
    text(ctx, c.locText, cx, 868, `bold 20px ${SANS}`, pal.inkSecondary, span(868));
  } else if (c.kind === 'couple' && c.couple) {
    const cp = c.couple;
    if (img.recipient) {
      circleImage(ctx, img.recipient, cx, 402, 78, pal.goldMain, 5);
    } else {
      ctx.strokeStyle = pal.goldMain;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, 400, 62, 0, Math.PI * 2);
      ctx.stroke();
      text(ctx, `${firstLetter(cp.p1)} & ${firstLetter(cp.p2)}`, cx, 413, `900 32px ${SERIF}`, pal.inkAccent, 118);
    }
    text(ctx, cp.intro, cx, 512, `bold 19px ${SANS}`, pal.inkSecondary, span(512));
    text(ctx, cp.p1, cx, 572, `italic 900 50px ${SERIF}`, pal.inkPrimary, span(572));
    text(ctx, '&', cx, 616, `italic 900 36px ${SERIF}`, pal.goldMain, 80);
    text(ctx, cp.p2, cx, 668, `italic 900 50px ${SERIF}`, pal.inkPrimary, span(668));
    let y = 702;
    if (cp.parents) y = para(ctx, cp.parents, cx, y, `600 17px ${SANS}`, pal.inkSecondary, span(y + 20), 24, 2) + 6;
    text(ctx, c.date.day, cx, y + 70, `900 70px ${SERIF}`, pal.inkAccent, 200);
    text(ctx, c.date.month, cx - 150, y + 52, `bold 26px ${SERIF}`, pal.inkPrimary, 150);
    text(ctx, c.date.weekday, cx + 150, y + 52, `bold 26px ${SERIF}`, pal.inkPrimary, 150);
    const line2 = c.eventLine || `${c.tithi} · ${c.date.year}`;
    text(ctx, line2, cx, y + 118, `bold 21px ${SANS}`, pal.inkSecondary, span(y + 118));
  } else {
    let y = 350;
    if (img.recipient) {
      circleImage(ctx, img.recipient, cx, 420, 90, pal.goldMain, 5);
      y = 560;
    } else if (c.kicker) {
      text(ctx, c.kicker, cx, 372, `bold 24px ${SANS}`, pal.inkAccent, span(372));
      y = 440;
    } else {
      y = 420;
    }
    y = para(ctx, c.title, cx, y, `900 46px ${SERIF}`, pal.inkAccent, span(y) - 20, 56, img.recipient ? 2 : 3);
    if (c.recipientName) {
      text(ctx, c.recipientName, cx, y + 12, `italic 900 46px ${SERIF}`, pal.inkPrimary, span(y));
      y += 64;
    }
    text(ctx, `${c.dateText} · ${c.tithi}`, cx, y + 10, `bold 21px ${SANS}`, pal.inkSecondary, span(y + 10));
    y += 50;
    const lines = y > 760 ? 2 : 3;
    y = para(ctx, `“${c.blessing}”`, cx, y + 6, `italic 600 25px ${SERIF}`, pal.inkPrimary, span(y + 40) - 20, 36, lines);
    if (c.eventLine && y < 900) text(ctx, c.eventLine, cx, y + 16, `bold 21px ${SANS}`, pal.inkAccent, span(y + 16));
  }

  // Ribbon under the medallion: the sender, else the verse, else the place.
  const rx = 150;
  const rw = W - 300;
  const ry = 1036;
  const rh = 108;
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
    text(ctx, c.sender.kicker, tx, ry + 32, `bold 17px ${SANS}`, pal.inkAccent, tw, align);
    text(ctx, c.sender.title, tx, ry + 66, `900 28px ${SERIF}`, pal.inkPrimary, tw, align);
    text(ctx, c.sender.sub, tx, ry + 94, `bold 17px ${SANS}`, pal.inkSecondary, tw, align);
  } else if (c.verse) {
    text(ctx, c.verse.title, W / 2, ry + 30, `900 17px ${SANS}`, pal.inkAccent, rw - 40);
    text(ctx, c.verse.sanskrit, W / 2, ry + 64, `bold 22px ${SERIF}`, pal.inkPrimary, rw - 40);
    text(ctx, c.verse.meaning, W / 2, ry + 94, `italic 17px ${SERIF}`, pal.inkSecondary, rw - 40);
  } else {
    text(ctx, c.sender.title, W / 2, ry + 50, `900 26px ${SERIF}`, pal.inkPrimary, rw - 40);
    text(ctx, c.locText, W / 2, ry + 84, `bold 18px ${SANS}`, pal.inkSecondary, rw - 40);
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

  const tw = pw - 100;
  if (img.logo) circleImage(ctx, img.logo, cx, 210, 30, P_GOLD, 3);
  text(ctx, c.appName, cx, 278, `900 28px ${SERIF}`, P_MAROON, tw);
  text(ctx, c.mantra, cx, 306, `bold 17px ${SANS}`, P_MUTED, tw);
  inkDivider(ctx, cx, 330, 220);

  const bottomLimit = 990;
  let y = 372;
  if (c.kind === 'panchang') {
    if (c.kicker) {
      text(ctx, c.kicker, cx, y, `bold 20px ${SANS}`, P_GOLD, tw);
      y += 42;
    } else {
      y += 18;
    }
    text(ctx, c.title, cx, y, `900 42px ${SERIF}`, P_MAROON, tw);
    text(ctx, c.dateText, cx, y + 44, `bold 24px ${SERIF}`, P_INK, tw);
    text(ctx, c.locText, cx, y + 74, `bold 18px ${SANS}`, P_MUTED, tw);
    y += 124;
    const lx = px + 66;
    const rxv = px + pw - 66;
    c.rows.forEach((row) => {
      ctx.font = `bold 20px ${SANS}`;
      ctx.fillStyle = P_INK;
      ctx.textAlign = 'left';
      const label = fit(ctx, row.label, 260);
      ctx.fillText(label, lx, y);
      const lw = ctx.measureText(label).width;
      ctx.font = `bold 21px ${SANS}`;
      const val = fit(ctx, row.value, rxv - lx - lw - 60);
      const vw = ctx.measureText(val).width;
      ctx.fillStyle = toneColor(row.tone, true, P_INK);
      ctx.textAlign = 'right';
      ctx.fillText(val, rxv, y);
      ctx.save();
      ctx.strokeStyle = 'rgba(111, 81, 52, 0.55)';
      ctx.setLineDash([2, 6]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(lx + lw + 12, y - 6);
      ctx.lineTo(rxv - vw - 12, y - 6);
      ctx.stroke();
      ctx.restore();
      y += 52;
    });
    if (c.verse && y < 860) {
      inkDivider(ctx, cx, y + 4, 150);
      text(ctx, c.verse.title, cx, y + 40, `bold 18px ${SANS}`, P_GOLD, tw);
      y = para(ctx, c.verse.sanskrit, cx, y + 76, `italic bold 23px ${SERIF}`, P_INK, tw - 40, 32, 2);
      if (c.verse.meaning && y < 950) para(ctx, `“${c.verse.meaning}”`, cx, y + 6, `italic 18px ${SERIF}`, P_MUTED, tw - 40, 26, y < 900 ? 2 : 1);
    }
  } else if (c.kind === 'couple' && c.couple) {
    const cp = c.couple;
    if (img.recipient) {
      circleImage(ctx, img.recipient, cx, y + 60, 72, P_GOLD, 4);
      y += 160;
    }
    text(ctx, cp.intro, cx, y, `bold 20px ${SANS}`, P_MUTED, tw);
    text(ctx, c.title, cx, y + 50, `italic 900 38px ${SERIF}`, P_MAROON, tw);
    text(ctx, cp.p1, cx, y + 120, `italic 900 52px ${SERIF}`, P_INK, tw);
    text(ctx, '&', cx, y + 168, `italic 900 38px ${SERIF}`, P_GOLD, 80);
    text(ctx, cp.p2, cx, y + 226, `italic 900 52px ${SERIF}`, P_INK, tw);
    y += 262;
    if (cp.parents) y = para(ctx, cp.parents, cx, y, `600 18px ${SANS}`, P_MUTED, tw, 26, 2) + 8;
    inkDivider(ctx, cx, y + 6, 160);
    text(ctx, `${c.date.day} ${c.date.month} ${c.date.year} · ${c.date.weekday}`, cx, y + 50, `900 28px ${SERIF}`, P_MAROON, tw);
    y += 84;
    if (c.eventLine) {
      text(ctx, c.eventLine, cx, y, `bold 21px ${SANS}`, P_INK, tw);
      y += 36;
    }
    if (y < 900) para(ctx, `“${c.blessing}”`, cx, y + 8, `italic 22px ${SERIF}`, P_MUTED, tw - 40, 32, 2);
  } else {
    if (img.recipient) {
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(cx, y + 76, 82, 96, 0, 0, Math.PI * 2);
      ctx.clip();
      const im = img.recipient;
      const s = Math.min(im.width || 1, im.height || 1);
      ctx.drawImage(im, ((im.width || s) - s) / 2, ((im.height || s) - s) / 2, s, s, cx - 96, y - 20, 192, 192);
      ctx.restore();
      ctx.strokeStyle = P_GOLD;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(cx, y + 76, 86, 100, 0, 0, Math.PI * 2);
      ctx.stroke();
      y += 214;
    } else if (c.kicker) {
      text(ctx, c.kicker, cx, y, `bold 21px ${SANS}`, P_GOLD, tw);
      y += 56;
    } else {
      y += 26;
    }
    y = para(ctx, c.title, cx, y, `900 44px ${SERIF}`, P_MAROON, tw, 54, 2);
    if (c.recipientName) {
      text(ctx, c.recipientName, cx, y + 10, `italic 900 42px ${SERIF}`, P_INK, tw);
      y += 60;
    }
    text(ctx, `${c.dateText} · ${c.tithi}`, cx, y + 8, `bold 20px ${SANS}`, P_MUTED, tw);
    y += 36;
    if (c.smartLine) {
      text(ctx, c.smartLine, cx, y + 6, `bold 17px ${SANS}`, P_GOLD, tw);
      y += 30;
    }
    inkDivider(ctx, cx, y + 10, 150);
    y = para(ctx, `“${c.blessing}”`, cx, y + 56, `italic 600 26px ${SERIF}`, P_INK, tw - 40, 38, y < 700 ? 4 : 3);
    if (c.eventLine) {
      text(ctx, c.eventLine, cx, y + 14, `bold 21px ${SANS}`, P_MAROON, tw);
      y += 44;
    }
    if (c.verse && y < 880) {
      text(ctx, c.verse.title, cx, y + 26, `bold 17px ${SANS}`, P_GOLD, tw);
      para(ctx, c.verse.sanskrit, cx, y + 58, `italic bold 21px ${SERIF}`, P_INK, tw - 40, 30, Math.min(2, Math.floor((bottomLimit - y - 58) / 30)));
    }
  }

  // Letter-style signature and a wax seal.
  text(ctx, `— ${c.sender.title}`, px + pw - 66, 1036, `italic 900 26px ${SERIF}`, P_MAROON, pw - 260, 'right');
  text(ctx, c.sender.sub, px + pw - 66, 1064, `bold 17px ${SANS}`, P_MUTED, pw - 260, 'right');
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
  text(ctx, c.appName, 148, 96, `900 30px ${SANS}`, '#ffffff', W - 220, 'left');
  text(ctx, c.mantra, 148, 130, `bold 18px ${SANS}`, 'rgba(255,255,255,0.88)', W - 220, 'left');

  // Diagonal panel.
  const yL = 620;
  const yR = 500;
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
    circleImage(ctx, photo, W - 210, 520, 128, '#ffffff', 8);
    ctx.strokeStyle = pal.goldMain;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(W - 210, 520, 142, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (c.kind === 'panchang') {
    text(ctx, [c.date.weekday, c.kicker].filter(Boolean).join(' · '), x, 680, `900 26px ${SANS}`, pal.inkAccent, maxW, 'left');
    ctx.font = `900 190px ${SANS}`;
    ctx.fillStyle = pal.inkAccent;
    ctx.textAlign = 'left';
    ctx.fillText(c.date.day, x - 6, 850);
    const dw = ctx.measureText(c.date.day).width;
    const sx = x + dw + 26;
    text(ctx, c.date.month, sx, 760, `900 46px ${SANS}`, pal.inkPrimary, W - sx - 60, 'left');
    text(ctx, c.date.year, sx, 806, `bold 32px ${SANS}`, pal.inkSecondary, W - sx - 60, 'left');
    text(ctx, c.title, sx, 846, `bold 20px ${SANS}`, pal.inkSecondary, W - sx - 60, 'left');
    text(ctx, c.tithi, x, 920, `900 40px ${SERIF}`, pal.inkPrimary, maxW, 'left');
    text(ctx, `${c.pakshaLine} · ${c.locText}`, x, 960, `bold 21px ${SANS}`, pal.inkSecondary, maxW, 'left');
    const cells = detailRows(c, 4);
    const colW = (maxW - 30) / 2;
    cells.forEach((row, i) => {
      const cxl = x + (i % 2) * (colW + 30);
      const cy = 1012 + Math.floor(i / 2) * 76;
      ctx.fillStyle = pal.goldMain;
      ctx.fillRect(cxl, cy - 18, 4, 56);
      text(ctx, row.label, cxl + 16, cy, `bold 17px ${SANS}`, pal.inkSecondary, colW - 20, 'left');
      text(ctx, row.value, cxl + 16, cy + 30, `bold 23px ${SANS}`, toneColor(row.tone, light, pal.inkPrimary), colW - 20, 'left');
    });
  } else if (c.kind === 'couple' && c.couple) {
    const cp = c.couple;
    if (!photo) {
      // No photo: a gold monogram seal sits on the diagonal instead.
      const mx = W - 220;
      const my = 520;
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
      text(ctx, `${firstLetter(cp.p1)} & ${firstLetter(cp.p2)}`, mx, my + 14, `900 52px ${SERIF}`, pal.inkAccent, 2 * R - 44);
      text(ctx, c.title, mx, my + 58, `bold 16px ${SANS}`, pal.inkSecondary, 2 * R - 56);
    }
    const nameW = W - 420;
    text(ctx, cp.intro, x, 690, `bold 20px ${SANS}`, pal.inkSecondary, nameW, 'left');
    text(ctx, cp.p1, x, 768, `italic 900 62px ${SERIF}`, pal.inkPrimary, maxW, 'left');
    text(ctx, '&', x, 822, `italic 900 44px ${SERIF}`, pal.goldMain, 60, 'left');
    text(ctx, cp.p2, x, 890, `italic 900 62px ${SERIF}`, pal.inkPrimary, maxW, 'left');
    let y = 930;
    if (cp.parents) y = para(ctx, cp.parents, x, y, `600 18px ${SANS}`, pal.inkSecondary, maxW, 26, 2, 'left') + 4;
    ctx.font = `900 110px ${SANS}`;
    ctx.fillStyle = pal.inkAccent;
    ctx.textAlign = 'left';
    ctx.fillText(c.date.day, x - 4, y + 100);
    const dw = ctx.measureText(c.date.day).width;
    text(ctx, `${c.date.month} ${c.date.year}`, x + dw + 22, y + 52, `900 32px ${SANS}`, pal.inkPrimary, maxW - dw - 30, 'left');
    text(ctx, c.date.weekday, x + dw + 22, y + 92, `bold 24px ${SANS}`, pal.inkSecondary, maxW - dw - 30, 'left');
    if (c.eventLine) {
      text(ctx, c.eventLine, x, y + 148, `bold 22px ${SANS}`, pal.inkAccent, maxW, 'left');
    } else if (c.blessing && y + 150 < 1110) {
      ctx.fillStyle = pal.goldMain;
      ctx.fillRect(x, y + 124, 5, 56);
      para(ctx, c.blessing, x + 20, y + 146, `italic 600 22px ${SERIF}`, pal.inkPrimary, maxW - 20, 30, y + 180 < 1110 ? 2 : 1, 'left');
    }
  } else {
    const titleW = photo ? W - 430 : maxW;
    let y = 690;
    if (c.kicker) {
      text(ctx, c.kicker, x, y, `900 24px ${SANS}`, pal.inkAccent, titleW, 'left');
      y += 54;
    } else {
      y += 30;
    }
    // Below the photo the title may use the full width again.
    y = para(ctx, c.title, x, y, `900 54px ${SANS}`, pal.inkPrimary, y > 690 && !photo ? maxW : titleW, 62, 3, 'left');
    if (c.recipientName) {
      text(ctx, c.recipientName, x, y + 8, `italic 900 46px ${SERIF}`, pal.inkAccent, maxW, 'left');
      y += 62;
    }
    text(ctx, `${c.dateText} · ${c.tithi}`, x, y + 6, `bold 22px ${SANS}`, pal.inkSecondary, maxW, 'left');
    y += 50;
    ctx.fillStyle = pal.goldMain;
    ctx.fillRect(x, y - 8, 6, 104);
    y = para(ctx, c.blessing, x + 24, y + 22, `italic 600 26px ${SERIF}`, pal.inkPrimary, maxW - 24, 36, 3, 'left');
    if (c.eventLine && y < 1100) text(ctx, c.eventLine, x, y + 20, `bold 22px ${SANS}`, pal.inkAccent, maxW, 'left');
  }

  if (c.kind !== 'panchang') {
    text(ctx, `— ${c.sender.title} · ${c.sender.sub}`, W - 72, 1150, `bold 21px ${SANS}`, pal.inkSecondary, maxW, 'right');
  }
  footerBand(ctx, c, pal, { x: 0, y: 1180, w: W, h: H - 1180, r: 0 }, 108);
}

// ── 4. TORAN ───────────────────────────────────────────────────────────────

function marigold(ctx: Ctx, x: number, y: number, r: number, i: number) {
  drawFlowerBlossom(ctx, x, y, r, 10, i % 2 ? '#fbbf24' : '#f97316', '#b45309', i * 0.5);
}

function drawToran(ctx: Ctx, W: number, H: number, c: PosterContent, pal: LuxuryThemePalette, frame: ScenicFrameMeta | undefined, img: PosterLayoutImages) {
  backdrop(ctx, W, H, pal, frame);
  const light = pal.isLightPaper;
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
  const tw = card.w - 140;
  if (img.logo) circleImage(ctx, img.logo, cx, 290, 36, pal.goldMain, 3);
  text(ctx, c.appName, cx, 362, `900 30px ${SERIF}`, pal.inkAccent, tw);
  text(ctx, c.mantra, cx, 392, `bold 18px ${SANS}`, pal.inkSecondary, tw);
  for (let i = -4; i <= 4; i++) {
    ctx.fillStyle = i % 2 ? pal.goldMain : pal.floralPrimary;
    ctx.beginPath();
    ctx.arc(cx + i * 22, 414, i === 0 ? 6 : 4, 0, Math.PI * 2);
    ctx.fill();
  }

  const pill = (s: string, y: number) => {
    ctx.font = `bold 24px ${SANS}`;
    const label = fit(ctx, s, tw - 60);
    const w = Math.min(tw, ctx.measureText(label).width + 60);
    ctx.fillStyle = pal.inkAccent;
    ctx.beginPath();
    ctx.roundRect(cx - w / 2, y - 36, w, 52, 26);
    ctx.fill();
    ctx.fillStyle = light ? '#ffffff' : '#1a1206';
    ctx.textAlign = 'center';
    ctx.fillText(label, cx, y);
  };

  let y = 460;
  if (c.kind === 'panchang') {
    if (c.kicker) {
      text(ctx, c.kicker, cx, y, `bold 22px ${SANS}`, pal.inkAccent, tw);
      y += 52;
    } else {
      y += 24;
    }
    text(ctx, `${c.date.day} ${c.date.month}`, cx, y + 18, `900 54px ${SERIF}`, pal.inkPrimary, tw);
    text(ctx, `${c.date.weekday} · ${c.date.year}`, cx, y + 56, `bold 24px ${SANS}`, pal.inkSecondary, tw);
    pill(`${c.tithi} · ${c.pakshaLine}`, y + 120);
    y += 176;
    const lx = card.x + 96;
    const rxv = card.x + card.w - 76;
    detailRows(c, 5).forEach((row) => {
      drawFlowerBlossom(ctx, lx - 22, y - 8, 9, 8, pal.floralPrimary, pal.goldMain);
      text(ctx, row.label, lx, y, `bold 20px ${SANS}`, pal.inkSecondary, 300, 'left');
      text(ctx, row.value, rxv, y, `bold 21px ${SANS}`, toneColor(row.tone, light, pal.inkPrimary), rxv - lx - 320, 'right');
      y += 50;
    });
    if (c.verse && y < 960) {
      const bx = card.x + 70;
      const bw = card.w - 140;
      ctx.save();
      ctx.strokeStyle = pal.goldSoft;
      ctx.setLineDash([8, 6]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(bx, y - 8, bw, 140, 20);
      ctx.stroke();
      ctx.restore();
      text(ctx, c.verse.title, cx, y + 24, `900 17px ${SANS}`, pal.inkAccent, bw - 40);
      const ny = para(ctx, c.verse.sanskrit, cx, y + 58, `bold 21px ${SERIF}`, pal.inkPrimary, bw - 40, 30, 2);
      if (c.verse.meaning) text(ctx, c.verse.meaning, cx, ny + 4, `italic 17px ${SERIF}`, pal.inkSecondary, bw - 40);
    }
  } else if (c.kind === 'couple' && c.couple) {
    const cp = c.couple;
    if (img.recipient) {
      circleImage(ctx, img.recipient, cx, y + 54, 72, pal.goldMain, 5);
      y += 150;
    }
    text(ctx, cp.intro, cx, y, `bold 20px ${SANS}`, pal.inkSecondary, tw);
    text(ctx, cp.p1, cx, y + 70, `italic 900 54px ${SERIF}`, pal.inkPrimary, tw);
    text(ctx, '&', cx, y + 118, `italic 900 38px ${SERIF}`, pal.goldMain, 80);
    text(ctx, cp.p2, cx, y + 178, `italic 900 54px ${SERIF}`, pal.inkPrimary, tw);
    y += 214;
    if (cp.parents) y = para(ctx, cp.parents, cx, y, `600 18px ${SANS}`, pal.inkSecondary, tw, 26, 2) + 10;
    pill(`${c.date.day} ${c.date.month} ${c.date.year} · ${c.date.weekday}`, y + 40);
    y += 90;
    if (c.eventLine) {
      text(ctx, c.eventLine, cx, y, `bold 22px ${SANS}`, pal.inkAccent, tw);
      y += 40;
    }
    if (y < 1000) para(ctx, `“${c.blessing}”`, cx, y + 6, `italic 22px ${SERIF}`, pal.inkPrimary, tw - 40, 32, 2);
  } else {
    if (img.recipient) {
      ctx.fillStyle = pal.goldMain;
      for (let i = 0; i < 16; i++) {
        const a = (i * Math.PI * 2) / 16;
        ctx.beginPath();
        ctx.arc(cx + Math.cos(a) * 100, y + 74 + Math.sin(a) * 100, 16, 0, Math.PI * 2);
        ctx.fill();
      }
      circleImage(ctx, img.recipient, cx, y + 74, 96, pal.floralSecondary, 4);
      y += 210;
    } else if (c.kicker) {
      text(ctx, c.kicker, cx, y, `bold 22px ${SANS}`, pal.inkAccent, tw);
      y += 64;
    } else {
      y += 40;
    }
    y = para(ctx, c.title, cx, y, `900 48px ${SERIF}`, pal.inkAccent, tw, 58, 2);
    if (c.recipientName) {
      text(ctx, c.recipientName, cx, y + 8, `italic 900 44px ${SERIF}`, pal.inkPrimary, tw);
      y += 62;
    }
    pill(`${c.dateText} · ${c.tithi}`, y + 30);
    y += 78;
    if (c.smartLine) {
      text(ctx, c.smartLine, cx, y, `bold 17px ${SANS}`, pal.inkAccent, tw);
      y += 34;
    }
    y = para(ctx, `“${c.blessing}”`, cx, y + 14, `italic 600 26px ${SERIF}`, pal.inkPrimary, tw - 30, 38, y < 820 ? 4 : 3);
    if (c.eventLine && y < 1040) {
      text(ctx, c.eventLine, cx, y + 16, `bold 22px ${SANS}`, pal.inkAccent, tw);
      y += 46;
    }
    if (c.verse && y < 960) {
      text(ctx, c.verse.title, cx, y + 24, `900 17px ${SANS}`, pal.inkAccent, tw);
      text(ctx, c.verse.sanskrit, cx, y + 56, `bold 21px ${SERIF}`, pal.inkPrimary, tw);
    }
  }

  // Diyas at the card's foot, the sender between them.
  drawDiyaLamp(ctx, card.x + 72, card.y + card.h - 34, 22, 0, false, 0);
  drawDiyaLamp(ctx, card.x + card.w - 72, card.y + card.h - 34, 22, 0, false, 1.3);
  const sLine = c.sender.custom ? `${c.sender.kicker}: ${c.sender.title}` : c.sender.title;
  text(ctx, sLine, cx, card.y + card.h - 56, `900 22px ${SERIF}`, pal.inkPrimary, card.w - 260);
  text(ctx, c.sender.sub, cx, card.y + card.h - 28, `bold 17px ${SANS}`, pal.inkSecondary, card.w - 260);

  footerBand(ctx, c, pal, { x: 78, y: 1166, w: W - 156, h: 124, r: 22 });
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
