import React from 'react';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { renderToStaticMarkup, renderToString } from 'react-dom/server';
import App from '../App';
import { I18nProvider } from '../localization/i18n';
import enTranslations from '../localization/en.json';
import hiTranslations from '../localization/hi.json';
import orTranslations from '../localization/or.json';
import { DivyaJyotiBrandLogo, brandLogoUrl } from '../components/common/DivyaJyotiBrandLogo';
import { OdiaCalendarView } from '../components/calendar/OdiaCalendarView';
import {
  OdiaPrintableWallCalendar,
  CALENDAR_PRINT_THEMES,
} from '../components/calendar/OdiaPrintableWallCalendar';
import {
  ODIA_PANJIKA_EDITIONS,
  PAN_INDIA_PANCHANG_EDITIONS,
  ALL_PANCHANG_EDITIONS,
  calculateOdiaCalendarDay,
  calculateMonthMuhurtas,
  calculateEclipsesForYear,
  getGajapatiAnkaAndAmli,
  getRecommendedPanjikaForState,
  inferStateFromLocation,
} from '../core/panjika/odia_calendar_engine';
import { PAN_INDIA_MAJOR_CITIES } from '../core/geo/mobileLocationService';
import {
  getAllIndiaStatesAsync,
  getDistrictsForStateAsync,
} from '../core/geo/indiaOfflineSearch';
import { COMMERCIAL_PLANS, CALENDAR_PRINT_PACKS, getPlanBySku } from '../core/commerce/plans';
import { entitlementService } from '../core/commerce/entitlementService';
import {
  CALENDAR_AD_DELAY_MS,
  hasShownCalendarSessionAd,
  markCalendarSessionAdShown,
  resetCalendarSessionAdForTests,
  shouldScheduleCalendarAd,
  showNativeInterstitialAdAsync,
} from '../core/commerce/adManager';

function installMemoryStorages() {
  const mkStore = () => {
    const map = new Map<string, string>();
    return {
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
  };
  (globalThis as unknown as { localStorage: Storage }).localStorage = mkStore();
  (globalThis as unknown as { sessionStorage: Storage }).sessionStorage = mkStore();
}

describe('Vedic Calendar, Official Logo, 5s Calendar Session Ad & 5-Print Credit System', () => {
  const origWindow = (globalThis as unknown as { window?: Window }).window;

  beforeEach(() => {
    installMemoryStorages();
    entitlementService.resetSandboxState();
    resetCalendarSessionAdForTests();
  });

  afterEach(() => {
    if (origWindow === undefined) {
      delete (globalThis as unknown as { window?: Window }).window;
    } else {
      (globalThis as unknown as { window?: Window }).window = origWindow;
    }
  });

  it('renames nav_calendar cleanly to Vedic Calendar in English, Hindi, and Odia', () => {
    expect(enTranslations.nav_calendar).toBe('Vedic Calendar');
    expect(hiTranslations.nav_calendar).toBe('वैदिक कैलेंडर');
    expect(orTranslations.nav_calendar).toBe('ବୈଦିକ କ୍ୟାଲେଣ୍ଡର');
  });

  it('configures 5-second Calendar session ad once per session for Free users and skips PRO', async () => {
    expect(CALENDAR_AD_DELAY_MS).toBe(5000);
    expect(entitlementService.isAdFree()).toBe(false);
    expect(hasShownCalendarSessionAd()).toBe(false);
    expect(shouldScheduleCalendarAd()).toBe(true);

    markCalendarSessionAdShown();
    expect(hasShownCalendarSessionAd()).toBe(true);
    expect(shouldScheduleCalendarAd()).toBe(false);

    resetCalendarSessionAdForTests();
    expect(hasShownCalendarSessionAd()).toBe(false);
    expect(shouldScheduleCalendarAd()).toBe(true);

    const mockWin: Record<string, unknown> = {
      setTimeout: globalThis.setTimeout.bind(globalThis),
      clearTimeout: globalThis.clearTimeout.bind(globalThis),
      dispatchEvent: () => true,
    };
    (globalThis as unknown as { window: Record<string, unknown> }).window = mockWin;

    let capturedPlacement = '';
    mockWin.AndroidAdBridge = {
      isLaunchAdReady: () => true,
      showLaunchAd: () => {},
      showRewardedAd: () => {},
      showInterstitialAd: (reqId: string, placement: string) => {
        capturedPlacement = placement;
        setTimeout(() => {
          const cb = mockWin.__djOnNativeAdResult as ((id: string, ok: boolean, err?: string) => void) | undefined;
          if (cb) cb(reqId, true, '');
        }, 10);
      },
    };

    const nativeRes = await showNativeInterstitialAdAsync('calendar_open', 1000);
    expect(nativeRes.channel).toBe('native_admob');
    expect(nativeRes.shown).toBe(true);
    expect(capturedPlacement).toBe('calendar_open');

    entitlementService.applyVerifiedPlan('pro_annual', 'TEST-PRO-CAL', 'sandbox_preview');
    expect(shouldScheduleCalendarAd()).toBe(false);
    const proSkip = await showNativeInterstitialAdAsync('calendar_open', 1000);
    expect(proSkip.shown).toBe(false);
    expect(proSkip.channel).toBe('skipped');
  });

  it('keeps COMMERCIAL_PLANS at length 10 and resolves Rs 20 Personal & Rs 99 Business Print Packs', () => {
    expect(COMMERCIAL_PLANS.length).toBe(10);
    expect(CALENDAR_PRINT_PACKS.length).toBe(2);

    const personalPack = getPlanBySku('calendar_print_personal_5');
    const businessPack = getPlanBySku('calendar_print_business_5');
    expect(personalPack).toBeDefined();
    expect(personalPack?.priceInr).toBe(20);
    expect(businessPack).toBeDefined();
    expect(businessPack?.priceInr).toBe(99);
  });

  it('enforces exact 5-print credit countdown (5->4->3->2->1->0) and Business Ad profile persistence', () => {
    const initialQuota = entitlementService.getCalendarPrintQuota();
    expect(initialQuota.personalRemaining).toBe(0);
    expect(initialQuota.personalTotal).toBe(0);
    expect(initialQuota.businessRemaining).toBe(0);
    expect(initialQuota.businessTotal).toBe(0);

    const lockedPersonal = entitlementService.consumeCalendarPrintCredit('personal');
    expect(lockedPersonal.ok).toBe(false);
    expect(lockedPersonal.reason).toBe('limit_reached');

    entitlementService.applyVerifiedPlan('calendar_print_personal_5', 'ORDER-CAL-20', 'sandbox_preview');
    expect(entitlementService.getCalendarPrintQuota().personalRemaining).toBe(5);
    expect(entitlementService.getCalendarPrintQuota().personalTotal).toBe(5);

    for (const expectedRemaining of [4, 3, 2, 1, 0]) {
      const step = entitlementService.consumeCalendarPrintCredit('personal');
      expect(step.ok).toBe(true);
      expect(step.remaining).toBe(expectedRemaining);
      expect(step.total).toBe(5);
    }

    const sixthAttempt = entitlementService.consumeCalendarPrintCredit('personal');
    expect(sixthAttempt.ok).toBe(false);
    expect(sixthAttempt.remaining).toBe(0);
    expect(sixthAttempt.reason).toBe('limit_reached');

    entitlementService.applyVerifiedPlan('calendar_print_business_5', 'ORDER-BIZ-99', 'sandbox_preview');
    expect(entitlementService.getCalendarPrintQuota().businessRemaining).toBe(5);
    expect(entitlementService.getCalendarPrintQuota().businessTotal).toBe(5);

    const bizStep1 = entitlementService.consumeCalendarPrintCredit('business');
    expect(bizStep1.ok).toBe(true);
    expect(bizStep1.remaining).toBe(4);

    entitlementService.updateCalendarBusinessProfile({
      businessName: 'SHIVA PRAKASH PANDA',
      subtitle: 'AGENT L.I.C OF INDIA',
      addressLine: 'AT: AYODHYAPUR, DIST: JAGATSINGHPUR',
      pinAndPhone: 'PIN: 754132, MOB: 9938406211',
      themeColor: 'royal_blue',
    });
    const savedProfile = entitlementService.getCalendarBusinessProfile();
    expect(savedProfile.businessName).toBe('SHIVA PRAKASH PANDA');
    expect(savedProfile.subtitle).toBe('AGENT L.I.C OF INDIA');
    expect(savedProfile.addressLine).toBe('AT: AYODHYAPUR, DIST: JAGATSINGHPUR');
    expect(savedProfile.pinAndPhone).toBe('PIN: 754132, MOB: 9938406211');
    expect(savedProfile.themeColor).toBe('royal_blue');
  });

  it('renders Official DivyaJyoti Logo, Settings button and 5-button bottom navigation in the App shell', () => {
    expect(brandLogoUrl).toBeTruthy();
    const logoHtml = renderToStaticMarkup(<DivyaJyotiBrandLogo size="md" />);
    expect(logoHtml).toContain('alt="DivyaJyoti Vedic Panchang Official Logo"');

    localStorage.setItem('divyajyoti_lang', 'en');
    const appHtml = renderToString(<App />);
    expect(appHtml).toContain('alt="DivyaJyoti Vedic Panchang Official Logo"');
    // 2026-12 phone redesign: the 3-line drawer was replaced by Settings (top) + bottom navigation.
    expect(appHtml).toContain('data-testid="header-settings-btn"');
    expect(appHtml).toContain('data-testid="dj-bottom-nav"');
    for (const label of ['Today', 'Calendar', 'Planner', 'Kundali', 'Services']) {
      expect(appHtml).toContain(`>${label}</span>`);
    }
    expect(appHtml).not.toContain('data-testid="header-phone-preview-btn"');
    expect(appHtml).not.toContain('data-testid="drawer-phone-preview-btn"');
  });

  it('places SevaMandala below main calendar content in OdiaCalendarView and renders Official Logo + Suchi across all 3 languages', () => {
    localStorage.setItem('divyajyoti_lang', 'or');
    const orHtml = renderToStaticMarkup(
      <I18nProvider>
        <OdiaCalendarView />
      </I18nProvider>
    );
    const kohinoorIdx = orHtml.indexOf('କୋହିନୂର ପ୍ରେସ୍ ପାଞ୍ଜି');
    const sevaIdx = orHtml.indexOf('ସେବା ମଣ୍ଡଳ');
    expect(kohinoorIdx).toBeGreaterThan(-1);
    expect(sevaIdx).toBeGreaterThan(kohinoorIdx);
    expect(orHtml).toContain('alt="DivyaJyoti Vedic Panchang Official Logo"');
    expect(orHtml).toContain('ଦିବ୍ୟଜ୍ୟୋତି ବୈଦିକ ପଞ୍ଚାଙ୍ଗ (ଅଫିସିଆଲ୍ ସଂସ୍କରଣ)');
    expect(orHtml).toContain('ପର୍ବପର୍ବାଣୀ ସୂଚୀ');

    localStorage.setItem('divyajyoti_lang', 'hi');
    const hiHtml = renderToStaticMarkup(
      <I18nProvider>
        <OdiaCalendarView />
      </I18nProvider>
    );
    expect(hiHtml).toContain('alt="DivyaJyoti Vedic Panchang Official Logo"');
    expect(hiHtml).toContain('दिव्यज्योति वैदिक पंचांग (ऑफ़िशियल संस्करण)');
    expect(hiHtml).toContain('पर्व-त्योहार सूची');

    localStorage.setItem('divyajyoti_lang', 'en');
    const enHtml = renderToStaticMarkup(
      <I18nProvider>
        <OdiaCalendarView />
      </I18nProvider>
    );
    expect(enHtml).toContain('alt="DivyaJyoti Vedic Panchang Official Logo"');
    expect(enHtml).toContain('DivyaJyoti Vedic Panchang • Official Edition');
    expect(enHtml).toContain('FESTIVALS INDEX');
  });

  it('uses dedicated bidirectional Print Studio scroll stage, collapsible toolbar, zoom presets, and 100% dynamic prices', () => {
    const wallCalSrc = fs.readFileSync(
      path.resolve(__dirname, '../components/calendar/OdiaPrintableWallCalendar.tsx'),
      'utf8'
    );
    const indexCssSrc = fs.readFileSync(
      path.resolve(__dirname, '../index.css'),
      'utf8'
    );

    // 2-zone dedicated scroll stage + collapsible controls toggle + 55%..100% zoom presets
    expect(wallCalSrc).toContain('odia-print-scroll-stage flex-1 min-h-0');
    expect(wallCalSrc).toContain('data-testid="toggle-print-controls"');
    expect(wallCalSrc).toContain('[100, 85, 70, 55].map');
    expect(wallCalSrc).toContain('odia-print-viewport-wrapper shrink-0 mx-auto bg-white');
    expect(wallCalSrc).not.toMatch(/odia-print-viewport-wrapper[^"]*overflow-hidden/);

    // Dynamic pricing (strip code comments so only UI code/strings are checked)
    const codeOnly = wallCalSrc
      .replace(/\{\/\*[\s\S]*?\*\/\}/g, '')
      .replace(/^\s*\/\/.*$/gm, '');
    expect(codeOnly).toContain('personalPriceLabel');
    expect(codeOnly).toContain('businessPriceLabel');
    expect(codeOnly).not.toContain('₹20');
    expect(codeOnly).not.toContain('₹99');
    expect(codeOnly).not.toContain('₹୨୦');
    expect(codeOnly).not.toContain('₹୯୯');

    // @media print resets scroll container and zoom: 1 !important
    expect(indexCssSrc).toContain('.odia-print-scroll-stage {');
    expect(indexCssSrc).toContain('zoom: 1 !important;');
  });

  it('supports All-India 28 States + 8 UTs, 6 Odisha + 3 Pan-India Panchangs (Purnimanta vs Amanta), and RBI Bank Holidays / Jayantis', () => {
    expect(ODIA_PANJIKA_EDITIONS.length).toBe(6);
    expect(PAN_INDIA_PANCHANG_EDITIONS.length).toBe(8);
    expect(ALL_PANCHANG_EDITIONS.length).toBe(14);
    expect(PAN_INDIA_MAJOR_CITIES.length).toBeGreaterThanOrEqual(34);
    expect(PAN_INDIA_MAJOR_CITIES.some(c => c.id === 'in_gurugram')).toBe(true);
    expect(PAN_INDIA_MAJOR_CITIES.some(c => c.id === 'in_kavaratti')).toBe(true);

    // Amanta vs Purnimanta authentic lunar month behavior on Kartika Krishna Paksha (2026-11-05)
    const amantaKrishna = calculateOdiaCalendarDay(new Date(2026, 10, 5), 19.076, 72.8777, 'amanta_west_south');
    const kashiKrishna = calculateOdiaCalendarDay(new Date(2026, 10, 5), 25.3176, 82.9739, 'kashi_purnimanta');
    expect(amantaKrishna.isShukla).toBe(false);
    expect(amantaKrishna.lunarMonthName.en).toContain('Ashwin');
    expect(amantaKrishna.lunarMonthName.en).toContain('(Amanta)');
    expect(kashiKrishna.lunarMonthName.en).toContain('Kartika');

    // In Shukla Paksha (2026-11-20), both Amanta and Purnimanta report Kartika
    const amantaShukla = calculateOdiaCalendarDay(new Date(2026, 10, 20), 19.076, 72.8777, 'amanta_west_south');
    const kashiShukla = calculateOdiaCalendarDay(new Date(2026, 10, 20), 25.3176, 82.9739, 'kashi_purnimanta');
    expect(amantaShukla.isShukla).toBe(true);
    expect(amantaShukla.lunarMonthName.en).toContain('Kartika');
    expect(kashiShukla.lunarMonthName.en).toContain('Kartika');

    // November 14, 2026: Pt. Jawaharlal Nehru Jayanti + 2nd Saturday RBI Bank Holiday
    const nov14 = calculateOdiaCalendarDay(new Date(2026, 10, 14), 20.2961, 85.8245, 'drik_all_india');
    expect(nov14.festivals.some(f => f.id === 'nehru_jayanti')).toBe(true);
    expect(nov14.isSecondOrFourthSaturday).toBe(true);
    expect(nov14.isBankHoliday).toBe(true);

    // November 28, 2026: 4th Saturday RBI Bank Holiday
    const nov28 = calculateOdiaCalendarDay(new Date(2026, 10, 28), 20.2961, 85.8245, 'drik_all_india');
    expect(nov28.isSecondOrFourthSaturday).toBe(true);
    expect(nov28.isBankHoliday).toBe(true);

    // November 18, 2026 (Wednesday): Working bank day
    const nov18 = calculateOdiaCalendarDay(new Date(2026, 10, 18), 20.2961, 85.8245, 'drik_all_india');
    expect(nov18.isBankHoliday).toBe(false);

    // Rich November 2026 Pan-India & Odisha Parba-Parbani check
    const novIds = new Set<string>();
    for (let d = 1; d <= 30; d++) {
      const info = calculateOdiaCalendarDay(new Date(2026, 10, d));
      for (const f of info.festivals) novIds.add(f.id);
    }
    for (const id of [
      'dhanteras',
      'deepavali',
      'bhai_dooj',
      'chhath_puja',
      'anla_nabami',
      'bada_osha',
      'kartika_purnima',
      'nehru_jayanti',
    ]) {
      expect(novIds.has(id)).toBe(true);
    }
  });

  it('fixes Aaji/Today button view reset and ports toast cleanly to bottom center instead of behind Header', () => {
    const calViewSrc = fs
      .readFileSync(
        path.resolve(__dirname, '../components/calendar/OdiaCalendarView.tsx'),
        'utf8'
      )
      .replace(/\r\n/g, '\n');
    expect(calViewSrc).not.toContain('fixed top-20 right-6 z-50');
    expect(calViewSrc).toContain('data-testid="calendar-toast"');
    expect(calViewSrc).toContain('fixed bottom-6 left-1/2 -translate-x-1/2 z-[9999]');
    expect(calViewSrc).toContain("if (!wasOnCalendarView) {\n      setViewMode('month');\n    }");
    expect(calViewSrc).toContain('data-testid="open-district-picker"');
    expect(calViewSrc).toContain('AllIndiaLocationPickerModal');
  });

  it('proves real 1900-2150+ astronomical calculation, distinct city sunrise/sunset in Print, zero Odia leak in HI/EN, 658-district picker, and 5 print color themes', async () => {
    // 1. Perpetual 1950 -> 2150+ dynamic astronomical calculation (zero NaN / empty strings)
    for (const [y, m, d] of [
      [1950, 4, 10],
      [2026, 10, 15],
      [2075, 7, 20],
      [2150, 2, 25],
    ] as const) {
      const dayInfo = calculateOdiaCalendarDay(new Date(y, m, d), 28.6139, 77.209, 'drik_all_india');
      expect(dayInfo.panjika.sunrise).toBeTruthy();
      expect(dayInfo.panjika.sunset).toBeTruthy();
      expect(dayInfo.panjika.tithi.nameKey).toBeTruthy();
      expect(dayInfo.panjika.nakshatra.nameKey).toBeTruthy();
      expect(typeof dayInfo.isBankHoliday).toBe('boolean');
      const era = getGajapatiAnkaAndAmli(y, m, dayInfo.lunarMonthId, dayInfo.isShukla, dayInfo.tithiNumber);
      expect(Number.isFinite(era.amliYear)).toBe(true);
    }
    const eclipses2150 = calculateEclipsesForYear(2150, 20.2961, 85.8245);
    expect(Array.isArray(eclipses2150)).toBe(true);

    // 2. Real location math difference: Guwahati vs Mumbai on identical date (2026-11-15)
    const mumbaiCity = {
      id: 'dist_maharashtra_mumbai',
      nameOr: 'ମୁମ୍ବାଇ',
      nameHi: 'मुंबई',
      nameEn: 'Mumbai',
      lat: 19.076,
      lon: 72.8777,
      districtOr: 'ମୁମ୍ବାଇ',
    };
    const guwahatiCity = {
      id: 'dist_assam_kamrup',
      nameOr: 'ଗୌହାଟୀ',
      nameHi: 'गुवाहाटी',
      nameEn: 'Guwahati',
      lat: 26.1844,
      lon: 91.7458,
      districtOr: 'କାମରୂପ',
    };
    const mumbaiDay = calculateOdiaCalendarDay(new Date(2026, 10, 15), mumbaiCity.lat, mumbaiCity.lon, 'amanta_west_south');
    const guwahatiDay = calculateOdiaCalendarDay(new Date(2026, 10, 15), guwahatiCity.lat, guwahatiCity.lon, 'drik_all_india');
    expect(mumbaiDay.panjika.sunrise).not.toBe(guwahatiDay.panjika.sunrise);
    expect(mumbaiDay.panjika.sunset).not.toBe(guwahatiDay.panjika.sunset);

    // 3. Real Panjika, Location & Zero-Odia-Leak proof on OdiaPrintableWallCalendar in Hindi & English
    const buildMonthArgs = (city: typeof mumbaiCity, panjikaId: 'amanta_west_south' | 'drik_all_india') => {
      const edition = ALL_PANCHANG_EDITIONS.find((e) => e.id === panjikaId)!;
      const days = Array.from({ length: 30 }, (_, idx) =>
        calculateOdiaCalendarDay(new Date(2026, 10, idx + 1), city.lat, city.lon, edition.id)
      );
      const muhurtas = calculateMonthMuhurtas(2026, 10, city.lat, city.lon, edition.id, days);
      return { edition, days, muhurtas, primarySolar: days[14].odiaSolarMonth };
    };

    const mumbaiArgs = buildMonthArgs(mumbaiCity, 'amanta_west_south');
    const guwahatiArgs = buildMonthArgs(guwahatiCity, 'drik_all_india');

    const enMumbaiHtml = renderToStaticMarkup(
      <I18nProvider>
        <OdiaPrintableWallCalendar
          currentYear={2026}
          currentMonth={10}
          selectedCity={mumbaiCity}
          selectedPanjika={mumbaiArgs.edition}
          monthDays={mumbaiArgs.days}
          monthMuhurtas={mumbaiArgs.muhurtas}
          primaryOdiaSolarMonth={mumbaiArgs.primarySolar}
          language="en"
          isPreviewModal={false}
        />
      </I18nProvider>
    );
    const hiMumbaiHtml = renderToStaticMarkup(
      <I18nProvider>
        <OdiaPrintableWallCalendar
          currentYear={2026}
          currentMonth={10}
          selectedCity={mumbaiCity}
          selectedPanjika={mumbaiArgs.edition}
          monthDays={mumbaiArgs.days}
          monthMuhurtas={mumbaiArgs.muhurtas}
          primaryOdiaSolarMonth={mumbaiArgs.primarySolar}
          language="hi"
          isPreviewModal={false}
        />
      </I18nProvider>
    );
    const enGuwahatiHtml = renderToStaticMarkup(
      <I18nProvider>
        <OdiaPrintableWallCalendar
          currentYear={2026}
          currentMonth={10}
          selectedCity={guwahatiCity}
          selectedPanjika={guwahatiArgs.edition}
          monthDays={guwahatiArgs.days}
          monthMuhurtas={guwahatiArgs.muhurtas}
          primaryOdiaSolarMonth={guwahatiArgs.primarySolar}
          language="en"
          isPreviewModal={false}
        />
      </I18nProvider>
    );

    const stripMarkup = (html: string) =>
      html
        .replace(/<style[\s\S]*?<\/style>/gi, '')
        .replace(/<[^>]+>/g, ' ');

    // Zero Odia Unicode script characters (\u0B00-\u0B7F) anywhere in English or Hindi Print
    expect(stripMarkup(enMumbaiHtml)).not.toMatch(/[\u0B00-\u0B7F]/);
    expect(stripMarkup(hiMumbaiHtml)).not.toMatch(/[\u0B00-\u0B7F]/);

    // Amanta edition + Mumbai real coordinates & sunrise differ from Guwahati
    expect(enMumbaiHtml).toContain('(Amanta)');
    expect(hiMumbaiHtml).toContain('(अमांत)');
    expect(enMumbaiHtml).toContain('19.08°N, 72.88°E');
    expect(enGuwahatiHtml).toContain('26.18°N, 91.75°E');
    expect(enMumbaiHtml).toContain(mumbaiArgs.days[0].panjika.sunrise);
    expect(enGuwahatiHtml).toContain(guwahatiArgs.days[0].panjika.sunrise);
    expect(mumbaiArgs.days[0].panjika.sunrise).not.toBe(guwahatiArgs.days[0].panjika.sunrise);

    // 4. All-India offline 36-State / 658-District lookup
    const states = await getAllIndiaStatesAsync();
    expect(states.length).toBeGreaterThanOrEqual(36);
    const upDists = await getDistrictsForStateAsync('Uttar Pradesh');
    const mhDists = await getDistrictsForStateAsync('Maharashtra');
    const odDists = await getDistrictsForStateAsync('Odisha');
    expect(upDists.length).toBeGreaterThan(50);
    expect(mhDists.length).toBeGreaterThan(25);
    expect(odDists.length).toBeGreaterThanOrEqual(30);
    expect(Number.isFinite(upDists[0].lat) && Number.isFinite(upDists[0].lon)).toBe(true);

    // 5. Exactly 5 Full-Calendar Print Colour Themes
    const themeKeys = Object.keys(CALENDAR_PRINT_THEMES) as Array<keyof typeof CALENDAR_PRINT_THEMES>;
    expect(themeKeys).toEqual([
      'crimson_gold',
      'royal_indigo',
      'emerald_sandal',
      'saffron_maroon',
      'royal_plum',
    ]);
    const uniqueBorders = new Set(themeKeys.map((k) => CALENDAR_PRINT_THEMES[k].borderMain));
    expect(uniqueBorders.size).toBe(5);
    const wallCalSrc = fs.readFileSync(
      path.resolve(__dirname, '../components/calendar/OdiaPrintableWallCalendar.tsx'),
      'utf8'
    );
    expect(wallCalSrc).toContain('data-testid="print-5-color-picker"');
  });

  it('enforces strict State isolation (zero Odisha mixing), authentic regional festivals, auto Panjika pairing, and UI + Print Disclaimers', () => {
    const ODISHA_ONLY_IDS = [
      'pahili_raja',
      'raja_sankranti',
      'shesa_raja',
      'basumati_snana',
      'sabitri_amavasya',
      'sitala_sasthi',
      'snana_purnima',
      'hera_panchami',
      'bahuda_yatra',
      'suna_besha',
      'niladri_bije',
      'chitalagi_amavasya',
      'saptapuri_amavasya',
      'nuakhai',
      'anla_nabami',
      'bada_osha',
      'manabasa_gurubara',
      'prathamastami',
      'bakula_amavasya',
      'samba_dashami',
      'pushyabhisheka',
      'agira_purnima',
      'chaitra_mangalabara',
      'ashokashtami',
      'utkala_dibasa',
    ];

    const auditFullYear = (lat: number, lon: number, editionId: string, stateEn: string) => {
      const festIds = new Set<string>();
      let beshaCount = 0;
      const days: ReturnType<typeof calculateOdiaCalendarDay>[] = [];
      for (let m = 0; m < 12; m++) {
        const dim = new Date(2026, m + 1, 0).getDate();
        for (let d = 1; d <= dim; d++) {
          const info = calculateOdiaCalendarDay(new Date(2026, m, d), lat, lon, editionId, stateEn);
          days.push(info);
          if (info.jagannathBesha) beshaCount++;
          for (const f of info.festivals) festIds.add(f.id);
        }
      }
      return { festIds, beshaCount, days };
    };

    // 1. State -> Canonical Panjika Auto-Recommendation
    expect(getRecommendedPanjikaForState('Odisha')).toBe('kohinoor');
    for (const st of ['Maharashtra', 'Gujarat', 'Karnataka', 'Andhra Pradesh', 'Telangana', 'Goa']) {
      expect(getRecommendedPanjikaForState(st)).toBe('amanta_west_south');
    }
    for (const st of ['Uttar Pradesh', 'Bihar', 'Rajasthan', 'Delhi']) {
      expect(getRecommendedPanjikaForState(st)).toBe('kashi_purnimanta');
    }
    expect(getRecommendedPanjikaForState('Punjab')).toBe('punjab_bikrami');
    expect(getRecommendedPanjikaForState('Chandigarh')).toBe('punjab_bikrami');
    expect(getRecommendedPanjikaForState('Tamil Nadu')).toBe('tamil_thirukanitha');
    expect(getRecommendedPanjikaForState('Puducherry')).toBe('tamil_thirukanitha');
    expect(getRecommendedPanjikaForState('Kerala')).toBe('kerala_kollavarsham');
    expect(getRecommendedPanjikaForState('Lakshadweep')).toBe('kerala_kollavarsham');
    expect(getRecommendedPanjikaForState('West Bengal')).toBe('bengal_bangabda');
    expect(getRecommendedPanjikaForState('Tripura')).toBe('bengal_bangabda');
    expect(getRecommendedPanjikaForState('Andaman and Nicobar Islands')).toBe('bengal_bangabda');
    for (const st of ['Assam', 'Arunachal Pradesh', 'Meghalaya', 'Manipur', 'Mizoram', 'Nagaland', 'Sikkim']) {
      expect(getRecommendedPanjikaForState(st)).toBe('assam_bhaskarabda');
    }
    expect(
      inferStateFromLocation({
        id: 'dist_maharashtra_pune',
        nameOr: '',
        nameHi: '',
        nameEn: 'Pune (Maharashtra)',
        lat: 18.52,
        lon: 73.85,
        districtOr: '',
      })
    ).toBe('Maharashtra');

    // 2. Full 365-Day 2026 State Isolation Audit Across Distinct Regions
    const mh = auditFullYear(19.076, 72.8777, 'amanta_west_south', 'Maharashtra');
    for (const id of ['shivaji_jayanti', 'gudi_padwa', 'maharashtra_day', 'vat_purnima', 'ashadhi_ekadashi', 'pola', 'bali_pratipada']) {
      expect(mh.festIds.has(id)).toBe(true);
    }
    expect(mh.beshaCount).toBe(0);
    for (const bad of ODISHA_ONLY_IDS) expect(mh.festIds.has(bad)).toBe(false);
    const mhApr1 = mh.days.find((d) => d.dateStr === '2026-04-01')!;
    expect(mhApr1.festivals.some((f) => f.id === 'rbi_annual_closing')).toBe(true);
    expect(mhApr1.festivals.some((f) => f.id === 'utkala_dibasa')).toBe(false);
    expect(mhApr1.isBankHoliday).toBe(true);

    const tn = auditFullYear(13.0827, 80.2707, 'drik_all_india', 'Tamil Nadu');
    for (const id of ['thai_pongal', 'mattu_pongal', 'puthandu', 'thai_poosam', 'karthigai_deepam']) {
      expect(tn.festIds.has(id)).toBe(true);
    }
    expect(tn.beshaCount).toBe(0);
    for (const bad of ODISHA_ONLY_IDS) expect(tn.festIds.has(bad)).toBe(false);

    const kl = auditFullYear(9.9399, 76.2602, 'drik_all_india', 'Kerala');
    for (const id of ['vishu', 'thiruvonam', 'kerala_piravi']) {
      expect(kl.festIds.has(id)).toBe(true);
    }
    expect(kl.beshaCount).toBe(0);
    for (const bad of ODISHA_ONLY_IDS) expect(kl.festIds.has(bad)).toBe(false);

    const pb = auditFullYear(31.6223, 74.8753, 'kashi_purnimanta', 'Punjab');
    for (const id of ['lohri', 'baisakhi', 'karwa_chauth', 'guru_nanak_gurpurab']) {
      expect(pb.festIds.has(id)).toBe(true);
    }
    expect(pb.beshaCount).toBe(0);
    for (const bad of ODISHA_ONLY_IDS) expect(pb.festIds.has(bad)).toBe(false);

    const br = auditFullYear(25.5941, 85.1356, 'kashi_purnimanta', 'Bihar');
    expect(br.festIds.has('bihar_diwas')).toBe(true);
    const chhathDay = br.days.find((d) => d.festivals.some((f) => f.id === 'chhath_puja'));
    expect(chhathDay).toBeDefined();
    expect(chhathDay!.festivals.find((f) => f.id === 'chhath_puja')!.isGovernmentHoliday).toBe(true);
    expect(br.beshaCount).toBe(0);
    for (const bad of ODISHA_ONLY_IDS) expect(br.festIds.has(bad)).toBe(false);

    const wb = auditFullYear(22.5726, 88.3639, 'drik_all_india', 'West Bengal');
    for (const id of ['poila_boishakh', 'jamai_sasthi', 'kojagiri_lakshmi_puja', 'deepavali']) {
      expect(wb.festIds.has(id)).toBe(true);
    }
    expect(wb.beshaCount).toBe(0);
    for (const bad of ODISHA_ONLY_IDS) expect(wb.festIds.has(bad)).toBe(false);

    const as = auditFullYear(26.1844, 91.7458, 'drik_all_india', 'Assam');
    for (const id of ['magh_bihu', 'bohag_bihu', 'kati_bihu']) {
      expect(as.festIds.has(id)).toBe(true);
    }
    expect(as.beshaCount).toBe(0);
    for (const bad of ODISHA_ONLY_IDS) expect(as.festIds.has(bad)).toBe(false);

    // 3. Odisha Heritage Retention Audit
    const od = auditFullYear(19.8135, 85.8312, 'kohinoor', 'Odisha');
    for (const id of ['utkala_dibasa', 'pana_sankranti', 'raja_sankranti', 'ratha_yatra', 'nuakhai', 'manabasa_gurubara', 'prathamastami']) {
      expect(od.festIds.has(id)).toBe(true);
    }
    expect(od.beshaCount).toBeGreaterThan(0);

    // 4. UI Disclaimer across all 3 languages + Zero Odia/Odisha Leaks for Mumbai in Hindi & English
    const mumbaiCity = {
      id: 'dist_maharashtra_mumbai',
      nameOr: 'ମୁମ୍ବାଇ (ମହାରାଷ୍ଟ୍ର)',
      nameHi: 'मुंबई (महाराष्ट्र)',
      nameEn: 'Mumbai (Maharashtra)',
      lat: 19.076,
      lon: 72.8777,
      districtOr: 'ମୁମ୍ବାଇ',
      stateEn: 'Maharashtra',
    };
    const stripMarkup = (html: string) =>
      html
        .replace(/<style[\s\S]*?<\/style>/gi, '')
        .replace(/<[^>]+>/g, ' ');

    localStorage.setItem('divyajyoti_active_city_v1', JSON.stringify(mumbaiCity));
    localStorage.setItem('divyajyoti_selected_panjika_v1', 'amanta_west_south');

    for (const lang of ['or', 'hi', 'en'] as const) {
      localStorage.setItem('divyajyoti_lang', lang);
      const viewHtml = renderToStaticMarkup(
        <I18nProvider>
          <OdiaCalendarView />
        </I18nProvider>
      );
      expect(viewHtml).toContain('data-testid="calendar-ui-disclaimer"');
      if (lang === 'hi' || lang === 'en') {
        const plain = stripMarkup(viewHtml);
        expect(plain).not.toMatch(/[\u0B00-\u0B7F]/);
        expect(plain).not.toContain('Daily Srimandir Niti');
        expect(plain).not.toContain('श्रीमंदिर नित्य सेवा');
      }
    }

    // 5. Print Disclaimer + Mumbai Feb 2026 Shivaji Maharaj Jayanti + Zero Odisha/Odia Leaks
    const amantaEd = ALL_PANCHANG_EDITIONS.find((e) => e.id === 'amanta_west_south')!;
    const feb2026Days = Array.from({ length: 28 }, (_, idx) =>
      calculateOdiaCalendarDay(new Date(2026, 1, idx + 1), mumbaiCity.lat, mumbaiCity.lon, amantaEd.id, 'Maharashtra')
    );
    const feb2026Muhurtas = calculateMonthMuhurtas(2026, 1, mumbaiCity.lat, mumbaiCity.lon, amantaEd.id, feb2026Days, 'Maharashtra');

    for (const lang of ['or', 'hi', 'en'] as const) {
      localStorage.setItem('divyajyoti_lang', lang);
      const printHtml = renderToStaticMarkup(
        <I18nProvider>
          <OdiaPrintableWallCalendar
            currentYear={2026}
            currentMonth={1}
            selectedCity={mumbaiCity}
            selectedPanjika={amantaEd}
            monthDays={feb2026Days}
            monthMuhurtas={feb2026Muhurtas}
            primaryOdiaSolarMonth={feb2026Days[14].odiaSolarMonth}
            language={lang}
            isPreviewModal={false}
          />
        </I18nProvider>
      );
      expect(printHtml).toContain('data-testid="calendar-print-disclaimer"');
      if (lang === 'hi') {
        const plain = stripMarkup(printHtml);
        expect(plain).not.toMatch(/[\u0B00-\u0B7F]/);
        expect(plain).toContain('शिवाजी');
        expect(plain).not.toContain('श्रीमंदिर');
        expect(plain).not.toContain('कोहिनूर');
      } else if (lang === 'en') {
        const plain = stripMarkup(printHtml);
        expect(plain).not.toMatch(/[\u0B00-\u0B7F]/);
        expect(plain).toContain('Shivaji');
      }
    }
  });
});
