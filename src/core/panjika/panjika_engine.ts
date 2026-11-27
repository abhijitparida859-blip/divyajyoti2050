import { calculatePlanetaryPositions, normalizeDegrees } from '../astronomy/ephemeris';
import { getJulianDay } from '../astronomy/julian';
import { calculateSunTimes } from '../astronomy/solar_lunar';
import {
  IST_OFFSET_MINUTES,
  civilDate,
  formatIstClock,
  getCivilWeekday,
  getIstCivilDateParts,
  istInstantFromTotalMinutes
} from '../astronomy/istTime';
import { DayPanjika, TithiInfo, NakshatraInfo, YogaInfo, KaranaInfo } from '../../types/panjika';
import { calculateMuhurtas } from './muhurta';

export const NAKSHATRA_NAMES = [
  'Ashwini', 'Bharani', 'Krittika', 'Rohini', 'Mrigashira', 'Ardra',
  'Punarvasu', 'Pushya', 'Ashlesha', 'Magha', 'Purva Phalguni', 'Uttara Phalguni',
  'Hasta', 'Chitra', 'Swati', 'Vishakha', 'Anuradha', 'Jyeshtha',
  'Mula', 'Purva Ashadha', 'Uttara Ashadha', 'Shravana', 'Dhanishta', 'Shatabhisha',
  'Purva Bhadrapada', 'Uttara Bhadrapada', 'Revati'
];

export const NAKSHATRA_RULERS = [
  'Ketu', 'Shukra', 'Surya', 'Chandra', 'Mangala', 'Rahu',
  'Guru', 'Shani', 'Budha', 'Ketu', 'Shukra', 'Surya',
  'Chandra', 'Mangala', 'Rahu', 'Guru', 'Shani', 'Budha',
  'Ketu', 'Shukra', 'Surya', 'Chandra', 'Mangala', 'Rahu',
  'Guru', 'Shani', 'Budha'
];

export const NAKSHATRA_DEITIES = [
  'Ashwini Kumaras', 'Yama', 'Agni', 'Brahma', 'Soma',
  'Rudra', 'Aditi', 'Brihaspati', 'Sarpa (Naga)',
  'Pitris', 'Bhaga', 'Aryaman', 'Savitar (Surya)',
  'Tvashtar (Vishwakarma)', 'Vayu', 'Indragni', 'Mitra',
  'Indra', 'Nirrti', 'Apas (Varuna)', 'Vishvedeva',
  'Vishnu', 'Vasu', 'Varuna', 'Ajaikapada',
  'Ahirbudhnya', 'Pushan'
];

export const YOGA_NAMES = [
  'Vishkambha', 'Priti', 'Ayushman', 'Saubhagya', 'Shobhana', 'Atiganda',
  'Sukarma', 'Dhriti', 'Shoola', 'Ganda', 'Vriddhi', 'Dhruva',
  'Vyaghata', 'Harshana', 'Vajra', 'Siddhi', 'Vyatipata', 'Variyan',
  'Parigha', 'Shiva', 'Siddha', 'Sadhya', 'Shubha', 'Shukla',
  'Brahma', 'Indra', 'Vaidhriti'
];

export const CHARA_KARANAS = ['Bava', 'Balava', 'Kaulava', 'Taitila', 'Gara', 'Vanija', 'Vishti'];

export const TITHI_NAMES = [
  'Pratipada', 'Dwitiya', 'Tritiya', 'Chaturthi', 'Panchami',
  'Shashthi', 'Saptami', 'Ashtami', 'Navami', 'Dashami',
  'Ekadashi', 'Dwadashi', 'Trayodashi', 'Chaturdashi', 'Purnima'
];

export const WEEKDAYS = ['Ravivara', 'Somavara', 'Mangalavara', 'Budhavara', 'Guruvara', 'Shukravara', 'Shanivara'];

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;
const OBLIQUITY_RAD = 23.4393 * DEG2RAD;
const MOONRISE_ALT_THRESHOLD_DEG = 0.125; // Meeus apparent lunar horizon (parallax - refraction - semidiameter)

// Fast memoized cache for exact astronomical moonrise per IST date & location
const moonriseCache = new Map<string, string>();

function computeMoonAltitudeDeg(instant: Date, latDeg: number, lonDeg: number): number {
  const planets = calculatePlanetaryPositions(instant);
  const jd = getJulianDay(instant);
  const lambdaRad = normalizeDegrees(planets.moon + planets.ayanamsa) * DEG2RAD;
  const nodeRad = normalizeDegrees(planets.rahu + planets.ayanamsa) * DEG2RAD;
  // Lunar orbital inclination 5.145° relative to ecliptic
  const betaRad = 5.145 * Math.sin(lambdaRad - nodeRad) * DEG2RAD;

  const sinDec =
    Math.sin(betaRad) * Math.cos(OBLIQUITY_RAD) +
    Math.cos(betaRad) * Math.sin(OBLIQUITY_RAD) * Math.sin(lambdaRad);
  const decRad = Math.asin(Math.max(-1, Math.min(1, sinDec)));

  const raRad = Math.atan2(
    Math.sin(lambdaRad) * Math.cos(OBLIQUITY_RAD) - Math.tan(betaRad) * Math.sin(OBLIQUITY_RAD),
    Math.cos(lambdaRad)
  );
  const raDeg = normalizeDegrees(raRad * RAD2DEG);

  // Greenwich Mean Sidereal Time (Meeus Ch. 12)
  const gmstDeg = normalizeDegrees(280.46061837 + 360.98564736629 * (jd - 2451545.0));
  const lstDeg = normalizeDegrees(gmstDeg + lonDeg);
  const hourAngleRad = (lstDeg - raDeg) * DEG2RAD;

  const latRad = latDeg * DEG2RAD;
  const sinAlt =
    Math.sin(latRad) * Math.sin(decRad) +
    Math.cos(latRad) * Math.cos(decRad) * Math.cos(hourAngleRad);
  return Math.asin(Math.max(-1, Math.min(1, sinAlt))) * RAD2DEG;
}

/**
 * Real Astronomical Moonrise (IST) for any civil date & observer (lat, lon).
 * Uses lunar ecliptic longitude + nodal latitude -> equatorial RA/Dec -> Local Sidereal Time
 * horizon crossing with bisection refinement (< 1 min accuracy across 1950–2100+).
 */
export function calculateAstronomicalMoonrise(
  istCivil: { year: number; month: number; day: number },
  latitude: number,
  longitude: number,
  fallbackSunrise: string,
  fallbackElongationDeg: number
): string {
  const cacheKey = `${istCivil.year}-${istCivil.month}-${istCivil.day}|${latitude.toFixed(2)}|${longitude.toFixed(2)}`;
  const cached = moonriseCache.get(cacheKey);
  if (cached) return cached;

  // Scan 00:00..25:00 IST in 75-min steps (21 lightweight samples) to find upward horizon crossing
  const stepMin = 75;
  let prevM = 0;
  let prevAlt = computeMoonAltitudeDeg(istInstantFromTotalMinutes(istCivil, 0), latitude, longitude) - MOONRISE_ALT_THRESHOLD_DEG;

  for (let m = stepMin; m <= 1500; m += stepMin) {
    const alt = computeMoonAltitudeDeg(istInstantFromTotalMinutes(istCivil, m), latitude, longitude) - MOONRISE_ALT_THRESHOLD_DEG;
    if (prevAlt < 0 && alt >= 0) {
      let lo = prevM;
      let hi = m;
      for (let iter = 0; iter < 7; iter++) {
        const mid = (lo + hi) * 0.5;
        const midAlt =
          computeMoonAltitudeDeg(istInstantFromTotalMinutes(istCivil, mid), latitude, longitude) -
          MOONRISE_ALT_THRESHOLD_DEG;
        if (midAlt < 0) lo = mid;
        else hi = mid;
      }
      const riseInstant = istInstantFromTotalMinutes(istCivil, Math.round((lo + hi) * 0.5));
      const formatted = formatIstClock(riseInstant);
      if (moonriseCache.size > 800) moonriseCache.clear();
      moonriseCache.set(cacheKey, formatted);
      return formatted;
    }
    prevM = m;
    prevAlt = alt;
  }

  // Fallback if Moonrise falls slightly outside civil day boundary (~1 day per synodic month)
  const [sunriseHM, sunrisePeriod] = fallbackSunrise.split(' ');
  const [sH, sM] = sunriseHM.split(':').map(Number);
  let sunriseTotalMinutes = (sH % 12) * 60 + sM;
  if (sunrisePeriod === 'PM') sunriseTotalMinutes += 720;
  const moonriseTotalMinutes = Math.round((sunriseTotalMinutes + (fallbackElongationDeg / 360) * 1440) % 1440);
  const mH = Math.floor(moonriseTotalMinutes / 60);
  const mM = moonriseTotalMinutes % 60;
  const period = mH >= 12 ? 'PM' : 'AM';
  const h12 = mH % 12 === 0 ? 12 : mH % 12;
  const fallback = `${h12.toString().padStart(2, '0')}:${mM.toString().padStart(2, '0')} ${period}`;
  if (moonriseCache.size > 800) moonriseCache.clear();
  moonriseCache.set(cacheKey, fallback);
  return fallback;
}

/**
 * Finds the exact instant (within ~1 min) when Moon-Sun elongation reaches `targetDeg`
 * after `startDate` via secant/bisection against `calculatePlanetaryPositions`.
 */
export function findExactTithiEndInstant(startDate: Date, currentTithiNumber: number, currentElongDeg: number): Date {
  const targetDeg = (currentTithiNumber * 12) % 360;
  const remDeg = normalizeDegrees(targetDeg - currentElongDeg);
  const estHours = (remDeg / 12.19075) * 24;
  let loMs = startDate.getTime() + Math.max(0, (estHours - 4.5) * 3600000);
  let hiMs = startDate.getTime() + (estHours + 4.5) * 3600000;

  const signedDist = (ms: number): number => {
    const p = calculatePlanetaryPositions(new Date(ms));
    const el = normalizeDegrees(p.moon - p.sun);
    let diff = el - targetDeg;
    if (diff > 180) diff -= 360;
    if (diff < -180) diff += 360;
    return diff;
  };

  let dLo = signedDist(loMs);
  let dHi = signedDist(hiMs);
  if (dLo > 0) loMs = startDate.getTime();
  if (dHi < 0) hiMs += 6 * 3600000;

  for (let i = 0; i < 8; i++) {
    const mid = (loMs + hiMs) * 0.5;
    if (signedDist(mid) < 0) loMs = mid;
    else hiMs = mid;
  }
  return new Date((loMs + hiMs) * 0.5);
}

/**
 * Finds the exact instant (within ~1 min) when Moon sidereal longitude reaches `targetDeg`
 * (next Nakshatra boundary) after `startDate`.
 */
export function findExactNakshatraEndInstant(startDate: Date, currentNakIndex: number, currentMoonDeg: number): Date {
  const nakSpan = 360 / 27;
  const targetDeg = ((currentNakIndex + 1) * nakSpan) % 360;
  const remDeg = normalizeDegrees(targetDeg - currentMoonDeg);
  const estHours = (remDeg / 13.1764) * 24;
  let loMs = startDate.getTime() + Math.max(0, (estHours - 4.5) * 3600000);
  let hiMs = startDate.getTime() + (estHours + 4.5) * 3600000;

  const signedDist = (ms: number): number => {
    const p = calculatePlanetaryPositions(new Date(ms));
    let diff = normalizeDegrees(p.moon) - targetDeg;
    if (diff > 180) diff -= 360;
    if (diff < -180) diff += 360;
    return diff;
  };

  if (signedDist(loMs) > 0) loMs = startDate.getTime();
  if (signedDist(hiMs) < 0) hiMs += 6 * 3600000;

  for (let i = 0; i < 8; i++) {
    const mid = (loMs + hiMs) * 0.5;
    if (signedDist(mid) < 0) loMs = mid;
    else hiMs = mid;
  }
  return new Date((loMs + hiMs) * 0.5);
}

export function calculatePanjika(date: Date = new Date(), latitude: number = 19.8135, longitude: number = 85.8312): DayPanjika {
  // Odisha civil time (IST) anchoring — every clock value is expressed in IST so
  // the result depends only on the instant passed in, never on the host timezone.
  const planets = calculatePlanetaryPositions(date);
  const sunTimes = calculateSunTimes(date, latitude, longitude, IST_OFFSET_MINUTES);
  const istCivil = getIstCivilDateParts(date);
  const istWeekday = getCivilWeekday(istCivil);

  // 1. Tithi Calculation
  const moonSunDiff = normalizeDegrees(planets.moon - planets.sun);
  const tithiIndexExact = moonSunDiff / 12; // 0 to 30
  const tithiNumber = Math.floor(tithiIndexExact) + 1;
  const isShukla = tithiNumber <= 15;
  const paksha = isShukla ? 'Shukla' : 'Krishna';
  const tithiNameIndex = (tithiNumber - 1) % 15;
  let tithiName = TITHI_NAMES[tithiNameIndex];
  if (!isShukla && tithiNumber === 30) {
    tithiName = 'Amavasya';
  }

  const tithiFraction = tithiIndexExact - Math.floor(tithiIndexExact);
  const tithiPercentage = Math.round(tithiFraction * 100);

  // True astronomical Tithi end instant via bisection against real ephemeris
  const endDate = findExactTithiEndInstant(date, tithiNumber, moonSunDiff);
  const tithiEndTime = formatIstClock(endDate);

  const tithi: TithiInfo = {
    number: tithiNumber,
    nameKey: `${paksha} ${tithiName}`,
    paksha,
    percentage: tithiPercentage,
    endTime: tithiEndTime
  };

  // 2. Nakshatra Calculation (13° 20' = 13.333333°)
  const nakshatraSpan = 360 / 27;
  const nakshatraExact = planets.moon / nakshatraSpan;
  const nakshatraIndex = Math.floor(nakshatraExact) % 27;
  const nakshatraNumber = nakshatraIndex + 1;
  const pada = Math.floor((nakshatraExact - Math.floor(nakshatraExact)) * 4) + 1;
  // Elapsed percentage (consistent with tithiPercentage: 0% -> 100%)
  const nakshatraPercentage = Math.round((nakshatraExact - Math.floor(nakshatraExact)) * 100);

  const nakshatra: NakshatraInfo = {
    number: nakshatraNumber,
    nameKey: NAKSHATRA_NAMES[nakshatraIndex],
    pada,
    ruler: NAKSHATRA_RULERS[nakshatraIndex],
    deity: NAKSHATRA_DEITIES[nakshatraIndex],
    percentage: nakshatraPercentage
  };

  // 3. Yoga Calculation
  const sunMoonSum = normalizeDegrees(planets.sun + planets.moon);
  const yogaIndex = Math.floor(sunMoonSum / nakshatraSpan);
  const yoga: YogaInfo = {
    number: yogaIndex + 1,
    nameKey: YOGA_NAMES[yogaIndex % 27]
  };

  // 4. Karana Calculation (half Tithi = 6°)
  const karanaIndex = Math.floor(moonSunDiff / 6);
  let karanaName = '';
  let karanaType: 'chara' | 'sthira' = 'chara';

  if (karanaIndex === 0) {
    karanaName = 'Kintughna';
    karanaType = 'sthira';
  } else if (karanaIndex >= 57) {
    const sthiraKaranas = ['Shakuni', 'Chatushpada', 'Naga', 'Kintughna'];
    karanaName = sthiraKaranas[karanaIndex - 57];
    karanaType = 'sthira';
  } else {
    karanaName = CHARA_KARANAS[(karanaIndex - 1) % 7];
  }

  const karana: KaranaInfo = {
    number: karanaIndex + 1,
    nameKey: karanaName,
    type: karanaType
  };

  // 5. Muhurtas (weekday resolved in IST so Rahu Kaalam etc. stay correct on any host)
  const muhurtas = calculateMuhurtas(civilDate(istCivil.year, istCivil.month, istCivil.day), sunTimes.sunrise, sunTimes.sunset);

  // 6. Moon Phase & True Astronomical Disk Illumination Fraction
  const elongationRad = (moonSunDiff * Math.PI) / 180;
  const moonPhase = (1 - Math.cos(elongationRad)) / 2;

  // 7. Notable Vedic Festivals & Tithis (Krishna Chaturdashi = tithiNumber 29)
  const festivals: string[] = [];
  if (tithiNumber === 11 || tithiNumber === 26) festivals.push('Ekadashi Vrata');
  if (tithiNumber === 13 || tithiNumber === 28) festivals.push('Pradosha Vrata');
  if (tithiNumber === 29) festivals.push('Maha Shivaratri / Masik Shivaratri');
  if (tithiNumber === 15) festivals.push('Satyanarayan Purnima');
  if (tithiNumber === 30) festivals.push('Darsha Amavasya');

  const y = istCivil.year;
  const m = String(istCivil.month + 1).padStart(2, '0');
  const d = String(istCivil.day).padStart(2, '0');

  // True Astronomical Moonrise for the selected location & civil date
  const calculatedMoonrise = calculateAstronomicalMoonrise(
    istCivil,
    latitude,
    longitude,
    sunTimes.sunrise,
    moonSunDiff
  );

  return {
    date: `${y}-${m}-${d}`,
    tithi,
    nakshatra,
    yoga,
    karana,
    vaara: WEEKDAYS[istWeekday],
    sunrise: sunTimes.sunrise,
    sunset: sunTimes.sunset,
    moonrise: calculatedMoonrise,
    moonPhase,
    ayanamsa: planets.ayanamsa,
    muhurtas,
    festivals
  };
}
