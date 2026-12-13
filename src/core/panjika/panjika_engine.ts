import { calculatePlanetaryPositions, normalizeDegrees } from '../astronomy/ephemeris';
import { getJulianDay } from '../astronomy/julian';
import { calculateSunTimes } from '../astronomy/solar_lunar';
import {
  IST_OFFSET_MINUTES,
  addCivilDays,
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

// Fast memoized cache for exact astronomical moonrise & moonset per IST Ahoratra & location
interface MoonTimesResult {
  moonrise: string;
  moonriseNextDay: boolean;
  noMoonrise: boolean;
  moonset: string;
  moonsetNextDay: boolean;
  noMoonset: boolean;
}
const moonTimesCache = new Map<string, MoonTimesResult>();

function parseIstClockMinutesLocal(t: string): number {
  const parts = t.trim().split(/[:\s]+/);
  const hRaw = parseInt(parts[0], 10);
  const mRaw = parseInt(parts[1], 10);
  if (!Number.isFinite(hRaw) || !Number.isFinite(mRaw)) return 360;
  const p = parts[2]?.toUpperCase();
  let h = hRaw % 12;
  if (p === 'PM') h += 12;
  return h * 60 + mRaw;
}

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

function refineCrossingMinutes(
  istCivil: { year: number; month: number; day: number },
  loMin: number,
  hiMin: number,
  latitude: number,
  longitude: number,
  isRising: boolean
): number {
  let lo = loMin;
  let hi = hiMin;
  for (let iter = 0; iter < 8; iter++) {
    const mid = (lo + hi) * 0.5;
    const midAlt =
      computeMoonAltitudeDeg(istInstantFromTotalMinutes(istCivil, mid), latitude, longitude) -
      MOONRISE_ALT_THRESHOLD_DEG;
    if (isRising ? midAlt < 0 : midAlt >= 0) lo = mid;
    else hi = mid;
  }
  return Math.round((lo + hi) * 0.5);
}

/**
 * Real Astronomical Moonrise & Moonset (IST) for any Vedic Ahoratra [Sunrise .. Next Sunrise].
 * Anchoring to [sunriseMin .. nextDaySunriseMin] prevents pre-dawn moonrises (e.g. 12:05 AM before
 * 06:06 AM Sunrise) from being double-counted on both consecutive civil dates.
 * When Moonrise skips an entire Vedic day (~once per lunar month near Amavasya), `noMoonrise = true`
 * is returned alongside the next morning's crossing time for reference.
 */
export function calculateAstronomicalMoonTimes(
  istCivil: { year: number; month: number; day: number },
  latitude: number,
  longitude: number,
  fallbackSunrise: string,
  fallbackElongationDeg: number,
  nextDaySunrise?: string
): MoonTimesResult {
  const sunriseMin = parseIstClockMinutesLocal(fallbackSunrise);
  const nextSunriseMin = 1440 + parseIstClockMinutesLocal(nextDaySunrise || fallbackSunrise);
  const cacheKey = `v2|${istCivil.year}-${istCivil.month}-${istCivil.day}|${sunriseMin}|${nextSunriseMin}|${latitude.toFixed(2)}|${longitude.toFixed(2)}`;
  const cached = moonTimesCache.get(cacheKey);
  if (cached) return cached;

  const stepMin = 30;
  let prevM = sunriseMin;
  let prevAlt =
    computeMoonAltitudeDeg(istInstantFromTotalMinutes(istCivil, prevM), latitude, longitude) -
    MOONRISE_ALT_THRESHOLD_DEG;

  let riseMin: number | null = null;
  let setMin: number | null = null;

  while (prevM < nextSunriseMin && (riseMin === null || setMin === null)) {
    const curM = Math.min(prevM + stepMin, nextSunriseMin);
    const alt =
      computeMoonAltitudeDeg(istInstantFromTotalMinutes(istCivil, curM), latitude, longitude) -
      MOONRISE_ALT_THRESHOLD_DEG;
    if (riseMin === null && prevAlt < 0 && alt >= 0) {
      riseMin = refineCrossingMinutes(istCivil, prevM, curM, latitude, longitude, true);
    }
    if (setMin === null && prevAlt >= 0 && alt < 0) {
      setMin = refineCrossingMinutes(istCivil, prevM, curM, latitude, longitude, false);
    }
    prevM = curM;
    prevAlt = alt;
  }

  let moonrise: string;
  let moonriseNextDay = false;
  let noMoonrise = false;
  if (riseMin !== null) {
    moonriseNextDay = riseMin >= 1440;
    moonrise = formatIstClock(istInstantFromTotalMinutes(istCivil, riseMin));
  } else {
    noMoonrise = true;
    let extRiseMin: number | null = null;
    let extPrevM = nextSunriseMin;
    let extPrevAlt =
      computeMoonAltitudeDeg(istInstantFromTotalMinutes(istCivil, extPrevM), latitude, longitude) -
      MOONRISE_ALT_THRESHOLD_DEG;
    while (extPrevM < nextSunriseMin + 180 && extRiseMin === null) {
      const curM = Math.min(extPrevM + stepMin, nextSunriseMin + 180);
      const alt =
        computeMoonAltitudeDeg(istInstantFromTotalMinutes(istCivil, curM), latitude, longitude) -
        MOONRISE_ALT_THRESHOLD_DEG;
      if (extPrevAlt < 0 && alt >= 0) {
        extRiseMin = refineCrossingMinutes(istCivil, extPrevM, curM, latitude, longitude, true);
      }
      extPrevM = curM;
      extPrevAlt = alt;
    }
    if (extRiseMin !== null) {
      moonriseNextDay = true;
      moonrise = formatIstClock(istInstantFromTotalMinutes(istCivil, extRiseMin));
    } else {
      const moonriseTotalMinutes = Math.round((sunriseMin + (fallbackElongationDeg / 360) * 1440) % 1440);
      moonriseNextDay = moonriseTotalMinutes < sunriseMin;
      const mH = Math.floor(moonriseTotalMinutes / 60);
      const mM = moonriseTotalMinutes % 60;
      const period = mH >= 12 ? 'PM' : 'AM';
      const h12 = mH % 12 === 0 ? 12 : mH % 12;
      moonrise = `${h12.toString().padStart(2, '0')}:${mM.toString().padStart(2, '0')} ${period}`;
    }
  }

  let moonset = '';
  let moonsetNextDay = false;
  let noMoonset = false;
  if (setMin !== null) {
    moonsetNextDay = setMin >= 1440;
    moonset = formatIstClock(istInstantFromTotalMinutes(istCivil, setMin));
  } else {
    noMoonset = true;
  }

  const result: MoonTimesResult = {
    moonrise,
    moonriseNextDay,
    noMoonrise,
    moonset,
    moonsetNextDay,
    noMoonset,
  };
  if (moonTimesCache.size > 800) moonTimesCache.clear();
  moonTimesCache.set(cacheKey, result);
  return result;
}

export function calculateAstronomicalMoonrise(
  istCivil: { year: number; month: number; day: number },
  latitude: number,
  longitude: number,
  fallbackSunrise: string,
  fallbackElongationDeg: number
): string {
  return calculateAstronomicalMoonTimes(istCivil, latitude, longitude, fallbackSunrise, fallbackElongationDeg).moonrise;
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

  if (signedDist(loMs) > 0) loMs = startDate.getTime();
  if (signedDist(hiMs) < 0) hiMs += 6 * 3600000;

  for (let i = 0; i < 9; i++) {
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

  for (let i = 0; i < 9; i++) {
    const mid = (loMs + hiMs) * 0.5;
    if (signedDist(mid) < 0) loMs = mid;
    else hiMs = mid;
  }
  return new Date((loMs + hiMs) * 0.5);
}

/**
 * Finds the exact instant (within ~1 min) when Sun + Moon sidereal longitude reaches
 * the next Yoga boundary (multiples of 13°20') after `startDate`.
 */
export function findExactYogaEndInstant(startDate: Date, currentYogaIndex: number, currentSumDeg: number): Date {
  const yogaSpan = 360 / 27;
  const targetDeg = ((currentYogaIndex + 1) * yogaSpan) % 360;
  const remDeg = normalizeDegrees(targetDeg - currentSumDeg);
  const estHours = (remDeg / 14.162) * 24;
  let loMs = startDate.getTime() + Math.max(0, (estHours - 4.5) * 3600000);
  let hiMs = startDate.getTime() + (estHours + 4.5) * 3600000;

  const signedDist = (ms: number): number => {
    const p = calculatePlanetaryPositions(new Date(ms));
    let diff = normalizeDegrees(p.sun + p.moon) - targetDeg;
    if (diff > 180) diff -= 360;
    if (diff < -180) diff += 360;
    return diff;
  };

  if (signedDist(loMs) > 0) loMs = startDate.getTime();
  if (signedDist(hiMs) < 0) hiMs += 6 * 3600000;

  for (let i = 0; i < 9; i++) {
    const mid = (loMs + hiMs) * 0.5;
    if (signedDist(mid) < 0) loMs = mid;
    else hiMs = mid;
  }
  return new Date((loMs + hiMs) * 0.5);
}

/**
 * Finds the exact instant (within ~1 min) when Moon - Sun elongation reaches
 * the next Karana boundary (multiples of 6°) after `startDate`.
 */
export function findExactKaranaEndInstant(startDate: Date, currentKaranaIndex: number, currentElongDeg: number): Date {
  const targetDeg = ((currentKaranaIndex + 1) * 6) % 360;
  const remDeg = normalizeDegrees(targetDeg - currentElongDeg);
  const estHours = (remDeg / 12.19075) * 24;
  let loMs = startDate.getTime() + Math.max(0, (estHours - 3.5) * 3600000);
  let hiMs = startDate.getTime() + (estHours + 3.5) * 3600000;

  const signedDist = (ms: number): number => {
    const p = calculatePlanetaryPositions(new Date(ms));
    let diff = normalizeDegrees(p.moon - p.sun) - targetDeg;
    if (diff > 180) diff -= 360;
    if (diff < -180) diff += 360;
    return diff;
  };

  if (signedDist(loMs) > 0) loMs = startDate.getTime();
  if (signedDist(hiMs) < 0) hiMs += 5 * 3600000;

  for (let i = 0; i < 9; i++) {
    const mid = (loMs + hiMs) * 0.5;
    if (signedDist(mid) < 0) loMs = mid;
    else hiMs = mid;
  }
  return new Date((loMs + hiMs) * 0.5);
}

function resolveKaranaMeta(karanaIndex: number): { nameKey: string; type: 'chara' | 'sthira'; number: number } {
  const idx = ((karanaIndex % 60) + 60) % 60;
  if (idx === 0) return { nameKey: 'Kintughna', type: 'sthira', number: 1 };
  if (idx >= 57) {
    const sthiraKaranas = ['Shakuni', 'Chatushpada', 'Naga', 'Kintughna'];
    return { nameKey: sthiraKaranas[idx - 57], type: 'sthira', number: idx + 1 };
  }
  return { nameKey: CHARA_KARANAS[(idx - 1) % 7], type: 'chara', number: idx + 1 };
}

function isNextIstCivilDay(
  refCivil: { year: number; month: number; day: number },
  targetInstant: Date
): boolean {
  const targetCivil = getIstCivilDateParts(targetInstant);
  return (
    targetCivil.year > refCivil.year ||
    (targetCivil.year === refCivil.year && targetCivil.month > refCivil.month) ||
    (targetCivil.year === refCivil.year &&
      targetCivil.month === refCivil.month &&
      targetCivil.day > refCivil.day)
  );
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
    endTime: tithiEndTime,
    endTimeNextDay: isNextIstCivilDay(istCivil, endDate),
    endAt: endDate.getTime()
  };

  // 2. Nakshatra Calculation (13° 20' = 13.333333°)
  const nakshatraSpan = 360 / 27;
  const nakshatraExact = planets.moon / nakshatraSpan;
  const nakshatraIndex = Math.floor(nakshatraExact) % 27;
  const nakshatraNumber = nakshatraIndex + 1;
  const pada = Math.floor((nakshatraExact - Math.floor(nakshatraExact)) * 4) + 1;
  // Elapsed percentage (consistent with tithiPercentage: 0% -> 100%)
  const nakshatraPercentage = Math.round((nakshatraExact - Math.floor(nakshatraExact)) * 100);
  const nakEndDate = findExactNakshatraEndInstant(date, nakshatraIndex, planets.moon);

  const nakshatra: NakshatraInfo = {
    number: nakshatraNumber,
    nameKey: NAKSHATRA_NAMES[nakshatraIndex],
    pada,
    ruler: NAKSHATRA_RULERS[nakshatraIndex],
    deity: NAKSHATRA_DEITIES[nakshatraIndex],
    percentage: nakshatraPercentage,
    endTime: formatIstClock(nakEndDate),
    endTimeNextDay: isNextIstCivilDay(istCivil, nakEndDate),
    endAt: nakEndDate.getTime()
  };

  // 3. Yoga Calculation (exact Sun + Moon span & end-time)
  const sunMoonSum = normalizeDegrees(planets.sun + planets.moon);
  const yogaExact = sunMoonSum / nakshatraSpan;
  const yogaIndex = Math.floor(yogaExact) % 27;
  const yogaPercentage = Math.round((yogaExact - Math.floor(yogaExact)) * 100);
  const yogaEndDate = findExactYogaEndInstant(date, yogaIndex, sunMoonSum);
  const yoga: YogaInfo = {
    number: yogaIndex + 1,
    nameKey: YOGA_NAMES[yogaIndex % 27],
    percentage: yogaPercentage,
    endTime: formatIstClock(yogaEndDate),
    endTimeNextDay: isNextIstCivilDay(istCivil, yogaEndDate),
    endAt: yogaEndDate.getTime(),
    nextNameKey: YOGA_NAMES[(yogaIndex + 1) % 27]
  };

  // 4. Karana Calculation (half Tithi = 6°, both primary & succeeding Karana with transition time)
  const karanaExact = moonSunDiff / 6;
  const karanaIndex = Math.floor(karanaExact) % 60;
  const karanaPercentage = Math.round((karanaExact - Math.floor(karanaExact)) * 100);
  const karanaEndDate = findExactKaranaEndInstant(date, karanaIndex, moonSunDiff);
  const primaryKarana = resolveKaranaMeta(karanaIndex);
  const secondKarana = resolveKaranaMeta(karanaIndex + 1);

  const karana: KaranaInfo = {
    number: primaryKarana.number,
    nameKey: primaryKarana.nameKey,
    type: primaryKarana.type,
    percentage: karanaPercentage,
    endTime: formatIstClock(karanaEndDate),
    endTimeNextDay: isNextIstCivilDay(istCivil, karanaEndDate),
    endAt: karanaEndDate.getTime(),
    secondNumber: secondKarana.number,
    secondNameKey: secondKarana.nameKey,
    secondType: secondKarana.type
  };

  // 5. Muhurtas (weekday resolved in IST; Brahma Muhurta anchored to real prior Ratrimana = yesterday sunset -> today sunrise)
  const prevCivil = addCivilDays(istCivil, -1);
  const prevSunTimes = calculateSunTimes(civilDate(prevCivil.year, prevCivil.month, prevCivil.day), latitude, longitude, IST_OFFSET_MINUTES);
  const prevNightMinutes = Math.max(360, (1440 - parseIstClockMinutesLocal(prevSunTimes.sunset)) + parseIstClockMinutesLocal(sunTimes.sunrise));
  const muhurtas = calculateMuhurtas(
    civilDate(istCivil.year, istCivil.month, istCivil.day),
    sunTimes.sunrise,
    sunTimes.sunset,
    prevNightMinutes
  );

  // 6. Moon Phase & True Astronomical Disk Illumination Fraction
  const elongationRad = (moonSunDiff * Math.PI) / 180;
  const moonPhase = (1 - Math.cos(elongationRad)) / 2;

  // 7. Notable Vedic Festivals & Tithis (aligned with FALLBACK_FEST_I18N keys; Krishna Chaturdashi = Masika Shivaratri)
  const festivals: string[] = [];
  if (tithiNumber === 11 || tithiNumber === 26) festivals.push('Ekadashi Vrata');
  if (tithiNumber === 13 || tithiNumber === 28) festivals.push('Pradosha Vrata');
  if (tithiNumber === 29) festivals.push('Masika Shivaratri');
  if (tithiNumber === 15) festivals.push('Purnima');
  if (tithiNumber === 30) festivals.push('Amavasya');

  const y = istCivil.year;
  const m = String(istCivil.month + 1).padStart(2, '0');
  const d = String(istCivil.day).padStart(2, '0');

  // True Astronomical Moonrise & Moonset for the Vedic Ahoratra (today Sunrise -> tomorrow Sunrise)
  const nextCivil = addCivilDays(istCivil, 1);
  const nextSunTimes = calculateSunTimes(civilDate(nextCivil.year, nextCivil.month, nextCivil.day), latitude, longitude, IST_OFFSET_MINUTES);
  const moonTimes = calculateAstronomicalMoonTimes(
    istCivil,
    latitude,
    longitude,
    sunTimes.sunrise,
    moonSunDiff,
    nextSunTimes.sunrise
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
    moonrise: moonTimes.moonrise,
    moonriseNextDay: moonTimes.moonriseNextDay,
    noMoonrise: moonTimes.noMoonrise,
    moonset: moonTimes.moonset || undefined,
    moonsetNextDay: moonTimes.moonsetNextDay,
    noMoonset: moonTimes.noMoonset,
    moonPhase,
    ayanamsa: planets.ayanamsa,
    muhurtas,
    festivals
  };
}
