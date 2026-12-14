import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useI18n } from '../../localization/i18n';
import {
  DayPanchangaSummary,
  DayWindows,
  LiveAstroChronometry,
  NowStatus,
  getDayPanchangaSummary,
  getLiveAstroChronometry,
  getVedicGhatiVighati,
} from '../../core/todo/todoPlanner';
import {
  Compass,
  Crown,
  Gauge,
  MapPin,
  MessageCircle,
  Moon,
  Orbit,
  Sparkles,
  Sun,
  ChevronDown,
} from 'lucide-react';
import {
  VEDIC_WATCH_LOGOS,
  getDefaultWatchLogoForState,
  getWatchLogoById,
  renderLuxuryVedicWatch,
} from '../../core/todo/vedicWatchLogos';
import { VedicWatchLogoModal } from './VedicWatchLogoModal';
import { StarfieldCanvas } from '../common/StarfieldCanvas';

interface VedicWatch3DProps {
  now: Date;
  windows: DayWindows;
  status: NowStatus;
  panchanga?: DayPanchangaSummary;
  chronometry?: LiveAstroChronometry;
  activeStateEn?: string;
  onOpenViralCard?: () => void;
  /** Phone Planner: hora, choghadiya, ghati, prahar and the arc legend sit behind a "Full details" button. */
  compact?: boolean;
}

const WATCH_LOGO_STORAGE_KEY = 'vedic_watch_active_logo_v2';

function getLocalizedDayPeriod(
  hours: number,
  lang: 'or' | 'hi' | 'en'
): string {
  if (lang === 'en') return hours >= 12 ? 'PM' : 'AM';
  if (hours >= 4 && hours < 7) return lang === 'or' ? 'ପ୍ରାତଃ' : 'प्रातः';
  if (hours >= 7 && hours < 12) return lang === 'or' ? 'ପୂର୍ବାହ୍ନ' : 'पूर्वाह्न';
  if (hours >= 12 && hours < 17) return lang === 'or' ? 'ଅପରାହ୍ନ' : 'अपराह्न';
  if (hours >= 17 && hours < 20) return lang === 'or' ? 'ସନ୍ଧ୍ୟା' : 'संध्या';
  return lang === 'or' ? 'ରାତ୍ରି' : 'रात्रि';
}

export const VedicWatch3D: React.FC<VedicWatch3DProps> = ({
  now,
  windows,
  status,
  panchanga: panchangaProp,
  chronometry: chronometryProp,
  activeStateEn,
  onOpenViralCard,
  compact = false,
}) => {
  const [showDetails, setShowDetails] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const dialRef = useRef<HTMLDivElement>(null);
  const { t, formatNumber, formatTime, language } = useI18n();
  const L = (orText: string, hiText: string, enText: string) =>
    language === 'or' ? orText : language === 'hi' ? hiText : enText;

  const [smoothSweep, setSmoothSweep] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('vedic_watch_sweep_mode');
      return saved ? saved !== 'quartz' : true;
    } catch {
      return true;
    }
  });

  const toggleMovement = () => {
    setSmoothSweep(prev => {
      const next = !prev;
      try {
        localStorage.setItem('vedic_watch_sweep_mode', next ? 'sweep' : 'quartz');
      } catch {
        /* ignore */
      }
      return next;
    });
  };

  const panchanga = useMemo(
    () => panchangaProp ?? getDayPanchangaSummary(now, true),
    [panchangaProp, now.getFullYear(), now.getMonth(), now.getDate(), now.getHours()]
  );

  const chronometry = useMemo(
    () => chronometryProp ?? getLiveAstroChronometry(now, windows),
    [chronometryProp, windows, now.getHours(), now.getMinutes()]
  );

  const [hasManualLogo, setHasManualLogo] = useState<boolean>(() => {
    try {
      return Boolean(localStorage.getItem(WATCH_LOGO_STORAGE_KEY));
    } catch {
      return false;
    }
  });

  const [activeLogoId, setActiveLogoId] = useState<string>(() => {
    try {
      const saved = localStorage.getItem(WATCH_LOGO_STORAGE_KEY);
      if (saved) return saved;
    } catch {
      /* ignore */
    }
    return getDefaultWatchLogoForState(activeStateEn);
  });

  // Automatically adapt default dial when user switches between Odisha and rest of India (unless manually pinned)
  useEffect(() => {
    if (!hasManualLogo) {
      setActiveLogoId(getDefaultWatchLogoForState(activeStateEn));
    }
  }, [activeStateEn, hasManualLogo]);

  const activeLogo = getWatchLogoById(activeLogoId);
  const [isLogoModalOpen, setIsLogoModalOpen] = useState(false);

  const handleSelectLogo = (id: string) => {
    setActiveLogoId(id);
    setHasManualLogo(true);
    try {
      localStorage.setItem(WATCH_LOGO_STORAGE_KEY, id);
    } catch {
      /* ignore */
    }
  };

  const stateRef = useRef({
    logo: activeLogo,
    language,
    smoothSweep,
    windows,
    panchanga,
    chronometry,
  });
  stateRef.current = {
    logo: activeLogo,
    language,
    smoothSweep,
    windows,
    panchanga,
    chronometry,
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || typeof window === 'undefined') return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let disposed = false;
    let lastDrawnSec = -1;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const cssSize = Math.max(200, Math.round(rect.width || 272));
      const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      const targetPx = Math.round(cssSize * dpr);
      if (canvas.width !== targetPx || canvas.height !== targetPx) {
        canvas.width = targetPx;
        canvas.height = targetPx;
      }
      return { cssSize, dpr };
    };

    const draw = (force = false) => {
      if (disposed) return;
      const liveNow = new Date();
      const cur = stateRef.current;
      if (!cur.smoothSweep && !force && liveNow.getSeconds() === lastDrawnSec) {
        rafId = requestAnimationFrame(() => draw(false));
        return;
      }
      lastDrawnSec = liveNow.getSeconds();

      const { cssSize, dpr } = resize();
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      renderLuxuryVedicWatch(ctx, cssSize, cur.logo, {
        now: liveNow,
        language: cur.language,
        smoothSweep: cur.smoothSweep,
        windows: cur.windows,
        panchanga: cur.panchanga,
        chronometry: cur.chronometry,
      });
      ctx.restore();

      rafId = requestAnimationFrame(() => draw(false));
    };

    draw(true);

    const onResize = () => draw(true);
    window.addEventListener('resize', onResize);
    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
    };
  }, [activeLogoId, language, smoothSweep, windows, panchanga]);

  // Real-time digital readouts & Surya Siddhanta Ghati / Pala (Vighati) / Vipala
  const hours = now.getHours();
  const minutes = now.getMinutes();
  const seconds = now.getSeconds();
  const ghatiData = getVedicGhatiVighati(now, windows.sunrise);

  const pad2 = (n: number) => String(n).padStart(2, '0');
  const h12 = hours % 12 || 12;
  const primaryDigitalClock =
    language === 'en'
      ? `${pad2(h12)}:${pad2(minutes)}:${pad2(seconds)} ${hours >= 12 ? 'PM' : 'AM'}`
      : `${formatNumber(pad2(h12))}:${formatNumber(pad2(minutes))}:${formatNumber(pad2(seconds))} ${getLocalizedDayPeriod(hours, language)}`;

  const localizedCoords = `${formatNumber(Math.abs(windows.lat).toFixed(2))}°${
    language === 'or' ? 'ଉ' : language === 'hi' ? 'उ' : 'N'
  }, ${formatNumber(Math.abs(windows.lon).toFixed(2))}°${
    language === 'or' ? 'ପୂ' : language === 'hi' ? 'पू' : 'E'
  }`;

  const activeWindowLabel =
    status.windowName === 'brahma'
      ? t('brahma_muhurta')
      : status.windowName === 'abhijit'
        ? t('abhijit')
        : status.windowName === 'vijaya'
          ? L('ବିଜୟ ମୁହୂର୍ତ୍ତ', 'विजय मुहूर्त', 'Vijaya Muhurta')
          : status.windowName === 'godhuli'
            ? L('ଗୋଧୂଳି ବେଳା', 'गोधूलि बेला', 'Godhuli Muhurta')
            : status.windowName === 'rahu'
              ? t('rahu_kaal')
              : status.windowName === 'yamaganda'
                ? t('yamaganda')
                : status.windowName === 'gulika'
                  ? t('gulika')
                  : t('ms_td_now_free');

  const curChog = chronometry.currentChoghadiya;
  const curHora = chronometry.currentHora;

  const quickSwitchIds =
    (activeStateEn || '').trim().toLowerCase() === 'odisha'
      ? ['nilachakra', 'om_royal', 'surya_disc', 'chandra_soma', 'mayura_feather', 'kalachakra_astrolabe']
      : ['om_royal', 'surya_disc', 'chandra_soma', 'kalachakra_astrolabe', 'mayura_feather', 'shankha_conch'];

  const quickLogos = quickSwitchIds
    .map(id => VEDIC_WATCH_LOGOS.find(item => item.id === id))
    .filter((x): x is (typeof VEDIC_WATCH_LOGOS)[number] => !!x);

  return (
    <div className="relative overflow-clip rounded-3xl dj-gloss bg-dj-surface border border-dj-line p-4 sm:p-6 lg:p-7 shadow-sm">
      <div className="absolute -top-24 -left-24 w-72 h-72 rounded-full bg-dj-accent/10 blur-3xl pointer-events-none" />
      <div className="absolute -bottom-24 -right-24 w-80 h-80 rounded-full bg-dj-info/10 blur-3xl pointer-events-none" />
      {/* Live sky around the watch: drifting stars + an occasional shooting star (holds still on Lite / reduced motion). */}
      <StarfieldCanvas seed={27} testId="vedic-watch-starfield" focusRef={dialRef} />

      <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        {/* ── Left Column: Rock-Solid High-DPI Luxury Chronometer ── */}
        <div className="lg:col-span-5 flex flex-col items-center justify-center">
          <div
            ref={dialRef}
            onClick={() => setIsLogoModalOpen(true)}
            className="group relative w-64 h-64 sm:w-[276px] sm:h-[276px] flex items-center justify-center cursor-pointer select-none"
            title={L(
              'କ୍ଲିକ୍ କରି ୨୦ଟି ବିଳାସମୟ ୱାଚ୍ ଫେସ୍ ବାଛନ୍ତୁ',
              'क्लिक करके २० लक्ज़री वॉच फेस चुनें',
              'Click to choose from 20 Luxury Watch Faces'
            )}
          >
            <div
              className="absolute inset-2 rounded-full transition-shadow duration-300 pointer-events-none"
              style={{
                boxShadow: `0 0 50px ${activeLogo.primaryColor}2E, inset 0 0 24px ${activeLogo.glowColor}1A`,
              }}
            />
            <canvas
              ref={canvasRef}
              data-testid="vedic-watch-canvas"
              className="relative z-10 w-full h-full block"
            />
          </div>

          {/* 1-Click Quick-Switch Free Signature Dial Swatches */}
          <div className="flex items-center justify-center gap-2 mt-2.5">
            {quickLogos.map(item => {
              const selected = item.id === activeLogo.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectLogo(item.id)}
                  title={
                    language === 'or'
                      ? item.nameOr
                      : language === 'hi'
                        ? item.nameHi
                        : item.nameEn
                  }
                  className={`w-6 h-6 rounded-full transition-all cursor-pointer border-2 ${
                    selected
                      ? 'scale-115 border-dj-accent shadow-[0_0_10px_rgb(var(--dj-accent)/0.55)]'
                      : 'border-dj-line hover:border-dj-accent/70 hover:scale-105 opacity-80 hover:opacity-100'
                  }`}
                  style={{
                    background: `radial-gradient(circle at 35% 35%, ${item.accentColor}, ${item.dialInner} 55%, ${item.dialOuter})`,
                  }}
                />
              );
            })}
          </div>

          {/* Precision Controls Row: Movement Mode + 20 Watch Faces Button */}
          <div className="flex flex-wrap items-center justify-center gap-2 mt-3">
            <button
              type="button"
              onClick={toggleMovement}
              className={`px-3 py-1.5 rounded-xl border text-[0.6875rem] font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                smoothSweep
                  ? 'bg-dj-good/10 border-dj-good/40 text-dj-good'
                  : 'bg-dj-info/10 border-dj-info/40 text-dj-info'
              }`}
            >
              <Gauge className="w-3.5 h-3.5" />
              <span>
                {smoothSweep
                  ? L('ସଠିକ୍ ସ୍ୱିପ୍ • ସ୍ଥିର', 'सटीक स्वीप • स्थिर', 'Smooth Sweep · Locked')
                  : L('କ୍ୱାର୍ଟଜ୍ ୧ସେ • ସ୍ଥିର', 'क्वार्ट्ज़ १से • स्थिर', 'Quartz 1Hz · Locked')}
              </span>
            </button>

            <button
              type="button"
              data-testid="open-watch-faces-modal-btn"
              onClick={() => setIsLogoModalOpen(true)}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-dj-accent/12 border border-dj-accent/45 text-dj-accent text-[0.6875rem] font-bold transition-all cursor-pointer"
            >
              <Crown className="w-3.5 h-3.5" />
              <span className="max-w-[140px] truncate">
                {language === 'or'
                  ? activeLogo.nameOr
                  : language === 'hi'
                    ? activeLogo.nameHi
                    : activeLogo.nameEn}
              </span>
              <span className="text-[0.6875rem] bg-dj-accent text-dj-on-accent px-1.5 py-px rounded-full font-mono font-black">
                {formatNumber(20)}
              </span>
            </button>
          </div>
        </div>

        {/* ── Right Column: 100% Real-Time Horological, Hora, Choghadiya & Panchanga Telemetry ── */}
        <div className="lg:col-span-7 space-y-3.5">
          {/* Header: Clean Single-Script Digital Time + Location + WhatsApp Status Card + Active Muhurta Pill */}
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-dj-line pb-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[0.6875rem] font-bold uppercase tracking-[0.18em] text-dj-accent">
                  {L(
                    'ପ୍ରତ୍ୟକ୍ଷ ବୈଦିକ କାଳ ଓ ହୋରା ଚକ୍ର',
                    'प्रत्यक्ष वैदिक काल व होरा चक्र',
                    'LIVE VEDIC HOROLOGY & CHRONOMETER'
                  )}
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-dj-surface-2 border border-dj-line text-[0.6875rem] text-dj-muted">
                  <MapPin className="w-3 h-3 text-dj-accent" />
                  <span>{windows.locationName[language] || windows.locationName.en}</span>
                  <span className="text-dj-muted hidden sm:inline">
                    ({localizedCoords})
                  </span>
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-3 mt-1.5">
                <div className="text-2xl sm:text-3xl font-extrabold tracking-tight tabular-nums text-dj-text">
                  {primaryDigitalClock}
                </div>
                {onOpenViralCard && (
                  <button
                    type="button"
                    data-testid="open-viral-muhurta-card-btn"
                    onClick={onOpenViralCard}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-emerald-500 via-teal-500 to-amber-400 text-slate-950 text-[0.6875rem] font-black shadow-lg hover:scale-[1.02] transition cursor-pointer"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>
                      {L(
                        'WhatsApp ଶୁଭ ସମୟ କାର୍ଡ',
                        'WhatsApp शुभ समय कार्ड',
                        'WhatsApp Shubha Card'
                      )}
                    </span>
                  </button>
                )}
              </div>
            </div>

            {/* Active Real Muhurta Status Pill */}
            <div
              className={`px-3.5 py-2 rounded-2xl border text-xs font-bold flex items-center gap-2.5 shadow-lg shrink-0 ${
                status.kind === 'auspicious'
                  ? 'bg-dj-good/12 border-dj-good/45 text-dj-good'
                  : status.kind === 'inauspicious'
                    ? 'bg-dj-bad/12 border-dj-bad/45 text-dj-bad'
                    : 'bg-dj-info/12 border-dj-info/40 text-dj-info'
              }`}
            >
              <span
                className={`w-2.5 h-2.5 rounded-full ${
                  status.kind === 'auspicious'
                    ? 'bg-dj-good'
                    : status.kind === 'inauspicious'
                      ? 'bg-dj-bad'
                      : 'bg-dj-info'
                }`}
              />
              <div>
                <div className="text-[0.6875rem] opacity-80">
                  {t('ms_td_now')}
                  {status.endsInMin > 0
                    ? ` · ${formatNumber(status.endsInMin)} ${L('ମି', 'मि', 'm')}`
                    : ''}
                </div>
                <div className="text-xs sm:text-sm font-extrabold">{activeWindowLabel}</div>
              </div>
            </div>
          </div>

          {/* Live Ephemeris Panchanga Bar */}
          <div className="grid grid-cols-3 gap-2 text-xs">
            <div className="rounded-xl border border-dj-accent/25 bg-dj-accent/[0.07] px-3 py-2">
              <div className="flex items-center justify-between gap-1 text-[0.6875rem] uppercase tracking-wider text-dj-accent">
                <span>{L('ତିଥି', 'तिथि', 'Live Tithi')}</span>
                <span className="font-mono text-[0.6875rem] text-dj-accent">
                  ☾ {formatNumber(panchanga.lunarIlluminationPct)}%
                </span>
              </div>
              <div className="font-bold text-dj-text truncate mt-0.5">
                {panchanga.tithiLabel[language] || panchanga.tithiLabel.en}
              </div>
            </div>
            <div className="rounded-xl border border-dj-info/25 bg-dj-info/[0.07] px-3 py-2">
              <div className="text-[0.6875rem] uppercase tracking-wider text-dj-info">
                {L('ନକ୍ଷତ୍ର', 'नक्षत्र', 'Nakshatra')}
              </div>
              <div className="font-bold text-dj-text truncate mt-0.5">
                {panchanga.nakshatraLabel[language] || panchanga.nakshatraLabel.en}
              </div>
            </div>
            <div className="rounded-xl border border-dj-line bg-dj-surface-2 px-3 py-2">
              <div className="text-[0.6875rem] uppercase tracking-wider text-dj-muted">
                {L('ଯୋଗ', 'योग', 'Yoga')}
              </div>
              <div className="font-bold text-dj-text truncate mt-0.5">
                {panchanga.yogaLabel[language] || panchanga.yogaLabel.en}
              </div>
            </div>
          </div>

          {compact && (
            <button
              type="button"
              data-testid="vedic-watch-details-btn"
              aria-expanded={showDetails}
              aria-controls="vedic-watch-details"
              onClick={() => setShowDetails(v => !v)}
              className="dj-3d-press w-full min-h-[2.75rem] rounded-xl border border-dj-line bg-dj-surface-2 text-[0.8125rem] font-semibold text-dj-accent flex items-center justify-center gap-1.5 cursor-pointer"
            >
              {showDetails
                ? L('ବିବରଣୀ ଲୁଚାନ୍ତୁ', 'विवरण छिपाएँ', 'Hide details')
                : L('ହୋରା, ଚୌଘଡ଼ିଆ, ଘଡ଼ି, ପ୍ରହର', 'होरा, चौघड़िया, घटी, प्रहर', 'Hora, Choghadiya, Ghati, Prahar')}
              <ChevronDown className={`w-4 h-4 transition-transform ${showDetails ? 'rotate-180' : ''}`} aria-hidden="true" />
            </button>
          )}
          <div id="vedic-watch-details" hidden={compact && !showDetails} className="space-y-3.5">
          {/* Live Planetary Hora + Live Choghadiya */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="rounded-2xl border border-dj-line bg-dj-surface-2 p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[0.6875rem] uppercase tracking-wider text-dj-accent flex items-center gap-1 font-bold">
                  <Orbit className="w-3.5 h-3.5" />
                  {L('ବର୍ତ୍ତମାନ ଗ୍ରହ ହୋରା', 'वर्तमान ग्रह होरा', 'Active Planetary Hora')}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[0.6875rem] font-bold ${
                    curHora.kind === 'auspicious'
                      ? 'bg-dj-good/15 text-dj-good'
                      : curHora.kind === 'inauspicious'
                        ? 'bg-dj-bad/15 text-dj-bad'
                        : 'bg-dj-info/15 text-dj-info'
                  }`}
                >
                  {curHora.planet[language] || curHora.planet.en}
                </span>
              </div>
              <div className="text-[0.6875rem] font-mono text-dj-text mt-1">
                {formatTime(curHora.startTime)} – {formatTime(curHora.endTime)}
              </div>
              <p className="text-[0.6875rem] text-dj-muted mt-1 leading-snug line-clamp-2">
                {curHora.guidance[language] || curHora.guidance.en}
              </p>
            </div>

            <div className="rounded-2xl border border-dj-line bg-dj-surface-2 p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[0.6875rem] uppercase tracking-wider text-dj-good flex items-center gap-1 font-bold">
                  <Compass className="w-3.5 h-3.5" />
                  {L('ବର୍ତ୍ତମାନ ଚୌଘଡ଼ିଆ', 'वर्तमान चौघड़िया', 'Active Choghadiya')}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[0.6875rem] font-bold ${
                    curChog.kind === 'auspicious'
                      ? 'bg-dj-good/15 text-dj-good'
                      : curChog.kind === 'inauspicious'
                        ? 'bg-dj-bad/15 text-dj-bad'
                        : 'bg-dj-accent/15 text-dj-accent'
                  }`}
                >
                  {curChog.name[language] || curChog.name.en}
                </span>
              </div>
              <div className="text-[0.6875rem] font-mono text-dj-text mt-1">
                {formatTime(curChog.startTime)} – {formatTime(curChog.endTime)}
              </div>
              <p className="text-[0.6875rem] text-dj-muted mt-1 leading-snug line-clamp-2">
                {curChog.guidance[language] || curChog.guidance.en}
              </p>
            </div>
          </div>

          {/* Authentic Surya Siddhanta Ghati (24m) / Pala-Vighati (24s) + Vipala (0.4s) / Prahara / Sunrise */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <div className="rounded-2xl border border-dj-line bg-dj-surface-2 p-2.5">
              <div className="text-[0.6875rem] uppercase tracking-wider text-dj-muted flex items-center gap-1">
                <Sun className="w-3 h-3 text-dj-accent" />
                {L('ଘଡ଼ି (୨୪ମି)', 'घटी (२४मि)', 'Ghati (24m)')}
              </div>
              <div className="mt-0.5 text-base font-bold text-dj-accent font-mono tabular-nums">
                {formatNumber(ghatiData.ghati)} / {formatNumber(60)}
              </div>
            </div>

            <div
              data-testid="vedic-pala-vighati-card"
              className="rounded-2xl border border-dj-line bg-dj-surface-2 p-2.5"
            >
              <div className="text-[0.6875rem] uppercase tracking-wider text-dj-muted flex items-center gap-1">
                <Moon className="w-3 h-3 text-dj-info" />
                {L('ପଳ / ବିଘଟୀ (୨୪ସେ)', 'पल / विघटी (२४से)', 'Pala / Vighati (24s)')}
              </div>
              <div className="mt-0.5 flex items-baseline justify-between gap-1">
                <span className="text-base font-bold text-dj-info font-mono tabular-nums">
                  {formatNumber(ghatiData.pala)} / {formatNumber(60)}
                </span>
                <span className="text-[0.6875rem] font-semibold text-dj-muted tabular-nums">
                  {L('ବିପଳ', 'विपल', 'Vip')}: {formatNumber(ghatiData.vipala)}
                </span>
              </div>
            </div>

            <div className="rounded-2xl border border-dj-line bg-dj-surface-2 p-2.5">
              <div className="text-[0.6875rem] uppercase tracking-wider text-dj-muted flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-dj-good" />
                {L('ପ୍ରହର', 'प्रहर', 'Prahara')}
              </div>
              <div className="mt-0.5 text-base font-bold text-dj-good font-mono tabular-nums">
                {formatNumber(chronometry.prahara)} / {formatNumber(8)}
              </div>
            </div>

            <div className="rounded-2xl border border-dj-line bg-dj-surface-2 p-2.5">
              <div className="text-[0.6875rem] uppercase tracking-wider text-dj-muted flex items-center justify-between">
                <span>{L('ସୂର୍ଯ୍ୟୋଦୟ', 'सूर्योदय', 'Sunrise')}</span>
                <span className="text-dj-accent font-mono">{formatNumber(chronometry.dayProgressPct)}%</span>
              </div>
              <div className="mt-0.5 text-sm font-bold text-dj-text font-mono">
                {formatTime(windows.sunrise)}
              </div>
              <div className="mt-1 h-1 rounded-full bg-dj-line overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-amber-400 to-yellow-300 rounded-full"
                  style={{ width: `${chronometry.dayProgressPct}%` }}
                />
              </div>
            </div>
          </div>

          {/* Color-coded Muhurta Bezel Arc Legend */}
          <div className="flex flex-wrap items-center gap-3 text-[0.6875rem] font-medium bg-dj-surface-2 border border-dj-line rounded-2xl px-3.5 py-2">
            <span className="text-dj-muted">
              {L('ଡାଏଲ୍ ଚକ୍ର:', 'डायल चक्र:', 'Dial Arcs:')}
            </span>
            <div className="flex items-center gap-1.5 text-dj-good">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
              <span>{t('brahma_muhurta')}</span>
            </div>
            <div className="flex items-center gap-1.5 text-dj-accent">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
              <span>{t('abhijit')}</span>
            </div>
            <div className="flex items-center gap-1.5 text-dj-info">
              <span className="w-2.5 h-2.5 rounded-full bg-sky-400" />
              <span>{L('ବିଜୟ ମୁହୂର୍ତ୍ତ', 'विजय मुहूर्त', 'Vijaya')}</span>
            </div>
            <div className="flex items-center gap-1.5 text-dj-bad">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
              <span>{t('rahu_kaal')}</span>
            </div>
          </div>
          </div>
        </div>
      </div>

      <VedicWatchLogoModal
        isOpen={isLogoModalOpen}
        activeLogoId={activeLogoId}
        onSelectLogo={handleSelectLogo}
        onClose={() => setIsLogoModalOpen(false)}
        windows={windows}
        panchanga={panchanga}
      />
    </div>
  );
};
