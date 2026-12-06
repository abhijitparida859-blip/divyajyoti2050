import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { SCENE_KINDS_WITH_ART, getSceneGround, getSceneSky, paintScenePanorama } from '../core/social/sceneArt';
import { PHOTO_SCENIC_FRAMES, VIDEO_SCENIC_FRAMES } from '../core/social/scenicFramesCatalog';
import {
  applyWheelToRow,
  findHorizontalScroller,
  isHorizontalScroller,
  type OverflowReader,
  type ScrollBoxLike,
} from '../core/ui/desktopScroll';

const src = (p: string) => readFileSync(resolve(__dirname, '..', p), 'utf8');

/**
 * A Canvas2D stand-in that records every drawing call, so a scene's composition can be
 * compared with another's without a real canvas.
 */
function recordingCtx() {
  const ops: string[] = [];
  const gradient = { addColorStop: (o: number, c: string) => ops.push(`stop:${c}`) };
  const target: Record<string, unknown> = {
    canvas: { width: 600, height: 300 },
    createLinearGradient: () => gradient,
    createRadialGradient: () => gradient,
    createConicGradient: () => gradient,
    createPattern: () => null,
    measureText: (s: string) => ({ width: String(s).length * 7 }),
    getLineDash: () => [],
    getTransform: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }),
  };
  const ctx = new Proxy(target, {
    get(t, key: string) {
      if (key in t) return t[key];
      return (...args: unknown[]) => {
        ops.push(`${key}(${args.map((a) => (typeof a === 'number' ? Math.round(a) : typeof a)).join(',')})`);
      };
    },
    set(t, key: string, value) {
      t[key] = value;
      ops.push(`${key}=${typeof value === 'number' ? Math.round(value * 100) / 100 : typeof value === 'string' ? value : typeof value}`);
      return true;
    },
  });
  return { ctx: ctx as unknown as CanvasRenderingContext2D, ops };
}

describe('Status Studio scenes — each scene is its own picture', () => {
  it('every photo and video design has hand-made scene art', () => {
    expect(PHOTO_SCENIC_FRAMES).toHaveLength(23);
    expect(VIDEO_SCENIC_FRAMES).toHaveLength(23);
    const kinds = new Set(PHOTO_SCENIC_FRAMES.map((f) => f.sceneKind));
    expect(kinds.size).toBe(23);
    for (const k of kinds) expect(SCENE_KINDS_WITH_ART).toContain(k);
    for (const f of VIDEO_SCENIC_FRAMES) expect(SCENE_KINDS_WITH_ART).toContain(f.sceneKind);
  });

  it('all 23 scenes paint without errors, still (photo) and moving (video)', () => {
    for (const frame of PHOTO_SCENIC_FRAMES) {
      const still = recordingCtx();
      expect(() => paintScenePanorama(still.ctx, { x: 0, y: 0, w: 600, h: 300 }, frame, 0, false), frame.sceneKind).not.toThrow();
      expect(still.ops.length, frame.sceneKind).toBeGreaterThan(40);
      const moving = recordingCtx();
      expect(() => paintScenePanorama(moving.ctx, { x: 10, y: 20, w: 360, h: 640 }, frame, 2.4, true)).not.toThrow();
      // save/restore stay balanced, so the poster drawn on top is not clipped by the scene
      const saves = still.ops.filter((o) => o.startsWith('save(')).length;
      const restores = still.ops.filter((o) => o.startsWith('restore(')).length;
      expect(saves, frame.sceneKind).toBe(restores);
    }
  });

  it('no two scenes draw the same picture (not just a colour change)', () => {
    const shapes = new Map<string, string>();
    for (const frame of PHOTO_SCENIC_FRAMES) {
      const { ctx, ops } = recordingCtx();
      paintScenePanorama(ctx, { x: 0, y: 0, w: 600, h: 300 }, frame, 0, false);
      // Only the drawing calls and their geometry — colours left out on purpose.
      const shape = ops.filter((o) => o.includes('(')).join('|');
      const other = shapes.get(shape);
      expect(other, `${frame.sceneKind} draws the same shapes as ${other}`).toBeUndefined();
      shapes.set(shape, frame.sceneKind);
    }
    expect(shapes.size).toBe(23);
  });

  it('video scenes move: two moments of an animated scene differ', () => {
    let moving = 0;
    for (const frame of VIDEO_SCENIC_FRAMES) {
      const a = recordingCtx();
      const b = recordingCtx();
      paintScenePanorama(a.ctx, { x: 0, y: 0, w: 360, h: 640 }, frame, 0.5, true);
      paintScenePanorama(b.ctx, { x: 0, y: 0, w: 360, h: 640 }, frame, 3.7, true);
      if (a.ops.join('|') !== b.ops.join('|')) moving += 1;
    }
    expect(moving).toBe(23);
  });

  it('sky and ground colours are valid hex for every scene', () => {
    for (const k of SCENE_KINDS_WITH_ART) {
      for (const c of [...getSceneSky(k), ...getSceneGround(k)]) expect(c, k).toMatch(/^#[0-9a-f]{6}$/i);
    }
  });

  it('the design grid shows the real scene picture as its thumbnail', () => {
    const studio = src('components/studio/StatusStudio.tsx');
    expect(studio).toContain("import { ScenicThumb } from './ScenicThumb';");
    expect(studio).toContain('<ScenicThumb frame={fr} />');
    expect(src('components/studio/ScenicThumb.tsx')).toContain('paintScenePanorama');
  });
});

// ─── PC scrolling for sideways chip rows ─────────────────────────────────────

function box(p: Partial<ScrollBoxLike> & { ox?: string; oy?: string } = {}): ScrollBoxLike & { ox: string; oy: string } {
  return {
    scrollLeft: 0,
    scrollWidth: 300,
    clientWidth: 300,
    scrollHeight: 50,
    clientHeight: 50,
    parentElement: null,
    tagName: 'DIV',
    ox: 'visible',
    oy: 'visible',
    ...p,
  };
}
const read: OverflowReader = (el) => {
  const b = el as ScrollBoxLike & { ox: string; oy: string };
  return { overflowX: b.ox, overflowY: b.oy };
};

describe('PC scrolling — chip rows that hide their scrollbar on phones', () => {
  it('recognises a sideways row only when it really overflows', () => {
    expect(isHorizontalScroller(box({ scrollWidth: 900, ox: 'auto' }), read)).toBe(true);
    expect(isHorizontalScroller(box({ scrollWidth: 900, ox: 'hidden' }), read)).toBe(false);
    expect(isHorizontalScroller(box({ scrollWidth: 300, ox: 'auto' }), read)).toBe(false);
  });

  it('finds the row from a chip inside it, but leaves vertical lists, inputs and 3D canvases alone', () => {
    const row = box({ scrollWidth: 900, ox: 'auto' });
    const chip = box({ parentElement: row, tagName: 'BUTTON' });
    const label = box({ parentElement: chip, tagName: 'SPAN' });
    expect(findHorizontalScroller(label, read)).toBe(row);

    const both = box({ scrollWidth: 900, ox: 'auto', scrollHeight: 900, oy: 'auto' });
    expect(findHorizontalScroller(box({ parentElement: both }), read)).toBeNull();

    expect(findHorizontalScroller(box({ parentElement: row, tagName: 'CANVAS' }), read)).toBeNull();
    expect(findHorizontalScroller(box({ parentElement: row, tagName: 'INPUT' }), read)).toBeNull();
    expect(findHorizontalScroller(box(), read)).toBeNull();
  });

  it('turns the mouse wheel into a sideways scroll and hands back to the page at the ends', () => {
    const row = box({ scrollWidth: 900, clientWidth: 300, ox: 'auto' });
    expect(applyWheelToRow(row, 0, 100)).toBe(true);
    expect(row.scrollLeft).toBe(100);
    expect(applyWheelToRow(row, 0, 3, 1)).toBe(true); // 3 lines = 120px
    expect(row.scrollLeft).toBe(220);
    expect(applyWheelToRow(row, 0, 5000)).toBe(true);
    expect(row.scrollLeft).toBe(600);
    expect(applyWheelToRow(row, 0, 100)).toBe(false); // at the end: the page scrolls
    row.scrollLeft = 0;
    expect(applyWheelToRow(row, 0, -100)).toBe(false); // at the start going back
    expect(applyWheelToRow(row, 120, 10)).toBe(false); // trackpad sideways swipe: browser does it
  });

  it('a thin themed scrollbar shows on PC only, and the helper is installed at start-up', () => {
    const css = src('index.css');
    expect(css).toMatch(/@media \(hover: hover\) and \(pointer: fine\) \{\s*\.no-scrollbar \{/);
    expect(css).toContain('html.dj-row-dragging');
    const main = src('main.tsx');
    expect(main).toContain("import { installDesktopRowScrolling } from './core/ui/desktopScroll';");
    expect(main).toMatch(/installDesktopRowScrolling\(/);
  });
});
