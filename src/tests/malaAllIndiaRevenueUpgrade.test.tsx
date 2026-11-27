import React from 'react';
import { describe, it, expect, beforeEach } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { I18nProvider } from '../localization/i18n';
import { MANTRA_LIBRARY, getMantraById } from '../core/japa/mantra_library';
import { computeCurrentHoraSignal, recommendMantrasForToday } from '../core/japa/mantra_recommender';
import { FREE_MALA_SKIN_IDS, VEDIC_MALA_SKINS } from '../core/japa/vedicMalaSkins';
import { ANUSHTHANA_TEMPLATES, computeJapaStreakDays } from '../core/japa/anushthanaEngine';
import { COMMERCIAL_PLANS, JAPA_PRINT_PACKS, getPlanBySku } from '../core/commerce/plans';
import { entitlementService } from '../core/commerce/entitlementService';
import { saveUserLocation, PAN_INDIA_MAJOR_CITIES } from '../core/geo/mobileLocationService';
import { DigitalMala108 } from '../components/mala/DigitalMala108';

function installMemoryStorage() {
  const store = new Map<string, string>();
  const storageObj: Storage = {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(k: string) {
      return store.has(k) ? store.get(k)! : null;
    },
    key(i: number) {
      return Array.from(store.keys())[i] ?? null;
    },
    removeItem(k: string) {
      store.delete(k);
    },
    setItem(k: string, v: string) {
      store.set(k, String(v));
    },
  };
  (globalThis as unknown as { localStorage: Storage }).localStorage = storageObj;
  (globalThis as unknown as { window: Record<string, unknown> }).window = {
    localStorage: storageObj,
    dispatchEvent: () => true,
    addEventListener: () => {},
    removeEventListener: () => {},
  };
}

describe('All-India 108 Japa Mala (#mala) 1900–2150 Audit & ₹0-Cost Revenue Upgrade', () => {
  beforeEach(() => {
    installMemoryStorage();
    entitlementService.resetSandboxState();
  });

  it('expands library to 34 authentic All-India mantras/stotras with zero broken audio paths', () => {
    expect(MANTRA_LIBRARY.length).toBeGreaterThanOrEqual(34);
    for (const id of [
      'deity-vasudevaya',
      'deity-durga-navarna',
      'suktam-ganapati-atharva',
      'stotra-ramaraksha',
      'stotra-hanuman-chalisa',
      'stotra-kanakadhara',
      'stotra-kalabhairava',
      'stotra-dasharatha-shani',
    ]) {
      const m = getMantraById(id);
      expect(m).toBeDefined();
      expect(m?.verses?.length).toBeGreaterThanOrEqual(3);
      expect(m?.shastraSource?.en).toBeTruthy();
      expect(m?.rudrakshaMukhi?.en).toBeTruthy();
      expect(m?.audio?.url).toBeFalsy();
    }
  });

  it('computes real location-aware sunrise Hora & Pan-India Sadhana fallback outside Odisha', () => {
    // 06:15 AM in summer Guwahati (4:30 AM sunrise) vs summer Mumbai (6:05 AM sunrise) vs winter Mumbai (7:10 AM sunrise)
    // Dec 20 morning 06:30 AM: before Mumbai sunrise (~07:06 AM, still yesterday's night hora) vs after Kolkata sunrise (~06:12 AM)
    const decMorning = new Date(2026, 11, 20, 6, 30);
    const kolkataHora = computeCurrentHoraSignal(decMorning, 22.5726, 88.3639);
    const mumbaiHora = computeCurrentHoraSignal(decMorning, 19.0760, 72.8777);
    expect(kolkataHora.horaIndex).toBe(1); // Post-sunrise in Kolkata
    expect(mumbaiHora.horaIndex).toBe(24); // Pre-sunrise night hora in Mumbai!

    // Outside Odisha, fallback mantra must prefer universal Panchakshari Shiva over Srikshetra Jagannath
    const recsDelhi = recommendMantrasForToday({
      weekdayIdx: 0,
      moonNakshatraIndex: 2, // Krittika -> Surya (same as Sunday & Surya hora, triggers Sadhana fallback)
      moonNakshatraName: { or: 'କୃତ୍ତିକା', hi: 'कृत्तिका', en: 'Krittika' },
      horaPlanetKey: 'sun',
      horaPlanetName: { or: 'ସୂର୍ଯ୍ୟ ଦେବ', hi: 'सूर्य देव', en: 'Surya (Sun)' },
      stateEn: 'Delhi',
    });
    expect(recsDelhi.some(r => r.mantra.id === 'deity-shivaya')).toBe(true);
    expect(recsDelhi.some(r => r.mantra.id === 'deity-jagannath')).toBe(false);

    const recsOdisha = recommendMantrasForToday({
      weekdayIdx: 0,
      moonNakshatraIndex: 2,
      moonNakshatraName: { or: 'କୃତ୍ତିକା', hi: 'कृत्तिका', en: 'Krittika' },
      horaPlanetKey: 'sun',
      horaPlanetName: { or: 'ସୂର୍ଯ୍ୟ ଦେବ', hi: 'सूर्य देव', en: 'Surya (Sun)' },
      stateEn: 'Odisha',
    });
    expect(recsOdisha.some(r => r.mantra.id === 'deity-jagannath')).toBe(true);
  });

  it('enforces Hybrid ₹0-cost Revenue Gates: 2 Free + 4 VIP Skins, Audio Studio, Unlimited Anushthana & ₹19/₹29 Sachets', () => {
    expect(COMMERCIAL_PLANS.length).toBe(10);
    expect(JAPA_PRINT_PACKS.length).toBe(2);
    expect(getPlanBySku('japa_cert_19')?.priceInr).toBe(19);
    expect(getPlanBySku('japa_sadhana_29')?.priceInr).toBe(29);
    expect(VEDIC_MALA_SKINS.length).toBe(6);
    expect(FREE_MALA_SKIN_IDS.size).toBe(2);

    // Skins gate: Rudraksha & Tulasi free, Kamal Gatta gated via mala_vip_skins ad or ₹29 / PRO
    expect(entitlementService.canUseMalaSkin('rudraksha', FREE_MALA_SKIN_IDS)).toBe(true);
    expect(entitlementService.canUseMalaSkin('tulasi', FREE_MALA_SKIN_IDS)).toBe(true);
    expect(entitlementService.canUseMalaSkin('kamal_gatta', FREE_MALA_SKIN_IDS)).toBe(false);
    entitlementService.grantRewardedPass('mala_vip_skins', 24);
    expect(entitlementService.canUseMalaSkin('kamal_gatta', FREE_MALA_SKIN_IDS)).toBe(true);

    // Audio Studio & Anushthana gated until ad pass or ₹29 japa_sadhana_29
    expect(entitlementService.canUseJapaAudioStudio()).toBe(false);
    expect(entitlementService.canUseUnlimitedAnushthana()).toBe(false);
    entitlementService.applyVerifiedPlan('japa_sadhana_29', 'ORD-SAD-29', 'sandbox');
    expect(entitlementService.canUseJapaAudioStudio()).toBe(true);
    expect(entitlementService.canUseUnlimitedAnushthana()).toBe(true);

    // Certificate gate: 1 Ad -> Watermarked -> ₹19 -> Clean
    const certKey = 'japa|suktam-mrityunjaya|2026-11-26|rahul';
    expect(entitlementService.getJapaCertificateAccess(certKey).allowed).toBe(false);
    entitlementService.grantRewardedPass('mala_cert_ad', 24);
    const adAccess = entitlementService.getJapaCertificateAccess(certKey);
    expect(adAccess.allowed).toBe(true);
    expect(adAccess.watermark).toBe(true);

    entitlementService.applyVerifiedPlan('japa_cert_19', 'ORD-JCERT-19', 'sandbox', certKey);
    const paidAccess = entitlementService.getJapaCertificateAccess(certKey);
    expect(paidAccess.allowed).toBe(true);
    expect(paidAccess.watermark).toBe(false);

    // Streak & Anushthana Templates sanity
    expect(ANUSHTHANA_TEMPLATES.some(t => t.chants === 23000)).toBe(true);
    const streak = computeJapaStreakDays(
      { '2026-11-26': 108, '2026-11-25': 108, '2026-11-24': 54 },
      new Date(2026, 10, 26)
    );
    expect(streak).toBe(3);
  });

  it('renders DigitalMala108 cleanly with location Sankalpa, 6 skins, WebAudio controls & Anushthana across or/hi/en', () => {
    const jaipur = PAN_INDIA_MAJOR_CITIES.find(c => c.id === 'in_jaipur')!;
    saveUserLocation(jaipur);

    for (const lng of ['or', 'hi', 'en'] as const) {
      localStorage.setItem('divyajyoti_lang', lng);
      const html = renderToStaticMarkup(
        <I18nProvider>
          <DigitalMala108 />
        </I18nProvider>
      );

      expect(html).toContain('data-testid="mala-location-badge"');
      expect(html).toContain('data-testid="mala-vedic-sankalpa-card"');
      expect(html).toContain('data-testid="mala-skin-rudraksha"');
      expect(html).toContain('data-testid="mala-skin-navaratna"');
      expect(html).toContain('data-testid="mala-om-drone-btn"');
      expect(html).toContain('data-testid="mala-open-looper-modal-btn"');
      expect(html).toContain('data-testid="mala-eyes-closed-btn"');
      expect(html).toContain('data-testid="open-viral-japa-card-btn"');
      expect(html).toContain('data-testid="open-japa-certificate-btn"');
      expect(html).toContain('data-testid="japa-anushthana-panel"');

      if (lng === 'or') {
        expect(html).not.toContain('ॐ');
      }
    }
  });
});
