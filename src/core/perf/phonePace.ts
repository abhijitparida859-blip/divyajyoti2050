// ============================================================================
//  IS THIS PHONE SLOW? — MEASURED, NOT GUESSED
//  RAM and cores do not tell enough: many cheap phones have eight slow cores and say "4 GB". So during the
//  first openings the app looks, for four seconds in which nobody touches it, how quickly the screen gets
//  its pictures. When two of these looks find it slow, "Auto" (Settings, 3D and animation) treats the phone
//  like one with little memory from the next opening on; the look never changes while the app is in use.
//  After thirty days it looks again. "Full" and "Lite" chosen by the user are never touched.
// ============================================================================

const KEY = 'divyajyoti_phone_pace_v1';
const LOOKS = 5;
const SLOW_LOOKS = 2;
const LOOK_MS = 4000;
const AGAIN_AFTER_DAYS = 30;
/** Fewer than 28 pictures a second in the middle, or every fifth one later than 60 ms. */
const SLOW_MIDDLE_MS = 1000 / 28;
const SLOW_TAIL_MS = 60;

interface Pace {
  looks: number;
  slow: number;
  /** Day (since 1970) of the first look; everything is forgotten after AGAIN_AFTER_DAYS. */
  since: number;
}

const today = () => Math.floor(Date.now() / 86_400_000);

function read(): Pace {
  try {
    const p = JSON.parse(localStorage.getItem(KEY) || 'null') as Pace | null;
    if (p && typeof p.looks === 'number' && typeof p.slow === 'number' && today() - p.since < AGAIN_AFTER_DAYS && today() >= p.since) return p;
  } catch {
    /* storage off or unreadable: as if never measured */
  }
  return { looks: 0, slow: 0, since: today() };
}

/** Read once when the app opens: what is measured now counts from the next opening on. */
let slowAtStart: boolean | null = null;
export function isMeasuredSlow(): boolean {
  if (typeof localStorage === 'undefined') return false;
  slowAtStart ??= read().slow >= SLOW_LOOKS;
  return slowAtStart;
}

/** True when these gaps between pictures (ms) belong to a phone that cannot keep up. */
export function isSlowPace(gaps: readonly number[]): boolean {
  if (gaps.length < 10) return true;
  const sorted = [...gaps].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)] > SLOW_MIDDLE_MS || sorted[Math.floor(sorted.length * 0.8)] > SLOW_TAIL_MS;
}

/** One look of four seconds; it is thrown away when the user touches the phone or leaves the app. */
export function measurePace(): void {
  const pace = read();
  if (pace.looks >= LOOKS || pace.slow >= SLOW_LOOKS || document.hidden) return;
  const gaps: number[] = [];
  const began = performance.now();
  let last = 0;
  let spoilt = false;
  const spoil = () => {
    spoilt = true;
  };
  const events = ['touchstart', 'pointerdown', 'wheel', 'keydown', 'scroll'] as const;
  events.forEach((e) => window.addEventListener(e, spoil, { passive: true, capture: true }));
  document.addEventListener('visibilitychange', spoil);
  const beat = (now: number) => {
    if (last) gaps.push(now - last);
    last = now;
    if (!spoilt && now - began < LOOK_MS) {
      requestAnimationFrame(beat);
      return;
    }
    events.forEach((e) => window.removeEventListener(e, spoil, { capture: true }));
    document.removeEventListener('visibilitychange', spoil);
    if (spoilt) return;
    try {
      localStorage.setItem(KEY, JSON.stringify({ looks: pace.looks + 1, slow: pace.slow + (isSlowPace(gaps) ? 1 : 0), since: pace.since }));
    } catch {
      /* storage full or off */
    }
  };
  requestAnimationFrame(beat);
}
