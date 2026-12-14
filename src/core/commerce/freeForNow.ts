/**
 * Two switches for the whole app while it is being redesigned (owner, 14 Dec 2026:
 * "sare paid feature ko free kardo … ads bhi abhi band karo", prices decided page by page later).
 *
 * APP_ALL_FREE = true: every paid or ad-gated feature is open to everyone. The entitlement
 * checks (`isProOrHigher`, `isAcharya`, the vault limit) answer "yes", so every gate in every
 * page opens, and price / PRO buttons are hidden. Nothing is written to the saved purchase
 * state, so setting it back to false brings every price and lock back exactly as before.
 *
 * ADS_OFF = true: no ad of any kind (banner strip, Calendar interstitial, launch ad, rewarded
 * ads). Where an ad used to unlock something, the thing simply opens. The Android app reads the
 * same value (`setup_android.cjs` writes it into MainActivity) and does not even load AdMob.
 *
 * In unit tests both switches start off, so the price rules keep their own tests; a test that
 * checks the free-for-now behaviour turns them on with `setFreeForNowForTests`.
 */
export const APP_ALL_FREE = true;
export const ADS_OFF = true;

const IN_TESTS = import.meta.env?.MODE === 'test';

let override: { allFree?: boolean; adsOff?: boolean } = IN_TESTS ? { allFree: false, adsOff: false } : {};

/** True while every paid feature is free for now. */
export function isAppAllFree(): boolean {
  return override.allFree ?? APP_ALL_FREE;
}

/** True while all ads are switched off. */
export function areAdsOff(): boolean {
  return override.adsOff ?? ADS_OFF;
}

/** Tests only: set the two switches (pass {} to go back to the test default, both off). */
export function setFreeForNowForTests(next: { allFree?: boolean; adsOff?: boolean }): void {
  override = { allFree: next.allFree ?? false, adsOff: next.adsOff ?? false };
}
