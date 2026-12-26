import type { StarFestivalId } from './starFestivals';
import { INDIA_STATE_I18N } from '../geo/indiaOfflineSearch';
import { ALL_OFFICIAL_DISTRICTS_FLAT, districtNearness } from '../geo/indiaOfficialDistricts';
import { addEastNortheastStateFestivals } from './eastNortheastFestivals';
import { addNorthCentralStateFestivals } from './northCentralFestivals';
import { addWestSouthStateFestivals } from './westSouthFestivals';
import type {
  DynamicOdiaDayInfo,
  OdiaPanjikaEdition,
  OdiaSolarMonthInfo,
  OdishaCityLocation,
} from './odia_calendar_engine';
import { applyStateHolidayMarks } from './stateHolidays';
import type { SankrantiObservanceRule } from './regionalCalendars';
import { SANKRANTI_ONE_DAY_LATER, TRANSIT_DAY_STATES, type ListedFestival } from './governmentDates';

export interface StateFestivalContext {
  stateEn: string;
  localYear?: number;
  localMonth: number; // 0-11
  localDay: number; // 1-31
  weekday: number; // 0=Sun..6=Sat
  solarRashiIdx: number; // 0=Mesha..11=Meena
  odiaSolarMonth: OdiaSolarMonthInfo;
  odiaSolarDay: number;
  /** True when this state keeps a Sankranti today (see getStateSankrantiRule). */
  isSankranti: boolean;
  /** Rashi whose Sankranti this state keeps today / kept yesterday / two days ago (null when none). */
  sankrantiRashiIdx?: number | null;
  sankrantiYesterdayRashiIdx?: number | null;
  sankrantiTwoDaysAgoRashiIdx?: number | null;
  /** Solar month entered at today's Sankranti (names and ids of the Sankranti festival). */
  sankrantiSolarMonth?: OdiaSolarMonthInfo;
  isTomorrowMakaraSankranti: boolean;
  isTomorrowMeshaSankranti: boolean;
  /** The day of the government list where one names the festival, else the rule given here (governmentDates.ts). */
  isKeptToday?: (id: ListedFestival, byRule: boolean) => boolean;
  lunarMonthId: string;
  isAdhikaMasa: boolean;
  tithiNumber: number; // 1-30
  isShukla: boolean;
  isPurnimaObservance: boolean;
  isAmavasya: boolean;
  nextSunriseTithiNumber: number;
  isTithiObservanceToday: (targetTithi: number) => boolean;
  tithiPurvahna: { tithiNumber: number; isShukla: boolean; diff: number };
  tithiMadhyahna: { tithiNumber: number; isShukla: boolean; diff: number };
  tithiNishitha: { tithiNumber: number; isShukla: boolean; diff: number };
  isYesterdayPurvahnaPanchami: boolean;
  isMahaShivaratriToday: boolean;
  isShuklaPratipadaToday: boolean;
  isRamaNavamiToday: boolean;
  /** Festivals that go by a Tithi at sunset, midday or in the afternoon, not at sunrise. */
  windowFestivals: Record<'narasimha' | 'sita' | 'vatSavitri' | 'vatPurnima' | 'ahoi' | 'kalabhairav', boolean>;
  isJanmashtamiToday: boolean;
  isGaneshChaturthiToday: boolean;
  /** Aparahna-vyapini Aswina Shukla Dashami (Dussehra). Bengal-style Bijoya states keep the Udaya rule. */
  isVijayaDashamiAparahnaToday?: boolean;
  /** Mysuru panchanga: Aparahna Dashami, later day when both days touch the Aparahna. */
  isVijayaDashamiMysuruToday?: boolean;
  /** Aparahna-vyapini Aswina Shukla Navami (Maha Navami / Ayudha Puja outside the Durga Puja states). */
  isMahaNavamiAparahnaToday?: boolean;
  /** Udaya Aswina Shukla Shashthi (Durga Puja start); a Vriddhi Shashthi is kept on the first day. */
  isMahaShashthiUdayaToday?: boolean;
  isDeepavaliToday: boolean;
  isDhanterasToday: boolean;
  isJitiyaToday?: boolean;
  /** Kartika Krishna Chaturthi at moonrise. */
  isKarwaChauthToday?: boolean;
  /** Krishna Chaturdashi at dawn (Naraka Chaturdashi; Deepavali of Tamil Nadu and Kerala). */
  isNarakaDawnToday?: boolean;
  /** Kartika Amavasya at midnight. */
  isKaliPujaToday?: boolean;
  /** Aswina Amavasya in the afternoon. */
  isMahalayaToday?: boolean;
  /** Aswina Purnima at midnight (Sharad Purnima) / at dusk (Lakshmi Puja of Bengal). */
  isKojagaraNightToday?: boolean;
  isAswinaPurnimaDuskToday?: boolean;
  isMahavirJayantiToday?: boolean;
  /** The first evening with Purnima, else the sunrise day (Datta Jayanti). */
  isPurnimaDuskToday?: boolean;
  /** The lunar month before this one was the Adhika month of the same name. */
  previousMonthWasAdhika?: boolean;
  /** Date of the Malayalam calendar (Kerala only). */
  malayalamDay?: { rashiIdx: number; solarDay: number };
  /** Chaitra Shukla Dwitiya in the evening (the new Moon is seen). */
  isChetiChandToday?: boolean;
  /** Baisakha Shukla Tritiya at midday (the sunrise rule is kept in SUNRISE_TRITIYA_STATES). */
  isAkshayaTritiyaMiddayToday?: boolean;
  /** Holika Dahan today, Holi (colours) today, or neither. */
  holiDayOf?: (mode: 'general' | 'first_evening') => 'dahan' | 'colours' | null;
  /** Star festival of Tamil Nadu / Kerala on this day, or `offset` days later (starFestivals.ts). */
  isStarDayToday?: (id: StarFestivalId, offset?: number) => boolean;
  /** Tithi (1–30) at the sunrise `n` days later. */
  sunriseTithiInDays?: (n: number) => number;
  /** Another Amavasya later (1) / earlier (-1) in this solar month. In 2023 Tamil Nadu kept the second (16 August), Kerala the first (17 July). */
  isAnotherAmavasyaInSolarMonth?: (dir: 1 | -1) => boolean;
  rashiNameHi: string;
  rashiNameSanskritEn: string;
}

const CITY_ID_TO_STATE: Record<string, string> = {
  // Diaspora Metros / All-India Hubs in ALL_30_ODISHA_DISTRICTS
  delhi: 'Delhi',
  kolkata: 'West Bengal',
  mumbai: 'Maharashtra',
  bengaluru: 'Karnataka',
  hyderabad: 'Telangana',
  chennai: 'Tamil Nadu',
  surat: 'Gujarat',
  // PAN_INDIA_MAJOR_CITIES
  in_jaipur: 'Rajasthan',
  in_lucknow: 'Uttar Pradesh',
  in_varanasi: 'Uttar Pradesh',
  in_patna: 'Bihar',
  in_ahmedabad: 'Gujarat',
  in_pune: 'Maharashtra',
  in_nagpur: 'Maharashtra',
  in_bhopal: 'Madhya Pradesh',
  in_indore: 'Madhya Pradesh',
  in_chandigarh: 'Chandigarh',
  in_amritsar: 'Punjab',
  in_guwahati: 'Assam',
  in_kochi: 'Kerala',
  in_trivandrum: 'Kerala',
  in_visakhapatnam: 'Andhra Pradesh',
  in_ranchi: 'Jharkhand',
  in_raipur: 'Chhattisgarh',
  in_dehradun: 'Uttarakhand',
  in_shimla: 'Himachal Pradesh',
  in_srinagar: 'Jammu and Kashmir',
  in_leh: 'Ladakh',
  in_panaji: 'Goa',
  in_imphal: 'Manipur',
  in_gangtok: 'Sikkim',
  in_agartala: 'Tripura',
  in_portblair: 'Andaman and Nicobar Islands',
  in_gurugram: 'Haryana',
  in_itanagar: 'Arunachal Pradesh',
  in_shillong: 'Meghalaya',
  in_aizawl: 'Mizoram',
  in_kohima: 'Nagaland',
  in_puducherry: 'Puducherry',
  in_silvassa: 'Dadra and Nagar Haveli and Daman and Diu',
  in_kavaratti: 'Lakshadweep',
  // LocationSearchBox Quick & Curated Hubs
  chennai_qp: 'Tamil Nadu',
  hyderabad_qp: 'Telangana',
  jaipur_qp: 'Rajasthan',
  patna_qp: 'Bihar',
  varanasi: 'Uttar Pradesh',
  ayodhya: 'Uttar Pradesh',
  haridwar: 'Uttarakhand',
};

const STATE_ALIAS_MAP: Record<string, string> = {
  orissa: 'Odisha',
  odisha: 'Odisha',
  utkal: 'Odisha',
  'nct of delhi': 'Delhi',
  'new delhi': 'Delhi',
  pondicherry: 'Puducherry',
  'jammu & kashmir': 'Jammu and Kashmir',
  'jammu and kashmir': 'Jammu and Kashmir',
  'andaman & nicobar': 'Andaman and Nicobar Islands',
  'andaman & nicobar islands': 'Andaman and Nicobar Islands',
  'andaman and nicobar': 'Andaman and Nicobar Islands',
  'dadra & nagar haveli': 'Dadra and Nagar Haveli and Daman and Diu',
  'dadra and nagar haveli': 'Dadra and Nagar Haveli and Daman and Diu',
  'daman & diu': 'Dadra and Nagar Haveli and Daman and Diu',
  'daman and diu': 'Dadra and Nagar Haveli and Daman and Diu',
  'dnh & dd': 'Dadra and Nagar Haveli and Daman and Diu',
  uttaranchal: 'Uttarakhand',
  telengana: 'Telangana',
  chattisgarh: 'Chhattisgarh',
};

const NON_SPECIFIC_STATE_TOKENS = new Set<string>([
  '',
  'india',
  'custom',
  'gps anchor',
  'live gps',
  'saved',
]);

export function slugifyGeoToken(val: string): string {
  return (
    (val || '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '') || 'loc'
  );
}

export function buildDistrictLocationId(stateEn: string, districtEn: string): string {
  return `dist_${slugifyGeoToken(stateEn)}_${slugifyGeoToken(districtEn)}`;
}

function normalizeStateCandidate(raw?: string | null): string | null {
  const clean = (raw || '').trim();
  if (!clean) return null;
  const low = clean.toLowerCase();
  if (NON_SPECIFIC_STATE_TOKENS.has(low)) return null;
  if (clean === 'All India' || low === 'all india') return 'All India';
  if (INDIA_STATE_I18N[clean]) return clean;
  if (STATE_ALIAS_MAP[low]) return STATE_ALIAS_MAP[low];
  for (const key of Object.keys(INDIA_STATE_I18N)) {
    const label = INDIA_STATE_I18N[key];
    if (
      key.toLowerCase() === low ||
      label.hi.trim() === clean ||
      label.or.trim() === clean
    ) {
      return key;
    }
  }
  return clean;
}

/** State of the nearest district (its headquarters or the middle of its area); null outside India. */
export function resolveStateFromCoordinatesSync(lat?: number, lon?: number): string | null {
  if (typeof lat !== 'number' || typeof lon !== 'number' || !Number.isFinite(lat) || !Number.isFinite(lon)) {
    return null;
  }
  // India geographic bounding box (including Andaman & Lakshadweep)
  if (lat < 6 || lat > 37.6 || lon < 68 || lon > 97.6) {
    return null;
  }
  let bestState: string | null = null;
  let bestDistSq = Infinity;
  for (let i = 0; i < ALL_OFFICIAL_DISTRICTS_FLAT.length; i++) {
    const d = ALL_OFFICIAL_DISTRICTS_FLAT[i];
    const distSq = districtNearness(d, lat, lon);
    if (distSq < bestDistSq) {
      bestDistSq = distSq;
      bestState = d.stateEn;
    }
  }
  return bestState;
}

const STATE_SLUG_ENTRIES: Array<{ slug: string; stateEn: string }> = Object.keys(INDIA_STATE_I18N)
  .map((stateEn) => ({
    slug: stateEn
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, ''),
    stateEn,
  }))
  .sort((a, b) => b.slug.length - a.slug.length);

const AMANTA_STATES = new Set<string>([
  'Maharashtra',
  'Gujarat',
  'Karnataka',
  'Andhra Pradesh',
  'Telangana',
  'Goa',
  'Dadra and Nagar Haveli and Daman and Diu',
]);

const PURNIMANTA_NORTH_CENTRAL_STATES = new Set<string>([
  'Uttar Pradesh',
  'Bihar',
  'Madhya Pradesh',
  'Rajasthan',
  'Delhi',
  'Haryana',
  'Uttarakhand',
  'Himachal Pradesh',
  'Jharkhand',
  'Chhattisgarh',
  'Jammu and Kashmir',
  'Ladakh',
]);

const TAMIL_SOLAR_STATES = new Set<string>(['Tamil Nadu', 'Puducherry']);
const KERALA_SOLAR_STATES = new Set<string>(['Kerala', 'Lakshadweep']);
const BENGAL_SOLAR_STATES = new Set<string>([
  'West Bengal',
  'Tripura',
  'Andaman and Nicobar Islands',
]);
const ASSAM_SOLAR_STATES = new Set<string>(['Assam']);
const PUNJAB_SOLAR_STATES = new Set<string>(['Punjab', 'Chandigarh']);

export function getStateTrilingualName(stateEn: string): { en: string; hi: string; or: string } {
  if (!stateEn || stateEn === 'All India') {
    return { en: 'All India', hi: 'संपूर्ण भारत', or: 'ସମଗ୍ର ଭାରତ' };
  }
  const hit = INDIA_STATE_I18N[stateEn];
  if (hit) {
    return { en: hit.en, hi: hit.hi, or: hit.or };
  }
  return { en: stateEn, hi: stateEn, or: stateEn };
}

export function inferStateFromLocation(loc?: Partial<OdishaCityLocation> | null): string {
  if (!loc) return 'Odisha';

  const explicitState = normalizeStateCandidate(loc.stateEn);
  if (explicitState) {
    return explicitState;
  }

  const id = (loc.id || '').trim();
  const idLow = id.toLowerCase();
  if (id && (CITY_ID_TO_STATE[id] || CITY_ID_TO_STATE[idLow])) {
    return CITY_ID_TO_STATE[id] || CITY_ID_TO_STATE[idLow];
  }
  if (idLow.startsWith('dist_')) {
    const restSlug = slugifyGeoToken(id.slice(5));
    for (const entry of STATE_SLUG_ENTRIES) {
      if (restSlug === entry.slug || restSlug.startsWith(`${entry.slug}_`)) {
        return entry.stateEn;
      }
    }
  }

  const nameEn = (loc.nameEn || '').trim();
  if (nameEn) {
    const nameLow = nameEn.toLowerCase();
    const parenMatch = nameEn.match(/\(([^)]+)\)\s*(?:•.*)?$/);
    const commaMatch = nameEn.match(/,\s*([^,•(]+)\s*(?:•.*)?$/);
    for (const rawCand of [parenMatch?.[1], commaMatch?.[1], nameEn]) {
      const norm = normalizeStateCandidate(rawCand);
      if (norm && INDIA_STATE_I18N[norm]) {
        return norm;
      }
    }
    for (const key of Object.keys(INDIA_STATE_I18N)) {
      const kLow = key.toLowerCase();
      if (nameLow.includes(`(${kLow})`) || nameLow.includes(`, ${kLow}`)) {
        return key;
      }
    }
  }

  const coordState = resolveStateFromCoordinatesSync(loc.lat, loc.lon);
  if (coordState) {
    return coordState;
  }

  return 'Odisha';
}

export function getDefaultStateForPanchangEdition(
  editionId: OdiaPanjikaEdition['id'],
  currentStateEn: string
): string | null {
  const isCurrentOdisha = currentStateEn === 'Odisha';
  switch (editionId) {
    case 'kohinoor':
    case 'khadiratna':
    case 'radharaman':
    case 'bhagyajyoti':
    case 'biraja':
    case 'srimandir':
      return isCurrentOdisha ? null : 'Odisha';
    case 'tamil_thirukanitha':
      return TAMIL_SOLAR_STATES.has(currentStateEn) ? null : 'Tamil Nadu';
    case 'kerala_kollavarsham':
      return KERALA_SOLAR_STATES.has(currentStateEn) ? null : 'Kerala';
    case 'bengal_bangabda':
      return BENGAL_SOLAR_STATES.has(currentStateEn) ? null : 'West Bengal';
    case 'assam_bhaskarabda':
      return ASSAM_SOLAR_STATES.has(currentStateEn) ? null : 'Assam';
    case 'punjab_bikrami':
      return PUNJAB_SOLAR_STATES.has(currentStateEn) ? null : 'Punjab';
    case 'amanta_west_south':
      return AMANTA_STATES.has(currentStateEn) ? null : 'Maharashtra';
    case 'kashi_purnimanta':
      return PURNIMANTA_NORTH_CENTRAL_STATES.has(currentStateEn) ? null : 'Uttar Pradesh';
    case 'drik_all_india':
      return isCurrentOdisha ? 'Delhi' : null;
    default:
      return null;
  }
}

export function getRecommendedPanjikaForState(stateEn: string): OdiaPanjikaEdition['id'] {
  if (stateEn === 'Odisha') return 'kohinoor';
  if (TAMIL_SOLAR_STATES.has(stateEn)) return 'tamil_thirukanitha';
  if (KERALA_SOLAR_STATES.has(stateEn)) return 'kerala_kollavarsham';
  if (BENGAL_SOLAR_STATES.has(stateEn)) return 'bengal_bangabda';
  if (ASSAM_SOLAR_STATES.has(stateEn)) return 'assam_bhaskarabda';
  if (PUNJAB_SOLAR_STATES.has(stateEn)) return 'punjab_bikrami';
  if (AMANTA_STATES.has(stateEn)) return 'amanta_west_south';
  if (PURNIMANTA_NORTH_CENTRAL_STATES.has(stateEn)) return 'kashi_purnimanta';
  return 'drik_all_india';
}

/** Akshaya Tritiya on the sunrise Tritiya: Basava Jayanti lists of 2026 say 20 April (elsewhere 19 April). */
const SUNRISE_TRITIYA_STATES = ['Karnataka', 'Andhra Pradesh', 'Telangana'];
/** States whose 2026 holiday lists have the colours on 3 March, the day after the first Purnima evening. */
const HOLI_FIRST_EVENING_STATES = ['Maharashtra', 'Goa', 'Rajasthan', 'Madhya Pradesh', 'Andhra Pradesh', 'Karnataka', 'Meghalaya'];
/** The same, where the list of one year goes another way than the state's usual one (all lists of 2027 were read). */
const HOLI_FIRST_EVENING_BY_YEAR: Record<number, readonly string[]> = {
  2023: [...HOLI_FIRST_EVENING_STATES, 'Telangana'],
  2026: [...HOLI_FIRST_EVENING_STATES, 'Telangana'],
  2027: ['Maharashtra', 'Goa', 'Andhra Pradesh', 'Karnataka', 'Chhattisgarh', 'Uttarakhand', 'Sikkim', 'Puducherry'],
};
const holiModeOf = (stateEn: string, year = 0): 'general' | 'first_evening' =>
  inStates(stateEn, HOLI_FIRST_EVENING_BY_YEAR[year] ?? HOLI_FIRST_EVENING_STATES) ? 'first_evening' : 'general';

function inStates(stateEn: string, allowed: readonly string[]): boolean {
  return allowed.includes(stateEn);
}

/** Punjab and the hill states keep each Sankranti (Sangrand) on the civil date of the transit. */
const SANGRAND_STATES = ['Punjab', 'Haryana', 'Chandigarh', 'Himachal Pradesh', 'Jammu and Kashmir', 'Uttarakhand'];
/** States that keep their Sankranti festivals by the Bengali / Assamese solar month (midnight rule). */
const BENGALI_MONTH_STATES = ['West Bengal', 'Tripura', 'Andaman and Nicobar Islands', 'Assam', 'Arunachal Pradesh'];

/**
 * Which day a state keeps the Sankranti of `rashiIdx` (0 = Mesha … 9 = Makara). Checked against 2024–2026 dates:
 * Drik Makar Sankranti 14 Jan 2026; Odisha Pana Sankranti 14 Apr 2026 and Raja Sankranti 15 Jun 2026;
 * Vaisakhi and Puthandu 14 Apr 2026; Harela 16 Jul 2026; Vishu 15 Apr 2026; Makaravilakku 14 Jan 2026;
 * Kaveri Sankramana 17 Oct 2026; Poila Boishakh 15 Apr 2025; Magh Bihu 15 Jan 2026; Kati Bihu 18 Oct 2026;
 * Vishwakarma Puja 17 Sep 2026.
 */
export function getStateSankrantiRule(stateEn: string, rashiIdx: number, year?: number): SankrantiObservanceRule {
  const usual = usualSankrantiRule(stateEn, rashiIdx);
  // One list prints the festival a day later than the rule of the state (`year`: that of the January).
  const later = rashiIdx === 9 && year !== undefined && SANKRANTI_ONE_DAY_LATER[year]?.includes(stateEn);
  return later ? { ...usual, offsetDays: (usual.offsetDays + 1) as 0 | 1 } : usual;
}

function usualSankrantiRule(stateEn: string, rashiIdx: number): SankrantiObservanceRule {
  // Makar Sankranti after sunset: the lists of these states print the day of the transit itself.
  if (rashiIdx === 9 && inStates(stateEn, TRANSIT_DAY_STATES)) return { rule: 'punjab_sangrand', offsetDays: 0 };
  if (inStates(stateEn, SANGRAND_STATES)) return { rule: 'punjab_sangrand', offsetDays: 0 };
  if (inStates(stateEn, BENGALI_MONTH_STATES)) {
    if (stateEn === 'Assam' && rashiIdx === 6) return { rule: 'assam_noon', offsetDays: 0 }; // Kati Bihu
    // Poila Boishakh / Bohag Bihu (1 Boishakh) and Magh Bihu (1 Magh) open the month;
    // every other Sankranti (Charak, Poush Sankranti, Vishwakarma Puja) is the last day of the old month.
    const opensMonth = rashiIdx === 0 || (stateEn === 'Assam' && rashiIdx === 9);
    return { rule: 'bengal_midnight', offsetDays: opensMonth ? 0 : -1 };
  }
  if (inStates(stateEn, ['Kerala', 'Lakshadweep'])) {
    if (rashiIdx === 0) return { rule: 'odisha_sunrise', offsetDays: 0 }; // Vishu: Vishukkani at the first Mesha sunrise
    if (rashiIdx === 9) return { rule: 'punjab_sangrand', offsetDays: 0 }; // Makaravilakku on the Sankramam day
    return { rule: 'kerala_aparahna', offsetDays: 0 }; // Malayalam month 1 (Vrishchikam 1 = Mandala Kala)
  }
  // Talakaveri Teerthodbhava happens at the Tula transit moment itself.
  if (stateEn === 'Karnataka' && rashiIdx === 6) return { rule: 'punjab_sangrand', offsetDays: 0 };
  if (stateEn === 'Odisha') return { rule: 'odisha_evening', offsetDays: 0 };
  // Tamil Nadu (Thirukanitha Thai 1 / Chithirai 1) and every other state: Drik sunset rule.
  return { rule: 'tamil_sunset', offsetDays: 0 };
}

/**
 * Checks whether targetTithi (1..30) is observed today, safely deduplicating Vriddhi tithis
 * and recovering same-paksha Kshaya tithis (2..15, 17..30) skipped between two sunrises.
 */
export function isStateTithiToday(ctx: StateFestivalContext, targetTithi: number): boolean {
  if (ctx.isTithiObservanceToday(targetTithi)) return true;
  if ((targetTithi >= 2 && targetTithi <= 15) || (targetTithi >= 17 && targetTithi <= 30)) {
    const expectedNext = targetTithi === 30 ? 1 : targetTithi + 1;
    return ctx.tithiNumber === targetTithi - 1 && ctx.nextSunriseTithiNumber === expectedNext;
  }
  return false;
}

/** Checks Purnima observance (tithi 15) with Vriddhi deduplication & Kshaya Purnima recovery. */
export function isStatePurnimaToday(ctx: StateFestivalContext): boolean {
  return ctx.isPurnimaObservance || (ctx.isShukla && ctx.tithiNumber === 14 && ctx.nextSunriseTithiNumber === 16);
}

/** Checks Amavasya observance (tithi 30) with Vriddhi deduplication & Kshaya Amavasya recovery. */
export function isStateAmavasyaToday(ctx: StateFestivalContext): boolean {
  return isStateTithiToday(ctx, 30);
}

/**
 * Generates authentic, strictly verifiable regional & Pan-India festivals for all non-Odisha
 * Indian States/UTs without injecting Odisha-only Parba-Parbani or Puri Srimandir Beshas.
 */
export function buildNonOdishaStateFestivals(ctx: StateFestivalContext): {
  sankrantiName?: { or: string; hi: string; en: string };
  festivals: DynamicOdiaDayInfo['festivals'];
  isApr1BankClosing: boolean;
} {
  const {
    stateEn,
    localMonth,
    localDay,
    weekday,
    solarRashiIdx,
    odiaSolarMonth,
    odiaSolarDay,
    isSankranti,
    isTomorrowMakaraSankranti,
    lunarMonthId,
    isAdhikaMasa,
    tithiNumber,
    isShukla,
    isYesterdayPurvahnaPanchami,
    isKeptToday = (_id, byRule) => byRule,
    isMahaShivaratriToday,
    isShuklaPratipadaToday,
    isRamaNavamiToday,
    isJanmashtamiToday,
    isGaneshChaturthiToday,
    isDeepavaliToday,
    isDhanterasToday,
    rashiNameHi,
    rashiNameSanskritEn,
    tithiPurvahna,
  } = ctx;

  const isTithiToday = (targetTithi: number): boolean => isStateTithiToday(ctx, targetTithi);
  const isPurnimaToday = (): boolean => isStatePurnimaToday(ctx);
  const isAmavasyaToday = (): boolean => isStateAmavasyaToday(ctx);

  const festivals: DynamicOdiaDayInfo['festivals'] = [];
  let sankrantiName: { or: string; hi: string; en: string } | undefined;
  let isApr1BankClosing = false;

  // 1. Solar Sankranti (Regionally authentic across South, East, North & West India)
  if (isSankranti) {
    // The Sun may still be in the old sign at today's sunrise (afternoon transit), so name the festival
    // after the sign it enters today, not the sunrise sign.
    const solarRashiIdx = ctx.sankrantiRashiIdx ?? ctx.solarRashiIdx;
    const odiaSolarMonth = ctx.sankrantiSolarMonth ?? ctx.odiaSolarMonth;
    const rNameOr = odiaSolarMonth.rashiOr;
    const rNameHi = rashiNameHi || odiaSolarMonth.nameHi;
    const rNameEn = rashiNameSanskritEn || odiaSolarMonth.rashiEn;

    let festId = `sankranti_${odiaSolarMonth.id}`;
    let sOr = `${rNameOr} ସଂକ୍ରାନ୍ତି`;
    let sHi = `${rNameHi} संक्रांति`;
    let sEn = `${rNameEn} Sankranti`;
    let descOr = 'ସୂର୍ଯ୍ୟ ଦେବଙ୍କ ନୂତନ ରାଶି ପ୍ରବେଶ। ସ୍ନାନ, ଦାନ ଓ ପୁଣ୍ୟକାଳ ପାଳନ।';
    let descHi = 'सूर्य देव का नवीन राशि में प्रवेश। पवित्र स्नान, दान एवं पुण्यकाल।';
    let descEn = 'Auspicious solar transit (Sankranti) observed with holy bath and charity.';
    let govt = false;

    if (solarRashiIdx === 0) {
      // Mesha Sankranti (Mid-April Regional Solar New Years)
      if (inStates(stateEn, ['Tamil Nadu', 'Puducherry'])) {
        festId = 'puthandu';
        sOr = 'ପୁଥାଣ୍ଡୁ (ତାମିଲ ନବବର୍ଷ / ମେଷ ସଂକ୍ରାନ୍ତି)';
        sHi = 'पुथांडु (तमिल नववर्ष / मेष संक्रांति)';
        sEn = 'Puthandu (Tamil New Year)';
        descOr = 'ତାମିଲନାଡ଼ୁ ଓ ପୁଦୁଚେରୀର ପାରମ୍ପରିକ ସୌର ନବବର୍ଷ (ଚିତ୍ତିରାଇ ୧) ଓ ମଙ୍ଗଳ କାନୀ ଦର୍ଶନ।';
        descHi = 'तमिलनाडु एवं पुदुचेरी का पारंपरिक सौर नववर्ष (चित्तिरई 1) एवं कन्नी दर्शन।';
        descEn = 'Traditional Tamil Solar New Year celebrated in Tamil Nadu & Puducherry on Chithirai 1.';
        govt = stateEn === 'Tamil Nadu' || stateEn === 'Puducherry';
      } else if (inStates(stateEn, ['Kerala', 'Lakshadweep'])) {
        festId = 'vishu';
        sOr = 'ବିଷୁ (କେରଳ ମାଲାୟାଲମ୍ ନବବର୍ଷ)';
        sHi = 'विषु (केरल मलयालम नववर्ष / मेष संक्रांति)';
        sEn = 'Vishu (Malayalam New Year)';
        descOr = 'କେରଳର ମେଡ଼ମ୍ ୧ ବିଷୁ ପର୍ବ, ବିଷୁ କାନୀ ଦର୍ଶନ ଓ ବିଷୁ କୈନୀଟ୍ଟମ୍।';
        descHi = 'केरल का मेष संक्रांति विषु पर्व, प्रातः विषु कन्नी दर्शन एवं सद्या भोज।';
        descEn = 'Malayalam agricultural & astronomical New Year celebrated with Vishukkani and Vishu Sadya.';
        govt = stateEn === 'Kerala';
      } else if (inStates(stateEn, ['West Bengal', 'Tripura', 'Andaman and Nicobar Islands'])) {
        festId = 'poila_boishakh';
        sOr = 'ପଇଲା ବୈଶାଖ (ବଙ୍ଗଳା ନବବର୍ଷ)';
        sHi = 'पोइला बैसाख (बंगाली नववर्ष)';
        sEn = 'Poila Boishakh (Bengali New Year)';
        descOr = 'ପଶ୍ଚିମବଙ୍ଗ, ତ୍ରିପୁରା ଓ ଆଣ୍ଡାମାନ-ନିକୋବରର ଶୁଭ ବଙ୍ଗଳା ନବବର୍ଷ (ବୈଶାଖ ୧) ଓ ହାଲଖାତା ପୂଜା।';
        descHi = 'पश्चिम बंगाल, त्रिपुरा एवं अंडमान-निकोबार का शुभ बंगाली नववर्ष (वैशाख 1) व हलखाता पूजन।';
        descEn = 'First day of the Bengali solar calendar (1 Boishakh), celebrated with Haalkhata and Mangal Shobhajatra.';
        govt = stateEn === 'West Bengal' || stateEn === 'Tripura';
      } else if (inStates(stateEn, ['Assam', 'Arunachal Pradesh'])) {
        const isArunachal = stateEn === 'Arunachal Pradesh';
        festId = 'bohag_bihu';
        sOr = isArunachal
          ? 'ସାଙ୍ଗକେନ୍ ଓ ବୋହାଗ ବିହୁ (ଅରୁଣାଚଳ ନବବର୍ଷ)'
          : 'ବୋହାଗ / ରୋଙ୍ଗାଲି ବିହୁ (ଆସାମ ନବବର୍ଷ)';
        sHi = isArunachal
          ? 'सांगकेन एवं बोहाग बिहू (अरुणाचल नववर्ष)'
          : 'बोहाग / रोंगाली बिहू (असमिया नववर्ष)';
        sEn = isArunachal
          ? 'Sangken & Bohag Bihu (Arunachal New Year)'
          : 'Bohag / Rongali Bihu (Assamese New Year)';
        descOr = isArunachal
          ? 'ଅରୁଣାଚଳ ପ୍ରଦେଶର ପବିତ୍ର ସାଙ୍ଗକେନ୍ ଜଳ-ଉତ୍ସବ, ବୋହାଗ ବିହୁ ଓ ସୌର ନବବର୍ଷ (ସରକାରୀ ଛୁଟି)।'
          : 'ଆସାମର ପ୍ରମୁଖ ବସନ୍ତ ଓ କୃଷି ନବବର୍ଷ ମହୋତ୍ସବ (ରୋଙ୍ଗାଲି ବିହୁ)।';
        descHi = isArunachal
          ? 'अरुणाचल प्रदेश का पावन सांगकेन जल उत्सव, बोहाग बिहू एवं सौर नववर्ष (राजकीय अवकाश)।'
          : 'असम का प्रमुख कृषि एवं वसंत नववर्ष महापर्व (रोंगाली बिहू) व बिहू नृत्य।';
        descEn = isArunachal
          ? 'Official Arunachal Pradesh State Holiday celebrating Sangken water festival and Bohag Bihu New Year.'
          : 'Premier Assamese Spring & Agrarian New Year festival ushering in Rongali Bihu festivities.';
        govt = true;
      } else if (inStates(stateEn, ['Punjab', 'Haryana', 'Chandigarh', 'Himachal Pradesh', 'Jammu and Kashmir'])) {
        festId = 'baisakhi';
        sOr = 'ବୈଶାଖୀ / ମେଷ ସଂକ୍ରାନ୍ତି (ଫସଲ ଓ ଖାଲସା ପ୍ରତିଷ୍ଠା ପର୍ବ)';
        sHi = 'बैसाखी / मेष संक्रांति (फसल व खालसा पर्व)';
        sEn = 'Baisakhi / Vaisakhi (Mesha Sankranti)';
        descOr = 'ପଞ୍ଜାବ ଓ ଉତ୍ତର ଭାରତର ରବି ଶସ୍ୟ ଉତ୍ସବ ଏବଂ ଖାଲସା ପନ୍ଥ ପ୍ରତିଷ୍ଠା ଦିବସ।';
        descHi = 'पंजाब व उत्तर भारत का रबी फसल कटाई पर्व तथा खालसा पंथ स्थापना दिवस।';
        descEn = 'North Indian spring harvest festival and sacred Khalsa Panth foundation celebration.';
        govt = inStates(stateEn, ['Punjab', 'Chandigarh', 'Himachal Pradesh', 'Jammu and Kashmir']);
      } else if (inStates(stateEn, ['Bihar', 'Jharkhand'])) {
        festId = 'jur_sital';
        sOr = 'ଜୁଡ଼ ଶୀତଳ / ସତୁଆନୀ (ମେଷ ସଂକ୍ରାନ୍ତି)';
        sHi = 'जूड़ शीतल / सतुआनी (मेष संक्रांति)';
        sEn = 'Jur Sital / Satuani (Mesha Sankranti)';
        descOr = 'ମିଥିଲା, ବିହାର ଓ ଝାଡ଼ଖଣ୍ଡର ପାରମ୍ପରିକ ମେଷ ସଂକ୍ରାନ୍ତି ଓ ସତୁଆ-ଆମ୍ବ ଦାନ ପର୍ବ।';
        descHi = 'बिहार व झारखंड का पारंपरिक मेष संक्रांति एवं सतुआनी स्नान-दान पर्व।';
        descEn = 'Traditional Mesha Sankranti harvest observance in Bihar & Jharkhand.';
      } else if (stateEn === 'Uttarakhand') {
        festId = 'bikhauti';
        sOr = 'ବିଖୌତୀ (ମେଷ ସଂକ୍ରାନ୍ତି ମେଳା)';
        sHi = 'बिखौती / विषुवत (मेष संक्रांति पर्व)';
        sEn = 'Bikhauti (Mesha Sankranti)';
        descOr = 'ଉତ୍ତରାଖଣ୍ଡର ପାରମ୍ପରିକ ମେଷ ସଂକ୍ରାନ୍ତି ତୀର୍ଥ ସ୍ନାନ ଓ ସାଂସ୍କୃତିକ ମେଳା।';
        descHi = 'उत्तराखंड का पारंपरिक मेष संक्रांति पुण्य स्नान एवं लोक पर्व।';
        descEn = 'Traditional Uttarakhand Mesha Sankranti observance with holy river dips.';
      } else {
        festId = 'mesha_sankranti';
        sOr = 'ମେଷ ସଂକ୍ରାନ୍ତି (ସୌର ବର୍ଷାରମ୍ଭ)';
        sHi = 'मेष संक्रांति (वैशाख सौर प्रारंभ)';
        sEn = 'Mesha Sankranti (Solar New Year Transit)';
      }
    } else if (solarRashiIdx === 3) {
      if (stateEn === 'Uttarakhand') {
        festId = 'harela';
        sOr = 'ହରେଲା ମହୋତ୍ସବ (କର୍କଟ ସଂକ୍ରାନ୍ତି)';
        sHi = 'हरेला महापर्व (कर्क संक्रांति)';
        sEn = 'Harela Festival (Karka Sankranti)';
        descOr = 'ଉତ୍ତରାଖଣ୍ଡ (କୁମାଉଁ ଓ ଗଡ଼ୱାଲ)ର ପ୍ରମୁଖ ହରିୟାଳୀ, କୃଷି ଓ ଶିବ-ପାର୍ବତୀ ପୂଜନ ପର୍ବ ହରେଲା (ସରକାରୀ ଛୁଟି)।';
        descHi = 'उत्तराखंड (कुमाऊँ व गढ़वाल) का प्रमुख हरियाली, वृक्षारोपण एवं लोक पर्व हरेला (राजकीय अवकाश)।';
        descEn = 'Iconic Uttarakhand monsoon greenery & planting festival celebrated on Karka Sankranti (Official State Holiday).';
        govt = true;
      }
    } else if (solarRashiIdx === 4) {
      if (stateEn === 'Uttarakhand') {
        festId = 'ghee_sankranti';
        sOr = 'ଘିଅ ସଂକ୍ରାନ୍ତି / ଓଲଗିଆ (ସିଂହ ସଂକ୍ରାନ୍ତି)';
        sHi = 'घी संक्रांति / ओलगिया (सिंह संक्रांति)';
        sEn = 'Ghee Sankranti / Olgia (Simha Sankranti)';
        descOr = 'ସିଂହ ସଂକ୍ରାନ୍ତିରେ ଉତ୍ତରାଖଣ୍ଡର ପାରମ୍ପରିକ ଫସଲ-ପଶୁଧନ କୃତଜ୍ଞତା ଓ ଘିଅ-ରୋଟୀ ପ୍ରସାଦ ପର୍ବ।';
        descHi = 'सिंह संक्रांति को उत्तराखंड में नवीन फसल एवं दुग्ध-समृद्धि के उपलक्ष्य में मनाया जाने वाला पारंपरिक घी संक्रांति पर्व।';
        descEn = 'Traditional Uttarakhand harvest & dairy thanksgiving festival celebrated on Simha Sankranti.';
      }
    } else if (solarRashiIdx === 5) {
      if (stateEn === 'Himachal Pradesh') {
        festId = 'sair_festival';
        sOr = 'ସୈର / ସଜ୍ଜୀ ମହୋତ୍ସବ (କନ୍ୟା ସଂକ୍ରାନ୍ତି)';
        sHi = 'सैर / सज्जी पर्व (कन्या संक्रांति)';
        sEn = 'Sair / Sajji Festival (Kanya Sankranti)';
        descOr = 'କନ୍ୟା ସଂକ୍ରାନ୍ତିରେ ହିମାଚଳ ପ୍ରଦେଶର ପାରମ୍ପରିକ ଶରତ ଫସଲ ଓ ମଙ୍ଗଳ ଉତ୍ସବ ସୈର।';
        descHi = 'कन्या संक्रांति पर हिमाचल प्रदेश का पारंपरिक शरद ऋतु स्वागत एवं फसल उत्सव सैर।';
        descEn = 'Traditional Himachal Pradesh autumn harvest festival marking the end of monsoon on Kanya Sankranti.';
      } else if (inStates(stateEn, ['West Bengal', 'Assam', 'Tripura', 'Andaman and Nicobar Islands'])) {
        festId = 'vishwakarma_puja';
        sOr = 'ବିଶ୍ୱକର୍ମା ପୂଜା (କନ୍ୟା ସଂକ୍ରାନ୍ତି)';
        sHi = 'विश्वकर्मा पूजा (कन्या संक्रांति)';
        sEn = 'Vishwakarma Puja (Kanya Sankranti)';
        descOr = 'କନ୍ୟା ସଂକ୍ରାନ୍ତିରେ ଦେବଶିଳ୍ପୀ ଭଗବାନ ବିଶ୍ୱକର୍ମାଙ୍କ ମହାପୂଜା, ଯନ୍ତ୍ରପାତି ବନ୍ଦନା ଓ ପତଙ୍ଗ ଉତ୍ସବ।';
        descHi = 'कन्या संक्रांति को देवशिल्पी भगवान विश्वकर्मा का भव्य पूजन एवं उद्योग-शिल्प वंदना।';
        descEn = 'Grand Eastern India observance honoring Divine Architect Lord Vishwakarma on Kanya Sankranti.';
      }
    } else if (solarRashiIdx === 6) {
      if (stateEn === 'Assam') {
        festId = 'kati_bihu';
        sOr = 'କାତି / କୋଙ୍ଗାଲି ବିହୁ (ତୁଳା ସଂକ୍ରାନ୍ତି)';
        sHi = 'काती / कोंगाली बिहू (तुला संक्रांति)';
        sEn = 'Kati / Kongali Bihu';
        descOr = 'ଆସାମର ଧାନ କ୍ଷେତରେ ଆକାଶବନ୍ତି ଓ ତୁଳସୀ ଚଉଁରା ନିକଟରେ ଦୀପ ପ୍ରଜ୍ୱଳନ ପର୍ବ।';
        descHi = 'असम में धान के खेतों और तुलसी चौरा के पास आकासबोन्ती दीप प्रज्वलन का कृषि पर्व।';
        descEn = 'Assamese autumn agrarian observance lighting earthen lamps beside Tulsi & paddy fields.';
        govt = true;
      } else if (stateEn === 'Karnataka') {
        festId = 'kaveri_sankramana';
        sOr = 'କାବେରୀ ସଂକ୍ରମଣ (ତୁଳା ସଂକ୍ରାନ୍ତି)';
        sHi = 'कावेरी संक्रमण (तुला संक्रांति)';
        sEn = 'Kaveri Sankramana (Tula Sankranti)';
        descOr = 'କର୍ଣ୍ଣାଟକର ତଲାକାବେରୀରେ ପବିତ୍ର ତୀର୍ଥୋଦ୍ଭବ ଓ ତୁଳା ସଂକ୍ରାନ୍ତି ସ୍ନାନ।';
        descHi = 'कर्नाटक के तलकावेरी में पवित्र तीर्थोद्भव एवं तुला संक्रांति महापर्व।';
        descEn = 'Sacred Tula Sankranti Teerthodbhava festival at Talakaveri in Karnataka.';
      }
    } else if (solarRashiIdx === 7) {
      if (stateEn === 'Kerala') {
        festId = 'mandala_kala_begins';
        sOr = 'ମଣ୍ଡଳ କାଳ ଆରମ୍ଭ — ବୃଶ୍ଚିକମ୍ ୧ (ଶବରୀମାଳା ତୀର୍ଥଯାତ୍ରା)';
        sHi = 'मंडल काल प्रारंभ — वृश्चिकम १ (सबरीमाला तीर्थयात्रा)';
        sEn = 'Mandala Kala Begins (Vrishchikam 1)';
        descOr = 'ବୃଶ୍ଚିକମ୍ ୧ ତାରିଖରୁ ୪୧-ଦିନିଆ ପବିତ୍ର ଶବରୀମାଳା ଶ୍ରୀ ଅୟପ୍ପା ମଣ୍ଡଳ ଦୀକ୍ଷା ଓ ତୀର୍ଥଯାତ୍ରା ଆରମ୍ଭ।';
        descHi = 'मलयालम वृश्चिकम प्रथम दिवस से ४१ दिवसीय पावन सबरीमाला भगवान अयप्पा मंडल दीक्षा प्रारंभ।';
        descEn = 'Auspicious Vrishchikam 1 inaugurating the 41-day Sabarimala Lord Ayyappa Mandala pilgrimage season.';
      }
    } else if (solarRashiIdx === 9) {
      // Makara Sankranti (Mid-January)
      if (inStates(stateEn, ['Tamil Nadu', 'Puducherry'])) {
        festId = 'thai_pongal';
        sOr = 'ଥାଇ ପୋଙ୍ଗଲ (ମକର ସଂକ୍ରାନ୍ତି)';
        sHi = 'थाई पोंगल (मकर संक्रांति)';
        sEn = 'Thai Pongal (Makara Sankranti)';
        descOr = 'ତାମିଲନାଡ଼ୁର ସୂର୍ଯ୍ୟ-କୃଷି କୃତଜ୍ଞତା ମହୋତ୍ସବ — ସକାରାଇ ପୋଙ୍ଗଲ ଓ କୋଲମ ଅଙ୍କନ।';
        descHi = 'तमिलनाडु का महापर्व थाई पोंगल — सूर्य देव व नव अन्न को समर्पित धन्यवाद उत्सव।';
        descEn = 'Premier Tamil harvest festival welcoming Thai month with sweet Sakkarai Pongal & Surya worship.';
        govt = true;
      } else if (inStates(stateEn, ['Gujarat', 'Dadra and Nagar Haveli and Daman and Diu'])) {
        festId = 'uttarayan';
        sOr = 'ଉତ୍ତରାୟଣ (ଗୁଜରାଟ ଗୁଡ଼ି ଓ ମକର ସଂକ୍ରାନ୍ତି ପର୍ବ)';
        sHi = 'उत्तरायण / पतंग महोत्सव (मकर संक्रांति)';
        sEn = 'Uttarayan (Makara Sankranti Kite Festival)';
        descOr = 'ଗୁଜରାଟ ଓ ଦମନ-ଦିଉର ପ୍ରସିଦ୍ଧ ଉତ୍ତରାୟଣ ପତଙ୍ଗ ଉତ୍ସବ, ଉନ୍ଧିୟୁ ଓ ତିଳ-ଗୁଡ଼ ଦାନ।';
        descHi = 'गुजरात व दमण-दीव का विश्वप्रसिद्ध उत्तरायण पतंग महोत्सव, तिल-गुड़ दान व उंधियू।';
        descEn = 'Gujarat official Uttarayan kite festival & auspicious Sun northward transit.';
        govt = true;
      } else if (stateEn === 'Kerala') {
        festId = 'makaravilakku';
        sOr = 'ମକରବିଳକ୍କୁ (ମକରମ୍ ୧ — ଶବରୀମାଳା ଜ୍ୟୋତି)';
        sHi = 'मकरविलक्कु (मकरम १ — सबरीमाला मकर ज्योति)';
        sEn = 'Makaravilakku (Makara Sankranti)';
        descOr = 'ମକର ସଂକ୍ରାନ୍ତି (ମକରମ୍ ୧)ରେ ଶବରୀମାଳା ଶ୍ରୀ ଅୟପ୍ପା ସନ୍ନିଧାନମରେ ପବିତ୍ର ମକରଜ୍ୟୋତି ଦର୍ଶନ ଓ ମକରବିଳକ୍କୁ ଉତ୍ସବ।';
        descHi = 'मकर संक्रांति (मकरम १) को सबरीमाला भगवान अयप्पा मंदिर में पावन मकरविलक्कु एवं मकर ज्योति दर्शन।';
        descEn = 'Sacred Makaram 1 Sabarimala pilgrimage culmination honoring Makara Jyothi in Kerala.';
        govt = false;
      } else if (stateEn === 'Assam') {
        festId = 'magh_bihu';
        sOr = 'ମାଘ / ଭୋଗାଲି ବିହୁ (ମକର ସଂକ୍ରାନ୍ତି)';
        sHi = 'माघ / भोगाली बिहू (मकर संक्रांति)';
        sEn = 'Magh / Bhogali Bihu';
        descOr = 'ଆସାମର ଶସ୍ୟ-ଆନନ୍ଦ ମହୋତ୍ସବ, ଉରୁକା ଭୋଜି ଓ ମେଜି ଅଗ୍ନି ପୂଜା।';
        descHi = 'असम का भोगाली (माघ) बिहू — उरुका भोज एवं पारंपरिक मेजी अग्नि पूजन।';
        descEn = 'Assamese harvest feast festival celebrating abundance with Uruka and Meji bonfires.';
        govt = true;
      } else if (inStates(stateEn, ['Punjab', 'Haryana', 'Chandigarh', 'Himachal Pradesh'])) {
        festId = 'maghi';
        sOr = 'ମାଘୀ (ମକର ସଂକ୍ରାନ୍ତି ସ୍ନାନ ପର୍ବ)';
        sHi = 'माघी (मकर संक्रांति पुण्य स्नान)';
        sEn = 'Maghi (Makara Sankranti)';
        descOr = 'ଲୋହରୀ ପରଦିନ ପବିତ୍ର ମାଘୀ ସ୍ନାନ, ଗୁରୁଦ୍ୱାରା ଦର୍ଶନ ଓ ଖିଚିଡ଼ି ଭୋଗ।';
        descHi = 'लोहड़ी के अगले दिन पावन माघी स्नान, गुरुद्वारा दर्शन व खिचड़ी-तिलगुड़ दान।';
        descEn = 'Pious Maghi holy dip following Lohri, observed across Punjab, Haryana & Himachal.';
        govt = stateEn === 'Himachal Pradesh';
      } else if (inStates(stateEn, ['Andhra Pradesh', 'Telangana', 'Karnataka'])) {
        festId = 'makara_sankranti';
        sOr = 'ମକର ସଂକ୍ରାନ୍ତି (ପେଦ୍ଦା ପାଣ୍ଡୁଗା / ଉତ୍ତରାୟଣ)';
        sHi = 'मकर संक्रांति (पेद्दा पांडुगा / उत्तरायण)';
        sEn = 'Makara Sankranti (Pedda Panduga)';
        descOr = 'ସୂର୍ଯ୍ୟଙ୍କ ଉତ୍ତରାୟଣ ଗମନ, ରଙ୍ଗୋଲି ମୁଗ୍ଗୁଲୁ, ତିଳ-ଗୁଡ଼ ଓ ଶସ୍ୟ ଉତ୍ସବ।';
        descHi = 'सूर्य का उत्तरायण प्रवेश, रंगोली मुग्गुलु एवं तिल-गुड़ दान का महापर्व।';
        descEn = 'Major South Indian Sankranti harvest celebration marking Uttarayana.';
        govt = true;
      } else if (stateEn === 'West Bengal') {
        festId = 'poush_sankranti';
        sOr = 'ପୌଷ ସଂକ୍ରାନ୍ତି (ଗଙ୍ଗାସାଗର ଓ ପିଠା-ପୁଲି ଉତ୍ସବ)';
        sHi = 'पौष संक्रांति (गंगासागर मेला व पिठा-पुली)';
        sEn = 'Poush Sankranti (Ganga Sagar)';
        descOr = 'ଗଙ୍ଗାସାଗର ମହାସ୍ନାନ ଓ ପାରମ୍ପରିକ ପିଠା-ପୁଲି ପର୍ବ।';
        descHi = 'गंगासागर महास्नान एवं बंगाल का पारंपरिक पिठा-पुली पर्व।';
        descEn = 'Poush Sankranti observed in Bengal with Ganga Sagar pilgrimage and Poush Parbon.';
        govt = false;
      } else if (stateEn === 'Uttarakhand') {
        festId = 'uttarayani_ghughutiya';
        sOr = 'ଉତ୍ତରାୟଣୀ / ଘୁଘୁତିଆ (ମକର ସଂକ୍ରାନ୍ତି)';
        sHi = 'उत्तरायणी मेला / घुघुतिया (मकर संक्रांति)';
        sEn = 'Uttarayani / Ghughutiya (Makara Sankranti)';
        descOr = 'ବାଗେଶ୍ୱର ଉତ୍ତରାୟଣୀ ମେଳା, କୁମାଉଁ-ଗଡ଼ୱାଲ ଘୁଘୁତିଆ ପର୍ବ ଓ ପବିତ୍ର ମକର ସ୍ନାନ।';
        descHi = 'बागेश्वर उत्तरायणी मेला, कुमाऊँ-गढ़वाल घुघुतिया पर्व एवं पावन मकर संक्रांति स्नान।';
        descEn = 'Uttarakhand Uttarayani Mela & Ghughutiya winter harvest celebration on Makara Sankranti.';
        govt = true;
      } else if (stateEn === 'Jharkhand') {
        festId = 'tusu_parab';
        sOr = 'ତୁସୁ ପରବ ଓ ମକର ସଂକ୍ରାନ୍ତି';
        sHi = 'टुसू परब एवं मकर संक्रांति';
        sEn = 'Tusu Parab & Makara Sankranti';
        descOr = 'ଝାଡ଼ଖଣ୍ଡର ପାରମ୍ପରିକ କୃଷି ଓ ଲୋକଗୀତ ମହୋତ୍ସବ ତୁସୁ ପରବ ଏବଂ ମକର ସଂକ୍ରାନ୍ତି (ସରକାରୀ ଛୁଟି)।';
        descHi = 'झारखंड का पारंपरिक फसल एवं लोक उत्सव टुसू परब व मकर संक्रांति (राजकीय अवकाश)।';
        descEn = 'Traditional Jharkhand harvest folk festival Tusu Parab celebrated on Makara Sankranti.';
        govt = true;
      } else {
        festId = 'makara_sankranti';
        sOr = 'ମକର ସଂକ୍ରାନ୍ତି (ଉତ୍ତରାୟଣ ପୁଣ୍ୟକାଳ)';
        sHi = 'मकर संक्रांति (उत्तरायण / खिचड़ी पर्व)';
        sEn = 'Makara Sankranti (Uttarayana)';
        descOr = 'ସୂର୍ଯ୍ୟଙ୍କ ମକର ରାଶି ପ୍ରବେଶ, ପବିତ୍ର ତୀର୍ଥ ସ୍ନାନ ଓ ତିଳ-ଗୁଡ଼ ଦାନ।';
        descHi = 'सूर्य का मकर राशि में प्रवेश, पावन नदी स्नान व तिल-गुड़-खिचड़ी दान।';
        descEn = 'Auspicious Sun ingress into Capricorn marking Uttarayana, holy dips, and Til-Gud.';
        govt = true;
      }
    } else if (solarRashiIdx === 11) {
      if (stateEn === 'Uttarakhand') {
        festId = 'phool_dei';
        sOr = 'ଫୁଲ ଦେଈ (ମୀନ ସଂକ୍ରାନ୍ତି ବସନ୍ତ ଉତ୍ସବ)';
        sHi = 'फूल देई (मीन संक्रांति वसंत पर्व)';
        sEn = 'Phool Dei (Meena Sankranti)';
        descOr = 'ଚୈତ୍ର ସୌର ପ୍ରଥମ ଦିନ (ମୀନ ସଂକ୍ରାନ୍ତି)ରେ ଉତ୍ତରାଖଣ୍ଡର ପାରମ୍ପରିକ ପୁଷ୍ପ-ଶୁଭକାମନା ଓ ବସନ୍ତ ପର୍ବ ଫୁଲ ଦେଈ।';
        descHi = 'चैत्र संक्रांति (मीन संक्रांति) पर उत्तराखंड के कुमाऊँ-गढ़वाल में बच्चों द्वारा द्वार पूजन का पावन फूल देई पर्व।';
        descEn = 'Beloved Uttarakhand spring blossom festival celebrated on Chaitra / Meena Sankranti.';
      }
    }

    sankrantiName = { or: sOr, hi: sHi, en: sEn };
    festivals.push({
      id: festId,
      nameOr: sOr,
      nameHi: sHi,
      nameEn: sEn,
      type: 'sankranti',
      descriptionOr: descOr,
      descriptionHi: descHi,
      descriptionEn: descEn,
      isGovernmentHoliday: govt,
    });
  }

  // 2. Adjacent Astronomical Solar Observances (Pongal / Bhogi / Kanuma / Rabindra Jayanti / Thiruvonam)
  if (inStates(stateEn, ['Tamil Nadu', 'Puducherry'])) {
    // Mattu Pongal and Kaanum Pongal are the 2nd and 3rd days after Thai Pongal.
    if (ctx.sankrantiYesterdayRashiIdx === 9) {
      festivals.push({
        id: 'mattu_pongal',
        nameOr: 'ମାଟ୍ଟୁ ପୋଙ୍ଗଲ ଓ ତିରୁବଲ୍ଲୁଭର ଦିବସ',
        nameHi: 'मट्टू पोंगल एवं तिरुवल्लुवर दिवस',
        nameEn: 'Mattu Pongal & Thiruvalluvar Day',
        type: 'major',
        descriptionOr: 'ତାମିଲନାଡ଼ୁରେ ଗୋ-ମହିମା ପୂଜନ ଓ ସନ୍ଥ କବି ତିରୁବଲ୍ଲୁଭର ଦିବସ।',
        descriptionHi: 'तमिलनाडु में कृषक पशुधन वंदना एवं संत कवि तिरुवल्लुवर दिवस।',
        descriptionEn: 'Tamil festival honoring cattle and celebrating saint-poet Thiruvalluvar.',
        isGovernmentHoliday: true,
      });
    } else if (ctx.sankrantiTwoDaysAgoRashiIdx === 9) {
      festivals.push({
        id: 'kaanum_pongal',
        nameOr: 'କାନୁମ୍ ପୋଙ୍ଗଲ (ଉଝାଭର ତିରୁନାଳ)',
        nameHi: 'कानुम पोंगल / उझावर तिरुनाल',
        nameEn: 'Kaanum Pongal / Uzhavar Thirunal',
        type: 'major',
        descriptionOr: 'କୃଷକ ଦିବସ (ଉଝାଭର ତିରୁନାଳ) ଓ ପରିବାର-ବନ୍ଧୁ ମିଳନ ଉତ୍ସବ।',
        descriptionHi: 'किसान दिवस (उझावर तिरुनाल) एवं पारिवारिक मिलन उत्सव।',
        descriptionEn: 'Farmers Day (Uzhavar Thirunal) concluding Tamil Pongal celebrations.',
        isGovernmentHoliday: true,
      });
    }
  }

  if (inStates(stateEn, ['Andhra Pradesh', 'Telangana'])) {
    if (isTomorrowMakaraSankranti) {
      festivals.push({
        id: 'bhogi',
        nameOr: 'ଭୋଗୀ ପାଣ୍ଡୁଗା',
        nameHi: 'भोगी पांडुगा',
        nameEn: 'Bhogi Panduga',
        type: 'major',
        descriptionOr: 'ମକର ସଂକ୍ରାନ୍ତି ପୂର୍ବ ଦିନ ତେଲୁଗୁ ଭୋଗୀ ଅଗ୍ନି ଓ ଗୋବରୀ ପୂଜା।',
        descriptionHi: 'संक्रांति से पूर्व दिवस पर तेलुगु भोगी अग्नि एवं मंगल पूजन।',
        descriptionEn: 'First day of Telugu Sankranti festivities marked by dawn Bhogi bonfires.',
        isGovernmentHoliday: false,
      });
    }
    if (ctx.sankrantiYesterdayRashiIdx === 9) {
      festivals.push({
        id: 'kanuma',
        nameOr: 'କନୁମା ପାଣ୍ଡୁଗା (ଗୋ-ପୂଜା)',
        nameHi: 'कनुमा पांडुगा (पशु धन पूजा)',
        nameEn: 'Kanuma Panduga',
        type: 'puja',
        descriptionOr: 'କୃଷି ସହାୟକ ଗୋ-ମହିଷାଦି ସମ୍ମାନ ଓ ପରିବାର ଭୋଜ ଉତ୍ସବ।',
        descriptionHi: 'आंध्र व तेलंगाना में कृषक पशुधन सम्मान का पारंपरिक पर्व।',
        descriptionEn: 'Telugu harvest festival honoring cattle on the day after Makara Sankranti.',
        isGovernmentHoliday: stateEn === 'Andhra Pradesh',
      });
    }
  }

  if (inStates(stateEn, ['West Bengal', 'Tripura']) && solarRashiIdx === 0 && odiaSolarDay === 25) {
    festivals.push({
      id: 'rabindra_jayanti',
      nameOr: 'ରବୀନ୍ଦ୍ର ଜୟନ୍ତୀ (୨୫ ବୈଶାଖ)',
      nameHi: 'रवींद्र जयंती (25 बैसाख)',
      nameEn: 'Rabindra Jayanti (25 Boishakh)',
      type: 'major',
      descriptionOr: 'ବିଶ୍ୱକବି ରବୀନ୍ଦ୍ରନାଥ ଠାକୁରଙ୍କ ଜନ୍ମ ଜୟନ୍ତୀ (୨୫ ବୈଶାଖ)।',
      descriptionHi: 'गुरुदेव रवींद्रनाथ टैगोर की जन्म जयंती (25 बैसाख बंगाल पंचांग)।',
      descriptionEn: 'Birth anniversary of Gurudev Rabindranath Tagore observed on 25 Boishakh.',
      isGovernmentHoliday: stateEn === 'West Bengal',
    });
  }

  // Krittika star of the Tamil month Karthigai, at dusk (2023-11-26, 2024-12-13, 2025-12-03, 2026-11-24)
  // Pushya star of the Tamil month Thai; not Magha Purnima (22 January 2027, not 20 February)
  if (inStates(stateEn, ['Tamil Nadu', 'Puducherry', 'Kerala']) && ctx.isStarDayToday?.('thai_poosam')) {
    festivals.push({
      id: 'thai_poosam',
      nameOr: 'ଥାଇ ପୂଷମ୍ (ଭଗବାନ ମୁରୁଗନ୍ ଉତ୍ସବ)',
      nameHi: 'थाई पूसम (भगवान मुरुगन महापर्व)',
      nameEn: 'Thai Poosam',
      type: 'major',
      descriptionOr: 'ତାମିଲ ଥାଇ ମାସର ପୁଷ୍ୟା ନକ୍ଷତ୍ରରେ ଭଗବାନ ମୁରୁଗନ୍ଙ୍କ କାବଡ଼ି ଉତ୍ସବ।',
      descriptionHi: 'तमिल थाई मास के पुष्य नक्षत्र में भगवान मुरुगन का थाई पूसम व कावड़ी पर्व।',
      descriptionEn: 'Festival of Lord Murugan on the Pushya star of the Tamil month Thai.',
      isGovernmentHoliday: stateEn === 'Tamil Nadu',
    });
  }
  if (inStates(stateEn, ['Tamil Nadu', 'Puducherry', 'Kerala']) && ctx.isStarDayToday?.('karthigai_deepam')) {
    festivals.push({
      id: 'karthigai_deepam',
      nameOr: 'କାର୍ତ୍ତିଗାଇ ଦୀପମ୍ (ତିରୁଭନ୍ନାମଲାଇ ଦୀପ ଉତ୍ସବ)',
      nameHi: 'कार्तिगई दीपम (दक्षिण भारत दीप पर्व)',
      nameEn: 'Karthigai Deepam',
      type: 'major',
      descriptionOr: 'ତାମିଲନାଡ଼ୁ ଓ କେରଳର ପ୍ରାଚୀନ ଦୀପ ପର୍ବ; କାର୍ତ୍ତିଗାଇ ମାସର କୃତ୍ତିକା ନକ୍ଷତ୍ର ସନ୍ଧ୍ୟାରେ ଦୀପ ଜଳାଯାଏ।',
      descriptionHi: 'तमिलनाडु व केरल का प्राचीन दीप पर्व; कार्तिगई मास के कृत्तिका नक्षत्र की संध्या को दीप जलाए जाते हैं।',
      descriptionEn: 'Ancient Tamil & Kerala festival of lamps, lit in the evening of the Krittika star of the month Karthigai.',
      isGovernmentHoliday: false,
    });
  }

  if (inStates(stateEn, ['Kerala', 'Lakshadweep'])) {
    if (ctx.isStarDayToday?.('thiruvonam')) {
      festivals.push({
        id: 'thiruvonam',
        nameOr: 'ଥିରୁଭୋଣମ୍ (ଓଣମ୍ ମହୋତ୍ସବ)',
        nameHi: 'तिरुवोणम (ओणम महापर्व)',
        nameEn: 'Thiruvonam (Onam)',
        type: 'major',
        descriptionOr: 'ଚିଙ୍ଗମ ମାସ ଶ୍ରବଣା ନକ୍ଷତ୍ରରେ କେରଳର ଜାତୀୟ ପର୍ବ ଓଣମ୍ (ଅଥାପୁକ୍କଳମ ଓ ଓଣସଦ୍ୟା)।',
        descriptionHi: 'केरल का राजकीय महापर्व ओणम (चिंगम मास श्रवण नक्षत्र), पुक्कलम व ओणम सद्या।',
        descriptionEn: 'State harvest festival of Kerala observed on Shravana Nakshatra in Chingam (Simha) solar month.',
        isGovernmentHoliday: stateEn === 'Kerala',
      });
    }
    if (solarRashiIdx === 3 && isAmavasyaToday() && !ctx.isAnotherAmavasyaInSolarMonth?.(-1)) {
      festivals.push({
        id: 'karkidaka_vavu',
        nameOr: 'କର୍କିଡକ ଭାଭୁ ବଳି (ପିତୃ ତର୍ପଣ)',
        nameHi: 'कर्किडक वावु बलि (पितृ तर्पण)',
        nameEn: 'Karkidaka Vavu Bali',
        type: 'puja',
        descriptionOr: 'କର୍କଟ ମାସ ଅମାବାସ୍ୟାରେ କେରଳର ପବିତ୍ର ପିତୃ ତର୍ପଣ ଦିବସ।',
        descriptionHi: 'केरल में कर्क मास अमावस्या पर पवित्र पितृ बलि तर्पण दिवस।',
        descriptionEn: 'Karkidaka Amavasya ancestral Bali Tarpanam observance in Kerala.',
      });
    }
  }

  // 3. Lunar Month Festivals (Tailored strictly to Selected State — zero Odisha exclusives!)
  // Adhika (Purushottama) Masa suppresses Nija-masa festivals and observes Purushottama Tithis only.
  if (isAdhikaMasa) {
    if (isPurnimaToday()) {
      festivals.push({
        id: 'adhika_purnima',
        nameOr: 'ଅଧିକ ମାସ ପୂର୍ଣ୍ଣିମା (ପୁରୁଷୋତ୍ତମ ପୂର୍ଣ୍ଣିମା)',
        nameHi: 'अधिक मास पूर्णिमा (पुरुषोत्तम पूर्णिमा)',
        nameEn: 'Adhika Masa Purnima (Purushottama Purnima)',
        type: 'puja',
        descriptionOr: 'ପବିତ୍ର ପୁରୁଷୋତ୍ତମ (ମଳ) ମାସ ପୂର୍ଣ୍ଣିମା — ଦାନ, ଜପ ଓ ଶ୍ରୀବିଷ୍ଣୁ ଉପାସନା।',
        descriptionHi: 'पवित्र अधिक (पुरुषोत्तम) मास पूर्णिमा — दीपदान, सत्यनारायण कथा एवं विष्णु आराधना।',
        descriptionEn: 'Sacred Purushottama (Adhika) Masa full moon dedicated to Lord Vishnu, charity, and devotion.',
      });
    } else if (isAmavasyaToday()) {
      festivals.push({
        id: 'adhika_amavasya',
        nameOr: 'ଅଧିକ ମାସ ଅମାବାସ୍ୟା (ପୁରୁଷୋତ୍ତମ ଅମାବାସ୍ୟା)',
        nameHi: 'अधिक मास अमावस्या (पुरुषोत्तम अमावस्या)',
        nameEn: 'Adhika Masa Amavasya (Purushottama Amavasya)',
        type: 'puja',
        descriptionOr: 'ଅଧିକ ମାସ ଅମାବାସ୍ୟା — ପବିତ୍ର ନଦୀ ସ୍ନାନ, ପିତୃ ତର୍ପଣ ଓ ଦାନ-ପୁଣ୍ୟ।',
        descriptionHi: 'अधिक (पुरुषोत्तम) मास अमावस्या — पवित्र स्नान, पितृ तर्पण एवं दान पुण्य।',
        descriptionEn: 'Final new moon day of the intercalary Purushottama (Adhika) Masa.',
      });
    }
  } else {
  if (lunarMonthId === 'baisakha') {
    if (
      inStates(stateEn, SUNRISE_TRITIYA_STATES) || ctx.isAkshayaTritiyaMiddayToday === undefined
        ? isShukla && isTithiToday(3)
        : ctx.isAkshayaTritiyaMiddayToday
    ) {
      const isKarnatakaBasava = stateEn === 'Karnataka';
      festivals.push({
        id: 'akshaya_tritiya',
        nameOr: isKarnatakaBasava
          ? 'ବସବ ଜୟନ୍ତୀ ଓ ଅକ୍ଷୟ ତୃତୀୟା'
          : 'ଅକ୍ଷୟ ତୃତୀୟା (ପରଶୁରାମ ଜୟନ୍ତୀ ଓ ଶୁଭାରମ୍ଭ)',
        nameHi: isKarnatakaBasava
          ? 'बसव जयंती एवं अक्षय तृतीया'
          : 'अक्षय तृतीया (परशुराम जयंती एवं स्वयंसिद्ध मुहूर्त)',
        nameEn: isKarnatakaBasava
          ? 'Basava Jayanti & Akshaya Tritiya'
          : 'Akshaya Tritiya & Parashurama Jayanti',
        type: 'major',
        descriptionOr: isKarnatakaBasava
          ? 'କର୍ଣ୍ଣାଟକରେ ଜଗଜ୍ଜ୍ୟୋତି ବସବେଶ୍ୱର ଜୟନ୍ତୀ (ସରକାରୀ ଛୁଟି) ଓ ପବିତ୍ର ଅକ୍ଷୟ ତୃତୀୟା।'
          : 'ଅକ୍ଷୟ ପୁଣ୍ୟଦାୟୀ ସ୍ୱୟଂସିଦ୍ଧ ମୁହୂର୍ତ୍ତ, ଭଗବାନ ପରଶୁରାମ ଜୟନ୍ତୀ ଓ ଦାନ-ଧର୍ମ।',
        descriptionHi: isKarnatakaBasava
          ? 'कर्नाटक में जगद्गुरु बसवेश्वर जयंती (राजकीय अवकाश) एवं पावन अक्षय तृतीया पर्व।'
          : 'स्वयंसिद्ध अबूझ मुहूर्त, भगवान परशुराम जयंती व स्वर्ण-दान पुण्य पर्व।',
        descriptionEn: isKarnatakaBasava
          ? 'Official Karnataka State Holiday honoring philosopher-saint Basavanna & auspicious Akshaya Tritiya.'
          : 'Swayam-siddha auspicious day for new beginnings, charity, and Lord Parashurama Jayanti.',
        isGovernmentHoliday: inStates(stateEn, ['Madhya Pradesh', 'Rajasthan', 'Himachal Pradesh', 'Haryana', 'Karnataka']),
      });
    }
    if (ctx.windowFestivals.narasimha) {
      festivals.push({
        id: 'nrusimha_chaturdashi',
        nameOr: 'ନୃସିଂହ ଚତୁର୍ଦ୍ଦଶୀ (ନୃସିଂହ ଜୟନ୍ତୀ)',
        nameHi: 'नृसिंह चतुर्दशी (नृसिंह जयंती)',
        nameEn: 'Narasimha Jayanti',
        type: 'puja',
        descriptionOr: 'ଭଗବାନ ଶ୍ରୀ ନୃସିଂହଙ୍କ ଆବିର୍ଭାବ ତିଥି।',
        descriptionHi: 'भगवान श्री नृसिंह का पावन प्राकट्य दिवस।',
        descriptionEn: 'Sacred appearance day of Lord Narasimha.',
      });
    }
    if (isPurnimaToday()) {
      festivals.push({
        id: 'baisakha_purnima',
        nameOr: 'ବୁଦ୍ଧ ପୂର୍ଣ୍ଣିମା / ବୈଶାଖ ପୂର୍ଣ୍ଣିମା',
        nameHi: 'बुद्ध पूर्णिमा / वैशाख पूर्णिमा',
        nameEn: 'Buddha Purnima (Vesak)',
        type: 'major',
        descriptionOr: 'ଭଗବାନ ଗୌତମ ବୁଦ୍ଧଙ୍କ ଜନ୍ମ, ଜ୍ଞାନଲାଭ ଓ ମହାପରିନିର୍ବାଣ ପବିତ୍ର ତ୍ରିସଂଯୋଗ ଦିବସ।',
        descriptionHi: 'भगवान गौतम बुद्ध का जन्म, संबोधि व महापरिनिर्वाण का पावन दिवस।',
        descriptionEn: 'Thrice-sacred Vesak day celebrating Lord Gautama Buddha birth, enlightenment & Parinirvana.',
        isGovernmentHoliday: true,
      });
    }
  }

  if (lunarMonthId === 'jyestha') {
    if (inStates(stateEn, ['West Bengal', 'Tripura']) && isShukla && isTithiToday(6)) {
      festivals.push({
        id: 'jamai_sasthi',
        nameOr: 'ଜାମାଇ ଷଷ୍ଠୀ (ବଙ୍ଗଳା ପାରିବାରିକ ପର୍ବ)',
        nameHi: 'जमाई षष्ठी (बंगाल पारिवारिक पर्व)',
        nameEn: 'Jamai Sasthi',
        type: 'puja',
        descriptionOr: 'ଜ୍ୟେଷ୍ଠ ଶୁକ୍ଳ ଷଷ୍ଠୀରେ ଜାମାତା ସମ୍ମାନ ଓ ମଙ୍ଗଳ କାମନାର ପାରମ୍ପରିକ ପର୍ବ।',
        descriptionHi: 'ज्येष्ठ शुक्ल षष्ठी पर दामाद सम्मान व पारिवारिक सद्भाव का बंगाली पर्व।',
        descriptionEn: 'Traditional Bengali family festival honoring sons-in-law on Jyestha Shukla Sasthi.',
      });
    }
    if (inStates(stateEn, ['Maharashtra', 'Gujarat', 'Goa', 'Karnataka', 'Dadra and Nagar Haveli and Daman and Diu']) && ctx.windowFestivals.vatPurnima) {
      festivals.push({
        id: 'vat_purnima',
        nameOr: 'ବଟ ପୂର୍ଣ୍ଣିମା (ବଟ ସାବିତ୍ରୀ ବ୍ରତ)',
        nameHi: 'वट पूर्णिमा (वट सावित्री व्रत)',
        nameEn: 'Vat Purnima',
        type: 'vrata',
        descriptionOr: 'ଜ୍ୟେଷ୍ଠ ପୂର୍ଣ୍ଣିମାରେ ବଟ ବୃକ୍ଷ ପୂଜା ଓ ସଧବା ସ୍ତ୍ରୀଙ୍କ ଅଖଣ୍ଡ ସୌଭାଗ୍ୟ ବ୍ରତ।',
        descriptionHi: 'ज्येष्ठ पूर्णिमा को वट वृक्ष पूजन व सौभाग्यवती स्त्रियों का पावन वट पूर्णिमा व्रत।',
        descriptionEn: 'Sacred banyan tree puja and fast observed on Jyestha Purnima across Maharashtra, Gujarat & Goa.',
      });
    }
    if (inStates(stateEn, ['Uttar Pradesh', 'Bihar', 'Jharkhand', 'Delhi', 'Haryana', 'Rajasthan', 'Madhya Pradesh', 'Uttarakhand', 'Chhattisgarh', 'Himachal Pradesh']) && ctx.windowFestivals.vatSavitri) {
      festivals.push({
        id: 'vat_savitri_amavasya',
        nameOr: 'ବଟ ସାବିତ୍ରୀ ଅମାବାସ୍ୟା',
        nameHi: 'वट सावित्री अमावस्या (शनि जयंती)',
        nameEn: 'Vat Savitri Amavasya & Shani Jayanti',
        type: 'vrata',
        descriptionOr: 'ଉତ୍ତର ଓ ମଧ୍ୟ ଭାରତରେ ଜ୍ୟେଷ୍ଠ ଅମାବାସ୍ୟା ବଟ ସାବିତ୍ରୀ ବ୍ରତ ଓ ଶନି ଜୟନ୍ତୀ।',
        descriptionHi: 'उत्तर व मध्य भारत में ज्येष्ठ अमावस्या पर वट सावित्री व्रत एवं शनि जयंती।',
        descriptionEn: 'Vat Savitri Amavasya and Shani Jayanti observed across North and Central India.',
      });
    }
  }

  if (lunarMonthId === 'asadha') {
    if (inStates(stateEn, ['Gujarat', 'West Bengal', 'Jharkhand', 'Manipur']) && isShukla && isTithiToday(2)) {
      const isGuj = stateEn === 'Gujarat';
      const isManipurKang = stateEn === 'Manipur';
      festivals.push({
        id: 'ratha_yatra',
        nameOr: isGuj
          ? 'ରଥଯାତ୍ରା (ଅହମଦାବାଦ) ଓ ଆଷାଢ଼ୀ ବୀଜ (କଚ୍ଛୀ ନବବର୍ଷ)'
          : isManipurKang
          ? 'କାଙ୍ଗ (ରଥଯାତ୍ରା — ମଣିପୁର)'
          : 'ରଥଯାତ୍ରା (ଆଷାଢ଼ ଶୁକ୍ଳ ଦ୍ୱିତୀୟା)',
        nameHi: isGuj
          ? 'रथ यात्रा (अहमदाबाद) एवं आषाढ़ी बीज (कच्छी नववर्ष)'
          : isManipurKang
          ? 'कांग (रथ यात्रा — मणिपुर)'
          : 'रथ यात्रा (आषाढ़ शुक्ल द्वितीया)',
        nameEn: isGuj
          ? 'Rath Yatra (Ahmedabad) & Ashadhi Bij (Kutchi New Year)'
          : isManipurKang
          ? 'Kang (Ratha Yatra)'
          : 'Ratha Yatra',
        type: 'major',
        descriptionOr: isGuj
          ? 'ଅହମଦାବାଦ ଜଗନ୍ନାଥ ରଥଯାତ୍ରା ଓ କଚ୍ଛୀ ନବବର୍ଷ ଆଷାଢ଼ୀ ବୀଜ ଉତ୍ସବ।'
          : isManipurKang
          ? 'ମଣିପୁରର ପବିତ୍ର କାଙ୍ଗ ରଥଯାତ୍ରା, ଶ୍ରୀଗୋବିନ୍ଦଜୀ ରଥଟଣା ଓ ଖୁବାକ୍ ଇସେଇ କୀର୍ତ୍ତନ (ସରକାରୀ ଛୁଟି)।'
          : 'ଆଷାଢ଼ ଶୁକ୍ଳ ଦ୍ୱିତୀୟାରେ ଭଗବାନ ଜଗନ୍ନାଥଙ୍କ ଭବ୍ୟ ରଥଯାତ୍ରା।',
        descriptionHi: isGuj
          ? 'अहमदाबाद भगवान जगन्नाथ रथ यात्रा एवं कच्छी नववर्ष आषाढ़ी बीज महोत्सव।'
          : isManipurKang
          ? 'मणिपुर की पावन कांग रथ यात्रा, श्रीगोविंदजी रथयात्रा एवं खुबाक इसेई संकीर्तन (राजकीय अवकाश)।'
          : 'आषाढ़ शुक्ल द्वितीया पर भगवान जगन्नाथ जी की भव्य रथ यात्रा।',
        descriptionEn: isGuj
          ? 'Ahmedabad Jagannath Rath Yatra & traditional Kutchi New Year Ashadhi Bij.'
          : isManipurKang
          ? 'Official Manipur State Holiday celebrating Kang (Lord Jagannath Ratha Yatra) with Khubak Eshei.'
          : 'Auspicious Asadha Shukla Dwitiya Rath Yatra procession.',
        isGovernmentHoliday: isManipurKang,
      });
    }
    if (inStates(stateEn, ['Maharashtra', 'Karnataka', 'Goa', 'Andhra Pradesh', 'Telangana']) && isShukla && isTithiToday(11)) {
      festivals.push({
        id: 'ashadhi_ekadashi',
        nameOr: 'ଆଷାଢ଼ୀ ଏକାଦଶୀ (ପଣ୍ଢରପୁର ୱାରୀ / ତୋଳି ଏକାଦଶୀ)',
        nameHi: 'आषाढ़ी एकादशी (पंढरपुर वारी / देवशयनी)',
        nameEn: inStates(stateEn, ['Andhra Pradesh', 'Telangana']) ? 'Tholi Ekadashi (Devashayani)' : 'Ashadhi Ekadashi (Pandharpur Wari)',
        type: 'major',
        descriptionOr: 'ଶ୍ରୀ ବିଠୋବା ପଣ୍ଢରପୁର ୱାରୀ ମହାଯାତ୍ରା ଓ ଚାତୁର୍ମାସ୍ୟା ଦେବଶୟନୀ ଆରମ୍ଭ।',
        descriptionHi: 'पंढरपुर श्री विट्ठल वारी महायात्रा एवं देवशयनी चातुर्मास प्रारंभ।',
        descriptionEn: 'Major Varkari pilgrimage culmination at Pandharpur and beginning of Chaturmasya.',
        isGovernmentHoliday: stateEn === 'Maharashtra',
      });
    }
    if (isPurnimaToday()) {
      festivals.push({
        id: 'guru_purnima',
        nameOr: 'ଗୁରୁ ପୂର୍ଣ୍ଣିମା (ବ୍ୟାସ ପୂର୍ଣ୍ଣିମା)',
        nameHi: 'गुरु पूर्णिमा (व्यास पूर्णिमा)',
        nameEn: 'Guru Purnima (Vyasa Purnima)',
        type: 'major',
        descriptionOr: 'ମହର୍ଷି ବେଦବ୍ୟାସ ଜୟନ୍ତୀ ଓ ଗୁରୁ ବନ୍ଦନାର ସର୍ବଭାରତୀୟ ପବିତ୍ର ପର୍ବ।',
        descriptionHi: 'महर्षि वेदव्यास जयंती एवं गुरु वंदना का पावन अखिल भारतीय पर्व।',
        descriptionEn: 'Sacred Indian observance honoring spiritual & academic Gurus and Maharshi Veda Vyasa.',
        isGovernmentHoliday: false,
      });
    }
  }

  if (lunarMonthId === 'sravana') {
    if (inStates(stateEn, ['Uttar Pradesh', 'Bihar', 'Rajasthan', 'Madhya Pradesh', 'Delhi', 'Haryana', 'Punjab', 'Chandigarh', 'Uttarakhand', 'Himachal Pradesh', 'Jharkhand', 'Chhattisgarh']) && isShukla && isTithiToday(3)) {
      const isTeeyan = inStates(stateEn, ['Punjab', 'Chandigarh']);
      festivals.push({
        id: 'hariyali_teej',
        nameOr: isTeeyan ? 'ତୀୟାଁ / ହରିୟାଳୀ ତୀଜ' : 'ହରିୟାଳୀ ତୀଜ (ଶ୍ରାବଣ ଶୁକ୍ଳ ତୃତୀୟା)',
        nameHi: isTeeyan ? 'तीयाँ / हरियाली तीज' : 'हरियाली तीज (श्रावणी तीज)',
        nameEn: isTeeyan ? 'Teeyan / Hariyali Teej' : 'Hariyali Teej',
        type: 'major',
        descriptionOr: 'ଉତ୍ତର ଓ ପଶ୍ଚିମ ଭାରତର ଶ୍ରାବଣ ଶୁକ୍ଳ ତୃତୀୟା ଶିବ-ପାର୍ବତୀ ପୂଜନ ଓ ଝୁଲା ପର୍ବ।',
        descriptionHi: 'श्रावण शुक्ल तृतीया को माँ पार्वती-शिव पूजन, मेहंदी व झूला उत्सव।',
        descriptionEn: 'Monsoon Teej festival celebrated with swings, devotional songs, and Shiva-Parvati worship.',
        isGovernmentHoliday: stateEn === 'Haryana' || stateEn === 'Rajasthan',
      });
    }
    if (isShukla && isTithiToday(5)) {
      festivals.push({
        id: 'nag_panchami',
        nameOr: 'ନାଗ ପଞ୍ଚମୀ (ନାଗ ଦେବତା ପୂଜା)',
        nameHi: 'नाग पंचमी',
        nameEn: 'Nag Panchami',
        type: 'puja',
        descriptionOr: 'ଶ୍ରାବଣ ଶୁକ୍ଳ ପଞ୍ଚମୀରେ ନାଗ ଦେବତାଙ୍କ ପବିତ୍ର ପୂଜା।',
        descriptionHi: 'श्रावण शुक्ल पंचमी पर नाग देवताओं का पारंपरिक पूजन।',
        descriptionEn: 'Shravana Shukla Panchami observance honoring Naga Devatas.',
        isGovernmentHoliday: false,
      });
    }
    if (inStates(stateEn, ['Karnataka', 'Andhra Pradesh', 'Telangana', 'Tamil Nadu', 'Maharashtra']) && weekday === 5 && isShukla && tithiNumber >= 6 && tithiNumber <= 14 && (ctx.sunriseTithiInDays?.(7) ?? 15) > 14) {
      festivals.push({
        id: 'varalakshmi_vratam',
        nameOr: 'ବରଲକ୍ଷ୍ମୀ ବ୍ରତ (ଶ୍ରାବଣ ଶୁକ୍ରବାର)',
        nameHi: 'वरलक्ष्मी व्रत (श्रावण शुक्रवार)',
        nameEn: 'Varalakshmi Vratam',
        type: 'vrata',
        descriptionOr: 'ଶ୍ରାବଣ ପୂର୍ଣ୍ଣିମା ପୂର୍ବ ଶୁକ୍ରବାରରେ ଦକ୍ଷିଣ ଭାରତ ଓ ମହାରାଷ୍ଟ୍ରର ମା’ ଅଷ୍ଟଲକ୍ଷ୍ମୀ ବ୍ରତ।',
        descriptionHi: 'श्रावण पूर्णिमा से पूर्व शुक्रवार को दक्षिण भारत व महाराष्ट्र में माँ वरलक्ष्मी पूजन।',
        descriptionEn: 'Auspicious Friday fast preceding Shravana Purnima dedicated to Goddess Varalakshmi.',
        isGovernmentHoliday: false,
      });
    }
    if (isPurnimaToday()) {
      const isWestCoast = inStates(stateEn, ['Maharashtra', 'Goa']);
      const isSouth = inStates(stateEn, ['Tamil Nadu', 'Kerala', 'Karnataka', 'Andhra Pradesh', 'Telangana', 'Puducherry']);
      const isJK = stateEn === 'Jammu and Kashmir';
      festivals.push({
        id: 'raksha_bandhan',
        nameOr: isWestCoast
          ? 'ରକ୍ଷାବନ୍ଧନ ଓ ନାରଳି ପୂର୍ଣ୍ଣିମା'
          : isSouth
          ? 'ଅବନୀ ଅଭିଟ୍ଟମ୍ / ଉପାକର୍ମ ଓ ରକ୍ଷାବନ୍ଧନ'
          : isJK
          ? 'ରକ୍ଷାବନ୍ଧନ ଓ ଶ୍ରୀ ଅମରନାଥ ଯାତ୍ରା ଶ୍ରାବଣ ପୂର୍ଣ୍ଣିମା'
          : 'ରକ୍ଷାବନ୍ଧନ (ରାକ୍ଷୀ ପୂର୍ଣ୍ଣିମା)',
        nameHi: isWestCoast
          ? 'रक्षाबंधन एवं नारली पूर्णिमा'
          : isSouth
          ? 'श्रावण पूर्णिमा / यजुः उपाकर्म एवं रक्षाबंधन'
          : isJK
          ? 'रक्षाबंधन एवं श्री अमरनाथ यात्रा श्रावण पूर्णिमा'
          : 'रक्षाबंधन (राखी पूर्णिमा)',
        nameEn: isWestCoast
          ? 'Raksha Bandhan & Narali Purnima'
          : isSouth
          ? 'Avani Avittam / Shravana Purnima & Raksha Bandhan'
          : isJK
          ? 'Raksha Bandhan & Amarnath Yatra Purnima'
          : 'Raksha Bandhan (Shravana Purnima)',
        type: 'major',
        descriptionOr: isWestCoast
          ? 'ଭାଇ-ଭଉଣୀଙ୍କ ରାକ୍ଷୀ ବନ୍ଧନ ଓ ସମୁଦ୍ର ଦେବତା ବରୁଣଙ୍କୁ ନଡ଼ିଆ ଅର୍ପଣ (ନାରଳି ପୂର୍ଣ୍ଣିମା)।'
          : 'ଭାଇ-ଭଉଣୀଙ୍କ ପବିତ୍ର ସ୍ନେହ ବନ୍ଧନ ଓ ଶ୍ରାବଣୀ ଉପାକର୍ମ ପର୍ବ।',
        descriptionHi: isWestCoast
          ? 'रक्षाबंधन एवं समुद्र देव वरुण को श्रीफल अर्पण (नारली पूर्णिमा)।'
          : 'भाई-बहन के पावन स्नेह का महापर्व रक्षाबंधन एवं श्रावणी उपाकर्म।',
        descriptionEn: isWestCoast
          ? 'Raksha Bandhan and coastal Narali Purnima coconut offering to Varuna.'
          : isJK
          ? 'Raksha Bandhan & culmination of the sacred Amarnath Yatra pilgrimage on Shravana Purnima.'
          : 'Pan-India festival celebrating sibling bonds with Rakhi tying and Shravani Upakarma.',
        isGovernmentHoliday: inStates(stateEn, ['Uttar Pradesh', 'Madhya Pradesh', 'Rajasthan', 'Gujarat', 'Uttarakhand', 'Haryana', 'Himachal Pradesh', 'Jharkhand']),
      });
    }
  }

  if (lunarMonthId === 'bhadraba') {
    if (isJanmashtamiToday) {
      festivals.push({
        id: 'janmashtami',
        nameOr: inStates(stateEn, ['Maharashtra']) ? 'ଶ୍ରୀକୃଷ୍ଣ ଜନ୍ମାଷ୍ଟମୀ (ଦହି ହାଣ୍ଡି)' : 'ଶ୍ରୀକୃଷ୍ଣ ଜନ୍ମାଷ୍ଟମୀ',
        nameHi: inStates(stateEn, ['Maharashtra']) ? 'श्रीकृष्ण जन्माष्टमी (दही हांडी)' : 'श्रीकृष्ण जन्माष्टमी (गोकुलाष्टमी)',
        nameEn: 'Shri Krishna Janmashtami',
        type: 'major',
        descriptionOr: 'ଭଗବାନ ଶ୍ରୀକୃଷ୍ଣଙ୍କ ଦିବ୍ୟ ଜନ୍ମୋତ୍ସବ, ଉପବାସ ଓ ନିଶୀଥ ପୂଜା।',
        descriptionHi: 'भगवान श्रीकृष्ण का पावन जन्मोत्सव, उपवास एवं निशीथ काल पूजन।',
        descriptionEn: 'Sacred midnight birth celebration of Lord Shri Krishna.',
        isGovernmentHoliday: true,
      });
    }
    if (isAmavasyaToday() && inStates(stateEn, ['Maharashtra', 'Chhattisgarh'])) {
      festivals.push({
        id: 'pola',
        nameOr: 'ପୋଳା / ବୈଲ ପୋଳା (କୃଷି ଗୋ-ଉତ୍ସବ)',
        nameHi: 'पोला / बैल पोला (कृषि पर्व)',
        nameEn: 'Pola Festival',
        type: 'major',
        descriptionOr: 'ମହାରାଷ୍ଟ୍ର ଓ ଛତିଶଗଡ଼ରେ କୃଷି ସହାୟକ ବୃଷଭ ସମ୍ମାନର ପାରମ୍ପରିକ ପୋଳା ପର୍ବ।',
        descriptionHi: 'महाराष्ट्र एवं छत्तीसगढ़ में कृषकों द्वारा बैल पूजा व पोला लोक पर्व।',
        descriptionEn: 'Bull-honoring agrarian thanksgiving festival celebrated in Maharashtra and Chhattisgarh.',
        isGovernmentHoliday: stateEn === 'Chhattisgarh',
      });
    }
    if (isShukla && isTithiToday(3) && inStates(stateEn, ['Uttar Pradesh', 'Bihar', 'Jharkhand', 'Madhya Pradesh', 'Rajasthan', 'Chhattisgarh', 'Uttarakhand', 'Maharashtra'])) {
      const isCG = stateEn === 'Chhattisgarh';
      festivals.push({
        id: 'hartalika_teej',
        nameOr: isCG ? 'ତୀଜା (ହରତାଳିକା ତୀଜ ବ୍ରତ)' : 'ହରତାଳିକା ତୀଜ ବ୍ରତ',
        nameHi: isCG ? 'तीजा (हरतालिका तीज व्रत)' : 'हरतालिका तीज व्रत',
        nameEn: isCG ? 'Teeja (Hartalika Teej)' : 'Hartalika Teej',
        type: 'vrata',
        descriptionOr: 'ଭାଦ୍ରବ ଶୁକ୍ଳ ତୃତୀୟାରେ ମାତା ପାର୍ବତୀ ଓ ଶିବଙ୍କ ନିରାହାର ହରତାଳିକା ତୀଜ ବ୍ରତ।',
        descriptionHi: 'भाद्रपद शुक्ल तृतीया को माता पार्वती व भगवान शिव का पावन हरतालिका तीज व्रत।',
        descriptionEn: 'Major Bhadrapada Shukla Tritiya fast honoring Goddess Parvati & Lord Shiva.',
        isGovernmentHoliday: inStates(stateEn, ['Chhattisgarh', 'Jharkhand']),
      });
    }
    if (isGaneshChaturthiToday) {
      const isGoaChavath = stateEn === 'Goa';
      festivals.push({
        id: 'ganesh_puja',
        nameOr: isGoaChavath ? 'ଚୌଥ / ଗଣେଶ ଚତୁର୍ଥୀ' : 'ଗଣେଶ ଚତୁର୍ଥୀ (ବିନାୟକ ଚତୁର୍ଥୀ)',
        nameHi: isGoaChavath ? 'चवथ (गणेश चतुर्थी)' : 'गणेश चतुर्थी (विनायक चतुर्थी)',
        nameEn:
          stateEn === 'Maharashtra'
            ? 'Ganeshotsav / Ganesh Chaturthi'
            : isGoaChavath
            ? 'Chavath (Ganesh Chaturthi)'
            : 'Ganesh Chaturthi',
        type: 'major',
        descriptionOr: 'ବିଘ୍ନହର୍ତ୍ତା ଶ୍ରୀ ଗଣେଶଙ୍କ ପ୍ରତିମା ସ୍ଥାପନା, ମୋଦକ ଭୋଗ ଓ ମହାପୂଜା।',
        descriptionHi: 'विघ्नहर्ता श्री गणेश की स्थापना, मोदक नैवेद्य एवं दस दिवसीय महोत्सव प्रारंभ।',
        descriptionEn: 'Grand celebration of Lord Ganesha birth and installation of Ganesh idols.',
        isGovernmentHoliday: inStates(stateEn, [
          'Maharashtra',
          'Goa',
          'Gujarat',
          'Karnataka',
          'Andhra Pradesh',
          'Telangana',
          'Tamil Nadu',
          'Puducherry',
          'Madhya Pradesh',
          'Dadra and Nagar Haveli and Daman and Diu',
        ]),
      });
    }
    if (isShukla && isTithiToday(8)) {
      festivals.push({
        id: 'radha_ashtami',
        nameOr: 'ରାଧାଷ୍ଟମୀ (ଶ୍ରୀରାଧା ଆବିର୍ଭାବ)',
        nameHi: 'राधाष्टमी',
        nameEn: 'Radha Ashtami',
        type: 'puja',
        descriptionOr: 'ଶ୍ରୀରାଧାରାଣୀଙ୍କ ପବିତ୍ର ଆବିର୍ଭାବ ତିଥି।',
        descriptionHi: 'श्रीराधारानी का पावन प्राकट्य महोत्सव (मध्याह्न पूजन)।',
        descriptionEn: 'Appearance day of Srimati Radharani.',
      });
    }
    if (isShukla && isTithiToday(14)) {
      const isVisarjanHub = inStates(stateEn, ['Maharashtra', 'Goa', 'Karnataka', 'Gujarat']);
      festivals.push({
        id: 'ananta_vrata',
        nameOr: isVisarjanHub ? 'ଅନନ୍ତ ଚତୁର୍ଦ୍ଦଶୀ (ଗଣପତି ବିସର୍ଜନ)' : 'ଅନନ୍ତ ଚତୁର୍ଦ୍ଦଶୀ',
        nameHi: isVisarjanHub ? 'अनंत चतुर्दशी (गणपति विसर्जन)' : 'अनंत चतुर्दशी',
        nameEn: isVisarjanHub ? 'Anant Chaturdashi (Ganpati Visarjan)' : 'Anant Chaturdashi',
        type: 'major',
        descriptionOr: 'ଭଗବାନ ଅନନ୍ତ ପଦ୍ମନାଭ ପୂଜା ଓ ୧୦-ଦିନିଆ ଗଣେଶ ମହୋତ୍ସବ ସମାପନ ବିସର୍ଜନ।',
        descriptionHi: 'भगवान अनंत पूजन व गणेशोत्सव का भव्य अनंत चतुर्दशी विसर्जन।',
        descriptionEn: 'Sacred 14-knot Ananta Vrata and culmination of 10-day Ganesh Chaturthi festivities.',
      });
    }
  }

  if (lunarMonthId === 'aswina') {
    if ((ctx.isJitiyaToday ?? (!isShukla && isTithiToday(23))) && inStates(stateEn, ['Bihar', 'Jharkhand', 'Uttar Pradesh'])) {
      festivals.push({
        id: 'jitiya',
        nameOr: 'ଜୀବିତପୁତ୍ରିକା / ଜିତିଆ ବ୍ରତ',
        nameHi: 'जीवित्पुत्रिका / जितिया व्रत',
        nameEn: 'Jitiya (Jivitputrika Vrata)',
        type: 'vrata',
        descriptionOr: 'ସନ୍ତାନଙ୍କ ଦୀର୍ଘାୟୁ ଓ ରକ୍ଷା ପାଇଁ ମାତାମାନଙ୍କ ନିର୍ଜଳା ଜିତିଆ ବ୍ରତ।',
        descriptionHi: 'संतान की दीर्घायु व रक्षा हेतु माताओं द्वारा किया जाने वाला निर्जला जितिया व्रत।',
        descriptionEn: 'Major nirjala maternal fast observed across Bihar, Jharkhand & eastern UP.',
      });
    }
    if (ctx.isMahalayaToday ?? isAmavasyaToday()) {
      const isTelanganaBathukamma = stateEn === 'Telangana';
      festivals.push({
        id: 'mahalaya',
        nameOr: isTelanganaBathukamma
          ? 'ବଥୁକମ୍ମା ଆରମ୍ଭ (ଏଙ୍ଗିଲି ପୁଲା) ଓ ମହାଳୟା'
          : 'ମହାଳୟା ଅମାବାସ୍ୟା (ସର୍ବପିତୃ ଅମାବାସ୍ୟା)',
        nameHi: isTelanganaBathukamma
          ? 'बथुकम्मा प्रारंभ (एंगिली पूला) एवं महालया'
          : 'महालया / सर्वपितृ अमावस्या',
        nameEn: isTelanganaBathukamma
          ? 'Bathukamma Begins (Engili Poola) & Mahalaya'
          : 'Mahalaya / Sarva Pitru Amavasya',
        type: 'major',
        descriptionOr: isTelanganaBathukamma
          ? 'ତେଲେଙ୍ଗାନାର ପବିତ୍ର ନଅ-ଦିନିଆ ପୁଷ୍ପ ମହୋତ୍ସବ ଏଙ୍ଗିଲି ପୁଲା ବଥୁକମ୍ମା ଆରମ୍ଭ ଓ ସର୍ବପିତୃ ମହାଳୟା।'
          : 'ପିତୃପକ୍ଷ ସମାପ୍ତି ସର୍ବପିତୃ ତର୍ପଣ ଓ ଶାରଦୀୟ ଦୁର୍ଗାପୂଜା ଆବାହନ।',
        descriptionHi: isTelanganaBathukamma
          ? 'तेलंगाना के नौ दिवसीय पुष्प महापर्व एंगिली पूला बथुकम्मा का प्रारंभ एवं महालया अमावस्या।'
          : 'पितृपक्ष समाप्ति सर्वपितृ तर्पण एवं शारदीय दुर्गापूजा महा-आवाहन।',
        descriptionEn: isTelanganaBathukamma
          ? 'Inaugural Engili Poola Bathukamma floral festival in Telangana alongside Mahalaya Amavasya.'
          : 'Final day of Pitru Paksha for ancestral Tarpan and invocation of Goddess Durga.',
        isGovernmentHoliday: inStates(stateEn, ['West Bengal', 'Tripura', 'Karnataka', 'Telangana']),
      });
    }
    if (isShuklaPratipadaToday) {
      festivals.push({
        id: 'sharadiya_navratri',
        nameOr: stateEn === 'Gujarat' ? 'ଶାରଦୀୟ ନବରାତ୍ରୀ ଓ ଗରବା ଆରମ୍ଭ' : 'ଶାରଦୀୟ ନବରାତ୍ରୀ କଳସ ସ୍ଥାପନା',
        nameHi: stateEn === 'Gujarat' ? 'शारदीय नवरात्रि घटस्थापना व गरबा प्रारंभ' : 'शारदीय नवरात्रि घटस्थापना',
        nameEn: stateEn === 'Gujarat' ? 'Sharadiya Navratri & Garba Begins' : 'Sharadiya Navratri Begins (Ghatasthapana)',
        type: 'major',
        descriptionOr: 'ଆଶ୍ୱିନ ଶୁକ୍ଳ ପ୍ରତିପଦାରେ ଘଟସ୍ଥାପନା ଓ ନବଦୁର୍ଗା ଉପାସନା ଆରମ୍ଭ।',
        descriptionHi: 'आश्विन शुक्ल प्रतिपदा को कलश स्थापना व माँ दुर्गा के नौ रूपों की आराधना आरंभ।',
        descriptionEn: 'First day of Sharadiya Navratri marked by Ghatasthapana.',
        isGovernmentHoliday: inStates(stateEn, ['Uttar Pradesh', 'Rajasthan', 'Bihar']),
      });
    }
    const isMahaShashthiDay =
      ctx.isMahaShashthiUdayaToday === undefined ? isShukla && isTithiToday(6) : ctx.isMahaShashthiUdayaToday;
    if (inStates(stateEn, ['West Bengal', 'Tripura', 'Assam', 'Bihar', 'Jharkhand']) && isMahaShashthiDay) {
      festivals.push({
        id: 'maha_sasthi',
        nameOr: 'ମହାଷଷ୍ଠୀ ଦୁର୍ଗାପୂଜା (ବୋଧନ)',
        nameHi: 'महाषष्ठी दुर्गा पूजा (बोधन)',
        nameEn: 'Maha Sasthi (Durga Puja)',
        type: 'major',
        descriptionOr: 'ଦୁର୍ଗାପୂଜା ବୋଧନ ଓ ମଣ୍ଡପରେ ଦେବୀ ପ୍ରତିମା ଉନ୍ମୋଚନ।',
        descriptionHi: 'दुर्गापूजा बोधन एवं पूजा पंडालों में माँ दुर्गा का अनावरण।',
        descriptionEn: 'Inaugural day of Sharadiya Durga Puja pandal festivities.',
      });
    }
    if (inStates(stateEn, ['West Bengal', 'Tripura', 'Assam', 'Bihar', 'Jharkhand']) && isKeptToday('maha_saptami', isShukla && isTithiToday(7))) {
      festivals.push({
        id: 'maha_saptami',
        nameOr: 'ମହାସପ୍ତମୀ (ନବପତ୍ରିକା ସ୍ନାନ)',
        nameHi: 'महासप्तमी (नवपत्रिका प्रवेश)',
        nameEn: 'Maha Saptami (Durga Puja)',
        type: 'major',
        descriptionOr: 'କଦଳୀ ବଉଳ ନବପତ୍ରିକା ସ୍ନାନ ଓ ମହାସପ୍ତମୀ ପୂଜା।',
        descriptionHi: 'नवपत्रिका स्नान (कोला-बोउ) एवं महासप्तमी दुर्गा पूजा।',
        descriptionEn: 'Seventh day of Durga Puja marked by Navapatrika immersion bath.',
        isGovernmentHoliday: inStates(stateEn, ['West Bengal', 'Tripura', 'Assam']),
      });
    }
    if (isKeptToday('durga_ashtami', isShukla && isTithiToday(8))) {
      const isTelanganaSaddula = stateEn === 'Telangana';
      festivals.push({
        id: 'durga_ashtami',
        nameOr: isTelanganaSaddula
          ? 'ସଦ୍ଦୁଲା ବଥୁକମ୍ମା ଓ ଦୁର୍ଗାଷ୍ଟମୀ'
          : 'ମହାଷ୍ଟମୀ / ଦୁର୍ଗାଷ୍ଟମୀ (ସନ୍ଧି ପୂଜା)',
        nameHi: isTelanganaSaddula
          ? 'सद्दुला बथुकम्मा एवं दुर्गाष्टमी'
          : 'महाष्टमी / दुर्गा अष्टमी (संधि पूजा)',
        nameEn: isTelanganaSaddula
          ? 'Saddula Bathukamma & Durga Ashtami'
          : 'Durga Ashtami (Maha Ashtami)',
        type: 'major',
        descriptionOr: isTelanganaSaddula
          ? 'ତେଲେଙ୍ଗାନାରେ ସଦ୍ଦୁଲା ବଥୁକମ୍ମା ପୁଷ୍ପ ବିସର୍ଜନ ମହୋତ୍ସବ ଓ ମହାଷ୍ଟମୀ ପୂଜା।'
          : 'ମହାଷ୍ଟମୀ ପୁଷ୍ପାଞ୍ଜଳି, କନ୍ୟା ପୂଜନ ଓ ଅଷ୍ଟମୀ-ନବମୀ ସନ୍ଧି ପୂଜା।',
        descriptionHi: isTelanganaSaddula
          ? 'तेलंगाना में सद्दुला बथुकम्मा महासमापन उत्सव एवं दुर्गा अष्टमी पूजन।'
          : 'महाष्टमी पुष्पांजलि, कन्या पूजन एवं पावन संधि पूजा।',
        descriptionEn: isTelanganaSaddula
          ? 'Grand Saddula Bathukamma culmination festival of Telangana & Durga Ashtami.'
          : 'Peak day of Navratri & Durga Puja observed with Kanya Puja and Sandhi Puja.',
        isGovernmentHoliday: inStates(stateEn, ['West Bengal', 'Tripura', 'Assam', 'Bihar', 'Jharkhand', 'Manipur', 'Rajasthan', 'Telangana', 'Arunachal Pradesh', 'Sikkim']),
      });
    }
    // Maha Navami: the Aparahna-vyapini Navami for most of India — Drik (Delhi) 2024-10-11, 2025-10-01,
    // 2026-10-19; Tamil Nadu Ayudha Pooja 2026-10-19. Durga Puja states (Bengal-style, Bihar, Jharkhand)
    // and Kerala / Karnataka (Mysuru) keep the Udaya Navami (2026-10-20).
    const isUdayaNavamiState = inStates(stateEn, ['West Bengal', 'Tripura', 'Assam', 'Bihar', 'Jharkhand', 'Kerala', 'Karnataka']);
    const isMahaNavamiDay =
      !isUdayaNavamiState && ctx.isMahaNavamiAparahnaToday !== undefined
        ? ctx.isMahaNavamiAparahnaToday
        : isShukla && isTithiToday(9);
    if (isKeptToday('maha_navami', isMahaNavamiDay)) {
      const isSouthNavami = inStates(stateEn, ['Tamil Nadu', 'Kerala', 'Karnataka', 'Andhra Pradesh', 'Telangana', 'Puducherry']);
      festivals.push({
        id: 'maha_navami',
        nameOr: isSouthNavami ? 'ଆୟୁଧ ପୂଜା ଓ ମହାନବମୀ' : 'ମହାନବମୀ',
        nameHi: isSouthNavami ? 'आयुध पूजा एवं महानवमी' : 'महानवमी (सिद्धिदात्री व शस्त्र पूजन)',
        nameEn: isSouthNavami ? 'Ayudha Puja & Maha Navami' : 'Maha Navami',
        type: 'major',
        descriptionOr: 'ମହାନବମୀ ହୋମ, ଆୟୁଧ ପୂଜା ଓ ବିଦ୍ୟା-ଯନ୍ତ୍ର ବନ୍ଦନା।',
        descriptionHi: 'महानवमी हवन, माँ सिद्धिदात्री पूजन एवं आयुध/शस्त्र पूजा।',
        descriptionEn: 'Ninth day of Navratri celebrated with Ayudha Puja and Maha Navami Homa.',
        isGovernmentHoliday: inStates(stateEn, ['West Bengal', 'Tripura', 'Assam', 'Bihar', 'Jharkhand', 'Kerala', 'Karnataka', 'Tamil Nadu', 'Puducherry', 'Telangana', 'Meghalaya', 'Sikkim']),
      });
    }
    // Vijaya Dashami day by regional practice (checked against 2024-2027 government lists / panchangs):
    //  • Udaya (morning) Dashami: Bengal-style Bijoya (WB, Tripura, Assam) and Kerala Vidyarambham
    //    — e.g. 21 Oct 2026.
    //  • Mysuru panchanga (Karnataka) — Aparahna Dashami, later day if both days qualify.
    //  • Rest of India — Aparahna-vyapini Dashami (Dharmasindhu), e.g. 20 Oct 2026.
    //  • Himachal: Vijayadashami on the Aparahna Dashami, but the Kullu Dussehra fair begins on the Udaya
    //    Dashami (2024-10-13, 2025-10-02, 2026-10-21) — one combined entry when both fall on the same day.
    const isUdayaDashamiState = inStates(stateEn, ['West Bengal', 'Tripura', 'Assam', 'Kerala']);
    const isUdayaDashamiToday = isShukla && isTithiToday(10);
    const isVijayaDashamiDay = isKeptToday(
      'vijaya_dashami',
      isUdayaDashamiState || ctx.isVijayaDashamiAparahnaToday === undefined
        ? isUdayaDashamiToday
        : stateEn === 'Karnataka'
          ? Boolean(ctx.isVijayaDashamiMysuruToday)
          : ctx.isVijayaDashamiAparahnaToday
    );
    const isKulluDussehraStart = stateEn === 'Himachal Pradesh' && isUdayaDashamiToday;
    if (isKulluDussehraStart && !isVijayaDashamiDay) {
      festivals.push({
        id: 'kullu_dussehra',
        nameOr: 'କୁଲ୍ଲୁ ଦସହରା ଆରମ୍ଭ (ରଘୁନାଥଜୀ ରଥଯାତ୍ରା)',
        nameHi: 'कुल्लू दशहरा प्रारंभ (रघुनाथ जी रथयात्रा)',
        nameEn: 'Kullu Dussehra begins (Raghunath Ji Rath Yatra)',
        type: 'jatra',
        descriptionOr: 'ଢାଲପୁର ମଇଦାନରେ ସପ୍ତାହବ୍ୟାପୀ ଅନ୍ତର୍ଜାତୀୟ କୁଲ୍ଲୁ ଦସହରା ଆରମ୍ଭ ଓ ଭଗବାନ ରଘୁନାଥଙ୍କ ରଥଯାତ୍ରା।',
        descriptionHi: 'ढालपुर मैदान में सप्ताह भर चलने वाला अंतर्राष्ट्रीय कुल्लू दशहरा प्रारंभ एवं भगवान रघुनाथ की रथयात्रा।',
        descriptionEn: 'The week-long International Kullu Dussehra opens at Dhalpur Maidan with Lord Raghunath’s Rath Yatra.',
        isGovernmentHoliday: false,
      });
    }
    if (isVijayaDashamiDay) {
      const isHP = isKulluDussehraStart;
      const isCG = stateEn === 'Chhattisgarh';
      const isKL = stateEn === 'Kerala';
      const isAS = stateEn === 'Assam';
      festivals.push({
        id: 'vijaya_dashami',
        nameOr: isHP
          ? 'କୁଲ୍ଲୁ ଦସହରା ଓ ବିଜୟା ଦଶମୀ'
          : isCG
          ? 'ବସ୍ତର ଦସହରା ଓ ବିଜୟା ଦଶମୀ'
          : isKL
          ? 'ବିଦ୍ୟାରମ୍ଭମ୍ ଓ ବିଜୟା ଦଶମୀ'
          : isAS
          ? 'ଶ୍ରୀମନ୍ତ ଶଙ୍କରଦେବ ଜନ୍ମୋତ୍ସବ ଓ ବିଜୟା ଦଶମୀ'
          : 'ବିଜୟା ଦଶମୀ / ଦସହରା',
        nameHi: isHP
          ? 'कुल्लू दशहरा एवं विजयादशमी'
          : isCG
          ? 'बस्तर दशहरा एवं विजयादशमी'
          : isKL
          ? 'विद्यारंभम एवं विजयादशमी'
          : isAS
          ? 'श्रीमंत शंकरदेव जन्मोत्सव एवं विजयादशमी'
          : 'विजयादशमी / दशहरा',
        nameEn: stateEn === 'Karnataka'
          ? 'Vijaya Dashami (Mysuru Dasara)'
          : isHP
          ? 'Kullu Dussehra & Vijaya Dashami'
          : isCG
          ? 'Bastar Dussehra & Vijaya Dashami'
          : isKL
          ? 'Vidyarambham & Vijaya Dashami'
          : isAS
          ? 'Srimanta Sankardeva Janmotsav & Vijaya Dashami'
          : 'Vijaya Dashami / Dussehra',
        type: 'major',
        descriptionOr: isHP
          ? 'ବିଶ୍ୱପ୍ରସିଦ୍ଧ କୁଲ୍ଲୁ ଦସହରା ଆରମ୍ଭ, ରଘୁନାଥଜୀ ରଥଯାତ୍ରା ଓ ବିଜୟା ଦଶମୀ ମହୋତ୍ସବ।'
          : isCG
          ? '୭୫-ଦିନିଆ ଐତିହାସିକ ବସ୍ତର ଦସହରା, ମା’ ଦନ୍ତେଶ୍ୱରୀ ବନ୍ଦନା ଓ ବିଜୟା ଦଶମୀ।'
          : isKL
          ? 'କେରଳର ପବିତ୍ର ବିଦ୍ୟାରମ୍ଭମ୍ (ଏଝୁତିନିରୁତ୍ଥୁ) ଶିଶୁ ଅକ୍ଷରାରମ୍ଭ ସଂସ୍କାର ଓ ବିଜୟା ଦଶମୀ।'
          : isAS
          ? 'ଆସାମର ମହାପୁରୁଷ ଶ୍ରୀମନ୍ତ ଶଙ୍କରଦେବଙ୍କ ଜନ୍ମୋତ୍ସବ (ଆଶ୍ୱିନ ଶୁକ୍ଳ ଦଶମୀ) ଓ ବିଜୟା ଦଶମୀ (ସରକାରୀ ଛୁଟି)।'
          : 'ଅଧର୍ମ ଉପରେ ଧର୍ମର ବିଜୟ ପର୍ବ — ବିଜୟା ଦଶମୀ, ଶମୀ ପୂଜା ଓ ରାବଣ ଦହନ।',
        descriptionHi: isHP
          ? 'विश्वप्रसिद्ध अंतर्राष्ट्रीय कुल्लू दशहरा प्रारंभ, भगवान रघुनाथ रथयात्रा एवं विजयादशमी।'
          : isCG
          ? 'ऐतिहासिक बस्तर दशहरा महापर्व, माँ दंतेश्वरी वंदना एवं विजयादशमी।'
          : isKL
          ? 'केरल का पावन विद्यारंभम (अक्षरारंभ) संस्कार एवं विजयादशमी महापर्व।'
          : isAS
          ? 'असम के महापुरुष श्रीमंत शंकरदेव का पावन जन्मोत्सव (आश्विन शुक्ल दशमी) एवं विजयादशमी (राजकीय अवकाश)।'
          : 'असत्य पर सत्य की विजय — विजयादशमी, शमी पूजन व रावण दहन।',
        descriptionEn: isHP
          ? 'Inauguration of iconic Kullu Dussehra celebrations & Vijaya Dashami.'
          : isCG
          ? 'Culminating ceremonies of historic Bastar Dussehra & Vijaya Dashami in Chhattisgarh.'
          : isKL
          ? 'Sacred Vidyarambham (Ezhuthiniruthu) learning initiation & Vijaya Dashami in Kerala.'
          : isAS
          ? 'Official Assam observance of Mahapurusha Srimanta Sankardeva Janmotsav alongside Vijaya Dashami.'
          : 'Pan-India festival celebrating righteousness over evil, Vidyarambham, and Shami Puja.',
        isGovernmentHoliday: true,
      });
    }
    if (inStates(stateEn, ['West Bengal', 'Tripura', 'Assam'])) {
      if (ctx.isAswinaPurnimaDuskToday ?? isPurnimaToday()) {
        festivals.push({
          id: 'kojagiri_lakshmi_puja',
          nameOr: 'କୋଜାଗରୀ ଲକ୍ଷ୍ମୀ ପୂଜା',
          nameHi: 'कोजागरी लक्ष्मी पूजा (शरद पूर्णिमा)',
          nameEn: 'Kojagiri Lakshmi Puja',
          type: 'major',
          descriptionOr: 'ବଙ୍ଗଳା, ତ୍ରିପୁରା ଓ ଆସାମରେ ଆଶ୍ୱିନ ପୂର୍ଣ୍ଣିମା ସନ୍ଧ୍ୟାରେ ମା’ ଲକ୍ଷ୍ମୀଙ୍କ ପବିତ୍ର ପୂଜା।',
          descriptionHi: 'बंगाल, त्रिपुरा व असम में आश्विन पूर्णिमा संध्या को माँ कोजागरी लक्ष्मी आराधना।',
          descriptionEn: 'Eastern Indian evening worship of Goddess Lakshmi on the full moon night of Aswina.',
          isGovernmentHoliday: inStates(stateEn, ['West Bengal', 'Tripura']),
        });
      }
    } else {
      if (ctx.isKojagaraNightToday ?? isPurnimaToday()) {
        const isKojagiri = inStates(stateEn, ['Maharashtra', 'Gujarat']);
        festivals.push({
          id: isKojagiri ? 'kojagiri_purnima' : 'sharad_purnima',
          nameOr: isKojagiri ? 'କୋଜାଗରୀ ପୂର୍ଣ୍ଣିମା (ଶରଦ ପୂର୍ଣ୍ଣିମା)' : 'ଶରଦ ପୂର୍ଣ୍ଣିମା',
          nameHi: isKojagiri ? 'कोजागरी पूर्णिमा (शरद पूर्णिमा)' : 'शरद पूर्णिमा',
          nameEn: isKojagiri ? 'Kojagiri / Sharad Purnima' : 'Sharad Purnima',
          type: 'major',
          descriptionOr: isKojagiri
            ? 'ଚନ୍ଦ୍ର କିରଣରେ ମସଲା କ୍ଷୀର (କୋଜାଗରୀ ଦୁଗ୍ଧ) ଓ ମା’ ଲକ୍ଷ୍ମୀ ଜାଗରଣ ପର୍ବ।'
            : 'ଶରତ ଋତୁର ପୂର୍ଣ୍ଣ ଚନ୍ଦ୍ରର ରାତ୍ରି; ଚନ୍ଦ୍ର କିରଣରେ କ୍ଷୀରି ରଖି ଭୋଗ ଲଗାଯାଏ।',
          descriptionHi: isKojagiri
            ? 'चाँदनी रात में केसर-बादाम दूध व माँ लक्ष्मी के स्वागत का कोजागरी पर्व।'
            : 'शरद ऋतु के पूर्ण चंद्र की रात; चाँदनी में खीर रखकर भोग लगाया जाता है।',
          descriptionEn: isKojagiri
            ? 'Full-moon celebration honoring Goddess Lakshmi with spiced milk under moonlight.'
            : 'The night of the autumn full moon; kheer is kept in the moonlight and offered.',
        });
      }
      if (isPurnimaToday()) {
        festivals.push({
          id: 'valmiki_jayanti',
          nameOr: 'ମହର୍ଷି ବାଲ୍ମୀକି ଜୟନ୍ତୀ',
          nameHi: 'महर्षि वाल्मीकि जयंती',
          nameEn: 'Maharshi Valmiki Jayanti',
          type: 'puja',
          descriptionOr: 'ରାମାୟଣର ରଚୟିତା ମହର୍ଷି ବାଲ୍ମୀକିଙ୍କ ଜୟନ୍ତୀ (ଆଶ୍ୱିନ ପୂର୍ଣ୍ଣିମା)।',
          descriptionHi: 'रामायण के रचयिता महर्षि वाल्मीकि की जयंती (आश्विन पूर्णिमा)।',
          descriptionEn: 'Birth anniversary of Maharshi Valmiki, who composed the Ramayana (Ashwin Purnima).',
        });
      }
    }
  }

  if (lunarMonthId === 'kartika') {
    if (
      (ctx.isKarwaChauthToday ?? (!isShukla && isTithiToday(19))) &&
      inStates(stateEn, [
        'Punjab',
        'Haryana',
        'Chandigarh',
        'Delhi',
        'Uttar Pradesh',
        'Rajasthan',
        'Madhya Pradesh',
        'Himachal Pradesh',
        'Uttarakhand',
        'Bihar',
        'Jharkhand',
        'Jammu and Kashmir',
        'Gujarat',
        'Maharashtra',
      ])
    ) {
      festivals.push({
        id: 'karwa_chauth',
        nameOr: 'କରୱା ଚୌଥ୍ ବ୍ରତ',
        nameHi: 'करवा चौथ व्रत',
        nameEn: 'Karwa Chauth',
        type: 'vrata',
        descriptionOr: 'ଦାମ୍ପତ୍ୟ ସୌଭାଗ୍ୟ ଓ ଦୀର୍ଘାୟୁ କାମନାରେ ଚନ୍ଦ୍ର-ଅର୍ଘ୍ୟ ନିର୍ଜଳା ବ୍ରତ।',
        descriptionHi: 'अखंड सौभाग्य व जीवनसाथी की दीर्घायु हेतु निर्जला चंद्र-अर्घ्य व्रत।',
        descriptionEn: 'Sacred Krishna Chaturthi fast for marital longevity, concluded after moonrise arghya.',
      });
    }
    if (isDhanterasToday) {
      festivals.push({
        id: 'dhanteras',
        nameOr: 'ଧନ୍ତେରସ୍ (ଧନ୍ୱନ୍ତରୀ ଜୟନ୍ତୀ)',
        nameHi: 'धनतेरस (धनत्रयोदशी / धन्वंतरि जयंती)',
        nameEn: 'Dhanteras (Dhanvantari Jayanti)',
        type: 'major',
        descriptionOr: 'ଆରୋଗ୍ୟ ଓ ସମୃଦ୍ଧିର ପର୍ବ — ଭଗବାନ ଧନ୍ୱନ୍ତରୀ ଜୟନ୍ତୀ ଓ କୁବେର-ଲକ୍ଷ୍ମୀ ପୂଜନ।',
        descriptionHi: 'आरोग्य एवं समृद्धि पर्व — भगवान धन्वंतरि जयंती व कुबेर-लक्ष्मी पूजन।',
        descriptionEn: 'Festival of health & prosperity worshipping Lord Dhanvantari, Kubera & Maa Lakshmi.',
      });
    }
    const isDawnDeepavali = inStates(stateEn, ['Tamil Nadu', 'Puducherry', 'Kerala']);
    const isNarakaDay = ctx.isNarakaDawnToday ?? (!isShukla && isTithiToday(29));
    if (isNarakaDay && isDawnDeepavali) {
      // Deepavali here is the dawn of Naraka Chaturdashi (28 Oct 2027), not the evening of Amavasya.
      festivals.push({
        id: 'deepavali',
        nameOr: 'ଦୀପାବଳି (ନରକ ଚତୁର୍ଦ୍ଦଶୀ)',
        nameHi: 'दीपावली (नरक चतुर्दशी)',
        nameEn: 'Deepavali (Naraka Chaturdashi)',
        type: 'major',
        descriptionOr: 'ଭୋରରୁ ତେଲ ସ୍ନାନ, ନୂଆ ବସ୍ତ୍ର ଓ ଦୀପ; ନରକାସୁର ବଧର ସ୍ମରଣ।',
        descriptionHi: 'भोर में तेल स्नान, नए वस्त्र और दीप; नरकासुर वध की स्मृति।',
        descriptionEn: 'Oil bath before sunrise, new clothes and lamps, in memory of the slaying of Narakasura.',
        isGovernmentHoliday: true,
      });
    } else if (isNarakaDay) {
      const isGoaNarakasur = stateEn === 'Goa';
      festivals.push({
        id: 'naraka_chaturdashi',
        nameOr: isGoaNarakasur ? 'ନରକ ଚତୁର୍ଦ୍ଦଶୀ (ନରକାସୁର ବଧ)' : 'ନରକ ଚତୁର୍ଦ୍ଦଶୀ (ଛୋଟ ଦୀପାବଳି)',
        nameHi: isGoaNarakasur ? 'नरक चतुर्दशी (नरकासुर वध, गोवा)' : 'नरक चतुर्दशी (छोटी दिवाली)',
        nameEn: isGoaNarakasur ? 'Naraka Chaturdashi (Narkasur Vadh)' : 'Naraka Chaturdashi (Chhoti Diwali)',
        type: 'puja',
        descriptionOr: isGoaNarakasur
          ? 'ଗୋଆରେ ଭଗବାନ ଶ୍ରୀକୃଷ୍ଣଙ୍କ ନରକାସୁର ବଧ ଓ ପ୍ରଭାତ ନରକାସୁର ଦହନ ମହୋତ୍ସବ (ସରକାରୀ ଛୁଟି)।'
          : 'ପ୍ରଭାତ ଅଭ୍ୟଙ୍ଗ ସ୍ନାନ, ଯମ ଦୀପଦାନ ଓ ଛୋଟ ଦୀପାବଳି।',
        descriptionHi: isGoaNarakasur
          ? 'गोवा में श्रीकृष्ण द्वारा नरकासुर वध पुतला दहन एवं पावन अभ्यंग स्नान (राजकीय अवकाश)।'
          : 'प्रातः अभ्यंग स्नान, यम दीपदान एवं छोटी दिवाली पर्व।',
        descriptionEn: isGoaNarakasur
          ? 'Goan celebration commemorating Lord Krishna victory over Narakasura with dawn Narkasur effigy burning.'
          : 'Auspicious Abhyanga Snan, Yama Deepadan, and Chhoti Diwali observance.',
        isGovernmentHoliday: inStates(stateEn, ['Tamil Nadu', 'Karnataka', 'Kerala', 'Goa', 'Puducherry']),
      });
    }
    const isKaliPujaState = inStates(stateEn, ['West Bengal', 'Tripura', 'Assam']);
    if (isKaliPujaState && ctx.isKaliPujaToday && !isDeepavaliToday) {
      festivals.push({
        id: 'kali_puja',
        nameOr: 'କାଳୀ ପୂଜା',
        nameHi: 'काली पूजा',
        nameEn: 'Kali Puja',
        type: 'major',
        descriptionOr: 'ଅମାବାସ୍ୟାର ମଧ୍ୟରାତ୍ରିରେ ମା’ ଶ୍ୟାମା କାଳୀଙ୍କ ପୂଜା।',
        descriptionHi: 'अमावस्या की मध्यरात्रि में माँ श्यामा काली की पूजा।',
        descriptionEn: 'Worship of Shyama Kali at the midnight of Amavasya.',
        isGovernmentHoliday: true,
      });
    }
    if (isDeepavaliToday && !isDawnDeepavali) {
      const isEastKali = isKaliPujaState && ctx.isKaliPujaToday !== false;
      const isPunjabBandiChhor = inStates(stateEn, ['Punjab', 'Chandigarh']);
      festivals.push({
        id: 'deepavali',
        nameOr: isEastKali
          ? 'କାଳୀ ପୂଜା ଓ ଦୀପାବଳି'
          : isPunjabBandiChhor
          ? 'ବନ୍ଦୀ ଛୋଡ଼ ଦିବସ ଓ ଦୀପାବଳି'
          : 'ଦୀପାବଳି (ଶ୍ରୀ ମହାଲକ୍ଷ୍ମୀ ପୂଜନ)',
        nameHi: isEastKali
          ? 'काली पूजा एवं दीपावली'
          : isPunjabBandiChhor
          ? 'बंदी छोड़ दिवस एवं दीपावली'
          : 'दीपावली (श्री महालक्ष्मी पूजन)',
        nameEn: isEastKali
          ? 'Kali Puja & Deepavali'
          : isPunjabBandiChhor
          ? 'Bandi Chhor Divas & Deepavali'
          : 'Deepavali (Diwali)',
        type: 'major',
        descriptionOr: isEastKali
          ? 'ମଧ୍ୟରାତ୍ରି ଶ୍ୟାମା କାଳୀ ପୂଜା ଓ ଆଲୋକ ଉତ୍ସବ ଦୀପାବଳି।'
          : isPunjabBandiChhor
          ? 'ଷଷ୍ଠ ଗୁରୁ ହରଗୋବିନ୍ଦ ସାହିବ ଜୀଙ୍କ ପବିତ୍ର ବନ୍ଦୀ ଛୋଡ଼ ଦିବସ (ଅମୃତସର) ଓ ଆଲୋକ ଉତ୍ସବ ଦୀପାବଳି।'
          : 'ଅନ୍ଧକାର ଉପରେ ଆଲୋକର ବିଜୟ — ମହାଲକ୍ଷ୍ମୀ-ଗଣେଶ ପୂଜନ ଓ ଦୀପମାଳା ଉତ୍ସବ।',
        descriptionHi: isEastKali
          ? 'निशीथ काली पूजा एवं आलोक महापर्व दीपावली।'
          : isPunjabBandiChhor
          ? 'छठे गुरु श्री हरगोबिंद साहिब जी का पावन बंदी छोड़ दिवस (स्वर्ण मंदिर) एवं दीपावली उत्सव।'
          : 'अंधकार पर प्रकाश की विजय — श्री महालक्ष्मी-गणेश पूजन एवं दीपोत्सव।',
        descriptionEn: isEastKali
          ? 'Festival of Lights celebrated with midnight Shyama Kali Puja.'
          : isPunjabBandiChhor
          ? 'Sikh Bandi Chhor Divas at Sri Harmandir Sahib & Pan-India Festival of Lights (Deepavali).'
          : 'Pan-India Festival of Lights honoring Goddess Lakshmi & Lord Ganesha.',
        // In the Kali Puja states the holiday goes with Kali Puja when the two fall on two days
        isGovernmentHoliday: !isKaliPujaState || isEastKali,
      });
    }
    if (isShuklaPratipadaToday) {
      if (inStates(stateEn, ['Gujarat', 'Dadra and Nagar Haveli and Daman and Diu'])) {
        festivals.push({
          id: 'bestu_varas',
          nameOr: 'ବେସ୍ତୁ ବରସ୍ (ଗୁଜରାଟୀ ବିକ୍ରମ ନବବର୍ଷ)',
          nameHi: 'बेस्तु वरस (गुजराती विक्रम संवत् नववर्ष)',
          nameEn: 'Bestu Varas (Gujarati New Year)',
          type: 'major',
          descriptionOr: 'କାର୍ତ୍ତିକ ଶୁକ୍ଳ ପ୍ରତିପଦାରେ ଗୁଜରାଟର ପାରମ୍ପରିକ ନବବର୍ଷ ଓ ଚୋପଡ଼ା ପୂଜନ।',
          descriptionHi: 'कार्तिक शुक्ल प्रतिपदा पर गुजरात का पारंपरिक नववर्ष एवं अन्नकूट उत्सव।',
          descriptionEn: 'Traditional Gujarati New Year (Vikram Samvat Kartika Shukla 1) celebrated across Gujarat.',
          isGovernmentHoliday: true,
        });
      } else if (inStates(stateEn, ['Maharashtra', 'Goa', 'Karnataka'])) {
        festivals.push({
          id: 'bali_pratipada',
          nameOr: 'ବଳି ପ୍ରତିପଦା (ଦୀପାବଳି ପାଡ଼ୱା)',
          nameHi: 'बलि प्रतिपदा (दीपावली पाडवा)',
          nameEn: 'Bali Pratipada (Diwali Padwa)',
          type: 'major',
          descriptionOr: 'ମହାରାଷ୍ଟ୍ର, ଗୋଆ ଓ କର୍ଣ୍ଣାଟକର ଶୁଭ ଦୀପାବଳି ପାଡ଼ୱା ଓ ବଳି ପୂଜା।',
          descriptionHi: 'महाराष्ट्र, गोवा व कर्नाटक का पावन दीपावली पाडवा एवं बलि प्रतिपदा पर्व।',
          descriptionEn: 'Diwali Padwa marking the Marathi financial/cultural half-new-year & King Bali reverence.',
          isGovernmentHoliday: inStates(stateEn, ['Maharashtra', 'Karnataka']),
        });
      } else if (stateEn === 'Jharkhand') {
        festivals.push({
          id: 'sohrai',
          nameOr: 'ସୋହରାଇ (ବନ୍ଦନା) ଓ ଗୋବର୍ଦ୍ଧନ ପୂଜା',
          nameHi: 'सोहराई (बंदना) एवं गोवर्धन पूजा',
          nameEn: 'Sohrai (Bandna) & Govardhan Puja',
          type: 'major',
          descriptionOr: 'ଝାଡ଼ଖଣ୍ଡର ପ୍ରମୁଖ ଫସଲ ଓ ଗୋ-ବନ୍ଦନା ମହୋତ୍ସବ ସୋହରାଇ, ଆରିପନ ଅଙ୍କନ ଓ ଗୋବର୍ଦ୍ଧନ ପୂଜା।',
          descriptionHi: 'झारखंड का प्रमुख फसल व गोधन आराधना महापर्व सोहराई (बंदना) एवं गोवर्धन पूजा (राजकीय अवकाश)।',
          descriptionEn: 'Major Jharkhand cattle-honoring harvest festival Sohrai (Bandna) & Govardhan Puja (State Holiday).',
          isGovernmentHoliday: true,
        });
      } else {
        festivals.push({
          id: 'govardhan_puja',
          nameOr: 'ଗୋବର୍ଦ୍ଧନ ପୂଜା ଓ ଅନ୍ନକୂଟ',
          nameHi: 'गोवर्धन पूजा एवं अन्नकूट',
          nameEn: 'Govardhan Puja & Annakuta',
          type: 'puja',
          descriptionOr: 'ଶ୍ରୀକୃଷ୍ଣଙ୍କ ଗିରି ଗୋବର୍ଦ୍ଧନ ପୂଜା ଓ ଅନ୍ନକୂଟ ମହୋତ୍ସବ।',
          descriptionHi: 'श्रीकृष्ण की गिरि गोवर्धन पूजा एवं मंदिरों में अन्नकूट महोत्सव।',
          descriptionEn: 'Govardhan Puja and sacred Annakuta offerings to Lord Krishna.',
        });
      }
    }
    if (isShukla && isTithiToday(2)) {
      const isManipurNingol = stateEn === 'Manipur';
      const label = isManipurNingol
        ? { or: 'ନିଙ୍ଗୋଲ ଚାକୌବା (ମଣିପୁର ଭାତୃ-ଭଗିନୀ ପର୍ବ)', hi: 'निंगोल चाकोबा (मणिपुर भ्रातृ-भगिनी पर्व)', en: 'Ningol Chakouba (Manipur)' }
        : inStates(stateEn, ['West Bengal', 'Tripura'])
        ? { or: 'ଭାଇ ଫୋଣ୍ଟା', hi: 'भाई फोंटा', en: 'Bhai Phonta' }
        : inStates(stateEn, ['Maharashtra', 'Goa'])
        ? { or: 'ଭାଉ ବୀଜ', hi: 'भाऊ बीज', en: 'Bhau Beej' }
        : inStates(stateEn, ['Gujarat', 'Dadra and Nagar Haveli and Daman and Diu'])
        ? { or: 'ଭାଇ ବୀଜ', hi: 'भाई बीज', en: 'Bhai Bij' }
        : { or: 'ଭାଇ ଦୂଜ (ଯମ ଦ୍ୱିତୀୟା)', hi: 'भाई दूज (यम द्वितीया)', en: 'Bhai Dooj (Yama Dwitiya)' };
      festivals.push({
        id: 'bhai_dooj',
        nameOr: label.or,
        nameHi: label.hi,
        nameEn: label.en,
        type: 'major',
        descriptionOr: isManipurNingol
          ? 'ମଣିପୁରର ସର୍ବପ୍ରମୁଖ ସାମାଜିକ ପର୍ବ ନିଙ୍ଗୋଲ ଚାକୌବା — ବିବାହିତା କନ୍ୟା ଓ ଭଉଣୀମାନଙ୍କୁ ପିତୃଗୃହରେ ସମ୍ମାନ ଓ ଭୋଜି (ସରକାରୀ ଛୁଟି)।'
          : 'ଭାଇ-ଭଉଣୀଙ୍କ ସ୍ନେହ ବନ୍ଧନ ଓ ଭାଇଙ୍କ ଦୀର୍ଘାୟୁ କାମନାର ପବିତ୍ର ପର୍ବ।',
        descriptionHi: isManipurNingol
          ? 'मणिपुर का सर्वप्रमुख सामाजिक पर्व निंगोल चाकोबा — विवाहित पुत्रियों व बहनों के सम्मान का भव्य भोज उत्सव (राजकीय अवकाश)।'
          : 'भाई-बहन के अटूट स्नेह एवं दीर्घायु की कामना का पावन तिलक पर्व।',
        descriptionEn: isManipurNingol
          ? 'Premier Manipuri festival celebrating married daughters and sisters with grand family feasts (Official State Holiday).'
          : 'Sacred festival celebrating sister-brother affection on Kartika Shukla Dwitiya.',
        isGovernmentHoliday: inStates(stateEn, ['Gujarat', 'Maharashtra', 'West Bengal', 'Uttar Pradesh', 'Madhya Pradesh', 'Manipur']),
      });
    }
    if (stateEn === 'Gujarat' && isShukla && isTithiToday(5)) {
      festivals.push({
        id: 'labh_pancham',
        nameOr: 'ଲାଭ ପଞ୍ଚମୀ (ଗୁଜରାଟ ଶୁଭାରମ୍ଭ ଦିବସ)',
        nameHi: 'लाभ पंचमी (सौभाग्य पंचमी)',
        nameEn: 'Labh Pancham',
        type: 'puja',
        descriptionOr: 'ଦୀପାବଳି ପରେ ଗୁଜରାଟରେ ବ୍ୟବସାୟ-ବାଣିଜ୍ୟ ଆରମ୍ଭର ଶୁଭ ଲାଭ ପଞ୍ଚମୀ।',
        descriptionHi: 'गुजरात में दीपावली पश्चात व्यापार व कार्यक्षेत्र शुभारंभ की पावन लाभ पंचमी।',
        descriptionEn: 'Auspicious fifth day of Kartika Shukla celebrating prosperity and reopening of Gujarati businesses.',
      });
    }
    if (isShukla && isTithiToday(6) && inStates(stateEn, ['Bihar', 'Jharkhand', 'Uttar Pradesh', 'Delhi', 'West Bengal', 'Chhattisgarh', 'Madhya Pradesh', 'Uttarakhand'])) {
      festivals.push({
        id: 'chhath_puja',
        nameOr: 'ଛଟ୍ ପୂଜା (ସୂର୍ଯ୍ୟ ଷଷ୍ଠୀ ମହାପର୍ବ)',
        nameHi: 'छठ पूजा (डाला छठ / सूर्य षष्ठी)',
        nameEn: 'Chhath Puja (Surya Shashthi)',
        type: 'major',
        descriptionOr: 'ବିହାର, ଝାଡ଼ଖଣ୍ଡ ଓ ଉତ୍ତରପ୍ରଦେଶର ଲୋକଆସ୍ଥା ମହାପର୍ବ — ସୂର୍ଯ୍ୟଦେବ ଓ ଛଠୀ ମାତାଙ୍କୁ ଅର୍ଘ୍ୟ।',
        descriptionHi: 'लोक आस्था का महापर्व छठ — अस्ताचलगामी सूर्य एवं छठी मैया को पावन अर्घ्य।',
        descriptionEn: 'Major Surya Shashthi festival offering sunset & sunrise Arghya to Lord Surya.',
        isGovernmentHoliday: inStates(stateEn, ['Bihar', 'Jharkhand', 'Uttar Pradesh', 'Delhi', 'West Bengal']),
      });
    }
    if (isShukla && isTithiToday(11)) {
      const isWariState = inStates(stateEn, ['Maharashtra', 'Karnataka', 'Goa']);
      const isUttarakhandEgas = stateEn === 'Uttarakhand';
      festivals.push({
        id: 'devotthana_ekadashi',
        nameOr: isWariState
          ? 'କାର୍ତ୍ତିକୀ ଏକାଦଶୀ ଓ ତୁଳସୀ ବିବାହ'
          : isUttarakhandEgas
          ? 'ଇଗାସ (ବୁଢ଼ୀ ଦିୱାଲୀ) ଓ ଦେବୋତ୍ଥାନ ଏକାଦଶୀ'
          : 'ଦେବୋତ୍ଥାନ ଏକାଦଶୀ ଓ ତୁଳସୀ ବିବାହ',
        nameHi: isWariState
          ? 'कार्तिकी एकादशी (पंढरपुर) एवं तुलसी विवाह'
          : isUttarakhandEgas
          ? 'इगास बग्वाल (बूढ़ी दिवाली) एवं देवउठनी एकादशी'
          : 'देवउठनी एकादशी एवं तुलसी विवाह',
        nameEn: isWariState
          ? 'Kartiki Ekadashi & Tulasi Vivaha'
          : isUttarakhandEgas
          ? 'Egas (Budhi Diwali) & Devotthana Ekadashi'
          : 'Devotthana Ekadashi & Tulasi Vivaha',
        type: 'major',
        descriptionOr: isUttarakhandEgas
          ? 'ଉତ୍ତରାଖଣ୍ଡର ପବିତ୍ର ଇଗାସ ବଗୱାଲ (ବୁଢ଼ୀ ଦିୱାଲୀ), ଭୈଲୋ ଉତ୍ସବ ଓ ଦେବୋତ୍ଥାନ ଏକାଦଶୀ (ସରକାରୀ ଛୁଟି)।'
          : 'ଶ୍ରୀବିଷ୍ଣୁଙ୍କ ଚତୁର୍ମାସ୍ୟା ନିଦ୍ରା ଭଙ୍ଗ ଓ ମା’ ତୁଳସୀ-ଶାଳଗ୍ରାମ ବିବାହ ଉତ୍ସବ।',
        descriptionHi: isUttarakhandEgas
          ? 'उत्तराखंड का प्रसिद्ध लोक पर्व इगास बग्वाल (बूढ़ी दिवाली), भैलो उत्सव एवं देवउठनी एकादशी (राजकीय अवकाश)।'
          : 'भगवान विष्णु का योगनिद्रा से जागरण, चातुर्मास समापन एवं पावन तुलसी विवाह।',
        descriptionEn: isUttarakhandEgas
          ? 'Iconic Uttarakhand Egas Bagwal (Budhi Diwali) & Devotthana Ekadashi festival (Official State Holiday).'
          : 'Awakening of Lord Vishnu ending Chaturmasya, marking traditional Tulasi Vivaha.',
        isGovernmentHoliday: isUttarakhandEgas,
      });
    }
    if (isPurnimaToday()) {
      if (inStates(stateEn, ['Punjab', 'Haryana', 'Chandigarh', 'Delhi', 'Himachal Pradesh', 'Jammu and Kashmir', 'Uttarakhand'])) {
        festivals.push({
          id: 'guru_nanak_gurpurab',
          nameOr: 'ଶ୍ରୀ ଗୁରୁ ନାନକ ଦେବ ଜୀ ଗୁରୁପୂରବ (କାର୍ତ୍ତିକ ପୂର୍ଣ୍ଣିମା)',
          nameHi: 'श्री गुरु नानक देव जी प्रकाश पर्व (कार्तिक पूर्णिमा)',
          nameEn: 'Guru Nanak Dev Ji Gurpurab (Kartika Purnima)',
          type: 'major',
          descriptionOr: 'ଶିଖ ଧର୍ମର ପ୍ରତିଷ୍ଠାତା ଗୁରୁ ନାନକ ଦେବ ଜୀଙ୍କ ପ୍ରକାଶ ଉତ୍ସବ ଓ କାର୍ତ୍ତିକ ପୂର୍ଣ୍ଣିମା।',
          descriptionHi: 'सिख धर्म के संस्थापक श्री गुरु नानक देव जी का पावन प्रकाश पर्व व कार्तिक पूर्णिमा स्नान।',
          descriptionEn: 'Sacred birth anniversary celebration (Gurpurab) of Guru Nanak Dev Ji on Kartika Purnima.',
          isGovernmentHoliday: true,
        });
      } else if (inStates(stateEn, ['Tamil Nadu', 'Puducherry', 'Kerala'])) {
        // Karthigai Deepam goes by the star, not by this Purnima (see below).
      } else if (stateEn === 'Uttar Pradesh') {
        festivals.push({
          id: 'dev_deepawali',
          nameOr: 'ଦେବ ଦୀପାବଳି (କାଶୀ), କାର୍ତ୍ତିକ ପୂର୍ଣ୍ଣିମା ଓ ଗୁରୁ ନାନକ ଜୟନ୍ତୀ',
          nameHi: 'देव दीपावली (काशी), कार्तिक पूर्णिमा एवं गुरु नानक जयंती',
          nameEn: 'Dev Deepawali (Varanasi) & Guru Nanak Jayanti',
          type: 'major',
          descriptionOr: 'ବାରଣାସୀ ଗଙ୍ଗା ଘାଟରେ ଲକ୍ଷ ଲକ୍ଷ ଦୀପ ପ୍ରଜ୍ୱଳନ (ଦେବ ଦୀପାବଳି), ଗଙ୍ଗା ସ୍ନାନ ଓ ଗୁରୁ ନାନକ ଜୟନ୍ତୀ।',
          descriptionHi: 'काशी गंगा घाट पर भव्य देव दीपावली महोत्सव, कार्तिक स्नान व गुरु नानक देव जी प्रकाश पर्व।',
          descriptionEn: 'Varanasi Ganga Ghats festival of lights (Dev Deepawali), holy bath, and Guru Nanak Jayanti.',
          isGovernmentHoliday: true,
        });
      } else {
        const isRajPushkar = stateEn === 'Rajasthan';
        const isBiharSonepur = stateEn === 'Bihar';
        const isGujDevDiwali = stateEn === 'Gujarat';
        const isWbRash = stateEn === 'West Bengal';
        const isManipurRaas = stateEn === 'Manipur';
        festivals.push({
          id: 'kartika_purnima',
          nameOr: isRajPushkar
            ? 'କାର୍ତ୍ତିକ ପୂର୍ଣ୍ଣିମା, ପୁଷ୍କର ମେଳା ଓ ଗୁରୁ ନାନକ ଜୟନ୍ତୀ'
            : isBiharSonepur
            ? 'କାର୍ତ୍ତିକ ପୂର୍ଣ୍ଣିମା, ସୋନପୁର ମେଳା ଓ ଗୁରୁ ନାନକ ଜୟନ୍ତୀ'
            : isGujDevDiwali
            ? 'ଦେବ ଦୀପାବଳି ଓ କାର୍ତ୍ତିକ ପୂର୍ଣ୍ଣିମା'
            : isWbRash
            ? 'ରାସ ପୂର୍ଣ୍ଣିମା (ରାସ ଯାତ୍ରା) ଓ ଗୁରୁ ନାନକ ଜୟନ୍ତୀ'
            : isManipurRaas
            ? 'ମହା ରାସ ପୂର୍ଣ୍ଣିମା ଓ ଗୁରୁ ନାନକ ଜୟନ୍ତୀ'
            : 'କାର୍ତ୍ତିକ ପୂର୍ଣ୍ଣିମା ଓ ଗୁରୁ ନାନକ ଦେବ ଜୀ ଜୟନ୍ତୀ',
          nameHi: isRajPushkar
            ? 'कार्तिक पूर्णिमा, पुष्कर मेला एवं गुरु नानक जयंती'
            : isBiharSonepur
            ? 'कार्तिक पूर्णिमा, सोनपुर मेला एवं गुरु नानक जयंती'
            : isGujDevDiwali
            ? 'देव दीपावली एवं कार्तिक पूर्णिमा'
            : isWbRash
            ? 'रास पूर्णिमा (रास यात्रा) एवं गुरु नानक जयंती'
            : isManipurRaas
            ? 'महा रास पूर्णिमा एवं गुरु नानक जयंती'
            : 'कार्तिक पूर्णिमा एवं गुरु नानक देव जी जयंती',
          nameEn: isRajPushkar
            ? 'Kartika Purnima, Pushkar Mela & Guru Nanak Jayanti'
            : isBiharSonepur
            ? 'Kartika Purnima, Sonepur Mela & Guru Nanak Jayanti'
            : isGujDevDiwali
            ? 'Dev Diwali & Kartika Purnima'
            : isWbRash
            ? 'Rash Yatra (Raas Purnima) & Guru Nanak Jayanti'
            : isManipurRaas
            ? 'Maha Raas Purnima & Guru Nanak Jayanti'
            : 'Kartika Purnima & Guru Nanak Dev Ji Jayanti',
          type: 'major',
          descriptionOr: isRajPushkar
            ? 'ପୁଷ୍କର ବ୍ରହ୍ମା ତୀର୍ଥ ମହାସ୍ନାନ ଓ ପୁଷ୍କର ମେଳା, କାର୍ତ୍ତିକ ପୂର୍ଣ୍ଣିମା ଏବଂ ଗୁରୁ ନାନକ ଦେବ ଜୀ ଜୟନ୍ତୀ।'
            : isBiharSonepur
            ? 'ହରିହର କ୍ଷେତ୍ର ସୋନପୁର ମେଳା ଗଙ୍ଗା-ଗଣ୍ଡକୀ ସ୍ନାନ, କାର୍ତ୍ତିକ ପୂର୍ଣ୍ଣିମା ଓ ଗୁରୁ ନାନକ ଜୟନ୍ତୀ।'
            : isGujDevDiwali
            ? 'ଗୁଜରାଟରେ ପବିତ୍ର ଦେବ ଦୀପାବଳି, ଗିରନାର-ପାଲିଟାଣା ଯାତ୍ରା ଓ କାର୍ତ୍ତିକ ପୂର୍ଣ୍ଣିମା ସ୍ନାନ।'
            : isWbRash
            ? 'ନବଦ୍ୱୀପ, ଶାନ୍ତିପୁର ଓ କୁଚବିହାରର ଭବ୍ୟ ରାସ ଯାତ୍ରା, କାର୍ତ୍ତିକ ପୂର୍ଣ୍ଣିମା ସ୍ନାନ ଓ ଗୁରୁ ନାନକ ଦେବ ଜୀ ଜୟନ୍ତୀ।'
            : isManipurRaas
            ? 'ମଣିପୁରୀ ମହାରାସ ନୃତ୍ୟ ଓ କାର୍ତ୍ତିକ ପୂର୍ଣ୍ଣିମା।'
            : 'କାର୍ତ୍ତିକ ମାସର ପବିତ୍ର ପୂର୍ଣ୍ଣିମା, ତୀର୍ଥ ସ୍ନାନ ଓ ଗୁରୁ ନାନକ ଦେବ ଜୀଙ୍କ ପ୍ରକାଶ ପର୍ବ।',
          descriptionHi: isRajPushkar
            ? 'विश्वप्रसिद्ध पुष्कर मेला व सरोवर महास्नान, कार्तिक पूर्णिमा एवं गुरु नानक देव जी प्रकाश पर्व।'
            : isBiharSonepur
            ? 'हरिहर क्षेत्र विश्वप्रसिद्ध सोनपुर मेला महास्नान, कार्तिक पूर्णिमा एवं गुरु नानक देव जी जयंती।'
            : isGujDevDiwali
            ? 'गुजरात में पावन देव दीपावली, गिरनार-पालीताना परिक्रमा एवं कार्तिक पूर्णिमा स्नान।'
            : isWbRash
            ? 'नवद्वीप, शांतिपुर व कूचबिहार की भव्य रास यात्रा, कार्तिक पूर्णिमा स्नान एवं गुरु नानक देव जी जयंती।'
            : isManipurRaas
            ? 'श्रीगोविंदजी मंदिर का महारास एवं कार्तिक पूर्णिमा।'
            : 'कार्तिक पूर्णिमा पावन स्नान-दान एवं श्री गुरु नानक देव जी की जन्म जयंती।',
          descriptionEn: isRajPushkar
            ? 'Sacred Pushkar Mela Sarovar holy bath, Kartika Purnima, and Guru Nanak Dev Ji Jayanti.'
            : isBiharSonepur
            ? 'Historic Harihar Kshetra Sonepur Mela confluence bath, Kartika Purnima, and Guru Nanak Dev Ji Jayanti.'
            : isGujDevDiwali
            ? 'Dev Diwali, Girnar Lili Parikrama culmination, and Kartika Purnima in Gujarat.'
            : isWbRash
            ? 'Grand Rash Yatra of Nabadwip, Santipur & Cooch Behar alongside Kartika Purnima and Guru Nanak Jayanti.'
            : isManipurRaas
            ? 'Sacred Manipuri Maha Raas dance, and Kartika Purnima.'
            : 'Auspicious Kartika full moon sacred bath and Guru Nanak Dev Ji Jayanti.',
          isGovernmentHoliday: true,
        });
      }
    }
  }

  if (lunarMonthId === 'magha') {
    const prevCheckDayTithiShukla5 = isYesterdayPurvahnaPanchami;
    const isVasantToday =
      isShukla &&
      ((tithiPurvahna.isShukla && tithiPurvahna.tithiNumber === 5) ||
        (tithiNumber === 5 && !prevCheckDayTithiShukla5)) &&
      !prevCheckDayTithiShukla5;

    if (isVasantToday) {
      const isSouthNavaratriSaraswati = inStates(stateEn, [
        'Tamil Nadu',
        'Kerala',
        'Karnataka',
        'Andhra Pradesh',
        'Telangana',
        'Puducherry',
      ]);
      festivals.push({
        id: 'saraswati_puja',
        nameOr: isSouthNavaratriSaraswati ? 'ବସନ୍ତ ପଞ୍ଚମୀ (ଶ୍ରୀ ପଞ୍ଚମୀ)' : 'ବସନ୍ତ ପଞ୍ଚମୀ / ସରସ୍ୱତୀ ପୂଜା',
        nameHi: isSouthNavaratriSaraswati ? 'बसंत पंचमी (श्री पंचमी)' : 'बसंत पंचमी / सरस्वती पूजा',
        nameEn: isSouthNavaratriSaraswati ? 'Vasant Panchami (Sri Panchami)' : 'Vasant Panchami / Saraswati Puja',
        type: 'major',
        descriptionOr: isSouthNavaratriSaraswati
          ? 'ମାଘ ଶୁକ୍ଳ ପଞ୍ଚମୀ (ଶ୍ରୀ ପଞ୍ଚମୀ) — ବିଦ୍ୟାରମ୍ଭ ଓ ବସନ୍ତ ଋତୁର ପବିତ୍ର ଆଗମନ।'
          : 'ବିଦ୍ୟାଦାତ୍ରୀ ମା’ ସରସ୍ୱତୀଙ୍କ ପୂଜା ଓ ବସନ୍ତ ଋତୁର ସ୍ୱାଗତ ଉତ୍ସବ।',
        descriptionHi: isSouthNavaratriSaraswati
          ? 'माघ शुक्ल श्री पंचमी — अक्षरारंभ एवं वसंत ऋतु के आगमन का पावन पर्व।'
          : 'विद्या की अधिष्ठात्री माँ सरस्वती का पूजन एवं वसंत ऋतु का स्वागत पर्व।',
        descriptionEn: isSouthNavaratriSaraswati
          ? 'Auspicious Magha Shukla Sri Panchami marking Aksharabhyasam and arrival of spring.'
          : 'Spring festival dedicated to Goddess Saraswati, wisdom, and fine arts.',
        isGovernmentHoliday: inStates(stateEn, ['West Bengal', 'Tripura', 'Haryana', 'Punjab']),
      });
    }
    if (isShukla && isTithiToday(7)) {
      festivals.push({
        id: 'ratha_saptami',
        nameOr: 'ରଥ ସପ୍ତମୀ (ସୂର୍ଯ୍ୟ ଜୟନ୍ତୀ)',
        nameHi: 'रथ सप्तमी (सूर्य जयंती)',
        nameEn: 'Ratha Saptami (Surya Jayanti)',
        type: 'puja',
        descriptionOr: 'ଭଗବାନ ସୂର୍ଯ୍ୟଦେବଙ୍କ ପବିତ୍ର ରଥ ସପ୍ତମୀ ସ୍ନାନ ଓ ଅର୍ଘ୍ୟ ଦାନ।',
        descriptionHi: 'भगवान सूर्य देव के प्रकटोत्सव रथ सप्तमी पर प्रातः स्नान व अर्घ्य दान।',
        descriptionEn: 'Sacred Magha Shukla Saptami honoring Lord Surya turning northward.',
      });
    }
    if (isPurnimaToday()) {
      if (!inStates(stateEn, ['Tamil Nadu', 'Puducherry', 'Kerala'])) {
        const isNorthRavidasRegion = inStates(stateEn, [
          'Punjab',
          'Haryana',
          'Himachal Pradesh',
          'Chandigarh',
          'Delhi',
          'Uttar Pradesh',
          'Uttarakhand',
          'Rajasthan',
          'Madhya Pradesh',
          'Bihar',
          'Jharkhand',
          'Chhattisgarh',
          'Jammu and Kashmir',
        ]);
        festivals.push({
          id: 'magha_purnima',
          nameOr: isNorthRavidasRegion ? 'ମାଘୀ ପୂର୍ଣ୍ଣିମା ଓ ଗୁରୁ ରବିଦାସ ଜୟନ୍ତୀ' : 'ମାଘୀ ପୂର୍ଣ୍ଣିମା (ପବିତ୍ର ମାଘ ସ୍ନାନ)',
          nameHi: isNorthRavidasRegion ? 'माघी पूर्णिमा एवं संत रविदास जयंती' : 'माघी पूर्णिमा (माघ स्नान पर्व)',
          nameEn: isNorthRavidasRegion ? 'Magha Purnima & Guru Ravidas Jayanti' : 'Magha Purnima',
          type: 'major',
          descriptionOr: isNorthRavidasRegion
            ? 'ମାଘ ମାସର ପବିତ୍ର କଳ୍ପବାସ ସ୍ନାନ ସମାପ୍ତି ଓ ସନ୍ଥ ଶିରୋମଣି ରବିଦାସ ଜୟନ୍ତୀ।'
            : 'ମାଘ ମାସର ପବିତ୍ର ପୂର୍ଣ୍ଣିମା ନଦୀ-ତୀର୍ଥ ସ୍ନାନ ଓ ଦାନ-ପୁଣ୍ୟ ପର୍ବ।',
          descriptionHi: isNorthRavidasRegion
            ? 'माघ पूर्णिमा पावन त्रिवेणी-नदी स्नान एवं संत गुरु रविदास जी की जयंती।'
            : 'माघ मास की पावन पूर्णिमा — पवित्र नदी-तीर्थ स्नान एवं दान पर्व।',
          descriptionEn: isNorthRavidasRegion
            ? 'Auspicious Magha full moon holy bath and Saint Guru Ravidas Jayanti.'
            : 'Auspicious Magha full moon sacred river bath and charity observance.',
          isGovernmentHoliday: inStates(stateEn, ['Punjab', 'Haryana', 'Himachal Pradesh', 'Chandigarh']),
        });
      }
    }
  }

  if (lunarMonthId === 'phalguna') {
    if (isMahaShivaratriToday) {
      const isJKHerath = stateEn === 'Jammu and Kashmir';
      festivals.push({
        id: 'shiva_ratri',
        nameOr: isJKHerath ? 'ହେରାଥ (ମହାଶିବରାତ୍ରୀ)' : 'ମହାଶିବରାତ୍ରୀ',
        nameHi: isJKHerath ? 'हेराथ (कश्मीरी महाशिवरात्रि)' : 'महाशिवरात्रि',
        nameEn: isJKHerath ? 'Herath (Maha Shivaratri)' : 'Maha Shivaratri',
        type: 'major',
        descriptionOr: isJKHerath
          ? 'କାଶ୍ମୀରର ପବିତ୍ର ହେରାଥ (ହର-ରାତ୍ରୀ) ମହାଶିବରାତ୍ରୀ ପୂଜନ, ବାଟୁକ ଭୈରବ ଆରାଧନା ଓ ଜାଗରଣ।'
          : 'ଦେବାଧିଦେବ ମହାଦେବଙ୍କ ପବିତ୍ର ମହାଶିବରାତ୍ରୀ ବ୍ରତ, ରୁଦ୍ରାଭିଷେକ ଓ ନିଶୀଥ ଜାଗରଣ।',
        descriptionHi: isJKHerath
          ? 'कश्मीर का पावन हेराथ (हर-रात्रि) महाशिवरात्रि, वटुक भैरव पूजन एवं अखरोट प्रसाद परंपरा।'
          : 'देवाधिदेव महादेव की रात्रि — पावन उपवास, रुद्राभिषेक एवं चार प्रहर जागरण।',
        descriptionEn: isJKHerath
          ? 'Sacred Kashmiri Herath (Hara-Ratri / Maha Shivaratri) festival celebrated across Jammu and Kashmir.'
          : 'Sacred all-night vigil, Rudrabhishekam, and fast honoring Lord Shiva across India.',
        isGovernmentHoliday: true,
      });
    }
    if (isPurnimaToday() && inStates(stateEn, ['West Bengal', 'Assam', 'Tripura', 'Manipur'])) {
      const isManipurYaoshang = stateEn === 'Manipur';
      const isAssamDoul = stateEn === 'Assam';
      festivals.push({
        id: 'dol_jatra',
        nameOr: isManipurYaoshang
          ? 'ୟାଓଶାଙ୍ଗ ମହୋତ୍ସବ (ମଣିପୁର ଦୋଳ ଯାତ୍ରା ଓ ହୋଲି)'
          : isAssamDoul
          ? 'ଦୌଳ ଉତ୍ସବ / ଫାକୁୱା (ଦୋଳ ଯାତ୍ରା ଓ ହୋଲି)'
          : 'ଦୋଳ ଯାତ୍ରା (ବସନ୍ତ ଉତ୍ସବ)',
        nameHi: isManipurYaoshang
          ? 'याओशांग महोत्सव (मणिपुर डोल जात्रा एवं होली)'
          : isAssamDoul
          ? 'दौल उत्सव / फाकुवा (डोल जात्रा एवं होली)'
          : 'डोल जात्रा (वसंत उत्सव)',
        nameEn: isManipurYaoshang
          ? 'Yaoshang (Manipur Dol Jatra & Holi)'
          : isAssamDoul
          ? 'Doul Utsav / Phakuwa (Dol Jatra & Holi)'
          : 'Dol Jatra (Basanta Utsav)',
        type: 'major',
        descriptionOr: isManipurYaoshang
          ? 'ମଣିପୁରର ୫-ଦିନିଆ ପ୍ରମୁଖ ବସନ୍ତ ଉତ୍ସବ ୟାଓଶାଙ୍ଗ, ଥାବାଲ ଚୋଙ୍ଗବା ନୃତ୍ୟ ଓ ଦୋଳ ଯାତ୍ରା (ସରକାରୀ ଛୁଟି)।'
          : isAssamDoul
          ? 'ଆସାମର ବରପେଟା ସତ୍ର ପ୍ରସିଦ୍ଧ ଦୌଳ ମହୋତ୍ସବ, ଫାକୁୱା ଓ ରଙ୍ଗ ଉତ୍ସବ।'
          : 'ବଙ୍ଗଳା-ତ୍ରିପୁରା ଦୋଳ ଯାତ୍ରା, ଶାନ୍ତିନିକେତନ ବସନ୍ତ ଉତ୍ସବ ଓ ଫଗୁ ଖେଳ।',
        descriptionHi: isManipurYaoshang
          ? 'मणिपुर का पांच दिवसीय प्रमुख वसंत उत्सव याओशांग, थाबल चोंगबा नृत्य एवं डोल जात्रा (राजकीय अवकाश)।'
          : isAssamDoul
          ? 'असम के बरपेटा सत्र का प्रसिद्ध दौल महोत्सव, फाकुवा एवं रंगोत्सव।'
          : 'डोल यात्रा, शांतिनिकेतन वसंत उत्सव एवं अबीर-गुलाल का पर्व।',
        descriptionEn: isManipurYaoshang
          ? 'Premier 5-day Manipuri spring festival Yaoshang featuring Thabal Chongba dance and colors (Official State Holiday).'
          : isAssamDoul
          ? 'Celebrated Barpeta Satra Doul Mahotsav and Phakuwa spring color festival of Assam.'
          : 'Spring festival of colors celebrated as Dol Jatra and Basanta Utsav.',
        isGovernmentHoliday: true,
      });
    }
  }

  // Holika Dahan (the bonfire) and Holi (colours, the next day) are two days.
  if (!inStates(stateEn, ['Assam', 'Manipur'])) {
    const holiDay = ctx.holiDayOf?.(holiModeOf(stateEn, ctx.localYear)) ?? null;
    if (holiDay === 'dahan' && !inStates(stateEn, ['West Bengal', 'Tripura'])) {
      festivals.push({
        id: 'holika_dahan',
        nameOr: 'ହୋଲିକା ଦହନ',
        nameHi: 'होलिका दहन',
        nameEn: 'Holika Dahan',
        type: 'major',
        descriptionOr: 'ଫାଲ୍ଗୁନ ପୂର୍ଣ୍ଣିମା ସନ୍ଧ୍ୟାରେ ଭକ୍ତ ପ୍ରହ୍ଲାଦଙ୍କ ସ୍ମୃତିରେ ହୋଲିକା ଅଗ୍ନି। ରଙ୍ଗ ଖେଳ ପରଦିନ।',
        descriptionHi: 'फाल्गुन पूर्णिमा की शाम भक्त प्रह्लाद की स्मृति में होलिका की अग्नि। रंग अगले दिन खेला जाता है।',
        descriptionEn: 'Bonfire on the evening of Phalguna Purnima in memory of Prahlada. Colours are played the next day.',
        isGovernmentHoliday: inStates(stateEn, ['Delhi', 'Chandigarh', 'Chhattisgarh', 'Jharkhand', 'Bihar', 'Uttar Pradesh', 'Rajasthan', 'Gujarat', 'Karnataka']),
      });
    }
    if (holiDay === 'colours' && !inStates(stateEn, ['Gujarat', 'Dadra and Nagar Haveli and Daman and Diu'])) { // Dhuleti there
      const isGoaShigmo = stateEn === 'Goa';
      festivals.push({
        id: 'holi',
        nameOr: isGoaShigmo ? 'ଶିଗମୋ ମହୋତ୍ସବ (ହୋଲି)' : 'ହୋଲି (ରଙ୍ଗ ଉତ୍ସବ)',
        nameHi: isGoaShigmo ? 'शिगमो महोत्सव (होली)' : 'होली (रंगोत्सव, धुलेंडी)',
        nameEn: isGoaShigmo ? 'Shigmo (Holi Festival)' : 'Holi (Festival of Colors)',
        type: 'major',
        descriptionOr: isGoaShigmo
          ? 'ଗୋଆର ପାରମ୍ପରିକ ବସନ୍ତ ଓ ରଙ୍ଗ ଶୋଭାଯାତ୍ରା ମହୋତ୍ସବ ଶିଗମୋ ଓ ହୋଲି।'
          : 'ହୋଲିକା ଦହନର ପରଦିନ ରଙ୍ଗ ଓ ଅବିରର ପର୍ବ ହୋଲି।',
        descriptionHi: isGoaShigmo
          ? 'गोवा का पारंपरिक वसंत उत्सव शिगमो महोत्सव एवं होली पर्व।'
          : 'होलिका दहन के अगले दिन रंग व अबीर-गुलाल का पर्व होली।',
        descriptionEn: isGoaShigmo
          ? 'Traditional Goan spring festival Shigmo celebrated alongside Holi festivities.'
          : 'The festival of colours, played on the day after Holika Dahan.',
        isGovernmentHoliday: !inStates(stateEn, ['Tamil Nadu', 'Kerala', 'Puducherry', 'Sikkim', 'Karnataka']),
      });
    }
  }

  if (lunarMonthId === 'chaitra') {
    if (isShuklaPratipadaToday) {
      if (inStates(stateEn, ['Maharashtra', 'Goa', 'Dadra and Nagar Haveli and Daman and Diu'])) {
        festivals.push({
          id: 'gudi_padwa',
          nameOr: 'ଗୁଡ଼ି ପଡ଼ୱା (ମରାଠୀ ନବବର୍ଷ)',
          nameHi: 'गुड़ी पड़वा (मराठी हिंदू नववर्ष)',
          nameEn: 'Gudi Padwa (Marathi New Year)',
          type: 'major',
          descriptionOr: 'ଶାଳିବାହନ ଶକାବ୍ଦର ଚୈତ୍ର ଶୁକ୍ଳ ପ୍ରତିପଦା ନବବର୍ଷ ଓ ବିଜୟର ପ୍ରତୀକ ଗୁଡ଼ି ସ୍ଥାପନା।',
          descriptionHi: 'महाराष्ट्र व गोवा का पारंपरिक हिंदू नववर्ष — घर के आँगन में मंगल गुड़ी व नीम-गुड़।',
          descriptionEn: 'Maharashtrian & Konkani lunar New Year celebrated by raising the auspicious Gudi banner.',
          isGovernmentHoliday: true,
        });
      } else if (inStates(stateEn, ['Karnataka', 'Andhra Pradesh', 'Telangana'])) {
        festivals.push({
          id: 'ugadi',
          nameOr: 'ଉଗାଦି / ଯୁଗାଦି (ତେଲୁଗୁ ଓ କନ୍ନଡ଼ ନବବର୍ଷ)',
          nameHi: 'उगादि / युगादि (तेलुगु व कन्नड़ नववर्ष)',
          nameEn: 'Ugadi (Telugu & Kannada New Year)',
          type: 'major',
          descriptionOr: 'ଚୈତ୍ର ଶୁକ୍ଳ ପ୍ରତିପଦା ନୂତନ ବର୍ଷାରମ୍ଭ, ଉଗାଦି ପଚଡ଼ି ଓ ପଞ୍ଚାଙ୍ଗ ଶ୍ରବଣ।',
          descriptionHi: 'आंध्र, तेलंगाना व कर्नाटक का पारंपरिक चंद्र नववर्ष — उगादि पचड़ी व पंचांग श्रवण।',
          descriptionEn: 'Traditional lunar New Year of Andhra, Telangana & Karnataka marked by Ugadi Pachadi & Panchanga Sravanam.',
          isGovernmentHoliday: true,
        });
      } else if (stateEn === 'Manipur') {
        festivals.push({
          id: 'cheiraoba',
          nameOr: 'ସାଜିବୁ ଚେରୌବା (ମଣିପୁରୀ ନବବର୍ଷ)',
          nameHi: 'साजिबू चेराओबा (मणिपुरी नववर्ष)',
          nameEn: 'Sajibu Nongma Panba (Cheiraoba)',
          type: 'major',
          descriptionOr: 'ମଣିପୁରର ପାରମ୍ପରିକ ଚନ୍ଦ୍ର ନବବର୍ଷ ପର୍ବ ସାଜିବୁ ଚେରୌବା।',
          descriptionHi: 'मणिपुर का पारंपरिक चंद्र नववर्ष पर्व साजिबू चेराओबा।',
          descriptionEn: 'Traditional Manipuri Lunar New Year celebrated across Manipur.',
          isGovernmentHoliday: true,
        });
      } else if (stateEn === 'Jammu and Kashmir') {
        festivals.push({
          id: 'navreh',
          nameOr: 'ନବରେହ (କାଶ୍ମୀରୀ ନବବର୍ଷ) ଓ ଚୈତ୍ର ନବରାତ୍ରୀ',
          nameHi: 'नवरेह (कश्मीरी नववर्ष) एवं चैत्र नवरात्रि',
          nameEn: 'Navreh (Kashmiri New Year) & Chaitra Navratri',
          type: 'major',
          descriptionOr: 'କାଶ୍ମୀରର ପାରମ୍ପରିକ ନବବର୍ଷ ନବରେହ ଓ ଚୈତ୍ର ନବରାତ୍ରୀ ଆରମ୍ଭ।',
          descriptionHi: 'कश्मीर का पारंपरिक नववर्ष नवरेह एवं चैत्र नवरात्रि घटस्थापना।',
          descriptionEn: 'Traditional Kashmiri Lunar New Year (Navreh) & start of Chaitra Navratri.',
          isGovernmentHoliday: true,
        });
      } else {
        const isVikramSamvatBelt = inStates(stateEn, [
          'Uttar Pradesh',
          'Uttarakhand',
          'Rajasthan',
          'Madhya Pradesh',
          'Chhattisgarh',
          'Bihar',
          'Jharkhand',
          'Haryana',
          'Delhi',
          'Himachal Pradesh',
          'Chandigarh',
          'Gujarat',
        ]);
        festivals.push({
          id: 'chaitra_navratri',
          nameOr: isVikramSamvatBelt
            ? 'ଚୈତ୍ର ନବରାତ୍ରୀ ଓ ବିକ୍ରମ ସମ୍ବତ୍ ନବବର୍ଷ'
            : 'ଚୈତ୍ର ଶୁକ୍ଳ ପ୍ରତିପଦା (ବାସନ୍ତୀ ନବରାତ୍ରୀ ଆରମ୍ଭ)',
          nameHi: isVikramSamvatBelt
            ? 'चैत्र नवरात्रि घटस्थापना एवं विक्रम संवत् नववर्ष'
            : 'चैत्र शुक्ल प्रतिपदा (वासंतिक नवरात्रि प्रारंभ)',
          nameEn: isVikramSamvatBelt
            ? 'Chaitra Navratri & Vikram Samvat New Year'
            : 'Chaitra Shukla Pratipada (Vasanta Navratri)',
          type: isVikramSamvatBelt ? 'major' : 'puja',
          descriptionOr: isVikramSamvatBelt
            ? 'ଚୈତ୍ର ବାସନ୍ତୀ ନବରାତ୍ରୀ କଳସ ସ୍ଥାପନା ଓ ହିନ୍ଦୁ ବିକ୍ରମ ସମ୍ବତ୍ ନବବର୍ଷ ପ୍ରାରମ୍ଭ।'
            : 'ଚୈତ୍ର ଶୁକ୍ଳ ପ୍ରତିପଦା ବାସନ୍ତୀ ନବରାତ୍ରୀ ଶୁଭାରମ୍ଭ।',
          descriptionHi: isVikramSamvatBelt
            ? 'हिंदू विक्रम संवत् नववर्ष प्रारंभ, चैत्र नवरात्रि कलश स्थापना।'
            : 'चैत्र शुक्ल प्रतिपदा एवं वासंतिक नवरात्रि का पावन शुभारंभ।',
          descriptionEn: isVikramSamvatBelt
            ? 'Vikram Samvat New Year commencement and Day 1 of Chaitra (Basanti) Navratri.'
            : 'First day of Chaitra Shukla Paksha marking Vasanta Navratri.',
          isGovernmentHoliday: inStates(stateEn, ['Uttar Pradesh', 'Rajasthan', 'Madhya Pradesh', 'Gujarat']),
        });
      }
    }
    if (inStates(stateEn, ['Rajasthan', 'Madhya Pradesh']) && isShukla && isTithiToday(3)) {
      festivals.push({
        id: 'gangaur',
        nameOr: 'ଗଣଗୌର ମହୋତ୍ସବ (ରାଜସ୍ଥାନ)',
        nameHi: 'गणगौर महापर्व (गौरी तृतीया)',
        nameEn: 'Gangaur Festival',
        type: 'major',
        descriptionOr: 'ରାଜସ୍ଥାନ ଓ ମାଲୱାର ପ୍ରମୁଖ ଶିବ-ଗୌରୀ ପୂଜନ ଓ ଗଣଗୌର ଶୋଭାଯାତ୍ରା।',
        descriptionHi: 'राजस्थान व मध्य प्रदेश में ईसर-गौरी (शिव-पार्वती) आराधना का प्रमुख गणगौर पर्व।',
        descriptionEn: 'Vibrant Rajasthan & MP celebration honoring Goddess Gauri & Lord Shiva.',
      });
    }
    if (ctx.isChetiChandToday && inStates(stateEn, ['Gujarat', 'Maharashtra', 'Rajasthan', 'Madhya Pradesh', 'Chhattisgarh', 'Uttar Pradesh', 'Uttarakhand', 'Delhi'])) {
      festivals.push({
        id: 'cheti_chand',
        nameOr: 'ଚେଟି ଚାନ୍ଦ (ଝୁଲେଲାଲ ଜୟନ୍ତୀ)',
        nameHi: 'चेटी चंड (झूलेलाल जयंती)',
        nameEn: 'Cheti Chand (Jhulelal Jayanti)',
        type: 'major',
        descriptionOr: 'ସିନ୍ଧୀ ସମାଜର ନବବର୍ଷ ଓ ଭଗବାନ ଝୁଲେଲାଲଙ୍କ ଜନ୍ମୋତ୍ସବ।',
        descriptionHi: 'सिंधी समाज का नववर्ष एवं भगवान झूलेलाल का जन्मोत्सव।',
        descriptionEn: 'New Year of the Sindhi community and the birthday of Lord Jhulelal.',
        isGovernmentHoliday: inStates(stateEn, ['Rajasthan', 'Madhya Pradesh', 'Chhattisgarh']),
      });
    }
    if (isRamaNavamiToday) {
      festivals.push({
        id: 'rama_navami',
        nameOr: 'ଶ୍ରୀ ରାମ ନବମୀ',
        nameHi: 'श्री राम नवमी',
        nameEn: 'Sri Rama Navami',
        type: 'major',
        descriptionOr: 'ମର୍ଯ୍ୟାଦା ପୁରୁଷୋତ୍ତମ ପ୍ରଭୁ ଶ୍ରୀରାମଚନ୍ଦ୍ରଙ୍କ ପବିତ୍ର ଜନ୍ମୋତ୍ସବ।',
        descriptionHi: 'मर्यादा पुरुषोत्तम भगवान श्रीरामचंद्र का पावन प्राकट्योत्सव।',
        descriptionEn: 'Auspicious birth celebration of Lord Sri Rama.',
        isGovernmentHoliday: !inStates(stateEn, ['Assam', 'Kerala', 'Manipur', 'Meghalaya', 'Nagaland', 'Tamil Nadu', 'Tripura']),
      });
    }
    if (ctx.isMahavirJayantiToday ?? (isShukla && isTithiToday(13))) {
      festivals.push({
        id: 'mahavir_jayanti',
        nameOr: 'ଶ୍ରୀ ମହାବୀର ଜୟନ୍ତୀ',
        nameHi: 'श्री महावीर जयंती',
        nameEn: 'Mahavir Jayanti',
        type: 'major',
        descriptionOr: 'ଜୈନ ଧର୍ମର ୨୪ତମ ତୀର୍ଥଙ୍କର ଭଗବାନ ମହାବୀର ସ୍ୱାମୀଙ୍କ ପବିତ୍ର ଜନ୍ମ କଲ୍ୟାଣକ ମହୋତ୍ସବ (ସରକାରୀ ଓ ବ୍ୟାଙ୍କ ଛୁଟି)।',
        descriptionHi: 'जैन धर्म के 24वें तीर्थंकर भगवान महावीर स्वामी का पावन जन्म कल्याणक महोत्सव (राजकीय एवं बैंक अवकाश)।',
        descriptionEn: 'Sacred birth anniversary of 24th Jain Tirthankara Lord Mahavira.',
        isGovernmentHoliday: inStates(stateEn, [
          'Rajasthan',
          'Uttar Pradesh',
          'Madhya Pradesh',
          'Bihar',
          'Jharkhand',
          'Chhattisgarh',
          'Delhi',
          'Haryana',
          'Punjab',
          'Chandigarh',
          'Uttarakhand',
          'Himachal Pradesh',
          'Gujarat',
          'Maharashtra',
          'Karnataka',
          'Tamil Nadu',
          'Telangana',
          'Andhra Pradesh',
          'West Bengal',
          'Dadra and Nagar Haveli and Daman and Diu',
        ]),
      });
    }
    if (isPurnimaToday()) {
      festivals.push({
        id: 'hanuman_jayanti',
        nameOr: 'ଶ୍ରୀ ହନୁମାନ ଜୟନ୍ତୀ (ଚୈତ୍ର ପୂର୍ଣ୍ଣିମା)',
        nameHi: 'श्री हनुमान जयंती (चैत्र पूर्णिमा)',
        nameEn: 'Hanuman Jayanti (Chaitra Purnima)',
        type: 'major',
        descriptionOr: 'ସଙ୍କଟମୋଚନ ଶ୍ରୀ ହନୁମାନଜୀଙ୍କ ପବିତ୍ର ଜୟନ୍ତୀ।',
        descriptionHi: 'संकटमोचन श्री हनुमान जी का पावन जन्मोत्सव व सुंदरकांड पाठ।',
        descriptionEn: 'Sacred Chaitra Purnima celebration of Lord Hanuman Jayanti.',
      });
    }
  }
  } // end Nija (non-Adhika) lunar festival block

  // 4. Verified Fixed-Date Indian National & Official State Days
  const addFixed = (
    m: number,
    d: number,
    id: string,
    nameOr: string,
    nameHi: string,
    nameEn: string,
    descOr: string,
    descHi: string,
    descEn: string,
    govt: boolean
  ) => {
    if (localMonth === m && localDay === d) {
      festivals.push({
        id,
        nameOr,
        nameHi,
        nameEn,
        type: 'holiday',
        descriptionOr: descOr,
        descriptionHi: descHi,
        descriptionEn: descEn,
        isGovernmentHoliday: govt,
      });
    }
  };

  // National Common Dates (All non-Odisha states)
  addFixed(0, 1, 'new_year_day', 'ଇଂରାଜୀ ନବବର୍ଷ', 'नव वर्ष दिवस', "New Year's Day", 'ଖ୍ରୀଷ୍ଟୀୟ ନବବର୍ଷ ଅଭିନନ୍ଦନ।', 'अंग्रेज़ी नव वर्ष की शुभकामनाएँ।', 'Gregorian New Year Day.', false);
  addFixed(0, 12, 'vivekananda_jayanti', 'ସ୍ୱାମୀ ବିବେକାନନ୍ଦ ଜୟନ୍ତୀ (ଜାତୀୟ ଯୁବ ଦିବସ)', 'स्वामी विवेकानंद जयंती (राष्ट्रीय युवा दिवस)', 'Swami Vivekananda Jayanti (National Youth Day)', 'ସ୍ୱାମୀ ବିବେକାନନ୍ଦଙ୍କ ଜନ୍ମ ଜୟନ୍ତୀ ଓ ଜାତୀୟ ଯୁବ ଦିବସ।', 'स्वामी विवेकानंद जयंती एवं राष्ट्रीय युवा दिवस।', 'Birth anniversary of Swami Vivekananda, National Youth Day.', false);
  addFixed(0, 23, 'netaji_jayanti', 'ନେତାଜୀ ସୁଭାଷ ଚନ୍ଦ୍ର ବୋଷ ଜୟନ୍ତୀ (ପରାକ୍ରମ ଦିବସ)', 'नेताजी सुभाष चंद्र बोस जयंती (पराक्रम दिवस)', 'Netaji Subhas Chandra Bose Jayanti (Parakram Diwas)', 'ମହାନ ସ୍ୱାଧୀନତା ସଂଗ୍ରାମୀ ନେତାଜୀ ସୁଭାଷ ଚନ୍ଦ୍ର ବୋଷଙ୍କ ଜୟନ୍ତୀ।', 'महान स्वतंत्रता सेनानी नेताजी सुभाष चंद्र बोस की जन्म जयंती (पराक्रम दिवस)।', 'Birth anniversary of Netaji Subhas Chandra Bose, Parakram Diwas.', inStates(stateEn, ['West Bengal', 'Tripura', 'Assam']));
  addFixed(0, 26, 'republic_day', 'ସାଧାରଣତନ୍ତ୍ର ଦିବସ (ଜାତୀୟ ଛୁଟି)', 'गणतंत्र दिवस (राष्ट्रीय अवकाश)', 'Republic Day of India', 'ଭାରତର ପବିତ୍ର ସାଧାରଣତନ୍ତ୍ର ଦିବସ — ଜାତୀୟ ଓ ବ୍ୟାଙ୍କ ଛୁଟି।', 'भारत का गणतंत्र दिवस — राष्ट्रीय एवं बैंक अवकाश।', 'Republic Day of India — Gazetted National & Bank Holiday.', true);
  addFixed(2, 8, 'womens_day', 'ଆନ୍ତର୍ଜାତୀୟ ମହିଳା ଦିବସ', 'अंतर्राष्ट्रीय महिला दिवस', "International Women's Day", 'ନାରୀ ଶକ୍ତି ସମ୍ମାନ ଓ ଆନ୍ତର୍ଜାତୀୟ ମହିଳା ଦିବସ।', 'नारी शक्ति सम्मान एवं अंतर्राष्ट्रीय महिला दिवस।', "Global celebration of women's achievements.", false);
  addFixed(2, 23, 'shaheed_diwas', 'ଶହୀଦ ଦିବସ (ଭଗତ ସିଂହ, ରାଜଗୁରୁ, ସୁଖଦେବ)', 'शहीद दिवस (भगत सिंह, राजगुरु, सुखदेव)', "Shaheed Diwas (Martyrs' Day)", 'ଅମର ବୀର ଭଗତ ସିଂହ, ରାଜଗୁରୁ ଓ ସୁଖଦେବଙ୍କ ବଳିଦାନ ସ୍ମରଣ।', 'अमर शहीद भगत सिंह, राजगुरु व सुखदेव का बलिदान दिवस।', 'Tribute to Shaheed Bhagat Singh, Rajguru & Sukhdev.', inStates(stateEn, ['Punjab', 'Haryana']));

  if (localMonth === 3 && localDay === 1) {
    isApr1BankClosing = true;
    addFixed(3, 1, 'rbi_annual_closing', 'ବ୍ୟାଙ୍କ ବାର୍ଷିକ ହିସାବ ବନ୍ଦ ଦିବସ', 'वार्षिक बैंक खाता बंदी दिवस', 'Annual Bank Accounts Closing (RBI)', '୧ ଏପ୍ରିଲ ସର୍ବଭାରତୀୟ ରିଜର୍ଭ ବ୍ୟାଙ୍କ ବାର୍ଷିକ ହିସାବ ବନ୍ଦ ଦିବସ (ଜନସାଧାରଣ ବ୍ୟାଙ୍କିଂ ବନ୍ଦ)।', '1 अप्रैल अखिल भारतीय आरबीआई वार्षिक बैंक लेखा बंदी दिवस (बैंक अवकाश)।', 'All-India RBI Annual Closing of Bank Accounts (Public banking closed; commercial offices open).', false);
  }

  addFixed(3, 14, 'ambedkar_jayanti', 'ଡଃ ବି.ଆର୍. ଆମ୍ବେଦକର ଜୟନ୍ତୀ', 'डॉ. भीमराव आंबेडकर जयंती', 'Dr. B.R. Ambedkar Jayanti', 'ଭାରତୀୟ ସମ୍ବିଧାନ ପ୍ରଣେତା ବାବାସାହେବ ଡଃ ଆମ୍ବେଦକରଙ୍କ ଜୟନ୍ତୀ।', 'संविधान निर्माता बाबासाहेब डॉ. आंबेडकर की जन्म जयंती।', 'Birth anniversary of Dr. B.R. Ambedkar.', !inStates(stateEn, ['Lakshadweep', 'Meghalaya', 'Mizoram', 'Nagaland']));
  addFixed(5, 21, 'yoga_day', 'ଆନ୍ତର୍ଜାତୀୟ ଯୋଗ ଦିବସ', 'अंतर्राष्ट्रीय योग दिवस', 'International Day of Yoga', 'ଭାରତର ପ୍ରାଚୀନ ଯୋଗ ପରମ୍ପରାର ବିଶ୍ୱବ୍ୟାପୀ ଉତ୍ସବ।', 'भारत की प्राचीन योग परंपरा का विश्वव्यापी उत्सव।', 'Annual celebration of ancient Indian Yoga heritage.', false);
  addFixed(7, 15, 'independence_day', 'ସ୍ୱାଧୀନତା ଦିବସ (ଜାତୀୟ ଛୁଟି)', 'स्वतंत्रता दिवस (राष्ट्रीय अवकाश)', 'Independence Day of India', 'ଭାରତର ସ୍ୱାଧୀନତା ଦିବସ — ଜାତୀୟ ଓ ବ୍ୟାଙ୍କ ଛୁଟି।', 'भारत का स्वतंत्रता दिवस — राष्ट्रीय एवं बैंक अवकाश।', 'Independence Day of India — Gazetted National & Bank Holiday.', true);
  addFixed(8, 5, 'teachers_day', 'ଗୁରୁ ଦିବସ (ଡଃ ରାଧାକୃଷ୍ଣନ ଜୟନ୍ତୀ)', 'शिक्षक दिवस (डॉ. सर्वपल्ली राधाकृष्णन जयंती)', "Teachers' Day (Dr. S. Radhakrishnan Jayanti)", 'ଡଃ ସର୍ବପଲ୍ଲୀ ରାଧାକୃଷ୍ଣନଙ୍କ ଜୟନ୍ତୀ ଓ ଶିକ୍ଷକ ଦିବସ।', 'डॉ. सर्वपल्ली राधाकृष्णन की जयंती एवं शिक्षक दिवस।', "Teachers' Day commemorating Dr. Sarvepalli Radhakrishnan.", false);
  addFixed(9, 2, 'gandhi_jayanti', 'ଗାନ୍ଧୀ ଓ ଶାସ୍ତ୍ରୀ ଜୟନ୍ତୀ', 'महात्मा गांधी एवं लाल बहादुर शास्त्री जयंती', 'Mahatma Gandhi & Lal Bahadur Shastri Jayanti', 'ମହାତ୍ମା ଗାନ୍ଧୀ ଓ ଲାଲ୍ ବାହାଦୁର ଶାସ୍ତ୍ରୀଙ୍କ ଜୟନ୍ତୀ — ଜାତୀୟ ଓ ବ୍ୟାଙ୍କ ଛୁଟି।', 'महात्मा गांधी व लाल बहादुर शास्त्री जयंती — राष्ट्रीय एवं बैंक अवकाश।', 'National & Bank Holiday honoring Mahatma Gandhi & Lal Bahadur Shastri.', true);
  addFixed(9, 31, 'patel_jayanti', 'ରାଷ୍ଟ୍ରୀୟ ଏକତା ଦିବସ (ସର୍ଦ୍ଦାର ପଟେଲ ଜୟନ୍ତୀ)', 'राष्ट्रीय एकता दिवस (सरदार पटेल जयंती)', 'National Unity Day (Sardar Patel Jayanti)', 'ଲୌହମାନବ ସର୍ଦ୍ଦାର ବଲ୍ଲଭଭାଇ ପଟେଲଙ୍କ ଜୟନ୍ତୀ।', 'लौहपुरुष सरदार वल्लभभाई पटेल जयंती एवं राष्ट्रीय एकता दिवस।', 'Rashtriya Ekta Diwas honoring Sardar Vallabhbhai Patel.', stateEn === 'Gujarat');
  addFixed(10, 14, 'nehru_jayanti', 'ଶିଶୁ ଦିବସ ଓ ପଣ୍ଡିତ ଜବାହରଲାଲ ନେହେରୁ ଜୟନ୍ତୀ', 'बाल दिवस एवं पं. जवाहरलाल नेहरू जयंती', "Children's Day & Pt. Jawaharlal Nehru Jayanti", 'ପଣ୍ଡିତ ଜବାହରଲାଲ ନେହେରୁଙ୍କ ଜୟନ୍ତୀ ଓ ଶିଶୁ ଦିବସ।', 'पं. जवाहरलाल नेहरू जयंती एवं राष्ट्रीय बाल दिवस।', "Children's Day celebrating Pt. Jawaharlal Nehru.", false);
  addFixed(10, 26, 'constitution_day', 'ଭାରତୀୟ ସମ୍ବିଧାନ ଦିବସ', 'भारतीय संविधान दिवस', 'Constitution Day of India', '୨୬ ନଭେମ୍ବର ୧୯୪୯ ଭାରତୀୟ ସମ୍ବିଧାନ ଗୃହୀତ ଦିବସ।', '26 नवंबर 1949 भारतीय संविधान अंगीकरण दिवस।', 'Samvidhan Diwas commemorating the adoption of the Constitution of India.', false);
  addFixed(11, 25, 'christmas_day', 'ବଡ଼ଦିନ (ଖ୍ରୀଷ୍ଟମାସ)', 'क्रिसमस (बड़ा दिन)', 'Christmas Day', 'ଖ୍ରୀଷ୍ଟମାସ — ସରକାରୀ ଓ ବ୍ୟାଙ୍କ ଛୁଟି।', 'क्रिसमस दिवस — राष्ट्रीय एवं बैंक अवकाश।', 'Christmas Day — Gazetted Government & Bank Holiday.', true);

  // Days of the states' own 2026 holiday lists that fall on a fixed date
  if (stateEn === 'Punjab') {
    addFixed(3, 8, 'guru_nabha_dass_jayanti', 'ଗୁରୁ ନାଭା ଦାସ ଜୟନ୍ତୀ', 'गुरु नाभा दास जयंती', 'Guru Nabha Dass Jayanti', 'ଭକ୍ତମାଳ ରଚୟିତା ସନ୍ଥ ଗୁରୁ ନାଭା ଦାସଙ୍କ ଜୟନ୍ତୀ।', 'भक्तमाल के रचयिता संत गुरु नाभा दास की जयंती।', 'Birthday of the saint Guru Nabha Dass, author of the Bhaktamal.', true);
  }
  if (stateEn === 'Mizoram') {
    addFixed(6, 6, 'mhip_day', 'ଏମଏଚଆଇପି ଦିବସ', 'एमएचआईपी दिवस', 'MHIP Day', 'ମିଜୋ ମହିଳା ସଙ୍ଗଠନ ଏମଏଚଆଇପିର ଦିବସ।', 'मिजो महिला संगठन एमएचआईपी का दिवस।', 'Day of the Mizo women’s organisation MHIP.', true);
  }
  if (stateEn === 'Meghalaya') {
    addFixed(5, 22, 'thomas_jones_day', 'ରେଭରେଣ୍ଡ ଥମାସ୍ ଜୋନ୍ସ ଦିବସ', 'रेवरेंड थॉमस जोन्स दिवस', 'Rev. Thomas Jones Day', 'ଖାସୀ ଲିପିର ଜନକ ଥମାସ୍ ଜୋନ୍ସଙ୍କ ସ୍ମୃତି ଦିବସ।', 'खासी लिपि के जनक थॉमस जोन्स की स्मृति।', 'In memory of Thomas Jones, who gave the Khasi language its script.', true);
  }
  if (stateEn === 'Manipur') {
    addFixed(10, 1, 'kut_festival', 'କୁଟ ଉତ୍ସବ', 'कुट उत्सव', 'Kut Festival', 'ମଣିପୁରର କୁକି-ଚିନ-ମିଜୋ ସମୁଦାୟର ଫସଲ ଉତ୍ସବ।', 'मणिपुर के कुकी-चिन-मिजो समुदायों का फसल उत्सव।', 'Harvest festival of the Kuki-Chin-Mizo communities of Manipur.', true);
  }
  if (inStates(stateEn, ['Chhattisgarh', 'Rajasthan', 'Jharkhand', 'Madhya Pradesh'])) {
    addFixed(7, 9, 'world_tribal_day', 'ବିଶ୍ୱ ଆଦିବାସୀ ଦିବସ', 'विश्व आदिवासी दिवस', 'World Tribal Day', 'ଆଦିବାସୀ ସମାଜର ସଂସ୍କୃତି ଓ ଅଧିକାରର ଦିବସ।', 'आदिवासी समाज की संस्कृति व अधिकारों का दिवस।', 'International Day of the World’s Indigenous Peoples.', inStates(stateEn, ['Chhattisgarh', 'Rajasthan', 'Jharkhand']));
  }
  if (inStates(stateEn, ['Bihar', 'Jharkhand', 'Uttar Pradesh', 'Madhya Pradesh', 'Uttarakhand', 'Himachal Pradesh', 'Delhi', 'Karnataka'])) {
    addFixed(8, 17, 'vishwakarma_puja', 'ବିଶ୍ୱକର୍ମା ପୂଜା', 'विश्वकर्मा पूजा', 'Vishwakarma Puja', 'ଦେବଶିଳ୍ପୀ ବିଶ୍ୱକର୍ମାଙ୍କ ପୂଜା; ଯନ୍ତ୍ରପାତି ଓ କାରଖାନାର ପୂଜା।', 'देवशिल्पी विश्वकर्मा की पूजा; औज़ारों व कारखानों का पूजन।', 'Worship of the divine architect Vishwakarma, and of tools and workshops.', false);
  }

  // State-Specific Official Foundation & Historical Dates (zero cross-state mixing!)
  if (inStates(stateEn, ['Punjab', 'Haryana', 'Chandigarh', 'Himachal Pradesh', 'Delhi', 'Jammu and Kashmir'])) {
    addFixed(0, 13, 'lohri', 'ଲୋହରୀ ମହୋତ୍ସବ', 'लोहड़ी महापर्व', 'Lohri Festival', 'ଉତ୍ତର ଭାରତର ପ୍ରସିଦ୍ଧ ଶୀତ-ଫସଲ ଓ ଅଗ୍ନି ପର୍ବ ଲୋହରୀ।', 'पंजाब व उत्तर भारत का प्रसिद्ध फसल एवं अग्नि पर्व लोहड़ी।', 'Traditional Punjabi winter bonfire harvest festival on Jan 13.', false);
  }
  if (inStates(stateEn, ['Manipur', 'Meghalaya', 'Tripura'])) {
    const stName = getStateTrilingualName(stateEn);
    addFixed(
      0,
      21,
      'ne_statehood_day',
      `${stName.or} ରାଜ୍ୟ ପ୍ରତିଷ୍ଠା ଦିବସ`,
      `${stName.hi} स्थापना दिवस`,
      `${stName.en} Statehood Day`,
      '୨୧ ଜାନୁଆରୀ ୧୯୭୨ ଉତ୍ତର-ପୂର୍ବ ରାଜ୍ୟ ପ୍ରତିଷ୍ଠା ଦିବସ।',
      '21 जनवरी 1972 को स्थापित राज्य दिवस।',
      'Official Statehood Foundation Day (Jan 21, 1972).',
      true
    );
  }
  if (stateEn === 'Maharashtra') {
    addFixed(1, 19, 'shivaji_jayanti', 'ଛତ୍ରପତି ଶିବାଜୀ ମହାରାଜ ଜୟନ୍ତୀ', 'छत्रपति शिवाजी महाराज जयंती', 'Chhatrapati Shivaji Maharaj Jayanti', 'ମହାରାଷ୍ଟ୍ରରେ ୧୯ ଫେବୃଆରୀ ଛତ୍ରପତି ଶିବାଜୀ ମହାରାଜଙ୍କ ସରକାରୀ ଜୟନ୍ତୀ ଛୁଟି।', 'महाराष्ट्र का राजकीय अवकाश — हिंदवी स्वराज्य संस्थापक छत्रपति शिवाजी महाराज जयंती।', 'Official Maharashtra State Holiday honoring Chhatrapati Shivaji Maharaj (Feb 19).', true);
  }
  if (inStates(stateEn, ['Arunachal Pradesh', 'Mizoram'])) {
    const stName = getStateTrilingualName(stateEn);
    addFixed(
      1,
      20,
      'statehood_feb20',
      `${stName.or} ରାଜ୍ୟ ପ୍ରତିଷ୍ଠା ଦିବସ`,
      `${stName.hi} स्थापना दिवस`,
      `${stName.en} Statehood Day`,
      '୨୦ ଫେବୃଆରୀ ୧୯୮୭ ରାଜ୍ୟ ପ୍ରତିଷ୍ଠା ଦିବସ।',
      '20 फरवरी 1987 को स्थापित राज्य दिवस।',
      `Official State Foundation Day of ${stName.en}.`,
      true
    );
  }
  if (stateEn === 'Bihar') {
    addFixed(2, 22, 'bihar_diwas', 'ବିହାର ଦିବସ (ରାଜ୍ୟ ପ୍ରତିଷ୍ଠା ଦିବସ)', 'बिहार दिवस (राज्य स्थापना दिवस)', 'Bihar Diwas (Foundation Day)', '୨୨ ମାର୍ଚ୍ଚ ୧୯୧୨ ବିହାର ରାଜ୍ୟ ପ୍ରତିଷ୍ଠା ଦିବସ (ସରକାରୀ ଛୁଟି)।', '22 मार्च 1912 बिहार राज्य स्थापना दिवस (बिहार राजकीय अवकाश)।', 'Official Bihar State Foundation Day holiday (March 22, 1912).', true);
  }
  if (stateEn === 'Rajasthan') {
    addFixed(2, 30, 'rajasthan_diwas', 'ରାଜସ୍ଥାନ ଦିବସ (ରାଜ୍ୟ ପ୍ରତିଷ୍ଠା ଦିବସ)', 'राजस्थान दिवस (स्थापना दिवस)', 'Rajasthan Diwas', '୩୦ ମାର୍ଚ୍ଚ ୧୯୪୯ ରାଜସ୍ଥାନ ରାଜ୍ୟ ପ୍ରତିଷ୍ଠା ଦିବସ।', '30 मार्च 1949 बृहत्तर राजस्थान स्थापना दिवस।', 'Commemorates the formation of Rajasthan State on March 30, 1949.', false);
  }
  if (stateEn === 'Himachal Pradesh') {
    addFixed(3, 15, 'himachal_day', 'ହିମାଚଳ ଦିବସ (ରାଜ୍ୟ ପ୍ରତିଷ୍ଠା)', 'हिमाचल दिवस', 'Himachal Day', '୧୫ ଏପ୍ରିଲ ୧୯୪୮ ହିମାଚଳ ପ୍ରଦେଶ ପ୍ରତିଷ୍ଠା ଦିବସ (ସରକାରୀ ଛୁଟି)।', '15 अप्रैल 1948 हिमाचल प्रदेश स्थापना दिवस (राजकीय अवकाश)।', 'Official State Holiday commemorating Himachal Pradesh creation (Apr 15).', true);
  }

  // May 1 Regional State Foundation / Labour Day
  if (stateEn === 'Maharashtra') {
    addFixed(4, 1, 'maharashtra_day', 'ମହାରାଷ୍ଟ୍ର ଦିବସ ଓ ଶ୍ରମିକ ଦିବସ', 'महाराष्ट्र दिवस एवं अंतर्राष्ट्रीय मजदूर दिवस', 'Maharashtra Day & Labour Day', '୧ ମଇ ୧୯୬୦ ମହାରାଷ୍ଟ୍ର ରାଜ୍ୟ ପ୍ରତିଷ୍ଠା ଦିବସ (ସରକାରୀ ଓ ବ୍ୟାଙ୍କ ଛୁଟି)।', '1 मई 1960 महाराष्ट्र राज्य स्थापना दिवस (राजकीय एवं बैंक अवकाश)।', 'Maharashtra Foundation Day (Samyukta Maharashtra, 1960) — State & Bank Holiday.', true);
  } else if (stateEn === 'Gujarat') {
    addFixed(4, 1, 'gujarat_day', 'ଗୁଜରାଟ ପ୍ରତିଷ୍ଠା ଦିବସ ଓ ଶ୍ରମିକ ଦିବସ', 'गुजरात स्थापना दिवस एवं मजदूर दिवस', 'Gujarat Foundation Day & Labour Day', '୧ ମଇ ୧୯୬୦ ଗୁଜରାଟ ରାଜ୍ୟ ପ୍ରତିଷ୍ଠା ଦିବସ (ସରକାରୀ ଛୁଟି)।', '1 मई 1960 गुजरात राज्य स्थापना दिवस (राजकीय अवकाश)।', 'Gujarat Foundation Day (May 1, 1960) & Workers Day.', true);
  } else {
    const mayDayGovt = inStates(stateEn, ['Tamil Nadu', 'Kerala', 'Karnataka', 'Andhra Pradesh', 'Telangana', 'West Bengal', 'Assam', 'Bihar', 'Goa', 'Tripura', 'Puducherry']);
    addFixed(4, 1, 'labour_day', 'ଆନ୍ତର୍ଜାତୀୟ ଶ୍ରମିକ ଦିବସ', 'अंतर्राष्ट्रीय मजदूर दिवस', 'International Labour Day (May Day)', 'ବିଶ୍ୱ ଶ୍ରମିକ ଦିବସ ।', 'विश्व श्रमिक दिवस।', 'International Workers & Labour Day observance.', mayDayGovt);
  }

  if (stateEn === 'Sikkim') {
    addFixed(4, 16, 'sikkim_day', 'ସିକ୍କିମ ରାଜ୍ୟ ପ୍ରତିଷ୍ଠା ଦିବସ', 'सिक्किम राज्य स्थापना दिवस', 'Sikkim State Day', '୧୬ ମଇ ୧୯୭୫ ସିକ୍କିମ ରାଜ୍ୟ ପ୍ରତିଷ୍ଠା ଦିବସ।', '16 मई 1975 सिक्किम राज्य स्थापना दिवस।', 'Official Sikkim Statehood Day (May 16, 1975).', true);
  }
  if (stateEn === 'Telangana') {
    addFixed(5, 2, 'telangana_day', 'ତେଲେଙ୍ଗାନା ଗଠନ ଦିବସ', 'तेलंगाना स्थापना दिवस', 'Telangana Formation Day', '୨ ଜୁନ ୨୦୧୪ ତେଲେଙ୍ଗାନା ରାଜ୍ୟ ପ୍ରତିଷ୍ଠା ଦିବସ (ସରକାରୀ ଛୁଟି)।', '2 जून 2014 तेलंगाना राज्य स्थापना दिवस (राजकीय अवकाश)।', 'Official Telangana State Formation Day holiday (June 2, 2014).', true);
  }
  if (stateEn === 'Puducherry') {
    addFixed(7, 16, 'puducherry_de_jure', 'ପୁଦୁଚେରୀ ଦେ-ଜୁରେ ଦିବସ', 'पुदुचेरी डे जुरे स्थानांतरण दिवस', 'De Jure Transfer Day (Puducherry)', '୧୬ ଅଗଷ୍ଟ ୧୯୬୨ ପୁଦୁଚେରୀ ଭାରତୀୟ ସଂଘରେ ମିଶ୍ରଣ ଦିବସ।', '16 अगस्त 1962 पुदुचेरी भारतीय संघ विलय दिवस।', 'Official Puducherry UT holiday marking De Jure Transfer Day (Aug 16, 1962).', true);
  }

  // November 1 Official State Formation Days (Karnataka, Kerala, Haryana, Chhattisgarh, MP)
  if (stateEn === 'Karnataka') {
    addFixed(10, 1, 'karnataka_rajyotsava', 'କର୍ଣ୍ଣାଟକ ରାଜ୍ୟୋତ୍ସବ (କନ୍ନଡ଼ ରାଜ୍ୟ ପ୍ରତିଷ୍ଠା ଦିବସ)', 'कर्नाटक राज्योत्सव (स्थापना दिवस)', 'Karnataka Rajyotsava (Formation Day)', '୧ ନଭେମ୍ବର ୧୯୫୬ କର୍ଣ୍ଣାଟକ ରାଜ୍ୟ ପ୍ରତିଷ୍ଠା ଦିବସ (ସରକାରୀ ଓ ବ୍ୟାଙ୍କ ଛୁଟି)।', '1 नवंबर 1956 कर्नाटक राज्य स्थापना दिवस (राजकीय एवं बैंक अवकाश)।', 'Official Karnataka State Holiday celebrating Kannada Rajyotsava (Nov 1).', true);
  } else if (stateEn === 'Kerala') {
    addFixed(10, 1, 'kerala_piravi', 'କେରଳ ପିରଭି (କେରଳ ରାଜ୍ୟ ପ୍ରତିଷ୍ଠା ଦିବସ)', 'केरल पिरवि (केरल स्थापना दिवस)', 'Kerala Piravi (Kerala Day)', '୧ ନଭେମ୍ବର ୧୯୫୬ କେରଳ ରାଜ୍ୟ ଗଠନ ଦିବସ।', '1 नवंबर 1956 केरल राज्य निर्माण दिवस।', 'Birth anniversary of the State of Kerala (Nov 1, 1956).', false);
  } else if (stateEn === 'Haryana') {
    addFixed(10, 1, 'haryana_day', 'ହରିୟାଣା ଦିବସ (ରାଜ୍ୟ ପ୍ରତିଷ୍ଠା ଦିବସ)', 'हरियाणा दिवस (स्थापना दिवस)', 'Haryana Day (Foundation Day)', '୧ ନଭେମ୍ବର ୧୯୬୬ ହରିୟାଣା ରାଜ୍ୟ ପ୍ରତିଷ୍ଠା ଦିବସ (ସରକାରୀ ଛୁଟି)।', '1 नवंबर 1966 हरियाणा राज्य स्थापना दिवस (राजकीय अवकाश)।', 'Official Haryana State Holiday celebrating Haryana Day (Nov 1, 1966).', true);
  } else if (stateEn === 'Chhattisgarh') {
    addFixed(10, 1, 'chhattisgarh_rajyotsava', 'ଛତିଶଗଡ଼ ରାଜ୍ୟୋତ୍ସବ (ରାଜ୍ୟ ପ୍ରତିଷ୍ଠା ଦିବସ)', 'छत्तीसगढ़ राज्योत्सव (स्थापना दिवस)', 'Chhattisgarh Rajyotsava (Foundation Day)', '୧ ନଭେମ୍ବର ୨୦୦୦ ଛତିଶଗଡ଼ ରାଜ୍ୟ ପ୍ରତିଷ୍ଠା ଦିବସ।', '1 नवंबर 2000 छत्तीसगढ़ राज्य स्थापना दिवस (राजकीय अवकाश)।', 'Official Chhattisgarh State Foundation Day holiday (Nov 1, 2000).', true);
  } else if (stateEn === 'Madhya Pradesh') {
    addFixed(10, 1, 'mp_foundation_day', 'ମଧ୍ୟପ୍ରଦେଶ ସ୍ଥାପନା ଦିବସ', 'मध्य प्रदेश स्थापना दिवस', 'Madhya Pradesh Foundation Day', '୧ ନଭେମ୍ବର ୧୯୫୬ ମଧ୍ୟପ୍ରଦେଶ ରାଜ୍ୟ ଗଠନ ଦିବସ।', '1 नवंबर 1956 मध्य प्रदेश स्थापना दिवस।', 'Madhya Pradesh State Foundation Day (Nov 1, 1956).', false);
  }

  if (stateEn === 'Uttarakhand') {
    addFixed(10, 9, 'uttarakhand_day', 'ଉତ୍ତରାଖଣ୍ଡ ରାଜ୍ୟ ସ୍ଥାପନା ଦିବସ', 'उत्तराखंड राज्य स्थापना दिवस', 'Uttarakhand Foundation Day', '୯ ନଭେମ୍ବର ୨୦୦୦ ଉତ୍ତରାଖଣ୍ଡ ରାଜ୍ୟ ପ୍ରତିଷ୍ଠା ଦିବସ।', '9 नवंबर 2000 उत्तराखंड राज्य स्थापना दिवस।', 'Commemorates formation of Uttarakhand State on Nov 9, 2000.', false);
  }
  if (stateEn === 'Jharkhand') {
    addFixed(10, 15, 'jharkhand_foundation_day', 'ଝାଡ଼ଖଣ୍ଡ ସ୍ଥାପନା ଦିବସ ଓ ବିର୍ସା ମୁଣ୍ଡା ଜୟନ୍ତୀ', 'झारखंड स्थापना दिवस एवं बिरसा मुंडा जयंती', 'Jharkhand Foundation Day & Birsa Munda Jayanti', '୧୫ ନଭେମ୍ବର ୨୦୦୦ ଝାଡ଼ଖଣ୍ଡ ରାଜ୍ୟ ପ୍ରତିଷ୍ଠା ଓ ଭଗବାନ ବିର୍ସା ମୁଣ୍ଡା ଜୟନ୍ତୀ।', '15 नवंबर 2000 झारखंड स्थापना दिवस व भगवान बिरसा मुंडा जयंती (राजकीय अवकाश)।', 'Official Jharkhand State Holiday honoring Birsa Munda and state formation (Nov 15).', true);
  }
  if (stateEn === 'Nagaland') {
    addFixed(11, 1, 'nagaland_day', 'ନାଗାଲାଣ୍ଡ ରାଜ୍ୟ ପ୍ରତିଷ୍ଠା ଦିବସ', 'नागालैंड राज्य स्थापना दिवस', 'Nagaland Statehood Day', '୧ ଡିସେମ୍ବର ୧୯୬୩ ନାଗାଲାଣ୍ଡ ରାଜ୍ୟ ପ୍ରତିଷ୍ଠା ଦିବସ (ସରକାରୀ ଛୁଟି)।', '1 दिसंबर 1963 नागालैंड राज्य स्थापना दिवस एवं हॉर्नबिल महोत्सव।', 'Official Nagaland Statehood Day & Hornbill Festival inauguration (Dec 1).', true);
  }
  if (stateEn === 'Assam') {
    addFixed(11, 2, 'asom_divas', 'ଅସୋମ ଦିବସ (ଚାଓଲୁଙ୍ଗ ସୁକାଫା ଦିବସ)', 'असोम दिवस (सुकाफा दिवस)', 'Asom Divas (Sukaphaa Divas)', 'ସ୍ୱର୍ଗଦେଓ ଚାଓଲୁଙ୍ଗ ସୁକାଫାଙ୍କ ସ୍ମୃତିରେ ୨ ଡିସେମ୍ବର ଅସୋମ ଦିବସ।', 'अहोम सम्राट चाओलुंग सुकाफा की स्मृति में असोम दिवस।', 'Observed in Assam commemorating Ahom founder Chaolung Sukaphaa (Dec 2).', false);
  }
  if (stateEn === 'Goa') {
    addFixed(11, 19, 'goa_liberation_day', 'ଗୋଆ ମୁକ୍ତି ଦିବସ', 'गोवा मुक्ति दिवस', 'Goa Liberation Day', '୧୯ ଡିସେମ୍ବର ୧୯୬୧ ଗୋଆ ମୁକ୍ତି ଦିବସ (ସରକାରୀ ଛୁଟି)।', '19 दिसंबर 1961 गोवा मुक्ति दिवस (राजकीय अवकाश)।', 'Official Goa State Holiday commemorating Goa Liberation Day (Dec 19, 1961).', true);
  }

  addNorthCentralStateFestivals(
    ctx,
    { isTithiToday, isPurnimaToday, isAmavasyaToday, addFixed },
    festivals
  );

  addWestSouthStateFestivals(
    ctx,
    { isTithiToday, isPurnimaToday, isAmavasyaToday, addFixed },
    festivals
  );

  addEastNortheastStateFestivals(
    ctx,
    { isTithiToday, isPurnimaToday, isAmavasyaToday, addFixed },
    festivals
  );

  applyStateHolidayMarks(stateEn, festivals, ctx.localYear ?? 2000);
  return { sankrantiName, festivals, isApr1BankClosing };
}
