import { getCalibratedEphemerisJulianDay, getJulianCenturies } from './julian';
import { getLahiriAyanamsha } from './ayanamsha';
import {
  EARTH_DISTANCE_PULLS,
  JUPITER_PULLS,
  MARS_PULLS,
  MERCURY_PULLS,
  SATURN_PULLS,
  VENUS_PULLS,
  sumPulls,
  type PlanetPulls,
} from './planetPulls';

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
 * Precession of a heliocentric ecliptic vector from the J2000.0 ecliptic and equinox to the
 * mean ecliptic and equinox of date (Meeus, "Astronomical Algorithms", eq. 21.5, IAU 1976
 * precession with the starting epoch at J2000.0, so T = 0 and t = centuries from J2000.0).
 * The Standish elements give positions in the J2000.0 frame, while the Earth (from the Sun
 * series), the Moon and the Lahiri ayanamsha in this file are all of date. Without this rotation
 * the planets drifted by the precession rate (~1.4° per century) away from 2000 — e.g. Guru and
 * Shani were ~0.5° behind in 2025 and ~2° behind by 2150 when checked against NASA/JPL Horizons.
 */
function precessEclipticFromJ2000(x: number, y: number, z: number, t: number): { x: number; y: number; z: number } {
  const arcsec = 1 / 3600;
  const eta = toRadians((47.0029 * t - 0.03302 * t * t + 0.00006 * t * t * t) * arcsec);
  const Pi = toRadians(174.876384 + (-869.8089 * t + 0.03536 * t * t) * arcsec);
  const p = toRadians((5029.0966 * t + 1.11113 * t * t - 0.000006 * t * t * t) * arcsec);
  const r = Math.hypot(x, y, z);
  if (r === 0) return { x, y, z };
  const lambda0 = Math.atan2(y, x);
  const beta0 = Math.asin(z / r);
  const A = Math.cos(eta) * Math.cos(beta0) * Math.sin(Pi - lambda0) - Math.sin(eta) * Math.sin(beta0);
  const B = Math.cos(beta0) * Math.cos(Pi - lambda0);
  const C = Math.cos(eta) * Math.sin(beta0) + Math.sin(eta) * Math.cos(beta0) * Math.sin(Pi - lambda0);
  const lambda = p + Pi - Math.atan2(A, B);
  const beta = Math.asin(Math.max(-1, Math.min(1, C)));
  return {
    x: r * Math.cos(beta) * Math.cos(lambda),
    y: r * Math.cos(beta) * Math.sin(lambda),
    z: r * Math.sin(beta),
  };
}

/**
 * Periodic corrections to a planet's heliocentric ecliptic longitude and latitude (degrees) and,
 * optionally, to its distance from the Sun (au).
 */
type HelioPerturbation = (T: number) => { dLon: number; dLat: number; dR?: number };

/**
 * Mean anomalies of Jupiter, Saturn and Uranus (radians) used as the arguments of the giant-planet
 * perturbations (P. Schlyter, "How to compute planetary positions": d = days from 2000 Jan 0.0).
 */
function jupiterSaturnMeanAnomalies(T: number): { Mj: number; Ms: number; Mu: number } {
  const d = T * 36525 + 1.5;
  return {
    Mj: toRadians(19.895 + 0.0830853001 * d),
    Ms: toRadians(316.967 + 0.0334442282 * d),
    Mu: toRadians(142.5905 + 0.011725806 * d),
  };
}

/** The pulls of the other planets as a correction to the Kepler orbit, after `before` if there is one. */
const withPulls =
  (pulls: PlanetPulls, before?: HelioPerturbation): HelioPerturbation =>
  (T) => {
    const b = before?.(T);
    return {
      dLon: (b?.dLon ?? 0) + sumPulls(pulls.lon, T) / 3600,
      dLat: (b?.dLat ?? 0) + sumPulls(pulls.lat, T) / 3600,
      dR: (b?.dR ?? 0) + sumPulls(pulls.r, T) / 206265,
    };
  };
const MERCURY_PERTURBATION = withPulls(MERCURY_PULLS);
const VENUS_PERTURBATION = withPulls(VENUS_PULLS);
const MARS_PERTURBATION = withPulls(MARS_PULLS);

/** One residual term: [power of T, multiplier of Mj, of Ms, of Mu, sin coefficient, cos coefficient]. */
type HelioResidualTerm = readonly [number, number, number, number, number, number];
interface HelioResidualSeries {
  /** c0 + c1·T + c2·T² */
  poly: readonly [number, number, number];
  terms: readonly HelioResidualTerm[];
}
/** lon / lat in degrees, r in au. */
interface HelioResidual {
  lon: HelioResidualSeries;
  lat: HelioResidualSeries;
  r: HelioResidualSeries;
}

function evaluateHelioResidual(series: HelioResidualSeries, T: number, Mj: number, Ms: number, Mu: number): number {
  let sum = series.poly[0] + series.poly[1] * T + series.poly[2] * T * T;
  for (const [power, kj, ks, ku, sinCoef, cosCoef] of series.terms) {
    const arg = kj * Mj + ks * Ms + ku * Mu;
    sum += (power === 0 ? 1 : T ** power) * (sinCoef * Math.sin(arg) + cosCoef * Math.cos(arg));
  }
  return sum;
}

/*
 * Guru / Shani residual series (JPL DE441).
 * Standish's mean elements plus Schlyter's short series leave Guru and Shani about 0.02° (rms)
 * from the real planets, which still moved their Rashi-change moments by hours (up to ~20 h for
 * the slow Shani). What remains is the slow drift of the orbit's eccentricity / perihelion over
 * 1900–2150 and the smaller Jupiter–Saturn–Uranus inequalities. These series hold exactly that
 * remainder: they were fitted by least squares to the NASA/JPL Horizons DE441 heliocentric
 * positions of Jupiter (599) and Saturn (699), J2000 ecliptic, every 20 days from 1900-01-01 to
 * 2150-12-31 (4584 dates), with arguments built from the same mean anomalies Mj, Ms, Mu.
 * The result against DE441 over 1900–2150 (heliocentric):
 *   Guru  longitude 0.0197° → 0.0016° rms (max 0.0043°), distance 0.0027 → 0.0002 au rms
 *   Shani longitude 0.0232° → 0.0019° rms (max 0.0057°), distance 0.0131 → 0.0006 au rms
 * Fitted only on 1900–2100 and tested on 2100–2150 the Guru series still left 0.003° rms and the
 * Shani series 0.012° rms, so outside 1900–2150 they keep helping, just less.
 * Regression test: src/tests/ephemerisJpl.test.ts.
 */
const GURU_DE441_RESIDUAL: HelioResidual = {
  lon: {
    poly: [-0.000932, 0.018147, 0.003688],
    terms: [
      [1, 1, 0, 0, -0.00318, 0.01811],
      [0, 1, 0, 0, -0.0023, -0.00813],
      [0, 2, 0, 0, -0.00065, -0.0024],
      [0, 3, -3, 0, -0.0017, 0.00477],
      [0, 3, -4, 0, -0.00356, 0.00188],
      [0, 1, -1, 0, -0.0038, -0.00049],
      [0, 3, -2, 0, -0.00311, -0.00139],
      [0, 1, -3, 0, -0.00279, -0.00118],
      [0, 1, -2, -4, 0.00185, -0.00127],
      [0, 0, 2, 0, 0.00097, 0.00167],
      [0, 2, -1, 0, 0.00014, 0.00139],
      [0, 2, -3, 3, -0.0003, -0.00123],
      [0, 1, 1, 4, -0.00114, 0.00093],
    ],
  },
  lat: {
    poly: [0.000079, -0.00023, 0.000059],
    terms: [
      [1, 1, 0, 0, -0.0011, -0.00116],
      [0, 1, 0, 0, -0.00378, -0.00583],
      [0, 2, 0, 0, -0.00067, -0.00012],
      [0, 0, 2, 0, 0.00018, -0.00071],
      [0, 3, -2, 0, -0.00026, 0.00055],
    ],
  },
  r: {
    poly: [0.000499, 0.000004, -0.000065],
    terms: [
      [1, 1, 0, 0, 0.00043, 0.00129],
      [0, 1, 0, 0, -0.00201, 0.00055],
      [0, 2, 0, 0, -0.00012, 0.00002],
      [0, 2, -2, 0, -0.00101, 0.00264],
      [0, 2, -3, 0, 0.00075, -0.00049],
      [0, 1, -1, 0, 0.00063, 0.0001],
      [0, 3, -3, 0, 0.00028, 0.00013],
      [0, 1, -2, 0, 0.00005, 0.00031],
      [0, 3, -4, 0, 0.00009, 0.00019],
    ],
  },
};

const SHANI_DE441_RESIDUAL: HelioResidual = {
  lon: {
    poly: [0.007542, 0.006654, -0.006706],
    terms: [
      [1, 0, 1, 0, -0.00528, -0.003],
      [0, 0, 1, 0, 0.00587, -0.0253],
      [0, 0, 2, 0, -0.00499, -0.0026],
      [0, 2, -2, 0, 0.0085, 0.0029],
      [0, 1, -1, 0, 0.0086, -0.00182],
      [0, 1, -3, -4, -0.00085, 0.00368],
      [0, 1, -4, 3, -0.00014, 0.00347],
      [0, 0, 2, -2, -0.00321, -0.00121],
      [0, 0, 1, -1, -0.00007, 0.00258],
      [0, 1, -5, 0, -0.00206, -0.00114],
      [0, 2, -5, 1, -0.0021, 0.00056],
      [0, 3, -3, 0, 0.00114, -0.00141],
      [0, 1, 1, -4, -0.00197, 0.00173],
    ],
  },
  lat: {
    poly: [-0.000522, 0.002547, -0.000136],
    terms: [
      [1, 0, 1, 0, -0.0021, 0.00053],
      [0, 0, 1, 0, -0.006, 0.00014],
      [0, 0, 2, 0, -0.00242, 0.00205],
      [0, 1, -3, 0, 0.00331, 0.00035],
      [0, 1, -1, 0, 0.00251, -0.00143],
      [0, 1, -3, -4, -0.00224, 0.00084],
      [0, 1, 1, -4, -0.00018, 0.00168],
    ],
  },
  r: {
    poly: [-0.002348, -0.000085, 0.001118],
    terms: [
      [1, 0, 1, 0, 0.01266, -0.00494],
      [0, 0, 1, 0, 0.00291, 0.01279],
      [0, 0, 2, 0, -0.00052, 0.0001],
      [0, 1, -1, 0, 0.00818, 0.00095],
      [0, 1, -2, 0, -0.00086, -0.00566],
      [0, 2, -2, 0, 0.00051, -0.00132],
      [0, 1, -3, -1, -0.0003, 0.00095],
      [0, 1, -1, -1, 0.0006, 0.00063],
      [0, 2, -3, -2, -0.00044, -0.00044],
    ],
  },
};

/**
 * Jupiter–Saturn mutual perturbations of Guru (P. Schlyter's series). The 2:5 "great
 * inequality" term (−0.332° sin(2Mj − 5Ms − 67.6°)) is left out here because the Standish
 * Table 2b mean-anomaly correction below already carries it (for Guru that keeps the error
 * smallest around the present: against NASA/JPL Horizons 1900–2150, 0.020° rms, ≤ 0.036° for 1950–2050).
 * GURU_DE441_RESIDUAL then removes most of what is left (see above).
 */
const JUPITER_PERTURBATION: HelioPerturbation = withPulls(JUPITER_PULLS, (T) => {
  const { Mj, Ms, Mu } = jupiterSaturnMeanAnomalies(T);
  const dLon =
    -0.056 * Math.sin(2 * Mj - 2 * Ms + toRadians(21)) +
    0.042 * Math.sin(3 * Mj - 5 * Ms + toRadians(21)) -
    0.036 * Math.sin(Mj - 2 * Ms) +
    0.022 * Math.cos(Mj - Ms) +
    0.023 * Math.sin(2 * Mj - 3 * Ms + toRadians(52)) -
    0.016 * Math.sin(Mj - 5 * Ms - toRadians(69));
  return {
    dLon: dLon + evaluateHelioResidual(GURU_DE441_RESIDUAL.lon, T, Mj, Ms, Mu),
    dLat: evaluateHelioResidual(GURU_DE441_RESIDUAL.lat, T, Mj, Ms, Mu),
    dR: evaluateHelioResidual(GURU_DE441_RESIDUAL.r, T, Mj, Ms, Mu),
  };
});

/**
 * Jupiter–Saturn mutual perturbations of Shani (P. Schlyter's series, including the 2:5 great
 * inequality +0.812° sin(2Mj − 5Ms − 67.6°)). For Shani this full series is used instead of the
 * Standish Table 2b cos/sin term: against NASA/JPL Horizons 1900–2150 (1256 dates) it leaves
 * 0.024° rms / 0.065° max error, versus 0.055° rms with a slow drift using Table 2b.
 * SHANI_DE441_RESIDUAL then removes most of what is left (see above).
 */
const SATURN_PERTURBATION: HelioPerturbation = withPulls(SATURN_PULLS, (T) => {
  const { Mj, Ms, Mu } = jupiterSaturnMeanAnomalies(T);
  const dLon =
    0.812 * Math.sin(2 * Mj - 5 * Ms - toRadians(67.6)) -
    0.229 * Math.cos(2 * Mj - 4 * Ms - toRadians(2)) +
    0.119 * Math.sin(Mj - 2 * Ms - toRadians(3)) +
    0.046 * Math.sin(2 * Mj - 6 * Ms - toRadians(69)) +
    0.014 * Math.sin(Mj - 3 * Ms + toRadians(32));
  const dLat =
    -0.02 * Math.cos(2 * Mj - 4 * Ms - toRadians(2)) +
    0.018 * Math.sin(2 * Mj - 6 * Ms - toRadians(49));
  return {
    dLon: dLon + evaluateHelioResidual(SHANI_DE441_RESIDUAL.lon, T, Mj, Ms, Mu),
    dLat: dLat + evaluateHelioResidual(SHANI_DE441_RESIDUAL.lat, T, Mj, Ms, Mu),
    dR: evaluateHelioResidual(SHANI_DE441_RESIDUAL.r, T, Mj, Ms, Mu),
  };
});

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
  deltaM: number = 0,
  perturb?: HelioPerturbation
): { longitude: number; x: number; y: number; z: number } {
  // Heliocentric position of the planet at time Tc (Julian centuries TT from J2000.0),
  // returned in the mean ecliptic & equinox of date.
  const heliocentricOfDate = (Tc: number): { x: number; y: number; z: number } => {
    const a = a0 + da * Tc;
    const e = e0 + de * Tc;
    const I = toRadians(I0 + dI * Tc);
    const L = normalizeDegrees(L0 + dL * Tc);
    const w = normalizeDegrees(w0 + dw * Tc); // longitude of perihelion
    const O = toRadians(O0 + dO * Tc); // longitude of ascending node

    const M = normalizeDegrees(L - w + deltaM);
    const E = solveKepler(toRadians(M), e);

    // Position in orbital plane
    const xPrime = a * (Math.cos(E) - e);
    const yPrime = a * Math.sqrt(1 - e * e) * Math.sin(E);

    // Argument of periapsis
    const wArg = toRadians(w - toDegrees(O));

    // Heliocentric coordinates (J2000 ecliptic)
    let hx = (Math.cos(wArg) * Math.cos(O) - Math.sin(wArg) * Math.sin(O) * Math.cos(I)) * xPrime
           + (-Math.sin(wArg) * Math.cos(O) - Math.cos(wArg) * Math.sin(O) * Math.cos(I)) * yPrime;
    let hy = (Math.cos(wArg) * Math.sin(O) + Math.sin(wArg) * Math.cos(O) * Math.cos(I)) * xPrime
           + (-Math.sin(wArg) * Math.sin(O) + Math.cos(wArg) * Math.cos(O) * Math.cos(I)) * yPrime;
    let hz = (Math.sin(wArg) * Math.sin(I)) * xPrime
           + (Math.cos(wArg) * Math.sin(I)) * yPrime;

    // Periodic pulls of the other planets
    if (perturb) {
      const { dLon, dLat, dR = 0 } = perturb(Tc);
      const r0 = Math.hypot(hx, hy, hz);
      const r = r0 + dR;
      const lon = Math.atan2(hy, hx) + toRadians(dLon);
      const lat = Math.asin(hz / r0) + toRadians(dLat);
      hx = r * Math.cos(lat) * Math.cos(lon);
      hy = r * Math.cos(lat) * Math.sin(lon);
      hz = r * Math.sin(lat);
    }

    // J2000.0 ecliptic → mean ecliptic & equinox of date (same frame as the Earth / Sun below)
    return precessEclipticFromJ2000(hx, hy, hz, Tc);
  };

  // Light-time (Meeus Ch. 33): we see the planet where it was when its light left it,
  // 0.0057755183 days per au of distance (about 35–50 min for Guru, 70–90 min for Shani).
  const geometric = heliocentricOfDate(T);
  const distance = Math.hypot(geometric.x - xEarth, geometric.y - yEarth, geometric.z);
  const ofDate = heliocentricOfDate(T - (0.0057755183 * distance) / 36525);

  // Geocentric coordinates (Earth-centered)
  const xGeo = ofDate.x - xEarth;
  const yGeo = ofDate.y - yEarth;
  const zGeo = ofDate.z;

  // Annual aberration (Meeus eq. 23.2, κ = 20.49552"), the same effect the Sun gets above.
  const lonRad = Math.atan2(yGeo, xGeo);
  const latRad = Math.atan2(zGeo, Math.hypot(xGeo, yGeo));
  const sunLonRad = Math.atan2(-yEarth, -xEarth);
  const eEarth = 0.016708634 - 0.000042037 * T;
  const piEarth = toRadians(102.93735 + 1.71946 * T + 0.00046 * T * T);
  const kappa = 20.49552 / 3600;
  const aberration = (-kappa * Math.cos(sunLonRad - lonRad) + eEarth * kappa * Math.cos(piEarth - lonRad)) / Math.cos(latRad);

  return {
    longitude: normalizeDegrees(toDegrees(lonRad) + aberration),
    x: xGeo,
    y: yGeo,
    z: zGeo
  };
}

/** Mean longitude of the Moon's ascending node (Madhyam Rahu), mean equinox of date (Meeus eq. 47.7). */
function meanLunarNodeTropical(T: number): number {
  return normalizeDegrees(125.04452 - 1934.136261 * T + 0.0020708 * T * T);
}

/*
 * True (Spashta) Rahu — the osculating node of the Moon's orbit on the ecliptic of date.
 * Spashta Rahu = Madhyam Rahu + the periodic terms below; arguments are the Moon's mean elongation D,
 * the Sun's mean anomaly M, the Moon's mean anomaly M′ and its argument of latitude F (Meeus ch. 47).
 * The first five terms are Meeus's own (−1.4979 sin 2(D−F) …). The full set was fitted by least
 * squares to the osculating node worked out from NASA/JPL Horizons DE441 geocentric Moon position and
 * velocity vectors (h = r × v, precessed to the ecliptic of date), every 2 days from 1900 to 2150
 * (45 838 dates): 1.075° rms of (true − mean) → 0.0037° rms, 0.021° max left over. Checked against
 * Drik Panchang's True-Rahu Rashi changes 2022–2030: within 0.2–0.5 h once the same ayanamsha is used.
 * Each row: [D, M, M′, F multipliers, sin coefficient, cos coefficient] in degrees.
 */
const TRUE_NODE_CONSTANT = 0.00022;
const TRUE_NODE_TERMS: readonly (readonly [number, number, number, number, number, number])[] = [
  [2, 0, 0, -2, -1.49776, 0],
  [0, 1, 0, 0, -0.1499, 0],
  [2, 0, 0, 0, -0.12263, 0],
  [0, 0, 0, 2, 0.11764, 0],
  [0, 0, 2, -2, -0.08002, 0],
  [2, -1, 0, -2, -0.06146, 0],
  [2, 0, -1, 0, 0.04902, 0],
  [0, 0, 1, -2, 0.04096, 0],
  [0, 0, 1, 0, 0.03265, 0],
  [2, 1, 0, -2, 0.03234, 0],
  [1, 1, 0, -1, 0.0015, -0.0269],
  [4, 0, 0, -4, 0.01963, 0],
  [2, 0, -1, -2, 0.01801, 0],
  [2, 0, 1, -2, -0.01502, 0],
  [2, 0, -2, 0, 0.01496, 0],
  [2, -1, 0, 0, -0.00779, 0],
  [2, 0, 1, 0, -0.00447, 0],
  [0, 0, 1, 2, 0.00433, 0],
  [1, 0, -1, 0, -0.00424, 0],
  [0, 1, 0, -2, -0.00311, 0],
  [2, -1, -1, 0, 0.00306, 0],
  [2, 0, 0, -4, 0.00291, 0],
  [0, 1, 0, 2, 0.00276, 0],
  [4, 0, -1, -2, -0.00247, 0],
  [2, 0, 2, -4, 0.00211, 0],
  [1, 0, 0, 0, -0.00204, -0.00002],
  [4, 0, 0, -2, -0.00171, 0],
  [1, 0, 1, -2, 0.00162, 0],
  [4, -1, 0, -4, 0.00161, 0],
  [2, 1, 0, 0, 0.00147, 0],
];

/** True (Spashta) Rahu, tropical, mean equinox of date (degrees). */
function trueLunarNodeTropical(T: number): number {
  const D = toRadians(297.8501921 + 445267.1114034 * T - 0.0018819 * T * T);
  const M = toRadians(357.5291092 + 35999.0502909 * T - 0.0001536 * T * T);
  const Mp = toRadians(134.9633964 + 477198.8675055 * T + 0.0087414 * T * T);
  const F = toRadians(93.272095 + 483202.0175233 * T - 0.0036539 * T * T);
  let correction = TRUE_NODE_CONSTANT;
  for (const [kD, kM, kMp, kF, sinCoef, cosCoef] of TRUE_NODE_TERMS) {
    const arg = kD * D + kM * M + kMp * Mp + kF * F;
    correction += sinCoef * Math.sin(arg) + cosCoef * Math.cos(arg);
  }
  return normalizeDegrees(meanLunarNodeTropical(T) + correction);
}

/**
 * Sidereal (Lahiri) Madhyam and Spashta Rahu for a moment, without computing the other grahas.
 * Ketu is always 180° from Rahu.
 */
export function calculateLunarNodesSidereal(date: Date): { meanRahu: number; trueRahu: number } {
  const jd = getCalibratedEphemerisJulianDay(date);
  const T = getJulianCenturies(jd);
  const ayanamsa = getLahiriAyanamsha(jd);
  return {
    meanRahu: normalizeDegrees(meanLunarNodeTropical(T) - ayanamsa),
    trueRahu: normalizeDegrees(trueLunarNodeTropical(T) - ayanamsa),
  };
}

/**
 * Small pulls of the planets and the Moon on the Earth that the short Meeus ch. 25 formula of the Sun leaves out
 * (up to 34" = 14 minutes in a Sankranti). [frequency in rad per 1000 years, cos, sin in arcseconds]; the
 * frequencies are those of VSOP87, the amounts a least-squares fit to Swiss Ephemeris 1899-2151 (every 3.4 days).
 * With them the Sun is within 0.65" rms and 2.7" at most of Swiss Ephemeris (checked on other days: `sunAccuracy.test.ts`).
 */
const SUN_PULLS: readonly (readonly [number, number, number])[] = [
  [5753.3849, -6.65, -2.79],
  [77713.7715, -5.72, 3.01],
  [7860.4194, -1.6, 5.28],
  [3930.2097, 4.78, 0.71],
  [11506.7698, 2.01, -1.85],
  [529.691, -1.16, -2.35],
  [1577.3435, 1.11, -2.21],
  [5884.9268, 1.01, 1.76],
  [26.2983, -0.77, -1.7],
  [398.149, -1.66, 0.64],
  [5223.6939, 0.61, -1.49],
  [5507.5532, -1.27, -0.89],
  [775.5226, -0.52, 0.86],
  [11790.6291, 0.6, 0.28],
  [796.298, -0.17, -0.41],
  [10977.0788, 0.53, -0.18],
  [5486.7778, 0.48, -0.17],
  [2544.3144, 0.05, 0.42],
  [5573.1428, -0.13, -0.41],
  [6069.7768, -0.33, -0.28],
  [213.2991, 0.22, -0.22],
  [2942.4634, -0.27, 0.07],
];

/** Geometric longitude of the Sun (mean equinox of date) and its mean anomaly, in degrees; T = Julian centuries TT. */
function sunGeometric(T: number): { longitude: number; meanAnomaly: number; meanLongitude: number } {
  const meanLongitude = normalizeDegrees(280.46646 + 36000.76983 * T + 0.0003032 * T * T);
  const meanAnomaly = normalizeDegrees(357.52911 + 35999.05029 * T - 0.0001537 * T * T);
  const centre =
    (1.914602 - 0.004817 * T - 0.000014 * T * T) * Math.sin(toRadians(meanAnomaly)) +
    (0.019993 - 0.000101 * T) * Math.sin(toRadians(2 * meanAnomaly)) +
    0.000289 * Math.sin(toRadians(3 * meanAnomaly));
  const t = T / 10;
  let pulls = -0.6 - 0.45 * T + 7.05 * Math.cos(2.8289 + 3.5231 * t);
  for (const [w, c, s] of SUN_PULLS) pulls += c * Math.cos(w * t) + s * Math.sin(w * t);
  return { longitude: normalizeDegrees(meanLongitude + centre + pulls / 3600), meanAnomaly, meanLongitude };
}

/** Annual aberration of the Sun: -20.49" (Meeus ch. 25). */
const SUN_ABERRATION = -0.00569;

/** Declination (degrees) and equation of time (minutes) of the Sun at a moment (Julian day, UT). */
export function sunDeclinationAndEquationOfTime(jdUt: number, deltaTSeconds: number): { declination: number; equationOfTime: number } {
  const T = getJulianCenturies(jdUt + deltaTSeconds / 86400);
  const sun = sunGeometric(T);
  const node = toRadians(125.04 - 1934.136 * T);
  // Apparent longitude and true obliquity (Meeus ch. 25: nutation from the Moon's node alone)
  const lambda = toRadians(sun.longitude + SUN_ABERRATION - 0.00478 * Math.sin(node));
  const eps = toRadians(23.4392911 - 0.0130042 * T + 0.00256 * Math.cos(node));
  const ra = toDegrees(Math.atan2(Math.cos(eps) * Math.sin(lambda), Math.cos(lambda)));
  const nutationInRa = -0.00478 * Math.sin(node) * Math.cos(eps);
  const diff = ((((sun.meanLongitude - 0.0057183 - ra + nutationInRa + 180) % 360) + 360) % 360) - 180;
  return { declination: toDegrees(Math.asin(Math.sin(eps) * Math.sin(lambda))), equationOfTime: diff * 4 };
}

/**
 * The smaller terms of the Moon's longitude (the tail of Meeus table 47.A and a few beyond it):
 * [D, M, M', F, arcseconds], amounts fitted to Swiss Ephemeris 1899-2151. Without them a Tithi or Nakshatra
 * could end up to a minute early or late; with them the Moon is within 2" rms and 10" at most (`sunAccuracy.test.ts`).
 */
const MOON_SMALL_TERMS: readonly (readonly [number, number, number, number, number])[] = [
  [3, 0, -1, 0, -3.21], [2, 1, 1, 0, -2.91], [4, -1, -2, 0, 2.73], [0, 2, -1, 0, -2.56], [2, 2, -1, 0, -2.52],
  [2, 1, -2, 0, 2.49], [2, -1, 0, -2, 2.15], [4, 0, 1, 0, 1.98], [0, 0, 4, 0, 1.93], [4, -1, 0, 0, 1.87],
  [1, 0, -2, 0, -1.75], [2, 1, 0, -2, -1.43], [0, 0, 2, -2, -1.37], [1, 1, 1, 0, 1.26], [3, 0, -2, 0, -1.23],
  [4, 0, -3, 0, 1.19], [2, -1, 2, 0, 1.18], [0, 2, 1, 0, -1.16], [1, 1, -1, 0, 1.07], [2, 0, 3, 0, 1.06],
  [2, 0, 1, 2, -0.99], [2, 0, -4, 0, 0.95], [2, -2, 1, 0, 0.75], [0, 1, -3, 0, -0.67], [4, 1, -1, 0, -0.64],
  [1, 0, 0, -2, -0.58], [1, -1, 0, 0, -0.57], [1, 0, 2, 0, -0.58], [6, 0, -2, 0, 0.57], [2, 0, -2, -2, -0.56],
  [0, 1, 3, 0, -0.55], [2, 0, -2, 2, -0.54], [2, -1, -3, 0, 0.48], [2, 0, 2, -2, -0.45],
];

/** Apparent tropical longitudes of the Sun and the Moon, mean equinox of date; T = Julian centuries TT. */
function sunAndMoonTropical(T: number) {
  // 1. Sun Geometric Mean Longitude & Earth Heliocentric Position
  const sunNow = sunGeometric(T);
  const M_sun = sunNow.meanAnomaly;
  // Apparent tropical longitude of the Sun with annual aberration
  const sunTropical = normalizeDegrees(sunNow.longitude + SUN_ABERRATION);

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
  let moonSmall = 0.39 + 0.14 * T - 0.24 * T * T;
  for (const [d, m, mp, f, k] of MOON_SMALL_TERMS) moonSmall += k * Math.sin(toRadians(d * D_moon + m * M_sun + mp * M_moon + f * F_moon));
  const moonTropical = normalizeDegrees(L_moon + moonPerturbations + moonSmall / 3600);
  return { sunNow, sunTropical, moonTropical };
}

/** Sun and Moon alone (the same values as calculateSiderealLongitudes, about ten times faster): for Tithi, Nakshatra, Yoga, Sankranti. */
export function calculateSunMoonSidereal(date: Date): { sun: number; moon: number; ayanamsa: number } {
  const jd = getCalibratedEphemerisJulianDay(date);
  const ayanamsa = getLahiriAyanamsha(jd);
  const { sunTropical, moonTropical } = sunAndMoonTropical(getJulianCenturies(jd));
  return { sun: normalizeDegrees(sunTropical - ayanamsa), moon: normalizeDegrees(moonTropical - ayanamsa), ayanamsa };
}

/**
 * Multi-Century Astronomical Ephemeris Engine (1900–2150+)
 * - Delta-T of `julian.ts` (measured values up to the present)
 * - NASA JPL Standish Table 2a+2b (3000 BC – 3000 AD) 2:5 Jupiter–Saturn Great Inequality for Guru & Shani
 * - Converts Tropical Coordinates to Sidereal (Nirayana) with Lahiri Ayanamsha (where nutation cancels identically)
 */
function _calculateBasePositions(date: Date): Omit<PlanetaryPositionsRaw, 'isRetrograde'> {
  const jd = getCalibratedEphemerisJulianDay(date);
  const T = getJulianCenturies(jd);
  const ayanamsa = getLahiriAyanamsha(jd);

  // 1. and 2. Sun and Moon
  const { sunNow, sunTropical, moonTropical } = sunAndMoonTropical(T);
  const M_sun = sunNow.meanAnomaly;
  const sunSidereal = normalizeDegrees(sunTropical - ayanamsa);
  const moonSidereal = normalizeDegrees(moonTropical - ayanamsa);

  // Earth heliocentric position (opposite of Sun's geometric geocentric direction)
  const earthSunDist = 1.000001018 * (1 - 0.016708634 * Math.cos(toRadians(M_sun))) + sumPulls(EARTH_DISTANCE_PULLS, T) / 206265;
  const earthHelioLon = normalizeDegrees(sunNow.longitude + 180);
  const xEarth = earthSunDist * Math.cos(toRadians(earthHelioLon));
  const yEarth = earthSunDist * Math.sin(toRadians(earthHelioLon));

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
    xEarth, yEarth,
    0,
    MERCURY_PERTURBATION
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
    xEarth, yEarth,
    0,
    VENUS_PERTURBATION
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
    xEarth, yEarth,
    0,
    MARS_PERTURBATION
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
    deltaMJup,
    JUPITER_PERTURBATION
  );

  // Saturn (NASA JPL Standish Table 2a + the secular b·T² term of Table 2b). The 2:5 Great Inequality
  // comes from SATURN_PERTURBATION instead of the Table 2b term
  // (−0.13434469 cos(fT) + 0.87320147 sin(fT)), which drifted against JPL Horizons for Shani.
  const deltaMSat = 0.00025899 * T * T;
  const sat = calculateGeocentricLongitude(
    T,
    9.54149883, -0.00003065,
    0.05550825, -0.00032044,
    2.49424102, 0.00451969,
    50.07571329, 1222.11494724,
    92.86136063, 0.54179478,
    113.63998702, -0.25015002,
    xEarth, yEarth,
    deltaMSat,
    SATURN_PERTURBATION
  );

  // Convert to Sidereal (Nirayana) with Lahiri Ayanamsha
  const mercurySidereal = normalizeDegrees(merc.longitude - ayanamsa);
  const venusSidereal = normalizeDegrees(ven.longitude - ayanamsa);
  const marsSidereal = normalizeDegrees(mars.longitude - ayanamsa);
  const jupiterSidereal = normalizeDegrees(jup.longitude - ayanamsa);
  const saturnSidereal = normalizeDegrees(sat.longitude - ayanamsa);

  // 4. Rahu & Ketu (Mean Lunar Node — the Madhyam Rahu used by most Panchangs and Kundalis)
  const omega = meanLunarNodeTropical(T);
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

/**
 * Mean sidereal longitudes (Lahiri) for the Chesta Bala: the mean Sun as seen from the Earth, and the
 * mean place of each planet on its own path round the Sun. Same mean elements as above, brought from
 * the J2000 equinox to that of the date (general precession in longitude).
 */
export function calculateMeanLongitudes(date: Date): Record<'sun' | 'mars' | 'mercury' | 'jupiter' | 'venus' | 'saturn', number> {
  const jd = getCalibratedEphemerisJulianDay(date);
  const T = getJulianCenturies(jd);
  const ayanamsa = getLahiriAyanamsha(jd);
  const shift = 1.3969713 * T + 0.0003086 * T * T - ayanamsa;
  const mean = (l0: number, rate: number) => normalizeDegrees(l0 + rate * T + shift);
  return {
    sun: normalizeDegrees(280.46646 + 36000.76983 * T + 0.0003032 * T * T - ayanamsa),
    mercury: mean(252.25032350, 149472.67411175),
    venus: mean(181.97909950, 58517.81538729),
    mars: mean(-4.55343205, 19140.30268499),
    jupiter: mean(34.33479152, 3034.90371757),
    saturn: mean(50.07571329, 1222.11494724),
  };
}
