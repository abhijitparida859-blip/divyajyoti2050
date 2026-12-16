// The months as pages of one book: the page follows the finger and swings round the spine on the
// left, like the Panchang book on a phone (maths in panjika/bookFlip.ts). A quick sideways swipe,
// the arrows or jump() turn the page too. Vertical moves still scroll the screen, and a drag
// never taps the date under the finger.
import React, { forwardRef, useCallback, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState } from 'react';
import { flipDurationMs, flipEase, flipPose, shouldCompleteDrag, type BookFlip, type FlipDir } from '../panjika/bookFlip';
import { playPageTurnSound } from '../../core/audio/pageTurnSound';
import { applyCurl, curlEase, turnMs, usePageTurn } from '../../core/ui/pageTurn';

export interface CalendarPageTurnerHandle {
  next: () => void;
  prev: () => void;
  jump: (index: number) => void;
}

interface Props {
  index: number;
  min: number;
  max: number;
  /** `live` is false for a page that is only part of the turn (no test ids, not focusable). */
  renderPage: (index: number, live: boolean) => React.ReactNode;
  onIndexChange: (index: number) => void;
}

interface Drag {
  id: number;
  x0: number;
  y0: number;
  state: 'pending' | 'drag' | 'off';
  dir: FlipDir;
  width: number;
  lastX: number;
  lastT: number;
  v: number;
}

const useIsoLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;
const reducedMotion = () =>
  typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const SHADOW = 'linear-gradient(to right, rgb(0 0 0 / 0.38), rgb(0 0 0 / 0.14) 10%, rgb(0 0 0 / 0) 32%)';
const FACE: React.CSSProperties = { backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' };

export const CalendarPageTurner = forwardRef<CalendarPageTurnerHandle, Props>(({ index, min, max, renderPage, onIndexChange }, ref) => {
  const [flip, setFlip] = useState<BookFlip | null>(null);
  const indexRef = useRef(index);
  indexRef.current = index;
  const changeRef = useRef(onIndexChange);
  changeRef.current = onIndexChange;
  const flipRef = useRef<BookFlip | null>(null);
  const idRef = useRef(0);
  const p = useRef(0);
  const raf = useRef<number | null>(null);
  const timer = useRef(0);
  const token = useRef(0);
  const queued = useRef(0);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const leafRef = useRef<HTMLDivElement | null>(null);
  const shadeRef = useRef<HTMLDivElement | null>(null);
  const castRef = useRef<HTMLDivElement | null>(null);
  const drag = useRef<Drag | null>(null);
  const swallowClick = useRef(false);
  const turnPref = usePageTurn();
  const curl = turnPref.style === 'curl';
  const curlRef = useRef(curl);
  curlRef.current = curl;
  const sizeRef = useRef({ w: 320, h: 480 });
  const flapRef = useRef<HTMLDivElement | null>(null);
  const flapShadeRef = useRef<HTMLDivElement | null>(null);
  const foldShadeRef = useRef<HTMLDivElement | null>(null);

  const paint = useCallback((v: number) => {
    const f = flipRef.current;
    if (!f || !leafRef.current) return;
    if (curlRef.current) {
      // Paper curl: the corner of the page lifts and folds over (maths in core/ui/pageTurn.ts).
      const { w, h } = sizeRef.current;
      const q = f.dir === 'next' ? v : 1 - v;
      applyCurl({ keep: leafRef.current, flap: flapRef.current, flapShade: flapShadeRef.current, foldShade: foldShadeRef.current }, q, w, h);
      if (castRef.current) {
        castRef.current.style.transform = 'none';
        castRef.current.style.opacity = '0';
      }
      return;
    }
    const pose = flipPose(v, f.dir, false);
    leafRef.current.style.transform = `rotateY(${pose.rotateDeg.toFixed(2)}deg)`;
    if (shadeRef.current) shadeRef.current.style.opacity = pose.leafShade.toFixed(3);
    if (castRef.current) {
      castRef.current.style.transform = `translateX(${(pose.castX * 100).toFixed(2)}%)`;
      castRef.current.style.opacity = pose.castOpacity.toFixed(3);
    }
  }, []);

  const stop = useCallback(() => {
    token.current += 1;
    if (raf.current !== null) cancelAnimationFrame(raf.current);
    raf.current = null;
    window.clearTimeout(timer.current);
  }, []);

  const animate = useCallback(
    (target: number, ms: number, ease: (t: number) => number, done: () => void) => {
      stop();
      const mine = token.current;
      const from = p.current;
      const finish = () => {
        if (token.current !== mine) return;
        stop();
        p.current = target;
        paint(target);
        done();
      };
      let t0: number | null = null;
      const tick = (now: number) => {
        if (token.current !== mine) return;
        if (t0 === null) t0 = now;
        const k = Math.min(1, (now - t0) / ms);
        if (k >= 1) return finish();
        p.current = from + (target - from) * ease(k);
        paint(p.current);
        raf.current = requestAnimationFrame(tick);
      };
      raf.current = requestAnimationFrame(tick);
      // If the phone pauses animation frames, the page still lands.
      timer.current = window.setTimeout(finish, ms + 400);
    },
    [paint, stop]
  );

  const begin = useCallback((to: number, mode: BookFlip['mode'], quick?: boolean) => {
    const from = indexRef.current;
    const f: BookFlip = { id: ++idRef.current, dir: to > from ? 'next' : 'prev', from, to, mode, quick };
    flipRef.current = f;
    p.current = 0;
    const box = rootRef.current?.getBoundingClientRect();
    if (box && box.width > 0) sizeRef.current = { w: box.width, h: box.height };
    setFlip(f);
    playPageTurnSound();
  }, []);

  const settle = useCallback(() => {
    flipRef.current = null;
    p.current = 0;
    const step = Math.sign(queued.current);
    if (step !== 0) {
      queued.current -= step;
      const to = indexRef.current + step;
      if (to >= min && to <= max) return begin(to, 'auto', true);
      queued.current = 0;
    }
    setFlip(null);
  }, [begin, max, min]);

  const finish = useCallback(() => {
    const f = flipRef.current;
    if (!f) return;
    indexRef.current = f.to;
    changeRef.current(f.to);
    settle();
  }, [settle]);

  useIsoLayoutEffect(() => {
    const f = flipRef.current;
    if (!flip || !f || f.id !== flip.id) return;
    paint(p.current);
    if (f.mode === 'auto') animate(1, turnMs(flipDurationMs(false, f.quick) * (curlRef.current ? 1.15 : 1)), curlRef.current ? curlEase : (t) => flipEase(t, f.dir, false), finish);
  }, [flip?.id]);

  useEffect(() => () => stop(), [stop]);

  const turnTo = useCallback(
    (to: number) => {
      const target = Math.max(min, Math.min(max, to));
      if (target === indexRef.current) return;
      if (reducedMotion()) {
        changeRef.current(target);
        return;
      }
      begin(target, 'auto');
    },
    [begin, max, min]
  );
  const step = useCallback(
    (by: 1 | -1) => {
      if (flipRef.current) queued.current = Math.max(-4, Math.min(4, queued.current + by));
      else turnTo(indexRef.current + by);
    },
    [turnTo]
  );

  useImperativeHandle(ref, () => ({
    next: () => step(1),
    prev: () => step(-1),
    jump: (i: number) => {
      queued.current = 0;
      if (flipRef.current) {
        stop();
        flipRef.current = null;
        setFlip(null);
      }
      turnTo(i);
    },
  }), [step, stop, turnTo]);

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (drag.current?.state === 'drag') return;
    drag.current = { id: e.pointerId, x0: e.clientX, y0: e.clientY, state: 'pending', dir: 'next', width: 1, lastX: e.clientX, lastT: e.timeStamp, v: 0 };
  };
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId || d.state === 'off') return;
    if (e.pointerType === 'mouse' && e.buttons === 0 && d.state !== 'drag') {
      drag.current = null;
      return;
    }
    const dx = e.clientX - d.x0;
    const dy = e.clientY - d.y0;
    if (d.state === 'pending') {
      if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) {
        d.state = 'off';
        return;
      }
      if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
      const dir: FlipDir = dx < 0 ? 'next' : 'prev';
      const to = indexRef.current + (dir === 'next' ? 1 : -1);
      if (flipRef.current || to < min || to > max) {
        d.state = 'off';
        return;
      }
      d.state = 'drag';
      d.dir = dir;
      d.width = rootRef.current?.getBoundingClientRect().width || 320;
      d.lastX = e.clientX;
      d.lastT = e.timeStamp;
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        /* capture unsupported */
      }
      if (!reducedMotion()) begin(to, 'drag');
    }
    const toward = (x: number) => (d.dir === 'next' ? -x : x);
    const dt = e.timeStamp - d.lastT;
    if (dt > 0) d.v = d.v * 0.6 + (toward(e.clientX - d.lastX) / dt) * 0.4;
    d.lastX = e.clientX;
    d.lastT = e.timeStamp;
    p.current = Math.max(0, Math.min(1, toward(dx) / d.width));
    paint(p.current);
  };
  const endPointer = (e: React.PointerEvent<HTMLDivElement>, cancelled: boolean) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    if (d.state !== 'drag') return;
    swallowClick.current = true;
    window.setTimeout(() => {
      swallowClick.current = false;
    }, 0);
    const done = !cancelled && shouldCompleteDrag(p.current, d.v);
    if (reducedMotion()) {
      if (done) turnTo(indexRef.current + (d.dir === 'next' ? 1 : -1));
      return;
    }
    const rest = done ? 1 - p.current : p.current;
    animate(done ? 1 : 0, turnMs(Math.max(140, rest * 480)), (t) => 1 - Math.pow(1 - t, 3), done ? finish : settle);
  };

  // Next: the page on screen lifts off and the next month lies under it.
  // Previous: the earlier month swings back in over the page on screen.
  const under = flip ? (flip.dir === 'next' ? flip.to : flip.from) : index;
  const leaf = flip ? (flip.dir === 'next' ? flip.from : flip.to) : null;

  return (
    <div
      ref={rootRef}
      data-testid="calendar-book"
      data-no-drag-scroll=""
      className="relative grid touch-pan-y select-none"
      style={{ perspective: '1400px' }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={(e) => endPointer(e, false)}
      onPointerCancel={(e) => endPointer(e, true)}
      onClickCapture={(e) => {
        if (!swallowClick.current) return;
        e.preventDefault();
        e.stopPropagation();
      }}
      onDragStart={(e) => e.preventDefault()}
    >
      <div className="relative min-w-0 overflow-hidden rounded-r-2xl rounded-l-md [grid-area:1/1]">
        {renderPage(under, !flip)}
        {flip && <div ref={castRef} aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ background: SHADOW }} />}
      </div>
      {leaf !== null && curl && (
        <>
          <div
            ref={leafRef}
            data-testid="calendar-book-leaf"
            data-turn-style="curl"
            aria-hidden="true"
            className="pointer-events-none relative min-w-0 overflow-hidden rounded-r-2xl rounded-l-md [grid-area:1/1]"
          >
            {renderPage(leaf, false)}
            <div ref={foldShadeRef} className="absolute inset-0" />
          </div>
          {/* The lifted corner: the back of the paper, mirrored over the fold, with its own shadow. */}
          <div aria-hidden="true" className="pointer-events-none relative min-w-0 [grid-area:1/1]" style={{ filter: 'drop-shadow(-5px 6px 9px rgb(0 0 0 / 0.38))' }}>
            <div
              ref={flapRef}
              data-testid="calendar-book-flap"
              className="absolute inset-0 overflow-hidden rounded-r-2xl rounded-l-md bg-dj-surface-2"
              style={{ transformOrigin: '0 0', visibility: 'hidden', willChange: 'transform, clip-path' }}
            >
              <div className="h-full opacity-[0.13]">
                {renderPage(leaf, false)}
              </div>
              <div ref={flapShadeRef} className="absolute inset-0" />
            </div>
          </div>
        </>
      )}
      {leaf !== null && !curl && (
        <div
          ref={leafRef}
          data-testid="calendar-book-leaf"
          aria-hidden="true"
          className="pointer-events-none min-w-0 [grid-area:1/1]"
          style={{ transformOrigin: 'left center', transformStyle: 'preserve-3d', willChange: 'transform' }}
        >
          <div className="relative h-full overflow-hidden rounded-r-2xl rounded-l-md" style={FACE}>
            {renderPage(leaf, false)}
            <div ref={shadeRef} className="absolute inset-0" style={{ opacity: 0, background: 'linear-gradient(to left, rgb(0 0 0 / 0.05), rgb(0 0 0 / 0.3))' }} />
          </div>
        </div>
      )}
    </div>
  );
});
CalendarPageTurner.displayName = 'CalendarPageTurner';
