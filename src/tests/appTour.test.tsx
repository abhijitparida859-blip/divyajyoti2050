import React from 'react';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { I18nProvider } from '../localization/i18n';
import {
  APP_TOUR_DONE_KEY,
  APP_TOUR_STEPS,
  START_APP_TOUR_EVENT,
  isAppTourDone,
  markAppTourDone,
  placeTourCard,
  requestAppTour,
} from '../core/ui/appTour';
import { AppTour, AppTourCard } from '../components/onboarding/AppTour';

const src = (p: string) => readFileSync(resolve(__dirname, '..', p), 'utf8');

function makeStore(): Storage {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => (m.has(k) ? (m.get(k) as string) : null),
    setItem: (k: string, v: string) => {
      m.set(k, String(v));
    },
    removeItem: (k: string) => {
      m.delete(k);
    },
    clear: () => m.clear(),
    key: (i: number) => Array.from(m.keys())[i] ?? null,
    get length() {
      return m.size;
    },
  };
}

const g = globalThis as unknown as { window?: unknown };
const hadWindow = 'window' in g;
const originalWindow = g.window;
afterEach(() => {
  if (hadWindow) g.window = originalWindow;
  else delete g.window;
});

/** A small stand-in for `window` (events + localStorage) in the node test run. */
function fakeWindow() {
  const target = new EventTarget();
  const win = Object.assign(target, { localStorage: makeStore() });
  g.window = win;
  return win;
}

const ODIA = /[଀-୿]/;
const DEVANAGARI = /[ऀ-ॿ]/;
// Unicode 14+ emoji (🪷, 🪈 …) show as empty boxes on Windows 10 / older Android.
const NEW_EMOJI = /[\u{1FA70}-\u{1FAFF}]/u;

describe('App tour — steps and texts', () => {
  it('has 9 steps with unique ids, starting with a centred welcome', () => {
    expect(APP_TOUR_STEPS).toHaveLength(9);
    expect(new Set(APP_TOUR_STEPS.map((s) => s.id)).size).toBe(APP_TOUR_STEPS.length);
    expect(APP_TOUR_STEPS[0].id).toBe('welcome');
    expect(APP_TOUR_STEPS[0].target).toBeNull();
    for (const s of APP_TOUR_STEPS.slice(1)) expect(s.target).toBeTruthy();
  });

  it('every step is written in Odia, Hindi and English', () => {
    for (const s of APP_TOUR_STEPS) {
      for (const t of [s.title, s.body]) {
        expect(t.or.trim().length).toBeGreaterThan(1);
        expect(t.hi.trim().length).toBeGreaterThan(1);
        expect(t.en.trim().length).toBeGreaterThan(1);
        expect(t.or).toMatch(ODIA);
        expect(t.hi).toMatch(DEVANAGARI);
        expect(t.en).not.toMatch(ODIA);
        expect(t.en).not.toMatch(DEVANAGARI);
        for (const v of [t.or, t.hi, t.en]) expect(v).not.toMatch(NEW_EMOJI);
      }
      // House spelling: ପାଞ୍ଜି, never ପଞ୍ଜି
      expect(s.title.or + s.body.or).not.toContain('ପଞ୍ଜି');
    }
  });

  it('points only at controls that exist in the app shell and the Panchang page', () => {
    const header = src('components/layout/Header.tsx');
    const nav = src('components/layout/BottomNav.tsx');
    const dateBar = src('components/panjika/PanjikaDateBar.tsx');
    const hub = src('components/panjika/PanjikaMobileHub.tsx');
    const byId = Object.fromEntries(APP_TOUR_STEPS.map((s) => [s.id, s.target]));
    expect(byId.city).toBe('[data-testid="header-location-btn"]');
    expect(byId.settings).toBe('[data-testid="header-settings-btn"]');
    expect(header).toContain('data-testid="header-location-btn"');
    expect(header).toContain('data-testid="header-settings-btn"');
    expect(dateBar).toContain('data-testid="panjika-top-controls"');
    expect(hub).toContain('data-testid="panjika-mobile-hub-tabs"');
    expect(nav).toContain('data-tour={`nav-${id}`}');
    for (const id of ['calendar', 'jataka', 'milan', 'more']) {
      expect(byId[id === 'jataka' ? 'kundali' : id]).toBe(`[data-tour="nav-${id}"]`);
      expect(nav).toContain(`{ id: '${id}'`);
    }
  });
});

describe('App tour — shown once, replayable', () => {
  it('is not done until it is finished or skipped', () => {
    const win = fakeWindow();
    expect(isAppTourDone()).toBe(false);
    markAppTourDone();
    expect(isAppTourDone()).toBe(true);
    expect(win.localStorage.getItem(APP_TOUR_DONE_KEY)).toBe('1');
  });

  it('Settings asks the app to start it again through a window event', () => {
    const win = fakeWindow();
    let fired = 0;
    win.addEventListener(START_APP_TOUR_EVENT, () => {
      fired += 1;
    });
    requestAppTour();
    expect(fired).toBe(1);
  });

  it('never throws without a window (server render / tests)', () => {
    delete g.window;
    expect(() => markAppTourDone()).not.toThrow();
    expect(() => requestAppTour()).not.toThrow();
    expect(isAppTourDone()).toBe(false);
  });

  it('App.tsx mounts the tour after first-launch setup, and Settings has the replay row', () => {
    const app = src('App.tsx');
    expect(app).toContain('<AppTour open={tourOpen} onClose={closeTour} />');
    expect(app).toContain('START_APP_TOUR_EVENT');
    expect(app).toMatch(/if \(setupOpen \|\| settingsOpen \|\| welcomeOpen \|\| tourOpen \|\| activeTab !== 'panjika'\) return;/);
    expect(app).toContain('markAppTourDone()');
    const settings = src('components/settings/SettingsSheet.tsx');
    expect(settings).toContain('testId="settings-replay-tour"');
    expect(settings).toContain('requestAppTour()');
    for (const label of ['ଆପ୍ ଗାଇଡ୍ ପୁଣି ଦେଖନ୍ତୁ', 'ऐप गाइड दोबारा देखें', 'Show the app guide again']) {
      expect(settings).toContain(label);
    }
  });

  it('the spotlight ring and glide hold still for reduced motion', () => {
    const css = src('index.css');
    expect(css).toContain('.dj-tour-ring');
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\) \{\s*\.dj-tour-ring \{\s*animation: none;/);
    expect(css).toMatch(/html\[data-dj-motion='calm'\] \.dj-tour-ring/);
  });
});

describe('App tour — card placement', () => {
  const view = { width: 375, height: 812 };
  const card = { width: 351, height: 230 };

  it('centres the welcome card', () => {
    const p = placeTourCard(null, card, view);
    expect(p.side).toBe('center');
    expect(p.left).toBe(12);
    expect(p.top).toBe(Math.round((812 - 230) / 2));
  });

  it('goes below a control near the top and above a bottom-tab button', () => {
    const top = placeTourCard({ left: 44, top: 20, width: 100, height: 52 }, card, view);
    expect(top.side).toBe('below');
    expect(top.top).toBe(20 + 52 + 14);
    const bottom = placeTourCard({ left: 69, top: 746, width: 87, height: 72 }, card, view);
    expect(bottom.side).toBe('above');
    expect(bottom.top + card.height).toBeLessThanOrEqual(746 - 14);
  });

  it('always stays fully on screen, also on a small phone and a wide PC', () => {
    for (const v of [
      { width: 320, height: 568 },
      { width: 375, height: 812 },
      { width: 1280, height: 800 },
    ]) {
      const c = { width: Math.min(352, v.width - 24), height: 250 };
      for (let i = 0; i < 40; i++) {
        const box = {
          left: (i * 97) % v.width,
          top: (i * 131) % v.height,
          width: 20 + ((i * 37) % 200),
          height: 30 + ((i * 17) % 60),
        };
        const p = placeTourCard(box, c, v);
        expect(p.left).toBeGreaterThanOrEqual(12);
        expect(p.left + c.width).toBeLessThanOrEqual(v.width - 12);
        expect(p.top).toBeGreaterThanOrEqual(12);
        expect(p.top + c.height).toBeLessThanOrEqual(v.height - 12);
      }
    }
  });
});

describe('App tour — the card', () => {
  const noop = () => {};
  const digits = (n: number) => String(n);
  const render = (lang: 'or' | 'hi' | 'en', index: number) =>
    renderToStaticMarkup(
      <AppTourCard
        lang={lang}
        step={APP_TOUR_STEPS[index]}
        index={index}
        total={APP_TOUR_STEPS.length}
        formatNumber={digits}
        onBack={noop}
        onNext={noop}
        onSkip={noop}
      />
    );

  it.each(['or', 'hi', 'en'] as const)('%s: welcome, a middle step and the last step', (lang) => {
    const first = render(lang, 0);
    const words = {
      or: { start: 'ଦେଖାନ୍ତୁ', next: 'ଆଗକୁ', back: 'ପଛକୁ', done: 'ଠିକ୍ ଅଛି', skip: 'ଛାଡନ୍ତୁ' },
      hi: { start: 'दिखाइए', next: 'आगे', back: 'पीछे', done: 'ठीक है', skip: 'छोड़ें' },
      en: { start: 'Show me', next: 'Next', back: 'Back', done: 'Got it', skip: 'Skip' },
    }[lang];
    expect(first).toContain('role="dialog"');
    expect(first).toContain('aria-modal="true"');
    expect(first).toContain(APP_TOUR_STEPS[0].title[lang]);
    expect(first).toContain(words.start);
    expect(first).toContain(words.skip);
    expect(first).not.toContain('app-tour-back');
    expect(first).toMatch(/data-testid="app-tour-count"[^>]*>1(<!-- -->)? \/ (<!-- -->)?9</);

    const mid = render(lang, 4);
    expect(mid).toContain('data-step="calendar"');
    expect(mid).toContain(words.back);
    expect(mid).toContain(words.next);

    const last = render(lang, 8);
    expect(last).toContain(words.done);
    expect(last).toContain(APP_TOUR_STEPS[8].body[lang]);
  });

  it('uses theme colours, rem text and 44px buttons', () => {
    const html = render('hi', 3);
    expect(html).not.toMatch(/bg-\[#|text-\[#|text-\[\d+px\]/);
    expect(html).toContain('bg-dj-surface');
    expect(html).toContain('bg-dj-accent');
    const buttons = html.match(/<button[^>]*>/g) || [];
    expect(buttons.length).toBe(3);
    for (const b of buttons) expect(b).toContain('min-h-[44px]');
  });

  it('renders nothing while closed', () => {
    expect(renderToStaticMarkup(<I18nProvider><AppTour open={false} onClose={noop} /></I18nProvider>)).toBe('');
  });
});
