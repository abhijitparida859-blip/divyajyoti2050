// Search in the app: tools by name or everyday word, festivals of the year with their date.
import { describe, expect, it } from 'vitest';
import React from 'react';
import fs from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { FestivalIndex, normalizeQuery, searchTools, searchableTools } from '../core/search/appSearch';
import { SEVA_GROUPS } from '../components/layout/SevaMenu';
import { SevaSearchResults } from '../components/layout/SevaSearch';
import { I18nProvider } from '../localization/i18n';

const ids = (q: string) => searchTools(q).map((t) => t.id);
const delhi = { lat: 28.6139, lon: 77.209, stateEn: 'Delhi', editionId: 'kashi_purnimanta', name: { or: 'ଦିଲ୍ଲୀ', hi: 'दिल्ली', en: 'New Delhi' } };

describe('search in the app', () => {
  it('finds every Services tile by its own name in all three languages', () => {
    for (const g of SEVA_GROUPS) {
      for (const it of g.items) {
        for (const name of [it.label.or, it.label.hi, it.label.en]) expect(ids(name), name).toContain(it.icon);
      }
    }
  });

  it('still finds the renamed tiles by their old names', () => {
    for (const q of ['कुंडली', 'कुण्डली', 'ବିବାହ ମିଳନ', 'ବିବାହ ମେଳକ']) expect(searchTools(q).length, q).toBeGreaterThan(0);
    expect(searchTools('कुंडली').map((h) => h.id)).toEqual(expect.arrayContaining(['kundali']));
    expect(searchTools('ବିବାହ ମିଳନ').map((h) => h.id)).toContain('milan');
  });

  it('finds Hindi and Odia names however the nasal and the dot below are typed', () => {
    for (const [q, id] of [['सफर', 'journey'], ['सफ़र', 'journey'], ['पंचाङ्ग', 'book'], ['गण्डमूल', 'dosha'], ['ହସ୍ତରେଖା', 'palm']] as const) expect(ids(q), q).toContain(id);
    expect(normalizeQuery('ପଢ଼ା')).toBe(normalizeQuery('ପଢା'));
  });

  it('understands everyday spellings', () => {
    expect(ids('kundli')).toContain('kundali');
    expect(ids('Rahu Kaal')).toContain('muhurat');
    expect(ids('rahukaal')).toContain('muhurat');
    expect(ids('panchak')).toContain('dosha');
    expect(ids('shaadi card')).toContain('vivah');
    expect(ids('gun milan')).toContain('milan');
    expect(ids('ghata')).toContain('ghata');
    expect(ids('theme')).toContain('settings');
    expect(ids('राशि')).toContain('rashi');
    expect(ids('zzqq')).toEqual([]);
    expect(normalizeQuery(' Rahu-Kaal ')).toBe('rahukaal');
  });

  it('opens only places that exist', () => {
    for (const t of searchableTools()) {
      expect(t.target || t.calendarScreen || t.action || t.tab).toBeTruthy();
    }
  });

  it('finds a festival of the coming months with its date, from the calendar engine', () => {
    const idx = new FestivalIndex(delhi, { year: 2026, month: 9, day: 25 }, 30);
    while (!idx.done) idx.step(10);
    const rama = idx.search('rama ekadashi');
    expect(rama[0]?.iso).toBe('2026-11-05');
    expect(idx.search('रमा')[0]?.iso).toBe('2026-11-05');
    expect(idx.search('r')).toEqual([]); // two letters at least
  });

  it('draws results and the empty note', () => {
    const tools = searchTools('kundli');
    const html = renderToStaticMarkup(
      <I18nProvider>
        <SevaSearchResults tools={tools} festivals={[{ iso: '2026-11-05', parts: { year: 2026, month: 10, day: 5 }, name: { or: 'ରମା ଏକାଦଶୀ', hi: 'रमा एकादशी', en: 'Rama Ekadashi' } }]} scanning={false} onTool={() => {}} onFestival={() => {}} />
      </I18nProvider>,
    );
    expect(html).toContain('seva-search-tool-kundali');
    expect(html).toContain('seva-search-festival-2026-11-05');
    expect(html).toContain('5 Nov 2026');
    const empty = renderToStaticMarkup(<I18nProvider><SevaSearchResults tools={[]} festivals={[]} scanning={false} onTool={() => {}} onFestival={() => {}} /></I18nProvider>);
    expect(empty).toContain('seva-search-empty');
  });

  it('sits at the top of the Services menu', () => {
    const nav = fs.readFileSync('src/components/layout/BottomNav.tsx', 'utf8');
    expect(nav).toContain('<SevaPage');
    expect(fs.readFileSync('src/components/layout/nagari/SevaPage.tsx', 'utf8')).toContain('<SevaSearch');
    expect(nav).toContain("requestPanjikaTarget('day', hit.iso)");
  });
});
