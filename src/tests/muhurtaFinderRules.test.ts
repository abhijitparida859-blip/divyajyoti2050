// What the "for my Rashi" finder may offer: never a time in Bhadra or Rahu Kaal, never a bad Tara or
// Moon for the user, and nothing about a birth star the user has not given.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { civilDate, istInstantFromMinutes } from '../core/astronomy/istTime';
import { findPersonalMuhurtas } from '../core/muhurta/muhurta_finder_engine';
import { calculatePanjika } from '../core/panjika/panjika_engine';

const PURI = { lat: 19.8135, lon: 85.8312 };
const minutes = (t: string) => {
  const [, h, m, ap] = /(\d+):(\d+) (AM|PM)/.exec(t)!;
  return (Number(h) % 12) * 60 + Number(m) + (ap === 'PM' ? 720 : 0);
};

describe('Good days for the own Rashi', () => {
  it('says nothing about Tara or Moon when the birth star is not known', () => {
    const found = findPersonalMuhurtas({ eventType: 'gold', startDate: civilDate(2027, 0, 1), scanDays: 90, ...PURI }).candidates;
    expect(found.length).toBeGreaterThan(3);
    for (const c of found) {
      expect(c.tarabalaGroup).toBeUndefined();
      expect(c.chandrabalaHouse).toBeUndefined();
      expect(c.reasons.en).not.toMatch(/Tara|house/);
      expect(c.reasons.hi).not.toMatch(/तारा|भाव/);
    }
  });

  it('offers no bad Tara and no 4th, 8th or 12th Moon', () => {
    for (const [nak, sign] of [[0, 0], [13, 5], [26, 11]]) {
      const found = findPersonalMuhurtas({ eventType: 'vehicle', startDate: civilDate(2027, 0, 1), scanDays: 120, ...PURI, natalNakshatraIndex: nak, natalMoonSignIndex: sign, maxResults: 60 }).candidates;
      expect(found.length).toBeGreaterThan(2);
      for (const c of found) {
        expect([3, 5, 7]).not.toContain(c.tarabalaGroup);
        expect([4, 8, 12]).not.toContain(c.chandrabalaHouse);
      }
    }
  });

  it('keeps buying, travel and savings out of Bhadra, Rikta Tithis and Rahu Kaal', () => {
    for (const eventType of ['gold', 'travel', 'finance'] as const) {
      const found = findPersonalMuhurtas({ eventType, startDate: civilDate(2026, 11, 1), scanDays: 60, ...PURI, maxResults: 60 }).candidates;
      expect(found.length).toBeGreaterThan(2);
      for (const c of found) {
        const [y, m, d] = c.dateStr.split('-').map(Number);
        const [from, to] = c.auspiciousWindow.split(' – ').map(minutes);
        expect(c.rahuInside, c.dateStr).toBe(false);
        for (const at of [from + 2, to - 2]) {
          const p = calculatePanjika(istInstantFromMinutes({ year: y, month: m - 1, day: d }, at), PURI.lat, PURI.lon);
          expect(p.karana.nameKey, c.dateStr).not.toBe('Vishti');
          expect([4, 9, 14, 19, 24, 29, 30], c.dateStr).not.toContain(p.tithi.number);
        }
      }
    }
  });

  it('prints a drawn card from the page itself, never through a new window', () => {
    const src = readFileSync('src/core/share/mobilePosterShare.ts', 'utf8');
    expect(src).not.toContain('window.open(');
    expect(src).toContain('body[data-dj-print-picture] > *:not(');
  });
});
