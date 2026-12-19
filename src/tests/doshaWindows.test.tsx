// Panchak, Bhadra and Gand Mool against times published for New Delhi 2026.
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { DoshaWindowsCard } from '../components/panjika/DoshaWindowsCard';
import { I18nProvider } from '../localization/i18n';
import { doshaWindows, type DoshaKind } from '../core/panjika/doshaWindows';
import { calculatePanjika } from '../core/panjika/panjika_engine';

const ist = (s: string) => Date.parse(`${s}:00+05:30`);
const diffMin = (a: number, b: number) => Math.abs(a - b) / 60000;

describe('Panchak, Bhadra, Gand Mool', () => {
  it('matches the published times', () => {
    // Bhadra of September and Gand Mool of April: drikpanchang.com for New Delhi (Asia/Kolkata, +05:30)
    const published: [DoshaKind, string, string][] = [
      ['panchak', '2026-01-21T01:35', '2026-01-25T13:35'],
      ['panchak', '2026-02-17T09:05', '2026-02-21T19:07'],
      ['panchak', '2026-03-16T18:14', '2026-03-21T02:27'],
      ['gandmool', '2026-02-01T23:58', '2026-02-03T22:10'],
      ['gandmool', '2026-02-20T20:07', '2026-02-22T17:54'],
      ['gandmool', '2026-04-07T02:57', '2026-04-09T08:48'],
      ['gandmool', '2026-04-16T13:59', '2026-04-18T09:42'],
      ['gandmool', '2026-04-24T20:14', '2026-04-26T20:27'],
      ['gandmool', '2026-07-15T21:46', '2026-07-17T18:34'],
      ['bhadra', '2026-01-02T18:53', '2026-01-03T05:11'],
      ['bhadra', '2026-09-03T04:25', '2026-09-03T15:27'],
      ['bhadra', '2026-09-06T08:41', '2026-09-06T19:29'],
      ['bhadra', '2026-09-09T12:30', '2026-09-09T23:29'],
      ['bhadra', '2026-09-14T19:20', '2026-09-15T07:44'],
      ['bhadra', '2026-09-18T13:00', '2026-09-19T02:13'],
      ['bhadra', '2026-09-22T08:55', '2026-09-22T21:43'],
      ['bhadra', '2026-09-25T23:06', '2026-09-26T10:46'],
      ['bhadra', '2026-09-29T06:13', '2026-09-29T17:09'],
    ];
    for (const [kind, from, to] of published) {
      const [w] = doshaWindows(kind, ist(from) - 3600000, 1);
      expect(diffMin(w.from, ist(from)), `${kind} ${from}: ${new Date(w.from + 19800000).toISOString()}`).toBeLessThan(4);
      expect(diffMin(w.to, ist(to)), `${kind} ${to}: ${new Date(w.to + 19800000).toISOString()}`).toBeLessThan(4);
    }
  });

  it('gives the running stretch first and then the next ones, in order', () => {
    for (const kind of ['panchak', 'bhadra', 'gandmool'] as const) {
      for (const year of [1900, 1950, 2026, 2100, 2150]) {
        const start = Date.UTC(year, 5, 1);
        const list = doshaWindows(kind, start, 8);
        list.forEach((w, i) => {
          expect(w.to, `${kind} ${year}`).toBeGreaterThan(w.from);
          if (i) expect(w.from).toBeGreaterThan(list[i - 1].to);
        });
        // Asked in the middle of a stretch, the same one comes back as "running"
        const [again] = doshaWindows(kind, (list[1].from + list[1].to) / 2, 1);
        expect(diffMin(again.from, list[1].from)).toBeLessThan(0.1);
        expect(diffMin(again.to, list[1].to)).toBeLessThan(0.1);
      }
    }
  });

  it('agrees with the Karana and Nakshatra of the Panchang itself', () => {
    for (const w of doshaWindows('bhadra', Date.UTC(2026, 0, 1), 12)) {
      for (const t of [w.from + 120000, w.to - 120000]) expect(calculatePanjika(new Date(t)).karana.nameKey).toBe('Vishti');
      for (const t of [w.from - 120000, w.to + 120000]) expect(calculatePanjika(new Date(t)).karana.nameKey).not.toBe('Vishti');
    }
    const MOOL = ['Ashwini', 'Ashlesha', 'Magha', 'Jyeshtha', 'Mula', 'Revati'];
    for (const w of doshaWindows('gandmool', Date.UTC(2026, 0, 1), 6)) {
      expect(MOOL).toContain(calculatePanjika(new Date(w.from + 120000)).nakshatra.nameKey);
      expect(MOOL).not.toContain(calculatePanjika(new Date(w.to + 120000)).nakshatra.nameKey);
    }
  });

  it('the screen names all three, says what is running, and keeps to one script', () => {
    const show = (language: 'or' | 'hi' | 'en', nowMs?: number) =>
      renderToStaticMarkup(<I18nProvider><DoshaWindowsCard language={language} dateIso="2026-02-18" nowMs={nowMs} formatNumber={String} formatTime={(s) => s.slice(0, 5)} nakshatraName={() => ''} /></I18nProvider>);
    const plain = (html: string) => html.replace(/<svg.*?<\/svg>/g, '').replace(/<[^>]+>/g, ' ');
    for (const [lang, name, foreign] of [
      ['or', 'ପଞ୍ଚକ', /[\u0900-\u0963A-Za-z]/],
      ['hi', 'पंचक', /[\u0B00-\u0B7FA-Za-z]/],
      ['en', 'Panchak', /[\u0900-\u0B7F]/],
    ] as const) {
      const html = show(lang, ist('2026-02-18T12:00'));
      expect(plain(html)).toContain(name);
      expect(plain(html)).not.toMatch(foreign);
      expect(html).toMatch(/data-testid="dosha-panchak" data-running="true"/); // 17–21 February
      expect(html).toMatch(/data-testid="dosha-gandmool" data-running="false"/);
    }
    expect(plain(show('en', ist('2026-02-18T12:00')))).toContain('Running now');
    expect(plain(show('en'))).not.toContain('Running now'); // another date than today
  });

  it('names the Panchak by the weekday it starts on', () => {
    expect(doshaWindows('panchak', ist('2026-02-17T00:00'), 1)[0].panchakType).toBe('agni'); // Tuesday
    expect(doshaWindows('panchak', ist('2026-03-16T00:00'), 1)[0].panchakType).toBe('raja'); // Monday
    expect(doshaWindows('panchak', ist('2026-01-20T12:00'), 1)[0].panchakType).toBeNull(); // Wednesday
  });
});
