// The notes about the app live in one place: Settings → "About the app and notes".
import { readFileSync } from 'node:fs';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { I18nProvider } from '../localization/i18n';
import { AboutAppBody } from '../components/settings/AboutAppSheet';

beforeAll(() => {
  const kept = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => kept.get(k) ?? null,
    setItem: (k: string, v: string) => void kept.set(k, v),
    removeItem: (k: string) => void kept.delete(k),
  });
});
afterAll(() => vi.unstubAllGlobals());

describe('One home for the disclaimer', () => {
  it('shows every note in the chosen language only', () => {
    const script = { or: /[଀-୿]/, hi: /[ऀ-ॣ]/ };
    for (const lang of ['or', 'hi', 'en'] as const) {
      localStorage.setItem('divyajyoti_lang', lang);
      const html = renderToStaticMarkup(
        <I18nProvider>
          <AboutAppBody />
        </I18nProvider>
      );
      expect(html).toContain('data-testid="app-disclaimer"');
      expect(html.split('<li').length - 1).toBe(6);
      expect(html).toContain('href="/privacy-policy.html"');
      const text = html.replace(/<[^>]+>/g, ' ');
      expect(script.or.test(text)).toBe(lang === 'or');
      expect(script.hi.test(text)).toBe(lang === 'hi');
    }
  });

  it('is opened from Settings, and the app shell has no footer under the pages', () => {
    expect(readFileSync('src/components/settings/SettingsSheet.tsx', 'utf8')).toContain('<AboutAppSheet');
    expect(readFileSync('src/App.tsx', 'utf8')).not.toContain('<footer');
  });
});