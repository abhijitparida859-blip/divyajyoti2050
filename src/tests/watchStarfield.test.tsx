import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  createOrbitStars,
  createStars,
  driftStars,
  meteorAlpha,
  nextMeteorDelay,
  seededRandom,
  spawnMeteor,
  starAlpha,
  starCountFor,
  starPosition,
  stepMeteor,
} from '../core/ui/starfield';

// Live stars and shooting stars around the Planner's 3D watch (owner, 14 Dec 2026).

describe('starfield maths', () => {
  it('the same seed gives the same sky', () => {
    expect(createStars(27, 20)).toEqual(createStars(27, 20));
    expect(createStars(27, 20)).not.toEqual(createStars(28, 20));
  });

  it('star count follows the card size within 14 to 70', () => {
    expect(starCountFor(100, 100)).toBe(14);
    expect(starCountFor(390, 650)).toBe(70);
    expect(starCountFor(300, 200)).toBe(23);
  });

  it('drifting stars stay inside the card and twinkle between 45% and 100% of their light', () => {
    const stars = createStars(5, 40);
    for (let i = 0; i < 500; i++) driftStars(stars, 0.5);
    for (const s of stars) {
      expect(s.x).toBeGreaterThanOrEqual(0);
      expect(s.x).toBeLessThan(1);
      expect(s.y).toBeGreaterThanOrEqual(0);
      expect(s.y).toBeLessThan(1);
      for (const t of [0, 0.7, 3.1, 9]) {
        const a = starAlpha(s, t);
        expect(a).toBeGreaterThanOrEqual(s.base * 0.45 - 1e-9);
        expect(a).toBeLessThanOrEqual(s.base + 1e-9);
      }
    }
  });

  it('ring stars circle the dial outside its edge', () => {
    const focus = { x: 195, y: 144, r: 128 };
    const ring = createOrbitStars(27, 24);
    for (let k = 0; k < 3; k++) {
      for (const s of ring) {
        const p = starPosition(s, 390, 650, focus);
        const d = Math.hypot(p.x - focus.x, p.y - focus.y) / focus.r;
        expect(d).toBeGreaterThanOrEqual(1.05 - 1e-9);
        expect(d).toBeLessThanOrEqual(1.6 + 1e-9);
      }
      driftStars(ring, 20);
    }
    // they all turn the same way
    const before = ring.map(s => s.orbit!.a);
    driftStars(ring, 1);
    ring.forEach((s, i) => expect((s.orbit!.a - before[i] + Math.PI * 2) % (Math.PI * 2)).toBeGreaterThan(0));
  });

  it('a shooting star every 3.5–8 s, it fades in and out and ends', () => {
    const rnd = seededRandom(3);
    for (let i = 0; i < 50; i++) {
      const d = nextMeteorDelay(rnd);
      expect(d).toBeGreaterThanOrEqual(3.5);
      expect(d).toBeLessThanOrEqual(8);
    }
    const m = spawnMeteor(rnd, 390, 650);
    expect(meteorAlpha(m)).toBe(0);
    let alive = true;
    let steps = 0;
    while (alive && steps < 200) {
      alive = stepMeteor(m, 1 / 30);
      steps++;
    }
    expect(alive).toBe(false);
    expect(steps).toBeLessThan(60);
  });

  it('beside the watch, a shooting star never crosses the dial', () => {
    const rnd = seededRandom(11);
    const focus = { x: 195, y: 144, r: 128 };
    for (let i = 0; i < 200; i++) {
      const m = spawnMeteor(rnd, 390, 650, focus);
      do {
        const tailX = m.x - m.dx * m.tail;
        const tailY = m.y - m.dy * m.tail;
        for (const [x, y] of [
          [m.x, m.y],
          [tailX, tailY],
        ]) {
          expect(Math.hypot(x - focus.x, y - focus.y)).toBeGreaterThan(focus.r * 0.98);
        }
      } while (stepMeteor(m, 1 / 30));
    }
  });
});

describe('watch card', () => {
  it('has the live sky behind the dial, hidden from screen readers and never catching taps', () => {
    const watch = readFileSync('src/components/todo/VedicWatch3D.tsx', 'utf8');
    expect(watch).toContain('<StarfieldCanvas seed={27} testId="vedic-watch-starfield" focusRef={dialRef} />');
    const canvas = readFileSync('src/components/common/StarfieldCanvas.tsx', 'utf8');
    expect(canvas).toContain('aria-hidden="true"');
    expect(canvas).toContain('pointer-events-none');
    // battery: stops off screen, in the background and under a full window (pageLife.ts, phoneSpeed.test.tsx),
    // holds still for Lite and reduced motion
    expect(canvas).toContain('frameLoop(');
    expect(canvas).toContain('watchSeen(canvas');
    expect(canvas).toContain("'data-dj-motion') === 'calm'");
    expect(canvas).toContain('prefers-reduced-motion');
    expect(canvas).toContain("getPropertyValue('--dj-star')");
  });
});
