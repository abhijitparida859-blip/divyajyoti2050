import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { I18nProvider } from '../localization/i18n';
import { FamilyTithiCard, familyCardRows } from '../components/daily/FamilyTithiCard';
import { setFreeForNowForTests } from '../core/commerce/freeForNow';
import type { TithiYaadEntry } from '../core/family/tithiYaad';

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

const PLACE = {
  lat: 20.2961,
  lon: 85.8245,
  stateEn: 'Odisha',
  editionId: 'kohinoor',
  name: { or: 'ଭୁବନେଶ୍ୱର', hi: 'भुवनेश्वर', en: 'Bhubaneswar' },
};

const ENTRIES: TithiYaadEntry[] = [
  { id: 'b', name: 'Asha', relation: 'Maa', kind: 'janmatithi', sourceDateStr: '1968-04-11', remind: true },
  { id: 'v', name: 'Ravi & Asha', kind: 'vivah', sourceDateStr: '1990-02-20', remind: true },
  { id: 's', name: 'Bapa', kind: 'shraddha', sourceDateStr: '2015-03-10', remind: true },
];

describe('Family Tithi dates live in one place (audit point 1)', () => {
  beforeEach(() => vi.stubGlobal('localStorage', memoryStorage()));
  afterEach(() => {
    vi.unstubAllGlobals();
    setFreeForNowForTests({ allFree: false, adsOff: false });
  });

  it('the Calendar tile and old links open Family Tithi dates, not a second list', () => {
    const cal = read('components/calendar/OdiaCalendarView.tsx');
    expect(cal).toContain("else if (id === 'family') openTithiYaad();");
    expect(cal).not.toContain("controlledTool=\"tithi_calc\"");
    const suite = read('components/calendar/VedicTithiToolsSuite.tsx');
    expect(suite).not.toContain('tithi_calc');
    expect(suite).not.toContain('FamilyTithiSheetBuilder');
    expect(existsSync(resolve(__dirname, '../components/calendar/FamilyTithiSheetBuilder.tsx'))).toBe(false);
  });

  it('the card rows follow the list: one row each, sorted by date, all in the chosen year', () => {
    const rows = familyCardRows(ENTRIES, 2027, PLACE, 'en');
    expect(rows).toHaveLength(3);
    expect(rows.map((r) => r.mode).sort()).toEqual(['janmatithi', 'shraddha', 'vivah']);
    for (const r of rows) expect(r.matchedDateStr.startsWith('2027-')).toBe(true);
    const dates = rows.map((r) => r.matchedDateStr);
    expect([...dates].sort()).toEqual(dates);
    expect(rows.find((r) => r.id === 'b')?.name).toBe('Asha (Maa)');
  });

  it('a date that is not past its own day yet is left out', () => {
    const rows = familyCardRows([{ ...ENTRIES[0], sourceDateStr: '2027-12-30' }], 2027, PLACE, 'en');
    expect(rows).toHaveLength(0);
  });

  it('the wedding row gets its own badge on the card picture', () => {
    const src = read('core/social/royalPatrikaRenderer.ts');
    expect(src).toContain("row.mode === 'vivah'");
    expect(src).toContain('Wedding Tithi');
  });

  for (const lang of ['or', 'hi', 'en'] as const) {
    it(`draws the card in ${lang}: the photo is always free, the PDF button is there with and without prices`, () => {
      localStorage.setItem('divyajyoti_lang', lang);
      const w = () => renderToStaticMarkup(<I18nProvider><FamilyTithiCard entries={ENTRIES} place={PLACE} thisYear={2027} /></I18nProvider>);
      const locked = w();
      expect(locked).toContain('data-testid="tithi-yaad-card"');
      expect(locked).toContain('data-testid="tithi-yaad-card-pdf"');
      expect(locked).toContain('data-testid="tithi-yaad-card-share"');
      expect(locked).not.toContain('₹');
      setFreeForNowForTests({ allFree: true, adsOff: true });
      const open = w();
      expect(open).toContain('data-testid="tithi-yaad-card-share"');
      expect(open).toContain('data-testid="tithi-yaad-card-pdf"');
      setFreeForNowForTests({ allFree: false, adsOff: false });
    });
  }

  it('the Family Tithi screen offers the card only once the list has someone in it', () => {
    const src = read('components/daily/TithiYaadScreen.tsx');
    expect(src).toContain('data-testid="tithi-yaad-card-open"');
    expect(src).toMatch(/entries\.length > 0 &&\s*\n\s*\(cardOpen/);
  });
});
