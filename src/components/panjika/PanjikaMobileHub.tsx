import React, { useEffect, useRef } from 'react';
import {
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  Layers,
  LayoutGrid,
  Sparkles,
} from 'lucide-react';
import type { Language } from '../../localization/i18n';

export type PanjikaMobileSectionId =
  | 'today'
  | 'timings'
  | 'rashi'
  | 'observatory'
  | 'festivals'
  | 'services';

export interface PanjikaMobileSectionSpec {
  id: PanjikaMobileSectionId;
  emoji: string;
  shortLabel: { or: string; hi: string; en: string };
  fullTitle: { or: string; hi: string; en: string };
}

export const PANJIKA_MOBILE_SECTIONS: readonly PanjikaMobileSectionSpec[] = [
  {
    id: 'today',
    emoji: '🛕',
    shortLabel: { or: 'ଆଜି', hi: 'आज', en: 'Today' },
    fullTitle: { or: 'ଆଜିର ପାଞ୍ଜି', hi: 'आज का पंचांग', en: "Today's Panji" },
  },
  {
    id: 'timings',
    emoji: '⏰',
    shortLabel: { or: 'ମୁହୂର୍ତ୍ତ', hi: 'मुहूर्त', en: 'Timings' },
    fullTitle: {
      or: 'ଶୁଭ ସମୟ ଓ ଚୌଘଡ଼ିଆ',
      hi: 'शुभ समय व चौघड़िया',
      en: 'Shubh Timings & Choghadiya',
    },
  },
  {
    id: 'rashi',
    emoji: '⭐',
    shortLabel: { or: 'ରାଶିଫଳ', hi: 'राशिफल', en: 'Rashi' },
    fullTitle: {
      or: 'ମୋ ରାଶିଫଳ (୧୨ ରାଶି)',
      hi: 'मेरा राशिफल (१२ राशि)',
      en: 'My Daily Rashifal',
    },
  },
  {
    id: 'observatory',
    emoji: '🪐',
    shortLabel: { or: '୫ ଅଙ୍ଗ ଓ ଗ୍ରହ', hi: '५ अंग व ग्रह', en: '5 Anga & Sky' },
    fullTitle: {
      or: 'ପଞ୍ଚାଙ୍ଗ ୫ ଅଙ୍ଗ, ୩ଡି ଚନ୍ଦ୍ର ଓ ଗ୍ରହ',
      hi: 'पंचांग ५ अंग, ३डी चंद्र व ग्रह',
      en: '5 Limbs, 3D Moon & Planets',
    },
  },
  {
    id: 'festivals',
    emoji: '🪔',
    shortLabel: { or: 'ପର୍ବ ଓ ଗୀତା', hi: 'पर्व व गीता', en: 'Festivals & Gita' },
    fullTitle: {
      or: 'ଆଗାମୀ ପର୍ବ ଓ ଗୀତା ସ୍ୱାଧ୍ୟାୟ',
      hi: 'आगामी पर्व व गीता स्वाध्याय',
      en: 'Upcoming Festivals & Gita',
    },
  },
  {
    id: 'services',
    emoji: '✨',
    shortLabel: { or: '୮ ସେବା', hi: '८ सेवाएं', en: '8 Services' },
    fullTitle: {
      or: 'ସମସ୍ତ ୮ ଦିବ୍ୟ ସେବା',
      hi: 'सभी ८ दिव्य सेवाएं',
      en: 'All 8 Divya Services',
    },
  },
];

interface TabStripProps {
  activeSection: PanjikaMobileSectionId;
  allMode: boolean;
  onSelectSection: (id: PanjikaMobileSectionId) => void;
  onToggleAllMode: () => void;
  language: Language;
  stickyTopPx?: number;
  isViewingToday?: boolean;
}

export const PanjikaMobileTabStrip: React.FC<TabStripProps> = React.memo(
  ({
    activeSection,
    allMode,
    onSelectSection,
    onToggleAllMode,
    language,
    stickyTopPx,
    isViewingToday = true,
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
        data-testid="panjika-mobile-hub-tabs"
        style={typeof stickyTopPx === 'number' && stickyTopPx > 0 ? { top: `${stickyTopPx}px` } : undefined}
        className={`sticky z-30 lg:hidden rounded-2xl border border-cosmic-gold/30 bg-[#080d22]/95 backdrop-blur-md p-1.5 shadow-xl flex items-center gap-1.5 ${
          typeof stickyTopPx === 'number' && stickyTopPx > 0 ? '' : 'top-0'
        }`}
      >
        <div
          ref={tabListRef}
          className="flex-1 min-w-0 flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5"
          role="tablist"
          aria-label={L('ପାଞ୍ଜି ବିଭାଗ', 'पंचांग विभाग', 'Panji Chapters')}
        >
          {PANJIKA_MOBILE_SECTIONS.map((sec) => {
            const isActive = !allMode && activeSection === sec.id;
            const tabLabel =
              sec.id === 'today' && !isViewingToday
                ? L('ଚୟନିତ', 'चयनित', 'Selected')
                : sec.shortLabel[language];
            return (
              <button
                key={sec.id}
                ref={isActive ? activeTabRef : undefined}
                type="button"
                role="tab"
                aria-selected={isActive}
                data-testid={`panjika-mobile-tab-${sec.id}`}
                onClick={() => onSelectSection(sec.id)}
                className={`shrink-0 inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[11px] font-bold transition-all cursor-pointer whitespace-nowrap min-h-[34px] border ${
                  isActive
                    ? 'bg-gradient-to-r from-amber-400/25 via-cosmic-gold/20 to-amber-500/20 border-cosmic-gold text-amber-200 shadow-[0_0_14px_-3px_rgba(251,191,36,0.5)]'
                    : 'bg-white/[0.03] border-white/10 text-slate-300 hover:text-amber-100 hover:border-cosmic-gold/40'
                }`}
              >
                <span className="text-xs leading-none" aria-hidden="true">
                  {sec.emoji}
                </span>
                <span>{tabLabel}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          data-testid="panjika-mobile-view-toggle"
          aria-pressed={allMode}
          onClick={onToggleAllMode}
          title={
            allMode
              ? L('ଟ୍ୟାବ୍ ମୋଡ୍ କୁ ଫେରନ୍ତୁ', 'टैब व्यू पर लौटें', 'Switch to Focused Tabs')
              : L('ସବୁ ବିଭାଗ ଏକାଠି ଦେଖନ୍ତୁ', 'सभी विभाग एक साथ देखें', 'View All Sections')
          }
          className={`shrink-0 inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-[10.5px] font-extrabold border transition-all cursor-pointer min-h-[34px] ${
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

interface QuickMapProps {
  language: Language;
  bestWindowPreview: string;
  chandraRashiPreview: string;
  nextFestivalPreview: string;
  onSelectSection: (id: PanjikaMobileSectionId) => void;
  onOpenPoster: () => void;
}

export const PanjikaMobileQuickMap: React.FC<QuickMapProps> = React.memo(
  ({
    language,
    bestWindowPreview,
    chandraRashiPreview,
    nextFestivalPreview,
    onSelectSection,
    onOpenPoster,
  }) => {
    const L = (orText: string, hiText: string, enText: string) =>
      language === 'or' ? orText : language === 'hi' ? hiText : enText;

    const tiles: {
      id: Exclude<PanjikaMobileSectionId, 'today'> | 'poster';
      emoji: string;
      title: string;
      preview: string;
      accent: string;
      onClick: () => void;
    }[] = [
      {
        id: 'timings',
        emoji: '⏰',
        title: L('ଶୁଭ ସମୟ', 'शुभ समय', 'Shubh Timings'),
        preview: bestWindowPreview,
        accent: 'border-emerald-400/35 bg-gradient-to-br from-emerald-950/50 to-[#090f26]/95 text-emerald-200',
        onClick: () => onSelectSection('timings'),
      },
      {
        id: 'rashi',
        emoji: '⭐',
        title: L('ମୋ ରାଶିଫଳ', 'मेरा राशिफल', 'My Rashifal'),
        preview: chandraRashiPreview,
        accent: 'border-amber-400/35 bg-gradient-to-br from-amber-950/45 to-[#090f26]/95 text-amber-200',
        onClick: () => onSelectSection('rashi'),
      },
      {
        id: 'observatory',
        emoji: '🪐',
        title: L('୫ ଅଙ୍ଗ ଓ ୩ଡି ଗ୍ରହ', '५ अंग व ३डी ग्रह', '5 Anga & 3D Sky'),
        preview: L('୩ଡି ଚନ୍ଦ୍ର • ୯ ଗ୍ରହ • ଦିଗଶୂଳ', '३डी चंद्र • ९ ग्रह • दिशाशूल', '3D Moon • 9 Graha • Digashula'),
        accent: 'border-cyan-400/35 bg-gradient-to-br from-cyan-950/45 to-[#090f26]/95 text-cyan-200',
        onClick: () => onSelectSection('observatory'),
      },
      {
        id: 'festivals',
        emoji: '🪔',
        title: L('ପର୍ବ ଓ ଗୀତା', 'पर्व व गीता', 'Festivals & Gita'),
        preview: nextFestivalPreview,
        accent: 'border-rose-400/35 bg-gradient-to-br from-rose-950/45 to-[#090f26]/95 text-rose-200',
        onClick: () => onSelectSection('festivals'),
      },
      {
        id: 'services',
        emoji: '✨',
        title: L('୮ ଦିବ୍ୟ ସେବା', '८ दिव्य सेवाएं', '8 Divya Services'),
        preview: L(
          'ହସ୍ତରେଖା • କୁଣ୍ଡଳୀ • ମେଳକ • ମାଳା',
          'हस्तरेखा • कुंडली • मिलान • माला',
          'Palm • Kundali • Milan • Mala'
        ),
        accent: 'border-purple-400/35 bg-gradient-to-br from-purple-950/45 to-[#090f26]/95 text-purple-200',
        onClick: () => onSelectSection('services'),
      },
      {
        id: 'poster',
        emoji: '🖼️',
        title: L('ଶୁଭ ପୋଷ୍ଟର ଓ ରିଲ୍ସ', 'शुभ पोस्टर व रील्स', 'Posters & Reels'),
        preview: L('୨୦ ଫଟୋ + ୨୦ ଭିଡିଓ', '२० फोटो + २० वीडियो', '20 Photo + 20 Video'),
        accent: 'border-yellow-400/45 bg-gradient-to-br from-yellow-950/45 to-[#090f26]/95 text-yellow-200',
        onClick: onOpenPoster,
      },
    ];

    return (
      <section
        data-testid="panjika-mobile-quick-map"
        className="lg:hidden rounded-2xl border border-cosmic-gold/30 bg-[#080d22]/95 p-3 shadow-xl space-y-2.5"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-[11px] font-black text-amber-200 tracking-wide">
            <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span>
              {L(
                'ପାଞ୍ଜିର ସବୁ ବିଭାଗ (୧-ଟ୍ୟାପ୍ ରେ ଖୋଲନ୍ତୁ)',
                'पंचांग के सभी विभाग (१-टैप में खोलें)',
                'Explore All Panji Sections (1-Tap)'
              )}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          {tiles.map((tile) => (
            <button
              key={tile.id}
              type="button"
              data-testid={`panjika-quick-tile-${tile.id}`}
              onClick={tile.onClick}
              className={`text-left rounded-xl border p-2.5 transition-all active:scale-[0.98] cursor-pointer flex flex-col justify-between gap-1 min-h-[68px] shadow-md ${tile.accent}`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-xs font-extrabold leading-tight flex items-center gap-1.5 min-w-0">
                  <span aria-hidden="true" className="shrink-0">
                    {tile.emoji}
                  </span>
                  <span className="truncate">{tile.title}</span>
                </span>
                <ChevronRight className="w-3.5 h-3.5 shrink-0 opacity-75" />
              </div>
              <div className="text-[10px] leading-snug text-slate-300/95 truncate font-medium">
                {tile.preview}
              </div>
            </button>
          ))}
        </div>
      </section>
    );
  }
);

interface StepFooterProps {
  activeSection: PanjikaMobileSectionId;
  onSelectSection: (id: PanjikaMobileSectionId) => void;
  language: Language;
  formatNumber: (n: number | string) => string;
  isViewingToday?: boolean;
}

export const PanjikaMobileStepFooter: React.FC<StepFooterProps> = React.memo(
  ({ activeSection, onSelectSection, language, formatNumber, isViewingToday = true }) => {
    const L = (orText: string, hiText: string, enText: string) =>
      language === 'or' ? orText : language === 'hi' ? hiText : enText;

    const currentIndex = Math.max(
      0,
      PANJIKA_MOBILE_SECTIONS.findIndex((s) => s.id === activeSection)
    );
    const prevSec = currentIndex > 0 ? PANJIKA_MOBILE_SECTIONS[currentIndex - 1] : null;
    const nextSec =
      currentIndex < PANJIKA_MOBILE_SECTIONS.length - 1
        ? PANJIKA_MOBILE_SECTIONS[currentIndex + 1]
        : null;

    return (
      <div
        data-testid="panjika-mobile-step-footer"
        className="lg:hidden rounded-2xl border border-cosmic-gold/30 bg-[#080d22]/95 p-3 shadow-xl space-y-2.5"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10.5px] font-bold text-amber-300/95">
            {L('ପର୍ଯ୍ୟାୟ', 'चरण', 'Step')} {formatNumber(currentIndex + 1)}/{formatNumber(PANJIKA_MOBILE_SECTIONS.length)}
          </span>
          <div className="flex items-center gap-1.5" aria-hidden="true">
            {PANJIKA_MOBILE_SECTIONS.map((sec, idx) => (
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
              data-testid="panjika-mobile-prev-btn"
              onClick={() => onSelectSection(prevSec.id)}
              className="inline-flex items-center gap-1 rounded-xl border border-white/15 bg-white/[0.04] hover:bg-white/[0.08] px-3 py-2 text-xs font-bold text-slate-200 transition-colors cursor-pointer min-h-[38px]"
            >
              <ChevronLeft className="w-3.5 h-3.5 shrink-0" />
              <span>
                {prevSec.id === 'today' && !isViewingToday
                  ? L('ଚୟନିତ', 'चयनित', 'Selected')
                  : prevSec.shortLabel[language]}
              </span>
            </button>
          ) : (
            <div />
          )}

          {nextSec ? (
            <button
              type="button"
              data-testid="panjika-mobile-next-btn"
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
              data-testid="panjika-mobile-next-btn"
              onClick={() => onSelectSection('today')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-300 via-yellow-300 to-emerald-300 px-3.5 py-2 text-xs font-black text-slate-950 shadow-lg hover:brightness-105 active:scale-95 transition-all cursor-pointer min-h-[38px]"
            >
              <ArrowUp className="w-3.5 h-3.5 shrink-0" />
              <span>
                {isViewingToday
                  ? L('ଆଜିର ପାଞ୍ଜିକୁ ଫେରନ୍ତୁ', 'आज के पंचांग पर लौटें', "Back to Today's Panji")
                  : L('ପାଞ୍ଜି ଶୀର୍ଷକୁ ଫେରନ୍ତୁ', 'पंचांग शीर्ष पर लौटें', 'Back to Panji Top')}
              </span>
            </button>
          )}
        </div>
      </div>
    );
  }
);
