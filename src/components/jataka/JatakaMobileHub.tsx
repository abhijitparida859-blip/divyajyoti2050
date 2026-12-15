import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowUp,
  BookOpen,
  Check,
  ChevronRight,
  ChevronUp,
  Clock,
  Grid,
  LayoutGrid,
  Lock,
  Orbit,
  Printer,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import type { Language } from '../../localization/i18n';
import { RashiEmblem } from './RashiEmblem';

export type JatakaChapterId =
  | 'kundali'
  | 'planets_bal'
  | 'dasha_life'
  | 'daily_year'
  | 'remedies_pdf';

export interface JatakaChapterTabMeta {
  id: string;
  label: { en: string; hi: string; or: string };
  icon: React.ComponentType<{ className?: string }>;
}

export interface JatakaMobileChapterSpec {
  id: JatakaChapterId;
  emoji: string;
  title: { or: string; hi: string; en: string };
  subtitle: { or: string; hi: string; en: string };
  tabIds: readonly string[];
}

export const JATAKA_MOBILE_CHAPTERS: readonly JatakaMobileChapterSpec[] = [
  {
    id: 'kundali',
    emoji: '🪷',
    title: { or: 'କୁଣ୍ଡଳୀ', hi: 'कुण्डली', en: 'Kundali' },
    subtitle: {
      or: '୨D/୩D ଚକ୍ର, ଷୋଡ଼ଶବର୍ଗ ଓ ପଞ୍ଚାଙ୍ଗ',
      hi: '२D/३D चक्र, षोडशवर्ग व पंचांग',
      en: '2D/3D Charts, D1-D60 & Panchanga',
    },
    tabIds: ['overview', 'chart', 'panchanga', 'avakhada'],
  },
  {
    id: 'planets_bal',
    emoji: '🪐',
    title: { or: 'ଗ୍ରହ ଓ ବଳ', hi: 'ग्रह व बल', en: 'Planets' },
    subtitle: {
      or: 'ସ୍ଫୁଟ, ଷଡ଼ବଳ, ଅଷ୍ଟକବର୍ଗ ଓ ଗ୍ରାଫ୍',
      hi: 'स्फुट, षड्बल, अष्टकवर्ग व ग्राफ',
      en: 'Sphutas, Shadbala, Bindus & Graphs',
    },
    tabIds: [
      'planets',
      'shadbala',
      'ashtakavarga',
      'vimsopaka',
      'vargottama',
      'avasthas',
      'specialLagnas',
      'charts',
    ],
  },
  {
    id: 'dasha_life',
    emoji: '🕰️',
    title: { or: 'ଦଶା ଓ ଜୀବନ', hi: 'दशा व जीवन', en: 'Dashas & Life' },
    subtitle: {
      or: '୫-ସ୍ତରୀୟ ଦଶା, ୧୨ ଭାବ, ଯୋଗ ଓ KP',
      hi: '५-स्तरीय दशा, १२ भाव, योग व KP',
      en: '5-Tier Dasha, 12 Bhavas, Yogas & KP',
    },
    tabIds: [
      'dashas',
      'bhavas',
      'lifeDomains',
      'yogas',
      'predictions',
      'nadi',
      'kp',
      'jaimini',
      'chalit',
    ],
  },
  {
    id: 'daily_year',
    emoji: '☀️',
    title: { or: 'ଆଜି ଓ ବର୍ଷ', hi: 'आज व वर्ष', en: 'Daily & Year' },
    subtitle: {
      or: 'ଆଜିର ରାଶିଫଳ, ଗୋଚର ଓ ୩୬୫-ଦିନ',
      hi: 'आज का राशिफल, गोचर व ३६५-दिन',
      en: 'Today Rashifal, Gochara & 365 Days',
    },
    tabIds: ['dailyGuide', 'gochara', 'yearly'],
  },
  {
    id: 'remedies_pdf',
    emoji: '📜',
    title: { or: 'ଉପଚାର ଓ PDF', hi: 'उपाय व PDF', en: 'Remedies & PDF' },
    subtitle: {
      or: 'A4 PDF ଗ୍ରନ୍ଥ, ରତ୍ନ, ଉପଚାର ଓ ୨୭ ବୃକ୍ଷ',
      hi: 'A4 PDF ग्रंथ, रत्न, उपाय व २७ वृक्ष',
      en: 'A4 PDF Grantha, Gems & Remedies',
    },
    tabIds: ['print', 'remedies', 'sacredNakshatra'],
  },
];

export function getJatakaChapterForTab(tabId: string): JatakaChapterId {
  for (const ch of JATAKA_MOBILE_CHAPTERS) {
    if (ch.tabIds.includes(tabId)) return ch.id;
  }
  return 'kundali';
}

interface ProfilePillProps {
  nativeName: string;
  nativePhotoUrl?: string;
  birthDateLabel: string;
  birthTimeLabel: string;
  placeLabel: string;
  ascSign: string;
  primaryRashi: string;
  localizedAscLabel: string;
  language: Language;
  isFormOpen: boolean;
  onToggleForm: () => void;
  isSampleActive: boolean;
  hasSavedPrimary: boolean;
  onLoadSample: () => void;
  onResetForm: () => void;
  onOpenPrintPreview: () => void;
}

export const JatakaMobileProfilePill: React.FC<ProfilePillProps> = ({
  nativeName,
  nativePhotoUrl,
  birthDateLabel,
  birthTimeLabel,
  placeLabel,
  primaryRashi,
  localizedAscLabel,
  language,
  isFormOpen,
  onToggleForm,
  isSampleActive,
  hasSavedPrimary,
  onLoadSample,
  onResetForm,
  onOpenPrintPreview,
}) => {
  const L = (orText: string, hiText: string, enText: string) =>
    language === 'or' ? orText : language === 'hi' ? hiText : enText;

  const displayName =
    nativeName.trim() ||
    L('ଆପଣଙ୍କ ଜନ୍ମ କୁଣ୍ଡଳୀ', 'आपकी जन्म कुण्डली', 'Your Birth Horoscope');

  return (
    <div
      data-testid="jataka-mobile-profile-pill"
      className="lg:hidden print:hidden space-y-1.5"
    >
      <div className="rounded-2xl border border-dj-accent/40 bg-gradient-to-r from-dj-surface via-dj-surface to-dj-surface p-2.5 shadow-lg flex items-center justify-between gap-2.5">
        {/* Left: Compact Crest / Photo + Name + Birth Telemetry */}
        <button
          type="button"
          onClick={onToggleForm}
          className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer"
          aria-label={L('ଜନ୍ମ ବିବରଣୀ ବଦଳାନ୍ତୁ', 'जन्म विवरण बदलें', 'Edit Birth Details')}
        >
          <div className="relative w-11 h-11 shrink-0">
            <div className="w-full h-full rounded-full p-[2px] bg-gradient-to-br from-dj-accent via-dj-accent to-dj-accent shadow-md">
              <div className="w-full h-full rounded-full overflow-hidden bg-dj-surface">
                {nativePhotoUrl ? (
                  <img
                    src={nativePhotoUrl}
                    alt={displayName}
                    width={44}
                    height={44}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <img
                    src="/textures/jataka_royal_seal.jpg"
                    alt={localizedAscLabel}
                    width={44}
                    height={44}
                    className="w-full h-full object-cover scale-105"
                  />
                )}
              </div>
            </div>
            <span className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-dj-surface border border-dj-accent flex items-center justify-center">
              <RashiEmblem sign={primaryRashi} size={13} variant="cosmic" />
            </span>
          </div>

          <div className="min-w-0 flex-1">
            <div className="text-[0.8125rem] sm:text-sm font-black text-dj-accent truncate leading-tight">
              {displayName}
            </div>
            <div className="flex items-center gap-1.5 min-w-0 mt-0.5">
              <span className="shrink-0 text-[0.6875rem] font-bold px-1.5 py-px rounded bg-dj-accent/20 border border-dj-accent/35 text-dj-accent">
                {localizedAscLabel.split(' (')[0]}
              </span>
              <span className="text-[0.6875rem] text-dj-muted truncate">
                {birthDateLabel} • {birthTimeLabel} • {placeLabel}
              </span>
            </div>
          </div>
        </button>

        {/* Right: Quick Print Icon + Edit Form Toggle */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onOpenPrintPreview}
            aria-label={L('A4 PDF ପ୍ରିଣ୍ଟ', 'A4 PDF प्रिंट', 'A4 PDF Print')}
            title={L('A4 PDF ପ୍ରିଣ୍ଟ', 'A4 PDF प्रिंट', 'A4 PDF Print')}
            className="w-10 h-10 rounded-xl bg-dj-text/5 hover:bg-dj-text/10 border border-dj-accent/30 text-dj-accent flex items-center justify-center cursor-pointer active:scale-95"
          >
            <Printer className="w-4 h-4" />
          </button>
          <button
            type="button"
            data-testid="jataka-pill-edit-btn"
            onClick={onToggleForm}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-dj-accent to-dj-accent text-dj-on-accent text-[0.6875rem] font-black shadow-md active:scale-95 cursor-pointer"
          >
            {isFormOpen ? (
              <>
                <ChevronUp className="w-3.5 h-3.5" />
                <span>{L('ବନ୍ଦ', 'पूर्ण', 'Done')}</span>
              </>
            ) : (
              <>
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>{L('ବଦଳାନ୍ତୁ', 'बदलें', 'Edit')}</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Slim 1-Line Mobile Onboarding Sample Strip when viewing default/sample chart */}
      {!hasSavedPrimary && (nativeName.trim() === '' || isSampleActive) && (
        <div className="rounded-xl border border-dj-accent/25 bg-dj-accent/10 px-2.5 py-1 flex items-center justify-between gap-2 text-[0.6875rem]">
          <span className="text-dj-text truncate flex items-center gap-1.5 min-w-0">
            <Sparkles className="w-3 h-3 text-dj-accent shrink-0" />
            <span className="truncate">
              {isSampleActive
                ? L('ଉଦାହରଣ: ଡ. ଏ.ପି.ଜେ. ଅବଦୁଲ କଲାମ', 'उदाहरण: डॉ. ए.पी.जे. अब्दुल कलाम', 'Sample: Dr. A.P.J. Abdul Kalam')
                : L('ନିଜ ଜନ୍ମ ବିବରଣୀ ଦେବା ପାଇଁ "ବଦଳାନ୍ତୁ" ଦବାନ୍ତୁ', 'अपना विवरण भरने के लिए "बदलें" दबाएँ', 'Tap "Edit" to enter your birth details')}
            </span>
          </span>
          {!isSampleActive ? (
            <button
              type="button"
              onClick={onLoadSample}
              className="shrink-0 font-black px-2 py-0.5 rounded-lg bg-dj-accent/20 border border-dj-accent/40 text-dj-accent cursor-pointer"
            >
              {L('✦ ଉଦାହରଣ', '✦ उदाहरण', '✦ Sample')}
            </button>
          ) : (
            <button
              type="button"
              onClick={onResetForm}
              className="shrink-0 inline-flex items-center gap-1 font-bold px-2 py-0.5 rounded-lg bg-dj-text/10 border border-dj-text/20 text-dj-text cursor-pointer"
            >
              <RotateCcw className="w-2.5 h-2.5" />
              <span>{L('ମୋର', 'मेरा', 'Mine')}</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
};

interface ChapterBarProps {
  activeTab: string;
  onSelectTab: (tabId: string) => void;
  allTabsMeta: readonly JatakaChapterTabMeta[];
  canAccessTab: (tabId: string) => boolean;
  language: Language;
  totalSectionsCount: number;
  formattedTotalSections: string;
  onOpenQuickJump: () => void;
}

const CHAPTER_ICONS: Record<JatakaChapterId, React.ComponentType<{ className?: string }>> = {
  kundali: Grid,
  planets_bal: Orbit,
  dasha_life: Clock,
  daily_year: Sun,
  remedies_pdf: BookOpen,
};

/** Short 1-word labels that always fit a 5-column bottom bar on 360px phones (Odia / Hindi / English). */
const CHAPTER_NAV_LABELS: Record<JatakaChapterId, { or: string; hi: string; en: string }> = {
  kundali: { or: 'କୁଣ୍ଡଳୀ', hi: 'कुण्डली', en: 'Kundali' },
  planets_bal: { or: 'ଗ୍ରହ', hi: 'ग्रह', en: 'Planets' },
  dasha_life: { or: 'ଦଶା', hi: 'दशा', en: 'Dasha' },
  daily_year: { or: 'ଆଜି', hi: 'आज', en: 'Today' },
  remedies_pdf: { or: 'ଉପଚାର', hi: 'उपाय', en: 'Remedies' },
};

const toLangKey = (language: Language): 'or' | 'hi' | 'en' =>
  language === 'or' || language === 'hi' ? language : 'en';

const scrollWindowToTop = () => {
  if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
};

/**
 * Phone (<1024px) section chips for the ACTIVE chapter only.
 * Chapters themselves live in the sticky bottom nav (JatakaMobileBottomNav) — no duplicate chapter rows.
 */
export const JatakaMobileChapterBar: React.FC<ChapterBarProps> = ({
  activeTab,
  onSelectTab,
  allTabsMeta,
  canAccessTab,
  language,
  formattedTotalSections,
  onOpenQuickJump,
}) => {
  const langKey = toLangKey(language);
  const activeChapterId = getJatakaChapterForTab(activeTab);
  const activeChapter = JATAKA_MOBILE_CHAPTERS.find(c => c.id === activeChapterId) || JATAKA_MOBILE_CHAPTERS[0];
  const ChapterIcon = CHAPTER_ICONS[activeChapter.id];
  const scrollRef = useRef<HTMLDivElement>(null);
  const activeChipRef = useRef<HTMLButtonElement | null>(null);

  const chapterTabs = activeChapter.tabIds
    .map(id => allTabsMeta.find(t => t.id === id))
    .filter((t): t is JatakaChapterTabMeta => Boolean(t));

  // Keep the active chip horizontally centred (never moves the page vertically)
  useEffect(() => {
    const box = scrollRef.current;
    const chip = activeChipRef.current;
    if (!box || !chip || box.scrollWidth <= box.clientWidth) return;
    const left = chip.offsetLeft - box.clientWidth / 2 + chip.clientWidth / 2;
    if (typeof box.scrollTo === 'function') box.scrollTo({ left: Math.max(0, left), behavior: 'smooth' });
  }, [activeTab]);

  return (
    <div data-testid="jataka-mobile-chapter-bar" className="lg:hidden print:hidden space-y-2">
      <div className="flex items-center justify-between gap-2 px-0.5">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-7 h-7 rounded-lg bg-dj-accent/15 border border-dj-accent/35 flex items-center justify-center shrink-0">
            <ChapterIcon className="w-3.5 h-3.5 text-dj-accent" />
          </span>
          <div className="min-w-0">
            <div className="text-[0.8125rem] font-black text-dj-accent leading-tight truncate">{activeChapter.title[langKey]}</div>
            <div className="text-[0.6875rem] text-dj-muted leading-tight truncate">{activeChapter.subtitle[langKey]}</div>
          </div>
        </div>
        <button
          type="button"
          data-testid="jataka-all-sections-btn"
          onClick={onOpenQuickJump}
          aria-label={language === 'or' ? 'ସମସ୍ତ ବିଭାଗ' : language === 'hi' ? 'सभी अनुभाग' : 'All Sections'}
          className="shrink-0 inline-flex items-center gap-1 min-h-[36px] px-2.5 rounded-xl bg-dj-surface-2 border border-dj-accent/35 text-dj-accent text-[0.6875rem] font-black cursor-pointer active:scale-95"
        >
          <LayoutGrid className="w-3.5 h-3.5" />
          <span>
            {language === 'or' ? `ସବୁ ${formattedTotalSections}` : language === 'hi' ? `सभी ${formattedTotalSections}` : `All ${formattedTotalSections}`}
          </span>
        </button>
      </div>

      <div
        ref={scrollRef}
        role="tablist"
        aria-label={activeChapter.title[langKey]}
        className="flex items-center gap-1.5 overflow-x-auto mobile-touch-scroll no-scrollbar -mx-0.5 px-0.5 pb-0.5"
      >
        {chapterTabs.map((tab) => {
          const Icon = tab.icon;
          const isTabActive = activeTab === tab.id;
          const isLocked = !canAccessTab(tab.id);
          return (
            <button
              key={tab.id}
              ref={isTabActive ? activeChipRef : undefined}
              type="button"
              role="tab"
              aria-selected={isTabActive}
              data-testid={`jataka-subtab-${tab.id}`}
              onClick={() => onSelectTab(tab.id)}
              className={`flex items-center gap-1.5 px-3 rounded-full text-[0.7188rem] font-bold whitespace-nowrap shrink-0 min-h-[38px] cursor-pointer transition-colors active:scale-95 ${
                isTabActive
                  ? 'bg-gradient-to-r from-dj-accent to-dj-accent text-dj-on-accent font-black shadow-md shadow-amber-500/20'
                  : 'bg-dj-surface border border-dj-line/80 text-dj-muted'
              }`}
            >
              <Icon className={`w-3.5 h-3.5 shrink-0 ${isTabActive ? 'text-dj-on-accent' : 'text-dj-accent/80'}`} />
              <span>{tab.label[langKey]}</span>
              {isLocked && <Lock className={`w-3 h-3 shrink-0 ${isTabActive ? 'text-dj-on-accent' : 'text-dj-accent/80'}`} />}
            </button>
          );
        })}
      </div>
    </div>
  );
};

interface BottomNavProps {
  activeTab: string;
  onSelectTab: (tabId: string) => void;
  language: Language;
}

/** App-style sticky bottom chapter navigation for phones (<1024px). Always reachable by thumb. */
export const JatakaMobileBottomNav: React.FC<BottomNavProps> = ({ activeTab, onSelectTab, language }) => {
  const langKey = toLangKey(language);
  const activeChapterId = getJatakaChapterForTab(activeTab);

  return (
    <nav
      data-testid="jataka-mobile-bottom-nav"
      aria-label={language === 'or' ? 'କୁଣ୍ଡଳୀ ଅଧ୍ୟାୟ' : language === 'hi' ? 'कुण्डली अध्याय' : 'Kundali chapters'}
      className="lg:hidden print:hidden fixed inset-x-0 z-40 border-t border-dj-accent/30 bg-dj-surface/95 backdrop-blur-md shadow-lg"
      style={{ bottom: 'var(--dj-bottom-nav-h, 0px)' }}
    >
      {/* pb-1.5 keeps the middle label clear of the raised Planner button in the bar below */}
      <div className="grid grid-cols-5 max-w-lg mx-auto pb-1.5">
        {JATAKA_MOBILE_CHAPTERS.map((ch) => {
          const isActive = ch.id === activeChapterId;
          const Icon = CHAPTER_ICONS[ch.id];
          return (
            <button
              key={ch.id}
              type="button"
              data-testid={`jataka-chapter-btn-${ch.id}`}
              aria-current={isActive ? 'page' : undefined}
              onClick={() => {
                if (!isActive) onSelectTab(ch.tabIds[0]);
                scrollWindowToTop();
              }}
              className="relative flex flex-col items-center justify-center gap-0.5 min-h-[58px] px-0.5 cursor-pointer active:scale-95 transition-transform"
            >
              <span
                aria-hidden="true"
                className={`absolute top-0 inset-x-4 h-[3px] rounded-b-full transition-colors ${isActive ? 'bg-gradient-to-r from-dj-accent to-dj-accent' : 'bg-transparent'}`}
              />
              <span
                className={`w-9 h-7 rounded-full flex items-center justify-center transition-colors ${
                  isActive ? 'bg-dj-accent/20' : ''
                }`}
              >
                <Icon className={`w-[18px] h-[18px] ${isActive ? 'text-dj-accent' : 'text-dj-muted'}`} />
              </span>
              <span
                className={`text-[0.6875rem] leading-tight max-w-full truncate ${
                  isActive ? 'text-dj-accent font-black' : 'text-dj-muted font-semibold'
                }`}
              >
                {CHAPTER_NAV_LABELS[ch.id][langKey]}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};

interface StepFooterProps {
  activeTab: string;
  onSelectTab: (tabId: string) => void;
  language: Language;
}

/** One clear "Next chapter" call-to-action at the end of every chapter (phone only). */
export const JatakaMobileStepFooter: React.FC<StepFooterProps> = ({
  activeTab,
  onSelectTab,
  language,
}) => {
  const langKey = toLangKey(language);
  const currentIdx = JATAKA_MOBILE_CHAPTERS.findIndex(c => c.id === getJatakaChapterForTab(activeTab));
  const safeIdx = currentIdx >= 0 ? currentIdx : 0;
  const nextChapter =
    safeIdx < JATAKA_MOBILE_CHAPTERS.length - 1 ? JATAKA_MOBILE_CHAPTERS[safeIdx + 1] : null;
  const NextIcon = nextChapter ? CHAPTER_ICONS[nextChapter.id] : null;

  return (
    <div
      data-testid="jataka-mobile-step-footer"
      className="lg:hidden print:hidden mt-6 pt-4 border-t border-dj-accent/20 flex items-stretch gap-2"
    >
      {nextChapter && NextIcon ? (
        <button
          type="button"
          onClick={() => {
            onSelectTab(nextChapter.tabIds[0]);
            scrollWindowToTop();
          }}
          className="flex-1 min-w-0 min-h-[52px] rounded-2xl border border-dj-accent/45 bg-gradient-to-r from-dj-accent/20 to-dj-accent/10 px-3.5 flex items-center gap-3 text-left cursor-pointer active:scale-[0.98]"
        >
          <span className="w-9 h-9 rounded-xl bg-dj-accent/20 flex items-center justify-center shrink-0">
            <NextIcon className="w-4 h-4 text-dj-accent" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[0.6875rem] uppercase tracking-wider text-dj-accent/85 font-bold">
              {language === 'or' ? 'ପରବର୍ତ୍ତୀ ଅଧ୍ୟାୟ' : language === 'hi' ? 'अगला अध्याय' : 'Next chapter'}
            </span>
            <span className="block text-[0.8125rem] font-black text-dj-accent truncate">{nextChapter.title[langKey]}</span>
          </span>
          <ChevronRight className="w-5 h-5 text-dj-accent shrink-0" />
        </button>
      ) : (
        <div className="flex-1 min-h-[52px] rounded-2xl border border-dj-good/30 bg-dj-good/10 px-3.5 flex items-center text-[0.75rem] font-bold text-dj-good">
          {language === 'or' ? '✓ ସମ୍ପୂର୍ଣ୍ଣ କୁଣ୍ଡଳୀ ଦେଖିଲେ' : language === 'hi' ? '✓ पूरी कुण्डली देख ली' : '✓ You have seen the full Kundali'}
        </div>
      )}

      <button
        type="button"
        onClick={scrollWindowToTop}
        aria-label={language === 'or' ? 'ଉପରକୁ ଯାଆନ୍ତୁ' : language === 'hi' ? 'ऊपर जाएँ' : 'Back to top'}
        className="w-12 rounded-2xl border border-dj-line bg-dj-surface-2/80 text-dj-accent flex items-center justify-center shrink-0 cursor-pointer active:scale-95"
      >
        <ArrowUp className="w-4 h-4" />
      </button>
    </div>
  );
};

interface EditSheetProps {
  open: boolean;
  onClose: () => void;
  language: Language;
  isSampleActive: boolean;
  onLoadSample: () => void;
  onResetForm: () => void;
  /** New user: which of date / time / place are still to be picked (the sheet then says "fill"). */
  missing?: { date: boolean; time: boolean; place: boolean };
  /** "View Kundali": the parent checks the details and closes. Defaults to onClose. */
  onApply?: () => void;
  children: React.ReactNode;
}

/**
 * Full-height thumb-friendly Bottom Sheet for editing birth details on phone (<1024px)
 * so the 2D Kundali chart stays untouched behind it until the user taps "View Kundali".
 */
export const JatakaMobileEditSheet: React.FC<EditSheetProps> = ({
  open,
  onClose,
  language,
  isSampleActive,
  onLoadSample,
  onResetForm,
  missing,
  onApply,
  children,
}) => {
  const L = (orText: string, hiText: string, enText: string) =>
    language === 'or' ? orText : language === 'hi' ? hiText : enText;
  const fresh = Boolean(missing);
  const missingNames = missing
    ? [
        missing.date ? L('ଜନ୍ମ ତାରିଖ', 'जन्म तिथि', 'birth date') : '',
        missing.time ? L('ଜନ୍ମ ସମୟ', 'जन्म समय', 'birth time') : '',
        missing.place ? L('ଜନ୍ମ ସ୍ଥାନ', 'जन्म स्थान', 'birth place') : '',
      ].filter(Boolean)
    : [];
  const canApply = missingNames.length === 0;
  const sheetTitle = fresh
    ? L('ଜନ୍ମ ବିବରଣୀ ଭରନ୍ତୁ', 'जन्म विवरण भरें', 'Enter Birth Details')
    : L('ଜନ୍ମ ବିବରଣୀ ବଦଳାନ୍ତୁ', 'जन्म विवरण बदलें', 'Edit Birth Details');
  const swipeStartYRef = useRef<number | null>(null);

  const handleHeaderTouchStart = (e: React.TouchEvent) => {
    swipeStartYRef.current = e.touches[0]?.clientY ?? null;
  };
  const handleHeaderTouchEnd = (e: React.TouchEvent) => {
    if (swipeStartYRef.current === null) return;
    const endY = e.changedTouches[0]?.clientY ?? swipeStartYRef.current;
    if (endY - swipeStartYRef.current > 60) onClose();
    swipeStartYRef.current = null;
  };

  useEffect(() => {
    if (!open || typeof window === 'undefined' || typeof document === 'undefined') return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div
      data-testid="jataka-mobile-edit-sheet"
      role="dialog"
      aria-modal="true"
      aria-label={sheetTitle}
      className="lg:hidden fixed inset-0 z-[9998] flex flex-col justify-end bg-dj-surface/75 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="w-full max-w-lg mx-auto rounded-t-3xl border-t-2 border-x border-dj-accent/55 bg-gradient-to-b from-dj-surface via-dj-surface to-dj-surface max-h-[88dvh] flex flex-col shadow-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          onTouchStart={handleHeaderTouchStart}
          onTouchEnd={handleHeaderTouchEnd}
          className="shrink-0"
        >
        <div aria-hidden="true" className="w-11 h-1.5 rounded-full bg-dj-accent/35 mx-auto mt-2.5 shrink-0" />

        {/* Sheet Header */}
        <div className="shrink-0 flex items-center justify-between gap-2 px-4 py-3 border-b border-dj-accent/20">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-8 h-8 rounded-xl bg-dj-accent/15 border border-dj-accent/35 flex items-center justify-center shrink-0">
              <SlidersHorizontal className="w-4 h-4 text-dj-accent" />
            </span>
            <h4 data-testid="jataka-sheet-title" className="text-sm font-black text-dj-accent truncate">
              {sheetTitle}
            </h4>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {!isSampleActive ? (
              <button
                type="button"
                onClick={onLoadSample}
                className="min-h-[36px] px-2.5 py-1 rounded-xl bg-dj-accent/15 border border-dj-accent/40 text-dj-accent text-[0.6875rem] font-bold cursor-pointer active:scale-95"
              >
                {L('✦ ଉଦାହରଣ', '✦ उदाहरण', '✦ Sample')}
              </button>
            ) : (
              <button
                type="button"
                onClick={onResetForm}
                className="min-h-[36px] inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-dj-text/10 border border-dj-text/20 text-dj-text text-[0.6875rem] font-bold cursor-pointer active:scale-95"
              >
                <RotateCcw className="w-3 h-3" />
                <span>{L('ମୋର', 'मेरा', 'Mine')}</span>
              </button>
            )}
            <button
              type="button"
              data-testid="jataka-sheet-close-btn"
              onClick={onClose}
              aria-label={L('ବନ୍ଦ କରନ୍ତୁ', 'बंद करें', 'Close')}
              className="w-10 h-10 rounded-xl bg-dj-text/5 hover:bg-dj-text/10 border border-dj-line/70 text-dj-muted hover:text-dj-text flex items-center justify-center cursor-pointer active:scale-95"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
        </div>

        {/* Scrollable Body (extra bottom padding keeps LocationSearchBox autocomplete above sticky CTA) */}
        <div className="flex-1 overflow-y-auto px-3.5 pt-3 pb-28 custom-scrollbar mobile-touch-scroll-y">
          {children}
        </div>

        {/* Sticky Thumb-Friendly Apply CTA */}
        <div
          className="shrink-0 border-t border-dj-accent/25 bg-dj-surface/95 px-4 pt-3 pb-3"
          style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom, 0px))' }}
        >
          {!canApply && (
            <p
              data-testid="jataka-sheet-missing"
              className="mb-2 text-center text-[0.75rem] font-bold text-dj-muted"
            >
              {L('ବାକି ଅଛି', 'अभी चुनें', 'Still to pick')}: {missingNames.join(' • ')}
            </p>
          )}
          <button
            type="button"
            data-testid="jataka-sheet-apply-btn"
            onClick={onApply ?? onClose}
            disabled={!canApply}
            aria-disabled={!canApply}
            className="w-full min-h-[48px] rounded-2xl bg-dj-accent text-dj-on-accent text-sm font-black shadow-md flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98] disabled:opacity-45 disabled:cursor-not-allowed disabled:active:scale-100"
          >
            <Check className="w-4 h-4 stroke-[3]" />
            <span>{L('କୁଣ୍ଡଳୀ ଦେଖନ୍ତୁ', 'कुण्डली देखें', 'View Kundali')}</span>
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};
