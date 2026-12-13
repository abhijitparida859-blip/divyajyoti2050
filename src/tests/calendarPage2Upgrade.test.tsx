import React from 'react';
import fs from 'fs';
import path from 'path';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { I18nProvider } from '../localization/i18n';
import { OdiaCalendarView } from '../components/calendar/OdiaCalendarView';
import { PanjikaView } from '../components/panjika/PanjikaView';
import { VedicTithiToolsSuite } from '../components/calendar/VedicTithiToolsSuite';
import { entitlementService } from '../core/commerce/entitlementService';
import {
  CelestialTithiOrbStage3D,
  ChoghadiyaDial3D,
  BhachakraLagnaRing3D,
  NavagrahaMandala3D,
} from '../components/calendar/CelestialPanchangaStage3D';
import { calculatePanjika } from '../core/panjika/panjika_engine';
import {
  SRIMANDIR_DAILY_NITI,
  CHHAPANA_BHOGA_LIST,
  SRIMANDIR_32_BESHAS,
  calculateOdiaCalendarDay,
  calculateChoghadiya,
  calculateDailyLagnas,
} from '../core/panjika/odia_calendar_engine';
import {
  localizeSrimandirNiti,
  localizeChhapanaBhoga,
  localizeSrimandirBesha,
} from '../core/panjika/srimandirLocalization';
import {
  getSavedUserLocation,
  getSavedPanjikaEdition,
  saveSelectedPanjikaEdition,
  saveUserLocation,
  getRepresentativeLocationForState,
} from '../core/geo/mobileLocationService';
import { OFFICIAL_INDIA_DISTRICTS_BY_STATE } from '../core/geo/indiaOfficialDistricts';
import { STATE_SACRED_SHRINES, getStateSacredShrine } from '../core/panjika/stateSacredShrines';
import { SacredHeroEmblem3D } from '../components/home/SacredHeroEmblem3D';

const ODIA_SCRIPT_REGEX = /[\u0B00-\u0B7F]/;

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

describe('Page #2 — Vedic Calendar Upgrade & Bug Fixes Verification', () => {
  beforeEach(() => {
    installMemoryStorage();
    localStorage.clear();
  });

  it('1. Srimandir 14 Nitis, 56 Bhogas & 32 Beshas have ZERO Odia script leakage in Hindi and English', () => {
    for (const lang of ['hi', 'en'] as const) {
      for (const niti of SRIMANDIR_DAILY_NITI) {
        const loc = localizeSrimandirNiti(niti, lang);
        expect(loc.timeApprox.length).toBeGreaterThan(2);
        expect(loc.sevaka.length).toBeGreaterThan(2);
        expect(ODIA_SCRIPT_REGEX.test(loc.timeApprox)).toBe(false);
        expect(ODIA_SCRIPT_REGEX.test(loc.sevaka)).toBe(false);
      }

      for (const bhoga of CHHAPANA_BHOGA_LIST) {
        const loc = localizeChhapanaBhoga(bhoga, lang);
        expect(loc.category.length).toBeGreaterThan(2);
        expect(loc.ingredients.length).toBeGreaterThan(2);
        expect(loc.significance.length).toBeGreaterThan(5);
        expect(ODIA_SCRIPT_REGEX.test(loc.category)).toBe(false);
        expect(ODIA_SCRIPT_REGEX.test(loc.ingredients)).toBe(false);
        expect(ODIA_SCRIPT_REGEX.test(loc.significance)).toBe(false);
      }

      for (const besha of SRIMANDIR_32_BESHAS) {
        const loc = localizeSrimandirBesha(besha, lang);
        expect(loc.season.length).toBeGreaterThan(2);
        expect(loc.occasion.length).toBeGreaterThan(2);
        expect(loc.darshanTime.length).toBeGreaterThan(2);
        expect(loc.attire.length).toBeGreaterThan(5);
        expect(loc.significance.length).toBeGreaterThan(5);
        expect(ODIA_SCRIPT_REGEX.test(loc.season)).toBe(false);
        expect(ODIA_SCRIPT_REGEX.test(loc.occasion)).toBe(false);
        expect(ODIA_SCRIPT_REGEX.test(loc.darshanTime)).toBe(false);
        expect(ODIA_SCRIPT_REGEX.test(loc.attire)).toBe(false);
        expect(ODIA_SCRIPT_REGEX.test(loc.significance)).toBe(false);
      }
    }
  });

  it('2. getSavedUserLocation ignores corrupted/non-JSON strings without throwing or warning', () => {
    localStorage.setItem('divyajyoti_odia_location_v1', 'or');
    expect(getSavedUserLocation()).toBeNull();
    localStorage.setItem('divyajyoti_odia_location_v1', 'invalid-plain-string');
    expect(getSavedUserLocation()).toBeNull();
  });

  it('3. Bidirectional Panjika edition sync persists across Calendar and Panjika views', () => {
    localStorage.setItem('divyajyoti_lang', 'or');
    saveUserLocation(getRepresentativeLocationForState('Odisha'));
    saveSelectedPanjikaEdition('kohinoor');
    expect(getSavedPanjikaEdition()).toBe('kohinoor');

    const calHtml = renderToStaticMarkup(
      <I18nProvider>
        <OdiaCalendarView />
      </I18nProvider>
    );
    expect(calHtml).toContain('କୋହିନୂର ପ୍ରେସ୍ ପାଞ୍ଜି');

    const panjikaHtml = renderToStaticMarkup(
      <I18nProvider>
        <PanjikaView />
      </I18nProvider>
    );
    // The Panchang page names no press: its timings never depended on that choice
    expect(panjikaHtml).toContain('data-paddhati-id="kohinoor"');
    expect(panjikaHtml).toContain('ଓଡ଼ିଆ ପାଞ୍ଜି ପଦ୍ଧତି');
    expect(panjikaHtml).not.toMatch(/କୋହିନୂର|ମୁକ୍ତିମଣ୍ଡପ/);
  });

  it('4. Above-the-fold layout removes top DailyShlokaCard, moves Mobile Summary below Grid, and surfaces Print Studio + Tools Strip + Bridges', () => {
    localStorage.setItem('divyajyoti_lang', 'hi');
    saveUserLocation(getRepresentativeLocationForState('Odisha'));
    const html = renderToStaticMarkup(
      <I18nProvider>
        <OdiaCalendarView />
      </I18nProvider>
    );

    // Duplicate DailyShlokaCard removed from top of Calendar
    expect(html).not.toContain('आज का संपूर्ण गीता श्लोक');
    expect(html).not.toContain('ଆଜିର ସମ୍ପୂର୍ଣ୍ଣ ଗୀତା ଶ୍ଳୋକ');

    // Single-row swipeable mobile sub-tabs present
    expect(html).toContain('data-testid="calendar-view-mode-tabs"');
    expect(html).toContain('flex-nowrap md:flex-wrap');
    expect(html).toContain('overflow-x-auto no-scrollbar');

    // Mobile Quick Day Summary appears AFTER the Monthly Calendar Grid (not above it!)
    const gridIdx = html.indexOf('data-testid="monthly-calendar-grid"');
    const mobileSummaryIdx = html.indexOf('data-testid="mobile-quick-day-summary"');
    expect(gridIdx).toBeGreaterThan(-1);
    expect(mobileSummaryIdx).toBeGreaterThan(gridIdx);
    // Phone cells show date-only cleanly (<768px md:hidden) while PC cells render full Tithi/Festival pills (hidden md:flex)
    expect(html).toContain('data-testid="mobile-cell-date-only-1"');
    expect(html).toContain('md:hidden flex flex-col items-center justify-center');
    expect(html).toContain('hidden md:flex flex-col justify-between');

    // Print A4 Wall Calendar (₹२० / ₹९९ in Hindi) + Janmatithi & Puja Kit shortcuts visible
    expect(html).toContain('data-testid="calendar-print-tools-strip"');
    expect(html).toContain('₹२०');
    expect(html).toContain('₹९९');
    expect(html).toContain('data-testid="calendar-quick-janmatithi-btn"');
    expect(html).toContain('data-testid="calendar-quick-pujakit-btn"');

    // Cross-page contextual bridges visible
    expect(html).toContain('data-testid="calendar-bridge-jataka-mobile"');
    expect(html).toContain('data-testid="calendar-bridge-mala-mobile"');
    expect(html).toContain('data-testid="calendar-bridge-milan-mobile"');
    expect(html).toContain('data-testid="calendar-inspector-bridges"');
  });

  it('5. Non-Odisha state (Rajasthan/Jaipur) keeps ZERO Odisha leakage on upgraded Calendar page', () => {
    localStorage.setItem('divyajyoti_lang', 'hi');
    saveUserLocation(getRepresentativeLocationForState('Rajasthan'));
    const html = renderToStaticMarkup(
      <I18nProvider>
        <OdiaCalendarView />
      </I18nProvider>
    );
    expect(html).toContain('data-testid="calendar-print-tools-strip"');
    expect(html).not.toContain('Srimandir Niti');
    expect(html).not.toContain('ଶ୍ରୀମନ୍ଦିର');
    expect(html).not.toContain('Kohinoor');
    expect(html).not.toContain('Kalia Panjika');
    expect(html).not.toContain('कालिया पंचांग');
  });

  it('6. VedicTithiToolsSuite controlledTool switches cleanly to Janmatithi/Shraddha with localized Hindi tithi label', () => {
    localStorage.setItem('divyajyoti_lang', 'hi');
    const dayInfo = calculateOdiaCalendarDay(new Date(2026, 10, 26), 26.9124, 75.7873, 'drik_north_purnimanta', 'Rajasthan');
    const html = renderToStaticMarkup(
      <I18nProvider>
        <VedicTithiToolsSuite
          selectedDayInfo={dayInfo}
          cityLabel="जयपुर"
          stateLabel="राजस्थान"
          stateEn="Rajasthan"
          editionId="drik_north_purnimanta"
          lat={26.9124}
          lon={75.7873}
          currentYear={2026}
          controlledTool="tithi_calc"
          toolSignal={1}
        />
      </I18nProvider>
    );
    expect(html).toContain('id="vedic-tithi-tools-suite"');
    expect(html).toContain('वैदिक जन्मतिथि');
    // Must use authentic classical Hindi Tithi name (no robotic "#8" and no English Shukla/Krishna leak)
    expect(html).not.toContain('तिथि #');
    expect(html).not.toMatch(/\((Shukla|Krishna)\s+[A-Za-z]+\)/);
    expect(html).toMatch(/(शुक्ल|कृष्ण)\s+पक्ष\s+(प्रतिपदा|द्वितीया|तृतीया|चतुर्थी|पंचमी|षष्ठी|सप्तमी|अष्टमी|नवमी|दशमी|एकादशी|द्वादशी|त्रयोदशी|चतुर्दशी|पूर्णिमा|अमावस्या)/);
  });

  it('7. 3D Inspector Dials (Choghadiya, Lagna, Navagraha) have ZERO Odia script leakage in Hindi & English + Inspector buttons localize cleanly in Odia', () => {
    const dayInfo = calculateOdiaCalendarDay(new Date(2026, 10, 26), 23.7271, 92.7176, 'assamese_bhaskarabda', 'Mizoram');
    const chogh = calculateChoghadiya(340, 996, 4, 1265); // 21:05 IST -> Night Choghadiya live
    expect(chogh.nightChoghadiya.some((s) => s.isCurrent)).toBe(true);
    const lagnas = calculateDailyLagnas(new Date(2026, 10, 26), 23.7271, 92.7176, 340, 1265);

    for (const lang of ['hi', 'en'] as const) {
      const choghHtml = renderToStaticMarkup(
        <ChoghadiyaDial3D
          slots={chogh.nightChoghadiya}
          period="night"
          isToday={true}
          language={lang}
          formatNumber={(n) => String(n)}
          selectedSlotIdx={null}
          onSelectSlot={() => {}}
        />
      );
      expect(ODIA_SCRIPT_REGEX.test(choghHtml)).toBe(false);

      const lagnaHtml = renderToStaticMarkup(
        <BhachakraLagnaRing3D
          lagnas={lagnas}
          isToday={true}
          language={lang}
          formatNumber={(n) => String(n)}
        />
      );
      expect(ODIA_SCRIPT_REGEX.test(lagnaHtml)).toBe(false);

      expect(dayInfo.navagrahaSputa).toBeDefined();
      const navaHtml = renderToStaticMarkup(
        <NavagrahaMandala3D
          sputa={dayInfo.navagrahaSputa!}
          isToday={true}
          language={lang}
          formatNumber={(n) => String(n)}
        />
      );
      expect(ODIA_SCRIPT_REGEX.test(navaHtml)).toBe(false);
    }

    // Verify Odia Desktop Inspector action buttons are localized (not hardcoded English WhatsApp / Google Cal)
    localStorage.setItem('divyajyoti_lang', 'or');
    saveUserLocation(getRepresentativeLocationForState('Mizoram'));
    const odiaCalHtml = renderToStaticMarkup(
      <I18nProvider>
        <OdiaCalendarView />
      </I18nProvider>
    );
    expect(odiaCalHtml).toContain('ହ୍ୱାଟ୍ସଆପ୍');
    expect(odiaCalHtml).toContain('ଗୁଗୁଲ୍ କ୍ୟାଲେଣ୍ଡର');
  });

  it('8. Kshaya/Viddha Ekadashi (e.g. Nov 20, 2026 Devuthani Ekadashi in Jaipur) sets isEkadashi=true and Hindi forenoon uses पूर्वाह्न instead of दोपहर', () => {
    const devuthaniJaipur = calculateOdiaCalendarDay(
      new Date(2026, 10, 20),
      26.9124,
      75.7873,
      'kashi_purnimanta',
      'Rajasthan'
    );
    expect(devuthaniJaipur.festivals.some((f) => /ekadashi/i.test(f.nameEn))).toBe(true);
    expect(devuthaniJaipur.isEkadashi).toBe(true);
    expect(devuthaniJaipur.ekadashiName?.en.toLowerCase()).toContain('ekadashi');

    // Verify any day whose Tithi or Nakshatra ends in 8:00 AM – 11:59 AM IST uses 'पूर्वाह्न' in Hindi (never 'दोपहर')
    let foundForenoonCheck = false;
    for (let d = 1; d <= 30; d++) {
      const info = calculateOdiaCalendarDay(
        new Date(2026, 10, d),
        26.9124,
        75.7873,
        'kashi_purnimanta',
        'Rajasthan'
      );
      if (info.tithiTiming && info.tithiTiming.endHour >= 8 && info.tithiTiming.endHour < 12) {
        expect(info.tithiTiming.durationStrHi).toContain('पूर्वाह्न');
        expect(info.tithiTiming.durationStrHi).not.toContain('दोपहर');
        foundForenoonCheck = true;
      }
      if (info.nakshatraTiming && info.nakshatraTiming.endHour >= 8 && info.nakshatraTiming.endHour < 12) {
        expect(info.nakshatraTiming.durationStrHi).toContain('पूर्वाह्न');
        expect(info.nakshatraTiming.durationStrHi).not.toContain('दोपहर');
        foundForenoonCheck = true;
      }
    }
    expect(foundForenoonCheck).toBe(true);
  });

  it('9. VedicTithiToolsSuite renders separate WhatsApp Share & HD PNG Download buttons and Odia Guidance uses pure spelling ପୁଷ୍ଟିକର', () => {
    localStorage.setItem('divyajyoti_lang', 'or');
    saveUserLocation(getRepresentativeLocationForState('Odisha'));
    const dayInfo = calculateOdiaCalendarDay(new Date(2026, 10, 15), 19.8135, 85.8312, 'kohinoor', 'Odisha');
    const toolsHtml = renderToStaticMarkup(
      <I18nProvider>
        <VedicTithiToolsSuite
          selectedDayInfo={dayInfo}
          cityLabel="ପୁରୀ"
          stateLabel="ଓଡ଼ିଶା"
          stateEn="Odisha"
          editionId="kohinoor"
          lat={19.8135}
          lon={85.8312}
          currentYear={2026}
          controlledTool="status"
          toolSignal={1}
        />
      </I18nProvider>
    );
    expect(toolsHtml).toContain('data-testid="status-card-share-btn"');
    expect(toolsHtml).toContain('data-testid="status-card-download-btn"');
    // The studio caption shows a readable date in Odia digits, never the raw ISO date
    expect(toolsHtml).not.toContain('2026-11-15');
    expect(toolsHtml).not.toContain('୨୦୨୬-୧୧-୧୫');
    expect(toolsHtml).toContain('୧୫ ');
    expect(toolsHtml).toContain('୨୦୨୬');

    const calHtml = renderToStaticMarkup(
      <I18nProvider>
        <OdiaCalendarView />
      </I18nProvider>
    );
    expect(calHtml).not.toContain('ପୃଷ୍ଟିକର');
    expect(calHtml).not.toContain('19.81°N');
    expect(calHtml).toContain('data-testid="calendar-quick-poster-btn"');
    expect(calHtml).toContain('dj-no-capture');
    expect(calHtml).toContain('dj-section-cv');
  });

  it('10. Status Studio (Status VIP) & Family Annual Janmatithi/Shraddha A4 PDF Builder (₹29) render cleanly with working entitlements and zero script leakage', () => {
    entitlementService.resetSandboxState();
    expect(entitlementService.hasFestivalPosterPass()).toBe(false);
    expect(entitlementService.hasFamilyTithiSheetPass()).toBe(false);

    localStorage.setItem('divyajyoti_lang', 'en');
    const dayInfo = calculateOdiaCalendarDay(new Date(2026, 10, 20), 26.9124, 75.7873, 'kashi_purnimanta', 'Rajasthan');

    const posterHtml = renderToStaticMarkup(
      <I18nProvider>
        <VedicTithiToolsSuite
          selectedDayInfo={dayInfo}
          cityLabel="Jaipur"
          stateLabel="Rajasthan"
          stateEn="Rajasthan"
          editionId="kashi_purnimanta"
          lat={26.9124}
          lon={75.7873}
          currentYear={2026}
          controlledTool="status"
          toolSignal={1}
        />
      </I18nProvider>
    );
    expect(posterHtml).toContain('data-testid="photo-poster-studio"');
    expect(posterHtml).toContain('data-testid="poster-mode-festival"');
    expect(posterHtml).toContain('data-testid="poster-sender-name-input"');
    expect(ODIA_SCRIPT_REGEX.test(posterHtml)).toBe(false);

    const tithiSheetHtml = renderToStaticMarkup(
      <I18nProvider>
        <VedicTithiToolsSuite
          selectedDayInfo={dayInfo}
          cityLabel="Jaipur"
          stateLabel="Rajasthan"
          stateEn="Rajasthan"
          editionId="kashi_purnimanta"
          lat={26.9124}
          lon={75.7873}
          currentYear={2026}
          controlledTool="tithi_calc"
          toolSignal={2}
        />
      </I18nProvider>
    );
    expect(tithiSheetHtml).toContain('data-testid="family-tithi-sheet-builder"');
    expect(tithiSheetHtml).toContain('data-testid="family-sheet-locked-watermark"');
    expect(tithiSheetHtml).toContain('data-testid="family-sheet-ad-unlock-btn"');
    expect(tithiSheetHtml).toContain('data-testid="family-sheet-buy-29-btn"');
    expect(ODIA_SCRIPT_REGEX.test(tithiSheetHtml)).toBe(false);
    expect(/[\u0900-\u097F]/.test(tithiSheetHtml)).toBe(false);

    // Verify the Status VIP pass and ₹29 Family Tithi PDF unlocks work via entitlementService
    entitlementService.applyVerifiedPlan('status_vip_annual_99', 'TEST-POSTER-1', 'sandbox_preview');
    entitlementService.applyVerifiedPlan('family_tithi_sheet_29', 'TEST-FAMILY-1', 'sandbox_preview');
    expect(entitlementService.hasFestivalPosterPass()).toBe(true);
    expect(entitlementService.hasFamilyTithiSheetPass()).toBe(true);

    const unlockedSheetHtml = renderToStaticMarkup(
      <I18nProvider>
        <VedicTithiToolsSuite
          selectedDayInfo={dayInfo}
          cityLabel="Jaipur"
          stateLabel="Rajasthan"
          stateEn="Rajasthan"
          editionId="kashi_purnimanta"
          lat={26.9124}
          lon={75.7873}
          currentYear={2026}
          controlledTool="tithi_calc"
          toolSignal={3}
        />
      </I18nProvider>
    );
    expect(unlockedSheetHtml).not.toContain('data-testid="family-sheet-locked-watermark"');
    expect(unlockedSheetHtml).toContain('data-testid="family-sheet-download-pdf-btn"');
    expect(unlockedSheetHtml).toContain('data-testid="family-sheet-share-pdf-btn"');
  });

  it('11. Screenshot lock is temporarily paused for review while retaining Android bridge, hardware acceleration, native video share & 144Hz CSS rules', async () => {
    const { ANTI_SCREENSHOT_LOCK_ENABLED } = await import('../core/security/screenCaptureGuard');
    expect(ANTI_SCREENSHOT_LOCK_ENABLED).toBe(false);

    const androidSetupSrc = fs.readFileSync(path.resolve(__dirname, '../../setup_android.cjs'), 'utf8');
    expect(androidSetupSrc).toContain('isSecureScreenActive = false');
    expect(androidSetupSrc).toContain('clearFlags(WindowManager.LayoutParams.FLAG_SECURE)');
    expect(androidSetupSrc).toContain('AndroidSecurityBridge');
    expect(androidSetupSrc).toContain('View.LAYER_TYPE_HARDWARE');
    expect(androidSetupSrc).toContain('saveVideoToGallery');
    expect(androidSetupSrc).toContain('shareVideoFile');

    const indexCss = fs.readFileSync(path.resolve(__dirname, '../index.css'), 'utf8');
    expect(indexCss).toContain('.dj-section-cv');
    expect(indexCss).toContain('content-visibility: auto');
    expect(indexCss).toContain('.dj-no-capture');
  });

  it('12. Royal All-Wishes & 9:16 Palace Video Studio purges LIC/external branding, syncs Daily Gita Shloka, and enforces 1-Ad / Shubh Pack / Status VIP pricing', async () => {
    const { getPlanBySku } = await import('../core/commerce/plans');
    const { ROYAL_WISH_OCCASIONS } = await import('../core/social/royalWishCatalog');

    // 1. Source audit: statusCardRenderer & royalWishVideoEngine NEVER pull calendarBusinessProfile / LIC AGENT
    const statusSrc = fs.readFileSync(path.resolve(__dirname, '../core/social/statusCardRenderer.ts'), 'utf8');
    expect(statusSrc).not.toContain('getCalendarBusinessProfile');
    expect(statusSrc).not.toContain('getActiveAcharyaBranding');
    expect(statusSrc).not.toContain('LIC AGENT');
    expect(statusSrc).toContain('brandLogoUrl');
    expect(statusSrc).toContain('getOfficialAppBrandName');

    // 2. All 10 Indian Wish & Invitation Categories exist (including Birthday, Luxury Wedding Invite, Gita Suvichar)
    expect(ROYAL_WISH_OCCASIONS.length).toBe(10);
    const ids = ROYAL_WISH_OCCASIONS.map((o) => o.id);
    expect(ids).toContain('birthday');
    expect(ids).toContain('wedding_invite');
    expect(ids).toContain('gita_suvichar');
    expect(ids).toContain('anniversary');
    expect(ids).toContain('griha_pravesh');
    expect(ids).toContain('shraddhanjali');

    // 3. Pricing Verification: Shubh Pack ₹19 & Status VIP ₹99 / 365 days (Google Play India minimum is ₹10)
    const pack = getPlanBySku('status_pack_19');
    const vip = getPlanBySku('status_vip_annual_99');
    expect(pack?.priceInr).toBe(19);
    expect(vip?.priceInr).toBe(99);
    expect(vip?.durationDays).toBe(365);

    // 4. Credit Ledger Verification: 0 -> 1 Ad (+1) -> consume (0) -> Shubh Pack (+25) -> consume (24) -> VIP (unlimited)
    entitlementService.resetSandboxState();
    expect(entitlementService.getPosterStudioQuota().canExport).toBe(false);
    expect(entitlementService.getPosterStudioQuota().creditsRemaining).toBe(0);

    entitlementService.grantPosterStudioAdCredit(1);
    expect(entitlementService.getPosterStudioQuota().creditsRemaining).toBe(1);
    const afterAdConsume = entitlementService.consumePosterStudioCredit();
    expect(afterAdConsume.ok).toBe(true);
    expect(afterAdConsume.remaining).toBe(0);
    expect(entitlementService.getPosterStudioQuota().canExport).toBe(false);

    entitlementService.applyVerifiedPlan('status_pack_19', 'ORD-RS19', 'sandbox_preview');
    expect(entitlementService.getPosterStudioQuota().creditsRemaining).toBe(25);
    const afterPackConsume = entitlementService.consumePosterStudioCredit();
    expect(afterPackConsume.ok).toBe(true);
    expect(afterPackConsume.remaining).toBe(24);

    entitlementService.applyVerifiedPlan('status_vip_annual_99', 'ORD-RS99', 'sandbox_preview');
    expect(entitlementService.getPosterStudioQuota().hasUnlimited).toBe(true);
    const afterVipConsume = entitlementService.consumePosterStudioCredit();
    expect(afterVipConsume.ok).toBe(true);
    expect(afterVipConsume.unlimited).toBe(true);

    // 5. Render Verification: Daily Gita synced + 9:16 Video & Birthday buttons rendered with zero script leak
    localStorage.setItem('divyajyoti_lang', 'hi');
    const dayInfo = calculateOdiaCalendarDay(new Date(2026, 10, 27), 26.9124, 75.7873, 'kashi_purnimanta', 'Rajasthan');
    const hiStudio = renderToStaticMarkup(
      <I18nProvider>
        <VedicTithiToolsSuite
          selectedDayInfo={dayInfo}
          cityLabel="जयपुर"
          stateLabel="राजस्थान"
          stateEn="Rajasthan"
          editionId="kashi_purnimanta"
          lat={26.9124}
          lon={75.7873}
          currentYear={2026}
          controlledTool="status"
          toolSignal={1}
        />
      </I18nProvider>
    );
    expect(hiStudio).toContain('गीता');
    expect(hiStudio).toContain('data-testid="poster-occasion-birthday"');
    expect(hiStudio).toContain('data-testid="poster-occasion-wedding_invite"');
    expect(hiStudio).toContain('data-testid="poster-format-video"');
    expect(hiStudio).toContain('data-testid="poster-theme-palace_jharokha"');
    expect(hiStudio).toContain('data-testid="poster-theme-blush_rose_royal"');
    expect(ODIA_SCRIPT_REGEX.test(hiStudio)).toBe(false);
  });

  it('13. Includes the 25 recorded tracks across 5 categories, verifies physical MP3 files on disk, & keeps separate photo / video credit ledgers', async () => {
    const fs = await import('node:fs');
    const path = await import('node:path');
    const { ROYAL_MUSIC_TRACKS, MUSIC_CATEGORIES, STUDIO_MUSIC_TRACKS } = await import('../core/social/royalMusicStudio');
    const { ROYAL_WISH_OCCASIONS } = await import('../core/social/royalWishCatalog');
    const { getPlanBySku } = await import('../core/commerce/plans');
    const { LUXURY_THEME_PALETTES } = await import('../core/social/royalWishVideoEngine');

    // 1. 25 unique recorded tracks across 5 moods + zero Odia script leak in HI/EN + real MP3 files on disk
    expect(ROYAL_MUSIC_TRACKS.length).toBe(25);
    // 5 moods + "All" + the app's own "DivyaJyoti Originals"
    expect(MUSIC_CATEGORIES.length).toBe(7);
    const uniqueIds = new Set(ROYAL_MUSIC_TRACKS.map((t) => t.id));
    expect(uniqueIds.size).toBe(25);
    const perCategory = { romantic: 5, wedding: 5, birthday: 4, bhakti: 5, peace: 6 } as const;
    for (const [cat, n] of Object.entries(perCategory)) {
      expect(ROYAL_MUSIC_TRACKS.filter((t) => t.category === cat).length).toBe(n);
    }
    for (const tr of ROYAL_MUSIC_TRACKS) {
      expect(ODIA_SCRIPT_REGEX.test(tr.name.hi)).toBe(false);
      expect(ODIA_SCRIPT_REGEX.test(tr.name.en)).toBe(false);
      expect(ODIA_SCRIPT_REGEX.test(tr.moodTag.hi)).toBe(false);
      expect(ODIA_SCRIPT_REGEX.test(tr.moodTag.en)).toBe(false);
      expect(tr.audioPath).toBe(`./audio/studio/${tr.id}.mp3`);
      const mp3File = path.resolve(process.cwd(), 'public/audio/studio', `${tr.id}.mp3`);
      expect(fs.existsSync(mp3File)).toBe(true);
      expect(fs.statSync(mp3File).size).toBeGreaterThan(100_000);
    }
    // An occasion's default may be a recorded track or one of the app's own tunes.
    const studioIds = new Set(STUDIO_MUSIC_TRACKS.map((t) => t.id));
    for (const occ of ROYAL_WISH_OCCASIONS) {
      expect(studioIds.has(occ.defaultTrackId)).toBe(true);
    }

    // 2. Blush Rose Royal 5th Theme exists
    expect(LUXURY_THEME_PALETTES.blush_rose_royal).toBeDefined();

    // 3. Every Status Studio SKU is at or above Google Play's ₹10 India minimum; the yearly video pass stays
    const pack = getPlanBySku('status_pack_19');
    const vid501 = getPlanBySku('royal_video_annual_501');
    expect(pack?.priceInr).toBeGreaterThanOrEqual(10);
    expect(vid501?.priceInr).toBe(501);
    expect(vid501?.durationDays).toBe(365);

    // 4. Separate Poster vs Video credit ledger enforcement
    entitlementService.resetSandboxState();
    // An ad for a photo must NOT grant a video credit
    entitlementService.grantPosterStudioAdCredit(1);
    expect(entitlementService.getPosterStudioQuota().creditsRemaining).toBe(1);
    expect(entitlementService.getVideoStudioQuota().creditsRemaining).toBe(0);
    expect(entitlementService.getVideoStudioQuota().canExport).toBe(false);

    // 1 Ad for Video grants +1 Video credit
    entitlementService.grantVideoStudioAdCredit(1);
    expect(entitlementService.getVideoStudioQuota().creditsRemaining).toBe(1);
    expect(entitlementService.consumeVideoStudioCredit().remaining).toBe(0);

    // Shubh Pack adds 25 photo + 5 video credits, each ledger consumed on its own
    entitlementService.applyVerifiedPlan('status_pack_19', 'ORD-V19', 'sandbox_preview');
    expect(entitlementService.getVideoStudioQuota().creditsRemaining).toBe(5);
    expect(entitlementService.getPosterStudioQuota().creditsRemaining).toBe(26);
    expect(entitlementService.consumeVideoStudioCredit().remaining).toBe(4);
    expect(entitlementService.getPosterStudioQuota().creditsRemaining).toBe(26);

    // ₹501/yr unlocks unlimited 9:16 Videos + unlimited Posters
    entitlementService.applyVerifiedPlan('royal_video_annual_501', 'ORD-V501', 'sandbox_preview');
    expect(entitlementService.getVideoStudioQuota().hasUnlimited).toBe(true);
    expect(entitlementService.getPosterStudioQuota().hasUnlimited).toBe(true);
  });

  it('14. Renders Royal Wedding-Card Family Patrika & Transparent Interactive Puja Guide + Patrika without blind lock walls', async () => {
    const { PATRIKA_THEMES } = await import('../core/social/royalPatrikaRenderer');
    expect(PATRIKA_THEMES.length).toBe(5);

    localStorage.setItem('divyajyoti_lang', 'hi');
    const hiDay = calculateOdiaCalendarDay(new Date(2026, 10, 27), 25.3176, 82.9739, 'kashi_vishwanath', 'Uttar Pradesh');

    // 1. Tab 2: Plain-language Explainer + Quick Add + 5-Theme Royal Patrika
    const hiTithiHtml = renderToStaticMarkup(
      <I18nProvider>
        <VedicTithiToolsSuite
          selectedDayInfo={hiDay}
          cityLabel="वाराणसी"
          stateLabel="उत्तर प्रदेश"
          stateEn="Uttar Pradesh"
          editionId="kashi_vishwanath"
          lat={25.3176}
          lon={82.9739}
          currentYear={2026}
          controlledTool="tithi_calc"
          toolSignal={10}
        />
      </I18nProvider>
    );
    expect(hiTithiHtml).toContain('data-testid="tithi-calc-explainer"');
    expect(hiTithiHtml).toContain('data-testid="tithi-add-to-family-card-btn"');
    expect(hiTithiHtml).toContain('data-testid="family-patrika-theme-palace_jharokha"');
    expect(hiTithiHtml).toContain('data-testid="family-patrika-theme-blush_rose_royal"');
    expect(hiTithiHtml).toContain('रामनवमी');
    expect(ODIA_SCRIPT_REGEX.test(hiTithiHtml)).toBe(false);

    // 2. Tab 3: Puja Kit shows Explainer, Name/Gotra, Live Sankalpa, Checklist & Royal Card Preview IMMEDIATELY (even before Ad unlock!)
    entitlementService.resetSandboxState();
    const hiPujaLockedHtml = renderToStaticMarkup(
      <I18nProvider>
        <VedicTithiToolsSuite
          selectedDayInfo={hiDay}
          cityLabel="वाराणसी"
          stateLabel="उत्तर प्रदेश"
          stateEn="Uttar Pradesh"
          editionId="kashi_vishwanath"
          lat={25.3176}
          lon={82.9739}
          currentYear={2026}
          controlledTool="puja_kit"
          toolSignal={11}
        />
      </I18nProvider>
    );
    expect(hiPujaLockedHtml).toContain('data-testid="puja-kit-explainer"');
    expect(hiPujaLockedHtml).toContain('data-testid="puja-devotee-name-input"');
    expect(hiPujaLockedHtml).toContain('data-testid="puja-devotee-gotra-input"');
    expect(hiPujaLockedHtml).toContain('data-testid="puja-kit-preview-card"');
    expect(hiPujaLockedHtml).toContain('data-testid="puja-kit-ad-unlock-btn"');
    expect(hiPujaLockedHtml).toContain('type="checkbox"');
    expect(ODIA_SCRIPT_REGEX.test(hiPujaLockedHtml)).toBe(false);

    // 3. Unlocking Puja Kit reveals HD PNG, WhatsApp & A4 PDF export buttons
    entitlementService.grantRewardedPass('puja_samagri_kit', 24);
    const hiPujaUnlockedHtml = renderToStaticMarkup(
      <I18nProvider>
        <VedicTithiToolsSuite
          selectedDayInfo={hiDay}
          cityLabel="वाराणसी"
          stateLabel="उत्तर प्रदेश"
          stateEn="Uttar Pradesh"
          editionId="kashi_vishwanath"
          lat={25.3176}
          lon={82.9739}
          currentYear={2026}
          controlledTool="puja_kit"
          toolSignal={12}
        />
      </I18nProvider>
    );
    expect(hiPujaUnlockedHtml).toContain('data-testid="puja-kit-download-png-btn"');
    expect(hiPujaUnlockedHtml).toContain('data-testid="puja-kit-download-pdf-btn"');
    expect(hiPujaUnlockedHtml).toContain('data-testid="puja-kit-share-btn"');
    expect(ODIA_SCRIPT_REGEX.test(hiPujaUnlockedHtml)).toBe(false);
  });

  it('15. Syncs live post-Sunrise Tithi transitions (Chaturthi -> Panchami on Nov 28, 2026) & authentic Masa span across Page 2 without script leakage', () => {
    const puriLat = 19.8135;
    const puriLon = 85.8312;
    const udayaDay = calculateOdiaCalendarDay(new Date(2026, 10, 28), puriLat, puriLon, 'khadiratna', 'Odisha');
    const livePanchamiInstant = new Date('2026-11-28T07:35:00+05:30');
    const livePanjika = calculatePanjika(livePanchamiInstant, puriLat, puriLon);

    expect(udayaDay.panjika.tithi.number).toBe(19); // Sunrise Udaya Krishna Chaturthi (15 + 4)
    expect(livePanjika.tithi.number).toBe(20); // Live Krishna Panchami (15 + 5) after 06:55 AM transition

    const tMock = (key: string) => {
      if (key === 'Krishna Chaturthi' || key === 'krishna_chaturthi') return 'କୃଷ୍ଣ ପକ୍ଷ ଚତୁର୍ଥୀ';
      if (key === 'Krishna Panchami' || key === 'krishna_panchami') return 'କୃଷ୍ଣ ପକ୍ଷ ପଞ୍ଚମୀ';
      return key;
    };

    const orOrbHtml = renderToStaticMarkup(
      <CelestialTithiOrbStage3D
        dayInfo={udayaDay}
        livePanjika={livePanjika}
        isToday={true}
        language="or"
        formatNumber={(n) => String(n)}
        tTithiFromKey={tMock}
      />
    );
    expect(orOrbHtml).toContain('କୃଷ୍ଣ ପକ୍ଷ ପଞ୍ଚମୀ');
    expect(orOrbHtml).toContain('ଉଦୟ ତିଥି (ସୂର୍ଯ୍ୟୋଦୟ): କୃଷ୍ଣ ପକ୍ଷ ଚତୁର୍ଥୀ');

    const hiOrbHtml = renderToStaticMarkup(
      <CelestialTithiOrbStage3D
        dayInfo={udayaDay}
        livePanjika={livePanjika}
        isToday={true}
        language="hi"
        formatNumber={(n) => String(n)}
        tTithiFromKey={(k) =>
          k === 'Krishna Chaturthi' || k === 'krishna_chaturthi' ? 'कृष्ण पक्ष चतुर्थी' : 'कृष्ण पक्ष पञ्चमी'
        }
      />
    );
    expect(hiOrbHtml).toContain('कृष्ण पक्ष पञ्चमी');
    expect(hiOrbHtml).toContain('उदय तिथि (सूर्योदय): कृष्ण पक्ष चतुर्थी');
    expect(ODIA_SCRIPT_REGEX.test(hiOrbHtml)).toBe(false);

    const enOrbHtml = renderToStaticMarkup(
      <CelestialTithiOrbStage3D
        dayInfo={udayaDay}
        livePanjika={livePanjika}
        isToday={true}
        language="en"
        formatNumber={(n) => String(n)}
        tTithiFromKey={(k) =>
          k === 'Krishna Chaturthi' || k === 'krishna_chaturthi' ? 'Krishna Paksha Chaturthi' : 'Krishna Paksha Panchami'
        }
      />
    );
    expect(enOrbHtml).toContain('Krishna Paksha Panchami');
    expect(enOrbHtml).toContain('Sunrise Udaya Tithi: Krishna Paksha Chaturthi');
    expect(ODIA_SCRIPT_REGEX.test(enOrbHtml)).toBe(false);

    // Verify full OdiaCalendarView at Nov 28, 2026 07:35 AM IST renders Kartika - Margashira span + active Margashira Masa + Panchami
    vi.useFakeTimers();
    try {
      vi.setSystemTime(livePanchamiInstant);
      saveUserLocation(getRepresentativeLocationForState('Odisha'));
      saveSelectedPanjikaEdition('khadiratna');

      localStorage.setItem('divyajyoti_lang', 'or');
      const orCalHtml = renderToStaticMarkup(
        <I18nProvider>
          <OdiaCalendarView />
        </I18nProvider>
      );
      expect(orCalHtml).toContain('କାର୍ତ୍ତିକ – ମାର୍ଗଶୀର');
      expect(orCalHtml).toContain('ମାର୍ଗଶୀର ମାସ');
      expect(orCalHtml).toContain('କୃଷ୍ଣ ପକ୍ଷ ପଞ୍ଚମୀ');

      localStorage.setItem('divyajyoti_lang', 'en');
      const enCalHtml = renderToStaticMarkup(
        <I18nProvider>
          <OdiaCalendarView />
        </I18nProvider>
      );
      expect(enCalHtml).toContain('Kartika – Margasira');
      expect(enCalHtml).toContain('Margasira');
      expect(ODIA_SCRIPT_REGEX.test(enCalHtml)).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });

  it('16. Removes hardcoded 07:30 PM default time & renders real Tithi + Nakshatra on non-invitation 9:16 Videos', async () => {
    const { renderRoyalVideoFrame } = await import('../core/social/royalWishVideoEngine');
    const studioSrc = fs.readFileSync(
      path.resolve(__dirname, '../components/calendar/VedicTithiToolsSuite.tsx'),
      'utf8'
    );
    expect(studioSrc).not.toContain("useState<string>('07:30 PM')");
    expect(studioSrc).toContain("useState<string>('')");

    const dayInfo = calculateOdiaCalendarDay(new Date(2026, 10, 28), 19.8135, 85.8312, 'khadiratna', 'Odisha');
    const textsDrawn: string[] = [];
    const mockGradient = { addColorStop: () => {} };
    const fakeCtx = new Proxy(
      {
        save: () => {},
        restore: () => {},
        translate: () => {},
        scale: () => {},
        rotate: () => {},
        beginPath: () => {},
        closePath: () => {},
        moveTo: () => {},
        lineTo: () => {},
        arc: () => {},
        ellipse: () => {},
        arcTo: () => {},
        roundRect: () => {},
        rect: () => {},
        strokeRect: () => {},
        fillRect: () => {},
        clearRect: () => {},
        setTransform: () => {},
        resetTransform: () => {},
        clip: () => {},
        fill: () => {},
        stroke: () => {},
        drawImage: () => {},
        setLineDash: () => {},
        quadraticCurveTo: () => {},
        bezierCurveTo: () => {},
        createLinearGradient: () => mockGradient,
        createRadialGradient: () => mockGradient,
        measureText: (txt: string) => ({ width: String(txt).length * 10 }),
        fillText: (txt: string) => {
          textsDrawn.push(String(txt));
        },
        strokeText: () => {},
      },
      {
        get(target, prop) {
          if (prop in target) return (target as Record<string | symbol, unknown>)[prop];
          return '';
        },
        set(target, prop, value) {
          (target as Record<string | symbol, unknown>)[prop] = value;
          return true;
        },
      }
    ) as unknown as CanvasRenderingContext2D;

    // 1. Non-venue Gita Suvichar video at Act 3 (t = 8.5s) MUST NEVER show hardcoded 07:30 PM even if stale eventTimeStr was passed
    renderRoyalVideoFrame(
      fakeCtx,
      720,
      1280,
      8.5,
      {
        dayInfo,
        cityLabel: 'ପୁରୀ',
        stateLabel: 'ଓଡ଼ିଶା',
        stateEn: 'Odisha',
        language: 'or',
        occasion: 'gita_suvichar',
        theme: 'palace_jharokha',
        tithiLabel: 'କୃଷ୍ଣ ପକ୍ଷ ପଞ୍ଚମୀ',
        nakshatraLabel: 'ପୁନର୍ବସୁ',
        gitaSanskrit: 'ଶ୍ରେୟାନ୍ ସ୍ୱଧର୍ମୋ ବିଗୁଣଃ',
        gitaMeaning: 'ନିଜର ସ୍ୱଧର୍ମ ଶ୍ରେୟସ୍କର।',
        eventTimeStr: '07:30 PM',
        includeMusic: false,
      },
      { appLogo: null, recipientPhoto: null, senderPhoto: null }
    );
    expect(textsDrawn.some((t) => t.includes('07:30 PM'))).toBe(false);
    expect(textsDrawn.some((t) => t.includes('⏰'))).toBe(false);
    expect(textsDrawn.some((t) => t.includes('🌙 କୃଷ୍ଣ ପକ୍ଷ ପଞ୍ଚମୀ') && t.includes('⭐ ପୁନର୍ବସୁ'))).toBe(true);

    // 2. Wedding Invitation renders ceremony time ONLY when explicitly entered by the user
    textsDrawn.length = 0;
    renderRoyalVideoFrame(
      fakeCtx,
      720,
      1280,
      8.5,
      {
        dayInfo,
        cityLabel: 'ପୁରୀ',
        stateLabel: 'ଓଡ଼ିଶା',
        stateEn: 'Odisha',
        language: 'en',
        occasion: 'wedding_invite',
        theme: 'blush_rose_royal',
        tithiLabel: 'Krishna Paksha Panchami',
        nakshatraLabel: 'Punarvasu',
        eventTimeStr: '08:15 PM',
        includeMusic: false,
      },
      { appLogo: null, recipientPhoto: null, senderPhoto: null }
    );
    expect(textsDrawn.some((t) => t.includes('⏰ 08:15 PM') && t.includes('🌙 Krishna Paksha Panchami'))).toBe(true);
  });

  it('17. Enforces pure authentic Odia across UI/Studio/Patrika/Plans with ZERO unnatural "ଶାହୀ" word (except Nanakshahi calendar)', () => {
    const srcRoot = path.resolve(__dirname, '..');
    const badMatches: string[] = [];
    const standaloneShahi = /(?<!ନାନକ)ଶାହୀ/;

    const walk = (dir: string) => {
      for (const entry of fs.readdirSync(dir)) {
        const full = path.join(dir, entry);
        if (fs.statSync(full).isDirectory()) {
          if (entry === 'tests') continue;
          walk(full);
        } else if (/\.(ts|tsx)$/.test(entry)) {
          const text = fs.readFileSync(full, 'utf8');
          if (standaloneShahi.test(text)) {
            badMatches.push(path.relative(srcRoot, full));
          }
        }
      }
    };

    walk(srcRoot);
    expect(badMatches).toEqual([]);
  });

  it('18. Renders the Photo Scenic Frames + Animated 9:16 Video Frames (incl. 3 premium designs), Morning/Afternoon/Evening/Night presets & Smart Calendar Data without script leakage', async () => {
    const {
      DAILY_GREETING_PRESETS,
      PHOTO_SCENIC_FRAMES,
      VIDEO_SCENIC_FRAMES,
      buildSmartDailyCalendarLine,
    } = await import('../core/social/scenicFramesCatalog');
    const { drawScenicBackdropAndFrame } = await import('../core/social/scenicCanvasPainter');
    const { renderRoyalVideoFrame } = await import('../core/social/royalWishVideoEngine');

    // 20 free designs (ids unchanged) + 3 premium designs at the end
    expect(PHOTO_SCENIC_FRAMES.length).toBe(23);
    expect(VIDEO_SCENIC_FRAMES.length).toBe(23);
    expect(new Set(PHOTO_SCENIC_FRAMES.map((f) => f.id)).size).toBe(23);
    expect(new Set(VIDEO_SCENIC_FRAMES.map((f) => f.id)).size).toBe(23);
    expect(PHOTO_SCENIC_FRAMES.filter((f) => !f.premium).length).toBe(20);
    expect(PHOTO_SCENIC_FRAMES.filter((f) => f.premium).map((f) => f.id)).toEqual([
      'photo_21_swarna_mandir',
      'photo_22_rangoli_mandala',
      'photo_23_diya_toran',
    ]);
    expect(PHOTO_SCENIC_FRAMES[0].id).toBe('photo_01_puri_sunrise');
    expect(PHOTO_SCENIC_FRAMES[19].id).toBe('photo_20_kalash_aarti');
    expect(DAILY_GREETING_PRESETS.map((p) => p.id)).toEqual(['morning', 'afternoon', 'evening', 'night']);

    for (const f of [...PHOTO_SCENIC_FRAMES, ...VIDEO_SCENIC_FRAMES]) {
      expect(ODIA_SCRIPT_REGEX.test(f.label.hi)).toBe(false);
      expect(ODIA_SCRIPT_REGEX.test(f.label.en)).toBe(false);
      expect(ODIA_SCRIPT_REGEX.test(f.sceneryHint.hi)).toBe(false);
      expect(ODIA_SCRIPT_REGEX.test(f.sceneryHint.en)).toBe(false);
      expect(/[\u0900-\u097F]/.test(f.label.or)).toBe(false);
    }

    // Smoke-render every scenic frame (photo + animated video, incl. the 3 premium designs) on Canvas2D mock
    const drawnTexts: string[] = [];
    const mockGradient = { addColorStop: () => {} };
    const fakeCtx = new Proxy(
      {
        save: () => {},
        restore: () => {},
        translate: () => {},
        scale: () => {},
        rotate: () => {},
        beginPath: () => {},
        closePath: () => {},
        moveTo: () => {},
        lineTo: () => {},
        arc: () => {},
        ellipse: () => {},
        roundRect: () => {},
        rect: () => {},
        strokeRect: () => {},
        fillRect: () => {},
        clip: () => {},
        fill: () => {},
        stroke: () => {},
        quadraticCurveTo: () => {},
        bezierCurveTo: () => {},
        createLinearGradient: () => mockGradient,
        createRadialGradient: () => mockGradient,
        measureText: (txt: string) => ({ width: String(txt).length * 9 }),
        fillText: (txt: string) => {
          drawnTexts.push(String(txt));
        },
      },
      {
        get(tObj, prop) {
          if (prop in tObj) return (tObj as Record<string | symbol, unknown>)[prop];
          return '';
        },
        set(tObj, prop, val) {
          (tObj as Record<string | symbol, unknown>)[prop] = val;
          return true;
        },
      }
    ) as unknown as CanvasRenderingContext2D;

    for (const fr of PHOTO_SCENIC_FRAMES) {
      drawScenicBackdropAndFrame(fakeCtx, 1080, 1350, fr, 1.8, false);
    }
    for (const fr of VIDEO_SCENIC_FRAMES) {
      drawScenicBackdropAndFrame(fakeCtx, 720, 1280, fr, 4.2, true);
    }

    const dayInfo = calculateOdiaCalendarDay(new Date(2026, 10, 28), 19.8135, 85.8312, 'khadiratna', 'Odisha');
    for (const gId of ['morning', 'afternoon', 'evening', 'night'] as const) {
      const orLine = buildSmartDailyCalendarLine(dayInfo, 'or', gId, 'କୃଷ୍ଣ ପକ୍ଷ ପଞ୍ଚମୀ', 'ପୁନର୍ବସୁ');
      const hiLine = buildSmartDailyCalendarLine(dayInfo, 'hi', gId, 'कृष्ण पक्ष पञ्चमी', 'पुनर्वसु');
      const enLine = buildSmartDailyCalendarLine(dayInfo, 'en', gId, 'Krishna Panchami', 'Punarvasu');
      expect(orLine.length).toBeGreaterThan(8);
      expect(ODIA_SCRIPT_REGEX.test(hiLine)).toBe(false);
      expect(ODIA_SCRIPT_REGEX.test(enLine)).toBe(false);
    }

    // Verify Good Night 9:16 Video with scenic moonlit frame draws night greeting + calendar info
    renderRoyalVideoFrame(
      fakeCtx,
      720,
      1280,
      4.5,
      {
        dayInfo,
        cityLabel: 'ପୁରୀ',
        stateLabel: 'ଓଡ଼ିଶା',
        stateEn: 'Odisha',
        language: 'or',
        occasion: 'gita_suvichar',
        theme: 'cosmic_gold',
        scenicFrameId: 'video_17_moonlit_jasmine',
        dailyGreeting: 'night',
        tithiLabel: 'କୃଷ୍ଣ ପକ୍ଷ ପଞ୍ଚମୀ',
        nakshatraLabel: 'ପୁନର୍ବସୁ',
        gitaSanskrit: 'ଶ୍ରେୟାନ୍ ସ୍ୱଧର୍ମୋ ବିଗୁଣଃ',
        includeMusic: false,
      },
      { appLogo: null, recipientPhoto: null, senderPhoto: null }
    );
    expect(drawnTexts.some((t) => t.includes('ଶୁଭ ରାତ୍ରି'))).toBe(true);

    // Verify Studio renders all 20 Photo buttons in PNG mode & all 20 Video buttons in Video mode cleanly
    localStorage.setItem('divyajyoti_lang', 'hi');
    const hiPhotoStudio = renderToStaticMarkup(
      <I18nProvider>
        <VedicTithiToolsSuite
          selectedDayInfo={dayInfo}
          cityLabel="जयपुर"
          stateLabel="राजस्थान"
          stateEn="Rajasthan"
          editionId="kashi_purnimanta"
          lat={26.9124}
          lon={75.7873}
          currentYear={2026}
          controlledTool="status"
          initialFormat="poster_png"
        />
      </I18nProvider>
    );
    expect(hiPhotoStudio).toContain('data-testid="daily-greeting-preset-strip"');
    expect(hiPhotoStudio).toContain('data-testid="studio-photo-frames-grid"');
    expect(hiPhotoStudio.match(/data-testid="scenic-frame-photo_/g)?.length).toBe(PHOTO_SCENIC_FRAMES.length);
    expect(hiPhotoStudio.match(/data-testid="studio-premium-badge"/g)?.length).toBe(3);
    expect(ODIA_SCRIPT_REGEX.test(hiPhotoStudio)).toBe(false);

    localStorage.setItem('divyajyoti_lang', 'or');
    const orVideoStudio = renderToStaticMarkup(
      <I18nProvider>
        <VedicTithiToolsSuite
          selectedDayInfo={dayInfo}
          cityLabel="ପୁରୀ"
          stateLabel="ଓଡ଼ିଶା"
          stateEn="Odisha"
          editionId="khadiratna"
          lat={19.8135}
          lon={85.8312}
          currentYear={2026}
          controlledTool="status"
          initialFormat="royal_video_916"
        />
      </I18nProvider>
    );
    expect(orVideoStudio).toContain('data-testid="studio-video-frames-grid"');
    expect(orVideoStudio.match(/data-testid="scenic-frame-video_/g)?.length).toBe(VIDEO_SCENIC_FRAMES.length);
    expect(orVideoStudio).toContain('ସୁପ୍ରଭାତ');
    expect(orVideoStudio).toContain('ଶୁଭ ରାତ୍ରି');
  });

  it('19. Maps all 36 India States & UTs in SacredHeroEmblem3D with verified textures on disk, pure localization & zero Odisha leakage', () => {
    const allStates = Object.keys(OFFICIAL_INDIA_DISTRICTS_BY_STATE);
    expect(allStates.length).toBe(36);
    expect(Object.keys(STATE_SACRED_SHRINES).length).toBe(36);

    const publicDir = path.resolve(__dirname, '../../public');
    let dedicatedCount = 0;

    for (const st of allStates) {
      const shrine = getStateSacredShrine(st);
      expect(shrine.stateEn).toBe(st);
      expect(shrine.shrineName.or.length).toBeGreaterThan(3);
      expect(shrine.shrineName.hi.length).toBeGreaterThan(3);
      expect(shrine.shrineName.en.length).toBeGreaterThan(3);
      expect(ODIA_SCRIPT_REGEX.test(shrine.shrineName.hi)).toBe(false);
      expect(ODIA_SCRIPT_REGEX.test(shrine.shrineName.en)).toBe(false);
      expect(shrine.shrineName.or).not.toContain('ଶାହୀ');

      if (shrine.hasDedicatedTexture) {
        dedicatedCount++;
        expect(shrine.texturePath).toBeTruthy();
        const diskPath = path.join(publicDir, shrine.texturePath!.replace(/^\//, ''));
        expect(fs.existsSync(diskPath), `Missing shrine texture on disk: ${diskPath}`).toBe(true);
      }
    }
    expect(dedicatedCount).toBe(36);

    // Verify SacredHeroEmblem3D switches artworks cleanly across states
    const upHtml = renderToStaticMarkup(
      <SacredHeroEmblem3D
        isShukla={true}
        tithiNumber={5}
        language="hi"
        isOdishaState={false}
        stateEn="Uttar Pradesh"
        selectedDate="2026-11-28"
      />
    );
    expect(upHtml).toContain('data-state-slug="uttar_pradesh"');
    expect(upHtml).toContain('/textures/shrines/uttar_pradesh.jpg');
    expect(upHtml).toContain('वैदिक दिव्य कालचक्र');
    expect(upHtml).toContain('श्री काशी विश्वनाथ धाम');
    expect(upHtml).not.toContain('Srimandir');
    expect(upHtml).not.toContain('श्रीमंदिर');

    const tnHtml = renderToStaticMarkup(
      <SacredHeroEmblem3D
        isShukla={false}
        tithiNumber={20}
        language="en"
        isOdishaState={false}
        stateEn="Tamil Nadu"
        selectedDate="2026-11-28"
      />
    );
    expect(tnHtml).toContain('data-state-slug="tamil_nadu"');
    expect(tnHtml).toContain('/textures/shrines/tamil_nadu.jpg');
    expect(tnHtml).toContain('Madurai Meenakshi Amman Temple');
    expect(tnHtml).toContain('Vedic 3D Kalachakra');

    const odHtml = renderToStaticMarkup(
      <SacredHeroEmblem3D
        isShukla={false}
        tithiNumber={20}
        language="or"
        isOdishaState={true}
        stateEn="Odisha"
        selectedDate="2026-11-28"
      />
    );
    expect(odHtml).toContain('data-state-slug="odisha"');
    expect(odHtml).toContain('/textures/srimandir_3d_sanctum.jpg');
    expect(odHtml).toContain('ଶ୍ରୀଜଗନ୍ନାଥ ମନ୍ଦିର (ଶ୍ରୀମନ୍ଦିର)');
  });
});
