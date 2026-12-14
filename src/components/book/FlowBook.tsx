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
}

const useIsoLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;
const PAD = 11; // inside a page, left and right
const ROW_GAP = 6;
const SPREAD_GAP = 6;
const FOOT = 26; // page number

export const FlowBook: React.FC<Props> = ({ items, groupTitle, groupTab, startKey, testId, loading, onNearEnd }) => {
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
  const sig = `${Math.round(sheetWidth)}|${box.rem}|${language}`;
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
    () => (ready ? layPages(items.map((i) => ({ key: i.key, group: i.group, height: heights.get(i.key) ?? 0 })), { room: box.room - FOOT, head: heights.get('#head') ?? 0, gap: ROW_GAP }) : []),
    [ready, items, heights, box.room]
  );
  // While new rows are being measured the old pages stay on screen
  if (pages.length) pagesRef.current = pages;
  const shown = items.length ? pagesRef.current : [];
  const nodes = useMemo(() => new Map(items.map((i) => [i.key, i.node])), [items]);

  // ── The row being read stays on screen when pages are added before it ──
  const readingRef = useRef<string | undefined>(startKey);
  useIsoLayoutEffect(() => {
    if (!pages.length) return;
    setTotal(pages.length);
    const pageOf = (key?: string) => (key ? pages.findIndex((p) => pageKeys(p).includes(key)) : -1);
    let want = pageOf(readingRef.current);
    if (want < 0) want = Math.max(0, pageOf(startKey));
    const view = isSpread ? want - (want % 2) : want;
    if (view !== viewStart || total === 0) setOpening((o) => ({ id: o.id + 1, page: want }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pages]);
  useEffect(() => {
    const page = pagesRef.current[viewStart];
    const keys = page && pageKeys(page);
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
  const tabRowRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const row = tabRowRef.current;
    const tab = row?.querySelector<HTMLElement>('[aria-current="true"]');
    if (row && tab) row.scrollTo?.({ left: tab.offsetLeft - row.clientWidth / 2 + tab.offsetWidth / 2, behavior: 'smooth' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [here[0], groups.length]);

  const headOf = useCallback((title: string) => (
    <div className="flex items-center gap-2 pb-1.5 pt-0.5">
      <span className="shrink-0 text-base font-bold leading-snug text-dj-accent">{title}</span>
      <span aria-hidden="true" className="h-px flex-1 bg-gradient-to-r from-dj-accent/60 to-transparent" />
    </div>
  ), []);

  const bookHeight = Math.max(0, ...shown.map((p) => p.height)) + FOOT + 18;
  const renderSheet = (page: SheetPage, live: boolean) => {
    const p = page === null ? undefined : shown[page];
    return (
      <div
        className="relative overflow-hidden rounded-[0.5rem] border border-dj-line bg-dj-surface text-dj-text"
        style={{ height: bookHeight, padding: `8px ${PAD - 1}px`, visibility: p ? undefined : 'hidden', pointerEvents: live ? undefined : 'none' }}
      >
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
            <span className="absolute inset-x-0 bottom-1.5 text-center text-xs tabular-nums text-dj-muted">{formatNumber((page as number) + 1)}</span>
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
        <div ref={measureRef} aria-hidden="true" className="pointer-events-none invisible absolute left-0 top-0 h-0 overflow-hidden" style={{ width: sheetWidth - PAD * 2 }}>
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
