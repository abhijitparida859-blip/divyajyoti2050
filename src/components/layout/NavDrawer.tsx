import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useI18n } from '../../localization/i18n';
import { SEVA_ITEMS } from '../home/SevaMandala';
import { DivyaJyotiBrandLogo } from '../common/DivyaJyotiBrandLogo';
import { entitlementService } from '../../core/commerce/entitlementService';
import type { NavTab } from './NavigationBar';
import { X, Crown, Info, ChevronRight, Sparkles } from 'lucide-react';

interface NavDrawerProps {
  open: boolean;
  onClose: () => void;
  activeTab?: NavTab;
  onSelectTab: (tab: NavTab) => void;
  isOdishaState?: boolean;
}

const VALID_NAV_TABS = new Set<string>([
  'panjika',
  'calendar',
  'jataka',
  'cosmos',
  'milan',
  'mala',
  'meditation',
  'todo',
  'palm',
]);

export const NavDrawer: React.FC<NavDrawerProps> = ({ open, onClose, activeTab, onSelectTab, isOdishaState = true }) => {
  const { language, t } = useI18n();

  useEffect(() => {
    if (!open || typeof window === 'undefined') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open || typeof document === 'undefined') return null;

  const L = (orText: string, hiText: string, enText: string) =>
    language === 'or' ? orText : language === 'hi' ? hiText : enText;

  // Put Panjika & Vedic Calendar at top of the 9-portal list cleanly
  const orderedPortals = [
    ...SEVA_ITEMS.filter((i) => i.tab === 'panjika' || i.tab === 'calendar'),
    ...SEVA_ITEMS.filter((i) => i.tab !== 'panjika' && i.tab !== 'calendar'),
  ];

  const handleNavigate = (tabId: string) => {
    if (VALID_NAV_TABS.has(tabId)) {
      onSelectTab(tabId as NavTab);
    }
    onClose();
  };

  return createPortal(
    <div
      data-testid="nav-drawer-overlay"
      className="fixed inset-0 z-[10040] flex bg-black/75 backdrop-blur-sm print:hidden"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside
        aria-label={L('ସମସ୍ତ ୯ଟି ସେବା ମେନୁ', 'सभी 9 सेवा मेनू', 'All 9 Modules Menu')}
        className="w-80 max-w-[86vw] h-full bg-gradient-to-b from-[#0b1228] via-[#070b1a] to-[#050812] border-r border-cosmic-gold/35 shadow-[12px_0_45px_rgba(0,0,0,0.85)] flex flex-col overflow-hidden"
      >
        {/* Top Brand Header */}
        <div className="shrink-0 flex items-center justify-between gap-2.5 px-4 py-3.5 border-b border-cosmic-gold/20 bg-black/35">
          <div className="flex items-center gap-2.5 min-w-0">
            <DivyaJyotiBrandLogo size="md" />
            <div className="min-w-0">
              <div className="text-sm font-black font-serif text-cosmic-gold truncate">
                {isOdishaState
                  ? t('app_name')
                  : L('ଦିବ୍ୟଜ୍ୟୋତି ବୈଦିକ ପଞ୍ଚାଙ୍ଗ', 'दिव्यज्योति वैदिक पंचांग', 'DivyaJyoti Vedic Panchang')}
              </div>
              <div className="text-[10px] text-slate-400 truncate flex items-center gap-1">
                <Sparkles className="w-2.5 h-2.5 text-amber-400 shrink-0" />
                <span>{L('୯ଟି ବୈଦିକ ସେବା ଦ୍ୱାର', '९ पवित्र वैदिक सेवाएँ', '9 Sacred Vedic Modules')}</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={L('ମେନୁ ବନ୍ଦ କରନ୍ତୁ', 'मेनू बंद करें', 'Close menu')}
            className="p-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 hover:text-white cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 9 Feature Shortcuts List */}
        <div className="flex-1 overflow-y-auto p-3 space-y-1.5 cosmic-visible-scrollbar">
          {orderedPortals.map((item) => {
            const isActive = activeTab === item.tab;
            const label = L(item.labelOr, item.labelHi, item.labelEn);
            const badge = L(item.badgeOr, item.badgeHi, item.badgeEn);

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.tab)}
                className={`w-full text-left flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-2xl border transition-all cursor-pointer group ${
                  isActive
                    ? 'bg-gradient-to-r from-cosmic-gold/25 to-amber-500/15 border-cosmic-gold/60 text-cosmic-gold shadow-md'
                    : 'bg-white/[0.03] hover:bg-white/[0.08] border-white/10 text-slate-200 hover:border-amber-400/40'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="w-8 h-8 rounded-xl flex items-center justify-center text-base shrink-0 border border-white/15"
                    style={{
                      background: `radial-gradient(circle at 30% 25%, ${item.accentHex}33, rgba(10,12,28,0.95) 80%)`,
                    }}
                  >
                    {item.emoji}
                  </span>
                  <div className="min-w-0">
                    <div className={`text-xs font-extrabold truncate ${isActive ? 'text-cosmic-gold' : 'text-slate-100'}`}>
                      {label}
                    </div>
                    <div className="text-[10px] text-slate-400 truncate">{badge}</div>
                  </div>
                </div>
                <ChevronRight
                  className={`w-4 h-4 shrink-0 transition-transform group-hover:translate-x-0.5 ${
                    isActive ? 'text-cosmic-gold' : 'text-slate-500'
                  }`}
                />
              </button>
            );
          })}
        </div>

        {/* Bottom Actions */}
        <div className="shrink-0 p-3 border-t border-white/10 bg-black/40 space-y-2">
          <button
            type="button"
            onClick={() => {
              onClose();
              entitlementService.openModal({ tab: 'plans' });
            }}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-gradient-to-r from-cosmic-gold to-amber-400 text-cosmic-950 font-black text-xs shadow-lg hover:brightness-105 cursor-pointer"
          >
            <Crown className="w-3.5 h-3.5" />
            <span>{L('PRO ଓ ପ୍ରିଣ୍ଟ ପ୍ୟାକ୍ ଦେଖନ୍ତୁ', 'PRO व प्रिंट पैक देखें', 'PRO Plans & Print Packs')}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              entitlementService.openModal({ tab: 'about' });
            }}
            className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 font-bold text-[11px] cursor-pointer"
          >
            <Info className="w-3.5 h-3.5 text-amber-400" />
            <span>{L('ପରିଚୟ, ଲାଇସେନ୍ସ ଓ କ୍ରେଡିଟ୍', 'परिचय, लाइसेंस व क्रेडिट', 'About, Licenses & Credits')}</span>
          </button>
        </div>
      </aside>
    </div>,
    document.body
  );
};
