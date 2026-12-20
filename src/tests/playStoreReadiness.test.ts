import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect, beforeEach } from 'vitest';
import { executeCheckout, detectBillingChannel } from '../core/commerce/billingBridge';
import { getPlanBySku } from '../core/commerce/plans';
import { entitlementService } from '../core/commerce/entitlementService';

const ROOT = path.resolve(__dirname, '../..');

describe('Step 7: Google Play Store Production Readiness & API 36 Compliance', () => {
  beforeEach(() => {
    if (typeof window === 'undefined') {
      const map = new Map<string, string>();
      (globalThis as any).localStorage = {
        get length() { return map.size; },
        key: (i: number) => Array.from(map.keys())[i] ?? null,
        getItem: (k: string) => map.get(k) ?? null,
        setItem: (k: string, v: string) => map.set(k, String(v)),
        removeItem: (k: string) => map.delete(k),
        clear: () => map.clear(),
      };
      (globalThis as any).window = {
        localStorage: (globalThis as any).localStorage,
        setTimeout: globalThis.setTimeout.bind(globalThis),
        clearTimeout: globalThis.clearTimeout.bind(globalThis),
        dispatchEvent: () => true,
        location: { protocol: 'https:', hostname: 'appassets.androidplatform.net' },
      };
    }
  });

  it('ships complete Android mipmap launcher icons, Play Store 512x512 icon, PWA manifest & Privacy Policy', () => {
    const requiredFiles = [
      'store-listing/playstore-icon-512.png',
      'public/icon-512.png',
      'public/icon-192.png',
      'public/manifest.json',
      'public/privacy-policy.html',
      'android/app/src/main/res/mipmap-mdpi/ic_launcher.png',
      'android/app/src/main/res/mipmap-hdpi/ic_launcher.png',
      'android/app/src/main/res/mipmap-xhdpi/ic_launcher.png',
      'android/app/src/main/res/mipmap-xxhdpi/ic_launcher.png',
      'android/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png',
      'android/app/src/main/res/mipmap-xxxhdpi/ic_launcher_round.png',
      'android/app/src/main/res/mipmap-xxxhdpi/ic_launcher_foreground.png',
      'android/app/src/main/res/mipmap-anydpi-v26/ic_launcher.xml',
    ];
    for (const rel of requiredFiles) {
      const full = path.join(ROOT, rel);
      expect(fs.existsSync(full), `Missing required Play Store file: ${rel}`).toBe(true);
      expect(fs.statSync(full).size).toBeGreaterThan(100);
    }

    const policyHtml = fs.readFileSync(path.join(ROOT, 'public/privacy-policy.html'), 'utf8');
    expect(policyHtml).toContain('Google Play Billing');
    expect(policyHtml).toContain('Delete all data from this phone');
  });

  it('configures Android compileSdk 36, targetSdk 36, Play Billing 9, PrintManager, FileChooser & WebViewAssetLoader', () => {
    // Google Play takes a new app only with API 36 and Play Billing 8 or later (since 31 Aug 2026).
    const setup = fs.readFileSync(path.join(ROOT, 'setup_android.cjs'), 'utf8');
    expect(Number(setup.match(/compileSdk (\d+)/)![1])).toBeGreaterThanOrEqual(36);
    expect(Number(setup.match(/targetSdk (\d+)/)![1])).toBeGreaterThanOrEqual(36);
    expect(Number(setup.match(/billingclient:billing:(\d+)/)![1])).toBeGreaterThanOrEqual(8);
    expect(setup).toContain('androidx.webkit:webkit:1.12.1');
    // With API 36 Android no longer calls onBackPressed(), and the window lies under the system bars.
    expect(setup).toContain('registerOnBackInvokedCallback(');
    expect(setup).toContain('if (Build.VERSION.SDK_INT >= 36) listenForBack();');
    expect(setup).toContain('if (Build.VERSION.SDK_INT >= 35) keepClearOfSystemBars(root);');

    const manifest = fs.readFileSync(path.join(ROOT, 'android/app/src/main/AndroidManifest.xml'), 'utf8');
    expect(manifest).toContain('com.android.vending.BILLING');
    expect(manifest).toContain('android:usesCleartextTraffic="false"');

    const mainJava = fs.readFileSync(
      path.join(ROOT, 'android/app/src/main/java/in/divyajyoti/panchang/MainActivity.java'),
      'utf8'
    );
    expect(mainJava).toContain('WebViewAssetLoader');
    expect(mainJava).toContain('AndroidPlayBilling');
    expect(mainJava).toContain('AndroidPrintBridge');
    expect(mainJava).toContain('onShowFileChooser');
    expect(mainJava).not.toContain('setAllowUniversalAccessFromFileURLs(true)');
  });

  it('wires AndroidPlayBilling @JavascriptInterface bridge & complete local user data deletion', async () => {
    const win = (globalThis as any).window;
    delete win.DivyaJyotiPlayBilling;

    let capturedProduct = '';
    let capturedConsumable = false;
    win.AndroidPlayBilling = {
      purchaseProduct: (reqId: string, productId: string, _isSub: boolean, _uid: string, isConsumable: boolean) => {
        capturedProduct = productId;
        capturedConsumable = isConsumable;
        setTimeout(() => {
          win.__djOnPlayBillingResult?.(
            reqId,
            JSON.stringify({ success: true, orderId: 'GPA.3399-TEST-01', purchaseToken: 'tok_live_1' })
          );
        }, 5);
      },
      restorePurchases: (reqId: string) => {
        setTimeout(() => {
          win.__djOnPlayBillingResult?.(reqId, JSON.stringify({ productIds: ['dj_pro_annual'] }));
        }, 5);
      },
    };

    expect(detectBillingChannel('INR')).toBe('android_play_billing');
    const packPlan = getPlanBySku('calendar_print_personal_5')!;
    const res = await executeCheckout({
      plan: packPlan,
      currency: 'INR',
      userId: 'user_test_1',
    });
    expect(res.success).toBe(true);
    expect(res.channel).toBe('android_play_billing');
    expect(res.orderId).toBe('GPA.3399-TEST-01');
    expect(capturedProduct).toBe(packPlan.playProductId);
    expect(capturedConsumable).toBe(true);

    delete win.AndroidPlayBilling;
    delete win.DivyaJyotiPlayBilling;

    // Verify Play Store Data Deletion wipes divyajyoti_* keys cleanly
    win.localStorage.setItem('divyajyoti_custom_test_key', 'secret');
    entitlementService.applyVerifiedPlan('pro_annual', 'ORD-WIPE', 'sandbox_preview');
    expect(entitlementService.isAdFree()).toBe(true);
    entitlementService.deleteAllLocalUserData();
    expect(entitlementService.isAdFree()).toBe(false);
    expect(win.localStorage.getItem('divyajyoti_custom_test_key')).toBeNull();
  });
});
