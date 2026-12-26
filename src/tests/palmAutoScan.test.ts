// The photo scanner on a picture of a real hand (the app's own 3D hand with its photo skin, on a grey wall),
// turned, mirrored, resized and badly lit; and on things that are no open hand.
import { brotliDecompressSync } from 'node:zlib';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { analyzePalmImage, toRekhaObs, type LineDet } from '../components/palm/palmAutoScan';
import { evenPath, LINE_PATH, modelMask, MASK_COLS } from '../components/palm/palmGeometry';
import { skinMask, type Img } from '../components/palm/palmPixel';
import { fitHand, oneNameEach } from '../components/palm/palmTrace';

const W0 = 432;
const H0 = 576;
const rgb = brotliDecompressSync(readFileSync('src/tests/fixtures/palmPhoto432.rgb.br'));
const WALL = [150, 164, 178];

interface Shot {
  zoom?: number;
  deg?: number;
  mirror?: boolean;
  light?: (x: number, y: number) => number;
  noise?: number;
  narrow?: number;
}
const W = 480;
const H = 640;
function shot({ zoom = 1, deg = 0, mirror = false, light = () => 1, noise = 0, narrow = 1 }: Shot): Img {
  const data = new Uint8ClampedArray(W * H * 4);
  const c = Math.cos((deg * Math.PI) / 180);
  const s = Math.sin((deg * Math.PI) / 180);
  let seed = 7;
  const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff - 0.5) * 2;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const a = (x - W / 2) / zoom;
      const b = (y - H / 2) / zoom;
      let u = a * c + b * s + W0 / 2;
      const v = -a * s + b * c + H0 / 2;
      if (mirror) u = W0 - 1 - u;
      u = (u - W0 / 2) * narrow + W0 / 2;
      const xi = Math.floor(u);
      const yi = Math.floor(v);
      const fu = u - xi;
      const fv = v - yi;
      const o = (y * W + x) * 4;
      for (let k = 0; k < 3; k++) {
        const q = (m: number, n: number) => (m < 0 || n < 0 || m >= W0 || n >= H0 ? WALL[k] : rgb[(n * W0 + m) * 3 + k]);
        data[o + k] = ((q(xi, yi) * (1 - fu) + q(xi + 1, yi) * fu) * (1 - fv) + (q(xi, yi + 1) * (1 - fu) + q(xi + 1, yi + 1) * fu) * fv) * light(x / W, y / H) + rnd() * noise;
      }
      data[o + 3] = 255;
    }
  }
  return { data, width: W, height: H };
}
const flat = (on: (x: number, y: number) => boolean): Img => {
  const data = new Uint8ClampedArray(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) data.set(on(x, y) ? [215, 165, 135, 255] : [...WALL, 255], (y * W + x) * 4);
  return { data, width: W, height: H };
};

describe('Palm scan: the lines of a real hand', () => {
  const shots: [string, Shot, 'right' | 'left'][] = [
    ['straight', {}, 'right'],
    ['a left hand', { mirror: true }, 'left'],
    ['turned by 15 degrees', { deg: 15 }, 'right'],
    ['a left hand turned the other way, small', { deg: -20, zoom: 0.8, mirror: true }, 'left'],
    ['light from the side, grainy', { deg: 5, light: x => 0.62 + 0.48 * x, noise: 4 }, 'right'],
    ['close, the wrist outside the picture', { zoom: 1.25, noise: 3 }, 'right'],
  ];
  for (const [name, s, hand] of shots) {
    it(name, () => {
      const a = analyzePalmImage(shot(s));
      expect(a.quality).not.toBe('poor');
      expect(a.fit).toBeGreaterThan(0.9);
      expect(a.hand).toBe(hand);
      // Life, head and heart line are plain to see on this hand; the fate line is thin; there is no sun or Mercury line
      for (const k of ['ayu', 'buddhi', 'hridaya'] as const) expect(toRekhaObs(a.lines[k]).visible, k).toBe('clear');
      for (const k of ['ayu', 'hridaya'] as const) expect(toRekhaObs(a.lines[k]).length, k).toBe('long');
      expect(toRekhaObs(a.lines.bhagya).visible).toBe('faint');
      for (const k of ['surya', 'swasthya'] as const) expect(toRekhaObs(a.lines[k]).visible, k).toBe('absent');
      // A photo gives no marks
      for (const d of Object.values(a.lines)) expect(toRekhaObs(d).marks).toEqual([]);
    });
  }

  it('the way it follows lies on the crease of the picture', () => {
    const img = shot({ deg: 12 });
    const a = analyzePalmImage(img);
    const c = Math.cos((12 * Math.PI) / 180);
    const s = Math.sin((12 * Math.PI) / 180);
    for (const k of ['ayu', 'buddhi', 'hridaya'] as const) {
      // Where the crease really is: from the hand model to the picture (240 pixels a unit), then turned as the shot was
      const want = evenPath(LINE_PATH[k], 60).map(([x, y]) => {
        const u = (x + 0.9) * 240 - W0 / 2;
        const v = (1.2 - y) * 240 - H0 / 2;
        return [u * c - v * s + W / 2, u * s + v * c + H / 2];
      });
      for (const [x, y] of a.lines[k].path) {
        const d = Math.min(...want.map(q => Math.hypot(q[0] - x * W, q[1] - y * H)));
        expect(d / 240, k).toBeLessThan(0.045);
      }
    }
  });

  it('one crease is never called two lines, but lines that only cross or touch both stay', () => {
    const way = (p: readonly (readonly [number, number])[]) => evenPath(p, 11).map(([x, y]) => [(x + 0.9) / 1.8, (1.2 - y) / 2.4] as [number, number]);
    const line = (path: [number, number][], cover: number, dark: number): LineDet => ({ cover, reach: cover, dark, gaps: 0, path });
    const none = line([], 0, 0);
    const lines = { ayu: none, buddhi: none, hridaya: line(way(LINE_PATH.hridaya), 0.9, 9), bhagya: line(way(LINE_PATH.bhagya), 0.8, 7), surya: none, vivaha: none, swasthya: line(way(LINE_PATH.bhagya).slice(3, 9), 0.3, 6) };
    const out = oneNameEach(lines, 1800, 2400, 1000);
    expect(out.swasthya.path).toEqual([]);
    expect(out.bhagya.path).toHaveLength(11);
    expect(out.hridaya.path).toHaveLength(11);
    // The Mercury line on its own way is another crease
    expect(oneNameEach({ ...lines, swasthya: line(way(LINE_PATH.swasthya), 0.5, 6) }, 1800, 2400, 1000).swasthya.path).toHaveLength(11);
  });

  it('a line cut in two is called broken', () => {
    const img = shot({});
    const fit = fitHand(skinMask(img), W, H)!;
    // Skin of the place beside it is laid over a piece of the heart line
    const mid = evenPath(LINE_PATH.hridaya, 100)[48];
    const [cx, cy] = fit.toPhoto(mid[0], mid[1]);
    const r = Math.round(fit.scale * 0.13);
    const src = new Uint8ClampedArray(img.data);
    const at = (x: number, y: number) => ((Math.round(cy) + y) * W + Math.round(cx) + x) * 4;
    for (let k = 0; k < 3; k++) {
      let sum = 0;
      let n = 0;
      for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++, n++) sum += src[at(x, y) + k];
      for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) {
        const soft = Math.min(1, Math.max(0, (1 - Math.hypot(x, y) / r) * 4));
        img.data[at(x, y) + k] = src[at(x, y) + k] * (1 - soft) + ((sum / n) * 1.02) * soft;
      }
    }
    const cut = analyzePalmImage(img).lines.hridaya;
    const o = toRekhaObs(cut);
    expect(o.visible).toBe('broken');
  });

  it('a long narrow hand is not called broad', () => {
    expect(['jala', 'vayu']).toContain(analyzePalmImage(shot({ narrow: 1.2 })).hasta);
    expect(analyzePalmImage(shot({})).hasta).toBe('agni');
  });
});

describe('Palm scan: no hand, no reading', () => {
  const things: [string, Img][] = [
    ['a wall', flat(() => false)],
    ['a card of skin colour', flat((x, y) => x > 90 && x < 390 && y > 60 && y < 560)],
    ['a face', flat((x, y) => ((x - 240) / 140) ** 2 + ((y - 300) / 200) ** 2 < 1)],
    ['a fist', flat((x, y) => ((x - 240) / 150) ** 2 + ((y - 280) / 150) ** 2 < 1 || (Math.abs(x - 240) < 90 && y > 280))],
    ['an arm', flat(x => Math.abs(x - 240) < 90)],
    ['skin from edge to edge', flat(() => true)],
  ];
  for (const [name, img] of things) {
    it(name, () => {
      const a = analyzePalmImage(img);
      expect(a.quality).toBe('poor');
      expect(a.warnings.length).toBeGreaterThan(0);
      expect(a.lines).toEqual({});
    });
  }
});

describe('Palm scan: words for what was measured', () => {
  const d = (p: Partial<LineDet>): LineDet => ({ cover: 0.9, reach: 0.9, dark: 12, gaps: 0, path: [], ...p });
  it('clear, faint, broken, not seen', () => {
    expect(toRekhaObs(d({}))).toMatchObject({ visible: 'clear', length: 'long', depth: 'deep' });
    expect(toRekhaObs(d({ dark: 4 }))).toMatchObject({ visible: 'faint', depth: 'shallow' });
    expect(toRekhaObs(d({ gaps: 1, cover: 0.65 })).visible).toBe('broken');
    expect(toRekhaObs(d({ cover: 0.1, reach: 0.1 })).visible).toBe('absent');
    expect(toRekhaObs(d({ cover: 0.6, reach: 0.6 })).length).toBe('medium');
  });
  it('the outline of the model is a hand: five fingers high up, one palm lower down', () => {
    const m = modelMask();
    const runs = (r: number) => {
      let n = 0;
      for (let c = 0; c < MASK_COLS; c++) if (m[r * MASK_COLS + c] && !m[r * MASK_COLS + c - 1]) n++;
      return n;
    };
    expect(runs(24)).toBe(4);
    expect(runs(50)).toBe(1);
  });
});
