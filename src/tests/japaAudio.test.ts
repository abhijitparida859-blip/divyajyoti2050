import { describe, it, expect, afterEach } from 'vitest';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { I18nProvider } from '../localization/i18n';
import { devanagariToOdia } from '../localization/odiaTranslit';
import { DigitalMala108 } from '../components/mala/DigitalMala108';
import {
  MANTRA_LIBRARY,
  MANTRA_CATEGORY_ORDER,
  getMantrasByCategory,
  getMantraById,
} from '../core/japa/mantra_library';
import { computeMantraCycleTiming } from '../core/japa/mantra_verses_data';
import { recommendMantrasForToday, computeCurrentHoraSignal } from '../core/japa/mantra_recommender';

describe('108 Digital Japa Mala — Complete Verses, Timing Buffer (+3s/+5s) & Script Purity', () => {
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

  it('populates all 5 categories cleanly with zero broken audio paths', () => {
    for (const cat of MANTRA_CATEGORY_ORDER) {
      expect(getMantrasByCategory(cat).length).toBeGreaterThan(0);
    }
    expect(getMantrasByCategory('stotra').length).toBeGreaterThanOrEqual(4);
    expect(MANTRA_LIBRARY.every(m => !m.audio?.url)).toBe(true);
    expect(MANTRA_LIBRARY.every(m => !!m.shastraSource?.en && !!m.rudrakshaMukhi?.en)).toBe(true);
  });

  it('provides complete authentic multi-verse texts for all 26 mantras & stotras', () => {
    for (const m of MANTRA_LIBRARY) {
      expect(m.verses?.length).toBeGreaterThanOrEqual(3);
      for (const v of m.verses || []) {
        expect(v.sanskrit.trim().length).toBeGreaterThan(0);
        expect(v.meaningOr.trim().length).toBeGreaterThan(0);
        expect(v.meaningHi.trim().length).toBeGreaterThan(0);
        expect(v.meaningEn.trim().length).toBeGreaterThan(0);
      }
    }
    expect(getMantraById('stotra-jagannathashtakam')?.verses?.length).toBe(9);
    expect(getMantraById('suktam-rudra')?.verses?.length).toBe(9);
    expect(getMantraById('stotra-lingashtakam')?.verses?.length).toBe(9);
    expect(getMantraById('stotra-mahalakshmi')?.verses?.length).toBe(11);
    expect(getMantraById('suktam-shrisuktam')?.verses?.length).toBe(16);
    expect(getMantraById('suktam-purusha')?.verses?.length).toBe(16);
  });

  it('computes accurate recitation durations with +3s and +5s completion buffers and speed scaling', () => {
    const mrityunjaya = getMantraById('suktam-mrityunjaya')!;
    const t3 = computeMantraCycleTiming(mrityunjaya, 'mula', 1.0, 3);
    expect(t3.scaledScrollSeconds).toBe(11);
    expect(t3.bufferSeconds).toBe(3);
    expect(t3.totalCycleSeconds).toBe(14);

    const rudraFull5 = computeMantraCycleTiming(getMantraById('suktam-rudra')!, 'full', 1.0, 5);
    expect(rudraFull5.scaledScrollSeconds).toBe(96);
    expect(rudraFull5.totalCycleSeconds).toBe(101);

    const rudraHalfSpeed = computeMantraCycleTiming(getMantraById('suktam-rudra')!, 'full', 0.5, 5);
    expect(rudraHalfSpeed.scaledScrollSeconds).toBe(192);
    expect(rudraHalfSpeed.totalCycleSeconds).toBe(197);
  });

  it('converts Sacred Om (ॐ) and Rudrashtakam verses cleanly to Odia script without Devanagari leaks', () => {
    const omConverted = devanagariToOdia('ॐ त्र्यम्बकं यजामहे');
    expect(omConverted).toContain('ଓଁ');
    expect(omConverted).not.toMatch(/[\u0900-\u097F]/);

    const jagConverted = devanagariToOdia(getMantraById('stotra-jagannathashtakam')!.text.original);
    expect(jagConverted).not.toMatch(/[\u0900-\u0963\u0966-\u097F]/);
  });

  it('generates script-pure Panchanga & live Hora recommendations in Odia and Hindi', () => {
    const hora = computeCurrentHoraSignal(new Date(2026, 10, 16, 10, 30));
    expect(['Surya', 'Chandra', 'Mangala', 'Budha', 'Guru', 'Shukra', 'Shani']).toContain(hora.planet);

    const recs = recommendMantrasForToday({
      weekdayIdx: 1,
      moonNakshatraIndex: 21,
      moonNakshatraName: { or: 'ଶ୍ରବଣା', hi: 'श्रवणा', en: 'Shravana' },
      horaPlanetKey: hora.horaKey,
      horaPlanetName: hora.name,
    });

    expect(recs.length).toBe(3);
    const englishPlanetRx = /\b(Surya|Chandra|Mangala|Budha|Guru|Shukra|Shani|Rahu|Ketu)\b/;
    for (const r of recs) {
      expect(r.reason.or).not.toMatch(englishPlanetRx);
      expect(r.reason.hi).not.toMatch(englishPlanetRx);
      expect(r.reason.hi).not.toMatch(/[\u0B00-\u0B7F]/);
    }
  });

  it('renders DigitalMala108 teleprompter, +3s/+5s buffers & speed controls across en, hi, and or', () => {
    // English — full Stotra initial selection
    setMockLang('en');
    const htmlEn = renderToString(
      React.createElement(I18nProvider, null, React.createElement(DigitalMala108, { initialMantraId: 'suktam-mrityunjaya' }))
    );
    expect(htmlEn).toContain('108');
    expect(htmlEn).toContain('मृत्योर्मुक्षीय');
    expect(htmlEn).toContain('+3s');
    expect(htmlEn).toContain('+5s');
    expect(htmlEn).toContain('Silent Scroll &amp; Prana Pacer');
    expect(htmlEn).not.toMatch(/MP3\/Cutter|Chime Sound|Start Auto Japa|voice mode/i);

    // Hindi
    setMockLang('hi');
    const htmlHi = renderToString(
      React.createElement(I18nProvider, null, React.createElement(DigitalMala108))
    );
    expect(htmlHi).toContain('१०८');
    expect(htmlHi).toContain('मृत्योर्मुक्षीय');
    expect(htmlHi).toContain('+३ से.');
    expect(htmlHi).toContain('+५ से.');
    expect(htmlHi).not.toMatch(/[\u0B00-\u0B7F]/);

    // Odia
    setMockLang('or');
    const htmlOr = renderToString(
      React.createElement(I18nProvider, null, React.createElement(DigitalMala108))
    );
    expect(htmlOr).toContain('୧୦୮');
    expect(htmlOr).toContain('ଓଁ');
    expect(htmlOr).toContain('ମୃତ୍ୟୋର୍ମୁକ୍ଷୀୟ');
    expect(htmlOr).toContain('+୩ ସେ.');
    expect(htmlOr).toContain('+୫ ସେ.');
    expect(htmlOr).not.toContain('ॐ');
  });
});
