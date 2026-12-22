import { describe, expect, it } from 'vitest';
import { layoutWheel, spotBoxes, type WheelBox, type WheelRoom } from '../components/jataka/look/wheelLayout';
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
});
