// ============================================================================
//  PAGE TURN — how the calendar's month pages turn (Settings → Page turn).
//  style 'curl'  : the page bends from its lower corner and peels off like paper.
//  style 'swing' : the page swings round the spine as one flat sheet (the older look).
//  speed         : 0.5 (slow) … 2 (quick); 1 is the normal speed. Every page turn in the app
//                  (calendar, Panchang book, PDF books) takes its time from turnMs().
//  The curl geometry below is plain maths (no DOM), so it can be tested.
// ============================================================================
import { useEffect, useState } from 'react';

export type PageTurnStyle = 'curl' | 'swing';
export interface PageTurnSetting {
  style: PageTurnStyle;
  speed: number;
}

const KEY = 'divyajyoti_page_turn_v1';
const CHANGED = 'dj:page-turn-changed';
export const PAGE_TURN_SPEED_MIN = 0.5;
export const PAGE_TURN_SPEED_MAX = 2;
export const DEFAULT_PAGE_TURN: PageTurnSetting = { style: 'curl', speed: 1 };

export const clampTurnSpeed = (v: number): number =>
  Number.isFinite(v) ? Math.min(PAGE_TURN_SPEED_MAX, Math.max(PAGE_TURN_SPEED_MIN, Math.round(v * 4) / 4)) : 1;

export function readPageTurn(): PageTurnSetting {
  try {
    const v = JSON.parse((typeof localStorage !== 'undefined' && localStorage.getItem(KEY)) || '{}') as Partial<PageTurnSetting>;
    return {
      style: v.style === 'swing' ? 'swing' : 'curl',
      speed: typeof v.speed === 'number' ? clampTurnSpeed(v.speed) : 1,
    };
  } catch {
    return { ...DEFAULT_PAGE_TURN };
  }
}

export function savePageTurn(patch: Partial<PageTurnSetting>): void {
  const next = { ...readPageTurn(), ...patch };
  next.speed = clampTurnSpeed(next.speed);
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* storage unavailable */
  }
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent(CHANGED, { detail: next }));
}

export function usePageTurn(): PageTurnSetting {
  const [s, setS] = useState(readPageTurn);
  useEffect(() => {
    const sync = (e: Event) => setS((e as CustomEvent<PageTurnSetting>).detail ?? readPageTurn());
    window.addEventListener(CHANGED, sync);
    return () => window.removeEventListener(CHANGED, sync);
  }, []);
  return s;
}

/** A turn's duration at the user's speed (base = the normal duration). */
export const turnMs = (baseMs: number, speed = readPageTurn().speed): number => Math.round(baseMs / clampTurnSpeed(speed));

// ── Curl geometry ──────────────────────────────────────────────────────────────
// The lower-right corner C of a page (width w, height h) is lifted to the point P. Paper folds
// along the line halfway between C and P (perpendicular to CP). Everything on C's side of that
// line is turned over: it is drawn mirrored across the fold, showing the back of the paper.
// Progress q runs 0 (flat) → 1 (the page has gone off the left edge).

export interface Pt {
  x: number;
  y: number;
}

export interface CurlPose {
  /** No fold yet (q ≈ 0). */
  flat: boolean;
  /** The page still lying flat (the part not lifted), as a clip polygon in px. */
  keep: Pt[];
  /** The lifted part, in the page's own coordinates (clip of the flap before mirroring). */
  lifted: Pt[];
  /** CSS matrix() that mirrors the page across the fold line. */
  mirror: string;
  /** A point on the fold and the unit normal pointing to the lifted side. */
  foldPoint: Pt;
  normal: Pt;
  /** Fold angle in degrees (direction of the normal, for shading strips). */
  normalDeg: number;
  /** How far the lifted corner has travelled across the page, px (for shadow sizes). */
  reach: number;
}

/** Where the corner is at progress q: it rises a little as it crosses, then lands off the left edge. */
export function curlCorner(q: number, w: number, h: number): Pt {
  const t = Math.min(1, Math.max(0, q));
  return { x: w - 2.05 * w * t, y: h - 0.32 * h * Math.sin(Math.PI * t) };
}

/** Keeps the part of a convex polygon where (p − a)·n ≤ 0 (side = -1) or ≥ 0 (side = 1). */
export function clipHalfPlane(poly: readonly Pt[], a: Pt, n: Pt, side: 1 | -1): Pt[] {
  const f = (p: Pt) => side * ((p.x - a.x) * n.x + (p.y - a.y) * n.y);
  const out: Pt[] = [];
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i];
    const q = poly[(i + 1) % poly.length];
    const fp = f(p);
    const fq = f(q);
    if (fp >= 0) out.push(p);
    if ((fp >= 0) !== (fq >= 0)) {
      const t = fp / (fp - fq);
      out.push({ x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t });
    }
  }
  return out;
}

export function curlPose(q: number, w: number, h: number): CurlPose {
  const c: Pt = { x: w, y: h };
  const p = curlCorner(q, w, h);
  const dx = c.x - p.x;
  const dy = c.y - p.y;
  const len = Math.hypot(dx, dy);
  const rect: Pt[] = [{ x: 0, y: 0 }, { x: w, y: 0 }, { x: w, y: h }, { x: 0, y: h }];
  if (len < 0.5) {
    return { flat: true, keep: rect, lifted: [], mirror: 'none', foldPoint: c, normal: { x: 1, y: 0 }, normalDeg: 0, reach: 0 };
  }
  const n: Pt = { x: dx / len, y: dy / len };
  const m: Pt = { x: (c.x + p.x) / 2, y: (c.y + p.y) / 2 };
  // Mirror across the line through m with direction u = (−n.y, n.x): R = I − 2 n nᵀ.
  const a = 1 - 2 * n.x * n.x;
  const b = -2 * n.x * n.y;
  const d = 1 - 2 * n.y * n.y;
  const e = m.x - (a * m.x + b * m.y);
  const f = m.y - (b * m.x + d * m.y);
  const r = (v: number) => Number(v.toFixed(5));
  return {
    flat: false,
    keep: clipHalfPlane(rect, m, n, -1),
    lifted: clipHalfPlane(rect, m, n, 1),
    mirror: `matrix(${r(a)}, ${r(b)}, ${r(b)}, ${r(d)}, ${r(e)}, ${r(f)})`,
    foldPoint: m,
    normal: n,
    normalDeg: (Math.atan2(n.y, n.x) * 180) / Math.PI,
    reach: len,
  };
}

export const polygonCss = (pts: readonly Pt[]): string =>
  pts.length < 3 ? 'polygon(0 0, 0 0, 0 0)' : `polygon(${pts.map((p) => `${p.x.toFixed(1)}px ${p.y.toFixed(1)}px`).join(', ')})`;
