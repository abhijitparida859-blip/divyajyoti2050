import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useI18n } from '../../localization/i18n';
import { entitlementService } from '../../core/commerce/entitlementService';
import { Crown, Sparkles, CheckCircle2 } from 'lucide-react';

interface Props {
  open: boolean;
  onClose: () => void;
  contextLabel?: { or: string; hi: string; en: string };
  continueLabel?: { or: string; hi: string; en: string };
}

const AD_COUNTDOWN_SECONDS = 5;

/**
 * Polite Once-Per-Session Launch / Page Interstitial Preview (Web / Desktop Preview Fallback):
 * - On Android Play Store APK, Google AdMob App Open / Interstitial SDK renders natively via AndroidAdBridge.
 * - On Web / Dev preview, shows 1 respectful 5-second sponsored break per app session, then lets the user browse
 *   all data undisturbed until closing and reopening the app.
 */
export const LaunchSessionAdModal: React.FC<Props> = ({
  open,
  onClose,
  contextLabel,
  continueLabel,
}) => {
  const { language, formatNumber } = useI18n();
  const [secondsLeft, setSecondsLeft] = useState(AD_COUNTDOWN_SECONDS);

  useEffect(() => {
    if (!open) {
      setSecondsLeft(AD_COUNTDOWN_SECONDS);
      return;
    }
    setSecondsLeft(AD_COUNTDOWN_SECONDS);
  }, [open]);

  useEffect(() => {
    if (!open || secondsLeft <= 0) return;
    const t = window.setTimeout(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    return () => window.clearTimeout(t);
  }, [open, secondsLeft]);

  if (!open || typeof document === 'undefined') return null;

  const L = (orText: string, hiText: string, enText: string) =>
    language === 'or' ? orText : language === 'hi' ? hiText : enText;

  const canClose = secondsLeft <= 0;
  const progressPct = Math.round(((AD_COUNTDOWN_SECONDS - secondsLeft) / AD_COUNTDOWN_SECONDS) * 100);

  return createPortal(
    <div
      data-testid="launch-session-ad-modal"
      className="fixed inset-0 z-[10060] flex items-center justify-center p-4 bg-black/90 backdrop-blur-md"
    >
      <div className="w-full max-w-md rounded-3xl border border-amber-400/45 bg-gradient-to-b from-[#0f172a] via-[#070b18] to-[#040710] p-5 sm:p-6 shadow-[0_28px_80px_rgba(0,0,0,0.9)] space-y-4">
        {/* Top AD Badge + Countdown */}
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full bg-slate-800 border border-slate-600/80 text-amber-300">
            <Sparkles className="w-3 h-3" />
            <span>{L('ପ୍ରାୟୋଜିତ ବିଜ୍ଞାପନ', 'प्रायोजित विज्ञापन', 'Sponsored Ad')}</span>
          </span>

          <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-400/35 text-amber-200 tabular-nums">
            {canClose
              ? L('✓ ବନ୍ଦ କରିପାରିବେ', '✓ जारी रखने के लिए तैयार', '✓ Ready')
              : L(`${formatNumber(secondsLeft)} ସେକେଣ୍ଡ`, `${formatNumber(secondsLeft)} सेकंड`, `${secondsLeft}s`)}
          </span>
        </div>

        {/* Sponsored Preview Card */}
        <div className="rounded-2xl border border-amber-400/30 bg-gradient-to-br from-amber-500/10 via-indigo-950/60 to-purple-950/50 p-5 text-center space-y-3">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-cosmic-950 flex items-center justify-center shadow-lg">
            <Crown className="w-6 h-6" />
          </div>
          <h3 className="text-base sm:text-lg font-black text-amber-100 leading-snug">
            {L(
              'ଦିବ୍ୟଜ୍ୟୋତି — ସମ୍ପୂର୍ଣ୍ଣ ବୈଦିକ ପଞ୍ଜିକା ଓ ଜ୍ୟୋତିଷ ସହଚର',
              'दिव्यज्योति — संपूर्ण वैदिक पंचांग एवं ज्योतिष साथी',
              'DivyaJyoti — Complete Vedic Panchang & Jyotish Companion'
            )}
          </h3>
          <p className="text-xs text-slate-300 leading-relaxed">
            {contextLabel
              ? L(contextLabel.or, contextLabel.hi, contextLabel.en)
              : L(
                  'ଆପଣଙ୍କ ନିଶୁଳ୍କ ସେସନ୍ ପାଇଁ ଏହି ଛୋଟ ବିଜ୍ଞାପନ ପ୍ରଦର୍ଶିତ ହେଉଛି। ଏହା ପରେ ଆପଣ ସମ୍ପୂର୍ଣ୍ଣ ପାଞ୍ଜି, କୁଣ୍ଡଳୀ ଓ କ୍ୟାଲେଣ୍ଡର ବିନା ବାଧାରେ ଦେଖିପାରିବେ।',
                  'आपके निःशुल्क सत्र के लिए यह एक संक्षिप्त विज्ञापन दिखाया जा रहा है। इसके बाद आप बिना रुकावट पूरा पंचांग व सभी सेवाएँ देख सकते हैं।',
                  'One brief session sponsor preview supports free access to Daily Panjika. Once dismissed, explore all features uninterrupted until you close the app.'
                )}
          </p>

          {/* Progress bar */}
          <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-amber-400 to-emerald-400 transition-all duration-500"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* Primary Continue + Optional PRO Ad-Free */}
        <div className="flex flex-col gap-2">
          <button
            type="button"
            disabled={!canClose}
            onClick={onClose}
            className={`w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl font-black text-xs transition-all ${
              canClose
                ? 'bg-gradient-to-r from-emerald-400 to-teal-300 text-slate-950 shadow-lg hover:brightness-105 cursor-pointer'
                : 'bg-slate-800 text-slate-400 border border-slate-700 cursor-not-allowed'
            }`}
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>
              {canClose
                ? (continueLabel
                    ? L(continueLabel.or, continueLabel.hi, continueLabel.en)
                    : L('ପାଞ୍ଜି ଦେଖନ୍ତୁ', 'पंचांग देखें', 'Continue to Panjika'))
                : L(
                    `ଦୟାକରି ${formatNumber(secondsLeft)} ସେକେଣ୍ଡ ଅପେକ୍ଷା କରନ୍ତୁ...`,
                    `कृपया ${formatNumber(secondsLeft)} सेकंड प्रतीक्षा करें...`,
                    `Please wait ${secondsLeft}s...`
                  )}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              entitlementService.openModal({ tab: 'plans', focusSku: 'pro_annual' });
            }}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-amber-500/15 border border-amber-400/40 text-amber-200 font-bold text-xs hover:bg-amber-500/25 cursor-pointer"
          >
            <Crown className="w-3.5 h-3.5 text-amber-400" />
            <span>
              {L(
                'PRO ନିଅନ୍ତୁ — ୧୦୦% ବିଜ୍ଞାପନ-ମୁକ୍ତ (₹୪୯୯/ବର୍ଷ)',
                'PRO लें — १००% विज्ञापन-मुक्त (₹४९९/वर्ष)',
                'Go PRO — 100% Ad-Free Forever'
              )}
            </span>
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};
