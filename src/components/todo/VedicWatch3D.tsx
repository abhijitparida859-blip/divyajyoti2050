import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Palette, Share2 } from 'lucide-react';
import { useI18n } from '../../localization/i18n';
import { entitlementService } from '../../core/commerce/entitlementService';
import { useCommerce } from '../../core/commerce/useCommerce';
import type { DayPanchangaSummary, DayWindows, LiveAstroChronometry } from '../../core/todo/todoPlanner';
import { FREE_WATCH_LOGO_IDS, VEDIC_WATCH_LOGOS, getDefaultWatchLogoForState, getWatchLogoById, renderLuxuryVedicWatch } from '../../core/todo/vedicWatchLogos';
import { VedicWatchLogoModal } from './VedicWatchLogoModal';
import { StarfieldCanvas } from '../common/StarfieldCanvas';
import { DayRing, type DayRingProps } from './DayRing';
import { usePlannerLook } from './plannerSkin';

const WATCH_LOGO_STORAGE_KEY = 'vedic_watch_active_logo_v2';
const SWEEP_KEY = 'vedic_watch_sweep_mode';
const FRAME_MS = 1000 / 30;

function readKey(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function writeKey(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* storage is full or off: the choice lasts until the app closes */
  }
}

/** How the second hand moves; the switch stands in the "Right now" card. */
export function useWatchSweep(): [boolean, () => void] {
  const [smooth, setSmooth] = useState(() => readKey(SWEEP_KEY) !== 'quartz');
  const toggle = useCallback(() => {
    writeKey(SWEEP_KEY, smooth ? 'quartz' : 'sweep');
    setSmooth(!smooth);
  }, [smooth]);
  return [smooth, toggle];
}

interface VedicWatch3DProps {
  now: Date;
  windows: DayWindows;
  panchanga: DayPanchangaSummary;
  chronometry: LiveAstroChronometry;
  activeStateEn?: string;
  smoothSweep: boolean;
  /** A tool screen lies over the page: the watch rests. */
  paused?: boolean;
  /** Only in the look with the gold ring; the others place the bare watch in their picture (.dj-scene-*). */
  ring: Pick<DayRingProps, 'segments' | 'sunrise' | 'sunset' | 'badges' | 'onBadge'>;
  onOpenViralCard: () => void;
}

/** The 3D watch with the gold day ring round it: the first thing on the Planner. */
export const VedicWatch3D: React.FC<VedicWatch3DProps> = ({
  now,
  windows,
  panchanga,
  chronometry,
  activeStateEn,
  smoothSweep,
  paused = false,
  ring,
  onOpenViralCard,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const dialRef = useRef<HTMLDivElement>(null);
  const { formatNumber, language } = useI18n();
  const L = (orText: string, hiText: string, enText: string) => (language === 'or' ? orText : language === 'hi' ? hiText : enText);

  useCommerce();
  // The state's own dial until the user picks one
  const [pickedLogo, setPickedLogo] = useState<string | null>(() => readKey(WATCH_LOGO_STORAGE_KEY));
  // A dial opened with an ad goes back to the free one after its 24 hours; the pick is kept for the next time
  const mayWear = !!pickedLogo && entitlementService.canUseWatchLogo(pickedLogo, FREE_WATCH_LOGO_IDS);
  const activeLogo = getWatchLogoById(mayWear ? pickedLogo : getDefaultWatchLogoForState(activeStateEn));
  const [facesOpen, setFacesOpen] = useState(false);
  const closeFaces = useCallback(() => setFacesOpen(false), []);

  const stateRef = useRef({ logo: activeLogo, language, smoothSweep, windows, panchanga, chronometry });
  stateRef.current = { logo: activeLogo, language, smoothSweep, windows, panchanga, chronometry };
  const resting = paused || facesOpen;

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    let raf = 0;
    let last = 0;
    let lastSec = -1;
    let seen = true;

    const draw = () => {
      const size = Math.max(160, Math.round(canvas.clientWidth || 272));
      const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      const px = Math.round(size * dpr);
      if (canvas.width !== px || canvas.height !== px) {
        canvas.width = px;
        canvas.height = px;
      }
      const cur = stateRef.current;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      renderLuxuryVedicWatch(ctx, size, cur.logo, { ...cur, now: new Date() });
    };
    const loop = (at: number) => {
      raf = requestAnimationFrame(loop);
      const sec = new Date().getSeconds();
      if (stateRef.current.smoothSweep ? at - last < FRAME_MS - 2 : sec === lastSec) return;
      last = at;
      lastSec = sec;
      draw();
    };
    const run = () => {
      cancelAnimationFrame(raf);
      if (seen && !resting && document.visibilityState === 'visible') raf = requestAnimationFrame(loop);
    };
    draw();
    run();
    const io =
      typeof IntersectionObserver === 'undefined'
        ? null
        : new IntersectionObserver(([e]) => {
            seen = e.isIntersecting;
            run();
          });
    io?.observe(canvas);
    document.addEventListener('visibilitychange', run);
    window.addEventListener('resize', draw);
    return () => {
      cancelAnimationFrame(raf);
      io?.disconnect();
      document.removeEventListener('visibilitychange', run);
      window.removeEventListener('resize', draw);
    };
  }, [activeLogo.id, language, resting]);

  const logoName = language === 'or' ? activeLogo.nameOr : language === 'hi' ? activeLogo.nameHi : activeLogo.nameEn;
  const withRing = usePlannerLook() === 'ghadi';
  const corner = 'absolute z-[4] grid h-11 w-11 cursor-pointer place-items-center rounded-full border border-dj-accent/45 bg-dj-surface text-dj-accent active:scale-95';

  const dial = (
    <button
      type="button"
      data-testid="vedic-watch-dial"
      onClick={() => setFacesOpen(true)}
      aria-label={`${L('ଘଡ଼ି', 'घड़ी', 'Watch')}: ${logoName}. ${L('ବଦଳାଇବାକୁ ଛୁଅନ୍ତୁ', 'बदलने के लिए छुएँ', 'Tap to change')}`}
      className={`pointer-events-auto block cursor-pointer rounded-full ${withRing ? 'h-[104%] w-[104%]' : 'h-full w-full'}`}
    >
      <canvas ref={canvasRef} data-testid="vedic-watch-canvas" className="block h-full w-full" />
    </button>
  );

  return (
    <div className={withRing ? 'relative' : 'contents'}>
      {/* Live sky around the watch: drifting stars + an occasional shooting star (holds still on Lite / reduced motion). */}
      {withRing && <StarfieldCanvas seed={27} testId="vedic-watch-starfield" focusRef={dialRef} />}
      <div ref={dialRef} className={withRing ? 'dj-ghadi-ring relative mx-auto' : 'dj-scene-dial'}>
        {withRing ? (
        <DayRing
          {...ring}
          now={now.getHours() * 60 + now.getMinutes()}
          fmtN={formatNumber}
          ariaLabel={L('ଦିନର ୨୪ ଘଣ୍ଟା: ଉପରେ ଦିନ ୧୨ଟା, ତଳେ ମଝି ରାତି', 'दिन के २४ घंटे: ऊपर दोपहर १२, नीचे आधी रात', 'The 24 hours of the day: noon on top, midnight at the bottom')}
        >
          {dial}
        </DayRing>
        ) : (
          dial
        )}
      </div>
      <button
        type="button"
        data-testid="open-viral-muhurta-card-btn"
        onClick={onOpenViralCard}
        aria-label={L('ଆଜିର ଶୁଭ ସମୟ ପଠାନ୍ତୁ', 'आज का शुभ समय भेजें', 'Send today’s good times')}
        className={`${corner} ${withRing ? 'left-0 top-0' : 'dj-scene-share'}`}
      >
        <Share2 className="h-5 w-5" aria-hidden="true" />
      </button>
      <button
        type="button"
        data-testid="open-watch-faces-modal-btn"
        onClick={() => setFacesOpen(true)}
        aria-label={L(`ଘଡ଼ି ବଦଳାନ୍ତୁ, ${formatNumber(VEDIC_WATCH_LOGOS.length)}ଟି ଡାଏଲ୍`, `घड़ी बदलें, ${formatNumber(VEDIC_WATCH_LOGOS.length)} डायल`, `Change the watch, ${VEDIC_WATCH_LOGOS.length} dials`)}
        className={`${corner} ${withRing ? 'right-0 top-0' : 'dj-scene-faces'}`}
      >
        <Palette className="h-5 w-5" aria-hidden="true" />
      </button>

      <VedicWatchLogoModal
        isOpen={facesOpen}
        activeLogoId={activeLogo.id}
        onSelectLogo={(id) => {
          writeKey(WATCH_LOGO_STORAGE_KEY, id);
          setPickedLogo(id);
        }}
        onClose={closeFaces}
        windows={windows}
        panchanga={panchanga}
      />
    </div>
  );
};
