import React from 'react';
import { beforeEach, describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { I18nProvider } from '../localization/i18n';
import {
  JatakaPhoneHome,
  KUNDALI_ACTIONS,
  KUNDALI_HUBS,
  KUNDALI_SCREEN_TOOLS,
  findKundaliHub,
  findKundaliTool,
  kundaliToolTone,
  phoneScreenFor,
  granthChapterFor,
} from '../components/jataka/JatakaPhoneHome';
import { JatakaInputForm } from '../components/jataka/JatakaInputForm';
import { LocationSearchBox } from '../components/jataka/LocationSearchBox';
import { KundaliRenderer } from '../components/jataka/KundaliRenderer';
import { GRANTH_CHAPTERS, PhalGranthBook, buildGranthItems } from '../components/jataka/PhalGranthBook';
import { GrahaMaitriView } from '../components/jataka/GrahaMaitriView';
import { buildMaitriTable, panchadhaRelation, temporaryRelation, naturalRelation, MAITRI_PLANETS } from '../core/jataka/grahaMaitri';
import { calculateBirthChart } from '../core/jataka/kundali_engine';
import type { PlanetName } from '../types/jataka';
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

  it('puts every section inside one of six options, each once, with labels in all three languages', () => {
    const ids = KUNDALI_HUBS.flatMap(g => g.tools.map(t => t.id));
    expect(new Set(ids).size).toBe(ids.length);
    // Life predictions are read in the book of readings on a phone
    for (const s of ALL_SECTIONS) expect(ids).toContain(phoneScreenFor(s as never));
    expect(phoneScreenFor('predictions')).toBe('granth');
    expect(ids).not.toContain('predictions');
    for (const extra of ['granth', 'maitri']) expect(ids).toContain(extra);
    // Nothing is shown twice: readings live in the book, graphs and 3D in their own tool
    for (const moved of ['lifeDomains', 'bhavas', 'yogas', 'nadi', 'charts', 'chart3d']) expect(ids).not.toContain(moved);
    expect(phoneScreenFor('yogas')).toBe('granth');
    expect(granthChapterFor('yogas')).toBe('dosha');
    expect(granthChapterFor('bhavas')).toBe('bhava');
    expect(granthChapterFor('lifeDomains')).toBe('kshetra');
    expect(granthChapterFor('dashas')).toBeUndefined();
    expect(phoneScreenFor('charts')).toBe('shadbala');
    expect(phoneScreenFor('chart3d')).toBe('chart');
    expect(KUNDALI_HUBS.length).toBe(6);
    expect(KUNDALI_ACTIONS.map(a => a.id)).toEqual(['print', 'share']);
    for (const g of KUNDALI_HUBS) {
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
    expect(findKundaliHub('kp')?.id).toBe('chakra');
    expect(findKundaliHub('granth')?.id).toBe('phal');
    expect(kundaliToolTone('remedies')).toBe('bad');
  });

  it('shows a welcome card to a new user and six options once details exist', () => {
    for (const language of ['or', 'hi', 'en'] as const) {
      const base = {
        language,
        nativeName: 'Test',
        birthLine: '1 Jan 2000',
        chartData: calculateBirthChart('Test', new Date('2000-01-01T06:30:00Z'), 20.27, 85.84, 'Bhubaneswar', 'male', 5.5),
        isSampleActive: false,
        onEdit: () => {},
        onLoadSample: () => {},
        onResetToMine: () => {},
        onOpenTool: () => {},
        onOpenHub: () => {},
        onOpenMilan: () => {},
        onSave: () => {},
        chartSlot: <div data-testid="chart-slot" />,
        milanSlot: <div data-testid="milan-slot" />,
        hubFacts: { dasha: 'Guru / Shani' },
      };
      const fresh = renderToStaticMarkup(<JatakaPhoneHome {...base} hasDetails={false} />);
      expect(fresh).toContain('data-testid="jataka-phone-welcome"');
      expect(fresh).toContain('data-testid="jataka-phone-start-btn"');
      expect(fresh).toContain('data-testid="jataka-phone-sample-btn"');
      expect(fresh).toContain('data-testid="milan-slot"');
      expect(fresh).not.toContain('data-testid="kundali-hub-grid"');
      expect(fresh).not.toContain('data-testid="chart-slot"');

      // the chart with all its styles is one tap away ("All charts") in the looks that draw their own first
      const filled = renderToStaticMarkup(<I18nProvider><JatakaPhoneHome {...base} hasDetails /></I18nProvider>);
      expect(filled).toContain('data-testid="jataka-mobile-profile-pill"');
      expect(filled).toContain('data-testid="kundali-hub-grid"');
      expect(filled).toContain('data-testid="kundali-tool-save"');
      expect(filled).toContain('data-testid="kundali-look-hero"');
      expect(filled).toContain('data-testid="kundali-milan-btn"');
      expect(filled).toContain('data-testid="kundali-hub-fact-dasha"');
      for (const g of KUNDALI_HUBS) expect(filled).toContain(`data-testid="kundali-hub-${g.id}"`);
      for (const a of KUNDALI_ACTIONS) expect(filled).toContain(`data-testid="kundali-tool-${a.id}"`);
      // The home is no tile wall any more: tools are inside the options
      expect(filled).not.toContain('data-testid="kundali-tool-dashas"');
      // Redesigned UI: theme tokens only, rem font sizes.
      expect(filled).not.toMatch(/text-\[\d+px\]/);
      expect(filled).not.toMatch(/bg-slate-9|bg-cosmic-9/);
    }
  });

  it('works out the planet friendship by the classical rules', () => {
    // Temporary friends: 2nd, 3rd, 4th, 10th, 11th, 12th sign from the planet
    expect([1, 2, 3, 9, 10, 11].map(s => temporaryRelation(0, s))).toEqual(Array(6).fill('friend'));
    expect([0, 4, 5, 6, 7, 8].map(s => temporaryRelation(0, s))).toEqual(Array(6).fill('enemy'));
    expect(temporaryRelation(11, 0)).toBe('friend'); // Meena -> Mesha is the 2nd
    expect(panchadhaRelation('friend', 'friend')).toBe('adhiMitra');
    expect(panchadhaRelation('friend', 'enemy')).toBe('sama');
    expect(panchadhaRelation('neutral', 'friend')).toBe('mitra');
    expect(panchadhaRelation('neutral', 'enemy')).toBe('shatru');
    expect(panchadhaRelation('enemy', 'friend')).toBe('sama');
    expect(panchadhaRelation('enemy', 'enemy')).toBe('adhiShatru');
    expect(naturalRelation('Surya', 'Guru')).toBe('friend');
    expect(naturalRelation('Surya', 'Shani')).toBe('enemy');
    expect(naturalRelation('Chandra', 'Shani')).toBe('neutral');
    const signOf = Object.fromEntries(MAITRI_PLANETS.map(p => [p, 0])) as Record<PlanetName, number>;
    const table = buildMaitriTable(signOf);
    expect(table).toHaveLength(7);
    for (const row of table) {
      expect(row.cells).toHaveLength(6);
      // All in one sign: every temporary relation is enmity
      for (const c of row.cells) expect(c.temporary).toBe('enemy');
    }
  });

  it('builds the book of readings only from the chart, in all three languages', () => {
    const chart = calculateBirthChart('Asha', new Date('1990-05-17T07:45:00+05:30'), 20.2961, 85.8245, 'Bhubaneswar', 'female', 5.5);
    for (const language of ['or', 'hi', 'en'] as const) {
      const items = buildGranthItems(chart, language, { tRashi: s => s, tGraha: s => s, tNakshatra: s => s, formatNumber: n => String(n), padaLabel: 'pada' }, 'line');
      const groups = new Set(items.map(i => i.group));
      for (const g of ['parichay', 'kshetra', 'bhava', 'dosha']) expect(groups.has(g)).toBe(true);
      for (const g of groups) expect(GRANTH_CHAPTERS).toContain(g);
      expect(items.filter(i => i.group === 'bhava')).toHaveLength(12);
      expect(new Set(items.map(i => i.key)).size).toBe(items.length);
    }
    localStorage.setItem('divyajyoti_lang', 'hi');
    const html = renderToStaticMarkup(
      <I18nProvider>
        <PhalGranthBook chartData={chart} birthLine="17 मई 1990" />
        <GrahaMaitriView chartData={chart} />
      </I18nProvider>
    );
    expect(html).toContain('data-testid="kundali-granth"');
    // the page writes the numbers in the digits of the language
    const hiDigits = (t: string) => t.replace(/\d/g, d => '०१२३४५६७८९'[Number(d)]);
    expect(html).toContain(hiDigits(chart.lifeDomains.domains[0].analysis.hi));
    expect(html).toContain(hiDigits(chart.bhavaAnalysis.bhavas[0].detailedPrediction.hi));
    expect(html).toContain('data-testid="graha-maitri"');
    for (const p of MAITRI_PLANETS) expect(html).toContain(`data-testid="graha-maitri-row-${p}"`);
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
    expect(html).toContain('data-testid="kundali-hub-grid"');
    expect(html).not.toContain('data-testid="jataka-phone-welcome"');

    localStorage.setItem(LAST_KUNDALI_KEY, '{"dob":"bad"}');
    expect(loadLastKundali()).toBeNull();
    clearLastKundali();
    expect(localStorage.getItem(LAST_KUNDALI_KEY)).toBeNull();
  });
});

describe('Kundali colours follow the app theme', () => {
  it('the 2D charts and the WhatsApp card sheet use only theme colours', async () => {
    const fs = await import('node:fs');
    const fixed = /\b(?:text|bg|border|from|to|via|stroke|fill)-(?:cosmic|slate|amber|emerald|gray|zinc)-?[a-z0-9/]*|#[0-9a-fA-F]{6}\b/g;
    const charts = fs.readFileSync('src/components/jataka/KundaliCharts.tsx', 'utf8');
    expect(charts.match(fixed) ?? []).toEqual([]);
    const card = fs.readFileSync('src/components/jataka/ViralKundaliCardModal.tsx', 'utf8');
    const sheet = card.slice(card.indexOf('return createPortal('));
    expect(sheet.match(fixed) ?? []).toEqual([]);
  });

  it('asks a new user for date, time and place on a clean form, with nothing filled in for them', () => {
    const place = {
      id: 'in_puri',
      name: { or: 'ପୁରୀ', hi: 'पुरी', en: 'Puri' },
      state: { or: 'ଓଡ଼ିଶା', hi: 'ओडिशा', en: 'Odisha' },
      latitude: 19.81,
      longitude: 85.83,
      timezone: 5.5,
    };
    const props = {
      nativeName: '',
      setNativeName: () => {},
      gender: 'male' as const,
      setGender: () => {},
      birthDateStr: '2026-12-15',
      setBirthDateStr: () => {},
      birthTimeStr: '06:30:00',
      setBirthTimeStr: () => {},
      selectedLocation: place,
      onSelectLocation: () => {},
      chartStyle: 'north' as const,
      setChartStyle: () => {},
      divisionalChart: 'D1' as const,
      setDivisionalChart: () => {},
      ascSign: 'Mesha',
      ascDegree: 10,
      sheetMode: true,
    };
    for (const lang of ['or', 'hi', 'en']) {
      localStorage.setItem('divyajyoti_lang', lang);
      const fresh = renderToStaticMarkup(
        <I18nProvider>
          <JatakaInputForm {...props} missing={{ date: true, time: true, place: true }} />
        </I18nProvider>
      );
      expect(fresh).toContain('data-testid="jataka-form-intro"');
      // Today's date and 06:30 are not offered as a birth date and time
      expect(fresh).not.toContain('value="2026-12-15"');
      expect(fresh).toMatch(/data-testid="jataka-birth-hour-select"[^>]*>(?:<option[^>]*value=""[^>]*disabled)/);
      expect(fresh).toContain('data-testid="locbox-unconfirmed"');
      expect(fresh).toContain('data-testid="jataka-time-unknown-btn"');
      // Sums that need the date, time and place wait for them
      expect(fresh).not.toMatch(/Prahar|प्रहर|ପ୍ରହର/);

      const filled = renderToStaticMarkup(
        <I18nProvider>
          <JatakaInputForm {...props} />
        </I18nProvider>
      );
      expect(filled).toContain('value="2026-12-15"');
      expect(filled).not.toContain('data-testid="jataka-form-intro"');
      expect(filled).not.toContain('data-testid="locbox-unconfirmed"');
    }
    // The place box on its own: no hint when the place is already chosen
    const box = renderToStaticMarkup(
      <I18nProvider>
        <LocationSearchBox selectedLocation={place} onSelectLocation={() => {}} embedded />
      </I18nProvider>
    );
    expect(box).toContain('data-testid="locbox-selected-summary"');
    expect(box).not.toContain('data-testid="locbox-unconfirmed"');
  });
});
