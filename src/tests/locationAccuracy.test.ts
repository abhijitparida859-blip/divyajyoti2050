import { describe, it, expect } from 'vitest';
import { searchPanIndiaOfflineAsync, findNearestPanIndiaLocationAsync, getPlacesInDistrictAsync } from '../core/geo/indiaOfflineSearch';
import { searchPlacesSmartAsync } from '../core/geo/placeSearch';
import { getPinCentre, getPinOffices, haversineKm, placeKey } from '../core/geo/postOffices';
import { buildGpsCityLocation } from '../core/geo/deviceLocation';
import { calculateSunTimes } from '../core/astronomy/solar_lunar';
import { civilDate, IST_OFFSET_MINUTES } from '../core/astronomy/istTime';

// Known places (town centres / main post offices), to check the app's points against.
const CUTTACK = [20.4625, 85.883] as const;
const BHUBANESWAR = [20.2961, 85.8245] as const;
const JAGATSINGHPUR = [20.2549, 86.1706] as const;
const PARADIP = [20.2647, 86.6085] as const;
const BALANGIR = [20.7107, 83.4862] as const;

describe('location accuracy with India Post office points (21 Dec 2026)', () => {
  it.each([
    ['753001', CUTTACK, 3],
    ['751001', BHUBANESWAR, 3],
    ['754103', JAGATSINGHPUR, 2],
    ['754142', PARADIP, 6],
    ['767001', BALANGIR, 3],
  ] as const)('PIN %s sits at its real town', async (pin, [lat, lon], km) => {
    const c = await getPinCentre(pin);
    expect(c).not.toBeNull();
    expect(haversineKm(c!.lat, c!.lon, lat, lon)).toBeLessThan(km);
    // The catalog's PIN search shows the same corrected point.
    const hit = (await searchPanIndiaOfflineAsync(pin, 3)).find((p) => p.pincode === pin);
    expect(hit).toBeTruthy();
    expect(haversineKm(hit!.latitude, hit!.longitude, lat, lon)).toBeLessThan(km);
  });

  it('a Cuttack PIN gives Cuttack\'s sunrise (it was 3 minutes late)', async () => {
    const c = (await getPinCentre('753001'))!;
    const d = civilDate(2026, 12, 22);
    const real = calculateSunTimes(d, CUTTACK[0], CUTTACK[1], IST_OFFSET_MINUTES);
    const app = calculateSunTimes(d, c.lat, c.lon, IST_OFFSET_MINUTES);
    expect(String(app.sunrise)).toBe(String(real.sunrise));
  });

  it('16 Jagatsinghpur PINs no longer share one point', async () => {
    const pins = ['754102', '754103', '754104', '754106', '754107', '754109', '754119', '754120', '754133', '754135', '754136', '754138', '754140', '754143', '754145', '754294'];
    const points = new Set<string>();
    for (const p of pins) {
      const c = await getPinCentre(p);
      if (c) points.add(`${c.lat.toFixed(3)},${c.lon.toFixed(3)}`);
    }
    expect(points.size).toBeGreaterThan(10);
  });

  it('Kujang (754141) is in Jagatsinghpur district, not Kendrapara', async () => {
    const hit = (await searchPanIndiaOfflineAsync('754141', 3)).find((p) => p.pincode === '754141');
    expect(hit?.district?.en).toBe('Jagatsinghpur');
    const kujang = (await getPinOffices('754141')).find((o) => o.name === 'Kujang');
    expect(kujang?.districtEn).toBe('Jagatsinghpur');
  });

  it('a PIN lists every village / post office at its own point', async () => {
    const res = await searchPlacesSmartAsync('754137');
    const names = res.hits.map((h) => h.place.name.en);
    expect(names).toEqual(expect.arrayContaining(['Tirtol', 'Narijanga', 'Tarajanga', 'Sankheswar', 'Dhanua', 'Dainlo']));
    const own = res.hits.filter((h) => h.precision === 'exact');
    expect(new Set(own.map((h) => `${h.place.latitude},${h.place.longitude}`)).size).toBe(own.length);
  });

  it.each([
    ['jagatsingpur', 'Jagatsinghpur'],
    ['Kujanga', 'Kujang'],
    ['Paradeep', 'Paradip'],
    ['Erasama', 'Ersama'],
    ['Astaranga', 'Astarang'],
  ])('finds "%s" with spelling mistakes (→ %s)', async (typed, want) => {
    const res = await searchPlacesSmartAsync(typed);
    expect(res.hits.some((h) => h.place.name.en.toLowerCase() === want.toLowerCase())).toBe(true);
  });

  it('spelling key ignores h, doubled letters and long vowels', () => {
    expect(placeKey('Jagatsinghpur')).toBe(placeKey('jagatsingpur'));
    expect(placeKey('Jagatsinghapur')).toBe(placeKey('Jagatsinghpur'));
    expect(placeKey('Paradeep')).toBe(placeKey('Paradip'));
  });

  it('GPS names the real village / town, with its district', async () => {
    const kiit = await findNearestPanIndiaLocationAsync(20.3555, 85.8197);
    expect(kiit.place.name.en).toBe('Bhubaneswar');
    expect(kiit.nearby?.some((n) => n.place.name.en === 'K I I T')).toBe(true);

    const kujang = await findNearestPanIndiaLocationAsync(20.3184, 86.5127);
    expect(kujang.place.name.en).toBe('Kujang');
    expect(kujang.place.district?.en).toBe('Jagatsinghpur');

    const town = await findNearestPanIndiaLocationAsync(...JAGATSINGHPUR);
    expect(town.place.name.en).toBe('Jagatsinghpur');
    expect(town.distanceKm).toBeLessThan(1.5);

    const village = await findNearestPanIndiaLocationAsync(20.21, 86.29);
    expect(village.place.district?.en).toBe('Jagatsinghpur');
    expect(village.distanceKm).toBeLessThan(1);
    const saved = buildGpsCityLocation({ lat: 20.21, lon: 86.29 }, village.place);
    expect(saved.districtOr).toBe('ଜଗତସିଂହପୁର');
    expect(saved.lat).toBe(20.21);
  });

  it('says when the point is outside India', async () => {
    expect((await findNearestPanIndiaLocationAsync(25.2048, 55.2708)).outsideIndia).toBe(true);
    expect((await findNearestPanIndiaLocationAsync(...CUTTACK)).outsideIndia).toBeFalsy();
  });

  it('the Jagatsinghpur district list has its own PINs only', async () => {
    const list = await getPlacesInDistrictAsync('Odisha', 'Jagatsinghpur');
    const pins = new Set(list.map((e) => e.place.pincode));
    expect(pins.has('754141')).toBe(true); // Kujang
    expect(pins.has('754142')).toBe(true); // Paradip
    expect(pins.has('752109')).toBe(false); // Astarang is in Puri
    expect(pins.has('754011')).toBe(false); // Adaspur is in Cuttack
    const tirtol = list.find((e) => e.place.pincode === '754137');
    expect(tirtol?.villagePoints?.Narijanga).toBeTruthy();
  });
});
