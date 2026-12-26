// Good days against the printed lists of the states (fixtures/publishedStateLists.ts).
import { describe, expect, it } from 'vitest';
import { civilDate } from '../core/astronomy/istTime';
import { ceremonyWindow, findPersonalMuhurtas } from '../core/muhurta/muhurta_finder_engine';
import { calculateMonthMuhurtas } from '../core/panjika/odia_calendar_engine';
import type { SamskaraKind } from '../core/panjika/samskaraMuhurta';
import { BHOOMI_2027, ODIA_WEDDINGS, ODIA_WEDDINGS_2027, TAMIL_WEDDINGS, WEDDINGS_2027 } from './fixtures/publishedStateLists';

const PLACE = {
  'Tamil Nadu': [13.0827, 80.2707], Telangana: [17.385, 78.4867], 'West Bengal': [22.5726, 88.3639], Gujarat: [23.0225, 72.5714],
  Delhi: [28.6139, 77.209], Kerala: [8.5241, 76.9366], Odisha: [19.8135, 85.8312],
} as const;
type State = keyof typeof PLACE;

/** Days of one kind in a year as "MM-DD". */
function daysOf(kind: SamskaraKind, year: number, state: State): string[] {
  const [lat, lon] = PLACE[state];
  const out: string[] = [];
  for (let d = new Date(Date.UTC(year, 0, 1)); d.getUTCFullYear() === year; d = new Date(d.getTime() + 86400000)) {
    if (ceremonyWindow(kind, { year, month: d.getUTCMonth(), day: d.getUTCDate() }, d.getUTCDay(), lat, lon)) out.push(d.toISOString().slice(5, 10));
  }
  return out;
}
const common = (ours: string[], list: string) => ours.filter((d) => list.split(' ').includes(d)).length;

describe('Wedding days of the states', () => {
  it('Tamil Nadu follows the Tamil almanacs, also in a year the rule was not made from', () => {
    for (const [year, atLeast] of [[2024, 0.88], [2026, 0.92], [2027, 0.92]] as const) {
      const list = TAMIL_WEDDINGS[year];
      const ours = daysOf('vivaha', year, 'Tamil Nadu');
      const hit = common(ours, list);
      expect(hit / list.split(' ').length, `${year} found`).toBeGreaterThanOrEqual(atLeast);
      expect(hit / ours.length, `${year} right`).toBeGreaterThanOrEqual(0.7);
    }
  });

  it('Odisha follows the Odia almanacs', () => {
    for (const [year, atLeast] of [[2024, 1], [2025, 0.92], [2026, 0.95]] as const) {
      const list = ODIA_WEDDINGS[year];
      const ours = daysOf('vivaha', year, 'Odisha');
      expect(common(ours, list) / list.split(' ').length, `${year}`).toBeGreaterThanOrEqual(atLeast);
      expect(ours.filter((d) => d > '10-01' && d < '11-16'), 'none with the Sun in Tula').toEqual([]);
    }
    // 2027: every day on which three lists agree, and four of five of ours are in one of them
    const lists = Object.values(ODIA_WEDDINGS_2027).map((l) => l.split(' '));
    const ours = daysOf('vivaha', 2027, 'Odisha');
    const agreed = lists[0].filter((d) => lists.every((l) => l.includes(d)));
    expect(agreed.length).toBe(29);
    expect(agreed.filter((d) => !ours.includes(d))).toEqual([]);
    expect(ours.filter((d) => lists.some((l) => l.includes(d))).length / ours.length).toBeGreaterThan(0.8);
  });

  it('after Dev Uthani weddings begin although the Sun is still in Tula', () => {
    const delhi2027 = daysOf('vivaha', 2027, 'Delhi');
    for (const d of ['11-10', '11-11', '11-15']) expect(delhi2027).toContain(d);
    const delhi2024 = daysOf('vivaha', 2024, 'Delhi');
    for (const d of ['11-12', '11-13']) expect(delhi2024).toContain(d);
    // Not before it, and none in October
    expect(delhi2027.filter((d) => d > '07-14' && d < '11-10')).toEqual([]);
    expect(delhi2024.filter((d) => d > '07-17' && d < '11-12')).toEqual([]);
  });

  it('most days of the Telugu, Bengali and Gujarati lists of 2027 are here', () => {
    for (const state of ['Telangana', 'West Bengal', 'Gujarat'] as const) {
      const list = WEDDINGS_2027[state];
      expect(common(daysOf('vivaha', 2027, state), list) / list.split(' ').length, state).toBeGreaterThan(0.8);
    }
  });

  it('Kerala has no housewarming in Kumbham', () => {
    const kerala = daysOf('gruhapravesha', 2027, 'Kerala').filter((d) => d > '02-13' && d < '03-15');
    const delhi = daysOf('gruhapravesha', 2027, 'Delhi').filter((d) => d > '02-13' && d < '03-15');
    expect(delhi.length).toBeGreaterThan(0);
    expect(kerala).toEqual([]);
  });

  it('Odisha and Tamil Nadu have none with the Sun in Dhanu (Margazhi)', () => {
    const inDhanu = (d: string) => d > '12-16' || d < '01-14';
    for (const state of ['Odisha', 'Tamil Nadu'] as const) {
      expect([...daysOf('gruhapravesha', 2026, state), ...daysOf('gruhapravesha', 2027, state)].filter(inDhanu), state).toEqual([]);
    }
    expect(daysOf('gruhapravesha', 2026, 'Delhi').filter(inDhanu)).toContain('12-30');
  });
});

describe('Bhoomi Puja', () => {
  it('names no day outside the published list of 2027 and holds most of the shorter one', () => {
    const ours = daysOf('bhoomipuja', 2027, 'Delhi');
    expect(common(ours, BHOOMI_2027.long)).toBe(ours.length);
    expect(common(ours, BHOOMI_2027.short)).toBeGreaterThanOrEqual(15);
  });
});

describe('The two good-day lists of the Calendar page', () => {
  it('the finder without a birth star names exactly the days of the month list', () => {
    const pairs = [['vivaha', 'vivaha'], ['griha_pravesh', 'gruhapravesha'], ['vehicle', 'vahana'], ['property', 'sampatti'], ['bhoomi_puja', 'bhoomipuja'], ['business', 'vyavasaya'], ['naming', 'namakarana']] as const;
    for (const state of ['Odisha', 'Tamil Nadu'] as const) {
      const [lat, lon] = PLACE[state];
      const months = [3, 4, 5].flatMap((m) => calculateMonthMuhurtas(2027, m, lat, lon, state === 'Odisha' ? 'kohinoor' : 'tamil_vakya', undefined, state));
      for (const [event, type] of pairs) {
        const found = findPersonalMuhurtas({ eventType: event, startDate: civilDate(2027, 3, 1), scanDays: 91, lat, lon }).candidates.map((c) => c.dateStr);
        expect(found, `${state} ${event}`).toEqual(months.filter((m) => m.type === type).map((m) => m.dateStr));
      }
    }
  });
});
