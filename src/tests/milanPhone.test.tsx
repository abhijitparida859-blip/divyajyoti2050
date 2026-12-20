import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { describe, it, expect, beforeEach } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { I18nProvider } from '../localization/i18n';
import { MilanMatchView, savedMilanDetailsReady } from '../components/milan/MilanMatchView';
import { applyStart, emptyInvite } from '../core/wedding/vivahInvite';
import { requestCalendarScreen, takeCalendarScreen, wantsWeddingDays } from '../core/ui/calendarTarget';
import { MILAN_HUBS, MILAN_SCREEN_TOOLS, MilanWelcome, hubOfMilanTool } from '../components/milan/MilanPhoneHome';

function installMemoryStorage() {
  const store = new Map<string, string>();
  const storageObj = {
    getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
    setItem: (k: string, v: string) => void store.set(k, String(v)),
    removeItem: (k: string) => void store.delete(k),
    clear: () => store.clear(),
    key: (i: number) => Array.from(store.keys())[i] ?? null,
    get length() {
      return store.size;
    },
  };
  Object.defineProperty(globalThis, 'localStorage', { value: storageObj, configurable: true, writable: true });
}

const render = (lng: 'or' | 'hi' | 'en') => {
  localStorage.setItem('divyajyoti_lang', lng);
  return renderToStaticMarkup(
    <I18nProvider>
      <MilanMatchView />
    </I18nProvider>
  );
};

describe('Marriage Match phone redesign (Dec 2026)', () => {
  beforeEach(() => installMemoryStorage());

  it('a new user gets no made-up result in any language', () => {
    for (const lng of ['or', 'hi', 'en'] as const) {
      const html = render(lng);
      expect(html).toContain('data-testid="milan-confirm-bar"');
      expect(html).not.toContain('data-testid="milan-hero-score-ring"');
      expect(html).not.toContain('data-testid="milan-love-insights-section"');
      // pickers start blank: no 1997 / 1999 placeholder dates in the inputs
      expect(html).not.toContain('value="18/04/1997"');
      expect(html).not.toContain('value="06/11/1999"');
      expect(html).toContain('data-testid="milan-place-empty"');
    }
  });

  it('the old auto-saved placeholder couple is not treated as entered details', () => {
    expect(
      savedMilanDetailsReady({
        groom: { name: '', date: '1997-04-18', time: '08:30:00' },
        bride: { name: '', date: '1999-11-06', time: '14:15:00' },
      })
    ).toBe(false);
    expect(
      savedMilanDetailsReady({
        groom: { name: 'Ravi', date: '1994-03-12', time: '07:20:00' },
        bride: { name: 'Meera', date: '1996-08-25', time: '18:40:00' },
      })
    ).toBe(true);
    expect(savedMilanDetailsReady({ ready: false, groom: { date: '1994-03-12', time: '07:20' }, bride: { date: '1996-08-25', time: '18:40' } })).toBe(false);
    expect(savedMilanDetailsReady(null)).toBe(false);
  });

  it('every tool lives in exactly one option, and every option has a tool', () => {
    const seen = new Map<string, number>();
    for (const hub of MILAN_HUBS) {
      expect(hub.tools.length).toBeGreaterThan(0);
      for (const t of hub.tools) seen.set(t.id, (seen.get(t.id) ?? 0) + 1);
    }
    for (const [, n] of seen) expect(n).toBe(1);
    for (const tool of MILAN_SCREEN_TOOLS) expect(hubOfMilanTool(tool.id)).toBeTruthy();
  });

  it('welcome card offers fill + sample in 3 languages', () => {
    for (const lng of ['or', 'hi', 'en'] as const) {
      localStorage.setItem('divyajyoti_lang', lng);
      const html = renderToStaticMarkup(
        <I18nProvider>
          <MilanWelcome language={lng} formatNumber={String} saved={[{ id: 'a', label: 'A ♡ B', score: '18–26' }]} onOpenSaved={() => {}} onRemoveSaved={() => {}} onFill={() => {}} onSample={() => {}} onWedding={() => {}} onGoodDays={() => {}} onKundali={() => {}} onAcharya={() => {}} />
        </I18nProvider>
      );
      expect(html).toContain('data-testid="milan-phone-welcome"');
      expect(html).toContain('data-testid="milan-phone-fill"');
      expect(html).toContain('data-testid="milan-try-sample-btn"');
      // Saved couples can be found again after "New"; an unknown birth time keeps its range.
      expect(html).toContain('data-testid="milan-phone-saved"');
      expect(html).toContain('18–26/36');
      for (const id of ['shows', 'card-start', 'card-vivah', 'card-sagai', 'card-save_date', 'card-reception', 'days', 'kundali', 'acharya']) expect(html, id).toContain(`data-testid="milan-welcome-${id}"`);
      expect(html).not.toMatch(/₹/);
    }
  });

  it('the welcome page opens the kind of card and the good days that were tapped', () => {
    const inv = { ...emptyInvite('hi'), groom: 'A', date: '2027-02-12' };
    expect(applyStart(inv, { occasion: 'sagai' })).toMatchObject({ occasion: 'sagai', groom: 'A', date: '2027-02-12' });
    requestCalendarScreen('muhurta', true);
    expect(wantsWeddingDays()).toBe(true);
    expect(takeCalendarScreen()).toBe('muhurta');
    requestCalendarScreen('muhurta');
    expect(wantsWeddingDays()).toBe(false);
    takeCalendarScreen();
  });

  it('a saved couple shows the result sections', () => {
    localStorage.setItem(
      'divyajyoti_milan_state_v3',
      JSON.stringify({
        groom: { name: 'Ravi', date: '1994-03-12', time: '07:20:00', locId: 'in_jaipur' },
        bride: { name: 'Meera', date: '1996-08-25', time: '18:40:00', locId: 'in_jaipur' },
        ready: true,
      })
    );
    const html = render('hi');
    expect(html).toContain('data-testid="milan-hero-score-ring"');
    expect(html).toContain('data-testid="open-viral-milan-card-btn"');
  });

  it('no "100% real / certified / authentic" claims on the Milan screens and PDF', () => {
    const dir = path.resolve(__dirname, '../components/milan');
    for (const f of ['MilanMatchView.tsx', 'MilanPrintSheet.tsx', 'MilanPhoneHome.tsx']) {
      const src = fs
        .readFileSync(path.join(dir, f), 'utf8')
        .replace(/\r\n/g, '\n')
        .split('\n')
        .filter((l) => !/^\s*(\/\/|\*|\/\*|\{\/\*)/.test(l))
        .join('\n');
      expect(src).not.toMatch(/100% real|१००% वास्तविक|Official DivyaJyoti Seal|Authentic Sidereal|प्रामाणिक|ପ୍ରାମାଣିକ|Certificate/);
    }
  });
});

describe('Marriage Match PDF front cover', () => {
  it('every edition opens with a cover built from the match result, in 3 languages', async () => {
    const { calculateBirthChart } = await import('../core/jataka/kundali_engine');
    const { calculateAdvancedMilan } = await import('../core/milan/milan_engine');
    const { MilanPrintSheet } = await import('../components/milan/MilanPrintSheet');
    const { milanCoverContents } = await import('../components/milan/MilanPdfCover');
    installMemoryStorage();
    const g = calculateBirthChart('Ravi', new Date(Date.UTC(1994, 2, 12, 1, 50)), 26.9124, 75.7873, 'Jaipur', 'male');
    const b = calculateBirthChart('Meera', new Date(Date.UTC(1996, 7, 25, 13, 10)), 19.076, 72.8777, 'Mumbai', 'female');
    const result = calculateAdvancedMilan(g, b);
    for (const lng of ['or', 'hi', 'en'] as const) {
      localStorage.setItem('divyajyoti_lang', lng);
      for (const edition of ['summary_1p', 'love_2p', 'grantha_4p'] as const) {
        const html = renderToStaticMarkup(
          <I18nProvider>
            <MilanPrintSheet
              result={result}
              groomLagna=""
              brideLagna=""
              groomBirth="12-03-1994 07:20"
              brideBirth="25-08-1996 18:40"
              groomCity="Jaipur"
              brideCity="Mumbai"
              groomCoordinates=""
              brideCoordinates=""
              groomChart={g}
              brideChart={b}
              edition={edition}
            />
          </I18nProvider>
        );
        expect(html.indexOf('milan-sheet-cover')).toBeGreaterThan(-1);
        expect(html.indexOf('milan-sheet-cover')).toBeLessThan(html.indexOf('milan-sheet-page-1'));
        expect(html).toContain('data-testid="milan-pdf-cover"');
        expect(html).toContain(`data-testid="milan-cover-score"`);
        expect(milanCoverContents(edition, lng).length).toBe(edition === 'summary_1p' ? 1 : edition === 'love_2p' ? 2 : 4);
        expect(html).not.toMatch(/Certificate|प्रमाणपत्र|ପ୍ରମାଣପତ୍ର|certified/i);
      }
    }
  });
});
