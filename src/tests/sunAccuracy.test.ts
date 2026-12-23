// The sums under the whole Panchang against the Swiss Ephemeris (values stored in fixtures/swissEphemeris.ts).
import { describe, expect, it } from 'vitest';
import { calculatePlanetaryPositions } from '../core/astronomy/ephemeris';
import { civilDate } from '../core/astronomy/istTime';
import { calculatePanjika } from '../core/panjika/panjika_engine';
import { SWISS_LONGITUDES, SWISS_RISE_SET } from './fixtures/swissEphemeris';

const minutes = (clock: string): number => {
  const m = /(\d+):(\d+)\s*(AM|PM)/.exec(clock)!;
  return (Number(m[1]) % 12) * 60 + Number(m[2]) + (m[3] === 'PM' ? 720 : 0);
};

describe('Sun, Moon and planets against the Swiss Ephemeris', () => {
  it('sunrise, sunset, moonrise and moonset are the same clock minute (1950–2100, four places)', () => {
    const off: string[] = [];
    for (const [place, lat, lon, date, sr, ss, mr, ms] of SWISS_RISE_SET) {
      const [y, m, d] = date.split('-').map(Number);
      const p = calculatePanjika(civilDate(y, m - 1, d), lat, lon);
      const check = (what: string, clock: string | undefined, want: number, nextDay = false) => {
        const got = clock ? minutes(clock) + (nextDay ? 1440 : 0) : NaN;
        if (!(Math.abs(got - want) <= (y > 2030 ? 1 : 0.65))) off.push(`${place} ${date} ${what}: ${clock} for ${want}`);
      };
      check('sunrise', p.sunrise, sr);
      check('sunset', p.sunset, ss);
      check('moonrise', p.moonrise, mr, p.moonriseNextDay);
      // The Moon can set just before one sunrise and again just after the next: then the day has no moonset
      if (ms > 1440 + sr) expect(p.noMoonset, `${place} ${date}`).toBe(true);
      else check('moonset', p.moonset, ms, p.moonsetNextDay);
    }
    expect(off).toEqual([]);
  });

  it('longitudes 1900–2150: Sun 3", Moon 12", planets 20", mean Rahu 2"', () => {
    const limit = { sun: 3, moon: 12, mars: 20, mercury: 12, jupiter: 20, venus: 12, saturn: 20, rahu: 2 } as const;
    const off: string[] = [];
    for (const [ut, ...want] of SWISS_LONGITUDES) {
      const p = calculatePlanetaryPositions(new Date(ut));
      (Object.keys(limit) as (keyof typeof limit)[]).forEach((g, i) => {
        const arcsec = Math.abs(((p[g] - want[i] + 540) % 360) - 180) * 3600;
        if (arcsec > limit[g]) off.push(`${ut} ${g} ${arcsec.toFixed(1)}"`);
      });
    }
    expect(off).toEqual([]);
  });
});
