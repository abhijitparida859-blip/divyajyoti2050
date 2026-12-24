// ============================================================================
//  BOOK FLIP — pure maths for the Panchang book's page turn (no DOM, testable)
//  A turning page ("leaf") swings round the spine like a real paper page:
//  • Phone (one page): the spine is the page's left edge. "Next" lifts the
//    current page off to the left and shows the next one under it; "Previous"
//    brings the earlier page back in from the left over the current one.
//  • Tablet (two pages): the spine is between the pages. "Next" turns the right
//    page over to the left (its back is the next left page); "Previous" turns
//    the left page over to the right.
//  Progress p runs 0 → 1; the leaf angle, the shading and the shadow it casts
//  on the paper below all follow from p.
// ============================================================================

export type FlipDir = 'next' | 'prev';

export interface BookFlip {
  id: number;
  dir: FlipDir;
  /** First page of the view the turn starts from. */
  from: number;
  /** First page of the view the turn ends on. */
  to: number;
  /** 'auto' = buttons / keys / contents (animated); 'drag' = follows the finger. */
  mode: 'auto' | 'drag';
  /** A quicker turn when several pages are turned in a row. */
  quick?: boolean;
}

/** A page index, or null for a blank sheet (e.g. the back of a single page). */
export type SheetPage = number | null;

export interface FlipLayout {
  /** Pages lying still under the leaf (1 column on phones, 2 on tablets). */
  base: SheetPage[];
  /** Grid column (0-based) the leaf starts on. */
  leafCol: number;
  /** Page on the face of the leaf we see first, and on its back. */
  front: SheetPage;
  back: SheetPage;
  /** Column of the base uncovered as the leaf lifts away, and (tablet) the one it lands on. */
  revealedCol: number;
  landingCol: number | null;
  /** True when the spine is on the right edge of the leaf (tablet, previous). */
  hingeRight: boolean;
}

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const sheet = (i: number, total: number): SheetPage => (i >= 0 && i < total ? i : null);

export function flipLayout(flip: Pick<BookFlip, 'dir' | 'from' | 'to'>, total: number, spread: boolean): FlipLayout {
  const { dir, from, to } = flip;
  if (!spread) {
    return dir === 'next'
      ? { base: [sheet(to, total)], leafCol: 0, front: sheet(from, total), back: null, revealedCol: 0, landingCol: null, hingeRight: false }
      : { base: [sheet(from, total)], leafCol: 0, front: sheet(to, total), back: null, revealedCol: 0, landingCol: null, hingeRight: false };
  }
  return dir === 'next'
    ? {
        base: [sheet(from, total), sheet(to + 1, total)],
        leafCol: 1,
        front: sheet(from + 1, total),
        back: sheet(to, total),
        revealedCol: 1,
        landingCol: 0,
        hingeRight: false,
      }
    : {
        base: [sheet(to, total), sheet(from + 1, total)],
        leafCol: 0,
        front: sheet(from, total),
        back: sheet(to + 1, total),
        revealedCol: 0,
        landingCol: 1,
        hingeRight: true,
      };
}

/** The sliding turn (Settings → Page turn → Slides): the views lying still and on the moving sheet. */
export function slideLayout(flip: Pick<BookFlip, 'dir' | 'from' | 'to'>, total: number, spread: boolean): { base: SheetPage[]; moving: SheetPage[] } {
  const view = (i: number): SheetPage[] => (spread ? [sheet(i, total), sheet(i + 1, total)] : [sheet(i, total)]);
  // Next: the open view slides off to the left. Previous: the earlier one slides back in over it.
  return flip.dir === 'next' ? { base: view(flip.to), moving: view(flip.from) } : { base: view(flip.from), moving: view(flip.to) };
}

/** Where the sliding sheet is at progress p: 0 = over the page, -1 = gone to the left. */
export const slideAt = (p: number, dir: FlipDir): number => -clamp01(dir === 'next' ? p : 1 - p);

export interface FlipPose {
  /** CSS rotateY in degrees for the leaf. */
  rotateDeg: number;
  /** How far the leaf has swung from the column it started on, 0–180°. */
  theta: number;
  /** Darkening of the leaf's faces (strongest when it stands upright). */
  leafShade: number;
  /** Shadow on the uncovered page: position from the spine (in page widths, as the eye sees it) and strength. */
  castX: number;
  castOpacity: number;
  /** Tablet: shadow on the page the leaf is about to land on. */
  landX: number;
  landOpacity: number;
}

/**
 * `depth` is the CSS perspective in page widths. A sheet standing up is nearer to the eye, so its free
 * edge is seen further from the middle of the view than it lies: the shadow has to start there too.
 */
export function flipPose(p: number, dir: FlipDir, spread: boolean, depth = Infinity): FlipPose {
  const t = clamp01(p);
  // Phone "previous" comes back in: the leaf starts turned over (180°) and lands flat (0°).
  const theta = spread ? 180 * t : 180 * (dir === 'next' ? t : 1 - t);
  const sign = spread && dir === 'prev' ? 1 : -1;
  const rad = (theta * Math.PI) / 180;
  const cos = Math.cos(rad);
  const upright = theta < 90;
  const eye = spread ? 0 : 0.5;
  const seen = (x: number, z: number) => eye + (x - eye) * (depth > z * 1.2 && depth < Infinity ? depth / (depth - z) : 1);
  return {
    rotateDeg: sign * theta,
    theta,
    leafShade: Math.sin(rad),
    castX: upright ? seen(cos, Math.sin(rad)) : seen(0, 1),
    castOpacity: upright ? Math.min(1, theta / 18) : Math.max(0, 1 - (theta - 90) / 50),
    landX: spread && !upright ? -seen(cos, Math.sin(rad)) : 0,
    landOpacity: spread && !upright ? Math.min(1, (theta - 90) / 20) : 0,
  };
}

/** Easing per turn: on phones half of the swing is off the page, so that half goes faster. */
export function flipEase(t: number, dir: FlipDir, spread: boolean): number {
  const x = clamp01(t);
  if (spread) return -(Math.cos(Math.PI * x) - 1) / 2; // ease-in-out
  return dir === 'next'
    ? 1 - Math.cos((Math.PI * x) / 2) // lifts gently, swings off quickly
    : Math.sin((Math.PI * x) / 2); // swings in quickly, lands gently
}

/** Duration (ms) of a button / key turn. */
export function flipDurationMs(spread: boolean, quick?: boolean): number {
  if (quick) return spread ? 440 : 360;
  return spread ? 760 : 600;
}

/** After the finger lets go: finish the turn or let the page fall back (p = share of the way the finger has gone). */
export function shouldCompleteDrag(p: number, velocityPxPerMs: number): boolean {
  if (p >= 0.33) return true;
  return p > 0.04 && velocityPxPerMs > 0.45;
}
