// Planner look "Rajsi Ghadi": the ring round the 3D watch, its times and its tasks.
import { readFileSync, readdirSync } from 'node:fs';
import React from 'react';
import { beforeEach, describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { I18nProvider } from '../localization/i18n';
import type { VedicTask } from '../types/todo';
import { firstFreeTime, goodPart, groupBadges, minutesAt, ringAngle, ringPoint, ringSegments } from '../core/todo/dayRing';
import { dayRecord, retimeMuhurtaTasks } from '../core/todo/plannerView';
import { evaluateTaskTimeSafety, formatMinutesTo12hTime, getLiveAstroChronometry, getTodayWindows, timeStrToMinutes } from '../core/todo/todoPlanner';
import { SmartVedicTodo } from '../components/todo/SmartVedicTodo';
import { VedicTimePickerModal } from '../components/todo/VedicTimePickerModal';

const store = new Map<string, string>();
beforeEach(() => {
  store.clear();
  const s = {
    get length() {
      return store.size;
    },
    clear: () => store.clear(),
    getItem: (k: string) => store.get(k) ?? null,
    key: (i: number) => [...store.keys()][i] ?? null,
    removeItem: (k: string) => void store.delete(k),
    setItem: (k: string, v: string) => void store.set(k, String(v)),
  } as Storage;
  (globalThis as unknown as { localStorage: Storage }).localStorage = s;
  (globalThis as unknown as { window: unknown }).window = { localStorage: s, dispatchEvent: () => true, addEventListener: () => {}, removeEventListener: () => {}, setTimeout };
});

const task = (over: Partial<VedicTask>): VedicTask => ({
  id: 'a',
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
const factsOf = (d: Date) => {
  const w = getTodayWindows(d, 'en');
  return { w, c: getLiveAstroChronometry(new Date(d.getFullYear(), d.getMonth(), d.getDate(), 10), w) };
};
/** Eight days in a row, so that every weekday's Rahu Kaal and Yamagandam is met. */
const DAYS = Array.from({ length: 8 }, (_, i) => new Date(2026, 11, 20 + i, 9, 0));

describe('the ring', () => {
  it('has noon on top, midnight below, and a touch gives back the time it stands for', () => {
    expect(ringAngle(12 * 60) % 360).toBe(ringAngle(12 * 60));
    const noon = ringPoint(12 * 60, 100);
    const night = ringPoint(0, 100);
    expect(noon.y).toBeLessThan(night.y);
    expect(Math.abs(noon.x - night.x)).toBeLessThan(0.01);
    const mid = (noon.y + night.y) / 2;
    for (const m of [0, 95, 380, 720, 1035, 1425]) {
      const p = ringPoint(m, 100);
      const back = minutesAt(p.x - noon.x, p.y - mid);
      expect(Math.min(Math.abs(back - m), 1440 - Math.abs(back - m)), String(m)).toBeLessThanOrEqual(5);
    }
  });

  it('never paints a good part over Rahu Kaal or Yamagandam, and every good part is judged good', () => {
    for (const d of DAYS) {
      const { w, c } = factsOf(d);
      const segs = ringSegments(w, c);
      const bad = segs.filter(s => s.kind === 'avoid');
      expect(bad).toHaveLength(2);
      for (const s of segs.filter(x => x.kind !== 'avoid')) {
        for (const b of bad) expect(s.to <= b.from || s.from >= b.to, d.toDateString()).toBe(true);
        const mid = Math.round((s.from + s.to) / 2);
        expect(evaluateTaskTimeSafety(formatMinutesTo12hTime(mid), w, c)?.level, d.toDateString() + ' ' + mid).toBe('auspicious');
      }
    }
  });

  it('puts tasks that stand close together on one badge', () => {
    const g = groupBadges([
      { id: 'c', minutes: 1065 },
      { id: 'a', minutes: 400 },
      { id: 'b', minutes: 1050 },
    ]);
    expect(g.map(x => x.ids)).toEqual([['a'], ['b', 'c']]);
  });

  it('offers a time that is still ahead today', () => {
    const n = new Date(2026, 11, 23, 7, 3);
    expect(firstFreeTime(n)).toBeGreaterThan(7 * 60 + 3);
  });

  it('leaves the bad part out of a good time on the share card', () => {
    const { w } = factsOf(new Date(2026, 11, 23));
    const a = timeStrToMinutes(w.rahu.start);
    const b = timeStrToMinutes(w.rahu.end);
    expect(goodPart(w, a, b)).toBeNull();
    expect(goodPart(w, a - 40, b)).toEqual({ from: a - 40, to: a });
    expect(goodPart(w, b, b + 30)).toEqual({ from: b, to: b + 30 });
  });
});

describe('tasks and days', () => {
  it('a task bound to a muhurta takes the time of the day; all others stay as they are', () => {
    const { w } = factsOf(new Date(2026, 11, 23));
    const own = task({ id: 'own', dueTime: '01:10 PM' });
    const bound = task({ id: 'm', frequency: 'muhurta_sync', muhurtaKey: 'vijaya', dueTime: '01:10 PM' });
    const next = retimeMuhurtaTasks([own, bound], w);
    expect(next[0]).toBe(own);
    expect(next[1].dueTime).toBe(w.vijaya.start);
    expect(retimeMuhurtaTasks(next, w)).toBe(next);
  });

  it('counts a day by guna from the tasks of that day only', () => {
    const day = new Date(2026, 11, 23);
    const r = dayRecord([task({ id: '1', completedDates: ['2026-12-23'] }), task({ id: '2', energyAlignment: 'Rajas' }), task({ id: '3', frequency: 'specific_date', dueDate: '2026-12-24' })], day);
    expect(r).toMatchObject({ scheduled: 2, done: 1 });
    expect(r.byGuna.Sattva).toEqual({ scheduled: 1, done: 1 });
    expect(r.byGuna.Rajas).toEqual({ scheduled: 1, done: 0 });
  });
});

describe('the screens', () => {
  it.each(['or', 'hi', 'en'])('first page in %s: watch, ring with its tasks, next task, four tools, quick line', lang => {
    store.set('divyajyoti_lang', lang);
    store.set('divyajyoti_vedic_tasks', JSON.stringify([task({ id: 'bank', title: 'Bank', dueTime: '11:59 PM' })]));
    const html = renderToStaticMarkup(
      <I18nProvider>
        <SmartVedicTodo />
      </I18nProvider>
    );
    const order = ['planner-date-line', 'vedic-watch-canvas', 'planner-badge-bank', 'planner-legend', 'planner-next', 'todo-tool-grid', 'todo-quick-add-input', 'todo-today-card'].map(id => html.indexOf(`data-testid="${id}"`));
    expect(order.every(n => n > 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    if (lang !== 'or') expect(html).not.toMatch(/[\u0B00-\u0B7F]/);
  });

  it('on a Wednesday the time picker does not offer Abhijit', () => {
    const at = (d: Date) =>
      renderToStaticMarkup(
        <I18nProvider>
          <VedicTimePickerModal windows={getTodayWindows(d)} onConfirm={() => {}} onClose={() => {}} />
        </I18nProvider>
      );
    expect(at(new Date(2026, 11, 23))).not.toContain('time-preset-abhijit');
    expect(at(new Date(2026, 11, 23))).toContain('time-preset-sunrise');
  });

  it('no blur, no fixed small text and no app-made download in the Planner', () => {
    for (const f of readdirSync('src/components/todo').filter(x => /^(Planner|Smart|Day|Vedic(Watch|Time|Date)|Viral|Todo)/.test(x))) {
      const s = readFileSync(`src/components/todo/${f}`, 'utf8');
      expect(s, f).not.toMatch(/backdrop-blur|\bblur-(sm|md|lg|xl|2xl|3xl)|text-\[\d+(\.\d+)?px\]|navigator\.share|\.download = /);
    }
  });
});
