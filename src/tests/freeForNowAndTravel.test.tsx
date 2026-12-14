// Owner, 14 Dec 2026: every paid feature free and all ads off for now (one switch
// each, freeForNow.ts), and the phone's real location found for free (GPS + the
// offline place list), with a quiet "you are somewhere else" check.
import fs from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { APP_ALL_FREE, ADS_OFF, isAppAllFree, areAdsOff, setFreeForNowForTests } from '../core/commerce/freeForNow';
import { entitlementService } from '../core/commerce/entitlementService';
import { showNativeRewardedAdAsync } from '../core/commerce/adManager';
import { refineFix, type GeolocationLike } from '../core/geo/deviceLocation';
import { TRAVEL_MIN_KM, checkForTravel, dismissTravel, travelDistanceToOffer } from '../core/geo/travelCheck';

const read = (p: string) => fs.readFileSync(path.resolve(process.cwd(), p), 'utf8');

function memStore() {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
}
const fixAt = (lat: number, lon: number, accuracy = 20): GeolocationLike => ({
  getCurrentPosition: (ok) => ok({ coords: { latitude: lat, longitude: lon, accuracy }, timestamp: 1 }),
});
const BHUBANESWAR = { id: 'in_bhubaneswar', nameOr: 'ଭୁବନେଶ୍ୱର', nameHi: 'भुवनेश्वर', nameEn: 'Bhubaneswar', lat: 20.2961, lon: 85.8245 } as never;

describe('Free for now: one switch for paid features, one for ads', () => {
  afterEach(() => setFreeForNowForTests({}));

  it('both switches are on in the app and start off in tests', () => {
    expect(APP_ALL_FREE).toBe(true);
    expect(ADS_OFF).toBe(true);
    expect(isAppAllFree()).toBe(false);
    expect(areAdsOff()).toBe(false);
  });

  it('all free opens every PRO / Acharya gate and the biggest family vault', () => {
    setFreeForNowForTests({ allFree: true });
    expect(entitlementService.isProOrHigher()).toBe(true);
    expect(entitlementService.isAcharya()).toBe(true);
    expect(entitlementService.getVaultLimit()).toBe(500);
    setFreeForNowForTests({});
    expect(entitlementService.getVaultLimit()).toBe(1);
  });

  it('ads off: no ad shows and a "watch an ad" unlock is given at once', async () => {
    setFreeForNowForTests({ adsOff: true });
    expect(entitlementService.isAdFree()).toBe(true);
    await expect(showNativeRewardedAdAsync('test')).resolves.toEqual({ rewarded: true, usedNative: false });
  });

  it('the Android app reads the same ads switch (no ad SDK start, no preload)', () => {
    const java = read('setup_android.cjs');
    expect(java).toMatch(/ADS_OFF_JAVA/);
    expect(java).toMatch(/if \(!ADS_OFF\)/);
    // the APK build fix: the stream class is named in full
    expect(java).toContain('java.io.OutputStream out');
    expect(java).toContain('AndroidLocationBridge');
  });
});

describe('Real location for free: sharper GPS and the travel check', () => {
  it('a rough first fix is sharpened while the phone gets a better one', async () => {
    let cb: ((p: { coords: { latitude: number; longitude: number; accuracy: number } }) => void) | null = null;
    const geo: GeolocationLike = {
      getCurrentPosition: () => undefined,
      watchPosition: (ok) => {
        cb = ok as never;
        return 7;
      },
      clearWatch: () => undefined,
    };
    const wait = refineFix(geo, { lat: 20, lon: 85, accuracyM: 900, at: 0 }, 2000);
    cb!({ coords: { latitude: 20.3, longitude: 85.8, accuracy: 300 } });
    cb!({ coords: { latitude: 20.2961, longitude: 85.8245, accuracy: 12 } });
    const best = await wait;
    expect(best.accuracyM).toBe(12);
    expect(best.lat).toBeCloseTo(20.2961, 4);
  });

  it(`offers a switch only beyond ${TRAVEL_MIN_KM} km`, () => {
    expect(travelDistanceToOffer(BHUBANESWAR, { lat: 20.3, lon: 85.83 })).toBeNull();
    expect(travelDistanceToOffer(BHUBANESWAR, { lat: 19.81, lon: 85.83 })).toBeGreaterThan(50); // Puri
  });

  it('checks quietly only with permission, at most every 6 hours, and respects a "No"', async () => {
    const store = memStore();
    const env = { geo: fixAt(19.8135, 85.8312), secure: true }; // Puri
    expect(await checkForTravel({ saved: BHUBANESWAR, store, env, access: 'prompt', now: 1 })).toBeNull();
    const hit = await checkForTravel({ saved: BHUBANESWAR, store, env, access: 'granted', now: 1000 });
    expect(hit?.awayKm).toBeGreaterThan(TRAVEL_MIN_KM);
    expect(hit?.result.place.id).toBeTruthy();
    // within 6 hours: no new check
    expect(await checkForTravel({ saved: BHUBANESWAR, store, env, access: 'granted', now: 2000 })).toBeNull();
    dismissTravel(hit!.result.place.id, 3000, store);
    expect(await checkForTravel({ saved: BHUBANESWAR, store, env, access: 'granted', now: 3000, force: true })).toBeNull();
  });
});
