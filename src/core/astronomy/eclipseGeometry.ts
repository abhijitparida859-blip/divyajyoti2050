// ============================================================================
//  ECLIPSE GEOMETRY (1900–2150)
//  Sun and Moon longitudes come from the app's ephemeris; the Moon's latitude and distance from
//  Meeus, "Astronomical Algorithms", tables 47.A / 47.B. From these:
//   • lunar eclipse: the Moon's disc against the Earth's shadow (Danjon's enlargement, as in NASA's
//     Five Millennium Canon) → greatest eclipse, partial and total contacts, magnitude;
//   • solar eclipse: for the whole Earth (first and last touch of the penumbra, kind) and for one
//     place (topocentric contacts and magnitude).
//  Checked against NASA's catalogs: src/tests/eclipseNasa.test.ts.
// ============================================================================
import { calculateSunMoonSidereal, normalizeDegrees } from './ephemeris';
import { getCalibratedEphemerisJulianDay, getJulianCenturies, getJulianDay } from './julian';

const RAD = Math.PI / 180;
const EARTH_KM = 6378.137;
const AU_KM = 149597870.7;
/** Radius of the Moon in Earth radii: the mean limb, and the smaller one used for total eclipses. */
const K_MOON = 0.2725076;
const K_MOON_TOTAL = 0.272281;

// [D, M, M', F, coefficient]: latitude in 1e-6 degree (sine), distance in 1e-3 km (cosine).
const LATITUDE_TERMS: ReadonlyArray<readonly [number, number, number, number, number]> = [
  [0, 0, 0, 1, 5128122], [0, 0, 1, 1, 280602], [0, 0, 1, -1, 277693], [2, 0, 0, -1, 173237],
  [2, 0, -1, 1, 55413], [2, 0, -1, -1, 46271], [2, 0, 0, 1, 32573], [0, 0, 2, 1, 17198],
  [2, 0, 1, -1, 9266], [0, 0, 2, -1, 8822], [2, -1, 0, -1, 8216], [2, 0, -2, -1, 4324],
  [2, 0, 1, 1, 4200], [2, 1, 0, -1, -3359], [2, -1, -1, 1, 2463], [2, -1, 0, 1, 2211],
  [2, -1, -1, -1, 2065], [0, 1, -1, -1, -1870], [4, 0, -1, -1, 1828], [0, 1, 0, 1, -1794],
  [0, 0, 0, 3, -1749], [0, 1, -1, 1, -1565], [1, 0, 0, 1, -1491], [0, 1, 1, 1, -1475],
  [0, 1, 1, -1, -1410], [0, 1, 0, -1, -1344], [1, 0, 0, -1, -1335], [0, 0, 3, 1, 1107],
  [4, 0, 0, -1, 1021], [4, 0, -1, 1, 833], [0, 0, 1, -3, 777], [4, 0, -2, 1, 671],
  [2, 0, 0, -3, 607], [2, 0, 2, -1, 596], [2, -1, 1, -1, 491], [2, 0, -2, 1, -451],
  [0, 0, 3, -1, 439], [2, 0, 2, 1, 422], [2, 0, -3, -1, 421], [2, 1, -1, 1, -366],
  [2, 1, 0, 1, -351], [4, 0, 0, 1, 331], [2, -1, 1, 1, 315], [2, -2, 0, -1, 302],
  [0, 0, 1, 3, -283],
];
const DISTANCE_TERMS: ReadonlyArray<readonly [number, number, number, number, number]> = [
  [0, 0, 1, 0, -20905355], [2, 0, -1, 0, -3699111], [2, 0, 0, 0, -2955968], [0, 0, 2, 0, -569925],
  [0, 1, 0, 0, 48888], [0, 0, 0, 2, -3149], [2, 0, -2, 0, 246158], [2, -1, -1, 0, -152138],
  [2, 0, 1, 0, -170733], [2, -1, 0, 0, -204586], [0, 1, -1, 0, -129620], [1, 0, 0, 0, 108743],
  [0, 1, 1, 0, 104755], [2, 0, 0, -2, 10321], [0, 0, 1, -2, 79661], [4, 0, -1, 0, -34782],
  [0, 0, 3, 0, -23210], [4, 0, -2, 0, -21636], [2, 1, -1, 0, 24208], [2, 1, 0, 0, 30824],
  [1, 0, -1, 0, -8379], [1, 1, 0, 0, -16675], [2, -1, 1, 0, -12831], [2, 0, 2, 0, -10445],
  [4, 0, 0, 0, -11650], [2, 0, -3, 0, 14403], [0, 1, -2, 0, -7003], [2, -1, -2, 0, 10056],
  [1, 0, 1, 0, 6322], [2, -2, 0, 0, -9884],
];

interface SunMoon {
  /** Apparent tropical longitudes and the Moon's latitude, degrees. */
  sunLon: number;
  moonLon: number;
  moonLat: number;
  moonKm: number;
  sunKm: number;
}

/** The Moon's latitude (degrees) and distance (km) at T, Julian centuries TT. */
export function moonLatitudeAndDistance(T: number): { latitude: number; km: number } {
  const Lp = 218.3164477 + 481267.88123421 * T - 0.0015786 * T * T;
  const D = 297.8501921 + 445267.1114034 * T - 0.0018819 * T * T;
  const M = 357.5291092 + 35999.0502909 * T - 0.0001536 * T * T;
  const Mp = 134.9633964 + 477198.8675055 * T + 0.0087414 * T * T;
  const F = 93.272095 + 483202.0175233 * T - 0.0036539 * T * T;
  const E = 1 - 0.002516 * T - 0.0000074 * T * T;
  const sum = (terms: typeof LATITUDE_TERMS, fn: (x: number) => number) =>
    terms.reduce((s, [d, m, mp, f, c]) => s + c * (m === 0 ? 1 : Math.abs(m) === 1 ? E : E * E) * fn(normalizeDegrees(d * D + m * M + mp * Mp + f * F) * RAD), 0);
  const A1 = 119.75 + 131.849 * T;
  const A3 = 313.45 + 481266.484 * T;
  const sin = (deg: number) => Math.sin(normalizeDegrees(deg) * RAD);
  const extra = -2235 * sin(Lp) + 382 * sin(A3) + 175 * sin(A1 - F) + 175 * sin(A1 + F) + 127 * sin(Lp - Mp) - 115 * sin(Lp + Mp);
  return { latitude: (sum(LATITUDE_TERMS, Math.sin) + extra) / 1e6, km: 385000.56 + sum(DISTANCE_TERMS, Math.cos) / 1000 };
}

function sunMoonAt(ms: number): SunMoon {
  const date = new Date(ms);
  const p = calculateSunMoonSidereal(date);
  const T = getJulianCenturies(getCalibratedEphemerisJulianDay(date));
  const M = 357.5291092 + 35999.0502909 * T - 0.0001536 * T * T;
  const moon = moonLatitudeAndDistance(T);
  return {
    sunLon: normalizeDegrees(p.sun + p.ayanamsa),
    moonLon: normalizeDegrees(p.moon + p.ayanamsa),
    moonLat: moon.latitude,
    moonKm: moon.km,
    sunKm: AU_KM * 1.000001018 * (1 - 0.016708634 * Math.cos(M * RAD) - 0.00014 * Math.cos(2 * M * RAD)),
  };
}

const signed = (deg: number) => {
  const d = normalizeDegrees(deg);
  return d > 180 ? d - 360 : d;
};
/** Equatorial horizontal parallax and geocentric half-widths of the two discs, degrees. */
const sizes = (s: SunMoon, k = K_MOON) => ({
  moonPar: Math.asin(EARTH_KM / s.moonKm) / RAD,
  sunPar: 8.794 / 3600 / (s.sunKm / AU_KM),
  moonRad: Math.asin((k * EARTH_KM) / s.moonKm) / RAD,
  sunRad: 959.63 / 3600 / (s.sunKm / AU_KM),
});
/** Angle between two directions given by longitude difference and latitudes (both small). */
const apart = (dLon: number, lat: number) => Math.hypot(dLon * Math.cos(lat * RAD), lat);

/** Time of the lowest value of fn between lo and hi (one dip), to about a second. */
function lowest(fn: (ms: number) => number, lo: number, hi: number): number {
  const g = (Math.sqrt(5) - 1) / 2;
  let a = lo;
  let b = hi;
  let c = b - g * (b - a);
  let d = a + g * (b - a);
  let fc = fn(c);
  let fd = fn(d);
  while (b - a > 1500) {
    if (fc < fd) {
      b = d;
      d = c;
      fd = fc;
      c = b - g * (b - a);
      fc = fn(c);
    } else {
      a = c;
      c = d;
      fc = fd;
      d = a + g * (b - a);
      fd = fn(d);
    }
  }
  return (a + b) / 2;
}
/** Time at which fn changes sign between `inside` (fn < 0) and `outside` (fn > 0), to about a second. */
function crossing(fn: (ms: number) => number, inside: number, outside: number): number {
  let a = inside;
  let b = outside;
  while (Math.abs(b - a) > 1000) {
    const mid = (a + b) / 2;
    if (fn(mid) < 0) a = mid;
    else b = mid;
  }
  return (a + b) / 2;
}

const HOUR = 3600000;

// ── Place ──────────────────────────────────────────────────────────────────
type Vec = [number, number, number];
const OBLIQUITY = (ms: number) => (23.4392911 - 0.0130042 * getJulianCenturies(getJulianDay(new Date(ms)))) * RAD;
function equatorial(lon: number, lat: number, km: number, ms: number): Vec {
  const e = OBLIQUITY(ms);
  const x = Math.cos(lat * RAD) * Math.cos(lon * RAD);
  const y = Math.cos(lat * RAD) * Math.sin(lon * RAD);
  const z = Math.sin(lat * RAD);
  return [km * x, km * (y * Math.cos(e) - z * Math.sin(e)), km * (y * Math.sin(e) + z * Math.cos(e))];
}
/** The place on the spinning Earth (WGS-84, sea level) in the same frame, km. */
function observer(latDeg: number, lonDeg: number, ms: number): { pos: Vec; up: Vec } {
  const jd = getJulianDay(new Date(ms));
  const lst = normalizeDegrees(280.46061837 + 360.98564736629 * (jd - 2451545) + lonDeg) * RAD;
  const lat = latDeg * RAD;
  const e2 = 0.00669438;
  const n = EARTH_KM / Math.sqrt(1 - e2 * Math.sin(lat) ** 2);
  const r = n * Math.cos(lat);
  return {
    pos: [r * Math.cos(lst), r * Math.sin(lst), n * (1 - e2) * Math.sin(lat)],
    up: [Math.cos(lat) * Math.cos(lst), Math.cos(lat) * Math.sin(lst), Math.sin(lat)],
  };
}
const sub = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const len = (a: Vec) => Math.sqrt(dot(a, a));
const altitude = (v: Vec, up: Vec) => Math.asin(Math.max(-1, Math.min(1, dot(v, up) / len(v)))) / RAD;

/** Height of the upper edge of the Sun or the Moon above the horizon (with refraction), degrees; > 0 = up. */
function upperEdge(v: Vec, up: Vec, radius: number): number {
  return altitude(v, up) + radius + 0.5667;
}

// ── Lunar ──────────────────────────────────────────────────────────────────
export interface LunarEclipse {
  greatest: number;
  /** The Moon enters and leaves the dark shadow. */
  begins: number;
  ends: number;
  /** Whole Moon in the dark shadow (total eclipses only). */
  totalFrom: number | null;
  totalTo: number | null;
  magnitude: number;
}

/** The eclipse of the full Moon near `oppositionMs`, or null if the Moon misses the dark shadow. */
export function lunarEclipseNear(oppositionMs: number): LunarEclipse | null {
  const state = (ms: number) => {
    const s = sunMoonAt(ms);
    const z = sizes(s);
    return { sep: apart(signed(s.moonLon - s.sunLon - 180), s.moonLat), shadow: 1.01 * z.moonPar + z.sunPar - z.sunRad, moon: z.moonRad };
  };
  const greatest = lowest((ms) => state(ms).sep, oppositionMs - 2 * HOUR, oppositionMs + 2 * HOUR);
  const g = state(greatest);
  const magnitude = (g.shadow + g.moon - g.sep) / (2 * g.moon);
  if (magnitude <= 0) return null;
  const outer = (ms: number) => {
    const s = state(ms);
    return s.sep - s.shadow - s.moon;
  };
  const inner = (ms: number) => {
    const s = state(ms);
    return s.sep - s.shadow + s.moon;
  };
  const total = magnitude >= 1;
  return {
    greatest,
    begins: crossing(outer, greatest, greatest - 3 * HOUR),
    ends: crossing(outer, greatest, greatest + 3 * HOUR),
    totalFrom: total ? crossing(inner, greatest, greatest - 2 * HOUR) : null,
    totalTo: total ? crossing(inner, greatest, greatest + 2 * HOUR) : null,
    magnitude,
  };
}

export interface SeenWindow {
  from: number;
  to: number;
  /** It had begun before the disc rose / it was still going on when the disc set. */
  afterRise: boolean;
  beforeSet: boolean;
}
/** The part of [begins, ends] with the disc above the horizon of the place; null = none of it. */
function aboveHorizon(begins: number, ends: number, height: (ms: number) => number): SeenWindow | null {
  const STEP = 120000;
  const n = Math.max(1, Math.ceil((ends - begins) / STEP));
  const at = (i: number) => Math.min(ends, begins + i * STEP);
  let first = -1;
  let last = -1;
  for (let i = 0; i <= n; i++) {
    if (height(at(i)) > 0) {
      if (first < 0) first = i;
      last = i;
    } else if (first >= 0) break;
  }
  if (first < 0) return null;
  const below = (ms: number) => -height(ms);
  return {
    from: first === 0 ? begins : crossing(below, at(first), at(first - 1)),
    to: last === n ? ends : crossing(below, at(last), at(last + 1)),
    afterRise: first > 0,
    beforeSet: last < n,
  };
}

export function lunarSeenFrom(e: LunarEclipse, lat: number, lon: number): SeenWindow | null {
  return aboveHorizon(e.begins, e.ends, (ms) => {
    const s = sunMoonAt(ms);
    const o = observer(lat, lon, ms);
    return upperEdge(sub(equatorial(s.moonLon, s.moonLat, s.moonKm, ms), o.pos), o.up, sizes(s).moonRad);
  });
}

// ── Solar ──────────────────────────────────────────────────────────────────
export type SolarKind = 'total' | 'annular' | 'hybrid' | 'partial';
export interface SolarEclipse {
  greatest: number;
  /** First and last touch of the Moon's shadow anywhere on the Earth. */
  begins: number;
  ends: number;
  kind: SolarKind;
  gamma: number;
}

/** The eclipse of the new Moon near `conjunctionMs`, or null if no part of the Earth is touched. */
export function solarEclipseNear(conjunctionMs: number): SolarEclipse | null {
  const sep = (ms: number) => {
    const s = sunMoonAt(ms);
    return apart(signed(s.moonLon - s.sunLon), s.moonLat);
  };
  const touch = (ms: number) => {
    const s = sunMoonAt(ms);
    const z = sizes(s);
    return apart(signed(s.moonLon - s.sunLon), s.moonLat) - (z.moonPar - z.sunPar + z.sunRad + z.moonRad);
  };
  const greatest = lowest(sep, conjunctionMs - 2 * HOUR, conjunctionMs + 2 * HOUR);
  if (touch(greatest) >= 0) return null;
  const s = sunMoonAt(greatest);
  const z = sizes(s, K_MOON_TOTAL);
  const gamma = apart(signed(s.moonLon - s.sunLon), s.moonLat) / (z.moonPar - z.sunPar);
  let kind: SolarKind = 'partial';
  if (gamma < 0.9972) {
    // The Moon looks larger from the ground below it than from the Earth's centre.
    const nearer = 1 + Math.sin(z.moonPar * RAD) * Math.sqrt(Math.max(0, 1 - gamma * gamma));
    kind = z.moonRad >= z.sunRad ? 'total' : z.moonRad * nearer >= z.sunRad ? 'hybrid' : 'annular';
  }
  return { greatest, begins: crossing(touch, greatest, greatest - 4 * HOUR), ends: crossing(touch, greatest, greatest + 4 * HOUR), kind, gamma };
}

export interface SolarSeen extends SeenWindow {
  /** Contacts for the place, whether the Sun is up or not. */
  begins: number;
  ends: number;
  /** Deepest moment with the Sun above the horizon. */
  deepest: number;
  /** Part of the Sun's width covered at that moment (1 or more = total). */
  magnitude: number;
  kind: 'total' | 'annular' | 'partial';
}

export function solarSeenFrom(e: SolarEclipse, lat: number, lon: number): SolarSeen | null {
  const look = (ms: number) => {
    const s = sunMoonAt(ms);
    const o = observer(lat, lon, ms);
    const sun = sub(equatorial(s.sunLon, 0, s.sunKm, ms), o.pos);
    const moon = sub(equatorial(s.moonLon, s.moonLat, s.moonKm, ms), o.pos);
    const cos = dot(sun, moon) / (len(sun) * len(moon));
    const sunRad = 959.63 / 3600 / (s.sunKm / AU_KM);
    const moonRad = Math.asin((K_MOON * EARTH_KM) / len(moon)) / RAD;
    return { sep: Math.acos(Math.max(-1, Math.min(1, cos))) / RAD, sunRad, moonRad, height: upperEdge(sun, o.up, sunRad) };
  };
  const gap = (ms: number) => {
    const v = look(ms);
    return v.sep - v.sunRad - v.moonRad;
  };
  const middle = lowest((ms) => look(ms).sep, e.begins, e.ends);
  if (gap(middle) >= 0) return null;
  const begins = crossing(gap, middle, Math.min(middle - 4 * HOUR, e.begins));
  const ends = crossing(gap, middle, Math.max(middle + 4 * HOUR, e.ends));
  const seen = aboveHorizon(begins, ends, (ms) => look(ms).height);
  if (!seen) return null;
  const deepest = Math.min(seen.to, Math.max(seen.from, middle));
  const d = look(deepest);
  const inside = d.sep < Math.abs(d.moonRad - d.sunRad);
  return {
    ...seen,
    begins,
    ends,
    deepest,
    magnitude: inside ? d.moonRad / d.sunRad : (d.sunRad + d.moonRad - d.sep) / (2 * d.sunRad),
    kind: inside ? (d.moonRad >= d.sunRad ? 'total' : 'annular') : 'partial',
  };
}
