import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it } from 'vitest';
import { I18nProvider } from '../localization/i18n';
import { generateQrMatrix } from '../core/qr/offlineQrGenerator';
import { readQr } from './fixtures/qrReader';
import { lampsFor, readAmount, SUPPORT_AMOUNTS, SUPPORT_PAYEE, supportReady, supportUpiLink } from '../core/support/support';
import { searchSettings } from '../components/settings/settingsIndex';
import { SevaMenu } from '../components/layout/SevaMenu';
import { searchTools } from '../core/search/appSearch';
import { SupportBody } from '../components/support/SupportScreen';

const read = (p: string) => readFileSync(resolve(__dirname, '..', '..', p), 'utf8').replace(/\r\n/g, '\n');
const PAYEE = { upiId: 'maker.test@okbank', name: 'Test Maker' };
const mem = new Map<string, string>();

const body = (language: 'or' | 'hi' | 'en', amount: number | null = 51, typed = '', opened = false) => {
  mem.set('divyajyoti_lang', language);
  return renderToStaticMarkup(
    <I18nProvider>
      <SupportBody payee={PAYEE} amount={amount} typed={typed} opened={opened} onPick={() => {}} onType={() => {}} />
    </I18nProvider>
  );
};

describe('Support the app', () => {
  beforeEach(() => {
    mem.clear();
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) },
    });
  });

  it('is hidden everywhere until a real UPI ID and the name of its owner are set', () => {
    expect(supportReady({ upiId: '', name: '' })).toBe(false);
    expect(supportReady({ upiId: 'not an id', name: 'Test Maker' })).toBe(false);
    expect(supportReady({ upiId: 'maker@okbank', name: ' ' })).toBe(false);
    expect(supportReady(PAYEE)).toBe(true);
    const menu = (support?: boolean) => renderToStaticMarkup(<SevaMenu language="hi" activeTab="panjika" onOpen={() => {}} support={support} />);
    expect(menu(false)).not.toContain('seva-support');
    expect(menu(true)).toContain('seva-support');
    const on = supportReady(SUPPORT_PAYEE);
    expect(menu().includes('seva-support')).toBe(on);
    expect(searchTools('donation').some((t) => t.id === 'support')).toBe(on);
    expect(searchSettings('donation').some((e) => e.id === 'support')).toBe(on);
  });

  it('reads amounts in three scripts and refuses anything that is not whole rupees up to 1,00,000', () => {
    expect(readAmount('51')).toBe(51);
    expect(readAmount('₹ 1,001')).toBe(1001);
    expect(readAmount('५१')).toBe(51);
    expect(readAmount('୧୦୧')).toBe(101);
    for (const bad of ['', '0', '-5', '10.5', 'abc', '100001', '9999999']) expect(readAmount(bad)).toBeNull();
  });

  it('the payment link names the person, the amount and rupees, and the QR code reads back to it', () => {
    expect(supportUpiLink(51, PAYEE)).toBe('upi://pay?pa=maker.test@okbank&pn=Test%20Maker&am=51.00&cu=INR&tn=DivyaJyoti%20app%20support');
    expect(supportUpiLink(null, PAYEE)).not.toContain('am=');
    for (const a of [null, ...SUPPORT_AMOUNTS, 100000]) {
      const link = supportUpiLink(a, PAYEE);
      expect(readQr(generateQrMatrix(link)).text).toBe(link);
    }
  });

  it('lights one lamp more for each step, seven at most', () => {
    expect(lampsFor(null)).toBe(1);
    expect(SUPPORT_AMOUNTS.map(lampsFor)).toEqual([2, 3, 4, 5, 6, 7]);
    expect(lampsFor(5000)).toBe(7);
    expect(body('en', 51).match(/data-lamp="lit"/g)).toHaveLength(4);
  });

  it('says plainly what the gift is and is not, in three languages, without mixing scripts', () => {
    expect(body('hi')).toContain('80G');
    expect(body('or')).toContain('80G');
    expect(body('en')).toContain('not a donation to a charity');
    expect(body('en')).toContain('Giving opens nothing extra');
    const words = (h: string) => h.replace(/<[^>]*>/g, ' ');
    expect(words(body('or'))).not.toMatch(/[\u0900-\u0963\u0966-\u097F]/);
    expect(words(body('hi'))).not.toMatch(/[\u0B00-\u0B7F]/);
    expect(words(body('en'))).not.toMatch(/[\u0900-\u0963\u0966-\u0B7F]/);
  });

  it('never claims a payment arrived, and asks for whole rupees when the amount is wrong', () => {
    const after = body('en', 51, '', true);
    expect(after).toContain('If you have sent it');
    expect(after).not.toMatch(/payment (received|successful)/i);
    expect(body('en', null, 'abc')).toContain('role="alert"');
  });

  it('says what the support is used for and stands where people look, never as a popup', () => {
    for (const l of ['or', 'hi', 'en'] as const) expect(body(l)).toContain('support-uses');
    const view = read('src/components/panjika/PanjikaView.tsx');
    expect(view.indexOf('panjika-support')).toBeGreaterThan(view.indexOf('<PanjikaMoreGrid'));
    expect(view).toContain('{supportReady() && <SupportCard');
    expect(read('src/components/support/SupportCard.tsx')).not.toMatch(/useEffect|setTimeout/);
  });

  it('gives nothing in return: no other part of the app knows about it', () => {
    const src = read('src/core/support/support.ts') + read('src/components/support/SupportScreen.tsx');
    expect(src).not.toMatch(/entitlementService|localStorage/);
    expect(read('public/privacy-policy.html')).toContain('support the maker of the app by UPI');
    expect(read('setup_android.cjs')).toContain('url.startsWith("upi://")');
  });
});
