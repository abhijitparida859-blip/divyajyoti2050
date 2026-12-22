// The painted chart of the "Chitrit Patrika" look: the cells of the North, South and East Indian chart, and a
// place for every graha inside its own cell, so that no name covers another or crosses a line.
// Shared by the first page (SVG letters) and the cover of the PDF book (HTML letters).
import type { PlanetName } from '../../../types/jataka';
import { MANDAL_GRAHAS } from '../../../core/jataka/kundaliLook';
import { EAST_INDIAN_CELLS } from '../KundaliCharts';
import { letters } from './lookWords';

export type PaintedStyle = 'north' | 'south' | 'east';
/** The chart is laid out in a box of this size. */
export const CHART_BOX = 300;

type Point = readonly [number, number];
interface Box {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

export interface PlacedGraha {
  planet: PlanetName;
  /** `ball`: globe above the name; `row`: small globe before the name; `word`: a name alone. */
  kind: 'ball' | 'row' | 'word';
  /** Middle and radius of the globe (kind `ball` and `row`). */
  x: number;
  y: number;
  r: number;
  text: string;
  textX: number;
  textY: number;
  fontSize: number;
  box: Box;
}

export interface PaintedCell {
  /** 1–12, counted from the Lagna. */
  house: number;
  /** 0 = Mesha. */
  sign: number;
  points: readonly Point[];
  /** Sign number (North) or sign name (South, East). */
  label: { text: string; x: number; y: number; fontSize: number; box: Box };
  grahas: PlacedGraha[];
}

const Q = CHART_BOX / 4;
const at = (x: number, y: number): Point => [x * Q, y * Q];
/** North Indian houses 1–12: the Lagna on top, the others anticlockwise. */
const NORTH: readonly (readonly Point[])[] = [
  [at(2, 0), at(3, 1), at(2, 2), at(1, 1)],
  [at(0, 0), at(2, 0), at(1, 1)],
  [at(0, 0), at(1, 1), at(0, 2)],
  [at(1, 1), at(2, 2), at(1, 3), at(0, 2)],
  [at(0, 2), at(1, 3), at(0, 4)],
  [at(1, 3), at(2, 4), at(0, 4)],
  [at(2, 2), at(3, 3), at(2, 4), at(1, 3)],
  [at(3, 3), at(4, 4), at(2, 4)],
  [at(4, 2), at(4, 4), at(3, 3)],
  [at(3, 1), at(4, 2), at(3, 3), at(2, 2)],
  [at(4, 0), at(4, 2), at(3, 1)],
  [at(2, 0), at(4, 0), at(3, 1)],
];
/** Where the sign number of each North Indian house stands: at the corner nearest the middle. */
const NORTH_LABEL: readonly Point[] = [
  [150, 134], [75, 62], [62, 75], [134, 150], [62, 225], [75, 238], [150, 166], [225, 238], [238, 225], [166, 150], [238, 75], [225, 62],
];
/** South Indian cells by sign (column, row): Meena in the first corner, clockwise. */
const SOUTH: readonly Point[] = [[1, 0], [2, 0], [3, 0], [3, 1], [3, 2], [3, 3], [2, 3], [1, 3], [0, 3], [0, 2], [0, 1], [0, 0]];
/** The square corner of each cut cell of the East Indian chart: its sign name stands there. */
const EAST_CORNER: Record<number, { right: boolean; low: boolean }> = {
  1: { right: true, low: false },
  2: { right: false, low: true },
  4: { right: false, low: false },
  5: { right: true, low: true },
  7: { right: false, low: true },
  8: { right: true, low: false },
  10: { right: true, low: true },
  11: { right: false, low: false },
};

/** Width of a word in the units of the chart. */
export const wordWidth = (text: string, size: number): number => {
  const latin = /^[ -~]*$/.test(text);
  return letters(text) * size * (latin ? 0.6 : 0.74) + 3;
};

/** How far a level line inside a convex shape reaches at height y. */
function chord(points: readonly Point[], y: number): [number, number] | null {
  let lo = Infinity;
  let hi = -Infinity;
  for (let i = 0; i < points.length; i++) {
    const [x1, y1] = points[i];
    const [x2, y2] = points[(i + 1) % points.length];
    if ((y < y1 && y < y2) || (y > y1 && y > y2)) continue;
    const xs = y1 === y2 ? [x1, x2] : [x1 + ((x2 - x1) * (y - y1)) / (y2 - y1)];
    for (const x of xs) {
      lo = Math.min(lo, x);
      hi = Math.max(hi, x);
    }
  }
  return lo < hi ? [lo, hi] : null;
}

/** Free stretches of a row between two heights: inside the shape and not over the label. */
function freeRow(points: readonly Point[], y0: number, y1: number, label: Box, gap: number): [number, number][] {
  const a = chord(points, y0 - gap);
  const b = chord(points, y1 + gap);
  if (!a || !b) return [];
  // Air between a name and the sign
  const l0 = label.y0 - 1.6;
  const l1 = label.y1 + 1.6;
  // Room to the slanting lines
  const lo = Math.max(a[0], b[0]) + gap * 1.2;
  const hi = Math.min(a[1], b[1]) - gap * 1.2;
  if (hi <= lo) return [];
  if (y1 <= l0 || y0 >= l1 || hi <= label.x0 || lo >= label.x1) return [[lo, hi]];
  return ([[lo, label.x0 - 2], [label.x1 + 2, hi]] as [number, number][]).filter(([x0, x1]) => x1 - x0 > 8);
}

interface Kind {
  kind: PlacedGraha['kind'];
  r: number;
  font: number;
  /** Uses the short name. */
  brief?: boolean;
}

/** Puts the boxes of a cell in rows; null when they do not fit. */
function fitRows(points: readonly Point[], label: Box, sizes: readonly { w: number; h: number }[], gap: number): Box[] | null {
  const ys = points.map((p) => p[1]);
  const top = Math.min(...ys);
  const low = Math.max(...ys);
  const mx = points.reduce((s, p) => s + p[0], 0) / points.length;
  const my = points.reduce((s, p) => s + p[1], 0) / points.length;
  const h = sizes[0].h;
  let best: Box[] | null = null;
  let cost = Infinity;
  for (let most = 1; most <= Math.min(5, sizes.length); most++) {
    for (let start = top + gap; start + h <= low - gap; start += 1.5) {
      const out: Box[] = [];
      let y = start;
      while (out.length < sizes.length && y + h <= low - gap) {
        let left = most;
        for (const [x0, x1] of freeRow(points, y, y + h, label, gap)) {
          const row: number[] = [];
          let used = 0;
          while (left > 0 && out.length + row.length < sizes.length) {
            const w = sizes[out.length + row.length].w;
            if (used + w > x1 - x0) break;
            used += w;
            row.push(w);
            left--;
          }
          let x = Math.min(Math.max(mx - used / 2, x0), x1 - used);
          for (const w of row) {
            out.push({ x0: x, x1: x + w, y0: y, y1: y + h });
            x += w;
          }
        }
        y += h + 0.5;
      }
      if (out.length < sizes.length) continue;
      const c = out.reduce((s, b) => s + ((b.x0 + b.x1) / 2 - mx) ** 2 + ((b.y0 + b.y1) / 2 - my) ** 2 * 1.4, 0);
      if (c < cost) {
        cost = c;
        best = out;
      }
    }
  }
  return best;
}

/** Globe above the name, as large as the cell allows; then a small globe before the name; then the short name. The
    last ones are for the small cells of a chart where eight or nine grahas stand together. */
const kindsFor = (font: number): Kind[] => [
  { kind: 'ball', r: 12.5, font },
  { kind: 'ball', r: 11, font },
  { kind: 'ball', r: 9.5, font: Math.max(11, font - 0.5) },
  { kind: 'ball', r: 8, font: Math.max(11, font - 1) },
  { kind: 'row', r: 5.6, font: Math.max(11, font - 1) },
  { kind: 'ball', r: 10, font, brief: true },
  { kind: 'ball', r: 8, font: Math.max(11, font - 1), brief: true },
  { kind: 'row', r: 6.4, font: Math.max(11, font - 1), brief: true },
  { kind: 'row', r: 5, font: 10.4, brief: true },
  { kind: 'word', r: 0, font: Math.max(11, font - 1), brief: true },
  { kind: 'word', r: 0, font: 10, brief: true },
  { kind: 'word', r: 0, font: 8.6, brief: true },
];

function placeGrahas(points: readonly Point[], label: Box, planets: readonly PlanetName[], names: Record<PlanetName, string>, short: Record<PlanetName, string>, font: number): PlacedGraha[] {
  if (planets.length === 0) return [];
  for (const k of kindsFor(font)) {
    const textOf = (p: PlanetName) => (k.brief ? short[p] : names[p]);
    const sizes = planets.map((p) => {
      const w = wordWidth(textOf(p), k.font);
      if (k.kind === 'ball') return { w: Math.max(2 * k.r + 4, w + 2), h: 2 * k.r + k.font + 3 };
      if (k.kind === 'row') return { w: w + 2 * k.r + 5, h: k.font + 3 };
      return { w: w + 2, h: k.font + 2.4 };
    });
    const boxes = fitRows(points, label, sizes, k.kind === 'word' ? 1.6 : 2.6);
    if (!boxes) continue;
    return planets.map((planet, i) => {
      const b = boxes[i];
      const mid = (b.x0 + b.x1) / 2;
      const text = textOf(planet);
      const base = { planet, kind: k.kind, r: k.r, text, fontSize: k.font, box: b };
      if (k.kind === 'ball') return { ...base, x: mid, y: b.y0 + k.r + 0.5, textX: mid, textY: b.y1 - k.font / 2 - 0.5 };
      const y = (b.y0 + b.y1) / 2;
      if (k.kind === 'row') return { ...base, x: b.x0 + k.r + 1.5, y, textX: b.x0 + 2 * k.r + 3 + wordWidth(text, k.font) / 2, textY: y };
      return { ...base, x: mid, y, textX: mid, textY: y };
    });
  }
  return [];
}

export interface PaintedChartInput {
  style: PaintedStyle;
  /** Sign of the Lagna, 0 = Mesha. */
  lagna: number;
  signOf: (p: PlanetName) => number;
  names: Record<PlanetName, string>;
  /** Two- or one-letter names for a cell with many grahas. */
  short: Record<PlanetName, string>;
  signNames: readonly string[];
  num: (n: number) => string;
  /** Size of the names in the units of the chart. */
  font?: number;
}

/** The twelve cells with everything in its place, in house order (1–12). */
export function paintedCells({ style, lagna, signOf, names, short, signNames, num, font = 12.5 }: PaintedChartInput): PaintedCell[] {
  return Array.from({ length: 12 }, (_, i) => {
    const sign = (lagna + i) % 12;
    const text = style === 'north' ? num(sign + 1) : signNames[sign];
    const fontSize = style === 'north' ? Math.max(11.5, font - 0.5) : Math.max(10.4, font - 2);
    const w = wordWidth(text, fontSize);
    const h = fontSize + 1.5;
    let points: readonly Point[];
    let x: number;
    let y: number;
    if (style === 'north') {
      points = NORTH[i];
      [x, y] = NORTH_LABEL[i];
    } else if (style === 'south') {
      const [c, r] = SOUTH[sign];
      points = [at(c, r), at(c + 1, r), at(c + 1, r + 1), at(c, r + 1)];
      x = (c + 0.5) * Q;
      y = (r + 1) * Q - h / 2 - 2;
    } else {
      points = EAST_INDIAN_CELLS[sign].poly.split(' ').map((p) => p.split(',').map(Number) as unknown as Point);
      const corner = EAST_CORNER[sign];
      const xs = points.map((p) => p[0]);
      const ys = points.map((p) => p[1]);
      x = !corner ? (Math.min(...xs) + Math.max(...xs)) / 2 : corner.right ? Math.max(...xs) - w / 2 - 2 : Math.min(...xs) + w / 2 + 2;
      y = !corner || corner.low ? Math.max(...ys) - h / 2 - 2 : Math.min(...ys) + h / 2 + 2;
    }
    const box = { x0: x - w / 2, x1: x + w / 2, y0: y - h / 2, y1: y + h / 2 };
    const planets = MANDAL_GRAHAS.filter((p) => signOf(p) === sign);
    return { house: i + 1, sign, points, label: { text, x, y, fontSize, box }, grahas: placeGrahas(points, box, planets, names, short, font) };
  });
}

/** The chart style of the app as one that is painted (Western and 3D have no painted form). */
export const paintedStyleOf = (style: string | undefined): PaintedStyle => (style === 'south' || style === 'east' ? style : 'north');
