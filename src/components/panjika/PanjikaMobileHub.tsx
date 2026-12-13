import React from 'react';
import type { Language } from '../../localization/i18n';
import { SevaIcon, type SevaIconId } from '../layout/SevaIcons';

/** The 5 chapters of the Aaj (Panjika) page. */
export type PanjikaMobileSectionId = 'today' | 'timings' | 'rashi' | 'observatory' | 'festivals';

export interface PanjikaMobileSectionSpec {
  id: PanjikaMobileSectionId;
  icon: SevaIconId;
  shortLabel: { or: string; hi: string; en: string };
  fullTitle: { or: string; hi: string; en: string };
}

export const PANJIKA_MOBILE_SECTIONS: readonly PanjikaMobileSectionSpec[] = [
  {
    id: 'today',
    icon: 'sun',
    shortLabel: { or: 'ଆଜି', hi: 'आज', en: 'Today' },
    fullTitle: { or: 'ଆଜିର ପାଞ୍ଜି', hi: 'आज का पंचांग', en: "Today's Panchang" },
  },
  {
    id: 'timings',
    icon: 'choghadiya',
    shortLabel: { or: 'ମୁହୂର୍ତ୍ତ', hi: 'मुहूर्त', en: 'Muhurat' },
    fullTitle: { or: 'ଶୁଭ ସମୟ ଓ ଚୌଘଡ଼ିଆ', hi: 'शुभ समय व चौघड़िया', en: 'Shubh Timings & Choghadiya' },
  },
  {
    id: 'rashi',
    icon: 'rashi',
    shortLabel: { or: 'ରାଶିଫଳ', hi: 'राशिफल', en: 'Rashifal' },
    fullTitle: { or: 'ମୋ ରାଶିଫଳ (୧୨ ରାଶି)', hi: 'मेरा राशिफल (१२ राशि)', en: 'My Daily Rashifal' },
  },
  {
    id: 'observatory',
    icon: 'sky',
    shortLabel: { or: 'ଗ୍ରହ-ଚନ୍ଦ୍ର', hi: 'ग्रह-चंद्र', en: 'Planets' },
    fullTitle: {
      or: '3D ଚନ୍ଦ୍ର ଓ ନବଗ୍ରହ',
      hi: '3D चंद्र व नवग्रह',
      en: '3D Moon & Navagraha',
    },
  },
  {
    id: 'festivals',
    icon: 'festivals',
    shortLabel: { or: 'ପର୍ବ-ବ୍ରତ', hi: 'पर्व-व्रत', en: 'Festivals' },
    fullTitle: { or: 'ଆଗାମୀ ପର୍ବ ଓ ବ୍ରତ', hi: 'आगामी पर्व व व्रत', en: 'Upcoming Festivals & Vrats' },
  },
];

/** One short fact under a tab's name ("now good", "in 3 days"). */
export interface PanjikaTabLive {
  text: string;
  tone?: 'good' | 'bad';
}

interface TabStripProps {
  activeSection: PanjikaMobileSectionId;
  onSelectSection: (id: PanjikaMobileSectionId) => void;
  language: Language;
  /** Distance from the top of the viewport (fixed app header height). */
  stickyTopPx?: number;
  isViewingToday?: boolean;
  live?: Partial<Record<PanjikaMobileSectionId, PanjikaTabLive>>;
}

/**
 * Sticky bar of the 5 sections under the app header. All five are always in view (no sideways
 * scrolling); the highlight slides to the chosen one.
 */
export const PanjikaMobileTabStrip: React.FC<TabStripProps> = React.memo(
  ({ activeSection, onSelectSection, language, stickyTopPx, isViewingToday = true, live }) => {
    const L = (orText: string, hiText: string, enText: string) =>
      language === 'or' ? orText : language === 'hi' ? hiText : enText;
    const activeIdx = Math.max(0, PANJIKA_MOBILE_SECTIONS.findIndex((s) => s.id === activeSection));
    const hasTop = typeof stickyTopPx === 'number' && stickyTopPx > 0;

    return (
      <div
        data-testid="panjika-mobile-hub-tabs"
        style={hasTop ? { top: `${stickyTopPx}px` } : undefined}
        className={`sticky z-30 -mx-3 sm:mx-0 px-3 sm:px-0 py-1 bg-dj-bg print:hidden ${hasTop ? '' : 'top-0'}`}
      >
        <div
          role="tablist"
          aria-label={L('ପାଞ୍ଜି ବିଭାଗ', 'पंचांग विभाग', 'Panchang sections')}
          className="dj-gloss relative grid grid-cols-5 rounded-[1.375rem] border border-dj-line bg-dj-surface p-1 shadow-md"
        >
          <span
            aria-hidden="true"
            className="absolute inset-y-1 left-1 w-[calc((100%-0.5rem)/5)] rounded-[1.125rem] border border-dj-accent bg-dj-accent/20 transition-transform duration-300 ease-out motion-reduce:transition-none"
            style={{ transform: `translateX(${activeIdx * 100}%)` }}
          />
          {PANJIKA_MOBILE_SECTIONS.map((sec) => {
            const isActive = activeSection === sec.id;
            const tabLabel =
              sec.id === 'today' && !isViewingToday ? L('ଚୟନିତ', 'चयनित', 'Selected') : sec.shortLabel[language];
            const fact = live?.[sec.id];
            return (
              <button
                key={sec.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                data-testid={`panjika-mobile-tab-${sec.id}`}
                onClick={() => onSelectSection(sec.id)}
                className={`relative flex min-w-0 min-h-[2.75rem] flex-col items-center justify-center gap-0.5 rounded-[1.125rem] px-0.5 py-1 text-center cursor-pointer transition-transform active:scale-95 md:flex-row md:gap-2 ${
                  isActive ? 'text-dj-accent' : 'text-dj-text'
                }`}
              >
                <span className={`shrink-0 rounded-full bg-[#fff1d6] p-1 transition-transform duration-300 ${isActive ? 'scale-110 shadow-md' : ''}`}>
                  <SevaIcon id={sec.icon} className="h-5 w-5 md:h-6 md:w-6" />
                </span>
                <span className="block min-w-0 max-w-full md:text-left">
                  <span className="block truncate text-[min(0.8125rem,3.6vw)] font-semibold leading-tight md:text-sm">{tabLabel}</span>
                  {fact && (
                    <span
                      className={`block truncate text-[min(0.6875rem,3.2vw)] leading-tight md:text-xs ${
                        fact.tone === 'good' ? 'font-semibold text-dj-good' : fact.tone === 'bad' ? 'font-semibold text-dj-bad' : 'text-dj-muted'
                      }`}
                    >
                      {fact.text}
                    </span>
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }
);
