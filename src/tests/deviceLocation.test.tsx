import { describe, it, expect, beforeEach } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  GPS_FAIL_TEXT,
  GPS_PRECISE_OPTIONS,
  GPS_QUICK_OPTIONS,
  buildGpsCityLocation,
  classifyGeoError,
  getDeviceFix,
  gradeAccuracy,
  locateMe,
  sunriseShiftSeconds,
  type GeolocationLike,
  type GpsFailReason,
  type LocateSuccess,
} from '../core/geo/deviceLocation';
import { requestMobileGPSLocation, saveUserLocation, ALL_30_ODISHA_DISTRICTS } from '../core/geo/mobileLocationService';
import { inferStateFromLocation } from '../core/panjika/odia_calendar_engine';
import { LocationGpsCard, formatAccuracy, formatDistanceKm, localDigits } from '../components/calendar/LocationGpsCard';
import { AllIndiaLocationPickerModal } from '../components/calendar/AllIndiaLocationPickerModal';

type Step = { ok: [number, number, number?] } | { err: number };

/** Fake geolocation: answers each call with the next scripted step and records the options. */
function fakeGeo(steps: Step[]) {
  const calls: PositionOptions[] = [];
  const geo: GeolocationLike = {
    getCurrentPosition(success, error, options) {
      calls.push(options || {});
      const step = steps[Math.min(calls.length - 1, steps.length - 1)];
      if ('ok' in step) {
        const [latitude, longitude, accuracy] = step.ok;
        success({ coords: { latitude, longitude, accuracy: accuracy ?? null }, timestamp: 1 });
      } else {
        error?.({ code: step.err });
      }
    },
  };
  return { geo, calls };
}

const SRC = (p: string) => readFileSync(resolve(__dirname, '..', p), 'utf8');

describe('Live GPS location (free, offline match)', () => {
  let store: Record<string, string> = {};
  beforeEach(() => {
    store = {};
    (globalThis as unknown as { window: unknown }).window = {
      localStorage: {
        getItem: (k: string) => store[k] ?? null,
        setItem: (k: string, v: string) => {
          store[k] = v;
        },
        removeItem: (k: string) => {
          delete store[k];
        },
      },
      dispatchEvent: () => true,
    };
  });

  it('maps browser error codes to reasons the user can act on', () => {
    expect(classifyGeoError({ code: 1 })).toBe('denied');
    expect(classifyGeoError({ code: 2 })).toBe('unavailable');
    expect(classifyGeoError({ code: 3 })).toBe('timeout');
    expect(classifyGeoError(null)).toBe('unavailable');
  });

  it('uses precise GPS first and returns accuracy', async () => {
    const { geo, calls } = fakeGeo([{ ok: [20.2961, 85.8245, 14] }]);
    const res = await getDeviceFix({ geo, secure: true });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.fix.lat).toBeCloseTo(20.2961, 4);
      expect(res.fix.accuracyM).toBe(14);
    }
    expect(calls).toHaveLength(1);
    expect(calls[0]).toEqual(GPS_PRECISE_OPTIONS);
  });

  it('falls back to the quick network position when satellites time out', async () => {
    const { geo, calls } = fakeGeo([{ err: 3 }, { ok: [25.3176, 82.9739, 900] }]);
    const res = await getDeviceFix({ geo, secure: true });
    expect(res.ok).toBe(true);
    expect(calls).toHaveLength(2);
    expect(calls[0].enableHighAccuracy).toBe(true);
    expect(calls[1]).toEqual(GPS_QUICK_OPTIONS);
  });

  it('stops at once when permission is refused (no second prompt)', async () => {
    const { geo, calls } = fakeGeo([{ err: 1 }]);
    expect(await getDeviceFix({ geo, secure: true })).toEqual({ ok: false, reason: 'denied' });
    expect(calls).toHaveLength(1);
  });

  it('explains plain-http pages, missing GPS and lost signal separately', async () => {
    expect(await getDeviceFix({ geo: fakeGeo([{ err: 1 }]).geo, secure: false })).toEqual({ ok: false, reason: 'insecure' });
    expect(await getDeviceFix({ geo: null, secure: true })).toEqual({ ok: false, reason: 'unsupported' });
    expect(await getDeviceFix({ geo: null, secure: false })).toEqual({ ok: false, reason: 'insecure' });
    expect(await getDeviceFix({ geo: fakeGeo([{ err: 3 }, { err: 3 }]).geo, secure: true })).toEqual({ ok: false, reason: 'timeout' });
    expect(await getDeviceFix({ geo: fakeGeo([{ err: 2 }, { err: 2 }]).geo, secure: true })).toEqual({ ok: false, reason: 'unavailable' });
  });

  it.each([
    [20.2961, 85.8245, 'Odisha'],
    [25.3176, 82.9739, 'Uttar Pradesh'],
    [13.0827, 80.2707, 'Tamil Nadu'],
    [22.5726, 88.3639, 'West Bengal'],
    [19.076, 72.8777, 'Maharashtra'],
    [26.1445, 91.7362, 'Assam'],
  ])('matches GPS %s, %s offline to a place in %s and keeps the exact point', async (lat, lon, stateEn) => {
    const res = await locateMe({ geo: fakeGeo([{ ok: [lat, lon, 20] }]).geo, secure: true });
    expect(res.ok).toBe(true);
    const ok = res as LocateSuccess;
    expect(ok.place.state.en).toBe(stateEn);
    expect(ok.distanceKm).toBeLessThan(15);
    expect(ok.location.lat).toBeCloseTo(lat, 4);
    expect(ok.location.lon).toBeCloseTo(lon, 4);
    expect(ok.location.stateEn).toBe(stateEn);
    expect(inferStateFromLocation(ok.location)).toBe(stateEn);
    expect(ok.location.id.startsWith('gps_live_')).toBe(true);
    for (const name of [ok.location.nameOr, ok.location.nameHi, ok.location.nameEn]) {
      expect(name.trim().length).toBeGreaterThan(1);
      expect(name).not.toMatch(/Live GPS|लाइव जीपीएस/);
    }
  });

  it('labels a GPS place as "place (district)" in all three languages', () => {
    const loc = buildGpsCityLocation(
      { lat: 19.81349, lon: 85.83121 },
      {
        id: 'x',
        name: { en: 'Puri Town', hi: 'पुरी नगर', or: 'ପୁରୀ ସହର' },
        district: { en: 'Puri', hi: 'पुरी', or: 'ପୁରୀ' },
        state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' },
        latitude: 19.8,
        longitude: 85.8,
        timezone: 5.5,
      }
    );
    expect(loc).toMatchObject({
      nameEn: 'Puri Town (Puri)',
      nameHi: 'पुरी नगर (पुरी)',
      nameOr: 'ପୁରୀ ସହର (ପୁରୀ)',
      lat: 19.8135,
      lon: 85.8312,
      districtOr: 'ପୁରୀ',
      stateEn: 'Odisha',
    });
  });

  it('grades accuracy and estimates its effect on sunrise honestly', () => {
    expect(gradeAccuracy(12)).toBe('exact');
    expect(gradeAccuracy(800)).toBe('good');
    expect(gradeAccuracy(5000)).toBe('rough');
    expect(gradeAccuracy(null)).toBe('rough');
    // 1 km east-west at 20°N ≈ 2.3 s of sunrise (4 min per degree of longitude)
    expect(sunriseShiftSeconds(1000, 20)!).toBeGreaterThan(2.2);
    expect(sunriseShiftSeconds(1000, 20)!).toBeLessThan(2.4);
    expect(sunriseShiftSeconds(20, 20)!).toBeLessThan(1);
    expect(sunriseShiftSeconds(null, 20)).toBeNull();
  });

  it('has a clear title and help for every failure in or / hi / en (no new emoji)', () => {
    const reasons: GpsFailReason[] = ['denied', 'unavailable', 'timeout', 'unsupported', 'insecure'];
    for (const r of reasons) {
      for (const lang of ['or', 'hi', 'en'] as const) {
        expect(GPS_FAIL_TEXT[r].title[lang].length).toBeGreaterThan(5);
        expect(GPS_FAIL_TEXT[r].help[lang].length).toBeGreaterThan(10);
        expect(GPS_FAIL_TEXT[r].help[lang]).not.toMatch(/\p{Extended_Pictographic}/u);
      }
    }
  });

  it('requestMobileGPSLocation never reports a failure as success and never saves by itself', async () => {
    const ok = await requestMobileGPSLocation({ geo: fakeGeo([{ ok: [20.2961, 85.8245, 30] }]).geo, secure: true });
    expect(ok.success).toBe(true);
    expect(ok.isExactGps).toBe(true);
    expect(ok.accuracyM).toBe(30);
    expect(Object.keys(store)).toHaveLength(0);

    const saved = ALL_30_ODISHA_DISTRICTS.find((d) => d.id === 'sambalpur')!;
    saveUserLocation(saved);
    const fail = await requestMobileGPSLocation({ geo: fakeGeo([{ err: 1 }]).geo, secure: true });
    expect(fail.success).toBe(false);
    expect(fail.reason).toBe('denied');
    expect(fail.location.id).toBe('sambalpur');
    expect(fail.message.hi).toContain('अनुमति');
    expect(fail.message.en).toContain('Sambalpur');
  });

  it('formats accuracy and distance in the reader\'s digits', () => {
    expect(localDigits(25, 'or')).toBe('୨୫');
    expect(localDigits(25, 'hi')).toBe('२५');
    expect(formatAccuracy(18, 'en')).toBe('±18 m');
    expect(formatAccuracy(1500, 'hi')).toBe('±१.५ कि.मी.');
    expect(formatDistanceKm(3.24, 'en')).toBe('3.2 km');
    expect(formatDistanceKm(42.6, 'or')).toBe('୪୩ କି.ମି.');
  });

  it('GPS card shows each step: button, finding, found (confirm), and why it failed', () => {
    const noop = () => {};
    for (const lang of ['or', 'hi', 'en'] as const) {
      const idle = renderToStaticMarkup(<LocationGpsCard language={lang} state={{ phase: 'idle' }} onStart={noop} onCancel={noop} onConfirm={noop} />);
      expect(idle).toContain('location-gps-btn');
      const busy = renderToStaticMarkup(<LocationGpsCard language={lang} state={{ phase: 'locating' }} onStart={noop} onCancel={noop} onConfirm={noop} />);
      expect(busy).toContain('role="status"');
      const failed = renderToStaticMarkup(
        <LocationGpsCard language={lang} state={{ phase: 'failed', reason: 'unavailable' }} onStart={noop} onCancel={noop} onConfirm={noop} />
      );
      expect(failed).toContain('role="alert"');
      expect(failed).toContain(GPS_FAIL_TEXT.unavailable.title[lang]);
    }

    const result: LocateSuccess = {
      ok: true,
      fix: { lat: 19.8135, lon: 85.8312, accuracyM: 12, at: 1 },
      place: {
        id: 'puri',
        name: { en: 'Puri', hi: 'पुरी', or: 'ପୁରୀ' },
        district: { en: 'Puri', hi: 'पुरी', or: 'ପୁରୀ' },
        state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' },
        latitude: 19.8135,
        longitude: 85.8312,
        timezone: 5.5,
        pincode: '752001',
      },
      distanceKm: 0.2,
      location: ALL_30_ODISHA_DISTRICTS[0],
    };
    const found = renderToStaticMarkup(
      <LocationGpsCard language="hi" state={{ phase: 'found', result }} onStart={noop} onCancel={noop} onConfirm={noop} />
    );
    expect(found).toContain('location-gps-found');
    expect(found).toContain('location-gps-confirm');
    expect(found).toContain('पुरी');
    expect(found).toContain('±१२ मी.');
    expect(found).toContain('PIN 752001');
    expect(found).toContain('हाँ, यही जगह रखें');
  });

  it('place picker offers GPS by default, keeps search + all 36 states, and uses theme colours', () => {
    const base = {
      open: true,
      language: 'hi' as const,
      currentLocation: ALL_30_ODISHA_DISTRICTS[0],
      onSelectLocation: () => {},
      onClose: () => {},
    };
    const html = renderToStaticMarkup(<AllIndiaLocationPickerModal {...base} />);
    expect(html).toContain('location-gps-btn');
    expect(html).toContain('location-modal-search-input');
    expect(html).toContain('modal-states-list');
    expect(html).toContain('modal-apply-state-btn');
    expect(html).toContain('GeoNames (CC BY 4.0)');
    expect(html).not.toMatch(/bg-\[#|text-\[1\dpx\]|text-\[9|text-\[10/);
    expect((html.match(/<option /g) || []).length).toBe(36);
    expect(renderToStaticMarkup(<AllIndiaLocationPickerModal {...base} allowGps={false} />)).not.toContain('location-gps-btn');
  });

  it('pages save a GPS place only after the user confirms it in the picker', () => {
    const header = SRC('components/layout/Header.tsx');
    const settings = SRC('components/settings/SettingsSheet.tsx');
    const first = SRC('components/onboarding/FirstLaunchSetup.tsx');
    for (const src of [header, settings, first]) {
      expect(src).not.toContain('requestMobileGPSLocation');
      expect(src).not.toContain('onDetectGPS');
    }
    expect(settings).toContain('startWithGps={pickerGps}');
    expect(first).toContain('startWithGps={pickerGps}');
    const service = SRC('core/geo/mobileLocationService.ts');
    const fn = service.slice(service.indexOf('export async function requestMobileGPSLocation'));
    expect(fn).not.toContain('saveUserLocation(');
  });
});
