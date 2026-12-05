import React, { useEffect, useRef } from 'react';
import { Clock, Flame, Orbit, Star, Sun, type LucideIcon } from 'lucide-react';
import type { Language } from '../../localization/i18n';

/** The 5 chapters of the Aaj (Panjika) page. */
export type PanjikaMobileSectionId = 'today' | 'timings' | 'rashi' | 'observatory' | 'festivals';

export interface PanjikaMobileSectionSpec {
  id: PanjikaMobileSectionId;
  icon: LucideIcon;
  shortLabel: { or: string; hi: string; en: string };
  fullTitle: { or: string; hi: string; en: string };
}

export const PANJIKA_MOBILE_SECTIONS: readonly PanjikaMobileSectionSpec[] = [
  {
    id: 'today',
    icon: Sun,
    shortLabel: { or: 'ଆଜି', hi: 'आज', en: 'Today' },
    fullTitle: { or: 'ଆଜିର ପାଞ୍ଜି', hi: 'आज का पंचांग', en: "Today's Panchang" },
  },
  {
    id: 'timings',
    icon: Clock,
    shortLabel: { or: 'ମୁହୂର୍ତ୍ତ', hi: 'मुहूर्त', en: 'Muhurat' },
    fullTitle: { or: 'ଶୁଭ ସମୟ ଓ ଚୌଘଡ଼ିଆ', hi: 'शुभ समय व चौघड़िया', en: 'Shubh Timings & Choghadiya' },
  },
  {
    id: 'rashi',
    icon: Star,
    shortLabel: { or: 'ରାଶିଫଳ', hi: 'राशिफल', en: 'Rashifal' },
    fullTitle: { or: 'ମୋ ରାଶିଫଳ (୧୨ ରାଶି)', hi: 'मेरा राशिफल (१२ राशि)', en: 'My Daily Rashifal' },
  },
  {
    id: 'observatory',
    icon: Orbit,
    shortLabel: { or: 'ଚନ୍ଦ୍ର-ଗ୍ରହ 3D', hi: 'चंद्र-ग्रह 3D', en: 'Moon & Planets 3D' },
    fullTitle: {
      or: 'ପଞ୍ଚାଙ୍ଗ ୫ ଅଙ୍ଗ, 3D ଚନ୍ଦ୍ର ଓ ଗ୍ରହ',
      hi: 'पंचांग ५ अंग, 3D चंद्र व ग्रह',
      en: '5 Limbs, 3D Moon & Planets',
    },
  },
  {
    id: 'festivals',
    icon: Flame,
    shortLabel: { or: 'ପର୍ବ', hi: 'पर्व', en: 'Festivals' },
    fullTitle: { or: 'ଆଗାମୀ ପର୍ବ ଓ ଗୀତା', hi: 'आगामी पर्व व गीता', en: 'Upcoming Festivals & Gita' },
  },
];

interface TabStripProps {
  activeSection: PanjikaMobileSectionId;
  onSelectSection: (id: PanjikaMobileSectionId) => void;
  language: Language;
  /** Distance from the top of the viewport (fixed app header height). */
  stickyTopPx?: number;
  isViewingToday?: boolean;
}

/**
 * Sticky row of 5 section chips under the app header.
 * Big (≥ 44px) tap targets, theme colours, horizontally scrollable on narrow phones.
 */
export const PanjikaMobileTabStrip: React.FC<TabStripProps> = React.memo(
  ({ activeSection, onSelectSection, language, stickyTopPx, isViewingToday = true }) => {
    const tabListRef = useRef<HTMLDivElement | null>(null);
    const activeTabRef = useRef<HTMLButtonElement | null>(null);
    const L = (orText: string, hiText: string, enText: string) =>
      language === 'or' ? orText : language === 'hi' ? hiText : enText;

    // Keep the active chip in view when the list scrolls sideways
    useEffect(() => {
      const container = tabListRef.current;
      const el = activeTabRef.current;
      if (!container || !el) return;
      try {
        const targetLeft = el.offsetLeft - container.clientWidth / 2 + el.clientWidth / 2;
        if (typeof container.scrollTo === 'function') {
          container.scrollTo({ left: Math.max(0, targetLeft), behavior: 'smooth' });
        }
      } catch {
        /* ignore in SSR */
      }
    }, [activeSection]);

    const hasTop = typeof stickyTopPx === 'number' && stickyTopPx > 0;

    return (
      <div
        data-testid="panjika-mobile-hub-tabs"
        style={hasTop ? { top: `${stickyTopPx}px` } : undefined}
        className={`sticky z-30 -mx-3 sm:mx-0 px-3 sm:px-0 py-2 bg-dj-bg print:hidden ${hasTop ? '' : 'top-0'}`}
      >
        <div
          ref={tabListRef}
          role="tablist"
          aria-label={L('ପାଞ୍ଜି ବିଭାଗ', 'पंचांग विभाग', 'Panchang sections')}
          className="flex items-center gap-2 overflow-x-auto no-scrollbar"
        >
          {PANJIKA_MOBILE_SECTIONS.map((sec) => {
            const isActive = activeSection === sec.id;
            const Icon = sec.icon;
            const tabLabel =
              sec.id === 'today' && !isViewingToday ? L('ଚୟନିତ', 'चयनित', 'Selected') : sec.shortLabel[language];
            return (
              <button
                key={sec.id}
                ref={isActive ? activeTabRef : undefined}
                type="button"
                role="tab"
                aria-selected={isActive}
                data-testid={`panjika-mobile-tab-${sec.id}`}
                onClick={() => onSelectSection(sec.id)}
                className={`shrink-0 inline-flex items-center gap-1.5 rounded-full border px-3.5 min-h-[2.75rem] text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer active:scale-95 ${
                  isActive
                    ? 'bg-dj-accent border-dj-accent text-dj-on-accent shadow-md'
                    : 'bg-dj-surface border-dj-line text-dj-text hover:border-dj-accent/60'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{tabLabel}</span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }
);
