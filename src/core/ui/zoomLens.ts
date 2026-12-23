// ============================================================================
//  ZOOM LENS — press and hold anywhere, a magnifying glass opens there (a book also has a button for it).
//  This file: the saved choice and the geometry (no DOM). The glass itself is
//  components/common/ZoomLens.tsx, the live copy of the page in it pageMirror.ts.
// ============================================================================
import { useEffect, useState } from 'react';

const KEY = 'divyajyoti_zoom_lens_v1';
const CHANGED = 'divyajyoti:zoom-lens-changed';

export const LENS_ZOOMS = [1.5, 2, 3] as const;
export const LENS_MIN_ZOOM = 1.3;
export const LENS_MAX_ZOOM = 4;
/** Shorter than the phone's own long press (500 ms), so no text gets selected. */
export const LENS_HOLD_MS = 420;
/** A finger that moves further than this is scrolling, not holding. */
export const LENS_HOLD_SLOP = 10;

export const LENS_SIZES = ['small', 'medium', 'large'] as const;
export type LensSize = (typeof LENS_SIZES)[number];
/** wide = a long low glass, for reading a line of text. */
export const LENS_SHAPES = ['round', 'wide'] as const;
export type LensShape = (typeof LENS_SHAPES)[number];

export interface LensSetting {
  /** Off: press-and-hold does nothing. */
  on: boolean;
  zoom: number;
  size: LensSize;
  shape: LensShape;
}
export const DEFAULT_LENS: LensSetting = { on: true, zoom: 2, size: 'medium', shape: 'round' };

export function readLensSetting(): LensSetting {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || '{}') as Partial<LensSetting>;
    return {
      on: v.on !== false,
      zoom: typeof v.zoom === 'number' ? clampLensZoom(v.zoom) : DEFAULT_LENS.zoom,
      size: LENS_SIZES.find((x) => x === v.size) ?? DEFAULT_LENS.size,
      shape: LENS_SHAPES.find((x) => x === v.shape) ?? DEFAULT_LENS.shape,
    };
  } catch {
    return { ...DEFAULT_LENS };
  }
}

export function saveLensSetting(patch: Partial<LensSetting>): void {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...readLensSetting(), ...patch }));
  } catch {
    /* private mode: holds until the app closes */
  }
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') window.dispatchEvent(new CustomEvent(CHANGED, { detail: patch }));
}

export function useLensSetting(): LensSetting {
  const [v, setV] = useState(readLensSetting);
  useEffect(() => {
    const sync = (e: Event) => setV((was) => ({ ...was, ...((e as CustomEvent<Partial<LensSetting>>).detail ?? {}) }));
    window.addEventListener(CHANGED, sync);
    return () => window.removeEventListener(CHANGED, sync);
  }, []);
  return v;
}

export const useLensOn = (): boolean => useLensSetting().on;

/** A button asks for the glass at a point of the screen (px); asked again, it is put away. */
export const LENS_ASKED = 'divyajyoti:zoom-lens-asked';
export function askForLens(x: number, y: number): void {
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent(LENS_ASKED, { detail: { x, y } }));
}

// ── Geometry ──
export const clampLensZoom = (z: number): number => Math.min(LENS_MAX_ZOOM, Math.max(LENS_MIN_ZOOM, z));

/** 1.5 → 2 → 3 → 1.5 */
export const nextLensZoom = (z: number): number => LENS_ZOOMS.find((s) => s > z + 0.05) ?? LENS_ZOOMS[0];

export const lensRadius = (vw: number, vh: number): number => Math.round(Math.min(190, Math.max(92, Math.min(vw, vh) * 0.31)));

/** Half the width and half the height of the glass; it never fills the screen. */
export function lensHalf(vw: number, vh: number, size: LensSize, shape: LensShape): { rx: number; ry: number } {
  if (shape === 'wide') {
    const tall = { small: 46, medium: 62, large: 84 }[size];
    return { rx: Math.round(Math.min(vw / 2 - 14, { small: 210, medium: 260, large: 320 }[size])), ry: Math.round(Math.min(tall, vh * 0.2)) };
  }
  const r = Math.round(Math.min(lensRadius(vw, vh) * { small: 0.75, medium: 1, large: 1.35 }[size], Math.min(vw, vh) / 2 - 14));
  return { rx: r, ry: r };
}

/** The centre may reach every edge of the screen, so everything can be looked at. */
export const clampLensCentre = (x: number, y: number, vw: number, vh: number): { x: number; y: number } => ({
  x: Math.min(vw, Math.max(0, x)),
  y: Math.min(vh, Math.max(0, y)),
});

/**
 * Where the handle points (degrees clockwise from straight down). Down-left like a real
 * glass in the hand; it swings to another side when the switch at its end would leave the screen.
 */
export function handleAngle(o: { x: number; y: number; vw: number; vh: number; reach: number; before?: number }): number {
  const side = o.reach * Math.SQRT1_2;
  const left = o.x - side >= 0 || o.x > o.vw / 2;
  const down = o.y + side <= o.vh || o.y < o.vh / 2;
  const angle = left ? (down ? 45 : 135) : down ? 315 : 225;
  // turn the short way round
  const before = o.before ?? 45;
  return angle + 360 * Math.round((before - angle) / 360);
}

/** The long glass has its handle straight below, or above near the lower edge of the screen. */
export function wideHandleAngle(o: { y: number; vh: number; ry: number; arm: number}): number {
  return o.y + o.ry + o.arm <= o.vh || o.y < o.vh / 2 ? 0 : 180;
}

/** Moves and enlarges the copy of the page so that the point under the centre stays in the centre. */
export const lensTransform = (x: number, y: number, rx: number, zoom: number, ry = rx): string => `translate(${rx - x * zoom}px, ${ry - y * zoom}px) scale(${zoom})`;

/** The real point of the page that is seen at a point of the glass. */
export const throughLens = (tapX: number, tapY: number, x: number, y: number, zoom: number): { x: number; y: number } => ({
  x: x + (tapX - x) / zoom,
  y: y + (tapY - y) / zoom,
});
