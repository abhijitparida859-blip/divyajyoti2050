import { describe, it, expect } from 'vitest';
import {
  resolveBirthTzOffset,
  guessBirthZone,
  zoneOffsetHoursForLocal,
  zoneStandardOffsetHours,
  BIRTH_ZONES,
} from '../core/geo/birthTimeZone';
import { calculateBirthChart, parseDateTimeWithTimezone } from '../core/jataka/kundali_engine';

const india = { timezone: 5.5 };

describe('birth time zone', () => {
  it('reads Indian War Time (UTC+6:30, 1941-45) from the tz database', () => {
    expect(resolveBirthTzOffset(india, '1941-09-30', '10:00:00')).toBe(5.5);
    expect(resolveBirthTzOffset(india, '1941-12-01', '10:00:00')).toBe(6.5);
    expect(resolveBirthTzOffset(india, '1942-06-01', '10:00:00')).toBe(5.5);
    expect(resolveBirthTzOffset(india, '1943-06-01', '10:00:00')).toBe(6.5);
    expect(resolveBirthTzOffset(india, '1945-10-16', '10:00:00')).toBe(5.5);
    expect(resolveBirthTzOffset(india, '1931-10-15', '01:15:00')).toBe(5.5);
    expect(resolveBirthTzOffset(india, '1905-03-08', '21:30:00')).toBe(5.5);
    expect(resolveBirthTzOffset(india, '1990-05-17', '07:45:00')).toBe(5.5);
  });

  it('applies summer time abroad on the birth date', () => {
    const ny = { timezone: -5, tzName: 'America/New_York' };
    expect(resolveBirthTzOffset(ny, '1985-07-04', '14:30:00')).toBe(-4);
    expect(resolveBirthTzOffset(ny, '1985-01-04', '14:30:00')).toBe(-5);
    const lon = { timezone: 0, tzName: 'Europe/London' };
    expect(resolveBirthTzOffset(lon, '2010-12-21', '09:00:00')).toBe(0);
    expect(resolveBirthTzOffset(lon, '2010-06-21', '09:00:00')).toBe(1);
    expect(resolveBirthTzOffset({ timezone: 10, tzName: 'Australia/Sydney' }, '1995-02-10', '22:40:00')).toBe(11);
    expect(zoneOffsetHoursForLocal('Asia/Kathmandu', '1980-01-01', '12:00')).toBe(5.5);
    expect(zoneOffsetHoursForLocal('Asia/Kathmandu', '1990-01-01', '12:00')).toBe(5.75);
    expect(zoneStandardOffsetHours('America/Chicago')).toBe(-6);
  });

  it('a London-born chart (offset 0) is no longer read as IST', () => {
    expect(resolveBirthTzOffset({ timezone: 0 }, '2010-12-21', '09:00:00')).toBe(0);
  });

  it('guesses the zone of a point', () => {
    expect(guessBirthZone(20.29, 85.82)).toBe('Asia/Kolkata');
    expect(guessBirthZone(40.71, -74.0)).toBe('America/New_York');
    expect(guessBirthZone(37.77, -122.42)).toBe('America/Los_Angeles');
    expect(guessBirthZone(41.88, -87.63)).toBe('America/Chicago');
    expect(guessBirthZone(43.65, -79.38)).toBe('America/Toronto');
    expect(guessBirthZone(51.51, -0.13)).toBe('Europe/London');
    expect(guessBirthZone(-33.87, 151.21)).toBe('Australia/Sydney');
    expect(guessBirthZone(25.2, 55.27)).toBe('Asia/Dubai');
    expect(guessBirthZone(1.35, 103.82)).toBe('Asia/Singapore');
    for (const z of BIRTH_ZONES) {
      expect(z.en && z.hi && z.or).toBeTruthy();
      expect(zoneOffsetHoursForLocal(z.id, '2020-01-15', '12:00')).not.toBeNull();
    }
  });

  it('war time moves the Lagna by about an hour of sky', () => {
    const tz = resolveBirthTzOffset(india, '1943-06-01', '10:00:00');
    const right = calculateBirthChart('A', parseDateTimeWithTimezone('1943-06-01', '10:00:00', tz), 20.2961, 85.8245, 'Bhubaneswar', 'male', tz);
    const old = calculateBirthChart('A', parseDateTimeWithTimezone('1943-06-01', '10:00:00', 5.5), 20.2961, 85.8245, 'Bhubaneswar', 'male', 5.5);
    const diff = Math.abs(((right.ascendantDegree - old.ascendantDegree + 540) % 360) - 180);
    expect(diff).toBeGreaterThan(8);
  });
});
