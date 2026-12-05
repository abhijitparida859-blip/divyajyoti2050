import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useI18n } from '../../localization/i18n';
import { entitlementService } from '../../core/commerce/entitlementService';
import { PlanSku } from '../../core/commerce/plans';
import { PlayCircle, Sparkles, Zap, Crown, X, ShieldCheck, Film, Image as ImageIcon } from 'lucide-react';

interface Props {
  open: boolean;
  mode: 'poster' | 'video';
  onClose: () => void;
  onChooseWatchAd: (mode: 'poster' | 'video') => void;
  onUnlockedViaPurchase: (sku: PlanSku) => void;
}

/**
 * Format-Aware 3-Option Smart Unlock Gate:
 *   - For 9:16 Luxury Video:
 *       1. Watch 1 Short Ad -> +1 Free 9:16 Video
 *       2. ₹5 Pack          -> 10 Luxury 9:16 Videos (30 Copyright-Free Songs!)
 *       3. ₹501 / Year VIP  -> 365 Days Unlimited 9:16 Videos & Posters
 *   - For HD Poster:
 *       1. Watch 1 Short Ad -> +1 Free HD Poster
 *       2. ₹2 Pack          -> 10 HD Posters
 *       3. ₹101 / Year VIP  -> 365 Days Unlimited HD Posters
 */
export const RoyalPosterAccessGateModal: React.FC<Props> = ({
  open,
  mode,
  onClose,
  onChooseWatchAd,
  onUnlockedViaPurchase,
}) => {
  const { language, formatNumber } = useI18n();
  const L = (orText: string, hiText: string, enText: string) =>
    language === 'or' ? orText : language === 'hi' ? hiText : enText;

  const [busySku, setBusySku] = useState<string>('none');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open || typeof window === 'undefined' || typeof document === 'undefined') return;
    setErrorMsg(null);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && busySku === 'none') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, busySku, onClose]);

  if (!open || typeof document === 'undefined') return null;

  const isVideo = mode === 'video';
  const pack10Sku: PlanSku = isVideo ? 'video_pack_10_rs5' : 'poster_pack_10_rs2';
  const annualSku: PlanSku = isVideo ? 'royal_video_annual_501' : 'festival_poster_annual';

  const handleBuy = async (sku: PlanSku) => {
    setBusySku(sku);
    setErrorMsg(null);
    try {
      const res = await entitlementService.purchasePlan(sku);
      if (res.success) {
        onUnlockedViaPurchase(sku);
        onClose();
      } else {
        setErrorMsg(
          L(
            'ପେମେଣ୍ଟ ସମ୍ପୂର୍ଣ୍ଣ ହୋଇପାରିଲା ନାହିଁ। ଦୟାକରି ପୁଣି ଚେଷ୍ଟା କରନ୍ତୁ କିମ୍ବା ବିଜ୍ଞାପନ ଦେଖନ୍ତୁ।',
            'भुगतान पूर्ण नहीं हो सका। कृपया पुनः प्रयास करें या विज्ञापन देखें।',
            'Payment could not be completed. Please retry or watch a short ad.'
          )
        );
      }
    } catch {
      setErrorMsg(
        L(
          'ସର୍ଭର ତ୍ରୁଟି ହେତୁ ଅନଲକ୍ ବିଫଳ ହେଲା।',
          'सर्वर त्रुटि के कारण अनलॉक विफल रहा।',
          'Could not verify purchase. Please try again.'
        )
      );
    } finally {
      setBusySku('none');
    }
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      data-testid="poster-access-gate-modal"
      className="fixed inset-0 z-[105000] flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-sm overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget && busySku === 'none') onClose();
      }}
    >
      <div className="w-full max-w-lg rounded-3xl border border-amber-400/45 bg-gradient-to-b from-[#111834] via-[#090d1f] to-[#050712] p-4 sm:p-6 shadow-2xl space-y-4 my-auto">
        {/* Header */}
        <div className="flex items-start justify-between gap-2">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-400/40 text-amber-300">
              {isVideo ? <Film className="w-3 h-3" /> : <ImageIcon className="w-3 h-3" />}
              {isVideo
                ? L('9:16 ଶୁଭେଚ୍ଛା ଭିଡିଓ ଷ୍ଟୁଡିଓ (୩୦ ସଙ୍ଗୀତ)', 'शाही 9:16 वीडियो स्टूडियो (३० संगीत)', 'Luxury 9:16 Video Studio (30 Tracks)')
                : L('HD ଶୁଭେଚ୍ଛା ପୋଷ୍ଟର ଷ୍ଟୁଡିଓ', 'HD शुभकामना पोस्टर स्टूडियो', 'HD Greeting Poster Studio')}
            </span>
            <h3 className="text-base sm:text-lg font-black text-white leading-snug">
              {isVideo
                ? L(
                    '9:16 ଭିଡିଓ ତିଆରି ପାଇଁ ବିକଳ୍ପ ବାଛନ୍ତୁ',
                    'शाही 9:16 वीडियो बनाने का विकल्प चुनें',
                    'Unlock Royal 9:16 Video Creation'
                  )
                : L(
                    'HD ପୋଷ୍ଟର ତିଆରି ପାଇଁ ବିକଳ୍ପ ବାଛନ୍ତୁ',
                    'HD पोस्टर बनाने का विकल्प चुनें',
                    'Unlock Watermark-Free HD Poster'
                  )}
            </h3>
            <p className="text-[11px] text-slate-300 leading-relaxed">
              {isVideo
                ? L(
                    '୩୦ଟି କପିରାଇଟ୍-ମୁକ୍ତ ସଙ୍ଗୀତ, ବିବାହ, ଜନ୍ମଦିନ ଓ ପର୍ବ 9:16 ଭିଡିଓ ବିନା ୱାଟରମାର୍କରେ WhatsApp ସେୟାର୍ କରନ୍ତୁ।',
                    '३० कॉपीराइट-मुक्त म्यूज़िक, विवाह, जन्मदिन व पर्व 9:16 वीडियो बिना वॉटरमार्क सीधे WhatsApp शेयर करें।',
                    'Export watermark-free 9:16 Wedding, Birthday & Festival Videos with 30 Royalty-Free Studio Music Tracks.'
                  )
                : L(
                    'ବିବାହ, ଜନ୍ମଦିନ, ପର୍ବପର୍ବାଣୀ ଓ ଦୈନିକ ଗୀତା HD ପୋଷ୍ଟର ବିନା ୱାଟରମାର୍କରେ ପାଆନ୍ତୁ।',
                    'जन्मदिन, पर्व, दुकान व दैनिक गीता HD पोस्टर बिना वॉटरमार्क डाउनलोड व शेयर करें।',
                    'Create watermark-free Birthday, Festival, Shop & Daily Gita HD Posters.'
                  )}
            </p>
          </div>
          <button
            type="button"
            disabled={busySku !== 'none'}
            onClick={() => {
              if (busySku === 'none') onClose();
            }}
            aria-label={L('ବନ୍ଦ କରନ୍ତୁ', 'बंद करें', 'Close')}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="p-2.5 rounded-xl bg-rose-950/75 border border-rose-400/50 text-rose-200 text-xs font-bold"
          >
            {errorMsg}
          </div>
        )}

        {/* 3 Smart Options */}
        <div className="space-y-2.5">
          {/* Option 1: Watch 1 Short Ad = Free 1 Creation */}
          <button
            type="button"
            data-testid="gate-watch-ad-btn"
            disabled={busySku !== 'none'}
            onClick={() => {
              onClose();
              onChooseWatchAd(mode);
            }}
            className="w-full text-left rounded-2xl border border-emerald-400/45 bg-emerald-950/35 hover:bg-emerald-900/45 p-3.5 flex items-center justify-between gap-3 cursor-pointer transition-colors"
          >
            <div className="flex items-start gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-emerald-400/20 border border-emerald-400/40 flex items-center justify-center shrink-0 mt-0.5">
                <PlayCircle className="w-5 h-5 text-emerald-300" />
              </div>
              <div>
                <div className="text-xs sm:text-sm font-black text-emerald-200">
                  {L('୧ଟି ଛୋଟ ବିଜ୍ଞାପନ ଦେଖନ୍ତୁ — ମାଗଣା', '१ छोटा विज्ञापन देखें — मुफ़्त बनाएँ', 'Watch 1 Short Ad — Free Unlock')}
                </div>
                <div className="text-[11px] text-slate-300 mt-0.5">
                  {isVideo
                    ? L('ବିନା ଟଙ୍କାରେ ୧ଟି 9:16 ଶୁଭେଚ୍ଛା ଭିଡିଓ ତୁରନ୍ତ ଅନଲକ୍ କରନ୍ତୁ', 'बिना पैसे १ शाही 9:16 वीडियो तुरंत अनलॉक करें', 'Unlock 1 Royal 9:16 Video completely free')
                    : L('ବିନା ଟଙ୍କାରେ ୧ଟି HD ପୋଷ୍ଟର ତୁରନ୍ତ ଅନଲକ୍ କରନ୍ତୁ', 'बिना पैसे १ HD पोस्टर तुरंत अनलॉक करें', 'Unlock 1 HD Poster completely free')}
                </div>
              </div>
            </div>
            <span className="shrink-0 px-2.5 py-1 rounded-xl bg-emerald-400 text-slate-950 font-black text-xs">
              {L('ମାଗଣା', 'मुफ़्त', 'FREE')}
            </span>
          </button>

          {/* Option 2: ₹5 = 10 Videos OR ₹2 = 10 Posters */}
          <button
            type="button"
            data-testid={isVideo ? 'gate-buy-5-btn' : 'gate-buy-2-btn'}
            disabled={busySku !== 'none'}
            onClick={() => void handleBuy(pack10Sku)}
            className="w-full text-left rounded-2xl border border-cyan-400/50 bg-cyan-950/35 hover:bg-cyan-900/45 p-3.5 flex items-center justify-between gap-3 cursor-pointer transition-colors"
          >
            <div className="flex items-start gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-cyan-400/20 border border-cyan-400/40 flex items-center justify-center shrink-0 mt-0.5">
                <Zap className="w-5 h-5 text-cyan-300" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs sm:text-sm font-black text-cyan-200">
                    {isVideo
                      ? L('₹୫ ପ୍ୟାକ୍ — ୧୦ଟି 9:16 ଭିଡିଓ', '₹5 पैक — १० शाही 9:16 वीडियो', '₹5 Micro-Pack — 10 Luxury Videos')
                      : L('₹୨ ପ୍ୟାକ୍ — ୧୦ଟି HD ପୋଷ୍ଟର', '₹2 पैक — १० HD पोस्टर', '₹2 Micro-Pack — 10 HD Posters')}
                  </span>
                  <span className="px-1.5 py-0.5 rounded bg-cyan-400/20 text-cyan-200 text-[9.5px] font-black">
                    {L('ବିନା ବିଜ୍ଞାପନ', 'विज्ञापन-मुक्त', 'AD-FREE')}
                  </span>
                </div>
                <div className="text-[11px] text-slate-300 mt-0.5">
                  {isVideo
                    ? L(
                        'ମାତ୍ର ୫୦ ପଇସା ପ୍ରତି ଭିଡିଓ • ୩୦ଟି ସଙ୍ଗୀତ ଓ ୫ଟି ଥିମ୍ ସହ ୧୦ ଭିଡିଓ କ୍ରେଡିଟ୍',
                        'सिर्फ ५० पैसे प्रति वीडियो • ३० संगीत व ५ थीम सहित १० वीडियो क्रेडिट',
                        'Just ₹0.50 per video • 10 watermark-free 9:16 Videos with all 30 Music Tracks'
                      )
                    : L(
                        'ମାତ୍ର ୨୦ ପଇସା ପ୍ରତି ପୋଷ୍ଟର • ୧୦ଟି HD ପୋଷ୍ଟର କ୍ରେଡିଟ୍',
                        'सिर्फ २० पैसे प्रति पोस्टर • १० HD पोस्टर क्रेडिट',
                        'Just ₹0.20 per poster • 10 watermark-free HD Posters'
                      )}
                </div>
              </div>
            </div>
            <span className="shrink-0 px-3 py-1.5 rounded-xl bg-cyan-400 text-slate-950 font-black text-xs">
              {busySku === pack10Sku ? '...' : isVideo ? `₹${formatNumber(5)}` : `₹${formatNumber(2)}`}
            </span>
          </button>

          {/* Option 3: ₹501/Yr = Unlimited Videos OR ₹101/Yr = Unlimited Posters */}
          <button
            type="button"
            data-testid={isVideo ? 'gate-buy-501-btn' : 'gate-buy-101-btn'}
            disabled={busySku !== 'none'}
            onClick={() => void handleBuy(annualSku)}
            className="w-full text-left rounded-2xl border-2 border-amber-400 bg-gradient-to-r from-amber-950/60 via-amber-900/40 to-orange-950/50 hover:brightness-110 p-3.5 flex items-center justify-between gap-3 cursor-pointer transition-all shadow-lg shadow-amber-500/10"
          >
            <div className="flex items-start gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-amber-400/25 border border-amber-300/60 flex items-center justify-center shrink-0 mt-0.5">
                <Crown className="w-5 h-5 text-amber-300" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs sm:text-sm font-black text-amber-200">
                    {isVideo
                      ? L('₹୫୦୧ / ବର୍ଷ — ପୂରା ୧ ବର୍ଷ ଅସୀମିତ ଭିଡିଓ VIP', '₹501 / वर्ष — पूरा १ साल असीमित वीडियो VIP', '₹501 / Year — Unlimited Video VIP')
                      : L('₹୧୦୧ / ବର୍ଷ — ପୂରା ୧ ବର୍ଷ ଅସୀମିତ ପୋଷ୍ଟର VIP', '₹101 / वर्ष — पूरा १ साल असीमित पोस्टर VIP', '₹101 / Year — Unlimited Poster VIP')}
                  </span>
                  <span className="px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 text-[9.5px] font-black">
                    {L('ସର୍ବଶ୍ରେଷ୍ଠ', 'सर्वश्रेष्ठ विकल्प', 'BEST VALUE')}
                  </span>
                </div>
                <div className="text-[11px] text-amber-100/90 mt-0.5">
                  {isVideo
                    ? L(
                        '୩୬୫ ଦିନ ଅସୀମିତ 9:16 ଭିଡିଓ + HD ପୋଷ୍ଟର + ୩୦ଟି ସଙ୍ଗୀତ + ୫ ସୁନ୍ଦର ଥିମ୍',
                        '३६५ दिन असीमित शाही 9:16 वीडियो + HD पोस्टर + ३० संगीत + ५ शाही थीम',
                        '365 days Unlimited 9:16 Videos + Unlimited HD Posters + All 30 Music Tracks'
                      )
                    : L(
                        '୩୬୫ ଦିନ ଅସୀମିତ ଜନ୍ମଦିନ, ପର୍ବ, ଦୋକାନ ଓ ଦୈନିକ ଗୀତା HD ପୋଷ୍ଟର',
                        '३६५ दिन असीमित जन्मदिन, पर्व, दुकान व दैनिक गीता HD पोस्टर',
                        '365 days Unlimited Birthday, Festival, Shop & Daily Gita HD Posters'
                      )}
                </div>
              </div>
            </div>
            <span className="shrink-0 px-3 py-1.5 rounded-xl bg-amber-400 text-slate-950 font-black text-xs">
              {busySku === annualSku
                ? '...'
                : isVideo
                ? L(`₹${formatNumber(501)}/ବର୍ଷ`, `₹${formatNumber(501)}/वर्ष`, '₹501/yr')
                : L(`₹${formatNumber(101)}/ବର୍ଷ`, `₹${formatNumber(101)}/वर्ष`, '₹101/yr')}
            </span>
          </button>
        </div>

        {/* Footer reassurance */}
        <div className="flex items-center justify-center gap-1.5 text-[10.5px] text-slate-400 pt-0.5">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          <span>
            <Sparkles className="w-3 h-3 inline mr-1 text-amber-400" />
            {L(
              'ସୁରକ୍ଷିତ Google Play / UPI ପେମେଣ୍ଟ • ୧୦୦% କପିରାଇଟ୍-ମୁକ୍ତ ସଙ୍ଗୀତ',
              'सुरक्षित Google Play / UPI भुगतान • १००% कॉपीराइट-मुक्त संगीत',
              'Secure Play Billing / UPI • 100% Royalty-Free Original Music'
            )}
          </span>
        </div>
      </div>
    </div>,
    document.body
  );
};
