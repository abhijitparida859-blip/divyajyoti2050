import type { CommercialPlan, TrilingualText } from './plans';

export type BillingChannel = 'android_play_billing' | 'web_razorpay' | 'sandbox_preview';

export interface BillingCheckoutRequest {
  plan: CommercialPlan;
  /** A random name of this installation, made on the phone; it says nothing about the person. */
  userId: string;
  profileKey?: string; // the person of a book
}

export type PurchaseFailure = 'not_ready' | 'no_person' | 'pending' | 'connecting' | 'not_in_shop' | 'offline' | 'failed';

export interface BillingCheckoutResult {
  success: boolean;
  channel: BillingChannel;
  orderId?: string;
  receiptToken?: string;
  cancelled?: boolean;
  /** Why it did not work: PURCHASE_FAILED holds the words. */
  reason?: PurchaseFailure;
}

/** One purchase Google Play holds for this Google account. */
export interface PlayPurchase {
  productId: string;
  token: string;
  time: number;
  orderId?: string;
}

// Native Android WebView Bridge contract (Google Play Billing, PrintManager & AdMob SDK)
declare global {
  interface Window {
    DivyaJyotiPlayBilling?: {
      purchaseProduct: (
        productId: string,
        isSubscription: boolean,
        obfuscatedAccountId: string
      ) => Promise<{
        success: boolean;
        purchaseToken?: string;
        orderId?: string;
        cancelled?: boolean;
        error?: string;
      }>;
      /** null: Google Play could not be asked. */
      restorePurchases: () => Promise<PlayPurchase[] | null>;
      /** consume: may be bought again at once; else Play keeps it as owned. */
      finishPurchase: (token: string, consume: boolean) => Promise<boolean>;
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
      finishPurchase?: (requestId: string, purchaseToken: string, consume: boolean) => void;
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

/** Google Play always answers, also when the buyer closes it. A UPI payment in another app may take many minutes. */
const PAY_WAIT_MS = 45 * 60 * 1000;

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

  // 2. Wire Android @JavascriptInterface Play Billing into Promise-based DivyaJyotiPlayBilling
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
      async purchaseProduct(productId, isSubscription, obfuscatedAccountId) {
        const res = await callNative((reqId) =>
          window.AndroidPlayBilling!.purchaseProduct(
            reqId,
            productId,
            isSubscription,
            obfuscatedAccountId || '',
            false
          ),
          PAY_WAIT_MS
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
        if (!Array.isArray(res.purchases)) return null;
        return res.purchases
          .map((p: Record<string, unknown>) => ({ productId: String(p.productId || ''), token: String(p.token || ''), time: Number(p.time) || 0, orderId: p.orderId ? String(p.orderId) : undefined }))
          .filter((p: PlayPurchase) => p.productId && p.token);
      },
      async finishPurchase(token, consume) {
        if (!window.AndroidPlayBilling?.finishPurchase) return false;
        const res = await callNative((reqId) => window.AndroidPlayBilling!.finishPurchase!(reqId, token, consume), 20000);
        return Boolean(res.success);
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

type Env = Record<string, string | undefined>;
const appEnv = (): Env => (import.meta as unknown as { env?: Env }).env || {};

export function detectBillingChannel(): BillingChannel {
  ensureNativeAndroidBridges();
  if (typeof window !== 'undefined' && window.DivyaJyotiPlayBilling) return 'android_play_billing';
  if (appEnv().VITE_RAZORPAY_KEY_ID && typeof window !== 'undefined' && window.Razorpay) return 'web_razorpay';
  return 'sandbox_preview';
}

export function hasProductionBillingConfigured(): boolean {
  return detectBillingChannel() !== 'sandbox_preview' || Boolean(appEnv().VITE_RAZORPAY_KEY_ID);
}

/** Said when this copy of the app has no way to take a payment. Nothing is opened then. */
export const PURCHASE_NOT_READY = {
  or: 'ଏଠାରେ ଏବେ କିଣିହେବ ନାହିଁ। କୌଣସି ଟଙ୍କା କଟିନାହିଁ।',
  hi: 'यहाँ अभी ख़रीद नहीं हो सकती। कोई पैसा नहीं कटा।',
  en: 'Buying is not possible here yet. No money was taken.',
} as const;

/** What the user reads when a purchase did not go through. */
export const PURCHASE_FAILED: Record<PurchaseFailure, TrilingualText> = {
  not_ready: PURCHASE_NOT_READY,
  no_person: {
    or: 'ପ୍ରଥମେ କୁଣ୍ଡଳୀ ଖୋଲନ୍ତୁ, ପୁସ୍ତକ ସେଠାରୁ କିଣନ୍ତୁ। କୌଣସି ଟଙ୍କା କଟିନାହିଁ।',
    hi: 'पहले कुण्डली खोलें, किताब वहीं से ख़रीदें। कोई पैसा नहीं कटा।',
    en: 'Open the Kundali first and buy the book there. No money was taken.',
  },
  pending: {
    or: 'ପେମେଣ୍ଟ ଏପର୍ଯ୍ୟନ୍ତ ପୂରା ହୋଇନାହିଁ। ପୂରା ହେଲେ ଆପ୍ ଖୋଲିବା ମାତ୍ରେ ଆପେ ଆପେ ମିଳିଯିବ।',
    hi: 'भुगतान अभी पूरा नहीं हुआ है। पूरा होते ही, ऐप खोलने पर यह अपने आप मिल जाएगा।',
    en: 'The payment is not complete yet. Once it is, this opens by itself the next time you open the app.',
  },
  connecting: {
    or: 'Google Play ସହ ଯୋଡ଼ି ହେଉଛି। ଟିକେ ପରେ ପୁଣି ଦବାନ୍ତୁ।',
    hi: 'Google Play से जुड़ रहा है। थोड़ी देर में फिर दबाएँ।',
    en: 'Connecting to Google Play. Please tap again in a moment.',
  },
  not_in_shop: {
    or: 'ଏହା ଏବେ Google Play ରେ ମିଳୁନାହିଁ। କୌଣସି ଟଙ୍କା କଟିନାହିଁ।',
    hi: 'यह अभी Google Play पर नहीं मिल रहा। कोई पैसा नहीं कटा।',
    en: 'This is not on sale in Google Play right now. No money was taken.',
  },
  offline: {
    or: 'ଇଣ୍ଟରନେଟ୍ ନାହିଁ। ଯୋଡ଼ି ହେଲା ପରେ ପୁଣି ଚେଷ୍ଟା କରନ୍ତୁ।',
    hi: 'इंटरनेट नहीं है। जुड़ने के बाद फिर कोशिश करें।',
    en: 'There is no internet. Please try again when you are connected.',
  },
  failed: {
    or: 'କିଣା ହୋଇପାରିଲା ନାହିଁ। ପୁଣି ଚେଷ୍ଟା କରନ୍ତୁ।',
    hi: 'ख़रीद नहीं हो पाई। फिर कोशिश करें।',
    en: 'The purchase did not go through. Please try again.',
  },
};

/**
 * Opening a paid item without paying is only for the developer's own machine and the tests.
 * A built app (website or APK) must never do it.
 */
export function testPurchasesAllowed(env: { DEV?: boolean; MODE?: string } = (import.meta as unknown as { env?: { DEV?: boolean; MODE?: string } }).env || {}): boolean {
  return env.DEV === true || env.MODE === 'test';
}

const REASONS: Record<string, PurchaseFailure> = {
  purchase_pending: 'pending',
  // No answer is not a no: the money may have gone, so the person of the book is kept (entitlementService)
  billing_timeout: 'pending',
  billing_connecting: 'connecting',
  product_not_found: 'not_in_shop',
  no_network: 'offline',
};

/** What Google Play holds for this account; null when it cannot be asked (browser, no connection). */
export async function queryPlayPurchases(): Promise<PlayPurchase[] | null> {
  ensureNativeAndroidBridges();
  const play = typeof window !== 'undefined' ? window.DivyaJyotiPlayBilling : undefined;
  try {
    return play ? await play.restorePurchases() : null;
  } catch {
    return null;
  }
}

/** Tells Google Play that the buyer has the item. Play gives the money back when this never comes. */
export async function finishPurchase(token: string, consume: boolean): Promise<boolean> {
  const play = typeof window !== 'undefined' ? window.DivyaJyotiPlayBilling : undefined;
  try {
    return play ? await play.finishPurchase(token, consume) : false;
  } catch {
    return false;
  }
}

/** Set by entitlementService: is this Play purchase already given to the user on this phone? */
let tokenIsKnown: (token: string) => boolean = () => false;
export const setTokenCheck = (check: (token: string) => boolean): void => {
  tokenIsKnown = check;
};

/**
 * One way to pay for each place: Google Play inside the Android app, Razorpay on the web when its key is
 * set. Without a shop only a developer's machine and the tests may go on; a built app refuses.
 */
export async function executeCheckout(req: BillingCheckoutRequest, mayTest = testPurchasesAllowed()): Promise<BillingCheckoutResult> {
  const channel = detectBillingChannel();
  const env = appEnv();

  if (channel === 'android_play_billing' && window.DivyaJyotiPlayBilling) {
    const play = window.DivyaJyotiPlayBilling;
    const { playProductId, isSubscription } = req.plan;
    try {
      let res = await play.purchaseProduct(playProductId, isSubscription, req.userId);
      if (!res.success && res.error === 'already_owned') {
        const held = (await play.restorePurchases())?.find((p) => p.productId === playProductId);
        // Paid earlier but never given (the app was closed): it is this one, nobody pays twice
        if (held && !tokenIsKnown(held.token)) return { success: true, channel, orderId: held.orderId, receiptToken: held.token };
        // A running pass bought once more: the old one is handed back first
        if (held && (await play.finishPurchase(held.token, true))) res = await play.purchaseProduct(playProductId, isSubscription, req.userId);
      }
      if (res.cancelled) return { success: false, cancelled: true, channel };
      if (!res.success) return { success: false, channel, reason: REASONS[res.error || ''] ?? 'failed' };
      return { success: true, channel, orderId: res.orderId || `GP-${Date.now()}`, receiptToken: res.purchaseToken };
    } catch {
      return { success: false, channel, reason: 'failed' };
    }
  }

  if (channel === 'web_razorpay' && window.Razorpay && env.VITE_RAZORPAY_KEY_ID) {
    return new Promise((resolve) => {
      const rzp = new window.Razorpay!({
        key: env.VITE_RAZORPAY_KEY_ID,
        amount: Math.round(req.plan.priceInr * 100),
        currency: 'INR',
        name: 'DivyaJyoti Vedic Panchang',
        description: req.plan.title.en,
        theme: { color: '#f59e0b' },
        handler: (response: { razorpay_payment_id?: string; razorpay_order_id?: string }) =>
          resolve({ success: true, channel, orderId: response.razorpay_order_id || response.razorpay_payment_id || `RZP-${Date.now()}` }),
        modal: { ondismiss: () => resolve({ success: false, cancelled: true, channel }) },
      });
      rzp.open();
    });
  }

  // No shop is connected. In a built app nothing opens; only a developer's machine may go on.
  if (!mayTest) return { success: false, channel, reason: 'not_ready' };
  await new Promise((r) => setTimeout(r, 320));
  return { success: true, channel: 'sandbox_preview', orderId: `SBX-${req.plan.sku.toUpperCase()}-${Date.now().toString(36).toUpperCase()}` };
}
