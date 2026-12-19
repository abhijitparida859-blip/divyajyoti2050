import { describe, it, expect } from 'vitest';
import { calculateOdiaCalendarDay, getRecommendedPanjikaForState } from '../core/panjika/odia_calendar_engine';
import { getRepresentativeLocationForState } from '../core/geo/mobileLocationService';

/** Days the temples / state holiday lists kept. */
const KEPT: [string, string, string[]][] = [
  ['Tamil Nadu', 'karthigai_deepam', ['2019-12-10', '2023-11-26', '2024-12-13', '2025-12-03', '2026-11-24']],
  ['Tamil Nadu', 'masi_magam', ['2020-03-08', '2021-02-27', '2022-02-17', '2024-02-24', '2025-03-12', '2026-03-02']],
  ['Tamil Nadu', 'panguni_uthiram', ['2021-03-28', '2022-03-18', '2023-04-05', '2024-03-25', '2025-04-11', '2026-04-01']],
  ['Tamil Nadu', 'vaikasi_visakam', ['2013-05-24', '2021-05-25', '2023-06-02', '2024-05-22', '2025-06-09', '2026-05-30']],
  ['Tamil Nadu', 'aadi_krithigai', ['2023-08-09', '2026-08-07']],
  ['Tamil Nadu', 'aadi_amavasai', ['2023-08-16', '2026-08-12']],
  ['Tamil Nadu', 'arudra_darshan', ['2026-01-03']],
  ['Tamil Nadu', 'varalakshmi_vratam', ['2025-08-08', '2026-08-21']],
  ['Kerala', 'attukal_pongala', ['2022-02-17', '2024-02-25', '2025-03-13', '2026-03-03']],
  ['Kerala', 'thrissur_pooram', ['2019-05-13', '2023-04-30', '2024-04-19', '2025-05-06', '2026-04-26', '2027-04-17']],
  ['Kerala', 'thiruvonam', ['2022-09-08', '2023-08-29', '2024-09-15', '2025-09-05', '2026-08-26']],
  ['Kerala', 'first_onam', ['2024-09-14', '2026-08-25']],
  ['Kerala', 'sree_narayana_guru_jayanti', ['2022-09-10', '2023-08-31', '2024-08-20', '2025-09-07', '2026-08-28', '2027-09-15']],
];

const has = (state: string, id: string, d: Date): boolean => {
  const loc = getRepresentativeLocationForState(state);
  return calculateOdiaCalendarDay(d, loc.lat, loc.lon, getRecommendedPanjikaForState(state), state).festivals.some((f) => f.id === id);
};

describe('star festivals of Tamil Nadu and Kerala', () => {
  it('fall on the day that was kept, and on no other day near it', () => {
    const wrong: string[] = [];
    for (const [state, id, days] of KEPT) {
      for (const iso of days) {
        const [y, m, d] = iso.split('-').map(Number);
        // The same star (or Amavasya, or Friday) comes again 7 and 26–30 days away.
        for (const o of [0, -1, 1, -7, 7, -30, -29, -28, -27, -26, 26, 27, 28, 29, 30]) {
          if (has(state, id, new Date(y, m - 1, d + o, 12)) !== (o === 0)) wrong.push(`${id} ${iso} ${o}`);
        }
      }
    }
    expect(wrong).toEqual([]);
  }, 120000);

  it('come exactly once in far years too', () => {
    const count = (state: string, id: string, from: Date, days: number): number => {
      let n = 0;
      for (let i = 0; i < days; i++) if (has(state, id, new Date(from.getFullYear(), from.getMonth(), from.getDate() + i, 12))) n++;
      return n;
    };
    expect(count('Tamil Nadu', 'aadi_amavasai', new Date(2050, 6, 12), 40)).toBe(1);
    expect(count('Kerala', 'karkidaka_vavu', new Date(2080, 6, 12), 40)).toBe(1);
    for (const y of [2024, 2025, 2026, 2100]) {
      expect([y, count('Punjab', 'hola_mohalla', new Date(y, 1, 25), 40)]).toEqual([y, 1]);
    }
    for (const y of [2050, 2100, 2120, 2150]) {
      expect([y, count('Kerala', 'thiruvonam', new Date(y, 7, 14), 38)]).toEqual([y, 1]);
      expect([y, count('Tamil Nadu', 'karthigai_deepam', new Date(y, 10, 12), 38)]).toEqual([y, 1]);
      expect([y, count('Tamil Nadu', 'varalakshmi_vratam', new Date(y, 6, 20), 50)]).toEqual([y, 1]);
    }
  }, 120000);
});
