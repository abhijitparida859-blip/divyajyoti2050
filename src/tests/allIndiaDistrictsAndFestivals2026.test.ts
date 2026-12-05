import React from 'react';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { I18nProvider } from '../localization/i18n';
import { OdiaCalendarView } from '../components/calendar/OdiaCalendarView';
import { OdiaPrintableWallCalendar } from '../components/calendar/OdiaPrintableWallCalendar';
import { PanjikaView } from '../components/panjika/PanjikaView';
import { Header } from '../components/layout/Header';
import {
  ALL_PANCHANG_EDITIONS,
  calculateOdiaCalendarDay,
  calculateMonthMuhurtas,
  calculatePanjikaComparison,
  formatCityWithState,
  generateVedicSankalpa,
  getRecommendedPanjikaForState,
  ODISHA_CITIES,
  stripStateSuffix,
  type OdishaCityLocation,
} from '../core/panjika/odia_calendar_engine';
import {
  OFFICIAL_INDIA_DISTRICTS_BY_STATE,
  OFFICIAL_TOTAL_STATES,
  OFFICIAL_TOTAL_DISTRICTS,
  resolveCanonicalDistrictAndState,
} from '../core/geo/indiaOfficialDistricts';
import {
  getAllIndiaStatesAsync,
  getDistrictsForStateAsync,
  getIndiaCatalogMetaAsync,
  searchPanIndiaOfflineAsync,
} from '../core/geo/indiaOfflineSearch';
import {
  healSavedUserLocation,
  saveUserLocation,
  getSavedUserLocation,
} from '../core/geo/mobileLocationService';
import { transliterateName } from '../localization/nameTransliteration';

const ODIA_RE = /[\u0B00-\u0B7F]/;
const DEVA_RE = /[\u0900-\u097F]/;
const LATIN_RE = /[A-Za-z]/;
const POSTAL_TAG_RE = /\((BH|CGH|HP|MH|UP|MP|RJ|GJ|WB|BR|JH|KA|TN|AP|TS|KL|PB|HR|UK|AS)\)/;

const EXPECTED_OFFICIAL_STATE_COUNTS: Record<string, number> = {
  'Andaman and Nicobar Islands': 3,
  'Andhra Pradesh': 26,
  'Arunachal Pradesh': 27,
  'Assam': 35,
  'Bihar': 38,
  'Chandigarh': 1,
  'Chhattisgarh': 33,
  'Dadra and Nagar Haveli and Daman and Diu': 3,
  'Delhi': 11,
  'Goa': 2,
  'Gujarat': 33,
  'Haryana': 22,
  'Himachal Pradesh': 12,
  'Jammu and Kashmir': 20,
  'Jharkhand': 24,
  'Karnataka': 31,
  'Kerala': 14,
  'Ladakh': 2,
  'Lakshadweep': 1,
  'Madhya Pradesh': 55,
  'Maharashtra': 36,
  'Manipur': 16,
  'Meghalaya': 12,
  'Mizoram': 11,
  'Nagaland': 16,
  'Odisha': 30,
  'Puducherry': 4,
  'Punjab': 23,
  'Rajasthan': 41,
  'Sikkim': 6,
  'Tamil Nadu': 38,
  'Telangana': 33,
  'Tripura': 8,
  'Uttar Pradesh': 75,
  'Uttarakhand': 13,
  'West Bengal': 23,
};

function scanYear2026(lat: number, lon: number, editionId: string, stateEn: string) {
  const festivalDates: Record<string, string[]> = {};
  const sankrantiNamesEn: string[] = [];
  const adhikaDates: string[] = [];
  const beshaDates: string[] = [];

  for (let i = 0; i < 365; i++) {
    const dt = new Date(2026, 0, 1 + i);
    const info = calculateOdiaCalendarDay(dt, lat, lon, editionId, stateEn);
    const ds = info.dateStr;
    if (info.isAdhikaMasa) adhikaDates.push(ds);
    if (info.isSankranti && info.sankrantiName?.en) {
      sankrantiNamesEn.push(info.sankrantiName.en);
    }
    if (info.jagannathBesha) beshaDates.push(ds);
    for (const f of info.festivals) {
      if (!festivalDates[f.id]) festivalDates[f.id] = [];
      festivalDates[f.id].push(ds);
    }
  }
  return { festivalDates, sankrantiNamesEn, adhikaDates, beshaDates };
}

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

describe('All-India Official 36 States / 778 Districts & 2026 Panchang Audit', () => {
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

  it('validates all 36 States/UTs and all 778 official LGD districts with pure OR/HI/EN scripts and zero broken tokens', async () => {
    expect(OFFICIAL_TOTAL_STATES).toBe(36);
    expect(OFFICIAL_TOTAL_DISTRICTS).toBe(778);

    const states = await getAllIndiaStatesAsync();
    const meta = await getIndiaCatalogMetaAsync();
    expect(states).toHaveLength(36);
    expect(meta.totalStates).toBe(36);
    expect(meta.totalDistricts).toBe(778);

    let totalOfflineDistricts = 0;
    for (const state of states) {
      const expectedCount = EXPECTED_OFFICIAL_STATE_COUNTS[state.en];
      expect(expectedCount, `Missing expected count for ${state.en}`).toBeDefined();
      expect(OFFICIAL_INDIA_DISTRICTS_BY_STATE[state.en]).toHaveLength(expectedCount);

      const offlineDistricts = await getDistrictsForStateAsync(state.en);
      expect(offlineDistricts, `District count mismatch for ${state.en}`).toHaveLength(expectedCount);
      totalOfflineDistricts += offlineDistricts.length;

      const seenEn = new Set<string>();
      for (const d of offlineDistricts) {
        expect(d.stateEn).toBe(state.en);
        expect(seenEn.has(d.en.toLowerCase()), `Duplicate district ${d.en} in ${state.en}`).toBe(false);
        seenEn.add(d.en.toLowerCase());

        expect(d.en).not.toMatch(POSTAL_TAG_RE);
        expect(d.en).not.toMatch(ODIA_RE);
        expect(d.en).not.toMatch(DEVA_RE);
        if (d.en !== 'NTR') {
          expect(d.en === d.en.toUpperCase() && /[A-Z]/.test(d.en), `ALL-CAPS district ${d.en}`).toBe(false);
        }

        expect(d.hi.length).toBeGreaterThan(0);
        expect(d.hi).not.toMatch(ODIA_RE);
        expect(d.hi).not.toMatch(LATIN_RE);

        expect(d.or.length).toBeGreaterThan(0);
        expect(d.or).not.toMatch(DEVA_RE);
        expect(d.or).not.toMatch(LATIN_RE);

        // Regression checks on previously garbled district names
        expect(d.or).not.toMatch(/ଖୋର୍ଦ(?!୍ଧ)/);
        expect(d.or).not.toContain('ଆନଗୋଳ');
        expect(d.or).not.toContain('ଚାନ୍ଦିଗଡ଼');
        expect(d.or).not.toContain('ବକ୍ସାର୍');
        expect(d.or).not.toContain('କଛ୍');
        expect(d.or).not.toContain('ଅଳୀଗଡ଼');

        expect(Number.isFinite(d.lat)).toBe(true);
        expect(Number.isFinite(d.lon)).toBe(true);
      }
    }
    expect(totalOfflineDistricts).toBe(778);

    // Cross-state fix: Peddapalli belongs to Telangana (NOT Andhra Pradesh)
    const apDistricts = await getDistrictsForStateAsync('Andhra Pradesh');
    const tsDistricts = await getDistrictsForStateAsync('Telangana');
    expect(apDistricts.some((d) => d.en === 'Peddapalli')).toBe(false);
    expect(tsDistricts.some((d) => d.en === 'Peddapalli')).toBe(true);

    // Assam Hojai typo fixed
    const assamDistricts = await getDistrictsForStateAsync('Assam');
    const hojai = assamDistricts.find((d) => d.en === 'Hojai');
    expect(hojai?.hi).toBe('होजाई');
    expect(hojai?.or).toBe('ହୋଜାଇ');
  });

  it('normalizes offline search, PIN results, transliteration, city+state formatting, and saved-location healing', async () => {
    const resolvedPedda = resolveCanonicalDistrictAndState('Peddapalli', 'Andhra Pradesh');
    expect(resolvedPedda.stateEn).toBe('Telangana');
    expect(resolvedPedda.district?.en).toBe('Peddapalli');

    const peddaHits = await searchPanIndiaOfflineAsync('Peddapalli', 10);
    expect(peddaHits.length).toBeGreaterThan(0);
    expect(peddaHits[0].state.en).toBe('Telangana');

    const buxarHits = await searchPanIndiaOfflineAsync('Buxar', 10);
    expect(buxarHits[0].state.en).toBe('Bihar');
    expect(buxarHits[0].name.hi).toBe('बक्सर');
    expect(buxarHits[0].name.or).toBe('ବକ୍ସର');

    const khordhaHits = await searchPanIndiaOfflineAsync('Khordha', 10);
    expect(khordhaHits[0].state.en).toBe('Odisha');
    expect(khordhaHits[0].name.or).toBe('ଖୋର୍ଦ୍ଧା');

    const pinHits = await searchPanIndiaOfflineAsync('754132', 5);
    expect(pinHits.length).toBeGreaterThan(0);
    expect(pinHits[0].state.en).toBe('Odisha');

    // Transliteration fixes ('x' and '-garh')
    const buxarRes = transliterateName('Buxar');
    expect(buxarRes.hi).not.toMatch(LATIN_RE);
    expect(buxarRes.hi).toBe('बक्सर');
    expect(transliterateName('Chittorgarh').hi).toContain('गढ़');
    expect(transliterateName('Chittorgarh').or).toContain('ଗଡ଼');

    // Zero duplicate "(State), State" or "Chandigarh, Chandigarh"
    expect(stripStateSuffix('Pune (Maharashtra)', 'Maharashtra')).toBe('Pune');
    expect(formatCityWithState('Pune (Maharashtra)', 'Maharashtra')).toBe('Pune, Maharashtra');
    expect(formatCityWithState('Chandigarh', 'Chandigarh')).toBe('Chandigarh');
    expect(formatCityWithState('Chandigarh • PIN 160001', 'Chandigarh')).toBe('Chandigarh • PIN 160001');

    // Heal stale saved location from before Peddapalli/Tamil Nadu fixes
    const staleLoc: OdishaCityLocation = {
      id: 'dist_andhra-pradesh_peddapalli',
      nameOr: 'ପେଦ୍ଦାପଲ୍ଲୀ (ଆନ୍ଧ୍ର ପ୍ରଦେଶ)',
      nameHi: 'पेद्दापल्ली (आंध्र प्रदेश)',
      nameEn: 'Peddapalli (Andhra Pradesh)',
      lat: 18.616,
      lon: 79.383,
      districtOr: 'ପେଦ୍ଦାପଲ୍ଲୀ',
      stateEn: 'Andhra Pradesh',
    };
    const healed = healSavedUserLocation(staleLoc);
    expect(healed.stateEn).toBe('Telangana');
    expect(healed.nameEn).toContain('Telangana');

    saveUserLocation(staleLoc);
    const loaded = getSavedUserLocation();
    expect(loaded?.stateEn).toBe('Telangana');

    const khordhaPinLoc: OdishaCityLocation = {
      id: 'pin_752055',
      nameOr: 'ଖୋର୍ଦ୍ଧା • 752055',
      nameHi: 'खोर्धा • 752055',
      nameEn: 'Khordha • PIN 752055',
      lat: 20.18,
      lon: 85.62,
      districtOr: 'ଖୋର୍ଦ୍ଧା',
      stateEn: 'Odisha',
    };
    const healedKhordha = healSavedUserLocation(khordhaPinLoc);
    expect(healedKhordha.nameOr).toBe('ଖୋର୍ଦ୍ଧା • 752055');
    expect(healedKhordha.districtOr).toBe('ଖୋର୍ଦ୍ଧା');
  });

  it('computes 100% accurate 2026 Adhika Jyestha, single-day lunar festivals, Sanskrit Sankranti names, and regional isolation across 9 states', () => {
    const sampleStates = [
      { stateEn: 'Odisha', editionId: 'kohinoor', lat: 20.2961, lon: 85.8245 },
      { stateEn: 'Maharashtra', editionId: 'amanta_west_south', lat: 19.076, lon: 72.8777 },
      { stateEn: 'Uttar Pradesh', editionId: 'kashi_purnimanta', lat: 25.3176, lon: 82.9739 },
      { stateEn: 'West Bengal', editionId: 'drik_all_india', lat: 22.5726, lon: 88.3639 },
      { stateEn: 'Tamil Nadu', editionId: 'drik_all_india', lat: 13.0827, lon: 80.2707 },
      { stateEn: 'Kerala', editionId: 'drik_all_india', lat: 8.5241, lon: 76.9366 },
      { stateEn: 'Gujarat', editionId: 'amanta_west_south', lat: 23.0225, lon: 72.5714 },
      { stateEn: 'Punjab', editionId: 'drik_all_india', lat: 30.7333, lon: 76.7794 },
      { stateEn: 'Assam', editionId: 'drik_all_india', lat: 26.1445, lon: 91.7362 },
    ] as const;

    const scans = sampleStates.map((s) => ({
      ...s,
      ...scanYear2026(s.lat, s.lon, s.editionId, s.stateEn),
    }));

    const odisha = scans.find((s) => s.stateEn === 'Odisha')!;
    // Adhika Jyestha detection in May-June 2026
    expect(odisha.adhikaDates.length).toBeGreaterThanOrEqual(28);
    expect(odisha.adhikaDates).toContain('2026-05-20');
    expect(odisha.adhikaDates).toContain('2026-06-14');
    expect(odisha.adhikaDates).not.toContain('2026-05-16');
    expect(odisha.adhikaDates).not.toContain('2026-06-30');

    // Solar Raja Parba remains on exact June 2026 dates despite Adhika Jyestha (Raja Sankranti 15 June)
    expect(odisha.festivalDates['pahili_raja']).toEqual(['2026-06-14']);
    expect(odisha.festivalDates['raja_sankranti']).toEqual(['2026-06-15']);
    expect(odisha.festivalDates['shesa_raja']).toEqual(['2026-06-16']);
    expect(odisha.festivalDates['basumati_snana']).toEqual(['2026-06-17']);
    expect(odisha.festivalDates['sabitri_amavasya']).toEqual(['2026-05-16']);
    expect(odisha.festivalDates['snana_purnima']).toEqual(['2026-06-30']);

    // Sanskrit Sankranti names (never Western Zodiac)
    const allSankrantisJoined = odisha.sankrantiNamesEn.join(' ');
    expect(allSankrantisJoined).toContain('Kumbha');
    expect(allSankrantisJoined).toContain('Tula');
    expect(allSankrantisJoined).toContain('Vrishchika');
    expect(allSankrantisJoined).not.toMatch(/\b(Aquarius|Libra|Scorpio|Capricorn|Sagittarius|Aries|Taurus)\b/);

    for (const s of scans) {
      expect(s.festivalDates['janmashtami'], `Janmashtami in ${s.stateEn}`).toEqual(['2026-09-04']);
      expect(s.festivalDates['deepavali'], `Deepavali in ${s.stateEn}`).toEqual(['2026-11-08']);
      expect(s.festivalDates['rama_navami'], `Rama Navami in ${s.stateEn}`).toEqual(['2026-03-26']);
      expect(s.festivalDates['dhanteras'], `Dhanteras in ${s.stateEn}`).toEqual(['2026-11-06']);

      if (s.stateEn === 'Maharashtra') {
        expect(s.festivalDates['gudi_padwa']).toEqual(['2026-03-19']);
      }
      if (s.stateEn === 'Tamil Nadu') {
        expect(s.festivalDates['varalakshmi_vratam']).toEqual(['2026-08-21']);
        // Thirukanitha / Drik: Makara transit 3:13 PM on 14 Jan, before sunset → Thai 1 = 14 Jan
        // (the 2026 TN gazette, which follows the Vakya almanac, kept the holiday on 15 Jan).
        expect(s.festivalDates['thai_pongal']).toEqual(['2026-01-14']);
      }
      if (s.stateEn !== 'Odisha') {
        expect(s.beshaDates, `Jagannath Besha leaked into ${s.stateEn}`).toEqual([]);
        expect(s.festivalDates['raja_sankranti']).toBeUndefined();
        expect(s.festivalDates['nuakhai']).toBeUndefined();
        expect(s.festivalDates['prathamastami']).toBeUndefined();
      }
    }
  });

  it('produces pure trilingual ShubhaMuhurta fields without script leaks and suppresses major samskaras during Adhika Masa', () => {
    const mayMuhurtas = calculateMonthMuhurtas(2026, 4, 19.076, 72.8777, 'amanta_west_south', undefined, 'Maharashtra');
    expect(mayMuhurtas.length).toBeGreaterThan(0);

    const juneMuhurtas = calculateMonthMuhurtas(2026, 5, 19.076, 72.8777, 'amanta_west_south', undefined, 'Maharashtra');
    const suppressedTypes = new Set(['vivaha', 'bratopanayana', 'gruhapravesha', 'bhoomipuja']);

    for (const m of [...mayMuhurtas, ...juneMuhurtas]) {
      const dayInfo = calculateOdiaCalendarDay(m.date, 19.076, 72.8777, 'amanta_west_south', 'Maharashtra');
      if (dayInfo.isAdhikaMasa) {
        expect(suppressedTypes.has(m.type), `${m.type} allowed on Adhika Masa date ${m.dateStr}`).toBe(false);
      }

      // Hindi fields pure (zero Odia)
      expect(m.solarDateHi).toBeTruthy();
      expect(m.tithiNameHi).toBeTruthy();
      expect(m.nakshatraNameHi).toBeTruthy();
      expect(m.shubhaLagnaHi).toBeTruthy();
      expect(m.timeWindowHi).toBeTruthy();
      expect(m.solarDateHi).not.toMatch(ODIA_RE);
      expect(m.tithiNameHi).not.toMatch(ODIA_RE);
      expect(m.nakshatraNameHi).not.toMatch(ODIA_RE);
      expect(m.shubhaLagnaHi).not.toMatch(ODIA_RE);
      expect(m.timeWindowHi).not.toMatch(ODIA_RE);

      // English fields pure (zero Odia/Devanagari)
      expect(m.solarDateEn).toBeTruthy();
      expect(m.shubhaLagnaEn).toBeTruthy();
      expect(m.timeWindowEn).toBeTruthy();
      expect(m.solarDateEn).not.toMatch(ODIA_RE);
      expect(m.solarDateEn).not.toMatch(DEVA_RE);
      expect(m.shubhaLagnaEn).not.toMatch(ODIA_RE);
      expect(m.shubhaLagnaEn).not.toMatch(DEVA_RE);
      expect(m.timeWindowEn).not.toMatch(ODIA_RE);
      expect(m.timeWindowEn).not.toMatch(DEVA_RE);
    }
  });

  it('isolates UI tabs and printable wall calendar branding cleanly for non-Odisha states without duplicating state names', () => {
    const puneCity: OdishaCityLocation = {
      id: 'dist_maharashtra_pune',
      nameOr: 'ପୁଣେ (ମହାରାଷ୍ଟ୍ର)',
      nameHi: 'पुणे (महाराष्ट्र)',
      nameEn: 'Pune (Maharashtra)',
      lat: 18.5204,
      lon: 73.8567,
      districtOr: 'ପୁଣେ',
      stateEn: 'Maharashtra',
    };

    // Simulate stale Odisha panjika left in storage while Pune is saved
    localStorage.setItem('divyajyoti_lang', 'or');
    localStorage.setItem('divyajyoti_selected_panjika_v1', 'kohinoor');
    saveUserLocation(puneCity);

    const viewHtml = renderToStaticMarkup(
      React.createElement(I18nProvider, null, React.createElement(OdiaCalendarView))
    );
    const recId = getRecommendedPanjikaForState('Maharashtra');
    const recEdition = ALL_PANCHANG_EDITIONS.find((e) => e.id === recId)!;
    expect(viewHtml).not.toContain('ଶ୍ରୀମନ୍ଦିର ନୀତି ଓ ଭୋଗ');
    expect(viewHtml).not.toContain('ପୁଣେ (ମହାରାଷ୍ଟ୍ର), ମହାରାଷ୍ଟ୍ର');
    expect(viewHtml).toContain(recEdition.nameOr);

    // Check Printable Wall Calendar across all 3 languages for Pune
    const days = Array.from({ length: 30 }, (_, idx) =>
      calculateOdiaCalendarDay(new Date(2026, 10, idx + 1), puneCity.lat, puneCity.lon, recEdition.id, 'Maharashtra')
    );
    const muhurtas = calculateMonthMuhurtas(2026, 10, puneCity.lat, puneCity.lon, recEdition.id, days, 'Maharashtra');

    for (const lang of ['or', 'hi', 'en'] as const) {
      localStorage.setItem('divyajyoti_lang', lang);
      const printHtml = renderToStaticMarkup(
        React.createElement(
          I18nProvider,
          null,
          React.createElement(OdiaPrintableWallCalendar, {
            currentYear: 2026,
            currentMonth: 10,
            selectedCity: puneCity,
            selectedPanjika: recEdition,
            monthDays: days,
            monthMuhurtas: muhurtas,
            primaryOdiaSolarMonth: days[14].odiaSolarMonth,
            language: lang,
            isPreviewModal: false,
          })
        )
      );

      const visiblePrint = printHtml.replace(/<[^>]+>/g, ' ');
      expect(visiblePrint).not.toContain('Pune (Maharashtra), Maharashtra');
      expect(visiblePrint).not.toContain('पुणे (महाराष्ट्र), महाराष्ट्र');
      expect(visiblePrint).not.toContain('ପୁଣେ (ମହାରାଷ୍ଟ୍ର), ମହାରାଷ୍ଟ୍ର');
      expect(visiblePrint).not.toContain('Kalia Panjika');
      expect(visiblePrint).not.toContain('କାଳିଆ ପାଞ୍ଜି');
      expect(visiblePrint).not.toContain('कालिया पंचांग');
      expect(visiblePrint).not.toContain('ନୀଳାଦ୍ରୌ');

      if (lang === 'en') expect(visiblePrint).toContain('DivyaJyoti Vedic Panchang');
      if (lang === 'hi') expect(visiblePrint).toContain('दिव्यज्योति वैदिक पंचांग');
      if (lang === 'or') expect(visiblePrint).toContain('ଦିବ୍ୟଜ୍ୟୋତି ବୈଦିକ ପଞ୍ଚାଙ୍ଗ');
    }

    // Same-name UT (Chandigarh) never renders "Chandigarh, Chandigarh"
    const chdCity: OdishaCityLocation = {
      id: 'dist_chandigarh_chandigarh',
      nameOr: 'ଚଣ୍ଡିଗଡ଼',
      nameHi: 'चंडीगढ़',
      nameEn: 'Chandigarh',
      lat: 30.7333,
      lon: 76.7794,
      districtOr: 'ଚଣ୍ଡିଗଡ଼',
      stateEn: 'Chandigarh',
    };
    const chdEd = ALL_PANCHANG_EDITIONS.find((e) => e.id === 'drik_all_india')!;
    const chdDays = Array.from({ length: 30 }, (_, idx) =>
      calculateOdiaCalendarDay(new Date(2026, 10, idx + 1), chdCity.lat, chdCity.lon, chdEd.id, 'Chandigarh')
    );
    const chdMuh = calculateMonthMuhurtas(2026, 10, chdCity.lat, chdCity.lon, chdEd.id, chdDays, 'Chandigarh');
    localStorage.setItem('divyajyoti_lang', 'en');
    const chdPrintHtml = renderToStaticMarkup(
      React.createElement(
        I18nProvider,
        null,
        React.createElement(OdiaPrintableWallCalendar, {
          currentYear: 2026,
          currentMonth: 10,
          selectedCity: chdCity,
          selectedPanjika: chdEd,
          monthDays: chdDays,
          monthMuhurtas: chdMuh,
          primaryOdiaSolarMonth: chdDays[14].odiaSolarMonth,
          language: 'en',
          isPreviewModal: false,
        })
      )
    );
    expect(chdPrintHtml).not.toContain('Chandigarh, Chandigarh');
  });

  it('Phase 1: enforces zero-gibberish village/PIN search across 754132, 302001 & multi-state PINs plus ng transliteration fix', async () => {
    // 1. 754132 (Raghunathpur + rural BOs in Jagatsinghpur, Odisha)
    const pin754132 = await searchPanIndiaOfflineAsync('754132', 20);
    expect(pin754132.length).toBeGreaterThanOrEqual(6);
    const raghu = pin754132[0];
    expect(raghu.name.en).toBe('Raghunathpur');
    expect(raghu.name.or).toBe('ରଘୁନାଥପୁର');
    expect(raghu.name.hi).toBe('रघुनाथपुर');
    expect(raghu.district?.or).toBe('ଜଗତସିଂହପୁର');
    expect(raghu.state.or).toBe('ଓଡ଼ିଶା');

    const joined754Or = pin754132.map((p) => p.name.or).join(' | ');
    const joined754Hi = pin754132.map((p) => p.name.hi).join(' | ');
    expect(joined754Or).not.toContain('ଜଗସିଂହପୁର');
    expect(joined754Or).not.toContain('ସମଙ');
    expect(joined754Or).not.toContain('ସମଟ');
    expect(joined754Or).not.toContain('ସିର୍ଲୋନବଗ୍ରମ');
    expect(joined754Or).not.toContain('ପୁରନ ଓଦପଦ');
    expect(joined754Or).not.toContain('ଗୋଥନ');
    expect(joined754Hi).not.toContain('सिरलोनबग्रम');

    for (const rural of ['Samanga', 'Sirlonabagram', 'Purana Odapada', 'Kalarabank', 'Gothina']) {
      const hit = pin754132.find((p) => p.name.en === rural);
      expect(hit, `Missing ${rural} in PIN 754132`).toBeDefined();
      expect(hit!.name.or).toBe(rural);
      expect(hit!.name.hi).toBe(rural);
      expect(hit!.district?.or).toBe('ଜଗତସିଂହପୁର');
      expect(hit!.state.or).toBe('ଓଡ଼ିଶା');
    }

    // 2. 302001 (Jaipur, Rajasthan) — Jaipur clean, Purani Basti strips "(Jaipur)", M.I.Road / C.P.M.G clean
    const pin302001 = await searchPanIndiaOfflineAsync('302001', 20);
    expect(pin302001.length).toBeGreaterThanOrEqual(3);
    expect(pin302001[0].name.en).toBe('Jaipur');
    expect(pin302001[0].name.hi).toBe('जयपुर');
    expect(pin302001[0].name.or).toBe('ଜୟପୁର');
    expect(pin302001[0].state.en).toBe('Rajasthan');
    expect(pin302001[0].state.hi).toBe('राजस्थान');
    expect(pin302001[0].state.or).toBe('ରାଜସ୍ଥାନ');

    const puraniBasti = pin302001.find((p) => p.name.en === 'Purani Basti');
    expect(puraniBasti).toBeDefined();
    expect(puraniBasti!.name.en).not.toContain('(Jaipur)');
    const miRoad = pin302001.find((p) => p.name.en === 'M.I.Road');
    expect(miRoad).toBeDefined();
    expect(miRoad!.name.hi).toBe('M.I.Road');
    expect(miRoad!.name.or).toBe('M.I.Road');

    // 3. Multi-state PIN sweep: ZERO bare ङ or bare ଙ in any returned label
    const multiPins = ['110001', '400001', '600001', '700001', '221001', '682001', '781001', '194101', '302001', '754132'];
    for (const pin of multiPins) {
      const hits = await searchPanIndiaOfflineAsync(pin, 20);
      expect(hits.length).toBeGreaterThan(0);
      for (const h of hits) {
        const texts = [
          h.name.hi,
          h.name.or,
          h.district?.hi || '',
          h.district?.or || '',
          h.state.hi,
          h.state.or,
        ];
        for (const txt of texts) {
          expect(txt, `Bare ङ found in PIN ${pin}: ${txt}`).not.toMatch(/[ङ](?!्)/);
          expect(txt, `Bare ଙ found in PIN ${pin}: ${txt}`).not.toMatch(/[ଙ](?!୍)/);
        }
      }
    }

    // 4. nameTransliteration ng fix
    const sang = transliterateName('Sangeeta');
    expect(sang.hi).not.toMatch(/[ङ](?!्)/);
    expect(sang.or).not.toMatch(/[ଙ](?!୍)/);
    const smg = transliterateName('Samanga');
    expect(smg.hi).not.toMatch(/[ङ](?!्)/);
    expect(smg.or).not.toMatch(/[ଙ](?!୍)/);
  });

  it('Phase 2: guarantees zero Odisha leakage for Jaipur (Rajasthan) across Engine, Front Page Hero/Panjika, Header, Calendar & Print while preserving Odisha defaults', () => {
    const jaipurLoc: OdishaCityLocation = {
      id: 'dist_rajasthan_jaipur',
      nameOr: 'ଜୟପୁର (ରାଜସ୍ଥାନ)',
      nameHi: 'जयपुर (राजस्थान)',
      nameEn: 'Jaipur (Rajasthan)',
      lat: 26.9124,
      lon: 75.7873,
      districtOr: 'ଜୟପୁର',
      stateEn: 'Rajasthan',
    };

    // 1. Sankalpa & Comparison Engine (Rajasthan vs Odisha)
    const nov2026Date = new Date(2026, 10, 15);
    const jaipurDay = calculateOdiaCalendarDay(
      nov2026Date,
      jaipurLoc.lat,
      jaipurLoc.lon,
      'kashi_purnimanta',
      'Rajasthan'
    );
    expect(jaipurDay.jagannathBesha).toBeUndefined();

    const jaipurSankalpa = generateVedicSankalpa(jaipurDay, jaipurLoc);
    expect(jaipurSankalpa.isOdishaContext).toBe(false);
    expect(jaipurSankalpa.gajapatiAnka).toBe('');
    expect(jaipurSankalpa.amliSala).toBe('');
    expect(jaipurSankalpa.sanskritMantra).toContain('ରାଜସ୍ଥାନ');
    expect(jaipurSankalpa.sanskritMantra).toContain('ଜୟପୁର');
    for (const forbidden of ['ଉତ୍କଳ', 'ଶ୍ରୀପୁରୁଷୋତ୍ତମ', 'ଶ୍ରୀଜଗନ୍ନାଥ', 'ଦିବ୍ୟସିଂହଦେବ', 'ଅଙ୍କ', 'ଆମଳି', 'ସାଲ']) {
      expect(jaipurSankalpa.sanskritMantra).not.toContain(forbidden);
      expect(jaipurSankalpa.odiaExplanation).not.toContain(forbidden);
    }
    expect(jaipurSankalpa.sanskritMantraHi).toContain('राजस्थान');
    expect(jaipurSankalpa.sanskritMantraHi).toContain('जयपुर');
    expect(jaipurSankalpa.sanskritMantraHi).not.toContain('उत्कल');
    expect(jaipurSankalpa.sanskritMantraHi).not.toContain('दिव्यसिंहदेव');
    expect(jaipurSankalpa.explanationHi).toContain('जयपुर');
    expect(jaipurSankalpa.explanationEn).toContain('Jaipur');

    // Also verify lazy day.sankalpa getter respects non-Odisha stateEn
    const lazySankalpa = jaipurDay.sankalpa!;
    expect(lazySankalpa.isOdishaContext).toBe(false);
    expect(lazySankalpa.sanskritMantra).not.toContain('ଉତ୍କଳ');
    expect(lazySankalpa.sanskritMantra).not.toContain('ପୁରୀ');

    // Verify Puri (Odisha) preserves full authentic Sankalpa
    const puriDay = calculateOdiaCalendarDay(nov2026Date, 19.8135, 85.8312, 'kohinoor', 'Odisha');
    const puriSankalpa = generateVedicSankalpa(puriDay, ODISHA_CITIES[0]);
    expect(puriSankalpa.isOdishaContext).toBe(true);
    expect(puriSankalpa.sanskritMantra).toContain('ଉତ୍କଳପ୍ରଦେଶେ');
    expect(puriSankalpa.sanskritMantra).toContain('ଶ୍ରୀପୁରୁଷୋତ୍ତମକ୍ଷେତ୍ରେ');
    expect(puriSankalpa.gajapatiAnka).toContain('ଅଙ୍କ');
    expect(puriSankalpa.amliSala).toContain('ସାଲ');

    // Comparison Engine: Rajasthan returns 3 Pan-India editions; Odisha returns all 6 Odisha editions
    const rajComp = calculatePanjikaComparison(nov2026Date, jaipurLoc.lat, jaipurLoc.lon, 'Rajasthan');
    expect(rajComp.map((c) => c.edition.id)).toEqual([
      'drik_all_india',
      'kashi_purnimanta',
      'amanta_west_south',
    ]);
    for (const c of rajComp) {
      const dump = `${c.edition.nameOr}|${c.vrataRuleOr}|${c.vrataRuleHi}|${c.vrataRuleEn}|${c.srimandirNitiOr}|${c.traditionNoteHi}|${c.traditionNoteEn}|${c.authorityEndorsementOr}`;
      for (const bad of ['କୋହିନୂର', 'ଖଡ଼ିରତ୍ନ', 'ଶ୍ରୀମନ୍ଦିର', 'କଟକ', 'ପୁରୀ', 'ଯାଜପୁର', 'Srimandir']) {
        expect(dump).not.toContain(bad);
      }
    }
    const odishaComp = calculatePanjikaComparison(nov2026Date, 19.8135, 85.8312, 'Odisha');
    expect(odishaComp).toHaveLength(6);

    // 2. Full Trilingual SSR UI Audit for Jaipur (Rajasthan) across Header, Front Page (PanjikaView) & Calendar+Print+SevaMandala
    saveUserLocation(jaipurLoc);
    for (const lang of ['or', 'hi', 'en'] as const) {
      localStorage.setItem('divyajyoti_lang', lang);

      const headerVisible = renderToStaticMarkup(
        React.createElement(I18nProvider, null, React.createElement(Header))
      ).replace(/<[^>]+>/g, ' ');
      expect(headerVisible).not.toContain('Kalia Panjika');
      expect(headerVisible).not.toContain('କାଳିଆ ପାଞ୍ଜି');
      expect(headerVisible).not.toContain('कालिया पंचांग');
      if (lang === 'or') expect(headerVisible).toContain('ଦିବ୍ୟଜ୍ୟୋତି ବୈଦିକ ପଞ୍ଚାଙ୍ଗ');
      if (lang === 'hi') expect(headerVisible).toContain('दिव्यज्योति वैदिक पंचांग');
      if (lang === 'en') expect(headerVisible).toContain('DivyaJyoti Vedic Panchang');

      const panjikaVisible = renderToStaticMarkup(
        React.createElement(I18nProvider, null, React.createElement(PanjikaView))
      ).replace(/<[^>]+>/g, ' ');
      if (lang === 'or') {
        expect(panjikaVisible).toContain('ଜୟପୁର');
        expect(panjikaVisible).toContain('ବୈଦିକ ଦିବ୍ୟ କାଳଚକ୍ର');
      } else if (lang === 'hi') {
        expect(panjikaVisible).toContain('जयपुर');
        expect(panjikaVisible).toContain('वैदिक दिव्य कालचक्र');
      } else {
        expect(panjikaVisible).toContain('Jaipur');
        expect(panjikaVisible).toContain('Vedic 3D Kalachakra');
      }
      for (const leak of [
        'Srimandir 3D Kalachakra',
        'ଶ୍ରୀମନ୍ଦିର ଦିବ୍ୟ କାଳଚକ୍ର',
        'श्रीमंदिर दिव्य कालचक्र',
        'Odia Belas',
        'ଓଡ଼ିଆ ବେଳା',
        'ଓଡ଼ିଆ ଶୁଭ/ଅଶୁଭ ବେଳା',
        'ओड़िया शुभ/अशुभ बेला',
        'Upcoming Authentic Odia Festivals',
        'ଆଗାମୀ ଓଡ଼ିଆ ପର୍ବପର୍ବାଣି',
        'आगामी ओड़िया पर्व',
        'Mukti Mandap',
        'ମୁକ୍ତିମଣ୍ଡପ',
        'Kohinoor',
        'କୋହିନୂର',
      ]) {
        expect(panjikaVisible, `Front Page (${lang}) leaked "${leak}" for Jaipur`).not.toContain(leak);
      }

      const calVisible = renderToStaticMarkup(
        React.createElement(I18nProvider, null, React.createElement(OdiaCalendarView))
      ).replace(/<[^>]+>/g, ' ');
      for (const leak of [
        'Srimandir Niti & Bhoga',
        'ଶ୍ରୀମନ୍ଦିର ନୀତି ଓ ଭୋଗ',
        'श्रीमंदिर नीति व भोग',
        'Srimandir Special Besha',
        'ରାଜାଙ୍କ ଅଙ୍କ',
        'ଆମଳି ସାଲ',
        'Gajapati Dibyasingha',
        'DivyaJyoti Kalia Panjika • Official Edition',
        'ଦିବ୍ୟଜ୍ୟୋତି କାଳିଆ ପାଞ୍ଜି (ଅଫିସିଆଲ୍ ସଂସ୍କରଣ)',
        'दिव्यज्योति कालिया पंचांग (ऑफ़िशियल संस्करण)',
        '3D Srimandir Kalachakra',
        'ଶ୍ରୀମନ୍ଦିର କାଳଚକ୍ର',
        '6 Panjikas Sync',
        '6 Panjikas',
        '୬ ପାଞ୍ଜି ତୁଳନା',
        '୬ଟି ମୁଖ୍ୟ',
        'ଓଡ଼ିଆ କାନ୍ଥ କ୍ୟାଲେଣ୍ଡର',
      ]) {
        expect(calVisible, `Calendar (${lang}) leaked "${leak}" for Jaipur`).not.toContain(leak);
      }
      // Print/Grid cell badges must NOT contain Odia solar day marker "ତା" or "प्र."
      expect(calVisible).not.toMatch(/[୦-୯]+\s+ତା(?=\s|$)/);
      expect(calVisible).not.toMatch(/[०-९]+\s+प्र\.(?=\s|$)/);
    }

    // 3. Verify default Odisha state preserves all Odisha features intact
    localStorage.clear();
    localStorage.setItem('divyajyoti_lang', 'or');
    const odishaCal = renderToStaticMarkup(
      React.createElement(I18nProvider, null, React.createElement(OdiaCalendarView))
    ).replace(/<[^>]+>/g, ' ');
    expect(odishaCal).toContain('କୋହିନୂର ପ୍ରେସ୍ ପାଞ୍ଜି');
    expect(odishaCal).toContain('ଶ୍ରୀମନ୍ଦିର ନୀତି ଓ ଭୋଗ');
    expect(odishaCal).toContain('ଦିବ୍ୟଜ୍ୟୋତି ବୈଦିକ ପଞ୍ଚାଙ୍ଗ');
    expect(odishaCal).toContain('ରାଜାଙ୍କ ଅଙ୍କ');
  });
});
