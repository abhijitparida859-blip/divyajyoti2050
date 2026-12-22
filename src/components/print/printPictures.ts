// Pictures for the printed page, made on the phone: app-drawn scenes and the user's own photos.
import { PHOTO_SCENIC_FRAMES, type ScenicLandscapeKind } from '../../core/social/scenicFramesCatalog';
import { paintScenePanorama } from '../../core/social/sceneArt';
import { paintBirdScenery, type SceneryRegion } from '../../core/print/birdScenery';
import { findPhotoFocus, placePhoto, type Part, type PhotoFocus, type Placement } from '../../core/photo/photoFocus';

const SCALE = 2;
const sceneCache = new Map<string, string>();

export function scenePicture(kind: ScenicLandscapeKind, w: number, h: number): string {
  if (typeof document === 'undefined') return '';
  const key = `${kind}|${w}x${h}`;
  const hit = sceneCache.get(key);
  if (hit) return hit;
  const frame = PHOTO_SCENIC_FRAMES.find((f) => f.sceneKind === kind);
  const canvas = document.createElement('canvas');
  canvas.width = w * SCALE;
  canvas.height = h * SCALE;
  const ctx = canvas.getContext('2d');
  if (!ctx || !frame) return '';
  paintScenePanorama(ctx, { x: 0, y: 0, w: canvas.width, h: canvas.height }, frame, 1.8, false);
  const url = canvas.toDataURL('image/jpeg', 0.92);
  sceneCache.set(key, url);
  return url;
}

/** The app's own scenery with birds for a region and month (core/print/birdScenery.ts). */
export function birdScenePicture(region: SceneryRegion, month: number, w: number, h: number): string {
  if (typeof document === 'undefined') return '';
  const key = `birds|${region}|${month}|${w}x${h}`;
  const hit = sceneCache.get(key);
  if (hit) return hit;
  const canvas = document.createElement('canvas');
  canvas.width = w * SCALE;
  canvas.height = h * SCALE;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  paintBirdScenery(ctx, canvas.width, canvas.height, region, month);
  const url = canvas.toDataURL('image/jpeg', 0.92);
  sceneCache.set(key, url);
  return url;
}

export const loadImage = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('picture'));
    img.src = src;
  });

/** Reads a picked file and makes it at most `max` px on its longer side. */
export async function readPicture(file: File, max: number, quality = 0.88): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await loadImage(url);
    const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight, 1));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(img.naturalWidth * k));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * k));
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('canvas');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', quality);
  } finally {
    URL.revokeObjectURL(url);
  }
}

/**
 * The photo in a w × h box with its important part in view (core/photo/photoFocus.ts). When faces would be
 * cut in a low, wide box the photo is drawn smaller and a soft copy of it fills the sides.
 */
export async function cropPicture(src: string, w: number, h: number, focus: PhotoFocus, safe: Part, zoom = 1): Promise<string> {
  const img = await loadImage(src);
  const canvas = document.createElement('canvas');
  canvas.width = w * SCALE;
  canvas.height = h * SCALE;
  const ctx = canvas.getContext('2d');
  if (!ctx) return src;
  const at = placePhoto(img.naturalWidth, img.naturalHeight, canvas.width, canvas.height, focus, safe, zoom);
  const pw = img.naturalWidth * at.scale;
  const ph = img.naturalHeight * at.scale;
  ctx.imageSmoothingQuality = 'high';
  if (at.backdrop) {
    // The edges that meet the soft copy fade into it
    const layer = document.createElement('canvas');
    layer.width = canvas.width;
    layer.height = canvas.height;
    const l = layer.getContext('2d');
    if (!l) return src;
    l.imageSmoothingQuality = 'high';
    l.drawImage(img, at.left, at.top, pw, ph);
    l.globalCompositeOperation = 'destination-in';
    const fade = Math.min(canvas.width * 0.07, pw * 0.14, ph * 0.14);
    softSides(ctx, img, at, fade);
    const mask = (x0: number, y0: number, x1: number, y1: number, len: number, start: boolean, end: boolean) => {
      const g = l.createLinearGradient(x0, y0, x1, y1);
      g.addColorStop(0, start ? 'rgba(0,0,0,0)' : '#000');
      g.addColorStop(Math.min(0.49, fade / len), '#000');
      g.addColorStop(Math.max(0.51, 1 - fade / len), '#000');
      g.addColorStop(1, end ? 'rgba(0,0,0,0)' : '#000');
      l.fillStyle = g;
      l.fillRect(0, 0, layer.width, layer.height);
    };
    mask(at.left, 0, at.left + pw, 0, pw, at.left > 1, at.left + pw < canvas.width - 1);
    mask(0, at.top, 0, at.top + ph, ph, at.top > 1, at.top + ph < canvas.height - 1);
    ctx.drawImage(layer, 0, 0);
  } else {
    ctx.drawImage(img, at.left, at.top, pw, ph);
  }
  return canvas.toDataURL('image/jpeg', 0.92);
}

/**
 * What stands beside a photo that is narrower than its box: the photo's own edge, row by row, drawn on
 * softly, so sky stays sky and grass stays grass. Free on all sides, a very soft copy of the whole does it.
 */
function softSides(ctx: CanvasRenderingContext2D, img: HTMLImageElement, at: Placement, fade: number) {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  const iw = img.naturalWidth;
  const ih = img.naturalHeight;
  const right = at.left + iw * at.scale;
  const bottom = at.top + ih * at.scale;
  softCopy(ctx, img, W, H);
  const beside = at.left > 0.5 || right < W - 0.5;
  const above = at.top > 0.5 || bottom < H - 0.5;
  if (beside && above) return;
  const strip = (sx: number, sy: number, sw: number, sh: number, dx: number, dy: number, dw: number, dh: number) => {
    if (dw < 1 || dh < 1) return;
    const tall = dh > dw || beside;
    const tiny = document.createElement('canvas');
    tiny.width = tall ? 1 : 9;
    tiny.height = tall ? 7 : 1;
    const mid = document.createElement('canvas');
    mid.width = tall ? 1 : 180;
    mid.height = tall ? 140 : 1;
    const t = tiny.getContext('2d');
    const m = mid.getContext('2d');
    if (!t || !m) return;
    t.imageSmoothingQuality = 'high';
    m.imageSmoothingQuality = 'high';
    t.drawImage(img, sx, sy, Math.max(1, sw), Math.max(1, sh), 0, 0, tiny.width, tiny.height);
    m.drawImage(tiny, 0, 0, mid.width, mid.height);
    ctx.drawImage(mid, dx, dy, dw, dh);
  };
  if (beside) {
    const y0 = Math.max(0, -at.top / at.scale);
    const y1 = Math.min(ih, (H - at.top) / at.scale);
    strip(0, y0, iw * 0.05, y1 - y0, 0, 0, at.left + fade, H);
    strip(iw * 0.95, y0, iw * 0.05, y1 - y0, right - fade, 0, W - right + fade, H);
  } else if (above) {
    const x0 = Math.max(0, -at.left / at.scale);
    const x1 = Math.min(iw, (W - at.left) / at.scale);
    strip(x0, 0, x1 - x0, ih * 0.05, 0, 0, W, at.top + fade);
    strip(x0, ih * 0.95, x1 - x0, ih * 0.05, 0, bottom - fade, W, H - bottom + fade);
  }
}

/** The photo, filling the box and very soft: made tiny and drawn large, twice (no filter: some phones have none). */
function softCopy(ctx: CanvasRenderingContext2D, img: HTMLImageElement, w: number, h: number) {
  const tiny = document.createElement('canvas');
  tiny.width = 7;
  tiny.height = 4;
  const mid = document.createElement('canvas');
  mid.width = 160;
  mid.height = Math.max(8, Math.round((160 * h) / w));
  const t = tiny.getContext('2d');
  const m = mid.getContext('2d');
  if (!t || !m) return;
  // Seven by four spots of colour: the photo's own tones, without a second, ghostly face
  t.imageSmoothingQuality = 'high';
  t.drawImage(img, 0, 0, tiny.width, tiny.height);
  m.imageSmoothingQuality = 'high';
  m.drawImage(tiny, 0, 0, mid.width, mid.height);
  ctx.drawImage(mid, -w * 0.03, -h * 0.03, w * 1.06, h * 1.06);
}

/**
 * A shop's photo is printed in a small square. When a person fills a good part of it, head and shoulders are
 * cut out so the face is easy to see; a photo of the shop itself stays whole. `near` is empty when there is none.
 */
export async function readShopPhoto(file: File, max: number, quality: number): Promise<{ whole: string; near: string }> {
  const full = await readPicture(file, 1600, 0.92);
  const img = await loadImage(full);
  const focus = await findPhotoFocus(img);
  const whole = await resized(img, 0, 0, img.naturalWidth, img.naturalHeight, max, quality);
  const near = focus.kind === 'face' ? headAndShoulders(focus, img.naturalWidth, img.naturalHeight) : null;
  return { whole, near: near ? await resized(img, near.x, near.y, near.side, near.side, max, quality) : '' };
}

/** The square round the faces, or null when it would be nearly the whole photo or the faces are tiny in it. */
export function headAndShoulders(focus: PhotoFocus, w: number, h: number): { x: number; y: number; side: number } | null {
  const fw = focus.w * w;
  const fh = focus.h * h;
  const side = Math.min(w, h, Math.max(fw * 1.2, fh * 1.45));
  if (fw > side || fh > side || fh < h * 0.1 || side > Math.max(w, h) * 0.92) return null;
  const x = Math.min(Math.max(focus.x * w + fw / 2 - side / 2, 0), w - side);
  const y = Math.min(Math.max(focus.y * h - (side - fh) * 0.22, 0), h - side);
  return { x: Math.round(x), y: Math.round(y), side: Math.round(side) };
}

async function resized(img: HTMLImageElement, x: number, y: number, w: number, h: number, max: number, quality: number): Promise<string> {
  const k = Math.min(1, max / Math.max(w, h, 1));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w * k));
  c.height = Math.max(1, Math.round(h * k));
  const ctx = c.getContext('2d');
  if (!ctx) throw new Error('canvas');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, x, y, w, h, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', quality);
}

/** Puts a captured page in the middle of a white sheet of the paper's shape (A4 and A3 have the same one). */
/**
 * Puts a captured page on paper of the given shape (height ÷ width): a page of another shape is
 * centred on it with a plain border of `fill`, never stretched.
 */
export function toPaper(src: HTMLCanvasElement, gray: boolean, ratio: number, fill = '#ffffff'): HTMLCanvasElement {
  const fits = Math.abs(src.height / src.width - ratio) < 0.004;
  const out = fits ? src : document.createElement('canvas');
  if (!fits) {
    out.width = Math.round(Math.max(src.width * 1.03, (src.height * 1.03) / ratio));
    out.height = Math.round(out.width * ratio);
  }
  const ctx = out.getContext('2d');
  if (!ctx) return src;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (!fits) {
    ctx.fillStyle = fill;
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.drawImage(src, Math.round((out.width - src.width) / 2), Math.round((out.height - src.height) / 2));
  }
  if (gray) {
    // A grey laid over in "saturation" mode takes the colour out and keeps light and dark
    ctx.globalCompositeOperation = 'saturation';
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.globalCompositeOperation = 'source-over';
  }
  return out;
}
