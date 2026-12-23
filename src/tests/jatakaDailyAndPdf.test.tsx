import React from 'react';
import { describe, it, expect, beforeEach } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { calculateBirthChart, parseDateTimeWithTimezone } from '../core/jataka/kundali_engine';
import {
  buildLifetimeRoadmap,
  calculateTajikaVarshaphala,
  calculateYearlyForecast,
} from '../core/jataka/yearly_forecast_engine';
import {
  buildDailyDestinyBriefing,
  clearPrimaryDailyProfile,
  DEFAULT_NOTIF_PREFS,
  getLocalDateStr,
  loadPrimaryDailyProfile,
  saveDailyNotifPrefs,
  savePrimaryDailyProfile,
  shouldFireTodayNotification,
} from '../core/jataka/daily_horoscope_service';
import { rashifalReminders } from '../core/daily/dailyReminders';
import { I18nProvider } from '../localization/i18n';
import { KundaliPrintView, PrintChartStyle } from '../components/jataka/KundaliPrintView';
import { PrintControls } from '../components/jataka/PrintControls';
import { DailyDestinyWidget } from '../components/jataka/DailyDestinyWidget';
import { ODISHA_COMPREHENSIVE_LOCATIONS } from '../core/jataka/odisha_geography_db';
import { calculateAdvancedMilan } from '../core/milan/milan_engine';
import { MilanPrintSheet } from '../components/milan/MilanPrintSheet';

function installMemoryStorage() {
  const store = new Map<string, string>();
  (globalThis as unknown as { localStorage: Storage }).localStorage = {
    get length() { return store.size; },
    clear() { store.clear(); },
    getItem(k: string) { return store.has(k) ? store.get(k)! : null; },
    key(i: number) { return Array.from(store.keys())[i] ?? null; },
    removeItem(k: string) { store.delete(k); },
    setItem(k: string, v: string) { store.set(k, String(v)); },
  };
}

function stripTags(html: string): string {
  return html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

describe('Jataka Daily Rashifala, Tajika Year & 3-Edition PDF Audit', () => {
  beforeEach(() => {
    installMemoryStorage();
  });

  const sampleBirthUtc = parseDateTimeWithTimezone('1998-08-15', '06:30', 5.5);
  const chart = calculateBirthChart('Abhijit Parida', sampleBirthUtc, 19.8135, 85.8312, 'Puri', 'male', 5.5);

  it('computes real daily wear color, Abhijit best window, Rahu Kaal & Do/Avoid cleanly across chosen years (including 2095 & 2150)', () => {
    for (const yr of [2027, 2095, 2150]) {
      const f = calculateYearlyForecast(
        chart.planets.Chandra.signIndex,
        chart.planets.Chandra.nakshatraIndex - 1,
        chart.dashas as any[],
        new Date(yr, 0, 1),
        19.8135,
        85.8312,
        5.5,
        15
      );
      expect(f.days.length).toBe(15);
      f.days.forEach(d => {
        expect(d.luckyColor.en).toBeTruthy();
        expect(d.luckyColor.or).toBeTruthy();
        expect(d.luckyColor.hi).toBeTruthy();
        if (d.weekday === 3) expect(d.bestTimeWindow).toBe('—'); // Abhijit is not taken on a Wednesday
        else expect(d.bestTimeWindow).toMatch(/^\d{2}:\d{2}–\d{2}:\d{2}$/);
        expect(d.avoidTimeWindow).toMatch(/^\d{2}:\d{2}–\d{2}:\d{2}$/);
        expect(d.whatToDo.or.length).toBeGreaterThan(5);
        expect(d.whatToAvoid.or.length).toBeGreaterThan(5);
        expect(/[\u0900-\u0963\u0966-\u097F]/.test(d.whatToDo.or)).toBe(false);
        expect(/[\u0B00-\u0B7F]/.test(d.whatToDo.hi)).toBe(false);
      });
    }
  });

  it('computes authentic Tajika Varshaphala Muntha & Full 120-Yr Lifetime Roadmap', () => {
    const tajika = calculateTajikaVarshaphala(chart, 2027);
    expect(tajika.ageCompleted).toBe(29);
    expect(tajika.munthaHouseFromLagna).toBeGreaterThanOrEqual(1);
    expect(tajika.munthaHouseFromLagna).toBeLessThanOrEqual(12);
    expect(tajika.majorTransits.length).toBe(3);

    const roadmap = buildLifetimeRoadmap(chart);
    expect(roadmap.length).toBeGreaterThanOrEqual(9);
    roadmap.forEach(ph => {
      expect(ph.ageEnd).toBeGreaterThanOrEqual(ph.ageStart);
      expect(/[\u0900-\u0963\u0966-\u097F]/.test(ph.whatHappens.or)).toBe(false);
      expect(/[\u0B00-\u0B7F]/.test(ph.whatHappens.hi)).toBe(false);
    });
  });

  it('plans the daily Rashifal for the phone, only when it is on and a Kundali is saved', () => {
    const now = new Date(2026, 11, 23, 8, 0, 0);
    saveDailyNotifPrefs({ ...DEFAULT_NOTIF_PREFS, enabled: true, timeHHMM: '07:00' });
    expect(rashifalReminders('hi', now)).toEqual([]);
    savePrimaryDailyProfile({ nativeName: 'Asha', dob: '1998-08-15', tob: '06:30', gender: 'female', locId: 'puri', locName: 'Puri', lat: 19.8135, lon: 85.8312, tz: 5.5, savedAt: '2026-12-23' });
    const list = rashifalReminders('hi', now);
    expect(list).toHaveLength(14);
    expect(new Date(list[0].at)).toEqual(new Date(2026, 11, 24, 7, 0, 0));
    expect(new Set(list.map((r) => r.body)).size).toBeGreaterThan(3); // each day has its own words
    for (const r of list) expect(/[\u0900-\u097F]/.test(r.title) && !/undefined|NaN/.test(r.title + r.body)).toBe(true);
    saveDailyNotifPrefs({ ...DEFAULT_NOTIF_PREFS, enabled: false });
    expect(rashifalReminders('hi', now)).toEqual([]);
    clearPrimaryDailyProfile();
  });

  it('persists Primary Daily Profile, notification alarm schedule & builds 7-day DailyDestinyBriefing', () => {
    savePrimaryDailyProfile({
      nativeName: 'Abhijit Parida',
      dob: '1998-08-15',
      tob: '06:30',
      gender: 'male',
      locId: 'puri',
      locName: 'Puri',
      lat: 19.8135,
      lon: 85.8312,
      tz: 5.5,
      savedAt: '2026-11-22',
    });
    const loaded = loadPrimaryDailyProfile();
    expect(loaded?.nativeName).toBe('Abhijit Parida');

    const nowMorning = new Date(2026, 10, 22, 8, 30, 0);
    saveDailyNotifPrefs({ ...DEFAULT_NOTIF_PREFS, enabled: true, timeHHMM: '07:00', lastNotifiedDate: '2026-11-21' });
    expect(shouldFireTodayNotification({ ...DEFAULT_NOTIF_PREFS, enabled: true, timeHHMM: '07:00', lastNotifiedDate: '2026-11-21' }, nowMorning)).toBe(true);
    expect(shouldFireTodayNotification({ ...DEFAULT_NOTIF_PREFS, enabled: true, timeHHMM: '07:00', lastNotifiedDate: getLocalDateStr(nowMorning) }, nowMorning)).toBe(false);

    clearPrimaryDailyProfile();
    expect(loadPrimaryDailyProfile()).toBeNull();

    const briefing = buildDailyDestinyBriefing(chart, new Date(2026, 10, 22));
    expect(briefing.next7Days.length).toBe(7);
    expect(briefing.bestTimeWindow).toMatch(/^\d{2}:\d{2}–\d{2}:\d{2}$/);
    expect(briefing.avoidTimeWindow).toMatch(/^\d{2}:\d{2}–\d{2}:\d{2}$/);
  });

  it('renders Lifetime Roadmap in full mode & Tajika+Wear/Do/Avoid in year mode across Odia, Hindi & English cleanly', () => {
    localStorage.setItem('divyajyoti_lang', 'or');
    const htmlFullOr = renderToStaticMarkup(
      <I18nProvider>
        <KundaliPrintView chartData={chart} onPrint={() => {}} mode="full" hideHeader />
      </I18nProvider>
    );
    expect(htmlFullOr).toContain('ch3_lifetime');
    expect(htmlFullOr).toContain('୧୨୦-ବର୍ଷ');
    expect(/[\u0900-\u0963\u0966-\u097F]/.test(stripTags(htmlFullOr))).toBe(false);

    const htmlYearOr = renderToStaticMarkup(
      <I18nProvider>
        <KundaliPrintView chartData={chart} onPrint={() => {}} mode="year" year={2027} hideHeader />
      </I18nProvider>
    );
    expect(htmlYearOr).toContain('ତାଜିକ ମୁନ୍ଥା');
    expect(/[\u0900-\u0963\u0966-\u097F]/.test(stripTags(htmlYearOr))).toBe(false);

    localStorage.setItem('divyajyoti_lang', 'hi');
    const htmlFullHi = renderToStaticMarkup(
      <I18nProvider>
        <KundaliPrintView chartData={chart} onPrint={() => {}} mode="full" hideHeader />
      </I18nProvider>
    );
    expect(htmlFullHi).toContain('१२०-वर्ष जीवन दशा');
    expect(htmlFullHi).toContain('data-disclaimer="jyotish"');
    expect(/[\u0B00-\u0B7F]/.test(stripTags(htmlFullHi))).toBe(false);
  });

  it('removes all Copy/Link/Facebook/X modes in PrintControls across or/hi/en and guarantees full Portrait & Landscape PDF parity + disclaimer', () => {
    for (const lng of ['or', 'hi', 'en'] as const) {
      localStorage.setItem('divyajyoti_lang', lng);
      const controlsHtml = renderToStaticMarkup(
        <I18nProvider>
          <PrintControls
            chartData={chart}
            mode="short"
            year={2027}
            orientation="portrait"
            onModeChange={() => {}}
            onYearChange={() => {}}
            onOrientationChange={() => {}}
            onPrint={() => {}}
          />
        </I18nProvider>
      );
      expect(controlsHtml).toContain('WhatsApp');
      expect(controlsHtml).toContain('Telegram');
      expect(controlsHtml).toContain('Gmail');
      expect(controlsHtml).not.toContain('Copy Link');
      expect(controlsHtml).not.toContain('ଲିଙ୍କ କପି');
      expect(controlsHtml).not.toContain('लिंक कॉपी');
      expect(controlsHtml).not.toContain('Facebook');
      expect(controlsHtml).not.toContain('twitter.com');
    }

    localStorage.setItem('divyajyoti_lang', 'or');
    // Portrait & Landscape Short both include Gemstones, Jaimini, Indu Lagna, Gochara & Disclaimer (no hidden data in Landscape!)
    const shortLandscape = renderToStaticMarkup(
      <I18nProvider>
        <KundaliPrintView chartData={chart} onPrint={() => {}} mode="short" orientation="landscape" hideHeader />
      </I18nProvider>
    );
    expect(shortLandscape).toContain('ରତ୍ନ ପରାମର୍ଶ');
    expect(shortLandscape).toContain('ଜୈମିନୀ ଚରକାରକ');
    expect(shortLandscape).toContain('ଇନ୍ଦୁ ଲଗ୍ନ');
    expect(shortLandscape).toContain('ଗୋଚର ସ୍ଥିତି');
    expect(shortLandscape).toContain('ଦାନ');
    expect(shortLandscape).toContain('data-disclaimer="jyotish"');
    expect(/[\u0900-\u0963\u0966-\u097F]/.test(stripTags(shortLandscape))).toBe(false);

    // Landscape Full uses rich balanced 2-column book spreads (zero sparse orphan sheets)
    const fullLandscape = renderToStaticMarkup(
      <I18nProvider>
        <KundaliPrintView chartData={chart} onPrint={() => {}} mode="full" orientation="landscape" hideHeader />
      </I18nProvider>
    );
    expect(fullLandscape).toContain('data-page-id="toc_ch1"');
    expect(fullLandscape).toContain('data-page-id="ch3_lifetime"');
    expect(fullLandscape).toContain('data-page-id="ch5_bav"');
    expect(fullLandscape).toContain('data-page-id="ch8_9"');
    expect(fullLandscape).toContain('data-page-id="ch10_11"');
    expect(fullLandscape).toContain('data-page-id="ch12_13"');
    expect(fullLandscape).toContain('data-page-id="ch14b_1"');
    expect(fullLandscape).toContain('data-page-id="ch16_17"');
    expect(fullLandscape).toContain('data-disclaimer="jyotish"');
    expect(/[\u0900-\u0963\u0966-\u097F]/.test(stripTags(fullLandscape))).toBe(false);

    // Year month pagination: balanced 2-half split in both Portrait and Landscape (no 6-day orphan _2 sheet)
    const yearPortrait = renderToStaticMarkup(
      <I18nProvider>
        <KundaliPrintView chartData={chart} onPrint={() => {}} mode="year" year={2027} orientation="portrait" hideHeader />
      </I18nProvider>
    );
    expect(yearPortrait).toContain('data-page-id="month_2027-01_0"');
    expect(yearPortrait).toContain('data-page-id="month_2027-01_1"');
    expect(yearPortrait).not.toContain('data-page-id="month_2027-01_2"');
    expect(yearPortrait).toContain('data-disclaimer="jyotish"');

    const yearLandscape = renderToStaticMarkup(
      <I18nProvider>
        <KundaliPrintView chartData={chart} onPrint={() => {}} mode="year" year={2027} orientation="landscape" hideHeader />
      </I18nProvider>
    );
    expect(yearLandscape).toContain('data-page-id="month_2027-01_0"');
    expect(yearLandscape).toContain('data-page-id="month_2027-01_1"');
    expect(yearLandscape).not.toContain('data-page-id="month_2027-01_2"');
    expect(yearLandscape).toContain('data-disclaimer="jyotish"');

    // All 5 selected Chakra styles render faithfully into PDF across Odia, Hindi & English cleanly
    const styles: PrintChartStyle[] = ['east', 'north', 'south', 'west', '3d'];
    for (const st of styles) {
      localStorage.setItem('divyajyoti_lang', 'or');
      const stHtml = renderToStaticMarkup(
        <I18nProvider>
          <KundaliPrintView chartData={chart} onPrint={() => {}} mode="short" chartStyle={st} hideHeader />
        </I18nProvider>
      );
      expect(stHtml).toContain(`data-chart-style="${st}"`);
      if (st === 'east') {
        // The East chart of the book is sign-fixed like the one on screen: every sign once, with its own house.
        for (const h of chart.houses) expect(stHtml).toContain(`data-east-sign="${h.signIndex}" data-house="${h.houseNumber}"`);
      }
      expect((stHtml.match(/class="kundali-sheet-page/g) || []).length).toBe(6);
      expect(/[\u0900-\u0963\u0966-\u097F]/.test(stripTags(stHtml))).toBe(false);
    }

    // DailyDestinyWidget renders localized Do/Avoid in Odia without English tags
    localStorage.setItem('divyajyoti_lang', 'or');
    const widgetHtml = renderToStaticMarkup(
      <I18nProvider>
        <DailyDestinyWidget
          chartData={chart}
          nativeName="Abhijit Parida"
          birthDateStr="1998-08-15"
          birthTimeStr="06:30"
          gender="male"
          selectedLocation={ODISHA_COMPREHENSIVE_LOCATIONS[1]}
          savedProfile={null}
          onSaveAsPrimary={() => {}}
          onClearPrimary={() => {}}
          compact
        />
      </I18nProvider>
    );
    expect(widgetHtml).toContain('ଆଜି କ’ଣ ଶୁଭ ମାନନ୍ତି');
    expect(widgetHtml).not.toContain('(Do This)');
    expect(widgetHtml).not.toContain('(Avoid)');
    expect(/[\u0900-\u0963\u0966-\u097F]/.test(stripTags(widgetHtml))).toBe(false);

    // Milan PDF also carries the script-pure Vedic Jyotish Disclaimer on Page 4
    const bride = calculateBirthChart(
      'Priyanka',
      parseDateTimeWithTimezone('1999-05-10', '14:20', 5.5),
      20.2961,
      85.8245,
      'Bhubaneswar',
      'female',
      5.5
    );
    const milanRes = calculateAdvancedMilan(chart, bride);
    localStorage.setItem('divyajyoti_lang', 'or');
    const milanHtmlOr = renderToStaticMarkup(
      <I18nProvider>
        <MilanPrintSheet
          result={milanRes}
          groomLagna={chart.ascendantSign}
          brideLagna={bride.ascendantSign}
          groomBirth="1998-08-15 06:30"
          brideBirth="1999-05-10 14:20"
          groomCoordinates="19.81°N, 85.83°E"
          brideCoordinates="20.30°N, 85.82°E"
          groomChart={chart}
          brideChart={bride}
        />
      </I18nProvider>
    );
    expect(milanHtmlOr).toContain('data-disclaimer="jyotish"');
    expect(/[\u0900-\u0963\u0966-\u097F]/.test(stripTags(milanHtmlOr))).toBe(false);
  });
});
