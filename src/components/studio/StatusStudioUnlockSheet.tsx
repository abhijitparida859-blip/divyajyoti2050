import React from 'react';
import { Crown, PlayCircle, Sparkles, Zap } from 'lucide-react';
import { useI18n } from '../../localization/i18n';
import {
  STATUS_PACK_POSTER_CREDITS,
  STATUS_PACK_VIDEO_CREDITS,
  STATUS_VIP_PLANS,
  vipTermOf,
  type CommercialPlan,
  formatPlanPrice,
  getPlanBySku,
  type PlanSku,
} from '../../core/commerce/plans';
import { areAdsOff } from '../../core/commerce/freeForNow';
import { BottomSheet } from '../ui/BottomSheet';

export type StatusUnlockReason = 'premium_design' | 'video' | 'personal' | 'occasion' | 'shop' | 'plans';

interface Props {
  open: boolean;
  mode: 'poster' | 'video';
  reason: StatusUnlockReason;
  /** SKU being bought right now ('none' when idle). */
  busySku: string;
  posterCredits: number;
  videoCredits: number;
  /** When the Shubh Pack ends (epoch ms), if one is running. */
  packUntil?: number | null;
  onClose: () => void;
  onWatchAd: () => void;
  /** Takes the shop design and the number off the card. */
  onWithoutShop: () => void;
  onBuy: (sku: PlanSku) => void;
  onOpenProPlans: () => void;
}

/**
 * Status Studio unlock choices: 1 ad = 1 free creation, the Shubh Pack, Status VIP for 3 or 6 months or a year,
 * and a line saying PRO already includes everything. Every amount and count comes from plans.ts.
 */
export const StatusStudioUnlockSheet: React.FC<Props> = ({
  open,
  mode,
  reason,
  busySku,
  posterCredits,
  videoCredits,
  packUntil = null,
  onClose,
  onWatchAd,
  onWithoutShop,
  onBuy,
  onOpenProPlans,
}) => {
  const { language, formatNumber } = useI18n();
  const L = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);
  const rupees = (sku: PlanSku) => {
    const plan = getPlanBySku(sku);
    return plan ? formatNumber(formatPlanPrice(plan)) : '';
  };
  // What a longer plan saves against buying the 3-month one again and again
  const vipSaving = (plan: CommercialPlan): number => {
    const base = STATUS_VIP_PLANS[0];
    if (plan.sku === base.sku) return 0;
    return Math.round((plan.durationDays ?? 0) / (base.durationDays ?? 1)) * base.priceInr - plan.priceInr;
  };
  const nPosters = formatNumber(STATUS_PACK_POSTER_CREDITS);
  const nVideos = formatNumber(STATUS_PACK_VIDEO_CREDITS);
  const isVideo = mode === 'video';
  const shop = reason === 'shop';
  const busy = busySku !== 'none';

  const subtitle =
    shop
      ? L('ଦୋକାନର ଡିଜାଇନ୍ ଓ ଫୋନ୍ ନମ୍ବର VIP ବା PRO ରେ ଛପେ।', 'दुकान वाला डिज़ाइन और फ़ोन नंबर VIP या PRO में छपता है।', 'The shop design and a phone number come with VIP or PRO.')
      : reason === 'premium_design'
      ? L('ଏହା ପ୍ରିମିୟମ୍ ଡିଜାଇନ୍।', 'यह प्रीमियम डिज़ाइन है।', 'This is a premium design.')
      : reason === 'video'
      ? L('ସଙ୍ଗୀତ ସହ ଚାଲୁଥିବା ଶୁଭେଚ୍ଛା ଭିଡିଓ।', 'संगीत के साथ चलता शुभकामना वीडियो।', 'A moving greeting video with music.')
      : reason === 'personal'
      ? L('ଆପଣଙ୍କ ନାମ ଓ ଫଟୋ ସହ ପୋଷ୍ଟର।', 'आपके नाम और फ़ोटो वाला पोस्टर।', 'A poster with your name and photo.')
      : reason === 'occasion'
      ? L('ଜନ୍ମଦିନ, ବାର୍ଷିକୀ, ପର୍ବ ଓ ଅନ୍ୟ ଶୁଭେଚ୍ଛା।', 'जन्मदिन, सालगिरह, पर्व और दूसरी शुभकामनाएँ।', 'Birthday, anniversary, festival and other greetings.')
      : L('ଆଜିର ପଞ୍ଚାଙ୍ଗ ପୋଷ୍ଟର ସବୁବେଳେ ମାଗଣା।', 'आज का पंचांग पोस्टर हमेशा मुफ़्त है।', "Today's Panchang poster is always free.");

  const haveLine =
    posterCredits > 0 || videoCredits > 0
      ? L(
          `ଆପଣଙ୍କ ପାଖରେ: ${formatNumber(posterCredits)} ଫଟୋ • ${formatNumber(videoCredits)} ଭିଡିଓ`,
          `आपके पास: ${formatNumber(posterCredits)} फ़ोटो • ${formatNumber(videoCredits)} वीडियो`,
          `You have: ${posterCredits} photos • ${videoCredits} videos`
        )
      : '';
  const packUntilText = packUntil
    ? formatNumber(new Date(packUntil).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' }))
    : '';

  const optionBase =
    'w-full min-h-[4rem] text-left rounded-2xl border p-3 flex items-center gap-3 cursor-pointer transition-colors active:scale-[0.99] disabled:opacity-60';

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      testId="status-unlock-sheet"
      title={L('ବିନା ଛାପରେ ପାଆନ୍ତୁ', 'बिना ठप्पे के पाएँ', 'Get it without the stamp')}
      closeLabel={L('ବନ୍ଦ କରନ୍ତୁ', 'बंद करें', 'Close')}
    >
      <div className="space-y-3">
        <p className="text-[0.9375rem] text-dj-muted leading-relaxed">
          {subtitle}{' '}
          {L(
            'ସେୟାର୍ ଓ ସେଭ୍ ପାଇଁ ଗୋଟିଏ ବାଛନ୍ତୁ:',
            'शेयर और सेव करने के लिए एक चुनें:',
            'Pick one to share and save:'
          )}
        </p>
        {haveLine && (
          <p data-testid="status-unlock-have-line" className="text-sm font-semibold text-dj-good">
            {haveLine}
            {packUntilText && (
              <span data-testid="status-unlock-pack-until" className="block font-medium text-dj-muted">
                {L(`ଶୁଭ ପ୍ୟାକ୍ ${packUntilText} ପର୍ଯ୍ୟନ୍ତ`, `शुभ पैक ${packUntilText} तक`, `Shubh Pack until ${packUntilText}`)}
              </span>
            )}
          </p>
        )}

        {shop ? (
          <button type="button" data-testid="status-unlock-no-shop" disabled={busy} onClick={onWithoutShop} className={`${optionBase} border-dj-line bg-dj-surface hover:bg-dj-surface-2`}>
            <span className="text-[0.9375rem] font-semibold text-dj-text">{L('ନମ୍ବର ଓ ଦୋକାନ ଡିଜାଇନ୍ ବିନା ପଠାନ୍ତୁ', 'बिना नंबर और दुकान डिज़ाइन के भेजें', 'Send it without the number and shop design')}</span>
          </button>
        ) : (
          <>
            <button
              type="button"
              data-testid="status-unlock-ad-btn"
              disabled={busy}
              onClick={onWatchAd}
              className={`${optionBase} border-dj-line bg-dj-surface hover:bg-dj-surface-2`}
            >
              <span className="w-11 h-11 rounded-xl bg-dj-good/15 text-dj-good flex items-center justify-center shrink-0">
                <PlayCircle className="w-6 h-6" />
              </span>
              <span className="flex-1 min-w-0">
                <span className="block text-[0.9375rem] font-semibold text-dj-text">
                  {L('୧ଟି ବିଜ୍ଞାପନ ଦେଖନ୍ତୁ', '१ विज्ञापन देखें', 'Watch 1 ad')}
                </span>
                <span className="block text-sm text-dj-muted">
                  {isVideo
                    ? L('୧ଟି ଭିଡିଓ ମାଗଣା', '१ वीडियो मुफ़्त', '1 video free')
                    : L('୧ଟି ଫଟୋ ମାଗଣା', '१ फ़ोटो मुफ़्त', '1 photo free')}
                </span>
              </span>
              <span className="shrink-0 text-sm font-bold text-dj-good">{L('ମାଗଣା', 'मुफ़्त', 'Free')}</span>
            </button>

            <button
              type="button"
              data-testid="status-unlock-pack-btn"
              disabled={busy}
              onClick={() => onBuy('status_pack_21')}
              className={`${optionBase} border-dj-line bg-dj-surface hover:bg-dj-surface-2`}
            >
              <span className="w-11 h-11 rounded-xl bg-dj-info/15 text-dj-info flex items-center justify-center shrink-0">
                <Zap className="w-6 h-6" />
              </span>
              <span className="flex-1 min-w-0">
                <span className="block text-[0.9375rem] font-semibold text-dj-text">
                  {L('ଶୁଭ ପ୍ୟାକ୍', 'शुभ पैक', 'Shubh Pack')}
                </span>
                <span className="block text-sm text-dj-muted">
                  {L(
                    `${nPosters} ଫଟୋ + ${nVideos} ଭିଡିଓ • ୩ ମାସ`,
                    `${nPosters} फ़ोटो + ${nVideos} वीडियो • ३ महीने`,
                    `${nPosters} photos + ${nVideos} videos • 3 months`
                  )}
                </span>
              </span>
              <span className="shrink-0 min-w-[3.5rem] text-center px-3 py-2 rounded-xl bg-dj-surface-2 text-[0.9375rem] font-bold text-dj-text">
                {busySku === 'status_pack_21' ? '…' : rupees('status_pack_21')}
              </span>
            </button>
          </>
        )}

        {/* Greetings VIP: one pass, three lengths; a tap on a length buys it */}
        <section
          data-testid="status-unlock-vip"
          aria-label={L('ଶୁଭ ବାର୍ତ୍ତା VIP', 'शुभ संदेश VIP', 'Greetings VIP')}
          className="rounded-2xl border-2 border-dj-accent bg-dj-accent/10 p-3 space-y-3 dj-gloss"
        >
          <div className="flex items-center gap-3">
            <span className="w-11 h-11 rounded-xl bg-dj-accent/20 text-dj-accent flex items-center justify-center shrink-0">
              <Crown className="w-6 h-6" />
            </span>
            <span className="flex-1 min-w-0">
              <span className="block text-[0.9375rem] font-semibold text-dj-text">
                {L('ଶୁଭ ବାର୍ତ୍ତା VIP • ଅସୀମିତ', 'शुभ संदेश VIP • असीमित', 'Greetings VIP • unlimited')}
              </span>
              <span className="block text-sm text-dj-muted">
                {L(
                  'ଯେତେ ଇଚ୍ଛା ଫଟୋ ଓ ଭିଡିଓ, ସବୁ ଡିଜାଇନ୍, ଦୋକାନ ନାମ ଓ ନମ୍ବର',
                  'जितने चाहें फ़ोटो व वीडियो, सारे डिज़ाइन, दुकान का नाम-नंबर',
                  'As many photos and videos as you like, every design, your shop name and number'
                )}
              </span>
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {STATUS_VIP_PLANS.map((plan) => {
              const saved = vipSaving(plan);
              return (
                <button
                  key={plan.sku}
                  type="button"
                  data-testid={`status-unlock-vip-${plan.sku}`}
                  disabled={busy}
                  onClick={() => onBuy(plan.sku)}
                  className={`min-h-[4.5rem] min-w-0 rounded-xl border px-1 py-2 flex flex-col items-center justify-center text-center cursor-pointer active:scale-95 disabled:opacity-60 ${
                    plan.highlight ? 'border-dj-accent bg-dj-accent text-dj-on-accent' : 'border-dj-line bg-dj-surface text-dj-text'
                  }`}
                >
                  <span className="text-sm font-semibold">{vipTermOf(plan.sku)?.[language]}</span>
                  <span className="text-lg font-bold leading-tight">{busySku === plan.sku ? '…' : rupees(plan.sku)}</span>
                  {saved > 0 && (
                    <span className={`text-[0.75rem] font-semibold ${plan.highlight ? '' : 'text-dj-good'}`}>
                      {L(`₹${formatNumber(saved)} ସଞ୍ଚୟ`, `₹${formatNumber(saved)} बचत`, `Save ₹${saved}`)}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </section>

        {/* Say before buying exactly where ads stop */}
        {!areAdsOff() && (
          <p data-testid="status-unlock-ads-note" className="rounded-xl bg-dj-surface-2 px-3 py-2 text-sm text-dj-text">
            {L(
              'ଶୁଭ ପ୍ୟାକ୍ କିମ୍ବା VIP ଚାଲୁ ଥିବା ପର୍ଯ୍ୟନ୍ତ କେବଳ ପାଞ୍ଜି ପେଜ୍‌ରେ ବିଜ୍ଞାପନ ଦେଖାଯିବ ନାହିଁ। ଅନ୍ୟ ପେଜ୍‌ରେ ଦେଖାଯିବ।',
              'शुभ पैक या VIP जब तक चालू है, सिर्फ़ पंचांग पेज पर विज्ञापन नहीं दिखेंगे। दूसरे पेज पर दिखेंगे।',
              'While the Shubh Pack or VIP runs, only the Panchang page has no ads. Other pages still show them.'
            )}
          </p>
        )}

        <button
          type="button"
          data-testid="status-unlock-pro-btn"
          onClick={onOpenProPlans}
          className="w-full min-h-[2.75rem] rounded-xl px-3 py-2 flex items-center justify-center gap-2 text-sm text-dj-muted hover:text-dj-text cursor-pointer"
        >
          <Sparkles className="w-4 h-4 text-dj-accent shrink-0" />
          <span>
            {L(
              `ଦିବ୍ୟଜ୍ୟୋତି PRO (${rupees('pro_12m_999')}/ବର୍ଷ) ରେ ଏସବୁ ଆଗରୁ ଅଛି`,
              `दिव्यज्योति PRO (${rupees('pro_12m_999')}/साल) में यह सब पहले से शामिल`,
              `DivyaJyoti PRO (${rupees('pro_12m_999')}/year) already includes all of this`
            )}
          </span>
        </button>

        <p className="text-[0.75rem] text-dj-muted text-center">
          {L(
            'ସୁରକ୍ଷିତ ପେମେଣ୍ଟ • ତୁରନ୍ତ ଖୋଲେ',
            'सुरक्षित भुगतान • तुरंत चालू',
            'Secure payment • unlocks instantly'
          )}
        </p>
      </div>
    </BottomSheet>
  );
};
