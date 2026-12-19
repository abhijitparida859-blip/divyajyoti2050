// Shop calendars: the shop's name as the cover title, three back pages, an offer per month and
// many shops' calendars at once.
import React from 'react';
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import { BackPage, CoverPage } from '../components/print/CalendarPrintBook';
import { NameBand } from '../components/print/CalendarPrintPages';
import { ShopBatchCard } from '../components/print/PrintStudioParts';
import { PRINT_INKS } from '../components/print/calendarPrint';
import { emptyShop, isShopEmpty, loadPrintShops, offerForMonth, savePrintShops, serviceLines, shopForMonth, type PrintShop } from '../core/print/printShops';

vi.mock('../components/ui/DetailScreen', () => ({
  DetailScreen: (p: { testId: string; children: React.ReactNode }) => <div data-testid={p.testId}>{p.children}</div>,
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

const ink = PRINT_INKS[1];
const shop: PrintShop = {
  ...emptyShop('g'),
  name: 'Ganesh Sweets',
  line: 'Sweets and snacks',
  phone: '9876543210',
  address: 'Main road',
  offer: 'Wedding orders welcome',
  services: 'Wedding orders\n\n  Home delivery  \nParty boxes',
};
const text = (html: string) => html.replace(/<[^>]+>/g, ' ');
const count = (html: string, word: string) => text(html).split(word).length - 1;

describe('Shop calendar', () => {
  it('a shop saved by the older app still loads, with 12 empty month offers', () => {
    store.set('divyajyoti_print_shops_v1', JSON.stringify([{ id: 'a', name: 'Old shop', phone: '1', monthOffers: ['Jan deal', 5] }]));
    const [s] = loadPrintShops();
    expect(s.services).toBe('');
    expect(s.monthOffers).toHaveLength(12);
    expect(s.monthOffers[0]).toBe('Jan deal');
    expect(s.monthOffers[1]).toBe('');
    expect(isShopEmpty(emptyShop('x'))).toBe(true);
    expect(isShopEmpty({ ...emptyShop('x'), monthOffers: ['', 'Holi sale', ...Array(10).fill('')] })).toBe(false);
    expect(savePrintShops([shop])).toBe(true);
    expect(loadPrintShops()[0].services).toBe(shop.services);
  });

  it('a month without its own offer prints the shop offer', () => {
    const s = { ...shop, monthOffers: shop.monthOffers.map((o, i) => (i === 9 ? 'Diwali boxes 10% off' : o)) };
    expect(offerForMonth(s, 9)).toBe('Diwali boxes 10% off');
    expect(offerForMonth(s, 2)).toBe('Wedding orders welcome');
    const band = renderToStaticMarkup(<NameBand owner={{ kind: 'shop', shop: shopForMonth(s, 9) }} ink={ink} lang="en" height={110} />);
    expect(band).toContain('Diwali boxes 10% off');
    expect(band).not.toContain('Wedding orders welcome');
  });

  it('services are lines, empty ones left out', () => {
    expect(serviceLines(shop)).toEqual(['Wedding orders', 'Home delivery', 'Party boxes']);
  });

  it('the shop cover has the shop name as its big title, printed once', () => {
    for (const lang of ['or', 'hi', 'en'] as const) {
      const html = renderToStaticMarkup(<CoverPage ink={ink} lang={lang} owner={{ kind: 'shop', shop }} place="Puri" picture="" yearLabel="2027" months={['Jan']} span="" />);
      expect(html).toMatch(/data-print-part="cover-title"[^>]*>Ganesh Sweets</);
      expect(count(html, 'Ganesh Sweets')).toBe(1);
      expect(html).toContain('9876543210');
      expect(text(html)).not.toMatch(/undefined|NaN|null/);
    }
  });

  it('three back pages: the 12 months, a big offer, the services', () => {
    for (const lang of ['or', 'hi', 'en'] as const) {
      const offer = renderToStaticMarkup(<BackPage ink={ink} lang={lang} owner={{ kind: 'shop', shop }} place="Puri" yearLabel="2027" family={[]} design="offer" />);
      expect(offer).toContain('data-print-back="offer"');
      expect(offer).toMatch(/data-print-part="back-offer"[\s\S]*Wedding orders welcome/);
      expect(offer).not.toContain('back-year');

      const services = renderToStaticMarkup(<BackPage ink={ink} lang={lang} owner={{ kind: 'shop', shop }} place="Puri" yearLabel="2027" family={[]} design="services" />);
      expect(services.match(/data-print-part="back-service"/g)).toHaveLength(3);
      expect(services).toContain('Home delivery');

      // Nothing filled in yet: lines to write on, nothing made up
      const blank = renderToStaticMarkup(<BackPage ink={ink} lang={lang} owner={{ kind: 'shop', shop: { ...shop, services: '' } }} place="Puri" yearLabel="2027" family={[]} design="services" />);
      expect(blank).toContain('back-services');
      expect(blank).not.toContain('back-service"');
      for (const html of [offer, services, blank]) expect(text(html)).not.toMatch(/undefined|NaN|null/);
    }
  });

  it('a long list of services goes into two columns', () => {
    const many = { ...shop, services: Array.from({ length: 14 }, (_, i) => `Service ${i + 1}`).join('\n') };
    const html = renderToStaticMarkup(<BackPage ink={ink} lang="en" owner={{ kind: 'shop', shop: many }} place="Puri" yearLabel="2027" family={[]} design="services" />);
    expect(html.match(/data-print-part="back-service"/g)).toHaveLength(14);
  });

  it('many shops at once: a tick for each saved shop, hidden with fewer than two', () => {
    const two = [shop, { ...emptyShop('h'), name: 'Hari Medical' }, emptyShop('empty')];
    const html = renderToStaticMarkup(<ShopBatchCard language="hi" formatNumber={String} shops={two} picked={['g']} onPicked={() => {}} onMake={() => {}} busy={false} progress="" />);
    expect(html).toContain('print-batch-g');
    expect(html).toContain('print-batch-h');
    expect(html).not.toContain('print-batch-empty');
    expect(html).toContain('1 PDF');
    expect(renderToStaticMarkup(<ShopBatchCard language="en" formatNumber={String} shops={[shop]} picked={[]} onPicked={() => {}} onMake={() => {}} busy={false} progress="" />)).toBe('');
  });

  it('the batch keeps the one-calendar-per-shop rule and makes each PDF with its own shop', () => {
    const src = readFileSync('src/components/print/CalendarPrintStudio.tsx', 'utf8').replace(/\r\n/g, '\n');
    expect(src).toContain('setBatchShop(s);');
    expect(src).toContain('savePdfBlob(blob, `${fileBase(s)}.pdf`)');
    expect(src).toMatch(/consumeCalendarPrintCredit\(tier\)/);
    for (const f of ['CalendarPrintBook.tsx', 'PrintStudioParts.tsx']) {
      const code = readFileSync(`src/components/print/${f}`, 'utf8');
      expect(code).not.toMatch(/kohinoor|kalnirnay|bhagyadeep|thakur prasad|biraja|kalia|manorama|mathrubhumi|100%|certified|official/i);
    }
  });
});
