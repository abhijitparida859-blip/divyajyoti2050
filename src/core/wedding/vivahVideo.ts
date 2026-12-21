// ============================================================================
//  THE WEDDING VIDEO AND THE MOVING CARD (Canvas 2D, frame by frame, on the phone)
//  The video is 720 × 1280 (9:16). Its scenes come from what the family filled in: the doors
//  open, both families, the names, the couple's photo, the date, the ceremonies, the venue and
//  the guest's own name; 60 seconds show every ceremony by itself. Backgrounds and borders are
//  painted once and only moved, so a small phone can record 30 frames a second.
// ============================================================================
import { drawFireworkBurst } from '../social/sceneArt';
import type { ScenicLandscapeKind } from '../social/scenicFramesCatalog';
import { CARD_WORDS, clockWords, dateWords, occasionTitle, pick, type VivahEffect, type VivahInvite } from './vivahInvite';
import {
  GOLD_FOIL,
  SANS,
  SERIF,
  appMark,
  archPath,
  bouquet,
  center,
  clip,
  drawBand,
  drawKalash,
  drawPhoto,
  drawToran,
  fallingPetals,
  fitFont,
  foil,
  glow,
  goldDust,
  goldFrame,
  hexRgb,
  lantern,
  mandala,
  mandap,
  mix,
  ornamentLine,
  ritualIcon,
  vGrad,
  wrap,
  type Ctx,
} from './vivahDecor';
import { bouquetColours, calmShade, coupleNames, coverPhoto, drawVivahPage, isLight, lookFor, nameStops, paintScene, parentNames, programmeRows, weave, type PhotoImage } from './vivahArt';
import type { VivahLook } from './vivahLooks';
import { dropFormatPictures, drawFormatFrame, formatOf } from './vivahVideoFormats';

export const VIDEO_W = 720;
export const VIDEO_H = 1280;
/** The moving card keeps the 4:5 shape of the photo card. */
export const MOVING_W = 864;
export const MOVING_H = 1080;
export const MOVING_SEC = 8;

export type SceneId = 'open' | 'family' | 'names' | 'photo' | 'date' | 'programme' | 'ritual' | 'venue' | 'guest' | 'close';
export interface VideoScene {
  id: SceneId;
  /** Which ceremony (index into programmeRows) for a 'ritual' scene. */
  row: number;
  from: number;
  to: number;
}

/** The scenes of a video and their times; a scene with nothing to show is left out. */
export function videoScenes(inv: VivahInvite, hasPhoto: boolean, duration: number = inv.videoSec): VideoScene[] {
  const rows = programmeRows(inv).length;
  const long = duration >= 30;
  const list: [SceneId, number, number][] = [['open', 0, 1]];
  if (long && (inv.groomParents.trim() || inv.brideParents.trim())) list.push(['family', 0, 1]);
  list.push(['names', 0, 1.25]);
  if (long && hasPhoto) list.push(['photo', 0, 1.1]);
  if (inv.date) list.push(['date', 0, 1]);
  if (rows) {
    if (duration >= 60) for (let i = 0; i < rows; i++) list.push(['ritual', i, 0.8]);
    else list.push(['programme', 0, 1 + rows * 0.08]);
  }
  if (inv.venue.trim()) list.push(['venue', 0, 1]);
  list.push(['guest', 0, 1.2]);
  if (duration >= 60) list.push(['close', 0, 1.1]);
  const sum = list.reduce((a, [, , w]) => a + w, 0);
  let at = 0;
  return list.map(([id, row, w]) => {
    const from = at;
    at += (w / sum) * duration;
    return { id, row, from, to: at };
  });
}

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const ease = (x: number) => 1 - (1 - clamp01(x)) ** 3;
const smooth = (x: number) => {
  const c = clamp01(x);
  return c * c * (3 - 2 * c);
};

// ── Pictures painted once ────────────────────────────────────────────────────

const pictures = new Map<string, HTMLCanvasElement>();

/** Paints a picture once and keeps it; without a document (tests) it is painted directly. */
function picture(ctx: Ctx, key: string, w: number, h: number, paint: (c: Ctx) => void): HTMLCanvasElement | null {
  const hit = pictures.get(key);
  if (hit) {
    // last used goes last, so the oldest is the one dropped
    pictures.delete(key);
    pictures.set(key, hit);
    return hit;
  }
  const c = typeof document !== 'undefined' ? document.createElement('canvas') : null;
  const g = c?.getContext?.('2d');
  if (!c || !g) {
    paint(ctx);
    return null;
  }
  c.width = w;
  c.height = h;
  paint(g);
  pictures.set(key, c);
  if (pictures.size > 14) pictures.delete(pictures.keys().next().value as string);
  return c;
}

/** Frees the painted pictures (several MB) when the maker closes. */
export const dropVideoPictures = () => {
  pictures.clear();
  dropFormatPictures();
};

const lookKey = (inv: VivahInvite, W: number, H: number) => `${inv.look}|${inv.tone}|${W}x${H}`;

function background(ctx: Ctx, inv: VivahInvite, look: VivahLook, kind: ScenicLandscapeKind, W: number, H: number, zoom: number, shift: number) {
  const img = picture(ctx, `bg|${kind}|${lookKey(inv, W, H)}`, W, H, (c) => {
    paintScene(c, kind, 0, 0, W, H);
    const rgb = hexRgb(isLight(look) ? look.paper[0] : look.outer[1]);
    const [a, b, d] = isLight(look) ? [0.62, 0.84, 0.66] : [0.46, 0.75, 0.78];
    calmShade(c, rgb, W, H);
    c.fillStyle = vGrad(c, 0, H, [`rgba(${rgb},${a})`, `rgba(${rgb},${b})`, `rgba(${rgb},${b})`, `rgba(${rgb},${d})`]);
    c.fillRect(0, 0, W, H);
  });
  if (!img) return;
  const w = W * zoom;
  const h = H * zoom;
  ctx.drawImage(img, (W - w) / 2 + shift * W, (H - h) / 2, w, h);
}

/** Border of the look, the same over every scene. */
function border(ctx: Ctx, inv: VivahInvite, look: VivahLook, W: number, H: number) {
  const u = W / 100;
  const img = picture(ctx, `border|${lookKey(inv, W, H)}`, W, H, (c) => {
    if (look.frame === 'floral') {
      const { petals, green } = bouquetColours(look);
      goldFrame(c, W, H, u * 3.4, [look.gold[1], look.gold[1], look.gold[2]], 0);
      bouquet(c, u, u, u * 30, 0, petals, green, look.gold[1]);
      bouquet(c, W - u, H - u, u * 34, 2, petals, green, look.gold[1]);
      return;
    }
    goldFrame(c, W, H, u * 3.4, look.gold, look.frame === 'scene' || look.frame === 'photo' ? u * 15 : 0);
    if (look.frame === 'jharokha') drawToran(c, u * 5, W - u * 5, u * 6, u * 1.7, 9, 5);
    if (look.frame === 'temple') {
      drawBand(c, look, u * 9, W - u * 9, u * 10, u * 1.5);
      drawBand(c, look, u * 9, W - u * 9, H - u * 10, u * 1.5);
    }
  });
  if (img) ctx.drawImage(img, 0, 0);
}

function door(ctx: Ctx, inv: VivahInvite, look: VivahLook, W: number, H: number): HTMLCanvasElement | null {
  const u = W / 100;
  const w = W / 2;
  return picture(ctx, `door|${lookKey(inv, W, H)}`, Math.round(w), H, (c) => {
    const wood = isLight(look) ? [mix(look.ink, '#ffffff', 0.12), mix(look.ink, '#000000', 0.35)] : look.outer;
    c.fillStyle = vGrad(c, 0, H, [wood[0], wood[1], wood[0]]);
    c.fillRect(0, 0, w, H);
    weave(c, w, H, u, look.gold[1], 0.2);
    c.strokeStyle = vGrad(c, 0, H, [look.gold[0], look.gold[1], look.gold[2], look.gold[1]]);
    c.lineWidth = u;
    c.strokeRect(u * 2.5, u * 2.5, w - u * 5, H - u * 5);
    for (const [y0, y1] of [[0.06, 0.48], [0.53, 0.94]] as const) {
      archPath(c, u * 8, w - u * 8, H * y0, H * y1);
      c.lineWidth = u * 0.9;
      c.stroke();
      archPath(c, u * 10.5, w - u * 10.5, H * (y0 + 0.02), H * (y1 - 0.012));
      c.lineWidth = u * 0.3;
      c.stroke();
      mandala(c, w / 2, H * (y0 + y1 + 0.05) * 0.5, u * 13, look.gold[0], 0.95);
    }
    // studs and the ring handle by the middle edge
    c.fillStyle = look.gold[0];
    for (let k = 0; k < 16; k++) {
      c.beginPath();
      c.arc(w - u * 5, H * (0.05 + k * 0.06), u * 0.9, 0, Math.PI * 2);
      c.fill();
    }
    c.lineWidth = u * 1.1;
    c.strokeStyle = look.gold[0];
    c.beginPath();
    c.arc(w - u * 9, H * 0.505, u * 3.2, 0, Math.PI * 2);
    c.stroke();
  });
}

function effects(ctx: Ctx, kind: VivahEffect, W: number, H: number, t: number, light: boolean) {
  if (kind === 'none') return;
  if (kind === 'petals') fallingPetals(ctx, W, H, t);
  goldDust(ctx, W, H, t, kind === 'dust' ? 60 : 18, light ? '#c98f2a' : '#ffe9a8');
  if (kind === 'fireworks') {
    const colours = ['#ffd45e', '#ff7aa2', '#8fe3ff', '#b6f08a', '#ffb05e'];
    ctx.save();
    ctx.globalAlpha *= light ? 0.75 : 0.95;
    for (let i = 0; i < 5; i++) drawFireworkBurst(ctx, W * [0.2, 0.8, 0.5, 0.12, 0.88][i], H * [0.16, 0.13, 0.09, 0.3, 0.28][i], W * [0.17, 0.19, 0.13, 0.11, 0.12][i], light ? mix(colours[i], '#7a3a10', 0.35) : colours[i], t, true, i * 0.21);
    ctx.restore();
  }
}

/** Opening flower: the next scene shows through it while it grows. */
function petalPath(ctx: Ctx, cx: number, cy: number, r: number, turn: number) {
  ctx.beginPath();
  for (let i = 0; i <= 96; i++) {
    const a = (i / 96) * Math.PI * 2;
    const rr = r * (1 + 0.09 * Math.cos(a * 8));
    const x = cx + Math.cos(a + turn) * rr;
    const y = cy + Math.sin(a + turn) * rr;
    if (i) ctx.lineTo(x, y);
    else ctx.moveTo(x, y);
  }
  ctx.closePath();
}

/**
 * One frame of the video at `t` seconds of `duration`; any frame can be drawn by itself, so the
 * preview can jump and the recording is the same on every phone.
 */
export function drawVivahVideoFrame(ctx: Ctx, inv: VivahInvite, guest: string, photo: PhotoImage, t: number, duration: number, W = VIDEO_W, H = VIDEO_H) {
  // an advance format draws the whole video its own way
  const advance = inv.videoFormat && inv.videoFormat !== 'classic' ? formatOf(inv.videoFormat) : null;
  if (advance) {
    drawFormatFrame(advance, ctx, inv, guest, photo, t, duration, W, H);
    return;
  }
  const look = lookFor(inv);
  const light = isLight(look);
  const u = W / 100;
  const scenes = videoScenes(inv, Boolean(photo), duration);
  let i = scenes.findIndex((s) => t < s.to);
  if (i < 0) i = scenes.length - 1;
  const s = scenes[i];
  const at = t - s.from;
  const len = s.to - s.from;
  const kindOf = (k: number) => look.scenes[k % look.scenes.length];
  const zoomOf = (k: number, p: number) => (k % 2 ? 1.16 - 0.1 * p : 1.06 + 0.1 * p);
  const shiftOf = (k: number, p: number) => (k % 2 ? 1 : -1) * 0.018 * (p - 0.5);
  ctx.save();
  ctx.globalAlpha = 1;
  ctx.textBaseline = 'alphabetic';
  const CROSS = Math.min(0.8, len * 0.28);
  if (i > 0 && at < CROSS) {
    background(ctx, inv, look, kindOf(i - 1), W, H, zoomOf(i - 1, 1), shiftOf(i - 1, 1));
    const r = smooth(at / CROSS) * H * 0.72;
    if (r > 1) {
      ctx.save();
      petalPath(ctx, W / 2, H * 0.46, r, at);
      ctx.clip();
      background(ctx, inv, look, kindOf(i), W, H, zoomOf(i, at / len), shiftOf(i, at / len));
      ctx.restore();
      petalPath(ctx, W / 2, H * 0.46, r, at);
      ctx.strokeStyle = look.gold[light ? 1 : 0];
      ctx.lineWidth = u * 0.9;
      ctx.stroke();
      petalPath(ctx, W / 2, H * 0.46, r * 0.96, at);
      ctx.lineWidth = u * 0.25;
      ctx.stroke();
    }
  } else background(ctx, inv, look, kindOf(i), W, H, zoomOf(i, at / len), shiftOf(i, at / len));

  const last = i === scenes.length - 1;
  const show = (i === 0 ? 1 : smooth((at - CROSS * 0.3) / 0.45)) * (last ? 1 : 1 - smooth((at - (len - 0.3)) / 0.3));
  ctx.save();
  ctx.globalAlpha = show;
  drawScene(ctx, inv, look, guest, photo, s, at, len, W, H);
  ctx.restore();
  border(ctx, inv, look, W, H);
  effects(ctx, inv.effect, W, H, t, light);
  if (s.id === 'open') {
    // both leaves of the door swing away from the middle
    const open = smooth((at - 0.35) / Math.min(1.9, len * 0.7));
    const leaf = open < 1 ? door(ctx, inv, look, W, H) : null;
    if (leaf) {
      const w = (W / 2) * (1 - open);
      const grow = 1 + open * 0.12;
      for (const side of [0, 1]) {
        ctx.save();
        if (side) {
          ctx.translate(W, 0);
          ctx.scale(-1, 1);
        }
        ctx.drawImage(leaf, 0, -(H * (grow - 1)) / 2, w, H * grow);
        ctx.fillStyle = `rgba(0,0,0,${open * 0.45})`;
        ctx.fillRect(0, 0, w, H);
        ctx.restore();
      }
    }
  }
  appMark(ctx, W, H, light ? look.gold[2] : look.gold[0]);
  ctx.restore();
}

function drawScene(ctx: Ctx, inv: VivahInvite, look: VivahLook, guest: string, photo: PhotoImage, s: VideoScene, at: number, len: number, W: number, H: number) {
  const lang = inv.lang;
  const light = isLight(look);
  const u = W / 100;
  const t = s.from + at;
  const base = ctx.globalAlpha;
  const ink = light ? look.ink : look.outerInk;
  const soft = light ? look.text : look.gold[0];
  const gold = light ? look.gold[2] : look.gold[0];
  const stops = nameStops(look, light);
  const shadow = light ? '' : 'rgba(0,0,0,0.6)';
  const innerW = W - u * 20;
  const dw = dateWords(inv.date, lang);
  /** 0 → 1 as a part comes in `delay` seconds after the scene began. */
  const come = (delay: number, time = 0.7) => ease((at - delay) / time);
  const part = (delay: number, draw: () => void, rise = u * 5) => {
    const k = come(delay);
    if (k <= 0) return;
    ctx.save();
    ctx.globalAlpha = base * k;
    ctx.translate(0, (1 - k) * rise);
    draw();
    ctx.restore();
  };
  const halo = (cy: number, r: number) => {
    glow(ctx, W / 2, cy, r * 1.25, light ? look.gold[0] : look.gold[1], light ? 0.5 : 0.38);
    mandala(ctx, W / 2, cy, r, light ? look.gold[1] : look.gold[0], 0.6, t * 0.12);
  };

  if (s.id === 'open') {
    halo(H * 0.44, u * 40);
    center(ctx, pick(CARD_WORDS.invocation, lang), W / 2, H * 0.235, innerW, u * 7, u * 4, '700', SERIF, gold);
    drawKalash(ctx, W / 2, H * 0.415, u * 32, look.gold);
    part(0.9, () => foil(ctx, occasionTitle(inv), W / 2, H * 0.71, innerW, u * 13, u * 6, '700', SERIF, stops, shadow));
    part(1.2, () => ornamentLine(ctx, W / 2, H * 0.755, u * 24, gold, u * 1.2));
    return;
  }
  if (s.id === 'family') {
    halo(H * 0.5, u * 42);
    center(ctx, occasionTitle(inv), W / 2, H * 0.22, innerW, u * 7, u * 4, '700', SERIF, gold);
    const side = (title: string, parents: string, name: string, y: number, delay: number) =>
      part(delay, () => {
        center(ctx, title, W / 2, y, innerW, u * 5, u * 3.4, '600', SANS, soft);
        ctx.font = `700 ${Math.round(u * 6)}px ${SERIF}`;
        ctx.fillStyle = ink;
        ctx.textAlign = 'center';
        (parentNames(parents).length ? parentNames(parents) : [name])
          .flatMap((p) => wrap(ctx, p, innerW))
          .slice(0, 4)
          .forEach((l, k) => ctx.fillText(clip(ctx, l, innerW), W / 2, y + u * 10 + k * u * 8.6));
      });
    side(pick(CARD_WORDS.groomSide, lang), inv.groomParents, inv.groom.trim(), H * 0.34, 0.3);
    part(0.7, () => ornamentLine(ctx, W / 2, H * 0.54, u * 26, gold, u * 1.1));
    side(pick(CARD_WORDS.brideSide, lang), inv.brideParents, inv.bride.trim(), H * 0.62, 0.9);
    return;
  }
  if (s.id === 'names') {
    const k = come(0.1, 1);
    let y = H * 0.4;
    if (photo) {
      halo(H * 0.29, u * 30);
      part(0.1, () => drawPhoto(ctx, photo, W / 2, H * 0.29, u * 20, look.gold[1]));
      y = H * 0.53;
    } else halo(H * 0.47, u * 44);
    ctx.save();
    ctx.globalAlpha = base * k;
    const z = 0.9 + 0.1 * k + 0.03 * (at / len);
    ctx.translate(W / 2, y + u * 12);
    ctx.scale(z, z);
    coupleNames(ctx, inv, 0, -u * 12, u * 3, u * 21, innerW, u * 17, u * 7, stops, gold, shadow);
    ctx.restore();
    const sweep = come(0.9, 0.9);
    if (sweep > 0) ornamentLine(ctx, W / 2, y + u * 43, u * 2 + u * 28 * sweep, gold, u * 1.2);
    return;
  }
  if (s.id === 'photo' && photo) {
    const y0 = H * 0.15;
    const y1 = H * 0.74;
    ctx.save();
    archPath(ctx, u * 11, W - u * 11, y0, y1);
    ctx.clip();
    coverPhoto(ctx, photo, u * 11, y0, W - u * 22, y1 - y0, 1.02 + 0.1 * (at / len));
    ctx.restore();
    archPath(ctx, u * 11, W - u * 11, y0, y1);
    ctx.strokeStyle = vGrad(ctx, y0, y1, [look.gold[0], look.gold[1], look.gold[2], look.gold[1]]);
    ctx.lineWidth = u * 1.5;
    ctx.stroke();
    part(0.5, () => {
      const names = [inv.groom.trim(), inv.bride.trim()].filter(Boolean).join(` ${pick(CARD_WORDS.and, lang)} `);
      foil(ctx, names, W / 2, H * 0.815, innerW, u * 9, u * 4.4, '700', SERIF, stops, shadow);
      if (dw) center(ctx, dw.long, W / 2, H * 0.86, innerW, u * 5, u * 3.4, '600', SANS, soft);
    });
    return;
  }
  if (s.id === 'date' && dw) {
    halo(H * 0.45, u * 43);
    part(0.1, () => center(ctx, dw.weekday, W / 2, H * 0.305, innerW, u * 9, u * 5, '700', SERIF, soft));
    ctx.save();
    const k = come(0.25, 0.9);
    ctx.globalAlpha = base * k;
    ctx.translate(W / 2, H * 0.505);
    ctx.scale(0.7 + 0.3 * k, 0.7 + 0.3 * k);
    foil(ctx, dw.day, 0, 0, innerW, u * 40, u * 20, '700', SERIF, stops, shadow);
    ctx.restore();
    part(0.6, () => center(ctx, `${dw.month} ${dw.year}`, W / 2, H * 0.59, innerW, u * 10, u * 5, '700', SERIF, ink));
    part(0.9, () => {
      ornamentLine(ctx, W / 2, H * 0.66, u * 24, gold, u * 1.1);
      if (inv.lagna) {
        center(ctx, pick(CARD_WORDS.lagna, lang), W / 2, H * 0.72, innerW, u * 6, u * 4, '600', SANS, soft);
        center(ctx, clockWords(inv.lagna, lang), W / 2, H * 0.772, innerW, u * 9, u * 5, '700', SERIF, ink);
      }
    });
    return;
  }
  if (s.id === 'programme') {
    const rows = programmeRows(inv);
    part(0, () => foil(ctx, pick(CARD_WORDS.programme, lang), W / 2, H * 0.2, innerW, u * 10, u * 5, '700', SERIF, stops, shadow));
    const rowH = Math.min(u * 22, (H * 0.65) / rows.length);
    const top = H * 0.235 + (H * 0.65 - rowH * rows.length) / 2;
    rows.forEach((r, n) =>
      part(0.35 + n * Math.min(0.45, (len * 0.5) / rows.length), () => {
        const cy = top + rowH * (n + 0.5);
        const rad = Math.min(u * 7.6, rowH * 0.4);
        ritualIcon(ctx, r.id, u * 20, cy, rad, r.tone);
        const x = u * 31;
        const tw = W - x - u * 9;
        ctx.textAlign = 'left';
        fitFont(ctx, r.label, tw, Math.min(u * 7.4, rowH * 0.36), u * 4, '700', SERIF);
        ctx.fillStyle = ink;
        ctx.fillText(clip(ctx, r.label, tw), x, cy - rowH * 0.02);
        fitFont(ctx, r.when, tw, Math.min(u * 4.8, rowH * 0.24), u * 2.8, '600', SANS);
        ctx.fillStyle = soft;
        ctx.fillText(clip(ctx, r.when, tw), x, cy + rowH * 0.27);
      }),
    );
    return;
  }
  if (s.id === 'ritual') {
    const r = programmeRows(inv)[s.row];
    if (!r) return;
    halo(H * 0.36, u * 38);
    const k = come(0.05, 0.8);
    ctx.save();
    ctx.globalAlpha = base * k;
    ctx.translate(W / 2, H * 0.36);
    ctx.scale(0.8 + 0.2 * k, 0.8 + 0.2 * k);
    ctx.rotate(Math.sin(t * 1.4) * 0.03);
    ritualIcon(ctx, r.id, 0, 0, u * 21, r.tone);
    ctx.restore();
    part(0.35, () => foil(ctx, r.label, W / 2, H * 0.625, innerW, u * 14, u * 6, '700', SERIF, stops, shadow));
    part(0.6, () => {
      center(ctx, r.when, W / 2, H * 0.69, innerW, u * 6.2, u * 3.6, '600', SANS, ink);
      center(ctx, r.place, W / 2, H * 0.735, innerW, u * 5, u * 3.2, '500', SANS, soft);
    });
    return;
  }
  if (s.id === 'venue') {
    part(0, () => foil(ctx, pick(CARD_WORDS.venue, lang), W / 2, H * 0.205, innerW, u * 9, u * 5, '700', SERIF, stops, shadow));
    part(0.15, () => mandap(ctx, W / 2, H * 0.585, u * 58, light ? look.ink : mix(look.outer[0], '#d83a4a', 0.45), look.gold, t), u * 9);
    part(0.55, () => {
      center(ctx, inv.venue.trim(), W / 2, H * 0.66, innerW, u * 10, u * 4.8, '700', SERIF, ink);
      ctx.font = `500 ${Math.round(u * 4.8)}px ${SANS}`;
      ctx.fillStyle = soft;
      ctx.textAlign = 'center';
      wrap(ctx, inv.address.trim(), innerW)
        .slice(0, 3)
        .forEach((line, n) => ctx.fillText(clip(ctx, line, innerW), W / 2, H * 0.71 + n * u * 6.8));
    });
    return;
  }
  // the guest, and the closing scene of the long video
  const g = s.id === 'guest' ? guest.trim() : '';
  halo(H * 0.42, u * 42);
  for (const d of [-1, 1]) lantern(ctx, W / 2 + d * u * 34, u * 14, u * 12, u * 10, look.gold, t);
  if (g) {
    part(0.1, () => center(ctx, lang === 'or' ? 'ପ୍ରିୟ' : lang === 'hi' ? 'प्रिय' : 'Dear', W / 2, H * 0.34, innerW, u * 8, u * 4, '600', SERIF, soft));
    part(0.3, () => foil(ctx, g, W / 2, H * 0.44, innerW, u * 15, u * 6, '700', SERIF, stops, shadow));
  } else
    part(0.1, () => {
      const names = [inv.groom.trim(), inv.bride.trim()].filter(Boolean).join(` ${pick(CARD_WORDS.and, lang)} `);
      if (s.id === 'close') coupleNames(ctx, inv, W / 2, H * 0.34, H * 0.395, H * 0.465, innerW, u * 14, u * 5, stops, gold, shadow);
      else foil(ctx, names ? occasionTitle(inv) : '', W / 2, H * 0.42, innerW, u * 13, u * 5, '700', SERIF, stops, shadow);
    });
  part(0.6, () => {
    ctx.font = `600 ${Math.round(u * 5.6)}px ${SANS}`;
    ctx.fillStyle = ink;
    ctx.textAlign = 'center';
    wrap(ctx, pick(s.id === 'close' ? CARD_WORDS.blessing : CARD_WORDS.allInvited, lang), innerW)
      .slice(0, 3)
      .forEach((line, n) => ctx.fillText(line, W / 2, H * 0.53 + n * u * 8));
  });
  part(0.9, () => {
    ornamentLine(ctx, W / 2, H * 0.675, u * 24, gold, u * 1.1);
    if (s.id === 'guest') center(ctx, [inv.groom.trim(), inv.bride.trim()].filter(Boolean).join(` ${pick(CARD_WORDS.and, lang)} `), W / 2, H * 0.74, innerW, u * 8, u * 4, '700', SERIF, ink);
    if (dw) center(ctx, dw.long, W / 2, H * 0.785, innerW, u * 5, u * 3.4, '600', SANS, soft);
    if (inv.venue.trim()) center(ctx, inv.venue.trim(), W / 2, H * 0.823, innerW, u * 4.6, u * 3.2, '500', SANS, soft);
  });
}

/** One frame of the moving card: the photo card itself, a light passing over it, and the effect. */
export function drawMovingCardFrame(ctx: Ctx, card: CanvasImageSource, inv: VivahInvite, t: number, duration: number, W = MOVING_W, H = MOVING_H) {
  const light = isLight(lookFor(inv));
  ctx.save();
  ctx.globalAlpha = 1;
  const zoom = 1 + 0.035 * (0.5 - 0.5 * Math.cos((t / duration) * Math.PI * 2)); // ends where it began: it can loop
  ctx.drawImage(card, (W - W * zoom) / 2, (H - H * zoom) / 2, W * zoom, H * zoom);
  const p = ((t / duration) * 2) % 1;
  const x = (p * 2.4 - 0.7) * W;
  const g = ctx.createLinearGradient(x, 0, x + W * 0.36, H * 0.12);
  g.addColorStop(0, 'rgba(255,246,214,0)');
  g.addColorStop(0.5, `rgba(255,246,214,${light ? 0.45 : 0.2})`);
  g.addColorStop(1, 'rgba(255,246,214,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  effects(ctx, inv.effect, W, H, t, light);
  ctx.restore();
}

/** The cover drawn once at the moving card's size. */
export function movingCardBase(inv: VivahInvite, guest: string, photo: PhotoImage): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = MOVING_W;
  c.height = MOVING_H;
  const g = c.getContext('2d');
  if (!g) return null;
  drawVivahPage(g, inv, 'cover', guest, photo, MOVING_W, MOVING_H);
  return c;
}
