import { toRadians, toDegrees, normalizeDegrees } from './ephemeris';
import { getCivilDateParts, getCivilDatePartsIn, getClockMinutesIn, isDateCarrier } from './istTime';

export interface SunTimes {
  sunrise: string;
  sunset: string;
  solarNoon: string;
  dayLengthMinutes: number;
  sunriseMinutes: number;
  sunsetMinutes: number;
  solarNoonMinutes: number;
}

/**
 * Accurate Sunrise / Sunset Calculation using NOAA Solar Formulas
 *
 * `timezoneOffsetMinutes` is the civil timezone the returned clock strings are
 * expressed in. It defaults to the host offset for backward compatibility, but
 * the Panjika engines always pass `IST_OFFSET_MINUTES` (Odisha civil time) so
 * the result never depends on where the app happens to run.
 *
 * The sunrise/sunset *instant* is identical for every timezone argument — only
 * the wall-clock representation differs.
 */
export function calculateSunTimes(
  date: Date,
  latitude: number,
  longitude: number,
  timezoneOffsetMinutes: number = -date.getTimezoneOffset()
): SunTimes {
  // Resolve the civil date the caller means:
  //  • a date carrier (`new Date(2026, 5, 15)`) means "this civil date";
  //  • a real instant (sunrise, `new Date()`) is resolved in the Panjika
  //    timezone, so the day-of-year never shifts with the host timezone.
  const civil = isDateCarrier(date)
    ? getCivilDateParts(date)
    : getCivilDatePartsIn(date, timezoneOffsetMinutes);
  // Exact 1-based day-of-year (1 on Jan 1 ... 365/366 on Dec 31) in civil calendar,
  // avoiding negative timezone shift against UTC start-of-year.
  const isLeapYear = (civil.year % 4 === 0 && civil.year % 100 !== 0) || civil.year % 400 === 0;
  const daysInYear = isLeapYear ? 366 : 365;
  const civilUtcMs = Date.UTC(civil.year, civil.month, civil.day);
  const startOfYearMs = Date.UTC(civil.year, 0, 1);
  const dayOfYear = Math.floor((civilUtcMs - startOfYearMs) / 86400000) + 1;

  // Fractional year in radians (NOAA convention: clock hour in civil timezone;
  // date-only carriers evaluate near local noon so sunrise/sunset stay balanced)
  const clockMinutes = isDateCarrier(date) ? 720 : getClockMinutesIn(date, timezoneOffsetMinutes);
  const gamma = (2 * Math.PI / daysInYear) * (dayOfYear - 1 + (clockMinutes / 60 - 12) / 24);

  // Equation of time in minutes
  const eqtime = 229.18 * (0.000075 + 0.001868 * Math.cos(gamma) - 0.032077 * Math.sin(gamma)
    - 0.014615 * Math.cos(2 * gamma) - 0.040849 * Math.sin(2 * gamma));

  // Solar declination angle in radians
  const decl = 0.006918 - 0.399912 * Math.cos(gamma) + 0.070257 * Math.sin(gamma)
    - 0.006758 * Math.cos(2 * gamma) + 0.000907 * Math.sin(2 * gamma);

  // Hour angle for sunrise/sunset (solar zenith = 90.833° for atmospheric refraction)
  const zenithRad = toRadians(90.833);
  const latRad = toRadians(latitude);

  const cosHA = (Math.cos(zenithRad) / (Math.cos(latRad) * Math.cos(decl))) - (Math.tan(latRad) * Math.tan(decl));

  let haDeg = 90;
  if (cosHA >= 1) {
    haDeg = 0; // Polar night
  } else if (cosHA <= -1) {
    haDeg = 180; // Midnight sun
  } else {
    haDeg = toDegrees(Math.acos(cosHA));
  }

  // Solar noon in UTC minutes
  const solarNoonUTC = 720 - 4 * longitude - eqtime;

  const sunriseMinutes = solarNoonUTC - haDeg * 4 + timezoneOffsetMinutes;
  const sunsetMinutes = solarNoonUTC + haDeg * 4 + timezoneOffsetMinutes;
  const noonMinutes = solarNoonUTC + timezoneOffsetMinutes;

  function minutesToTimeString(totalMinutes: number): string {
    let m = Math.round(totalMinutes) % 1440;
    if (m < 0) m += 1440;
    const hours = Math.floor(m / 60);
    const mins = m % 60;
    const period = hours >= 12 ? 'PM' : 'AM';
    const displayHours = hours % 12 === 0 ? 12 : hours % 12;
    return `${displayHours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')} ${period}`;
  }

  const normMod = (m: number) => ((m % 1440) + 1440) % 1440;

  return {
    sunrise: minutesToTimeString(sunriseMinutes),
    sunset: minutesToTimeString(sunsetMinutes),
    solarNoon: minutesToTimeString(noonMinutes),
    dayLengthMinutes: Math.round(haDeg * 8),
    sunriseMinutes: normMod(sunriseMinutes),
    sunsetMinutes: normMod(sunsetMinutes),
    solarNoonMinutes: normMod(noonMinutes)
  };
}

export interface LocalSolarDayInfo {
  sunrise: string;
  sunset: string;
  sunriseMinutes: number;
  sunsetMinutes: number;
  dayLengthMinutes: number;
  nightLengthMinutes: number;
  birthMinutesInTz: number;
  minutesFromSunrise: number;
  isDayBirth: boolean;
  praharIndex: number;
  ghati: number;
  pala: number;
  vipala: number;
  civilWeekday: number;
  vedicWeekday: number;
}

/**
 * Resolves exact local Sunrise, Sunset, Vedic Ishtakala (Ghati/Pala/Vipala),
 * Day/Night status, proportional Prahar, and sunrise-anchored Vedic Vara
 * for an astronomical instant at a given birth coordinate and timezone offset.
 */
export function getLocalSolarDayInfo(
  instant: Date,
  latitude: number,
  longitude: number,
  timezoneOffsetHours: number = 5.5
): LocalSolarDayInfo {
  const tzOffsetMinutes = Math.round(timezoneOffsetHours * 60);
  const sunTimes = calculateSunTimes(instant, latitude, longitude, tzOffsetMinutes);

  const sunriseMin = sunTimes.sunriseMinutes;
  const sunsetMin = sunTimes.sunsetMinutes;
  const birthMinutesInTz = getClockMinutesIn(instant, tzOffsetMinutes);
  const minutesFromSunrise = ((birthMinutesInTz - sunriseMin) % 1440 + 1440) % 1440;

  // Determine Day vs Night & proportional duration using actual solar day arc
  const dayLen = sunTimes.dayLengthMinutes > 0 ? sunTimes.dayLengthMinutes : 720;
  const nightLen = 1440 - dayLen;
  const isDayBirth = birthMinutesInTz >= sunriseMin && birthMinutesInTz < sunsetMin;

  let praharIndex = 1;
  if (isDayBirth) {
    const dayQuarter = Math.max(1, dayLen / 4);
    praharIndex = Math.min(4, Math.floor((birthMinutesInTz - sunriseMin) / dayQuarter) + 1);
  } else {
    const minsSinceSunset = ((birthMinutesInTz - sunsetMin) % 1440 + 1440) % 1440;
    const nightQuarter = Math.max(1, nightLen / 4);
    praharIndex = Math.min(4, Math.floor(minsSinceSunset / nightQuarter) + 1);
  }

  // Exact Vedic Ishtakala from astronomical Sunrise: 1 Ghati = 24 min, 1 Pala = 0.4 min, 1 Vipala = 1/150 min
  const ghati = Math.floor(minutesFromSunrise / 24);
  const remMinAfterGhati = minutesFromSunrise - ghati * 24;
  const rawPalas = remMinAfterGhati * 2.5;
  const pala = Math.floor(rawPalas);
  const vipala = Math.min(59, Math.floor((rawPalas - pala) * 60));

  // Weekday in birth timezone & Classical Vedic Vara (day begins at local Sunrise)
  const civilParts = getCivilDatePartsIn(instant, tzOffsetMinutes);
  const civilWeekday = new Date(Date.UTC(civilParts.year, civilParts.month, civilParts.day)).getUTCDay();
  const vedicWeekday = birthMinutesInTz < sunriseMin ? (civilWeekday + 6) % 7 : civilWeekday;

  return {
    sunrise: sunTimes.sunrise,
    sunset: sunTimes.sunset,
    sunriseMinutes: sunriseMin,
    sunsetMinutes: sunsetMin,
    dayLengthMinutes: dayLen,
    nightLengthMinutes: nightLen,
    birthMinutesInTz,
    minutesFromSunrise,
    isDayBirth,
    praharIndex,
    ghati,
    pala,
    vipala,
    civilWeekday,
    vedicWeekday
  };
}
