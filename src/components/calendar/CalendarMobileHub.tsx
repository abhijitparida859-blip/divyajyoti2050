import React, { useEffect, useRef } from 'react';
import {
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  Layers,
  LayoutGrid,
} from 'lucide-react';
import type { Language } from '../../localization/i18n';

export type CalendarMobileSectionId = 'day' | 'guidance' | 'festivals' | 'studio';

export interface CalendarMobileSectionSpec {
  id: CalendarMobileSectionId;
  emoji: string;
  shortLabel: { or: string; hi: string; en: string };
}

export const CALENDAR_MOBILE_SECTIONS: readonly CalendarMobileSectionSpec[] = [
  {
    id: 'day',
    emoji: '📅',
    shortLabel: { or: 'ଦିନ ବିବରଣୀ', hi: 'दिन विवरण', en: 'Selected Day' },
  },
  {
    id: 'guidance',
    emoji: '🧭',
    shortLabel: { or: 'କର୍ମ ଓ ମାର୍ଗଦର୍ଶନ', hi: 'कर्म व मार्गदर्शन', en: 'Daily Guidance' },
  },
  {
    id: 'festivals',
    emoji: '🎉',
    shortLabel: { or: 'ମାସର ପର୍ବ', hi: 'मास के पर्व', en: 'Month Festivals' },
  },
  {
    id: 'studio',
    emoji: '🎨',
    shortLabel: { or: 'ପୋଷ୍ଟର ଓ ପ୍ରିଣ୍ଟ', hi: 'पोस्टर व प्रिंट', en: 'Poster & Print' },
  },
];

interface TabStripProps {
  activeSection: CalendarMobileSectionId;
  allMode: boolean;
  onSelectSection: (id: CalendarMobileSectionId) => void;
  onToggleAllMode: () => void;
  language: Language;
  stickyTopPx?: number;
  festivalCount?: number;
  formatNumber?: (n: number | string) => string;
}

export const CalendarMobileTabStrip: React.FC<TabStripProps> = React.memo(
  ({
    activeSection,
    allMode,
    onSelectSection,
    onToggleAllMode,
    language,
    stickyTopPx,
    festivalCount = 0,
    formatNumber = (n: number | string) => String(n),
  }) => {
    const tabListRef = useRef<HTMLDivElement | null>(null);
    const activeTabRef = useRef<HTMLButtonElement | null>(null);
    const L = (orText: string, hiText: string, enText: string) =>
      language === 'or' ? orText : language === 'hi' ? hiText : enText;

    useEffect(() => {
      const container = tabListRef.current;
      const el = activeTabRef.current;
      if (allMode || !container || !el) return;
      try {
        const targetLeft = el.offsetLeft - container.clientWidth / 2 + el.clientWidth / 2;
        if (typeof container.scrollTo === 'function') {
          container.scrollTo({ left: Math.max(0, targetLeft), behavior: 'smooth' });
        }
      } catch {
        /* ignore in SSR/JSDOM */
      }
    }, [activeSection, allMode]);

    return (
      <div
        data-testid="calendar-mobile-hub-tabs"
        style={typeof stickyTopPx === 'number' && stickyTopPx > 0 ? { top: `${stickyTopPx}px` } : undefined}
        className={`sticky z-30 lg:hidden rounded-2xl border border-cosmic-gold/30 bg-[#080d22]/95 backdrop-blur-md p-1.5 shadow-xl flex items-center gap-1.5 ${
          typeof stickyTopPx === 'number' && stickyTopPx > 0 ? '' : 'top-0'
        }`}
      >
        <div
          ref={tabListRef}
          data-horizontal-scroll="true"
          className="flex-1 min-w-0 flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5"
          role="tablist"
          aria-label={L('କ୍ୟାଲେଣ୍ଡର ବିଭାଗ', 'कैलेंडर विभाग', 'Calendar Sections')}
        >
          {CALENDAR_MOBILE_SECTIONS.map((sec) => {
            const isActive = !allMode && activeSection === sec.id;
            return (
              <button
                key={sec.id}
                ref={isActive ? activeTabRef : undefined}
                type="button"
                role="tab"
                aria-selected={isActive}
                data-testid={`calendar-mobile-tab-${sec.id}`}
                onClick={() => onSelectSection(sec.id)}
                className={`shrink-0 inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[11px] font-bold transition-all cursor-pointer whitespace-nowrap min-h-[36px] border ${
                  isActive
                    ? 'bg-gradient-to-r from-amber-400/25 via-cosmic-gold/20 to-amber-500/20 border-cosmic-gold text-amber-200 shadow-[0_0_14px_-3px_rgba(251,191,36,0.5)]'
                    : 'bg-white/[0.03] border-white/10 text-slate-300 hover:text-amber-100 hover:border-cosmic-gold/40'
                }`}
              >
                <span className="text-xs leading-none" aria-hidden="true">
                  {sec.emoji}
                </span>
                <span>{sec.shortLabel[language]}</span>
                {sec.id === 'festivals' && festivalCount > 0 && (
                  <span className="rounded-full bg-amber-500/25 px-1.5 py-0.5 text-[9px] font-black text-amber-200">
                    {formatNumber(festivalCount)}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          data-testid="calendar-mobile-view-toggle"
          aria-pressed={allMode}
          onClick={onToggleAllMode}
          title={
            allMode
              ? L('ଟ୍ୟାବ୍ ମୋଡ୍ କୁ ଫେରନ୍ତୁ', 'टैब व्यू पर लौटें', 'Switch to Focused Tabs')
              : L('ସବୁ ବିଭାଗ ଏକାଠି ଦେଖନ୍ତୁ', 'सभी विभाग एक साथ देखें', 'View All Sections')
          }
          className={`shrink-0 inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-[10.5px] font-extrabold border transition-all cursor-pointer min-h-[36px] ${
            allMode
              ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200'
              : 'bg-slate-900/90 border-white/15 text-slate-300 hover:border-cosmic-gold/40 hover:text-amber-200'
          }`}
        >
          {allMode ? (
            <>
              <Layers className="w-3.5 h-3.5 shrink-0" />
              <span>{L('ଟ୍ୟାବ୍', 'टैब', 'Tabs')}</span>
            </>
          ) : (
            <>
              <LayoutGrid className="w-3.5 h-3.5 shrink-0" />
              <span>{L('ସବୁ', 'सभी', 'All')}</span>
            </>
          )}
        </button>
      </div>
    );
  }
);

interface StepFooterProps {
  activeSection: CalendarMobileSectionId;
  onSelectSection: (id: CalendarMobileSectionId) => void;
  language: Language;
  formatNumber: (n: number | string) => string;
}

export const CalendarMobileStepFooter: React.FC<StepFooterProps> = React.memo(
  ({ activeSection, onSelectSection, language, formatNumber }) => {
    const L = (orText: string, hiText: string, enText: string) =>
      language === 'or' ? orText : language === 'hi' ? hiText : enText;

    const currentIndex = Math.max(
      0,
      CALENDAR_MOBILE_SECTIONS.findIndex((s) => s.id === activeSection)
    );
    const prevSec = currentIndex > 0 ? CALENDAR_MOBILE_SECTIONS[currentIndex - 1] : null;
    const nextSec =
      currentIndex < CALENDAR_MOBILE_SECTIONS.length - 1
        ? CALENDAR_MOBILE_SECTIONS[currentIndex + 1]
        : null;

    return (
      <div
        data-testid="calendar-mobile-step-footer"
        className="lg:hidden rounded-2xl border border-cosmic-gold/30 bg-[#080d22]/95 p-3 shadow-xl space-y-2.5"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10.5px] font-bold text-amber-300/95">
            {L('ପର୍ଯ୍ୟାୟ', 'चरण', 'Step')} {formatNumber(currentIndex + 1)}/{formatNumber(CALENDAR_MOBILE_SECTIONS.length)}
          </span>
          <div className="flex items-center gap-1.5" aria-hidden="true">
            {CALENDAR_MOBILE_SECTIONS.map((sec, idx) => (
              <span
                key={sec.id}
                className={`h-1.5 rounded-full transition-all ${
                  idx === currentIndex
                    ? 'w-5 bg-cosmic-gold'
                    : idx < currentIndex
                      ? 'w-2 bg-amber-500/60'
                      : 'w-2 bg-slate-700'
                }`}
              />
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between gap-2">
          {prevSec ? (
            <button
              type="button"
              data-testid="calendar-mobile-prev-btn"
              onClick={() => onSelectSection(prevSec.id)}
              className="inline-flex items-center gap-1 rounded-xl border border-white/15 bg-white/[0.04] hover:bg-white/[0.08] px-3 py-2 text-xs font-bold text-slate-200 transition-colors cursor-pointer min-h-[38px]"
            >
              <ChevronLeft className="w-3.5 h-3.5 shrink-0" />
              <span>{prevSec.shortLabel[language]}</span>
            </button>
          ) : (
            <div />
          )}

          {nextSec ? (
            <button
              type="button"
              data-testid="calendar-mobile-next-btn"
              onClick={() => onSelectSection(nextSec.id)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-300 via-yellow-300 to-amber-400 px-3.5 py-2 text-xs font-black text-slate-950 shadow-lg hover:brightness-105 active:scale-95 transition-all cursor-pointer min-h-[38px]"
            >
              <span>
                {L('ଆଗକୁ:', 'आगे:', 'Next:')} {nextSec.emoji} {nextSec.shortLabel[language]}
              </span>
              <ChevronRight className="w-3.5 h-3.5 shrink-0" />
            </button>
          ) : (
            <button
              type="button"
              data-testid="calendar-mobile-next-btn"
              onClick={() => onSelectSection('day')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-300 via-yellow-300 to-emerald-300 px-3.5 py-2 text-xs font-black text-slate-950 shadow-lg hover:brightness-105 active:scale-95 transition-all cursor-pointer min-h-[38px]"
            >
              <ArrowUp className="w-3.5 h-3.5 shrink-0" />
              <span>{L('ଦିନ ବିବରଣୀକୁ ଫେରନ୍ତୁ', 'दिन विवरण पर लौटें', 'Back to Selected Day')}</span>
            </button>
          )}
        </div>
      </div>
    );
  }
);
