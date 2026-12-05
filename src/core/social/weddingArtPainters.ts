// ============================================================================
//  DIVYAJYOTI STUDIO V2 — HERITAGE & MODERN WEDDING ART PAINTERS
//  • Studio-grade procedural + photorealistic sacred emblem & 6-style animations:
//      1. Ornate Border, Mantra Watermark & 4 Distinct Category Backdrops
//         (Royal Heritage Jharokha, Modern Vogue Botanical, Divine Chakra,
//          Glam Sangeet Velvet)
//      2. Photorealistic Sacred Emblem Medallion (Ganesha, Vishnu-Laxmi,
//         Kalasha, Royal Peacock, White Doves/Kabutar, Royal Baraat, Monogram)
//      3. Six Distinct 9:16 Video Scene Transitions:
//           - palace_doors_tassel (3D Carved Doors + Silk Tassel)
//           - velvet_curtains_spotlight (Pleated Curtains + Conical Ray)
//           - lotus_bloom_mandala (Blooming Lotus Petals + Spinning Chakra)
//           - gold_book_pages (3D Physical Card Folder Cover Flip)
//           - botanical_vogue_parallax (Modern Editorial Matte Split + Florals)
//           - baraat_parade_scroll (Toran + Baraat March + Golden Fireworks)
//      4. Groom, Bride, Havan Fire, Peacock, Dove & Baraat Traditional Motifs
// ============================================================================
import { generateQrMatrix } from '../qr/offlineQrGenerator';
import type { LangCode } from './royalWishCatalog';
import type {
  WeddingCardThemeId,
  WeddingSacredEmblemId,
  WeddingThemePalette,
  WeddingVideoStyleId,
} from './weddingInviteCatalog';

export function roundedPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

export function drawCircularPhoto(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  cx: number,
  cy: number,
  r: number,
  borderCol: string,
  borderW = 4
): void {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.closePath();
  ctx.clip();
  const sMin = Math.min(img.width || 1, img.height || 1);
  const sx = ((img.width || sMin) - sMin) / 2;
  const sy = ((img.height || sMin) - sMin) / 2;
  ctx.drawImage(img, sx, sy, sMin, sMin, cx - r, cy - r, r * 2, r * 2);
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = borderCol;
  ctx.lineWidth = borderW;
  ctx.beginPath();
  ctx.arc(cx, cy, r + borderW * 0.35, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

export function drawQrSquare(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  size: number,
  fg = '#1e1b4b'
): void {
  try {
    const m = generateQrMatrix(text);
    const n = m.length;
    if (!n) return;
    ctx.save();
    ctx.fillStyle = '#ffffff';
    roundedPath(ctx, x - 4, y - 4, size + 8, size + 8, 8);
    ctx.fill();
    const cell = size / n;
    ctx.fillStyle = fg;
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (m[r][c]) {
          ctx.fillRect(
            x + Math.floor(c * cell),
            y + Math.floor(r * cell),
            Math.ceil(cell),
            Math.ceil(cell)
          );
        }
      }
    }
    ctx.restore();
  } catch {
    /* ignore */
  }
}

export function drawRosetteFlower(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  petalCol: string,
  centerCol: string,
  petals = 8
): void {
  ctx.save();
  ctx.translate(cx, cy);
  for (let i = 0; i < petals; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI * 2) / petals);
    ctx.fillStyle = petalCol;
    ctx.beginPath();
    ctx.ellipse(0, -radius * 0.62, radius * 0.32, radius * 0.52, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = centerCol;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.28, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHangingLanterns(
  ctx: CanvasRenderingContext2D,
  m: number,
  W: number,
  H: number,
  pal: WeddingThemePalette,
  timeSec: number
): void {
  if (W < 600) return;
  const lanternXs = [m + 62, W - m - 62];
  const pulse = 0.85 + 0.15 * Math.sin(timeSec * 3.8);
  for (const lx of lanternXs) {
    const ly = m + Math.round(H * 0.115);
    ctx.save();
    ctx.strokeStyle = pal.goldMain;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(lx, m + 18);
    ctx.lineTo(lx, ly - 16);
    ctx.stroke();

    ctx.fillStyle = pal.goldBright;
    ctx.beginPath();
    ctx.ellipse(lx, ly, 10, 15, 0, 0, Math.PI * 2);
    ctx.fill();

    const diyaGlow = ctx.createRadialGradient(lx, ly, 2, lx, ly, 34 * pulse);
    diyaGlow.addColorStop(0, 'rgba(253, 224, 71, 0.72)');
    diyaGlow.addColorStop(1, 'rgba(253, 224, 71, 0)');
    ctx.fillStyle = diyaGlow;
    ctx.beginPath();
    ctx.arc(lx, ly, 34 * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

export function drawWeddingBackdrop(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  pal: WeddingThemePalette,
  lang: LangCode,
  fontStack: string,
  timeSec = 0
): void {
  // Base Rich Texture Gradient
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, pal.bgTop);
  bg.addColorStop(0.5, pal.bgMid);
  bg.addColorStop(1, pal.bgBot);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Calligraphy Sacred Mantra Wallpaper
  if (pal.hasCalligraphyWatermark) {
    ctx.save();
    ctx.globalAlpha = pal.isLight ? 0.08 : 0.1;
    ctx.fillStyle = pal.inkAccent;
    ctx.font = `700 ${Math.round(W * 0.022)}px ${fontStack}`;
    ctx.textAlign = 'center';
    const mantra =
      lang === 'or'
        ? '॥ ଶ୍ରୀ ଗଣେଶାୟ ନମଃ ॥'
        : '॥ श्री गणेशाय नमः ॥';
    ctx.rotate(-0.14);
    for (let y = -100; y < H + 300; y += Math.round(H * 0.048)) {
      for (let x = -200; x < W + 300; x += Math.round(W * 0.31)) {
        ctx.fillText(mantra, x, y);
      }
    }
    ctx.restore();
  }

  // Category-specific Subtle Ambient Texture (Modern Vogue / Glam Sangeet Bokeh)
  if (pal.category === 'glam_sangeet') {
    ctx.save();
    for (let i = 0; i < 18; i++) {
      const bx = ((i * 197.3) % 100) * 0.01 * W;
      const by = ((i * 113.7) % 100) * 0.01 * H;
      const br = 20 + (i % 4) * 16;
      const bGrad = ctx.createRadialGradient(bx, by, 1, bx, by, br);
      bGrad.addColorStop(0, pal.isLight ? 'rgba(245, 158, 11, 0.22)' : 'rgba(253, 224, 71, 0.16)');
      bGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = bGrad;
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Soft Central Aura Spotlight
  const glow = ctx.createRadialGradient(W / 2, H * 0.3, 20, W / 2, H * 0.3, W * 0.62);
  glow.addColorStop(0, pal.isLight ? 'rgba(255,255,255,0.68)' : 'rgba(251, 191, 36, 0.22)');
  glow.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // Inner Palace / Editorial Framed Panel
  const m = Math.round(W * 0.044);
  const pw = W - m * 2;
  const ph = H - m * 2;
  const innerGrad = ctx.createLinearGradient(0, m, 0, H - m);
  innerGrad.addColorStop(0, pal.innerPaperTop);
  innerGrad.addColorStop(1, pal.innerPaperBot);

  ctx.save();
  ctx.fillStyle = innerGrad;
  roundedPath(ctx, m, m, pw, ph, pal.category === 'modern_vogue' ? 20 : 28);
  ctx.fill();
  ctx.strokeStyle = pal.goldMain;
  ctx.lineWidth = Math.max(2.5, W * (pal.category === 'modern_vogue' ? 0.003 : 0.0045));
  ctx.stroke();

  // Delicate Inner Filigree Frame
  roundedPath(ctx, m + 12, m + 12, pw - 24, ph - 24, pal.category === 'modern_vogue' ? 14 : 22);
  ctx.strokeStyle = pal.goldSoft;
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.restore();

  // Category-Driven Architectural Crown
  if (pal.category === 'modern_vogue') {
    // Clean Modern Double Geometric Dome Arch + Minimalist Sprigs
    ctx.save();
    ctx.strokeStyle = pal.goldMain;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(W / 2, m + H * 0.09, pw * 0.34, Math.PI * 1.05, -Math.PI * 0.05);
    ctx.stroke();
    ctx.strokeStyle = pal.goldSoft;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(W / 2, m + H * 0.09, pw * 0.3, Math.PI * 1.08, -Math.PI * 0.08);
    ctx.stroke();
    ctx.restore();

    const cs = Math.round(W * 0.02);
    for (const [cx, cy] of [
      [m + 28, m + 28],
      [W - m - 28, m + 28],
      [m + 28, H - m - 28],
      [W - m - 28, H - m - 28],
    ]) {
      drawRosetteFlower(ctx, cx, cy, cs, pal.floralA, pal.goldBright, 6);
    }
  } else if (pal.category === 'glam_sangeet') {
    // Scalloped Theatre Drape Crown + Art-Deco Corner Sunbursts
    ctx.save();
    ctx.strokeStyle = pal.goldBright;
    ctx.lineWidth = 2.5;
    for (const side of [-1, 1] as const) {
      ctx.beginPath();
      const startX = side === -1 ? m + 16 : W - m - 16;
      const endX = W / 2 + side * 40;
      ctx.moveTo(startX, m + 18);
      ctx.quadraticCurveTo(W / 2 + side * pw * 0.25, m + H * 0.12, endX, m + 18);
      ctx.stroke();
    }
    ctx.restore();

    const cs = Math.round(W * 0.02);
    for (const [cx, cy] of [
      [m + 26, m + 26],
      [W - m - 26, m + 26],
      [m + 26, H - m - 26],
      [W - m - 26, H - m - 26],
    ]) {
      drawRosetteFlower(ctx, cx, cy, cs, pal.floralB, pal.goldBright, 12);
    }
    drawHangingLanterns(ctx, m, W, H, pal, timeSec);
  } else {
    // Royal Heritage / Divine Sacred: Carved 7-lobe Cusped Palace Arch + Corner Lotuses + Lanterns
    ctx.save();
    const archTopY = m + 18;
    const archBaseY = m + Math.round(H * 0.13);
    ctx.strokeStyle = pal.goldMain;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    const lobes = 7;
    const span = pw - 44;
    const startX = m + 22;
    ctx.moveTo(startX, archBaseY);
    for (let i = 0; i < lobes; i++) {
      const x1 = startX + (i * span) / lobes;
      const x2 = startX + ((i + 1) * span) / lobes;
      const midX = (x1 + x2) / 2;
      const distCenter = Math.abs(i + 0.5 - lobes / 2) / (lobes / 2);
      const peakY = archTopY + distCenter * (archBaseY - archTopY) * 0.65;
      ctx.quadraticCurveTo(midX, peakY - 14, x2, archTopY + distCenter * (archBaseY - archTopY));
    }
    ctx.stroke();
    ctx.restore();

    const cs = Math.round(W * 0.018);
    for (const [cx, cy] of [
      [m + 24, m + 24],
      [W - m - 24, m + 24],
      [m + 24, H - m - 24],
      [W - m - 24, H - m - 24],
    ]) {
      drawRosetteFlower(ctx, cx, cy, cs, pal.floralA, pal.goldBright, 8);
    }
    drawHangingLanterns(ctx, m, W, H, pal, timeSec);
  }
}

/**
 * Embossed Gold Mangal Kalasha with Coconut, Mango Leaves & Om/Swastik Crest.
 */
export function drawMangalKalashaEmblem(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  pal: WeddingThemePalette
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  // Radiating Halo Mandala behind Kalash
  ctx.strokeStyle = pal.goldSoft;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 6, 76, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI * 2) / 16;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 58, 6 + Math.sin(a) * 58);
    ctx.lineTo(Math.cos(a) * 76, 6 + Math.sin(a) * 76);
    ctx.stroke();
  }

  // Mango Leaves Fan
  const leafAngles = [-0.75, -0.4, 0, 0.4, 0.75];
  for (const ang of leafAngles) {
    ctx.save();
    ctx.translate(0, -28);
    ctx.rotate(ang);
    ctx.fillStyle = pal.id === 'emerald_sage_pistachio' ? '#15803d' : pal.goldMain;
    ctx.beginPath();
    ctx.ellipse(0, -24, 9, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Sacred Coconut
  ctx.fillStyle = '#92400e';
  ctx.strokeStyle = pal.goldBright;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(0, -34, 21, 24, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Golden Kalasha Pot Body
  const potGrad = ctx.createLinearGradient(-44, -20, 44, 52);
  potGrad.addColorStop(0, pal.goldBright);
  potGrad.addColorStop(0.5, pal.goldMain);
  potGrad.addColorStop(1, '#b45309');
  ctx.fillStyle = potGrad;
  ctx.beginPath();
  ctx.moveTo(-26, -18);
  ctx.lineTo(26, -18);
  ctx.quadraticCurveTo(18, -6, 36, 12);
  ctx.quadraticCurveTo(46, 36, 20, 52);
  ctx.lineTo(-20, 52);
  ctx.quadraticCurveTo(-46, 36, -36, 12);
  ctx.quadraticCurveTo(-18, -6, -26, -18);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = pal.bgTop;
  ctx.lineWidth = 2;
  ctx.stroke();

  // Sacred Swastika inside Kalash
  ctx.strokeStyle = pal.bgTop;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(0, 8);
  ctx.lineTo(0, 32);
  ctx.moveTo(-12, 20);
  ctx.lineTo(12, 20);
  ctx.moveTo(0, 8);
  ctx.lineTo(10, 8);
  ctx.moveTo(12, 20);
  ctx.lineTo(12, 30);
  ctx.moveTo(0, 32);
  ctx.lineTo(-10, 32);
  ctx.moveTo(-12, 20);
  ctx.lineTo(-12, 10);
  ctx.stroke();

  ctx.restore();
}

/**
 * Draws the user-selected photorealistic Sacred or Modern Emblem inside a 24K
 * double-filigree halo frame (Ganesha / Vishnu-Laxmi / Kalasha / Peacock /
 * White Doves / Royal Baraat / Couple Monogram). Falls back cleanly if offline image null.
 */
export function drawSacredEmblemMedallion(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  emblemId: WeddingSacredEmblemId,
  emblemImg: HTMLImageElement | null,
  pal: WeddingThemePalette,
  monogram = '💞',
  fontSerif = "'Cormorant Garamond', serif"
): void {
  ctx.save();

  // Ambient Radial Aura Glow
  const aura = ctx.createRadialGradient(cx, cy, radius * 0.25, cx, cy, radius * 1.48);
  aura.addColorStop(0, pal.isLight ? 'rgba(217, 119, 6, 0.28)' : 'rgba(253, 224, 71, 0.34)');
  aura.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 1.48, 0, Math.PI * 2);
  ctx.fill();

  // Outer Halo Ring + 24 Gold Beaded Pearls + Rays
  ctx.strokeStyle = pal.goldSoft;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 1.24, 0, Math.PI * 2);
  ctx.stroke();

  const spokes = 24;
  for (let i = 0; i < spokes; i++) {
    const a = (i * Math.PI * 2) / spokes;
    ctx.strokeStyle = pal.goldSoft;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * (radius * 1.06), cy + Math.sin(a) * (radius * 1.06));
    ctx.lineTo(cx + Math.cos(a) * (radius * 1.22), cy + Math.sin(a) * (radius * 1.22));
    ctx.stroke();

    ctx.fillStyle = pal.goldBright;
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * (radius * 1.14), cy + Math.sin(a) * (radius * 1.14), 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Real Texture Artwork vs Monogram/Vector Fallback
  if (emblemId !== 'monogram' && emblemImg && emblemImg.width > 0 && emblemImg.height > 0) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();

    const sMin = Math.min(emblemImg.width, emblemImg.height);
    const sx = (emblemImg.width - sMin) / 2;
    const sy = (emblemImg.height - sMin) / 2;
    ctx.drawImage(emblemImg, sx, sy, sMin, sMin, cx - radius, cy - radius, radius * 2, radius * 2);

    // Subtle Inner Rim Vignette for studio finish
    const vig = ctx.createRadialGradient(cx, cy, radius * 0.62, cx, cy, radius);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(15, 23, 42, 0.36)');
    ctx.fillStyle = vig;
    ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
    ctx.restore();

    // Double Crisp Metallic Gold Bezel
    ctx.strokeStyle = pal.goldBright;
    ctx.lineWidth = Math.max(3, radius * 0.065);
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = pal.bgTop;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(cx, cy, radius - 3, 0, Math.PI * 2);
    ctx.stroke();
  } else if (emblemId === 'kalasha') {
    ctx.restore();
    drawMangalKalashaEmblem(ctx, cx, cy, radius / 64, pal);
    return;
  } else {
    // Rich Royal Gold/Marble Monogram Seal Disc
    const disc = ctx.createRadialGradient(cx, cy, 4, cx, cy, radius);
    disc.addColorStop(0, pal.cardFill);
    disc.addColorStop(1, pal.bgMid);
    ctx.fillStyle = disc;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = pal.goldBright;
    ctx.lineWidth = Math.max(3, radius * 0.06);
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = pal.inkTitle;
    ctx.font = `900 ${Math.round(radius * 0.56)}px ${fontSerif}`;
    ctx.fillText(monogram, cx, cy + 2);
  }

  ctx.restore();
}

/**
 * Draws traditional Indian Groom & Bride Hastamilap over glowing Havan Fire
 * plus flanking motif icons matching theme category / emblem choice.
 */
export function drawTraditionalCoupleAndMotifs(
  ctx: CanvasRenderingContext2D,
  W: number,
  baseY: number,
  themeId: WeddingCardThemeId,
  pal: WeddingThemePalette,
  fontStack: string,
  emblemId?: WeddingSacredEmblemId
): void {
  const cx = W / 2;
  ctx.save();

  const ink = pal.isLight ? pal.inkTitle : pal.goldBright;
  const inkSecondary = pal.isLight ? '#b45309' : '#fda4af';

  // Left Groom Figure (Turban + Sherwani)
  const gx = cx - W * 0.2;
  ctx.fillStyle = ink;
  ctx.beginPath();
  ctx.arc(gx, baseY - 62, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(gx, baseY - 76, 15, 7, -0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(gx - 15, baseY - 46);
  ctx.lineTo(gx + 15, baseY - 46);
  ctx.lineTo(gx + 22, baseY + 18);
  ctx.lineTo(gx - 22, baseY + 18);
  ctx.closePath();
  ctx.fill();

  // Center Sacred Havan Kund & Glowing Flame
  ctx.fillStyle = pal.goldMain;
  ctx.fillRect(cx - 28, baseY + 2, 56, 16);
  const flame = ctx.createRadialGradient(cx, baseY - 12, 2, cx, baseY - 12, 28);
  flame.addColorStop(0, '#fef08a');
  flame.addColorStop(0.55, '#f97316');
  flame.addColorStop(1, 'rgba(249,115,22,0)');
  ctx.fillStyle = flame;
  ctx.beginPath();
  ctx.arc(cx, baseY - 14, 28, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fb923c';
  ctx.beginPath();
  ctx.moveTo(cx, baseY - 38);
  ctx.quadraticCurveTo(cx + 15, baseY - 14, cx + 10, baseY + 2);
  ctx.lineTo(cx - 10, baseY + 2);
  ctx.quadraticCurveTo(cx - 15, baseY - 14, cx, baseY - 38);
  ctx.fill();

  // Right Bride Figure
  const bx = cx + W * 0.2;
  ctx.fillStyle = inkSecondary;
  ctx.beginPath();
  ctx.arc(bx, baseY - 58, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(bx - 12, baseY - 44);
  ctx.lineTo(bx + 12, baseY - 44);
  ctx.lineTo(bx + 32, baseY + 18);
  ctx.lineTo(bx - 32, baseY + 18);
  ctx.closePath();
  ctx.fill();

  // Stylized Hastamilap Garland Arc connecting Groom & Bride
  ctx.strokeStyle = pal.floralA;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(gx + 14, baseY - 36);
  ctx.quadraticCurveTo(cx, baseY - 22, bx - 14, baseY - 36);
  ctx.stroke();

  // Heritage / Modern Motif Flanks matching Emblem & Design Theme
  ctx.fillStyle = pal.goldMain;
  ctx.font = `700 ${Math.round(W * 0.036)}px ${fontStack}`;
  ctx.textAlign = 'center';
  const resolvedEmblem = emblemId || pal.defaultEmblem;
  if (resolvedEmblem === 'doves' || themeId === 'kabutar_shanti_prem' || themeId === 'rose_gold_kabutar') {
    ctx.fillText('🕊️', W * 0.14, baseY);
    ctx.fillText('🕊️', W * 0.86, baseY);
  } else if (
    resolvedEmblem === 'peacock' ||
    themeId === 'peacock_sapphire_baraat' ||
    themeId === 'mayur_vrindavan_peacock'
  ) {
    ctx.fillText('🦚', W * 0.14, baseY);
    ctx.fillText('🦚', W * 0.86, baseY);
  } else if (resolvedEmblem === 'baraat' || themeId === 'udaipur_sunset_ghodi') {
    ctx.fillText('🐎', W * 0.14, baseY);
    ctx.fillText('🐘', W * 0.86, baseY);
  } else if (pal.category === 'modern_vogue') {
    ctx.fillText('🌸', W * 0.14, baseY);
    ctx.fillText('🥂', W * 0.86, baseY);
  } else if (pal.category === 'glam_sangeet') {
    ctx.fillText('✨', W * 0.14, baseY);
    ctx.fillText('💃', W * 0.86, baseY);
  } else if (resolvedEmblem === 'ganesha' || resolvedEmblem === 'vishnu_laxmi') {
    ctx.fillText('🪔', W * 0.14, baseY);
    ctx.fillText('🪷', W * 0.86, baseY);
  } else {
    ctx.fillText('🥁', W * 0.14, baseY);
    ctx.fillText('🎺', W * 0.86, baseY);
  }

  ctx.restore();
}

function easeInOutCubic(t: number): number {
  const x = t < 0 ? 0 : t > 1 ? 1 : t;
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

/**
 * Draws carved 3D Palace Doors unfolding during Act 1 + Silk Tassel Date Pull.
 */
export function drawPalaceDoorsUnfold(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  openProgress: number,
  pal: WeddingThemePalette,
  coupleMonogram: string,
  datePillText: string,
  fontSerif: string,
  fontSans: string,
  emblemId: WeddingSacredEmblemId = 'kalasha',
  emblemImg: HTMLImageElement | null = null
): void {
  const ease = easeInOutCubic(openProgress);
  const halfW = W / 2;
  const shiftX = ease * (halfW + 36);

  ctx.save();
  for (const side of [-1, 1] as const) {
    const dx = side === -1 ? -shiftX : halfW + shiftX;
    ctx.save();
    const doorGrad = ctx.createLinearGradient(dx, 0, dx + halfW, H);
    doorGrad.addColorStop(0, pal.bgTop);
    doorGrad.addColorStop(0.5, pal.bgMid);
    doorGrad.addColorStop(1, pal.bgBot);
    ctx.fillStyle = doorGrad;
    ctx.fillRect(dx, 0, halfW, H);

    ctx.strokeStyle = pal.goldMain;
    ctx.lineWidth = 4;
    ctx.strokeRect(dx + 16, 22, halfW - 32, H - 44);
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = pal.goldSoft;
    ctx.strokeRect(dx + 32, 38, halfW - 64, H - 76);

    const meetX = side === -1 ? dx + halfW : dx;
    ctx.strokeStyle = pal.goldBright;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(meetX, H * 0.44, 145, side === -1 ? Math.PI * 0.5 : -Math.PI * 0.5, side === -1 ? Math.PI * 1.5 : Math.PI * 0.5);
    ctx.stroke();

    ctx.strokeStyle = pal.goldBright;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(meetX + side * -34, H * 0.5, 16, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  const sealAlpha = Math.max(0, 1 - Math.max(0, openProgress - 0.55) / 0.45);
  if (sealAlpha > 0.02) {
    ctx.save();
    ctx.globalAlpha = sealAlpha;
    const tasselPullY = H * 0.46 + ease * 36;

    ctx.strokeStyle = pal.goldBright;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(W / 2, 0);
    ctx.lineTo(W / 2, tasselPullY - 98);
    ctx.stroke();

    ctx.fillStyle = pal.goldMain;
    ctx.beginPath();
    ctx.moveTo(W / 2, tasselPullY + 98);
    ctx.lineTo(W / 2 - 14, tasselPullY + 150);
    ctx.lineTo(W / 2 + 14, tasselPullY + 150);
    ctx.closePath();
    ctx.fill();

    if (emblemId !== 'monogram' && emblemImg) {
      drawSacredEmblemMedallion(ctx, W / 2, tasselPullY - 156, 56, emblemId, emblemImg, pal, coupleMonogram, fontSerif);
    }

    const discG = ctx.createRadialGradient(W / 2, tasselPullY, 8, W / 2, tasselPullY, 102);
    discG.addColorStop(0, pal.bgMid);
    discG.addColorStop(1, pal.bgTop);
    ctx.fillStyle = discG;
    ctx.beginPath();
    ctx.arc(W / 2, tasselPullY, 102, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = pal.goldBright;
    ctx.lineWidth = 5;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = pal.goldBright;
    ctx.font = `900 34px ${fontSerif}`;
    ctx.fillText(coupleMonogram, W / 2, tasselPullY - 2);

    ctx.fillStyle = pal.inkBody;
    ctx.font = `800 18px ${fontSans}`;
    ctx.fillText(datePillText, W / 2, tasselPullY + 38);
    ctx.restore();
  }

  ctx.restore();
}

/**
 * Dispatcher rendering ALL 6 Distinct Studio Video Scene Opening Choreographies:
 *  1. palace_doors_tassel      — Carved 3D double palace doors + silk tassel pull
 *  2. velvet_curtains_spotlight — Pleated luxury velvet drapes + volumetric ray reveal
 *  3. lotus_bloom_mandala      — Rotating chakra + unfurling lotus petals
 *  4. gold_book_pages          — 3D perspective card folio cover turning open
 *  5. botanical_vogue_parallax — Vogue ivory split vignette + floral cluster bloom
 *  6. baraat_parade_scroll     — Royal toran + animated baraat march + fireworks
 */
export function drawWeddingSceneTransition(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  styleId: WeddingVideoStyleId,
  progress: number,
  pal: WeddingThemePalette,
  coupleMonogram: string,
  datePillText: string,
  emblemId: WeddingSacredEmblemId,
  emblemImg: HTMLImageElement | null,
  fontSerif: string,
  fontSans: string
): void {
  const p = progress < 0 ? 0 : progress > 1 ? 1 : progress;
  if (p >= 0.995) return;
  const ease = easeInOutCubic(p);

  if (styleId === 'palace_doors_tassel') {
    drawPalaceDoorsUnfold(ctx, W, H, p, pal, coupleMonogram, datePillText, fontSerif, fontSans, emblemId, emblemImg);
    return;
  }

  const monogramInk = pal.isLight ? pal.inkTitle : pal.goldBright;
  const subDateInk = pal.isLight ? pal.inkAccent : pal.inkBody;

  if (styleId === 'velvet_curtains_spotlight') {
    const fadeOut = p > 0.72 ? Math.max(0, 1 - (p - 0.72) / 0.28) : 1;
    const curtainShift = ease * (W * 0.56);
    const folds = 6;
    const drapeShadow = pal.isLight ? pal.floralA : '#1c0512';
    const drapeMid = pal.isLight ? pal.innerPaperTop : pal.bgMid;
    const drapeSheen = pal.isLight ? pal.floralB : pal.bgTop;

    ctx.save();
    for (const side of [-1, 1] as const) {
      const startX = side === -1 ? -curtainShift : W * 0.5 + curtainShift;
      const curW = W * 0.52;
      const foldW = curW / folds;
      for (let f = 0; f < folds; f++) {
        const fx = startX + f * foldW;
        const g = ctx.createLinearGradient(fx, 0, fx + foldW, 0);
        g.addColorStop(0, drapeShadow);
        g.addColorStop(0.45, drapeMid);
        g.addColorStop(0.75, drapeSheen);
        g.addColorStop(1, drapeShadow);
        ctx.fillStyle = g;
        ctx.fillRect(fx, 0, foldW + 1, H);
      }
      // Golden embroidered tassel hem
      ctx.strokeStyle = pal.goldBright;
      ctx.lineWidth = 4;
      const edgeX = side === -1 ? startX + curW : startX;
      ctx.beginPath();
      ctx.moveTo(edgeX, 0);
      ctx.lineTo(edgeX, H);
      ctx.stroke();
    }

    // Soft Conical Stage Spotlight Beams & High-Contrast Emblem Center Reveal
    ctx.globalAlpha = fadeOut;
    const ray = ctx.createLinearGradient(W / 2, 0, W / 2, H * 0.74);
    ray.addColorStop(0, pal.isLight ? 'rgba(245, 158, 11, 0.24)' : 'rgba(253, 224, 71, 0.36)');
    ray.addColorStop(1, 'rgba(253, 224, 71, 0)');
    ctx.fillStyle = ray;
    ctx.beginPath();
    ctx.moveTo(W / 2 - 52, 0);
    ctx.lineTo(W / 2 + 52, 0);
    ctx.lineTo(W * 0.88, H * 0.78);
    ctx.lineTo(W * 0.12, H * 0.78);
    ctx.closePath();
    ctx.fill();

    drawSacredEmblemMedallion(ctx, W / 2, H * 0.34, 92, emblemId, emblemImg, pal, coupleMonogram, fontSerif);

    // Rich Contrast Reveal Badge for Monogram + Wedding Date
    roundedPath(ctx, W / 2 - 152, H * 0.468, 304, 152, 28);
    ctx.fillStyle = pal.footerBg;
    ctx.fill();
    ctx.strokeStyle = pal.goldMain;
    ctx.lineWidth = 2.4;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = pal.goldBright;
    ctx.font = `900 44px ${fontSerif}`;
    ctx.fillText(coupleMonogram, W / 2, H * 0.52);

    ctx.fillStyle = pal.footerInk;
    ctx.font = `800 19px ${fontSans}`;
    ctx.fillText(datePillText, W / 2, H * 0.558);
    ctx.restore();
    return;
  }

  if (styleId === 'lotus_bloom_mandala') {
    const fadeOut = p > 0.7 ? Math.max(0, 1 - (p - 0.7) / 0.3) : 1;
    ctx.save();
    ctx.globalAlpha = fadeOut;

    const bgFade = ctx.createLinearGradient(0, 0, 0, H);
    bgFade.addColorStop(0, pal.bgTop);
    bgFade.addColorStop(1, pal.bgBot);
    ctx.fillStyle = bgFade;
    ctx.fillRect(0, 0, W, H);

    // Counter-rotating Sacred Chakra Rings + Blooming Lotus Petals
    const bloomSpread = 1 + ease * 2.1;
    const petalTiers = [12, 16];
    petalTiers.forEach((count, tier) => {
      ctx.save();
      ctx.translate(W / 2, H * 0.45);
      ctx.rotate((tier === 0 ? 1 : -1) * ease * 0.9);
      const rLen = (tier === 0 ? 175 : 260) * bloomSpread;
      for (let i = 0; i < count; i++) {
        ctx.save();
        ctx.rotate((i * Math.PI * 2) / count);
        ctx.fillStyle = tier === 0 ? pal.floralA : pal.floralB;
        ctx.globalAlpha = fadeOut * (tier === 0 ? 0.82 : 0.48);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(44, -rLen * 0.55, 0, -rLen);
        ctx.quadraticCurveTo(-44, -rLen * 0.55, 0, 0);
        ctx.fill();
        ctx.strokeStyle = pal.goldBright;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    });

    drawSacredEmblemMedallion(ctx, W / 2, H * 0.41, 96, emblemId, emblemImg, pal, coupleMonogram, fontSerif);

    ctx.textAlign = 'center';
    ctx.fillStyle = monogramInk;
    ctx.font = `900 42px ${fontSerif}`;
    ctx.fillText(coupleMonogram, W / 2, H * 0.59);
    ctx.fillStyle = subDateInk;
    ctx.font = `800 20px ${fontSans}`;
    ctx.fillText(datePillText, W / 2, H * 0.64);
    ctx.restore();
    return;
  }

  if (styleId === 'gold_book_pages') {
    const foldRatio = Math.max(0.01, Math.cos(ease * Math.PI * 0.52));
    const fadeOut = p > 0.78 ? Math.max(0, 1 - (p - 0.78) / 0.22) : 1;
    ctx.save();
    ctx.globalAlpha = fadeOut;

    // Spine Shadow across inner parchment
    const spineShadow = ctx.createLinearGradient(0, 0, W * 0.45, 0);
    spineShadow.addColorStop(0, 'rgba(0,0,0,0.48)');
    spineShadow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = spineShadow;
    ctx.fillRect(0, 0, W * 0.45, H);

    // 3D Perspective Hinged Front Folio Turning Open to Left Spine
    ctx.save();
    ctx.translate(22, 0);
    ctx.scale(foldRatio, 1);

    const coverW = W - 44;
    const coverG = ctx.createLinearGradient(0, 0, coverW, H);
    coverG.addColorStop(0, pal.bgTop);
    coverG.addColorStop(0.5, pal.bgMid);
    coverG.addColorStop(1, pal.bgBot);
    ctx.fillStyle = coverG;
    roundedPath(ctx, 0, 24, coverW, H - 48, 28);
    ctx.fill();
    ctx.strokeStyle = pal.goldBright;
    ctx.lineWidth = 6;
    ctx.stroke();

    // Inner Embossed Gold Book Frame & Clasps
    roundedPath(ctx, 26, 52, coverW - 52, H - 104, 20);
    ctx.strokeStyle = pal.goldMain;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    drawSacredEmblemMedallion(ctx, coverW / 2, H * 0.36, 94, emblemId, emblemImg, pal, coupleMonogram, fontSerif);

    ctx.textAlign = 'center';
    ctx.fillStyle = monogramInk;
    ctx.font = `900 44px ${fontSerif}`;
    ctx.fillText(coupleMonogram, coverW / 2, H * 0.54);

    ctx.fillStyle = subDateInk;
    ctx.font = `800 22px ${fontSans}`;
    ctx.fillText(datePillText, coverW / 2, H * 0.6);

    ctx.restore();
    ctx.restore();
    return;
  }

  if (styleId === 'botanical_vogue_parallax') {
    const fadeOut = p > 0.72 ? Math.max(0, 1 - (p - 0.72) / 0.28) : 1;
    const splitY = ease * (H * 0.56);
    ctx.save();
    ctx.globalAlpha = fadeOut;

    // Editorial Top & Bottom Split Matte Panels
    for (const part of ['top', 'bot'] as const) {
      const py = part === 'top' ? -splitY : H * 0.5 + splitY;
      ctx.fillStyle = pal.innerPaperTop;
      ctx.fillRect(0, py, W, H * 0.5 + 4);
      ctx.strokeStyle = pal.goldMain;
      ctx.lineWidth = 2.5;
      ctx.strokeRect(24, py + 20, W - 48, H * 0.5 - 36);
    }

    // Parallax Corner Botanical Florals
    const flowerZoom = 1 + ease * 0.45;
    for (const [fx, fy] of [
      [88, 96 - splitY * 0.4],
      [W - 88, 96 - splitY * 0.4],
      [88, H - 96 + splitY * 0.4],
      [W - 88, H - 96 + splitY * 0.4],
    ]) {
      drawRosetteFlower(ctx, fx, fy, 42 * flowerZoom, pal.floralA, pal.goldBright, 10);
      drawRosetteFlower(ctx, fx + 24, fy + 18, 24 * flowerZoom, pal.floralB, pal.goldMain, 8);
    }

    drawSacredEmblemMedallion(ctx, W / 2, H * 0.37, 86, emblemId, emblemImg, pal, coupleMonogram, fontSerif);
    ctx.textAlign = 'center';
    ctx.fillStyle = pal.inkTitle;
    ctx.font = `900 46px ${fontSerif}`;
    ctx.fillText(coupleMonogram, W / 2, H * 0.55);
    ctx.fillStyle = pal.inkAccent;
    ctx.font = `800 20px ${fontSans}`;
    ctx.fillText(datePillText, W / 2, H * 0.6);
    ctx.restore();
    return;
  }

  // 6. baraat_parade_scroll: Royal Toran + Illuminated Procession & Golden Firework Bursts
  const fadeOut = p > 0.72 ? Math.max(0, 1 - (p - 0.72) / 0.28) : 1;
  const sideSlide = ease * (W * 0.56);
  ctx.save();
  ctx.globalAlpha = fadeOut;

  for (const side of [-1, 1] as const) {
    const sx = side === -1 ? -sideSlide : W * 0.5 + sideSlide;
    const g = ctx.createLinearGradient(sx, 0, sx + W * 0.5, H);
    g.addColorStop(0, pal.bgTop);
    g.addColorStop(1, pal.bgBot);
    ctx.fillStyle = g;
    ctx.fillRect(sx, 0, W * 0.5 + 2, H);
    ctx.strokeStyle = pal.goldMain;
    ctx.lineWidth = 3;
    ctx.strokeRect(sx + 14, 18, W * 0.5 - 28, H - 36);
  }

  // Golden Firework Starbursts
  for (const [fx, fy, rays] of [
    [W * 0.22, H * 0.2, 12],
    [W * 0.78, H * 0.22, 12],
  ] as const) {
    const burstR = 36 + ease * 62;
    for (let i = 0; i < rays; i++) {
      const a = (i * Math.PI * 2) / rays + ease * 0.35;
      ctx.strokeStyle = pal.goldBright;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(fx + Math.cos(a) * 12, fy + Math.sin(a) * 12);
      ctx.lineTo(fx + Math.cos(a) * burstR, fy + Math.sin(a) * burstR);
      ctx.stroke();
    }
  }

  drawSacredEmblemMedallion(ctx, W / 2, H * 0.37, 92, emblemId, emblemImg, pal, coupleMonogram, fontSerif);
  ctx.textAlign = 'center';
  ctx.fillStyle = monogramInk;
  ctx.font = `900 42px ${fontSerif}`;
  ctx.fillText(coupleMonogram, W / 2, H * 0.55);
  ctx.fillStyle = subDateInk;
  ctx.font = `800 20px ${fontSans}`;
  ctx.fillText(datePillText, W / 2, H * 0.6);

  // Moving Royal Baraat Parade Banner along bottom horizon
  const paradeX = W * 0.85 - ease * W * 0.7;
  ctx.font = `700 42px ${fontSans}`;
  ctx.fillText('🐘   🥁   🐎   🎺   🦚', paradeX, H * 0.77);

  ctx.restore();
}
