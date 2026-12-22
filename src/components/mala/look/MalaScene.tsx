// The moving picture of a Jap Mala look. It only shows the count it is given: it never counts by itself.
import React, { useEffect, useLayoutEffect, useRef } from 'react';
import { malaRound, type FlowerSet, type MalaLook } from '../../../core/japa/malaLook';
import type { MalaSkinId } from '../../../core/japa/vedicMalaSkins';
import { getSafePixelRatio } from '../../../core/ui/appearance';
import { MalaPainter, PAGE_W, STAGE } from './malaPainter';

const STEP_MS = 360;
const END_MS = 1100;

const holdsStill = (): boolean => {
  if (typeof document === 'undefined') return true;
  if (document.documentElement.getAttribute('data-dj-motion') === 'calm') return true;
  return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
};

/** Steps in a row that this phone drew too slowly. After three the picture stops walking and jumps to each bead,
    as it does with calm motion, so that a weak phone never falls behind the thumb. */
const SLOW_FRAME_MS = 55;
let slowSteps = 0;

export interface MalaSceneProps {
  look: MalaLook;
  dark: boolean;
  eyes?: boolean;
  skin: MalaSkinId;
  flowers: FlowerSet;
  count: number;
  target: number;
  className?: string;
}

export const MalaScene: React.FC<MalaSceneProps> = ({ look, dark, eyes = false, skin, flowers, count, target, className }) => {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const run = useRef<{ painter: MalaPainter; at: number; end: number; frame: number; kind: string; before: number } | null>(null);

  const useLayout = typeof window === 'undefined' ? useEffect : useLayoutEffect;
  useLayout(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const painter = new MalaPainter(canvas, () => run.current?.painter.draw(run.current.at, run.current.end));
    const fit = () => {
      const w = canvas.clientWidth;
      const r = run.current;
      if (!w || !r) return;
      painter.resize(w, getSafePixelRatio(2, 1.5), look);
      painter.draw(r.at, r.end);
    };
    run.current = { painter, at: -1, end: 0, frame: 0, kind: '', before: 0 };
    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(fit) : null;
    ro?.observe(canvas);
    painter.resize(canvas.clientWidth || PAGE_W, getSafePixelRatio(2, 1.5), look);
    return () => {
      ro?.disconnect();
      if (run.current) cancelAnimationFrame(run.current.frame);
      run.current = null;
    };
  }, [look]);

  useLayout(() => {
    const r = run.current;
    if (!r) return;
    const round = malaRound(count, target);
    r.painter.set({ look, dark, eyes, skin, flowers, ...round });
    const kind = `${look}|${target}`;
    const wasEnd = r.end;
    const same = r.kind === kind && r.at >= 0;
    // One japa more: the picture walks there. Anything else (start over, another target, a new round) is shown at once
    let from = same && round.before === r.before ? r.at : round.before === r.before + 1 && same && round.pos === 1 ? 0 : -1;
    r.kind = kind;
    r.before = round.before;
    cancelAnimationFrame(r.frame);
    const goal = round.pos;
    const endGoal = round.done ? 1 : 0;
    if (holdsStill() || slowSteps >= 3 || from < 0 || goal < from || goal - from > 3) {
      r.at = goal;
      r.end = endGoal;
      r.painter.draw(r.at, r.end);
      return;
    }
    if (goal === from && endGoal === wasEnd) {
      r.painter.draw(r.at, r.end);
      return;
    }
    // Counting faster than the picture: it never lags more than one bead behind
    from = Math.max(from, goal - 1);
    const t0 = performance.now();
    let frames = 0;
    const tick = (now: number) => {
      const cur = run.current;
      if (!cur) return;
      frames++;
      const u = Math.min(1, Math.max(0, (now - t0) / STEP_MS));
      cur.at = u >= 1 ? goal : from + (goal - from) * (1 - Math.pow(1 - u, 3));
      cur.end = endGoal ? Math.min(1, Math.max(wasEnd, (now - t0 - STEP_MS * 0.6) / END_MS)) : 0;
      cur.painter.draw(cur.at, cur.end);
      if (u < 1 || cur.end < endGoal) cur.frame = requestAnimationFrame(tick);
      else slowSteps = (now - t0) / frames > SLOW_FRAME_MS ? slowSteps + 1 : 0;
    };
    r.at = from;
    r.end = endGoal ? wasEnd : 0;
    r.frame = requestAnimationFrame(tick);
  }, [look, dark, eyes, skin, flowers, count, target]);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      data-testid="mala-look-scene"
      className={`pointer-events-none block w-full ${className ?? ''}`}
      style={{ aspectRatio: `${PAGE_W} / ${STAGE[look].height}` }}
    />
  );
};
