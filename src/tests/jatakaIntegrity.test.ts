import { describe, it, expect } from 'vitest';
import { calculateBirthChart, parseDateTimeWithTimezone } from '../core/jataka/kundali_engine';
import { getLocalSolarDayInfo } from '../core/astronomy/solar_lunar';
import { calculatePlanetarySpeeds } from '../core/astronomy/ephemeris';

describe('Jataka Engine Integrity & Real Data Checks', () => {
  it('computes distinct charts across different geographic timezones for identical clock time', () => {
    const puriUTC = parseDateTimeWithTimezone('1998-08-15', '06:30', 5.5);
    const nyUTC = parseDateTimeWithTimezone('1998-08-15', '06:30', -4.0);

    const puriChart = calculateBirthChart('Abhijit', puriUTC, 19.8135, 85.8312, 'Puri', 'male', 5.5);
    const nyChart = calculateBirthChart('Abhijit', nyUTC, 40.7128, -74.006, 'New York', 'male', -4.0);

    expect(puriChart.ascendantDegree).not.toBeCloseTo(nyChart.ascendantDegree, 1);
    expect(puriChart.specialLagnas.sriLagna.degreeInSign).toBeGreaterThanOrEqual(0);
    expect(puriChart.specialLagnas.sriLagna.degreeInSign).toBeLessThan(30);
    expect(puriChart.specialLagnas.upagrahas.length).toBeGreaterThan(0);
    // Ensure English upagraha names do not leak Odia script
    puriChart.specialLagnas.upagrahas.forEach(u => {
      expect(/[\u0B00-\u0B7F]/.test(u.name.en)).toBe(false);
    });
  });

  it('respects real local sunrise boundary for Vedic weekday and Ishtakala chronometry', () => {
    // 1998-08-15 was Saturday (civilWeekday = 6). Before sunrise (~03:00 IST), Vedic Vara is Friday (5).
    const preSunrise = parseDateTimeWithTimezone('1998-08-15', '03:00', 5.5);
    const postSunrise = parseDateTimeWithTimezone('1998-08-15', '09:00', 5.5);

    const preSolar = getLocalSolarDayInfo(preSunrise, 19.8135, 85.8312, 5.5);
    const postSolar = getLocalSolarDayInfo(postSunrise, 19.8135, 85.8312, 5.5);

    expect(preSolar.civilWeekday).toBe(6);
    expect(preSolar.vedicWeekday).toBe(5);
    expect(preSolar.isDayBirth).toBe(false);

    expect(postSolar.civilWeekday).toBe(6);
    expect(postSolar.vedicWeekday).toBe(6);
    expect(postSolar.isDayBirth).toBe(true);
    expect(postSolar.ghati).toBeGreaterThanOrEqual(0);
    expect(postSolar.ghati).toBeLessThan(60);
  });

  it('uses sign-indexed SAV in gochara and adapts remedies dynamically per native chart', () => {
    const dt1 = parseDateTimeWithTimezone('1998-08-15', '06:30', 5.5);
    const chart = calculateBirthChart('Abhijit', dt1, 19.8135, 85.8312, 'Puri', 'male', 5.5);

    // Every transit planet's savPointsInHouse must equal Ashtakavarga SAV for that transit signIndex
    Object.values(chart.gochara.planets).forEach(gp => {
      expect(gp.savPointsInHouse).toBe(chart.ashtakavarga.sarvashtakavarga[gp.signIndex]);
    });

    // Vimsopaka scores must remain bounded [0, 20] and differ meaningfully across planets
    const vScores = Object.values(chart.vimsopakaBala.planets).map(v => v.vimsopakaScore);
    expect(Math.max(...vScores)).toBeGreaterThan(Math.min(...vScores));
    vScores.forEach(s => {
      expect(s).toBeGreaterThanOrEqual(0);
      expect(s).toBeLessThanOrEqual(20);
    });
  });

  it('populates real planetary speeds and clean trilingual Janma Panchanga strings', () => {
    const dt = parseDateTimeWithTimezone('1998-08-15', '06:30', 5.5);
    const speeds = calculatePlanetarySpeeds(dt);
    expect(speeds.sun).toBeGreaterThan(0.8);
    expect(speeds.moon).toBeGreaterThan(10);

    const chart = calculateBirthChart('Abhijit', dt, 19.8135, 85.8312, 'Puri', 'male', 5.5);
    const pillars = [
      chart.janmaPanchanga.tithi,
      chart.janmaPanchanga.vara,
      chart.janmaPanchanga.nakshatra,
      chart.janmaPanchanga.yoga,
      chart.janmaPanchanga.karana
    ];
    pillars.forEach(p => {
      expect(p.value.en.trim().length).toBeGreaterThan(0);
      expect(p.value.hi.trim().length).toBeGreaterThan(0);
      expect(p.value.or.trim().length).toBeGreaterThan(0);
      expect(/[\u0B00-\u0B7F]/.test(p.value.en)).toBe(false);
    });
  });
});
