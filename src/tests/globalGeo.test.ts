import { describe, it, expect } from 'vitest';
import { searchGlobalLocations, reverseGeocodeCoord } from '../services/globalGeoService';
import {
  calculateHaversineKm,
  calculateBearingDegrees,
  getCompassDirection,
  getVedicDishaShula
} from '../components/3d/PilgrimageRouteNavigator';

describe('Offline Geographic Search, Reverse Lookup & Spherical Navigation Engine', () => {
  it('resolves Odisha, national, and sacred places completely offline without network calls', async () => {
    const puriResults = await searchGlobalLocations('Puri', 'en');
    expect(puriResults.length).toBeGreaterThan(0);
    expect(puriResults[0].lat).toBeGreaterThan(19);
    expect(puriResults[0].lat).toBeLessThan(21);

    const kedarnathResults = await searchGlobalLocations('Kedarnath', 'hi');
    expect(kedarnathResults.length).toBeGreaterThan(0);
    expect(kedarnathResults[0].name).toContain('केदारनाथ');
  });

  it('performs pure offline Haversine reverse coordinate lookup with clean ocean coordinate fallback', async () => {
    const puriReverse = await reverseGeocodeCoord(19.8135, 85.8312, 'en');
    expect(puriReverse.toLowerCase()).toContain('puri');

    const oceanReverse = await reverseGeocodeCoord(0, 0, 'en');
    expect(oceanReverse).toBe('0.0000° N, 0.0000° E');
  });

  it('accurately calculates global distances across continents', () => {
    // New Delhi (28.6139, 77.2090) to London (51.5074, -0.1278)
    const distDelhiLondon = calculateHaversineKm(28.6139, 77.2090, 51.5074, -0.1278);
    // Great circle distance is ~6710 km
    expect(distDelhiLondon).toBeGreaterThan(6600);
    expect(distDelhiLondon).toBeLessThan(6850);

    // Initial bearing from Delhi to London is North-West (~310°)
    const bearing = calculateBearingDegrees(28.6139, 77.2090, 51.5074, -0.1278);
    expect(bearing).toBeGreaterThan(300);
    expect(bearing).toBeLessThan(325);

    const compDir = getCompassDirection(bearing);
    expect(compDir.en).toBe('North-West');
    expect(compDir.or).toContain('ବାୟବ୍ୟ');
  });

  it('accurately evaluates Disha Shula for worldwide travel', () => {
    const tuesday = new Date('2026-09-08T10:00:00Z'); // Tuesday
    const nwBearing = 315;
    const tuesdayShula = getVedicDishaShula(tuesday, nwBearing);
    expect(tuesdayShula.isShula).toBe(true);
    expect(tuesdayShula.adviceOr).toContain('ଦିଗଶୂଳ');
  });
});
