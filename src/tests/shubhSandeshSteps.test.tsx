import React from 'react';
import fs from 'fs';
import path from 'path';
import { describe, it, expect, beforeEach } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { I18nProvider } from '../localization/i18n';
import { setStudioBack, studioStepBack } from '../core/ui/studioBack';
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

  it('1. A fresh open asks for the occasion first; nothing else is on the screen', () => {
    const html = render('hi');
    expect(html).toContain('किस मौके के लिए भेजना है?');
    expect(tagOf(html, 'studio-step-occasion')).not.toContain('hidden');
    expect(tagOf(html, 'studio-preview-col')).toContain('class="hidden"');
    expect(tagOf(html, 'studio-send-bar')).toContain('hidden=""');
    for (const id of ['names', 'design', 'scene', 'size']) expect(tagOf(html, `studio-panel-${id}`), id).toMatch(/class="[^"]*hidden"/);
    // No "Next" button and no row of four steps any more
    expect(html).not.toContain('studio-next-btn');
    expect(html).not.toContain('studio-steps');
    // Nothing was made yet, so there is no card to go back to
    expect(html).not.toContain('studio-resume-btn');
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

  it('3. A page that already chose something opens with the card, its four parts and the Send button', () => {
    for (const extra of [{ initialLayout: 'verse' as const }, { initialFormat: 'royal_video_916' as const }, { initialOccasion: 'festival' as const }]) {
      const html = render('or', extra);
      const video = 'initialFormat' in extra;
      expect(tagOf(html, 'studio-step-occasion')).toContain('hidden');
      expect(tagOf(html, 'studio-preview-col')).not.toContain('class="hidden"');
      expect(tagOf(html, 'studio-send-bar')).not.toContain('hidden=""');
      for (const id of ['names', 'design', 'scene', video ? 'music' : 'size']) expect(html).toContain(`data-testid="studio-panel-tab-${id}"`);
      expect(html).not.toContain(`data-testid="studio-panel-tab-${video ? 'size' : 'music'}"`);
      // Phones: the card alone until a part is opened; wide screens show the designs beside it
      expect(tagOf(html, 'studio-panel-design')).toContain('hidden md:block');
    }
  });

  it('4. The parts and buttons in all three languages; never "Status Studio" on screen', () => {
    const want = {
      or: ['ନାମ-ଫଟୋ', 'ଡିଜାଇନ୍', 'ଦୃଶ୍ୟ-ରଙ୍ଗ', 'ଆକାର', 'ଅନ୍ୟ ଅବସର', 'ଫଟୋ ପଠାନ୍ତୁ'],
      hi: ['नाम-फ़ोटो', 'डिज़ाइन', 'दृश्य-रंग', 'आकार', 'दूसरा मौका', 'फ़ोटो भेजें'],
      en: ['Name &amp; photo', 'Design', 'Scene', 'Size', 'Other occasion', 'Send the photo'],
    } as const;
    for (const lang of ['or', 'hi', 'en'] as const) {
      const html = render(lang, { initialOccasion: 'festival' });
      for (const w of want[lang]) expect(html, w).toContain(w);
      expect(html).not.toContain('Status Studio');
    }
    expect(render('en', { initialOccasion: 'griha_pravesh' })).toContain('Time &amp; place');
  });

  it('7. Names come first where the card needs them, and the arrow goes from the card to the occasions', () => {
    const src = fs.readFileSync(path.resolve(__dirname, '../components/studio/StatusStudio.tsx'), 'utf8');
    expect(src).toContain("m.needsCouple || m.needsRecipient || m.needsVenueTime ? 'names' : null");
    expect(src).toContain("useBackToClose(canStepBack, 'djStudioMake', toOccasions)");
    let went = 0;
    expect(studioStepBack()).toBe(false);
    setStudioBack(() => void went++);
    expect(studioStepBack()).toBe(true);
    setStudioBack(null);
    expect(studioStepBack()).toBe(false);
    expect(went).toBe(1);
    for (const f of ['../components/panjika/ViralPanchangCardModal.tsx', '../components/calendar/OdiaCalendarView.tsx']) {
      expect(fs.readFileSync(path.resolve(__dirname, f), 'utf8'), f).toContain('if (!studioStepBack())');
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
