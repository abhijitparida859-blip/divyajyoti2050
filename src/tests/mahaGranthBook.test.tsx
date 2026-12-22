// The big Kundali book as a whole: pages, contents, sources. (The data it reads: mahaGranth.test.tsx.)
import React from 'react';
import { beforeEach, describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { calculateBirthChart, parseDateTimeWithTimezone } from '../core/jataka/kundali_engine';
import { I18nProvider } from '../localization/i18n';
import { KundaliPrintView } from '../components/jataka/KundaliPrintView';

type Lang = 'or' | 'hi' | 'en';
const chart = calculateBirthChart('Ramesh Das', parseDateTimeWithTimezone('1995-08-14', '10:25', 5.5), 20.2961, 85.8245, 'Bhubaneswar', 'male', 5.5);
const render = (lang: Lang, orientation: 'portrait' | 'landscape' = 'portrait') => {
  localStorage.setItem('divyajyoti_lang', lang);
  return renderToStaticMarkup(
    <I18nProvider>
      <KundaliPrintView chartData={chart} mode="maha" year={2027} orientation={orientation} pdfTheme="sindoor_gold" look="patrika" hideHeader onPrint={() => {}} />
    </I18nProvider>
  );
};
const strip = (html: string) => html.replace(/<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const pageIds = (html: string) => [...html.matchAll(/data-page-id="([^"]+)"/g)].map((m) => m[1]);

describe('The big Kundali book', () => {
  beforeEach(() => {
    const store = new Map<string, string>();
    (globalThis as unknown as { localStorage: Storage }).localStorage = {
      get length() { return store.size; },
      clear: () => store.clear(),
      getItem: (k: string) => store.get(k) ?? null,
      key: (i: number) => [...store.keys()][i] ?? null,
      removeItem: (k: string) => void store.delete(k),
      setItem: (k: string, v: string) => void store.set(k, String(v)),
    };
  });

  const html: Partial<Record<Lang, string>> = {};
  const book = (l: Lang) => (html[l] ??= render(l));

  it('has the same pages in three languages and both paper directions, each once', () => {
    const ids = pageIds(book('en'));
    expect(ids.length).toBeGreaterThan(30);
    expect(new Set(ids).size).toBe(ids.length);
    expect(pageIds(book('hi'))).toEqual(ids);
    expect(pageIds(book('or'))).toEqual(ids);
    expect(pageIds(render('hi', 'landscape'))).toEqual(ids);
    for (const l of ['en', 'hi', 'or'] as const) expect(book(l)).not.toMatch(/NaN|undefined|\[object/);
  });

  it('twelve chapters in the contents, "before you read" beside them, the sources as the last page', () => {
    const h = book('en');
    const toc = h.slice(h.indexOf('data-testid="kundali-toc-pages"'), h.indexOf('data-testid="maha-how-to-read"'));
    expect(toc.length).toBeGreaterThan(100);
    expect(strip(toc).match(/Ch\. \d+/g)).toHaveLength(12);
    expect(strip(h)).toContain('A reading whose source we have not seen is not in this book.');
    expect(h.match(/data-testid="maha-sources"/g)).toHaveLength(1);
    const last = h.slice(h.lastIndexOf('data-page-id="'));
    expect(last).toContain('data-testid="maha-sources"');
    for (const name of ['Brihat Jataka', 'Brihat Parashara Hora Shastra', 'B. V. Raman']) expect(strip(last)).toContain(name);
  });

  it('every reading names its chapter, verse and page', () => {
    const want = { en: /chapter \d+.*page/i, hi: /अध्याय [०-९\d]+.*पृष्ठ/, or: /ଅଧ୍ୟାୟ [୦-୯\d]+.*ପୃଷ୍ଠା/ };
    for (const l of ['en', 'hi', 'or'] as const) {
      const parts = book(l).split('data-maha-reading').slice(1);
      expect(parts.length).toBeGreaterThan(20);
      for (const p of parts) expect(strip('<' + p.slice(0, 6000)), l).toMatch(want[l]);
    }
  });

  it('holds nothing without a source: no day scores, gems to wear, lucky numbers or promises', () => {
    const text = strip(book('en')).replace(/Gems, lucky colours and lucky numbers: they are not in the chapters we read\./, '').replace(/Day-by-day predictions and scores of our own making[^.]*\./, '');
    expect(text).not.toMatch(/lucky|gemstone|guarantee|100% (?:real|true|accurate)|certified|authentic|day score/i);
    expect(pageIds(book('en')).some((id) => /^(ch13|day|month|year)/.test(id))).toBe(false);
  });
});
