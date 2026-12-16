// ============================================================================
//  BOOK TURN — turning the pages of any book in the app (Panchang book, Kundali,
//  Milan, palm report, 12-month calendar). Buttons, keys, a finger drag or a jump
//  from the contents swing the page round the spine (maths in panjika/bookFlip.ts);
//  BookStage draws it. Refs only, so 60 fps updates never re-render React.
// ============================================================================
import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { type BookFlip, type FlipDir, flipDurationMs, flipEase, flipPose, shouldCompleteDrag } from '../panjika/bookFlip';
import { applyCurl, curlEase, turnMs, usePageTurn } from '../../core/ui/pageTurn';
import { playPageTurnSound } from '../../core/audio/pageTurnSound';

type TurnRequest = { step: FlipDir } | { jump: number };
interface DragState {
  id: number;
  x0: number;
  y0: number;
  /** pending = not yet sure it is a sideways drag; off = it was a scroll (or nothing to turn). */
  state: 'pending' | 'drag' | 'off';
  dir: FlipDir;
  /** Finger travel (px) that turns the page fully. */
  span: number;
  lastX: number;
  lastT: number;
  /** Speed towards the turn, px per ms (smoothed). */
  v: number;
  animate: boolean;
}

const useIsoLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;
const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);

interface Options {
  open: boolean;
  total: number;
  /** Screen on which two pages lie side by side. */
  spreadQuery?: string;
  /** Page the book opens on. */
  startAt?: number;
  /** Another key = another book: it opens afresh. */
  bookKey?: string;
  /** False while a drag must move an enlarged page instead of turning it. */
  canDrag?: () => boolean;
}

export function useBookTurn({ open, total, spreadQuery = '(min-width: 768px)', startAt = 0, bookKey = '', canDrag }: Options) {
  const [isSpread, setIsSpread] = useState<boolean>(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function' ? window.matchMedia(spreadQuery).matches : false
  );
  const [index, setIndex] = useState(startAt);
  const [flip, setFlip] = useState<BookFlip | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const bookRef = useRef<HTMLDivElement | null>(null);

  const step = isSpread ? 2 : 1;
  const shown = Math.max(0, Math.min(index, total - 1));
  const viewStart = isSpread ? shown - (shown % 2) : shown;
  const canPrev = viewStart > 0;
  const canNext = viewStart + step < total;

  // ── Page-turn engine: refs only, so 60 fps updates never re-render React ──
  const liveRef = useRef({ viewStart, step, total, spread: isSpread });
  liveRef.current = { viewStart, step, total, spread: isSpread };
  const flipRef = useRef<BookFlip | null>(null);
  const flipIdRef = useRef(0);
  const progressRef = useRef(0);
  const rafRef = useRef<number | null>(null);
  /** Turns asked for while a page is still moving: steps (+next / −prev) or one jump. */
  const queueRef = useRef<{ steps: number; jump: number | null }>({ steps: 0, jump: null });
  const leafRef = useRef<HTMLDivElement | null>(null);
  const frontShadeRef = useRef<HTMLDivElement | null>(null);
  const backShadeRef = useRef<HTMLDivElement | null>(null);
  const castRef = useRef<HTMLDivElement | null>(null);
  const landRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<DragState | null>(null);
  const suppressClickRef = useRef(false);
  // Paper curl (Settings → Page turn) on one-page phones; a two-page spread keeps the swing.
  const turnPref = usePageTurn();
  const curlOn = turnPref.style === 'curl' && !isSpread;
  const curlRef = useRef(curlOn);
  curlRef.current = curlOn;
  const faceRef = useRef<HTMLDivElement | null>(null);
  const flapRef = useRef<HTMLDivElement | null>(null);
  const flapShadeRef = useRef<HTMLDivElement | null>(null);
  const foldShadeRef = useRef<HTMLDivElement | null>(null);
  const curlSizeRef = useRef({ id: -1, w: 320, h: 480 });

  const paint = useCallback((p: number) => {
    const f = flipRef.current;
    const leaf = leafRef.current;
    if (!f || !leaf) return;
    if (curlRef.current) {
      if (curlSizeRef.current.id !== f.id) {
        const box = leaf.getBoundingClientRect();
        curlSizeRef.current = { id: f.id, w: box.width || 320, h: box.height || 480 };
      }
      const { w, h } = curlSizeRef.current;
      leaf.style.transform = 'none';
      applyCurl({ keep: faceRef.current, flap: flapRef.current, flapShade: flapShadeRef.current, foldShade: foldShadeRef.current }, f.dir === 'next' ? p : 1 - p, w, h);
      if (castRef.current) castRef.current.style.opacity = '0';
      return;
    }
    const pose = flipPose(p, f.dir, liveRef.current.spread);
    leaf.style.transform = `rotateY(${pose.rotateDeg.toFixed(2)}deg)`;
    const shade = pose.leafShade.toFixed(3);
    if (frontShadeRef.current) frontShadeRef.current.style.opacity = shade;
    if (backShadeRef.current) backShadeRef.current.style.opacity = shade;
    if (castRef.current) {
      castRef.current.style.transform = `translateX(${(pose.castX * 100).toFixed(2)}%)`;
      castRef.current.style.opacity = pose.castOpacity.toFixed(3);
    }
    if (landRef.current) {
      landRef.current.style.transform = `translateX(${(pose.landX * 100).toFixed(2)}%)`;
      landRef.current.style.opacity = pose.landOpacity.toFixed(3);
    }
  }, []);

  const animTokenRef = useRef(0);
  const animTimerRef = useRef<number | undefined>(undefined);
  const stopAnim = useCallback(() => {
    animTokenRef.current += 1;
    if (rafRef.current !== null && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    if (typeof window !== 'undefined') window.clearTimeout(animTimerRef.current);
  }, []);

  const animateTo = useCallback(
    (target: number, duration: number, ease: (t: number) => number, onDone: () => void) => {
      stopAnim();
      const token = animTokenRef.current;
      const start = progressRef.current;
      const finish = () => {
        if (animTokenRef.current !== token) return;
        stopAnim();
        progressRef.current = target;
        paint(target);
        onDone();
      };
      if (duration <= 0 || typeof requestAnimationFrame !== 'function') {
        finish();
        return;
      }
      let t0: number | null = null;
      const tick = (now: number) => {
        if (animTokenRef.current !== token) return;
        if (t0 === null) t0 = now;
        const k = Math.min(1, (now - t0) / duration);
        if (k >= 1) {
          finish();
          return;
        }
        const p = start + (target - start) * ease(k);
        progressRef.current = p;
        paint(p);
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
      // Safety net: if the phone pauses animation frames, the page still lands.
      animTimerRef.current = window.setTimeout(finish, duration + 400);
    },
    [paint, stopAnim]
  );

  const beginFlip = useCallback((dir: FlipDir, from: number, to: number, mode: BookFlip['mode'], quick?: boolean) => {
    const f: BookFlip = { id: ++flipIdRef.current, dir, from, to, mode, quick };
    flipRef.current = f;
    progressRef.current = 0;
    setFlip(f);
    playPageTurnSound();
  }, []);

  /** Next queued turn (as the first page of its view), or null. */
  const takeQueued = useCallback((): number | null => {
    const q = queueRef.current;
    const live = liveRef.current;
    if (q.jump !== null) {
      const target = q.jump;
      q.jump = null;
      q.steps = 0;
      return target === live.viewStart ? null : target;
    }
    if (q.steps !== 0) {
      const dir = Math.sign(q.steps);
      q.steps -= dir;
      const target = live.viewStart + dir * live.step;
      if (target < 0 || target >= live.total) {
        q.steps = 0;
        return null;
      }
      return target;
    }
    return null;
  }, []);

  const runQueuedOrSettle = useCallback(() => {
    const from = liveRef.current.viewStart;
    const next = takeQueued();
    if (next !== null) beginFlip(next > from ? 'next' : 'prev', from, next, 'auto', true);
    else setFlip(null);
  }, [beginFlip, takeQueued]);

  /** The page has landed: the view moves to the new pages. */
  const finishFlip = useCallback(() => {
    const f = flipRef.current;
    if (!f) return;
    stopAnim();
    flipRef.current = null;
    progressRef.current = 0;
    liveRef.current.viewStart = f.to;
    setIndex(f.to);
    if (f.mode === 'drag') scrollRef.current?.scrollTo?.({ top: 0, left: 0 });
    runQueuedOrSettle();
  }, [runQueuedOrSettle, stopAnim]);

  /** A dragged page that was let go too early falls back flat. */
  const cancelFlip = useCallback(() => {
    stopAnim();
    flipRef.current = null;
    progressRef.current = 0;
    runQueuedOrSettle();
  }, [runQueuedOrSettle, stopAnim]);

  /** Ends any turn at once (layout change, book closed). */
  const settleNow = useCallback(() => {
    const f = flipRef.current;
    stopAnim();
    dragRef.current = null;
    queueRef.current = { steps: 0, jump: null };
    if (f && (f.mode === 'auto' || progressRef.current >= 0.5)) setIndex(f.to);
    flipRef.current = null;
    progressRef.current = 0;
    setFlip(null);
  }, [stopAnim]);

  // A new leaf is on screen: draw its first frame before the browser paints, then animate.
  useIsoLayoutEffect(() => {
    const f = flipRef.current;
    if (!flip || !f || f.id !== flip.id) return;
    paint(progressRef.current);
    if (f.mode === 'auto') {
      const spread = liveRef.current.spread;
      animateTo(1, turnMs(flipDurationMs(spread, f.quick) * (curlRef.current ? 1.15 : 1)), curlRef.current ? curlEase : (t) => flipEase(t, f.dir, spread), finishFlip);
    }
  }, [flip?.id]);

  useEffect(() => () => stopAnim(), [stopAnim]);

  const requestTurn = useCallback(
    (req: TurnRequest) => {
      const live = liveRef.current;
      if (!live.total) return;
      const normalize = (i: number) => {
        const c = Math.max(0, Math.min(live.total - 1, i));
        return live.spread ? c - (c % 2) : c;
      };
      if (flipRef.current) {
        const q = queueRef.current;
        if ('jump' in req) {
          q.jump = normalize(req.jump);
          q.steps = 0;
        } else {
          q.jump = null;
          q.steps = Math.max(-6, Math.min(6, q.steps + (req.step === 'next' ? 1 : -1)));
        }
        return;
      }
      const from = live.viewStart;
      const to = 'jump' in req ? normalize(req.jump) : from + (req.step === 'next' ? live.step : -live.step);
      if (to === from || to < 0 || to >= live.total) return;
      scrollRef.current?.scrollTo?.({ top: 0, left: 0 });
      if (prefersReducedMotion()) {
        live.viewStart = to;
        setIndex(to);
        return;
      }
      beginFlip(to > from ? 'next' : 'prev', from, to, 'auto');
    },
    [beginFlip]
  );
  const goNext = useCallback(() => requestTurn({ step: 'next' }), [requestTurn]);
  const goPrev = useCallback(() => requestTurn({ step: 'prev' }), [requestTurn]);
  const jumpTo = useCallback((target: number) => requestTurn({ jump: target }), [requestTurn]);

  // Tablet ↔ phone layout follows the window width (a turn in progress lands at once).
  useEffect(() => {
    if (!open || typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia(spreadQuery);
    // Only a real switch between one page and two pages matters (phones also fire
    // "resize" when the address bar slides, which must not stop a turn).
    const sync = () => {
      const spread = mq.matches;
      if (spread === liveRef.current.spread) return;
      if (flipRef.current) settleNow();
      setIsSpread(spread);
    };
    sync();
    mq.addEventListener?.('change', sync);
    window.addEventListener('resize', sync);
    return () => {
      mq.removeEventListener?.('change', sync);
      window.removeEventListener('resize', sync);
    };
  }, [open, settleNow, spreadQuery]);

  // A fresh book opens on its first page (or where the reader stopped).
  const startRef = useRef(startAt);
  startRef.current = startAt;
  useIsoLayoutEffect(() => {
    if (!open) return;
    settleNow();
    setIndex(startRef.current);
  }, [open, bookKey, settleNow]);

  // ── Finger drag: the page follows the finger; vertical moves still scroll the page ──
  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (dragRef.current?.state === 'drag') return;
    if (canDrag && !canDrag()) return;
    dragRef.current = {
      id: e.pointerId,
      x0: e.clientX,
      y0: e.clientY,
      state: 'pending',
      dir: 'next',
      span: 1,
      lastX: e.clientX,
      lastT: e.timeStamp,
      v: 0,
      animate: !prefersReducedMotion(),
    };
  };
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d || d.id !== e.pointerId || d.state === 'off') return;
    if (e.pointerType === 'mouse' && e.buttons === 0 && d.state !== 'drag') {
      dragRef.current = null;
      return;
    }
    const dx = e.clientX - d.x0;
    const dy = e.clientY - d.y0;
    if (d.state === 'pending') {
      if (canDrag && !canDrag()) {
        d.state = 'off';
        return;
      }
      if (!d.animate) return; // reduced motion: a plain swipe, decided when the finger lifts
      if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) {
        d.state = 'off';
        return;
      }
      if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
      const live = liveRef.current;
      const dir: FlipDir = dx < 0 ? 'next' : 'prev';
      const to = live.viewStart + (dir === 'next' ? live.step : -live.step);
      if (flipRef.current || to < 0 || to >= live.total) {
        d.state = 'off';
        return;
      }
      const width = bookRef.current?.getBoundingClientRect().width || 320;
      d.span = live.spread ? width * 0.7 : width;
      d.state = 'drag';
      d.dir = dir;
      d.lastX = e.clientX;
      d.lastT = e.timeStamp;
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        /* capture unsupported */
      }
      beginFlip(dir, live.viewStart, to, 'drag');
    }
    if (d.state === 'drag') {
      const toward = (x: number) => (d.dir === 'next' ? -x : x);
      const dt = e.timeStamp - d.lastT;
      if (dt > 0) d.v = d.v * 0.6 + (toward(e.clientX - d.lastX) / dt) * 0.4;
      d.lastX = e.clientX;
      d.lastT = e.timeStamp;
      const p = Math.max(0, Math.min(1, toward(dx) / d.span));
      progressRef.current = p;
      paint(p);
    }
  };
  const endPointer = (e: React.PointerEvent<HTMLDivElement>, cancelled: boolean) => {
    const d = dragRef.current;
    if (!d || d.id !== e.pointerId) return;
    dragRef.current = null;
    if (d.state === 'drag') {
      // The lifted finger must not also "click" a contents entry under it.
      suppressClickRef.current = true;
      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 0);
      const p = progressRef.current;
      const done = !cancelled && shouldCompleteDrag(p, d.v);
      const rest = done ? 1 - p : p;
      const ms = Math.max(140, rest * (liveRef.current.spread ? 620 : 480));
      animateTo(done ? 1 : 0, turnMs(ms), easeOutCubic, done ? finishFlip : cancelFlip);
      return;
    }
    if (d.state === 'pending' && !d.animate && !cancelled) {
      const dx = e.clientX - d.x0;
      const dy = e.clientY - d.y0;
      if (Math.abs(dx) >= 56 && Math.abs(dx) >= Math.abs(dy) * 1.5) requestTurn({ step: dx < 0 ? 'next' : 'prev' });
    }
  };

  return {
    isSpread,
    viewStart,
    flip,
    canPrev,
    canNext,
    goNext,
    goPrev,
    jumpTo,
    isDragging: () => dragRef.current?.state === 'drag',
    scrollRef,
    bookRef,
    leafRef,
    frontShadeRef,
    backShadeRef,
    castRef,
    landRef,
    curl: curlOn,
    faceRef,
    flapRef,
    flapShadeRef,
    foldShadeRef,
    /** For the scrolling area around the book. */
    dragProps: {
      onPointerDown,
      onPointerMove,
      onPointerUp: (e: React.PointerEvent<HTMLDivElement>) => endPointer(e, false),
      onPointerCancel: (e: React.PointerEvent<HTMLDivElement>) => endPointer(e, true),
      onClickCapture: (e: React.MouseEvent<HTMLDivElement>) => {
        if (!suppressClickRef.current) return;
        e.preventDefault();
        e.stopPropagation();
      },
    },
  };
}

export type BookTurn = ReturnType<typeof useBookTurn>;
