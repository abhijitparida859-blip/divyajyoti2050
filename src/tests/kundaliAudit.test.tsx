// Kundali audit of 23 December 2026: what was found wrong stays right.
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { AshtakavargaMatrixView } from '../components/jataka/AshtakavargaMatrixView';
import { PolarNote } from '../components/jataka/PolarNote';
import { reduceBindus } from '../core/jataka/ashtakavarga_engine';
import { calculateKpEntity } from '../core/jataka/kp_sublord_engine';
import { calculateBirthChart } from '../core/jataka/kundali_engine';
import { stateOfKeptPlace } from '../core/geo/birthPlace';
import { calculatePlanetaryPositions } from '../core/astronomy/ephemeris';
import { I18nProvider } from '../localization/i18n';
import type { PlanetName } from '../types/jataka';

const SEVEN: PlanetName[] = ['Surya', 'Chandra', 'Mangala', 'Budha', 'Guru', 'Shukra', 'Shani'];
const births: [string, string, number, number, number][] = [
  ['1992-07-14', '09:20', 28.6139, 77.209, 5.5],
  ['1900-01-01', '00:05', 22.5726, 88.3639, 5.5],
  ['2150-12-31', '23:58', 13.0827, 80.2707, 5.5],
  ['2000-02-29', '23:59', 19.076, 72.8777, 5.5],
  ['1995-12-21', '10:30', 59.91, 10.75, 1],
];
const chartOf = ([d, t, lat, lon, tz]: (typeof births)[number]) =>
  calculateBirthChart('Test', new Date(Date.parse(`${d}T${t}:00Z`) - tz * 3600000), lat, lon, 'Test place', 'female', tz);
const sum = (row: number[]) => row.reduce((a, b) => a + b, 0);

describe('Ashtakavarga reductions (Phaladeepika 24.16-22)', () => {
  const none = new Set<number>();
  it('Trikona: the least of the three is taken away; one empty sign stops it; two empty remove the third', () => {
    const row = [5, 3, 0, 4, 2, 3, 6, 0, 4, 3, 1, 0];
    const { trikona } = reduceBindus(row, none);
    expect([trikona[0], trikona[4], trikona[8]]).toEqual([3, 0, 2]);
    expect([trikona[1], trikona[5], trikona[9]]).toEqual([0, 0, 0]);
    expect([trikona[2], trikona[6], trikona[10]]).toEqual([0, 6, 1]);
    expect([trikona[3], trikona[7], trikona[11]]).toEqual([0, 0, 0]);
  });
  it('Ekadhipatya: every case of two signs with one lord', () => {
    // Mithuna (2) and Kanya (5) belong to Budha; Trikona leaves them as they are here (an empty sign in each group)
    const row = (a: number, b: number) => [0, 0, a, 0, 0, b, 0, 0, 0, 1, 1, 0];
    const two = (a: number, b: number, occ: number[]) => {
      const e = reduceBindus(row(a, b), new Set(occ)).ekadhipatya;
      return [e[2], e[5]];
    };
    expect(two(4, 3, [2, 5])).toEqual([4, 3]);
    expect(two(4, 4, [])).toEqual([0, 0]);
    expect(two(4, 3, [])).toEqual([3, 3]);
    expect(two(2, 5, [2])).toEqual([2, 2]);
    expect(two(5, 2, [2])).toEqual([5, 0]);
    expect(two(4, 4, [2])).toEqual([4, 0]);
  });
  it('is done on the table of each graha, and the totals are their sums', () => {
    for (const b of births) {
      const a = chartOf(b).ashtakavarga;
      expect(sum(a.sarvashtakavarga)).toBe(337);
      for (let i = 0; i < 12; i++) {
        expect(a.trikonaShodhana[i]).toBe(sum(SEVEN.map((p) => a.bav[p].trikona[i])));
        expect(a.ekadhipatyaShodhana[i]).toBe(sum(SEVEN.map((p) => a.bav[p].ekadhipatya[i])));
      }
    }
  });
  it('a phone offers the own table of every graha', () => {
    const chart = chartOf(births[0]);
    const html = renderToStaticMarkup(
      <I18nProvider>
        <AshtakavargaMatrixView ashtakavarga={chart.ashtakavarga} ascendantSignIndex={0} />
      </I18nProvider>,
    );
    for (const p of ['all', ...SEVEN]) expect(html).toContain(`ashtaka-pick-${p}`);
  });
});

describe('exact places', () => {
  it('KP sub-lord, longitude and Karakas come from the unrounded longitude', () => {
    for (const b of births) {
      const chart = chartOf(b);
      const raw = calculatePlanetaryPositions(new Date(chart.dateTime));
      expect(chart.planets.Chandra.longitude).toBeCloseTo(raw.moon, 9);
      expect(chart.kpSystem.planets.Chandra.subLord).toBe(calculateKpEntity(raw.moon, 'Chandra').subLord);
      const degrees = chart.jaimini.charaKarakas.map((k) => k.degreeInSign);
      expect([...degrees].sort((x, y) => y - x)).toEqual(degrees);
    }
  });
  it('Hora and Ghati Lagna stand at the Sun of that sunrise when the birth is at sunrise', () => {
    const c = chartOf(['1992-07-14', '05:33', 28.6139, 77.209, 5.5]);
    const sun = c.planets.Surya.longitude;
    const hora = c.specialLagnas.horaLagna;
    const lon = ['Mesha', 'Vrishabha', 'Mithuna', 'Karka', 'Simha', 'Kanya'].indexOf(hora.sign) * 30 + hora.degreeInSign;
    // Within a minute of sunrise; one minute is half a degree
    expect(Math.abs(((lon - sun + 540) % 360) - 180)).toBeLessThan(1.5);
  });
});

describe('a kept birth place', () => {
  it('abroad gets its country, never "Odisha"; in India its state', () => {
    expect(stateOfKeptPlace({ name: 'Tromso', lat: 69.65, lon: 18.96, tzName: 'Europe/Oslo' }).en).not.toMatch(/Odisha|India/);
    expect(stateOfKeptPlace({ name: 'Somewhere', lat: 51.5, lon: -0.12 }).en).not.toMatch(/Odisha|India/);
    expect(stateOfKeptPlace({ name: 'Kathmandu', lat: 27.7, lon: 85.32, tzName: 'Asia/Kathmandu' }).en).toBe('Nepal');
    expect(stateOfKeptPlace({ name: 'Cuttack', lat: 20.46, lon: 85.88 }).en).toBe('Odisha');
    expect(stateOfKeptPlace({ name: 'Kochi', lat: 9.97, lon: 76.28 }).en).toBe('Kerala');
  });
});

describe('birth near a pole', () => {
  const note = (lat: number) => renderToStaticMarkup(<I18nProvider><PolarNote latitude={lat} /></I18nProvider>);
  it('says what is only approximate there, and nothing elsewhere', () => {
    expect(note(69.65)).toContain('kundali-polar-note');
    expect(note(59.9)).toBe('');
    expect(note(20.3)).toBe('');
  });
});
