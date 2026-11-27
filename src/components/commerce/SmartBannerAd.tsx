import React from 'react';
import { useI18n } from '../../localization/i18n';
import { useCommerce } from '../../core/commerce/useCommerce';
import { entitlementService } from '../../core/commerce/entitlementService';
import { Crown, Sparkles } from 'lucide-react';

interface Props {
  activeTab: string;
}

/**
 * Polite Non-Intrusive Bottom Strip for Free Users ONLY.
 * Strictly hidden for PRO / Acharya users AND never rendered on sacred Japa Mala or Calm Meditation tabs.
 */
export const SmartBannerAd: React.FC<Props> = ({ activeTab }) => {
  const { language } = useI18n();
  useCommerce(); // reactive subscription to tier updates

  // Golden Rule from approved blueprint: zero ads during Japa / Meditation, and zero ads for paid tiers
  if (entitlementService.isAdFree()) return null;
  if (activeTab === 'mala' || activeTab === 'meditation') return null;

  const L = (orText: string, hiText: string, enText: string) =>
    language === 'or' ? orText : language === 'hi' ? hiText : enText;

  return (
    <div className="print:hidden mt-4 mb-2 rounded-2xl border border-amber-500/25 bg-gradient-to-r from-[#0d152a]/90 via-[#111936]/90 to-[#0d152a]/90 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 shadow-lg">
      <div className="flex items-center gap-2 min-w-0">
        <span className="text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 text-slate-400 shrink-0">
          {L('ପ୍ରାୟୋଜିତ', 'विज्ञापन', 'AD')}
        </span>
        <span className="text-[11px] sm:text-xs text-slate-200 truncate flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          <span className="truncate">
            {L(
              'ଦିବ୍ୟଜ୍ୟୋତି PRO — ୧୦୦% ବିଜ୍ଞାପନ-ମୁକ୍ତ + ୨୭ ଆଡଭାନ୍ସ ବିଭାଗ + ସମ୍ପୂର୍ଣ୍ଣ A4 ଗ୍ରନ୍ଥ PDF (₹୪୧/ମାସ)',
              'दिव्यज्योति PRO — १००% विज्ञापन-मुक्त + २७ एडवांस विभाग + संपूर्ण A4 ग्रंथ PDF (₹४१/माह)',
              'DivyaJyoti PRO — 100% Ad-Free + 27 Astro Modules + Complete A4 Grantha PDF (₹41/mo)'
            )}
          </span>
        </span>
      </div>
      <button
        type="button"
        onClick={() => entitlementService.openModal({ tab: 'plans', focusSku: 'pro_annual' })}
        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-gradient-to-r from-cosmic-gold to-amber-400 text-cosmic-950 font-black text-[11px] shrink-0 cursor-pointer hover:brightness-105 transition-all"
      >
        <Crown className="w-3 h-3" />
        <span>{L('ବିଜ୍ଞାପନ ହଟାନ୍ତୁ', 'विज्ञापन हटाएँ', 'Remove Ads')}</span>
      </button>
    </div>
  );
};
