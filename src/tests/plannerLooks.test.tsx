// The three looks of the Planner: "Rajsi Ghadi", "Samay ki Nadi" and "Kamal Sarovar". A look only draws, so what
// is tested here is that the picture tells the same truth as the tasks and the Panchang.
import { readFileSync, readdirSync } from 'node:fs';
import React from 'react';
import { beforeEach, describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { I18nProvider } from '../localization/i18n';
import { BACKUP_GROUPS } from '../core/backup/backupData';
import { ringSegments } from '../core/todo/dayRing';
import {
  PLANNER_LOOKS,
  PLANNER_LOOK_KEY,
  countForPicture,
  goodStretches,
  hourTone,
  isNightHour,
  loadPlannerLook,
  nowLine,
  petalHours,
  pickForPicture,
  savePlannerLook,
  skyPlace,
  skySegments,
  skyTime,
} from '../core/todo/plannerLook';
import { evaluateTaskTimeSafety, formatMinutesTo12hTime, getLiveAstroChronometry, getTodayWindows, timeStrToMinutes } from '../core/todo/todoPlanner';
import { SmartVedicTodo } from '../components/todo/SmartVedicTodo';
import { kindOf } from '../components/todo/plannerKinds';
import { NadiProgress, NadiScene, NadiTime } from '../components/todo/look/nadi';
import { KamalProgress, KamalRows, KamalScene, KamalTime } from '../components/todo/look/kamal';
import type { SceneProps, SceneTask } from '../components/todo/look/lookTypes';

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

/** Eight days in a row, so that every weekday's Rahu Kaal and Yamagandam is met. */
const DAYS = Array.from({ length: 8 }, (_, i) => new Date(2026, 11, 20 + i, 9, 0));
const factsOf = (d: Date) => {
  const w = getTodayWindows(d, 'en');
  const c = getLiveAstroChronometry(new Date(d.getFullYear(), d.getMonth(), d.getDate(), 10), w);
  return { w, c, segments: ringSegments(w, c), sunrise: timeStrToMinutes(w.sunrise), sunset: timeStrToMinutes(w.sunset) };
};
const levelAt = (m: number, f: ReturnType<typeof factsOf>) => evaluateTaskTimeSafety(formatMinutesTo12hTime(m), f.w, f.c)?.level;

describe('which look', () => {
  it('starts with the royal watch, keeps the pick, ignores rubbish and goes into the backup', () => {
    expect(loadPlannerLook()).toBe('ghadi');
    for (const l of PLANNER_LOOKS) {
      savePlannerLook(l);
      expect(loadPlannerLook()).toBe(l);
    }
    store.set(PLANNER_LOOK_KEY, 'xyz');
    expect(loadPlannerLook()).toBe('ghadi');
    expect(JSON.stringify(BACKUP_GROUPS)).toContain(PLANNER_LOOK_KEY);
  });

  it('the page carries the skin of the look and the switch with all three', () => {
    for (const l of PLANNER_LOOKS) {
      savePlannerLook(l);
      const html = renderToStaticMarkup(
        <I18nProvider>
          <SmartVedicTodo />
        </I18nProvider>,
      );
      expect(html).toContain(`dj-${l}-page`);
      for (const other of PLANNER_LOOKS) expect(html).toContain(`data-testid="planner-look-${other}"`);
      for (const tool of ['all', 'presets', 'focus', 'stats']) expect(html).toContain(`todo-fold-toggle-${tool}`);
      expect(html).toContain('data-testid="todo-elsewhere"');
    }
  });
});

describe('the tasks in the picture', () => {
  const t = (id: string, minutes: number, done = false) => ({ id, minutes, done });

  it('stand in the order of the clock, those without a time last', () => {
    const { shown, more } = pickForPicture([t('c', -1), t('b', 900), t('a', 400)], 7);
    expect(shown.map((x) => x.id)).toEqual(['a', 'b', 'c']);
    expect(more).toBe(0);
  });

  it('when there are too many, finished ones go first and nothing is lost in silence', () => {
    const many = [t('d1', 300, true), t('d2', 320, true), ...Array.from({ length: 10 }, (_, i) => t(`o${i}`, 400 + i * 30))];
    const plain = pickForPicture(many, 7);
    expect(plain.shown.every((x) => !x.done)).toBe(true);
    expect(plain.shown.length + plain.more).toBe(many.length);
    const kept = pickForPicture(many, 7, 1);
    expect(kept.shown.filter((x) => x.done).map((x) => x.id)).toEqual(['d2']);
    expect(kept.shown[1].id).toBe('o0');
    const allDone = pickForPicture(many.map((x) => ({ ...x, done: true })), 7, 1);
    expect(allDone.shown).toHaveLength(7);
  });

  it('a pile of lamps is full only when the whole day is done, and never empty when something was', () => {
    expect(countForPicture(2, 5, 9)).toEqual({ lit: 2, all: 5 });
    expect(countForPicture(19, 20, 9)).toEqual({ lit: 8, all: 9 });
    expect(countForPicture(1, 40, 9)).toEqual({ lit: 1, all: 9 });
    expect(countForPicture(20, 20, 9)).toEqual({ lit: 9, all: 9 });
    expect(countForPicture(0, 0, 9)).toEqual({ lit: 0, all: 0 });
  });
});

describe('good and bad times in the pictures', () => {
  it('"good time" next to the boat is good, now and at its start, on every weekday', () => {
    for (const d of DAYS) {
      const f = factsOf(d);
      for (let m = 5; m < 1440; m += 23) {
        const line = nowLine(f.segments, m);
        if (line.kind === 'good') expect(levelAt(m, f), `${d.toDateString()} ${m}`).toBe('auspicious');
        if (line.nextGood !== null) {
          expect(line.nextGood).toBeGreaterThan(m);
          expect(levelAt(line.nextGood + 1, f), `${d.toDateString()} next ${line.nextGood}`).toBe('auspicious');
        }
      }
    }
  });

  it('a touch on a green petal always gives a good minute of that hour', () => {
    let green = 0;
    for (const d of DAYS) {
      const f = factsOf(d);
      for (let h = 0; h < 24; h++) {
        const { tone, at } = hourTone(f.segments, h);
        expect(Math.floor(at / 60)).toBe(h);
        if (tone !== 'good') continue;
        green++;
        expect(levelAt(at, f), `${d.toDateString()} ${h}h`).toBe('auspicious');
      }
    }
    expect(green).toBeGreaterThan(20);
  });

  it('the twelve petals of day and night are all 24 hours, twelve on top', () => {
    const day = petalHours(false);
    const night = petalHours(true);
    expect(day[0]).toBe(12);
    expect(night[0]).toBe(0);
    expect([...day, ...night].sort((a, b) => a - b)).toEqual(Array.from({ length: 24 }, (_, i) => i));
    expect(day.every((h) => !isNightHour(h)) && night.every(isNightHour)).toBe(true);
    for (const list of [day, night]) list.forEach((h, i) => expect(h % 12).toBe(i));
  });

  it('the Sun stays in the day and the Moon in the night, and the way gives back the time', () => {
    for (const d of DAYS) {
      const { sunrise, sunset, segments } = factsOf(d);
      for (const night of [false, true])
        for (let t = -0.1; t <= 1.1; t += 0.05) {
          const m = skyTime(t, night, sunrise, sunset);
          expect(skyPlace(m, sunrise, sunset).night, `${m}`).toBe(night);
          expect(m % 5).toBe(0);
        }
      for (let m = 0; m < 1440; m += 5) {
        const p = skyPlace(m, sunrise, sunset);
        expect(p.t).toBeGreaterThanOrEqual(0);
        expect(p.t).toBeLessThanOrEqual(1);
        expect(skyTime(p.t, p.night, sunrise, sunset)).toBe(m);
      }
      const length = (list: Array<{ a: number; b: number }>, min: number) => list.reduce((n, s) => n + (s.b - s.a) * min, 0);
      const drawn = length(skySegments(segments, false, sunrise, sunset), sunset - sunrise) + length(skySegments(segments, true, sunrise, sunset), 1440 - sunset + sunrise);
      expect(drawn).toBeCloseTo(segments.reduce((n, s) => n + s.to - s.from, 0), 0);
    }
    expect(goodStretches([{ from: 10, to: 20, kind: 'muhurta' }, { from: 20, to: 40, kind: 'choghadiya' }] as never)).toEqual([{ from: 10, to: 40 }]);
  });
});

describe('the drawings', () => {
  const lang = { or: 0, hi: 1, en: 2 } as const;
  const props = (l: keyof typeof lang, tasks: SceneTask[]): SceneProps => ({
    tasks,
    done: tasks.filter((x) => x.done).length,
    dateText: 'DATE',
    tithiText: 'TITHI',
    stateEn: 'Odisha',
    nowMinutes: 581,
    sunrise: 378,
    sunset: 1033,
    line: { kind: 'plain', until: null, nextGood: 624 },
    L: (...w) => w[lang[l]],
    N: String,
    timeOf: String,
    watch: <i data-testid="watch" />,
    onToggle: () => {},
    onPick: () => {},
    onNew: () => {},
    onOpenAll: () => {},
  });
  const task = (id: string, minutes: number, done = false): SceneTask => ({
    id,
    minutes,
    done,
    title: `T-${id}`,
    time: minutes < 0 ? '' : String(minutes),
    short: minutes < 0 ? '' : String(minutes),
    note: '',
    tone: null,
    kind: kindOf('work'),
    selected: false,
    fresh: false,
  });
  const draw = (el: React.ReactElement, l: keyof typeof lang) => {
    store.set('divyajyoti_lang', l);
    return renderToStaticMarkup(<I18nProvider>{el}</I18nProvider>);
  };
  const five = [task('a', 390, true), task('b', 438, true), task('c', 675), task('d', 1050), task('e', -1)];

  it('one lamp and one petal for each task, lit or open exactly when it is done', () => {
    for (const l of ['or', 'hi', 'en'] as const) {
      const river = draw(<NadiScene {...props(l, five)} />, l);
      expect(river.match(/data-lamp="lit"/g)).toHaveLength(2);
      expect(river.match(/data-lamp="dark"/g)).toHaveLength(3);
      expect(river.match(/role="checkbox"/g)).toHaveLength(5);
      expect(river).toContain('data-testid="watch"');
      const lotus = draw(<KamalScene {...props(l, five)} />, l);
      expect(lotus.match(/data-petal="open"/g)).toHaveLength(2);
      expect(lotus.match(/data-petal="pale"/g)).toHaveLength(3);
      for (const x of five) expect(river).toContain(x.title);
    }
  });

  it('an empty day invites to the first task; more tasks than fit are counted on a button', () => {
    expect(draw(<NadiScene {...props('en', [])} />, 'en')).toContain('planner-next-add');
    expect(draw(<KamalScene {...props('en', [])} />, 'en')).not.toMatch(/data-petal=/);
    const many = Array.from({ length: 14 }, (_, i) => task(`m${i}`, 400 + i * 20));
    expect(draw(<NadiScene {...props('en', many)} />, 'en')).toContain('7 more');
    expect(draw(<KamalScene {...props('en', many)} />, 'en')).toContain('4 more');
    const rows = draw(<KamalRows {...props('en', many)} />, 'en');
    expect(rows.match(/role="checkbox"/g)).toHaveLength(3);
    expect(rows.indexOf('T-m10')).toBeGreaterThan(-1); // 600 is the next one after 581
    expect(rows).toContain('todo-today-see-all');
  });

  it('time and progress pictures say the same numbers as they are given', () => {
    const f = factsOf(DAYS[3]);
    const time = { ...props('hi', []), minutes: 1290, onChange: () => {}, onExact: () => {}, segments: f.segments, digits: '9:30', period: 'P', verdict: 'V', level: 'neutral' as const, avoidText: '', label: 'X' };
    const sky = draw(<NadiTime {...time} />, 'hi');
    expect(sky).toContain('data-night="true"');
    expect(sky).toContain('aria-valuenow="1290"');
    const petals = draw(<KamalTime {...time} />, 'hi');
    expect(petals).toMatch(/data-testid="planner-hour-21"[^>]*aria-pressed="true"/);
    const week = Array.from({ length: 7 }, (_, i) => ({ key: `k${i}`, done: i % 3, scheduled: i ? 3 : 0, label: `D${i}` }));
    const p = { week, todayKey: 'k6', pickedKey: 'k6', onPick: () => {}, streak: 4, boxes: [{ id: 'Sattva', label: 'S', text: '1/2', onDark: '#fff', onPaper: '#000' }], L: time.L, N: String };
    const lit = week.reduce((n, d) => n + d.done, 0);
    const night = draw(<NadiProgress {...p} />, 'hi');
    expect(night.match(/data-lamp="lit"/g)).toHaveLength(lit);
    expect(night).toContain(`पिछले ७ दिन में ${lit} दीप`);
    expect(draw(<KamalProgress {...p} />, 'hi').match(/data-petal="open"/g)).toHaveLength(lit);
  });

  it('no blur, no filter and no fixed small text', () => {
    const dir = 'src/components/todo/look/';
    for (const f of readdirSync(dir)) expect(readFileSync(dir + f, 'utf8'), f).not.toMatch(/blur-|filter=|drop-shadow|text-\[\d+(\.\d+)?px\]/);
    const css = readFileSync('src/index.css', 'utf8').replace(/\r\n/g, '\n');
    const part = css.slice(css.indexOf('/* Planner, look "Samay ki Nadi"'));
    expect(part.length).toBeGreaterThan(5000);
    expect(part).not.toMatch(/filter:|blur\(/);
    for (const l of ['nadi', 'kamal']) expect(part).toContain(`html:has(.dj-${l}-page) [data-testid='dj-bottom-nav']`);
  });
});
