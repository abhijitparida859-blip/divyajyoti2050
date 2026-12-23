// node outline.mjs <folder with geo.bin> <out .ts>: the outline of the hand model as a short run of points.
import fs from 'node:fs';
import path from 'node:path';
const [, , dir, out] = process.argv;
const w = 864, h = 1152, K = 480;
const g = fs.readFileSync(path.join(dir, 'geo.bin'));
const z = new Float32Array(g.buffer.slice(g.byteOffset, g.byteOffset + w * h * 4));
const on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && z[y * w + x] > -5;
// walk round the border of the filled cells, the hand always on the right
let sx = 0, sy = 0;
find: for (sy = 0; sy < h; sy++) for (sx = 0; sx < w; sx++) if (on(sx, sy)) break find;
const D = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const pts = [];
let x = sx, y = sy, d = 0;
do {
  pts.push([x, y]);
  // cells left and right of the step ahead
  const L = d === 0 ? on(x, y - 1) : d === 1 ? on(x, y) : d === 2 ? on(x - 1, y) : on(x - 1, y - 1);
  const R = d === 0 ? on(x, y) : d === 1 ? on(x - 1, y) : d === 2 ? on(x - 1, y - 1) : on(x, y - 1);
  if (L) d = (d + 3) % 4;
  else if (!R) d = (d + 1) % 4;
  const L2 = d === 0 ? on(x, y - 1) : d === 1 ? on(x, y) : d === 2 ? on(x - 1, y) : on(x - 1, y - 1);
  if (L2) continue;
  x += D[d][0];
  y += D[d][1];
} while ((x !== sx || y !== sy) && pts.length < 20000);
// soften the steps, then keep the points that matter
const n = pts.length, sm = pts.map((_, i) => { let a = 0, b = 0; for (let k = -5; k <= 5; k++) { const p = pts[(i + k + n) % n]; a += p[0]; b += p[1]; } return [a / 11, b / 11]; });
const keep = (a, b) => {
  let far = 0, at = -1;
  const [ax, ay] = sm[a], [bx, by] = sm[b % n], l = Math.hypot(bx - ax, by - ay) || 1;
  for (let i = a + 1; i < b; i++) { const q = Math.abs((sm[i][0] - ax) * (by - ay) - (sm[i][1] - ay) * (bx - ax)) / l; if (q > far) { far = q; at = i; } }
  return far > 0.55 ? [...keep(a, at), ...keep(at, b)] : [a];
};
const m = n >> 1, ids = [...keep(0, m), ...keep(m, n)];
const s = ids.map((i) => [sm[i][0], sm[i][1]].map((v) => Math.round(v * 2).toString(36).padStart(3, '0').slice(-3)).join('')).join('');
fs.writeFileSync(out, `// Made by scripts/palm-art/outline.mjs from the app's hand model; do not edit by hand.
// Points round the hand: x and y in halves of 1/${K} unit from the corner (-0.9, 1.2), three characters each, base 36.
const RUN =
  '${s.match(/.{1,120}/g).join("' +\n  '")}';

/** Outline of the right hand in units of the model (palmGeometry.ts). */
export const HAND_OUTLINE: readonly (readonly [number, number])[] = Array.from({ length: RUN.length / 6 }, (_, i) => {
  const at = (k: number) => parseInt(RUN.slice(i * 6 + k, i * 6 + k + 3), 36) / ${2 * K};
  return [at(0) - 0.9, 1.2 - at(3)] as const;
});
`);
console.log(n, ids.length, s.length);
