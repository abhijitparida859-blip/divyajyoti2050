import React from 'react';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { I18nProvider, useI18n } from '../localization/i18n';
import {
  GAJAPATI_ANKA_FIRST_SUNIA,
  calculateOdiaCalendarDay,
  getGajapatiAnkaAndAmli,
  type DynamicOdiaDayInfo,
} from '../core/panjika/odia_calendar_engine';
import { getRecommendedPanjikaForState } from '../core/panjika/indianStateFestivals';
import { civilDate } from '../core/astronomy/istTime';
import { buildPanchangBook } from '../components/panjika/panchangBook';
import { PanchangBookPage } from '../components/panjika/PanchangBookPages';

// Panchang page range check (Dec 2026): everything on the page is computed, not stored, so it must
// work for any date 1950–2150. Sankranti festivals follow each tradition's day rule from the exact
// transit (checked against published 2024–2026 dates); the Gajapati Anka is shown only for the
// present reign; the Panchang book builds cleanly at both ends of the range.

const BROKEN_RE = /\bNaN\b|\bundefined\b|Invalid Date|\[object Object\]|\bnull\b/;

const PLACES: Record<string, { lat: number; lon: number }> = {
  Odisha: { lat: 19.8135, lon: 85.8312 },
  Delhi: { lat: 28.6139, lon: 77.209 },
  Gujarat: { lat: 23.0225, lon: 72.5714 },
  'Tamil Nadu': { lat: 13.0827, lon: 80.2707 },
  Kerala: { lat: 8.5241, lon: 76.9366 },
  'West Bengal': { lat: 22.5726, lon: 88.3639 },
  Assam: { lat: 26.1445, lon: 91.7362 },
  Punjab: { lat: 31.634, lon: 74.8723 },
  Uttarakhand: { lat: 30.3165, lon: 78.0322 },
  Karnataka: { lat: 12.9716, lon: 77.5946 },
};

function dayFor(stateEn: string, y: number, m0: number, d: number): DynamicOdiaDayInfo {
  const p = PLACES[stateEn];
  const editionId = stateEn === 'Odisha' ? 'srimandir' : getRecommendedPanjikaForState(stateEn);
  return calculateOdiaCalendarDay(civilDate(y, m0, d), p.lat, p.lon, editionId, stateEn);
}

/** ISO dates in [from, to] of `year` on which `festId` appears for the state. */
function datesOf(stateEn: string, festId: string, year: number, m0: number, fromDay: number, toDay: number): string[] {
  const out: string[] = [];
  for (let d = fromDay; d <= toDay; d++) {
    if (dayFor(stateEn, year, m0, d).festivals.some((f) => f.id === festId)) {
      out.push(`${year}-${String(m0 + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`);
    }
  }
  return out;
}

describe('Sankranti festival days follow each tradition (published 2024–2026 dates)', () => {
  const cases: Array<[string, string, number, number, number, number, string]> = [
    // state, festival, year, month0, scan from, scan to, expected
    ['Delhi', 'makara_sankranti', 2024, 0, 12, 17, '2024-01-15'], // transit 2:4x AM 15 Jan
    ['Delhi', 'makara_sankranti', 2025, 0, 12, 17, '2025-01-14'], // transit 9:03 AM
    ['Delhi', 'makara_sankranti', 2026, 0, 12, 17, '2026-01-14'], // transit 3:13 PM, before sunset (Drik)
    ['Gujarat', 'uttarayan', 2026, 0, 12, 17, '2026-01-14'],
    ['Gujarat', 'vasi_uttarayan', 2026, 0, 12, 17, '2026-01-15'],
    ['Odisha', 'makara_sankranti', 2026, 0, 12, 17, '2026-01-14'],
    ['Odisha', 'pana_sankranti', 2024, 3, 11, 16, '2024-04-14'], // 9:15 PM transit → next day (Mukti Mandap)
    ['Odisha', 'pana_sankranti', 2025, 3, 11, 16, '2025-04-14'],
    ['Odisha', 'pana_sankranti', 2026, 3, 11, 16, '2026-04-14'],
    ['Odisha', 'pahili_raja', 2026, 5, 12, 19, '2026-06-14'],
    ['Odisha', 'raja_sankranti', 2026, 5, 12, 19, '2026-06-15'],
    ['Odisha', 'basumati_snana', 2026, 5, 12, 19, '2026-06-17'],
    ['Tamil Nadu', 'thai_pongal', 2025, 0, 12, 17, '2025-01-14'],
    ['Tamil Nadu', 'puthandu', 2026, 3, 11, 16, '2026-04-14'],
    ['Kerala', 'vishu', 2025, 3, 11, 16, '2025-04-14'], // first sunrise in Mesha
    ['Kerala', 'vishu', 2026, 3, 11, 16, '2026-04-15'],
    ['Kerala', 'makaravilakku', 2026, 0, 12, 17, '2026-01-14'],
    ['West Bengal', 'poila_boishakh', 2025, 3, 11, 17, '2025-04-15'], // 3:30 AM transit → 1 Boishakh next day
    ['West Bengal', 'poila_boishakh', 2026, 3, 11, 17, '2026-04-15'],
    ['West Bengal', 'vishwakarma_puja', 2026, 8, 14, 20, '2026-09-17'],
    ['Assam', 'magh_bihu', 2026, 0, 12, 17, '2026-01-15'],
    ['Assam', 'bohag_bihu', 2026, 3, 11, 17, '2026-04-15'],
    ['Assam', 'kati_bihu', 2026, 9, 14, 20, '2026-10-18'],
    ['Punjab', 'baisakhi', 2026, 3, 11, 16, '2026-04-14'],
    ['Uttarakhand', 'harela', 2026, 6, 13, 19, '2026-07-16'], // 11:5x PM transit, Sangrand = civil date
    ['Karnataka', 'kaveri_sankramana', 2026, 9, 14, 20, '2026-10-17'],
  ];
  for (const [stateEn, festId, year, m0, from, to, expected] of cases) {
    it(`${stateEn} ${festId} ${year} → ${expected}`, () => {
      expect(datesOf(stateEn, festId, year, m0, from, to)).toEqual([expected]);
    });
  }
});

describe('1950–2150: every year has its 12 Sankranti days and one Makara Sankranti', () => {
  for (const year of [1950, 2000, 2050, 2100, 2150]) {
    it(`Odisha ${year}`, () => {
      const seen: number[] = [];
      let makara = 0;
      for (let i = 0; i < 365; i++) {
        const info = dayFor('Odisha', year, 0, 1 + i);
        expect(Number.isFinite(info.odiaSolarDay)).toBe(true);
        if (info.isSankranti) {
          expect(info.sankrantiName?.or, `${info.dateStr}`).toBeTruthy();
          expect(info.sankrantiPunyakala ?? '', `${info.dateStr}`).not.toMatch(BROKEN_RE);
          seen.push(i);
        }
        if (info.festivals.some((f) => f.id === 'makara_sankranti')) makara += 1;
      }
      // 12 transits a year; a year can hold 13 Sankranti days only when the next Dhanu falls on 31 Dec.
      expect(seen.length).toBeGreaterThanOrEqual(12);
      expect(seen.length).toBeLessThanOrEqual(13);
      expect(makara).toBe(1);
    });
  }
});

describe('Gajapati Anka is shown only for the present reign; Amli year always', () => {
  const now = new Date(Date.UTC(2026, 11, 5));
  it('no Anka before Sunia 1970 or after the coming year', () => {
    const early = getGajapatiAnkaAndAmli(1950, 5, 'jyestha', true, 5, false, now);
    const late = getGajapatiAnkaAndAmli(2150, 5, 'jyestha', true, 5, false, now);
    const present = getGajapatiAnkaAndAmli(2026, 11, 'margasira', true, 5, false, now);
    expect(GAJAPATI_ANKA_FIRST_SUNIA).toBe(1970);
    expect(early.ankaNumber).toBeNull();
    expect(late.ankaNumber).toBeNull();
    expect(present.ankaNumber).toBeGreaterThan(0);
    for (const r of [early, late, present]) expect(Number.isInteger(r.amliYear)).toBe(true);
    expect(early.amliYear).toBeGreaterThanOrEqual(1950 - 593);
    expect(early.amliYear).toBeLessThanOrEqual(1950 - 592);
  });

  it('Odisha era line: Amli only in 1950 and 2150, Gajapati + Amli in 2026', () => {
    const era = (y: number) => dayFor('Odisha', y, 11, 5).regionalCalendar?.primaryEra;
    expect(era(1950)?.or).toMatch(/^ଆମଳି /);
    expect(era(1950)?.en).not.toMatch(/Gajapati|Anka/);
    expect(era(2150)?.or).toMatch(/^ଆମଳି /);
    expect(era(2026)?.or).toContain('ଗଜପତି');
  });
});

describe('Panchang book builds cleanly at both ends of the range', () => {
  type I18nApi = ReturnType<typeof useI18n>;
  const origLS = (globalThis as { localStorage?: Storage }).localStorage;

  beforeEach(() => {
    const store = new Map<string, string>();
    (globalThis as { localStorage?: unknown }).localStorage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, String(v)),
      removeItem: (k: string) => void store.delete(k),
      clear: () => store.clear(),
      key: (i: number) => Array.from(store.keys())[i] ?? null,
      get length() {
        return store.size;
      },
    };
  });
  afterEach(() => {
    (globalThis as { localStorage?: Storage }).localStorage = origLS;
  });

  const captureI18n = (lang: 'or' | 'hi' | 'en'): I18nApi => {
    localStorage.setItem('divyajyoti_lang', lang);
    let captured: I18nApi | null = null;
    const Grab: React.FC = () => {
      captured = useI18n();
      return null;
    };
    renderToStaticMarkup(
      <I18nProvider>
        <Grab />
      </I18nProvider>
    );
    if (!captured) throw new Error('i18n not captured');
    return captured;
  };

  for (const iso of ['1950-01-01', '2000-02-29', '2100-03-01', '2150-12-31']) {
    for (const stateEn of ['Odisha', 'Delhi']) {
      it(`${stateEn} ${iso}`, () => {
        const [y, m, d] = iso.split('-').map(Number);
        const dayInfo = dayFor(stateEn, y, m - 1, d);
        for (const lang of ['or', 'hi', 'en'] as const) {
          const i18n = captureI18n(lang);
          const data = buildPanchangBook({
            i18n: {
              language: i18n.language,
              t: i18n.t,
              tVaara: i18n.tVaara,
              tNakshatra: i18n.tNakshatra,
              tYoga: i18n.tYoga,
              tKarana: i18n.tKarana,
              tKaranaType: i18n.tKaranaType,
              tTithiFromKey: i18n.tTithiFromKey,
              tGraha: i18n.tGraha,
              formatNumber: i18n.formatNumber,
              formatTime: i18n.formatTime,
            },
            dayInfo,
            selectedDate: iso,
            latitude: PLACES[stateEn].lat,
            longitude: PLACES[stateEn].lon,
            isOdishaState: stateEn === 'Odisha',
            isViewingToday: false,
            placeLabel: stateEn,
            dateLabel: iso,
            regionalDateLine: '',
            paddhatiLabel: 'test',
            upcoming: [],
          });
          expect(data.pages).toHaveLength(14);
          for (let i = 0; i < data.pages.length; i++) {
            const html = renderToStaticMarkup(
              <PanchangBookPage data={data} index={i} formatNumber={i18n.formatNumber} variant="print" onJump={() => {}} />
            );
            const text = html.replace(/<[^>]+>/g, ' ');
            expect(text, `${stateEn} ${iso} ${lang} page ${data.pages[i].id}`).not.toMatch(BROKEN_RE);
          }
        }
      });
    }
  }
});
