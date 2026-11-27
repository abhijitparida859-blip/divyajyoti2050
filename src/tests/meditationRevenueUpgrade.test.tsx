import React from 'react';
import { describe, it, expect, beforeEach } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { I18nProvider } from '../localization/i18n';
import {
  COMMERCIAL_PLANS,
  MEDITATION_PRINT_PACKS,
  findPlanByPlayProductId,
  getPlanBySku,
} from '../core/commerce/plans';
import { entitlementService } from '../core/commerce/entitlementService';
import { SmartBannerAd } from '../components/commerce/SmartBannerAd';
import {
  AMBIENT_LAYERS,
  FREE_BREATH_IDS,
  FREE_SOUND_IDS,
  GRAHA_SOUND_PRESETS,
  GUIDED_DHYANA_SCRIPTS,
  VISUALIZER_THEMES,
  computeKundaliDhyanaMatch,
} from '../core/meditation/dhyanaCatalogPro';
import { BREATH_PROGRAMS } from '../core/meditation/sadhanaCatalog';
import { MORE_BREATH, SOUND_PROGRAMS } from '../core/meditation/sadhanaCatalog2';
import { ALL_30_ODISHA_DISTRICTS, PAN_INDIA_MAJOR_CITIES, saveUserLocation } from '../core/geo/mobileLocationService';
import { CalmStudio } from '../components/meditation/CalmStudio';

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
    setInterval: globalThis.setInterval,
    clearInterval: globalThis.clearInterval,
  };
}

describe('Dhyana Sadhana (#meditation) All-India & ₹0-Cost Revenue Upgrade', () => {
  beforeEach(() => {
    installMemoryStorage();
    entitlementService.resetSandboxState();
  });

  it('registers meditation sachets without altering COMMERCIAL_PLANS length 10', () => {
    expect(COMMERCIAL_PLANS).toHaveLength(10);
    expect(MEDITATION_PRINT_PACKS.map(p => p.sku)).toEqual([
      'dhyana_cert_19',
      'dhyana_pack_29',
      'graha_dhyana_49',
    ]);
    expect(getPlanBySku('dhyana_cert_19')?.priceInr).toBe(19);
    expect(getPlanBySku('dhyana_pack_29')?.priceInr).toBe(29);
    expect(getPlanBySku('graha_dhyana_49')?.priceInr).toBe(49);
    expect(findPlanByPlayProductId('dj_dhyana_pack_29')?.sku).toBe('dhyana_pack_29');
    expect(findPlanByPlayProductId('dj_graha_dhyana_49')?.sku).toBe('graha_dhyana_49');
  });

  it('keeps pure Odia & Hindi scripts across Ambient, Graha, Visualizers & Guided Scripts', () => {
    for (const amb of AMBIENT_LAYERS) {
      expect(amb.name.or).not.toMatch(/[\u0900-\u0963\u0966-\u097F]/);
      expect(amb.desc.or).not.toMatch(/[\u0900-\u0963\u0966-\u097F]/);
      expect(amb.name.hi).not.toMatch(/[\u0B00-\u0B7F]/);
    }
    for (const vt of VISUALIZER_THEMES) {
      expect(vt.name.or).not.toMatch(/[\u0900-\u0963\u0966-\u097F]/);
      expect(vt.name.hi).not.toMatch(/[\u0B00-\u0B7F]/);
    }
    for (const gp of GRAHA_SOUND_PRESETS) {
      expect(gp.name.or).not.toMatch(/[\u0900-\u0963\u0966-\u097F]/);
      expect(gp.mantra.or).not.toMatch(/[\u0900-\u0963\u0966-\u097F]/);
      expect(gp.benefit.or).not.toMatch(/[\u0900-\u0963\u0966-\u097F]/);
      expect(gp.name.hi).not.toMatch(/[\u0B00-\u0B7F]/);
    }
    for (const sc of GUIDED_DHYANA_SCRIPTS) {
      expect(sc.title.or).not.toMatch(/[\u0900-\u0963\u0966-\u097F]/);
      expect(sc.cues.or.join(' ')).not.toMatch(/[\u0900-\u0963\u0966-\u097F]/);
      expect(sc.title.hi).not.toMatch(/[\u0B00-\u0B7F]/);
    }
  });

  it('enforces Free Core vs Opt-In Rewarded Ad (24h) vs Sachet & PRO entitlements cleanly', () => {
    // Free tier baseline
    expect(entitlementService.canUseDhyanaBreath('p478', FREE_BREATH_IDS)).toBe(true);
    expect(entitlementService.canUseDhyanaBreath('kapalabhati', FREE_BREATH_IDS)).toBe(false);
    expect(entitlementService.canUseDhyanaSound('om-136', FREE_SOUND_IDS)).toBe(true);
    expect(entitlementService.canUseDhyanaSound('s396', FREE_SOUND_IDS)).toBe(false);
    expect(entitlementService.canUseDhyanaMixer()).toBe(false);
    expect(entitlementService.canUseDhyanaSleepModes()).toBe(false);
    expect(entitlementService.canUseGrahaDhyana()).toBe(false);

    // Rewarded video unlocks for 24h
    entitlementService.grantRewardedPass('dhyana_mixer_24h', 24);
    expect(entitlementService.canUseDhyanaMixer()).toBe(true);
    expect(entitlementService.canUseDhyanaSound('s396', FREE_SOUND_IDS)).toBe(true);

    entitlementService.grantRewardedPass('dhyana_sleep_24h', 24);
    expect(entitlementService.canUseDhyanaSleepModes()).toBe(true);
    expect(entitlementService.canUseDhyanaBreath('kapalabhati', FREE_BREATH_IDS)).toBe(true);

    // Reset & test ₹29 Sachet Pack
    entitlementService.resetSandboxState();
    entitlementService.applyVerifiedPlan('dhyana_pack_29', 'ORD-29', 'play_billing');
    expect(entitlementService.canUseDhyanaMixer()).toBe(true);
    expect(entitlementService.canUseDhyanaSleepModes()).toBe(true);
    for (const p of [...BREATH_PROGRAMS, ...MORE_BREATH]) {
      expect(entitlementService.canUseDhyanaBreath(p.id, FREE_BREATH_IDS)).toBe(true);
    }
    for (const s of SOUND_PROGRAMS) {
      expect(entitlementService.canUseDhyanaSound(s.id, FREE_SOUND_IDS)).toBe(true);
    }

    // ₹19 Diploma Certificate
    const cKey = 'dhyana|diploma|2026-11-26|ananya';
    expect(entitlementService.getDhyanaCertificateAccess(cKey).allowed).toBe(false);
    entitlementService.applyVerifiedPlan('dhyana_cert_19', 'ORD-19', 'play_billing', cKey);
    expect(entitlementService.getDhyanaCertificateAccess(cKey)).toEqual({
      allowed: true,
      watermark: false,
      via: 'sachet',
    });

    // ₹49 Kundali Graha-Shanti Sound Therapy
    entitlementService.applyVerifiedPlan('graha_dhyana_49', 'ORD-49', 'play_billing');
    expect(entitlementService.canUseGrahaDhyana()).toBe(true);
  });

  it('computes real Shadbala-backed Kundali Graha-Shanti match when Vault profile exists', () => {
    const varanasi = PAN_INDIA_MAJOR_CITIES.find(c => c.id === 'in_varanasi') || ALL_30_ODISHA_DISTRICTS[0];
    const guestMatch = computeKundaliDhyanaMatch(undefined, varanasi, 'Guru');
    expect(guestMatch.source).toBe('live_panchanga');
    expect(guestMatch.primaryGraha).toBe('Guru');

    const chartMatch = computeKundaliDhyanaMatch(
      {
        id: 'vp_test_1',
        nativeName: 'Rohan Sharma',
        dob: '1993-07-19',
        tob: '08:15',
        gender: 'male',
        locId: varanasi.id,
        locName: varanasi.nameEn,
        lat: varanasi.lat,
        lon: varanasi.lon,
        tz: 5.5,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
      varanasi,
      'Guru'
    );
    expect(chartMatch.source).toBe('vault_chart');
    expect(chartMatch.nativeName).toBe('Rohan Sharma');
    expect(chartMatch.shadbalaRatio).toBeGreaterThan(0);
    expect(chartMatch.preset.carrierHz).toBeGreaterThan(100);
  });

  it('syncs CalmStudio to Pan-India saved city & strictly hides SmartBannerAd on meditation tab', () => {
    localStorage.setItem('divyajyoti_lang', 'hi');
    const varanasi = PAN_INDIA_MAJOR_CITIES.find(c => c.id === 'in_varanasi')!;
    saveUserLocation(varanasi);

    const html = renderToStaticMarkup(
      <I18nProvider>
        <CalmStudio />
        <SmartBannerAd activeTab="meditation" />
      </I18nProvider>
    );
    expect(html).toContain('वाराणसी');
    expect(html).toContain('मंदिर आँगन वर्षा');
    expect(html).toContain('त्राटक दीप शिखा');
    expect(html).toContain('₹२९');
    expect(html).toContain('₹४९');
    expect(html).not.toContain('Remove Ads');
  });
});
