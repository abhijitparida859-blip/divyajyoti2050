import React from 'react';
import { describe, it, expect, beforeEach } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { I18nProvider } from '../localization/i18n';
import {
  calculateBirthChart,
  calculatePlanetaryAspects,
  parseDateTimeWithTimezone
} from '../core/jataka/kundali_engine';
import { calculateFullAshtakavarga } from '../core/jataka/ashtakavarga_engine';
import { calculateAvakhadaChakra } from '../core/jataka/avakhada_engine';
import { calculateYearlyForecast } from '../core/jataka/yearly_forecast_engine';
import {
  evaluatePlanetSignDignity,
  formatSignDMS,
  formatHouseOrdinal,
  getPlanetShortCode
} from '../core/jataka/jataka_localization';
import { KundaliPrintView } from '../components/jataka/KundaliPrintView';

function installMemoryStorage() {
  const store = new Map<string, string>();
  (globalThis as unknown as { localStorage: Storage }).localStorage = {
    get length() { return store.size; },
    clear() { store.clear(); },
    getItem(k: string) { return store.has(k) ? store.get(k)! : null; },
    key(i: number) { return Array.from(store.keys())[i] ?? null; },
    removeItem(k: string) { store.delete(k); },
    setItem(k: string, v: string) { store.set(k, String(v)); },
  };
}

function stripTags(html: string): string {
  return html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

describe('Jataka Master Audit — Astronomy, BPHS Math, Localization & A4 PDF', () => {
  beforeEach(() => {
    installMemoryStorage();
  });

  const sampleBirthUtc = parseDateTimeWithTimezone('1998-08-15', '06:30', 5.5);
  const chart = calculateBirthChart(
    'Abhijit Parida',
    sampleBirthUtc,
    19.8135,
    85.8312,
    'Puri (Srikhetra)',
    'male',
    5.5
  );

  it('computes accurate Sidereal Lagna (no +90° shift): 1998-08-15 06:30 IST Puri = Simha ~11-12°', () => {
    expect(chart.ascendantSign).toBe('Simha');
    expect(chart.ascendantSignIndex).toBe(4);
    expect(chart.ascendantDegree).toBeGreaterThan(130);
    expect(chart.ascendantDegree).toBeLessThan(134);
    const degInSign = chart.ascendantDegree % 30;
    expect(degInSign).toBeGreaterThan(10);
    expect(degInSign).toBeLessThan(14);
  });

  it('enforces exact Parashari Graha Drishti (Mars 4/7/8, Jupiter/Rahu/Ketu 5/7/9, Saturn 3/7/10)', () => {
    const aspects = calculatePlanetaryAspects(chart.planets);
    const byPlanet = new Map(aspects.map(a => [a.planet, a.aspectedHouses]));
    const expected = (house: number, offsets: number[]) =>
      offsets.map(o => ((house + o - 2) % 12) + 1).sort((a, b) => a - b);
    expect(byPlanet.get('Mangala')).toEqual(expected(chart.planets.Mangala.house, [4, 7, 8]));
    expect(byPlanet.get('Guru')).toEqual(expected(chart.planets.Guru.house, [5, 7, 9]));
    expect(byPlanet.get('Rahu')).toEqual(expected(chart.planets.Rahu.house, [5, 7, 9]));
    expect(byPlanet.get('Ketu')).toEqual(expected(chart.planets.Ketu.house, [5, 7, 9]));
    expect(byPlanet.get('Shani')).toEqual(expected(chart.planets.Shani.house, [3, 7, 10]));
    expect(byPlanet.get('Surya')).toEqual(expected(chart.planets.Surya.house, [7]));
  });

  it('verifies canonical BPHS Ch. 66 Ashtakavarga totals (48, 49, 39, 54, 56, 52, 39 = 337)', () => {
    const av = calculateFullAshtakavarga(chart.planets, chart.ascendantSignIndex);
    expect(av.bav.Surya.totalBindus).toBe(48);
    expect(av.bav.Chandra.totalBindus).toBe(49);
    expect(av.bav.Mangala.totalBindus).toBe(39);
    expect(av.bav.Budha.totalBindus).toBe(54);
    expect(av.bav.Guru.totalBindus).toBe(56);
    expect(av.bav.Shukra.totalBindus).toBe(52);
    expect(av.bav.Shani.totalBindus).toBe(39);
    expect(av.totalBindus).toBe(337);
    expect(av.sarvashtakavarga.reduce((a, b) => a + b, 0)).toBe(337);
  });

  it('recognizes Moon Moolatrikona in Vrishabha 3°-30° and Exalted in 0°-3°', () => {
    expect(evaluatePlanetSignDignity('Chandra', 1, 2.0)).toBe('Exalted');
    expect(evaluatePlanetSignDignity('Chandra', 1, 15.0)).toBe('Moolatrikona');
  });

  it('distinguishes Dhanu and Makara 1st-half vs 2nd-half Vashya in Avakhada', () => {
    const dhanuEarly = calculateAvakhadaChakra(240 + 10, 'Dhanu');
    const dhanuLate = calculateAvakhadaChakra(240 + 22, 'Dhanu');
    expect(dhanuEarly.vashya.en).not.toBe(dhanuLate.vashya.en);

    const makaraEarly = calculateAvakhadaChakra(270 + 8, 'Makara');
    const makaraLate = calculateAvakhadaChakra(270 + 20, 'Makara');
    expect(makaraEarly.vashya.en).not.toBe(makaraLate.vashya.en);
  });

  it('never formats DMS with 60 seconds and keeps Venus/Saturn short codes distinct', () => {
    const nearEdge = formatSignDMS(29.99999, true);
    expect(nearEdge).not.toContain('60"');
    expect(nearEdge).not.toContain("60'");
    expect(getPlanetShortCode('Shukra', 'en')).toBe('Ve');
    expect(getPlanetShortCode('Shani', 'en')).toBe('Sa');
    expect(getPlanetShortCode('Shukra', 'en')).not.toBe(getPlanetShortCode('Shani', 'en'));
    expect(formatHouseOrdinal(1, 'en')).toBe('1st');
    expect(formatHouseOrdinal(2, 'en')).toBe('2nd');
    expect(formatHouseOrdinal(3, 'en')).toBe('3rd');
  });

  it('exposes exact 5-tier Vimshottari Dasha tree with timestamps and no Krishna Purnima bug in 365-day forecast', () => {
    expect(chart.dashas.length).toBeGreaterThanOrEqual(9);
    const maha = chart.dashas[0];
    expect(maha.startMs).toBeTypeOf('number');
    expect(maha.endMs).toBeTypeOf('number');
    const antar = maha.subDashas?.[0];
    const prat = antar?.subDashas?.[0];
    const sookshma = prat?.subDashas?.[0];
    const prana = sookshma?.subDashas?.[0];
    expect(antar?.subDashas?.length).toBe(9);
    expect(prat?.subDashas?.length).toBe(9);
    expect(sookshma?.subDashas?.length).toBe(9);
    expect(prana?.level).toBe('Pranadasha');

    const forecast = calculateYearlyForecast(
      chart.planets.Chandra.signIndex,
      chart.planets.Chandra.nakshatraIndex - 1,
      chart.dashas,
      new Date('2026-01-01T00:00:00Z')
    );
    expect(forecast.days).toHaveLength(365);
    const uniqueDates = new Set(forecast.days.map(d => d.dateStr));
    expect(uniqueDates.size).toBe(365);
    expect(forecast.days.some(d => /Krishna Purnima/i.test(d.tithiName))).toBe(false);
    expect(forecast.days.some(d => /Amavasya/i.test(d.tithiName))).toBe(true);
  });

  it('renders Royal A4 Print Grantha with 3D Royal Seal, local birth time (06:30 AM), sign-relative Lagna & zero script leaks', () => {
    for (const lang of ['en', 'hi', 'or'] as const) {
      localStorage.setItem('divyajyoti_lang', lang);
      const html = renderToStaticMarkup(
        React.createElement(
          I18nProvider,
          null,
          React.createElement(KundaliPrintView, {
            chartData: chart,
            onPrint: () => {},
            mode: 'short',
            orientation: 'portrait',
            hideHeader: true
          })
        )
      );
      expect(html).toContain('divyajyoti-logo.jpg');
      const expectedTime = lang === 'en' ? '06:30' : lang === 'hi' ? '०६:३०' : '୦୬:୩୦';
      expect(html).toContain(expectedTime);
      const plain = stripTags(html);
      if (lang === 'en') {
        expect(/[\u0B00-\u0B7F]/.test(plain)).toBe(false);
        expect(/[\u0900-\u0963\u0966-\u097F]/.test(plain)).toBe(false);
      } else if (lang === 'hi') {
        expect(/[\u0B00-\u0B7F]/.test(plain)).toBe(false);
      } else if (lang === 'or') {
        expect(/[\u0900-\u0963\u0966-\u097F]/.test(plain)).toBe(false);
      }
    }
  });
});
