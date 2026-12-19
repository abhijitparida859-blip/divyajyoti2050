// Pictures for the printed page, made on the phone: app-drawn scenes and the user's own photos.
import { PHOTO_SCENIC_FRAMES, type ScenicLandscapeKind } from '../../core/social/scenicFramesCatalog';
import { paintScenePanorama } from '../../core/social/sceneArt';
import { paintBirdScenery, type SceneryRegion } from '../../core/print/birdScenery';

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

const loadImage = (src: string) =>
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

/** Fills a w × h box with the photo; `focus` 0 keeps its top, 1 its bottom (or left / right). */
export async function cropPicture(src: string, w: number, h: number, focus: number): Promise<string> {
  const img = await loadImage(src);
  const canvas = document.createElement('canvas');
  canvas.width = w * SCALE;
  canvas.height = h * SCALE;
  const ctx = canvas.getContext('2d');
  if (!ctx) return src;
  const k = Math.max(canvas.width / img.naturalWidth, canvas.height / img.naturalHeight);
  const sw = canvas.width / k;
  const sh = canvas.height / k;
  ctx.drawImage(img, (img.naturalWidth - sw) * focus, (img.naturalHeight - sh) * focus, sw, sh, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.9);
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
