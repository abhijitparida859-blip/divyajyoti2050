// Planner redesign (Dec 2026, owner-approved mockup): pure rules + the bugs seen while
// checking the page (Sattva bar full at 0/3, Odia text in the Hindi time picker, mixed digits).
import { readFileSync } from 'node:fs';
import React from 'react';
import { describe, it, expect, beforeEach } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { I18nProvider } from '../localization/i18n';
import type { VedicTask } from '../types/todo';
import {
  buildWeekChart,
  clampSwipe,
  dayArcMarks,
  dayPartOf,
  dayRecord,
  gunaFillPct,
  groupByDayPart,
  nextTaskLine,
  swipeTicks,
  SWIPE_DONE_PX,
} from '../core/todo/plannerView';
import { getTodayWindows, getLiveAstroChronometry, timeStrToMinutes } from '../core/todo/todoPlanner';
import { VedicTimePickerModal } from '../components/todo/VedicTimePickerModal';
import { TodoTodayCard } from '../components/todo/TodoTodayCard';
import { FocusDiya } from '../components/todo/FocusDiya';
import { ShubhStrip, stripX } from '../components/todo/ShubhStrip';
import { SmartVedicTodo } from '../components/todo/SmartVedicTodo';

function installStorage(lang: 'or' | 'hi' | 'en') {
  const store = new Map<string, string>([['divyajyoti_lang', lang]]);
  const storageObj = {
    get length() {
      return store.size;
    },
    clear: () => store.clear(),
    getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
    key: (i: number) => Array.from(store.keys())[i] ?? null,
    removeItem: (k: string) => void store.delete(k),
    setItem: (k: string, v: string) => void store.set(k, String(v)),
  } as Storage;
  (globalThis as unknown as { localStorage: Storage }).localStorage = storageObj;
  (globalThis as unknown as { window: Record<string, unknown> }).window = {
    localStorage: storageObj,
    dispatchEvent: () => true,
    addEventListener: () => {},
    removeEventListener: () => {},
    setTimeout,
  };
}

const task = (over: Partial<VedicTask>): VedicTask => ({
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

const ODIA_LETTERS = /[\u0B00-\u0B7F]/;
const LATIN_DIGIT_TIME = /\b\d{1,2}:\d{2}\b/;

describe('Planner redesign: pure rules', () => {
  it('fills a guna bar by the share done, so 0 of 3 is empty (was full before)', () => {
    expect(gunaFillPct(0, 3)).toBe(0);
    expect(gunaFillPct(1, 2)).toBe(50);
    expect(gunaFillPct(3, 3)).toBe(100);
    expect(gunaFillPct(0, 0)).toBe(0);
    expect(gunaFillPct(5, 3)).toBe(100);
  });

  it('puts tasks into morning, day, evening and any time, keeping the list order', () => {
    expect(dayPartOf('04:30 AM')).toBe('morning');
    expect(dayPartOf('11:21 AM')).toBe('day');
    expect(dayPartOf('05:10 PM')).toBe('evening');
    expect(dayPartOf(undefined)).toBe('anytime');
    const list = [
      task({ id: 'a', dueTime: '08:30 PM' }),
      task({ id: 'b', dueTime: '06:15 AM' }),
      task({ id: 'c' }),
      task({ id: 'd', dueTime: '01:32 PM' }),
      task({ id: 'e', dueTime: '07:15 AM' }),
    ];
    const groups = groupByDayPart(list);
    expect(groups.map(g => g.part)).toEqual(['morning', 'day', 'evening', 'anytime']);
    expect(groups[0].items.map(t => t.id)).toEqual(['b', 'e']);
  });

  it('ticks a task only after a long enough swipe to the right', () => {
    expect(swipeTicks(SWIPE_DONE_PX - 1)).toBe(false);
    expect(swipeTicks(SWIPE_DONE_PX)).toBe(true);
    expect(swipeTicks(-200)).toBe(false);
    expect(clampSwipe(500)).toBeLessThanOrEqual(160);
    expect(clampSwipe(Number.NaN)).toBe(0);
  });

  it('draws the 7-day chart from real counts; a day with nothing planned stays empty', () => {
    const chart = buildWeekChart(
      [
        { done: 0, scheduled: 0 },
        { done: 2, scheduled: 4 },
        { done: 3, scheduled: 3 },
      ],
      { width: 300, plotTop: 40, plotBottom: 150, barW: 30 }
    );
    expect(chart.points.map(p => p.pct)).toEqual([0, 50, 100]);
    expect(chart.points[0].barH).toBe(0);
    expect(chart.points[2].barH).toBe(110);
    expect(chart.points[1].py).toBe(95);
    expect(chart.avgPct).toBe(71);
    expect(chart.line.startsWith('M')).toBe(true);
  });

  it('never leaves the "next task" box as a bare dash', () => {
    const done = task({ id: 'd' });
    const open = task({ id: 'o' });
    expect(nextTaskLine([], () => false, null)).toEqual({ kind: 'empty' });
    expect(nextTaskLine([done], () => true, null)).toEqual({ kind: 'allDone' });
    expect(nextTaskLine([done, open], t => t.id === 'd', null)).toEqual({ kind: 'task', task: open });
  });

  it('marks the Dincharya sun path from the day’s real windows, in time order', () => {
    const w = getTodayWindows(new Date(2026, 11, 20, 9, 0));
    const marks = dayArcMarks(w);
    expect(marks.map(m => m.key)).toEqual(['brahma', 'sunrise', 'abhijit', 'vijaya', 'godhuli']);
    for (let i = 1; i < marks.length; i++) expect(marks[i].minutes).toBeGreaterThan(marks[i - 1].minutes);
    expect(marks[1].minutes).toBe(timeStrToMinutes(w.sunrise));
  });

  it('places the good-time strip between 4 AM and 10 PM', () => {
    expect(stripX(4 * 60)).toBe(0);
    expect(stripX(22 * 60)).toBe(330);
    expect(stripX(13 * 60)).toBe(165);
  });
});

describe('Planner redesign: screens', () => {
  beforeEach(() => installStorage('hi'));

  it('time picker in Hindi has no Odia text and uses Devanagari digits', () => {
    const html = renderToStaticMarkup(
      <I18nProvider>
        <VedicTimePickerModal initialTime="09:00 AM" onConfirm={() => {}} onClose={() => {}} />
      </I18nProvider>
    );
    expect(html).not.toMatch(ODIA_LETTERS);
    expect(html).not.toContain('(Time Picker)');
    expect(html).toContain('ब्रह्म मुहूर्त');
    expect(html).toContain('०४:३०');
    expect(html).not.toMatch(LATIN_DIGIT_TIME);
  });

  it('time picker in Odia keeps Odia words and digits', () => {
    installStorage('or');
    const html = renderToStaticMarkup(
      <I18nProvider>
        <VedicTimePickerModal initialTime="09:00 AM" onConfirm={() => {}} onClose={() => {}} />
      </I18nProvider>
    );
    expect(html).toContain('ବ୍ରହ୍ମ ମୁହୂର୍ତ୍ତ');
    expect(html).toContain('୦୪:୩୦');
  });

  it('Aaj ke kaam rows show the time and a colour tag, and the next-task box has words', () => {
    const now = new Date(2026, 11, 20, 8, 0);
    const windows = getTodayWindows(now);
    const chrono = getLiveAstroChronometry(now, windows);
    const agenda = [
      task({ id: 't1', title: 'Bank', category: 'work', dueTime: '11:00 AM' }),
      task({ id: 't2', title: 'Puja', category: 'sadhana' }),
    ];
    const html = renderToStaticMarkup(
      <I18nProvider>
        <TodoTodayCard
          now={now}
          agenda={agenda}
          progress={{ done: 0, total: 2, pct: 0 }}
          streak={0}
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
    expect(html).toContain('कार्य');
    expect(html).toContain('साधना');
    expect(html).toContain('कोई समय नहीं');
    expect(html).toContain('११:००');
    expect(html).toContain('कल ब्रह्म मुहूर्त');
    expect(html).not.toMatch(/>—</);
  });

  it('focus diya: the ring shows the time left and the motion classes can be stilled', () => {
    const html = renderToStaticMarkup(<FocusDiya leftPct={50} running label="left" />);
    expect(html).toContain('data-testid="todo-focus-diya"');
    expect(html).toContain('dj-diya-flame');
    const C = 2 * Math.PI * 136;
    expect(html).toContain(`stroke-dasharray="${(C * 50) / 100} ${C}"`);
  });

  it('good-time strip marks the chosen time', () => {
    const w = getTodayWindows(new Date(2026, 11, 20, 9, 0));
    const html = renderToStaticMarkup(<ShubhStrip windows={w} chosenTime="11:00 AM" fmtN={String} ariaLabel="strip" />);
    expect(html).toContain('todo-strip-mark');
    expect(html).toContain('todo-strip-rahu');
  });

  it('the Planner page in Hindi shows the new pieces with Devanagari digits on the tiles', () => {
    const html = renderToStaticMarkup(
      <I18nProvider>
        <SmartVedicTodo />
      </I18nProvider>
    );
    expect(html).toContain('todo-day-arc');
    expect(html).toContain('todo-presets-add-morning');
    expect(html).toContain('todo-week-chart');
    expect(html).toContain('todo-focus-diya');
    expect(html).toContain('todo-shubh-strip');
    expect(html).toContain('todo-new-templates');
    expect(html).toContain('प्रतिदिन');
    expect(html).toContain('मुहूर्त सिंक');
    expect(html).toContain('२४:००');
    expect(html).not.toContain('>24:00<');
    expect(html).not.toContain('1 घटी');
  });
});

describe('checks before the merge (21 Dec 2026)', () => {
  it('the diya has no blur filter and its card does not sweep', () => {
    const diya = readFileSync('src/components/todo/FocusDiya.tsx', 'utf8');
    expect(diya).not.toMatch(/feGaussianBlur|filter=/);
    expect(readFileSync('src/components/todo/SmartVedicTodo.tsx', 'utf8')).toContain('dj-gloss dj-gloss-still');
  });

  it('Abhijit gets no mark on a day when it is not a good time', () => {
    const w = getTodayWindows(new Date(2026, 11, 23, 9, 0));
    expect(w.abhijit.isAuspicious).toBe(false);
    expect(dayArcMarks(w).map(m => m.key)).not.toContain('abhijit');
  });

  it('a task added today is not counted as missed on the days before', () => {
    const task = { id: 'a', title: 'x', completed: false, completedDates: [], frequency: 'daily', createdAt: '2026-12-21' } as unknown as VedicTask;
    expect(dayRecord([task], new Date(2026, 11, 20))).toEqual({ scheduled: 0, done: 0 });
    expect(dayRecord([task], new Date(2026, 11, 21))).toEqual({ scheduled: 1, done: 0 });
  });
});
