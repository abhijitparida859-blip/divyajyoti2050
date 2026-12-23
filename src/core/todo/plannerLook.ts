// The three looks of the Planner (owner's choice, 23 Dec 2026: all three stay, the user picks):
// "Rajsi Ghadi" (default: the watch with the gold day ring), "Samay ki Nadi" (the day is a river, every task
// a lamp on it) and "Kamal Sarovar" (the day is a lotus, every task a petal). A look only draws: tasks,
// alarms and tools stand once in SmartVedicTodo. No React here, so every rule is easy to test.
import { DAY_MIN, type RingSegment } from './dayRing';

export type PlannerLook = 'ghadi' | 'nadi' | 'kamal';
export const PLANNER_LOOKS: readonly PlannerLook[] = ['ghadi', 'nadi', 'kamal'];
export const PLANNER_LOOK_KEY = 'divyajyoti_planner_look_v1';
export const DEFAULT_PLANNER_LOOK: PlannerLook = 'ghadi';

export function loadPlannerLook(): PlannerLook {
  try {
    const v = (typeof localStorage !== 'undefined' ? localStorage.getItem(PLANNER_LOOK_KEY) : null) ?? '';
    return (PLANNER_LOOKS as readonly string[]).includes(v) ? (v as PlannerLook) : DEFAULT_PLANNER_LOOK;
  } catch {
    return DEFAULT_PLANNER_LOOK;
  }
}

export function savePlannerLook(look: PlannerLook): void {
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(PLANNER_LOOK_KEY, look);
  } catch {
    /* storage blocked: the look is kept for this visit only */
  }
}

// ---- The day's tasks in a picture
export interface PictureTask {
  id: string;
  /** Minute of the day; -1 when the task has no time. */
  minutes: number;
  done: boolean;
}

const byTime = (a: PictureTask, b: PictureTask) => (a.minutes < 0 ? DAY_MIN : a.minutes) - (b.minutes < 0 ? DAY_MIN : b.minutes);

/**
 * Tasks in the order of the clock (those without a time last), no more than the picture has room for.
 * What must go: finished ones first, the oldest of them, then the open ones that are furthest away.
 * The last `keepDone` finished ones stay, so a full day still shows that something is done.
 */
export function pickForPicture<T extends PictureTask>(items: T[], max: number, keepDone = 0): { shown: T[]; more: number } {
  const all = [...items].sort(byTime);
  let shown = all;
  while (shown.length > max) {
    const done = shown.filter((x) => x.done).length;
    const lastOpen = shown.map((x) => !x.done).lastIndexOf(true);
    const at = done > keepDone || lastOpen < 0 ? shown.findIndex((x) => x.done) : lastOpen;
    shown = shown.filter((_, k) => k !== at);
  }
  return { shown, more: all.length - shown.length };
}

/** Lamps or petals of a day. Above `max` they stand for a share of the day; full only when all is done. */
export function countForPicture(done: number, total: number, max: number): { lit: number; all: number } {
  if (total <= max) return { lit: Math.min(done, total), all: total };
  const share = Math.round((done / total) * max);
  return { lit: done >= total ? max : Math.min(max - 1, done > 0 ? Math.max(1, share) : 0), all: max };
}

// ---- Good and bad parts of the day in words
/** Good parts that touch each other are one good time for the reader. */
export function goodStretches(segments: RingSegment[]): Array<{ from: number; to: number }> {
  const out: Array<{ from: number; to: number }> = [];
  for (const s of segments) {
    if (s.kind === 'avoid') continue;
    const last = out[out.length - 1];
    if (last && last.to === s.from) last.to = s.to;
    else out.push({ from: s.from, to: s.to });
  }
  return out;
}

export interface NowLine {
  kind: 'good' | 'avoid' | 'plain';
  /** End of the good or bad part that is running. */
  until: number | null;
  /** Start of the next good part of today. */
  nextGood: number | null;
}

export function nowLine(segments: RingSegment[], now: number): NowLine {
  const good = goodStretches(segments);
  const nextGood = good.find((g) => g.from > now)?.from ?? null;
  const running = good.find((g) => g.from <= now && now < g.to);
  if (running) return { kind: 'good', until: running.to, nextGood };
  const bad = segments.find((s) => s.kind === 'avoid' && s.from <= now && now < s.to);
  return bad ? { kind: 'avoid', until: bad.to, nextGood } : { kind: 'plain', until: null, nextGood };
}

// ---- Samay ki Nadi: the Sun (by night the Moon) is pulled along its way
export interface SkyPlace {
  night: boolean;
  /** 0 = rises, 1 = sets. */
  t: number;
}

export function skyPlace(minutes: number, sunrise: number, sunset: number): SkyPlace {
  if (minutes >= sunrise && minutes <= sunset) return { night: false, t: (minutes - sunrise) / Math.max(1, sunset - sunrise) };
  const len = Math.max(1, DAY_MIN - (sunset - sunrise));
  return { night: true, t: ((minutes - sunset + DAY_MIN) % DAY_MIN) / len };
}

/** The time under the finger; it never leaves the day (or the night) that is shown. */
export function skyTime(t: number, night: boolean, sunrise: number, sunset: number, step = 5): number {
  const from = night ? sunset + 1 : sunrise;
  const to = night ? sunrise + DAY_MIN - 1 : sunset;
  const raw = from + Math.min(1, Math.max(0, t)) * (to - from);
  const lo = Math.ceil(from / step) * step;
  const hi = Math.floor(to / step) * step;
  return Math.min(hi, Math.max(lo, Math.round(raw / step) * step)) % DAY_MIN;
}

/** The coloured parts of that way, as shares 0..1. */
export function skySegments(segments: RingSegment[], night: boolean, sunrise: number, sunset: number): Array<{ a: number; b: number; good: boolean }> {
  const from = night ? sunset : sunrise;
  const to = night ? sunrise + DAY_MIN : sunset;
  const out: Array<{ a: number; b: number; good: boolean }> = [];
  for (const s of segments) {
    for (const shift of night ? [0, DAY_MIN] : [0]) {
      const a = Math.max(from, s.from + shift);
      const b = Math.min(to, s.to + shift);
      if (b - a > 0.5) out.push({ a: (a - from) / (to - from), b: (b - from) / (to - from), good: s.kind !== 'avoid' });
    }
  }
  return out.sort((x, y) => x.a - y.a);
}

// ---- Kamal Sarovar: twelve petals, one for each hour, twelve o'clock on top
/** Hour of the day on each petal: 6 AM to 5 PM by day, 6 PM to 5 AM by night. */
export function petalHours(night: boolean): number[] {
  return Array.from({ length: 12 }, (_, i) => (i < 6 ? i + (night ? 0 : 12) : i + (night ? 12 : 0)));
}
export const isNightHour = (hour: number): boolean => hour < 6 || hour >= 18;

export interface HourTone {
  /** What the larger part of the hour is. */
  tone: 'good' | 'avoid' | null;
  /** Time a touch on the petal gives: in a good hour the first good minute, else the full hour. */
  at: number;
}

export function hourTone(segments: RingSegment[], hour: number, step = 5): HourTone {
  const h0 = hour * 60;
  const h1 = h0 + 60;
  const part = (s: { from: number; to: number }) => ({ from: Math.max(h0, s.from), to: Math.min(h1, s.to) });
  const inHour = (list: Array<{ from: number; to: number }>) => list.map(part).filter((p) => p.to > p.from);
  const sum = (list: Array<{ from: number; to: number }>) => list.reduce((n, p) => n + p.to - p.from, 0);
  const bad = inHour(segments.filter((s) => s.kind === 'avoid'));
  if (sum(bad) >= 30) return { tone: 'avoid', at: h0 };
  const good = inHour(goodStretches(segments));
  if (sum(good) < 30) return { tone: null, at: h0 };
  const best = [...good].sort((x, y) => y.to - y.from - (x.to - x.from))[0];
  const at = Math.ceil(best.from / step) * step;
  return { tone: 'good', at: at < best.to ? at : best.from };
}
