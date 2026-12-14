import React from 'react';
import { describe, it, expect, beforeEach } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { I18nProvider } from '../localization/i18n';
import type { VedicTask } from '../types/todo';
import {
  buildQuickTask,
  buildTodayAgenda,
  computeTodayProgress,
  nextOpenTimedTask,
} from '../core/todo/todayAgenda';
import { dayKey, isTaskScheduledForDate, toggleTaskCompletionOnDate } from '../core/todo/todoPlanner';
import { SmartVedicTodo } from '../components/todo/SmartVedicTodo';
import { TodoTodayCard, TODAY_CARD_MAX_ROWS } from '../components/todo/TodoTodayCard';
import { getTodayWindows, getLiveAstroChronometry } from '../core/todo/todoPlanner';

function installMemoryStorage() {
  const store = new Map<string, string>();
  const storageObj: Storage = {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(k: string) {
      return store.has(k) ? store.get(k)! : null;
    },
    key(i: number) {
      return Array.from(store.keys())[i] ?? null;
    },
    removeItem(k: string) {
      store.delete(k);
    },
    setItem(k: string, v: string) {
      store.set(k, String(v));
    },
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

const day = new Date(2026, 11, 14, 10, 30);
const base = (over: Partial<VedicTask>): VedicTask => ({
  id: Math.random().toString(36).slice(2),
  title: 'x',
  completed: false,
  completedDates: [],
  priority: 'medium',
  energyAlignment: 'Sattva',
  tags: [],
  createdAt: '2026-12-01',
  frequency: 'daily',
  ...over,
});

describe('To-do "Aaj ke kaam" (phone-first top card)', () => {
  beforeEach(() => installMemoryStorage());

  it('buildQuickTask makes a one-day task, alarm only with a time, and ignores empty text', () => {
    expect(buildQuickTask({ title: '   ', date: day })).toBeNull();

    const untimed = buildQuickTask({ title: '  Doodh  lana ', date: day, nowMs: 1 })!;
    expect(untimed.title).toBe('Doodh lana');
    expect(untimed.frequency).toBe('specific_date');
    expect(untimed.dueDate).toBe(dayKey(day));
    expect(untimed.dueTime).toBeUndefined();
    expect(untimed.alarmEnabled).toBe(false);
    expect(isTaskScheduledForDate(untimed, day)).toBe(true);
    const tomorrow = new Date(day);
    tomorrow.setDate(day.getDate() + 1);
    expect(isTaskScheduledForDate(untimed, tomorrow)).toBe(false);

    const timed = buildQuickTask({ title: 'Dawai', date: day, dueTime: '08:00 PM', nowMs: 2 })!;
    expect(timed.dueTime).toBe('08:00 PM');
    expect(timed.alarmEnabled).toBe(true);
    expect(timed.id).not.toBe(untimed.id);
  });

  it('buildTodayAgenda keeps only today, orders open tasks by clock time (untimed last) and finished ones at the end', () => {
    const late = base({ id: 'late', dueTime: '09:00 PM' });
    const early = base({ id: 'early', dueTime: '06:15 AM' });
    const noon = base({ id: 'noon', dueTime: '12:00 PM' });
    const untimed = base({ id: 'untimed' });
    const otherDay = base({ id: 'other', frequency: 'specific_date', dueDate: '2026-12-20' });
    const doneEarly = toggleTaskCompletionOnDate(base({ id: 'done', dueTime: '05:00 AM' }), day, day);

    const agenda = buildTodayAgenda([late, untimed, otherDay, doneEarly, noon, early], day);
    expect(agenda.map(t => t.id)).toEqual(['early', 'noon', 'late', 'untimed', 'done']);

    const p = computeTodayProgress(agenda, day);
    expect(p).toEqual({ done: 1, total: 5, pct: 20 });
    expect(computeTodayProgress([], day)).toEqual({ done: 0, total: 0, pct: 0 });

    // 10:30 → next timed open task is noon (early has passed, done is skipped)
    expect(nextOpenTimedTask(agenda, day)?.id).toBe('noon');
    expect(nextOpenTimedTask(agenda, new Date(2026, 11, 14, 22, 0))).toBeNull();
  });

  it('renders the watch, then the today card with the one-line add, and every other tool in a closed fold', () => {
    localStorage.setItem('divyajyoti_lang', 'hi');
    const html = renderToStaticMarkup(
      <I18nProvider>
        <SmartVedicTodo />
      </I18nProvider>
    );
    const cardAt = html.indexOf('data-testid="todo-today-card"');
    expect(cardAt).toBeGreaterThan(-1);
    expect(html).toContain('data-testid="todo-quick-add-input"');
    expect(html).toContain('आज के काम');

    for (const id of ['all', 'new', 'presets', 'focus', 'stats']) {
      const foldAt = html.indexOf(`data-testid="todo-fold-${id}"`);
      expect(foldAt, id).toBeGreaterThan(cardAt);
      expect(html).toContain(`id="todo-fold-body-${id}" hidden=""`);
    }
    // The 3D Vedic watch is the first thing on the Planner, above the today card (owner's ask)
    const watchAt = html.indexOf('data-testid="vedic-pala-vighati-card"');
    expect(watchAt).toBeGreaterThan(-1);
    expect(watchAt).toBeLessThan(cardAt);
    expect(cardAt).toBeLessThan(html.indexOf('data-testid="todo-fold-all"'));
    expect(html).not.toContain('data-testid="todo-fold-watch"');
    // Good times and the muhurta finder live on their own pages now; the Planner only links to them
    expect(html).not.toContain('data-testid="todo-fold-shubh"');
    expect(html).not.toContain('data-testid="todo-fold-finder"');
    expect(html).toContain('data-testid="todo-elsewhere-muhurat"');
    expect(html).toContain('data-testid="todo-elsewhere-calendar"');
  });

  it('keeps the page short: tool tiles in user order (all, presets, focus, stats, new), watch details folded', () => {
    const html = renderToStaticMarkup(
      <I18nProvider>
        <SmartVedicTodo />
      </I18nProvider>
    );
    const at = (needle: string) => html.indexOf(needle);
    expect(html).not.toContain('todo-jump-bar');
    // Short page: tools are one grid of 3D tiles, each opens its own screen; watch details fold away
    expect(at('data-testid="todo-tool-grid"')).toBeGreaterThan(at('vedic-pala-vighati-card'));
    expect(html).toMatch(/id="todo-fold-body-all" hidden="" role="dialog"/);
    expect(html).toMatch(/data-testid="todo-fold-back-all"/);
    expect(html).toMatch(/id="vedic-watch-details" hidden=""/);
    expect(html).toContain('data-testid="vedic-watch-details-btn"');
    expect(html).toContain('data-testid="todo-week-strip"');
    expect(TODAY_CARD_MAX_ROWS).toBe(4);
    expect(at('data-testid="todo-fold-all"')).toBeGreaterThan(at('vedic-pala-vighati-card'));
    const order = ['all', 'presets', 'focus', 'stats', 'new'].map(id => at(`data-testid="todo-fold-${id}"`));
    expect(order.every(n => n > 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    // Each tile shows a live value (task count, routines, timer, progress) and its own drawn logo
    for (const id of ['all', 'presets', 'focus', 'stats']) {
      expect(html).toContain(`data-testid="todo-fold-value-${id}"`);
    }
    expect(at('data-testid="todo-elsewhere"')).toBeGreaterThan(at('data-testid="todo-fold-new"'));
  });

  it('warns when the chosen time falls in Rahu Kaal and offers the nearest good time', () => {
    const now = new Date(2026, 11, 14, 7, 0); // Monday
    const windows = getTodayWindows(now, 'hi');
    const chrono = getLiveAstroChronometry(now, windows);
    localStorage.setItem('divyajyoti_lang', 'en');
    const html = renderToStaticMarkup(
      <I18nProvider>
        <TodoTodayCard
          now={now}
          agenda={[]}
          progress={{ done: 0, total: 0, pct: 0 }}
          streak={3}
          upcoming={null}
          windows={windows}
          chronometry={chrono}
          getTitle={t => t.title}
          onToggle={() => {}}
          onQuickAdd={() => {}}
          onOpenFullForm={() => {}}
          onOpenAll={() => {}}
        />
      </I18nProvider>
    );
    expect(html).toContain('No good muhurta left today');
    expect(html).toContain('Nothing for today yet');
    expect(html).toContain('data-testid="todo-today-streak"');
    // no time chosen yet, so no warning
    expect(html).not.toContain('todo-quick-time-warning');
  });
});
