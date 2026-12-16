import { describe, it, expect, afterEach } from 'vitest';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { I18nProvider } from '../localization/i18n';
import { CalmStudio } from '../components/meditation/CalmStudio';
import { BREATH_PROGRAMS } from '../core/meditation/sadhanaCatalog';
import { MORE_BREATH, SOUND_PROGRAMS, totalProgramSeconds } from '../core/meditation/sadhanaCatalog2';

describe('CalmStudio — Real Panchanga, Trilingual Script Purity & Catalog Integrity', () => {
  const originalLocalStorage = (globalThis as { localStorage?: Storage }).localStorage;

  afterEach(() => {
    if (originalLocalStorage === undefined) {
      delete (globalThis as { localStorage?: Storage }).localStorage;
    } else {
      (globalThis as { localStorage?: Storage }).localStorage = originalLocalStorage;
    }
  });

  const setMockLang = (lang: 'or' | 'hi' | 'en') => {
    const store: Record<string, string> = { divyajyoti_lang: lang };
    (globalThis as { localStorage: Partial<Storage> }).localStorage = {
      getItem: (k: string) => (k in store ? store[k] : null),
      setItem: (k: string, v: string) => { store[k] = v; },
      removeItem: (k: string) => { delete store[k]; },
      clear: () => { Object.keys(store).forEach(k => delete store[k]); },
    };
  };

  it('computes exact totalProgramSeconds including multi-stroke cycles and inter-round rest', () => {
    const allPrograms = [...BREATH_PROGRAMS, ...MORE_BREATH];
    for (const p of allPrograms) {
      const oneRound = p.phases.reduce((sum, ph) => sum + ph.seconds, 0) * (p.cyclesPerRound ?? 1) + (p.holdAfterCyclesSec ?? 0);
      const expected = oneRound * p.rounds + Math.max(0, p.rounds - 1) * p.restSec;
      expect(totalProgramSeconds(p)).toBe(expected);
      expect(expected).toBeGreaterThan(0);
    }

    const p478 = allPrograms.find(p => p.id === 'p478')!;
    const kapalabhati = allPrograms.find(p => p.id === 'kapalabhati')!;
    const bhastrika = allPrograms.find(p => p.id === 'bhastrika')!;
    expect(totalProgramSeconds(p478)).toBe(106); // (4+7+8)*4 + 3*10
    expect(totalProgramSeconds(kapalabhati)).toBe(130); // (2*15)*3 + 2*20
    expect(totalProgramSeconds(bhastrika)).toBe(136); // (2*12+8)*3 + 2*20
  });

  it('keeps all breath & sound catalog items localized and free of unverified medical claims', () => {
    for (const p of [...BREATH_PROGRAMS, ...MORE_BREATH]) {
      expect(p.source.or.length).toBeGreaterThan(0);
      expect(p.source.hi.length).toBeGreaterThan(0);
      expect(p.source.en.length).toBeGreaterThan(0);
      expect(p.benefits?.or.join(' ')).not.toContain('ଘୁମେଇବାରେ');
      expect(p.benefits?.en.join(' ').toLowerCase()).not.toContain('natural cure');
    }
    for (const s of SOUND_PROGRAMS) {
      expect(s.source.or.length).toBeGreaterThan(0);
      expect(s.source.hi.length).toBeGreaterThan(0);
      expect(s.source.en.length).toBeGreaterThan(0);
      expect(s.chakra?.or).not.toMatch(/\((Root|Sacral|Heart|Throat|Third Eye|Crown|Anesthetic|Miracle Tone|Restoration|Sacred Japa)\)/);
      expect(s.benefit?.en.toLowerCase()).not.toContain('anesthetic');
    }
  });

  it('renders CalmStudio in Odia without English Panchanga leaks or Devanagari Om leakage', () => {
    setMockLang('or');
    const html = renderToString(
      React.createElement(I18nProvider, null, React.createElement(CalmStudio))
    );

    expect(html).toContain('ଓଁ');
    expect(html).toContain('ପୁରୀ');
    expect(html).not.toContain('ॐ');
    expect(html).not.toMatch(/ସ୍ୱାମୀ\s+(Surya|Chandra|Mangala|Budha|Guru|Shukra|Shani|Rahu|Ketu)/);
    expect(html).not.toMatch(/ପକ୍ଷ:\s+(Shukla|Krishna)/);
    expect(html).not.toContain('(Chakras)');
    expect(html).not.toContain('(Now Resonating)');
    expect(html).not.toContain('ଘୁମେଇବାରେ');
    expect(html).not.toMatch(/[\u0900-\u0963\u0966-\u097F]/);
  });

  it('renders CalmStudio in Hindi without Odia script leaks or raw English Panchanga leaks', () => {
    setMockLang('hi');
    const html = renderToString(
      React.createElement(I18nProvider, null, React.createElement(CalmStudio))
    );

    expect(html).toContain('ॐ');
    expect(html).toContain('पुरी');
    expect(html).not.toContain('४-७-\u0B6E');
    expect(html).not.toMatch(/स्वामी\s+(Surya|Chandra|Mangala|Budha|Guru|Shukra|Shani|Rahu|Ketu)/);
    expect(html).not.toMatch(/पक्ष:\s+(Shukla|Krishna)/);
    expect(html).not.toMatch(/[\u0B00-\u0B7F]/);
  });

  it('renders CalmStudio in English with the live city and no pitch numbers or healing claims', () => {
    setMockLang('en');
    const html = renderToString(
      React.createElement(I18nProvider, null, React.createElement(CalmStudio))
    );

    expect(html).toContain('Puri (Srikshetra)');
    expect(html).not.toMatch(/\d\s?Hz/);
    const text = html.replace(/<[^>]+>/g, ' ');
    expect(text).not.toMatch(/Solfeggio|Schumann|Cousto|Proven Benefits|Cosmic Octave|synthesi[sz]er|heal/i);
    expect(html).toContain('Om drone');
    expect(html).toContain('My breath pattern');
  });
});
