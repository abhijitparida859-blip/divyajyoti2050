// ============================================================================
//  VIDEO STYLES — how a Status Studio video opens and what moves around it
//  The 10.5 s video keeps its three acts (opening → greeting → date & sender);
//  the style changes the opening, the change-over burst and the ambient motion:
//   • Envelope  — wax-seal envelope opens (drawn in royalWishVideoEngine.ts)
//   • Diya      — five diyas light one by one in the dark, then the scene glows in
//   • Petals    — a shower of marigold and rose petals sweeps the scene open
//   • Mandala   — a golden mandala blooms, spins and opens out
//   • Doors     — carved temple doors swing open with light pouring through
//  Everything is drawn on the canvas, frame by frame: no images, no downloads.
// ============================================================================
import type { TrilingualString, WishOccasionId } from './royalWishCatalog';
import type { LuxuryThemePalette } from './royalWishVideoEngine';
import { SCENE_VIDEO_STYLES, type SceneVideoId } from './videoScenes';
import { drawDiyaLamp, drawFlowerBlossom, drawRangoliMandala } from './scenicCanvasPainter';

/** The four whole-story videos (videoScenes.ts) come first; the five openings stay as they were. */
export type VideoStyleId = SceneVideoId | 'envelope' | 'diya' | 'petals' | 'mandala' | 'doors';

export const VIDEO_STYLES: readonly { id: VideoStyleId; emoji: string; label: TrilingualString }[] = [
  ...SCENE_VIDEO_STYLES,
  { id: 'envelope', emoji: '✉️', label: { or: 'ଲଫାପା', hi: 'लिफ़ाफ़ा', en: 'Envelope' } },
  { id: 'diya', emoji: '🪔', label: { or: 'ଦୀପ', hi: 'दीप', en: 'Diya lights' } },
  { id: 'petals', emoji: '🌸', label: { or: 'ପୁଷ୍ପ ବର୍ଷା', hi: 'पुष्प वर्षा', en: 'Flower shower' } },
  { id: 'mandala', emoji: '🌼', label: { or: 'ମଣ୍ଡଳ', hi: 'मंडल', en: 'Mandala' } },
  { id: 'doors', emoji: '🚪', label: { or: 'ମନ୍ଦିର ଦ୍ୱାର', hi: 'मंदिर द्वार', en: 'Temple doors' } },
];

export function isVideoStyleId(v: unknown): v is VideoStyleId {
  return VIDEO_STYLES.some((s) => s.id === v);
}


/** A fitting opening for each occasion (the user can pick any other). */
export function defaultVideoStyleFor(occasion: WishOccasionId): VideoStyleId {
  switch (occasion) {
    case 'wedding_invite':
    case 'anniversary':
      return 'envelope';
    case 'shraddhanjali':
      return 'diya';
    case 'festival':
      return 'deepjyoti';
    case 'birthday':
    case 'congrats':
    case 'griha_pravesh':
    case 'sanskar_invite':
      return 'pushpdwar';
    default:
      return 'status3';
  }
}

/** Seconds the opening covers (the greeting starts fading in at 2.0 s). */
export const VIDEO_INTRO_SEC = 3.0;

const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const easeInOut = (x: number) => {
  const t = clamp01(x);
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
};
const easeOut = (x: number) => 1 - Math.pow(1 - clamp01(x), 3);
/** Repeatable pseudo-random 0..1 for particle i. */
const rnd = (i: number, salt: number) => {
  const v = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return v - Math.floor(v);
};

export interface VideoBrand {
  logo: HTMLImageElement | null;
  appName: string;
  mantra: string;
  fontSerif: string;
  fontSans: string;
}

function fitLine(ctx: CanvasRenderingContext2D, s: string, maxW: number): string {
  const clean = (s || '').trim();
  if (!clean || ctx.measureText(clean).width <= maxW) return clean;
  const g = Array.from(clean);
  let lo = 1;
  let hi = g.length;
  let best = `${g[0]}…`;
  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2);
    const cand = `${g.slice(0, mid).join('').trimEnd()}…`;
    if (ctx.measureText(cand).width <= maxW) {
      best = cand;
      lo = mid + 1;
    } else hi = mid - 1;
  }
  return best;
}

function logoDisc(ctx: CanvasRenderingContext2D, img: HTMLImageElement | null, cx: number, cy: number, r: number, ring: string) {
  if (!img) return;
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();
  const s = Math.min(img.width || 1, img.height || 1);
  ctx.drawImage(img, ((img.width || s) - s) / 2, ((img.height || s) - s) / 2, s, s, cx - r, cy - r, r * 2, r * 2);
  ctx.restore();
  ctx.strokeStyle = ring;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, r + 2, 0, Math.PI * 2);
  ctx.stroke();
}

/** Logo, app name and mantra, centred: every opening shows the brand. */
function brandBlock(ctx: CanvasRenderingContext2D, W: number, y: number, b: VideoBrand, ink: string, sub: string, alpha: number) {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha *= alpha;
  logoDisc(ctx, b.logo, W / 2, y, 58, '#fde68a');
  ctx.textAlign = 'center';
  ctx.fillStyle = ink;
  ctx.font = `900 34px ${b.fontSerif}`;
  ctx.fillText(fitLine(ctx, b.appName, W - 90), W / 2, y + 108);
  ctx.fillStyle = sub;
  ctx.font = `bold 18px ${b.fontSans}`;
  ctx.fillText(fitLine(ctx, b.mantra, W - 90), W / 2, y + 144);
  ctx.restore();
}

function petal(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, rot: number, color: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, 0, s, s * 0.55, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// ── Openings ────────────────────────────────────────────────────────────────

function introDiya(ctx: CanvasRenderingContext2D, W: number, H: number, p: number, t: number, b: VideoBrand) {
  const fade = 1 - clamp01((p - 0.78) / 0.22);
  if (fade <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = fade;
  ctx.fillStyle = '#07040f';
  ctx.fillRect(0, 0, W, H);
  const lit = [0, 1, 2, 3, 4].map((k) => clamp01((p - (0.08 + k * 0.08)) / 0.08));
  const warmth = lit.reduce((a, v) => a + v, 0) / 5;
  const glow = ctx.createRadialGradient(W / 2, H * 0.62, 10, W / 2, H * 0.62, W * (0.4 + 0.6 * warmth));
  glow.addColorStop(0, `rgba(251, 191, 36, ${(0.45 * warmth).toFixed(3)})`);
  glow.addColorStop(1, 'rgba(251, 191, 36, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);
  const s = W * 0.034;
  lit.forEach((v, k) => {
    const x = W / 2 + (k - 2) * W * 0.17;
    const y = H * 0.64 - (k === 2 ? 12 : k % 2 ? 4 : 0);
    // Unlit clay bowl, then the lamp with its flame fades in.
    ctx.fillStyle = '#6b2a0e';
    ctx.beginPath();
    ctx.moveTo(x - s * 1.2, y);
    ctx.quadraticCurveTo(x, y + s * 1.1, x + s * 1.2, y);
    ctx.lineTo(x - s * 1.2, y);
    ctx.fill();
    if (v > 0) {
      ctx.save();
      ctx.globalAlpha *= v;
      drawDiyaLamp(ctx, x, y, s, t, true, k * 1.3);
      ctx.restore();
    }
  });
  brandBlock(ctx, W, H * 0.3, b, '#fde68a', 'rgba(254, 243, 199, 0.85)', clamp01((p - 0.3) / 0.2));
  ctx.restore();
}

function introPetals(ctx: CanvasRenderingContext2D, W: number, H: number, p: number, t: number, pal: LuxuryThemePalette, b: VideoBrand) {
  if (p >= 1) return;
  const wipe = easeInOut((p - 0.34) / 0.5);
  const edge = wipe * (H + 200) - 100;
  ctx.save();
  // Curtain of colour below the sweeping edge.
  if (edge < H) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, pal.outerBg[0]);
    g.addColorStop(1, pal.outerBg[2]);
    ctx.fillStyle = g;
    ctx.fillRect(0, Math.max(0, edge), W, H);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, Math.max(0, edge), W, H);
    ctx.clip();
    brandBlock(ctx, W, H * 0.36, b, pal.goldMain, pal.floralSecondary, 1);
    ctx.restore();
  }
  // Petals: drifting down at first, then riding the edge of the sweep.
  const colors = [pal.floralPrimary, '#f97316', '#fbbf24', pal.floralSecondary];
  for (let i = 0; i < 70; i++) {
    const x = rnd(i, 1) * W + Math.sin(t * 2 + i) * 18;
    const fall = (rnd(i, 2) * H * 0.9 + t * (90 + rnd(i, 3) * 120)) % (H * 0.95);
    const y = wipe > 0 ? edge - 160 + rnd(i, 4) * 220 : fall - 40;
    const a = wipe > 0.92 ? 1 - (wipe - 0.92) / 0.08 : 1;
    ctx.globalAlpha = clamp01(a);
    petal(ctx, x, y, 9 + rnd(i, 5) * 8, t * 2 + i, colors[i % colors.length]);
  }
  ctx.restore();
}

function introMandala(ctx: CanvasRenderingContext2D, W: number, H: number, p: number, t: number, pal: LuxuryThemePalette, b: VideoBrand) {
  const fade = 1 - clamp01((p - 0.72) / 0.28);
  if (fade <= 0.01) return;
  const cy = H * 0.4;
  ctx.save();
  ctx.globalAlpha = fade;
  ctx.fillStyle = '#0b0614';
  ctx.fillRect(0, 0, W, H);
  const grow = easeOut(p / 0.45);
  const bloom = 1 + 2.2 * easeInOut((p - 0.7) / 0.3);
  const r = W * 0.32 * (0.15 + 0.85 * grow) * bloom;
  drawRangoliMandala(ctx, W / 2, cy, r, [pal.goldMain, pal.floralPrimary, pal.floralSecondary, '#fff7ed'], t * 0.7);
  ctx.strokeStyle = pal.goldMain;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(W / 2, cy, r * 1.22, 0, Math.PI * 2);
  ctx.stroke();
  const brandA = clamp01((p - 0.25) / 0.2) * (1 - clamp01((p - 0.66) / 0.12));
  if (brandA > 0.01) {
    ctx.save();
    ctx.globalAlpha *= brandA;
    logoDisc(ctx, b.logo, W / 2, cy, 54, '#fde68a');
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fde68a';
    ctx.font = `900 34px ${b.fontSerif}`;
    ctx.fillText(fitLine(ctx, b.appName, W - 90), W / 2, cy + W * 0.32 + 92);
    ctx.fillStyle = 'rgba(254, 243, 199, 0.85)';
    ctx.font = `bold 18px ${b.fontSans}`;
    ctx.fillText(fitLine(ctx, b.mantra, W - 90), W / 2, cy + W * 0.32 + 128);
    ctx.restore();
  }
  ctx.restore();
}

function templeDoor(ctx: CanvasRenderingContext2D, w: number, H: number, mirror: boolean) {
  const wood = ctx.createLinearGradient(0, 0, w, 0);
  wood.addColorStop(0, mirror ? '#7c2d12' : '#4a1a08');
  wood.addColorStop(0.5, '#8a3a12');
  wood.addColorStop(1, mirror ? '#4a1a08' : '#7c2d12');
  ctx.fillStyle = wood;
  ctx.fillRect(0, 0, w, H);
  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 6;
  ctx.strokeRect(18, 18, w - 36, H - 36);
  ctx.lineWidth = 3;
  ctx.strokeRect(46, 60, w - 92, H * 0.36);
  ctx.strokeRect(46, H * 0.36 + 90, w - 92, H * 0.5);
  for (let r = 0; r < 6; r++) {
    for (let c = 0; c < 3; c++) {
      const sx = 46 + ((c + 0.5) * (w - 92)) / 3;
      const sy = H * 0.36 + 120 + r * ((H * 0.5 - 60) / 5);
      const g = ctx.createRadialGradient(sx - 3, sy - 3, 1, sx, sy, 9);
      g.addColorStop(0, '#fef3c7');
      g.addColorStop(1, '#b45309');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(sx, sy, 8, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Ring handle near the seam.
  const hx = mirror ? 40 : w - 40;
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(hx, H * 0.5, 18, 0, Math.PI * 2);
  ctx.stroke();
}

function introDoors(ctx: CanvasRenderingContext2D, W: number, H: number, p: number, t: number, b: VideoBrand) {
  const open = easeInOut((p - 0.3) / 0.55);
  if (open >= 1) return;
  const half = W / 2;
  ctx.save();
  // Light pouring through the opening.
  const lightA = Math.sin(Math.PI * clamp01(open)) * 0.9;
  if (lightA > 0.01) {
    const g = ctx.createRadialGradient(W / 2, H * 0.45, 10, W / 2, H * 0.45, H * 0.7);
    g.addColorStop(0, `rgba(255, 247, 214, ${lightA.toFixed(3)})`);
    g.addColorStop(1, 'rgba(255, 247, 214, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }
  const dw = half * (1 - open);
  if (dw > 1) {
    ctx.save();
    ctx.scale(dw / half, 1);
    templeDoor(ctx, half, H, false);
    ctx.restore();
    ctx.save();
    ctx.translate(W - dw, 0);
    ctx.scale(dw / half, 1);
    templeDoor(ctx, half, H, true);
    ctx.restore();
  }
  // Brand plaque across the seam before the doors part.
  const plaqueA = 1 - clamp01(open * 3);
  if (plaqueA > 0.01) {
    ctx.save();
    ctx.globalAlpha = plaqueA;
    ctx.fillStyle = 'rgba(26, 10, 4, 0.72)';
    ctx.beginPath();
    ctx.roundRect(60, H * 0.22, W - 120, 300, 28);
    ctx.fill();
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 3;
    ctx.stroke();
    brandBlock(ctx, W, H * 0.22 + 90, b, '#fde68a', 'rgba(254, 243, 199, 0.85)', 1);
    // A temple bell swinging above.
    const sw = Math.sin(t * 5) * 0.25;
    ctx.translate(W / 2, H * 0.1);
    ctx.rotate(sw);
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.moveTo(-34, 60);
    ctx.quadraticCurveTo(-30, 0, 0, 0);
    ctx.quadraticCurveTo(30, 0, 34, 60);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#92400e';
    ctx.beginPath();
    ctx.arc(0, 66, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

/** The opening (t < 3 s) for every style except the envelope. */
export function drawVideoStyleIntro(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  t: number,
  style: VideoStyleId,
  pal: LuxuryThemePalette,
  brand: VideoBrand
): void {
  if (t >= VIDEO_INTRO_SEC || style === 'envelope') return;
  const p = t / VIDEO_INTRO_SEC;
  if (style === 'diya') introDiya(ctx, W, H, p, t, brand);
  else if (style === 'petals') introPetals(ctx, W, H, p, t, pal, brand);
  else if (style === 'mandala') introMandala(ctx, W, H, p, t, pal, brand);
  else introDoors(ctx, W, H, p, t, brand);
}

/** Change-over burst as the greeting appears (2.15–3.6 s), envelope has its own confetti. */
export function drawVideoStyleBurst(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  t: number,
  style: VideoStyleId,
  pal: LuxuryThemePalette
): void {
  if (style === 'envelope' || t < 2.15 || t > 3.6) return;
  const k = clamp01((t - 2.15) / 1.45);
  const cx = W / 2;
  const cy = H * 0.44;
  ctx.save();
  ctx.globalAlpha = 1 - k;
  if (style === 'diya') {
    for (let i = 0; i < 26; i++) {
      const a = -Math.PI / 2 + (rnd(i, 7) - 0.5) * 2.4;
      const d = 60 + k * (220 + rnd(i, 8) * 240);
      ctx.fillStyle = i % 2 ? '#fde047' : '#fb923c';
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * d, H * 0.7 + Math.sin(a) * d + k * k * 160, 3 + rnd(i, 9) * 3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (style === 'petals') {
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2 + k * 3;
      const d = 30 + k * (260 + (i % 3) * 60);
      petal(ctx, cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.8, 10, a + k * 4, i % 2 ? pal.floralPrimary : '#fbbf24');
    }
  } else if (style === 'mandala') {
    ctx.strokeStyle = pal.goldMain;
    for (let r = 0; r < 3; r++) {
      ctx.lineWidth = 4 - r;
      ctx.beginPath();
      ctx.arc(cx, cy, 40 + k * (W * 0.55) + r * 36, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else {
    const g = ctx.createRadialGradient(cx, cy, 10, cx, cy, W * (0.3 + k * 0.6));
    g.addColorStop(0, 'rgba(255, 247, 214, 0.75)');
    g.addColorStop(1, 'rgba(255, 247, 214, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }
  ctx.restore();
}

/** Gentle motion behind the words for the whole video. */
export function drawVideoStyleBackFx(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  t: number,
  style: VideoStyleId,
  pal: LuxuryThemePalette
): void {
  if (style === 'diya') {
    ctx.save();
    for (let i = 0; i < 18; i++) {
      const x = rnd(i, 11) * W + Math.sin(t * 1.3 + i) * 14;
      const y = H - ((t * (36 + rnd(i, 12) * 40) + rnd(i, 13) * H) % (H * 0.92));
      const a = 0.25 + 0.4 * Math.abs(Math.sin(t * 3 + i));
      ctx.fillStyle = `rgba(253, 224, 71, ${a.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(x, y, 1.8 + rnd(i, 14) * 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  } else if (style === 'mandala') {
    ctx.save();
    ctx.globalAlpha = 0.1;
    drawRangoliMandala(ctx, W / 2, H * 0.47, W * 0.46, [pal.goldMain, pal.goldMain, pal.goldMain, pal.goldMain], t * 0.12);
    ctx.restore();
  } else if (style === 'doors') {
    ctx.save();
    ctx.globalAlpha = 0.08;
    ctx.fillStyle = '#fde68a';
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI + t * 0.05;
      ctx.beginPath();
      ctx.moveTo(W / 2, -20);
      ctx.lineTo(W / 2 + Math.cos(a) * H * 1.2 - 30, Math.sin(a) * H * 1.2);
      ctx.lineTo(W / 2 + Math.cos(a) * H * 1.2 + 30, Math.sin(a) * H * 1.2);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }
}

/** Motion in front of the words (kept sparse so text stays readable). */
export function drawVideoStyleFrontFx(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  t: number,
  style: VideoStyleId,
  pal: LuxuryThemePalette
): void {
  if (style !== 'petals' || t < 2.4) return;
  ctx.save();
  ctx.globalAlpha = 0.8 * clamp01((t - 2.4) / 0.8);
  const colors = [pal.floralPrimary, '#f97316', '#fbbf24'];
  for (let i = 0; i < 14; i++) {
    const x = rnd(i, 21) * W + Math.sin(t * 1.6 + i) * 26;
    const y = ((t * (55 + rnd(i, 22) * 50) + rnd(i, 23) * H) % (H + 60)) - 30;
    petal(ctx, x, y, 7 + rnd(i, 24) * 4, t * 1.5 + i, colors[i % colors.length]);
  }
  for (let i = 0; i < 3; i++) {
    const x = rnd(i, 31) * W;
    const y = ((t * 48 + rnd(i, 32) * H) % (H + 80)) - 40;
    drawFlowerBlossom(ctx, x, y, 12, 8, '#f97316', '#fde047', t + i);
  }
  ctx.restore();
}
