import React from 'react';
import { beforeEach, describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { I18nProvider } from '../localization/i18n';
import { DivineHeroSection } from '../components/home/DivineHeroSection';
import { PANJIKA_MORE_TILES, PanjikaMoreGrid, PanjikaMoreHandle } from '../components/panjika/PanjikaMoreGrid';
import { PanjikaDayTimesCard, PanjikaNowCard } from '../components/panjika/PanjikaTodayCards';
import { COMPASS_PROBLEM_TEXT, CompassBody } from '../components/compass/FullCompass';
import { compassProblem, type CompassProblem } from '../core/ui/compass';
import { calculatePanjika } from '../core/panjika/panjika_engine';
import mainActivitySource from '../../android/app/src/main/java/in/kaliapanjika/pro/MainActivity.java?raw';

const DEVA = /[ऀ-ॣ०-ॿ]/;
const ODIA = /[଀-୿]/;
const LANGS = ['or', 'hi', 'en'] as const;
type Lang = (typeof LANGS)[number];
const text = (html: string) => html.replace(/<[^>]+>/g, ' ');
const pureScript = (lang: Lang, s: string) => {
  if (lang !== 'hi') expect(DEVA.test(s)).toBe(false);
  if (lang !== 'or') expect(ODIA.test(s)).toBe(false);
};
const withI18n = (lang: Lang, el: React.ReactElement) => {
  localStorage.setItem('divyajyoti_lang', lang);
  return renderToStaticMarkup(<I18nProvider>{el}</I18nProvider>);
};

beforeEach(() => {
  const map = new Map<string, string>();
  (globalThis as unknown as { localStorage: unknown }).localStorage = {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
    removeItem: (k: string) => void map.delete(k),
    clear: () => map.clear(),
  };
});

describe('Panchang page on phones: first screen', () => {
  const now = new Date('2026-12-13T11:30:00Z');
  const panjika = calculatePanjika(now, 20.27, 85.84);
  const hero = (lang: Lang, stateEn: string) =>
    withI18n(
      lang,
      <DivineHeroSection
        compact
        day={{ panjika, dayOfMonth: 13 }}
        language={lang}
        formatNumber={String}
        formatTime={(s) => s}
        tithiLabel="X"
        nakshatraLabel="Y"
        vaaraLabel="Z"
        greeting=""
        shloka=""
        stateEn={stateEn}
        isOdishaState={stateEn === 'Odisha'}
        syncedLivePanjika={panjika}
        syncedLiveNow={now}
        nowSlot={<i data-testid="now" />}
      />
    );

  it('has the temple of the state, the Tithi, now, three limbs and the sun, and nothing long', () => {
    for (const lang of LANGS) {
      for (const state of ['Odisha', 'Tamil Nadu', 'Punjab']) {
        const html = hero(lang, state);
        const order = ['hero-temple-btn', 'hero-tithi-title', 'now', 'hero-cell-nakshatra', 'hero-cell-yoga', 'hero-cell-karana', 'hero-cell-sunrise', 'hero-cell-sunset', 'hero-cell-moonrise'].map((id) => html.indexOf(`data-testid="${id}"`));
        expect(order.every((x) => x > 0)).toBe(true);
        expect([...order].sort((a, b) => a - b)).toEqual(order);
        for (const id of ['hero-limbs-card', 'hero-sun-moon-card', 'hero-gita-shloka']) expect(html).not.toContain(`data-testid="${id}"`);
        pureScript(lang, text(html) + (html.match(/aria-label="[^"]*"/g) || []).join(' '));
      }
    }
    expect(hero('en', 'Odisha')).toContain('data-state-slug="odisha"');
    expect(hero('en', 'Tamil Nadu')).not.toContain('data-state-slug="odisha"');
  });

  it('says in plain words when each limb ends', () => {
    const html = text(hero('en', 'Odisha'));
    expect(html).toContain(`until tomorrow ${panjika.nakshatra.endTime}`);
    expect(html).not.toContain('undefined');
  });

  it('shows the running time as one short button, and a fair summary on other dates', () => {
    const slot = { name: 'Labh', start: new Date('2026-12-13T11:00:00Z'), end: new Date('2026-12-13T12:30:00Z'), remainingSec: 3600, progressPct: 33 } as never;
    for (const lang of LANGS) {
      const card = renderToStaticMarkup(
        <PanjikaNowCard language={lang} formatNumber={String} formatTime={(s) => s} slot={slot} nowLabel="" nowIstMinutes={1000} rahu={{ window: '1 – 2', startMin: 990, endMin: 1050 }} nextShubh={null} onOpenTimings={() => {}} compact />
      );
      expect(card.startsWith('<button')).toBe(true);
      expect(card).toContain('panjika-now-rahu');
      pureScript(lang, text(card));
    }
    const items = [
      { key: 'abhijit', label: 'Abhijit', window: 'a', tone: 'neutral' as const },
      { key: 'vijaya', label: 'Vijaya', window: 'b', tone: 'good' as const },
      { key: 'rahu', label: 'Rahu', window: 'c', tone: 'bad' as const },
    ];
    const other = text(renderToStaticMarkup(<PanjikaDayTimesCard language="en" items={items} onOpen={() => {}} />));
    expect(other).toContain('Vijaya');
    expect(other).toContain('Rahu');
    expect(other).not.toContain('Abhijit'); // not good on a Wednesday
  });
});

describe('Panchang page on phones: picture tiles', () => {
  it('keeps every topic of the old long page, once, in one script per language', () => {
    const ids = PANJIKA_MORE_TILES.map((t) => t.id);
    expect([...ids].sort()).toEqual(
      ['limbs', 'shubh', 'sun', 'disha', 'gita', 'rules', 'temple', 'choghadiya', 'hora', 'lagna', 'rashi', 'festivals', 'sky', 'compass', 'book', 'status'].sort()
    );
    expect(new Set(PANJIKA_MORE_TILES.map((t) => t.icon)).size).toBe(ids.length);
    for (const lang of LANGS) {
      const html = renderToStaticMarkup(<PanjikaMoreGrid language={lang} onOpen={() => {}} />) + renderToStaticMarkup(<PanjikaMoreHandle language={lang} onOpen={() => {}} />);
      expect((html.match(/data-testid="more-tile-/g) || []).length).toBe(ids.length);
      pureScript(lang, html);
    }
  });
});

describe('Compass: says the true reason', () => {
  it('blames the phone only when the phone itself reports no sensor', () => {
    const no = { hasCompass: () => false };
    const yes = { hasCompass: () => true };
    expect(compassProblem({ native: no, secure: true, touch: true })).toBe('no-sensor');
    expect(compassProblem({ native: yes, secure: true, touch: true })).toBe('browser');
    expect(compassProblem({ secure: false, touch: true })).toBe('insecure');
    expect(compassProblem({ secure: true, touch: true })).toBe('browser');
    expect(compassProblem({ secure: true, touch: false })).toBe('computer');
  });

  it('shows each reason in one script, and "try again" only where it can help', () => {
    for (const lang of LANGS) {
      for (const problem of Object.keys(COMPASS_PROBLEM_TEXT) as CompassProblem[]) {
        const html = withI18n(lang, <CompassBody state="missing" angle={0} tilted={false} problem={problem} onStart={() => {}} now={new Date('2026-12-13T06:00:00Z')} />);
        expect(html).toContain(`data-problem="${problem}"`);
        expect(html.includes('compass-start')).toBe(problem === 'browser');
        pureScript(lang, text(html));
      }
    }
  });

  it('the Android app offers the sensor bridge the page calls', () => {
    expect(mainActivitySource).toContain('"AndroidCompassBridge"');
    expect(mainActivitySource).toContain('window.__djOnCompass');
    expect(mainActivitySource).toContain('TYPE_MAGNETIC_FIELD');
    expect(mainActivitySource).toMatch(/onPause\(\)[\s\S]*updateCompass\(false\)/);
  });
});