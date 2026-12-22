// ============================================================================
//  PUJA CARD — one A4 page (1240 × 1754) for the Puja guide: the day's own data, the whole
//  Sankalpa in correct Sanskrit, the list to buy and the steps. Drawn by the app (Canvas 2D).
//  The text grows or shrinks until it fills the paper, so nothing is cut and nothing is empty.
// ============================================================================
import { APP_PLAY_STORE_URL } from '../appLinks';
import { savePdfBlob, savePosterImage, sharePosterImage } from '../share/mobilePosterShare';
import { center, drawKalash, drawQr, drawToran, fitFont, foil, GOLD_FOIL, goldFrame, glow, lantern, loadCardFonts, lotus, mandala, ornamentLine, roundRect, SANS, SERIF, vGrad, wrap, type Ctx } from '../wedding/vivahDecor';

export const PUJA_CARD_W = 1240;
export const PUJA_CARD_H = 1754;
const TAU = Math.PI * 2;

export type PujaCardColour = 'kesar' | 'sindoor' | 'marakat' | 'neel' | 'gulab';
export const PUJA_CARD_COLOURS: ReadonlyArray<{ id: PujaCardColour; dot: string; deep: string; mid: string; ink: string; label: { or: string; hi: string; en: string } }> = [
  { id: 'kesar', dot: '#d9730d', deep: '#5c1f06', mid: '#a8480f', ink: '#93390a', label: { or: 'କେଶରୀ', hi: 'केसरिया', en: 'Saffron' } },
  { id: 'sindoor', dot: '#b91c1c', deep: '#4c0713', mid: '#94162a', ink: '#8f1226', label: { or: 'ସିନ୍ଦୂର', hi: 'सिंदूरी', en: 'Vermilion' } },
  { id: 'marakat', dot: '#0f766e', deep: '#062e28', mid: '#0e5f50', ink: '#0b5a4b', label: { or: 'ମରକତ', hi: 'मरकत', en: 'Emerald' } },
  { id: 'neel', dot: '#1e40af', deep: '#0d1440', mid: '#26367f', ink: '#26357f', label: { or: 'ନୀଳ', hi: 'नील', en: 'Blue' } },
  { id: 'gulab', dot: '#be185d', deep: '#4a0a2c', mid: '#9a1f58', ink: '#921a50', label: { or: 'ଗୋଲାପୀ', hi: 'गुलाबी', en: 'Rose' } },
];

export interface PujaCardInput {
  language: 'or' | 'hi' | 'en';
  colour: PujaCardColour;
  kitId: string;
  title: string;
  hint: string;
  /** Facts of the day, already in the user's language: four are drawn beside each other. */
  facts: Array<{ label: string; value: string }>;
  headings: { sankalpa: string; items: string; steps: string };
  sankalpa: string;
  items: Array<{ label: string; checked: boolean }>;
  steps: string[];
  /** "1" in the digits of the language. */
  number: (n: number) => string;
  brand: string;
  brandLine: string;
  /** Words of the "preview" stamp while the card is locked. */
  stamp?: string;
}

// ── The picture in the medallion, one for each puja ─────────────────────────

function modak(ctx: Ctx, cx: number, cy: number, s: number) {
  ctx.fillStyle = vGrad(ctx, cy - s * 0.6, cy + s * 0.5, ['#fff8e4', '#f6d79a', '#dfa858']);
  ctx.beginPath();
  ctx.moveTo(cx, cy - s * 0.66);
  ctx.bezierCurveTo(cx + s * 0.1, cy - s * 0.36, cx + s * 0.62, cy - s * 0.2, cx + s * 0.54, cy + s * 0.24);
  ctx.quadraticCurveTo(cx + s * 0.46, cy + s * 0.46, cx, cy + s * 0.46);
  ctx.quadraticCurveTo(cx - s * 0.46, cy + s * 0.46, cx - s * 0.54, cy + s * 0.24);
  ctx.bezierCurveTo(cx - s * 0.62, cy - s * 0.2, cx - s * 0.1, cy - s * 0.36, cx, cy - s * 0.66);
  ctx.fill();
  ctx.strokeStyle = 'rgba(150,84,20,0.55)';
  ctx.lineWidth = Math.max(1, s * 0.03);
  for (const k of [-0.72, -0.4, -0.12, 0.12, 0.4, 0.72]) {
    ctx.beginPath();
    ctx.moveTo(cx, cy - s * 0.6);
    ctx.bezierCurveTo(cx + k * s * 0.2, cy - s * 0.3, cx + k * s * 0.8, cy - s * 0.1, cx + k * s * 0.62, cy + s * 0.42);
    ctx.stroke();
  }
}

function trishul(ctx: Ctx, cx: number, top: number, h: number, metal: readonly string[]) {
  ctx.save();
  ctx.strokeStyle = vGrad(ctx, top, top + h, metal);
  ctx.fillStyle = ctx.strokeStyle;
  ctx.lineCap = 'round';
  ctx.lineWidth = h * 0.05;
  ctx.beginPath();
  ctx.moveTo(cx, top + h * 0.2);
  ctx.lineTo(cx, top + h);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx - h * 0.22, top + h * 0.16);
  ctx.bezierCurveTo(cx - h * 0.26, top + h * 0.46, cx + h * 0.26, top + h * 0.46, cx + h * 0.22, top + h * 0.16);
  ctx.stroke();
  for (const [dx, tip] of [[-0.22, 0.02], [0, -0.04], [0.22, 0.02]] as const) {
    ctx.beginPath();
    ctx.moveTo(cx + dx * h, top + tip * h);
    ctx.quadraticCurveTo(cx + (dx + 0.075) * h, top + 0.13 * h, cx + dx * h, top + 0.24 * h);
    ctx.quadraticCurveTo(cx + (dx - 0.075) * h, top + 0.13 * h, cx + dx * h, top + tip * h);
    ctx.fill();
  }
  ctx.restore();
}

function shivaLinga(ctx: Ctx, cx: number, cy: number, s: number) {
  const stone = ['#8c93a6', '#4b5166', '#252a3b'];
  trishul(ctx, cx + s * 0.58, cy - s * 0.72, s * 1.24, ['#fff0bd', '#d59a2e', '#8a5a14']);
  ctx.fillStyle = vGrad(ctx, cy - s * 0.6, cy + s * 0.3, stone);
  ctx.beginPath();
  ctx.moveTo(cx - s * 0.27, cy + s * 0.26);
  ctx.lineTo(cx - s * 0.27, cy - s * 0.3);
  ctx.quadraticCurveTo(cx - s * 0.24, cy - s * 0.62, cx, cy - s * 0.62);
  ctx.quadraticCurveTo(cx + s * 0.24, cy - s * 0.62, cx + s * 0.27, cy - s * 0.3);
  ctx.lineTo(cx + s * 0.27, cy + s * 0.26);
  ctx.fill();
  ctx.strokeStyle = '#f4efe2';
  ctx.lineWidth = s * 0.035;
  for (const y of [-0.3, -0.22, -0.14]) {
    ctx.beginPath();
    ctx.moveTo(cx - s * 0.17, cy + y * s);
    ctx.lineTo(cx + s * 0.17, cy + y * s);
    ctx.stroke();
  }
  ctx.fillStyle = '#c4202e';
  ctx.beginPath();
  ctx.arc(cx, cy - s * 0.22, s * 0.045, 0, TAU);
  ctx.fill();
  ctx.fillStyle = vGrad(ctx, cy + s * 0.2, cy + s * 0.6, stone);
  ctx.beginPath();
  ctx.ellipse(cx, cy + s * 0.28, s * 0.62, s * 0.14, 0, 0, TAU);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(cx - s * 0.34, cy + s * 0.36);
  ctx.quadraticCurveTo(cx - s * 0.16, cy + s * 0.46, cx - s * 0.42, cy + s * 0.62);
  ctx.lineTo(cx + s * 0.42, cy + s * 0.62);
  ctx.quadraticCurveTo(cx + s * 0.16, cy + s * 0.46, cx + s * 0.34, cy + s * 0.36);
  ctx.fill();
}

function chakra(ctx: Ctx, cx: number, cy: number, r: number) {
  ctx.fillStyle = vGrad(ctx, cy - r, cy + r, ['#ffeeb0', '#e0a126', '#9a6212']);
  ctx.beginPath();
  for (let i = 0; i < 24; i++) {
    const a = (i * TAU) / 24;
    const b = a + TAU / 48;
    ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    ctx.lineTo(cx + Math.cos(b) * r * 0.84, cy + Math.sin(b) * r * 0.84);
  }
  ctx.closePath();
  ctx.arc(cx, cy, r * 0.66, 0, TAU, true);
  ctx.fill();
  lotusRosette(ctx, cx, cy, r * 0.6, '#ffd978', '#c4781a');
  ctx.fillStyle = '#7a1024';
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.12, 0, TAU);
  ctx.fill();
}

function lotusRosette(ctx: Ctx, cx: number, cy: number, r: number, light: string, deep: string) {
  for (let i = 0; i < 8; i++) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((i * TAU) / 8);
    ctx.fillStyle = vGrad(ctx, -r, 0, [light, deep]);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(r * 0.36, -r * 0.55, 0, -r);
    ctx.quadraticCurveTo(-r * 0.36, -r * 0.55, 0, 0);
    ctx.fill();
    ctx.restore();
  }
}

function emblem(ctx: Ctx, kitId: string, cx: number, cy: number, r: number) {
  if (kitId === 'lakshmi_diwali') {
    lotus(ctx, cx, cy + r * 0.5, r * 1.05, '#ffd9e6', '#c93a72');
    ctx.fillStyle = '#ffcf5a';
    ctx.beginPath();
    ctx.ellipse(cx, cy + r * 0.52, r * 0.62, r * 0.09, 0, 0, TAU);
    ctx.fill();
  } else if (kitId === 'durga_navaratri') {
    trishul(ctx, cx - r * 0.4, cy - r * 0.62, r * 1.24, ['#fff0bd', '#d59a2e', '#8a5a14']);
    drawKalash(ctx, cx + r * 0.2, cy - r * 0.02, r * 0.95, GOLD_FOIL);
  } else if (kitId === 'shivaratri_rudra') {
    shivaLinga(ctx, cx - r * 0.08, cy, r * 0.92);
  } else if (kitId === 'satyanarayana_puja') {
    chakra(ctx, cx, cy, r * 0.72);
  } else {
    modak(ctx, cx - r * 0.4, cy + r * 0.2, r * 0.56);
    modak(ctx, cx + r * 0.4, cy + r * 0.2, r * 0.56);
    modak(ctx, cx, cy - r * 0.02, r * 0.74);
    // three blades of Durva
    ctx.strokeStyle = '#3c8a3a';
    ctx.lineCap = 'round';
    ctx.lineWidth = r * 0.05;
    for (const k of [-0.34, 0, 0.34]) {
      ctx.beginPath();
      ctx.moveTo(cx, cy + r * 0.72);
      ctx.quadraticCurveTo(cx + k * r * 0.6, cy + r * 0.6, cx + k * r * 1.5, cy + r * 0.5);
      ctx.stroke();
    }
  }
}

// ── The page ─────────────────────────────────────────────────────────────────

export const CARD_PAPER = { x0: 78, x1: PUJA_CARD_W - 78, top: 428, bottom: PUJA_CARD_H - 178 };

export interface CardGround {
  colour: PujaCardColour;
  title: string;
  hint: string;
  brand: string;
  brandLine: string;
  qr: string;
  emblem: (ctx: Ctx, cx: number, cy: number, r: number) => void;
}

export const cardInk = (colour: PujaCardColour) => (PUJA_CARD_COLOURS.find((x) => x.id === colour) ?? PUJA_CARD_COLOURS[0]).ink;

export function drawPujaCard(ctx: Ctx, p: PujaCardInput): void {
  const ink = cardInk(p.colour);
  drawCardGround(ctx, { ...p, qr: APP_PLAY_STORE_URL, emblem: (g, cx, cy, r) => emblem(g, p.kitId, cx, cy, r) });
  fillPaper((k, y, gap, draw) => body(ctx, p, ink, k, y, gap, draw), 4);
  if (p.stamp) drawStamp(ctx, p.stamp, ink);
}

/** Largest text that fits the paper; the space left over is shared between the parts. */
export function fillPaper(part: (k: number, y: number, gap: number, draw: boolean) => number, gaps: number) {
  const { top, bottom } = CARD_PAPER;
  const room = bottom - top - 76;
  let k = 1.3;
  while (k > 0.6 && part(k, 0, 0, false) > room) k -= 0.02;
  const gap = Math.min(34, Math.max(0, (room - part(k, 0, 0, false)) / gaps));
  const used = part(k, 0, gap, false);
  part(k, top + 38 + Math.max(0, (room - used) / 2), gap, true);
}

export function drawStamp(ctx: Ctx, stamp: string, ink: string) {
  ctx.save();
  ctx.translate(PUJA_CARD_W / 2, PUJA_CARD_H * 0.56);
  ctx.rotate(-0.5);
  ctx.globalAlpha = 0.2;
  for (const dy of [-330, 0, 330]) center(ctx, stamp, 0, dy, PUJA_CARD_W, 92, 60, '700', SANS, ink);
  ctx.restore();
}

/** Coloured ground, gold frame, garland, medallion, title, empty paper and the foot with the QR code. */
export function drawCardGround(ctx: Ctx, p: CardGround): void {
  const W = PUJA_CARD_W;
  const H = PUJA_CARD_H;
  const c = PUJA_CARD_COLOURS.find((x) => x.id === p.colour) ?? PUJA_CARD_COLOURS[0];
  const cx = W / 2;

  // Ground, frame and garland
  ctx.fillStyle = vGrad(ctx, 0, H, [c.mid, c.deep, c.deep, c.mid]);
  ctx.fillRect(0, 0, W, H);
  mandala(ctx, cx, 190, 330, '#ffe2a0', 0.2);
  glow(ctx, cx, 180, 320, '#ffcf6a', 0.4);
  goldFrame(ctx, W, H, 24, GOLD_FOIL, 84);
  drawToran(ctx, 120, W - 120, 52, 10, 11, 3);
  lantern(ctx, 226, 44, 78, 56, GOLD_FOIL);
  lantern(ctx, W - 226, 44, 78, 56, GOLD_FOIL);

  // Medallion
  const my = 200;
  ctx.fillStyle = vGrad(ctx, my - 104, my + 104, GOLD_FOIL);
  ctx.beginPath();
  ctx.arc(cx, my, 104, 0, TAU);
  ctx.fill();
  ctx.fillStyle = vGrad(ctx, my - 92, my + 92, ['#fffaf0', '#fde9c4']);
  ctx.beginPath();
  ctx.arc(cx, my, 92, 0, TAU);
  ctx.fill();
  p.emblem(ctx, cx, my, 82);

  foil(ctx, p.title, cx, 362, W - 190, 54, 30, '700', SERIF, GOLD_FOIL);
  center(ctx, p.hint, cx, 404, W - 220, 27, 20, '500', SANS, '#ffe9c2');

  // Paper
  const { x0, x1, top, bottom } = CARD_PAPER;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 26;
  ctx.shadowOffsetY = 8;
  ctx.fillStyle = vGrad(ctx, top, bottom, ['#fffdf6', '#fdf3dd']);
  roundRect(ctx, x0, top, x1 - x0, bottom - top, 30);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = '#d5a44a';
  ctx.lineWidth = 3;
  roundRect(ctx, x0 + 12, top + 12, x1 - x0 - 24, bottom - top - 24, 22);
  ctx.stroke();
  ctx.save();
  roundRect(ctx, x0, top, x1 - x0, bottom - top, 30);
  ctx.clip();
  mandala(ctx, cx, (top + bottom) / 2 + 60, 460, c.ink, 0.05);
  ctx.restore();

  // Foot
  const fy = bottom + 28;
  const qr = 104;
  drawQr(ctx, p.qr, x1 - qr - 74, fy, qr, '#1c1206');
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = vGrad(ctx, fy, fy + 60, GOLD_FOIL);
  fitFont(ctx, p.brand, x1 - x0 - 300, 36, 22, '700', SERIF);
  ctx.fillText(p.brand, x0 + 82, fy + 48);
  ctx.fillStyle = '#ffe9c2';
  fitFont(ctx, p.brandLine, x1 - x0 - 300, 23, 16, '500', SANS);
  ctx.fillText(p.brandLine, x0 + 82, fy + 88);
}

/** Draws (or only measures) everything on the paper; returns its height. */
function body(ctx: Ctx, p: PujaCardInput, ink: string, k: number, y0: number, gap: number, draw: boolean): number {
  const x = CARD_PAPER.x0 + 44;
  const w = CARD_PAPER.x1 - CARD_PAPER.x0 - 88;
  const dark = '#33210f';
  let y = y0;
  ctx.textBaseline = 'alphabetic';

  // Facts of the day
  const n = Math.max(1, p.facts.length);
  const cw = (w - (n - 1) * 14) / n;
  const label = 20 * Math.min(k, 1.1);
  const value = 25 * Math.min(k, 1.1);
  const lines = p.facts.map((f) => {
    ctx.font = `700 ${value}px ${SANS}`;
    return wrap(ctx, f.value, cw - 22);
  });
  const factH = label * 1.5 + Math.max(...lines.map((l) => l.length), 1) * value * 1.4 + 26;
  if (draw) {
    p.facts.forEach((f, i) => {
      const fx = x + i * (cw + 14);
      ctx.fillStyle = '#fbe8c3';
      roundRect(ctx, fx, y, cw, factH, 18);
      ctx.fill();
      center(ctx, f.label, fx + cw / 2, y + 13 + label, cw - 18, label, 13, '600', SANS, ink);
      ctx.fillStyle = dark;
      ctx.font = `700 ${value}px ${SANS}`;
      ctx.textAlign = 'center';
      lines[i].forEach((t, j) => ctx.fillText(t, fx + cw / 2, y + 13 + label * 1.5 + value * (1 + j * 1.4)));
    });
  }
  y += factH + 20 * k + gap;

  const heading = (text: string) => {
    const size = 33 * k;
    if (draw) {
      ctx.font = `700 ${size}px ${SERIF}`;
      const tw = ctx.measureText(text).width;
      const mid = x + w / 2;
      center(ctx, text, mid, y + size, w, size, 18, '700', SERIF, ink);
      const half = (w - tw) / 4 - 14;
      if (half > 40) {
        ornamentLine(ctx, x + half, y + size * 0.68, half * 0.86, '#d5a44a', 9);
        ornamentLine(ctx, x + w - half, y + size * 0.68, half * 0.86, '#d5a44a', 9);
      }
    }
    y += size * 1.5;
  };

  // Sankalpa
  heading(p.headings.sankalpa);
  const s = 23.5 * k;
  ctx.font = `600 ${s}px ${SERIF}`;
  const text = wrap(ctx, p.sankalpa, w - 44);
  const boxH = text.length * s * 1.62 + 26 * k;
  if (draw) {
    ctx.fillStyle = 'rgba(213,164,74,0.14)';
    roundRect(ctx, x, y, w, boxH, 20);
    ctx.fill();
    ctx.strokeStyle = 'rgba(213,164,74,0.7)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = dark;
    ctx.textAlign = 'center';
    ctx.font = `600 ${s}px ${SERIF}`;
    text.forEach((t, i) => ctx.fillText(t, x + w / 2, y + 13 * k + s * 1.12 + i * s * 1.62));
  }
  y += boxH + 20 * k + gap;

  // What to buy
  heading(p.headings.items);
  const row = (t: string, mark: (cy: number, r: number) => void) => {
    const size = 28 * k;
    ctx.font = `600 ${size}px ${SANS}`;
    const ls = wrap(ctx, t, w - 66 * k);
    const h = Math.max(46 * k, ls.length * size * 1.42 + 8 * k);
    if (draw) {
      mark(y + h / 2, 17 * k);
      ctx.fillStyle = dark;
      ctx.textAlign = 'left';
      ctx.font = `600 ${size}px ${SANS}`;
      const first = y + h / 2 - ((ls.length - 1) * size * 1.42) / 2 + size * 0.36;
      ls.forEach((l, i) => ctx.fillText(l, x + 60 * k, first + i * size * 1.42));
    }
    y += h + 7 * k;
  };
  for (const it of p.items) {
    row(it.label, (my, r) => {
      const bx = x + 8 * k;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 3;
      ctx.fillStyle = it.checked ? ink : '#fffdf6';
      roundRect(ctx, bx, my - r, r * 2, r * 2, r * 0.4);
      ctx.fill();
      ctx.stroke();
      if (!it.checked) return;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = r * 0.28;
      ctx.beginPath();
      ctx.moveTo(bx + r * 0.5, my + r * 0.05);
      ctx.lineTo(bx + r * 0.9, my + r * 0.45);
      ctx.lineTo(bx + r * 1.55, my - r * 0.45);
      ctx.stroke();
    });
  }
  y += 13 * k + gap;

  // Steps
  heading(p.headings.steps);
  p.steps.forEach((t, i) =>
    row(t, (my, r) => {
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.arc(x + 8 * k + r, my, r * 1.1, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#fff6df';
      ctx.textAlign = 'center';
      ctx.font = `700 ${r * 1.15}px ${SANS}`;
      ctx.fillText(p.number(i + 1), x + 8 * k + r, my + r * 0.4);
    })
  );
  return y - y0 - 7 * k;
}

export async function renderPujaCard(p: PujaCardInput): Promise<HTMLCanvasElement | null> {
  if (typeof document === 'undefined') return null;
  await loadCardFonts('serif', p.title, `${p.sankalpa} ${p.brand}`);
  const canvas = document.createElement('canvas');
  canvas.width = PUJA_CARD_W;
  canvas.height = PUJA_CARD_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  drawPujaCard(ctx, p);
  return canvas;
}

/** 'cancelled' when the list of apps was closed without sending. */
export async function exportPujaCard(p: PujaCardInput, mode: 'png' | 'share' | 'pdf', caption: string): Promise<'done' | 'cancelled'> {
  const canvas = await renderPujaCard({ ...p, stamp: undefined });
  if (!canvas) throw new Error('puja card: no canvas');
  const name = `DivyaJyoti-Puja-${p.kitId}`;
  if (mode === 'pdf') {
    const { jsPDF } = await import('jspdf');
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true });
    doc.addImage(canvas.toDataURL('image/jpeg', 0.94), 'JPEG', 0, 0, 210, 297, undefined, 'FAST');
    await savePdfBlob(doc.output('blob'), `${name}.pdf`);
    return 'done';
  }
  const dataUrl = canvas.toDataURL('image/png');
  if (mode === 'png') {
    await savePosterImage(dataUrl, `${name}.png`);
    return 'done';
  }
  return (await sharePosterImage({ dataUrl, fileName: `${name}.png`, title: p.title, caption })) === 'cancelled' ? 'cancelled' : 'done';
}
