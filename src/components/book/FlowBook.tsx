// ============================================================================
//  FLOW BOOK — a long list read as a small book on the page, instead of scrolled.
//  The rows are measured and laid out on pages that fit the screen at any text size;
//  every group (a month) begins on a fresh page and has its own tab above the book.
//  Rows may keep arriving while it is open: the page being read stays where it is.
// ============================================================================
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useI18n } from '../../localization/i18n';
import type { SheetPage } from '../panjika/bookFlip';
import { BookStage } from './BookStage';
import { type FlowPage, layPages, pageKeys } from './flowPages';
import { useBookTurn } from './useBookTurn';

export interface FlowItem {
  /** Another content needs another key: heights are remembered by it. */
  key: string;
  group: string;
  node: React.ReactNode;
}

interface Props {
  items: FlowItem[];
  groupTitle: (group: string) => string;
  /** Short name on the tab. */
  groupTab?: (group: string) => string;
  /** The book opens on the page with this row. */
  startKey?: string;
  testId: string;
  /** More rows are being worked out. */
  loading?: boolean;
  /** The last pages are open: time to get more rows. */
  onNearEnd?: () => void;
  /** 'granth': cream paper with a gold double frame and corner flowers (the same in every theme). */
  paper?: 'plain' | 'granth';
  /** The first chapter on the open page and all of them (called when it changes). */
  onShowGroup?: (group: string, all: string[]) => void;
  /** Opens the page with this row whenever `n` changes. */
  goTo?: { key: string; n: number };
}

/** A gold corner flower of a granth page; turned for each corner. */
const GranthCorner: React.FC<{ at: 'tl' | 'tr' | 'bl' | 'br' }> = ({ at }) => {
  const place = { tl: 'left-[3px] top-[3px]', tr: 'right-[3px] top-[3px] -scale-x-100', bl: 'left-[3px] bottom-[3px] -scale-y-100', br: 'right-[3px] bottom-[3px] -scale-100' }[at];
  return (
    <svg aria-hidden="true" viewBox="0 0 26 26" className={`dj-granth-corner ${place}`}>
      <path d="M2 2h9M2 2v9" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" />
      <path d="M6 6c4 0 7 2 8 6-4-1-6-4-8-6Z" fill="currentColor" opacity="0.85" />
      <path d="M6 6c0 4 2 7 6 8-1-4-4-6-6-8Z" fill="currentColor" opacity="0.6" />
      <circle cx="5" cy="5" r="1.6" fill="currentColor" />
    </svg>
  );
};

const useIsoLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;
const PAD = 11; // inside a page, left and right
const ROW_GAP = 6;
const SPREAD_GAP = 6;
const FOOT = 26; // page number

export const FlowBook: React.FC<Props> = ({ items, groupTitle, groupTab, startKey, testId, loading, onNearEnd, paper = 'plain', onShowGroup, goTo }) => {
  const granth = paper === 'granth';
  const pad = granth ? 26 : PAD;
  const padTop = granth ? 22 : 8;
  const foot = granth ? 34 : FOOT;
  const { language, formatNumber } = useI18n();
  const L = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);
  const boxRef = useRef<HTMLDivElement | null>(null);
  const measureRef = useRef<HTMLDivElement | null>(null);
  const [box, setBox] = useState({ width: 0, rem: 16, room: 480 });

  useIsoLayoutEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const read = () => {
      const next = {
        width: el.clientWidth,
        rem: parseFloat(window.getComputedStyle(document.documentElement).fontSize) || 16,
        room: Math.round(Math.max(330, window.innerHeight * 0.64)),
      };
      // A phone's address bar sliding away is not a new size
      setBox((was) => (was.width === next.width && was.rem === next.rem && Math.abs(was.room - next.room) < 60 ? was : next));
    };
    read();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(read);
    ro.observe(el);
    window.addEventListener('resize', read);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', read);
    };
  }, []);

  // ── Turning ──
  const [opening, setOpening] = useState({ id: 0, page: 0 });
  const pagesRef = useRef<FlowPage[]>([]);
  const [total, setTotal] = useState(0);
  const turn = useBookTurn({ open: true, total, startAt: opening.page, bookKey: String(opening.id) });
  const { isSpread, viewStart, goNext, goPrev, jumpTo, canNext, canPrev } = turn;
  const sheetWidth = isSpread ? (box.width - SPREAD_GAP) / 2 : box.width;

  // ── Heights: a row is drawn once out of sight, measured, and remembered ──
  const heightsRef = useRef<{ sig: string; map: Map<string, number> }>({ sig: '', map: new Map() });
  const [, measured] = useState(0);
  const sig = `${Math.round(sheetWidth)}|${box.rem}|${language}|${paper}`;
  if (heightsRef.current.sig !== sig) heightsRef.current = { sig, map: new Map() };
  const heights = heightsRef.current.map;
  const missing = box.width > 0 ? items.filter((i) => !heights.has(i.key)) : [];
  const needsHead = box.width > 0 && !heights.has('#head');
  useIsoLayoutEffect(() => {
    const el = measureRef.current;
    if (!el) return;
    el.querySelectorAll<HTMLElement>(':scope > [data-flow-key]').forEach((row) => heights.set(row.dataset.flowKey as string, row.offsetHeight));
    if (missing.length || needsHead) measured((n) => n + 1);
  });

  const ready = box.width > 0 && missing.length === 0 && !needsHead && items.length > 0;
  const pages = useMemo<FlowPage[]>(
    () => (ready ? layPages(items.map((i) => ({ key: i.key, group: i.group, height: heights.get(i.key) ?? 0 })), { room: box.room - foot - (padTop - 8), head: heights.get('#head') ?? 0, gap: ROW_GAP }) : []),
    [ready, items, heights, box.room, foot, padTop]
  );
  // While new rows are being measured the old pages stay on screen
  if (pages.length) pagesRef.current = pages;
  const shown = items.length ? pagesRef.current : [];
  const nodes = useMemo(() => new Map(items.map((i) => [i.key, i.node])), [items]);

  // ── The row being read stays on screen when pages are added before it ──
  const readingRef = useRef<string | undefined>(startKey);
  const readingGroupRef = useRef<string | undefined>(undefined);
  // The page asked for: until the book shows it, the page on screen says nothing about what is read
  const pendingRef = useRef<number | null>(null);
  useIsoLayoutEffect(() => {
    if (!pages.length) return;
    setTotal(pages.length);
    const pageOf = (key?: string) => (key ? pages.findIndex((p) => pageKeys(p).includes(key)) : -1);
    let want = pageOf(readingRef.current);
    if (want < 0) {
      // The row itself is gone (its content changed): stay in the chapter that is being read
      const start = pageOf(startKey);
      const group = readingGroupRef.current;
      const inGroup = (i: number) => i >= 0 && pages[i].blocks.some((b) => b.group === group);
      const chapter = pages.findIndex((_, i) => inGroup(i));
      want = Math.max(0, chapter < 0 || inGroup(start) ? start : chapter);
    }
    const view = isSpread ? want - (want % 2) : want;
    if (view !== viewStart || total === 0) {
      pendingRef.current = view;
      setOpening((o) => ({ id: o.id + 1, page: want }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pages]);
  useEffect(() => {
    if (pendingRef.current !== null) {
      if (viewStart !== pendingRef.current) return;
      pendingRef.current = null;
    }
    const page = pagesRef.current[viewStart];
    const keys = page && pageKeys(page);
    if (total && page) readingGroupRef.current = page.blocks[0]?.group;
    if (total && keys && !keys.includes(readingRef.current ?? '')) readingRef.current = keys[0];
  }, [viewStart, total]);

  const nearEnd = total > 0 && viewStart + (isSpread ? 2 : 1) >= total - 1;
  const onNearEndRef = useRef(onNearEnd);
  onNearEndRef.current = onNearEnd;
  useEffect(() => {
    if (nearEnd && !loading) onNearEndRef.current?.();
  }, [nearEnd, loading, total]);

  // ── Tabs: one per group ──
  const groups = useMemo(() => {
    const out: { id: string; page: number }[] = [];
    shown.forEach((p, i) =>
      p.blocks.forEach((b) => {
        if (!out.some((g) => g.id === b.group)) out.push({ id: b.group, page: i });
      })
    );
    return out;
  }, [shown]);
  const here = (shown[viewStart]?.blocks ?? []).map((b) => b.group);
  const onShowGroupRef = useRef(onShowGroup);
  onShowGroupRef.current = onShowGroup;
  useEffect(() => {
    if (here[0] && pendingRef.current === null) onShowGroupRef.current?.(here[0], here);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [here[0], viewStart]);
  useEffect(() => {
    if (!goTo) return;
    const page = pagesRef.current.findIndex((p) => pageKeys(p).includes(goTo.key));
    if (page >= 0) jumpTo(page);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [goTo?.n]);
  const tabRowRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const row = tabRowRef.current;
    const tab = row?.querySelector<HTMLElement>('[aria-current="true"]');
    if (row && tab) row.scrollTo?.({ left: tab.offsetLeft - row.clientWidth / 2 + tab.offsetWidth / 2, behavior: 'smooth' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [here[0], groups.length]);

  const headOf = useCallback((title: string) => (
    granth ? (
      <div className="flex items-center gap-2 pb-2 pt-0.5">
        <span aria-hidden="true" className="h-px flex-1 bg-gradient-to-l from-dj-accent/70 to-transparent" />
        <span aria-hidden="true" className="h-1.5 w-1.5 rotate-45 bg-dj-accent/80" />
        <span className="min-w-0 text-center text-[1.0625rem] font-bold leading-snug text-dj-accent">{title}</span>
        <span aria-hidden="true" className="h-1.5 w-1.5 rotate-45 bg-dj-accent/80" />
        <span aria-hidden="true" className="h-px flex-1 bg-gradient-to-r from-dj-accent/70 to-transparent" />
      </div>
    ) : (
      <div className="flex items-center gap-2 pb-1.5 pt-0.5">
        <span className="shrink-0 text-base font-bold leading-snug text-dj-accent">{title}</span>
        <span aria-hidden="true" className="h-px flex-1 bg-gradient-to-r from-dj-accent/60 to-transparent" />
      </div>
    )
  ), [granth]);

  const bookHeight = Math.max(0, ...shown.map((p) => p.height)) + foot + padTop + 10;
  const renderSheet = (page: SheetPage, live: boolean) => {
    const p = page === null ? undefined : shown[page];
    return (
      <div
        className={
          granth
            ? 'dj-granth dj-granth-page relative overflow-hidden rounded-[0.6rem] font-serif text-dj-text'
            : 'relative overflow-hidden rounded-[0.5rem] border border-dj-line bg-dj-surface text-dj-text'
        }
        style={{ height: bookHeight, padding: `${padTop}px ${pad - 1}px 8px`, visibility: p ? undefined : 'hidden', pointerEvents: live ? undefined : 'none' }}
      >
        {granth && (
          <>
            <span aria-hidden="true" className="dj-granth-frame" />
            <GranthCorner at="tl" />
            <GranthCorner at="tr" />
            <GranthCorner at="bl" />
            <GranthCorner at="br" />
          </>
        )}
        {p && (
          <>
            {p.blocks.map((b) => (
              <div key={b.group}>
                {headOf(groupTitle(b.group))}
                {b.keys.map((k) => (
                  <div key={k} style={{ paddingBottom: ROW_GAP }}>
                    {nodes.get(k)}
                  </div>
                ))}
              </div>
            ))}
            <span className={`absolute inset-x-0 text-center text-xs tabular-nums text-dj-muted ${granth ? 'bottom-3.5' : 'bottom-1.5'}`}>
              {granth ? `— ${formatNumber((page as number) + 1)} —` : formatNumber((page as number) + 1)}
            </span>
          </>
        )}
      </div>
    );
  };
  const arrow = 'inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-dj-line bg-dj-surface-2 cursor-pointer active:scale-95 disabled:cursor-not-allowed disabled:opacity-35';
  const lastShown = Math.min(total, viewStart + (isSpread ? 2 : 1));

  return (
    <div ref={boxRef} data-testid={testId} className="relative" data-no-month-swipe="">
      {(missing.length > 0 || needsHead) && (
        <div ref={measureRef} aria-hidden="true" className={`pointer-events-none invisible absolute left-0 top-0 h-0 overflow-hidden ${granth ? 'dj-granth font-serif' : ''}`} style={{ width: sheetWidth - pad * 2 }}>
          <div data-flow-key="#head">{headOf(items[0] ? groupTitle(items[0].group) : 'X')}</div>
          {missing.map((i) => (
            <div key={i.key} data-flow-key={i.key}>
              {i.node}
            </div>
          ))}
        </div>
      )}

      {/* Before anything can be measured (first paint on the server side): a plain list */}
      {box.width === 0 && (
        <div className="flex flex-col" style={{ gap: ROW_GAP }}>
          {items.map((i) => (
            <div key={i.key}>{i.node}</div>
          ))}
        </div>
      )}

      {shown.length > 0 && total > 0 && (
        <>
          {groups.length > 1 && (
            <div ref={tabRowRef} className="no-scrollbar relative mb-2 flex gap-1.5 overflow-x-auto pb-0.5">
              {groups.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  data-testid={`${testId}-tab-${g.id}`}
                  aria-current={here.includes(g.id)}
                  onClick={() => jumpTo(g.page)}
                  className={`min-h-[2.75rem] shrink-0 rounded-t-xl rounded-b-md border px-3 text-sm font-semibold cursor-pointer ${here.includes(g.id) ? 'border-dj-accent bg-dj-accent text-dj-on-accent' : 'border-dj-line bg-dj-surface-2'}`}
                >
                  {(groupTab ?? groupTitle)(g.id)}
                </button>
              ))}
            </div>
          )}
          <div data-no-drag-scroll="" className="select-none" style={{ touchAction: 'pan-y' }} {...turn.dragProps}>
            <BookStage
              turn={turn}
              total={total}
              testId={`${testId}-pages`}
              sizer={<div aria-hidden="true" className="[grid-area:1/1]" style={{ height: bookHeight, width: box.width }} />}
              renderSheet={renderSheet}
            />
          </div>
          <div className="mt-2 flex items-center gap-2">
            <button type="button" data-testid={`${testId}-prev`} onClick={goPrev} disabled={!canPrev} aria-label={L('ପୂର୍ବ ପୃଷ୍ଠା', 'पिछला पन्ना', 'Previous page')} className={arrow}>
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </button>
            <p className="min-w-0 flex-1 text-center text-sm leading-snug text-dj-muted" data-testid={`${testId}-label`}>
              <span className="font-semibold tabular-nums text-dj-text">
                {L('ପୃଷ୍ଠା', 'पन्ना', 'Page')} {formatNumber(viewStart + 1)}
                {lastShown > viewStart + 1 ? `–${formatNumber(lastShown)}` : ''} / {formatNumber(total)}
                {loading ? '…' : ''}
              </span>
              {viewStart === 0 && total > 1 && <span className="block text-xs">{L('ପୃଷ୍ଠା ଟାଣି ଓଲଟାନ୍ତୁ', 'पन्ना खींचकर पलटें', 'Drag the page to turn it')}</span>}
            </p>
            <button type="button" data-testid={`${testId}-next`} onClick={goNext} disabled={!canNext} aria-label={L('ପରବର୍ତ୍ତୀ ପୃଷ୍ଠା', 'अगला पन्ना', 'Next page')} className={arrow}>
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </>
      )}
    </div>
  );
};

export default FlowBook;
