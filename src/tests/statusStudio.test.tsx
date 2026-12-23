import { readFileSync } from 'node:fs';
import React from 'react';
import fs from 'fs';
import path from 'path';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';

// Portals (BottomSheet, wedding gate) render inline so their markup can be checked here.
vi.mock('react-dom', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react-dom')>();
  return { ...actual, createPortal: (node: React.ReactNode) => node };
});

import { I18nProvider } from '../localization/i18n';
import { StatusStudio } from '../components/studio/StatusStudio';
import { StatusStudioUnlockSheet } from '../components/studio/StatusStudioUnlockSheet';
import { RewardedAdModal } from '../components/commerce/RewardedAdModal';
import { entitlementService } from '../core/commerce/entitlementService';
import { CONSUMABLE_SKUS } from '../core/commerce/billingBridge';
import {
  STATUS_PACK_POSTER_CREDITS,
  STATUS_PACK_VIDEO_CREDITS,
  STATUS_STUDIO_PACKS,
  STATUS_VIP_PLANS,
  getAllBillingPlans,
  getPlanBySku,
} from '../core/commerce/plans';
import { getPreviewStampText } from '../core/social/royalWishCatalog';
import {
  DAILY_GREETING_PRESETS,
  PHOTO_SCENIC_FRAMES,
  VIDEO_SCENIC_FRAMES,
  isPremiumScenicFrame,
} from '../core/social/scenicFramesCatalog';
import { scanUpcomingFestivals } from '../components/home/UpcomingFestivals';
import { calculateOdiaCalendarDay } from '../core/panjika/odia_calendar_engine';

const ODIA = /[଀-୿]/;
// Devanagari letters and digits; the danda (। ॥, U+0964/5) is shared with Odia and allowed.
const DEVANAGARI = /[ऀ-ॣ०-ॿ]/;

function installMemoryStorage() {
  const map = new Map<string, string>();
  const store = {
    get length() {
      return map.size;
    },
    clear() {
      map.clear();
    },
    getItem(k: string) {
      return map.has(k) ? map.get(k)! : null;
    },
    key(i: number) {
      return Array.from(map.keys())[i] ?? null;
    },
    removeItem(k: string) {
      map.delete(k);
    },
    setItem(k: string, v: string) {
      map.set(k, String(v));
    },
  } as Storage;
  (globalThis as unknown as { localStorage: Storage }).localStorage = store;
  (globalThis as unknown as { sessionStorage: Storage }).sessionStorage = store;
}

const JAIPUR = { lat: 26.9124, lon: 75.7873, edition: 'kashi_purnimanta', state: 'Rajasthan' };

function renderStudio(lang: 'or' | 'hi' | 'en', extra: Partial<React.ComponentProps<typeof StatusStudio>> = {}) {
  localStorage.setItem('divyajyoti_lang', lang);
  const dayInfo = calculateOdiaCalendarDay(new Date(2026, 10, 20), JAIPUR.lat, JAIPUR.lon, JAIPUR.edition, JAIPUR.state);
  return renderToStaticMarkup(
    <I18nProvider>
      <StatusStudio
        selectedDayInfo={dayInfo}
        cityLabel="Jaipur"
        stateLabel="Rajasthan"
        stateEn="Rajasthan"
        editionId={JAIPUR.edition}
        lat={JAIPUR.lat}
        lon={JAIPUR.lon}
        host="sheet"
        {...extra}
      />
    </I18nProvider>
  );
}

function withFakeDocument<T>(fn: () => T): T {
  const g = globalThis as unknown as { document?: unknown };
  const had = 'document' in g;
  const prev = g.document;
  g.document = { body: { style: {} } };
  try {
    return fn();
  } finally {
    if (had) g.document = prev;
    else delete g.document;
  }
}

describe('Status Studio — pricing, free vs premium, trilingual', () => {
  beforeEach(() => {
    installMemoryStorage();
    localStorage.clear();
    entitlementService.resetSandboxState();
  });

  afterEach(() => {
    entitlementService.resetSandboxState();
  });

  it('1. Shubh Pack and Status VIP are valid Play products (≥ ₹10), consumable, and PRO costs more than both', () => {
    const skus = STATUS_STUDIO_PACKS.map((p) => p.sku);
    expect(skus).toContain('status_pack_21');
    expect(skus).toContain('status_vip_3m_101');
    for (const p of STATUS_STUDIO_PACKS) {
      expect(p.priceInr).toBeGreaterThanOrEqual(10);
      expect(p.playProductId.length).toBeGreaterThan(3);
      for (const t of [p.title, p.subtitle]) {
        expect(ODIA.test(t.hi) || ODIA.test(t.en)).toBe(false);
        expect(DEVANAGARI.test(t.or) || DEVANAGARI.test(t.en)).toBe(false);
      }
    }
    // The old ₹2 / ₹5 packs are gone everywhere
    const all = getAllBillingPlans().map((p) => p.sku as string);
    expect(all).not.toContain('poster_pack_10_rs2');
    expect(all).not.toContain('video_pack_10_rs5');
    expect(all).not.toContain('festival_poster_annual');
    for (const p of getAllBillingPlans()) {
      if (p.priceInr > 0) expect(p.priceInr).toBeGreaterThanOrEqual(10);
    }

    expect(CONSUMABLE_SKUS.has('status_pack_21')).toBe(true);
    for (const p of STATUS_VIP_PLANS) expect(CONSUMABLE_SKUS.has(p.sku)).toBe(true);
    expect(STATUS_VIP_PLANS.map((p) => [p.priceInr, p.durationDays])).toEqual([[101, 92], [151, 184], [251, 366]]);
    expect(new Set(STATUS_VIP_PLANS.map((p) => p.playProductId)).size).toBe(3);

    const pack = getPlanBySku('status_pack_21')!;
    const vip = getPlanBySku('status_vip_3m_101')!;
    const pro = getPlanBySku('pro_annual')!;
    expect([pack.priceInr, vip.priceInr]).toEqual([21, 101]);
    expect([pack.durationDays, vip.durationDays]).toEqual([92, 92]);
    expect(pack.priceInr).toBeLessThan(vip.priceInr);
    expect(vip.priceInr).toBeLessThan(pro.priceInr);
  });

  it('2. Ledger: ad = +1, Shubh Pack adds photo + video credits, VIP and PRO are unlimited for both', () => {
    expect(entitlementService.getPosterStudioQuota().canExport).toBe(false);
    expect(entitlementService.getVideoStudioQuota().canExport).toBe(false);

    entitlementService.applyVerifiedPlan('status_pack_21', 'T-PACK', 'sandbox_preview');
    expect(entitlementService.getPosterStudioQuota().creditsRemaining).toBe(STATUS_PACK_POSTER_CREDITS);
    expect(entitlementService.getVideoStudioQuota().creditsRemaining).toBe(STATUS_PACK_VIDEO_CREDITS);
    // A second pack adds on top (and gives all that is left a fresh 3 months)
    entitlementService.applyVerifiedPlan('status_pack_21', 'T-PACK-2', 'sandbox_preview');
    expect(entitlementService.getPosterStudioQuota().creditsRemaining).toBe(STATUS_PACK_POSTER_CREDITS * 2);
    // After 3 months the pack is over; a credit earned with an ad stays
    entitlementService.grantPosterStudioAdCredit(1);
    const realNow = Date.now;
    try {
      Date.now = () => realNow() + 91 * 86400000;
      expect(entitlementService.getPosterStudioQuota().creditsRemaining).toBe(STATUS_PACK_POSTER_CREDITS * 2 + 1);
      expect(entitlementService.getShubhPackUntil()).not.toBeNull();
      Date.now = () => realNow() + 93 * 86400000;
      expect(entitlementService.getPosterStudioQuota().creditsRemaining).toBe(1);
      expect(entitlementService.getVideoStudioQuota().canExport).toBe(false);
      expect(entitlementService.getShubhPackUntil()).toBeNull();
      expect(entitlementService.getWeddingInviteAccess('video').allowed).toBe(false);
    } finally {
      Date.now = realNow;
    }

    entitlementService.resetSandboxState();
    expect(entitlementService.hasStatusVipPass()).toBe(false);
    entitlementService.applyVerifiedPlan('status_vip_3m_101', 'T-VIP', 'sandbox_preview');
    expect(entitlementService.hasStatusVipPass()).toBe(true);
    const until = entitlementService.getStatusVipUntil()!;
    const days = (until - Date.now()) / 86400000;
    expect(days).toBeGreaterThan(91);
    expect(days).toBeLessThanOrEqual(92.01);
    expect(entitlementService.getPosterStudioQuota().hasUnlimited).toBe(true);
    expect(entitlementService.getVideoStudioQuota().hasUnlimited).toBe(true);
    // Renewing early extends from the current end date
    entitlementService.applyVerifiedPlan('status_vip_3m_101', 'T-VIP-2', 'sandbox_preview');
    expect((entitlementService.getStatusVipUntil()! - Date.now()) / 86400000).toBeGreaterThan(183);
    // The longer plans run their own length
    for (const [sku, min, max] of [['status_vip_6m_151', 183, 184.01], ['status_vip_12m_251', 365, 366.01]] as const) {
      entitlementService.resetSandboxState();
      entitlementService.applyVerifiedPlan(sku, `T-${sku}`, 'sandbox_preview');
      const left = (entitlementService.getStatusVipUntil()! - Date.now()) / 86400000;
      expect(left).toBeGreaterThan(min);
      expect(left).toBeLessThanOrEqual(max);
      expect(entitlementService.getVideoStudioQuota().hasUnlimited).toBe(true);
    }

    entitlementService.resetSandboxState();
    entitlementService.applyVerifiedPlan('pro_annual', 'T-PRO', 'sandbox_preview');
    expect(entitlementService.getPosterStudioQuota().hasUnlimited).toBe(true);
    expect(entitlementService.getVideoStudioQuota().hasUnlimited).toBe(true);
  });

  it('3. Today\'s Panchang poster is free; festival, video and premium designs show the unlock strip', () => {
    const hiFree = renderStudio('hi');
    expect(hiFree).toContain('data-testid="photo-poster-studio"');
    expect(hiFree).toContain('यह मुफ़्त है');
    expect(hiFree).not.toContain('data-testid="poster-unlock-strip"');
    expect(hiFree).toContain('data-testid="status-card-share-btn"');
    expect(hiFree).toContain('data-testid="status-card-download-btn"');

    const hiFestival = renderStudio('hi', { initialOccasion: 'festival' });
    expect(hiFestival).toContain('data-testid="poster-unlock-strip"');
    expect(hiFestival).toContain('नमूना • खोलें');
    expect(hiFestival).toContain('data-testid="poster-ad-unlock-btn"');
    expect(hiFestival).toContain('data-testid="poster-buy-pack-btn"');
    expect(hiFestival).toContain('data-testid="poster-buy-vip-btn"');

    const enVideo = renderStudio('en', { initialFormat: 'royal_video_916' });
    expect(enVideo).toContain('data-testid="royal-video-preview-canvas"');
    expect(enVideo).toContain('data-testid="poster-unlock-strip"');
    expect(enVideo).toContain('data-testid="royal-video-share-btn"');
    expect(enVideo).toContain('data-testid="studio-video-frames-grid"');

    // Exactly the 3 premium designs carry the badge; the daily defaults are free designs
    expect(hiFree.match(/data-testid="studio-premium-badge"/g)?.length).toBe(3);
    expect(PHOTO_SCENIC_FRAMES.filter((f) => f.premium).length).toBe(3);
    expect(VIDEO_SCENIC_FRAMES.filter((f) => f.premium).length).toBe(3);
    for (const preset of DAILY_GREETING_PRESETS) {
      expect(isPremiumScenicFrame(preset.defaultPhotoFrameId)).toBe(false);
      expect(isPremiumScenicFrame(preset.defaultVideoFrameId)).toBe(false);
    }
    expect(isPremiumScenicFrame('photo_21_swarna_mandir')).toBe(true);
    expect(isPremiumScenicFrame('video_23_diya_toran')).toBe(true);
    expect(isPremiumScenicFrame('photo_01_puri_sunrise')).toBe(false);
    expect(isPremiumScenicFrame(undefined)).toBe(false);
  });

  it('4. Access pill shows pack credits, VIP and PRO correctly', () => {
    entitlementService.applyVerifiedPlan('status_pack_21', 'T-PACK', 'sandbox_preview');
    const hiPack = renderStudio('hi', { initialOccasion: 'festival' });
    expect(hiPack).toContain('फ़ोटो बाकी');
    expect(hiPack).not.toContain('data-testid="poster-unlock-strip"');

    entitlementService.resetSandboxState();
    entitlementService.applyVerifiedPlan('status_vip_3m_101', 'T-VIP', 'sandbox_preview');
    const enVip = renderStudio('en', { initialFormat: 'royal_video_916' });
    expect(enVip).toContain('VIP • unlimited');
    expect(enVip).not.toContain('data-testid="poster-unlock-strip"');

    entitlementService.resetSandboxState();
    entitlementService.applyVerifiedPlan('pro_annual', 'T-PRO', 'sandbox_preview');
    const orPro = renderStudio('or', { initialOccasion: 'birthday' });
    expect(orPro).toContain('PRO • ଅସୀମିତ');
    expect(orPro).not.toContain('data-testid="poster-unlock-strip"');
  });

  it('5. Every language renders in its own script with no tech jargon on screen', () => {
    for (const lang of ['or', 'hi', 'en'] as const) {
      for (const extra of [{}, { initialOccasion: 'festival' as const }, { initialFormat: 'royal_video_916' as const }]) {
        const html = renderStudio(lang, extra);
        if (lang !== 'or') expect(ODIA.test(html)).toBe(false);
        // "HoliznaCC0" is an artist's published name (shown in the music credit), not jargon.
        const visible = html.replace(/HoliznaCC0/g, '');
        for (const jargon of ['CC0', '1080×1350', '1080x1350', '9:16', 'PNG', 'Page 2']) {
          expect(visible).not.toContain(jargon);
        }
        expect(html).not.toContain('studio-20-');
        expect(html).toContain('data-testid="poster-open-gate-btn"');
        expect(html).toContain('data-testid="royal-occasion-strip"');
        expect(html).toContain('data-testid="poster-sender-name-input"');
      }
    }
    // One Send button that opens the list of all apps
    for (const [lang, word] of [['hi', 'फ़ोटो भेजें'], ['or', 'ଫଟୋ ପଠାନ୍ତୁ'], ['en', 'Send the photo']] as const) {
      expect(renderStudio(lang)).toContain(word);
      expect(renderStudio(lang)).toContain('WhatsApp, Telegram, Gmail…');
    }
  });

  it('6. Unlock sheet reads every price and count from plans.ts in all three languages', () => {
    for (const lang of ['or', 'hi', 'en'] as const) {
      localStorage.setItem('divyajyoti_lang', lang);
      const html = withFakeDocument(() =>
        renderToStaticMarkup(
          <I18nProvider>
            <StatusStudioUnlockSheet
              open
              mode="poster"
              reason="premium_design"
              busySku="none"
              posterCredits={0}
              videoCredits={0}
              onClose={() => {}}
              onWatchAd={() => {}}
              onBuy={() => {}}
              onOpenProPlans={() => {}}
            />
          </I18nProvider>
        )
      );
      expect(html).toContain('data-testid="status-unlock-sheet"');
      expect(html).toContain('data-testid="status-unlock-ad-btn"');
      expect(html).toContain('data-testid="status-unlock-pack-btn"');
      for (const p of STATUS_VIP_PLANS) expect(html).toContain(`data-testid="status-unlock-vip-${p.sku}"`);
      expect(html).toContain('data-testid="status-unlock-pro-btn"');
      expect(html).not.toContain('data-testid="status-unlock-have-line"');
      if (lang !== 'or') expect(ODIA.test(html)).toBe(false);
      if (lang !== 'hi') expect(DEVANAGARI.test(html)).toBe(false);
      if (lang === 'en') {
        expect(html).toContain(`₹${getPlanBySku('status_pack_21')!.priceInr}`);
        expect(html).toContain(`₹${getPlanBySku('status_vip_3m_101')!.priceInr}`);
        expect(html).toContain(`₹${getPlanBySku('pro_annual')!.priceInr}`);
        expect(html).toContain(`${STATUS_PACK_POSTER_CREDITS} photos + ${STATUS_PACK_VIDEO_CREDITS} videos`);
        expect(html).not.toContain('Google Play');
      }
    }

    localStorage.setItem('divyajyoti_lang', 'en');
    const withCredits = withFakeDocument(() =>
      renderToStaticMarkup(
        <I18nProvider>
          <StatusStudioUnlockSheet
            open
            mode="video"
            reason="video"
            busySku="status_pack_21"
            posterCredits={3}
            videoCredits={1}
            onClose={() => {}}
            onWatchAd={() => {}}
            onBuy={() => {}}
            onOpenProPlans={() => {}}
          />
        </I18nProvider>
      )
    );
    expect(withCredits).toContain('You have: 3 photos • 1 videos');
    expect(withCredits).toContain('1 video free');
  });

  it('7. No price is typed into the studio source; watermark stamp follows the language', () => {
    for (const file of ['../components/studio/StatusStudio.tsx', '../components/studio/StatusStudioUnlockSheet.tsx']) {
      const src = fs.readFileSync(path.resolve(__dirname, file), 'utf8');
      expect(/₹\s?[0-9०-९୦-୯]/.test(src)).toBe(false);
      expect(src).not.toContain('poster_pack_10_rs2');
      expect(src).not.toContain('video_pack_10_rs5');
    }
    expect(fs.existsSync(path.resolve(__dirname, '../components/calendar/RoyalPosterAccessGateModal.tsx'))).toBe(false);

    expect(getPreviewStampText('en')).toBe('DivyaJyoti • Preview');
    expect(ODIA.test(getPreviewStampText('or'))).toBe(true);
    expect(DEVANAGARI.test(getPreviewStampText('hi'))).toBe(true);
    expect(ODIA.test(getPreviewStampText('hi'))).toBe(false);
    expect(DEVANAGARI.test(getPreviewStampText('or'))).toBe(false);
  });

  it('10. The 1-ad popup in the studio promises one item, not a 24-hour pass; other pages keep the 24-hour text', () => {
    for (const lang of ['or', 'hi', 'en'] as const) {
      localStorage.setItem('divyajyoti_lang', lang);
      const render = (rewardKind?: 'pass_24h' | 'one_item') =>
        withFakeDocument(() =>
          renderToStaticMarkup(
            <I18nProvider>
              <RewardedAdModal
                open
                passKey="poster_single_ad_reward"
                rewardTitle="x"
                rewardKind={rewardKind}
                onClose={() => {}}
                onUnlocked={() => {}}
              />
            </I18nProvider>
          )
        );
      // Visible text only (icon SVGs carry width="24")
      const text = (html: string) => html.replace(/<[^>]*>/g, ' ');
      const oneItem = text(render('one_item'));
      const legacy = text(render());
      expect(/24|२४|୨୪/.test(oneItem)).toBe(false);
      expect(/24|२४|୨୪/.test(legacy)).toBe(true);
      for (const html of [oneItem, legacy]) {
        if (lang !== 'or') expect(ODIA.test(html)).toBe(false);
        if (lang === 'en') expect(html).toContain(`₹${getPlanBySku('pro_annual')!.priceInr}/yr`);
      }
    }
  });

  it('11. Music: each recorded track shows its real title, artist and source; no "copyright-free" promise', () => {
    const NOTE = /data-testid="studio-music-note"[^>]*>([^<]*)</;
    const freeText = { or: 'କଳାକାର ସମସ୍ତଙ୍କ ମାଗଣା ବ୍ୟବହାର ପାଇଁ ଦେଇଛନ୍ତି', hi: 'कलाकार ने सबके मुफ़्त उपयोग हेतु दिया है', en: 'free for anyone to use' };
    for (const lang of ['or', 'hi', 'en'] as const) {
      const html = renderStudio(lang, { initialFormat: 'royal_video_916' });
      const note = (html.match(NOTE) || [])[1] || '';
      // The studio opens with a tune of the app itself, and does not name an outside artist for it.
      expect(note).toMatch(/Raga Bhupali|राग भूपाली|ରାଗ ଭୂପାଳୀ/);
      expect(note).not.toContain('FreePD');
      expect(readFileSync('src/components/studio/StatusStudio.tsx', 'utf8')).toContain(freeText[lang]);
      // The picker lists the 8 own tunes + 25 recorded tracks, recorded ones with "artist • source".
      const picker = (html.match(/data-testid="royal-music-select"[^>]*>([\s\S]*?)<\/select>/) || [])[1] || '';
      expect(picker.match(/<option\b/g)?.length).toBe(33);
      expect(picker).toContain(' — HoliznaCC0 • Free Music Archive');
      expect(picker).toContain(' — Kevin MacLeod • FreePD');
      for (const gone of ['Canon in D', 'Happy Birthday To You', 'Pan Flute', 'Ukulele', 'Guitar Mellow']) {
        expect(html).not.toContain(gone);
      }
      expect(/कॉपीराइट-मुक्त|କପିରାଇଟ୍-ମୁକ୍ତ|copyright-free/i.test(html)).toBe(false);
    }
  });

  it('9. Coming-festival chips get real engine festivals with trilingual titles', () => {
    const { upcoming } = scanUpcomingFestivals({
      latitude: JAIPUR.lat,
      longitude: JAIPUR.lon,
      selectedDate: '2026-10-01',
      editionId: JAIPUR.edition,
      stateEn: JAIPUR.state,
      maxCount: 8,
      maxDays: 40,
    });
    expect(upcoming.length).toBeGreaterThan(0);
    expect(upcoming.length).toBeLessThanOrEqual(8);
    for (const f of upcoming) {
      expect(f.iso).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(f.iso >= '2026-10-01' && f.iso <= '2026-11-10').toBe(true);
      expect(f.titleEn.length).toBeGreaterThan(1);
      expect(ODIA.test(f.titleHi) || ODIA.test(f.titleEn)).toBe(false);
    }
  });

  it('12. Photo poster has a Post and a full-screen Status size; free-for-now hides premium and pack text', async () => {
    const en = renderStudio('en');
    expect(en).toContain('data-testid="poster-shape-post"');
    expect(en).toContain('data-testid="poster-shape-status"');
    expect(en).toContain('Full screen');
    for (const lang of ['or', 'hi'] as const) {
      const html = renderStudio(lang);
      expect(html).toContain('data-testid="poster-shape-status"');
      expect(html).not.toContain('Full screen');
    }
    const renderer = fs.readFileSync(path.join(__dirname, '../core/social/statusCardRenderer.ts'), 'utf8');
    expect(renderer).toContain('function renderShapedCanvas');
    expect(renderer).toMatch(/STATUS_SHAPE_SIZE\s*=\s*\{\s*w:\s*1080,\s*h:\s*1920\s*\}/);
    const { setFreeForNowForTests } = await import('../core/commerce/freeForNow');
    setFreeForNowForTests({ allFree: true, adsOff: true });
    try {
      const free = renderStudio('en');
      expect(free).not.toContain('data-testid="studio-premium-badge"');
      expect(free).not.toContain('data-testid="poster-unlock-strip"');
    } finally {
      setFreeForNowForTests({ allFree: false, adsOff: false });
    }
  });
});
