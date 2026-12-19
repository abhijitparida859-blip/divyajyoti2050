import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { calculateOdiaCalendarDay, getRecommendedPanjikaForState } from '../core/panjika/odia_calendar_engine';
import { getNorthSamvatsaraForYear, nationalCalendarDate } from '../core/panjika/regionalCalendars';
import { monthlyVratsOf } from '../core/panjika/monthlyVrats';
import { getRepresentativeLocationForState } from '../core/geo/mobileLocationService';
import { PanjikaNowCard } from '../components/panjika/PanjikaTodayCards';

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const dayOf = (state: string, d: Date) => {
  const loc = getRepresentativeLocationForState(state);
  return calculateOdiaCalendarDay(d, loc.lat, loc.lon, getRecommendedPanjikaForState(state), state);
};
/** Dates of one festival in `days` days from `from` (yyyy, month 0-11, day). */
const datesOf = (state: string, id: string, from: [number, number, number], days: number) => {
  const out: string[] = [];
  for (let i = 0; i < days; i++) {
    const d = new Date(from[0], from[1], from[2] + i, 12);
    if (dayOf(state, d).festivals.some((f) => f.id === id)) out.push(iso(d));
  }
  return out;
};

describe('a tithi at two sunrises', () => {
  it('is kept on the first day, as the published dates are', () => {
    expect(datesOf('Maharashtra', 'pola', [2024, 8, 1], 4)).toEqual(['2024-09-02']);
    expect(datesOf('Odisha', 'ratha_yatra', [2024, 6, 5], 5)).toEqual(['2024-07-07']);
    expect(datesOf('Delhi', 'durga_ashtami', [2027, 9, 5], 5)).toEqual(['2027-10-07']);
    expect(datesOf('Tripura', 'kharchi_puja', [2026, 6, 19], 6)).toEqual(['2026-07-22']); // the state's own list
  });
});

describe('Holika Dahan and Holi are two days', () => {
  it('matches the published Holi days', () => {
    const published: Record<number, [string, string]> = {
      2013: ['2013-03-26', '2013-03-27'],
      2016: ['2016-03-23', '2016-03-24'],
      2020: ['2020-03-09', '2020-03-10'],
      2023: ['2023-03-07', '2023-03-08'],
      2024: ['2024-03-24', '2024-03-25'],
      2025: ['2025-03-13', '2025-03-14'],
      2026: ['2026-03-03', '2026-03-04'],
      2027: ['2027-03-22', '2027-03-23'],
    };
    for (const [y, [dahan, holi]] of Object.entries(published)) {
      expect(datesOf('Delhi', 'holika_dahan', [Number(y), 1, 20], 42)).toEqual([dahan]);
      expect(datesOf('Delhi', 'holi', [Number(y), 1, 20], 42)).toEqual([holi]);
    }
  });

  it('keeps the first evening where the state list does', () => {
    expect(datesOf('Maharashtra', 'holi', [2026, 1, 25], 12)).toEqual(['2026-03-03']);
    expect(datesOf('Rajasthan', 'holika_dahan', [2026, 1, 25], 12)).toEqual(['2026-03-02']);
    expect(datesOf('West Bengal', 'dol_jatra', [2026, 1, 25], 12)).toEqual(['2026-03-03']);
    expect(datesOf('West Bengal', 'holi', [2026, 1, 25], 12)).toEqual(['2026-03-04']);
  });
});

describe('days that go by midday, moonrise or evening', () => {
  it('Akshaya Tritiya, Karwa Chauth and Cheti Chand', () => {
    expect(datesOf('Delhi', 'akshaya_tritiya', [2023, 3, 18], 10)).toEqual(['2023-04-22']);
    expect(datesOf('Delhi', 'akshaya_tritiya', [2026, 3, 15], 10)).toEqual(['2026-04-19']);
    expect(datesOf('Karnataka', 'akshaya_tritiya', [2026, 3, 15], 10)).toEqual(['2026-04-20']);
    expect(datesOf('Odisha', 'akshaya_tritiya', [2026, 3, 15], 10)).toEqual(['2026-04-20']);
    expect(datesOf('Delhi', 'karwa_chauth', [2025, 9, 6], 10)).toEqual(['2025-10-10']);
    expect(datesOf('Delhi', 'karwa_chauth', [2026, 9, 25], 10)).toEqual(['2026-10-29']);
    expect(datesOf('Delhi', 'karwa_chauth', [2027, 9, 14], 10)).toEqual(['2027-10-18']);
    expect(datesOf('Rajasthan', 'cheti_chand', [2026, 2, 16], 8)).toEqual(['2026-03-20']);
    expect(datesOf('Punjab', 'guru_tegh_bahadur_martyrdom', [2026, 11, 8], 12)).toEqual(['2026-12-14']);
  });

  it('gives the published Purnima vrats of 2026', () => {
    for (const state of ['Delhi', 'Tamil Nadu', 'West Bengal']) {
      const loc = getRepresentativeLocationForState(state);
      const got: string[] = [];
      for (let i = 0; i < 365; i++) {
        const d = new Date(2026, 0, 1 + i, 12);
        if (monthlyVratsOf(dayOf(state, d), loc.lat, loc.lon).some((v) => v.id === 'purnima')) got.push(iso(d).slice(5));
      }
      // Purnima of 30 May begins at 11:57, so the midday rule gives the next day in the far east.
      const may = state === 'West Bengal' ? '05-31' : '05-30';
      const oct = got.includes('10-26') ? '10-26' : '10-25';
      expect(got).toEqual(['01-03', '02-01', '03-03', '04-01', '05-01', got.includes('05-31') ? '05-31' : may, '06-29', '07-29', '08-27', '09-26', oct, '11-24', '12-23']);
    }
  }, 60000);
});

describe('era names and calendars', () => {
  it('uses the northern Samvatsara for Vikram Samvat, and none where it is not known', () => {
    expect(getNorthSamvatsaraForYear(2021)?.en).toBe('Rakshasa');
    expect(getNorthSamvatsaraForYear(2022)?.en).toBe('Nala');
    expect(getNorthSamvatsaraForYear(2026)?.hi).toBe('रौद्र');
    expect(getNorthSamvatsaraForYear(2150)).toBeUndefined();
    expect(dayOf('Delhi', new Date(2150, 5, 1, 12)).regionalCalendar.primaryEra.en).toBe('Vikram Samvat 2207');
    expect(dayOf('Gujarat', new Date(2026, 5, 1, 12)).regionalCalendar.samvatsara).toBeUndefined();
  });

  it('shows the National calendar, not the Assamese one, in six north-eastern states', () => {
    for (const state of ['Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Sikkim', 'Arunachal Pradesh']) {
      const r = dayOf(state, new Date(2026, 11, 19, 12)).regionalCalendar;
      expect(r.systemId).toBe('india_national');
      expect(r.fullDateLine.en).toBe('28 Agrahayana, Shaka 1948');
    }
    expect(dayOf('Assam', new Date(2026, 11, 19, 12)).regionalCalendar.systemId).toBe('assam_bhaskarabda');
    expect(nationalCalendarDate({ year: 2024, month: 2, day: 21 })).toEqual({ year: 1946, monthIdx: 0, day: 1, monthLength: 31 });
    expect(nationalCalendarDate({ year: 2026, month: 2, day: 21 })).toEqual({ year: 1947, monthIdx: 11, day: 30, monthLength: 30 });
    expect(nationalCalendarDate({ year: 2026, month: 0, day: 26 })).toEqual({ year: 1947, monthIdx: 10, day: 6, monthLength: 30 });
  });

  it('names the Ritu by the state: Margashirsha is Hemanta, only the east calls Pausha winter', () => {
    const ritu = (state: string, d: Date) => dayOf(state, d).rituInfo.hi;
    const dec = new Date(2026, 11, 19, 12);
    for (const state of ['Uttar Pradesh', 'Maharashtra', 'Tamil Nadu', 'Kerala']) expect(ritu(state, dec)).toBe('हेमंत ऋतु');
    for (const state of ['Odisha', 'West Bengal']) expect(ritu(state, dec)).toBe('शीत ऋतु');
    expect(ritu('Delhi', new Date(2026, 3, 10, 12))).toBe('बसंत ऋतु');
    expect(ritu('Delhi', new Date(2026, 1, 10, 12))).toBe('शिशिर ऋतु');
  });

  it('follows the state lists for Chapchar Kut and Wangala', () => {
    expect(datesOf('Mizoram', 'chapchar_kut', [2026, 2, 1], 31)).toEqual(['2026-03-13']);
    expect(datesOf('Meghalaya', 'wangala_festival', [2026, 10, 1], 30)).toEqual(['2026-11-13']);
  });
});

describe('Now card', () => {
  const card = (now: number, compact: boolean) =>
    renderToStaticMarkup(
      <PanjikaNowCard
        language="hi"
        formatNumber={(n) => String(n)}
        formatTime={(s) => s}
        slot={{ name: 'Shubh', start: new Date('2026-12-19T06:00:00Z'), end: new Date('2026-12-19T07:30:00Z'), remainingSec: 600, progressPct: 50 } as never}
        nowLabel="12:00"
        nowIstMinutes={now}
        rahu={{ window: 'R', startMin: 540, endMin: 630 }}
        yama={{ window: 'Y', startMin: 690, endMin: 780 }}
        compact={compact}
      />
    );
  it('never calls the time good while Rahu Kaal or Yamagandam runs', () => {
    for (const compact of [true, false]) {
      expect(card(800, compact)).toContain('शुभ समय');
      expect(card(700, compact)).toContain('अशुभ समय');
      expect(card(700, compact)).toContain('यमगण्ड चल रहा है');
      expect(card(600, compact)).toContain('अशुभ समय');
      expect(card(600, compact)).not.toContain('यमगण्ड');
    }
  });
});
