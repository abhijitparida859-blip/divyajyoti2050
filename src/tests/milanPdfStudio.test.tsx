// The PDF and sharing part of Kundali Milan (20 Dec 2026): one home for phones and wide screens,
// one "Send" button, no word that a file is attached, and a print that really has sheets.
import { afterEach, describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MILAN_PDF_EDITIONS, MilanPdfStudio, milanShareLink, type MilanPdfStudioProps } from '../components/milan/MilanPdfStudio';
import { milanCoverContents } from '../components/milan/MilanPdfCover';
import { entitlementService } from '../core/commerce/entitlementService';
import { setFreeForNowForTests } from '../core/commerce/freeForNow';

const read = (f: string) => fs.readFileSync(path.resolve(__dirname, '..', f), 'utf8').replace(/\r\n/g, '\n');
const view = read('components/milan/MilanMatchView.tsx');

const base: MilanPdfStudioProps = {
  language: 'hi',
  formatNumber: String,
  edition: 'grantha_4p',
  onEdition: () => {},
  editionTag: () => null,
  theme: 'sindoor_gold',
  themes: [{ id: 'sindoor_gold', dot: '', label: { or: 'ସିନ୍ଦୂର', hi: 'सिंदूर', en: 'Sindoor' } }],
  onTheme: () => {},
  busy: 'none',
  onBook: () => {},
  onSave: () => {},
  onShare: () => {},
  onPrint: () => {},
  saved: null,
  onSendSaved: () => {},
  onOpenApp: () => {},
  brand: { enabled: false, studioName: '', astrologerName: '', phone: '', address: '', tagline: '' },
  onBrand: () => {},
  brandPack: null,
};
const draw = (patch: Partial<MilanPdfStudioProps> = {}) => renderToStaticMarkup(<MilanPdfStudio {...base} {...patch} />);

afterEach(() => setFreeForNowForTests({}));

describe('Kundali Milan: PDF and sharing', () => {
  it('offers three PDFs whose page counts are those of the PDF, and four buttons', () => {
    for (const ed of MILAN_PDF_EDITIONS) {
      expect(milanCoverContents(ed.id, 'en')).toHaveLength(ed.pages);
    }
    for (const language of ['or', 'hi', 'en'] as const) {
      const html = draw({ language });
      for (const ed of MILAN_PDF_EDITIONS) expect(html).toContain(`milan-edition-${ed.id}`);
      for (const a of ['book', 'save', 'share', 'print']) expect(html).toContain(`milan-pdf-${a}`);
      // WhatsApp, Telegram and Gmail are inside the phone's own list; they show only when it is missing
      expect(html).not.toContain('milan-open-');
    }
  });

  it('never says that a file is attached when it was only saved', () => {
    const html = draw({ saved: { canSend: false } });
    expect(html).toContain('ख़ुद जोड़ें');
    for (const app of ['whatsapp', 'telegram', 'gmail'] as const) {
      expect(html).toContain(`milan-open-${app}`);
      expect(decodeURIComponent(milanShareLink(app, 'A & B'))).toContain('A & B');
    }
    expect(html).not.toContain('milan-pdf-send-again');
    expect(draw({ saved: { canSend: true } })).toContain('milan-pdf-send-again');
    expect(view).not.toMatch(/संलग्न|ସଂଲଗ୍ନ|PDF "\$\{fileName\}" attached/);
  });

  it('prints only once the sheets are there: Print opens the book first', () => {
    const body = view.slice(view.indexOf('const executePrint'), view.indexOf('const downloadPdf'));
    expect(body.indexOf(".dj-book-source .milan-sheet-page")).toBeGreaterThan(-1);
    expect(body.indexOf('setIsPrintOpen(true)')).toBeLessThan(body.indexOf('printNow();'));
  });

  it('puts the pandit’s name on the PDF while the app is free', () => {
    setFreeForNowForTests({ allFree: true, adsOff: true });
    const quota = entitlementService.getKundaliPanditQuota();
    expect(quota.hasUnlimited).toBe(true);
    expect(view).toContain('panditQuota.hasUnlimited ? entitlementService.updateAcharyaBranding(patch)');
    entitlementService.updateAcharyaBranding({ studioName: 'Shri Test Kendra', enabled: true });
    expect(entitlementService.getActiveAcharyaBranding()?.studioName).toBe('Shri Test Kendra');
    entitlementService.updateAcharyaBranding({ enabled: false });
    expect(entitlementService.getActiveAcharyaBranding()).toBeNull();
    entitlementService.updateAcharyaBranding({ studioName: '' });
  });

  it('is drawn once on every screen size and shows no price while the app is free', () => {
    expect(view.match(/<MilanPdfStudio/g)).toHaveLength(1);
    expect(view).toContain('if (isAppAllFree()) return null;');
    expect(draw()).not.toContain('₹');
    expect(draw({ editionTag: () => ({ text: '₹49', ready: false }) })).toContain('₹49');
  });
});
