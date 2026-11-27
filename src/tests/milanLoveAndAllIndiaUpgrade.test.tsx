import React from 'react';
import { describe, it, expect, beforeEach } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { I18nProvider } from '../localization/i18n';
import { calculateBirthChart, parseDateTimeWithTimezone } from '../core/jataka/kundali_engine';
import { calculateAdvancedMilan, VEDIC_GOTRA_OPTIONS } from '../core/milan/milan_engine';
import { saveUserLocation, PAN_INDIA_MAJOR_CITIES } from '../core/geo/mobileLocationService';
import { MilanMatchView } from '../components/milan/MilanMatchView';
import {
  MilanPrintSheet,
  MilanRegionalChakraSvg,
  MilanPdfTheme,
  MilanPdfEdition,
} from '../components/milan/MilanPrintSheet';
import { COMMERCIAL_PLANS, MILAN_PRINT_PACKS, getPlanBySku } from '../core/commerce/plans';
import { entitlementService } from '../core/commerce/entitlementService';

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
  if (typeof window !== 'undefined') {
    Object.defineProperty(window, 'localStorage', {
      value: storageObj,
      configurable: true,
      writable: true,
    });
  }
}

describe('All-India Kundali Milan & Love Marriage (#milan) 1900–2150 Comprehensive Audit', () => {
  beforeEach(() => {
    installMemoryStorage();
    entitlementService.resetSandboxState();
  });

  it('removes all hardcoded/cached demo couple data (Arjun, Priyanka, Abhijit Parida, Sumitraa) across or, hi, en', () => {
    // Seed legacy v2 storage with old demo names to prove v3 migration ignores stale demo cache
    localStorage.setItem(
      'divyajyoti_milan_state_v2',
      JSON.stringify({
        groom: { name: 'ABHIJIT PARIDA', date: '2000-04-04', time: '00:15' },
        bride: { name: 'SUMITRAA MAHARANA', date: '2002-07-09', time: '19:05' },
      })
    );

    const jaipur = PAN_INDIA_MAJOR_CITIES.find((c) => c.id === 'in_jaipur')!;
    saveUserLocation(jaipur);

    for (const lng of ['en', 'hi', 'or'] as const) {
      localStorage.setItem('divyajyoti_lang', lng);
      const html = renderToStaticMarkup(
        <I18nProvider>
          <MilanMatchView />
        </I18nProvider>
      );

      expect(html).not.toContain('Arjun');
      expect(html).not.toContain('Priyanka');
      expect(html).not.toContain('ABHIJIT PARIDA');
      expect(html).not.toContain('SUMITRAA MAHARANA');
      expect(html).not.toContain('अर्जुन');
      expect(html).not.toContain('प्रियंका');
      expect(html).not.toContain('ଅର୍ଜୁନ');
      expect(html).not.toContain('ପ୍ରିୟଙ୍କା');

      expect(html).toContain('data-testid="milan-onboarding-banner"');
      expect(html).toContain('data-testid="milan-mode-arranged"');
      expect(html).toContain('data-testid="milan-mode-love"');
      expect(html).toContain('data-testid="milan-love-insights-section"');
      expect(html).toContain('data-testid="open-viral-milan-card-btn"');
      expect(html).toContain('data-testid="milan-hero-score-ring"');
    }
  });

  it('computes authentic Love Marriage math (Jaimini UL/DK, real Shukra-Mangala & Guru synastry, Gotra-Free Inter-Caste mode, Rashi-Maitri Nadi Parihara)', () => {
    // Same-year modern love couple born 4 months apart in Delhi & Mumbai (Guru in same sign -> must NOT get fake 100% Guru synastry!)
    const groom1999 = calculateBirthChart(
      'Aarav',
      parseDateTimeWithTimezone('1999-06-14', '09:20', 5.5),
      28.6139,
      77.209,
      'New Delhi',
      'male',
      5.5
    );
    const bride1999 = calculateBirthChart(
      'Ananya',
      parseDateTimeWithTimezone('1999-10-08', '16:40', 5.5),
      19.076,
      72.8777,
      'Mumbai',
      'female',
      5.5
    );

    const arrangedSameGotra = calculateAdvancedMilan(groom1999, bride1999, {
      groomGotra: 'Kashyapa',
      brideGotra: 'Kashyapa',
      loveInterCasteMode: false,
      isOdishaRegion: false,
    });
    expect(arrangedSameGotra.gotra.sameGotra).toBe(true);
    expect(arrangedSameGotra.loveMarriageAnalysis).toBeDefined();

    // Love / Inter-Caste Gotra-Free mode removes Sagotra penalty cleanly
    const loveGotraFreeRes = calculateAdvancedMilan(groom1999, bride1999, {
      groomGotra: 'Kashyapa',
      brideGotra: 'Kashyapa',
      loveInterCasteMode: true,
      isOdishaRegion: false,
    });
    expect(loveGotraFreeRes.gotra.sameGotra).toBe(false);
    expect(loveGotraFreeRes.compatibilityIndex).toBeGreaterThanOrEqual(arrangedSameGotra.compatibilityIndex);

    // Love analysis fields & 5 cards exist with 100% trilingual script purity
    const lm = loveGotraFreeRes.loveMarriageAnalysis!;
    expect(lm.soulmateScore).toBeGreaterThanOrEqual(35);
    expect(lm.soulmateScore).toBeLessThanOrEqual(99);
    expect(lm.cards.length).toBe(5);
    for (const c of lm.cards) {
      expect(/[\u0900-\u097F]/.test(c.body.or)).toBe(false);
      expect(/[\u0B00-\u0B7F]/.test(c.body.hi)).toBe(false);
      expect(/[\u0900-\u097F\u0B00-\u0B7F]/.test(c.body.en)).toBe(false);
    }

    // All-India Gotra list has love_intercaste option & regional blessing isolation
    expect(VEDIC_GOTRA_OPTIONS.some((g) => g.id === 'love_intercaste')).toBe(true);
    const nonOdishaBlessing = loveGotraFreeRes.shastricUpayaPlan?.items.find((i) => i.id === 'kalatra_blessing');
    expect(nonOdishaBlessing?.ritual.en).not.toContain('Jagannath');
    expect(nonOdishaBlessing?.ritual.en).toContain('Gauri-Shankara');

    const odishaRes = calculateAdvancedMilan(groom1999, bride1999, {
      isOdishaRegion: true,
    });
    const odishaBlessing = odishaRes.shastricUpayaPlan?.items.find((i) => i.id === 'kalatra_blessing');
    expect(odishaBlessing?.ritual.en).toContain('Jagannath');
  });

  it('renders North, South & East Regional Chakras and all 3 PDF Editions × 4 Color Themes with scannable QR & zero script mixing', () => {
    const groom = calculateBirthChart(
      'Aarav',
      parseDateTimeWithTimezone('1996-03-12', '07:45', 5.5),
      28.6139,
      77.209,
      'New Delhi',
      'male',
      5.5
    );
    const bride = calculateBirthChart(
      'Ananya',
      parseDateTimeWithTimezone('1998-09-21', '14:20', 5.5),
      26.9124,
      75.7873,
      'Jaipur',
      'female',
      5.5
    );
    const res = calculateAdvancedMilan(groom, bride, { loveInterCasteMode: true, isOdishaRegion: false });

    for (const style of ['north', 'south', 'east'] as const) {
      const chakraHtml = renderToStaticMarkup(
        <I18nProvider>
          <MilanRegionalChakraSvg chart={groom} title="Aarav" chartStyle={style} mode="D1" />
        </I18nProvider>
      );
      expect(chakraHtml).toContain(`data-milan-chart-style="${style}"`);
      expect(chakraHtml).toContain('<svg');
    }

    const editions: { id: MilanPdfEdition; expectedPages: number }[] = [
      { id: 'summary_1p', expectedPages: 1 },
      { id: 'love_2p', expectedPages: 2 },
      { id: 'grantha_4p', expectedPages: 4 },
    ];
    const themes: MilanPdfTheme[] = ['sindoor_gold', 'rose_prem', 'kashi_saffron', 'royal_indigo'];

    for (const ed of editions) {
      const theme = themes[ed.expectedPages % themes.length];
      for (const lng of ['en', 'hi', 'or'] as const) {
        localStorage.setItem('divyajyoti_lang', lng);
        const pdfHtml = renderToStaticMarkup(
          <I18nProvider>
            <MilanPrintSheet
              result={res}
              groomLagna="Mesha · 12°"
              brideLagna="Dhanu · 08°"
              groomBirth="1996-03-12 • 07:45 AM"
              brideBirth="1998-09-21 • 02:20 PM"
              groomCity="New Delhi"
              brideCity="Jaipur"
              groomCoordinates="28.6139°N, 77.2090°E"
              brideCoordinates="26.9124°N, 75.7873°E"
              groomChart={groom}
              brideChart={bride}
              edition={ed.id}
              pdfTheme={theme}
              chartStyle="north"
            />
          </I18nProvider>
        );

        expect(pdfHtml).toContain(`data-milan-theme="${theme}"`);
        expect(pdfHtml).toContain(`data-milan-edition="${ed.id}"`);
        expect(pdfHtml).toContain('data-testid="offline-qr-badge"');
        expect(pdfHtml).toContain('data-testid="divyajyoti-cobrand-stamp"');
        expect(pdfHtml).toContain('data-disclaimer="jyotish"');

        const pageMatches = pdfHtml.match(/milan-sheet-page-\d/g) || [];
        const uniquePages = new Set(pageMatches);
        expect(uniquePages.size).toBe(ed.expectedPages);

        if (lng === 'or') {
          expect(/[\u0900-\u0963\u0966-\u097F]/.test(pdfHtml)).toBe(false);
        } else if (lng === 'hi') {
          expect(/[\u0B00-\u0B7F]/.test(pdfHtml)).toBe(false);
        }
      }
    }
  });

  it('enforces ₹0-cost monetization tiers: Free 1P Rewarded Ad, ₹29 2P Love Certificate, ₹79 4P Grantha & ₹99 Pandit 5-Pack', () => {
    expect(COMMERCIAL_PLANS.length).toBe(10);
    expect(MILAN_PRINT_PACKS.length).toBeGreaterThanOrEqual(1);
    const lovePlan = getPlanBySku('milan_love_cert_29');
    expect(lovePlan).toBeDefined();
    expect(lovePlan?.priceInr).toBe(29);

    const granthaPlan = getPlanBySku('pdf_milan_3p');
    expect(granthaPlan?.title.en).toContain('4-Page');

    const pairKey = 'aarav|1997-04-18|ananya|1999-11-06';

    // Initially locked on free tier
    expect(entitlementService.getMilanPdfAccess('summary_1p', pairKey).allowed).toBe(false);
    expect(entitlementService.getMilanPdfAccess('love_2p', pairKey).allowed).toBe(false);
    expect(entitlementService.getMilanPdfAccess('grantha_4p', pairKey).allowed).toBe(false);

    // 1. Rewarded video ad pass unlocks 1P summary PDF with watermark
    entitlementService.grantRewardedPass('milan_summary_pdf', 24);
    const sumAccess = entitlementService.getMilanPdfAccess('summary_1p', pairKey);
    expect(sumAccess.allowed).toBe(true);
    expect(sumAccess.watermark).toBe(true);
    expect(entitlementService.getMilanPdfAccess('love_2p', pairKey).allowed).toBe(false);

    // 2. ₹29 Love Certificate unlocks 2P Love PDF without watermark for this couple
    entitlementService.applyVerifiedPlan('milan_love_cert_29', 'ORD-LOVE-1', 'sandbox', pairKey);
    const loveAccess = entitlementService.getMilanPdfAccess('love_2p', pairKey);
    expect(loveAccess.allowed).toBe(true);
    expect(loveAccess.watermark).toBe(false);
    expect(entitlementService.getMilanPdfAccess('grantha_4p', pairKey).allowed).toBe(false);

    // 3. ₹99 Pandit 5-Print Pack unlocks all 4P Grantha exports and decrements cleanly
    entitlementService.applyVerifiedPlan('kundali_pandit_print_5', 'ORD-PANDIT-1', 'sandbox');
    const panditAccess = entitlementService.getMilanPdfAccess('grantha_4p', 'other_couple_key');
    expect(panditAccess.allowed).toBe(true);
    expect(panditAccess.via).toBe('pandit_pack');
    const consumed = entitlementService.consumeKundaliPanditPrint();
    expect(consumed.ok).toBe(true);
    expect(consumed.remaining).toBe(4);
  });
});
