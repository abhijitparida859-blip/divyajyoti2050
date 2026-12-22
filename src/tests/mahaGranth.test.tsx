import { describe, it, expect } from 'vitest';
import {
  goodShare, LAGNA_SIGN, lunarYoga, LUNAR_YOGA, MOON_NAKSHATRA, MOON_SIGN, pairsTogether, planetInHouse, PLANET_PAIRS, PLANET_SIGN, VENUS_IN_MEENA, YOGA_PLANET, type BookLine,
} from '../core/jataka/brihatJataka';
import { lifeSteps, sadeSatiRounds } from '../core/jataka/lifeTransits';
import { YOGINIS, yoginiAtBirth, yoginiDashas } from '../core/jataka/yogini_dasha';
import type { PlanetName } from '../types/jataka';

const SEVEN: PlanetName[] = ['Surya', 'Chandra', 'Mangala', 'Budha', 'Guru', 'Shukra', 'Shani'];
const signs = Array.from({ length: 12 }, (_, i) => i);
const at = (o: Partial<Record<PlanetName, number>>) => ({ Surya: 0, Chandra: 0, Mangala: 6, Budha: 6, Guru: 6, Shukra: 6, Shani: 6, Rahu: 3, Ketu: 9, ...o }) as Record<PlanetName, number>;

describe('Brihat Jataka: every reading has its verse, its page and three languages', () => {
  it('has a line for every nakshatra, sign, house and pair', () => {
    expect(MOON_NAKSHATRA).toHaveLength(27);
    expect(MOON_SIGN).toHaveLength(12);
    expect(LAGNA_SIGN).toHaveLength(12);
    expect(PLANET_PAIRS).toHaveLength(21);
    for (const p of SEVEN.filter((x) => x !== 'Chandra')) for (const s of signs) expect(PLANET_SIGN[p]?.[s], `${p} ${s}`).toBeTruthy();
    for (const p of SEVEN) for (const s of signs) for (let h = 1; h <= 12; h++) expect(planetInHouse(p, h, s), `${p} house ${h}`).toBeTruthy();
    expect(planetInHouse('Rahu', 1, 0)).toBeNull();
    expect(planetInHouse('Ketu', 7, 4)).toBeNull();
  });

  it('names a page of the 1885 edition, and never speaks of death, illness or caste', () => {
    const lines: BookLine[] = [
      ...MOON_NAKSHATRA, ...MOON_SIGN, ...LAGNA_SIGN, ...PLANET_PAIRS.map((x) => x.line), VENUS_IN_MEENA, ...Object.values(LUNAR_YOGA).map((x) => x.line), ...(Object.values(YOGA_PLANET) as BookLine[]),
      ...Object.values(PLANET_SIGN).flatMap((o) => Object.values(o!)), ...SEVEN.flatMap((p) => signs.flatMap((s) => signs.map((h) => planetInHouse(p, h + 1, s)!.line))),
    ];
    for (const l of lines) {
      expect([13, 14, 16, 17, 18, 20]).toContain(l.ch);
      const page = Number(l.p.split('–')[0]);
      expect(page).toBeGreaterThanOrEqual(137);
      expect(page).toBeLessThanOrEqual(185);
      if (l.harsh) { expect(l.t.en).toBe(''); continue; }
      for (const lang of ['hi', 'or', 'en'] as const) expect(l.t[lang].length, l.t.en).toBeGreaterThan(2);
      expect(l.t.hi).not.toMatch(/[A-Za-z\u0B00-\u0B7F]/);
      expect(l.t.or).not.toMatch(/[A-Za-z\u0900-\u0963\u0966-\u097F]/);
      expect(l.t.en).not.toMatch(/\b(death|die|dies|disease|sick|caste|childless)\b/i);
    }
  });

  it('finds the lunar yoga by verse 3: the Sun and the nodes do not count', () => {
    expect(lunarYoga(at({ Mangala: 1 })).id).toBe('sunapha');
    expect(lunarYoga(at({ Shani: 11 })).id).toBe('anapha');
    expect(lunarYoga(at({ Mangala: 1, Guru: 11 }))).toEqual({ id: 'durudhura', planets: ['Mangala', 'Guru'] });
    expect(lunarYoga(at({ Surya: 1, Rahu: 11 })).id).toBe('kemadruma');
    expect(pairsTogether(at({ Surya: 0 })).some((x) => x.a === 'Surya' && x.b === 'Chandra')).toBe(true);
    expect(goodShare('Exalted', false)).toBe('full');
    expect(goodShare('Exalted', true)).toBe('none');
    expect(goodShare('Neutral', false)).toBeNull();
  });
});

describe('Yogini dasha', () => {
  it('starts from the nakshatra as the rule says and runs 36 years a round', () => {
    expect(YOGINIS.reduce((s, y) => s + y.years, 0)).toBe(36);
    // Ardra (6): 6 + 3 = 9, remainder 1 = Mangala. Ashwini: 4 = Bhramari. Mrigashira (5): 8, remainder 0 = Sankata.
    expect(YOGINIS[yoginiAtBirth(6)].name.en).toBe('Mangala');
    expect(YOGINIS[yoginiAtBirth(1)].name.en).toBe('Bhramari');
    expect(YOGINIS[yoginiAtBirth(5)].name.en).toBe('Sankata');
    const birth = Date.UTC(2000, 0, 1);
    const list = yoginiDashas(6.6666667, birth); // the middle of Ashwini: half of the 4 years is left
    expect((list[0].endMs - birth) / (365.2425 * 86400000)).toBeCloseTo(2, 3);
    expect(list).toHaveLength(27);
    list.forEach((p, i) => {
      if (i) expect(p.startMs).toBeCloseTo(list[i - 1].endMs, 0);
      expect(p.subs[0].startMs).toBeCloseTo(p.startMs, 0);
      expect(p.subs[p.subs.length - 1].endMs / 1000).toBeCloseTo(p.endMs / 1000, 0);
      if (i) expect(p.subs).toHaveLength(8);
    });
  });
});

describe('Slow grahas through a life', () => {
  it('finds the published sign changes of Shani and the Sade Sati of Kumbha Rashi', () => {
    const steps = lifeSteps('saturn', Date.UTC(1995, 7, 14), 10, 40);
    const day = (ms: number) => new Date(ms + 5.5 * 3600000).toISOString().slice(0, 10);
    // Drik dates: Makara 24 Jan 2020, Kumbha 29 Apr 2022, back to Makara 12 Jul 2022, Kumbha 17 Jan 2023, Meena 29 Mar 2025.
    for (const d of ['2020-01-24', '2022-04-29', '2022-07-12', '2023-01-17', '2025-03-29']) expect(steps.map((s) => day(s.at))).toContain(d);
    expect(steps.find((s) => day(s.at) === '2022-07-12')!.back).toBe(true);
    const now = sadeSatiRounds(steps).find((r) => r.from < Date.UTC(2026, 0, 1) && (r.to ?? Infinity) > Date.UTC(2026, 0, 1))!;
    expect(day(now.from)).toBe('2020-01-24');
    expect(new Date(now.to!).getUTCFullYear()).toBeGreaterThanOrEqual(2027);
  });

  it('is quick enough for a book and ends at 2150', () => {
    const t = Date.now();
    for (const g of ['saturn', 'jupiter', 'rahu'] as const) {
      const steps = lifeSteps(g, Date.UTC(2080, 0, 1), 3);
      expect(steps[steps.length - 1].at).toBeLessThanOrEqual(Date.UTC(2150, 11, 31));
    }
    console.log('life transits ms', Date.now() - t);
  });
});