import { describe, expect, it } from 'vitest';
import { calculateMonthMuhurtas, type ShubhaMuhurta } from '../core/panjika/odia_calendar_engine';
import { findPersonalMuhurtas } from '../core/muhurta/muhurta_finder_engine';
import { civilDate } from '../core/astronomy/istTime';

// New Delhi 2026, dates published by Drik Panchang (shubh marriage dates / griha pravesh dates). Test data only.
const VIVAHA: Record<number, number[]> = {
  2: [5, 6, 8, 10, 12, 14, 19, 20, 21, 24, 25, 26], 3: [2, 3, 4, 7, 8, 9, 11, 12], 4: [15, 20, 21, 25, 26, 27, 28, 29],
  5: [1, 3, 5, 6, 7, 8, 13, 14], 6: [21, 22, 23, 24, 25, 26, 27, 29], 7: [1, 6, 7, 11], 11: [21, 24, 25, 26], 12: [2, 3, 4, 5, 6, 11, 12],
};
const GRIHA: Record<number, number[]> = {
  2: [6, 11, 19, 20, 21, 25, 26], 3: [4, 5, 6, 9, 13, 14], 4: [20], 5: [4, 8, 13], 6: [24, 26, 27], 7: [1, 2, 6],
  11: [11, 14, 20, 21, 25, 26], 12: [2, 3, 4, 11, 12, 18, 19, 30],
};

describe('Marriage and housewarming days', () => {
  const delhi = Array.from({ length: 12 }, (_, m) => calculateMonthMuhurtas(2026, m, 28.6139, 77.209, 'drik_panchang', undefined, 'Delhi')).flat();
  const compare = (type: ShubhaMuhurta['type'], published: Record<number, number[]>) => {
    const ours = delhi.filter((m) => m.type === type).map((m) => `${m.date.getMonth() + 1}/${m.date.getDate()}`);
    const theirs = Object.entries(published).flatMap(([m, days]) => days.map((d) => `${m}/${d}`));
    return { extra: ours.filter((d) => !theirs.includes(d)), missing: theirs.filter((d) => !ours.includes(d)), all: theirs.length };
  };

  it('weddings: the published season, with at most a few days of difference', () => {
    const r = compare('vivaha', VIVAHA);
    expect(r.all).toBe(59);
    expect(r.missing).toEqual(['3/3', '3/4', '6/25']); // windows shorter than 1¾ hours
    expect(r.extra.length).toBeLessThanOrEqual(5);
    // None in Kharmas, in Chaturmas, in Adhika Jyeshtha or while Shukra / Guru is lost in the Sun's light
    expect(delhi.filter((m) => m.type === 'vivaha' && [0, 7, 8, 9].includes(m.date.getMonth()))).toEqual([]);
  });

  it('housewarming: no day outside the published list', () => {
    const r = compare('gruhapravesha', GRIHA);
    expect(r.extra).toEqual([]);
    // Left out on purpose: only Bhadra or a bad yoga stands with the nakshatra on those days
    expect(r.missing.length).toBeLessThanOrEqual(12);
  });

  it('the shown tithi, nakshatra, Lagna and time belong to the good window', () => {
    for (const m of delhi) {
      expect(m.timeWindowEn, m.id).toMatch(/\d{2}:\d{2} [AP]M – \d{2}:\d{2} [AP]M/);
      expect(m.shubhaLagnaEn, m.id).not.toBe('Unavailable');
    }
    // 2 Dec 2026: Uttara Phalguni only begins at about 8:54 am, so no earlier time may be offered
    const dec2 = delhi.find((m) => m.id === 'vivaha_2026-12-02')!;
    expect(dec2.nakshatraNameEn).toBe('Uttara Phalguni');
    const [h, min, ap] = dec2.timeWindowEn!.match(/(\d{2}):(\d{2}) ([AP]M)/)!.slice(1);
    expect((Number(h) % 12) * 60 + Number(min) + (ap === 'PM' ? 720 : 0)).toBeGreaterThan(8 * 60 + 50);
  });

  it('the finder for the own Rashi only offers days of the same list', () => {
    for (const [event, type] of [['vivaha', 'vivaha'], ['griha_pravesh', 'gruhapravesha']] as const) {
      const listed = new Set(delhi.filter((m) => m.type === type).map((m) => m.dateStr));
      const found = findPersonalMuhurtas({ eventType: event, startDate: civilDate(2026, 0, 1), scanDays: 365, lat: 28.6139, lon: 77.209, natalNakshatraIndex: 3, natalMoonSignIndex: 1, maxResults: 100 });
      expect(found.candidates.length).toBeGreaterThan(5);
      expect(found.candidates.filter((c) => !listed.has(c.dateStr)).map((c) => c.dateStr)).toEqual([]);
    }
  });
});