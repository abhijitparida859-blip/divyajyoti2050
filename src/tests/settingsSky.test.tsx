// Settings with the sky of the user's place: no old tool lost, true colours, true times, true words.
import { existsSync, readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { I18nProvider } from '../localization/i18n';
import { AboutAppBody } from '../components/settings/AboutAppSheet';
import { BellPicker } from '../components/settings/BellPicker';
import { MorningSun, minutesOf, sunPlace, timeAtX, timeIndex } from '../components/settings/MorningSun';
import { PROFILE_SIGNS, isUnnamed, signOf } from '../components/settings/ProfileFace';
import { TextSizer, ThemeMirrors } from '../components/settings/ThemeMirror';
import { TraditionPicker } from '../components/settings/TraditionPicker';
import { SETTING_ENTRIES, searchSettings } from '../components/settings/settingsIndex';
import { greetingAt, placeLine, skyNowAt } from '../components/settings/settingsSky';
import { MIRROR_COLOURS } from '../components/settings/themeMirrorColours';
import { SACRED_RINGTONE_CATALOG } from '../core/audio/sacredRingtoneEngine';
import { MORNING_TIMES } from '../core/daily/dailyReminders';
import { TEXT_SIZES, THEMES } from '../core/ui/appearance';
import { androidBell } from '../../scripts/build_notification_sounds';

const root = resolve(__dirname, '../..');
const read = (p: string) => readFileSync(resolve(root, p), 'utf8').replace(/\r\n/g, '\n');
const files = {
  sheet: read('src/components/settings/SettingsSheet.tsx'),
  home: read('src/components/settings/SettingsHome.tsx'),
  account: read('src/components/commerce/AccountVaultModal.tsx'),
  profile: read('src/components/commerce/WelcomeOnboardingModal.tsx'),
  paid: read('src/components/commerce/PaidAccountCaptureModal.tsx'),
  index: read('src/components/settings/settingsIndex.ts'),
};
const page = (el: React.ReactElement) => renderToStaticMarkup(<I18nProvider>{el}</I18nProvider>);

const kept = new Map<string, string>();
beforeEach(() => {
  kept.clear();
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => kept.get(k) ?? null,
    setItem: (k: string, v: string) => void kept.set(k, v),
    removeItem: (k: string) => void kept.delete(k),
  });
});
afterEach(() => vi.unstubAllGlobals());

describe('nothing of the old Settings is lost', () => {
  it('every old tool still has its button or its page', () => {
    const all = files.sheet + files.home + read('src/components/settings/ThemeMirror.tsx') + read('src/components/settings/BellPicker.tsx') + read('src/components/settings/AboutAppSheet.tsx') + read('src/components/book/BookSettings.tsx');
    for (const id of [
      'settings-profile', 'settings-search', 'settings-language-${', 'settings-city-btn', 'settings-gps-btn', 'settings-theme-${', 'settings-text-${',
      'settings-zoom-lens', 'settings-page-turn-${', 'settings-page-turn-speed', 'settings-notify-web', 'settings-morning', 'settings-family-dates',
      'settings-open-family', 'settings-open-planner', 'settings-backup-btn', 'settings-replay-tour', 'settings-feedback-btn', 'settings-support-btn',
      'settings-about-btn', 'about-privacy-link', 'about-credits-btn',
    ]) expect(all, id).toContain(id);
    for (const part of ['<TraditionPicker', '<ReminderPermissionCard', '<KeptOnPhone', '<DeleteDataCard', '<CrashReportsSwitch', 'THREE_D_QUALITIES.map', '<BellPicker', '<BackupSheet', '<FeedbackSheet', '<AboutAppSheet']) {
      expect(files.sheet, part).toContain(part);
    }
    // the account window: saved Kundalis, purchases and restoring them, friends, Acharya Studio, plans
    for (const id of ['account-vault-open', 'account-vault-remove', 'account-vault-search', 'account-restore', 'account-invite', 'account-tab-acharya', 'account-tab-plans', 'account-orders']) {
      expect(files.account, id).toContain(id);
    }
  });

  it('search still finds every one of them by its own name', () => {
    expect(SETTING_ENTRIES.length).toBe(24);
    for (const e of SETTING_ENTRIES.filter((x) => x.id !== 'support')) {
      for (const name of [e.label.or, e.label.hi, e.label.en]) expect(searchSettings(name).map((h) => h.id), name).toContain(e.id);
    }
    expect(searchSettings('restore').map((h) => h.id)).toEqual(expect.arrayContaining(['purchases', 'backup']));
    expect(searchSettings('source')[0]?.id).toBe('sources');
  });
});

describe('the sky and the greeting', () => {
  it('writes the state once only', () => {
    expect(placeLine('Thiruvananthapuram (Kerala)', 'Kerala')).toBe('Thiruvananthapuram (Kerala)');
    expect(placeLine('तिरुवनंतपुरम (केरल)', 'केरल')).toBe('तिरुवनंतपुरम (केरल)');
    expect(placeLine('Cuttack', 'Odisha')).toBe('Cuttack, Odisha');
    expect(placeLine('Chandigarh', 'Chandigarh')).toBe('Chandigarh');
    expect(placeLine('Cuttack', '')).toBe('Cuttack');
  });

  it('greets by the hour, and never says good morning at night', () => {
    const at = (h: number) => greetingAt(h * 60).en;
    expect([1, 3, 4, 11, 12, 16, 17, 20, 21, 23].map(at)).toEqual(['Namaste', 'Namaste', 'Good morning', 'Good morning', 'Namaste', 'Namaste', 'Good evening', 'Good evening', 'Namaste', 'Namaste']);
  });

  it('names no place while the user has picked none', () => {
    const s = skyNowAt(new Date('2026-12-23T10:00:00+05:30'));
    expect(s.place).toBeNull();
    expect(s.stateEn).toBe('');
    expect(s.tithiKey).toBeTruthy();
    expect(s.rise).toBeLessThan(s.set);
    expect(files.profile).not.toContain("'Puri");
  });

  it('asks for a city before it names a tradition', () => {
    const html = page(<TraditionPicker language="en" onPicked={() => undefined} onChooseCity={() => undefined} />);
    expect(html).toContain('settings-tradition-none');
    expect(html).not.toContain('Odia');
  });
});

describe('Darpan: the themes and the letters', () => {
  it('draws each theme in the very colours of index.css', () => {
    const css = read('src/index.css');
    expect(Object.keys(MIRROR_COLOURS).sort()).toEqual(THEMES.map((t) => t.id).sort());
    for (const t of THEMES) {
      const body = [...css.matchAll(new RegExp(`:root\\[data-dj-theme='${t.id}'\\] \\{([^}]*)\\}`, 'g'))].map((m) => m[1]).find((b) => b.includes('--dj-bg:'))!;
      const at = (n: string) => body.match(new RegExp(`--dj-${n}:\\s*([\\d ]+);`))?.[1].trim();
      const k = MIRROR_COLOURS[t.id];
      expect([k.bg, k.surface, k.surface2, k.line, k.text, k.muted, k.accent], t.id).toEqual(['bg', 'surface', 'surface-2', 'line', 'text', 'muted', 'accent'].map(at));
    }
  });

  it.each(['or', 'hi', 'en'] as const)('%s: nine pictures, four sizes, a real line', (lang) => {
    kept.set('divyajyoti_lang', lang);
    const themes = page(<ThemeMirrors />);
    for (const t of THEMES) expect(themes).toContain(`data-testid="settings-theme-${t.id}"`);
    const text = page(<TextSizer />);
    for (const t of TEXT_SIZES) expect(text).toContain(`data-testid="settings-text-${t.id}"`);
    expect(text).toContain('settings-text-slider');
    expect(themes + text).not.toMatch(/NaN|undefined|nameKey/);
  });
});

describe('the Sun that sets the time of the morning note', () => {
  it('every time has its own place, from left to right and rising', () => {
    const places = MORNING_TIMES.map((_, i) => sunPlace(i));
    for (let i = 1; i < places.length; i++) {
      expect(places[i][0]).toBeGreaterThan(places[i - 1][0] + 40);
      expect(places[i][1]).toBeLessThan(places[i - 1][1]);
    }
    MORNING_TIMES.forEach((t, i) => {
      expect(timeAtX(places[i][0] / 320)).toBe(t);
      expect(timeIndex(t)).toBe(i);
    });
    expect(timeAtX(-1)).toBe(MORNING_TIMES[0]);
    expect(timeAtX(2)).toBe(MORNING_TIMES[MORNING_TIMES.length - 1]);
    expect(minutesOf('06:30')).toBe(390);
  });

  it('can be used without dragging', () => {
    const html = page(<MorningSun />);
    expect(html).toContain('role="slider"');
    expect(html).toContain('aria-valuetext');
  });
});

describe('the six sounds', () => {
  it('stand in Settings as bells, and the same six ring the notes of the Android app', () => {
    const html = page(<BellPicker language="hi" />);
    for (const t of SACRED_RINGTONE_CATALOG) {
      expect(html).toContain(`data-testid="settings-bell-${t.id}"`);
      expect(html).toContain(t.name.hi);
      const wav = resolve(root, `native/android/res/raw/dj_bell_${t.id}.wav`);
      expect(existsSync(wav), t.id).toBe(true);
      expect(readFileSync(wav).subarray(0, 4).toString('latin1')).toBe('RIFF');
      expect(statSync(wav).size).toBeLessThan(150_000);
    }
    expect((html.match(/aria-pressed="true"/g) || []).length).toBe(1);
    // The file of the notification is the very bell of the picker (else: npx vite-node scripts/build_notification_sounds.ts)
    for (const t of SACRED_RINGTONE_CATALOG) {
      const file = readFileSync(resolve(root, `native/android/res/raw/dj_bell_${t.id}.wav`));
      const now = Buffer.from(androidBell(t));
      expect(file.length, t.id).toBe(now.length);
      let far = 0;
      for (let i = 44; i < file.length; i += 2) far = Math.max(far, Math.abs(file.readInt16LE(i) - now.readInt16LE(i)));
      expect(far, t.id).toBeLessThan(4);
    }
    expect(read('native/android/java/AlarmNotifier.java')).toContain('dj_bell_');
    expect(read('setup_android.cjs')).toContain('raw');
    // Both callers give the picked sound, else the app does not compile
    expect(read('setup_android.cjs')).toMatch(/ensureReminderChannel\(MainActivity\.this, .*"sound"/);
  });
});

describe('only true words', () => {
  it('no cloud sync, no sign-in that checks nothing, no made-up safety', () => {
    for (const [name, text] of Object.entries(files)) {
      expect(text, name).not.toMatch(/[Cc]loud sync|क्लाउड|କ୍ଲାଉଡ|\bOTP\b|verified account|Sandbox|\bUID\b/);
      if (name !== 'paid') expect(text, name).not.toMatch(/🪷|text-\[\d+px\]/u);
    }
    expect(files.account + files.profile).not.toMatch(/signInAccount|\b(slate|amber|indigo|emerald|rose)-\d{2,3}\b/);
  });

  it('removing a saved Kundali asks first', () => {
    expect(files.account.indexOf('account-vault-ask')).toBeGreaterThan(0);
    expect(files.account.match(/deleteVaultProfile/g)).toHaveLength(1);
  });

  it('names the sources with their licences, in Settings itself', () => {
    const src = read('src/components/settings/SourcesSheet.tsx');
    for (const s of ['India Post', 'GODL-India', 'GeoNames', 'CC BY 4.0', 'NASA/JPL', 'Brihat Jataka', 'Noto Fonts', 'MIT']) expect(src).toContain(s);
    expect(page(<AboutAppBody />)).toContain('about-credits-btn');
  });

  it('knows a saved sign, the old chakra too, and an unnamed user', () => {
    expect(PROFILE_SIGNS.map((s) => signOf(s))).toEqual([...PROFILE_SIGNS]);
    expect(signOf('chakra')).toBe('surya');
    expect(signOf('')).toBeNull();
    expect(isUnnamed({ isGuest: true, displayName: 'Guest' })).toBe(true);
    expect(isUnnamed({ isGuest: true, displayName: 'Mira' })).toBe(false);
  });
});
