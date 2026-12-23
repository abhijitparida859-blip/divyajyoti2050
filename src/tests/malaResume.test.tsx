// An unfinished mala goes on at its bead when the app is opened again (23 Dec 2026).
import React from 'react';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MALA_RESUME_KEY, loadUnfinishedMala, saveUnfinishedMala } from '../core/japa/malaResume';
import { DigitalMala108 } from '../components/mala/DigitalMala108';
import { I18nProvider } from '../localization/i18n';
import or from '../localization/or.json';

const read = (p: string) => readFileSync(resolve(__dirname, '..', p), 'utf8').replace(/\r\n/g, '\n');
let box: Map<string, string>;

beforeEach(() => {
  box = new Map([['divyajyoti_lang', 'en']]);
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => box.get(k) ?? null,
    setItem: (k: string, v: string) => void box.set(k, String(v)),
    removeItem: (k: string) => void box.delete(k),
    key: (i: number) => [...box.keys()][i] ?? null,
    clear: () => box.clear(),
    get length() { return box.size; },
  });
});
afterEach(() => vi.unstubAllGlobals());

const page = (initialMantraId?: string) =>
  renderToStaticMarkup(<I18nProvider><DigitalMala108 initialMantraId={initialMantraId} /></I18nProvider>);

describe('An unfinished mala', () => {
  it('is kept with its mantra, count and target; a finished or empty round leaves nothing', () => {
    saveUnfinishedMala({ mantraId: 'suktam-mrityunjaya', count: 43, target: 108 });
    expect(loadUnfinishedMala()).toEqual({ mantraId: 'suktam-mrityunjaya', count: 43, target: 108 });
    saveUnfinishedMala({ mantraId: 'suktam-mrityunjaya', count: 108, target: 108 });
    expect(box.has(MALA_RESUME_KEY)).toBe(false);
    saveUnfinishedMala({ mantraId: 'suktam-mrityunjaya', count: 5, target: 11 });
    saveUnfinishedMala({ mantraId: 'suktam-mrityunjaya', count: 0, target: 11 });
    expect(loadUnfinishedMala()).toBeNull();
  });

  it('a broken note is not believed', () => {
    for (const bad of ['{', 'null', '[]', '{"mantraId":"x","count":120,"target":108}', '{"mantraId":"x","count":-1,"target":108}', '{"mantraId":"x","count":1.5,"target":108}', '{"count":3,"target":108}']) {
      box.set(MALA_RESUME_KEY, bad);
      expect(loadUnfinishedMala(), bad).toBeNull();
    }
  });

  it('shows the kept count on the page, and starts at 0 when its mantra is gone', () => {
    box.set(MALA_RESUME_KEY, JSON.stringify({ mantraId: 'suktam-mrityunjaya', count: 737, target: 1008 }));
    const html = page();
    expect(html).toMatch(/>\s*737\s*</);
    box.set(MALA_RESUME_KEY, JSON.stringify({ mantraId: 'own-mantra-deleted', count: 737, target: 1008 }));
    expect(page()).not.toMatch(/>\s*737\s*</);
  });

  it('is in the backup; no mala is called rudraksha that is not one; no Space key on phones', () => {
    expect(read('core/backup/backupData.ts')).toContain(`'${MALA_RESUME_KEY}'`);
    expect(or.beads_count_label).toBe('ଜପ');
    expect(or.tap_to_count).not.toContain('ରୁଦ୍ରାକ୍ଷ');
    expect(read('components/mala/DigitalMala108.tsx')).toContain("{!isPhone && tr(' (କିମ୍ବା Space ଦବାନ୍ତୁ)'");
  });
});
