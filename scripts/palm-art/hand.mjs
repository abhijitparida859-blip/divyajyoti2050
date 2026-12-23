import fs from 'node:fs';
import path from 'node:path';
import { save } from './png.mjs';
const [, , glb, what, dir] = process.argv;
const b = fs.readFileSync(glb), jl = b.readUInt32LE(12), off = 20 + jl + 8;
const bin = b.buffer.slice(b.byteOffset + off, b.byteOffset + b.length);
const P = new Float32Array(bin, 0, 4630 * 3), N = new Float32Array(bin, 55560, 4630 * 3), I = new Uint16Array(bin, 148160, 27768);
const W = 1728, H = 2304, S = 960;
const f32 = (n) => new Float32Array(n);
const Z = f32(W * H).fill(-9), NX = f32(W * H), NY = f32(W * H), NZ = f32(W * H);
const sx = (x) => (x + 0.9) * S, sy = (y) => (1.2 - y) * S;
for (let t = 0; t < I.length; t += 3) {
  const a = I[t], c = I[t + 1], d = I[t + 2];
  const ax = sx(P[a * 3]), ay = sy(P[a * 3 + 1]), bx = sx(P[c * 3]), by = sy(P[c * 3 + 1]), cx = sx(P[d * 3]), cy = sy(P[d * 3 + 1]);
  const D = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
  if (Math.abs(D) < 1e-6) continue;
  for (let y = Math.max(0, Math.floor(Math.min(ay, by, cy))); y <= Math.min(H - 1, Math.ceil(Math.max(ay, by, cy))); y++)
    for (let x = Math.max(0, Math.floor(Math.min(ax, bx, cx))); x <= Math.min(W - 1, Math.ceil(Math.max(ax, bx, cx))); x++) {
      const u = ((bx - x) * (cy - y) - (cx - x) * (by - y)) / D, v = ((cx - x) * (ay - y) - (ax - x) * (cy - y)) / D, w = 1 - u - v;
      if (u < -1e-4 || v < -1e-4 || w < -1e-4) continue;
      const z = u * P[a * 3 + 2] + v * P[c * 3 + 2] + w * P[d * 3 + 2], o = y * W + x;
      if (z <= Z[o]) continue;
      Z[o] = z;
      const g = (k) => u * N[a * 3 + k] + v * N[c * 3 + k] + w * N[d * 3 + k];
      const nx = g(0), ny = g(1), nz = g(2), l = Math.hypot(nx, ny, nz) || 1;
      NX[o] = nx / l; NY[o] = ny / l; NZ[o] = nz / l;
    }
}
const T = fs.readFileSync(path.join(dir, 'tex.raw'));
const bil = (get) => (x, y, k) => {
  x = Math.max(0, Math.min(1022.9, x)); y = Math.max(0, Math.min(1022.9, y));
  const i = x | 0, q = y | 0, f = x - i, h = y - q;
  return (get(i, q, k) * (1 - f) + get(i + 1, q, k) * f) * (1 - h) + (get(i, q + 1, k) * (1 - f) + get(i + 1, q + 1, k) * f) * h;
};
const tx = bil((m, n, k) => T[n * 3072 + m * 3 + 2 - k] / 255);
const U = (px) => ((px / S - 0.9 + 1.32) / 2.64) * 1024, V = (py) => ((1.32 - (1.2 - py / S)) / 2.64) * 1024;
const G = f32(1 << 20);
for (let i = 0; i < G.length; i++) G[i] = (T[i * 3 + 2] * 0.3 + T[i * 3 + 1] * 0.59 + T[i * 3] * 0.11) / 255;
const blur = (s, r) => {
  const n = 1024, o = f32(s.length), t = f32(s.length), cl = (v) => Math.max(0, Math.min(n - 1, v));
  for (let y = 0; y < n; y++) { let a = 0; for (let x = -r; x <= r; x++) a += s[y * n + cl(x)]; for (let x = 0; x < n; x++) { t[y * n + x] = a / (2 * r + 1); a += s[y * n + cl(x + r + 1)] - s[y * n + cl(x - r)]; } }
  for (let x = 0; x < n; x++) { let a = 0; for (let y = -r; y <= r; y++) a += t[cl(y) * n + x]; for (let y = 0; y < n; y++) { o[y * n + x] = a / (2 * r + 1); a += t[cl(y + r + 1) * n + x] - t[cl(y - r) * n + x]; } }
  return o;
};
const GB = blur(blur(G, 9), 9), C = f32(1 << 20);
for (let i = 0; i < C.length; i++) C[i] = Math.max(0, GB[i] - G[i]);
const cr = bil((m, n) => C[n * 1024 + m]);
const st = (a, c, x) => { x = Math.max(0, Math.min(1, (x - a) / (c - a))); return x * x * (3 - 2 * x); };
const dist = (inside) => {
  const d = f32(W * H), r = Math.SQRT2;
  for (let i = 0; i < d.length; i++) d[i] = Z[i] > -5 === inside ? 1e6 : 0;
  const at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? 1e6 : d[y * W + x]);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const o = y * W + x; if (d[o]) d[o] = Math.min(d[o], at(x - 1, y) + 1, at(x, y - 1) + 1, at(x - 1, y - 1) + r, at(x + 1, y - 1) + r); }
  for (let y = H - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--) { const o = y * W + x; if (d[o]) d[o] = Math.min(d[o], at(x + 1, y) + 1, at(x, y + 1) + 1, at(x + 1, y + 1) + r, at(x - 1, y + 1) + r); }
  return d;
};
const fade = (y) => 1 - st(H * 0.86, H * 0.965, y);
const unit = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); };
const each = (file, f) => {
  const out = f32(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const o = y * W + x; if (Z[o] > -5) out.set(f(x, y, o, NX[o], NY[o], Math.max(0, NZ[o])), o * 4); }
  save(path.join(dir, file), W, H, out);
};
const has = (k) => what === 'all' || what.split(',').includes(k);
if (has('glass')) {
  const l1 = unit([-0.6, 0.65, 0.6]), l2 = unit([0.75, 0.1, 0.35]);
  each('glass.png', (x, y, o, nx, ny, nz) => {
    const q = nx * l1[0] + ny * l1[1] + nz * l1[2], d1 = Math.max(0, q), d2 = Math.max(0, nx * l2[0] + ny * l2[1] + nz * l2[2]);
    const rim = Math.pow(1 - nz, 1.7), sp = Math.pow(Math.max(0, 2 * q * nz - l1[2]), 26), c = Math.min(1, cr(U(x), V(y)) * 7);
    return [0.075 + 0.16 * d1 + 0.14 * d2 + rim * 0.52 + sp * 0.32 + c * 0.42, 0.075 + 0.15 * d1 + 0.07 * d2 + rim * 0.5 + sp * 0.34 + c * 0.3, 0.24 + 0.36 * d1 + 0.24 * d2 + rim * 0.62 + sp * 0.4 + c * 0.34, fade(y)];
  });
}
if (has('etch')) {
  const l1 = unit([-0.55, 0.6, 0.58]), dI = dist(true);
  each('etch.png', (x, y, o, nx, ny, nz) => {
    const lum = Math.max(0, nx * l1[0] + ny * l1[1] + nz * l1[2]), dark = 1 - st(0.12, 0.98, lum * 0.95 + 0.02);
    let ink = 1 - st(4.5, 7, dI[o]);
    const tri = (w) => Math.abs((((w / 17) % 1) + 1) % 1 - 0.5) * 2;
    const th = Math.max(0, dark * 1.12 - 0.2), s = tri(y * 0.86 + x * 0.34 + Z[o] * 330);
    ink = Math.max(ink, st(1 - th - 0.1, 1 - th + 0.1, s) * st(0.04, 0.12, th) * 0.88);
    const t2 = Math.max(0, dark * 1.1 - 0.62), s2 = tri(y * 0.7 - x * 0.62 + Z[o] * 330);
    ink = Math.max(ink, st(1 - t2 - 0.1, 1 - t2 + 0.1, s2) * st(0.04, 0.12, t2) * 0.8, st(0.045, 0.09, cr(U(x), V(y))) * 0.8);
    const fill = 0.42, a = ink + (1 - ink) * fill, m = (p, q) => (p * ink + q * (1 - ink) * fill) / a;
    return [m(0.27, 0.98), m(0.1, 0.86), m(0.035, 0.62), a * fade(y)];
  });
}
if (has('skin')) {
  const l1 = unit([-0.5, 0.55, 0.7]);
  each('skin.png', (x, y, o, nx, ny, nz) => {
    const d = 0.42 + 0.68 * Math.max(0, nx * l1[0] + ny * l1[1] + nz * l1[2]), rim = Math.pow(1 - nz, 3) * 0.12;
    return [0, 1, 2].map((k) => tx(U(x), V(y), k) * d * 1.05 + rim).concat(1);
  });
}
if (has('geo')) {
  const w = W / 2, h = H / 2, z = f32(w * h), A = f32(w * h), B = f32(w * h), di = dist(true), dn = dist(false);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = y * 2 * W + x * 2, q = y * w + x; z[q] = Z[o]; A[q] = di[o] / 2; B[q] = dn[o] / 2; }
  fs.writeFileSync(path.join(dir, 'geo.bin'), Buffer.concat([z, A, B].map((v) => Buffer.from(v.buffer))));
}
