import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useI18n } from '../../localization/i18n';
import {
  Calendar,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Compass,
  Globe2,
  HeartHandshake,
  CircleDot,
  Music,
  CheckSquare,
  Hand,
} from 'lucide-react';

export type NavTab = 'panjika' | 'calendar' | 'jataka' | 'cosmos' | 'milan' | 'mala' | 'meditation' | 'todo' | 'palm';

interface NavigationBarProps {
  activeTab: NavTab;
  setActiveTab: (tab: NavTab) => void;
}

const NAV_ITEMS: { id: NavTab; labelKey: string; icon: React.ReactNode }[] = [
  { id: 'panjika', labelKey: 'nav_panjika', icon: <Calendar className="w-4 h-4 shrink-0" /> },
  { id: 'calendar', labelKey: 'nav_calendar', icon: <CalendarDays className="w-4 h-4 shrink-0" /> },
  { id: 'jataka', labelKey: 'nav_jataka', icon: <Compass className="w-4 h-4 shrink-0" /> },
  { id: 'cosmos', labelKey: 'nav_cosmos', icon: <Globe2 className="w-4 h-4 shrink-0" /> },
  { id: 'milan', labelKey: 'nav_milan', icon: <HeartHandshake className="w-4 h-4 shrink-0" /> },
  { id: 'mala', labelKey: 'nav_mala', icon: <CircleDot className="w-4 h-4 shrink-0" /> },
  { id: 'meditation', labelKey: 'nav_meditation', icon: <Music className="w-4 h-4 shrink-0" /> },
  { id: 'todo', labelKey: 'nav_todo', icon: <CheckSquare className="w-4 h-4 shrink-0" /> },
  { id: 'palm', labelKey: 'nav_palm', icon: <Hand className="w-4 h-4 shrink-0" /> },
];

export const NavigationBar: React.FC<NavigationBarProps> = React.memo(({ activeTab, setActiveTab }) => {
  const { language, t } = useI18n();
  const navScrollRef = useRef<HTMLDivElement | null>(null);
  const activeBtnRef = useRef<HTMLButtonElement | null>(null);

  const [scrollState, setScrollState] = useState({
    hasOverflow: false,
    canScrollLeft: false,
    canScrollRight: false,
    thumbLeftPct: 0,
    thumbWidthPct: 35,
  });

  const syncScrollMetrics = useCallback(() => {
    const el = navScrollRef.current;
    if (!el) return;
    const { scrollLeft, scrollWidth, clientWidth } = el;
    const maxScroll = Math.max(0, scrollWidth - clientWidth);
    const hasOverflow = maxScroll > 4;
    if (!hasOverflow) {
      setScrollState((prev) =>
        !prev.hasOverflow
          ? prev
          : { hasOverflow: false, canScrollLeft: false, canScrollRight: false, thumbLeftPct: 0, thumbWidthPct: 100 }
      );
      return;
    }
    const widthPct = Math.max(18, Math.min(85, Math.round((clientWidth / Math.max(1, scrollWidth)) * 100)));
    const progress = maxScroll > 0 ? Math.max(0, Math.min(1, scrollLeft / maxScroll)) : 0;
    const leftPct = Math.round(progress * (100 - widthPct));

    setScrollState({
      hasOverflow: true,
      canScrollLeft: scrollLeft > 4,
      canScrollRight: scrollLeft < maxScroll - 4,
      thumbLeftPct: leftPct,
      thumbWidthPct: widthPct,
    });
  }, []);

  useEffect(() => {
    const container = navScrollRef.current;
    const el = activeBtnRef.current;
    if (container && el && container.scrollWidth > container.clientWidth) {
      const targetLeft = el.offsetLeft - container.clientWidth / 2 + el.clientWidth / 2;
      try {
        if (typeof container.scrollTo === 'function') {
          container.scrollTo({ left: Math.max(0, targetLeft), behavior: 'smooth' });
        }
      } catch {
        /* ignore in SSR/test */
      }
    }
    syncScrollMetrics();
  }, [activeTab, language, syncScrollMetrics]);

  useEffect(() => {
    const container = navScrollRef.current;
    if (!container || typeof window === 'undefined') return;
    syncScrollMetrics();

    const onResize = () => syncScrollMetrics();
    window.addEventListener('resize', onResize);

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => syncScrollMetrics());
      ro.observe(container);
    }

    return () => {
      window.removeEventListener('resize', onResize);
      ro?.disconnect();
    };
  }, [syncScrollMetrics]);

  const scrollByStep = (direction: -1 | 1) => {
    const container = navScrollRef.current;
    if (!container) return;
    const delta = Math.max(160, Math.round(container.clientWidth * 0.65)) * direction;
    try {
      if (typeof container.scrollBy === 'function') {
        container.scrollBy({ left: delta, behavior: 'smooth' });
      } else if (typeof container.scrollTo === 'function') {
        container.scrollTo({ left: Math.max(0, container.scrollLeft + delta), behavior: 'smooth' });
      }
    } catch {
      container.scrollLeft = Math.max(0, container.scrollLeft + delta);
    }
  };

  return (
    <nav className="w-full py-1.5 px-1.5 sm:px-3" aria-label="Main features navigation">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center gap-1">
          {/* Left Scroll Arrow (auto-appears when nav tabs overflow on phones/tablets) */}
          {scrollState.hasOverflow && (
            <button
              type="button"
              data-testid="nav-scroll-left"
              onClick={() => scrollByStep(-1)}
              disabled={!scrollState.canScrollLeft}
              aria-label={language === 'or' ? 'ବାମକୁ ସ୍କ୍ରଲ୍ କରନ୍ତୁ' : language === 'hi' ? 'बाएँ स्क्रॉल करें' : 'Scroll tabs left'}
              className={`shrink-0 h-8 w-7 rounded-full border flex items-center justify-center transition-all cursor-pointer active:scale-90 ${
                scrollState.canScrollLeft
                  ? 'bg-cosmic-900/95 border-cosmic-gold/50 text-cosmic-gold shadow-[0_0_10px_rgba(245,158,11,0.22)] hover:bg-amber-500/20'
                  : 'bg-slate-950/50 border-white/10 text-slate-600 cursor-default'
              }`}
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          )}

          {/* Horizontal Touch-Scrollable Nav Track with Edge Gradient Affordance */}
          <div className="relative flex-1 min-w-0">
            {scrollState.hasOverflow && scrollState.canScrollLeft && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-0 top-0 bottom-0 w-4 z-10 bg-gradient-to-r from-[#050714] to-transparent"
              />
            )}

            <div
              ref={navScrollRef}
              data-testid="nav-scroll-container"
              onScroll={syncScrollMetrics}
              className="overflow-x-auto mobile-touch-scroll-x no-scrollbar snap-x snap-proximity py-0.5 px-0.5"
            >
              <div className="flex w-max lg:mx-auto items-center justify-start lg:justify-center gap-1 xl:gap-1.5 px-0.5">
                {NAV_ITEMS.map((item) => {
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      ref={isActive ? activeBtnRef : undefined}
                      type="button"
                      onClick={() => setActiveTab(item.id)}
                      className={`snap-start flex flex-row items-center gap-1.5 px-2.5 xl:px-2.5 py-1.5 rounded-xl transition-colors duration-150 text-xs font-medium whitespace-nowrap active:scale-95 shrink-0 touch-manipulation min-h-[38px] justify-center cursor-pointer ${
                        isActive
                          ? 'bg-gradient-to-r from-cosmic-gold/20 to-cosmic-saffron/20 border border-cosmic-gold/55 text-cosmic-gold shadow-md shadow-cosmic-gold/10'
                          : 'text-slate-400 hover:text-slate-200 hover:bg-white/5 border border-transparent'
                      }`}
                    >
                      <span className={isActive ? 'text-cosmic-gold' : 'text-slate-400'}>{item.icon}</span>
                      <span className="text-[11px] xl:text-xs tracking-tight">{t(item.labelKey)}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {scrollState.hasOverflow && scrollState.canScrollRight && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute right-0 top-0 bottom-0 w-5 z-10 bg-gradient-to-l from-[#050714] to-transparent"
              />
            )}
          </div>

          {/* Right Scroll Arrow (auto-appears when nav tabs overflow on phones/tablets) */}
          {scrollState.hasOverflow && (
            <button
              type="button"
              data-testid="nav-scroll-right"
              onClick={() => scrollByStep(1)}
              disabled={!scrollState.canScrollRight}
              aria-label={language === 'or' ? 'ଡାହାଣକୁ ସ୍କ୍ରଲ୍ କରନ୍ତୁ' : language === 'hi' ? 'दाएँ स्क्रॉल करें' : 'Scroll tabs right'}
              className={`shrink-0 h-8 w-7 rounded-full border flex items-center justify-center transition-all cursor-pointer active:scale-90 ${
                scrollState.canScrollRight
                  ? 'bg-cosmic-900/95 border-cosmic-gold/50 text-cosmic-gold shadow-[0_0_10px_rgba(245,158,11,0.22)] hover:bg-amber-500/20'
                  : 'bg-slate-950/50 border-white/10 text-slate-600 cursor-default'
              }`}
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Sleek Golden Scroll Progress Indicator Track (Shown automatically whenever scrollable!) */}
        {scrollState.hasOverflow && (
          <div
            data-testid="nav-scroll-track"
            aria-hidden="true"
            className="mt-1 mx-8 h-[3px] rounded-full bg-slate-800/85 overflow-hidden relative"
          >
            <div
              className="absolute top-0 bottom-0 rounded-full bg-gradient-to-r from-amber-400 via-yellow-300 to-orange-400 transition-[left,width] duration-150 shadow-[0_0_6px_rgba(251,191,36,0.6)]"
              style={{
                left: `${scrollState.thumbLeftPct}%`,
                width: `${scrollState.thumbWidthPct}%`,
              }}
            />
          </div>
        )}
      </div>
    </nav>
  );
});
