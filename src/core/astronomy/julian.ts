/**
 * High-Precision Julian Day & Multi-Century Secular Delta-T Engine (1900–2150+)
 * Reference: Jean Meeus "Astronomical Algorithms" & NASA Espenak–Meeus Delta-T Polynomials
 */
export function getJulianDay(date: Date): number {
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth() + 1;
  const day = date.getUTCDate();
  const hour = date.getUTCHours();
  const minute = date.getUTCMinutes();
  const second = date.getUTCSeconds();

  let y = year;
  let m = month;
  if (month <= 2) {
    y -= 1;
    m += 12;
  }

  // Gregorian century leap-year rule (accurately treats 2000 as leap and 1900/2100 as non-leap)
  const A = Math.floor(y / 100);
  const B = 2 - A + Math.floor(A / 4);

  const dayFraction = (hour + minute / 60 + second / 3600) / 24;
  const jd =
    Math.floor(365.25 * (y + 4716)) +
    Math.floor(30.6001 * (m + 1)) +
    day +
    dayFraction +
    B -
    1524.5;
  return jd;
}

/**
 * Delta-T on 1 January of 2005, 2006 … 2030 in seconds (measured by IERS up to the present, then its forecast), and of
 * 2030, 2040 … 2170 (the long-term forecast of Stephenson, Morrison & Hohenkerk 2016). Both as Swiss Ephemeris 2.10
 * uses them. The older Espenak–Meeus polynomial of 2005 foresaw 75 s for 2026; measured are 69 s, so every Tithi ended
 * 6 seconds early, and it ran away to 3 minutes by 2150.
 */
const DELTA_T_YEARLY = [
  64.69, 64.85, 65.15, 65.46, 65.78, 66.07, 66.32, 66.6, 66.91, 67.28, 67.64, 68.1, 68.59, 68.97, 69.22, 69.36,
  69.36, 69.29, 69.18, 69.1, 69.0, 68.9, 68.8, 68.8, 69.04, 69.28,
];
const DELTA_T_YEARLY_END = 2005 + DELTA_T_YEARLY.length - 1;
const DELTA_T_TEN_YEARS = [69.28, 71.8, 74.58, 77.64, 81.01, 84.7, 88.76, 93.18, 98.01, 103.27, 108.96, 115.06, 121.66, 128.79, 136.46];

/**
 * Dynamical Time correction Delta-T = TT - UT1 in seconds across 1900–2150+: NASA (Espenak & Meeus, "Five Millennium
 * Canon of Solar Eclipses") up to 2004, the tables above from 2005.
 */
export function getDeltaTSeconds(decimalYear: number): number {
  const y = decimalYear;
  if (y >= 1900 && y < 1920) {
    const t = y - 1900;
    return -2.79 + 1.494119 * t - 0.0598939 * t * t + 0.0061966 * t * t * t - 0.000197 * t * t * t * t;
  }
  if (y >= 1920 && y < 1941) {
    const t = y - 1920;
    return 21.2 + 0.84493 * t - 0.0761 * t * t + 0.0020936 * t * t * t;
  }
  if (y >= 1941 && y < 1961) {
    const t = y - 1950;
    return 29.07 + 0.407 * t - (t * t) / 233 + (t * t * t) / 2547;
  }
  if (y >= 1961 && y < 1986) {
    const t = y - 1975;
    return 45.45 + 1.067 * t - (t * t) / 260 - (t * t * t) / 718;
  }
  if (y >= 1986 && y < 2005) {
    const t = y - 2000;
    return (
      63.86 +
      0.3345 * t -
      0.060374 * t * t +
      0.0017275 * t * t * t +
      0.000651814 * t * t * t * t +
      0.00002373599 * t * t * t * t * t
    );
  }
  if (y >= 2005 && y < DELTA_T_YEARLY_END) {
    const i = Math.floor(y - 2005);
    return DELTA_T_YEARLY[i] + (DELTA_T_YEARLY[i + 1] - DELTA_T_YEARLY[i]) * (y - 2005 - i);
  }
  if (y >= DELTA_T_YEARLY_END && y < 2170) {
    const i = Math.floor((y - 2030) / 10);
    return DELTA_T_TEN_YEARS[i] + (DELTA_T_TEN_YEARS[i + 1] - DELTA_T_TEN_YEARS[i]) * ((y - 2030) / 10 - i);
  }
  const u = (y - 1820) / 100;
  return -20 + 32 * u * u;
}

/**
 * Ephemeris Dynamical Time Julian Day (JDE = JD_UT + DeltaT / 86400) across 1900–2150+.
 * Uses getDeltaTSeconds so Meeus J2000 TT planetary/lunar series
 * stay aligned with true UT/IST clock instants without artificial year-range cutoffs.
 */
export function getCalibratedEphemerisJulianDay(date: Date): number {
  const jdUt = getJulianDay(date);
  const year = date.getUTCFullYear();
  const decimalYear =
    year + (date.getUTCMonth() + (date.getUTCDate() - 0.5) / 30.4375) / 12;
  const deltaT = getDeltaTSeconds(decimalYear);
  return jdUt + deltaT / 86400;
}

export function getJulianCenturies(jd: number): number {
  return (jd - 2451545.0) / 36525.0;
}
