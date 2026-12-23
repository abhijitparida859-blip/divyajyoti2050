// Where the lines and mounts lie on the app's hand model (human_hand_right.glb with palm_front_real.jpg on it).
// One place for all: the 3D hand, the island, the glass hand, the engraved hand and the photo scanner.
//
// Units are those of the model: right hand, palm to the viewer, fingers up (+y), thumb to the right (+x);
// x from -0.80 to 0.79, y from -1.14 to 1.15. The points were laid over the photo of the model and follow its
// real creases (23 Dec 2026; before that they lay up to 0.25 units too low and beside every crease).
import type { ParvatKey, RekhaKey } from './palmShastra1';

export type P2 = readonly [number, number];

export const LINE_PATH: Record<RekhaKey, readonly P2[]> = {
  ayu: [[0.2, 0.05], [0.06, -0.02], [-0.03, -0.1], [-0.1, -0.22], [-0.145, -0.37], [-0.135, -0.54], [-0.07, -0.67]],
  buddhi: [[0.2, 0.06], [0.01, -0.01], [-0.165, -0.135], [-0.28, -0.26], [-0.42, -0.39]],
  hridaya: [[-0.633, -0.19], [-0.416, -0.155], [-0.26, -0.058], [-0.145, 0.07], [-0.07, 0.19]],
  bhagya: [[-0.21, -0.72], [-0.2, -0.45], [-0.185, -0.2], [-0.17, 0.02]],
  surya: [[-0.31, -0.32], [-0.33, -0.12], [-0.35, 0.05]],
  vivaha: [[-0.655, -0.07], [-0.6, -0.055], [-0.55, -0.05]],
  swasthya: [[-0.23, -0.62], [-0.35, -0.35], [-0.46, -0.1]],
};

/** Middle and reach of every mount. */
export const MOUNT_AT: Record<ParvatKey, { x: number; y: number; r: number }> = {
  guru: { x: 0.08, y: 0.11, r: 0.12 },
  shani: { x: -0.15, y: 0.15, r: 0.1 },
  surya: { x: -0.35, y: 0.12, r: 0.11 },
  budha: { x: -0.53, y: 0, r: 0.1 },
  mangalPos: { x: -0.54, y: -0.28, r: 0.1 },
  mangalNeg: { x: 0.12, y: -0.13, r: 0.09 },
  chandra: { x: -0.43, y: -0.58, r: 0.16 },
  shukra: { x: 0.1, y: -0.43, r: 0.17 },
  ketuRahu: { x: -0.27, y: -0.2, r: 0.1 },
};

/** A smooth run of points through the given ones (Catmull-Rom), `steps` to every part. */
export function smoothPath(p: readonly P2[], steps = 12): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[Math.max(0, i - 1)];
    const b = p[i];
    const c = p[i + 1];
    const d = p[Math.min(p.length - 1, i + 2)];
    for (let k = 0; k < steps; k++) {
      const t = k / steps;
      const f = (q: 0 | 1) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t);
      out.push([f(0), f(1)]);
    }
  }
  const e = p[p.length - 1];
  out.push([e[0], e[1]]);
  return out;
}

/** The same run with `n` points at even distances. */
export function evenPath(p: readonly P2[], n: number): [number, number][] {
  const s = smoothPath(p, 24);
  const at = [0];
  for (let i = 1; i < s.length; i++) at.push(at[i - 1] + Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]));
  const all = at[at.length - 1];
  let i = 1;
  return Array.from({ length: n }, (_, k) => {
    const want = n === 1 ? 0 : (all * k) / (n - 1);
    while (i < s.length - 1 && at[i] < want) i++;
    const u = Math.max(0, Math.min(1, (want - at[i - 1]) / Math.max(1e-9, at[i] - at[i - 1])));
    return [s[i - 1][0] + (s[i][0] - s[i - 1][0]) * u, s[i - 1][1] + (s[i][1] - s[i - 1][1]) * u];
  });
}

/** Which parts of a line are drawn (0 = its beginning, 1 = its end): shorter when short, two pieces when broken. */
export function lineParts(o: { visible: string; length?: string }): [from: number, to: number][] {
  if (o.visible === 'absent') return [];
  const end = o.length === 'short' ? 0.5 : o.length === 'medium' ? 0.76 : 1;
  return o.visible === 'broken' ? [[0, end * 0.45], [end * 0.6, end]] : [[0, end]];
}

/** Outline of the model: 80 rows of 60 cells of 0.03 units from the upper left corner (-0.9, 1.2); a row holds
 *  runs of filled cells, first and last cell in base 36. */
export const MASK_CELL = 0.03;
export const MASK_COLS = 60;
export const MASK_ROWS = 80;
const RUNS = [
  '0k0m 0j0n 0j0n 0j0n0u0w 0j0o0t0x 0a0c0k0o0t0x 090c0k0o0t0x 090d0k0o0t0x',
  '090d0k0o0t0x 090d0k0p0t0y 0a0d0k0p0u0y 0a0e0k0p0u0y 0a0e0k0p0u0y 0a0e0k0p0u0y 0a0e0l0p0u0y 04050b0f0l0p0u0y',
  '04060b0f0l0p0u0y 04070b0f0l0q0u0y 04070b0g0l0q0u0z 04070b0g0l0q0u0z 04080b0g0l0q0u0z 04080c0g0l0q0u0z 05080c0h0l0q0u0z 05090c0h0l0q0u0z',
  '05090d0h0l0q0u0z 06090d0h0l0r0u0z 060a0d0i0l0r0u0z 060a0d0i0l0r0u0z 060a0e0i0l0z 070b0e0z 070b0e10 070b0e10',
  '070c0e101g1h 080c0e101e1j 08101c1j 08101b1j 08101a1i 0810191g 0811181f 0811161e',
  '0911151d 091c 091b 091a 091a 0919 0919 0918',
  '0918 0917 0a17 0a16 0a15 0a15 0a14 0b13',
  '0b12 0b12 0b11 0c10 0c0z 0d0y 0d0y 0e0x',
  '0e0x 0e0x 0e0x 0f0x 0f0x 0f0x 0f0x 0f0x',
  '0f0x 0f0x 0g0v 0j0r',
].join(' ');

export function modelMask(): Uint8Array {
  const m = new Uint8Array(MASK_COLS * MASK_ROWS);
  RUNS.split(' ').forEach((row, r) => {
    for (let i = 0; i + 4 <= row.length; i += 4) m.fill(1, r * MASK_COLS + parseInt(row.slice(i, i + 2), 36), r * MASK_COLS + parseInt(row.slice(i + 2, i + 4), 36) + 1);
  });
  return m;
}
