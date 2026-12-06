import { describe, it, expect } from 'vitest';
import {
  GRAHA_FIELDS,
  dignityOf,
  findNextStation,
  findSignChange,
  findYutis,
  grahaStatesAt,
  houseFromRashi,
  pathAhead,
  shaniPhase,
  upcomingIngresses,
  type GrahaField,
} from '../core/astronomy/grahaGochar';

const ist = (y: number, m: number, d: number, hh = 0, mm = 0) => new Date(Date.UTC(y, m - 1, d, hh, mm) - 5.5 * 3600000);
const hoursApart = (a: Date, b: Date) => Math.abs(a.getTime() - b.getTime()) / 3600000;

describe('Graha gochar — searched from the ephemeris, checked against published dates', () => {
  it.each<[string, GrahaField, Date, number, number]>([
    // [label, graha, published moment (IST), new Rashi index, tolerance hours]
    ['Makara Sankranti 2026 (Drik 14 Jan 15:13)', 'sun', ist(2026, 1, 14, 15, 13), 9, 1],
    ['Mesha Sankranti 2025 (14 Apr 03:30)', 'sun', ist(2025, 4, 14, 3, 30), 0, 1],
    ['Shukra enters Mesha (31 May 2025 11:42)', 'venus', ist(2025, 5, 31, 11, 42), 0, 2],
    ['Rahu enters Kumbha (18 May 2025)', 'rahu', ist(2025, 5, 18, 16, 30), 10, 8],
    ['Mangala enters Simha (7 Jun 2025)', 'mars', ist(2025, 6, 7, 2, 28), 4, 24],
    // The ephemeris places the slow grahas within about a degree, so their Rashi change can be a few
    // days off; the UI shows those dates as 'about' (APPROX_INGRESS) and never with a clock time.
    ['Guru enters Mithuna (14 May 2025)', 'jupiter', ist(2025, 5, 14, 23, 20), 2, 48],
    ['Shani enters Meena (29 Mar 2025)', 'saturn', ist(2025, 3, 29, 21, 44), 11, 96],
  ])('%s', (_label, field, published, toRashi, tolHours) => {
    const from = new Date(published.getTime() - 20 * 86400000);
    const next = findSignChange(field, from, 1);
    expect(next).not.toBeNull();
    expect(next!.toRashi).toBe(toRashi);
    expect(hoursApart(next!.at, published)).toBeLessThan(tolHours);

    // Looking back from after the change finds the same moment.
    const after = new Date(published.getTime() + 5 * 86400000);
    const prev = findSignChange(field, after, -1);
    expect(prev).not.toBeNull();
    expect(prev!.toRashi).toBe(toRashi);
    expect(hoursApart(prev!.at, next!.at)).toBeLessThan(0.05);
  });

  it.each<[string, GrahaField, Date, 'retro' | 'direct']>([
    ['Budha turns Vakri (15 Mar 2025)', 'mercury', ist(2025, 3, 15, 12, 16), 'retro'],
    ['Budha turns Margi (7 Apr 2025)', 'mercury', ist(2025, 4, 7, 16, 38), 'direct'],
    ['Shukra turns Vakri (2 Mar 2025)', 'venus', ist(2025, 3, 2, 6, 36), 'retro'],
    ['Mangala turns Margi (24 Feb 2025)', 'mars', ist(2025, 2, 24, 7, 30), 'direct'],
    ['Shani turns Vakri (13 Jul 2025)', 'saturn', ist(2025, 7, 13, 9, 37), 'retro'],
    ['Guru turns Vakri (11 Nov 2025)', 'jupiter', ist(2025, 11, 11, 21, 41), 'retro'],
  ])('%s', (_label, field, published, becomes) => {
    const st = findNextStation(field, new Date(published.getTime() - 10 * 86400000));
    expect(st).not.toBeNull();
    expect(st!.becomes).toBe(becomes);
    expect(hoursApart(st!.at, published)).toBeLessThan(48);
  });

  it('Sun, Moon, Rahu and Ketu never station', () => {
    for (const f of ['sun', 'moon', 'rahu', 'ketu'] as GrahaField[]) expect(findNextStation(f, ist(2026, 1, 1))).toBeNull();
  });

  it('every graha has a next Rashi change, soonest first, Moon within ~2.5 days', () => {
    const from = ist(2026, 12, 6, 6);
    const list = upcomingIngresses(from);
    expect(list).toHaveLength(9);
    for (let i = 1; i < list.length; i++) expect(list[i].at.getTime()).toBeGreaterThanOrEqual(list[i - 1].at.getTime());
    expect(list[0].field).toBe('moon');
    expect(list[0].at.getTime() - from.getTime()).toBeLessThan(2.6 * 86400000);
    // Rahu and Ketu change Rashi together (always 180° apart)
    const rahu = list.find((x) => x.field === 'rahu')!;
    const ketu = list.find((x) => x.field === 'ketu')!;
    expect(hoursApart(rahu.at, ketu.at)).toBeLessThan(0.1);
    expect((rahu.toRashi + 6) % 12).toBe(ketu.toRashi);
  });

  it('states: nodes are always Vakri, Ketu opposite Rahu, Moon fastest, asta only near the Sun', () => {
    const states = grahaStatesAt(ist(2026, 12, 6, 6));
    expect(states.map((s) => s.field)).toEqual([...GRAHA_FIELDS]);
    const by = Object.fromEntries(states.map((s) => [s.field, s]));
    expect(by.rahu.retro && by.ketu.retro).toBe(true);
    expect(Math.round((((by.rahu.lon - by.ketu.lon) % 360) + 360) % 360)).toBe(180);
    expect(by.moon.speed).toBeGreaterThan(11);
    expect(by.moon.speed).toBeLessThan(15.5);
    expect(by.sun.speed).toBeGreaterThan(0.94);
    expect(by.sun.speed).toBeLessThan(1.03);
    for (const s of states) {
      expect(s.pada).toBeGreaterThanOrEqual(1);
      expect(s.pada).toBeLessThanOrEqual(4);
      if (s.asta) expect(s.sunGap!).toBeLessThanOrEqual(17);
    }
  });

  it('classical dignity tables', () => {
    expect(dignityOf('sun', 0)).toBe('uchcha');
    expect(dignityOf('sun', 6)).toBe('neecha');
    expect(dignityOf('saturn', 6)).toBe('uchcha');
    expect(dignityOf('saturn', 10)).toBe('own');
    expect(dignityOf('jupiter', 9)).toBe('neecha');
    expect(dignityOf('mercury', 5)).toBe('uchcha');
    expect(dignityOf('rahu', 1)).toBeNull();
  });

  it('Shani Sade Sati / Dhaiya from the Moon sign', () => {
    // Moon sign Kumbha (10): Shani in Makara (9) = 1st phase, Kumbha = 2nd, Meena = 3rd
    expect(shaniPhase(9, 10)).toBe('sade_sati_1');
    expect(shaniPhase(10, 10)).toBe('sade_sati_2');
    expect(shaniPhase(11, 10)).toBe('sade_sati_3');
    expect(shaniPhase(1, 10)).toBe('kantaka');
    expect(shaniPhase(5, 10)).toBe('ashtama');
    expect(shaniPhase(3, 10)).toBeNull();
    expect(houseFromRashi(0, 11)).toBe(2);
  });

  it('yuti groups grahas in one Rashi; path follows the real longitude', () => {
    const states = grahaStatesAt(ist(2026, 12, 6, 6));
    for (const y of findYutis(states)) {
      expect(y.fields.length).toBeGreaterThan(1);
      for (const f of y.fields) expect(states.find((s) => s.field === f)!.rashi).toBe(y.rashi);
    }
    const p = pathAhead('moon', ist(2026, 12, 6), 27, 54);
    expect(p).toHaveLength(55);
    expect(p[0].frac).toBe(0);
    expect(p[54].frac).toBe(1);
  });

  it('is fast enough to run on a phone for each date', () => {
    const t0 = performance.now();
    upcomingIngresses(ist(2026, 12, 6));
    for (const f of ['mercury', 'venus', 'mars', 'jupiter', 'saturn'] as GrahaField[]) findNextStation(f, ist(2026, 12, 6));
    expect(performance.now() - t0).toBeLessThan(400);
  });
});
