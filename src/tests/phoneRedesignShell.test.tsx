import React from 'react';
import { describe, it, expect, beforeEach } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import App from '../App';
import { I18nProvider } from '../localization/i18n';
import { BottomNav, MORE_ITEMS } from '../components/layout/BottomNav';
import { Header } from '../components/layout/Header';
import {
  APPEARANCE_STORAGE_KEY,
  THEMES,
  TEXT_SIZES,
  THREE_D_QUALITIES,
  getTextScale,
  loadAppearance,
  saveAppearance,
  getSafePixelRatio,
} from '../core/ui/appearance';
import { FIRST_LAUNCH_SETUP_KEY, isFirstLaunchSetupDone, isFirstLaunchSetupNeeded, markFirstLaunchSetupDone } from '../core/ui/firstLaunch';
import { getRepresentativeLocationForState } from '../core/geo/mobileLocationService';
import { inferStateFromLocation } from '../core/panjika/odia_calendar_engine';

function installMemoryStorages() {
  const mkStore = () => {
    const map = new Map<string, string>();
    return {
      get length() { return map.size; },
      clear() { map.clear(); },
      getItem(k: string) { return map.has(k) ? map.get(k)! : null; },
      key(i: number) { return Array.from(map.keys())[i] ?? null; },
      removeItem(k: string) { map.delete(k); },
      setItem(k: string, v: string) { map.set(k, String(v)); },
    } as Storage;
  };
  (globalThis as unknown as { localStorage: Storage }).localStorage = mkStore();
  (globalThis as unknown as { sessionStorage: Storage }).sessionStorage = mkStore();
}

const DEVANAGARI = /[ऀ-ॿ]/;
const ODIA = /[଀-୿]/;

describe('Phone redesign shell: themes, text size, 3D quality, bottom nav, first launch', () => {
  beforeEach(() => installMemoryStorages());

  it('offers exactly 6 themes (3 dark + 3 light), 4 text sizes and 3 3D levels with trilingual labels', () => {
    expect(THEMES).toHaveLength(6);
    expect(THEMES.filter((t) => t.mode === 'dark')).toHaveLength(3);
    expect(THEMES.filter((t) => t.mode === 'light')).toHaveLength(3);
    expect(TEXT_SIZES.map((t) => t.id)).toEqual(['sm', 'md', 'lg', 'xl']);
    expect(THREE_D_QUALITIES.map((q) => q.id)).toEqual(['auto', 'full', 'lite']);
    for (const item of [...THEMES, ...TEXT_SIZES, ...THREE_D_QUALITIES]) {
      expect(ODIA.test(item.label.or)).toBe(true);
      expect(DEVANAGARI.test(item.label.hi)).toBe(true);
      expect(DEVANAGARI.test(item.label.or)).toBe(false);
      expect(item.label.en.length).toBeGreaterThan(0);
    }
  });

  it('defaults to Divine Night + normal text, saves choices, and ignores corrupted storage', () => {
    expect(loadAppearance()).toEqual({ theme: 'divya-raat', textSize: 'md', threeD: 'auto' });
    saveAppearance({ theme: 'gangajal', textSize: 'xl' });
    expect(loadAppearance()).toEqual({ theme: 'gangajal', textSize: 'xl', threeD: 'auto' });
    expect(getTextScale('xl')).toBe(1.25);
    localStorage.setItem(APPEARANCE_STORAGE_KEY, JSON.stringify({ theme: 'neon', textSize: 'huge', threeD: 'ultra' }));
    expect(loadAppearance()).toEqual({ theme: 'divya-raat', textSize: 'md', threeD: 'auto' });
    localStorage.setItem(APPEARANCE_STORAGE_KEY, '{not json');
    expect(loadAppearance().theme).toBe('divya-raat');
  });

  it('caps WebGL pixel ratio to 1 in Lite mode and never goes below 1', () => {
    saveAppearance({ threeD: 'lite' });
    expect(getSafePixelRatio(2)).toBe(1);
    saveAppearance({ threeD: 'full' });
    expect(getSafePixelRatio(2)).toBeGreaterThanOrEqual(1);
    expect(getSafePixelRatio(2)).toBeLessThanOrEqual(2);
  });

  it('renders the 5-button bottom nav and 5 "More" services in all 3 languages without script leaks', () => {
    expect(MORE_ITEMS.map((m) => m.id).sort()).toEqual(['cosmos', 'mala', 'meditation', 'milan', 'palm']);
    for (const lang of ['or', 'hi', 'en'] as const) {
      localStorage.setItem('divyajyoti_lang', lang);
      const html = renderToStaticMarkup(
        <I18nProvider>
          <BottomNav activeTab="panjika" onSelectTab={() => {}} onOpenSettings={() => {}} />
        </I18nProvider>
      );
      const visible = html.replace(/<[^>]+>/g, ' ');
      expect(html).toContain('data-testid="dj-bottom-nav"');
      expect((html.match(/<button/g) || []).length).toBe(5);
      // The Planner sits in the middle as the raised round button
      expect([...html.matchAll(/data-tour="nav-([a-z]+)"/g)].map((m) => m[1])).toEqual(['panjika', 'calendar', 'todo', 'jataka', 'more']);
      expect((html.match(/data-testid="nav-centre-disc"/g) || []).length).toBe(1);
      if (lang === 'or') expect(DEVANAGARI.test(visible)).toBe(false);
      if (lang === 'hi') expect(ODIA.test(visible)).toBe(false);
      if (lang === 'en') expect(DEVANAGARI.test(visible) || ODIA.test(visible)).toBe(false);
    }
  });

  it('header shows Settings and city chip (no old 9-tab scroll strip) for every language', () => {
    for (const lang of ['or', 'hi', 'en'] as const) {
      localStorage.setItem('divyajyoti_lang', lang);
      const html = renderToStaticMarkup(
        <I18nProvider>
          <Header />
        </I18nProvider>
      );
      expect(html).toContain('data-testid="header-settings-btn"');
      expect(html).toContain('data-testid="header-location-btn"');
      expect(html).not.toContain('nav-scroll-container');
    }
    const appHtml = renderToStaticMarkup(<App />);
    expect(appHtml).not.toContain('nav-scroll-container');
    // Aaj (Panjika) is redesigned with theme tokens; pages not yet redesigned still get dj-legacy-page.
    expect(appHtml).toContain('class="dj-page ');
    expect(appHtml).not.toContain('dj-legacy-page');
  });

  it('first-launch setup is skipped on the server and once marked done', () => {
    expect(isFirstLaunchSetupNeeded()).toBe(false); // no window/document in SSR
    expect(isFirstLaunchSetupDone()).toBe(false);
    markFirstLaunchSetupDone();
    expect(localStorage.getItem(FIRST_LAUNCH_SETUP_KEY)).toBe('1');
    expect(isFirstLaunchSetupDone()).toBe(true);
  });

  it('"Choose later" fallback cities resolve to the right state (Odia → Odisha, others → Delhi)', () => {
    expect(inferStateFromLocation(getRepresentativeLocationForState('Odisha'))).toBe('Odisha');
    expect(inferStateFromLocation(getRepresentativeLocationForState('Delhi'))).toBe('Delhi');
  });
});
