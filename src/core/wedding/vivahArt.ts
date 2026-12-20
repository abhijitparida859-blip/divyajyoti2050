// ============================================================================
//  DRAWING THE WEDDING CARD (Canvas 2D, on the phone, no server)
//  Card pages are 1080 × 1350 (4:5, the shape WhatsApp shows whole). Every word comes from the
//  family's draft (vivahInvite.ts); ornaments are in vivahDecor.ts, the painted scenes in
//  core/social/sceneArt.ts, and the video in vivahVideo.ts.
// ============================================================================
import { paintScenePanorama, drawDiyaLamp } from '../social/sceneArt';
import { PHOTO_SCENIC_FRAMES, type ScenicLandscapeKind } from '../social/scenicFramesCatalog';
import {
  CARD_WORDS,
  activeRituals,
  clockWords,
  dateWords,
  dearLine,
  digits,
  familyLines,
  guestLine,
  occasionTitle,
  pick,
  ritualDate,
  ritualLabel,
  ritualTime,
  RITUALS,
  venueMapUrl,
  type VivahInvite,
  type VivahPage,
} from './vivahInvite';
import {
  GOLD_FOIL,
  SANS,
  SERIF,
  appMark,
  archPath,
  bouquet,
  center,
  clip,
  cornerScroll,
  dateBlock,
  drawBand,
  drawKalash,
  drawPhoto,
  drawQr,
  drawToran,
  drawTower,
  fitFont,
  foil,
  glow,
  goldFrame,
  hexRgb,
  lantern,
  lotus,
  mandala,
  mandap,
  mix,
  nameFont,
  ornamentLine,
  pill,
  ritualIcon,
  roundRect,
  vGrad,
  wrap,
  type Ctx,
} from './vivahDecor';
import { lookOf, type VivahLook } from './vivahLooks';

export const CARD_W = 1080;
export const CARD_H = 1350;

export type PhotoImage = (CanvasImageSource & { width: number; height: number }) | null;

export const lookFor = (inv: VivahInvite): VivahLook => lookOf(inv.look, inv.tone);
/** Light looks carry dark letters on paper; the others gold letters on a dark ground. */
export const isLight = (look: VivahLook): boolean => look.frame === 'floral';

/** Gold for dark grounds, deep ink for paper: the blend the couple's names are filled with. */
export const nameStops = (look: VivahLook, onPaper: boolean): readonly string[] =>
  onPaper ? [mix(look.ink, '#ffffff', 0.22), look.ink, mix(look.ink, '#000000', 0.22), look.ink] : GOLD_FOIL;

/** Petal and leaf colours of a floral look's bouquets. */
export function bouquetColours(look: VivahLook): { petals: [string, string, string]; green: [string, string] } {
  if (look.id === 'alpana') return { petals: ['#fff1ea', mix(look.gold[1], '#ffffff', 0.45), look.gold[1]], green: ['#7fae72', '#3f7445'] };
  return { petals: [mix(look.gold[0], '#ffffff', 0.72), mix(look.gold[1], '#ffffff', 0.42), mix(look.gold[2], '#ffffff', 0.08)], green: ['#a9c79c', '#5f8a62'] };
}

/** One of the app's painted scenes, filling a box. */
export function paintScene(ctx: Ctx, kind: ScenicLandscapeKind, x: number, y: number, w: number, h: number) {
  const frame = PHOTO_SCENIC_FRAMES.find((f) => f.sceneKind === kind) || PHOTO_SCENIC_FRAMES[0];
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  paintScenePanorama(ctx, { x, y, w, h }, frame, 1.2, false);
  ctx.restore();
}

/** A soft round shade where the words stand: it hides the bright ground and doors of a painted scene. */
export function calmShade(ctx: Ctx, rgb: string, W: number, H: number) {
  const calm = ctx.createRadialGradient(W / 2, H * 0.55, 0, W / 2, H * 0.55, H * 0.42);
  calm.addColorStop(0, `rgba(${rgb},0.72)`);
  calm.addColorStop(0.55, `rgba(${rgb},0.5)`);
  calm.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = calm;
  ctx.fillRect(0, 0, W, H);
}

/** Fills a box with a photo; what does not fit is cut mostly from below, so faces stay. */
export function coverPhoto(ctx: Ctx, img: NonNullable<PhotoImage>, x: number, y: number, w: number, h: number, zoom = 1) {
  const s = Math.max(w / img.width, h / img.height) * zoom;
  const dw = img.width * s;
  const dh = img.height * s;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.drawImage(img, x - (dw - w) / 2, y - (dh - h) * 0.3, dw, dh);
  ctx.restore();
}

export const groomName = (inv: VivahInvite) => inv.groom.trim() || (inv.lang === 'or' ? 'ବର' : inv.lang === 'hi' ? 'वर' : 'Groom');
export const brideName = (inv: VivahInvite) => inv.bride.trim() || (inv.lang === 'or' ? 'କନ୍ୟା' : inv.lang === 'hi' ? 'वधू' : 'Bride');

/** Lagna and venue on one line, or on two when one line would get too small to read. */
function placeLines(ctx: Ctx, inv: VivahInvite, cx: number, y: number, maxW: number, max: number, min: number, weight: string, family: string, color: string) {
  const parts: string[] = [];
  if (inv.lagna) parts.push(`${pick(CARD_WORDS.lagna, inv.lang)} ${clockWords(inv.lagna, inv.lang)}`);
  if (inv.venue.trim()) parts.push(inv.venue.trim());
  const one = parts.join(' · ');
  const fits = max * 0.8;
  ctx.font = `${weight} ${fits}px ${family}`;
  if (parts.length < 2 || ctx.measureText(one).width <= maxW) center(ctx, one, cx, y, maxW, max, min, weight, family, color);
  else parts.forEach((p, i) => center(ctx, p, cx, y + (i - 0.28) * max * 1.06, maxW, max * 0.84, min * 0.85, weight, family, color));
}

/** Both names with "and" between two small lines. Sizes are in the caller's pixels. */
export function coupleNames(ctx: Ctx, inv: VivahInvite, cx: number, y1: number, yAnd: number, y2: number, maxW: number, max: number, min: number, stops: readonly string[], andInk: string, shadow: string) {
  const a = groomName(inv);
  const b = brideName(inv);
  const fa = nameFont(inv.nameStyle, a);
  const fb = nameFont(inv.nameStyle, b);
  // the running hand has small letters, so it may grow
  const k = /Great Vibes/.test(fa.family) ? 1.3 : 1;
  // both names in one size: the longer one decides
  const size = Math.min(fitFont(ctx, a, maxW, max * k, min, fa.weight, fa.family), fitFont(ctx, b, maxW, max * k, min, fb.weight, fb.family));
  foil(ctx, a, cx, y1, maxW, size, min, fa.weight, fa.family, stops, shadow);
  foil(ctx, b, cx, y2, maxW, size, min, fb.weight, fb.family, stops, shadow);
  const word = pick(CARD_WORDS.and, inv.lang);
  const s = center(ctx, word, cx, yAnd, maxW * 0.4, max * 0.42, min * 0.5, '600', SERIF, andInk);
  const half = ctx.measureText(word).width / 2 + s * 0.5;
  ctx.strokeStyle = andInk;
  ctx.lineWidth = Math.max(1, s * 0.05);
  ctx.beginPath();
  for (const d of [-1, 1]) {
    ctx.moveTo(cx + d * half, yAnd - s * 0.28);
    ctx.lineTo(cx + d * (half + maxW * 0.13), yAnd - s * 0.28);
  }
  ctx.stroke();
}

/** A fine dotted weave, so a plain ground looks like printed paper or silk. */
export function weave(ctx: Ctx, W: number, H: number, u: number, color: string, alpha: number) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.globalAlpha *= alpha;
  const step = u * 4.4;
  for (let row = 0, y = step / 2; y < H; y += step / 2, row++)
    for (let x = (row % 2) * (step / 2); x < W + step; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, y - u * 0.5);
      ctx.lineTo(x + u * 0.28, y);
      ctx.lineTo(x, y + u * 0.5);
      ctx.lineTo(x - u * 0.28, y);
      ctx.closePath();
      ctx.fill();
    }
  ctx.restore();
}

/** Dark veil over a picture: strongest where the words stand. */
export function veil(ctx: Ctx, look: VivahLook, W: number, H: number, top: number, mid: number, bottom: number) {
  const rgb = hexRgb(look.outer[1]);
  calmShade(ctx, rgb, W, H);
  ctx.fillStyle = vGrad(ctx, 0, H, [`rgba(${rgb},${top})`, `rgba(${rgb},${mid})`, `rgba(${rgb},${mid})`, `rgba(${rgb},${bottom})`]);
  ctx.fillRect(0, 0, W, H);
}

// ── Covers ───────────────────────────────────────────────────────────────────

function coverArch(ctx: Ctx, inv: VivahInvite, guest: string, photo: PhotoImage, W: number, H: number) {
  const look = lookFor(inv);
  const lang = inv.lang;
  const u = W / 100;
  const dw = dateWords(inv.date, lang);
  const bg = ctx.createRadialGradient(W / 2, H * 0.4, W * 0.1, W / 2, H * 0.4, W * 0.95);
  bg.addColorStop(0, mix(look.outer[0], '#ffffff', 0.08));
  bg.addColorStop(0.45, look.outer[0]);
  bg.addColorStop(1, look.outer[1]);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  weave(ctx, W, H, u, look.gold[1], 0.22);
  mandala(ctx, W / 2, H * 0.3, u * 52, look.gold[1], 0.32);
  goldFrame(ctx, W, H, u * 2.4, look.gold, 0);
  // pillars with rings and a lotus foot
  for (const px of [u * 12.4, W - u * 12.4]) {
    ctx.fillStyle = vGrad(ctx, H * 0.36, H * 0.94, [look.gold[0], look.gold[1], look.gold[2], look.gold[1]]);
    ctx.fillRect(px - u * 2.4, H * 0.37, u * 4.8, H * 0.555);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(px - u * 1.5, H * 0.37, u * 0.7, H * 0.555);
    ctx.fillStyle = look.gold[0];
    for (const [yy, ww, hh] of [[H * 0.356, 8.4, 2], [H * 0.378, 6.4, 1], [H * 0.6, 6, 0.9], [H * 0.612, 6, 0.9], [H * 0.9, 6.4, 1], [H * 0.918, 8.4, 2.2]] as const) {
      roundRect(ctx, px - (u * ww) / 2, yy, u * ww, u * hh, u * 0.45);
      ctx.fill();
    }
    lotus(ctx, px, H * 0.356, u * 4.6, look.gold[0], look.gold[2]);
  }
  // the arch: shadow, gold edge, paper
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = u * 3;
  archPath(ctx, u * 17, W - u * 17, H * 0.1, H * 0.945);
  ctx.fillStyle = vGrad(ctx, H * 0.1, H * 0.945, look.paper);
  ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.clip();
  mandala(ctx, W / 2, H * 0.57, u * 34, look.gold[1], 0.17);
  ctx.restore();
  archPath(ctx, u * 17, W - u * 17, H * 0.1, H * 0.945);
  ctx.lineWidth = u * 1.3;
  ctx.strokeStyle = vGrad(ctx, H * 0.1, H * 0.945, [look.gold[0], look.gold[1], look.gold[2], look.gold[1], look.gold[0]]);
  ctx.stroke();
  archPath(ctx, u * 19.6, W - u * 19.6, H * 0.13, H * 0.932);
  ctx.lineWidth = u * 0.25;
  ctx.stroke();
  drawToran(ctx, u * 5, W - u * 5, u * 4.6, u * 1.3, 9, 6);
  for (const lx of [u * 12.4, W - u * 12.4]) lantern(ctx, lx, u * 8, u * 13, u * 6.2, look.gold, 0);
  const ey = H * 0.272;
  glow(ctx, W / 2, ey, u * 17, look.gold[0], 0.7);
  if (photo) drawPhoto(ctx, photo, W / 2, ey, u * 10, look.gold[1]);
  else drawKalash(ctx, W / 2, ey - u * 2, u * 14, look.gold);
  const innerW = W - u * 44;
  center(ctx, lang === 'en' ? occasionTitle(inv) : `॥ ${occasionTitle(inv)} ॥`, W / 2, H * 0.397, innerW, u * 4.2, u * 2.8, '700', SERIF, look.ink);
  coupleNames(ctx, inv, W / 2, H * 0.492, H * 0.556, H * 0.646, innerW, u * 12, u * 3.4, nameStops(look, true), look.gold[2], `rgba(${hexRgb(look.gold[0])},0.9)`);
  if (dw) dateBlock(ctx, dw, W / 2, H * 0.732, innerW * 0.92, look.ink, look.text, look.gold[1]);
  else ornamentLine(ctx, W / 2, H * 0.725, u * 20, look.gold[1], u);
  placeLines(ctx, inv, W / 2, H * 0.818, innerW, u * 3.5, u * 2.3, '600', SANS, look.text);
  pill(ctx, guestLine(guest, lang), W / 2, H * 0.874, innerW + u * 3, u * 7.2, look.pill, look.pillInk);
  for (const d of [-1, 1]) drawDiyaLamp(ctx, W / 2 + d * u * 35, H - u * 4.2, u * 2.1, 0, false, 0);
  appMark(ctx, W, H, look.gold[0]);
}

function coverFloral(ctx: Ctx, inv: VivahInvite, guest: string, photo: PhotoImage, W: number, H: number) {
  const look = lookFor(inv);
  const lang = inv.lang;
  const u = W / 100;
  const dw = dateWords(inv.date, lang);
  ctx.fillStyle = vGrad(ctx, 0, H, look.outer);
  ctx.fillRect(0, 0, W, H);
  weave(ctx, W, H, u, look.gold[1], 0.1);
  ctx.save();
  ctx.shadowColor = `rgba(${hexRgb(look.gold[2])},0.35)`;
  ctx.shadowBlur = u * 4;
  ctx.fillStyle = vGrad(ctx, 0, H, ['#ffffff', look.paper[0]]);
  roundRect(ctx, u * 6, u * 6, W - u * 12, H - u * 12, u * 42);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = vGrad(ctx, 0, H, [look.gold[0], look.gold[1], look.gold[2], look.gold[1]]);
  ctx.lineWidth = u * 0.6;
  roundRect(ctx, u * 6, u * 6, W - u * 12, H - u * 12, u * 42);
  ctx.stroke();
  ctx.lineWidth = u * 0.2;
  roundRect(ctx, u * 7.6, u * 7.6, W - u * 15.2, H - u * 15.2, u * 40);
  ctx.stroke();
  mandala(ctx, W / 2, H * 0.5, u * 40, look.gold[1], look.id === 'alpana' ? 0.2 : 0.11);
  if (look.id === 'alpana') {
    // rice-paste rings where the corners are free of flowers
    for (const [x, y] of [[W - u * 14, u * 14], [u * 14, H - u * 14]]) mandala(ctx, x, y, u * 12, look.gold[1], 0.75);
  }
  const { petals, green } = bouquetColours(look);
  bouquet(ctx, u * 2, u * 2, u * 40, 0, petals, green, look.gold[1]);
  bouquet(ctx, W - u * 2, H - u * 2, u * 30, 2, petals, green, look.gold[1]);
  const innerW = W - u * 28;
  let y = H * 0.265;
  if (photo) {
    glow(ctx, W / 2, H * 0.205, u * 17, look.gold[0], 0.6);
    drawPhoto(ctx, photo, W / 2, H * 0.205, u * 11, look.gold[1]);
    y = H * 0.335;
  }
  ctx.save();
  if (lang === 'en') (ctx as Ctx & { letterSpacing?: string }).letterSpacing = `${Math.round(u * 0.7)}px`;
  center(ctx, lang === 'en' ? 'TOGETHER WITH THEIR FAMILIES' : pick(CARD_WORDS.invocation, lang), W / 2, y, innerW * 0.8, u * 3, u * 2.1, '600', SANS, look.text);
  ctx.restore();
  center(ctx, occasionTitle(inv), W / 2, y + u * 6, innerW, u * 4.6, u * 3, '700', SERIF, look.gold[2]);
  coupleNames(ctx, inv, W / 2, H * 0.487, H * 0.553, H * 0.645, innerW, u * 13, u * 3.4, nameStops(look, true), look.gold[2], '');
  if (dw) dateBlock(ctx, dw, W / 2, H * 0.732, innerW * 0.72, look.ink, look.text, look.gold[1]);
  else ornamentLine(ctx, W / 2, H * 0.725, u * 18, look.gold[1], u * 0.9);
  placeLines(ctx, inv, W / 2 - u * 2, H * 0.811, u * 54, u * 3.5, u * 2.3, '600', SANS, look.text);
  // the guest line keeps left of the lower bouquet
  center(ctx, guestLine(guest, lang), W / 2 - u * 6, H * 0.863, u * 48, u * 4, u * 2.5, '700', SERIF, look.ink);
  appMark(ctx, W, H, look.gold[2]);
}

function coverTemple(ctx: Ctx, inv: VivahInvite, guest: string, photo: PhotoImage, W: number, H: number) {
  const look = lookFor(inv);
  const lang = inv.lang;
  const u = W / 100;
  const dw = dateWords(inv.date, lang);
  const bg = ctx.createRadialGradient(W / 2, H * 0.24, W * 0.05, W / 2, H * 0.4, W * 1.05);
  bg.addColorStop(0, mix(look.outer[0], '#ffffff', 0.14));
  bg.addColorStop(0.5, look.outer[0]);
  bg.addColorStop(1, look.outer[1]);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  weave(ctx, W, H, u, look.gold[1], 0.14);
  mandala(ctx, W / 2, H * 0.215, u * 31, look.gold[1], 0.6);
  goldFrame(ctx, W, H, u * 2.6, look.gold, 0);
  drawBand(ctx, look, u * 8, W - u * 8, u * 8.4, u * 1.25);
  drawBand(ctx, look, u * 8, W - u * 8, H - u * 8.4, u * 1.25);
  glow(ctx, W / 2, H * 0.22, u * 28, look.gold[0], 0.4);
  if (photo) drawPhoto(ctx, photo, W / 2, H * 0.205, u * 12, look.gold[1]);
  else drawTower(ctx, look, W / 2, H * 0.312, u * 23);
  ctx.fillStyle = vGrad(ctx, H * 0.312, H * 0.326, [look.gold[0], look.gold[2]]);
  roundRect(ctx, u * 30, H * 0.312, W - u * 60, u * 1.4, u * 0.6);
  ctx.fill();
  for (const d of [-1, 1]) {
    lantern(ctx, W / 2 + d * u * 35, u * 11, u * 9, u * 7, look.gold, 0);
    drawDiyaLamp(ctx, W / 2 + d * u * 25, H * 0.326, u * 2, 0, false, 0);
  }
  const innerW = W - u * 22;
  center(ctx, occasionTitle(inv), W / 2, H * 0.398, innerW, u * 5.4, u * 3.5, '700', SERIF, look.gold[0]);
  coupleNames(ctx, inv, W / 2, H * 0.497, H * 0.563, H * 0.657, innerW, u * 13, u * 3.4, GOLD_FOIL, look.gold[1], 'rgba(0,0,0,0.55)');
  if (dw) dateBlock(ctx, dw, W / 2, H * 0.742, innerW * 0.66, GOLD_FOIL, look.outerInk, look.gold[1]);
  else ornamentLine(ctx, W / 2, H * 0.735, u * 20, look.gold[1], u);
  placeLines(ctx, inv, W / 2, H * 0.823, innerW, u * 3.7, u * 2.5, '600', SANS, look.outerInk);
  pill(ctx, guestLine(guest, lang), W / 2, H * 0.879, innerW - u * 6, u * 7.4, look.pill, look.pillInk);
  appMark(ctx, W, H, look.gold[0]);
}

function coverScene(ctx: Ctx, inv: VivahInvite, guest: string, photo: PhotoImage, W: number, H: number) {
  const look = lookFor(inv);
  const lang = inv.lang;
  const u = W / 100;
  const dw = dateWords(inv.date, lang);
  paintScene(ctx, look.scenes[0], 0, 0, W, H);
  if (look.id === 'phool') {
    // flowers all round, the words on a paper arch
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = u * 4;
    archPath(ctx, u * 11, W - u * 11, H * 0.06, H * 0.935);
    ctx.fillStyle = vGrad(ctx, 0, H, look.paper);
    ctx.globalAlpha = 0.95;
    ctx.fill();
    ctx.restore();
    for (const [i, w] of [[11, 1], [13.6, 0.25]] as const) {
      archPath(ctx, u * i, W - u * i, H * 0.06 + (i - 11) * u * 1.3, H * 0.935 - (i - 11) * u);
      ctx.strokeStyle = vGrad(ctx, 0, H, [look.gold[1], look.gold[2], look.gold[1]]);
      ctx.lineWidth = u * w;
      ctx.stroke();
    }
    mandala(ctx, W / 2, H * 0.54, u * 36, look.gold[1], 0.2);
    const { petals, green } = { petals: ['#fff4f6', mix(look.ink, '#ffffff', 0.62), mix(look.ink, '#ffffff', 0.2)] as const, green: ['#8fbf7f', '#3f7a48'] as const };
    bouquet(ctx, -u * 3, H + u * 3, u * 34, 3, petals, green, look.gold[1]);
    bouquet(ctx, W + u * 3, H + u * 3, u * 34, 2, petals, green, look.gold[1]);
    const innerW = W - u * 36;
    const ey = H * 0.235;
    glow(ctx, W / 2, ey, u * 18, look.gold[0], 0.6);
    if (photo) drawPhoto(ctx, photo, W / 2, ey, u * 11, look.gold[1]);
    else drawKalash(ctx, W / 2, ey - u * 2, u * 15, look.gold);
    center(ctx, occasionTitle(inv), W / 2, H * 0.37, innerW, u * 4.6, u * 3, '700', SERIF, look.gold[2]);
    coupleNames(ctx, inv, W / 2, H * 0.468, H * 0.532, H * 0.622, innerW, u * 12.5, u * 3.4, nameStops(look, true), look.gold[2], '');
    if (dw) dateBlock(ctx, dw, W / 2, H * 0.707, innerW * 0.8, look.ink, look.text, look.gold[1]);
    placeLines(ctx, inv, W / 2, H * 0.788, innerW * 0.94, u * 3.5, u * 2.3, '600', SANS, look.text);
    pill(ctx, guestLine(guest, lang), W / 2, H * 0.853, u * 50, u * 7, look.pill, look.pillInk);
    appMark(ctx, W, H, '#fff8ee');
    return;
  }
  veil(ctx, look, W, H, 0.5, 0.66, 0.74);
  goldFrame(ctx, W, H, u * 3, look.gold, u * 13);
  const ey = H * 0.215;
  glow(ctx, W / 2, ey, u * 26, look.gold[0], 0.4);
  mandala(ctx, W / 2, ey, u * 21, look.gold[0], 0.85);
  ctx.fillStyle = look.outer[1];
  ctx.beginPath();
  ctx.arc(W / 2, ey, u * 11.6, 0, Math.PI * 2);
  ctx.fill();
  if (photo) drawPhoto(ctx, photo, W / 2, ey, u * 11.4, look.gold[1]);
  else {
    ctx.strokeStyle = look.gold[1];
    ctx.lineWidth = u * 0.5;
    ctx.stroke();
    drawKalash(ctx, W / 2, ey - u * 1.8, u * 13, look.gold);
  }
  const innerW = W - u * 22;
  center(ctx, occasionTitle(inv), W / 2, H * 0.395, innerW, u * 5, u * 3.4, '700', SERIF, look.gold[0]);
  coupleNames(ctx, inv, W / 2, H * 0.5, H * 0.568, H * 0.667, innerW, u * 14, u * 3.4, GOLD_FOIL, look.gold[1], 'rgba(0,0,0,0.6)');
  if (dw) dateBlock(ctx, dw, W / 2, H * 0.757, innerW * 0.66, GOLD_FOIL, look.outerInk, look.gold[1]);
  else ornamentLine(ctx, W / 2, H * 0.75, u * 20, look.gold[1], u);
  placeLines(ctx, inv, W / 2, H * 0.84, innerW * 0.92, u * 3.8, u * 2.5, '600', SANS, look.outerInk);
  pill(ctx, guestLine(guest, lang), W / 2, H * 0.897, innerW - u * 14, u * 7.2, look.pill, look.pillInk);
  appMark(ctx, W, H, look.gold[0]);
}

function coverPhotoPage(ctx: Ctx, inv: VivahInvite, guest: string, photo: NonNullable<PhotoImage>, W: number, H: number) {
  const look = lookFor(inv);
  const lang = inv.lang;
  const u = W / 100;
  const dw = dateWords(inv.date, lang);
  ctx.fillStyle = look.outer[1];
  ctx.fillRect(0, 0, W, H);
  coverPhoto(ctx, photo, 0, 0, W, H * 0.68);
  const rgb = hexRgb(look.outer[1]);
  ctx.fillStyle = vGrad(ctx, 0, H * 0.2, [`rgba(${rgb},0.6)`, `rgba(${rgb},0)`]);
  ctx.fillRect(0, 0, W, H * 0.2);
  ctx.fillStyle = vGrad(ctx, H * 0.36, H * 0.69, [`rgba(${rgb},0)`, `rgba(${rgb},0.72)`, `rgba(${rgb},1)`]);
  ctx.fillRect(0, H * 0.36, W, H * 0.33);
  mandala(ctx, W / 2, H * 1.02, u * 50, look.gold[1], 0.22);
  goldFrame(ctx, W, H, u * 3, look.gold, u * 13);
  const innerW = W - u * 18;
  center(ctx, occasionTitle(inv), W / 2, H * 0.562, innerW, u * 4.8, u * 3.2, '700', SERIF, look.gold[0]);
  coupleNames(ctx, inv, W / 2, H * 0.634, H * 0.681, H * 0.754, innerW, u * 9.6, u * 3.4, GOLD_FOIL, look.gold[1], 'rgba(0,0,0,0.6)');
  if (dw) center(ctx, dw.long, W / 2, H * 0.816, innerW * 0.9, u * 4.2, u * 2.8, '700', SANS, look.outerInk);
  placeLines(ctx, inv, W / 2, H * 0.858, innerW * 0.86, u * 3.6, u * 2.4, '500', SANS, look.gold[0]);
  pill(ctx, guestLine(guest, lang), W / 2, H * 0.916, innerW - u * 16, u * 6.6, look.pill, look.pillInk);
  appMark(ctx, W, H, look.gold[0]);
}

function drawCover(ctx: Ctx, inv: VivahInvite, guest: string, photo: PhotoImage, W: number, H: number) {
  const look = lookFor(inv);
  if (look.frame === 'jharokha') coverArch(ctx, inv, guest, photo, W, H);
  else if (look.frame === 'floral') coverFloral(ctx, inv, guest, photo, W, H);
  else if (look.frame === 'temple') coverTemple(ctx, inv, guest, photo, W, H);
  else if (look.frame === 'photo' && photo) coverPhotoPage(ctx, inv, guest, photo, W, H);
  else coverScene(ctx, inv, guest, photo, W, H);
}

// ── Inner pages ──────────────────────────────────────────────────────────────

const HEAD = 0.155; // share of the page taken by the coloured head

/** Paper of the inner pages with the look's own head, title in it, and a faint mandala below. */
function drawPaper(ctx: Ctx, look: VivahLook, title: string, W: number, H: number) {
  const u = W / 100;
  ctx.fillStyle = vGrad(ctx, 0, H, look.paper);
  ctx.fillRect(0, 0, W, H);
  weave(ctx, W, H, u, look.gold[1], 0.07);
  mandala(ctx, W / 2, H * 0.6, u * 44, look.gold[1], 0.12);
  if (isLight(look)) {
    ctx.strokeStyle = look.gold[1];
    ctx.lineWidth = u * 0.45;
    ctx.strokeRect(u * 3, u * 3, W - u * 6, H - u * 6);
    ctx.lineWidth = u * 0.18;
    ctx.strokeRect(u * 4.2, u * 4.2, W - u * 8.4, H - u * 8.4);
    const { petals, green } = bouquetColours(look);
    bouquet(ctx, u, u, u * 24, 0, petals, green, look.gold[1]);
    bouquet(ctx, W - u, u, u * 24, 1, petals, green, look.gold[1]);
    center(ctx, title, W / 2, H * 0.115, W - u * 54, u * 7, u * 4, '700', SERIF, look.ink);
    ornamentLine(ctx, W / 2, H * 0.14, u * 14, look.gold[1], u * 0.8);
    return;
  }
  const h = H * HEAD;
  const scallops = 9;
  const sw = W / scallops;
  const head = () => {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(W, 0);
    ctx.lineTo(W, h - sw * 0.3);
    for (let i = scallops - 1; i >= 0; i--) ctx.quadraticCurveTo((i + 0.5) * sw, h + sw * 0.42, i * sw, h - sw * 0.3);
    ctx.closePath();
  };
  ctx.save();
  head();
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.35)';
  ctx.shadowBlur = u * 2;
  ctx.fillStyle = look.outer[0];
  ctx.fill();
  ctx.restore();
  ctx.clip();
  if (look.frame === 'scene' || look.frame === 'photo') {
    paintScene(ctx, look.scenes[0], 0, -H * 0.2, W, H * 0.62);
    ctx.fillStyle = `rgba(${hexRgb(look.outer[1])},0.6)`;
    ctx.fillRect(0, 0, W, h + sw);
  } else {
    ctx.fillStyle = vGrad(ctx, 0, h, look.outer);
    ctx.fillRect(0, 0, W, h + sw);
    weave(ctx, W, h + sw, u, look.gold[1], 0.2);
  }
  mandala(ctx, W / 2, h * 0.5, u * 30, look.gold[1], 0.45);
  ctx.restore();
  head();
  ctx.strokeStyle = look.gold[1];
  ctx.lineWidth = u * 0.6;
  ctx.stroke();
  ctx.fillStyle = look.gold[1];
  for (let i = 1; i < scallops; i++) {
    ctx.beginPath();
    ctx.arc(i * sw, h + u * 0.2, u * 0.8, 0, Math.PI * 2);
    ctx.fill();
  }
  foil(ctx, title, W / 2, h * 0.62, W - u * 24, u * 8, u * 4.5, '700', SERIF, GOLD_FOIL, 'rgba(0,0,0,0.55)');
  ctx.strokeStyle = look.gold[1];
  ctx.lineWidth = u * 0.3;
  ctx.beginPath();
  ctx.moveTo(u * 3, h + u * 4);
  ctx.lineTo(u * 3, H - u * 3);
  ctx.lineTo(W - u * 3, H - u * 3);
  ctx.lineTo(W - u * 3, h + u * 4);
  ctx.stroke();
  cornerScroll(ctx, W - u * 4, H - u * 4, u * 9, 2, look.gold[1]);
  cornerScroll(ctx, u * 4, H - u * 4, u * 9, 3, look.gold[1]);
}

/** White card with a gold edge for a block of words. */
function panel(ctx: Ctx, look: VivahLook, x: number, y: number, w: number, h: number, r: number) {
  ctx.save();
  ctx.shadowColor = `rgba(${hexRgb(look.gold[2])},0.35)`;
  ctx.shadowBlur = r * 0.7;
  ctx.shadowOffsetY = r * 0.12;
  ctx.fillStyle = 'rgba(255,255,255,0.86)';
  roundRect(ctx, x, y, w, h, r);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = look.gold[0];
  ctx.lineWidth = Math.max(1, r * 0.07);
  roundRect(ctx, x, y, w, h, r);
  ctx.stroke();
}

export interface ProgrammeRow {
  id: (typeof RITUALS)[number]['id'];
  label: string;
  tone: string;
  when: string;
  place: string;
}

/** The ceremonies in the order they happen, with the words the card and the video print. */
export function programmeRows(inv: VivahInvite): ProgrammeRow[] {
  const order = (id: string) => RITUALS.findIndex((x) => x.id === id);
  return activeRituals(inv)
    .map((r) => ({ r, date: ritualDate(inv, r) }))
    .sort((a, b) => (a.date || '9').localeCompare(b.date || '9') || order(a.r.id) - order(b.r.id))
    .map(({ r, date }) => {
      const dw = dateWords(date, inv.lang);
      return {
        id: r.id,
        label: ritualLabel(r.id, inv.lang),
        tone: RITUALS[order(r.id)].tone,
        when: [dw ? `${dw.short}, ${dw.weekday}` : '', clockWords(ritualTime(inv, r), inv.lang)].filter(Boolean).join(' · '),
        place: r.place.trim() || (r.id === 'phere' || r.id === 'baraat' ? inv.venue.trim() : ''),
      };
    });
}

function drawProgramme(ctx: Ctx, inv: VivahInvite, W: number, H: number) {
  const look = lookFor(inv);
  const lang = inv.lang;
  const u = W / 100;
  drawPaper(ctx, look, pick(CARD_WORDS.programme, lang), W, H);
  const rows = programmeRows(inv);
  if (!rows.length) {
    const dw = dateWords(inv.date, lang);
    if (dw) dateBlock(ctx, dw, W / 2, H * 0.48, W * 0.62, look.ink, look.text, look.gold[1]);
    center(ctx, inv.lagna ? `${pick(CARD_WORDS.lagna, lang)} ${clockWords(inv.lagna, lang)}` : '', W / 2, H * 0.6, W - u * 20, u * 4.8, u * 3, '600', SANS, look.text);
    appMark(ctx, W, H, look.gold[2]);
    return;
  }
  const top = H * 0.2;
  const bottom = H * 0.945;
  const rowH = Math.min(u * 19, (bottom - top) / rows.length);
  const start = top + (bottom - top - rowH * rows.length) / 2;
  const x = u * 17;
  const rad = Math.min(u * 6.6, rowH * 0.36);
  ctx.strokeStyle = look.gold[1];
  ctx.lineWidth = u * 0.45;
  ctx.setLineDash([u * 1.2, u * 0.9]);
  ctx.beginPath();
  ctx.moveTo(x, start + rowH * 0.5);
  ctx.lineTo(x, start + rowH * (rows.length - 0.5));
  ctx.stroke();
  ctx.setLineDash([]);
  rows.forEach((r, i) => {
    const cy = start + rowH * (i + 0.5);
    const tx = x + rad + u * 4.4;
    const right = W - u * 8;
    const ph = rowH * 0.86;
    panel(ctx, look, x, cy - ph / 2, right - x, ph, u * 2.6);
    ctx.fillStyle = r.tone;
    ctx.fillRect(right - u * 1.1, cy - ph * 0.32, u * 0.6, ph * 0.64);
    ritualIcon(ctx, r.id, x, cy, rad, r.tone);
    const tw = right - tx - u * 2.5;
        ctx.textAlign = 'left';
    fitFont(ctx, r.label, tw, Math.min(u * 5.8, rowH * (r.place ? 0.34 : 0.4)), u * 3, '700', SERIF);
    ctx.fillStyle = look.ink;
    ctx.fillText(clip(ctx, r.label, tw), tx, cy + (r.place ? -rowH * 0.12 : -rowH * 0.02));
    fitFont(ctx, r.when, tw, Math.min(u * 3.9, rowH * 0.26), u * 2.3, '600', SANS);
    ctx.fillStyle = look.text;
    ctx.fillText(clip(ctx, r.when, tw), tx, cy + (r.place ? rowH * 0.11 : rowH * 0.23));
    if (r.place) {
      fitFont(ctx, r.place, tw, Math.min(u * 3.2, rowH * 0.21), u * 2.1, '500', SANS);
      ctx.globalAlpha = 0.85;
      ctx.fillText(clip(ctx, r.place, tw), tx, cy + rowH * 0.31);
      ctx.globalAlpha = 1;
    }
  });
  appMark(ctx, W, H, look.gold[2]);
}

function drawVenue(ctx: Ctx, inv: VivahInvite, W: number, H: number) {
  const look = lookFor(inv);
  const lang = inv.lang;
  const u = W / 100;
  drawPaper(ctx, look, pick(CARD_WORDS.venue, lang), W, H);
  mandap(ctx, W / 2, H * 0.448, u * 34, look.ink, look.gold);
  const innerW = W - u * 18;
  center(ctx, inv.venue.trim(), W / 2, H * 0.505, innerW, u * 7.2, u * 3.8, '700', SERIF, look.ink);
  ctx.font = `500 ${Math.round(u * 3.6)}px ${SANS}`;
  ctx.fillStyle = look.text;
  ctx.textAlign = 'center';
  const lines = wrap(ctx, inv.address.trim(), innerW).slice(0, 3);
  lines.forEach((line, i) => ctx.fillText(clip(ctx, line, innerW), W / 2, H * 0.546 + i * u * 4.9));
  const url = venueMapUrl(inv);
  const qr = inv.mapQr && Boolean(url) && Boolean(inv.venue.trim() || inv.address.trim());
  const boxY = H * 0.655;
  const boxH = H * 0.275;
  panel(ctx, look, u * 8, boxY, W - u * 16, boxH, u * 3);
  const dw = dateWords(inv.date, lang);
  const size = u * 25;
  const textCx = qr ? u * 12 + size + (W - u * 8 - (u * 12 + size)) / 2 : W / 2;
  const textW = qr ? W - u * 8 - (u * 12 + size) - u * 5 : innerW - u * 6;
  if (qr) {
    ctx.fillStyle = look.gold[1];
    ctx.fillRect(u * 11.4, boxY + u * 2.9, size + u * 1.2, size + u * 1.2);
    drawQr(ctx, url, u * 12, boxY + u * 3.5, size, '#1a1206');
    center(ctx, pick(CARD_WORDS.map, lang), u * 12 + size / 2, boxY + boxH - u * 1.9, size, u * 3.2, u * 2.4, '700', SANS, look.ink);
  }
  const items: [string, number, number, string, string, string][] = [];
  if (dw) items.push([dw.long, 4.2, 2.6, '700', SERIF, look.ink]);
  if (inv.lagna) items.push([`${pick(CARD_WORDS.lagna, lang)} ${clockWords(inv.lagna, lang)}`, 3.9, 2.5, '600', SANS, look.text]);
  if (inv.phone.trim()) items.push([`${pick(CARD_WORDS.contact, lang)}: ${digits(inv.phone.trim(), lang)}`, 3.7, 2.4, '600', SANS, look.text]);
  if (qr) items.push([pick(CARD_WORDS.scanMap, lang), 2.9, 2, '500', SANS, look.gold[2]]);
  const gap = Math.min(u * 7.4, boxH / (items.length + 0.6));
  items.forEach(([t, max, min, weight, family, ink], i) => center(ctx, t, textCx, boxY + boxH / 2 + (i - (items.length - 1) / 2) * gap + u * 1.2, textW, u * max, u * min, weight, family, ink));
  appMark(ctx, W, H, look.gold[2]);
}

/** "Mr A, Mrs B" as one name a line. */
export const parentNames = (text: string): string[] => text.split(/[,\n]/).map((p) => p.trim()).filter(Boolean);

function drawFamily(ctx: Ctx, inv: VivahInvite, guest: string, photo: PhotoImage, W: number, H: number) {
  const look = lookFor(inv);
  const lang = inv.lang;
  const u = W / 100;
  drawPaper(ctx, look, pick(CARD_WORDS.family, lang), W, H);
  let top = H * 0.205;
  if (photo) {
    glow(ctx, W / 2, H * 0.265, u * 14, look.gold[0], 0.6);
    drawPhoto(ctx, photo, W / 2, H * 0.265, u * 9, look.gold[1]);
    top = H * 0.35;
  }
  const boxTop = H * 0.735;
  const colW = (W - u * 18) / 2;
  const textW = colW - u * 5;
  const sides: [string, string, string, string, number][] = [
    [pick(CARD_WORDS.groomSide, lang), inv.groom.trim(), inv.groomParents, inv.groomFamily, u * 7.5],
    [pick(CARD_WORDS.brideSide, lang), inv.bride.trim(), inv.brideParents, inv.brideFamily, W - u * 7.5 - colW],
  ];
  // Lay out both columns first, so the two panels are as tall as the longer list needs
  const cols = sides.map(([title, name, parents, family, x]) => {
    const lines: { t: string; bold: boolean }[] = [];
    ctx.font = `600 ${Math.round(u * 3.8)}px ${SANS}`;
    for (const p of parentNames(parents)) for (const l of wrap(ctx, p, textW)) lines.push({ t: l, bold: true });
    ctx.font = `500 ${Math.round(u * 3.4)}px ${SANS}`;
    for (const f of familyLines(family)) for (const l of wrap(ctx, f, textW)) lines.push({ t: l, bold: false });
    return { title, name, x, lines };
  });
  const most = Math.max(1, ...cols.map((c) => c.lines.length));
  const room = boxTop - u * 3 - top;
  const lh = Math.min(u * 6, (room - u * 22) / most);
  const scale = Math.min(1, lh / (u * 5.8));
  const ph = Math.min(room, u * 22 + most * lh);
  const y0 = top + (room - ph) / 2;
  for (const { title, name, x, lines } of cols) {
    const cx = x + colW / 2;
    panel(ctx, look, x, y0, colW, ph, u * 2.6);
    center(ctx, title, cx, y0 + u * 6.2, textW, u * 3.8, u * 2.6, '600', SANS, look.gold[2]);
    center(ctx, name, cx, y0 + u * 12.6, textW, u * 5.4, u * 3, '700', SERIF, look.ink);
    ornamentLine(ctx, cx, y0 + u * 15.4, u * 11, look.gold[1], u * 0.6);
    ctx.textAlign = 'center';
    ctx.fillStyle = look.text;
    lines.forEach((l, i) => {
      ctx.font = `${l.bold ? 700 : 500} ${Math.round((l.bold ? u * 3.7 : u * 3.3) * Math.max(0.62, scale))}px ${SANS}`;
      ctx.fillText(clip(ctx, l.t, textW), cx, y0 + u * 21.4 + i * lh);
    });
  }
  // the message to the guest
  ctx.fillStyle = vGrad(ctx, boxTop, boxTop + H * 0.19, isLight(look) ? [mix(look.pill, '#ffffff', 0.12), look.pill] : [look.outer[0], look.outer[1]]);
  const ink = isLight(look) ? look.pillInk : look.gold[0];
  roundRect(ctx, u * 7.5, boxTop, W - u * 15, H * 0.19, u * 3);
  ctx.fill();
  ctx.strokeStyle = look.gold[1];
  ctx.lineWidth = u * 0.4;
  ctx.stroke();
  const innerW = W - u * 24;
  center(ctx, dearLine(guest, lang) || pick(CARD_WORDS.allInvited, lang), W / 2, boxTop + H * 0.065, innerW, u * 5.2, u * 3, '700', SERIF, ink);
  ctx.font = `500 ${Math.round(u * 3.6)}px ${SANS}`;
  ctx.fillStyle = ink;
  ctx.textAlign = 'center';
  wrap(ctx, pick(CARD_WORDS.blessing, lang), innerW)
    .slice(0, 2)
    .forEach((line, i) => ctx.fillText(line, W / 2, boxTop + H * 0.115 + i * u * 4.8));
  appMark(ctx, W, H, look.gold[2]);
}

/** Draws one page of the card at any size (thumbnails use the same drawing, scaled). */
export function drawVivahPage(ctx: Ctx, inv: VivahInvite, page: VivahPage, guest: string, photo: PhotoImage, w = CARD_W, h = CARD_H) {
  ctx.save();
  ctx.scale(w / CARD_W, h / CARD_H);
  ctx.textBaseline = 'alphabetic';
  if (page === 'cover') drawCover(ctx, inv, guest, photo, CARD_W, CARD_H);
  else if (page === 'programme') drawProgramme(ctx, inv, CARD_W, CARD_H);
  else if (page === 'venue') drawVenue(ctx, inv, CARD_W, CARD_H);
  else drawFamily(ctx, inv, guest, photo, CARD_W, CARD_H);
  ctx.restore();
}
