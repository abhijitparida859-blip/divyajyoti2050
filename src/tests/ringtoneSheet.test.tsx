import React from 'react';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { I18nProvider } from '../localization/i18n';
import { VedicRingtoneStudioModal } from '../components/todo/VedicRingtoneStudioModal';
import { BUILTIN_RINGTONES } from '../core/todo/vedicAlarmAudio';

const read = (p: string) => readFileSync(p, 'utf8');

const store = new Map<string, string>();
const memoryStorage: Storage = {
  get length() {
    return store.size;
  },
  clear: () => store.clear(),
  getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
  key: (i: number) => Array.from(store.keys())[i] ?? null,
  removeItem: (k: string) => void store.delete(k),
  setItem: (k: string, v: string) => void store.set(k, String(v)),
};
(globalThis as unknown as { localStorage: Storage }).localStorage = memoryStorage;
if (typeof (globalThis as { window?: unknown }).window === 'undefined') {
  (globalThis as unknown as { window: Record<string, unknown> }).window = {
    localStorage: memoryStorage,
    dispatchEvent: () => true,
    addEventListener: () => {},
    removeEventListener: () => {},
    setTimeout,
  };
}
const render = (lang: 'or' | 'hi' | 'en', activeId = BUILTIN_RINGTONES[1].id) => {
  localStorage.setItem('divyajyoti_lang', lang);
  return renderToStaticMarkup(
    <I18nProvider>
      <VedicRingtoneStudioModal
        isOpen
        activeRingtoneId={activeId}
        customSongs={[]}
        onCustomSongsChange={() => {}}
        onSelect={() => {}}
        onClose={() => {}}
      />
    </I18nProvider>
  );
};

describe('Planner alarm sound sheet', () => {
  it('opens above the Planner tool screens (z 10030) as a themed bottom sheet', () => {
    const html = render('hi');
    expect(html).toContain('data-testid="ringtone-sheet"');
    const z = Number(/z-\[(\d+)\]/.exec(html)![1]);
    expect(z).toBeGreaterThan(10030);
    expect(html).toContain('bg-dj-bg');
    expect(html).not.toMatch(/from-\[#0B1228\]|text-slate-|bg-cosmic-/);
    expect(html).toContain('data-testid="ringtone-done"');
    expect(html).toContain('data-testid="ringtone-tab-builtin"');
    expect(html).toContain('data-testid="ringtone-tab-custom"');
  });

  it('lists every app sound with a play button and one ticked choice', () => {
    const html = render('en');
    for (const t of BUILTIN_RINGTONES) {
      expect(html).toContain(`data-testid="ringtone-row-${t.id}"`);
      expect(html).toContain(`data-testid="ringtone-play-${t.id}"`);
    }
    expect(html.match(/role="radio" aria-checked="true"/g)?.length).toBe(1);
    expect(html).toMatch(new RegExp(`aria-checked="true"[^>]*data-testid="ringtone-row-${BUILTIN_RINGTONES[1].id}"`));
    expect(html).toContain(`Chosen: ${BUILTIN_RINGTONES[1].name.en}`);
  });

  it('speaks all three languages', () => {
    expect(render('hi')).toContain('अलार्म की धुन');
    expect(render('or')).toContain('ଆଲାର୍ମ ଧ୍ୱନି');
    expect(render('en')).toContain('Alarm sound');
  });

  it('date, time and ringing-alarm windows also open on top of the Planner screens', () => {
    for (const f of ['VedicDatePickerModal', 'VedicTimePickerModal']) {
      const src = read(`src/components/todo/${f}.tsx`);
      expect(src).toMatch(/createPortal\(sheet, document\.body\)/);
      expect(src).toContain('z-[10050]');
    }
    const planner = read('src/components/todo/SmartVedicTodo.tsx');
    expect(planner).toMatch(/activeAlarmTask && portalToBody\(/);
    expect(planner).toContain('z-[125000]');
  });
});
