import React, { useEffect, useRef } from 'react';
import { useI18n } from '../../localization/i18n';
import { Calendar, CalendarDays, Compass, Globe2, HeartHandshake, CircleDot, Music, CheckSquare, Hand } from 'lucide-react';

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
  const { t } = useI18n();
  const activeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const el = activeBtnRef.current;
    if (el && typeof el.scrollIntoView === 'function') {
      try {
        el.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' });
      } catch {
        /* ignore in SSR/test */
      }
    }
  }, [activeTab]);

  return (
    <nav className="w-full py-1.5 px-2 sm:px-3">
      <div className="max-w-7xl mx-auto overflow-x-auto mobile-touch-scroll no-scrollbar py-0.5 px-0.5">
        <div className="flex w-max lg:mx-auto items-center justify-start lg:justify-center gap-1 xl:gap-1.5 px-0.5">
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                ref={isActive ? activeBtnRef : undefined}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex flex-row items-center gap-1.5 px-2 xl:px-2.5 py-1.5 rounded-xl transition-colors duration-150 text-xs font-medium whitespace-nowrap active:scale-95 shrink-0 touch-manipulation min-h-[38px] justify-center cursor-pointer ${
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
    </nav>
  );
});
