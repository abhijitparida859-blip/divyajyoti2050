import { describe, it, expect } from 'vitest';
import { calculateBirthChart, parseDateTimeWithTimezone } from '../core/jataka/kundali_engine';
import { SWISS_LAHIRI_CHARTS } from './fixtures/swissLahiriCharts';

const sep = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180);

describe('Kundali against Swiss Ephemeris (Lahiri)', () => {
  for (const c of SWISS_LAHIRI_CHARTS) {
    it(`${c.id}: planets within 3′, Lagna within 1′, same nakshatra`, () => {
      const [d, t] = c.iso.split('T');
      const chart = calculateBirthChart('T', parseDateTimeWithTimezone(d, t, c.tz), c.lat, c.lon, c.id, 'male', c.tz);
      expect(sep(chart.ascendantDegree, c.asc)).toBeLessThan(1 / 60);
      for (const [k, ref] of Object.entries(c.planets)) {
        const p = (chart.planets as Record<string, { longitude: number }>)[k];
        expect(sep(p.longitude, ref), k).toBeLessThan(3 / 60);
      }
      expect(Math.floor(chart.planets.Chandra.longitude / (40 / 3))).toBe(Math.floor(c.planets.Chandra / (40 / 3)));
    });
  }
});
