// ============================================================================
//  MOVING PICTURES THAT ASK FOR A FRAME ONLY WHEN ONE IS DUE
//  A loop that asks for every frame and then skips most of them still wakes the page 60 to 120 times
//  a second. Here the pause between two pictures is slept through, and only then a frame is asked for.
// ============================================================================
import { watchSeen } from './pageLife';

export interface FrameLoop {
  start(): void;
  stop(): void;
}

/** Calls `draw` about every `gapMs` while it runs (0 = every frame of the screen). */
export function frameLoop(draw: (now: number) => void, gapMs: number | (() => number)): FrameLoop {
  let raf = 0;
  let sleep = 0;
  let on = false;
  const gap = () => (typeof gapMs === 'function' ? gapMs() : gapMs);
  const ask = () => {
    sleep = 0;
    raf = requestAnimationFrame(tick);
  };
  function tick(now: number) {
    raf = 0;
    if (!on) return;
    draw(now);
    if (!on) return;
    // The frame itself comes up to one screen beat later, so the sleep ends a little early
    const rest = gap() - (performance.now() - now) - 12;
    if (rest > 6) sleep = window.setTimeout(ask, rest);
    else ask();
  }
  return {
    start() {
      if (on) return;
      on = true;
      ask();
    },
    stop() {
      on = false;
      if (raf) cancelAnimationFrame(raf);
      if (sleep) window.clearTimeout(sleep);
      raf = 0;
      sleep = 0;
    },
  };
}

/** Runs a loop only while `el` is really seen (pageLife.ts); returns the function that ends it. */
export function loopWhileSeen(el: Element, draw: (now: number) => void, gapMs: number | (() => number), margin = 0): () => void {
  const loop = frameLoop(draw, gapMs);
  const unwatch = watchSeen(el, (seen) => (seen ? loop.start() : loop.stop()), margin);
  return () => {
    unwatch();
    loop.stop();
  };
}
