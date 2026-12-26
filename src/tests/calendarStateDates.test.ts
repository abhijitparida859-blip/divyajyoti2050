// Festival days and government holidays by state, against published lists (Calendar check, Dec 2026):
// the West Bengal, Assam, Kerala, Tamil Nadu, Gujarat, Punjab, Rajasthan and Telangana orders for 2027, and the
// days kept in 2020–2026.
import { describe, expect, it } from 'vitest';
import { calculateMonthMuhurtas, calculateOdiaCalendarDay } from '../core/panjika/odia_calendar_engine';
import { getRecommendedPanjikaForState } from '../core/panjika/indianStateFestivals';
import { HOLIDAY_STATES } from '../core/panjika/stateHolidays';
import { INDIA_STATE_I18N } from '../core/geo/indiaOfflineSearch';

const PLACE: Record<string, [number, number]> = {
  Odisha: [19.81, 85.83],
  'West Bengal': [22.57, 88.36],
  Assam: [26.14, 91.74],
  Delhi: [28.61, 77.21],
  'Tamil Nadu': [13.08, 80.27],
  Kerala: [8.52, 76.94],
  Telangana: [17.38, 78.48],
  Gujarat: [23.02, 72.57],
  Maharashtra: [19.07, 72.87],
  Punjab: [31.63, 74.87],
  Rajasthan: [26.91, 75.79],
  Karnataka: [12.97, 77.59],
  Haryana: [29.69, 76.99],
};

const festivalsOn = (state: string, iso: string, shift = 0) => {
  const [y, m, d] = iso.split('-').map(Number);
  const [lat, lon] = PLACE[state];
  return calculateOdiaCalendarDay(new Date(y, m - 1, d + shift), lat, lon, getRecommendedPanjikaForState(state), state).festivals;
};

/** The festival is on this day and on neither neighbour. */
const onlyOn = (state: string, id: string, iso: string) => {
  const hits = [-1, 0, 1].filter((s) => festivalsOn(state, iso, s).some((f) => f.id === id));
  expect(hits, `${state} ${id} ${iso}`).toEqual([0]);
};

describe('festival days of the states', () => {
  it('Aswina Purnima: the midnight day, the dusk day and Valmiki Jayanti', () => {
    ['2024-10-16', '2025-10-06', '2026-10-25', '2027-10-14'].forEach((d) => onlyOn('Delhi', 'sharad_purnima', d));
    ['2024-10-17', '2025-10-07', '2026-10-26', '2027-10-15'].forEach((d) => onlyOn('Delhi', 'valmiki_jayanti', d));
    ['2024-10-16', '2025-10-06', '2026-10-25', '2027-10-15'].forEach((d) => {
      onlyOn('West Bengal', 'kojagiri_lakshmi_puja', d);
      onlyOn('Odisha', 'kumar_purnima', d);
    });
  });

  it('Mahalaya goes by the afternoon', () => {
    ['2021-10-06', '2023-10-14', '2026-10-10', '2027-09-29'].forEach((d) => {
      onlyOn('West Bengal', 'mahalaya', d);
      // Odisha's list of 2027 prints the sunrise Amavasya, the next day
      if (d !== '2027-09-29') onlyOn('Odisha', 'mahalaya', d);
    });
  });

  it('Kali Puja goes by midnight, Deepavali by the evening, Tamil Deepavali by the dawn', () => {
    onlyOn('West Bengal', 'kali_puja', '2027-10-28');
    onlyOn('West Bengal', 'deepavali', '2027-10-29');
    expect(festivalsOn('West Bengal', '2027-10-28').find((f) => f.id === 'kali_puja')?.isGovernmentHoliday).toBe(true);
    expect(festivalsOn('West Bengal', '2026-11-08').find((f) => f.id === 'deepavali')?.nameEn).toBe('Kali Puja & Deepavali');
    onlyOn('Assam', 'deepavali', '2022-10-24'); // Amavasya begins one minute after dusk in Guwahati
    ['2021-11-04', '2024-10-31', '2025-10-20', '2026-11-08', '2027-10-28'].forEach((d) => onlyOn('Tamil Nadu', 'deepavali', d));
    onlyOn('Kerala', 'deepavali', '2027-10-28');
    onlyOn('Karnataka', 'naraka_chaturdashi', '2027-10-28');
    onlyOn('Delhi', 'deepavali', '2027-10-29');
  });

  it('Thai Poosam, Kati Bihu, Raja and Samadhi day', () => {
    ['2023-02-05', '2024-01-25', '2025-02-11', '2026-02-01', '2027-01-22'].forEach((d) => onlyOn('Tamil Nadu', 'thai_poosam', d));
    ['2025-10-18', '2026-10-18', '2027-10-18'].forEach((d) => onlyOn('Assam', 'kati_bihu', d));
    ['2025-06-15', '2026-06-15', '2027-06-15'].forEach((d) => onlyOn('Odisha', 'raja_sankranti', d));
    onlyOn('Kerala', 'sree_narayana_guru_samadhi', '2026-09-21');
    onlyOn('Kerala', 'sree_narayana_guru_samadhi', '2027-09-22');
  });

  it('Mahavir Jayanti is one day for all of India', () => {
    ['Delhi', 'Maharashtra', 'Gujarat', 'Tamil Nadu', 'West Bengal'].forEach((s) => {
      onlyOn(s, 'mahavir_jayanti', '2023-04-04');
      onlyOn(s, 'mahavir_jayanti', '2027-04-19');
    });
  });

  it('Holi of Gujarat, Punjab and Rajasthan; Bonalu', () => {
    onlyOn('Gujarat', 'holika_dahan', '2027-03-22');
    onlyOn('Gujarat', 'dhuleti', '2027-03-23');
    expect(festivalsOn('Gujarat', '2027-03-23').some((f) => f.id === 'holi')).toBe(false);
    onlyOn('Punjab', 'holi', '2026-03-04');
    onlyOn('Rajasthan', 'holi', '2026-03-03');
    onlyOn('Rajasthan', 'holi', '2027-03-23');
    ['2023-07-17', '2024-07-29', '2025-07-21', '2027-08-02'].forEach((d) => onlyOn('Telangana', 'bonalu', d));
  });
});

describe('government holidays', () => {
  it('the table names only real states', () => {
    const known = new Set(Object.values(INDIA_STATE_I18N).map((s) => s.en).concat(Object.keys(INDIA_STATE_I18N)));
    for (const [id, states] of Object.entries(HOLIDAY_STATES)) {
      states.forEach((s) => expect(known.has(s), `${id}: ${s}`).toBe(true));
      expect(new Set(states).size, id).toBe(states.length);
    }
  });

  it('follows the state lists', () => {
    const holiday = (state: string, iso: string, id: string) => festivalsOn(state, iso).find((f) => f.id === id)?.isGovernmentHoliday;
    expect(holiday('Tamil Nadu', '2026-02-15', 'shiva_ratri')).toBe(false);
    expect(holiday('Delhi', '2026-02-15', 'shiva_ratri')).toBe(true);
    expect(holiday('Haryana', '2026-10-26', 'valmiki_jayanti')).toBe(true);
    expect(holiday('Maharashtra', '2026-10-26', 'valmiki_jayanti')).toBe(false);
    expect(holiday('Odisha', '2026-03-05', 'panchayati_raj_dibasa')).toBe(false);
    expect(holiday('Odisha', '2026-07-16', 'ratha_yatra')).toBe(true);
  });
});

describe('good time that passes midnight', () => {
  it('says whether the whole time or only its end is on the next date', () => {
    const march = calculateMonthMuhurtas(2026, 2, ...PLACE.Delhi, 'north_purnimanta', undefined, 'Delhi');
    const april = calculateMonthMuhurtas(2026, 3, ...PLACE.Delhi, 'north_purnimanta', undefined, 'Delhi');
    const late = [...march, ...april].filter((m) => (m.endMinutes ?? 0) > 1440);
    expect(late.length).toBeGreaterThan(0);
    late.forEach((m) => {
      expect(m.timeWindowEn).toMatch(/\((ends on|on) date \d+\)$/);
      if (/PM – .*AM/.test(m.timeWindowEn!)) expect(m.timeWindowEn).toContain('ends on');
    });
  });
});

describe('modern days start in the year they began', () => {
  const has = (state: string, id: string, iso: string) => festivalsOn(state, iso).some((f) => f.id === id);

  it('no Independence Day, Republic Day or state day before its time', () => {
    expect(has('Delhi', 'independence_day', '1946-08-15')).toBe(false);
    expect(has('Delhi', 'independence_day', '1947-08-15')).toBe(true);
    expect(has('Odisha', 'republic_day', '1949-01-26')).toBe(false);
    expect(has('Odisha', 'republic_day', '1950-01-26')).toBe(true);
    expect(has('Telangana', 'telangana_day', '2013-06-02')).toBe(false);
    expect(has('Telangana', 'telangana_day', '2014-06-02')).toBe(true);
    expect(has('Maharashtra', 'maharashtra_day', '1959-05-01')).toBe(false);
    expect(has('Maharashtra', 'maharashtra_day', '1960-05-01')).toBe(true);
  });

  it('a year before 1950 has festivals but no government holiday mark', () => {
    ['Odisha', 'Punjab'].forEach((st) => {
      const list = festivalsOn(st, '1910-11-01');
      expect(list.length, st).toBeGreaterThan(0);
      expect(list.some((f) => f.isGovernmentHoliday), st).toBe(false);
    });
  });

  it('banks close on the 2nd and 4th Saturday only since September 2015', () => {
    const sat = (y: number, m: number, d: number) => calculateOdiaCalendarDay(new Date(y, m - 1, d), 19.81, 85.83).isSecondOrFourthSaturday;
    expect(sat(2015, 8, 8)).toBe(false);
    expect(sat(2015, 9, 12)).toBe(true);
    expect(sat(2026, 12, 26)).toBe(true);
  });
});
