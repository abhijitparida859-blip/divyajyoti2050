import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { GEO_WORLD_CITIES } from '../core/geo/indiaOfflineCatalog';
import { findNearestPanIndiaLocationAsync, getDistrictsForStateSync } from '../core/geo/indiaOfflineSearch';
import { getPinCentre, haversineKm, isServiceOffice } from '../core/geo/postOffices';
import { searchPlacesSmartAsync } from '../core/geo/placeSearch';
import { zoneOfWorldCity } from '../core/geo/worldZones';
import { resolveBirthTzOffset, zoneOffsetHoursAtUtc, zoneStandardOffsetHours } from '../core/geo/birthTimeZone';
import { locateBirthPlace, pickTypedPlace, readTypedPoint, zoneOfPoint } from '../core/geo/birthPlace';
import { searchAllIndiaLocationsAsync, type PlaceLocation } from '../core/jataka/odisha_geography_db';
import type { GeolocationLike } from '../core/geo/deviceLocation';

const LOAD = 60000;

/** Town points from Wikipedia / GeoNames; the India Post file had these PINs somewhere else. */
const PINS: [pin: string, name: string, lat: number, lon: number, km: number][] = [
  ['753001', 'Cuttack', 20.4625, 85.8828, 6],
  ['494001', 'Jagdalpur', 19.081, 82.021, 6],
  ['799001', 'Agartala', 23.836, 91.279, 6],
  ['522001', 'Guntur', 16.301, 80.443, 6],
  ['518101', 'Srisailam', 16.074, 78.869, 5],
  ['682559', 'Minicoy', 8.283, 73.05, 5],
  ['744302', 'Campbell Bay', 7.008, 93.894, 5],
  ['246445', 'Kedarnath', 30.735, 79.067, 3],
  ['485334', 'Chitrakoot (Satna)', 25.174, 80.866, 5],
  ['450554', 'Omkareshwar', 22.246, 76.151, 5],
  ['782460', 'Diphu', 25.843, 93.431, 6],
  ['249301', 'Devprayag', 30.146, 78.598, 8],
  ['518345', 'Mantralayam', 15.941, 77.428, 8],
  ['737139', 'Ravangla', 27.307, 88.364, 5],
  // Block towns whose own office has no point in the source.
  ['754132', 'Raghunathpur', 20.367, 86.15, 3],
  ['754139', 'Erasama', 20.203, 86.408, 3],
  ['754225', 'Rajnagar', 20.572, 86.714, 3],
  ['768106', 'Rairakhol', 21.07, 84.34, 4],
  ['793121', 'Mawphlang', 25.45, 91.76, 4],
];

describe('Location deep check: PIN points', () => {
  it('well-known towns stand where they really are', async () => {
    for (const [pin, name, lat, lon, km] of PINS) {
      const c = await getPinCentre(pin);
      expect(c, `${pin} ${name}`).toBeTruthy();
      expect(haversineKm(c!.lat, c!.lon, lat, lon), `${pin} ${name}`).toBeLessThan(km);
    }
  }, LOAD);

  it('PINs filed under a wrong district belong to the right one', async () => {
    const at = async (pin: string) => (await searchPlacesSmartAsync(pin)).hits[0].place;
    expect((await at('494001')).district?.en).toBe('Bastar');
    expect((await at('799001')).state.en).toBe('Tripura');
    expect((await at('792110')).district?.en).toBe('Lower Dibang Valley');
  }, LOAD);

  it('every PIN of Kolkata, Chennai and Bhubaneswar city lies in or near its city', async () => {
    const { loadPostOfficeIndex } = await import('../core/geo/postOffices');
    const idx = await loadPostOfficeIndex();
    for (const [prefix, lat, lon, km] of [['7000', 22.55, 88.36, 20], ['6000', 13.07, 80.22, 32], ['7510', 20.28, 85.82, 16], ['4000', 19.06, 72.85, 32]] as const) {
      const far = [...idx.pinCentres.values()].filter((c) => c.pin.startsWith(prefix) && haversineKm(c.lat, c.lon, lat, lon) > km);
      expect(far.map((c) => c.pin)).toEqual([]);
    }
  }, LOAD);
});

describe('Location deep check: search', () => {
  const names = async (q: string, near?: { lat: number; lon: number }) => (await searchPlacesSmartAsync(q, 60, near)).hits.map((h) => h.place);

  it('"Rampur Unnao" lists only Unnao, in Hindi too', async () => {
    for (const q of ['Rampur Unnao', 'रामपुर उन्नाव']) {
      const hits = await names(q);
      expect(hits.length).toBeGreaterThan(0);
      expect(hits.every((p) => p.district?.en === 'Unnao')).toBe(true);
    }
  }, LOAD);

  it('a name that ends in a district name is still found as itself', async () => {
    expect((await names('Navi Mumbai'))[0].name.en).toBe('Navi Mumbai');
    expect((await names('New Delhi')).filter((p) => p.name.en === 'New Delhi')).toHaveLength(1);
  }, LOAD);

  it('says when more places have the name, and lists the near ones first', async () => {
    const res = await searchPlacesSmartAsync('Rampur', 60, { lat: 20.46, lon: 85.88 });
    expect(res.more).toBe(true);
    const villages = res.hits.filter((h) => h.place.pincode && h.place.name.en === 'Rampur').map((h) => haversineKm(20.46, 85.88, h.place.latitude, h.place.longitude));
    expect(villages.length).toBeGreaterThan(10);
    expect(villages[0]).toBeCloseTo(Math.min(...villages), 3);
    expect(villages[0]).toBeLessThan(villages[villages.length - 1]);
  }, LOAD);

  it('offices of the post are not offered as places', async () => {
    for (const q of ['Vijayawada', 'Kalka', 'Ongole']) {
      expect((await names(q)).filter((p) => isServiceOffice(p.name.en)).map((p) => p.name.en)).toEqual([]);
    }
    expect((await names('Kedarnath')).map((p) => p.name.en)).toEqual(['Kedarnath']);
  }, LOAD);

  it('a PIN names its town first, not an institution', async () => {
    expect((await names('754141'))[0].name.en).toBe('Kujang');
  }, LOAD);

  it('the birth place search of Milan is not dropped on every letter typed', () => {
    const milan = readFileSync(resolve(process.cwd(), 'src/components/milan/MilanPickers.tsx'), 'utf8').replace(/\r\n/g, '\n');
    // It used to be cleared in an effect that ran on each change of the typed text.
    expect(milan).not.toMatch(/clearTimeout\(debRef\.current\);[^[]{0,60}\}, \[query\]\)/);
    expect(milan).toMatch(/clearTimeout\(debRef\.current\);\s*searchSeqRef\.current\+\+;\s*\},\s*\[\]/);
  });

  it('the Kundali and Milan search gives the same first answer as the top bar', async () => {
    for (const q of ['Kujang', 'Bhuj', '754141', 'Gopalpur, Odisha']) {
      const [a, b] = [(await names(q))[0], (await searchAllIndiaLocationsAsync(q))[0]];
      expect(b.name.en, q).toBe(a.name.en);
      expect(haversineKm(a.latitude, a.longitude, b.latitude, b.longitude), q).toBeLessThan(15);
    }
  }, LOAD);
});

describe('Location deep check: GPS names', () => {
  const at = async (lat: number, lon: number) => (await findNearestPanIndiaLocationAsync(lat, lon)).place;

  it('names the town and district people know', async () => {
    for (const [lat, lon, name, district] of [
      [22.5833, 88.3427, 'Howrah', 'Howrah'],
      [28.5921, 77.046, 'Delhi', 'South West Delhi'],
      [19.0813, 82.0213, 'Jagdalpur', 'Bastar'],
      [16.5062, 80.648, 'Vijayawada', 'NTR'],
      [19.2183, 72.9781, 'Thane', 'Thane'],
      [28.5706, 77.3272, 'Noida', 'Gautam Buddha Nagar'],
      // The town has many offices, but India Post gives it no point; a village post office is nearer.
      [20.364, 86.153, 'Raghunathpur', 'Jagatsinghpur'],
    ] as const) {
      const p = await at(lat, lon);
      expect(`${p.name.en} / ${p.district?.en}`, `${lat},${lon}`).toBe(`${name} / ${district}`);
    }
  }, LOAD);

  it('a district with no listed village still has its own centre', () => {
    for (const [st, d] of [['Arunachal Pradesh', 'Kamle'], ['Arunachal Pradesh', 'Lepa Rada'], ['Manipur', 'Kamjong']]) {
      const row = getDistrictsForStateSync(st).find((x) => x.en === d);
      expect(row?.lat, d).toBeGreaterThan(20);
    }
  });
});

describe('Location deep check: births abroad', () => {
  const place = (o: Partial<PlaceLocation>): PlaceLocation => ({ id: 'x', name: { en: 'x', hi: 'x', or: 'x' }, state: { en: 'x', hi: 'x', or: 'x' }, latitude: 0, longitude: 0, timezone: 5.5, ...o });

  it('every big city abroad knows its zone, with the winter offset of the catalog', () => {
    const year = new Date().getUTCFullYear();
    const wrong: string[] = [];
    for (const line of GEO_WORLD_CITIES.split('\n').filter(Boolean)) {
      const [name, country, lat, lon, tz] = line.split('|');
      const zone = zoneOfWorldCity(country, +lat, +lon, +tz);
      const offs = zone ? [zoneOffsetHoursAtUtc(zone, Date.UTC(year, 0, 15)), zoneOffsetHoursAtUtc(zone, Date.UTC(year, 6, 15))] : [];
      // Dublin's "standard" is its summer time in the tz data, Morocco counts the other way: either half of the year may be the one listed.
      if (!offs.includes(+tz)) wrong.push(`${name}, ${country}: ${zone} ${offs} (${tz})`);
    }
    expect(wrong).toEqual([]);
  });

  it('a July birth in London, New York or Sydney is read with the summer time of that day', async () => {
    const first = async (q: string) => (await searchAllIndiaLocationsAsync(q)).find((p) => p.name.en.startsWith(q))!;
    const london = await first('London');
    expect(london.tzName).toBe('Europe/London');
    expect(resolveBirthTzOffset(london, '1990-07-15', '10:00')).toBe(1);
    expect(resolveBirthTzOffset(london, '1990-01-15', '10:00')).toBe(0);
    const ny = await first('New York');
    expect(resolveBirthTzOffset(ny, '1990-07-15', '10:00')).toBe(-4);
    const sydney = await first('Sydney');
    expect(resolveBirthTzOffset(sydney, '1990-01-15', '10:00')).toBe(11);
  }, LOAD);

  it('an old saved place without a zone gets the summer time too, an unknown one keeps its offset', () => {
    expect(resolveBirthTzOffset(place({ latitude: 51.5, longitude: -0.13, timezone: 0 }), '1990-07-15', '10:00')).toBe(1);
    expect(resolveBirthTzOffset(place({ latitude: 5.6, longitude: -0.19, timezone: 0 }), '1990-07-15', '10:00')).toBe(0);
    expect(resolveBirthTzOffset(place({ latitude: 20.3, longitude: 85.8 }), '1990-07-15', '10:00')).toBe(5.5);
  });

  it('Kathmandu, Dhaka and Lahore are not on Indian time; Siliguri and Amritsar are', async () => {
    expect((await zoneOfPoint(27.717, 85.324)).zone.tzName).toBe('Asia/Kathmandu');
    expect((await zoneOfPoint(27.717, 85.324)).country?.en).toBe('Nepal');
    expect((await zoneOfPoint(23.81, 90.41)).zone.tzName).toBe('Asia/Dhaka');
    expect((await zoneOfPoint(31.55, 74.34)).zone.tzName).toBe('Asia/Karachi');
    expect(await zoneOfPoint(26.72, 88.43)).toEqual({ zone: { timezone: 5.5 } });
    expect(await zoneOfPoint(31.63, 74.87)).toEqual({ zone: { timezone: 5.5 } });
    expect(zoneStandardOffsetHours('Asia/Kathmandu')).toBe(5.75);
  }, LOAD);
});

describe('Location deep check: birth place forms', () => {
  const geo = (fix: [number, number, number] | null, code = 1): GeolocationLike =>
    ({
      getCurrentPosition: (ok: PositionCallback, no?: PositionErrorCallback) =>
        fix
          ? ok({ coords: { latitude: fix[0], longitude: fix[1], accuracy: fix[2] }, timestamp: Date.now() } as GeolocationPosition)
          : no?.({ code, message: 'no' } as GeolocationPositionError),
      watchPosition: () => 1,
      clearWatch: () => undefined,
    }) as unknown as GeolocationLike;

  it('GPS refused: a reason in three languages and no place at all', async () => {
    const res = await locateBirthPlace({ geo: geo(null), secure: true });
    expect(res.ok).toBe(false);
    if (!res.ok) for (const l of ['or', 'hi', 'en'] as const) expect(res.note[l].length).toBeGreaterThan(10);
  });

  it('GPS found: the exact point, the place name and the right clock', async () => {
    const res = await locateBirthPlace({ geo: geo([19.0813, 82.0213, 12]), secure: true });
    expect(res.ok && res.place).toMatchObject({ latitude: 19.0813, longitude: 82.0213, timezone: 5.5, name: { en: 'Jagdalpur (Live GPS)' } });
    const abroad = await locateBirthPlace({ geo: geo([27.717, 85.324, 12]), secure: true });
    expect(abroad.ok && abroad.place).toMatchObject({ tzName: 'Asia/Kathmandu', timezone: 5.75 });
  }, LOAD);

  it('neither form uses the saved city when GPS fails, or a look-alike of a typed name', () => {
    const milan = readFileSync(resolve(process.cwd(), 'src/components/milan/MilanPickers.tsx'), 'utf8');
    const kundali = readFileSync(resolve(process.cwd(), 'src/components/jataka/LocationSearchBox.tsx'), 'utf8');
    for (const src of [milan, kundali]) {
      expect(src).toContain('locateBirthPlace()');
      expect(src).not.toContain('requestMobileGPSLocation');
      expect(src).not.toMatch(/\|\|\s*hits\[0\]/);
      expect(src).not.toContain('alert(');
    }
    expect(milan).not.toMatch(/20\.2961 *;/);
  });

  it('takes only the place that was typed', () => {
    const p = (en: string, st: string, d: string, pincode?: string) =>
      ({ id: `${en}${st}${d}`, name: { en, hi: en, or: en }, district: { en: d, hi: d, or: d }, state: { en: st, hi: st, or: st }, latitude: 1, longitude: 1, timezone: 5.5, pincode }) as PlaceLocation;
    const hits = [p('Rampur', 'Bihar', 'Gaya', '823001'), p('Rampur', 'Odisha', 'Bhadrak', '756132'), p('Rampura', 'Punjab', 'Bathinda', '151103')];
    expect(pickTypedPlace(hits, { name: 'rampur', stateEn: 'Odisha' })?.district?.en).toBe('Bhadrak');
    expect(pickTypedPlace(hits, { name: 'Rampur', district: 'Gaya', stateEn: 'Odisha' })?.district?.en).toBe('Gaya');
    expect(pickTypedPlace(hits, { name: 'Rampu' })).toBeNull();
    expect(pickTypedPlace(hits, { pin: '151103', name: 'Rampur' })?.name.en).toBe('Rampura');
    expect(pickTypedPlace(hits, { pin: '999999' })).toBeNull();
  });

  it('refuses a point that is not on the Earth', () => {
    expect(readTypedPoint('20.29', '85.82')).toEqual({ lat: 20.29, lon: 85.82 });
    for (const [a, b] of [['', '85'], ['abc', '85'], ['95', '85'], ['20', '190'], ['20,5', '85']]) expect(readTypedPoint(a, b)).toBeNull();
  });
});
