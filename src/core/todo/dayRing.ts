// The 24-hour ring round the Planner watch ("Rajsi Ghadi", owner's pick, Dec 2026): noon on top,
// midnight at the bottom, clockwise. Only sums here, no React, so every rule is easy to test.
import {
  evaluateTaskTimeSafety,
  formatMinutesTo12hTime,
  timeStrToMinutes,
  type DayWindows,
  type LiveAstroChronometry,
} from './todoPlanner';

export const DAY_MIN = 1440;
/** The ring is drawn in a square of this many units. */
export const RING_BOX = 360;

const wrap = (m: number) => ((m % DAY_MIN) + DAY_MIN) % DAY_MIN;

/** Degrees from the top, clockwise: 12 noon = 0, 6 PM = 90, midnight = 180, 6 AM = 270. */
export function ringAngle(minutes: number): number {
  return (wrap(minutes) / 4 + 180) % 360;
}

export function ringPoint(minutes: number, r: number, c = RING_BOX / 2): { x: number; y: number } {
  const a = (ringAngle(minutes) * Math.PI) / 180;
  return { x: c + r * Math.sin(a), y: c - r * Math.cos(a) };
}

/** The time under a finger, dx / dy measured from the middle of the ring. */
export function minutesAt(dx: number, dy: number, step = 5): number {
  const deg = (Math.atan2(dx, -dy) * 180) / Math.PI;
  return wrap(Math.round(((deg + 180) * 4) / step) * step);
}

/** SVG path of the arc from one time to another, clockwise. */
export function ringArc(from: number, to: number, r: number): string {
  const len = to - from >= DAY_MIN ? DAY_MIN - 0.01 : wrap(to - from);
  if (len <= 0) return '';
  const a = ringPoint(from, r);
  const b = ringPoint(from + len, r);
  const n = (v: number) => v.toFixed(2);
  return `M${n(a.x)} ${n(a.y)}A${r} ${r} 0 ${len > DAY_MIN / 2 ? 1 : 0} 1 ${n(b.x)} ${n(b.y)}`;
}

export interface RingSegment {
  from: number;
  to: number;
  /** muhurta = Brahma, Abhijit, Vijaya, Godhuli; choghadiya = a good Choghadiya; avoid = Rahu Kaal or Yamagandam. */
  kind: 'muhurta' | 'choghadiya' | 'avoid';
}

/**
 * Good and bad parts of the day, judged by the very rule that names a task's time good or bad
 * (evaluateTaskTimeSafety), so the ring and the words can never disagree.
 */
export function ringSegments(w: DayWindows, chrono?: LiveAstroChronometry): RingSegment[] {
  const cuts = new Set<number>([0, DAY_MIN]);
  const add = (m: number) => {
    if (m > 0 && m < DAY_MIN) cuts.add(Math.ceil(m));
  };
  for (const p of [w.brahma, w.abhijit, w.vijaya, w.godhuli, w.rahu, w.yamaganda]) {
    add(timeStrToMinutes(p.start));
    add(timeStrToMinutes(p.end));
  }
  for (const s of chrono?.dayChoghadiya ?? []) {
    add(s.startMin);
    add(s.endMin);
  }
  const edges = [...cuts].sort((a, b) => a - b);
  const out: RingSegment[] = [];
  for (let i = 0; i < edges.length - 1; i++) {
    const from = edges[i];
    const to = edges[i + 1];
    const v = evaluateTaskTimeSafety(formatMinutesTo12hTime(from), w, chrono);
    const kind: RingSegment['kind'] | null =
      v?.reasonKey === 'rahu' || v?.reasonKey === 'yamaganda'
        ? 'avoid'
        : v?.level === 'auspicious'
          ? v.reasonKey === 'choghadiya_shubh'
            ? 'choghadiya'
            : 'muhurta'
          : null;
    if (!kind) continue;
    const last = out[out.length - 1];
    if (last && last.kind === kind && last.to === from) last.to = to;
    else out.push({ from, to, kind });
  }
  return out;
}

export interface NextAvoid {
  key: 'rahu' | 'yamaganda';
  start: string;
}

/** The first Rahu Kaal or Yamagandam that begins after this minute of the day (null if none is left). */
export function nextAvoidAfter(minutes: number, w: DayWindows): NextAvoid | null {
  const list = (
    [
      { key: 'rahu', start: w.rahu.start },
      { key: 'yamaganda', start: w.yamaganda.start },
    ] as NextAvoid[]
  )
    .map((x) => ({ ...x, m: timeStrToMinutes(x.start) }))
    .filter((x) => x.m > minutes)
    .sort((a, b) => a.m - b.m);
  return list[0] ? { key: list[0].key, start: list[0].start } : null;
}

export interface RingBadge {
  /** Where the badge sits (middle of its tasks). */
  minutes: number;
  ids: string[];
}

/** Tasks closer than `gap` minutes share one badge, also round midnight, so badges never hide each other. */
export function groupBadges(items: Array<{ id: string; minutes: number }>, gap = 44): RingBadge[] {
  const sorted = items.filter((i) => i.minutes >= 0).sort((a, b) => a.minutes - b.minutes);
  const groups: Array<{ at: number[]; ids: string[] }> = [];
  const mid = (at: number[]) => at.reduce((s, m) => s + m, 0) / at.length;
  for (const it of sorted) {
    const last = groups[groups.length - 1];
    if (last && it.minutes - mid(last.at) < gap) {
      last.at.push(it.minutes);
      last.ids.push(it.id);
    } else groups.push({ at: [it.minutes], ids: [it.id] });
  }
  if (groups.length > 1) {
    const first = groups[0];
    const last = groups[groups.length - 1];
    if (mid(first.at) + DAY_MIN - mid(last.at) < gap) {
      last.at.push(...first.at.map((m) => m + DAY_MIN));
      last.ids.push(...first.ids);
      groups.shift();
    }
  }
  return groups.map((g) => ({ minutes: wrap(Math.round(mid(g.at))), ids: g.ids }));
}

/** Time a new task starts with: the next quarter hour that is at least ten minutes away, never past midnight. */
export function firstFreeTime(now: Date): number {
  const m = now.getHours() * 60 + now.getMinutes();
  return Math.min(DAY_MIN - 5, Math.ceil((m + 10) / 15) * 15);
}

export function dayPeriodWord(hours: number, lang: 'or' | 'hi' | 'en'): string {
  if (lang === 'en') return hours >= 12 ? 'PM' : 'AM';
  if (hours >= 4 && hours < 7) return lang === 'or' ? 'ପ୍ରାତଃ' : 'प्रातः';
  if (hours >= 7 && hours < 12) return lang === 'or' ? 'ପୂର୍ବାହ୍ନ' : 'पूर्वाह्न';
  if (hours >= 12 && hours < 17) return lang === 'or' ? 'ଅପରାହ୍ନ' : 'अपराह्न';
  if (hours >= 17 && hours < 20) return lang === 'or' ? 'ସନ୍ଧ୍ୟା' : 'संध्या';
  return lang === 'or' ? 'ରାତ୍ରି' : 'रात्रि';
}

/** "11:15" of a minute of the day, for the big digits (12-hour clock, no AM / PM). */
export function clockDigits(minutes: number): string {
  const m = wrap(Math.round(minutes));
  return `${Math.floor(m / 60) % 12 || 12}:${String(m % 60).padStart(2, '0')}`;
}

/** The longest part of a good time that lies outside Rahu Kaal and Yamagandam; null when under five minutes are left. */
export function goodPart(w: DayWindows, from: number, to: number): { from: number; to: number } | null {
  let parts = [{ from, to }];
  for (const bad of [w.rahu, w.yamaganda]) {
    const a = timeStrToMinutes(bad.start);
    const b = timeStrToMinutes(bad.end);
    if (a < 0 || b < 0) continue;
    parts = parts.flatMap((p) =>
      b <= p.from || a >= p.to ? [p] : [{ from: p.from, to: a }, { from: b, to: p.to }].filter((x) => x.to > x.from)
    );
  }
  const best = parts.sort((x, y) => y.to - y.from - (x.to - x.from))[0];
  return best && best.to - best.from >= 5 ? best : null;
}
