import { describe, it, expect } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  filterDistrictPlaces,
  getPlacesInDistrictAsync,
  placeSkeleton,
  repairPinCoordinates,
  searchPanIndiaOfflineAsync,
  type DistrictPlaceEntry,
} from '../core/geo/indiaOfflineSearch';
import { ALL_OFFICIAL_DISTRICTS_FLAT, resolveCanonicalDistrictAndState } from '../core/geo/indiaOfficialDistricts';
import { calculateSunTimes } from '../core/astronomy/solar_lunar';
import { DistrictPlacesStep } from '../components/calendar/DistrictPlacesStep';
import { districtAsPlace } from '../components/calendar/DistrictBrowseSheet';

const src = (p: string) => readFileSync(resolve(__dirname, '..', p), 'utf8').replace(/\r\n/g, '\n');
const km = (a: number, b: number, c: number, d: number) => {
  const r = Math.PI / 180;
  const x = Math.sin(((c - a) * r) / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin(((d - b) * r) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(x));
};

describe('location: village names and outline match', () => {
  it('placeSkeleton keeps the consonant outline', () => {
    expect(placeSkeleton('Khallikote')).toBe('khlkt');
    expect(placeSkeleton('Kallikota')).toBe('klkt');
    expect(placeSkeleton('')).toBe('');
  });

  it('a district lists its PIN areas, towns and villages with their own points', async () => {
    const list = await getPlacesInDistrictAsync('Odisha', 'Ganjam');
    expect(list.length).toBeGreaterThan(40);
    const names = list.map((e) => e.place.name.en.toLowerCase());
    expect(names.some((n) => n.includes('khallikote'))).toBe(true);
    for (const e of list) {
      expect(e.place.district?.en).toBe('Ganjam');
      expect(e.place.state?.en).toBe('Odisha');
    }
  }, 30000);

  it('filter finds by PIN, by English and by Odia / Hindi spelling', async () => {
    const list = await getPlacesInDistrictAsync('Odisha', 'Ganjam');
    expect(filterDistrictPlaces(list, '7611').every((e) => (e.place.pincode || '').startsWith('7611'))).toBe(true);
    expect(filterDistrictPlaces(list, 'khallikote').length).toBeGreaterThan(0);
    expect(filterDistrictPlaces(list, 'ଖଲ୍ଲିକୋଟ').length).toBeGreaterThan(0);
  }, 30000);

  it('a village hit is named after the village and keeps its PIN area point', () => {
    const entries: DistrictPlaceEntry[] = [{
      place: { id: 'inpin_1', name: { en: 'Main', hi: 'Main', or: 'Main' }, latitude: 20, longitude: 85, timezone: 5.5, pincode: '751001' } as any,
      villages: ['Sanapada'],
    }];
    const hit = filterDistrictPlaces(entries, 'sanapada');
    expect(hit).toHaveLength(1);
    expect(hit[0].place.name.en).toBe('Sanapada');
    expect(hit[0].place.latitude).toBe(20);
  });

  it('district centre as a place keeps the official point', () => {
    const p = districtAsPlace({ en: 'Ganjam', hi: 'गंजाम', or: 'ଗଞ୍ଜାମ', stateEn: 'Odisha', lat: 19.3833, lon: 85.05 } as any);
    expect(p.latitude).toBe(19.3833);
    expect(p.longitude).toBe(85.05);
    expect(p.timezone).toBe(5.5);
  });
});

describe('location: wrong PIN points are repaired', () => {
  it('a row far from its district takes the town of the same name, or the district centre', () => {
    const pins = [
      { main: 'Panvel', distIdx: 0, stateIdx: 0, lat: 19.5495, lon: 74.7128 },
      { main: 'Alibag', distIdx: 0, stateIdx: 0, lat: 18.64, lon: 72.87 },
      { main: 'Pen', distIdx: 0, stateIdx: 0, lat: 18.74, lon: 73.1 },
      { main: 'Nowhere', distIdx: 0, stateIdx: 0, lat: 20.6, lon: 75.3 },
      ...['Roha', 'Mangaon', 'Mahad', 'Karjat', 'Uran', 'Murud'].map((main, i) => ({ main, distIdx: 0, stateIdx: 0, lat: 18.4 + i * 0.1, lon: 73.1 })),
    ];
    const moved = repairPinCoordinates(
      pins,
      [{ nameLow: 'panvel', stateIdx: 0, lat: 18.9888, lon: 73.1101 }],
      ['Raigarh(MH)'],
      ['Maharashtra'],
      resolveCanonicalDistrictAndState,
      ALL_OFFICIAL_DISTRICTS_FLAT
    );
    expect(moved).toBe(2);
    expect(pins[0].lat).toBe(18.9888);
    expect(pins[1].lat).toBe(18.64);
    const raigad = ALL_OFFICIAL_DISTRICTS_FLAT.find((d) => d.en === 'Raigad')!;
    expect(pins[3].lat).toBe(raigad.lat);
  });

  it('search now gives the real points of Panvel, Repalle and Leh', async () => {
    const want: [string, number, number][] = [
      ['Panvel', 18.9944, 73.1139], // Wikipedia
      ['Repalle', 16.0172, 80.8294], // Wikipedia
      ['Leh', 34.1526, 77.577], // latlong.net
    ];
    for (const [name, lat, lon] of want) {
      const res = await searchPanIndiaOfflineAsync(name);
      const hit = res.find((p) => p.name.en.toLowerCase() === name.toLowerCase());
      expect(hit, name).toBeTruthy();
      expect(km(hit!.latitude, hit!.longitude, lat, lon), name).toBeLessThan(15);
    }
  }, 30000);

  it('Leh and Kargil district centres sit at their towns', () => {
    const leh = ALL_OFFICIAL_DISTRICTS_FLAT.find((d) => d.en === 'Leh')!;
    const kargil = ALL_OFFICIAL_DISTRICTS_FLAT.find((d) => d.en === 'Kargil')!;
    expect(km(leh.lat, leh.lon, 34.1526, 77.577)).toBeLessThan(5);
    expect(km(kargil.lat, kargil.lon, 34.5594, 76.1256)).toBeLessThan(5);
  });
});

describe('location: sunrise from a GPS point', () => {
  // sunrise-sunset.org, 18 Dec 2026, IST, read on 18 Dec 2026
  const ref: [string, number, number, string, string][] = [
    ['Bhubaneswar', 20.272409, 85.833847, '06:15:52', '17:10:24'],
    ['Leh', 34.165039, 77.584023, '07:19:44', '17:12:32'],
    ['Jambu', 20.415461, 86.714432, '06:12:38', '17:06:35'],
  ];
  const sec = (t: string) => { const [h, m, s] = t.split(':').map(Number); return h * 3600 + m * 60 + s; };
  for (const [name, lat, lon, rise, set] of ref) {
    it(`${name}: within a minute of the published times`, () => {
      const t = calculateSunTimes(new Date(2026, 11, 18), lat, lon, 330);
      expect(Math.abs(t.sunriseMinutes * 60 - sec(rise))).toBeLessThan(60);
      expect(Math.abs(t.sunsetMinutes * 60 - sec(set))).toBeLessThan(60);
    });
  }
});

describe('location: screens', () => {
  const district = { en: 'Ganjam', hi: 'गंजाम', or: 'ଗଞ୍ଜାମ', stateEn: 'Odisha', lat: 19.3833, lon: 85.05 } as any;
  const stateLabel = { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' };
  for (const language of ['or', 'hi', 'en'] as const) {
    it(`district places step renders in ${language}`, () => {
      const html = renderToStaticMarkup(
        <DistrictPlacesStep
          language={language}
          district={district}
          stateLabel={stateLabel}
          places={[{ place: { id: 'inpin_761030', name: { en: 'Khallikote', hi: 'खल्लिकोट', or: 'ଖଲ୍ଲିକୋଟ' }, latitude: 19.6, longitude: 85.08, timezone: 5.5, pincode: '761030' } as any, villages: ['Keshpur'] }]}
          query=""
          onQuery={() => {}}
          onBack={() => {}}
          onUseWholeDistrict={() => {}}
          onChoose={() => {}}
        />
      );
      expect(html).toContain('district-place-row');
      expect(html).toContain('modal-apply-district-btn');
      expect(html).toContain(district[language]);
    });
  }

  it('picker checks location access first and closes on Android back', () => {
    const s = src('components/calendar/AllIndiaLocationPickerModal.tsx');
    expect(s).toContain('getLocationAccess()');
    expect(s).toContain("'djPlacePicker'");
    expect(s).toContain("'djPlaceDistrict'");
  });

  it('Kundali and Milan birth places can be picked from the district list', () => {
    expect(src('components/jataka/LocationSearchBox.tsx')).toContain('locbox-browse-villages');
    const milan = src('components/milan/MilanPickers.tsx');
    expect(milan).toContain('milan-browse-villages');
    expect(milan).toContain('<DistrictBrowseSheet');
  });

  it('Android tells "denied for good" apart from "not asked yet"', () => {
    const s = readFileSync(resolve(__dirname, '../../setup_android.cjs'), 'utf8');
    expect(s).toContain('shouldShowRequestPermissionRationale');
    expect(s).toContain('putBoolean("asked", true)');
  });
});
