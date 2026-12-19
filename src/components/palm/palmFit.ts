// Does the hand sit inside the dashed outline? Pure maths on a small camera frame, so the scan
// screen can take the photo by itself once the hand fits and holds still (owner, 18 Dec 2026:
// "dash dash … usi ke under show karega tab uska haat scan hoga").
import { skinMask, toGray, type Img } from './palmPixel';

/** The dashed hand outline, as parts of the frame (0..1). Same box the SVG outline is drawn in. */
export const GUIDE_BOX = { x0: 0.16, y0: 0.1, x1: 0.84, y1: 0.9 } as const;

export type FitState = 'none' | 'dark' | 'far' | 'off' | 'ok';

export interface FitResult {
  state: FitState;
  /** Share of the outline box covered by skin (0..1). */
  inside: number;
  /** Share of the area outside the box covered by skin (0..1). */
  outside: number;
  /** Mean brightness of the frame (0..255). */
  light: number;
}

/** Limits, kept together so the test reads them too. */
export const FIT_LIMITS = {
  minLight: 45,
  minInside: 0.12,
  okInside: 0.38,
  maxOutside: 0.22,
} as const;

export function checkFit(img: Img, box: { x0: number; y0: number; x1: number; y1: number } = GUIDE_BOX): FitResult {
  const { width: w, height: h } = img;
  const mask = skinMask(img);
  const gray = toGray(img);
  const bx0 = Math.round(box.x0 * w);
  const bx1 = Math.round(box.x1 * w);
  const by0 = Math.round(box.y0 * h);
  const by1 = Math.round(box.y1 * h);
  let inSkin = 0;
  let inN = 0;
  let outSkin = 0;
  let outN = 0;
  let light = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      light += gray[i];
      const inBox = x >= bx0 && x < bx1 && y >= by0 && y < by1;
      if (inBox) {
        inN++;
        inSkin += mask[i];
      } else {
        outN++;
        outSkin += mask[i];
      }
    }
  }
  const inside = inN ? inSkin / inN : 0;
  const outside = outN ? outSkin / outN : 0;
  const meanLight = w * h ? light / (w * h) : 0;
  let state: FitState;
  if (meanLight < FIT_LIMITS.minLight) state = 'dark';
  else if (inside < FIT_LIMITS.minInside) state = 'none';
  else if (outside > FIT_LIMITS.maxOutside) state = 'off';
  else if (inside < FIT_LIMITS.okInside) state = 'far';
  else state = 'ok';
  return { state, inside, outside, light: meanLight };
}

/** Mean absolute difference of two gray frames of the same size (0..255). */
export function frameMotion(a: Float32Array, b: Float32Array): number {
  const len = Math.min(a.length, b.length);
  if (!len) return 255;
  let s = 0;
  for (let i = 0; i < len; i++) s += Math.abs(a[i] - b[i]);
  return s / len;
}

export const STILL_MOTION = 9;
/** About one second at the 6–8 checks a second the scan screen makes. */
export const STEADY_FRAMES_NEEDED = 7;

/**
 * Counts frames in a row where the hand fits and holds still. Returns the new count;
 * `progress` is that count as a share of what is needed (0..1).
 */
export function nextSteadyCount(prev: number, fit: FitState, motion: number): { count: number; progress: number } {
  const count = fit === 'ok' && motion <= STILL_MOTION ? prev + 1 : fit === 'ok' ? Math.max(0, prev - 1) : 0;
  return { count, progress: Math.min(1, count / STEADY_FRAMES_NEEDED) };
}
