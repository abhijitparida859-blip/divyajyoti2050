import React from 'react';
import { describe, it, expect, beforeEach } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import { I18nProvider } from '../localization/i18n';
import { SmartVedicTodo } from '../components/todo/SmartVedicTodo';

// Planner clean start (owner, 14 Dec 2026): no sample or starter tasks, the watch card follows
// the app theme, and the page has no extra space at its bottom.

function installMemoryStorage() {
  const store = new Map<string, string>();
  const storageObj: Storage = {
    get length() {
      return store.size;
    },
    clear: () => store.clear(),
    getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
    key: (i: number) => Array.from(store.keys())[i] ?? null,
    removeItem: (k: string) => void store.delete(k),
    setItem: (k: string, v: string) => void store.set(k, String(v)),
  };
  (globalThis as unknown as { localStorage: Storage }).localStorage = storageObj;
  (globalThis as unknown as { window: Record<string, unknown> }).window = {
    localStorage: storageObj,
    dispatchEvent: () => true,
    addEventListener: () => {},
    removeEventListener: () => {},
    setTimeout,
  };
}

const render = () =>
  renderToStaticMarkup(
    <I18nProvider>
      <SmartVedicTodo />
    </I18nProvider>
  );

describe('Planner clean start', () => {
  beforeEach(() => {
    installMemoryStorage();
    localStorage.setItem('divyajyoti_lang', 'hi');
  });

  it('a new user sees no ready-made tasks, an empty-list note and no clear button', () => {
    const html = render();
    expect(html).not.toMatch(/data-testid="todo-task-real-init-/);
    expect(html).toContain('data-testid="todo-all-empty"');
    expect(html).toContain('अभी कोई काम नहीं है');
    expect(html).not.toContain('data-testid="todo-clear-starter-btn"');
  });

  it('drops old untouched starter tasks but keeps the user’s own and ticked ones', () => {
    const t = (id: string, extra: Record<string, unknown> = {}) => ({
      id,
      title: id,
      completed: false,
      completedDates: [],
      priority: 'medium',
      energyAlignment: 'Sattva',
      tags: [],
      createdAt: '2026-12-01',
      frequency: 'daily',
      ...extra,
    });
    localStorage.setItem(
      'divyajyoti_vedic_tasks',
      JSON.stringify([
        t('real-init-p-brahma'),
        t('real-init-p-surya', { completedDates: ['2026-12-10'] }),
        t('my-own-task'),
      ])
    );
    const html = render();
    expect(html).not.toContain('data-testid="todo-task-real-init-p-brahma"');
    expect(html).toContain('data-testid="todo-task-real-init-p-surya"');
    expect(html).toContain('data-testid="todo-task-my-own-task"');
  });

  it('the watch card uses the app theme tokens and the page adds no bottom padding of its own', () => {
    const watch = readFileSync('src/components/todo/VedicWatch3D.tsx', 'utf8').replace(/\r\n/g, '\n');
    const card = watch.slice(watch.indexOf('  return (\n    <div'), watch.indexOf('<VedicWatchLogoModal'));
    expect(card).toContain('bg-dj-surface border border-dj-line');
    expect(card).not.toMatch(/#0B1228|text-slate-[1-4]|border-white\/|bg-white\/|text-\[\d+(\.\d+)?px\]/);
    const page = readFileSync('src/components/todo/SmartVedicTodo.tsx', 'utf8').replace(/\r\n/g, '\n');
    expect(page).not.toContain('<div className="dj-stage">\n      <VedicWatch3D');
    expect(page).toContain('<div className="space-y-3 sm:space-y-4 animate-fade-in">');
    expect(page).not.toContain('return buildRealInitialTasks(');
  });
});
