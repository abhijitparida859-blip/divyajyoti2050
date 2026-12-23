// One-line kolam (sikku kolam): a diamond of dots and a single closed line that winds round every dot.
// Between two neighbouring dots the line either crosses or turns back. The pattern is the same after a quarter
// turn, and only patterns drawn by ONE line that passes round every dot are used (each seed below was found so;
// dhyanLooks.test.tsx checks them again). No printed kolam is copied: the app works each one out.
export interface KolamPoint {
  x: number;
  y: number;
}
export interface Kolam {
  n: number;
  dots: [number, number][];
  /** Pieces of the line in drawing order: start, two handles, end. One unit = the gap between dots. */
  pieces: [KolamPoint, KolamPoint, KolamPoint, KolamPoint][];
}

const DIR: [number, number][] = [[1, 0], [0, 1], [-1, 0], [0, -1]];
/** Seeds whose pattern is one closed line round every dot, by size. */
export const KOLAM_SEEDS: Record<2 | 3 | 4, number[]> = { 2: [8, 26], 3: [16, 26, 34, 112, 132, 140, 150, 182, 250, 294], 4: [30, 60, 68, 86, 112, 176, 192, 194] };

export function buildKolam(n: number, seed: number): Kolam | null {
  const inside = (i: number, j: number) => Math.abs(i) + Math.abs(j) <= n;
  const dots: [number, number][] = [];
  for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) if (inside(i, j)) dots.push([i, j]);
  let s = seed * 7919 + 13;
  const rnd = () => (s = (s * 48271) % 2147483647) / 2147483647;
  rnd();
  rnd();
  const crossed = new Map<string, boolean>();
  const edge = (i: number, j: number, dx: number, dy: number): boolean => {
    if (!inside(i, j) || !inside(i + dx, j + dy)) return false;
    let x = 2 * i + dx;
    let y = 2 * j + dy;
    if (seed % 2) {
      x = Math.abs(x);
      y = Math.abs(y);
      if (x < y) [x, y] = [y, x];
    } else for (let t = 0; t < 4 && !(x > 0 && y >= 0); t++) [x, y] = [-y, x];
    const k = `${x},${y}`;
    if (!crossed.has(k)) crossed.set(k, rnd() < 0.72);
    return crossed.get(k)!;
  };
  const corner = new Map<string, [boolean, boolean]>();
  for (const [i, j] of dots)
    for (let q = 0; q < 4; q++) corner.set(`${i},${j},${q}`, [edge(i, j, ...DIR[q]), edge(i, j, ...DIR[(q + 1) % 4])]);

  type Step = [number, number, number, number];
  const next = ([i, j, q, dir]: Step): Step => {
    const c = corner.get(`${i},${j},${q}`)![dir > 0 ? 1 : 0];
    if (!c) return dir > 0 ? [i, j, (q + 1) % 4, 1] : [i, j, (q + 3) % 4, -1];
    const side = dir > 0 ? (q + 1) % 4 : q;
    const opp = (side + 2) % 4;
    const ni = i + DIR[side][0];
    const nj = j + DIR[side][1];
    return dir > 0 ? [ni, nj, (opp + 3) % 4, -1] : [ni, nj, opp, 1];
  };
  const start: Step = [0, 0, 0, 1];
  const path: Step[] = [];
  const seen = new Set<string>();
  let c = start;
  do {
    const k = c.join();
    if (seen.has(k)) break;
    seen.add(k);
    path.push(c);
    c = next(c);
  } while (c.join() !== start.join());
  const round = new Set(path.map((p) => p.slice(0, 3).join())).size;
  const share = [...crossed.values()].filter(Boolean).length / crossed.size;
  if (round !== dots.length * 4 || share <= 0.5) return null;

  const r = 0.36;
  const k = 0.24;
  const pieces: Kolam['pieces'] = path.map(([i, j, q, dir]) => {
    const [ea, eb] = corner.get(`${i},${j},${q}`)!;
    const va = DIR[q];
    const vb = DIR[(q + 1) % 4];
    const at = (v: [number, number], conn: boolean): KolamPoint => ({ x: i + v[0] * (conn ? 0.5 : r), y: j + v[1] * (conn ? 0.5 : r) });
    const A = at(va, ea);
    const B = at(vb, eb);
    // A side with no crossing is passed straight; a crossing is met at 45 degrees
    const ta = ea ? [(vb[0] - va[0]) * 0.707, (vb[1] - va[1]) * 0.707] : vb;
    const tb = eb ? [(va[0] - vb[0]) * 0.707, (va[1] - vb[1]) * 0.707] : va;
    const la = ea ? k : k * 0.86;
    const lb = eb ? k : k * 0.86;
    const c1 = { x: A.x + ta[0] * la, y: A.y + ta[1] * la };
    const c2 = { x: B.x + tb[0] * lb, y: B.y + tb[1] * lb };
    return dir > 0 ? [A, c1, c2, B] : [B, c2, c1, A];
  });
  return { n, dots, pieces };
}

const kept = new Map<string, Kolam>();
/** The `which`-th ready pattern of a size (2 small, 3 middle, 4 large). */
export function kolamOf(size: 2 | 3 | 4, which: number): Kolam {
  const seeds = KOLAM_SEEDS[size];
  const seed = seeds[((which % seeds.length) + seeds.length) % seeds.length];
  const key = `${size}:${seed}`;
  let k = kept.get(key);
  if (!k) {
    k = buildKolam(size, seed)!;
    kept.set(key, k);
  }
  return k;
}

/** SVG path of the whole line; `u` is the gap between two dots. */
export function kolamPath(k: Kolam, u: number): string {
  const f = (p: KolamPoint) => `${(p.x * u).toFixed(1)} ${(p.y * u).toFixed(1)}`;
  return k.pieces.map((p, i) => `${i ? '' : `M${f(p[0])}`}C${f(p[1])} ${f(p[2])} ${f(p[3])}`).join('');
}
