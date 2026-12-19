// The long Panchang tools as books, good times that hold Rahu Kaal or Yamagandam, and the exact
// hours of Bhadra on the day shown (19 Dec 2026).
import React from 'react';
import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ChoghadiyaHUD } from '../components/home/ChoghadiyaHUD';
import { GrahaTransitStrip } from '../components/home/GrahaTransitStrip';
import { DoshaWindowsCard, doshaDaySpan } from '../components/panjika/DoshaWindowsCard';
import { avoidPartsIn, buildShubhAshubhItems } from '../components/panjika/PanjikaTodayCards';
import { I18nProvider } from '../localization/i18n';
import { calculateOdiaCalendarDay } from '../core/panjika/odia_calendar_engine';
import { doshaOnDay } from '../core/panjika/doshaWindows';

const PURI = [19.8134, 85.8312] as const;
const istDay = (iso: string) => Date.parse(`${iso}T00:00:00+05:30`);
const text = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const source = (path: string) => readFileSync(path, 'utf8').replace(/\r\n/g, '\n');
const inLang = (lang: string, el: React.ReactElement) => {
  const map = new Map<string, string>([['divyajyoti_lang', lang]]);
  (globalThis as unknown as { localStorage: unknown }).localStorage = {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
    removeItem: (k: string) => void map.delete(k),
    clear: () => map.clear(),
  };
  return renderToStaticMarkup(<I18nProvider>{el}</I18nProvider>);
};

describe('Bhadra on the day shown', () => {
  it('finds the stretch of 20 December 2026 and none on a free day', () => {
    const found = doshaOnDay('bhadra', istDay('2026-12-20'));
    expect(found).toHaveLength(1);
    // Vishti is the half of the Tithi before Ekadashi ends (20:15)
    const at = (h: number, m: number) => istDay('2026-12-20') + (h * 60 + m) * 60000;
    expect(Math.abs(found[0].from - at(9, 18))).toBeLessThan(3 * 60000);
    expect(Math.abs(found[0].to - at(20, 15))).toBeLessThan(3 * 60000);
    expect(doshaOnDay('bhadra', istDay('2026-12-19'))).toHaveLength(0);
  });

  it('writes the hours in plain words, also over midnight', () => {
    const day = istDay('2026-12-20');
    const span = (from: number, to: number) => doshaDaySpan('en', (s) => s, { from: day + from * 3600000, to: day + to * 3600000 }, day);
    expect(span(9, 20)).toMatch(/09:00 AM.*08:00 PM/);
    expect(span(-5, 8)).toMatch(/until/i);
    expect(span(-5, 30)).toMatch(/all day/i);
    expect(span(20, 30)).toMatch(/next day/i);
  });
});

describe('good times that hold Rahu Kaal or Yamagandam', () => {
  it('names the part to leave out, and nothing when they only touch', () => {
    const avoid = [{ key: 'rahu', label: 'Rahu Kaal', startMin: 720, endMin: 810 }] as unknown as Parameters<typeof avoidPartsIn>[2];
    expect(avoidPartsIn(700, 740, avoid)).toHaveLength(1);
    expect(avoidPartsIn(600, 720, avoid)).toHaveLength(0);
    expect(avoidPartsIn(810, 900, avoid)).toHaveLength(0);
  });

  it('Friday: Abhijit stays a good time but says when Rahu Kaal starts or ends in it', () => {
    // Every weekday of one week: a note stands exactly where the two really overlap
    for (let d = 14; d <= 20; d++) {
      const day = calculateOdiaCalendarDay(new Date(2026, 11, d), ...PURI);
      const items = buildShubhAshubhItems({ language: 'en', adv: day.advanceMuhurtas, mu: day.panjika.muhurtas, isAbhijitAuspicious: true, formatTime: (s) => s });
      const ab = items.find((i) => i.key === 'abhijit');
      if (!ab || ab.startMin == null || ab.endMin == null) continue;
      const bad = items.filter((i) => ['rahu', 'yamaganda'].includes(i.key) && i.startMin! < ab.endMin! - 2 && i.endMin! > ab.startMin! + 2);
      expect(/Rahu|Yama/.test(String(ab.note ?? '')), `Dec ${d}`).toBe(bad.length > 0);
    }
  });
});

describe('the long tools are books', () => {
  it('Panchak, Bhadra and Gand Mool', () => {
    for (const lang of ['or', 'hi', 'en'] as const) {
      const html = inLang(lang, <DoshaWindowsCard language={lang} dateIso="2026-12-20" formatNumber={String} formatTime={(s) => s} nakshatraName={() => ''} />);
      expect(html).toContain('data-testid="dosha-book"');
      expect(html).toContain('data-testid="dosha-bhadra-span"');
      if (lang === 'en') expect(text(html)).toContain('On this day');
    }
  });

  it('Navagraha on phones: a page for each graha, the coming changes and my gochar', () => {
    const html = inLang('en', <GrahaTransitStrip selectedDate="2026-12-19" sunrise="06:15 AM" asBook />);
    expect(html).toContain('data-testid="graha-book"');
    for (const g of ['Surya', 'Chandra', 'Mangala', 'Budha', 'Guru', 'Shukra', 'Shani', 'Rahu', 'Ketu']) expect(html).toContain(`data-testid="graha-page-${g}"`);
    expect(html).toContain('data-testid="graha-upcoming-ingress"');
    expect(html).toContain('data-testid="graha-gochar-summary"');
    expect(html.split('data-testid="graha-detail"').length - 1).toBe(9);
    expect(html).not.toContain('data-testid="graha-planet-list"');
    // wide screens keep the list
    expect(inLang('en', <GrahaTransitStrip selectedDate="2026-12-19" sunrise="06:15 AM" />)).toContain('data-testid="graha-planet-list"');
  });

  it('the full Panchang and the Lagna table', () => {
    expect(source('src/components/home/DivineHeroSection.tsx')).toContain('testId="full-panchang-book"');
    expect(source('src/components/panjika/PanjikaHoraLagna.tsx')).toContain('testId="panjika-lagna-book"');
  });

  it('one Hindi name for Vrishabha on the Panchang page', () => {
    for (const f of ['src/components/calendar/CelestialPanchangaStage3D.tsx', 'src/components/home/ChoghadiyaHUD.tsx']) expect(source(f)).not.toMatch(/वृष(?!भ)/);
    expect(ChoghadiyaHUD).toBeTruthy();
  });
});
