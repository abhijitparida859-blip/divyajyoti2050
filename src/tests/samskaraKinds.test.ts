import { describe, expect, it } from 'vitest';
import { calculateMonthMuhurtas, type ShubhaMuhurta } from '../core/panjika/odia_calendar_engine';
import { findPersonalMuhurtas } from '../core/muhurta/muhurta_finder_engine';
import { searchTools } from '../core/search/appSearch';
import { civilDate } from '../core/astronomy/istTime';
import { CEREMONY_SAMPLES, PROPERTY_2026, PROPERTY_2027, VEHICLE_2026, VEHICLE_2027 } from './fixtures/publishedMuhurtas';

const DELHI = { lat: 28.6356, lon: 77.2244 };
const minutes = (s: string): number => {
  const [, h, m, ap] = s.match(/(\d+):(\d+) ([AP]M)/)!;
  return (Number(h) % 12) * 60 + Number(m) + (ap === 'PM' ? 720 : 0);
};
const years = new Map<number, ShubhaMuhurta[]>();
const yearOf = (y: number): ShubhaMuhurta[] => {
  if (!years.has(y)) years.set(y, Array.from({ length: 12 }, (_, m) => calculateMonthMuhurtas(y, m, DELHI.lat, DELHI.lon, 'drik_panchang', undefined, 'Delhi')).flat());
  return years.get(y)!;
};
/** "month/day" → entry */
const daysOf = (y: number, type: ShubhaMuhurta['type']) =>
  new Map(yearOf(y).filter((m) => m.type === type).map((m) => [m.dateStr.split('-').slice(1).map(Number).join('/'), m]));
const publishedDays = (text: string): Set<string> => new Set(text.match(/\b\d{1,2}\/\d{1,2}\b/g));

describe('Days to buy a vehicle or property, against the published years', () => {
  const lists = [
    ['vahana', 2026, VEHICLE_2026],
    ['vahana', 2027, VEHICLE_2027],
    ['sampatti', 2026, PROPERTY_2026],
    ['sampatti', 2027, PROPERTY_2027],
  ] as const;
  for (const [type, year, text] of lists) {
    it(`${type} ${year}: no day outside the list, and most of the list`, () => {
      const published = publishedDays(text);
      const ours = [...daysOf(year, type).keys()];
      expect(published.size).toBeGreaterThan(60);
      expect(ours.filter((d) => !published.has(d))).toEqual([]);
      // The rest of the list is after sunset or shorter than 45 minutes: not shown.
      expect(ours.length).toBeGreaterThan(published.size * 0.75);
    });
  }
});

describe('Mundan, Karnavedha and naming, against single published days', () => {
  for (const kind of ['mundana', 'karnavedha', 'namakarana'] as const) {
    for (const [year, days] of Object.entries(CEREMONY_SAMPLES[kind])) {
      it(`${kind} ${year}`, () => {
        const ours = daysOf(Number(year), kind);
        for (const [day, text] of Object.entries(days)) {
          const windows = text ? text.split('; ').map((w) => w.split('-').map(minutes)) : [];
          const total = windows.reduce((n, [a, b]) => n + b - a, 0);
          const mine = ours.get(day);
          if (!mine) {
            expect(total, `${day} is missing`).toBeLessThan(35);
            continue;
          }
          expect(total, `${day} is not a published day`).toBeGreaterThan(0);
          const start = minutes(mine.timeWindowEn!.split(' – ')[0]);
          expect(windows.some(([a, b]) => start >= a - 6 && start < b), `${day} starts ${mine.timeWindowEn}`).toBe(true);
        }
      });
    }
  }
});

describe('Where the new kinds are found', () => {
  it('names in three languages and times in the day, at another place too', () => {
    const puri = Array.from({ length: 12 }, (_, m) => calculateMonthMuhurtas(2026, m, 19.8135, 85.8312, 'kohinoor', undefined, 'Odisha')).flat();
    const kinds = puri.filter((m) => ['vahana', 'sampatti', 'mundana', 'karnavedha', 'namakarana'].includes(m.type));
    expect(new Set(kinds.map((m) => m.type)).size).toBe(5);
    for (const m of kinds) {
      expect(m.typeOr).toMatch(/[\u0B00-\u0B7F]/);
      expect(m.typeHi).toMatch(/[\u0900-\u097F]/);
      const [from, to] = m.timeWindowEn!.split(' – ').map(minutes);
      expect(from, m.dateStr).toBeGreaterThan(290);
      expect(to, m.dateStr).toBeLessThan(1150);
      expect(to, m.dateStr).toBeGreaterThan(from);
    }
  });

  it('the finder for the own Rashi only offers days of the same lists', () => {
    const pairs = [['vehicle', 'vahana'], ['property', 'sampatti'], ['naming', 'namakarana'], ['bhoomi_puja', 'bhoomipuja']] as const;
    for (const [event, type] of pairs) {
      const listed = new Set(yearOf(2026).filter((m) => m.type === type).map((m) => m.dateStr));
      const found = findPersonalMuhurtas({ eventType: event, startDate: civilDate(2026, 0, 1), scanDays: 360, ...DELHI }).candidates;
      expect(found.length, event).toBeGreaterThan(3);
      expect(found.filter((c) => !listed.has(c.dateStr)).map((c) => c.dateStr), event).toEqual([]);
      for (const c of found) expect(c.shuddhiTag.en).not.toMatch(/Rahu-Free|Guru-Shukra/);
    }
  });

  it('search knows them', () => {
    for (const q of ['mundan', 'karnavedh', 'मुंडन', 'registry', 'gaadi']) {
      expect(searchTools(q).some((t) => t.id === 'ceremony'), q).toBe(true);
    }
  });
});
