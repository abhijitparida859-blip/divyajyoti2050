import React from 'react';
import { describe, it, expect, beforeEach } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { I18nProvider } from '../localization/i18n';
import { findPersonalMuhurtas } from '../core/muhurta/muhurta_finder_engine';
import { COMMERCIAL_PLANS, formatPlanPrice, getPlanBySku } from '../core/commerce/plans';
import { buildProfileKey, entitlementService } from '../core/commerce/entitlementService';
import { toolPassKey } from '../core/commerce/toolLocks';
import { SmartBannerAd } from '../components/commerce/SmartBannerAd';
import { WelcomeOnboardingModal } from '../components/commerce/WelcomeOnboardingModal';
import { PaidAccountCaptureModal } from '../components/commerce/PaidAccountCaptureModal';
import { KundaliPrintView } from '../components/jataka/KundaliPrintView';
import { calculateBirthChart, parseDateTimeWithTimezone } from '../core/jataka/kundali_engine';

function installMemoryStorage() {
  const store = new Map<string, string>();
  (globalThis as unknown as { localStorage: Storage }).localStorage = {
    get length() { return store.size; },
    clear() { store.clear(); },
    getItem(k: string) { return store.has(k) ? store.get(k)! : null; },
    key(i: number) { return Array.from(store.keys())[i] ?? null; },
    removeItem(k: string) { store.delete(k); },
    setItem(k: string, v: string) { store.set(k, String(v)); },
  };
}

describe('Commercial Engine, Cloud Vault, Acharya Branding & Personal Muhurta Finder', () => {
  beforeEach(() => {
    installMemoryStorage();
    entitlementService.resetSandboxState();
  });

  it('finds real auspicious Vivaha & Business Muhurtas excluding Rikta tithis & Amavasya', () => {
    // Odisha gives no wedding day while Guru is in Simha (31 Oct 2026 - 25 Jan 2027); New Delhi does
    const inSimha = { eventType: 'vivaha' as const, startDate: new Date(2026, 10, 1), scanDays: 80, natalNakshatraIndex: 25, natalMoonSignIndex: 11 };
    expect(findPersonalMuhurtas({ ...inSimha, lat: 19.8135, lon: 85.8312 }).candidates).toHaveLength(0);
    expect(findPersonalMuhurtas({ ...inSimha, lat: 28.6139, lon: 77.209 }).candidates.length).toBeGreaterThan(0);
    const start = new Date(2027, 0, 26);
    const vivaha = findPersonalMuhurtas({
      eventType: 'vivaha',
      startDate: start,
      scanDays: 90,
      lat: 19.8135,
      lon: 85.8312,
      natalNakshatraIndex: 25, // Uttara Bhadrapada
      natalMoonSignIndex: 11,  // Meena
    });
    expect(vivaha.scannedDays).toBe(90);
    expect(vivaha.candidates.length).toBeGreaterThan(0);
    const forbiddenTithis = new Set([4, 9, 14, 19, 24, 29, 30]);
    for (const c of vivaha.candidates) {
      expect(forbiddenTithis.has(c.tithiNum)).toBe(false);
      expect(c.weekdayIndex).not.toBe(2); // No Tuesday
      expect(c.weekdayIndex).not.toBe(6); // No Saturday
      expect(c.score).toBeGreaterThanOrEqual(64);
      expect(c.reasons.or.length).toBeGreaterThan(5);
      expect(c.reasons.hi.length).toBeGreaterThan(5);
      expect(c.reasons.en.length).toBeGreaterThan(5);
    }
  });

  it('verifies commercial catalog India INR & Global USD pricing matches approved blueprint', () => {
    const proAnnual = getPlanBySku('pro_annual')!;
    const acharyaAnnual = getPlanBySku('acharya_annual')!;
    const fullPdf = getPlanBySku('pdf_full_life')!;
    const yearPdf = getPlanBySku('pdf_year_365')!;
    const milanPdf = getPlanBySku('pdf_milan_3p')!;
    expect(COMMERCIAL_PLANS.length).toBe(10);
    expect(formatPlanPrice(proAnnual, 'INR')).toBe('₹499');
    expect(formatPlanPrice(proAnnual, 'USD')).toBe('$24.99');
    expect(formatPlanPrice(acharyaAnnual, 'INR')).toBe('₹2,999');
    expect(formatPlanPrice(fullPdf, 'INR')).toBe('₹149');
    expect(formatPlanPrice(yearPdf, 'INR')).toBe('₹99');
    expect(formatPlanPrice(milanPdf, 'INR')).toBe('₹79');
  });

  it('enforces Free vs Rewarded Ad vs Sachet vs PRO vs Acharya entitlements & Vault quotas', () => {
    const key = buildProfileKey('Abhijit Parida', '2000-04-04', '00:15');

    // Guest Free baseline
    expect(entitlementService.getActiveTier()).toBe('free');
    expect(entitlementService.isAdFree()).toBe(false);
    expect(entitlementService.canAccessJatakaTab('overview')).toBe(true);
    expect(entitlementService.canAccessJatakaTab('kp')).toBe(false);
    expect(entitlementService.canExportKundaliPdf('short', key).allowed).toBe(false);
    expect(entitlementService.canExportKundaliPdf('full', key).allowed).toBe(false);
    expect(entitlementService.canScanMuhurtaDays(7)).toBe(true);
    expect(entitlementService.canScanMuhurtaDays(90)).toBe(false);

    // Free vault quota = 1
    const r1 = entitlementService.saveVaultProfile({
      nativeName: 'Abhijit Parida',
      dob: '2000-04-04',
      tob: '00:15',
      gender: 'male',
      locId: 'raghunathpur',
      locName: 'Raghunathpur',
      lat: 20.3167,
      lon: 86.1833,
      tz: 5.5,
    });
    expect(r1.ok).toBe(true);
    const r2 = entitlementService.saveVaultProfile({
      nativeName: 'Second Profile',
      dob: '1999-05-10',
      tob: '08:00',
      gender: 'female',
      locId: 'puri',
      locName: 'Puri',
      lat: 19.8135,
      lon: 85.8312,
      tz: 5.5,
    });
    expect(r2.ok).toBe(false);
    expect(r2.reason).toBe('quota_exceeded');

    // Opt-in Rewarded Ad pass unlocks 1 advance tab & short PDF for 24h
    entitlementService.grantRewardedPass(toolPassKey('kundali:kp'), 24);
    entitlementService.grantRewardedPass('short_pdf', 24);
    expect(entitlementService.canAccessJatakaTab('kp')).toBe(true);
    expect(entitlementService.isToolOpen('kundali:jaimini', key)).toBe(false);
    const shortAccess = entitlementService.canExportKundaliPdf('short', key);
    expect(shortAccess.allowed).toBe(true);
    expect(shortAccess.via).toBe('rewarded');

    // 3 Referrals grant 1 Free Full Life PDF Credit
    entitlementService.recordReferralInvite();
    entitlementService.recordReferralInvite();
    const ref3 = entitlementService.recordReferralInvite();
    expect(ref3.earnedCredit).toBe(true);
    expect(entitlementService.canExportKundaliPdf('full', key).via).toBe('credit');
    expect(entitlementService.consumeReferralPdfCredit(key)).toBe(true);
    expect(entitlementService.canExportKundaliPdf('full', key).via).toBe('sachet');

    // Soft sign-in preserves saved vault profiles
    entitlementService.signInAccount({ provider: 'google', displayName: 'Abhijit', email: 'abhijit@example.com' });
    expect(entitlementService.getState().account.isGuest).toBe(false);
    expect(entitlementService.getState().vault.length).toBe(1);

    // PRO Annual unlocks all tabs, ad-free, 90/365 Muhurta, 15 vault profiles, but NOT Acharya branding
    entitlementService.applyVerifiedPlan('pro_annual', 'TEST-PRO-1', 'sandbox_preview');
    expect(entitlementService.isAdFree()).toBe(true);
    expect(entitlementService.isToolOpen('kundali:jaimini', key)).toBe(true);
    expect(entitlementService.canScanMuhurtaDays(365)).toBe(true);
    expect(entitlementService.getVaultLimit()).toBe(15);
    expect(entitlementService.getActiveAcharyaBranding()).toBeNull();

    // Acharya Annual unlocks 500 vault profiles & custom studio PDF branding
    entitlementService.applyVerifiedPlan('acharya_annual', 'TEST-ACH-1', 'sandbox_preview');
    entitlementService.updateAcharyaBranding({
      enabled: true,
      studioName: 'Shri Jagannath Jyotish Kendra',
      astrologerName: 'Acharya S. Mishra',
      phone: '+91 9861000000',
      address: 'Puri, Odisha',
    });
    expect(entitlementService.getVaultLimit()).toBe(500);
    expect(entitlementService.getActiveAcharyaBranding()?.studioName).toBe('Shri Jagannath Jyotish Kendra');
  });

  it('strictly hides SmartBannerAd on Japa Mala, Meditation, and PRO/Acharya accounts', () => {
    localStorage.setItem('divyajyoti_lang', 'en');
    const htmlMala = renderToStaticMarkup(
      <I18nProvider><SmartBannerAd activeTab="mala" /></I18nProvider>
    );
    const htmlMed = renderToStaticMarkup(
      <I18nProvider><SmartBannerAd activeTab="meditation" /></I18nProvider>
    );
    const htmlCal = renderToStaticMarkup(
      <I18nProvider><SmartBannerAd activeTab="calendar" /></I18nProvider>
    );
    expect(htmlMala).toBe('');
    expect(htmlMed).toBe('');
    expect(htmlCal).toContain('Remove Ads');

    entitlementService.applyVerifiedPlan('pro_annual', 'TEST-PRO-2', 'sandbox_preview');
    const htmlCalPro = renderToStaticMarkup(
      <I18nProvider><SmartBannerAd activeTab="calendar" /></I18nProvider>
    );
    expect(htmlCalPro).toBe('');
  });

  it('renders Acharya White-Label Studio Name & Phone directly on exported Kundali A4 PDF', () => {
    localStorage.setItem('divyajyoti_lang', 'en');
    entitlementService.applyVerifiedPlan('acharya_annual', 'TEST-ACH-2', 'sandbox_preview');
    entitlementService.updateAcharyaBranding({
      enabled: true,
      studioName: 'Kalinga Jyotish Vidyapeeth',
      astrologerName: 'Pandit R. Panda',
      phone: '+91 9437000000',
      address: 'Bhubaneswar',
    });
    const dt = parseDateTimeWithTimezone('2000-04-04', '00:15', 5.5);
    const chart = calculateBirthChart('Abhijit Parida', dt, 20.3167, 86.1833, 'Raghunathpur', 'male', 5.5);
    const html = renderToStaticMarkup(
      <I18nProvider>
        <KundaliPrintView chartData={chart} onPrint={() => {}} mode="short" hideHeader />
      </I18nProvider>
    );
    expect(html).toContain('Kalinga Jyotish Vidyapeeth');
    expect(html).toContain('Pandit R. Panda');
    expect(html).toContain('+91 9437000000');
  });

  it('supports Guest Welcome Profile Photo & enforces Mandatory Account Capture on Paid Plan purchase', async () => {
    // 1. Fresh state starts in Guest Mode with welcomeSeen = false
    const initial = entitlementService.getState().account;
    expect(initial.isGuest).toBe(true);
    expect(initial.welcomeSeen).toBe(false);
    expect(entitlementService.hasVerifiedPaidProfile()).toBe(false);

    // 2. Guest saves welcome screen profile photo + city + name while remaining Guest
    entitlementService.updateUserProfile({
      displayName: 'Rohan',
      photoDataUrl: 'data:image/jpeg;base64,/9j/4AAQ',
      avatarPresetId: 'lotus',
      homeCity: 'Puri',
      homeState: 'Odisha',
      welcomeSeen: true,
    });
    const guestUpdated = entitlementService.getState().account;
    expect(guestUpdated.isGuest).toBe(true);
    expect(guestUpdated.displayName).toBe('Rohan');
    expect(guestUpdated.photoDataUrl).toContain('data:image/jpeg');
    expect(guestUpdated.welcomeSeen).toBe(true);
    expect(entitlementService.hasVerifiedPaidProfile()).toBe(false);

    // 3. Attempting paid plan while Guest triggers Mandatory Account Capture Handler
    (globalThis as unknown as { window?: unknown; document?: unknown }).window = {
      dispatchEvent: () => true,
      addEventListener: () => {},
      removeEventListener: () => {},
      setTimeout: globalThis.setTimeout.bind(globalThis),
      clearTimeout: globalThis.clearTimeout.bind(globalThis),
    };
    (globalThis as unknown as { document?: unknown }).document = {};

    // Cancelled account capture aborts checkout safely without charging
    let capturedSku = '';
    entitlementService.registerAccountCaptureHandler(async (plan) => {
      capturedSku = plan.sku;
      return false;
    });
    const cancelledRes = await entitlementService.purchasePlan('pro_annual');
    expect(capturedSku).toBe('pro_annual');
    expect(cancelledRes.success).toBe(false);
    expect(cancelledRes.cancelled).toBe(true);
    expect(entitlementService.getActiveTier()).toBe('free');

    // Completing account capture links verified user and completes paid plan checkout
    entitlementService.registerAccountCaptureHandler(async () => {
      entitlementService.signInAccount({
        provider: 'google',
        displayName: 'Rohan Das',
        email: 'rohan@gmail.com',
        homeCity: 'Puri',
      });
      return true;
    });
    const paidRes = await entitlementService.purchasePlan('pro_annual');
    expect(paidRes.success).toBe(true);
    expect(entitlementService.hasVerifiedPaidProfile()).toBe(true);
    expect(entitlementService.getActiveTier()).toBe('pro');

    entitlementService.registerAccountCaptureHandler(null);
    delete (globalThis as unknown as { document?: unknown }).document;

    // 4. Components stay cleanly SSR-safe across or, hi, en
    for (const lng of ['or', 'hi', 'en'] as const) {
      localStorage.setItem('divyajyoti_lang', lng);
      expect(() =>
        renderToStaticMarkup(
          <I18nProvider>
            <WelcomeOnboardingModal open={true} onClose={() => {}} />
            <PaidAccountCaptureModal />
          </I18nProvider>
        )
      ).not.toThrow();
    }
  });
});
