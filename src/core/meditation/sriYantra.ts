// ============================================================================
//  SRI YANTRA: the nine triangles
//  Five point down, four point up, in a circle of radius 1 (y goes up). The places were worked out so
//  that wherever three lines should meet in one point they really do; the drawing then has 43 small
//  triangles in five rings: 14, 10, 10, 8 and the one in the middle (tested in dhyanLooks.test.tsx).
// ============================================================================

/** `y` = height of the flat side, `x` = half of its length, `tip` = height of the point (on the middle line). */
export interface YantraTriangle {
  y: number;
  x: number;
  tip: number;
}

export const SRI_YANTRA: readonly YantraTriangle[] = [
  { y: 0.73719, x: 0.55554, tip: -0.0967 },
  { y: 0.48948, x: 0.65946, tip: -0.75691 },
  { y: 0.28165, x: 0.95952, tip: -1 },
  { y: 0.18007, x: 0.30826, tip: -0.49792 },
  { y: 0.06216, x: 0.25465, tip: -0.26173 },
  { y: -0.0967, x: 0.34931, tip: 0.48948 },
  { y: -0.26173, x: 0.96514, tip: 1 },
  { y: -0.49792, x: 0.68341, tip: 0.73719 },
  { y: -0.75691, x: 0.50076, tip: 0.28165 },
];

/** The three corners of a triangle. */
export const cornersOf = (t: YantraTriangle): [number, number][] => [
  [-t.x, t.y],
  [t.x, t.y],
  [0, t.tip],
];

/** How many of the nine triangles lie over a point: odd = one of the 43 small ones. */
export const coverAt = (x: number, y: number): number =>
  SRI_YANTRA.filter((t) => {
    const f = (y - t.tip) / (t.y - t.tip);
    return f > 0 && f < 1 && Math.abs(x) < t.x * f;
  }).length;
