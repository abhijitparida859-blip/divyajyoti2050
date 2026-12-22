/**
 * Which states keep a festival as a government holiday.
 *
 * Only the red "holiday" mark comes from here; the day of a festival is worked out by the engine.
 * Read on 21 Dec 2026 from the 2027 holiday orders (West Bengal, Assam, Andhra Pradesh, Telangana, Karnataka,
 * Kerala, Tamil Nadu, Gujarat, Punjab, Haryana, Rajasthan, Bihar, Uttar Pradesh, Himachal Pradesh, Goa) and the
 * 2026 lists of the other states, as printed by newspapers and holiday sites. A restricted / optional holiday
 * (offices stay open) is not a holiday here. When two lists disagree the mark is left out:
 * a holiday that is not one is worse than one that is missing.
 * Festivals that are not in this table keep the mark of their own rule.
 */
import type { DynamicOdiaDayInfo } from './odia_calendar_engine';

const AN = 'Andaman and Nicobar Islands';
const AP = 'Andhra Pradesh';
const AR = 'Arunachal Pradesh';
const AS = 'Assam';
const BR = 'Bihar';
const CH = 'Chandigarh';
const CG = 'Chhattisgarh';
const DD = 'Dadra and Nagar Haveli and Daman and Diu';
const DL = 'Delhi';
const GA = 'Goa';
const GJ = 'Gujarat';
const HR = 'Haryana';
const HP = 'Himachal Pradesh';
const JK = 'Jammu and Kashmir';
const JH = 'Jharkhand';
const KA = 'Karnataka';
const KL = 'Kerala';
const LA = 'Ladakh';
const LD = 'Lakshadweep';
const MP = 'Madhya Pradesh';
const MH = 'Maharashtra';
const MN = 'Manipur';
const ML = 'Meghalaya';
const MZ = 'Mizoram';
const NL = 'Nagaland';
const OD = 'Odisha';
const PY = 'Puducherry';
const PB = 'Punjab';
const RJ = 'Rajasthan';
const SK = 'Sikkim';
const TN = 'Tamil Nadu';
const TG = 'Telangana';
const TR = 'Tripura';
const UP = 'Uttar Pradesh';
const UK = 'Uttarakhand';
const WB = 'West Bengal';

const GURU_NANAK = [AR, AS, BR, CG, GJ, HR, HP, JH, MP, MH, MZ, NL, PB, RJ, TG, UK, UP, WB, DL, JK, LA, CH, AN, LD, DD, OD];

export const HOLIDAY_STATES: Record<string, readonly string[]> = {
  new_year_day: [TN, PY, WB, AR, MN, ML, MZ, NL, SK],
  vivekananda_jayanti: [WB],
  makara_sankranti: [AP, TG, KA, AR, SK, UP, OD],
  uttarayan: [GJ, DD],
  bhogi: [AP, TG],
  uttarayani_ghughutiya: [],
  tusu_parab: [],
  maghi: [],
  saraswati_puja: [WB, TR, HR, BR, OD],
  magha_purnima: [PB, HR, HP, CH, BR, UP],
  shiva_ratri: [AP, TG, KA, KL, CG, GJ, HR, HP, JH, MP, MH, OD, PB, RJ, TR, UK, UP, BR, WB, DL, CH, JK, LA],
  holika_dahan: [UP, RJ, CG, JH],
  chaitra_navratri: [],
  cheti_chand: [GJ, RJ, MP, CG],
  mahavir_jayanti: [CG, GJ, HR, JH, KA, MP, MH, MZ, PB, RJ, TN, TR, UP, DL, CH, LD, WB, BR, DD],
  labour_day: [TN, KL, KA, WB, AS, BR, GA, TR, PY, PB, MN],
  akshaya_tritiya: [MP, RJ, HP, HR, PB, KA],
  baisakha_purnima: [AR, CG, HP, JH, MP, MH, MZ, SK, UK, UP, DL, JK, LA, CH, WB, TR, AN, AS, BR, DD, OD],
  guru_arjan_dev_martyrdom: [PB],
  kabir_jayanti: [PB, HR, HP, CG, BR],
  hariyali_teej: [],
  varalakshmi_vratam: [AP],
  raksha_bandhan: [UP, UK, RJ, MP, HR, GJ, CG, HP, WB, DD],
  janmashtami: [AP, TG, TN, KL, BR, CG, GJ, HR, HP, JH, MP, MN, ML, NL, PB, RJ, SK, TR, UK, UP, DL, JK, LA, CH, AN, WB, AS, DD, OD],
  ratha_yatra: [OD, MN, WB],
  vishwakarma_puja: [WB],
  mahalaya: [WB, TR, KA, OD],
  sharadiya_navratri: [RJ],
  maha_saptami: [WB, TR, AS, BR, OD],
  durga_ashtami: [WB, TR, AS, BR, JH, MN, RJ, TG, AP, AR, SK, OD],
  maha_navami: [WB, TR, AS, BR, JH, KL, KA, TN, PY, UP, ML, SK, OD],
  valmiki_jayanti: [DL, HR, PB, CH, HP, KA, UP],
  naraka_chaturdashi: [KA],
  govardhan_puja: [RJ, UP],
  bhai_dooj: [GJ, MH, WB, UP, MP, MN, RJ, SK, UK, AS, BR],
  chhath_puja: [BR, JH, CG, WB, AS, DL],
  guru_nanak_gurpurab: GURU_NANAK,
  dev_deepawali: GURU_NANAK,
  kartika_purnima: GURU_NANAK,
  guru_gobind_singh_jayanti: [PB, HR, BR, RJ, JK],
  // Odisha: not in the notified list (Panchayati Raj Divas was taken off it in 2025)
  shesa_raja: [],
  snana_purnima: [],
  bahuda_yatra: [],
  suna_besha: [],
  panchayati_raj_dibasa: [],
};

type Festival = DynamicOdiaDayInfo['festivals'][number];

/** "(… सरकारी छुट्टी)" must not stay in the words of a day that is no holiday. */
const HOLIDAY_NOTE = /\s*\([^()]*(?:राजकीय अवकाश|सरकारी छुट्टी|ସରକାରୀ ଛୁଟି|State Holiday|Public Holiday)[^()]*\)/g;

/** First year a modern day is kept: a calendar of 1910 has no Independence Day. */
const FIRST_YEAR: Record<string, number> = {
  independence_day: 1947, republic_day: 1950, gandhi_jayanti: 1948, ambedkar_jayanti: 1928, netaji_jayanti: 1946,
  patel_jayanti: 2014, nehru_jayanti: 1964, teachers_day: 1962, constitution_day: 2015, yoga_day: 2015, womens_day: 1975,
  labour_day: 1923, shaheed_diwas: 1932, world_tribal_day: 1995, vivekananda_jayanti: 1985,
  utkala_dibasa: 1936, panchayati_raj_dibasa: 1993, pakhala_dibasa: 2015, bihar_diwas: 1912, rabindra_jayanti: 1911,
  maharashtra_day: 1960, gujarat_day: 1960, karnataka_rajyotsava: 1956, kerala_piravi: 1956, ap_formation_day: 1956,
  mp_foundation_day: 1956, tamil_nadu_day: 1967, telangana_day: 2014, haryana_day: 1966, haryana_heroes_day: 1966,
  himachal_day: 1948, hp_statehood_day: 1971, goa_liberation_day: 1961, goa_statehood_day: 1987, ne_statehood_day: 1972,
  nagaland_day: 1963, statehood_feb20: 1987, sikkim_day: 1975, chhattisgarh_rajyotsava: 2000, jharkhand_foundation_day: 2000,
  uttarakhand_day: 2000, up_diwas: 1950, rajasthan_diwas: 1949, jk_accession_day: 1947, puducherry_de_jure: 1962,
  puducherry_liberation_day: 1954, kokborok_day: 1979, nupi_lan_day: 1939, remna_ni: 1986, yma_day: 1935, mhip_day: 1974,
  asom_divas: 1996, indigenous_faith_day: 1986, sangai_festival: 2010, wangala_festival: 1976, u_soso_tham_day: 1941,
  babu_jagjivan_ram_jayanti: 1987, bhagat_singh_jayanti: 1932, udham_singh_martyrdom: 1941, bir_bikram_jayanti: 1948,
  maharaja_hari_singh_jayanti: 1962, mannam_jayanti: 1971, ayyankali_jayanti: 1942, sree_narayana_guru_samadhi: 1928,
};
/** The holiday lists the marks come from are lists of the Republic; earlier years carry no mark. */
export const FIRST_HOLIDAY_LIST_YEAR = 1950;
/** Banks have closed on the 2nd and 4th Saturday since 1 September 2015. */
export const bankSaturdaysKept = (year: number, month0: number) => year > 2015 || (year === 2015 && month0 >= 8);

export function applyStateHolidayMarks(stateEn: string, festivals: Festival[], year: number): void {
  for (let i = festivals.length - 1; i >= 0; i -= 1) {
    if (year < (FIRST_YEAR[festivals[i].id] ?? 0)) festivals.splice(i, 1);
  }
  for (const f of festivals) {
    const states = HOLIDAY_STATES[f.id];
    if (states) f.isGovernmentHoliday = states.includes(stateEn);
    if (year < FIRST_HOLIDAY_LIST_YEAR) f.isGovernmentHoliday = false;
    if (f.isGovernmentHoliday) continue;
    f.descriptionOr = f.descriptionOr?.replace(HOLIDAY_NOTE, '');
    f.descriptionHi = f.descriptionHi?.replace(HOLIDAY_NOTE, '');
    f.descriptionEn = f.descriptionEn?.replace(HOLIDAY_NOTE, '');
  }
}
