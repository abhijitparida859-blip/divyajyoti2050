// ============================================================================
//  PC / mouse scrolling for sideways chip rows
//  On a phone the chip rows (tabs, filters, designs…) are swiped sideways and
//  hide their scrollbar. A mouse cannot swipe, so on a PC:
//   • the mouse wheel scrolls a sideways row when the pointer is over it,
//   • the row can be dragged with the mouse (a drag never fires a click),
//   • index.css shows a thin themed scrollbar under such rows.
//  Vertical page scrolling is untouched when the row is already at its end.
// ============================================================================

/** The parts of an element this module reads or writes (kept small so tests can fake it). */
export interface ScrollBoxLike {
  scrollLeft: number;
  scrollWidth: number;
  clientWidth: number;
  scrollHeight: number;
  clientHeight: number;
  parentElement: ScrollBoxLike | null;
  tagName?: string;
}

export type OverflowReader = (el: ScrollBoxLike) => { overflowX: string; overflowY: string };

const SCROLLABLE = /^(auto|scroll|overlay)$/;
/** Elements whose own wheel / drag must never be taken over (3D views zoom with the wheel). */
const SKIP_TAGS = /^(INPUT|TEXTAREA|SELECT|CANVAS|VIDEO|AUDIO|IFRAME)$/;

/** True when `el` scrolls sideways and has more content than it shows. */
export function isHorizontalScroller(el: ScrollBoxLike, read: OverflowReader): boolean {
  if (el.scrollWidth <= el.clientWidth + 1) return false;
  return SCROLLABLE.test(read(el).overflowX);
}

/** True when `el` also scrolls up and down (left to the browser). */
function isVerticalScroller(el: ScrollBoxLike, read: OverflowReader): boolean {
  return el.scrollHeight > el.clientHeight + 1 && SCROLLABLE.test(read(el).overflowY);
}

/** Nearest sideways-only scroller at or above `start`, or null. */
export function findHorizontalScroller(start: ScrollBoxLike | null, read: OverflowReader, maxDepth = 12): ScrollBoxLike | null {
  let el = start;
  for (let depth = 0; el && depth < maxDepth; depth++, el = el.parentElement) {
    if (el.tagName && SKIP_TAGS.test(el.tagName)) return null;
    if (isHorizontalScroller(el, read)) return isVerticalScroller(el, read) ? null : el;
  }
  return null;
}

/**
 * Turns one wheel step into a sideways scroll of `el`.
 * Returns false (page scrolls as usual) when the row is already at that end.
 */
export function applyWheelToRow(el: ScrollBoxLike, deltaX: number, deltaY: number, deltaMode = 0): boolean {
  // Trackpads already scroll sideways on their own.
  if (Math.abs(deltaX) >= Math.abs(deltaY)) return false;
  const step = deltaMode === 1 ? deltaY * 40 : deltaMode === 2 ? deltaY * el.clientWidth : deltaY;
  const max = el.scrollWidth - el.clientWidth;
  if ((step < 0 && el.scrollLeft <= 0) || (step > 0 && el.scrollLeft >= max - 1)) return false;
  el.scrollLeft = Math.max(0, Math.min(max, el.scrollLeft + step));
  return true;
}

/** Movement (px) after which a mouse press on a row becomes a drag instead of a click. */
export const DRAG_THRESHOLD_PX = 6;
/** Quiet time that ends one mouse-wheel gesture. */
export const WHEEL_GESTURE_GAP_MS = 280;

let installed = false;

/** Installs the wheel and drag helpers once for the whole app (PC only in practice). */
export function installDesktopRowScrolling(win: Window = window): () => void {
  if (installed || typeof win === 'undefined' || !win.document) return () => {};
  installed = true;
  const doc = win.document;
  const read: OverflowReader = (el) => {
    const cs = win.getComputedStyle(el as unknown as Element);
    return { overflowX: cs.overflowX, overflowY: cs.overflowY };
  };
  const asBox = (t: EventTarget | null): ScrollBoxLike | null =>
    t && (t as Element).nodeType === 1 ? (t as unknown as ScrollBoxLike) : null;

  // One wheel "gesture" = wheel events less than WHEEL_GESTURE_GAP_MS apart. A gesture that
  // starts over a chip row scrolls the row; one that starts elsewhere keeps scrolling the page,
  // even when the pointer passes over a row on the way down.
  let gesture: { row: ScrollBoxLike | null; until: number } | null = null;
  const onWheel = (e: WheelEvent) => {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey) return;
    const now = e.timeStamp || Date.now();
    if (!gesture || now > gesture.until) gesture = { row: findHorizontalScroller(asBox(e.target), read), until: 0 };
    gesture.until = now + WHEEL_GESTURE_GAP_MS;
    if (gesture.row && applyWheelToRow(gesture.row, e.deltaX, e.deltaY, e.deltaMode)) e.preventDefault();
  };

  let drag: { row: ScrollBoxLike; startX: number; startLeft: number; moved: boolean; id: number } | null = null;
  const swallowClick = (ev: MouseEvent) => {
    ev.preventDefault();
    ev.stopPropagation();
  };
  const onDown = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    const target = e.target as Element | null;
    if (target?.closest?.('input, textarea, select, [contenteditable="true"], canvas, [data-no-drag-scroll]')) return;
    const row = findHorizontalScroller(asBox(target), read);
    if (!row) return;
    drag = { row, startX: e.clientX, startLeft: row.scrollLeft, moved: false, id: e.pointerId };
  };
  const onMove = (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.startX;
    if (!drag.moved && Math.abs(dx) < DRAG_THRESHOLD_PX) return;
    if (!drag.moved) {
      drag.moved = true;
      doc.documentElement.classList.add('dj-row-dragging');
    }
    drag.row.scrollLeft = drag.startLeft - dx;
    e.preventDefault();
  };
  const onUp = (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.id) return;
    if (drag.moved) {
      doc.documentElement.classList.remove('dj-row-dragging');
      // The click that follows a drag must not press a chip.
      win.addEventListener('click', swallowClick, { capture: true, once: true });
      win.setTimeout(() => win.removeEventListener('click', swallowClick, { capture: true }), 0);
    }
    drag = null;
  };

  doc.addEventListener('wheel', onWheel, { passive: false });
  doc.addEventListener('pointerdown', onDown, true);
  win.addEventListener('pointermove', onMove, { passive: false });
  win.addEventListener('pointerup', onUp, true);
  win.addEventListener('pointercancel', onUp, true);
  return () => {
    installed = false;
    doc.removeEventListener('wheel', onWheel);
    doc.removeEventListener('pointerdown', onDown, true);
    win.removeEventListener('pointermove', onMove);
    win.removeEventListener('pointerup', onUp, true);
    win.removeEventListener('pointercancel', onUp, true);
  };
}
