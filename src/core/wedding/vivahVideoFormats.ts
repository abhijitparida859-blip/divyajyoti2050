// ============================================================================
//  The 20 advance video formats of the wedding maker, and the engine that plays one.
//  The classic video stays as it was (vivahVideo.ts); inv.videoFormat picks one of these instead.
//  Research basis (Dec 2026): the styles Indian families share most for weddings: film trailer,
//  save-the-date, royal / palace, regional (South Indian, Bengali, Punjabi, Rajasthani, Odia,
//  Maharashtrian, Gujarati), storybook / illustrated, minimal modern, floral, peacock, night of
//  lamps, photo memories, short reel, the journey of the baraat and the "wedding news" paper.
//  None copies a printer's template: every format is drawn by the app in its own way.
// ============================================================================
import type { VivahInvite, VivahVideoFormat } from './vivahInvite';
import type { PhotoImage } from './vivahArt';
import type { Ctx } from './vivahDecor';
import { FORMATS_A } from './vivahFormatsA';
import { FORMATS_B } from './vivahFormatsB';
import {
  beatLines,
  cached,
  drawBeatWords,
  drawRows,
  ease,
  formatBeats,
  mark,
  photoOrMonogram,
  smooth,
  wordsOf,
  type Frame,
  type FormatSpec,
} from './vivahVideoKit';

export type { FormatSpec } from './vivahVideoKit';
export { dropFormatPictures } from './vivahVideoKit';

/** The advance formats, in the order the maker lists them. */
export const VIDEO_FORMATS: readonly FormatSpec[] = [...FORMATS_A, ...FORMATS_B];

export const formatOf = (id: VivahVideoFormat): FormatSpec | null => VIDEO_FORMATS.find((s) => s.id === id) || null;

/** The beats of an advance video (for tests and the length note). */
export function advanceBeats(inv: VivahInvite, hasPhoto: boolean, duration: number) {
  const spec = formatOf(inv.videoFormat);
  return formatBeats(inv, hasPhoto, duration, spec?.weights);
}

/** The usual words of a beat (the photo beat puts the picture first). */
function drawBeat(spec: FormatSpec, f: Frame) {
  spec.decor?.(f);
  if (spec.custom?.(f)) return;
  const box = spec.text.box(f);
  if (f.beat.id === 'programme') {
    drawRows(f, spec.text, box);
    return;
  }
  if (f.beat.id === 'photo') {
    const h = box.h * 0.66;
    const w = Math.min(box.w, spec.photoShape === 'rect' ? box.w : h * 0.8);
    const shape = spec.photoShape || 'oval';
    ctxAlpha(f, ease((f.at - 0.05) / 0.7), () => photoOrMonogram(f, shape, { x: box.x + (box.w - w) / 2, y: box.y, w, h }, 1.02 + 0.08 * f.p));
    drawBeatWords(f, spec.text, beatLines(f, spec.text), { x: box.x, y: box.y + h + f.u * 2, w: box.w, h: box.h - h - f.u * 2 });
    return;
  }
  drawBeatWords(f, spec.text);
}

function ctxAlpha(f: Frame, a: number, draw: () => void) {
  if (a <= 0) return;
  f.ctx.save();
  f.ctx.globalAlpha *= a;
  draw();
  f.ctx.restore();
}

/**
 * One frame of an advance video at `t` seconds; any frame can be drawn by itself (preview jumps,
 * recording is the same on every phone).
 */
export function drawFormatFrame(spec: FormatSpec, ctx: Ctx, inv: VivahInvite, guest: string, photo: PhotoImage, t: number, duration: number, W: number, H: number) {
  const tone = inv.videoTone || 0;
  const pal = spec.palettes[tone] || spec.palettes[0];
  const beats = formatBeats(inv, Boolean(photo), duration, spec.weights);
  let i = beats.findIndex((b) => t < b.to);
  if (i < 0) i = beats.length - 1;
  const words = wordsOf(inv, guest);
  const key = `${spec.id}|${tone}|${W}x${H}`;
  const frameOf = (k: number, done: boolean): Frame => {
    const beat = beats[k];
    const len = beat.to - beat.from;
    const at = done ? len + 5 : Math.max(0, t - beat.from);
    return { ctx, W, H, u: W / 100, t, dur: duration, beats, i: k, beat, at, len, p: Math.min(1, at / len), words, pal, inv, photo, key };
  };
  const f = frameOf(i, false);
  ctx.save();
  ctx.globalAlpha = 1;
  ctx.textBaseline = 'alphabetic';
  const paintBack = () => {
    const img = cached(ctx, `bd|${key}`, W, H, (c) => spec.backdrop(c, { ...f, ctx: c }));
    if (img) ctx.drawImage(img, 0, 0, W, H);
    spec.behind?.(f);
  };
  paintBack();
  const content = (fr: Frame) => () => {
    const box = spec.clip?.(fr);
    ctx.save();
    if (box) {
      ctx.beginPath();
      ctx.rect(box.x, box.y, box.w, box.h);
      ctx.clip();
    }
    drawBeat(spec, fr);
    ctx.restore();
  };
  const cur = content(f);
  const cross = Math.min(spec.cross ?? 0.6, f.len * 0.3);
  if (i > 0 && f.at < cross && spec.transition !== 'cut') {
    const q = smooth(f.at / cross);
    const prev = content(frameOf(i - 1, true));
    const withAlpha = (a: number, draw: () => void) => ctxAlpha(f, a, draw);
    const moved = (dx: number, dy: number, draw: () => void) => {
      ctx.save();
      ctx.translate(dx, dy);
      draw();
      ctx.restore();
    };
    const around = (s: number, r: number, draw: () => void) => {
      ctx.save();
      ctx.translate(W / 2, H / 2);
      ctx.rotate(r);
      ctx.scale(s, s);
      ctx.translate(-W / 2, -H / 2);
      draw();
      ctx.restore();
    };
    switch (spec.transition) {
      case 'fade':
        withAlpha(1 - q, prev);
        withAlpha(q, cur);
        break;
      case 'slideUp':
        withAlpha(1 - q, () => moved(0, -q * H * 0.45, prev));
        withAlpha(q, () => moved(0, (1 - q) * H * 0.3, cur));
        break;
      case 'slideLeft':
        moved(-q * W, 0, prev);
        moved((1 - q) * W, 0, cur);
        break;
      case 'iris': {
        prev();
        const r = q * Math.hypot(W, H) * 0.55;
        if (r > 1) {
          ctx.save();
          ctx.beginPath();
          ctx.arc(W / 2, H / 2, r, 0, Math.PI * 2);
          ctx.clip();
          paintBack();
          cur();
          ctx.restore();
        }
        break;
      }
      case 'wipeDown': {
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, q * H, W, H);
        ctx.clip();
        prev();
        ctx.restore();
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, W, q * H);
        ctx.clip();
        paintBack();
        cur();
        ctx.restore();
        break;
      }
      case 'flash': {
        if (q < 0.5) prev();
        else cur();
        ctx.fillStyle = `rgba(255,252,240,${Math.max(0, 1 - Math.abs(q - 0.5) * 2.6)})`;
        ctx.fillRect(0, 0, W, H);
        break;
      }
      case 'zoom':
        withAlpha(1 - q, () => around(1 + q * 0.3, 0, prev));
        withAlpha(q, () => around(0.86 + 0.14 * q, 0, cur));
        break;
      case 'spin':
        withAlpha(1 - q, () => around(1 - q * 0.45, q * 0.7, prev));
        withAlpha(q, () => around(0.55 + 0.45 * q, -(1 - q) * 0.7, cur));
        break;
      case 'custom':
        if (spec.swap) spec.swap(f, q, prev, cur);
        else cur();
        break;
      default:
        cur();
    }
  } else cur();
  spec.over?.(f);
  mark(ctx, W, H, spec.markInk ? spec.markInk(pal) : pal.soft);
  ctx.restore();
}

/** A still for the format's button: the names beat, fully arrived. */
export function drawFormatThumb(spec: FormatSpec, ctx: Ctx, inv: VivahInvite, photo: PhotoImage, W: number, H: number) {
  const beats = formatBeats(inv, Boolean(photo), inv.videoSec, spec.weights);
  const b = beats.find((x) => x.id === 'names') || beats[0];
  drawFormatFrame(spec, ctx, inv, '', photo, Math.min(b.to - 0.01, b.from + (b.to - b.from) * 0.9), inv.videoSec, W, H);
}
