// ============================================================================
//  PAGE TURN — how the calendar's month pages and every book (Panchang book, PDF books, FlowBook) turn (Settings → Page turn).
//  style 'curl'  : the page bends like paper. A button turn lifts its lower corner; under the finger it is
//                  lifted where it is held (upper corner, lower corner or the edge) and follows the finger.
//  style 'swing' : the page swings round the spine as one flat sheet (two-page spreads always swing).
//  style 'slide' : the page slides away sideways, nothing else moves: the lightest, for older phones.
//  edgeTap       : a tap on the left or right edge of a full-screen book turns the page.
//  speed         : 0.5 (slow) … 2 (quick); 1 is the normal speed. Every page turn in the app
//                  (calendar, Panchang book, PDF books) takes its time from turnMs().
//  The curl geometry below is plain maths (no DOM), so it can be tested.
// ============================================================================
import { useEffect, useState } from 'react';

export const PAGE_TURN_STYLES = ['curl', 'swing', 'slide'] as const;
export type PageTurnStyle = (typeof PAGE_TURN_STYLES)[number];
export interface PageTurnSetting {
  style: PageTurnStyle;
  speed: number;
  edgeTap: boolean;
}

const KEY = 'divyajyoti_page_turn_v1';
const CHANGED = 'dj:page-turn-changed';
export const PAGE_TURN_SPEED_MIN = 0.5;
export const PAGE_TURN_SPEED_MAX = 2;
export const DEFAULT_PAGE_TURN: PageTurnSetting = { style: 'curl', speed: 1, edgeTap: true };

export const clampTurnSpeed = (v: number): number =>
  Number.isFinite(v) ? Math.min(PAGE_TURN_SPEED_MAX, Math.max(PAGE_TURN_SPEED_MIN, Math.round(v * 4) / 4)) : 1;

export function readPageTurn(): PageTurnSetting {
  try {
    const v = JSON.parse((typeof localStorage !== 'undefined' && localStorage.getItem(KEY)) || '{}') as Partial<PageTurnSetting>;
    return {
      style: PAGE_TURN_STYLES.find((x) => x === v.style) ?? DEFAULT_PAGE_TURN.style,
      speed: typeof v.speed === 'number' ? clampTurnSpeed(v.speed) : 1,
      edgeTap: v.edgeTap !== false,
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

/** How long a page moves by itself, for each style (`baseMs` = the plain swing). */
export const styleMs = (baseMs: number, style: PageTurnStyle): number => baseMs * (style === 'curl' ? 1.15 : style === 'slide' ? 0.7 : 1);

/** Let go by the finger: the rest of the way takes as long as it needs, less after a quick flick. */
export function restMs(restPx: number, fullMs: number, spanPx: number, speedPxPerMs: number): number {
  const calm = (Math.max(0, restPx) / Math.max(1, spanPx)) * fullMs;
  const flick = restPx / Math.max(0.05, Math.abs(speedPxPerMs) * 0.9);
  return Math.max(140, Math.min(calm, flick < calm ? Math.max(flick, calm * 0.45) : calm));
}

// ── Curl geometry ──────────────────────────────────────────────────────────────
// A point C of the page's right edge (width w, height h; the lower corner unless the finger holds
// another one) is lifted to the point P. Paper folds along the line halfway between C and P
// (perpendicular to CP). Everything on C's side of that line is turned over: it is drawn mirrored
// across the fold, showing the back of the paper.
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

/** The point of the page's free edge that is held, and where the finger has taken it. */
export interface CurlGrip {
  /** Height of that point on the page (0 = upper corner, h = lower corner). */
  y0: number;
  /** How far the finger has moved it up (−) or down (+), px. */
  dy: number;
  /** A bend of its own in the middle of the way, so a corner never folds dead straight (px). */
  lift: number;
}

/** A button turn: the lower corner, lifted a little as it crosses. */
const buttonGrip = (h: number): CurlGrip => ({ y0: h, dy: 0, lift: -0.32 * h });

/** Where the held point is at progress q: from the right edge across the page, gone past the left edge at 1. */
export function curlCorner(q: number, w: number, h: number, grip: CurlGrip = buttonGrip(h)): Pt {
  const t = Math.min(1, Math.max(0, q));
  const x = w - 2.05 * w * t;
  // Bound at the spine: the point cannot go farther from it than the paper is wide.
  const reach = Math.sqrt(Math.max(0, w * w - x * x));
  const up = grip.dy + grip.lift * Math.sin(Math.PI * t);
  return { x, y: grip.y0 + Math.min(reach, Math.max(-reach, up)) };
}

/** A finger on a curling page: how far the turn is, and where the page is held. All in px from the page's corner. */
export function curlHold(o: { dir: 'next' | 'prev'; w: number; h: number; x0: number; y0: number; x: number; y: number }): { p: number; grip: CurlGrip } {
  const { dir, w, h, x0, y0, x, y } = o;
  const moved = Math.abs(x - x0);
  // The page starts from its own edge and soon lies under the finger.
  const near = Math.min(1, moved / (w * (dir === 'next' ? 0.35 : 0.45)));
  const k = near * near * (3 - 2 * near);
  const own = dir === 'next' ? w - moved : -1.05 * w + moved;
  const at = Math.min(w, Math.max(-1.05 * w, own * (1 - k) + x * k));
  const q = (w - at) / (2.05 * w);
  const where = y0 / Math.max(1, h);
  const grip: CurlGrip =
    where > 0.62 ? { y0: h, dy: y - y0, lift: -0.2 * h } : where < 0.25 ? { y0: 0, dy: y - y0, lift: 0.2 * h } : { y0: Math.min(h, Math.max(0, y0)), dy: y - y0, lift: 0 };
  return { p: dir === 'next' ? q : 1 - q, grip };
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

export function curlPose(q: number, w: number, h: number, grip: CurlGrip = buttonGrip(h)): CurlPose {
  const c: Pt = { x: w, y: grip.y0 };
  const p = curlCorner(q, w, h, grip);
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

/** The elements of a curling page: the part lying flat, the folded-over flap and their shading. */
export interface CurlElements {
  keep: HTMLElement | null;
  flap: HTMLElement | null;
  flapShade?: HTMLElement | null;
  foldShade?: HTMLElement | null;
}

/** Draws one frame of the paper curl at progress q (0 flat → 1 gone off the left edge). */
export function applyCurl(els: CurlElements, q: number, w: number, h: number, grip?: CurlGrip): CurlPose {
  const pose = curlPose(q, w, h, grip);
  if (els.keep) {
    els.keep.style.transform = 'none';
    els.keep.style.clipPath = polygonCss(pose.keep);
  }
  const angle = `${((Math.atan2(pose.normal.x, -pose.normal.y) * 180) / Math.PI).toFixed(1)}deg`;
  if (els.flap) {
    els.flap.style.transform = pose.flat ? 'none' : pose.mirror;
    els.flap.style.clipPath = polygonCss(pose.lifted);
    els.flap.style.visibility = pose.flat || pose.lifted.length < 3 ? 'hidden' : 'visible';
  }
  // Light on the back of the paper: bright at the fold, darker toward the lifted corner.
  if (els.flapShade) {
    els.flapShade.style.background = `linear-gradient(${angle}, rgb(255 255 255 / 0.35), rgb(0 0 0 / 0.04) 45%, rgb(0 0 0 / 0.2))`;
  }
  // The part still lying flat darkens a little toward the fold.
  if (els.foldShade) {
    const k = Math.min(1, pose.reach / Math.max(1, w * 0.6));
    els.foldShade.style.background = `linear-gradient(${angle}, rgb(0 0 0 / 0) 55%, rgb(0 0 0 / ${(0.22 * k).toFixed(3)}))`;
  }
  return pose;
}

/** Ease for an automatic curl: slow lift, quick middle, soft landing. */
export const curlEase = (t: number): number => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
