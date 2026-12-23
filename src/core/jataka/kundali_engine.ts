import { calculatePlanetaryPositions, normalizeDegrees, toRadians, toDegrees } from '../astronomy/ephemeris';
import { getJulianDay, getJulianCenturies } from '../astronomy/julian';
import { getLahiriAyanamsha } from '../astronomy/ayanamsha';
import { NAKSHATRA_NAMES } from '../panjika/panjika_engine';
import { BirthChartData, HouseInfo, PlanetName, PlanetPosition, ZodiacSign, VedicYoga, LifePredictions } from '../../types/jataka';
import { calculateVimshottariDashas } from './vimshottari_dasha';
import { calculateAllShodashavargas } from './shodashavarga_engine';
import { calculateShadbala } from './shadbala_engine';
import { calculateFullAshtakavarga } from './ashtakavarga_engine';
import { calculateJaiminiAstrology } from './jaimini_engine';
import { calculateBhavaChalit } from './bhava_chalit_engine';
import { calculateAdvancedYogasAndDoshas } from './advanced_yogas_engine';
import { calculateVedicRemedies, calculateLiveGochara } from './remedies_engine';
import { calculateAvakhadaChakra, calculateGhatakaChakra } from './avakhada_engine';
import { AREA_RULE, placeOf, type Tri } from './traditionWords';
import { calculateDetailedBhavaAnalysis } from './bhava_analysis_engine';
import { calculatePlanetaryAvasthas } from './planetary_avasthas_engine';
import { calculateKpSystem } from './kp_sublord_engine';
import { calculateDailyPersonalGuide } from './daily_personal_panjika_engine';
import { calculateJanmaPanchanga } from './janma_panchanga_engine';
import { calculateVimsopakaBala } from './vimsopaka_bala_engine';
import { calculateBhriguNandiNadi } from './bhrigu_nandi_nadi_engine';
import { calculateNakshatraSacredLore } from './nakshatra_sacred_engine';
import { calculateComprehensiveLifeDomains } from './life_domains_engine';
import { calculateSpecialLagnas } from './special_lagnas_engine';
import { evaluatePlanetSignDignity, formatHouseOrdinal, getLocalizedPlanet, getLocalizedSign } from './jataka_localization';
import { inferStateFromLocation } from '../panjika/odia_calendar_engine';

export const ZODIAC_SIGNS: ZodiacSign[] = [
  'Mesha', 'Vrishabha', 'Mithuna', 'Karka',
  'Simha', 'Kanya', 'Tula', 'Vrischika',
  'Dhanu', 'Makara', 'Kumbha', 'Meena'
];

export const RASHI_LORDS: Record<ZodiacSign, PlanetName> = {
  Mesha: 'Mangala',
  Vrishabha: 'Shukra',
  Mithuna: 'Budha',
  Karka: 'Chandra',
  Simha: 'Surya',
  Kanya: 'Budha',
  Tula: 'Shukra',
  Vrischika: 'Mangala',
  Dhanu: 'Guru',
  Makara: 'Shani',
  Kumbha: 'Shani',
  Meena: 'Guru'
};

/**
 * Parses user input date and time strings taking into account local timezone (e.g. +5.5 for IST)
 * converting accurately to true UTC for Julian Day Ephemeris calculations.
 */
export function parseDateTimeWithTimezone(dateStr: string, timeStr: string, tzOffsetHours: number = 5.5): Date {
  const safeTz = Number.isFinite(tzOffsetHours) ? tzOffsetHours : 5.5;
  const dateParts = typeof dateStr === 'string' ? dateStr.trim().split('-').map(Number) : [];
  const rawY = dateParts[0];
  const rawM = dateParts[1];
  const rawD = dateParts[2];
  const isValidDateParts =
    dateParts.length === 3 &&
    Number.isFinite(rawY) && rawY >= 1900 && rawY <= 2150 &&
    Number.isFinite(rawM) && rawM >= 1 && rawM <= 12 &&
    Number.isFinite(rawD) && rawD >= 1 && rawD <= 31;

  const now = new Date();
  const year = isValidDateParts ? Math.trunc(rawY) : now.getFullYear();
  const month = isValidDateParts ? Math.trunc(rawM) : (now.getMonth() + 1);
  const day = isValidDateParts ? Math.trunc(rawD) : now.getDate();

  const timeParts = typeof timeStr === 'string' ? timeStr.trim().split(':').map(Number) : [];
  const hours = Number.isFinite(timeParts[0]) && timeParts[0] >= 0 && timeParts[0] <= 23 ? Math.trunc(timeParts[0]) : 6;
  const minutes = Number.isFinite(timeParts[1]) && timeParts[1] >= 0 && timeParts[1] <= 59 ? Math.trunc(timeParts[1]) : 0;
  const seconds = Number.isFinite(timeParts[2]) && timeParts[2] >= 0 && timeParts[2] <= 59 ? Math.trunc(timeParts[2]) : 0;

  // Construct UTC date object (exact 1-second resolution for Lagna, KP Sub-Lord & D60 Shashtiamsha)
  const d = new Date(Date.UTC(year, month - 1, day, hours, minutes, seconds));
  if (!Number.isFinite(d.getTime())) {
    return new Date();
  }
  // Subtract timezone offset to get real UTC time
  d.setTime(d.getTime() - Math.round(safeTz * 60 * 60 * 1000));
  return d;
}

/**
 * Calculates Accurate Sidereal Ascendant (Lagna) with precise Local Sidereal Time
 */
export function calculateAscendant(dateUTC: Date, latitude: number, longitude: number): { degree: number; sign: ZodiacSign; signIndex: number } {
  const jd = getJulianDay(dateUTC);
  const T = getJulianCenturies(jd);
  const ayanamsa = getLahiriAyanamsha(jd);

  // Greenwich Mean Sidereal Time (GMST) in degrees
  const gmst = normalizeDegrees(280.46061837 + 360.98564736629 * (jd - 2451545.0) + 0.000387933 * T * T);
  // Local Sidereal Time (LST) in degrees
  const lst = normalizeDegrees(gmst + longitude);

  // Mean Obliquity of the Ecliptic (eps)
  const eps = 23.4392911 - 0.0130042 * T;
  const epsRad = toRadians(eps);
  const lstRad = toRadians(lst);
  const latRad = toRadians(latitude);

  // Trigonometric Ascendant formula (Meeus / Surya Siddhanta exact Eastern horizon ecliptic longitude)
  const y = Math.cos(lstRad);
  const x = -Math.sin(lstRad) * Math.cos(epsRad) - Math.tan(latRad) * Math.sin(epsRad);
  const ascTropical = normalizeDegrees(toDegrees(Math.atan2(y, x)));

  // Convert to Sidereal (Nirayana) with Lahiri Ayanamsha
  const ascSidereal = normalizeDegrees(ascTropical - ayanamsa);
  const signIndex = Math.floor(ascSidereal / 30) % 12;

  return {
    degree: ascSidereal,
    sign: ZODIAC_SIGNS[signIndex],
    signIndex
  };
}

/**
 * The 12 house cusps after Placidus, sidereal (Lahiri): the houses the Krishnamurti Paddhati uses.
 * Cusps 11, 12, 2 and 3 are the points that have gone 1/3 and 2/3 of their own semi-arc; the
 * opposite ones are 180° away. Null inside the polar circles, where Placidus has no answer.
 */
export function calculatePlacidusCusps(dateUTC: Date, latitude: number, longitude: number): number[] | null {
  const jd = getJulianDay(dateUTC);
  const T = getJulianCenturies(jd);
  const ayanamsa = getLahiriAyanamsha(jd);
  const ramc = normalizeDegrees(280.46061837 + 360.98564736629 * (jd - 2451545.0) + 0.000387933 * T * T + longitude);
  const eps = toRadians(23.4392911 - 0.0130042 * T);
  const tanLat = Math.tan(toRadians(latitude));
  const eclipticOf = (ra: number) => {
    const r = toRadians(ra);
    return normalizeDegrees(toDegrees(Math.atan2(Math.sin(r), Math.cos(r) * Math.cos(eps))));
  };
  const cusp = (share: number, below: boolean): number | null => {
    let ra = below ? ramc + 180 - 90 * share : ramc + 90 * share;
    for (let i = 0; i < 60; i++) {
      const dec = Math.asin(Math.sin(eps) * Math.sin(toRadians(eclipticOf(ra))));
      const s = tanLat * Math.tan(dec);
      if (Math.abs(s) >= 1) return null;
      const ad = toDegrees(Math.asin(s));
      const next = below ? ramc + 180 - share * (90 - ad) : ramc + share * (90 + ad);
      if (Math.abs(next - ra) < 1e-9) return eclipticOf(next);
      ra = next;
    }
    return eclipticOf(ra);
  };
  const c10 = eclipticOf(ramc);
  const c11 = cusp(1 / 3, false);
  const c12 = cusp(2 / 3, false);
  const c2 = cusp(2 / 3, true);
  const c3 = cusp(1 / 3, true);
  if (c11 === null || c12 === null || c2 === null || c3 === null) return null;
  const c1 = normalizeDegrees(calculateAscendant(dateUTC, latitude, longitude).degree + ayanamsa);
  const upper = [c10, c11, c12];
  const all = [c1, c2, c3, ...upper.map((c) => c + 180), c1 + 180, c2 + 180, c3 + 180, ...upper];
  return all.map((c) => normalizeDegrees(c - ayanamsa));
}

/**
 * Calculates Sidereal Midheaven (MC / Dashama Bhava Madhya) for authentic Sripati cusps.
 */
export function calculateMidheaven(dateUTC: Date, longitude: number): number {
  const jd = getJulianDay(dateUTC);
  const T = getJulianCenturies(jd);
  const ayanamsa = getLahiriAyanamsha(jd);
  const gmst = normalizeDegrees(280.46061837 + 360.98564736629 * (jd - 2451545.0) + 0.000387933 * T * T);
  const lstRad = toRadians(normalizeDegrees(gmst + longitude));
  const epsRad = toRadians(23.4392911 - 0.0130042 * T);
  const mcTropical = normalizeDegrees(toDegrees(Math.atan2(Math.sin(lstRad), Math.cos(lstRad) * Math.cos(epsRad))));
  return normalizeDegrees(mcTropical - ayanamsa);
}

/**
 * Calculates Navamsha (D9) Sign for any longitude
 */
export function calculateNavamshaSign(longitude: number): { sign: ZodiacSign; signIndex: number } {
  const signIndex = Math.floor(longitude / 30);
  const degreeInSign = longitude % 30;
  const navamshaPart = Math.floor(degreeInSign / (30 / 9)); // 0 to 8

  let startingSign = 0;
  if ([0, 4, 8].includes(signIndex)) startingSign = 0; // Fire -> Mesha (0)
  else if ([1, 5, 9].includes(signIndex)) startingSign = 9; // Earth -> Makara (9)
  else if ([2, 6, 10].includes(signIndex)) startingSign = 6; // Air -> Tula (6)
  else if ([3, 7, 11].includes(signIndex)) startingSign = 3; // Water -> Karka (3)

  const navamshaSignIdx = (startingSign + navamshaPart) % 12;
  return {
    sign: ZODIAC_SIGNS[navamshaSignIdx],
    signIndex: navamshaSignIdx
  };
}

/**
 * Calculates Ashtakavarga Bindus (337 total points) for 12 Houses
 */
/**
 * DELEGATES to the authentic BPHS Ch.66 engine (was a fake heuristic — now real).
 * lagnaSignIndex: optional, defaults to 0 (Mesha) if unknown.
 */
export function calculateAshtakavarga(planets: Record<PlanetName, PlanetPosition>, lagnaSignIndex: number = 0): number[] {
  return calculateFullAshtakavarga(planets, lagnaSignIndex).sarvashtakavarga;
}

/**
 * Computes Planetary Aspects (Drishti)
 */
export function calculatePlanetaryAspects(planets: Record<PlanetName, PlanetPosition>): { planet: PlanetName; aspectedHouses: number[] }[] {
  const result: { planet: PlanetName; aspectedHouses: number[] }[] = [];
  const nthFrom = (house: number, n: number) => ((house + n - 2) % 12) + 1;

  for (const [pName, pPos] of Object.entries(planets)) {
    const p = pName as PlanetName;
    const h = pPos.house;
    const aspects: number[] = [];

    // All planets aspect 7th from their position
    aspects.push(nthFrom(h, 7));

    // Special Parashari aspects (inclusive counting: 1 = self)
    if (p === 'Mangala') {
      aspects.push(nthFrom(h, 4)); // 4th
      aspects.push(nthFrom(h, 8)); // 8th
    } else if (p === 'Guru' || p === 'Rahu' || p === 'Ketu') {
      aspects.push(nthFrom(h, 5)); // 5th
      aspects.push(nthFrom(h, 9)); // 9th
    } else if (p === 'Shani') {
      aspects.push(nthFrom(h, 3)); // 3rd
      aspects.push(nthFrom(h, 10)); // 10th
    }

    result.push({
      planet: p,
      aspectedHouses: Array.from(new Set(aspects)).sort((a, b) => a - b)
    });
  }

  return result;
}

/**
 * Detects Classical Vedic Yogas in Horoscope
 */
export function detectVedicYogas(
  planets: Record<PlanetName, PlanetPosition>,
  houses: HouseInfo[]
): VedicYoga[] {
  const yogas: VedicYoga[] = [];

  const sunHouse = planets.Surya.house;
  const mercuryHouse = planets.Budha.house;
  const moonHouse = planets.Chandra.house;
  const jupiterHouse = planets.Guru.house;
  const marsHouse = planets.Mangala.house;
  const venusHouse = planets.Shukra.house;
  const saturnHouse = planets.Shani.house;
  const rahuHouse = planets.Rahu.house;

  // 1. Budhaditya Yoga (checks Mercury combustion & Dusthana house)
  if (sunHouse === mercuryHouse) {
    const isMercCombust = planets.Budha.isCombust;
    const isFullRajayoga = !isMercCombust && ![6, 8, 12].includes(sunHouse);
    yogas.push({
      id: 'budhaditya',
      name: isFullRajayoga
        ? { en: 'Budhaditya Yoga', hi: 'बुधादित्य राजयोग', or: 'ବୁଧାଦିତ୍ୟ ରାଜଯୋଗ' }
        : { en: 'Budhaditya Yoga (Mild)', hi: 'बुधादित्य निपुण योग (सौम्य)', or: 'ବୁଧାଦିତ୍ୟ ନିପୁଣ ଯୋଗ (ସୌମ୍ୟ)' },
      type: isFullRajayoga ? 'Rajayoga' : 'Auspicious',
      description: {
        en: isFullRajayoga
          ? 'The Sun and Mercury stand together in house ' + sunHouse + ', and Mercury is not combust.'
          : 'The Sun and Mercury stand together in house ' + sunHouse + (isMercCombust ? '; Mercury is combust, so the yoga is counted as mild.' : '; house 6, 8 or 12, so the yoga is counted as mild.'),
        hi: isFullRajayoga
          ? 'सूर्य और बुध एक ही भाव में हैं और बुध अस्त नहीं है।'
          : 'सूर्य और बुध एक ही भाव में हैं; ' + (isMercCombust ? 'बुध अस्त है' : 'भाव ६, ८ या १२ है') + ', इसलिए योग सौम्य माना जाता है।',
        or: isFullRajayoga
          ? 'ସୂର୍ଯ୍ୟ ଓ ବୁଧ ଗୋଟିଏ ଭାବରେ ଅଛନ୍ତି ଏବଂ ବୁଧ ଅସ୍ତ ନୁହନ୍ତି।'
          : 'ସୂର୍ଯ୍ୟ ଓ ବୁଧ ଗୋଟିଏ ଭାବରେ ଅଛନ୍ତି; ' + (isMercCombust ? 'ବୁଧ ଅସ୍ତ ଅଛନ୍ତି' : 'ଭାବ ୬, ୮ ବା ୧୨ ଅଟେ') + ', ତେଣୁ ଯୋଗ ସୌମ୍ୟ ବୋଲି ଧରାଯାଏ।'
      },
      planetsInvolved: ['Surya', 'Budha'],
      effect: {
        en: 'By tradition linked with intelligence and skill in work.',
        hi: 'परंपरा में इसे बुद्धि और कार्य-कुशलता से जोड़ा जाता है।',
        or: 'ପରମ୍ପରାରେ ଏହାକୁ ବୁଦ୍ଧି ଓ କାର୍ଯ୍ୟ-କୁଶଳତା ସହ ଯୋଡ଼ାଯାଏ।'
      }
    });
  }

  // 2. Gaja Kesari Yoga
  const jupFromMoon = ((jupiterHouse - moonHouse + 12) % 12) + 1;
  if ([1, 4, 7, 10].includes(jupFromMoon)) {
    yogas.push({
      id: 'gaja_kesari',
      name: { en: 'Gaja Kesari Yoga', hi: 'गजकेसरी महायोग', or: 'ଗଜକେଶରୀ ମହାଯୋଗ' },
      type: 'Rajayoga',
      description: {
        en: `Jupiter in Kendra (${formatHouseOrdinal(jupFromMoon, 'en')}) from the Moon.`,
        hi: `गुरु चंद्र से केंद्र में हैं: ${formatHouseOrdinal(jupFromMoon, 'hi')} स्थान।`,
        or: `ଗୁରୁ ଚନ୍ଦ୍ରଙ୍କଠାରୁ କେନ୍ଦ୍ରରେ ଅଛନ୍ତି: ${formatHouseOrdinal(jupFromMoon, 'or')} ସ୍ଥାନ।`
      },
      planetsInvolved: ['Guru', 'Chandra'],
      effect: {
        en: 'By tradition linked with good name, good sense and respect.',
        hi: 'परंपरा में इसे यश, सद्बुद्धि और मान से जोड़ा जाता है।',
        or: 'ପରମ୍ପରାରେ ଏହାକୁ ଯଶ, ସଦବୁଦ୍ଧି ଓ ସମ୍ମାନ ସହ ଯୋଡ଼ାଯାଏ।'
      }
    });
  }

  // 3. Pancha Mahapurusha Yogas (Exalted, Moolatrikona, or Own in Kendra)
  const kendras = [1, 4, 7, 10];
  const isMahapurushaDignity = (d: PlanetPosition['dignity']) =>
    d === 'Exalted' || d === 'Moolatrikona' || d === 'Own';

  if (kendras.includes(marsHouse) && isMahapurushaDignity(planets.Mangala.dignity)) {
    yogas.push({
      id: 'ruchaka',
      name: { en: 'Ruchaka Mahapurusha Yoga', hi: 'रुचक महापुरुष योग', or: 'ରୁଚକ ମହାପୁରୁଷ ଯୋଗ' },
      type: 'Rajayoga',
      description: {"en":"Mars stands in a Kendra house in its own, Moolatrikona or exalted sign.","hi":"मंगल केंद्र भाव में स्वराशि, मूलत्रिकोण या उच्च राशि में हैं।","or":"ମଙ୍ଗଳ କେନ୍ଦ୍ର ଭାବରେ ସ୍ୱରାଶି, ମୂଳତ୍ରିକୋଣ ବା ଉଚ୍ଚ ରାଶିରେ ଅଛନ୍ତି।"},
      planetsInvolved: ['Mangala'],
      effect: {"en":"By tradition linked with courage, leadership and land.","hi":"परंपरा में इसे साहस, नेतृत्व और भूमि से जोड़ा जाता है।","or":"ପରମ୍ପରାରେ ଏହାକୁ ସାହସ, ନେତୃତ୍ୱ ଓ ଭୂମି ସହ ଯୋଡ଼ାଯାଏ।"}
    });
  }

  if (kendras.includes(jupiterHouse) && isMahapurushaDignity(planets.Guru.dignity)) {
    yogas.push({
      id: 'hamsa',
      name: { en: 'Hamsa Mahapurusha Yoga', hi: 'हंस महापुरुष योग', or: 'ହଂସ ମହାପୁରୁଷ ଯୋଗ' },
      type: 'Rajayoga',
      description: {"en":"Jupiter stands in a Kendra house in its own, Moolatrikona or exalted sign.","hi":"गुरु केंद्र भाव में स्वराशि, मूलत्रिकोण या उच्च राशि में हैं।","or":"ଗୁରୁ କେନ୍ଦ୍ର ଭାବରେ ସ୍ୱରାଶି, ମୂଳତ୍ରିକୋଣ ବା ଉଚ୍ଚ ରାଶିରେ ଅଛନ୍ତି।"},
      planetsInvolved: ['Guru'],
      effect: {"en":"By tradition linked with learning and dharma.","hi":"परंपरा में इसे विद्या और धर्म से जोड़ा जाता है।","or":"ପରମ୍ପରାରେ ଏହାକୁ ବିଦ୍ୟା ଓ ଧର୍ମ ସହ ଯୋଡ଼ାଯାଏ।"}
    });
  }

  if (kendras.includes(venusHouse) && isMahapurushaDignity(planets.Shukra.dignity)) {
    yogas.push({
      id: 'malavya',
      name: { en: 'Malavya Mahapurusha Yoga', hi: 'मालव्य महापुरुष योग', or: 'ମାଲବ୍ୟ ମହାପୁରୁଷ ଯୋଗ' },
      type: 'Rajayoga',
      description: {"en":"Venus stands in a Kendra house in its own, Moolatrikona or exalted sign.","hi":"शुक्र केंद्र भाव में स्वराशि, मूलत्रिकोण या उच्च राशि में हैं।","or":"ଶୁକ୍ର କେନ୍ଦ୍ର ଭାବରେ ସ୍ୱରାଶି, ମୂଳତ୍ରିକୋଣ ବା ଉଚ୍ଚ ରାଶିରେ ଅଛନ୍ତି।"},
      planetsInvolved: ['Shukra'],
      effect: {"en":"By tradition linked with art, beauty and comfort.","hi":"परंपरा में इसे कला, सौंदर्य और सुख-साधन से जोड़ा जाता है।","or":"ପରମ୍ପରାରେ ଏହାକୁ କଳା, ସୌନ୍ଦର୍ଯ୍ୟ ଓ ସୁଖ-ସାଧନ ସହ ଯୋଡ଼ାଯାଏ।"}
    });
  }

  if (moonHouse === marsHouse) {
    yogas.push({
      id: 'chandra_mangala',
      name: { en: 'Chandra-Mangala Dhana Yoga', hi: 'चन्द्र-मंगल धन योग', or: 'ଚନ୍ଦ୍ର-ମଙ୍ଗଳ ଧନ ଯୋଗ' },
      type: 'Auspicious',
      description: {"en":"The Moon and Mars stand together in one house.","hi":"चंद्र और मंगल एक ही भाव में हैं।","or":"ଚନ୍ଦ୍ର ଓ ମଙ୍ଗଳ ଗୋଟିଏ ଭାବରେ ଅଛନ୍ତି।"},
      planetsInvolved: ['Chandra', 'Mangala'],
      effect: {"en":"By tradition linked with enterprise and earning by one's own effort.","hi":"परंपरा में इसे उद्यम और अपने परिश्रम की कमाई से जोड़ा जाता है।","or":"ପରମ୍ପରାରେ ଏହାକୁ ଉଦ୍ୟମ ଓ ନିଜ ପରିଶ୍ରମର ରୋଜଗାର ସହ ଯୋଡ଼ାଯାଏ।"}
    });
  }

  if (jupiterHouse === rahuHouse) {
    yogas.push({
      id: 'guru_chandal',
      name: { en: 'Guru-Chandal Yoga', hi: 'गुरु-चांडाल योग', or: 'ଗୁରୁ-ଚାଣ୍ଡାଳ ଦୋଷ' },
      type: 'Inauspicious',
      description: {"en":"Jupiter and Rahu stand together in one house.","hi":"गुरु और राहु एक ही भाव में हैं।","or":"ଗୁରୁ ଓ ରାହୁ ଗୋଟିଏ ଭାବରେ ଅଛନ୍ତି।"},
      planetsInvolved: ['Guru', 'Rahu'],
      effect: {"en":"By tradition linked with wavering opinions; honouring teachers and Gayatri Japa are named for it.","hi":"परंपरा में इसे विचारों की दुविधा से जोड़ा जाता है; इसके लिए गुरुजनों का आदर और गायत्री जप बताया जाता है।","or":"ପରମ୍ପରାରେ ଏହାକୁ ବିଚାରର ଦ୍ୱନ୍ଦ୍ୱ ସହ ଯୋଡ଼ାଯାଏ; ଏଥିପାଇଁ ଗୁରୁଜନଙ୍କ ସମ୍ମାନ ଓ ଗାୟତ୍ରୀ ଜପ କୁହାଯାଏ।"}
    });
  }

  return yogas;
}

/**
 * The six life readings: what stands in this chart, then what the tradition reads
 * from that place. No promises, no ages.
 */
export function generateLifePredictions(
  ascSign: ZodiacSign,
  moonSign: ZodiacSign,
  currentMahadasha: PlanetName,
  planets?: Record<PlanetName, PlanetPosition>,
  ascSignIndex?: number
): LifePredictions {
  const ascIdx = ascSignIndex ?? ZODIAC_SIGNS.indexOf(ascSign);
  const lordOfHouse = (h: number): PlanetName => RASHI_LORDS[ZODIAC_SIGNS[(ascIdx + h - 1) % 12]];
  const lordAt = (h: number): Tri => {
    const at = placeOf(lordOfHouse(h), planets);
    return {
      en: `Lord of the ${formatHouseOrdinal(h, 'en')} house: ${at.en}.`,
      hi: `${formatHouseOrdinal(h, 'hi')} भाव के स्वामी: ${at.hi}।`,
      or: `${formatHouseOrdinal(h, 'or')} ଭାବର ସ୍ୱାମୀ: ${at.or}।`,
    };
  };
  const join = (...parts: Tri[]): Tri => ({
    en: parts.map((p) => p.en).join(' '),
    hi: parts.map((p) => p.hi).join(' '),
    or: parts.map((p) => p.or).join(' '),
  });
  const lagnaMoon: Tri = {
    en: `Lagna ${getLocalizedSign(ascSign, 'en')}, Moon sign ${getLocalizedSign(moonSign, 'en')}.`,
    hi: `लग्न ${getLocalizedSign(ascSign, 'hi')}, चंद्र राशि ${getLocalizedSign(moonSign, 'hi')}।`,
    or: `ଲଗ୍ନ ${getLocalizedSign(ascSign, 'or')}, ଚନ୍ଦ୍ର ରାଶି ${getLocalizedSign(moonSign, 'or')}।`,
  };
  const maha: Tri = {
    en: `Running Mahadasha: ${getLocalizedPlanet(currentMahadasha, 'en')}.`,
    hi: `चालू महादशा: ${getLocalizedPlanet(currentMahadasha, 'hi')}।`,
    or: `ଚାଲୁ ମହାଦଶା: ${getLocalizedPlanet(currentMahadasha, 'or')}।`,
  };
  const ketu = placeOf('Ketu', planets);
  const venus = placeOf('Shukra', planets);
  const dot = (t: Tri): Tri => ({ en: `${t.en}.`, hi: `${t.hi}।`, or: `${t.or}।` });
  return {
    personality: join(lagnaMoon, lordAt(1), AREA_RULE.nature),
    career: join(lordAt(10), maha, AREA_RULE.career),
    wealth: join(lordAt(2), lordAt(11), AREA_RULE.wealth),
    relationships: join(lordAt(7), dot(venus), AREA_RULE.marriage),
    health: join(lordAt(1), AREA_RULE.health),
    spirituality: join(lordAt(9), dot(ketu), AREA_RULE.dharma),
  };
}

export function calculateBirthChart(
  nativeName: string = 'Native',
  birthDateLocal: Date = new Date(),
  latitude: number = 28.6139,
  longitude: number = 77.2090,
  birthPlace: string = 'New Delhi, Delhi',
  gender: string = 'male',
  timezoneOffsetHours: number = 5.5
): BirthChartData {
  const safeBirthDate =
    birthDateLocal instanceof Date && Number.isFinite(birthDateLocal.getTime())
      ? birthDateLocal
      : new Date();
  const safeLat = Number.isFinite(latitude) ? Math.max(-89.9, Math.min(89.9, latitude)) : 28.6139;
  const safeLon = Number.isFinite(longitude) ? Math.max(-180, Math.min(180, longitude)) : 77.2090;
  const safeTz = Number.isFinite(timezoneOffsetHours) ? timezoneOffsetHours : 5.5;
  birthDateLocal = safeBirthDate;
  latitude = safeLat;
  longitude = safeLon;
  timezoneOffsetHours = safeTz;

  const jd = getJulianDay(birthDateLocal);
  const ayanamsa = getLahiriAyanamsha(jd);
  const asc = calculateAscendant(birthDateLocal, latitude, longitude);
  const rawPlanets = calculatePlanetaryPositions(birthDateLocal);

  const planetList: { name: PlanetName; long: number }[] = [
    { name: 'Surya', long: rawPlanets.sun },
    { name: 'Chandra', long: rawPlanets.moon },
    { name: 'Mangala', long: rawPlanets.mars },
    { name: 'Budha', long: rawPlanets.mercury },
    { name: 'Guru', long: rawPlanets.jupiter },
    { name: 'Shukra', long: rawPlanets.venus },
    { name: 'Shani', long: rawPlanets.saturn },
    { name: 'Rahu', long: rawPlanets.rahu },
    { name: 'Ketu', long: rawPlanets.ketu },
  ];

  const planetsRecord: Partial<Record<PlanetName, PlanetPosition>> = {};

  const houses: HouseInfo[] = [];
  for (let h = 1; h <= 12; h++) {
    const signIdx = (asc.signIndex + (h - 1)) % 12;
    houses.push({
      houseNumber: h,
      sign: ZODIAC_SIGNS[signIdx],
      signIndex: signIdx,
      degree: signIdx * 30,
      planets: []
    });
  }

  const navamshaAsc = calculateNavamshaSign(asc.degree);
  const navamshaHouses: HouseInfo[] = [];
  for (let h = 1; h <= 12; h++) {
    const signIdx = (navamshaAsc.signIndex + (h - 1)) % 12;
    navamshaHouses.push({
      houseNumber: h,
      sign: ZODIAC_SIGNS[signIdx],
      signIndex: signIdx,
      degree: signIdx * 30,
      planets: []
    });
  }

  for (const p of planetList) {
    const normLong = normalizeDegrees(p.long);
    const signIndex = Math.floor(normLong / 30) % 12;
    const degreeInSign = normLong % 30;
    let totalSec = Math.round(degreeInSign * 3600);
    if (totalSec >= 30 * 3600) totalSec = 30 * 3600 - 1;
    const deg = Math.floor(totalSec / 3600);
    const min = Math.floor((totalSec % 3600) / 60);
    const sec = totalSec % 60;

    const nakshatraExact = normLong / (360 / 27);
    const nakIndex = ((Math.floor(nakshatraExact) % 27) + 27) % 27;
    const pada = Math.min(4, Math.floor((nakshatraExact - Math.floor(nakshatraExact)) * 4) + 1);

    const houseNumber = ((signIndex - asc.signIndex + 12) % 12) + 1;
    houses[houseNumber - 1].planets.push(p.name);

    const navSign = calculateNavamshaSign(normLong);
    const navHouseNumber = ((navSign.signIndex - navamshaAsc.signIndex + 12) % 12) + 1;
    navamshaHouses[navHouseNumber - 1].planets.push(p.name);

    const isRetrograde = p.name === 'Rahu' || p.name === 'Ketu'
      ? true // lunar nodes are always mean-retrograde
      : ((rawPlanets.isRetrograde as any)?.[{ Surya: 'sun', Chandra: 'moon', Mangala: 'mars', Budha: 'mercury', Guru: 'jupiter', Shukra: 'venus', Shani: 'saturn' }[p.name as 'Surya' | 'Chandra' | 'Mangala' | 'Budha' | 'Guru' | 'Shukra' | 'Shani']] ?? false);

    // Surya Siddhanta combustion (Astangata) orbs — narrower for retrograde Mercury (12°) & Venus (8°)
    let isCombust = false;
    if (p.name !== 'Surya' && p.name !== 'Rahu' && p.name !== 'Ketu') {
      const sunDist = Math.abs(normalizeDegrees(normLong - rawPlanets.sun));
      const minSunDist = Math.min(sunDist, 360 - sunDist);
      const combustionLimits: Record<string, number> = {
        Chandra: 12,
        Mangala: 17,
        Budha: isRetrograde ? 12 : 14,
        Guru: 11,
        Shukra: isRetrograde ? 8 : 10,
        Shani: 15
      };
      if (minSunDist <= (combustionLimits[p.name] || 10)) {
        isCombust = true;
      }
    }

    const dignity = evaluatePlanetSignDignity(p.name, signIndex, degreeInSign);

    planetsRecord[p.name] = {
      planet: p.name,
      sign: ZODIAC_SIGNS[signIndex],
      signIndex,
      // Never rounded here: the KP sub-lord, the Avastha and the Chara Karakas are read from these
      longitude: normLong,
      degreeInSign,
      deg,
      min,
      sec,
      nakshatra: NAKSHATRA_NAMES[nakIndex] || NAKSHATRA_NAMES[0],
      nakshatraIndex: nakIndex + 1,
      pada,
      house: houseNumber,
      isRetrograde,
      isCombust,
      dignity,
      navamshaSign: navSign.sign
    };
  }

  const typedPlanets = planetsRecord as Record<PlanetName, PlanetPosition>;
  const dashas = calculateVimshottariDashas(rawPlanets.moon, birthDateLocal, timezoneOffsetHours);
  const now = new Date();
  const nowMs = now.getTime();
  let currentMahadasha = dashas[0]?.planet || 'Guru';
  let currentAntardasha = dashas[0]?.subDashas?.[0]?.planet || 'Shani';
  let currentPratyantardasha: PlanetName = dashas[0]?.subDashas?.[0]?.subDashas?.[0]?.planet || 'Budha';
  let currentSookshmasha: PlanetName | undefined = undefined;
  let currentPranadasha: PlanetName | undefined = undefined;
  let activeDashaStart = dashas[0]?.startDate || '';
  let activeDashaEnd = dashas[0]?.endDate || '';
  let activeDashaStartMs = dashas[0]?.startMs ?? Date.parse((dashas[0]?.startDate || '1970-01-01') + 'T00:00:00Z');
  let activeDashaEndMs = dashas[0]?.endMs ?? Date.parse((dashas[0]?.endDate || '1970-01-01') + 'T23:59:59Z');

  const getMsBounds = (p: { startDate: string; endDate: string; startMs?: number; endMs?: number }): [number, number] => [
    typeof p.startMs === 'number' ? p.startMs : Date.parse(p.startDate + 'T00:00:00Z'),
    typeof p.endMs === 'number' ? p.endMs : Date.parse(p.endDate + 'T23:59:59Z')
  ];

  for (const d of dashas) {
    const [s, e] = getMsBounds(d);
    if (nowMs >= s && nowMs <= e) {
      currentMahadasha = d.planet;
      activeDashaStart = d.startDate;
      activeDashaEnd = d.endDate;
      activeDashaStartMs = s;
      activeDashaEndMs = e;
      if (d.subDashas) {
        for (const sub of d.subDashas) {
          const [subs, sube] = getMsBounds(sub);
          if (nowMs >= subs && nowMs <= sube) {
            currentAntardasha = sub.planet;
            activeDashaStart = sub.startDate;
            activeDashaEnd = sub.endDate;
            activeDashaStartMs = subs;
            activeDashaEndMs = sube;
            if (sub.subDashas) {
              for (const pSub of sub.subDashas) {
                const [ps, pe] = getMsBounds(pSub);
                if (nowMs >= ps && nowMs <= pe) {
                  currentPratyantardasha = pSub.planet;
                  if (pSub.subDashas) {
                    for (const sSub of pSub.subDashas) {
                      const [ss, se] = getMsBounds(sSub);
                      if (nowMs >= ss && nowMs <= se) {
                        currentSookshmasha = sSub.planet;
                        if (sSub.subDashas) {
                          for (const nSub of sSub.subDashas) {
                            const [ns, ne] = getMsBounds(nSub);
                            if (nowMs >= ns && nowMs <= ne) {
                              currentPranadasha = nSub.planet;
                              break;
                            }
                          }
                        }
                        break;
                      }
                    }
                  }
                  break;
                }
              }
            }
            break;
          }
        }
      }
      break;
    }
  }

  // 1. All 16 Parashari Shodashavarga Divisional Charts (D1 - D60)
  const vargas = calculateAllShodashavargas(asc.degree, planetList);

  // 2. Classical Shadbala (6-Fold Planetary Strength)
  const mcSidereal = calculateMidheaven(birthDateLocal, longitude);
  const shadbala = calculateShadbala(
    typedPlanets,
    birthDateLocal,
    asc.degree,
    latitude,
    longitude,
    timezoneOffsetHours,
    mcSidereal
  );

  // 3. Full Bhinna & Sarva Ashtakavarga Matrix (337 Bindus) — authentic BPHS Ch.66
  const ashtakavarga = calculateFullAshtakavarga(typedPlanets, asc.signIndex);

  // 4. Jaimini Astrology (Chara Karakas, Arudha Lagna, Upapada Lagna, Karakamsha)
  const jaimini = calculateJaiminiAstrology(typedPlanets, asc.signIndex);

  // 5. Bhava Chalit Sripati Cuspal Bounds & Shifted Planets (using true Sidereal Midheaven MC)
  const bhavaChalit = calculateBhavaChalit(asc.degree, typedPlanets, mcSidereal);

  // 6. 50+ Classical Yogas, Kala Sarpa, Manglik Dosha, Sade Sati Chronometer
  const { yogas: advYogas, kalaSarpa, manglik, sadeSati } = calculateAdvancedYogasAndDoshas(
    typedPlanets,
    asc.signIndex,
    typedPlanets.Chandra.signIndex
  );

  const baseLineYogas = detectVedicYogas(typedPlanets, houses);
  const combinedYogasMap = new Map<string, VedicYoga>();
  for (const y of [...advYogas, ...baseLineYogas]) {
    if (!combinedYogasMap.has(y.id)) {
      combinedYogasMap.set(y.id, y);
    }
  }
  const allYogas = Array.from(combinedYogasMap.values());

  // 7. Authentic Vedic & Regional Remedies (State-accurate: prevents Chhattisgarh/AP/WB/JH/NRI false Odisha positives)
  const inferredBirthState = inferStateFromLocation({
    nameEn: birthPlace,
    lat: latitude,
    lon: longitude,
  });
  const explicitOdisha =
    /odisha|orissa|puri|bhubaneswar|cuttack|sambalpur|berhampur|rourkela|balasore|jajpur|bhadrak|baripada|koraput|balangir|kendrapara|raghunathpur|ଓଡ଼ିଶା|ପୁରୀ|ଭୁବନେଶ୍ୱର|କଟକ|ରଘୁନାଥପୁର|ओडिशा|पुरी|भुवनेश्वर|कटक/i.test(
      birthPlace
    );
  const explicitNonOdisha =
    /chhattisgarh|raipur|bilaspur|andhra|srikakulam|vizianagaram|visakhapatnam|west bengal|kolkata|kharagpur|midnapore|digha|jharkhand|ranchi|jamshedpur|chaibasa|rajasthan|jaipur|delhi|mumbai|maharashtra|pune|chennai|tamil nadu|karnataka|bengaluru|telangana|hyderabad|uttar pradesh|varanasi|lucknow|bihar|patna|gujarat|ahmedabad|kerala|kochi|madhya pradesh|bhopal|indore|punjab|haryana|assam|guwahati|himachal|uttarakhand|goa|sikkim|tripura|manipur|nagaland|mizoram|meghalaya|arunachal|jammu|kashmir|ladakh|chandigarh|puducherry|london|new york|dubai|singapore|toronto|sydney|kathmandu|nepal|usa|uk|uae|australia|canada/i.test(
      birthPlace
    );
  const inOdishaGeoBox =
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    latitude >= 17.75 &&
    latitude <= 22.6 &&
    longitude >= 81.35 &&
    longitude <= 87.55;
  const isOdishaRegion = explicitNonOdisha
    ? false
    : explicitOdisha || (inferredBirthState === 'Odisha' && inOdishaGeoBox);
  const remedies = calculateVedicRemedies(
    asc.signIndex,
    typedPlanets,
    shadbala,
    kalaSarpa,
    manglik,
    sadeSati,
    isOdishaRegion
  );

  // 8. Gochara (Live Transit) Overlay on Natal Chart
  const gochara = calculateLiveGochara(
    birthDateLocal,
    asc.signIndex,
    typedPlanets.Chandra.signIndex,
    ashtakavarga.sarvashtakavarga,
    timezoneOffsetHours
  );
  gochara.sadeSati = sadeSati; // Keep sync with exact Sade Sati status

  const moonSign = typedPlanets.Chandra.sign;
  const predictions = generateLifePredictions(asc.sign, moonSign, currentMahadasha, typedPlanets, asc.signIndex);

  // 9. Authentic Avakhada Chakra & Ghataka Warnings
  const avakhada = calculateAvakhadaChakra(typedPlanets.Chandra.longitude, moonSign);
  const ghataka = calculateGhatakaChakra(moonSign, gender);

  // 10. 12 Bhavas Comprehensive Predictive Encyclopedia
  const bhavaAnalysis = calculateDetailedBhavaAnalysis(
    typedPlanets,
    houses,
    ashtakavarga.sarvashtakavarga,
    asc.signIndex
  );

  // 11. Planetary Avasthas (Baladi, Deeptadi, Jagradadi)
  const planetaryAvasthas = calculatePlanetaryAvasthas(typedPlanets);

  // 12. Krishnamurti Paddhati (KP 249 Sub-Lord System)
  const kpSystem = calculateKpSystem(
    asc.degree,
    typedPlanets,
    calculatePlacidusCusps(birthDateLocal, latitude, longitude) ?? bhavaChalit.cusps.map(c => c.bhavaMadhya)
  );

  // 13. Daily Personal Astro Guide (Live Tarabala, Chandrabala & Guidelines)
  const chandraTransit = gochara.planets.Chandra;
  const transitMoonLon = chandraTransit.signIndex * 30 + chandraTransit.degreeInSign;
  const dailyGuide = calculateDailyPersonalGuide(
    typedPlanets.Chandra.longitude,
    moonSign,
    transitMoonLon,
    chandraTransit.sign,
    timezoneOffsetHours,
    undefined,
    latitude,
    longitude
  );

  // 14. Janma Panchanga 5 Primordial Birth Pillars + Real 9-Graha Elemental Tattva Balance
  const janmaPanchanga = calculateJanmaPanchanga(
    typedPlanets.Surya.longitude,
    typedPlanets.Chandra.longitude,
    birthDateLocal,
    latitude,
    longitude,
    timezoneOffsetHours,
    typedPlanets,
    asc.signIndex
  );

  // 15. Parashari Vimsopaka Bala (20-Point Divisional Strength) & Ishta/Kashta Phala
  const vimsopakaBala = calculateVimsopakaBala(typedPlanets, vargas, shadbala, getLahiriAyanamsha(getJulianDay(birthDateLocal)));

  // 16. Bhrigu Nandi Nadi (BNN) Conjunctions & Trinal Karmic Combinations
  const nadiAstrology = calculateBhriguNandiNadi(typedPlanets);

  // 17. Nakshatra Sacred Lore (Sacred Tree / Vriksha, Deity, Totem & Pada Destiny)
  const nakshatraSacred = calculateNakshatraSacredLore(typedPlanets.Chandra.longitude);

  // 18. Comprehensive 6-Domain Life Chapters (Career, Wealth, Marriage, Health, Education, Moksha)
  const lifeDomains = calculateComprehensiveLifeDomains(
    typedPlanets,
    houses,
    asc.signIndex,
    ashtakavarga.sarvashtakavarga,
    dashas,
    birthDateLocal
  );

  // 19. Special Lagnas & Upagrahas (Śrī, Indu, Hora, Ghāti, Prānapada, Karakamsha, Mandi, Gulika)
  const specialLagnas = calculateSpecialLagnas(
    birthDateLocal,
    asc.degree,
    typedPlanets,
    undefined,
    latitude,
    longitude,
    timezoneOffsetHours
  );

  const tzMins = Math.round(timezoneOffsetHours * 60);
  const tzSign = tzMins >= 0 ? '+' : '-';
  const absTzMins = Math.abs(tzMins);
  const tzHH = String(Math.floor(absTzMins / 60)).padStart(2, '0');
  const tzMM = String(absTzMins % 60).padStart(2, '0');
  const localCivilDate = new Date(birthDateLocal.getTime() + tzMins * 60000);
  const localIsoDateTime = `${localCivilDate.toISOString().slice(0, 19)}${tzSign}${tzHH}:${tzMM}`;

  return {
    nativeName,
    gender,
    dateTime: localIsoDateTime,
    birthPlace,
    latitude,
    longitude,
    timezone: timezoneOffsetHours,
    ayanamsa: Math.round(ayanamsa * 1000) / 1000,
    ascendantDegree: Math.round(asc.degree * 100) / 100,
    ascendantSign: asc.sign,
    ascendantSignIndex: asc.signIndex,
    planets: typedPlanets,
    houses,
    navamshaHouses,
    vargas,
    shadbala,
    ashtakavarga,
    jaimini,
    bhavaChalit,
    kalaSarpa,
    manglik,
    remedies,
    gochara,
    avakhada,
    ghataka,
    bhavaAnalysis,
    planetaryAvasthas,
    kpSystem,
    dailyGuide,
    janmaPanchanga,
    vimsopakaBala,
    nadiAstrology,
    nakshatraSacred,
    lifeDomains,
    specialLagnas,
    currentDasha: {
      mahadasha: currentMahadasha,
      antardasha: currentAntardasha,
      pratyantardasha: currentPratyantardasha,
      sookshmasha: currentSookshmasha,
      pranadasha: currentPranadasha,
      startDate: activeDashaStart,
      endDate: activeDashaEnd,
      progressPercentage: (() => {
        if (activeDashaEndMs > activeDashaStartMs && nowMs >= activeDashaStartMs && nowMs <= activeDashaEndMs) {
          return Math.round(((nowMs - activeDashaStartMs) / (activeDashaEndMs - activeDashaStartMs)) * 100);
        }
        return nowMs > activeDashaEndMs ? 100 : 0;
      })()
    },
    dashas,
    yogas: allYogas,
    predictions
  };
}