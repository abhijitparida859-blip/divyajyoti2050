// Festival days that were on a wrong day or missing before the Panchang audit of December 2026.
import { describe, expect, it } from 'vitest';
import { calculateOdiaCalendarDay } from '../core/panjika/odia_calendar_engine';
import { monthlyVratsOf } from '../core/panjika/monthlyVrats';
import { civilDate } from '../core/astronomy/istTime';

const PLACES: Record<string, readonly [number, number]> = {
  Odisha: [19.8135, 85.8312],
  Kerala: [8.5241, 76.9366],
  'Tamil Nadu': [13.0827, 80.2707],
  'Uttar Pradesh': [25.3176, 82.9739],
  Delhi: [28.6139, 77.209],
  Goa: [15.4909, 73.8278],
  Manipur: [24.817, 93.9368],
  'West Bengal': [22.5726, 88.3639],
  Bihar: [25.5941, 85.1376],
};
const dayOf = (state: string, t: number) => {
  const u = new Date(t);
  const [lat, lon] = PLACES[state];
  return calculateOdiaCalendarDay(civilDate(u.getUTCFullYear(), u.getUTCMonth(), u.getUTCDate()), lat, lon, undefined, state);
};
/** Dates with the festival from `from` to `to` (both included). */
const daysWith = (state: string, id: string, from: string, to: string): string[] => {
  const out: string[] = [];
  for (let t = Date.parse(from); t <= Date.parse(to); t += 86400000) {
    if (dayOf(state, t).festivals.some((f) => f.id === id)) out.push(new Date(t).toISOString().slice(0, 10));
  }
  return out;
};

describe('Festival days of the Panchang', () => {
  // Shri Jagannath Temple: Ratha Yatra, Hera Panchami, Bahuda, Suna Besha, Niladri Bije
  it.each([
    [2019, '07-04', '07-08', '07-12', '07-13', '07-15'],
    [2022, '07-01', '07-05', '07-09', '07-10', '07-12'],
    [2023, '06-20', '06-24', '06-28', '06-29', '07-01'],
    [2024, '07-07', '07-11', '07-15', '07-17', '07-19'],
    [2025, '06-27', '07-01', '07-05', '07-06', '07-08'],
    [2026, '07-16', '07-20', '07-24', '07-25', '07-27'],
  ])('the rites after Ratha Yatra %i are counted from its day', (year, ...dates) => {
    ['ratha_yatra', 'hera_panchami', 'bahuda_yatra', 'suna_besha', 'niladri_bije'].forEach((id, i) => {
      expect(daysWith('Odisha', id, `${year}-06-15`, `${year}-07-31`), id).toEqual([`${year}-${dates[i]}`]);
    });
  });

  it('Nuakhai 2027 is there, on 5 September (Odisha holiday list)', () => {
    expect(daysWith('Odisha', 'nuakhai', '2027-08-25', '2027-09-12')).toEqual(['2027-09-05']);
  });

  it('Deepavali of Kerala and Tamil Nadu 2030 is there, on 26 October (Drik Panchang)', () => {
    for (const state of ['Kerala', 'Tamil Nadu']) {
      expect(daysWith(state, 'deepavali', '2030-10-20', '2030-10-31'), state).toEqual(['2030-10-26']);
    }
  });

  it('Ganga Dussehra is in the Adhika Jyeshtha when there is one (25 May 2026, 24 May 2018)', () => {
    expect(daysWith('Uttar Pradesh', 'ganga_dussehra', '2026-05-15', '2026-06-30')).toEqual(['2026-05-25']);
    expect(daysWith('Uttar Pradesh', 'ganga_dussehra', '2018-05-15', '2018-06-30')).toEqual(['2018-05-24']);
    expect(daysWith('Uttar Pradesh', 'ganga_dussehra', '2025-05-15', '2025-06-30')).toEqual(['2025-06-05']);
  });

  it('Datta Jayanti is the evening of Purnima (23 December 2026) and Mera Houchongba the Purnima of Aswina', () => {
    expect(daysWith('Goa', 'datta_jayanti', '2026-12-15', '2026-12-31')).toEqual(['2026-12-23']);
    expect(daysWith('Manipur', 'mera_houchongba', '2026-10-15', '2026-11-30')).toEqual(['2026-10-26']);
    expect(daysWith('Manipur', 'mera_houchongba', '2025-10-01', '2025-11-15')).toEqual(['2025-10-07']);
  });

  // Drik Panchang lists of New Delhi, 2023 to 2027
  it.each([
    ['rama_navami', '2024-04-17', '2025-04-06', '2026-03-26', '2027-04-15'],
    ['akshaya_tritiya', '2024-05-10', '2025-04-30', '2026-04-19', '2027-05-09'],
    ['janaki_navami', '2024-05-16', '2025-05-05', '2026-04-25', '2027-05-14'],
    ['nrusimha_chaturdashi', '2024-05-21', '2025-05-11', '2026-04-30', '2027-05-18'],
    ['vat_savitri_amavasya', '2024-06-06', '2025-05-26', '2026-05-16', '2027-06-04'],
    ['ahoi_ashtami', '2024-10-24', '2025-10-13', '2026-11-01', '2027-10-22'],
    ['kalabhairav_ashtami', '2024-11-22', '2025-11-12', '2026-12-01', '2027-11-20'],
  ])('%s is kept at its own time of the day', (id, ...dates) => {
    for (const d of dates) {
      const at = Date.parse(d);
      const near = [-2, -1, 0, 1, 2].map((o) => at + o * 86400000);
      const kept = near.filter((t) => {
        const u = new Date(t);
        const day = calculateOdiaCalendarDay(civilDate(u.getUTCFullYear(), u.getUTCMonth(), u.getUTCDate()), 28.6139, 77.209, undefined, 'Uttar Pradesh');
        return day.festivals.some((f) => f.id === id);
      });
      expect(kept.map((t) => new Date(t).toISOString().slice(0, 10)), id).toEqual([d]);
    }
  });

  it('a border case comes once: Ganesh Puja 2023 in Kolkata, Holi 2013 in Patna, Aadi Amavasai 2031', () => {
    expect(daysWith('West Bengal', 'ganesh_puja', '2023-09-15', '2023-09-22')).toEqual(['2023-09-19']);
    expect(daysWith('Bihar', 'holi', '2013-03-20', '2013-03-31')).toHaveLength(1);
    expect(daysWith('Tamil Nadu', 'aadi_amavasai', '2031-07-15', '2031-08-20')).toEqual(['2031-07-19']);
  });

  it('says that the Smarta lists give the day before when Dwadashi is lost (18 / 19 January 2027)', () => {
    const [lat, lon] = PLACES.Delhi;
    const note = (d: string) => monthlyVratsOf(dayOf('Delhi', Date.parse(d)), lat, lon).find((v) => v.id === 'ekadashi')?.note.en;
    expect(note('2027-01-18')).toBeUndefined();
    expect(note('2027-01-19')).toContain('Smarta');
    expect(note('2027-02-02')).not.toContain('Smarta');
  });
});
