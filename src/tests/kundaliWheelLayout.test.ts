import { describe, expect, it } from 'vitest';
import { isCrowded, layoutFitted, layoutWheel, spotBoxes, worstCover, type WheelBox, type WheelRoom } from '../components/jataka/look/wheelLayout';
import { mandalPoint } from '../core/jataka/kundaliLook';
import { calculateSiderealLongitudes } from '../core/astronomy/ephemeris';

const shared = (a: WheelBox, b: WheelBox) =>
  Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));

function sky(date: Date) {
  const p = calculateSiderealLongitudes(date);
  const list: Array<[string, number]> = [
    ['Surya', p.sun], ['Chandra', p.moon], ['Mangala', p.mars], ['Budha', p.mercury], ['Guru', p.jupiter],
    ['Shukra', p.venus], ['Shani', p.saturn], ['Rahu', p.rahu], ['Ketu', (p.rahu + 180) % 360],
  ];
  return list.map(([id, longitude]) => ({ id, longitude, labelWidth: 28 }));
}

describe('Places of the grahas on the Kundali wheel', () => {
  it('250 births from 1900 to 2150: true directions, and balls and names do not cover each other', () => {
    let crowded = 0;
    for (let i = 0; i < 250; i++) {
      const items = sky(new Date(Date.UTC(1900, 0, 1) + i * 364.7 * 864e5 + (i % 24) * 36e5));
      const room: WheelRoom = { ascendant: (i * 47.3) % 360, cx: 195, cy: 190, from: 22, to: 124, size: 11.5 };
      const spots = layoutWheel(items, room);
      const boxes = spots.map((s, k) => spotBoxes(s, items[k], room));
      let over = 0;
      spots.forEach((s, k) => {
        // on the ray of its own longitude
        const r = Math.hypot(s.x - room.cx, s.y - room.cy);
        const p = mandalPoint(items[k].longitude, room.ascendant, r, room.cx, room.cy);
        expect(Math.hypot(p.x - s.x, p.y - s.y)).toBeLessThan(0.001);
        for (let j = k + 1; j < spots.length; j++) {
          over = Math.max(over, shared(boxes[k].ball, boxes[j].ball), shared(boxes[k].ball, boxes[j].label), shared(boxes[k].label, boxes[j].ball), shared(boxes[k].label, boxes[j].label));
        }
      });
      if (over > 25) crowded++;
    }
    expect(crowded).toBeLessThanOrEqual(12);
  });
  it('gem wheel: the middle plate gives way when many grahas stand together', () => {
    // 5 Feb 1962: eight grahas in and near Makara
    expect(isCrowded(sky(new Date(Date.UTC(1962, 1, 5, 0, 20))).map((p) => p.longitude))).toBe(true);
    expect(isCrowded(sky(new Date(Date.UTC(1995, 7, 14, 4, 55))).map((p) => p.longitude))).toBe(false);
  });
  it('no graha hides another, also when eight stand together: the balls get smaller', () => {
    const covers: number[] = [];
    const dates = [Date.UTC(1962, 1, 5, 0, 20), Date.UTC(1962, 1, 4, 20), Date.UTC(2000, 4, 4, 7, 20), ...Array.from({ length: 150 }, (_, i) => Date.UTC(1900, 0, 1) + i * 608.3 * 864e5 + (i % 24) * 36e5)];
    dates.forEach((ms, i) => {
      const items = sky(new Date(ms));
      const full = isCrowded(items.map((p) => p.longitude));
      const room = { ascendant: (i * 47.3) % 360, cx: 195, cy: 203, from: full ? 20 : 47, to: 126, labelHeight: 13.5 };
      const { spots, size } = layoutFitted(items, room, [15, 13.4, 12, 10.9]);
      for (let a = 0; a < 9; a++) for (let b = a + 1; b < 9; b++) expect(Math.hypot(spots[a].x - spots[b].x, spots[a].y - spots[b].y), new Date(ms).toISOString()).toBeGreaterThan(size * 1.25);
      covers.push(worstCover(spots, items, { ...room, size }));
    });
    expect(covers.filter((c) => c > 60).length).toBeLessThanOrEqual(8);
  });
});
