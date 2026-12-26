// Does the hand lie inside the drawn hand? Pure maths on a small camera frame, so the scan screen can take the
// photo by itself once the hand fits and holds still (owner, 18 Dec 2026). Since 26 Dec 2026 the guide is the
// outline of a real hand, so the skin is compared with that shape and no longer with a box.
import { skinMask, toGray, type Box, type Img } from './palmPixel';

export type FitState = 'none' | 'dark' | 'far' | 'off' | 'ok';

/** The drawn hand on a frame of the camera: its cells and the box round them (both in cells). */
export interface FitGuide {
  mask: Uint8Array;
  box: Box;
}

/** The cells of a w x h frame that lie inside the outline (points in shares of the frame, 0..1). */
export function guideOf(outline: readonly (readonly [number, number])[], w: number, h: number): FitGuide {
  const mask = new Uint8Array(w * h);
  const box: Box = { x0: w, y0: h, x1: 0, y1: 0 };
  for (let y = 0; y < h; y++) {
    const py = (y + 0.5) / h;
    const cuts: number[] = [];
    outline.forEach(([ax, ay], i) => {
      const [bx, by] = outline[(i + 1) % outline.length];
      if (ay > py !== by > py) cuts.push(ax + ((py - ay) / (by - ay)) * (bx - ax));
    });
    cuts.sort((a, b) => a - b);
    for (let x = 0; x < w; x++) {
      const px = (x + 0.5) / w;
      if (cuts.filter(c => c < px).length % 2 === 0) continue;
      mask[y * w + x] = 1;
      box.x0 = Math.min(box.x0, x);
      box.y0 = Math.min(box.y0, y);
      box.x1 = Math.max(box.x1, x + 1);
      box.y1 = Math.max(box.y1, y + 1);
    }
  }
  return { mask, box };
}

export interface FitResult {
  state: FitState;
  /** Share of the drawn hand that is covered by skin (0..1). */
  filled: number;
  /** Share of the place between and beside the fingers, inside the box, that is skin (0..1). */
  between: number;
  /** Share of the frame outside the box that is skin (0..1). */
  outside: number;
  /** Mean brightness of the frame (0..255). */
  light: number;
}

/** Limits, kept together so the test reads them too. */
export const FIT_LIMITS = {
  minLight: 45,
  minFilled: 0.25,
  okFilled: 0.72,
  maxBetween: 0.55,
  maxOutside: 0.22,
} as const;

export function checkFit(img: Img, guide: FitGuide): FitResult {
  const { width: w, height: h } = img;
  const skin = skinMask(img);
  const gray = toGray(img);
  const { mask, box } = guide;
  const on = [0, 0, 0];
  const all = [0, 0, 0];
  let light = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      light += gray[i];
      const part = mask[i] ? 0 : x >= box.x0 && x < box.x1 && y >= box.y0 && y < box.y1 ? 1 : 2;
      all[part]++;
      on[part] += skin[i];
    }
  }
  const [filled, between, outside] = on.map((n, i) => (all[i] ? n / all[i] : 0));
  const meanLight = w * h ? light / (w * h) : 0;
  let state: FitState;
  if (meanLight < FIT_LIMITS.minLight) state = 'dark';
  else if (filled < FIT_LIMITS.minFilled) state = 'none';
  else if (outside > FIT_LIMITS.maxOutside || between > FIT_LIMITS.maxBetween) state = 'off';
  else if (filled < FIT_LIMITS.okFilled) state = 'far';
  else state = 'ok';
  return { state, filled, between, outside, light: meanLight };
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
