// ============================================================================
//  DIVYAJYOTI SCENE ART — one hand-composed picture per Status Studio scene
//  • 23 scenes, each with its own sky, landmarks, foreground and motion
//    (not a recolour of another scene)
//  • Plain Canvas2D, no image files; the same picture is used for the Studio
//    thumbnails, the photo poster window and every video frame
//  • Composed for a wide window: landmarks sit left and right, the centre
//    stays calm because the app logo and the title tab are drawn there
// ============================================================================
import type { ScenicFrameMeta, ScenicLandscapeKind } from './scenicFramesCatalog';

type Ctx = CanvasRenderingContext2D;

export interface SceneBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface SceneEnv {
  ctx: Ctx;
  x: number;
  y: number;
  w: number;
  h: number;
  /** 1 unit = 1 px on a picture 300 px tall. */
  u: number;
  /** Horizon line (absolute y). */
  hz: number;
  /** Bottom edge (absolute y). */
  by: number;
  t: number;
  anim: boolean;
  spec: SceneSpec;
}

interface SceneSpec {
  /** Sky gradient: top, middle, near the horizon. */
  sky: readonly [string, string, string];
  /** Ground or water gradient below the horizon: top, bottom. */
  ground: readonly [string, string];
  /** Horizon as a fraction of the picture height (1 = no ground). */
  horizon: number;
  paint: (e: SceneEnv) => void;
}

const TAU = Math.PI * 2;
const pos = (v: number) => Math.max(0.1, v);
const X = (e: SceneEnv, f: number) => e.x + f * e.w;
const Y = (e: SceneEnv, f: number) => e.y + f * e.h;

/** Stable pseudo-random number in [0, 1) for item i. */
function hash(i: number, salt = 0): number {
  const s = Math.sin(i * 127.1 + salt * 311.7 + 17.3) * 43758.5453;
  return s - Math.floor(s);
}

// ─── Shared small motifs (also used by the poster layouts and video openings) ──

export function drawFlowerBlossom(
  ctx: Ctx,
  x: number,
  y: number,
  radius: number,
  petalCount: number,
  petalColor: string,
  centerColor: string,
  rotRad = 0
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotRad);
  ctx.fillStyle = petalColor;
  for (let i = 0; i < petalCount; i++) {
    const a = (i * TAU) / petalCount;
    ctx.save();
    ctx.rotate(a);
    ctx.beginPath();
    ctx.ellipse(radius * 0.52, 0, pos(radius * 0.48), pos(radius * 0.28), 0, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = centerColor;
  ctx.beginPath();
  ctx.arc(0, 0, pos(radius * 0.28), 0, TAU);
  ctx.fill();
  ctx.restore();
}

export function drawButterfly(
  ctx: Ctx,
  x: number,
  y: number,
  size: number,
  wingColor: string,
  timeSec: number,
  phase: number
): void {
  const wingScale = 0.45 + 0.55 * Math.abs(Math.sin(timeSec * 6.5 + phase));
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(timeSec * 2 + phase) * 0.25);
  ctx.fillStyle = wingColor;
  ctx.beginPath();
  ctx.ellipse(-size * 0.5 * wingScale, -size * 0.2, pos(size * 0.52 * wingScale), pos(size * 0.4), -0.3, 0, TAU);
  ctx.ellipse(size * 0.5 * wingScale, -size * 0.2, pos(size * 0.52 * wingScale), pos(size * 0.4), 0.3, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#fef08a';
  ctx.beginPath();
  ctx.ellipse(-size * 0.36 * wingScale, size * 0.28, pos(size * 0.34 * wingScale), pos(size * 0.26), 0.2, 0, TAU);
  ctx.ellipse(size * 0.36 * wingScale, size * 0.28, pos(size * 0.34 * wingScale), pos(size * 0.26), -0.2, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#1f2937';
  ctx.beginPath();
  ctx.ellipse(0, 0, pos(size * 0.08), pos(size * 0.5), 0, 0, TAU);
  ctx.fill();
  ctx.restore();
}

/** Rangoli mandala: three petal rings, a dot ring and a centre bindu. */
export function drawRangoliMandala(
  ctx: Ctx,
  x: number,
  y: number,
  r: number,
  colors: readonly [string, string, string, string],
  rot: number
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  const rings: { n: number; rr: number; w: number; c: string }[] = [
    { n: 16, rr: r, w: r * 0.15, c: colors[0] },
    { n: 12, rr: r * 0.72, w: r * 0.17, c: colors[1] },
    { n: 8, rr: r * 0.46, w: r * 0.19, c: colors[2] },
  ];
  rings.forEach((ring) => {
    ctx.fillStyle = ring.c;
    for (let i = 0; i < ring.n; i++) {
      ctx.save();
      ctx.rotate((i * TAU) / ring.n);
      ctx.beginPath();
      ctx.ellipse(ring.rr * 0.62, 0, pos(ring.rr * 0.38), pos(ring.w), 0, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
  });
  ctx.fillStyle = colors[3];
  for (let i = 0; i < 24; i++) {
    const a = (i * TAU) / 24;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * r * 1.08, Math.sin(a) * r * 1.08, Math.max(1, r * 0.035), 0, TAU);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(0, 0, pos(r * 0.16), 0, TAU);
  ctx.fill();
  ctx.fillStyle = colors[0];
  ctx.beginPath();
  ctx.arc(0, 0, pos(r * 0.07), 0, TAU);
  ctx.fill();
  ctx.restore();
}

/** Clay diya with a flickering flame. */
export function drawDiyaLamp(ctx: Ctx, x: number, y: number, s: number, t: number, animated: boolean, phase: number): void {
  ctx.save();
  ctx.translate(x, y);
  const glow = ctx.createRadialGradient(0, -s * 0.9, Math.max(0.5, s * 0.1), 0, -s * 0.9, pos(s * 2.6));
  glow.addColorStop(0, 'rgba(253, 224, 71, 0.55)');
  glow.addColorStop(1, 'rgba(253, 224, 71, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, -s * 0.9, pos(s * 2.6), 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#9a3412';
  ctx.beginPath();
  ctx.moveTo(-s * 1.2, 0);
  ctx.quadraticCurveTo(0, s * 1.1, s * 1.2, 0);
  ctx.quadraticCurveTo(s * 1.45, -s * 0.18, s * 1.1, -s * 0.22);
  ctx.lineTo(-s * 1.1, -s * 0.22);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fbbf24';
  ctx.fillRect(-s * 1.1, -s * 0.26, s * 2.2, s * 0.1);
  const flick = animated ? 1 + 0.16 * Math.sin(t * 11 + phase) : 1;
  ctx.fillStyle = '#fde047';
  ctx.beginPath();
  ctx.ellipse(0, -s * 0.75, pos(s * 0.32), pos(s * 0.62 * flick), 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#fb923c';
  ctx.beginPath();
  ctx.ellipse(0, -s * 0.62, pos(s * 0.16), pos(s * 0.34 * flick), 0, 0, TAU);
  ctx.fill();
  ctx.restore();
}

/** Firework burst: rays and sparks that grow and fade in the video. */
export function drawFireworkBurst(
  ctx: Ctx,
  x: number,
  y: number,
  maxR: number,
  color: string,
  t: number,
  animated: boolean,
  phase: number
): void {
  const p = animated ? (t * 0.55 + phase) % 1 : 0.62;
  const r = maxR * (0.25 + 0.75 * p);
  const alpha = animated ? Math.max(0, 1 - p) : 0.75;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(1, maxR * 0.025);
  for (let i = 0; i < 14; i++) {
    const a = (i * TAU) / 14;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * r * 0.35, y + Math.sin(a) * r * 0.35);
    ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * r * 1.08, y + Math.sin(a) * r * 1.08, Math.max(1, maxR * 0.03), 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

// ─── Sky, light and weather ──────────────────────────────────────────────────

function paintGround(e: SceneEnv, top = e.spec.ground[0], bottom = e.spec.ground[1], from = e.hz): void {
  if (from >= e.by) return;
  const { ctx } = e;
  const g = ctx.createLinearGradient(0, from, 0, e.by);
  g.addColorStop(0, top);
  g.addColorStop(1, bottom);
  ctx.fillStyle = g;
  ctx.fillRect(e.x, from, e.w, e.by - from + 1);
}

function sun(e: SceneEnv, x: number, y: number, r: number, core: string, glow: string, rays: boolean): void {
  const { ctx } = e;
  const p = 1 + 0.05 * Math.sin(e.t * 1.6);
  const R = r * 3.6 * p;
  const halo = ctx.createRadialGradient(x, y, r * 0.5, x, y, R);
  halo.addColorStop(0, glow);
  halo.addColorStop(1, 'rgba(255, 237, 160, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(x, y, R, 0, TAU);
  ctx.fill();
  if (rays) {
    ctx.save();
    ctx.globalAlpha = 0.17;
    ctx.fillStyle = core;
    const n = 18;
    const rot = e.t * 0.05;
    for (let i = 0; i < n; i++) {
      const a = rot + (i * TAU) / n;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a - 0.05) * r * 1.15, y + Math.sin(a - 0.05) * r * 1.15);
      ctx.lineTo(x + Math.cos(a) * r * 4.4, y + Math.sin(a) * r * 4.4);
      ctx.lineTo(x + Math.cos(a + 0.05) * r * 1.15, y + Math.sin(a + 0.05) * r * 1.15);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }
  const d = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
  d.addColorStop(0, '#fffbeb');
  d.addColorStop(1, core);
  ctx.fillStyle = d;
  ctx.beginPath();
  ctx.arc(x, y, pos(r), 0, TAU);
  ctx.fill();
}

function moon(e: SceneEnv, x: number, y: number, r: number): void {
  const { ctx } = e;
  const halo = ctx.createRadialGradient(x, y, r * 0.8, x, y, r * 4);
  halo.addColorStop(0, 'rgba(226, 232, 240, 0.45)');
  halo.addColorStop(1, 'rgba(226, 232, 240, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(x, y, r * 4, 0, TAU);
  ctx.fill();
  const d = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
  d.addColorStop(0, '#ffffff');
  d.addColorStop(1, '#cbd5e1');
  ctx.fillStyle = d;
  ctx.beginPath();
  ctx.arc(x, y, pos(r), 0, TAU);
  ctx.fill();
  ctx.fillStyle = 'rgba(100, 116, 139, 0.28)';
  for (const [dx, dy, rr] of [
    [-0.32, -0.18, 0.2],
    [0.25, 0.1, 0.26],
    [-0.1, 0.38, 0.14],
    [0.38, -0.36, 0.11],
  ] as const) {
    ctx.beginPath();
    ctx.arc(x + dx * r, y + dy * r, pos(rr * r), 0, TAU);
    ctx.fill();
  }
}

function crescent(e: SceneEnv, x: number, y: number, r: number, color = '#fef9c3'): void {
  const { ctx } = e;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, pos(r), 0.35 * Math.PI, 1.65 * Math.PI, false);
  ctx.arc(x + r * 0.45, y - r * 0.12, pos(r * 0.86), 1.62 * Math.PI, 0.4 * Math.PI, true);
  ctx.closePath();
  ctx.fill();
}

function stars(e: SceneEnv, n: number, maxY: number, seed: number, rgb = '248, 250, 252'): void {
  const { ctx } = e;
  for (let i = 0; i < n; i++) {
    const sx = X(e, hash(i, seed));
    const sy = e.y + hash(i, seed + 1) * (maxY - e.y);
    const r = Math.max(0.6, (0.6 + hash(i, seed + 2) * 1.5) * e.u);
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(e.t * 2.1 + i * 1.7));
    ctx.fillStyle = `rgba(${rgb}, ${tw.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, TAU);
    ctx.fill();
  }
}

function cloud(e: SceneEnv, x: number, y: number, s: number, color: string): void {
  const { ctx } = e;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, pos(48 * s), pos(13 * s), 0, 0, TAU);
  ctx.ellipse(x - 20 * s, y - 7 * s, pos(20 * s), pos(14 * s), 0, 0, TAU);
  ctx.ellipse(x + 4 * s, y - 14 * s, pos(22 * s), pos(18 * s), 0, 0, TAU);
  ctx.ellipse(x + 26 * s, y - 6 * s, pos(17 * s), pos(12 * s), 0, 0, TAU);
  ctx.fill();
}

/** Drifting position along the picture width (wraps around). */
function drift(e: SceneEnv, start: number, speed: number, span = 1.3): number {
  const p = (((start + e.t * speed) % span) + span) % span;
  return X(e, p - (span - 1) / 2);
}

function birdShape(ctx: Ctx, x: number, y: number, span: number, flap: number): void {
  ctx.beginPath();
  ctx.moveTo(x - span, y - flap);
  ctx.quadraticCurveTo(x - span * 0.45, y - Math.abs(flap) - span * 0.35, x, y);
  ctx.quadraticCurveTo(x + span * 0.45, y - Math.abs(flap) - span * 0.35, x + span, y - flap);
  ctx.stroke();
}

/** A loose flock that crosses the sky. */
function birds(e: SceneEnv, start: number, yf: number, n: number, size: number, color: string, speed = 0.03): void {
  const { ctx } = e;
  const cx = drift(e, start, speed, 1.4);
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  ctx.lineWidth = Math.max(1, size * 0.18 * e.u);
  for (let i = 0; i < n; i++) {
    const bx = cx + (hash(i, 3) - 0.5) * 70 * e.u + i * 6 * e.u;
    const by = Y(e, yf) + (hash(i, 4) - 0.5) * 34 * e.u + Math.sin(e.t * 2 + i) * 3 * e.u;
    const span = (size + hash(i, 5) * size * 0.5) * e.u;
    birdShape(ctx, bx, by, span, Math.sin(e.t * 7 + i * 1.3) * span * 0.45);
  }
  ctx.restore();
}

/** Ridge of hills or mountains through points [xFrac, yFrac], filled down to `base`. */
function ridge(e: SceneEnv, pts: readonly (readonly [number, number])[], base: number, color: string | CanvasGradient, snow?: string): void {
  const { ctx } = e;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(X(e, pts[0][0]), base);
  for (const [px, py] of pts) ctx.lineTo(X(e, px), Y(e, py));
  ctx.lineTo(X(e, pts[pts.length - 1][0]), base);
  ctx.closePath();
  ctx.fill();
  if (!snow) return;
  ctx.fillStyle = snow;
  for (let i = 1; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i - 1];
    const [px, py] = pts[i];
    const [bx, by] = pts[i + 1];
    if (py >= ay || py >= by) continue;
    const L = [X(e, px + (ax - px) * 0.32), Y(e, py + (ay - py) * 0.32)];
    const R = [X(e, px + (bx - px) * 0.32), Y(e, py + (by - py) * 0.32)];
    const P = [X(e, px), Y(e, py)];
    ctx.beginPath();
    ctx.moveTo(P[0], P[1]);
    ctx.lineTo(R[0], R[1]);
    ctx.lineTo(P[0] + (R[0] - P[0]) * 0.55, R[1] - (R[1] - P[1]) * 0.18);
    ctx.lineTo(P[0] + (R[0] - P[0]) * 0.2, R[1] + (R[1] - P[1]) * 0.05);
    ctx.lineTo(P[0] - (P[0] - L[0]) * 0.35, L[1] - (L[1] - P[1]) * 0.12);
    ctx.lineTo(L[0], L[1]);
    ctx.closePath();
    ctx.fill();
  }
}

/** Row of rounded tree crowns along a base line. */
function treeLine(e: SceneEnv, base: number, color: string, size: number, seed: number, x0 = 0, x1 = 1): void {
  const { ctx } = e;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(X(e, x0), base);
  let x = X(e, x0);
  let i = 0;
  while (x < X(e, x1)) {
    const r = (8 + hash(i, seed) * 12) * size * e.u;
    ctx.arc(x + r * 0.8, base - r * 0.55, pos(r), Math.PI, 0);
    x += r * 1.45;
    i++;
  }
  ctx.lineTo(X(e, x1), base);
  ctx.closePath();
  ctx.fill();
}

function mist(e: SceneEnv, yf: number, alpha: number, speed: number, seed: number): void {
  const { ctx } = e;
  ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
  for (let i = 0; i < 4; i++) {
    const x = drift(e, hash(i, seed), speed * (0.7 + hash(i, seed + 1) * 0.6), 1.6);
    ctx.beginPath();
    ctx.ellipse(x, Y(e, yf) + (hash(i, seed + 2) - 0.5) * 16 * e.u, pos(e.w * 0.22), pos(8 * e.u), 0, 0, TAU);
    ctx.fill();
  }
}

// ─── Water ───────────────────────────────────────────────────────────────────

function ripples(e: SceneEnv, color: string, n: number, seed: number, from = e.hz): void {
  const { ctx } = e;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  ctx.lineWidth = Math.max(0.8, 1.4 * e.u);
  const depthH = e.by - from;
  for (let i = 0; i < n; i++) {
    const d = 0.05 + 0.95 * hash(i, seed);
    const yy = from + d * depthH;
    const len = (6 + 30 * d) * e.u * (0.6 + hash(i, seed + 3));
    const xx = X(e, hash(i, seed + 1)) + Math.sin(e.t * 1.3 + i) * 5 * e.u;
    ctx.beginPath();
    ctx.moveTo(xx - len / 2, yy);
    ctx.lineTo(xx + len / 2, yy);
    ctx.stroke();
  }
  ctx.restore();
}

/** Glittering light path on water below a sun, moon or lamp. */
function lightPath(e: SceneEnv, x: number, from: number, halfW: number, color: string, seed = 1): void {
  const { ctx } = e;
  ctx.fillStyle = color;
  const rows = 14;
  for (let i = 0; i < rows; i++) {
    const f = i / rows;
    const yy = from + f * (e.by - from) * 0.9;
    const w = halfW * (0.35 + f * 0.9) * (0.55 + 0.45 * Math.abs(Math.sin(e.t * 2.4 + i * 1.9 + seed)));
    ctx.fillRect(x - w + (hash(i, seed) - 0.5) * halfW * 0.4, yy, w * 2, Math.max(1, 2.2 * e.u));
  }
}

// ─── Buildings ───────────────────────────────────────────────────────────────

/** Odisha rekha deula: curved tower, amalaka, kalasa, Nila Chakra and flag. */
function rekhaDeula(e: SceneEnv, x: number, base: number, h: number, color: string | CanvasGradient, rib?: string, flag = '#ef4444'): void {
  const { ctx } = e;
  const w = h * 0.34;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x - w * 0.62, base);
  ctx.lineTo(x - w * 0.62, base - h * 0.08);
  ctx.lineTo(x - w * 0.5, base - h * 0.1);
  ctx.lineTo(x - w * 0.5, base - h * 0.24);
  ctx.bezierCurveTo(x - w * 0.5, base - h * 0.56, x - w * 0.36, base - h * 0.76, x - w * 0.22, base - h * 0.8);
  ctx.lineTo(x + w * 0.22, base - h * 0.8);
  ctx.bezierCurveTo(x + w * 0.36, base - h * 0.76, x + w * 0.5, base - h * 0.56, x + w * 0.5, base - h * 0.24);
  ctx.lineTo(x + w * 0.5, base - h * 0.1);
  ctx.lineTo(x + w * 0.62, base - h * 0.08);
  ctx.lineTo(x + w * 0.62, base);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x, base - h * 0.825, pos(w * 0.3), pos(h * 0.03), 0, 0, TAU);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x, base - h * 0.865, pos(w * 0.12), pos(h * 0.022), 0, 0, TAU);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x, base - h * 0.9, pos(w * 0.07), pos(h * 0.03), 0, 0, TAU);
  ctx.fill();
  const cr = Math.max(1.2, w * 0.11);
  const cy = base - h * 0.96;
  ctx.strokeStyle = color;
  ctx.lineWidth = pos(cr * 0.3);
  ctx.beginPath();
  ctx.arc(x, cy, cr, 0, TAU);
  ctx.stroke();
  ctx.lineWidth = pos(cr * 0.16);
  for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 4;
    ctx.beginPath();
    ctx.moveTo(x - Math.cos(a) * cr, cy - Math.sin(a) * cr);
    ctx.lineTo(x + Math.cos(a) * cr, cy + Math.sin(a) * cr);
    ctx.stroke();
  }
  const staffTop = base - h * 1.16;
  const sw = Math.max(1, cr * 0.26);
  ctx.fillRect(x - sw / 2, staffTop, sw, Math.max(1, h * 0.2 - cr));
  const fl = h * 0.17;
  const fh = h * 0.07;
  const wv = Math.sin(e.t * 4 + x) * fh * 0.3;
  ctx.fillStyle = flag;
  ctx.beginPath();
  ctx.moveTo(x, staffTop);
  ctx.quadraticCurveTo(x + fl * 0.5, staffTop - fh * 0.3 + wv, x + fl, staffTop + fh * 0.25);
  ctx.quadraticCurveTo(x + fl * 0.5, staffTop + fh * 0.75 + wv, x, staffTop + fh);
  ctx.closePath();
  ctx.fill();
  if (rib) {
    ctx.strokeStyle = rib;
    ctx.lineWidth = pos(w * 0.035);
    for (const f of [-0.3, -0.12, 0.12, 0.3]) {
      ctx.beginPath();
      ctx.moveTo(x + w * f * 1.5, base - h * 0.24);
      ctx.quadraticCurveTo(x + w * f * 1.45, base - h * 0.6, x + w * f * 0.62, base - h * 0.79);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(x - w * 0.5, base - h * 0.17);
    ctx.lineTo(x + w * 0.5, base - h * 0.17);
    ctx.stroke();
  }
}

/** Pidha deula (stepped pyramid roof) — the hall in front of an Odisha temple. */
function pidhaDeula(e: SceneEnv, x: number, base: number, h: number, color: string | CanvasGradient): void {
  const { ctx } = e;
  const w = h * 0.95;
  ctx.fillStyle = color;
  ctx.fillRect(x - w * 0.42, base - h * 0.34, w * 0.84, h * 0.34);
  for (let k = 0; k < 4; k++) {
    const y0 = base - h * 0.34 - k * h * 0.13;
    const y1 = y0 - h * 0.11;
    const w0 = w * (0.5 - k * 0.085);
    const w1 = w0 * 0.84;
    ctx.beginPath();
    ctx.moveTo(x - w0, y0);
    ctx.lineTo(x - w1, y1);
    ctx.lineTo(x + w1, y1);
    ctx.lineTo(x + w0, y0);
    ctx.closePath();
    ctx.fill();
  }
  const gy = base - h * 0.34 - 4 * h * 0.13 + h * 0.02;
  ctx.beginPath();
  ctx.moveTo(x - w * 0.17, gy);
  ctx.quadraticCurveTo(x - w * 0.17, gy - h * 0.13, x, gy - h * 0.15);
  ctx.quadraticCurveTo(x + w * 0.17, gy - h * 0.13, x + w * 0.17, gy);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x, gy - h * 0.19, pos(w * 0.05), pos(h * 0.04), 0, 0, TAU);
  ctx.fill();
}

/** Himalayan stone temple: hall, tiered pyramid roof, kalasa and flag. */
function stoneTemple(e: SceneEnv, x: number, base: number, h: number, wall: string, roof: string): void {
  const { ctx } = e;
  const w = h * 0.8;
  ctx.fillStyle = wall;
  ctx.fillRect(x - w * 0.5, base - h * 0.42, w, h * 0.42);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
  for (let r = 1; r < 4; r++) ctx.fillRect(x - w * 0.5, base - h * 0.42 + r * h * 0.105, w, Math.max(0.8, h * 0.008));
  ctx.fillStyle = '#1c1917';
  ctx.beginPath();
  ctx.moveTo(x - w * 0.1, base);
  ctx.lineTo(x - w * 0.1, base - h * 0.2);
  ctx.quadraticCurveTo(x, base - h * 0.3, x + w * 0.1, base - h * 0.2);
  ctx.lineTo(x + w * 0.1, base);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = roof;
  for (let k = 0; k < 3; k++) {
    const y0 = base - h * 0.42 - k * h * 0.14;
    const w0 = w * (0.6 - k * 0.15);
    const w1 = w0 * 0.72;
    ctx.beginPath();
    ctx.moveTo(x - w0, y0);
    ctx.lineTo(x - w1, y0 - h * 0.14);
    ctx.lineTo(x + w1, y0 - h * 0.14);
    ctx.lineTo(x + w0, y0);
    ctx.closePath();
    ctx.fill();
  }
  const top = base - h * 0.84;
  ctx.beginPath();
  ctx.moveTo(x - w * 0.12, top);
  ctx.lineTo(x, top - h * 0.13);
  ctx.lineTo(x + w * 0.12, top);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.ellipse(x, top - h * 0.15, pos(w * 0.035), pos(h * 0.03), 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#ea580c';
  const fy = top - h * 0.28;
  ctx.fillRect(x - 0.6, fy, 1.2, h * 0.12);
  ctx.beginPath();
  ctx.moveTo(x, fy);
  ctx.lineTo(x + h * 0.14, fy + h * 0.03 + Math.sin(e.t * 4) * h * 0.01);
  ctx.lineTo(x, fy + h * 0.07);
  ctx.closePath();
  ctx.fill();
}

/** Small domed pavilion on four pillars. */
function chhatri(ctx: Ctx, x: number, base: number, s: number, color: string): void {
  ctx.fillStyle = color;
  ctx.fillRect(x - 12 * s, base - 3 * s, 24 * s, 3 * s);
  for (const px of [-10, -3.5, 3.5, 10]) ctx.fillRect(x + px * s - 1.1 * s, base - 16 * s, 2.2 * s, 14 * s);
  ctx.fillRect(x - 14 * s, base - 19 * s, 28 * s, 3 * s);
  ctx.beginPath();
  ctx.moveTo(x - 11 * s, base - 19 * s);
  ctx.bezierCurveTo(x - 12 * s, base - 30 * s, x - 4 * s, base - 33 * s, x, base - 36 * s);
  ctx.bezierCurveTo(x + 4 * s, base - 33 * s, x + 12 * s, base - 30 * s, x + 11 * s, base - 19 * s);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(x - 0.8 * s, base - 41 * s, 1.6 * s, 6 * s);
}

/** Palace wing with crenellations, rows of arched jharokha windows and a roof chhatri. */
function palaceWing(e: SceneEnv, x0: number, x1: number, base: number, top: number, wall: string, trim: string, inner: string, chhatriAt: number): void {
  const { ctx } = e;
  const u = e.u;
  ctx.fillStyle = wall;
  ctx.fillRect(x0, top, x1 - x0, base - top);
  const mw = 7 * u;
  for (let x = x0; x < x1 - mw; x += mw * 2) ctx.fillRect(x, top - 6 * u, mw, 6 * u);
  chhatri(ctx, chhatriAt, top - 5 * u, 1.5 * u, trim);
  const rows = 2;
  const winW = 22 * u;
  const rowH = (base - top) / (rows + 0.4);
  let n = 0;
  for (let r = 0; r < rows; r++) {
    const wy = top + rowH * (r + 0.5);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
    ctx.fillRect(x0, wy + rowH * 0.42, x1 - x0, 3 * u);
    for (let x = x0 + winW * 1.1; x < x1 - winW * 0.9; x += winW * 2.3) {
      n++;
      // Bangaldar canopy over the window
      ctx.fillStyle = trim;
      ctx.beginPath();
      ctx.moveTo(x - winW * 0.72, wy - rowH * 0.2);
      ctx.quadraticCurveTo(x, wy - rowH * 0.48, x + winW * 0.72, wy - rowH * 0.2);
      ctx.quadraticCurveTo(x, wy - rowH * 0.3, x - winW * 0.72, wy - rowH * 0.2);
      ctx.fill();
      // Arched opening; some are lit from inside
      const lit = hash(n, 77) > 0.55;
      ctx.fillStyle = lit ? '#fcd34d' : inner;
      ctx.beginPath();
      ctx.moveTo(x - winW * 0.42, wy + rowH * 0.36);
      ctx.lineTo(x - winW * 0.42, wy - rowH * 0.02);
      ctx.quadraticCurveTo(x, wy - rowH * 0.3, x + winW * 0.42, wy - rowH * 0.02);
      ctx.lineTo(x + winW * 0.42, wy + rowH * 0.36);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = trim;
      ctx.lineWidth = Math.max(0.8, 1.6 * u);
      ctx.stroke();
      // Little balcony
      ctx.fillStyle = trim;
      ctx.fillRect(x - winW * 0.62, wy + rowH * 0.34, winW * 1.24, 3.4 * u);
      for (let k = -2; k <= 2; k++) ctx.fillRect(x + k * winW * 0.24 - 0.8 * u, wy + rowH * 0.34 + 3 * u, 1.6 * u, 5 * u);
    }
  }
}

/** Marble palace: platform, arched hall, onion dome and corner chhatris. */
function marblePalace(e: SceneEnv, cx: number, base: number, s: number, light: string, shade: string): void {
  const { ctx } = e;
  ctx.fillStyle = light;
  ctx.fillRect(cx - 70 * s, base - 8 * s, 140 * s, 8 * s);
  ctx.fillRect(cx - 52 * s, base - 50 * s, 104 * s, 42 * s);
  ctx.fillStyle = shade;
  for (const ax of [-34, 0, 34]) {
    const aw = ax === 0 ? 13 : 8;
    const ah = ax === 0 ? 34 : 24;
    ctx.beginPath();
    ctx.moveTo(cx + (ax - aw) * s, base - 8 * s);
    ctx.lineTo(cx + (ax - aw) * s, base - (8 + ah - aw) * s);
    ctx.quadraticCurveTo(cx + ax * s, base - (8 + ah + aw * 0.4) * s, cx + (ax + aw) * s, base - (8 + ah - aw) * s);
    ctx.lineTo(cx + (ax + aw) * s, base - 8 * s);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = light;
  ctx.fillRect(cx - 22 * s, base - 60 * s, 44 * s, 10 * s);
  ctx.beginPath();
  ctx.moveTo(cx - 24 * s, base - 60 * s);
  ctx.bezierCurveTo(cx - 40 * s, base - 84 * s, cx - 14 * s, base - 104 * s, cx, base - 116 * s);
  ctx.bezierCurveTo(cx + 14 * s, base - 104 * s, cx + 40 * s, base - 84 * s, cx + 24 * s, base - 60 * s);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = shade;
  ctx.beginPath();
  ctx.moveTo(cx + 2 * s, base - 112 * s);
  ctx.bezierCurveTo(cx + 22 * s, base - 96 * s, cx + 34 * s, base - 80 * s, cx + 22 * s, base - 62 * s);
  ctx.lineTo(cx + 12 * s, base - 62 * s);
  ctx.bezierCurveTo(cx + 22 * s, base - 82 * s, cx + 12 * s, base - 100 * s, cx + 2 * s, base - 112 * s);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#facc15';
  ctx.fillRect(cx - 1 * s, base - 128 * s, 2 * s, 13 * s);
  ctx.beginPath();
  ctx.arc(cx, base - 129 * s, pos(2.4 * s), 0, TAU);
  ctx.fill();
  chhatri(ctx, cx - 44 * s, base - 50 * s, 0.85 * s, light);
  chhatri(ctx, cx + 44 * s, base - 50 * s, 0.85 * s, light);
  ctx.fillStyle = light;
  for (const tx of [-64, 64]) {
    ctx.fillRect(cx + tx * s - 3 * s, base - 92 * s, 6 * s, 84 * s);
    ctx.beginPath();
    ctx.arc(cx + tx * s, base - 93 * s, pos(4.5 * s), Math.PI, 0);
    ctx.fill();
  }
}

// ─── Plants and flowers ──────────────────────────────────────────────────────

function leaf(ctx: Ctx, x: number, y: number, len: number, wid: number, ang: number, color: string, rib?: string): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(len * 0.5, -wid, len, 0);
  ctx.quadraticCurveTo(len * 0.5, wid, 0, 0);
  ctx.fill();
  if (rib) {
    ctx.strokeStyle = rib;
    ctx.lineWidth = Math.max(0.6, wid * 0.12);
    ctx.beginPath();
    ctx.moveTo(len * 0.05, 0);
    ctx.lineTo(len * 0.9, 0);
    ctx.stroke();
  }
  ctx.restore();
}

function palm(e: SceneEnv, x: number, base: number, h: number, lean: number, trunk: string, frond: string): void {
  const { ctx } = e;
  const tx = x + lean * h;
  const ty = base - h;
  ctx.strokeStyle = trunk;
  ctx.lineCap = 'round';
  ctx.lineWidth = Math.max(1.5, h * 0.05);
  ctx.beginPath();
  ctx.moveTo(x, base);
  ctx.quadraticCurveTo(x + lean * h * 0.15, base - h * 0.55, tx, ty);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.25)';
  ctx.lineWidth = Math.max(0.6, h * 0.012);
  for (let k = 1; k < 9; k++) {
    const f = k / 9;
    const px = x + (tx - x) * f * f + lean * h * 0.15 * 2 * f * (1 - f);
    const py = base - h * 0.55 * 2 * f * (1 - f) - h * f * f;
    ctx.beginPath();
    ctx.moveTo(px - h * 0.025, py);
    ctx.lineTo(px + h * 0.025, py);
    ctx.stroke();
  }
  const sway = Math.sin(e.t * 1.6 + x) * 0.06;
  for (let i = 0; i < 8; i++) {
    const a = -Math.PI / 2 + (i - 3.5) * 0.42 + sway;
    const L = h * (0.42 + 0.08 * Math.cos(i));
    const tipX = tx + Math.cos(a) * L;
    const tipY = ty + Math.sin(a) * L * 0.55 + L * 0.35;
    const midX = tx + Math.cos(a) * L * 0.55;
    const midY = ty + Math.sin(a) * L * 0.55 - L * 0.08;
    ctx.fillStyle = frond;
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.quadraticCurveTo(midX, midY - L * 0.08, tipX, tipY);
    ctx.quadraticCurveTo(midX, midY + L * 0.1, tx, ty + L * 0.03);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#78350f';
  for (const [dx, dy] of [[-0.03, 0.03], [0.025, 0.035], [0, 0.06]] as const) {
    ctx.beginPath();
    ctx.arc(tx + dx * h, ty + dy * h, pos(h * 0.028), 0, TAU);
    ctx.fill();
  }
}

function lotus(ctx: Ctx, x: number, y: number, s: number, petal: string, inner: string): void {
  ctx.save();
  ctx.translate(x, y);
  const layers = [
    { n: 7, len: 30, wid: 9, spread: 2.3, color: petal },
    { n: 5, len: 27, wid: 8.5, spread: 1.45, color: inner },
    { n: 3, len: 23, wid: 7.5, spread: 0.6, color: petal },
  ];
  for (const l of layers) {
    ctx.fillStyle = l.color;
    for (let i = 0; i < l.n; i++) {
      const a = (i - (l.n - 1) / 2) * (l.spread / Math.max(1, l.n - 1));
      ctx.save();
      ctx.rotate(a);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(-l.wid * s, -l.len * s * 0.55, 0, -l.len * s);
      ctx.quadraticCurveTo(l.wid * s, -l.len * s * 0.55, 0, 0);
      ctx.fill();
      ctx.restore();
    }
  }
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.ellipse(0, -4 * s, pos(5 * s), pos(2.4 * s), 0, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function lilyPad(ctx: Ctx, x: number, y: number, r: number, color: string, rot: number): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.ellipse(x, y, pos(r), pos(r * 0.38), 0, rot + 0.3, rot + TAU - 0.05);
  ctx.closePath();
  ctx.fill();
}

function sunflower(ctx: Ctx, x: number, y: number, r: number, rot: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  for (const [n, rr, col, off] of [
    [16, 1, '#f59e0b', 0.1],
    [16, 0.9, '#facc15', 0.3],
  ] as const) {
    ctx.fillStyle = col;
    for (let i = 0; i < n; i++) {
      ctx.save();
      ctx.rotate((i * TAU) / n + off);
      ctx.beginPath();
      ctx.ellipse(r * 0.62 * rr, 0, pos(r * 0.42 * rr), pos(r * 0.13), 0, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
  }
  ctx.fillStyle = '#78350f';
  ctx.beginPath();
  ctx.arc(0, 0, pos(r * 0.38), 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#451a03';
  for (let i = 0; i < 10; i++) {
    const a = i * 2.4;
    const d = r * 0.28 * Math.sqrt((i + 1) / 10);
    ctx.beginPath();
    ctx.arc(Math.cos(a) * d, Math.sin(a) * d, pos(r * 0.04), 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

function hibiscus(ctx: Ctx, x: number, y: number, r: number, rot: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  for (let i = 0; i < 5; i++) {
    ctx.save();
    ctx.rotate((i * TAU) / 5);
    const g = ctx.createLinearGradient(0, 0, r, 0);
    g.addColorStop(0, '#7f1d1d');
    g.addColorStop(0.35, '#dc2626');
    g.addColorStop(1, '#ef4444');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(r * 0.35, -r * 0.55, r * 1.05, -r * 0.5, r, 0);
    ctx.bezierCurveTo(r * 1.05, r * 0.5, r * 0.35, r * 0.55, 0, 0);
    ctx.fill();
    ctx.restore();
  }
  ctx.strokeStyle = '#fde68a';
  ctx.lineWidth = Math.max(0.8, r * 0.06);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(r * 0.5, -r * 0.4, r * 0.95, -r * 0.75);
  ctx.stroke();
  ctx.fillStyle = '#facc15';
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.arc(r * (0.7 + i * 0.06), -r * (0.5 + i * 0.06), pos(r * 0.05), 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

function rose(ctx: Ctx, x: number, y: number, r: number, color: string, dark: string): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, pos(r), 0, TAU);
  ctx.fill();
  ctx.strokeStyle = dark;
  ctx.lineWidth = Math.max(0.7, r * 0.14);
  ctx.beginPath();
  ctx.arc(x, y, pos(r * 0.62), 0.2, 4.2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + r * 0.05, y, pos(r * 0.32), 2.6, 6.4);
  ctx.stroke();
}

function starFlower(ctx: Ctx, x: number, y: number, r: number, color: string, center: string, rot = 0): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = rot + (i * Math.PI) / 5 - Math.PI / 2;
    const rr = i % 2 === 0 ? r : r * 0.42;
    const px = x + Math.cos(a) * rr;
    const py = y + Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = center;
  ctx.beginPath();
  ctx.arc(x, y, pos(r * 0.22), 0, TAU);
  ctx.fill();
}

function bush(ctx: Ctx, x: number, base: number, w: number, h: number, color: string, seed: number): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const bx = x - w / 2 + (i + 0.5) * (w / 6);
    const r = h * (0.45 + hash(i, seed) * 0.35);
    ctx.moveTo(bx + r, base - r * 0.6);
    ctx.arc(bx, base - r * 0.6, pos(r), 0, TAU);
  }
  ctx.fill();
  ctx.fillRect(x - w / 2, base - h * 0.4, w, h * 0.4);
}

function bambooStalk(e: SceneEnv, x: number, base: number, top: number, w: number, color: string, node: string, leafColor: string, phase: number): void {
  const { ctx } = e;
  const sway = Math.sin(e.t * 1.2 + phase) * 6 * e.u;
  const segs = 7;
  const segH = (base - top) / segs;
  for (let i = 0; i < segs; i++) {
    const y0 = base - i * segH;
    const y1 = y0 - segH;
    const f0 = i / segs;
    const f1 = (i + 1) / segs;
    const x0 = x + sway * f0 * f0;
    const x1 = x + sway * f1 * f1;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x0 - w / 2, y0);
    ctx.lineTo(x1 - w / 2, y1 + 1);
    ctx.lineTo(x1 + w / 2, y1 + 1);
    ctx.lineTo(x0 + w / 2, y0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
    ctx.fillRect(x0 - w * 0.3, y1 + 2, Math.max(0.8, w * 0.18), segH - 3);
    ctx.fillStyle = node;
    ctx.fillRect(x1 - w * 0.62, y1, w * 1.24, Math.max(1, w * 0.22));
    if (i >= 3 && i % 2 === 1) {
      const dir = (i + Math.round(phase)) % 4 === 1 ? 1 : -1;
      for (let k = 0; k < 3; k++) {
        leaf(ctx, x1, y1, (26 + k * 5) * e.u, 4.2 * e.u, dir > 0 ? 0.25 + k * 0.35 + sway * 0.002 : Math.PI - 0.25 - k * 0.35, leafColor);
      }
    }
  }
}

function songbird(ctx: Ctx, x: number, y: number, s: number, dir: number, body: string, belly: string): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-9 * s, 2 * s);
  ctx.lineTo(-20 * s, 9 * s);
  ctx.lineTo(-17 * s, 3 * s);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(0, 0, pos(11 * s), pos(7 * s), -0.2, 0, TAU);
  ctx.fill();
  ctx.fillStyle = belly;
  ctx.beginPath();
  ctx.ellipse(2 * s, 3 * s, pos(7 * s), pos(4 * s), -0.2, 0, TAU);
  ctx.fill();
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(9 * s, -6 * s, pos(5.5 * s), 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#f59e0b';
  ctx.beginPath();
  ctx.moveTo(14 * s, -7 * s);
  ctx.lineTo(19 * s, -5.5 * s);
  ctx.lineTo(14 * s, -4.5 * s);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(10.5 * s, -7 * s, pos(1.2 * s), 0, TAU);
  ctx.fill();
  ctx.restore();
}

function swan(e: SceneEnv, x: number, y: number, s: number, dir: number): void {
  const { ctx } = e;
  for (const mirror of [true, false]) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(dir, mirror ? -0.55 : 1);
    ctx.globalAlpha = mirror ? 0.25 : 1;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(-30 * s, -2 * s);
    ctx.quadraticCurveTo(-26 * s, -16 * s, -6 * s, -12 * s);
    ctx.quadraticCurveTo(10 * s, -10 * s, 16 * s, -4 * s);
    ctx.quadraticCurveTo(12 * s, 4 * s, -6 * s, 4 * s);
    ctx.quadraticCurveTo(-22 * s, 4 * s, -30 * s, -2 * s);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineCap = 'round';
    ctx.lineWidth = Math.max(1.2, 5 * s);
    ctx.beginPath();
    ctx.moveTo(12 * s, -6 * s);
    ctx.bezierCurveTo(24 * s, -14 * s, 10 * s, -26 * s, 16 * s, -36 * s);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(18 * s, -37 * s, pos(4 * s), 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.moveTo(21 * s, -38 * s);
    ctx.lineTo(29 * s, -35 * s);
    ctx.lineTo(21 * s, -34.5 * s);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(148, 163, 184, 0.45)';
    ctx.beginPath();
    ctx.moveTo(-20 * s, -6 * s);
    ctx.quadraticCurveTo(-6 * s, -16 * s, 6 * s, -7 * s);
    ctx.quadraticCurveTo(-6 * s, -3 * s, -20 * s, -6 * s);
    ctx.fill();
    ctx.restore();
  }
}

function crane(ctx: Ctx, x: number, y: number, s: number, flap: number, color: string, ink: string): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  ctx.lineWidth = Math.max(1, 2.2 * s);
  ctx.beginPath();
  ctx.moveTo(8 * s, 0);
  ctx.lineTo(26 * s, -3 * s);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-8 * s, 1 * s);
  ctx.lineTo(-26 * s, 4 * s);
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, 0, pos(10 * s), pos(3.4 * s), -0.05, 0, TAU);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(27 * s, -3.5 * s, pos(2.2 * s), 0, TAU);
  ctx.fill();
  ctx.fillStyle = ink;
  ctx.beginPath();
  ctx.moveTo(28.5 * s, -4 * s);
  ctx.lineTo(35 * s, -3 * s);
  ctx.lineTo(28.5 * s, -2.4 * s);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-4 * s, -1 * s);
  ctx.quadraticCurveTo(-2 * s, -14 * s * flap, 10 * s, -22 * s * flap);
  ctx.lineTo(5 * s, -1 * s);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = ink;
  ctx.beginPath();
  ctx.moveTo(7 * s, -20 * s * flap);
  ctx.lineTo(10 * s, -22 * s * flap);
  ctx.lineTo(6 * s, -12 * s * flap);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function peacock(e: SceneEnv, x: number, base: number, s: number): void {
  const { ctx } = e;
  const bodyX = x;
  const bodyY = base - 30 * s;
  const fan = 1 + 0.04 * Math.sin(e.t * 1.5);
  const R = 66 * s * fan;
  for (let i = 0; i < 17; i++) {
    const a = Math.PI + 0.12 + (i * (Math.PI - 0.24)) / 16;
    const ex = bodyX + Math.cos(a) * R;
    const ey = bodyY - 6 * s + Math.sin(a) * R * 0.9;
    ctx.strokeStyle = '#15803d';
    ctx.lineWidth = Math.max(0.8, 1.6 * s);
    ctx.beginPath();
    ctx.moveTo(bodyX, bodyY);
    ctx.lineTo(ex, ey);
    ctx.stroke();
    ctx.fillStyle = 'rgba(22, 163, 74, 0.65)';
    ctx.beginPath();
    ctx.ellipse(ex, ey, pos(9 * s), pos(6 * s), a, 0, TAU);
    ctx.fill();
  }
  for (let i = 0; i < 17; i++) {
    const a = Math.PI + 0.12 + (i * (Math.PI - 0.24)) / 16;
    const ex = bodyX + Math.cos(a) * R;
    const ey = bodyY - 6 * s + Math.sin(a) * R * 0.9;
    ctx.fillStyle = '#ca8a04';
    ctx.beginPath();
    ctx.ellipse(ex, ey, pos(6 * s), pos(4.6 * s), a, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#0d9488';
    ctx.beginPath();
    ctx.ellipse(ex, ey, pos(4.2 * s), pos(3.2 * s), a, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#1e3a8a';
    ctx.beginPath();
    ctx.ellipse(ex, ey, pos(2.2 * s), pos(1.8 * s), a, 0, TAU);
    ctx.fill();
  }
  ctx.strokeStyle = '#92400e';
  ctx.lineWidth = Math.max(0.8, 1.6 * s);
  ctx.beginPath();
  ctx.moveTo(bodyX - 3 * s, bodyY + 10 * s);
  ctx.lineTo(bodyX - 5 * s, base);
  ctx.moveTo(bodyX + 3 * s, bodyY + 10 * s);
  ctx.lineTo(bodyX + 4 * s, base);
  ctx.stroke();
  const bg = ctx.createLinearGradient(bodyX, bodyY - 30 * s, bodyX, bodyY + 12 * s);
  bg.addColorStop(0, '#0ea5e9');
  bg.addColorStop(1, '#1e3a8a');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.ellipse(bodyX, bodyY, pos(9 * s), pos(14 * s), 0, 0, TAU);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(bodyX - 3 * s, bodyY - 8 * s);
  ctx.quadraticCurveTo(bodyX - 2 * s, bodyY - 24 * s, bodyX + 5 * s, bodyY - 32 * s);
  ctx.lineTo(bodyX + 8 * s, bodyY - 29 * s);
  ctx.quadraticCurveTo(bodyX + 3 * s, bodyY - 20 * s, bodyX + 5 * s, bodyY - 8 * s);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.arc(bodyX + 6 * s, bodyY - 32 * s, pos(4 * s), 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#fef3c7';
  ctx.beginPath();
  ctx.moveTo(bodyX + 9 * s, bodyY - 33 * s);
  ctx.lineTo(bodyX + 15 * s, bodyY - 31 * s);
  ctx.lineTo(bodyX + 9 * s, bodyY - 30 * s);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#0ea5e9';
  ctx.lineWidth = Math.max(0.6, 0.8 * s);
  for (const dx of [-3, 0, 3]) {
    ctx.beginPath();
    ctx.moveTo(bodyX + 5 * s, bodyY - 35 * s);
    ctx.lineTo(bodyX + (5 + dx) * s, bodyY - 43 * s);
    ctx.stroke();
    ctx.fillStyle = '#0ea5e9';
    ctx.beginPath();
    ctx.arc(bodyX + (5 + dx) * s, bodyY - 43.5 * s, pos(1.3 * s), 0, TAU);
    ctx.fill();
  }
}

function kadambaTree(e: SceneEnv, x: number, base: number, s: number): void {
  const { ctx } = e;
  ctx.fillStyle = '#57301a';
  ctx.beginPath();
  ctx.moveTo(x - 6 * s, base);
  ctx.quadraticCurveTo(x - 3 * s, base - 30 * s, x - 2 * s, base - 62 * s);
  ctx.lineTo(x + 4 * s, base - 62 * s);
  ctx.quadraticCurveTo(x + 4 * s, base - 30 * s, x + 7 * s, base);
  ctx.closePath();
  ctx.fill();
  const crowns: readonly (readonly [number, number, number])[] = [
    [-30, -70, 28], [0, -92, 32], [30, -72, 27], [-14, -110, 24], [18, -110, 23], [-44, -88, 18], [44, -90, 18],
  ];
  ctx.fillStyle = '#14532d';
  ctx.beginPath();
  for (const [dx, dy, r] of crowns) {
    ctx.moveTo(x + dx * s + r * s, base + dy * s);
    ctx.arc(x + dx * s, base + dy * s, pos(r * s), 0, TAU);
  }
  ctx.fill();
  ctx.fillStyle = 'rgba(74, 222, 128, 0.22)';
  ctx.beginPath();
  for (const [dx, dy, r] of crowns) {
    ctx.moveTo(x + (dx - 4) * s + r * 0.6 * s, base + (dy - 6) * s);
    ctx.arc(x + (dx - 4) * s, base + (dy - 6) * s, pos(r * 0.6 * s), 0, TAU);
  }
  ctx.fill();
  for (let i = 0; i < 14; i++) {
    const fx = x + (hash(i, 41) - 0.5) * 100 * s;
    const fy = base - (66 + hash(i, 42) * 58) * s;
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(fx, fy, pos(4.2 * s), 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#fef3c7';
    ctx.beginPath();
    ctx.arc(fx - 1.2 * s, fy - 1.2 * s, pos(1.6 * s), 0, TAU);
    ctx.fill();
  }
}

function bananaPlant(e: SceneEnv, x: number, base: number, s: number, dir: number): void {
  const { ctx } = e;
  ctx.fillStyle = '#65a30d';
  ctx.fillRect(x - 5 * s, base - 70 * s, 10 * s, 70 * s);
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  ctx.fillRect(x - 3 * s, base - 70 * s, 2.5 * s, 70 * s);
  const sway = Math.sin(e.t * 1.3 + x) * 0.05;
  for (let i = 0; i < 6; i++) {
    const a = -Math.PI / 2 + (i - 2.5) * 0.55 * dir + sway;
    leaf(ctx, x, base - 68 * s, (58 - Math.abs(i - 2.5) * 6) * s, 12 * s, a, i % 2 ? '#16a34a' : '#22c55e', '#bbf7d0');
  }
}

function blossomBranch(e: SceneEnv, pts: readonly (readonly [number, number])[], width: number, seed: number): void {
  const { ctx } = e;
  ctx.strokeStyle = '#5b3a29';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(1, width);
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.stroke();
  ctx.lineWidth = Math.max(0.7, width * 0.4);
  for (let i = 1; i < pts.length; i++) {
    const [px, py] = pts[i];
    const a = (hash(i, seed) - 0.5) * 2.4 + Math.PI / 2;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px + Math.cos(a) * 18 * e.u, py + Math.sin(a) * 18 * e.u);
    ctx.stroke();
  }
  for (let i = 0; i < pts.length * 4; i++) {
    const seg = Math.min(pts.length - 2, Math.floor(i / 4));
    const f = hash(i, seed + 1);
    const px = pts[seg][0] + (pts[seg + 1][0] - pts[seg][0]) * f + (hash(i, seed + 2) - 0.5) * 22 * e.u;
    const py = pts[seg][1] + (pts[seg + 1][1] - pts[seg][1]) * f + (hash(i, seed + 3) - 0.5) * 22 * e.u;
    if (i % 3 === 0) starFlower(ctx, px, py, 6 * e.u, '#fff7ed', '#f97316', hash(i, 9));
    else drawFlowerBlossom(ctx, px, py, 8 * e.u, 5, i % 2 ? '#f9a8d4' : '#fbcfe8', '#be185d', hash(i, 7) * 3);
  }
}

function reed(ctx: Ctx, x: number, base: number, h: number, bend: number, s: number): void {
  const tipX = x + bend * h;
  const tipY = base - h;
  ctx.strokeStyle = '#a16207';
  ctx.lineWidth = Math.max(0.7, 1.4 * s);
  ctx.beginPath();
  ctx.moveTo(x, base);
  ctx.quadraticCurveTo(x, base - h * 0.6, tipX, tipY);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.88)';
  ctx.lineWidth = Math.max(0.6, 1.3 * s);
  for (let k = 0; k < 9; k++) {
    const f = 0.62 + k * 0.045;
    const px = x + (tipX - x) * f * f;
    const py = base - h * 0.6 * 2 * f * (1 - f) - h * f * f;
    const side = k % 2 ? 1 : -1;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px + side * 7 * s + bend * 8 * s, py - 5 * s);
    ctx.stroke();
  }
}

function bell(ctx: Ctx, x: number, top: number, len: number, s: number, swing: number): void {
  ctx.save();
  ctx.translate(x, top);
  ctx.rotate(swing);
  ctx.strokeStyle = '#a16207';
  ctx.lineWidth = Math.max(0.8, 1.6 * s);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, len);
  ctx.stroke();
  const g = ctx.createLinearGradient(-9 * s, 0, 9 * s, 0);
  g.addColorStop(0, '#92400e');
  g.addColorStop(0.45, '#fbbf24');
  g.addColorStop(1, '#92400e');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(-3 * s, len);
  ctx.quadraticCurveTo(-8 * s, len + 4 * s, -9 * s, len + 16 * s);
  ctx.lineTo(9 * s, len + 16 * s);
  ctx.quadraticCurveTo(8 * s, len + 4 * s, 3 * s, len);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#78350f';
  ctx.beginPath();
  ctx.arc(0, len + 18 * s, pos(2.4 * s), 0, TAU);
  ctx.fill();
  ctx.restore();
}

function marigoldBall(ctx: Ctx, x: number, y: number, r: number, color: string): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, pos(r), 0, TAU);
  ctx.fill();
  ctx.fillStyle = 'rgba(124, 45, 18, 0.35)';
  ctx.beginPath();
  ctx.arc(x + r * 0.15, y + r * 0.15, pos(r * 0.45), 0, TAU);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.beginPath();
  ctx.arc(x - r * 0.35, y - r * 0.35, pos(r * 0.3), 0, TAU);
  ctx.fill();
}

/** Mango-leaf toran with marigolds, hung across the top of the picture. */
function toran(e: SceneEnv, y0: number, sag: number, leafLen: number): void {
  const { ctx } = e;
  ctx.strokeStyle = '#a16207';
  ctx.lineWidth = Math.max(1, 2 * e.u);
  ctx.beginPath();
  ctx.moveTo(e.x, y0);
  ctx.quadraticCurveTo(X(e, 0.5), y0 + sag * 2, e.x + e.w, y0);
  ctx.stroke();
  const n = Math.max(9, Math.round(e.w / (leafLen * 0.55)));
  for (let i = 0; i <= n; i++) {
    const f = i / n;
    const x = X(e, f);
    const y = y0 + sag * 4 * f * (1 - f);
    const sway = Math.sin(e.t * 2 + i * 0.7) * 0.12;
    if (i % 2 === 0) {
      leaf(ctx, x, y, leafLen, leafLen * 0.3, Math.PI / 2 + sway, '#15803d', 'rgba(220, 252, 231, 0.6)');
    } else {
      marigoldBall(ctx, x, y + leafLen * 0.28, leafLen * 0.26, i % 4 === 1 ? '#f97316' : '#facc15');
    }
  }
}

function kalash(ctx: Ctx, x: number, base: number, s: number): void {
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + (i - 2) * 0.42;
    leaf(ctx, x, base - 62 * s, 34 * s, 8 * s, a, i % 2 ? '#15803d' : '#16a34a', '#bbf7d0');
  }
  ctx.fillStyle = '#78350f';
  ctx.beginPath();
  ctx.ellipse(x, base - 74 * s, pos(13 * s), pos(15 * s), 0, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = '#b45309';
  ctx.lineWidth = Math.max(0.6, 1 * s);
  for (let k = -2; k <= 2; k++) {
    ctx.beginPath();
    ctx.moveTo(x + k * 4 * s, base - 88 * s);
    ctx.quadraticCurveTo(x + k * 6 * s, base - 74 * s, x + k * 4 * s, base - 60 * s);
    ctx.stroke();
  }
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(x - 13 * s, base - 72 * s, 26 * s, 3 * s);
  const g = ctx.createLinearGradient(x - 34 * s, 0, x + 34 * s, 0);
  g.addColorStop(0, '#92400e');
  g.addColorStop(0.4, '#fbbf24');
  g.addColorStop(0.55, '#fef3c7');
  g.addColorStop(1, '#92400e');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(x, base - 60 * s, pos(18 * s), pos(4 * s), 0, 0, TAU);
  ctx.fill();
  ctx.fillRect(x - 11 * s, base - 60 * s, 22 * s, 10 * s);
  ctx.beginPath();
  ctx.arc(x, base - 26 * s, pos(32 * s), 0, TAU);
  ctx.fill();
  ctx.fillRect(x - 14 * s, base - 4 * s, 28 * s, 4 * s);
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(x - 31 * s, base - 34 * s, 62 * s, 4 * s);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(x - 31 * s, base - 30 * s, 62 * s, 2 * s);
  ctx.fillStyle = '#b91c1c';
  for (const [dx, dy] of [[-12, -18], [0, -14], [12, -18], [-6, -8], [6, -8]] as const) {
    ctx.beginPath();
    ctx.arc(x + dx * s, base + dy * s, pos(2.6 * s), 0, TAU);
    ctx.fill();
  }
}

function aartiThali(e: SceneEnv, x: number, y: number, s: number): void {
  const { ctx } = e;
  const g = ctx.createLinearGradient(x - 40 * s, 0, x + 40 * s, 0);
  g.addColorStop(0, '#92400e');
  g.addColorStop(0.5, '#fde68a');
  g.addColorStop(1, '#92400e');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(x, y, pos(42 * s), pos(10 * s), 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = 'rgba(120, 53, 15, 0.35)';
  ctx.beginPath();
  ctx.ellipse(x, y - 1 * s, pos(34 * s), pos(6.5 * s), 0, 0, TAU);
  ctx.fill();
  for (const [dx, col] of [[-26, '#f97316'], [-18, '#facc15'], [20, '#dc2626'], [28, '#f97316']] as const) {
    marigoldBall(ctx, x + dx * s, y - 2 * s, 4 * s, col);
  }
  ctx.fillStyle = g;
  ctx.fillRect(x - 2.5 * s, y - 22 * s, 5 * s, 20 * s);
  ctx.beginPath();
  ctx.ellipse(x, y - 22 * s, pos(16 * s), pos(4 * s), 0, 0, TAU);
  ctx.fill();
  for (let i = 0; i < 5; i++) {
    const fx = x + (i - 2) * 7 * s;
    const fy = y - 26 * s - (i === 2 ? 4 * s : 0);
    const flick = 1 + 0.18 * Math.sin(e.t * 10 + i * 1.7);
    const glow = ctx.createRadialGradient(fx, fy - 6 * s, 1, fx, fy - 6 * s, 16 * s);
    glow.addColorStop(0, 'rgba(253, 224, 71, 0.5)');
    glow.addColorStop(1, 'rgba(253, 224, 71, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(fx, fy - 6 * s, 16 * s, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.ellipse(fx, fy - 5 * s, pos(2.6 * s), pos(6 * s * flick), 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.ellipse(fx, fy - 3.5 * s, pos(1.3 * s), pos(3 * s * flick), 0, 0, TAU);
    ctx.fill();
  }
}

function peacockFeather(e: SceneEnv, x0: number, y0: number, x1: number, y1: number, s: number): void {
  const { ctx } = e;
  const len = Math.hypot(x1 - x0, y1 - y0);
  const ang = Math.atan2(y1 - y0, x1 - x0);
  ctx.save();
  ctx.translate(x0, y0);
  ctx.rotate(ang + Math.sin(e.t * 1.1) * 0.02);
  // Soft vane first, so the feather looks full, then the fine barbs over it.
  const vane = ctx.createLinearGradient(0, 0, len, 0);
  vane.addColorStop(0, 'rgba(101, 163, 13, 0.15)');
  vane.addColorStop(0.6, 'rgba(22, 163, 74, 0.55)');
  vane.addColorStop(1, 'rgba(13, 148, 136, 0.7)');
  ctx.fillStyle = vane;
  ctx.beginPath();
  ctx.moveTo(len * 0.16, 0);
  ctx.bezierCurveTo(len * 0.45, -16 * s, len * 0.72, -36 * s, len * 0.86, -32 * s);
  ctx.bezierCurveTo(len * 1.0, -26 * s, len * 1.02, 0, len * 0.99, 0);
  ctx.bezierCurveTo(len * 1.02, 0, len * 1.0, 26 * s, len * 0.86, 32 * s);
  ctx.bezierCurveTo(len * 0.72, 36 * s, len * 0.45, 16 * s, len * 0.16, 0);
  ctx.fill();
  ctx.lineWidth = Math.max(0.5, 1 * s);
  for (let i = 0; i < 70; i++) {
    const f = 0.18 + (i / 70) * 0.8;
    const bx = len * f;
    const spread = (6 + 28 * Math.sin(Math.PI * Math.min(1, f * 1.05))) * s;
    for (const side of [-1, 1]) {
      ctx.strokeStyle = i % 3 === 0 ? 'rgba(34, 197, 94, 0.9)' : i % 3 === 1 ? 'rgba(45, 212, 191, 0.85)' : 'rgba(190, 242, 100, 0.8)';
      ctx.beginPath();
      ctx.moveTo(bx, 0);
      ctx.quadraticCurveTo(bx + spread * 0.3, side * spread * 0.6, bx + spread * 0.6, side * spread);
      ctx.stroke();
    }
  }
  ctx.strokeStyle = '#d9f99d';
  ctx.lineWidth = Math.max(0.8, 2 * s);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(len * 0.97, 0);
  ctx.stroke();
  const ex = len * 0.84;
  for (const [rx, ry, col] of [
    [30, 22, '#65a30d'],
    [24, 17, '#ca8a04'],
    [19, 14, '#0d9488'],
    [13, 10, '#0f766e'],
    [8, 7, '#1e3a8a'],
  ] as const) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.ellipse(ex, 0, pos(rx * s), pos(ry * s), 0, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

function flute(e: SceneEnv, x0: number, y0: number, x1: number, y1: number, s: number): void {
  const { ctx } = e;
  const len = Math.hypot(x1 - x0, y1 - y0);
  const ang = Math.atan2(y1 - y0, x1 - x0);
  ctx.save();
  ctx.translate(x0, y0);
  ctx.rotate(ang);
  const g = ctx.createLinearGradient(0, -6 * s, 0, 6 * s);
  g.addColorStop(0, '#fde68a');
  g.addColorStop(0.5, '#ca8a04');
  g.addColorStop(1, '#78350f');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.roundRect(0, -5.5 * s, len, 11 * s, 5.5 * s);
  ctx.fill();
  ctx.fillStyle = '#b91c1c';
  for (const f of [0.06, 0.1, 0.9, 0.94]) ctx.fillRect(len * f, -5.5 * s, 3 * s, 11 * s);
  ctx.fillStyle = '#422006';
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.ellipse(len * (0.42 + i * 0.07), 0, pos(2.6 * s), pos(2 * s), 0, 0, TAU);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.ellipse(len * 0.2, 0, pos(3 * s), pos(2.2 * s), 0, 0, TAU);
  ctx.fill();
  ctx.restore();
  const tx = x0 + Math.cos(ang) * len * 0.08;
  const ty = y0 + Math.sin(ang) * len * 0.08;
  const sw = Math.sin(e.t * 2) * 4 * s;
  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = Math.max(0.8, 2 * s);
  ctx.beginPath();
  ctx.moveTo(tx, ty);
  ctx.quadraticCurveTo(tx + sw, ty + 20 * s, tx + sw * 1.5, ty + 34 * s);
  ctx.stroke();
  marigoldBall(ctx, tx + sw * 1.5, ty + 38 * s, 5 * s, '#facc15');
}

function musicNote(ctx: Ctx, x: number, y: number, s: number, color: string, double: boolean): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, pos(5 * s), pos(3.6 * s), -0.4, 0, TAU);
  ctx.fill();
  ctx.fillRect(x + 3.6 * s, y - 20 * s, 1.6 * s, 20 * s);
  if (double) {
    ctx.beginPath();
    ctx.ellipse(x + 14 * s, y - 3 * s, pos(5 * s), pos(3.6 * s), -0.4, 0, TAU);
    ctx.fill();
    ctx.fillRect(x + 17.6 * s, y - 23 * s, 1.6 * s, 20 * s);
    ctx.fillRect(x + 3.6 * s, y - 21 * s, 15.6 * s, 3 * s);
  } else {
    ctx.beginPath();
    ctx.moveTo(x + 5.2 * s, y - 20 * s);
    ctx.quadraticCurveTo(x + 13 * s, y - 14 * s, x + 10 * s, y - 6 * s);
    ctx.quadraticCurveTo(x + 10 * s, y - 13 * s, x + 5.2 * s, y - 15 * s);
    ctx.closePath();
    ctx.fill();
  }
}

/** Points rising from a source and fading out (embers, sparks, notes, fireflies). */
function risingParticles(e: SceneEnv, n: number, x0: number, x1: number, y0: number, y1: number, speed: number, seed: number, draw: (x: number, y: number, a: number, i: number) => void): void {
  for (let i = 0; i < n; i++) {
    const p = (hash(i, seed) + e.t * speed * (0.7 + hash(i, seed + 1) * 0.6)) % 1;
    const x = x0 + hash(i, seed + 2) * (x1 - x0) + Math.sin(e.t * 1.5 + i) * 6 * e.u;
    const y = y0 + (y1 - y0) * p;
    const a = Math.sin(Math.PI * p);
    draw(x, y, a, i);
  }
}

function glowDot(ctx: Ctx, x: number, y: number, r: number, rgb: string, a: number): void {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r * 3);
  g.addColorStop(0, `rgba(${rgb}, ${(0.9 * a).toFixed(2)})`);
  g.addColorStop(1, `rgba(${rgb}, 0)`);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, pos(r * 3), 0, TAU);
  ctx.fill();
}

// ─── The 23 scenes ───────────────────────────────────────────────────────────

function puriSunrise(e: SceneEnv): void {
  const { ctx, u } = e;
  sun(e, X(e, 0.5), e.hz - 2 * u, 40 * u, '#fde047', 'rgba(254, 215, 170, 0.7)', true);
  birds(e, 0.25, 0.2, 6, 9, 'rgba(67, 20, 7, 0.7)', 0.025);
  paintGround(e);
  ctx.fillStyle = 'rgba(253, 186, 116, 0.6)';
  ctx.fillRect(e.x, e.hz, e.w, 5 * u);
  lightPath(e, X(e, 0.5), e.hz + 5 * u, 30 * u, 'rgba(254, 240, 138, 0.5)');
  const ink = '#3b0d0c';
  const rib = 'rgba(251, 146, 60, 0.4)';
  palm(e, X(e, 0.03), e.hz + 2 * u, 92 * u, 0.22, ink, ink);
  pidhaDeula(e, X(e, 0.13), e.hz, 58 * u, ink);
  rekhaDeula(e, X(e, 0.23), e.hz, 104 * u, ink, rib);
  ctx.fillStyle = ink;
  ctx.fillRect(X(e, 0.64), e.hz - 14 * u, e.w * 0.36, 14 * u);
  for (let x = X(e, 0.64); x < e.x + e.w; x += 9 * u) ctx.fillRect(x, e.hz - 19 * u, 4.5 * u, 5 * u);
  pidhaDeula(e, X(e, 0.72), e.hz - 10 * u, 74 * u, ink);
  rekhaDeula(e, X(e, 0.84), e.hz - 10 * u, 140 * u, ink, rib);
  pidhaDeula(e, X(e, 0.95), e.hz - 10 * u, 50 * u, ink);
}

function lotusPond(e: SceneEnv): void {
  const { ctx, u } = e;
  sun(e, X(e, 0.82), Y(e, 0.2), 16 * u, '#fef9c3', 'rgba(254, 249, 195, 0.6)', false);
  cloud(e, drift(e, 0.15, 0.008), Y(e, 0.2), 0.8 * u, 'rgba(255, 255, 255, 0.85)');
  cloud(e, drift(e, 0.65, 0.006), Y(e, 0.12), 0.6 * u, 'rgba(255, 255, 255, 0.7)');
  ridge(e, [[0, 0.48], [0.2, 0.38], [0.42, 0.47], [0.66, 0.36], [0.86, 0.44], [1, 0.4]], e.hz, 'rgba(12, 74, 110, 0.3)');
  treeLine(e, e.hz, '#065f46', 1, 3);
  paintGround(e);
  lightPath(e, X(e, 0.82), e.hz + 2 * u, 18 * u, 'rgba(255, 255, 255, 0.35)', 2);
  ripples(e, 'rgba(255, 255, 255, 0.4)', 26, 5);
  const bob = Math.sin(e.t * 1.6) * 2 * u;
  for (const [fx, fy, r, rot] of [
    [0.05, 0.8, 18, 0.4], [0.17, 0.95, 22, 1.2], [0.3, 0.86, 15, 2.2], [0.68, 0.92, 17, 0.8], [0.83, 0.82, 20, 2.6], [0.95, 0.94, 22, 1.8],
  ] as const) {
    lilyPad(ctx, X(e, fx), Y(e, fy) + bob * 0.5, r * u, '#15803d', rot);
  }
  lotus(ctx, X(e, 0.11), Y(e, 0.86) + bob, 1.15 * u, '#ec4899', '#fbcfe8');
  lotus(ctx, X(e, 0.25), Y(e, 0.92) - bob, 0.75 * u, '#f472b6', '#fdf2f8');
  lotus(ctx, X(e, 0.89), Y(e, 0.88) - bob, 1.2 * u, '#db2777', '#fce7f3');
  lotus(ctx, X(e, 0.75), Y(e, 0.94) + bob, 0.7 * u, '#f472b6', '#fdf2f8');
  drawButterfly(ctx, X(e, 0.2) + Math.sin(e.t * 0.9) * 20 * u, Y(e, 0.5) + Math.sin(e.t * 2.1) * 8 * u, 9 * u, '#f472b6', e.t, 0);
  drawButterfly(ctx, X(e, 0.78) + Math.cos(e.t * 0.8) * 20 * u, Y(e, 0.46) + Math.cos(e.t * 1.9) * 8 * u, 8 * u, '#facc15', e.t, 2);
}

function marigoldArch(e: SceneEnv): void {
  const { ctx, u } = e;
  sun(e, X(e, 0.5), Y(e, 0.45), 30 * u, '#fde047', 'rgba(254, 240, 138, 0.6)', true);
  paintGround(e);
  ctx.fillStyle = '#b45309';
  ctx.fillRect(e.x, e.hz, e.w, 3 * u);
  bananaPlant(e, X(e, 0.05), e.hz, 1.1 * u, 1);
  bananaPlant(e, X(e, 0.95), e.hz, 1.1 * u, -1);
  const top = e.y + 6 * u;
  for (let k = 0; k < 3; k++) {
    const x0 = X(e, k / 3);
    const x1 = X(e, (k + 1) / 3);
    const sag = e.h * 0.3 * (k === 1 ? 0.75 : 1);
    const n = Math.max(12, Math.round((x1 - x0) / (9 * u)));
    for (let i = 0; i <= n; i++) {
      const f = i / n;
      const bx = x0 + (x1 - x0) * f;
      const by = top + sag * 4 * f * (1 - f) + Math.sin(e.t * 1.6 + k) * 2 * u * Math.sin(Math.PI * f);
      marigoldBall(ctx, bx, by, 6.5 * u, i % 3 === 0 ? '#facc15' : '#f97316');
    }
  }
  for (const f of [1 / 3, 2 / 3]) {
    const x = X(e, f);
    const sw = Math.sin(e.t * 1.8 + f * 9) * 0.06;
    for (let i = 0; i < 9; i++) {
      marigoldBall(ctx, x + Math.sin(sw) * i * 9 * u, top + i * 9 * u, 6 * u, i % 2 ? '#facc15' : '#f97316');
    }
    bell(ctx, x + Math.sin(sw) * 80 * u, top + 78 * u, 2 * u, 1.3 * u, sw);
  }
  toran(e, e.y + 2 * u, 3 * u, 22 * u);
}

function roseJharokha(e: SceneEnv): void {
  const { ctx, u } = e;
  sun(e, X(e, 0.5), Y(e, 0.55), 22 * u, '#fbcfe8', 'rgba(251, 207, 232, 0.6)', false);
  birds(e, 0.6, 0.18, 4, 7, 'rgba(74, 18, 40, 0.55)', 0.02);
  palaceWing(e, X(e, -0.02), X(e, 0.3), e.hz, Y(e, 0.3), '#9d174d', '#fbcfe8', '#4a1228', X(e, 0.24));
  palaceWing(e, X(e, 0.7), X(e, 1.02), e.hz, Y(e, 0.3), '#9d174d', '#fbcfe8', '#4a1228', X(e, 0.76));
  paintGround(e);
  bush(ctx, X(e, 0.1), e.by + 4 * u, 0.24 * e.w, 30 * u, '#14532d', 2);
  bush(ctx, X(e, 0.9), e.by + 4 * u, 0.24 * e.w, 30 * u, '#14532d', 5);
  for (let i = 0; i < 9; i++) {
    const left = i < 5;
    const fx = left ? 0.01 + i * 0.045 : 0.8 + (i - 5) * 0.05;
    const fy = e.by - (14 + hash(i, 8) * 22) * u;
    rose(ctx, X(e, fx), fy, (6 + hash(i, 9) * 3) * u, '#e11d48', '#881337');
  }
  for (let i = 0; i < 8; i++) {
    starFlower(ctx, X(e, i < 4 ? 0.04 + i * 0.05 : 0.78 + (i - 4) * 0.055), e.by - (8 + hash(i, 4) * 28) * u, 3.4 * u, '#ffffff', '#fde68a', i);
  }
  risingParticles(e, 10, e.x, e.x + e.w, e.by, e.y, -0.08, 21, (x, y, a, i) => {
    ctx.save();
    ctx.globalAlpha = 0.8 * a;
    ctx.fillStyle = i % 2 ? '#fb7185' : '#fda4af';
    ctx.translate(x, y);
    ctx.rotate(e.t + i);
    ctx.beginPath();
    ctx.ellipse(0, 0, pos(4 * u), pos(2.4 * u), 0, 0, TAU);
    ctx.fill();
    ctx.restore();
  });
}

function peacockGarden(e: SceneEnv): void {
  const { ctx, u } = e;
  sun(e, X(e, 0.66), Y(e, 0.16), 14 * u, '#fef9c3', 'rgba(254, 249, 195, 0.55)', false);
  ridge(e, [[0, 0.6], [0.25, 0.5], [0.5, 0.58], [0.75, 0.48], [1, 0.56]], e.hz, 'rgba(6, 78, 59, 0.35)');
  birds(e, 0.4, 0.2, 4, 7, 'rgba(6, 78, 59, 0.6)', 0.02);
  paintGround(e);
  treeLine(e, e.hz, '#166534', 0.7, 11, 0.32, 0.62);
  kadambaTree(e, X(e, 0.16), e.hz + 6 * u, 1.05 * u);
  kadambaTree(e, X(e, 0.97), e.hz + 4 * u, 0.7 * u);
  peacock(e, X(e, 0.8), e.by - 8 * u, 1.05 * u);
  for (let i = 0; i < 14; i++) {
    const fx = hash(i, 51);
    if (fx > 0.3 && fx < 0.7) continue;
    drawFlowerBlossom(ctx, X(e, fx), e.hz + (6 + hash(i, 52) * (e.by - e.hz - 10)), 3.2 * u, 5, i % 2 ? '#facc15' : '#f472b6', '#fff7ed', i);
  }
}

function himalayanDawn(e: SceneEnv): void {
  const { ctx, u } = e;
  sun(e, X(e, 0.76), Y(e, 0.36), 18 * u, '#fde68a', 'rgba(254, 205, 211, 0.75)', true);
  ridge(e, [[0, 0.5], [0.08, 0.3], [0.18, 0.42], [0.3, 0.2], [0.42, 0.4], [0.55, 0.28], [0.66, 0.42], [0.8, 0.24], [0.92, 0.4], [1, 0.32]], e.hz, '#c7d2fe', '#ffffff');
  cloud(e, drift(e, 0.1, 0.012), Y(e, 0.46), 0.9 * u, 'rgba(255, 255, 255, 0.6)');
  ridge(e, [[0, 0.62], [0.12, 0.44], [0.24, 0.56], [0.36, 0.4], [0.5, 0.58], [0.64, 0.46], [0.76, 0.6], [0.9, 0.44], [1, 0.52]], e.hz, '#64748b', 'rgba(255, 255, 255, 0.85)');
  mist(e, 0.66, 0.35, 0.01, 4);
  ridge(e, [[0, 0.72], [0.15, 0.62], [0.3, 0.7], [0.45, 0.66], [0.6, 0.74], [0.8, 0.64], [1, 0.72]], e.hz, '#334155');
  paintGround(e);
  stoneTemple(e, X(e, 0.2), e.hz + 2 * u, 84 * u, '#78716c', '#44403c');
  ctx.fillStyle = 'rgba(120, 113, 108, 0.9)';
  for (const [fx, r] of [[0.08, 7], [0.32, 5], [0.7, 6], [0.9, 8]] as const) {
    ctx.beginPath();
    ctx.ellipse(X(e, fx), e.hz + 10 * u, pos(r * u * 1.4), pos(r * u * 0.7), 0, 0, TAU);
    ctx.fill();
  }
  ctx.save();
  ctx.strokeStyle = 'rgba(30, 41, 59, 0.8)';
  ctx.lineWidth = Math.max(1, 2.2 * u);
  ctx.lineCap = 'round';
  for (let i = 0; i < 2; i++) {
    const a = e.t * 0.35 + i * Math.PI;
    birdShape(ctx, X(e, 0.6) + Math.cos(a) * 40 * u, Y(e, 0.16) + Math.sin(a) * 10 * u, 14 * u, Math.sin(e.t * 1.5 + i) * 3 * u);
  }
  ctx.restore();
}

function sunflowerMeadow(e: SceneEnv): void {
  const { ctx, u } = e;
  sun(e, X(e, 0.86), Y(e, 0.2), 20 * u, '#fde047', 'rgba(254, 240, 138, 0.7)', true);
  cloud(e, drift(e, 0.2, 0.01), Y(e, 0.18), 0.9 * u, 'rgba(255, 255, 255, 0.95)');
  cloud(e, drift(e, 0.55, 0.008), Y(e, 0.3), 0.7 * u, 'rgba(255, 255, 255, 0.9)');
  const hill = ctx.createLinearGradient(0, Y(e, 0.45), 0, e.hz);
  hill.addColorStop(0, '#84cc16');
  hill.addColorStop(1, '#4d7c0f');
  ridge(e, [[0, 0.56], [0.2, 0.46], [0.45, 0.55], [0.7, 0.44], [1, 0.54]], e.hz, hill);
  paintGround(e);
  ctx.fillStyle = '#facc15';
  for (let i = 0; i < 60; i++) {
    const fx = hash(i, 61);
    const fy = e.hz + 2 * u + hash(i, 62) * (e.by - e.hz) * 0.35;
    ctx.beginPath();
    ctx.arc(X(e, fx), fy, pos((1.2 + (fy - e.hz) * 0.05) * u), 0, TAU);
    ctx.fill();
  }
  const flowers: readonly (readonly [number, number, number])[] = [
    [0.03, 0.5, 20], [0.11, 0.62, 16], [0.19, 0.54, 22], [0.27, 0.7, 14], [0.73, 0.68, 15], [0.81, 0.52, 22], [0.89, 0.62, 17], [0.97, 0.5, 20],
  ];
  flowers.forEach(([fx, fy, r], i) => {
    const sway = Math.sin(e.t * 1.4 + i) * 4 * u;
    const hx = X(e, fx) + sway;
    const hy = Y(e, fy);
    ctx.strokeStyle = '#3f6212';
    ctx.lineWidth = Math.max(1, 2.6 * u);
    ctx.beginPath();
    ctx.moveTo(X(e, fx), e.by);
    ctx.quadraticCurveTo(X(e, fx) - 4 * u, (hy + e.by) / 2, hx, hy);
    ctx.stroke();
    leaf(ctx, X(e, fx) - 1 * u, (hy + e.by) / 2 + 8 * u, 16 * u, 6 * u, Math.PI + 0.5, '#4d7c0f');
    leaf(ctx, X(e, fx) + 1 * u, (hy + e.by) / 2 + 16 * u, 16 * u, 6 * u, -0.5, '#65a30d');
    sunflower(ctx, hx, hy, r * u, sway * 0.01);
  });
  drawButterfly(ctx, X(e, 0.33) + Math.sin(e.t) * 18 * u, Y(e, 0.42) + Math.sin(e.t * 2.3) * 8 * u, 8 * u, '#f97316', e.t, 1);
  drawButterfly(ctx, X(e, 0.68) + Math.cos(e.t * 0.9) * 18 * u, Y(e, 0.36), 7 * u, '#a855f7', e.t, 3);
}

function hibiscusTemple(e: SceneEnv): void {
  const { ctx, u } = e;
  sun(e, X(e, 0.5), e.hz, 30 * u, '#fb923c', 'rgba(251, 146, 60, 0.55)', false);
  stars(e, 10, Y(e, 0.3), 31, '254, 243, 199');
  paintGround(e);
  const ink = '#2a0a19';
  pidhaDeula(e, X(e, 0.7), e.hz, 60 * u, ink);
  rekhaDeula(e, X(e, 0.83), e.hz, 118 * u, ink, 'rgba(251, 191, 36, 0.25)', '#f97316');
  const door = ctx.createRadialGradient(X(e, 0.83), e.hz - 10 * u, 1, X(e, 0.83), e.hz - 10 * u, 30 * u);
  door.addColorStop(0, 'rgba(253, 224, 71, 0.9)');
  door.addColorStop(1, 'rgba(253, 224, 71, 0)');
  ctx.fillStyle = door;
  ctx.beginPath();
  ctx.arc(X(e, 0.83), e.hz - 10 * u, 30 * u, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#fde68a';
  ctx.fillRect(X(e, 0.83) - 4 * u, e.hz - 16 * u, 8 * u, 16 * u);
  for (const [fx, len, ph] of [[0.06, 40, 0], [0.14, 64, 1.3], [0.22, 30, 2.4]] as const) {
    bell(ctx, X(e, fx), e.y, len * u, 1.1 * u, Math.sin(e.t * 1.7 + ph) * 0.12);
  }
  risingParticles(e, 14, X(e, 0.3), X(e, 0.95), e.hz, e.y, 0.1, 13, (x, y, a) => glowDot(ctx, x, y, 1.6 * u, '251, 146, 60', a));
  bush(ctx, X(e, 0.12), e.by + 6 * u, 0.3 * e.w, 34 * u, '#14532d', 12);
  bush(ctx, X(e, 0.92), e.by + 6 * u, 0.22 * e.w, 30 * u, '#14532d', 15);
  for (let i = 0; i < 12; i++) {
    const left = i < 7;
    const lx = left ? X(e, 0.0 + i * 0.04) : X(e, 0.82 + (i - 7) * 0.04);
    leaf(ctx, lx, e.by - (18 + hash(i, 33) * 20) * u, 26 * u, 9 * u, -Math.PI / 2 + (hash(i, 34) - 0.5) * 2.2, i % 2 ? '#166534' : '#15803d', '#4ade80');
  }
  const sway = Math.sin(e.t * 0.9) * 0.05;
  hibiscus(ctx, X(e, 0.07), e.by - 40 * u, 28 * u, 0.3 + sway);
  hibiscus(ctx, X(e, 0.2), e.by - 22 * u, 22 * u, 1.4 - sway);
  hibiscus(ctx, X(e, 0.9), e.by - 36 * u, 26 * u, 2.4 + sway);
}

function chilikaSwans(e: SceneEnv): void {
  const { ctx, u } = e;
  sun(e, X(e, 0.5), e.hz - 12 * u, 28 * u, '#fde047', 'rgba(254, 215, 170, 0.75)', true);
  birds(e, 0.72, 0.24, 7, 8, 'rgba(67, 20, 7, 0.65)', 0.02);
  const hzf = e.spec.horizon;
  ridge(e, [[0, 0.5], [0.08, 0.46], [0.18, 0.52], [0.3, hzf]], e.hz, '#431407');
  pidhaDeula(e, X(e, 0.09), Y(e, 0.47), 22 * u, '#431407');
  ridge(e, [[0.72, hzf], [0.82, 0.54], [0.92, 0.5], [1, 0.53]], e.hz, '#4c1d0a');
  paintGround(e);
  lightPath(e, X(e, 0.5), e.hz + 1, 42 * u, 'rgba(254, 240, 138, 0.55)', 3);
  ripples(e, 'rgba(254, 243, 199, 0.45)', 22, 9);
  ctx.fillStyle = '#2a0f06';
  for (const [fx, s] of [[0.32, 1], [0.67, 0.75]] as const) {
    const bx = X(e, fx) + Math.sin(e.t * 0.4 + fx * 7) * 6 * u;
    const by = e.hz + 3 * u;
    ctx.beginPath();
    ctx.moveTo(bx - 16 * u * s, by - 3 * u * s);
    ctx.quadraticCurveTo(bx, by + 5 * u * s, bx + 16 * u * s, by - 3 * u * s);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(bx - 0.8 * u, by - 26 * u * s, 1.6 * u, 24 * u * s);
    ctx.beginPath();
    ctx.moveTo(bx + 1 * u, by - 25 * u * s);
    ctx.lineTo(bx + 14 * u * s, by - 6 * u * s);
    ctx.lineTo(bx + 1 * u, by - 6 * u * s);
    ctx.closePath();
    ctx.fill();
  }
  const g = Math.sin(e.t * 0.5) * 8 * u;
  swan(e, X(e, 0.13) + g, Y(e, 0.84), 0.95 * u, 1);
  swan(e, X(e, 0.26) + g * 0.8, Y(e, 0.93), 0.7 * u, 1);
  swan(e, X(e, 0.86) - g, Y(e, 0.88), 0.95 * u, -1);
}

function bambooBirds(e: SceneEnv): void {
  const { ctx, u } = e;
  sun(e, X(e, 0.5), Y(e, 0.28), 16 * u, '#fefce8', 'rgba(254, 252, 232, 0.65)', false);
  ridge(e, [[0, 0.46], [0.2, 0.36], [0.4, 0.46], [0.6, 0.34], [0.8, 0.44], [1, 0.38]], e.hz, 'rgba(21, 128, 61, 0.28)');
  mist(e, 0.5, 0.4, 0.008, 6);
  ridge(e, [[0, 0.62], [0.25, 0.52], [0.5, 0.6], [0.75, 0.5], [1, 0.6]], e.hz, 'rgba(21, 128, 61, 0.42)');
  mist(e, 0.68, 0.35, 0.012, 9);
  birds(e, 0.3, 0.22, 3, 6, 'rgba(20, 83, 45, 0.7)', 0.03);
  paintGround(e);
  const stalks: readonly (readonly [number, number])[] = [[0.02, 9], [0.08, 11], [0.14, 8], [0.2, 7], [0.8, 7], [0.86, 9], [0.92, 11], [0.98, 8]];
  stalks.forEach(([fx, w], i) => {
    bambooStalk(e, X(e, fx), e.by + 2 * u, e.y - 30 * u, w * u, i % 2 ? '#15803d' : '#16a34a', '#14532d', i % 2 ? '#166534' : '#22c55e', i * 1.3);
  });
  const bx0 = X(e, 0.86);
  const by0 = Y(e, 0.5);
  ctx.strokeStyle = '#3f2a14';
  ctx.lineWidth = Math.max(1, 2.4 * u);
  ctx.beginPath();
  ctx.moveTo(bx0, by0);
  ctx.quadraticCurveTo(X(e, 0.79), by0 - 6 * u, X(e, 0.71), by0 + 2 * u);
  ctx.stroke();
  const hop = Math.abs(Math.sin(e.t * 2.2)) * 2 * u;
  songbird(ctx, X(e, 0.76), by0 - 9 * u - hop, 0.9 * u, -1, '#ca8a04', '#fde047');
  songbird(ctx, X(e, 0.81), by0 - 10 * u, 0.85 * u, -1, '#57534e', '#fca5a5');
}

function parijatBlossom(e: SceneEnv): void {
  const { ctx, u } = e;
  sun(e, X(e, 0.5), Y(e, 0.38), 18 * u, '#fff1f2', 'rgba(255, 241, 242, 0.7)', false);
  ridge(e, [[0, 0.7], [0.2, 0.58], [0.45, 0.68], [0.7, 0.56], [1, 0.66]], e.hz, 'rgba(157, 23, 77, 0.22)');
  ridge(e, [[0, 0.8], [0.3, 0.72], [0.6, 0.8], [0.85, 0.7], [1, 0.76]], e.hz, 'rgba(131, 24, 67, 0.3)');
  paintGround(e);
  for (let i = 0; i < 26; i++) {
    starFlower(ctx, X(e, hash(i, 71)), e.hz + 2 * u + hash(i, 72) * (e.by - e.hz - 3 * u), 3 * u, '#fff7ed', '#f97316', i);
  }
  const sw = Math.sin(e.t * 0.9) * 3 * u;
  blossomBranch(e, [[e.x - 6 * u, Y(e, 0.04)], [X(e, 0.08), Y(e, 0.16) + sw], [X(e, 0.18), Y(e, 0.22) + sw], [X(e, 0.28), Y(e, 0.18) + sw], [X(e, 0.34), Y(e, 0.26) + sw]], 5 * u, 3);
  blossomBranch(e, [[e.x + e.w + 6 * u, Y(e, 0.1)], [X(e, 0.9), Y(e, 0.2) - sw], [X(e, 0.8), Y(e, 0.24) - sw], [X(e, 0.7), Y(e, 0.2) - sw]], 4.5 * u, 8);
  risingParticles(e, 14, e.x, e.x + e.w, e.y, e.by, 0.07, 33, (x, y, a, i) => {
    ctx.save();
    ctx.globalAlpha = 0.9 * a;
    if (i % 2) starFlower(ctx, x, y, 3.6 * u, '#fff7ed', '#f97316', e.t + i);
    else drawFlowerBlossom(ctx, x, y, 4.5 * u, 5, '#fbcfe8', '#be185d', e.t + i);
    ctx.restore();
  });
}

function varanasiGhat(e: SceneEnv): void {
  const { ctx, u } = e;
  sun(e, X(e, 0.5), e.hz - 4 * u, 24 * u, '#fdba74', 'rgba(251, 146, 60, 0.6)', false);
  birds(e, 0.55, 0.2, 5, 7, 'rgba(30, 11, 46, 0.7)', 0.02);
  paintGround(e);
  lightPath(e, X(e, 0.5), e.hz + 1, 26 * u, 'rgba(253, 186, 116, 0.45)', 4);
  const ink = '#2a0f1f';
  const steps = (x0: number, x1: number, dir: number) => {
    for (let k = 0; k < 6; k++) {
      ctx.fillStyle = k % 2 ? '#3b1426' : '#4a1a30';
      const inset = k * 5 * u * dir;
      ctx.fillRect(Math.min(x0, x1) + (dir > 0 ? 0 : inset), e.hz - (k + 1) * 4 * u, Math.abs(x1 - x0) - Math.abs(inset), 4 * u);
    }
  };
  steps(e.x, X(e, 0.38), 1);
  steps(X(e, 0.62), e.x + e.w, -1);
  const lit = (x: number, y: number) => {
    ctx.fillStyle = '#fde68a';
    ctx.fillRect(x, y, 3 * u, 4 * u);
  };
  const blocks: readonly (readonly [number, number, number])[] = [
    [0.0, 0.08, 46], [0.08, 0.16, 32], [0.24, 0.32, 38], [0.32, 0.37, 24], [0.63, 0.7, 30], [0.7, 0.76, 44], [0.86, 0.94, 36], [0.94, 1.0, 50],
  ];
  blocks.forEach(([a, b, hh], i) => {
    const top = e.hz - 24 * u - hh * u;
    ctx.fillStyle = ink;
    ctx.fillRect(X(e, a), top, (b - a) * e.w, hh * u);
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        if (hash(i * 9 + r * 3 + c, 81) > 0.45) lit(X(e, a) + (c + 0.6) * ((b - a) * e.w) / 3.4, top + 6 * u + r * 11 * u);
      }
    }
  });
  rekhaDeula(e, X(e, 0.2), e.hz - 24 * u, 70 * u, ink, undefined, '#fbbf24');
  rekhaDeula(e, X(e, 0.81), e.hz - 24 * u, 82 * u, ink, undefined, '#fbbf24');
  chhatri(ctx, X(e, 0.12), e.hz - 24 * u - 32 * u, 0.9 * u, ink);
  chhatri(ctx, X(e, 0.9), e.hz - 24 * u - 36 * u, 0.9 * u, ink);
  for (const [fx, col] of [[0.05, '#b45309'], [0.3, '#92400e'], [0.7, '#b45309'], [0.97, '#92400e']] as const) {
    const ux = X(e, fx);
    const uy = e.hz - 6 * u;
    ctx.fillStyle = '#1c0a12';
    ctx.fillRect(ux - 0.8 * u, uy - 20 * u, 1.6 * u, 20 * u);
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(ux, uy - 18 * u, pos(13 * u), Math.PI, 0);
    ctx.closePath();
    ctx.fill();
  }
  for (const fx of [0.24, 0.35, 0.66, 0.77]) {
    const ax = X(e, fx);
    const ay = e.hz - 26 * u;
    glowDot(ctx, ax, ay, 5 * u, '253, 186, 116', 0.9);
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.ellipse(ax, ay, pos(3 * u), pos(6 * u * (1 + 0.15 * Math.sin(e.t * 9 + fx * 20))), 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = 'rgba(253, 224, 71, 0.35)';
    for (let k = 0; k < 6; k++) ctx.fillRect(ax - 2 * u, e.hz + 4 * u + k * 6 * u, 4 * u, 2 * u);
  }
  ripples(e, 'rgba(253, 186, 116, 0.35)', 16, 7);
  for (let i = 0; i < 7; i++) {
    const p = (hash(i, 91) + e.t * 0.02) % 1;
    const dx = X(e, p);
    const dy = e.hz + (0.2 + hash(i, 92) * 0.7) * (e.by - e.hz);
    ctx.fillStyle = '#166534';
    ctx.beginPath();
    ctx.ellipse(dx, dy + 2 * u, pos(6 * u), pos(2.2 * u), 0, 0, TAU);
    ctx.fill();
    glowDot(ctx, dx, dy - 2 * u, 2.4 * u, '253, 224, 71', 0.95);
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.ellipse(dx, dy - 2 * u, pos(1.6 * u), pos(3.4 * u), 0, 0, TAU);
    ctx.fill();
  }
  const bx = X(e, 0.3) + Math.sin(e.t * 0.3) * 10 * u;
  const by = Y(e, 0.86);
  ctx.fillStyle = '#12060c';
  ctx.beginPath();
  ctx.moveTo(bx - 30 * u, by - 4 * u);
  ctx.quadraticCurveTo(bx, by + 8 * u, bx + 30 * u, by - 4 * u);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.arc(bx - 4 * u, by - 12 * u, pos(4 * u), 0, TAU);
  ctx.fill();
  ctx.fillRect(bx - 6.5 * u, by - 9 * u, 5 * u, 8 * u);
  ctx.strokeStyle = '#12060c';
  ctx.lineWidth = Math.max(1, 1.6 * u);
  ctx.beginPath();
  ctx.moveTo(bx - 2 * u, by - 8 * u);
  ctx.lineTo(bx + 22 * u, by + 6 * u);
  ctx.stroke();
}

function tulsiChaura(e: SceneEnv): void {
  const { ctx, u } = e;
  crescent(e, X(e, 0.64), Y(e, 0.16), 9 * u);
  stars(e, 12, Y(e, 0.35), 41, '254, 243, 199');
  paintGround(e);
  // Village house: mud wall, thatched roof, white jhoti border, a window and a lit door.
  const wallX = X(e, 0.76);
  const wallTop = Y(e, 0.4);
  ctx.fillStyle = '#7c2d12';
  ctx.fillRect(wallX, wallTop, e.x + e.w - wallX, e.hz - wallTop);
  ctx.fillStyle = '#3f1d0b';
  ctx.beginPath();
  ctx.moveTo(wallX - 18 * u, wallTop + 4 * u);
  ctx.quadraticCurveTo(X(e, 0.8), Y(e, 0.22), X(e, 0.86), Y(e, 0.16));
  ctx.lineTo(X(e, 1.02), Y(e, 0.16));
  ctx.lineTo(X(e, 1.02), wallTop + 4 * u);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(161, 98, 7, 0.6)';
  ctx.lineWidth = Math.max(0.7, 1.2 * u);
  for (let k = 0; k < 14; k++) {
    const x = wallX - 12 * u + k * 0.02 * e.w;
    ctx.beginPath();
    ctx.moveTo(x, wallTop + 3 * u);
    ctx.lineTo(x + 12 * u, Y(e, 0.18));
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
  for (let k = 0; wallX + k * 7 * u < e.x + e.w; k++) {
    ctx.beginPath();
    ctx.arc(wallX + 3 * u + k * 7 * u, e.hz - 5 * u, pos(1.6 * u), 0, TAU);
    ctx.fill();
  }
  const winX = X(e, 0.95);
  ctx.fillStyle = '#fdba74';
  ctx.fillRect(winX - 9 * u, wallTop + 14 * u, 18 * u, 14 * u);
  ctx.fillStyle = '#7c2d12';
  for (let k = -1; k <= 1; k++) ctx.fillRect(winX + k * 5 * u - 0.8 * u, wallTop + 14 * u, 1.6 * u, 14 * u);
  const dx = X(e, 0.85);
  const door = ctx.createRadialGradient(dx, e.hz - 18 * u, 2, dx, e.hz - 18 * u, 40 * u);
  door.addColorStop(0, 'rgba(253, 186, 116, 0.95)');
  door.addColorStop(1, 'rgba(253, 186, 116, 0)');
  ctx.fillStyle = door;
  ctx.beginPath();
  ctx.arc(dx, e.hz - 18 * u, 40 * u, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#fed7aa';
  ctx.beginPath();
  ctx.moveTo(dx - 10 * u, e.hz);
  ctx.lineTo(dx - 10 * u, e.hz - 30 * u);
  ctx.quadraticCurveTo(dx, e.hz - 40 * u, dx + 10 * u, e.hz - 30 * u);
  ctx.lineTo(dx + 10 * u, e.hz);
  ctx.closePath();
  ctx.fill();
  drawDiyaLamp(ctx, dx, e.hz + 4 * u, 4 * u, e.t, e.anim, 1.1);
  const cx = X(e, 0.18);
  // The tulsi chaura is the hero of this scene: draw it larger around its base.
  ctx.save();
  ctx.translate(cx, e.hz + 8 * u);
  ctx.scale(1.4, 1.4);
  ctx.translate(-cx, -(e.hz + 8 * u));
  const aura = ctx.createRadialGradient(cx, e.hz - 40 * u, 4, cx, e.hz - 40 * u, 80 * u);
  aura.addColorStop(0, 'rgba(253, 224, 71, 0.4)');
  aura.addColorStop(1, 'rgba(253, 224, 71, 0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(cx, e.hz - 40 * u, 80 * u, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#fef3c7';
  ctx.fillRect(cx - 26 * u, e.hz - 10 * u, 52 * u, 10 * u);
  ctx.fillRect(cx - 20 * u, e.hz - 52 * u, 40 * u, 42 * u);
  ctx.fillRect(cx - 24 * u, e.hz - 58 * u, 48 * u, 6 * u);
  ctx.fillStyle = '#c2410c';
  ctx.fillRect(cx - 20 * u, e.hz - 48 * u, 40 * u, 2.4 * u);
  ctx.fillRect(cx - 20 * u, e.hz - 16 * u, 40 * u, 2.4 * u);
  ctx.fillStyle = '#7c2d12';
  ctx.beginPath();
  ctx.moveTo(cx - 8 * u, e.hz - 18 * u);
  ctx.lineTo(cx - 8 * u, e.hz - 32 * u);
  ctx.quadraticCurveTo(cx, e.hz - 42 * u, cx + 8 * u, e.hz - 32 * u);
  ctx.lineTo(cx + 8 * u, e.hz - 18 * u);
  ctx.closePath();
  ctx.fill();
  drawDiyaLamp(ctx, cx, e.hz - 19 * u, 3.2 * u, e.t, e.anim, 0.3);
  for (let i = 0; i < 22; i++) {
    const a = -Math.PI / 2 + (hash(i, 101) - 0.5) * 2.6;
    const r = (8 + hash(i, 102) * 26) * u;
    leaf(ctx, cx, e.hz - 58 * u, r, 3.6 * u, a + Math.sin(e.t * 1.3 + i) * 0.04, i % 3 ? '#15803d' : '#22c55e');
  }
  ctx.strokeStyle = '#7e22ce';
  ctx.lineWidth = Math.max(0.8, 2 * u);
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + (i - 2) * 0.32;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 22 * u, e.hz - 58 * u + Math.sin(a) * 22 * u);
    ctx.lineTo(cx + Math.cos(a) * 34 * u, e.hz - 58 * u + Math.sin(a) * 34 * u);
    ctx.stroke();
  }
  for (const [fx, ph] of [[-34, 0], [34, 1.7], [-48, 0.9], [48, 2.6]] as const) {
    drawDiyaLamp(ctx, cx + fx * u, e.hz + 6 * u, 3.4 * u, e.t, e.anim, ph);
  }
  ctx.restore();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
  for (let r = 0; r < 2; r++) {
    for (let i = 0; i < 18; i++) {
      const x = X(e, 0.3 + i * 0.022);
      const y = e.hz + (10 + r * 9) * u + Math.sin(i * 1.2) * 2 * u;
      ctx.beginPath();
      ctx.arc(x, y, pos(1.6 * u), 0, TAU);
      ctx.fill();
    }
  }
}

function konarkBeach(e: SceneEnv): void {
  const { ctx, u } = e;
  sun(e, X(e, 0.6), e.hz - 2 * u, 22 * u, '#fde047', 'rgba(253, 224, 71, 0.6)', true);
  cloud(e, drift(e, 0.3, 0.008), Y(e, 0.2), 0.7 * u, 'rgba(255, 237, 213, 0.85)');
  birds(e, 0.2, 0.24, 5, 8, 'rgba(15, 23, 42, 0.55)', 0.03);
  const sandTop = Y(e, 0.84);
  paintGround(e, '#38bdf8', '#0369a1', e.hz);
  lightPath(e, X(e, 0.6), e.hz + 1, 22 * u, 'rgba(254, 240, 138, 0.6)', 5);
  ctx.fillStyle = '#0f172a';
  const cx = X(e, 0.38) + Math.sin(e.t * 0.4) * 6 * u;
  ctx.fillRect(cx - 14 * u, e.hz + 6 * u, 28 * u, 3 * u);
  ctx.beginPath();
  ctx.moveTo(cx, e.hz + 6 * u);
  ctx.lineTo(cx, e.hz - 16 * u);
  ctx.lineTo(cx + 12 * u, e.hz + 4 * u);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
  ctx.lineWidth = Math.max(1, 2 * u);
  for (let k = 0; k < 4; k++) {
    const f = ((k / 4 + e.t * 0.08) % 1);
    const wy = e.hz + (sandTop - e.hz) * (0.15 + f * 0.8);
    ctx.globalAlpha = 0.25 + 0.6 * f;
    ctx.beginPath();
    ctx.moveTo(e.x, wy);
    for (let x = 0; x <= 8; x++) {
      ctx.quadraticCurveTo(X(e, (x + 0.5) / 8), wy - 3 * u, X(e, (x + 1) / 8), wy);
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  const sand = ctx.createLinearGradient(0, sandTop, 0, e.by);
  sand.addColorStop(0, '#fde68a');
  sand.addColorStop(1, '#f59e0b');
  ctx.fillStyle = sand;
  ctx.beginPath();
  ctx.moveTo(e.x, e.by);
  ctx.lineTo(e.x, sandTop);
  for (let x = 0; x <= 6; x++) {
    ctx.quadraticCurveTo(X(e, (x + 0.5) / 6), sandTop + Math.sin(e.t * 1.2 + x) * 3 * u - 3 * u, X(e, (x + 1) / 6), sandTop);
  }
  ctx.lineTo(e.x + e.w, e.by);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.lineWidth = Math.max(1, 2.4 * u);
  ctx.beginPath();
  ctx.moveTo(e.x, sandTop);
  for (let x = 0; x <= 6; x++) {
    ctx.quadraticCurveTo(X(e, (x + 0.5) / 6), sandTop + Math.sin(e.t * 1.2 + x) * 3 * u - 3 * u, X(e, (x + 1) / 6), sandTop);
  }
  ctx.stroke();
  palm(e, X(e, 0.04), e.by + 4 * u, 150 * u, 0.3, '#3f2a14', '#14532d');
  palm(e, X(e, 0.16), e.by + 4 * u, 104 * u, 0.16, '#3f2a14', '#166534');
  palm(e, X(e, 0.95), e.by + 4 * u, 140 * u, -0.3, '#3f2a14', '#14532d');
  for (const [fx, col] of [[0.3, '#fda4af'], [0.72, '#fef3c7'], [0.82, '#fdba74']] as const) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.ellipse(X(e, fx), e.by - 8 * u, pos(4 * u), pos(2.6 * u), 0.3, 0, TAU);
    ctx.fill();
  }
}

function bansuriPlume(e: SceneEnv): void {
  const { ctx, u } = e;
  const glow = ctx.createRadialGradient(X(e, 0.5), Y(e, 0.5), 4, X(e, 0.5), Y(e, 0.5), e.w * 0.5);
  glow.addColorStop(0, 'rgba(254, 249, 195, 0.45)');
  glow.addColorStop(1, 'rgba(254, 249, 195, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(e.x, e.y, e.w, e.h);
  stars(e, 18, e.by, 111, '254, 249, 195');
  peacockFeather(e, X(e, 0.0), e.by + 10 * u, X(e, 0.3), Y(e, 0.06), 1 * u);
  peacockFeather(e, X(e, 0.98), e.by + 10 * u, X(e, 0.84), Y(e, 0.3), 0.7 * u);
  flute(e, X(e, 0.64), Y(e, 0.86), X(e, 0.97), Y(e, 0.14), 1.2 * u);
  risingParticles(e, 7, X(e, 0.6), X(e, 0.95), Y(e, 0.6), e.y, 0.09, 17, (x, y, a, i) => {
    ctx.save();
    ctx.globalAlpha = a;
    musicNote(ctx, x, y, 0.9 * u, i % 2 ? '#fde047' : '#fef3c7', i % 3 === 0);
    ctx.restore();
  });
}

function sharadCranes(e: SceneEnv): void {
  const { ctx, u } = e;
  cloud(e, X(e, 0.16), Y(e, 0.36), 1.25 * u, 'rgba(255, 255, 255, 0.95)');
  cloud(e, X(e, 0.86), Y(e, 0.24), 1.05 * u, 'rgba(255, 255, 255, 0.92)');
  cloud(e, drift(e, 0.5, 0.006), Y(e, 0.12), 0.6 * u, 'rgba(255, 255, 255, 0.75)');
  const lead = drift(e, 0.3, 0.025, 1.5);
  for (let i = 0; i < 7; i++) {
    const row = Math.ceil(i / 2);
    const side = i === 0 ? 0 : i % 2 ? -1 : 1;
    const flap = 0.4 + 0.6 * Math.abs(Math.sin(e.t * 3 + i * 0.6));
    crane(ctx, lead - row * 18 * u, Y(e, 0.3) + side * row * 9 * u, 0.85 * u, flap, '#ffffff', '#334155');
  }
  treeLine(e, e.hz, 'rgba(22, 101, 52, 0.55)', 0.55, 13);
  paintGround(e);
  ctx.fillStyle = 'rgba(224, 242, 254, 0.85)';
  ctx.beginPath();
  ctx.moveTo(e.x, e.hz + 6 * u);
  ctx.bezierCurveTo(X(e, 0.3), e.hz + 2 * u, X(e, 0.6), e.hz + 12 * u, e.x + e.w, e.hz + 5 * u);
  ctx.lineTo(e.x + e.w, e.hz + 10 * u);
  ctx.bezierCurveTo(X(e, 0.6), e.hz + 17 * u, X(e, 0.3), e.hz + 7 * u, e.x, e.hz + 11 * u);
  ctx.closePath();
  ctx.fill();
  for (let i = 0; i < 26; i++) {
    const left = i < 13;
    const fx = left ? hash(i, 131) * 0.3 : 0.7 + hash(i, 131) * 0.3;
    const h = (60 + hash(i, 132) * 70) * u;
    const bend = 0.12 + Math.sin(e.t * 1.2 + i * 0.5) * 0.06;
    reed(ctx, X(e, fx), e.by + 2 * u, h, left ? bend : bend * 0.8, u);
  }
}

function moonlitJasmine(e: SceneEnv): void {
  const { ctx, u } = e;
  stars(e, 40, Y(e, 0.75), 141);
  moon(e, X(e, 0.8), Y(e, 0.32), 22 * u);
  ctx.fillStyle = 'rgba(203, 213, 225, 0.18)';
  ctx.beginPath();
  ctx.ellipse(drift(e, 0.6, 0.006), Y(e, 0.42), pos(80 * u), pos(5 * u), 0, 0, TAU);
  ctx.fill();
  paintGround(e);
  bush(ctx, X(e, 0.08), e.by + 2 * u, 0.2 * e.w, 26 * u, '#0f2a1d', 3);
  bush(ctx, X(e, 0.92), e.by + 2 * u, 0.2 * e.w, 26 * u, '#0f2a1d', 7);
  ctx.strokeStyle = '#166534';
  ctx.lineWidth = Math.max(1, 2.6 * u);
  ctx.beginPath();
  ctx.moveTo(X(e, 0.02), e.by);
  ctx.bezierCurveTo(X(e, 0.12), Y(e, 0.7), X(e, 0.0), Y(e, 0.4), X(e, 0.1), Y(e, 0.24));
  ctx.bezierCurveTo(X(e, 0.18), Y(e, 0.1), X(e, 0.26), Y(e, 0.2), X(e, 0.3), Y(e, 0.08));
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(e.x + e.w, Y(e, 0.02));
  ctx.bezierCurveTo(X(e, 0.92), Y(e, 0.2), X(e, 0.98), Y(e, 0.4), X(e, 0.9), Y(e, 0.6));
  ctx.stroke();
  for (let i = 0; i < 30; i++) {
    const right = i >= 18;
    const f = hash(i, 151);
    const px = right ? X(e, 0.9 + f * 0.08) : X(e, 0.02 + f * 0.27);
    const py = right ? Y(e, 0.05 + hash(i, 152) * 0.55) : Y(e, 0.08 + hash(i, 152) * 0.8);
    if (i % 3 === 0) leaf(ctx, px, py, 12 * u, 4.5 * u, hash(i, 153) * TAU, '#15803d');
    else starFlower(ctx, px, py, 5 * u, '#ffffff', '#fde68a', hash(i, 154) * 2);
  }
  for (let i = 0; i < 12; i++) {
    starFlower(ctx, X(e, i < 6 ? 0.01 + i * 0.03 : 0.83 + (i - 6) * 0.03), e.by - (6 + hash(i, 155) * 20) * u, 3.4 * u, '#ffffff', '#fde68a', i);
  }
  for (let i = 0; i < 14; i++) {
    const fx = X(e, hash(i, 161)) + Math.sin(e.t * 0.7 + i * 2) * 18 * u;
    const fy = Y(e, 0.45 + hash(i, 162) * 0.5) + Math.cos(e.t * 0.9 + i) * 8 * u;
    glowDot(ctx, fx, fy, 1.6 * u, '190, 242, 100', 0.4 + 0.6 * Math.abs(Math.sin(e.t * 2 + i)));
  }
}

function cosmicNakshatra(e: SceneEnv): void {
  const { ctx, u } = e;
  for (const [fx, fy, r, rgb] of [
    [0.22, 0.45, 0.55, '139, 92, 246'], [0.78, 0.6, 0.5, '219, 39, 119'], [0.55, 0.2, 0.4, '20, 184, 166'],
  ] as const) {
    const g = ctx.createRadialGradient(X(e, fx), Y(e, fy), 2, X(e, fx), Y(e, fy), e.h * r);
    g.addColorStop(0, `rgba(${rgb}, 0.38)`);
    g.addColorStop(1, `rgba(${rgb}, 0)`);
    ctx.fillStyle = g;
    ctx.fillRect(e.x, e.y, e.w, e.h);
  }
  ctx.save();
  ctx.translate(X(e, 0.5), Y(e, 0.5));
  ctx.rotate(-0.42);
  const mw = ctx.createLinearGradient(0, -e.h * 0.18, 0, e.h * 0.18);
  mw.addColorStop(0, 'rgba(255, 255, 255, 0)');
  mw.addColorStop(0.5, 'rgba(226, 232, 240, 0.16)');
  mw.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = mw;
  ctx.fillRect(-e.w, -e.h * 0.18, e.w * 2, e.h * 0.36);
  ctx.restore();
  stars(e, 70, e.by, 171);
  const constellation = (pts: readonly (readonly [number, number])[], links: readonly (readonly [number, number])[]) => {
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.55)';
    ctx.lineWidth = Math.max(0.8, 1.2 * u);
    for (const [a, b] of links) {
      ctx.beginPath();
      ctx.moveTo(X(e, pts[a][0]), Y(e, pts[a][1]));
      ctx.lineTo(X(e, pts[b][0]), Y(e, pts[b][1]));
      ctx.stroke();
    }
    pts.forEach(([px, py], i) => {
      glowDot(ctx, X(e, px), Y(e, py), 2.2 * u, '254, 249, 195', 0.6 + 0.4 * Math.abs(Math.sin(e.t * 1.7 + i)));
      ctx.fillStyle = '#fffbeb';
      ctx.beginPath();
      ctx.arc(X(e, px), Y(e, py), pos(1.8 * u), 0, TAU);
      ctx.fill();
    });
  };
  // Saptarishi (the Great Bear) and Mriga (Orion)
  constellation(
    [[0.04, 0.34], [0.1, 0.29], [0.16, 0.31], [0.21, 0.36], [0.23, 0.5], [0.31, 0.53], [0.32, 0.4]],
    [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 3]]
  );
  constellation(
    [[0.74, 0.18], [0.88, 0.2], [0.78, 0.42], [0.81, 0.44], [0.84, 0.46], [0.75, 0.66], [0.9, 0.64]],
    [[0, 2], [1, 4], [2, 3], [3, 4], [2, 5], [4, 6]]
  );
  crescent(e, X(e, 0.62), Y(e, 0.12), 8 * u, '#fef3c7');
  const p = (e.t * 0.35) % 1.6;
  if (p < 1) {
    const sx = X(e, 0.1 + p * 0.6);
    const sy = Y(e, 0.06 + p * 0.3);
    const tail = ctx.createLinearGradient(sx - 50 * u, sy - 22 * u, sx, sy);
    tail.addColorStop(0, 'rgba(253, 224, 71, 0)');
    tail.addColorStop(1, 'rgba(253, 224, 71, 0.9)');
    ctx.strokeStyle = tail;
    ctx.lineWidth = Math.max(1, 2.2 * u);
    ctx.beginPath();
    ctx.moveTo(sx - 50 * u, sy - 22 * u);
    ctx.lineTo(sx, sy);
    ctx.stroke();
  }
}

function marbleReflection(e: SceneEnv): void {
  const { ctx, u } = e;
  stars(e, 30, Y(e, 0.45), 181);
  moon(e, X(e, 0.18), Y(e, 0.24), 16 * u);
  const palace = () => {
    marblePalace(e, X(e, 0.82), e.hz, 0.9 * u, '#e2e8f0', '#94a3b8');
    chhatri(ctx, X(e, 0.24), e.hz, 1.3 * u, '#e2e8f0');
    for (const fx of [0.05, 0.34, 0.62]) {
      ctx.fillStyle = '#0f2a1d';
      ctx.beginPath();
      ctx.ellipse(X(e, fx), e.hz - 26 * u, pos(6 * u), pos(26 * u), 0, 0, TAU);
      ctx.fill();
    }
  };
  palace();
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(e.x, e.hz, e.w, 3 * u);
  paintGround(e, e.spec.ground[0], e.spec.ground[1], e.hz + 3 * u);
  ctx.save();
  ctx.globalAlpha = 0.3;
  ctx.translate(0, 2 * (e.hz + 3 * u));
  ctx.scale(1, -1);
  palace();
  ctx.restore();
  lightPath(e, X(e, 0.18), e.hz + 4 * u, 14 * u, 'rgba(226, 232, 240, 0.35)', 6);
  ripples(e, 'rgba(203, 213, 225, 0.35)', 18, 19, e.hz + 3 * u);
}

function kalashAarti(e: SceneEnv): void {
  const { ctx, u } = e;
  const glow = ctx.createRadialGradient(X(e, 0.5), e.hz, 4, X(e, 0.5), e.hz, e.w * 0.45);
  glow.addColorStop(0, 'rgba(253, 186, 116, 0.55)');
  glow.addColorStop(1, 'rgba(253, 186, 116, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(e.x, e.y, e.w, e.h);
  bell(ctx, X(e, 0.04), e.y, 30 * u, 1.2 * u, Math.sin(e.t * 1.6) * 0.12);
  bell(ctx, X(e, 0.96), e.y, 30 * u, 1.2 * u, Math.sin(e.t * 1.6 + 1.5) * 0.12);
  toran(e, e.y + 2 * u, 2 * u, 18 * u);
  paintGround(e);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(e.x, e.hz, e.w, 2.5 * u);
  ctx.fillRect(e.x, e.hz + 6 * u, e.w, 1.2 * u);
  for (let i = 0; i < 16; i++) {
    marigoldBall(ctx, X(e, (i + 0.5) / 16), e.hz + 3 * u, 3 * u, i % 2 ? '#f97316' : '#facc15');
  }
  kalash(ctx, X(e, 0.17), e.by - 4 * u, 1.6 * u);
  aartiThali(e, X(e, 0.83), e.by - 14 * u, 1.7 * u);
  ctx.fillStyle = '#fef3c7';
  for (let i = 0; i < 30; i++) {
    const fx = hash(i, 191);
    if (fx > 0.32 && fx < 0.68) continue;
    ctx.fillRect(X(e, fx), e.hz + 9 * u + hash(i, 192) * (e.by - e.hz - 12 * u), Math.max(1, 2 * u), Math.max(0.6, 1 * u));
  }
  risingParticles(e, 12, X(e, 0.05), X(e, 0.95), e.hz, e.y, 0.12, 23, (x, y, a) => glowDot(ctx, x, y, 1.4 * u, '253, 224, 71', a));
}

function swarnaMandir(e: SceneEnv): void {
  const { ctx, u } = e;
  const cx = X(e, 0.5);
  const cy = Y(e, 0.3);
  const halo = ctx.createRadialGradient(cx, cy, 6, cx, cy, e.h * 0.9);
  halo.addColorStop(0, 'rgba(254, 243, 199, 0.85)');
  halo.addColorStop(0.35, 'rgba(251, 191, 36, 0.35)');
  halo.addColorStop(1, 'rgba(251, 191, 36, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(e.x, e.y, e.w, e.h);
  ctx.save();
  ctx.globalAlpha = 0.2;
  ctx.fillStyle = '#fde68a';
  for (let r = 0; r < 20; r++) {
    const a = (r * TAU) / 20 + e.t * 0.05;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a - 0.04) * 30 * u, cy + Math.sin(a - 0.04) * 30 * u);
    ctx.lineTo(cx + Math.cos(a) * e.w * 0.7, cy + Math.sin(a) * e.w * 0.7);
    ctx.lineTo(cx + Math.cos(a + 0.04) * 30 * u, cy + Math.sin(a + 0.04) * 30 * u);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  const goldAt = (x: number, w: number) => {
    const g = ctx.createLinearGradient(x - w, 0, x + w, 0);
    g.addColorStop(0, '#92400e');
    g.addColorStop(0.35, '#f59e0b');
    g.addColorStop(0.5, '#fef3c7');
    g.addColorStop(0.65, '#f59e0b');
    g.addColorStop(1, '#92400e');
    return g;
  };
  const temples = () => {
    pidhaDeula(e, X(e, 0.06), e.hz, 66 * u, goldAt(X(e, 0.06), 32 * u));
    rekhaDeula(e, X(e, 0.18), e.hz, 140 * u, goldAt(X(e, 0.18), 30 * u), 'rgba(146, 64, 14, 0.5)', '#dc2626');
    pidhaDeula(e, X(e, 0.71), e.hz, 80 * u, goldAt(X(e, 0.71), 38 * u));
    rekhaDeula(e, X(e, 0.85), e.hz, 160 * u, goldAt(X(e, 0.85), 34 * u), 'rgba(146, 64, 14, 0.5)', '#dc2626');
    pidhaDeula(e, X(e, 0.97), e.hz, 56 * u, goldAt(X(e, 0.97), 28 * u));
  };
  temples();
  paintGround(e);
  ctx.save();
  ctx.globalAlpha = 0.32;
  ctx.translate(0, 2 * e.hz);
  ctx.scale(1, -1);
  temples();
  ctx.restore();
  ripples(e, 'rgba(254, 243, 199, 0.4)', 18, 29);
  for (let i = 0; i < 5; i++) {
    const p = (hash(i, 201) + e.t * 0.015) % 1;
    const lx = X(e, p);
    const ly = e.hz + (0.3 + hash(i, 202) * 0.6) * (e.by - e.hz);
    lotus(ctx, lx, ly, 0.38 * u, '#f9a8d4', '#fdf2f8');
    glowDot(ctx, lx, ly - 6 * u, 2 * u, '253, 224, 71', 0.9);
  }
  stars(e, 22, Y(e, 0.6), 203, '254, 243, 199');
}

function rangoliMandala(e: SceneEnv): void {
  const { ctx, u } = e;
  const rot = e.t * 0.15;
  drawRangoliMandala(ctx, X(e, 0.08), Y(e, 0.78), e.h * 0.5, ['#f97316', '#14b8a6', '#facc15', '#fff7ed'], rot);
  drawRangoliMandala(ctx, X(e, 0.92), Y(e, 0.78), e.h * 0.5, ['#e11d48', '#f59e0b', '#22c55e', '#fff7ed'], -rot);
  drawRangoliMandala(ctx, X(e, 0.27), Y(e, 0.2), e.h * 0.16, ['#7c3aed', '#f97316', '#06b6d4', '#fff7ed'], rot * 1.4);
  drawRangoliMandala(ctx, X(e, 0.73), Y(e, 0.2), e.h * 0.16, ['#22c55e', '#facc15', '#e11d48', '#fff7ed'], -rot * 1.4);
  ctx.fillStyle = 'rgba(255, 247, 237, 0.8)';
  for (let r = 0; r < 3; r++) {
    for (let i = 0; i < 24; i++) {
      ctx.beginPath();
      ctx.arc(X(e, (i + 0.5) / 24), e.by - (4 + r * 7) * u, pos(1.4 * u), 0, TAU);
      ctx.fill();
    }
  }
  for (let i = 0; i < 26; i++) marigoldBall(ctx, X(e, i / 25), e.y + 5 * u, 5 * u, i % 2 ? '#f97316' : '#facc15');
  for (const [fx, ph] of [[0.36, 0], [0.64, 1.3]] as const) drawDiyaLamp(ctx, X(e, fx), Y(e, 0.92), 5 * u, e.t, e.anim, ph);
}

function diyaToran(e: SceneEnv): void {
  const { ctx, u } = e;
  stars(e, 34, Y(e, 0.7), 211, '254, 243, 199');
  for (const [fx, fy, r, c1, c2, ph] of [
    [0.24, 0.4, 62, '#fde047', '#fb923c', 0],
    [0.78, 0.34, 56, '#f472b6', '#c084fc', 0.45],
    [0.62, 0.16, 38, '#67e8f9', '#a7f3d0', 0.75],
    [0.4, 0.22, 34, '#fca5a5', '#fde047', 0.25],
  ] as const) {
    drawFireworkBurst(ctx, X(e, fx), Y(e, fy), r * u, c1, e.t, e.anim, ph);
    drawFireworkBurst(ctx, X(e, fx), Y(e, fy), r * 0.6 * u, c2, e.t, e.anim, ph + 0.08);
  }
  toran(e, e.y + 2 * u, 5 * u, 22 * u);
  // Star lanterns (kandil) hanging from the toran
  for (const [fx, len, col] of [[0.08, 50, '#f97316'], [0.92, 44, '#e11d48']] as const) {
    const lx = X(e, fx);
    const sw = Math.sin(e.t * 1.4 + fx * 10) * 0.08;
    ctx.save();
    ctx.translate(lx, e.y + 10 * u);
    ctx.rotate(sw);
    ctx.strokeStyle = '#a16207';
    ctx.lineWidth = Math.max(0.8, 1.4 * u);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, len * u);
    ctx.stroke();
    glowDot(ctx, 0, (len + 16) * u, 9 * u, '253, 186, 116', 0.8);
    starFlower(ctx, 0, (len + 16) * u, 17 * u, col, '#fde68a', Math.PI / 5);
    ctx.fillStyle = col;
    for (const tx of [-5, 0, 5]) ctx.fillRect(tx * u - 0.7 * u, (len + 30) * u, 1.4 * u, 16 * u);
    ctx.restore();
  }
  paintGround(e);
  for (let k = 0; k < 3; k++) {
    ctx.fillStyle = k % 2 ? '#3b1d0b' : '#4a2410';
    ctx.fillRect(e.x, e.hz + k * 20 * u, e.w, 20 * u);
    ctx.fillStyle = 'rgba(253, 186, 116, 0.25)';
    ctx.fillRect(e.x, e.hz + k * 20 * u, e.w, 1.5 * u);
  }
  for (let k = 0; k < 3; k++) {
    for (let i = 0; i < 8; i++) {
      const left = i < 4;
      const fx = left ? 0.03 + i * 0.07 + k * 0.015 : 0.73 + (i - 4) * 0.07 - k * 0.015;
      drawDiyaLamp(ctx, X(e, fx), e.hz + (k + 0.75) * 20 * u, 5.5 * u, e.t, e.anim, i + k * 1.7);
    }
  }
}

const SCENES: Record<ScenicLandscapeKind, SceneSpec> = {
  puri_sunrise: { sky: ['#431407', '#c2410c', '#fcd34d'], ground: ['#9a3412', '#431407'], horizon: 0.8, paint: puriSunrise },
  lotus_pond: { sky: ['#0c4a6e', '#38bdf8', '#e0f2fe'], ground: ['#7dd3fc', '#0369a1'], horizon: 0.6, paint: lotusPond },
  marigold_arch: { sky: ['#7c2d12', '#f97316', '#fef3c7'], ground: ['#b91c1c', '#7f1d1d'], horizon: 0.9, paint: marigoldArch },
  rose_jharokha: { sky: ['#4a1228', '#db2777', '#fbcfe8'], ground: ['#831843', '#4a1228'], horizon: 0.8, paint: roseJharokha },
  peacock_garden: { sky: ['#064e3b', '#10b981', '#d1fae5'], ground: ['#4d7c0f', '#14532d'], horizon: 0.7, paint: peacockGarden },
  himalayan_dawn: { sky: ['#1e3a8a', '#a5b4fc', '#fecdd3'], ground: ['#3f6212', '#1a2e05'], horizon: 0.84, paint: himalayanDawn },
  sunflower_meadow: { sky: ['#0369a1', '#38bdf8', '#e0f2fe'], ground: ['#65a30d', '#3f6212'], horizon: 0.6, paint: sunflowerMeadow },
  hibiscus_temple: { sky: ['#1e0b2e', '#831843', '#f97316'], ground: ['#3b0a1a', '#1c0510'], horizon: 0.82, paint: hibiscusTemple },
  chilika_swans: { sky: ['#7c2d12', '#ea580c', '#fde68a'], ground: ['#d97706', '#7c2d12'], horizon: 0.6, paint: chilikaSwans },
  bamboo_birds: { sky: ['#14532d', '#86efac', '#f0fdf4'], ground: ['#4d7c0f', '#14532d'], horizon: 0.9, paint: bambooBirds },
  parijat_blossom: { sky: ['#831843', '#f9a8d4', '#fff1f2'], ground: ['#86efac', '#4d7c0f'], horizon: 0.86, paint: parijatBlossom },
  varanasi_ghat: { sky: ['#1e0b2e', '#9d174d', '#fb923c'], ground: ['#7c2d12', '#1e0b2e'], horizon: 0.6, paint: varanasiGhat },
  tulsi_chaura: { sky: ['#2e1065', '#9d174d', '#fdba74'], ground: ['#9a3412', '#431407'], horizon: 0.78, paint: tulsiChaura },
  konark_beach: { sky: ['#0c4a6e', '#7dd3fc', '#fde68a'], ground: ['#38bdf8', '#0369a1'], horizon: 0.56, paint: konarkBeach },
  bansuri_plume: { sky: ['#022c22', '#0f766e', '#99f6e4'], ground: ['#0f766e', '#022c22'], horizon: 1, paint: bansuriPlume },
  sharad_cranes: { sky: ['#1d4ed8', '#93c5fd', '#eff6ff'], ground: ['#d9c27a', '#8a6d1f'], horizon: 0.72, paint: sharadCranes },
  moonlit_jasmine: { sky: ['#020617', '#1e1b4b', '#312e81'], ground: ['#0f172a', '#020617'], horizon: 0.86, paint: moonlitJasmine },
  cosmic_nakshatra: { sky: ['#020617', '#1e1b4b', '#3b0764'], ground: ['#1e1b4b', '#020617'], horizon: 1, paint: cosmicNakshatra },
  marble_reflection: { sky: ['#020617', '#1e3a8a', '#64748b'], ground: ['#1e293b', '#0f172a'], horizon: 0.62, paint: marbleReflection },
  kalash_aarti: { sky: ['#1c0916', '#7c2d12', '#f59e0b'], ground: ['#991b1b', '#450a0a'], horizon: 0.72, paint: kalashAarti },
  swarna_mandir: { sky: ['#2a0a12', '#7f1d1d', '#d97706'], ground: ['#b45309', '#451a03'], horizon: 0.74, paint: swarnaMandir },
  rangoli_mandala: { sky: ['#701a75', '#db2777', '#fdba74'], ground: ['#fdba74', '#c2410c'], horizon: 1, paint: rangoliMandala },
  diya_toran: { sky: ['#0b0420', '#2e1065', '#7c2d12'], ground: ['#4a2410', '#1c0a04'], horizon: 0.8, paint: diyaToran },
};

export const SCENE_KINDS_WITH_ART: readonly ScenicLandscapeKind[] = Object.keys(SCENES) as ScenicLandscapeKind[];

/** Colours of the ground or water below the picture (for the frame margins). */
export function getSceneGround(kind: ScenicLandscapeKind): readonly [string, string] {
  return SCENES[kind].ground;
}

/** Sky colours of a scene (top, middle, horizon). */
export function getSceneSky(kind: ScenicLandscapeKind): readonly [string, string, string] {
  return SCENES[kind].sky;
}

/**
 * Paints the full scene picture of `frame` inside `box` (clipped to it).
 * `t` is the time in seconds; `animated` adds motion-only details.
 */
export function paintScenePanorama(ctx: Ctx, box: SceneBox, frame: ScenicFrameMeta, t: number, animated: boolean): void {
  const spec = SCENES[frame.sceneKind] || SCENES.puri_sunrise;
  const e: SceneEnv = {
    ctx,
    x: box.x,
    y: box.y,
    w: box.w,
    h: box.h,
    u: box.h / 300,
    hz: box.y + box.h * spec.horizon,
    by: box.y + box.h,
    t,
    anim: animated,
    spec,
  };
  ctx.save();
  ctx.beginPath();
  ctx.rect(box.x, box.y, box.w, box.h);
  ctx.clip();
  const g = ctx.createLinearGradient(0, box.y, 0, e.hz);
  g.addColorStop(0, spec.sky[0]);
  g.addColorStop(0.55, spec.sky[1]);
  g.addColorStop(1, spec.sky[2]);
  ctx.fillStyle = g;
  ctx.fillRect(box.x, box.y, box.w, e.hz - box.y + 1);
  paintGround(e);
  ctx.lineCap = 'butt';
  ctx.lineJoin = 'miter';
  spec.paint(e);
  ctx.restore();
}
