import { CommercialPlan, CurrencyCode } from './plans';

export type BillingChannel =
  | 'android_play_billing'
  | 'web_razorpay'
  | 'web_stripe'
  | 'sandbox_preview';

export interface BillingCheckoutRequest {
  plan: CommercialPlan;
  currency: CurrencyCode;
  userId: string;
  userEmail?: string;
  userName?: string;
  profileKey?: string; // for sachet single-chart unlocks
}

export interface BillingCheckoutResult {
  success: boolean;
  channel: BillingChannel;
  orderId?: string;
  receiptToken?: string;
  message?: string;
  cancelled?: boolean;
}

// Native Android WebView Bridge contract (Google Play Billing v7, PrintManager & AdMob SDK)
declare global {
  interface Window {
    DivyaJyotiPlayBilling?: {
      purchaseProduct: (
        productId: string,
        isSubscription: boolean,
        obfuscatedAccountId: string,
        isConsumable?: boolean
      ) => Promise<{
        success: boolean;
        purchaseToken?: string;
        orderId?: string;
        cancelled?: boolean;
        error?: string;
      }>;
      restorePurchases: () => Promise<{ productIds: string[] }>;
    };
    AndroidPlayBilling?: {
      purchaseProduct: (
        requestId: string,
        productId: string,
        isSubscription: boolean,
        obfuscatedAccountId: string,
        isConsumable: boolean
      ) => void;
      restorePurchases: (requestId: string) => void;
    };
    AndroidPrintBridge?: {
      printCurrentPage: (jobName: string) => void;
    };
    __djOnPlayBillingResult?: (requestId: string, jsonPayload: string) => void;
    DivyaJyotiAds?: {
      showRewardedAd: (placement: string) => Promise<{ rewarded: boolean; error?: string }>;
      showLaunchAd?: () => Promise<{ shown: boolean; error?: string }>;
      showInterstitialAd?: (placement: string) => Promise<{ shown: boolean; error?: string }>;
      isAvailable?: () => boolean;
    };
    AndroidAdBridge?: {
      showLaunchAd: (requestId: string) => void;
      showInterstitialAd?: (requestId: string, placement: string) => void;
      showRewardedAd: (requestId: string, placement: string) => void;
      isLaunchAdReady?: () => boolean;
    };
    __djOnNativeAdResult?: (requestId: string, success: boolean, error?: string) => void;
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

const pendingBillingRequests = new Map<string, (payload: Record<string, unknown>) => void>();

function ensureNativeAndroidBridges(): void {
  if (typeof window === 'undefined') return;

  // 1. Wire Android Native PrintManager onto window.print() automatically inside APK WebView
  if (window.AndroidPrintBridge?.printCurrentPage) {
    const nativePrint = window.AndroidPrintBridge;
    const patchedFlag = '__djNativePrintPatched';
    if (!(window as unknown as Record<string, unknown>)[patchedFlag]) {
      (window as unknown as Record<string, unknown>)[patchedFlag] = true;
      window.print = () => {
        try {
          nativePrint.printCurrentPage(document.title || 'DivyaJyoti_Vedic_Document');
        } catch {
          /* ignore */
        }
      };
    }
  }

  // 2. Wire Android @JavascriptInterface Play Billing v7 into Promise-based DivyaJyotiPlayBilling
  if (!window.__djOnPlayBillingResult) {
    window.__djOnPlayBillingResult = (requestId: string, jsonPayload: string) => {
      const cb = pendingBillingRequests.get(requestId);
      if (!cb) return;
      pendingBillingRequests.delete(requestId);
      try {
        cb(JSON.parse(jsonPayload || '{}') as Record<string, unknown>);
      } catch {
        cb({ success: false, error: 'invalid_native_billing_json' });
      }
    };
  }

  if (window.AndroidPlayBilling && !window.DivyaJyotiPlayBilling) {
    const callNative = (
      invoker: (reqId: string) => void,
      timeoutMs = 120000
    ): Promise<Record<string, unknown>> =>
      new Promise((resolve) => {
        const reqId = `gp_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
        const timer = window.setTimeout(() => {
          pendingBillingRequests.delete(reqId);
          resolve({ success: false, error: 'billing_timeout' });
        }, timeoutMs);
        pendingBillingRequests.set(reqId, (data) => {
          window.clearTimeout(timer);
          resolve(data);
        });
        try {
          invoker(reqId);
        } catch (err) {
          window.clearTimeout(timer);
          pendingBillingRequests.delete(reqId);
          resolve({ success: false, error: err instanceof Error ? err.message : 'bridge_exception' });
        }
      });

    window.DivyaJyotiPlayBilling = {
      async purchaseProduct(productId, isSubscription, obfuscatedAccountId, isConsumable = false) {
        const res = await callNative((reqId) =>
          window.AndroidPlayBilling!.purchaseProduct(
            reqId,
            productId,
            isSubscription,
            obfuscatedAccountId || '',
            Boolean(isConsumable)
          )
        );
        return {
          success: Boolean(res.success),
          purchaseToken: typeof res.purchaseToken === 'string' ? res.purchaseToken : undefined,
          orderId: typeof res.orderId === 'string' ? res.orderId : undefined,
          cancelled: Boolean(res.cancelled),
          error: typeof res.error === 'string' ? res.error : undefined,
        };
      },
      async restorePurchases() {
        const res = await callNative((reqId) => window.AndroidPlayBilling!.restorePurchases(reqId), 20000);
        const rawList = Array.isArray(res.productIds) ? res.productIds : [];
        return { productIds: rawList.map((x) => String(x)) };
      },
    };
  }
}

if (typeof window !== 'undefined') {
  ensureNativeAndroidBridges();
}

export function isAndroidPlayRuntime(): boolean {
  if (typeof window === 'undefined') return false;
  ensureNativeAndroidBridges();
  if (window.DivyaJyotiPlayBilling || window.AndroidPlayBilling) return true;
  const ua = navigator.userAgent || '';
  return (
    /Android/i.test(ua) &&
    (window.location.protocol === 'file:' ||
      window.location.hostname === 'appassets.androidplatform.net' ||
      (window.location.hostname === 'localhost' && /wv\b/.test(ua)))
  );
}

export function detectBillingChannel(currency: CurrencyCode): BillingChannel {
  ensureNativeAndroidBridges();
  if (typeof window !== 'undefined' && window.DivyaJyotiPlayBilling) {
    return 'android_play_billing';
  }
  const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env || {};
  if (currency === 'INR' && env.VITE_RAZORPAY_KEY_ID && typeof window !== 'undefined' && window.Razorpay) {
    return 'web_razorpay';
  }
  if (currency === 'USD' && env.VITE_STRIPE_CHECKOUT_URL) {
    return 'web_stripe';
  }
  return 'sandbox_preview';
}

export function hasProductionBillingConfigured(): boolean {
  ensureNativeAndroidBridges();
  const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env || {};
  if (typeof window !== 'undefined' && window.DivyaJyotiPlayBilling) return true;
  return Boolean(env.VITE_RAZORPAY_KEY_ID || env.VITE_STRIPE_CHECKOUT_URL);
}

/** Said when this copy of the app has no way to take a payment. Nothing is opened then. */
export const PURCHASE_NOT_READY = {
  or: 'ଏଠାରେ ଏବେ କିଣିହେବ ନାହିଁ। କୌଣସି ଟଙ୍କା କଟିନାହିଁ।',
  hi: 'यहाँ अभी ख़रीद नहीं हो सकती। कोई पैसा नहीं कटा।',
  en: 'Buying is not possible here yet. No money was taken.',
} as const;

/**
 * Opening a paid item without paying is only for the developer's own machine and the tests.
 * A built app (website or APK) must never do it.
 */
export function testPurchasesAllowed(env: { DEV?: boolean; MODE?: string } = (import.meta as unknown as { env?: { DEV?: boolean; MODE?: string } }).env || {}): boolean {
  return env.DEV === true || env.MODE === 'test';
}

// Consumable SKUs can be purchased multiple times (5-print packs + per-chart / per-certificate PDFs)
export const CONSUMABLE_SKUS = new Set([
  'calendar_print_personal_5',
  'calendar_print_business_5',
  'kundali_pandit_print_5',
  'pdf_full_life',
  'pdf_year_365',
  'pdf_maha_199',
  'pdf_year_life_199',
  'pdf_three_299',
  'pdf_milan_3p',
  'kundali_short_pdf_29',
  'milan_love_cert_29',
  'muhurta_cert_19',
  'japa_cert_19',
  'dhyana_cert_19',
  'palm_cert_19',
  // Status Studio: the Shubh Pack can be bought again; Status VIP is renewed by buying it again
  // (each purchase adds its own 3 months, 6 months or year), so Play must consume them all.
  'status_pack_21',
  'status_vip_3m_101',
  'status_vip_6m_151',
  'status_vip_12m_251',
]);

/**
 * Policy-Compliant Checkout Dispatcher:
 * - Inside Play Store Android APK -> strictly Google Play Billing v7 (15% Small Dev Program, supports UPI/GPay/PhonePe/Cards)
 * - On Web -> Razorpay UPI (INR) or Stripe (USD) with backend verification
 * - No shop connected: only a developer's machine and the tests may go on; a built app refuses
 */
export async function executeCheckout(req: BillingCheckoutRequest, mayTest = testPurchasesAllowed()): Promise<BillingCheckoutResult> {
  ensureNativeAndroidBridges();
  const channel = detectBillingChannel(req.currency);
  const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env || {};

  // 1. Android Play Billing v7 (Mandatory for Play Store digital goods)
  if (channel === 'android_play_billing' && window.DivyaJyotiPlayBilling) {
    try {
      const isConsumable = CONSUMABLE_SKUS.has(req.plan.sku);
      const res = await window.DivyaJyotiPlayBilling.purchaseProduct(
        req.plan.playProductId,
        req.plan.isSubscription,
        req.userId,
        isConsumable
      );
      if (res.cancelled) {
        return { success: false, cancelled: true, channel };
      }
      if (!res.success) {
        return { success: false, channel, message: res.error || 'Google Play Billing failed' };
      }
      if (env.VITE_BILLING_VERIFY_URL && res.purchaseToken) {
        const verifyResp = await fetch(env.VITE_BILLING_VERIFY_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            provider: 'google_play',
            productId: req.plan.playProductId,
            sku: req.plan.sku,
            purchaseToken: res.purchaseToken,
            uid: req.userId,
            profileKey: req.profileKey,
          }),
        });
        if (!verifyResp.ok) {
          return { success: false, channel, message: 'Server receipt verification failed' };
        }
      }
      return {
        success: true,
        channel,
        orderId: res.orderId || `GP-${Date.now()}`,
        receiptToken: res.purchaseToken,
      };
    } catch (err) {
      return { success: false, channel, message: err instanceof Error ? err.message : 'Billing error' };
    }
  }

  // 2. Web Razorpay UPI / Cards (INR)
  if (channel === 'web_razorpay' && window.Razorpay && env.VITE_RAZORPAY_KEY_ID) {
    return new Promise((resolve) => {
      const rzp = new window.Razorpay!({
        key: env.VITE_RAZORPAY_KEY_ID,
        amount: Math.round(req.plan.priceInr * 100),
        currency: 'INR',
        name: 'DivyaJyoti Vedic Panchang',
        description: req.plan.title.en,
        prefill: {
          name: req.userName || '',
          email: req.userEmail || '',
        },
        theme: { color: '#f59e0b' },
        handler: async (response: { razorpay_payment_id?: string; razorpay_order_id?: string }) => {
          resolve({
            success: true,
            channel,
            orderId: response.razorpay_order_id || response.razorpay_payment_id || `RZP-${Date.now()}`,
            receiptToken: response.razorpay_payment_id,
          });
        },
        modal: {
          ondismiss: () => resolve({ success: false, cancelled: true, channel }),
        },
      });
      rzp.open();
    });
  }

  // 3. Web Stripe Checkout (USD / Global Diaspora)
  if (channel === 'web_stripe' && env.VITE_STRIPE_CHECKOUT_URL) {
    window.open(
      `${env.VITE_STRIPE_CHECKOUT_URL}?sku=${encodeURIComponent(req.plan.sku)}&uid=${encodeURIComponent(req.userId)}`,
      '_blank',
      'noopener,noreferrer'
    );
    return {
      success: false,
      channel,
      message: 'Complete payment in the opened Stripe Checkout tab.',
    };
  }

  // 4. No shop is connected. In a built app nothing opens; only a developer's machine may go on.
  if (!mayTest) {
    return { success: false, channel, message: PURCHASE_NOT_READY.en };
  }
  await new Promise((r) => setTimeout(r, 320));
  return {
    success: true,
    channel: 'sandbox_preview',
    orderId: `SBX-${req.plan.sku.toUpperCase()}-${Date.now().toString(36).toUpperCase()}`,
    message: 'Activated in local preview mode',
  };
}
