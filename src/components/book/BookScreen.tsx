// ============================================================================
//  BOOK SCREEN — any PDF of the app, read like a book instead of scrolled:
//  Kundali, Milan, palm report, 12-month calendar; certificates are a one-page book.
//  • `source`: the same sheets the PDF is made of. They lie off-screen at full size
//    (and are what the printer gets); the book shows copies of them, scaled to the
//    screen, so book and PDF can never differ.
//  • `pages`: pages drawn one by one, when making all of them at once is too slow.
//  • The whole page fits the screen. "A+", a double tap or two fingers enlarge it;
//    an enlarged page is moved with the finger, and a swipe at its edge turns it.
//  • The lens button opens the magnifying glass on the page; the settings button holds how the page
//    turns, its sound and the lens (BookSettings.tsx).
//  • `books`: a page with more than one book (Kundali 4, Milan 3) shows them above the open one.
//  • The page where the reader stopped is remembered on the phone (`rememberKey`).
// ============================================================================
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useTransition } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, ChevronLeft, ChevronRight, ListOrdered, Lock, Search, Settings2, SlidersHorizontal, Volume2, VolumeX, ZoomIn, ZoomOut } from 'lucide-react';
import { useI18n } from '../../localization/i18n';
import { playPageTurnSound, savePageSound, usePageSound } from '../../core/audio/pageTurnSound';
import { useBackToClose } from '../../core/ui/useBackToClose';
import { askForLens } from '../../core/ui/zoomLens';
import { BottomSheet } from '../ui/BottomSheet';
import type { SheetPage } from '../panjika/bookFlip';
import { BookOpening, useBookOpenOnPage } from './BookOpening';
import { BookPicker, type BookChoices } from './BookPicker';
import { BookSettingsSheet } from './BookSettings';
import { BookStage } from './BookStage';
import { useBookTurn } from './useBookTurn';
import { clampZoom, fitScale, nextZoom, readPlace, savePlace } from './bookZoom';

export interface DrawnPages {
  total: number;
  width: number;
  height: number;
  render: (page: number) => React.ReactNode;
  title: (page: number) => string;
}

interface Props {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  testId: string;
  /** Own key for the Android back button. */
  backKey: string;
  source?: React.ReactNode;
  /** Finds the pages inside `source`. */
  pageSelector?: string;
  /** Heading of a page for the contents list: its `data-book-head`, else its text; a page without one may carry `data-book-title`. */
  headingSelector?: string;
  pages?: DrawnPages;
  rememberKey?: string;
  /** Opens on the last page instead of the cover or the page read last. */
  startOnLast?: boolean;
  /** The books of this page, shown above the open one. `rememberKey` must differ for each. */
  books?: BookChoices;
  /** Buttons under the book. */
  actions?: React.ReactNode;
  /** Choices (colour, print…) behind one button. */
  panel?: React.ReactNode;
  panelLabel?: string;
  notice?: { good: boolean; text: string } | null;
  onPage?: (page: number) => void;
  /**
   * A book that is not bought yet: only its first `free` pages can be read, then one page says how to
   * get the rest. Nothing is printed then.
   */
  wall?: { free: number; render: (hidden: number) => React.ReactNode } | null;
  /** Extra attributes for the outer element (print rules). */
  rootProps?: Record<string, string>;
}

const useIsoLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;
const HINT_KEY = 'divyajyoti_book_hint_seen_v1';
const PAD = 12;
const GAP = 6;

export const bookActionClass = (main = false) =>
  `inline-flex min-h-[3rem] flex-1 items-center justify-center gap-1.5 rounded-2xl px-2 text-sm font-semibold leading-tight cursor-pointer active:scale-[0.98] disabled:opacity-60 max-[420px]:flex-col max-[420px]:gap-0.5 max-[420px]:py-1.5 max-[420px]:text-[0.8125rem] ${
    main ? 'bg-dj-accent text-dj-on-accent' : 'border border-dj-line bg-dj-surface-2 text-dj-text'
  }`;

interface Sheets {
  els: HTMLElement[];
  headings: string[];
  width: number;
  height: number;
  version: number;
  /** The book (`rememberKey`) these sheets belong to. */
  of: string | null;
}
const NO_SHEETS: Sheets = { els: [], headings: [], width: 794, height: 1123, version: 0, of: null };

/** A copy of a sheet with the wrappers that give it its colours and font. */
function copySheet(page: HTMLElement, host: HTMLElement): HTMLElement {
  const copy = page.cloneNode(true) as HTMLElement;
  Object.assign(copy.style, { margin: '0', boxShadow: 'none' });
  // A copied canvas is empty: draw its picture again
  const from = page.querySelectorAll('canvas');
  copy.querySelectorAll('canvas').forEach((c, i) => {
    try {
      c.getContext('2d')?.drawImage(from[i], 0, 0);
    } catch {
      /* nothing drawn yet */
    }
  });
  let out = copy;
  for (let up = page.parentElement; up && up !== host; up = up.parentElement) {
    const wrap = up.cloneNode(false) as HTMLElement;
    Object.assign(wrap.style, { zoom: '1', transform: 'none', width: 'auto', maxWidth: 'none', margin: '0', padding: '0', overflow: 'visible', borderRadius: '0', boxShadow: 'none' });
    wrap.appendChild(out);
    out = wrap;
  }
  [out, ...Array.from(out.querySelectorAll<HTMLElement>('[data-testid]'))].forEach((el) => el.removeAttribute('data-testid'));
  return out;
}

/**
 * Copies are kept per sheet and made only once per version of the book: turning a
 * page moves a ready copy instead of copying the whole sheet again (that was the
 * stutter of the first turn). A copy that is on show elsewhere at the same moment
 * (the page under a turning leaf) gets a fresh one.
 */
const copyCache = new WeakMap<HTMLElement, { version: number; node: HTMLElement }>();
function cachedCopy(page: HTMLElement, host: HTMLElement, version: number): HTMLElement {
  const hit = copyCache.get(page);
  if (hit && hit.version === version) return hit.node.isConnected ? copySheet(page, host) : hit.node;
  const node = copySheet(page, host);
  copyCache.set(page, { version, node });
  return node;
}

const SheetCopy: React.FC<{ page: HTMLElement; host: HTMLElement | null; version: number }> = ({ page, host, version }) => {
  const ref = useRef<HTMLDivElement | null>(null);
  useIsoLayoutEffect(() => {
    if (ref.current && host) ref.current.replaceChildren(cachedCopy(page, host, version));
  }, [page, host, version]);
  return <div ref={ref} className="h-full w-full" />;
};

/** Runs when the phone has a free moment (a short timer where that is not known). */
const whenIdle = (fn: () => void): (() => void) => {
  const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number; cancelIdleCallback?: (id: number) => void };
  if (w.requestIdleCallback) {
    const id = w.requestIdleCallback(fn, { timeout: 600 });
    return () => w.cancelIdleCallback?.(id);
  }
  const id = window.setTimeout(fn, 120);
  return () => window.clearTimeout(id);
};

export const BookScreen: React.FC<Props> = (p) => {
  const { open, onClose, title, subtitle, testId, backKey, source, pageSelector, headingSelector, pages, rememberKey = '', startOnLast, books, actions, panel, panelLabel, notice, onPage, rootProps } = p;
  const { language, formatNumber } = useI18n();
  const L = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);

  const rootRef = useRef<HTMLDivElement | null>(null);
  const [contentsOpen, setContentsOpen] = useState(false);
  const [panelOpen, setPanelOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const soundOn = usePageSound().on;
  const [hint, setHint] = useState(() => {
    try {
      return localStorage.getItem(HINT_KEY) !== '1';
    } catch {
      return false;
    }
  });
  const hintSeen = useCallback(() => {
    setHint(false);
    try {
      localStorage.setItem(HINT_KEY, '1');
    } catch {
      /* the hint simply shows again */
    }
  }, []);
  useBackToClose(open, backKey, onClose);
  useBackToClose(open && panelOpen, `${backKey}Panel`, () => setPanelOpen(false));
  useBookOpenOnPage(open);

  // The closed cover shows at once; the sheets (heavy for the Kundali) are made only
  // after it is on screen, and the cover opens once the first pages are ready.
  const [sourceOn, setSourceOn] = useState(typeof window === 'undefined');
  const [coverOn, setCoverOn] = useState(true);
  useEffect(() => {
    if (!open) {
      setSourceOn(typeof window === 'undefined');
      setCoverOn(true);
      return;
    }
    if (sourceOn || !source) return;
    let t = 0;
    const raf = window.requestAnimationFrame(() => {
      t = window.setTimeout(() => setSourceOn(true), 30);
    });
    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(t);
    };
  }, [open, source, sourceOn]);

  // ── The sheets behind the book ──
  const [host, setHost] = useState<HTMLDivElement | null>(null);
  const [sheets, setSheets] = useState<Sheets>(NO_SHEETS);
  const wantedRef = useRef(rememberKey);
  const readAgainRef = useRef<() => void>(() => undefined);
  useIsoLayoutEffect(() => {
    if (!open || !host || !pageSelector) {
      setSheets(NO_SHEETS);
      return;
    }
    let timer = 0;
    let live = true;
    const read = () => {
      if (!live) return;
      const els = Array.from(host.querySelectorAll<HTMLElement>(pageSelector));
      setSheets((was) => ({
        els,
        headings: els.map((el) => {
          const head = headingSelector ? el.querySelector<HTMLElement>(headingSelector) : null;
          return (head?.dataset?.bookHead ?? head?.textContent ?? el.dataset?.bookTitle ?? '').trim();
        }),
        width: Math.max(1, ...els.map((el) => el.offsetWidth)),
        height: Math.max(1, ...els.map((el) => el.offsetHeight)),
        version: was.version + 1,
        of: wantedRef.current,
      }));
    };
    const later = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(read, 150);
    };
    read();
    readAgainRef.current = later;
    (document as Document & { fonts?: { ready: Promise<unknown> } }).fonts?.ready.then(later).catch(() => undefined);
    const mo = new MutationObserver(later); // another edition, colour or name
    // Only changes that can alter a page: another edition, colour, name or picture.
    mo.observe(host, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['class', 'style', 'src'] });
    host.addEventListener('load', later, true); // pictures
    return () => {
      live = false;
      readAgainRef.current = () => undefined;
      window.clearTimeout(timer);
      mo.disconnect();
      host.removeEventListener('load', later, true);
    };
  }, [open, host, pageSelector, headingSelector]);
  useIsoLayoutEffect(() => {
    if (wantedRef.current === rememberKey) return;
    wantedRef.current = rememberKey;
    readAgainRef.current();
  }, [rememberKey]);

  // ── Another book of the same page ──
  // The one tapped is marked at once; its sheets are made while the old book stays (dimmed) on
  // screen, and page, place and lock change together when they are ready. So each book keeps its
  // own page, and no page of one book is ever shown or saved as a page of another.
  const [making, startMaking] = useTransition();
  const [pickedBook, setPickedBook] = useState(books?.value);
  useEffect(() => setPickedBook(books?.value), [books?.value]);
  /** The book on screen, which for a moment is still the one before. */
  const shownKey = sheets.of ?? rememberKey;
  const changing = open && !pages && (making || shownKey !== rememberKey);
  const wallRef = useRef(p.wall);
  const wall = changing ? wallRef.current : p.wall;
  useEffect(() => {
    if (!changing) wallRef.current = p.wall;
  });
  const bookRow: BookChoices | null = books
    ? {
        ...books,
        value: pickedBook ?? books.value,
        items: books.items.map((b) => (b.more ? { ...b, more: { ...b.more, onPick: (v: number) => startMaking(() => b.more?.onPick(v)) } } : b)),
        onPick: (id) => {
          setPickedBook(id);
          startMaking(() => books.onPick(id));
        },
      }
    : null;

  const allPages = pages ? pages.total : sheets.els.length;
  const walled = !!wall && allPages > wall.free;
  const total = walled && wall ? wall.free + 1 : allPages;
  /** Place of the page that says how to get the rest; -1 when the whole book is open. */
  const wallAt = walled && wall ? wall.free : -1;
  /** Where a page of the whole book is found in the part that can be read. */
  const placeOf = (sheet: number) => (wallAt < 0 ? sheet : Math.min(sheet, wallAt));
  const pageW = pages ? pages.width : sheets.width;
  const pageH = pages ? pages.height : sheets.height;
  const many = total > 1;

  // ── Turning ──
  const zoomRef = useRef(1);
  const pinchRef = useRef(false);
  const canDrag = useCallback(() => zoomRef.current < 1.02 && !pinchRef.current, []);
  const startAt = useMemo(() => (!open ? 0 : startOnLast ? Number.MAX_SAFE_INTEGER - 1 : readPlace(shownKey)), [open, shownKey, startOnLast]);
  const turn = useBookTurn({
    open,
    total,
    startAt,
    bookKey: shownKey,
    canDrag,
    warm: true,
    spreadQuery: pageW > pageH ? '(min-width: 1280px) and (min-height: 600px)' : '(min-width: 768px) and (min-height: 600px)',
  });
  const { viewStart, goNext, goPrev, jumpTo, scrollRef, bookRef } = turn;
  const isSpread = turn.isSpread && many;

  const onPageRef = useRef(onPage);
  onPageRef.current = onPage;
  const firstView = useRef(true);
  const placeKeyRef = useRef(shownKey);
  useEffect(() => {
    if (!open) {
      firstView.current = true;
      return;
    }
    if (!total) return;
    onPageRef.current?.(viewStart);
    // Opened just now, or another book has come: this is where it was left, not a page turned.
    if (firstView.current || placeKeyRef.current !== shownKey) {
      firstView.current = false;
      placeKeyRef.current = shownKey;
      return;
    }
    savePlace(shownKey, viewStart);
    hintSeen();
  }, [open, total, viewStart, shownKey, hintSeen]);

  // ── Size on screen ──
  const [room, setRoom] = useState({ w: 340, h: 480 });
  const [zoom, setZoom] = useState(1);
  zoomRef.current = zoom;
  useIsoLayoutEffect(() => {
    const el = scrollRef.current;
    if (!open || !el) return;
    const measure = () => setRoom({ w: el.clientWidth, h: el.clientHeight });
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [open, scrollRef]);
  // Copy the pages round the open one while the phone is idle, so the next turns are instant.
  useEffect(() => {
    if (!open || pages || !host || !sheets.els.length) return;
    return whenIdle(() => {
      for (let i = Math.max(0, viewStart - 2); i <= Math.min(sheets.els.length - 1, viewStart + 3); i++) {
        const hit = copyCache.get(sheets.els[i]);
        if (!hit || hit.version !== sheets.version) cachedCopy(sheets.els[i], host, sheets.version);
      }
    });
  }, [open, pages, host, sheets, viewStart]);
  const fit = fitScale({ roomW: room.w - PAD * 2, roomH: room.h - PAD * 2, pageW, pageH, across: isSpread ? 2 : 1, gap: GAP });
  const scale = fit * zoom;
  useEffect(() => setZoom(1), [open, shownKey, isSpread]);

  /** The point of the page under the finger stays there while the page grows. */
  const anchorRef = useRef<{ fx: number; fy: number; x: number; y: number } | null>(null);
  const zoomTo = useCallback(
    (next: number, x?: number, y?: number) => {
      const area = scrollRef.current?.getBoundingClientRect();
      const book = bookRef.current?.getBoundingClientRect();
      if (area && book && book.width && book.height) {
        const px = x ?? area.left + area.width / 2;
        const py = y ?? area.top + area.height / 3;
        anchorRef.current = { fx: (px - book.left) / book.width, fy: (py - book.top) / book.height, x: px, y: py };
      }
      setZoom(clampZoom(next));
    },
    [bookRef, scrollRef]
  );
  useIsoLayoutEffect(() => {
    const a = anchorRef.current;
    const area = scrollRef.current;
    const book = bookRef.current?.getBoundingClientRect();
    anchorRef.current = null;
    if (!a || !area || !book) return;
    area.scrollLeft += book.left + a.fx * book.width - a.x;
    area.scrollTop += book.top + a.fy * book.height - a.y;
  }, [scale]);
  const stepZoom = (x?: number, y?: number) => {
    zoomTo(nextZoom(zoomRef.current, fit), x, y);
    hintSeen();
  };

  // Two fingers enlarge; on an enlarged page a swipe that starts at its edge turns it
  const turnRef = useRef(turn);
  turnRef.current = turn;
  useEffect(() => {
    const el = scrollRef.current;
    if (!open || !el) return;
    let pinch: { d: number; z: number } | null = null;
    let swipe: { x: number; y: number; left: boolean; right: boolean } | null = null;
    const apart = (t: TouchList) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
    const start = (e: TouchEvent) => {
      swipe = null;
      if (e.touches.length === 2 && !turnRef.current.isDragging()) {
        pinch = { d: Math.max(1, apart(e.touches)), z: zoomRef.current };
        pinchRef.current = true;
        e.preventDefault();
      } else if (e.touches.length === 1 && zoomRef.current > 1.02) {
        swipe = {
          x: e.touches[0].clientX,
          y: e.touches[0].clientY,
          left: el.scrollLeft <= 2,
          right: el.scrollLeft + el.clientWidth >= el.scrollWidth - 2,
        };
      }
    };
    const move = (e: TouchEvent) => {
      if (!pinch || e.touches.length < 2) return;
      e.preventDefault();
      const [a, b] = [e.touches[0], e.touches[1]];
      zoomTo((pinch.z * apart(e.touches)) / pinch.d, (a.clientX + b.clientX) / 2, (a.clientY + b.clientY) / 2);
    };
    const end = (e: TouchEvent) => {
      if (pinch && e.touches.length < 2) {
        pinch = null;
        hintSeen();
        window.setTimeout(() => {
          pinchRef.current = false;
        }, 60);
        return;
      }
      const t = e.changedTouches[0];
      if (!swipe || !t) return;
      const dx = t.clientX - swipe.x;
      const far = Math.abs(dx) > 70 && Math.abs(dx) > 2 * Math.abs(t.clientY - swipe.y);
      if (far && dx < 0 && swipe.right) turnRef.current.goNext();
      if (far && dx > 0 && swipe.left) turnRef.current.goPrev();
      swipe = null;
    };
    el.addEventListener('touchstart', start, { passive: false });
    el.addEventListener('touchmove', move, { passive: false });
    el.addEventListener('touchend', end);
    el.addEventListener('touchcancel', end);
    return () => {
      el.removeEventListener('touchstart', start);
      el.removeEventListener('touchmove', move);
      el.removeEventListener('touchend', end);
      el.removeEventListener('touchcancel', end);
    };
  }, [open, scrollRef, zoomTo, hintSeen]);

  const tapRef = useRef({ at: 0, x: 0, y: 0 });
  const onBookClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (turn.edgeTap(e)) return;
    const was = tapRef.current;
    const now = Date.now();
    if (now - was.at < 320 && Math.hypot(e.clientX - was.x, e.clientY - was.y) < 30) {
      tapRef.current = { at: 0, x: 0, y: 0 };
      stepZoom(e.clientX, e.clientY);
    } else tapRef.current = { at: now, x: e.clientX, y: e.clientY };
  };

  // ── Keys, focus, page behind held still ──
  const sheetOpen = contentsOpen || panelOpen || settingsOpen;
  useEffect(() => {
    if (!open) {
      setContentsOpen(false);
      setPanelOpen(false);
      setSettingsOpen(false);
      return;
    }
    const was = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    rootRef.current?.focus();
    return () => {
      document.body.style.overflow = was;
    };
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      const at = e.target as HTMLElement | null;
      if (at?.closest?.('input, textarea, select')) return;
      const dialog = at?.closest?.('[role="dialog"]');
      if (dialog && dialog !== rootRef.current) return; // something lies on top of the book
      if (e.key === 'Escape') {
        if (panelOpen) setPanelOpen(false);
        else if (!contentsOpen && !settingsOpen) onClose();
      } else if (sheetOpen) return;
      else if (e.key === 'ArrowRight') goNext();
      else if (e.key === 'ArrowLeft') goPrev();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, panelOpen, contentsOpen, settingsOpen, sheetOpen, onClose, goNext, goPrev]);
  const closeContents = useCallback(() => setContentsOpen(false), []);
  const closeSettings = useCallback(() => setSettingsOpen(false), []);
  const openLens = () => {
    const area = scrollRef.current?.getBoundingClientRect();
    if (area) askForLens(area.left + area.width / 2, area.top + area.height * 0.35);
    hintSeen();
  };

  if (!open || typeof document === 'undefined') return null;

  const headingOf = (i: number) =>
    (pages ? pages.title(i) : sheets.headings[i]) || (i === 0 ? L('ମୁଖପୃଷ୍ଠା', 'मुखपृष्ठ', 'Cover') : `${L('ପୃଷ୍ଠା', 'पृष्ठ', 'Page')} ${formatNumber(i + 1)}`);
  const size = { width: pageW * scale, height: pageH * scale };
  const renderSheet = (page: SheetPage, live = true) => (
    <div
      className="overflow-hidden rounded-[0.5rem] bg-white shadow-lg"
      style={{ ...size, visibility: page === null ? 'hidden' : undefined, boxShadow: live && page !== null ? pageEdges(page) : undefined }}
    >
      {page !== null && page === wallAt && wall?.render(allPages - wallAt)}
      {page !== null && page !== wallAt && (
        <div style={{ width: pageW, height: pageH, transform: `scale(${scale})`, transformOrigin: '0 0', contain: 'strict' }}>
          {pages ? pages.render(page) : sheets.els[page] && <SheetCopy page={sheets.els[page]} host={host} version={sheets.version} />}
        </div>
      )}
    </div>
  );
  const last = Math.min(total, viewStart + (isSpread ? 2 : 1));
  const pageNo = (i: number) => (i === wallAt ? `${formatNumber(i + 1)}+` : formatNumber(i + 1));
  const span = last > viewStart + 1 ? `${pageNo(viewStart)}–${pageNo(last - 1)}` : pageNo(viewStart);
  const pageLabel = `${L('ପୃଷ୍ଠା', 'पृष्ठ', 'Page')} ${span} / ${formatNumber(allPages)}`;
  const bigger = nextZoom(zoom, fit) > zoom;
  /** The edges of the pages still to read (right) and already read (left), like a real book. */
  const pageEdges = (page: number) => {
    const leftPage = isSpread && page === viewStart;
    const pagesLeft = leftPage ? viewStart : total - 1 - page;
    const lines = Math.min(5, Math.ceil(pagesLeft / 6));
    const dir = leftPage ? -1 : 1;
    const edge: string[] = [];
    for (let i = 1; i <= lines; i++) edge.push(`${dir * i * 1.5}px ${i * 0.75}px 0 ${i % 2 ? '#e8dcc0' : '#fbf6e8'}`);
    return [...edge, '0 10px 24px -10px rgb(40 25 10 / 0.45)', '0 2px 6px rgb(40 25 10 / 0.18)'].join(', ');
  };
  const iconBtn = 'inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full cursor-pointer hover:bg-dj-surface-2 active:scale-95 disabled:cursor-not-allowed disabled:opacity-35';
  const barBtn = `${iconBtn} border border-dj-line bg-dj-surface-2`;

  return createPortal(
    <div
      ref={rootRef}
      role="dialog"
      aria-modal="true"
      aria-label={title}
      tabIndex={-1}
      data-testid={testId}
      {...rootProps}
      className={`dj-page fixed inset-0 z-[10035] flex flex-col overflow-hidden bg-dj-bg text-dj-text outline-none ${source && !walled ? 'odia-print-modal-overlay' : 'print:hidden'}`}
    >
      {/* The real sheets: off-screen here, on paper when printing (index.css) */}
      {source && sourceOn && (
        <div ref={setHost} className="dj-book-source" aria-hidden="true">
          {source}
        </div>
      )}

      <div className="flex items-center gap-1 border-b border-dj-line bg-dj-surface px-2 py-1.5 pt-[max(0.375rem,env(safe-area-inset-top))] print:hidden">
        <button type="button" data-testid={`${testId}-close`} onClick={onClose} aria-label={L('ପଛକୁ ଯାଆନ୍ତୁ', 'वापस जाएँ', 'Go back')} className={iconBtn}>
          <ArrowLeft className="h-6 w-6" aria-hidden="true" />
        </button>
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-base font-semibold leading-snug">{title}</h2>
          {subtitle && <div className="truncate text-xs text-dj-muted">{subtitle}</div>}
        </div>
        {many && (
          <>
            <button
              type="button"
              data-testid={`${testId}-sound`}
              aria-pressed={soundOn}
              aria-label={L('ପୃଷ୍ଠା ଓଲଟାଇବା ଶବ୍ଦ', 'पन्ना पलटने की आवाज़', 'Page-turn sound')}
              onClick={() => {
                savePageSound({ on: !soundOn });
                if (!soundOn) playPageTurnSound();
              }}
              className={iconBtn}
            >
              {soundOn ? <Volume2 className="h-5 w-5" aria-hidden="true" /> : <VolumeX className="h-5 w-5 text-dj-muted" aria-hidden="true" />}
            </button>
            <button type="button" data-testid={`${testId}-contents`} onClick={() => setContentsOpen(true)} aria-label={L('ସୂଚୀପତ୍ର', 'विषय-सूची', 'Contents')} className={iconBtn}>
              <ListOrdered className="h-5 w-5" aria-hidden="true" />
            </button>
          </>
        )}
        <button type="button" data-testid={`${testId}-settings`} onClick={() => setSettingsOpen(true)} aria-label={L('ବହିର ସେଟିଂସ', 'किताब की सेटिंग', 'Book settings')} className={iconBtn}>
          <Settings2 className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      {bookRow && <BookPicker {...bookRow} testId={testId} />}

      {/* The book. At full view a sideways drag turns the page; enlarged, the finger moves the page. */}
      <div className="dj-book-desk relative min-h-0 flex-1 print:hidden">
      <div
        ref={scrollRef}
        data-no-drag-scroll=""
        aria-busy={changing || undefined}
        className={`absolute inset-0 select-none overflow-auto overscroll-contain ${bookRow ? 'transition-opacity duration-150' : ''} ${changing ? 'opacity-40' : ''}`}
        style={{ touchAction: zoom > 1.02 ? 'pan-x pan-y' : 'pan-y' }}
        {...turn.dragProps}
      >
        {total === 0 ? null : (
          /* Clipped here: a swinging page comes nearer to the eye and would make the desk scroll for a moment. */
          <div className="grid min-h-full w-max min-w-full content-center overflow-clip" style={{ padding: PAD }}>
            <BookStage
              turn={{ ...turn, isSpread }}
              total={total}
              testId={testId}
              sizer={<div aria-hidden="true" className="[grid-area:1/1]" style={{ width: size.width * (isSpread ? 2 : 1) + (isSpread ? GAP : 0), height: size.height }} />}
              renderSheet={renderSheet}
              onClick={onBookClick}
              depth={Math.max(1, size.width / 400)}
            />
          </div>
        )}
      </div>
      {changing && !coverOn && (
        <p role="status" data-testid={`${testId}-changing`} className="pointer-events-none absolute left-1/2 top-1/3 -translate-x-1/2 whitespace-nowrap rounded-full bg-dj-surface px-4 py-2 text-sm font-semibold shadow-lg">
          {L('ପୁସ୍ତକ ପ୍ରସ୍ତୁତ ହେଉଛି…', 'पुस्तक तैयार हो रही है…', 'Preparing the book…')}
        </p>
      )}
      {coverOn && (
        <BookOpening
          testId={testId}
          title={title}
          subtitle={subtitle}
          ready={total > 0}
          width={size.width}
          height={size.height}
          spread={total > 0 ? isSpread : turn.isSpread && !!pages && pages.total > 1}
          gap={GAP}
          waitText={L('ପୁସ୍ତକ ପ୍ରସ୍ତୁତ ହେଉଛି…', 'पुस्तक तैयार हो रही है…', 'Preparing the book…')}
          onDone={() => setCoverOn(false)}
        />
      )}
      </div>

      <div className="border-t border-dj-line bg-dj-surface px-3 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] print:hidden">
        <div className="mx-auto max-w-3xl">
          {notice && (
            <p role="status" data-testid={`${testId}-notice`} className={`mb-1.5 text-center text-sm font-semibold ${notice.good ? 'text-dj-good' : 'text-dj-bad'}`}>
              {notice.text}
            </p>
          )}
          <div className="flex items-center gap-2">
            {many && (
              <button type="button" data-testid={`${testId}-prev`} onClick={goPrev} disabled={viewStart <= 0} aria-label={L('ପୂର୍ବ ପୃଷ୍ଠା', 'पिछला पृष्ठ', 'Previous page')} className={barBtn}>
                <ChevronLeft className="h-5 w-5" aria-hidden="true" />
              </button>
            )}
            <div className="min-w-0 flex-1 text-center">
              {many && (
                <>
                  <div data-testid={`${testId}-page-label`} className="text-sm font-semibold leading-snug tabular-nums">
                    {pageLabel}
                  </div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-dj-line" aria-hidden="true">
                    <div className="h-full rounded-full bg-dj-accent transition-[width] duration-300" style={{ width: `${allPages ? (last / allPages) * 100 : 0}%` }} />
                  </div>
                </>
              )}
              {(hint || !many) && (
                <p className="mt-1 text-xs leading-snug text-dj-muted">
                  {many
                    ? L('ପୃଷ୍ଠା ଟାଣି ଓଲଟାନ୍ତୁ · ଲେନ୍ସ ପାଇଁ ଦବାଇ ରଖନ୍ତୁ', 'पन्ना खींचकर पलटें · लेंस के लिए दबाकर रखें', 'Drag to turn · hold for the zoom lens')
                    : L('ବଡ଼ ଅକ୍ଷର ପାଇଁ ଦୁଇଥର ଛୁଅଁନ୍ତୁ', 'बड़े अक्षर के लिए दो बार छुएँ', 'Tap twice to enlarge')}
                </p>
              )}
            </div>
            <button type="button" data-testid={`${testId}-lens`} onClick={openLens} aria-label={L('ଜୁମ୍ ଲେନ୍ସ', 'ज़ूम लेंस', 'Zoom lens')} className={barBtn}>
              <Search className="h-5 w-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              data-testid={`${testId}-zoom`}
              onClick={() => stepZoom()}
              aria-label={bigger ? L('ଅକ୍ଷର ବଡ଼ କରନ୍ତୁ', 'अक्षर बड़े करें', 'Enlarge') : L('ପୂରା ପୃଷ୍ଠା ଦେଖନ୍ତୁ', 'पूरा पन्ना देखें', 'Whole page')}
              className={barBtn}
            >
              {bigger ? <ZoomIn className="h-5 w-5" aria-hidden="true" /> : <ZoomOut className="h-5 w-5" aria-hidden="true" />}
            </button>
            {many && (
              <button type="button" data-testid={`${testId}-next`} onClick={goNext} disabled={last >= total} aria-label={L('ପରବର୍ତ୍ତୀ ପୃଷ୍ଠା', 'अगला पृष्ठ', 'Next page')} className={barBtn}>
                <ChevronRight className="h-5 w-5" aria-hidden="true" />
              </button>
            )}
          </div>
          {(actions || panel) && (
            <div className="mt-2 flex gap-2">
              {actions}
              {panel && (
                <button type="button" data-testid={`${testId}-options`} onClick={() => setPanelOpen(true)} className={bookActionClass(!actions)}>
                  <SlidersHorizontal className="h-5 w-5 shrink-0" aria-hidden="true" />
                  {panelLabel || L('ରଙ୍ଗ ଓ ରୂପ', 'रंग व रूप', 'Options')}
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Stays mounted while closed, so a PDF being made is not interrupted */}
      {panel && (
        <div
          data-testid={`${testId}-panel`}
          className={`absolute inset-0 z-10 flex items-end justify-center bg-black/60 print:hidden sm:items-center ${panelOpen ? '' : '!hidden'}`}
          onClick={(e) => {
            if (e.target === e.currentTarget) setPanelOpen(false);
          }}
        >
          <div className="flex max-h-[88%] w-full flex-col rounded-t-3xl border border-dj-line bg-dj-bg shadow-2xl sm:max-w-3xl sm:rounded-3xl">
            <div className="flex items-center justify-between gap-3 px-5 pb-1 pt-3">
              <h3 className="text-lg font-semibold">{panelLabel || L('ରଙ୍ଗ ଓ ରୂପ', 'रंग व रूप', 'Options')}</h3>
              <button type="button" data-testid={`${testId}-panel-close`} onClick={() => setPanelOpen(false)} className="min-h-[2.75rem] rounded-full bg-dj-accent px-4 text-sm font-semibold text-dj-on-accent cursor-pointer">
                {L('ବହି ଦେଖନ୍ତୁ', 'किताब देखें', 'See the book')}
              </button>
            </div>
            <div className="overflow-y-auto px-4 pt-1 pb-[max(1rem,env(safe-area-inset-bottom))]">{panel}</div>
          </div>
        </div>
      )}

      <BottomSheet
        open={contentsOpen}
        onClose={closeContents}
        title={L('ସୂଚୀପତ୍ର', 'विषय-सूची', 'Contents')}
        closeLabel={L('ବନ୍ଦ କରନ୍ତୁ', 'बंद करें', 'Close')}
        backKey={`${backKey}Toc`}
        testId={`${testId}-contents-sheet`}
      >
        <ol className="divide-y divide-dj-line">
          {Array.from({ length: contentsOpen ? allPages : 0 }, (_, i) => {
            const place = placeOf(i);
            const shut = place === wallAt;
            const here = !shut && place >= viewStart && place < last;
            return (
              <li key={i}>
                <button
                  type="button"
                  ref={i === viewStart ? (el) => el?.scrollIntoView?.({ block: 'center' }) : undefined}
                  aria-current={here ? 'page' : undefined}
                  onClick={() => {
                    closeContents();
                    jumpTo(place);
                  }}
                  className={`flex min-h-[3rem] w-full items-center gap-3 px-2 py-2 text-left text-sm cursor-pointer ${here ? 'rounded-xl bg-dj-accent/15 font-semibold' : ''}`}
                >
                  <span className="min-w-0 flex-1 leading-snug">{headingOf(i)}</span>
                  {shut && <Lock className="h-4 w-4 shrink-0 text-dj-muted" aria-label={L('ବନ୍ଦ', 'बंद', 'closed')} />}
                  <span className="shrink-0 tabular-nums text-dj-muted">{formatNumber(i + 1)}</span>
                </button>
              </li>
            );
          })}
        </ol>
      </BottomSheet>
      <BookSettingsSheet open={settingsOpen} onClose={closeSettings} backKey={`${backKey}Set`} />
    </div>,
    document.body
  );
};

export default BookScreen;
