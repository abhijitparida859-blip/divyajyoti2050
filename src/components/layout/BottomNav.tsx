import React, { useEffect, useRef, useState } from 'react';
import {
  CalendarDays,
  ChevronRight,
  CircleDot,
  Compass,
  Crown,
  Flower2,
  Hand,
  HeartHandshake,
  LayoutGrid,
  Orbit,
  Settings,
  SquareCheckBig,
  Sun,
} from 'lucide-react';
import { useI18n } from '../../localization/i18n';
import { entitlementService } from '../../core/commerce/entitlementService';
import { useCommerce } from '../../core/commerce/useCommerce';
import { BottomSheet } from '../ui/BottomSheet';
import type { NavTab } from './NavigationBar';

type Tri = { or: string; hi: string; en: string };

interface PrimaryItem {
  id: NavTab | 'more';
  label: Tri;
  Icon: React.ComponentType<{ className?: string }>;
}

const PRIMARY_ITEMS: PrimaryItem[] = [
  { id: 'panjika', label: { or: 'ପାଞ୍ଜି', hi: 'पंचांग', en: 'Panchang' }, Icon: Sun },
  { id: 'calendar', label: { or: 'କ୍ୟାଲେଣ୍ଡର', hi: 'कैलेंडर', en: 'Calendar' }, Icon: CalendarDays },
  { id: 'jataka', label: { or: 'କୁଣ୍ଡଳୀ', hi: 'कुंडली', en: 'Kundali' }, Icon: Compass },
  { id: 'milan', label: { or: 'ମିଳନ', hi: 'मिलान', en: 'Milan' }, Icon: HeartHandshake },
  { id: 'more', label: { or: 'ଅଧିକ', hi: 'और', en: 'More' }, Icon: LayoutGrid },
];

interface MoreItem {
  id: NavTab;
  label: Tri;
  hint: Tri;
  Icon: React.ComponentType<{ className?: string }>;
}

export const MORE_ITEMS: MoreItem[] = [
  {
    id: 'mala',
    label: { or: 'ଜପ ମାଳା', hi: 'जप माला', en: 'Japa Mala' },
    hint: { or: 'ଗଣନା ଓ ମନ୍ତ୍ର', hi: 'गिनती व मंत्र', en: 'Count and mantras' },
    Icon: CircleDot,
  },
  {
    id: 'meditation',
    label: { or: 'ଧ୍ୟାନ', hi: 'ध्यान', en: 'Meditation' },
    hint: { or: 'ଶାନ୍ତି ଓ ନିଦ୍ରା', hi: 'शांति व नींद', en: 'Calm and sleep' },
    Icon: Flower2,
  },
  {
    id: 'todo',
    label: { or: 'ଶୁଭ ପ୍ଲାନର୍', hi: 'शुभ प्लानर', en: 'Shubh Planner' },
    hint: { or: 'ମୁହୂର୍ତ୍ତ ସହ କାମ', hi: 'मुहूर्त के साथ काम', en: 'Tasks with muhurat' },
    Icon: SquareCheckBig,
  },
  {
    id: 'palm',
    label: { or: 'ହସ୍ତରେଖା', hi: 'हस्तरेखा', en: 'Palm Reading' },
    hint: { or: 'ହାତ ସ୍କାନ୍', hi: 'हाथ स्कैन', en: 'Scan your hand' },
    Icon: Hand,
  },
  {
    id: 'cosmos',
    label: { or: 'ବ୍ରହ୍ମାଣ୍ଡ 3D', hi: 'ब्रह्मांड 3D', en: 'Cosmos 3D' },
    hint: { or: 'ଗ୍ରହ ଓ ପୃଥିବୀ', hi: 'ग्रह व पृथ्वी', en: 'Planets and Earth' },
    Icon: Orbit,
  },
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

  const tier = entitlementService.getActiveTier();
  const isPaid = tier !== 'free' || Boolean(commerce.weddingVipPassUntil && commerce.weddingVipPassUntil > Date.now());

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
            return (
              <button
                key={id}
                type="button"
                data-tour={`nav-${id}`}
                aria-current={isActive ? 'page' : undefined}
                onClick={() => (id === 'more' ? setMoreOpen(true) : go(id))}
                className={`relative flex flex-col items-center justify-center gap-1 min-h-[3.75rem] px-1 py-1.5 cursor-pointer active:scale-95 transition-colors touch-manipulation ${
                  isActive ? 'text-dj-accent' : 'text-dj-muted'
                }`}
              >
                {isActive && <span aria-hidden="true" className="absolute top-0 h-[3px] w-10 rounded-b-full bg-dj-accent" />}
                <Icon className="w-6 h-6 shrink-0" />
                <span className={`text-xs leading-tight truncate max-w-full ${isActive ? 'font-semibold' : 'font-medium'}`}>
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
        title={pick({ or: 'ଅଧିକ ସେବା', hi: 'और सेवाएँ', en: 'More services' })}
        closeLabel={pick({ or: 'ବନ୍ଦ କରନ୍ତୁ', hi: 'बंद करें', en: 'Close' })}
        testId="dj-more-sheet"
      >
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {MORE_ITEMS.map(({ id, label, hint, Icon }) => {
            const isActive = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => go(id)}
                className={`flex flex-col items-start gap-2 rounded-2xl border p-4 text-left min-h-[7rem] cursor-pointer active:scale-[0.98] transition-colors ${
                  isActive ? 'border-dj-accent bg-dj-accent/10' : 'border-dj-line bg-dj-surface hover:bg-dj-surface-2'
                }`}
              >
                <span className="w-11 h-11 rounded-xl bg-dj-accent/15 text-dj-accent flex items-center justify-center">
                  <Icon className="w-6 h-6" />
                </span>
                <span className="text-base font-semibold leading-snug">{pick(label)}</span>
                <span className="text-sm text-dj-muted leading-snug">{pick(hint)}</span>
              </button>
            );
          })}
        </div>

        <div className="mt-4 space-y-2">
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
              {isPaid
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
