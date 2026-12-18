import React from 'react';
import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { I18nProvider } from '../localization/i18n';
import { AdvancePalmReader } from '../components/palm/AdvancePalmReader';
import { hubOfPalmTool, PALM_HUBS, PALM_SCREEN_TOOLS } from '../components/palm/PalmPhoneHome';
import { LineTool, MountsTool, SourcesTool } from '../components/palm/PalmTools';
import type { AutoPalm, LineDet } from '../components/palm/palmAutoScan';
import {
  blankReading,
  itemOrigin,
  PARVAT_KEYS,
  readingFromScan,
  readingSummary,
  REKHA_KEYS,
  setLine,
  setShape,
} from '../components/palm/palmReading';
import { LINE_TRADITION, MOUNT_TRADITION, PALM_BOOKS } from '../components/palm/palmSources';
import { checkFit, nextSteadyCount, STEADY_FRAMES_NEEDED } from '../components/palm/palmFit';
import { isPalmSoundOn, setPalmSoundOn } from '../components/palm/palmScanSounds';
import { PALM_READINGS_KEY, saveReading, loadReadings, PALM_MAX_PHOTO } from '../components/palm/palmStore';

const read = (p: string) => readFileSync(resolve(__dirname, '..', p), 'utf8').replace(/\r\n/g, '\n');
const g = globalThis as unknown as { localStorage?: unknown };
const savedStorage = g.localStorage;
afterEach(() => {
  g.localStorage = savedStorage;
});

const useStore = (lang: 'or' | 'hi' | 'en', extra: Record<string, string> = {}) => {
  const store: Record<string, string> = { divyajyoti_lang: lang, ...extra };
  g.localStorage = {
    getItem: (k: string) => (k in store ? store[k] : null),
    setItem: (k: string, v: string) => {
      store[k] = v;
    },
    removeItem: (k: string) => {
      delete store[k];
    },
    clear: () => {},
  };
  return store;
};

const det = (conf: number): LineDet => ({ conf, frac: 0.8, dark: 0.5, gaps: 0, runs: 1, thick: 2, cross: false });
const SCAN = {
  lines: Object.fromEntries(REKHA_KEYS.map((k, i) => [k, det(i < 4 ? 0.8 : 0.1)])),
  mounts: Object.fromEntries(PARVAT_KEYS.map((k, i) => [k, { level: i % 2 ? 'raised' : 'normal', marks: [] }])),
  hasta: 'agni',
  skinPct: 0.5,
  aspect: 1.4,
  quality: 'good',
  warnings: [],
  thumbFlex: 'stiff',
  fingerTip: 'square',
  fingerKnots: 'smooth',
  manibandhaCount: 2,
} as unknown as AutoPalm;

// 100% inside a CSS gradient stop ("100%)") is not a claim.
const FORBIDDEN = [/₹/, /100\s?%(?![)_\]])/, /garuda/i, /गरुड़/, /ଗରୁଡ଼/, /certified/i, /प्रमाणित/, /biometric/i, /\bAI\b/, /राजयोग/, /lifespan of \d/i];

const render = (lang: 'or' | 'hi' | 'en') =>
  renderToStaticMarkup(
    <I18nProvider>
      <AdvancePalmReader />
    </I18nProvider>
  );

describe('Palm page: welcome shows no made-up reading', () => {
  for (const lang of ['or', 'hi', 'en'] as const) {
    it(`welcome in ${lang}`, () => {
      useStore(lang);
      const html = render(lang);
      expect(html).toContain('data-testid="palm-welcome"');
      expect(html).not.toContain('data-testid="palm-home"');
      for (const id of ['palm-start-camera', 'palm-start-gallery', 'palm-start-manual', 'palm-trust-card', 'palm-hand-right', 'palm-hand-left'])
        expect(html).toContain(`data-testid="${id}"`);
      for (const re of FORBIDDEN) expect(html).not.toMatch(re);
    });
  }
});

describe('Palm page: home after a reading', () => {
  it('shows the profile, summary, 6 option cards with facts and the quick row', () => {
    const r = readingFromScan(SCAN, 'right');
    useStore('hi', { [PALM_READINGS_KEY]: JSON.stringify([r]) });
    const html = render('hi');
    expect(html).toContain('data-testid="palm-home"');
    expect(html).toContain('फोटो से अंदाज़ा');
    expect(html).toContain(readingSummary('hi', r));
    for (const hub of PALM_HUBS) {
      expect(html).toContain(`data-testid="palm-hub-${hub.id}"`);
      expect(html).toContain(`data-testid="palm-hub-fact-${hub.id}"`);
    }
    for (const q of ['pdf', 'card', 'scan']) expect(html).toContain(`data-testid="palm-quick-${q}"`);
    for (const re of FORBIDDEN) expect(html).not.toMatch(re);
  });
});

describe('Palm reading: each item says where it came from', () => {
  it('a photo reading marks lines, mounts, shape and wrist lines as guessed, not thumb or fingers', () => {
    const r = readingFromScan(SCAN, 'left');
    expect(itemOrigin(r, 'line:ayu')).toBe('photo');
    expect(itemOrigin(r, 'mount:guru')).toBe('photo');
    expect(itemOrigin(r, 'shape:hasta')).toBe('photo');
    expect(itemOrigin(r, 'shape:manibandha')).toBe('photo');
    for (const k of ['flex', 'tip', 'knots'] as const) expect(itemOrigin(r, `shape:${k}`)).toBe('none');
    const r2 = setShape(setLine(r, 'ayu', { visible: 'broken' }), 'flex', 'flexible');
    expect(itemOrigin(r2, 'line:ayu')).toBe('mine');
    expect(itemOrigin(r2, 'shape:flex')).toBe('mine');
    expect(r2.rekha.ayu.visible).toBe('broken');
  });

  it('a hand-filled reading counts nothing until the user picks it', () => {
    const r = blankReading('right');
    for (const k of REKHA_KEYS) expect(itemOrigin(r, `line:${k}`)).toBe('none');
    expect(readingSummary('en', r)).toMatch(/Nothing picked yet/);
    const r2 = setLine(r, 'hridaya', { visible: 'clear' });
    expect(readingSummary('en', r2)).toBe('1 of 1 lines clear · 0 of 0 mounts raised · 0 marks');
  });
});

describe('Palm meanings always name their book', () => {
  it('every line has a meaning with at least one source', () => {
    for (const k of REKHA_KEYS) expect(LINE_TRADITION[k].refs.length, k).toBeGreaterThan(0);
  });

  it('every mount with a meaning has a source', () => {
    for (const k of PARVAT_KEYS) if (k !== 'ketuRahu') expect(MOUNT_TRADITION[k].refs.length, k).toBeGreaterThan(0);
  });

  it('line and mount screens show the source chips and the left-out notes', () => {
    const r = readingFromScan(SCAN, 'right');
    for (const lang of ['or', 'hi', 'en'] as const) {
      for (const k of REKHA_KEYS) {
        const html = renderToStaticMarkup(<LineTool lang={lang} reading={r} k={k} onChange={() => {}} />);
        expect(html).toContain('data-testid="palm-refs"');
        if (LINE_TRADITION[k].leftOut) expect(html).toContain(`data-testid="palm-line-leftout-${k}"`);
        for (const re of FORBIDDEN) expect(html).not.toMatch(re);
      }
      const m = renderToStaticMarkup(<MountsTool lang={lang} reading={r} onChange={() => {}} />);
      expect(m).toContain('data-testid="palm-refs"');
      const s = renderToStaticMarkup(<SourcesTool lang={lang} />);
      for (const b of PALM_BOOKS) expect(s).toContain(`data-testid="palm-book-${b.id}"`);
      expect(s).toContain('data-testid="palm-notice"');
      expect(s).toContain('data-testid="palm-never"');
    }
  });
});

describe('Palm option cards', () => {
  it('every tool sits in exactly one option and is listed once', () => {
    const ids = PALM_SCREEN_TOOLS.map(t => t.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(hubOfPalmTool(id)).toBeDefined();
    expect(PALM_HUBS).toHaveLength(6);
  });
});

describe('Scan screen maths: the hand must sit inside the dashed outline', () => {
  const frame = (fill: (x: number, y: number) => [number, number, number], w = 60, h = 80) => {
    const data = new Uint8ClampedArray(w * h * 4);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const [r, gg, b] = fill(x, y);
        const i = (y * w + x) * 4;
        data[i] = r;
        data[i + 1] = gg;
        data[i + 2] = b;
        data[i + 3] = 255;
      }
    return { data, width: w, height: h };
  };
  const SKIN: [number, number, number] = [214, 160, 130];
  const WALL: [number, number, number] = [120, 150, 190];

  it('reads a dark frame, an empty frame, a hand inside and a hand spilling out', () => {
    expect(checkFit(frame(() => [10, 10, 12])).state).toBe('dark');
    expect(checkFit(frame(() => WALL)).state).toBe('none');
    expect(checkFit(frame((x, y) => (x > 12 && x < 48 && y > 10 && y < 70 ? SKIN : WALL))).state).toBe('ok');
    expect(checkFit(frame(() => SKIN)).state).toBe('off');
  });

  it('takes the photo only after the hand fits and holds still', () => {
    let c = 0;
    let p = 0;
    for (let i = 0; i < STEADY_FRAMES_NEEDED; i++) ({ count: c, progress: p } = nextSteadyCount(c, 'ok', 2));
    expect(p).toBe(1);
    expect(nextSteadyCount(c, 'far', 2).count).toBe(0);
    expect(nextSteadyCount(3, 'ok', 50).count).toBe(2);
  });
});

describe('Palm sounds and storage', () => {
  it('remembers the mute switch', () => {
    useStore('en');
    expect(isPalmSoundOn()).toBe(true);
    setPalmSoundOn(false);
    expect(isPalmSoundOn()).toBe(false);
  });

  it('keeps readings on the phone, newest first, and drops a too-large photo', () => {
    useStore('en');
    const a = readingFromScan(SCAN, 'right', 'x'.repeat(PALM_MAX_PHOTO + 1));
    const b = blankReading('left');
    saveReading(a);
    saveReading(b);
    const list = loadReadings();
    expect(list.map(r => r.id)).toEqual([b.id, a.id]);
    expect(list[1].photo).toBeUndefined();
  });
});

describe('Palm wiring', () => {
  it('is a redesigned page, Android can use the camera, and old made-up text is gone', () => {
    expect(read('App.tsx')).toMatch(/REDESIGNED_TABS[^\n]*'palm'/);
    const setup = readFileSync(resolve(__dirname, '..', '..', 'setup_android.cjs'), 'utf8');
    expect(setup).toContain('android.permission.CAMERA');
    expect(setup).toContain('RESOURCE_VIDEO_CAPTURE');
    const dir = resolve(__dirname, '..', 'components', 'palm');
    const files = readdirSync(dir);
    expect(files).not.toContain('palmShastra2.ts');
    expect(files).not.toContain('palmShastraPro.ts');
    for (const f of files) {
      if (f === 'palmSources.ts') continue; // its "never says" list quotes "100%" on purpose
      const text = readFileSync(resolve(dir, f), 'utf8');
      for (const re of [/₹/, /100\s?%(?![)_\]])/, /garuda/i, /गरुड़/, /ଗରୁଡ଼/, /biometric/i]) expect(text, `${f} ${re}`).not.toMatch(re);
    }
    const pdf = read('components/palm/PalmPatrikaPdfModal.tsx');
    expect(pdf).toContain('data-disclaimer="palm"');
    expect(pdf.match(/data-book-sheet=""/g)).toHaveLength(2);
    expect(read('components/palm/ViralPalmCardModal.tsx')).not.toMatch(/backdrop-blur|a\.download/);
  });
});
