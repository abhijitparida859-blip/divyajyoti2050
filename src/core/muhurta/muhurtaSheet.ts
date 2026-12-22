// ============================================================================
//  MUHURTA SHEET — one A4 page for a chosen good day: the work, the name, the date, the good
//  time in large letters, the facts of that day and why it was chosen, with lines to write on.
//  Same ground as the Puja card. A pandit's own name, number and signature stand at the foot.
// ============================================================================
import { CARD_PAPER, cardInk, drawCardGround, drawStamp, fillPaper, PUJA_CARD_H, PUJA_CARD_W, type PujaCardColour } from '../panjika/pujaCard';
import { center, drawKalash, fitFont, GOLD_FOIL, loadCardFonts, lotus, ornamentLine, roundRect, SANS, SERIF, vGrad, wrap, type Ctx } from '../wedding/vivahDecor';

export interface MuhurtaSheetInput {
  colour: PujaCardColour;
  /** A ceremony shows the Kalash, everything else Lakshmi's lotus. */
  ceremony: boolean;
  title: string;
  hint: string;
  nameLabel: string;
  name: string;
  date: string;
  weekday: string;
  timeLabel: string;
  time: string;
  /** The part of the good time that has to be left out (Rahu Kaal), when there is one. */
  leaveOut?: string;
  facts: Array<{ label: string; value: string }>;
  whyLabel: string;
  why: string[];
  /** Lines to fill in by hand, such as the Lagna the priest gives. */
  handLines: string[];
  brand: string;
  brandLine: string;
  qr: string;
  /** Own logo of the pandit in the medallion. */
  logo?: string;
  signature?: { image: string; label: string };
  stamp?: string;
}

const loadPicture = (src?: string) =>
  new Promise<HTMLImageElement | null>((done) => {
    if (!src) return done(null);
    const img = new Image();
    img.onload = () => done(img);
    img.onerror = () => done(null);
    img.src = src;
  });

export async function renderMuhurtaSheet(p: MuhurtaSheetInput): Promise<HTMLCanvasElement | null> {
  if (typeof document === 'undefined') return null;
  const [logo, signature] = await Promise.all([loadPicture(p.logo), loadPicture(p.signature?.image), loadCardFonts('serif', p.title, `${p.name} ${p.brand} ${p.date} ${p.time}`)]);
  const canvas = document.createElement('canvas');
  canvas.width = PUJA_CARD_W;
  canvas.height = PUJA_CARD_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const ink = cardInk(p.colour);
  drawCardGround(ctx, {
    ...p,
    emblem: (g, cx, cy, r) => {
      if (logo) {
        const s = (r * 2.24) / Math.min(logo.width, logo.height);
        g.save();
        g.beginPath();
        g.arc(cx, cy, r * 1.12, 0, Math.PI * 2);
        g.clip();
        g.drawImage(logo, cx - (logo.width * s) / 2, cy - (logo.height * s) / 2, logo.width * s, logo.height * s);
        g.restore();
      } else if (p.ceremony) drawKalash(g, cx, cy, r * 1.35, GOLD_FOIL);
      else lotus(g, cx, cy + r * 0.5, r * 1.05, '#ffd9e6', '#c93a72');
    },
  });
  fillPaper((k, y, gap, draw) => sheetBody(ctx, p, ink, signature, k, y, gap, draw), 5);
  if (p.stamp) drawStamp(ctx, p.stamp, ink);
  return canvas;
}

/** Draws (or only measures) everything on the paper; returns its height. */
function sheetBody(ctx: Ctx, p: MuhurtaSheetInput, ink: string, signature: HTMLImageElement | null, k: number, y0: number, gap: number, draw: boolean): number {
  const x = CARD_PAPER.x0 + 44;
  const w = CARD_PAPER.x1 - CARD_PAPER.x0 - 88;
  const cx = x + w / 2;
  const dark = '#33210f';
  let y = y0;
  ctx.textBaseline = 'alphabetic';

  const line = (text: string, size: number, min: number, weight: string, family: string, color: string, lead = 1.5) => {
    if (draw) center(ctx, text, cx, y + size, w, size, min, weight, family, color);
    y += size * lead;
  };

  if (p.name) {
    line(p.nameLabel, 24 * k, 15, '600', SANS, ink, 1.4);
    line(p.name, 46 * k, 22, '700', SERIF, dark, 1.5);
    y += 6 * k;
    if (draw) ornamentLine(ctx, cx, y, w * 0.3, '#d5a44a', 11);
    y += 24 * k + gap;
  }

  line(p.weekday, 30 * k, 18, '600', SANS, ink, 1.45);
  line(p.date, 66 * k, 30, '700', SERIF, dark, 1.5);
  y += 8 * k + gap;

  // The good time
  const leave = p.leaveOut ? 27 * k : 0;
  const boxH = 24 * k + 28 * k * 1.5 + 58 * k * 1.45 + (leave ? leave * 1.7 : 0) + 10 * k;
  if (draw) {
    ctx.fillStyle = ink;
    roundRect(ctx, x, y, w, boxH, 28);
    ctx.fill();
    ctx.strokeStyle = vGrad(ctx, y, y + boxH, GOLD_FOIL);
    ctx.lineWidth = 4;
    roundRect(ctx, x + 9, y + 9, w - 18, boxH - 18, 21);
    ctx.stroke();
    let ty = y + 20 * k + 28 * k;
    center(ctx, p.timeLabel, cx, ty, w - 60, 28 * k, 16, '600', SANS, '#ffe3a6');
    ty += 58 * k * 1.3;
    center(ctx, p.time, cx, ty, w - 60, 58 * k, 26, '700', SERIF, '#ffffff');
    if (p.leaveOut) center(ctx, p.leaveOut, cx, ty + leave * 1.9, w - 60, leave, 15, '600', SANS, '#ffd9cf');
  }
  y += boxH + 24 * k + gap;

  // Facts of the day, two beside each other
  const cw = (w - 16) / 2;
  const label = 22 * k;
  const value = 30 * k;
  const ch = 14 * k + label * 1.4 + value * 1.45 + 8 * k;
  p.facts.forEach((f, i) => {
    if (draw) {
      const alone = i === p.facts.length - 1 && i % 2 === 0;
      const bw = alone ? w : cw;
      const fx = alone ? x : x + (i % 2) * (cw + 16);
      const fy = y + Math.floor(i / 2) * (ch + 12 * k);
      ctx.fillStyle = '#fbe8c3';
      roundRect(ctx, fx, fy, bw, ch, 18);
      ctx.fill();
      center(ctx, f.label, fx + bw / 2, fy + 12 * k + label, bw - 24, label, 13, '600', SANS, ink);
      center(ctx, f.value, fx + bw / 2, fy + 12 * k + label * 1.4 + value, bw - 24, value, 14, '700', SANS, dark);
    }
  });
  y += Math.ceil(p.facts.length / 2) * (ch + 12 * k) + 12 * k + gap;

  // Why this day
  const head = 33 * k;
  if (draw) {
    ctx.font = `700 ${head}px ${SERIF}`;
    const half = (w - ctx.measureText(p.whyLabel).width) / 4 - 14;
    center(ctx, p.whyLabel, cx, y + head, w, head, 18, '700', SERIF, ink);
    if (half > 40) {
      ornamentLine(ctx, x + half, y + head * 0.68, half * 0.86, '#d5a44a', 9);
      ornamentLine(ctx, x + w - half, y + head * 0.68, half * 0.86, '#d5a44a', 9);
    }
  }
  y += head * 1.6;
  const size = 28 * k;
  for (const t of p.why) {
    ctx.font = `600 ${size}px ${SANS}`;
    const ls = wrap(ctx, t, w - 66 * k);
    const h = ls.length * size * 1.42 + 14 * k;
    if (draw) {
      const r = 16 * k;
      const mx = x + 10 * k + r;
      const my = y + size * 0.71 + 4 * k;
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.arc(mx, my, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fff6df';
      ctx.lineWidth = r * 0.26;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(mx - r * 0.44, my);
      ctx.lineTo(mx - r * 0.1, my + r * 0.36);
      ctx.lineTo(mx + r * 0.48, my - r * 0.36);
      ctx.stroke();
      ctx.fillStyle = dark;
      ctx.textAlign = 'left';
      ctx.font = `600 ${size}px ${SANS}`;
      ls.forEach((l, i) => ctx.fillText(l, x + 62 * k, y + 4 * k + size * (1.05 + i * 1.42)));
    }
    y += h;
  }
  y += 10 * k + gap;

  // Lines to write on, and the pandit's signature
  const signW = signature ? w * 0.34 : 0;
  const handTop = y;
  for (const t of p.handLines) {
    const s = 25 * k;
    y += 58 * k;
    if (draw) {
      const right = x + w - (signW ? signW + 40 : 0);
      ctx.textAlign = 'left';
      fitFont(ctx, t, (right - x) * 0.6, s, 14, '600', SANS);
      ctx.fillStyle = ink;
      ctx.fillText(t, x + 4, y - 8 * k);
      const from = x + 4 + ctx.measureText(t).width + 16;
      ctx.strokeStyle = '#b98a3c';
      ctx.lineWidth = 2;
      ctx.setLineDash([3, 7]);
      ctx.beginPath();
      ctx.moveTo(from, y - 4 * k);
      ctx.lineTo(right, y - 4 * k);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  if (signature && p.signature) {
    y = Math.max(y, handTop + 116 * k);
    if (draw) {
      const boxH2 = y - handTop - 34 * k;
      const s = Math.min(signW / signature.width, boxH2 / signature.height);
      ctx.drawImage(signature, x + w - signW / 2 - (signature.width * s) / 2, handTop + boxH2 - signature.height * s, signature.width * s, signature.height * s);
      center(ctx, p.signature.label, x + w - signW / 2, y - 4 * k, signW, 22 * k, 13, '600', SANS, ink);
    }
  }
  return y - y0;
}
