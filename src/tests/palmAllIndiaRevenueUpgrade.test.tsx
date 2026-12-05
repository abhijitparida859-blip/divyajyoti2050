import React from 'react';
import { describe, it, expect, beforeEach } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { I18nProvider } from '../localization/i18n';
import {
  COMMERCIAL_PLANS,
  PALM_PRINT_PACKS,
  findPlanByPlayProductId,
  getPlanBySku,
} from '../core/commerce/plans';
import { entitlementService } from '../core/commerce/entitlementService';
import { CONSUMABLE_SKUS } from '../core/commerce/billingBridge';
import {
  FREE_PALM_REKHA_KEYS,
  computeCouplePalmCompatibility,
  computeLifeQuestionInsights,
  computePalmKundaliCrossCheck,
  getHandGenderContext,
  isFreePalmRekha,
} from '../components/palm/palmShastraPro';
import { ALL_30_ODISHA_DISTRICTS, PAN_INDIA_MAJOR_CITIES, saveUserLocation } from '../core/geo/mobileLocationService';
import { AdvancePalmReader } from '../components/palm/AdvancePalmReader';
import { DailyRashiPulseStrip } from '../components/panjika/DailyRashiPulseStrip';
import { PanjikaAllPagesLaunchpad } from '../components/panjika/PanjikaAllPagesLaunchpad';
import type { RekhaKey, RekhaObs, ParvatKey, ParvatObs } from '../components/palm/palmShastra1';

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

const SAMPLE_REKHA: Record<RekhaKey, RekhaObs> = {
  ayu: { visible: 'clear', length: 'long', depth: 'deep', marks: [], conf: 0.9 },
  buddhi: { visible: 'clear', length: 'medium', depth: 'deep', marks: ['triangle'], conf: 0.85 },
  hridaya: { visible: 'clear', length: 'medium', depth: 'deep', marks: [], conf: 0.88 },
  bhagya: { visible: 'clear', length: 'long', depth: 'medium', marks: [], conf: 0.78 },
  surya: { visible: 'clear', length: 'medium', depth: 'medium', marks: [], conf: 0.72 },
  vivaha: { visible: 'clear', length: 'medium', depth: 'medium', marks: [], conf: 0.75 },
  swasthya: { visible: 'faint', length: 'short', depth: 'shallow', marks: [], conf: 0.45 },
};

const SAMPLE_PARVAT: Record<ParvatKey, ParvatObs> = {
  guru: { level: 'raised', marks: [] },
  shani: { level: 'normal', marks: [] },
  surya: { level: 'raised', marks: [] },
  budha: { level: 'raised', marks: [] },
  mangalPos: { level: 'normal', marks: [] },
  mangalNeg: { level: 'normal', marks: [] },
  chandra: { level: 'raised', marks: [] },
  shukra: { level: 'raised', marks: [] },
  ketuRahu: { level: 'normal', marks: [] },
};

describe('Hasta Rekha (#palm) All-India, Couple, Kundali & ₹0-Cost Revenue Upgrade', () => {
  beforeEach(() => {
    installMemoryStorage();
    entitlementService.resetSandboxState();
  });

  it('registers palm sachets cleanly without changing COMMERCIAL_PLANS length 10', () => {
    expect(COMMERCIAL_PLANS).toHaveLength(10);
    expect(PALM_PRINT_PACKS.map(p => p.sku)).toEqual([
      'palm_cert_19',
      'palm_studio_29',
      'palm_couple_kundali_49',
    ]);
    expect(getPlanBySku('palm_cert_19')?.priceInr).toBe(19);
    expect(getPlanBySku('palm_studio_29')?.priceInr).toBe(29);
    expect(getPlanBySku('palm_couple_kundali_49')?.priceInr).toBe(49);
    expect(findPlanByPlayProductId('dj_palm_studio_29')?.sku).toBe('palm_studio_29');
    expect(findPlanByPlayProductId('dj_palm_couple_kundali_49')?.sku).toBe('palm_couple_kundali_49');
  });

  it('keeps 3 Core Lines free forever while gating Deep Insights, 3D Relief/Holo, Couple & PDF', () => {
    expect(isFreePalmRekha('ayu')).toBe(true);
    expect(isFreePalmRekha('buddhi')).toBe(true);
    expect(isFreePalmRekha('hridaya')).toBe(true);
    expect(isFreePalmRekha('bhagya')).toBe(false);
    expect(isFreePalmRekha('vivaha')).toBe(false);
    expect(FREE_PALM_REKHA_KEYS.size).toBe(3);

    expect(entitlementService.canUseDeepPalmInsights()).toBe(false);
    expect(entitlementService.canUsePalmDualAnd3DModes()).toBe(false);
    expect(entitlementService.canUsePalmCoupleOrKundaliSync()).toBe(false);

    // Rewarded Ad 24h unlocks
    entitlementService.grantRewardedPass('palm_deep_scan_24h', 24);
    expect(entitlementService.canUseDeepPalmInsights()).toBe(true);
    entitlementService.grantRewardedPass('palm_dual_3d_24h', 24);
    expect(entitlementService.canUsePalmDualAnd3DModes()).toBe(true);

    // Reset & test ₹29 Studio Pack
    entitlementService.resetSandboxState();
    entitlementService.applyVerifiedPlan('palm_studio_29', 'ORD-P29', 'play_billing');
    expect(entitlementService.canUseDeepPalmInsights()).toBe(true);
    expect(entitlementService.canUsePalmDualAnd3DModes()).toBe(true);
    expect(entitlementService.canUsePalmCoupleOrKundaliSync()).toBe(false);

    // ₹49 Couple + Kundali Sync Pack unlocks Couple, Kundali Cross-Check & Clean PDFs
    entitlementService.applyVerifiedPlan('palm_couple_kundali_49', 'ORD-P49', 'play_billing');
    expect(entitlementService.canUsePalmCoupleOrKundaliSync()).toBe(true);

    // ₹19 Single Patrika PDF
    entitlementService.resetSandboxState();
    const certKey = 'palm|single|2026-11-26|guest';
    expect(entitlementService.getPalmPatrikaAccess(certKey).allowed).toBe(false);
    entitlementService.applyVerifiedPlan('palm_cert_19', 'ORD-P19', 'play_billing', certKey);
    expect(entitlementService.getPalmPatrikaAccess(certKey)).toEqual({
      allowed: true,
      watermark: false,
      via: 'sachet',
    });
  });

  it('computes Left/Right Gender context, 4 Life Questions, Couple Match & Real Shadbala Kundali Cross-Check', () => {
    for (const lang of ['or', 'hi', 'en'] as const) {
      const femaleLeft = getHandGenderContext('left', 'female', lang);
      expect(femaleLeft.title.length).toBeGreaterThan(5);
      const questions = computeLifeQuestionInsights(SAMPLE_REKHA, SAMPLE_PARVAT, 'agni', 3, lang);
      expect(questions).toHaveLength(4);
      const compat = computeCouplePalmCompatibility(
        { rekha: SAMPLE_REKHA, parvat: SAMPLE_PARVAT, hasta: 'agni' },
        { rekha: SAMPLE_REKHA, parvat: SAMPLE_PARVAT, hasta: 'vayu' },
        lang
      );
      expect(compat.tierLabel.length).toBeGreaterThan(5);
    }

    const mumbai = PAN_INDIA_MAJOR_CITIES.find(c => c.id === 'in_pune') || ALL_30_ODISHA_DISTRICTS[0];
    const guestSync = computePalmKundaliCrossCheck(SAMPLE_PARVAT, undefined, mumbai, 'en');
    expect(guestSync.hasChart).toBe(false);

    const synced = computePalmKundaliCrossCheck(
      SAMPLE_PARVAT,
      {
        id: 'vp_palm_1',
        nativeName: 'Aarav Kulkarni',
        dob: '1994-05-12',
        tob: '09:30',
        gender: 'male',
        locId: mumbai.id,
        locName: mumbai.nameEn,
        lat: mumbai.lat,
        lon: mumbai.lon,
        tz: 5.5,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
      mumbai,
      'hi'
    );
    expect(synced.hasChart).toBe(true);
    expect(synced.rows).toHaveLength(7);
    expect(synced.summary).toContain('Aarav Kulkarni');
    expect(synced.summary).not.toMatch(/\b(Mesha|Vrishabha|Mithuna|Karka|Simha|Kanya|Tula|Vrischika|Dhanu|Makara|Kumbha|Meena)\b/);

    // Ensure consumable repeat-purchase SKUs vs non-consumable lifetime studio packs
    expect(CONSUMABLE_SKUS.has('kundali_pandit_print_5')).toBe(true);
    expect(CONSUMABLE_SKUS.has('palm_cert_19')).toBe(true);
    expect(CONSUMABLE_SKUS.has('dhyana_cert_19')).toBe(true);
    expect(CONSUMABLE_SKUS.has('japa_cert_19')).toBe(true);
    expect(CONSUMABLE_SKUS.has('palm_studio_29')).toBe(false);
    expect(CONSUMABLE_SKUS.has('dhyana_pack_29')).toBe(false);

    // Ensure Play Store local data deletion wipes palm_* keys
    localStorage.setItem('palm_history', '[{"id":"1"}]');
    entitlementService.deleteAllLocalUserData();
    expect(localStorage.getItem('palm_history')).toBeNull();
  });

  it('renders AdvancePalmReader cleanly with All-India city sync and ₹19/₹29/₹49 upgrades', () => {
    localStorage.setItem('divyajyoti_lang', 'hi');
    const jaipur = PAN_INDIA_MAJOR_CITIES.find(c => c.id === 'in_jaipur')!;
    saveUserLocation(jaipur);

    const html = renderToStaticMarkup(
      <I18nProvider>
        <AdvancePalmReader />
      </I18nProvider>
    );
    expect(html).toContain('जयपुर');
    expect(html).toContain('दंपति मिलन + कुण्डली');
    expect(html).toContain('₹19');
    expect(html).toContain('₹29');
    expect(html).toContain('₹49');
  });

  it('uses honest non-AI labels across Palmistry UI, Front-Page CTAs, and SKU catalog in EN/HI/OR', () => {
    const forbidden = [
      'AI Scan',
      'AI Palm',
      'AI Crease',
      'AI ସ୍କାନ',
      'AI स्कैन',
      'AI ହସ୍ତ',
      'AI हस्त',
      'AI ରେଖା',
      'AI रेखा',
    ];

    for (const lang of ['en', 'hi', 'or'] as const) {
      localStorage.setItem('divyajyoti_lang', lang);
      const html = renderToStaticMarkup(
        <I18nProvider>
          <div>
            <AdvancePalmReader />
            <DailyRashiPulseStrip
              chandraRashiIndex={0}
              tithiNumber={5}
              abhijitWindowLabel="11:45 - 12:30"
              onNavigate={() => {}}
            />
            <PanjikaAllPagesLaunchpad
              vaaraLabel="Ravivara"
              vaaraLordLabel="Surya"
              nakshatraLabel="Ashwini"
              isOdishaState={false}
              onNavigate={() => {}}
            />
          </div>
        </I18nProvider>
      );

      for (const token of forbidden) {
        expect(html).not.toContain(token);
      }

      if (lang === 'en') expect(html).toContain('Palm Scan &amp; 3D Twin');
      if (lang === 'hi') expect(html).toContain('हस्त स्कैन व 3D दर्पण');
      if (lang === 'or') expect(html).toContain('ପାପୁଲି ସ୍କାନ୍ ଓ 3D ଦର୍ପଣ');
    }

    const pdfPack = PALM_PRINT_PACKS.find(p => p.sku === 'palm_cert_19');
    expect(pdfPack).toBeDefined();
    expect(JSON.stringify(PALM_PRINT_PACKS)).not.toMatch(/\bAI\b/);
  });

  it('renders clear Couple & Kundali Sync walkthrough when locked and Partner-2 upload + Kundali CTA when unlocked', () => {
    localStorage.setItem('divyajyoti_lang', 'en');
    const lockedHtml = renderToStaticMarkup(
      <I18nProvider>
        <AdvancePalmReader initialMode="couple_kundali" />
      </I18nProvider>
    );
    expect(lockedHtml).toContain('data-testid="couple-kundali-explainer"');
    expect(lockedHtml).toContain('Part 1: Couple 2-Palm Compatibility');
    expect(lockedHtml).toContain('Part 2: Palm Mounts ↔ Birth Kundali Sync');
    expect(lockedHtml).toContain('Step 1: Scan Your Palm');
    expect(lockedHtml).toContain('Step 2: Save Birth Kundali');

    entitlementService.grantRewardedPass('palm_couple_ad', 24);
    const unlockedHtml = renderToStaticMarkup(
      <I18nProvider>
        <AdvancePalmReader initialMode="couple_kundali" />
      </I18nProvider>
    );
    expect(unlockedHtml).toContain('data-testid="couple-kundali-explainer"');
    expect(unlockedHtml).toContain('data-testid="palm-partner2-upload"');
    expect(unlockedHtml).toContain('data-testid="palm-open-kundali-btn"');
    expect(unlockedHtml).toContain('Partner-1 (Your Active Palm)');
  });
});
