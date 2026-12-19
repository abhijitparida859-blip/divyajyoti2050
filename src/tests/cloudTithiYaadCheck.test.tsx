// Cloud check of the "Family Tithi dates" screen (19 Dec 2026): see docs/cloud/tithi-yaad.md.
import React from 'react';
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { I18nProvider } from '../localization/i18n';
import { TITHI_YAAD_KEY, TITHI_YAAD_MAX, loadTithiYaad, type TithiYaadEntry } from '../core/family/tithiYaad';
import { FAMILY_CARD_ROWS, FamilyTithiCard } from '../components/daily/FamilyTithiCard';
import { TithiYaadScreen } from '../components/daily/TithiYaadScreen';

vi.mock('../components/ui/DetailScreen', () => ({
  DetailScreen: (p: { testId: string; children: React.ReactNode; footer?: React.ReactNode }) => (
    <div data-testid={p.testId}>
      {p.children}
      {p.footer}
    </div>
  ),
}));

const memoryStorage = () => {
  const map = new Map<string, string>();
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, String(v)),
    removeItem: (k: string) => void map.delete(k),
    clear: () => map.clear(),
    key: (i: number) => Array.from(map.keys())[i] ?? null,
    get length() {
      return map.size;
    },
  };
};
const entry = (i: number): TithiYaadEntry => ({
  id: `t${i}`,
  name: `Name ${i}`,
  kind: 'janmatithi',
  sourceDateStr: `19${String(50 + i).padStart(2, '0')}-0${(i % 9) + 1}-1${i % 9}`,
  remind: false,
});
const BBSR = { lat: 20.2961, lon: 85.8245, editionId: undefined, stateEn: 'Odisha', name: { or: 'ଭୁବନେଶ୍ୱର', hi: 'भुवनेश्वर', en: 'Bhubaneswar' } };

describe('Family Tithi dates cloud check', () => {
  beforeEach(() => vi.stubGlobal('localStorage', memoryStorage()));
  afterEach(() => vi.unstubAllGlobals());

  it('gives every entry its own id and never loses a name that shared one', () => {
    const other = { ...entry(1), name: 'Other' };
    localStorage.setItem(TITHI_YAAD_KEY, JSON.stringify([entry(1), other, entry(1), other, { ...entry(1), name: 'Third' }, entry(2)]));
    const list = loadTithiYaad();
    expect(list.map((e) => e.name)).toEqual(['Name 1', 'Other', 'Third', 'Name 2']);
    expect(list.map((e) => e.id)).toEqual(['t1', 't1~2', 't1~3', 't2']);
    expect(loadTithiYaad()).toEqual(list);
  });

  it('gives old Calendar entries without an id their own id when they are copied in', () => {
    localStorage.setItem(
      'divyajyoti_family_tithi_sheet_v1',
      JSON.stringify([
        { name: 'A', mode: 'janmatithi', sourceDateStr: '1960-03-10' },
        { name: 'B', mode: 'shraddha', sourceDateStr: '2010-07-02' },
      ])
    );
    const list = loadTithiYaad();
    expect(list).toHaveLength(2);
    expect(new Set(list.map((e) => e.id)).size).toBe(2);
    expect(list[1].kind).toBe('shraddha');
  });

  for (const lang of ['or', 'hi', 'en'] as const) {
    it(`says why "Add a name" is off when the list is full, in ${lang}`, () => {
      localStorage.setItem('divyajyoti_lang', lang);
      localStorage.setItem(TITHI_YAAD_KEY, JSON.stringify(Array.from({ length: TITHI_YAAD_MAX }, (_, i) => entry(i))));
      const html = renderToStaticMarkup(
        <I18nProvider>
          <TithiYaadScreen onClose={() => undefined} />
        </I18nProvider>
      );
      const btn = html.slice(html.indexOf('data-testid="tithi-yaad-add"')).slice(0, 600);
      expect(btn).toContain('disabled');
      const forty = lang === 'or' ? '୪୦' : lang === 'hi' ? '४०' : '40';
      expect(btn).toContain(forty);
    });
  }

  it('says when the family card leaves names out, and matches the card drawing', () => {
    const renderer = readFileSync('src/core/social/royalPatrikaRenderer.ts', 'utf8');
    expect(renderer).toContain(`rows.slice(0, ${FAMILY_CARD_ROWS})`);
    localStorage.setItem('divyajyoti_lang', 'hi');
    const many = Array.from({ length: 12 }, (_, i) => entry(i));
    const html = renderToStaticMarkup(
      <I18nProvider>
        <FamilyTithiCard entries={many} place={BBSR as never} thisYear={2027} />
      </I18nProvider>
    );
    expect(html).toContain('data-testid="tithi-yaad-card-left-out"');
    expect(html).toContain('पहली १० तिथियाँ');
    const few = renderToStaticMarkup(
      <I18nProvider>
        <FamilyTithiCard entries={many.slice(0, 3)} place={BBSR as never} thisYear={2027} />
      </I18nProvider>
    );
    expect(few).not.toContain('tithi-yaad-card-left-out');
  });
});
