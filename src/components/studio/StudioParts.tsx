import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Palette, Send, X } from 'lucide-react';
import { useBackToClose } from '../../core/ui/useBackToClose';
import { renderStatusCardThumb, type StatusCardInput } from '../../core/social/statusCardRenderer';
import { preloadRoyalVideoImages, renderRoyalVideoFrame, type RoyalVideoSpec } from '../../core/social/royalWishVideoEngine';
import { PersonNameField, type PersonNameFieldProps } from '../common/PersonNameField';
import { VIDEO_STYLES, type VideoStyleId } from '../../core/social/videoStyles';

type Lang = 'or' | 'hi' | 'en';

/** A greeting that is finished: tap the picture or "Send", or change its design first. */
export interface ReadyCard {
  id: string;
  testId: string;
  title: string;
  note: string;
  active: boolean;
  free?: string;
  input: StatusCardInput;
}

/** Small pictures drawn one after the other in the pauses, so a slow phone never stutters. */
function useThumbs(cards: ReadyCard[], on: boolean): Record<string, string> {
  const [urls, setUrls] = useState<Record<string, string>>({});
  const drawn = useRef<Record<string, StatusCardInput>>({});
  useEffect(() => {
    if (!on || typeof document === 'undefined') return;
    let cancelled = false;
    let timer = 0;
    const draw = (i: number) => {
      const card = cards[i];
      if (!card) return;
      if (drawn.current[card.id] === card.input) return draw(i + 1);
      timer = window.setTimeout(
        () => {
          void renderStatusCardThumb({ ...card.input, posterShape: 'post' }).then((url) => {
            if (cancelled) return;
            if (url) {
              drawn.current[card.id] = card.input;
              setUrls((prev) => ({ ...prev, [card.id]: url }));
            }
            draw(i + 1);
          });
        },
        i === 0 ? 120 : 50
      );
    };
    draw(0);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [cards, on]);
  return urls;
}

export const ReadyRow: React.FC<{
  cards: ReadyCard[];
  visible: boolean;
  sendLabel: string;
  changeLabel: string;
  onPick: (id: string, action: 'send' | 'change') => void;
}> = ({ cards, visible, sendLabel, changeLabel, onPick }) => {
  const urls = useThumbs(cards, visible);
  return (
    <div data-testid="studio-ready-row" className="-mx-3 flex snap-x scroll-px-3 gap-3 overflow-x-auto px-3 pb-1 no-scrollbar">
      {cards.map((c) => (
        <article
          key={c.id}
          className={`w-[min(11rem,46vw)] shrink-0 snap-start overflow-hidden rounded-2xl border bg-dj-surface shadow-sm ${
            c.active ? 'border-dj-accent ring-2 ring-dj-accent/40' : 'border-dj-line'
          }`}
        >
          <button
            type="button"
            data-testid={c.testId}
            aria-pressed={c.active}
            aria-label={`${c.title}: ${sendLabel}`}
            onClick={() => onPick(c.id, 'send')}
            className="relative block aspect-[4/5] w-full cursor-pointer bg-[#0b1026] active:opacity-90"
          >
            {urls[c.id] ? (
              <img src={urls[c.id]} alt="" draggable={false} className="h-full w-full object-cover" />
            ) : (
              <span aria-hidden="true" className="block h-full w-full bg-dj-surface-2 motion-safe:animate-pulse" />
            )}
            {c.free && <span className="absolute left-2 top-2 rounded-full bg-dj-surface px-2 py-0.5 text-[0.75rem] font-bold text-dj-good">{c.free}</span>}
          </button>
          <div className="px-2.5 pt-2">
            <p className="line-clamp-1 text-[0.9375rem] font-bold leading-snug text-dj-text">{c.title}</p>
            <p className="line-clamp-1 text-[0.75rem] leading-snug text-dj-muted">{c.note}</p>
          </div>
          <div className="flex gap-1.5 p-2">
            <button
              type="button"
              data-testid={`studio-ready-send-${c.id}`}
              onClick={() => onPick(c.id, 'send')}
              className="inline-flex min-h-[2.75rem] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-dj-accent px-2 text-[0.875rem] font-bold text-dj-on-accent active:scale-95"
            >
              <Send className="h-4 w-4 shrink-0" aria-hidden="true" />
              {sendLabel}
            </button>
            <button
              type="button"
              data-testid={`studio-ready-change-${c.id}`}
              aria-label={`${c.title}: ${changeLabel}`}
              title={changeLabel}
              onClick={() => onPick(c.id, 'change')}
              className="inline-flex min-h-[2.75rem] w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-dj-line bg-dj-bg text-dj-accent active:scale-95"
            >
              <Palette className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </article>
      ))}
    </div>
  );
};

/** The moment of each video that shows its own look best (seconds). */
const STYLE_MOMENT: Partial<Record<VideoStyleId, number>> = { envelope: 1.1, diya: 1.7, petals: 1.3, mandala: 1.5, doors: 1.5 };

/** Every video style as a real picture of that video, with this greeting's own words. */
export const VideoStyleStrip: React.FC<{
  styles: VideoStyleId[];
  value: VideoStyleId;
  onPick: (id: VideoStyleId) => void;
  spec: RoyalVideoSpec;
  visible: boolean;
  language: Lang;
}> = ({ styles, value, onPick, spec, visible, language }) => {
  const [pics, setPics] = useState<Partial<Record<VideoStyleId, string>>>({});
  const list = VIDEO_STYLES.filter((s) => styles.includes(s.id));
  // The chosen style and the music do not change these pictures
  const key = [spec.scenicFrameId, spec.occasion, spec.headline, spec.recipientName, spec.partnerOneName, spec.partnerTwoName, spec.dayInfo.dateStr, spec.dailyGreeting, language].join('|');
  const latest = useRef({ spec, list });
  latest.current = { spec, list };
  const drawnKey = useRef('');
  useEffect(() => {
    if (!visible || typeof document === 'undefined' || drawnKey.current === key) return;
    let cancelled = false;
    let timer = 0;
    const { spec: base, list: all } = latest.current;
    void preloadRoyalVideoImages(base).then((imgs) => {
      const draw = (i: number) => {
        if (cancelled) return;
        const s = all[i];
        if (!s) {
          drawnKey.current = key;
          return;
        }
        timer = window.setTimeout(() => {
          // Drawn at the size of the preview (its letters have a smallest size), then made small
          const full = document.createElement('canvas');
          full.width = 720;
          full.height = 1280;
          const small = document.createElement('canvas');
          small.width = 216;
          small.height = 384;
          const ctx = full.getContext('2d');
          const sctx = small.getContext('2d');
          if (!ctx || !sctx || cancelled) return;
          renderRoyalVideoFrame(ctx, 720, 1280, STYLE_MOMENT[s.id] ?? 5, { ...base, videoStyle: s.id, showPreviewWatermark: false }, imgs);
          sctx.imageSmoothingQuality = 'high';
          sctx.drawImage(full, 0, 0, 216, 384);
          full.width = 0; // gives the memory back at once
          setPics((prev) => ({ ...prev, [s.id]: small.toDataURL('image/jpeg', 0.82) }));
          draw(i + 1);
        }, 60);
      };
      draw(0);
    });
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [key, visible]);
  return (
    <div data-testid="studio-video-style-strip" className="-mx-1 flex gap-2.5 overflow-x-auto px-1 pb-1 no-scrollbar md:flex-wrap">
      {list.map((s) => (
        <button
          key={s.id}
          type="button"
          data-testid={`studio-video-style-${s.id}`}
          aria-pressed={value === s.id}
          onClick={() => onPick(s.id)}
          className="w-[6rem] shrink-0 cursor-pointer text-center active:scale-95"
        >
          <span className={`block aspect-[9/16] overflow-hidden rounded-xl border-2 bg-[#0b1026] ${value === s.id ? 'border-dj-accent ring-2 ring-dj-accent/40' : 'border-dj-line'}`}>
            {pics[s.id] && <img src={pics[s.id]} alt="" draggable={false} className="h-full w-full object-cover" />}
          </span>
          <span className={`mt-1 block text-[0.8125rem] font-semibold leading-tight ${value === s.id ? 'text-dj-accent' : 'text-dj-text'}`}>{s.label[language]}</span>
        </button>
      ))}
    </div>
  );
};

/** The greeting over the whole screen; a video keeps playing (its frames are copied from the small one). */
export const BigView: React.FC<{
  open: boolean;
  onClose: () => void;
  imageUrl: string | null;
  videoCanvas: React.RefObject<HTMLCanvasElement | null>;
  isVideo: boolean;
  closeLabel: string;
  title: string;
}> = ({ open, onClose, imageUrl, videoCanvas, isVideo, closeLabel, title }) => {
  useBackToClose(open, 'djStudioBig', onClose);
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    let raf = 0;
    const copy = () => {
      const from = videoCanvas.current;
      const ctx = ref.current?.getContext('2d');
      if (from && ctx) ctx.drawImage(from, 0, 0, 720, 1280);
      raf = requestAnimationFrame(copy);
    };
    if (isVideo) raf = requestAnimationFrame(copy);
    return () => {
      window.removeEventListener('keydown', onKey);
      cancelAnimationFrame(raf);
    };
  }, [open, isVideo, onClose, videoCanvas]);
  if (!open || typeof document === 'undefined') return null;
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={title} data-testid="studio-big-view" data-dj-live={isVideo ? '' : undefined} onClick={onClose} className="fixed inset-0 z-[10045] flex items-center justify-center bg-black p-3">
      {isVideo ? (
        <canvas ref={ref} width={720} height={1280} className="max-h-full max-w-full rounded-xl object-contain" />
      ) : (
        imageUrl && <img src={imageUrl} alt={title} draggable={false} className="max-h-full max-w-full rounded-xl object-contain" />
      )}
      <button
        type="button"
        onClick={onClose}
        aria-label={closeLabel}
        className="absolute right-3 top-3 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-white/40 bg-black/70 text-white"
        style={{ marginTop: 'env(safe-area-inset-top, 0px)' }}
      >
        <X className="h-6 w-6" aria-hidden="true" />
      </button>
    </div>,
    document.body
  );
};

/** A field with its name above it (the name stays when something is typed). */
export const Labelled: React.FC<{ label: string; className?: string; children: React.ReactNode }> = ({ label, className = '', children }) => (
  <label className={`block space-y-1 ${className}`}>
    <span className="block text-[0.8125rem] font-semibold text-dj-text">{label}</span>
    {children}
  </label>
);

/** The app's name field (spellings and voice) with its name written above it. */
export const NamedPerson: React.FC<PersonNameFieldProps> = (props) => (
  <div className="space-y-1">
    <span aria-hidden="true" className="block text-[0.8125rem] font-semibold text-dj-text">
      {props.label}
    </span>
    <PersonNameField {...props} />
  </div>
);
