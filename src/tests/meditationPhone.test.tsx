import React from 'react';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { I18nProvider } from '../localization/i18n';
import { CalmStudio, OWN_BREATH_LIMITS, buildOwnBreathProgram, clampOwnBreath } from '../components/meditation/CalmStudio';
import { DhyanaHistoryCard } from '../components/meditation/DhyanaHistoryCard';
import {
  MEDITATION_HUBS,
  MEDITATION_SCREEN_TOOLS,
  MeditationPhoneHome,
  hubOfMeditationTool,
} from '../components/meditation/MeditationPhoneHome';
import { buildDhyanaHistory, buildDhyanaMonths, dhyanaMinutes, longestDhyanaStreak } from '../core/meditation/dhyanaHistory';
import { totalProgramSeconds, SOUND_PROGRAMS } from '../core/meditation/sadhanaCatalog2';
import { GRAHA_SOUND_PRESETS, AMBIENT_LAYERS, computeKundaliDhyanaMatch } from '../core/meditation/dhyanaCatalogPro';
import { ALL_30_ODISHA_DISTRICTS } from '../core/geo/mobileLocationService';

const read = (p: string) => readFileSync(resolve(__dirname, '..', p), 'utf8').replace(/\r\n/g, '\n');
const fmt = (n: number | string) => String(n);
const REF = new Date(2026, 11, 16, 10, 0);
const g = globalThis as unknown as { window?: unknown; localStorage?: unknown };
const savedWindow = g.window;
const savedStorage = g.localStorage;

const useLang = (lang: 'or' | 'hi' | 'en', extra: Record<string, string> = {}) => {
  const store: Record<string, string> = { divyajyoti_lang: lang, ...extra };
  g.localStorage = {
    getItem: (k: string) => (k in store ? store[k] : null),
    setItem: (k: string, v: string) => { store[k] = v; },
    removeItem: (k: string) => { delete store[k]; },
    clear: () => {},
  };
};
/** A phone-sized window for the server render, so CalmStudio takes its phone layout. */
const usePhoneWindow = () => {
  g.window = {
    matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
    addEventListener() {},
    removeEventListener() {},
    location: { hash: '#meditation' },
    history: { state: null },
  };
};

afterEach(() => {
  if (savedWindow === undefined) delete g.window;
  else g.window = savedWindow;
  if (savedStorage === undefined) delete g.localStorage;
  else g.localStorage = savedStorage;
});

describe('Meditation phone redesign (Dec 2026)', () => {
  it('history is a plain sum of the real seconds per day', () => {
    const days = { '2026-12-16': 600, '2026-12-15': 300, '2026-12-01': 1200, '2026-11-05': 90, bad: 50, '2026-12-14': -5 };
    const s = buildDhyanaHistory(days, 30, REF);
    expect(s.days).toHaveLength(30);
    expect(s.total).toBe(600 + 300 + 1200);
    expect(s.activeDays).toBe(3);
    expect(s.thisWeek).toBe(900);
    const months = buildDhyanaMonths(days, 12, REF);
    expect(months[11]).toMatchObject({ key: '2026-12', count: 2100, activeDays: 3 });
    expect(months[10]).toMatchObject({ key: '2026-11', count: 90 });
    expect(longestDhyanaStreak(days)).toBe(2);
    expect(dhyanaMinutes(0)).toBe(0);
    expect(dhyanaMinutes(30)).toBe(1);
    expect(dhyanaMinutes(600)).toBe(10);
  });

  it('history card: empty state, then minutes and bars', () => {
    const empty = renderToStaticMarkup(<DhyanaHistoryCard language="hi" formatNumber={fmt} history={{}} streakDays={0} sessions={0} today={REF} />);
    expect(empty).toContain('dhyana-history-empty');
    const full = renderToStaticMarkup(<DhyanaHistoryCard language="en" formatNumber={fmt} history={{ '2026-12-16': 600 }} streakDays={1} sessions={2} today={REF} />);
    expect(full).toContain('dhyana-history-bars');
    expect(full).toContain('10 min');
    for (const id of ['lifetime', 'streak', 'week', 'best']) expect(full).toContain(`dhyana-history-stat-${id}`);
  });

  it('own breath pattern stays inside safe limits and runs on the same engine', () => {
    const o = clampOwnBreath({ inhale: 99, hold: -3, exhale: 1, holdEmpty: 4, rounds: 0 });
    expect(o).toEqual({ inhale: OWN_BREATH_LIMITS.inhale[1], hold: 0, exhale: OWN_BREATH_LIMITS.exhale[0], holdEmpty: 4, rounds: 1 });
    const p = buildOwnBreathProgram({ inhale: 4, hold: 0, exhale: 6, holdEmpty: 2, rounds: 5 });
    expect(p.phases.map(x => x.kind)).toEqual(['inhale', 'exhale', 'holdEmpty']);
    expect(totalProgramSeconds(p)).toBe((4 + 6 + 2) * 5);
    expect(p.goal.hi).toContain('४-०-६-२');
    expect(p.goal.or).toContain('୪-୦-୬-୨');
  });

  it('every tool lives in exactly one option card, in 3 languages', () => {
    const all = MEDITATION_HUBS.flatMap(h => h.tools.map(t => t.id));
    expect(new Set(all).size).toBe(all.length);
    expect(all).toEqual(MEDITATION_SCREEN_TOOLS.map(t => t.id));
    expect(MEDITATION_HUBS.map(h => h.id)).toEqual(['shvas', 'dhyan', 'drishti', 'aaj', 'naad', 'yatra']);
    for (const t of all) expect(hubOfMeditationTool(t)?.tools.some(x => x.id === t)).toBe(true);
    for (const h of MEDITATION_HUBS) for (const k of ['or', 'hi', 'en'] as const) {
      expect(h.title[k]).toBeTruthy();
      for (const t of h.tools) expect(t.label[k]).toBeTruthy();
    }
    const html = renderToStaticMarkup(
      <MeditationPhoneHome language="or" hero={<div data-testid="hero-slot" />} hubFacts={{ shvas: 'A', yatra: 'B' }} onOpenHub={() => {}} onCard={() => {}} onCertificate={() => {}} />,
    );
    for (const h of MEDITATION_HUBS) expect(html).toContain(`dhyana-hub-${h.id}`);
    expect(html).toContain('dhyana-hub-fact-shvas');
    expect(html).toContain('dhyana-quick-card');
    expect(html).toContain('dhyana-quick-cert');
    expect(html).not.toMatch(/[ऀ-ॣ०-ॿ]/);
  });

  it('phone page: orb hero, six option cards, no city picker, no streak-rescue ad', () => {
    for (const lang of ['or', 'hi', 'en'] as const) {
      useLang(lang);
      usePhoneWindow();
      const html = renderToStaticMarkup(<I18nProvider><CalmStudio /></I18nProvider>);
      expect(html).toContain('dhyana-phone-hero');
      expect(html).toContain('dhyana-orb-card');
      expect(html).toContain('dhyana-hero-stats');
      expect(html).toContain('dhyana-hub-grid');
      for (const h of MEDITATION_HUBS) expect(html).toContain(`dhyana-hub-fact-${h.id}`);
      expect(html).not.toContain('dhyana-city-picker-btn');
      expect(html).not.toContain('dhyana-tones');
      expect(html).not.toMatch(/\d\s?Hz/);
      if (lang === 'or') expect(html).not.toMatch(/[ऀ-ॣ०-ॿ]/);
      if (lang === 'hi') expect(html).not.toMatch(/[଀-୿]/);
    }
  });

  it('graha meditation follows the last Kundali when nothing is saved in the vault', () => {
    const last = { nativeName: 'Asha', dob: '1990-01-15', tob: '06:30', gender: 'female', locId: 'x', locName: 'Puri', lat: 19.81, lon: 85.83, tz: 5.5, savedAt: '2026-12-01' };
    const m = computeKundaliDhyanaMatch({ id: 'last-kundali', ...last, gender: 'female', createdAt: last.savedAt, updatedAt: last.savedAt }, ALL_30_ODISHA_DISTRICTS[0], 'Chandra');
    expect(m.source).toBe('vault_chart');
    expect(m.nativeName).toBe('Asha');
    expect(read('components/meditation/CalmStudio.tsx')).toContain('loadLastKundali()');
  });

  it('no pitch numbers, healing claims, in-page city picker or rescue ad anywhere on the page', () => {
    const page = read('components/meditation/CalmStudio.tsx');
    expect(page).not.toContain('AllIndiaLocationPickerModal');
    expect(page).not.toContain('dhyana_streak_rescue');
    expect(page).not.toMatch(/Proven Benefits|Now Resonating|Headphones Recommended|Cosmic Octave|Schumann/);
    for (const p of [
      'components/meditation/CalmStudio.tsx',
      'components/meditation/MeditationPhoneHome.tsx',
      'components/meditation/DhyanaHistoryCard.tsx',
      'components/meditation/ViralDhyanaCardModal.tsx',
      'components/meditation/DhyanaCertificateModal.tsx',
    ]) {
      const s = read(p);
      expect(s, p).not.toMatch(/\d\s?Hz/);
      // The certificate is a fixed-size A4 sheet (PDF), so only screen parts need rem sizes.
      if (!p.includes('Certificate')) expect(s, p).not.toMatch(/text-\[(9|10)px\]/);
      expect(s, p).not.toContain('\u{1FAB7}');
    }
    for (const sp of SOUND_PROGRAMS) for (const k of ['or', 'hi', 'en'] as const) {
      const t = `${sp.name[k]} ${sp.desc[k]} ${sp.benefit?.[k] ?? ''}`;
      expect(t, sp.id).not.toMatch(/Hz|Solfeggio|Schumann|heal|DNA|miracle/i);
    }
    for (const gp of GRAHA_SOUND_PRESETS) expect(`${gp.chakra.en} ${gp.benefit.en}`).not.toMatch(/Hz|heal|octave/i);
    for (const a of AMBIENT_LAYERS) expect(a.desc.en).not.toMatch(/\d\s?Hz/);
  });

  it('Meditation is a redesigned page and its windows sit above the tool screen', () => {
    expect(read('App.tsx')).toMatch(/REDESIGNED_TABS[^\n]*'meditation'/);
    const card = read('components/meditation/ViralDhyanaCardModal.tsx');
    expect(card).toContain('zIndex: 10040');
    expect(card).toContain("useBackToClose(open, 'dhyana-share-card'");
    expect(read('components/meditation/DhyanaCertificateModal.tsx')).toContain('BookScreen');
  });
  it('the breath orb card never makes a phone GPU repaint a moving shine over the 3D canvas', () => {
    const s = read('components/meditation/CalmStudio.tsx');
    expect(s).toContain("const stillCard = `${card} dj-gloss-still`");
    expect(s).toMatch(/data-testid="dhyana-orb-card" className=\{`\$\{stillCard\}/);
    for (const p of ['components/meditation/CalmStudio.tsx', 'components/meditation/MeditationPhoneHome.tsx', 'components/meditation/ViralDhyanaCardModal.tsx']) {
      expect(read(p), p).not.toMatch(/backdrop-blur/);
    }
  });
});
