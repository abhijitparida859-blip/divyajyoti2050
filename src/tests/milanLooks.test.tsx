import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { beforeEach, describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { I18nProvider } from '../localization/i18n';
import { BACKUP_GROUPS } from '../core/backup/backupData';
import { calculateBirthChart, parseDateTimeWithTimezone } from '../core/jataka/kundali_engine';
import { calculateAdvancedMilan } from '../core/milan/milan_engine';
import { gunText } from '../core/milan/gunText';
import {
  DEFAULT_MILAN_LOOK,
  KOOT_MAX,
  MILAN_LOOKS,
  MILAN_LOOK_KEY,
  gunUnits,
  kootLights,
  loadMilanLook,
  saveMilanLook,
  spreadAngles,
  type MilanLook,
} from '../core/milan/milanLook';
import { MILAN_HUBS, MilanPhoneHome, MilanWelcome, type MilanPhoneHomeProps } from '../components/milan/MilanPhoneHome';
import SetuArt from '../components/milan/look/SetuArt';
import MandapArt from '../components/milan/look/MandapArt';
import YantraArt from '../components/milan/look/YantraArt';

function installMemoryStorage() {
  const store = new Map<string, string>();
  (globalThis as unknown as { localStorage: Storage }).localStorage = {
    get length() { return store.size; },
    clear: () => store.clear(),
    getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
    key: (i: number) => Array.from(store.keys())[i] ?? null,
    removeItem: (k: string) => void store.delete(k),
    setItem: (k: string, v: string) => void store.set(k, String(v)),
  };
}

// The sample couple of the page: Bhubaneswar 18 Apr 1997 08:30 and Jaipur 6 Nov 1999 14:15
const groom = calculateBirthChart('G', parseDateTimeWithTimezone('1997-04-18', '08:30', 5.5), 20.2961, 85.8245, 'bbsr', 'male', 5.5);
const bride = calculateBirthChart('B', parseDateTimeWithTimezone('1999-11-06', '14:15', 5.5), 26.9124, 75.7873, 'jaipur', 'female', 5.5);
const result = calculateAdvancedMilan(groom, bride, { groomGotra: 'Kashyapa', brideGotra: 'Bharadwaja', isOdishaRegion: false, place: { lat: 28.6139, lon: 77.209 } });
const lights = kootLights(result.kootas);
const plain = (n: number | string) => String(n);
const none = () => undefined;
const LANGS = ['or', 'hi', 'en'] as const;
const ART = { setu: SetuArt, mandap: MandapArt, yantra: YantraArt };

const props = (look: MilanLook, language: 'or' | 'hi' | 'en', more: Partial<MilanPhoneHomeProps> = {}): MilanPhoneHomeProps => ({
  language, formatNumber: plain, look, onLook: none,
  hero: {
    groom: { name: 'Aarav', line: '18 Apr 1997', sign: 'Simha', star: 'Magha 4' },
    bride: { name: 'Ananya', line: '6 Nov 1999', sign: 'Kanya', star: 'Chitra 2' },
    gun: gunText(result), percentLabel: '63%', verdictLabel: 'Very Good', kootas: result.kootas,
    planets: { groom: result.groomSummary!, bride: result.brideSummary! }, noonMoon: false,
  },
  states: { groom: 'Odisha', bride: 'Rajasthan' },
  doshas: result.doshaChecks, nextDay: '31', isSample: false, matchMode: 'arranged', onMode: none, scoreNote: 'note', isSaved: false,
  chips: [{ id: 'mangal', label: 'Manglik fine', tone: 'good' }],
  hubFacts: { guna: '22.5/36', dosh: '1 dosha', kundali: 'Simha', muhurta: '31 Jan' },
  onOpenHub: none, onOpenTool: none, onEdit: none, onSwap: none, onSave: none, onClear: none, onBook: none, onCard: none, onWedding: none,
  saved: [{ id: 's1', label: 'A & B', score: '22.5' }], onOpenSaved: none, onRemoveSaved: none, ...more,
});
const home = (p: MilanPhoneHomeProps) => {
  localStorage.setItem('divyajyoti_lang', p.language);
  return renderToStaticMarkup(<I18nProvider><MilanPhoneHome {...p} /></I18nProvider>);
};
const ids = (html: string) => new Set([...html.matchAll(/data-testid="([^"]+)"/g)].map((m) => m[1]));

describe('Marriage Match: the look the user picks', () => {
  beforeEach(() => installMemoryStorage());

  it('starts on Deep Setu, keeps the pick and forgives an unknown one', () => {
    expect(DEFAULT_MILAN_LOOK).toBe('setu');
    expect(loadMilanLook()).toBe('setu');
    for (const look of MILAN_LOOKS) {
      saveMilanLook(look);
      expect(loadMilanLook()).toBe(look);
    }
    localStorage.setItem(MILAN_LOOK_KEY, 'something-old');
    expect(loadMilanLook()).toBe('setu');
  });

  it('the pick travels with the backup', () => {
    expect(BACKUP_GROUPS.some((g) => g.keys.includes(MILAN_LOOK_KEY))).toBe(true);
  });

  it('every button of the page is there in every look and language', () => {
    const must = [
      'milan-phone-home', 'milan-hub-grid', ...MILAN_HUBS.map((h) => `milan-hub-${h.id}`),
      'milan-phone-edit', 'milan-phone-swap', 'milan-phone-save', 'milan-phone-saved', 'milan-look-switch',
      ...MILAN_LOOKS.map((l) => `milan-look-${l}`),
    ];
    // What a look has of its own: its top picture. All the rest must be the same in the three.
    // (the wheel writes the score on its hub, inside the drawing that loads by itself).
    const own = /^milan-(hero-(open|mandap|setu|yantra)|frame-|wheel-|setu-|phone-(score|verdict)$)/;
    for (const lng of LANGS) {
      const sets = MILAN_LOOKS.map((look) => {
        const html = home(props(look, lng));
        const found = ids(html);
        for (const id of must) expect(found, `${look} ${lng}`).toContain(id);
        expect(html).toContain(`data-look="${look}"`);
        expect(html).toContain('22.5');
        expect(html).not.toContain('₹');
        return [...found].filter((id) => !own.test(id)).sort();
      });
      expect(sets[1]).toEqual(sets[0]);
      expect(sets[2]).toEqual(sets[0]);
    }
  });

  it('exactly one look is marked as picked', () => {
    for (const look of MILAN_LOOKS) {
      const html = home(props(look, 'hi'));
      const on = [...html.matchAll(/<button[^>]*data-testid="milan-look-(\w+)"[^>]*>/g)].filter((m) => /aria-(checked|pressed)="true"/.test(m[0]));
      expect(on.map((m) => m[1])).toEqual([look]);
    }
  });

  it('without a birth time: the range is written, the noon note stands, no wheel of both charts', () => {
    for (const look of MILAN_LOOKS) {
      const p = props(look, 'en');
      const html = home({ ...p, hero: { ...p.hero, gun: '8.5–22.5', percentLabel: '', verdictLabel: 'Depends on birth time', planets: null, noonMoon: true, groom: { ...p.hero.groom, star: '' } } });
      expect(html).toContain('8.5–22.5');
      expect(html).toContain('Depends on birth time');
      expect(html).toContain('milan-hero-noon');
      expect(html).not.toContain('milan-wheel-planets');
      expect(html).not.toContain('Simha · <');
    }
  });

  it('the first page works in every look, with nothing worked out yet', () => {
    for (const look of MILAN_LOOKS) for (const lng of LANGS) {
      localStorage.setItem('divyajyoti_lang', lng);
      const html = renderToStaticMarkup(
        <I18nProvider>
          <MilanWelcome language={lng} formatNumber={plain} onFill={none} onSample={none} onWedding={none} onGoodDays={none} onKundali={none} onAcharya={none} saved={[]} onOpenSaved={none} onRemoveSaved={none} look={look} onLook={none} />
        </I18nProvider>
      );
      expect(html).toContain('milan-phone-fill');
      expect(html).toContain('milan-try-sample-btn');
      expect(html).toContain('milan-look-switch');
      expect(html).not.toContain('milan-phone-score');
    }
  });
});

describe('Marriage Match: the pictures count the gun of the match', () => {
  it('36 units, and as many of them lit as the match gives', () => {
    expect(KOOT_MAX.reduce((s, k) => s + k.max, 0)).toBe(36);
    expect(gunUnits(1.5, 3)).toEqual([1, 0.5, 0]);
    expect(gunUnits(0, 2)).toEqual([0, 0]);
    expect(gunUnits(8, 8)).toEqual(Array(8).fill(1));
    const lit = lights.flatMap((k) => gunUnits(k.points ?? 0, k.max));
    expect(lit).toHaveLength(36);
    expect(lit.reduce<number>((s, u) => s + u, 0)).toBe(result.totalScore);
  });

  it('each picture names the eight koots with their points in the three languages', () => {
    for (const look of MILAN_LOOKS) for (const lng of LANGS) {
      const Art = ART[look];
      const html = renderToStaticMarkup(<Art part="hero" language={lng} num={plain} lights={lights} label="x" groomState="Odisha" brideState="Rajasthan" />);
      expect(html).toContain(`milan-hero-${look}`);
      expect(html).toContain('8/8');
      expect(html).not.toMatch(/NaN|undefined|Infinity/);
      expect(html).not.toMatch(/filter="|blur\(/); // slow on small phones
      const empty = renderToStaticMarkup(<Art part="hero" language={lng} num={plain} lights={kootLights()} label="x" />);
      expect(empty).not.toMatch(/NaN|undefined|\d\/8/);
      for (const light of lights) expect(renderToStaticMarkup(<Art part="koot" light={light} num={plain} />)).not.toMatch(/NaN|undefined/);
    }
  });

  it('the wheel of both charts holds nine grahas of each', () => {
    const html = renderToStaticMarkup(<YantraArt part="hero" language="en" num={plain} lights={lights} label="x" planets={{ groom: result.groomSummary!, bride: result.brideSummary! }} />);
    expect(html).toContain('data-wheel="planets"');
    expect(html).not.toMatch(/NaN|undefined/);
  });

  it('balls on the ring never cover each other and keep their order', () => {
    const cases = [[359, 1, 2, 3], [0, 0, 0, 0, 0, 0, 0, 0, 0], [10, 100, 200], [350, 355, 5, 90, 92, 94, 180, 181, 270]];
    for (const c of cases) {
      const out = spreadAngles(c, 18);
      expect(out).toHaveLength(c.length);
      for (let i = 0; i < out.length; i++) for (let j = i + 1; j < out.length; j++) {
        const d = Math.abs(out[i] - out[j]);
        expect(Math.min(d, 360 - d)).toBeGreaterThan(17.9);
      }
    }
    expect(spreadAngles([10, 100, 200], 18)).toEqual([10, 100, 200]);
  });

  it('only the look in use is loaded: the drawings are never imported directly by the page', () => {
    const dir = path.resolve(process.cwd(), 'src/components/milan');
    for (const f of ['MilanLooks.tsx', 'MilanPhoneParts.tsx', 'MilanPhoneHome.tsx', 'MilanMatchView.tsx']) {
      expect(fs.readFileSync(path.join(dir, f), 'utf8')).not.toMatch(/import [^(\n]*from '\.\/look\/(Setu|Mandap|Yantra)Art'/);
    }
  });
});
