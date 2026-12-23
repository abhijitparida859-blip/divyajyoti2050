// The three looks of the Meditation page: the breath engine behind them, the one-line kolams, the
// Sri Yantra, what is kept on the phone, and the page itself in every look and language.
import fs from 'node:fs';
import React from 'react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { I18nProvider } from '../localization/i18n';
import { BACKUP_GROUPS } from '../core/backup/backupData';
import { BREATH_PROGRAMS as FIRST_PROGRAMS } from '../core/meditation/sadhanaCatalog';
import { MORE_BREATH, totalProgramSeconds } from '../core/meditation/sadhanaCatalog2';
import { RUN_START, advanceRun, airWay, breathLevel, getRoundSequence, lineDone, phaseSays, programSeconds, runSeconds } from '../core/meditation/breathRun';
import {
  DEFAULT_DHYAN_LOOK,
  DHYAN_LOOKS,
  DHYAN_LOOK_KEY,
  DHYAN_PREFS_KEY,
  dhyanDayKey,
  loadDhyanLook,
  loadDhyanPrefs,
  rangoliSize,
  sankalpaDaysDone,
  saveDhyanLook,
  saveDhyanPrefs,
} from '../core/meditation/dhyanLook';
import { KOLAM_SEEDS, buildKolam, kolamOf, kolamPath } from '../core/meditation/kolam';
import { SRI_YANTRA, cornersOf, coverAt } from '../core/meditation/sriYantra';
import { CalmStudio } from '../components/meditation/CalmStudio';
import { DhyanLiveScreen, DhyanLookSwitch } from '../components/meditation/DhyanLooks';
import { PracticePicture } from '../components/meditation/look/YogiFigure';

const BREATH_PROGRAMS = [...FIRST_PROGRAMS, ...MORE_BREATH];
const read = (p: string) => fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
const g = globalThis as unknown as { window?: unknown; localStorage?: unknown };
const saved = { window: g.window, localStorage: g.localStorage };
let store: Map<string, string>;

beforeEach(() => {
  store = new Map();
  g.localStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, String(v)),
    removeItem: (k: string) => void store.delete(k),
    key: (i: number) => [...store.keys()][i] ?? null,
    get length() {
      return store.size;
    },
  };
});
afterEach(() => {
  if (saved.window === undefined) delete g.window;
  else g.window = saved.window;
  if (saved.localStorage === undefined) delete g.localStorage;
  else g.localStorage = saved.localStorage;
});

describe('breath engine', () => {
  it('walks every practice to its end in exactly the seconds shown on its card', () => {
    for (const p of BREATH_PROGRAMS) {
      const total = programSeconds(p);
      expect(total, p.id).toBe(totalProgramSeconds(p));
      let st = RUN_START;
      let t = 0;
      while (st.completed < 1 && t < total + 5) {
        expect(runSeconds(p, st)).toBeCloseTo(t, 4);
        st = advanceRun(p, st, 0.25);
        t += 0.25;
      }
      expect(t, p.id).toBeCloseTo(total, 5);
    }
  });

  it('gives the same place whether the time came in small steps or in one long one', () => {
    for (const p of BREATH_PROGRAMS) {
      const at = Math.floor(programSeconds(p) * 0.6) + 0.5;
      const one = advanceRun(p, RUN_START, at);
      let many = RUN_START;
      for (let i = 0; i < at * 10; i++) many = advanceRun(p, many, 0.1);
      expect(runSeconds(p, many), p.id).toBeCloseTo(runSeconds(p, one), 3);
    }
  });

  it('draws the kolam from nothing to the whole line, never backwards', () => {
    for (const p of BREATH_PROGRAMS) {
      let last = 0;
      let st = RUN_START;
      for (let t = 0; t < programSeconds(p) - 0.5; t += 0.5) {
        const u = lineDone(p, st);
        expect(u).toBeGreaterThanOrEqual(last - 1e-9);
        expect(u).toBeLessThanOrEqual(1);
        last = u;
        st = advanceRun(p, st, 0.5);
      }
      expect(last, p.id).toBeGreaterThan(0.9);
    }
  });

  it('fills on the in-breath and empties on the out-breath', () => {
    expect(breathLevel('inhale', 0)).toBeCloseTo(0);
    expect(breathLevel('inhale', 1)).toBeCloseTo(1);
    expect(breathLevel('hold', 0.4)).toBeCloseTo(1);
    expect(breathLevel('exhale', 1)).toBeCloseTo(0);
  });

  it('Nadi Shodhana always says which nostril, and the sides change every round', () => {
    const id = 'nadi-shodhana';
    expect([airWay(id, 1, 'inhale'), airWay(id, 1, 'exhale'), airWay(id, 2, 'inhale'), airWay(id, 2, 'exhale')]).toEqual(['left', 'right', 'right', 'left']);
    expect(phaseSays(id, 1, 'inhale', 'hi')).toContain('बायीं');
    expect(phaseSays(id, 1, 'exhale', 'hi')).toContain('दायीं');
    expect(phaseSays(id, 1, 'inhale', 'or')).toContain('ବାମ');
    expect(phaseSays(id, 2, 'inhale', 'en').toLowerCase()).toContain('right');
  });

  it('has a sequence for every round and words in all three languages', () => {
    for (const p of BREATH_PROGRAMS) {
      expect(getRoundSequence(p, true).length).toBeGreaterThanOrEqual(getRoundSequence(p, false).length);
      for (const ph of p.phases) for (const l of ['or', 'hi', 'en'] as const) expect(phaseSays(p.id, 1, ph.kind, l).length).toBeGreaterThan(2);
    }
  });
});

describe('kolam and yantra', () => {
  it('every kolam is one closed line', () => {
    for (const n of [2, 3, 4] as const) {
      for (const seed of KOLAM_SEEDS[n]) expect(buildKolam(n, seed), `${n}:${seed}`).not.toBeNull();
      expect(kolamPath(kolamOf(n, 7), 1)).toMatch(/^M/);
    }
  });

  it('the Sri Yantra has five triangles down, four up, and 43 small ones in five rings', () => {
    expect(SRI_YANTRA.filter((t) => t.tip < t.y)).toHaveLength(5);
    expect(SRI_YANTRA.filter((t) => t.tip > t.y)).toHaveLength(4);
    expect(coverAt(0, 0)).toBe(9);
    // The small triangles touch each other only at points: count the patches of a fine grid, edges left out
    const N = 1400;
    const cover = new Uint8Array(N * N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) cover[j * N + i] = coverAt((i + 0.5) / (N / 2) - 1, (j + 0.5) / (N / 2) - 1);
    const inner = (c: number) => cover[c] === cover[c - 1] && cover[c] === cover[c + 1] && cover[c] === cover[c - N] && cover[c] === cover[c + N];
    const seen = new Uint8Array(N * N);
    const rings: Record<number, number> = {};
    for (let s = 0; s < cover.length; s++) {
      if (seen[s] || cover[s] % 2 === 0 || !inner(s)) continue;
      const stack = [s];
      seen[s] = 1;
      let size = 0;
      while (stack.length) {
        const c = stack.pop()!;
        size++;
        for (const d of [1, -1, N, -N]) {
          const q = c + d;
          if (q >= 0 && q < cover.length && !seen[q] && cover[q] === cover[c] && inner(q)) {
            seen[q] = 1;
            stack.push(q);
          }
        }
      }
      if (size > 25) rings[cover[s]] = (rings[cover[s]] ?? 0) + 1;
    }
    expect(rings).toEqual({ 1: 14, 3: 10, 5: 10, 7: 8, 9: 1 });
    // The two largest reach the circle with all their corners
    for (const t of [SRI_YANTRA[2], SRI_YANTRA[6]]) for (const [x, y] of cornersOf(t)) expect(Math.hypot(x, y)).toBeCloseTo(1, 3);
  });
});

describe('what is kept', () => {
  it('starts with Prana Yogi, keeps the pick and drops nonsense', () => {
    expect(DEFAULT_DHYAN_LOOK).toBe('yogi');
    expect(loadDhyanLook()).toBe('yogi');
    for (const l of DHYAN_LOOKS) {
      saveDhyanLook(l);
      expect(loadDhyanLook()).toBe(l);
    }
    store.set(DHYAN_LOOK_KEY, 'xyz');
    expect(loadDhyanLook()).toBe('yogi');
    store.set(DHYAN_PREFS_KEY, '{broken');
    expect(loadDhyanPrefs().buzz).toBe(false);
    saveDhyanPrefs({ cues: false, buzz: true, view: 'trataka' });
    expect(loadDhyanPrefs()).toEqual({ cues: false, buzz: true, view: 'trataka' });
  });

  it('goes into the backup', () => {
    const keys = JSON.stringify(BACKUP_GROUPS);
    expect(keys).toContain(DHYAN_LOOK_KEY);
    expect(keys).toContain(DHYAN_PREFS_KEY);
  });

  it('a missed day does not send the sankalpa back to zero, old days do not count for ever', () => {
    const today = new Date(2026, 11, 23);
    const days: Record<string, number> = {};
    for (const back of [0, 1, 3, 4, 20, 60]) {
      const d = new Date(today);
      d.setDate(d.getDate() - back);
      days[dhyanDayKey(d)] = 120;
    }
    expect(sankalpaDaysDone(days, 21, today)).toBe(5);
    expect(sankalpaDaysDone({}, 21, today)).toBe(0);
  });

  it('a longer practice gives a larger rangoli, no practice gives none', () => {
    expect(rangoliSize(0)).toBe(0);
    const sizes = [60, 600, 1800].map(rangoliSize);
    expect(sizes).toEqual([...sizes].sort());
    expect(sizes[0]).toBeGreaterThan(0);
  });

  it('never writes to the storage inside a React state updater', () => {
    const src = read('src/components/meditation/CalmStudio.tsx');
    for (const m of src.matchAll(/set[A-Z]\w*\(\s*\(?\w+\)?\s*=>\s*\{[\s\S]{0,400}?\n\s*\}\)/g)) expect(m[0]).not.toMatch(/localStorage|save[A-Z]\w*\(|bigStore/);
  });
});

describe('the page', () => {
  const page = (look: string, language: string) => {
    store.set('divyajyoti_lang', language);
    store.set(DHYAN_LOOK_KEY, look);
    g.window = {
      innerWidth: 390,
      innerHeight: 844,
      localStorage: g.localStorage,
      matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
      addEventListener() {},
      removeEventListener() {},
    };
    return renderToStaticMarkup(<I18nProvider><CalmStudio /></I18nProvider>);
  };

  it('every look has all six options, the numbers, both quick buttons and the switch', () => {
    for (const look of DHYAN_LOOKS)
      for (const language of ['or', 'hi', 'en']) {
        const html = page(look, language);
        for (const id of ['phone-hero', 'orb-card', 'start-btn', 'hero-practice', 'hero-stats', 'quick-card', 'quick-cert', 'look-switch', ...['shvas', 'dhyan', 'drishti', 'aaj', 'naad', 'yatra'].flatMap((h) => [`hub-${h}`, `hub-fact-${h}`])])
          expect(html, `${look} ${language} ${id}`).toContain(`data-testid="dhyana-${id}"`);
        expect(html).toContain(`dj-dhyan-${look}`);
        const text = html.replace(/<[^>]+>/g, ' ');
        if (language === 'or') expect(text).not.toMatch(/[\u0900-\u0963\u0966-\u097F]/);
        if (language === 'hi') expect(text).not.toMatch(/[\u0B00-\u0B7F]/);
        if (language === 'en') expect(text).not.toMatch(/[\u0900-\u097F\u0B00-\u0B7F]/);
      }
  });

  it('there is a picture for every practice', () => {
    expect(BREATH_PROGRAMS).toHaveLength(10);
    const drawn = [...BREATH_PROGRAMS.map((p) => p.id), 'own', 'left', 'hold', 'right'].map((id) => renderToStaticMarkup(<PracticePicture id={id} />));
    for (const d of drawn) expect(d).toMatch(/svg|img/);
    expect(new Set(drawn).size).toBe(14);
  });

  it('the switch names three looks and marks the one in use', () => {
    const html = renderToStaticMarkup(<DhyanLookSwitch language="hi" look="sarovar" onChange={() => {}} />);
    for (const n of ['प्राण योगी', 'हिम सरोवर', 'श्वास रंगोली']) expect(html).toContain(n);
    expect(html.match(/aria-pressed="true"/g) ?? html.match(/aria-checked="true"/g)).toHaveLength(1);
  });

  it('the live screen is no part of the page before the start', () => {
    expect(page('yogi', 'hi')).not.toContain('data-testid="dhyana-live"');
    expect(typeof DhyanLiveScreen).toBe('function');
  });

  it('the pictures use no blur and no filter, the names of the planets fit their files', () => {
    for (const f of fs.readdirSync('src/components/meditation/look')) expect(read(`src/components/meditation/look/${f}`), f).not.toMatch(/blur\(|backdrop-blur|blur-(sm|md|lg|xl)|<filter/);
    const catalog = read('src/core/meditation/dhyanaCatalogPro.ts');
    const names = [...catalog.matchAll(/^\s+graha: '(\w+)'/gm)].map((m) => m[1].toLowerCase());
    expect(names).toHaveLength(9);
    for (const n of names) expect(fs.existsSync(`public/textures/graha/${n}.webp`), n).toBe(true);
  });

  it('dark looks keep dark cards in the light themes (the rule must come after the light sheen)', () => {
    const css = read('src/index.css');
    const at = css.indexOf('.dj-dhyan .dj-gloss, .dj-ml-setu .dj-gloss, .dj-ml-yantra .dj-gloss {');
    expect(at).toBeGreaterThan(css.lastIndexOf("[data-dj-mode='light'] .dj-gloss {"));
    expect(at).toBeGreaterThan(css.lastIndexOf("[data-dj-theme='chandan-kesar'] .dj-gloss {"));
  });

  it('page, card and certificate show the same count of sankalpa days', () => {
    const src = read('src/components/meditation/CalmStudio.tsx');
    expect(src.match(/streakDays=\{sankalpaDone\}\n\s+sankalpaDays=\{sankalpaTarget\}/g)).toHaveLength(2);
  });

  it('Android keeps the screen on while a practice runs', () => {
    expect(read('setup_android.cjs')).toContain('AndroidScreenBridge');
    expect(read('src/components/meditation/CalmStudio.tsx')).toMatch(/useKeepAwake\(running \|\| tRun\)/);
  });
});
