import { createRequire } from 'node:module';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  buildReport,
  CRASH_REPORTS_KEY,
  MAX_REPORTS_PER_SESSION,
  reportWebError,
  resetCrashReportsForTests,
  saveCrashReportsOn,
  scrubStack,
  scrubText,
} from '../core/crash/crashReports';
import { CrashReportsSwitch } from '../components/settings/CrashReportsSwitch';

const ROOT = resolve(__dirname, '..', '..');
const read = (p: string) => readFileSync(resolve(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
const require = createRequire(import.meta.url);

function stubStorage() {
  const m = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => (m.has(k) ? m.get(k)! : null),
    setItem: (k: string, v: string) => void m.set(k, String(v)),
    removeItem: (k: string) => void m.delete(k),
  });
  return m;
}

function fakeWin(available = true) {
  const sent: Array<[string, string, string]> = [];
  const enabled: boolean[] = [];
  return {
    sent,
    enabled,
    win: {
      AndroidCrashBridge: {
        isAvailable: () => available,
        setEnabled: (on: boolean) => void enabled.push(on),
        reportWebError: (k: string, m: string, s: string) => void sent.push([k, m, s]),
      },
    },
  };
}

beforeEach(() => {
  stubStorage();
  resetCrashReportsForTests();
});
afterEach(() => vi.unstubAllGlobals());

describe('Crash reports never carry personal data', () => {
  it('cleans numbers, addresses and quoted words out of error texts', () => {
    const t = scrubText(
      'Bad birth "Abhijit Parida" on 14/08/1995 06:30 at 20.2961,85.8245 mail abhi@example.com https://x.in/a?b=1',
    );
    for (const bad of ['Abhijit', 'Parida', '1995', '06', '20.29', '85.82', 'abhi@', 'example', 'x.in']) {
      expect(t).not.toContain(bad);
    }
    expect(t.length).toBeLessThanOrEqual(160);
    // A quoted code name stays, so the fault can still be found.
    expect(scrubText("Cannot read properties of undefined (reading 'length')")).toContain("'length'");
  });

  it('keeps only function names and code places of a stack', () => {
    const stack = [
      'TypeError: x is not a function',
      '    at renderTithi (https://appassets.androidplatform.net/assets/public/assets/index-Ab12.js:3:4567)',
      '    at https://appassets.androidplatform.net/assets/KundaliRenderer-Cd34.js:10:20',
      '    at some text with Abhijit 1995',
    ].join('\n');
    const s = scrubStack(stack);
    expect(s).toBe('renderTithi /assets/index-Ab12.js:3:4567\n? /assets/KundaliRenderer-Cd34.js:10:20');
    expect(s).not.toContain('Abhijit');
  });

  it('turns an error into kind, cleaned message and stack', () => {
    const e = new RangeError('Invalid time 25:61 for Ravi');
    const r = buildReport(e);
    expect(r.kind).toBe('RangeError');
    expect(r.message).not.toMatch(/\d/);
  });
});

describe('Sending', () => {
  it('sends nothing outside the Android app or before Firebase is set up', () => {
    expect(reportWebError(new Error('a'), {})).toBe(false);
    const off = fakeWin(false);
    expect(reportWebError(new Error('a'), off.win)).toBe(false);
    expect(off.sent).toHaveLength(0);
  });

  it('sends once per error, at most a few per session, and never when switched off', () => {
    const { win, sent, enabled } = fakeWin(true);
    const sameFault = () => new Error('boom'); // the same fault thrown again (same code place)
    expect(reportWebError(sameFault(), win)).toBe(true);
    expect(reportWebError(sameFault(), win)).toBe(false);
    for (let i = 0; i < 20; i++) reportWebError(new Error(`other kind ${'x'.repeat(i + 1)}`), win);
    expect(sent.length).toBe(MAX_REPORTS_PER_SESSION);

    resetCrashReportsForTests();
    saveCrashReportsOn(false, win);
    expect(localStorage.getItem(CRASH_REPORTS_KEY)).toBe('off');
    expect(enabled).toEqual([false]);
    expect(reportWebError(new Error('new one'), win)).toBe(false);
  });
});

describe('Settings switch', () => {
  it('shows only when crash reports can be sent', () => {
    expect(renderToStaticMarkup(<CrashReportsSwitch language="en" available={false} />)).toBe('');
    const html = renderToStaticMarkup(<CrashReportsSwitch language="hi" available />);
    expect(html).toContain('settings-crash-reports');
    expect(html).toContain('aria-checked="true"');
    expect(html).toContain('कुण्डली');
  });
});

describe('Android side', () => {
  const { readFirebaseConfig } = require('../../native/android/firebaseConfig.cjs');
  const dir = mkdtempSync(join(tmpdir(), 'djfb-'));
  const file = (name: string, body: string) => {
    const p = join(dir, name);
    writeFileSync(p, body);
    return p;
  };

  it('stays off without the Firebase file, with a broken file or a file for another app', () => {
    expect(readFirebaseConfig(join(dir, 'none.json')).on).toBe(false);
    expect(readFirebaseConfig(file('bad.json', '{oops')).reason).toBe('not-json');
    const other = { client: [{ client_info: { android_client_info: { package_name: 'in.kaliapanjika.pro' } } }] };
    expect(readFirebaseConfig(file('other.json', JSON.stringify(other))).reason).toBe('other-package');
    const ok = { client: [{ client_info: { android_client_info: { package_name: 'in.divyajyoti.panchang' } } }] };
    expect(readFirebaseConfig(file('ok.json', JSON.stringify(ok))).on).toBe(true);
  });

  it('adds Firebase to the build only when the file is there, with collection off until the user choice is read', () => {
    const setup = read('setup_android.cjs');
    expect(setup).toContain("firebase.on ? 'CrashReports.on.java' : 'CrashReports.off.java'");
    expect(setup).toMatch(/firebase\.on \? `\n\s+id 'com\.google\.gms\.google-services'/);
    expect(setup).toContain('firebase_crashlytics_collection_enabled');
    expect(setup).toContain('"AndroidCrashBridge"');
    const on = read('native/android/crash/CrashReports.on.java');
    expect(on).not.toMatch(/setUserId|setCustomKey/);
    expect(on).toContain('deleteUnsentReports');
    expect(read('native/android/crash/CrashReports.off.java')).toContain('return false;');
  });

  it('is named in the privacy policy with the off switch', () => {
    const policy = read('public/privacy-policy.html');
    expect(policy).toContain('Firebase Crashlytics');
    expect(policy).toContain('Send crash reports');
  });
});
