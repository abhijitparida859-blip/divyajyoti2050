import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  Crown,
  Search,
  Sparkles,
  X,
  Palette,
  ArrowUp,
  Lock,
  Play,
} from 'lucide-react';
import { useI18n } from '../../localization/i18n';
import {
  FREE_WATCH_LOGO_IDS,
  VEDIC_WATCH_LOGOS,
  VedicWatchLogo,
  WatchLogoCategory,
  getWatchLogoById,
  renderLuxuryVedicWatch,
} from '../../core/todo/vedicWatchLogos';
import { DayPanchangaSummary, DayWindows } from '../../core/todo/todoPlanner';
import { useCommerce } from '../../core/commerce/useCommerce';
import { entitlementService } from '../../core/commerce/entitlementService';
import { RewardedAdModal } from '../commerce/RewardedAdModal';
import { PLANNER_ALL_FREE } from '../../core/commerce/plannerFreePreview';

interface VedicWatchLogoModalProps {
  isOpen: boolean;
  activeLogoId: string;
  onSelectLogo: (logoId: string) => void;
  onClose: () => void;
  windows?: DayWindows;
  panchanga?: DayPanchangaSummary;
}

const WatchFaceThumbCanvas: React.FC<{
  logo: VedicWatchLogo;
  size: number;
  language: 'or' | 'hi' | 'en';
  live?: boolean;
  windows?: DayWindows;
  panchanga?: DayPanchangaSummary;
  compact?: boolean;
}> = ({ logo, size, language, live = false, windows, panchanga, compact = false }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(size * dpr);
    canvas.height = Math.round(size * dpr);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const drawFrame = () => {
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      renderLuxuryVedicWatch(ctx, size, logo, {
        now: new Date(),
        language,
        smoothSweep: live,
        windows,
        panchanga,
        compact,
      });
      ctx.restore();
    };

    drawFrame();
    if (!live) return;

    let rafId = 0;
    const loop = () => {
      drawFrame();
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [logo, size, language, live, windows, panchanga, compact]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: size, height: size }}
      className="block select-none"
    />
  );
};

export const VedicWatchLogoModal: React.FC<VedicWatchLogoModalProps> = ({
  isOpen,
  activeLogoId,
  onSelectLogo,
  onClose,
  windows,
  panchanga,
}) => {
  const { language, formatNumber } = useI18n();
  useCommerce();
  const [selectedCategory, setSelectedCategory] = useState<'all' | WatchLogoCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [hoveredLogoId, setHoveredLogoId] = useState<string | null>(null);
  const [pendingVipLogoId, setPendingVipLogoId] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const L = (orText: string, hiText: string, enText: string) =>
    language === 'or' ? orText : language === 'hi' ? hiText : enText;

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const previewLogo = getWatchLogoById(hoveredLogoId || activeLogoId);
  const isLogoUnlocked = (id: string) => PLANNER_ALL_FREE || entitlementService.canUseWatchLogo(id, FREE_WATCH_LOGO_IDS);

  const attemptApplyLogo = (logoId: string) => {
    if (isLogoUnlocked(logoId)) {
      onSelectLogo(logoId);
      onClose();
      return;
    }
    setPendingVipLogoId(logoId);
  };

  const categories: Array<{
    id: 'all' | WatchLogoCategory;
    label: { or: string; hi: string; en: string };
    icon: string;
  }> = [
    { id: 'all', label: { or: 'ସମସ୍ତ (୨୦)', hi: 'सभी (२०)', en: 'All (20)' }, icon: '✨' },
    { id: 'sacred_symbol', label: { or: 'ପବିତ୍ର ପ୍ରତୀକ', hi: 'पवित्र प्रतीक', en: 'Sacred Symbols' }, icon: '🕉️' },
    { id: 'divine_weapon', label: { or: 'ଦିବ୍ୟ ଆୟୁଧ', hi: 'दिव्य आयुध', en: 'Divine Weapons' }, icon: '🔱' },
    { id: 'celestial_astro', label: { or: 'ଜ୍ୟୋତିଷ ମଣ୍ଡଳ', hi: 'ज्योतिष मंडल', en: 'Celestial Astro' }, icon: '🪐' },
    { id: 'royal_regalia', label: { or: 'ରାଜକୀୟ ଶୋଭା', hi: 'राजसी शोभा', en: 'Royal Regalia' }, icon: '👑' },
  ];

  const getLogoName = (logo: VedicWatchLogo) =>
    language === 'or' ? logo.nameOr : language === 'hi' ? logo.nameHi : logo.nameEn;

  const getLogoTagline = (logo: VedicWatchLogo) =>
    language === 'or' ? logo.taglineOr : language === 'hi' ? logo.taglineHi : logo.taglineEn;

  const getLogoCategory = (logo: VedicWatchLogo) =>
    language === 'or'
      ? logo.categoryLabelOr
      : language === 'hi'
        ? logo.categoryLabelHi
        : logo.categoryLabelEn;

  const filteredLogos = VEDIC_WATCH_LOGOS.filter(logo => {
    const matchesCat = selectedCategory === 'all' || logo.category === selectedCategory;
    if (!matchesCat) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      logo.nameOr.toLowerCase().includes(q) ||
      logo.nameHi.toLowerCase().includes(q) ||
      logo.nameEn.toLowerCase().includes(q) ||
      logo.taglineOr.toLowerCase().includes(q) ||
      logo.taglineEn.toLowerCase().includes(q) ||
      logo.brandTop.toLowerCase().includes(q)
    );
  });

  const previewUnlocked = isLogoUnlocked(previewLogo.id);

  const modalContent = (
    <>
      <div
        className="fixed inset-0 z-[9999] flex items-center justify-center p-2.5 sm:p-4 bg-black/82 backdrop-blur-md"
        onClick={onClose}
        role="dialog"
        aria-modal="true"
      >
        <div
          className="relative w-full max-w-5xl max-h-[92vh] flex flex-col rounded-3xl bg-gradient-to-br from-[#0B1226] via-[#0E162E] to-[#060914] border border-cosmic-gold/40 shadow-[0_0_80px_rgba(245,158,11,0.22)] overflow-hidden"
          onClick={e => e.stopPropagation()}
        >
          {/* ── Header ── */}
          <div className="shrink-0 flex items-center justify-between gap-3 px-4 sm:px-6 py-4 border-b border-white/10 bg-cosmic-950/90">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 shrink-0 rounded-2xl bg-gradient-to-br from-amber-400/25 to-amber-600/15 border border-cosmic-gold/45 flex items-center justify-center shadow-lg">
                <Palette className="w-5 h-5 text-cosmic-gold" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base sm:text-xl font-extrabold text-white tracking-tight truncate">
                    {L(
                      '୨୦ଟି ବିଳାସମୟ ବୈଦିକ ୱାଚ୍ ଫେସ୍ ଓ ୱାଲପେପର୍',
                      '२० लक्ज़री वैदिक वॉच फेस व वॉलपेपर',
                      '20 Luxury Vedic Watch Faces & Wallpapers'
                    )}
                  </h3>
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 shrink-0">
                    {PLANNER_ALL_FREE
                      ? L('୨୦ ଡାଏଲ୍ • ସବୁ ମାଗଣା', '२० डायल • सब मुफ्त', '20 dials • all free')
                      : L('୬ ମାଗଣା • ୧୪ VIP (୧ ବିଜ୍ଞାପନ)', '६ मुफ्त • १४ VIP (१ विज्ञापन)', '6 Free • 14 VIP (1 Ad)')}
                  </span>
                </div>
                <p className="text-[11px] sm:text-xs text-slate-400 mt-0.5 truncate">
                  {L(
                    'ପ୍ରତ୍ୟେକ ଡାଏଲରେ ପ୍ରକୃତ ସମୟ, ଆଜିର ତାରିଖ, ଚନ୍ଦ୍ର କଳା ଓ ମୁହୂର୍ତ୍ତ ଚକ୍ର ସଂଯୁକ୍ତ',
                    'प्रत्येक डायल में सटीक समय, आज की तिथि, चंद्र कला व मुहूर्त चक्र संलग्न',
                    'Every dial runs live accurate time, real date, astronomical moon phase & Muhurta arcs'
                  )}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 shrink-0 rounded-xl bg-white/5 hover:bg-rose-500/20 border border-white/10 hover:border-rose-400/40 text-slate-300 hover:text-rose-200 flex items-center justify-center transition-all cursor-pointer"
              aria-label={L('ବନ୍ଦ କରନ୍ତୁ', 'बंद करें', 'Close')}
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* ── Scrollable Gallery Body ── */}
          <div
            ref={scrollRef}
            className="flex-1 overflow-y-auto overscroll-contain scroll-smooth"
          >
            {/* Live Hero Preview Banner */}
            <div className="px-4 sm:px-6 py-4 bg-gradient-to-r from-cosmic-950/90 via-[#101A36]/70 to-cosmic-950/90 border-b border-white/10">
              <div className="flex flex-col sm:flex-row items-center gap-4 sm:gap-6">
                <div className="relative shrink-0 rounded-full p-1.5 bg-black/50 border border-cosmic-gold/35 shadow-[0_0_35px_rgba(245,158,11,0.18)]">
                  <WatchFaceThumbCanvas
                    logo={previewLogo}
                    size={156}
                    language={language}
                    live={true}
                    windows={windows}
                    panchanga={panchanga}
                  />
                </div>

                <div className="flex-1 text-center sm:text-left min-w-0">
                  <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-500/15 border border-amber-400/35 text-amber-200">
                      <Sparkles className="w-3 h-3" />
                      {getLogoCategory(previewLogo)}
                    </span>
                    {previewLogo.id === activeLogoId ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 border border-emerald-400/45 text-emerald-300">
                        <Check className="w-3 h-3" />
                        {L('ସକ୍ରିୟ ଡାଏଲ୍', 'सक्रिय डायल', 'Active Dial')}
                      </span>
                    ) : previewUnlocked ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 border border-emerald-400/35 text-emerald-300">
                        {L('✓ ଅନଲକ୍', '✓ अनलॉक', '✓ Unlocked')}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 border border-amber-400/40 text-amber-200">
                        <Lock className="w-3 h-3" />
                        {L('VIP • ୧ ବିଜ୍ଞାପନରେ ମାଗଣା', 'VIP • १ विज्ञापन से मुफ्त', 'VIP • Free via 1 Ad')}
                      </span>
                    )}
                  </div>

                  <h4 className="text-lg sm:text-xl font-extrabold text-white mt-1.5">
                    {getLogoName(previewLogo)}
                  </h4>
                  <p className="text-xs sm:text-sm text-slate-300 mt-1 leading-relaxed max-w-xl">
                    {getLogoTagline(previewLogo)}
                  </p>

                  <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3 mt-3">
                    <button
                      type="button"
                      onClick={() => attemptApplyLogo(previewLogo.id)}
                      className="px-4 py-2 rounded-xl bg-gradient-to-r from-cosmic-gold via-amber-400 to-yellow-500 hover:brightness-110 text-cosmic-950 font-black text-xs flex items-center gap-1.5 shadow-lg shadow-amber-500/25 transition-all cursor-pointer"
                    >
                      {previewUnlocked ? <Crown className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
                      <span>
                        {previewUnlocked
                          ? L('ଏହି ୱାଚ୍ ଫେସ୍ ଲଗାନ୍ତୁ', 'यह वॉच फेस लागू करें', 'Apply This Watch Face')
                          : L('ମାଗଣା ଅନଲକ୍ କରନ୍ତୁ (୧ ବିଜ୍ଞାପନ)', 'मुफ्त अनलॉक करें (१ विज्ञापन)', 'Unlock Free (Watch 1 Ad)')}
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Sticky Search & Category Filter Bar */}
            <div className="sticky top-0 z-20 px-4 sm:px-6 py-3 bg-[#090F22]/95 backdrop-blur-md border-b border-white/10 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                {categories.map(cat => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all border flex items-center gap-1.5 cursor-pointer ${
                      selectedCategory === cat.id
                        ? 'bg-cosmic-gold text-cosmic-950 border-cosmic-gold shadow-md shadow-amber-500/20'
                        : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <span>{cat.icon}</span>
                    <span>{cat.label[language]}</span>
                  </button>
                ))}
              </div>

              <div className="relative w-full sm:w-56 shrink-0">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder={L('ୱାଚ୍ ଫେସ୍ ଖୋଜନ୍ତୁ...', 'वॉच फेस खोजें...', 'Search watch faces...')}
                  className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-black/55 border border-white/15 focus:border-cosmic-gold/60 text-xs text-white placeholder-slate-500 outline-none"
                />
              </div>
            </div>

            {/* 20 Watch Faces Luxury Grid */}
            <div className="p-4 sm:p-6">
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4">
                {filteredLogos.map(logo => {
                  const isActive = logo.id === activeLogoId;
                  const unlocked = isLogoUnlocked(logo.id);
                  return (
                    <button
                      key={logo.id}
                      type="button"
                      onMouseEnter={() => setHoveredLogoId(logo.id)}
                      onFocus={() => setHoveredLogoId(logo.id)}
                      onClick={() => attemptApplyLogo(logo.id)}
                      className={`group relative rounded-2xl p-3 text-left transition-all border flex flex-col items-center cursor-pointer ${
                        isActive
                          ? 'bg-gradient-to-b from-amber-500/18 to-cosmic-950/90 border-cosmic-gold shadow-[0_0_25px_rgba(245,158,11,0.28)]'
                          : 'bg-white/[0.03] border-white/10 hover:bg-white/[0.07] hover:border-cosmic-gold/55 hover:-translate-y-0.5'
                      }`}
                    >
                      {isActive ? (
                        <div className="absolute top-2 right-2 w-5 h-5 rounded-full bg-cosmic-gold text-cosmic-950 flex items-center justify-center shadow-md z-10">
                          <Check className="w-3 h-3 stroke-[3]" />
                        </div>
                      ) : !unlocked ? (
                        <div className="absolute top-2 right-2 px-1.5 py-0.5 rounded-full bg-amber-500/25 border border-amber-400/50 text-amber-200 text-[8.5px] font-black flex items-center gap-0.5 z-10">
                          <Lock className="w-2.5 h-2.5" />
                          <span>{L('୧ Ad', '१ Ad', '1 Ad')}</span>
                        </div>
                      ) : null}

                      <div className="relative my-1 transition-transform duration-200 group-hover:scale-105">
                        <WatchFaceThumbCanvas
                          logo={logo}
                          size={108}
                          language={language}
                          live={false}
                          compact={true}
                        />
                      </div>

                      <div className="w-full text-center mt-2">
                        <div className="text-[11.5px] font-bold text-slate-100 leading-tight line-clamp-1 group-hover:text-cosmic-gold transition-colors">
                          {getLogoName(logo)}
                        </div>
                        <div className="text-[9.5px] text-slate-400 mt-0.5 truncate">
                          {getLogoCategory(logo)}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              {filteredLogos.length === 0 && (
                <div className="text-center py-12 text-slate-400 text-sm">
                  {L(
                    'କୌଣସି ୱାଚ୍ ଫେସ୍ ମିଳିଲା ନାହିଁ।',
                    'कोई वॉच फेस नहीं मिला।',
                    'No matching watch face found.'
                  )}
                </div>
              )}

              {filteredLogos.length > 6 && (
                <div className="mt-6 flex justify-center">
                  <button
                    type="button"
                    onClick={() => scrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' })}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs text-slate-300 hover:text-white transition-all cursor-pointer"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                    <span>{L('ଶୀର୍ଷକୁ ଯାଆନ୍ତୁ', 'शीर्ष पर जाएँ', 'Back to top')}</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <RewardedAdModal
        open={Boolean(pendingVipLogoId)}
        passKey="watch_vip_faces"
        rewardTitle={L(
          'ସମସ୍ତ ୨୦ଟି ରାଜକୀୟ ୱାଚ୍ ଫେସ୍ ୨୪ ଘଣ୍ଟା ପାଇଁ ମାଗଣା ଅନଲକ୍ କରନ୍ତୁ',
          'सभी २० शाही वॉच फेस २४ घंटे के लिए निःशुल्क अनलॉक करें',
          'Unlock All 20 Luxury Vedic Watch Faces Free for 24 Hours'
        )}
        onClose={() => setPendingVipLogoId(null)}
        onUnlocked={() => {
          const chosen = pendingVipLogoId;
          setPendingVipLogoId(null);
          if (chosen) {
            onSelectLogo(chosen);
            onClose();
          }
        }}
      />
    </>
  );

  if (typeof document !== 'undefined') {
    return createPortal(modalContent, document.body);
  }
  return modalContent;
};
