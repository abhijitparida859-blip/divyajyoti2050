import {
  CommercialPlan,
  CurrencyCode,
  PlanSku,
  CalendarPrintPackSku,
  KundaliPrintPackSku,
  STATUS_PACK_POSTER_CREDITS,
  STATUS_PACK_VIDEO_CREDITS,
  STATUS_VALID_DAYS,
  STATUS_VIP_PLANS,
  SubscriptionTier,
  VAULT_LIMITS,
  detectDefaultCurrency,
  getPlanBySku,
} from './plans';
import { BillingCheckoutResult, executeCheckout } from './billingBridge';
import { areAdsOff, isAppAllFree } from './freeForNow';
import { brandName, printedBrand } from './acharyaBrand';
import { KUNDALI_BOOK_SKUS, WHOLE_TAB_LOCK, parsePersonKey, personOnly, planFitsKey, samePerson, toolPassKey, type ToolLockId } from './toolLocks';
import { parsePictures, splitCommerce, withPictures } from './commerceParts';
import { COMMERCE_PICTURES_KEY, VAULT_KEY, bigStore, bigStoreReady, clearBigStore, loadBigList, saveBigList, stillInLocal } from '../storage/bigStore';

export type AccountCaptureHandler = (plan: CommercialPlan) => Promise<boolean>;

export interface UserAccount {
  uid: string;
  isGuest: boolean;
  provider: 'guest' | 'google' | 'phone';
  displayName: string;
  email?: string;
  phone?: string;
  photoDataUrl?: string;
  avatarPresetId?: string;
  homeCity?: string;
  homeState?: string;
  birthDob?: string;
  welcomeSeen?: boolean;
  referralCode: string;
  referralCount: number;
  createdAt: string;
}

export interface VaultKundaliProfile {
  id: string;
  nativeName: string;
  dob: string; // YYYY-MM-DD
  tob: string; // HH:MM or HH:MM:SS
  gender: 'male' | 'female' | 'other';
  locId: string;
  locName: string;
  lat: number;
  lon: number;
  tz: number;
  tzName?: string;
  /** Mumbai / Kolkata births of the old city-clock years: the clock the time was written in. */
  birthClock?: 'local' | 'ist';
  photoDataUrl?: string;
  relation?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AcharyaBranding {
  enabled: boolean;
  studioName: string;
  astrologerName: string;
  phone: string;
  address: string;
  tagline: string;
  qrLink?: string;
  logoDataUrl?: string;
  /** Degree, experience or place of study, in the pandit's own words. */
  title?: string;
  phone2?: string;
  email?: string;
  website?: string;
  upiId?: string;
  services?: string[];
  /** Blessing or message printed over the signature. */
  message?: string;
  photoDataUrl?: string;
  /** Only the ink, on a clear ground. */
  signatureDataUrl?: string;
  /** Own page at the end of the PDF; on unless switched off. */
  cardPage?: boolean;
  cardDesign?: 'royal' | 'cream' | 'modern';
}

export interface OrderRecord {
  orderId: string;
  sku: PlanSku;
  channel: string;
  amountLabel: string;
  purchasedAt: string;
  profileKey?: string;
}

export type CalendarBusinessThemeColor = 'royal_blue' | 'crimson_gold' | 'emerald_gold' | 'saffron_maroon';

export interface CalendarBusinessAdProfile {
  greeting: string;
  businessName: string;
  subtitle: string;
  addressLine: string;
  pinAndPhone: string;
  footerHeadline: string;
  footerSubtext: string;
  qrLink?: string;
  logoDataUrl?: string;
  photoDataUrl?: string;
  themeColor: CalendarBusinessThemeColor;
}

export interface CommerceState {
  account: UserAccount;
  tier: SubscriptionTier;
  tierExpiresAt: number | null; // epoch ms; null for free or lifetime
  isLifetime: boolean;
  currency: CurrencyCode;
  vault: VaultKundaliProfile[];
  // Sachet & referral unlocks
  unlockedShortPdfKeys: string[];
  unlockedFullPdfKeys: string[];
  unlockedYearPdfKeys: string[];
  unlockedMahaPdfKeys: string[];
  unlockedMilanPdfKeys: string[];
  unlockedMilanLoveKeys: string[];
  unlockedWeddingCardKeys: string[];
  weddingVipPassUntil: number | null;
  unlockedMuhurtaCertKeys: string[];
  unlockedJapaCertKeys: string[];
  unlockedJapaSadhana: boolean;
  unlockedDhyanaCertKeys: string[];
  unlockedDhyanaPack: boolean;
  unlockedGrahaDhyana: boolean;
  unlockedPalmCertKeys: string[];
  unlockedPalmStudio: boolean;
  unlockedPalmCoupleKundali: boolean;
  muhurtaUnlockUntil: number | null;
  freeFullPdfCredits: number;
  // Kundali Pandit / Cyber-Cafe 5-Customer Commercial Print Pack (₹99)
  kundaliPanditPrintsRemaining: number;
  kundaliPanditPrintsTotal: number;
  kundaliPanditProfile: AcharyaBranding;
  // Wall Calendar 2-Tier 5-Print Consumable Packs (₹20 Personal & ₹99 Business Custom Ad)
  calendarPersonalPrintsRemaining: number;
  calendarPersonalPrintsTotal: number;
  calendarBusinessPrintsRemaining: number;
  calendarBusinessPrintsTotal: number;
  calendarBusinessProfile: CalendarBusinessAdProfile;
  // Status Studio: 1 ad = 1 credit (never ends); the Shubh Pack (status_pack_21) has its own photo +
  // video credits that end at statusPackUntil (3 months; buying again gives all that is left 3 more
  // months); Status VIP (STATUS_VIP_PLANS) = unlimited for 3 or 6 months or a year. festivalPosterPassUntil is the
  // retired 1-year poster pass, still honoured if a saved state has it.
  posterStudioCredits: number;
  festivalPosterPassUntil: number | null;
  videoStudioCredits: number;
  royalVideoPassUntil: number | null;
  statusVipPassUntil: number | null;
  statusPackPosterCredits: number;
  statusPackVideoCredits: number;
  statusPackUntil: number | null;
  unlockedFamilyTithiSheet: boolean;
  // 24-hour opt-in rewarded ad unlocks (key -> expiry epoch ms)
  rewardedPasses: Record<string, number>;
  acharyaBranding: AcharyaBranding;
  orders: OrderRecord[];
}

const STORAGE_KEY = 'divyajyoti_commerce_v1';
const COMMERCE_EVENT = 'dj:commerce-updated';
const LOAD_PROFILE_EVENT = 'dj:load-vault-profile';
const OPEN_MODAL_EVENT = 'dj:open-commerce-modal';
const OPEN_WELCOME_EVENT = 'dj:open-welcome-modal';

let activeAccountCaptureHandler: AccountCaptureHandler | null = null;

export type CommerceModalTab = 'plans' | 'vault' | 'acharya' | 'account';

export interface OpenCommerceModalDetail {
  tab?: CommerceModalTab;
  focusSku?: PlanSku;
  reason?: string;
  profileKey?: string;
}

function generateCode(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 7).toUpperCase();
  return `${prefix}${rand}`;
}

function defaultState(): CommerceState {
  const nowIso = new Date().toISOString();
  return {
    account: {
      uid: `guest_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      isGuest: true,
      provider: 'guest',
      displayName: 'Guest',
      welcomeSeen: false,
      referralCode: generateCode('DJ'),
      referralCount: 0,
      createdAt: nowIso,
    },
    tier: 'free',
    tierExpiresAt: null,
    isLifetime: false,
    currency: detectDefaultCurrency(),
    vault: [],
    unlockedShortPdfKeys: [],
    unlockedFullPdfKeys: [],
    unlockedYearPdfKeys: [],
    unlockedMahaPdfKeys: [],
    unlockedMilanPdfKeys: [],
    unlockedMilanLoveKeys: [],
    unlockedWeddingCardKeys: [],
    weddingVipPassUntil: null,
    unlockedMuhurtaCertKeys: [],
    unlockedJapaCertKeys: [],
    unlockedJapaSadhana: false,
    unlockedDhyanaCertKeys: [],
    unlockedDhyanaPack: false,
    unlockedGrahaDhyana: false,
    unlockedPalmCertKeys: [],
    unlockedPalmStudio: false,
    unlockedPalmCoupleKundali: false,
    muhurtaUnlockUntil: null,
    freeFullPdfCredits: 0,
    kundaliPanditPrintsRemaining: 0,
    kundaliPanditPrintsTotal: 0,
    kundaliPanditProfile: {
      enabled: false,
      studioName: '',
      astrologerName: '',
      phone: '',
      address: '',
      tagline: '',
    },
    calendarPersonalPrintsRemaining: 0,
    calendarPersonalPrintsTotal: 0,
    calendarBusinessPrintsRemaining: 0,
    calendarBusinessPrintsTotal: 0,
    calendarBusinessProfile: {
      greeting: 'Wish you a Happy & Prosperous Year',
      businessName: '',
      subtitle: '',
      addressLine: '',
      pinAndPhone: '',
      footerHeadline: '',
      footerSubtext: '',
      themeColor: 'royal_blue',
    },
    posterStudioCredits: 0,
    festivalPosterPassUntil: null,
    videoStudioCredits: 0,
    royalVideoPassUntil: null,
    statusVipPassUntil: null,
    statusPackPosterCredits: 0,
    statusPackVideoCredits: 0,
    statusPackUntil: null,
    unlockedFamilyTithiSheet: false,
    rewardedPasses: {},
    acharyaBranding: {
      enabled: false,
      studioName: '',
      astrologerName: '',
      phone: '',
      address: '',
      tagline: '',
    },
    orders: [],
  };
}

let cachedState: CommerceState | null = null;
/** The vault as it was last read or written: it is written again only when it changed. */
let keptVault: VaultKundaliProfile[] | null = null;

/** After the big store has opened (main.tsx): read everything afresh. */
export function reloadCommerceState(): void {
  cachedState = null;
  keptVault = null;
  notifyAll();
}
const listeners = new Set<() => void>();

function notifyAll() {
  listeners.forEach(fn => {
    try { fn(); } catch { /* ignore */ }
  });
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
    window.dispatchEvent(new CustomEvent(COMMERCE_EVENT));
  }
}

function getBrowserStorage(): Storage | null {
  if (typeof window !== 'undefined' && window.localStorage) return window.localStorage;
  if (typeof localStorage !== 'undefined') return localStorage;
  return null;
}

function loadState(): CommerceState {
  if (cachedState) return cachedState;
  const fallback = defaultState();
  const store = getBrowserStorage();
  if (!store) {
    cachedState = fallback;
    return cachedState;
  }
  try {
    const raw = store.getItem(STORAGE_KEY);
    if (!raw && !bigStoreReady()) {
      cachedState = fallback;
      return cachedState;
    }
    let parsed: Partial<CommerceState> = {};
    try {
      parsed = (raw ? JSON.parse(raw) : {}) as Partial<CommerceState>;
    } catch (e) {
      // A damaged record must not take the saved Kundalis with it.
      if (!bigStoreReady()) throw e;
    }
    if (bigStoreReady()) {
      parsed = withPictures(parsed as Record<string, unknown>, parsePictures(bigStore.getItem(COMMERCE_PICTURES_KEY))) as Partial<CommerceState>;
      parsed.vault = loadBigList<VaultKundaliProfile>(VAULT_KEY);
      keptVault = parsed.vault;
    }
    const merged: CommerceState = {
      ...fallback,
      ...parsed,
      account: { ...fallback.account, ...(parsed.account || {}) },
      acharyaBranding: { ...fallback.acharyaBranding, ...(parsed.acharyaBranding || {}) },
      kundaliPanditProfile: { ...fallback.kundaliPanditProfile, ...(parsed.kundaliPanditProfile || {}) },
      calendarBusinessProfile: {
        ...fallback.calendarBusinessProfile,
        ...(parsed.calendarBusinessProfile || {}),
      },
      kundaliPanditPrintsRemaining: Math.max(0, Number(parsed.kundaliPanditPrintsRemaining) || 0),
      kundaliPanditPrintsTotal: Math.max(0, Number(parsed.kundaliPanditPrintsTotal) || 0),
      calendarPersonalPrintsRemaining: Math.max(0, Number(parsed.calendarPersonalPrintsRemaining) || 0),
      calendarPersonalPrintsTotal: Math.max(0, Number(parsed.calendarPersonalPrintsTotal) || 0),
      calendarBusinessPrintsRemaining: Math.max(0, Number(parsed.calendarBusinessPrintsRemaining) || 0),
      calendarBusinessPrintsTotal: Math.max(0, Number(parsed.calendarBusinessPrintsTotal) || 0),
      vault: Array.isArray(parsed.vault) ? parsed.vault : [],
      unlockedShortPdfKeys: Array.isArray(parsed.unlockedShortPdfKeys) ? parsed.unlockedShortPdfKeys : [],
      unlockedFullPdfKeys: Array.isArray(parsed.unlockedFullPdfKeys) ? parsed.unlockedFullPdfKeys : [],
      unlockedYearPdfKeys: Array.isArray(parsed.unlockedYearPdfKeys) ? parsed.unlockedYearPdfKeys : [],
      unlockedMahaPdfKeys: Array.isArray(parsed.unlockedMahaPdfKeys) ? parsed.unlockedMahaPdfKeys : [],
      unlockedMilanPdfKeys: Array.isArray(parsed.unlockedMilanPdfKeys) ? parsed.unlockedMilanPdfKeys : [],
      unlockedMilanLoveKeys: Array.isArray(parsed.unlockedMilanLoveKeys) ? parsed.unlockedMilanLoveKeys : [],
      unlockedWeddingCardKeys: Array.isArray(parsed.unlockedWeddingCardKeys) ? parsed.unlockedWeddingCardKeys : [],
      weddingVipPassUntil: typeof parsed.weddingVipPassUntil === 'number' ? parsed.weddingVipPassUntil : null,
      unlockedMuhurtaCertKeys: Array.isArray(parsed.unlockedMuhurtaCertKeys) ? parsed.unlockedMuhurtaCertKeys : [],
      unlockedJapaCertKeys: Array.isArray(parsed.unlockedJapaCertKeys) ? parsed.unlockedJapaCertKeys : [],
      unlockedJapaSadhana: Boolean(parsed.unlockedJapaSadhana),
      unlockedDhyanaCertKeys: Array.isArray(parsed.unlockedDhyanaCertKeys) ? parsed.unlockedDhyanaCertKeys : [],
      unlockedDhyanaPack: Boolean(parsed.unlockedDhyanaPack),
      unlockedGrahaDhyana: Boolean(parsed.unlockedGrahaDhyana),
      unlockedPalmCertKeys: Array.isArray(parsed.unlockedPalmCertKeys) ? parsed.unlockedPalmCertKeys : [],
      unlockedPalmStudio: Boolean(parsed.unlockedPalmStudio),
      unlockedPalmCoupleKundali: Boolean(parsed.unlockedPalmCoupleKundali),
      posterStudioCredits: Math.max(0, Number(parsed.posterStudioCredits) || 0),
      festivalPosterPassUntil: typeof parsed.festivalPosterPassUntil === 'number' ? parsed.festivalPosterPassUntil : null,
      videoStudioCredits: Math.max(0, Number(parsed.videoStudioCredits) || 0),
      royalVideoPassUntil: typeof parsed.royalVideoPassUntil === 'number' ? parsed.royalVideoPassUntil : null,
      statusVipPassUntil: typeof parsed.statusVipPassUntil === 'number' ? parsed.statusVipPassUntil : null,
      statusPackPosterCredits: Math.max(0, Number(parsed.statusPackPosterCredits) || 0),
      statusPackVideoCredits: Math.max(0, Number(parsed.statusPackVideoCredits) || 0),
      statusPackUntil: typeof parsed.statusPackUntil === 'number' ? parsed.statusPackUntil : null,
      unlockedFamilyTithiSheet: Boolean(parsed.unlockedFamilyTithiSheet),
      rewardedPasses: parsed.rewardedPasses && typeof parsed.rewardedPasses === 'object' ? parsed.rewardedPasses : {},
      orders: Array.isArray(parsed.orders) ? parsed.orders : [],
    };
    // Auto-expire timed subscriptions cleanly
    if (merged.tier !== 'free' && !merged.isLifetime && merged.tierExpiresAt && Date.now() > merged.tierExpiresAt) {
      merged.tier = 'free';
      merged.tierExpiresAt = null;
    }
    cachedState = merged;
    return cachedState;
  } catch {
    cachedState = fallback;
    return cachedState;
  }
}

/** What is left of the Shubh Pack; nothing once its 3 months are over. */
function shubhPackLeft(s: CommerceState, now = Date.now()): { poster: number; video: number; until: number | null } {
  if (!s.statusPackUntil || s.statusPackUntil <= now) return { poster: 0, video: 0, until: null };
  return { poster: s.statusPackPosterCredits, video: s.statusPackVideoCredits, until: s.statusPackUntil };
}

function persistState(next: CommerceState) {
  cachedState = next;
  const store = getBrowserStorage();
  if (store) {
    // Kundalis and pictures go to the big store, so they can never keep a purchase from being saved.
    let record: object = next;
    if (bigStoreReady()) {
      const { slim, pictures } = splitCommerce(next);
      if (next.vault !== keptVault) saveBigList(VAULT_KEY, next.vault);
      keptVault = next.vault;
      bigStore.setItem(COMMERCE_PICTURES_KEY, JSON.stringify(pictures));
      if (!stillInLocal(STORAGE_KEY)) record = slim;
    }
    try {
      store.setItem(STORAGE_KEY, JSON.stringify(record));
    } catch {
      /* the storage notice tells the user (core/storage/storageProblem.ts) */
    }
  }
  notifyAll();
}

let pendingVaultProfileForJataka: VaultKundaliProfile | null = null;

export function buildProfileKey(nativeName: string, dob: string, tob: string): string {
  const normTob = tob.trim().replace(/^(\d{2}:\d{2}):00$/, '$1');
  return `${nativeName.trim().toLowerCase()}|${dob.trim()}|${normTob}`;
}

/** Rewarded-ad pass key for the Panchang book PDF (24 hours). */
export const PANCHANG_BOOK_PDF_PASS = 'panchang_book_pdf';

/** IndexedDB stores that hold the user's own audio (Japa recordings, own alarm tones). */
export const LOCAL_AUDIO_DATABASES = ['divyajyoti_japa_db', 'divyajyoti_ringtone_vault_db'] as const;

export const entitlementService = {
  getState(): CommerceState {
    return loadState();
  },

  subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
  },

  /** Triggers the unified Account / Store / Vault modal from anywhere in the app */
  openModal(detail: OpenCommerceModalDetail = {}) {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent<OpenCommerceModalDetail>(OPEN_MODAL_EVENT, { detail }));
    }
  },

  onOpenModal(handler: (detail: OpenCommerceModalDetail) => void): () => void {
    if (typeof window === 'undefined') return () => {};
    const wrapped = (ev: Event) => handler((ev as CustomEvent<OpenCommerceModalDetail>).detail || {});
    window.addEventListener(OPEN_MODAL_EVENT, wrapped);
    return () => window.removeEventListener(OPEN_MODAL_EVENT, wrapped);
  },

  /** Opens / reopens the Welcome & Profile Photo Onboarding Screen (also accessible from 3-Line Menu) */
  openWelcomeModal() {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(OPEN_WELCOME_EVENT));
    }
  },

  onOpenWelcomeModal(handler: () => void): () => void {
    if (typeof window === 'undefined') return () => {};
    const wrapped = () => handler();
    window.addEventListener(OPEN_WELCOME_EVENT, wrapped);
    return () => window.removeEventListener(OPEN_WELCOME_EVENT, wrapped);
  },

  registerAccountCaptureHandler(handler: AccountCaptureHandler | null) {
    activeAccountCaptureHandler = handler;
  },

  loadVaultProfileInJataka(profile: VaultKundaliProfile) {
    pendingVaultProfileForJataka = profile;
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent<VaultKundaliProfile>(LOAD_PROFILE_EVENT, { detail: profile }));
    }
  },

  consumePendingVaultProfile(): VaultKundaliProfile | null {
    const p = pendingVaultProfileForJataka;
    pendingVaultProfileForJataka = null;
    return p;
  },

  onLoadVaultProfile(handler: (profile: VaultKundaliProfile) => void): () => void {
    if (typeof window === 'undefined') return () => {};
    if (pendingVaultProfileForJataka) {
      const queued = pendingVaultProfileForJataka;
      pendingVaultProfileForJataka = null;
      queueMicrotask(() => handler(queued));
    }
    const wrapped = (ev: Event) => {
      pendingVaultProfileForJataka = null;
      handler((ev as CustomEvent<VaultKundaliProfile>).detail);
    };
    window.addEventListener(LOAD_PROFILE_EVENT, wrapped);
    return () => window.removeEventListener(LOAD_PROFILE_EVENT, wrapped);
  },

  setCurrency(currency: CurrencyCode) {
    const s = loadState();
    persistState({ ...s, currency });
  },

  // ---- PROFILE PHOTO / WELCOME + SOFT / PAID ACCOUNT ----
  updateUserProfile(
    patch: Partial<
      Pick<
        UserAccount,
        'displayName' | 'email' | 'phone' | 'photoDataUrl' | 'avatarPresetId' | 'homeCity' | 'homeState' | 'birthDob' | 'welcomeSeen'
      >
    >
  ) {
    const s = loadState();
    const safePhoto =
      patch.photoDataUrl && patch.photoDataUrl.length <= 220_000
        ? patch.photoDataUrl
        : patch.photoDataUrl === ''
        ? undefined
        : s.account.photoDataUrl;
    const next: CommerceState = {
      ...s,
      account: {
        ...s.account,
        ...patch,
        displayName:
          typeof patch.displayName === 'string'
            ? patch.displayName.trim().slice(0, 80) || s.account.displayName
            : s.account.displayName,
        photoDataUrl: safePhoto,
      },
    };
    persistState(next);
    return next.account;
  },

  hasVerifiedPaidProfile(): boolean {
    const { account } = loadState();
    if (account.isGuest) return false;
    if (!account.displayName || account.displayName.trim().length < 2) return false;
    const hasEmail = Boolean(account.email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(account.email.trim()));
    const hasPhone = Boolean(account.phone && account.phone.replace(/\D/g, '').length >= 10);
    return hasEmail || hasPhone;
  },

  signInAccount(params: {
    provider: 'google' | 'phone';
    displayName: string;
    email?: string;
    phone?: string;
    photoDataUrl?: string;
    avatarPresetId?: string;
    homeCity?: string;
    homeState?: string;
    birthDob?: string;
  }) {
    const s = loadState();
    const cleanName = params.displayName.trim().slice(0, 80) || 'Devotee';
    const uidBase = (params.email || params.phone || cleanName).toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 16);
    const safePhoto =
      params.photoDataUrl && params.photoDataUrl.length <= 220_000
        ? params.photoDataUrl
        : params.photoDataUrl === ''
        ? undefined
        : s.account.photoDataUrl;
    const next: CommerceState = {
      ...s,
      account: {
        ...s.account,
        uid: `${params.provider}_${uidBase || Date.now().toString(36)}`,
        isGuest: false,
        provider: params.provider,
        displayName: cleanName,
        email: params.email?.trim() || undefined,
        phone: params.phone?.trim() || undefined,
        photoDataUrl: safePhoto,
        avatarPresetId: params.avatarPresetId ?? s.account.avatarPresetId,
        homeCity: params.homeCity?.trim() || s.account.homeCity,
        homeState: params.homeState?.trim() || s.account.homeState,
        birthDob: params.birthDob?.trim() || s.account.birthDob,
        welcomeSeen: true,
      },
    };
    persistState(next);
    return next.account;
  },

  signOutToGuest() {
    const s = loadState();
    const freshGuest = { ...defaultState().account, welcomeSeen: s.account.welcomeSeen };
    persistState({
      ...s,
      account: freshGuest,
    });
  },

  // ---- ENTITLEMENT PREDICATES ----
  getActiveTier(): SubscriptionTier {
    const s = loadState();
    if (s.tier !== 'free' && !s.isLifetime && s.tierExpiresAt && Date.now() > s.tierExpiresAt) {
      return 'free';
    }
    return s.tier;
  },

  isProOrHigher(): boolean {
    if (isAppAllFree()) return true;
    const t = this.getActiveTier();
    return t === 'pro' || t === 'acharya';
  },

  isAcharya(): boolean {
    if (isAppAllFree()) return true;
    return this.getActiveTier() === 'acharya';
  },

  isAdFree(): boolean {
    if (areAdsOff()) return true;
    return this.isProOrHigher();
  },

  /**
   * No ad strip on the Panchang page: PRO, or a running Shubh Pack / Greetings VIP (owner, 19 Dec 2026).
   * A pack clears only the Panchang page; the whole app without ads stays with PRO. The pack counts to
   * its last day, also when its photos and videos are used up.
   */
  isPanjikaAdFree(): boolean {
    if (this.isAdFree()) return true;
    const s = loadState();
    const now = Date.now();
    return (s.statusPackUntil ?? 0) > now || (s.statusVipPassUntil ?? 0) > now;
  },

  hasRewardedPass(passKey: string): boolean {
    const s = loadState();
    const exp = s.rewardedPasses[passKey];
    return typeof exp === 'number' && exp > Date.now();
  },

  grantRewardedPass(passKey: string, durationHours = 24) {
    const s = loadState();
    const expiry = Date.now() + durationHours * 3600 * 1000;
    persistState({
      ...s,
      rewardedPasses: { ...s.rewardedPasses, [passKey]: expiry },
    });
  },

  /** A paid book of this person (whole life, year or great book), also after one birth detail was corrected. */
  hasKundaliBook(profileKey: string): boolean {
    const s = loadState();
    return [...s.unlockedFullPdfKeys, ...s.unlockedYearPdfKeys, ...s.unlockedMahaPdfKeys].some((k) => samePerson(k, profileKey));
  },

  /**
   * Is this locked part open (toolLocks.ts)? `ownerKey` is the person's key on the Kundali page and the
   * couple's key on the Marriage Match page.
   */
  isToolOpen(id: ToolLockId, ownerKey?: string): boolean {
    if (this.isProOrHigher()) return true;
    const s = loadState();
    if (s.kundaliPanditPrintsRemaining > 0) return true;
    // A pass never lasts longer than a day from now, also when the phone's clock was turned back
    const left = (s.rewardedPasses[toolPassKey(id)] ?? 0) - Date.now();
    if (left > 0 && left <= 24 * 3600 * 1000 + 5 * 60 * 1000) return true;
    if (!ownerKey) return false;
    return id.startsWith('milan:')
      ? s.unlockedMilanPdfKeys.includes(ownerKey) || s.unlockedMilanLoveKeys.includes(ownerKey)
      : this.hasKundaliBook(ownerKey);
  },

  /** False only for a Kundali section that is locked as a whole. */
  canAccessJatakaTab(tabId: string, profileKey?: string): boolean {
    const lock = WHOLE_TAB_LOCK[tabId];
    return !lock || this.isToolOpen(lock, profileKey);
  },

  canExportKundaliPdf(mode: 'short' | 'full' | 'year' | 'maha', profileKey: string, year?: number): {
    allowed: boolean;
    watermark: boolean;
    via: 'pro' | 'sachet' | 'rewarded' | 'credit' | 'pandit_pack' | 'locked';
  } {
    if (this.isProOrHigher()) {
      return { allowed: true, watermark: false, via: 'pro' };
    }
    const s = loadState();
    if (s.kundaliPanditPrintsRemaining > 0) {
      return { allowed: true, watermark: false, via: 'pandit_pack' };
    }
    if (mode === 'short') {
      if (s.unlockedShortPdfKeys.some((k) => samePerson(k, profileKey)) || this.hasKundaliBook(profileKey)) {
        return { allowed: true, watermark: false, via: 'sachet' };
      }
      if (this.hasRewardedPass('short_pdf')) {
        return { allowed: true, watermark: true, via: 'rewarded' };
      }
      return { allowed: false, watermark: true, via: 'locked' };
    }
    if (mode === 'full') {
      if (s.unlockedFullPdfKeys.some((k) => samePerson(k, profileKey))) {
        return { allowed: true, watermark: false, via: 'sachet' };
      }
      if (s.freeFullPdfCredits > 0) {
        return { allowed: true, watermark: false, via: 'credit' };
      }
      return { allowed: false, watermark: false, via: 'locked' };
    }
    if (mode === 'maha') {
      const bought = s.unlockedMahaPdfKeys.some((k) => samePerson(k, profileKey));
      return { allowed: bought, watermark: false, via: bought ? 'sachet' : 'locked' };
    }
    // mode === 'year': the book of that one year (an old key without a year opens every year)
    const wanted = year || new Date().getFullYear();
    const bought = s.unlockedYearPdfKeys.some((k) => samePerson(k, profileKey) && (parsePersonKey(k)?.year ?? wanted) === wanted);
    return { allowed: bought, watermark: false, via: bought ? 'sachet' : 'locked' };
  },

  consumeReferralPdfCredit(profileKey: string): boolean {
    const s = loadState();
    if (s.freeFullPdfCredits <= 0) return false;
    persistState({
      ...s,
      freeFullPdfCredits: s.freeFullPdfCredits - 1,
      unlockedFullPdfKeys: Array.from(new Set([...s.unlockedFullPdfKeys, profileKey])),
    });
    return true;
  },

  canExportMilanPdf(pairKey: string): boolean {
    if (this.isProOrHigher()) return true;
    const s = loadState();
    if (s.kundaliPanditPrintsRemaining > 0) return true;
    return s.unlockedMilanPdfKeys.includes(pairKey);
  },

  getMilanPdfAccess(
    edition: 'grantha_4p' | 'love_2p' | 'summary_1p',
    pairKey: string
  ): {
    allowed: boolean;
    watermark: boolean;
    via: 'pro' | 'sachet' | 'rewarded' | 'pandit_pack' | 'locked';
  } {
    if (this.isProOrHigher()) {
      return { allowed: true, watermark: false, via: 'pro' };
    }
    const s = loadState();
    if (s.kundaliPanditPrintsRemaining > 0) {
      return { allowed: true, watermark: false, via: 'pandit_pack' };
    }
    if (s.unlockedMilanPdfKeys.includes(pairKey)) {
      return { allowed: true, watermark: false, via: 'sachet' };
    }
    if (edition === 'love_2p') {
      if (s.unlockedMilanLoveKeys.includes(pairKey)) {
        return { allowed: true, watermark: false, via: 'sachet' };
      }
      return { allowed: false, watermark: false, via: 'locked' };
    }
    if (edition === 'summary_1p') {
      if (this.hasRewardedPass('milan_summary_pdf')) {
        return { allowed: true, watermark: true, via: 'rewarded' };
      }
      return { allowed: false, watermark: true, via: 'locked' };
    }
    return { allowed: false, watermark: false, via: 'locked' };
  },

  getWeddingInviteAccess(
    mode: 'card' | 'video',
    pairKey?: string
  ): {
    allowed: boolean;
    watermark: boolean;
    via: 'pro' | 'vip_suite' | 'sachet' | 'credit' | 'locked';
    creditsRemaining: number;
  } {
    const s = loadState();
    const hasVipSuite = Boolean(s.weddingVipPassUntil && s.weddingVipPassUntil > Date.now());
    const hasVideoAnnual = Boolean(s.royalVideoPassUntil && s.royalVideoPassUntil > Date.now());
    const hasPosterAnnual = Boolean(s.festivalPosterPassUntil && s.festivalPosterPassUntil > Date.now());

    if (this.isAcharya() || hasVipSuite || hasVideoAnnual) {
      return { allowed: true, watermark: false, via: hasVipSuite ? 'vip_suite' : 'pro', creditsRemaining: 999 };
    }
    if (mode === 'card') {
      if (this.isProOrHigher() || hasPosterAnnual) {
        return { allowed: true, watermark: false, via: 'pro', creditsRemaining: 999 };
      }
      if (pairKey && s.unlockedWeddingCardKeys?.includes(pairKey)) {
        return { allowed: true, watermark: false, via: 'sachet', creditsRemaining: 999 };
      }
      const photos = this.getPosterStudioQuota().creditsRemaining;
      if (photos > 0) {
        return { allowed: true, watermark: false, via: 'credit', creditsRemaining: photos };
      }
      return { allowed: false, watermark: true, via: 'locked', creditsRemaining: 0 };
    }

    const videos = this.getVideoStudioQuota().creditsRemaining;
    if (videos > 0) {
      return { allowed: true, watermark: false, via: 'credit', creditsRemaining: videos };
    }
    return { allowed: false, watermark: true, via: 'locked', creditsRemaining: 0 };
  },

  canScanMuhurtaDays(days: number): boolean {
    if (days <= 7) return true;
    if (this.isProOrHigher()) return true;
    const until = loadState().muhurtaUnlockUntil;
    if (typeof until === 'number' && until > Date.now()) return true;
    if (days <= 30 && this.hasRewardedPass('muhurta_30d_pass')) return true;
    return false;
  },

  canUseWatchLogo(logoId: string, freeIds: Set<string>): boolean {
    if (freeIds.has(logoId)) return true;
    if (this.isProOrHigher()) return true;
    return this.hasRewardedPass('watch_vip_faces');
  },

  getMuhurtaCertificateAccess(certKey: string): {
    allowed: boolean;
    watermark: boolean;
    via: 'pro' | 'sachet' | 'rewarded' | 'pandit_pack' | 'locked';
  } {
    if (this.isProOrHigher()) {
      return { allowed: true, watermark: false, via: 'pro' };
    }
    const s = loadState();
    const until = s.muhurtaUnlockUntil;
    if (typeof until === 'number' && until > Date.now()) {
      return { allowed: true, watermark: false, via: 'sachet' };
    }
    if (s.kundaliPanditPrintsRemaining > 0) {
      return { allowed: true, watermark: false, via: 'pandit_pack' };
    }
    if (s.unlockedMuhurtaCertKeys?.includes(certKey)) {
      return { allowed: true, watermark: false, via: 'sachet' };
    }
    if (this.hasRewardedPass('muhurta_cert_ad')) {
      return { allowed: true, watermark: true, via: 'rewarded' };
    }
    return { allowed: false, watermark: true, via: 'locked' };
  },

  canUseMalaSkin(skinId: string, freeIds: Set<string>): boolean {
    if (freeIds.has(skinId)) return true;
    if (this.isProOrHigher()) return true;
    if (loadState().unlockedJapaSadhana) return true;
    return this.hasRewardedPass('mala_vip_skins');
  },

  canUseJapaAudioStudio(): boolean {
    if (this.isProOrHigher()) return true;
    if (loadState().unlockedJapaSadhana) return true;
    return this.hasRewardedPass('mala_audio_studio');
  },

  canUseUnlimitedAnushthana(): boolean {
    if (this.isProOrHigher()) return true;
    if (loadState().unlockedJapaSadhana) return true;
    return this.hasRewardedPass('mala_anushthana_ad');
  },

  getJapaCertificateAccess(certKey: string): {
    allowed: boolean;
    watermark: boolean;
    via: 'pro' | 'sachet' | 'rewarded' | 'pandit_pack' | 'locked';
  } {
    if (this.isProOrHigher()) {
      return { allowed: true, watermark: false, via: 'pro' };
    }
    const s = loadState();
    if (s.kundaliPanditPrintsRemaining > 0) {
      return { allowed: true, watermark: false, via: 'pandit_pack' };
    }
    if (s.unlockedJapaCertKeys?.includes(certKey)) {
      return { allowed: true, watermark: false, via: 'sachet' };
    }
    if (this.hasRewardedPass('mala_cert_ad')) {
      return { allowed: true, watermark: true, via: 'rewarded' };
    }
    return { allowed: false, watermark: true, via: 'locked' };
  },

  canUseDhyanaBreath(programId: string, freeIds: Set<string>): boolean {
    if (freeIds.has(programId)) return true;
    if (this.isProOrHigher()) return true;
    const s = loadState();
    if (s.unlockedDhyanaPack || s.unlockedGrahaDhyana) return true;
    return this.hasRewardedPass('dhyana_sleep_24h');
  },

  canUseDhyanaSound(soundId: string, freeIds: Set<string>): boolean {
    if (freeIds.has(soundId)) return true;
    if (this.isProOrHigher()) return true;
    const s = loadState();
    if (s.unlockedDhyanaPack) return true;
    if (soundId.startsWith('graha-') && (s.unlockedGrahaDhyana || this.hasRewardedPass('dhyana_graha_24h'))) return true;
    return this.hasRewardedPass('dhyana_mixer_24h');
  },

  canUseDhyanaMixer(): boolean {
    if (this.isProOrHigher()) return true;
    if (loadState().unlockedDhyanaPack) return true;
    return this.hasRewardedPass('dhyana_mixer_24h');
  },

  canUseDhyanaSleepModes(): boolean {
    if (this.isProOrHigher()) return true;
    if (loadState().unlockedDhyanaPack) return true;
    return this.hasRewardedPass('dhyana_sleep_24h');
  },

  canUseGrahaDhyana(): boolean {
    if (this.isProOrHigher()) return true;
    if (loadState().unlockedGrahaDhyana) return true;
    return this.hasRewardedPass('dhyana_graha_24h');
  },

  getDhyanaCertificateAccess(certKey: string): {
    allowed: boolean;
    watermark: boolean;
    via: 'pro' | 'sachet' | 'rewarded' | 'pandit_pack' | 'locked';
  } {
    if (this.isProOrHigher()) {
      return { allowed: true, watermark: false, via: 'pro' };
    }
    const s = loadState();
    if (s.kundaliPanditPrintsRemaining > 0) {
      return { allowed: true, watermark: false, via: 'pandit_pack' };
    }
    if (s.unlockedDhyanaCertKeys?.includes(certKey) || s.unlockedGrahaDhyana) {
      return { allowed: true, watermark: false, via: 'sachet' };
    }
    if (this.hasRewardedPass('dhyana_cert_ad')) {
      return { allowed: true, watermark: true, via: 'rewarded' };
    }
    return { allowed: false, watermark: true, via: 'locked' };
  },

  canUseDeepPalmInsights(): boolean {
    if (this.isProOrHigher()) return true;
    const s = loadState();
    if (s.unlockedPalmStudio || s.unlockedPalmCoupleKundali) return true;
    return this.hasRewardedPass('palm_deep_scan_24h');
  },

  canUsePalmDualAnd3DModes(): boolean {
    if (this.isProOrHigher()) return true;
    const s = loadState();
    if (s.unlockedPalmStudio || s.unlockedPalmCoupleKundali) return true;
    return this.hasRewardedPass('palm_dual_3d_24h');
  },

  canUsePalmCoupleOrKundaliSync(): boolean {
    if (this.isProOrHigher()) return true;
    if (loadState().unlockedPalmCoupleKundali) return true;
    return this.hasRewardedPass('palm_couple_ad');
  },

  getPalmPatrikaAccess(certKey: string): {
    allowed: boolean;
    watermark: boolean;
    via: 'pro' | 'sachet' | 'rewarded' | 'pandit_pack' | 'locked';
  } {
    if (this.isProOrHigher()) {
      return { allowed: true, watermark: false, via: 'pro' };
    }
    const s = loadState();
    if (s.kundaliPanditPrintsRemaining > 0) {
      return { allowed: true, watermark: false, via: 'pandit_pack' };
    }
    if (s.unlockedPalmCertKeys?.includes(certKey) || s.unlockedPalmCoupleKundali) {
      return { allowed: true, watermark: false, via: 'sachet' };
    }
    if (this.hasRewardedPass('palm_patrika_pdf_ad')) {
      return { allowed: true, watermark: true, via: 'rewarded' };
    }
    return { allowed: false, watermark: true, via: 'locked' };
  },

  getActiveAcharyaBranding(): AcharyaBranding | null {
    const s = loadState();
    if (this.isAcharya() && s.acharyaBranding.enabled && brandName(s.acharyaBranding)) {
      return printedBrand(s.acharyaBranding);
    }
    if (
      s.kundaliPanditPrintsRemaining > 0 &&
      s.kundaliPanditProfile.enabled &&
      brandName(s.kundaliPanditProfile)
    ) {
      return printedBrand(s.kundaliPanditProfile);
    }
    return null;
  },

  getKundaliPanditQuota(): {
    remaining: number;
    total: number;
    hasUnlimited: boolean;
    profile: AcharyaBranding;
  } {
    const s = loadState();
    return {
      remaining: s.kundaliPanditPrintsRemaining,
      total: s.kundaliPanditPrintsTotal,
      hasUnlimited: this.isAcharya(),
      profile: s.kundaliPanditProfile,
    };
  },

  updateKundaliPanditProfile(patch: Partial<AcharyaBranding>) {
    const s = loadState();
    const safeLogo = patch.logoDataUrl && patch.logoDataUrl.length <= 180000
      ? patch.logoDataUrl
      : patch.logoDataUrl === '' ? '' : s.kundaliPanditProfile.logoDataUrl;
    persistState({
      ...s,
      kundaliPanditProfile: {
        ...s.kundaliPanditProfile,
        ...patch,
        logoDataUrl: safeLogo,
      },
    });
  },

  consumeKundaliPanditPrint(): {
    ok: boolean;
    remaining: number;
    total: number;
    unlimited?: boolean;
  } {
    if (this.isAcharya()) {
      return { ok: true, remaining: 999, total: 999, unlimited: true };
    }
    const s = loadState();
    if (s.kundaliPanditPrintsRemaining <= 0) {
      return { ok: false, remaining: 0, total: s.kundaliPanditPrintsTotal };
    }
    const nextRem = s.kundaliPanditPrintsRemaining - 1;
    persistState({ ...s, kundaliPanditPrintsRemaining: nextRem });
    return { ok: true, remaining: nextRem, total: s.kundaliPanditPrintsTotal };
  },

  grantKundaliPrintPack(sku: KundaliPrintPackSku, orderId: string, channel: string, profileKey?: string) {
    this.applyVerifiedPlan(sku, orderId, channel, profileKey);
  },

  updateAcharyaBranding(patch: Partial<AcharyaBranding>) {
    const s = loadState();
    const safeLogo = patch.logoDataUrl && patch.logoDataUrl.length <= 180000
      ? patch.logoDataUrl
      : patch.logoDataUrl === '' ? '' : s.acharyaBranding.logoDataUrl;
    persistState({
      ...s,
      acharyaBranding: {
        ...s.acharyaBranding,
        ...patch,
        logoDataUrl: safeLogo,
      },
    });
  },

  // ---- FAMILY / CLIENT KUNDALI VAULT ----
  getVaultLimit(): number {
    return VAULT_LIMITS[isAppAllFree() ? 'acharya' : this.getActiveTier()];
  },

  saveVaultProfile(profile: Omit<VaultKundaliProfile, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }): {
    ok: boolean;
    reason?: 'quota_exceeded';
    profile?: VaultKundaliProfile;
  } {
    const s = loadState();
    const limit = this.getVaultLimit();
    const now = new Date().toISOString();
    const safePhoto =
      profile.photoDataUrl && profile.photoDataUrl.length <= 180000
        ? profile.photoDataUrl
        : undefined;
    const existingIdx = profile.id
      ? s.vault.findIndex(v => v.id === profile.id)
      : s.vault.findIndex(v => v.nativeName.toLowerCase() === profile.nativeName.trim().toLowerCase() && v.dob === profile.dob && v.tob === profile.tob);

    if (existingIdx >= 0) {
      const updated: VaultKundaliProfile = {
        ...s.vault[existingIdx],
        ...profile,
        photoDataUrl: safePhoto ?? (profile.photoDataUrl === '' ? undefined : s.vault[existingIdx].photoDataUrl),
        id: s.vault[existingIdx].id,
        updatedAt: now,
      };
      const nextVault = [...s.vault];
      nextVault[existingIdx] = updated;
      persistState({ ...s, vault: nextVault });
      return { ok: true, profile: updated };
    }

    if (s.vault.length >= limit) {
      return { ok: false, reason: 'quota_exceeded' };
    }

    const created: VaultKundaliProfile = {
      ...profile,
      photoDataUrl: safePhoto,
      id: `vp_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      createdAt: now,
      updatedAt: now,
    };
    persistState({ ...s, vault: [created, ...s.vault] });
    return { ok: true, profile: created };
  },

  deleteVaultProfile(id: string) {
    const s = loadState();
    persistState({ ...s, vault: s.vault.filter(v => v.id !== id) });
  },

  // ---- REFERRAL TRACKER (3 Friends -> 1 Free 29p Full Life PDF Credit) ----
  recordReferralInvite(): { count: number; earnedCredit: boolean } {
    const s = loadState();
    const nextCount = s.account.referralCount + 1;
    const earnedCredit = nextCount > 0 && nextCount % 3 === 0;
    persistState({
      ...s,
      account: { ...s.account, referralCount: nextCount },
      freeFullPdfCredits: earnedCredit ? s.freeFullPdfCredits + 1 : s.freeFullPdfCredits,
    });
    return { count: nextCount, earnedCredit };
  },

  // ---- PURCHASE FLOW (Guest browses free -> Verified Account Capture Gate -> Checkout) ----
  async purchasePlan(sku: PlanSku, profileKey?: string): Promise<BillingCheckoutResult> {
    const plan = getPlanBySku(sku);
    if (!plan) return { success: false, channel: 'sandbox_preview', message: 'Unknown plan SKU' };
    // Never take money for a book, match PDF or certificate without knowing whose it is
    if (!planFitsKey(sku, profileKey)) {
      return { success: false, channel: 'sandbox_preview', message: 'Open the Kundali, match or certificate first, then buy it there. No money was taken.' };
    }
    if (
      !this.hasVerifiedPaidProfile() &&
      typeof window !== 'undefined' &&
      typeof document !== 'undefined' &&
      activeAccountCaptureHandler
    ) {
      const captured = await activeAccountCaptureHandler(plan);
      if (!captured || !this.hasVerifiedPaidProfile()) {
        return {
          success: false,
          cancelled: true,
          channel: 'sandbox_preview',
          message: 'Account details required for paid plans',
        };
      }
    }
    const s = loadState();
    const res = await executeCheckout({
      plan,
      currency: s.currency,
      userId: s.account.uid,
      userEmail: s.account.email,
      userName: s.account.displayName,
      profileKey,
    });
    if (!res.success) return res;

    this.applyVerifiedPlan(sku, res.orderId || `ORD-${Date.now()}`, res.channel, profileKey);
    return res;
  },

  applyVerifiedPlan(sku: PlanSku, orderId: string, channel: string, profileKey?: string) {
    const plan = getPlanBySku(sku);
    if (!plan) return;
    const s = loadState();
    const now = Date.now();
    const amountLabel = s.currency === 'USD' ? `$${plan.priceUsd.toFixed(2)}` : `₹${plan.priceInr}`;
    const order: OrderRecord = {
      orderId,
      sku,
      channel,
      amountLabel,
      purchasedAt: new Date().toISOString(),
      profileKey,
    };

    const next: CommerceState = {
      ...s,
      orders: [order, ...s.orders].slice(0, 50),
    };

    if (sku === 'pro_monthly' || sku === 'pro_quarterly' || sku === 'pro_annual') {
      const days = plan.durationDays || 30;
      const base = next.tier === 'pro' && next.tierExpiresAt && next.tierExpiresAt > now ? next.tierExpiresAt : now;
      next.tier = next.tier === 'acharya' ? 'acharya' : 'pro';
      next.tierExpiresAt = base + days * 86400 * 1000;
    } else if (sku === 'founder_lifetime') {
      next.tier = next.tier === 'acharya' ? 'acharya' : 'pro';
      next.isLifetime = true;
      next.tierExpiresAt = null;
    } else if (sku === 'acharya_monthly' || sku === 'acharya_annual') {
      const days = plan.durationDays || 30;
      const base = next.tier === 'acharya' && next.tierExpiresAt && next.tierExpiresAt > now ? next.tierExpiresAt : now;
      next.tier = 'acharya';
      next.tierExpiresAt = base + days * 86400 * 1000;
    } else if (KUNDALI_BOOK_SKUS.includes(sku)) {
      if (profileKey) {
        const who = personOnly(profileKey);
        const year = parsePersonKey(profileKey)?.year ?? new Date().getFullYear();
        const add = (list: string[], key: string) => Array.from(new Set([...list, key]));
        if (sku !== 'pdf_year_365' && sku !== 'pdf_maha_199') next.unlockedFullPdfKeys = add(next.unlockedFullPdfKeys, who);
        if (sku !== 'pdf_full_life' && sku !== 'pdf_maha_199') next.unlockedYearPdfKeys = add(next.unlockedYearPdfKeys, `${who}|${year}`);
        if (sku === 'pdf_maha_199' || sku === 'pdf_three_299') next.unlockedMahaPdfKeys = add(next.unlockedMahaPdfKeys, who);
      } else if (sku === 'pdf_full_life') {
        next.freeFullPdfCredits += 1;
      }
    } else if (sku === 'pdf_milan_3p') {
      if (profileKey) {
        next.unlockedMilanPdfKeys = Array.from(new Set([...next.unlockedMilanPdfKeys, profileKey]));
      }
    } else if (sku === 'milan_love_cert_29') {
      if (profileKey) {
        next.unlockedMilanLoveKeys = Array.from(new Set([...next.unlockedMilanLoveKeys, profileKey]));
      }
    } else if (sku === 'wedding_cards_pack_29') {
      if (profileKey) {
        next.unlockedWeddingCardKeys = Array.from(new Set([...next.unlockedWeddingCardKeys, profileKey]));
      }
      next.posterStudioCredits = Math.max(0, next.posterStudioCredits) + 10;
    } else if (sku === 'wedding_vip_suite_99') {
      const days = plan.durationDays || 180;
      const base = next.weddingVipPassUntil && next.weddingVipPassUntil > now ? next.weddingVipPassUntil : now;
      next.weddingVipPassUntil = base + days * 86400 * 1000;
      if (profileKey) {
        next.unlockedWeddingCardKeys = Array.from(new Set([...next.unlockedWeddingCardKeys, profileKey]));
      }
    } else if (sku === 'muhurta_cert_19') {
      if (profileKey) {
        next.unlockedMuhurtaCertKeys = Array.from(new Set([...next.unlockedMuhurtaCertKeys, profileKey]));
      }
    } else if (sku === 'japa_cert_19') {
      if (profileKey) {
        next.unlockedJapaCertKeys = Array.from(new Set([...next.unlockedJapaCertKeys, profileKey]));
      }
    } else if (sku === 'japa_sadhana_29') {
      next.unlockedJapaSadhana = true;
    } else if (sku === 'dhyana_cert_19') {
      if (profileKey) {
        next.unlockedDhyanaCertKeys = Array.from(new Set([...next.unlockedDhyanaCertKeys, profileKey]));
      }
    } else if (sku === 'dhyana_pack_29') {
      next.unlockedDhyanaPack = true;
    } else if (sku === 'graha_dhyana_49') {
      next.unlockedGrahaDhyana = true;
    } else if (sku === 'palm_cert_19') {
      if (profileKey) {
        next.unlockedPalmCertKeys = Array.from(new Set([...next.unlockedPalmCertKeys, profileKey]));
      }
    } else if (sku === 'palm_studio_29') {
      next.unlockedPalmStudio = true;
    } else if (sku === 'palm_couple_kundali_49') {
      next.unlockedPalmCoupleKundali = true;
    } else if (sku === 'muhurta_pack') {
      const base = next.muhurtaUnlockUntil && next.muhurtaUnlockUntil > now ? next.muhurtaUnlockUntil : now;
      next.muhurtaUnlockUntil = base + 180 * 86400 * 1000;
    } else if (sku === 'calendar_print_personal_5') {
      next.calendarPersonalPrintsRemaining += 5;
      next.calendarPersonalPrintsTotal += 5;
    } else if (sku === 'calendar_print_business_5') {
      next.calendarBusinessPrintsRemaining += 5;
      next.calendarBusinessPrintsTotal += 5;
    } else if (sku === 'status_pack_21') {
      const left = shubhPackLeft(next, now);
      next.statusPackPosterCredits = left.poster + STATUS_PACK_POSTER_CREDITS;
      next.statusPackVideoCredits = left.video + STATUS_PACK_VIDEO_CREDITS;
      next.statusPackUntil = now + (plan.durationDays || STATUS_VALID_DAYS) * 86400 * 1000;
    } else if (STATUS_VIP_PLANS.some((p) => p.sku === sku)) {
      const days = plan.durationDays || STATUS_VALID_DAYS;
      const base = next.statusVipPassUntil && next.statusVipPassUntil > now ? next.statusVipPassUntil : now;
      next.statusVipPassUntil = base + days * 86400 * 1000;
    } else if (sku === 'royal_video_annual_501') {
      const base = next.royalVideoPassUntil && next.royalVideoPassUntil > now ? next.royalVideoPassUntil : now;
      next.royalVideoPassUntil = base + 365 * 86400 * 1000;
    } else if (sku === 'family_tithi_sheet_29') {
      next.unlockedFamilyTithiSheet = true;
    } else if (sku === 'kundali_short_pdf_29') {
      if (profileKey) {
        next.unlockedShortPdfKeys = Array.from(new Set([...next.unlockedShortPdfKeys, profileKey]));
      }
    } else if (sku === 'kundali_pandit_print_5') {
      next.kundaliPanditPrintsRemaining += 5;
      next.kundaliPanditPrintsTotal += 5;
      next.kundaliPanditProfile = {
        ...next.kundaliPanditProfile,
        enabled: true,
      };
    }

    persistState(next);
  },

  // ---- VEDIC CALENDAR 2-TIER 5-PRINT CONSUMABLE PACKS (₹20 PERSONAL / ₹99 BUSINESS CUSTOM AD) ----
  getCalendarPrintQuota(): {
    personalRemaining: number;
    personalTotal: number;
    businessRemaining: number;
    businessTotal: number;
    hasUnlimitedBusiness: boolean;
  } {
    const s = loadState();
    return {
      personalRemaining: s.calendarPersonalPrintsRemaining,
      personalTotal: s.calendarPersonalPrintsTotal,
      businessRemaining: s.calendarBusinessPrintsRemaining,
      businessTotal: s.calendarBusinessPrintsTotal,
      hasUnlimitedBusiness: this.isAcharya(),
    };
  },

  grantCalendarPrintPack(sku: CalendarPrintPackSku, orderId: string, channel: string) {
    this.applyVerifiedPlan(sku, orderId, channel);
  },

  /**
   * Grants +1 free single-month personal trial print credit after watching an opt-in Rewarded Video Ad.
   */
  grantRewardedTrialCalendarPrint() {
    const s = loadState();
    persistState({
      ...s,
      calendarPersonalPrintsRemaining: s.calendarPersonalPrintsRemaining + 1,
      calendarPersonalPrintsTotal: s.calendarPersonalPrintsTotal + 1,
    });
  },

  getPosterStudioQuota(): {
    hasUnlimited: boolean;
    creditsRemaining: number;
    hasAdPass: boolean;
    canExport: boolean;
  } {
    const s = loadState();
    const now = Date.now();
    const hasUnlimited =
      this.isProOrHigher() ||
      this.hasStatusVipPass() ||
      Boolean(s.royalVideoPassUntil && s.royalVideoPassUntil > now) ||
      Boolean(s.festivalPosterPassUntil && s.festivalPosterPassUntil > now);
    const creditsRemaining = Math.max(0, s.posterStudioCredits || 0) + shubhPackLeft(s, now).poster;
    return {
      hasUnlimited,
      creditsRemaining,
      hasAdPass: false,
      canExport: hasUnlimited || creditsRemaining > 0,
    };
  },

  grantPosterStudioAdCredit(count = 1) {
    const s = loadState();
    persistState({
      ...s,
      posterStudioCredits: Math.max(0, s.posterStudioCredits || 0) + count,
    });
  },

  consumePosterStudioCredit(): {
    ok: boolean;
    unlimited: boolean;
    remaining: number;
  } {
    const q = this.getPosterStudioQuota();
    if (q.hasUnlimited) {
      return { ok: true, unlimited: true, remaining: 999 };
    }
    const s = loadState();
    // The pack goes first: it has an end date, an ad credit has none
    if (shubhPackLeft(s).poster > 0) {
      persistState({ ...s, statusPackPosterCredits: s.statusPackPosterCredits - 1 });
      return { ok: true, unlimited: false, remaining: q.creditsRemaining - 1 };
    }
    if (s.posterStudioCredits > 0) {
      persistState({ ...s, posterStudioCredits: s.posterStudioCredits - 1 });
      return { ok: true, unlimited: false, remaining: q.creditsRemaining - 1 };
    }
    return { ok: false, unlimited: false, remaining: 0 };
  },

  hasFestivalPosterPass(): boolean {
    return this.getPosterStudioQuota().canExport;
  },

  getVideoStudioQuota(): {
    hasUnlimited: boolean;
    creditsRemaining: number;
    canExport: boolean;
  } {
    const s = loadState();
    const hasUnlimited =
      this.isProOrHigher() ||
      this.hasStatusVipPass() ||
      Boolean(s.royalVideoPassUntil && s.royalVideoPassUntil > Date.now());
    const creditsRemaining = Math.max(0, s.videoStudioCredits || 0) + shubhPackLeft(s).video;
    return {
      hasUnlimited,
      creditsRemaining,
      canExport: hasUnlimited || creditsRemaining > 0,
    };
  },

  grantVideoStudioAdCredit(count = 1) {
    const s = loadState();
    persistState({
      ...s,
      videoStudioCredits: Math.max(0, s.videoStudioCredits || 0) + count,
    });
  },

  consumeVideoStudioCredit(): {
    ok: boolean;
    unlimited: boolean;
    remaining: number;
  } {
    const q = this.getVideoStudioQuota();
    if (q.hasUnlimited) {
      return { ok: true, unlimited: true, remaining: 999 };
    }
    const s = loadState();
    if (shubhPackLeft(s).video > 0) {
      persistState({ ...s, statusPackVideoCredits: s.statusPackVideoCredits - 1 });
      return { ok: true, unlimited: false, remaining: q.creditsRemaining - 1 };
    }
    if (s.videoStudioCredits > 0) {
      persistState({ ...s, videoStudioCredits: s.videoStudioCredits - 1 });
      return { ok: true, unlimited: false, remaining: q.creditsRemaining - 1 };
    }
    return { ok: false, unlimited: false, remaining: 0 };
  },

  hasRoyalVideoPass(): boolean {
    return this.getVideoStudioQuota().canExport;
  },

  /** Epoch ms when the Shubh Pack ends, or null when nothing of it is left. */
  getShubhPackUntil(): number | null {
    const left = shubhPackLeft(loadState());
    return left.poster + left.video > 0 ? left.until : null;
  },

  /** Status VIP (3 or 6 months or a year): unlimited Status Studio photos and videos. */
  hasStatusVipPass(): boolean {
    const until = loadState().statusVipPassUntil;
    return typeof until === 'number' && until > Date.now();
  },

  /** Epoch ms when Status VIP ends, or null when it is not active. */
  getStatusVipUntil(): number | null {
    const until = loadState().statusVipPassUntil;
    return typeof until === 'number' && until > Date.now() ? until : null;
  },

  hasFamilyTithiSheetPass(): boolean {
    if (this.isProOrHigher()) return true;
    const s = loadState();
    if (s.unlockedFamilyTithiSheet) return true;
    return this.hasRewardedPass('family_tithi_sheet_pdf');
  },

  /**
   * Panchang book PDF (Panji page). Reading the book on screen is always free;
   * saving / sharing it as PDF needs PRO or one rewarded ad (24-hour pass), like the other PDFs.
   */
  getPanchangBookPdfAccess(): { allowed: boolean; via: 'pro' | 'rewarded' | 'locked' } {
    if (this.isProOrHigher()) return { allowed: true, via: 'pro' };
    if (this.hasRewardedPass(PANCHANG_BOOK_PDF_PASS)) return { allowed: true, via: 'rewarded' };
    return { allowed: false, via: 'locked' };
  },

  /**
   * Complete Google Play Store Data-Safety compliant local user data wipe.
   */
  deleteAllLocalUserData() {
    const store = getBrowserStorage();
    if (store) {
      try {
        const keysToRemove: string[] = [];
        for (let i = 0; i < store.length; i++) {
          const k = store.key(i);
          if (
            k &&
            (k.startsWith('divyajyoti_') ||
              k.startsWith('dj_') ||
              k.startsWith('kalia_') ||
              k.startsWith('palm_') ||
              k.startsWith('vedic_watch_') ||
              k.startsWith('settings_bell_'))
          ) {
            keysToRemove.push(k);
          }
        }
        keysToRemove.forEach((k) => store.removeItem(k));
      } catch {
        /* ignore */
      }
    }
    clearBigStore();
    // Own mantra recordings and own alarm tones live in IndexedDB.
    try {
      const idb = typeof indexedDB !== 'undefined' ? indexedDB : undefined;
      for (const name of LOCAL_AUDIO_DATABASES) idb?.deleteDatabase(name);
    } catch {
      /* ignore */
    }
    persistState(defaultState());
  },

  consumeCalendarPrintCredit(mode: 'personal' | 'business'): {
    ok: boolean;
    remaining: number;
    total: number;
    unlimited?: boolean;
    reason?: 'limit_reached';
  } {
    if (this.isAcharya()) {
      return { ok: true, remaining: 999, total: 999, unlimited: true };
    }
    const s = loadState();
    if (mode === 'personal') {
      if (s.calendarPersonalPrintsRemaining <= 0) {
        return {
          ok: false,
          remaining: 0,
          total: s.calendarPersonalPrintsTotal,
          reason: 'limit_reached',
        };
      }
      const nextRem = s.calendarPersonalPrintsRemaining - 1;
      persistState({ ...s, calendarPersonalPrintsRemaining: nextRem });
      return {
        ok: true,
        remaining: nextRem,
        total: s.calendarPersonalPrintsTotal,
      };
    }

    // mode === 'business'
    if (s.calendarBusinessPrintsRemaining <= 0) {
      return {
        ok: false,
        remaining: 0,
        total: s.calendarBusinessPrintsTotal,
        reason: 'limit_reached',
      };
    }
    const nextRem = s.calendarBusinessPrintsRemaining - 1;
    persistState({ ...s, calendarBusinessPrintsRemaining: nextRem });
    return {
      ok: true,
      remaining: nextRem,
      total: s.calendarBusinessPrintsTotal,
    };
  },

  getCalendarBusinessProfile(): CalendarBusinessAdProfile {
    return loadState().calendarBusinessProfile;
  },

  updateCalendarBusinessProfile(patch: Partial<CalendarBusinessAdProfile>) {
    const s = loadState();
    const safeLogo =
      patch.logoDataUrl && patch.logoDataUrl.length <= 180000
        ? patch.logoDataUrl
        : patch.logoDataUrl === ''
        ? ''
        : s.calendarBusinessProfile.logoDataUrl;
    const safePhoto =
      patch.photoDataUrl && patch.photoDataUrl.length <= 180000
        ? patch.photoDataUrl
        : patch.photoDataUrl === ''
        ? ''
        : s.calendarBusinessProfile.photoDataUrl;
    persistState({
      ...s,
      calendarBusinessProfile: {
        ...s.calendarBusinessProfile,
        ...patch,
        logoDataUrl: safeLogo,
        photoDataUrl: safePhoto,
      },
    });
  },

  resetSandboxState() {
    persistState(defaultState());
  },
};
