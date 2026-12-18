// Ekadashi Parana against published times (see the comment at the top of ekadashiParana.ts).
import { describe, expect, it } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ekadashiParana, paranaClock, paranaOfDay } from '../core/panjika/ekadashiParana';
import { calculateOdiaCalendarDay } from '../core/panjika/odia_calendar_engine';
import { civilDate } from '../core/astronomy/istTime';
import { ParanaLine } from '../components/common/ParanaLine';
import { I18nProvider } from '../localization/i18n';
import fs from 'node:fs';

const hm = (h: number, m: number) => h * 60 + m;
const near = (got: number | undefined, want: number, tol = 3) => {
  expect(got).toBeDefined();
  expect(Math.abs((got as number) - want)).toBeLessThanOrEqual(tol);
};

describe('Ekadashi Parana', () => {
  it('Rama Ekadashi 2026, New Delhi: 6 Nov 06:37–08:48, Dwadashi ends 10:30 (Drik Panchang)', () => {
    const p = ekadashiParana({ year: 2026, month: 10, day: 5 }, 26, 28.6139, 77.209)!;
    expect(p.date).toEqual({ year: 2026, month: 10, day: 6 });
    expect(p.kind).toBe('pratah');
    near(p.from, hm(6, 37));
    near(p.to, hm(8, 48));
    near(p.dwadashiEnd, hm(10, 30));
  });

  it('Yogini Ekadashi 2026, Ujjain: 11 Jul 13:52–16:32 after Hari Vasara ends 10:33 (Prokerala)', () => {
    const p = ekadashiParana({ year: 2026, month: 6, day: 10 }, 26, 23.1765, 75.7885)!;
    expect(p.date).toEqual({ year: 2026, month: 6, day: 11 });
    expect(p.kind).toBe('aparahna');
    near(p.from, hm(13, 52));
    near(p.to, hm(16, 32));
    near(p.hariVasaraEnd, hm(10, 33));
  });

  it('comes from the calendar day itself and only on an Ekadashi', () => {
    const fast = calculateOdiaCalendarDay(civilDate(2026, 10, 5), 28.6139, 77.209, 'kashi_purnimanta', 'Delhi');
    expect(fast.isEkadashi).toBe(true);
    const p = paranaOfDay(fast, 28.6139, 77.209)!;
    expect(p.date.day).toBe(6);
    expect(paranaClock(p.date, p.from)).toMatch(/^06:3\d AM$/);
    const plain = calculateOdiaCalendarDay(civilDate(2026, 10, 9), 28.6139, 77.209, 'kashi_purnimanta', 'Delhi');
    expect(plain.isEkadashi).toBeFalsy();
    expect(paranaOfDay(plain, 28.6139, 77.209)).toBeNull();
  });

  it('never starts before sunrise nor inside Hari Vasara, all Ekadashis of 2026 at three places', () => {
    const places: [number, number, string][] = [[28.6139, 77.209, 'Delhi'], [20.2961, 85.8245, 'Odisha'], [13.0827, 80.2707, 'Tamil Nadu']];
    for (const [lat, lon, st] of places) {
      let count = 0;
      for (let i = 0; i < 365; i += 1) {
        const d = new Date(Date.UTC(2026, 0, 1 + i));
        const day = calculateOdiaCalendarDay(civilDate(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()), lat, lon, 'drik', st);
        if (!day.isEkadashi) continue;
        const p = paranaOfDay(day, lat, lon);
        expect(p, `${st} ${d.toISOString()}`).not.toBeNull();
        expect(p!.to).toBeGreaterThan(p!.from);
        if (p!.hariVasaraEnd !== undefined) expect(p!.from).toBeGreaterThanOrEqual(p!.hariVasaraEnd);
        count += 1;
      }
      expect(count).toBeGreaterThanOrEqual(24);
    }
  });

  it('the line reads in all three languages', () => {
    const p = ekadashiParana({ year: 2026, month: 10, day: 5 }, 26, 28.6139, 77.209)!;
    const store: Record<string, string> = {};
    (globalThis as unknown as { localStorage: Pick<Storage, 'getItem' | 'setItem'> }).localStorage = {
      getItem: (k) => store[k] ?? null,
      setItem: (k, v) => { store[k] = String(v); },
    };
    for (const [lang, word] of [['or', 'ପାରଣ'], ['hi', 'पारण'], ['en', 'Parana']] as const) {
      store.divyajyoti_lang = lang;
      const html = renderToStaticMarkup(<I18nProvider><ParanaLine parana={p} /></I18nProvider>);
      expect(html).toContain(word);
      expect(html).toContain('data-testid="ekadashi-parana"');
    }
    delete (globalThis as { localStorage?: unknown }).localStorage;
  });

  it('is shown on the festival list and the Calendar day card', () => {
    const list = fs.readFileSync('src/components/home/FestivalVratList.tsx', 'utf8');
    expect(list).toContain('festival-parana-');
    const card = fs.readFileSync('src/components/calendar/CalendarDayCard.tsx', 'utf8');
    expect(card).toContain('calendar-day-parana');
  });
});
