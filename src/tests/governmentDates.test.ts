import { describe, expect, it } from 'vitest';
import { civilDate } from '../core/astronomy/istTime';
import { OFFICIAL_INDIA_DISTRICTS_BY_STATE } from '../core/geo/indiaOfficialDistricts';
import {
  GOVERNMENT_LISTS,
  governmentDay,
  INDIA_LIST,
  type ListedFestival,
} from '../core/panjika/governmentDates';
import { calculateOdiaCalendarDay, getRecommendedPanjikaForState } from '../core/panjika/odia_calendar_engine';

/** The app's ids for one name of the lists. */
const IDS: Record<ListedFestival, string[]> = {
  makara_sankranti: ['makara_sankranti', 'uttarayan', 'tusu_parab', 'uttarayani_ghughutiya', 'maghi', 'magh_bihu'],
  thai_pongal: ['thai_pongal'], holika_dahan: ['holika_dahan'], holi: ['holi', 'holi_odisha', 'dhuleti'],
  cheti_chand: ['cheti_chand'], rama_navami: ['rama_navami'], janmashtami: ['janmashtami'], mahalaya: ['mahalaya'],
  maha_saptami: ['maha_saptami'], durga_ashtami: ['durga_ashtami'], maha_navami: ['maha_navami'], vijaya_dashami: ['vijaya_dashami'],
};

const dayOf = (state: string, iso: string, offset = 0) => {
  const [y, m, d] = iso.split('-').map(Number);
  const u = new Date(Date.UTC(y, m - 1, d + offset));
  const place = OFFICIAL_INDIA_DISTRICTS_BY_STATE[state][0];
  return calculateOdiaCalendarDay(
    civilDate(u.getUTCFullYear(), u.getUTCMonth(), u.getUTCDate()),
    place.lat,
    place.lon,
    getRecommendedPanjikaForState(state),
    state
  );
};
/** The days within a week of `iso` on which the app shows the festival. */
const shownOn = (state: string, id: ListedFestival, iso: string): string[] =>
  [-7, -6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6, 7]
    .map((o) => dayOf(state, iso, o))
    .filter((day) => day.festivals.some((f) => IDS[id].includes(f.id)))
    .map((day) => day.dateStr);
const textOf = (state: string, id: string, iso: string) => {
  const f = dayOf(state, iso).festivals.find((x) => x.id === id);
  return { or: f?.descriptionOr ?? '', hi: f?.descriptionHi ?? '', en: f?.descriptionEn ?? '' };
};

describe('festival days of the government lists', () => {
  it('shows every festival a state list names on the day of that list, and on no other day', () => {
    let compared = 0;
    for (const [year, lists] of Object.entries(GOVERNMENT_LISTS)) {
      for (const [state, days] of Object.entries(lists)) {
        if (state === INDIA_LIST) continue;
        for (const [id, monthDay] of Object.entries(days) as [ListedFestival, string][]) {
          const iso = `${year}-${monthDay}`;
          const shown = shownOn(state, id, iso);
          // Not every state has every festival in the app (Holika Dahan in Karnataka's list, say)
          if (!shown.length) continue;
          expect(shown, `${state} ${id}`).toEqual([iso]);
          compared += 1;
        }
      }
    }
    expect(compared).toBeGreaterThan(180);
  }, 120_000);

  it('goes by the Government of India list where the state has no list or does not name the festival', () => {
    expect(GOVERNMENT_LISTS[2027].Delhi).toBeUndefined();
    for (const state of ['Delhi', 'Madhya Pradesh', 'Ladakh', 'Chandigarh']) {
      expect(shownOn(state, 'janmashtami', '2027-08-25'), state).toEqual(['2027-08-25']);
      expect(shownOn(state, 'holi', '2027-03-23'), state).toEqual(['2027-03-23']);
    }
    expect(shownOn('Maharashtra', 'cheti_chand', '2027-04-07')).toEqual(['2027-04-07']);
    // Dashami belongs to the Durga Puja of the state: Tripura keeps it the day after Navami's two days
    expect(governmentDay('Tripura', 'vijaya_dashami', 2027)).toBeUndefined();
    expect(shownOn('Tripura', 'vijaya_dashami', '2027-10-10')).toEqual(['2027-10-10']);
  });

  it('keeps the rule in the years without lists', () => {
    // Odisha's lists of 2019, 2021-2025
    const odisha: [ListedFestival, string][] = [
      ['janmashtami', '2019-08-23'], ['janmashtami', '2021-08-30'], ['janmashtami', '2022-08-18'], ['janmashtami', '2024-08-26'],
      ['janmashtami', '2025-08-15'], ['makara_sankranti', '2022-01-14'], ['makara_sankranti', '2023-01-14'],
      ['makara_sankranti', '2024-01-15'], ['makara_sankranti', '2025-01-14'], ['mahalaya', '2019-09-28'], ['mahalaya', '2023-10-14'],
      ['maha_navami', '2022-10-04'], ['maha_navami', '2024-10-12'], ['maha_navami', '2025-10-01'], ['vijaya_dashami', '2024-10-13'],
    ];
    for (const [id, iso] of odisha) expect(shownOn('Odisha', id, iso), `${id} ${iso}`).toEqual([iso]);
    // Government of India lists of 2019, 2023, 2024
    for (const iso of ['2019-08-24', '2023-09-07', '2024-08-26']) expect(shownOn('Delhi', 'janmashtami', iso)).toEqual([iso]);
    for (const iso of ['2019-01-14', '2023-01-14']) expect(shownOn('Delhi', 'makara_sankranti', iso)).toEqual([iso]);
  }, 60_000);

  it('shows each of them once a year, for years to come', () => {
    for (const state of ['Odisha', 'Delhi', 'Tamil Nadu', 'Telangana']) {
      for (const year of [2026, 2027, 2028, 2031, 2034]) {
        const seen: Record<string, string[]> = {};
        for (let n = 0; n < 366; n += 1) {
          const day = dayOf(state, `${year}-01-01`, n);
          if (!day.dateStr.startsWith(String(year))) continue;
          for (const f of day.festivals) if (Object.values(IDS).flat().includes(f.id)) (seen[f.id] ??= []).push(day.dateStr);
        }
        for (const [id, dates] of Object.entries(seen)) expect(dates, `${state} ${id} ${year}`).toHaveLength(1);
        expect(Object.keys(seen)).toEqual(expect.arrayContaining(['janmashtami', 'mahalaya', 'maha_navami', 'vijaya_dashami']));
      }
    }
  }, 120_000);
});

describe('Nandotsava', () => {
  it('is the day after Janmashtami in Odisha', () => {
    for (const [janmashtami, next] of [['2023-09-06', '2023-09-07'], ['2025-08-15', '2025-08-16'], ['2026-09-04', '2026-09-05'], ['2027-08-24', '2027-08-25']]) {
      expect(shownOn('Odisha', 'janmashtami', janmashtami)).toEqual([janmashtami]);
      const days = [-3, -2, -1, 0, 1, 2, 3].map((o) => dayOf('Odisha', next, o)).filter((d) => d.festivals.some((f) => f.id === 'nandotsava'));
      expect(days.map((d) => d.dateStr)).toEqual([next]);
    }
  });
});

describe('the line about the other day', () => {
  it('names the list and its day, in three languages', () => {
    const odisha = textOf('Odisha', 'janmashtami', '2027-08-24');
    expect(odisha.or).toMatch(/^ଭାରତ ସରକାରଙ୍କ ତାଲିକାରେ: ୨୫ ଅଗଷ୍ଟ।\n/);
    expect(odisha.hi).toMatch(/^भारत सरकार की सूची में: २५ अगस्त।\n/);
    expect(odisha.en).toMatch(/^In the Government of India list: 25 August\.\n/);
    expect(textOf('Kerala', 'janmashtami', '2027-08-24').en).toContain('25 August');
    expect(textOf('Delhi', 'janmashtami', '2027-08-25').en).toMatch(/^In the government lists of .+: 24 August\.\n/);
    expect(textOf('Odisha', 'mahalaya', '2027-09-30').en).toContain('29 September');
    expect(textOf('Odisha', 'makara_sankranti', '2027-01-14').hi).toContain('१५ जनवरी');
    expect(textOf('Punjab', 'holi', '2027-03-23').en).toContain('22 March');
    expect(textOf('Odisha', 'rama_navami', '2026-03-27').or).toContain('୨୬ ମାର୍ଚ୍ଚ');
    expect(textOf('Tamil Nadu', 'thai_pongal', '2026-01-15').en).toContain('14 January');
    expect(textOf('Manipur', 'cheiraoba', '2026-03-19').en).toContain('second Cheiraoba: 14 April');
  });

  it('puts the day the Government of India confirms on top where a list prints a date with the weekday of another', () => {
    // Telangana 2027: "August 26, Wednesday"; Wednesday is the 25th
    expect(new Date(Date.UTC(2027, 7, 25)).getUTCDay()).toBe(3);
    expect(shownOn('Telangana', 'janmashtami', '2027-08-25')).toEqual(['2027-08-25']);
    const text = textOf('Telangana', 'janmashtami', '2027-08-25');
    expect(text.or).toMatch(/^ତେଲେଙ୍ଗାନା ସରକାରଙ୍କ ତାଲିକାରେ ଛପା ତାରିଖ: ୨୬ ଅଗଷ୍ଟ।\n/);
    expect(text.hi).toMatch(/^तेलंगाना सरकार की सूची में छपी तारीख: २६ अगस्त।\n/);
    expect(text.en).toMatch(/^Date printed in the Telangana government list: 26 August\.\n/);
    expect(shownOn('Telangana', 'holi', '2027-03-23')).toEqual(['2027-03-23']);
    expect(textOf('Telangana', 'holi', '2027-03-23').en).toContain('22 March');
    expect(textOf('Telangana', 'vijaya_dashami', '2027-10-09').en).toContain('10 October');
  });

  it('names the rule in the years without lists', () => {
    expect(textOf('Odisha', 'janmashtami', '2022-08-18').en).toMatch(/^By the Ashtami of sunrise \(Vaishnava\): 19 August\.\n/);
    expect(textOf('Delhi', 'janmashtami', '2022-08-19').hi).toContain('आधी रात की अष्टमी (स्मार्त): १८ अगस्त');
    // Transit of 14 January 2031, after sunset
    expect(textOf('Odisha', 'makara_sankranti', '2031-01-14').en).toMatch(/after a transit past sunset: 15 January\.\n/);
    expect(textOf('Karnataka', 'makara_sankranti', '2031-01-15').or).toContain('୧୪ ଜାନୁଆରୀ');
  });

  it('is not there when the lists agree', () => {
    for (const [state, id, iso] of [
      ['Odisha', 'rama_navami', '2027-04-15'],
      ['Odisha', 'makara_sankranti', '2028-01-15'],
      ['Uttar Pradesh', 'janmashtami', '2024-08-26'],
      ['Punjab', 'cheti_chand', '2027-04-07'],
      ['Odisha', 'ganesh_puja', '2027-09-04'],
    ]) {
      expect(textOf(state, id, iso).en, `${state} ${id}`).not.toMatch(/^(In the|By the (rule|Ashtami))/);
    }
  });
});
