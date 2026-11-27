import React from 'react';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { renderToStaticMarkup, renderToString } from 'react-dom/server';
import App from '../App';
import { I18nProvider } from '../localization/i18n';
import { LaunchSessionAdModal } from '../components/commerce/LaunchSessionAdModal';
import { entitlementService } from '../core/commerce/entitlementService';
import {
  LAUNCH_AD_DELAY_MS,
  hasShownSessionLaunchAd,
  markSessionLaunchAdShown,
  resetSessionLaunchAdForTests,
  shouldScheduleLaunchAd,
  showNativeLaunchAdAsync,
} from '../core/commerce/adManager';

function installMemoryStorages() {
  const mkStore = () => {
    const map = new Map<string, string>();
    return {
      get length() { return map.size; },
      clear() { map.clear(); },
      getItem(k: string) { return map.has(k) ? map.get(k)! : null; },
      key(i: number) { return Array.from(map.keys())[i] ?? null; },
      removeItem(k: string) { map.delete(k); },
      setItem(k: string, v: string) { map.set(k, String(v)); },
    } as Storage;
  };
  (globalThis as unknown as { localStorage: Storage }).localStorage = mkStore();
  (globalThis as unknown as { sessionStorage: Storage }).sessionStorage = mkStore();
}

describe('Front Page Panjika & 5-Second Cold-Launch Session Ad', () => {
  const origWindow = (globalThis as unknown as { window?: Window }).window;

  beforeEach(() => {
    installMemoryStorages();
    entitlementService.resetSandboxState();
    resetSessionLaunchAdForTests();
  });

  afterEach(() => {
    if (origWindow === undefined) {
      delete (globalThis as unknown as { window?: Window }).window;
    } else {
      (globalThis as unknown as { window?: Window }).window = origWindow;
    }
  });

  it('opens Panjika (ପାଞ୍ଜି / पंचांग) as default Front Page when no tab query or hash is provided', () => {
    localStorage.setItem('divyajyoti_lang', 'en');
    const html = renderToString(<App />);
    expect(html).toContain('Bhagavad Gita');
    expect(html).toContain('Kala Bela');
    expect(html).toContain('Vara Bela');
    expect(html).not.toContain('Monthly View');
  });

  it('configures exact 5-second delay and enforces once-per-app-session launch ad for Free users', () => {
    expect(LAUNCH_AD_DELAY_MS).toBe(5000);
    expect(entitlementService.isAdFree()).toBe(false);
    expect(hasShownSessionLaunchAd()).toBe(false);
    expect(shouldScheduleLaunchAd()).toBe(true);

    // Triggering launch ad marks the whole session done -> tab switches never repeat it
    markSessionLaunchAdShown();
    expect(hasShownSessionLaunchAd()).toBe(true);
    expect(shouldScheduleLaunchAd()).toBe(false);

    // Closing & reopening the app (fresh session) schedules 1 ad again
    resetSessionLaunchAdForTests();
    expect(hasShownSessionLaunchAd()).toBe(false);
    expect(shouldScheduleLaunchAd()).toBe(true);
  });

  it('never shows launch ad to PRO / Acharya Ad-Free users', async () => {
    entitlementService.applyVerifiedPlan('pro_annual', 'TEST-PRO-ADFREE', 'sandbox_preview');
    expect(entitlementService.isAdFree()).toBe(true);
    expect(shouldScheduleLaunchAd()).toBe(false);

    const res = await showNativeLaunchAdAsync();
    expect(res.shown).toBe(false);
    expect(res.channel).toBe('skipped');
  });

  it('dispatches AndroidAdBridge.showLaunchAd and handles offline/fallback without hanging', async () => {
    const mockWin: Record<string, unknown> = {
      setTimeout: globalThis.setTimeout.bind(globalThis),
      clearTimeout: globalThis.clearTimeout.bind(globalThis),
    };
    (globalThis as unknown as { window: Record<string, unknown> }).window = mockWin;

    mockWin.AndroidAdBridge = {
      isLaunchAdReady: () => true,
      showLaunchAd: (reqId: string) => {
        setTimeout(() => {
          const cb = mockWin.__djOnNativeAdResult as ((id: string, ok: boolean, err?: string) => void) | undefined;
          if (cb) cb(reqId, true, '');
        }, 10);
      },
      showRewardedAd: () => {},
    };

    const okRes = await showNativeLaunchAdAsync(1000);
    expect(okRes.channel).toBe('native_admob');
    expect(okRes.shown).toBe(true);

    // Offline / ad not cached yet -> resolves false cleanly without blocking UI
    mockWin.AndroidAdBridge = {
      isLaunchAdReady: () => false,
      showLaunchAd: (reqId: string) => {
        setTimeout(() => {
          const cb = mockWin.__djOnNativeAdResult as ((id: string, ok: boolean, err?: string) => void) | undefined;
          if (cb) cb(reqId, false, 'offline_or_not_ready');
        }, 10);
      },
      showRewardedAd: () => {},
    };

    const offlineRes = await showNativeLaunchAdAsync(1000);
    expect(offlineRes.channel).toBe('native_admob');
    expect(offlineRes.shown).toBe(false);
    expect(offlineRes.error).toBe('offline_or_not_ready');
  });

  it('keeps LaunchSessionAdModal SSR-safe across Odia, Hindi, and English', () => {
    for (const lang of ['or', 'hi', 'en'] as const) {
      localStorage.setItem('divyajyoti_lang', lang);
      const html = renderToStaticMarkup(
        <I18nProvider>
          <LaunchSessionAdModal open={true} onClose={() => {}} />
        </I18nProvider>
      );
      expect(html).toBe('');
    }
  });
});
