// ============================================================================
//  "Have you travelled?" — quiet check when the app opens
//  Only when the phone has ALREADY allowed location (never shows a permission prompt):
//  take a quick network position, match it offline to the nearest place and, when that
//  is more than TRAVEL_MIN_KM from the saved place, offer to switch. Nothing is saved
//  until the user taps "Yes". Checked at most once every TRAVEL_CHECK_EVERY_MS; a "No"
//  is remembered for that place for TRAVEL_DISMISS_MS. Free: phone GPS + offline data.
// ============================================================================

import type { OdishaCityLocation } from '../panjika/odia_calendar_engine';
import { calculateHaversineDistanceKm } from './mobileLocationService';
import { buildGpsCityLocation, getQuickFix, type DeviceEnv, type LocateSuccess } from './deviceLocation';
import { findNearestPanIndiaLocationAsync } from './indiaOfflineSearch';
import { getLocationAccess, type LocationAccess } from './locationAccess';

export const TRAVEL_MIN_KM = 25;
export const TRAVEL_CHECK_EVERY_MS = 6 * 3600 * 1000;
export const TRAVEL_DISMISS_MS = 7 * 24 * 3600 * 1000;
export const TRAVEL_STATE_KEY = 'divyajyoti_travel_check_v1';

export interface TravelSuggestion {
  /** Where the phone is now (ready to save). */
  result: LocateSuccess;
  /** Distance (km) from the saved place to the phone. */
  awayKm: number;
}

interface TravelState {
  lastCheckAt?: number;
  /** Place id the user said "No" to, and until when. */
  dismissedId?: string;
  dismissedUntil?: number;
}

type StoreLike = Pick<Storage, 'getItem' | 'setItem'>;

function defaultStore(): StoreLike | null {
  try {
    return typeof window !== 'undefined' && window.localStorage ? window.localStorage : null;
  } catch {
    return null;
  }
}

function readState(store: StoreLike | null): TravelState {
  try {
    const raw = store?.getItem(TRAVEL_STATE_KEY);
    return raw ? (JSON.parse(raw) as TravelState) : {};
  } catch {
    return {};
  }
}

function writeState(store: StoreLike | null, next: TravelState): void {
  try {
    store?.setItem(TRAVEL_STATE_KEY, JSON.stringify(next));
  } catch {
    /* ignore */
  }
}

/** Pure rule: is the phone far enough from the saved place to offer a switch? */
export function travelDistanceToOffer(
  saved: Pick<OdishaCityLocation, 'lat' | 'lon'> | null,
  here: { lat: number; lon: number },
  minKm = TRAVEL_MIN_KM
): number | null {
  if (!saved || !Number.isFinite(saved.lat) || !Number.isFinite(saved.lon)) return null;
  const km = calculateHaversineDistanceKm(saved.lat, saved.lon, here.lat, here.lon);
  return km > minKm ? km : null;
}

export interface TravelCheckOptions {
  saved: OdishaCityLocation | null;
  now?: number;
  store?: StoreLike | null;
  env?: DeviceEnv;
  /** Tests pass the permission state; the app reads it from the phone. */
  access?: LocationAccess;
  /** Ignore the once-every-6-hours limit (the app does not use this). */
  force?: boolean;
}

/** Runs the quiet check. Returns a suggestion or null; saves nothing. */
export async function checkForTravel(opts: TravelCheckOptions): Promise<TravelSuggestion | null> {
  const now = opts.now ?? Date.now();
  const store = opts.store === undefined ? defaultStore() : opts.store;
  if (!opts.saved) return null;
  const state = readState(store);
  if (!opts.force && state.lastCheckAt && now - state.lastCheckAt < TRAVEL_CHECK_EVERY_MS) return null;

  const access = opts.access ?? (await getLocationAccess());
  if (access !== 'granted' && access !== 'coarse') return null;

  writeState(store, { ...state, lastCheckAt: now });
  const res = await getQuickFix(opts.env);
  if (!res.ok) return null;

  const awayKm = travelDistanceToOffer(opts.saved, res.fix);
  if (awayKm == null) return null;

  const { place, distanceKm } = await findNearestPanIndiaLocationAsync(res.fix.lat, res.fix.lon);
  if (state.dismissedId === place.id && state.dismissedUntil && now < state.dismissedUntil) return null;

  return {
    awayKm,
    result: { ok: true, fix: res.fix, place, distanceKm, location: buildGpsCityLocation(res.fix, place) },
  };
}

/** The user said "No" to this place: do not offer it again for a week. */
export function dismissTravel(placeId: string, now = Date.now(), store: StoreLike | null = defaultStore()): void {
  const state = readState(store);
  writeState(store, { ...state, dismissedId: placeId, dismissedUntil: now + TRAVEL_DISMISS_MS });
}
