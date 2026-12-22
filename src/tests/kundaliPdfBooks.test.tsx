import React from 'react';
import { describe, it, expect, beforeEach } from 'vitest';
import { readFileSync } from 'fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { calculateBirthChart, parseDateTimeWithTimezone } from '../core/jataka/kundali_engine';
import { I18nProvider } from '../localization/i18n';
import { KundaliPrintView } from '../components/jataka/KundaliPrintView';
import { COVER_PALETTES } from '../components/jataka/KundaliPdfCover';
import { DivyaJyotiCoBrandStamp } from '../components/common/DivyaJyotiCoBrandStamp';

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
const strip = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const pageIds = (html: string) => [...html.matchAll(/data-page-id="([^"]+)"/g)].map((m) => m[1]);

const chart = () => {
  const dt = parseDateTimeWithTimezone('1931-10-15', '01:15', 5.5);
  return calculateBirthChart('Dr. A.P.J. Abdul Kalam', dt, 9.2876, 79.3129, 'Rameswaram, Tamil Nadu', 'male', 5.5);
};
const render = (lang: 'or' | 'hi' | 'en', mode: 'short' | 'year' | 'full', orientation: 'portrait' | 'landscape' = 'portrait', pdfTheme: any = 'sindoor_gold', look?: 'aakash' | 'ratna' | 'patrika') => {
  localStorage.setItem('divyajyoti_lang', lang);
  return renderToStaticMarkup(
    <I18nProvider>
      <KundaliPrintView chartData={chart()} mode={mode} year={2027} orientation={orientation} pdfTheme={pdfTheme} look={look} hideHeader onPrint={() => {}} />
    </I18nProvider>
  );
};

describe('Kundali PDF books (Dec 2026)', () => {
  beforeEach(() => installMemoryStorage());

  it('every report opens with a front cover: the native, the book, its contents and the mandala of the chart', () => {
    for (const mode of ['short', 'year', 'full'] as const) {
      const html = render('en', mode);
      expect(pageIds(html)[0]).toBe('front');
      expect(pageIds(html)[1]).toBe('cover');
      expect(html).toContain('data-testid="kundali-pdf-cover"');
      expect(html).toContain('data-testid="kundali-cover-mandala"');
      expect(html).toContain('Janma Kundali');
      const total = pageIds(html).length;
      expect(strip(html)).toContain(`${total} pages`);
    }
    expect(render('en', 'short')).toContain('Short Edition');
    expect(render('en', 'year')).toContain('Varshaphala 2027');
    expect(render('en', 'full')).toContain('Whole-Life Book');
  });

  it('made from the Patrika look, the cover carries the painted chart and the chapters painted heads', () => {
    for (const theme of ['sindoor_gold', 'kashi_saffron', 'royal_indigo', 'ivory_maroon']) {
      const html = render('hi', 'short', 'portrait', theme, 'patrika');
      expect(html).toContain('data-testid="kundali-cover-patrika"');
      expect(html).toContain('data-chart-style="east"');
      expect(html).not.toContain('data-testid="kundali-cover-mandala"');
      expect([...html.matchAll(/.{60}(?:NaN|undefined).{30}/g)].map((m) => m[0])).toEqual([]);
      expect(html).toContain('background:#fdf3d9');
    }
  });
  it('made from the Ratna Mandal look, the cover and the chapter heads carry gems, in every colour of the book', () => {
    for (const theme of Object.keys(COVER_PALETTES)) {
      const html = render('hi', 'short', 'portrait', theme, 'ratna');
      const cover = html.slice(html.indexOf('data-testid="kundali-cover-gems"'), html.indexOf('data-testid="kundali-cover-name"'));
      expect(cover.match(/data-graha-gem=/g)).toHaveLength(9);
      expect(html).not.toContain('kundali-cover-mandala');
      expect(html.match(/data-graha-gem=/g)!.length).toBeGreaterThan(9);
      expect(html).not.toMatch(/NaN/);
    }
    expect(render('hi', 'short')).not.toContain('data-graha-gem');
  });

  it('the year cover carries the 12-month graph; the year summary the 365-day colour map', () => {
    const html = render('en', 'year');
    expect(html).toContain('data-testid="kundali-cover-month-bars"');
    expect(html).toContain('data-testid="kundali-year-score-map"');
    expect(render('en', 'short')).not.toContain('kundali-year-score-map');
  });

  it('the whole-life book lists its 19 chapters with page numbers that point at real pages', () => {
    const html = render('en', 'full');
    const ids = pageIds(html);
    expect(html).toContain('data-testid="kundali-toc-pages"');
    const nums = [...html.matchAll(/class="book-toc-no">(\d*)</g)].map((m) => Number(m[1]));
    expect(nums).toHaveLength(19);
    expect(nums.every((n) => n >= 3 && n <= ids.length)).toBe(true);
    expect(ids[nums[1] - 1]).toBe('ch2');
    expect(ids[nums[14] - 1]).toBe('ch14a');
    // Portrait: all graphs on one page; landscape keeps two.
    expect(ids).toContain('ch5b');
    expect(ids).not.toContain('ch5b_2');
    expect(html).toContain('data-testid="kundali-bhava-lord-graph"');
    const land = pageIds(render('en', 'full', 'landscape'));
    expect(land).toContain('ch5b');
  });

  it('covers stay in their own script and use every theme', () => {
    const or = strip(render('or', 'short', 'portrait', 'royal_indigo'));
    expect(or).toContain('ଜନ୍ମ କୁଣ୍ଡଳୀ');
    expect(/[ऀ-ॣ०-ॿ]/.test(or)).toBe(false);
    const hi = strip(render('hi', 'year', 'portrait', 'kashi_saffron'));
    expect(hi).toContain('जन्म कुण्डली');
    expect(hi).toContain('वर्षफल');
    expect(/[଀-୿]/.test(hi)).toBe(false);
    for (const th of Object.keys(COVER_PALETTES)) {
      expect(render('en', 'short', 'portrait', th)).toContain(`data-kundali-theme="${th}"`);
    }
    expect(pageIds(render('en', 'short', 'landscape'))[0]).toBe('front');
  });

  it('no claim of being certified on the prints', () => {
    for (const l of ['or', 'hi', 'en'] as const) {
      const s = renderToStaticMarkup(<DivyaJyotiCoBrandStamp language={l} />) + renderToStaticMarkup(<DivyaJyotiCoBrandStamp language={l} compact />);
      expect(s).not.toMatch(/certified|प्रमाणित|ପ୍ରମାଣିତ/i);
    }
    expect(strip(render('en', 'short'))).not.toMatch(/certified/i);
  });

  it('the fit never scales the front cover; covers never grow', () => {
    const src = readFileSync('src/core/ui/sheetFit.ts', 'utf8').replace(/\r\n/g, '\n');
    expect(src).toContain("pg.dataset.pageId !== 'front'");
    expect(src).toContain("pg.dataset.pageId === 'front'");
  });
});
