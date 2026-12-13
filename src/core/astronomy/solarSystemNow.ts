// Directions of the visible planets around the Sun on a date, for the moving sky on the
// Panchang page. NASA/JPL mean elements (Standish Table 1, J2000) + Kepler's equation.
// Picture use only (well under 1°); Panchang and Kundali use core/astronomy/ephemeris.ts.
import { calculatePlanetaryPositions, normalizeDegrees } from './ephemeris';

export type SkyPlanetId = 'mercury' | 'venus' | 'earth' | 'mars' | 'jupiter' | 'saturn';

/** [mean longitude, degrees per century, longitude of perihelion, its drift, eccentricity] */
const ELEMENTS: Record<SkyPlanetId, readonly [number, number, number, number, number]> = {
  mercury: [252.2503235, 149472.67411175, 77.45779628, 0.16047689, 0.20563593],
  venus: [181.9790995, 58517.81538729, 131.60246718, 0.00268329, 0.00677672],
  earth: [100.46457166, 35999.37244981, 102.93768193, 0.32327364, 0.01671123],
  mars: [-4.55343205, 19140.30268499, -23.94362959, 0.44441088, 0.0933941],
  jupiter: [34.39644051, 3034.74612775, 14.72847983, 0.21252668, 0.04838624],
  saturn: [49.95424423, 1222.49362201, 92.59887831, -0.41897216, 0.05386179],
};

export const SKY_PLANETS = Object.keys(ELEMENTS) as SkyPlanetId[];

/** Heliocentric ecliptic longitude (J2000), degrees. */
export function heliocentricLongitude(id: SkyPlanetId, date: Date): number {
  const T = (date.getTime() / 86400000 + 2440587.5 - 2451545) / 36525;
  const [L0, Ld, w0, wd, e] = ELEMENTS[id];
  const w = w0 + wd * T;
  const M = (normalizeDegrees(L0 + Ld * T - w) * Math.PI) / 180;
  let E = M + e * Math.sin(M);
  for (let i = 0; i < 6; i++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
  const v = 2 * Math.atan2(Math.sqrt(1 + e) * Math.sin(E / 2), Math.sqrt(1 - e) * Math.cos(E / 2));
  return normalizeDegrees((v * 180) / Math.PI + w);
}

export interface SolarSystemSnapshot {
  planets: Record<SkyPlanetId, number>;
  /** Direction of the Moon as seen from the Earth, same axes. */
  moonFromEarth: number;
}

export function solarSystemAt(date: Date): SolarSystemSnapshot {
  const planets = Object.fromEntries(SKY_PLANETS.map((id) => [id, heliocentricLongitude(id, date)])) as Record<SkyPlanetId, number>;
  const g = calculatePlanetaryPositions(date);
  // Elongation from the Sun is frame-free; the Sun lies opposite to the Earth's own direction.
  return { planets, moonFromEarth: normalizeDegrees(planets.earth + 180 + (g.moon - g.sun)) };
}
