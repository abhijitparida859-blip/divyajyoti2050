import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it, expect } from 'vitest';
import { SCENERY_RECIPES, paintBirdScenery, seasonOfMonth, type SceneryRegion } from '../core/print/birdScenery';
import { PRINT_INKS, PRINT_STYLES, REGION_INK, printStyleFor } from '../components/print/calendarPrint';

const read = (p: string) => readFileSync(resolve(__dirname, '..', p), 'utf8').replace(/\r\n/g, '\n');

/** A canvas context that only counts what is drawn. */
function countingCtx() {
  const calls: Record<string, number> = {};
  const gradient = { addColorStop: () => undefined };
  const ctx = new Proxy({} as Record<string, unknown>, {
    get(_t, key: string) {
      if (key === 'createLinearGradient' || key === 'createRadialGradient') return () => gradient;
      return (..._a: unknown[]) => {
        calls[key] = (calls[key] || 0) + 1;
      };
    },
    set() {
      return true;
    },
  });
  return { ctx: ctx as unknown as CanvasRenderingContext2D, calls };
}

describe('print calendar: bird scenery drawn by the app', () => {
  it('has one scene for every print region and a season for every month', () => {
    expect(Object.keys(SCENERY_RECIPES).sort()).toEqual(Object.keys(PRINT_STYLES).sort());
    expect([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(seasonOfMonth)).toEqual([
      'winter', 'winter', 'spring', 'spring', 'summer', 'summer', 'monsoon', 'monsoon', 'monsoon', 'autumn', 'autumn', 'winter',
    ]);
  });

  it('paints every region in every month without error', () => {
    for (const region of Object.keys(SCENERY_RECIPES) as SceneryRegion[]) {
      for (let m = 0; m < 12; m++) {
        const { ctx, calls } = countingCtx();
        expect(() => paintBirdScenery(ctx, 1484, 392, region, m)).not.toThrow();
        expect(calls.fill).toBeGreaterThan(200);
      }
    }
  });

  it('every scene has a peacock, parrots and pigeons, and neighbouring regions differ', () => {
    const src = read('core/print/birdScenery.ts');
    const body = src.slice(src.indexOf('export function paintBirdScenery'));
    expect(body).toContain('peacock(c,');
    expect(body).toContain('pigeon(c,');
    expect(body).toContain('branch(e,');
    expect(src).toMatch(/parrot\(c, W \* 0\.13/);
    const lands = new Set(Object.values(SCENERY_RECIPES).map((r) => `${r.land}|${r.hills}|${r.trees.map((t) => t.kind).join(',')}`));
    expect(lands.size).toBe(Object.keys(SCENERY_RECIPES).length);
    // drawn by the app: no pictures loaded from files or the web
    expect(src).not.toMatch(/new Image|\.png|\.jpe?g|https?:\/\//);
  });

  it('the print pages use it, with a colour of the region until the user picks one', () => {
    const studio = read('components/print/CalendarPrintStudio.tsx');
    expect(studio).toContain('birdScenePicture(printStyle.id, m,');
    expect(studio).not.toMatch(/scenePicture\(sceneForMonth/);
    for (const id of Object.values(REGION_INK)) expect(PRINT_INKS.some((i) => i.id === id)).toBe(true);
    const ink = (state: string) => REGION_INK[printStyleFor(state).id];
    expect(ink('Odisha')).not.toBe(ink('West Bengal'));
    expect(ink('Tamil Nadu')).not.toBe(ink('Kerala'));
    expect(ink('Telangana')).not.toBe(ink('Maharashtra'));
    expect(ink('Gujarat')).not.toBe(ink('Rajasthan'));
    expect(ink('Punjab')).not.toBe(ink('Haryana'));
  });
});
