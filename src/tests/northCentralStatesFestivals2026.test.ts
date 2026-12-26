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

interface Batch1StateSpec {
  stateEn: string;
  cityEn: string;
  cityHi: string;
  cityOr: string;
  lat: number;
  lon: number;
  expectedEdition: string;
}

const NORTH_CENTRAL_SPECS: Batch1StateSpec[] = [
  { stateEn: 'Rajasthan', cityEn: 'Jaipur', cityHi: 'जयपुर', cityOr: 'ଜୟପୁର', lat: 26.9124, lon: 75.7873, expectedEdition: 'kashi_purnimanta' },
  { stateEn: 'Uttar Pradesh', cityEn: 'Varanasi', cityHi: 'वाराणसी', cityOr: 'ବାରଣାସୀ', lat: 25.3176, lon: 82.9739, expectedEdition: 'kashi_purnimanta' },
  { stateEn: 'Madhya Pradesh', cityEn: 'Bhopal', cityHi: 'भोपाल', cityOr: 'ଭୋପାଳ', lat: 23.2599, lon: 77.4126, expectedEdition: 'kashi_purnimanta' },
  { stateEn: 'Bihar', cityEn: 'Patna', cityHi: 'पटना', cityOr: 'ପାଟନା', lat: 25.5941, lon: 85.1376, expectedEdition: 'kashi_purnimanta' },
  { stateEn: 'Jharkhand', cityEn: 'Ranchi', cityHi: 'रांची', cityOr: 'ରାଞ୍ଚି', lat: 23.3441, lon: 85.3096, expectedEdition: 'kashi_purnimanta' },
  { stateEn: 'Chhattisgarh', cityEn: 'Raipur', cityHi: 'रायपुर', cityOr: 'ରାୟପୁର', lat: 21.2514, lon: 81.6296, expectedEdition: 'kashi_purnimanta' },
  { stateEn: 'Delhi', cityEn: 'New Delhi', cityHi: 'नई दिल्ली', cityOr: 'ନୂଆଦିଲ୍ଲୀ', lat: 28.6139, lon: 77.209, expectedEdition: 'kashi_purnimanta' },
  { stateEn: 'Haryana', cityEn: 'Gurugram', cityHi: 'गुरुग्राम', cityOr: 'ଗୁରୁଗ୍ରାମ', lat: 28.4595, lon: 77.0266, expectedEdition: 'kashi_purnimanta' },
  { stateEn: 'Punjab', cityEn: 'Amritsar', cityHi: 'अमृतसर', cityOr: 'ଅମୃତସର', lat: 31.634, lon: 74.8723, expectedEdition: 'punjab_bikrami' },
  { stateEn: 'Chandigarh', cityEn: 'Chandigarh', cityHi: 'चंडीगढ़', cityOr: 'ଚଣ୍ଡିଗଡ଼', lat: 30.7333, lon: 76.7794, expectedEdition: 'punjab_bikrami' },
  { stateEn: 'Uttarakhand', cityEn: 'Dehradun', cityHi: 'देहरादून', cityOr: 'ଡେରାଡୁନ୍', lat: 30.3165, lon: 78.0322, expectedEdition: 'kashi_purnimanta' },
  { stateEn: 'Himachal Pradesh', cityEn: 'Shimla', cityHi: 'शिमला', cityOr: 'ଶିମଲା', lat: 31.1048, lon: 77.1734, expectedEdition: 'kashi_purnimanta' },
  { stateEn: 'Jammu and Kashmir', cityEn: 'Srinagar', cityHi: 'श्रीनगर', cityOr: 'ଶ୍ରୀନଗର', lat: 34.0837, lon: 74.7973, expectedEdition: 'kashi_purnimanta' },
  { stateEn: 'Ladakh', cityEn: 'Leh', cityHi: 'लेह', cityOr: 'ଲେହ', lat: 34.1526, lon: 77.5771, expectedEdition: 'kashi_purnimanta' },
];

const ODISHA_FORBIDDEN_IDS = [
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
];

interface YearScanResult {
  spec: Batch1StateSpec;
  days: Array<{ iso: string; info: DynamicOdiaDayInfo }>;
  byId: Map<string, Array<{ iso: string; fest: DynamicOdiaDayInfo['festivals'][number] }>>;
}

function scanGregorianYear(year: number, spec: Batch1StateSpec): YearScanResult {
  const days: YearScanResult['days'] = [];
  const byId: YearScanResult['byId'] = new Map();

  for (let m = 0; m < 12; m++) {
    const dim = new Date(year, m + 1, 0).getDate();
    for (let d = 1; d <= dim; d++) {
      const iso = `${year}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const info = calculateOdiaCalendarDay(
        new Date(year, m, d, 12, 0, 0),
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

describe('Phase 4: North & Central India (14 States/UTs) Authentic Festivals, Vratas & State Public Holidays', () => {
  const scans2026 = new Map<string, YearScanResult>();
  for (const spec of NORTH_CENTRAL_SPECS) {
    scans2026.set(spec.stateEn, scanGregorianYear(2026, spec));
  }

  const expectSingleDate = (
    stateEn: string,
    festId: string,
    expectedIso: string,
    opts?: { govt?: boolean; enContains?: string; hiContains?: string }
  ) => {
    const res = scans2026.get(stateEn)!;
    const hits = res.byId.get(festId);
    expect(hits, `Expected festival '${festId}' in ${stateEn}`).toBeDefined();
    expect(hits!.map((h) => h.iso), `Dates mismatch for '${festId}' in ${stateEn}`).toEqual([expectedIso]);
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

  it('audits all 365 days of 2026 across all 14 North & Central India States/UTs with zero Odisha leakage and zero duplicate festivals', () => {
    for (const spec of NORTH_CENTRAL_SPECS) {
      expect(getRecommendedPanjikaForState(spec.stateEn)).toBe(spec.expectedEdition);

      const scan = scans2026.get(spec.stateEn)!;
      expect(scan.days).toHaveLength(365);

      for (const { iso, info } of scan.days) {
        expect(info.jagannathBesha, `Jagannath Besha leaked in ${spec.stateEn} on ${iso}`).toBeUndefined();
      }
      for (const badId of ODISHA_FORBIDDEN_IDS) {
        expect(scan.byId.has(badId), `Odisha festival '${badId}' leaked into ${spec.stateEn}`).toBe(false);
      }
      for (const [festId, hits] of scan.byId.entries()) {
        expect(hits, `Duplicate festival '${festId}' in ${spec.stateEn} on ${hits.map((h) => h.iso).join(', ')}`).toHaveLength(1);
      }
    }

    // 1. Rajasthan
    expectSingleDate('Rajasthan', 'holi', '2026-03-03', { govt: true });
    expectSingleDate('Rajasthan', 'sheetala_ashtami', '2026-03-11');
    expectSingleDate('Rajasthan', 'gangaur', '2026-03-21');
    expectSingleDate('Rajasthan', 'rajasthan_diwas', '2026-03-30');
    expectSingleDate('Rajasthan', 'mahavir_jayanti', '2026-03-31', { govt: true });
    expectSingleDate('Rajasthan', 'maharana_pratap_jayanti', '2026-06-17', { govt: true });
    expectSingleDate('Rajasthan', 'kajari_teej', '2026-08-31');
    expectSingleDate('Rajasthan', 'goga_navami', '2026-09-05');
    expectSingleDate('Rajasthan', 'ramdev_teja_dashami', '2026-09-21', { govt: true });
    expectSingleDate('Rajasthan', 'ahoi_ashtami', '2026-11-01');
    expectSingleDate('Rajasthan', 'kartika_purnima', '2026-11-24', { govt: true, enContains: 'Pushkar Mela' });

    // 2. Uttar Pradesh
    expectSingleDate('Uttar Pradesh', 'mauni_amavasya', '2026-01-18');
    expectSingleDate('Uttar Pradesh', 'up_diwas', '2026-01-24');
    expectSingleDate('Uttar Pradesh', 'holi', '2026-03-04', { govt: true });
    expectSingleDate('Uttar Pradesh', 'mahavir_jayanti', '2026-03-31', { govt: true });
    expectSingleDate('Uttar Pradesh', 'ganga_dussehra', '2026-05-25'); // in the Adhika month (Drik)
    expectSingleDate('Uttar Pradesh', 'nirjala_ekadashi', '2026-06-25');
    expectSingleDate('Uttar Pradesh', 'jitiya', '2026-10-03');
    // Varanasi (82.97E) sunrise catches Kartika Shukla 11 at sunrise on 2026-11-21 (unlike 78E Dehradun on 2026-11-20)
    expectSingleDate('Uttar Pradesh', 'devotthana_ekadashi', '2026-11-21');
    expectSingleDate('Uttar Pradesh', 'kalabhairav_ashtami', '2026-12-01');
    expectSingleDate('Uttar Pradesh', 'vivah_panchami', '2026-12-14');
    expectSingleDate('Uttar Pradesh', 'gita_jayanti', '2026-12-20');
    // Varanasi (82.97E) catches Margasira Purnima (t=15) at sunrise on 2026-12-24 (vs 2026-12-23 in Jaipur/Delhi)
    expectSingleDate('Uttar Pradesh', 'dattatreya_jayanti', '2026-12-23');

    // 3. Madhya Pradesh (also verifies Vat Purnima removed from MP to prevent Vat Savitri confusion)
    expectSingleDate('Madhya Pradesh', 'narmada_jayanti', '2026-01-25');
    expectSingleDate('Madhya Pradesh', 'rang_panchami', '2026-03-08');
    expectSingleDate('Madhya Pradesh', 'gangaur', '2026-03-21');
    expectSingleDate('Madhya Pradesh', 'mahavir_jayanti', '2026-03-31', { govt: true });
    expectSingleDate('Madhya Pradesh', 'vat_savitri_amavasya', '2026-05-16');
    expect(scans2026.get('Madhya Pradesh')!.byId.get('vat_purnima')).toBeUndefined();
    expectSingleDate('Madhya Pradesh', 'mp_foundation_day', '2026-11-01');

    // 4. Bihar
    expectSingleDate('Bihar', 'bihar_diwas', '2026-03-22', { govt: true });
    expectSingleDate('Bihar', 'chaiti_chhath', '2026-03-24');
    expectSingleDate('Bihar', 'veer_kunwar_singh_jayanti', '2026-04-23', { govt: true });
    expectSingleDate('Bihar', 'janaki_navami', '2026-04-25', { govt: true });
    // Pradosha-Vyapini Aswina Krishna 8 (Jitiya Vrat) falls on Saturday 2026-10-03 across Bihar & UP (Parana Oct 4)
    expectSingleDate('Bihar', 'jitiya', '2026-10-03');
    expectSingleDate('Bihar', 'chhath_puja', '2026-11-15', { govt: true });
    expectSingleDate('Bihar', 'kartika_purnima', '2026-11-24', { govt: true, enContains: 'Sonepur Mela' });
    expectSingleDate('Bihar', 'vivah_panchami', '2026-12-14');

    // 5. Jharkhand
    expectSingleDate('Jharkhand', 'tusu_parab', '2026-01-14', { govt: false });
    expectSingleDate('Jharkhand', 'sarhul', '2026-03-21', { govt: true });
    expectSingleDate('Jharkhand', 'hul_diwas', '2026-06-30');
    expectSingleDate('Jharkhand', 'karma_puja', '2026-09-22', { govt: true });
    expectSingleDate('Jharkhand', 'sohrai', '2026-11-10', { govt: true });
    expectSingleDate('Jharkhand', 'jharkhand_foundation_day', '2026-11-15', { govt: true });

    // 6. Chhattisgarh
    expectSingleDate('Chhattisgarh', 'chherchera', '2026-01-03', { govt: true });
    expectSingleDate('Chhattisgarh', 'hareli', '2026-08-12', { govt: true });
    expectSingleDate('Chhattisgarh', 'pola', '2026-09-11', { govt: true });
    expectSingleDate('Chhattisgarh', 'hartalika_teej', '2026-09-14', { govt: true, enContains: 'Teeja' });
    expectSingleDate('Chhattisgarh', 'karma_puja', '2026-09-22');
    // Dussehra 2026 outside the Udaya-Dashami regions = 20 Oct (Aparahna-vyapini Dashami, Drik Panchang)
    expectSingleDate('Chhattisgarh', 'vijaya_dashami', '2026-10-20', { govt: true, enContains: 'Bastar Dussehra' });
    expectSingleDate('Chhattisgarh', 'chhattisgarh_rajyotsava', '2026-11-01', { govt: true });
    expectSingleDate('Chhattisgarh', 'guru_ghasidas_jayanti', '2026-12-18', { govt: true });

    // 7. Delhi
    expectSingleDate('Delhi', 'lohri', '2026-01-13');
    expectSingleDate('Delhi', 'holi', '2026-03-04', { govt: true });
    expectSingleDate('Delhi', 'sheetala_ashtami', '2026-03-11');
    expectSingleDate('Delhi', 'mahavir_jayanti', '2026-03-31', { govt: true });
    expectSingleDate('Delhi', 'valmiki_jayanti', '2026-10-26', { govt: true });
    expectSingleDate('Delhi', 'ahoi_ashtami', '2026-11-01');
    expectSingleDate('Delhi', 'guru_tegh_bahadur_martyrdom', '2026-11-24', { govt: false });
    expectSingleDate('Delhi', 'gita_jayanti', '2026-12-20');

    // 8. Haryana
    expectSingleDate('Haryana', 'shaheed_diwas', '2026-03-23', { govt: true });
    expectSingleDate('Haryana', 'udham_singh_martyrdom', '2026-07-31', { govt: true });
    expectSingleDate('Haryana', 'haryana_heroes_day', '2026-09-23', { govt: true });
    expectSingleDate('Haryana', 'valmiki_jayanti', '2026-10-26', { govt: true });
    expectSingleDate('Haryana', 'haryana_day', '2026-11-01', { govt: true });
    expectSingleDate('Haryana', 'gita_jayanti', '2026-12-20', { enContains: 'Kurukshetra' });

    // 9 & 10. Punjab & Chandigarh (Vaisakhi = 1 Vaisakh Sangrand, 14 Apr 2026)
    for (const pbUt of ['Punjab', 'Chandigarh']) {
      expectSingleDate(pbUt, 'hola_mohalla', '2026-03-04');
      expectSingleDate(pbUt, 'baisakhi', '2026-04-14', { govt: true });
      expectSingleDate(pbUt, 'hariyali_teej', '2026-08-15', { enContains: 'Teeyan' });
      expectSingleDate(pbUt, 'guru_granth_sahib_parkash', '2026-09-12');
      expectSingleDate(pbUt, 'guru_ram_das_prakash', '2026-10-27');
      expectSingleDate(pbUt, 'deepavali', '2026-11-08', { govt: true, enContains: 'Bandi Chhor Divas' });
      expectSingleDate(pbUt, 'guru_tegh_bahadur_martyrdom', pbUt === 'Punjab' ? '2026-12-14' : '2026-11-24', { govt: true });
    }
    expectSingleDate('Punjab', 'guru_arjan_dev_martyrdom', '2026-06-18', { govt: true });
    expectSingleDate('Chandigarh', 'guru_arjan_dev_martyrdom', '2026-06-18', { govt: false });
    expectSingleDate('Punjab', 'bhagat_singh_jayanti', '2026-09-28');

    // 11. Uttarakhand (hill Sangrand: each Sankranti on the civil date of the transit — Harela 16 Jul 2026)
    expectSingleDate('Uttarakhand', 'uttarayani_ghughutiya', '2026-01-14', { govt: false });
    expectSingleDate('Uttarakhand', 'phool_dei', '2026-03-15');
    expectSingleDate('Uttarakhand', 'bikhauti', '2026-04-14');
    expectSingleDate('Uttarakhand', 'harela', '2026-07-16', { govt: true });
    expectSingleDate('Uttarakhand', 'ghee_sankranti', '2026-08-17');
    expectSingleDate('Uttarakhand', 'nanda_devi_ashtami', '2026-09-19');
    expectSingleDate('Uttarakhand', 'uttarakhand_day', '2026-11-09');
    expectSingleDate('Uttarakhand', 'devotthana_ekadashi', '2026-11-20', { govt: true, enContains: 'Egas' });

    // 12. Himachal Pradesh
    expectSingleDate('Himachal Pradesh', 'hp_statehood_day', '2026-01-25', { govt: true });
    expectSingleDate('Himachal Pradesh', 'himachal_day', '2026-04-15', { govt: true });
    expectSingleDate('Himachal Pradesh', 'maharana_pratap_jayanti', '2026-06-17', { govt: true });
    // Shimla Vriddhi Jyestha Purnima (2026-06-29 & 06-30) resolves to Udaya Purnima on 2026-06-30
    expectSingleDate('Himachal Pradesh', 'kabir_jayanti', '2026-06-29', { govt: true });
    expectSingleDate('Himachal Pradesh', 'sair_festival', '2026-09-17');
    // Vijayadashami 2026 = 20 Oct (Aparahna Dashami); the Kullu Dussehra fair opens on the Udaya Dashami, 21 Oct
    expectSingleDate('Himachal Pradesh', 'vijaya_dashami', '2026-10-20', { govt: true, enContains: 'Vijaya Dashami' });
    expectSingleDate('Himachal Pradesh', 'kullu_dussehra', '2026-10-21', { enContains: 'Kullu Dussehra' });

    // 13. Jammu and Kashmir
    expectSingleDate('Jammu and Kashmir', 'shiva_ratri', '2026-02-15', { govt: true, enContains: 'Herath' });
    expectSingleDate('Jammu and Kashmir', 'navreh', '2026-03-19', { govt: true });
    expectSingleDate('Jammu and Kashmir', 'baisakhi', '2026-04-14', { govt: true });
    expectSingleDate('Jammu and Kashmir', 'kheer_bhawani', '2026-06-22', { govt: true });
    expectSingleDate('Jammu and Kashmir', 'raksha_bandhan', '2026-08-28', { enContains: 'Amarnath Yatra' });
    expectSingleDate('Jammu and Kashmir', 'maharaja_hari_singh_jayanti', '2026-09-23', { govt: true });
    expectSingleDate('Jammu and Kashmir', 'jk_accession_day', '2026-10-26', { govt: true });

    // 14. Ladakh
    expectSingleDate('Ladakh', 'baisakha_purnima', '2026-05-01', { govt: true, enContains: 'Buddha Purnima' });
    expectSingleDate('Ladakh', 'saga_dawa', '2026-05-31');
    expectSingleDate('Ladakh', 'hemis_tsechu', '2026-06-24', { govt: true });
    expectSingleDate('Ladakh', 'chokhor_duchen', '2026-07-18');
    expectSingleDate('Ladakh', 'ladakh_ut_day', '2026-10-31');
    expectSingleDate('Ladakh', 'lhabab_duchen', '2026-11-01');
  });

  it('proves dynamic multi-year Pausha Shukla astronomy for Guru Gobind Singh Jayanti & Ladakh Losar across 2025, 2026, and 2027', () => {
    const punjabSpec = NORTH_CENTRAL_SPECS.find((s) => s.stateEn === 'Punjab')!;
    const biharSpec = NORTH_CENTRAL_SPECS.find((s) => s.stateEn === 'Bihar')!;
    const ladakhSpec = NORTH_CENTRAL_SPECS.find((s) => s.stateEn === 'Ladakh')!;

    const pb2025 = scanGregorianYear(2025, punjabSpec);
    const br2025 = scanGregorianYear(2025, biharSpec);
    const pb2027 = scanGregorianYear(2027, punjabSpec);
    const br2027 = scanGregorianYear(2027, biharSpec);

    expect(pb2025.byId.get('guru_gobind_singh_jayanti')?.map((h) => h.iso)).toEqual(['2025-01-06', '2025-12-27']);
    expect(br2025.byId.get('guru_gobind_singh_jayanti')?.map((h) => h.iso)).toEqual(['2025-01-06', '2025-12-27']);
    expect(scans2026.get('Punjab')!.byId.get('guru_gobind_singh_jayanti')).toBeUndefined();
    expect(scans2026.get('Bihar')!.byId.get('guru_gobind_singh_jayanti')).toBeUndefined();
    expect(pb2027.byId.get('guru_gobind_singh_jayanti')?.map((h) => h.iso)).toEqual(['2027-01-15']);
    expect(br2027.byId.get('guru_gobind_singh_jayanti')?.map((h) => h.iso)).toEqual(['2027-01-15']);
    expect(pb2027.byId.get('guru_gobind_singh_jayanti')![0].fest.isGovernmentHoliday).toBe(true);

    const la2025 = scanGregorianYear(2025, ladakhSpec);
    const la2027 = scanGregorianYear(2027, ladakhSpec);
    const losar2025Dates = la2025.byId.get('losar_ladakh')?.map((h) => h.iso) || [];
    expect(losar2025Dates).toHaveLength(1);
    expect(losar2025Dates[0]).toBe('2025-12-20');
    const losar2027Dates = la2027.byId.get('losar_ladakh')?.map((h) => h.iso) || [];
    expect(losar2027Dates).toEqual(['2027-12-28']);
  });

  it('enforces strict cross-state isolation and 100% pure trilingual scripts across all 5,110 day evaluations', () => {
    const exclusiveOwnership: Array<[string, string[]]> = [
      ['sarhul', ['Jharkhand']],
      ['hareli', ['Chhattisgarh']],
      ['harela', ['Uttarakhand']],
      ['phool_dei', ['Uttarakhand']],
      ['ghee_sankranti', ['Uttarakhand']],
      ['nanda_devi_ashtami', ['Uttarakhand']],
      ['uttarayani_ghughutiya', ['Uttarakhand']],
      ['hemis_tsechu', ['Ladakh']],
      ['chokhor_duchen', ['Ladakh']],
      ['lhabab_duchen', ['Ladakh']],
      ['ladakh_ut_day', ['Ladakh']],
      ['kheer_bhawani', ['Jammu and Kashmir']],
      ['navreh', ['Jammu and Kashmir']],
      ['maharaja_hari_singh_jayanti', ['Jammu and Kashmir']],
      ['jk_accession_day', ['Jammu and Kashmir']],
      ['hola_mohalla', ['Punjab', 'Chandigarh']],
      ['guru_arjan_dev_martyrdom', ['Punjab', 'Chandigarh', 'Haryana']],
      ['guru_granth_sahib_parkash', ['Punjab', 'Chandigarh']],
      ['guru_ram_das_prakash', ['Punjab', 'Chandigarh']],
      ['bhagat_singh_jayanti', ['Punjab']],
      ['sair_festival', ['Himachal Pradesh']],
      ['hp_statehood_day', ['Himachal Pradesh']],
      ['himachal_day', ['Himachal Pradesh']],
      ['ramdev_teja_dashami', ['Rajasthan']],
      ['rajasthan_diwas', ['Rajasthan']],
      ['narmada_jayanti', ['Madhya Pradesh']],
      ['mp_foundation_day', ['Madhya Pradesh']],
      ['bihar_diwas', ['Bihar']],
      ['veer_kunwar_singh_jayanti', ['Bihar']],
      ['up_diwas', ['Uttar Pradesh']],
      ['dev_deepawali', ['Uttar Pradesh']],
      ['haryana_heroes_day', ['Haryana']],
      ['haryana_day', ['Haryana']],
      ['chherchera', ['Chhattisgarh']],
      ['guru_ghasidas_jayanti', ['Chhattisgarh']],
      ['chhattisgarh_rajyotsava', ['Chhattisgarh']],
      ['hul_diwas', ['Jharkhand']],
      ['sohrai', ['Jharkhand']],
      ['tusu_parab', ['Jharkhand']],
      ['jharkhand_foundation_day', ['Jharkhand']],
    ];

    for (const [festId, allowedStates] of exclusiveOwnership) {
      for (const spec of NORTH_CENTRAL_SPECS) {
        const hasFest = scans2026.get(spec.stateEn)!.byId.has(festId);
        expect(
          hasFest,
          `Cross-state isolation failed for '${festId}' in '${spec.stateEn}' (expected ${allowedStates.includes(spec.stateEn)})`
        ).toBe(allowedStates.includes(spec.stateEn));
      }
    }

    // Pure trilingual script check across all 5,110 day records
    for (const spec of NORTH_CENTRAL_SPECS) {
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

  it('renders authentic Batch 1 regional festivals in Print Studio & the festival list across languages with zero Odisha leakage', () => {
    const printCases: Array<{
      stateEn: string;
      month0: number;
      expectedEn: string;
      expectedHi: string;
    }> = [
      { stateEn: 'Jharkhand', month0: 2, expectedEn: 'Sarhul Festival', expectedHi: 'सरहुल महापर्व' },
      { stateEn: 'Chhattisgarh', month0: 7, expectedEn: 'Hareli Festival', expectedHi: 'हरेली तिहार' },
      { stateEn: 'Uttarakhand', month0: 6, expectedEn: 'Harela Festival', expectedHi: 'हरेला महापर्व' },
      { stateEn: 'Ladakh', month0: 5, expectedEn: 'Hemis Tsechu Festival', expectedHi: 'हेमिस त्सेचू' },
      { stateEn: 'Jammu and Kashmir', month0: 2, expectedEn: 'Navreh', expectedHi: 'नवरेह' },
      { stateEn: 'Rajasthan', month0: 2, expectedEn: 'Gangaur Festival', expectedHi: 'गणगौर महापर्व' },
    ];

    for (const pc of printCases) {
      const spec = NORTH_CENTRAL_SPECS.find((s) => s.stateEn === pc.stateEn)!;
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
      { stateEn: 'Jharkhand', date: '2026-03-15', expectedEn: 'Sarhul Festival', expectedHi: 'सरहुल' },
      { stateEn: 'Ladakh', date: '2026-06-20', expectedEn: 'Hemis Tsechu Festival', expectedHi: 'हेमिस' },
      { stateEn: 'Chhattisgarh', date: '2026-08-08', expectedEn: 'Hareli Festival', expectedHi: 'हरेली' },
    ];

    for (const uc of upcomingCases) {
      const spec = NORTH_CENTRAL_SPECS.find((s) => s.stateEn === uc.stateEn)!;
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
