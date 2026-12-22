import { describe, expect, it } from 'vitest';
import { calculateAscendant, calculateBirthChart, calculateMidheaven, calculatePlacidusCusps } from '../core/jataka/kundali_engine';
import { getJulianCenturies, getJulianDay } from '../core/astronomy/julian';
import { getLahiriAyanamsha } from '../core/astronomy/ayanamsha';

const rad = Math.PI / 180;
const norm = (d: number) => ((d % 360) + 360) % 360;
const CASES: [string, Date, number, number][] = [
  ['Cuttack', new Date('1995-08-14T04:55:00Z'), 20.4625, 85.8828],
  ['Madurai, night', new Date('2001-01-03T18:10:00Z'), 9.9252, 78.1198],
  ['Srinagar', new Date('1978-06-21T00:40:00Z'), 34.0837, 74.7973],
  ['London', new Date('1988-11-02T13:20:00Z'), 51.5074, -0.1278],
  ['Sydney', new Date('2010-03-09T21:05:00Z'), -33.8688, 151.2093],
];

describe('KP cusps are Placidus cusps', () => {
  it('every cusp has gone its third of its own semi-arc (the definition, by the height of the point)', () => {
    for (const [, t, lat, lon] of CASES) {
      const c = calculatePlacidusCusps(t, lat, lon)!;
      const jd = getJulianDay(t);
      const T = getJulianCenturies(jd);
      const eps = (23.4392911 - 0.0130042 * T) * rad;
      const lst = norm(280.46061837 + 360.98564736629 * (jd - 2451545) + 0.000387933 * T * T + lon);
      const aya = getLahiriAyanamsha(jd);
      const eq = (sid: number) => {
        const l = (sid + aya) * rad;
        return { ra: norm(Math.atan2(Math.sin(l) * Math.cos(eps), Math.cos(l)) / rad), dec: Math.asin(Math.sin(eps) * Math.sin(l)) };
      };
      /** Degrees of turning until the point stands on the horizon, found by halving the interval. */
      const semiArc = (dec: number) => {
        let lo = 0, hi = 180;
        for (let i = 0; i < 60; i++) {
          const m = (lo + hi) / 2;
          const height = Math.sin(lat * rad) * Math.sin(dec) + Math.cos(lat * rad) * Math.cos(dec) * Math.cos(m * rad);
          if (height > 0) lo = m; else hi = m;
        }
        return lo;
      };
      for (const [house, share] of [[11, 1 / 3], [12, 2 / 3]] as const) {
        const p = eq(c[house - 1]);
        expect(norm(p.ra - lst) / semiArc(p.dec)).toBeCloseTo(share, 5);
      }
      for (const [house, share] of [[2, 2 / 3], [3, 1 / 3]] as const) {
        const p = eq(c[house - 1]);
        expect(norm(lst + 180 - p.ra) / (180 - semiArc(p.dec))).toBeCloseTo(share, 5);
      }
      expect(c[0]).toBeCloseTo(calculateAscendant(t, lat, lon).degree, 3);
      expect(c[9]).toBeCloseTo(calculateMidheaven(t, lon), 3);
      for (let h = 0; h < 12; h++) {
        const step = norm(c[(h + 1) % 12] - c[h]);
        expect(step).toBeGreaterThan(5);
        expect(step).toBeLessThan(80);
        expect(norm(c[(h + 6) % 12] - c[h])).toBeCloseTo(180, 6);
      }
    }
  });

  it('the chart uses them, with the Krishnamurti ayanamsha 5\'48" smaller than Lahiri', () => {
    const [, t, lat, lon] = CASES[0];
    const chart = calculateBirthChart('A', t, lat, lon, 'Cuttack', 'male');
    const c = calculatePlacidusCusps(t, lat, lon)!;
    chart.kpSystem.cusps.forEach((k, i) => expect(norm(k.longitude - c[i])).toBeCloseTo(348 / 3600, 2));
  });

  it('gives no answer inside the polar circle', () => {
    expect(calculatePlacidusCusps(new Date('2000-06-21T12:00:00Z'), 78, 15)).toBeNull();
  });
});
