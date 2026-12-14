import { areAdsOff } from './freeForNow';
import { entitlementService } from './entitlementService';
import './billingBridge';

export const LAUNCH_AD_DELAY_MS = 5000;
export const CALENDAR_AD_DELAY_MS = 5000;
export const INTERSTITIAL_COOLDOWN_MS = 180000; // 3-minute Google Play AdMob frequency cap cooldown
const SESSION_LAUNCH_AD_KEY = 'divyajyoti_launch_ad_shown_v1';
const SESSION_CALENDAR_AD_KEY = 'divyajyoti_calendar_ad_shown_v1';

let sessionLaunchAdDone = false;
let sessionCalendarAdDone = false;
let lastInterstitialShownAtMs = 0;
const pendingNativeCallbacks = new Map<string, (success: boolean, error?: string) => void>();

function ensureNativeDispatcher() {
  if (typeof window === 'undefined') return;
  if (!window.__djOnNativeAdResult) {
    window.__djOnNativeAdResult = (requestId: string, success: boolean, error?: string) => {
      const cb = pendingNativeCallbacks.get(requestId);
      if (cb) {
        pendingNativeCallbacks.delete(requestId);
        cb(success, error);
      }
    };
  }
}

export function hasShownSessionLaunchAd(): boolean {
  if (sessionLaunchAdDone) return true;
  if (typeof window !== 'undefined' && typeof sessionStorage !== 'undefined') {
    try {
      return sessionStorage.getItem(SESSION_LAUNCH_AD_KEY) === '1';
    } catch {
      /* ignore sessionStorage restriction */
    }
  }
  return false;
}

export function markSessionLaunchAdShown(): void {
  sessionLaunchAdDone = true;
  lastInterstitialShownAtMs = Date.now();
  if (typeof window !== 'undefined' && typeof sessionStorage !== 'undefined') {
    try {
      sessionStorage.setItem(SESSION_LAUNCH_AD_KEY, '1');
    } catch {
      /* ignore sessionStorage restriction */
    }
  }
}

export function resetSessionLaunchAdForTests(): void {
  sessionLaunchAdDone = false;
  lastInterstitialShownAtMs = 0;
  if (typeof window !== 'undefined' && typeof sessionStorage !== 'undefined') {
    try {
      sessionStorage.removeItem(SESSION_LAUNCH_AD_KEY);
    } catch {
      /* ignore */
    }
  }
}

export function shouldScheduleLaunchAd(): boolean {
  if (entitlementService.isAdFree()) return false;
  return !hasShownSessionLaunchAd();
}

export function hasShownCalendarSessionAd(): boolean {
  if (sessionCalendarAdDone) return true;
  if (typeof window !== 'undefined' && typeof sessionStorage !== 'undefined') {
    try {
      return sessionStorage.getItem(SESSION_CALENDAR_AD_KEY) === '1';
    } catch {
      /* ignore sessionStorage restriction */
    }
  }
  return false;
}

export function markCalendarSessionAdShown(): void {
  sessionCalendarAdDone = true;
  lastInterstitialShownAtMs = Date.now();
  if (typeof window !== 'undefined' && typeof sessionStorage !== 'undefined') {
    try {
      sessionStorage.setItem(SESSION_CALENDAR_AD_KEY, '1');
    } catch {
      /* ignore sessionStorage restriction */
    }
  }
}

export function resetCalendarSessionAdForTests(): void {
  sessionCalendarAdDone = false;
  lastInterstitialShownAtMs = 0;
  if (typeof window !== 'undefined' && typeof sessionStorage !== 'undefined') {
    try {
      sessionStorage.removeItem(SESSION_CALENDAR_AD_KEY);
    } catch {
      /* ignore */
    }
  }
}

export function shouldScheduleCalendarAd(): boolean {
  if (entitlementService.isAdFree()) return false;
  if (lastInterstitialShownAtMs > 0 && Date.now() - lastInterstitialShownAtMs < INTERSTITIAL_COOLDOWN_MS) {
    return false;
  }
  return !hasShownCalendarSessionAd();
}

export function hasNativeAndroidAds(): boolean {
  if (typeof window === 'undefined') return false;
  return Boolean(
    window.DivyaJyotiAds?.showLaunchAd ||
    window.AndroidAdBridge?.showLaunchAd
  );
}

function invokeAndroidBridgeCallback(
  invoker: (requestId: string) => void,
  timeoutMs: number
): Promise<{ success: boolean; error?: string }> {
  if (typeof window === 'undefined') {
    return Promise.resolve({ success: false, error: 'no_window' });
  }
  ensureNativeDispatcher();
  const requestId = `ad_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;

  return new Promise((resolve) => {
    let settled = false;
    const timer = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      pendingNativeCallbacks.delete(requestId);
      resolve({ success: false, error: 'native_timeout' });
    }, timeoutMs);

    pendingNativeCallbacks.set(requestId, (success, error) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      resolve({ success, error });
    });

    try {
      invoker(requestId);
    } catch (err) {
      if (!settled) {
        settled = true;
        window.clearTimeout(timer);
        pendingNativeCallbacks.delete(requestId);
        resolve({ success: false, error: err instanceof Error ? err.message : 'bridge_error' });
      }
    }
  });
}

/**
 * Triggers the once-per-app-session launch ad via native Google AdMob on Android APK,
 * or reports 'web_preview' when running in desktop/web browser so LaunchSessionAdModal renders cleanly.
 */
export async function showNativeLaunchAdAsync(
  timeoutMs = 15000
): Promise<{ shown: boolean; channel: 'native_admob' | 'web_preview' | 'skipped'; error?: string }> {
  if (entitlementService.isAdFree()) {
    return { shown: false, channel: 'skipped' };
  }
  if (typeof window === 'undefined') {
    return { shown: false, channel: 'web_preview' };
  }

  if (window.DivyaJyotiAds?.showLaunchAd) {
    try {
      const res = await window.DivyaJyotiAds.showLaunchAd();
      return { shown: Boolean(res?.shown), channel: 'native_admob', error: res?.error };
    } catch (err) {
      return {
        shown: false,
        channel: 'native_admob',
        error: err instanceof Error ? err.message : 'native_error',
      };
    }
  }

  if (window.AndroidAdBridge?.showLaunchAd) {
    const res = await invokeAndroidBridgeCallback(
      (reqId) => window.AndroidAdBridge!.showLaunchAd(reqId),
      timeoutMs
    );
    return { shown: res.success, channel: 'native_admob', error: res.error };
  }

  return { shown: false, channel: 'web_preview' };
}

/**
 * Triggers native Google AdMob Interstitial Ad (e.g. Vedic Calendar 5-sec session ad) when available.
 */
export async function showNativeInterstitialAdAsync(
  placement: string,
  timeoutMs = 15000
): Promise<{ shown: boolean; channel: 'native_admob' | 'web_preview' | 'skipped'; error?: string }> {
  if (entitlementService.isAdFree()) {
    return { shown: false, channel: 'skipped' };
  }
  if (typeof window === 'undefined') {
    return { shown: false, channel: 'web_preview' };
  }

  if (window.DivyaJyotiAds?.showInterstitialAd) {
    try {
      const res = await window.DivyaJyotiAds.showInterstitialAd(placement);
      return { shown: Boolean(res?.shown), channel: 'native_admob', error: res?.error };
    } catch (err) {
      return {
        shown: false,
        channel: 'native_admob',
        error: err instanceof Error ? err.message : 'interstitial_error',
      };
    }
  }

  if (window.AndroidAdBridge?.showInterstitialAd) {
    const res = await invokeAndroidBridgeCallback(
      (reqId) => window.AndroidAdBridge!.showInterstitialAd!(reqId, placement),
      timeoutMs
    );
    return { shown: res.success, channel: 'native_admob', error: res.error };
  }

  return { shown: false, channel: 'web_preview' };
}

/**
 * Triggers native Google AdMob Rewarded Video Ad when available (DivyaJyotiAds or AndroidAdBridge).
 */
export async function showNativeRewardedAdAsync(
  placement: string,
  timeoutMs = 60000
): Promise<{ rewarded: boolean; usedNative: boolean; error?: string }> {
  // Ads are switched off for now: no ad is shown and the reward is simply given.
  if (areAdsOff()) return { rewarded: true, usedNative: false };
  if (typeof window === 'undefined') {
    return { rewarded: false, usedNative: false };
  }

  if (window.DivyaJyotiAds?.showRewardedAd) {
    try {
      const res = await window.DivyaJyotiAds.showRewardedAd(placement);
      return { rewarded: Boolean(res?.rewarded), usedNative: true, error: res?.error };
    } catch (err) {
      return {
        rewarded: false,
        usedNative: true,
        error: err instanceof Error ? err.message : 'rewarded_error',
      };
    }
  }

  if (window.AndroidAdBridge?.showRewardedAd) {
    const res = await invokeAndroidBridgeCallback(
      (reqId) => window.AndroidAdBridge!.showRewardedAd(reqId, placement),
      timeoutMs
    );
    return { rewarded: res.success, usedNative: true, error: res.error };
  }

  return { rewarded: false, usedNative: false };
}
