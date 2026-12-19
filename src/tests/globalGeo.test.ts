import { describe, it, expect } from 'vitest';
import { searchGlobalLocations, reverseGeocodeCoord } from '../services/globalGeoService';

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
});
