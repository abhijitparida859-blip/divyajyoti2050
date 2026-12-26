// ============================================================================
//  WHAT GOES ON WHEN ANOTHER PAGE IS OPENED
//  A page that is not open does no work: App.tsx takes it away. Two pages may have something the user
//  started and wants to go on: a japa that plays and counts (Mala), a meditation timer or its sound
//  (Dhyan). Such a page says so with useKeepsRunning(); it then stays, unseen, until that ends, and
//  RunningBar.tsx shows it above the bottom bar, with a button to go back and one to stop it.
//  The focus timer needs no page (core/todo/focusTimer.ts).
// ============================================================================
import { createContext, useContext, useEffect, useRef, useSyncExternalStore } from 'react';

export type SoundPage = 'mala' | 'meditation';
export interface Running {
  page: SoundPage;
  /** What runs, in the user's language. */
  title: string;
  /** Count or time left. */
  note: string;
  stop: () => void;
}

/** The last bell of a mala or a timer is still heard before its page goes. */
const LAST_BELL_MS = 9000;

let running: readonly Running[] = [];
const listeners = new Set<() => void>();
const lastBell = new Map<SoundPage, ReturnType<typeof setTimeout>>();
let ending: ReadonlySet<SoundPage> = new Set();
let staying: ReadonlySet<SoundPage> = new Set();

const tell = () => {
  staying = new Set([...running.map((r) => r.page), ...ending]);
  listeners.forEach((f) => f());
};
const subscribe = (f: () => void) => {
  listeners.add(f);
  return () => {
    listeners.delete(f);
  };
};

function put(r: Running) {
  const was = lastBell.get(r.page);
  if (was) clearTimeout(was);
  lastBell.delete(r.page);
  ending = new Set([...ending].filter((p) => p !== r.page));
  running = [...running.filter((x) => x.page !== r.page), r];
  tell();
}
function take(page: SoundPage, bell: boolean) {
  if (!running.some((r) => r.page === page) && !ending.has(page)) return;
  running = running.filter((r) => r.page !== page);
  const was = lastBell.get(page);
  if (was) clearTimeout(was);
  lastBell.delete(page);
  ending = new Set([...ending].filter((p) => p !== page));
  if (bell) {
    ending = new Set([...ending, page]);
    lastBell.set(page, setTimeout(() => take(page, false), LAST_BELL_MS));
  }
  tell();
}

/** Called by a page that may go on unseen. `what` = null: nothing of it runs. */
export function useKeepsRunning(page: SoundPage, what: { title: string; note: string } | null, stop: () => void): void {
  const stopRef = useRef(stop);
  stopRef.current = stop;
  const title = what?.title;
  const note = what?.note ?? '';
  useEffect(() => {
    if (title === undefined) take(page, true);
    else
      put({
        page,
        title,
        note,
        stop: () => {
          stopRef.current();
          take(page, false);
        },
      });
  }, [page, title, note]);
  useEffect(() => () => take(page, false), [page]);
}

export const useRunning = (): readonly Running[] => useSyncExternalStore(subscribe, () => running, () => running);
/** Pages that must not be taken away yet. */
export const useStayingPages = (): ReadonlySet<SoundPage> => useSyncExternalStore(subscribe, () => staying, () => staying);

/** True for a page that goes on unseen while another one is open. */
export const PageUnseen = createContext(false);
export const usePageUnseen = (): boolean => useContext(PageUnseen);
