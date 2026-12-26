import { areAdsOff } from './freeForNow';
import { entitlementService } from './entitlementService';
import './billingBridge';

const SECOND_COUPLE_AD_KEY = 'divyajyoti_second_couple_ad_v1';
let secondCoupleAdDone = false;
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

/**
 * The only full-screen ad of the app (owner, 23 Dec 2026): once a session on the Marriage Match page, when a
 * second couple is started. Never for who has a pass, and never when the app opens.
 */
export async function showSecondCoupleAd(): Promise<void> {
  if (secondCoupleAdDone || entitlementService.isPageAdFree('milan')) return;
  try {
    if (sessionStorage.getItem(SECOND_COUPLE_AD_KEY) === '1') return;
    sessionStorage.setItem(SECOND_COUPLE_AD_KEY, '1');
  } catch {
    /* no session storage: the flag above is enough */
  }
  secondCoupleAdDone = true;
  await showNativeInterstitialAdAsync('milan_second_couple');
}

export function resetSecondCoupleAdForTests(): void {
  secondCoupleAdDone = false;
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
 * Shows a full-screen ad of Google in the Android app; a browser has none.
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
