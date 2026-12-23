// The palm as land (look "Hast Dweep"): heights, rivers and the sea round it, worked out from what the reading
// holds. A raised mount is a high mountain, a flat one hardly a hill, a sunken one a lake; a line is a river:
// wide when deep, thin when faint, dry in the middle when broken, not there when it is not seen.
// Plain numbers only (no DOM, no WebGL), so node can test it. Lengths are in px of a picture of 864 x 1152
// (480 to one unit of the hand model); the grid has half that many cells.
import { PARVAT_KEYS, REKHA_KEYS, drawnLine, mountLevel, type PalmReading } from '../palmReading';
import type { ParvatKey, ParvatObs, RekhaKey, RekhaObs } from '../palmShastra1';
import { evenPath, LINE_PATH, lineParts, MOUNT_AT } from '../palmGeometry';
import { HAND_OUTLINE } from './handOutline';

export const LAND_W = 432;
export const LAND_H = 576;
/** px to one unit of the hand model, and the corner of the picture. */
export const LAND_PX = 480;
const N = LAND_W * LAND_H;
export const landX = (x: number) => (x + 0.9) * LAND_PX;
export const landY = (y: number) => (1.2 - y) * LAND_PX;

export interface LandSpec {
  lines: Record<RekhaKey, { visible: RekhaObs['visible']; length?: RekhaObs['length']; depth?: RekhaObs['depth'] }>;
  mounts: Record<ParvatKey, ParvatObs['level'] | null>;
}

const each = <K extends string, V>(keys: readonly K[], f: (k: K) => V) => Object.fromEntries(keys.map((k) => [k, f(k)])) as Record<K, V>;

/** The land of the first page: a picture, nobody's reading. */
export const FIRST_LAND: LandSpec = {
  lines: each(REKHA_KEYS, (k) => ({ visible: k === 'ayu' || k === 'buddhi' || k === 'hridaya' ? 'clear' : k === 'bhagya' ? 'faint' : 'absent' }) as LandSpec['lines'][RekhaKey]),
  mounts: each(PARVAT_KEYS, (k) => (k === 'guru' || k === 'surya' || k === 'shukra' ? 'raised' : k === 'ketuRahu' ? 'flat' : 'normal')),
};

/** Only what was read or picked stands on the land; a mount nobody picked stays a low green rise. */
export const landOf = (r: PalmReading | null): LandSpec =>
  r ? { lines: each(REKHA_KEYS, (k) => drawnLine(r, k)), mounts: each(PARVAT_KEYS, (k) => mountLevel(r, k)) } : FIRST_LAND;

export const MOUNT_TALL: Record<ParvatObs['level'] | 'open', number> = { raised: 94, normal: 46, flat: 13, depressed: 0, open: 19 };

// ---- noise
const hash = (x: number, y: number) => {
  let q = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0;
  q = Math.imul(q ^ (q >>> 13), 1274126177);
  return ((q ^ (q >>> 16)) >>> 0) / 4294967296;
};
const vn = (x: number, y: number) => {
  const i = Math.floor(x);
  const j = Math.floor(y);
  const a = x - i;
  const b = y - j;
  const u = a * a * (3 - 2 * a);
  const v = b * b * (3 - 2 * b);
  return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v;
};
const fbm = (x: number, y: number) => {
  let s = 0;
  let a = 0.5;
  for (let i = 0; i < 4; i++) {
    s += a * vn(x, y);
    x = x * 2.03 + 17;
    y = y * 2.03 + 9;
    a *= 0.5;
  }
  return s;
};
const ridge = (x: number, y: number) => {
  let s = 0;
  let a = 0.5;
  for (let i = 0; i < 5; i++) {
    const v = 1 - Math.abs(2 * vn(x, y) - 1);
    s += a * v * v;
    x = x * 2.1 + 5;
    y = y * 2.1 + 31;
    a *= 0.5;
  }
  return s;
};
export const step01 = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

// ---- what never changes: the coast, the roughness of the ground
interface Ground {
  /** Distance to the coast in px, more than 0 on land. */
  coast: Float32Array;
  plain: Float32Array;
  rough: Float32Array;
}
let ground: Ground | null = null;

function coastline(): Float32Array {
  const pts = HAND_OUTLINE.map(([x, y]) => [landX(x) / 2, landY(y) / 2]);
  const n = pts.length;
  const near = new Int32Array(N).fill(-1);
  const d2 = new Float32Array(N).fill(1e12);
  const dist = (o: number, s: number) => {
    const px = o % LAND_W;
    const py = (o - px) / LAND_W;
    const [ax, ay] = pts[s];
    const [bx, by] = pts[(s + 1) % n];
    const vx = bx - ax;
    const vy = by - ay;
    const t = Math.max(0, Math.min(1, ((px - ax) * vx + (py - ay) * vy) / (vx * vx + vy * vy || 1)));
    return (px - ax - t * vx) ** 2 + (py - ay - t * vy) ** 2;
  };
  const tryIt = (o: number, s: number) => {
    if (s < 0 || s === near[o]) return;
    const d = dist(o, s);
    if (d < d2[o]) {
      d2[o] = d;
      near[o] = s;
    }
  };
  for (let s = 0; s < n; s++) {
    const [ax, ay] = pts[s];
    const [bx, by] = pts[(s + 1) % n];
    const m = Math.ceil(Math.hypot(bx - ax, by - ay)) + 1;
    for (let k = 0; k <= m; k++) {
      const cx = Math.round(ax + ((bx - ax) * k) / m);
      const cy = Math.round(ay + ((by - ay) * k) / m);
      for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) if (cx + u >= 0 && cy + v >= 0 && cx + u < LAND_W && cy + v < LAND_H) tryIt((cy + v) * LAND_W + cx + u, s);
    }
  }
  // the nearest piece of coast is handed on from cell to cell, twice down and up
  for (let pass = 0; pass < 2; pass++) {
    for (let y = 0; y < LAND_H; y++) {
      for (let x = 0; x < LAND_W; x++) {
        const o = y * LAND_W + x;
        if (x) tryIt(o, near[o - 1]);
        if (y) tryIt(o, near[o - LAND_W]);
        if (x && y) tryIt(o, near[o - LAND_W - 1]);
        if (y && x < LAND_W - 1) tryIt(o, near[o - LAND_W + 1]);
      }
      for (let x = LAND_W - 2; x >= 0; x--) tryIt(y * LAND_W + x, near[y * LAND_W + x + 1]);
    }
    for (let y = LAND_H - 1; y >= 0; y--) {
      for (let x = LAND_W - 1; x >= 0; x--) {
        const o = y * LAND_W + x;
        if (x < LAND_W - 1) tryIt(o, near[o + 1]);
        if (y < LAND_H - 1) tryIt(o, near[o + LAND_W]);
        if (x < LAND_W - 1 && y < LAND_H - 1) tryIt(o, near[o + LAND_W + 1]);
        if (x && y < LAND_H - 1) tryIt(o, near[o + LAND_W - 1]);
      }
      for (let x = 1; x < LAND_W; x++) tryIt(y * LAND_W + x, near[y * LAND_W + x - 1]);
    }
  }
  const out = new Float32Array(N);
  for (let y = 0; y < LAND_H; y++) {
    // cells between an odd and an even crossing of the row lie on land
    const cut: number[] = [];
    for (let s = 0; s < n; s++) {
      const [ax, ay] = pts[s];
      const [bx, by] = pts[(s + 1) % n];
      if (ay <= y !== by <= y) cut.push(ax + ((y - ay) * (bx - ax)) / (by - ay));
    }
    cut.sort((a, b) => a - b);
    let c = 0;
    for (let x = 0; x < LAND_W; x++) {
      while (c < cut.length && cut[c] < x) c++;
      out[y * LAND_W + x] = Math.sqrt(d2[y * LAND_W + x]) * 2 * (c % 2 ? 1 : -1);
    }
  }
  return out;
}

function groundOnce(): Ground {
  if (ground) return ground;
  const coast = coastline();
  const plain = new Float32Array(N);
  const rough = new Float32Array(N);
  const y0 = landY(0.42);
  const y1 = landY(-0.1);
  for (let j = 0; j < LAND_H; j++) {
    for (let i = 0; i < LAND_W; i++) {
      const o = j * LAND_W + i;
      const d = coast[o];
      if (d <= 0) continue;
      const x = i * 2;
      const y = j * 2;
      const finger = (1 - step01(y0, y1, y)) * (x < landX(0.42) ? 1 : 0.6);
      plain[o] = 16 * (1 - Math.exp(-d / 16)) + 12 * step01(6, 60, d) * fbm(x / 60, y / 60) + (finger > 0 ? finger * 20 * step01(4, 34, d) * (0.6 + 0.8 * ridge(x / 45, y / 45)) : 0);
      rough[o] = (0.55 + 0.9 * ridge(x / 70 + 3, y / 70)) * step01(0, 26, d);
    }
  }
  ground = { coast, plain, rough };
  return ground;
}

const WIDE: Record<RekhaKey, number> = { ayu: 6.4, buddhi: 5.8, hridaya: 5.4, bhagya: 4.4, surya: 4, vivaha: 3, swasthya: 3.8 };
const DEEP = { deep: 1.3, medium: 1, shallow: 0.68 } as const;

/** Half the width of a river in px. */
export const riverHalf = (k: RekhaKey, o: LandSpec['lines'][RekhaKey]): number => WIDE[k] * (o.visible === 'faint' ? 0.42 : 1) * DEEP[o.depth ?? 'medium'];

/** How far from the bank a river is still felt. */
const BANK = 36;

/**
 * Four numbers to a cell: height, distance to the water of a river or lake (below 0 in it), place along the
 * river (it flows), distance out to sea (0 on land).
 */
export function buildLand(spec: LandSpec): Float32Array {
  const { coast, plain, rough } = groundOnce();
  const river = new Float32Array(N).fill(99);
  const way = new Float32Array(N);
  for (const k of REKHA_KEYS) {
    const o = spec.lines[k];
    const parts = lineParts(o);
    if (!parts.length) continue;
    const half = riverHalf(k, o);
    const run = evenPath(LINE_PATH[k], 160);
    const last = parts[parts.length - 1][1];
    run.forEach(([rx, ry], i) => {
      const t = i / (run.length - 1);
      if (t > last) return;
      const wet = parts.some(([a, b]) => t >= a && t <= b);
      const cx = landX(rx) + (vn(i * 0.09, half) - 0.5) * 7;
      const cy = landY(ry) + (vn(i * 0.09, half + 7) - 0.5) * 7;
      // it begins and ends narrow; where a broken line stops, only the sand of its bed is left
      const r = half * (0.55 + 0.6 * t) * (0.35 + 0.65 * step01(0, 0.1, last - t)) * (k === 'bhagya' || k === 'swasthya' || k === 'surya' ? 0.4 + 0.6 * step01(0, 0.1, t) : 1);
      const x0 = Math.max(0, Math.floor((cx - r - BANK) / 2));
      const x1 = Math.min(LAND_W - 1, Math.ceil((cx + r + BANK) / 2));
      const y0 = Math.max(0, Math.floor((cy - r - BANK) / 2));
      const y1 = Math.min(LAND_H - 1, Math.ceil((cy + r + BANK) / 2));
      for (let y = y0; y <= y1; y++) {
        for (let x = x0; x <= x1; x++) {
          const at = y * LAND_W + x;
          const far = Math.hypot(x * 2 - cx, y * 2 - cy);
          const d = wet ? far - r : Math.max(1, far - r * 0.5);
          if (d < river[at]) {
            river[at] = d;
            way[at] = t;
          }
        }
      }
    });
  }
  const tops = PARVAT_KEYS.map((k) => {
    const m = MOUNT_AT[k];
    const level = spec.mounts[k];
    return { x: landX(m.x), y: landY(m.y), r: m.r * LAND_PX, a: MOUNT_TALL[level ?? 'open'] * (k === 'ketuRahu' ? 0.45 : k.startsWith('mangal') ? 0.75 : 1), lake: level === 'depressed' };
  });
  const out = new Float32Array(N * 4);
  for (let j = 0; j < LAND_H; j++) {
    const y = j * 2;
    const wrist = 1 - step01(1152 * 0.86, 1152 * 0.95, y);
    for (let i = 0; i < LAND_W; i++) {
      const o = j * LAND_W + i;
      const x = i * 2;
      const d = coast[o];
      let rv = river[o];
      if (d <= 0) {
        // The slope runs on below the water, so that the coast is smooth and not a stair of cells
        out[o * 4] = Math.max(-14, d * 0.6);
        out[o * 4 + 1] = rv;
        out[o * 4 + 2] = way[o];
        out[o * 4 + 3] = -d;
        continue;
      }
      let m = 0;
      for (const t of tops) {
        const q = Math.hypot(x - t.x, y - t.y) / t.r;
        if (q > 2.4) continue;
        if (t.lake) rv = Math.min(rv, (q - 0.52 - (vn(x / 26, y / 26) - 0.5) * 0.3) * t.r);
        else m = Math.max(m, t.a * Math.exp(-q * q * 1.9));
      }
      let v = plain[o] + m * rough[o];
      v *= 0.16 + 0.84 * step01(-1, 24, rv);
      if (rv < 0) v = Math.min(v, 5);
      const dry = wrist > 0.02;
      out[o * 4] = dry ? Math.max(1.2, v * wrist) : -3;
      out[o * 4 + 1] = rv;
      out[o * 4 + 2] = way[o];
      out[o * 4 + 3] = dry ? 0 : Math.max(1, (y - 1152 * 0.945) * 0.8);
    }
  }
  return out;
}

/** Height of the land at a point of the hand, in units of the model. */
export function landHeight(land: Float32Array, x: number, y: number): number {
  const i = Math.max(0, Math.min(LAND_W - 1, Math.round(landX(x) / 2)));
  const j = Math.max(0, Math.min(LAND_H - 1, Math.round(landY(y) / 2)));
  return Math.max(0, land[(j * LAND_W + i) * 4]) / LAND_PX;
}
