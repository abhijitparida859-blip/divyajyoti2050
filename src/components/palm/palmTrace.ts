// Finds the lines of a real hand in a photo, on the phone (plain maths, no server, no picture library).
//
// 1. The skin of the photo is laid over the outline of the app's hand model: turned, sized and moved until both
//    cover each other best (also mirrored, for the other hand).
// 2. Every line is looked for only near the place where it lies on a hand: of all smooth ways through that strip
//    the darkest crease is followed.
// 3. What is written down is measured along that way: how much of it is a crease, how far it reaches, how dark it
//    is against the skin beside it and where it is interrupted.
//
// A photo that no hand outline fits gives no lines at all.
import { boxMean } from './palmPixel';
import { evenPath, LINE_PATH, MASK_CELL, MASK_COLS, MASK_ROWS, modelMask, type P2 } from './palmGeometry';
import type { RekhaKey } from './palmShastra1';

export interface HandFit {
  /** Share of the outline and the skin that cover each other (0..1). */
  score: number;
  /** Thumb on the left: the palm of a left hand. */
  mirrored: boolean;
  /** Length against width, compared with the model (1 = the same). */
  aspect: number;
  /** Pixels for one unit of the model. */
  scale: number;
  toPhoto: (x: number, y: number) => [number, number];
}

const DEG = Math.PI / 180;

/** Largest patch of skin with its holes filled, on a coarse grid. */
function handPatch(mask: Uint8Array, w: number, h: number) {
  const k = Math.max(1, Math.max(w, h) / 170);
  const cw = Math.floor(w / k);
  const ch = Math.floor(h / k);
  const c = new Uint8Array(cw * ch);
  for (let y = 0; y < ch; y++) {
    for (let x = 0; x < cw; x++) {
      let on = 0;
      let n = 0;
      for (let j = Math.floor(y * k); j < Math.min(h, (y + 1) * k); j++) for (let i = Math.floor(x * k); i < Math.min(w, (x + 1) * k); i++, n++) on += mask[j * w + i];
      c[y * cw + x] = n && on / n >= 0.5 ? 1 : 0;
    }
  }
  const label = new Int32Array(cw * ch);
  const stack: number[] = [];
  const flood = (start: number, id: number, want: number) => {
    let n = 0;
    label[start] = id;
    stack.push(start);
    while (stack.length) {
      const o = stack.pop() as number;
      n++;
      const x = o % cw;
      for (const q of [x > 0 ? o - 1 : -1, x < cw - 1 ? o + 1 : -1, o - cw, o + cw]) {
        if (q >= 0 && q < c.length && !label[q] && c[q] === want) {
          label[q] = id;
          stack.push(q);
        }
      }
    }
    return n;
  };
  let best = 0;
  let bestN = 0;
  let id = 0;
  for (let o = 0; o < c.length; o++) {
    if (c[o] && !label[o]) {
      const n = flood(o, ++id, 1);
      if (n > bestN) {
        bestN = n;
        best = id;
      }
    }
  }
  const patch = new Uint8Array(cw * ch);
  if (!best) return { patch, cw, ch, k, size: 0 };
  for (let o = 0; o < c.length; o++) c[o] = label[o] === best ? 1 : 0;
  label.fill(0);
  for (let x = 0; x < cw; x++) for (const o of [x, (ch - 1) * cw + x]) if (!c[o] && !label[o]) flood(o, 1, 0);
  for (let y = 0; y < ch; y++) for (const o of [y * cw, y * cw + cw - 1]) if (!c[o] && !label[o]) flood(o, 1, 0);
  for (let o = 0; o < c.length; o++) patch[o] = c[o] || !label[o] ? 1 : 0;
  return { patch, cw, ch, k, size: bestN / c.length };
}

/** Middle and size of the largest circle inside a patch: the palm itself. */
function palmCircle(m: Uint8Array, w: number, h: number) {
  const d = new Float32Array(m.length);
  const r2 = Math.SQRT2;
  const at = (x: number, y: number) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : d[y * w + x]);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (m[y * w + x]) d[y * w + x] = Math.min(at(x - 1, y) + 1, at(x, y - 1) + 1, at(x - 1, y - 1) + r2, at(x + 1, y - 1) + r2);
  let r = 0;
  let cx = 0;
  let cy = 0;
  for (let y = h - 1; y >= 0; y--) {
    for (let x = w - 1; x >= 0; x--) {
      const o = y * w + x;
      if (!m[o]) continue;
      d[o] = Math.min(d[o], at(x + 1, y) + 1, at(x, y + 1) + 1, at(x + 1, y + 1) + r2, at(x - 1, y + 1) + r2);
      if (d[o] > r) {
        r = d[o];
        cx = x + 0.5;
        cy = y + 0.5;
      }
    }
  }
  return { cx, cy, r };
}

interface Cell {
  x: number;
  y: number;
  on: number;
  w: number;
}
let model: { cells: Cell[]; cx: number; cy: number; r: number } | null = null;
function handModel() {
  if (model) return model;
  const m = modelMask();
  const c = palmCircle(m, MASK_COLS, MASK_ROWS);
  const cells: Cell[] = [];
  for (let r = -6; r < MASK_ROWS; r++) {
    for (let q = -7; q < MASK_COLS + 7; q++) {
      const y = 1.2 - (r + 0.5) * MASK_CELL;
      // The forearm is there on one photo and not on the next, and fingers are spread as one likes: the palm decides.
      if (y < -0.92) continue;
      const on = r >= 0 && q >= 0 && q < MASK_COLS ? m[r * MASK_COLS + q] : 0;
      cells.push({ x: -0.9 + (q + 0.5) * MASK_CELL, y, on, w: y > 0.35 ? 0.35 : 1 });
    }
  }
  model = { cells, cx: -0.9 + c.cx * MASK_CELL, cy: 1.2 - c.cy * MASK_CELL, r: c.r * MASK_CELL };
  return model;
}

export function fitHand(mask: Uint8Array, w: number, h: number): HandFit | null {
  const { patch, cw, ch, k, size } = handPatch(mask, w, h);
  if (size < 0.08) return null;
  const pc = palmCircle(patch, cw, ch);
  if (pc.r < 6) return null;
  const md = handModel();
  type Pose = [turn: number, sx: number, sy: number, tx: number, ty: number];
  const place = (p: Pose, flip: number) => {
    const c = Math.cos(p[0] * DEG);
    const s = Math.sin(p[0] * DEG);
    const u = pc.r / md.r;
    return (x: number, y: number): [number, number] => {
      const a = flip * (x - md.cx) * u * p[1];
      const b = -(y - md.cy) * u * p[2];
      return [pc.cx + a * c - b * s + p[3] * pc.r, pc.cy + a * s + b * c + p[4] * pc.r];
    };
  };
  const score = (p: Pose, flip: number, step: number) => {
    const f = place(p, flip);
    let both = 0;
    let any = 0;
    for (let i = 0; i < md.cells.length; i += step) {
      const q = md.cells[i];
      const [x, y] = f(q.x, q.y);
      const xi = Math.floor(x);
      const yi = Math.floor(y);
      // Outside the frame nobody knows: such a cell counts neither way
      if (xi < 0 || yi < 0 || xi >= cw || yi >= ch) continue;
      const s = patch[yi * cw + xi];
      if (s && q.on) both += q.w;
      if (s || q.on) any += q.w;
    }
    return any ? both / any : 0;
  };
  let best = { p: [0, 1, 1, 0, 0] as Pose, flip: 1, s: -1 };
  for (const flip of [1, -1])
    for (let turn = -40; turn <= 40; turn += 8)
      for (const z of [0.8, 0.9, 1, 1.1, 1.22])
        for (const tx of [-0.16, 0, 0.16])
          for (const ty of [-0.2, 0, 0.2]) {
            const p: Pose = [turn, z, z, tx, ty];
            const s = score(p, flip, 5);
            if (s > best.s) best = { p, flip, s };
          }
  let s = score(best.p, best.flip, 1);
  const p = best.p;
  for (let grow = 1; grow > 0.05; grow *= 0.55) {
    const by: Pose = [6 * grow, 0.09 * grow, 0.09 * grow, 0.1 * grow, 0.1 * grow];
    for (let round = 0; round < 6; round++) {
      let better = false;
      for (let i = 0; i < 5; i++) {
        for (const dir of [1, -1]) {
          const old = p[i];
          p[i] = old + dir * by[i];
          const n = score(p, best.flip, 1);
          if (n > s + 1e-6) {
            s = n;
            better = true;
          } else p[i] = old;
        }
      }
      if (!better) break;
    }
  }
  const f = place(p, best.flip);
  // A picture that is skin from edge to edge shows no outline: the palm itself has to lie inside it
  let palm = 0;
  let seen = 0;
  for (const q of md.cells) {
    if (!q.on || q.y > 0.3 || q.y < -0.75) continue;
    palm++;
    const [x, y] = f(q.x, q.y);
    if (x >= 0 && y >= 0 && x < cw && y < ch) seen++;
  }
  if (seen < palm * 0.9) return null;
  return {
    score: s,
    mirrored: best.flip < 0,
    aspect: p[2] / p[1],
    scale: (pc.r / md.r) * k * Math.sqrt(p[1] * p[2]),
    toPhoto: (x, y) => {
      const q = f(x, y);
      return [q[0] * k, q[1] * k];
    },
  };
}

// ---------------------------------------------------------------- the lines

export interface TracedLine {
  /** Share of the way that is a crease (0..1). */
  cover: number;
  /** Share between the first and the last piece of crease (0..1). */
  reach: number;
  /** How much darker the crease is than the skin beside it, in percent. */
  dark: number;
  /** Interruptions between two pieces. */
  gaps: number;
  /** The way itself, in shares of the photo (0..1), from first to last piece. */
  path: [number, number][];
}

const N = 64;
const BAND = 0.1;
const STEP = 0.005;
const J = Math.round(BAND / STEP);
/** What it costs to leave the straight way by one step: a line does not jump to the next crease. */
const TURN = 3;

/** Lines that lie near others or near the edge are looked for in a narrower strip. */
const REACH: Partial<Record<RekhaKey, number>> = { vivaha: 0.035, surya: 0.06, swasthya: 0.07, bhagya: 0.07, buddhi: 0.09 };

export interface TraceTuning {
  /** Contrast in percent from which a point counts as crease. */
  on: number;
}
export const TRACE: TraceTuning = { on: 2.6 };

export function traceWay(g: Float32Array, w: number, h: number, fit: HandFit, way: readonly P2[], reach: number, tune: TraceTuning = TRACE): TracedLine {
  const pts = evenPath(way, N);
  const jn = Math.min(J, Math.round(reach / STEP));
  const width = jn * 2 + 1;
  const val = new Float32Array(N * width);
  const at = (x: number, y: number) => {
    const xi = Math.max(0, Math.min(w - 2, Math.floor(x)));
    const yi = Math.max(0, Math.min(h - 2, Math.floor(y)));
    const a = Math.max(0, Math.min(1, x - xi));
    const b = Math.max(0, Math.min(1, y - yi));
    const o = yi * w + xi;
    return (g[o] * (1 - a) + g[o + 1] * a) * (1 - b) + (g[o + w] * (1 - a) + g[o + w + 1] * a) * b;
  };
  const side = 0.022;
  for (let i = 0; i < N; i++) {
    const a = pts[Math.max(0, i - 1)];
    const b = pts[Math.min(N - 1, i + 1)];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const tx = (b[0] - a[0]) / l;
    const ty = (b[1] - a[1]) / l;
    for (let j = -jn; j <= jn; j++) {
      const x = pts[i][0] - ty * j * STEP;
      const y = pts[i][1] + tx * j * STEP;
      let dark = 0;
      let skin = 0;
      for (let q = -2; q <= 2; q++) {
        const cx = x + tx * q * 0.008;
        const cy = y + ty * q * 0.008;
        const m = fit.toPhoto(cx, cy);
        const u = fit.toPhoto(cx - ty * side, cy + tx * side);
        const v = fit.toPhoto(cx + ty * side, cy - tx * side);
        const s = Math.min(at(u[0], u[1]), at(v[0], v[1]));
        dark += s - at(m[0], m[1]);
        skin += s;
      }
      val[i * width + j + jn] = skin > 0 ? (100 * dark) / skin : 0;
    }
  }
  // The best smooth way through the strip
  const sum = new Float32Array(N * width);
  const from = new Int8Array(N * width);
  const near = (j: number) => ((j - jn) / jn) ** 2 * 0.6;
  for (let j = 0; j < width; j++) sum[j] = Math.min(12, val[j]) - near(j);
  for (let i = 1; i < N; i++) {
    for (let j = 0; j < width; j++) {
      let b = -1e9;
      let bj = 0;
      for (let q = -2; q <= 2; q++) {
        const p = j + q;
        if (p < 0 || p >= width) continue;
        const s = sum[(i - 1) * width + p] - Math.abs(q) * TURN;
        if (s > b) {
          b = s;
          bj = q;
        }
      }
      sum[i * width + j] = b + Math.min(12, val[i * width + j]) - near(j);
      from[i * width + j] = bj;
    }
  }
  let j = 0;
  for (let q = 1; q < width; q++) if (sum[(N - 1) * width + q] > sum[(N - 1) * width + j]) j = q;
  const off = new Int16Array(N);
  const v = new Float32Array(N);
  for (let i = N - 1; i >= 0; i--) {
    off[i] = j - jn;
    v[i] = val[i * width + j];
    j += from[i * width + j];
  }
  const on = Array.from({ length: N }, (_, i) => (v[i] + (v[i - 1] ?? v[i]) + (v[i + 1] ?? v[i])) / 3 >= tune.on);
  // A slip of up to three points is no break, a speck of up to three points is no line
  const runs = (want: boolean) => {
    const r: [number, number][] = [];
    for (let i = 0; i < N; i++) if (on[i] === want) {
      let e = i;
      while (e + 1 < N && on[e + 1] === want) e++;
      r.push([i, e]);
      i = e;
    }
    return r;
  };
  for (const [a, b] of runs(false)) if (b - a < 3 && a > 0 && b < N - 1) on.fill(true, a, b + 1);
  for (const [a, b] of runs(true)) if (b - a < 4) on.fill(false, a, b + 1);
  const live = runs(true);
  if (!live.length) return { cover: 0, reach: 0, dark: 0, gaps: 0, path: [] };
  const first = live[0][0];
  const last = live[live.length - 1][1];
  let n = 0;
  let d = 0;
  for (let i = 0; i < N; i++) if (on[i]) {
    n++;
    d += v[i];
  }
  const path: [number, number][] = [];
  const steps = 11;
  for (let q = 0; q < steps; q++) {
    const i = Math.round(first + ((last - first) * q) / (steps - 1));
    const a = pts[Math.max(0, i - 1)];
    const b = pts[Math.min(N - 1, i + 1)];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const m = fit.toPhoto(pts[i][0] - ((b[1] - a[1]) / l) * off[i] * STEP, pts[i][1] + ((b[0] - a[0]) / l) * off[i] * STEP);
    path.push([Math.round((m[0] / w) * 1000) / 1000, Math.round((m[1] / h) * 1000) / 1000]);
  }
  return { cover: n / N, reach: (last - first + 1) / N, dark: d / n, gaps: live.length - 1, path };
}

/**
 * The outline alone is a few percent off when finger tips or the wrist are cut away. The three great lines put it
 * right: the whole pattern is moved and sized a little until it lies on the darkest creases.
 */
function settle(g: Float32Array, w: number, h: number, fit: HandFit): HandFit {
  const at = (p: [number, number]) => g[Math.max(0, Math.min(h - 1, Math.round(p[1]))) * w + Math.max(0, Math.min(w - 1, Math.round(p[0])))];
  const pts: [x: number, y: number, nx: number, ny: number][] = [];
  for (const k of ['ayu', 'buddhi', 'hridaya'] as const) {
    const e = evenPath(LINE_PATH[k], 26);
    for (let i = 1; i < 25; i++) {
      const dx = e[i + 1][0] - e[i - 1][0];
      const dy = e[i + 1][1] - e[i - 1][1];
      const l = Math.hypot(dx, dy) || 1;
      pts.push([e[i][0], e[i][1], -dy / l, dx / l]);
    }
  }
  const mx = -0.2;
  const my = -0.2;
  const moved = (dx: number, dy: number, z: number) => (x: number, y: number) => fit.toPhoto(mx + (x - mx) * z + dx, my + (y - my) * z + dy);
  const value = (dx: number, dy: number, z: number) => {
    const f = moved(dx, dy, z);
    let sum = 0;
    for (const [x, y, nx, ny] of pts) {
      let best = 0;
      for (const o of [-0.012, 0, 0.012]) {
        const cx = x + nx * o;
        const cy = y + ny * o;
        const a = at(f(cx - nx * 0.024, cy - ny * 0.024));
        const b = at(f(cx + nx * 0.024, cy + ny * 0.024));
        const s = Math.min(a, b);
        if (s > 0) best = Math.max(best, (100 * (s - at(f(cx, cy)))) / s);
      }
      sum += Math.min(10, best);
    }
    return sum / pts.length - 9 * Math.hypot(dx, dy) - 6 * Math.abs(z - 1);
  };
  let best = { dx: 0, dy: 0, z: 1, v: value(0, 0, 1) };
  for (let z = 0.88; z <= 1.121; z += 0.03) for (let dx = -0.09; dx <= 0.091; dx += 0.015) for (let dy = -0.09; dy <= 0.091; dy += 0.015) {
    const v = value(dx, dy, z);
    if (v > best.v) best = { dx, dy, z, v };
  }
  return { ...fit, scale: fit.scale * best.z, toPhoto: moved(best.dx, best.dy, best.z) };
}

export function traceLines(gray: Float32Array, w: number, h: number, outline: HandFit): Record<RekhaKey, TracedLine> {
  const g = boxMean(gray, w, h, Math.max(1, Math.round(outline.scale * 0.004)));
  const fit = settle(g, w, h, outline);
  const lines = Object.fromEntries((Object.keys(LINE_PATH) as RekhaKey[]).map((k) => [k, traceWay(g, w, h, fit, LINE_PATH[k], REACH[k] ?? BAND)])) as Record<RekhaKey, TracedLine>;
  return oneNameEach(lines, w, h, fit.scale);
}

/** Two ways closer than this (units of the model) run on the same crease. */
const SAME_CREASE = 0.03;

/**
 * One crease is one line. The strips of the thin lines cross those of others, so a piece of the fate line could be
 * found a second time as the Mercury line: such a second find is taken back, the stronger one stays.
 */
export function oneNameEach(lines: Record<RekhaKey, TracedLine>, w: number, h: number, scale: number): Record<RekhaKey, TracedLine> {
  const px = (p: [number, number]) => [p[0] * w, p[1] * h];
  const gap = (p: [number, number], way: [number, number][]) => {
    const [x, y] = px(p);
    let best = Infinity;
    for (let i = 1; i < way.length; i++) {
      const [ax, ay] = px(way[i - 1]);
      const [bx, by] = px(way[i]);
      const l = (bx - ax) ** 2 + (by - ay) ** 2 || 1;
      const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / l));
      best = Math.min(best, Math.hypot(ax + t * (bx - ax) - x, ay + t * (by - ay) - y));
    }
    return best / scale;
  };
  const out = { ...lines };
  const thin: RekhaKey[] = ['bhagya', 'surya', 'vivaha', 'swasthya'];
  for (const k of thin) {
    const a = out[k];
    if (!a.path.length) continue;
    const twin = (Object.keys(out) as RekhaKey[]).some((o) => {
      const b = out[o];
      if (o === k || !b.path.length || (thin.includes(o) && b.cover * b.dark < a.cover * a.dark)) return false;
      return a.path.filter((q) => gap(q, b.path) < SAME_CREASE).length > a.path.length / 2;
    });
    if (twin) out[k] = { cover: 0, reach: 0, dark: 0, gaps: 0, path: [] };
  }
  return out;
}
