// "Name and advert" print page: a wall calendar given away in someone's name, for every state.
import React from 'react';
import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import { getAllIndiaStatesSync } from '../core/geo/indiaOfflineSearch';
import { AgentPage } from '../components/print/CalendarPrintAgent';
import { PRINT_DESIGNS, PRINT_INKS, buildPrintMonth, defaultShow, fiveColumns, printStyleFor, suggestedDesign, type PrintLang } from '../components/print/calendarPrint';
import { buildMonth, monthIndex } from '../components/calendar/calendarShared';
import { getRepresentativeLocationForState } from '../core/geo/mobileLocationService';
import { getRecommendedPanjikaForState } from '../core/panjika/odia_calendar_engine';
import type { PrintOwner } from '../components/print/CalendarPrintPages';

const monthPage = (stateEn: string, language: PrintLang, year: number, month: number) => {
  const loc = getRepresentativeLocationForState(stateEn);
  const data = buildMonth({ lat: loc.lat, lon: loc.lon, editionId: getRecommendedPanjikaForState(stateEn), stateEn }, monthIndex(year, month));
  return buildPrintMonth(data, { stateEn, language, num: String, tithiName: (k) => k, nakshatraName: (k) => k, useLocalScript: false });
};
const shop: PrintOwner = {
  kind: 'shop',
  shop: { id: 't', name: 'Test Name', line: 'Test work', phone: '9999999999', address: 'Test road', offer: 'Test offer', link: '', logo: '', photo: '', services: 'One\nTwo', monthOffers: [] },
} as unknown as PrintOwner;

describe('Name and advert print page', () => {
  it('is one of five designs (the old table is gone) and the state style is still first', () => {
    expect(PRINT_DESIGNS.map((d) => d.id).sort()).toEqual(['agent', 'big', 'daily', 'picture', 'regional']);
    expect(suggestedDesign('Odisha')).toBe('regional');
    expect(defaultShow(printStyleFor('Kerala'), 'agent')).toMatchObject({ tithi: true, nakshatra: true });
    // The other designs keep their own choice
    expect(defaultShow(printStyleFor('Kerala')).tithi).toBe(false);
  });

  it('puts every day of a month once in five week columns, on its own weekday', () => {
    for (const [y, mo] of [[2027, 0], [2026, 7], [2027, 1], [2026, 1], [2026, 11]]) {
      const m = monthPage('Odisha', 'en', y, mo);
      const cols = fiveColumns(m.days);
      expect(cols.length).toBeLessThanOrEqual(5);
      const seen = cols.flatMap((c) => c.flatMap((d, r) => (d ? [[d.d, d.wd === r]] : [])));
      expect(seen.every(([, ok]) => ok)).toBe(true);
      expect(seen.map(([d]) => Number(d)).sort((a, b) => a - b)).toEqual(m.days.map((d) => d.d));
    }
  });

  it('draws all 36 states with their own data and no foreign letters', () => {
    getAllIndiaStatesSync().forEach((s, i) => {
      const style = printStyleFor(s.en);
      for (const lang of ['or', 'hi', 'en'] as const) {
        const m = monthPage(s.en, lang, 2027, i % 12);
        const html = renderToStaticMarkup(<AgentPage m={m} ink={PRINT_INKS[0]} lang={lang} owner={shop} place="" picture="" style={style} />);
        const text = html.replace(/<[^>]+>/g, ' ');
        expect(text, s.en).not.toMatch(/undefined|NaN|null/);
        if (lang === 'en') expect(text, `${s.en} en`).not.toMatch(/[ऀ-ॣ଀-୿]/);
        if (lang === 'or') expect(text, `${s.en} or`).not.toMatch(/[ऄ-ह]/);
        if (lang === 'hi') expect(text, `${s.en} hi`).not.toMatch(/[଀-୿]/);
        expect(html.match(/data-agent-day="/g)).toHaveLength(m.days.length);
        expect(text).toContain('Test Name');
        expect(text).toContain('Test offer');
        expect(new Set(m.eras).size).toBe(m.eras.length);
        expect(m.eras.length).toBeGreaterThanOrEqual(3);
      }
    });
  }, 240000);

  it('carries what a printed Odia calendar of December 2026 carries', () => {
    const m = monthPage('Odisha', 'en', 2026, 11);
    expect(m.samvatsara).toMatch(/Raudra/);
    expect(m.eras.join(' ')).toMatch(/1434.*1948.*2083|2083/);
    expect(m.eras.join(' ')).toContain('5127');
    // No wedding or Upanayana while Jupiter is in Leo; banks close on the 2nd and 4th Saturday
    expect(m.wedding).toBe('');
    expect(m.upanayana).toBe('');
    expect(m.days.filter((d) => d.bankSaturday).map((d) => d.d)).toEqual([12, 26]);
    const on = (word: RegExp) => m.dayList.filter((f) => word.test(f.text)).map((f) => f.nums);
    expect(on(/Prathamastami/)).toEqual(['1']);
    expect(on(/Kanji Anla/)).toEqual(['2']);
    expect(on(/Deva Dipabali/)).toEqual(['7']);
    expect(on(/Odhana/)).toEqual(['15']);
    expect(on(/Dhanu Sankranti/)).toEqual(['16']);
  });

  it('copies no printer, person or company', () => {
    const src = readFileSync('src/components/print/CalendarPrintAgent.tsx', 'utf8');
    expect(src).not.toMatch(/\bLIC\b|insurance|kohinoor|bhagyadeep|biraja|100%|certified|official/i);
  });
});
