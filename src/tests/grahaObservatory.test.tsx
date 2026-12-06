import React from 'react';
import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { I18nProvider } from '../localization/i18n';
import { GrahaTransitStrip } from '../components/home/GrahaTransitStrip';

// Node test run: give the app a localStorage when the runtime has none.
function storage(): Storage {
  const gs = globalThis as unknown as { localStorage?: Storage };
  if (!gs.localStorage) {
    const m = new Map<string, string>();
    gs.localStorage = {
      getItem: (k: string) => (m.has(k) ? (m.get(k) as string) : null),
      setItem: (k: string, v: string) => {
        m.set(k, String(v));
      },
      removeItem: (k: string) => {
        m.delete(k);
      },
      clear: () => m.clear(),
      key: (i: number) => Array.from(m.keys())[i] ?? null,
      get length() {
        return m.size;
      },
    };
  }
  return gs.localStorage;
}

const RASHI_KEY = 'divyajyoti_user_rashi_idx_v1';

function render(lang: 'or' | 'hi' | 'en', rashi: number | null = null, graha?: string): string {
  const s = storage();
  s.setItem('divyajyoti_lang', lang);
  if (rashi === null) s.removeItem(RASHI_KEY);
  else s.setItem(RASHI_KEY, String(rashi));
  try {
    return renderToStaticMarkup(
      <I18nProvider>
        <GrahaTransitStrip selectedDate="2027-01-15" sunrise="06:58 AM" initialGrahaKey={graha} />
      </I18nProvider>
    );
  } finally {
    s.removeItem(RASHI_KEY);
  }
}

const text = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

describe('Navagraha 3D observatory — real gochar data around the 3D view', () => {
  it.each(['or', 'hi', 'en'] as const)('%s: time travel, 9 grahas, the selected graha, upcoming changes and the summary', (lang) => {
    const html = render(lang);
    for (const id of [
      'graha-observatory-section',
      'graha-time-travel',
      'graha-time-label',
      'graha-time-slider',
      'graha-time-play',
      'graha-planet-list',
      'graha-detail',
      'graha-next-ingress',
      'graha-upcoming-ingress',
      'graha-gochar-summary',
      'graha-user-rashi',
    ]) {
      expect(html, id).toContain(`data-testid="${id}"`);
    }
    // One row per graha
    expect((html.match(/data-testid="graha-row-[^"]+"/g) || []).length).toBe(9);
    // Time travel: a year either side on the slider; today needs no "back to today" button
    expect(html).toMatch(/data-testid="graha-time-slider"[^>]*min="-365"[^>]*max="365"|max="365"[^>]*min="-365"/);
    expect(html).not.toContain('data-testid="graha-time-reset"');
    // No Rashi saved yet: the personal line waits for the user's choice
    expect(html).not.toContain('data-testid="graha-user-gochar"');
    // Rashi names already carry the word "Rashi" — never doubled inside one line of text
    // (a label "चंद्र राशि" next to a "राशि चुनें" placeholder is two separate texts).
    const pieces = (html.match(/>([^<]+)</g) || []).map((p) => p.slice(1, -1));
    for (const p of pieces) {
      expect(p).not.toContain('राशि राशि');
      expect(p).not.toContain('ରାଶି ରାଶି');
      expect(p).not.toMatch(/Rashi Rashi/i);
    }
    // The "next Rashi" line of the selected graha
    expect(html).toMatch(/data-testid="graha-next-ingress"/);
  });

  it('Hindi and Odia counts use their own digits', () => {
    const hi = text(render('hi', 10));
    expect(hi).toContain('९ में से');
    expect(hi).not.toMatch(/\b9 में से/);
    const or = text(render('or', 10));
    expect(or).toContain('୯ ଗ୍ରହରୁ');
    expect(or).not.toMatch(/\b9 ଗ୍ରହରୁ/);
  });

  it('with a saved Moon Rashi it shows the personal gochar (Kumbha: Shani in Meena = Sade Sati phase 3 in Jan 2027)', () => {
    const html = render('en', 10);
    expect(html).toContain('data-testid="graha-user-gochar"');
    expect(text(html)).toContain('Shani Sade Sati — phase 3');
    expect(text(html)).toMatch(/\d of 9 grahas are in a favourable transit/);
    expect(text(render('hi', 10))).toContain('शनि साढ़ेसाती — तीसरा चरण');
    expect(text(render('or', 10))).toContain('ଶନି ସାଢ଼େସାତି — ତୃତୀୟ ଚରଣ');
  });

  it('Guru and Shani show a plain date (no "about", no clock time); Sun keeps its time; the note names NASA/JPL', () => {
    const html = render('en');
    const list = html.slice(html.indexOf('data-testid="graha-upcoming-ingress"'));
    const rows = (list.match(/<li>[\s\S]*?<\/li>/g) || []).map(text);
    expect(rows).toHaveLength(9);
    const row = (re: RegExp) => rows.find((r) => re.test(r)) ?? '';
    for (const re of [/\bJupiter\b|\bGuru\b/, /\bSaturn\b|\bShani\b/]) {
      expect(row(re), String(re)).toMatch(/\d{1,2} \S+ \d{4}/);
      expect(row(re), String(re)).not.toMatch(/\d:\d\d/);
      expect(row(re), String(re)).not.toMatch(/about/i);
    }
    expect(row(/\bSun\b|\bSurya\b/)).toMatch(/\d:\d\d/);
    expect(text(html)).toContain('Guru and Shani positions are checked against NASA/JPL data');
    expect(text(render('hi'))).toContain('गुरु व शनि की स्थिति NASA/JPL के आँकड़ों से जाँची गई है');
    expect(text(render('or'))).toContain('ଗୁରୁ ଓ ଶନିଙ୍କ ସ୍ଥିତି NASA/JPL ତଥ୍ୟ ସହ ମିଳାଯାଇଛି');
    expect(text(html)).not.toMatch(/about \d/);
    expect(text(render('hi'))).not.toMatch(/लगभग [\d०-९]/);
    expect(text(render('or'))).not.toMatch(/ପ୍ରାୟ [\d୦-୯]/);
  });

  it('Rahu and Ketu say they are Madhyam and also show Spashta (true) position and dates; other grahas do not', () => {
    expect(render('en')).not.toContain('data-testid="graha-true-node"');
    const cases = [
      ['en', 'Rahu', 'Spashta (true) Rahu', 'Madhyam (mean) Rahu', 'next:'],
      ['hi', 'Rahu', 'स्पष्ट (True) राहु', 'मध्यम राहु', 'अगला:'],
      ['or', 'Rahu', 'ସ୍ପଷ୍ଟ (True) ରାହୁ', 'ମଧ୍ୟମ ରାହୁ', 'ପରବର୍ତ୍ତୀ:'],
      ['en', 'Ketu', 'Spashta (true) Ketu', 'Madhyam (mean) Ketu', 'next:'],
      ['hi', 'Ketu', 'स्पष्ट (True) केतु', 'मध्यम केतु', 'अगला:'],
      ['or', 'Ketu', 'ସ୍ପଷ୍ଟ (True) କେତୁ', 'ମଧ୍ୟମ କେତୁ', 'ପରବର୍ତ୍ତୀ:'],
    ] as const;
    for (const [lang, graha, title, mean, next] of cases) {
      const html = render(lang, null, graha);
      const block = html.slice(html.indexOf('data-testid="graha-true-node"'));
      expect(html, `${lang} ${graha}`).toContain('data-testid="graha-true-node"');
      const t = text(block);
      expect(t).toContain(title);
      expect(t).toContain(mean);
      expect(t).toContain(next);
      // a real degree and minute, never NaN / undefined
      expect(t).toMatch(/[\d୦-୯०-९]+°[\d୦-୯०-९]{2}′/);
      expect(t).not.toMatch(/NaN|undefined/);
    }
  });
});
