// "Print calendar": pages for every state and language, shops kept on the phone, one price = one calendar.
import React from 'react';
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { getAllIndiaStatesSync } from '../core/geo/indiaOfflineSearch';
import { I18nProvider } from '../localization/i18n';
import { CalendarPrintStudio } from '../components/print/CalendarPrintStudio';
import { BigPage, NameBand, PicturePage, SlipsPage, type PrintOwner } from '../components/print/CalendarPrintPages';
import { PRINT_DESIGNS, PRINT_INKS, buildPrintMonth, defaultPrintYear, printWeeks, slipRows, suggestedDesign, type PrintLang } from '../components/print/calendarPrint';
import { buildMonth, monthIndex, type MonthData } from '../components/calendar/calendarShared';
import { getRepresentativeLocationForState } from '../core/geo/mobileLocationService';
import { getRecommendedPanjikaForState } from '../core/panjika/odia_calendar_engine';
import { MAX_PRINT_SHOPS, emptyShop, loadPrintShops, savePrintShops } from '../core/print/printShops';
import { localScriptFor } from '../core/print/localScript';

// The real one draws into document.body, which a Node test does not have
vi.mock('../components/ui/DetailScreen', () => ({
  DetailScreen: (p: { testId: string; children: React.ReactNode; footer?: React.ReactNode }) => <div data-testid={p.testId}>{p.children}{p.footer}</div>,
}));

const store = new Map<string, string>();
const oldStorage = (globalThis as any).localStorage;
(globalThis as any).localStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, String(v)),
  removeItem: (k: string) => void store.delete(k),
  clear: () => store.clear(),
};
afterAll(() => {
  (globalThis as any).localStorage = oldStorage;
});
beforeEach(() => store.clear());

const monthFor = (stateEn: string, year: number, month: number): MonthData => {
  const loc = getRepresentativeLocationForState(stateEn);
  return buildMonth({ lat: loc.lat, lon: loc.lon, editionId: getRecommendedPanjikaForState(stateEn), stateEn }, monthIndex(year, month));
};
const page = (data: MonthData, stateEn: string, language: PrintLang, useLocalScript = true) =>
  buildPrintMonth(data, { stateEn, language, num: String, tithiName: (k) => k, nakshatraName: (k) => k, useLocalScript });
const home: PrintOwner = { kind: 'home', family: '' };
const shop: PrintOwner = { kind: 'shop', shop: { ...emptyShop('a'), name: 'Sri Ganesh Stores', phone: '9000000001', address: 'Main Road', line: 'Sweets', offer: 'Happy new year' } };

describe('Print calendar', () => {
  it('a public holiday comes before the other names of its day', () => {
    const data = monthFor('Uttar Pradesh', 2026, 7);
    const m = page(data, 'Uttar Pradesh', 'en', false);
    expect(m.days[14].names[0]).toMatch(/Independence/i);
  });

  it('makes all pages for every state in three languages, without another script slipping in', () => {
    const states = getAllIndiaStatesSync().map((s) => s.en);
    expect(states).toHaveLength(36);
    for (const stateEn of states) {
      const data = monthFor(stateEn, 2027, 0);
      expect(PRINT_DESIGNS.some((d) => d.id === suggestedDesign(stateEn)), stateEn).toBe(true);
      for (const language of ['or', 'hi', 'en'] as const) {
        const m = page(data, stateEn, language, false);
        expect(m.days).toHaveLength(31);
        expect(m.local).toBeNull();
        const slips = m.days.slice(24, 28).map((day, i) => ({ day, rows: slipRows(data.days[24 + i], { language, time: (t) => t, tithiName: () => '-', nakshatraName: () => '-' }) }));
        const html = [
          renderToStaticMarkup(<PicturePage m={m} ink={PRINT_INKS[0]} lang={language} owner={home} place="" picture="" />),
          renderToStaticMarkup(<BigPage m={m} ink={PRINT_INKS[0]} lang={language} owner={home} place="" picture="" />),
          renderToStaticMarkup(<SlipsPage m={m} slips={slips} ink={PRINT_INKS[0]} lang={language} owner={home} place="" />),
        ].join('').replace(/<[^>]+>/g, ' ');
        if (language === 'en') expect(html, `${stateEn} en`).not.toMatch(/[ऀ-ॿ଀-୿]/);
        if (language === 'hi') expect(html, `${stateEn} hi`).not.toMatch(/[଀-୿]/);
        if (language === 'or') expect(html, `${stateEn} or`).not.toMatch(/[ऄ-ॣ०-ॿ]/);
        expect(html).not.toMatch(/undefined|NaN|null/);
      }
    }
  }, 240000);

  it('adds the script of the state, and none where the app language already has it', () => {
    expect(localScriptFor('Tamil Nadu', 'en')?.weekdays[0]).toBe('ஞாயிறு');
    expect(localScriptFor('West Bengal', 'hi')?.months[0]).toBe('জানুয়ারি');
    expect(localScriptFor('Odisha', 'or')).toBeNull();
    expect(localScriptFor('Uttar Pradesh', 'hi')).toBeNull();
  });

  it('puts every date under its weekday, also in a month of six weeks', () => {
    const m = page(monthFor('Odisha', 2026, 7), 'Odisha', 'en'); // August 2026 starts on a Saturday
    const weeks = printWeeks(m.days);
    expect(weeks).toHaveLength(6);
    expect(weeks[0].map((d) => d?.d ?? 0)).toEqual([0, 0, 0, 0, 0, 0, 1]);
    for (const week of weeks) week.forEach((d, i) => d && expect(new Date(2026, 7, d.d).getDay()).toBe(i));
    expect(m.days[14].holiday).toBe(true); // 15 August
  });

  it('names one day for an Amavasya that is there at two sunrises', () => {
    const m = page(monthFor('Odisha', 2026, 11), 'Odisha', 'en');
    expect(m.amavasya).toBe('8');
    expect(m.days.filter((d) => d.moon === 'new').map((d) => d.d)).toEqual([8]);
    expect(m.purnima).toBe('24');
  });

  it('writes the shop on the page, an empty frame for a stamp, or nothing', () => {
    const band = (owner: PrintOwner) => renderToStaticMarkup(<NameBand owner={owner} ink={PRINT_INKS[0]} lang="en" height={104} />);
    expect(band(shop)).toContain('Sri Ganesh Stores');
    expect(band(shop)).toContain('9000000001');
    expect(band(shop)).toContain('offline-qr-badge');
    expect(band({ kind: 'blank' }).replace(/<[^>]+>/g, '')).toBe('');
    expect(band({ kind: 'home', family: '  ' })).toBe('');
    expect(band({ kind: 'home', family: 'The Sharma family' })).toContain('The Sharma family');
  });

  it('keeps several shops on the phone', () => {
    expect(loadPrintShops()).toEqual([]);
    const list = Array.from({ length: MAX_PRINT_SHOPS + 3 }, (_, i) => ({ ...emptyShop(`s${i}`), name: `Shop ${i}` }));
    expect(savePrintShops(list)).toBe(true);
    expect(loadPrintShops()).toHaveLength(MAX_PRINT_SHOPS);
    store.set('divyajyoti_print_shops_v1', '{broken');
    expect(loadPrintShops()).toEqual([]);
  });

  it('prints next year from October', () => {
    expect(defaultPrintYear(new Date(2026, 8, 30))).toBe(2026);
    expect(defaultPrintYear(new Date(2026, 9, 1))).toBe(2027);
  });

  it('shows the studio with its choices, a sample stamp and the note for sellers', () => {
    store.set('divyajyoti_lang', 'hi');
    const render = () => renderToStaticMarkup(<I18nProvider><CalendarPrintStudio onClose={() => {}} /></I18nProvider>);
    const html = render();
    for (const id of ['print-studio', 'print-preview', 'print-owner-card', 'print-design-picture', 'print-design-big', 'print-design-daily', 'print-design-agent', 'print-design-regional', 'print-place', 'print-save', 'print-share', 'print-now', 'print-sample-stamp']) {
      expect(html, id).toContain(`data-testid="${id}"`);
    }
    expect(html).not.toContain('print-sell-note');
    store.set('divyajyoti_print_studio_v1', JSON.stringify({ kind: 'shop' }));
    expect(render()).toContain('बेच सकते हैं');
  });
});
