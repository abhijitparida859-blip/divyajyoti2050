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
  color: string | CanvasGradient,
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

/** Rangoli mandala: three petal rings, a dot ring and a centre bindu. */
function drawRangoliMandala(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  colors: readonly [string, string, string, string],
  rot: number
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  const rings: { n: number; rr: number; w: number; c: string }[] = [
    { n: 16, rr: r, w: r * 0.15, c: colors[0] },
    { n: 12, rr: r * 0.72, w: r * 0.17, c: colors[1] },
    { n: 8, rr: r * 0.46, w: r * 0.19, c: colors[2] },
  ];
  rings.forEach((ring) => {
    ctx.fillStyle = ring.c;
    for (let i = 0; i < ring.n; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI * 2) / ring.n);
      ctx.beginPath();
      ctx.ellipse(ring.rr * 0.62, 0, ring.rr * 0.38, ring.w, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  });
  ctx.fillStyle = colors[3];
  for (let i = 0; i < 24; i++) {
    const a = (i * Math.PI * 2) / 24;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * r * 1.08, Math.sin(a) * r * 1.08, Math.max(2, r * 0.035), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = colors[0];
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.07, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Clay diya with a flickering flame. */
function drawDiyaLamp(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, t: number, animated: boolean, phase: number): void {
  ctx.save();
  ctx.translate(x, y);
  const glow = ctx.createRadialGradient(0, -s * 0.9, 2, 0, -s * 0.9, s * 2.6);
  glow.addColorStop(0, 'rgba(253, 224, 71, 0.55)');
  glow.addColorStop(1, 'rgba(253, 224, 71, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, -s * 0.9, s * 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#9a3412';
  ctx.beginPath();
  ctx.moveTo(-s * 1.2, 0);
  ctx.quadraticCurveTo(0, s * 1.1, s * 1.2, 0);
  ctx.quadraticCurveTo(s * 1.45, -s * 0.18, s * 1.1, -s * 0.22);
  ctx.lineTo(-s * 1.1, -s * 0.22);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fbbf24';
  ctx.fillRect(-s * 1.1, -s * 0.26, s * 2.2, s * 0.1);
  const flick = animated ? 1 + 0.16 * Math.sin(t * 11 + phase) : 1;
  ctx.fillStyle = '#fde047';
  ctx.beginPath();
  ctx.ellipse(0, -s * 0.75, s * 0.32, s * 0.62 * flick, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fb923c';
  ctx.beginPath();
  ctx.ellipse(0, -s * 0.62, s * 0.16, s * 0.34 * flick, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Mango-leaf and marigold toran hung across the top of the frame. */
function drawLeafToran(ctx: CanvasRenderingContext2D, W: number, H: number, t: number, animated: boolean): void {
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

/** Golden shrine: radiant halo behind a gold-gradient shikhara with two side shrines. */
function drawGoldenShrine(ctx: CanvasRenderingContext2D, W: number, H: number, t: number, animated: boolean): void {
  const cx = W / 2;
  const baseY = H * 0.3;
  const pulse = animated ? 1 + 0.06 * Math.sin(t * 1.8) : 1;
  const halo = ctx.createRadialGradient(cx, baseY - 110, 10, cx, baseY - 110, 300 * pulse);
  halo.addColorStop(0, 'rgba(254, 243, 199, 0.85)');
  halo.addColorStop(0.35, 'rgba(251, 191, 36, 0.45)');
  halo.addColorStop(1, 'rgba(251, 191, 36, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, baseY - 110, 300 * pulse, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.globalAlpha = 0.22;
  ctx.strokeStyle = '#fde68a';
  for (let r = 0; r < 18; r++) {
    const ang = (r * Math.PI * 2) / 18 + (animated ? t * 0.06 : 0);
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(ang) * 60, baseY - 110 + Math.sin(ang) * 60);
    ctx.lineTo(cx + Math.cos(ang) * 340, baseY - 110 + Math.sin(ang) * 340);
    ctx.stroke();
  }
  ctx.restore();

  const gold = ctx.createLinearGradient(cx - 90, 0, cx + 90, 0);
  gold.addColorStop(0, '#92400e');
  gold.addColorStop(0.3, '#f59e0b');
  gold.addColorStop(0.5, '#fef3c7');
  gold.addColorStop(0.7, '#f59e0b');
  gold.addColorStop(1, '#92400e');
  drawTempleSilhouette(ctx, W, H, gold, '#dc2626', 0.5);
  drawTempleSilhouette(ctx, W, H, 'rgba(146, 64, 14, 0.55)', '#f59e0b', 0.16);
  drawTempleSilhouette(ctx, W, H, 'rgba(146, 64, 14, 0.55)', '#f59e0b', 0.84);
}

/** Firework burst: rays and sparks that grow and fade in the video. */
function drawFireworkBurst(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  maxR: number,
  color: string,
  t: number,
  animated: boolean,
  phase: number
): void {
  const p = animated ? (t * 0.55 + phase) % 1 : 0.62;
  const r = maxR * (0.25 + 0.75 * p);
  const alpha = animated ? Math.max(0, 1 - p) : 0.75;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 2.4;
  for (let i = 0; i < 14; i++) {
    const a = (i * Math.PI * 2) / 14;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * r * 0.35, y + Math.sin(a) * r * 0.35);
    ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * r * 1.08, y + Math.sin(a) * r * 1.08, 3, 0, Math.PI * 2);
    ctx.fill();
  }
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

  // Premium designs draw their own sky and landmarks.
  if (kind === 'swarna_mandir') {
    drawGoldenShrine(ctx, W, H, t, animated);
    return;
  }
  if (kind === 'rangoli_mandala') {
    const rot = animated ? t * 0.18 : 0.2;
    drawRangoliMandala(ctx, cx, H * 0.05, W * 0.2, ['#f97316', '#14b8a6', '#facc15', '#fff7ed'], rot);
    drawRangoliMandala(ctx, 0, H, W * 0.24, ['#e11d48', '#f59e0b', '#22c55e', '#fff7ed'], -rot);
    drawRangoliMandala(ctx, W, H, W * 0.24, ['#7c3aed', '#f97316', '#06b6d4', '#fff7ed'], rot);
    drawRangoliMandala(ctx, W * 0.06, H * 0.12, W * 0.08, ['#facc15', '#e11d48', '#14b8a6', '#fff7ed'], -rot * 1.4);
    drawRangoliMandala(ctx, W * 0.94, H * 0.12, W * 0.08, ['#22c55e', '#facc15', '#e11d48', '#fff7ed'], rot * 1.4);
    return;
  }
  if (kind === 'diya_toran') {
    for (let s = 0; s < 34; s++) {
      const sx = ((s * 137 + 41) % 100) / 100 * W;
      const sy = (0.06 + ((s * 79 + 17) % 26) / 100) * H;
      const tw = animated ? 0.35 + 0.65 * Math.abs(Math.sin(t * 2.5 + s)) : 0.7;
      ctx.fillStyle = `rgba(254, 243, 199, ${tw.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, 1.2 + (s % 3) * 0.8, 0, Math.PI * 2);
      ctx.fill();
    }
    drawFireworkBurst(ctx, W * 0.2, H * 0.1, W * 0.09, '#fde047', t, animated, 0);
    drawFireworkBurst(ctx, W * 0.82, H * 0.13, W * 0.08, '#f472b6', t, animated, 0.45);
    drawLeafToran(ctx, W, H, t, animated);
    drawDiyaLamp(ctx, W * 0.11, H * 0.15, W * 0.022, t, animated, 0);
    drawDiyaLamp(ctx, W * 0.89, H * 0.15, W * 0.022, t, animated, 1.7);
    for (let d = 0; d < 7; d++) {
      drawDiyaLamp(ctx, W * (0.08 + d * 0.14), H * 0.985, W * 0.014, t, animated, d * 0.9);
    }
    return;
  }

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
 * Only the sky and the scene (sun/moon, temples, birds, flowers) — no arch card.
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
  const pal = frame.palette;
  const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
  bgGrad.addColorStop(0, pal.skyTop);
  bgGrad.addColorStop(0.42, pal.skyMid);
  bgGrad.addColorStop(1, pal.skyBot);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);
  drawLandscapeByKind(ctx, W, H, frame.sceneKind, frame, timeSec, animated);
}

export { drawFlowerBlossom, drawRangoliMandala, drawDiyaLamp, drawLeafToran };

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
