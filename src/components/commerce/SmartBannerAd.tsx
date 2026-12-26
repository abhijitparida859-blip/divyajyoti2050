import React from 'react';
import { Crown, Sparkles } from 'lucide-react';
import { useI18n } from '../../localization/i18n';
import { useCommerce } from '../../core/commerce/useCommerce';
import { entitlementService } from '../../core/commerce/entitlementService';
import { isAdPlace, type AdPage, type AdPlace } from '../../core/commerce/adPlaces';

/** The quiet ad strip. It stands only at a place named in adPlaces.ts, and never for who paid for this page. */
export const SmartBannerAd: React.FC<{ page: AdPage; place: AdPlace }> = ({ page, place }) => {
  const { language } = useI18n();
  useCommerce(); // drawn again after a purchase
  if (!isAdPlace(page, place) || entitlementService.isPageAdFree(page)) return null;

  const L = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);
  return (
    <div
      data-testid="smart-banner-ad"
      data-ad-place={place}
      // relative z-10: a page with a fixed sky background paints it at z-0, which would hide this strip.
      className="print:hidden relative z-10 mt-4 mb-6 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-dj-line bg-dj-surface px-3.5 py-2.5 text-dj-text"
    >
      <div className="flex min-w-0 flex-1 items-center gap-2">
        <span className="shrink-0 rounded border border-dj-line bg-dj-surface-2 px-1.5 py-0.5 text-[0.6875rem] font-semibold text-dj-muted">
          {L('ବିଜ୍ଞାପନ', 'विज्ञापन', 'AD')}
        </span>
        <span className="flex min-w-0 items-center gap-1.5 text-sm">
          <Sparkles className="h-4 w-4 shrink-0 text-dj-accent" aria-hidden="true" />
          <span>{L('ଦିବ୍ୟଜ୍ୟୋତି PRO: ପୂରା ଆପ୍ ବିନା ବିଜ୍ଞାପନ', 'दिव्यज्योति PRO: पूरा ऐप बिना विज्ञापन', 'DivyaJyoti PRO: the whole app without ads')}</span>
        </span>
      </div>
      <button
        type="button"
        onClick={() => entitlementService.openModal({ tab: 'plans', focusSku: 'pro_12m_999' })}
        className="inline-flex min-h-[2.75rem] shrink-0 cursor-pointer items-center gap-1.5 rounded-xl bg-dj-accent px-3.5 text-sm font-semibold text-dj-on-accent"
      >
        <Crown className="h-4 w-4" aria-hidden="true" />
        {L('ବିଜ୍ଞାପନ ହଟାନ୍ତୁ', 'विज्ञापन हटाएँ', 'Remove ads')}
      </button>
    </div>
  );
};
