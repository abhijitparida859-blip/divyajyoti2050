import React from 'react';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { buildJapaHistory, buildJapaMonths, longestJapaStreak } from '../core/japa/japaHistory';
import { JapaHistoryCard } from '../components/mala/JapaHistoryCard';
import { MALA_HUBS, MALA_SCREEN_TOOLS, MalaPhoneHome, hubOfMalaTool } from '../components/mala/MalaPhoneHome';
import { I18nProvider } from '../localization/i18n';
import { AnushthanaPanel } from '../components/mala/AnushthanaPanel';
import { VEDIC_MALA_SKINS } from '../core/japa/vedicMalaSkins';

const read = (p: string) => readFileSync(resolve(__dirname, '..', p), 'utf8').replace(/\r\n/g, '\n');
const fmt = (n: number | string) => String(n);
const REF = new Date(2026, 11, 16, 10, 0);

describe('Mala phone redesign (Dec 2026)', () => {
  it('japa history is a plain sum of the real day counts', () => {
    const h = { '2026-12-16': 108, '2026-12-15': 216, '2026-12-10': 54, '2026-11-20': 1008, '2026-10-02': 30 };
    const s = buildJapaHistory(h, 30, REF);
    expect(s.days).toHaveLength(30);
    expect(s.days[29].key).toBe('2026-12-16');
    expect(s.total).toBe(108 + 216 + 54 + 1008);
    expect(s.activeDays).toBe(4);
    expect(s.best?.key).toBe('2026-11-20');
    expect(s.thisWeek).toBe(108 + 216 + 54);
    expect(s.lastWeek).toBe(0);
    const months = buildJapaMonths(h, 12, REF);
    expect(months).toHaveLength(12);
    expect(months[11]).toMatchObject({ key: '2026-12', count: 378, activeDays: 3 });
    expect(months[10]).toMatchObject({ key: '2026-11', count: 1008, activeDays: 1 });
    expect(months[9]).toMatchObject({ key: '2026-10', count: 30 });
    expect(longestJapaStreak(h)).toBe(2);
    expect(buildJapaHistory({}, 30, REF).total).toBe(0);
  });

  it('history card shows an empty state with no japa, and bars with japa', () => {
    const empty = renderToStaticMarkup(
      <JapaHistoryCard language="hi" formatNumber={fmt} history={{}} streakDays={0} lifetime={0} malas={0} today={REF} />,
    );
    expect(empty).toContain('japa-history-empty');
    expect(empty).not.toContain('japa-history-bars');
    const full = renderToStaticMarkup(
      <JapaHistoryCard language="en" formatNumber={fmt} history={{ '2026-12-16': 108 }} streakDays={1} lifetime={108} malas={1} today={REF} />,
    );
    expect(full).toContain('japa-history-bars');
    for (const id of ['lifetime', 'streak', 'week', 'best']) expect(full).toContain(`japa-history-stat-${id}`);
  });

  it('every tool lives in exactly one option card', () => {
    const all = MALA_HUBS.flatMap(h => h.tools.map(t => t.id));
    expect(new Set(all).size).toBe(all.length);
    expect([...all].sort()).toEqual(MALA_SCREEN_TOOLS.map(t => t.id).sort());
    expect(MALA_HUBS.map(h => h.id)).toEqual(['mantra', 'path', 'sankalp', 'anushthan', 'itihas', 'dhvani']);
    for (const t of all) expect(hubOfMalaTool(t)?.tools.some(x => x.id === t)).toBe(true);
    for (const h of MALA_HUBS) for (const t of h.tools) for (const k of ['or', 'hi', 'en'] as const) expect(t.label[k]).toBeTruthy();
  });

  it('phone home draws the counter, six option cards and the quick row in 3 languages', () => {
    for (const language of ['or', 'hi', 'en'] as const) {
      const html = renderToStaticMarkup(
        <MalaPhoneHome
          language={language}
          hero={<div data-testid="hero-slot" />}
          hubFacts={{ mantra: 'A', path: 'B', sankalp: 'C', anushthan: 'D', itihas: 'E', dhvani: 'F' }}
          onOpenHub={() => {}}
          onCard={() => {}}
          onCertificate={() => {}}
        />,
      );
      expect(html).toContain('mala-phone-home');
      expect(html).toContain('hero-slot');
      for (const h of MALA_HUBS) {
        expect(html).toContain(`mala-hub-${h.id}`);
        expect(html).toContain(`mala-hub-fact-${h.id}`);
      }
      expect(html).toContain('mala-quick-card');
      expect(html).toContain('mala-quick-cert');
    }
  });

  it('vow and own-mantra tools render alone, and the muhurta link goes to the Calendar', () => {
    const base = {
      activeMantraId: 'deity-mahamrityunjaya',
      activeMantraName: 'x',
      vows: [],
      customMantras: [],
      streakDays: 0,
      onStartVow: () => {},
      onDeleteVow: () => {},
      onSelectMantra: () => {},
      onAddCustomMantra: () => {},
      onDeleteCustomMantra: () => {},
      onOpenCertificate: () => {},
    };
    const vows = renderToStaticMarkup(<I18nProvider><AnushthanaPanel {...base} part="vows" /></I18nProvider>);
    expect(vows).toContain('japa-vows-empty');
    expect(vows).not.toContain('save-custom-mantra-btn');
    const own = renderToStaticMarkup(<I18nProvider><AnushthanaPanel {...base} part="own" /></I18nProvider>);
    expect(own).toContain('save-custom-mantra-btn');
    expect(own).not.toContain('japa-vows-empty');
    const src = read('components/mala/AnushthanaPanel.tsx');
    expect(src).toContain("requestCalendarScreen('muhurta')");
    expect(src).not.toMatch(/hash\s*=\s*['"]#?todo/);
  });

  it('no Hz / copyright claims, no Unicode 14 emoji, no made-up sankalpa name', () => {
    for (const p of [
      'components/mala/DigitalMala108.tsx',
      'components/mala/AnushthanaPanel.tsx',
      'components/mala/MalaPhoneHome.tsx',
      'components/mala/JapaHistoryCard.tsx',
      'core/japa/vedicMalaSkins.ts',
    ]) {
      const s = read(p);
      expect(s, p).not.toMatch(/\d\s?Hz/);
      expect(s, p).not.toMatch(/Copyright-Safe/i);
      expect(s, p).not.toContain('\u{1FAB7}');
      expect(s, p).not.toContain('\u{1FA90}');
    }
    const mala = read('components/mala/DigitalMala108.tsx');
    expect(mala).toContain('mala-sankalpa-amuka-note');
    expect(mala).not.toMatch(/useState\(['"]Devotee['"]\)/);
    for (const skin of VEDIC_MALA_SKINS) expect(skin.emoji).not.toBe('\u{1FAB7}');
  });

  it('Mala is a redesigned page and its windows sit above the tool screen', () => {
    expect(read('App.tsx')).toMatch(/REDESIGNED_TABS[^\n]*'mala'/);
    expect(read('components/mala/MantraAudioCutterModal.tsx')).toContain('zIndex: 10045');
    expect(read('components/mala/ViralJapaCardModal.tsx')).toContain('zIndex: 10040');
  });

  it('the counter card never makes a phone GPU repaint a filtered ring (blank screen loop)', () => {
    const src = read('components/mala/DigitalMala108.tsx');
    const ring = src.slice(src.indexOf('const secRing'), src.indexOf('Central Tactile Orb Button'));
    expect(ring).not.toMatch(/blur-(sm|md|lg|xl|2xl|3xl)|drop-shadow-\[/);
    expect(ring).toContain('mala-ring-glow');
    expect(ring).toContain('mala-ring-shadow');
    // The phone page draws its looks from ready pictures: no moving gloss, blur or filter over them
    expect(src).toMatch(/data-testid="mala-phone-hero" className="dj-mala-hero relative/);
    expect(src).not.toMatch(/mala-hub-chips[^\n]*backdrop-blur/);
    expect(read('index.css')).toMatch(/\.dj-gloss\.dj-gloss-still \{\s*animation: none;/);
  });
});
