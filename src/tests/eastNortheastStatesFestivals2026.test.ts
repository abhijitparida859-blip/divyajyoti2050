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

interface Batch3StateSpec {
  stateEn: string;
  cityEn: string;
  cityHi: string;
  cityOr: string;
  lat: number;
  lon: number;
  expectedEdition: string;
}

const EAST_NORTHEAST_SPECS: Batch3StateSpec[] = [
  { stateEn: 'Odisha', cityEn: 'Puri', cityHi: 'पुरी', cityOr: 'ପୁରୀ', lat: 19.8135, lon: 85.8312, expectedEdition: 'kohinoor' },
  { stateEn: 'West Bengal', cityEn: 'Kolkata', cityHi: 'कोलकाता', cityOr: 'କଲିକତା', lat: 22.5726, lon: 88.3639, expectedEdition: 'bengal_bangabda' },
  { stateEn: 'Assam', cityEn: 'Guwahati', cityHi: 'गुवाहाटी', cityOr: 'ଗୁଆହାଟୀ', lat: 26.1445, lon: 91.7362, expectedEdition: 'assam_bhaskarabda' },
  { stateEn: 'Tripura', cityEn: 'Agartala', cityHi: 'अगरतला', cityOr: 'ଆଗରତାଲା', lat: 23.8315, lon: 91.2868, expectedEdition: 'bengal_bangabda' },
  { stateEn: 'Manipur', cityEn: 'Imphal', cityHi: 'इम्फाल', cityOr: 'ଇମ୍ଫାଲ', lat: 24.817, lon: 93.9368, expectedEdition: 'drik_all_india' },
  { stateEn: 'Meghalaya', cityEn: 'Shillong', cityHi: 'शिलांग', cityOr: 'ଶିଲଙ୍ଗ', lat: 25.5788, lon: 91.8933, expectedEdition: 'drik_all_india' },
  { stateEn: 'Mizoram', cityEn: 'Aizawl', cityHi: 'आइजोल', cityOr: 'ଆଇଜୋଲ', lat: 23.7271, lon: 92.7176, expectedEdition: 'drik_all_india' },
  { stateEn: 'Nagaland', cityEn: 'Kohima', cityHi: 'कोहिमा', cityOr: 'କୋହିମା', lat: 25.6751, lon: 94.1086, expectedEdition: 'drik_all_india' },
  { stateEn: 'Sikkim', cityEn: 'Gangtok', cityHi: 'गंगटोक', cityOr: 'ଗ୍ୟାଙ୍ଗଟକ', lat: 27.3389, lon: 88.6065, expectedEdition: 'drik_all_india' },
  { stateEn: 'Arunachal Pradesh', cityEn: 'Itanagar', cityHi: 'ईटानगर', cityOr: 'ଇଟାନଗର', lat: 27.0844, lon: 93.6053, expectedEdition: 'drik_all_india' },
  { stateEn: 'Andaman and Nicobar Islands', cityEn: 'Port Blair', cityHi: 'पोर्ट ब्लेयर', cityOr: 'ପୋର୍ଟ ବ୍ଲେୟାର', lat: 11.6234, lon: 92.7265, expectedEdition: 'bengal_bangabda' },
];

const ODISHA_ONLY_FORBIDDEN_IDS = [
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
  'netrotsava',
  'jhulana_yatra',
  'khudurukuni_osha',
  'dutibahana_osha',
  'chhadakhai',
  'sudasha_brata',
  'panchayati_raj_dibasa',
  'pakhala_dibasa',
  'madhusudan_jayanti',
];

const OTHER_BATCH_FORBIDDEN_IDS = [
  'sarhul',
  'hareli',
  'harela',
  'hemis_tsechu',
  'navreh',
  'hola_mohalla',
  'thai_pongal',
  'thiruvonam',
  'bonalu_telangana',
  'kanakadasa_jayanti',
  'ashadhi_ekadashi',
  'sao_joao_goa',
  'bestu_varas',
];

const ODISHA_RECURRING_IDS = new Set([
  'chaitra_mangalabara',
  'khudurukuni_osha',
  'manabasa_gurubara',
]);

interface YearScanResult {
  spec: Batch3StateSpec;
  days: Array<{ iso: string; info: DynamicOdiaDayInfo }>;
  byId: Map<string, Array<{ iso: string; fest: DynamicOdiaDayInfo['festivals'][number] }>>;
}

function scanYear2026(spec: Batch3StateSpec): YearScanResult {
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

function expectFestivalOn(
  scan: YearScanResult,
  id: string,
  expectedIso: string,
  opts?: { govt?: boolean; nameEnIncludes?: string; nameHiIncludes?: string }
): void {
  const hits = scan.byId.get(id) || [];
  expect(
    hits.map((h) => h.iso),
    `${scan.spec.stateEn}: expected "${id}" strictly on ${expectedIso}`
  ).toEqual([expectedIso]);

  const hit = hits[0].fest;
  if (opts?.govt !== undefined) {
    expect(Boolean(hit.isGovernmentHoliday), `${scan.spec.stateEn} ${id} govt flag`).toBe(opts.govt);
  }
  if (opts?.nameEnIncludes) {
    expect(hit.nameEn, `${scan.spec.stateEn} ${id} EN label`).toContain(opts.nameEnIncludes);
  }
  if (opts?.nameHiIncludes) {
    expect(hit.nameHi, `${scan.spec.stateEn} ${id} HI label`).toContain(opts.nameHiIncludes);
  }
}

describe('Phase 6: East, Northeast & Islands (All 11 States/UTs including Odisha Audit) — 2026 Festival & Parba-Parbani Verification', () => {
  const origLS = (globalThis as { localStorage?: Storage }).localStorage;

  beforeEach(() => {
    const store = new Map<string, string>();
    (globalThis as { localStorage?: unknown }).localStorage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        store.set(k, String(v));
      },
      removeItem: (k: string) => {
        store.delete(k);
      },
      clear: () => {
        store.clear();
      },
    };
  });

  afterEach(() => {
    (globalThis as { localStorage?: Storage }).localStorage = origLS;
  });

  const scans = new Map<string, YearScanResult>();
  for (const spec of EAST_NORTHEAST_SPECS) {
    scans.set(spec.stateEn, scanYear2026(spec));
  }

  it('audits all 365 days of 2026 across all 11 East, Northeast & Islands States/UTs with exact regional dates, govt holidays, and zero duplicates', () => {
    for (const spec of EAST_NORTHEAST_SPECS) {
      expect(getRecommendedPanjikaForState(spec.stateEn)).toBe(spec.expectedEdition);
      const scan = scans.get(spec.stateEn)!;
      expect(scan.days.length).toBe(365);

      const isOdisha = spec.stateEn === 'Odisha';
      const beshaCount = scan.days.filter((d) => Boolean(d.info.jagannathBesha)).length;
      if (isOdisha) {
        expect(beshaCount).toBeGreaterThanOrEqual(10);
      } else {
        expect(beshaCount, `${spec.stateEn} must have zero Srimandir Beshas`).toBe(0);
      }

      // Every non-Odisha state must have zero Odisha-only or Batch 1/2 exclusives
      if (!isOdisha) {
        for (const forbidden of ODISHA_ONLY_FORBIDDEN_IDS) {
          expect(scan.byId.has(forbidden), `Odisha leak "${forbidden}" in ${spec.stateEn}`).toBe(false);
        }
      }
      for (const forbidden of OTHER_BATCH_FORBIDDEN_IDS) {
        expect(scan.byId.has(forbidden), `Other-region leak "${forbidden}" in ${spec.stateEn}`).toBe(false);
      }

      // No duplicate festival IDs in 2026 (except Odisha weekly vratas)
      for (const [id, hits] of scan.byId.entries()) {
        if (isOdisha && ODISHA_RECURRING_IDS.has(id)) {
          expect(hits.length).toBeGreaterThanOrEqual(3);
          expect(hits.length).toBeLessThanOrEqual(6);
        } else {
          expect(hits.length, `${spec.stateEn} duplicate festival "${id}" on ${hits.map((h) => h.iso).join(', ')}`).toBe(1);
        }
      }
    }

    // 1. Odisha (Full Kohinoor/Srimandir & State Holidays Audit)
    const od = scans.get('Odisha')!;
    expectFestivalOn(od, 'sudasha_brata', '2026-02-26', { govt: false, nameEnIncludes: 'Sudasha Brata' });
    expectFestivalOn(od, 'dola_purnima', '2026-03-03', { govt: true });
    expectFestivalOn(od, 'holi_odisha', '2026-03-04', { govt: true, nameEnIncludes: 'Holi' });
    expectFestivalOn(od, 'panchayati_raj_dibasa', '2026-03-05', { govt: false, nameEnIncludes: 'Panchayati Raj' });
    expectFestivalOn(od, 'pakhala_dibasa', '2026-03-20', { govt: false, nameEnIncludes: 'Pakhala' });
    expectFestivalOn(od, 'mahavir_jayanti', '2026-03-31', { govt: false, nameEnIncludes: 'Mahavir Jayanti' });
    expectFestivalOn(od, 'utkala_dibasa', '2026-04-01', { govt: true });
    // Sankranti days follow the transit (Drik sunset rule): Pana 14 Apr, Raja 15 Jun, Vishwakarma 17 Sep
    // (Odisha 2026 holiday list); Tula transit ~8 PM on 17 Oct is after sunset → Garbhana Sankranti 18 Oct.
    expectFestivalOn(od, 'pana_sankranti', '2026-04-14', { govt: true });
    expectFestivalOn(od, 'madhusudan_jayanti', '2026-04-28', { govt: false, nameEnIncludes: 'Madhusudan Das' });
    expectFestivalOn(od, 'raja_sankranti', '2026-06-15', { govt: true });
    expectFestivalOn(od, 'netrotsava', '2026-07-15', { govt: false, nameEnIncludes: 'Netrotsava' });
    expectFestivalOn(od, 'ratha_yatra', '2026-07-16', { govt: true });
    expectFestivalOn(od, 'jhulana_yatra', '2026-08-22', { govt: false, nameEnIncludes: 'Jhulana Yatra' });
    expect((od.byId.get('khudurukuni_osha') || []).map((h) => h.iso)).toEqual([
      '2026-08-30',
      '2026-09-06',
      '2026-09-13',
      '2026-09-20',
    ]);
    expectFestivalOn(od, 'sankranti_aswina', '2026-09-17', { govt: false, nameEnIncludes: 'Vishwakarma Puja' });
    expectFestivalOn(od, 'dutibahana_osha', '2026-10-04', { govt: false, nameEnIncludes: 'Dutibahana Osha' });
    expectFestivalOn(od, 'sankranti_kartika', '2026-10-18', { govt: false, nameEnIncludes: 'Garbhana Sankranti' });
    expectFestivalOn(od, 'kartika_purnima', '2026-11-24', { govt: true, nameEnIncludes: 'Boita Bandana' });
    expectFestivalOn(od, 'chhadakhai', '2026-11-25', { govt: false, nameEnIncludes: 'Chhadakhai' });

    // 2. West Bengal
    const wb = scans.get('West Bengal')!;
    expectFestivalOn(wb, 'dol_jatra', '2026-03-03', { govt: true, nameEnIncludes: 'Dol Jatra' });
    expectFestivalOn(wb, 'mahavir_jayanti', '2026-03-31', { govt: true });
    expectFestivalOn(wb, 'charak_puja', '2026-04-14', { govt: false, nameEnIncludes: 'Charak Puja' });
    expectFestivalOn(wb, 'poila_boishakh', '2026-04-15', { govt: true, nameEnIncludes: 'Poila Boishakh' });
    expectFestivalOn(wb, 'rabindra_jayanti', '2026-05-09', { govt: true, nameEnIncludes: 'Rabindra Jayanti' });
    expectFestivalOn(wb, 'jamai_sasthi', '2026-06-20', { govt: false });
    expectFestivalOn(wb, 'snan_yatra_bengal', '2026-06-29', { govt: false, nameEnIncludes: 'Mahesh' });
    expectFestivalOn(wb, 'ratha_yatra', '2026-07-16', { govt: true });
    expectFestivalOn(wb, 'ulta_rath', '2026-07-24', { govt: false, nameEnIncludes: 'Ulta Rath' });
    expectFestivalOn(wb, 'vishwakarma_puja', '2026-09-17', { govt: true, nameEnIncludes: 'Vishwakarma Puja' });
    expectFestivalOn(wb, 'kojagiri_lakshmi_puja', '2026-10-25', { govt: true });
    expectFestivalOn(wb, 'bhai_dooj', '2026-11-11', { govt: true, nameEnIncludes: 'Bhai Phonta' });
    expectFestivalOn(wb, 'jagaddhatri_puja', '2026-11-19', { govt: false, nameEnIncludes: 'Jagaddhatri Puja' });
    expectFestivalOn(wb, 'kartika_purnima', '2026-11-24', { govt: true, nameEnIncludes: 'Rash Yatra', nameHiIncludes: 'रास पूर्णिमा' });

    // 3. Assam
    const as = scans.get('Assam')!;
    expectFestivalOn(as, 'uruka', '2026-01-14', { govt: false, nameEnIncludes: 'Uruka' });
    expectFestivalOn(as, 'magh_bihu', '2026-01-15', { govt: true, nameEnIncludes: 'Bhogali Bihu' });
    expectFestivalOn(as, 'me_dam_me_phi', '2026-01-31', { govt: true, nameEnIncludes: 'Me-Dam-Me-Phi' });
    expectFestivalOn(as, 'dol_jatra', '2026-03-03', { govt: true, nameEnIncludes: 'Doul Utsav' });
    expectFestivalOn(as, 'goru_bihu', '2026-04-14', { govt: true, nameEnIncludes: 'Goru Bihu' });
    expectFestivalOn(as, 'bohag_bihu', '2026-04-15', { govt: true, nameEnIncludes: 'Rongali Bihu' });
    expectFestivalOn(as, 'ambubachi_mela', '2026-06-22', { govt: false, nameEnIncludes: 'Ambubachi Mela' });
    expectFestivalOn(as, 'madhavdeva_tithi', '2026-09-02', { govt: true, nameEnIncludes: 'Madhavdeva' });
    expectFestivalOn(as, 'sankardeva_tithi', '2026-09-13', { govt: true, nameEnIncludes: 'Sankardeva' });
    expectFestivalOn(as, 'vishwakarma_puja', '2026-09-17', { govt: false });
    expectFestivalOn(as, 'kati_bihu', '2026-10-18', { govt: true });
    expectFestivalOn(as, 'vijaya_dashami', '2026-10-21', { govt: true, nameEnIncludes: 'Srimanta Sankardeva Janmotsav' });
    expectFestivalOn(as, 'lachit_divas', '2026-11-24', { govt: false, nameEnIncludes: 'Lachit Divas' });
    expectFestivalOn(as, 'asom_divas', '2026-12-02', { govt: false });

    // 4. Tripura
    const tr = scans.get('Tripura')!;
    expectFestivalOn(tr, 'kokborok_day', '2026-01-19', { govt: false, nameEnIncludes: 'Kokborok' });
    expectFestivalOn(tr, 'ne_statehood_day', '2026-01-21', { govt: true, nameEnIncludes: 'Tripura Statehood' });
    expectFestivalOn(tr, 'charak_puja', '2026-04-14', { govt: true, nameEnIncludes: 'Charak Puja' });
    expectFestivalOn(tr, 'poila_boishakh', '2026-04-15', { govt: true });
    expectFestivalOn(tr, 'garia_puja', '2026-04-21', { govt: true, nameEnIncludes: 'Garia Puja' });
    expectFestivalOn(tr, 'kharchi_puja', '2026-07-22', { govt: true, nameEnIncludes: 'Kharchi Puja' });
    expectFestivalOn(tr, 'bir_bikram_jayanti', '2026-08-19', { govt: true, nameEnIncludes: 'Bir Bikram' });
    expectFestivalOn(tr, 'vishwakarma_puja', '2026-09-17', { govt: false });

    // 5. Manipur
    const mn = scans.get('Manipur')!;
    expectFestivalOn(mn, 'ne_statehood_day', '2026-01-21', { govt: true, nameEnIncludes: 'Manipur Statehood' });
    expectFestivalOn(mn, 'dol_jatra', '2026-03-03', { govt: true, nameEnIncludes: 'Yaoshang' });
    expectFestivalOn(mn, 'cheiraoba', '2026-03-19', { govt: true, nameEnIncludes: 'Cheiraoba' });
    expectFestivalOn(mn, 'khongjom_day', '2026-04-23', { govt: true, nameEnIncludes: 'Khongjom Day' });
    expectFestivalOn(mn, 'ratha_yatra', '2026-07-16', { govt: true, nameEnIncludes: 'Kang' });
    expectFestivalOn(mn, 'patriots_day_manipur', '2026-08-13', { govt: true, nameEnIncludes: "Patriots' Day" });
    expectFestivalOn(mn, 'mera_chaorel_houba', '2026-10-11', { govt: false, nameEnIncludes: 'Mera Chaorel Houba' });
    expectFestivalOn(mn, 'bhai_dooj', '2026-11-11', { govt: true, nameEnIncludes: 'Ningol Chakouba' });
    expectFestivalOn(mn, 'sangai_festival', '2026-11-21', { govt: false, nameEnIncludes: 'Sangai Festival' });
    expectFestivalOn(mn, 'mera_houchongba', '2026-10-26', { govt: false, nameEnIncludes: 'Mera Houchongba' });
    expectFestivalOn(mn, 'kartika_purnima', '2026-11-24', { govt: false, nameEnIncludes: 'Maha Raas' });
    expectFestivalOn(mn, 'nupi_lan_day', '2026-12-12', { govt: true, nameEnIncludes: 'Nupi Lan Day' });

    // 6. Meghalaya
    const ml = scans.get('Meghalaya')!;
    expectFestivalOn(ml, 'ne_statehood_day', '2026-01-21', { govt: true, nameEnIncludes: 'Meghalaya Statehood' });
    expectFestivalOn(ml, 'u_tirot_sing_day', '2026-07-17', { govt: true, nameEnIncludes: 'U Tirot Sing' });
    expectFestivalOn(ml, 'wangala_festival', '2026-11-13', { govt: true, nameEnIncludes: 'Wangala' });
    expectFestivalOn(ml, 'seng_kut_snem', '2026-11-23', { govt: true, nameEnIncludes: 'Seng Kut Snem' });
    expectFestivalOn(ml, 'pa_togan_sangma_day', '2026-12-12', { govt: true, nameEnIncludes: 'Pa Togan' });
    expectFestivalOn(ml, 'u_soso_tham_day', '2026-12-18', { govt: true, nameEnIncludes: 'U Soso Tham' });
    expectFestivalOn(ml, 'u_kiang_nangbah_day', '2026-12-30', { govt: true, nameEnIncludes: 'U Kiang Nangbah' });

    // 7. Mizoram
    const mz = scans.get('Mizoram')!;
    expectFestivalOn(mz, 'missionary_day_mizoram', '2026-01-11', { govt: true, nameEnIncludes: 'Missionary Day' });
    expectFestivalOn(mz, 'statehood_feb20', '2026-02-20', { govt: true, nameEnIncludes: 'Mizoram Statehood' });
    expectFestivalOn(mz, 'chapchar_kut', '2026-03-13', { govt: true, nameEnIncludes: 'Chapchar Kut' });
    expectFestivalOn(mz, 'yma_day', '2026-06-15', { govt: true, nameEnIncludes: 'YMA Day' });
    expectFestivalOn(mz, 'remna_ni', '2026-06-30', { govt: true, nameEnIncludes: 'Remna Ni' });
    expectFestivalOn(mz, 'pawl_kut', '2026-12-15', { govt: false, nameEnIncludes: 'Pawl Kut' });

    // 8. Nagaland
    const nl = scans.get('Nagaland')!;
    expectFestivalOn(nl, 'sekrenyi', '2026-02-25', { govt: false, nameEnIncludes: 'Sekrenyi' });
    expectFestivalOn(nl, 'moatsu', '2026-05-01', { govt: false, nameEnIncludes: 'Moatsu' });
    expectFestivalOn(nl, 'tuluni', '2026-07-08', { govt: false, nameEnIncludes: 'Tuluni' });
    expectFestivalOn(nl, 'tsungremmong', '2026-08-01', { govt: false, nameEnIncludes: 'Tsungremmong' });
    expectFestivalOn(nl, 'tokhu_emong', '2026-11-07', { govt: false, nameEnIncludes: 'Tokhu Emong' });
    expectFestivalOn(nl, 'nagaland_day', '2026-12-01', { govt: true, nameEnIncludes: 'Nagaland Statehood' });

    // 9. Sikkim
    const sk = scans.get('Sikkim')!;
    expectFestivalOn(sk, 'losar_tibetan', '2026-02-18', { govt: true, nameEnIncludes: 'Losar' });
    expectFestivalOn(sk, 'bhumchu', '2026-03-03', { govt: false, nameEnIncludes: 'Bhumchu' });
    // Sikkim Government Notification 89/Home/2025: Saga Dawa 31 May, Drukpa Tshezi 18 July, Pang Lhabsol 28 August
    expectFestivalOn(sk, 'baisakha_purnima', '2026-05-01', { govt: true, nameEnIncludes: 'Buddha Purnima' });
    expectFestivalOn(sk, 'saga_dawa', '2026-05-31', { govt: true, nameEnIncludes: 'Saga Dawa' });
    expectFestivalOn(sk, 'sikkim_day', '2026-05-16', { govt: true, nameEnIncludes: 'Sikkim State Day' });
    expectFestivalOn(sk, 'tendong_lho_rum_faat', '2026-08-08', { govt: true, nameEnIncludes: 'Tendong Lho Rum Faat' });
    expectFestivalOn(sk, 'drukpa_tshechi', '2026-07-18', { govt: true, nameEnIncludes: 'Drukpa Tshechi' });
    expectFestivalOn(sk, 'indrajatra_sikkim', '2026-09-25', { govt: true, nameEnIncludes: 'Indrajatra' });
    expectFestivalOn(sk, 'pang_lhabsol', '2026-08-28', { govt: true, nameEnIncludes: 'Pang Lhabsol' });
    expectFestivalOn(sk, 'lhabab_duchen', '2026-11-01', { govt: true, nameEnIncludes: 'Lhabab Duchen' });
    expectFestivalOn(sk, 'tamu_lochar', '2026-12-30', { govt: true, nameEnIncludes: 'Tamu Lochar' });

    // 10. Arunachal Pradesh
    const ar = scans.get('Arunachal Pradesh')!;
    expectFestivalOn(ar, 'losar_tibetan', '2026-02-18', { govt: true, nameEnIncludes: 'Losar' });
    expectFestivalOn(ar, 'statehood_feb20', '2026-02-20', { govt: true, nameEnIncludes: 'Arunachal Pradesh Statehood' });
    expectFestivalOn(ar, 'nyokum_yullo', '2026-02-26', { govt: true, nameEnIncludes: 'Nyokum Yullo' });
    expectFestivalOn(ar, 'mopin', '2026-04-05', { govt: true, nameEnIncludes: 'Mopin' });
    expectFestivalOn(ar, 'bohag_bihu', '2026-04-15', { govt: true, nameEnIncludes: 'Sangken & Bohag Bihu' });
    expectFestivalOn(ar, 'baisakha_purnima', '2026-05-01', { govt: true, nameEnIncludes: 'Buddha Purnima' });
    expectFestivalOn(ar, 'saga_dawa', '2026-05-31', { govt: false, nameEnIncludes: 'Saga Dawa' });
    expectFestivalOn(ar, 'dree_festival', '2026-07-05', { govt: true, nameEnIncludes: 'Dree Festival' });
    expectFestivalOn(ar, 'solung', '2026-09-01', { govt: true, nameEnIncludes: 'Solung' });
    expectFestivalOn(ar, 'indigenous_faith_day', '2026-12-01', { govt: true, nameEnIncludes: 'Indigenous Faith Day' });

    // 11. Andaman and Nicobar Islands
    const an = scans.get('Andaman and Nicobar Islands')!;
    expectFestivalOn(an, 'island_tourism_festival', '2026-01-05', { govt: false, nameEnIncludes: 'Island Tourism' });
    expectFestivalOn(an, 'poila_boishakh', '2026-04-15', { govt: false, nameEnIncludes: 'Poila Boishakh' });
    expectFestivalOn(an, 'vishwakarma_puja', '2026-09-17', { govt: false, nameEnIncludes: 'Vishwakarma Puja' });
    expectFestivalOn(an, 'andaman_nicobar_day', '2026-11-01', { govt: false, nameEnIncludes: 'Andaman & Nicobar UT' });
    expectFestivalOn(an, 'netaji_tricolour_day', '2026-12-30', { govt: false, nameEnIncludes: 'Netaji Flag Hoisting' });
  });

  it('proves multi-year dynamic astronomy (2025 & 2027) for Pausha Shukla festivals (Sikkim Losoong & Odisha Samba Dashami)', () => {
    const collectPausha = (year: number) => {
      const losoong: string[] = [];
      const samba: string[] = [];
      for (let m = 0; m < 12; m++) {
        const dim = new Date(year, m + 1, 0).getDate();
        for (let d = 1; d <= dim; d++) {
          const iso = `${year}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
          const skDay = calculateOdiaCalendarDay(new Date(year, m, d, 12, 0, 0), 27.3389, 88.6065, 'assam_bhaskarabda', 'Sikkim');
          if (skDay.festivals.some((f) => f.id === 'losoong_namsoong')) losoong.push(iso);
          const odDay = calculateOdiaCalendarDay(new Date(year, m, d, 12, 0, 0), 19.8135, 85.8312, 'kohinoor', 'Odisha');
          if (odDay.festivals.some((f) => f.id === 'samba_dashami')) samba.push(iso);
        }
      }
      return { losoong, samba };
    };

    const y2025 = collectPausha(2025);
    expect(y2025.losoong).toEqual(['2025-12-20']);
    expect(y2025.samba).toEqual(['2025-01-09', '2025-12-30']);

    const y2027 = collectPausha(2027);
    expect(y2027.losoong).toEqual(['2027-12-28']); // the one before was 9 December 2026
    expect(y2027.samba).toEqual(['2027-01-18']);
  });

  it('enforces strict cross-state isolation & 100% pure trilingual scripts across all 11 states (4,015 days)', () => {
    // Authentic regional isolation checks
    expect(scans.get('Manipur')!.byId.has('bohag_bihu')).toBe(false);
    expect(scans.get('Assam')!.byId.has('poila_boishakh')).toBe(false);
    expect(scans.get('Assam')!.byId.has('charak_puja')).toBe(false);
    expect(scans.get('West Bengal')!.byId.has('goru_bihu')).toBe(false);
    expect(scans.get('West Bengal')!.byId.has('garia_puja')).toBe(false);
    expect(scans.get('West Bengal')!.byId.has('kharchi_puja')).toBe(false);
    expect(scans.get('Tripura')!.byId.has('jagaddhatri_puja')).toBe(false);
    expect(scans.get('Arunachal Pradesh')!.byId.has('pang_lhabsol')).toBe(false);
    expect(scans.get('Arunachal Pradesh')!.byId.has('drukpa_tshechi')).toBe(false);
    expect(scans.get('Sikkim')!.byId.has('nyokum_yullo')).toBe(false);
    expect(scans.get('Meghalaya')!.byId.has('chapchar_kut')).toBe(false);
    expect(scans.get('Mizoram')!.byId.has('wangala_festival')).toBe(false);
    expect(scans.get('Nagaland')!.byId.has('khongjom_day')).toBe(false);
    expect(scans.get('Andaman and Nicobar Islands')!.byId.has('rabindra_jayanti')).toBe(false);

    // 100% pure trilingual script & non-empty descriptionHi check across all 4,015 days
    for (const spec of EAST_NORTHEAST_SPECS) {
      const scan = scans.get(spec.stateEn)!;
      for (const { iso, info } of scan.days) {
        for (const f of info.festivals) {
          expect(f.nameOr.trim().length, `${spec.stateEn} ${iso} ${f.id} empty nameOr`).toBeGreaterThan(0);
          expect(f.nameHi.trim().length, `${spec.stateEn} ${iso} ${f.id} empty nameHi`).toBeGreaterThan(0);
          expect(f.nameEn.trim().length, `${spec.stateEn} ${iso} ${f.id} empty nameEn`).toBeGreaterThan(0);
          expect(f.descriptionOr.trim().length, `${spec.stateEn} ${iso} ${f.id} empty descOr`).toBeGreaterThan(0);
          expect((f.descriptionHi || '').trim().length, `${spec.stateEn} ${iso} ${f.id} empty descHi`).toBeGreaterThan(0);
          expect(f.descriptionEn.trim().length, `${spec.stateEn} ${iso} ${f.id} empty descEn`).toBeGreaterThan(0);

          expect(f.nameOr, `${spec.stateEn} ${iso} ${f.id} OR has Deva`).not.toMatch(DEVA_LETTER_RE);
          expect(f.descriptionOr, `${spec.stateEn} ${iso} ${f.id} descOr has Deva`).not.toMatch(DEVA_LETTER_RE);
          expect(f.nameHi, `${spec.stateEn} ${iso} ${f.id} HI has Odia`).not.toMatch(ODIA_RE);
          expect(f.descriptionHi || '', `${spec.stateEn} ${iso} ${f.id} descHi has Odia`).not.toMatch(ODIA_RE);
          expect(f.nameEn, `${spec.stateEn} ${iso} ${f.id} EN has Odia`).not.toMatch(ODIA_RE);
          expect(f.nameEn, `${spec.stateEn} ${iso} ${f.id} EN has Deva`).not.toMatch(DEVA_RE);
          expect(f.descriptionEn, `${spec.stateEn} ${iso} ${f.id} descEn has Odia`).not.toMatch(ODIA_RE);
          expect(f.descriptionEn, `${spec.stateEn} ${iso} ${f.id} descEn has Deva`).not.toMatch(DEVA_RE);
        }
      }
    }
  });

  it('renders authentic Batch 3 regional festivals in Print Studio & the festival list with zero Odisha leakage for non-Odisha states and authentic Kohinoor data for Odisha', () => {
    const printCases = [
      { stateEn: 'West Bengal', month0: 3, expectedEn: 'Poila Boishakh', expectedHi: 'पोइला बैसाख', isOdisha: false },
      { stateEn: 'Assam', month0: 3, expectedEn: 'Goru Bihu', expectedHi: 'गोरु बिहू', isOdisha: false },
      { stateEn: 'Tripura', month0: 6, expectedEn: 'Kharchi Puja', expectedHi: 'खर्ची पूजा', isOdisha: false },
      { stateEn: 'Manipur', month0: 10, expectedEn: 'Ningol Chakouba', expectedHi: 'निंगोल चाकोबा', isOdisha: false },
      { stateEn: 'Mizoram', month0: 2, expectedEn: 'Chapchar Kut', expectedHi: 'चपचार कुट', isOdisha: false },
      { stateEn: 'Sikkim', month0: 7, expectedEn: 'Pang Lhabsol', expectedHi: 'पांग ल्हाबसोल', isOdisha: false },
      { stateEn: 'Arunachal Pradesh', month0: 8, expectedEn: 'Solung', expectedHi: 'सोलुंग', isOdisha: false },
      { stateEn: 'Odisha', month0: 2, expectedEn: 'Panchayati Raj', expectedHi: 'पंचायती राज', isOdisha: true },
    ];

    for (const pc of printCases) {
      const spec = EAST_NORTHEAST_SPECS.find((s) => s.stateEn === pc.stateEn)!;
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

        if (!pc.isOdisha) {
          for (const leak of ['Kalia Panjika', 'କାଳିଆ ପାଞ୍ଜି', 'कालिया पंचांग', 'Gajapati', 'Amli', 'ରତ୍ନସିଂହାସନ']) {
            expect(visible, `Odisha leak "${leak}" in ${pc.stateEn} (${lang}) print`).not.toContain(leak);
          }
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
      { stateEn: 'West Bengal', date: '2026-11-12', expectedEn: 'Jagaddhatri Puja', expectedHi: 'जगद्धात्री पूजा' },
      { stateEn: 'Assam', date: '2026-06-15', expectedEn: 'Ambubachi Mela', expectedHi: 'अंबुबाची मेला' },
      { stateEn: 'Sikkim', date: '2026-08-27', expectedEn: 'Pang Lhabsol', expectedHi: 'पांग ल्हाबसोल' },
      { stateEn: 'Mizoram', date: '2026-03-10', expectedEn: 'Chapchar Kut', expectedHi: 'चपचार कुट' },
    ];

    for (const uc of upcomingCases) {
      const spec = EAST_NORTHEAST_SPECS.find((s) => s.stateEn === uc.stateEn)!;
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
