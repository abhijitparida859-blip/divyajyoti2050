import { describe, expect, it } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { CHOGHADIYA_WORDS, DISHA_FOOD, GRAHA_COLOUR, HORA_WORKS, dishaRemedy, lagnaWords } from '../core/panjika/bookTexts';
import { DIGASHULA_DATA } from '../core/panjika/odia_calendar_engine';
import { TWELVE_RASHIS, computeDailyRashiReading } from '../core/panjika/dailyRashiEngine';
import { WEEKDAY_LORD_SIGNS } from '../core/jataka/traditionWords';
import { PanjikaHoraCard } from '../components/panjika/PanjikaHoraLagna';

const DEV = /[\u0900-\u0963\u0966-\u097F]/;
const ODIA = /[\u0B00-\u0B7F]/;
const all = [
  ...Object.values(HORA_WORKS),
  ...DISHA_FOOD,
  ...[0, 1, 2, 3, 4, 5, 6].map(dishaRemedy),
  ...Object.values(CHOGHADIYA_WORDS),
  ...Object.values(GRAHA_COLOUR),
  ...Array.from({ length: 12 }, (_, i) => lagnaWords(i)),
  ...Array.from({ length: 12 }, (_, i) => {
    const r = computeDailyRashiReading(0, i);
    return { or: `${r.headline.or}${r.guidance.or}${r.remedy.or}`, hi: `${r.headline.hi}${r.guidance.hi}${r.remedy.hi}`, en: `${r.headline.en}${r.guidance.en}${r.remedy.en}` };
  }),
];

describe('words taken from the books', () => {
  it('each language keeps to its own letters', () => {
    for (const t of all) {
      expect(t.or).toMatch(ODIA);
      expect(t.or).not.toMatch(DEV);
      expect(t.hi).toMatch(DEV);
      expect(t.hi).not.toMatch(ODIA);
      expect(t.en).not.toMatch(/[\u0900-\u0B7F]/);
    }
  });

  it('Dishashool: what is eaten before leaving is that of Muhurta Chintamani, the same in every place', () => {
    expect(DISHA_FOOD.map((f) => f.en.split(' (')[0])).toEqual(['shikharan', 'kheer', 'kanji', 'boiled milk', 'curd', 'unboiled milk', 'rice with sesame']);
    for (let d = 0; d < 7; d++) {
      expect(DIGASHULA_DATA[d].remedyOr).toBe(dishaRemedy(d).or);
      expect(DIGASHULA_DATA[d].remedyHi).toBe(dishaRemedy(d).hi);
      expect(DIGASHULA_DATA[d].remedyEn).toBe(dishaRemedy(d).en);
    }
  });

  it('Rashifal: no promise of illness, fear or accident, and the colour is that of the lord of the sign', () => {
    for (let i = 0; i < 12; i++) {
      const r = computeDailyRashiReading(0, i);
      expect(`${r.headline.en} ${r.guidance.en} ${r.remedy.en}`).not.toMatch(/disease|illness|death|prison|injur|accident|fear|guarantee/i);
    }
    expect(TWELVE_RASHIS.map((r) => r.colour.en)).toEqual(['Red', 'White', 'Green', 'White', 'Copper', 'Green', 'White', 'Red', 'Yellow', 'Black', 'Black', 'Yellow']);
  });

  it('weekday lords: colour and direction of Brihat Jataka 2.5', () => {
    expect(WEEKDAY_LORD_SIGNS.map((w) => w.direction.en)).toEqual(['East', 'North-West', 'South', 'North', 'North-East', 'South-East', 'West']);
    expect(WEEKDAY_LORD_SIGNS[6].color.en).toBe('Black');
  });

  it('Lagna: house entry only in the fixed signs, no journey in Kumbha and Mina', () => {
    const having = (re: RegExp) => Array.from({ length: 12 }, (_, i) => i).filter((i) => re.test(lagnaWords(i).en));
    expect(having(/new house/)).toEqual([1, 4, 7, 10]);
    expect(having(/left out/)).toEqual([10, 11]);
    expect(having(/boat/)).toEqual([3, 11]);
  });

  it('the Hora card names its books in every language', () => {
    for (const [language, book] of [['or', 'ବୃହତ୍ ସଂହିତା'], ['hi', 'बृहत्संहिता'], ['en', 'Brihat Samhita']] as const) {
      const html = renderToStaticMarkup(<PanjikaHoraCard language={language} formatTime={(s) => s} horas={[]} nowIstMinutes={null} />);
      expect(html).toContain('hora-source');
      expect(html).toContain(book);
    }
  });
});
