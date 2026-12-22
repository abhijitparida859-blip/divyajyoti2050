// "What stays in view" of the user's own photo: the whole photo with the part that will be printed lit up.
// The app has already picked the faces (or the liveliest part); a touch moves it, the slider brings it closer.
import React, { useRef } from 'react';
import { ScanFace } from 'lucide-react';
import type { PrintLang } from './calendarPrint';
import { PHOTO_ZOOM, focusAt, placePhoto, type Part, type PhotoFocus } from '../../core/photo/photoFocus';

export interface PhotoFocusCardProps {
  language: PrintLang;
  formatNumber: (n: number | string) => string;
  photo: string;
  size: { w: number; h: number };
  focus: PhotoFocus;
  zoom: number;
  busy: boolean;
  /** The picture box of the design on screen and the part of it nothing covers. */
  box: { w: number; h: number };
  safe: Part;
  onFocus: (f: PhotoFocus) => void;
  onZoom: (z: number) => void;
  onAuto: () => void;
  buttonClass: string;
}

export const PhotoFocusCard: React.FC<PhotoFocusCardProps> = (p) => {
  const { language, focus, box, size } = p;
  const L = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);
  const frame = useRef<HTMLDivElement>(null);
  const at = placePhoto(size.w, size.h, box.w, box.h, focus, p.safe, p.zoom);
  // The box seen from the photo's side, in shares of the photo
  const x0 = Math.max(0, -at.left / at.scale / size.w);
  const y0 = Math.max(0, -at.top / at.scale / size.h);
  const x1 = Math.min(1, (box.w - at.left) / at.scale / size.w);
  const y1 = Math.min(1, (box.h - at.top) / at.scale / size.h);
  const pct = (v: number) => `${(v * 100).toFixed(2)}%`;
  const touch = (e: React.PointerEvent) => {
    const r = frame.current?.getBoundingClientRect();
    if (!r || !r.width || !r.height) return;
    p.onFocus(focusAt((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height));
  };
  const said = p.busy
    ? L('ଫଟୋରେ ମୁହଁ ଖୋଜୁଛି…', 'फ़ोटो में चेहरा खोज रहे हैं…', 'Looking for faces…')
    : focus.kind === 'face'
      ? focus.faces === 1
        ? L('ମୁହଁ ମିଳିଲା: ଏହା କଟିବ ନାହିଁ।', 'चेहरा मिल गया: यह कटेगा नहीं।', 'Face found: it will not be cut.')
        : p.formatNumber(L(`${focus.faces}ଟି ମୁହଁ ମିଳିଲା: କେହି କଟିବେ ନାହିଁ।`, `${focus.faces} चेहरे मिले: कोई कटेगा नहीं।`, `${focus.faces} faces found: none will be cut.`))
      : focus.kind === 'mine'
        ? L('ଆପଣ ବାଛିଥିବା ଅଂଶ ମଝିରେ ଅଛି।', 'आपका चुना हिस्सा बीच में है।', 'The part you picked is in the middle.')
        : L('ଫଟୋର ମୁଖ୍ୟ ଅଂଶ ବଛାଗଲା। ଠିକ୍ ନ ଲାଗିଲେ ଫଟୋ ଉପରେ ଛୁଅଁନ୍ତୁ।', 'फ़ोटो का मुख्य हिस्सा चुना है। ठीक न लगे तो फ़ोटो पर छुएँ।', 'The main part was picked. If it is not right, touch the photo.');
  return (
    <div data-testid="print-photo-focus-card" className="rounded-2xl border border-dj-line bg-dj-surface-2 p-3">
      <p className="flex items-start gap-2 text-sm font-semibold" role="status" data-testid="print-photo-said" data-kind={focus.kind}>
        <ScanFace className="mt-0.5 h-5 w-5 shrink-0 text-dj-accent" aria-hidden="true" />
        <span>{said}</span>
      </p>
      <div
        ref={frame}
        data-testid="print-photo-focus"
        data-no-drag-scroll
        role="img"
        aria-label={L('ଫଟୋ: ଯେଉଁ ଅଂଶ ଛପାଯିବ ତାହା ଉଜ୍ଜ୍ୱଳ ଅଛି', 'फ़ोटो: जो हिस्सा छपेगा वह उजला है', 'Photo: the part that prints is lit up')}
        onPointerDown={(e) => {
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {
            /* the pointer is gone already */
          }
          touch(e);
        }}
        onPointerMove={(e) => {
          if (e.buttons) touch(e);
        }}
        className="relative mx-auto mt-2 max-w-full cursor-crosshair touch-none select-none overflow-hidden rounded-xl"
        style={{ aspectRatio: `${size.w} / ${size.h}`, width: `min(100%, ${((16 * size.w) / size.h).toFixed(2)}rem)` }}
      >
        <img src={p.photo} alt="" draggable={false} className="absolute inset-0 h-full w-full" />
        <span aria-hidden="true" className="pointer-events-none absolute rounded-lg border-2 border-white" style={{ left: pct(x0), top: pct(y0), width: pct(x1 - x0), height: pct(y1 - y0), boxShadow: '0 0 0 999px rgba(8,6,20,.62)' }} />
        <span aria-hidden="true" className="pointer-events-none absolute rounded-full border-2 border-dashed border-amber-300" style={{ left: pct(focus.x), top: pct(focus.y), width: pct(focus.w), height: pct(focus.h) }} />
      </div>
      <p className="mt-2 text-sm text-dj-muted">
        {L('ଉଜ୍ଜ୍ୱଳ ଅଂଶ ଛପାଯିବ। ବଦଳାଇବାକୁ ଫଟୋ ଉପରେ ଛୁଅଁନ୍ତୁ।', 'उजला हिस्सा छपेगा। बदलने के लिए फ़ोटो पर छुएँ।', 'The lit part prints. Touch the photo to change it.')}
      </p>
      <label className="mt-1 block text-sm font-semibold">
        {L('ଦୂର ବା ପାଖ', 'दूर या पास', 'Farther or closer')}
        <input
          type="range"
          min={PHOTO_ZOOM.min * 100}
          max={PHOTO_ZOOM.max * 100}
          value={Math.round(p.zoom * 100)}
          data-testid="print-photo-zoom"
          onChange={(e) => p.onZoom(Number(e.target.value) / 100)}
          className="h-11 w-full accent-[rgb(var(--dj-accent))]"
        />
      </label>
      {(focus.kind === 'mine' || p.zoom !== 1) && (
        <button type="button" data-testid="print-photo-auto" onClick={p.onAuto} className={`${p.buttonClass} mt-1 w-full`}>
          <ScanFace className="h-5 w-5" aria-hidden="true" />
          {L('ଆପ୍ ନିଜେ ବାଛୁ', 'ऐप खुद चुने', 'Let the app pick')}
        </button>
      )}
    </div>
  );
};
