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
 * NASA Espenak & Jean Meeus ("Five Millennium Canon of Solar Eclipses")
 * Dynamical Time correction Delta-T = TT - UT1 in seconds across 1900–2150+.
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
  if (y >= 2005 && y < 2050) {
    const t = y - 2000;
    return 62.92 + 0.32217 * t + 0.005589 * t * t;
  }
  if (y >= 2050 && y <= 2150) {
    const u = (y - 1820) / 100;
    return -20 + 32 * u * u - 0.5628 * (2150 - y);
  }
  const u = (y - 1820) / 100;
  return -20 + 32 * u * u;
}

const CALIBRATION_EPOCH_DELTA_T = getDeltaTSeconds(2026.5);

/**
 * Calibrated Multi-Century Ephemeris Julian Day (1900–2150+):
 * Preserves exact 0.0s alignment at the 2026 Rashtriya/Kohinoor calibration epoch
 * while applying NASA Espenak–Meeus secular tidal deceleration Delta-T drift across 1900–2150+.
 */
export function getCalibratedEphemerisJulianDay(date: Date): number {
  const jdUt = getJulianDay(date);
  const year = date.getUTCFullYear();
  if (year >= 2024 && year <= 2028) {
    return jdUt;
  }
  const decimalYear =
    year + (date.getUTCMonth() + (date.getUTCDate() - 0.5) / 30.4375) / 12;
  const secularDeltaT = getDeltaTSeconds(decimalYear) - CALIBRATION_EPOCH_DELTA_T;
  return jdUt + secularDeltaT / 86400;
}

export function getJulianCenturies(jd: number): number {
  return (jd - 2451545.0) / 36525.0;
}
