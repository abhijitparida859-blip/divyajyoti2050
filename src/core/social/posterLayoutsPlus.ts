// ============================================================================
//  POSTER LAYOUTS, SECOND SET (owner's pick, 21 Dec 2026) — seven photos that look
//  really different from each other, all drawn by the app on a Canvas:
//   • photoframe — the user's photo in a garland ring (a drawn medallion without one)
//   • family     — "from the family": fireworks, diyas, the family's name large
//   • shop       — "from the shop": logo, shop name, number on a toran banner
//   • folkart    — the state's own folk art round the page (Odisha Pattachitra style,
//                  Madhubani style, Warli style, Kolam style, else a rangoli border)
//   • festive    — the scene fills the page, the festival's own touch (kites, diyas…)
//   • scenefull  — the scene fills the page, words above and a small card below
//   • fullstatus — full-screen Status page (drawn 1080×1920 for the Status shape)
//  Words come from posterContent.ts only (engine values, the app's own texts). No word is
//  ever cut: a long name or line gets smaller and moves to the next line instead.
// ============================================================================
import { generateQrMatrix } from '../qr/offlineQrGenerator';
import { APP_PLAY_STORE_URL } from '../appLinks';
import type { LangCode } from './royalWishCatalog';
import type { LuxuryThemePalette } from './royalWishVideoEngine';
import type { ScenicFrameMeta } from './scenicFramesCatalog';
import type { PosterContent, PosterRow } from './posterContent';
import { drawScenicLandscape } from './scenicCanvasPainter';

export type PosterLayoutPlusId = 'photoframe' | 'family' | 'shop' | 'folkart' | 'festive' | 'scenefull' | 'fullstatus';

export interface PlusImages {
  logo: HTMLImageElement | null;
  recipient: HTMLImageElement | null;
  sender: HTMLImageElement | null;
}

type Ctx = CanvasRenderingContext2D;
const TAU = Math.PI * 2;
const SANS = 'system-ui, "Noto Sans Oriya", "Noto Sans Devanagari", sans-serif';
const SERIF = 'Georgia, "Noto Serif Oriya", "Noto Serif Devanagari", serif';
/** Display letters for big titles (falls back to the serif where the font is missing). */
const DISPLAY = '"Yatra One", "Noto Serif Oriya", "Noto Serif Devanagari", Georgia, serif';

// ── Text that is never cut ────────────────────────────────────────────────────

export interface TextOpts {
  size: number;
  min: number;
  family: string;
  weight?: string;
  color: string;
  maxW: number;
  maxLines?: number;
  lead?: number;
  align?: CanvasTextAlign;
  stroke?: [string, number];
  shadow?: string;
}

function breakLines(ctx: Ctx, s: string, maxW: number): string[] {
  const out: string[] = [];
  for (const part of (s || '').split('\n')) {
    const words = part.replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
    let cur = '';
    for (const w of words) {
      const cand = cur ? `${cur} ${w}` : w;
      if (!cur || ctx.measureText(cand).width <= maxW) cur = cand;
      else {
        out.push(cur);
        cur = w;
      }
    }
    if (cur) out.push(cur);
  }
  return out;
}

/** The size and lines that fit: smaller first, then more lines; never a cut word. */
export function layoutText(ctx: Ctx, s: string, o: TextOpts): { px: number; lines: string[] } {
  const weight = o.weight || '700';
  const maxLines = o.maxLines ?? 2;
  const floor = Math.max(18, Math.floor(o.min * 0.72));
  let px = o.size;
  for (;;) {
    ctx.font = `${weight} ${px}px ${o.family}`;
    const lines = breakLines(ctx, s, o.maxW);
    const widest = Math.max(0, ...lines.map((l) => ctx.measureText(l).width));
    const ok = widest <= o.maxW && lines.length <= maxLines;
    if (ok) return { px, lines };
    // Below the wanted minimum only to keep every word, never below the floor
    if (px <= o.min && lines.length <= maxLines + 1 && widest <= o.maxW) return { px, lines };
    if (px <= floor) return { px, lines };
    px -= 2;
  }
}

/** Draws from `top`; returns the y under the last line. */
export function drawText(ctx: Ctx, s: string, x: number, top: number, o: TextOpts): number {
  if (!s) return top;
  const { px, lines } = layoutText(ctx, s, o);
  const lh = px * (o.lead ?? 1.3);
  ctx.save();
  ctx.font = `${o.weight || '700'} ${px}px ${o.family}`;
  ctx.textAlign = o.align || 'center';
  ctx.textBaseline = 'middle';
  lines.forEach((ln, i) => {
    const y = top + lh * i + lh / 2;
    if (o.shadow) {
      ctx.shadowColor = o.shadow;
      ctx.shadowBlur = px * 0.35;
    }
    if (o.stroke) {
      ctx.lineJoin = 'round';
      ctx.lineWidth = o.stroke[1];
      ctx.strokeStyle = o.stroke[0];
      ctx.strokeText(ln, x, y);
    }
    ctx.fillStyle = o.color;
    ctx.fillText(ln, x, y);
  });
  ctx.restore();
  return top + lh * lines.length;
}

/** Height the text will take. */
export function textHeight(ctx: Ctx, s: string, o: TextOpts): number {
  if (!s) return 0;
  const { px, lines } = layoutText(ctx, s, o);
  return px * (o.lead ?? 1.3) * lines.length;
}

/** Draws centred on `mid`. */
function drawTextMid(ctx: Ctx, s: string, x: number, mid: number, o: TextOpts): number {
  return drawText(ctx, s, x, mid - textHeight(ctx, s, o) / 2, o);
}

// ── Small drawings ────────────────────────────────────────────────────────────

function rng(seed: number) {
  let s = seed >>> 0;
  return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
}
function lin(ctx: Ctx, x0: number, y0: number, x1: number, y1: number, stops: [number, string][]) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  stops.forEach(([o, c]) => g.addColorStop(o, c));
  return g;
}
function rad(ctx: Ctx, x: number, y: number, r0: number, r1: number, stops: [number, string][]) {
  const g = ctx.createRadialGradient(x, y, r0, x, y, r1);
  stops.forEach(([o, c]) => g.addColorStop(o, c));
  return g;
}
function rrect(ctx: Ctx, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

export function drawStars(ctx: Ctx, W: number, H: number, n: number, seed: number) {
  const r = rng(seed);
  ctx.save();
  for (let i = 0; i < n; i++) {
    ctx.globalAlpha = 0.35 + r() * 0.6;
    ctx.fillStyle = '#fff8e0';
    ctx.beginPath();
    ctx.arc(r() * W, r() * H, 0.6 + r() * 2.2, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

export function drawSun(ctx: Ctx, x: number, y: number, r: number, rays = true, turn = 0) {
  ctx.save();
  ctx.fillStyle = rad(ctx, x, y, r * 0.2, r * 4, [[0, 'rgba(255,236,170,0.8)'], [0.3, 'rgba(255,170,60,0.3)'], [1, 'rgba(255,120,40,0)']]);
  ctx.beginPath();
  ctx.arc(x, y, r * 4, 0, TAU);
  ctx.fill();
  if (rays) {
    ctx.translate(x, y);
    ctx.rotate(turn);
    for (let i = 0; i < 24; i++) {
      ctx.rotate(TAU / 24);
      ctx.fillStyle = 'rgba(255,240,200,0.07)';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(r * 9, -r * 0.35);
      ctx.lineTo(r * 9, r * 0.35);
      ctx.fill();
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }
  ctx.restore();
  ctx.fillStyle = rad(ctx, x - r * 0.3, y - r * 0.3, r * 0.1, r, [[0, '#fff6cf'], [0.6, '#ffd36b'], [1, '#ff9d2e']]);
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
}

/** A clay diya; `flame` 0 = not lit, 1 = full flame. */
export function drawDiya(ctx: Ctx, x: number, y: number, s: number, flame = 1, wobble = 0) {
  ctx.save();
  ctx.translate(x, y);
  if (flame > 0) {
    ctx.fillStyle = rad(ctx, 0, -s * 0.9, 0, s * 2.6, [[0, `rgba(255,200,90,${0.5 * flame})`], [1, 'rgba(255,140,40,0)']]);
    ctx.beginPath();
    ctx.arc(0, -s * 0.9, s * 2.6, 0, TAU);
    ctx.fill();
  }
  ctx.fillStyle = lin(ctx, 0, -s * 0.2, 0, s * 0.5, [[0, '#e07a2a'], [1, '#8a3410']]);
  ctx.beginPath();
  ctx.moveTo(-s, -s * 0.15);
  ctx.quadraticCurveTo(0, s * 0.85, s, -s * 0.15);
  ctx.quadraticCurveTo(s * 1.15, -s * 0.35, s * 0.75, -s * 0.2);
  ctx.lineTo(-s * 0.75, -s * 0.2);
  ctx.quadraticCurveTo(-s * 1.15, -s * 0.35, -s, -s * 0.15);
  ctx.fill();
  ctx.strokeStyle = '#ffd27a';
  ctx.lineWidth = Math.max(1.5, s * 0.06);
  ctx.beginPath();
  ctx.moveTo(-s * 0.8, -s * 0.05);
  ctx.quadraticCurveTo(0, s * 0.45, s * 0.8, -s * 0.05);
  ctx.stroke();
  if (flame > 0) {
    const w = wobble * 0.08;
    ctx.scale(flame, flame);
    ctx.fillStyle = lin(ctx, 0, -s * 1.5, 0, -s * 0.3, [[0, '#fff6d0'], [0.5, '#ffc44d'], [1, '#ff7a1a']]);
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.25);
    ctx.bezierCurveTo(s * 0.35, -s * 0.55, s * (0.15 + w), -s * 1.1, s * w, -s * 1.55);
    ctx.bezierCurveTo(-s * (0.15 - w), -s * 1.1, -s * 0.35, -s * 0.55, 0, -s * 0.25);
    ctx.fill();
  }
  ctx.restore();
}

export function drawFlower(ctx: Ctx, x: number, y: number, r: number, petals: number, c1: string, c2: string, rot = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  for (let i = 0; i < petals; i++) {
    ctx.rotate(TAU / petals);
    ctx.fillStyle = i % 2 ? c1 : c2;
    ctx.beginPath();
    ctx.ellipse(r * 0.55, 0, r * 0.5, r * 0.22, 0, 0, TAU);
    ctx.fill();
  }
  ctx.fillStyle = '#ffde59';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.25, 0, TAU);
  ctx.fill();
  ctx.restore();
}

export function drawMarigold(ctx: Ctx, x: number, y: number, r: number, seed: number) {
  const q = rng(seed);
  for (let k = 3; k >= 1; k--) {
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * TAU + q();
      ctx.fillStyle = k === 3 ? '#e8590c' : k === 2 ? '#f76707' : '#fd9a1c';
      ctx.beginPath();
      ctx.ellipse(x + Math.cos(a) * r * k * 0.25, y + Math.sin(a) * r * k * 0.25, r * 0.32, r * 0.2, a, 0, TAU);
      ctx.fill();
    }
  }
  ctx.fillStyle = '#ffd43b';
  ctx.beginPath();
  ctx.arc(x, y, r * 0.18, 0, TAU);
  ctx.fill();
}

export function drawGarland(ctx: Ctx, x0: number, x1: number, y: number, sag: number, r: number, seed: number) {
  const n = Math.max(2, Math.floor((x1 - x0) / (r * 1.5)));
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const x = x0 + (x1 - x0) * u;
    const yy = y + Math.sin(u * Math.PI) * sag;
    ctx.fillStyle = '#2f9e44';
    ctx.beginPath();
    ctx.ellipse(x, yy + r * 0.8, r * 0.5, r * 0.22, 0.6, 0, TAU);
    ctx.fill();
    drawMarigold(ctx, x, yy, r, seed + i);
  }
}

function toranDrops(ctx: Ctx, x0: number, x1: number, y: number, r: number, seed: number) {
  const n = Math.max(2, Math.floor((x1 - x0) / (r * 4)));
  for (let i = 0; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n;
    ctx.strokeStyle = '#ffd27a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y + r * 3);
    ctx.stroke();
    drawMarigold(ctx, x, y + r * 1.2, r * 0.8, seed + i);
    ctx.fillStyle = '#2f9e44';
    ctx.beginPath();
    ctx.moveTo(x, y + r * 2.2);
    ctx.quadraticCurveTo(x + r * 0.8, y + r * 3, x, y + r * 3.9);
    ctx.quadraticCurveTo(x - r * 0.8, y + r * 3, x, y + r * 2.2);
    ctx.fill();
  }
}

export function drawKite(ctx: Ctx, x: number, y: number, s: number, rot: number, c1: string, c2: string, tail = true, sway = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.fillStyle = c1;
  ctx.beginPath();
  ctx.moveTo(0, -s);
  ctx.lineTo(s * 0.8, 0);
  ctx.lineTo(0, s);
  ctx.lineTo(-s * 0.8, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = c2;
  ctx.beginPath();
  ctx.moveTo(0, -s);
  ctx.lineTo(s * 0.8, 0);
  ctx.lineTo(0, 0);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0, s);
  ctx.lineTo(-s * 0.8, 0);
  ctx.lineTo(0, 0);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -s);
  ctx.lineTo(0, s);
  ctx.moveTo(-s * 0.8, 0);
  ctx.quadraticCurveTo(0, -s * 0.35, s * 0.8, 0);
  ctx.stroke();
  if (tail) {
    ctx.strokeStyle = c2;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, s);
    for (let i = 1; i < 8; i++) ctx.lineTo(Math.sin(i * 1.3 + sway) * s * 0.18, s + i * s * 0.18);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawLotus(ctx: Ctx, x: number, y: number, s: number, c1 = '#e64980', c2 = '#f783ac') {
  for (let i = -3; i <= 3; i++) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(i * 0.32);
    ctx.fillStyle = Math.abs(i) % 2 ? c1 : c2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(s * 0.35, -s * 0.6, 0, -s * 1.1);
    ctx.quadraticCurveTo(-s * 0.35, -s * 0.6, 0, 0);
    ctx.fill();
    ctx.restore();
  }
}

/** A temple silhouette (tall curved tower with a stepped hall beside it). */
export function drawTemple(ctx: Ctx, x: number, base: number, h: number, color: string) {
  ctx.save();
  ctx.fillStyle = color;
  const w = h * 0.42;
  ctx.beginPath();
  ctx.moveTo(x - w / 2, base);
  ctx.lineTo(x - w / 2, base - h * 0.25);
  ctx.bezierCurveTo(x - w / 2, base - h * 0.75, x - w * 0.22, base - h * 0.9, x - w * 0.12, base - h * 0.92);
  ctx.lineTo(x + w * 0.12, base - h * 0.92);
  ctx.bezierCurveTo(x + w * 0.22, base - h * 0.9, x + w / 2, base - h * 0.75, x + w / 2, base - h * 0.25);
  ctx.lineTo(x + w / 2, base);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x, base - h * 0.95, w * 0.2, h * 0.04, 0, 0, TAU);
  ctx.fill();
  ctx.fillRect(x - 3, base - h * 1.08, 6, h * 0.12);
  ctx.beginPath();
  ctx.moveTo(x + 3, base - h * 1.08);
  ctx.lineTo(x + h * 0.12, base - h * 1.05);
  ctx.lineTo(x + 3, base - h * 1.02);
  ctx.fill();
  const mw = w * 0.9;
  const mx = x - w / 2 - mw;
  ctx.fillRect(mx, base - h * 0.3, mw, h * 0.3);
  for (let k = 0; k < 4; k++) {
    const tw = mw * (1.08 - k * 0.22);
    const ty = base - h * 0.3 - k * h * 0.065;
    ctx.fillRect(mx + (mw - tw) / 2, ty - h * 0.055, tw, h * 0.055);
  }
  ctx.restore();
}

function firework(ctx: Ctx, x: number, y: number, R: number, color: string) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * TAU;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * R * 0.25, y + Math.sin(a) * R * 0.25);
    ctx.lineTo(x + Math.cos(a) * R, y + Math.sin(a) * R);
    ctx.stroke();
  }
  ctx.restore();
}

function ornateRing(ctx: Ctx, x: number, y: number, r: number, pal: LuxuryThemePalette) {
  ctx.save();
  ctx.strokeStyle = lin(ctx, x - r, y - r, x + r, y + r, [[0, '#fff1b8'], [0.5, '#d4a017'], [1, '#8a5a00']]);
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(x, y, r + 8, 0, TAU);
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#ffe08a';
  ctx.beginPath();
  ctx.arc(x, y, r + 26, 0, TAU);
  ctx.stroke();
  ctx.restore();
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * TAU;
    drawFlower(ctx, x + Math.cos(a) * (r + 44), y + Math.sin(a) * (r + 44), 22, 8, i % 2 ? pal.floralSecondary : '#ffd43b', i % 2 ? pal.floralPrimary : '#fab005', a);
  }
}

function circleImage(ctx: Ctx, img: HTMLImageElement, cx: number, cy: number, r: number) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, TAU);
  ctx.clip();
  const s = Math.min(img.width || 1, img.height || 1);
  ctx.drawImage(img, ((img.width || s) - s) / 2, ((img.height || s) - s) / 2, s, s, cx - r, cy - r, r * 2, r * 2);
  ctx.restore();
}

function roundImage(ctx: Ctx, img: HTMLImageElement, x: number, y: number, w: number, h: number, r: number) {
  ctx.save();
  rrect(ctx, x, y, w, h, r);
  ctx.clip();
  const scale = Math.max(w / (img.width || 1), h / (img.height || 1));
  const dw = (img.width || 1) * scale;
  const dh = (img.height || 1) * scale;
  ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
  ctx.restore();
}

/** A drawn medallion where there is no photo: lotus, Om and a rangoli ring. Never a made-up face. */
function medallion(ctx: Ctx, cx: number, cy: number, r: number, pal: LuxuryThemePalette) {
  ctx.fillStyle = rad(ctx, cx, cy, 0, r, [[0, '#fff3d0'], [0.7, '#f4d79b'], [1, '#d9a441']]);
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, TAU);
  ctx.fill();
  for (let ring = 0; ring < 2; ring++) {
    const rr2 = r * (0.78 - ring * 0.22);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU + ring * 0.2;
      ctx.fillStyle = ring ? pal.floralPrimary : pal.floralSecondary;
      ctx.beginPath();
      ctx.ellipse(cx + Math.cos(a) * rr2, cy + Math.sin(a) * rr2, r * 0.09, r * 0.04, a, 0, TAU);
      ctx.fill();
    }
  }
  ctx.font = `700 ${Math.round(r * 0.62)}px ${SERIF}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#7a2e0b';
  ctx.fillText('ॐ', cx, cy + r * 0.04);
}

function qr(ctx: Ctx, x: number, y: number, size: number) {
  try {
    const m = generateQrMatrix(APP_PLAY_STORE_URL);
    const n = m.length;
    if (!n) return;
    ctx.save();
    ctx.fillStyle = '#ffffff';
    rrect(ctx, x - 6, y - 6, size + 12, size + 12, 12);
    ctx.fill();
    const cell = size / n;
    ctx.fillStyle = '#050738';
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (m[r][c]) ctx.fillRect(x + Math.floor(c * cell), y + Math.floor(r * cell), Math.ceil(cell), Math.ceil(cell));
    ctx.restore();
  } catch {
    /* the QR is decoration; never block the poster */
  }
}

/** App band at the bottom: logo, app name, "scan the QR" and the Play QR. Returns its top. */
function appBand(ctx: Ctx, W: number, H: number, c: PosterContent, img: PlusImages, dark = true, inset = 0): number {
  const h = 116;
  const y = H - h - inset;
  ctx.save();
  ctx.fillStyle = dark ? 'rgba(10,6,2,0.78)' : 'rgba(255,248,235,0.94)';
  if (inset) rrect(ctx, inset, y, W - inset * 2, h, 24);
  else {
    ctx.beginPath(); // a fresh path: the last card's path must not be filled again
    ctx.rect(0, y, W, h);
  }
  ctx.fill();
  ctx.restore();
  const x0 = inset + 26;
  if (img.logo) circleImage(ctx, img.logo, x0 + 36, y + h / 2, 36);
  const q = 86;
  qr(ctx, W - inset - q - 24, y + (h - q) / 2, q);
  const tx = x0 + (img.logo ? 88 : 0);
  const tw = W - inset - q - 48 - tx;
  const ink = dark ? '#ffd27a' : '#7a2e0b';
  const sub = dark ? '#f1e3c4' : '#5c3b1e';
  drawText(ctx, c.footer.title, tx, y + 16, { size: 30, min: 24, family: SANS, weight: '800', color: ink, maxW: tw, maxLines: 1, align: 'left', lead: 1.25 });
  drawText(ctx, c.footer.sub, tx, y + 62, { size: 25, min: 22, family: SANS, weight: '600', color: sub, maxW: tw, maxLines: 1, align: 'left', lead: 1.25 });
  return y;
}

// ── What each poster says ─────────────────────────────────────────────────────

function headline(c: PosterContent): string {
  if (c.kind === 'panchang') return c.tithi;
  if (c.couple) return `${c.couple.p1} & ${c.couple.p2}`;
  return c.title;
}
function subline(c: PosterContent): string {
  if (c.kind === 'panchang') return c.dateText;
  if (c.couple) return c.couple.intro;
  return c.recipientName;
}
function bodyText(c: PosterContent): string {
  if (c.kind === 'panchang') return c.verse?.meaning || c.verse?.sanskrit || c.smartLine;
  return c.blessing;
}
function metaLine(c: PosterContent, noDate = false): string {
  if (c.kind === 'panchang') return `${c.pakshaLine} · ${c.locText}`;
  return [c.eventLine, noDate ? c.tithi : `${c.dateText} · ${c.tithi}`].filter(Boolean).join('  ·  ');
}
function senderLine(c: PosterContent): string {
  return `${c.sender.kicker}: ${c.sender.title}`;
}
function tiles(c: PosterContent): PosterRow[] {
  return [{ label: c.rows[1]?.label ?? '', value: c.nakshatra, tone: 'plain' as const }, ...c.rows.slice(2)].filter((r) => r.value).slice(0, 4);
}
const tr = (lang: LangCode, or: string, hi: string, en: string) => (lang === 'or' ? or : lang === 'hi' ? hi : en);

function toneInk(tone: PosterRow['tone'], light: boolean, plain: string) {
  if (tone === 'good') return light ? '#15803D' : '#86EFAC';
  if (tone === 'bad') return light ? '#B91C1C' : '#FCA5A5';
  return plain;
}

/** Lines of words one under the other, in the middle of the space from `from` to `to` (never a half-empty page). */
function stack(ctx: Ctx, cx: number, from: number, to: number, parts: { text: string; gap?: number; o: TextOpts }[]) {
  const list = parts.filter((p) => p.text);
  const used = list.reduce((n, p) => n + textHeight(ctx, p.text, p.o) + (p.gap ?? 0), 0);
  const spare = Math.max(0, to - from - used);
  const air = Math.min(34, spare / (list.length + 2));
  let y = from + (spare - air * (list.length - 1)) / 2;
  for (const p of list) y = drawText(ctx, p.text, cx, y + (p.gap ?? 0), p.o) + air;
}

/** A 2×2 grid of Panchang tiles; returns the y under it. */
function rowGrid(ctx: Ctx, c: PosterContent, x: number, y: number, w: number, light: boolean, ink: { label: string; value: string; bg: string; border?: string }) {
  const list = tiles(c);
  const gap = 18;
  const tw = (w - gap) / 2;
  const th = 134;
  list.forEach((r, i) => {
    const tx = x + (i % 2) * (tw + gap);
    const ty = y + Math.floor(i / 2) * (th + gap);
    ctx.fillStyle = ink.bg;
    rrect(ctx, tx, ty, tw, th, 20);
    ctx.fill();
    if (ink.border) {
      ctx.strokeStyle = ink.border;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    drawText(ctx, r.label, tx + tw / 2, ty + 12, { size: 28, min: 24, family: SANS, weight: '600', color: ink.label, maxW: tw - 24, maxLines: 1, lead: 1.25 });
    drawText(ctx, r.value, tx + tw / 2, ty + 50, { size: 34, min: 22, family: SANS, weight: '800', color: toneInk(r.tone, light, ink.value), maxW: tw - 24, maxLines: 2, lead: 1.1 });
  });
  return y + Math.ceil(list.length / 2) * (th + gap) - gap;
}

// ── 1. Photo frame ────────────────────────────────────────────────────────────

function drawPhotoFrame(ctx: Ctx, W: number, H: number, c: PosterContent, pal: LuxuryThemePalette, frame: ScenicFrameMeta | undefined, img: PlusImages) {
  if (frame) drawScenicLandscape(ctx, W, H, frame, 1.8, false);
  ctx.fillStyle = lin(ctx, 0, 0, 0, H, [[0, 'rgba(40,6,24,0.55)'], [0.5, 'rgba(60,8,30,0.72)'], [1, 'rgba(25,4,16,0.9)']]);
  ctx.fillRect(0, 0, W, H);
  const r = rng(3);
  for (let i = 0; i < 60; i++) {
    const x = r() * W;
    const y = r() * H;
    if (x > 110 && x < W - 110 && y > 740 && y < 1230) continue;
    ctx.globalAlpha = 0.45;
    drawFlower(ctx, x, y, 10 + r() * 14, 6, pal.floralSecondary, pal.floralPrimary, r() * 6);
  }
  ctx.globalAlpha = 1;
  drawGarland(ctx, -20, W + 20, 34, 80, 24, 11);
  const cx = W / 2;
  const inner = W - 140;
  const bandTop = H - 116;
  const blocks: [string, TextOpts][] = [
    [headline(c), { size: 72, min: 46, family: DISPLAY, weight: '400', color: '#ffe08a', maxW: inner, maxLines: 2, lead: 1.2, stroke: ['rgba(70,10,30,0.9)', 8] }],
    [subline(c), { size: 54, min: 34, family: SERIF, weight: '700', color: '#ffffff', maxW: inner, maxLines: 2, lead: 1.2 }],
    [bodyText(c), { size: 36, min: 28, family: SANS, weight: '500', color: '#ffe3ec', maxW: inner - 40, maxLines: 3, lead: 1.35 }],
    [c.kind === 'panchang' ? c.rows.slice(2, 4).map((x) => `${x.label} ${x.value}`).join('  ·  ') : metaLine(c), { size: 30, min: 24, family: SANS, weight: '600', color: '#f6d9a8', maxW: inner, maxLines: 2, lead: 1.25 }],
    [c.sender.custom ? senderLine(c) : '', { size: 34, min: 26, family: SANS, weight: '700', color: '#ffd27a', maxW: inner, maxLines: 2, lead: 1.25 }],
  ];
  const need = blocks.reduce((sum, [t, o]) => sum + textHeight(ctx, t, o) + (t ? 10 : 0), 0);
  // The ring gets smaller when the words need the room
  let R = 210;
  while (R > 130 && 130 + R * 2 + 70 + need > bandTop - 20) R -= 10;
  const cy = 120 + R;
  ctx.fillStyle = rad(ctx, cx, cy, 40, 480, [[0, 'rgba(255,210,120,0.4)'], [1, 'rgba(255,210,120,0)']]);
  ctx.fillRect(0, 0, W, 900);
  ornateRing(ctx, cx, cy, R, pal);
  const photo = img.recipient || img.sender;
  if (photo) circleImage(ctx, photo, cx, cy, R);
  else medallion(ctx, cx, cy, R, pal);
  let y = cy + R + 60;
  const room = bandTop - 20 - y;
  y += Math.max(0, (room - need) / 2);
  for (const [t, o] of blocks) if (t) y = drawText(ctx, t, cx, y, o) + 10;
  appBand(ctx, W, H, c, img);
}

// ── 2. From the family ────────────────────────────────────────────────────────

function drawFamily(ctx: Ctx, W: number, H: number, c: PosterContent, pal: LuxuryThemePalette, frame: ScenicFrameMeta | undefined, img: PlusImages) {
  ctx.fillStyle = lin(ctx, 0, 0, 0, H, [[0, '#0b1340'], [0.6, '#1d2a6b'], [1, '#3a1f4f']]);
  ctx.fillRect(0, 0, W, H);
  if (frame) {
    ctx.save();
    ctx.globalAlpha = 0.28;
    drawScenicLandscape(ctx, W, H, frame, 1.8, false);
    ctx.restore();
  }
  drawStars(ctx, W, 700, 150, 5);
  if (!c.quiet) {
    firework(ctx, 130, 130, 90, '#ffd43b');
    firework(ctx, W - 140, 120, 100, '#ff8787');
    firework(ctx, W / 2, 70, 60, '#74c0fc');
  }
  const cx = W / 2;
  const inner = W - 180;
  let y = 210;
  if (c.kind === 'panchang') {
    y = drawText(ctx, c.date.weekday, cx, y, { size: 64, min: 40, family: DISPLAY, weight: '400', color: '#ffe08a', maxW: inner, maxLines: 1, shadow: 'rgba(255,200,80,0.6)' });
    y = drawText(ctx, c.tithi, cx, y + 6, { size: 90, min: 52, family: SERIF, weight: '800', color: '#ffffff', maxW: inner, maxLines: 2, lead: 1.15 });
    y = drawText(ctx, c.dateText, cx, y + 8, { size: 36, min: 28, family: SANS, weight: '600', color: '#dfe3ff', maxW: inner, maxLines: 2 });
  } else {
    y = drawText(ctx, headline(c), cx, y, { size: 96, min: 46, family: DISPLAY, weight: '400', color: '#ffe08a', maxW: inner, maxLines: 2, lead: 1.15, shadow: 'rgba(255,200,80,0.55)' });
    y = drawText(ctx, subline(c), cx, y + 6, { size: 54, min: 34, family: SERIF, weight: '700', color: '#ffffff', maxW: inner, maxLines: 2 });
  }
  y = drawText(ctx, bodyText(c), cx, y + 18, { size: 46, min: 28, family: SANS, weight: '500', color: '#e7e9ff', maxW: inner, maxLines: 4, lead: 1.4 });
  // An invitation without its day, time and place would be of no use
  if (c.eventLine) y = drawText(ctx, metaLine(c), cx, y + 14, { size: 36, min: 26, family: SANS, weight: '700', color: '#ffd27a', maxW: inner, maxLines: 3, lead: 1.3 });
  // The family's own box: as tall as its words
  const hasPhoto = Boolean(img.sender);
  const bw = W - 260 - (hasPhoto ? 150 : 0);
  const kOpts: TextOpts = { size: 34, min: 26, family: SANS, weight: '600', color: '#ffd27a', maxW: bw, maxLines: 1 };
  const nOpts: TextOpts = { size: 76, min: 40, family: SERIF, weight: '800', color: '#ffffff', maxW: bw, maxLines: 2, lead: 1.15 };
  const sOpts: TextOpts = { size: 34, min: 24, family: SANS, weight: '500', color: '#dfe3ff', maxW: bw, maxLines: 2 };
  const inside = textHeight(ctx, c.sender.kicker, kOpts) + textHeight(ctx, c.sender.title, nOpts) + textHeight(ctx, c.sender.sub, sOpts) + 12;
  const boxH = Math.max(hasPhoto ? 200 : 170, inside + 56);
  // Below the words, and above the diyas when there is room for them
  const boxY = Math.max(y + 28, Math.min(700, H - 116 - 150 - boxH));
  const diyaRoom = H - 116 - (boxY + boxH) >= 110;
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  rrect(ctx, 90, boxY, W - 180, boxH, 36);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,215,120,0.7)';
  ctx.lineWidth = 3;
  ctx.stroke();
  if (img.sender) circleImage(ctx, img.sender, 190, boxY + boxH / 2, 76);
  const bx = hasPhoto ? cx + 60 : cx;
  let by = boxY + (boxH - inside) / 2;
  by = drawText(ctx, c.sender.kicker, bx, by, kOpts);
  by = drawText(ctx, c.sender.title, bx, by + 6, nOpts);
  drawText(ctx, c.sender.sub, bx, by + 6, sOpts);
  const dy = H - 116 - 70;
  if (diyaRoom) for (let i = 0; i < 7; i++) drawDiya(ctx, 150 + i * ((W - 300) / 6), dy, 32, 1, i);
  appBand(ctx, W, H, c, img);
}

// ── 3. From the shop ──────────────────────────────────────────────────────────

function drawShop(ctx: Ctx, W: number, H: number, c: PosterContent, pal: LuxuryThemePalette, frame: ScenicFrameMeta | undefined, img: PlusImages) {
  ctx.fillStyle = lin(ctx, 0, 0, 0, H, [[0, '#fff3dc'], [1, '#ffd8a8']]);
  ctx.fillRect(0, 0, W, H);
  // Banner of the shop
  const bannerY = 40;
  const bannerH = 330;
  ctx.fillStyle = lin(ctx, 0, bannerY, 0, bannerY + bannerH, [[0, pal.isLightPaper ? '#9c2a08' : pal.outerBg[1]], [1, pal.isLightPaper ? '#5e1405' : pal.outerBg[2]]]);
  ctx.fillRect(0, bannerY, W, bannerH);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(0, bannerY, W, bannerH);
  toranDrops(ctx, 40, W - 40, bannerY - 10, 20, 21);
  const logoS = 170;
  const lx = 70;
  const ly = bannerY + 110;
  ctx.fillStyle = '#fff3d6';
  rrect(ctx, lx, ly, logoS, logoS, 30);
  ctx.fill();
  ctx.strokeStyle = '#ffd27a';
  ctx.lineWidth = 5;
  ctx.stroke();
  if (img.sender) roundImage(ctx, img.sender, lx + 6, ly + 6, logoS - 12, logoS - 12, 26);
  else {
    const first = Array.from(c.sender.title.trim())[0] || '';
    ctx.font = `800 96px ${SERIF}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#9c2a08';
    if (first) ctx.fillText(first, lx + logoS / 2, ly + logoS / 2 + 4);
  }
  const tx = lx + logoS + 34;
  const tw = W - tx - 50;
  const ty = drawText(ctx, c.sender.title, tx, ly - 6, { size: 66, min: 36, family: SERIF, weight: '800', color: '#fff3d6', maxW: tw, maxLines: 2, align: 'left', lead: 1.15 });
  drawText(ctx, c.sender.sub, tx, ty + 6, { size: 36, min: 26, family: SANS, weight: '600', color: '#ffd8a8', maxW: tw, maxLines: 2, align: 'left', lead: 1.2 });
  // The wish
  const cx = W / 2;
  const inner = W - 160;
  let y = bannerY + bannerH + 50;
  if (c.kind === 'panchang') {
    y = drawText(ctx, c.tithi, cx, y, { size: 84, min: 50, family: SERIF, weight: '800', color: '#b8320b', maxW: inner, maxLines: 2, lead: 1.12 });
    y = drawText(ctx, c.dateText, cx, y + 4, { size: 38, min: 28, family: SANS, weight: '700', color: '#5e1405', maxW: inner, maxLines: 2 });
    y = rowGrid(ctx, c, 80, y + 24, W - 160, true, { label: '#7a3b12', value: '#3b1d07', bg: 'rgba(255,255,255,0.7)', border: 'rgba(156,42,8,0.35)' });
    if (c.verse) drawText(ctx, c.verse.meaning || c.verse.sanskrit, cx, y + 24, { size: 32, min: 26, family: SERIF, weight: '600', color: '#4a2a10', maxW: inner, maxLines: 3, lead: 1.35 });
  } else {
    stack(ctx, cx, y - 10, H - 136, [
      { text: headline(c), o: { size: 100, min: 50, family: DISPLAY, weight: '400', color: '#b8320b', maxW: inner, maxLines: 3, lead: 1.15 } },
      { text: subline(c), gap: 4, o: { size: 58, min: 32, family: SERIF, weight: '700', color: '#5e1405', maxW: inner, maxLines: 2 } },
      { text: bodyText(c), gap: 14, o: { size: 52, min: 28, family: SERIF, weight: '600', color: '#4a2a10', maxW: inner, maxLines: 5, lead: 1.4 } },
      { text: metaLine(c), gap: 14, o: { size: 36, min: 26, family: SANS, weight: '700', color: '#7a3b12', maxW: inner, maxLines: 2 } },
    ]);
  }
  appBand(ctx, W, H, c, img, false);
}

// ── 4. Folk art of the state ─────────────────────────────────────────────────

export type FolkArtKind = 'pattachitra' | 'madhubani' | 'warli' | 'kolam' | 'rangoli';

export function folkArtForState(stateEn: string | undefined): FolkArtKind {
  const s = (stateEn || '').toLowerCase();
  if (s.includes('odisha') || s.includes('orissa')) return 'pattachitra';
  if (s.includes('bihar') || s.includes('jharkhand')) return 'madhubani';
  if (s.includes('maharashtra') || s.includes('gujarat') || s.includes('goa') || s.includes('dadra') || s.includes('daman')) return 'warli';
  if (['tamil', 'kerala', 'karnataka', 'andhra', 'telangana', 'puducherry', 'pondicherry'].some((k) => s.includes(k))) return 'kolam';
  return 'rangoli';
}

export function folkArtName(kind: FolkArtKind, lang: LangCode): string {
  switch (kind) {
    case 'pattachitra':
      return tr(lang, 'ପଟ୍ଟଚିତ୍ର ଶୈଳୀ', 'पट्टचित्र शैली', 'Pattachitra style');
    case 'madhubani':
      return tr(lang, 'ମଧୁବନୀ ଶୈଳୀ', 'मधुबनी शैली', 'Madhubani style');
    case 'warli':
      return tr(lang, 'ୱାର୍ଲି ଶୈଳୀ', 'वारली शैली', 'Warli style');
    case 'kolam':
      return tr(lang, 'କୋଲମ୍ ଶୈଳୀ', 'कोलम शैली', 'Kolam style');
    default:
      return tr(lang, 'ରଙ୍ଗୋଲି ଶୈଳୀ', 'रंगोली शैली', 'Rangoli style');
  }
}

interface FolkInk {
  paper: string;
  ink: string;
  accent: string;
  muted: string;
}

function fish(ctx: Ctx, x: number, y: number, s: number, flip: boolean, color: string, line: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flip ? -1 : 1, 1);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-s, 0);
  ctx.quadraticCurveTo(0, -s * 0.6, s * 0.7, 0);
  ctx.quadraticCurveTo(0, s * 0.6, -s, 0);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(s * 0.6, 0);
  ctx.lineTo(s * 1.1, -s * 0.35);
  ctx.lineTo(s * 1.1, s * 0.35);
  ctx.fill();
  ctx.fillStyle = line;
  ctx.beginPath();
  ctx.arc(-s * 0.55, -s * 0.06, s * 0.09, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = line;
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(-s * 0.1 + i * s * 0.22, 0, s * 0.18, -1, 1);
    ctx.stroke();
  }
  ctx.restore();
}

function warliFigure(ctx: Ctx, x: number, y: number, s: number, color: string, arms: number) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(2, s * 0.1);
  ctx.beginPath();
  ctx.arc(x, y - s * 1.15, s * 0.22, 0, TAU);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - s * 0.35, y - s * 0.9);
  ctx.lineTo(x + s * 0.35, y - s * 0.9);
  ctx.lineTo(x, y - s * 0.45);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - s * 0.35, y);
  ctx.lineTo(x + s * 0.35, y);
  ctx.lineTo(x, y - s * 0.45);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - s * 0.3, y - s * 0.85);
  ctx.lineTo(x - s * 0.6, y - s * (0.55 + arms * 0.3));
  ctx.moveTo(x + s * 0.3, y - s * 0.85);
  ctx.lineTo(x + s * 0.6, y - s * (0.55 + (1 - arms) * 0.3));
  ctx.moveTo(x - s * 0.15, y);
  ctx.lineTo(x - s * 0.3, y + s * 0.4);
  ctx.moveTo(x + s * 0.15, y);
  ctx.lineTo(x + s * 0.3, y + s * 0.4);
  ctx.stroke();
  ctx.restore();
}

function folkBorder(ctx: Ctx, W: number, H: number, kind: FolkArtKind): FolkInk {
  const m = 70;
  if (kind === 'pattachitra') {
    const red = '#b3261e';
    const yel = '#f2b705';
    const blk = '#1d1208';
    ctx.fillStyle = red;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#f7ecd2';
    ctx.fillRect(m, m, W - 2 * m, H - 2 * m);
    const band = (x: number, y: number, w: number, h: number, vertical: boolean) => {
      ctx.fillStyle = blk;
      ctx.fillRect(x, y, w, h);
      const n = Math.floor((vertical ? h : w) / 46);
      for (let i = 0; i < n; i++) {
        const cx = vertical ? x + w / 2 : x + 23 + i * 46;
        const cy = vertical ? y + 23 + i * 46 : y + h / 2;
        ctx.fillStyle = yel;
        ctx.beginPath();
        ctx.moveTo(cx, cy - 16);
        ctx.lineTo(cx + 16, cy);
        ctx.lineTo(cx, cy + 16);
        ctx.lineTo(cx - 16, cy);
        ctx.fill();
        ctx.fillStyle = red;
        ctx.beginPath();
        ctx.arc(cx, cy, 6, 0, TAU);
        ctx.fill();
      }
    };
    band(m * 0.25, m * 0.25, W - m * 0.5, m * 0.5, false);
    band(m * 0.25, H - m * 0.75, W - m * 0.5, m * 0.5, false);
    band(m * 0.25, m * 0.75, m * 0.5, H - m * 1.5, true);
    band(W - m * 0.75, m * 0.75, m * 0.5, H - m * 1.5, true);
    ctx.strokeStyle = blk;
    ctx.lineWidth = 4;
    ctx.strokeRect(m + 10, m + 10, W - 2 * m - 20, H - 2 * m - 20);
    for (let i = 0; i < 40; i++) {
      const x = m + 30 + i * ((W - 2 * m - 60) / 39);
      ctx.fillStyle = i % 2 ? red : yel;
      ctx.beginPath();
      ctx.arc(x, m + 30, 7, 0, TAU);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x, H - m - 30, 7, 0, TAU);
      ctx.fill();
    }
    fish(ctx, 190, 170, 44, false, yel, blk);
    fish(ctx, W - 190, 170, 44, true, yel, blk);
    drawLotus(ctx, W / 2, 190, 64, red, '#e8590c');
    return { paper: '#f7ecd2', ink: '#1d1208', accent: '#7a140c', muted: '#5c3b1e' };
  }
  if (kind === 'madhubani') {
    ctx.fillStyle = '#fdf3dc';
    ctx.fillRect(0, 0, W, H);
    const cols = ['#d6336c', '#f59f00', '#2b8a3e', '#1971c2'];
    ctx.lineWidth = 6;
    for (let k = 0; k < 3; k++) {
      ctx.strokeStyle = cols[k];
      ctx.strokeRect(24 + k * 14, 24 + k * 14, W - 48 - k * 28, H - 48 - k * 28);
    }
    // Leaf vine round the page
    const leaf = (x: number, y: number, a: number, col: string) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(a);
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.ellipse(0, 0, 16, 7, 0, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = '#1d1208';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
    };
    for (let i = 0; i < 22; i++) {
      const x = 90 + i * ((W - 180) / 21);
      leaf(x, 92, i % 2 ? 0.6 : -0.6, cols[i % 4]);
      leaf(x, H - 92, i % 2 ? -0.6 : 0.6, cols[(i + 2) % 4]);
    }
    for (let i = 0; i < 28; i++) {
      const y = 130 + i * ((H - 260) / 27);
      leaf(92, y, Math.PI / 2 + (i % 2 ? 0.6 : -0.6), cols[(i + 1) % 4]);
      leaf(W - 92, y, Math.PI / 2 + (i % 2 ? -0.6 : 0.6), cols[(i + 3) % 4]);
    }
    fish(ctx, 210, 180, 50, false, '#d6336c', '#1d1208');
    fish(ctx, W - 210, 180, 50, true, '#1971c2', '#1d1208');
    drawSun(ctx, W / 2, 180, 40, false);
    return { paper: '#fdf3dc', ink: '#1d1208', accent: '#a61e4d', muted: '#5c3b1e' };
  }
  if (kind === 'warli') {
    ctx.fillStyle = '#8a3b12';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#9c4a1e';
    ctx.fillRect(m, m, W - 2 * m, H - 2 * m);
    const white = '#fbf3e4';
    for (let i = 0; i < 18; i++) warliFigure(ctx, 70 + i * ((W - 140) / 17), 58, 22, white, i % 2);
    for (let i = 0; i < 18; i++) warliFigure(ctx, 70 + i * ((W - 140) / 17), H - 18, 22, white, (i + 1) % 2);
    ctx.strokeStyle = white;
    ctx.lineWidth = 3;
    ctx.strokeRect(m + 8, m + 8, W - 2 * m - 16, H - 2 * m - 16);
    // A dance ring at the top
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      warliFigure(ctx, W / 2 + Math.cos(a) * 80, 190 + Math.sin(a) * 34, 16, white, i % 2);
    }
    return { paper: '#9c4a1e', ink: '#fbf3e4', accent: '#ffe8a3', muted: '#f3d9c2' };
  }
  if (kind === 'kolam') {
    ctx.fillStyle = '#5a2310';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#6e2d15';
    ctx.fillRect(m, m, W - 2 * m, H - 2 * m);
    const white = '#fffaf0';
    const loop = (x: number, y: number, s: number) => {
      ctx.strokeStyle = white;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x, y, s, 0, TAU);
      ctx.stroke();
      ctx.fillStyle = white;
      ctx.beginPath();
      ctx.arc(x, y, 3, 0, TAU);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x - s * 1.4, y);
      ctx.quadraticCurveTo(x, y - s * 1.8, x + s * 1.4, y);
      ctx.quadraticCurveTo(x, y + s * 1.8, x - s * 1.4, y);
      ctx.stroke();
    };
    for (let i = 0; i < 16; i++) {
      const x = 70 + i * ((W - 140) / 15);
      loop(x, 36, 12);
      loop(x, H - 36, 12);
    }
    for (let i = 0; i < 20; i++) {
      const y = 80 + i * ((H - 160) / 19);
      loop(36, y, 12);
      loop(W - 36, y, 12);
    }
    for (let i = 0; i < 8; i++) loop(W / 2 + Math.cos((i / 8) * TAU) * 60, 190 + Math.sin((i / 8) * TAU) * 60, 16);
    loop(W / 2, 190, 22);
    return { paper: '#6e2d15', ink: '#fffaf0', accent: '#ffd43b', muted: '#f6dcc8' };
  }
  // Rangoli border
  ctx.fillStyle = '#2b0f3a';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#fff4e6';
  ctx.fillRect(m, m, W - 2 * m, H - 2 * m);
  const cols = ['#e64980', '#f59f00', '#12b886', '#7950f2'];
  for (let i = 0; i < 20; i++) {
    const x = 50 + i * ((W - 100) / 19);
    drawFlower(ctx, x, 35, 20, 8, cols[i % 4], cols[(i + 1) % 4], i);
    drawFlower(ctx, x, H - 35, 20, 8, cols[(i + 2) % 4], cols[(i + 3) % 4], i);
  }
  for (let i = 0; i < 24; i++) {
    const y = 80 + i * ((H - 160) / 23);
    drawFlower(ctx, 35, y, 20, 8, cols[(i + 1) % 4], cols[i % 4], i);
    drawFlower(ctx, W - 35, y, 20, 8, cols[(i + 3) % 4], cols[(i + 2) % 4], i);
  }
  drawFlower(ctx, W / 2, 180, 60, 12, '#e64980', '#f59f00');
  return { paper: '#fff4e6', ink: '#2b0f3a', accent: '#a61e4d', muted: '#5c3b4e' };
}

function drawFolkArt(ctx: Ctx, W: number, H: number, c: PosterContent, pal: LuxuryThemePalette, frame: ScenicFrameMeta | undefined, img: PlusImages) {
  const kind = folkArtForState(c.stateEn);
  const ink = folkBorder(ctx, W, H, kind);
  const light = kind !== 'warli' && kind !== 'kolam';
  const cx = W / 2;
  const inner = W - 260;
  let y = 270;
  if (c.kind === 'panchang') {
    y = drawText(ctx, c.tithi, cx, y, { size: 88, min: 52, family: SERIF, weight: '800', color: ink.accent, maxW: inner, maxLines: 2, lead: 1.12 });
    y = drawText(ctx, c.dateText, cx, y + 4, { size: 42, min: 30, family: SANS, weight: '700', color: ink.ink, maxW: inner, maxLines: 1 });
    y = drawText(ctx, c.pakshaLine, cx, y, { size: 32, min: 26, family: SANS, weight: '500', color: ink.muted, maxW: inner, maxLines: 2 });
    y = rowGrid(ctx, c, 120, y + 20, W - 240, light, {
      label: ink.accent,
      value: ink.ink,
      bg: light ? 'rgba(255,255,255,0.72)' : 'rgba(255,255,255,0.1)',
      border: light ? ink.ink : 'rgba(255,255,255,0.5)',
    });
    if (c.verse) {
      stack(ctx, cx, y + 6, H - 282, [
        { text: c.verse.meaning || c.verse.sanskrit, o: { size: 38, min: 25, family: SERIF, weight: '600', color: ink.ink, maxW: inner, maxLines: 4, lead: 1.34 } },
        { text: c.verse.title, gap: 4, o: { size: 29, min: 24, family: SANS, weight: '700', color: ink.accent, maxW: inner, maxLines: 1 } },
      ]);
    }
  } else {
    stack(ctx, cx, y - 20, H - 290, [
      { text: headline(c), o: { size: 92, min: 48, family: DISPLAY, weight: '400', color: ink.accent, maxW: inner, maxLines: 3, lead: 1.18 } },
      { text: subline(c), gap: 4, o: { size: 58, min: 32, family: SERIF, weight: '700', color: ink.ink, maxW: inner, maxLines: 2 } },
      { text: bodyText(c), gap: 16, o: { size: 52, min: 28, family: SERIF, weight: '600', color: ink.ink, maxW: inner, maxLines: 6, lead: 1.4 } },
      { text: metaLine(c), gap: 14, o: { size: 34, min: 24, family: SANS, weight: '700', color: ink.muted, maxW: inner, maxLines: 2 } },
      { text: c.sender.custom ? senderLine(c) : '', gap: 6, o: { size: 38, min: 26, family: SANS, weight: '700', color: ink.accent, maxW: inner, maxLines: 2 } },
    ]);
  }
  // Name of the style, then the app band inside the border
  drawText(ctx, folkArtName(kind, c.lang), cx, H - 270, { size: 24, min: 22, family: SANS, weight: '600', color: ink.muted, maxW: inner, maxLines: 1 });
  appBand(ctx, W, H, c, img, !light, 90);
}

// ── 5. Festival special: the picture fills the page ──────────────────────────

type FestTouch = 'kites' | 'diyas' | 'colours' | 'garland';

export function festivalTouch(title: string): FestTouch {
  const t = (title || '').toLowerCase();
  if (/sankranti|uttarayan|pongal|lohri|संक्रांति|सङ्क्रान्ति|उत्तरायण|पोंगल|लोहड़ी|ସଂକ୍ରାନ୍ତି|ଉତ୍ତରାୟଣ/.test(t)) return 'kites';
  if (/diwali|deepavali|dipavali|दीपावली|दिवाली|ଦୀପାବଳି|deepa|दीप/.test(t)) return 'diyas';
  if (/holi|होली|ଦୋଳ|ହୋଲି/.test(t)) return 'colours';
  return 'garland';
}

/** The painted scene made tall, so the picture fills most of the page (not a thin band). */
function tallScene(ctx: Ctx, W: number, H: number, frame: ScenicFrameMeta) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, W, H);
  ctx.clip();
  drawScenicLandscape(ctx, W, Math.round(H * 1.95), frame, 1.8, false);
  ctx.restore();
}

function drawFestive(ctx: Ctx, W: number, H: number, c: PosterContent, pal: LuxuryThemePalette, frame: ScenicFrameMeta | undefined, img: PlusImages) {
  if (frame) tallScene(ctx, W, H, frame);
  else {
    ctx.fillStyle = lin(ctx, 0, 0, 0, H, [[0, pal.outerBg[0]], [0.5, pal.outerBg[1]], [1, pal.outerBg[2]]]);
    ctx.fillRect(0, 0, W, H);
  }
  const touch = c.quiet ? 'garland' : festivalTouch(`${c.title} ${c.kicker}`);
  if (touch === 'kites') {
    const ks: [number, number, number, number, string, string][] = [
      [150, 420, 74, -0.3, '#e03131', '#ffd43b'],
      [900, 400, 62, 0.3, '#1971c2', '#ffffff'],
      [720, 600, 46, 0.1, '#2f9e44', '#ffd43b'],
      [320, 640, 38, -0.2, '#ae3ec9', '#ffffff'],
      [960, 720, 32, 0.4, '#f76707', '#ffffff'],
    ];
    ctx.strokeStyle = 'rgba(80,40,10,0.45)';
    ctx.lineWidth = 2;
    for (const k of ks) {
      ctx.beginPath();
      ctx.moveTo(k[0], k[1] + k[2]);
      ctx.quadraticCurveTo(k[0] + 60, k[1] + 420, W / 2, H - 240);
      ctx.stroke();
    }
    for (const k of ks) drawKite(ctx, k[0], k[1], k[2], k[3], k[4], k[5], true, k[0]);
  } else if (touch === 'diyas') {
    for (let i = 0; i < 9; i++) drawDiya(ctx, 90 + i * ((W - 180) / 8), H - 330, 30, 1, i);
    drawGarland(ctx, -20, W + 20, 26, 70, 22, 4);
  } else if (touch === 'colours') {
    const r = rng(17);
    const cols = ['rgba(230,73,128,0.55)', 'rgba(250,176,5,0.55)', 'rgba(18,184,134,0.5)', 'rgba(121,80,242,0.5)'];
    for (let i = 0; i < 26; i++) {
      ctx.fillStyle = cols[i % 4];
      ctx.beginPath();
      ctx.arc(r() * W, 200 + r() * (H - 600), 30 + r() * 70, 0, TAU);
      ctx.fill();
    }
  } else {
    drawGarland(ctx, -20, W + 20, 26, 70, 22, 4);
    toranDrops(ctx, 60, W - 60, 120, 18, 8);
  }
  // Big title on top, readable over any picture
  const cx = W / 2;
  const inner = W - 140;
  const topTitle = c.kind === 'panchang' ? c.date.weekday : headline(c);
  drawText(ctx, topTitle, cx, touch === 'kites' || touch === 'colours' ? 50 : 170, {
    size: 104, min: 54, family: DISPLAY, weight: '400', color: '#ffffff', maxW: inner, maxLines: 2, lead: 1.1, stroke: ['rgba(90,25,5,0.95)', 12],
  });
  // The card at the foot, as tall as its words
  const bandTop = H - 116;
  const lines =
    c.kind === 'panchang'
      ? [c.tithi, `${c.dateText}`, c.rows.slice(2, 4).map((r) => `${r.label} ${r.value}`).join(' · ')]
      : [subline(c) || bodyText(c), metaLine(c), c.sender.custom ? senderLine(c) : ''];
  const opts: TextOpts[] = [
    { size: 52, min: 34, family: SERIF, weight: '800', color: '#ffe08a', maxW: W - 200, maxLines: 2, lead: 1.15 },
    { size: 34, min: 24, family: SANS, weight: '600', color: '#ffffff', maxW: W - 200, maxLines: 2 },
    { size: 32, min: 24, family: SANS, weight: '700', color: '#ffd8a8', maxW: W - 200, maxLines: 2 },
  ];
  const used = lines.map((t, i) => (t ? textHeight(ctx, t, opts[i]) + 6 : 0)).reduce((a, b) => a + b, 0);
  const cardH = Math.max(200, used + 48);
  const cardY = bandTop - cardH - 24;
  ctx.fillStyle = 'rgba(60,15,0,0.66)';
  rrect(ctx, 60, cardY, W - 120, cardH, 30);
  ctx.fill();
  let y = cardY + Math.max(12, (cardH - used) / 2);
  lines.forEach((t, i) => {
    if (t) y = drawText(ctx, t, cx, y, opts[i]) + 6;
  });
  appBand(ctx, W, H, c, img);
}

// ── 6. The scene fills the page; words above, a small card below ─────────────

function drawSceneFull(ctx: Ctx, W: number, H: number, c: PosterContent, pal: LuxuryThemePalette, frame: ScenicFrameMeta | undefined, img: PlusImages) {
  if (frame) tallScene(ctx, W, H, frame);
  else {
    ctx.fillStyle = lin(ctx, 0, 0, 0, H, [[0, pal.outerBg[0]], [0.5, pal.outerBg[1]], [1, pal.outerBg[2]]]);
    ctx.fillRect(0, 0, W, H);
  }
  // A soft shade only behind the words at the top
  ctx.fillStyle = lin(ctx, 0, 0, 0, 520, [[0, 'rgba(0,0,0,0.5)'], [0.7, 'rgba(0,0,0,0.22)'], [1, 'rgba(0,0,0,0)']]);
  ctx.fillRect(0, 0, W, 520);
  const cx = W / 2;
  const inner = W - 140;
  const title = c.kind === 'panchang' ? c.kicker || c.date.weekday : headline(c);
  let y = drawText(ctx, title, cx, 50, { size: 120, min: 60, family: DISPLAY, weight: '400', color: '#ffffff', maxW: inner, maxLines: 2, lead: 1.1, stroke: ['rgba(120,40,5,0.9)', 12] });
  const words = c.kind === 'panchang' ? c.smartLine || c.verse?.meaning || '' : bodyText(c);
  y = drawText(ctx, subline(c) && c.kind !== 'panchang' ? subline(c) : '', cx, y + 4, { size: 54, min: 34, family: SERIF, weight: '700', color: '#fff3d6', maxW: inner, maxLines: 2, shadow: 'rgba(0,0,0,0.8)' });
  drawText(ctx, words, cx, y + 10, { size: 40, min: 28, family: SERIF, weight: '600', color: '#ffffff', maxW: inner - 40, maxLines: 3, lead: 1.35, shadow: 'rgba(0,0,0,0.85)' });
  // Card at the foot
  const bandTop = H - 116;
  const first = c.kind === 'panchang' ? `${c.date.weekday} · ${c.tithi}` : `${c.dateText} · ${c.tithi}`;
  const event = c.kind === 'panchang' ? '' : c.eventLine;
  const second = c.sender.custom ? senderLine(c) : c.kind === 'panchang' ? c.rows.slice(2, 3).map((r) => `${r.label} ${r.value}`).join('') : event ? '' : c.locText;
  const o1: TextOpts = { size: 38, min: 26, family: SANS, weight: '800', color: '#7a2e0b', maxW: W - 200, maxLines: 2 };
  const o2: TextOpts = { size: 32, min: 24, family: SANS, weight: '700', color: '#2b5c70', maxW: W - 200, maxLines: 2 };
  const oe: TextOpts = { size: 36, min: 25, family: SANS, weight: '800', color: '#7a2e0b', maxW: W - 200, maxLines: 3, lead: 1.25 };
  const cardH = Math.max(150, textHeight(ctx, first, o1) + textHeight(ctx, event, oe) + textHeight(ctx, second, o2) + 52);
  const cardY = bandTop - cardH - 24;
  ctx.fillStyle = 'rgba(255,250,240,0.92)';
  rrect(ctx, 70, cardY, W - 140, cardH, 28);
  ctx.fill();
  let y1 = drawText(ctx, first, cx, cardY + 22, o1);
  if (event) y1 = drawText(ctx, event, cx, y1 + 2, oe);
  drawText(ctx, second, cx, y1 + 4, o2);
  appBand(ctx, W, H, c, img);
}

// ── 7. Full-screen Status ─────────────────────────────────────────────────────

function drawFullStatus(ctx: Ctx, W: number, H: number, c: PosterContent, pal: LuxuryThemePalette, frame: ScenicFrameMeta | undefined, img: PlusImages) {
  // Tall page (1920) or the post shape (1350): everything is placed by fractions of H
  ctx.fillStyle = lin(ctx, 0, 0, 0, H, [[0, '#120a2e'], [0.45, '#3b1f5c'], [0.75, '#b3541e'], [1, '#2a0f05']]);
  ctx.fillRect(0, 0, W, H);
  if (frame) {
    ctx.save();
    ctx.globalAlpha = 0.35;
    drawScenicLandscape(ctx, W, H, frame, 1.8, false);
    ctx.restore();
  }
  drawStars(ctx, W, H * 0.45, 200, 13);
  ctx.fillStyle = rad(ctx, W * 0.76, H * 0.13, 10, 140, [[0, '#fffbe6'], [0.3, '#fff3bf'], [1, 'rgba(255,243,191,0)']]);
  ctx.beginPath();
  ctx.arc(W * 0.76, H * 0.13, 140, 0, TAU);
  ctx.fill();
  const ground = H * 0.79;
  drawTemple(ctx, 220, ground, H * 0.27, '#1a0b05');
  drawTemple(ctx, 880, ground + H * 0.02, H * 0.19, '#1a0b05');
  ctx.fillStyle = '#1a0b05';
  ctx.fillRect(0, ground, W, H - ground);
  for (let i = 0; i < 9; i++) drawDiya(ctx, 120 + i * 105, ground + H * 0.045, 26, 1, i);
  const cx = W / 2;
  const inner = W - 140;
  const tall = H > 1600;
  let y = H * 0.04;
  const kicker =
    c.kind === 'panchang' ? tr(c.lang, `ଶୁଭ ${c.date.weekday}`, `शुभ ${c.date.weekday}`, `Happy ${c.date.weekday}`) : c.kicker || c.dateText;
  y = drawText(ctx, kicker, cx, y, { size: 64, min: 40, family: DISPLAY, weight: '400', color: '#ffe08a', maxW: inner, maxLines: 1 });
  if (c.kind === 'panchang') {
    y = drawText(ctx, c.date.day, cx, y + (tall ? 30 : 0), { size: tall ? 270 : 190, min: 120, family: SERIF, weight: '800', color: '#ffffff', maxW: inner, maxLines: 1, lead: 1.05, shadow: 'rgba(255,190,90,0.7)' });
    y = drawText(ctx, `${c.date.month} ${c.date.year}`, cx, y, { size: 60, min: 40, family: SERIF, weight: '700', color: '#ffe3c2', maxW: inner, maxLines: 1 });
    y = drawText(ctx, c.tithi, cx, y + 10, { size: 92, min: 52, family: SERIF, weight: '800', color: '#ffd43b', maxW: inner, maxLines: 2, lead: 1.12 });
    for (const r of tiles(c).slice(0, tall ? 3 : 2)) {
      y = drawText(ctx, `${r.label} ${r.value}`, cx, y + 4, { size: 44, min: 30, family: SANS, weight: '600', color: toneInk(r.tone, false, '#ffffff'), maxW: inner, maxLines: 1 });
    }
  } else {
    y = drawText(ctx, headline(c), cx, y + 30, { size: 110, min: 56, family: DISPLAY, weight: '400', color: '#ffffff', maxW: inner, maxLines: 3, lead: 1.15, shadow: 'rgba(255,190,90,0.6)' });
    y = drawText(ctx, subline(c), cx, y + 10, { size: 60, min: 36, family: SERIF, weight: '700', color: '#ffd43b', maxW: inner, maxLines: 2 });
    y = drawText(ctx, metaLine(c, kicker === c.dateText), cx, y + 10, { size: 40, min: 28, family: SANS, weight: '600', color: '#ffe3c2', maxW: inner, maxLines: 3 });
  }
  const textEnd = ground - H * 0.17;
  const body = bodyText(c);
  const bodyOpts: TextOpts = { size: tall ? 44 : 36, min: 28, family: SERIF, weight: '600', color: '#fff3e0', maxW: inner - 40, maxLines: tall ? 5 : 3, lead: 1.35 };
  y = drawText(ctx, body, cx, Math.min(y + 40, textEnd), bodyOpts);
  if (c.kind === 'panchang' && c.verse) drawText(ctx, c.verse.title, cx, y + 8, { size: 34, min: 26, family: SANS, weight: '700', color: '#ffd27a', maxW: inner, maxLines: 1 });
  if (c.sender.custom) drawText(ctx, senderLine(c), cx, ground + H * 0.08, { size: 48, min: 30, family: SERIF, weight: '700', color: '#ffe08a', maxW: inner, maxLines: 2 });
  appBand(ctx, W, H, c, img);
}

/** Draws a whole poster in one of the second set of layouts. */
export function drawPosterLayoutPlus(
  ctx: Ctx,
  W: number,
  H: number,
  layout: PosterLayoutPlusId,
  content: PosterContent,
  pal: LuxuryThemePalette,
  frame: ScenicFrameMeta | undefined,
  images: PlusImages
): void {
  ctx.save();
  ctx.textBaseline = 'alphabetic';
  if (layout === 'photoframe') drawPhotoFrame(ctx, W, H, content, pal, frame, images);
  else if (layout === 'family') drawFamily(ctx, W, H, content, pal, frame, images);
  else if (layout === 'shop') drawShop(ctx, W, H, content, pal, frame, images);
  else if (layout === 'folkart') drawFolkArt(ctx, W, H, content, pal, frame, images);
  else if (layout === 'festive') drawFestive(ctx, W, H, content, pal, frame, images);
  else if (layout === 'scenefull') drawSceneFull(ctx, W, H, content, pal, frame, images);
  else drawFullStatus(ctx, W, H, content, pal, frame, images);
  ctx.restore();
}
