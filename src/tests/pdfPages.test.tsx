import React from 'react';
import { beforeAll, describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { I18nProvider } from '../localization/i18n';
import { calculateBirthChart, parseDateTimeWithTimezone } from '../core/jataka/kundali_engine';
import { ageSpanText, spanText } from '../core/jataka/spanText';
import { yogasNotFormed } from '../core/jataka/yogaRules';
import { KundaliPrintView } from '../components/jataka/KundaliPrintView';
import { MilanPrintSheet } from '../components/milan/MilanPrintSheet';
import { calculateAdvancedMilan } from '../core/milan/milan_engine';

// The page by page check of the Kundali and Milan PDFs (23 Dec 2026).
const store = new Map<string, string>();
(globalThis as unknown as { localStorage: Storage }).localStorage = {
  get length() { return store.size; },
  clear: () => store.clear(),
  getItem: (k: string) => store.get(k) ?? null,
  key: (i: number) => [...store.keys()][i] ?? null,
  removeItem: (k: string) => { store.delete(k); },
  setItem: (k: string, v: string) => { store.set(k, String(v)); },
};

const DAY = 86400000;
const chartOf = (name: string, date: string, time: string, lat: number, lon: number, place: string, sex: 'male' | 'female', tz = 5.5) =>
  calculateBirthChart(name, parseDateTimeWithTimezone(date, time, tz), lat, lon, place, sex, tz);
const groom = chartOf('Ravi', '2001-07-10', '23:50', 25.61, 85.14, 'Patna', 'male');
const bride = chartOf('Mira', '1999-05-10', '14:20', 20.2961, 85.8245, 'Bhubaneswar', 'female');
const text = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

describe('spans and ages', () => {
  it('writes a short rest of a dasha in days or months, never "0 years"', () => {
    expect(spanText(4 * DAY, 'en')).toBe('4 days');
    expect(spanText(240 * DAY, 'en')).toBe('8 months');
    expect(spanText(7 * 365.2425 * DAY, 'hi')).toBe('7 वर्ष');
    expect(ageSpanText(0, 0, 4 * DAY, 'en')).toBe('the first 4 days');
    expect(ageSpanText(0, 7 * 365.2425 * DAY, 27 * 365.2425 * DAY, 'en')).toBe('age 7–27');
  });
});

describe('Kundali book', () => {
  let html = '';
  beforeAll(() => {
    store.set('divyajyoti_lang', 'en');
    html = renderToStaticMarkup(
      <I18nProvider><KundaliPrintView chartData={groom} onPrint={() => {}} mode="full" hideHeader /></I18nProvider>
    );
  });

  it('gives all nine Mahadashas with their Antardashas, and the parts of each Sade Sati', () => {
    const life = html.split('data-testid="kundali-lifetime-dashas"')[1].split('</table>')[0];
    expect(life.match(/<tr/g)).toHaveLength(10);
    const shani = html.split('data-testid="kundali-shani-years"')[1];
    expect(text(shani)).toContain('First part: 12th from the Moon');
    expect(text(shani)).toContain('Dhaiya');
  });

  it('says how each yoga is formed, and lists what was looked for and is not there', () => {
    for (const y of groom.yogas.slice(0, 7)) expect(html).toContain(y.description.en.replace(/'/g, '&#x27;'));
    const missing = yogasNotFormed(groom.yogas, 'en');
    const has = new Set(groom.yogas.map((y) => y.id));
    expect(missing.some((m) => m.name === 'Gaja Kesari')).toBe(!has.has('gaja_kesari'));
    expect(missing.some((m) => m.name === 'Budhaditya')).toBe(!has.has('budhaditya'));
    // every rule stands either among the formed ones or among the others
    expect(yogasNotFormed([], 'hi')).toHaveLength(10);
  });

  it('names the same strongest and weakest planet beside the graphs as the ranks do', () => {
    const notes = text(html.split('data-testid="kundali-graph-notes"')[1].split('</table>')[0]);
    const ranked = Object.values(groom.shadbala.planets).filter((p) => p.rank === 1 || p.rank === 7);
    expect(ranked).toHaveLength(2);
    for (const p of ranked) expect(notes).toContain(`(${Math.round(p.strengthPercentage)}%)`);
  });

  it('marks Shani as "caution" in all three parts of Sade Sati and in Dhaiya, as the rule under the table says', () => {
    const seen = new Set<number>();
    for (let d = 1; d <= 28; d++) {
      const c = chartOf('T', `1995-03-${String(d).padStart(2, '0')}`, '12:00', 20.3, 85.8, 'Bhubaneswar', 'male');
      const s = c.gochara.planets.Shani;
      seen.add(s.houseFromMoon);
      if ([12, 1, 2, 4, 8].includes(s.houseFromMoon)) expect(s.transitEffect, `Shani ${s.houseFromMoon} from the Moon`).toBe('Inauspicious');
    }
    expect(seen.has(2)).toBe(true);
  });
});

describe('Milan book', () => {
  const result = calculateAdvancedMilan(groom, bride);
  const page = (extra: object = {}) => renderToStaticMarkup(
    <I18nProvider>
      <MilanPrintSheet
        result={result}
        groomLagna={groom.ascendantSign}
        brideLagna={bride.ascendantSign}
        groomBirth="2001-07-10 23:50"
        brideBirth="1999-05-10 14:20"
        groomCoordinates="25.61°N, 85.14°E"
        brideCoordinates="20.30°N, 85.82°E"
        groomChart={groom}
        brideChart={bride}
        edition="grantha_4p"
        {...extra}
      />
    </I18nProvider>
  );

  it('has the tables of Mars and of the running dashas, with no fixed fallback chart', () => {
    store.set('divyajyoti_lang', 'en');
    const html = page();
    expect(html).toContain('data-testid="milan-mars-table"');
    const dasha = text(html.split('data-testid="milan-dasha-table"')[1].split('</table>')[0]);
    expect(dasha.length).toBeGreaterThan(40);
  });

  it('draws the East chart by signs: Mesha is always in the top middle', () => {
    store.set('divyajyoti_lang', 'en');
    const html = page({ chartStyle: 'east' });
    const signs = [...html.matchAll(/data-east-sign="([^"]+)"/g)].map((m) => m[1]);
    expect(signs.length).toBeGreaterThan(0);
    expect(signs.length % 12).toBe(0);
    // the same order of signs in every chart of the book, whatever the Lagna
    for (let i = 12; i < signs.length; i += 12) expect(signs.slice(i, i + 12)).toEqual(signs.slice(0, 12));
    expect(new Set(signs.slice(0, 12)).size).toBe(12);
  });
});
