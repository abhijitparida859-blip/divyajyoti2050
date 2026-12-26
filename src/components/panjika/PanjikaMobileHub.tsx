import React from 'react';
import { ChevronsUp } from 'lucide-react';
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
                  <span className="block truncate text-[min(0.8125rem,3.6vw)] [&:lang(or)]:text-[min(0.8125rem,3.05vw)] font-semibold leading-tight md:text-sm">{tabLabel}</span>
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

interface TilesProps {
  language: Language;
  onSelectSection: (id: PanjikaMobileSectionId) => void;
  /** Opens the sheet with every other topic. */
  onSeeAll: () => void;
  live?: Partial<Record<PanjikaMobileSectionId, PanjikaTabLive>>;
}

/** First screen: the four other sections as pictures with one live fact each, and "See all". */
export const PanjikaFirstTiles: React.FC<TilesProps> = ({ language, onSelectSection, onSeeAll, live }) => {
  const L = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);
  const tile = 'flex min-w-0 min-h-[2.75rem] flex-col items-center text-center cursor-pointer transition-transform active:scale-95';
  const plate = 'flex h-12 w-12 items-center justify-center rounded-[1.0625rem] border border-dj-line bg-[#fff6e3] shadow-[0_4px_10px_rgba(60,20,0,0.16),inset_0_1px_0_rgba(255,255,255,0.8)] md:h-16 md:w-16';
  const name = 'mt-1 block max-w-full truncate text-[min(0.8125rem,3.5vw)] [&:lang(or)]:text-[min(0.8125rem,3.05vw)] font-semibold leading-tight md:text-sm';
  return (
    <nav data-testid="panjika-mobile-hub-tabs" aria-label={L('ପାଞ୍ଜି ବିଭାଗ', 'पंचांग विभाग', 'Panchang sections')} className="grid grid-cols-5 gap-1">
      {PANJIKA_MOBILE_SECTIONS.filter((s) => s.id !== 'today').map((s) => {
        const fact = live?.[s.id];
        return (
          <button key={s.id} type="button" data-testid={`panjika-mobile-tab-${s.id}`} onClick={() => onSelectSection(s.id)} className={tile}>
            <span className={plate}>
              <SevaIcon id={s.icon} className="h-8 w-8 md:h-10 md:w-10" />
            </span>
            <span className={name}>{s.shortLabel[language]}</span>
            {fact && (
              <span className={`block max-w-full truncate text-[min(0.6875rem,3.1vw)] leading-tight md:text-xs ${fact.tone === 'good' ? 'font-semibold text-dj-good' : fact.tone === 'bad' ? 'font-semibold text-dj-bad' : 'text-dj-muted'}`}>
                {fact.text}
              </span>
            )}
          </button>
        );
      })}
      <button type="button" data-testid="panjika-see-all" onClick={onSeeAll} className={tile}>
        <span className="flex h-12 w-12 items-center justify-center rounded-[1.0625rem] bg-dj-accent text-dj-on-accent shadow-[0_4px_10px_rgba(60,20,0,0.22)] md:h-16 md:w-16">
          <ChevronsUp className="h-7 w-7" aria-hidden="true" />
        </span>
        <span className={name}>{L('ସବୁ ଦେଖନ୍ତୁ', 'सब देखें', 'See all')}</span>
        <span className="block max-w-full truncate text-[min(0.6875rem,3.1vw)] leading-tight text-dj-muted md:text-xs">{L('୧୪ ବିଷୟ', '१४ विषय', '14 topics')}</span>
      </button>
    </nav>
  );
};
