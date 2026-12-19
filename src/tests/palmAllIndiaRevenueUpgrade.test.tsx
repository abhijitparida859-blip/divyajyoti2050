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
import { AdvancePalmReader } from '../components/palm/AdvancePalmReader';
import { DailyRashiPulseStrip } from '../components/panjika/DailyRashiPulseStrip';
import { PanjikaAllPagesLaunchpad } from '../components/panjika/PanjikaAllPagesLaunchpad';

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

  it('keeps palm print SKUs consumable as before and wipes palm data on delete-all', () => {
    expect(CONSUMABLE_SKUS.has('kundali_pandit_print_5')).toBe(true);
    expect(CONSUMABLE_SKUS.has('palm_cert_19')).toBe(true);
    expect(CONSUMABLE_SKUS.has('dhyana_cert_19')).toBe(true);
    expect(CONSUMABLE_SKUS.has('japa_cert_19')).toBe(true);
    expect(CONSUMABLE_SKUS.has('palm_studio_29')).toBe(false);
    expect(CONSUMABLE_SKUS.has('dhyana_pack_29')).toBe(false);

    // Ensure Play Store local data deletion wipes palm_* keys
    localStorage.setItem('palm_history', '[{"id":"1"}]');
    localStorage.setItem('divyajyoti_palm_readings_v2', '[]');
    entitlementService.deleteAllLocalUserData();
    expect(localStorage.getItem('palm_history')).toBeNull();
    expect(localStorage.getItem('divyajyoti_palm_readings_v2')).toBeNull();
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
              bestWindowLabel="11:45 - 12:30"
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

      if (lang === 'en') expect(html).toContain('Scan your hand with the camera');
      if (lang === 'hi') expect(html).toContain('कैमरे से हाथ स्कैन करें');
      if (lang === 'or') expect(html).toContain('କ୍ୟାମେରାରେ ହାତ ସ୍କାନ୍ କରନ୍ତୁ');
    }

    const pdfPack = PALM_PRINT_PACKS.find(p => p.sku === 'palm_cert_19');
    expect(pdfPack).toBeDefined();
    expect(JSON.stringify(PALM_PRINT_PACKS)).not.toMatch(/\bAI\b/);
  });

});
