// Cloud check of the "My vrat and japa journey" screen (19 Dec 2026): see docs/cloud/journey.md.
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { I18nProvider } from '../localization/i18n';
import { JourneyScreen } from '../components/daily/JourneyScreen';
import { buildJourney } from '../core/daily/sadhanaJourney';
import { dhyanaMinutes } from '../core/meditation/dhyanaHistory';

vi.mock('../components/ui/DetailScreen', () => ({
  DetailScreen: ({ children, testId }: { children: React.ReactNode; testId?: string }) => <div data-testid={testId}>{children}</div>,
}));

const memoryStorage = () => {
  const map = new Map<string, string>();
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
    removeItem: (k: string) => void map.delete(k),
    clear: () => map.clear(),
  };
};

describe('Journey cloud check', () => {
  beforeEach(() => vi.stubGlobal('localStorage', memoryStorage()));
  afterEach(() => vi.unstubAllGlobals());

  it('counts meditation minutes the same way as the Meditation page', () => {
    for (const sec of [20, 89, 600, 3599]) {
      const j = buildJourney('2026-12-17', 10, { japa: {}, dhyan: { '2026-12-16': sec }, vrat: {} });
      expect(j.totals.dhyanMin).toBe(dhyanaMinutes(sec));
    }
    // A 20-second sit is a day with meditation, so it is not "0 minutes"
    const short = buildJourney('2026-12-17', 10, { japa: {}, dhyan: { '2026-12-16': 20 }, vrat: {} });
    expect(short.totals.activeDays).toBe(1);
    expect(short.totals.dhyanMin).toBe(1);
  });

  for (const lang of ['or', 'hi', 'en'] as const) {
    it(`labels the year map in ${lang} with readable month names`, () => {
      localStorage.setItem('divyajyoti_lang', lang);
      const html = renderToStaticMarkup(
        <I18nProvider>
          <JourneyScreen onClose={() => undefined} />
        </I18nProvider>
      );
      const svg = html.match(/<svg[^>]*data-testid="journey-year-map"[^>]*>/)?.[0] ?? '';
      expect(svg).not.toContain('aria-label="year"');
      const label = svg.match(/aria-label="([^"]+)"/)?.[1] ?? '';
      if (lang === 'or') expect(label).toMatch(/[଀-୿]/);
      if (lang === 'hi') expect(label).toMatch(/[ऀ-ॿ]/);
      if (lang === 'en') expect(label).toBe('Days of the last 12 months');
      const sizes = [...html.matchAll(/<text[^>]*font-size="(\d+(?:\.\d+)?)"/g)].map((m) => Number(m[1]));
      expect(sizes.length).toBeGreaterThan(0);
      for (const s of sizes) expect(s).toBeGreaterThanOrEqual(11);
      // Each day's hover name is a date in the language, not 2026-12-19
      const titles = [...html.matchAll(/<title>([^<]+)<\/title>/g)].map((m) => m[1]);
      expect(titles).toHaveLength(371);
      for (const t of titles.slice(-3)) expect(t).not.toMatch(/^\d{4}-\d{2}-\d{2}$/);
    });
  }
});
