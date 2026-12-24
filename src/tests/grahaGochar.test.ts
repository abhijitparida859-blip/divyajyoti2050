import { describe, it, expect } from 'vitest';
import {
  GRAHA_FIELDS,
  dignityOf,
  findNextStation,
  findSignChange,
  findTrueNodeSignChange,
  findYutis,
  grahaStatesAt,
  houseFromRashi,
  pathAhead,
  shaniPhase,
  signedArc,
  trueNodeLongitudeAt,
  upcomingIngresses,
  type GrahaField,
} from '../core/astronomy/grahaGochar';
import { calculateLunarNodesSidereal } from '../core/astronomy/ephemeris';

const ist = (y: number, m: number, d: number, hh = 0, mm = 0) => new Date(Date.UTC(y, m - 1, d, hh, mm) - 5.5 * 3600000);
const hoursApart = (a: Date, b: Date) => Math.abs(a.getTime() - b.getTime()) / 3600000;

describe('Graha gochar — searched from the ephemeris, checked against published dates', () => {
  it('gives the same moment whatever moment the search starts from', () => {
    // Two cards of the Panchang page start from "now" and from sunrise; a 2 s spread once showed 05:33 and 05:34 PM.
    for (const field of ['moon', 'sun', 'mars'] as GrahaField[]) {
      const at = Array.from({ length: 12 }, (_, i) => findSignChange(field, new Date(ist(2026, 12, 24).getTime() + i * 2.7 * 3600000))!.at.getTime());
      expect(Math.max(...at) - Math.min(...at), field).toBeLessThanOrEqual(50);
    }
  });

  it.each<[string, GrahaField, Date, number, number]>([
    // [label, graha, published moment (IST), new Rashi index, tolerance hours]
    ['Makara Sankranti 2026 (Drik 14 Jan 15:13)', 'sun', ist(2026, 1, 14, 15, 13), 9, 1],
    ['Mesha Sankranti 2025 (14 Apr 03:30)', 'sun', ist(2025, 4, 14, 3, 30), 0, 1],
    ['Shukra enters Mesha (31 May 2025 11:42)', 'venus', ist(2025, 5, 31, 11, 42), 0, 1],
    // Drik says 16:30; its ayanamsha is 24.4″ larger (see the Rahu block below) — 19:33 with the Rashtriya Panchang Lahiri.
    ['Rahu enters Kumbha (18 May 2025)', 'rahu', ist(2025, 5, 18, 16, 30), 10, 3.5],
    ['Mangala enters Simha (7 Jun 2025)', 'mars', ist(2025, 6, 7, 2, 28), 4, 2],
    // Guru / Shani follow JPL DE441 (precession + residual series in ephemeris.ts): the published
    // moments are met within about an hour (JPL itself puts Guru's change at 22:37 IST).
    ['Guru enters Mithuna (14 May 2025)', 'jupiter', ist(2025, 5, 14, 23, 20), 2, 2],
    ['Shani enters Meena (29 Mar 2025)', 'saturn', ist(2025, 3, 29, 21, 44), 11, 1],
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
    expect(hoursApart(st!.at, published)).toBeLessThan(3);
  });

  describe('Rahu — Madhyam (mean) and Spashta (true), against Drik Panchang 2022–2030 (New Delhi)', () => {
    // Drik's Lahiri ayanamsha is 24.4″ larger than the Rashtriya Panchang / Swiss Ephemeris Lahiri used
    // here (measured from its Sun, Guru, Shani and Rahu positions; JHora shows 24°13′19″ on 1 Jan 2026,
    // the same as this app). So at each Drik moment our node must stand exactly that far from the Rashi edge.
    const DRIK_EXTRA_AYANAMSHA = 24.4 / 3600;
    const edgeArc = (lon: number, toRashi: number) => signedArc(((toRashi + 1) % 12) * 30, lon - DRIK_EXTRA_AYANAMSHA);

    it.each<[string, Date, number]>([
      ['Mesha 12 Apr 2022 10:35', ist(2022, 4, 12, 10, 35), 0],
      ['Meena 30 Oct 2023 13:33', ist(2023, 10, 30, 13, 33), 11],
      ['Kumbha 18 May 2025 16:30', ist(2025, 5, 18, 16, 30), 10],
      ['Makara 5 Dec 2026 19:28', ist(2026, 12, 5, 19, 28), 9],
      ['Dhanu 23 Jun 2028 22:25', ist(2028, 6, 23, 22, 25), 8],
      ['Vrishchika 11 Jan 2030 01:23', ist(2030, 1, 11, 1, 23), 7],
    ])('Madhyam Rahu enters %s', (_label, at, toRashi) => {
      expect(Math.abs(edgeArc(calculateLunarNodesSidereal(at).meanRahu, toRashi)) * 3600).toBeLessThan(1.5);
      const found = findSignChange('rahu', new Date(at.getTime() - 20 * 86400000), 1)!;
      expect(found.toRashi).toBe(toRashi);
      expect(hoursApart(found.at, at)).toBeLessThan(3.2); // the 24.4″ is ~3.05 h of Rahu's motion
    });

    it.each<[string, Date, number]>([
      ['Mesha 17 Mar 2022 05:06', ist(2022, 3, 17, 5, 6), 0],
      ['Meena 29 Nov 2023 00:46', ist(2023, 11, 29, 0, 46), 11],
      ['Kumbha 29 May 2025 23:03', ist(2025, 5, 29, 23, 3), 10],
      ['Makara 25 Nov 2026 16:34', ist(2026, 11, 25, 16, 34), 9],
      ['Dhanu 24 May 2028 12:34', ist(2028, 5, 24, 12, 34), 8],
      ['Vrishchika 4 Feb 2030 11:43', ist(2030, 2, 4, 11, 43), 7],
    ])('Spashta Rahu enters %s', (_label, at, toRashi) => {
      expect(Math.abs(edgeArc(calculateLunarNodesSidereal(at).trueRahu, toRashi))).toBeLessThan(0.012);
      const found = findTrueNodeSignChange('rahu', new Date(at.getTime() - 3 * 86400000), 1)!;
      expect(found.toRashi).toBe(toRashi);
      expect(hoursApart(found.at, at)).toBeLessThan(2.5);
      // Spashta Ketu changes at the same moment, into the opposite Rashi
      const ketu = findTrueNodeSignChange('ketu', new Date(at.getTime() - 3 * 86400000), 1)!;
      expect(hoursApart(ketu.at, found.at)).toBeLessThan(0.05);
      expect(ketu.toRashi).toBe((toRashi + 6) % 12);
      expect(Math.abs(signedArc(trueNodeLongitudeAt('rahu', at) + 180, trueNodeLongitudeAt('ketu', at)))).toBeLessThan(1e-9);
    });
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
