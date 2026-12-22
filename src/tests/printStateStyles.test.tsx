// "State style" print page: each state gets its region's way of laying out a wall calendar, drawn by the app.
import React from 'react';
import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import { getAllIndiaStatesSync } from '../core/geo/indiaOfflineSearch';
import { RegionalPage } from '../components/print/CalendarPrintRegional';
import { PRINT_INKS, PRINT_STYLES, buildPrintMonth, printStyleFor, suggestedDesign, type PrintLang } from '../components/print/calendarPrint';
import { buildMonth, monthIndex } from '../components/calendar/calendarShared';
import { getRepresentativeLocationForState } from '../core/geo/mobileLocationService';
import { getRecommendedPanjikaForState } from '../core/panjika/odia_calendar_engine';
import type { PrintOwner } from '../components/print/CalendarPrintPages';

const monthPage = (stateEn: string, language: PrintLang, year = 2027, month = 0) => {
  const loc = getRepresentativeLocationForState(stateEn);
  const data = buildMonth({ lat: loc.lat, lon: loc.lon, editionId: getRecommendedPanjikaForState(stateEn), stateEn }, monthIndex(year, month));
  return buildPrintMonth(data, { stateEn, language, num: String, tithiName: (k) => k, nakshatraName: (k) => `N:${k}`, useLocalScript: false });
};
const home: PrintOwner = { kind: 'home', family: '' };

describe('State style print page', () => {
  it('is the first design for every state and each state has a style', () => {
    const states = getAllIndiaStatesSync().map((s) => s.en);
    expect(states).toHaveLength(36);
    for (const s of states) {
      expect(suggestedDesign(s)).toBe('regional');
      expect(PRINT_STYLES[printStyleFor(s).id]).toBeTruthy();
    }
    expect(printStyleFor('Odisha').id).toBe('odia');
    expect(printStyleFor('West Bengal').id).toBe('purba');
    expect(printStyleFor('Tamil Nadu').id).toBe('tamil');
    expect(printStyleFor('Kerala').id).toBe('kerala');
    expect(printStyleFor('Karnataka').id).toBe('deccan');
    expect(printStyleFor('Maharashtra').id).toBe('marathi');
    expect(printStyleFor('Gujarat').id).toBe('gujarati');
    expect(printStyleFor('Punjab').id).toBe('punjabi');
    expect(printStyleFor('Uttar Pradesh').id).toBe('north');
  });

  it('draws every state in three languages from engine values only', () => {
    for (const stateEn of getAllIndiaStatesSync().map((s) => s.en)) {
      const style = printStyleFor(stateEn);
      for (const lang of ['or', 'hi', 'en'] as const) {
        const m = monthPage(stateEn, lang);
        const html = renderToStaticMarkup(<RegionalPage m={m} ink={PRINT_INKS[0]} lang={lang} owner={home} place="" picture="" style={style} />);
        const text = html.replace(/<[^>]+>/g, ' ');
        expect(text, stateEn).not.toMatch(/undefined|NaN|null/);
        if (lang === 'en') expect(text, `${stateEn} en`).not.toMatch(/[ऀ-ॿ଀-୿]/);
        // The page is left alone by the screen's script guard (a shop's Hindi name stays as typed), so no Hindi may slip in
        if (lang === 'or') expect(text, `${stateEn} or`).not.toMatch(/[ऄ-ह]/);
        if (lang === 'hi') expect(text, `${stateEn} hi`).not.toMatch(/[଀-୿]/);
        expect(html).toContain('data-no-translit="true"');
        expect(html).toContain(`data-print-style="${style.id}"`);
        if (style.bottom === 'kaal') expect(m.kaal).toHaveLength(7);
        if (style.bottom === 'choghadiya') expect(m.chogha.every((r) => r.slots.length === 8)).toBe(true);
        if (style.cell !== 'tithi') expect(text).toContain('N:');
      }
    }
  }, 240000);

  it('tables follow the engine: Rahu Kaal of a day, Choghadiya order, Sangrand on solar day 1', () => {
    const loc = getRepresentativeLocationForState('Tamil Nadu');
    const data = buildMonth({ lat: loc.lat, lon: loc.lon, editionId: getRecommendedPanjikaForState('Tamil Nadu'), stateEn: 'Tamil Nadu' }, monthIndex(2027, 0));
    const m = buildPrintMonth(data, { stateEn: 'Tamil Nadu', language: 'en', num: String, tithiName: (k) => k, nakshatraName: (k) => k, useLocalScript: false });
    for (const row of m.kaal) {
      const day = data.days[Number(row.date) - 1];
      expect(day.weekdayIdx).toBe(row.wd);
      expect(row.rahu).toBe(day.advanceMuhurtas?.rahuKaal.en);
      expect(row.gulika).toBe(day.advanceMuhurtas?.gulikaKaal.en);
    }
    for (const row of m.chogha) {
      const day = data.days[Number(row.date) - 1];
      expect(row.slots.map((s) => s.name)).toEqual(day.choghadiya?.dayChoghadiya.map((s) => s.nameEn));
    }
    const pb = monthPage('Punjab', 'en', 2027, 3);
    // Vaisakhi month begins in mid-April
    expect(pb.solarStarts).toMatch(/^1[3-5]$/);
  });

  it('copies no printer or brand and says nothing it cannot back', () => {
    const src = ['calendarPrint.ts', 'CalendarPrintRegional.tsx'].map((f) => readFileSync(`src/components/print/${f}`, 'utf8')).join('\n');
    expect(src).not.toMatch(/kohinoor|kalnirnay|bhagyadeep|thakur prasad|biraja|kalia|manorama|mathrubhumi|100%|certified|official/i);
  });
});
