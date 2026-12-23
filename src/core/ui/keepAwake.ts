// Keeps the screen on while something runs that the user follows without touching the phone (a breath practice,
// a meditation timer). In the Android app through AndroidScreenBridge, in a browser through its wake lock.
import { useEffect } from 'react';

interface WakeLock {
  release: () => Promise<void>;
}
interface ScreenBridge {
  keepOn: (on: boolean) => void;
}

const bridge = (): ScreenBridge | null => {
  const b = typeof window === 'undefined' ? null : (window as unknown as { AndroidScreenBridge?: ScreenBridge }).AndroidScreenBridge;
  return b && typeof b.keepOn === 'function' ? b : null;
};

export function useKeepAwake(active: boolean): void {
  useEffect(() => {
    if (!active) return;
    const b = bridge();
    if (b) {
      b.keepOn(true);
      return () => b.keepOn(false);
    }
    const api = (navigator as unknown as { wakeLock?: { request: (kind: 'screen') => Promise<WakeLock> } }).wakeLock;
    if (!api) return;
    let lock: WakeLock | null = null;
    let over = false;
    // The browser takes the lock away when the page is hidden: ask again when it is seen
    const ask = () => {
      if (document.visibilityState !== 'visible') return;
      api.request('screen').then(
        (l) => {
          if (over) void l.release().catch(() => {});
          else lock = l;
        },
        () => {},
      );
    };
    ask();
    document.addEventListener('visibilitychange', ask);
    return () => {
      over = true;
      document.removeEventListener('visibilitychange', ask);
      void lock?.release().catch(() => {});
    };
  }, [active]);
}

export const canBuzz = (): boolean => typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';

/** A short touch in the hand; nothing happens where the phone has none. */
export function buzz(pattern: number | number[]): void {
  try {
    if (canBuzz()) navigator.vibrate(pattern);
  } catch {
    /* not allowed before the first touch */
  }
}
