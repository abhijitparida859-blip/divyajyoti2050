import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useI18n } from '../../localization/i18n';
import { SEVA_ITEMS } from '../home/SevaMandala';
import { DivyaJyotiBrandLogo } from '../common/DivyaJyotiBrandLogo';
import { entitlementService } from '../../core/commerce/entitlementService';
import { useCommerce } from '../../core/commerce/useCommerce';
import type { NavTab } from './NavigationBar';
import { X, Crown, Info, ChevronRight, Sparkles, Camera, UserCheck, ShieldCheck, Bell } from 'lucide-react';
import { playQuickHeaderBellChime } from '../../core/audio/sacredRingtoneEngine';

interface NavDrawerProps {
  open: boolean;
  onClose: () => void;
  activeTab?: NavTab;
  onSelectTab: (tab: NavTab) => void;
  isOdishaState?: boolean;
  onOpenBellStudio?: () => void;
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

const PRESET_EMOJI_MAP: Record<string, string> = {
  lotus: '🪷',
  om: '🕉️',
  diya: '🪔',
  chakra: '☸️',
};

export const NavDrawer: React.FC<NavDrawerProps> = ({
  open,
  onClose,
  activeTab,
  onSelectTab,
  isOdishaState = true,
  onOpenBellStudio,
}) => {
  const { language, t } = useI18n();
  const commerce = useCommerce();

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

  const { account } = commerce;
  const activeTier = entitlementService.getActiveTier();
  const hasWeddingVip = Boolean(commerce.weddingVipPassUntil && commerce.weddingVipPassUntil > Date.now());
  const planBadge =
    activeTier === 'acharya'
      ? L('ଆଚାର୍ଯ୍ୟ PRO', 'आचार्य PRO', 'ACHARYA PRO')
      : activeTier === 'pro'
      ? 'PRO'
      : hasWeddingVip
      ? 'WEDDING VIP'
      : L('ମାଗଣା / ଅତିଥି', 'निःशुल्क / अतिथि', 'FREE');

  const avatarEmoji = PRESET_EMOJI_MAP[account.avatarPresetId || 'lotus'] || '🪷';
  const contactOrCity =
    account.email ||
    account.phone ||
    (account.homeCity ? `${account.homeCity}${account.homeState ? `, ${account.homeState}` : ''}` : '') ||
    L('ଅତିଥି ମୋଡ୍ • ଫଟୋ ଓ ତଥ୍ୟ ଯୋଡ଼ନ୍ତୁ', 'अतिथि मोड • फ़ोटो व नाम जोड़ें', 'Guest Mode • Add Photo & Name');

  return createPortal(
    <div
      data-testid="nav-drawer-overlay"
      className="fixed inset-0 z-[10040] flex bg-black/75 backdrop-blur-sm print:hidden"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside
        aria-label={L('ସମସ୍ତ ୯ଟି ସେବା ମେନୁ', 'सभी ९ सेवा मेनू', 'All 9 Modules Menu')}
        className="w-80 max-w-[86vw] h-full bg-gradient-to-b from-[#0b1228] via-[#070b1a] to-[#050812] border-r border-cosmic-gold/35 shadow-[12px_0_45px_rgba(0,0,0,0.85)] flex flex-col overflow-hidden"
      >
        {/* Top Brand Header */}
        <div className="shrink-0 flex items-center justify-between gap-2.5 px-4 py-3.5 border-b border-cosmic-gold/20 bg-black/35">
          <div className="flex items-center gap-2.5 min-w-0">
            <DivyaJyotiBrandLogo size="md" />
            <div className="min-w-0">
              <div className="text-sm font-black font-serif text-cosmic-gold truncate">
                {t('app_name')}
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

        {/* Scrollable Content: User Profile Hub + 9 Portals */}
        <div className="flex-1 overflow-y-auto p-3 space-y-2 cosmic-visible-scrollbar">
          {/* User Profile & Plan Card Inside 3-Line Menu */}
          <div
            data-testid="drawer-user-profile-card"
            className="rounded-2xl border border-amber-400/35 bg-gradient-to-br from-amber-500/12 via-indigo-950/45 to-black/50 p-3 space-y-2.5"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  entitlementService.openWelcomeModal();
                }}
                title={L('ଫଟୋ ଓ ସ୍ୱାଗତ କାର୍ଡ ବଦଳାନ୍ତୁ', 'फ़ोटो व वेलकम कार्ड बदलें', 'Edit Photo & Welcome Card')}
                className="relative w-12 h-12 rounded-full p-0.5 bg-gradient-to-tr from-amber-400 via-yellow-200 to-rose-400 shrink-0 cursor-pointer hover:scale-105 transition-transform"
              >
                <div className="w-full h-full rounded-full overflow-hidden bg-slate-950 flex items-center justify-center">
                  {account.photoDataUrl ? (
                    <img
                      src={account.photoDataUrl}
                      alt={account.displayName}
                      data-testid="drawer-avatar-img"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-xl select-none">{avatarEmoji}</span>
                  )}
                </div>
                <span className="absolute -bottom-0.5 -right-0.5 w-4.5 h-4.5 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center border border-slate-950">
                  <Camera className="w-2.5 h-2.5" />
                </span>
              </button>

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-xs font-black text-amber-100 truncate">
                    {account.isGuest && account.displayName === 'Guest'
                      ? L('ଅତିଥି ଭକ୍ତ', 'अतिथि भक्त', 'Guest User')
                      : account.displayName}
                  </span>
                  <span
                    data-testid="drawer-plan-badge"
                    className={`text-[9px] font-black px-1.5 py-0.5 rounded-full border shrink-0 ${
                      activeTier !== 'free' || hasWeddingVip
                        ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                        : 'bg-white/10 border-white/15 text-slate-300'
                    }`}
                  >
                    {planBadge}
                  </span>
                </div>
                <div className="text-[10px] text-slate-300 truncate">{contactOrCity}</div>
                <div className="text-[9.5px] font-bold flex items-center gap-1 mt-0.5">
                  {account.isGuest ? (
                    <span className="text-amber-300">
                      🟡 {L('ଅତିଥି ମୋଡ୍ (ପେଡ୍ ପ୍ଲାନ୍ ବେଳେ ଡାଟା ନିଆଯିବ)', 'अतिथि मोड (पेड प्लान पर डेटा सेव)', 'Guest (Account linked on Paid Plans)')}
                    </span>
                  ) : (
                    <span className="text-emerald-300 flex items-center gap-1">
                      <ShieldCheck className="w-3 h-3 shrink-0" />
                      {L('ଆକାଉଣ୍ଟ ସୁରକ୍ଷିତ', 'खाता सुरक्षित व लिंक्ड', 'Account Verified & Protected')}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Quick Drawer Account / Welcome Actions */}
            <div className="grid grid-cols-2 gap-1.5 pt-1 border-t border-white/10">
              <button
                type="button"
                data-testid="drawer-open-welcome-btn"
                onClick={() => {
                  onClose();
                  entitlementService.openWelcomeModal();
                }}
                className="flex items-center justify-center gap-1 py-1.5 px-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-[10px] font-bold text-amber-200 cursor-pointer"
              >
                <Camera className="w-3 h-3 shrink-0" />
                <span className="truncate">{L('ଫଟୋ ଓ ସ୍ୱାଗତ', 'फ़ोटो व वेलकम', 'Welcome & Photo')}</span>
              </button>
              <button
                type="button"
                data-testid="drawer-open-account-btn"
                onClick={() => {
                  onClose();
                  entitlementService.openModal({ tab: 'account' });
                }}
                className="flex items-center justify-center gap-1 py-1.5 px-2 rounded-xl bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/35 text-[10px] font-bold text-amber-100 cursor-pointer"
              >
                <UserCheck className="w-3 h-3 shrink-0" />
                <span className="truncate">{L('ଆକାଉଣ୍ଟ ଓ ରସିଦ', 'खाता व रसीद', 'Account & Orders')}</span>
              </button>
            </div>
          </div>

          {/* 9 Feature Shortcuts List */}
          {orderedPortals.map((item) => {
            const isActive = activeTab === item.tab;
            const label =
              item.tab === 'calendar' && !isOdishaState
                ? L('ବୈଦିକ କ୍ୟାଲେଣ୍ଡର', 'वैदिक कैलेंडर', 'Vedic Calendar')
                : L(item.labelOr, item.labelHi, item.labelEn);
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
          {onOpenBellStudio && (
            <button
              type="button"
              data-testid="drawer-bell-studio-btn"
              onClick={() => {
                onClose();
                playQuickHeaderBellChime();
                onOpenBellStudio();
              }}
              className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-cosmic-gold/35 text-amber-100 font-extrabold text-[11px] cursor-pointer"
            >
              <Bell className="w-3.5 h-3.5 text-cosmic-gold" />
              <span>
                {L(
                  '🔔 ଦିବ୍ୟ ଘଣ୍ଟି ଓ ରିଙ୍ଗଟୋନ୍ ଷ୍ଟୁଡିଓ',
                  '🔔 दिव्य घंटी व रिंगटोन स्टूडियो',
                  '🔔 Sacred Bell & Ringtone Studio'
                )}
              </span>
            </button>
          )}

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
            <span>{L('ପରିଚୟ ଓ ଗୋପନୀୟତା', 'परिचय व गोपनीयता', 'About & Privacy')}</span>
          </button>
        </div>
      </aside>
    </div>,
    document.body
  );
};
