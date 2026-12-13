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
let backsPending = 0;
let waiting: Array<() => void> = [];
let safety = 0;

function settle() {
  backsPending = 0;
  window.clearTimeout(safety);
  const run = waiting;
  waiting = [];
  run.forEach((f) => f());
}

function removeMarker(key: string) {
  if (!hasMarker(key)) return;
  backsPending += 1;
  const onPop = () => {
    window.removeEventListener('popstate', onPop, true);
    backsPending -= 1;
    if (backsPending <= 0) settle();
  };
  window.addEventListener('popstate', onPop, true);
  // Safety net if a WebView never delivers popstate
  window.clearTimeout(safety);
  safety = window.setTimeout(settle, 700);
  history.back();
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
      if (backsPending > 0) waiting.push(push);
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
}
