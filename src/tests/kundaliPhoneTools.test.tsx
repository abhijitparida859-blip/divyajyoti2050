import React from 'react';
import { beforeEach, describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { I18nProvider } from '../localization/i18n';
import {
  JatakaPhoneHome,
  KUNDALI_SCREEN_TOOLS,
  KUNDALI_TOOL_GROUPS,
  findKundaliTool,
  kundaliToolTone,
} from '../components/jataka/JatakaPhoneHome';
import { KundaliRenderer } from '../components/jataka/KundaliRenderer';
import { LAST_KUNDALI_KEY, clearLastKundali, loadLastKundali, saveLastKundali } from '../core/jataka/lastKundali';

function installMemoryStorage() {
  const store = new Map<string, string>();
  (globalThis as unknown as { localStorage: Storage }).localStorage = {
    get length() {
      return store.size;
    },
    clear: () => store.clear(),
    getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
    key: (i: number) => Array.from(store.keys())[i] ?? null,
    removeItem: (k: string) => void store.delete(k),
    setItem: (k: string, v: string) => void store.set(k, String(v)),
  };
}

// Every part of the Kundali that used to be a tab must have a tile, so nothing is lost.
const ALL_SECTIONS = [
  'overview', 'chart', 'planets', 'specialLagnas', 'panchanga', 'vimsopaka', 'nadi', 'sacredNakshatra',
  'lifeDomains', 'avakhada', 'bhavas', 'avasthas', 'kp', 'dailyGuide', 'yearly', 'shadbala', 'vargottama',
  'ashtakavarga', 'dashas', 'yogas', 'jaimini', 'chalit', 'gochara', 'remedies', 'predictions', 'charts',
];

describe('Kundali phone tools (Dec 2026 redesign)', () => {
  beforeEach(() => installMemoryStorage());

  it('has a tile for every section, each once, with labels in all three languages', () => {
    const ids = KUNDALI_TOOL_GROUPS.flatMap(g => g.tools.map(t => t.id));
    expect(new Set(ids).size).toBe(ids.length);
    for (const s of ALL_SECTIONS) expect(ids).toContain(s);
    expect(ids).toContain('chart3d');
    expect(ids).toContain('print');
    expect(ids).toContain('share');
    expect(KUNDALI_TOOL_GROUPS.length).toBe(5);
    for (const g of KUNDALI_TOOL_GROUPS) {
      for (const l of [g.title, ...g.tools.map(t => t.label)]) {
        expect(l.or.trim()).not.toBe('');
        expect(l.hi.trim()).not.toBe('');
        expect(l.en.trim()).not.toBe('');
        // Odia and Hindi labels must not fall back to English words.
        expect(/[A-Za-z]{3,}/.test(l.or.replace(/PDF|WhatsApp|KP|3D/g, ''))).toBe(false);
        expect(/[A-Za-z]{3,}/.test(l.hi.replace(/PDF|WhatsApp|KP|3D/g, ''))).toBe(false);
      }
    }
    // Actions (print, share, save) are not screens of their own.
    const screens = KUNDALI_SCREEN_TOOLS.map(t => t.id);
    expect(screens).not.toContain('print');
    expect(screens).not.toContain('share');
    expect(screens).not.toContain('save');
    expect(findKundaliTool('dashas')?.id).toBe('dashas');
    expect(kundaliToolTone('remedies')).toBe('bad');
  });

  it('shows a welcome card to a new user and the tool grid once details exist', () => {
    for (const language of ['or', 'hi', 'en'] as const) {
      const base = {
        language,
        nativeName: 'Test',
        birthLine: '1 Jan 2000',
        rashiSign: 'Mesha',
        rashiLabel: 'Mesha',
        isSampleActive: false,
        onEdit: () => {},
        onLoadSample: () => {},
        onResetToMine: () => {},
        onOpenTool: () => {},
        onSave: () => {},
        chartSlot: <div data-testid="chart-slot" />,
        milanSlot: <div data-testid="milan-slot" />,
      };
      const fresh = renderToStaticMarkup(<JatakaPhoneHome {...base} hasDetails={false} />);
      expect(fresh).toContain('data-testid="jataka-phone-welcome"');
      expect(fresh).toContain('data-testid="jataka-phone-start-btn"');
      expect(fresh).toContain('data-testid="jataka-phone-sample-btn"');
      expect(fresh).not.toContain('data-testid="kundali-tool-grid"');
      expect(fresh).not.toContain('data-testid="chart-slot"');

      const filled = renderToStaticMarkup(<JatakaPhoneHome {...base} hasDetails />);
      expect(filled).toContain('data-testid="jataka-mobile-profile-pill"');
      expect(filled).toContain('data-testid="kundali-tool-grid"');
      expect(filled).toContain('data-testid="kundali-tool-save"');
      expect(filled).toContain('data-testid="chart-slot"');
      for (const g of KUNDALI_TOOL_GROUPS) {
        expect(filled).toContain(`data-testid="kundali-tool-group-${g.id}"`);
        for (const t of g.tools) expect(filled).toContain(`data-testid="kundali-tool-${t.id}"`);
      }
      // Redesigned UI: theme tokens only, rem font sizes.
      expect(filled).not.toMatch(/text-\[\d+px\]/);
      expect(filled).not.toMatch(/bg-slate-9|bg-cosmic-9/);
    }
  });

  it('remembers the last Kundali on the phone and opens it again', () => {
    expect(loadLastKundali()).toBeNull();
    saveLastKundali({
      nativeName: 'Asha',
      dob: '1990-05-17',
      tob: '07:45',
      gender: 'female',
      locId: 'bhubaneswar',
      locName: 'Bhubaneswar',
      lat: 20.2961,
      lon: 85.8245,
      tz: 5.5,
    });
    const back = loadLastKundali();
    expect(back?.nativeName).toBe('Asha');
    expect(back?.dob).toBe('1990-05-17');
    expect(back?.savedAt).not.toBe('');

    localStorage.setItem('divyajyoti_lang', 'hi');
    const html = renderToStaticMarkup(
      <I18nProvider>
        <KundaliRenderer />
      </I18nProvider>
    );
    expect(html).toContain('data-testid="kundali-tool-grid"');
    expect(html).not.toContain('data-testid="jataka-phone-welcome"');

    localStorage.setItem(LAST_KUNDALI_KEY, '{"dob":"bad"}');
    expect(loadLastKundali()).toBeNull();
    clearLastKundali();
    expect(localStorage.getItem(LAST_KUNDALI_KEY)).toBeNull();
  });
});
