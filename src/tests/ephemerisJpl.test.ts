import { describe, expect, it } from 'vitest';
import { calculateLunarNodesSidereal, calculateSiderealLongitudes } from '../core/astronomy/ephemeris';
import { getLahiriAyanamsha } from '../core/astronomy/ayanamsha';
import { JPL_TRUE_NODE_TROPICAL, parseTrueNodeSeries } from './fixtures/jplTrueNode';
import { findSignChange, type GrahaField } from '../core/astronomy/grahaGochar';
import { getCalibratedEphemerisJulianDay, getJulianCenturies } from '../core/astronomy/julian';
import { JPL_JUPITER_LON, JPL_SATURN_LON, JPL_START_UTC_MS, JPL_STEP_DAYS, parseJplSeries } from './fixtures/jplHorizonsGuruShani';
import { JPL_INNER_START_UTC_MS, JPL_INNER_STEP_DAYS, JPL_MARS_LON, JPL_MERCURY_LON, JPL_VENUS_LON } from './fixtures/jplHorizonsInnerGrahas';
import { JPL_JUPITER_INGRESS_1990_2080, JPL_SATURN_INGRESS_1990_2080, parseIngressList } from './fixtures/jplGuruShaniIngress';

const rad = Math.PI / 180;

/** Nutation in longitude (Meeus low precision), to take the JPL true-of-date value back to mean-of-date. */
function nutationLonDeg(date: Date): number {
  const T = getJulianCenturies(getCalibratedEphemerisJulianDay(date));
  const om = (125.04452 - 1934.136261 * T) * rad;
  const L = (280.4665 + 36000.7698 * T) * rad;
  const Lp = (218.3165 + 481267.8813 * T) * rad;
  return (-17.2 * Math.sin(om) - 1.32 * Math.sin(2 * L) - 0.23 * Math.sin(2 * Lp) + 0.21 * Math.sin(2 * om)) / 3600;
}
const wrap = (d: number) => ((((d + 180) % 360) + 360) % 360) - 180;

function errors(key: 'mercury' | 'venus' | 'mars' | 'jupiter' | 'saturn', series: string, startMs: number, stepDays: number) {
  const d = parseJplSeries(series).map((lon, i) => {
    const date = new Date(startMs + i * stepDays * 86400000);
    const p = calculateSiderealLongitudes(date);
    // tropical (mean equinox of date) = sidereal + ayanamsha; JPL is true-of-date → remove nutation
    return wrap(p[key] + p.ayanamsa - (lon - nutationLonDeg(date)));
  });
  return { n: d.length, rms: Math.sqrt(d.reduce((s, x) => s + x * x, 0) / d.length), max: Math.max(...d.map(Math.abs)) };
}

describe('Ephemeris against NASA/JPL Horizons, 1900–2150 (apparent geocentric longitude)', () => {
  it.each<[string, 'mercury' | 'venus' | 'mars' | 'jupiter' | 'saturn', string, number, number, number, number]>([
    // [label, graha, series, start, step days, rms limit °, max limit °]
    ['Guru (Jupiter)', 'jupiter', JPL_JUPITER_LON, JPL_START_UTC_MS, JPL_STEP_DAYS, 0.004, 0.012],
    ['Shani (Saturn)', 'saturn', JPL_SATURN_LON, JPL_START_UTC_MS, JPL_STEP_DAYS, 0.004, 0.012],
    ['Budha (Mercury)', 'mercury', JPL_MERCURY_LON, JPL_INNER_START_UTC_MS, JPL_INNER_STEP_DAYS, 0.008, 0.02],
    ['Shukra (Venus)', 'venus', JPL_VENUS_LON, JPL_INNER_START_UTC_MS, JPL_INNER_STEP_DAYS, 0.012, 0.04],
    ['Mangala (Mars)', 'mars', JPL_MARS_LON, JPL_INNER_START_UTC_MS, JPL_INNER_STEP_DAYS, 0.015, 0.05],
  ])('%s', (_label, key, series, start, step, rmsLimit, maxLimit) => {
    const e = errors(key, series, start, step);
    expect(e.n).toBeGreaterThan(250);
    expect(e.rms).toBeLessThan(rmsLimit);
    expect(e.max).toBeLessThan(maxLimit);
  });
});

describe('Spashta (true) Rahu against the osculating node from NASA/JPL DE441, 1900–2150', () => {
  it('stays within 0.03° (0.006° rms) of JPL over 399 dates', () => {
    const ref = parseTrueNodeSeries(JPL_TRUE_NODE_TROPICAL);
    expect(ref.length).toBeGreaterThan(390);
    // JPL's JD is TDB; this date is close enough (ΔT is ~1 min — the node moves 0.00004° in that time)
    const toDate = (jd: number) => new Date((jd - 2440587.5) * 86400000);
    const d = ref.map(({ jd, lon }) => {
      const date = toDate(jd);
      const tropical = calculateLunarNodesSidereal(date).trueRahu + getLahiriAyanamsha(getCalibratedEphemerisJulianDay(date));
      return wrap(tropical - lon);
    });
    const rms = Math.sqrt(d.reduce((s, x) => s + x * x, 0) / d.length);
    expect(rms).toBeLessThan(0.006);
    expect(Math.max(...d.map(Math.abs))).toBeLessThan(0.03);
    // and it really is a different point from Madhyam Rahu (up to ~1.7° apart)
    const gaps = ref.map(({ jd }) => {
      const n = calculateLunarNodesSidereal(toDate(jd));
      return Math.abs(wrap(n.trueRahu - n.meanRahu));
    });
    expect(Math.max(...gaps)).toBeGreaterThan(1.2);
    expect(Math.max(...gaps)).toBeLessThan(2.1);
  });
});

describe('Guru and Shani Rashi changes 1990–2080 match the NASA/JPL moments', () => {
  const IST_MS = 5.5 * 3600000;
  const istDay = (d: Date) => Math.floor((d.getTime() + IST_MS) / 86400000);

  it.each<[string, GrahaField, string, number]>([
    // [label, graha, JPL list, max hours off]
    ['Guru', 'jupiter', JPL_JUPITER_INGRESS_1990_2080, 4],
    ['Shani', 'saturn', JPL_SATURN_INGRESS_1990_2080, 4],
  ])('%s', (_label, field, list, maxHours) => {
    const events = parseIngressList(list);
    expect(events.length).toBeGreaterThan(70);
    let sameIstDate = 0;
    const offs: number[] = [];
    events.forEach((ev, i) => {
      const prev = i > 0 ? events[i - 1].at.getTime() : -Infinity;
      let found = findSignChange(field, new Date(Math.max(prev + 3600000, ev.at.getTime() - 10 * 86400000)), 1);
      // A retrograde loop near a boundary gives several crossings close together: take the one into this Rashi.
      for (let k = 0; k < 4 && found && found.toRashi !== ev.toRashi; k++) found = findSignChange(field, new Date(found.at.getTime() + 60000), 1);
      expect(found, ev.at.toISOString()).not.toBeNull();
      expect(found!.toRashi).toBe(ev.toRashi);
      const hours = Math.abs(found!.at.getTime() - ev.at.getTime()) / 3600000;
      expect(hours, ev.at.toISOString()).toBeLessThan(maxHours);
      offs.push(hours);
      if (istDay(found!.at) === istDay(ev.at)) sameIstDate++;
    });
    offs.sort((a, b) => a - b);
    expect(offs[Math.floor(offs.length / 2)]).toBeLessThan(0.75); // median under 45 minutes
    expect(sameIstDate / events.length).toBeGreaterThan(0.96);
  });
});
