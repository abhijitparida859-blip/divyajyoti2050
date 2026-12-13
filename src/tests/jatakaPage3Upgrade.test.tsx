import React from 'react';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { I18nProvider } from '../localization/i18n';
import hiDict from '../localization/hi.json';
import { calculateBirthChart, parseDateTimeWithTimezone } from '../core/jataka/kundali_engine';
import { getDashaPhala } from '../core/jataka/yearly_forecast_engine';
import {
  triggerNativeOrBrowserPrint,
  savePdfBlob,
  sharePdfBlob,
  savePosterImage,
  sharePosterImage,
} from '../core/share/mobilePosterShare';
import { KundaliCharts } from '../components/jataka/KundaliCharts';
import { NavagrahaTable } from '../components/jataka/NavagrahaTable';
import { GocharaTransitView } from '../components/jataka/GocharaTransitView';
import { VedicRemediesView } from '../components/jataka/VedicRemediesView';
import { YogasAndPredictions } from '../components/jataka/YogasAndPredictions';
import { KundaliPrintView } from '../components/jataka/KundaliPrintView';
import { PrintControls } from '../components/jataka/PrintControls';
import { YearlyForecastView } from '../components/jataka/YearlyForecastView';
import { KundaliOverviewDashboard } from '../components/jataka/KundaliOverviewDashboard';
import { JatakaInputForm } from '../components/jataka/JatakaInputForm';
import { ShodashavargaSelector } from '../components/jataka/ShodashavargaSelector';
import { NakshatraSacredView } from '../components/jataka/NakshatraSacredView';
import { ODISHA_COMPREHENSIVE_LOCATIONS } from '../core/jataka/odisha_geography_db';
import { buildProfileKey, entitlementService } from '../core/commerce/entitlementService';
import {
  anyIndicToDevanagari,
  cleanAndConvertSpokenName,
  devanagariToEnglish,
} from '../localization/nameTransliteration';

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

describe('Page 3 (#jataka / Janma Kundali) 18-Item Production & Mobile Upgrade Audit', () => {
  beforeEach(() => {
    installMemoryStorage();
    entitlementService.resetSandboxState();
  });

  afterEach(() => {
    delete (globalThis as unknown as { window?: unknown }).window;
    vi.restoreAllMocks();
  });

  it('Item #1: hardens empty, partial, and out-of-range DOB/TOB without ever crashing or returning NaN', () => {
    const emptyDate = parseDateTimeWithTimezone('', '06:30', 5.5);
    expect(Number.isNaN(emptyDate.getTime())).toBe(false);

    const weirdDate = parseDateTimeWithTimezone('0001-11-20', '25:99', 5.5);
    expect(Number.isNaN(weirdDate.getTime())).toBe(false);
    expect(weirdDate.getUTCFullYear()).toBeGreaterThanOrEqual(1900);
    expect(weirdDate.getUTCFullYear()).toBeLessThanOrEqual(2150);

    const chart = calculateBirthChart(
      'Edge Case Native',
      new Date('invalid-date'),
      Number.NaN,
      Number.NaN,
      'Jaipur, Rajasthan',
      'male',
      Number.NaN
    );
    expect(chart.ascendantSign).toBeTruthy();
    expect(chart.planets.Chandra.nakshatra).toBeTruthy();
    expect(chart.dashas.length).toBeGreaterThan(0);
  });

  it('Items #2, #3, #4, #5, #7, #18: routes Print, PDF, and PNG through Android WebView bridges and removes Kalia branding from ICS', async () => {
    const printCurrentPage = vi.fn();
    const savePdfToDownloads = vi.fn(() => true);
    const sharePdfFile = vi.fn(() => true);
    const savePngToGallery = vi.fn(() => true);
    const sharePngImage = vi.fn(() => true);

    (globalThis as unknown as { window: Record<string, unknown> }).window = {
      AndroidPrintBridge: { printCurrentPage },
      AndroidShareBridge: {
        savePdfToDownloads,
        sharePdfFile,
        savePngToGallery,
        sharePngImage,
      },
    };

    const fallbackPrint = vi.fn();
    triggerNativeOrBrowserPrint('DivyaJyoti_Kundali', fallbackPrint);
    expect(printCurrentPage).toHaveBeenCalledWith('DivyaJyoti_Kundali');
    expect(fallbackPrint).not.toHaveBeenCalled();

    const pdfBlob = new Blob(['%PDF-1.4 test'], { type: 'application/pdf' });
    const saveRes = await savePdfBlob(pdfBlob, 'kundali.pdf');
    expect(saveRes).toBe('native_android');
    expect(savePdfToDownloads).toHaveBeenCalledTimes(1);

    const shareRes = await sharePdfBlob({
      blob: pdfBlob,
      fileName: 'kundali.pdf',
      title: 'Kundali',
      caption: 'My Kundali',
    });
    expect(shareRes).toBe('native_android');
    expect(sharePdfFile).toHaveBeenCalledTimes(1);

    const pngSave = await savePosterImage('data:image/png;base64,AAAA', 'card.png');
    expect(pngSave).toBe('native_android');
    expect(savePngToGallery).toHaveBeenCalledWith('AAAA', 'card.png');

    const pngShare = await sharePosterImage({
      dataUrl: 'data:image/png;base64,BBBB',
      fileName: 'card.png',
      title: 'Card',
      caption: 'Caption',
    });
    expect(pngShare).toBe('native_android');
    expect(sharePngImage).toHaveBeenCalledWith('BBBB', 'card.png', 'Caption');

    // Verify setup_android.cjs exposes the native Java bridge methods
    const setupAndroidSrc = fs.readFileSync(path.resolve(process.cwd(), 'setup_android.cjs'), 'utf8');
    expect(setupAndroidSrc).toContain('printCurrentPage');
    expect(setupAndroidSrc).toContain('triggerPrint');
    expect(setupAndroidSrc).toContain('savePdfToDownloads');
    expect(setupAndroidSrc).toContain('sharePdfFile');
    expect(setupAndroidSrc).toContain('insertPdfIntoDownloads');

    // Verify daily_horoscope_service.ts has no legacy Kalia Panjika ICS PRODID
    const dailySvcSrc = fs.readFileSync(
      path.resolve(process.cwd(), 'src/core/jataka/daily_horoscope_service.ts'),
      'utf8'
    );
    expect(dailySvcSrc).not.toContain('Kalia Panjika');
  });

  it('Items #6 & #8: prevents Odisha/Jagannath leaks for neighboring states & Jaipur while preserving authentic Puri seva', () => {
    const nonOdishaCities = [
      { name: 'Raipur, Chhattisgarh', lat: 21.2514, lon: 81.6296 },
      { name: 'Srikakulam, Andhra Pradesh', lat: 18.2949, lon: 83.8938 },
      { name: 'Kharagpur, West Bengal', lat: 22.346, lon: 87.232 },
      { name: 'Jaipur, Rajasthan', lat: 26.9124, lon: 75.7873 },
    ];

    const birthUtc = parseDateTimeWithTimezone('1995-11-20', '08:15', 5.5);

    for (const city of nonOdishaCities) {
      const chart = calculateBirthChart(
        'Aarav Sharma',
        birthUtc,
        city.lat,
        city.lon,
        city.name,
        'male',
        5.5
      );

      const jr = chart.remedies.jagannathRemedy;
      const remedyValues = [
        jr.besha,
        jr.stotra,
        jr.prasad,
        ...Object.values(jr.beshaLocalized || {}),
        ...Object.values(jr.stotraLocalized || {}),
        ...Object.values(jr.prasadLocalized || {}),
        ...Object.values(jr.guidance || {}),
      ].join(' ');
      expect(remedyValues).not.toMatch(/Jagannath|Srimandir|Mahaprasad|Besha|ଶ୍ରୀଜଗନ୍ନାଥ|ଜଗନ୍ନାଥ|जगन्नाथ/i);
      expect(chart.predictions.spirituality.or).not.toMatch(/ଶ୍ରୀଜଗନ୍ନାଥ|ଜଗନ୍ନାଥ/);
      expect(chart.predictions.spirituality.hi).not.toMatch(/जगन्नाथ/);
      expect(chart.predictions.spirituality.en).not.toMatch(/Jagannath/i);

      for (const lng of ['en', 'hi', 'or'] as const) {
        localStorage.setItem('divyajyoti_lang', lng);
        const remHtml = renderToStaticMarkup(
          <I18nProvider>
            <VedicRemediesView remedies={chart.remedies} onNavigate={() => {}} />
          </I18nProvider>
        );
        expect(remHtml).not.toMatch(/Jagannath|Srimandir|Mahaprasad|Besha|ଶ୍ରୀଜଗନ୍ନାଥ|ଜଗନ୍ନାଥ|जगन्नाथ/i);
        expect(remHtml).toContain('data-testid="remedy-open-mala-btn"');
      }
    }

    // Verify Guru Dasha Phala is universal Pan-India (not Jagannath-hardcoded)
    const guruDasha = getDashaPhala('Guru');
    expect(JSON.stringify(guruDasha)).not.toMatch(/Jagannath|ଜଗନ୍ନାଥ|जगन्नाथ/i);

    // Verify Short PDF for Jaipur has zero Jagannath/Srimandir leaks
    localStorage.setItem('divyajyoti_lang', 'hi');
    const jaipurChart = calculateBirthChart(
      'Aarav Sharma',
      birthUtc,
      26.9124,
      75.7873,
      'Jaipur, Rajasthan',
      'male',
      5.5
    );
    const pdfHtml = renderToStaticMarkup(
      <I18nProvider>
        <KundaliPrintView
          chartData={jaipurChart}
          onPrint={() => {}}
          mode="short"
          chartStyle="north"
          orientation="portrait"
          pdfTheme="sindoor_gold"
        />
      </I18nProvider>
    );
    expect(pdfHtml).not.toMatch(/Jagannath|Srimandir|Mahaprasad|Besha|जगन्नाथ/i);

    // Verify authentic Odisha (Puri) still retains Sri Jagannath seva
    const puriChart = calculateBirthChart(
      'Subham Mohanty',
      birthUtc,
      19.8135,
      85.8312,
      'Puri, Odisha',
      'male',
      5.5
    );
    expect(JSON.stringify(puriChart.remedies.jagannathRemedy)).toMatch(/Jagannath|ଶ୍ରୀଜଗନ୍ନାଥ|जगन्नाथ/i);
  });

  it('Items #9, #10, #11, #12, #14, #15, #17: verifies YearlyForecast localization, North Indian SVG, Mobile Cards, 2D Overview, Collapsible Form, D24 pill, Hindi Ayanamsa & Cross-Page links', () => {
    expect(hiDict.lahiri_ayanamsa).toBe('लाहिरी अयनांश');

    const chart = calculateBirthChart(
      'Riya Verma',
      parseDateTimeWithTimezone('1995-11-20', '08:15', 5.5),
      26.9124,
      75.7873,
      'Jaipur, Rajasthan',
      'female',
      5.5
    );

    // Hindi UI checks
    localStorage.setItem('divyajyoti_lang', 'hi');

    const northSvgHi = renderToStaticMarkup(
      <I18nProvider>
        <KundaliCharts
          chartStyle="north"
          houses={chart.houses}
          vargaCode="D1"
          planetsRecord={chart.planets}
          ascendantDegree={chart.ascendantDegree}
        />
      </I18nProvider>
    );
    expect(northSvgHi).toContain('रा');
    expect(northSvgHi).not.toMatch(/• R\d/);

    const navHtmlHi = renderToStaticMarkup(
      <I18nProvider>
        <NavagrahaTable
          planets={chart.planets}
          kpSystem={chart.kpSystem}
          jaimini={chart.jaimini}
          vimsopakaBala={chart.vimsopakaBala}
        />
      </I18nProvider>
    );
    expect(navHtmlHi).toContain('data-testid="navagraha-mobile-cards"');
    expect(navHtmlHi).toContain('आ.का.');
    expect(navHtmlHi).toContain('भाव');

    const gocharaHtmlHi = renderToStaticMarkup(
      <I18nProvider>
        <GocharaTransitView gochara={chart.gochara} />
      </I18nProvider>
    );
    expect(gocharaHtmlHi).toContain('data-testid="gochara-mobile-cards"');

    const yogasHtmlHi = renderToStaticMarkup(
      <I18nProvider>
        <YogasAndPredictions
          viewType="yogas"
          yogas={chart.yogas}
          predictions={chart.predictions}
          kalaSarpa={chart.kalaSarpa}
          manglik={chart.manglik}
          sadeSati={chart.gochara.sadeSati}
          onNavigate={() => {}}
        />
      </I18nProvider>
    );
    expect(yogasHtmlHi).toContain('data-testid="manglik-open-milan-btn"');

    const overviewHtmlHi = renderToStaticMarkup(
      <I18nProvider>
        <KundaliOverviewDashboard
          chartData={chart}
          onGo={() => {}}
          activeHouses={chart.houses}
          selectedVarga="D1"
          chartStyle="north"
          onNavigate={() => {}}
        />
      </I18nProvider>
    );
    expect(overviewHtmlHi).toContain('data-testid="overview-2d-kundali-chart"');
    expect(overviewHtmlHi).toContain('data-testid="overview-mode-3d-btn"');
    expect(overviewHtmlHi).toContain('data-testid="jataka-ecosystem-bridges"');
    // Milan left the bottom bar, so the Kundali page has one large button for it
    expect((overviewHtmlHi.match(/data-testid="kundali-milan-btn"/g) || []).length).toBe(1);

    const formHtmlHi = renderToStaticMarkup(
      <I18nProvider>
        <JatakaInputForm
          nativeName="Riya Verma"
          setNativeName={() => {}}
          gender="female"
          setGender={() => {}}
          birthDateStr="1995-11-20"
          setBirthDateStr={() => {}}
          birthTimeStr="08:15"
          setBirthTimeStr={() => {}}
          selectedLocation={ODISHA_COMPREHENSIVE_LOCATIONS[0]}
          onSelectLocation={() => {}}
          chartStyle="north"
          setChartStyle={() => {}}
          divisionalChart="D1"
          setDivisionalChart={() => {}}
          ascSign={chart.ascendantSign}
          ascDegree={chart.ascendantDegree}
          moonSign={chart.planets.Chandra.sign}
        />
      </I18nProvider>
    );
    expect(formHtmlHi).toContain('data-testid="jataka-mobile-edit-toggle"');
    // Compact segmented toggle buttons intentionally use crisp unclipped AM/PM while Prahar/Solar readouts stay localized
    expect(formHtmlHi).toContain('data-testid="jataka-birth-ampm-am"');
    expect(formHtmlHi).toContain('data-testid="jataka-birth-ampm-pm"');
    expect(formHtmlHi).toContain('>AM<');
    expect(formHtmlHi).toContain('>PM<');
    expect(formHtmlHi).toContain('प्रातः / पूर्वाह्न');
    expect(formHtmlHi).not.toContain('Morning (AM)');
    expect(formHtmlHi).not.toContain('Afternoon (PM)');

    const vargaHtmlHi = renderToStaticMarkup(
      <I18nProvider>
        <ShodashavargaSelector selectedVarga="D24" onSelectVarga={() => {}} />
      </I18nProvider>
    );
    expect(vargaHtmlHi).toContain('D24');
    // Stripped parenthetical suffix so D24 pill doesn't clip mid-word
    expect(vargaHtmlHi).not.toContain('चतुर्विंशांश (शिक्षा)');

    const printCtrlHtmlHi = renderToStaticMarkup(
      <I18nProvider>
        <PrintControls
          chartData={chart}
          mode="short"
          year={2026}
          orientation="portrait"
          pdfTheme="sindoor_gold"
          onModeChange={() => {}}
          onYearChange={() => {}}
          onOrientationChange={() => {}}
          onPdfThemeChange={() => {}}
          onPrint={() => {}}
        />
      </I18nProvider>
    );
    expect(printCtrlHtmlHi).not.toContain('29-page');
    expect(printCtrlHtmlHi).not.toContain('२९-पृष्ठ');

    const yearlyHtmlHi = renderToStaticMarkup(
      <I18nProvider>
        <YearlyForecastView chartData={chart} />
      </I18nProvider>
    );
    // Localized Hindi months present, no English month leak inside Hindi view
    expect(yearlyHtmlHi).not.toMatch(/\b(January|February|March|April|May|June|July|August|September|October|November|December)\b/);

    // Odia North Indian H1 check
    localStorage.setItem('divyajyoti_lang', 'or');
    const northSvgOr = renderToStaticMarkup(
      <I18nProvider>
        <KundaliCharts
          chartStyle="north"
          houses={chart.houses}
          vargaCode="D1"
          planetsRecord={chart.planets}
          ascendantDegree={chart.ascendantDegree}
        />
      </I18nProvider>
    );
    expect(northSvgOr).toContain('ରା');
  });

  it('New Feature #1: supports exact 1-second birth time (e.g. 12:30:56 AM -> 00:30:56) across astronomy engine, UI picker, and A4 PDF', () => {
    const t0 = parseDateTimeWithTimezone('1995-11-20', '00:30:00', 5.5);
    const t56 = parseDateTimeWithTimezone('1995-11-20', '00:30:56', 5.5);
    expect(t56.getTime() - t0.getTime()).toBe(56 * 1000);
    expect(buildProfileKey('Aarav', '1995-11-20', '06:30:00')).toBe(
      buildProfileKey('Aarav', '1995-11-20', '06:30')
    );

    const chart56 = calculateBirthChart(
      'Aarav Sharma',
      t56,
      26.9124,
      75.7873,
      'Jaipur, Rajasthan',
      'male',
      5.5
    );
    expect(chart56.dateTime).toContain('T00:30:56+05:30');

    localStorage.setItem('divyajyoti_lang', 'hi');
    const formHtml = renderToStaticMarkup(
      <I18nProvider>
        <JatakaInputForm
          nativeName="आरव शर्मा"
          setNativeName={() => {}}
          gender="male"
          setGender={() => {}}
          birthDateStr="1995-11-20"
          setBirthDateStr={() => {}}
          birthTimeStr="00:30:56"
          setBirthTimeStr={() => {}}
          selectedLocation={ODISHA_COMPREHENSIVE_LOCATIONS[0]}
          onSelectLocation={() => {}}
          chartStyle="north"
          setChartStyle={() => {}}
          divisionalChart="D1"
          setDivisionalChart={() => {}}
          ascSign={chart56.ascendantSign}
          ascDegree={chart56.ascendantDegree}
          moonSign={chart56.planets.Chandra.sign}
        />
      </I18nProvider>
    );
    expect(formHtml).toContain('data-testid="jataka-birth-hour-select"');
    expect(formHtml).toContain('data-testid="jataka-birth-minute-select"');
    expect(formHtml).toContain('data-testid="jataka-birth-second-select"');
    expect(formHtml).toContain('१२:३०:५६');

    const pdfHtml = renderToStaticMarkup(
      <I18nProvider>
        <KundaliPrintView
          chartData={chart56}
          onPrint={() => {}}
          mode="short"
          chartStyle="north"
          orientation="portrait"
          pdfTheme="sindoor_gold"
        />
      </I18nProvider>
    );
    expect(pdfHtml).toContain('१२:३०:५६ पूर्वाह्न');
  });

  it('New Feature #2: ₹0 multilingual voice & script auto-detection converts any spoken/typed name into the active App Language', () => {
    // App in Hindi ('hi'): English, Odia, Bengali, and spoken wrapper phrases -> pure Hindi Devanagari
    expect(cleanAndConvertSpokenName('My name is Rahul Sharma', 'hi')).toBe('राहुल शर्मा');
    expect(cleanAndConvertSpokenName('ମୋ ନାମ ଅଭିଜିତ୍ ପରିଡ଼ା ଅଟେ', 'hi')).toBe('अभिजीत परिडा');
    expect(cleanAndConvertSpokenName('ରୋହନ', 'hi')).toBe('रोहन');
    const fromBengaliHi = cleanAndConvertSpokenName('আমার নাম অভিজিৎ', 'hi');
    expect(/[\u0900-\u097F]/.test(fromBengaliHi)).toBe(true);
    expect(/[\u0980-\u09FF]/.test(fromBengaliHi)).toBe(false);

    // App in Odia ('or'): Hindi & English -> pure Odia script
    expect(cleanAndConvertSpokenName('मेरा नाम राहुल शर्मा है', 'or')).toBe('ରାହୁଲ ଶର୍ମା');
    const fromEnOr = cleanAndConvertSpokenName('Aarav Verma', 'or');
    expect(/[\u0B00-\u0B7F]/.test(fromEnOr)).toBe(true);
    expect(/[a-zA-Z]/.test(fromEnOr)).toBe(false);

    // App in English ('en'): Hindi & Odia -> pure Title-Case English (zero Indic script leak)
    expect(cleanAndConvertSpokenName('मेरा नाम राहुल शर्मा है', 'en')).toBe('Rahul Sharma');
    expect(devanagariToEnglish('रोहन')).toBe('Rohan');
    expect(anyIndicToDevanagari('ରୋହନ')).toBe('रोहन');

    // Verify Android APK setup exposes RECORD_AUDIO + PermissionRequest for WebView voice mic
    const setupAndroidSrc = fs.readFileSync(path.resolve(process.cwd(), 'setup_android.cjs'), 'utf8');
    expect(setupAndroidSrc).toContain('android.permission.RECORD_AUDIO');
    expect(setupAndroidSrc).toContain('RESOURCE_AUDIO_CAPTURE');
  });

  it('New Feature #3 & Second-Pass Fixes: renders native portrait photo on Form, Overview, A4 PDF, and preserves photo + seconds in Vault cross-tab sync', () => {
    const samplePhoto = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/';
    const chart = calculateBirthChart(
      'Riya Verma',
      parseDateTimeWithTimezone('1995-11-20', '12:30:56', 5.5),
      26.9124,
      75.7873,
      'Jaipur, Rajasthan',
      'female',
      5.5
    );
    chart.photoDataUrl = samplePhoto;

    localStorage.setItem('divyajyoti_lang', 'hi');

    const formHtml = renderToStaticMarkup(
      <I18nProvider>
        <JatakaInputForm
          nativeName="रिया वर्मा"
          setNativeName={() => {}}
          nativePhotoUrl={samplePhoto}
          setNativePhotoUrl={() => {}}
          gender="female"
          setGender={() => {}}
          birthDateStr="1995-11-20"
          setBirthDateStr={() => {}}
          birthTimeStr="12:30:56"
          setBirthTimeStr={() => {}}
          selectedLocation={ODISHA_COMPREHENSIVE_LOCATIONS[0]}
          onSelectLocation={() => {}}
          chartStyle="north"
          setChartStyle={() => {}}
          divisionalChart="D1"
          setDivisionalChart={() => {}}
          ascSign={chart.ascendantSign}
          ascDegree={chart.ascendantDegree}
          moonSign={chart.planets.Chandra.sign}
        />
      </I18nProvider>
    );
    expect(formHtml).toContain('data-testid="jataka-medallion-native-photo"');
    expect(formHtml).toContain('data-testid="jataka-photo-upload-btn"');
    expect(formHtml).toContain('data-testid="jataka-photo-remove-btn"');
    expect(formHtml).toContain('data-testid="jataka-voice-name-btn"');

    const overviewHtml = renderToStaticMarkup(
      <I18nProvider>
        <KundaliOverviewDashboard
          chartData={chart}
          onGo={() => {}}
          activeHouses={chart.houses}
          selectedVarga="D1"
          chartStyle="north"
        />
      </I18nProvider>
    );
    expect(overviewHtml).toContain('data-testid="overview-native-photo"');

    const pdfHtml = renderToStaticMarkup(
      <I18nProvider>
        <KundaliPrintView
          chartData={chart}
          onPrint={() => {}}
          mode="short"
          chartStyle="north"
          orientation="portrait"
          pdfTheme="sindoor_gold"
        />
      </I18nProvider>
    );
    expect(pdfHtml).toContain('data-testid="kundali-print-native-photo"');
    expect(pdfHtml).toContain('divyajyoti-logo.jpg');

    // NakshatraSacredView hides Latin botanical name in Hindi/Odia
    const nakHtmlHi = renderToStaticMarkup(
      <I18nProvider>
        <NakshatraSacredView nakshatraSacred={chart.nakshatraSacred} />
      </I18nProvider>
    );
    expect(nakHtmlHi).not.toContain(chart.nakshatraSacred.sacredTree.botanicalName);

    // Vault cross-tab queue preserves photoDataUrl and HH:MM:SS tob when KundaliRenderer mounts after tab switch
    const saved = entitlementService.saveVaultProfile({
      nativeName: 'Riya Verma',
      dob: '1995-11-20',
      tob: '12:30:56',
      gender: 'female',
      locId: 'in_jaipur',
      locName: 'Jaipur, Rajasthan',
      lat: 26.9124,
      lon: 75.7873,
      tz: 5.5,
      photoDataUrl: samplePhoto,
    });
    expect(saved.ok).toBe(true);
    expect(saved.profile?.photoDataUrl).toBe(samplePhoto);

    entitlementService.loadVaultProfileInJataka(saved.profile!);
    const consumed = entitlementService.consumePendingVaultProfile();
    expect(consumed?.nativeName).toBe('Riya Verma');
    expect(consumed?.tob).toBe('12:30:56');
    expect(consumed?.photoDataUrl).toBe(samplePhoto);
    expect(entitlementService.consumePendingVaultProfile()).toBeNull();
  });

  it('Prevents mount-time scrollIntoView vertical page hijacking in KundaliRenderer, NavigationBar & Cosmos and resets scroll to top on tab switch', async () => {
    const fs = await import('node:fs');
    const path = await import('node:path');
    const kundaliSrc = fs.readFileSync(path.resolve(__dirname, '../components/jataka/KundaliRenderer.tsx'), 'utf8');
    const navSrc = fs.readFileSync(path.resolve(__dirname, '../components/layout/NavigationBar.tsx'), 'utf8');
    const cosmosSrc = fs.readFileSync(path.resolve(__dirname, '../components/3d/CosmicOrbChart3D.tsx'), 'utf8');
    const appSrc = fs.readFileSync(path.resolve(__dirname, '../App.tsx'), 'utf8');

    expect(kundaliSrc).not.toContain('scrollIntoView');
    expect(navSrc).not.toContain('scrollIntoView');
    expect(cosmosSrc).not.toContain('scrollIntoView');
    expect(appSrc).toContain('TabScrollReset');
    expect(appSrc).toContain("scrollRestoration = 'manual'");
  });
});
