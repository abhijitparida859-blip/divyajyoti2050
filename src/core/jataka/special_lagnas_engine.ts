import {
  PlanetName,
  PlanetPosition,
  ZodiacSign,
  SpecialLagnasData,
  SpecialLagnaItem,
  InduLagnaDetails,
  UpagrahaItem
} from '../../types/jataka';
import { ZODIAC_SIGNS, calculateAscendant } from './kundali_engine';
import { getLocalSolarDayInfo } from '../astronomy/solar_lunar';
import { calculateSiderealLongitudes } from '../astronomy/ephemeris';
import { formatHouseOrdinal, getLocalizedPlanet, getLocalizedSign } from './jataka_localization';

const SIGN_LORDS: Record<ZodiacSign, PlanetName> = {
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

const PLANET_RAYS: Record<PlanetName, number> = {
  Surya: 30,
  Chandra: 16,
  Mangala: 6,
  Budha: 8,
  Guru: 10,
  Shukra: 12,
  Shani: 1,
  Rahu: 0,
  Ketu: 0
};

function normalizeDegrees(deg: number): number {
  return ((deg % 360) + 360) % 360;
}

/** Where the point stands: house from the Lagna, sign and the lord of the sign. */
const placeWords = (sign: ZodiacSign, house: number): { en: string; hi: string; or: string } => ({
  en: `In the ${formatHouseOrdinal(house, 'en')} house, ${getLocalizedSign(sign, 'en')}; lord ${getLocalizedPlanet(SIGN_LORDS[sign], 'en')}.`,
  hi: `${formatHouseOrdinal(house, 'hi')} भाव, ${getLocalizedSign(sign, 'hi')}; स्वामी ${getLocalizedPlanet(SIGN_LORDS[sign], 'hi')}।`,
  or: `${formatHouseOrdinal(house, 'or')} ଭାବ, ${getLocalizedSign(sign, 'or')}; ସ୍ୱାମୀ ${getLocalizedPlanet(SIGN_LORDS[sign], 'or')}।`,
});

export function calculateSpecialLagnas(
  birthDate: Date,
  ascendantLongitude: number,
  planets: Record<PlanetName, PlanetPosition>,
  sunriseMinutesOverride?: number,
  latitude: number = 20.2961,
  longitude: number = 85.8245,
  tzOffsetHours: number = 5.5
): SpecialLagnasData {
  const ascSignIndex = Math.floor(normalizeDegrees(ascendantLongitude) / 30);

  const sunLong = planets.Surya ? planets.Surya.longitude : 120;
  const moonLong = planets.Chandra ? planets.Chandra.longitude : 30;
  const moonSignIndex = Math.floor(moonLong / 30);
  const moonDegreeInSign = moonLong % 30;

  const solarDay = getLocalSolarDayInfo(birthDate, latitude, longitude, tzOffsetHours);
  const effectiveSunriseMinutes = sunriseMinutesOverride ?? solarDay.sunriseMinutes;
  const localClockMinutes = (((birthDate.getTime() / 60000 + tzOffsetHours * 60) % 1440) + 1440) % 1440;
  const minutesFromSunrise = sunriseMinutesOverride !== undefined
    ? ((localClockMinutes - effectiveSunriseMinutes) + 1440) % 1440
    : solarDay.minutesFromSunrise;

  const signEn = (s: ZodiacSign) => getLocalizedSign(s, 'en');
  const signHi = (s: ZodiacSign) => getLocalizedSign(s, 'hi');
  const signOr = (s: ZodiacSign) => getLocalizedSign(s, 'or');
  const planetEn = (p: PlanetName) => getLocalizedPlanet(p, 'en');
  const planetHi = (p: PlanetName) => getLocalizedPlanet(p, 'hi');
  const planetOr = (p: PlanetName) => getLocalizedPlanet(p, 'or');

  // 1. Śrī Lagna (Sri Lagna - Prosperity & Lakshmi Kripa)
  // Moon nakshatra fraction multiplied by 360 added to Lagna
  const moonNakFraction = (moonLong % (360 / 27)) / (360 / 27);
  const sriLagnaLong = normalizeDegrees(ascendantLongitude + moonNakFraction * 360);
  const sriSignIndex = Math.floor(sriLagnaLong / 30);
  const sriSign = ZODIAC_SIGNS[sriSignIndex];
  const sriDegreeInSign = Number((sriLagnaLong % 30).toFixed(2));
  const sriHouse = ((sriSignIndex - ascSignIndex + 12) % 12) + 1;

  const sriLagna: SpecialLagnaItem = {
    id: 'sriLagna',
    name: { en: "Shri Lagna", hi: "श्री लग्न", or: "ଶ୍ରୀ ଲଗ୍ନ" },
    shortName: 'SL',
    sign: sriSign,
    degreeInSign: sriDegreeInSign,
    house: sriHouse,
    signLord: SIGN_LORDS[sriSign],
    significance: { en: "By tradition wealth is read from this point.", hi: "परंपरा में इस बिंदु से धन-धान्य का विचार होता है।", or: "ପରମ୍ପରାରେ ଏହି ବିନ୍ଦୁରୁ ଧନ-ଧାନ୍ୟର ବିଚାର ହୁଏ।" },
    prediction: placeWords(sriSign, sriHouse)
  };

  // 2. Indu Lagna
  const lagna9thSign = ZODIAC_SIGNS[(ascSignIndex + 8) % 12];
  const moon9thSign = ZODIAC_SIGNS[(moonSignIndex + 8) % 12];
  const lagna9thLord = SIGN_LORDS[lagna9thSign];
  const moon9thLord = SIGN_LORDS[moon9thSign];

  const lagnaRays = PLANET_RAYS[lagna9thLord] || 8;
  const moonRays = PLANET_RAYS[moon9thLord] || 8;
  const totalRays = lagnaRays + moonRays;
  const remainder = totalRays % 12 === 0 ? 12 : totalRays % 12;

  const induSignIndex = (moonSignIndex + remainder - 1) % 12;
  const induSign = ZODIAC_SIGNS[induSignIndex];
  const induDegreeInSign = Number(moonDegreeInSign.toFixed(2));
  const induHouseFromLagna = ((induSignIndex - ascSignIndex + 12) % 12) + 1;
  const induHouseFromMoon = remainder;

  // Occupants & Classical Parashari Aspecting Planets of Indu Lagna (7th + Mars 4/8, Guru/Rahu/Ketu 5/9, Shani 3/10)
  const occupants: PlanetName[] = [];
  const aspectingPlanets: PlanetName[] = [];
  Object.values(planets).forEach(p => {
    if (p.signIndex === induSignIndex) {
      occupants.push(p.planet);
      return;
    }
    const houseFromPlanet = ((induSignIndex - p.signIndex + 12) % 12) + 1;
    const aspectsIndu =
      houseFromPlanet === 7 ||
      (p.planet === 'Mangala' && (houseFromPlanet === 4 || houseFromPlanet === 8)) ||
      ((p.planet === 'Guru' || p.planet === 'Rahu' || p.planet === 'Ketu') && (houseFromPlanet === 5 || houseFromPlanet === 9)) ||
      (p.planet === 'Shani' && (houseFromPlanet === 3 || houseFromPlanet === 10));
    if (aspectsIndu && !aspectingPlanets.includes(p.planet)) {
      aspectingPlanets.push(p.planet);
    }
  });

  const listOf = (ps: PlanetName[], name: (p: PlanetName) => string, none: string) => (ps.length ? ps.map(name).join(', ') : none);

  const induLagna: InduLagnaDetails = {
    sign: induSign,
    degreeInSign: induDegreeInSign,
    houseFromLagna: induHouseFromLagna,
    houseFromMoon: induHouseFromMoon,
    signLord: SIGN_LORDS[induSign],
    lagna9thLord,
    moon9thLord,
    lagnaRays,
    moonRays,
    totalRays,
    occupants,
    aspectingPlanets,
    reading: {
      en: `Indu Lagna is ${signEn(induSign)}, house ${induHouseFromLagna} from the Lagna. The two 9th lords give ${totalRays} rays together. Planets in it: ${listOf(occupants, planetEn, 'none')}. Planets that aspect it: ${listOf(aspectingPlanets, planetEn, 'none')}. By tradition wealth is read from this sign and the planets joined to it.`,
      hi: `इंदु लग्न ${signHi(induSign)} है, लग्न से भाव ${induHouseFromLagna}। दोनों नवमेशों की कुल ${totalRays} किरणें हैं। इसमें ग्रह: ${listOf(occupants, planetHi, 'कोई नहीं')}। दृष्टि: ${listOf(aspectingPlanets, planetHi, 'किसी की नहीं')}। परंपरा में इस राशि और इससे जुड़े ग्रहों से धन का विचार होता है।`,
      or: `ଇନ୍ଦୁ ଲଗ୍ନ ${signOr(induSign)}, ଲଗ୍ନରୁ ଭାବ ${induHouseFromLagna}। ଦୁଇ ନବମେଶଙ୍କ ମୋଟ ${totalRays} କିରଣ। ଏଥିରେ ଗ୍ରହ: ${listOf(occupants, planetOr, 'କେହି ନାହାନ୍ତି')}। ଦୃଷ୍ଟି: ${listOf(aspectingPlanets, planetOr, 'କାହାରି ନାହିଁ')}। ପରମ୍ପରାରେ ଏହି ରାଶି ଓ ଏଥିସହ ଜଡ଼ିତ ଗ୍ରହଙ୍କଠାରୁ ଧନର ବିଚାର ହୁଏ।`
    }
  };

  // 3. Hora Lagna (HL)
  // Advances 30 deg per hour from sunrise, beginning at the Sun's place at that sunrise
  const sunAtSunrise = calculateSiderealLongitudes(new Date(birthDate.getTime() - minutesFromSunrise * 60000)).sun;
  const hoursFromSunrise = minutesFromSunrise / 60;
  const horaLagnaLong = normalizeDegrees(sunAtSunrise + hoursFromSunrise * 30);
  const horaSignIndex = Math.floor(horaLagnaLong / 30);
  const horaSign = ZODIAC_SIGNS[horaSignIndex];
  const horaHouse = ((horaSignIndex - ascSignIndex + 12) % 12) + 1;

  const horaLagna: SpecialLagnaItem = {
    id: 'horaLagna',
    name: { en: "Hora Lagna", hi: "होरा लग्न", or: "ହୋରା ଲଗ୍ନ" },
    shortName: 'HL',
    sign: horaSign,
    degreeInSign: Number((horaLagnaLong % 30).toFixed(2)),
    house: horaHouse,
    signLord: SIGN_LORDS[horaSign],
    significance: { en: "By tradition wealth is read from this point.", hi: "परंपरा में इस बिंदु से धन का विचार होता है।", or: "ପରମ୍ପରାରେ ଏହି ବିନ୍ଦୁରୁ ଧନର ବିଚାର ହୁଏ।" },
    prediction: placeWords(horaSign, horaHouse)
  };

  // 4. Ghāti Lagna (GL - Power, Authority & Bureaucracy)
  // Advances 30 deg per ghati (24 minutes) from sunrise
  const ghatisFromSunrise = minutesFromSunrise / 24;
  const ghatiLagnaLong = normalizeDegrees(sunAtSunrise + ghatisFromSunrise * 30);
  const ghatiSignIndex = Math.floor(ghatiLagnaLong / 30);
  const ghatiSign = ZODIAC_SIGNS[ghatiSignIndex];
  const ghatiHouse = ((ghatiSignIndex - ascSignIndex + 12) % 12) + 1;

  const ghatiLagna: SpecialLagnaItem = {
    id: 'ghatiLagna',
    name: { en: "Ghati Lagna", hi: "घटी लग्न", or: "ଘଟୀ ଲଗ୍ନ" },
    shortName: 'GL',
    sign: ghatiSign,
    degreeInSign: Number((ghatiLagnaLong % 30).toFixed(2)),
    house: ghatiHouse,
    signLord: SIGN_LORDS[ghatiSign],
    significance: { en: "By tradition office and honour are read from this point.", hi: "परंपरा में इस बिंदु से पद और मान का विचार होता है।", or: "ପରମ୍ପରାରେ ଏହି ବିନ୍ଦୁରୁ ପଦ ଓ ମାନର ବିଚାର ହୁଏ।" },
    prediction: placeWords(ghatiSign, ghatiHouse)
  };

  // 5. Prānapada Lagna (PP - BPHS Ch. 3: Vighatis/15 signs = minutesFromSunrise * 5° + Sun modality offset)
  const sunSignIndex = Math.floor(normalizeDegrees(sunLong) / 30) % 12;
  const sunModality = sunSignIndex % 3; // 0: Chara (+0°), 1: Sthira (+240°), 2: Dwiswabhava (+120°)
  const modalityOffset = sunModality === 0 ? 0 : sunModality === 1 ? 240 : 120;
  const pranapadaLong = normalizeDegrees(sunLong + modalityOffset + minutesFromSunrise * 5);
  const pranapadaSignIndex = Math.floor(pranapadaLong / 30);
  const pranapadaSign = ZODIAC_SIGNS[pranapadaSignIndex];
  const pranapadaHouse = ((pranapadaSignIndex - ascSignIndex + 12) % 12) + 1;

  const pranapadaLagna: SpecialLagnaItem = {
    id: 'pranapadaLagna',
    name: { en: "Pranapada Lagna", hi: "प्राणपद लग्न", or: "ପ୍ରାଣପଦ ଲଗ୍ନ" },
    shortName: 'PP',
    sign: pranapadaSign,
    degreeInSign: Number((pranapadaLong % 30).toFixed(2)),
    house: pranapadaHouse,
    signLord: SIGN_LORDS[pranapadaSign],
    significance: { en: "Tradition uses this point to test the birth time.", hi: "परंपरा में इस बिंदु से जन्म समय की जाँच की जाती है।", or: "ପରମ୍ପରାରେ ଏହି ବିନ୍ଦୁରୁ ଜନ୍ମ ସମୟର ଯାଞ୍ଚ କରାଯାଏ।" },
    prediction: placeWords(pranapadaSign, pranapadaHouse)
  };

  // 6. Karakamsha Lagna (Soul Dharma Sign)
  const jaiminiPlanets = ['Surya', 'Chandra', 'Mangala', 'Budha', 'Guru', 'Shukra', 'Shani'] as const;
  let atmakarakaPlanet: PlanetName = 'Surya';
  let maxDegInSign = -1;
  jaiminiPlanets.forEach(p => {
    if (planets[p] && planets[p].degreeInSign > maxDegInSign) {
      maxDegInSign = planets[p].degreeInSign;
      atmakarakaPlanet = p;
    }
  });

  const akNavamshaSign = planets[atmakarakaPlanet]?.navamshaSign || 'Mesha';
  const akNavamshaSignIndex = ZODIAC_SIGNS.indexOf(akNavamshaSign);
  const karakamshaHouse = ((akNavamshaSignIndex - ascSignIndex + 12) % 12) + 1;

  const karakamshaLagna: SpecialLagnaItem = {
    id: 'karakamshaLagna',
    name: { en: "Karakamsha Lagna", hi: "कारकांश लग्न", or: "କାରକାଂଶ ଲଗ୍ନ" },
    shortName: 'KL',
    sign: akNavamshaSign,
    degreeInSign: Number(Math.max(0, maxDegInSign).toFixed(2)),
    house: karakamshaHouse,
    signLord: SIGN_LORDS[akNavamshaSign],
    significance: { en: "The Navamsha sign of the Atmakaraka, the planet furthest on in its sign. Jaimini astrology reads the leaning of the person from here.", hi: "आत्मकारक (अपनी राशि में सबसे अधिक अंश वाले ग्रह) की नवांश राशि। जैमिनी पद्धति में यहाँ से व्यक्ति के झुकाव का विचार होता है।", or: "ଆତ୍ମକାରକ (ନିଜ ରାଶିରେ ସର୍ବାଧିକ ଅଂଶ ଥିବା ଗ୍ରହ)ର ନବାଂଶ ରାଶି। ଜୈମିନୀ ପଦ୍ଧତିରେ ଏଠାରୁ ବ୍ୟକ୍ତିର ଝୁଙ୍କର ବିଚାର ହୁଏ।" },
    prediction: placeWords(akNavamshaSign, karakamshaHouse)
  };

  // 7. Mandi & Gulika (Saturn's Sons - Classical BPHS Ch. 3 Day/Night Yamardha & 30-Ghati Formulas)
  // Using sunrise-anchored Vedic weekday and true NOAA day/night arc duration.
  const dayDur = solarDay.dayLengthMinutes;
  const nightDur = solarDay.nightLengthMinutes;
  // Mandi: 26, 22, 18, 14, 10, 6, 2 ghatis (out of 30) for Sun..Sat daytime; shifted for night
  const mandiDayGhatis30 = [26, 22, 18, 14, 10, 6, 2][solarDay.vedicWeekday];
  const mandiNightGhatis30 = [10, 6, 2, 26, 22, 18, 14][solarDay.vedicWeekday];
  // Gulika: Start of Saturn's 1/8th segment (portions 6, 5, 4, 3, 2, 1, 0 for Sun..Sat daytime)
  const gulikaDaySegment = [6, 5, 4, 3, 2, 1, 0][solarDay.vedicWeekday];
  const gulikaNightSegment = [2, 1, 0, 6, 5, 4, 3][solarDay.vedicWeekday];

  const mandiOffsetFromSunriseMin = solarDay.isDayBirth
    ? (mandiDayGhatis30 / 30) * dayDur
    : dayDur + (mandiNightGhatis30 / 30) * nightDur;
  const gulikaOffsetFromSunriseMin = solarDay.isDayBirth
    ? (gulikaDaySegment / 8) * dayDur
    : dayDur + (gulikaNightSegment / 8) * nightDur;

  const gulikaInstant = new Date(birthDate.getTime() + (gulikaOffsetFromSunriseMin - solarDay.minutesFromSunrise) * 60000);
  const mandiInstant = new Date(birthDate.getTime() + (mandiOffsetFromSunriseMin - solarDay.minutesFromSunrise) * 60000);

  const gulikaLong = normalizeDegrees(calculateAscendant(gulikaInstant, latitude, longitude).degree);
  const gulikaSignIndex = Math.floor(gulikaLong / 30);
  const gulikaSign = ZODIAC_SIGNS[gulikaSignIndex];
  const gulikaHouse = ((gulikaSignIndex - ascSignIndex + 12) % 12) + 1;

  const mandiLong = normalizeDegrees(calculateAscendant(mandiInstant, latitude, longitude).degree);
  const mandiSignIndex = Math.floor(mandiLong / 30);
  const mandiSign = ZODIAC_SIGNS[mandiSignIndex];
  const mandiHouse = ((mandiSignIndex - ascSignIndex + 12) % 12) + 1;

  const gulika: SpecialLagnaItem = {
    id: 'gulika',
    name: { en: "Gulika", hi: "गुलिक", or: "ଗୁଳିକ" },
    shortName: 'Gk',
    sign: gulikaSign,
    degreeInSign: Number((gulikaLong % 30).toFixed(2)),
    house: gulikaHouse,
    signLord: SIGN_LORDS[gulikaSign],
    significance: { en: "The rising degree when the part of Saturn begins in the day or night of birth. By tradition its house is read with care.", hi: "जन्म के दिन या रात में शनि का भाग शुरू होते समय उदय हुआ अंश। परंपरा में इसका भाव सावधानी से देखा जाता है।", or: "ଜନ୍ମର ଦିନ ବା ରାତିରେ ଶନିଙ୍କ ଭାଗ ଆରମ୍ଭ ବେଳେ ଉଦୟ ହୋଇଥିବା ଅଂଶ। ପରମ୍ପରାରେ ଏହାର ଭାବ ସତର୍କତାର ସହ ଦେଖାଯାଏ।" },
    prediction: placeWords(gulikaSign, gulikaHouse)
  };

  const mandi: SpecialLagnaItem = {
    id: 'mandi',
    name: { en: "Mandi", hi: "मांदि", or: "ମାନ୍ଦି" },
    shortName: 'Mn',
    sign: mandiSign,
    degreeInSign: Number((mandiLong % 30).toFixed(2)),
    house: mandiHouse,
    signLord: SIGN_LORDS[mandiSign],
    significance: { en: "The rising degree at a fixed Ghati of the birth weekday. By tradition houses 3, 6 and 11 suit it better than the others.", hi: "जन्म के वार की नियत घटी पर उदय हुआ अंश। परंपरा में भाव 3, 6 और 11 इसके लिए बेहतर माने जाते हैं।", or: "ଜନ୍ମ ବାରର ନିର୍ଦ୍ଦିଷ୍ଟ ଘଟୀରେ ଉଦୟ ହୋଇଥିବା ଅଂଶ। ପରମ୍ପରାରେ ଭାବ 3, 6 ଓ 11 ଏହା ପାଇଁ ଭଲ ମାନନ୍ତି।" },
    prediction: placeWords(mandiSign, mandiHouse)
  };

  // 8. The 5 Parashari Invisible Upagrahas
  // Dhuma = Sun + 133°20'
  const dhumaLong = normalizeDegrees(sunLong + 133 + 20 / 60);
  const vyatipataLong = normalizeDegrees(360 - dhumaLong);
  const pariveshaLong = normalizeDegrees(vyatipataLong + 180);
  const indrachapaLong = normalizeDegrees(360 - pariveshaLong);
  const upaketuLong = normalizeDegrees(indrachapaLong + 16 + 40 / 60);

  const upagrahaRaw = [
    {
      name: { en: 'Dhuma', hi: 'धूम', or: 'ଧୂମ' },
      long: dhumaLong,
      effect: { en: "The Sun + 133°20′. By tradition this point is read with the house it stands in.", hi: "सूर्य + 133°20′। परंपरा में इसे इसके भाव के साथ देखा जाता है।", or: "ସୂର୍ଯ୍ୟ + 133°20′। ପରମ୍ପରାରେ ଏହାକୁ ଏହାର ଭାବ ସହ ଦେଖାଯାଏ।" }
    },
    {
      name: { en: 'Vyatipata', hi: 'व्यतीपात', or: 'ବ୍ୟତୀପାତ' },
      long: vyatipataLong,
      effect: { en: "360° less Dhuma. By tradition this point is read with the house it stands in.", hi: "360° में से धूम घटाकर। परंपरा में इसे इसके भाव के साथ देखा जाता है।", or: "360°ରୁ ଧୂମ ଫେଡ଼ି। ପରମ୍ପରାରେ ଏହାକୁ ଏହାର ଭାବ ସହ ଦେଖାଯାଏ।" }
    },
    {
      name: { en: 'Parivesha', hi: 'परिवेष', or: 'ପରିବେଷ' },
      long: pariveshaLong,
      effect: { en: "Vyatipata + 180°. By tradition this point is read with the house it stands in.", hi: "व्यतीपात + 180°। परंपरा में इसे इसके भाव के साथ देखा जाता है।", or: "ବ୍ୟତୀପାତ + 180°। ପରମ୍ପରାରେ ଏହାକୁ ଏହାର ଭାବ ସହ ଦେଖାଯାଏ।" }
    },
    {
      name: { en: 'Indrachapa', hi: 'इन्द्रचाप', or: 'ଇନ୍ଦ୍ରଚାପ (କୋଦଣ୍ଡ)' },
      long: indrachapaLong,
      effect: { en: "360° less Parivesha. By tradition this point is read with the house it stands in.", hi: "360° में से परिवेष घटाकर। परंपरा में इसे इसके भाव के साथ देखा जाता है।", or: "360°ରୁ ପରିବେଷ ଫେଡ଼ି। ପରମ୍ପରାରେ ଏହାକୁ ଏହାର ଭାବ ସହ ଦେଖାଯାଏ।" }
    },
    {
      name: { en: 'Upaketu', hi: 'उपकेतु', or: 'ଉପକେତୁ' },
      long: upaketuLong,
      effect: { en: "Indrachapa + 16°40′. By tradition this point is read with the house it stands in.", hi: "इन्द्रचाप + 16°40′। परंपरा में इसे इसके भाव के साथ देखा जाता है।", or: "ଇନ୍ଦ୍ରଚାପ + 16°40′। ପରମ୍ପରାରେ ଏହାକୁ ଏହାର ଭାବ ସହ ଦେଖାଯାଏ।" }
    }
  ];

  const upagrahas: UpagrahaItem[] = upagrahaRaw.map(u => {
    const sIdx = Math.floor(u.long / 30);
    const house = ((sIdx - ascSignIndex + 12) % 12) + 1;
    return {
      name: u.name,
      sign: ZODIAC_SIGNS[sIdx],
      degreeInSign: Number((u.long % 30).toFixed(2)),
      house,
      isShadowNode: true,
      effect: u.effect
    };
  });

  return {
    sriLagna,
    induLagna,
    horaLagna,
    ghatiLagna,
    pranapadaLagna,
    karakamshaLagna,
    mandi,
    gulika,
    upagrahas
  };
}
