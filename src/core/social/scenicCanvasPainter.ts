// ============================================================================
//  DIVYAJYOTI SCENIC FRAME PAINTER (23 Photo + 23 Video scenes)
//  • The scene picture itself comes from sceneArt.ts (one composition per scene)
//  • This file frames it: a jharokha window at the top shows the scene, the
//    paper card below carries the words, and the margins keep the scene's
//    ground colours with flower garlands on the pillars
//  • Zero external assets, 100% Canvas2D, 1080×1350 photo / 720×1280 video
// ============================================================================
import type { ScenicFrameMeta } from './scenicFramesCatalog';
import {
  drawDiyaLamp,
  drawFlowerBlossom,
  drawRangoliMandala,
  getSceneGround,
  paintScenePanorama,
} from './sceneArt';

export { drawFlowerBlossom, drawRangoliMandala, drawDiyaLamp, paintScenePanorama };

/** Mango-leaf and marigold toran hung across the top of the frame. */
export function drawLeafToran(ctx: CanvasRenderingContext2D, W: number, H: number, t: number, animated: boolean): void {
  const y0 = H * 0.012;
  const sag = H * 0.028;
  ctx.save();
  ctx.strokeStyle = '#a16207';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, y0);
  ctx.quadraticCurveTo(W / 2, y0 + sag * 2, W, y0);
  ctx.stroke();
  const n = 17;
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const x = u * W;
    const y = y0 + sag * 2 * 2 * u * (1 - u);
    const sway = animated ? Math.sin(t * 2 + i * 0.7) * 0.12 : 0;
    if (i % 2 === 0) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(sway);
      ctx.fillStyle = '#15803d';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(W * 0.016, H * 0.026, 0, H * 0.05);
      ctx.quadraticCurveTo(-W * 0.016, H * 0.026, 0, 0);
      ctx.fill();
      ctx.strokeStyle = 'rgba(220, 252, 231, 0.55)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(0, 2);
      ctx.lineTo(0, H * 0.046);
      ctx.stroke();
      ctx.restore();
    } else {
      drawFlowerBlossom(ctx, x, y + H * 0.012, Math.round(W * 0.016), 8, '#f97316', '#fde047', i * 0.4);
    }
  }
  ctx.restore();
}

/** Ground colours from the top of the band down to the bottom edge. */
function paintFrameGround(ctx: CanvasRenderingContext2D, W: number, H: number, from: number, frame: ScenicFrameMeta): void {
  const [g0, g1] = getSceneGround(frame.sceneKind);
  const g = ctx.createLinearGradient(0, from, 0, H);
  g.addColorStop(0, g0);
  g.addColorStop(1, g1);
  ctx.fillStyle = g;
  ctx.fillRect(0, from, W, H - from);
}

/**
 * The scene picture across the top and the scene's ground below — no card.
 * Used by the poster layouts that place their own card (mandala, patra, modern, toran).
 */
export function drawScenicLandscape(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  frame: ScenicFrameMeta,
  timeSec: number,
  animated: boolean
): void {
  const bandH = Math.round(H * 0.32);
  paintFrameGround(ctx, W, H, 0, frame);
  paintScenePanorama(ctx, { x: 0, y: 0, w: W, h: bandH }, frame, timeSec, animated);
  const [g0] = getSceneGround(frame.sceneKind);
  ctx.save();
  const fade = ctx.createLinearGradient(0, bandH - 36, 0, bandH + 4);
  fade.addColorStop(0, 'rgba(0, 0, 0, 0)');
  fade.addColorStop(1, g0);
  ctx.fillStyle = fade;
  ctx.fillRect(0, bandH - 36, W, 40);
  ctx.restore();
}

/** Where the scene window ends and the paper card begins (photo 1080×1350 → 270). */
export function getScenicSillY(H: number): number {
  return Math.round(H * 0.2);
}

export interface ScenicFrameOptions {
  /** y where the scene window ends and the paper card starts. */
  sillY?: number;
}

/**
 * Draws a scenic frame: the scene seen through a jharokha window at the top,
 * a paper card for the words below it, gold rims and flower garlands.
 */
export function drawScenicBackdropAndFrame(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  frame: ScenicFrameMeta,
  timeSec: number,
  animated: boolean,
  options: ScenicFrameOptions = {}
): void {
  const pal = frame.palette;
  const cx = W / 2;
  const sillY = options.sillY ?? getScenicSillY(H);

  // 1. The scene: picture across the window band, its ground down the margins.
  paintFrameGround(ctx, W, H, sillY - 2, frame);
  paintScenePanorama(ctx, { x: 0, y: 0, w: W, h: sillY + 2 }, frame, timeSec, animated);

  // 2. Jharokha arch rim (a wide cusped arch, so the scene stays visible).
  const archL = Math.round(W * 0.068);
  const archR = Math.round(W * 0.932);
  const archTop = Math.round(H * 0.03);
  const archSpringY = Math.round(H * 0.085);
  const archBottom = Math.round(H * 0.962);
  const archPath = () => {
    ctx.beginPath();
    ctx.moveTo(archL, archBottom);
    ctx.lineTo(archL, archSpringY);
    ctx.bezierCurveTo(archL, archSpringY - H * 0.03, cx - W * 0.26, archTop + H * 0.006, cx, archTop);
    ctx.bezierCurveTo(cx + W * 0.26, archTop + H * 0.006, archR, archSpringY - H * 0.03, archR, archSpringY);
    ctx.lineTo(archR, archBottom);
    ctx.closePath();
  };

  // 3. Paper card below the window (keeps text and QR readable).
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.4)';
  ctx.shadowBlur = 20;
  ctx.fillStyle = pal.isLightPaper ? '#fffdf7' : '#120a18';
  ctx.fillRect(archL, sillY, archR - archL, archBottom - sillY);
  ctx.shadowBlur = 0;
  ctx.fillStyle = pal.cardFill;
  ctx.fillRect(archL, sillY, archR - archL, archBottom - sillY);
  ctx.restore();

  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.35)';
  ctx.shadowBlur = 8;
  ctx.strokeStyle = pal.goldMain;
  ctx.lineWidth = Math.max(3, Math.round(W * 0.0045));
  archPath();
  ctx.stroke();
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = pal.goldSoft;
  ctx.lineWidth = 1.6;
  ctx.strokeRect(archL + 10, sillY + 10, archR - archL - 20, archBottom - sillY - 22);

  // 4. Window sill: a gold ledge with beads where the scene meets the card.
  const ledgeH = Math.max(5, Math.round(H * 0.006));
  ctx.fillStyle = pal.goldMain;
  ctx.fillRect(archL, sillY - ledgeH / 2, archR - archL, ledgeH);
  ctx.fillStyle = pal.goldSoft;
  ctx.fillRect(archL, sillY + ledgeH / 2, archR - archL, 2);
  const beadR = Math.max(2, W * 0.0028);
  ctx.fillStyle = pal.goldMain;
  for (let x = archL + beadR * 3; x < archR - beadR * 2; x += beadR * 5) {
    ctx.beginPath();
    ctx.arc(x, sillY + ledgeH / 2 + beadR + 2, beadR, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // 5. Flower garlands down both pillars.
  const petalN = frame.sceneKind === 'sunflower_meadow' ? 10 : frame.sceneKind === 'hibiscus_temple' ? 5 : 6;
  const sideRows = 9;
  for (let i = 0; i < sideRows; i++) {
    const gy = sillY + 34 + i * ((archBottom - sillY - 70) / sideRows);
    const sway = animated ? Math.sin(timeSec * 1.8 + i) * 1.8 : 0;
    if (i % 2 === 0) {
      drawFlowerBlossom(ctx, archL + 2 + sway, gy, Math.round(W * 0.015), petalN, pal.flowerPrimary, pal.flowerSecondary, i * 0.3);
      drawFlowerBlossom(ctx, archR - 2 - sway, gy, Math.round(W * 0.015), petalN, pal.flowerPrimary, pal.flowerSecondary, -i * 0.3);
    } else {
      ctx.fillStyle = pal.flowerSecondary;
      ctx.beginPath();
      ctx.arc(archL + 2, gy, 4.5, 0, Math.PI * 2);
      ctx.arc(archR - 2, gy, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 6. Floating petals / fireflies inside the card (more of them in the video).
  ctx.save();
  const numSparks = animated ? 18 : 10;
  const top = sillY + 24;
  const span = archBottom - top - 50;
  for (let i = 0; i < numSparks; i++) {
    const px = archL + 20 + (((i * 83 + 17) % 100) / 100) * (archR - archL - 40);
    const speed = 24 + (i % 4) * 11;
    const fallY = animated ? top + ((i * 67 + timeSec * speed) % span) : top + ((i * 71) % span);
    const alpha = animated ? 0.25 + 0.45 * Math.abs(Math.sin(timeSec * 2.5 + i)) : 0.3;
    if (frame.category === 'night') {
      ctx.fillStyle = `rgba(253, 224, 71, ${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(px, fallY, 2.1 + (i % 2) * 1.4, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.save();
      ctx.translate(px + (animated ? Math.sin(timeSec * 1.7 + i) * 14 : 0), fallY);
      ctx.rotate((animated ? timeSec * 1.2 : 0.6) + i);
      ctx.globalAlpha = alpha * 0.8;
      ctx.fillStyle = i % 2 === 0 ? pal.flowerPrimary : pal.flowerSecondary;
      ctx.beginPath();
      ctx.ellipse(0, 0, 6.5, 3.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
  ctx.restore();
}

export interface ScenicCrestTabOptions {
  cx: number;
  /** Top of the title tab (just above the app name). */
  top: number;
  /** The sill: where the tab joins the paper card. */
  sillY: number;
  /** Width of the widest crest line (app name or mantra). */
  textWidth: number;
  maxWidth: number;
  /** App logo circle that sits in the sky above the tab. */
  logo?: { y: number; r: number };
}

/**
 * The title tab: a paper cartouche rising from the card into the scene window,
 * so the app name and the mantra stay readable over any scene.
 */
export function drawScenicCrestTab(ctx: CanvasRenderingContext2D, pal: ScenicFrameMeta['palette'], o: ScenicCrestTabOptions): void {
  const w = Math.min(o.maxWidth, Math.max(o.textWidth + 72, 240));
  const x0 = o.cx - w / 2;
  const h = o.sillY - o.top + 2;
  const r = Math.min(26, h / 2);
  ctx.save();
  if (o.logo) {
    const g = ctx.createRadialGradient(o.cx, o.logo.y, o.logo.r * 0.8, o.cx, o.logo.y, o.logo.r * 1.9);
    g.addColorStop(0, pal.isLightPaper ? 'rgba(255, 251, 235, 0.75)' : 'rgba(10, 6, 20, 0.6)');
    g.addColorStop(1, 'rgba(255, 251, 235, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(o.cx, o.logo.y, o.logo.r * 1.9, 0, Math.PI * 2);
    ctx.fill();
  }
  const tabPath = () => {
    ctx.beginPath();
    ctx.moveTo(x0 - r, o.sillY + 2);
    ctx.quadraticCurveTo(x0, o.sillY + 2, x0, o.sillY - r * 0.6);
    ctx.lineTo(x0, o.top + r);
    ctx.quadraticCurveTo(x0, o.top, x0 + r, o.top);
    ctx.lineTo(x0 + w - r, o.top);
    ctx.quadraticCurveTo(x0 + w, o.top, x0 + w, o.top + r);
    ctx.lineTo(x0 + w, o.sillY - r * 0.6);
    ctx.quadraticCurveTo(x0 + w, o.sillY + 2, x0 + w + r, o.sillY + 2);
    ctx.closePath();
  };
  ctx.shadowColor = 'rgba(0, 0, 0, 0.3)';
  ctx.shadowBlur = 10;
  ctx.fillStyle = pal.cardFill;
  tabPath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fill();
  ctx.strokeStyle = pal.goldMain;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(x0 - r, o.sillY);
  ctx.quadraticCurveTo(x0, o.sillY, x0, o.sillY - r * 0.6);
  ctx.lineTo(x0, o.top + r);
  ctx.quadraticCurveTo(x0, o.top, x0 + r, o.top);
  ctx.lineTo(x0 + w - r, o.top);
  ctx.quadraticCurveTo(x0 + w, o.top, x0 + w, o.top + r);
  ctx.lineTo(x0 + w, o.sillY - r * 0.6);
  ctx.quadraticCurveTo(x0 + w, o.sillY, x0 + w + r, o.sillY);
  ctx.stroke();
  ctx.restore();
}
