// First-launch setup (language → state/city). Shown once, only when the user
// has never picked a location, so every page uses the same city from day one.
import { getSavedUserLocation } from '../geo/mobileLocationService';

export const FIRST_LAUNCH_SETUP_KEY = 'divyajyoti_setup_done_v1';

function getStore(): Storage | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) return window.localStorage;
    if (typeof localStorage !== 'undefined') return localStorage;
  } catch {
    /* storage blocked */
  }
  return null;
}

export function isFirstLaunchSetupDone(): boolean {
  return getStore()?.getItem(FIRST_LAUNCH_SETUP_KEY) === '1';
}

export function markFirstLaunchSetupDone(): void {
  try {
    getStore()?.setItem(FIRST_LAUNCH_SETUP_KEY, '1');
  } catch {
    /* ignore quota errors */
  }
}

/** Needed only on a real browser, when setup was never finished AND no city is saved. */
export function isFirstLaunchSetupNeeded(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  if (isFirstLaunchSetupDone()) return false;
  return getSavedUserLocation() === null;
}
