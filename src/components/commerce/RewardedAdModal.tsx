import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { CheckCircle2, Crown, Play, X } from 'lucide-react';
import { useI18n } from '../../localization/i18n';
import { entitlementService } from '../../core/commerce/entitlementService';
import { showNativeRewardedAdAsync } from '../../core/commerce/adManager';
import { areAdsOff } from '../../core/commerce/freeForNow';
import { getPlanBySku } from '../../core/commerce/plans';
import { useBackToClose } from '../../core/ui/useBackToClose';

interface Props {
  open: boolean;
  passKey: string;
  rewardTitle: string;
  onClose: () => void;
  onUnlocked: () => void;
  /**
   * 'pass_24h' (default): the ad opens this tool for 24 hours.
   * 'one_pdf': the ad opens this one sheet: saving, sending and printing it for a day.
   * 'one_card': the same for one wedding photo card.
   * 'one_item': the ad gives one item (one photo, one card); the caller grants it in onUnlocked, no pass is kept.
   */
  rewardKind?: 'pass_24h' | 'one_pdf' | 'one_card' | 'one_item';
}

/**
 * An ad the user chooses. In the Android app it is Google's rewarded ad; a browser has none, so the app says
 * that openly and counts five seconds instead of showing a dead button.
 */
export const RewardedAdModal: React.FC<Props> = ({ open, passKey, rewardTitle, onClose, onUnlocked, rewardKind = 'pass_24h' }) => {
  const { language, formatNumber } = useI18n();
  const L = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);
  const proPrice = `₹${formatNumber(getPlanBySku('pro_12m_999')?.priceInr ?? 0)}`;
  const grantReward = () => {
    if (rewardKind !== 'one_item') entitlementService.grantRewardedPass(passKey, 24);
  };

  const [phase, setPhase] = useState<'ready' | 'watching' | 'done' | 'error'>('ready');
  const [watchingNative, setWatchingNative] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(5);
  const openNow = useRef(open);
  openNow.current = open;

  useEffect(() => {
    if (open) return;
    setPhase('ready');
    setWatchingNative(false);
    setSecondsLeft(5);
  }, [open]);

  useEffect(() => {
    if (!open || phase !== 'watching' || watchingNative) return;
    if (secondsLeft <= 0) {
      grantReward();
      setPhase('done');
      return;
    }
    const t = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, phase, watchingNative, secondsLeft, passKey, rewardKind]);

  // Ads are switched off for now (freeForNow.ts): whatever the ad used to unlock simply opens.
  const adsOff = areAdsOff();
  useEffect(() => {
    if (!open || !adsOff) return;
    grantReward();
    onUnlocked();
    onClose();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, adsOff]);

  /** Closed in any way: an ad that was seen to its end always gives its thing. */
  const leave = () => {
    if (phase === 'done') onUnlocked();
    onClose();
  };
  useBackToClose(open && !adsOff, 'djAdWindow', leave);

  if (!open || adsOff || typeof document === 'undefined') return null;

  const start = async () => {
    const hasNative = Boolean(window.DivyaJyotiAds?.showRewardedAd || window.AndroidAdBridge?.showRewardedAd);
    setWatchingNative(hasNative);
    setSecondsLeft(5);
    setPhase('watching');
    if (!hasNative) return;
    const res = await showNativeRewardedAdAsync(passKey);
    setWatchingNative(false);
    if (res.rewarded) grantReward();
    if (!openNow.current) {
      if (res.rewarded) onUnlocked();
      return;
    }
    setPhase(res.rewarded ? 'done' : 'error');
  };

  const what = {
    pass_24h: L(
      'ଗୋଟିଏ ଛୋଟ ବିଜ୍ଞାପନ ଦେଖନ୍ତୁ, ଏହି ଟୁଲ୍ ୨୪ ଘଣ୍ଟା ପାଇଁ ଖୋଲିଯିବ।',
      'एक छोटा विज्ञापन देखें, यह टूल २४ घंटे के लिए खुल जाएगा।',
      'Watch one short ad and this tool stays open for 24 hours.'
    ),
    one_pdf: L(
      'ଗୋଟିଏ ଛୋଟ ବିଜ୍ଞାପନ ଦେଖନ୍ତୁ। ଏହି ଗୋଟିଏ PDF ୨୪ ଘଣ୍ଟା ଯାଏ ସେଭ୍ କରନ୍ତୁ, ପଠାନ୍ତୁ ଓ ଛାପନ୍ତୁ।',
      'एक छोटा विज्ञापन देखें। इसी एक PDF को २४ घंटे तक सेव करें, भेजें और छापें।',
      'Watch one short ad. Then save, send and print this one PDF for 24 hours.'
    ),
    one_card: L(
      'ଗୋଟିଏ ଛୋଟ ବିଜ୍ଞାପନ ଦେଖନ୍ତୁ। ଏହି ଗୋଟିଏ କାର୍ଡ ୨୪ ଘଣ୍ଟା ଯାଏ ପଠାନ୍ତୁ ଓ ସେଭ୍ କରନ୍ତୁ।',
      'एक छोटा विज्ञापन देखें। इसी एक कार्ड को २४ घंटे तक भेजें और सेव करें।',
      'Watch one short ad. Then send and save this one card for 24 hours.'
    ),
    one_item: L(
      'ଗୋଟିଏ ଛୋଟ ବିଜ୍ଞାପନ ଦେଖନ୍ତୁ, ତାପରେ ଏହାକୁ ପଠାନ୍ତୁ ବା ସେଭ୍ କରନ୍ତୁ।',
      'एक छोटा विज्ञापन देखें, फिर इसे भेजें या सेव करें।',
      'Watch one short ad, then send or save this.'
    ),
  }[rewardKind];
  const main = 'flex min-h-[3rem] w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-dj-accent px-4 text-base font-semibold text-dj-on-accent';

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={rewardTitle}
      data-testid="rewarded-ad-modal"
      className="fixed inset-0 z-[110000] flex items-center justify-center bg-black/75 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget && phase !== 'watching') leave();
      }}
    >
      <div className="w-full max-w-md space-y-4 rounded-3xl border border-dj-line bg-dj-surface p-5 text-center text-dj-text shadow-2xl">
        <div className="flex items-start justify-between gap-2">
          <h3 className="min-w-0 flex-1 pt-2 text-left text-lg font-semibold leading-snug">{rewardTitle}</h3>
          {phase !== 'watching' && (
            <button
              type="button"
              onClick={leave}
              aria-label={L('ବନ୍ଦ', 'बंद करें', 'Close')}
              className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-dj-surface-2 text-dj-muted"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          )}
        </div>

        {phase === 'ready' && (
          <>
            <p className="text-left text-sm leading-relaxed text-dj-muted">{what}</p>
            <button type="button" data-testid="rewarded-ad-start" onClick={() => void start()} className={main}>
              <Play className="h-5 w-5 fill-current" aria-hidden="true" />
              {L('ବିଜ୍ଞାପନ ଦେଖନ୍ତୁ', 'विज्ञापन देखें', 'Watch the ad')}
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                entitlementService.openModal({ tab: 'plans', focusSku: 'pro_12m_999' });
              }}
              className="flex min-h-[3rem] w-full cursor-pointer items-center justify-center gap-2 rounded-2xl border border-dj-line bg-dj-surface-2 px-4 text-sm font-semibold"
            >
              <Crown className="h-4 w-4 shrink-0 text-dj-accent" aria-hidden="true" />
              {L(`PRO ନିଅନ୍ତୁ, ବିଜ୍ଞାପନ ବିନା (ବର୍ଷକୁ ${proPrice})`, `PRO लें, बिना विज्ञापन (साल का ${proPrice})`, `Get PRO, no ads (${proPrice} a year)`)}
            </button>
          </>
        )}

        {phase === 'watching' && (
          <div className="space-y-3 rounded-2xl bg-dj-surface-2 p-5" aria-live="polite">
            {!watchingNative && (
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border-2 border-dj-accent text-xl font-semibold">{formatNumber(secondsLeft)}</div>
            )}
            <p className="text-sm text-dj-muted">
              {watchingNative
                ? L('ବିଜ୍ଞାପନ ଖୋଲୁଛି…', 'विज्ञापन खुल रहा है…', 'Opening the ad…')
                : L('ବ୍ରାଉଜରରେ ବିଜ୍ଞାପନ ଚାଲେ ନାହିଁ। ଟିକିଏ ଅପେକ୍ଷା କରନ୍ତୁ।', 'ब्राउज़र में विज्ञापन नहीं चलता। ज़रा रुकिए।', 'No ads run in a browser. Just a moment.')}
            </p>
          </div>
        )}

        {phase === 'done' && (
          <div className="space-y-4">
            <CheckCircle2 className="mx-auto h-12 w-12 text-dj-good" aria-hidden="true" />
            <p className="text-base font-semibold">{L('ଖୋଲିଗଲା!', 'खुल गया!', 'It is open!')}</p>
            <button
              type="button"
              data-testid="rewarded-ad-continue"
              onClick={leave}
              className={main}
            >
              {L('ଆଗକୁ', 'आगे बढ़ें', 'Continue')}
            </button>
          </div>
        )}

        {phase === 'error' && (
          <div className="space-y-4">
            <p className="text-sm text-dj-bad">
              {L(
                'ବିଜ୍ଞାପନ ପୂରା ହେଲା ନାହିଁ ବା ଏବେ ମିଳିଲା ନାହିଁ। ଇଣ୍ଟରନେଟ୍ ଦେଖି ପୁଣି ଚେଷ୍ଟା କରନ୍ତୁ।',
                'विज्ञापन पूरा नहीं हुआ या अभी मिला नहीं। इंटरनेट देखकर फिर कोशिश करें।',
                'The ad did not finish, or there is none right now. Check the internet and try again.'
              )}
            </p>
            <button type="button" onClick={() => void start()} className={main}>
              {L('ପୁଣି ଚେଷ୍ଟା', 'फिर कोशिश करें', 'Try again')}
            </button>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
};
