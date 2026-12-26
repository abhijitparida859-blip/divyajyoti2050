// Panchang book page turn: which pages sit under / on the turning leaf, how it swings,
// and the paper-sound preference.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { flipDurationMs, flipEase, flipLayout, flipPose, shouldCompleteDrag } from '../components/panjika/bookFlip';
import { isPageTurnSoundOn, setPageTurnSoundOn } from '../core/audio/pageTurnSound';

describe('flipLayout — pages under and on the leaf', () => {
  it('phone, next: current page lifts off, next page lies under it', () => {
    const l = flipLayout({ dir: 'next', from: 3, to: 4 }, 14, false);
    expect(l.base).toEqual([4]);
    expect(l.front).toBe(3);
    expect(l.back).toBeNull();
    expect(l.leafCol).toBe(0);
    expect(l.hingeRight).toBe(false);
  });

  it('phone, previous: earlier page comes back over the current one', () => {
    const l = flipLayout({ dir: 'prev', from: 4, to: 3 }, 14, false);
    expect(l.base).toEqual([4]);
    expect(l.front).toBe(3);
  });

  it('tablet, next: right page turns over, its back is the next left page', () => {
    const l = flipLayout({ dir: 'next', from: 2, to: 4 }, 14, true);
    expect(l.base).toEqual([2, 5]);
    expect(l.leafCol).toBe(1);
    expect(l.front).toBe(3);
    expect(l.back).toBe(4);
    expect(l.revealedCol).toBe(1);
    expect(l.landingCol).toBe(0);
    expect(l.hingeRight).toBe(false);
  });

  it('tablet, previous: left page turns over to the right', () => {
    const l = flipLayout({ dir: 'prev', from: 4, to: 2 }, 14, true);
    expect(l.base).toEqual([2, 5]);
    expect(l.leafCol).toBe(0);
    expect(l.front).toBe(4);
    expect(l.back).toBe(3);
    expect(l.revealedCol).toBe(0);
    expect(l.landingCol).toBe(1);
    expect(l.hingeRight).toBe(true);
  });

  it('tablet, contents jump: lands exactly on the chosen spread', () => {
    const l = flipLayout({ dir: 'next', from: 0, to: 12 }, 14, true);
    expect(l.base).toEqual([0, 13]);
    expect(l.front).toBe(1);
    expect(l.back).toBe(12);
  });

  it('a page that does not exist is blank paper', () => {
    const l = flipLayout({ dir: 'next', from: 10, to: 12 }, 13, true);
    expect(l.base).toEqual([10, null]);
    expect(l.back).toBe(12);
  });
});

describe('flipPose — the swing', () => {
  it('phone next: flat at the start, turned over (-180°) at the end', () => {
    expect(flipPose(0, 'next', false).rotateDeg).toBeCloseTo(0);
    expect(flipPose(0.5, 'next', false).rotateDeg).toBeCloseTo(-90);
    expect(flipPose(1, 'next', false).rotateDeg).toBeCloseTo(-180);
  });

  it('phone previous: starts turned over and lands flat', () => {
    expect(flipPose(0, 'prev', false).rotateDeg).toBeCloseTo(-180);
    expect(flipPose(1, 'prev', false).rotateDeg).toBeCloseTo(0);
  });

  it('tablet previous swings the other way round the spine', () => {
    expect(flipPose(0.5, 'prev', true).rotateDeg).toBeCloseTo(90);
    expect(flipPose(1, 'prev', true).rotateDeg).toBeCloseTo(180);
    expect(flipPose(1, 'next', true).rotateDeg).toBeCloseTo(-180);
  });

  it('shading is strongest upright and gone when the page lies flat', () => {
    expect(flipPose(0, 'next', true).leafShade).toBeCloseTo(0);
    expect(flipPose(0.5, 'next', true).leafShade).toBeCloseTo(1);
    expect(flipPose(1, 'next', true).leafShade).toBeCloseTo(0);
  });

  it('shadow follows the lifted edge, then falls on the landing page (tablet only)', () => {
    const early = flipPose(0.2, 'next', true);
    expect(early.castX).toBeGreaterThan(0.7);
    expect(early.castOpacity).toBe(1);
    expect(early.landOpacity).toBe(0);
    const late = flipPose(0.8, 'next', true);
    expect(late.landOpacity).toBe(1);
    expect(late.landX).toBeGreaterThan(0.7);
    expect(flipPose(0.8, 'next', false).landOpacity).toBe(0);
  });

  it('the shadow starts at the edge of the swinging page as the eye sees it', () => {
    // One page, perspective 3.65 page widths: the edge of a page that is nearly upright is seen
    // further to the left than it lies, because it stands nearer to the eye.
    const depth = 3.65;
    const flat = flipPose(0, 'next', false, depth);
    expect(flat.castX).toBeCloseTo(1);
    for (const p of [0.1, 0.25, 0.4, 0.45]) {
      const rad = Math.PI * p;
      const edge = 0.5 + (Math.cos(rad) - 0.5) * (depth / (depth - Math.sin(rad)));
      expect(flipPose(p, 'next', false, depth).castX).toBeCloseTo(edge, 6);
    }
    // No jump when the page passes upright.
    expect(Math.abs(flipPose(0.4999, 'next', false, depth).castX - flipPose(0.5, 'next', false, depth).castX)).toBeLessThan(0.002);
    // Two pages: the eye looks at the spine, so both shadows meet there.
    expect(flipPose(0.5, 'next', true, depth).castX).toBeCloseTo(0);
    expect(flipPose(0.5001, 'next', true, depth).landX).toBeCloseTo(0, 2);
    expect(flipPose(1, 'next', true, depth).landX).toBeCloseTo(1);
  });

  it('progress outside 0–1 is clamped', () => {
    expect(flipPose(-1, 'next', false).rotateDeg).toBeCloseTo(0);
    expect(flipPose(2, 'next', false).rotateDeg).toBeCloseTo(-180);
  });
});

describe('timing and release', () => {
  it('every easing starts at 0, ends at 1 and never runs backwards', () => {
    for (const spread of [false, true]) {
      for (const dir of ['next', 'prev'] as const) {
        expect(flipEase(0, dir, spread)).toBeCloseTo(0);
        expect(flipEase(1, dir, spread)).toBeCloseTo(1);
        let last = -1;
        for (let t = 0; t <= 1.0001; t += 0.05) {
          const v = flipEase(t, dir, spread);
          expect(v).toBeGreaterThanOrEqual(last - 1e-9);
          last = v;
        }
      }
    }
  });

  it('phone turns are quicker than tablet turns, and riffled turns quicker still', () => {
    expect(flipDurationMs(false)).toBeLessThan(flipDurationMs(true));
    expect(flipDurationMs(false, true)).toBeLessThan(flipDurationMs(false));
    expect(flipDurationMs(true, true)).toBeLessThan(flipDurationMs(true));
  });

  it('letting go: past a third turns the page, a flick turns it, a slow nudge falls back', () => {
    expect(shouldCompleteDrag(0.4, 0)).toBe(true);
    expect(shouldCompleteDrag(0.1, 0.8)).toBe(true);
    expect(shouldCompleteDrag(0.1, 0.1)).toBe(false);
    expect(shouldCompleteDrag(0.02, 2)).toBe(false);
  });
});

describe('page-turn sound preference', () => {
  const g = globalThis as unknown as { localStorage?: Storage };
  const original = g.localStorage;
  afterEach(() => {
    g.localStorage = original;
  });

  it('is on by default and remembers when the reader turns it off', () => {
    const store = new Map<string, string>();
    g.localStorage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
      removeItem: (k: string) => void store.delete(k),
      clear: () => store.clear(),
      key: () => null,
      length: 0,
    } as Storage;
    expect(isPageTurnSoundOn()).toBe(true);
    setPageTurnSoundOn(false);
    expect(isPageTurnSoundOn()).toBe(false);
    setPageTurnSoundOn(true);
    expect(isPageTurnSoundOn()).toBe(true);
  });
});

describe('reader wiring', () => {
  const reader = ['panjika/PanchangBookReader.tsx', 'book/BookStage.tsx', 'book/useBookTurn.ts'].map((f) => readFileSync(resolve(__dirname, '../components', f), 'utf8')).join('\n');
  const css = readFileSync(resolve(__dirname, '../index.css'), 'utf8');

  it('turns pages with a 3D leaf, finger drag and a sound switch', () => {
    expect(reader).toContain('data-testid={`${testId}-leaf`}');
    expect(reader).toContain("transformStyle: curl ? 'flat' : 'preserve-3d'");
    expect(reader).toContain('touch-pan-y');
    expect(reader).toContain('data-testid="panchang-book-sound"');
    expect(reader).toContain('prefers-reduced-motion');
  });

  it('the old fade-in page keyframes are gone', () => {
    expect(css).not.toContain('djBookTurnNext');
    expect(reader).not.toContain('dj-book-turn-');
  });
});
