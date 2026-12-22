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
          ? 'Uncombust Sun and Mercury conjunction in house ' + sunHouse + ' creates supreme intellect, administrative acumen, and public honor.'
          : 'Sun and Mercury unite in house ' + sunHouse + (isMercCombust ? ' (Mercury combust)' : '') + ', granting analytical skill perfected through steady practice.',
        hi: isFullRajayoga
          ? 'सूर्य एवं अस्त-मुक्त बुध की युति तीक्ष्ण बुद्धि, प्रशासनिक कुशलता और मान-प्रतिष्ठा प्रदान करती है।'
          : 'सूर्य एवं बुध की युति विश्लेषणात्मक क्षमता देती है जो धैर्य व अभ्यास से फलित होती है।',
        or: isFullRajayoga
          ? 'ସୂର୍ଯ୍ୟ ଏବଂ ଅସ୍ତ-ମୁକ୍ତ ବୁଧଙ୍କ ଏକତ୍ର ଅବସ୍ଥାନ ଉଚ୍ଚ ବୁଦ୍ଧିମତ୍ତା, ପ୍ରଶାସନିକ ସଫଳତା ଓ ସମ୍ମାନ ପ୍ରଦାନ କରେ।'
          : 'ସୂର୍ଯ୍ୟ ଓ ବୁଧଙ୍କ ଯୁତି ବିଶ୍ଳେଷଣ କ୍ଷମତା ଦିଏ ଯାହା ନିରନ୍ତର ଅଭ୍ୟାସ ଦ୍ୱାରା ସଫଳତା ଆଣେ।'
      },
      planetsInvolved: ['Surya', 'Budha'],
      effect: {
        en: 'High intellectual acumen, analytical clarity, and career progress.',
        hi: 'उच्च बौद्धिक क्षमता एवं शासकीय/बौद्धिक कार्यों में सफलता।',
        or: 'ଉଚ୍ଚ ବିଦ୍ୟା, ବିଶ୍ଳେଷଣ କ୍ଷମତା ଓ କର୍ମ ସଫଳତା।'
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
        en: `Jupiter in Kendra (${formatHouseOrdinal(jupFromMoon, 'en')}) from Moon grants high wisdom, noble status, enduring wealth, and spiritual grace.`,
        hi: 'चन्द्रमा से केंद्र में गुरु की स्थिति उत्तम यश, सद्बुद्धि और अखण्ड ऐश्वर्य देती है।',
        or: 'ଚନ୍ଦ୍ରଙ୍କ ଠାରୁ କେନ୍ଦ୍ରରେ ଗୁରୁ ବିଦ୍ୟମାନ। ଏହା ସମାଜରେ ଉଚ୍ଚ ପ୍ରତିଷ୍ଠା ଓ ଐଶ୍ୱର୍ଯ୍ୟ ଦିଏ।'
      },
      planetsInvolved: ['Guru', 'Chandra'],
      effect: {
        en: 'Overcomes adversities like a lion, blessed with virtues and righteous legacy.',
        hi: 'शत्रुओं पर विजय, आध्यात्मिक उत्थान एवं यशस्वी जीवन।',
        or: 'ସମସ୍ତ ବାଧାବିଘ୍ନ ଜୟ, ଆଧ୍ୟାତ୍ମିକ ଉନ୍ନତି ଓ ନିଷ୍କଳଙ୍କ ଯଶ।'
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
      description: { en: 'Mars in Kendra in own/moolatrikona/exalted sign grants supreme courage, leadership, and landed property.', hi: 'मंगल का केंद्र में स्वराशि/मूलत्रिकोण/उच्च होना शौर्य और भूमि लाभ देता है।', or: 'ମଙ୍ଗଳଙ୍କ କେନ୍ଦ୍ରରେ ଶକ୍ତିଶାଳୀ ସ୍ଥିତି ଯୋଗୁଁ ଅପାର ସାହସ ଓ ଭୂସମ୍ପତ୍ତି ଲାଭ।' },
      planetsInvolved: ['Mangala'],
      effect: { en: 'Fearless executive leader, victory over rivals.', hi: 'साहसी नेतृत्व एवं पराक्रम।', or: 'ସାହସିକ ନେତୃତ୍ୱ ଓ ବିଜୟ।' }
    });
  }

  if (kendras.includes(jupiterHouse) && isMahapurushaDignity(planets.Guru.dignity)) {
    yogas.push({
      id: 'hamsa',
      name: { en: 'Hamsa Mahapurusha Yoga', hi: 'हंस महापुरुष योग', or: 'ହଂସ ମହାପୁରୁଷ ଯୋଗ' },
      type: 'Rajayoga',
      description: { en: 'Jupiter in Kendra in own/moolatrikona/exalted sign bestows spiritual majesty, ethical purity, and supreme counsel.', hi: 'बृहस्पति की केंद्र में उच्च/मूलत्रिकोण/स्वक्षेत्री स्थिति अध्यात्म और सात्विक तेज देती है।', or: 'ଗୁରୁଙ୍କ କେନ୍ଦ୍ରରେ ଉଚ୍ଚ/ସ୍ୱକ୍ଷେତ୍ରୀ ଅବସ୍ଥାନ ହେତୁ ସାତ୍ତ୍ୱିକ ଜ୍ଞାନ ଓ ଧର୍ମନିଷ୍ଠା।' },
      planetsInvolved: ['Guru'],
      effect: { en: 'Revered scholar, righteous conduct, spiritual awakening.', hi: 'विद्वान एवं धर्मात्मा व्यक्तित्व।', or: 'ଜ୍ଞାନୀ, ବିଦ୍ୱାନ ଓ ଧାର୍ମିକ ଜୀବନ।' }
    });
  }

  if (kendras.includes(venusHouse) && isMahapurushaDignity(planets.Shukra.dignity)) {
    yogas.push({
      id: 'malavya',
      name: { en: 'Malavya Mahapurusha Yoga', hi: 'मालव्य महापुरुष योग', or: 'ମାଲବ୍ୟ ମହାପୁରୁଷ ଯୋଗ' },
      type: 'Rajayoga',
      description: { en: 'Venus in Kendra in own/moolatrikona/exalted sign brings artistic genius, luxuries, and matrimonial bliss.', hi: 'शुक्र का केंद्र में बलवान होना कला, ऐश्वर्य और दांपत्य सुख प्रदान करता है।', or: 'ଶୁକ୍ରଙ୍କ କେନ୍ଦ୍ରରେ ସ୍ୱକ୍ଷେତ୍ରୀ ହେବା ଦ୍ୱାରା କଳାତ୍ମକ ପ୍ରତିଭା ଓ ଭୋଗବିଳାସ ପ୍ରାପ୍ତି।' },
      planetsInvolved: ['Shukra'],
      effect: { en: 'Artistic mastery, comfortable lifestyle, charismatic presence.', hi: 'समृद्ध एवं कलात्मक जीवन।', or: 'ସୁନ୍ଦର ବ୍ୟକ୍ତିତ୍ୱ ଓ ପ୍ରଚୁର ଐଶ୍ୱର୍ଯ୍ୟ।' }
    });
  }

  if (moonHouse === marsHouse) {
    yogas.push({
      id: 'chandra_mangala',
      name: { en: 'Chandra-Mangala Dhana Yoga', hi: 'चन्द्र-मंगल धन योग', or: 'ଚନ୍ଦ୍ର-ମଙ୍ଗଳ ଧନ ଯୋଗ' },
      type: 'Auspicious',
      description: { en: 'Moon and Mars conjunction generates great commercial enterprise and self-made assets.', hi: 'चन्द्र और मंगल की युति स्वप्रयासों से अपार धनार्जन कराती है।', or: 'ଚନ୍ଦ୍ର ଓ ମଙ୍ଗଳଙ୍କ ମିଳନ ଉଦ୍ୟମଶୀଳତା ଓ ଧନସମ୍ପଦ ସୃଷ୍ଟି କରେ।' },
      planetsInvolved: ['Chandra', 'Mangala'],
      effect: { en: 'Financial enterprise, bold investment acumen, steady prosperity.', hi: 'व्यापारिक सफलता एवं आर्थिक समृद्धि।', or: 'ବ୍ୟବସାୟରେ ପ୍ରଚୁର ଲାଭ ଓ ସ୍ୱାବଲମ୍ବନ।' }
    });
  }

  if (jupiterHouse === rahuHouse) {
    yogas.push({
      id: 'guru_chandal',
      name: { en: 'Guru-Chandal Yoga', hi: 'गुरु-चांडाल योग', or: 'ଗୁରୁ-ଚାଣ୍ଡାଳ ଦୋଷ' },
      type: 'Inauspicious',
      description: { en: 'Jupiter and Rahu conjunction creates unconventional thought; regular Gayatri sadhana recommended.', hi: 'गुरु और राहु की युति वैचारिक द्वंद्व उत्पन्न करती है; गुरु साधना आवश्यक।', or: 'ଗୁରୁ ଓ ରାହୁଙ୍କ ଏକତ୍ର ଅବସ୍ଥାନ ହେତୁ ବୈଚାରିକ ଅସ୍ଥିରତା; ଗୁରୁ ଉପାସନା ଶୁଭଙ୍କର।' },
      planetsInvolved: ['Guru', 'Rahu'],
      effect: { en: 'Need regular Gayatri Japa and honoring preceptors.', hi: 'नियमित गुरु पूजन एवं गायत्री जप से शांति।', or: 'ନିୟମିତ ଗାୟତ୍ରୀ ଜପ ଓ ଗୁରୁ ଆଶୀର୍ବାଦ ନିଅନ୍ତୁ।' }
    });
  }

  return yogas;
}

export function generateLifePredictions(
  ascSign: ZodiacSign,
  moonSign: ZodiacSign,
  currentMahadasha: PlanetName,
  planets?: Record<PlanetName, PlanetPosition>,
  ascSignIndex?: number,
  isOdishaRegion: boolean = false
): LifePredictions {
  const ascEn = getLocalizedSign(ascSign, 'en');
  const ascHi = getLocalizedSign(ascSign, 'hi');
  const ascOr = getLocalizedSign(ascSign, 'or');
  const moonEn = getLocalizedSign(moonSign, 'en');
  const moonHi = getLocalizedSign(moonSign, 'hi');
  const moonOr = getLocalizedSign(moonSign, 'or');
  const mdEn = getLocalizedPlanet(currentMahadasha, 'en');
  const mdHi = getLocalizedPlanet(currentMahadasha, 'hi');
  const mdOr = getLocalizedPlanet(currentMahadasha, 'or');

  const ascIdx = ascSignIndex ?? ZODIAC_SIGNS.indexOf(ascSign);
  const lordOfHouse = (h: number): PlanetName => RASHI_LORDS[ZODIAC_SIGNS[(ascIdx + h - 1) % 12]];
  const l1 = lordOfHouse(1);
  const l2 = lordOfHouse(2);
  const l7 = lordOfHouse(7);
  const l9 = lordOfHouse(9);
  const l10 = lordOfHouse(10);
  const l11 = lordOfHouse(11);

  const pHouse = (p: PlanetName) => planets?.[p]?.house ?? 1;
  const pSign = (p: PlanetName) => planets?.[p]?.sign ?? ascSign;

  const l10H = pHouse(l10);
  const l2H = pHouse(l2);
  const l11H = pHouse(l11);
  const l7H = pHouse(l7);
  const l1H = pHouse(l1);
  const l9H = pHouse(l9);

  return {
    personality: {
      en: `Born in ${ascEn} Lagna (Lagna Lord ${getLocalizedPlanet(l1, 'en')} in ${formatHouseOrdinal(l1H, 'en')} house) and ${moonEn} Rashi, you possess innate magnetism, analytical precision, and deep Vedic moral intuition. Your soul seeks balance between worldly achievements and internal peace.`,
      hi: `${ascHi} लग्न (लग्नेश ${getLocalizedPlanet(l1, 'hi')} ${formatHouseOrdinal(l1H, 'hi')} भाव में) एवं ${moonHi} में जन्म होने से आपमें स्वाभाविक नेतृत्व, तीक्ष्ण विवेक और आध्यात्मिक जिज्ञासा का अनुपम संगम है। आपका दृष्टिकोण सदा दूरगामी होता है।`,
      or: `${ascOr} ଲଗ୍ନ (ଲଗ୍ନେଶ ${getLocalizedPlanet(l1, 'or')} ${formatHouseOrdinal(l1H, 'or')} ଭାବରେ) ଏବଂ ${moonOr}ରେ ଜନ୍ମ ହୋଇଥିବାରୁ ଆପଣଙ୍କ ଠାରେ ଉଚ୍ଚ ବ୍ୟକ୍ତିତ୍ୱ, ନ୍ୟାୟନିଷ୍ଠା ଓ ବୈଦିକ ସଂସ୍କାର ରହିଛି।`
    },
    career: {
      en: `10th Lord ${getLocalizedPlanet(l10, 'en')} placed in ${formatHouseOrdinal(l10H, 'en')} house (${getLocalizedSign(pSign(l10), 'en')}) guides your karmic stature toward leadership, advisory, engineering, or independent enterprise. Under ${mdEn} Mahadasha, structured discipline brings enduring breakthroughs.`,
      hi: `दशमेश ${getLocalizedPlanet(l10, 'hi')} के ${formatHouseOrdinal(l10H, 'hi')} भाव (${getLocalizedSign(pSign(l10), 'hi')}) में स्थित होने से प्रशासन, तकनीक, परामर्श अथवा व्यापार में विशेष उत्कर्ष के योग हैं। वर्तमान ${mdHi} महादशा में कार्यक्षेत्र में विशिष्ट उन्नति होगी।`,
      or: `ଦଶମେଶ ${getLocalizedPlanet(l10, 'or')} ${formatHouseOrdinal(l10H, 'or')} ଭାବରେ (${getLocalizedSign(pSign(l10), 'or')}) ରହିଥିବାରୁ ପ୍ରଶାସନ, ଗବେଷଣା କିମ୍ବା ବ୍ୟବସାୟରେ ଉଚ୍ଚ ସଫଳତା ମିଳିବ। ବର୍ତ୍ତମାନର ${mdOr} ମହାଦଶା କର୍ମକ୍ଷେତ୍ରରେ ନୂତନ ସମ୍ଭାବନା ଆଣିଦେବ।`
    },
    wealth: {
      en: `2nd Lord ${getLocalizedPlanet(l2, 'en')} in ${formatHouseOrdinal(l2H, 'en')} house and 11th Lord ${getLocalizedPlanet(l11, 'en')} in ${formatHouseOrdinal(l11H, 'en')} house govern your financial compounding, diversified reserves, and long-term asset security.`,
      hi: `धनेश ${getLocalizedPlanet(l2, 'hi')} (${formatHouseOrdinal(l2H, 'hi')} भाव) एवं लाभेश ${getLocalizedPlanet(l11, 'hi')} (${formatHouseOrdinal(l11H, 'hi')} भाव) के प्रभाव से स्थायी संपत्ति, दीर्घकालीन निवेश एवं स्वप्रयासों से निरंतर आर्थिक सुदृढ़ता प्राप्त होगी।`,
      or: `ଧନେଶ ${getLocalizedPlanet(l2, 'or')} (${formatHouseOrdinal(l2H, 'or')} ଭାବ) ଓ ଲାଭେଶ ${getLocalizedPlanet(l11, 'or')} (${formatHouseOrdinal(l11H, 'or')} ଭାବ)ଙ୍କ ପ୍ରଭାବରେ ସ୍ଥାୟୀ ସମ୍ପତ୍ତି, ଦୀର୍ଘମିଆଦୀ ନିବେଶ ଓ ସ୍ୱାର୍ଜିତ ଉଦ୍ୟମରୁ ଆର୍ଥିକ ସମୃଦ୍ଧି ଘଟିବ।`
    },
    relationships: {
      en: `7th Lord ${getLocalizedPlanet(l7, 'en')} positioned in ${formatHouseOrdinal(l7H, 'en')} house (${getLocalizedSign(pSign(l7), 'en')}) shapes partnership dynamics. Mutual transparency, shared dharmic values, and Venus/Jupiter harmony nurture lasting domestic joy.`,
      hi: `सप्तमेश ${getLocalizedPlanet(l7, 'hi')} के ${formatHouseOrdinal(l7H, 'hi')} भाव (${getLocalizedSign(pSign(l7), 'hi')}) में स्थित होने से विचारशील एवं सहयोगी जीवनसाथी का योग बनता है। परस्पर सम्मान व स्पष्ट संवाद से दांपत्य जीवन सुखमय रहेगा।`,
      or: `ସପ୍ତମେଶ ${getLocalizedPlanet(l7, 'or')} ${formatHouseOrdinal(l7H, 'or')} ଭାବରେ (${getLocalizedSign(pSign(l7), 'or')}) ଅବସ୍ଥିତ। ପାରସ୍ପରିକ ବିଶ୍ୱାସ, ଧାର୍ମିକ ମୂଲ୍ୟବୋଧ ଓ ଉତ୍ତମ ବୁଝାମଣା ଦାମ୍ପତ୍ୟ ଜୀବନକୁ ମଧୁର କରିବ।`
    },
    health: {
      en: `Vital constitution (Ojas) is anchored by Lagna Lord ${getLocalizedPlanet(l1, 'en')} in ${getLocalizedSign(pSign(l1), 'en')} and Sun in ${getLocalizedSign(pSign('Surya'), 'en')}. Consistent Pranayama, Surya Namaskar, and timely Sattvic nourishment safeguard immunity and digestion.`,
      hi: `लग्नेश ${getLocalizedPlanet(l1, 'hi')} (${getLocalizedSign(pSign(l1), 'hi')}) एवं सूर्य (${getLocalizedSign(pSign('Surya'), 'hi')}) आपके शारीरिक ओज के संरक्षक हैं। नियमित प्राणायाम, सूर्य नमस्कार एवं सात्विक दिनचर्या से स्वास्थ्य उत्तम बना रहेगा।`,
      or: `ଲଗ୍ନେଶ ${getLocalizedPlanet(l1, 'or')} (${getLocalizedSign(pSign(l1), 'or')}) ଓ ସୂର୍ଯ୍ୟ (${getLocalizedSign(pSign('Surya'), 'or')}) ଆପଣଙ୍କ ଶାରୀରିକ ଓଜ ରକ୍ଷା କରନ୍ତି। ନିୟମିତ ପ୍ରାଣାୟାମ, ସୂର୍ଯ୍ୟ ନମସ୍କାର ଓ ସାତ୍ତ୍ୱିକ ଆହାର ସ୍ୱାସ୍ଥ୍ୟକୁ ସୁଦୃଢ଼ ରଖିବ।`
    },
    spirituality: {
      en: `9th Lord ${getLocalizedPlanet(l9, 'en')} in ${formatHouseOrdinal(l9H, 'en')} house alongside Ketu in ${formatHouseOrdinal(pHouse('Ketu'), 'en')} house guides your spiritual sadhana. Regular Gayatri Japa, Ishta Devata worship, and evening lamp lighting elevate inner stillness.`,
      hi: `भाग्येश ${getLocalizedPlanet(l9, 'hi')} (${formatHouseOrdinal(l9H, 'hi')} भाव) एवं केतु (${formatHouseOrdinal(pHouse('Ketu'), 'hi')} भाव) आध्यात्मिक उन्नति के प्रेरक हैं। इष्ट देव आराधना, गायत्री जप तथा नियमित संध्या दीप से परम शांति मिलेगी।`,
      or: isOdishaRegion
        ? `ଭାଗ୍ୟେଶ ${getLocalizedPlanet(l9, 'or')} (${formatHouseOrdinal(l9H, 'or')} ଭାବ) ଓ କେତୁ (${formatHouseOrdinal(pHouse('Ketu'), 'or')} ଭାବ) ଆଧ୍ୟାତ୍ମିକ ଉନ୍ନତିର ପଥପ୍ରଦର୍ଶକ। ଇଷ୍ଟଦେବ ଓ ଶ୍ରୀଜଗନ୍ନାଥ ଉପାସନା ତଥା ନିୟମିତ ଜପ-ଧ୍ୟାନ ପରମ ଶାନ୍ତି ପ୍ରଦାନ କରିବ।`
        : `ଭାଗ୍ୟେଶ ${getLocalizedPlanet(l9, 'or')} (${formatHouseOrdinal(l9H, 'or')} ଭାବ) ଓ କେତୁ (${formatHouseOrdinal(pHouse('Ketu'), 'or')} ଭାବ) ଆଧ୍ୟାତ୍ମିକ ଉନ୍ନତିର ପଥପ୍ରଦର୍ଶକ। ଇଷ୍ଟଦେବ ଉପାସନା, ଗାୟତ୍ରୀ ଜପ ଓ ନିୟମିତ ସନ୍ଧ୍ୟା ଦୀପ ଦାନ ପରମ ଶାନ୍ତି ପ୍ରଦାନ କରିବ।`
    }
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
      longitude: Math.min(359.99, Math.round(normLong * 100) / 100),
      degreeInSign: Math.min(29.99, Math.round(degreeInSign * 100) / 100),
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
  const shadbala = calculateShadbala(
    typedPlanets,
    birthDateLocal,
    asc.degree,
    latitude,
    longitude,
    timezoneOffsetHours,
    vargas
  );

  // 3. Full Bhinna & Sarva Ashtakavarga Matrix (337 Bindus) — authentic BPHS Ch.66
  const ashtakavarga = calculateFullAshtakavarga(typedPlanets, asc.signIndex);

  // 4. Jaimini Astrology (Chara Karakas, Arudha Lagna, Upapada Lagna, Karakamsha)
  const jaimini = calculateJaiminiAstrology(typedPlanets, asc.signIndex);

  // 5. Bhava Chalit Sripati Cuspal Bounds & Shifted Planets (using true Sidereal Midheaven MC)
  const mcSidereal = calculateMidheaven(birthDateLocal, longitude);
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
  const predictions = generateLifePredictions(asc.sign, moonSign, currentMahadasha, typedPlanets, asc.signIndex, isOdishaRegion);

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
  const kpSystem = calculateKpSystem(asc.degree, typedPlanets, bhavaChalit.cusps.map(c => c.bhavaMadhya));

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
  const vimsopakaBala = calculateVimsopakaBala(typedPlanets, vargas, shadbala);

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
    birthDateLocal,
    gender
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