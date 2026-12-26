// Milan's good wedding days are the Calendar's own days that also suit the couple (20 Dec 2026).
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { PAN_INDIA_MAJOR_CITIES } from '../core/geo/mobileLocationService';
import { calculatePlanetaryPositions } from '../core/astronomy/ephemeris';
import { getCivilWeekday, istInstantFromTotalMinutes } from '../core/astronomy/istTime';
import { calculateBirthChart } from '../core/jataka/kundali_engine';
import { ODISHA_COMPREHENSIVE_LOCATIONS } from '../core/jataka/odisha_geography_db';
import { coupleWeddingDays } from '../core/milan/coupleWeddingDays';
import { calculateAdvancedMilan } from '../core/milan/milan_engine';
import { ceremonyWindow } from '../core/muhurta/muhurta_finder_engine';

const DELHI = { lat: 28.6139, lon: 77.209 };
const NOW = new Date('2026-12-20T06:00:00Z');

describe('Milan wedding days', () => {
  it('never names a day the Calendar does not have, whatever the birth stars', () => {
    // 10 and 11 Nov 2027 were on this list too: they come after Dev Uthani and Drik Panchang does publish them
    const wrongBefore = ['2027-3-15', '2027-10-20', '2027-11-1', '2027-11-3', '2027-11-5', '2027-11-12', '2027-12-8'];
    let seen = 0;
    for (let i = 0; i < 27; i++) {
      const moon = { groomNak: i, groomSign: Math.floor((i * 4) / 9), brideNak: (i * 5 + 3) % 27, brideSign: Math.floor((((i * 5 + 3) % 27) * 4) / 9) };
      const days = coupleWeddingDays(moon, DELHI, 99, NOW);
      for (const d of days) {
        seen++;
        const win = ceremonyWindow('vivaha', d.day, getCivilWeekday(d.day), DELHI.lat, DELHI.lon);
        expect(win).not.toBeNull();
        expect(d.nakshatra).toBe(win!.nakshatra);
        expect(d.tithi).toBe(win!.tithi);
        expect(wrongBefore).not.toContain(`${d.day.year}-${d.day.month + 1}-${d.day.day}`);
        // Tara and Moon of both, at the start and at the end of the hours shown
        for (const min of [d.fromMinutes, d.toMinutes]) {
          const lon = calculatePlanetaryPositions(istInstantFromTotalMinutes(d.day, min)).moon;
          const nak = Math.floor(lon / (360 / 27));
          const sign = Math.floor(lon / 30);
          for (const n of [moon.groomNak, moon.brideNak]) expect([2, 4, 6]).not.toContain(((nak - n + 27) % 27) % 9);
          for (const s of [moon.groomSign, moon.brideSign]) expect([8, 12]).not.toContain(((sign - s + 12) % 12) + 1);
        }
      }
    }
    expect(seen).toBeGreaterThan(50);
  }, 60000);

  it('loses no day only because the last minute touches the next star', () => {
    let edgeOnly = 0;
    const suits = (ms: number, births: Array<[number, number]>) => {
      const lon = calculatePlanetaryPositions(new Date(ms)).moon;
      const nak = Math.floor(lon / (360 / 27));
      const sign = Math.floor(lon / 30);
      return births.every(([n, s]) => ![2, 4, 6].includes(((nak - n + 27) % 27) % 9) && ![8, 12].includes(((sign - s + 12) % 12) + 1));
    };
    const windows: Array<{ iso: string; from: number; to: number }> = [];
    for (let i = 1; i <= 365; i++) {
      const c = new Date(Date.UTC(2026, 11, 20 + i));
      const d = { year: c.getUTCFullYear(), month: c.getUTCMonth(), day: c.getUTCDate() };
      const w = ceremonyWindow('vivaha', d, getCivilWeekday(d), DELHI.lat, DELHI.lon);
      if (w) windows.push({ iso: `${d.year}-${d.month}-${d.day}`, from: w.from, to: w.to });
    }
    for (let i = 0; i < 27; i++) {
      const b = (i * 5 + 3) % 27;
      const births: Array<[number, number]> = [[i, Math.floor((i * 4) / 9)], [b, Math.floor((b * 4) / 9)]];
      const named = coupleWeddingDays({ groomNak: i, groomSign: births[0][1], brideNak: b, brideSign: births[1][1] }, DELHI, 99, NOW).map((d) => `${d.day.year}-${d.day.month}-${d.day.day}`);
      const inside = windows.filter((w) => [w.from + 180000, (w.from + w.to) / 2, w.to - 180000].every((ms) => suits(ms, births)));
      expect(named).toEqual(inside.map((w) => w.iso));
      edgeOnly += inside.filter((w) => !suits(w.from, births) || !suits(w.to, births)).length;
    }
    expect(edgeOnly).toBeGreaterThan(0);
  }, 60000);

  it('the sample couple gets the cities it names', () => {
    const src = readFileSync(resolve(__dirname, '../components/milan/MilanMatchView.tsx'), 'utf8');
    for (const [id, name] of [['delhi', 'New Delhi'], ['mumbai', 'Mumbai']]) {
      expect(src).toContain(`'${id}'`);
      expect(ODISHA_COMPREHENSIVE_LOCATIONS.find((l) => l.id === id)?.name.en).toBe(name);
    }
    expect(/'in_(delhi|mumbai)'/.test(src)).toBe(false);
    expect(PAN_INDIA_MAJOR_CITIES.some((c) => c.id === 'in_jaipur')).toBe(true);
  });

  it('gives the first days in date order with hours in 3 languages, the place, and no score', () => {
    const g = calculateBirthChart('g', new Date(Date.UTC(1995, 2, 1, 4)), 28.61, 77.2, '', 'male', 5.5);
    const b = calculateBirthChart('b', new Date(Date.UTC(1997, 5, 9, 4)), 28.61, 77.2, '', 'female', 5.5);
    const r = calculateAdvancedMilan(g, b, { place: { ...DELHI, name: { en: 'New Delhi', hi: 'नई दिल्ली', or: 'ନୂଆଦିଲ୍ଲୀ' } } });
    const days = r.muhurta.upcomingVivahaDates!;
    expect(days.length).toBeLessThanOrEqual(10);
    expect(days.map((d) => d.dateIso)).toEqual([...days.map((d) => d.dateIso)].sort());
    expect(r.muhurta.place?.hi).toBe('नई दिल्ली');
    for (const d of days) {
      expect(d.time.or).toMatch(/[୦-୯]/);
      expect(d.time.hi).toMatch(/[०-९]/);
      expect(JSON.stringify(d)).not.toContain('%');
    }
    expect(calculateAdvancedMilan(g, b, { skipWeddingDays: true }).muhurta.upcomingVivahaDates).toEqual([]);
  });

  it('never says "no dosha left" while one is, and lists no empty remedies', () => {
    for (let i = 0; i < 40; i++) {
      const g = calculateBirthChart('g', new Date(Date.UTC(1995, 2, 1 + i, 4)), 28.61, 77.2, '', 'male', 5.5);
      const b = calculateBirthChart('b', new Date(Date.UTC(1997, 5, 1 + i * 3, 9)), 28.61, 77.2, '', 'female', 5.5);
      const r = calculateAdvancedMilan(g, b, { skipWeddingDays: true, groomGotra: i % 2 ? 'Kashyapa' : undefined, brideGotra: i % 2 ? 'Kashyapa' : undefined });
      const plan = r.shastricUpayaPlan!;
      const left = r.doshaChecks.filter((d) => d.active && !d.cancelled).length;
      expect(plan.needsSpecialParihara).toBe(plan.items.length > 0);
      if (left > 0) expect(plan.headline.en).not.toContain('No major dosha');
    }
  });
});
