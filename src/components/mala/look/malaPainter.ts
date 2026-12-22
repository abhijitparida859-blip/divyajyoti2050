// Draws the moving part of a Jap Mala look on one canvas: the beads, the lamps or the flowers. The pictures
// are ready files (public/textures/mala, painted by scripts/mala-art); nothing here uses a blur, a filter or
// a shadow, so a small phone only copies pictures. All places are in page units of a phone 390 wide.
import {
  FLOWER_ORDER,
  PLATE,
  TOWER,
  flowerSeats,
  flowerSize,
  lampPlaces,
  loopPlace,
  type FlowerSet,
  type MalaLook,
} from '../../../core/japa/malaLook';
import { getMalaSkinById, type MalaSkinId } from '../../../core/japa/vedicMalaSkins';

export const PAGE_W = 390;
/** The part of the page each look draws on: from `top`, `height` high. */
export const STAGE: Record<MalaLook, { top: number; height: number }> = {
  tapovan: { top: 120, height: 424 },
  stambh: { top: 112, height: 432 },
  pushp: { top: 116, height: 430 },
};
const ART = '/textures/mala/';
export const malaArtUrl = (name: string): string => `${ART}${name}.webp`;

export interface PaintState {
  look: MalaLook;
  dark: boolean;
  /** Eyes-closed screen: the same picture, dim on black. */
  eyes: boolean;
  skin: MalaSkinId;
  beads: number;
  pos: number;
  before: number;
  done: boolean;
  flowers: FlowerSet;
}

type Ctx = CanvasRenderingContext2D;
const clamp = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const ease = (t: number) => 1 - Math.pow(1 - clamp(t), 3);
const TAU = Math.PI * 2;

const images = new Map<string, HTMLImageElement>();
/** A picture, or null while it loads (onReady is called once it is there). */
function picture(name: string, onReady: () => void): HTMLImageElement | null {
  let im = images.get(name);
  if (!im) {
    im = new Image();
    im.decoding = 'async';
    im.src = malaArtUrl(name);
    images.set(name, im);
  }
  if (im.complete) return im.naturalWidth > 0 ? im : null;
  im.addEventListener('load', onReady, { once: true });
  return null;
}

const newCanvas = (w: number, h: number) => {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
};

const glows = new Map<string, HTMLCanvasElement>();
function glow(g: Ctx, x: number, y: number, r: number, rgb: string, alpha: number, sy = 1) {
  let c = glows.get(rgb);
  if (!c) {
    c = newCanvas(96, 96);
    const q = c.getContext('2d')!;
    const f = q.createRadialGradient(48, 48, 0, 48, 48, 48);
    for (const [o, a] of [[0, 1], [0.18, 0.62], [0.42, 0.24], [0.7, 0.07], [1, 0]]) f.addColorStop(o, `rgba(${rgb},${a})`);
    q.fillStyle = f;
    q.fillRect(0, 0, 96, 96);
    glows.set(rgb, c);
  }
  const was = g.globalAlpha;
  g.globalAlpha = was * alpha;
  g.globalCompositeOperation = 'lighter';
  g.drawImage(c, x - r, y - r * sy, r * 2, r * 2 * sy);
  g.globalCompositeOperation = 'source-over';
  g.globalAlpha = was;
}
const AMBER = '255,176,46';
const FIRE = '255,150,46';
const GOLD = '255,215,106';

/** Fixed scatter, so that a redraw never moves a spark or a petal. */
const scatter = (n: number, seed: number) => {
  let s = seed;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  return Array.from({ length: n }, () => [r(), r(), r(), r()]);
};
const SPARKS = scatter(34, 5);
const PETALS = scatter(30, 8);
const PETAL_COLOURS = ['#ffab1a', '#ffffff', '#f58fb1', '#e4305f'];

export class MalaPainter {
  private s: PaintState | null = null;
  private g: Ctx;
  private k = 1;
  /** What stays still between two japa (tower with its lamps, plate with its flowers). */
  private still: HTMLCanvasElement | null = null;
  private stillKey = '';
  private stillPos = 0;
  private mirror: HTMLCanvasElement | null = null;

  constructor(private canvas: HTMLCanvasElement, private redraw: () => void) {
    this.g = canvas.getContext('2d')!;
  }

  /** Canvas size for a stage `cssWidth` wide. */
  resize(cssWidth: number, ratio: number, look: MalaLook) {
    const w = Math.round(cssWidth * ratio);
    const h = Math.round((w / PAGE_W) * STAGE[look].height);
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
      this.stillKey = '';
    }
    this.k = w / PAGE_W;
  }

  set(state: PaintState) {
    this.s = state;
  }

  /** at: how far the count has moved (pos, or between pos - 1 and pos); end: 0..1 of the finish. */
  draw(at: number, end: number) {
    const s = this.s;
    if (!s) return;
    const g = this.g;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalAlpha = 1;
    g.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this.home(g);
    if (s.look === 'tapovan') this.string(g, s, at, end);
    else if (s.look === 'stambh') this.tower(g, s, at, end);
    else this.plate(g, s, at, end);
  }

  private home(g: Ctx) {
    g.setTransform(this.k, 0, 0, this.k, 0, -STAGE[this.s!.look].top * this.k);
  }

  private art(name: string) {
    return picture(name, () => {
      this.stillKey = '';
      this.redraw();
    });
  }

  private bead(g: Ctx, x: number, y: number, d: number, angle: number, lit: boolean, i: number) {
    const s = this.s!;
    const sheet = this.art(`beads-${s.skin}`);
    if (!sheet) {
      const skin = getMalaSkinById(s.skin);
      g.fillStyle = (lit ? skin.onStops : skin.offStops)[1];
      g.beginPath();
      g.arc(x, y, d / 2, 0, TAU);
      g.fill();
      return;
    }
    const cols = s.skin === 'navaratna' ? 9 : 3;
    const cell = sheet.naturalWidth / cols;
    // Small beads come from a small copy: a big picture squeezed to six pixels only flickers
    const small = d * this.k < cell / 3.2;
    const from = small ? this.smallSheet(sheet, s.skin, cols) : sheet;
    const c = small ? 40 : cell;
    g.save();
    g.translate(x, y);
    if (d > 6) g.rotate(angle);
    g.drawImage(from, (i % cols) * c, lit ? c : 0, c, c, -d / 2, -d / 2, d, d);
    g.restore();
  }

  private static small = new Map<string, HTMLCanvasElement>();
  private smallSheet(sheet: HTMLImageElement, skin: string, cols: number) {
    let c = MalaPainter.small.get(skin);
    if (!c) {
      let from: HTMLImageElement | HTMLCanvasElement = sheet;
      let w = sheet.naturalWidth;
      let h = sheet.naturalHeight;
      while (w / 2 > cols * 40) {
        const half = newCanvas(w / 2, h / 2);
        half.getContext('2d')!.drawImage(from, 0, 0, half.width, half.height);
        from = half;
        w = half.width;
        h = half.height;
      }
      c = newCanvas(cols * 40, 80);
      c.getContext('2d')!.drawImage(from, 0, 0, c.width, c.height);
      MalaPainter.small.set(skin, c);
    }
    return c;
  }

  /** The head bead with its gold caps and tassel; it is never counted. */
  private sumeru(g: Ctx, x: number, y: number, d: number, angle: number, tassel: boolean) {
    glow(g, x, y, d * 1.4, GOLD, 0.6);
    const t = tassel ? this.art('tassel') : null;
    if (t) g.drawImage(t, x - d * 0.5, y + d * 0.43, d, (d * t.naturalHeight) / t.naturalWidth);
    this.bead(g, x, y, d * 1.08, angle, true, 0);
    g.save();
    g.translate(x, y);
    g.rotate(angle);
    for (const e of [-1, 1]) {
      const f = g.createLinearGradient(0, -d * 0.35, 0, d * 0.35);
      f.addColorStop(0, '#fff1b8');
      f.addColorStop(0.4, '#eeb13a');
      f.addColorStop(1, '#8a5210');
      g.fillStyle = f;
      g.beginPath();
      g.ellipse(e * d * 0.5, 0, d * 0.075, d * 0.27, 0, 0, TAU);
      g.fill();
    }
    g.restore();
  }

  // ---------------------------------------------------------------- Tapovan Mala
  private string(g: Ctx, s: PaintState, at: number, end: number) {
    const place = loopPlace(s.beads);
    const all = s.beads + 1;
    const half = all / 2;
    // At the end the head bead comes under the thumb
    const n = at + (s.done ? ease(end) : 0);
    // The head bead is not crossed: after each full mala the string is turned round
    const turned = s.before % 2 === 1;
    const at_ = (k: number) => {
      const p = place(k);
      return turned ? { ...p, x: PAGE_W - p.x, a: -p.a } : p;
    };
    if (end > 0 && !s.eyes) glow(g, 195, 470, 300, '255,205,88', 0.75 * end);
    const dim = s.eyes ? 0.66 : 1;
    g.globalAlpha = dim;
    g.strokeStyle = '#8c2f12';
    g.lineWidth = 2;
    g.beginPath();
    for (let i = 0; i <= 120; i++) {
      const p = at_(((i / 120) * 2 - 1) * half);
      if (i) g.lineTo(p.x, p.y);
      else g.moveTo(p.x, p.y);
    }
    g.closePath();
    g.stroke();
    const row: { j: number; k: number; p: ReturnType<typeof at_> }[] = [];
    for (let j = 0; j < all; j++) {
      const k = ((((j - n + half) % all) + all) % all) - half;
      row.push({ j, k, p: at_(k) });
    }
    row.sort((a, b) => Math.abs(b.k) - Math.abs(a.k));
    if (!s.eyes) {
      g.fillStyle = s.dark ? 'rgba(0,10,8,0.16)' : 'rgba(40,60,30,0.09)';
      for (const { p } of row) {
        if (p.d < 12) continue;
        for (const w of [0.56, 0.5, 0.44]) {
          g.beginPath();
          g.arc(p.x + 3, p.y + p.d * 0.15 + 3, p.d * w, 0, TAU);
          g.fill();
        }
      }
    }
    for (const { j, k, p } of row) {
      if (j === 0) {
        this.sumeru(g, p.x, p.y, Math.max(p.d, 17), p.a, true);
        continue;
      }
      const quarter = s.beads >= 54 && j % 27 === 0;
      if (quarter) glow(g, p.x, p.y, Math.max(p.d * 1.1, 11), GOLD, 0.8);
      if (Math.abs(k) < 0.5) glow(g, p.x, p.y, p.d * 1.2, AMBER, s.eyes ? 0.35 : 0.5);
      this.bead(g, p.x, p.y, (quarter ? Math.max(p.d, 8.5) : p.d) * 1.03, p.a, j <= n + 0.001, j);
    }
    g.globalAlpha = 1;
    if (end > 0) {
      for (const [a, b, c] of SPARKS) {
        const r = 60 + b * 190 * ease(end);
        glow(g, 195 + Math.cos(a * TAU) * r, 462 + Math.sin(a * TAU) * r * 0.9, 4 + c * 7, '255,228,138', 0.9 * end);
      }
    }
  }

  // ---------------------------------------------------------------- Deep Stambh
  private flame(g: Ctx, x: number, y: number, h: number) {
    const im = this.art('flame');
    if (im) g.drawImage(im, x - h * 0.25, y - h, h * 0.5, h);
  }

  private lamp(g: Ctx, s: PaintState, p: { x: number; y: number; s: number }, on: number, fresh: boolean) {
    const bright = s.dark || s.eyes;
    glow(g, p.x, p.y - 7 * p.s, (fresh ? 26 : 15) * p.s, FIRE, (bright ? 0.6 : 0.75) * on);
    this.flame(g, p.x, p.y, (fresh ? 21 : 14) * p.s * on);
  }

  /** The tower with its first `pos` lamps lit. One more lamp is painted on; anything else starts afresh. */
  private towerStill(s: PaintState, pos: number) {
    const name = `tower-${s.dark || s.eyes ? 'dark' : 'light'}`;
    const im = this.art(name);
    this.art('flame');
    const key = [name, s.eyes, s.beads, this.canvas.width].join();
    const lamps = lampPlaces(s.beads);
    if (key !== this.stillKey || pos < this.stillPos || !this.still) {
      this.still = newCanvas(this.canvas.width, this.canvas.height);
      this.stillKey = key;
      this.stillPos = 0;
      const g = this.still.getContext('2d')!;
      this.home(g);
      if (s.eyes) g.globalAlpha = 0.5;
      if (im) g.drawImage(im, 0, 150, 240, 365);
      g.globalAlpha = 1;
      for (const p of lamps) {
        const w = 11.5 * p.s;
        const f = g.createLinearGradient(p.x - w / 2, 0, p.x + w / 2, 0);
        f.addColorStop(0, '#6b3a10');
        f.addColorStop(0.45, s.eyes ? '#7c5524' : '#e0a548');
        f.addColorStop(1, '#5a2d0c');
        g.fillStyle = f;
        g.beginPath();
        g.moveTo(p.x - w / 2, p.y - 1);
        g.quadraticCurveTo(p.x, p.y + w * 0.62, p.x + w / 2, p.y - 1);
        g.fill();
      }
    }
    if (pos > this.stillPos) {
      const g = this.still.getContext('2d')!;
      this.home(g);
      for (let i = this.stillPos; i < pos; i++) {
        const p = lamps[i];
        // Each lamp warms the wall of its floor a little
        if (s.dark || s.eyes) glow(g, TOWER.cx, p.y - 8, 100 - 55 * (p.floor / TOWER.floors), '255,138,40', s.eyes ? 0.035 : 0.06, 0.42);
        this.lamp(g, s, p, 1, false);
      }
      this.stillPos = pos;
    }
    // The water keeps a small, soft copy
    const mw = 98;
    const mh = Math.round((mw * this.canvas.height) / this.canvas.width);
    this.mirror ??= newCanvas(mw, mh);
    this.mirror.width = mw;
    this.mirror.height = mh;
    const m = this.mirror.getContext('2d')!;
    m.drawImage(this.still, 0, 0, mw, mh);
    return this.still;
  }

  private tower(g: Ctx, s: PaintState, at: number, end: number) {
    const lit = Math.floor(at + 1e-6);
    const part = at - lit;
    const stage = STAGE.stambh;
    const water = TOWER.base + 20;
    const still = this.towerStill(s, Math.max(0, part > 0 || end > 0 ? lit : lit - 1));
    g.save();
    g.globalAlpha = s.eyes ? 0.24 : s.dark ? 0.44 : 0.3;
    g.beginPath();
    g.rect(0, water, PAGE_W, 200);
    g.clip();
    g.translate(0, water * 2 - 4);
    g.scale(1, -1);
    if (this.mirror) g.drawImage(this.mirror, 0, stage.top, PAGE_W, stage.height);
    g.restore();
    if (!s.eyes) this.strand(g, s, at);
    g.save();
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.drawImage(still, 0, 0);
    g.restore();
    const lamps = lampPlaces(s.beads);
    if (part > 0 && lit < s.beads) this.lamp(g, s, lamps[lit], part, true);
    else if (lit > 0 && end === 0) this.lamp(g, s, lamps[lit - 1], 1, true);
    // The lamp on top is the head bead: it burns when the mala is full
    const { cx, top } = TOWER;
    if (end > 0) {
      // Kept inside the canvas, or its upper edge would show as a line across the sky
      glow(g, cx, top - 32, 88 * end, '255,192,74', 0.9, 0.6);
      this.flame(g, cx, top - 39, 46 * ease(end));
    } else {
      g.strokeStyle = s.dark || s.eyes ? 'rgba(255,220,150,0.5)' : 'rgba(140,70,20,0.5)';
      g.setLineDash([2.5, 3]);
      g.lineWidth = 1.1;
      g.beginPath();
      g.moveTo(cx, top - 41);
      g.bezierCurveTo(cx - 9, top - 46, cx - 7, top - 58, cx, top - 70);
      g.bezierCurveTo(cx + 7, top - 58, cx + 9, top - 46, cx, top - 41);
      g.stroke();
      g.setLineDash([]);
    }
  }

  /** A piece of the mala beside the tower, so the chosen beads are seen in this look too. */
  private strand(g: Ctx, s: PaintState, at: number) {
    const place = (k: number) => {
      const b = Math.abs(k);
      return { x: 300 + Math.sign(k) * (b < 1 ? b * 62 : 62 + (b - 1) * 37), y: 414 - b * b * 7, d: 78 * Math.pow(0.6, b) };
    };
    g.strokeStyle = '#8c2f12';
    g.lineWidth = 2;
    g.beginPath();
    for (let k = -4; k <= 3; k += 0.25) {
      const p = place(k);
      if (k === -4) g.moveTo(p.x, p.y);
      else g.lineTo(p.x, p.y);
    }
    g.stroke();
    const base = Math.floor(at);
    const row = [];
    for (let j = base - 3; j <= base + 4; j++) row.push(j);
    row.sort((a, b) => Math.abs(b - at) - Math.abs(a - at));
    for (const j of row) {
      const p = place(j - at);
      // Before the first bead and after the last one hangs the head bead
      if (j === s.beads + 1 || j === 0) this.sumeru(g, p.x, p.y, p.d * 0.92, 0, true);
      if (j < 1 || j > s.beads) continue;
      if (Math.abs(j - at) < 0.5) glow(g, p.x, p.y, 62, AMBER, 0.6);
      this.bead(g, p.x, p.y, p.d, 0, j <= at + 0.001, j);
    }
  }

  // ---------------------------------------------------------------- Pushp Archana
  private flower(g: Ctx, id: FlowerSet[number], x: number, y: number, d: number, a: number) {
    const sheet = this.art('flowers');
    const col = FLOWER_ORDER.indexOf(id[0]);
    g.save();
    g.translate(x, y);
    g.rotate(a);
    if (sheet) {
      const c = sheet.naturalHeight / 2;
      // The flower fills 88 of the 112 of its cell and sits 6 above the middle; its shadow is painted with it
      const w = (d * 112) / 88;
      g.drawImage(sheet, col * c, id[1] * c, c, c, -w / 2, -w / 2 + (6 / 112) * w, w, w);
    } else {
      g.fillStyle = ['#f97b10', '#f58fb1', '#ffffff', '#418a2c', '#d3142f', '#4b9437', '#d92a59', '#3546c4'][col];
      g.beginPath();
      g.arc(0, 0, d * 0.4, 0, TAU);
      g.fill();
    }
    g.restore();
  }

  private plateStill(s: PaintState, pos: number) {
    const im = this.art('plate');
    this.art('flowers');
    this.art(`beads-${s.skin}`);
    const key = ['plate', s.eyes, s.beads, s.skin, s.flowers.map((f) => f.join('')).join(''), this.canvas.width].join();
    const fresh = key !== this.stillKey || pos < this.stillPos || !this.still;
    if (fresh) {
      this.still = newCanvas(this.canvas.width, this.canvas.height);
      this.stillKey = key;
      this.stillPos = 0;
    }
    if (!fresh && pos === this.stillPos) return this.still!;
    const g = this.still!.getContext('2d')!;
    this.home(g);
    g.translate(PLATE.x, PLATE.y);
    const rim = (j: number, lit: boolean) => {
      const a = -Math.PI / 2 + (j / (s.beads + 1)) * TAU;
      const x = Math.cos(a) * (PLATE.r - 10.5);
      const y = Math.sin(a) * (PLATE.r - 10.5);
      const quarter = s.beads >= 54 && j % 27 === 0;
      if (quarter && lit) glow(g, x, y, 10, '255,240,160', 0.9);
      this.bead(g, x, y, quarter ? 11 : Math.min(11, 8.4 * Math.sqrt(108 / s.beads)), a + Math.PI / 2, lit, j);
    };
    if (fresh) {
      if (im) g.drawImage(im, -210, -204, 420, 420);
      else {
        g.fillStyle = '#d9a03c';
        g.beginPath();
        g.arc(0, 0, PLATE.r, 0, TAU);
        g.fill();
      }
      for (let j = 1; j <= s.beads; j++) rim(j, j <= pos);
      this.sumeru(g, 0, -(PLATE.r - 10), 15, 0, false);
      // An engraved mark where each flower will lie
      g.strokeStyle = 'rgba(110,60,8,0.32)';
      g.lineWidth = 0.7;
      const seats = flowerSeats(s.beads);
      const u = flowerSize(s.beads) / 28;
      for (const p of seats) {
        for (let i = 0; i < 5; i++) {
          const a = i * 1.257 + p.a;
          g.beginPath();
          g.ellipse(p.x + Math.cos(a) * 3.4 * u, p.y + Math.sin(a) * 3.4 * u, 3.2 * u, 1.7 * u, a, 0, TAU);
          g.stroke();
        }
      }
    }
    const seats = flowerSeats(s.beads);
    const size = flowerSize(s.beads);
    for (let i = this.stillPos; i < pos; i++) {
      if (!fresh) rim(i + 1, true);
      const p = seats[i];
      this.flower(g, s.flowers[(i + 1) % s.flowers.length], p.x, p.y, this.seatSize(s, i, size), p.a + Math.PI / 2);
    }
    this.stillPos = pos;
    return this.still!;
  }
  private seatSize(s: PaintState, i: number, size: number) {
    const id = s.flowers[(i + 1) % s.flowers.length][0];
    return id === 'bel' ? size * 1.12 : id === 'safed' ? size * 0.94 : size;
  }

  private plate(g: Ctx, s: PaintState, at: number, end: number) {
    const whole = Math.floor(at + 1e-6);
    const part = at - whole;
    const still = this.plateStill(s, whole);
    const { x, y, hub } = PLATE;
    g.save();
    g.setTransform(1, 0, 0, 1, 0, 0);
    if (s.eyes) g.globalAlpha = 0.45;
    g.drawImage(still, 0, 0);
    g.restore();
    if (s.eyes) g.globalAlpha = 0.45;
    const seats = flowerSeats(s.beads);
    const size = flowerSize(s.beads);
    if (part > 0 && whole < s.beads) {
      const p = seats[whole];
      const u = ease(part);
      const was = g.globalAlpha;
      g.globalAlpha = was * clamp(part * 2.5);
      const d = this.seatSize(s, whole, size);
      this.flower(g, s.flowers[(whole + 1) % s.flowers.length], x + p.x + (1 - u) * 24, y + p.y - (1 - u) * 90, d * (2.4 - 1.4 * u), p.a + Math.PI / 2 + (1 - u) * 1.6);
      g.globalAlpha = was;
    } else if (whole > 0 && !s.done) {
      const p = seats[whole - 1];
      g.strokeStyle = 'rgba(255,252,225,0.95)';
      g.lineWidth = 2;
      g.beginPath();
      g.arc(x + p.x, y + p.y, size * 0.6, 0, TAU);
      g.stroke();
    }
    g.globalAlpha = 1;
    // The count sits on a small cloth in the middle
    g.fillStyle = 'rgba(70,30,0,0.16)';
    for (const w of [4, 2]) {
      g.beginPath();
      g.arc(x, y + 2, hub + w, 0, TAU);
      g.fill();
    }
    g.fillStyle = s.eyes ? '#1b070e' : s.dark ? '#4a1128' : '#fffaf0';
    g.beginPath();
    g.arc(x, y, hub, 0, TAU);
    g.fill();
    const edge = g.createLinearGradient(x - 40, y - 40, x + 40, y + 40);
    edge.addColorStop(0, '#fff0b4');
    edge.addColorStop(0.5, '#d39a35');
    edge.addColorStop(1, '#8d5512');
    g.strokeStyle = edge;
    g.lineWidth = 3;
    g.beginPath();
    g.arc(x, y, hub - 1, 0, TAU);
    g.stroke();
    if (!s.eyes) {
      const d = this.art('diya');
      if (d) for (const dx of [36, 354]) g.drawImage(d, dx - 55, y + 168 - 62, 110, 90);
    }
    if (end > 0) {
      for (const [a, b, c, e] of PETALS) {
        const py = 110 + b * 420 - (1 - ease(end)) * 260;
        g.save();
        g.translate(a * PAGE_W, py);
        g.rotate(c * 6 + (1 - end) * 3);
        g.globalAlpha = (s.eyes ? 0.5 : 0.9) * clamp(end * 3);
        g.fillStyle = PETAL_COLOURS[Math.floor(e * 4) % 4];
        g.beginPath();
        g.ellipse(0, 0, 6.5, 3.6, 0, 0, TAU);
        g.fill();
        g.restore();
      }
      g.globalAlpha = 1;
    }
  }
}
