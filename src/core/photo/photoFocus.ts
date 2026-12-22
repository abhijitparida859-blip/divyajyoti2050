// What matters in a photo, and how it is placed in a print box so that part stays in view.
// 1. The Android app asks the phone's own face finder (native/android/java/PhotoFaces.java, works offline).
// 2. A browser that has a face finder of its own uses that.
// 3. Else (a deity, a shop, a browser without one) the busiest, most colourful part of the picture is taken.
// The photo never leaves the phone. The user can always tap another place; that choice wins.

/** A part of a picture; all numbers are shares (0 to 1) of its width and height. */
export interface Part { x: number; y: number; w: number; h: number }
/** `face`: faces were found. `scene`: the liveliest part. `mine`: the user tapped it. */
export interface PhotoFocus extends Part { kind: 'face' | 'scene' | 'mine'; faces: number }

export const CENTRE_FOCUS: PhotoFocus = { x: 0.35, y: 0.25, w: 0.3, h: 0.3, kind: 'scene', faces: 0 };
export const PHOTO_ZOOM = { min: 0.4, max: 3 } as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), Math.max(lo, hi));

/** The box round all faces, with room for hair, chin and a little neck. */
export function focusFromFaces(faces: Part[]): PhotoFocus | null {
  if (!faces.length) return null;
  // Someone far in the background must not pull the picture away from the people in front
  const biggest = Math.max(...faces.map((f) => f.h));
  const kept = faces.filter((f) => f.h >= biggest * 0.35);
  const x0 = Math.min(...kept.map((f) => f.x - f.w * 0.15));
  const x1 = Math.max(...kept.map((f) => f.x + f.w * 1.15));
  const y0 = Math.min(...kept.map((f) => f.y - f.h * 0.2));
  const y1 = Math.max(...kept.map((f) => f.y + f.h * 1.2));
  const x = clamp(x0, 0, 1);
  const y = clamp(y0, 0, 1);
  return { x, y, w: clamp(x1, 0, 1) - x, h: clamp(y1, 0, 1) - y, kind: 'face', faces: kept.length };
}

/** The user touched this place. */
export const focusAt = (x: number, y: number): PhotoFocus => {
  const s = 0.2;
  return { x: clamp(x - s / 2, 0, 1 - s), y: clamp(y - s / 2, 0, 1 - s), w: s, h: s, kind: 'mine', faces: 0 };
};

export interface Placement { scale: number; left: number; top: number; /** The photo does not cover the whole box: its soft copy goes behind. */ backdrop: boolean }

/**
 * Where to draw an `imgW × imgH` photo in a `boxW × boxH` box. `safe` is the part of the box nothing
 * covers (an arch cuts the corners, a name plate hides the middle). The photo fills the box as before;
 * only when faces would be cut that way is it made smaller, so that they are whole.
 */
export function placePhoto(imgW: number, imgH: number, boxW: number, boxH: number, focus: PhotoFocus, safe: Part, zoom = 1): Placement {
  const fill = Math.max(boxW / imgW, boxH / imgH);
  const sw = safe.w * boxW;
  const sh = safe.h * boxH;
  let scale = fill;
  // A name plate leaves only a narrow place free: there every kind of focus is brought into it
  const narrow = safe.w < 0.5;
  const fit = Math.min(sw / (focus.w * imgW), sh / (focus.h * imgH));
  // A deity or a temple may lose a little at the edges in a wide box, but not its head or half its height
  if (focus.kind === 'scene' && !narrow && fit < fill * 0.72) scale = Math.max(fit, Math.min(boxW / imgW, boxH / imgH));
  if (focus.kind === 'face' || narrow) {
    if (fit < fill) scale = fit;
    // Small faces in a big scene come a little closer, never so close that the scene is lost
    else scale = Math.min(fit * 0.4, fill * 1.35) > fill ? Math.min(fit * 0.4, fill * 1.35) : fill;
  }
  scale *= clamp(zoom, PHOTO_ZOOM.min, PHOTO_ZOOM.max);
  const w = imgW * scale;
  const h = imgH * scale;
  let left = (safe.x + safe.w / 2) * boxW - (focus.x + focus.w / 2) * w;
  let top = (safe.y + safe.h / 2) * boxH - (focus.y + focus.h / 2) * h;
  // Bigger than the box: no empty edge. Smaller: the whole photo stays inside.
  left = w >= boxW ? clamp(left, boxW - w, 0) : clamp(left, 0, boxW - w);
  top = h >= boxH ? clamp(top, boxH - h, 0) : clamp(top, 0, boxH - h);
  if (focus.kind === 'face' || narrow) {
    // Someone at the very edge of the photo still comes into the free part
    const into = (at: number, part: number, size: number, from: number, room: number) => {
      const start = at + part;
      const lo = from;
      const hi = from + room - size;
      return at + (size >= room ? from + (room - size) / 2 - start : clamp(start, lo, hi) - start);
    };
    left = into(left, focus.x * w, focus.w * w, safe.x * boxW, sw);
    top = into(top, focus.y * h, focus.h * h, safe.y * boxH, sh);
  }
  const covers = left <= 0.5 && top <= 0.5 && left + w >= boxW - 0.5 && top + h >= boxH - 0.5;
  return { scale, left, top, backdrop: !covers };
}

/**
 * The liveliest part of a small RGBA picture: edges, strong colours, skin tones, colours unlike the
 * border, and a mild pull to the middle. Pure maths on the pixels.
 */
export function liveliestPart(px: Uint8ClampedArray | number[], w: number, h: number): PhotoFocus {
  if (w < 8 || h < 8) return CENTRE_FOCUS;
  const lum = new Float32Array(w * h);
  let br = 0, bg = 0, bb = 0, bn = 0;
  for (let i = 0; i < w * h; i++) {
    const r = px[i * 4], g = px[i * 4 + 1], b = px[i * 4 + 2];
    lum[i] = 0.3 * r + 0.59 * g + 0.11 * b;
    const x = i % w, y = (i / w) | 0;
    if (x < 2 || y < 2 || x >= w - 2) { br += r; bg += g; bb += b; bn++; }
  }
  br /= bn; bg /= bn; bb /= bn;
  // Summed table of the score, so any window is read in one step
  const sum = new Float64Array((w + 1) * (h + 1));
  for (let y = 0; y < h; y++) {
    let row = 0;
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const r = px[i * 4], g = px[i * 4 + 1], b = px[i * 4 + 2];
      const dx = x > 0 && x < w - 1 ? Math.abs(lum[i + 1] - lum[i - 1]) : 0;
      const dy = y > 0 && y < h - 1 ? Math.abs(lum[i + w] - lum[i - w]) : 0;
      const max = Math.max(r, g, b), min = Math.min(r, g, b);
      const sat = max > 40 ? (max - min) / max : 0;
      const unlike = (Math.abs(r - br) + Math.abs(g - bg) + Math.abs(b - bb)) / 765;
      const skin = r > 80 && g > 40 && b > 20 && r > g && g >= b * 0.95 && r - b > 18 && r - b < 130 ? 1 : 0;
      row += Math.min(1, (dx + dy) / 90) * 0.9 + sat * 0.35 + unlike * 1.2 + skin * 0.45;
      sum[(y + 1) * (w + 1) + x + 1] = sum[y * (w + 1) + x + 1] + row;
    }
  }
  const area = (x: number, y: number, a: number, b: number) =>
    sum[(y + b) * (w + 1) + x + a] - sum[y * (w + 1) + x + a] - sum[(y + b) * (w + 1) + x] + sum[y * (w + 1) + x];
  const side = Math.max(4, Math.round(Math.min(w, h) * 0.42));
  let best = -1, bx = 0, by = 0;
  for (let y = 0; y + side <= h; y++) {
    for (let x = 0; x + side <= w; x++) {
      const cx = (x + side / 2) / w - 0.5;
      const cy = (y + side / 2) / h - 0.42;
      const s = area(x, y, side, side) * (1 - 0.7 * (cx * cx + cy * cy) * 2);
      if (s > best) { best = s; bx = x; by = y; }
    }
  }
  // From that window out to where the thing itself ends: rows and columns well above the plain ground
  const cols = smooth(Array.from({ length: w }, (_, x) => area(x, 0, 1, h)));
  const x = spread(cols, bx, bx + side);
  const rows = smooth(Array.from({ length: h }, (_, y) => area(x[0], y, x[1] - x[0], 1)));
  const y = spread(rows, by, by + side);
  return { x: x[0] / w, y: y[0] / h, w: (x[1] - x[0]) / w, h: (y[1] - y[0]) / h, kind: 'scene', faces: 0 };
}

const smooth = (a: number[]) => a.map((v, i) => ((a[i - 1] ?? v) + v * 2 + (a[i + 1] ?? v)) / 4);
function spread(line: number[], from: number, to: number): [number, number] {
  const lo = Math.min(...line);
  const level = lo + (Math.max(...line) - lo) * 0.22;
  let a = from;
  let b = to;
  while (a > 0 && line[a - 1] > level) a--;
  while (b < line.length && line[b] > level) b++;
  // Plain ground inside the window is left out again
  while (a < b - 4 && line[a] < level) a++;
  while (b > a + 4 && line[b - 1] < level) b--;
  return [a, b];
}

// ── The finders ──────────────────────────────────────────────────────────────
interface FaceBridge { find: (requestId: string, dataUrl: string) => void }
type FaceWindow = Window & {
  AndroidFaceBridge?: FaceBridge;
  __djOnFaces?: (requestId: string, faces: Part[]) => void;
  FaceDetector?: new (o?: { fastMode?: boolean; maxDetectedFaces?: number }) => { detect: (s: CanvasImageSource) => Promise<{ boundingBox: DOMRectReadOnly }[]> };
};

const goodPart = (f: Part) => [f?.x, f?.y, f?.w, f?.h].every((n) => typeof n === 'number' && Number.isFinite(n)) && f.w > 0 && f.h > 0;
let asked = 0;

function phoneFaces(bridge: FaceBridge, canvas: HTMLCanvasElement): Promise<Part[]> {
  return new Promise((resolve) => {
    const w = window as FaceWindow;
    const id = `f${++asked}`;
    const before = w.__djOnFaces;
    const end = (faces: Part[]) => {
      window.clearTimeout(timer);
      if (w.__djOnFaces === mine) w.__djOnFaces = before;
      resolve(faces);
    };
    const mine = (rid: string, faces: Part[]) => {
      if (rid === id) end(Array.isArray(faces) ? faces.filter(goodPart) : []);
      else before?.(rid, faces);
    };
    const timer = window.setTimeout(() => end([]), 6000);
    w.__djOnFaces = mine;
    try {
      bridge.find(id, canvas.toDataURL('image/jpeg', 0.9));
    } catch {
      end([]);
    }
  });
}

function shrunk(img: HTMLImageElement, max: number): HTMLCanvasElement | null {
  const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight, 1));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(img.naturalWidth * k));
  c.height = Math.max(1, Math.round(img.naturalHeight * k));
  const ctx = c.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;
  ctx.drawImage(img, 0, 0, c.width, c.height);
  return c;
}

/** Looks at the photo once: faces first, else its liveliest part. Never throws. */
export async function findPhotoFocus(img: HTMLImageElement): Promise<PhotoFocus> {
  try {
    const w = window as FaceWindow;
    const big = shrunk(img, 960);
    if (big && w.AndroidFaceBridge) {
      const f = focusFromFaces(await phoneFaces(w.AndroidFaceBridge, big));
      if (f) return f;
    } else if (big && w.FaceDetector) {
      try {
        const list = await new w.FaceDetector({ maxDetectedFaces: 20 }).detect(big);
        const f = focusFromFaces(list.map(({ boundingBox: b }) => ({ x: b.x / big.width, y: b.y / big.height, w: b.width / big.width, h: b.height / big.height })).filter(goodPart));
        if (f) return f;
      } catch {
        /* this browser only names a face finder, it has none */
      }
    }
    const small = shrunk(img, 110);
    const ctx = small?.getContext('2d');
    if (!small || !ctx) return CENTRE_FOCUS;
    return liveliestPart(ctx.getImageData(0, 0, small.width, small.height).data, small.width, small.height);
  } catch {
    return CENTRE_FOCUS;
  }
}
