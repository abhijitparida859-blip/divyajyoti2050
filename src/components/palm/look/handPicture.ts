// The engraved hand of a reading as a picture for the PDF and the card: red ink on the lines the reader picked,
// names in the margins with a line to their place. The same drawing as on the page (FlatHand.tsx).
import type { Language } from '../../../localization/i18n';
import type { ParvatKey, RekhaKey } from '../palmShastra1';
import { lineParts, MOUNT_AT } from '../palmGeometry';
import { drawnLine, REKHA_KEYS, type PalmReading } from '../palmReading';
import { inkWidth, LINE_RUN, marginLabels } from './FlatHand';

const FONT = '"Noto Sans Oriya", "Noto Sans Devanagari", system-ui, sans-serif';
let hand: Promise<HTMLImageElement> | null = null;
const loadHand = () =>
  (hand ??= new Promise<HTMLImageElement>((ok, no) => {
    const im = new Image();
    im.onload = () => ok(im);
    im.onerror = () => {
      hand = null;
      no(new Error('hand picture'));
    };
    im.src = '/textures/palm/etch.webp';
  }));

type Only = { line: RekhaKey } | { mount: ParvatKey } | null;

/** Draws the hand into a box, `unit` px for one unit of the hand, its middle at (mx, my). */
function drawHand(ctx: CanvasRenderingContext2D, im: HTMLImageElement, r: PalmReading, mx: number, my: number, unit: number, only: Only) {
  const flip = r.hand === 'left' ? -1 : 1;
  const X = (x: number) => mx + x * flip * unit;
  const Y = (y: number) => my - y * unit;
  ctx.save();
  ctx.translate(mx, my);
  ctx.scale(flip, 1);
  ctx.drawImage(im, -0.9 * unit, -1.2 * unit, 1.8 * unit, 2.4 * unit);
  ctx.restore();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const k of REKHA_KEYS) {
    if (only && !('line' in only && only.line === k)) continue;
    const o = drawnLine(r, k);
    const run = LINE_RUN[k];
    const wide = (inkWidth(k, o) / 480) * unit * (only ? 2 : 1);
    for (const [a, b] of lineParts(o)) {
      ctx.beginPath();
      run.slice(Math.round(a * 59), Math.round(b * 59) + 1).forEach(([x, y], i) => (i ? ctx.lineTo(X(x), Y(y)) : ctx.moveTo(X(x), Y(y))));
      ctx.strokeStyle = 'rgba(246,226,180,0.85)';
      ctx.lineWidth = wide + (7 / 480) * unit;
      ctx.stroke();
      ctx.strokeStyle = '#b3261a';
      ctx.lineWidth = wide;
      ctx.stroke();
    }
  }
  if (only && 'mount' in only) {
    const m = MOUNT_AT[only.mount];
    ctx.beginPath();
    ctx.arc(X(m.x), Y(m.y), m.r * unit * 1.15, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(179,38,26,0.25)';
    ctx.fill();
    ctx.strokeStyle = '#b3261a';
    ctx.lineWidth = 0.028 * unit;
    ctx.stroke();
  }
  return { X, Y, flip };
}

/** The whole hand with its labels, inside the box (x, y, w, h). `px` = size of the letters. */
export async function paintLabelledHand(ctx: CanvasRenderingContext2D, r: PalmReading, lang: Language, x: number, y: number, w: number, h: number, px: number): Promise<void> {
  const im = await loadHand();
  // the lowest labels stand at 1.11 units below the middle, with a second row of letters under them
  const unit = Math.min(h / 2.36, w / 2.3, (h / 2 - px * 1.35) / 1.11);
  const { X, Y } = drawHand(ctx, im, r, x + w / 2, y + h / 2, unit, null);
  const labels = marginLabels(r, lang);
  ctx.strokeStyle = '#4a1c0c';
  ctx.lineWidth = Math.max(1.5, px / 14);
  for (const m of labels) {
    // letters stand a fixed way outside the hand, the pointer ends at them
    const ax = X(m.from[0] * (r.hand === 'left' ? -1 : 1));
    const ay = Y(m.from[1]);
    const bx = X(m.to[0] * (r.hand === 'left' ? -1 : 1));
    const by = Y(m.to[1]);
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(bx, by);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(ax, ay, px / 5, 0, Math.PI * 2);
    ctx.fillStyle = '#4a1c0c';
    ctx.fill();
    const room = (m.side === 'l' ? bx - x : x + w - bx) - px * 0.6;
    const tx = m.side === 'l' ? bx - px * 0.35 : bx + px * 0.35;
    ctx.textAlign = m.side === 'l' ? 'right' : 'left';
    ctx.textBaseline = 'alphabetic';
    const say = (text: string, size: number, weight: number, colour: string, ty: number) => {
      ctx.font = `${weight} ${size}px ${FONT}`;
      const wide = ctx.measureText(text).width;
      if (wide > room) ctx.font = `${weight} ${(size * room) / wide}px ${FONT}`;
      ctx.fillStyle = colour;
      ctx.fillText(text, tx, ty);
    };
    say(m.name, px, 700, '#421a0a', by - px * 0.08);
    say(m.says, px * 0.88, 600, '#a32016', by + px * 1.08);
  }
}

const canvasOf = (w: number, h: number) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#f8e9c6';
  ctx.fillRect(0, 0, w, h);
  return { c, ctx };
};

export interface PalmPaperPictures {
  whole: string;
  line: Partial<Record<RekhaKey, string>>;
  mount: Partial<Record<ParvatKey, string>>;
}

/** The pictures of the PDF: the labelled hand, and a small hand for every picked line and mount. */
export async function paperPictures(r: PalmReading, lang: Language, lines: RekhaKey[], mounts: ParvatKey[]): Promise<PalmPaperPictures> {
  const im = await loadHand();
  const big = canvasOf(1240, 1180);
  await paintLabelledHand(big.ctx, r, lang, 24, 20, 1192, 1140, 27);
  const small = (only: Only) => {
    const { c, ctx } = canvasOf(150, 190);
    // the palm close by, without the finger tips
    drawHand(ctx, im, r, 70, 62, 112, only);
    return c.toDataURL('image/jpeg', 0.9);
  };
  return {
    whole: big.c.toDataURL('image/jpeg', 0.92),
    line: Object.fromEntries(lines.map((k) => [k, small({ line: k })])),
    mount: Object.fromEntries(mounts.map((k) => [k, small({ mount: k })])),
  };
}
