// One rule for the Moon from the birth sign, and one table of day-part words, all over the app.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { civilDate } from '../core/astronomy/istTime';
import { findPersonalMuhurtas } from '../core/muhurta/muhurta_finder_engine';
import { computeDailyRashiReading } from '../core/panjika/dailyRashiEngine';
import { calculateEclipsesForYear } from '../core/panjika/eclipse_engine';
import { moonHouseFit, taraFit } from '../core/panjika/moonHouse';
import { minutesToHindiTimeStr, minutesToOdiaTimeStr } from '../core/panjika/odia_calendar_engine';
import { dayPart } from '../core/ui/dayPart';

describe('Moon from the birth sign', () => {
  it('the good-day finder and the daily Rashifal judge every house alike', () => {
    for (let house = 1; house <= 12; house++) {
      const tone = computeDailyRashiReading(0, house - 1).tone;
      expect(tone, `house ${house}`).toBe({ good: 'shubha', middling: 'madhyama', bad: 'caution' }[moonHouseFit(house, false)]);
    }
    expect([2, 5, 9].map((h) => moonHouseFit(h, true))).toEqual(['good', 'good', 'good']);
    expect([3, 5, 7].map(taraFit)).toEqual(['bad', 'bad', 'bad']);
  });

  it('no 4th, 8th or 12th Moon is offered, and the dates run in order', () => {
    for (const sign of [0, 5, 9]) {
      const found = findPersonalMuhurtas({ eventType: 'vehicle', startDate: civilDate(2027, 0, 1), scanDays: 200, lat: 19.8135, lon: 85.8312, natalMoonSignIndex: sign }).candidates;
      expect(found.length).toBeGreaterThan(10);
      for (const c of found) expect([4, 8, 12]).not.toContain(c.chandrabalaHouse);
      expect(found.map((c) => c.dateStr)).toEqual(found.map((c) => c.dateStr).sort());
    }
  });
});

describe('Words for the time of day', () => {
  it('an eclipse at 4 in the afternoon says the same word as every other time', () => {
    expect(dayPart(16, 'or')).toBe('ଅପରାହ୍ନ');
    expect(minutesToOdiaTimeStr(16 * 60 + 1)).toBe('୦୪:୦୧ ଅପରାହ୍ନ');
    expect(minutesToHindiTimeStr(16 * 60 + 1)).toBe('०४:०१ अपराह्न');
    const words = { or: /^[୦-୯]{2}:[୦-୯]{2} (ନିଶୀଥ|ପ୍ରାତଃ|ପୂର୍ବାହ୍ନ|ଅପରାହ୍ନ|ସନ୍ଧ୍ୟା|ରାତ୍ରି)/, hi: /^[०-९]{2}:[०-९]{2} (निशीथ|प्रातः|पूर्वाह्न|अपराह्न|सायं|रात्रि)/ };
    const list = [2026, 2027, 2028, 2029].flatMap((y) => calculateEclipsesForYear(y, 19.8135, 85.8312));
    expect(list.length).toBeGreaterThan(8);
    for (const e of list) {
      expect(e.sparshaTime).toMatch(words.or);
      expect(e.sparshaTimeHi).toMatch(words.hi);
      const [, h, ap] = /(\d+):\d+ (AM|PM)/.exec(e.sparshaTimeEn!)!;
      expect(e.sparshaTimeHi).toContain(dayPart((Number(h) % 12) + (ap === 'PM' ? 12 : 0), 'hi'));
    }
  });

  it('no second table comes back in the engines', () => {
    for (const file of ['src/localization/i18n.tsx', 'src/core/panjika/eclipse_engine.ts', 'src/core/panjika/odia_calendar_engine.ts', 'src/core/panjika/regionalCalendars.ts', 'src/core/social/scenicFramesCatalog.ts']) {
      expect(readFileSync(file, 'utf8'), file).not.toContain("'ନିଶୀଥ'");
    }
  });
});
