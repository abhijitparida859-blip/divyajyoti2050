// ============================================================================
//  THE SKY AT THIS MINUTE — where the Sun, the Moon and the bright planets stand on their way
//  from rising to setting, for the live sky picture of the Panchang page (home/LiveSky.tsx).
//  • Longitudes come from the app's own ephemeris; the Moon's latitude is 5.145° · sin(λ − node),
//    the same as in the moonrise code. The planets' small latitudes are left out: they move a dot
//    by less than its own size in the picture.
//  • For the picture only. No Panchang value is read from here.
// ============================================================================
import { calculateSiderealLongitudes, normalizeDegrees } from './ephemeris';
import { getJulianDay } from './julian';

const RAD = Math.PI / 180;
const OBLIQUITY = 23.4393 * RAD;

export type SkyBodyId = 'sun' | 'moon' | 'venus' | 'jupiter' | 'mars' | 'saturn';

export interface SkyBody {
  id: SkyBodyId;
  /** Height above the horizon in degrees (no refraction). */
  altitude: number;
  /** 0 = rising in the east, 0.5 = highest, 1 = setting in the west. Outside 0–1 it is below the horizon. */
  path: number;
}

/** Height and way travelled of a point of the sky, given its ecliptic place of date (degrees). */
export function skyPlace(lambdaDeg: number, betaDeg: number, at: Date, latDeg: number, lonDeg: number): { altitude: number; path: number } {
  const l = lambdaDeg * RAD;
  const b = betaDeg * RAD;
  const dec = Math.asin(Math.sin(b) * Math.cos(OBLIQUITY) + Math.cos(b) * Math.sin(OBLIQUITY) * Math.sin(l));
  const ra = Math.atan2(Math.sin(l) * Math.cos(OBLIQUITY) - Math.tan(b) * Math.sin(OBLIQUITY), Math.cos(l)) / RAD;
  const gmst = 280.46061837 + 360.98564736629 * (getJulianDay(at) - 2451545);
  let hour = normalizeDegrees(gmst + lonDeg - ra);
  if (hour > 180) hour -= 360;
  const phi = latDeg * RAD;
  const altitude = Math.asin(Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(hour * RAD)) / RAD;
  // Half of the way across the sky, in degrees of hour angle
  const half = Math.acos(Math.max(-1, Math.min(1, -Math.tan(phi) * Math.tan(dec)))) / RAD;
  return { altitude, path: half > 1 ? (hour + half) / (2 * half) : -1 };
}

/** Sun, Moon and the four planets that are easy to see, as they stand at `at` over the place. */
export function skyBodiesAt(at: Date, latDeg: number, lonDeg: number): Record<SkyBodyId, SkyBody> {
  const p = calculateSiderealLongitudes(at);
  const tropical = (sidereal: number) => normalizeDegrees(sidereal + p.ayanamsa);
  const moonLat = 5.145 * Math.sin((p.moon - p.rahu) * RAD);
  const body = (id: SkyBodyId, lon: number, beta = 0): SkyBody => ({ id, ...skyPlace(tropical(lon), beta, at, latDeg, lonDeg) });
  return {
    sun: body('sun', p.sun),
    moon: body('moon', p.moon, moonLat),
    venus: body('venus', p.venus),
    jupiter: body('jupiter', p.jupiter),
    mars: body('mars', p.mars),
    saturn: body('saturn', p.saturn),
  };
}

/** Moon minus Sun, 0–360°: 0 = new Moon, 180 = full Moon. */
export function moonElongationAt(at: Date): number {
  const p = calculateSiderealLongitudes(at);
  return normalizeDegrees(p.moon - p.sun);
}
