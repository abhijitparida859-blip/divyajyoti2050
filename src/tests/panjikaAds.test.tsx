import React from 'react';
import fs from 'fs';
import path from 'path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { I18nProvider } from '../localization/i18n';
import { SmartBannerAd } from '../components/commerce/SmartBannerAd';
import { entitlementService } from '../core/commerce/entitlementService';
import { PANJIKA_STRIP_AD_PLACES, isStripAdPlace } from '../core/commerce/panjikaAds';
import { setFreeForNowForTests } from '../core/commerce/freeForNow';

const strip = (tab: string, place?: 'rashi' | 'festivals') =>
  renderToStaticMarkup(<I18nProvider><SmartBannerAd activeTab={tab} place={place} /></I18nProvider>);

describe('ads on the Panchang page', () => {
  beforeEach(() => entitlementService.resetSandboxState());
  afterEach(() => entitlementService.resetSandboxState());

  it('the strip stands only after the Rashifal and the festival list', () => {
    expect([...PANJIKA_STRIP_AD_PLACES]).toEqual(['rashi', 'festivals']);
    expect(strip('panjika')).toBe(''); // the shell strip at the bottom of every Panchang screen is gone
    for (const p of PANJIKA_STRIP_AD_PLACES) expect(strip('panjika', p)).toContain(`data-ad-place="${p}"`);
    for (const p of ['today', 'timings', 'observatory', 'gita', 'compass']) expect(isStripAdPlace('panjika', p)).toBe(false);
    expect(strip('calendar')).toContain('smart-banner-ad');
    const view = fs.readFileSync(path.resolve(__dirname, '../components/panjika/PanjikaView.tsx'), 'utf8');
    expect(view.match(/<SmartBannerAd /g)?.length).toBe(2);
    expect(view).not.toMatch(/InterstitialAd/);
  });

  it('a Shubh Pack or VIP clears the Panchang page only, to the last day of its 3 months', () => {
    const realNow = Date.now;
    for (const sku of ['status_pack_21', 'status_vip_3m_101'] as const) {
      entitlementService.resetSandboxState();
      entitlementService.applyVerifiedPlan(sku, `T-${sku}`, 'sandbox_preview');
      for (let i = 0; i < 25; i++) entitlementService.consumePosterStudioCredit(); // a used-up pack still counts
      expect(strip('panjika', 'rashi')).toBe('');
      expect(strip('panjika', 'festivals')).toBe('');
      expect(strip('calendar')).toContain('smart-banner-ad');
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
    expect(sheet).toContain('only the Panchang page has no ads for 3 months. Other pages still show them.');
  });

  it('no strip for PRO, nor while ads are off', () => {
    entitlementService.applyVerifiedPlan('pro_annual', 'T-PRO', 'sandbox_preview');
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
