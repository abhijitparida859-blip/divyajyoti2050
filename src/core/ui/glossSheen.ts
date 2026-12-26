// ============================================================================
//  THE LIGHT THAT GLIDES OVER THE CARDS (.dj-gloss)
//  It used to be an endless CSS animation: every card of the page was painted anew at every frame of
//  the screen, also the cards below the fold and those whose light had already passed. Measured on the
//  Calendar with a slowed processor, that alone kept the phone busy four fifths of the time.
//  Now a third of the cards gets its light every 2.5 seconds, as before, but only those that are really
//  seen, in 72 steps, and between two sweeps nothing runs. A weak phone, "Lite" and reduced motion keep
//  the light standing still.
// ============================================================================
import { isCovered } from '../perf/pageLife';

export const SHEEN = { turnMs: 2500, sweepMs: 3000, steps: 72, from: '-30%', to: '130%', ease: 'cubic-bezier(0.45, 0, 0.25, 1)' } as const;

/** The three groups follow one another, so a slow wave of light runs down the page. */
export const SHEEN_GROUPS = ['.dj-gloss:nth-child(3n + 1)', '.dj-gloss:nth-child(3n + 2)', '.dj-gloss:nth-child(3n + 3)'] as const;

export function sheenRests(): boolean {
  const d = document.documentElement.dataset;
  if (d.djMotion === 'calm' || d.dj3d === 'lite') return true;
  return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Lets the light pass once over the cards of a group that are on screen. */
export function sweep(group: string): number {
  let n = 0;
  document.querySelectorAll<HTMLElement>(group).forEach((card) => {
    if (card.classList.contains('dj-gloss-still') || card.closest('.dj-lens-stage')) return;
    const r = card.getBoundingClientRect();
    if (r.height < 1 || r.bottom < 0 || r.top > window.innerHeight || isCovered(card)) return;
    card.animate([{ '--dj-sheen-x': SHEEN.from, easing: SHEEN.ease } as Keyframe, { '--dj-sheen-x': SHEEN.to } as Keyframe], {
      duration: SHEEN.sweepMs,
      easing: `steps(${SHEEN.steps})`,
    });
    n += 1;
  });
  return n;
}

export function installGlossSheen(): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  // The position of the light is a registered property (index.css); without it nothing could glide
  if (!('CSS' in window) || !('registerProperty' in CSS) || typeof Element.prototype.animate !== 'function') return;
  let turn = 0;
  let timer = 0;
  const step = () => {
    sweep(SHEEN_GROUPS[turn % 3]);
    turn += 1;
  };
  const sync = () => {
    const live = !sheenRests();
    // While the light lives it waits outside the card; at rest it lies at 30 % (index.css)
    document.documentElement.toggleAttribute('data-dj-sheen', live);
    const run = live && !document.hidden;
    if (run && !timer) timer = window.setInterval(step, SHEEN.turnMs);
    if (!run && timer) {
      window.clearInterval(timer);
      timer = 0;
    }
  };
  document.addEventListener('visibilitychange', sync);
  if (typeof MutationObserver === 'function') new MutationObserver(sync).observe(document.documentElement, { attributes: true, attributeFilter: ['data-dj-motion', 'data-dj-3d'] });
  sync();
}
