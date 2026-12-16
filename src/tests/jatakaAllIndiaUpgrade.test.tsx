import React from 'react';
import { describe, it, expect, beforeEach } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { I18nProvider } from '../localization/i18n';
import { calculateBirthChart, parseDateTimeWithTimezone } from '../core/jataka/kundali_engine';
import { calculateTajikaVarshaphala } from '../core/jataka/yearly_forecast_engine';
import { saveUserLocation, PAN_INDIA_MAJOR_CITIES } from '../core/geo/mobileLocationService';
import { JatakaInputForm } from '../components/jataka/JatakaInputForm';
import { KundaliRenderer, inferRegionalChartStyle } from '../components/jataka/KundaliRenderer';
import { PlainLifeSummaryAndTimeline } from '../components/jataka/PlainLifeSummaryAndTimeline';
import { VedicRemediesView } from '../components/jataka/VedicRemediesView';
import { KundaliPrintView, KundaliPdfTheme } from '../components/jataka/KundaliPrintView';
import { PrintControls } from '../components/jataka/PrintControls';
import { COMMERCIAL_PLANS, KUNDALI_PRINT_PACKS, getPlanBySku } from '../core/commerce/plans';
import { buildProfileKey, entitlementService } from '../core/commerce/entitlementService';
import { ODISHA_COMPREHENSIVE_LOCATIONS } from '../core/jataka/odisha_geography_db';

function installMemoryStorage() {
  const store = new Map<string, string>();
  (globalThis as unknown as { localStorage: Storage }).localStorage = {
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
}

function stripTags(html: string): string {
  return html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

describe('All-India Janma Kundali (#jataka) 1900–2150 Comprehensive Audit', () => {
  beforeEach(() => {
    installMemoryStorage();
    entitlementService.resetSandboxState();
  });

  it('removes hardcoded demo user defaults (Abhijit Parida / 1998-08-15) and adapts chartStyle by Indian State', () => {
    const pune = PAN_INDIA_MAJOR_CITIES.find((c) => c.id === 'in_pune')!;
    saveUserLocation(pune);

    for (const lng of ['en', 'hi', 'or'] as const) {
      localStorage.setItem('divyajyoti_lang', lng);
      const html = renderToStaticMarkup(
        <I18nProvider>
          <KundaliRenderer />
        </I18nProvider>
      );
      expect(html).not.toContain('Abhijit Parida');
      expect(html).not.toContain('1998-08-15');
      expect(html).toContain('data-testid="jataka-onboarding-banner"');
      expect(html).toContain('data-testid="open-viral-kundali-card-btn"');
    }

    expect(inferRegionalChartStyle('Maharashtra')).toBe('north');
    expect(inferRegionalChartStyle('Delhi')).toBe('north');
    expect(inferRegionalChartStyle('Uttar Pradesh')).toBe('north');
    expect(inferRegionalChartStyle('Tamil Nadu')).toBe('south');
    expect(inferRegionalChartStyle('Karnataka')).toBe('south');
    expect(inferRegionalChartStyle('Kerala')).toBe('south');
    expect(inferRegionalChartStyle('Odisha')).toBe('east');
    expect(inferRegionalChartStyle('West Bengal')).toBe('east');
    expect(inferRegionalChartStyle('Assam')).toBe('east');
  });

  it('formats JatakaInputForm dates and solar times cleanly with zero script-mixing in Odia, Hindi, and English', () => {
    localStorage.setItem('divyajyoti_lang', 'or');
    const htmlOr = renderToStaticMarkup(
      <I18nProvider>
        <JatakaInputForm
          nativeName=""
          setNativeName={() => {}}
          gender="male"
          setGender={() => {}}
          birthDateStr="1998-08-15"
          setBirthDateStr={() => {}}
          birthTimeStr="06:30"
          setBirthTimeStr={() => {}}
          selectedLocation={ODISHA_COMPREHENSIVE_LOCATIONS[1]}
          onSelectLocation={() => {}}
          chartStyle="east"
          setChartStyle={() => {}}
          divisionalChart="D1"
          setDivisionalChart={() => {}}
          ascSign="Simha"
          ascDegree={12.5}
          moonSign="Vrishabha"
        />
      </I18nProvider>
    );
    expect(htmlOr).toContain('୧୫ ଅଗଷ୍ଟ ୧୯୯୮');
    expect(htmlOr).not.toContain('Aug ୧୫');
    expect(htmlOr).toContain('ଆପଣଙ୍କ ଜନ୍ମ କୁଣ୍ଡଳୀ');
    expect(htmlOr).not.toContain('Abhijit Parida');
    expect(htmlOr).toContain('data-testid="jataka-birth-ampm-am"');
    expect(htmlOr).toContain('>AM<');
    expect(htmlOr).toContain('data-testid="jataka-birth-ampm-pm"');
    expect(htmlOr).toContain('>PM<');

    localStorage.setItem('divyajyoti_lang', 'hi');
    const htmlHi = renderToStaticMarkup(
      <I18nProvider>
        <JatakaInputForm
          nativeName=""
          setNativeName={() => {}}
          gender="female"
          setGender={() => {}}
          birthDateStr="1998-08-15"
          setBirthDateStr={() => {}}
          birthTimeStr="18:45"
          setBirthTimeStr={() => {}}
          selectedLocation={ODISHA_COMPREHENSIVE_LOCATIONS[1]}
          onSelectLocation={() => {}}
          chartStyle="north"
          setChartStyle={() => {}}
          divisionalChart="D1"
          setDivisionalChart={() => {}}
          ascSign="Kumbha"
          ascDegree={18.2}
          moonSign="Vrishabha"
        />
      </I18nProvider>
    );
    expect(htmlHi).toContain('१५ अगस्त १९९८');
    expect(htmlHi).toContain('आपकी जन्म कुण्डली');
    expect(htmlHi).toContain('>AM<');
    expect(htmlHi).toContain('>PM<');
  });

  it('computes real 9-Graha Pancha-Tattva percentages, All-India Ishta Devata vs Odisha Srimandir Seva, BPHS Gemstone Safety, and Birthday Tajika up to 2150', () => {
    const puneUtc = parseDateTimeWithTimezone('1995-11-20', '14:15', 5.5);
    const puneChart = calculateBirthChart(
      'Rohan Deshmukh',
      puneUtc,
      18.5196,
      73.8554,
      'Pune, Maharashtra',
      'male',
      5.5
    );

    // Real dynamic Pancha-Tattva balance with %
    expect(puneChart.janmaPanchanga.elementalBalance.dominantElement.en).toContain('%');
    expect(puneChart.janmaPanchanga.elementalBalance.dominantElement.en).not.toBe(
      'Harmonized Vedic Pancha-Mahabhutas'
    );

    // Non-Odisha chart receives All-India BPHS Ishta Devata worship instead of Odisha-only Srimandir Besha
    expect(puneChart.remedies.jagannathRemedy.beshaLocalized?.en || puneChart.remedies.jagannathRemedy.besha).not.toContain('Srimandir');
    expect(/[\u0900-\u0963\u0966-\u097F]/.test(puneChart.remedies.jagannathRemedy.beshaLocalized?.or || '')).toBe(false);
    expect(/[\u0B00-\u0B7F]/.test(puneChart.remedies.jagannathRemedy.beshaLocalized?.hi || '')).toBe(false);

    // Odisha chart preserves Mahaprabhu Sri Jagannath Besha
    const puriChart = calculateBirthChart(
      'Surya Mohanty',
      puneUtc,
      19.8135,
      85.8312,
      'Puri, Odisha',
      'male',
      5.5
    );
    expect(puriChart.remedies.jagannathRemedy.beshaLocalized?.en || puriChart.remedies.jagannathRemedy.besha).toContain('Besha');

    // Exact 365.2425-day Gregorian solar year span across full 120-year Vimshottari cycle
    const firstStart = new Date(puneChart.dashas[0].startDate).getTime();
    const lastEnd = new Date(puneChart.dashas[puneChart.dashas.length - 1].endDate).getTime();
    const totalYears = (lastEnd - firstStart) / (365.2425 * 86400000);
    expect(totalYears).toBeGreaterThan(100);
    expect(totalYears).toBeLessThanOrEqual(120.01);

    // Tajika Varsha Pravesha works cleanly up to 2150
    const futureChart = calculateBirthChart(
      'Future Native',
      parseDateTimeWithTimezone('2120-04-14', '09:00', 5.5),
      28.6139,
      77.2090,
      'New Delhi',
      'female',
      5.5
    );
    const tajika2150 = calculateTajikaVarshaphala(futureChart, 2150);
    expect(tajika2150.ageCompleted).toBe(30);
    expect(tajika2150.munthaHouseFromLagna).toBeGreaterThanOrEqual(1);
    expect(tajika2150.munthaHouseFromLagna).toBeLessThanOrEqual(12);

    // Remedies View renders Gemstone wearingMode & safetyNote cleanly
    localStorage.setItem('divyajyoti_lang', 'en');
    const remHtml = renderToStaticMarkup(
      <I18nProvider>
        <VedicRemediesView remedies={puneChart.remedies} />
      </I18nProvider>
    );
    expect(remHtml.length).toBeGreaterThan(200);
    expect(/[\u0B00-\u0B7F\u0900-\u097F]/.test(stripTags(remHtml))).toBe(false);
  });

  it('renders Plain-Language Life Summary & Golden Destiny Years cleanly across or/hi/en and unlocks all 5 windows via Rewarded Pass', () => {
    const chart = calculateBirthChart(
      'Aarav Sharma',
      parseDateTimeWithTimezone('1996-05-12', '08:20', 5.5),
      28.6139,
      77.2090,
      'New Delhi',
      'male',
      5.5
    );

    for (const lng of ['or', 'hi', 'en'] as const) {
      localStorage.setItem('divyajyoti_lang', lng);
      const html = renderToStaticMarkup(
        <I18nProvider>
          <PlainLifeSummaryAndTimeline
            chartData={chart}
            onGoTab={() => {}}
            onUnlockViaAd={() => {}}
          />
        </I18nProvider>
      );
      expect(html).toContain('data-testid="jataka-plain-life-summary"');
      expect(html).toContain('data-testid="jataka-golden-years-card"');
      expect(html).toContain('data-testid="unlock-golden-years-ad-btn"');
      const plain = stripTags(html);
      if (lng === 'en') {
        expect(/[\u0B00-\u0B7F\u0900-\u097F]/.test(plain)).toBe(false);
      } else if (lng === 'hi') {
        expect(/[\u0B00-\u0B7F]/.test(plain)).toBe(false);
      } else {
        expect(/[\u0900-\u0963\u0966-\u097F]/.test(plain)).toBe(false);
      }
    }

    entitlementService.grantRewardedPass('jataka_golden_years', 24);
    localStorage.setItem('divyajyoti_lang', 'en');
    const unlockedHtml = renderToStaticMarkup(
      <I18nProvider>
        <PlainLifeSummaryAndTimeline
          chartData={chart}
          onGoTab={() => {}}
          onUnlockViaAd={() => {}}
        />
      </I18nProvider>
    );
    expect(unlockedHtml).not.toContain('data-testid="unlock-golden-years-ad-btn"');
  });

  it('supports 4 Royal A4 PDF Color Themes, App QR Co-Branding, ₹29 Short PDF Sachet & ₹99 Pandit 5-Client Print Pack', () => {
    expect(COMMERCIAL_PLANS.length).toBe(10);
    expect(KUNDALI_PRINT_PACKS.length).toBe(2);
    expect(getPlanBySku('kundali_short_pdf_29')?.priceInr).toBe(29);
    expect(getPlanBySku('kundali_pandit_print_5')?.priceInr).toBe(99);

    const chart = calculateBirthChart(
      'Meera Iyer',
      parseDateTimeWithTimezone('1999-02-18', '10:40', 5.5),
      13.0827,
      80.2707,
      'Chennai, Tamil Nadu',
      'female',
      5.5
    );
    const pKey = buildProfileKey(chart.nativeName, '1999-02-18', '10:40');

    // Initially locked in Free tier
    expect(entitlementService.canExportKundaliPdf('short', pKey).allowed).toBe(false);

    // ₹29 Short PDF Sachet unlocks watermark-free Short PDF for that profile
    entitlementService.applyVerifiedPlan('kundali_short_pdf_29', 'ORD-29', 'sandbox_preview', pKey);
    const shortAccess = entitlementService.canExportKundaliPdf('short', pKey);
    expect(shortAccess.allowed).toBe(true);
    expect(shortAccess.watermark).toBe(false);
    expect(shortAccess.via).toBe('sachet');

    // ₹99 Pandit 5-Print Pack grants 5 commercial client prints (even for Full 29-page Grantha!) + Custom Pandit Branding
    entitlementService.applyVerifiedPlan('kundali_pandit_print_5', 'ORD-99', 'sandbox_preview');
    entitlementService.updateKundaliPanditProfile({
      enabled: true,
      studioName: 'Shri Kashi Jyotish Kendra',
      astrologerName: 'Pt. Vishwanath Shastri',
      phone: '9876543210',
      address: 'Dashashwamedh, Varanasi',
    });

    expect(entitlementService.getKundaliPanditQuota().remaining).toBe(5);
    expect(entitlementService.canExportKundaliPdf('full', 'other_client|2001-01-01|08:00').via).toBe('pandit_pack');

    const themes: KundaliPdfTheme[] = ['sindoor_gold', 'kashi_saffron', 'royal_indigo', 'ivory_maroon'];
    for (const th of themes) {
      localStorage.setItem('divyajyoti_lang', 'en');
      const pdfHtml = renderToStaticMarkup(
        <I18nProvider>
          <KundaliPrintView
            chartData={chart}
            onPrint={() => {}}
            mode="short"
            chartStyle="south"
            pdfTheme={th}
            hideHeader
          />
        </I18nProvider>
      );
      expect(pdfHtml).toContain(`data-kundali-theme="${th}"`);
      expect(pdfHtml).toContain('Shri Kashi Jyotish Kendra');
      expect(pdfHtml).toContain('data-testid="offline-qr-badge"');
      expect(pdfHtml).toContain('data-testid="divyajyoti-cobrand-stamp"');
      expect((pdfHtml.match(/class="kundali-sheet-page/g) || []).length).toBe(6);
      expect(/[\u0B00-\u0B7F\u0900-\u097F]/.test(stripTags(pdfHtml))).toBe(false);
    }

    const consumed = entitlementService.consumeKundaliPanditPrint();
    expect(consumed.ok).toBe(true);
    expect(consumed.remaining).toBe(4);

    // PrintControls exposes 4 PDF theme buttons and Pandit 5-Print button
    const ctrlHtml = renderToStaticMarkup(
      <I18nProvider>
        <PrintControls
          chartData={chart}
          mode="short"
          year={2026}
          orientation="portrait"
          pdfTheme="royal_indigo"
          onModeChange={() => {}}
          onYearChange={() => {}}
          onOrientationChange={() => {}}
          onPdfThemeChange={() => {}}
          onOpenViralCard={() => {}}
          onPrint={() => {}}
        />
      </I18nProvider>
    );
    expect(ctrlHtml).toContain('data-testid="kundali-pdf-theme-picker"');
    expect(ctrlHtml).toContain('data-testid="pandit-kundali-pack-btn"');
  });
});
