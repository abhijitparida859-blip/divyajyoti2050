// Audit of the Palm page and the Services tools (26 Dec 2026): see docs/cloud/audit-palm-services.md.
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import * as sources from '../components/palm/palmSources';
import { HAND_NOTE } from '../components/palm/palmReading';
import { buildJourney } from '../core/daily/sadhanaJourney';

const read = (p: string) => fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n');

/** Every { or, hi, en } text inside a value. */
function texts(v: unknown, out: { or: string; hi: string; en: string }[] = []): { or: string; hi: string; en: string }[] {
  if (Array.isArray(v)) v.forEach((x) => texts(x, out));
  else if (v && typeof v === 'object') {
    const t = v as { or?: unknown; hi?: unknown; en?: unknown };
    if (typeof t.or === 'string' && typeof t.hi === 'string' && typeof t.en === 'string') out.push(t as { or: string; hi: string; en: string });
    else Object.values(v).forEach((x) => texts(x, out));
  }
  return out;
}

describe('palm page', () => {
  it('writes numbers in the digits of the language, verse and chapter numbers too', () => {
    const all = texts([{ ...sources }, HAND_NOTE]);
    expect(all.length).toBeGreaterThan(80);
    for (const t of all) {
      expect(t.hi, t.hi).not.toMatch(/[0-9]/);
      expect(t.or, t.or).not.toMatch(/[0-9]/);
    }
    expect(sources.refLabel('hi', sources.BS_HAND_FIGURES[0].ref)).toContain('श्लोक ६९.१७');
    expect(sources.refLabel('or', sources.BS_HAND_FIGURES[0].ref)).toContain('ଶ୍ଳୋକ ୬୯.୧୭');
  });

  it('does not promise five element names while four are shown', () => {
    expect(sources.HASTA_NOTE.en).not.toMatch(/five/i);
    expect(sources.HASTA_NOTE.hi).not.toContain('पाँच');
  });

  it('writes the name of the user on the reading, never that of a saved Kundali', () => {
    const page = read('src/components/palm/AdvancePalmReader.tsx');
    expect(page).not.toContain('vault?.[0]');
    expect(page).toContain('isUnnamed(commerce.account)');
    // The date on the PDF and the card is written as on the page
    expect(page).not.toContain('dateLabel={reading.date}');
  });
});

describe('journey', () => {
  it('counts the ten hours of meditation in hours', () => {
    const m = buildJourney('2026-12-26', 7).milestones.find((x) => x.id === 'dhyan10h')!;
    expect(m.goal).toBe(10);
    expect(m.name.hi).toBe('१० घंटे ध्यान');
  });
});

describe('3D hand', () => {
  it('makes its own canvas for every run, because releaseGl takes the canvas away', () => {
    const hero = read('src/components/palm/PalmHero3D.tsx');
    expect(hero).toContain('releaseGl(renderer)');
    expect(hero).not.toMatch(/<canvas/);
  });
});
