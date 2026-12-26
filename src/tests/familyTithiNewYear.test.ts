// A Tithi of December or January moves over 31 December: the civil year then holds two such days, or none.
// Before (found 26 Dec 2026) the engine read one civil year from 1 January and took the "nearest" day of the
// same month in it: birthdays of quite different Tithis all came out on 1 January 2026.
import { beforeEach, describe, expect, it } from 'vitest';
import { vedicTithiAnniversaries } from '../core/panjika/tithiAnniversaryEngine';
import { isTithiYaadKnown, nextTithiYaad, tithiYaadForYear, type TithiYaadEntry } from '../core/family/tithiYaad';
import { calculateOdiaCalendarDay } from '../core/panjika/odia_calendar_engine';
import { civilDate } from '../core/astronomy/istTime';

const CUTTACK = { lat: 20.46, lon: 85.88, editionId: 'kohinoor', stateEn: 'Odisha', name: { or: '', hi: '', en: 'Cuttack' } };
const DELHI = { lat: 28.61, lon: 77.2, editionId: 'drik_panchang', stateEn: 'Delhi', name: { or: '', hi: '', en: 'Delhi' } };
const entry = (sourceDateStr: string, kind: TithiYaadEntry['kind'] = 'janmatithi'): TithiYaadEntry => ({ id: sourceDateStr, name: 'x', kind, sourceDateStr, remind: true });
const tithiOn = (key: string, p: typeof CUTTACK) => {
  const [y, m, d] = key.split('-').map(Number);
  return calculateOdiaCalendarDay(civilDate(y, m - 1, d), p.lat, p.lon, p.editionId, p.stateEn).tithiNumber;
};

beforeEach(() => {
  const map = new Map<string, string>();
  (globalThis as { localStorage?: unknown }).localStorage = {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, String(v)),
    removeItem: (k: string) => void map.delete(k),
  };
});

describe('family Tithi round the New Year', () => {
  it.each([
    ['1990-12-12', CUTTACK],
    ['1990-12-22', CUTTACK],
    ['1979-12-19', DELHI],
    ['1970-01-06', DELHI],
  ] as const)('%s keeps its own Tithi every time, once in a lunar year', (src, place) => {
    const days: string[] = [];
    for (let year = 2025; year <= 2030; year++) days.push(...tithiYaadForYear([entry(src)], year, place).map((x) => x.day.date));
    const want = tithiOn(src, place);
    // At sunrise, or (a Tithi that touches no sunrise) it begins on that day
    for (const d of days) expect([want, want === 1 ? 30 : want - 1], d).toContain(tithiOn(d, place));
    days.slice(1).forEach((d, i) => {
      const gap = (Date.parse(d) - Date.parse(days[i])) / 86400000;
      expect(gap, `${days[i]} → ${d}`).toBeGreaterThan(352);
      expect(gap, `${days[i]} → ${d}`).toBeLessThan(387);
    });
  });

  it('a year without the day says so, and the next day is looked for in the year after', () => {
    const none = [2026, 2027, 2028, 2029, 2030, 2031].filter(
      (targetYear) => vedicTithiAnniversaries({ mode: 'janmatithi', sourceDateStr: '1990-12-16', targetYear, ...CUTTACK }).length === 0
    );
    expect(none.length).toBeGreaterThan(0);
    const today = `${none[0]}-01-15`;
    const e = entry('1990-12-16');
    expect(isTithiYaadKnown(e, today, CUTTACK)).toBe(false);
    const n = nextTithiYaad(e, today, CUTTACK);
    expect(n?.date.slice(0, 4)).toBe(String(none[0] + 1));
    expect(isTithiYaadKnown(e, today, CUTTACK)).toBe(true);
  });
});
