// How the wedding card is looked at while it is made: one page in a canvas, the stage with all
// pages, the moving card and the video (swipe or chips), and the same stage over the full screen.
import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, Maximize2, Pause, Play, Sparkles, Video, X } from 'lucide-react';
import { pick, type VivahInvite, type VivahPage } from '../../core/wedding/vivahInvite';
import { CARD_H, CARD_W, drawVivahPage, type PhotoImage } from '../../core/wedding/vivahArt';
import { MOVING_H, MOVING_SEC, MOVING_W, VIDEO_H, VIDEO_W, drawMovingCardFrame, drawVivahVideoFrame, movingCardBase } from '../../core/wedding/vivahVideo';
import { startLiveMusicPreview, stopLiveMusicPreview } from '../../core/social/royalMusicStudio';
import { useBackToClose } from '../../core/ui/useBackToClose';
import type { Language } from '../../localization/i18n';

export type VivahView = VivahPage | 'moving' | 'video';
export const VIVAH_VIEWS: readonly VivahView[] = ['cover', 'programme', 'venue', 'family', 'moving', 'video'];

const VIEW_NAME: Record<VivahView, { or: string; hi: string; en: string }> = {
  cover: { or: 'ମୁଖ କାର୍ଡ', hi: 'मुख्य कार्ड', en: 'Cover' },
  programme: { or: 'କାର୍ଯ୍ୟକ୍ରମ', hi: 'कार्यक्रम', en: 'Programme' },
  venue: { or: 'ସ୍ଥଳ', hi: 'स्थल', en: 'Venue' },
  family: { or: 'ପରିବାର', hi: 'परिवार', en: 'Family' },
  moving: { or: 'ଚଳନ୍ତା କାର୍ଡ', hi: 'चलता कार्ड', en: 'Moving card' },
  video: { or: 'ଭିଡିଓ', hi: 'वीडियो', en: 'Video' },
};

interface CardProps {
  inv: VivahInvite;
  guest: string;
  photo: PhotoImage;
  /** Grows when the letters of the card have arrived, so the card is drawn again in them. */
  fonts: number;
}

/**
 * One card page in a canvas. It waits until typing pauses (`delay`) and until it can be seen, so a
 * small phone never draws nine cards for one letter.
 */
export const PageCanvas: React.FC<CardProps & { page: VivahPage; width: number; delay?: number; className?: string; testId?: string }> = ({ inv, page, guest, photo, fonts, width, delay = 0, className, testId }) => {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const [seen, setSeen] = useState(false);
  const height = Math.round((width * CARD_H) / CARD_W);
  useEffect(() => {
    const c = ref.current;
    if (!c || typeof IntersectionObserver === 'undefined') {
      setSeen(true);
      return;
    }
    const io = new IntersectionObserver((e) => setSeen(e.some((x) => x.isIntersecting)), { rootMargin: '80px' });
    io.observe(c);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    const c = ref.current;
    const ctx = c?.getContext?.('2d');
    if (!c || !ctx || !seen) return;
    const id = setTimeout(() => {
      ctx.clearRect(0, 0, c.width, c.height);
      drawVivahPage(ctx, inv, page, guest, photo, c.width, c.height);
    }, delay);
    return () => clearTimeout(id);
  }, [inv, page, guest, photo, fonts, width, height, delay, seen]);
  return <canvas ref={ref} width={width} height={height} data-testid={testId} className={className} aria-hidden="true" />;
};

/** The moving card or the video, drawn live; `playing` with the chosen tune. */
const ClipCanvas: React.FC<CardProps & { kind: 'moving' | 'video'; playing: boolean; onEnd: () => void; onTime: (pct: number) => void; className: string }> = ({ inv, guest, photo, fonts, kind, playing, onEnd, onTime, className }) => {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const endRef = useRef(onEnd);
  endRef.current = onEnd;
  const timeRef = useRef(onTime);
  timeRef.current = onTime;
  useEffect(() => {
    const c = ref.current;
    const ctx = c?.getContext?.('2d');
    if (!c || !ctx) return;
    const sec = kind === 'moving' ? MOVING_SEC : inv.videoSec;
    const base = kind === 'moving' ? movingCardBase(inv, guest, photo) : null;
    const draw = (t: number) => {
      if (kind === 'video') drawVivahVideoFrame(ctx, inv, guest, photo, t, sec, c.width, c.height);
      else if (base) drawMovingCardFrame(ctx, base, inv, t, sec, c.width, c.height);
    };
    if (!playing) {
      draw(kind === 'video' ? sec * 0.2 : 1.2);
      timeRef.current(0);
      return;
    }
    const start = performance.now();
    let raf = 0;
    let shown = -1;
    const tick = () => {
      const t = (performance.now() - start) / 1000;
      if (t >= sec) {
        draw(sec - 0.01);
        endRef.current();
        return;
      }
      draw(t);
      const pct = Math.round((t / sec) * 50) * 2;
      if (pct !== shown) timeRef.current((shown = pct));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [kind, playing, inv, guest, photo, fonts]);
  const [w, h] = kind === 'video' ? [VIDEO_W, VIDEO_H] : [MOVING_W, MOVING_H];
  return <canvas ref={ref} width={Math.round(w * 0.75)} height={Math.round(h * 0.75)} data-testid={`vivah-preview-${kind}`} aria-hidden="true" className={className} />;
};

interface StageProps extends CardProps {
  language: Language;
  view: VivahView;
  onView: (v: VivahView) => void;
  /** Height of the card, a Tailwind class. */
  size: string;
  onOpen?: () => void;
  dark?: boolean;
}

/** The card with its pages: swipe sideways or tap a name; the moving card and video play here. */
export const VivahStage: React.FC<StageProps> = ({ language, view, onView, size, onOpen, dark, ...card }) => {
  const L = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);
  const [playing, setPlaying] = useState(false);
  const [pct, setPct] = useState(0);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const chips = useRef<HTMLDivElement | null>(null);
  const clip = view === 'moving' || view === 'video';
  const stop = () => {
    setPlaying(false);
    stopLiveMusicPreview();
  };
  // Another page, another tune or leaving the screen ends the playing.
  useEffect(() => {
    setPlaying(false);
    const row = chips.current;
    const on = row?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (row && on) row.scrollTo({ left: on.offsetLeft - (row.clientWidth - on.offsetWidth) / 2, behavior: 'smooth' });
    return () => stopLiveMusicPreview();
  }, [view]);
  const music = card.inv.music;
  useEffect(() => setPlaying(false), [music]);
  const go = (d: 1 | -1) => onView(VIVAH_VIEWS[(VIVAH_VIEWS.indexOf(view) + d + VIVAH_VIEWS.length) % VIVAH_VIEWS.length]);
  const toggle = () => {
    if (playing) return stop();
    startLiveMusicPreview(music);
    setPlaying(true);
  };
  // Over the full screen the arrows lie on the edges, so the card can be as wide as the phone
  const round = `inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full cursor-pointer active:scale-95 ${dark ? 'absolute top-1/2 z-10 -translate-y-1/2 bg-black/45 text-white' : 'border border-dj-line bg-dj-surface-2 text-dj-text'}`;
  const frame = `block ${size} w-auto rounded-xl shadow-lg`;
  return (
    <div data-testid="vivah-stage" className="space-y-2">
      <div
        className="relative flex touch-pan-y items-center justify-center gap-2"
        onTouchStart={(e) => (touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY })}
        onTouchEnd={(e) => {
          const from = touch.current;
          touch.current = null;
          if (!from) return;
          const dx = e.changedTouches[0].clientX - from.x;
          if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(e.changedTouches[0].clientY - from.y) * 1.5) go(dx < 0 ? 1 : -1);
        }}
      >
        <button type="button" data-testid="vivah-view-prev" onClick={() => go(-1)} aria-label={L('ପୂର୍ବ ପୃଷ୍ଠା', 'पिछला पन्ना', 'Previous page')} className={`${round} left-0`}>
          <ChevronLeft className="h-5 w-5" aria-hidden="true" />
        </button>
        <div className="relative min-w-0">
          {clip ? (
            <ClipCanvas {...card} kind={view} playing={playing} onEnd={stop} onTime={setPct} className={frame} />
          ) : (
            <PageCanvas {...card} page={view} width={720} testId="vivah-preview-card" className={frame} />
          )}
          {clip && (
            <>
              <button
                type="button"
                data-testid="vivah-video-play"
                onClick={toggle}
                aria-label={playing ? L('ରୋକନ୍ତୁ', 'रोकें', 'Pause') : L('ଚଲାନ୍ତୁ', 'चलाकर देखें', 'Play')}
                className={playing ? 'absolute inset-0 cursor-pointer rounded-xl' : 'absolute inset-x-0 bottom-[12%] mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-dj-accent text-dj-on-accent shadow-lg cursor-pointer'}
              >
                {!playing && <Play className="ml-1 h-8 w-8" aria-hidden="true" />}
              </button>
              {playing && (
                <div className="pointer-events-none absolute inset-x-2 bottom-2 flex items-center gap-2">
                  <Pause className="h-4 w-4 shrink-0 text-white drop-shadow" aria-hidden="true" />
                  <div className="h-1 flex-1 overflow-hidden rounded-full bg-white/35">
                    <div className="h-full bg-white" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              )}
            </>
          )}
          {onOpen && !playing && (
            <button type="button" data-testid="vivah-preview-open" onClick={onOpen} aria-label={L('ବଡ଼ କରି ଦେଖନ୍ତୁ', 'बड़ा करके देखें', 'See it large')} className="absolute right-1.5 top-1.5 inline-flex h-11 w-11 items-center justify-center rounded-full bg-black/45 text-white cursor-pointer">
              <Maximize2 className="h-5 w-5" aria-hidden="true" />
            </button>
          )}
        </div>
        <button type="button" data-testid="vivah-view-next" onClick={() => go(1)} aria-label={L('ପର ପୃଷ୍ଠା', 'अगला पन्ना', 'Next page')} className={`${round} right-0`}>
          <ChevronRight className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>
      <div ref={chips} className="no-scrollbar relative -mx-1 flex gap-1.5 overflow-x-auto px-1" role="group" aria-label={L('ପୃଷ୍ଠା', 'पन्ना', 'Page')}>
        {VIVAH_VIEWS.map((v) => (
          <button
            key={v}
            type="button"
            data-testid={`vivah-page-${v}`}
            aria-pressed={view === v}
            onClick={() => onView(v)}
            className={`inline-flex min-h-[2.75rem] shrink-0 items-center gap-1 rounded-full border px-3 text-sm font-semibold cursor-pointer ${
              view === v ? 'border-dj-accent bg-dj-accent text-dj-on-accent' : dark ? 'border-white/25 bg-white/10 text-white' : 'border-dj-line bg-dj-surface-2'
            }`}
          >
            {v === 'moving' && <Sparkles className="h-4 w-4" aria-hidden="true" />}
            {v === 'video' && <Video className="h-4 w-4" aria-hidden="true" />}
            {pick(VIEW_NAME[v], language)}
          </button>
        ))}
      </div>
    </div>
  );
};

/** The stage over the whole screen, as the guest will see it on a phone. */
export const VivahViewer: React.FC<Omit<StageProps, 'size' | 'dark' | 'onOpen'> & { open: boolean; onClose: () => void }> = ({ open, onClose, ...stage }) => {
  useBackToClose(open, 'djVivahView', onClose);
  if (!open || typeof document === 'undefined') return null;
  const close = stage.language === 'or' ? 'ବନ୍ଦ କରନ୍ତୁ' : stage.language === 'hi' ? 'बंद करें' : 'Close';
  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={stage.language === 'or' ? 'କାର୍ଡ' : stage.language === 'hi' ? 'कार्ड' : 'Card'}
      data-testid="vivah-viewer"
      tabIndex={-1}
      ref={(el) => el?.focus()}
      onKeyDown={(e) => {
        if (e.key !== 'Escape') return;
        e.stopPropagation();
        onClose();
      }}
      className="fixed inset-0 z-[10050] flex flex-col justify-center bg-[#120b16] px-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-[max(0.5rem,env(safe-area-inset-top))] outline-none"
    >
      <div className="flex justify-end">
        <button type="button" data-testid="vivah-viewer-close" onClick={onClose} aria-label={close} className="inline-flex h-11 items-center gap-1 rounded-full bg-white/15 px-4 text-sm font-semibold text-white cursor-pointer">
          <X className="h-5 w-5" aria-hidden="true" />
          {close}
        </button>
      </div>
      <div className="my-auto">
        <VivahStage {...stage} dark size={stage.view === 'video' ? 'h-[min(76dvh,168vw)]' : 'h-[min(76dvh,118vw)]'} />
      </div>
    </div>,
    document.body,
  );
};
