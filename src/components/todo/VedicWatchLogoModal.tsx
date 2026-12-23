// The 20 watch dials: a tap shows one alive on top, the gold button below puts it on the Planner.
import React, { useEffect, useRef, useState } from 'react';
import { Check, Lock, Search } from 'lucide-react';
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
import { useBackToClose } from '../../core/ui/useBackToClose';
import { DetailScreen } from '../ui/DetailScreen';
import { plannerScreenSkin, usePlannerLook } from './plannerSkin';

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
    let last = 0;
    const loop = (at: number) => {
      rafId = requestAnimationFrame(loop);
      if (at - last < 31) return;
      last = at;
      drawFrame();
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
  const skin = plannerScreenSkin(usePlannerLook());
  useCommerce();
  const [selectedCategory, setSelectedCategory] = useState<'all' | WatchLogoCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [triedLogoId, setTriedLogoId] = useState<string | null>(null);
  const [pendingVipLogoId, setPendingVipLogoId] = useState<string | null>(null);
  useBackToClose(isOpen, 'djWatchFaces', onClose);

  const L = (orText: string, hiText: string, enText: string) =>
    language === 'or' ? orText : language === 'hi' ? hiText : enText;

  useEffect(() => {
    if (!isOpen) setTriedLogoId(null);
  }, [isOpen]);

  if (!isOpen) return null;

  const previewLogo = getWatchLogoById(triedLogoId || activeLogoId);
  const isLogoUnlocked = (id: string) => PLANNER_ALL_FREE || entitlementService.canUseWatchLogo(id, FREE_WATCH_LOGO_IDS);

  const attemptApplyLogo = (logoId: string) => {
    if (isLogoUnlocked(logoId)) {
      onSelectLogo(logoId);
      onClose();
      return;
    }
    setPendingVipLogoId(logoId);
  };

  const categories: Array<{ id: 'all' | WatchLogoCategory; label: { or: string; hi: string; en: string } }> = [
    { id: 'all', label: { or: 'ସବୁ', hi: 'सभी', en: 'All' } },
    { id: 'sacred_symbol', label: { or: 'ପବିତ୍ର ଚିହ୍ନ', hi: 'पवित्र चिह्न', en: 'Sacred signs' } },
    { id: 'divine_weapon', label: { or: 'ଦିବ୍ୟ ଆୟୁଧ', hi: 'दिव्य आयुध', en: 'Divine weapons' } },
    { id: 'celestial_astro', label: { or: 'ଜ୍ୟୋତିଷ', hi: 'ज्योतिष', en: 'Sky' } },
    { id: 'royal_regalia', label: { or: 'ରାଜକୀୟ', hi: 'राजसी', en: 'Royal' } },
  ];

  const getLogoName = (logo: VedicWatchLogo) =>
    language === 'or' ? logo.nameOr : language === 'hi' ? logo.nameHi : logo.nameEn;

  const getLogoTagline = (logo: VedicWatchLogo) =>
    language === 'or' ? logo.taglineOr : language === 'hi' ? logo.taglineHi : logo.taglineEn;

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
      logo.taglineHi.toLowerCase().includes(q) ||
      logo.taglineEn.toLowerCase().includes(q) ||
      logo.brandTop.toLowerCase().includes(q)
    );
  });

  const previewUnlocked = isLogoUnlocked(previewLogo.id);
  const isOn = previewLogo.id === activeLogoId;

  return (
    <>
      <DetailScreen
        language={language}
        title={L('ଘଡ଼ି ବାଛନ୍ତୁ', 'घड़ी चुनें', 'Choose a watch')}
        onClose={onClose}
        testId="watch-faces"
        zClass="z-[10040]"
        skin={skin}
        wide
        footer={
          <button
            type="button"
            data-testid="watch-face-apply"
            onClick={() => attemptApplyLogo(previewLogo.id)}
            className="dj-pl-gold flex min-h-[3.25rem] w-full cursor-pointer items-center justify-center gap-2 rounded-2xl text-[1rem] font-bold"
          >
            {previewUnlocked ? <Check className="h-5 w-5" aria-hidden="true" /> : <Lock className="h-5 w-5" aria-hidden="true" />}
            {isOn
              ? L('ଏହି ଘଡ଼ି ଲାଗିଛି', 'यही घड़ी लगी है', 'This watch is on')
              : previewUnlocked
                ? L('ଏହି ଘଡ଼ି ଲଗାନ୍ତୁ', 'यह घड़ी लगाएँ', 'Use this watch')
                : L('୧ଟି ବିଜ୍ଞାପନ ଦେଖି ଖୋଲନ୍ତୁ', '१ विज्ञापन देखकर खोलें', 'Watch 1 ad to open it')}
          </button>
        }
      >
        <div data-testid="watch-face-preview" className="dj-pl-window sticky -top-3 z-10 flex items-center gap-3.5 rounded-2xl p-3">
          <WatchFaceThumbCanvas logo={previewLogo} size={128} language={language} live windows={windows} panchanga={panchanga} />
          <div className="min-w-0 flex-1">
            <h3 className="text-[1.0625rem] font-bold leading-snug text-dj-text">{getLogoName(previewLogo)}</h3>
            <p className="line-clamp-3 text-[0.8125rem] leading-snug text-dj-muted">{getLogoTagline(previewLogo)}</p>
          </div>
        </div>
        <div className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1">
          {categories.map(cat => (
            <button key={cat.id} type="button" aria-pressed={selectedCategory === cat.id} onClick={() => setSelectedCategory(cat.id)} className="dj-pl-chip shrink-0">
              {cat.label[language]} {cat.id === 'all' && formatNumber(VEDIC_WATCH_LOGOS.length)}
            </button>
          ))}
        </div>
        <div className="dj-pl-field relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-dj-muted" aria-hidden="true" />
          <input
            type="search"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder={L('ଘଡ଼ି ଖୋଜନ୍ତୁ', 'घड़ी खोजें', 'Search watches')}
            aria-label={L('ଘଡ଼ି ଖୋଜନ୍ତୁ', 'घड़ी खोजें', 'Search watches')}
            className="h-12 w-full bg-transparent pl-9 pr-3 text-[0.9375rem] text-dj-text outline-none placeholder:text-dj-muted"
          />
        </div>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-5">
          {filteredLogos.map(logo => (
            <button
              key={logo.id}
              type="button"
              data-testid={`watch-face-${logo.id}`}
              aria-pressed={previewLogo.id === logo.id}
              onClick={() => setTriedLogoId(logo.id)}
              className={`dj-3d-press dj-pl-card relative flex cursor-pointer flex-col items-center gap-2 p-2.5 ${previewLogo.id === logo.id ? 'dj-pl-card-on !border-2' : ''}`}
            >
              {logo.id === activeLogoId && (
                <span className="dj-pl-gold absolute right-2 top-2 grid h-6 w-6 place-items-center rounded-full">
                  <Check className="h-4 w-4" strokeWidth={3} aria-hidden="true" />
                </span>
              )}
              {!isLogoUnlocked(logo.id) && <Lock className="absolute left-2.5 top-2.5 h-4 w-4 text-dj-accent" aria-hidden="true" />}
              <WatchFaceThumbCanvas logo={logo} size={116} language={language} compact />
              <span className="text-center text-[0.8125rem] font-semibold leading-snug text-dj-text">{getLogoName(logo)}</span>
            </button>
          ))}
        </div>
        {filteredLogos.length === 0 && <p className="py-8 text-center text-[0.9375rem] text-dj-muted">{L('କୌଣସି ଘଡ଼ି ମିଳିଲା ନାହିଁ', 'कोई घड़ी नहीं मिली', 'No watch found')}</p>}
      </DetailScreen>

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
};
