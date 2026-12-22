import { describe, expect, it } from 'vitest';
import { calculateSiderealLongitudes } from '../core/astronomy/ephemeris';
import { MANDAL_GRAHAS } from '../core/jataka/kundaliLook';
import type { PlanetName } from '../types/jataka';
import { GRAHA_NAME, GRAHA_SHORT, SIGN_NAME } from '../components/jataka/look/lookWords';
import { CHART_BOX, paintedCells, paintedStyleOf } from '../components/jataka/look/patrikaChart';

const signs = (ms: number): Record<PlanetName, number> => {
  const p = calculateSiderealLongitudes(new Date(ms));
  const s = (x: number) => Math.floor((((x % 360) + 360) % 360) / 30);
  return { Surya: s(p.sun), Chandra: s(p.moon), Mangala: s(p.mars), Budha: s(p.mercury), Guru: s(p.jupiter), Shukra: s(p.venus), Shani: s(p.saturn), Rahu: s(p.rahu), Ketu: s(p.rahu + 180) } as Record<PlanetName, number>;
};
/** Is a point inside a convex shape (either direction)? */
const inside = (pts: readonly (readonly [number, number])[], x: number, y: number) => {
  let sign = 0;
  for (let i = 0; i < pts.length; i++) {
    const [ax, ay] = pts[i];
    const [bx, by] = pts[(i + 1) % pts.length];
    const c = (bx - ax) * (y - ay) - (by - ay) * (x - ax);
    if (Math.abs(c) < 1e-6) continue;
    if (sign && Math.sign(c) !== sign) return false;
    sign = Math.sign(c);
  }
  return true;
};

describe('Painted chart of the Patrika look', () => {
  const DATES = [Date.UTC(1962, 1, 5, 0, 20), Date.UTC(2000, 4, 4, 7, 20), ...Array.from({ length: 160 }, (_, i) => Date.UTC(1900, 0, 1) + i * 570.3 * 864e5)];
  it('every graha stands once, in the cell of its own sign, and nothing covers anything else (3 styles, 3 languages)', () => {
    let small = 0;
    let all = 0;
    DATES.forEach((ms, i) => {
      const at = signs(ms);
      for (const style of ['north', 'south', 'east'] as const) for (const l of ['or', 'hi', 'en'] as const) {
        const lagna = (i * 5) % 12;
        const cells = paintedCells({ style, lagna, signOf: (p) => at[p], names: GRAHA_NAME[l], short: GRAHA_SHORT[l], signNames: SIGN_NAME[l], num: String, font: 13 });
        expect(cells.flatMap((c) => c.grahas.map((g) => g.planet)).sort()).toEqual([...MANDAL_GRAHAS].sort());
        for (const c of cells) {
          expect(c.sign).toBe((lagna + c.house - 1) % 12);
          const boxes = [c.label.box, ...c.grahas.map((g) => g.box)];
          c.grahas.forEach((g) => {
            all++;
            if (g.kind === 'word') small++;
            expect(at[g.planet]).toBe(c.sign);
            for (const [x, y] of [[g.box.x0, g.box.y0], [g.box.x1, g.box.y0], [g.box.x0, g.box.y1], [g.box.x1, g.box.y1]]) expect(inside(c.points, x, y), `${style} ${l} ${new Date(ms).toISOString()} ${g.planet}`).toBe(true);
          });
          for (let a = 0; a < boxes.length; a++) for (let b = a + 1; b < boxes.length; b++) {
            const w = Math.min(boxes[a].x1, boxes[b].x1) - Math.max(boxes[a].x0, boxes[b].x0);
            const h = Math.min(boxes[a].y1, boxes[b].y1) - Math.max(boxes[a].y0, boxes[b].y0);
            expect(w > 0.01 && h > 0.01).toBe(false);
          }
        }
      }
    });
    // a globe is left out only in very full cells
    expect(small / all).toBeLessThan(0.05);
  });
  it('the twelve cells fill the chart; in the North style the Lagna is on top', () => {
    const area = (p: readonly (readonly [number, number])[]) => Math.abs(p.reduce((s, [x, y], i) => s + x * p[(i + 1) % p.length][1] - p[(i + 1) % p.length][0] * y, 0)) / 2;
    const make = (style: 'north' | 'south' | 'east') => paintedCells({ style, lagna: 3, signOf: () => 0, names: GRAHA_NAME.en, short: GRAHA_SHORT.en, signNames: SIGN_NAME.en, num: String });
    expect(make('north').reduce((s, c) => s + area(c.points), 0)).toBeCloseTo(CHART_BOX ** 2, 3);
    expect(make('south').reduce((s, c) => s + area(c.points), 0)).toBeCloseTo(CHART_BOX ** 2 * 0.75, 3);
    expect(make('east').reduce((s, c) => s + area(c.points), 0)).toBeCloseTo((CHART_BOX ** 2 * 8) / 9, 0);
    expect(make('north')[0].points[0]).toEqual([150, 0]);
    expect(make('north')[0].label.text).toBe('4');
    expect(paintedStyleOf('3d')).toBe('north');
    expect(paintedStyleOf('east')).toBe('east');
  });
});
