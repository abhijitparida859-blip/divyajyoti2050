import { describe, expect, it, beforeEach } from 'vitest';
import React from 'react';
import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { I18nProvider } from '../localization/i18n';
import { dayLabel } from '../core/ui/dayLabel';
import { computeCurrentHoraSignal } from '../core/japa/mantra_recommender';
import { ANUSHTHANA_TEMPLATES, isVowDone, vowTemplate, vowTitle, type AnushthanaVow } from '../core/japa/anushthanaEngine';
import { GRAHA_SOUND_PRESETS } from '../core/meditation/dhyanaCatalogPro';
import { CalmStudio } from '../components/meditation/CalmStudio';

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

beforeEach(() => {
  const m = new Map<string, string>();
  (globalThis as { localStorage?: unknown }).localStorage = {
    getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, String(v)),
    removeItem: (k: string) => void m.delete(k), clear: () => m.clear(), key: () => null, length: 0,
  };
});

describe('Jap Mala and Dhyan audit (CLOUD_KAAM part 6)', () => {
  it('a day is written as people write it, in three languages', () => {
    expect(dayLabel('2026-12-26', 'hi')).toBe('26 दिसंबर 2026');
    expect(dayLabel('2026-01-05', 'or')).toBe('5 ଜାନୁଆରୀ 2026');
    expect(dayLabel('2026-08-05', 'en')).toBe('5 August 2026');
    expect(dayLabel('x', 'en')).toBe('x');
    for (const f of ['components/mala/ViralJapaCardModal.tsx', 'components/mala/JapaCertificateModal.tsx', 'components/meditation/ViralDhyanaCardModal.tsx', 'components/meditation/DhyanaCertificateModal.tsx'])
      expect(read(f), f).toContain('dayLabel(dateLabel, language)');
  });

  it('the weekday of the Hora goes from sunrise to sunrise', () => {
    // Saturday 26 Dec 2026, 03:00 at Puri: still Friday's night
    const night = computeCurrentHoraSignal(new Date(2026, 11, 26, 3, 0), 19.8135, 85.8312);
    const day = computeCurrentHoraSignal(new Date(2026, 11, 26, 10, 4), 19.8135, 85.8312);
    expect(night.weekdayIdx).toBe(5);
    expect(day.weekdayIdx).toBe(6);
  });

  it('vows: every template has a title in three languages and is done only at its full count', () => {
    for (const t of ANUSHTHANA_TEMPLATES) {
      const vow: AnushthanaVow = {
        id: `vow_${t.id}_1`, title: 'x', mantraId: 'suktam-mrityunjaya', mantraName: 'x', kind: t.kind, targetDays: t.days,
        targetChants: t.chants, completedChants: t.chants - 1, startDateKey: '2026-12-26', daysLogged: [],
      };
      expect(vowTemplate(vow)?.id).toBe(t.id);
      expect(isVowDone(vow)).toBe(false);
      expect(isVowDone({ ...vow, completedChants: t.chants })).toBe(true);
      for (const l of ['or', 'hi', 'en'] as const) expect(vowTitle(vow, l)).toContain(t.title[l]);
    }
  });

  it('own voice: the microphone is let go when the window closes, a recording knows its length, no advice to copy from YouTube', () => {
    const src = read('components/mala/MantraAudioCutterModal.tsx');
    expect(src).toContain('addWebmDuration');
    expect(src).toMatch(/useEffect\(\(\) => \(\) => \{\s*letMicGo\(\);/);
    expect(src).not.toMatch(/youtube|यूट्यूब/i);
    const page = read('components/mala/DigitalMala108.tsx');
    expect(page).toContain('advanceRef.current()');
    expect(readFileSync(new URL('../../setup_android.cjs', import.meta.url), 'utf8')).toContain('android.permission.MODIFY_AUDIO_SETTINGS');
  });

  it('share cards go through the phone, not through a browser download', () => {
    for (const f of ['components/mala/ViralJapaCardModal.tsx', 'components/meditation/ViralDhyanaCardModal.tsx']) {
      const src = read(f);
      expect(src, f).toContain('savePosterImage');
      expect(src, f).toContain('sharePosterImage');
      expect(src, f).not.toContain('navigator.share');
    }
  });

  it('a running plan goes on when another page is opened, and stands there again on the way back', () => {
    const src = read('components/meditation/CalmStudio.tsx');
    expect(src).toMatch(/useBackToClose\(live, 'dhyana-live', \(\) => \{[\s\S]{0,260}#meditation[\s\S]{0,120}liveLater\.current = true/);
    const part = src.slice(src.indexOf('const unseen = usePageUnseen();'), src.indexOf("useKeepsRunning(\n    'meditation'"));
    expect(part).toContain('setLive(true)');
    expect(part).not.toContain('closeLive()');
  });

  it('the bell of every five minutes does not depend on the very second being drawn', () => {
    const src = read('components/meditation/CalmStudio.tsx');
    expect(src).not.toContain('% 300 === 0');
    expect(src).toContain('/ 300)');
  });

  it('the certificate carries the own name of the user, never "Guest", and the graha sheet says where its graha comes from', () => {
    const src = read('components/meditation/CalmStudio.tsx');
    expect(src).toContain("isUnnamed(commerce.account) ? ''");
    const sheet = read('components/meditation/DhyanaCertificateModal.tsx');
    expect(sheet).toContain('fromKundali');
    expect(sheet).not.toMatch(/डिप्लोमा|Diploma/);
  });

  it('Mangal: the beej in roman is Am, as in Devanagari and Odia', () => {
    expect(GRAHA_SOUND_PRESETS.find((g) => g.graha === 'Mangala')?.mantra.en).toBe('Om Am Angarakaya Namah');
    expect(read('core/panjika/dailyRashiEngine.ts')).toContain('Om Am Angarakaya');
  });

  it('the Dhyan page still draws', () => {
    expect(renderToStaticMarkup(<I18nProvider><CalmStudio /></I18nProvider>)).toContain('dhyana-page');
  });
});
