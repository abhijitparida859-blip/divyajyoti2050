// Paints "Him Sarovar": evening sky, the Moon, a snow mountain and the lake that mirrors them. The mountain is
// the app's own picture and is not a named place. Everything above the shore is painted once per picture on
// one canvas; the water is that canvas again, upside down, in thin strips that sway.
import { moonPicture } from '../../home/sky/skyPaint';

export type SarovarTime = 'dusk' | 'night';
export interface SarovarFrame {
  /** Centre and radius of the Moon in CSS px. */
  moonX: number;
  moonY: number;
  moonR: number;
  /** Moon minus Sun in degrees: 180 is a full Moon. */
  elongation: number;
  /** 0 … 1, light round the Moon. */
  glow: number;
  /** Rings on the water: 0 … 1 of their way, or null. */
  rings: number | null;
  /** Seconds; the water stands still when it does not change. */
  t: number;
}

const SKY: Record<SarovarTime, [number, string][]> = {
  dusk: [[0, '#171a4d'], [0.3, '#3a3180'], [0.58, '#8a559e'], [0.8, '#e08a97'], [1, '#ffc79e']],
  night: [[0, '#0b1236'], [0.45, '#1d2a66'], [0.8, '#4d4f96'], [1, '#8b7fb8']],
};
const PEAK_W = 1080;
const PEAK_H = 924;

const loads = new Map<string, Promise<HTMLImageElement>>();
const load = (src: string): Promise<HTMLImageElement> => {
  let p = loads.get(src);
  if (!p) {
    p = new Promise((ok, no) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = () => {
        loads.delete(src);
        no(new Error(src));
      };
      i.src = src;
    });
    loads.set(src, p);
  }
  return p;
};

/** The Moon's map in two sizes: about one point of the map for one point of the drawing, or it glitters. */
let moonData: [ImageData, ImageData] | null = null;
async function moonTexture(): Promise<[ImageData, ImageData]> {
  if (moonData) return moonData;
  const img = await load('/textures/moon_1024.jpg');
  const at = (w: number) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = w / 2;
    const x = c.getContext('2d', { willReadFrequently: true })!;
    x.imageSmoothingQuality = 'high';
    x.drawImage(img, 0, 0, w, w / 2);
    return x.getImageData(0, 0, w, w / 2);
  };
  moonData = [at(256), at(512)];
  return moonData;
}

export class SarovarPainter {
  private w = 0;
  private h = 0;
  private hz = 0;
  private k = 1;
  private peak: HTMLImageElement | null = null;
  private moon: [ImageData, ImageData] | null = null;
  private sky: HTMLCanvasElement | null = null;
  private src = document.createElement('canvas');
  private moons = new Map<string, HTMLCanvasElement>();

  constructor(private canvas: HTMLCanvasElement, private time: SarovarTime, ready: () => void) {
    load('/textures/dhyan/peak.webp').then((i) => {
      this.peak = i;
      ready();
    }, () => {});
    moonTexture().then((d) => {
      this.moon = d;
      ready();
    }, () => {});
  }

  resize(w: number, h: number, shore: number, ratio: number): void {
    // On a tablet the picture is large and soft anyway: fewer points, the same look
    const k = w * h * ratio * ratio > 1_500_000 ? Math.sqrt(1_500_000 / (w * h)) : ratio;
    if (w === this.w && h === this.h && shore === this.hz && k === this.k) return;
    Object.assign(this, { w, h, hz: shore, k });
    this.canvas.width = Math.round(w * k);
    this.canvas.height = Math.round(h * k);
    this.src.width = this.canvas.width;
    this.src.height = Math.max(1, Math.round(shore * k));
    this.moons.clear();
    this.sky = this.paintSky();
  }

  private paintSky(): HTMLCanvasElement {
    const c = document.createElement('canvas');
    c.width = this.src.width;
    c.height = this.src.height;
    const g = c.getContext('2d')!;
    const { width: W, height: H } = c;
    const s = g.createLinearGradient(0, 0, 0, H);
    SKY[this.time].forEach(([at, col]) => s.addColorStop(at, col));
    g.fillStyle = s;
    g.fillRect(0, 0, W, H);
    let r = 9;
    const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
    g.fillStyle = '#fff';
    const n = Math.round((this.time === 'night' ? 260 : 120) * Math.max(1, this.w / 420));
    for (let i = 0; i < n; i++) {
      const y = rnd() * rnd() * H * 0.75;
      g.globalAlpha = 0.25 + 0.7 * rnd() * (1 - y / H);
      g.beginPath();
      g.arc(rnd() * W, y, (0.35 + 0.65 * rnd() * rnd()) * this.k, 0, 7);
      g.fill();
    }
    return c;
  }

  private moonAt(elongation: number, r: number): HTMLCanvasElement | null {
    if (!this.moon) return null;
    // In a practice the Moon is drawn in 24 shapes at one size and only made larger or smaller
    const step = Math.round(elongation / 6) * 6;
    const size = Math.min(64, Math.ceil(r / 16) * 16);
    const key = `${step}:${size}`;
    let m = this.moons.get(key);
    if (!m) {
      if (this.moons.size > 60) this.moons.clear();
      m = moonPicture(this.moon[size * this.k > 96 ? 1 : 0], size * this.k, step, 0.55);
      this.moons.set(key, m);
    }
    return m;
  }

  draw(f: SarovarFrame): void {
    if (!this.sky || !this.w) return;
    const { k } = this;
    const W = this.canvas.width;
    const H = this.src.height;
    const g = this.src.getContext('2d')!;
    g.drawImage(this.sky, 0, 0);
    const mx = f.moonX * k;
    const my = f.moonY * k;
    const mr = f.moonR * k;
    const halo = g.createRadialGradient(mx, my, mr * 0.8, mx, my, mr * 5);
    halo.addColorStop(0, `rgba(255,240,220,${f.glow})`);
    halo.addColorStop(0.35, `rgba(255,214,214,${f.glow * 0.3})`);
    halo.addColorStop(1, 'rgba(255,200,220,0)');
    g.fillStyle = halo;
    g.fillRect(mx - mr * 5, my - mr * 5, mr * 10, mr * 10);
    const m = this.moonAt(f.elongation, f.moonR);
    if (m) {
      const s = (mr * 2 * m.width) / (m.width - 4);
      g.drawImage(m, mx - s / 2, my - s / 2, s, s);
    }
    if (this.peak) {
      // On a tablet the mountain stays low enough for the Moon to stand above it
      const pw = Math.min(W, H * (this.time === 'dusk' ? 1.02 : 1.75));
      const ph = (pw * PEAK_H) / PEAK_W;
      g.drawImage(this.peak, (W - pw) / 2, H - ph, pw, ph);
      if (pw < W - 1) {
        // Wider than the picture: its own ends mirrored on both sides, stretched so that nobody sees the twin
        for (const side of [-1, 1]) {
          g.save();
          g.translate(side < 0 ? (W - pw) / 2 : (W + pw) / 2, 0);
          g.scale(-1.7, 1);
          g.drawImage(this.peak, side < 0 ? 0 : -pw, H - ph, pw, ph);
          g.restore();
        }
      }
      if (this.time === 'night') {
        g.globalCompositeOperation = 'source-atop';
        const n = g.createLinearGradient(0, H - ph, 0, H);
        n.addColorStop(0, 'rgba(20,26,92,.12)');
        n.addColorStop(0.3, 'rgba(20,26,92,.46)');
        n.addColorStop(1, 'rgba(20,26,92,.5)');
        g.fillStyle = n;
        g.fillRect(0, H - ph, W, ph);
        g.globalCompositeOperation = 'source-over';
      }
    }
    const mist = g.createLinearGradient(0, H - 45 * k, 0, H);
    mist.addColorStop(0, 'rgba(255,205,205,0)');
    mist.addColorStop(1, this.time === 'night' ? 'rgba(150,150,215,.5)' : 'rgba(255,190,180,.55)');
    g.fillStyle = mist;
    g.fillRect(0, H - 45 * k, W, 45 * k);

    const c = this.canvas.getContext('2d')!;
    c.drawImage(this.src, 0, 0);
    const L = this.canvas.height - H;
    if (L <= 0) return;
    const strip = Math.max(2, Math.round(1.5 * k));
    for (let y = 0; y < L; y += strip) {
      const d = y / L;
      const css = y / k;
      const sy = H - 2 - css * 1.32 * k;
      const sway = (Math.sin(css * (1.1 / (1 + d * 2.2)) + f.t * 1.5) + 0.6 * Math.sin(css * 0.21 - f.t * 0.9)) * (0.5 + css * 0.011) * k;
      const zoom = 8 * k;
      if (sy > strip) c.drawImage(this.src, 0, sy - strip, W, strip, -zoom + sway, H + y, W + zoom * 2, strip + 0.5);
      else {
        c.fillStyle = this.time === 'night' ? '#101a48' : '#1c1d54';
        c.fillRect(0, H + y, W, strip + 0.5);
      }
    }
    const tint = c.createLinearGradient(0, H, 0, H + L);
    const deep = this.time === 'night' ? '12,18,60' : '26,24,78';
    tint.addColorStop(0, `rgba(${deep},.2)`);
    tint.addColorStop(0.55, `rgba(${deep},.46)`);
    tint.addColorStop(1, `rgba(${deep},.86)`);
    c.fillStyle = tint;
    c.fillRect(0, H, W, L);

    // Moonlight on the water
    for (let y = 9 * k; y < L; y += 6 * k) {
      const d = y / L;
      const css = y / k;
      const wide = mr * (0.35 + 1.1 * d) * (0.55 + 0.45 * Math.sin(css * 3.4 + f.t * 1.3) * Math.sin(css * 1.22 - f.t * 0.7));
      c.fillStyle = `rgba(255,236,214,${(0.4 * f.glow * (1 - 0.7 * d)).toFixed(3)})`;
      c.beginPath();
      c.ellipse(mx + Math.sin(css * 1.8 + f.t) * mr * 0.22, H + y, Math.max(3 * k, wide), (1 + 0.8 * d) * k, 0, 0, 7);
      c.fill();
    }
    if (f.rings !== null) {
      c.save();
      c.beginPath();
      c.rect(0, H, W, L);
      c.clip();
      for (let i = 0; i < 4; i++) {
        const r = (f.rings * 1.35 - i * 0.2) * Math.min(W * 0.62, 330 * k);
        if (r <= 6 * k) continue;
        const a = Math.max(0, 0.6 * (1 - r / (Math.min(W * 0.62, 330 * k) * 1.4)));
        for (const [grow, col, lw] of [[0, `rgba(255,240,230,${a})`, 1.6], [4, `rgba(30,24,90,${a * 0.6})`, 3]] as const) {
          c.strokeStyle = col;
          c.lineWidth = lw * k;
          c.beginPath();
          c.ellipse(mx, H + 46 * k, r + grow * k, (r + grow * k) * 0.3, 0, 0, 7);
          c.stroke();
        }
      }
      c.restore();
    }
    c.fillStyle = 'rgba(255,235,235,.35)';
    c.fillRect(0, H - 0.5 * k, W, Math.max(1, k));
  }
}
