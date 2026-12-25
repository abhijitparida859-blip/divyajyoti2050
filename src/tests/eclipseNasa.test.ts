import { describe, expect, it } from 'vitest';
import { lunarEclipseNear, lunarSeenFrom, solarEclipseNear, solarSeenFrom } from '../core/astronomy/eclipseGeometry';
import { getDeltaTSeconds } from '../core/astronomy/julian';
import { NASA_LUNAR, NASA_SOLAR } from './fixtures/nasaEclipses';

const ut = (date: string, td: string, dt: number) => Date.parse(`${date}T${td}Z`) - dt * 1000;
/** The catalog's own time scale (TD), so that its old forecast of ΔT for 2140 (270 s, now 115 s) plays no part. */
const tdOf = (greatest: number) => greatest + getDeltaTSeconds(1970 + greatest / 31556952000) * 1000;

describe('Eclipses against NASA catalogs', () => {
  it('lunar: time of greatest eclipse, kind, magnitude and length of the phases', () => {
    const rows: string[] = [];
    for (const [date, td, dt, kind, mag, partial, total] of NASA_LUNAR) {
      const t = ut(date, td, dt);
      const e = lunarEclipseNear(t);
      if (!e) {
        rows.push(`${date} missing`);
        continue;
      }
      const off = (tdOf(e.greatest) - Date.parse(`${date}T${td}Z`)) / 1000;
      const len = (e.ends - e.begins) / 60000;
      const tot = e.totalFrom && e.totalTo ? (e.totalTo - e.totalFrom) / 60000 : 0;
      if (Math.abs(off) > 75) rows.push(`${date} time ${off}`);
      if ((e.magnitude >= 1 ? 'T' : 'P') !== kind) rows.push(`${date} kind`);
      if (Math.abs(e.magnitude - mag) > 0.006) rows.push(`${date} magnitude ${e.magnitude}`);
      if (Math.abs(len - partial) > 1.6) rows.push(`${date} partial ${len}`);
      // When the Moon only just fits into the shadow, a tiny change of size changes the total phase by minutes.
      if (Math.abs(tot - total) > (mag < 1.01 ? 5 : 1)) rows.push(`${date} total ${tot}`);
    }
    expect(rows).toEqual([]);
  });

  it('solar: time of greatest eclipse, kind and gamma', () => {
    const rows: string[] = [];
    for (const [date, td, dt, kind, gamma] of NASA_SOLAR) {
      const t = ut(date, td, dt);
      const e = solarEclipseNear(t);
      if (!e) {
        rows.push(`${date} missing`);
        continue;
      }
      const off = (tdOf(e.greatest) - Date.parse(`${date}T${td}Z`)) / 1000;
      if (Math.abs(off) > 75) rows.push(`${date} time ${off}`);
      if ({ total: 'T', annular: 'A', hybrid: 'H', partial: 'P' }[e.kind] !== kind) rows.push(`${date} ${e.kind}`);
      if (Math.abs(e.gamma - Math.abs(gamma)) > 0.006) rows.push(`${date} gamma ${e.gamma}`);
    }
    expect(rows).toEqual([]);
  });

  it('from a place: published local times, size and Sun / Moon below the horizon', () => {
    const ist = (ms: number) => new Date(Math.round(ms / 60000) * 60000 + 19800000).toISOString().slice(11, 16);
    const sun = (d: string, lat: number, lon: number) => solarSeenFrom(solarEclipseNear(Date.parse(d))!, lat, lon)!;
    const delhi = [28.6139, 77.209] as const;
    // Delhi, 21 June 2020: 10:20 to 13:48, deepest 12:01-12:02, 95% of the width
    // (Swiss Ephemeris 10:20.0, 12:01.6, 13:48.6; this test rounds to the nearest minute)
    const a = sun('2020-06-21T06:41:00Z', ...delhi);
    expect([ist(a.from), ist(a.deepest), ist(a.to)]).toEqual(['10:20', '12:02', '13:49']);
    expect(a.magnitude).toBeCloseTo(0.95, 2);
    // Delhi, 25 October 2022: from 16:29, the Sun set still eclipsed at 17:42
    const b = sun('2022-10-25T11:00:00Z', ...delhi);
    expect([ist(b.from), ist(b.to), b.beforeSet]).toEqual(['16:29', '17:42', true]);
    // Ring seen from Coimbatore in 2019, total from Varanasi in 2009
    expect(sun('2019-12-26T05:18:00Z', 11.0168, 76.9558).kind).toBe('annular');
    expect(sun('2009-07-22T02:35:00Z', 25.3176, 82.9739).kind).toBe('total');
    // Delhi, 3 March 2026: the Moon rises eclipsed and leaves the dark shadow at 18:47 (NASA: 11:33:37 UT + half of 207.2 min = 13:17:13 UT)
    const m = lunarSeenFrom(lunarEclipseNear(Date.parse('2026-03-03T11:33:00Z'))!, ...delhi)!;
    expect([ist(m.to), m.afterRise, m.beforeSet]).toEqual(['18:47', true, false]);
  });
});
