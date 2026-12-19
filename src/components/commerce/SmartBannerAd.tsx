import React from 'react';
import { useI18n } from '../../localization/i18n';
import { useCommerce } from '../../core/commerce/useCommerce';
import { entitlementService } from '../../core/commerce/entitlementService';
import { Crown, Sparkles } from 'lucide-react';
import { PLANNER_ALL_FREE } from '../../core/commerce/plannerFreePreview';
import { isStripAdPlace, type PanjikaStripAdPlace } from '../../core/commerce/panjikaAds';

interface Props {
  activeTab: string;
  /** The Panchang page places the strip itself, only where panjikaAds.ts allows it. */
  place?: PanjikaStripAdPlace;
}

/**
 * Polite Non-Intrusive Bottom Strip for Free Users ONLY.
 * Strictly hidden for PRO / Acharya users AND never rendered on sacred Japa Mala or Calm Meditation tabs.
 */
export const SmartBannerAd: React.FC<Props> = ({ activeTab, place }) => {
  const { language } = useI18n();
  useCommerce(); // reactive subscription to tier updates

  // Golden Rule from approved blueprint: zero ads during Japa / Meditation, and zero ads for paid tiers
  if (entitlementService.isAdFree()) return null;
  if (activeTab === 'mala' || activeTab === 'meditation') return null;
  if (!isStripAdPlace(activeTab, place)) return null;
  if (activeTab === 'panjika' && entitlementService.isPanjikaAdFree()) return null;
  // Planner free preview: no ad strip on the Planner page while PLANNER_ALL_FREE is on.
  if (activeTab === 'todo' && PLANNER_ALL_FREE) return null;

  const L = (orText: string, hiText: string, enText: string) =>
    language === 'or' ? orText : language === 'hi' ? hiText : enText;

  return (
    <div
      data-testid="smart-banner-ad"
      data-ad-place={place}
      // relative z-10: pages with a fixed sky background (Panchang, Calendar) paint it at z-0,
      // which would otherwise hide this strip and leave an empty dark gap above the footer.
      className={`print:hidden relative z-10 ${place ? 'mt-4 mb-6' : 'mt-3 mb-1'} rounded-2xl border border-dj-line bg-dj-surface text-dj-text px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2`}
    >
      <div className="flex items-center gap-2 min-w-0 flex-1">
        <span className="text-[0.6875rem] font-semibold px-1.5 py-0.5 rounded border border-dj-line bg-dj-surface-2 text-dj-muted shrink-0">
          {L('ପ୍ରାୟୋଜିତ', 'विज्ञापन', 'AD')}
        </span>
        <span className="text-xs sm:text-sm text-dj-text min-w-0 flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-dj-accent shrink-0" aria-hidden="true" />
          <span className="line-clamp-2">
            {L(
              'ବିଜ୍ଞାପନ ବିନା ସବୁ ସୁବିଧା — ଦିବ୍ୟଜ୍ୟୋତି PRO',
              'बिना विज्ञापन, सारी सुविधाएँ — दिव्यज्योति PRO',
              'No ads, every feature — DivyaJyoti PRO'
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
