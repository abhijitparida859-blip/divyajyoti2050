// ============================================================================
//  DIVYAJYOTI SCENIC & NATURE CANVAS PAINTER (20 Photo + 20 Video Motion Scenes)
//  • Zero External Assets • 100% Procedural Canvas2D Artworks @ 30fps / 1080×1350
//  • Renders Rising Sun, Full Moon, Temples, River Ghats, Himalayas, Ocean Palms,
//    Lotuses, Roses, Marigolds, Sunflowers, Hibiscus, Parijat Blossoms,
//    Flying Bird Flocks, Gliding Swans, Butterflies, Diyas & Fireflies!
// ============================================================================
import type { ScenicFrameMeta, ScenicLandscapeKind } from './scenicFramesCatalog';

function drawFlowerBlossom(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  petalCount: number,
  petalColor: string,
  centerColor: string,
  rotRad = 0
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotRad);
  ctx.fillStyle = petalColor;
  for (let i = 0; i < petalCount; i++) {
    const a = (i * Math.PI * 2) / petalCount;
    ctx.save();
    ctx.rotate(a);
    ctx.beginPath();
    ctx.ellipse(radius * 0.52, 0, radius * 0.48, radius * 0.28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = centerColor;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.28, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawLotusBloom(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  colorMain: string,
  colorInner: string
): void {
  ctx.save();
  ctx.translate(x, y);
  // Lily pad
  ctx.fillStyle = 'rgba(22, 101, 52, 0.72)';
  ctx.beginPath();
  ctx.ellipse(0, 10 * scale, 34 * scale, 11 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
  // Petals fan
  const angles = [-0.65, -0.35, 0, 0.35, 0.65];
  angles.forEach((ang, idx) => {
    ctx.save();
    ctx.rotate(ang);
    ctx.fillStyle = idx === 2 ? colorInner : colorMain;
    ctx.beginPath();
    ctx.moveTo(0, 6 * scale);
    ctx.quadraticCurveTo(-10 * scale, -14 * scale, 0, -28 * scale);
    ctx.quadraticCurveTo(10 * scale, -14 * scale, 0, 6 * scale);
    ctx.fill();
    ctx.restore();
  });
  ctx.restore();
}

function drawBirdsFlock(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  timeSec: number,
  animated: boolean,
  color: string,
  count: number,
  yBaseFrac = 0.14
): void {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  const t = animated ? timeSec : 1.4;
  for (let i = 0; i < count; i++) {
    const prog = ((0.1 + i * 0.15 + (animated ? t * 0.055 : 0)) % 1.2) - 0.1;
    const bx = prog * W;
    const by = H * yBaseFrac + Math.sin(t * 2 + i * 1.4) * 8 + (i % 3) * 14;
    const span = 12 + (i % 3) * 4;
    const flap = Math.sin(t * 7.5 + i * 1.1) * (span * 0.42);
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(bx - span, by - flap);
    ctx.quadraticCurveTo(bx - span * 0.45, by - Math.abs(flap) - 5, bx, by);
    ctx.quadraticCurveTo(bx + span * 0.45, by - Math.abs(flap) - 5, bx + span, by - flap);
    ctx.stroke();
  }
  ctx.restore();
}

function drawButterfly(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  wingColor: string,
  timeSec: number,
  phase: number
): void {
  const wingScale = 0.45 + 0.55 * Math.abs(Math.sin(timeSec * 6.5 + phase));
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(timeSec * 2 + phase) * 0.25);
  ctx.fillStyle = wingColor;
  ctx.beginPath();
  ctx.ellipse(-size * 0.5 * wingScale, -size * 0.2, size * 0.52 * wingScale, size * 0.4, -0.3, 0, Math.PI * 2);
  ctx.ellipse(size * 0.5 * wingScale, -size * 0.2, size * 0.52 * wingScale, size * 0.4, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fef08a';
  ctx.beginPath();
  ctx.ellipse(-size * 0.36 * wingScale, size * 0.28, size * 0.34 * wingScale, size * 0.26, 0.2, 0, Math.PI * 2);
  ctx.ellipse(size * 0.36 * wingScale, size * 0.28, size * 0.34 * wingScale, size * 0.26, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawTempleSilhouette(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  color: string,
  flagColor: string,
  cxFrac = 0.5
): void {
  const cx = W * cxFrac;
  const baseY = H * 0.295;
  ctx.save();
  ctx.fillStyle = color;
  // Main Rekha Deula Shikhara
  ctx.beginPath();
  ctx.moveTo(cx - 56, baseY);
  ctx.lineTo(cx - 46, baseY - 58);
  ctx.quadraticCurveTo(cx - 32, baseY - 125, cx, baseY - 150);
  ctx.quadraticCurveTo(cx + 32, baseY - 125, cx + 46, baseY - 58);
  ctx.lineTo(cx + 56, baseY);
  ctx.closePath();
  ctx.fill();
  // Kalasha Spire
  ctx.beginPath();
  ctx.arc(cx, baseY - 156, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(cx - 1.5, baseY - 182, 3, 24);
  // Temple Banner Flag
  ctx.fillStyle = flagColor;
  ctx.beginPath();
  ctx.moveTo(cx + 1.5, baseY - 181);
  ctx.lineTo(cx + 28, baseY - 174);
  ctx.lineTo(cx + 1.5, baseY - 166);
  ctx.closePath();
  ctx.fill();
  // Jagamohana Side Mandap
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(cx - 98, baseY);
  ctx.lineTo(cx - 70, baseY - 46);
  ctx.lineTo(cx - 44, baseY);
  ctx.moveTo(cx + 44, baseY);
  ctx.lineTo(cx + 70, baseY - 46);
  ctx.lineTo(cx + 98, baseY);
  ctx.fill();
  ctx.restore();
}

function drawLandscapeByKind(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  kind: ScenicLandscapeKind,
  frame: ScenicFrameMeta,
  t: number,
  animated: boolean
): void {
  const pal = frame.palette;
  const cx = W / 2;

  // 1. Celestial orb / sunbeams / night sky
  if (kind === 'moonlit_jasmine' || kind === 'cosmic_nakshatra' || kind === 'marble_reflection') {
    // Twinkling starry heavens + Full Moon glow
    for (let s = 0; s < 38; s++) {
      const sx = ((s * 137 + 41) % 100) / 100 * W;
      const sy = ((s * 79 + 17) % 34) / 100 * H;
      const tw = animated ? 0.35 + 0.65 * Math.abs(Math.sin(t * 2.5 + s)) : 0.72;
      ctx.fillStyle = `rgba(248, 250, 252, ${tw.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, 1.3 + (s % 3) * 0.9, 0, Math.PI * 2);
      ctx.fill();
    }
    const moonX = W * 0.82;
    const moonY = H * 0.11;
    const mGlow = ctx.createRadialGradient(moonX, moonY, 8, moonX, moonY, 85);
    mGlow.addColorStop(0, 'rgba(241, 245, 249, 0.95)');
    mGlow.addColorStop(0.45, 'rgba(186, 230, 253, 0.35)');
    mGlow.addColorStop(1, 'rgba(186, 230, 253, 0)');
    ctx.fillStyle = mGlow;
    ctx.beginPath();
    ctx.arc(moonX, moonY, 85, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(moonX, moonY, 26, 0, Math.PI * 2);
    ctx.fill();
    if (kind === 'cosmic_nakshatra') {
      // Shooting star streak
      const shootP = animated ? (t * 0.45) % 1 : 0.42;
      const stX = W * (0.15 + shootP * 0.55);
      const stY = H * (0.04 + shootP * 0.11);
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.75)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(stX - 42, stY - 14);
      ctx.lineTo(stX, stY);
      ctx.stroke();
    }
  } else {
    // Rising Sunburst / Radiant Day Sky Orb
    const sunY = kind === 'chilika_swans' || kind === 'varanasi_ghat' || kind === 'tulsi_chaura' ? H * 0.21 : H * 0.13;
    const sunX = kind === 'himalayan_dawn' || kind === 'konark_beach' ? W * 0.78 : cx;
    const pulse = animated ? 1 + 0.07 * Math.sin(t * 2.1) : 1;
    const sGrad = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 150 * pulse);
    sGrad.addColorStop(0, '#fffbeb');
    sGrad.addColorStop(0.28, pal.accentGlow);
    sGrad.addColorStop(1, 'rgba(253, 224, 71, 0)');
    ctx.fillStyle = sGrad;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 150 * pulse, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.globalAlpha = 0.18;
    ctx.strokeStyle = pal.accentGlow;
    for (let r = 0; r < 14; r++) {
      const ang = (r * Math.PI * 2) / 14 + (animated ? t * 0.08 : 0);
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(sunX + Math.cos(ang) * 32, sunY + Math.sin(ang) * 32);
      ctx.lineTo(sunX + Math.cos(ang) * 190, sunY + Math.sin(ang) * 190);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 2. Scenery-Specific Top/Mid Landmarks
  if (kind === 'himalayan_dawn') {
    ctx.fillStyle = 'rgba(226, 232, 240, 0.35)';
    ctx.beginPath();
    ctx.moveTo(0, H * 0.30);
    ctx.lineTo(W * 0.18, H * 0.16);
    ctx.lineTo(W * 0.36, H * 0.27);
    ctx.lineTo(W * 0.55, H * 0.12);
    ctx.lineTo(W * 0.74, H * 0.25);
    ctx.lineTo(W * 0.90, H * 0.15);
    ctx.lineTo(W, H * 0.28);
    ctx.lineTo(W, H * 0.34);
    ctx.lineTo(0, H * 0.34);
    ctx.closePath();
    ctx.fill();
    drawTempleSilhouette(ctx, W, H, 'rgba(15, 23, 42, 0.45)', '#f59e0b', 0.24);
  } else if (kind === 'puri_sunrise' || kind === 'marigold_arch' || kind === 'hibiscus_temple' || kind === 'kalash_aarti') {
    drawTempleSilhouette(ctx, W, H, 'rgba(69, 26, 3, 0.32)', '#ef4444', 0.5);
  } else if (kind === 'varanasi_ghat') {
    drawTempleSilhouette(ctx, W, H, 'rgba(15, 10, 30, 0.42)', '#fbbf24', 0.2);
    drawTempleSilhouette(ctx, W, H, 'rgba(15, 10, 30, 0.42)', '#fbbf24', 0.8);
  } else if (kind === 'marble_reflection') {
    ctx.fillStyle = 'rgba(241, 245, 249, 0.24)';
    ctx.beginPath();
    ctx.arc(W * 0.2, H * 0.25, 42, Math.PI, 0);
    ctx.arc(W * 0.8, H * 0.25, 42, Math.PI, 0);
    ctx.fill();
  } else if (kind === 'bamboo_birds') {
    ctx.strokeStyle = 'rgba(22, 101, 52, 0.45)';
    for (let b = 0; b < 5; b++) {
      const bx = b < 2 ? W * (0.04 + b * 0.03) : W * (0.91 + (b - 2) * 0.03);
      const sway = animated ? Math.sin(t * 1.4 + b) * 6 : 0;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(bx, H);
      ctx.quadraticCurveTo(bx + sway, H * 0.5, bx + sway * 1.4, H * 0.04);
      ctx.stroke();
    }
  } else if (kind === 'konark_beach') {
    // Ocean waves along lower quarter behind card
    ctx.fillStyle = 'rgba(2, 132, 199, 0.25)';
    ctx.fillRect(0, H * 0.78, W, H * 0.22);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
    for (let w = 0; w < 4; w++) {
      const wy = H * (0.81 + w * 0.045) + (animated ? Math.sin(t * 2 + w) * 4 : 0);
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, wy);
      ctx.bezierCurveTo(W * 0.3, wy - 8, W * 0.7, wy + 8, W, wy);
      ctx.stroke();
    }
  }

  // 3. Water / Pond Lotus Foreground + River Diyas for Lake/River scenes
  if (kind === 'lotus_pond' || kind === 'chilika_swans' || kind === 'varanasi_ghat' || kind === 'sharad_cranes') {
    const waveOffset = animated ? Math.sin(t * 2.2) * 5 : 0;
    ctx.fillStyle = 'rgba(2, 132, 199, 0.16)';
    ctx.fillRect(0, H * 0.85, W, H * 0.15);
    if (kind === 'lotus_pond') {
      drawLotusBloom(ctx, W * 0.11, H * 0.91 + waveOffset * 0.3, 1.15, '#ec4899', '#fbcfe8');
      drawLotusBloom(ctx, W * 0.89, H * 0.90 - waveOffset * 0.3, 1.15, '#f43f5e', '#fce7f3');
    } else if (kind === 'varanasi_ghat') {
      for (let d = 0; d < 5; d++) {
        const dx = W * (0.14 + d * 0.18) + (animated ? Math.sin(t * 1.8 + d) * 8 : 0);
        const dy = H * (0.89 + (d % 2) * 0.03);
        ctx.fillStyle = '#b45309';
        ctx.beginPath();
        ctx.ellipse(dx, dy + 6, 12, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.ellipse(dx, dy - 2, 4, 8 + (animated ? Math.sin(t * 8 + d) * 1.5 : 0), 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // 4. Flying Birds & Butterflies (universal life motion!)
  const birdCol = pal.isLightPaper ? 'rgba(69, 26, 3, 0.65)' : 'rgba(254, 240, 138, 0.7)';
  if (
    kind === 'puri_sunrise' ||
    kind === 'himalayan_dawn' ||
    kind === 'chilika_swans' ||
    kind === 'bamboo_birds' ||
    kind === 'konark_beach' ||
    kind === 'sharad_cranes' ||
    kind === 'peacock_garden'
  ) {
    drawBirdsFlock(ctx, W, H, t, animated, birdCol, 6, 0.12);
  } else if (kind === 'lotus_pond' || kind === 'sunflower_meadow' || kind === 'marigold_arch' || kind === 'parijat_blossom') {
    drawButterfly(ctx, W * 0.12, H * 0.19 + (animated ? Math.sin(t * 3) * 10 : 0), 16, pal.flowerPrimary, t, 0);
    drawButterfly(ctx, W * 0.88, H * 0.21 + (animated ? Math.cos(t * 2.6) * 10 : 0), 15, pal.flowerSecondary, t, 2.2);
  }
}

/**
 * Draws any of the 20 Photo or 20 Animated Video Scenic Frames + High-Contrast Inner Arch Card!
 */
export function drawScenicBackdropAndFrame(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  frame: ScenicFrameMeta,
  timeSec: number,
  animated: boolean
): void {
  const pal = frame.palette;
  const cx = W / 2;

  // 1. Multi-stop sky backdrop
  const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
  bgGrad.addColorStop(0, pal.skyTop);
  bgGrad.addColorStop(0.42, pal.skyMid);
  bgGrad.addColorStop(1, pal.skyBot);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  // 2. Outer Scenic Landmark, Birds, Rivers, Sun/Moon
  drawLandscapeByKind(ctx, W, H, frame.sceneKind, frame, timeSec, animated);

  // 3. Ornate Arch Frame Sanctuary Card (keeps text & QR readable over vibrant scenery!)
  const archL = Math.round(W * 0.068);
  const archR = Math.round(W * 0.932);
  const archTop = Math.round(H * 0.044);
  const archSpringY = Math.round(H * 0.185);
  const archBottom = Math.round(H * 0.962);

  const archPath = () => {
    ctx.beginPath();
    ctx.moveTo(archL, archBottom);
    ctx.lineTo(archL, archSpringY);
    ctx.bezierCurveTo(archL, archSpringY - 62, cx - W * 0.22, archTop + 46, cx, archTop);
    ctx.bezierCurveTo(cx + W * 0.22, archTop + 46, archR, archSpringY - 62, archR, archSpringY);
    ctx.lineTo(archR, archBottom);
    ctx.closePath();
  };

  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 24;
  ctx.fillStyle = pal.cardFill;
  archPath();
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = pal.goldMain;
  ctx.lineWidth = Math.max(3, Math.round(W * 0.0045));
  archPath();
  ctx.stroke();

  // Inner double filigree rim
  ctx.strokeStyle = pal.goldSoft;
  ctx.lineWidth = 1.6;
  ctx.strokeRect(archL + 10, archSpringY + 8, archR - archL - 20, archBottom - archSpringY - 22);
  ctx.restore();

  // 4. Botanical Floral Garlands along Archway Corners & Pillars (roses/marigolds/hibiscus/lotus/jasmine)
  const petalN = frame.sceneKind === 'sunflower_meadow' ? 10 : frame.sceneKind === 'hibiscus_temple' ? 5 : 6;
  const sideRows = 9;
  for (let i = 0; i < sideRows; i++) {
    const gy = archSpringY + 24 + i * ((archBottom - archSpringY - 70) / sideRows);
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

  // Upper Toran Hanging Bells / Flowers flanking top dome
  for (const dir of [-1, 1]) {
    for (let k = 0; k < 2; k++) {
      const fx = cx + dir * (W * 0.27 + k * W * 0.09);
      const fy = archSpringY - 46 + k * 24;
      const sway = animated ? Math.sin(timeSec * 2.2 + k + dir) * 3 : 0;
      drawFlowerBlossom(ctx, fx + sway, fy, Math.round(W * 0.019), petalN, pal.flowerPrimary, pal.goldMain, k);
    }
  }

  // 5. Animated Floating Petals / Fireflies / Morning Glow Sparkles (extra alive in Video Mode!)
  ctx.save();
  const numSparks = animated ? 22 : 12;
  for (let i = 0; i < numSparks; i++) {
    const px = archL + 20 + (((i * 83 + 17) % 100) / 100) * (archR - archL - 40);
    const speed = 24 + (i % 4) * 11;
    const fallY = animated
      ? archTop + 26 + ((i * 67 + timeSec * speed) % (archBottom - archTop - 60))
      : archTop + 34 + ((i * 71) % (archBottom - archTop - 70));
    const alpha = animated ? 0.3 + 0.55 * Math.abs(Math.sin(timeSec * 2.5 + i)) : 0.36;

    if (frame.category === 'night') {
      ctx.fillStyle = `rgba(253, 224, 71, ${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(px, fallY, 2.1 + (i % 2) * 1.4, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.save();
      ctx.translate(px + (animated ? Math.sin(timeSec * 1.7 + i) * 14 : 0), fallY);
      ctx.rotate((animated ? timeSec * 1.2 : 0.6) + i);
      ctx.globalAlpha = alpha * 0.85;
      ctx.fillStyle = i % 2 === 0 ? pal.flowerPrimary : pal.flowerSecondary;
      ctx.beginPath();
      ctx.ellipse(0, 0, 6.5, 3.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
  ctx.restore();
}
