import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { I18nProvider } from '../localization/i18n';
import { GhataChakraScreen } from '../components/panjika/GhataChakraScreen';
import { calculateOdiaCalendarDay } from '../core/panjika/odia_calendar_engine';
import { requestPanjikaTarget, takePanjikaTarget, takePanjikaTargetDate } from '../core/ui/panjikaTarget';

const read = (p: string) => readFileSync(resolve(__dirname, '..', p), 'utf8').replace(/\r\n/g, '\n');

function memoryStorage() {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => (m.has(k) ? (m.get(k) as string) : null),
    setItem: (k: string, v: string) => void m.set(k, String(v)),
    removeItem: (k: string) => void m.delete(k),
    clear: () => m.clear(),
    key: (i: number) => Array.from(m.keys())[i] ?? null,
    get length() {
      return m.size;
    },
  };
}

describe('Ghata Chakra lives next to My Rashifal (audit point 2)', () => {
  beforeEach(() => vi.stubGlobal('localStorage', memoryStorage()));
  afterEach(() => vi.unstubAllGlobals());

  it('the Calendar keeps only a link: its tile and old links open the Panchang page at that day', () => {
    expect(existsSync(resolve(__dirname, '../components/calendar/CalendarGhataScreen.tsx'))).toBe(false);
    const cal = read('components/calendar/OdiaCalendarView.tsx');
    expect(cal).toContain("requestPanjikaTarget('ghata', info.dateStr);");
    expect(cal).not.toContain('CalendarGhataScreen');
  });

  it('a Ghata request carries its date to the Panchang page', () => {
    requestPanjikaTarget('ghata', '2026-12-25');
    expect(takePanjikaTarget()).toBe('ghata');
    expect(takePanjikaTargetDate()).toBe('2026-12-25');
  });

  it('the Panchang page opens it from My Rashifal and from the Rashi section', () => {
    const view = read('components/panjika/PanjikaView.tsx');
    expect(view).toContain("ghata: () => ({");
    expect(view).toContain('onOpenGhata={openGhata}');
    expect(view).toContain('data-testid="panjika-ghata-open"');
    expect(view).toContain('id="panjika-ghata"');
    expect(read('components/panjika/PanjikaTodayCards.tsx')).toContain('data-testid="panjika-rashi-ghata"');
  });

  for (const lang of ['or', 'hi', 'en'] as const) {
    it(`draws the 12 Rashis and the 4 checks in ${lang}, using the list it is given`, () => {
      localStorage.setItem('divyajyoti_lang', lang);
      const day = calculateOdiaCalendarDay(new Date(2026, 11, 18), 28.6139, 77.209, 'drik_north_purnimanta', 'Delhi');
      const html = renderToStaticMarkup(
        <I18nProvider>
          <GhataChakraScreen day={day} list={day.ghataChakra} isToday={false} isOdisha={false} />
        </I18nProvider>
      );
      expect(html).toContain('data-testid="ghata-rashis"');
      expect(html).toContain('data-testid="ghata-result"');
      expect(day.ghataChakra).toHaveLength(12);
      if (lang !== 'or') expect(/[\u0B00-\u0B7F]/.test(html)).toBe(false);
    });
  }
});
