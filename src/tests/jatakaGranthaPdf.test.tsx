import React from 'react';
import { describe, it, expect, beforeEach } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { calculateBirthChart, parseDateTimeWithTimezone } from '../core/jataka/kundali_engine';
import { I18nProvider } from '../localization/i18n';
import { KundaliPrintView } from '../components/jataka/KundaliPrintView';
import { PrintControls } from '../components/jataka/PrintControls';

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

describe('Jataka Kundali Grantha PDF & Print Preview', () => {
  beforeEach(() => {
    installMemoryStorage();
  });

  it('preserves exact civil birth date 2000-04-04 across IST midnight boundary in chart.dateTime', () => {
    const dt = parseDateTimeWithTimezone('2000-04-04', '00:15', 5.5);
    const chart = calculateBirthChart('Abhijit Parida', dt, 20.3167, 86.1833, 'Raghunathpur', 'male', 5.5);

    expect(chart.dateTime.slice(0, 10)).toBe('2000-04-04');
    expect(chart.dateTime.slice(11, 16)).toBe('00:15');
    expect(chart.dateTime).toContain('+05:30');
    expect(new Date(chart.dateTime).toISOString()).toBe('2000-04-03T18:45:00.000Z');
  });

  it('renders rich balanced A4 sheets in Odia short/full/year without Devanagari leaks or chapter jumps', () => {
    localStorage.setItem('divyajyoti_lang', 'or');
    const dt = parseDateTimeWithTimezone('2000-04-04', '00:15', 5.5);
    const chart = calculateBirthChart('Abhijit Parida', dt, 20.3167, 86.1833, 'ରଘୁନାଥପୁର', 'male', 5.5);

    const htmlShort = renderToStaticMarkup(
      <I18nProvider>
        <KundaliPrintView chartData={chart} onPrint={() => {}} mode="short" orientation="portrait" hideHeader />
      </I18nProvider>
    );

    const shortPages = (htmlShort.match(/class="kundali-sheet-page/g) || []).length;
    expect(shortPages).toBe(6);
    expect(htmlShort).toContain('2000-04-04');
    expect(htmlShort).toContain('ରଘୁନାଥପୁର');
    expect(htmlShort).toContain('ଅଧ୍ୟାୟ ୬');
    expect(htmlShort).not.toContain('ଅଧ୍ୟାୟ ୧୭');
    expect(htmlShort).not.toContain('>male<');
    expect(htmlShort).not.toContain('>Lord<');
    expect(htmlShort).not.toContain('Pro Verified');

    const textShort = stripTags(htmlShort);
    expect(/[\u0900-\u0963\u0966-\u097F]/.test(textShort)).toBe(false);

    const htmlLandscapeFull = renderToStaticMarkup(
      <I18nProvider>
        <KundaliPrintView chartData={chart} onPrint={() => {}} mode="full" orientation="landscape" hideHeader />
      </I18nProvider>
    );
    expect(htmlLandscapeFull).toContain('kundali-orient-landscape');
    expect(htmlLandscapeFull).toContain('data-page-id="ch5b_1"');
    expect(htmlLandscapeFull).toContain('data-page-id="ch5b_2"');
  });

  it('renders Hindi and English Grantha sheets cleanly with localized Tithi and Nakshatra names', () => {
    const dt = parseDateTimeWithTimezone('1998-08-15', '06:30', 5.5);
    const chart = calculateBirthChart('Abhijit Parida', dt, 19.8135, 85.8312, 'Puri', 'male', 5.5);

    localStorage.setItem('divyajyoti_lang', 'hi');
    const htmlHi = renderToStaticMarkup(
      <I18nProvider>
        <KundaliPrintView chartData={chart} onPrint={() => {}} mode="year" year={2026} hideHeader />
      </I18nProvider>
    );
    expect(htmlHi).toContain('सन् २०२६');
    expect(stripTags(htmlHi)).not.toMatch(/[\u0B00-\u0B7F]/);

    localStorage.setItem('divyajyoti_lang', 'en');
    const htmlEn = renderToStaticMarkup(
      <I18nProvider>
        <KundaliPrintView chartData={chart} onPrint={() => {}} mode="short" hideHeader />
      </I18nProvider>
    );
    expect(htmlEn).toContain('Chapter 6 — Complete Life Predictions');

    const htmlControls = renderToStaticMarkup(
      <I18nProvider>
        <PrintControls
          chartData={chart}
          mode="short"
          year={2026}
          orientation="portrait"
          onModeChange={() => {}}
          onYearChange={() => {}}
          onOrientationChange={() => {}}
          onPrint={() => {}}
        />
      </I18nProvider>
    );
    expect(htmlControls).toContain('Download A4 PDF');
    expect(htmlControls).toContain('Portrait');
    expect(htmlControls).toContain('Landscape');
  });
});
