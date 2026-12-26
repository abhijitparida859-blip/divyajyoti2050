import {
  PlanSku,
  CalendarPrintPackSku,
  STATUS_PACK_POSTER_CREDITS,
  STATUS_PACK_VIDEO_CREDITS,
  STATUS_VALID_DAYS,
  STATUS_VIP_PLANS,
  SubscriptionTier,
  findPlanByPlayProductId,
  formatPlanPrice,
  getPlanBySku,
} from './plans';
import { BillingCheckoutResult, executeCheckout, finishPurchase, queryPlayPurchases, setTokenCheck } from './billingBridge';
import { addPass, cleanPasses, findPass, hasLive, isLive, isPassSku, isProSku, panditPassOf, takeFromPass, type OwnedPass, type PassNeed, type PassPage } from './passes';
import { areAdsOff, isAppAllFree } from './freeForNow';
import { brandName, printedBrand } from './acharyaBrand';
import { KUNDALI_BOOK_SKUS, WHOLE_TAB_LOCK, parsePersonKey, personOnly, planFitsKey, samePerson, toolPassKey, type ToolLockId } from './toolLocks';
import { parsePictures, splitCommerce, withPictures } from './commerceParts';
import { COMMERCE_PICTURES_KEY, VAULT_KEY, bigStore, bigStoreReady, clearBigStore, loadBigList, saveBigList, stillInLocal } from '../storage/bigStore';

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
  /** Google Play's own mark of this purchase, so the same one is never given twice. */
  token?: string;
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
  vault: VaultKundaliProfile[];
  // Sachet & referral unlocks
  unlockedFullPdfKeys: string[];
  unlockedYearPdfKeys: string[];
  unlockedMahaPdfKeys: string[];
  // Kundali Pandit / Cyber-Cafe 5-Customer Commercial Print Pack (₹99)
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
  videoStudioCredits: number;
  statusVipPassUntil: number | null;
  statusPackPosterCredits: number;
  statusPackVideoCredits: number;
  statusPackUntil: number | null;
  // 24-hour opt-in rewarded ad unlocks (key -> expiry epoch ms)
  rewardedPasses: Record<string, number>;
  /** Bought passes (passes.ts): Milan, pandit, family, Planner, palm, and what PRO holds. */
  passes: OwnedPass[];
  acharyaBranding: AcharyaBranding;
  orders: OrderRecord[];
}

const STORAGE_KEY = 'divyajyoti_commerce_v1';
const COMMERCE_EVENT = 'dj:commerce-updated';
const LOAD_PROFILE_EVENT = 'dj:load-vault-profile';
const OPEN_MODAL_EVENT = 'dj:open-commerce-modal';
const OPEN_WELCOME_EVENT = 'dj:open-welcome-modal';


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
    vault: [],
    unlockedFullPdfKeys: [],
    unlockedYearPdfKeys: [],
    unlockedMahaPdfKeys: [],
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
    videoStudioCredits: 0,
    statusVipPassUntil: null,
    statusPackPosterCredits: 0,
    statusPackVideoCredits: 0,
    statusPackUntil: null,
    rewardedPasses: {},
    passes: [],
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

/** The pandit's details. Older versions kept a second copy of them; the one with a name counts. */
function ownBrand(parsed: Record<string, unknown>): Partial<AcharyaBranding> {
  const a = (parsed.acharyaBranding || {}) as AcharyaBranding;
  const b = (parsed.kundaliPanditProfile || {}) as AcharyaBranding;
  const named = (x: AcharyaBranding) => !!(x.studioName || x.astrologerName);
  return !named(a) && named(b) ? b : a;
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
      acharyaBranding: { ...fallback.acharyaBranding, ...ownBrand(parsed as Record<string, unknown>) },
      calendarBusinessProfile: {
        ...fallback.calendarBusinessProfile,
        ...(parsed.calendarBusinessProfile || {}),
      },
      calendarPersonalPrintsRemaining: Math.max(0, Number(parsed.calendarPersonalPrintsRemaining) || 0),
      calendarPersonalPrintsTotal: Math.max(0, Number(parsed.calendarPersonalPrintsTotal) || 0),
      calendarBusinessPrintsRemaining: Math.max(0, Number(parsed.calendarBusinessPrintsRemaining) || 0),
      calendarBusinessPrintsTotal: Math.max(0, Number(parsed.calendarBusinessPrintsTotal) || 0),
      vault: Array.isArray(parsed.vault) ? parsed.vault : [],
      unlockedFullPdfKeys: Array.isArray(parsed.unlockedFullPdfKeys) ? parsed.unlockedFullPdfKeys : [],
      unlockedYearPdfKeys: Array.isArray(parsed.unlockedYearPdfKeys) ? parsed.unlockedYearPdfKeys : [],
      unlockedMahaPdfKeys: Array.isArray(parsed.unlockedMahaPdfKeys) ? parsed.unlockedMahaPdfKeys : [],
      posterStudioCredits: Math.max(0, Number(parsed.posterStudioCredits) || 0),
      videoStudioCredits: Math.max(0, Number(parsed.videoStudioCredits) || 0),
      statusVipPassUntil: typeof parsed.statusVipPassUntil === 'number' ? parsed.statusVipPassUntil : null,
      statusPackPosterCredits: Math.max(0, Number(parsed.statusPackPosterCredits) || 0),
      statusPackVideoCredits: Math.max(0, Number(parsed.statusPackVideoCredits) || 0),
      statusPackUntil: typeof parsed.statusPackUntil === 'number' ? parsed.statusPackUntil : null,
      rewardedPasses: parsed.rewardedPasses && typeof parsed.rewardedPasses === 'object' ? parsed.rewardedPasses : {},
      passes: cleanPasses(parsed.passes),
      tier: parsed.tier === 'pro' ? 'pro' : 'free',
      orders: Array.isArray(parsed.orders) ? parsed.orders : [],
    };
    // Auto-expire timed subscriptions cleanly
    if (merged.tier !== 'free' && !((merged.tierExpiresAt ?? 0) > Date.now())) {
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

/** May it be made, does the app's stamp stay on it, and through what. */
export interface PdfAccess {
  allowed: boolean;
  watermark: boolean;
  via: 'pro' | 'sachet' | 'pass' | 'pandit_pack' | 'rewarded' | 'locked';
  /** The pandit's own name goes on it. */
  brand?: boolean;
}
const OPEN: PdfAccess = { allowed: true, watermark: false, via: 'pro' };
const BY_AD: PdfAccess = { allowed: true, watermark: true, via: 'rewarded' };
const LOCKED: PdfAccess = { allowed: false, watermark: true, via: 'locked' };
const fromPass = (fit: ReturnType<typeof findPass>): PdfAccess | null =>
  fit ? { ...OPEN, via: fit.brand ? 'pandit_pack' : 'pass', brand: fit.brand } : null;

/** PDFs that open with one ad each. */
export type AdPdfKind = 'panchang_book' | 'muhurta' | 'puja' | 'family' | 'japa' | 'dhyana' | 'graha' | 'palm';
/** One ad opens this one sheet, not every sheet of its kind. */
export const adDocKey = (kind: string, doc: string): string => `${kind}@${doc}`;
export const MUHURTA_LONG_SCAN_AD = 'muhurta_long_scan';
const WEDDING_AD_WAIT = 'wedding_card_wait';
const WEDDING_AD_GAP_MIN = 10;

// ── A purchase that is under way ──
const PENDING_KEY = 'divyajyoti_purchase_pending_v1';
type Pending = { sku: PlanSku; profileKey?: string };
function readPending(): Pending[] {
  try {
    const list = JSON.parse(getBrowserStorage()?.getItem(PENDING_KEY) || '[]');
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}
/** Notes one (a new one of the same item takes the place of the old), or with null forgets it. */
function notePending(p: Pending | null, done?: PlanSku) {
  const rest = readPending().filter((x) => x.sku !== (p?.sku ?? done));
  try {
    getBrowserStorage()?.setItem(PENDING_KEY, JSON.stringify(p ? [...rest, p] : rest));
  } catch {
    /* the purchase itself goes on */
  }
}
const pendingFor = (sku: PlanSku) => readPending().find((p) => p.sku === sku)?.profileKey;

/** Timed passes stay with Google Play until they end, so they come back after a new installation. */
const keepsAtPlay = (sku: PlanSku): boolean => (getPlanBySku(sku)?.durationDays ?? null) !== null;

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

  // ---- ENTITLEMENT PREDICATES ----
  getActiveTier(): SubscriptionTier {
    const s = loadState();
    return s.tier === 'pro' && (s.tierExpiresAt ?? 0) > Date.now() ? 'pro' : 'free';
  },

  /** PRO: no ads, and all that an ad opens is open. Big books and own names are asked for apart. */
  isProOrHigher(): boolean {
    return isAppAllFree() || this.getActiveTier() === 'pro';
  },

  isAdFree(): boolean {
    return areAdsOff() || this.isProOrHigher();
  },

  /** No ads on this page: the whole app is free of them, or a pass of this page is running. */
  isPageAdFree(page: string): boolean {
    if (this.isAdFree()) return true;
    if (page === 'panjika') return this.isPanjikaAdFree();
    const passes = loadState().passes;
    if (page === 'todo') return hasLive(passes, (g) => g.kind === 'planner');
    if (page === 'jataka') return hasLive(passes, (g) => (g.kind === 'people' && g.noAds) || (g.kind === 'pandit' && g.pages.includes('kundali')));
    if (page === 'milan') return hasLive(passes, (g) => g.kind === 'milan' || (g.kind === 'pandit' && g.pages.includes('milan')));
    return false;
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
    // Never longer than a day from now, also when the phone's clock was turned back
    const left = (s.rewardedPasses[passKey] ?? 0) - Date.now();
    return left > 0 && left <= 24 * 3600 * 1000 + 5 * 60 * 1000;
  },

  grantRewardedPass(passKey: string, durationHours = 24) {
    const s = loadState();
    const expiry = Date.now() + durationHours * 3600 * 1000;
    persistState({
      ...s,
      // Passes that are over are dropped, so the list never grows
      rewardedPasses: { ...Object.fromEntries(Object.entries(s.rewardedPasses).filter(([, until]) => until > Date.now())), [passKey]: expiry },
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
    if (this.isProOrHigher() || this.hasRewardedPass(toolPassKey(id))) return true;
    const passes = loadState().passes;
    if (id.startsWith('milan:')) {
      if (hasLive(passes, (g) => g.kind === 'milan') || panditPassOf(passes, 'milan')) return true;
      return !!ownerKey && !!findPass(passes, { of: 'match', couple: ownerKey });
    }
    if (hasLive(passes, (g) => g.kind === 'people') || panditPassOf(passes, 'kundali')) return true;
    return !!ownerKey && this.hasKundaliBook(ownerKey);
  },

  /** False only for a Kundali section that is locked as a whole. */
  canAccessJatakaTab(tabId: string, profileKey?: string): boolean {
    const lock = WHOLE_TAB_LOCK[tabId];
    return !lock || this.isToolOpen(lock, profileKey);
  },

  canExportKundaliPdf(mode: 'short' | 'full' | 'year' | 'maha', profileKey: string, year?: number): PdfAccess {
    if (isAppAllFree()) return OPEN;
    const s = loadState();
    const list = mode === 'full' ? s.unlockedFullPdfKeys : mode === 'maha' ? s.unlockedMahaPdfKeys : mode === 'year' ? s.unlockedYearPdfKeys : [];
    // The year book belongs to its one year
    const wanted = year || new Date().getFullYear();
    if (list.some((k) => samePerson(k, profileKey) && (mode !== 'year' || (parsePersonKey(k)?.year ?? wanted) === wanted))) return { ...OPEN, via: 'sachet' };
    if (mode === 'short') {
      const own = panditPassOf(s.passes, 'kundali');
      if (own) return { ...OPEN, via: 'pandit_pack', brand: true };
      if (this.isProOrHigher() || this.hasKundaliBook(profileKey)) return OPEN;
      if (hasLive(s.passes, (g) => g.kind === 'people')) return { ...OPEN, via: 'pass' };
      return this.hasRewardedPass(adDocKey('short_pdf', profileKey)) ? BY_AD : LOCKED;
    }
    return fromPass(findPass(s.passes, { of: 'book', person: profileKey, mode })) ?? LOCKED;
  },

  getMilanPdfAccess(edition: 'grantha_4p' | 'love_2p' | 'summary_1p', pairKey: string): PdfAccess {
    if (isAppAllFree()) return OPEN;
    const pass = fromPass(findPass(loadState().passes, { of: 'match', couple: pairKey }));
    // The 1-page sheet never takes a place of a pass
    if (edition === 'summary_1p') {
      if (pass?.brand) return pass;
      if (this.isProOrHigher() || pass) return { ...OPEN, via: pass ? 'pass' : 'pro' };
      return this.hasRewardedPass(adDocKey('milan_summary_pdf', pairKey)) ? BY_AD : LOCKED;
    }
    return pass ?? LOCKED;
  },

  /**
   * The wedding card maker. A photo card opens with one ad (one card, the next after 10 minutes), the card
   * PDF with any Milan pass, videos and the moving card with the bigger ones, never with an ad.
   */
  getWeddingInviteAccess(what: 'card' | 'pdf' | 'video', wedding: string): PdfAccess {
    if (isAppAllFree()) return OPEN;
    const passes = loadState().passes;
    return fromPass(findPass(passes, what === 'video' ? { of: 'video', wedding } : { of: 'card', wedding })) ?? LOCKED;
  },

  /** Minutes until the next wedding photo card may be opened with an ad; 0: now. */
  weddingAdWaitMinutes(): number {
    const until = loadState().rewardedPasses[WEDDING_AD_WAIT] ?? 0;
    const left = until - Date.now();
    return left > 0 && left <= WEDDING_AD_GAP_MIN * 60000 ? Math.ceil(left / 60000) : 0;
  },

  noteWeddingAd() {
    this.grantRewardedPass(WEDDING_AD_WAIT, WEDDING_AD_GAP_MIN / 60);
  },

  /** Call after a PDF, card or video was really saved or sent: it takes its place in the pass, once. */
  takeFromPasses(need: PassNeed) {
    if (isAppAllFree()) return;
    const s = loadState();
    const passes = takeFromPass(s.passes, need);
    if (passes) persistState({ ...s, passes });
  },

  /** What is left of the running passes of a page, for the user to read. */
  livePasses(): OwnedPass[] {
    return loadState().passes.filter((p) => isLive(p));
  },

  /** Good days for my Rashi: 30 days free, more with one ad. */
  canScanMuhurtaDays(days: number): boolean {
    return days <= 30 || this.isProOrHigher() || !!panditPassOf(loadState().passes) || this.hasRewardedPass(MUHURTA_LONG_SCAN_AD);
  },

  /** 6 dials are free; one ad opens one more for 24 hours, the Planner pass all. */
  canUseWatchLogo(logoId: string, freeIds: Set<string>): boolean {
    if (freeIds.has(logoId) || this.isProOrHigher()) return true;
    return hasLive(loadState().passes, (g) => g.kind === 'planner') || this.hasRewardedPass(adDocKey('watch_dial', logoId));
  },

  /**
   * PDFs that cost one ad each: the ad opens this one sheet (saving, sending, printing) for a day.
   * The Muhurta sheet and the Puja card are inside every pandit pass.
   */
  getAdPdfAccess(kind: AdPdfKind, doc: string): PdfAccess {
    if (this.isProOrHigher()) return OPEN;
    const passes = loadState().passes;
    if (kind === 'palm') {
      const pack = findPass(passes, { of: 'palm', doc });
      if (pack) return { ...OPEN, via: 'pass' };
    }
    if ((kind === 'muhurta' || kind === 'puja') && panditPassOf(passes)) return { ...OPEN, via: 'pandit_pack', brand: true };
    return this.hasRewardedPass(adDocKey(kind, doc)) ? BY_AD : LOCKED;
  },

  /** Has this user a pandit pass now (the one of this page, or any)? Then the own name is printed. */
  hasPanditPass(page?: PassPage): boolean {
    return isAppAllFree() || !!panditPassOf(loadState().passes, page);
  },

  /**
   * The pandit's details for a PDF. For a book or match its own access decides: the last book of a try
   * pack keeps the name also after the pack is used up.
   */
  getActiveAcharyaBranding(page?: PassPage, access?: PdfAccess): AcharyaBranding | null {
    const brand = loadState().acharyaBranding;
    if (!brand.enabled || !brandName(brand)) return null;
    return (access ? isAppAllFree() || !!access.brand : this.hasPanditPass(page)) ? printedBrand(brand) : null;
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
  saveVaultProfile(profile: Omit<VaultKundaliProfile, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }): {
    ok: boolean;
    profile?: VaultKundaliProfile;
  } {
    const s = loadState();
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

  // ---- PURCHASE FLOW (Google Play asks who pays; the app itself wants no name, mail or phone) ----
  async purchasePlan(sku: PlanSku, profileKey?: string): Promise<BillingCheckoutResult> {
    const plan = getPlanBySku(sku);
    if (!plan) return { success: false, channel: 'sandbox_preview', reason: 'failed' };
    // Never take money for a book without knowing whose it is
    if (!planFitsKey(sku, profileKey)) return { success: false, channel: 'sandbox_preview', reason: 'no_person' };
    // Kept until the purchase is done: a payment that is confirmed later still finds its person
    notePending({ sku, profileKey });
    const s = loadState();
    const res = await executeCheckout({ plan, userId: s.account.uid, profileKey });
    if (!res.success) {
      if (res.reason !== 'pending') notePending(null, sku);
      return res;
    }
    const token = res.receiptToken;
    // Read afresh: coming back from Google Play, restoreFromPlay may have given this very purchase already
    if (!token || !loadState().orders.some((o) => o.token === token)) {
      this.applyVerifiedPlan(sku, res.orderId || `ORD-${Date.now()}`, res.channel, profileKey, { token });
    }
    if (token) void finishPurchase(token, !keepsAtPlay(sku));
    notePending(null, sku);
    return res;
  },

  /**
   * Purchases Google Play knows and this phone does not: paid while the app was closed, confirmed late, or
   * made before the app was installed anew. A pass comes back with its first day; what is over is handed
   * back to Play, so it can be bought again. Returns how many came back.
   */
  async restoreFromPlay(): Promise<{ reached: boolean; restored: PlanSku[] }> {
    const list = await queryPlayPurchases();
    if (!list) return { reached: false, restored: [] };
    const restored: PlanSku[] = [];
    for (const p of list) {
      const plan = findPlanByPlayProductId(p.productId);
      if (!plan) continue;
      const keeps = keepsAtPlay(plan.sku);
      const over = keeps && plan.durationDays !== null && p.time > 0 && p.time + plan.durationDays * 86400 * 1000 <= Date.now();
      if (over) {
        // Bought again in time, the days that were left still run on this phone
        void finishPurchase(p.token, true);
        continue;
      }
      if (!loadState().orders.some((o) => o.token === p.token)) {
        const who = pendingFor(plan.sku);
        if (!planFitsKey(plan.sku, who)) continue; // asked again on the page of the person
        this.applyVerifiedPlan(plan.sku, p.orderId || `RESTORE-${Date.now()}`, 'android_play_billing', who, { token: p.token, from: keeps ? p.time : undefined });
        restored.push(plan.sku);
        notePending(null, plan.sku);
      }
      void finishPurchase(p.token, !keeps);
    }
    return { reached: true, restored };
  },

  applyVerifiedPlan(sku: PlanSku, orderId: string, channel: string, profileKey?: string, play: { token?: string; from?: number } = {}) {
    const plan = getPlanBySku(sku);
    if (!plan) return;
    const s = loadState();
    // A pass that comes back from Google Play began on the day it was bought
    const now = play.from && play.from < Date.now() ? play.from : Date.now();
    const amountLabel = formatPlanPrice(plan);
    const order: OrderRecord = {
      orderId,
      sku,
      channel,
      amountLabel,
      purchasedAt: new Date().toISOString(),
      profileKey,
      token: play.token,
    };

    const next: CommerceState = {
      ...s,
      orders: [order, ...s.orders].slice(0, 200),
    };

    if (isPassSku(sku)) {
      next.passes = addPass(next.passes.filter((p) => isLive(p)), sku, now);
      if (isProSku(sku)) {
        const base = Math.max(now, next.tier === 'pro' ? next.tierExpiresAt ?? 0 : 0);
        next.tier = 'pro';
        next.tierExpiresAt = base + (plan.durationDays ?? 0) * 86400 * 1000;
      }
    } else if (KUNDALI_BOOK_SKUS.includes(sku)) {
      if (profileKey) {
        const who = personOnly(profileKey);
        const year = parsePersonKey(profileKey)?.year ?? new Date().getFullYear();
        const add = (list: string[], key: string) => Array.from(new Set([...list, key]));
        if (sku !== 'pdf_year_365' && sku !== 'pdf_maha_199') next.unlockedFullPdfKeys = add(next.unlockedFullPdfKeys, who);
        if (sku !== 'pdf_full_life' && sku !== 'pdf_maha_199') next.unlockedYearPdfKeys = add(next.unlockedYearPdfKeys, `${who}|${year}`);
        if (sku === 'pdf_maha_199' || sku === 'pdf_three_299') next.unlockedMahaPdfKeys = add(next.unlockedMahaPdfKeys, who);
      }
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
      hasUnlimitedBusiness: isAppAllFree(),
    };
  },

  grantCalendarPrintPack(sku: CalendarPrintPackSku, orderId: string, channel: string) {
    this.applyVerifiedPlan(sku, orderId, channel);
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
      this.hasStatusVipPass();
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

  getVideoStudioQuota(): {
    hasUnlimited: boolean;
    creditsRemaining: number;
    canExport: boolean;
  } {
    const s = loadState();
    const hasUnlimited =
      this.isProOrHigher() ||
      this.hasStatusVipPass();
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

  /** Shop name and number on a greeting: only with VIP or PRO (owner, 23 Dec 2026). */
  canPrintShopOnGreeting(): boolean {
    return this.isProOrHigher() || this.hasStatusVipPass();
  },

  /** Epoch ms when Status VIP ends, or null when it is not active. */
  getStatusVipUntil(): number | null {
    const until = loadState().statusVipPassUntil;
    return typeof until === 'number' && until > Date.now() ? until : null;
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
    if (isAppAllFree()) {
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

setTokenCheck((token) => loadState().orders.some((o) => o.token === token));
