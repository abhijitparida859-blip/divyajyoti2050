// Print calendar v2: the year book (cover, year page, notes, back page), moon phases, paper sizes and
// cut marks, where the 12 months start, and the grouped festival list of a month page.
import React from 'react';
import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import { BackPage, CoverPage, NotesPage, YearGlancePage, coverBoxFor } from '../components/print/CalendarPrintBook';
import { litShare } from '../components/print/CalendarPrintArt';
import { PICTURE_BOX } from '../components/print/CalendarPrintPages';
import { drawCutMarks } from '../components/print/CalendarPrintStudio';
import { BLEED_MM, MARK_ROOM_MM, PRINT_INKS, PRINT_PAPERS, buildGlance, buildPrintMonth, isNewYearDay, miniMonth, paperOf, type PrintLang } from '../components/print/calendarPrint';
import { buildMonth, monthIndex } from '../components/calendar/calendarShared';
import { getRepresentativeLocationForState } from '../core/geo/mobileLocationService';
import { getRecommendedPanjikaForState } from '../core/panjika/odia_calendar_engine';

const dataFor = (stateEn: string, year: number, month: number) => {
  const loc = getRepresentativeLocationForState(stateEn);
  return buildMonth({ lat: loc.lat, lon: loc.lon, editionId: getRecommendedPanjikaForState(stateEn), stateEn }, monthIndex(year, month));
};
const printMonth = (stateEn: string, lang: PrintLang, year: number, month: number) =>
  buildPrintMonth(dataFor(stateEn, year, month), { stateEn, language: lang, num: String, tithiName: (k) => k, nakshatraName: (k) => k, useLocalScript: false });
const firstNewYearDay = (stateEn: string, year: number, months: number[], kind: 'chaitra' | 'mesha' | 'simha' | 'kartika') => {
  for (const m of months) {
    const d = dataFor(stateEn, year, m).days.find((x) => isNewYearDay(x, kind));
    if (d) return `${year}-${m + 1}-${d.dayOfMonth}`;
  }
  return '';
};
const shop = { id: 's', name: 'Ganesh Sweets', line: 'Sweets and snacks', phone: '9876543210', address: 'Main road', offer: 'Wedding orders welcome', link: '', logo: '', photo: '', services: '', monthOffers: Array(12).fill('') };

describe('Print calendar v2', () => {
  it('moon: dark on Amavasya, full on Purnima, half on the eighth day', () => {
    expect(litShare(30)).toBe(0);
    expect(litShare(15)).toBe(1);
    expect(litShare(8)).toBeCloseTo(8 / 15);
    expect(litShare(23)).toBeCloseTo(7 / 15);
  });

  it('a small month has the right first weekday and number of days', () => {
    const feb = miniMonth(2028, 1, 'en', String);
    expect(feb.nums).toHaveLength(29);
    expect(feb.firstWd).toBe(2); // 1 Feb 2028 is a Tuesday
    expect(miniMonth(2027, 0, 'en', String).firstWd).toBe(5);
  });

  it('new year days come from the engine (Gujarat 2027 published dates)', () => {
    // Chaitra Shukla Pratipada 7 Apr, Mesha Sankranti 14 Apr, Bestu Varas 30 Oct, Chingam 1 on 17 Aug
    expect(firstNewYearDay('Gujarat', 2027, [2, 3], 'chaitra')).toBe('2027-4-7');
    expect(firstNewYearDay('Gujarat', 2027, [3], 'mesha')).toBe('2027-4-14');
    expect(firstNewYearDay('Gujarat', 2027, [9, 10], 'kartika')).toBe('2027-10-30');
    expect(firstNewYearDay('Kerala', 2027, [7, 8], 'simha')).toBe('2027-8-17');
  });

  it('a festival on several days is listed once with all its dates', () => {
    const m = printMonth('Odisha', 'en', 2027, 5);
    const texts = m.festGroups.map((g) => g.text);
    expect(new Set(texts).size).toBe(texts.length);
    for (const g of m.festGroups) expect(g.nums.length).toBeGreaterThan(0);
  });

  it('the year page lists holidays from the month pages and marks each day once', () => {
    const months = Array.from({ length: 12 }, (_, i) => printMonth('Odisha', 'hi', 2027, i));
    const g = buildGlance(months);
    expect(g.months).toHaveLength(12);
    const holidayDays = months.reduce((n, m) => n + m.days.filter((d) => d.holidayName).length, 0);
    expect(g.holidays).toHaveLength(holidayDays);
    for (const m of g.months) {
      expect(m.marks).toHaveLength(m.nums.length);
      expect(m.moons.filter((x) => x === 'full').length).toBeGreaterThanOrEqual(1);
    }
    const html = renderToStaticMarkup(<YearGlancePage glance={g} weekdays={months[0].weekdays} ink={PRINT_INKS[0]} lang="hi" place="भुवनेश्वर" yearLabel="२०२७" />);
    expect(html.match(/data-print-part="glance-month"/g)).toHaveLength(12);
    expect(html.replace(/<[^>]+>/g, ' ')).not.toMatch(/undefined|NaN|null/);
  }, 60000);

  it('cover, notes and both back pages draw in three languages', () => {
    const months = Array.from({ length: 12 }, (_, i) => printMonth('Odisha', 'en', 2027, i));
    const minis = buildGlance(months).months;
    for (const lang of ['or', 'hi', 'en'] as const) {
      const pages = [
        <CoverPage key="c" ink={PRINT_INKS[1]} lang={lang} owner={{ kind: 'home', family: 'Panda family' }} place="Puri" picture="" yearLabel="2027" months={minis.map((m) => m.title)} span="" />,
        <CoverPage key="s" ink={PRINT_INKS[1]} lang={lang} owner={{ kind: 'shop', shop }} place="Puri" picture="" yearLabel="2027" months={minis.map((m) => m.title)} span="" />,
        <NotesPage key="n" ink={PRINT_INKS[1]} lang={lang} place="Puri" yearLabel="2027" />,
        <BackPage key="b" ink={PRINT_INKS[1]} lang={lang} owner={{ kind: 'home', family: '' }} place="Puri" yearLabel="2027" family={[{ when: '20 April 2027', name: 'Maa', what: 'Birthday (Tithi)' }]} />,
      ];
      for (const p of pages) expect(renderToStaticMarkup(p).replace(/<[^>]+>/g, ' ')).not.toMatch(/undefined|NaN|null/);
      // The shop's back page carries the 12 months, so it is kept on the wall all year
      const back = renderToStaticMarkup(<BackPage ink={PRINT_INKS[1]} lang={lang} owner={{ kind: 'shop', shop }} place="Puri" yearLabel="2027" family={[]} months={minis} weekdays={months[0].weekdays} />);
      expect(back).toContain('data-print-part="back-year"');
      expect(back.match(/data-print-part="mini-month"/g)).toHaveLength(12);
      expect(back).toContain('Ganesh Sweets');
      expect(back).toContain('9876543210');
    }
  }, 60000);

  it('a home cover has a taller picture, since it has no name band', () => {
    expect(coverBoxFor('home')).toBe(PICTURE_BOX.coverHome);
    expect(coverBoxFor('shop')).toBe(PICTURE_BOX.coverShop);
    expect(PICTURE_BOX.coverHome.h).toBeGreaterThan(PICTURE_BOX.cover.h);
  });

  it('paper sizes and cut marks for a print shop', () => {
    expect(PRINT_PAPERS.map((p) => p.id)).toEqual(['a4', 'a3', 'p13x19', 'a5']);
    expect(paperOf('nope').id).toBe('a4');
    for (const p of PRINT_PAPERS) expect(p.h / p.w).toBeGreaterThan(1.3);
    const lines: number[][] = [];
    drawCutMarks({ setDrawColor: () => 0, setLineWidth: () => 0, line: (...a: number[]) => lines.push(a) }, MARK_ROOM_MM, 210, 297);
    expect(lines).toHaveLength(8);
    const room = MARK_ROOM_MM;
    for (const [x1, y1, x2, y2] of lines) {
      // Every mark stays in the margin, at least the bleed away from the page, and inside the sheet
      for (const [x, y] of [[x1, y1], [x2, y2]]) {
        const outX = x < room ? room - x : x > room + 210 ? x - room - 210 : 0;
        const outY = y < room ? room - y : y > room + 297 ? y - room - 297 : 0;
        expect(Math.max(outX, outY)).toBeGreaterThanOrEqual(BLEED_MM);
        expect(x).toBeGreaterThanOrEqual(0);
        expect(y).toBeGreaterThanOrEqual(0);
        expect(x).toBeLessThanOrEqual(210 + room * 2);
        expect(y).toBeLessThanOrEqual(297 + room * 2);
      }
    }
  });

  it('copies no printer or brand and says nothing it cannot back', () => {
    const src = ['CalendarPrintBook.tsx', 'CalendarPrintArt.tsx'].map((f) => readFileSync(`src/components/print/${f}`, 'utf8')).join('\n');
    expect(src).not.toMatch(/kohinoor|kalnirnay|bhagyadeep|thakur prasad|biraja|kalia|manorama|mathrubhumi|100%|certified|official/i);
  });
});
