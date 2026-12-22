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

import { isSavedLocationGuess, saveUserLocation, LOCATION_GUESS_KEY } from '../core/geo/mobileLocationService';
import { isPhoneOutsideIndianTime } from '../components/onboarding/FirstLaunchSetup';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

describe('first launch: "Choose later" and phones abroad', () => {
  it('"Choose later" saves a stand-in marked as a guess; any real pick clears it', () => {
    const mem = new Map<string, string>();
    const fake = {
      getItem: (k: string) => (mem.has(k) ? mem.get(k)! : null),
      setItem: (k: string, v: string) => void mem.set(k, String(v)),
      removeItem: (k: string) => void mem.delete(k),
    };
    const g = globalThis as unknown as { localStorage?: unknown };
    const prev = g.localStorage;
    g.localStorage = fake;
    try {
      saveUserLocation(ALL_30_ODISHA_DISTRICTS[0], { guess: true });
      expect(mem.get(LOCATION_GUESS_KEY)).toBe('1');
      expect(isSavedLocationGuess()).toBe(true);
      saveUserLocation(ALL_30_ODISHA_DISTRICTS[6]);
      expect(isSavedLocationGuess()).toBe(false);
    } finally {
      g.localStorage = prev;
    }
    const setup = readFileSync(resolve(__dirname, '../components/onboarding/FirstLaunchSetup.tsx'), 'utf8');
    expect(setup).toMatch(/skipLocation = \(\) => finish\([^;]*, true\)/);
    const app = readFileSync(resolve(__dirname, '../App.tsx'), 'utf8');
    expect(app).toContain('<LocationGuessBanner');
  });

  it('a phone on a non-Indian clock gets the IST note', () => {
    expect(isPhoneOutsideIndianTime('Asia/Kolkata')).toBe(false);
    expect(isPhoneOutsideIndianTime('Asia/Calcutta')).toBe(false);
    expect(isPhoneOutsideIndianTime('Asia/Dubai')).toBe(true);
    expect(isPhoneOutsideIndianTime('America/New_York')).toBe(true);
  });
});
