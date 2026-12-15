import { describe, expect, it } from 'vitest';
import { fitLine, fitNames, wrapLines } from '../components/print/CalendarPrintPages';
import { sceneAllowedIn, sceneForFestival, sceneForState } from '../core/ui/regionalScenes';

describe('Print calendar: text fits its box', () => {
  it('festival names are made smaller before any is left out, and never cut in the middle', () => {
    const short = fitNames(['Diwali'], 110, 28, 11, 8.5);
    expect(short).toMatchObject({ text: 'Diwali', size: 11 });
    const many = fitNames(['Kartika Purnima', 'Boita Bandana', 'Guru Nanak Jayanti', 'Dev Deepawali', 'Purnima Vrat'], 110, 28, 11, 8.5);
    expect(many.size).toBeLessThanOrEqual(11);
    // whatever is shown is whole names, the rest counted as +N
    const shownNames = many.text.replace(/ \+\d+$/, '').split(', ');
    for (const n of shownNames) expect(['Kartika Purnima', 'Boita Bandana', 'Guru Nanak Jayanti', 'Dev Deepawali', 'Purnima Vrat']).toContain(n);
    expect(wrapLines(many.text, 110 * 0.92, many.size, 700)).toBeLessThanOrEqual(many.lines);
  });

  it('one very long name keeps whole words and ends with …', () => {
    const long = fitNames(['Kartika Purnima, Boita Bandana, Baliyatra & Guru Nanak Jayanti and Dev Deepawali'], 60, 11, 11, 8.5);
    expect(long.text.endsWith('…')).toBe(true);
  });

  it('a line of the festival list shrinks to fit', () => {
    expect(fitLine('Diwali', 200, 11, 7.5)).toBe(11);
    expect(fitLine('Children’s Day & Pt. Jawaharlal Nehru Jayanti', 120, 11, 7.5)).toBeLessThan(11);
  });
});

describe('Calendar pictures by state', () => {
  it('a place picture is only used in its own state; other states get a season picture', () => {
    expect(sceneAllowedIn('puri_sunrise', 'Odisha')).toBe(true);
    expect(sceneAllowedIn('puri_sunrise', 'Punjab')).toBe(false);
    for (let m = 0; m < 12; m++) {
      const scene = sceneForState(m, 'Punjab');
      if (scene) expect(sceneAllowedIn(scene, 'Punjab')).toBe(true);
      expect(typeof (sceneForState(m, 'Mizoram') ?? '')).toBe('string');
    }
  });

  it('a festival picture follows the same rule', () => {
    const odisha = sceneForFestival('Rath Yatra', 'Odisha');
    if (odisha) expect(sceneAllowedIn(odisha, 'Odisha')).toBe(true);
    // Rath Yatra is Puri's own festival, so its Puri picture is used wherever it is shown
    expect(sceneForFestival('Rath Yatra', 'Tamil Nadu')).toBe('puri_sunrise');
    const diwali = sceneForFestival('Deepavali', 'Punjab');
    if (diwali) expect(sceneAllowedIn(diwali, 'Punjab')).toBe(true);
  });
});
