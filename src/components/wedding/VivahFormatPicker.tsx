// The video's format: the classic one, or one of the 20 advance formats (each with its own structure
// and motion, vivahVideoFormats.ts), and the three colour sets of an advance format.
import React, { useEffect, useRef, useState } from 'react';
import { Check } from 'lucide-react';
import { pick, type VivahInvite, type VivahTone, type VivahVideoFormat } from '../../core/wedding/vivahInvite';
import type { PhotoImage } from '../../core/wedding/vivahArt';
import { drawVivahVideoFrame } from '../../core/wedding/vivahVideo';
import { VIDEO_FORMATS, drawFormatThumb, formatOf } from '../../core/wedding/vivahVideoFormats';
import type { Language } from '../../localization/i18n';

const THUMB_W = 180;
const THUMB_H = 320;

/** One still of a format, drawn only once it is on screen and typing has paused. */
const FormatThumb: React.FC<{ inv: VivahInvite; id: VivahVideoFormat; photo: PhotoImage; fonts: number }> = ({ inv, id, photo, fonts }) => {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const c = ref.current;
    if (!c || typeof IntersectionObserver === 'undefined') {
      setSeen(true);
      return;
    }
    const io = new IntersectionObserver((e) => setSeen(e.some((x) => x.isIntersecting)), { rootMargin: '120px' });
    io.observe(c);
    return () => io.disconnect();
  }, []);
  const tone = id === inv.videoFormat ? inv.videoTone : 0;
  useEffect(() => {
    const c = ref.current;
    const ctx = c?.getContext?.('2d');
    if (!c || !ctx || !seen) return;
    const t = setTimeout(() => {
      const card = { ...inv, videoFormat: id, videoTone: tone };
      const spec = formatOf(id);
      ctx.clearRect(0, 0, c.width, c.height);
      if (spec) drawFormatThumb(spec, ctx, card, photo, c.width, c.height);
      else drawVivahVideoFrame(ctx, card, '', photo, card.videoSec * 0.2, card.videoSec, c.width, c.height);
    }, 120);
    return () => clearTimeout(t);
    // the names and photo change the still; other fields do not
  }, [seen, id, tone, inv.groom, inv.bride, inv.lang, inv.nameStyle, inv.occasion, inv.date, inv.look, inv.tone, inv.videoSec, photo, fonts]);
  return <canvas ref={ref} width={THUMB_W} height={THUMB_H} aria-hidden="true" className="block w-full rounded-lg" />;
};

interface Props {
  language: Language;
  inv: VivahInvite;
  set: <K extends keyof VivahInvite>(key: K, value: VivahInvite[K]) => void;
  photo: PhotoImage;
  fonts: number;
}

export const VivahFormatPicker: React.FC<Props> = ({ language, inv, set, photo, fonts }) => {
  const L = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);
  const strip = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const row = strip.current;
    const on = row?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (row && on) row.scrollTo({ left: on.offsetLeft - (row.clientWidth - on.offsetWidth) / 2 });
  }, []);
  const current = formatOf(inv.videoFormat);
  const choose = (id: VivahVideoFormat) => {
    if (id === inv.videoFormat) return;
    set('videoFormat', id);
    set('videoTone', 0);
  };
  const advance = L('ଆଡଭାନ୍ସ', 'एडवांस', 'Advance');
  return (
    <div className="space-y-2" data-testid="vivah-video-formats">
      <h3 className="text-sm font-semibold">{L('ଭିଡିଓର ଢାଞ୍ଚା', 'वीडियो का ढाँचा', 'Video format')}</h3>
      <div ref={strip} className="no-scrollbar relative -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {(['classic', ...VIDEO_FORMATS.map((f) => f.id)] as VivahVideoFormat[]).map((id) => {
          const spec = formatOf(id);
          const on = inv.videoFormat === id;
          return (
            <button
              key={id}
              type="button"
              data-testid={`vivah-format-${id}`}
              aria-pressed={on}
              onClick={() => choose(id)}
              className={`relative w-[6.25rem] shrink-0 rounded-2xl border-2 p-1 text-center cursor-pointer ${on ? 'border-dj-accent bg-dj-surface-2' : 'border-transparent'}`}
            >
              <FormatThumb inv={inv} id={id} photo={photo} fonts={fonts} />
              {spec && (
                <span className="absolute left-1.5 top-1.5 rounded-full bg-dj-accent px-1.5 py-0.5 text-[0.6875rem] font-bold leading-tight text-dj-on-accent">{advance}</span>
              )}
              <span className="mt-1 block break-words text-[0.8125rem] font-semibold leading-tight">{spec ? pick(spec.name, language) : L('କ୍ଲାସିକ୍', 'क्लासिक', 'Classic')}</span>
              {spec && <span className="block break-words text-[0.6875rem] leading-tight text-dj-muted">{pick(spec.tag, language)}</span>}
            </button>
          );
        })}
      </div>
      <p data-testid="vivah-format-about" className="text-[0.8125rem] leading-snug text-dj-muted">
        {current
          ? pick(current.about, language)
          : L('ମୂଳ ଭିଡିଓ: କବାଟ ଖୋଲେ, ଫୁଲରେ ଦୃଶ୍ୟ ବଦଳେ, କାର୍ଡର ରୂପ ଓ ରଙ୍ଗ ମାନେ।', 'मूल वीडियो: दरवाज़े खुलते हैं, फूल से दृश्य बदलते हैं, कार्ड का रूप और रंग लेता है।', 'The original video: doors open, flower changes, it takes the card’s look and colour.')}
      </p>
      {current && (
        <div className="flex items-center gap-3" role="group" aria-label={L('ଭିଡିଓର ରଙ୍ଗ', 'वीडियो का रंग', 'Video colour')}>
          <span className="text-sm font-semibold">{L('ରଙ୍ଗ', 'रंग', 'Colour')}</span>
          {([0, 1, 2] as VivahTone[]).map((tone) => {
            const p = current.palettes[tone];
            return (
              <button
                key={tone}
                type="button"
                data-testid={`vivah-format-tone-${tone}`}
                aria-pressed={inv.videoTone === tone}
                aria-label={`${L('ରଙ୍ଗ', 'रंग', 'Colour')} ${tone + 1}`}
                onClick={() => set('videoTone', tone)}
                className={`inline-flex h-12 w-12 items-center justify-center rounded-full border-[3px] cursor-pointer ${inv.videoTone === tone ? 'border-dj-accent' : 'border-dj-line'}`}
                style={{ background: `linear-gradient(135deg, ${p.bg[0]} 55%, ${p.accent} 55%)` }}
              >
                {inv.videoTone === tone && <Check className="h-5 w-5 text-white drop-shadow" aria-hidden="true" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
