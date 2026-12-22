// Shadbala against the printed example of B. V. Raman's "Graha and Bhava Balas": the chart of
// 16 October 1918. The longitudes and the results below are facts from that book, read through
// VedAstro's summary of it and (Drik Bala) the test notes of xalen-ephemeris. Test data only.
import { describe, expect, it } from 'vitest';
import { calculateBirthChart } from '../core/jataka/kundali_engine';
import { drishtiVirupas, SHADBALA_PLANETS, shadbalaParts, yearAndMonthLords, type ShadbalaSky } from '../core/jataka/shadbala_engine';
import type { PlanetName, ShadbalaParts } from '../types/jataka';

const dms = (d: number, m: number, s = 0) => d + m / 60 + s / 3600;
const day = Date.UTC(1918, 9, 16) / 86400000;

const RAMAN: ShadbalaSky = {
  longitudes: {
    Surya: dms(180, 53, 55), Chandra: dms(311, 17, 19), Mangala: dms(229, 30, 34), Budha: dms(181, 31, 34),
    Guru: dms(84, 0, 49), Shukra: dms(171, 9, 56), Shani: dms(124, 22, 41),
  },
  lagna: dms(298, 27),
  midheaven: dms(216, 36),
  ayanamsha: 21.35, // not printed; the value that goes with these longitudes
  obliquity: 23.45,
  apparentMinutes: 14 * 60 + 20,
  tribhagaLord: 'Shani',
  yearLord: yearAndMonthLords(day).year,
  monthLord: yearAndMonthLords(day).month,
  dayLord: 'Budha',
  horaLord: 'Chandra',
  motion: { Mangala: { mean: 0, apex: 0 }, Budha: { mean: 0, apex: 0 }, Guru: { mean: 0, apex: 0 }, Shukra: { mean: 0, apex: 0 }, Shani: { mean: 0, apex: 0 } },
};
const got = shadbalaParts(RAMAN);
const same = (part: keyof ShadbalaParts, want: number[], within: number) =>
  SHADBALA_PLANETS.forEach((p, i) => expect(Math.abs(got[p][part] - want[i]), `${part} ${p}: ${got[p][part].toFixed(2)} / ${want[i]}`).toBeLessThanOrEqual(within));

describe('Shadbala: the printed example of B. V. Raman', () => {
  it('Sthana Bala', () => {
    // Saturn is printed 34.08; the longitudes of the same page give 34.79.
    same('uchcha', [3.0, 32.75, 37.06, 54.5, 56.33, 1.95, 34.79], 0.15);
    same('saptavargaja', [90, 48.75, 90, 135, 71.25, 116.25, 97.5], 0.001);
    same('ojayugma', [30, 15, 15, 30, 15, 30, 15], 0);
    same('kendra', [60, 30, 30, 60, 15, 15, 30], 0);
    same('drekkana', [15, 0, 0, 0, 0, 15, 0], 0);
  });
  it('Dig Bala and Kaala Bala', () => {
    same('dig', [48.1, 31.56, 55.69, 21.03, 11.5, 15.15, 58.02], 0.15);
    same('nathonnatha', [48.32, 11.68, 11.68, 60, 48.32, 48.32, 11.68], 0.05);
    // The Moon's figure is printed doubled (86.92) and the Sun's Ayana too (38.12): the second share is their Chesta.
    same('paksha', [16.54, 43.46, 16.54, 16.54, 43.46, 43.46, 16.54], 0.05);
    same('abda', [0, 0, 0, 0, 0, 0, 15], 0);
    same('masa', [0, 0, 0, 30, 0, 0, 0], 0);
    same('ayana', [19.06, 43.44, 1.94, 41.25, 59.4, 23.75, 13.75], 1.6);
    expect(got.Chandra.paksha + got.Chandra.chesta).toBeCloseTo(86.92, 1);
    expect(Math.abs(got.Surya.ayana + got.Surya.chesta - 38.12)).toBeLessThan(1);
  });
  it('Drik Bala', () => same('drik', [15.86, -21.73, 0.95, 15.64, -16.04, 18.47, 7.21], 0.05));
  it('aspects: full on the opposite place and on the special ones', () => {
    expect(drishtiVirupas('Surya', 180)).toBe(60);
    expect(drishtiVirupas('Surya', 90)).toBe(45);
    expect(drishtiVirupas('Shani', 60.0001)).toBeCloseTo(60, 1);
    expect(drishtiVirupas('Guru', 120.0001)).toBeCloseTo(60, 1);
    expect(drishtiVirupas('Mangala', 210.0001)).toBeCloseTo(60, 1);
    expect(drishtiVirupas('Surya', 20)).toBe(0);
    expect(drishtiVirupas('Surya', 310)).toBe(0);
  });
});

describe('Shadbala of real births', () => {
  const births = ['1905-03-11T04:10:00Z', '1947-08-14T18:30:00Z', '1962-02-05T01:00:00Z', '1973-10-25T18:00:00Z', '1998-08-15T01:00:00Z', '2000-05-04T03:00:00Z', '2026-12-21T20:15:00Z', '2099-06-30T09:45:00Z'];
  it('every part stays in its limits and the total is the sum of the columns', () => {
    for (const iso of births) {
      const c = calculateBirthChart('X', new Date(iso), 20.27, 85.84, 'Bhubaneswar', 'male');
      const lords: Record<string, number> = {};
      for (const p of SHADBALA_PLANETS) {
        const s = c.shadbala.planets[p];
        for (const k of ['uchcha', 'dig', 'nathonnatha', 'paksha', 'tribhaga', 'hora', 'ayana', 'chesta', 'naisargika'] as const) {
          expect(s.parts[k]).toBeGreaterThanOrEqual(0);
          expect(s.parts[k]).toBeLessThanOrEqual(60.001);
        }
        for (const k of ['abda', 'masa', 'vara', 'hora'] as const) lords[k] = (lords[k] ?? 0) + s.parts[k];
        expect(s.totalVirupas).toBeCloseTo(s.sthanaBala + s.digBala + s.kaalaBala + s.chestaBala + s.naisargikaBala + s.drikBala, 1);
      }
      expect(lords).toEqual({ abda: 15, masa: 30, vara: 45, hora: 60 });
    }
  });
  it('Chesta Bala: high while a planet moves back, low beside the Sun', () => {
    const at = (iso: string, p: PlanetName) => calculateBirthChart('X', new Date(iso), 20.27, 85.84, 'Bhubaneswar', 'male').shadbala.planets[p].chestaBala;
    expect(at('2025-01-16T03:00:00Z', 'Mangala')).toBeGreaterThan(54); // opposition of Mars
    expect(at('2024-12-07T21:00:00Z', 'Guru')).toBeGreaterThan(56); // opposition of Jupiter
    expect(at('2025-06-24T15:00:00Z', 'Guru')).toBeLessThan(4); // with the Sun
    expect(at('2025-03-23T01:00:00Z', 'Shukra')).toBeGreaterThan(56); // Venus before the Sun, moving back
    expect(at('2024-06-04T15:00:00Z', 'Shukra')).toBeLessThan(4); // Venus behind the Sun
  });
  it('Vimsopaka and Ishta-Kashta: within the scale of the verses', () => {
    for (const iso of births) {
      const v = calculateBirthChart('X', new Date(iso), 20.27, 85.84, 'Bhubaneswar', 'male').vimsopakaBala;
      expect(['Rahu', 'Ketu']).not.toContain(v.highestVimsopakaPlanet);
      for (const p of SHADBALA_PLANETS) {
        const s = v.planets[p];
        expect(s.vimsopakaScore).toBeGreaterThanOrEqual(5);
        expect(s.vimsopakaScore).toBeLessThanOrEqual(20);
        expect(s.ishtaPhala + s.kashtaPhala).toBeCloseTo(60, 5);
        expect(s.vimsopakaGrade).toBe(s.vimsopakaScore > 15 ? 'Purna' : s.vimsopakaScore > 10 ? 'Madhyama' : s.vimsopakaScore < 5 ? 'Heena' : 'Alpa');
      }
    }
  });
});
