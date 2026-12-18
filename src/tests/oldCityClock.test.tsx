import { describe, it, expect, beforeEach } from 'vitest';
import { readFileSync } from 'node:fs';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  oldCityClockFor,
  resolveBirthTzOffset,
  BOMBAY_TIME_HOURS,
  CALCUTTA_TIME_HOURS,
} from '../core/geo/birthTimeZone';
import { calculateBirthChart, parseDateTimeWithTimezone } from '../core/jataka/kundali_engine';
import { BirthClockChoice } from '../components/jataka/BirthClockChoice';
import { loadLastKundali, saveLastKundali, LAST_KUNDALI_KEY } from '../core/jataka/lastKundali';

const mumbai = { latitude: 18.9388, longitude: 72.8354, timezone: 5.5 };
const thane = { latitude: 19.2183, longitude: 72.9781, timezone: 5.5 };
const pune = { latitude: 18.5204, longitude: 73.8567, timezone: 5.5 };
const kolkata = { latitude: 22.5726, longitude: 88.3639, timezone: 5.5 };
const howrah = { latitude: 22.5958, longitude: 88.2636, timezone: 5.5 };
const bhubaneswar = { latitude: 20.2961, longitude: 85.8245, timezone: 5.5 };

const src = (p: string) => readFileSync(p, 'utf8').replace(/\r\n/g, '\n');

describe('old city clocks (Bombay Time / Calcutta Time)', () => {
  it('has the published offsets', () => {
    expect(BOMBAY_TIME_HOURS * 60).toBeCloseTo(4 * 60 + 51, 6);
    expect(CALCUTTA_TIME_HOURS * 3600).toBeCloseTo(5 * 3600 + 53 * 60 + 20, 6);
  });

  it('applies in the city and near suburbs only', () => {
    expect(oldCityClockFor(mumbai, '1950-03-15')?.city).toBe('bombay');
    expect(oldCityClockFor(thane, '1950-03-15')?.city).toBe('bombay');
    expect(oldCityClockFor(pune, '1950-03-15')).toBeNull();
    expect(oldCityClockFor(kolkata, '1935-07-01')?.city).toBe('calcutta');
    expect(oldCityClockFor(howrah, '1935-07-01')?.city).toBe('calcutta');
    expect(oldCityClockFor(bhubaneswar, '1935-07-01')).toBeNull();
    expect(oldCityClockFor({ ...mumbai, tzName: 'Europe/London', timezone: 0 }, '1950-03-15')).toBeNull();
  });

  it('follows the dates: city clock first, then one year asked with IST first, then nothing', () => {
    expect(oldCityClockFor(mumbai, '1905-01-01')?.defaultClock).toBe('local');
    expect(oldCityClockFor(mumbai, '1954-12-31')?.defaultClock).toBe('local');
    expect(oldCityClockFor(mumbai, '1955-06-01')?.defaultClock).toBe('ist');
    expect(oldCityClockFor(mumbai, '1956-01-01')).toBeNull();
    expect(oldCityClockFor(kolkata, '1947-12-31')?.defaultClock).toBe('local');
    expect(oldCityClockFor(kolkata, '1948-05-01')?.defaultClock).toBe('ist');
    expect(oldCityClockFor(kolkata, '1949-01-01')).toBeNull();
  });

  it('keeps War Time (UTC+6:30) in 1941-45', () => {
    expect(oldCityClockFor(kolkata, '1943-06-01')).toBeNull();
    expect(resolveBirthTzOffset(kolkata, '1943-06-01', '10:00:00')).toBe(6.5);
    expect(resolveBirthTzOffset(mumbai, '1942-01-10', '10:00:00')).toBe(6.5);
    // The gap between the two War Time windows is back to the city clock.
    expect(resolveBirthTzOffset(mumbai, '1942-07-01', '10:00:00')).toBeCloseTo(BOMBAY_TIME_HOURS, 9);
  });

  it('reads the birth clock with the picked clock', () => {
    expect(resolveBirthTzOffset(mumbai, '1950-03-15', '05:30:00')).toBeCloseTo(BOMBAY_TIME_HOURS, 9);
    expect(resolveBirthTzOffset({ ...mumbai, birthClock: 'ist' }, '1950-03-15', '05:30:00')).toBe(5.5);
    expect(resolveBirthTzOffset(mumbai, '1955-06-01', '05:30:00')).toBe(5.5);
    expect(resolveBirthTzOffset({ ...mumbai, birthClock: 'local' }, '1955-06-01', '05:30:00')).toBeCloseTo(BOMBAY_TIME_HOURS, 9);
    expect(resolveBirthTzOffset(kolkata, '1930-01-10', '21:00:00')).toBeCloseTo(CALCUTTA_TIME_HOURS, 9);
    expect(resolveBirthTzOffset(bhubaneswar, '1930-01-10', '21:00:00')).toBe(5.5);
    expect(resolveBirthTzOffset(mumbai, '1990-05-17', '07:45:00')).toBe(5.5);
  });

  it('moves the birth instant by 39 min (Bombay) and 23 min 20 s (Calcutta)', () => {
    const ist = parseDateTimeWithTimezone('1950-03-15', '05:30:00', 5.5).getTime();
    const bom = parseDateTimeWithTimezone('1950-03-15', '05:30:00', resolveBirthTzOffset(mumbai, '1950-03-15', '05:30:00')).getTime();
    expect((bom - ist) / 1000).toBe(39 * 60);
    expect(new Date(bom).toISOString()).toBe('1950-03-15T00:39:00.000Z');
    const istK = parseDateTimeWithTimezone('1930-01-10', '21:00:00', 5.5).getTime();
    const cal = parseDateTimeWithTimezone('1930-01-10', '21:00:00', resolveBirthTzOffset(kolkata, '1930-01-10', '21:00:00')).getTime();
    expect((istK - cal) / 1000).toBe(23 * 60 + 20);
  });

  it('changes the Lagna by about 10 degrees for a Mumbai morning birth', () => {
    const tz = resolveBirthTzOffset(mumbai, '1950-03-15', '05:30:00');
    const right = calculateBirthChart('A', parseDateTimeWithTimezone('1950-03-15', '05:30:00', tz), mumbai.latitude, mumbai.longitude, 'Mumbai', 'male', tz);
    const old = calculateBirthChart('A', parseDateTimeWithTimezone('1950-03-15', '05:30:00', 5.5), mumbai.latitude, mumbai.longitude, 'Mumbai', 'male', 5.5);
    const diff = Math.abs(((right.ascendantDegree - old.ascendantDegree + 540) % 360) - 180);
    expect(diff).toBeGreaterThan(5);
  });
});

describe('birth clock question', () => {
  const html = (lang: string, place: object, date = '1950-03-15') =>
    renderToStaticMarkup(
      React.createElement(BirthClockChoice, { place, dateStr: date, timeStr: '05:30:00', language: lang, onPick: () => {}, idPrefix: 'jataka' })
    );

  it('shows for Mumbai and Kolkata births of those years, in or / hi / en', () => {
    for (const lang of ['or', 'hi', 'en']) {
      const h = html(lang, mumbai);
      expect(h).toContain('data-testid="jataka-birth-clock"');
      expect(h).toContain('aria-checked="true" data-testid="jataka-birth-clock-local"');
      expect(h).toContain('IST');
    }
    expect(html('en', mumbai)).toContain('Bombay Time');
    expect(html('hi', kolkata, '1930-01-10')).toContain('कलकत्ता टाइम');
    expect(html('or', kolkata, '1930-01-10')).toContain('କଲିକତା ଟାଇମ୍');
    expect(html('en', { ...mumbai, birthClock: 'ist' })).toContain('aria-checked="true" data-testid="jataka-birth-clock-ist"');
  });

  it('shows nothing elsewhere or later', () => {
    expect(html('en', bhubaneswar)).toBe('');
    expect(html('en', mumbai, '1990-05-17')).toBe('');
    expect(html('en', kolkata, '1943-06-01')).toBe('');
  });

  it('sits in the Kundali and Milan birth forms', () => {
    const form = src('src/components/jataka/JatakaInputForm.tsx');
    expect(form).toContain('<BirthClockChoice');
    expect(form).toContain('birthClock: clock');
    const milan = src('src/components/milan/MilanMatchView.tsx');
    expect(milan).toContain('<BirthClockChoice');
    expect(milan).toContain('idPrefix={`milan-${p.who}`}');
    expect(milan).toContain('groom.loc.birthClock');
    const kr = src('src/components/jataka/KundaliRenderer.tsx');
    expect(kr).toContain('selectedLocation.birthClock,');
    expect(kr).toContain('birthClock: selectedLocation.birthClock,');
  });
});

describe('the pick is kept', () => {
  beforeEach(() => {
    const store = new Map<string, string>();
    (globalThis as any).localStorage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
      removeItem: (k: string) => void store.delete(k),
    };
  });

  it('in the last Kundali', () => {
    saveLastKundali({
      nativeName: 'A',
      dob: '1950-03-15',
      tob: '05:30:00',
      gender: 'male',
      locId: 'mumbai',
      locName: 'Mumbai',
      lat: mumbai.latitude,
      lon: mumbai.longitude,
      tz: 5.5,
      birthClock: 'ist',
    });
    expect(loadLastKundali()?.birthClock).toBe('ist');
    localStorage.setItem(LAST_KUNDALI_KEY, JSON.stringify({ dob: '1950-03-15', tob: '05:30', lat: 1, lon: 1, birthClock: 'x' }));
    expect(loadLastKundali()?.birthClock).toBeUndefined();
  });
});
