// ============================================================================
//  BACK BUTTON CLOSES WHAT IS OPEN
//  While `active`, the history carries a marker, so Android back (or browser back) calls
//  `onClose` instead of leaving the page. Closing in any other way (✕, Esc, a button) only
//  needs to set `active` to false: the marker is then removed here.
//  Screens may lie on top of each other, each with its own key.
// ============================================================================
import { useEffect, useRef } from 'react';

type State = Record<string, unknown> | null;
const hasMarker = (key: string) => Boolean((history.state as State)?.[key]);

// history.back() is asynchronous. A marker pushed before it lands would be the one removed,
// so pushes wait until our own step back has arrived.
let removals = 0;
let stepping = false;
let waiting: Array<() => void> = [];

/** Screens closed in the same update go back together, in one step. */
function removeMarker(key: string) {
  if (!hasMarker(key)) return;
  removals += 1;
  if (removals > 1) return;
  stepping = true;
  queueMicrotask(() => {
    const count = removals;
    removals = 0;
    let safety = 0;
    const settle = () => {
      window.clearTimeout(safety);
      window.removeEventListener('popstate', settle, true);
      if (!stepping) return;
      stepping = false;
      const run = waiting;
      waiting = [];
      run.forEach((f) => f());
    };
    window.addEventListener('popstate', settle, true);
    // Safety net if a WebView never delivers popstate
    safety = window.setTimeout(settle, 700);
    history.go(-count);
  });
}

export function useBackToClose(active: boolean, key: string, onClose: () => void): void {
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const pushedRef = useRef(false);

  useEffect(() => {
    if (!active || typeof window === 'undefined' || typeof history === 'undefined') return;
    let alive = true;
    const push = () => {
      if (!alive) return;
      try {
        if (!hasMarker(key)) history.pushState({ ...((history.state as State) || {}), [key]: true }, '');
        pushedRef.current = true;
      } catch {
        /* history unavailable */
      }
    };
    // After every effect of this update: a screen that closes in the same update steps back first
    queueMicrotask(() => {
      if (stepping) waiting.push(push);
      else push();
    });
    const onPop = () => {
      if (!pushedRef.current || hasMarker(key)) return; // another screen on top was closed
      pushedRef.current = false;
      closeRef.current();
    };
    window.addEventListener('popstate', onPop);
    return () => {
      alive = false;
      window.removeEventListener('popstate', onPop);
    };
  }, [active, key]);

  useEffect(() => {
    if (active || !pushedRef.current) return;
    pushedRef.current = false;
    removeMarker(key);
  }, [active, key]);

  // Taken off the page while still open (its owner stopped drawing it): the step goes too
  useEffect(
    () => () => {
      if (!pushedRef.current) return;
      pushedRef.current = false;
      removeMarker(key);
    },
    [key],
  );
}
