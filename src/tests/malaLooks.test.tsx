import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { beforeEach, describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { I18nProvider } from '../localization/i18n';
import { BACKUP_GROUPS } from '../core/backup/backupData';
import { MANTRA_LIBRARY } from '../core/japa/mantra_library';
import { VEDIC_MALA_SKINS } from '../core/japa/vedicMalaSkins';
import {
  DEFAULT_MALA_LOOK,
  FLOWER_ORDER,
  MALA_LOOKS,
  MALA_LOOK_KEY,
  PLATE,
  TAP_GAP_MS,
  flowerSeats,
  flowersFor,
  isNewTap,
  isRestingTap,
  lampPlaces,
  loadMalaLook,
  loopPlace,
  malaRound,
  saveMalaLook,
} from '../core/japa/malaLook';
import { DigitalMala108 } from '../components/mala/DigitalMala108';
import { MalaLookSwitch, MalaStage } from '../components/mala/MalaLooks';
import { MALA_HUBS, MalaPhoneHome } from '../components/mala/MalaPhoneHome';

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
const read = (p: string) => fs.readFileSync(path.join(__dirname, '..', p), 'utf8');
const art = (n: string) => path.join(__dirname, '../../public/textures/mala', n);
const TARGETS = [11, 21, 27, 54, 108, 1008];
const ids = (html: string) => [...html.matchAll(/data-testid="([^"]+)"/g)].map((m) => m[1]).sort();

describe('the three looks of the Jap Mala phone page', () => {
  beforeEach(installMemoryStorage);

  it('starts on Tapovan, keeps the pick, forgives a broken value, and goes into the backup', () => {
    expect(DEFAULT_MALA_LOOK).toBe('tapovan');
    expect(loadMalaLook()).toBe('tapovan');
    for (const l of MALA_LOOKS) {
      saveMalaLook(l);
      expect(loadMalaLook()).toBe(l);
    }
    localStorage.setItem(MALA_LOOK_KEY, 'neon');
    expect(loadMalaLook()).toBe('tapovan');
    expect(JSON.stringify(BACKUP_GROUPS)).toContain(MALA_LOOK_KEY);
  });

  it('every look has the same buttons, numbers and tools', () => {
    (globalThis as unknown as { window: unknown }).window = { innerWidth: 390, matchMedia: () => ({ matches: false }) };
    const html = Object.fromEntries(
      MALA_LOOKS.map((l) => {
        saveMalaLook(l);
        return [l, renderToStaticMarkup(<I18nProvider><DigitalMala108 /></I18nProvider>)];
      }),
    );
    delete (globalThis as unknown as { window?: unknown }).window;
    for (const l of MALA_LOOKS) {
      expect(html[l]).toContain(`data-look="${l}"`);
      expect(ids(html[l]), l).toEqual(ids(html.tapovan));
      for (const id of ['mala-main-tap-btn', 'mala-hero-mantra', 'mala-target-select', 'mala-hero-pacer-btn', 'mala-eyes-closed-btn', 'mala-hero-reset', 'mala-hero-stat-today', 'mala-hero-stat-malas', 'mala-hero-stat-streak', 'mala-quick-card', 'mala-quick-cert', 'mala-look-switch'])
        expect(html[l], `${l} ${id}`).toContain(`data-testid="${id}"`);
      for (const h of MALA_HUBS) expect(html[l]).toContain(`data-testid="mala-hub-${h.id}"`);
    }
  });

  it('the tap area holds no other button, and the switch names all three in every language', () => {
    for (const language of ['or', 'hi', 'en'] as const) {
      const sw = renderToStaticMarkup(<MalaLookSwitch language={language} look="stambh" onChange={() => {}} />);
      expect((sw.match(/role="radio"/g) ?? []).length).toBe(3);
      expect((sw.match(/aria-checked="true"/g) ?? []).length).toBe(1);
      const home = renderToStaticMarkup(
        <MalaPhoneHome language={language} hero={null} hubFacts={{}} onOpenHub={() => {}} onCard={() => {}} onCertificate={() => {}} look="stambh" onLook={() => {}} />,
      );
      expect(home).not.toContain('undefined');
    }
    const stage = renderToStaticMarkup(
      <MalaStage language="hi" formatNumber={String} look="pushp" dark skin="tulasi" flowers={flowersFor('deity-shiva')} count={130} target={1008} beadsLabel="मनके" tapLabel="जप" tapSurface={{ onClick: () => {} }} />,
    );
    expect((stage.match(/<button/g) ?? []).length).toBe(1);
    expect(stage).toContain('1 माला पूरी');
    const at216 = renderToStaticMarkup(<MalaStage language="en" formatNumber={String} look="stambh" dark skin="tulasi" flowers={flowersFor('x')} count={216} target={1008} beadsLabel="beads" tapLabel="tap" />);
    expect(at216).toContain('2 malas done');
  });

  it('counts rounds of 108 inside a long target and never loses a bead', () => {
    for (const target of TARGETS)
      for (let n = 0; n <= target; n++) {
        const r = malaRound(n, target);
        expect(r.beads).toBeLessThanOrEqual(108);
        expect(r.pos).toBeGreaterThanOrEqual(0);
        expect(r.pos).toBeLessThanOrEqual(r.beads);
        // At the end of 1008 the picture is full, though its last round is a part of a mala
        if (n < target || target <= 108) expect(r.before * 108 + r.pos).toBe(n);
        else expect(r.pos).toBe(108);
        expect(r.done).toBe(n === target);
      }
  });

  it('one bounce of the thumb is one japa, a real quick japa still counts', () => {
    expect(isNewTap(1000, 1040)).toBe(false);
    expect(isNewTap(1000, 1000 + TAP_GAP_MS - 1)).toBe(false);
    expect(isNewTap(1000, 1000 + TAP_GAP_MS)).toBe(true);
    const src = read('components/mala/DigitalMala108.tsx');
    expect(src).not.toMatch(/onClick=\{advanceOneBead\}/);
    expect(src).toContain('if (!ev.repeat) tapOneBead(ev.timeStamp);');
    // Phone picture, eyes closed, wide ring and the reader's button all count the same way, without the magnifier
    expect((src.match(/tapSurface=\{tapSurface\}|\{\.\.\.tapSurface\}/g) ?? []).length).toBe(4);
    expect(src).toContain("'data-no-lens': ''");
    const at = (x: number, t: number) => ({ x, y: 0, at: t });
    expect(isRestingTap(at(0, 0), at(3, 900))).toBe(true);
    expect(isRestingTap(at(0, 0), at(3, 100))).toBe(false);
    expect(isRestingTap(at(0, 0), at(60, 900))).toBe(false);
  });

  it('beads, lamps and flowers find a place for every count', () => {
    for (const beads of [11, 21, 27, 54, 108]) {
      const place = loopPlace(beads);
      for (let k = -beads; k <= beads; k++) for (const v of Object.values(place(k))) if (typeof v === 'number') expect(Number.isFinite(v)).toBe(true);
      expect(lampPlaces(beads)).toHaveLength(beads);
      const seats = flowerSeats(beads);
      expect(seats).toHaveLength(beads);
      for (const s of [...lampPlaces(beads), ...seats]) expect(Number.isFinite(s.x) && Number.isFinite(s.y)).toBe(true);
      expect(PLATE).toBeTruthy();
    }
  });

  it('every mantra has its flowers and every mala its picture', () => {
    for (const m of MANTRA_LIBRARY) {
      const set = flowersFor(m.id);
      expect(set.length, m.id).toBeGreaterThan(0);
      for (const f of set) expect(FLOWER_ORDER).toContain(f[0]);
    }
    expect(flowersFor('custom-123').length).toBeGreaterThan(0);
    for (const s of VEDIC_MALA_SKINS) expect(fs.existsSync(art(`beads-${s.id}.webp`)), s.id).toBe(true);
    for (const l of MALA_LOOKS) for (const m of ['dark', 'light']) expect(fs.existsSync(art(`bg-${l}-${m}.webp`))).toBe(true);
    for (const n of ['tower-dark', 'tower-light', 'plate', 'flowers', 'garland', 'garland-side', 'diya', 'flame', 'tassel']) expect(fs.existsSync(art(`${n}.webp`)), n).toBe(true);
    const bytes = fs.readdirSync(art('')).reduce((a, f) => a + fs.statSync(art(f)).size, 0);
    expect(bytes).toBeLessThan(700 * 1024);
  });

  it('nothing on the pictures blanks a phone screen: no blur, no filter, still when motion is calm', () => {
    for (const p of ['components/mala/look/malaPainter.ts', 'components/mala/look/MalaScene.tsx', 'components/mala/MalaLooks.tsx']) {
      expect(read(p), p).not.toMatch(/\.filter\s*=|blur-|shadowBlur|drop-shadow/);
    }
    const css = read('index.css');
    const mine = css.slice(css.indexOf('The three looks of the phone page of Jap Mala'), css.indexOf('/* Planner, look "Rajsi Ghadi"'));
    expect(mine.length).toBeGreaterThan(1000);
    expect(mine).not.toMatch(/blur\(|filter:|animation:/);
    expect(read('components/mala/look/MalaScene.tsx')).toContain('prefers-reduced-motion');
  });

  it('the big count uses letters that draw Hindi digits as Hindi digits', () => {
    const css = read('index.css');
    expect(css).toMatch(/\.dj-mala-num \{ font-family: 'Noto Serif Devanagari', 'Noto Serif Oriya'/);
    const src = read('components/mala/DigitalMala108.tsx');
    expect((src.match(/dj-mala-num/g) ?? []).length).toBeGreaterThanOrEqual(2);
    expect(read('localization/hi.json')).not.toContain('मणके');
  });
});
