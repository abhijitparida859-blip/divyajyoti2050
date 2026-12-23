import React from 'react';
import { describe, it, expect, beforeEach } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { I18nProvider } from '../localization/i18n';
import { findPersonalMuhurtas } from '../core/muhurta/muhurta_finder_engine';
import { formatPlanPrice, getPlanBySku } from '../core/commerce/plans';
import { adDocKey, buildProfileKey, entitlementService } from '../core/commerce/entitlementService';
import { toolPassKey } from '../core/commerce/toolLocks';
import { WelcomeOnboardingModal } from '../components/commerce/WelcomeOnboardingModal';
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

  it('writes the prices in rupees', () => {
    expect(formatPlanPrice(getPlanBySku('pro_12m_999')!)).toBe('₹999');
    expect(formatPlanPrice(getPlanBySku('pandit_both_12m_4499')!)).toBe('₹4,499');
    expect(formatPlanPrice(getPlanBySku('pdf_full_life')!)).toBe('₹149');
  });

  it('free, one ad, PRO and a pandit pass open what they should, and Kundalis are saved without a limit', () => {
    const key = buildProfileKey('Abhijit Parida', '2000-04-04', '00:15');

    // Guest Free baseline
    expect(entitlementService.getActiveTier()).toBe('free');
    expect(entitlementService.isAdFree()).toBe(false);
    expect(entitlementService.canAccessJatakaTab('overview')).toBe(true);
    expect(entitlementService.canAccessJatakaTab('kp')).toBe(false);
    expect(entitlementService.canExportKundaliPdf('short', key).allowed).toBe(false);
    expect(entitlementService.canExportKundaliPdf('full', key).allowed).toBe(false);
    expect(entitlementService.canScanMuhurtaDays(30)).toBe(true);
    expect(entitlementService.canScanMuhurtaDays(90)).toBe(false);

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
    expect(r2.ok).toBe(true);
    expect(entitlementService.getState().vault.length).toBe(2);

    // Opt-in Rewarded Ad pass unlocks 1 advance tab & short PDF for 24h
    entitlementService.grantRewardedPass(toolPassKey('kundali:kp'), 24);
    entitlementService.grantRewardedPass(adDocKey('short_pdf', key), 24);
    expect(entitlementService.canAccessJatakaTab('kp')).toBe(true);
    expect(entitlementService.isToolOpen('kundali:jaimini', key)).toBe(false);
    const shortAccess = entitlementService.canExportKundaliPdf('short', key);
    expect(shortAccess.allowed).toBe(true);
    expect(shortAccess.via).toBe('rewarded');

    // PRO: no ads, every tool, long search, but no own pandit name
    entitlementService.applyVerifiedPlan('pro_12m_999', 'TEST-PRO-1', 'sandbox_preview');
    expect(entitlementService.isAdFree()).toBe(true);
    expect(entitlementService.isToolOpen('kundali:jaimini', key)).toBe(true);
    expect(entitlementService.canScanMuhurtaDays(365)).toBe(true);
    expect(entitlementService.getActiveAcharyaBranding()).toBeNull();

    // A pandit pass prints the own name on its page, and only there
    entitlementService.applyVerifiedPlan('pandit_kundali_1m_399', 'TEST-ACH-1', 'sandbox_preview');
    entitlementService.updateAcharyaBranding({
      enabled: true,
      studioName: 'Shri Jagannath Jyotish Kendra',
      astrologerName: 'Acharya S. Mishra',
      phone: '+91 9861000000',
      address: 'Puri, Odisha',
    });
    expect(entitlementService.getActiveAcharyaBranding('milan')).toBeNull();
    expect(entitlementService.getActiveAcharyaBranding('kundali')?.studioName).toBe('Shri Jagannath Jyotish Kendra');
  });

  it('renders Acharya White-Label Studio Name & Phone directly on exported Kundali A4 PDF', () => {
    localStorage.setItem('divyajyoti_lang', 'en');
    entitlementService.applyVerifiedPlan('pandit_kundali_try_199', 'TEST-ACH-2', 'sandbox_preview');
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

  it('keeps the own name and photo on the phone, and buying asks for no name, mail or phone', async () => {
    // 1. Fresh state starts in Guest Mode with welcomeSeen = false
    const initial = entitlementService.getState().account;
    expect(initial.isGuest).toBe(true);
    expect(initial.welcomeSeen).toBe(false);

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

    // 3. Buying goes straight to the shop
    const paidRes = await entitlementService.purchasePlan('pro_1m_149');
    expect(paidRes.success).toBe(true);
    expect(entitlementService.getActiveTier()).toBe('pro');
    expect(entitlementService.getState().account.displayName).toBe('Rohan');

    // 4. Components stay cleanly SSR-safe across or, hi, en
    for (const lng of ['or', 'hi', 'en'] as const) {
      localStorage.setItem('divyajyoti_lang', lng);
      expect(() =>
        renderToStaticMarkup(
          <I18nProvider>
            <WelcomeOnboardingModal open={true} onClose={() => {}} />
          </I18nProvider>
        )
      ).not.toThrow();
    }
  });
});
