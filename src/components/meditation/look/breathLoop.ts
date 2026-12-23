// The clock of the breath pictures. The page keeps the practice; a picture only asks where the breath is now.
import { useEffect, useRef } from 'react';
import type { BreathPhaseKind } from '../../../core/meditation/sadhanaCatalog';

export interface BreathNow {
  programId: string;
  round: number;
  kind: BreathPhaseKind;
  /** 0 … 1 of this step. */
  progress: number;
  /** 0 … 1 of the whole practice (or of the time of a plan). */
  done: number;
}
export type ReadBreath = () => BreathNow;

export const picturesHoldStill = (): boolean => {
  if (typeof document === 'undefined') return true;
  if (document.documentElement.getAttribute('data-dj-motion') === 'calm') return true;
  return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
};

/** The slow breath a picture shows while nothing runs. */
export function restingBreath(seconds: number): BreathNow {
  const s = seconds % 12;
  const at = (kind: BreathPhaseKind, progress: number): BreathNow => ({ programId: '', round: 1, kind, progress, done: 0 });
  if (s < 4.5) return at('inhale', s / 4.5);
  if (s < 5.5) return at('hold', s - 4.5);
  if (s < 11) return at('exhale', (s - 5.5) / 5.5);
  return at('holdEmpty', s - 11);
}

interface LoopOptions {
  /** Given while a practice is shown; without it the picture breathes slowly by itself. */
  read?: ReadBreath;
  paused?: boolean;
  fps?: number;
  /** Something that needs a new drawing even when nothing moves. */
  redraw?: unknown;
}

/**
 * Calls `draw` for every picture, only while `host` is on screen. With calm or reduced motion a practice is
 * still followed (it is what the user looks at) in few, plain steps, and a resting picture is drawn once.
 */
export function useBreathLoop(host: React.RefObject<Element | null>, draw: (now: BreathNow, seconds: number, still: boolean) => void, { read, paused = false, fps = 30, redraw }: LoopOptions): void {
  const drawRef = useRef(draw);
  drawRef.current = draw;
  const readRef = useRef(read);
  readRef.current = read;
  const live = Boolean(read);
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const still = picturesHoldStill();
    const start = performance.now();
    const one = (at: number) => {
      const s = (at - start) / 1000;
      drawRef.current(readRef.current ? readRef.current() : still ? { programId: '', round: 1, kind: 'hold', progress: 1, done: 0 } : restingBreath(s), still ? 0 : s, still);
    };
    one(start);
    if (paused || (still && !live)) return;
    const gap = 1000 / (still ? 8 : fps);
    let raf = 0;
    let last = start;
    let seen = true;
    const tick = (at: number) => {
      raf = requestAnimationFrame(tick);
      if (at - last < gap - 2) return;
      last = at;
      one(at);
    };
    const run = () => {
      cancelAnimationFrame(raf);
      if (seen && !document.hidden) raf = requestAnimationFrame(tick);
    };
    const io =
      typeof IntersectionObserver === 'function'
        ? new IntersectionObserver((e) => {
            seen = e[e.length - 1].isIntersecting;
            run();
          })
        : null;
    io?.observe(el);
    document.addEventListener('visibilitychange', run);
    run();
    return () => {
      cancelAnimationFrame(raf);
      io?.disconnect();
      document.removeEventListener('visibilitychange', run);
    };
  }, [host, live, paused, fps, redraw]);
}
