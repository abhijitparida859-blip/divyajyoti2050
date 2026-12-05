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
    <div
      data-testid="smart-banner-ad"
      className="print:hidden mt-4 mb-2 rounded-2xl border border-dj-line bg-dj-surface text-dj-text px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2"
    >
      <div className="flex items-center gap-2 min-w-0 flex-1">
        <span className="text-[0.6875rem] font-semibold px-1.5 py-0.5 rounded border border-dj-line bg-dj-surface-2 text-dj-muted shrink-0">
          {L('ପ୍ରାୟୋଜିତ', 'विज्ञापन', 'AD')}
        </span>
        <span className="text-xs sm:text-sm text-dj-text min-w-0 flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-dj-accent shrink-0" aria-hidden="true" />
          <span className="line-clamp-2">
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
        className="inline-flex min-h-[2.75rem] items-center gap-1.5 px-3.5 rounded-xl bg-dj-accent text-dj-on-accent font-semibold text-sm shrink-0 cursor-pointer hover:brightness-105 transition-all"
      >
        <Crown className="w-4 h-4" aria-hidden="true" />
        <span>{L('ବିଜ୍ଞାପନ ହଟାନ୍ତୁ', 'विज्ञापन हटाएँ', 'Remove Ads')}</span>
      </button>
    </div>
  );
};
