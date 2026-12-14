// Size of a book page on the screen, and the page where the reader stopped. No React, testable.

const MAX_ZOOM = 5;
export const clampZoom = (z: number): number => (z < 1.02 ? 1 : Math.min(MAX_ZOOM, z));

/** Scale at which the whole page (or two) is visible. */
export function fitScale(o: { roomW: number; roomH: number; pageW: number; pageH: number; across: 1 | 2; gap: number }): number {
  const byWidth = (o.roomW - (o.across - 1) * o.gap) / (o.pageW * o.across);
  const byHeight = o.roomH / o.pageH;
  // A phone held sideways is too low for a whole page: fill the width, the page then scrolls
  const scale = o.roomH < 330 ? byWidth : Math.min(byWidth, byHeight);
  return Math.min(1.5, Math.max(0.1, scale));
}

/** Whole page → readable → large → whole page. The steps aim at the real letter size, whatever the screen. */
export function nextZoom(zoom: number, fit: number): number {
  const steps = [Math.max(0.85, fit * 1.5) / fit, Math.max(1.25, fit * 2.2) / fit];
  return clampZoom(steps.find((s) => s > zoom * 1.05) ?? 1);
}

// ── Where the reader stopped ──
const PLACE_KEY = 'divyajyoti_book_places_v1';
const KEEP = 40;

/** Short key, so no name or birth date is written down. */
function shortKey(text: string): string {
  let h = 5381;
  for (let i = 0; i < text.length; i++) h = ((h * 33) ^ text.charCodeAt(i)) >>> 0;
  return h.toString(36);
}

function places(): [string, number][] {
  try {
    const list = JSON.parse(localStorage.getItem(PLACE_KEY) || '[]') as unknown;
    return Array.isArray(list) ? list.filter((x): x is [string, number] => Array.isArray(x) && typeof x[0] === 'string' && Number.isInteger(x[1]) && x[1] >= 0) : [];
  } catch {
    return [];
  }
}

export function readPlace(key: string): number {
  if (!key) return 0;
  const k = shortKey(key);
  return places().find((x) => x[0] === k)?.[1] ?? 0;
}

export function savePlace(key: string, page: number): void {
  if (!key) return;
  const k = shortKey(key);
  try {
    localStorage.setItem(PLACE_KEY, JSON.stringify([...places().filter((x) => x[0] !== k), [k, page]].slice(-KEEP)));
  } catch {
    /* private mode: the book simply opens on its cover */
  }
}
