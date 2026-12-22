// Where the grahas stand on a wheel so that every ball and every name can be read.
// The direction is always the true longitude; only the distance from the centre (which means nothing
// in a chart) and the side on which the name stands are chosen here.
import { mandalPoint } from '../../../core/jataka/kundaliLook';

export interface WheelItem {
  id: string;
  longitude: number;
  /** Width of the name in the units of the picture. */
  labelWidth: number;
}

export interface WheelBox {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

export interface WheelSpot {
  id: string;
  x: number;
  y: number;
  /** Centre of the name. */
  labelX: number;
  labelY: number;
}

export interface WheelRoom {
  ascendant: number;
  cx: number;
  cy: number;
  /** Nearest and farthest distance from the centre for the middle of a ball. */
  from: number;
  to: number;
  /** Radius of a ball. */
  size: number;
  labelHeight?: number;
  /** Places that are better kept free (a temple, the middle of the wheel). */
  keepFree?: readonly WheelBox[];
}

const shared = (a: WheelBox, b: WheelBox) =>
  Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));

interface Choice extends WheelSpot {
  ball: WheelBox;
  label: WheelBox;
  own: number;
}

/** Ball boxes and name boxes of a layout, for tests. */
export function spotBoxes(s: WheelSpot, item: WheelItem, room: WheelRoom): { ball: WheelBox; label: WheelBox } {
  const h = (room.labelHeight ?? 13) / 2;
  const w = item.labelWidth / 2;
  return {
    ball: { x0: s.x - room.size, x1: s.x + room.size, y0: s.y - room.size, y1: s.y + room.size },
    label: { x0: s.labelX - w, x1: s.labelX + w, y0: s.labelY - h, y1: s.labelY + h },
  };
}

function choicesOf(item: WheelItem, room: WheelRoom): Choice[] {
  const out: Choice[] = [];
  const { cx, cy, size } = room;
  const h = room.labelHeight ?? 13;
  const steps = size < 12 ? 24 : 14;
  for (let k = 0; k <= steps; k++) {
    const r = room.to - ((room.to - room.from) * k) / steps;
    const p = mandalPoint(item.longitude, room.ascendant, r, cx, cy);
    const sides: Array<[number, number, number]> = [
      [0, size + h / 2 + 1, 0],
      [0, -size - h / 2 - 1, 6],
      [size + item.labelWidth / 2 + 1.5, 0, 9],
      [-size - item.labelWidth / 2 - 1.5, 0, 9],
    ];
    for (const [dx, dy, cost] of sides) {
      const spot: WheelSpot = { id: item.id, x: p.x, y: p.y, labelX: p.x + dx, labelY: p.y + dy };
      const boxes = spotBoxes(spot, item, room);
      // A name must stay inside the ring
      const far = Math.max(
        ...[boxes.label.x0, boxes.label.x1].flatMap((x) => [boxes.label.y0, boxes.label.y1].map((y) => Math.hypot(x - cx, y - cy)))
      );
      let own = cost + (k * 8.4) / steps + Math.max(0, far - room.to - size - 1) * 60;
      for (const f of room.keepFree ?? []) own += (shared(boxes.ball, f) + shared(boxes.label, f)) * 0.12;
      out.push({ ...spot, ...boxes, own });
    }
  }
  return out;
}

const clash = (a: Choice, b: Choice) =>
  shared(a.ball, b.ball) * 4 + shared(a.ball, b.label) * 3 + shared(a.label, b.ball) * 3 + shared(a.label, b.label) * 3;

/** True when five or more bodies stand within 32 degrees: the wheel then needs its middle for them. */
export function isCrowded(longitudes: readonly number[]): boolean {
  return longitudes.some((a) => longitudes.filter((b) => (((b - a) % 360) + 360) % 360 <= 32).length >= 5);
}

/** Places for all the grahas of a wheel. The same chart always gives the same picture. */
export function layoutWheel(items: readonly WheelItem[], room: WheelRoom): WheelSpot[] {
  const all = items.map((it) => choicesOf(it, room));
  const best = (start: number): { pick: number[]; cost: number } => {
    const pick = items.map((_, i) => ((start * 7 + i * start * 3) % 15) * 4);
    let cost = Infinity;
    for (let pass = 0; pass < 8; pass++) {
      for (let i = 0; i < items.length; i++) {
        let low = Infinity;
        all[i].forEach((c, n) => {
          let v = c.own;
          for (let j = 0; j < items.length && v < low; j++) if (j !== i) v += clash(c, all[j][pick[j]]);
          if (v < low) {
            low = v;
            pick[i] = n;
          }
        });
      }
      let sum = 0;
      for (let i = 0; i < items.length; i++) {
        sum += all[i][pick[i]].own;
        for (let j = i + 1; j < items.length; j++) sum += clash(all[i][pick[i]], all[j][pick[j]]);
      }
      if (sum >= cost - 0.01) break;
      cost = sum;
    }
    return { pick, cost };
  };
  let top = best(0);
  for (let s = 1; s < 6 && top.cost > items.length * 12; s++) {
    const next = best(s);
    if (next.cost < top.cost) top = next;
  }
  return top.pick.map((n, i) => {
    const { id, x, y, labelX, labelY } = all[i][n];
    return { id, x, y, labelX, labelY };
  });
}

/** How badly the worst pair of a layout covers each other: 0 = every ball and name is free. */
export function worstCover(spots: readonly WheelSpot[], items: readonly WheelItem[], room: WheelRoom): number {
  const boxes = spots.map((s, i) => spotBoxes(s, items[i], room));
  let worst = 0;
  for (let i = 0; i < spots.length; i++) {
    for (let j = i + 1; j < spots.length; j++) {
      const near = 2 * room.size - Math.hypot(spots[i].x - spots[j].x, spots[i].y - spots[j].y);
      worst = Math.max(worst, near > 0 ? near * 8 : 0, shared(boxes[i].ball, boxes[j].label), shared(boxes[i].label, boxes[j].ball), shared(boxes[i].label, boxes[j].label));
    }
  }
  return worst;
}

/** Layout with balls as large as they can be: many grahas side by side get smaller ones, so that none hides another. */
export function layoutFitted(items: readonly WheelItem[], room: Omit<WheelRoom, 'size'>, sizes: readonly number[]): { spots: WheelSpot[]; size: number } {
  let best: { spots: WheelSpot[]; size: number } | undefined;
  let low = Infinity;
  for (const size of sizes) {
    const r = { ...room, size };
    const spots = layoutWheel(items, r);
    const cover = worstCover(spots, items, r);
    if (cover < low * 0.8) {
      best = { spots, size };
      low = cover;
    }
    if (cover <= 24) break;
  }
  return best!;
}
