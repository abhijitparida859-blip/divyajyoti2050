import { describe, it, expect } from 'vitest';
import { getJulianDay, getDeltaTSeconds, getCalibratedEphemerisJulianDay } from '../core/astronomy/julian';
import { calculatePlanetaryPositions } from '../core/astronomy/ephemeris';
import { calculateOdiaCalendarDay, calculateEclipsesForYear } from '../core/panjika/odia_calendar_engine';

describe('Multi-Century Astronomical Accuracy Audit (1900–2150)', () => {
  it('accurately handles 2000 as leap year and 1900 & 2100 as century non-leap years', () => {
    // 2100 is divisible by 100 and NOT by 400 -> Feb 2100 has 28 days (Mar 1 - Feb 28 = 1.0 day)
    const feb28_2100 = getJulianDay(new Date(Date.UTC(2100, 1, 28, 12, 0, 0)));
    const mar01_2100 = getJulianDay(new Date(Date.UTC(2100, 2, 1, 12, 0, 0)));
    expect(mar01_2100 - feb28_2100).toBe(1);

    // 1900 is also a non-leap century year
    const feb28_1900 = getJulianDay(new Date(Date.UTC(1900, 1, 28, 12, 0, 0)));
    const mar01_1900 = getJulianDay(new Date(Date.UTC(1900, 2, 1, 12, 0, 0)));
    expect(mar01_1900 - feb28_1900).toBe(1);

    // 2000 IS a leap year (Mar 1 - Feb 28 = 2.0 days)
    const feb28_2000 = getJulianDay(new Date(Date.UTC(2000, 1, 28, 12, 0, 0)));
    const mar01_2000 = getJulianDay(new Date(Date.UTC(2000, 2, 1, 12, 0, 0)));
    expect(mar01_2000 - feb28_2000).toBe(2);
  });

  it('applies Terrestrial Time (TT = UT + Delta-T): measured to now, Stephenson–Morrison–Hohenkerk 2016 after', () => {
    expect(getDeltaTSeconds(1900)).toBeLessThan(5);
    expect(getDeltaTSeconds(2026.5)).toBeGreaterThan(68);
    expect(getDeltaTSeconds(2026.5)).toBeLessThan(78);
    // IERS: 69.36 s on 1 January 2020, 69.18 s on 1 January 2024 (the older polynomial gave 73.9 s for 2024)
    expect(Math.abs(getDeltaTSeconds(2020) - 69.36)).toBeLessThan(0.15);
    expect(Math.abs(getDeltaTSeconds(2024) - 69.18)).toBeLessThan(0.15);
    expect(getDeltaTSeconds(2150)).toBeGreaterThan(100);
    expect(getDeltaTSeconds(2150)).toBeLessThan(150);

    const d2026 = new Date(Date.UTC(2026, 5, 15, 0, 0, 0));
    const shiftSec2026 = (getCalibratedEphemerisJulianDay(d2026) - getJulianDay(d2026)) * 86400;
    expect(shiftSec2026).toBeGreaterThan(68);
    expect(shiftSec2026).toBeLessThan(78);

    const d2150 = new Date(Date.UTC(2150, 5, 15, 0, 0, 0));
    const shiftSec2150 = (getCalibratedEphemerisJulianDay(d2150) - getJulianDay(d2150)) * 86400;
    expect(shiftSec2150).toBeGreaterThan(100);
    expect(shiftSec2150).toBeLessThan(150);
  });

  it('computes finite, valid 9-graha sidereal positions, eclipses & calendar days across 1900..2150', () => {
    for (const yr of [1900, 1947, 1985, 2000, 2026, 2050, 2085, 2100, 2125, 2150]) {
      const pos = calculatePlanetaryPositions(new Date(Date.UTC(yr, 3, 15, 6, 0, 0)));
      for (const deg of [pos.sun, pos.moon, pos.mars, pos.mercury, pos.jupiter, pos.venus, pos.saturn, pos.rahu, pos.ketu]) {
        expect(Number.isFinite(deg)).toBe(true);
        expect(deg).toBeGreaterThanOrEqual(0);
        expect(deg).toBeLessThan(360);
      }
      const cal = calculateOdiaCalendarDay(new Date(yr, 3, 15), 28.6139, 77.209, 'drik_panchang', 'Delhi');
      expect(cal.tithiTiming.durationStrEn.length).toBeGreaterThan(2);
      expect(cal.nakshatraTiming.durationStrEn.length).toBeGreaterThan(2);
      expect(cal.suryaRashiInfo.rashiEn.length).toBeGreaterThan(2);
      expect(cal.chandraRashiInfo.rashiEn.length).toBeGreaterThan(2);
      const ecl = calculateEclipsesForYear(yr, 28.6139, 77.209);
      expect(ecl.length).toBeGreaterThanOrEqual(2);
    }
  });
});
