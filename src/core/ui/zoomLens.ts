// ============================================================================
//  ZOOM LENS — press and hold anywhere, a magnifying glass opens there.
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

export interface LensSetting {
  /** Off: press-and-hold does nothing. */
  on: boolean;
  zoom: number;
}

export function readLensSetting(): LensSetting {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || '{}') as Partial<LensSetting>;
    return { on: v.on !== false, zoom: typeof v.zoom === 'number' ? clampLensZoom(v.zoom) : 2 };
  } catch {
    return { on: true, zoom: 2 };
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

export function useLensOn(): boolean {
  const [on, setOn] = useState(() => readLensSetting().on);
  useEffect(() => {
    const sync = (e: Event) => {
      const next = (e as CustomEvent<Partial<LensSetting>>).detail?.on;
      if (typeof next === 'boolean') setOn(next);
    };
    window.addEventListener(CHANGED, sync);
    return () => window.removeEventListener(CHANGED, sync);
  }, []);
  return on;
}

// ── Geometry ──
export const clampLensZoom = (z: number): number => Math.min(LENS_MAX_ZOOM, Math.max(LENS_MIN_ZOOM, z));

/** 1.5 → 2 → 3 → 1.5 */
export const nextLensZoom = (z: number): number => LENS_ZOOMS.find((s) => s > z + 0.05) ?? LENS_ZOOMS[0];

export const lensRadius = (vw: number, vh: number): number => Math.round(Math.min(190, Math.max(92, Math.min(vw, vh) * 0.31)));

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

/** Moves and enlarges the copy of the page so that the point under the centre stays in the centre. */
export const lensTransform = (x: number, y: number, r: number, zoom: number): string => `translate(${r - x * zoom}px, ${r - y * zoom}px) scale(${zoom})`;

/** The real point of the page that is seen at a point of the glass. */
export const throughLens = (tapX: number, tapY: number, x: number, y: number, zoom: number): { x: number; y: number } => ({
  x: x + (tapX - x) / zoom,
  y: y + (tapY - y) / zoom,
});
