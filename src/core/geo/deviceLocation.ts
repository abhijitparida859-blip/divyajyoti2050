// ============================================================================
//  "Use my location" — the phone's own GPS, matched to a place 100% offline
//  1. The phone's GPS chip (helped by Wi-Fi / mobile towers when the phone allows)
//     gives latitude + longitude. This costs nothing and needs no paid map API.
//  2. That point is matched on the device against the app's own India database
//     (19,238 PIN post offices + 6,476 towns + world cities) to name the nearest place.
//  3. Panchang timings are calculated from the exact GPS point, not the town centre.
//  Nothing here saves the location: the user sees where they are and confirms first.
// ============================================================================

import type { OdishaCityLocation } from '../panjika/odia_calendar_engine';
import type { PlaceLocation } from '../jataka/odisha_geography_db';
import { findNearestPanIndiaLocationAsync } from './indiaOfflineSearch';
import { getLocationAccess, type LocationAccess } from './locationAccess';

type Tri = { or: string; hi: string; en: string };

/** Why a location request did not give a position. */
export type GpsFailReason = 'denied' | 'unavailable' | 'timeout' | 'unsupported' | 'insecure';

export interface DeviceFix {
  lat: number;
  lon: number;
  /** Radius (metres) the phone is 68% sure about; null when the phone does not say. */
  accuracyM: number | null;
  /** Time of the fix (ms since 1970). */
  at: number;
}

export type DeviceFixResult = { ok: true; fix: DeviceFix } | { ok: false; reason: GpsFailReason };

/** The part of `navigator.geolocation` this module uses (tests pass a fake). */
export interface GeolocationLike {
  getCurrentPosition(
    success: (pos: { coords: { latitude: number; longitude: number; accuracy?: number | null }; timestamp?: number }) => void,
    error?: (err: { code?: number } | null) => void,
    options?: PositionOptions
  ): void;
  /** Optional: used to sharpen a rough first fix for a few seconds. */
  watchPosition?(
    success: (pos: { coords: { latitude: number; longitude: number; accuracy?: number | null }; timestamp?: number }) => void,
    error?: (err: { code?: number } | null) => void,
    options?: PositionOptions
  ): number;
  clearWatch?(id: number): void;
}

/** After this long without a GPS answer, the quick network position is asked for alongside. */
export const QUICK_PARALLEL_AFTER_MS = 2500;

export interface DeviceEnv {
  /** Geolocation to use; `null` means the device has none. Defaults to `navigator.geolocation`. */
  geo?: GeolocationLike | null;
  /** False on plain-http pages, where browsers refuse to share location. */
  secure?: boolean;
  /** Permission state (tests); read from the phone / browser when left out. */
  access?: LocationAccess;
}

/** First try: real GPS (best for the Panchang), a fix up to 30 s old is fine. */
export const GPS_PRECISE_OPTIONS: PositionOptions = { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 };
/** Second try (no satellite lock indoors): network position, up to 10 min old. */
export const GPS_QUICK_OPTIONS: PositionOptions = { enableHighAccuracy: false, timeout: 8000, maximumAge: 600000 };

/** A first fix rougher than this (metres) is sharpened by watching the GPS for a few seconds. */
export const REFINE_ABOVE_M = 50;
/** Stop sharpening once the phone is this sure (metres). */
export const REFINE_GOOD_M = 25;
/** Longest time spent sharpening a fix. */
export const REFINE_WINDOW_MS = 6000;

/** Maps a GeolocationPositionError code to a reason the user can act on. */
export function classifyGeoError(err: { code?: number } | null | undefined): GpsFailReason {
  if (err && err.code === 1) return 'denied';
  if (err && err.code === 3) return 'timeout';
  return 'unavailable';
}

function readEnv(env?: DeviceEnv): { geo: GeolocationLike | null; secure: boolean } {
  const geo =
    env && 'geo' in env
      ? env.geo ?? null
      : typeof navigator !== 'undefined' && navigator.geolocation
      ? (navigator.geolocation as unknown as GeolocationLike)
      : null;
  const secure =
    env && typeof env.secure === 'boolean'
      ? env.secure
      : typeof window !== 'undefined' && typeof window.isSecureContext === 'boolean'
      ? window.isSecureContext
      : true;
  return { geo, secure };
}

function attempt(geo: GeolocationLike, options: PositionOptions): Promise<DeviceFixResult> {
  return new Promise((resolve) => {
    let done = false;
    // Some WebViews never call back at all; never leave the user waiting forever.
    const timer = setTimeout(() => finish({ ok: false, reason: 'timeout' }), (options.timeout ?? 10000) + 1500);
    function finish(r: DeviceFixResult) {
      if (done) return;
      done = true;
      clearTimeout(timer);
      resolve(r);
    }
    try {
      geo.getCurrentPosition(
        (pos) => {
          const { latitude, longitude, accuracy } = pos.coords;
          if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
            finish({ ok: false, reason: 'unavailable' });
            return;
          }
          finish({
            ok: true,
            fix: {
              lat: latitude,
              lon: longitude,
              accuracyM: typeof accuracy === 'number' && Number.isFinite(accuracy) && accuracy > 0 ? accuracy : null,
              at: pos.timestamp || Date.now(),
            },
          });
        },
        (err) => finish({ ok: false, reason: classifyGeoError(err) }),
        options
      );
    } catch {
      finish({ ok: false, reason: 'unavailable' });
    }
  });
}

/**
 * The first GPS answer is often the rough network position (hundreds of metres). While the
 * satellites lock on, the phone keeps sending better fixes: watch them for a few seconds and
 * keep the sharpest one. Ends early once the fix is good enough. Never worse than `first`.
 */
export function refineFix(geo: GeolocationLike, first: DeviceFix, windowMs = REFINE_WINDOW_MS): Promise<DeviceFix> {
  if (!geo.watchPosition || !geo.clearWatch) return Promise.resolve(first);
  if (first.accuracyM != null && first.accuracyM <= REFINE_ABOVE_M) return Promise.resolve(first);
  return new Promise((resolve) => {
    let best = first;
    let done = false;
    let id: number | null = null;
    const stop = () => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      if (id != null) {
        try {
          geo.clearWatch!(id);
        } catch {
          /* ignore */
        }
      }
      resolve(best);
    };
    const timer = setTimeout(stop, windowMs);
    try {
      id = geo.watchPosition!(
        (pos) => {
          const { latitude, longitude, accuracy } = pos.coords;
          if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return;
          const acc = typeof accuracy === 'number' && Number.isFinite(accuracy) && accuracy > 0 ? accuracy : null;
          if (acc == null) return;
          if (best.accuracyM == null || acc < best.accuracyM) {
            best = { lat: latitude, lon: longitude, accuracyM: acc, at: pos.timestamp || Date.now() };
          }
          if (acc <= REFINE_GOOD_M) stop();
        },
        () => stop(),
        { enableHighAccuracy: true, timeout: windowMs, maximumAge: 0 }
      );
      if (done && id != null) geo.clearWatch!(id);
    } catch {
      stop();
    }
  });
}

/**
 * Quick, quiet position (network / last known, up to 10 min old) without waiting for the
 * satellites: enough to notice that the user is in another town. Never throws.
 */
export async function getQuickFix(env?: DeviceEnv): Promise<DeviceFixResult> {
  const { geo, secure } = readEnv(env);
  if (!geo) return { ok: false, reason: secure ? 'unsupported' : 'insecure' };
  const res = await attempt(geo, GPS_QUICK_OPTIONS);
  if (!res.ok && res.reason === 'denied' && !secure) return { ok: false, reason: 'insecure' };
  return res;
}

/**
 * Asks the phone for its position: precise GPS first, then the quicker network
 * position if the satellites are not reachable (indoors). Never throws.
 */
export async function getDeviceFix(env?: DeviceEnv): Promise<DeviceFixResult> {
  const { geo, secure } = readEnv(env);
  if (!geo) return { ok: false, reason: secure ? 'unsupported' : 'insecure' };

  // Indoors the satellites may never answer; waiting 12 s for them before even asking for the
  // network position made the user wait ~22 s. Once the permission is surely granted (so no
  // second permission prompt can appear), the quick network fix is asked for alongside.
  let quickTimer: ReturnType<typeof setTimeout> | null = null;
  let quickEarly: Promise<DeviceFixResult> | null = null;
  const precise = attempt(geo, GPS_PRECISE_OPTIONS);
  quickTimer = setTimeout(() => {
    quickTimer = null;
    quickEarly = (env?.access ? Promise.resolve(env.access) : getLocationAccess().catch(() => 'unknown' as const)).then((a) =>
      a === 'granted' || a === 'coarse' ? attempt(geo, GPS_QUICK_OPTIONS) : { ok: false, reason: 'unavailable' as const }
    );
  }, QUICK_PARALLEL_AFTER_MS);
  const first = await precise;
  if (quickTimer) clearTimeout(quickTimer);
  if (first.ok) return { ok: true, fix: await refineFix(geo, first.fix) };
  if (first.reason === 'denied') return { ok: false, reason: secure ? 'denied' : 'insecure' };

  let second: DeviceFixResult = quickEarly ? await (quickEarly as Promise<DeviceFixResult>) : { ok: false, reason: 'unavailable' };
  if (!second.ok) second = await attempt(geo, GPS_QUICK_OPTIONS);
  if (second.ok) return { ok: true, fix: await refineFix(geo, second.fix) };
  if (second.reason === 'denied') return { ok: false, reason: secure ? 'denied' : 'insecure' };
  return { ok: false, reason: first.reason === 'timeout' || second.reason === 'timeout' ? 'timeout' : second.reason };
}

const round4 = (v: number) => Math.round(v * 10000) / 10000;
const firstPart = (s: string | undefined) => (s || '').split(' (')[0].trim();

/** The location saved for a GPS fix: nearest place's name, but the exact GPS point. */
export function buildGpsCityLocation(fix: { lat: number; lon: number }, place: PlaceLocation): OdishaCityLocation {
  const label = (lang: 'or' | 'hi' | 'en') => {
    const base = firstPart(place.name[lang]) || firstPart(place.name.en);
    const district = firstPart(place.district?.[lang]);
    return district && district.toLowerCase() !== base.toLowerCase() ? `${base} (${district})` : base;
  };
  return {
    id: `gps_live_${Math.round(fix.lat * 10000)}_${Math.round(fix.lon * 10000)}`,
    nameOr: label('or'),
    nameHi: label('hi'),
    nameEn: label('en'),
    lat: round4(fix.lat),
    lon: round4(fix.lon),
    districtOr: firstPart(place.district?.or) || place.state.or,
    stateEn: place.state.en,
  };
}

export interface LocateSuccess {
  ok: true;
  fix: DeviceFix;
  /** Nearest named place in the offline database. */
  place: PlaceLocation;
  /** Distance (km) from the GPS point to that place's centre. */
  distanceKm: number;
  /** Ready to save: the place's name with the exact GPS coordinates. */
  location: OdishaCityLocation;
  /** Big town or city the point lies in (e.g. Bhubaneswar for a point at Patia). */
  town?: { en: string; hi: string; or: string };
  /** Other villages / post offices close by, nearest first (to correct the name with one tap). */
  nearby?: { place: PlaceLocation; distanceKm: number }[];
  /** The point is outside India: the Panchang clock still shows IST. */
  outsideIndia?: boolean;
}

export type LocateResult = LocateSuccess | { ok: false; reason: GpsFailReason };

/** GPS fix + offline nearest-place match. Saves nothing. */
export async function locateMe(env?: DeviceEnv): Promise<LocateResult> {
  const res = await getDeviceFix(env);
  if (!res.ok) return res;
  const near = await findNearestPanIndiaLocationAsync(res.fix.lat, res.fix.lon);
  return {
    ok: true,
    fix: res.fix,
    place: near.place,
    distanceKm: near.distanceKm,
    location: buildGpsCityLocation(res.fix, near.place),
    town: near.town,
    nearby: near.nearby,
    outsideIndia: near.outsideIndia,
  };
}

/** How sure the phone is about the position. */
export type AccuracyGrade = 'exact' | 'good' | 'rough';

export function gradeAccuracy(accuracyM: number | null): AccuracyGrade {
  if (accuracyM == null) return 'rough';
  if (accuracyM <= 100) return 'exact';
  if (accuracyM <= 2000) return 'good';
  return 'rough';
}

/**
 * Rough effect (seconds) of a position error on sunrise / sunset: an east-west
 * shift of one degree of longitude moves local sunrise by 4 minutes.
 */
export function sunriseShiftSeconds(accuracyM: number | null, lat: number): number | null {
  if (accuracyM == null) return null;
  const kmPerDegLon = 111.32 * Math.max(0.05, Math.cos((lat * Math.PI) / 180));
  return ((accuracyM / 1000) / kmPerDegLon) * 240;
}

/**
 * "Permission refused" help for a web browser (Vercel / phone browser): the browser, not the
 * phone's app list, keeps the site's location permission, so "Settings → Apps → DivyaJyoti"
 * would send the user to the wrong place.
 */
export const GPS_BROWSER_DENIED_HELP: Tri = {
  or: 'ବ୍ରାଉଜର୍‌ର ଠିକଣା ଧାଡ଼ିରେ ଥିବା ତାଲା ଚିହ୍ନ ଦବାନ୍ତୁ → Permissions / Site settings → Location → "Allow" ବାଛନ୍ତୁ, ପେଜ୍ ପୁଣି ଖୋଲି ଦବାନ୍ତୁ। କିମ୍ବା ତଳୁ ନିଜ ସହର / PIN ବାଛନ୍ତୁ।',
  hi: 'ब्राउज़र की पता-पट्टी में ताले के निशान पर दबाएँ → Permissions / Site settings → Location → "Allow" चुनें, पेज दोबारा खोलकर फिर दबाएँ। या नीचे से अपना शहर / पिनकोड चुनें।',
  en: 'Tap the lock icon in the browser address bar → Permissions / Site settings → Location → Allow, reload the page and try again. Or pick your city / PIN below.',
};

/** True inside the DivyaJyoti Android app (its WebView exposes the location bridge). */
export function isInAndroidApp(): boolean {
  return typeof window !== 'undefined' && Boolean((window as Window & { AndroidLocationBridge?: unknown }).AndroidLocationBridge);
}

/** What-to-do text for a failure, fitted to where the app runs (Android app or a web browser). */
export function gpsFailHelp(reason: GpsFailReason, inAndroidApp: boolean = isInAndroidApp()): Tri {
  if (reason === 'denied' && !inAndroidApp) return GPS_BROWSER_DENIED_HELP;
  return GPS_FAIL_TEXT[reason].help;
}

/** Title + what-to-do text for each failure, in all three languages. */
export const GPS_FAIL_TEXT: Record<GpsFailReason, { title: Tri; help: Tri }> = {
  denied: {
    title: {
      or: 'ଲୋକେସନ୍ ଅନୁମତି ମିଳିଲା ନାହିଁ',
      hi: 'लोकेशन की अनुमति नहीं मिली',
      en: 'Location permission is off',
    },
    help: {
      or: 'ଫୋନ୍ Settings → Apps → DivyaJyoti → Permissions → Location → "Allow" ବାଛନ୍ତୁ, ତାପରେ ପୁଣି ଦବାନ୍ତୁ। କିମ୍ବା ତଳୁ ନିଜ ସହର / PIN ବାଛନ୍ତୁ।',
      hi: 'फ़ोन की Settings → Apps → DivyaJyoti → Permissions → Location → "Allow" चुनें, फिर दोबारा दबाएँ। या नीचे से अपना शहर / पिनकोड चुनें।',
      en: 'Open phone Settings → Apps → DivyaJyoti → Permissions → Location → Allow, then try again. Or pick your city / PIN below.',
    },
  },
  unavailable: {
    title: {
      or: 'ଫୋନ୍‌ର ଲୋକେସନ୍ (GPS) ବନ୍ଦ ଅଛି',
      hi: 'फ़ोन की लोकेशन (GPS) बंद है',
      en: 'Phone location (GPS) is off',
    },
    help: {
      or: 'ସ୍କ୍ରିନ୍‌ର ଉପରୁ ତଳକୁ ସ୍ୱାଇପ୍ କରି "Location" ଚାଲୁ କରନ୍ତୁ, ତାପରେ ପୁଣି ଦବାନ୍ତୁ।',
      hi: 'स्क्रीन के ऊपर से नीचे स्वाइप करके "Location" चालू करें, फिर दोबारा दबाएँ।',
      en: 'Swipe down from the top of the screen and turn on "Location", then try again.',
    },
  },
  timeout: {
    title: {
      or: 'GPS ସିଗ୍ନାଲ୍ ମିଳିଲା ନାହିଁ',
      hi: 'GPS सिग्नल नहीं मिला',
      en: 'No GPS signal yet',
    },
    help: {
      or: 'ଝରକା କିମ୍ବା ଖୋଲା ଜାଗା ପାଖକୁ ଯାଇ ପୁଣି ଚେଷ୍ଟା କରନ୍ତୁ। କିମ୍ବା ତଳୁ ସହର ବାଛନ୍ତୁ।',
      hi: 'खिड़की या खुली जगह के पास जाकर दोबारा कोशिश करें। या नीचे से शहर चुनें।',
      en: 'Move near a window or outdoors and try again. Or pick your city below.',
    },
  },
  unsupported: {
    title: {
      or: 'ଏହି ଫୋନ୍ / ବ୍ରାଉଜର୍‌ରେ GPS ନାହିଁ',
      hi: 'इस फ़ोन / ब्राउज़र में GPS नहीं है',
      en: "Location isn't available on this device",
    },
    help: {
      or: 'ତଳୁ ନିଜ ରାଜ୍ୟ, ଜିଲ୍ଲା କିମ୍ବା PIN ବାଛନ୍ତୁ।',
      hi: 'नीचे से अपना राज्य, ज़िला या पिनकोड चुनें।',
      en: 'Pick your state, district or PIN code below.',
    },
  },
  insecure: {
    title: {
      or: 'ଏହି ପେଜ୍ ଲୋକେସନ୍ ମାଗିପାରିବ ନାହିଁ',
      hi: 'यह पेज लोकेशन नहीं माँग सकता',
      en: "This page can't ask for location",
    },
    help: {
      or: 'ବ୍ରାଉଜର୍ କେବଳ ସୁରକ୍ଷିତ (https) ପେଜ୍‌କୁ ଲୋକେସନ୍ ଦିଏ। ଆପ୍‌ରେ ଏହା ଠିକ୍ ଚାଲିବ — ଏବେ ତଳୁ ସହର ବାଛନ୍ତୁ।',
      hi: 'ब्राउज़र सिर्फ़ सुरक्षित (https) पेज को लोकेशन देता है। ऐप में यह ठीक चलेगा — अभी नीचे से शहर चुनें।',
      en: 'Browsers share location only with secure (https) pages. It works in the app — for now pick your city below.',
    },
  },
};
