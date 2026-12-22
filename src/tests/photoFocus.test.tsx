// The user's own photo on a printed calendar: faces are never cut, in any box, and the user's touch wins.
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { CENTRE_FOCUS, focusAt, focusFromFaces, liveliestPart, placePhoto, type Part, type PhotoFocus } from '../core/photo/photoFocus';
import { PICTURE_BOX, pictureSafe, type PrintOwner } from '../components/print/CalendarPrintPages';
import { headAndShoulders } from '../components/print/printPictures';
import { PhotoFocusCard } from '../components/print/PhotoFocusCard';
import { emptyShop } from '../core/print/printShops';

const boxes = Object.keys(PICTURE_BOX) as (keyof typeof PICTURE_BOX)[];
const shop = (logo: string, photo: string): PrintOwner => ({ kind: 'shop', shop: { ...emptyShop('s'), name: 'A', logo, photo } });
const owners: PrintOwner[] = [{ kind: 'home', family: '' }, { kind: 'blank' }, shop('', ''), shop('x', ''), shop('', 'x')];
const photos = [[1500, 2000], [2000, 1125], [1200, 1200], [900, 2000], [2000, 700]] as const;

/** The faces as they lie in the box. */
const shown = (f: PhotoFocus, iw: number, ih: number, box: { w: number; h: number }, safe: Part, zoom = 1) => {
  const at = placePhoto(iw, ih, box.w, box.h, f, safe, zoom);
  return { at, x0: at.left + f.x * iw * at.scale, y0: at.top + f.y * ih * at.scale, x1: at.left + (f.x + f.w) * iw * at.scale, y1: at.top + (f.y + f.h) * ih * at.scale };
};

describe('Smart focus of a photo', () => {
  it('keeps the faces whole in every box, wherever they are in the photo', () => {
    for (const [iw, ih] of photos)
      for (const cx of [0.15, 0.5, 0.85])
        for (const cy of [0.12, 0.45, 0.85])
          for (const size of [0.06, 0.2, 0.42]) {
            const h = (size * iw * 1.3) / ih;
            const f = focusFromFaces([{ x: cx - size / 2, y: cy - h / 2, w: size, h }])!;
            for (const b of boxes)
              for (const o of owners) {
                const box = PICTURE_BOX[b];
                const s = shown(f, iw, ih, box, pictureSafe(b, o));
                // inside the part nothing covers: under the arch, beside the name plate
                const safe = pictureSafe(b, o);
                expect(s.x0).toBeGreaterThanOrEqual(safe.x * box.w - 0.6);
                expect(s.y0).toBeGreaterThanOrEqual(safe.y * box.h - 0.6);
                expect(s.x1).toBeLessThanOrEqual((safe.x + safe.w) * box.w + 0.6);
                expect(s.y1).toBeLessThanOrEqual((safe.y + safe.h) * box.h + 0.6);
              }
          }
  });
  it('leaves no empty edge: the photo covers the box, or a soft copy goes behind it', () => {
    for (const [iw, ih] of photos)
      for (const b of boxes)
        for (const zoom of [0.4, 1, 3])
          for (const f of [CENTRE_FOCUS, focusAt(0, 0), focusAt(1, 1)]) {
            const box = PICTURE_BOX[b];
            const at = placePhoto(iw, ih, box.w, box.h, f, pictureSafe(b, owners[0]), zoom);
            const covers = at.left <= 0.5 && at.top <= 0.5 && at.left + iw * at.scale >= box.w - 0.5 && at.top + ih * at.scale >= box.h - 0.5;
            expect(covers || at.backdrop).toBe(true);
            if (zoom >= 1 && b !== 'agent' && f.kind === 'mine') expect(covers).toBe(true);
          }
  });
  it('holds all people of a group and drops a tiny face far behind', () => {
    const group = focusFromFaces([{ x: 0.1, y: 0.3, w: 0.1, h: 0.14 }, { x: 0.7, y: 0.35, w: 0.12, h: 0.16 }, { x: 0.45, y: 0.02, w: 0.02, h: 0.03 }])!;
    expect(group.faces).toBe(2);
    expect(group.x).toBeLessThan(0.1);
    expect(group.x + group.w).toBeGreaterThan(0.82);
    expect(group.y).toBeGreaterThan(0.2);
    expect(focusFromFaces([])).toBeNull();
  });
  it('without a face takes the liveliest part of the picture', () => {
    const w = 80, h = 110;
    for (const [cx, cy] of [[20, 25], [58, 30], [40, 80]]) {
      const px = new Uint8ClampedArray(w * h * 4);
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const inside = (x - cx) ** 2 + (y - cy) ** 2 < 15 ** 2;
          const c = inside ? ((x + y) % 6 < 3 ? [200, 40, 30] : [240, 190, 60]) : [150, 160, 170];
          px.set([...c, 255], (y * w + x) * 4);
        }
      const f = liveliestPart(px, w, h);
      expect(Math.abs((f.x + f.w / 2) * w - cx)).toBeLessThan(10);
      expect(Math.abs((f.y + f.h / 2) * h - cy)).toBeLessThan(10);
    }
  });
  it('cuts head and shoulders for the small shop photo, but not a photo of the shop itself', () => {
    const near = headAndShoulders({ x: 0.4, y: 0.2, w: 0.2, h: 0.2, kind: 'face', faces: 1 }, 1200, 1600)!;
    expect(near.side).toBeLessThan(1200);
    expect(near.y).toBeLessThanOrEqual(320);
    expect(near.y + near.side).toBeGreaterThan(640);
    expect(headAndShoulders({ x: 0.5, y: 0.5, w: 0.03, h: 0.05, kind: 'face', faces: 1 }, 2000, 1500)).toBeNull();
  });
  it('tells what it found in all three languages, one script each', () => {
    for (const language of ['or', 'hi', 'en'] as const)
      for (const f of [CENTRE_FOCUS, focusAt(0.5, 0.5), { ...CENTRE_FOCUS, kind: 'face' as const, faces: 3 }]) {
        const html = renderToStaticMarkup(
          <PhotoFocusCard language={language} formatNumber={String} photo="data:," size={{ w: 3, h: 4 }} focus={f} zoom={1} busy={false} box={PICTURE_BOX.big} safe={pictureSafe('big', owners[0])} onFocus={() => {}} onZoom={() => {}} onAuto={() => {}} buttonClass="" />
        );
        expect(html).toContain(`data-kind="${f.kind}"`);
        if (language !== 'hi') expect(/[\u0900-\u0963]/.test(html)).toBe(false);
        if (language !== 'or') expect(/[\u0B00-\u0B7F]/.test(html)).toBe(false);
      }
  });
  it('Android: the phone’s own face finder, off the main thread, and nothing is kept', () => {
    const setup = fs.readFileSync('setup_android.cjs', 'utf8');
    expect(setup).toContain('new AndroidFaceBridge(), "AndroidFaceBridge"');
    const java = fs.readFileSync('native/android/java/PhotoFaces.java', 'utf8');
    expect(java).toContain('android.media.FaceDetector');
    expect(java).not.toMatch(/FileOutputStream|HttpURL|SharedPreferences/);
  });
});
