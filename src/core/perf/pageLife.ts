// ============================================================================
//  ONLY WHAT THE USER SEES WORKS
//  A picture, a 3D scene or a moving card works while it is on screen, the app is in front, and no
//  other full window (a tool screen, Settings, Services, a book, the welcome screen) lies over it.
//  An IntersectionObserver knows the first two; it does not see that something lies on top, so the
//  windows over the page are watched here, once for the whole app.
//  What must go on (alarms, a running timer, a sound that plays, a file being made) does not ask here.
// ============================================================================

interface Cover {
  el: HTMLElement;
  z: number;
}

let covers: Cover[] = [];
const listeners = new Set<() => void>();
let bodyWatch: MutationObserver | null = null;
let queued = false;

const zNumber = (v: string): number => {
  const n = parseInt(v, 10);
  return Number.isFinite(n) ? n : 0;
};

/** How much of what lies below shows through a CSS colour: 1 = nothing. */
export function solidity(colour: string): number {
  if (!colour || colour === 'transparent') return 0;
  const parts = colour.match(/[\d.]+%?/g);
  if (!parts || parts.length < 4) return /^(rgb|#|color)/.test(colour) ? 1 : 0;
  const a = parts[parts.length - 1];
  return a.endsWith('%') ? parseFloat(a) / 100 : parseFloat(a);
}

/** The part of the window that belongs to the page: from the top to the bottom bar. */
function pageBottom(): number {
  const bar = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--dj-bottom-nav-h'));
  return window.innerHeight - (Number.isFinite(bar) ? bar : 0) - 4;
}

function isCover(el: Element): el is HTMLElement {
  if (!(el instanceof HTMLElement) || el.id === 'root') return false;
  // A big view that shows what the page below is drawing (StudioParts.tsx) stops nothing
  if (el.dataset.djLive !== undefined) return false;
  const css = getComputedStyle(el);
  if (css.position !== 'fixed' || css.display === 'none' || css.visibility === 'hidden') return false;
  // The welcome screen fades out: from then on the page below is seen again
  if (el.classList.contains('dj-out') || parseFloat(css.opacity) < 0.98) return false;
  if (solidity(css.backgroundColor) < 0.98) return false;
  const r = el.getBoundingClientRect();
  return r.left <= 1 && r.top <= 1 && r.right >= window.innerWidth - 1 && r.bottom >= pageBottom();
}

function readCovers(): void {
  queued = false;
  const next: Cover[] = [];
  for (const el of Array.from(document.body.children)) {
    if (isCover(el)) next.push({ el, z: zNumber(getComputedStyle(el).zIndex) });
  }
  const same = next.length === covers.length && next.every((c, i) => c.el === covers[i].el && c.z === covers[i].z);
  if (same) return;
  covers = next;
  stands = new WeakMap();
  // The cards of the page itself (index.css) stand still under a full window
  document.documentElement.toggleAttribute('data-dj-covered', covers.length > 0);
  listeners.forEach((f) => f());
}

const later = (): void => {
  if (queued) return;
  queued = true;
  // After React has finished this change: one reading for all of it
  queueMicrotask(readCovers);
};

function startWatch(): void {
  if (bodyWatch || typeof MutationObserver !== 'function') return;
  bodyWatch = new MutationObserver(later);
  bodyWatch.observe(document.body, { childList: true });
  window.addEventListener('dj-splash-gone', later);
  window.addEventListener('resize', later);
  readCovers();
}

/** The child of <body> an element stands in, and how high that lies; worked out once for each element while the windows stay the same. */
let stands = new WeakMap<Element, { top: Element; z: number }>();
function standOf(el: Element): { top: Element; z: number } {
  const known = stands.get(el);
  if (known) return known;
  let top: Element = el;
  let z = 0;
  for (let n: Element | null = el; n && n !== document.body; n = n.parentElement) {
    top = n;
    const css = getComputedStyle(n);
    if (css.position === 'fixed') z = zNumber(css.zIndex);
  }
  const stand = { top, z };
  stands.set(el, stand);
  return stand;
}

/** True when a full window lies over this element. */
export function isCovered(el: Element): boolean {
  if (covers.length === 0) return false;
  const own = standOf(el);
  return covers.some((c) => {
    if (c.el === own.top || c.el.contains(el)) return false;
    if (c.z !== own.z) return c.z > own.z;
    return Boolean(own.top.compareDocumentPosition(c.el) & Node.DOCUMENT_POSITION_FOLLOWING);
  });
}

/**
 * Tells whether `el` is really seen: on screen (or up to `margin` px beside it), the app in front and no
 * full window over it. Calls `onChange` at once and at every change; returns the function that ends it.
 */
export function watchSeen(el: Element | null, onChange: (seen: boolean) => void, margin = 0): () => void {
  if (typeof window === 'undefined' || typeof document === 'undefined' || !el) {
    onChange(true);
    return () => {};
  }
  let near = true;
  let last: boolean | null = null;
  const tell = () => {
    const now = near && !document.hidden && !isCovered(el);
    if (now === last) return;
    last = now;
    onChange(now);
  };
  let io: IntersectionObserver | null = null;
  if (typeof IntersectionObserver === 'function') {
    io = new IntersectionObserver(
      (list) => {
        near = list[list.length - 1].isIntersecting;
        tell();
      },
      { rootMargin: `${margin}px 0px ${margin}px 0px`, threshold: 0.01 }
    );
    io.observe(el);
  }
  if (typeof document.body !== 'undefined' && document.body) startWatch();
  listeners.add(tell);
  document.addEventListener('visibilitychange', tell);
  tell();
  return () => {
    io?.disconnect();
    listeners.delete(tell);
    document.removeEventListener('visibilitychange', tell);
  };
}
