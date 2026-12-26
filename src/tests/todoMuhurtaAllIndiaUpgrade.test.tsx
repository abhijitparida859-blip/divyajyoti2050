import React from 'react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { I18nProvider } from '../localization/i18n';
import {
  getLiveAstroChronometry,
  getTodayWindows,
  getVedicGhatiVighati,
} from '../core/todo/todoPlanner';
import { findPersonalMuhurtas } from '../core/muhurta/muhurta_finder_engine';
import {
  FREE_WATCH_LOGO_IDS,
  VEDIC_WATCH_LOGOS,
  getDefaultWatchLogoForState,
} from '../core/todo/vedicWatchLogos';
import { saveUserLocation, PAN_INDIA_MAJOR_CITIES } from '../core/geo/mobileLocationService';
import { SmartVedicTodo } from '../components/todo/SmartVedicTodo';
import { adDocKey, entitlementService, MUHURTA_LONG_SCAN_AD } from '../core/commerce/entitlementService';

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

describe('All-India Shubha Karya & Vedic Muhurta Planner (#todo) 1900–2150 Audit', () => {
  beforeEach(() => {
    installMemoryStorage();
    entitlementService.resetSandboxState();
  });

  it('fixes Surya Siddhanta Pala/Vighati (24s) vs Vipala (0.4s), Hindi rulerOr script leak, Night Choghadiya, 24 Horas & Dishashool', () => {
    const dt = new Date(2026, 10, 25, 12, 13, 48); // Wednesday afternoon
    const ghatiInfo = getVedicGhatiVighati(dt, '06:30 AM');
    expect(ghatiInfo.ghati).toBeGreaterThanOrEqual(0);
    expect(ghatiInfo.ghati).toBeLessThan(60);
    expect(ghatiInfo.pala).toBe(ghatiInfo.vighati);
    expect(ghatiInfo.pala).toBeGreaterThanOrEqual(0);
    expect(ghatiInfo.pala).toBeLessThan(60);
    expect(ghatiInfo.vipala).toBeGreaterThanOrEqual(0);
    expect(ghatiInfo.vipala).toBeLessThan(60);

    const win = getTodayWindows(dt);
    const chrono = getLiveAstroChronometry(dt, win);

    // 8 Day Choghadiya + 8 Night Choghadiya + 24 Planetary Horas
    expect(chrono.dayChoghadiya).toHaveLength(8);
    expect(chrono.nightChoghadiya).toHaveLength(8);
    expect(chrono.allHoras).toHaveLength(24);

    // Zero Odia script leakage inside Hindi Choghadiya rulers!
    for (const slot of [...chrono.dayChoghadiya, ...chrono.nightChoghadiya]) {
      expect(/[\u0B00-\u0B7F]/.test(slot.ruler.hi)).toBe(false);
      expect(/[\u0900-\u097F]/.test(slot.ruler.or)).toBe(false);
    }

    // Dishashool computed cleanly across all 3 scripts
    expect(chrono.dishashool.directionKey).toBe('north'); // Wednesday = North Dishashool
    expect(/[\u0900-\u097F]/.test(chrono.dishashool.remedy.or)).toBe(false);
    expect(/[\u0B00-\u0B7F]/.test(chrono.dishashool.remedy.hi)).toBe(false);
    expect(/[\u0900-\u097F\u0B00-\u0B7F]/.test(chrono.dishashool.remedy.en)).toBe(false);
  });

  it('computes dynamic location-dependent Muhurta windows (Guwahati vs Mumbai), excludes Kharmas for Vivaha & supports all 9 categories', () => {
    const testDate = new Date(2026, 10, 18); // Nov 18, 2026
    // Guwahati (91.74E) vs Mumbai (72.88E) -> sunrise differs by >65 minutes, so auspiciousWindow MUST differ!
    const guwahatiRes = findPersonalMuhurtas({
      eventType: 'gold',
      startDate: testDate,
      scanDays: 30,
      lat: 26.1844,
      lon: 91.7458,
    });
    const mumbaiRes = findPersonalMuhurtas({
      eventType: 'gold',
      startDate: testDate,
      scanDays: 30,
      lat: 19.076,
      lon: 72.8777,
    });
    expect(guwahatiRes.candidates.length).toBeGreaterThan(0);
    expect(mumbaiRes.candidates.length).toBeGreaterThan(0);

    const commonDate = guwahatiRes.candidates.find(g =>
      mumbaiRes.candidates.some(m => m.dateStr === g.dateStr)
    );
    expect(commonDate).toBeDefined();
    const mumbaiSameDay = mumbaiRes.candidates.find(m => m.dateStr === commonDate!.dateStr)!;
    expect(commonDate!.auspiciousWindow).not.toBe(mumbaiSameDay.auspiciousWindow);

    // Kharmas (Dec 20, 2026 — Sun in Dhanu) MUST return 0 Vivaha candidates in a 15-day scan!
    const kharmasVivaha = findPersonalMuhurtas({
      eventType: 'vivaha',
      startDate: new Date(2026, 11, 20),
      scanDays: 15,
      lat: 28.6139,
      lon: 77.209,
    });
    expect(kharmasVivaha.candidates.length).toBe(0);

    // All 9 All-India categories work cleanly
    for (const ev of ['vivaha', 'griha_pravesh', 'vehicle', 'gold', 'property', 'business', 'naming', 'travel', 'finance'] as const) {
      const scan = findPersonalMuhurtas({
        eventType: ev,
        startDate: new Date(2026, 10, 1),
        scanDays: 60,
        lat: 28.6139,
        lon: 77.209,
      });
      expect(scan.candidates.length).toBeGreaterThan(0);
    }
  });

  it('adapts default Watch Face & default Pan-India location synchronously across Watch, Dropdowns & WhatsApp Card', () => {
    expect(getDefaultWatchLogoForState('Maharashtra')).toBe('om_royal');
    expect(getDefaultWatchLogoForState('Delhi')).toBe('om_royal');
    expect(getDefaultWatchLogoForState('Odisha')).toBe('nilachakra');

    // Fresh English load with no saved location must sync BOTH dropdown and Watch header to New Delhi (not Puri!)
    const freshWin = getTodayWindows(new Date(2026, 10, 26), 'en');
    expect(freshWin.locationName.en).toContain('Delhi');

    // Fresh Odia load with no saved location must sync BOTH dropdown and Watch header to Puri (Srikshetra)
    const odiaWin = getTodayWindows(new Date(2026, 10, 26), 'or');
    expect(odiaWin.locationName.en).toContain('Puri');

    const pune = PAN_INDIA_MAJOR_CITIES.find(c => c.id === 'in_pune')!;
    saveUserLocation(pune);

    for (const lng of ['or', 'hi', 'en'] as const) {
      localStorage.setItem('divyajyoti_lang', lng);
      const html = renderToStaticMarkup(
        <I18nProvider>
          <SmartVedicTodo />
        </I18nProvider>
      );

      // Must NOT show Jagannath Nilachakra as active watch button when Pune (Maharashtra) is selected!
      expect(html).not.toContain('ଜଗନ୍ନାଥ ନୀଳଚକ୍ର ରୟାଲ୍');
      expect(html).not.toContain('जगन्नाथ नीलचक्र रॉयल');

      // Must NOT mislabel 24s as Vipala ("ବିପଳ (୨୪ସେ)" / "विपल (२४से)")
      expect(html).not.toContain('ବିପଳ (୨୪ସେ)');
      expect(html).not.toContain('विपल (२४से)');

      expect(html).toContain('data-testid="vedic-pala-vighati-card"');
      expect(html).toContain('data-testid="open-viral-muhurta-card-btn"');
      // The place is changed in the top bar only; good times and the muhurta finder moved
      // to the Panchang and Calendar pages, the Planner just links there.
      expect(html).not.toContain('data-testid="todo-state-select"');
      expect(html).not.toContain('data-testid="todo-district-select"');
      expect(html).not.toContain('data-testid="todo-tab-day-chog"');
      expect(html).not.toContain('data-testid="muhurta-scan-30d-btn"');
      expect(html).toContain('data-testid="todo-elsewhere-muhurat"');
      expect(html).toContain('data-testid="todo-elsewhere-calendar"');
    }
  });

  it('6 dials are free and one ad opens one more; 30 days of good days are free and one ad opens the year', () => {
    expect(FREE_WATCH_LOGO_IDS.size).toBe(6);
    expect(entitlementService.canUseWatchLogo('om_royal', FREE_WATCH_LOGO_IDS)).toBe(true);
    entitlementService.grantRewardedPass(adDocKey('watch_dial', 'surya_kavach'));
    const open = VEDIC_WATCH_LOGOS.filter((w) => entitlementService.canUseWatchLogo(w.id, FREE_WATCH_LOGO_IDS)).map((w) => w.id);
    expect(open).toHaveLength(7);
    expect(open).toContain('surya_kavach');
    // The next day the ad is over: the watch on the Planner goes back to a free dial (VedicWatch3D asks at every drawing)
    vi.useFakeTimers({ now: Date.now() + 25 * 3600 * 1000 });
    expect(entitlementService.canUseWatchLogo('surya_kavach', FREE_WATCH_LOGO_IDS)).toBe(false);
    vi.useRealTimers();
    entitlementService.applyVerifiedPlan('planner_pass_3m_51', 'ORD-PL', 'sandbox');
    expect(VEDIC_WATCH_LOGOS.every((w) => entitlementService.canUseWatchLogo(w.id, FREE_WATCH_LOGO_IDS))).toBe(true);

    expect(entitlementService.canScanMuhurtaDays(30)).toBe(true);
    expect(entitlementService.canScanMuhurtaDays(90)).toBe(false);
    entitlementService.grantRewardedPass(MUHURTA_LONG_SCAN_AD);
    expect(entitlementService.canScanMuhurtaDays(365)).toBe(true);

    expect(entitlementService.getAdPdfAccess('muhurta', 'x').allowed).toBe(false);
    entitlementService.applyVerifiedPlan('pandit_milan_1m_299', 'ORD-PM', 'sandbox');
    expect(entitlementService.getAdPdfAccess('muhurta', 'x').allowed).toBe(true);
  });
});
