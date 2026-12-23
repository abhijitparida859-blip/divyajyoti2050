// ============================================================================
//  STARFIELD CANVAS — live drifting stars with an occasional shooting star
//  • Fills its parent (absolute inset-0); put it first inside a `relative` card.
//  • Colour is --dj-star: warm white in dark themes, gold in light themes.
//  • Light on battery: about 30 frames a second, stops when the card is off screen or
//    the app is in the background, and holds still (no meteors) for reduced motion,
//    3D "Lite" and low-end phones (html[data-dj-motion='calm']).
// ============================================================================
import React, { useEffect, useRef } from 'react';
import {
  createOrbitStars,
  createStars,
  drawStarfield,
  driftStars,
  nextMeteorDelay,
  seededRandom,
  spawnMeteor,
  starCountFor,
  stepMeteor,
  type FieldStar,
  type Meteor,
  type StarFocus,
} from '../../core/ui/starfield';

export interface StarfieldCanvasProps {
  seed?: number;
  /** 0–1 overall brightness (light themes are drawn a little stronger automatically). */
  strength?: number;
  className?: string;
  testId?: string;
  /** Optional element (the watch dial) that a ring of stars slowly circles. */
  focusRef?: React.RefObject<HTMLElement | null>;
}

const FRAME_MS = 1000 / 30;

/** Read on the canvas itself: a page look (velvet, night) sets its own star colour. */
function readStarColour(el: Element): string {
  if (typeof getComputedStyle !== 'function') return '255 233 168';
  const v = getComputedStyle(el).getPropertyValue('--dj-star').trim();
  return v || '255 233 168';
}

function motionIsCalm(): boolean {
  if (typeof document === 'undefined') return true;
  if (document.documentElement.getAttribute('data-dj-motion') === 'calm') return true;
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
    : false;
}

function isLightMode(el: Element): boolean {
  return document.documentElement.getAttribute('data-dj-mode') === 'light' && !el.closest('.dj-ghadi');
}

export const StarfieldCanvas: React.FC<StarfieldCanvasProps> = ({
  seed = 7,
  strength = 0.9,
  className = '',
  testId = 'starfield',
  focusRef,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let field = createStars(seed, 30);
    const ring: FieldStar[] = focusRef ? createOrbitStars(seed, 24) : [];
    let stars = [...ring, ...field];
    let focus: StarFocus | null = null;
    let meteors: Meteor[] = [];
    const rnd = seededRandom(seed * 31 + 5);
    let nextMeteorAt = 1.5 + rnd() * 2;
    let colour = readStarColour(canvas);
    let calm = motionIsCalm();
    let light = isLightMode(canvas);
    let visible = true;
    let raf = 0;
    let last = 0;
    let clock = 0;

    const paint = () => {
      drawStarfield(ctx, width, height, stars, meteors, clock, colour, light ? Math.min(1, strength * 1.15) : strength, focus);
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const w = Math.round(rect.width);
      const h = Math.round(rect.height);
      if (w <= 0 || h <= 0) return;
      const dpr = Math.min(typeof window !== 'undefined' && window.devicePixelRatio ? window.devicePixelRatio : 1, calm ? 1.5 : 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (starCountFor(w, h) !== field.length) {
        field = createStars(seed, starCountFor(w, h));
        stars = [...ring, ...field];
      }
      const dial = focusRef?.current;
      if (dial) {
        const d = dial.getBoundingClientRect();
        focus = d.width > 0 ? { x: d.left - rect.left + d.width / 2, y: d.top - rect.top + d.height / 2, r: d.width / 2 } : null;
      }
      width = w;
      height = h;
      paint();
    };

    const loop = (now: number) => {
      raf = 0;
      if (!visible || calm) return;
      if (!last) last = now;
      const elapsed = now - last;
      if (elapsed >= FRAME_MS) {
        const dt = Math.min(0.1, elapsed / 1000);
        last = now;
        clock += dt;
        driftStars(stars, dt);
        meteors = meteors.filter(m => stepMeteor(m, dt));
        if (clock >= nextMeteorAt && width > 0) {
          meteors.push(spawnMeteor(rnd, width, height, focus));
          nextMeteorAt = clock + nextMeteorDelay(rnd);
        }
        paint();
      }
      raf = requestAnimationFrame(loop);
    };

    const start = () => {
      if (raf || calm || !visible) return;
      last = 0;
      raf = requestAnimationFrame(loop);
    };
    const stop = () => {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    };

    resize();
    start();

    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(resize) : null;
    ro?.observe(canvas);
    if (focusRef?.current) ro?.observe(focusRef.current);

    const io =
      typeof IntersectionObserver === 'function'
        ? new IntersectionObserver(entries => {
            const onScreen = entries.some(e => e.isIntersecting);
            visible = onScreen && !document.hidden;
            if (visible) start();
            else stop();
          })
        : null;
    io?.observe(canvas);

    const onVisibility = () => {
      visible = !document.hidden;
      if (visible) start();
      else stop();
    };
    document.addEventListener('visibilitychange', onVisibility);

    // Theme, 3D quality or motion setting changed: new colour, maybe hold still.
    const mo =
      typeof MutationObserver === 'function'
        ? new MutationObserver(() => {
            colour = readStarColour(canvas);
            light = isLightMode(canvas);
            const nowCalm = motionIsCalm();
            if (nowCalm !== calm) {
              calm = nowCalm;
              if (calm) {
                stop();
                meteors = [];
              } else start();
            }
            paint();
          })
        : null;
    mo?.observe(document.documentElement, { attributes: true, attributeFilter: ['data-dj-mode', 'data-dj-theme', 'data-dj-motion'] });

    return () => {
      stop();
      ro?.disconnect();
      io?.disconnect();
      mo?.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [seed, strength, focusRef]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      data-testid={testId}
      data-dj-decor="starfield"
      className={`pointer-events-none absolute inset-0 h-full w-full ${className}`}
    />
  );
};
