// ============================================================================
//  SCULPTED 3D ARCHITECTURAL SHRINE FALLBACK RENDERER (ZERO-404 OFFLINE)
//  • Used seamlessly for States/UTs without a static .jpg texture on disk yet
//  • Matches the exact #050A1B dark sapphire void, obsidian-gold lotus Padma
//    Peetha pedestal, golden halo, and warm inner diya glow of Srimandir.
// ============================================================================
import type { StateSacredShrineMeta } from './stateSacredShrines';

const cacheBySlug = new Map<string, string>();

function drawLotusPedestal(ctx: CanvasRenderingContext2D, cx: number, baseY: number, w: number, accentHex: string) {
  ctx.save();
  // Obsidian rim + golden plate
  const topGrad = ctx.createLinearGradient(cx - w / 2, baseY - 10, cx + w / 2, baseY - 10);
  topGrad.addColorStop(0, '#78350F');
  topGrad.addColorStop(0.5, '#FDE68A');
  topGrad.addColorStop(1, '#78350F');
  ctx.fillStyle = topGrad;
  ctx.beginPath();
  ctx.ellipse(cx, baseY, w / 2, 16, 0, 0, Math.PI * 2);
  ctx.fill();

  const innerGrad = ctx.createRadialGradient(cx, baseY - 2, 10, cx, baseY, w / 2);
  innerGrad.addColorStop(0, '#1e293b');
  innerGrad.addColorStop(1, '#090d16');
  ctx.fillStyle = innerGrad;
  ctx.beginPath();
  ctx.ellipse(cx, baseY - 2, w / 2 - 6, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  // Carved double lotus petals
  for (let row = 0; row < 2; row++) {
    const count = row === 0 ? 11 : 13;
    const ry = baseY + 12 + row * 15;
    const rowW = w * (row === 0 ? 0.94 : 0.88);
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1);
      const px = cx - rowW / 2 + t * rowW;
      const tilt = (t - 0.5) * 0.45;
      ctx.save();
      ctx.translate(px, ry);
      ctx.rotate(tilt);
      const pg = ctx.createLinearGradient(0, -10, 0, 12);
      pg.addColorStop(0, '#1e293b');
      pg.addColorStop(1, '#050814');
      ctx.fillStyle = pg;
      ctx.strokeStyle = accentHex;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.quadraticCurveTo(14, -2, 10, 10);
      ctx.quadraticCurveTo(0, 14, -10, 10);
      ctx.quadraticCurveTo(-14, -2, 0, -10);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }
  ctx.restore();
}

function drawSanctumDoorDiya(ctx: CanvasRenderingContext2D, cx: number, baseY: number, accentHex: string) {
  ctx.save();
  // Warm radial spill
  const doorGlow = ctx.createRadialGradient(cx, baseY - 24, 2, cx, baseY - 24, 58);
  doorGlow.addColorStop(0, 'rgba(254, 240, 138, 0.95)');
  doorGlow.addColorStop(0.35, 'rgba(245, 158, 11, 0.55)');
  doorGlow.addColorStop(1, 'rgba(245, 158, 11, 0)');
  ctx.fillStyle = doorGlow;
  ctx.beginPath();
  ctx.arc(cx, baseY - 24, 58, 0, Math.PI * 2);
  ctx.fill();

  // Sanctum niche
  ctx.fillStyle = '#291304';
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(cx - 22, baseY - 56, 44, 54, [8, 8, 0, 0]);
  ctx.fill();
  ctx.stroke();

  const innerFire = ctx.createLinearGradient(cx, baseY - 52, cx, baseY - 4);
  innerFire.addColorStop(0, '#9a3412');
  innerFire.addColorStop(0.5, '#f59e0b');
  innerFire.addColorStop(1, '#fef08a');
  ctx.fillStyle = innerFire;
  ctx.beginPath();
  ctx.roundRect(cx - 14, baseY - 48, 28, 44, [6, 6, 0, 0]);
  ctx.fill();

  // Central ghee diya flame
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(cx, baseY - 20, 4, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function renderProceduralShrineMedallionDataUrl(meta: StateSacredShrineMeta): string {
  if (typeof document === 'undefined') return '';
  const hit = cacheBySlug.get(meta.slug);
  if (hit) return hit;

  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (!ctx) return '';

  const cx = size / 2;
  const baseY = 408;

  // Deep cosmic sapphire backdrop (#050A1B)
  ctx.fillStyle = '#050A1B';
  ctx.fillRect(0, 0, size, size);

  // Celestial Halo behind temple
  const halo = ctx.createRadialGradient(cx, 224, 18, cx, 224, 178);
  halo.addColorStop(0, `rgba(${meta.haloRgb}, 0.58)`);
  halo.addColorStop(0.45, `rgba(${meta.haloRgb}, 0.16)`);
  halo.addColorStop(1, 'rgba(5, 10, 27, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, 224, 178, 0, Math.PI * 2);
  ctx.fill();

  // Golden brass shader gradient
  const stoneGold = ctx.createLinearGradient(cx - 120, 90, cx + 120, baseY);
  stoneGold.addColorStop(0, '#78350F');
  stoneGold.addColorStop(0.28, '#D97706');
  stoneGold.addColorStop(0.5, '#FDE68A');
  stoneGold.addColorStop(0.74, '#B45309');
  stoneGold.addColorStop(1, '#451A03');

  const darkBronze = ctx.createLinearGradient(cx - 90, 160, cx + 90, baseY);
  darkBronze.addColorStop(0, '#1e293b');
  darkBronze.addColorStop(0.5, '#78350F');
  darkBronze.addColorStop(1, '#0f172a');

  ctx.save();
  ctx.strokeStyle = meta.accentHex;
  ctx.lineWidth = 1.4;

  if (meta.archStyle === 'gopuram') {
    for (let tier = 0; tier < 6; tier++) {
      const tw = 200 - tier * 20;
      const th = 34 - tier * 1.5;
      const ty = baseY - 34 - tier * 33;
      ctx.fillStyle = tier % 2 === 0 ? stoneGold : darkBronze;
      ctx.beginPath();
      ctx.roundRect(cx - tw / 2, ty, tw, th, 4);
      ctx.fill();
      ctx.stroke();
    }
    // Vaulted barrel crown + 5 kalashas
    ctx.fillStyle = stoneGold;
    ctx.beginPath();
    ctx.ellipse(cx, baseY - 236, 52, 22, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    for (let k = -2; k <= 2; k++) {
      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      ctx.arc(cx + k * 17, baseY - 260, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (meta.archStyle === 'stupa') {
    // Tiered Himalayan monastery & golden Dharmachakra spire
    for (let tier = 0; tier < 4; tier++) {
      const tw = 220 - tier * 32;
      const th = 44 - tier * 3;
      const ty = baseY - 42 - tier * 42;
      ctx.fillStyle = tier % 2 === 0 ? '#e2e8f0' : '#991b1b';
      ctx.beginPath();
      ctx.roundRect(cx - tw / 2, ty, tw, th, 5);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = stoneGold;
    ctx.beginPath();
    ctx.moveTo(cx - 64, baseY - 208);
    ctx.lineTo(cx, baseY - 278);
    ctx.lineTo(cx + 64, baseY - 208);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#FEF08A';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, baseY - 292, 13, 0, Math.PI * 2);
    ctx.stroke();
  } else if (meta.archStyle === 'dome' || meta.archStyle === 'coastal') {
    // Mandapa base + graceful lotus dome + golden finial
    ctx.fillStyle = meta.archStyle === 'coastal' ? '#e2e8f0' : stoneGold;
    ctx.beginPath();
    ctx.roundRect(cx - 104, baseY - 122, 208, 122, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = stoneGold;
    ctx.beginPath();
    ctx.moveTo(cx - 72, baseY - 122);
    ctx.quadraticCurveTo(cx - 68, baseY - 224, cx, baseY - 252);
    ctx.quadraticCurveTo(cx + 68, baseY - 224, cx + 72, baseY - 122);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Side chhatri turrets
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.roundRect(cx + dir * 78 - 16, baseY - 166, 32, 44, 4);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx + dir * 78, baseY - 172, 16, Math.PI, Math.PI * 2);
      ctx.fill();
    }
    // Kalash needle
    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(cx - 2, baseY - 284, 4, 34);
    ctx.beginPath();
    ctx.arc(cx, baseY - 266, 7, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Nagara Shikhara & Jagamohana stepped roof
    ctx.fillStyle = stoneGold;
    ctx.beginPath();
    ctx.roundRect(cx - 98, baseY - 118, 196, 118, 6);
    ctx.fill();
    ctx.stroke();
    // Curved Rekha Shikhara
    ctx.beginPath();
    ctx.moveTo(cx - 72, baseY - 118);
    ctx.quadraticCurveTo(cx - 60, baseY - 228, cx - 24, baseY - 264);
    ctx.lineTo(cx + 24, baseY - 264);
    ctx.quadraticCurveTo(cx + 60, baseY - 228, cx + 72, baseY - 118);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Amalaka & Kalash
    ctx.fillStyle = '#F59E0B';
    ctx.beginPath();
    ctx.ellipse(cx, baseY - 270, 30, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(cx, baseY - 286, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(cx - 2, baseY - 314, 4, 24);
  }
  ctx.restore();

  drawSanctumDoorDiya(ctx, cx, baseY, meta.accentHex);
  drawLotusPedestal(ctx, cx, baseY, 276, meta.accentHex);

  // Subtle floating diya embers
  ctx.save();
  for (let i = 0; i < 14; i++) {
    const px = 76 + ((i * 89) % 360);
    const py = 190 + ((i * 53) % 210);
    ctx.fillStyle = `rgba(254, 240, 138, ${0.4 + (i % 3) * 0.2})`;
    ctx.beginPath();
    ctx.arc(px, py, 2 + (i % 2), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  try {
    const out = c.toDataURL('image/png');
    cacheBySlug.set(meta.slug, out);
    return out;
  } catch {
    return '';
  }
}
