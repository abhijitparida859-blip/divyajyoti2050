import React from 'react';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { I18nProvider } from '../localization/i18n';
import { PanjikaView } from '../components/panjika/PanjikaView';
import { OdiaCalendarView } from '../components/calendar/OdiaCalendarView';
import { OdiaPrintableWallCalendar } from '../components/calendar/OdiaPrintableWallCalendar';
import {
  ALL_PANCHANG_EDITIONS,
  PAN_INDIA_PANCHANG_EDITIONS,
  calculateOdiaCalendarDay,
  calculateMonthMuhurtas,
  calculatePanjikaComparison,
  generateVedicSankalpa,
  getRecommendedPanjikaForState,
  type OdishaCityLocation,
} from '../core/panjika/odia_calendar_engine';
import {
  ASSAMESE_MONTHS_I18N,
  BENGALI_MONTHS_I18N,
  MALAYALAM_MONTHS_I18N,
  ODIA_MONTHS_I18N,
  PUNJABI_MONTHS_I18N,
  SAMVATSARA_60,
  TAMIL_MONTHS_I18N,
  computeRegionalSolarDate,
  type RegionalSankrantiRule,
} from '../core/panjika/regionalCalendars';
import { saveUserLocation } from '../core/geo/mobileLocationService';

const ODIA_RE = /[\u0B00-\u0B7F]/;
const DEVA_RE = /[\u0900-\u097F]/;
const LATIN_RE = /[A-Za-z]/;

function ensureStorage() {
  const mkStore = () => {
    const map = new Map<string, string>();
    return {
      get length() {
        return map.size;
      },
      clear() {
        map.clear();
      },
      getItem(k: string) {
        return map.has(k) ? map.get(k)! : null;
      },
      key(i: number) {
        return Array.from(map.keys())[i] ?? null;
      },
      removeItem(k: string) {
        map.delete(k);
      },
      setItem(k: string, v: string) {
        map.set(k, String(v));
      },
    } as Storage;
  };
  const g = globalThis as unknown as {
    window?: unknown;
    localStorage?: Storage;
    sessionStorage?: Storage;
  };
  if (!g.localStorage) g.localStorage = mkStore();
  if (!g.sessionStorage) g.sessionStorage = mkStore();
  if (!g.window) {
    g.window = {
      localStorage: g.localStorage,
      sessionStorage: g.sessionStorage,
      location: { search: '' },
    };
  }
}

function parseAsciiWindowMinutes(winEn: string): [number, number] {
  const parts = winEn.split(/\s*[–-]\s*/);
  const toMin = (str: string) => {
    const m = str.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
    if (!m) throw new Error(`Invalid time token: ${str}`);
    let h = parseInt(m[1], 10);
    const min = parseInt(m[2], 10);
    const ap = m[3].toUpperCase();
    if (ap === 'PM' && h !== 12) h += 12;
    if (ap === 'AM' && h === 12) h = 0;
    return h * 60 + min;
  };
  return [toMin(parts[0]), toMin(parts[1])];
}

function rangesOverlap(a: [number, number], b: [number, number]): boolean {
  return a[0] < b[1] && a[1] > b[0];
}

describe('Phase 3: All 8 Regional Indian Calendar Systems, Consecutive Solar Days, Eras & Tamil Nalla Neram', () => {
  const origWindow = (globalThis as unknown as { window?: unknown }).window;

  beforeEach(() => {
    ensureStorage();
    localStorage.clear();
  });

  afterEach(() => {
    if (typeof localStorage !== 'undefined') {
      localStorage.clear();
    }
    if (origWindow === undefined) {
      delete (globalThis as unknown as { window?: unknown }).window;
    } else {
      (globalThis as unknown as { window?: unknown }).window = origWindow;
    }
  });

  it('enforces pure trilingual Samvatsara & all 6 regional month tables without script leaks', () => {
    expect(SAMVATSARA_60).toHaveLength(60);
    for (const s of SAMVATSARA_60) {
      expect(s.en).not.toMatch(ODIA_RE);
      expect(s.en).not.toMatch(DEVA_RE);
      expect(s.hi).not.toMatch(ODIA_RE);
      expect(s.hi).not.toMatch(LATIN_RE);
      expect(s.or).not.toMatch(DEVA_RE);
      expect(s.or).not.toMatch(LATIN_RE);
    }

    const tables = [
      ODIA_MONTHS_I18N,
      TAMIL_MONTHS_I18N,
      MALAYALAM_MONTHS_I18N,
      BENGALI_MONTHS_I18N,
      ASSAMESE_MONTHS_I18N,
      PUNJABI_MONTHS_I18N,
    ];
    for (const tbl of tables) {
      expect(tbl).toHaveLength(12);
      for (const m of tbl) {
        expect(m.en).not.toMatch(ODIA_RE);
        expect(m.en).not.toMatch(DEVA_RE);
        expect(m.hi).not.toMatch(ODIA_RE);
        expect(m.hi).not.toMatch(LATIN_RE);
        expect(m.or).not.toMatch(DEVA_RE);
        expect(m.or).not.toMatch(LATIN_RE);
      }
    }

    expect(PAN_INDIA_PANCHANG_EDITIONS).toHaveLength(8);
    expect(ALL_PANCHANG_EDITIONS).toHaveLength(14);
  });

  it('produces strictly consecutive 1..N (29-32) solar days across all 365 days of 2026 and 1950/2050/2150 for all 6 solar systems', () => {
    const systems: Array<{
      label: string;
      rule: RegionalSankrantiRule;
      lat: number;
      lon: number;
      stateEn: string;
      editionId: string;
    }> = [
      { label: 'Odisha', rule: 'odisha_transit_day', lat: 19.8135, lon: 85.8312, stateEn: 'Odisha', editionId: 'kohinoor' },
      { label: 'Tamil Nadu', rule: 'tamil_sunset', lat: 13.0827, lon: 80.2707, stateEn: 'Tamil Nadu', editionId: 'tamil_thirukanitha' },
      { label: 'Kerala', rule: 'kerala_aparahna', lat: 9.9312, lon: 76.2673, stateEn: 'Kerala', editionId: 'kerala_kollavarsham' },
      { label: 'West Bengal', rule: 'bengal_midnight', lat: 22.5726, lon: 88.3639, stateEn: 'West Bengal', editionId: 'bengal_bangabda' },
      { label: 'Assam', rule: 'bengal_midnight', lat: 26.1844, lon: 91.7458, stateEn: 'Assam', editionId: 'assam_bhaskarabda' },
      { label: 'Punjab', rule: 'punjab_sangrand', lat: 31.6223, lon: 74.8753, stateEn: 'Punjab', editionId: 'punjab_bikrami' },
    ];

    for (const sys of systems) {
      let prevRashi = -1;
      let prevDay = -1;
      let prevMonthLen = 0;

      for (let i = 0; i < 365; i++) {
        const dt = new Date(2026, 0, 1 + i);
        const dayInfo = calculateOdiaCalendarDay(dt, sys.lat, sys.lon, sys.editionId, sys.stateEn);
        const res = computeRegionalSolarDate(
          { year: 2026, month: dt.getMonth(), day: dt.getDate() },
          sys.lat,
          sys.lon,
          sys.rule
        );

        expect(res.monthLength, `${sys.label} monthLength on ${dayInfo.dateStr}`).toBeGreaterThanOrEqual(29);
        expect(res.monthLength, `${sys.label} monthLength on ${dayInfo.dateStr}`).toBeLessThanOrEqual(32);

        if (sys.stateEn === 'Odisha') {
          expect(dayInfo.odiaSolarDay, `Odisha engine solarDay mismatch on ${dayInfo.dateStr}`).toBe(res.solarDay);
        } else {
          expect(dayInfo.regionalCalendar.isSolarPrimary).toBe(true);
          expect(dayInfo.regionalCalendar.primaryDayNumber).toBe(res.solarDay);
        }

        if (prevRashi !== -1) {
          if (res.rashiIdx === prevRashi) {
            expect(res.solarDay, `${sys.label} skipped/duplicated day on ${dayInfo.dateStr}`).toBe(prevDay + 1);
          } else {
            expect(res.solarDay, `${sys.label} new month did not start at Day 1 on ${dayInfo.dateStr}`).toBe(1);
            expect(prevDay, `${sys.label} previous month ended at wrong length on ${dayInfo.dateStr}`).toBe(prevMonthLen);
          }
        }
        prevRashi = res.rashiIdx;
        prevDay = res.solarDay;
        prevMonthLen = res.monthLength;
      }

      // Perpetual century spot check (1950, 2050, 2150)
      for (const yr of [1950, 2050, 2150]) {
        const resApr = computeRegionalSolarDate({ year: yr, month: 3, day: 18 }, sys.lat, sys.lon, sys.rule);
        expect(resApr.solarDay).toBeGreaterThanOrEqual(1);
        expect(resApr.solarDay).toBeLessThanOrEqual(32);
        expect(resApr.monthLength).toBeGreaterThanOrEqual(29);
        expect(resApr.monthLength).toBeLessThanOrEqual(32);
      }
    }
  });

  it('resolves exact 2026 transitions & historical eras across all 8 Indian calendar systems plus Tamil Nalla Neram', () => {
    // 1. Tamil Nadu (Chennai)
    const jan13Tn = calculateOdiaCalendarDay(new Date(2026, 0, 13), 13.0827, 80.2707, 'tamil_thirukanitha', 'Tamil Nadu');
    const jan14Tn = calculateOdiaCalendarDay(new Date(2026, 0, 14), 13.0827, 80.2707, 'tamil_thirukanitha', 'Tamil Nadu');
    expect(jan13Tn.regionalCalendar.primaryMonthName.en).toBe('Margazhi');
    expect(jan13Tn.regionalCalendar.secondaryEraNumber).toBe(2056);
    expect(jan14Tn.regionalCalendar.primaryMonthName.en).toBe('Thai');
    expect(jan14Tn.regionalCalendar.primaryDayNumber).toBe(1);
    expect(jan14Tn.regionalCalendar.secondaryEraNumber).toBe(2057);

    const apr13Tn = calculateOdiaCalendarDay(new Date(2026, 3, 13), 13.0827, 80.2707, 'tamil_thirukanitha', 'Tamil Nadu');
    const apr14Tn = calculateOdiaCalendarDay(new Date(2026, 3, 14), 13.0827, 80.2707, 'tamil_thirukanitha', 'Tamil Nadu');
    expect(apr13Tn.regionalCalendar.primaryMonthName.en).toBe('Panguni');
    expect(apr13Tn.regionalCalendar.samvatsara?.en).toBe('Vishvavasu');
    expect(apr14Tn.regionalCalendar.primaryMonthName.en).toBe('Chithirai');
    expect(apr14Tn.regionalCalendar.primaryDayNumber).toBe(1);
    expect(apr14Tn.regionalCalendar.samvatsara?.en).toBe('Parabhava');
    expect(apr14Tn.regionalCalendar.secondaryEra?.en).toBe('Thiruvalluvar 2057');

    // Gowri Nalla Neram (good parts of the Gowri Panchangam) across all 7 weekdays: zero overlap with Rahu/Yama!
    for (let d = 0; d < 7; d++) {
      const info = calculateOdiaCalendarDay(new Date(2026, 3, 12 + d), 13.0827, 80.2707, 'tamil_thirukanitha', 'Tamil Nadu');
      const tt = info.regionalCalendar.tamilTimings!;
      expect(tt).toBeDefined();
      const rahuWin: [number, number] = [
        info.advanceMuhurtas!.rahuKaal.startMin,
        info.advanceMuhurtas!.rahuKaal.endMin,
      ];
      const yamaWin: [number, number] = [
        info.advanceMuhurtas!.yamaganda.startMin,
        info.advanceMuhurtas!.yamaganda.endMin,
      ];
      expect(tt.gowriDay.length).toBeGreaterThanOrEqual(3);
      expect(tt.gowriNight.length).toBeGreaterThanOrEqual(4);
      for (const part of [...tt.gowriDay, ...tt.gowriNight]) {
        const slot = part.window;
        const win: [number, number] = [part.startMin, part.endMin];
        expect(slot.or).not.toMatch(DEVA_RE);
        expect(slot.or).not.toMatch(LATIN_RE);
        expect(slot.hi).not.toMatch(ODIA_RE);
        expect(slot.hi).not.toMatch(LATIN_RE);
        expect(slot.en).not.toMatch(ODIA_RE);
        expect(slot.en).not.toMatch(DEVA_RE);
        expect(rangesOverlap(win, rahuWin), `Rahu collision on day offset ${d}: ${slot.en}`).toBe(false);
        expect(rangesOverlap(win, yamaWin), `Yama collision on day offset ${d}: ${slot.en}`).toBe(false);
      }
    }

    // 2. Kerala (Kochi) — Chingam 1 & Kollavarsham ME transition (1201 -> 1202)
    const aug16Kl = calculateOdiaCalendarDay(new Date(2026, 7, 16), 9.9312, 76.2673, 'kerala_kollavarsham', 'Kerala');
    const aug17Kl = calculateOdiaCalendarDay(new Date(2026, 7, 17), 9.9312, 76.2673, 'kerala_kollavarsham', 'Kerala');
    const nov17Kl = calculateOdiaCalendarDay(new Date(2026, 10, 17), 9.9312, 76.2673, 'kerala_kollavarsham', 'Kerala');
    expect(aug16Kl.regionalCalendar.primaryMonthName.en).toBe('Karkidakam');
    expect(aug16Kl.regionalCalendar.primaryEraNumber).toBe(1201);
    expect(aug17Kl.regionalCalendar.primaryMonthName.en).toBe('Chingam');
    expect(aug17Kl.regionalCalendar.primaryDayNumber).toBe(1);
    expect(aug17Kl.regionalCalendar.primaryEraNumber).toBe(1202);
    expect(aug17Kl.regionalCalendar.primaryEra.en).toBe('Kollavarsham 1202 ME');
    expect(nov17Kl.regionalCalendar.primaryMonthName.en).toBe('Vrishchikam');
    expect(nov17Kl.regionalCalendar.primaryDayNumber).toBe(1);

    // 3. West Bengal (Kolkata) — Pohela Boishakh & Bangabda 1432 -> 1433
    const apr14Wb = calculateOdiaCalendarDay(new Date(2026, 3, 14), 22.5726, 88.3639, 'bengal_bangabda', 'West Bengal');
    const apr15Wb = calculateOdiaCalendarDay(new Date(2026, 3, 15), 22.5726, 88.3639, 'bengal_bangabda', 'West Bengal');
    expect(apr14Wb.regionalCalendar.primaryMonthName.en).toBe('Choitro');
    expect(apr14Wb.regionalCalendar.primaryEraNumber).toBe(1432);
    expect(apr15Wb.regionalCalendar.primaryMonthName.en).toBe('Boishakh');
    expect(apr15Wb.regionalCalendar.primaryDayNumber).toBe(1);
    expect(apr15Wb.regionalCalendar.primaryEraNumber).toBe(1433);
    expect(apr15Wb.regionalCalendar.primaryEra.en).toBe('Bangabda 1433');

    // 4. Assam (Guwahati) — 1 Bohag / Rongali Bihu & Bhaskarabda 1432 -> 1433
    const apr14As = calculateOdiaCalendarDay(new Date(2026, 3, 14), 26.1844, 91.7458, 'assam_bhaskarabda', 'Assam');
    const apr15As = calculateOdiaCalendarDay(new Date(2026, 3, 15), 26.1844, 91.7458, 'assam_bhaskarabda', 'Assam');
    expect(apr14As.regionalCalendar.primaryMonthName.en).toBe('Sot');
    expect(apr14As.regionalCalendar.primaryEraNumber).toBe(1432);
    expect(apr15As.regionalCalendar.primaryMonthName.en).toBe('Bohag');
    expect(apr15As.regionalCalendar.primaryDayNumber).toBe(1);
    expect(apr15As.regionalCalendar.primaryEraNumber).toBe(1433);
    expect(apr15As.regionalCalendar.primaryEra.en).toBe('Bhaskarabda 1433');

    // 5. Punjab (Amritsar) — 1 Chet (Nanakshahi 557 -> 558, Bikrami 2082 -> 2083) & 1 Vaisakh
    const mar14Pb = calculateOdiaCalendarDay(new Date(2026, 2, 14), 31.6223, 74.8753, 'punjab_bikrami', 'Punjab');
    const mar15Pb = calculateOdiaCalendarDay(new Date(2026, 2, 15), 31.6223, 74.8753, 'punjab_bikrami', 'Punjab');
    const apr14Pb = calculateOdiaCalendarDay(new Date(2026, 3, 14), 31.6223, 74.8753, 'punjab_bikrami', 'Punjab');
    expect(mar14Pb.regionalCalendar.primaryMonthName.en).toBe('Phagun');
    expect(mar14Pb.regionalCalendar.primaryEraNumber).toBe(557);
    expect(mar14Pb.regionalCalendar.secondaryEraNumber).toBe(2082);
    expect(mar15Pb.regionalCalendar.primaryMonthName.en).toBe('Chet');
    expect(mar15Pb.regionalCalendar.primaryDayNumber).toBe(1);
    expect(mar15Pb.regionalCalendar.primaryEraNumber).toBe(558);
    expect(mar15Pb.regionalCalendar.secondaryEraNumber).toBe(2083);
    expect(apr14Pb.regionalCalendar.primaryMonthName.en).toBe('Vaisakh');
    expect(apr14Pb.regionalCalendar.primaryDayNumber).toBe(1);

    // 6. Gujarat (Ahmedabad) — Kartikadi Vikram Samvat (2082 through Deepavali -> 2083 on Bestu Varas)
    const mar20Gj = calculateOdiaCalendarDay(new Date(2026, 2, 20), 23.0225, 72.5714, 'amanta_west_south', 'Gujarat');
    const nov08Gj = calculateOdiaCalendarDay(new Date(2026, 10, 8), 23.0225, 72.5714, 'amanta_west_south', 'Gujarat');
    const nov10Gj = calculateOdiaCalendarDay(new Date(2026, 10, 10), 23.0225, 72.5714, 'amanta_west_south', 'Gujarat');
    const jan01Gj27 = calculateOdiaCalendarDay(new Date(2027, 0, 1), 23.0225, 72.5714, 'amanta_west_south', 'Gujarat');
    expect(mar20Gj.regionalCalendar.vikramSamvatYear).toBe(2082);
    expect(nov08Gj.festivals.some((f) => f.id === 'deepavali')).toBe(true);
    expect(nov08Gj.regionalCalendar.vikramSamvatYear).toBe(2082);
    expect(nov10Gj.regionalCalendar.vikramSamvatYear).toBe(2083);
    expect(nov10Gj.regionalCalendar.primaryEra.en).toBe('Gujarati Vikram Samvat 2083');
    expect(jan01Gj27.regionalCalendar.vikramSamvatYear).toBe(2083);

    // 7. Chaitra Shukla 1 transition (Maharashtra Shaka 1947->1948 & Rajasthan Vikram Samvat 2082->2083)
    const mar18Mh = calculateOdiaCalendarDay(new Date(2026, 2, 18), 18.5204, 73.8567, 'amanta_west_south', 'Maharashtra');
    const mar19Mh = calculateOdiaCalendarDay(new Date(2026, 2, 19), 18.5204, 73.8567, 'amanta_west_south', 'Maharashtra');
    expect(mar18Mh.regionalCalendar.shakaSamvatYear).toBe(1947);
    expect(mar18Mh.regionalCalendar.vikramSamvatYear).toBe(2082);
    expect(mar18Mh.regionalCalendar.samvatsara?.en).toBe('Vishvavasu');
    expect(mar19Mh.regionalCalendar.shakaSamvatYear).toBe(1948);
    expect(mar19Mh.regionalCalendar.vikramSamvatYear).toBe(2083);
    expect(mar19Mh.regionalCalendar.samvatsara?.en).toBe('Parabhava');

    const mar19Rj = calculateOdiaCalendarDay(new Date(2026, 2, 19), 26.9124, 75.7873, 'kashi_purnimanta', 'Rajasthan');
    expect(mar19Rj.regionalCalendar.vikramSamvatYear).toBe(2083);
    expect(mar19Rj.regionalCalendar.samvatsara?.en).toBe('Parabhava');

    // Sankalpa uses Parabhava & Gujarat Kartikadi accurately
    const gjNovSankalpa = generateVedicSankalpa(nov08Gj, {
      id: 'dist_gujarat_ahmedabad',
      nameOr: 'ଅହମଦାବାଦ (ଗୁଜରାଟ)',
      nameHi: 'अहमदाबाद (गुजरात)',
      nameEn: 'Ahmedabad (Gujarat)',
      lat: 23.0225,
      lon: 72.5714,
      districtOr: 'ଅହମଦାବାଦ',
      stateEn: 'Gujarat',
    });
    expect(gjNovSankalpa.vikramSamvatEn).toBe('Vikram Samvat 2082');

    // Comparison Engine puts native regional edition first and preserves Rajasthan 3 & Odisha 6
    const tnComp = calculatePanjikaComparison(new Date(2026, 3, 14), 13.0827, 80.2707, 'Tamil Nadu');
    expect(tnComp.map((c) => c.edition.id)).toEqual([
      'tamil_thirukanitha',
      'drik_all_india',
      'kashi_purnimanta',
      'amanta_west_south',
    ]);
    const klComp = calculatePanjikaComparison(new Date(2026, 7, 17), 9.9312, 76.2673, 'Kerala');
    expect(klComp[0].edition.id).toBe('kerala_kollavarsham');
    const rjComp = calculatePanjikaComparison(new Date(2026, 10, 15), 26.9124, 75.7873, 'Rajasthan');
    expect(rjComp.map((c) => c.edition.id)).toEqual([
      'drik_all_india',
      'kashi_purnimanta',
      'amanta_west_south',
    ]);
    expect(calculatePanjikaComparison(new Date(2026, 10, 15), 19.8135, 85.8312, 'Odisha')).toHaveLength(6);
  });

  it('renders native calendars, eras, Tamil Nalla Neram, and pure scripts across UI & Printable Wall Calendar for TN, KL, WB, GJ & PB', () => {
    const cases: Array<{
      city: OdishaCityLocation;
      month0: number;
      expectedCalRegex: RegExp;
      expectedEraEn: string;
      expectNallaNeram?: boolean;
    }> = [
      {
        city: {
          id: 'dist_tamil-nadu_chennai',
          nameOr: 'ଚେନ୍ନାଇ (ତାମିଲନାଡ଼ୁ)',
          nameHi: 'चेन्नई (तमिलनाडु)',
          nameEn: 'Chennai (Tamil Nadu)',
          lat: 13.0827,
          lon: 80.2707,
          districtOr: 'ଚେନ୍ନାଇ',
          stateEn: 'Tamil Nadu',
        },
        month0: 3, // April -> Panguni - Chithirai
        expectedCalRegex: /Chithirai|Panguni/,
        expectedEraEn: 'Thiruvalluvar',
        expectNallaNeram: true,
      },
      {
        city: {
          id: 'dist_kerala_ernakulam',
          nameOr: 'ଏର୍ଣ୍ଣାକୁଲମ୍ (କେରଳ)',
          nameHi: 'एर्नाकुलम (केरल)',
          nameEn: 'Ernakulam (Kerala)',
          lat: 9.9312,
          lon: 76.2673,
          districtOr: 'ଏର୍ଣ୍ଣାକୁଲମ୍',
          stateEn: 'Kerala',
        },
        month0: 8, // September -> Chingam - Kanni, full Kollavarsham 1202 ME
        expectedCalRegex: /Chingam/,
        expectedEraEn: 'Kollavarsham 1202 ME',
      },
      {
        city: {
          id: 'dist_west-bengal_kolkata',
          nameOr: 'କୋଲକାତା (ପଶ୍ଚିମବଙ୍ଗ)',
          nameHi: 'कोलकाता (पश्चिम बंगाल)',
          nameEn: 'Kolkata (West Bengal)',
          lat: 22.5726,
          lon: 88.3639,
          districtOr: 'କୋଲକାତା',
          stateEn: 'West Bengal',
        },
        month0: 3, // April -> Choitro - Boishakh, Bangabda 1433
        expectedCalRegex: /Boishakh/,
        expectedEraEn: 'Bangabda 1433',
      },
      {
        city: {
          id: 'dist_gujarat_ahmedabad',
          nameOr: 'ଅହମଦାବାଦ (ଗୁଜରାଟ)',
          nameHi: 'अहमदाबाद (गुजरात)',
          nameEn: 'Ahmedabad (Gujarat)',
          lat: 23.0225,
          lon: 72.5714,
          districtOr: 'ଅହମଦାବାଦ',
          stateEn: 'Gujarat',
        },
        month0: 10, // November -> Kartika (2083 Gujarati VS)
        expectedCalRegex: /Kartika/,
        expectedEraEn: 'Gujarati Vikram Samvat 2083',
      },
      {
        city: {
          id: 'dist_punjab_amritsar',
          nameOr: 'ଅମୃତସର (ପଞ୍ଜାବ)',
          nameHi: 'अमृतसर (पंजाब)',
          nameEn: 'Amritsar (Punjab)',
          lat: 31.6223,
          lon: 74.8753,
          districtOr: 'ଅମୃତସର',
          stateEn: 'Punjab',
        },
        month0: 3, // April -> Chet - Vaisakh, Nanakshahi 558
        expectedCalRegex: /Vaisakh/,
        expectedEraEn: 'Nanakshahi 558',
      },
    ];

    for (const c of cases) {
      const stateEn = c.city.stateEn!;
      const recId = getRecommendedPanjikaForState(stateEn);
      const edition = ALL_PANCHANG_EDITIONS.find((e) => e.id === recId)!;
      saveUserLocation(c.city);

      const daysInMo = new Date(2026, c.month0 + 1, 0).getDate();
      const monthDays = Array.from({ length: daysInMo }, (_, idx) =>
        calculateOdiaCalendarDay(new Date(2026, c.month0, idx + 1), c.city.lat, c.city.lon, edition.id, stateEn)
      );
      const muhurtas = calculateMonthMuhurtas(2026, c.month0, c.city.lat, c.city.lon, edition.id, monthDays, stateEn);

      // 1. Check Front Page & Calendar View in EN
      localStorage.setItem('divyajyoti_lang', 'en');
      localStorage.setItem('divyajyoti_selected_panjika_v1', edition.id);

      const frontVisible = renderToStaticMarkup(
        React.createElement(I18nProvider, null, React.createElement(PanjikaView))
      ).replace(/<[^>]+>/g, ' ');
      expect(frontVisible).not.toMatch(/Kalia Panjika|Kohinoor|Srimandir/);
      if (c.expectNallaNeram) {
        expect(frontVisible).toContain('Nalla Neram');
        expect(frontVisible).toContain('Gowri Nalla Neram');
      }

      const calVisible = renderToStaticMarkup(
        React.createElement(I18nProvider, null, React.createElement(OdiaCalendarView))
      ).replace(/<[^>]+>/g, ' ');
      expect(calVisible).not.toMatch(/Kalia Panjika|Kohinoor|Srimandir|Gajapati Anka/);
      if (c.expectNallaNeram) {
        expect(calVisible).toContain('Gowri Nalla Neram');
      }

      // 2. Check Printable Wall Calendar across OR / HI / EN
      for (const lang of ['or', 'hi', 'en'] as const) {
        const printVisible = renderToStaticMarkup(
          React.createElement(
            I18nProvider,
            null,
            React.createElement(OdiaPrintableWallCalendar, {
              currentYear: 2026,
              currentMonth: c.month0,
              selectedCity: c.city,
              selectedPanjika: edition,
              monthDays,
              monthMuhurtas: muhurtas,
              primaryOdiaSolarMonth: monthDays[14].odiaSolarMonth,
              language: lang,
              isPreviewModal: false,
            })
          )
        ).replace(/<[^>]+>/g, ' ');

        // Zero Odisha leakage
        for (const leak of ['Kalia Panjika', 'କାଳିଆ ପାଞ୍ଜି', 'कालिया पंचांग', 'Gajapati', 'Amli', 'ରତ୍ନସିଂହାସନ']) {
          expect(printVisible, `Leak "${leak}" for ${stateEn} (${lang})`).not.toContain(leak);
        }

        // Script purity in HI & EN prints (Note: lang='hi' must have ZERO Odia script; lang='en' must have ZERO Odia & ZERO Devanagari)
        if (lang === 'hi') {
          expect(printVisible, `Odia glyph leaked into HI print for ${stateEn}`).not.toMatch(ODIA_RE);
        }
        if (lang === 'en') {
          expect(printVisible, `Odia glyph leaked into EN print for ${stateEn}`).not.toMatch(ODIA_RE);
          expect(printVisible, `Devanagari glyph leaked into EN print for ${stateEn}`).not.toMatch(DEVA_RE);
          expect(printVisible).toMatch(c.expectedCalRegex);
          expect(printVisible).toContain(c.expectedEraEn);
        }
      }
    }
  });
});
