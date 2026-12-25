import React from 'react';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { I18nProvider } from '../localization/i18n';
import { OdiaPrintableWallCalendar } from '../components/calendar/OdiaPrintableWallCalendar';
import { FestivalVratList } from '../components/home/FestivalVratList';
import {
  ALL_PANCHANG_EDITIONS,
  calculateOdiaCalendarDay,
  calculateMonthMuhurtas,
  getRecommendedPanjikaForState,
  type DynamicOdiaDayInfo,
  type OdishaCityLocation,
} from '../core/panjika/odia_calendar_engine';

const ODIA_RE = /[\u0B00-\u0B7F]/;
const DEVA_RE = /[\u0900-\u097F]/;
// Exclude shared Indic Danda punctuation (। U+0964, ॥ U+0965) legitimately used in Odia prose/slokas
const DEVA_LETTER_RE = /[\u0900-\u0963\u0966-\u097F]/;

interface Batch2StateSpec {
  stateEn: string;
  cityEn: string;
  cityHi: string;
  cityOr: string;
  lat: number;
  lon: number;
  expectedEdition: string;
}

const WEST_SOUTH_SPECS: Batch2StateSpec[] = [
  { stateEn: 'Maharashtra', cityEn: 'Mumbai', cityHi: 'मुंबई', cityOr: 'ମୁମ୍ବାଇ', lat: 19.076, lon: 72.8777, expectedEdition: 'amanta_west_south' },
  { stateEn: 'Gujarat', cityEn: 'Ahmedabad', cityHi: 'अहमदाबाद', cityOr: 'ଅହମଦାବାଦ', lat: 23.0225, lon: 72.5714, expectedEdition: 'amanta_west_south' },
  { stateEn: 'Goa', cityEn: 'Panaji', cityHi: 'पणजी', cityOr: 'ପାଣାଜୀ', lat: 15.4909, lon: 73.8278, expectedEdition: 'amanta_west_south' },
  { stateEn: 'Dadra and Nagar Haveli and Daman and Diu', cityEn: 'Silvassa', cityHi: 'सिलवासा', cityOr: 'ସିଲଭାସା', lat: 20.2734, lon: 73.0192, expectedEdition: 'amanta_west_south' },
  { stateEn: 'Karnataka', cityEn: 'Bengaluru', cityHi: 'बेंगलुरु', cityOr: 'ବେଙ୍ଗାଲୁରୁ', lat: 12.9716, lon: 77.5946, expectedEdition: 'amanta_west_south' },
  { stateEn: 'Andhra Pradesh', cityEn: 'Vijayawada', cityHi: 'विजयवाड़ा', cityOr: 'ବିଜୟୱାଡ଼ା', lat: 16.5062, lon: 80.648, expectedEdition: 'amanta_west_south' },
  { stateEn: 'Telangana', cityEn: 'Hyderabad', cityHi: 'हैदराबाद', cityOr: 'ହାଇଦ୍ରାବାଦ', lat: 17.385, lon: 78.4867, expectedEdition: 'amanta_west_south' },
  { stateEn: 'Tamil Nadu', cityEn: 'Chennai', cityHi: 'चेन्नई', cityOr: 'ଚେନ୍ନାଇ', lat: 13.0827, lon: 80.2707, expectedEdition: 'tamil_thirukanitha' },
  { stateEn: 'Puducherry', cityEn: 'Puducherry', cityHi: 'पुदुचेरी', cityOr: 'ପୁଦୁଚେରୀ', lat: 11.9416, lon: 79.8083, expectedEdition: 'tamil_thirukanitha' },
  { stateEn: 'Kerala', cityEn: 'Thiruvananthapuram', cityHi: 'तिरुवनंतपुरम', cityOr: 'ତିରୁବନନ୍ତପୁରମ୍', lat: 8.5241, lon: 76.9366, expectedEdition: 'kerala_kollavarsham' },
  { stateEn: 'Lakshadweep', cityEn: 'Kavaratti', cityHi: 'कवरत्ती', cityOr: 'କଭରତ୍ତି', lat: 10.5669, lon: 72.642, expectedEdition: 'kerala_kollavarsham' },
];

const ODISHA_AND_NORTH_FORBIDDEN_IDS = [
  'raja_sankranti',
  'pahili_raja',
  'shesa_raja',
  'basumati_snana',
  'nuakhai',
  'prathamastami',
  'utkala_dibasa',
  'sabitri_amavasya',
  'snana_purnima',
  'pana_sankranti',
  'sarhul',
  'hareli',
  'harela',
  'hemis_tsechu',
  'navreh',
  'hola_mohalla',
];

// Dhanu / Margazhi winter Ardra falls on both 2026-01-03 and 2026-12-24 in Gregorian year 2026
const TWICE_IN_2026_IDS = new Set(['arudra_darshan', 'thiruvathira_kerala']);

interface YearScanResult {
  spec: Batch2StateSpec;
  days: Array<{ iso: string; info: DynamicOdiaDayInfo }>;
  byId: Map<string, Array<{ iso: string; fest: DynamicOdiaDayInfo['festivals'][number] }>>;
}

function scanYear2026(spec: Batch2StateSpec): YearScanResult {
  const days: YearScanResult['days'] = [];
  const byId: YearScanResult['byId'] = new Map();

  for (let m = 0; m < 12; m++) {
    const dim = new Date(2026, m + 1, 0).getDate();
    for (let d = 1; d <= dim; d++) {
      const iso = `2026-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const info = calculateOdiaCalendarDay(
        new Date(2026, m, d, 12, 0, 0),
        spec.lat,
        spec.lon,
        spec.expectedEdition,
        spec.stateEn
      );
      days.push({ iso, info });
      for (const fest of info.festivals) {
        const arr = byId.get(fest.id) || [];
        arr.push({ iso, fest });
        byId.set(fest.id, arr);
      }
    }
  }

  return { spec, days, byId };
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

describe('Phase 5: West & South India (11 States/UTs) Authentic Festivals, Vratas & State Public Holidays', () => {
  const scans2026 = new Map<string, YearScanResult>();
  for (const spec of WEST_SOUTH_SPECS) {
    scans2026.set(spec.stateEn, scanYear2026(spec));
  }

  const expectDates = (
    stateEn: string,
    festId: string,
    expectedIsos: string[],
    opts?: { govt?: boolean; enContains?: string; hiContains?: string }
  ) => {
    const res = scans2026.get(stateEn)!;
    const hits = res.byId.get(festId);
    expect(hits, `Expected festival '${festId}' in ${stateEn}`).toBeDefined();
    expect(hits!.map((h) => h.iso), `Dates mismatch for '${festId}' in ${stateEn}`).toEqual(expectedIsos);
    const fest = hits![0].fest;
    if (opts?.govt !== undefined) {
      expect(fest.isGovernmentHoliday, `Govt holiday flag mismatch for '${festId}' in ${stateEn}`).toBe(opts.govt);
    }
    if (opts?.enContains) {
      expect(fest.nameEn, `EN label mismatch for '${festId}' in ${stateEn}`).toContain(opts.enContains);
    }
    if (opts?.hiContains) {
      expect(fest.nameHi, `HI label mismatch for '${festId}' in ${stateEn}`).toContain(opts.hiContains);
    }
  };

  const origWindow = (globalThis as unknown as { window?: unknown }).window;

  beforeEach(() => {
    ensureStorage();
    localStorage.clear();
  });

  afterEach(() => {
    if (typeof localStorage !== 'undefined') localStorage.clear();
    if (origWindow === undefined) {
      delete (globalThis as unknown as { window?: unknown }).window;
    } else {
      (globalThis as unknown as { window?: unknown }).window = origWindow;
    }
  });

  it('audits all 365 days of 2026 across all 11 West & South India States/UTs with zero Odisha leakage and zero unintended duplicate festivals', () => {
    for (const spec of WEST_SOUTH_SPECS) {
      expect(getRecommendedPanjikaForState(spec.stateEn)).toBe(spec.expectedEdition);

      const scan = scans2026.get(spec.stateEn)!;
      expect(scan.days).toHaveLength(365);

      for (const { iso, info } of scan.days) {
        expect(info.jagannathBesha, `Jagannath Besha leaked in ${spec.stateEn} on ${iso}`).toBeUndefined();
      }
      for (const badId of ODISHA_AND_NORTH_FORBIDDEN_IDS) {
        expect(scan.byId.has(badId), `Forbidden festival '${badId}' leaked into ${spec.stateEn}`).toBe(false);
      }
      for (const [festId, hits] of scan.byId.entries()) {
        const expectedLen = TWICE_IN_2026_IDS.has(festId) ? 2 : 1;
        expect(
          hits,
          `Unexpected occurrence count for '${festId}' in ${spec.stateEn}: ${hits.map((h) => h.iso).join(', ')}`
        ).toHaveLength(expectedLen);
      }
    }

    // Makara transit 3:13 PM on 14 Jan 2026 (before sunset) → Makar Sankranti / Uttarayan / Thai Pongal /
    // Makaravilakku on 14 Jan (Drik Panchang for Mumbai, Ahmedabad, Hyderabad and Chennai). Note: the 2026
    // TN, AP, Telangana and Karnataka holiday lists follow traditional almanacs and kept the holiday on 15 Jan.
    // Puthandu = Chithirai 1 = 14 Apr; Kaveri Teerthodbhava at the Tula transit, evening of 17 Oct.
    // 1. Maharashtra (Mumbai)
    expectDates('Maharashtra', 'bhogi_maharashtra', ['2026-01-13']);
    expectDates('Maharashtra', 'shivaji_jayanti', ['2026-02-19'], { govt: true });
    expectDates('Maharashtra', 'rang_panchami', ['2026-03-08']);
    expectDates('Maharashtra', 'gudi_padwa', ['2026-03-19'], { govt: true });
    expectDates('Maharashtra', 'maharashtra_day', ['2026-05-01'], { govt: true });
    expectDates('Maharashtra', 'vat_purnima', ['2026-06-29']);
    expectDates('Maharashtra', 'ashadhi_ekadashi', ['2026-07-25'], { govt: true });
    expectDates('Maharashtra', 'deepa_amavasya', ['2026-08-12']);
    expectDates('Maharashtra', 'pola', ['2026-09-11']);
    expectDates('Maharashtra', 'ganesh_puja', ['2026-09-14'], { govt: true, enContains: 'Ganeshotsav' });
    expectDates('Maharashtra', 'kojagiri_purnima', ['2026-10-25']);
    expectDates('Maharashtra', 'bali_pratipada', ['2026-11-10'], { govt: true });
    expectDates('Maharashtra', 'champa_shashthi', ['2026-12-15']);
    expectDates('Maharashtra', 'datta_jayanti', ['2026-12-23']);

    // 2. Gujarat (Ahmedabad)
    expectDates('Gujarat', 'uttarayan', ['2026-01-14'], { govt: true });
    expectDates('Gujarat', 'vasi_uttarayan', ['2026-01-15']);
    expectDates('Gujarat', 'dhuleti', ['2026-03-04'], { govt: true });
    expectDates('Gujarat', 'gujarat_day', ['2026-05-01'], { govt: true });
    expectDates('Gujarat', 'ratha_yatra', ['2026-07-16'], { enContains: 'Ashadhi Bij' });
    expectDates('Gujarat', 'shitala_satam', ['2026-09-03']);
    expectDates('Gujarat', 'patel_jayanti', ['2026-10-31'], { govt: true });
    expectDates('Gujarat', 'bestu_varas', ['2026-11-10'], { govt: true });
    expectDates('Gujarat', 'labh_pancham', ['2026-11-14']);
    expectDates('Gujarat', 'kartika_purnima', ['2026-11-24'], { govt: true, enContains: 'Dev Diwali' });

    // 3. Goa (Panaji)
    expectDates('Goa', 'holi', ['2026-03-03'], { govt: true, enContains: 'Shigmo' });
    expectDates('Goa', 'gudi_padwa', ['2026-03-19'], { govt: true });
    expectDates('Goa', 'goa_statehood_day', ['2026-05-30']);
    expectDates('Goa', 'sao_joao', ['2026-06-24']);
    expectDates('Goa', 'deepa_amavasya', ['2026-08-12']);
    expectDates('Goa', 'ganesh_puja', ['2026-09-14'], { govt: true, enContains: 'Chavath' });
    expectDates('Goa', 'naraka_chaturdashi', ['2026-11-08'], { govt: false, enContains: 'Narkasur Vadh' });
    expectDates('Goa', 'st_francis_xavier_feast', ['2026-12-03'], { govt: true });
    expectDates('Goa', 'goa_liberation_day', ['2026-12-19'], { govt: true });
    expectDates('Goa', 'datta_jayanti', ['2026-12-23']);

    // 4. Dadra and Nagar Haveli and Daman and Diu (Silvassa)
    expectDates('Dadra and Nagar Haveli and Daman and Diu', 'uttarayan', ['2026-01-14'], { govt: true });
    expectDates('Dadra and Nagar Haveli and Daman and Diu', 'vasi_uttarayan', ['2026-01-15']);
    expectDates('Dadra and Nagar Haveli and Daman and Diu', 'dhuleti', ['2026-03-04'], { govt: true });
    expectDates('Dadra and Nagar Haveli and Daman and Diu', 'gudi_padwa', ['2026-03-19'], { govt: true });
    expectDates('Dadra and Nagar Haveli and Daman and Diu', 'mahavir_jayanti', ['2026-03-31'], { govt: true });
    expectDates('Dadra and Nagar Haveli and Daman and Diu', 'dnh_liberation_day', ['2026-08-02'], { govt: true });
    expectDates('Dadra and Nagar Haveli and Daman and Diu', 'shitala_satam', ['2026-09-03']);
    expectDates('Dadra and Nagar Haveli and Daman and Diu', 'bestu_varas', ['2026-11-10'], { govt: true });
    expectDates('Dadra and Nagar Haveli and Daman and Diu', 'daman_diu_liberation_day', ['2026-12-19'], { govt: true });

    // 5. Karnataka (Bengaluru)
    expectDates('Karnataka', 'ugadi', ['2026-03-19'], { govt: true });
    expectDates('Karnataka', 'akshaya_tritiya', ['2026-04-20'], { govt: true, enContains: 'Basava Jayanti' });
    expectDates('Karnataka', 'bheemana_amavasya', ['2026-08-12']);
    expectDates('Karnataka', 'swarna_gowri_habba', ['2026-09-14']);
    expectDates('Karnataka', 'kaveri_sankramana', ['2026-10-17']);
    expectDates('Karnataka', 'vijaya_dashami', ['2026-10-21'], { govt: true, enContains: 'Mysuru Dasara' });
    expectDates('Karnataka', 'valmiki_jayanti', ['2026-10-26'], { govt: true });
    expectDates('Karnataka', 'karnataka_rajyotsava', ['2026-11-01'], { govt: true });
    expectDates('Karnataka', 'bali_pratipada', ['2026-11-10'], { govt: true });
    expectDates('Karnataka', 'kanakadasa_jayanti', ['2026-11-27'], { govt: true });
    expectDates('Karnataka', 'subrahmanya_shashthi', ['2026-12-15']);
    expectDates('Karnataka', 'vaikunta_ekadashi', ['2026-12-20']);
    expectDates('Karnataka', 'datta_jayanti', ['2026-12-23']);

    // 6. Andhra Pradesh (Vijayawada)
    expectDates('Andhra Pradesh', 'bhogi', ['2026-01-14']);
    expectDates('Andhra Pradesh', 'makara_sankranti', ['2026-01-15'], { govt: true });
    expectDates('Andhra Pradesh', 'kanuma', ['2026-01-16'], { govt: true });
    expectDates('Andhra Pradesh', 'mukkanuma', ['2026-01-17']);
    expectDates('Andhra Pradesh', 'ugadi', ['2026-03-19'], { govt: true });
    expectDates('Andhra Pradesh', 'babu_jagjivan_ram_jayanti', ['2026-04-05'], { govt: true });
    expectDates('Andhra Pradesh', 'ashadhi_ekadashi', ['2026-07-25'], { enContains: 'Tholi Ekadashi' });
    expectDates('Andhra Pradesh', 'atla_tadde', ['2026-10-28']);
    expectDates('Andhra Pradesh', 'ap_formation_day', ['2026-11-01']);
    expectDates('Andhra Pradesh', 'nagula_chavithi', ['2026-11-13']);
    expectDates('Andhra Pradesh', 'subrahmanya_shashthi', ['2026-12-15']);
    expectDates('Andhra Pradesh', 'vaikunta_ekadashi', ['2026-12-20']);

    // 7. Telangana (Hyderabad)
    expectDates('Telangana', 'bhogi', ['2026-01-14']);
    expectDates('Telangana', 'makara_sankranti', ['2026-01-15'], { govt: true });
    expectDates('Telangana', 'mukkanuma', ['2026-01-17']);
    expectDates('Telangana', 'ugadi', ['2026-03-19'], { govt: true });
    expectDates('Telangana', 'babu_jagjivan_ram_jayanti', ['2026-04-05'], { govt: true });
    expectDates('Telangana', 'telangana_day', ['2026-06-02'], { govt: true });
    expectDates('Telangana', 'bonalu', ['2026-08-10'], { govt: true });
    expectDates('Telangana', 'mahalaya', ['2026-10-10'], { govt: false, enContains: 'Bathukamma' });
    expectDates('Telangana', 'durga_ashtami', ['2026-10-18'], { govt: true, enContains: 'Saddula Bathukamma' });
    expectDates('Telangana', 'nagula_chavithi', ['2026-11-13']);
    expectDates('Telangana', 'subrahmanya_shashthi', ['2026-12-15']);
    expectDates('Telangana', 'vaikunta_ekadashi', ['2026-12-20']);

    // 8 & 9. Tamil Nadu & Puducherry
    for (const tnPy of ['Tamil Nadu', 'Puducherry']) {
      expectDates(tnPy, 'arudra_darshan', ['2026-01-03', '2026-12-24']);
      const later = tnPy === 'Tamil Nadu' ? 1 : 0; // its list of 2026 has Pongal on 15 January
      expectDates(tnPy, 'bhogi_pongal', [`2026-01-${13 + later}`]);
      expectDates(tnPy, 'thai_pongal', [`2026-01-${14 + later}`], { govt: true });
      expectDates(tnPy, 'mattu_pongal', [`2026-01-${15 + later}`], { govt: true });
      expectDates(tnPy, 'kaanum_pongal', [`2026-01-${16 + later}`], { govt: true });
      expectDates(tnPy, 'thai_poosam', ['2026-02-01']);
      expectDates(tnPy, 'masi_magam', ['2026-03-02']);
      expectDates(tnPy, 'panguni_uthiram', ['2026-04-01']);
      expectDates(tnPy, 'puthandu', ['2026-04-14'], { govt: true });
      expectDates(tnPy, 'chitra_pournami', ['2026-05-01']);
      expectDates(tnPy, 'vaikasi_visakam', ['2026-05-30']);
      expectDates(tnPy, 'aadi_perukku', ['2026-08-03']);
      expectDates(tnPy, 'aadi_krithigai', ['2026-08-07']);
      expectDates(tnPy, 'aadi_amavasai', ['2026-08-12']);
      expectDates(tnPy, 'skanda_sashti', ['2026-11-15']);
      expectDates(tnPy, 'karthigai_deepam', ['2026-11-24']);
      expectDates(tnPy, 'vaikunta_ekadashi', ['2026-12-20']);
    }
    expectDates('Tamil Nadu', 'tamil_nadu_day', ['2026-07-18']);
    expectDates('Puducherry', 'puducherry_de_jure', ['2026-08-16'], { govt: true });
    expectDates('Puducherry', 'puducherry_liberation_day', ['2026-11-01'], { govt: true });

    // 10. Kerala (Thiruvananthapuram)
    expectDates('Kerala', 'mannam_jayanti', ['2026-01-02'], { govt: true });
    expectDates('Kerala', 'thiruvathira_kerala', ['2026-01-03', '2026-12-24']);
    expectDates('Kerala', 'makaravilakku', ['2026-01-14']);
    expectDates('Kerala', 'attukal_pongala', ['2026-03-03']);
    expectDates('Kerala', 'vishu', ['2026-04-15'], { govt: true });
    expectDates('Kerala', 'thrissur_pooram', ['2026-04-26']);
    expectDates('Kerala', 'karkidaka_vavu', ['2026-08-12']);
    expectDates('Kerala', 'first_onam', ['2026-08-25'], { govt: true });
    expectDates('Kerala', 'thiruvonam', ['2026-08-26'], { govt: true });
    expectDates('Kerala', 'sree_narayana_guru_jayanti', ['2026-08-28'], { govt: true });
    expectDates('Kerala', 'ayyankali_jayanti', ['2026-08-28'], { govt: true });
    expectDates('Kerala', 'sree_narayana_guru_samadhi', ['2026-09-21'], { govt: true });
    expectDates('Kerala', 'vijaya_dashami', ['2026-10-21'], { govt: true, enContains: 'Vidyarambham' });
    expectDates('Kerala', 'kerala_piravi', ['2026-11-01']);
    expectDates('Kerala', 'mandala_kala_begins', ['2026-11-17']);

    // 11. Lakshadweep (Kavaratti)
    expectDates('Lakshadweep', 'vishu', ['2026-04-15'], { govt: false });
    expectDates('Lakshadweep', 'karkidaka_vavu', ['2026-08-12']);
    expectDates('Lakshadweep', 'thiruvonam', ['2026-08-26'], { govt: false });
    expectDates('Lakshadweep', 'lakshadweep_day', ['2026-11-01']);
  });

  it('enforces strict cross-state isolation and 100% pure trilingual scripts across all 4,015 day evaluations', () => {
    const exclusiveOwnership: Array<[string, string[]]> = [
      ['bonalu', ['Telangana']],
      ['telangana_day', ['Telangana']],
      ['atla_tadde', ['Andhra Pradesh']],
      ['ap_formation_day', ['Andhra Pradesh']],
      ['kanakadasa_jayanti', ['Karnataka']],
      ['swarna_gowri_habba', ['Karnataka']],
      ['bheemana_amavasya', ['Karnataka']],
      ['kaveri_sankramana', ['Karnataka']],
      ['karnataka_rajyotsava', ['Karnataka']],
      ['champa_shashthi', ['Maharashtra']],
      ['shivaji_jayanti', ['Maharashtra']],
      ['maharashtra_day', ['Maharashtra']],
      ['bhogi_maharashtra', ['Maharashtra']],
      ['rang_panchami', ['Maharashtra']],
      ['st_francis_xavier_feast', ['Goa']],
      ['sao_joao', ['Goa']],
      ['goa_statehood_day', ['Goa']],
      ['goa_liberation_day', ['Goa']],
      ['dnh_liberation_day', ['Dadra and Nagar Haveli and Daman and Diu']],
      ['daman_diu_liberation_day', ['Dadra and Nagar Haveli and Daman and Diu']],
      ['aadi_perukku', ['Tamil Nadu', 'Puducherry']],
      ['masi_magam', ['Tamil Nadu', 'Puducherry']],
      ['panguni_uthiram', ['Tamil Nadu', 'Puducherry']],
      ['skanda_sashti', ['Tamil Nadu', 'Puducherry']],
      ['tamil_nadu_day', ['Tamil Nadu']],
      ['puducherry_de_jure', ['Puducherry']],
      ['puducherry_liberation_day', ['Puducherry']],
      ['attukal_pongala', ['Kerala']],
      ['thrissur_pooram', ['Kerala']],
      ['mannam_jayanti', ['Kerala']],
      ['ayyankali_jayanti', ['Kerala']],
      ['sree_narayana_guru_samadhi', ['Kerala']],
      ['mandala_kala_begins', ['Kerala']],
      ['makaravilakku', ['Kerala']],
      ['first_onam', ['Kerala']],
      ['kerala_piravi', ['Kerala']],
      ['lakshadweep_day', ['Lakshadweep']],
    ];

    for (const [festId, allowedStates] of exclusiveOwnership) {
      for (const spec of WEST_SOUTH_SPECS) {
        const hasFest = scans2026.get(spec.stateEn)!.byId.has(festId);
        expect(
          hasFest,
          `Cross-state isolation failed for '${festId}' in '${spec.stateEn}' (expected ${allowedStates.includes(spec.stateEn)})`
        ).toBe(allowedStates.includes(spec.stateEn));
      }
    }

    // Pure trilingual script check across all 4,015 day evaluations
    for (const spec of WEST_SOUTH_SPECS) {
      const scan = scans2026.get(spec.stateEn)!;
      for (const { iso, info } of scan.days) {
        for (const f of info.festivals) {
          expect(f.nameOr, `Devanagari leaked into nameOr (${spec.stateEn} ${iso} ${f.id})`).not.toMatch(DEVA_LETTER_RE);
          if (f.descriptionOr) {
            expect(f.descriptionOr, `Devanagari leaked into descriptionOr (${spec.stateEn} ${iso} ${f.id})`).not.toMatch(DEVA_LETTER_RE);
          }
          expect(f.nameHi, `Odia leaked into nameHi (${spec.stateEn} ${iso} ${f.id})`).not.toMatch(ODIA_RE);
          if (f.descriptionHi) {
            expect(f.descriptionHi, `Odia leaked into descriptionHi (${spec.stateEn} ${iso} ${f.id})`).not.toMatch(ODIA_RE);
          }
          expect(f.nameEn, `Odia leaked into nameEn (${spec.stateEn} ${iso} ${f.id})`).not.toMatch(ODIA_RE);
          expect(f.nameEn, `Devanagari leaked into nameEn (${spec.stateEn} ${iso} ${f.id})`).not.toMatch(DEVA_RE);
          if (f.descriptionEn) {
            expect(f.descriptionEn, `Odia leaked into descriptionEn (${spec.stateEn} ${iso} ${f.id})`).not.toMatch(ODIA_RE);
            expect(f.descriptionEn, `Devanagari leaked into descriptionEn (${spec.stateEn} ${iso} ${f.id})`).not.toMatch(DEVA_RE);
          }
        }
      }
    }
  });

  it('renders authentic Batch 2 regional festivals in Print Studio & the festival list across languages with zero Odisha leakage', () => {
    const printCases: Array<{
      stateEn: string;
      month0: number;
      expectedEn: string;
      expectedHi: string;
    }> = [
      { stateEn: 'Tamil Nadu', month0: 7, expectedEn: 'Aadi Perukku', expectedHi: 'आडि पेरुक्कु' },
      { stateEn: 'Kerala', month0: 7, expectedEn: 'Thiruvonam (Onam)', expectedHi: 'तिरुवोणम (ओणम महापर्व)' },
      { stateEn: 'Karnataka', month0: 10, expectedEn: 'Kanakadasa Jayanti', expectedHi: 'कनकदास जयंती' },
      { stateEn: 'Telangana', month0: 7, expectedEn: 'Bonalu', expectedHi: 'बोनालु' },
      { stateEn: 'Gujarat', month0: 8, expectedEn: 'Shitala Satam', expectedHi: 'शीतला सातम' },
      { stateEn: 'Goa', month0: 11, expectedEn: 'Feast of St. Francis Xavier', expectedHi: 'सेंट फ्रांसिस ज़ेवियर पर्व' },
    ];

    for (const pc of printCases) {
      const spec = WEST_SOUTH_SPECS.find((s) => s.stateEn === pc.stateEn)!;
      const edition = ALL_PANCHANG_EDITIONS.find((e) => e.id === spec.expectedEdition)!;
      const city: OdishaCityLocation = {
        id: `test_${spec.stateEn.toLowerCase().replace(/[^a-z]+/g, '_')}`,
        nameOr: spec.cityOr,
        nameHi: spec.cityHi,
        nameEn: spec.cityEn,
        lat: spec.lat,
        lon: spec.lon,
        districtOr: spec.cityOr,
        stateEn: spec.stateEn,
      };
      const dim = new Date(2026, pc.month0 + 1, 0).getDate();
      const monthDays = Array.from({ length: dim }, (_, idx) =>
        calculateOdiaCalendarDay(new Date(2026, pc.month0, idx + 1), spec.lat, spec.lon, edition.id, spec.stateEn)
      );
      const muhurtas = calculateMonthMuhurtas(2026, pc.month0, spec.lat, spec.lon, edition.id, monthDays, spec.stateEn);

      for (const lang of ['hi', 'en', 'or'] as const) {
        localStorage.setItem('divyajyoti_lang', lang);
        const visible = renderToStaticMarkup(
          React.createElement(
            I18nProvider,
            null,
            React.createElement(OdiaPrintableWallCalendar, {
              currentYear: 2026,
              currentMonth: pc.month0,
              selectedCity: city,
              selectedPanjika: edition,
              monthDays,
              monthMuhurtas: muhurtas,
              primaryOdiaSolarMonth: monthDays[14].odiaSolarMonth,
              language: lang,
              isPreviewModal: false,
            })
          )
        ).replace(/<[^>]+>/g, ' ');

        for (const leak of ['Kalia Panjika', 'କାଳିଆ ପାଞ୍ଜି', 'कालिया पंचांग', 'Gajapati', 'Amli', 'ରତ୍ନସିଂହାସନ']) {
          expect(visible, `Odisha leak "${leak}" in ${pc.stateEn} (${lang}) print`).not.toContain(leak);
        }
        if (lang === 'en') {
          expect(visible).toContain(pc.expectedEn);
          expect(visible).not.toMatch(ODIA_RE);
          expect(visible).not.toMatch(DEVA_RE);
        } else if (lang === 'hi') {
          expect(visible).toContain(pc.expectedHi);
          expect(visible).not.toMatch(ODIA_RE);
        } else {
          expect(visible).not.toMatch(DEVA_LETTER_RE);
        }
      }
    }

    const upcomingCases = [
      { stateEn: 'Tamil Nadu', date: '2026-07-28', expectedEn: 'Aadi Perukku', expectedHi: 'आडि पेरुक्कु' },
      { stateEn: 'Kerala', date: '2026-08-20', expectedEn: 'Thiruvonam (Onam)', expectedHi: 'तिरुवोणम' },
      { stateEn: 'Telangana', date: '2026-08-05', expectedEn: 'Bonalu', expectedHi: 'बोनालु' },
      { stateEn: 'Karnataka', date: '2026-11-22', expectedEn: 'Kanakadasa Jayanti', expectedHi: 'कनकदास जयंती' },
    ];

    for (const uc of upcomingCases) {
      const spec = WEST_SOUTH_SPECS.find((s) => s.stateEn === uc.stateEn)!;
      for (const lang of ['hi', 'en'] as const) {
        localStorage.setItem('divyajyoti_lang', lang);
        const html = renderToStaticMarkup(
          React.createElement(
            I18nProvider,
            null,
            React.createElement(FestivalVratList, {
              latitude: spec.lat,
              longitude: spec.lon,
              selectedDate: uc.date,
              editionId: spec.expectedEdition,
              stateEn: spec.stateEn,
            })
          )
        ).replace(/<[^>]+>/g, ' ');

        expect(html).not.toContain('Utkala');
        expect(html).not.toContain('Srimandir');
        if (lang === 'en') {
          expect(html).toContain(uc.expectedEn);
          expect(html).not.toMatch(ODIA_RE);
          expect(html).not.toMatch(DEVA_RE);
        } else {
          expect(html).toContain(uc.expectedHi);
          expect(html).not.toMatch(ODIA_RE);
        }
      }
    }
  });
});
