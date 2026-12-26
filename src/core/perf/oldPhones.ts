// ============================================================================
//  PHONES WHOSE ANDROID WEBVIEW WAS NEVER UPDATED
//  The app is built for WebView 87 and newer (vite's default). What it uses beyond that is filled in here,
//  before anything is drawn. Without roundRect (WebView 99) the shrine medal of the first page, the dials
//  of the Planner and every greeting card broke off with an error.
//  The style sheet has its own part (postcss.config.js); index.html tells phones older than that what to do.
// ============================================================================

type Corner = number | { x?: number; y?: number };

const size = (c: Corner | undefined): number => (typeof c === 'number' ? c : Math.max(c?.x ?? 0, c?.y ?? 0)) || 0;

/** CanvasPath.roundRect as in the standard, with round corners (the app uses no oval ones). */
export function roundRect(this: CanvasPath, x: number, y: number, w: number, h: number, radii: Corner | readonly Corner[] = 0): void {
  if (![x, y, w, h].every(Number.isFinite)) return;
  const r = (Array.isArray(radii) ? radii : [radii]).map(size);
  let [tl, tr, br, bl] = r.length === 1 ? [r[0], r[0], r[0], r[0]] : r.length === 2 ? [r[0], r[1], r[0], r[1]] : r.length === 3 ? [r[0], r[1], r[2], r[1]] : r;
  const W = Math.abs(w);
  const H = Math.abs(h);
  // Corners that do not fit get smaller together
  const fit = Math.min(1, W / (tl + tr || 1), W / (bl + br || 1), H / (tl + bl || 1), H / (tr + br || 1));
  [tl, tr, br, bl] = [tl, tr, br, bl].map((c) => Math.max(0, c * fit));
  const left = Math.min(x, x + w);
  const top = Math.min(y, y + h);
  const right = left + W;
  const bottom = top + H;
  this.moveTo(left + tl, top);
  this.lineTo(right - tr, top);
  this.arcTo(right, top, right, top + tr, tr);
  this.lineTo(right, bottom - br);
  this.arcTo(right, bottom, right - br, bottom, br);
  this.lineTo(left + bl, bottom);
  this.arcTo(left, bottom, left, bottom - bl, bl);
  this.lineTo(left, top + tl);
  this.arcTo(left, top, left + tl, top, tl);
  this.closePath();
  this.moveTo(left, top);
}

for (const kind of [globalThis.CanvasRenderingContext2D, globalThis.Path2D, globalThis.OffscreenCanvasRenderingContext2D]) {
  const proto = kind?.prototype as { roundRect?: unknown } | undefined;
  if (proto && typeof proto.roundRect !== 'function') proto.roundRect = roundRect;
}

// Array.prototype.at (WebView 92): jsPDF asks for the last item of a list with it
if (typeof (Array.prototype as { at?: unknown }).at !== 'function') {
  Object.defineProperty(Array.prototype, 'at', {
    configurable: true,
    writable: true,
    value: function at<T>(this: T[], n: number): T | undefined {
      const i = Math.trunc(n) || 0;
      return this[i < 0 ? this.length + i : i];
    },
  });
}
