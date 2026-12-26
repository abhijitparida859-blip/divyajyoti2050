// ============================================================================
//  FOCUS TIMER OF THE PLANNER
//  It stands outside the page: a timer that runs goes on when another page is opened, and it is counted
//  from the clock, so the minutes with the screen off are not lost (a phone gives a page in the
//  background few ticks or none). Only one small beat a second runs, and only while the timer runs.
// ============================================================================
import { useSyncExternalStore } from 'react';
import { dayKey } from './todoPlanner';

export const FOCUS_LOG_KEY = 'divyajyoti_focus_seconds_v1';

export interface FocusState {
  /** The task it was started from, if any. */
  taskId: string | null;
  totalSec: number;
  leftSec: number;
  running: boolean;
  /** Seconds really spent in focus, per day. */
  secondsByDay: Record<string, number>;
}

const GHATI_SEC = 24 * 60;
/** The day's seconds are written this often while it runs, and at once when it stops. */
const SAVE_EVERY_SEC = 10;

const readLog = (): Record<string, number> => {
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(FOCUS_LOG_KEY) : null;
    const log = raw ? (JSON.parse(raw) as unknown) : null;
    return log && typeof log === 'object' ? (log as Record<string, number>) : {};
  } catch {
    return {};
  }
};

export function createFocusTimer(clock: () => number = () => Date.now()) {
  let state: FocusState = { taskId: null, totalSec: GHATI_SEC, leftSec: GHATI_SEC, running: false, secondsByDay: readLog() };
  let endsAt = 0;
  let beat: ReturnType<typeof setInterval> | null = null;
  let unsaved = 0;
  const listeners = new Set<() => void>();
  const doneListeners = new Set<() => void>();

  const set = (part: Partial<FocusState>) => {
    state = { ...state, ...part };
    listeners.forEach((f) => f());
  };
  const save = () => {
    unsaved = 0;
    if (Object.keys(state.secondsByDay).length === 0) return;
    try {
      localStorage.setItem(FOCUS_LOG_KEY, JSON.stringify(state.secondsByDay));
    } catch {
      /* storage is full or off */
    }
  };
  /** Brings the seconds up to the clock; a second belongs to the day on which it is counted. */
  const count = () => {
    if (!state.running) return;
    const leftSec = Math.min(state.leftSec, Math.max(0, Math.ceil((endsAt - clock()) / 1000)));
    const spent = state.leftSec - leftSec;
    if (spent <= 0) return;
    const day = dayKey(new Date(clock()));
    unsaved += spent;
    set({ leftSec, secondsByDay: { ...state.secondsByDay, [day]: (state.secondsByDay[day] || 0) + spent } });
    if (leftSec === 0) {
      halt();
      set({ running: false });
      save();
      doneListeners.forEach((f) => f());
    } else if (unsaved >= SAVE_EVERY_SEC) save();
  };
  const seen = () => {
    if (!document.hidden) count();
  };
  function halt() {
    if (beat !== null) clearInterval(beat);
    beat = null;
    if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', seen);
  }
  const run = () => {
    halt();
    endsAt = clock() + state.leftSec * 1000;
    beat = setInterval(count, 1000);
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', seen);
    set({ running: true });
  };
  const pause = () => {
    if (!state.running) return;
    count();
    halt();
    if (state.running) set({ running: false });
    save();
  };

  return {
    get: () => state,
    subscribe(f: () => void) {
      listeners.add(f);
      return () => {
        listeners.delete(f);
      };
    },
    /** Told when the time is over; returns the function that ends it. */
    onDone(f: () => void) {
      doneListeners.add(f);
      return () => {
        doneListeners.delete(f);
      };
    },
    start(totalSec: number, taskId: string | null) {
      pause();
      set({ totalSec, leftSec: totalSec, taskId });
      run();
    },
    /** Goes on from where it stood; at 0 it begins anew. */
    toggle() {
      if (state.running) return pause();
      if (state.leftSec === 0) set({ leftSec: state.totalSec });
      run();
    },
    reset() {
      pause();
      set({ leftSec: state.totalSec });
    },
    /** The log as it stands on the phone (after a backup was brought back). */
    reload() {
      if (!state.running) set({ secondsByDay: readLog() });
    },
  };
}

export const focusTimer = createFocusTimer();

export const useFocusTimer = (): FocusState => useSyncExternalStore(focusTimer.subscribe, focusTimer.get, focusTimer.get);
