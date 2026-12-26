import React from 'react';
import { describe, it, expect, beforeEach } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { I18nProvider } from '../localization/i18n';
import { adDocKey, entitlementService } from '../core/commerce/entitlementService';
import { AdvancePalmReader } from '../components/palm/AdvancePalmReader';
import { DailyRashiPulseStrip } from '../components/panjika/DailyRashiPulseStrip';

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

  it('the reading is free; its PDF opens with one ad or from the pack of ten', () => {
    expect(entitlementService.getAdPdfAccess('palm', 'r1').allowed).toBe(false);
    entitlementService.grantRewardedPass(adDocKey('palm', 'r1'));
    expect(entitlementService.getAdPdfAccess('palm', 'r1').via).toBe('rewarded');
    entitlementService.applyVerifiedPlan('palm_pdf_10_29', 'ORD-P29', 'play_billing');
    for (let i = 1; i <= 10; i++) {
      expect(entitlementService.getAdPdfAccess('palm', `p${i}`).via).toBe('pass');
      entitlementService.takeFromPasses({ of: 'palm', doc: `p${i}` });
      entitlementService.takeFromPasses({ of: 'palm', doc: `p${i}` });
    }
    expect(entitlementService.getAdPdfAccess('palm', 'p11').allowed).toBe(false);
    expect(entitlementService.getAdPdfAccess('palm', 'p3').allowed).toBe(true);
  });

  it('wipes palm data on delete-all', () => {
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

  });

});
