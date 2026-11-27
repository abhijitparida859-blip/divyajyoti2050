import { describe, it, expect, afterEach } from 'vitest';
import {
  getAllIndiaStatesAsync,
  getDistrictsForStateAsync,
  getIndiaCatalogMetaAsync,
  searchPanIndiaOfflineAsync,
  findNearestPanIndiaLocationAsync,
} from '../core/geo/indiaOfflineSearch';
import {
  searchAllIndiaLocationsAsync,
  findNearestAllIndiaLocationAsync,
} from '../core/jataka/odisha_geography_db';
import {
  searchGlobalLocations,
  reverseGeocodeCoord,
} from '../services/globalGeoService';
import {
  PAN_INDIA_MAJOR_CITIES,
  calculateHaversineDistanceKm,
} from '../core/geo/mobileLocationService';

describe('Pan-India & Global 100% Offline GeoNames Catalog', () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it('contains verified GeoNames CC BY 4.0 catalog coverage across all 36 States & UTs', async () => {
    const meta = await getIndiaCatalogMetaAsync();
    expect(meta.totalStates).toBe(36);
    expect(meta.totalPins).toBeGreaterThanOrEqual(19000);
    expect(meta.totalPostOffices).toBeGreaterThanOrEqual(140000);
    expect(meta.totalIndiaCities).toBeGreaterThanOrEqual(6000);
    expect(meta.totalDistricts).toBeGreaterThanOrEqual(600);
    expect(meta.totalWorldCities).toBeGreaterThanOrEqual(350);
    expect(meta.source).toContain('CC BY 4.0');
  });

  it('resolves real 6-digit PIN codes across North, South, East, West, North-East India & Ladakh', async () => {
    const cases: { pin: string; expectedState: string }[] = [
      { pin: '754132', expectedState: 'Odisha' },
      { pin: '110001', expectedState: 'Delhi' },
      { pin: '400001', expectedState: 'Maharashtra' },
      { pin: '560001', expectedState: 'Karnataka' },
      { pin: '600001', expectedState: 'Tamil Nadu' },
      { pin: '700001', expectedState: 'West Bengal' },
      { pin: '800001', expectedState: 'Bihar' },
      { pin: '221001', expectedState: 'Uttar Pradesh' },
      { pin: '302001', expectedState: 'Rajasthan' },
      { pin: '380001', expectedState: 'Gujarat' },
      { pin: '781001', expectedState: 'Assam' },
      { pin: '194101', expectedState: 'Ladakh' },
      { pin: '682001', expectedState: 'Kerala' },
      { pin: '500001', expectedState: 'Telangana' },
      { pin: '737101', expectedState: 'Sikkim' },
    ];

    for (const c of cases) {
      const hits = await searchPanIndiaOfflineAsync(c.pin, 10);
      expect(hits.length, `Expected hits for PIN ${c.pin}`).toBeGreaterThan(0);
      const exact = hits[0];
      expect(exact.pincode).toBe(c.pin);
      expect(exact.state.en).toBe(c.expectedState);
      expect(exact.latitude).toBeGreaterThanOrEqual(6);
      expect(exact.latitude).toBeLessThanOrEqual(37.5);
      expect(exact.longitude).toBeGreaterThanOrEqual(68);
      expect(exact.longitude).toBeLessThanOrEqual(97.5);
      expect(exact.timezone).toBe(5.5);
    }
  });

  it('matches rural villages and famous post-office localities by name', async () => {
    const localities = [
      { query: 'Kalarabank', state: 'Odisha', pin: '754132' },
      { query: 'Sowcarpet', state: 'Tamil Nadu', pin: '600001' },
      { query: 'Connaught Place', state: 'Delhi', pin: '110001' },
      { query: 'Kabirchaura', state: 'Uttar Pradesh', pin: '221001' },
    ];

    for (const loc of localities) {
      const hits = await searchPanIndiaOfflineAsync(loc.query, 10);
      expect(hits.length, `Expected matches for ${loc.query}`).toBeGreaterThan(0);
      const match = hits.find(h => h.pincode === loc.pin);
      expect(match, `Expected PIN ${loc.pin} for ${loc.query}`).toBeDefined();
      expect(match?.state.en).toBe(loc.state);
      expect(match?.name.en.toLowerCase()).toContain(loc.query.toLowerCase());
    }
  });

  it('handles Odia/Devanagari digits and Indic script city/state queries', async () => {
    const odiaPin = await searchPanIndiaOfflineAsync('୭୫୪୧୩୨', 5);
    expect(odiaPin[0]?.pincode).toBe('754132');
    expect(odiaPin[0]?.state.en).toBe('Odisha');

    const hindiPin = await searchPanIndiaOfflineAsync('११०००१', 5);
    expect(hindiPin[0]?.pincode).toBe('110001');
    expect(hindiPin[0]?.state.en).toBe('Delhi');

    const patnaHi = await searchAllIndiaLocationsAsync('पटना', 10);
    expect(patnaHi.some(h => h.name.en === 'Patna' && h.state.en === 'Bihar')).toBe(true);

    const mahaHi = await searchPanIndiaOfflineAsync('महाराष्ट्र', 10);
    expect(mahaHi.some(h => h.state.en === 'Maharashtra')).toBe(true);
  });

  it('returns major world cities with accurate non-DST standard UTC timezone offsets', async () => {
    const worldCases = [
      { query: 'London', tz: 0 },
      { query: 'New York', tz: -5 },
      { query: 'Dubai', tz: 4 },
      { query: 'Kathmandu', tz: 5.75 },
      { query: 'Sydney', tz: 10 },
    ];

    for (const wc of worldCases) {
      const hits = await searchPanIndiaOfflineAsync(wc.query, 10);
      expect(hits.length, `Expected results for ${wc.query}`).toBeGreaterThan(0);
      expect(hits[0].timezone).toBe(wc.tz);
    }
  });

  it('reverse-geocodes arbitrary Indian coordinates via offline Haversine math within 15 km', async () => {
    const coords = [
      { lat: 25.5941, lon: 85.1356, state: 'Bihar' },
      { lat: 19.0760, lon: 72.8777, state: 'Maharashtra' },
      { lat: 13.0827, lon: 80.2707, state: 'Tamil Nadu' },
      { lat: 26.1844, lon: 91.7458, state: 'Assam' },
      { lat: 34.1650, lon: 77.5840, state: 'Ladakh' },
      { lat: 19.8135, lon: 85.8312, state: 'Odisha' },
    ];

    for (const c of coords) {
      const nearestPan = await findNearestPanIndiaLocationAsync(c.lat, c.lon);
      expect(nearestPan.place.state.en).toBe(c.state);
      expect(nearestPan.distanceKm).toBeLessThan(15);

      const nearestUnified = await findNearestAllIndiaLocationAsync(c.lat, c.lon);
      expect(nearestUnified.place.state.en).toBe(c.state);
      expect(nearestUnified.distanceKm).toBeLessThan(15);
    }
  });

  it('runs searchGlobalLocations and reverseGeocodeCoord 100% offline with fetch blocked', async () => {
    globalThis.fetch = (() => {
      throw new Error('OFFLINE_PROOF_NO_NETWORK');
    }) as unknown as typeof fetch;

    const varanasiHits = await searchGlobalLocations('Varanasi', 'en');
    expect(varanasiHits.length).toBeGreaterThan(0);
    expect(varanasiHits.some(v => v.name.toLowerCase().includes('varanasi'))).toBe(true);

    const chennaiPinHits = await searchGlobalLocations('600001', 'en');
    expect(chennaiPinHits.length).toBeGreaterThan(0);
    expect(chennaiPinHits[0].address?.state).toBe('Tamil Nadu');

    const patnaLabelHi = await reverseGeocodeCoord(25.5941, 85.1356, 'hi');
    expect(patnaLabelHi).toContain('पटना');

    const mumbaiLabelEn = await reverseGeocodeCoord(19.0760, 72.8777, 'en');
    expect(mumbaiLabelEn).toContain('Mumbai');
  });

  it('exposes complete 36-State and State -> District centroid presets + PAN_INDIA_MAJOR_CITIES', async () => {
    const states = await getAllIndiaStatesAsync();
    expect(states).toHaveLength(36);

    for (const st of ['Maharashtra', 'Uttar Pradesh', 'Tamil Nadu', 'Bihar', 'Odisha', 'Ladakh']) {
      const dists = await getDistrictsForStateAsync(st);
      expect(dists.length, `Expected districts for ${st}`).toBeGreaterThan(0);
      for (const d of dists) {
        expect(d.lat).toBeGreaterThanOrEqual(6);
        expect(d.lat).toBeLessThanOrEqual(37.5);
        expect(d.lon).toBeGreaterThanOrEqual(68);
        expect(d.lon).toBeLessThanOrEqual(97.5);
      }
    }

    expect(PAN_INDIA_MAJOR_CITIES.length).toBeGreaterThanOrEqual(20);
    const delhiVsJaipur = calculateHaversineDistanceKm(28.6139, 77.2090, 26.9196, 75.7878);
    expect(delhiVsJaipur).toBeGreaterThan(220);
    expect(delhiVsJaipur).toBeLessThan(280);
  });

  it('completes text and PIN searches in under 100ms per query after warm-up', async () => {
    await searchPanIndiaOfflineAsync('110001', 10);

    const queries = ['754132', '600001', 'Patna', 'Connaught Place', 'Pune', 'Guwahati', 'London'];
    const t0 = performance.now();
    for (const q of queries) {
      await searchAllIndiaLocationsAsync(q, 20);
    }
    const elapsedMs = performance.now() - t0;
    const avgMs = elapsedMs / queries.length;
    expect(avgMs).toBeLessThan(100);
  });
});
