import { toRadians, toDegrees, sunDeclinationAndEquationOfTime } from './ephemeris';
import { getDeltaTSeconds } from './julian';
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
 * Sunrise and sunset (upper edge of the Sun, 34' of refraction) from the app's own Sun position,
 * within a few seconds of Swiss Ephemeris in India (`sunAccuracy.test.ts`).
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
  // Everything is counted from 0h UT of the civil day, so one date has one sunrise whatever moment is passed in.
  const jd0 = Date.UTC(civil.year, civil.month, civil.day) / 86400000 + 2440587.5;
  const deltaT = getDeltaTSeconds(civil.year + (civil.month + 0.5) / 12);
  const zenithCos = Math.cos(toRadians(90.833)); // upper edge of the Sun, 34' of refraction
  const latRad = toRadians(latitude);

  const noonAt = (utMin: number) => 720 - 4 * longitude - sunDeclinationAndEquationOfTime(jd0 + utMin / 1440, deltaT).equationOfTime;
  const solarNoonUTC = noonAt(720 - 4 * longitude);

  /** Half of the day's arc in degrees for the declination at that moment; 0 = Sun never rises, 180 = never sets. */
  const halfArcAt = (utMin: number) => {
    const decl = toRadians(sunDeclinationAndEquationOfTime(jd0 + utMin / 1440, deltaT).declination);
    const cosHA = zenithCos / (Math.cos(latRad) * Math.cos(decl)) - Math.tan(latRad) * Math.tan(decl);
    return cosHA >= 1 ? 0 : cosHA <= -1 ? 180 : toDegrees(Math.acos(cosHA));
  };
  /** The Sun moves while the day goes on, so sunrise and sunset are each worked out at their own moment. */
  const edgeOfDay = (side: -1 | 1) => {
    const noonArc = halfArcAt(solarNoonUTC);
    let at = solarNoonUTC + side * noonArc * 4;
    if (noonArc === 0 || noonArc === 180) return at;
    for (let i = 0; i < 3; i++) at = noonAt(at) + side * halfArcAt(at) * 4;
    return at;
  };

  const sunriseMinutes = edgeOfDay(-1) + timezoneOffsetMinutes;
  const sunsetMinutes = edgeOfDay(1) + timezoneOffsetMinutes;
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
    dayLengthMinutes: Math.round(sunsetMinutes - sunriseMinutes),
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
