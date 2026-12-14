import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useI18n } from '../../localization/i18n';
import { entitlementService } from '../../core/commerce/entitlementService';
import { showNativeRewardedAdAsync } from '../../core/commerce/adManager';
import { areAdsOff } from '../../core/commerce/freeForNow';
import { getPlanBySku } from '../../core/commerce/plans';
import { Play, Sparkles, CheckCircle2, X, Crown } from 'lucide-react';

interface Props {
  open: boolean;
  passKey: string;
  rewardTitle: string;
  onClose: () => void;
  onUnlocked: () => void;
  /**
   * 'pass_24h' (default): the ad opens this feature for 24 hours (a rewarded pass is stored).
   * 'one_item': the ad gives one item (e.g. 1 Status Studio photo); the caller grants it in onUnlocked,
   * so no 24-hour pass is stored and the text never mentions 24 hours.
   */
  rewardKind?: 'pass_24h' | 'one_item';
}

/**
 * Respectful Opt-In Rewarded Video Ad Unlock Modal:
 * - Inside Android Play Store APK -> invokes native AdMob Rewarded Ad (`window.DivyaJyotiAds.showRewardedAd`)
 * - On Web / Dev preview -> displays a transparent 5-second sponsor preview countdown so users/testers
 *   never hit a broken dead end, plus an instant "Go Ad-Free PRO" button.
 */
export const RewardedAdModal: React.FC<Props> = ({
  open,
  passKey,
  rewardTitle,
  onClose,
  onUnlocked,
  rewardKind = 'pass_24h',
}) => {
  const { language, formatNumber } = useI18n();
  const L = (orText: string, hiText: string, enText: string) =>
    language === 'or' ? orText : language === 'hi' ? hiText : enText;
  const isOneItem = rewardKind === 'one_item';
  const proPrice = `₹${formatNumber(getPlanBySku('pro_annual')?.priceInr ?? 0)}`;
  const grantReward = () => {
    if (!isOneItem) entitlementService.grantRewardedPass(passKey, 24);
  };

  const [phase, setPhase] = useState<'ready' | 'watching' | 'done' | 'error'>('ready');
  const [watchingNative, setWatchingNative] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(5);
  const [errMsg, setErrMsg] = useState('');

  useEffect(() => {
    if (!open) {
      setPhase('ready');
      setWatchingNative(false);
      setSecondsLeft(5);
      setErrMsg('');
    }
  }, [open]);

  useEffect(() => {
    if (!open || phase !== 'watching' || watchingNative) return;
    if (secondsLeft <= 0) {
      grantReward();
      setPhase('done');
      return;
    }
    const t = setTimeout(() => setSecondsLeft(s => s - 1), 1000);
    return () => clearTimeout(t);
  }, [open, phase, watchingNative, secondsLeft, passKey, isOneItem]);

  // Ads are switched off for now (freeForNow.ts): whatever the ad used to unlock simply opens.
  const adsOff = areAdsOff();
  useEffect(() => {
    if (!open || !adsOff) return;
    grantReward();
    onUnlocked();
    onClose();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, adsOff]);

  if (!open || adsOff || typeof document === 'undefined') return null;

  const startRewarded = async () => {
    setErrMsg('');
    const hasNative =
      typeof window !== 'undefined' &&
      Boolean(window.DivyaJyotiAds?.showRewardedAd || window.AndroidAdBridge?.showRewardedAd);

    if (hasNative) {
      setWatchingNative(true);
      setPhase('watching');
      const res = await showNativeRewardedAdAsync(passKey);
      setWatchingNative(false);
      if (res.rewarded) {
        grantReward();
        setPhase('done');
      } else {
        setPhase('error');
        setErrMsg(res.error || L('ବିଜ୍ଞାପନ ସମ୍ପୂର୍ଣ୍ଣ ହେଲା ନାହିଁ।', 'विज्ञापन पूर्ण नहीं हुआ।', 'Ad was not completed.'));
      }
      return;
    }

    // Web / Dev transparent sponsor preview countdown
    setWatchingNative(false);
    setSecondsLeft(5);
    setPhase('watching');
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      data-testid="rewarded-ad-modal"
      className="fixed inset-0 z-[110000] flex items-center justify-center p-4 bg-black/85 backdrop-blur-md"
      onClick={(e) => { if (e.target === e.currentTarget && phase !== 'watching') onClose(); }}
    >
      <div className="w-full max-w-md rounded-3xl border border-amber-400/40 bg-gradient-to-b from-[#0f172a] via-[#070b18] to-[#040710] p-5 sm:p-6 shadow-2xl space-y-4 text-center">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-400/35 text-amber-300">
            <Sparkles className="w-3 h-3" />
            {isOneItem
              ? L('ମାଗଣା • ୧ଟି ବିଜ୍ଞାପନ', 'मुफ़्त • १ विज्ञापन', 'Free • 1 ad')
              : L('ବିନା ମୂଲ୍ୟରେ ଅନଲକ୍ (୨୪ ଘଣ୍ଟା)', 'निःशुल्क अनलॉक (२४ घंटे)', 'Free 24-Hr Opt-In Unlock')}
          </span>
          {phase !== 'watching' && (
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <h3 className="text-base sm:text-lg font-extrabold text-amber-100 leading-snug">
          {rewardTitle}
        </h3>

        {phase === 'ready' && (
          <>
            <p className="text-xs text-slate-300 leading-relaxed">
              {isOneItem
                ? L(
                    'ଗୋଟିଏ ଛୋଟ ବିଜ୍ଞାପନ ଦେଖନ୍ତୁ, ବିନା ଛାପରେ ଏହାକୁ ପଠାନ୍ତୁ ବା ସେଭ୍ କରନ୍ତୁ — କିମ୍ବା PRO ନେଇ ସବୁଦିନ ପାଇଁ ବିଜ୍ଞାପନ-ମୁକ୍ତ ରୁହନ୍ତୁ।',
                    'एक छोटा विज्ञापन देखें और इसे बिना ठप्पे के भेजें या सेव करें — या PRO लेकर सदा विज्ञापन-मुक्त रहें।',
                    'Watch one short ad, then send or save this without the stamp — or go PRO for ad-free access.'
                  )
                : L(
                    'ଏକ ଛୋଟ ପ୍ରାୟୋଜିତ ବିଜ୍ଞାପନ ଦେଖି ୨୪ ଘଣ୍ଟା ପାଇଁ ଏହାକୁ ମାଗଣାରେ ଅନଲକ୍ କରନ୍ତୁ — କିମ୍ବା PRO ନେଇ ସବୁଦିନ ପାଇଁ ବିଜ୍ଞାପନ-ମୁକ୍ତ ରୁହନ୍ତୁ।',
                    'एक छोटा प्रायोजित विज्ञापन देखकर २४ घंटे के लिए इसे मुफ्त अनलॉक करें — या PRO लेकर सदा विज्ञापन-मुक्त रहें।',
                    'Watch one short sponsored preview to unlock this feature free for 24 hours — or go PRO for instant ad-free access.'
                  )}
            </p>
            <div className="flex flex-col gap-2 pt-1">
              <button
                type="button"
                onClick={startRewarded}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 text-slate-950 font-black text-xs shadow-lg hover:brightness-105 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-slate-950" />
                <span>{L('ଛୋଟ ବିଜ୍ଞାପନ ଦେଖି ଅନଲକ୍ କରନ୍ତୁ', 'विज्ञापन देखकर मुफ्त अनलॉक करें', 'Watch Short Ad & Unlock Free')}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  entitlementService.openModal({ tab: 'plans', focusSku: 'pro_annual' });
                }}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-amber-500/15 border border-amber-400/45 text-amber-200 font-bold text-xs hover:bg-amber-500/25 cursor-pointer"
              >
                <Crown className="w-3.5 h-3.5 text-amber-400" />
                <span>{L(`PRO ନିଅନ୍ତୁ (${proPrice}/ବର୍ଷ • ବିନା ବିଜ୍ଞାପନ)`, `PRO लें (${proPrice}/वर्ष • विज्ञापन-मुक्त)`, `Go Ad-Free PRO (${proPrice}/yr)`)}</span>
              </button>
            </div>
          </>
        )}

        {phase === 'watching' && (
          <div className="rounded-2xl border border-amber-400/30 bg-black/50 p-5 space-y-3">
            <div className="w-12 h-12 mx-auto rounded-full border-2 border-amber-400/60 bg-amber-500/15 flex items-center justify-center text-lg font-black text-amber-300">
              {formatNumber(secondsLeft)}
            </div>
            <p className="text-xs font-bold text-amber-200">
              {L('ଦିବ୍ୟଜ୍ୟୋତି ପ୍ରାୟୋଜିତ ପର୍ବ ଚାଲୁଅଛି…', 'दिव्यज्योति प्रायोजित पूर्वावलोकन चल रहा है…', 'Sponsored reward preview in progress…')}
            </p>
            <p className="text-[10.5px] text-slate-400">
              {L('ଜପ ମାଳା ଓ ଧ୍ୟାନ ସାଧନାରେ କେବେବି ବିଜ୍ଞାପନ ଦେଖାଯାଏ ନାହିଁ।', 'जप माला और ध्यान साधना में कभी विज्ञापन नहीं दिखाए जाते।', 'We never interrupt Japa Mala or Meditation with ads.')}
            </p>
          </div>
        )}

        {phase === 'done' && (
          <div className="space-y-3 py-1">
            <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto" />
            <p className="text-sm font-black text-emerald-300">
              {isOneItem
                ? L('ମିଳିଗଲା!', 'मिल गया!', 'Unlocked!')
                : L('୨୪ ଘଣ୍ଟା ପାଇଁ ଅନଲକ୍ ହୋଇଗଲା!', '२४ घंटे के लिए अनलॉक हो गया!', 'Unlocked Free for 24 Hours!')}
            </p>
            <button
              type="button"
              onClick={() => {
                onUnlocked();
                onClose();
              }}
              className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-cosmic-gold to-amber-400 text-cosmic-950 font-black text-xs cursor-pointer shadow-lg"
            >
              {L('ବର୍ତ୍ତମାନ ବ୍ୟବହାର କରନ୍ତୁ', 'अभी उपयोग करें', 'Continue Now')}
            </button>
          </div>
        )}

        {phase === 'error' && (
          <div className="space-y-3">
            <p className="text-xs text-rose-300 font-semibold">{errMsg}</p>
            <button
              type="button"
              onClick={startRewarded}
              className="px-4 py-2 rounded-xl bg-white/10 text-slate-100 text-xs font-bold cursor-pointer"
            >
              {L('ପୁନଃ ଚେଷ୍ଟା କରନ୍ତୁ', 'पुनः प्रयास करें', 'Try Again')}
            </button>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
};
