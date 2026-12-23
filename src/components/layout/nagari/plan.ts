// ============================================================================
//  DIVYA NAGARI, THE PLAN — where the four islands and the 24 things stand (Services page).
//  Pure numbers, no 3D code: the 3D city (city.ts), the still pictures and the touch buttons all
//  read their places here, so a name always stands under its thing.
//  World: x to the right, z towards the viewer, y up. The camera looks down at EL and has no
//  perspective, so a point of the screen is  u = x,  v = y·cos(EL) − z·sin(EL).
// ============================================================================
import type { SevaIconId } from '../SevaIcons';

export const EL = 0.76;
const SIN = Math.sin(EL);
const COS = Math.cos(EL);

/** Radius of a round island and of the ring its things stand on (small islands: closer). */
export const ISLE_R = 4.35;
/** Height of a usual thing, for the room above it. */
const THING_H = 2.75;

export type Shape = 'tall' | 'wide';
export interface XZ { x: number; z: number }
export interface Box {
  w: number;
  h: number;
  /** px covered by the search bar above and the strip or chips below. */
  top: number;
  bottom: number;
}
/** What the middle of the free room looks at, and px for one unit. */
export interface Cam { u: number; v: number; unit: number }
export interface IsleView {
  cam: Cam;
  /** Half sizes of the long island. */
  rx: number;
  rz: number;
  items: XZ[];
  /** Room of one thing with its name, in units. */
  colW: number;
  rowV: number;
}
export interface Plan {
  shape: Shape;
  /** Middle of each island on the first picture. */
  isles: XZ[];
  /** Places on the round island. */
  rings: XZ[][];
  overview: Cam;
  views: IsleView[];
}

const ISLES: Record<Shape, XZ[]> = {
  tall: [{ x: -2.8, z: -11.6 }, { x: 3.2, z: -3.9 }, { x: -3, z: 3.9 }, { x: 3, z: 11.8 }],
  wide: [{ x: -14.4, z: -1.7 }, { x: -4.8, z: 1.7 }, { x: 4.8, z: -1.7 }, { x: 14.4, z: 1.7 }],
};

/** The part of the world shown by the first picture (u from left to right, v from bottom to top). */
export function overviewBounds(shape: Shape): { u0: number; u1: number; v0: number; v1: number } {
  const p = ISLES[shape];
  const r = ISLE_R + 0.6;
  return {
    u0: Math.min(...p.map((q) => q.x)) - r,
    u1: Math.max(...p.map((q) => q.x)) + r,
    v0: Math.min(...p.map((q) => -q.z)) * SIN - r * SIN - 0.75,
    v1: Math.max(...p.map((q) => -q.z)) * SIN + r * SIN + 1.1,
  };
}

/** Seven or eight things: the first in the middle, the others round it. */
export function ringOf(n: number): XZ[] {
  const middle = n > 6;
  const k = middle ? n - 1 : n;
  const r = middle ? 2.95 : 2.35;
  return Array.from({ length: n }, (_, i) => {
    if (middle && i === 0) return { x: 0, z: 0 };
    const a = ((i - (middle ? 1 : 0)) / k) * Math.PI * 2 + (k % 2 ? 0 : Math.PI / k);
    return { x: r * Math.sin(a), z: r * Math.cos(a) };
  });
}

const ROWS: Record<Shape, Record<number, number[]>> = {
  tall: { 4: [2, 2], 5: [2, 1, 2], 7: [2, 3, 2], 8: [3, 2, 3] },
  wide: { 4: [4], 5: [5], 7: [4, 3], 8: [4, 4] },
};

function viewOf(rows: number[], box: Box): IsleView {
  const most = Math.max(...rows);
  const free = Math.max(120, box.h - box.top - box.bottom);
  const colW = most > 2 ? 3.75 : 4.6;
  const width = most * colW + 0.7;
  // Rows as far from each other as the room allows, never closer than a thing and two lines of its name
  const heightAt = (gap: number) => (rows.length * gap + 2.9) * SIN + 0.9;
  let unit = Math.min(box.w / width, free / heightAt(5.6), 62);
  const gap = Math.max(5.6, Math.min(7, ((free / unit - 0.9) / SIN - 2.9) / rows.length));
  unit = Math.min(unit, free / heightAt(gap));
  const items = rows.flatMap((c, r) => Array.from({ length: c }, (_, j) => ({ x: (j - (c - 1) / 2) * colW, z: (r - (rows.length - 1) / 2) * gap - 0.35 })));
  return { cam: { u: 0, v: -0.2, unit }, rx: (most * colW) / 2 + (most > 2 ? 0.35 : 0.6), rz: (rows.length * gap) / 2 + 1.45, items, colW, rowV: gap * SIN };
}

export function planFor(box: Box, counts: readonly number[]): Plan {
  const free = Math.max(120, box.h - box.top - box.bottom);
  const cam = (shape: Shape): Cam => {
    const b = overviewBounds(shape);
    return { u: (b.u0 + b.u1) / 2, v: (b.v0 + b.v1) / 2, unit: Math.min(box.w / (b.u1 - b.u0 - 0.6), free / (b.v1 - b.v0), 44) };
  };
  const tall = cam('tall');
  const wide = cam('wide');
  const shape: Shape = wide.unit > tall.unit ? 'wide' : 'tall';
  // The long island may lie across although the city stands upright, and the other way round
  const views = counts.map((n) => {
    const [a, b, one] = [ROWS.tall[n] ?? [n], ROWS.wide[n] ?? [n], [n]].map((rows) => viewOf(rows, box));
    const best = b.cam.unit > a.cam.unit * 1.05 ? b : a;
    // A phone held across: all in one row
    return one.cam.unit > best.cam.unit * 1.2 ? one : best;
  });
  return { shape, isles: ISLES[shape], rings: counts.map(ringOf), overview: shape === 'wide' ? wide : tall, views };
}

/** Screen place (px of the box) of a point of the world. */
export function toPx(cam: Cam, box: Box, x: number, y: number, z: number): { x: number; y: number } {
  const mid = box.top + (box.h - box.top - box.bottom) / 2;
  return { x: box.w / 2 + (x - cam.u) * cam.unit, y: mid - (y * COS - z * SIN - cam.v) * cam.unit };
}

/** Where each island stands and how far it is opened (0 round, 1 long). An open one pushes the others out of sight. */
export function poseOf(plan: Plan, focus: number | null): Array<XZ & { m: number }> {
  if (focus === null) return plan.isles.map((p) => ({ ...p, m: 0 }));
  const o = plan.isles[focus];
  return plan.isles.map((p, i) => (i === focus ? { x: 0, z: 0, m: 1 } : { x: (p.x - o.x) * 4.2, z: (p.z - o.z) * 4.2, m: 0 }));
}

/** Point of the shore at angle `a` for half sizes 1: a circle, or (opened, m = 1) a rounded rectangle with room in its corners. */
export function shore(a: number, m: number): XZ {
  const e = 2 / (2 + 2.2 * m);
  const f = (n: number) => Math.sign(n) * Math.abs(n) ** e;
  return { x: f(Math.sin(a)), z: f(Math.cos(a)) };
}

export interface ThingSpot { id: SevaIconId; left: number; top: number; width: number; height: number; label: number }

/** Buttons over the things of an open island: a box over the thing, `label` = px from its top to the name. */
export function thingSpots(view: IsleView, ids: readonly SevaIconId[], box: Box): ThingSpot[] {
  const w = view.colW * view.cam.unit - 4;
  const h = view.rowV * view.cam.unit - 2;
  const up = Math.min(THING_H * 1.18 * COS, view.rowV * 0.62) * view.cam.unit;
  return view.items.map((p, i) => {
    const foot = toPx(view.cam, box, p.x, 0, p.z + 1.28);
    return { id: ids[i], left: foot.x - w / 2, top: foot.y - up, width: w, height: h, label: up };
  });
}

/** Round buttons over the islands of the first picture. */
export function isleSpots(plan: Plan, box: Box): Array<{ left: number; top: number; width: number; height: number }> {
  const u = plan.overview.unit;
  return plan.isles.map((p) => {
    const c = toPx(plan.overview, box, p.x, 0, p.z);
    const w = 2 * ISLE_R * u;
    const h = 2 * ISLE_R * SIN * u;
    return { left: c.x - w / 2, top: c.y - h / 2, width: w, height: h };
  });
}
