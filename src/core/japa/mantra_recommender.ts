// ============================================================================
//  SMART MANTRA RECOMMENDATION ENGINE — v3 (calendar-native, REAL astro data)
// ============================================================================
//  Signals (all REAL, same-day panchanga data — no guessing, no placeholders):
//   1. VARA-LORD ......... today's weekday lord  (Ravivara→Surya, Shanivara→Shani…)
//   2. CHANDRA NAKSHATRA .. today's Moon nakshatra → its Vimshottari lord
//                          (same VIMSHOTTARI_LORDS sequence as janma_panchanga)
//   3. HORA-LORD ......... currently-running Chaldean planetary hora lord
//
//  Every planetary & textual label is strictly localized (or / hi / en) so
//  zero English planet identifiers ever leak into Odia or Hindi UI strings.
// ============================================================================

import { Mantra } from './mantra_types';
import { MANTRA_LIBRARY } from './mantra_library';
import { PlanetName } from '../../types/jataka';
import { calculateSunTimes } from '../astronomy/solar_lunar';
import { IST_OFFSET_MINUTES, civilDate } from '../astronomy/istTime';
import { calculatePlanetaryHoras } from '../panjika/odia_calendar_engine';

// Localized planet names for script-pure recommendations
export const GRAHA_NAMES: Record<PlanetName, { or: string; hi: string; en: string }> = {
  Surya:   { or: 'ସୂର୍ଯ୍ୟ ଦେବ',         hi: 'सूर्य देव',         en: 'Surya (Sun)' },
  Chandra: { or: 'ଚନ୍ଦ୍ର ଦେବ',          hi: 'चंद्र देव',          en: 'Chandra (Moon)' },
  Mangala: { or: 'ମଙ୍ଗଳ ଗ୍ରହ',          hi: 'मंगल ग्रह',          en: 'Mangala (Mars)' },
  Budha:   { or: 'ବୁଧ ଗ୍ରହ',            hi: 'बुध ग्रह',            en: 'Budha (Mercury)' },
  Guru:    { or: 'ଦେବଗୁରୁ ବୃହସ୍ପତି',    hi: 'देवगुरु बृहस्पति',    en: 'Guru (Jupiter)' },
  Shukra:  { or: 'ଶୁକ୍ରାଚାର୍ଯ୍ୟ',       hi: 'शुक्राचार्य',         en: 'Shukra (Venus)' },
  Shani:   { or: 'ଶନି ଦେବ',            hi: 'शनि देव',            en: 'Shani (Saturn)' },
  Rahu:    { or: 'ରାହୁ ଗ୍ରହ',           hi: 'राहु ग्रह',           en: 'Rahu' },
  Ketu:    { or: 'କେତୁ ଗ୍ରହ',           hi: 'केतु ग्रह',           en: 'Ketu' },
};

// Vimshottari sequence — Ashwini(0)=Ketu … Revati(26) → nakIndex % 9
// (identical order to janma_panchanga_engine.ts VIMSHOTTARI_LORDS)
const VIMSHOTTARI_LORDS: PlanetName[] = [
  'Ketu', 'Shukra', 'Surya', 'Chandra', 'Mangala',
  'Rahu', 'Guru', 'Shani', 'Budha',
];

/** Ashwini(0) … Revati(26) → Vimshottari lord. */
export function nakshatraLord(nakshatraIndex: number): PlanetName {
  const i = ((Math.floor(nakshatraIndex) % 9) + 9) % 9;
  return VIMSHOTTARI_LORDS[i];
}

// JS getDay(): 0=Sun … 6=Sat → ruling graha
const VARA_LORDS: PlanetName[] = [
  'Surya', 'Chandra', 'Mangala', 'Budha', 'Guru', 'Shukra', 'Shani',
];

/** Sunday→Surya, Monday→Chandra, … Saturday→Shani. */
export function varaLord(date: Date): PlanetName {
  return VARA_LORDS[date.getDay() % 7];
}

// Hora planetKey (lowercase, 7 classical — no Rahu/Ketu in hora chakra)
const HORA_TO_GRAHA: Record<string, PlanetName> = {
  sun: 'Surya', moon: 'Chandra', mars: 'Mangala', mercury: 'Budha',
  jupiter: 'Guru', venus: 'Shukra', saturn: 'Shani',
};

const GRAHA_TO_HORA_KEY: Record<string, string> = {
  Surya: 'sun', Chandra: 'moon', Mangala: 'mars', Budha: 'mercury',
  Guru: 'jupiter', Shukra: 'venus', Shani: 'saturn',
};

/**
 * Compute real active planetary Hora using actual astronomical Sunrise/Sunset for the user's `(lat, lon)`.
 * Accounts for pre-dawn hours belonging to the previous Vedic day (sunset -> next sunrise).
 */
export function computeCurrentHoraSignal(
  date: Date,
  lat: number = 28.6139,
  lon: number = 77.2090
): {
  planet: PlanetName;
  horaKey: string;
  name: { or: string; hi: string; en: string };
  horaIndex: number;
} {
  const nowMin = date.getHours() * 60 + date.getMinutes();
  const todayCarrier = civilDate(date.getFullYear(), date.getMonth(), date.getDate());
  const todaySun = calculateSunTimes(todayCarrier, lat, lon, IST_OFFSET_MINUTES);

  let horas;
  if (nowMin < todaySun.sunriseMinutes) {
    const prevDate = new Date(date.getFullYear(), date.getMonth(), date.getDate() - 1);
    const prevCarrier = civilDate(prevDate.getFullYear(), prevDate.getMonth(), prevDate.getDate());
    const prevSun = calculateSunTimes(prevCarrier, lat, lon, IST_OFFSET_MINUTES);
    horas = calculatePlanetaryHoras(
      prevSun.sunriseMinutes,
      prevSun.sunsetMinutes,
      prevDate.getDay(),
      nowMin
    );
  } else {
    horas = calculatePlanetaryHoras(
      todaySun.sunriseMinutes,
      todaySun.sunsetMinutes,
      date.getDay(),
      nowMin
    );
  }

  const active = horas.find(h => h.isCurrent) || horas[0];
  const horaKey = active?.planetKey || 'sun';
  const planet = HORA_TO_GRAHA[horaKey] || 'Surya';
  return {
    planet,
    horaKey,
    name: GRAHA_NAMES[planet],
    horaIndex: active?.hourOfSunrise || 1,
  };
}

export function horaLord(planetKey: string): PlanetName | undefined {
  return HORA_TO_GRAHA[planetKey?.toLowerCase()];
}

export interface TodayAstroSignals {
  /** 0=Sun … 6=Sat */
  weekdayIdx: number;
  /** 0=Ashwini … 26=Revati (already computed by panjika/navagraha sputa) */
  moonNakshatraIndex: number;
  moonNakshatraName: { or: string; hi: string; en: string };
  /** 'sun' | 'moon' | 'mars' | 'mercury' | 'jupiter' | 'venus' | 'saturn' */
  horaPlanetKey?: string;
  horaPlanetName: { or: string; hi: string; en: string };
  /** Active Indian State name in English (adapts regional devotional fallback). */
  stateEn?: string;
  /** Optional saved natal Moon/Nakshatra planet for personal remedy recommendation. */
  natalPlanet?: PlanetName;
}

export interface MantraRecommendation {
  mantra: Mantra;
  reason: { or: string; hi: string; en: string };
  kind: 'vara' | 'nakshatra' | 'hora' | 'sadhana';
  priority: number; // 1 = highest
}

const findGrahaMantra = (planet: PlanetName): Mantra | undefined =>
  MANTRA_LIBRARY.find(m => m.graha === planet && m.category === 'navagraha') ||
  MANTRA_LIBRARY.find(m => m.graha === planet);

/**
 * Recommend mantras for TODAY from live panchanga signals.
 * Default weekday = new Date().getDay() when not supplied.
 */
export function recommendMantrasForToday(sig: TodayAstroSignals): MantraRecommendation[] {
  const now = new Date();
  const vara = varaLord(new Date(now.getFullYear(), now.getMonth(), now.getDate()));
  const varaPlanet: PlanetName = VARA_LORDS[(sig.weekdayIdx ?? now.getDay()) % 7] ?? vara;
  const nakLord = nakshatraLord(sig.moonNakshatraIndex);
  const hora = sig.horaPlanetKey
    ? horaLord(sig.horaPlanetKey)
    : computeCurrentHoraSignal(now).planet;

  const nakPlanetLbl = GRAHA_NAMES[nakLord];
  const varaPlanetLbl = GRAHA_NAMES[varaPlanet];

  const recs: MantraRecommendation[] = [];
  const seen = new Set<string>();

  const push = (
    mantra: Mantra | undefined,
    reason: MantraRecommendation['reason'],
    kind: MantraRecommendation['kind'],
  ) => {
    if (!mantra || seen.has(mantra.id)) return;
    seen.add(mantra.id);
    recs.push({ mantra, reason, kind, priority: recs.length + 1 });
  };

  // 1) CHANDRA NAKSHATRA LORD — the day's strongest personal signal
  push(findGrahaMantra(nakLord), {
    or: `ଆଜି ଚନ୍ଦ୍ର ${sig.moonNakshatraName.or} ନକ୍ଷତ୍ରରେ — ନକ୍ଷତ୍ର ସ୍ୱାମୀ ${nakPlanetLbl.or}, ତେଣୁ ଏହାର ଜପ ଆଜି ବିଶେଷ ଫଳଦାୟୀ।`,
    hi: `आज चंद्र ${sig.moonNakshatraName.hi} नक्षत्र में — नक्षत्र स्वामी ${nakPlanetLbl.hi}, इसलिए इसका जप आज विशेष फलदायी है।`,
    en: `Today the Moon transits ${sig.moonNakshatraName.en} — ruled by ${nakPlanetLbl.en}, making this mantra especially potent.`,
  }, 'nakshatra');

  // 2) VARA-LORD — the day's presiding graha
  push(findGrahaMantra(varaPlanet), {
    or: `ଆଜିର ବାର-ଅଧିପତି ${varaPlanetLbl.or} — ଦିନର ଶୁଭଫଳ ଓ ସକାରାତ୍ମକ ଶକ୍ତି ପାଇଁ ଏହି ମନ୍ତ୍ର ଜପ କରନ୍ତୁ।`,
    hi: `आज के वार-अधिपति ${varaPlanetLbl.hi} — दिन के शुभफल एवं सकारात्मक ऊर्जा हेतु यह मंत्र जपें।`,
    en: `Today's weekday lord is ${varaPlanetLbl.en} — chant its mantra to harmonize the day's planetary energy.`,
  }, 'vara');

  // 3) HORA-LORD — the currently-running planetary hour
  if (hora) {
    const horaPlanetLbl = GRAHA_NAMES[hora];
    const horaLabelOr = sig.horaPlanetName.or || horaPlanetLbl.or;
    const horaLabelHi = sig.horaPlanetName.hi || horaPlanetLbl.hi;
    const horaLabelEn = sig.horaPlanetName.en || horaPlanetLbl.en;
    push(findGrahaMantra(hora), {
      or: `ବର୍ତ୍ତମାନ ${horaLabelOr} ହୋରା ଚାଲିଛି — ଏହି ମୁହୂର୍ତ୍ତରେ ${horaPlanetLbl.or}ଙ୍କ ଧ୍ୟାନ ଅତ୍ୟନ୍ତ ଶୁଭ।`,
      hi: `वर्तमान ${horaLabelHi} होरा चल रही है — इस मुहूर्त में ${horaPlanetLbl.hi} का जप अत्यंत उत्तम है।`,
      en: `The ${horaLabelEn} planetary Hora is active now — ideal for tuning into ${horaPlanetLbl.en}.`,
    }, 'hora');
  }

  // Personal Kundali / Janma-Graha remedy card if available & slots remain
  if (recs.length < 3 && sig.natalPlanet) {
    const pLbl = GRAHA_NAMES[sig.natalPlanet];
    push(findGrahaMantra(sig.natalPlanet), {
      or: `ଆପଣଙ୍କ ଜନ୍ମ ରାଶି / ନକ୍ଷତ୍ର ସ୍ୱାମୀ ${pLbl.or} — ପରମ୍ପରାରେ ଏହି ଗ୍ରହ ପାଇଁ ଏହି ମନ୍ତ୍ର ଜପ କରାଯାଏ।`,
      hi: `आपकी जन्म राशि / नक्षत्र स्वामी ${pLbl.hi} — परंपरा में इस ग्रह के लिए यही मंत्र जपा जाता है।`,
      en: `${pLbl.en} is the lord of your birth sign or star. By tradition this is the mantra chanted for it.`,
    }, 'sadhana');
  }

  // All-India state-appropriate Nitya Sadhana fallback (Jagannath in Odisha, Shiva/Gayatri/Vasudeva Pan-India)
  if (recs.length < 3) {
    const isOdisha = !sig.stateEn || sig.stateEn === 'Odisha';
    const fallbackMantra = isOdisha
      ? MANTRA_LIBRARY.find(m => m.id === 'deity-jagannath')
      : MANTRA_LIBRARY.find(m => m.id === 'deity-shivaya');
    if (fallbackMantra) {
      push(
        fallbackMantra,
        isOdisha
          ? {
              or: 'ଶ୍ରୀକ୍ଷେତ୍ର ନୀଳାଚଳ ନିତ୍ୟ ସାଧନା — ଦିନର ଯେକୌଣସି ଶୁଭ ମୁହୂର୍ତ୍ତରେ ଶାନ୍ତି ଓ ରକ୍ଷା ପ୍ରଦାୟକ।',
              hi: 'श्रीक्षेत्र नीलाचल नित्य साधना — दिन के किसी भी क्षण में शांति, भक्ति एवं रक्षा प्रदायक।',
              en: 'Nitya Sadhana — Universal Shreekhetra invocation for serenity and divine grace.',
            }
          : {
              or: 'ସାର୍ବଜନୀନ ପଞ୍ଚାକ୍ଷରୀ ନିତ୍ୟ ସାଧନା — ପ୍ରତିଦିନ ଶାନ୍ତି, ରକ୍ଷା ଓ ସକାରାତ୍ମକ ଶକ୍ତି ପ୍ରଦାୟକ।',
              hi: 'सार्वभौमिक पंचाक्षरी नित्य साधना — दिन के किसी भी क्षण शांति, रक्षा एवं शुभ फल प्रदायक।',
              en: 'Nitya Sadhana — Universal Panchakshari Shiva chant for daily calm, clarity & protection.',
            },
        'sadhana'
      );
    }
  }
  if (recs.length < 3) {
    const gayatri = MANTRA_LIBRARY.find(m => m.id === 'suktam-gayatri');
    if (gayatri) {
      push(gayatri, {
        or: 'ସାର୍ବଜନୀନ ବୈଦିକ ନିତ୍ୟ ସନ୍ଧ୍ୟା ଓ ପ୍ରଜ୍ଞା ବର୍ଦ୍ଧକ ଗାୟତ୍ରୀ ମହାମନ୍ତ୍ର।',
        hi: 'सार्वभौमिक वैदिक नित्य संध्या एवं प्रज्ञा-वर्धक गायत्री महामंत्र।',
        en: 'Nitya Gayatri Sadhana — Universal Vedic mantra for clarity and illuminated intellect.',
      }, 'sadhana');
    }
  }
  if (recs.length < 3) {
    const ganapati = MANTRA_LIBRARY.find(m => m.id === 'deity-ganapati');
    if (ganapati) {
      push(ganapati, {
        or: 'ବିଘ୍ନହର୍ତ୍ତା ଶ୍ରୀ ଗଣପତିଙ୍କ ନିତ୍ୟ ଶୁଭାରମ୍ଭ ସାଧନା।',
        hi: 'विघ्नहर्ता श्री गणेश की नित्य शुभ एवं निर्विघ्न साधना।',
        en: 'Vighnaharta Nitya Sadhana — Clears obstacles and blesses every endeavor.',
      }, 'sadhana');
    }
  }

  return recs;
}
