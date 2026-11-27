import React from 'react';
import fs from 'fs';
import path from 'path';
import { describe, it, expect, beforeEach } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { I18nProvider } from '../localization/i18n';
import { OdiaCalendarView } from '../components/calendar/OdiaCalendarView';
import { PanjikaView } from '../components/panjika/PanjikaView';
import { VedicTithiToolsSuite } from '../components/calendar/VedicTithiToolsSuite';
import { entitlementService } from '../core/commerce/entitlementService';
import {
  ChoghadiyaDial3D,
  BhachakraLagnaRing3D,
  NavagrahaMandala3D,
} from '../components/calendar/CelestialPanchangaStage3D';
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
    expect(panjikaHtml).toContain('kohinoor');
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

    // Print A4 Wall Calendar (₹20 / ₹99) + Janmatithi & Puja Kit shortcuts visible
    expect(html).toContain('data-testid="calendar-print-tools-strip"');
    expect(html).toContain('₹20');
    expect(html).toContain('₹99');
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
    expect(toolsHtml).not.toContain('2026-11-15');
    expect(toolsHtml).toContain('୨୦୨୬-୧୧-୧୫');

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

  it('10. Photo Greeting Poster Studio (₹49/yr) & Family Annual Janmatithi/Shraddha A4 PDF Builder (₹29) render cleanly with working entitlements and zero script leakage', () => {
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

    // Verify ₹49 Photo Poster Pass and ₹29 Family Tithi PDF unlocks work via entitlementService
    entitlementService.applyVerifiedPlan('festival_poster_annual', 'TEST-POSTER-1', 'sandbox_preview');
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

  it('11. Android APK setup enforces OS-level FLAG_SECURE anti-screenshot, hardware acceleration & native video share + 144Hz CSS rules exist', () => {
    const androidSetupSrc = fs.readFileSync(path.resolve(__dirname, '../../setup_android.cjs'), 'utf8');
    expect(androidSetupSrc).toContain('WindowManager.LayoutParams.FLAG_SECURE');
    expect(androidSetupSrc).toContain('AndroidSecurityBridge');
    expect(androidSetupSrc).toContain('View.LAYER_TYPE_HARDWARE');
    expect(androidSetupSrc).toContain('saveVideoToGallery');
    expect(androidSetupSrc).toContain('shareVideoFile');

    const indexCss = fs.readFileSync(path.resolve(__dirname, '../index.css'), 'utf8');
    expect(indexCss).toContain('.dj-section-cv');
    expect(indexCss).toContain('content-visibility: auto');
    expect(indexCss).toContain('.dj-no-capture');
  });

  it('12. Royal All-Wishes & 9:16 Palace Video Studio purges LIC/external branding, syncs Daily Gita Shloka, and enforces 1-Ad / ₹2 (10 credits) / ₹101/yr pricing', async () => {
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

    // 3. Pricing Verification: ₹2 for 10 credits & ₹101/year unlimited VIP
    const pack2 = getPlanBySku('poster_pack_10_rs2');
    const pack101 = getPlanBySku('festival_poster_annual');
    expect(pack2?.priceInr).toBe(2);
    expect(pack101?.priceInr).toBe(101);
    expect(pack101?.durationDays).toBe(365);

    // 4. Credit Ledger Verification: 0 -> 1 Ad (+1) -> consume (0) -> ₹2 Pack (+10) -> consume (9) -> ₹101/Yr (unlimited)
    entitlementService.resetSandboxState();
    expect(entitlementService.getPosterStudioQuota().canExport).toBe(false);
    expect(entitlementService.getPosterStudioQuota().creditsRemaining).toBe(0);

    entitlementService.grantPosterStudioAdCredit(1);
    expect(entitlementService.getPosterStudioQuota().creditsRemaining).toBe(1);
    const afterAdConsume = entitlementService.consumePosterStudioCredit();
    expect(afterAdConsume.ok).toBe(true);
    expect(afterAdConsume.remaining).toBe(0);
    expect(entitlementService.getPosterStudioQuota().canExport).toBe(false);

    entitlementService.applyVerifiedPlan('poster_pack_10_rs2', 'ORD-RS2', 'sandbox_preview');
    expect(entitlementService.getPosterStudioQuota().creditsRemaining).toBe(10);
    const afterRs2Consume = entitlementService.consumePosterStudioCredit();
    expect(afterRs2Consume.ok).toBe(true);
    expect(afterRs2Consume.remaining).toBe(9);

    entitlementService.applyVerifiedPlan('festival_poster_annual', 'ORD-RS101', 'sandbox_preview');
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
    expect(hiStudio).toContain('दैनिक गीता सिंक');
    expect(hiStudio).toContain('data-testid="poster-occasion-birthday"');
    expect(hiStudio).toContain('data-testid="poster-occasion-wedding_invite"');
    expect(hiStudio).toContain('data-testid="poster-format-video"');
    expect(hiStudio).toContain('data-testid="poster-theme-palace_jharokha"');
    expect(hiStudio).toContain('data-testid="poster-theme-blush_rose_royal"');
    expect(ODIA_SCRIPT_REGEX.test(hiStudio)).toBe(false);
  });

  it('13. Includes 30 Real Studio CC0 MP3 Tracks across 5 categories, verifies physical MP3 files on disk, & enforces Video ₹5 (10 Videos) / ₹501/yr Pricing separately from Posters', async () => {
    const fs = await import('node:fs');
    const path = await import('node:path');
    const { ROYAL_MUSIC_TRACKS, MUSIC_CATEGORIES } = await import('../core/social/royalMusicStudio');
    const { ROYAL_WISH_OCCASIONS } = await import('../core/social/royalWishCatalog');
    const { getPlanBySku } = await import('../core/commerce/plans');
    const { LUXURY_THEME_PALETTES } = await import('../core/social/royalWishVideoEngine');

    // 1. Exact 30 unique studio MP3 tracks across 5 moods (6 each) + zero Odia script leak in HI/EN + real MP3 files on disk
    expect(ROYAL_MUSIC_TRACKS.length).toBe(30);
    expect(MUSIC_CATEGORIES.length).toBe(6);
    const uniqueIds = new Set(ROYAL_MUSIC_TRACKS.map((t) => t.id));
    expect(uniqueIds.size).toBe(30);
    for (const cat of ['romantic', 'wedding', 'birthday', 'bhakti', 'peace'] as const) {
      expect(ROYAL_MUSIC_TRACKS.filter((t) => t.category === cat).length).toBe(6);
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
    for (const occ of ROYAL_WISH_OCCASIONS) {
      expect(uniqueIds.has(occ.defaultTrackId)).toBe(true);
    }

    // 2. Blush Rose Royal 5th Theme exists
    expect(LUXURY_THEME_PALETTES.blush_rose_royal).toBeDefined();

    // 3. Dedicated Video SKUs: ₹5 (10 Videos) & ₹501/Year Unlimited
    const vid5 = getPlanBySku('video_pack_10_rs5');
    const vid501 = getPlanBySku('royal_video_annual_501');
    expect(vid5?.priceInr).toBe(5);
    expect(vid501?.priceInr).toBe(501);
    expect(vid501?.durationDays).toBe(365);

    // 4. Separate Poster vs Video credit ledger enforcement
    entitlementService.resetSandboxState();
    // Purchasing ₹2 Poster Pack must NOT grant Video credits!
    entitlementService.applyVerifiedPlan('poster_pack_10_rs2', 'ORD-P2', 'sandbox_preview');
    expect(entitlementService.getPosterStudioQuota().creditsRemaining).toBe(10);
    expect(entitlementService.getVideoStudioQuota().creditsRemaining).toBe(0);
    expect(entitlementService.getVideoStudioQuota().canExport).toBe(false);

    // 1 Ad for Video grants +1 Video credit
    entitlementService.grantVideoStudioAdCredit(1);
    expect(entitlementService.getVideoStudioQuota().creditsRemaining).toBe(1);
    expect(entitlementService.consumeVideoStudioCredit().remaining).toBe(0);

    // ₹5 Pack grants +10 Video credits -> consumes cleanly 10 -> 9
    entitlementService.applyVerifiedPlan('video_pack_10_rs5', 'ORD-V5', 'sandbox_preview');
    expect(entitlementService.getVideoStudioQuota().creditsRemaining).toBe(10);
    expect(entitlementService.consumeVideoStudioCredit().remaining).toBe(9);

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
});
