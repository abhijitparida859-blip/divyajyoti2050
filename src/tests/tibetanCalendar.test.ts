// The Buddhist festivals of Sikkim, Ladakh and Arunachal by the Tibetan (Phugpa) calendar.
import { describe, expect, it } from 'vitest';
import { isTibetanDay, tibetanDate } from '../core/panjika/tibetanCalendar';

const iso = (p: { year: number; month: number; day: number }) =>
  `${p.year}-${String(p.month + 1).padStart(2, '0')}-${String(p.day).padStart(2, '0')}`;

describe('Tibetan calendar', () => {
  // Sikkim: Government Notification 89/Home/2025 (2026), the state's 2024 and 2021 holiday lists. Ladakh: 2026 list.
  it.each([
    ['Losar', 1, 1, ['2021-02-12', '2024-02-10', '2026-02-18']],
    ['Bhumchu', 1, 15, ['2026-03-03']],
    ['Saga Dawa', 4, 15, ['2021-05-26', '2024-05-23', '2026-05-31']],
    ['Hemis Tsechu', 5, 10, ['2026-06-24']],
    ['Drukpa Tshezi', 6, 4, ['2021-07-14', '2026-07-18']],
    ['Pang Lhabsol', 7, 15, ['2024-09-18', '2026-08-28']],
    ['Lhabab Duchen', 9, 22, ['2021-10-27', '2024-11-22', '2026-11-01']],
    ['Losoong', 11, 1, ['2024-12-31', '2026-12-09']],
  ] as const)('%s', (_name, month, day, dates) => {
    for (const d of dates) expect(iso(tibetanDate(Number(d.slice(0, 4)), month, day))).toBe(d);
  });

  it('every date from 1900 to 2150 is found back from its day', () => {
    for (let y = 1900; y <= 2150; y += 1) {
      const p = tibetanDate(y, 4, 15);
      expect(isTibetanDay(p, 4, 15), String(y)).toBe(true);
      expect(p.year, String(y)).toBe(y);
    }
  });
});
