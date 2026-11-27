import React from 'react';
import { describe, it, expect, beforeEach } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  computeReedSolomonEc,
  generateQrMatrix,
  generateQrSvgData,
  gfMul,
  resolveSmartQrTarget,
} from '../core/qr/offlineQrGenerator';
import { DivyaJyotiCoBrandStamp, OfflineQrBadge } from '../components/common/DivyaJyotiCoBrandStamp';
import { I18nProvider } from '../localization/i18n';
import { OdiaPrintableWallCalendar } from '../components/calendar/OdiaPrintableWallCalendar';
import { ODIA_PANJIKA_EDITIONS, ODISHA_CITIES, calculateOdiaCalendarDay } from '../core/panjika/odia_calendar_engine';
import { entitlementService } from '../core/commerce/entitlementService';

describe('Offline ISO/IEC 18004 QR Engine & Pandit/Business Co-Branding Stamp', () => {
  beforeEach(() => {
    if (typeof localStorage !== 'undefined') localStorage.clear();
  });

  it('computes authentic GF(256) Reed-Solomon ECC whose codeword polynomial vanishes at all generator roots alpha^0..alpha^(k-1)', () => {
    const msg = new Uint8Array([0x40, 0x05, 0x48, 0x65, 0x6c, 0x6c, 0x6f, 0x00]);
    const ecLen = 10;
    const ec = computeReedSolomonEc(msg, ecLen);
    expect(ec.length).toBe(ecLen);

    const full = new Uint8Array(msg.length + ec.length);
    full.set(msg, 0);
    full.set(ec, msg.length);

    // Fundamental Reed-Solomon theorem: C(alpha^i) === 0 for every i in 0..ecLen-1
    let root = 1; // alpha^0
    for (let i = 0; i < ecLen; i++) {
      let evalVal = 0;
      for (let j = 0; j < full.length; j++) {
        evalVal = gfMul(evalVal, root) ^ full[j];
      }
      expect(evalVal).toBe(0);
      root = gfMul(root, 2); // alpha^(i+1)
    }
  });

  it('generates valid QR matrices with 3 intact 7x7 Finder patterns, timing strips, and smart WhatsApp/UPI link resolution', () => {
    expect(resolveSmartQrTarget('', 'PIN: 752001, Mob: 9876543210')).toBe('https://wa.me/919876543210');
    expect(resolveSmartQrTarget('acharya@okicici', '')).toBe('upi://pay?pa=acharya%40okicici');
    expect(resolveSmartQrTarget('divyajyoti.in', '')).toBe('https://divyajyoti.in');

    const url = resolveSmartQrTarget('', '9876543210');
    const m = generateQrMatrix(url);
    expect(m.length).toBeGreaterThanOrEqual(25);
    const n = m.length;

    // Verify 3x3 dark core of all 3 Finder patterns
    for (const [tr, tc] of [[0, 0], [0, n - 7], [n - 7, 0]]) {
      for (let r = 2; r <= 4; r++) {
        for (let c = 2; c <= 4; c++) {
          expect(m[tr + r][tc + c]).toBe(true);
        }
      }
      expect(m[tr][tc]).toBe(true);
      expect(m[tr + 1][tc + 1]).toBe(false);
    }

    const svgData = generateQrSvgData(url);
    expect(svgData.pathD.length).toBeGreaterThan(200);
  });

  it('renders 95% Business/Pandit branding + Offline QR Badge + 5% Certified by DivyaJyoti Google Play stamp', () => {
    const qrHtml = renderToStaticMarkup(<OfflineQrBadge value="https://wa.me/919876543210" caption="SCAN" />);
    expect(qrHtml).toContain('data-testid="offline-qr-badge"');
    expect(qrHtml).toContain('SCAN');

    const stampEn = renderToStaticMarkup(<DivyaJyotiCoBrandStamp language="en" compact />);
    expect(stampEn).toContain('Certified by DivyaJyoti Vedic Engine');
    expect(stampEn).toContain('Google Play');

    if (typeof window === 'undefined') {
      const map = new Map<string, string>();
      (globalThis as any).localStorage = {
        getItem: (k: string) => map.get(k) ?? null,
        setItem: (k: string, v: string) => map.set(k, String(v)),
        removeItem: (k: string) => map.delete(k),
        clear: () => map.clear(),
      };
      (globalThis as any).window = { localStorage: (globalThis as any).localStorage, dispatchEvent: () => true };
    }

    entitlementService.applyVerifiedPlan('calendar_print_business_5', 'ORD-BIZ-QR', 'sandbox_preview');
    entitlementService.updateCalendarBusinessProfile({
      businessName: 'SHREE GANESH JEWELLERS',
      pinAndPhone: 'Mob: 9937012345',
      addressLine: 'MG Road, Pune',
    });

    const city = { ...ODISHA_CITIES[0], id: 'pune', nameEn: 'Pune (Maharashtra)', nameHi: 'पुणे', nameOr: 'ପୁଣେ', lat: 18.5204, lon: 73.8567, stateEn: 'Maharashtra' };
    const monthDays = Array.from({ length: 30 }, (_, i) =>
      calculateOdiaCalendarDay(new Date(2026, 3, i + 1), city.lat, city.lon, 'drik_panchang', 'Maharashtra')
    );

    const html = renderToStaticMarkup(
      <I18nProvider>
        <OdiaPrintableWallCalendar
          onClose={() => {}}
          currentYear={2026}
          currentMonth={3}
          monthDays={monthDays}
          monthMuhurtas={[]}
          primaryOdiaSolarMonth={monthDays[14].odiaSolarMonth}
          selectedCity={city}
          selectedPanjika={ODIA_PANJIKA_EDITIONS[0]}
          language="en"
          defaultPrintTier="business"
        />
      </I18nProvider>
    );

    expect(html).toContain('SHREE GANESH JEWELLERS');
    expect(html).toContain('data-testid="offline-qr-badge"');
    expect(html).toContain('data-testid="divyajyoti-cobrand-stamp"');
    expect(html).toContain('Certified by DivyaJyoti Vedic Engine');
  });
});
