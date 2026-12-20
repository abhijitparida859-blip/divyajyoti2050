// Ornaments and text helpers of the wedding card and its video (Canvas 2D, all drawn by the app).
import { generateQrMatrix } from '../qr/offlineQrGenerator';
import { type VivahNameStyle, type RitualId } from './vivahInvite';
import type { VivahLook } from './vivahLooks';

export const SERIF = '"Noto Serif Devanagari", "Noto Serif Oriya", "Noto Serif", Georgia, serif';
export const SANS = '"Noto Sans Devanagari", "Noto Sans Oriya", system-ui, sans-serif';
export const APP_MARK = 'DivyaJyoti';

export type Ctx = CanvasRenderingContext2D;

const TAU = Math.PI * 2;

// ── Small helpers ────────────────────────────────────────────────────────────

export function vGrad(ctx: Ctx, y0: number, y1: number, stops: readonly string[]): CanvasGradient {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  stops.forEach((c, i) => g.addColorStop(stops.length === 1 ? 0 : i / (stops.length - 1), c));
  return g;
}

/** Sets the font at the largest size (max → min) that fits the width; returns that size. */
export function fitFont(ctx: Ctx, text: string, maxW: number, max: number, min: number, weight: string, family: string, style = ''): number {
  let size = max;
  for (; size > min; size -= 2) {
    ctx.font = `${style} ${weight} ${size}px ${family}`.trim();
    if (ctx.measureText(text).width <= maxW) return size;
  }
  ctx.font = `${style} ${weight} ${min}px ${family}`.trim();
  return min;
}

/** Cuts a text that still does not fit at the smallest size, ending it with "…". */
export function clip(ctx: Ctx, text: string, maxW: number): string {
  if (ctx.measureText(text).width <= maxW) return text;
  const chars = Array.from(text);
  while (chars.length > 1 && ctx.measureText(`${chars.join('')}…`).width > maxW) chars.pop();
  return `${chars.join('')}…`;
}

export function center(ctx: Ctx, text: string, x: number, y: number, maxW: number, max: number, min: number, weight: string, family: string, color: string, style = ''): number {
  if (!text) return 0;
  const size = fitFont(ctx, text, maxW, max, min, weight, family, style);
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(clip(ctx, text, maxW), x, y);
  return size;
}

/** Splits words into lines no wider than maxW at the current font. */
export function wrap(ctx: Ctx, text: string, maxW: number): string[] {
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

export function roundRect(ctx: Ctx, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawPhoto(ctx: Ctx, img: CanvasImageSource & { width: number; height: number }, cx: number, cy: number, r: number, ring: string) {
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

export function appMark(ctx: Ctx, w: number, h: number, color: string) {
  ctx.font = `600 ${Math.round(w * 0.019)}px ${SANS}`;
  ctx.fillStyle = color;
  ctx.globalAlpha = 0.75;
  ctx.textAlign = 'right';
  ctx.fillText(APP_MARK, w - w * 0.035, h - h * 0.022);
  ctx.globalAlpha = 1;
}

// ── Ornaments ────────────────────────────────────────────────────────────────

export const MARIGOLD = ['#f7c331', '#f39c12', '#e2591b'];

/** Marigold swag across the top with hanging strands ending in mango leaves. */
export function drawToran(ctx: Ctx, x0: number, x1: number, y: number, unit: number, strands: number, len: number) {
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

export function drawKalash(ctx: Ctx, cx: number, cy: number, s: number, gold: readonly string[]) {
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

export function archPath(ctx: Ctx, x0: number, x1: number, top: number, bottom: number) {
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

/** Rice-flour kolam: dots and loops along a line (south looks) or a zigzag band (Pattachitra). */
export function drawBand(ctx: Ctx, look: VivahLook, x0: number, x1: number, y: number, unit: number) {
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

/** Temple tower of the look: a rekha deula with its hall (Odisha) or a gopuram (south); `s` is its height. */
export function drawTower(ctx: Ctx, look: VivahLook, cx: number, base: number, s: number) {
  const gold = look.gold;
  const line = mix(gold[2], '#000000', 0.35);
  const fill = (y0: number, y1: number) => vGrad(ctx, y0, y1, [gold[0], gold[1], gold[2]]);
  const flag = (x: number, y: number, h: number) => {
    ctx.fillStyle = gold[0];
    ctx.fillRect(x - h * 0.03, y - h, h * 0.06, h);
    ctx.fillStyle = '#e2591b';
    ctx.beginPath();
    ctx.moveTo(x + h * 0.03, y - h);
    ctx.quadraticCurveTo(x + h * 0.5, y - h * 1.02, x + h * 0.95, y - h * 0.74);
    ctx.quadraticCurveTo(x + h * 0.45, y - h * 0.68, x + h * 0.03, y - h * 0.5);
    ctx.fill();
  };
  const crown = (x: number, y: number, r: number) => {
    // ribbed amalaka disc with the kalasha on it
    ctx.fillStyle = fill(y - r * 0.5, y + r * 0.4);
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.36, 0, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = line;
    ctx.lineWidth = Math.max(0.8, r * 0.06);
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath();
      ctx.ellipse(x, y, Math.abs((r * i) / 3.6), r * 0.35, 0, i < 0 ? Math.PI / 2 : -Math.PI / 2, i < 0 ? (3 * Math.PI) / 2 : Math.PI / 2);
      ctx.stroke();
    }
    ctx.fillStyle = gold[0];
    ctx.beginPath();
    ctx.ellipse(x, y - r * 0.5, r * 0.34, r * 0.24, 0, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x, y - r * 0.82, r * 0.13, r * 0.2, 0, 0, TAU);
    ctx.fill();
  };
  if (look.tower === 'deula') {
    const spire = (x: number, h: number, w: number) => {
      const edge = (k: number, d: number) => x + d * w * k;
      ctx.fillStyle = fill(base - h, base);
      ctx.beginPath();
      ctx.moveTo(edge(1, -1), base);
      ctx.lineTo(edge(1, -1), base - h * 0.3);
      ctx.bezierCurveTo(edge(1, -1), base - h * 0.66, edge(0.78, -1), base - h * 0.84, edge(0.42, -1), base - h * 0.9);
      ctx.lineTo(edge(0.42, 1), base - h * 0.9);
      ctx.bezierCurveTo(edge(0.78, 1), base - h * 0.84, edge(1, 1), base - h * 0.66, edge(1, 1), base - h * 0.3);
      ctx.lineTo(edge(1, 1), base);
      ctx.closePath();
      ctx.fill();
      ctx.save();
      ctx.clip();
      ctx.strokeStyle = line;
      ctx.lineWidth = Math.max(0.8, h * 0.006);
      for (const k of [-0.62, -0.24, 0.24, 0.62]) {
        ctx.beginPath();
        ctx.moveTo(x + k * w, base);
        ctx.lineTo(x + k * w, base - h * 0.3);
        ctx.bezierCurveTo(x + k * w, base - h * 0.66, x + k * w * 0.78, base - h * 0.84, x + k * w * 0.42, base - h * 0.9);
        ctx.stroke();
      }
      ctx.globalAlpha *= 0.6;
      for (let i = 0; i < 12; i++) {
        ctx.beginPath();
        ctx.moveTo(x - w, base - h * (0.32 + i * 0.048));
        ctx.quadraticCurveTo(x, base - h * (0.345 + i * 0.048), x + w, base - h * (0.32 + i * 0.048));
        ctx.stroke();
      }
      ctx.restore();
      ctx.strokeStyle = line;
      ctx.lineWidth = Math.max(1, h * 0.01);
      for (const y of [0.3, 0.27]) {
        ctx.beginPath();
        ctx.moveTo(x - w * 1.06, base - h * y);
        ctx.lineTo(x + w * 1.06, base - h * y);
        ctx.stroke();
      }
      crown(x, base - h * 0.925, w * 0.62);
    };
    // the hall in front: a stepped pyramid roof on each side of the spire
    for (const d of [-1, 1]) {
      const x = cx + d * s * 0.4;
      const w = s * 0.2;
      ctx.fillStyle = fill(base - s * 0.5, base);
      ctx.fillRect(x - w * 0.92, base - s * 0.2, w * 1.84, s * 0.2);
      for (let i = 0; i < 5; i++) {
        const ww = w * (1.12 - i * 0.2);
        ctx.fillStyle = i % 2 ? gold[1] : gold[0];
        ctx.beginPath();
        ctx.moveTo(x - ww, base - s * (0.2 + i * 0.042));
        ctx.lineTo(x - ww * 0.86, base - s * (0.236 + i * 0.042));
        ctx.lineTo(x + ww * 0.86, base - s * (0.236 + i * 0.042));
        ctx.lineTo(x + ww, base - s * (0.2 + i * 0.042));
        ctx.fill();
      }
      crown(x, base - s * 0.425, w * 0.36);
      ctx.fillStyle = look.outer[1];
      roundRect(ctx, x - w * 0.22, base - s * 0.13, w * 0.44, s * 0.13, w * 0.2);
      ctx.fill();
    }
    spire(cx, s, s * 0.23);
    flag(cx, base - s * 1.04, s * 0.2);
    ctx.fillStyle = look.outer[1];
    roundRect(ctx, cx - s * 0.06, base - s * 0.19, s * 0.12, s * 0.19, s * 0.055);
    ctx.fill();
    glow(ctx, cx, base - s * 0.08, s * 0.1, '#ffc857', 0.8);
    return;
  }
  // South gopuram: storeys with cornices and niches, a barrel roof and its row of kalashas
  const tiers = 6;
  const step = s * 0.128;
  for (let i = 0; i < tiers; i++) {
    const half = s * (0.36 - i * 0.042);
    const yb = base - i * step;
    ctx.fillStyle = fill(yb - step, yb);
    ctx.beginPath();
    ctx.moveTo(cx - half, yb);
    ctx.lineTo(cx - half * 0.93, yb - step * 0.82);
    ctx.lineTo(cx + half * 0.93, yb - step * 0.82);
    ctx.lineTo(cx + half, yb);
    ctx.fill();
    ctx.fillStyle = gold[0];
    roundRect(ctx, cx - half * 1.03, yb - step, half * 2.06, step * 0.2, step * 0.09);
    ctx.fill();
    if (i === 0) continue;
    ctx.fillStyle = line;
    const n = 7 - i;
    for (let k = 0; k < n; k++) {
      const x = cx + ((k - (n - 1) / 2) * half * 1.7) / n;
      const w = half * 0.11;
      ctx.beginPath();
      ctx.moveTo(x - w, yb - step * 0.1);
      ctx.lineTo(x - w, yb - step * 0.42);
      ctx.quadraticCurveTo(x, yb - step * 0.8, x + w, yb - step * 0.42);
      ctx.lineTo(x + w, yb - step * 0.1);
      ctx.fill();
    }
  }
  const top = base - tiers * step;
  ctx.fillStyle = fill(top - s * 0.14, top);
  ctx.beginPath();
  ctx.moveTo(cx - s * 0.15, top);
  ctx.bezierCurveTo(cx - s * 0.2, top - s * 0.08, cx - s * 0.13, top - s * 0.13, cx - s * 0.08, top - s * 0.13);
  ctx.lineTo(cx + s * 0.08, top - s * 0.13);
  ctx.bezierCurveTo(cx + s * 0.13, top - s * 0.13, cx + s * 0.2, top - s * 0.08, cx + s * 0.15, top);
  ctx.fill();
  ctx.fillStyle = gold[0];
  for (let k = -2; k <= 2; k++) {
    const x = cx + k * s * 0.042;
    ctx.beginPath();
    ctx.arc(x, top - s * 0.145, s * 0.016, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x - s * 0.008, top - s * 0.15);
    ctx.lineTo(x, top - s * 0.2);
    ctx.lineTo(x + s * 0.008, top - s * 0.15);
    ctx.fill();
  }
  ctx.fillStyle = look.outer[1];
  ctx.beginPath();
  ctx.moveTo(cx - s * 0.07, base);
  ctx.lineTo(cx - s * 0.07, base - s * 0.075);
  ctx.quadraticCurveTo(cx, base - s * 0.13, cx + s * 0.07, base - s * 0.075);
  ctx.lineTo(cx + s * 0.07, base);
  ctx.fill();
  glow(ctx, cx, base - s * 0.04, s * 0.1, '#ffc857', 0.8);
}

export function drawQr(ctx: Ctx, text: string, x: number, y: number, size: number, ink: string) {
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

export function ornamentLine(ctx: Ctx, cx: number, y: number, half: number, color: string, unit: number) {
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

export function pill(ctx: Ctx, text: string, cx: number, cy: number, maxW: number, h: number, fill: string, ink: string) {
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

// ── Names ────────────────────────────────────────────────────────────────────

/** Letter style of the couple's names; the script typed decides which letters are used. */
export function nameFont(style: VivahNameStyle, text: string): { weight: string; family: string } {
  const script = /[\u0B00-\u0B7F]/.test(text) ? 'or' : /[\u0900-\u097F]/.test(text) ? 'hi' : 'en';
  if (style === 'royal') return script === 'or' ? { weight: '900', family: SERIF } : { weight: '400', family: `"Rozha One", ${SERIF}` };
  if (style === 'soft') {
    if (script === 'or') return { weight: '700', family: `"Baloo Bhaina 2", ${SERIF}` };
    if (script === 'hi') return { weight: '400', family: `"Yatra One", ${SERIF}` };
    return { weight: '400', family: `"Great Vibes", "Yatra One", cursive` };
  }
  return { weight: '700', family: SERIF };
}

/** The web fonts a card needs, loaded before it is drawn (a canvas does not ask for them by itself). */
export async function loadCardFonts(style: VivahNameStyle, names: string, words: string): Promise<void> {
  const fonts = typeof document !== 'undefined' ? document.fonts : undefined;
  if (!fonts?.load) return;
  const n = nameFont(style, names);
  const jobs = [`${n.weight} 40px ${n.family}`, `700 40px ${SERIF}`, `600 40px ${SANS}`, `500 40px ${SANS}`].map((f) => fonts.load(f, `${names} ${words}`));
  await Promise.race([Promise.allSettled(jobs), new Promise((r) => setTimeout(r, 4000))]);
}

export const GOLD_FOIL = ['#fff4cf', '#f6d683', '#c78f2c', '#f9dd94', '#fff1c0'] as const;

/** A line in gold foil (or any colour blend), with a fine shadow so it lifts off the page. */
export function foil(ctx: Ctx, text: string, x: number, y: number, maxW: number, max: number, min: number, weight: string, family: string, stops: readonly string[], shadow = 'rgba(0,0,0,0.45)', style = ''): number {
  if (!text) return 0;
  const size = fitFont(ctx, text, maxW, max, min, weight, family, style);
  const t = clip(ctx, text, maxW);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  if (shadow) {
    ctx.fillStyle = shadow;
    ctx.fillText(t, x + size * 0.02, y + size * 0.045);
  }
  ctx.fillStyle = vGrad(ctx, y - size * 0.95, y + size * 0.28, stops);
  ctx.fillText(t, x, y);
  return size;
}

// ── Larger ornaments ─────────────────────────────────────────────────────────

/** Line mandala: rings of petals and dots. */
export function mandala(ctx: Ctx, cx: number, cy: number, r: number, color: string, alpha = 1, turn = 0) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(turn);
  ctx.globalAlpha *= alpha;
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(0.8, r * 0.008);
  for (const [n, from, to, wide] of [[12, 0.2, 0.46, 0.5], [16, 0.42, 0.72, 0.55], [24, 0.7, 0.98, 0.6]] as const) {
    for (let i = 0; i < n; i++) {
      ctx.save();
      ctx.rotate((i * TAU) / n);
      const half = ((Math.PI * (from + to)) / 2 / n) * r * wide * 1.6;
      ctx.beginPath();
      ctx.moveTo(0, -from * r);
      ctx.bezierCurveTo(half, -(from + (to - from) * 0.3) * r, half * 0.9, -(from + (to - from) * 0.75) * r, 0, -to * r);
      ctx.bezierCurveTo(-half * 0.9, -(from + (to - from) * 0.75) * r, -half, -(from + (to - from) * 0.3) * r, 0, -from * r);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -(from + (to - from) * 0.55) * r, r * 0.012, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
  }
  for (const k of [0.2, 0.44, 0.71]) {
    ctx.beginPath();
    ctx.arc(0, 0, r * k, 0, TAU);
    ctx.stroke();
  }
  for (let i = 0; i < 48; i++) {
    const a = (i * TAU) / 48;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * r * 1.02, Math.sin(a) * r * 1.02, r * 0.01, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

/** Soft light behind a medallion. */
export function glow(ctx: Ctx, x: number, y: number, r: number, color: string, alpha: number) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  const rgb = hexRgb(color);
  g.addColorStop(0, `rgba(${rgb},${alpha})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

export function hexRgb(hex: string): string {
  const n = parseInt(hex.slice(1, 7), 16);
  return `${(n >> 16) & 255},${(n >> 8) & 255},${n & 255}`;
}

/** Hanging lantern with a lit window; `t` lets it sway and flicker. */
export function lantern(ctx: Ctx, x: number, top: number, drop: number, s: number, gold: readonly string[], t = 0) {
  ctx.save();
  ctx.translate(x, top);
  ctx.rotate(Math.sin(t * 1.1 + x) * 0.03);
  ctx.strokeStyle = gold[1];
  ctx.lineWidth = Math.max(1, s * 0.04);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, drop);
  ctx.stroke();
  ctx.translate(0, drop);
  glow(ctx, 0, s * 1.05, s * 2.1, '#ffd36a', 0.42 + 0.08 * Math.sin(t * 5 + x));
  ctx.fillStyle = vGrad(ctx, 0, s * 2.2, gold);
  ctx.beginPath();
  ctx.moveTo(-s * 0.5, s * 0.46);
  ctx.quadraticCurveTo(-s * 0.36, s * 0.04, 0, 0);
  ctx.quadraticCurveTo(s * 0.36, s * 0.04, s * 0.5, s * 0.46);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-s * 0.5, s * 0.46);
  ctx.lineTo(s * 0.5, s * 0.46);
  ctx.lineTo(s * 0.4, s * 1.6);
  ctx.lineTo(-s * 0.4, s * 1.6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = vGrad(ctx, s * 0.55, s * 1.5, ['#fff3b8', '#ffb73a', '#e2701c']);
  for (const dx of [-0.27, 0, 0.27]) {
    ctx.beginPath();
    ctx.moveTo((dx - 0.1) * s, s * 1.5);
    ctx.lineTo((dx - 0.1) * s, s * 0.82);
    ctx.quadraticCurveTo(dx * s, s * 0.52, (dx + 0.1) * s, s * 0.82);
    ctx.lineTo((dx + 0.1) * s, s * 1.5);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = gold[1];
  roundRect(ctx, -s * 0.5, s * 1.58, s, s * 0.14, s * 0.06);
  ctx.fill();
  ctx.fillStyle = gold[2];
  ctx.beginPath();
  ctx.arc(0, s * 1.84, s * 0.09, 0, TAU);
  ctx.fill();
  ctx.fillRect(-s * 0.02, s * 1.88, s * 0.04, s * 0.34);
  ctx.restore();
}

/** Corner scroll, drawn for the top left and turned by `quarter` (0–3). */
export function cornerScroll(ctx: Ctx, x: number, y: number, s: number, quarter: number, color: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((quarter * Math.PI) / 2);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(1, s * 0.035);
  ctx.lineCap = 'round';
  for (const flip of [false, true]) {
    ctx.save();
    if (flip) ctx.transform(0, 1, 1, 0, 0, 0);
    ctx.beginPath();
    ctx.moveTo(s * 0.12, s * 0.12);
    ctx.bezierCurveTo(s * 0.42, s * 0.02, s * 0.72, s * 0.08, s, s * 0.04);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(s * 0.3, s * 0.1);
    ctx.bezierCurveTo(s * 0.62, s * 0.22, s * 0.66, s * 0.46, s * 0.46, s * 0.42);
    ctx.bezierCurveTo(s * 0.36, s * 0.38, s * 0.42, s * 0.27, s * 0.5, s * 0.31);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(s * 0.78, s * 0.15, s * 0.1, s * 0.035, -0.35, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
  for (const [dx, dy, r] of [[0.16, 0.16, 0.06], [1.04, 0.04, 0.03], [0.04, 1.04, 0.03]] as const) {
    ctx.beginPath();
    ctx.arc(dx * s, dy * s, r * s, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

/** Double gold frame with a scroll in every corner. */
export function goldFrame(ctx: Ctx, W: number, H: number, inset: number, gold: readonly string[], scroll: number) {
  ctx.strokeStyle = vGrad(ctx, 0, H, [gold[0], gold[1], gold[2], gold[1], gold[0]]);
  ctx.lineWidth = W * 0.006;
  ctx.strokeRect(inset, inset, W - inset * 2, H - inset * 2);
  ctx.lineWidth = W * 0.002;
  const i2 = inset + W * 0.014;
  ctx.strokeRect(i2, i2, W - i2 * 2, H - i2 * 2);
  const c = i2 + W * 0.012;
  cornerScroll(ctx, c, c, scroll, 0, gold[0]);
  cornerScroll(ctx, W - c, c, scroll, 1, gold[0]);
  cornerScroll(ctx, W - c, H - c, scroll, 2, gold[0]);
  cornerScroll(ctx, c, H - c, scroll, 3, gold[0]);
}

/** Open lotus seen from the side. */
export function lotus(ctx: Ctx, cx: number, base: number, s: number, light: string, deep: string) {
  ctx.save();
  ctx.translate(cx, base);
  const petal = (a: number, len: number, w: number) => {
    ctx.save();
    ctx.rotate(a);
    ctx.fillStyle = vGrad(ctx, -len * s, 0, [light, deep]);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(w * s, -len * s * 0.3, w * s * 0.8, -len * s * 0.75, 0, -len * s);
    ctx.bezierCurveTo(-w * s * 0.8, -len * s * 0.75, -w * s, -len * s * 0.3, 0, 0);
    ctx.fill();
    ctx.restore();
  };
  for (const a of [-1.25, 1.25, -0.92, 0.92]) petal(a, 0.85, 0.2);
  for (const a of [-0.55, 0.55]) petal(a, 0.95, 0.22);
  for (const a of [-0.26, 0.26]) petal(a, 1, 0.22);
  petal(0, 1.06, 0.22);
  ctx.restore();
}

/** The date as printed cards show it: weekday | day | month and year. */
export function dateBlock(ctx: Ctx, dw: { day: string; month: string; year: string; weekday: string }, cx: number, cy: number, w: number, dayInk: string | readonly string[], ink: string, line: string) {
  const u = w / 100;
  const side = w * 0.32;
  if (typeof dayInk === 'string') center(ctx, dw.day, cx, cy + u * 8, w * 0.26, u * 25, u * 14, '700', SERIF, dayInk);
  else foil(ctx, dw.day, cx, cy + u * 8, w * 0.26, u * 25, u * 14, '700', SERIF, dayInk);
  center(ctx, dw.weekday, cx - w * 0.33, cy + u * 2.4, side, u * 8, u * 5, '600', SANS, ink);
  center(ctx, dw.month, cx + w * 0.33, cy - u * 0.8, side, u * 8, u * 5, '600', SANS, ink);
  center(ctx, dw.year, cx + w * 0.33, cy + u * 8, side, u * 6.6, u * 5, '500', SANS, ink);
  ctx.strokeStyle = line;
  ctx.lineWidth = Math.max(1, u * 0.45);
  ctx.beginPath();
  for (const s of [-1, 1]) {
    ctx.moveTo(cx + s * w * 0.15, cy - u * 10);
    ctx.lineTo(cx + s * w * 0.15, cy + u * 11);
  }
  ctx.stroke();
}

// ── Ceremony pictures ────────────────────────────────────────────────────────

/** A drawn sign for each ceremony inside a gold-ringed disc of the ceremony's colour. */
export function ritualIcon(ctx: Ctx, id: RitualId, cx: number, cy: number, r: number, tone: string) {
  ctx.save();
  ctx.translate(cx, cy);
  const disc = ctx.createRadialGradient(-r * 0.3, -r * 0.4, r * 0.1, 0, 0, r);
  disc.addColorStop(0, mix(tone, '#ffffff', 0.28));
  disc.addColorStop(1, mix(tone, '#000000', 0.18));
  ctx.fillStyle = disc;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, TAU);
  ctx.fill();
  ctx.lineWidth = r * 0.09;
  ctx.strokeStyle = vGrad(ctx, -r, r, ['#fff0b8', '#dca73a', '#fbe6a0']);
  ctx.stroke();
  ctx.scale(r, r);
  const paper = '#fff7e0';
  const gold = '#ffd668';
  const blob = (color: string, draw: () => void) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    draw();
    ctx.fill();
  };
  const stroke = (color: string, w: number, draw: () => void) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    draw();
    ctx.stroke();
  };
  if (id === 'tilak') {
    // a plate with kumkum, rice and a lamp
    blob(gold, () => ctx.ellipse(0, 0.22, 0.66, 0.28, 0, 0, TAU));
    blob('#b87a18', () => ctx.ellipse(0, 0.18, 0.54, 0.2, 0, 0, TAU));
    blob('#e01f2d', () => ctx.ellipse(-0.24, 0.16, 0.16, 0.08, 0, 0, TAU));
    blob(paper, () => ctx.ellipse(0.24, 0.17, 0.16, 0.08, 0, 0, TAU));
    blob('#8a3a12', () => ctx.ellipse(0, 0.06, 0.14, 0.07, 0, 0, TAU));
    blob('#ffb52e', () => {
      ctx.moveTo(0, -0.5);
      ctx.bezierCurveTo(0.2, -0.22, 0.14, 0, 0, 0.02);
      ctx.bezierCurveTo(-0.14, 0, -0.2, -0.22, 0, -0.5);
    });
    blob('#fff3b0', () => ctx.ellipse(0, -0.11, 0.05, 0.11, 0, 0, TAU));
  } else if (id === 'haldi') {
    blob('#ffe14d', () => {
      ctx.moveTo(-0.44, 0.02);
      ctx.quadraticCurveTo(-0.2, -0.46, 0, -0.42);
      ctx.quadraticCurveTo(0.22, -0.46, 0.44, 0.02);
    });
    blob(paper, () => {
      ctx.moveTo(-0.58, 0);
      ctx.lineTo(0.58, 0);
      ctx.quadraticCurveTo(0.5, 0.56, 0, 0.58);
      ctx.quadraticCurveTo(-0.5, 0.56, -0.58, 0);
    });
    stroke('#c98a12', 0.05, () => {
      for (let i = -2; i <= 2; i++) {
        ctx.moveTo(i * 0.18 - 0.08, 0.16);
        ctx.quadraticCurveTo(i * 0.18, 0.3, i * 0.18 + 0.08, 0.16);
      }
    });
    for (const d of [-1, 1]) blob('#3f9a3a', () => ctx.ellipse(d * 0.4, -0.3, 0.09, 0.26, d * 0.7, 0, TAU));
  } else if (id === 'mehendi') {
    // an open palm with a drawn pattern
    blob('#f0c9a0', () => {
      ctx.moveTo(-0.26, 0.62);
      ctx.lineTo(-0.3, 0.06);
      ctx.lineTo(0.3, 0.06);
      ctx.lineTo(0.26, 0.62);
    });
    for (const [x, h, a] of [[-0.23, 0.46, -0.12], [-0.08, 0.6, -0.03], [0.08, 0.58, 0.04], [0.23, 0.44, 0.14]] as const) {
      ctx.save();
      ctx.translate(x, 0.14);
      ctx.rotate(a);
      ctx.fillStyle = '#f0c9a0';
      roundRect(ctx, -0.07, -h, 0.14, h, 0.07);
      ctx.fill();
      ctx.fillStyle = '#8a2f12';
      roundRect(ctx, -0.07, -h, 0.14, 0.14, 0.06);
      ctx.fill();
      ctx.restore();
    }
    ctx.save();
    ctx.translate(0.26, 0.38);
    ctx.rotate(0.85);
    ctx.fillStyle = '#f0c9a0';
    roundRect(ctx, -0.075, -0.38, 0.15, 0.42, 0.07);
    ctx.fill();
    ctx.restore();
    for (let i = 0; i < 8; i++) blob('#8a2f12', () => ctx.ellipse(Math.cos((i * TAU) / 8) * 0.13, 0.28 + Math.sin((i * TAU) / 8) * 0.13, 0.06, 0.032, (i * TAU) / 8, 0, TAU));
    blob('#8a2f12', () => ctx.arc(0, 0.28, 0.055, 0, TAU));
  } else if (id === 'sangeet') {
    // dholak
    blob('#8a4516', () => {
      ctx.moveTo(-0.42, -0.24);
      ctx.quadraticCurveTo(0, -0.44, 0.42, -0.24);
      ctx.lineTo(0.42, 0.3);
      ctx.quadraticCurveTo(0, 0.5, -0.42, 0.3);
    });
    stroke(gold, 0.045, () => {
      ctx.moveTo(-0.4, -0.2);
      for (let i = 0; i < 5; i++) ctx.lineTo(-0.4 + (i + 0.5) * 0.16, i % 2 ? -0.3 : 0.36);
      ctx.lineTo(0.4, 0.2);
    });
    for (const d of [-1, 1]) {
      blob(paper, () => ctx.ellipse(d * 0.44, 0.03, 0.13, 0.31, 0, 0, TAU));
      blob('#3a2416', () => ctx.ellipse(d * 0.45, 0.03, 0.055, 0.13, 0, 0, TAU));
    }
    stroke(paper, 0.06, () => {
      ctx.moveTo(0.02, -0.42);
      ctx.lineTo(0.02, -0.74);
      ctx.quadraticCurveTo(0.2, -0.72, 0.2, -0.56);
    });
    blob(paper, () => ctx.ellipse(-0.04, -0.42, 0.09, 0.065, -0.4, 0, TAU));
  } else if (id === 'baraat') {
    // the groom's turban with a plume
    blob('#f8b13a', () => {
      ctx.moveTo(-0.56, 0.3);
      ctx.bezierCurveTo(-0.72, -0.34, -0.2, -0.56, 0.04, -0.42);
      ctx.bezierCurveTo(0.5, -0.5, 0.7, -0.04, 0.54, 0.3);
      ctx.quadraticCurveTo(0, 0.56, -0.56, 0.3);
    });
    stroke('#c8501c', 0.06, () => {
      for (const k of [0, 1, 2]) {
        ctx.moveTo(-0.56 + k * 0.05, 0.22 - k * 0.2);
        ctx.quadraticCurveTo(0.06, 0.1 - k * 0.22, 0.5 - k * 0.04, -0.02 - k * 0.14);
      }
    });
    stroke(paper, 0.07, () => {
      ctx.moveTo(0.02, -0.26);
      ctx.quadraticCurveTo(-0.06, -0.62, 0.2, -0.8);
    });
    blob('#e01f2d', () => ctx.arc(0.02, -0.16, 0.11, 0, TAU));
    blob(gold, () => ctx.arc(0.02, -0.16, 0.05, 0, TAU));
  } else if (id === 'phere') {
    // the sacred fire in its altar
    for (const [x, h, w, c] of [[-0.2, 0.5, 0.15, '#ff9a2e'], [0.2, 0.54, 0.15, '#ff9a2e'], [0, 0.84, 0.22, '#ffb52e'], [0, 0.5, 0.11, '#fff0a0']] as const)
      blob(c, () => {
        ctx.moveTo(x, 0.16 - h);
        ctx.bezierCurveTo(x + w * 1.5, 0.16 - h * 0.4, x + w, 0.16, x, 0.18);
        ctx.bezierCurveTo(x - w, 0.16, x - w * 1.5, 0.16 - h * 0.4, x, 0.16 - h);
      });
    blob('#b4441c', () => {
      ctx.moveTo(-0.56, 0.16);
      ctx.lineTo(0.56, 0.16);
      ctx.lineTo(0.4, 0.58);
      ctx.lineTo(-0.4, 0.58);
    });
    stroke(gold, 0.05, () => {
      ctx.moveTo(-0.52, 0.28);
      ctx.lineTo(0.52, 0.28);
      ctx.moveTo(-0.46, 0.44);
      ctx.lineTo(0.46, 0.44);
    });
  } else if (id === 'vidai') {
    // palanquin
    stroke(gold, 0.07, () => {
      ctx.moveTo(-0.82, -0.24);
      ctx.quadraticCurveTo(0, -0.44, 0.82, -0.24);
    });
    blob('#e0324a', () => {
      ctx.moveTo(-0.5, -0.12);
      ctx.quadraticCurveTo(0, -0.62, 0.5, -0.12);
    });
    blob(paper, () => ctx.rect(-0.44, -0.12, 0.88, 0.5));
    blob('#e0324a', () => {
      ctx.moveTo(-0.44, -0.12);
      ctx.quadraticCurveTo(-0.2, 0.12, -0.36, 0.38);
      ctx.lineTo(-0.44, 0.38);
      ctx.moveTo(0.44, -0.12);
      ctx.quadraticCurveTo(0.2, 0.12, 0.36, 0.38);
      ctx.lineTo(0.44, 0.38);
    });
    blob('#a86a10', () => ctx.rect(-0.52, 0.36, 1.04, 0.1));
    for (let i = -3; i <= 3; i++) blob(gold, () => ctx.arc(i * 0.15, -0.09, 0.04, 0, TAU));
  } else {
    // the wedding meal: a plate with bowls
    blob(paper, () => ctx.arc(0, 0.04, 0.62, 0, TAU));
    stroke('#d9b25a', 0.05, () => ctx.arc(0, 0.04, 0.53, 0, TAU));
    for (const [a, c] of [[-2.5, '#e8912a'], [-1.57, '#4c9a3c'], [-0.64, '#c43a2a']] as const) {
      blob('#c99a3a', () => ctx.arc(Math.cos(a) * 0.32, 0.04 + Math.sin(a) * 0.32, 0.155, 0, TAU));
      blob(c, () => ctx.arc(Math.cos(a) * 0.32, 0.04 + Math.sin(a) * 0.32, 0.11, 0, TAU));
    }
    blob('#f7e7a8', () => ctx.ellipse(-0.12, 0.28, 0.24, 0.14, 0, 0, TAU));
    blob('#e7a83a', () => ctx.arc(0.26, 0.24, 0.12, 0, TAU));
  }
  ctx.restore();
}

/** Blend of two #rrggbb colours. */
export function mix(a: string, b: string, k: number): string {
  const pa = hexRgb(a).split(',').map(Number);
  const pb = hexRgb(b).split(',').map(Number);
  return `#${pa.map((v, i) => Math.round(v + (pb[i] - v) * k).toString(16).padStart(2, '0')).join('')}`;
}

// ── Moving effects (the same on every play: no randomness) ───────────────────

const spread = (i: number, k: number) => ((i * k) % 101) / 101;

/** Falling rose and marigold petals. */
export function fallingPetals(ctx: Ctx, W: number, H: number, t: number, n = 26) {
  const colors = ['#f7c331', '#f39c12', '#e2591b', '#e8506a', '#f58ba0'];
  ctx.save();
  for (let i = 0; i < n; i++) {
    const speed = 0.07 + spread(i, 37) * 0.06;
    const y = ((t * speed + spread(i, 61)) % 1.1) * H - H * 0.05;
    const x = spread(i, 29) * W + Math.sin(t * 1.3 + i) * W * 0.04;
    const s = W * (0.011 + spread(i, 13) * 0.011);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(t * (0.8 + spread(i, 17)) + i);
    ctx.scale(1, 0.45 + 0.55 * Math.abs(Math.sin(t * 2 + i)));
    ctx.globalAlpha *= 0.85;
    ctx.fillStyle = colors[i % colors.length];
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.bezierCurveTo(s * 0.9, -s * 0.6, s * 0.7, s * 0.7, 0, s);
    ctx.bezierCurveTo(-s * 0.7, s * 0.7, -s * 0.9, -s * 0.6, 0, -s);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

/** Gold dust: small stars that rise and twinkle. */
export function goldDust(ctx: Ctx, W: number, H: number, t: number, n = 44, color = '#ffe9a8') {
  ctx.save();
  ctx.fillStyle = color;
  const base = ctx.globalAlpha;
  for (let i = 0; i < n; i++) {
    const y = H - ((t * (0.03 + spread(i, 41) * 0.05) + spread(i, 59)) % 1) * H;
    const x = spread(i, 31) * W + Math.sin(t * 0.7 + i * 1.7) * W * 0.02;
    const tw = 0.5 + 0.5 * Math.sin(t * (2 + spread(i, 23) * 3) + i * 2.1);
    const s = W * (0.003 + spread(i, 19) * 0.009) * (0.5 + tw * 0.7);
    ctx.globalAlpha = base * (0.25 + 0.75 * tw);
    ctx.beginPath();
    ctx.moveTo(x, y - s);
    ctx.quadraticCurveTo(x, y, x + s, y);
    ctx.quadraticCurveTo(x, y, x, y + s);
    ctx.quadraticCurveTo(x, y, x - s, y);
    ctx.quadraticCurveTo(x, y, x, y - s);
    ctx.fill();
  }
  ctx.restore();
}

// ── Flowers, lamps and the mandap ────────────────────────────────────────────

/** A full rose seen from above: rings of petals that get darker towards the heart. */
export function rose(ctx: Ctx, x: number, y: number, r: number, light: string, deep: string, turn = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  for (const [n, at, size, k] of [[8, 0.62, 0.48, 0], [7, 0.44, 0.42, 0.28], [5, 0.26, 0.34, 0.55], [3, 0.12, 0.24, 0.8]] as const) {
    for (let i = 0; i < n; i++) {
      ctx.save();
      ctx.rotate((i * TAU) / n + at * 5);
      ctx.translate(0, -at * r);
      const g = ctx.createLinearGradient(0, -size * r, 0, size * r);
      g.addColorStop(0, mix(light, deep, k * 0.75));
      g.addColorStop(1, mix(light, deep, Math.min(1, k + 0.45)));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(0, 0, size * r * 0.95, size * r * 0.8, 0, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = mix(light, '#ffffff', 0.4);
      ctx.globalAlpha = 0.5;
      ctx.lineWidth = Math.max(0.5, r * 0.018);
      ctx.beginPath();
      ctx.ellipse(0, 0, size * r * 0.95, size * r * 0.8, 0, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
      ctx.restore();
    }
  }
  ctx.fillStyle = mix(deep, '#000000', 0.15);
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.09, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function leaf(ctx: Ctx, x: number, y: number, len: number, a: number, light: string, deep: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a);
  ctx.fillStyle = vGrad(ctx, -len, 0, [light, deep]);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(len * 0.34, -len * 0.3, len * 0.26, -len * 0.75, 0, -len);
  ctx.bezierCurveTo(-len * 0.26, -len * 0.75, -len * 0.34, -len * 0.3, 0, 0);
  ctx.fill();
  ctx.strokeStyle = mix(deep, '#ffffff', 0.35);
  ctx.lineWidth = Math.max(0.5, len * 0.018);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -len * 0.86);
  ctx.stroke();
  ctx.restore();
}

/** Roses, leaves and gold sprigs for a corner; drawn for the top left, turned by `quarter`. */
export function bouquet(ctx: Ctx, x: number, y: number, s: number, quarter: number, petals: readonly [string, string, string], green: readonly [string, string], gold: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((quarter * Math.PI) / 2);
  ctx.strokeStyle = gold;
  ctx.fillStyle = gold;
  ctx.lineWidth = Math.max(0.8, s * 0.012);
  for (const [bx, by, a, n] of [[0.62, 0.2, 1.4, 7], [0.2, 0.62, 3.3, 7]] as const) {
    for (let i = 0; i < n; i++) {
      const d = s * (0.22 + i * 0.1);
      const bend = a + Math.sin(i * 0.6) * 0.1;
      const px = bx * s + Math.sin(bend) * d;
      const py = by * s - Math.cos(bend) * d;
      ctx.beginPath();
      ctx.moveTo(bx * s + Math.sin(bend) * (d - s * 0.1), by * s - Math.cos(bend) * (d - s * 0.1));
      ctx.lineTo(px, py);
      ctx.stroke();
      for (const e of [-0.7, 0.7]) {
        ctx.beginPath();
        ctx.ellipse(px + Math.sin(bend + e) * s * 0.045, py - Math.cos(bend + e) * s * 0.045, s * 0.016, s * 0.036, bend + e, 0, TAU);
        ctx.fill();
      }
    }
  }
  for (const [lx, ly, a, l] of [[0.5, 0.2, 1.2, 0.42], [0.62, 0.28, 1.75, 0.5], [0.2, 0.5, 3.5, 0.42], [0.28, 0.62, 2.95, 0.5], [0.46, 0.46, 2.35, 0.44], [0.4, 0.12, 0.75, 0.3], [0.12, 0.4, 3.95, 0.3]] as const)
    leaf(ctx, lx * s, ly * s, l * s, a, green[0], green[1]);
  rose(ctx, 0.14 * s, 0.14 * s, 0.26 * s, petals[1], petals[2], 0.4);
  rose(ctx, 0.5 * s, 0.17 * s, 0.22 * s, petals[0], petals[1], 1.2);
  rose(ctx, 0.17 * s, 0.5 * s, 0.22 * s, petals[0], petals[1], 2.1);
  rose(ctx, 0.4 * s, 0.4 * s, 0.17 * s, petals[1], petals[2], 0.2);
  for (const [bx, by, r] of [[0.76, 0.1, 0.1], [0.1, 0.76, 0.1], [0.6, 0.4, 0.07], [0.4, 0.62, 0.07]] as const) rose(ctx, bx * s, by * s, r * s, petals[0], petals[2], bx * 7);
  ctx.restore();
}

/** Wedding canopy: draped roof, flower pillars and the sacred fire. */
export function mandap(ctx: Ctx, cx: number, base: number, s: number, cloth: string, gold: readonly string[], t = 0) {
  const w = s * 0.62;
  const top = base - s * 0.72;
  glow(ctx, cx, base - s * 0.2, s * 0.6, '#ffc857', 0.35);
  // platform
  ctx.fillStyle = vGrad(ctx, base - s * 0.07, base, [gold[0], gold[1], gold[2]]);
  roundRect(ctx, cx - w * 1.12, base - s * 0.06, w * 2.24, s * 0.06, s * 0.015);
  ctx.fill();
  ctx.fillStyle = mix(cloth, '#000000', 0.1);
  ctx.fillRect(cx - w, base - s * 0.1, w * 2, s * 0.045);
  // pillars wound with marigold
  for (const px of [-0.92, -0.5, 0.5, 0.92]) {
    const x = cx + px * w;
    ctx.fillStyle = gold[1];
    ctx.fillRect(x - s * 0.018, top, s * 0.036, base - s * 0.1 - top);
    for (let i = 0; i < 15; i++) {
      ctx.fillStyle = MARIGOLD[i % 3];
      ctx.beginPath();
      ctx.arc(x + Math.sin(i * 1.5) * s * 0.014, top + s * 0.02 + i * s * 0.041, s * 0.023, 0, TAU);
      ctx.fill();
    }
  }
  // draped curtains
  for (const d of [-1, 1]) {
    ctx.fillStyle = vGrad(ctx, top, base - s * 0.2, [mix(cloth, '#ffffff', 0.18), cloth]);
    ctx.beginPath();
    ctx.moveTo(cx + d * w * 0.92, top);
    ctx.lineTo(cx + d * w * 0.3, top);
    ctx.quadraticCurveTo(cx + d * w * 0.42, top + s * 0.28, cx + d * w * 0.86, top + s * 0.33);
    ctx.quadraticCurveTo(cx + d * w * 0.7, top + s * 0.46, cx + d * w * 0.9, base - s * 0.12);
    ctx.lineTo(cx + d * w * 0.98, base - s * 0.12);
    ctx.closePath();
    ctx.fill();
  }
  // roof
  ctx.fillStyle = vGrad(ctx, top - s * 0.3, top, [mix(cloth, '#ffffff', 0.28), cloth, mix(cloth, '#000000', 0.22)]);
  ctx.beginPath();
  ctx.moveTo(cx - w * 1.1, top + s * 0.02);
  ctx.quadraticCurveTo(cx - w * 0.5, top - s * 0.06, cx - w * 0.28, top - s * 0.18);
  ctx.quadraticCurveTo(cx - w * 0.1, top - s * 0.24, cx, top - s * 0.31);
  ctx.quadraticCurveTo(cx + w * 0.1, top - s * 0.24, cx + w * 0.28, top - s * 0.18);
  ctx.quadraticCurveTo(cx + w * 0.5, top - s * 0.06, cx + w * 1.1, top + s * 0.02);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = gold[1];
  ctx.lineWidth = Math.max(1, s * 0.012);
  ctx.stroke();
  ctx.fillStyle = gold[0];
  ctx.beginPath();
  ctx.arc(cx, top - s * 0.34, s * 0.028, 0, TAU);
  ctx.fill();
  drawToran(ctx, cx - w * 0.98, cx + w * 0.98, top + s * 0.02, s * 0.016, 9, 4);
  // fire altar
  const f = 1 + Math.sin(t * 9) * 0.06;
  for (const [h, fw, c] of [[0.24, 0.075, '#f9701c'], [0.17, 0.05, '#ffb52e'], [0.1, 0.028, '#fff0a0']] as const) {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.moveTo(cx, base - s * (0.16 + h * f));
    ctx.bezierCurveTo(cx + fw * s * 1.5, base - s * (0.16 + h * 0.4), cx + fw * s, base - s * 0.16, cx, base - s * 0.155);
    ctx.bezierCurveTo(cx - fw * s, base - s * 0.16, cx - fw * s * 1.5, base - s * (0.16 + h * 0.4), cx, base - s * (0.16 + h * f));
    ctx.fill();
  }
  ctx.fillStyle = '#a8401a';
  ctx.beginPath();
  ctx.moveTo(cx - s * 0.12, base - s * 0.17);
  ctx.lineTo(cx + s * 0.12, base - s * 0.17);
  ctx.lineTo(cx + s * 0.085, base - s * 0.1);
  ctx.lineTo(cx - s * 0.085, base - s * 0.1);
  ctx.closePath();
  ctx.fill();
}
