// ============================================================================
//  DRAWING THE WEDDING CARD AND ITS VIDEO (Canvas 2D, on the phone, no server)
//  Card pages are 1080 × 1350 (4:5, the shape WhatsApp shows whole). The video is
//  720 × 1280 (9:16) in six scenes: doors open → names → date and Lagna → ceremonies →
//  venue → the guest's own name. Every word comes from the family's draft (vivahInvite.ts);
//  the toran, arch, temple tower, kolam and flowers are drawn here by the app.
// ============================================================================
import type { Language } from '../../localization/i18n';
import { generateQrMatrix } from '../qr/offlineQrGenerator';
import {
  CARD_WORDS,
  activeRituals,
  clockWords,
  dateWords,
  dearLine,
  digits,
  familyLines,
  guestLine,
  occasionTitle,
  pick,
  ritualDate,
  ritualLabel,
  ritualTime,
  RITUALS,
  venueMapUrl,
  type VivahInvite,
  type VivahPage,
} from './vivahInvite';
import { lookOf, type VivahLook } from './vivahLooks';

export const CARD_W = 1080;
export const CARD_H = 1350;
export const VIDEO_W = 720;
export const VIDEO_H = 1280;
export const VIDEO_SCENES = 6;

const SERIF = '"Noto Serif Devanagari", "Noto Serif Oriya", "Noto Serif", Georgia, serif';
const SANS = '"Noto Sans Devanagari", "Noto Sans Oriya", system-ui, sans-serif';
const APP_MARK = 'DivyaJyoti';
const DEAR = { or: 'ପ୍ରିୟ', hi: 'प्रिय', en: 'Dear' } as const;

type Ctx = CanvasRenderingContext2D;

// ── Small helpers ────────────────────────────────────────────────────────────

function vGrad(ctx: Ctx, y0: number, y1: number, stops: readonly string[]): CanvasGradient {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  stops.forEach((c, i) => g.addColorStop(stops.length === 1 ? 0 : i / (stops.length - 1), c));
  return g;
}

/** Sets the font at the largest size (max → min) that fits the width; returns that size. */
function fitFont(ctx: Ctx, text: string, maxW: number, max: number, min: number, weight: string, family: string, style = ''): number {
  let size = max;
  for (; size > min; size -= 2) {
    ctx.font = `${style} ${weight} ${size}px ${family}`.trim();
    if (ctx.measureText(text).width <= maxW) return size;
  }
  ctx.font = `${style} ${weight} ${min}px ${family}`.trim();
  return min;
}

/** Cuts a text that still does not fit at the smallest size, ending it with "…". */
function clip(ctx: Ctx, text: string, maxW: number): string {
  if (ctx.measureText(text).width <= maxW) return text;
  const chars = Array.from(text);
  while (chars.length > 1 && ctx.measureText(`${chars.join('')}…`).width > maxW) chars.pop();
  return `${chars.join('')}…`;
}

function center(ctx: Ctx, text: string, x: number, y: number, maxW: number, max: number, min: number, weight: string, family: string, color: string, style = ''): number {
  if (!text) return 0;
  const size = fitFont(ctx, text, maxW, max, min, weight, family, style);
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(clip(ctx, text, maxW), x, y);
  return size;
}

/** Splits words into lines no wider than maxW at the current font. */
function wrap(ctx: Ctx, text: string, maxW: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width <= maxW || !line) line = test;
    else {
      lines.push(line);
      line = w;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function roundRect(ctx: Ctx, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** First letter of a label (keeps a vowel sign with its consonant). */
function firstLetter(text: string): string {
  const seg = (Intl as unknown as { Segmenter?: new (l?: string, o?: { granularity: string }) => { segment: (s: string) => Iterable<{ segment: string }> } }).Segmenter;
  if (seg) {
    for (const s of new seg(undefined, { granularity: 'grapheme' }).segment(text)) return s.segment;
  }
  return Array.from(text)[0] || '';
}

function drawPhoto(ctx: Ctx, img: CanvasImageSource & { width: number; height: number }, cx: number, cy: number, r: number, ring: string) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.closePath();
  ctx.clip();
  const s = Math.max((2 * r) / img.width, (2 * r) / img.height);
  ctx.drawImage(img, cx - (img.width * s) / 2, cy - (img.height * s) / 2, img.width * s, img.height * s);
  ctx.restore();
  ctx.lineWidth = Math.max(4, r * 0.06);
  ctx.strokeStyle = ring;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
}

function appMark(ctx: Ctx, w: number, h: number, color: string) {
  ctx.font = `600 ${Math.round(w * 0.019)}px ${SANS}`;
  ctx.fillStyle = color;
  ctx.globalAlpha = 0.75;
  ctx.textAlign = 'right';
  ctx.fillText(APP_MARK, w - w * 0.035, h - h * 0.022);
  ctx.globalAlpha = 1;
}

// ── Ornaments ────────────────────────────────────────────────────────────────

const MARIGOLD = ['#f7c331', '#f39c12', '#e2591b'];

/** Marigold swag across the top with hanging strands ending in mango leaves. */
function drawToran(ctx: Ctx, x0: number, x1: number, y: number, unit: number, strands: number, len: number) {
  const n = 46;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const x = x0 + (x1 - x0) * t;
    const yy = y + (1 - (2 * t - 1) ** 2) * unit * 3.6;
    ctx.fillStyle = i % 2 ? MARIGOLD[1] : MARIGOLD[0];
    ctx.beginPath();
    ctx.arc(x, yy, unit, 0, Math.PI * 2);
    ctx.fill();
  }
  const step = (x1 - x0) / (strands - 1);
  for (let s = 0; s < strands; s++) {
    const x = x0 + step * s;
    const L = Math.max(2, Math.round(len - Math.abs(s - (strands - 1) / 2) * 0.9));
    for (let k = 0; k < L; k++) {
      ctx.fillStyle = k % 3 === 2 ? MARIGOLD[2] : k % 2 ? MARIGOLD[1] : MARIGOLD[0];
      ctx.beginPath();
      ctx.arc(x, y + unit * 1.6 + k * unit * 1.75, unit * 0.86, 0, Math.PI * 2);
      ctx.fill();
    }
    const ly = y + unit * 1.6 + L * unit * 1.75;
    ctx.fillStyle = '#3c8a3a';
    ctx.beginPath();
    ctx.moveTo(x, ly - unit * 0.4);
    ctx.quadraticCurveTo(x - unit * 1.1, ly + unit * 1.1, x, ly + unit * 2.1);
    ctx.quadraticCurveTo(x + unit * 1.1, ly + unit * 1.1, x, ly - unit * 0.4);
    ctx.fill();
  }
}

function drawKalash(ctx: Ctx, cx: number, cy: number, s: number, gold: readonly string[]) {
  // mango leaves and coconut
  ctx.fillStyle = '#3c8a3a';
  for (const dir of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      ctx.save();
      ctx.translate(cx + dir * s * (0.18 + i * 0.12), cy - s * 0.02);
      ctx.rotate(dir * (0.5 + i * 0.35));
      ctx.beginPath();
      ctx.ellipse(0, -s * 0.16, s * 0.07, s * 0.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
  ctx.fillStyle = '#a8641c';
  ctx.beginPath();
  ctx.ellipse(cx, cy - s * 0.24, s * 0.16, s * 0.19, 0, 0, Math.PI * 2);
  ctx.fill();
  // pot
  ctx.fillStyle = vGrad(ctx, cy - s * 0.05, cy + s * 0.55, gold);
  ctx.beginPath();
  ctx.moveTo(cx - s * 0.26, cy);
  ctx.lineTo(cx + s * 0.26, cy);
  ctx.quadraticCurveTo(cx + s * 0.5, cy + s * 0.28, cx + s * 0.28, cy + s * 0.5);
  ctx.quadraticCurveTo(cx, cy + s * 0.64, cx - s * 0.28, cy + s * 0.5);
  ctx.quadraticCurveTo(cx - s * 0.5, cy + s * 0.28, cx - s * 0.26, cy);
  ctx.fill();
  ctx.strokeStyle = '#8a5a14';
  ctx.lineWidth = Math.max(1.5, s * 0.02);
  ctx.stroke();
  ctx.strokeStyle = '#8a1426';
  ctx.lineWidth = s * 0.04;
  ctx.beginPath();
  ctx.moveTo(cx - s * 0.2, cy + s * 0.22);
  ctx.lineTo(cx + s * 0.2, cy + s * 0.22);
  ctx.stroke();
}

function archPath(ctx: Ctx, x0: number, x1: number, top: number, bottom: number) {
  const w = x1 - x0;
  const p = (fx: number) => x0 + w * fx;
  const sh = (bottom - top) * 0.32; // height of the cusped head
  const y = (fy: number) => top + sh * fy;
  ctx.beginPath();
  ctx.moveTo(p(0), bottom);
  ctx.lineTo(p(0), y(1));
  ctx.quadraticCurveTo(p(0), y(0.78), p(0.096), y(0.7));
  ctx.quadraticCurveTo(p(0.135), y(0.46), p(0.25), y(0.42));
  ctx.quadraticCurveTo(p(0.31), y(0.2), p(0.4), y(0.19));
  ctx.quadraticCurveTo(p(0.45), y(0.06), p(0.5), y(0));
  ctx.quadraticCurveTo(p(0.55), y(0.06), p(0.6), y(0.19));
  ctx.quadraticCurveTo(p(0.69), y(0.2), p(0.75), y(0.42));
  ctx.quadraticCurveTo(p(0.865), y(0.46), p(0.904), y(0.7));
  ctx.quadraticCurveTo(p(1), y(0.78), p(1), y(1));
  ctx.lineTo(p(1), bottom);
  ctx.closePath();
}

function drawFlower(ctx: Ctx, cx: number, cy: number, r: number, petal: string, heart: string) {
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    ctx.save();
    ctx.translate(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    ctx.rotate(a);
    ctx.fillStyle = petal;
    ctx.globalAlpha = 0.9;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.9, r * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = heart;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.5, 0, Math.PI * 2);
  ctx.fill();
}

function flowerCluster(ctx: Ctx, x: number, y: number, s: number, dir: 1 | -1, look: VivahLook) {
  const petals = look.id === 'alpana' ? ['#e7a1a1', '#f3c9c9', '#d86a6a'] : ['#f1b8b0', '#f6d2c8', '#e9a39a'];
  ctx.fillStyle = look.id === 'alpana' ? '#c9a2a2' : '#a9c49a';
  for (let k = 0; k < 5; k++) {
    ctx.save();
    ctx.translate(x + dir * (s * 0.6 + k * s * 0.38), y + dir * (k * s * 0.18 - s * 0.1));
    ctx.rotate(dir * -0.35);
    ctx.beginPath();
    ctx.ellipse(0, 0, s * 0.24, s * 0.11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  drawFlower(ctx, x, y, s * 0.38, petals[0], '#e7b25e');
  drawFlower(ctx, x + dir * s * 0.95, y - dir * s * 0.55, s * 0.24, petals[1], '#e7b25e');
  drawFlower(ctx, x - dir * s * 0.75, y + dir * s * 1.05, s * 0.2, petals[2], '#e7b25e');
}

/** Rice-flour kolam: dots and loops along a line (south looks) or a zigzag band (Pattachitra). */
function drawBand(ctx: Ctx, look: VivahLook, x0: number, x1: number, y: number, unit: number) {
  ctx.strokeStyle = look.gold[1];
  ctx.fillStyle = look.gold[1];
  ctx.lineWidth = Math.max(2, unit * 0.22);
  if (look.tower === 'deula') {
    // Pattachitra border: a row of triangles with dots
    const step = unit * 2.4;
    for (let x = x0; x + step <= x1 + 1; x += step) {
      ctx.fillStyle = look.gold[1];
      ctx.beginPath();
      ctx.moveTo(x, y + unit);
      ctx.lineTo(x + step / 2, y - unit);
      ctx.lineTo(x + step, y + unit);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = look.outer[1];
      ctx.beginPath();
      ctx.arc(x + step / 2, y + unit * 0.2, unit * 0.32, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  const step = unit * 2;
  for (let x = x0; x <= x1; x += step) {
    ctx.beginPath();
    ctx.arc(x, y, unit * 0.22, 0, Math.PI * 2);
    ctx.fill();
    if (x + step <= x1) {
      ctx.beginPath();
      ctx.moveTo(x - step / 2, y);
      ctx.quadraticCurveTo(x - step / 4, y - unit * 0.9, x, y);
      ctx.quadraticCurveTo(x + step / 4, y + unit * 0.9, x + step / 2, y);
      ctx.stroke();
    }
  }
}

function drawTower(ctx: Ctx, look: VivahLook, cx: number, base: number, s: number) {
  ctx.fillStyle = vGrad(ctx, base - s * 1.1, base, look.gold);
  if (look.tower === 'deula') {
    // Odisha rekha deula: curved spire, amalaka disc, kalasha and flag
    const w = s * 0.42;
    ctx.beginPath();
    ctx.moveTo(cx - w, base);
    ctx.bezierCurveTo(cx - w * 1.02, base - s * 0.5, cx - w * 0.55, base - s * 0.85, cx - w * 0.3, base - s * 0.92);
    ctx.lineTo(cx + w * 0.3, base - s * 0.92);
    ctx.bezierCurveTo(cx + w * 0.55, base - s * 0.85, cx + w * 1.02, base - s * 0.5, cx + w, base);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = look.outer[1];
    ctx.lineWidth = Math.max(2, s * 0.012);
    for (let i = 1; i <= 6; i++) {
      const yy = base - (s * 0.9 * i) / 7;
      const half = w * (1 - (i / 7) ** 2 * 0.62);
      ctx.beginPath();
      ctx.moveTo(cx - half, yy);
      ctx.lineTo(cx + half, yy);
      ctx.stroke();
    }
    ctx.fillStyle = look.gold[0];
    ctx.beginPath();
    ctx.ellipse(cx, base - s * 0.95, w * 0.42, s * 0.05, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, base - s * 1.04, s * 0.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(cx - s * 0.008, base - s * 1.24, s * 0.016, s * 0.18);
    ctx.fillStyle = '#e2591b';
    ctx.beginPath();
    ctx.moveTo(cx + s * 0.008, base - s * 1.24);
    ctx.lineTo(cx + s * 0.14, base - s * 1.2);
    ctx.lineTo(cx + s * 0.008, base - s * 1.15);
    ctx.fill();
    ctx.fillStyle = look.outer[1];
    roundRect(ctx, cx - w * 0.18, base - s * 0.22, w * 0.36, s * 0.22, w * 0.18);
    ctx.fill();
    return;
  }
  // South gopuram: stepped tiers with a barrel roof
  const tiers = 5;
  for (let i = 0; i < tiers; i++) {
    const wBottom = s * (0.62 - i * 0.09);
    const wTop = s * (0.56 - i * 0.09);
    const yb = base - i * s * 0.16;
    ctx.beginPath();
    ctx.moveTo(cx - wBottom / 2, yb);
    ctx.lineTo(cx - wTop / 2, yb - s * 0.15);
    ctx.lineTo(cx + wTop / 2, yb - s * 0.15);
    ctx.lineTo(cx + wBottom / 2, yb);
    ctx.closePath();
    ctx.fill();
  }
  const top = base - tiers * s * 0.16;
  ctx.beginPath();
  ctx.moveTo(cx - s * 0.14, top);
  ctx.quadraticCurveTo(cx, top - s * 0.2, cx + s * 0.14, top);
  ctx.closePath();
  ctx.fill();
  for (const dx of [-0.07, 0, 0.07]) {
    ctx.beginPath();
    ctx.arc(cx + dx * s, top - s * 0.13 - (dx === 0 ? s * 0.03 : 0), s * 0.022, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = look.outer[1];
  ctx.beginPath();
  ctx.moveTo(cx - s * 0.07, base);
  ctx.lineTo(cx - s * 0.07, base - s * 0.1);
  ctx.quadraticCurveTo(cx, base - s * 0.18, cx + s * 0.07, base - s * 0.1);
  ctx.lineTo(cx + s * 0.07, base);
  ctx.fill();
}

function drawQr(ctx: Ctx, text: string, x: number, y: number, size: number, ink: string) {
  let m: boolean[][];
  try {
    m = generateQrMatrix(text);
  } catch {
    return;
  }
  const n = m.length;
  if (!n) return;
  const quiet = 4;
  const cell = size / (n + quiet * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x, y, size, size);
  ctx.fillStyle = ink;
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (m[r][c]) ctx.fillRect(x + (c + quiet) * cell, y + (r + quiet) * cell, cell + 0.3, cell + 0.3);
}

function ornamentLine(ctx: Ctx, cx: number, y: number, half: number, color: string, unit: number) {
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(2, unit * 0.18);
  ctx.beginPath();
  ctx.moveTo(cx - half, y);
  ctx.lineTo(cx - unit * 1.6, y);
  ctx.moveTo(cx + unit * 1.6, y);
  ctx.lineTo(cx + half, y);
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(cx, y - unit * 0.9);
  ctx.lineTo(cx + unit * 0.9, y);
  ctx.lineTo(cx, y + unit * 0.9);
  ctx.lineTo(cx - unit * 0.9, y);
  ctx.closePath();
  ctx.fill();
}

function pill(ctx: Ctx, text: string, cx: number, cy: number, maxW: number, h: number, fill: string, ink: string) {
  const size = fitFont(ctx, text, maxW - h, h * 0.46, h * 0.3, '600', SANS);
  const w = Math.min(maxW, ctx.measureText(clip(ctx, text, maxW - h)).width + h * 1.1);
  ctx.fillStyle = fill;
  roundRect(ctx, cx - w / 2, cy - h / 2, w, h, h / 2);
  ctx.fill();
  ctx.fillStyle = ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `600 ${size}px ${SANS}`;
  ctx.fillText(clip(ctx, text, maxW - h), cx, cy + 1);
  ctx.textBaseline = 'alphabetic';
}

// ── Card pages ───────────────────────────────────────────────────────────────

export type PhotoImage = (CanvasImageSource & { width: number; height: number }) | null;

function placeLine(inv: VivahInvite): string {
  const lang = inv.lang;
  const parts: string[] = [];
  if (inv.lagna) parts.push(`${pick(CARD_WORDS.lagna, lang)} ${clockWords(inv.lagna, lang)}`);
  if (inv.venue.trim()) parts.push(inv.venue.trim());
  return parts.join(' · ');
}

function drawCover(ctx: Ctx, inv: VivahInvite, guest: string, photo: PhotoImage, W: number, H: number) {
  const look = lookOf(inv.look);
  const lang = inv.lang;
  const u = W / 100; // one unit = 1 % of the width
  const dw = dateWords(inv.date, lang);
  const groom = inv.groom.trim() || (lang === 'or' ? 'ବର' : lang === 'hi' ? 'वर' : 'Groom');
  const bride = inv.bride.trim() || (lang === 'or' ? 'କନ୍ୟା' : lang === 'hi' ? 'वधू' : 'Bride');

  if (look.frame === 'jharokha') {
    const bg = ctx.createRadialGradient(W / 2, H * 0.45, W * 0.1, W / 2, H * 0.45, W * 0.9);
    bg.addColorStop(0, look.outer[0]);
    bg.addColorStop(1, look.outer[1]);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = look.gold[1];
    ctx.globalAlpha = 0.28;
    for (let y = u * 2; y < H; y += u * 4) for (let x = u * 2; x < W; x += u * 4) {
      ctx.beginPath();
      ctx.arc(x, y, u * 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.strokeStyle = look.gold[1];
    ctx.lineWidth = u * 0.5;
    ctx.strokeRect(u * 2.5, u * 2.5, W - u * 5, H - u * 5);
    ctx.lineWidth = u * 0.2;
    ctx.strokeRect(u * 4, u * 4, W - u * 8, H - u * 8);
    // pillars
    ctx.fillStyle = vGrad(ctx, H * 0.36, H * 0.94, look.gold);
    ctx.fillRect(u * 10, H * 0.36, u * 5.5, H * 0.58);
    ctx.fillRect(W - u * 15.5, H * 0.36, u * 5.5, H * 0.58);
    ctx.fillStyle = look.gold[0];
    roundRect(ctx, u * 8.5, H * 0.345, u * 8.5, u * 2.5, u * 0.8);
    ctx.fill();
    roundRect(ctx, W - u * 17, H * 0.345, u * 8.5, u * 2.5, u * 0.8);
    ctx.fill();
    // arch with paper inside
    archPath(ctx, u * 17.5, W - u * 17.5, H * 0.1, H * 0.94);
    ctx.fillStyle = vGrad(ctx, H * 0.1, H * 0.94, look.paper);
    ctx.fill();
    ctx.lineWidth = u;
    ctx.strokeStyle = look.gold[1];
    ctx.stroke();
    archPath(ctx, u * 20.5, W - u * 20.5, H * 0.135, H * 0.925);
    ctx.lineWidth = u * 0.25;
    ctx.stroke();
    drawToran(ctx, u * 6.5, W - u * 6.5, u * 5.5, u * 1.3, 9, 7);
    // emblem: the couple's photo, or a kalash
    const ey = H * 0.3;
    if (photo) drawPhoto(ctx, photo, W / 2, ey, u * 9.5, look.gold[1]);
    else drawKalash(ctx, W / 2, ey - u * 2, u * 14, look.gold);
    const innerW = W - u * 46;
    // Odia and Devanagari names carry tall vowel signs, so the title line sits a little higher
    const title = lang === 'en' ? occasionTitle(inv) : `॥ ${occasionTitle(inv)} ॥`;
    center(ctx, title, W / 2, H * 0.412, innerW, u * 4, u * 2.8, '600', SERIF, look.ink);
    center(ctx, groom, W / 2, H * 0.522, innerW, u * 13, u * 6.5, '700', SERIF, look.ink);
    center(ctx, pick(CARD_WORDS.and, lang), W / 2, H * 0.6, innerW, u * 5.5, u * 4, '500', SERIF, look.gold[2]);
    center(ctx, bride, W / 2, H * 0.693, innerW, u * 13, u * 6.5, '700', SERIF, look.ink);
    ornamentLine(ctx, W / 2, H * 0.73, u * 20, look.gold[1], u);
    if (dw) center(ctx, dw.long, W / 2, H * 0.783, innerW, u * 4.4, u * 3, '700', SANS, look.text);
    center(ctx, placeLine(inv), W / 2, H * 0.821, innerW, u * 3.5, u * 2.4, '500', SANS, look.text);
    pill(ctx, guestLine(guest, lang), W / 2, H * 0.876, innerW + u * 2, u * 7.6, look.pill, look.pillInk);
    appMark(ctx, W, H, look.gold[0]);
    return;
  }

  if (look.frame === 'floral') {
    ctx.fillStyle = vGrad(ctx, 0, H, look.outer);
    ctx.fillRect(0, 0, W, H);
    if (look.id === 'alpana') {
      ctx.strokeStyle = look.gold[1];
      ctx.lineWidth = u * 0.6;
      ctx.strokeRect(u * 3, u * 3, W - u * 6, H - u * 6);
      ctx.lineWidth = u * 0.25;
      ctx.strokeRect(u * 4.6, u * 4.6, W - u * 9.2, H - u * 9.2);
      for (const [x, y] of [[u * 4.6, u * 4.6], [W - u * 4.6, u * 4.6], [u * 4.6, H - u * 4.6], [W - u * 4.6, H - u * 4.6]]) {
        for (let i = 0; i < 8; i++) {
          const a = (i * Math.PI) / 4;
          ctx.beginPath();
          ctx.ellipse(x + Math.cos(a) * u * 2.2, y + Math.sin(a) * u * 2.2, u * 1.4, u * 0.6, a, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.fillStyle = look.gold[1];
        ctx.beginPath();
        ctx.arc(x, y, u * 0.9, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.strokeStyle = look.gold[0];
    ctx.lineWidth = u * 0.3;
    roundRect(ctx, u * 4.5, u * 4.5, W - u * 9, H - u * 9, W * 0.45);
    ctx.stroke();
    flowerCluster(ctx, u * 17, u * 16, u * 9, 1, look);
    flowerCluster(ctx, W - u * 15, H - u * 13, u * 9, -1, look);
    const innerW = W - u * 26;
    let y = H * 0.27;
    if (photo) {
      drawPhoto(ctx, photo, W / 2, H * 0.2, u * 8.5, look.gold[1]);
      y = H * 0.33;
    }
    const top = lang === 'en' ? 'TOGETHER WITH THEIR FAMILIES' : pick(CARD_WORDS.invocation, lang);
    ctx.save();
    if (lang === 'en') (ctx as Ctx & { letterSpacing?: string }).letterSpacing = `${Math.round(u * 0.9)}px`;
    center(ctx, top, W / 2, y, innerW, u * 3.2, u * 2.2, '600', SANS, look.text);
    ctx.restore();
    center(ctx, occasionTitle(inv), W / 2, y + u * 6.5, innerW, u * 4.2, u * 3, '600', SERIF, look.gold[2]);
    const style = lang === 'en' ? 'italic' : '';
    center(ctx, groom, W / 2, H * 0.46, innerW, u * 14, u * 6.5, lang === 'en' ? '400' : '700', SERIF, look.ink, style);
    center(ctx, pick(CARD_WORDS.and, lang), W / 2, H * 0.538, innerW, u * 6, u * 4, '400', SERIF, look.gold[1]);
    center(ctx, bride, W / 2, H * 0.632, innerW, u * 14, u * 6.5, lang === 'en' ? '400' : '700', SERIF, look.ink, style);
    if (dw) center(ctx, dw.long, W / 2, H * 0.705, innerW, u * 4.2, u * 3, '700', SANS, look.text);
    center(ctx, placeLine(inv), W / 2, H * 0.745, innerW, u * 3.4, u * 2.4, '500', SANS, look.text);
    ornamentLine(ctx, W / 2, H * 0.785, u * 16, look.gold[1], u * 0.8);
    center(ctx, guestLine(guest, lang), W / 2, H * 0.84, innerW - u * 6, u * 4, u * 2.8, '600', SERIF, look.ink);
    appMark(ctx, W, H, look.gold[2]);
    return;
  }

  // temple
  ctx.fillStyle = vGrad(ctx, 0, H, look.outer);
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = look.gold[1];
  ctx.lineWidth = u * 0.8;
  ctx.strokeRect(u * 3, u * 3, W - u * 6, H - u * 6);
  ctx.lineWidth = u * 0.25;
  ctx.strokeRect(u * 4.8, u * 4.8, W - u * 9.6, H - u * 9.6);
  drawBand(ctx, look, u * 9, W - u * 9, u * 9, u * 1.2);
  drawBand(ctx, look, u * 9, W - u * 9, H - u * 9, u * 1.2);
  if (photo) drawPhoto(ctx, photo, W / 2, H * 0.205, u * 10, look.gold[1]);
  else drawTower(ctx, look, W / 2, H * 0.31, u * 22);
  ctx.fillStyle = look.gold[1];
  ctx.fillRect(u * 32, H * 0.31, W - u * 64, u * 1.4);
  const innerW = W - u * 22;
  center(ctx, occasionTitle(inv), W / 2, H * 0.4, innerW, u * 5.4, u * 3.5, '600', SERIF, look.gold[0]);
  center(ctx, groom, W / 2, H * 0.495, innerW, u * 12.5, u * 6.5, '700', SERIF, look.outerInk);
  center(ctx, pick(CARD_WORDS.and, lang), W / 2, H * 0.57, innerW, u * 5.4, u * 4, '500', SERIF, look.gold[1]);
  center(ctx, bride, W / 2, H * 0.663, innerW, u * 12.5, u * 6.5, '700', SERIF, look.outerInk);
  if (dw) center(ctx, dw.long, W / 2, H * 0.742, innerW, u * 4.4, u * 3, '600', SERIF, look.gold[0]);
  center(ctx, placeLine(inv), W / 2, H * 0.78, innerW, u * 3.5, u * 2.4, '500', SANS, look.gold[0]);
  pill(ctx, guestLine(guest, lang), W / 2, H * 0.845, innerW - u * 8, u * 7.6, look.pill, look.pillInk);
  appMark(ctx, W, H, look.gold[0]);
}

/** Paper of the inner pages, with the look's own trim at the top. */
function drawPaper(ctx: Ctx, look: VivahLook, W: number, H: number) {
  const u = W / 100;
  ctx.fillStyle = vGrad(ctx, 0, H, look.paper);
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = look.gold[1];
  ctx.lineWidth = u * 0.5;
  ctx.strokeRect(u * 2.5, u * 2.5, W - u * 5, H - u * 5);
  ctx.lineWidth = u * 0.18;
  ctx.strokeRect(u * 3.8, u * 3.8, W - u * 7.6, H - u * 7.6);
  if (look.frame === 'jharokha') drawToran(ctx, u * 5, W - u * 5, u * 3.6, u * 1.1, 2, 2);
  else if (look.frame === 'floral') {
    flowerCluster(ctx, u * 11, u * 10, u * 5.5, 1, look);
    flowerCluster(ctx, W - u * 11, H - u * 9, u * 5.5, -1, look);
  } else {
    const dark = { ...look, outer: [look.paper[0], look.paper[1]] as [string, string] };
    drawBand(ctx, dark, u * 8, W - u * 8, u * 7.5, u);
    drawBand(ctx, dark, u * 8, W - u * 8, H - u * 7.5, u);
  }
}

function heading(ctx: Ctx, look: VivahLook, text: string, W: number, y: number) {
  const u = W / 100;
  center(ctx, text, W / 2, y, W - u * 24, u * 7, u * 4.5, '700', SERIF, look.ink);
  ornamentLine(ctx, W / 2, y + u * 3.6, u * 14, look.gold[1], u * 0.7);
}

function drawProgramme(ctx: Ctx, inv: VivahInvite, W: number, H: number) {
  const look = lookOf(inv.look);
  const lang = inv.lang;
  const u = W / 100;
  drawPaper(ctx, look, W, H);
  heading(ctx, look, pick(CARD_WORDS.programme, lang), W, H * 0.125);
  const rows = activeRituals(inv)
    .map((r) => ({ r, date: ritualDate(inv, r) }))
    .sort((a, b) => (a.date || '9').localeCompare(b.date || '9') || RITUALS.findIndex((x) => x.id === a.r.id) - RITUALS.findIndex((x) => x.id === b.r.id));
  if (!rows.length) {
    const dw = dateWords(inv.date, lang);
    center(ctx, dw?.long || '', W / 2, H * 0.45, W - u * 20, u * 6, u * 3.5, '700', SERIF, look.ink);
    center(ctx, inv.lagna ? `${pick(CARD_WORDS.lagna, lang)} ${clockWords(inv.lagna, lang)}` : '', W / 2, H * 0.52, W - u * 20, u * 4.5, u * 3, '500', SANS, look.text);
    appMark(ctx, W, H, look.gold[2]);
    return;
  }
  const top = H * 0.2;
  const bottom = H * 0.92;
  const rowH = Math.min(u * 15, (bottom - top) / rows.length);
  const x = u * 13;
  ctx.strokeStyle = look.gold[0];
  ctx.lineWidth = u * 0.5;
  ctx.beginPath();
  ctx.moveTo(x, top + rowH * 0.3);
  ctx.lineTo(x, top + rowH * (rows.length - 0.5));
  ctx.stroke();
  rows.forEach(({ r, date }, i) => {
    const meta = RITUALS.find((m) => m.id === r.id)!;
    const cy = top + rowH * (i + 0.5);
    const rad = Math.min(u * 4.8, rowH * 0.34);
    ctx.fillStyle = look.paper[0];
    ctx.beginPath();
    ctx.arc(x, cy, rad + u * 0.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = meta.tone;
    ctx.beginPath();
    ctx.arc(x, cy, rad, 0, Math.PI * 2);
    ctx.fill();
    const label = ritualLabel(r.id, lang);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `700 ${Math.round(rad * 0.95)}px ${SERIF}`;
    ctx.fillText(firstLetter(label), x, cy + 1);
    ctx.textBaseline = 'alphabetic';
    const tx = x + rad + u * 4;
    const tw = W - tx - u * 8;
    const scale = Math.min(1, rowH / (u * 15));
    ctx.textAlign = 'left';
    fitFont(ctx, label, tw, u * 5.2 * scale + u * 0.6, u * 3, '700', SERIF);
    ctx.fillStyle = look.ink;
    ctx.fillText(clip(ctx, label, tw), tx, cy - rowH * 0.16);
    const dw = dateWords(date, lang);
    const when = [dw ? `${dw.short}, ${dw.weekday}` : '', clockWords(ritualTime(inv, r), lang)].filter(Boolean).join(' · ');
    fitFont(ctx, when, tw, u * 3 * scale + u * 0.3, u * 2.4, '500', SANS);
    ctx.fillStyle = look.text;
    ctx.fillText(clip(ctx, when, tw), tx, cy + rowH * 0.1);
    const place = r.place.trim() || (r.id === 'phere' || r.id === 'baraat' ? inv.venue.trim() : '');
    if (place) {
      fitFont(ctx, place, tw, u * 2.6 * scale + u * 0.3, u * 2.2, '400', SANS);
      ctx.globalAlpha = 0.8;
      ctx.fillText(clip(ctx, place, tw), tx, cy + rowH * 0.34);
      ctx.globalAlpha = 1;
    }
  });
  appMark(ctx, W, H, look.gold[2]);
}

function drawVenue(ctx: Ctx, inv: VivahInvite, guest: string, W: number, H: number) {
  const look = lookOf(inv.look);
  const lang = inv.lang;
  const u = W / 100;
  drawPaper(ctx, look, W, H);
  heading(ctx, look, pick(CARD_WORDS.venue, lang), W, H * 0.125);
  // a drawn pin in a soft circle
  const cy = H * 0.27;
  ctx.fillStyle = look.paper[1];
  ctx.beginPath();
  ctx.arc(W / 2, cy, u * 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = look.ink;
  ctx.beginPath();
  ctx.arc(W / 2, cy - u * 2, u * 4.6, Math.PI * 0.85, Math.PI * 2.15);
  ctx.lineTo(W / 2, cy + u * 6.5);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = look.paper[0];
  ctx.beginPath();
  ctx.arc(W / 2, cy - u * 2, u * 1.8, 0, Math.PI * 2);
  ctx.fill();
  const innerW = W - u * 20;
  center(ctx, inv.venue.trim(), W / 2, H * 0.43, innerW, u * 7, u * 4, '700', SERIF, look.ink);
  ctx.font = `500 ${Math.round(u * 3.6)}px ${SANS}`;
  ctx.fillStyle = look.text;
  ctx.textAlign = 'center';
  wrap(ctx, inv.address.trim(), innerW)
    .slice(0, 3)
    .forEach((line, i) => ctx.fillText(line, W / 2, H * 0.48 + i * u * 4.8));
  const dw = dateWords(inv.date, lang);
  const when = [dw?.long || '', inv.lagna ? `${pick(CARD_WORDS.lagna, lang)} ${clockWords(inv.lagna, lang)}` : ''].filter(Boolean).join(' · ');
  center(ctx, when, W / 2, H * 0.62, innerW, u * 3.8, u * 2.6, '700', SANS, look.ink);
  const url = venueMapUrl(inv);
  let y = H * 0.66;
  if (inv.mapQr && url) {
    const size = u * 28;
    ctx.fillStyle = look.gold[1];
    ctx.fillRect(W / 2 - size / 2 - u * 0.6, y - u * 0.6, size + u * 1.2, size + u * 1.2);
    drawQr(ctx, url, W / 2 - size / 2, y, size, '#1a1206');
    y += size + u * 5;
    center(ctx, pick(CARD_WORDS.scanMap, lang), W / 2, y, innerW, u * 3.2, u * 2.4, '500', SANS, look.text);
    y += u * 5;
  } else y = H * 0.74;
  if (inv.phone.trim()) center(ctx, `${pick(CARD_WORDS.contact, lang)}: ${digits(inv.phone.trim(), lang)}`, W / 2, y, innerW, u * 3.6, u * 2.6, '600', SANS, look.ink);
  appMark(ctx, W, H, look.gold[2]);
}


function drawFamily(ctx: Ctx, inv: VivahInvite, guest: string, photo: PhotoImage, W: number, H: number) {
  const look = lookOf(inv.look);
  const lang = inv.lang;
  const u = W / 100;
  drawPaper(ctx, look, W, H);
  heading(ctx, look, pick(CARD_WORDS.family, lang), W, H * 0.125);
  let top = H * 0.2;
  if (photo) {
    drawPhoto(ctx, photo, W / 2, H * 0.24, u * 7, look.gold[1]);
    top = H * 0.32;
  }
  const colW = W / 2 - u * 12;
  const sides: [string, string, string, number][] = [
    [pick(CARD_WORDS.groomSide, lang), inv.groomParents, inv.groomFamily, W * 0.27],
    [pick(CARD_WORDS.brideSide, lang), inv.brideParents, inv.brideFamily, W * 0.73],
  ];
  const boxTop = H * 0.7;
  ctx.strokeStyle = look.gold[0];
  ctx.lineWidth = u * 0.25;
  ctx.beginPath();
  ctx.moveTo(W / 2, top - u * 2);
  ctx.lineTo(W / 2, boxTop - u * 4);
  ctx.stroke();
  // Lay out both columns first, so a short list sits in the middle of the space instead of at the top
  const cols = sides.map(([title, parents, family, cx]) => {
    const lines: { t: string; bold: boolean }[] = [];
    ctx.font = `600 ${Math.round(u * 3.8)}px ${SANS}`;
    for (const l of wrap(ctx, parents.trim(), colW)) lines.push({ t: l, bold: true });
    ctx.font = `400 ${Math.round(u * 3.4)}px ${SANS}`;
    for (const f of familyLines(family)) for (const l of wrap(ctx, f, colW)) lines.push({ t: l, bold: false });
    return { title, cx, lines };
  });
  const most = Math.max(1, ...cols.map((c) => c.lines.length));
  const room = boxTop - u * 6 - (top + u * 9);
  const lh = Math.min(u * 5.8, room / most);
  const scale = Math.min(1, lh / (u * 5.8));
  const used = u * 10 + most * lh;
  const shift = Math.max(0, (boxTop - u * 4 - top - used) / 2);
  for (const { title, cx, lines } of cols) {
    center(ctx, title, cx, top + shift + u * 3, colW, u * 4.4, u * 3, '700', SERIF, look.ink);
    ctx.textAlign = 'center';
    ctx.fillStyle = look.text;
    lines.forEach((l, i) => {
      ctx.font = `${l.bold ? 600 : 400} ${Math.round((l.bold ? u * 3.8 : u * 3.4) * Math.max(0.72, scale))}px ${SANS}`;
      ctx.fillText(clip(ctx, l.t, colW), cx, top + shift + u * 10 + i * lh);
    });
  }
  // the message to the guest
  ctx.fillStyle = look.pill;
  roundRect(ctx, u * 9, boxTop, W - u * 18, H * 0.2, u * 3);
  ctx.fill();
  const dear = dearLine(guest, lang);
  const innerW = W - u * 26;
  center(ctx, dear || pick(CARD_WORDS.allInvited, lang), W / 2, boxTop + H * 0.065, innerW, u * 4.8, u * 3, '700', SERIF, look.pillInk);
  ctx.font = `500 ${Math.round(u * 3.4)}px ${SANS}`;
  ctx.fillStyle = look.pillInk;
  ctx.textAlign = 'center';
  wrap(ctx, pick(CARD_WORDS.blessing, lang), innerW)
    .slice(0, 2)
    .forEach((line, i) => ctx.fillText(line, W / 2, boxTop + H * 0.115 + i * u * 4.6));
  appMark(ctx, W, H, look.gold[2]);
}

/** Draws one page of the card at any size (thumbnails use the same drawing, scaled). */
export function drawVivahPage(ctx: Ctx, inv: VivahInvite, page: VivahPage, guest: string, photo: PhotoImage, w = CARD_W, h = CARD_H) {
  ctx.save();
  ctx.scale(w / CARD_W, h / CARD_H);
  ctx.textBaseline = 'alphabetic';
  if (page === 'cover') drawCover(ctx, inv, guest, photo, CARD_W, CARD_H);
  else if (page === 'programme') drawProgramme(ctx, inv, CARD_W, CARD_H);
  else if (page === 'venue') drawVenue(ctx, inv, guest, CARD_W, CARD_H);
  else drawFamily(ctx, inv, guest, photo, CARD_W, CARD_H);
  ctx.restore();
}

// ── Video ────────────────────────────────────────────────────────────────────

const ease = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 - (1 - x) ** 3);
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));

/** Falling marigold petals, the same on every play (no randomness). */
function petals(ctx: Ctx, W: number, H: number, t: number) {
  for (let i = 0; i < 26; i++) {
    const speed = 0.06 + ((i * 37) % 11) / 200;
    const x0 = ((i * 97) % 100) / 100;
    const y = ((t * speed + (i * 0.173) % 1) % 1.1) * H - H * 0.05;
    const x = x0 * W + Math.sin(t * 1.3 + i) * W * 0.03;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(t * 1.6 + i);
    ctx.fillStyle = MARIGOLD[i % 3];
    ctx.globalAlpha = 0.8;
    ctx.beginPath();
    ctx.ellipse(0, 0, W * 0.012, W * 0.007, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

function videoBackground(ctx: Ctx, look: VivahLook, W: number, H: number, scene: number) {
  const dark = look.frame !== 'floral';
  const g = ctx.createRadialGradient(W / 2, H * 0.42, W * 0.05, W / 2, H * 0.42, H * 0.75);
  const tint = ['#00000000', '#3b0a4a', '#2a1a05', '#0a2a1e', '#3b0711'][scene % 5];
  g.addColorStop(0, dark ? look.outer[0] : look.outer[0]);
  g.addColorStop(1, dark ? look.outer[1] : look.outer[1]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  if (dark && scene > 0 && tint !== '#00000000') {
    ctx.globalAlpha = 0.18;
    ctx.fillStyle = tint;
    ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = 1;
  }
}

/**
 * One frame of the video at `t` seconds of `duration`. The scenes share the time equally and
 * fade into each other; story-style bars at the top show where the guest is.
 */
export function drawVivahVideoFrame(ctx: Ctx, inv: VivahInvite, guest: string, photo: PhotoImage, t: number, duration: number, W = VIDEO_W, H = VIDEO_H) {
  const look = lookOf(inv.look);
  const lang = inv.lang;
  const u = W / 100;
  const part = duration / VIDEO_SCENES;
  const scene = Math.min(VIDEO_SCENES - 1, Math.floor(t / part));
  const local = (t - scene * part) / part; // 0 → 1 inside the scene
  const dark = look.frame !== 'floral';
  const ink = dark ? look.outerInk : look.ink;
  const soft = dark ? look.gold[0] : look.text;
  const gold = dark ? look.gold[0] : look.gold[1];
  ctx.save();
  ctx.textBaseline = 'alphabetic';
  videoBackground(ctx, look, W, H, scene);
  if (look.frame === 'jharokha') drawToran(ctx, u * 4, W - u * 4, u * 7, u * 1.6, 7, 6);
  else if (look.frame === 'floral') {
    flowerCluster(ctx, u * 14, u * 14, u * 10, 1, look);
    flowerCluster(ctx, W - u * 14, H - u * 12, u * 10, -1, look);
  } else {
    drawBand(ctx, look, u * 8, W - u * 8, u * 10, u * 1.3);
    drawBand(ctx, look, u * 8, W - u * 8, H - u * 8, u * 1.3);
  }
  const fadeIn = ease(local / 0.18);
  const fadeOut = scene === VIDEO_SCENES - 1 ? 1 : 1 - ease((local - 0.86) / 0.14);
  ctx.globalAlpha = Math.min(fadeIn, fadeOut);
  const innerW = W - u * 16;
  const groom = inv.groom.trim();
  const bride = inv.bride.trim();
  const dw = dateWords(inv.date, lang);

  if (scene === 0) {
    // the doors open on the invocation and the kalash
    ctx.globalAlpha = 1;
    center(ctx, pick(CARD_WORDS.invocation, lang), W / 2, H * 0.34, innerW, u * 7, u * 4, '700', SERIF, gold);
    drawKalash(ctx, W / 2, H * 0.47, u * 30, look.gold);
    center(ctx, occasionTitle(inv), W / 2, H * 0.68, innerW, u * 10, u * 5, '700', SERIF, ink);
    const open = ease((local - 0.12) / 0.6);
    const half = (W / 2) * (1 - open);
    for (const side of [0, 1]) {
      ctx.save();
      const x = side === 0 ? 0 : W - half;
      ctx.fillStyle = vGrad(ctx, 0, H, [look.outer[0], look.outer[1]]);
      if (!dark) ctx.fillStyle = vGrad(ctx, 0, H, ['#8a1426', '#3b0711']);
      ctx.fillRect(x, 0, half, H);
      if (half > u) {
        ctx.strokeStyle = look.gold[1];
        ctx.lineWidth = u * 0.6;
        ctx.strokeRect(x + u * 3, u * 4, Math.max(0, half - u * 6), H - u * 8);
        ctx.fillStyle = look.gold[0];
        for (let k = 0; k < 6; k++) {
          ctx.beginPath();
          ctx.arc(side === 0 ? x + half - u * 5 : x + u * 5, H * (0.2 + k * 0.12), u * 1.1, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }
  } else if (scene === 1) {
    let y = H * 0.42;
    if (photo) {
      drawPhoto(ctx, photo, W / 2, H * 0.27, u * 17, gold);
      y = H * 0.5;
    }
    const slide = (1 - ease(local / 0.35)) * u * 6;
    center(ctx, groom, W / 2, y + slide, innerW, u * 18, u * 7, '700', SERIF, ink);
    center(ctx, pick(CARD_WORDS.and, lang), W / 2, y + u * 17, innerW, u * 8, u * 4, '500', SERIF, gold);
    ctx.globalAlpha *= ease((local - 0.25) / 0.3);
    center(ctx, bride, W / 2, y + u * 38 - slide, innerW, u * 18, u * 7, '700', SERIF, ink);
    ctx.globalAlpha = Math.min(fadeIn, fadeOut);
    const sweep = clamp01((local - 0.45) / 0.4);
    ctx.fillStyle = gold;
    ctx.fillRect(W / 2 - u * 25 * sweep, y + u * 46, u * 50 * sweep, u * 0.6);
  } else if (scene === 2) {
    const archTop = H * 0.3;
    archPath(ctx, u * 16, W - u * 16, archTop, H * 0.64);
    ctx.strokeStyle = gold;
    ctx.lineWidth = u * 0.8;
    ctx.stroke();
    if (dw) {
      const pop = 0.85 + 0.15 * ease(local / 0.3);
      ctx.save();
      ctx.translate(W / 2, H * 0.49);
      ctx.scale(pop, pop);
      center(ctx, dw.day, 0, 0, innerW, u * 30, u * 12, '800', SANS, ink);
      ctx.restore();
      center(ctx, `${dw.month} ${dw.year}`, W / 2, H * 0.55, innerW - u * 30, u * 6, u * 4, '600', SANS, ink);
      center(ctx, dw.weekday, W / 2, H * 0.595, innerW - u * 30, u * 5, u * 3.5, '500', SANS, soft);
    }
    if (inv.lagna) center(ctx, `${pick(CARD_WORDS.lagna, lang)} ${clockWords(inv.lagna, lang)}`, W / 2, H * 0.72, innerW, u * 7, u * 4, '600', SANS, gold);
  } else if (scene === 3) {
    center(ctx, pick(CARD_WORDS.programme, lang), W / 2, H * 0.22, innerW, u * 9, u * 5, '700', SERIF, gold);
    const rows = activeRituals(inv).slice(0, 7);
    if (!rows.length) {
      if (dw) center(ctx, dw.long, W / 2, H * 0.45, innerW, u * 7, u * 4, '700', SANS, ink);
    }
    const rowH = Math.min(u * 19, (H * 0.6) / Math.max(1, rows.length));
    rows.forEach((r, i) => {
      const meta = RITUALS.find((m) => m.id === r.id)!;
      const show = ease((local - 0.08 - i * (0.6 / Math.max(1, rows.length))) / 0.15);
      if (show <= 0) return;
      const cy = H * 0.3 + rowH * (i + 0.5);
      const prev = ctx.globalAlpha;
      ctx.globalAlpha = prev * show;
      ctx.fillStyle = meta.tone;
      ctx.beginPath();
      ctx.arc(u * 16, cy, u * 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.textAlign = 'left';
      const label = ritualLabel(r.id, lang);
      fitFont(ctx, label, W - u * 34, u * 7, u * 4, '700', SERIF);
      ctx.fillStyle = ink;
      ctx.fillText(clip(ctx, label, W - u * 34), u * 25 + (1 - show) * u * 6, cy - u * 0.6);
      const rd = dateWords(ritualDate(inv, r), lang);
      const when = [rd?.short || '', clockWords(ritualTime(inv, r), lang)].filter(Boolean).join(' · ');
      fitFont(ctx, when, W - u * 34, u * 4.6, u * 3, '500', SANS);
      ctx.fillStyle = soft;
      ctx.fillText(clip(ctx, when, W - u * 34), u * 25 + (1 - show) * u * 6, cy + u * 5.4);
      ctx.globalAlpha = prev;
    });
  } else if (scene === 4) {
    const drop = (1 - ease(local / 0.35)) * u * 20;
    const cy = H * 0.36 - drop;
    ctx.fillStyle = gold;
    ctx.beginPath();
    ctx.arc(W / 2, cy, u * 10, Math.PI * 0.85, Math.PI * 2.15);
    ctx.lineTo(W / 2, cy + u * 16);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = dark ? look.outer[1] : look.paper[0];
    ctx.beginPath();
    ctx.arc(W / 2, cy, u * 4, 0, Math.PI * 2);
    ctx.fill();
    center(ctx, pick(CARD_WORDS.venue, lang), W / 2, H * 0.53, innerW, u * 6, u * 4, '600', SERIF, gold);
    center(ctx, inv.venue.trim(), W / 2, H * 0.6, innerW, u * 10, u * 5, '700', SERIF, ink);
    ctx.font = `500 ${Math.round(u * 4.8)}px ${SANS}`;
    ctx.fillStyle = soft;
    ctx.textAlign = 'center';
    wrap(ctx, inv.address.trim(), innerW)
      .slice(0, 3)
      .forEach((line, i) => ctx.fillText(line, W / 2, H * 0.655 + i * u * 6.5));
  } else {
    if (guest.trim()) {
      center(ctx, pick(DEAR, lang), W / 2, H * 0.33, innerW, u * 7, u * 4, '600', SERIF, soft);
      const pop = 0.9 + 0.1 * ease(local / 0.4);
      ctx.save();
      ctx.translate(W / 2, H * 0.43);
      ctx.scale(pop, pop);
      center(ctx, guest.trim(), 0, 0, innerW, u * 13, u * 6, '700', SERIF, gold);
      ctx.restore();
    }
    ctx.font = `500 ${Math.round(u * 5)}px ${SANS}`;
    ctx.fillStyle = ink;
    ctx.textAlign = 'center';
    wrap(ctx, pick(CARD_WORDS.allInvited, lang), innerW)
      .slice(0, 2)
      .forEach((line, i) => ctx.fillText(line, W / 2, H * (guest.trim() ? 0.53 : 0.44) + i * u * 7));
    ornamentLine(ctx, W / 2, H * 0.64, u * 20, gold, u);
    center(ctx, [groom, bride].filter(Boolean).join(` ${pick(CARD_WORDS.and, lang)} `), W / 2, H * 0.72, innerW, u * 8, u * 4, '700', SERIF, ink);
    if (dw) center(ctx, dw.long, W / 2, H * 0.77, innerW, u * 4.6, u * 3.2, '500', SANS, soft);
  }
  ctx.globalAlpha = 1;
  petals(ctx, W, H, t);
  // story bars
  const barW = (W - u * 12 - u * (VIDEO_SCENES - 1)) / VIDEO_SCENES;
  for (let i = 0; i < VIDEO_SCENES; i++) {
    const x = u * 6 + i * (barW + u);
    ctx.fillStyle = dark ? 'rgba(255,240,200,0.35)' : 'rgba(120,60,60,0.25)';
    ctx.fillRect(x, u * 2.2, barW, u * 0.6);
    const fill = i < scene ? 1 : i === scene ? local : 0;
    ctx.fillStyle = dark ? '#fff0c8' : look.ink;
    ctx.fillRect(x, u * 2.2, barW * fill, u * 0.6);
  }
  appMark(ctx, W, H, dark ? look.gold[0] : look.gold[2]);
  ctx.restore();
}
