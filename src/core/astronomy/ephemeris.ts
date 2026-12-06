import { getCalibratedEphemerisJulianDay, getJulianCenturies } from './julian';
import { getLahiriAyanamsha } from './ayanamsha';

export function normalizeDegrees(deg: number): number {
  let d = deg % 360;
  if (d < 0) d += 360;
  return d;
}

export function toRadians(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function toDegrees(rad: number): number {
  return (rad * 180) / Math.PI;
}

export interface PlanetaryPositionsRaw {
  sun: number;
  moon: number;
  mars: number;
  mercury: number;
  jupiter: number;
  venus: number;
  saturn: number;
  rahu: number;
  ketu: number;
  ayanamsa: number;
  isRetrograde?: {
    mars: boolean;
    mercury: boolean;
    jupiter: boolean;
    venus: boolean;
    saturn: boolean;
  };
}

/**
 * Solves Kepler's equation M = E - e*sin(E) iteratively
 */
function solveKepler(M_rad: number, e: number): number {
  let E = M_rad;
  for (let i = 0; i < 15; i++) {
    const delta = (E - e * Math.sin(E) - M_rad) / (1 - e * Math.cos(E));
    E -= delta;
    if (Math.abs(delta) < 1e-7) break;
  }
  return E;
}

/**
 * Calculates geocentric ecliptic longitude for an exterior or interior planet
 * using standard Keplerian orbital elements (NASA JPL Standish Table 1 & Table 2a/2b)
 */
function calculateGeocentricLongitude(
  T: number,
  a0: number, da: number,
  e0: number, de: number,
  I0: number, dI: number,
  L0: number, dL: number,
  w0: number, dw: number,
  O0: number, dO: number,
  xEarth: number, yEarth: number,
  deltaM: number = 0
): { longitude: number; x: number; y: number; z: number } {
  const a = a0 + da * T;
  const e = e0 + de * T;
  const I = toRadians(I0 + dI * T);
  const L = normalizeDegrees(L0 + dL * T);
  const w = normalizeDegrees(w0 + dw * T); // longitude of perihelion
  const O = toRadians(O0 + dO * T); // longitude of ascending node

  const M = normalizeDegrees(L - w + deltaM);
  const E = solveKepler(toRadians(M), e);

  // Position in orbital plane
  const xPrime = a * (Math.cos(E) - e);
  const yPrime = a * Math.sqrt(1 - e * e) * Math.sin(E);

  // Argument of periapsis
  const wArg = toRadians(w - toDegrees(O));

  // Heliocentric coordinates (J2000 ecliptic)
  const xHelio = (Math.cos(wArg) * Math.cos(O) - Math.sin(wArg) * Math.sin(O) * Math.cos(I)) * xPrime
               + (-Math.sin(wArg) * Math.cos(O) - Math.cos(wArg) * Math.sin(O) * Math.cos(I)) * yPrime;
  const yHelio = (Math.cos(wArg) * Math.sin(O) + Math.sin(wArg) * Math.cos(O) * Math.cos(I)) * xPrime
               + (-Math.sin(wArg) * Math.sin(O) + Math.cos(wArg) * Math.cos(O) * Math.cos(I)) * yPrime;
  const zHelio = (Math.sin(wArg) * Math.sin(I)) * xPrime
               + (Math.cos(wArg) * Math.sin(I)) * yPrime;

  // Geocentric coordinates (Earth-centered)
  const xGeo = xHelio - xEarth;
  const yGeo = yHelio - yEarth;

  const lonGeo = toDegrees(Math.atan2(yGeo, xGeo));
  return {
    longitude: normalizeDegrees(lonGeo),
    x: xGeo,
    y: yGeo,
    z: zHelio
  };
}

/**
 * Multi-Century Astronomical Ephemeris Engine (1900–2150+)
 * - Secular NASA Espenak–Meeus Delta-T tidal correction anchored at the 2026 Indian Panchang epoch
 * - NASA JPL Standish Table 2a+2b (3000 BC – 3000 AD) 2:5 Jupiter–Saturn Great Inequality for Guru & Shani
 * - Converts Tropical Coordinates to Sidereal (Nirayana) with Lahiri Ayanamsha (where nutation cancels identically)
 */
function _calculateBasePositions(date: Date): Omit<PlanetaryPositionsRaw, 'isRetrograde'> {
  const jd = getCalibratedEphemerisJulianDay(date);
  const T = getJulianCenturies(jd);
  const ayanamsa = getLahiriAyanamsha(jd);

  // 1. Sun Geometric Mean Longitude & Earth Heliocentric Position
  const L0_sun = normalizeDegrees(280.46646 + 36000.76983 * T + 0.0003032 * T * T);
  const M_sun = normalizeDegrees(357.52911 + 35999.05029 * T - 0.0001537 * T * T);
  const C_sun = (1.914602 - 0.004817 * T - 0.000014 * T * T) * Math.sin(toRadians(M_sun))
              + (0.019993 - 0.000101 * T) * Math.sin(toRadians(2 * M_sun))
              + 0.000289 * Math.sin(toRadians(3 * M_sun));
  // Apparent tropical longitude of Sun includes -20.49" (-0.00569°) annual aberration (Meeus Ch. 25)
  const sunTropical = normalizeDegrees(L0_sun + C_sun - 0.00569);
  const sunSidereal = normalizeDegrees(sunTropical - ayanamsa);

  // Earth heliocentric position (opposite of Sun's geometric geocentric direction)
  const earthSunDist = 1.000001018 * (1 - 0.016708634 * Math.cos(toRadians(M_sun)));
  const earthHelioLon = normalizeDegrees(L0_sun + C_sun + 180);
  const xEarth = earthSunDist * Math.cos(toRadians(earthHelioLon));
  const yEarth = earthSunDist * Math.sin(toRadians(earthHelioLon));

  // 2. Moon Mean Longitude & Periodic Perturbations (Jean Meeus Ch. 47, Table 47.A)
  // NOTE: Eccentricity factor E applies ONLY to terms containing Sun's mean anomaly M_sun (once for ±M_sun, E² for ±2*M_sun).
  const L_moon = normalizeDegrees(218.3164477 + 481267.88123421 * T - 0.0015786 * T * T + (T * T * T) / 538841 - (T * T * T * T) / 65194000);
  const D_moon = normalizeDegrees(297.8501921 + 445267.1114034 * T - 0.0018819 * T * T + (T * T * T) / 545868 - (T * T * T * T) / 113065000);
  const M_moon = normalizeDegrees(134.9633964 + 477198.8675055 * T + 0.0087414 * T * T + (T * T * T) / 69699 - (T * T * T * T) / 14712000);
  const F_moon = normalizeDegrees(93.2720950 + 483202.0175233 * T - 0.0036539 * T * T - (T * T * T) / 3526000 + (T * T * T * T) / 863310000);

  const E = 1 - 0.002516 * T - 0.0000074 * T * T;
  const E2 = E * E;

  const A1 = 119.75 + 131.849 * T;
  const A2 = 53.09 + 479264.290 * T;

  const moonPerturbations =
      6.288774 * Math.sin(toRadians(M_moon))
    + 1.274027 * Math.sin(toRadians(2 * D_moon - M_moon))
    + 0.658314 * Math.sin(toRadians(2 * D_moon))
    + 0.213618 * Math.sin(toRadians(2 * M_moon))
    - 0.185116 * E * Math.sin(toRadians(M_sun))
    - 0.114332 * Math.sin(toRadians(2 * F_moon))
    + 0.058793 * Math.sin(toRadians(2 * D_moon - 2 * M_moon))
    + 0.057066 * E * Math.sin(toRadians(2 * D_moon - M_sun - M_moon))
    + 0.053322 * Math.sin(toRadians(2 * D_moon + M_moon))
    + 0.045758 * E * Math.sin(toRadians(2 * D_moon - M_sun))
    - 0.040923 * E * Math.sin(toRadians(M_sun - M_moon))
    - 0.034720 * Math.sin(toRadians(D_moon))
    - 0.030383 * E * Math.sin(toRadians(M_sun + M_moon))
    + 0.015327 * Math.sin(toRadians(2 * D_moon - 2 * F_moon))
    - 0.012528 * Math.sin(toRadians(M_moon + 2 * F_moon))
    + 0.010980 * Math.sin(toRadians(M_moon - 2 * F_moon))
    + 0.010675 * Math.sin(toRadians(4 * D_moon - M_moon))
    + 0.010034 * Math.sin(toRadians(3 * M_moon))
    + 0.008548 * Math.sin(toRadians(4 * D_moon - 2 * M_moon))
    - 0.007888 * E * Math.sin(toRadians(2 * D_moon + M_sun - M_moon))
    - 0.006766 * E * Math.sin(toRadians(2 * D_moon + M_sun))
    - 0.005163 * Math.sin(toRadians(D_moon - M_moon))
    + 0.004987 * E * Math.sin(toRadians(D_moon + M_sun))
    + 0.004036 * E * Math.sin(toRadians(2 * D_moon - M_sun + M_moon))
    + 0.003994 * Math.sin(toRadians(2 * D_moon + 2 * M_moon))
    + 0.003861 * Math.sin(toRadians(4 * D_moon))
    + 0.003665 * Math.sin(toRadians(2 * D_moon - 3 * M_moon))
    - 0.002689 * E * Math.sin(toRadians(M_sun - 2 * M_moon))
    - 0.002602 * Math.sin(toRadians(2 * D_moon - M_moon + 2 * F_moon))
    + 0.002390 * E * Math.sin(toRadians(2 * D_moon - M_sun - 2 * M_moon))
    - 0.002348 * Math.sin(toRadians(D_moon + M_moon))
    + 0.002236 * E2 * Math.sin(toRadians(2 * D_moon - 2 * M_sun))
    - 0.002120 * E * Math.sin(toRadians(M_sun + 2 * M_moon))
    - 0.002069 * E2 * Math.sin(toRadians(2 * M_sun))
    + 0.002048 * E2 * Math.sin(toRadians(2 * D_moon - 2 * M_sun - M_moon))
    - 0.001773 * Math.sin(toRadians(2 * D_moon + M_moon - 2 * F_moon))
    - 0.001595 * Math.sin(toRadians(2 * D_moon + 2 * F_moon))
    + 0.001215 * E * Math.sin(toRadians(4 * D_moon - M_sun - M_moon))
    - 0.001110 * Math.sin(toRadians(2 * M_moon + 2 * F_moon))
    + 0.003958 * Math.sin(toRadians(A1))
    + 0.001962 * Math.sin(toRadians(L_moon - F_moon))
    + 0.000318 * Math.sin(toRadians(A2));
  const moonTropical = normalizeDegrees(L_moon + moonPerturbations);
  const moonSidereal = normalizeDegrees(moonTropical - ayanamsa);

  // 3. True Geocentric Coordinates for All Planets (NASA JPL Standish Multi-Century Elements)
  // Mercury
  const merc = calculateGeocentricLongitude(
    T,
    0.38709927, 0.00000037,
    0.20563593, 0.00001906,
    7.00497902, -0.00594749,
    252.25032350, 149472.67411175,
    77.45779628, 0.16047689,
    48.33076593, -0.12534081,
    xEarth, yEarth
  );

  // Venus
  const ven = calculateGeocentricLongitude(
    T,
    0.72333566, 0.00000390,
    0.00677672, -0.00004107,
    3.39467605, -0.00078890,
    181.97909950, 58517.81538729,
    131.60246718, 0.00268329,
    76.67984255, -0.27769418,
    xEarth, yEarth
  );

  // Mars
  const mars = calculateGeocentricLongitude(
    T,
    1.52371034, 0.00001847,
    0.09339410, 0.00007882,
    1.84969142, -0.00813131,
    -4.55343205, 19140.30268499,
    -23.94362959, 0.44441088,
    49.55953891, -0.29257343,
    xEarth, yEarth
  );

  // Jupiter (NASA JPL Standish Table 2a + 2b 3000 BC – 3000 AD with 2:5 Great Inequality for 1900–2150+ Rashi accuracy)
  const fGreatIneq = toRadians(38.35125000 * T);
  const deltaMJup =
    -0.00012452 * T * T +
    0.06064060 * Math.cos(fGreatIneq) -
    0.35635438 * Math.sin(fGreatIneq);
  const jup = calculateGeocentricLongitude(
    T,
    5.20248019, -0.00002864,
    0.04853590, 0.00018026,
    1.29861416, -0.00322699,
    34.33479152, 3034.90371757,
    14.27495244, 0.18199196,
    100.29282654, 0.13024619,
    xEarth, yEarth,
    deltaMJup
  );

  // Saturn (NASA JPL Standish Table 2a + 2b 3000 BC – 3000 AD with 2:5 Great Inequality for 1900–2150+ Rashi accuracy)
  const deltaMSat =
    0.00025899 * T * T -
    0.13434469 * Math.cos(fGreatIneq) +
    0.87320147 * Math.sin(fGreatIneq);
  const sat = calculateGeocentricLongitude(
    T,
    9.54149883, -0.00003065,
    0.05550825, -0.00032044,
    2.49424102, 0.00451969,
    50.07571329, 1222.11494724,
    92.86136063, 0.54179478,
    113.63998702, -0.25015002,
    xEarth, yEarth,
    deltaMSat
  );

  // Convert to Sidereal (Nirayana) with Lahiri Ayanamsha
  const mercurySidereal = normalizeDegrees(merc.longitude - ayanamsa);
  const venusSidereal = normalizeDegrees(ven.longitude - ayanamsa);
  const marsSidereal = normalizeDegrees(mars.longitude - ayanamsa);
  const jupiterSidereal = normalizeDegrees(jup.longitude - ayanamsa);
  const saturnSidereal = normalizeDegrees(sat.longitude - ayanamsa);

  // 4. Rahu & Ketu (Mean Lunar Node)
  const omega = normalizeDegrees(125.04452 - 1934.136261 * T + 0.0020708 * T * T);
  const rahuSidereal = normalizeDegrees(omega - ayanamsa);
  const ketuSidereal = normalizeDegrees(rahuSidereal + 180);

  return {
    sun: sunSidereal,
    moon: moonSidereal,
    mars: marsSidereal,
    mercury: mercurySidereal,
    jupiter: jupiterSidereal,
    venus: venusSidereal,
    saturn: saturnSidereal,
    rahu: rahuSidereal,
    ketu: ketuSidereal,
    ayanamsa: ayanamsa
  };
}

/**
 * Sidereal longitudes only (same math as calculatePlanetaryPositions, without the
 * second evaluation for retrograde flags) — for fast time scans such as finding
 * the next Rashi change of a graha.
 */
export function calculateSiderealLongitudes(date: Date): Omit<PlanetaryPositionsRaw, 'isRetrograde'> {
  return _calculateBasePositions(date);
}

export function calculatePlanetaryPositions(date: Date): PlanetaryPositionsRaw {
  const current = _calculateBasePositions(date);
  const prevDate = new Date(date.getTime() - 86400000);
  const prev = _calculateBasePositions(prevDate);
  
  return {
    ...current,
    isRetrograde: {
      mars: normalizeDegrees(current.mars - prev.mars) > 180,
      mercury: normalizeDegrees(current.mercury - prev.mercury) > 180,
      jupiter: normalizeDegrees(current.jupiter - prev.jupiter) > 180,
      venus: normalizeDegrees(current.venus - prev.venus) > 180,
      saturn: normalizeDegrees(current.saturn - prev.saturn) > 180
    }
  };
}

export interface PlanetaryDailySpeeds {
  sun: number;
  moon: number;
  mars: number;
  mercury: number;
  jupiter: number;
  venus: number;
  saturn: number;
  rahu: number;
}

/**
 * Signed apparent geocentric daily motion (deg/day) via +/-12h central difference.
 * Negative values indicate retrograde (Vakri) motion.
 */
export function calculatePlanetarySpeeds(date: Date): PlanetaryDailySpeeds {
  const halfDayMs = 12 * 3600 * 1000;
  const before = _calculateBasePositions(new Date(date.getTime() - halfDayMs));
  const after = _calculateBasePositions(new Date(date.getTime() + halfDayMs));

  const signedDelta = (a: number, b: number) => {
    let diff = (b - a) % 360;
    if (diff > 180) diff -= 360;
    if (diff < -180) diff += 360;
    return diff;
  };

  return {
    sun: signedDelta(before.sun, after.sun),
    moon: signedDelta(before.moon, after.moon),
    mars: signedDelta(before.mars, after.mars),
    mercury: signedDelta(before.mercury, after.mercury),
    jupiter: signedDelta(before.jupiter, after.jupiter),
    venus: signedDelta(before.venus, after.venus),
    saturn: signedDelta(before.saturn, after.saturn),
    rahu: signedDelta(before.rahu, after.rahu)
  };
}
