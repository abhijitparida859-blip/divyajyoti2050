// Acharya Studio (20 Dec 2026): what a pandit or marriage bureau prints on their own PDFs. Only typed
// details are shown, every QR code says what it should, and nothing here claims to be certified.
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { AcharyaCardPage } from '../components/brand/AcharyaCardPage';
import { MILAN_COVER_PALETTES } from '../components/milan/MilanPdfCover';
import { BRAND_MESSAGES, BRAND_SERVICES, MAX_SERVICES, brandQrs, cleanServices, hasCardPage, inkBox, inkMask, isUpiId, printedBrand } from '../core/commerce/acharyaBrand';
import type { AcharyaBranding } from '../core/commerce/entitlementService';
import { generateQrMatrix } from '../core/qr/offlineQrGenerator';
import { readQr } from './fixtures/qrReader';

const read = (f: string) => fs.readFileSync(path.resolve(__dirname, '..', f), 'utf8').replace(/\r\n/g, '\n');
const blank: AcharyaBranding = { enabled: true, studioName: 'Test Kendra', astrologerName: '', phone: '', address: '', tagline: '' };
const draw = (patch: Partial<AcharyaBranding>, language: 'or' | 'hi' | 'en' = 'hi') =>
  renderToStaticMarkup(<AcharyaCardPage brand={{ ...blank, ...patch }} language={language} palette={MILAN_COVER_PALETTES.sindoor_gold} />);

describe('Acharya Studio', () => {
  it('shows only what was typed: an empty detail leaves nothing behind', () => {
    const html = draw({});
    expect(html).toContain('Test Kendra');
    for (const id of ['services', 'contact', 'qr', 'message', 'sign']) expect(html).not.toContain(`acharya-card-${id}`);
    const full = draw({ phone: '98765 43210', services: ['Vastu', ' Vastu ', ''], message: 'Shubh', signatureDataUrl: 'data:image/png;base64,AA' });
    for (const id of ['services', 'contact', 'qr', 'message', 'sign']) expect(full).toContain(`acharya-card-${id}`);
    expect(full.match(/>Vastu</g)).toHaveLength(1);
  });

  it('is drawn in three looks and three languages without any claim of its own', () => {
    for (const cardDesign of ['royal', 'cream', 'modern'] as const) {
      for (const language of ['or', 'hi', 'en'] as const) {
        const html = draw({ cardDesign, services: BRAND_SERVICES.slice(0, 5).map((s) => s[language]) }, language);
        expect(html).toContain(`data-card-design="${cardDesign}"`);
        expect(html.replace(/<[^>]*>/g, ' ')).not.toMatch(/certified|प्रमाणित|ପ୍ରମାଣିତ|100%/i);
      }
    }
    for (const s of [...BRAND_SERVICES, ...BRAND_MESSAGES]) for (const l of ['or', 'hi', 'en'] as const) expect(s[l].trim()).not.toBe('');
  });

  it('makes QR codes that read back as typed, and none from an unfinished detail', () => {
    const qrs = brandQrs({ ...blank, astrologerName: 'पं. नमूना शास्त्री', phone: '+91 98765 43210', upiId: 'namuna.1@okbank', website: 'example.com/pandit' });
    expect(qrs.map((q) => q.id)).toEqual(['whatsapp', 'upi', 'website']);
    for (const q of qrs) expect(readQr(generateQrMatrix(q.value)).text).toBe(q.value);
    expect(qrs[0].value).toBe('https://wa.me/919876543210');
    const upi = new URL(qrs[1].value);
    expect(upi.searchParams.get('pa')).toBe('namuna.1@okbank');
    expect(upi.searchParams.get('pn')).toBe('पं. नमूना शास्त्री');
    expect(brandQrs({ ...blank, phone: '98765', upiId: 'namuna@', website: 'my site' })).toEqual([]);
    expect(isUpiId('name@example.com')).toBe(false);
  });

  it('adds the page only when it has something to say, and the switch takes it away', () => {
    expect(hasCardPage(null)).toBe(false);
    expect(hasCardPage(blank)).toBe(false);
    expect(hasCardPage({ ...blank, phone: '98765 43210' })).toBe(true);
    expect(hasCardPage({ ...blank, phone: '98765 43210', cardPage: false })).toBe(false);
    expect(hasCardPage({ ...blank, studioName: ' ', phone: '98765 43210' })).toBe(false);
    // a pandit without a centre: the own name is enough, and is not printed twice
    const alone = { ...blank, studioName: '', astrologerName: 'Pt. Test', phone: '98765 43210' };
    expect(hasCardPage(alone)).toBe(true);
    expect(printedBrand(alone)).toMatchObject({ studioName: 'Pt. Test', astrologerName: '' });
    expect(printedBrand({ ...alone, studioName: 'Kendra' }).astrologerName).toBe('Pt. Test');
    expect(cleanServices(Array.from({ length: 20 }, (_, i) => `S${i}`))).toHaveLength(MAX_SERVICES);
  });

  it('finds the ink on paper that lies half in the shade, and says so when there is none', () => {
    const w = 320;
    const h = 200;
    // paper from bright (240) on the left to shaded (130) on the right
    const lum = new Float32Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) lum[y * w + x] = 240 - (110 * x) / w;
    expect(inkBox(inkMask(lum, w, h), w, h)).toBeNull();
    for (let x = 60; x < 260; x++) for (let y = 96; y < 102; y++) lum[y * w + x] = 35;
    const mask = inkMask(lum, w, h);
    expect(mask[98 * w + 70]).toBeGreaterThan(0.9);
    expect(mask[98 * w + 250]).toBeGreaterThan(0.9);
    expect(mask[20 * w + 300]).toBeLessThan(0.1);
    const box = inkBox(mask, w, h)!;
    expect(box.x).toBeGreaterThan(45);
    expect(box.x + box.w).toBeLessThan(275);
    expect(box.h).toBeLessThan(30);
  });

  it('is the last, unnumbered page of the Milan PDF and opens from one card', () => {
    const sheet = read('components/milan/MilanPrintSheet.tsx');
    expect(sheet).toContain('{acharyaBrand && hasCardPage(acharyaBrand) && (');
    // never scaled like the numbered pages: it carries the cover class
    expect(sheet).toContain('milan-sheet-page milan-sheet-cover milan-sheet-brand');
    expect(sheet.indexOf('milan-sheet-brand')).toBeGreaterThan(sheet.indexOf('milan-sheet-page-4'));
    expect(read('components/milan/MilanPdfStudio.tsx').match(/<AcharyaStudioScreen/g)).toHaveLength(1);
    const screen = read('components/brand/AcharyaStudioScreen.tsx');
    expect(screen).toContain("useBackToClose(true, 'djAcharyaStudio', onClose)");
    // an edit never switches printing back on once the pandit has switched it off
    // (the second one is the pandit's own tap on "Switch on")
    expect(screen.match(/enabled: true/g)).toHaveLength(2);
    // the way on is always in sight and opens the book on the pandit's own page
    for (const id of ['acharya-mini', 'acharya-next', 'acharya-see-book']) expect(screen).toContain(`data-testid="${id}"`);
    expect(read('components/milan/MilanMatchView.tsx')).toContain('startOnLast={bookOnOwnPage && !bookClosed}');
  });
});
