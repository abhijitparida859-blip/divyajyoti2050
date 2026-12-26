// ============================================================================
//  SERVICES PAGE (bottom bar → Services). Two ways to the same 24 services:
//  • Divya Nagari: four islands in the sea; a touched island comes near, each thing carries its name.
//  • List: every service with picture and name on one page (one tap, the choice is kept).
//  Search stands above both. The page lies over the current one, the bottom bar stays usable.
//  Day and night come from the Sun at the saved place, the same in every theme (.dj-nagari, index.css).
// ============================================================================
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, HeartHandshake, List, Map as MapIcon, Search } from 'lucide-react';
import { useI18n } from '../../../localization/i18n';
import { useBackToClose } from '../../../core/ui/useBackToClose';
import { dailyPlace, readJson, whenWords, writeJson, type Lang, type Tri } from '../../../core/daily/dailyCommon';
import { getIstCivilDateParts } from '../../../core/astronomy/istTime';
import { supportReady } from '../../../core/support/support';
import type { FestivalHit, SearchTool } from '../../../core/search/appSearch';
import type { NavTab } from '../navTab';
import { SevaSearch } from '../SevaSearch';
import { SEVA_GROUPS, SevaMenu, SUPPORT_ITEM, thingPicture, type SevaItem } from '../SevaMenu';
import { NagariMap } from './NagariMap';
import { isNight, nagariFacts, NextFestival, type NagariFacts } from './nagariFacts';

const VIEW_KEY = 'divyajyoti_seva_view_v1';
type View = 'map' | 'list';

const itemOf = (icon: string) => SEVA_GROUPS.flatMap((g) => g.items).find((i) => i.icon === icon)!;
let festivalSearch: NextFestival | null = null;

interface Props {
  activeTab: NavTab;
  onOpen: (item: SevaItem | SearchTool) => void;
  onFestival: (hit: FestivalHit) => void;
  onClose: () => void;
  /** Account and Settings, under the list. */
  footer: React.ReactNode;
}

/** Height of an element, kept up to date. */
function useHeight(): [React.RefCallback<HTMLDivElement>, number] {
  const [h, setH] = useState(0);
  const ro = useRef<ResizeObserver | null>(null);
  const ref = useMemo(
    () => (el: HTMLDivElement | null) => {
      ro.current?.disconnect();
      if (!el) return;
      const read = () => setH(Math.round(el.getBoundingClientRect().height));
      read();
      if (typeof ResizeObserver === 'undefined') return;
      ro.current = new ResizeObserver(read);
      ro.current.observe(el);
    },
    [],
  );
  return [ref, h];
}

/** "Useful now": three facts of today, each opens the service it belongs to. */
export const NowStrip: React.FC<{ facts: NagariFacts | null; next: { name: Tri; days: number } | null; onOpen: (item: SevaItem) => void }> = ({ facts, next, onOpen }) => {
  const { language, formatTime } = useI18n();
  const L = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);
  const lang = language as Lang;
  const festival = facts?.today
    ? { head: L('ଆଜି', 'आज', 'Today'), text: facts.today[lang] }
    : next
      ? { head: whenWords(lang, next.days), text: next.name[lang] }
      : { head: L('ଆଗାମୀ ପର୍ବ', 'आगे का पर्व', 'Coming up'), text: '…' };
  const cells = [
    {
      id: 'choghadiya',
      head: facts?.good?.now ? L('ଏବେ ଶୁଭ', 'अभी शुभ', 'Good now') : L('ପରବର୍ତ୍ତୀ ଶୁଭ', 'अगला शुभ', 'Next good time'),
      text: !facts ? '…' : !facts.good ? '—' : facts.good.now ? L(`${formatTime(facts.good.clock)} ଯାଏଁ`, `${formatTime(facts.good.clock)} तक`, `till ${formatTime(facts.good.clock)}`) : formatTime(facts.good.clock),
    },
    { id: 'festivals', ...festival },
    {
      id: 'sky',
      head: facts?.moonrise?.tomorrow ? L('ଚନ୍ଦ୍ରୋଦୟ, କାଲି', 'चंद्रोदय, कल', 'Moonrise tomorrow') : L('ଚନ୍ଦ୍ରୋଦୟ', 'चंद्रोदय', 'Moonrise'),
      text: !facts ? '…' : facts.moonrise ? formatTime(facts.moonrise.clock) : '—',
    },
  ];
  return (
    <div data-testid="nagari-now" className="grid grid-cols-3 gap-2">
      {cells.map((c) => (
        <button key={c.id} type="button" data-testid={`nagari-now-${c.id}`} onClick={() => onOpen(itemOf(c.id))} className="dj-nagari-now flex min-h-[3.25rem] flex-col items-center justify-center rounded-2xl px-1 py-1.5 text-center cursor-pointer active:scale-[0.97]">
          <img src={thingPicture(itemOf(c.id).icon)} alt="" draggable={false} className="dj-nagari-now-pic h-11 w-11 object-contain" />
          <span className="text-xs leading-tight text-dj-muted">{c.head}</span>
          <span className="line-clamp-2 text-[0.8125rem] font-bold leading-tight">{c.text}</span>
        </button>
      ))}
    </div>
  );
};

export const SevaPage: React.FC<Props> = ({ activeTab, onOpen, onFestival, onClose, footer }) => {
  const { language } = useI18n();
  const L = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);
  const [view, setView] = useState<View>(() => (readJson<string>(VIEW_KEY, 'map') === 'list' ? 'list' : 'map'));
  const [focus, setFocus] = useState<number | null>(null);
  const [query, setQuery] = useState('');
  const [facts, setFacts] = useState<NagariFacts | null>(null);
  const [next, setNext] = useState<NextFestival['hit']>(null);
  const [topRef, top] = useHeight();
  const [lowRef, low] = useHeight();
  const input = useRef<HTMLInputElement | null>(null);
  const root = useRef<HTMLDivElement | null>(null);
  const night = useMemo(() => isNight(new Date(), dailyPlace()), []);
  const searching = query.trim().length > 0;
  const map = view === 'map' && !searching;
  useBackToClose(map && focus !== null, 'djSevaIsle', () => setFocus(null));

  useEffect(() => {
    const before = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    root.current?.focus();
    return () => {
      document.body.style.overflow = before;
    };
  }, []);

  // The facts take the engine a moment: the page is on screen first
  useEffect(() => {
    let off = false;
    let timer = 0;
    const read = () => {
      const now = new Date();
      const place = dailyPlace();
      const f = nagariFacts(now, place);
      setFacts(f);
      if (f.today) return;
      const fresh = new NextFestival(getIstCivilDateParts(now), place);
      if (festivalSearch?.key !== fresh.key) festivalSearch = fresh;
      const search = festivalSearch;
      const go = () => {
        if (off) return;
        search.step();
        if (search.done) setNext(search.hit);
        else timer = window.setTimeout(go, 16);
      };
      go();
    };
    timer = window.setTimeout(read, 350);
    const tick = window.setInterval(() => setFacts(nagariFacts(new Date(), dailyPlace())), 60000);
    return () => {
      off = true;
      window.clearTimeout(timer);
      window.clearInterval(tick);
    };
  }, []);

  const choose = (v: View) => {
    setView(v);
    setFocus(null);
    writeJson(VIEW_KEY, v);
  };
  const toList = view === 'map';
  const round = 'inline-flex min-h-[2.875rem] shrink-0 items-center justify-center rounded-full border border-dj-line bg-dj-surface text-dj-text shadow-[0_3px_10px_rgba(0,0,0,0.18)] cursor-pointer active:scale-95';

  if (typeof document === 'undefined') return null;
  return createPortal(
    <div
      ref={root}
      role="dialog"
      aria-label={L('ସେବା', 'सेवाएँ', 'Services')}
      tabIndex={-1}
      data-testid="dj-more-sheet"
      data-detail-screen=""
      data-night={night || undefined}
      data-no-drag-scroll=""
      onKeyDown={(e) => {
        if (e.key !== 'Escape') return;
        if (searching) setQuery('');
        else if (focus !== null) setFocus(null);
        else onClose();
      }}
      className={`dj-page dj-nagari ${night ? 'dj-nagari-night' : ''} fixed inset-x-0 top-0 z-[10030] flex flex-col overflow-hidden bg-dj-bg text-dj-text outline-none print:hidden`}
      style={{ bottom: 'var(--dj-bottom-nav-h, 4rem)' }}
    >
      {map && <NagariMap language={language} night={night} focus={focus} onFocus={setFocus} activeTab={activeTab} onOpen={onOpen} top={top} bottom={low} />}

      <div ref={topRef} className={`relative z-10 mx-auto w-full max-w-3xl px-3 pb-2 pt-[max(0.625rem,env(safe-area-inset-top))] ${searching ? 'flex-1 overflow-y-auto overscroll-contain' : ''}`}>
        {map && focus !== null ? (
          <div className="flex items-center gap-2">
            <button type="button" data-testid="nagari-back" onClick={() => setFocus(null)} aria-label={L('ପୂରା ନଗରୀ', 'पूरी नगरी', 'The whole city')} className={`${round} w-[2.875rem]`}>
              <ArrowLeft className="h-6 w-6" aria-hidden="true" />
            </button>
            <h2 className="flex min-h-[2.875rem] min-w-0 flex-1 items-center justify-center rounded-full border border-dj-line bg-dj-surface px-4 text-center text-lg font-bold leading-tight shadow-[0_3px_10px_rgba(0,0,0,0.18)]">{SEVA_GROUPS[focus].title[language]}</h2>
            <button
              type="button"
              data-testid="nagari-search"
              onClick={() => {
                setFocus(null);
                window.setTimeout(() => input.current?.focus(), 60);
              }}
              aria-label={L('ଖୋଜନ୍ତୁ', 'खोजें', 'Search')}
              className={`${round} w-[2.875rem]`}
            >
              <Search className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        ) : (
          <SevaSearch
            query={query}
            onQuery={setQuery}
            onTool={onOpen}
            onFestival={onFestival}
            inputRef={input}
            aside={
              <button type="button" data-testid="seva-view-toggle" onClick={() => choose(toList ? 'list' : 'map')} className={`${round} gap-1.5 px-3.5 text-[0.9375rem] font-bold`}>
                {toList ? <List className="h-5 w-5" aria-hidden="true" /> : <MapIcon className="h-5 w-5" aria-hidden="true" />}
                {toList ? L('ତାଲିକା', 'सूची', 'List') : L('ନଗରୀ', 'नगरी', 'City')}
              </button>
            }
          />
        )}
      </div>

      {view === 'list' && !searching && (
        <div data-testid="seva-list" className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pb-6 pt-1">
          <div className="mx-auto max-w-3xl">
            <SevaMenu language={language} activeTab={activeTab} onOpen={onOpen} />
            <div className="mt-4 space-y-2">{footer}</div>
          </div>
        </div>
      )}

      {map && <div className="flex-1" aria-hidden="true" />}
      {map && (
        <div ref={lowRef} className="relative z-10 w-full">
          {focus === null ? (
            <div className="dj-nagari-low rounded-t-3xl px-3 pb-3 pt-2.5">
              <div className="mx-auto max-w-3xl">
                <div className="dj-nagari-low-head mb-1.5 flex min-h-[1.75rem] items-center justify-between gap-2 px-1">
                  <h3 className="text-base font-bold">{L('ଏବେ କାମର', 'अभी काम की', 'Useful now')}</h3>
                  {supportReady() && (
                    <button type="button" data-testid="nagari-support" onClick={() => onOpen(SUPPORT_ITEM)} className="-my-2 inline-flex min-h-[2.75rem] items-center gap-1.5 text-sm font-semibold text-dj-accent cursor-pointer">
                      <HeartHandshake className="h-5 w-5" aria-hidden="true" />
                      {SUPPORT_ITEM.label[language]}
                    </button>
                  )}
                </div>
                <NowStrip facts={facts} next={next} onOpen={onOpen} />
              </div>
            </div>
          ) : (
            <div className="mx-auto grid max-w-3xl grid-cols-4 gap-1.5 px-2.5 pb-2.5 pt-1">
              {SEVA_GROUPS.map((g, i) => (
                <button
                  key={g.id}
                  type="button"
                  data-testid={`seva-chip-${g.id}`}
                  data-seva-group={g.id}
                  aria-pressed={i === focus}
                  onClick={() => setFocus(i)}
                  className={`flex min-h-[3rem] items-center justify-center rounded-2xl px-1 text-center text-[min(0.8125rem,3.7vw)] font-bold leading-tight shadow-[0_2px_7px_rgba(0,0,0,0.22)] cursor-pointer active:scale-95 ${i === focus ? 'dj-seva-pill' : 'bg-dj-surface text-dj-text'}`}
                >
                  {g.title[language]}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>,
    document.body,
  );
};
