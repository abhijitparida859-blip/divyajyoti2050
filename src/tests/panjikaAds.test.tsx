import React from 'react';
import fs from 'fs';
import path from 'path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { I18nProvider } from '../localization/i18n';
import { SmartBannerAd } from '../components/commerce/SmartBannerAd';
import { entitlementService } from '../core/commerce/entitlementService';
import { AD_PLACES, isAdPlace, type AdPage, type AdPlace } from '../core/commerce/adPlaces';
import { setFreeForNowForTests } from '../core/commerce/freeForNow';
import { resetSecondCoupleAdForTests, showSecondCoupleAd } from '../core/commerce/adManager';
import type { PlanSku } from '../core/commerce/plans';

const strip = (page: AdPage, place: AdPlace) => renderToStaticMarkup(<I18nProvider><SmartBannerAd page={page} place={place} /></I18nProvider>);
const read = (p: string) => fs.readFileSync(path.resolve(__dirname, '..', p), 'utf8').replace(/\r\n/g, '\n');

describe('ad places', () => {
  beforeEach(() => entitlementService.resetSandboxState());
  afterEach(() => entitlementService.resetSandboxState());

  it('strips stand only at the places of the owner, and every place is really on its page', () => {
    expect(AD_PLACES).toEqual({
      panjika: ['rashi', 'festivals'], calendar: ['good-days', 'family'], jataka: ['home', 'varsh'], milan: ['result'],
      todo: ['page', 'progress'], mala: ['history'], meditation: ['history'], palm: ['page'],
    });
    const files = fs.readdirSync(path.resolve(__dirname, '../components'), { recursive: true }) as string[];
    const all = files.filter((f) => String(f).endsWith('.tsx')).map((f) => read(`components/${f}`)).join('\n') + read('App.tsx');
    const used = [...all.matchAll(/<SmartBannerAd page="([a-z]+)" place="([a-z-]+)"/g)].map((m) => `${m[1]}/${m[2]}`);
    expect(all.match(/<SmartBannerAd\b/g)?.length).toBe(used.length);
    expect([...new Set(used)].sort()).toEqual(Object.entries(AD_PLACES).flatMap(([p, l]) => l.map((x) => `${p}/${x}`)).sort());
    for (const [p, places] of Object.entries(AD_PLACES)) for (const x of places) expect(strip(p as AdPage, x)).toContain(`data-ad-place="${x}"`);
    for (const p of ['today', 'timings', 'observatory', 'gita', 'compass']) expect(isAdPlace('panjika', p)).toBe(false);
    // The only full-screen ad of the app
    expect(all.match(/showNativeInterstitialAdAsync/g)).toBeNull();
    expect(all.match(/void showSecondCoupleAd\(\)/g)?.length).toBe(1);
  });

  it('a pass clears its own page and no other', () => {
    const clears = (sku: PlanSku) => {
      entitlementService.resetSandboxState();
      entitlementService.applyVerifiedPlan(sku, 'T', 'sandbox_preview');
      return (Object.keys(AD_PLACES) as AdPage[]).filter((p) => entitlementService.isPageAdFree(p));
    };
    expect(clears('milan_pass_1m_51')).toEqual(['milan']);
    expect(clears('pandit_kundali_1m_399')).toEqual(['jataka']);
    expect(clears('pandit_both_1m_599')).toEqual(['jataka', 'milan']);
    expect(clears('family_pack_499')).toEqual(['jataka']);
    expect(clears('planner_pass_3m_51')).toEqual(['todo']);
    expect(clears('pdf_full_life')).toEqual([]);
    expect(clears('pro_1m_149')).toEqual(Object.keys(AD_PLACES));
  });

  it('the full-screen ad comes once a session, and not for who has a pass', async () => {
    let shown = 0;
    const store = new Map<string, string>();
    const g = globalThis as unknown as { window?: unknown; sessionStorage?: unknown };
    g.sessionStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) };
    g.window = { setTimeout, clearTimeout, dispatchEvent: () => true, DivyaJyotiAds: { showInterstitialAd: async () => { shown += 1; return { shown: true }; } } };
    try {
      resetSecondCoupleAdForTests();
      await showSecondCoupleAd();
      await showSecondCoupleAd();
      expect(shown).toBe(1);
      store.clear();
      resetSecondCoupleAdForTests();
      entitlementService.applyVerifiedPlan('milan_pass_1m_51', 'T', 'sandbox_preview');
      await showSecondCoupleAd();
      expect(shown).toBe(1);
    } finally {
      delete g.window;
      delete g.sessionStorage;
    }
  });

  it('a Shubh Pack or VIP clears the Panchang page only, to the last day of its 3 months', () => {
    const realNow = Date.now;
    for (const sku of ['status_pack_21', 'status_vip_3m_101'] as const) {
      entitlementService.resetSandboxState();
      entitlementService.applyVerifiedPlan(sku, `T-${sku}`, 'sandbox_preview');
      for (let i = 0; i < 25; i++) entitlementService.consumePosterStudioCredit(); // a used-up pack still counts
      expect(strip('panjika', 'rashi')).toBe('');
      expect(strip('panjika', 'festivals')).toBe('');
      expect(strip('calendar', 'family')).toContain('smart-banner-ad');
      expect(entitlementService.isAdFree()).toBe(false);
      try {
        Date.now = () => realNow() + 93 * 86400000;
        expect(strip('panjika', 'rashi')).toContain('smart-banner-ad');
      } finally {
        Date.now = realNow;
      }
    }
    // One ad watched for one photo does not clear the page
    entitlementService.resetSandboxState();
    entitlementService.grantPosterStudioAdCredit(1);
    expect(strip('panjika', 'rashi')).toContain('smart-banner-ad');
  });

  it('the purchase sheet says where the ads stop', () => {
    const sheet = fs.readFileSync(path.resolve(__dirname, '../components/studio/StatusStudioUnlockSheet.tsx'), 'utf8');
    expect(sheet).toContain('data-testid="status-unlock-ads-note"');
    expect(sheet).toContain('only the Panchang page has no ads. Other pages still show them.');
  });

  it('no strip for PRO, nor while ads are off', () => {
    entitlementService.applyVerifiedPlan('pro_12m_999', 'T-PRO', 'sandbox_preview');
    expect(strip('panjika', 'rashi')).toBe('');
    entitlementService.resetSandboxState();
    setFreeForNowForTests({ adsOff: true });
    try {
      expect(strip('panjika', 'rashi')).toBe('');
    } finally {
      setFreeForNowForTests({ adsOff: false });
    }
  });
});
