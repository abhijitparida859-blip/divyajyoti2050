import React from 'react';
import { describe, it, expect, beforeEach } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { I18nProvider } from '../localization/i18n';
import { MANTRA_LIBRARY, getMantraById } from '../core/japa/mantra_library';
import { computeCurrentHoraSignal, recommendMantrasForToday } from '../core/japa/mantra_recommender';
import { FREE_MALA_SKIN_IDS, VEDIC_MALA_SKINS } from '../core/japa/vedicMalaSkins';
import { ANUSHTHANA_TEMPLATES, computeJapaStreakDays } from '../core/japa/anushthanaEngine';
import { adDocKey, entitlementService } from '../core/commerce/entitlementService';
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

  it('everything on the page is free; only the certificate PDF costs one ad', () => {
    expect(VEDIC_MALA_SKINS.length).toBe(6);
    const day = 'japa|suktam-mrityunjaya|2026-11-26|rahul';
    expect(entitlementService.getAdPdfAccess('japa', day).allowed).toBe(false);
    entitlementService.grantRewardedPass(adDocKey('japa', day));
    expect(entitlementService.getAdPdfAccess('japa', day)).toMatchObject({ allowed: true, watermark: true });
    expect(entitlementService.getAdPdfAccess('japa', 'another day').allowed).toBe(false);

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
      expect(html).not.toContain('₹');

      if (lng === 'or') {
        expect(html).not.toContain('ॐ');
      }
    }
  });
});
