// The three looks of the Palm phone page: what is kept, the page in every look and language, the labels of
// the old book, the island of a reading, and the places of lines and mounts on the hand.
import fs from 'node:fs';
import React from 'react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { I18nProvider } from '../localization/i18n';
import { BACKUP_GROUPS } from '../core/backup/backupData';
import { DEFAULT_PALM_LOOK, loadPalmLook, PALM_LOOK_KEY, PALM_LOOKS, savePalmLook } from '../core/palm/palmLook';
import { AdvancePalmReader } from '../components/palm/AdvancePalmReader';
import { PALM_HUBS } from '../components/palm/PalmPhoneHome';
import { FiguresTool, LineTool, MountsTool, PatrikaTool, ShapeTool } from '../components/palm/PalmTools';
import { LINE_PATH, MOUNT_AT } from '../components/palm/palmGeometry';
import { HAND_OUTLINE } from '../components/palm/look/handOutline';
import { FIGURE_IDS } from '../components/palm/look/palmPics';
import { FlatHand, marginLabels } from '../components/palm/look/FlatHand';
import { buildLand, landHeight, landOf } from '../components/palm/look/landTerrain';
import { blankReading, isEmptyReading, lineField, mountLevel, PARVAT_KEYS, REKHA_KEYS, setLine, setMount, toggleFigure, type PalmReading } from '../components/palm/palmReading';
import { PALM_READINGS_KEY } from '../components/palm/palmStore';

const read = (p: string) => fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
const LANGS = ['or', 'hi', 'en'] as const;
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

/** The page as a phone draws it. */
const phonePage = (lang: string, look: string, readings: PalmReading[] = []) => {
  store.set('divyajyoti_lang', lang);
  store.set(PALM_LOOK_KEY, look);
  if (readings.length) store.set(PALM_READINGS_KEY, JSON.stringify(readings));
  g.window = { localStorage: g.localStorage, matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }), addEventListener() {}, removeEventListener() {}, innerWidth: 390 };
  return renderToStaticMarkup(
    <I18nProvider>
      <AdvancePalmReader />
    </I18nProvider>
  );
};

const FORBIDDEN = [/₹/, /100\s?%(?![)_\]])/, /garuda/i, /गरुड़/, /ଗରୁଡ଼/, /certified/i, /प्रमाणित/, /biometric/i, /\bAI\b/];

const full = (hand: 'right' | 'left' = 'right') => {
  let r = blankReading(hand);
  for (const k of REKHA_KEYS) r = setLine(r, k, { visible: 'clear', length: 'long' });
  for (const k of PARVAT_KEYS) r = setMount(r, k, { level: 'raised' });
  return r;
};

describe('the picked look', () => {
  it('is the hand island first, is kept, and is in the backup', () => {
    expect(loadPalmLook()).toBe(DEFAULT_PALM_LOOK);
    expect(DEFAULT_PALM_LOOK).toBe('dweep');
    savePalmLook('pothi');
    expect(loadPalmLook()).toBe('pothi');
    store.set(PALM_LOOK_KEY, 'nonsense');
    expect(loadPalmLook()).toBe('dweep');
    expect(BACKUP_GROUPS.some((b) => b.keys.includes(PALM_LOOK_KEY))).toBe(true);
  });

  it('the two dark looks keep dark cards in the light themes', () => {
    const rule = read('src/index.css').match(/[^\n]*\.dj-ml-yantra \.dj-gloss[^\n]*\{/)![0];
    for (const id of ['dweep', 'graha']) expect(rule).toContain(`.dj-palm-${id} .dj-gloss`);
  });
});

describe('the page in every look', () => {
  for (const look of PALM_LOOKS)
    for (const lang of LANGS)
      it(`${look} in ${lang}`, () => {
        const first = phonePage(lang, look);
        for (const id of ['palm-look-page', 'palm-welcome', 'palm-start-camera', 'palm-start-gallery', 'palm-start-manual', 'palm-hand-right', 'palm-hand-left', 'palm-trust-card', 'palm-open-3d', ...PALM_LOOKS.map((l) => `palm-look-switch-${l}`)])
          expect(first, id).toContain(`data-testid="${id}"`);
        const home = phonePage(lang, look, [full()]);
        for (const id of ['palm-home', 'palm-profile', 'palm-summary', 'palm-quick-pdf', 'palm-quick-card', 'palm-quick-scan', 'palm-quick-other', 'palm-open-3d', 'palm-look-switch', ...PALM_HUBS.flatMap((h) => [`palm-hub-${h.id}`, `palm-hub-fact-${h.id}`])])
          expect(home, id).toContain(`data-testid="${id}"`);
        expect(home).not.toContain('data-testid="palm-wrong-hand"');
        for (const re of FORBIDDEN) {
          expect(first).not.toMatch(re);
          expect(home).not.toMatch(re);
        }
      });

  it('counts in the digits of the language, says when the photo is of the other hand', () => {
    expect(phonePage('hi', 'dweep', [full()])).toContain('७ में ७');
    expect(phonePage('or', 'dweep', [full()])).toContain('୭ ରୁ ୭');
    expect(phonePage('en', 'dweep', [full()])).toContain('7 of 7');
    const html = phonePage('en', 'dweep', [{ ...full(), seenHand: 'left' }]);
    expect(html).toContain('data-testid="palm-wrong-hand"');
    expect(html).toContain('This photo looks like a left hand.');
  });
});

describe('labels beside the engraved hand', () => {
  it('every label has a place of its own, on the free side of its hand', () => {
    for (const hand of ['right', 'left'] as const)
      for (const lang of LANGS) {
        const list = marginLabels(full(hand), lang);
        expect(list).toHaveLength(13); // six and seven places
        expect(new Set(list.map((m) => m.to.join())).size).toBe(13);
        for (const m of list) {
          expect(m.name && m.says).toBeTruthy();
          expect(m.side === 'l' ? m.to[0] < 0 : m.to[0] > 0, m.key).toBe(true);
        }
        for (const side of ['l', 'r']) {
          const ys = list.filter((m) => m.side === side).map((m) => m.to[1]).sort((a, b) => a - b);
          ys.slice(1).forEach((y, i) => expect(y - ys[i]).toBeGreaterThan(0.22));
        }
      }
  });

  it('names only what the reader picked', () => {
    const r = setLine(setLine(blankReading('right'), 'ayu', { visible: 'clear' }), 'buddhi', { visible: 'absent' });
    expect(marginLabels(r, 'hi').map((m) => m.key)).toEqual(['line-ayu']);
    const html = renderToStaticMarkup(<FlatHand language="hi" ink="etch" reading={{ ...r, hand: 'left' }} hand="left" view={{ focus: { type: 'all' }, top: 0, bottom: 0 }} labels onTap={() => {}} />);
    expect(html).toContain('data-hand="left"');
    expect(html).toContain('data-testid="palm-tag-line-ayu"');
    expect(html).not.toContain('palm-tag-line-buddhi');
  });
});

describe('places on the hand', () => {
  const inside = (x: number, y: number) => {
    let hit = false;
    for (let i = 0, j = HAND_OUTLINE.length - 1; i < HAND_OUTLINE.length; j = i++) {
      const [ax, ay] = HAND_OUTLINE[i];
      const [bx, by] = HAND_OUTLINE[j];
      if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) hit = !hit;
    }
    return hit;
  };
  it('every mount and every line lies on the hand, not beside it', () => {
    for (const k of PARVAT_KEYS) expect(inside(MOUNT_AT[k].x, MOUNT_AT[k].y), k).toBe(true);
    for (const k of REKHA_KEYS) for (const [x, y] of LINE_PATH[k].slice(1, -1)) expect(inside(x, y), `${k} ${x} ${y}`).toBe(true);
  });

  it('a raised mount is a mountain and a sunken one lies lower', () => {
    const height = (level: 'raised' | 'normal' | 'flat' | 'depressed') => {
      const land = buildLand(landOf(setMount(blankReading('right'), 'shukra', { level })));
      return landHeight(land, MOUNT_AT.shukra.x, MOUNT_AT.shukra.y);
    };
    const [up, usual, flat, down] = [height('raised'), height('normal'), height('flat'), height('depressed')];
    expect(up).toBeGreaterThan(usual);
    expect(usual).toBeGreaterThan(flat);
    expect(flat).toBeGreaterThan(down);
  });
});

describe('picking', () => {
  it('nothing looks picked before the reader picks it', () => {
    const r = blankReading('right');
    expect(isEmptyReading(r)).toBe(true);
    expect(lineField(r, 'ayu', 'visible')).toBeNull();
    expect(mountLevel(r, 'guru')).toBeNull();
    for (const el of [
      <LineTool key="l" lang="hi" reading={r} k="ayu" onChange={() => {}} />,
      <ShapeTool key="s" lang="hi" reading={r} onChange={() => {}} />,
    ])
      expect(renderToStaticMarkup(el)).not.toMatch(/aria-(pressed|checked)="true"/);
    // of the mounts only the shown planet is marked, no height
    expect(renderToStaticMarkup(<MountsTool lang="hi" reading={r} onChange={() => {}} />).match(/aria-(pressed|checked)="true"/g)).toHaveLength(1);
  });

  it('a photo reading keeps length and depth open until they are measured or picked', () => {
    const r = setLine(blankReading('right'), 'ayu', { visible: 'clear' });
    expect(lineField(r, 'ayu', 'visible')).toBe('clear');
    expect(lineField(r, 'ayu', 'length')).toBeNull();
    expect(lineField(r, 'ayu', 'depth')).toBeNull();
  });

  it('an empty reading gives no PDF and no card, but a way to begin', () => {
    const html = renderToStaticMarkup(<PatrikaTool lang="hi" reading={blankReading('right')} onPdf={() => {}} onCard={() => {}} onPickLine={() => {}} />);
    expect(html).toContain('data-testid="palm-pick-first"');
    expect(html).not.toContain('data-testid="palm-open-pdf"');
  });

  it('the figures of the Brihat Samhita can be noted as seen on the own hand', () => {
    const r = toggleFigure(blankReading('right'), 'shankha');
    expect(r.figures).toEqual(['shankha']);
    expect(isEmptyReading(r)).toBe(false);
    expect(toggleFigure(r, 'shankha').figures ?? []).toEqual([]);
    for (const lang of LANGS) {
      const html = renderToStaticMarkup(<FiguresTool lang={lang} reading={r} onChange={() => {}} />);
      for (const id of FIGURE_IDS) expect(html).toContain(`data-testid="palm-figure-${id}"`);
    }
  });
});
