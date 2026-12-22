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

export function applyStateHolidayMarks(stateEn: string, festivals: Festival[]): void {
  for (const f of festivals) {
    const states = HOLIDAY_STATES[f.id];
    if (states) f.isGovernmentHoliday = states.includes(stateEn);
    if (f.isGovernmentHoliday) continue;
    f.descriptionOr = f.descriptionOr?.replace(HOLIDAY_NOTE, '');
    f.descriptionHi = f.descriptionHi?.replace(HOLIDAY_NOTE, '');
    f.descriptionEn = f.descriptionEn?.replace(HOLIDAY_NOTE, '');
  }
}
