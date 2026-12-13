import React from 'react';
import { describe, it, expect, beforeEach } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { I18nProvider } from '../localization/i18n';
import {
  FESTIVAL_PUJA_SAMAGRI_KITS,
  calculateVedicTithiAnniversary,
} from '../core/panjika/tithiAnniversaryEngine';
import { findPersonalMuhurtas } from '../core/muhurta/muhurta_finder_engine';
import { MuhurtaFinderPanel } from '../components/todo/MuhurtaFinderPanel';
import { VedicTithiToolsSuite } from '../components/calendar/VedicTithiToolsSuite';
import { calculateOdiaCalendarDay } from '../core/panjika/odia_calendar_engine';
import { entitlementService } from '../core/commerce/entitlementService';

describe('Step 6: 1900–2150 Muhurta Finder, Janmatithi/Shraddha, Puja Samagri & Trial Print', () => {
  beforeEach(() => {
    if (typeof window === 'undefined') {
      const map = new Map<string, string>();
      (globalThis as any).localStorage = {
        length: 0,
        key: () => null,
        getItem: (k: string) => map.get(k) ?? null,
        setItem: (k: string, v: string) => map.set(k, String(v)),
        removeItem: (k: string) => map.delete(k),
        clear: () => map.clear(),
      };
      (globalThis as any).window = { localStorage: (globalThis as any).localStorage, dispatchEvent: () => true };
    } else {
      localStorage.clear();
    }
    entitlementService.resetSandboxState();
  });

  it('computes accurate Vedic Janmatithi & Pitru Shraddha Tithi dates across 1900..2150', () => {
    for (const targetYear of [1900, 1985, 2026, 2075, 2150]) {
      const janma = calculateVedicTithiAnniversary({
        mode: 'janmatithi',
        sourceDateStr: '1995-08-18', // Janmashtami-era Bhadrapada Krishna Ashtami
        targetYear,
        lat: 28.6139,
        lon: 77.209,
        editionId: 'drik_panchang',
        stateEn: 'Delhi',
      });
      expect(janma).not.toBeNull();
      expect(janma!.matchedDateStr.startsWith(`${targetYear}-`)).toBe(true);
      expect(janma!.observanceWindow.en).toContain('Sunrise');

      const shraddha = calculateVedicTithiAnniversary({
        mode: 'shraddha',
        sourceDateStr: '1952-10-12',
        targetYear,
        lat: 25.3176,
        lon: 82.9739,
        editionId: 'kashi_vishwanath',
        stateEn: 'Uttar Pradesh',
      });
      expect(shraddha).not.toBeNull();
      expect(shraddha!.matchedDateStr.startsWith(`${targetYear}-`)).toBe(true);
      expect(shraddha!.observanceWindow.en).toContain('Aparahna');
    }
  });

  it('finds personalized Muhurtas across custom 1900–2150 start dates with Rashi & Nakshatra filters', () => {
    const res2150 = findPersonalMuhurtas({
      eventType: 'griha_pravesh',
      startDate: new Date(2150, 1, 1),
      scanDays: 60,
      lat: 19.076,
      lon: 72.8777,
      natalNakshatraIndex: 3, // Rohini
      natalMoonSignIndex: 1, // Vrishabha
    });
    expect(res2150.candidates.length).toBeGreaterThan(0);
    expect(res2150.candidates[0].dateStr.startsWith('2150-')).toBe(true);

    const html = renderToStaticMarkup(
      <I18nProvider>
        <MuhurtaFinderPanel lat={19.076} lon={72.8777} cityLabel="Mumbai, Maharashtra" defaultYear={2026} defaultMonth={10} />
      </I18nProvider>
    );
    expect(html).toContain('data-testid="personal-muhurta-finder"');
    expect(html).toContain('2150');
  });

  it('provides trilingual Festival Puja Samagri Kits, Rewarded Ad unlock, and +1 Trial Calendar Print Credit', () => {
    expect(FESTIVAL_PUJA_SAMAGRI_KITS.length).toBeGreaterThanOrEqual(5);
    for (const kit of FESTIVAL_PUJA_SAMAGRI_KITS) {
      expect(kit.title.or.length).toBeGreaterThan(5);
      expect(kit.title.hi.length).toBeGreaterThan(5);
      expect(kit.title.en.length).toBeGreaterThan(5);
      expect(kit.items.length).toBeGreaterThanOrEqual(3);
    }

    expect(entitlementService.getCalendarPrintQuota().personalRemaining).toBe(0);
    entitlementService.grantRewardedTrialCalendarPrint();
    expect(entitlementService.getCalendarPrintQuota().personalRemaining).toBe(1);
    const consumed = entitlementService.consumeCalendarPrintCredit('personal');
    expect(consumed.ok).toBe(true);
    expect(consumed.remaining).toBe(0);

    const dayInfo = calculateOdiaCalendarDay(new Date(2026, 8, 14), 19.076, 72.8777, 'date_panchang', 'Maharashtra');
    const suiteHtml = renderToStaticMarkup(
      <I18nProvider>
        <VedicTithiToolsSuite
          selectedDayInfo={dayInfo}
          cityLabel="Mumbai"
          stateLabel="Maharashtra"
          stateEn="Maharashtra"
          editionId="date_panchang"
          lat={19.076}
          lon={72.8777}
          currentYear={2026}
          controlledTool="puja_kit"
        />
      </I18nProvider>
    );
    expect(suiteHtml).toContain('data-testid="vedic-tithi-tools-suite"');
  });
});
