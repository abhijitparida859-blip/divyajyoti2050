import React from 'react';
import fs from 'node:fs';
import path from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { I18nProvider } from '../localization/i18n';
import { CALENDAR_TILES, OdiaCalendarView } from '../components/calendar/OdiaCalendarView';
import { CalendarEclipseScreen } from '../components/calendar/CalendarEclipseScreen';
import { buildMonth } from '../components/calendar/calendarShared';
import { calculateMonthMuhurtas } from '../core/panjika/odia_calendar_engine';
import { getRepresentativeLocationForState, getSavedPanjikaEdition, saveSelectedPanjikaEdition, saveUserLocation } from '../core/geo/mobileLocationService';

const page = (lang: 'or' | 'hi' | 'en', node: React.ReactElement) => {
  localStorage.setItem('divyajyoti_lang', lang);
  return renderToStaticMarkup(<I18nProvider>{node}</I18nProvider>);
};

describe('Calendar page: month first, one home per feature', () => {
  beforeEach(() => {
    const map = new Map<string, string>();
    (globalThis as unknown as { localStorage: Storage }).localStorage = {
      get length() { return map.size; },
      clear: () => map.clear(),
      getItem: (k: string) => map.get(k) ?? null,
      key: (i: number) => [...map.keys()][i] ?? null,
      removeItem: (k: string) => { map.delete(k); },
      setItem: (k: string, v: string) => { map.set(k, String(v)); },
    };
  });

  it('no file of the app names a press or claims a temple approval any more', () => {
    const bad: string[] = [];
    const walk = (dir: string) => {
      for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
        const p = path.join(dir, f.name);
        if (f.isDirectory()) { if (f.name !== 'tests') walk(p); continue; }
        if (!/\.(ts|tsx|json)$/.test(f.name)) continue;
        const code = fs.readFileSync(p, 'utf8');
        if (/କୋହିନୂର|कोहिनूर|Kohinoor Press|ଖଡ଼ିରତ୍ନ|खड़ीरत्न|ରାଧାରମଣ ପ୍ରେସ୍/.test(code)) bad.push(path.relative(process.cwd(), p));
      }
    };
    walk(path.resolve(process.cwd(), 'src'));
    expect(bad).toEqual([]);
  });

  it('the tradition follows the state: the Tamil one never stays after moving to Punjab', () => {
    saveUserLocation(getRepresentativeLocationForState('Tamil Nadu'));
    saveSelectedPanjikaEdition('tamil_thirukanitha');
    expect(getSavedPanjikaEdition()).toBe('tamil_thirukanitha');
    saveUserLocation(getRepresentativeLocationForState('Punjab'));
    expect(getSavedPanjikaEdition()).toBeNull();
    const html = page('en', <OdiaCalendarView />);
    expect(html).toContain('Nanakshahi');
    expect(html).not.toMatch(/Tamil|Karthigai/);
  });

  it('every state has the same tiles; Srimandir only in Odisha', () => {
    for (const st of ['Odisha', 'Tamil Nadu', 'West Bengal', 'Punjab', 'Maharashtra', 'Kerala']) {
      saveUserLocation(getRepresentativeLocationForState(st));
      const html = page('hi', <OdiaCalendarView />);
      for (const t of CALENDAR_TILES) {
        expect(html.includes(`data-testid="calendar-tile-${t.id}"`), `${st} ${t.id}`).toBe(!t.odishaOnly || st === 'Odisha');
      }
      expect(html, st).not.toMatch(/[଀-୿]/);
    }
  });

  it('eclipse screen: hidden ones say so once, seen ones say how much is seen here', () => {
    const render = (year: number) =>
      page('en', <CalendarEclipseScreen place={{ lat: 28.6139, lon: 77.209, editionId: 'kashi_purnimanta', stateEn: 'Delhi' }} placeLabel="New Delhi" year={year} today={new Date(2026, 11, 14)} onSelectDate={() => {}} />);
    const y2026 = render(2026);
    expect(y2026).toContain('Not visible here');
    expect(y2026).toContain('for the whole Earth');
    expect(render(2031)).toContain('data-testid="eclipse-here"'); // 21 May 2031 is seen in India
  });

  it('a ceremony time after midnight names the next date', () => {
    const dec = calculateMonthMuhurtas(2026, 11, 28.6139, 77.209, 'drik_panchang', undefined, 'Delhi');
    const g = dec.find((m) => m.id === 'gruha_2026-12-18' || (m.type === 'gruhapravesha' && m.dateStr === '2026-12-18'))!;
    expect(g.timeWindowEn).toContain('(on date 19)');
    expect(g.timeWindowHi).toContain('(१९ तारीख)');
    expect(g.timeWindow).toContain('(୧୯ ତାରିଖ)');
  });

  it('month data carries the vrats of each day', () => {
    const m = buildMonth({ lat: 19.8135, lon: 85.8312, editionId: 'kohinoor', stateEn: 'Odisha' }, 2026 * 12 + 11);
    expect(m.days).toHaveLength(31);
    expect(m.vrats).toHaveLength(31);
    expect(m.days.filter((d) => d.isEkadashi)).toHaveLength(2);
  });
});
