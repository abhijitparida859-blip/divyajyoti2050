import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { useI18n } from '../../localization/i18n';
import { entitlementService } from '../../core/commerce/entitlementService';
import {
  STATUS_PACK_POSTER_CREDITS,
  STATUS_PACK_VIDEO_CREDITS,
  getPlanBySku,
  type PlanSku,
} from '../../core/commerce/plans';
import { Crown, Film, Image as ImageIcon, PlayCircle, ShieldCheck, Sparkles, X, Zap } from 'lucide-react';

interface Props {
  open: boolean;
  mode: 'card' | 'video';
  pairKey: string;
  onClose: () => void;
  onChooseWatchAd: (mode: 'card' | 'video') => void;
  onUnlockedViaPurchase: (sku: PlanSku) => void;
}

/**
 * Conversion-focused 4-Tier Unlock Gate for Kundali Milan Wedding & Sagai Suite:
 *   1. Watch 1 Short Ad -> +1 Free HD Card OR +1 Free 9:16 Video
 *   2. ₹29 Pack (Cards Mode) -> Lifetime All 7 Ceremonies HD Cards + 3-Page Booklet PDF
 *      Status Studio Shubh Pack (Video Mode) -> video + photo credits (shared with Status Studio)
 *   3. ₹99 VIP Wedding Suite -> 180-Day Unlimited 3D Videos + All Cards + Booklet PDF
 *   4. ₹501/Yr Studio Pro -> Unlimited B2B Printing Press / Studio Commercial Exports
 * Video-mode amounts are read from plans.ts (Google Play's India minimum is ₹10).
 */
export const WeddingAccessGateModal: React.FC<Props> = ({
  open,
  mode,
  pairKey,
  onClose,
  onChooseWatchAd,
  onUnlockedViaPurchase,
}) => {
  const { language, formatNumber } = useI18n();
  const L = (orText: string, hiText: string, enText: string) =>
    language === 'or' ? orText : language === 'hi' ? hiText : enText;
  const rupees = (sku: PlanSku) => `₹${formatNumber(getPlanBySku(sku)?.priceInr ?? 0)}`;
  const nVideos = formatNumber(STATUS_PACK_VIDEO_CREDITS);
  const nPhotos = formatNumber(STATUS_PACK_POSTER_CREDITS);

  const [busySku, setBusySku] = useState<string>('none');

  if (!open || typeof document === 'undefined') return null;

  const isVideo = mode === 'video';
  const packSku: PlanSku = isVideo ? 'status_pack_19' : 'wedding_cards_pack_29';

  const handleBuy = async (sku: PlanSku) => {
    setBusySku(sku);
    try {
      const res = await entitlementService.purchasePlan(sku, pairKey);
      if (res.success) {
        onUnlockedViaPurchase(sku);
        onClose();
      }
    } finally {
      setBusySku('none');
    }
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      data-testid="wedding-access-gate-modal"
      className="fixed inset-0 z-[106000] flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-sm overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget && busySku === 'none') onClose();
      }}
    >
      <div className="w-full max-w-lg rounded-3xl border border-amber-400/50 bg-gradient-to-b from-[#1e0b16] via-[#0d0a1a] to-[#050711] p-4 sm:p-6 shadow-2xl space-y-3.5 my-auto">
        <div className="flex items-start justify-between gap-2">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-400/40 text-amber-300">
              {isVideo ? <Film className="w-3 h-3" /> : <ImageIcon className="w-3 h-3" />}
              {isVideo
                ? L('ରୟାଲ୍ 9:16 3D ବିବାହ ଭିଡିଓ ଷ୍ଟୁଡିଓ', 'शाही 9:16 3D विवाह वीडियो स्टूडियो', 'Royal 9:16 3D Wedding Video Studio')
                : L('୭-ଉତ୍ସବ HD ନିମନ୍ତ୍ରଣ କାର୍ଡ ଓ PDF', '७-उत्सव HD निमंत्रण कार्ड व PDF', '7-Ceremony HD Wedding Cards & PDF')}
            </span>
            <h3 className="text-base sm:text-lg font-black text-white leading-snug">
              {isVideo
                ? L('ବିନା ୱାଟରମାର୍କ 3D ଭିଡିଓ ଅନଲକ୍ କରନ୍ତୁ', 'बिना वॉटरमार्क 3D विवाह वीडियो अनलॉक करें', 'Unlock Watermark-Free 9:16 Wedding Video')
                : L('ବିନା ୱାଟରମାର୍କ HD କାର୍ଡ ଓ ୩-ପୃଷ୍ଠା PDF ପାଆନ୍ତୁ', 'बिना वॉटरमार्क HD कार्ड व ३-पृष्ठ PDF अनलॉक करें', 'Unlock Watermark-Free HD Cards & Booklet PDF')}
            </h3>
            <p className="text-[11px] text-slate-300 leading-relaxed">
              {L(
                'ରିଙ୍ଗ୍ ସେରେମନି ରୁ ଶୁଭ ବିବାହ ଓ ରିସେପ୍ସନ୍ — ମଣ୍ଡପ ମ୍ୟାପ୍ QR, ନିଜ ଫୋନ୍ ଗୀତ ଓ ୫ଟି ରାଜକୀୟ କାର୍ଡ ଥିମ୍ ସହିତ।',
                'सगाई से विवाह व रिसेप्शन तक — वेन्यू गूगल मैप QR, निज फ़ोन गाना व ५ शाही थीम सहित।',
                'From Ring Ceremony to Shubha Vivaha & Reception — includes Google Maps Venue QR, custom phone song & 5 Heritage Card Themes.'
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={L('ବନ୍ଦ କରନ୍ତୁ', 'बंद करें', 'Close')}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-2.5">
          {/* Option 1: Watch 1 Ad Free */}
          <button
            type="button"
            data-testid="wedding-gate-watch-ad-btn"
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
                  {L('୧ଟି ଛୋଟ ବିଜ୍ଞାପନ ଦେଖନ୍ତୁ — ୧ଟି ମାଗଣା', '१ छोटा विज्ञापन देखें — १ मुफ़्त पाएँ', 'Watch 1 Short Ad — 1 Free Export')}
                </div>
                <div className="text-[11px] text-slate-300 mt-0.5">
                  {isVideo
                    ? L('ବିନା ଟଙ୍କାରେ ୧ଟି 9:16 3D ଭିଡିଓ ଅନଲକ୍ କରନ୍ତୁ', 'तुरंत १ शाही 9:16 वीडियो मुफ़्त अनलॉक करें', 'Instantly unlock 1 watermark-free 9:16 video')
                    : L('ବିନା ଟଙ୍କାରେ ୧ଟି HD କାର୍ଡ ତୁରନ୍ତ ଅନଲକ୍ କରନ୍ତୁ', 'तुरंत १ HD कार्ड मुफ़्त अनलॉक करें', 'Instantly unlock 1 watermark-free HD card')}
                </div>
              </div>
            </div>
            <span className="shrink-0 px-2.5 py-1 rounded-xl bg-emerald-400 text-slate-950 font-black text-xs">
              {L('ମାଗଣା', 'मुफ़्त', 'FREE')}
            </span>
          </button>

          {/* Option 2: Sachet Cards ₹29, or the Status Studio Shubh Pack for videos */}
          <button
            type="button"
            data-testid={isVideo ? 'wedding-gate-buy-status-pack-btn' : 'wedding-gate-buy-29-btn'}
            disabled={busySku !== 'none'}
            onClick={() => void handleBuy(packSku)}
            className="w-full text-left rounded-2xl border border-cyan-400/50 bg-cyan-950/35 hover:bg-cyan-900/45 p-3.5 flex items-center justify-between gap-3 cursor-pointer transition-colors"
          >
            <div className="flex items-start gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-cyan-400/20 border border-cyan-400/40 flex items-center justify-center shrink-0 mt-0.5">
                <Zap className="w-5 h-5 text-cyan-300" />
              </div>
              <div>
                <div className="text-xs sm:text-sm font-black text-cyan-200">
                  {isVideo
                    ? L(
                        `ଶୁଭ ପ୍ୟାକ୍ — ${nVideos} ଭିଡିଓ + ${nPhotos} ଫଟୋ`,
                        `शुभ पैक — ${nVideos} वीडियो + ${nPhotos} फ़ोटो`,
                        `Shubh Pack — ${nVideos} videos + ${nPhotos} photos`
                      )
                    : L('₹୨୯ ପ୍ୟାକ୍ — ସମସ୍ତ ୭ ଉତ୍ସବ HD କାର୍ଡ + ୩-ପୃଷ୍ଠା PDF', '₹२९ पैक — सभी ७ उत्सव HD कार्ड + ३-पृष्ठ PDF', '₹29 Pack — All 7 Ceremony Cards + 3-Page PDF')}
                </div>
                <div className="text-[11px] text-slate-300 mt-0.5">
                  {isVideo
                    ? L('କେବେ ଶେଷ ହୁଏ ନାହିଁ • ସ୍ଟାଟସ୍ ଷ୍ଟୁଡିଓରେ ମଧ୍ୟ ଚାଲେ', 'कभी ख़त्म नहीं होते • स्टेटस स्टूडियो में भी चलते हैं', 'Never expire • also work in Status Studio')
                    : L('ଆଜୀବନ ଅସୀମିତ ଥିମ୍ ସ୍ୱିଚ୍ + କଭର୍, ପତ୍ରିକା ଓ ମ୍ୟାପ୍ QR PDF', 'आजीवन सभी ५ थीम + कवर, पत्रिका व मैप QR बुकलेट PDF', 'Lifetime for this couple • Cover, Main Patrika & Programme Maps QR PDF')}
                </div>
              </div>
            </div>
            <span className="shrink-0 px-3 py-1.5 rounded-xl bg-cyan-400 text-slate-950 font-black text-xs">
              {busySku === packSku ? '...' : rupees(packSku)}
            </span>
          </button>

          {/* Option 3: Best Value ₹99 VIP Wedding Suite (180 Days Video + All Cards + PDF) */}
          <button
            type="button"
            data-testid="wedding-gate-buy-vip-99-btn"
            disabled={busySku !== 'none'}
            onClick={() => void handleBuy('wedding_vip_suite_99')}
            className="w-full text-left rounded-2xl border-2 border-amber-400/75 bg-gradient-to-r from-amber-500/20 via-pink-500/15 to-amber-500/10 hover:brightness-110 p-3.5 flex items-center justify-between gap-3 cursor-pointer transition-all shadow-lg"
          >
            <div className="flex items-start gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-amber-400/25 border border-amber-300/60 flex items-center justify-center shrink-0 mt-0.5">
                <Crown className="w-5 h-5 text-amber-300" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs sm:text-sm font-black text-amber-200">
                    {L('VIP ବିବାହ ଷ୍ଟୁଡିଓ — ₹୯୯ (୧୮୦ ଦିନ)', 'VIP विवाह सूट — ₹९९ (१८० दिन असीमित)', 'VIP Wedding Suite — ₹99 (180 Days)')}
                  </span>
                  <span className="px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 text-[9px] font-black uppercase">
                    {L('ସର୍ବୋତ୍ତମ', 'BEST VALUE', 'BEST VALUE')}
                  </span>
                </div>
                <div className="text-[11px] text-slate-200 mt-0.5">
                  {L(
                    'ଅସୀମିତ 9:16 3D ଭିଡିଓ (୭ ଉତ୍ସବ) + ସମସ୍ତ HD କାର୍ଡ + ୩-ପୃଷ୍ଠା PDF + ନିଜ ଗୀତ',
                    'असीमित 9:16 3D वीडियो (सभी ७ उत्सव) + सभी HD कार्ड व ३-पृष्ठ PDF + निज गाना',
                    'Unlimited 9:16 3D Videos across all 7 Ceremonies + All HD Cards + 3-Page Booklet PDF'
                  )}
                </div>
              </div>
            </div>
            <span className="shrink-0 px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-300 to-yellow-400 text-slate-950 font-black text-xs shadow">
              {busySku === 'wedding_vip_suite_99' ? '...' : '₹99'}
            </span>
          </button>

          {/* Option 4: Printing Press / Wedding Studio Commercial Pass ₹501/yr */}
          <button
            type="button"
            data-testid="wedding-gate-buy-501-btn"
            disabled={busySku !== 'none'}
            onClick={() => void handleBuy('royal_video_annual_501')}
            className="w-full text-left rounded-xl border border-white/15 bg-white/[0.04] hover:bg-white/[0.08] px-3.5 py-2.5 flex items-center justify-between gap-2 cursor-pointer transition-colors"
          >
            <div className="text-[11px] text-slate-300">
              <span className="font-black text-amber-200">
                {L('ପ୍ରିଣ୍ଟିଂ ପ୍ରେସ୍ / ସାଇବର୍ କ୍ୟାଫେ (₹୫୦୧/ବର୍ଷ):', 'प्रिंटिंग प्रेस / स्टूडियो (₹५०१/वर्ष):', 'Printing Press / Studio B2B (₹501/yr):')}
              </span>{' '}
              {L('ସମସ୍ତ ଗ୍ରାହକଙ୍କ ପାଇଁ ଅସୀମିତ ବିବାହ ଭିଡିଓ ଓ କାର୍ଡ', 'सभी ग्राहकों हेतु असीमित विवाह वीडियो व कार्ड', 'Unlimited client wedding videos & booklets for 365 days')}
            </div>
            <span className="shrink-0 px-2.5 py-1 rounded-lg bg-white/15 text-amber-200 font-black text-[11px]">
              {busySku === 'royal_video_annual_501'
                ? '...'
                : `${rupees('royal_video_annual_501')}/${L('ବର୍ଷ', 'वर्ष', 'yr')}`}
            </span>
          </button>
        </div>

        <div className="flex items-center justify-center gap-1.5 text-[10px] text-slate-400 pt-1">
          <Sparkles className="w-3 h-3 text-amber-300" />
          <ShieldCheck className="w-3 h-3 text-emerald-400" />
          <span>{L('ସୁରକ୍ଷିତ Google Play / UPI ପେମେଣ୍ଟ • ତୁରନ୍ତ ଅନଲକ୍', 'सुरक्षित Google Play / UPI भुगतान • तुरंत अनलॉक', 'Instant unlock • Secure Google Play & UPI Checkout')}</span>
        </div>
      </div>
    </div>,
    document.body
  );
};
