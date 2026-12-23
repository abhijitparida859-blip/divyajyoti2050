import React from 'react';
import fs from 'fs';
import path from 'path';
import { describe, it, expect, beforeEach } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { I18nProvider } from '../localization/i18n';
import { StatusStudio } from '../components/studio/StatusStudio';
import { calculateOdiaCalendarDay } from '../core/panjika/odia_calendar_engine';

// Shubh Sandesh in four steps (owner's pick, 21 Dec 2026): occasion → design → name & photo → send.

function installMemoryStorage() {
  const map = new Map<string, string>();
  (globalThis as unknown as { localStorage: Storage }).localStorage = {
    get length() {
      return map.size;
    },
    clear: () => map.clear(),
    getItem: (k: string) => (map.has(k) ? map.get(k)! : null),
    key: (i: number) => Array.from(map.keys())[i] ?? null,
    removeItem: (k: string) => void map.delete(k),
    setItem: (k: string, v: string) => void map.set(k, String(v)),
  } as Storage;
}

function render(lang: 'or' | 'hi' | 'en', extra: Partial<React.ComponentProps<typeof StatusStudio>> = {}) {
  localStorage.setItem('divyajyoti_lang', lang);
  const dayInfo = calculateOdiaCalendarDay(new Date(2026, 11, 21), 19.8135, 85.8312, 'srimandir', 'Odisha');
  return renderToStaticMarkup(
    <I18nProvider>
      <StatusStudio
        selectedDayInfo={dayInfo}
        cityLabel="Puri"
        stateLabel="Odisha"
        stateEn="Odisha"
        editionId="srimandir"
        lat={19.8135}
        lon={85.8312}
        host="sheet"
        {...extra}
      />
    </I18nProvider>
  );
}

/** The opening tag of the element with this test id. */
function tagOf(html: string, id: string): string {
  const at = html.indexOf(`data-testid="${id}"`);
  expect(at).toBeGreaterThan(-1);
  const start = html.lastIndexOf('<', at);
  return html.slice(start, html.indexOf('>', at) + 1);
}

describe('Shubh Sandesh steps', () => {
  beforeEach(() => installMemoryStorage());

  it('1. A fresh open asks for the occasion first; only that step is shown', () => {
    const html = render('hi');
    expect(html).toContain('किस मौके के लिए भेजना है?');
    for (const n of [1, 2, 3, 4]) expect(html).toContain(`data-testid="studio-step-${n}"`);
    expect(tagOf(html, 'studio-step-1')).toContain('aria-current="step"');
    expect(tagOf(html, 'studio-step-occasion')).not.toContain('hidden');
    for (const id of ['studio-step-design', 'studio-step-details', 'studio-step-send']) expect(tagOf(html, id)).toContain('hidden');
    // Phones: no preview while the occasion is picked; the send bar waits for step 4
    expect(tagOf(html, 'studio-preview-col')).toContain('hidden md:block');
    expect(tagOf(html, 'studio-send-bar')).toContain('hidden');
    expect(tagOf(html, 'studio-next-bar')).toContain('flex');
  });

  it('2. Every tile of the old strips is still there, now with a picture', () => {
    const html = render('en');
    for (const id of [
      'poster-mode-panchang',
      'poster-mode-festival',
      'poster-occasion-gita_suvichar',
      'poster-occasion-birthday',
      'poster-occasion-anniversary',
      'poster-occasion-griha_pravesh',
      'poster-occasion-sanskar_invite',
      'poster-occasion-congrats',
      'poster-occasion-shraddhanjali',
      'daily-greeting-morning',
      'daily-greeting-night',
    ]) {
      expect(html).toContain(`data-testid="${id}"`);
    }
    // Design, details and the send buttons stay on the page (hidden until their step)
    for (const id of ['studio-layout-bold', 'poster-sender-name-input', 'status-card-share-btn', 'status-card-download-btn']) {
      expect(html).toContain(`data-testid="${id}"`);
    }
  });

  it('3. A page that already chose something opens at the design step', () => {
    for (const extra of [{ initialLayout: 'verse' as const }, { initialFormat: 'royal_video_916' as const }, { initialOccasion: 'festival' as const }]) {
      const html = render('or', extra);
      expect(tagOf(html, 'studio-step-2')).toContain('aria-current="step"');
      expect(tagOf(html, 'studio-step-design')).not.toContain('hidden');
      expect(tagOf(html, 'studio-step-occasion')).toContain('hidden');
    }
  });

  it('4. Step names and buttons in all three languages; never "Status Studio" on screen', () => {
    const want = {
      or: ['ଅବସର', 'ଡିଜାଇନ୍', 'ନାମ ଓ ଫଟୋ', 'ପଠାନ୍ତୁ', 'ଆଗକୁ: ଡିଜାଇନ୍'],
      hi: ['मौका', 'डिज़ाइन', 'नाम और फ़ोटो', 'भेजें', 'आगे: डिज़ाइन'],
      en: ['Occasion', 'Design', 'Name &amp; photo', 'Send', 'Next: design'],
    } as const;
    for (const lang of ['or', 'hi', 'en'] as const) {
      const html = render(lang);
      for (const w of want[lang]) expect(html).toContain(w);
      expect(html).not.toContain('Status Studio');
    }
  });

  it('6. No wedding card or video in Greetings (it is on the Marriage Match page); the anniversary stays', () => {
    for (const lang of ['or', 'hi', 'en'] as const) {
      const html = render(lang);
      expect(html).not.toContain('data-testid="poster-occasion-wedding_invite"');
      expect(html).not.toContain('vivah');
      expect(html).toContain('data-testid="poster-occasion-anniversary"');
      expect(html).not.toMatch(/विवाह कार्ड|ବିବାହ କାର୍ଡ|wedding card/i);
    }
  });

  it('5. A festival picked after a greeting of the day drops the greeting words (Good night on a festival)', () => {
    const src = fs.readFileSync(path.resolve(__dirname, '../components/studio/StatusStudio.tsx'), 'utf8');
    const body = src.slice(src.indexOf('const handlePickFestival'), src.indexOf('const sceneOf'));
    expect(body).toContain('setGreetingPicked(false)');
  });
});
