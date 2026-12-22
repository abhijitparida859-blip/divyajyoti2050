import React, { useEffect, useRef, useState } from 'react';
import {
  CalendarDays,
  ChevronRight,
  Compass,
  Crown,
  LayoutGrid,
  ListChecks,
  Settings,
  Sun,
} from 'lucide-react';
import { useI18n } from '../../localization/i18n';
import { entitlementService } from '../../core/commerce/entitlementService';
import { isAppAllFree } from '../../core/commerce/freeForNow';
import { useCommerce } from '../../core/commerce/useCommerce';
import { BottomSheet } from '../ui/BottomSheet';
import { requestPanjikaTarget } from '../../core/ui/panjikaTarget';
import { requestCalendarScreen } from '../../core/ui/calendarTarget';
import { openCompass } from '../../core/ui/compass';
import { openPrintStudio } from '../../core/ui/printStudio';
import { openJourney, openTithiYaad } from '../../core/ui/dailyScreens';
import { openVivahStudio } from '../../core/ui/vivahStudio';
import { openSupport } from '../../core/support/support';
import { SevaMenu, type SevaItem } from './SevaMenu';
import { SevaSearch } from './SevaSearch';
import type { SearchTool } from '../../core/search/appSearch';
import type { NavTab } from './navTab';

type Tri = { or: string; hi: string; en: string };

interface PrimaryItem {
  id: NavTab | 'more';
  label: Tri;
  Icon: React.ComponentType<{ className?: string }>;
}

const PRIMARY_ITEMS: PrimaryItem[] = [
  { id: 'panjika', label: { or: 'ପାଞ୍ଜି', hi: 'पंचांग', en: 'Panchang' }, Icon: Sun },
  { id: 'calendar', label: { or: 'କ୍ୟାଲେଣ୍ଡର', hi: 'कैलेंडर', en: 'Calendar' }, Icon: CalendarDays },
  // Centre: the raised round button
  { id: 'todo', label: { or: 'ପ୍ଲାନର୍', hi: 'प्लानर', en: 'Planner' }, Icon: ListChecks },
  { id: 'jataka', label: { or: 'କୁଣ୍ଡଳୀ', hi: 'कुंडली', en: 'Kundali' }, Icon: Compass },
  { id: 'more', label: { or: 'ସେବା', hi: 'सेवाएँ', en: 'Services' }, Icon: LayoutGrid },
];

/** Pages reached only through the Services menu (they light up the last button). */
export const MORE_ITEMS: ReadonlyArray<{ id: NavTab }> = [
  { id: 'milan' },
  { id: 'mala' },
  { id: 'meditation' },
  { id: 'palm' },
];

const MORE_TAB_IDS = new Set<NavTab>(MORE_ITEMS.map((m) => m.id));

interface BottomNavProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  onOpenSettings: () => void;
}

/** Fixed 5-button thumb navigation for phones and tablets. */
export const BottomNav: React.FC<BottomNavProps> = ({ activeTab, onSelectTab, onOpenSettings }) => {
  const { language } = useI18n();
  const commerce = useCommerce();
  const [moreOpen, setMoreOpen] = useState(false);
  const [query, setQuery] = useState('');
  const navRef = useRef<HTMLElement | null>(null);
  const pick = (t: Tri) => (language === 'or' ? t.or : language === 'hi' ? t.hi : t.en);

  // Publish the bar height so pages (and the Kundali chapter bar) can sit above it.
  useEffect(() => {
    const el = navRef.current;
    if (!el || typeof document === 'undefined') return;
    const root = document.documentElement;
    const sync = () => {
      const h = Math.ceil(el.getBoundingClientRect().height);
      if (h > 0) root.style.setProperty('--dj-bottom-nav-h', `${h}px`);
    };
    sync();
    if (typeof ResizeObserver === 'undefined') return () => root.style.removeProperty('--dj-bottom-nav-h');
    const ro = new ResizeObserver(sync);
    ro.observe(el);
    return () => {
      ro.disconnect();
      root.style.removeProperty('--dj-bottom-nav-h');
    };
  }, []);

  const go = (tab: NavTab) => {
    setMoreOpen(false);
    onSelectTab(tab);
  };
  // A new visit to the menu starts with an empty search box.
  useEffect(() => {
    if (!moreOpen) setQuery('');
  }, [moreOpen]);

  const openItem = (item: SevaItem | SearchTool) => {
    if (item.action) {
      setMoreOpen(false);
      if (item.action === 'print') openPrintStudio();
      else if (item.action === 'tithiYaad') openTithiYaad();
      else if (item.action === 'journey') openJourney();
      else if (item.action === 'vivah') openVivahStudio();
      else if (item.action === 'support') openSupport();
      else if (item.action === 'settings') onOpenSettings();
      else openCompass();
      return;
    }
    if (item.target) requestPanjikaTarget(item.target);
    if (item.calendarScreen) requestCalendarScreen(item.calendarScreen);
    go(item.tab);
  };

  const tier = entitlementService.getActiveTier();
  const isPaid = isAppAllFree() || tier !== 'free' || Boolean(commerce.weddingVipPassUntil && commerce.weddingVipPassUntil > Date.now());

  return (
    <>
      <nav
        ref={navRef}
        data-testid="dj-bottom-nav"
        aria-label={pick({ or: 'ମୁଖ୍ୟ ମେନୁ', hi: 'मुख्य मेनू', en: 'Main menu' })}
        className="fixed bottom-0 inset-x-0 z-50 bg-dj-surface border-t border-dj-line print:hidden"
        style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
      >
        <div className="grid grid-cols-5 max-w-xl mx-auto">
          {PRIMARY_ITEMS.map(({ id, label, Icon }) => {
            const isActive = id === 'more' ? MORE_TAB_IDS.has(activeTab) || moreOpen : activeTab === id;
            const isCentre = id === 'todo';
            return (
              <button
                key={id}
                type="button"
                data-tour={`nav-${id}`}
                aria-current={isActive ? 'page' : undefined}
                onClick={() => (id === 'more' ? setMoreOpen(true) : go(id))}
                className={`relative flex flex-col items-center justify-center gap-1 min-h-[3.75rem] px-0.5 py-1.5 cursor-pointer active:scale-95 transition-colors touch-manipulation ${
                  isActive ? 'text-dj-accent' : 'text-dj-muted'
                }`}
              >
                {isCentre ? (
                  <>
                    {/* Rises only half a rem: the Kundali chapter bar and the Status Studio bar sit right above */}
                    <span
                      aria-hidden="true"
                      data-testid="nav-centre-disc"
                      className={`absolute -top-2 left-1/2 -translate-x-1/2 w-[2.625rem] h-[2.625rem] rounded-full flex items-center justify-center bg-dj-accent text-dj-on-accent shadow-lg ${
                        isActive ? 'ring-2 ring-inset ring-dj-on-accent/70' : ''
                      }`}
                    >
                      <Icon className="w-6 h-6" />
                    </span>
                    <span aria-hidden="true" className="h-6 shrink-0" />
                  </>
                ) : (
                  <>
                    {isActive && <span aria-hidden="true" className="absolute top-0 h-[3px] w-10 rounded-b-full bg-dj-accent" />}
                    <Icon className="w-6 h-6 shrink-0" />
                  </>
                )}
                <span className={`text-[min(0.75rem,3.5vw)] leading-tight truncate max-w-full ${isActive ? 'font-semibold' : 'font-medium'}`}>
                  {pick(label)}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      <BottomSheet
        open={moreOpen}
        onClose={() => setMoreOpen(false)}
        title={pick({ or: 'ସେବା ମେନୁ', hi: 'सेवा मेनू', en: 'Services' })}
        closeLabel={pick({ or: 'ବନ୍ଦ କରନ୍ତୁ', hi: 'बंद करें', en: 'Close' })}
        testId="dj-more-sheet"
        backKey="djSevaSheet"
      >
        <SevaSearch
          query={query}
          onQuery={setQuery}
          onTool={openItem}
          onFestival={(hit) => {
            requestPanjikaTarget('day', hit.iso);
            go('panjika');
          }}
        />
        {!query.trim() && <SevaMenu language={language} activeTab={activeTab} onOpen={openItem} />}

        <div className={`mt-4 space-y-2 ${query.trim() ? 'hidden' : ''}`}>
          <button
            type="button"
            onClick={() => {
              setMoreOpen(false);
              entitlementService.openModal({ tab: isPaid ? 'vault' : 'plans' });
            }}
            className="w-full flex items-center gap-3 rounded-2xl border border-dj-line bg-dj-surface px-4 py-3 min-h-[3.5rem] text-left cursor-pointer hover:bg-dj-surface-2"
          >
            <Crown className="w-6 h-6 text-dj-accent shrink-0" />
            <span className="flex-1 text-base font-medium">
              {isAppAllFree()
                ? pick({ or: 'ମୋ ଆକାଉଣ୍ଟ ଓ ପରିବାର ଭଲ୍ଟ', hi: 'मेरा खाता व परिवार वॉल्ट', en: 'My account and family vault' })
                : isPaid
                ? pick({ or: 'ମୋ ପ୍ଲାନ୍ ଓ ପରିବାର ଭଲ୍ଟ', hi: 'मेरा प्लान व परिवार वॉल्ट', en: 'My plan and family vault' })
                : pick({ or: 'PRO — ବିଜ୍ଞାପନ ମୁକ୍ତ', hi: 'PRO — विज्ञापन मुक्त', en: 'PRO — ad-free' })}
            </span>
            <ChevronRight className="w-5 h-5 text-dj-muted shrink-0" />
          </button>
          <button
            type="button"
            onClick={() => {
              setMoreOpen(false);
              onOpenSettings();
            }}
            className="w-full flex items-center gap-3 rounded-2xl border border-dj-line bg-dj-surface px-4 py-3 min-h-[3.5rem] text-left cursor-pointer hover:bg-dj-surface-2"
          >
            <Settings className="w-6 h-6 text-dj-accent shrink-0" />
            <span className="flex-1 text-base font-medium">
              {pick({ or: 'ସେଟିଂସ୍', hi: 'सेटिंग्स', en: 'Settings' })}
            </span>
            <ChevronRight className="w-5 h-5 text-dj-muted shrink-0" />
          </button>
        </div>
      </BottomSheet>
    </>
  );
};
