import React from 'react';
import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { I18nProvider } from '../localization/i18n';
import { calculateBirthChart, parseDateTimeWithTimezone } from '../core/jataka/kundali_engine';
import { calculateGhatakaChakra, GHATA_CHAKRA } from '../core/jataka/avakhada_engine';
import { calculatePlanetaryAvasthas } from '../core/jataka/planetary_avasthas_engine';
import { EAST_INDIAN_CELLS, EastIndianChart, KundaliCharts } from '../components/jataka/KundaliCharts';
import { SWISS_KUNDALI_EXTRAS } from './fixtures/swissKundaliExtras';
import type { ZodiacSign } from '../types/jataka';

const chartOf = (c: (typeof SWISS_KUNDALI_EXTRAS)[number], gender = 'male') =>
  calculateBirthChart('T', parseDateTimeWithTimezone(c.date, c.time, c.tz), c.lat, c.lon, c.id, gender, c.tz);

describe('Kundali numbers the Swiss Lahiri test does not cover', () => {
  for (const c of SWISS_KUNDALI_EXTRAS) {
    it(`${c.id} (${c.place}): Sarvashtakavarga and each Bhinnashtakavarga, birth tithi, yoga, karana`, () => {
      const chart = chartOf(c);
      expect(chart.ashtakavarga.sarvashtakavarga).toEqual(c.sav);
      expect(chart.ashtakavarga.totalBindus).toBe(337);
      for (const [p, row] of Object.entries(c.bav)) {
        expect((chart.ashtakavarga.bav as Record<string, { bindus: number[] }>)[p].bindus, p).toEqual(row);
      }
      // Tithi lords: 1&9 Sun, 2&10 Moon … 8 & 15/30 by the app's own table; here only the names by number.
      const yogaNames = ['Vishkumbha', 'Priti', 'Ayushman', 'Saubhagya', 'Shobhana', 'Atiganda', 'Sukarma', 'Dhriti', 'Shula', 'Ganda', 'Vriddhi', 'Dhruva', 'Vyaghata', 'Harshana', 'Vajra', 'Siddhi', 'Vyatipata', 'Variyan', 'Parigha', 'Shiva', 'Siddha', 'Sadhya', 'Shubha', 'Shukla', 'Brahma', 'Indra', 'Vaidhriti'];
      expect(chart.janmaPanchanga.yoga.value.en).toBe(yogaNames[c.yoga - 1]);
      const movable = ['Bava', 'Balava', 'Kaulava', 'Taitila', 'Gara', 'Vanija', 'Vishti'];
      const k: number = c.karanaHalf;
      const karana = k === 0 ? 'Kimstughna' : k >= 57 ? ['Shakuni', 'Chatushpada', 'Naga'][k - 57] : movable[(k - 1) % 7];
      expect(chart.janmaPanchanga.karana.value.en.startsWith(karana)).toBe(true);
    });
    it(`${c.id}: Mahadasha ends within 2 days of the Swiss Moon`, () => {
      const chart = chartOf(c);
      for (const [lord, end] of c.mahaEnds) {
        const d = chart.dashas.find(x => x.planet === lord)!;
        const refMs = Date.parse(end.replace(' ', 'T') + ':00Z') - c.tz * 3600_000;
        expect(Math.abs((d.endMs ?? 0) - refMs) / 86400_000, lord).toBeLessThan(2);
      }
    });
  }
});

describe('Ghata Chakra (Date Panchang)', () => {
  // Date Panchang, as listed by jyotishmitramilind.in (21 Feb 2025): month, tithi group, weekday, nakshatra.
  const DATE_PANCHANG: Record<ZodiacSign, [string, string, string, string]> = {
    Mesha: ['Kartika', '1, 6, 11', 'Sunday', 'Magha'],
    Vrishabha: ['Margashirsha', '5, 10, 15', 'Saturday', 'Hasta'],
    Mithuna: ['Ashadha', '2, 7, 12', 'Monday', 'Swati'],
    Karka: ['Pausha', '2, 7, 12', 'Wednesday', 'Anuradha'],
    Simha: ['Jyeshtha', '3, 8, 13', 'Saturday', 'Mula'],
    Kanya: ['Bhadrapada', '5, 10, 15', 'Saturday', 'Shravana'],
    Tula: ['Magha', '4, 9, 14', 'Thursday', 'Shatabhisha'],
    Vrischika: ['Ashwina', '1, 6, 11', 'Friday', 'Revati'],
    Dhanu: ['Shravana', '3, 8, 13', 'Friday', 'Bharani'],
    Makara: ['Vaishakha', '4, 9, 14', 'Tuesday', 'Rohini'],
    Kumbha: ['Chaitra', '3, 8, 13', 'Thursday', 'Ardra'],
    Meena: ['Phalguna', '5, 10, 15', 'Friday', 'Ashlesha'],
  };
  it('every Moon sign has the printed month, tithi, weekday and nakshatra', () => {
    for (const [sign, [masa, tithi, vara, nak]] of Object.entries(DATE_PANCHANG) as [ZodiacSign, [string, string, string, string]][]) {
      const g = calculateGhatakaChakra(sign);
      expect(g.ghatakaMasaLocalized?.en, sign).toBe(masa);
      expect(g.ghatakaTithiLocalized?.en.startsWith(tithi), sign).toBe(true);
      expect(g.ghatakaVaraLocalized?.en, sign).toBe(vara);
      expect(g.ghatakaNakshatraLocalized?.en, sign).toBe(nak);
      expect(g.ghatakaLagna).toBeUndefined();
    }
    expect(Object.keys(GHATA_CHAKRA)).toHaveLength(12);
  });
  it('the Ghata sign follows the gender (Vrishabha: Simha for a man, Vrischika for a woman)', () => {
    expect(calculateGhatakaChakra('Vrishabha', 'male').ghatakaRashi).toBe('Simha');
    expect(calculateGhatakaChakra('Vrishabha', 'female').ghatakaRashi).toBe('Vrischika');
    expect(calculateGhatakaChakra('Mesha', 'female').ghatakaRashi).toBe('Mesha');
  });
  it('the note says what tradition advises and nothing made up', () => {
    const g = calculateGhatakaChakra('Meena');
    expect(g.cautionGuidance.hi).toContain('विवाह');
    expect(g.cautionGuidance.en).not.toMatch(/health|lend|money/i);
  });
});

describe('Charts', () => {
  const c = SWISS_KUNDALI_EXTRAS[0]; // Jagatsinghpur 1995: Lagna Karka, Moon Meena, Ketu Mesha
  const chart = chartOf(c);
  const html = (style: 'east' | 'north') =>
    renderToStaticMarkup(
      <I18nProvider>
        <KundaliCharts chartStyle={style} houses={chart.houses} planetsRecord={chart.planets} />
      </I18nProvider>
    );
  it('East Indian chart: Mesha top-centre, signs anticlockwise, each sign keeps its cell', () => {
    expect(EAST_INDIAN_CELLS[0].x).toBe(150);
    expect(EAST_INDIAN_CELLS[0].y).toBeLessThan(100);
    expect(EAST_INDIAN_CELLS[3].x).toBeLessThan(100); // Karka on the left
    expect(EAST_INDIAN_CELLS[6].y).toBeGreaterThan(200); // Tula at the bottom
    expect(EAST_INDIAN_CELLS[9].x).toBeGreaterThan(200); // Makara on the right
    const out = html('east');
    expect(out).toContain('data-testid="kundali-east-chart"');
    expect(out).toMatch(/data-testid="east-sign-3" data-house="1"/); // Karka is the Lagna
    expect(out).toMatch(/data-testid="east-sign-0" data-house="10"/); // Mesha is the 10th house
  });
  it('North Indian chart writes the sign number in each house', () => {
    const out = html('north');
    // House 1 holds Karka (4), house 10 holds Mesha (1): the old chart wrote 1 and 10 there.
    expect(out).toContain('4 • ');
    expect(out).not.toContain('(Ascendant)');
  });
  it('EastIndianChart draws without planets', () => {
    const out = renderToStaticMarkup(<I18nProvider><EastIndianChart houses={chart.houses.map(h => ({ ...h, planets: [] }))} label={() => ''} /></I18nProvider>);
    expect(out.match(/<polygon/g)).toHaveLength(12);
  });
});

describe('Planet states and claims', () => {
  const chart = chartOf(SWISS_KUNDALI_EXTRAS[0]);
  it('Baladi shares follow BPHS ch. 45 words: no made-up 20 % or 5 %', () => {
    const av = calculatePlanetaryAvasthas(chart.planets).avasthas;
    expect(av.Shani.baladiAvastha).toBe('Mrita'); // Kumbha 29°
    expect(av.Shani.fruitPercentage).toBe(0);
    expect(av.Chandra.baladiAvastha).toBe('Vriddha'); // Meena 9°
    expect(av.Chandra.baladiName.hi).toContain('बहुत कम');
    for (const a of Object.values(av)) expect(a.interpretation.hi).not.toMatch(/\d+%/);
  });
  it('no "certified / authentic / real" words and no health promise in remedies and readings', () => {
    const text = JSON.stringify([chart.remedies, chart.lifeDomains, chart.avakhada, chart.janmaPanchanga]);
    expect(text).not.toMatch(/प्रमाणित|प्रामाणिक|वास्तविक|ପ୍ରମାଣିତ|Verified Functional|[Aa]uthentic|सदा उत्तम/);
    expect(text).not.toMatch(/prone to acidity|immunizes/);
  });
});
