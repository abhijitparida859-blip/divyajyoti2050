// What the phone can read from one flat photo of a hand (no server). Rewritten 23 Dec 2026: before, the lines
// were looked for in fixed strips of the picture, so a tilted hand gave the wrong ones, and marks, thumb, finger
// tips, joints and wrist lines were filled from picture noise.
//
// Now the hand is found first (palmTrace.ts: the skin is laid over the outline of a hand) and only then
//   lines  : followed along their crease,
//   shape  : length against width of the hand.
// Mounts are left to the user: tried by light and shade, the same photo called every mount under the fingers
// "sunken", because the skin is darker there. A flat photo knows no height. Marks, thumb, tips, joints and wrist
// lines are the user's too. No hand found = nothing is written down.
import { Img, toGray, skinMask, palmBBox } from './palmPixel';
import { fitHand, traceLines, type TracedLine } from './palmTrace';
import type { HastaType, RekhaKey, RekhaObs } from './palmShastra1';

export type LineDet = TracedLine;

export interface AutoPalm {
  lines: Record<RekhaKey, LineDet>;
  hasta: HastaType;
  skinPct: number;
  /** Length : width of the hand against the usual hand (1 = the same). */
  aspect: number;
  quality: 'good' | 'fair' | 'poor';
  /** Codes: low_skin | no_palm | cropped | flat_light */
  warnings: string[];
  /** How well the skin fits a hand (0..1). */
  fit: number;
  /** The hand whose palm is in the photo, as a back camera sees it. */
  hand?: 'right' | 'left';
}

/** Below this the skin in the photo is no open hand (a face, a wall, a fist). */
export const HAND_FIT_MIN = 0.82;

/** Plain words for what was measured along the line. */
export function toRekhaObs(d: LineDet): RekhaObs {
  const share = d.reach > 0 ? d.cover / d.reach : 0;
  const visible: RekhaObs['visible'] =
    d.cover < 0.25 ? 'absent' : d.gaps > 0 && share < 0.9 && d.dark >= 6 ? 'broken' : d.dark >= 7 && d.cover >= 0.45 ? 'clear' : 'faint';
  return {
    visible,
    length: d.reach >= 0.8 ? 'long' : d.reach >= 0.5 ? 'medium' : 'short',
    depth: d.dark >= 10 ? 'deep' : d.dark >= 6 ? 'medium' : 'shallow',
    marks: [],
    conf: Math.round(Math.min(1, d.cover) * 100) / 100,
  };
}

export function analyzePalmImage(img: Img): AutoPalm {
  const { width: w, height: h } = img;
  const mask = skinMask(img);
  let skin = 0;
  for (let i = 0; i < mask.length; i++) skin += mask[i];
  const skinPct = skin / mask.length;
  const nothing = (warnings: string[], fit = 0): AutoPalm => ({
    lines: {} as Record<RekhaKey, LineDet>,
    hasta: 'akasha',
    skinPct,
    aspect: 0,
    quality: 'poor',
    warnings,
    fit,
  });
  if (skinPct < 0.12) return nothing(['low_skin']);
  const fit = fitHand(mask, w, h);
  if (!fit || fit.score < HAND_FIT_MIN) return nothing(['no_palm'], fit?.score ?? 0);

  const warnings: string[] = [];
  const box = palmBBox(mask, w, h);
  if (box && (box.x0 <= 1 || box.y0 <= 1 || box.x1 >= w - 2)) warnings.push('cropped');
  const gray = toGray(img);
  const lines = traceLines(gray, w, h, fit);
  // Not one of the three great lines to be seen: the light or the sharpness is at fault, not the hand
  if ((['ayu', 'buddhi', 'hridaya'] as const).every((k) => toRekhaObs(lines[k]).visible === 'absent')) return nothing(['flat_light'], fit.score);
  const aspect = fit.aspect;
  return {
    lines,
    hasta: aspect >= 1.2 ? 'jala' : aspect >= 1.1 ? 'vayu' : aspect >= 0.88 ? 'agni' : 'prithvi',
    skinPct,
    aspect: Math.round(aspect * 100) / 100,
    quality: warnings.length ? 'fair' : 'good',
    warnings,
    fit: Math.round(fit.score * 100) / 100,
    hand: fit.mirrored ? 'left' : 'right',
  };
}
