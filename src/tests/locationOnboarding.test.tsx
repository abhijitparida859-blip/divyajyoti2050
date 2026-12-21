import { describe, it, expect } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { GPS_BROWSER_DENIED_HELP, GPS_FAIL_TEXT, gpsFailHelp, type GpsFailReason } from '../core/geo/deviceLocation';
import { ALL_30_ODISHA_DISTRICTS } from '../core/geo/mobileLocationService';
import { AllIndiaLocationPickerModal } from '../components/calendar/AllIndiaLocationPickerModal';

describe('first-launch location fixes (21 Dec 2026)', () => {
  it('a refused permission in a web browser points to the browser lock icon, not phone app settings', () => {
    for (const lang of ['or', 'hi', 'en'] as const) {
      expect(gpsFailHelp('denied', false)[lang]).toBe(GPS_BROWSER_DENIED_HELP[lang]);
      expect(gpsFailHelp('denied', false)[lang]).not.toContain('Apps');
      expect(gpsFailHelp('denied', true)[lang]).toBe(GPS_FAIL_TEXT.denied.help[lang]);
      expect(GPS_BROWSER_DENIED_HELP[lang]).not.toMatch(/\p{Extended_Pictographic}/u);
    }
    const others: GpsFailReason[] = ['unavailable', 'timeout', 'unsupported', 'insecure'];
    for (const r of others) expect(gpsFailHelp(r, false)).toBe(GPS_FAIL_TEXT[r].help);
  });

  it('the place picker hides "Now: …" while nothing has been chosen yet', () => {
    const base = {
      open: true,
      language: 'hi' as const,
      currentLocation: ALL_30_ODISHA_DISTRICTS[0],
      onSelectLocation: () => {},
      onClose: () => {},
    };
    expect(renderToStaticMarkup(<AllIndiaLocationPickerModal {...base} />)).toContain('अभी:');
    expect(renderToStaticMarkup(<AllIndiaLocationPickerModal {...base} showCurrent={false} />)).not.toContain('अभी:');
  });
});
