// src/core/todo/vedicWatchLogos.ts
// 20 Luxury Haute-Horlogerie Vedic Watch Faces & Live Precision Chronometer Renderer
// 100% Real-Time Complication Engine (Real Date, Real Astronomical Moon Phase, Real Muhurta Arcs, Zero Fake Text)

import { DayPanchangaSummary, DayWindows, LiveAstroChronometry, timeStrToMinutes } from './todoPlanner';

export type WatchLogoCategory = 'sacred_symbol' | 'divine_weapon' | 'celestial_astro' | 'royal_regalia';

export type WatchCaseStyle =
  | 'gold_18k'
  | 'rose_gold'
  | 'platinum'
  | 'obsidian_gold'
  | 'bronze_antique'
  | 'sapphire_steel';

export type WatchDialPattern =
  | 'sunburst'
  | 'guilloche'
  | 'aventurine'
  | 'concentric'
  | 'rays'
  | 'lotus_wave';

export interface VedicWatchLogo {
  id: string;
  nameOr: string;
  nameHi: string;
  nameEn: string;
  category: WatchLogoCategory;
  categoryLabelOr: string;
  categoryLabelHi: string;
  categoryLabelEn: string;
  taglineOr: string;
  taglineHi: string;
  taglineEn: string;
  brandTop: string;
  brandSub: string;
  caseStyle: WatchCaseStyle;
  dialPattern: WatchDialPattern;
  dialInner: string;
  dialMid: string;
  dialOuter: string;
  primaryColor: string;
  glowColor: string;
  accentColor: string;
  handMetal: 'gold' | 'silver' | 'rose_gold';
  lumeColor: string;
  secondHandColor: string;
  badgeGradient: string;
  drawEmblem: (ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) => void;
}

export interface LuxuryWatchRenderOptions {
  now: Date;
  language: 'or' | 'hi' | 'en';
  smoothSweep?: boolean;
  windows?: DayWindows;
  panchanga?: DayPanchangaSummary;
  chronometry?: LiveAstroChronometry;
  /** Simplified compact mode for small gallery thumbnails */
  compact?: boolean;
}

// ── Trilingual Short Month Labels (100% Real Date Window — Never Hardcoded) ──
const MONTHS_SHORT: Record<'or' | 'hi' | 'en', string[]> = {
  or: ['ଜାନୁ', 'ଫେବୃ', 'ମାର୍ଚ୍ଚ', 'ଏପ୍ରି', 'ମେ', 'ଜୁନ୍', 'ଜୁଲା', 'ଅଗ', 'ସେପ୍ଟ', 'ଅକ୍ଟୋ', 'ନଭେ', 'ଡିସେ'],
  hi: ['जन', 'फर', 'मार्च', 'अप्रै', 'मई', 'जून', 'जुल', 'अग', 'सित', 'अक्टू', 'नव', 'दिस'],
  en: ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'],
};

const DIGITS_OR = ['୦', '୧', '୨', '୩', '୪', '୫', '୬', '୭', '୮', '୯'];
const DIGITS_HI = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];

function localizeDigits(str: string, lang: 'or' | 'hi' | 'en'): string {
  if (lang === 'en') return str;
  const map = lang === 'or' ? DIGITS_OR : DIGITS_HI;
  return str.replace(/[0-9]/g, d => map[Number(d)]);
}

// ── Case Metallic Gradients ──
const CASE_PALETTES: Record<
  WatchCaseStyle,
  { stops: [string, string, string, string, string]; crown: string; innerRim: string }
> = {
  gold_18k: {
    stops: ['#FFF4C2', '#E8B84B', '#9E6D17', '#F6D36B', '#6B4409'],
    crown: '#E5B54A',
    innerRim: '#FDE68A',
  },
  rose_gold: {
    stops: ['#FFE4D6', '#E59C7E', '#8E4B35', '#F2B9A1', '#5D2B1B'],
    crown: '#DF9476',
    innerRim: '#FBC7B2',
  },
  platinum: {
    stops: ['#FFFFFF', '#CBD5E1', '#64748B', '#E2E8F0', '#334155'],
    crown: '#CBD5E1',
    innerRim: '#E2E8F0',
  },
  obsidian_gold: {
    stops: ['#475569', '#1E293B', '#090D16', '#334155', '#020617'],
    crown: '#E5B54A',
    innerRim: '#F59E0B',
  },
  bronze_antique: {
    stops: ['#F6D0A0', '#C6843E', '#6B3E12', '#DDA059', '#3D2006'],
    crown: '#C98942',
    innerRim: '#F3C68F',
  },
  sapphire_steel: {
    stops: ['#E0F2FE', '#93C5FD', '#1E3A8A', '#BAE6FD', '#0F172A'],
    crown: '#93C5FD',
    innerRim: '#7DD3FC',
  },
};

// ── Procedural Sacred Emblems (Crisp Vector Horology Art) ──

function drawNilachakra(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  ctx.save();
  ctx.translate(cx, cy);
  // Subtle Astadhatu outer mandala halo
  ctx.strokeStyle = 'rgba(253, 224, 71, 0.25)';
  ctx.lineWidth = r * 0.025;
  ctx.setLineDash([r * 0.06, r * 0.05]);
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.96, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Double wheel rings
  ctx.strokeStyle = '#F59E0B';
  ctx.lineWidth = r * 0.065;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#FEF08A';
  ctx.lineWidth = r * 0.024;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.62, 0, Math.PI * 2);
  ctx.stroke();

  // 8 sacred sculpted spokes + outer spearheads
  for (let i = 0; i < 8; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 4);
    ctx.strokeStyle = '#FDE047';
    ctx.lineWidth = r * 0.042;
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.24);
    ctx.lineTo(0, -r * 0.72);
    ctx.stroke();

    // Diamond finial tip on rim
    ctx.fillStyle = i % 2 === 0 ? '#FEF08A' : '#F59E0B';
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.92);
    ctx.lineTo(r * 0.075, -r * 0.74);
    ctx.lineTo(0, -r * 0.68);
    ctx.lineTo(-r * 0.075, -r * 0.74);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Flowing crimson Patitapabana sacred banner at apex
  ctx.fillStyle = '#DC2626';
  ctx.strokeStyle = '#FCA5A5';
  ctx.lineWidth = r * 0.018;
  ctx.beginPath();
  ctx.moveTo(0, -r * 0.88);
  ctx.quadraticCurveTo(r * 0.22, -r * 1.04, r * 0.44, -r * 0.93);
  ctx.quadraticCurveTo(r * 0.26, -r * 0.81, r * 0.36, -r * 0.72);
  ctx.quadraticCurveTo(r * 0.16, -r * 0.78, 0, -r * 0.74);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Central celestial Neelam sapphire medallion
  const core = ctx.createRadialGradient(-r * 0.06, -r * 0.06, r * 0.03, 0, 0, r * 0.28);
  core.addColorStop(0, '#38BDF8');
  core.addColorStop(0.55, '#0369A1');
  core.addColorStop(1, '#082F49');
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.27, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#FDE047';
  ctx.lineWidth = r * 0.035;
  ctx.stroke();
  ctx.restore();
}

function drawSudarshana(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  ctx.save();
  ctx.translate(cx, cy);
  // 16 curved solar chakra blades
  for (let i = 0; i < 16; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 8);
    const bladeGrad = ctx.createLinearGradient(0, -r * 0.4, 0, -r * 0.95);
    bladeGrad.addColorStop(0, '#F59E0B');
    bladeGrad.addColorStop(0.6, '#FEF08A');
    bladeGrad.addColorStop(1, '#EF4444');
    ctx.fillStyle = bladeGrad;
    ctx.beginPath();
    ctx.moveTo(-r * 0.06, -r * 0.52);
    ctx.quadraticCurveTo(r * 0.14, -r * 0.72, r * 0.02, -r * 0.95);
    ctx.quadraticCurveTo(r * 0.02, -r * 0.74, r * 0.11, -r * 0.52);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  // Golden concentric rings
  ctx.strokeStyle = '#FDE047';
  ctx.lineWidth = r * 0.05;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.54, 0, Math.PI * 2);
  ctx.stroke();

  // Inner solar lotus core
  const core = ctx.createRadialGradient(0, 0, r * 0.04, 0, 0, r * 0.42);
  core.addColorStop(0, '#FEF08A');
  core.addColorStop(0.45, '#EA580C');
  core.addColorStop(1, '#7F1D1D');
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.42, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawTrishula(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  ctx.save();
  ctx.translate(cx, cy);
  // Crescent moon halo behind trident
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.35)';
  ctx.lineWidth = r * 0.025;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.85, 0, Math.PI * 2);
  ctx.stroke();

  // Central shaft
  const metal = ctx.createLinearGradient(-r * 0.1, -r, r * 0.1, r);
  metal.addColorStop(0, '#F8FAFC');
  metal.addColorStop(0.45, '#F59E0B');
  metal.addColorStop(1, '#94A3B8');
  ctx.strokeStyle = metal;
  ctx.fillStyle = metal;
  ctx.lineWidth = r * 0.055;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, r * 0.78);
  ctx.lineTo(0, -r * 0.72);
  ctx.stroke();

  // Center spearhead
  ctx.beginPath();
  ctx.moveTo(0, -r * 0.94);
  ctx.lineTo(r * 0.11, -r * 0.58);
  ctx.lineTo(0, -r * 0.65);
  ctx.lineTo(-r * 0.11, -r * 0.58);
  ctx.closePath();
  ctx.fill();

  // Sweeping left & right curved prongs
  ctx.lineWidth = r * 0.05;
  ctx.beginPath();
  ctx.moveTo(-r * 0.42, -r * 0.66);
  ctx.bezierCurveTo(-r * 0.48, -r * 0.12, -r * 0.24, -r * 0.14, 0, -r * 0.22);
  ctx.bezierCurveTo(r * 0.24, -r * 0.14, r * 0.48, -r * 0.12, r * 0.42, -r * 0.66);
  ctx.stroke();

  // Side prong tips
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(s * r * 0.42, -r * 0.78);
    ctx.lineTo(s * r * 0.5, -r * 0.56);
    ctx.lineTo(s * r * 0.34, -r * 0.58);
    ctx.closePath();
    ctx.fill();
  }

  // Damaru hourglass waist
  ctx.fillStyle = '#B45309';
  ctx.strokeStyle = '#FEF08A';
  ctx.lineWidth = r * 0.025;
  ctx.beginPath();
  ctx.moveTo(-r * 0.22, r * 0.1);
  ctx.lineTo(r * 0.22, r * 0.34);
  ctx.lineTo(r * 0.22, r * 0.1);
  ctx.lineTo(-r * 0.22, r * 0.34);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Subtle silver Tripundra horizontal ash lines below center
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.55)';
  ctx.lineWidth = r * 0.024;
  for (const dy of [-0.05, 0.01, 0.07]) {
    ctx.beginPath();
    ctx.moveTo(-r * 0.16, r * dy);
    ctx.lineTo(r * 0.16, r * dy);
    ctx.stroke();
  }
  ctx.restore();
}

function drawOmRoyal(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  ctx.save();
  ctx.translate(cx, cy);
  // 12 delicate lotus petals framing sacred Om
  for (let i = 0; i < 12; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 6);
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.42)';
    ctx.fillStyle = 'rgba(245, 158, 11, 0.12)';
    ctx.lineWidth = r * 0.02;
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.46);
    ctx.quadraticCurveTo(r * 0.15, -r * 0.7, 0, -r * 0.92);
    ctx.quadraticCurveTo(-r * 0.15, -r * 0.7, 0, -r * 0.46);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  // Golden circle medallion
  ctx.strokeStyle = '#F59E0B';
  ctx.lineWidth = r * 0.035;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.52, 0, Math.PI * 2);
  ctx.stroke();

  // Sculpted 24K Gold Pranava Om glyph
  const g = ctx.createLinearGradient(-r * 0.3, -r * 0.3, r * 0.3, r * 0.3);
  g.addColorStop(0, '#FEF9C3');
  g.addColorStop(0.5, '#F59E0B');
  g.addColorStop(1, '#FDE047');
  ctx.fillStyle = g;
  ctx.font = `700 ${Math.round(r * 0.85)}px "Noto Serif Devanagari", Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(245, 158, 11, 0.45)';
  ctx.shadowBlur = r * 0.16;
  ctx.fillText('ॐ', 0, r * 0.04);
  ctx.restore();
}

function drawKonarkWheel(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  ctx.save();
  ctx.translate(cx, cy);
  // Outer stone-carved rim with beaded texture
  ctx.strokeStyle = '#D97706';
  ctx.lineWidth = r * 0.09;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.82, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#FDE68A';
  ctx.lineWidth = r * 0.022;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.87, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.75, 0, Math.PI * 2);
  ctx.stroke();

  // 8 wide carved Konark major spokes + 8 thin minor spokes
  for (let i = 0; i < 8; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 4);
    ctx.fillStyle = 'rgba(245, 158, 11, 0.85)';
    ctx.strokeStyle = '#FEF08A';
    ctx.lineWidth = r * 0.015;
    ctx.beginPath();
    ctx.moveTo(-r * 0.055, -r * 0.25);
    ctx.lineTo(-r * 0.085, -r * 0.52);
    ctx.lineTo(0, -r * 0.75);
    ctx.lineTo(r * 0.085, -r * 0.52);
    ctx.lineTo(r * 0.055, -r * 0.25);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Minor spoke at +22.5 deg
    ctx.rotate(Math.PI / 8);
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.55)';
    ctx.lineWidth = r * 0.024;
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.25);
    ctx.lineTo(0, -r * 0.75);
    ctx.stroke();
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(0, -r * 0.52, r * 0.04, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Carved Konark hub medallion
  const hub = ctx.createRadialGradient(0, 0, r * 0.02, 0, 0, r * 0.26);
  hub.addColorStop(0, '#FEF08A');
  hub.addColorStop(0.55, '#B45309');
  hub.addColorStop(1, '#451A03');
  ctx.fillStyle = hub;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.26, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#FDE68A';
  ctx.lineWidth = r * 0.03;
  ctx.stroke();
  ctx.restore();
}

function drawChandraSoma(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  ctx.save();
  ctx.translate(cx, cy);
  // Fine silver celestial rings
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.28)';
  ctx.lineWidth = r * 0.02;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.85, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.6, 0, Math.PI * 2);
  ctx.stroke();

  // Luminous crescent moon
  ctx.save();
  ctx.shadowColor = 'rgba(186, 230, 253, 0.55)';
  ctx.shadowBlur = r * 0.22;
  const moonGrad = ctx.createLinearGradient(-r * 0.4, -r * 0.5, r * 0.4, r * 0.5);
  moonGrad.addColorStop(0, '#FFFFFF');
  moonGrad.addColorStop(0.5, '#BAE6FD');
  moonGrad.addColorStop(1, '#60A5FA');
  ctx.fillStyle = moonGrad;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.5, 0.35 * Math.PI, 1.65 * Math.PI, false);
  ctx.arc(r * 0.24, -r * 0.04, r * 0.42, 1.55 * Math.PI, 0.45 * Math.PI, true);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Dhruva North Star 4-point sparkle
  const sx = r * 0.28;
  const sy = -r * 0.22;
  ctx.fillStyle = '#F8FAFC';
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const rad = i % 2 === 0 ? r * 0.16 : r * 0.045;
    const ang = (i * Math.PI) / 4;
    if (i === 0) ctx.moveTo(sx + Math.cos(ang) * rad, sy + Math.sin(ang) * rad);
    else ctx.lineTo(sx + Math.cos(ang) * rad, sy + Math.sin(ang) * rad);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawMayuraFeather(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  ctx.save();
  ctx.translate(cx, cy);
  // Radial iridescent peacock plume barbs
  for (let i = -14; i <= 14; i++) {
    const a = -Math.PI / 2 + i * 0.095;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(16, 185, 129, 0.55)' : 'rgba(250, 204, 21, 0.42)';
    ctx.lineWidth = r * 0.018;
    ctx.beginPath();
    ctx.moveTo(0, r * 0.72);
    ctx.quadraticCurveTo(Math.cos(a) * r * 0.45, Math.sin(a) * r * 0.35, Math.cos(a) * r * 0.88, Math.sin(a) * r * 0.86);
    ctx.stroke();
  }
  // Layered Peacock Eye (Ocellus)
  const layers: Array<[number, number, string]> = [
    [0.36, 0.46, '#D97706'],
    [0.29, 0.38, '#10B981'],
    [0.21, 0.28, '#0284C7'],
    [0.12, 0.17, '#1E1B4B'],
  ];
  for (const [rx, ry, col] of layers) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.14, r * rx, r * ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Golden quill shaft
  ctx.strokeStyle = '#FDE047';
  ctx.lineWidth = r * 0.036;
  ctx.beginPath();
  ctx.moveTo(0, r * 0.82);
  ctx.lineTo(0, r * 0.02);
  ctx.stroke();
  ctx.restore();
}

function drawShankhaConch(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  ctx.save();
  ctx.translate(cx, cy);
  // Concentric acoustic Nada ripples
  for (const mult of [0.88, 0.72]) {
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.25)';
    ctx.lineWidth = r * 0.018;
    ctx.beginPath();
    ctx.arc(0, 0, r * mult, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Sacred golden logarithmic spiral Shankha
  const grad = ctx.createLinearGradient(-r * 0.5, -r * 0.6, r * 0.5, r * 0.6);
  grad.addColorStop(0, '#FFFBEB');
  grad.addColorStop(0.5, '#FDE68A');
  grad.addColorStop(1, '#D97706');
  ctx.strokeStyle = grad;
  ctx.lineWidth = r * 0.055;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let t = 0; t <= Math.PI * 4.2; t += 0.12) {
    const rad = r * 0.045 * Math.exp(0.215 * t);
    const x = Math.cos(t - 1.2) * rad;
    const y = Math.sin(t - 1.2) * rad - r * 0.04;
    if (t === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  // Golden spire tip
  ctx.fillStyle = '#FEF08A';
  ctx.beginPath();
  ctx.moveTo(0, -r * 0.84);
  ctx.lineTo(r * 0.12, -r * 0.52);
  ctx.lineTo(-r * 0.12, -r * 0.52);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawKaustubhaGem(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  ctx.save();
  ctx.translate(cx, cy);
  const drawPoly = (rad: number, rot: number) => {
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = rot + (i * Math.PI) / 4;
      const x = Math.cos(a) * rad;
      const y = Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
  };

  // Outer faceted gemstone crown
  const gemGrad = ctx.createRadialGradient(-r * 0.18, -r * 0.18, r * 0.05, 0, 0, r * 0.8);
  gemGrad.addColorStop(0, '#FDA4AF');
  gemGrad.addColorStop(0.35, '#E11D48');
  gemGrad.addColorStop(0.75, '#881337');
  gemGrad.addColorStop(1, '#3B0764');
  drawPoly(r * 0.78, Math.PI / 8);
  ctx.fillStyle = gemGrad;
  ctx.fill();
  ctx.strokeStyle = '#FDE68A';
  ctx.lineWidth = r * 0.035;
  ctx.stroke();

  // Facet cut lines connecting outer to table
  ctx.strokeStyle = 'rgba(254, 240, 138, 0.45)';
  ctx.lineWidth = r * 0.018;
  for (let i = 0; i < 8; i++) {
    const a = Math.PI / 8 + (i * Math.PI) / 4;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r * 0.44, Math.sin(a) * r * 0.44);
    ctx.lineTo(Math.cos(a) * r * 0.78, Math.sin(a) * r * 0.78);
    ctx.stroke();
  }

  // Inner brilliant table
  drawPoly(r * 0.44, Math.PI / 8);
  ctx.fillStyle = 'rgba(255, 228, 230, 0.22)';
  ctx.fill();
  ctx.strokeStyle = '#FEF08A';
  ctx.lineWidth = r * 0.025;
  ctx.stroke();
  ctx.restore();
}

function drawGajapatiRoyal(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  ctx.save();
  ctx.translate(cx, cy);
  // Royal Kalinga heraldic shield
  ctx.strokeStyle = '#F59E0B';
  ctx.fillStyle = 'rgba(127, 29, 29, 0.55)';
  ctx.lineWidth = r * 0.04;
  ctx.beginPath();
  ctx.moveTo(0, -r * 0.78);
  ctx.lineTo(r * 0.62, -r * 0.52);
  ctx.lineTo(r * 0.52, r * 0.22);
  ctx.quadraticCurveTo(0, r * 0.82, 0, r * 0.86);
  ctx.quadraticCurveTo(0, r * 0.82, -r * 0.52, r * 0.22);
  ctx.lineTo(-r * 0.62, -r * 0.52);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Sovereign 5-spire golden crown
  ctx.fillStyle = '#FDE047';
  ctx.beginPath();
  ctx.moveTo(-r * 0.36, -r * 0.08);
  ctx.lineTo(-r * 0.42, -r * 0.42);
  ctx.lineTo(-r * 0.18, -r * 0.24);
  ctx.lineTo(0, -r * 0.52);
  ctx.lineTo(r * 0.18, -r * 0.24);
  ctx.lineTo(r * 0.42, -r * 0.42);
  ctx.lineTo(r * 0.36, -r * 0.08);
  ctx.closePath();
  ctx.fill();

  // Royal crossed scimitars / lotus base beneath crown
  ctx.strokeStyle = '#FEF08A';
  ctx.lineWidth = r * 0.032;
  ctx.beginPath();
  ctx.moveTo(-r * 0.32, r * 0.42);
  ctx.lineTo(r * 0.32, r * 0.08);
  ctx.moveTo(r * 0.32, r * 0.42);
  ctx.lineTo(-r * 0.32, r * 0.08);
  ctx.stroke();
  ctx.restore();
}

function drawGarudaWings(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  ctx.save();
  ctx.translate(cx, cy);
  for (const s of [-1, 1]) {
    for (let f = 0; f < 5; f++) {
      const yOff = -r * 0.32 + f * r * 0.15;
      const span = r * (0.9 - f * 0.11);
      ctx.fillStyle = f % 2 === 0 ? 'rgba(250, 204, 21, 0.78)' : 'rgba(56, 189, 248, 0.6)';
      ctx.beginPath();
      ctx.moveTo(s * r * 0.12, yOff + r * 0.08);
      ctx.quadraticCurveTo(s * span * 0.65, yOff - r * 0.16, s * span, yOff - r * 0.05);
      ctx.quadraticCurveTo(s * span * 0.55, yOff + r * 0.12, s * r * 0.12, yOff + r * 0.15);
      ctx.closePath();
      ctx.fill();
    }
  }
  // Solar core shield
  ctx.fillStyle = '#0F172A';
  ctx.strokeStyle = '#FDE047';
  ctx.lineWidth = r * 0.04;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.24, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawGandivaBow(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  ctx.save();
  ctx.translate(cx, cy);
  // Taut bowstring
  ctx.strokeStyle = 'rgba(254, 240, 138, 0.65)';
  ctx.lineWidth = r * 0.02;
  ctx.beginPath();
  ctx.moveTo(-r * 0.42, -r * 0.72);
  ctx.lineTo(-r * 0.42, r * 0.72);
  ctx.stroke();

  // Sculpted double-recurved golden bow
  ctx.strokeStyle = '#F59E0B';
  ctx.lineWidth = r * 0.068;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-r * 0.42, -r * 0.72);
  ctx.bezierCurveTo(r * 0.18, -r * 0.68, r * 0.42, -r * 0.28, r * 0.14, 0);
  ctx.bezierCurveTo(r * 0.42, r * 0.28, r * 0.18, r * 0.68, -r * 0.42, r * 0.72);
  ctx.stroke();

  // Golden arrow poised horizontally
  ctx.strokeStyle = '#FEF08A';
  ctx.lineWidth = r * 0.036;
  ctx.beginPath();
  ctx.moveTo(-r * 0.58, 0);
  ctx.lineTo(r * 0.78, 0);
  ctx.stroke();
  ctx.fillStyle = '#FEF08A';
  ctx.beginPath();
  ctx.moveTo(r * 0.9, 0);
  ctx.lineTo(r * 0.64, -r * 0.11);
  ctx.lineTo(r * 0.7, 0);
  ctx.lineTo(r * 0.64, r * 0.11);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawAkhandaJyoti(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  ctx.save();
  ctx.translate(cx, cy);
  // Radiant sanctum halo
  const halo = ctx.createRadialGradient(0, -r * 0.15, r * 0.04, 0, -r * 0.15, r * 0.78);
  halo.addColorStop(0, 'rgba(254, 240, 138, 0.55)');
  halo.addColorStop(0.5, 'rgba(245, 158, 11, 0.18)');
  halo.addColorStop(1, 'rgba(245, 158, 11, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, -r * 0.15, r * 0.78, 0, Math.PI * 2);
  ctx.fill();

  // Outer golden flame
  const flame = ctx.createLinearGradient(0, -r * 0.75, 0, r * 0.22);
  flame.addColorStop(0, '#FEF9C3');
  flame.addColorStop(0.45, '#F59E0B');
  flame.addColorStop(1, '#EA580C');
  ctx.fillStyle = flame;
  ctx.beginPath();
  ctx.moveTo(0, -r * 0.76);
  ctx.bezierCurveTo(r * 0.34, -r * 0.32, r * 0.28, r * 0.16, 0, r * 0.22);
  ctx.bezierCurveTo(-r * 0.28, r * 0.16, -r * 0.34, -r * 0.32, 0, -r * 0.76);
  ctx.closePath();
  ctx.fill();

  // Inner bright white-gold core flame
  ctx.fillStyle = '#FEF9C3';
  ctx.beginPath();
  ctx.moveTo(0, -r * 0.44);
  ctx.bezierCurveTo(r * 0.14, -r * 0.18, r * 0.12, r * 0.1, 0, r * 0.16);
  ctx.bezierCurveTo(-r * 0.12, r * 0.1, -r * 0.14, -r * 0.18, 0, -r * 0.44);
  ctx.closePath();
  ctx.fill();

  // Brass Temple Diya Vessel
  ctx.fillStyle = '#D97706';
  ctx.strokeStyle = '#FDE68A';
  ctx.lineWidth = r * 0.03;
  ctx.beginPath();
  ctx.moveTo(-r * 0.56, r * 0.28);
  ctx.quadraticCurveTo(0, r * 0.42, r * 0.56, r * 0.28);
  ctx.quadraticCurveTo(r * 0.34, r * 0.68, 0, r * 0.68);
  ctx.quadraticCurveTo(-r * 0.34, r * 0.68, -r * 0.56, r * 0.28);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawSahasraraLotus(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  ctx.save();
  ctx.translate(cx, cy);
  // Outer 16 rose-gold petals
  for (let i = 0; i < 16; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 8);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(244, 114, 182, 0.22)' : 'rgba(251, 191, 36, 0.18)';
    ctx.strokeStyle = 'rgba(251, 207, 232, 0.65)';
    ctx.lineWidth = r * 0.018;
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.25);
    ctx.quadraticCurveTo(r * 0.16, -r * 0.6, 0, -r * 0.88);
    ctx.quadraticCurveTo(-r * 0.16, -r * 0.6, 0, -r * 0.25);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  // Inner 8 gold petals
  for (let i = 0; i < 8; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 4 + Math.PI / 8);
    ctx.fillStyle = 'rgba(253, 224, 71, 0.28)';
    ctx.strokeStyle = '#FBCFE8';
    ctx.lineWidth = r * 0.02;
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.14);
    ctx.quadraticCurveTo(r * 0.14, -r * 0.38, 0, -r * 0.56);
    ctx.quadraticCurveTo(-r * 0.14, -r * 0.38, 0, -r * 0.14);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  ctx.fillStyle = '#FDF2F8';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.14, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawKalachakraAstrolabe(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  ctx.save();
  ctx.translate(cx, cy);
  // Concentric brass ecliptic rings (authentic Vedic Astrolabe — NO N/E/S/W!)
  ctx.strokeStyle = 'rgba(245, 158, 11, 0.58)';
  ctx.lineWidth = r * 0.024;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.86, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.64, 0, Math.PI * 2);
  ctx.stroke();

  // Off-center ecliptic zodiac orbit ring
  ctx.strokeStyle = '#FDE047';
  ctx.lineWidth = r * 0.032;
  ctx.beginPath();
  ctx.arc(0, -r * 0.12, r * 0.58, 0, Math.PI * 2);
  ctx.stroke();

  // 12 Rashi sector ticks between 0.64R and 0.86R
  ctx.strokeStyle = 'rgba(253, 224, 71, 0.5)';
  ctx.lineWidth = r * 0.018;
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r * 0.64, Math.sin(a) * r * 0.64);
    ctx.lineTo(Math.cos(a) * r * 0.86, Math.sin(a) * r * 0.86);
    ctx.stroke();
  }

  // Ornate astrolabe rete alidade arms
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.7)';
  ctx.lineWidth = r * 0.022;
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 0.72, r * 0.28, Math.PI / 6, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 0.72, r * 0.28, -Math.PI / 6, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawNakshatraVault(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  ctx.save();
  ctx.translate(cx, cy);
  // 27 Nakshatra stellar nodes around outer ring
  ctx.strokeStyle = 'rgba(125, 211, 252, 0.28)';
  ctx.lineWidth = r * 0.016;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.82, 0, Math.PI * 2);
  ctx.stroke();

  for (let i = 0; i < 27; i++) {
    const a = (i * Math.PI * 2) / 27 - Math.PI / 2;
    const x = Math.cos(a) * r * 0.82;
    const y = Math.sin(a) * r * 0.82;
    ctx.fillStyle = i % 3 === 0 ? '#FDE047' : '#7DD3FC';
    ctx.beginPath();
    ctx.arc(x, y, i % 3 === 0 ? r * 0.032 : r * 0.02, 0, Math.PI * 2);
    ctx.fill();
  }

  // Saptarishi (7-star) delicate constellation lines inside
  const pts: Array<[number, number]> = [
    [-0.5, -0.22],
    [-0.25, -0.32],
    [-0.02, -0.18],
    [0.18, -0.05],
    [0.44, -0.14],
    [0.48, 0.16],
    [0.18, 0.24],
  ];
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.45)';
  ctx.lineWidth = r * 0.018;
  ctx.beginPath();
  pts.forEach(([px, py], i) => {
    if (i === 0) ctx.moveTo(px * r, py * r);
    else ctx.lineTo(px * r, py * r);
  });
  ctx.stroke();
  pts.forEach(([px, py]) => {
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(px * r, py * r, r * 0.034, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();
}

function drawVajra(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-Math.PI / 4);
  const vGrad = ctx.createLinearGradient(-r * 0.8, 0, r * 0.8, 0);
  vGrad.addColorStop(0, '#E0F2FE');
  vGrad.addColorStop(0.5, '#FDE047');
  vGrad.addColorStop(1, '#38BDF8');
  ctx.strokeStyle = vGrad;
  ctx.fillStyle = vGrad;
  ctx.lineWidth = r * 0.042;
  ctx.beginPath();
  ctx.moveTo(-r * 0.82, 0);
  ctx.lineTo(r * 0.82, 0);
  ctx.stroke();

  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(s * r * 0.16, 0);
    ctx.bezierCurveTo(s * r * 0.32, -r * 0.34, s * r * 0.68, -r * 0.26, s * r * 0.84, 0);
    ctx.bezierCurveTo(s * r * 0.68, r * 0.26, s * r * 0.32, r * 0.34, s * r * 0.16, 0);
    ctx.stroke();
  }
  ctx.fillStyle = '#0C4A6E';
  ctx.strokeStyle = '#FDE047';
  ctx.lineWidth = r * 0.035;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.18, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawSuryaKavach(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  ctx.save();
  ctx.translate(cx, cy);
  // Sacred Sri-Yantra inspired interlocking solar star-octagram
  ctx.strokeStyle = '#F59E0B';
  ctx.lineWidth = r * 0.032;
  for (const rot of [0, Math.PI / 4]) {
    ctx.save();
    ctx.rotate(rot);
    ctx.strokeRect(-r * 0.56, -r * 0.56, r * 1.12, r * 1.12);
    ctx.restore();
  }
  // Upward & downward interlocking Shakti-Shiva triangles
  ctx.strokeStyle = '#FEF08A';
  ctx.lineWidth = r * 0.025;
  for (const flip of [1, -1]) {
    ctx.beginPath();
    ctx.moveTo(0, -flip * r * 0.64);
    ctx.lineTo(r * 0.55, flip * r * 0.32);
    ctx.lineTo(-r * 0.55, flip * r * 0.32);
    ctx.closePath();
    ctx.stroke();
  }
  ctx.fillStyle = '#FDE047';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawNavagrahaOrrery(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  ctx.save();
  ctx.translate(cx, cy);
  const planets: Array<[number, number, string, number]> = [
    [0.24, 0.3, '#E2E8F0', 0.04], // Chandra
    [0.34, 1.8, '#EF4444', 0.042], // Mangal
    [0.44, 3.1, '#10B981', 0.038], // Budha
    [0.54, 4.4, '#FDE047', 0.052], // Guru
    [0.64, 5.4, '#F9A8D4', 0.045], // Shukra
    [0.74, 0.9, '#60A5FA', 0.048], // Shani
    [0.84, 2.4, '#94A3B8', 0.036], // Rahu
    [0.84, 5.54, '#FB923C', 0.036], // Ketu
  ];
  for (const [rad, ang, col, sz] of planets) {
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.22)';
    ctx.lineWidth = r * 0.012;
    ctx.beginPath();
    ctx.arc(0, 0, r * rad, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(Math.cos(ang) * r * rad, Math.sin(ang) * r * rad, r * sz, 0, Math.PI * 2);
    ctx.fill();
  }
  // Golden Surya center
  const sun = ctx.createRadialGradient(0, 0, r * 0.02, 0, 0, r * 0.15);
  sun.addColorStop(0, '#FEF9C3');
  sun.addColorStop(0.6, '#F59E0B');
  sun.addColorStop(1, '#B45309');
  ctx.fillStyle = sun;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.14, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSimhadwara(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  ctx.save();
  ctx.translate(cx, cy);
  // Kalinga Rekha Deula curved spire silhouette (Srimandir)
  const spireGrad = ctx.createLinearGradient(0, -r * 0.85, 0, r * 0.7);
  spireGrad.addColorStop(0, '#FEF08A');
  spireGrad.addColorStop(0.55, '#D97706');
  spireGrad.addColorStop(1, '#78350F');
  ctx.fillStyle = spireGrad;
  ctx.strokeStyle = '#FDE68A';
  ctx.lineWidth = r * 0.024;
  ctx.beginPath();
  ctx.moveTo(-r * 0.44, r * 0.62);
  ctx.quadraticCurveTo(-r * 0.42, -r * 0.25, -r * 0.12, -r * 0.68);
  ctx.lineTo(r * 0.12, -r * 0.68);
  ctx.quadraticCurveTo(r * 0.42, -r * 0.25, r * 0.44, r * 0.62);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Horizontal Bhumi temple ribs
  ctx.strokeStyle = 'rgba(69, 26, 3, 0.55)';
  ctx.lineWidth = r * 0.018;
  for (const yy of [-0.42, -0.22, -0.02, 0.18]) {
    const hw = r * (0.22 + (yy + 0.5) * 0.28);
    ctx.beginPath();
    ctx.moveTo(-hw, r * yy);
    ctx.lineTo(hw, r * yy);
    ctx.stroke();
  }

  // Amalaka & Kalasha crown
  ctx.fillStyle = '#FEF08A';
  ctx.beginPath();
  ctx.ellipse(0, -r * 0.72, r * 0.14, r * 0.055, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, -r * 0.83, r * 0.055, 0, Math.PI * 2);
  ctx.fill();

  // Sanctum archway portal
  ctx.fillStyle = '#0F172A';
  ctx.strokeStyle = '#FDE047';
  ctx.lineWidth = r * 0.025;
  ctx.beginPath();
  ctx.moveTo(-r * 0.2, r * 0.62);
  ctx.lineTo(-r * 0.2, r * 0.22);
  ctx.quadraticCurveTo(0, r * 0.05, r * 0.2, r * 0.22);
  ctx.lineTo(r * 0.2, r * 0.62);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

// ── 20 World-Class Luxury Vedic Watch Wallpapers ──
export const VEDIC_WATCH_LOGOS: VedicWatchLogo[] = [
  {
    id: 'nilachakra',
    nameOr: 'ଜଗନ୍ନାଥ ନୀଳଚକ୍ର ରୟାଲ୍',
    nameHi: 'जगन्नाथ नीलचक्र रॉयल',
    nameEn: 'Nilachakra Imperial Navy',
    category: 'sacred_symbol',
    categoryLabelOr: 'ପବିତ୍ର ପ୍ରତୀକ',
    categoryLabelHi: 'पवित्र प्रतीक',
    categoryLabelEn: 'Sacred Symbol',
    taglineOr: 'ଶ୍ରୀମନ୍ଦିର ଅଷ୍ଟଧାତୁ ନୀଳଚକ୍ର, ପତିତପାବନ ବାନା ଓ ୧୮କେ ସୁବର୍ଣ୍ଣ ବେଜେଲ୍',
    taglineHi: 'श्रीक्षेत्र जगन्नाथ मंदिर का पावन नीलचक्र व १८के स्वर्ण बेज़ेल',
    taglineEn: 'Sacred 8-spoke Nilachakra enamel dial with Patitapabana banner & 18K gold case',
    brandTop: 'ŚRĪ JAGANNĀTHA',
    brandSub: 'NĪLACHAKRA',
    caseStyle: 'gold_18k',
    dialPattern: 'sunburst',
    dialInner: '#173A73',
    dialMid: '#0A1C3E',
    dialOuter: '#030A1A',
    primaryColor: '#F59E0B',
    glowColor: '#0284C7',
    accentColor: '#FDE047',
    handMetal: 'gold',
    lumeColor: '#E0F2FE',
    secondHandColor: '#EF4444',
    badgeGradient: 'from-amber-500 via-sky-500 to-blue-700',
    drawEmblem: drawNilachakra,
  },
  {
    id: 'sudarshana',
    nameOr: 'ସୁଦର୍ଶନ ସୌର ଚକ୍ର',
    nameHi: 'सुदर्शन सौर चक्र',
    nameEn: 'Sudarshana Solar Corona',
    category: 'divine_weapon',
    categoryLabelOr: 'ଦିବ୍ୟ ଆୟୁଧ',
    categoryLabelHi: 'दिव्य आयुध',
    categoryLabelEn: 'Divine Weapon',
    taglineOr: 'ଭଗବାନ ବିଷ୍ଣୁଙ୍କ ୧୬-ଅର ବିଶିଷ୍ଟ ସୁବର୍ଣ୍ଣ ସୁଦର୍ଶନ ଚକ୍ର ଓ ରକ୍ତବର୍ଣ୍ଣ ଡାଏଲ୍',
    taglineHi: 'भगवान विष्णु का प्रज्वलित १६-अरीय सुदर्शन चक्र व रोज़ गोल्ड डायल',
    taglineEn: '16-blade golden solar chakra over crimson sunburst enamel',
    brandTop: 'SUDARSHANA',
    brandSub: 'SOLAR CHRONO',
    caseStyle: 'rose_gold',
    dialPattern: 'rays',
    dialInner: '#6D1419',
    dialMid: '#37080B',
    dialOuter: '#140304',
    primaryColor: '#EF4444',
    glowColor: '#F59E0B',
    accentColor: '#FDE047',
    handMetal: 'gold',
    lumeColor: '#FEF9C3',
    secondHandColor: '#FDE047',
    badgeGradient: 'from-amber-600 via-orange-500 to-red-700',
    drawEmblem: drawSudarshana,
  },
  {
    id: 'trishula',
    nameOr: 'ମହାକାଳ ତ୍ରିଶୂଳ ଓବ୍ସିଡିଆନ୍',
    nameHi: 'महाकाल त्रिशूल ओब्सीडियन',
    nameEn: 'Mahakala Trishula Obsidian',
    category: 'divine_weapon',
    categoryLabelOr: 'ଦିବ୍ୟ ଆୟୁଧ',
    categoryLabelHi: 'दिव्य आयुध',
    categoryLabelEn: 'Divine Weapon',
    taglineOr: 'ଭଗବାନ ଶିବଙ୍କ ପବିତ୍ର ତ୍ରିଶୂଳ, ଡମରୁ, ତ୍ରିପୁଣ୍ଡ୍ର ଓ ପ୍ଲାଟିନମ୍ ଫିନିଶ୍',
    taglineHi: 'भगवान शिव का पावन त्रिशूल, डमरू व प्लैटिनम ओब्सीडियन डायल',
    taglineEn: 'Sculpted silver-gold Trident & Damaru set on obsidian guilloché',
    brandTop: 'MAHĀKĀLA',
    brandSub: 'KĀŚĪ EDITION',
    caseStyle: 'platinum',
    dialPattern: 'guilloche',
    dialInner: '#1E293B',
    dialMid: '#0F172A',
    dialOuter: '#030712',
    primaryColor: '#94A3B8',
    glowColor: '#38BDF8',
    accentColor: '#FDE047',
    handMetal: 'silver',
    lumeColor: '#BAE6FD',
    secondHandColor: '#38BDF8',
    badgeGradient: 'from-slate-500 via-sky-500 to-indigo-700',
    drawEmblem: drawTrishula,
  },
  {
    id: 'om_royal',
    nameOr: 'ପ୍ରଣବ ଓଁ ସୁବର୍ଣ୍ଣ ରୟାଲ୍',
    nameHi: 'प्रणव ॐ स्वर्ण रॉयल',
    nameEn: 'Pranava Om Imperial 24K',
    category: 'sacred_symbol',
    categoryLabelOr: 'ପବିତ୍ର ପ୍ରତୀକ',
    categoryLabelHi: 'पवित्र प्रतीक',
    categoryLabelEn: 'Sacred Symbol',
    taglineOr: '୨୪କେ ସୁବର୍ଣ୍ଣ ପ୍ରଣବ ଓଁ, ଦ୍ୱାଦଶ ଦଳ ପଦ୍ମ ଓ ରାଜକୀୟ କୃଷ୍ଣ ଏନାମେଲ୍',
    taglineHi: '२४के स्वर्ण प्रणव ॐ, द्वादश दल कमल व राजसी एनामेल डायल',
    taglineEn: '24K gold Pranava Om framed by a 12-petal sacred lotus ring',
    brandTop: 'PRANAVA OM',
    brandSub: '24K CHRONO',
    caseStyle: 'gold_18k',
    dialPattern: 'concentric',
    dialInner: '#2B1F0B',
    dialMid: '#140E05',
    dialOuter: '#070502',
    primaryColor: '#F59E0B',
    glowColor: '#FDE047',
    accentColor: '#FEF08A',
    handMetal: 'gold',
    lumeColor: '#FEF9C3',
    secondHandColor: '#F59E0B',
    badgeGradient: 'from-yellow-400 via-amber-500 to-yellow-700',
    drawEmblem: drawOmRoyal,
  },
  {
    id: 'surya_disc',
    nameOr: 'କୋଣାର୍କ ସୂର୍ଯ୍ୟ ରଥଚକ୍ର',
    nameHi: 'कोणार्क सूर्य रथचक्र',
    nameEn: 'Konark Surya Chariot',
    category: 'celestial_astro',
    categoryLabelOr: 'ଜ୍ୟୋତିଷ ମଣ୍ଡଳ',
    categoryLabelHi: 'ज्योतिष मंडल',
    categoryLabelEn: 'Celestial Astro',
    taglineOr: 'ଐତିହାସିକ କୋଣାର୍କ ସୂର୍ଯ୍ୟ ମନ୍ଦିରର ଶିଳ୍ପକଳାପୂର୍ଣ୍ଣ ରଥଚକ୍ର ଓ କାଂସ୍ୟ ବେଜେଲ୍',
    taglineHi: 'ऐतिहासिक कोणार्क सूर्य मंदिर का भव्य रथचक्र व कांस्य बेज़ेल',
    taglineEn: 'Carved Konark Sun Temple sundial chariot wheel in antique bronze',
    brandTop: 'KONĀRK SŪRYA',
    brandSub: 'SOLAR DIAL',
    caseStyle: 'bronze_antique',
    dialPattern: 'rays',
    dialInner: '#4A250A',
    dialMid: '#241104',
    dialOuter: '#0D0602',
    primaryColor: '#D97706',
    glowColor: '#F59E0B',
    accentColor: '#FDE68A',
    handMetal: 'gold',
    lumeColor: '#FEF3C7',
    secondHandColor: '#F97316',
    badgeGradient: 'from-amber-700 via-orange-500 to-yellow-500',
    drawEmblem: drawKonarkWheel,
  },
  {
    id: 'chandra_soma',
    nameOr: 'ଚନ୍ଦ୍ର ସୋମ ନକ୍ଷତ୍ର ଆକାଶ',
    nameHi: 'चन्द्र सोम नक्षत्र आकाश',
    nameEn: 'Chandra Soma Aventurine',
    category: 'celestial_astro',
    categoryLabelOr: 'ଜ୍ୟୋତିଷ ମଣ୍ଡଳ',
    categoryLabelHi: 'ज्योतिष मंडल',
    categoryLabelEn: 'Celestial Astro',
    taglineOr: 'ଧ୍ରୁବତାରା, ରଜତ ଅର୍ଦ୍ଧଚନ୍ଦ୍ର ଓ ଗଭୀର ନୀଳ ନକ୍ଷତ୍ରମୟ ରାତ୍ରି ଆକାଶ',
    taglineHi: 'ध्रुवतारा, रजत अर्धचन्द्र व गहरे नीले तारामय आकाश का डायल',
    taglineEn: 'Deep aventurine starfield dial with sterling crescent & North Star',
    brandTop: 'CHANDRA SOMA',
    brandSub: 'AVENTURINE',
    caseStyle: 'platinum',
    dialPattern: 'aventurine',
    dialInner: '#1A2B5C',
    dialMid: '#0B1433',
    dialOuter: '#040714',
    primaryColor: '#60A5FA',
    glowColor: '#BAE6FD',
    accentColor: '#E0F2FE',
    handMetal: 'silver',
    lumeColor: '#FFFFFF',
    secondHandColor: '#7DD3FC',
    badgeGradient: 'from-sky-400 via-blue-600 to-indigo-900',
    drawEmblem: drawChandraSoma,
  },
  {
    id: 'mayura_feather',
    nameOr: 'ମୟୂର ଚନ୍ଦ୍ରିକା ପାନ୍ନା ରୟାଲ୍',
    nameHi: 'मयूर चंद्रिका पन्ना रॉयल',
    nameEn: 'Mayura Emerald Peacock',
    category: 'royal_regalia',
    categoryLabelOr: 'ରାଜକୀୟ ଶୋଭା',
    categoryLabelHi: 'राजसी शोभा',
    categoryLabelEn: 'Royal Regalia',
    taglineOr: 'ଶ୍ରୀକୃଷ୍ଣଙ୍କ ପ୍ରିୟ ମୟୂରପୁଚ୍ଛ, ପାନ୍ନା ସବୁଜ ଗିଲୋଶେ ଓ ସୁବର୍ଣ୍ଣ କାନ୍ତି',
    taglineHi: 'श्रीकृष्ण का पावन मयूरपंख, पन्ना हरा गिलोशे व स्वर्ण कांति',
    taglineEn: 'Emerald-teal guilloché dial crowned with Krishna peacock feather motif',
    brandTop: 'MAYŪRA',
    brandSub: 'EMERALD DIAL',
    caseStyle: 'gold_18k',
    dialPattern: 'guilloche',
    dialInner: '#064E3B',
    dialMid: '#022C22',
    dialOuter: '#011410',
    primaryColor: '#10B981',
    glowColor: '#0EA5E9',
    accentColor: '#FDE047',
    handMetal: 'gold',
    lumeColor: '#A7F3D0',
    secondHandColor: '#34D399',
    badgeGradient: 'from-emerald-500 via-teal-500 to-cyan-700',
    drawEmblem: drawMayuraFeather,
  },
  {
    id: 'shankha_conch',
    nameOr: 'ପାଞ୍ଚଜନ୍ୟ ମୁକ୍ତା ଶଙ୍ଖ',
    nameHi: 'पांचजन्य मुक्ता शंख',
    nameEn: 'Panchajanya Pearl Conch',
    category: 'sacred_symbol',
    categoryLabelOr: 'ପବିତ୍ର ପ୍ରତୀକ',
    categoryLabelHi: 'पवित्र प्रतीक',
    categoryLabelEn: 'Sacred Symbol',
    taglineOr: 'ଦିବ୍ୟ ପାଞ୍ଚଜନ୍ୟ ଶଙ୍ଖନାଦ, ସୁବର୍ଣ୍ଣ ସର୍ପିଳ ଆକୃତି ଓ ସମୁଦ୍ର ନୀଳ ଡାଏଲ୍',
    taglineHi: 'दिव्य पांचजन्य शंख, स्वर्ण सर्पिल आवर्त व नील सागर डायल',
    taglineEn: 'Sacred golden Fibonacci conch spiral on deep ocean sapphire',
    brandTop: 'PĀÑCHAJANYA',
    brandSub: 'PEARL EDITION',
    caseStyle: 'sapphire_steel',
    dialPattern: 'concentric',
    dialInner: '#0C4A6E',
    dialMid: '#082F49',
    dialOuter: '#031321',
    primaryColor: '#38BDF8',
    glowColor: '#BAE6FD',
    accentColor: '#FEF08A',
    handMetal: 'silver',
    lumeColor: '#E0F2FE',
    secondHandColor: '#FDE047',
    badgeGradient: 'from-cyan-400 via-sky-500 to-blue-800',
    drawEmblem: drawShankhaConch,
  },
  {
    id: 'kaustubha_gem',
    nameOr: 'କୌସ୍ତୁଭ ମାଣିକ୍ୟ ରତ୍ନ',
    nameHi: 'कौस्तुभ माणिक्य रत्न',
    nameEn: 'Kaustubha Ruby Brilliant',
    category: 'royal_regalia',
    categoryLabelOr: 'ରାଜକୀୟ ଶୋଭା',
    categoryLabelHi: 'राजसी शोभा',
    categoryLabelEn: 'Royal Regalia',
    taglineOr: 'ଅଷ୍ଟକୋଣୀୟ କୌସ୍ତୁଭ ମଣି, ମାଣିକ୍ୟ କଟିଂ ଓ ରୋଜ୍ ଗୋଲ୍ଡ ବେଜେଲ୍',
    taglineHi: 'अष्टकोणीय कौस्तुभ मणि, माणिक्य कट व रोज़ गोल्ड बेज़ेल',
    taglineEn: 'Octagonal ruby-garnet faceted Kaustubha jewel in rose gold',
    brandTop: 'KAUSTUBHA',
    brandSub: 'ROYAL GEM',
    caseStyle: 'rose_gold',
    dialPattern: 'sunburst',
    dialInner: '#58122E',
    dialMid: '#2D0718',
    dialOuter: '#12020A',
    primaryColor: '#F43F5E',
    glowColor: '#FB7185',
    accentColor: '#FDE68A',
    handMetal: 'rose_gold',
    lumeColor: '#FFE4E6',
    secondHandColor: '#FDA4AF',
    badgeGradient: 'from-rose-500 via-pink-600 to-purple-800',
    drawEmblem: drawKaustubhaGem,
  },
  {
    id: 'gajapati_lion',
    nameOr: 'କଳିଙ୍ଗ ଗଜପତି ରାଜମୁଦ୍ରା',
    nameHi: 'कलिंग गजपति राजमुद्रा',
    nameEn: 'Kalinga Gajapati Sovereign',
    category: 'royal_regalia',
    categoryLabelOr: 'ରାଜକୀୟ ଶୋଭା',
    categoryLabelHi: 'राजसी शोभा',
    categoryLabelEn: 'Royal Regalia',
    taglineOr: 'ଉତ୍କଳ ଗଜପତି ସାମ୍ରାଜ୍ୟର ରାଜକୀୟ ସୁବର୍ଣ୍ଣ ମୁକୁଟ ଓ ଗାଢ଼ ସିନ୍ଦୂର ଏନାମେଲ୍',
    taglineHi: 'उत्कल गजपति साम्राज्य का स्वर्ण मुकुट व राजसी सिन्दूरी डायल',
    taglineEn: 'Imperial Kalinga sovereign crest & golden crown over maroon enamel',
    brandTop: 'GAJAPATI',
    brandSub: 'KALINGA SEAL',
    caseStyle: 'gold_18k',
    dialPattern: 'guilloche',
    dialInner: '#52151C',
    dialMid: '#2A0A0E',
    dialOuter: '#110305',
    primaryColor: '#F59E0B',
    glowColor: '#DC2626',
    accentColor: '#FEF08A',
    handMetal: 'gold',
    lumeColor: '#FEF3C7',
    secondHandColor: '#F59E0B',
    badgeGradient: 'from-red-700 via-amber-600 to-yellow-500',
    drawEmblem: drawGajapatiRoyal,
  },
  {
    id: 'garuda_wings',
    nameOr: 'ଗରୁଡ଼ ଦିବ୍ୟ ପକ୍ଷ',
    nameHi: 'गरुड़ दिव्य पक्ष',
    nameEn: 'Garuda Celestial Wings',
    category: 'royal_regalia',
    categoryLabelOr: 'ରାଜକୀୟ ଶୋଭା',
    categoryLabelHi: 'राजसी शोभा',
    categoryLabelEn: 'Royal Regalia',
    taglineOr: 'ସୁବର୍ଣ୍ଣ ଗରୁଡ଼ ପକ୍ଷ, ଗଭୀର ଆକାଶୀ କୋବାଲ୍ଟ ଓ ଟାଇଟାନିୟମ୍ ଶୋଭା',
    taglineHi: 'स्वर्ण गरुड़ पंख, गहरे कोबाल्ट आकाश व टाइटेनियम शिल्प',
    taglineEn: 'Swept golden Garuda plumage over midnight cobalt sunburst',
    brandTop: 'GARUḌA',
    brandSub: 'CELESTIAL',
    caseStyle: 'sapphire_steel',
    dialPattern: 'sunburst',
    dialInner: '#1E3A5F',
    dialMid: '#0F1F38',
    dialOuter: '#050B17',
    primaryColor: '#38BDF8',
    glowColor: '#F59E0B',
    accentColor: '#FDE047',
    handMetal: 'gold',
    lumeColor: '#E0F2FE',
    secondHandColor: '#F59E0B',
    badgeGradient: 'from-blue-600 via-sky-500 to-amber-400',
    drawEmblem: drawGarudaWings,
  },
  {
    id: 'gandiva_bow',
    nameOr: 'ଗାଣ୍ଡିବ ସୁବର୍ଣ୍ଣ ଧନୁ',
    nameHi: 'गांडीव स्वर्ण धनुष',
    nameEn: 'Gandiva Golden Bow',
    category: 'divine_weapon',
    categoryLabelOr: 'ଦିବ୍ୟ ଆୟୁଧ',
    categoryLabelHi: 'दिव्य आयुध',
    categoryLabelEn: 'Divine Weapon',
    taglineOr: 'ଅର୍ଜୁନଙ୍କ ଦିବ୍ୟ ଗାଣ୍ଡିବ ଧନୁ, ଲକ୍ଷ୍ୟଭେଦୀ ଶର ଓ ବନ୍ୟ ପାନ୍ନା ଡାଏଲ୍',
    taglineHi: 'अर्जुन का दिव्य गांडीव धनुष, स्वर्ण बाण व गहरे वन-हरा डायल',
    taglineEn: 'Double-recurved golden Gandiva bow & arrow on deep forest green',
    brandTop: 'GĀṆḌĪVA',
    brandSub: 'ARCHERY DIAL',
    caseStyle: 'bronze_antique',
    dialPattern: 'concentric',
    dialInner: '#143828',
    dialMid: '#0A1E15',
    dialOuter: '#040C09',
    primaryColor: '#F59E0B',
    glowColor: '#10B981',
    accentColor: '#FEF08A',
    handMetal: 'gold',
    lumeColor: '#D1FAE5',
    secondHandColor: '#F59E0B',
    badgeGradient: 'from-emerald-700 via-amber-500 to-yellow-500',
    drawEmblem: drawGandivaBow,
  },
  {
    id: 'akhanda_jyoti',
    nameOr: 'ଅଖଣ୍ଡ ଜ୍ୟୋତି ମନ୍ଦିର ଦୀପ',
    nameHi: 'अखंड ज्योति मंदिर दीप',
    nameEn: 'Akhanda Jyoti Sanctum',
    category: 'sacred_symbol',
    categoryLabelOr: 'ପବିତ୍ର ପ୍ରତୀକ',
    categoryLabelHi: 'पवित्र प्रतीक',
    categoryLabelEn: 'Sacred Symbol',
    taglineOr: 'ଗର୍ଭଗୃହର ଅନନ୍ତ ଅଖଣ୍ଡ ଦୀପଶିଖା ଓ ଉଷ୍ମ ସୁବର୍ଣ୍ଣ ଆଭା',
    taglineHi: 'गर्भगृह की अनंत अखंड ज्योति व स्वर्ण दीप आभा',
    taglineEn: 'Eternal temple flame rising from a gilded brass Diya vessel',
    brandTop: 'AKHAṆḌA JYOTI',
    brandSub: 'SANCTUM',
    caseStyle: 'gold_18k',
    dialPattern: 'rays',
    dialInner: '#4A2506',
    dialMid: '#1F0E03',
    dialOuter: '#090401',
    primaryColor: '#F59E0B',
    glowColor: '#F97316',
    accentColor: '#FEF08A',
    handMetal: 'gold',
    lumeColor: '#FEF9C3',
    secondHandColor: '#FB923C',
    badgeGradient: 'from-amber-400 via-orange-500 to-red-600',
    drawEmblem: drawAkhandaJyoti,
  },
  {
    id: 'sahasrara_lotus',
    nameOr: 'ସହସ୍ରାର ରୋଜ୍ ପଦ୍ମ',
    nameHi: 'सहस्रार रोज़ कमल',
    nameEn: 'Sahasrara Rose Lotus',
    category: 'sacred_symbol',
    categoryLabelOr: 'ପବିତ୍ର ପ୍ରତୀକ',
    categoryLabelHi: 'पवित्र प्रतीक',
    categoryLabelEn: 'Sacred Symbol',
    taglineOr: 'ଷୋଡ଼ଶ ଦଳ ସହସ୍ରାର ପଦ୍ମ ମଣ୍ଡଳ ଓ ରୋଜ୍-ଗୋଲ୍ଡ ବିଳାସମୟ କଳା',
    taglineHi: 'षोडश दल सहस्रार कमल मंडल व रोज़-गोल्ड राजसी डायल',
    taglineEn: '16-petal Sahasrara crown lotus mandala in velvet plum & rose gold',
    brandTop: 'SAHASRĀRA',
    brandSub: 'LOTUS MANDALA',
    caseStyle: 'rose_gold',
    dialPattern: 'lotus_wave',
    dialInner: '#4A153E',
    dialMid: '#240920',
    dialOuter: '#0F030E',
    primaryColor: '#EC4899',
    glowColor: '#F472B6',
    accentColor: '#FBCFE8',
    handMetal: 'rose_gold',
    lumeColor: '#FDF2F8',
    secondHandColor: '#F472B6',
    badgeGradient: 'from-pink-500 via-fuchsia-600 to-purple-800',
    drawEmblem: drawSahasraraLotus,
  },
  {
    id: 'kalachakra_astrolabe',
    nameOr: 'କାଳଚକ୍ର ବୈଦିକ ଆଷ୍ଟ୍ରୋଲେବ୍',
    nameHi: 'कालचक्र वैदिक एस्ट्रोलेब',
    nameEn: 'Kalachakra Vedic Astrolabe',
    category: 'celestial_astro',
    categoryLabelOr: 'ଜ୍ୟୋତିଷ ମଣ୍ଡଳ',
    categoryLabelHi: 'ज्योतिष मंडल',
    categoryLabelEn: 'Celestial Astro',
    taglineOr: 'ଦ୍ୱାଦଶ ରାଶି କ୍ରାନ୍ତିବୃତ୍ତ, ପ୍ରାଚୀନ ସୁବର୍ଣ୍ଣ ଯନ୍ତ୍ର ଓ ବୈଦିକ କାଳଗଣନା',
    taglineHi: 'द्वादश राशि क्रांतिवृत्त व प्राचीन स्वर्ण वैदिक एस्ट्रोलेब',
    taglineEn: '12-Rashi ecliptic astrolabe rete in burnished gold & ebony',
    brandTop: 'KĀLACHAKRA',
    brandSub: 'VEDIC ASTROLABE',
    caseStyle: 'obsidian_gold',
    dialPattern: 'concentric',
    dialInner: '#36260C',
    dialMid: '#191206',
    dialOuter: '#090703',
    primaryColor: '#F59E0B',
    glowColor: '#D97706',
    accentColor: '#FDE68A',
    handMetal: 'gold',
    lumeColor: '#FEF9C3',
    secondHandColor: '#38BDF8',
    badgeGradient: 'from-amber-600 via-yellow-500 to-stone-700',
    drawEmblem: drawKalachakraAstrolabe,
  },
  {
    id: 'nakshatra_constellation',
    nameOr: '୨୭ ନକ୍ଷତ୍ର ତାରାମଣ୍ଡଳ',
    nameHi: '२७ नक्षत्र तारामंडल',
    nameEn: '27 Nakshatra Star Vault',
    category: 'celestial_astro',
    categoryLabelOr: 'ଜ୍ୟୋତିଷ ମଣ୍ଡଳ',
    categoryLabelHi: 'ज्योतिष मंडल',
    categoryLabelEn: 'Celestial Astro',
    taglineOr: '୨୭ଟି ପବିତ୍ର ନକ୍ଷତ୍ର ସ୍ଥାନ, ସପ୍ତର୍ଷି ମଣ୍ଡଳ ଓ ପ୍ଲାଟିନମ୍ ଆକାଶ',
    taglineHi: '२७ पावन नक्षत्र स्थान, सप्तर्षि मंडल व प्लैटिनम आकाश',
    taglineEn: '27 lunar mansion stations & Saptarishi asterism on deep space blue',
    brandTop: '27 NAKṢATRA',
    brandSub: 'CELESTIAL VAULT',
    caseStyle: 'platinum',
    dialPattern: 'aventurine',
    dialInner: '#13244C',
    dialMid: '#091129',
    dialOuter: '#030612',
    primaryColor: '#38BDF8',
    glowColor: '#818CF8',
    accentColor: '#FDE047',
    handMetal: 'silver',
    lumeColor: '#E0F2FE',
    secondHandColor: '#FDE047',
    badgeGradient: 'from-indigo-500 via-sky-500 to-blue-800',
    drawEmblem: drawNakshatraVault,
  },
  {
    id: 'vajra_thunder',
    nameOr: 'ଇନ୍ଦ୍ର ବଜ୍ର ନୀଳମଣି',
    nameHi: 'इन्द्र वज्र नीलमणि',
    nameEn: 'Indra Vajra Royal Cobalt',
    category: 'divine_weapon',
    categoryLabelOr: 'ଦିବ୍ୟ ଆୟୁଧ',
    categoryLabelHi: 'दिव्य आयुध',
    categoryLabelEn: 'Divine Weapon',
    taglineOr: 'ଦେବରାଜ ଇନ୍ଦ୍ରଙ୍କ ଅଭେଦ୍ୟ ବଜ୍ରାୟୁଧ ଓ ବିଦ୍ୟୁତ୍ ନୀଳ ସନବର୍ଷ୍ଟ ଡାଏଲ୍',
    taglineHi: 'देवराज इन्द्र का अभेद्य वज्रायुध व नील सनबर्स्ट डायल',
    taglineEn: 'Symmetrical golden-silver Dorje Vajra on royal electric cobalt',
    brandTop: 'INDRA VAJRA',
    brandSub: 'SAPPHIRE CHRONO',
    caseStyle: 'sapphire_steel',
    dialPattern: 'sunburst',
    dialInner: '#163B7A',
    dialMid: '#0A1D42',
    dialOuter: '#040B1C',
    primaryColor: '#38BDF8',
    glowColor: '#0284C7',
    accentColor: '#FDE047',
    handMetal: 'silver',
    lumeColor: '#BAE6FD',
    secondHandColor: '#38BDF8',
    badgeGradient: 'from-sky-400 via-blue-600 to-indigo-800',
    drawEmblem: drawVajra,
  },
  {
    id: 'surya_kavach',
    nameOr: 'ସୂର୍ଯ୍ୟ କବଚ ଶ୍ରୀଯନ୍ତ୍ର',
    nameHi: 'सूर्य कवच श्रीयंत्र',
    nameEn: 'Surya Kavach Yantra',
    category: 'divine_weapon',
    categoryLabelOr: 'ଦିବ୍ୟ ଆୟୁଧ',
    categoryLabelHi: 'दिव्य आयुध',
    categoryLabelEn: 'Divine Weapon',
    taglineOr: 'ଅଷ୍ଟକୋଣୀୟ ବୈଦିକ ସୂର୍ଯ୍ୟ କବଚ ଯନ୍ତ୍ର ଓ ପ୍ରାଚୀନ ତାମ୍ର-ସୁବର୍ଣ୍ଣ ଶିଳ୍ପ',
    taglineHi: 'अष्टकोणीय वैदिक सूर्य कवच यंत्र व ताम्र-स्वर्ण शिल्प',
    taglineEn: 'Sacred interlocking octagram solar Yantra engraved on burnished bronze',
    brandTop: 'SŪRYA KAVACHA',
    brandSub: 'SACRED YANTRA',
    caseStyle: 'bronze_antique',
    dialPattern: 'guilloche',
    dialInner: '#451E0D',
    dialMid: '#210D05',
    dialOuter: '#0C0402',
    primaryColor: '#F97316',
    glowColor: '#F59E0B',
    accentColor: '#FEF08A',
    handMetal: 'gold',
    lumeColor: '#FEF3C7',
    secondHandColor: '#F59E0B',
    badgeGradient: 'from-orange-600 via-amber-500 to-yellow-600',
    drawEmblem: drawSuryaKavach,
  },
  {
    id: 'navagraha_orbit',
    nameOr: 'ନବଗ୍ରହ କକ୍ଷପଥ ମଣ୍ଡଳ',
    nameHi: 'नवग्रह कक्षपथ मंडल',
    nameEn: 'Navagraha Grand Orrery',
    category: 'celestial_astro',
    categoryLabelOr: 'ଜ୍ୟୋତିଷ ମଣ୍ଡଳ',
    categoryLabelHi: 'ज्योतिष मंडल',
    categoryLabelEn: 'Celestial Astro',
    taglineOr: 'ସୂର୍ଯ୍ୟ କେନ୍ଦ୍ରିକ ନବଗ୍ରହ ରତ୍ନ କକ୍ଷପଥ ଓ ଓବ୍ସିଡିଆନ୍ ସୁବର୍ଣ୍ଣ ଡାଏଲ୍',
    taglineHi: 'सूर्य केंद्रित नवग्रह रत्न कक्षपथ व ओब्सीडियन स्वर्ण डायल',
    taglineEn: 'Nine jewel-toned Navagraha planets orbiting Surya on cosmic black',
    brandTop: 'NAVAGRAHA',
    brandSub: 'GRAND ORRERY',
    caseStyle: 'obsidian_gold',
    dialPattern: 'aventurine',
    dialInner: '#1E1B3A',
    dialMid: '#0D0B1C',
    dialOuter: '#04030A',
    primaryColor: '#A78BFA',
    glowColor: '#F59E0B',
    accentColor: '#FDE047',
    handMetal: 'gold',
    lumeColor: '#FEF9C3',
    secondHandColor: '#F59E0B',
    badgeGradient: 'from-purple-600 via-amber-500 to-indigo-800',
    drawEmblem: drawNavagrahaOrrery,
  },
  {
    id: 'simhadwara_seal',
    nameOr: 'ଶ୍ରୀମନ୍ଦିର ସିଂହଦ୍ୱାର ଶିଖର',
    nameHi: 'श्रीमंदिर सिंहद्वार शिखर',
    nameEn: 'Srimandir Simhadwara Gold',
    category: 'royal_regalia',
    categoryLabelOr: 'ରାଜକୀୟ ଶୋଭା',
    categoryLabelHi: 'राजसी शोभा',
    categoryLabelEn: 'Royal Regalia',
    taglineOr: 'ପୁରୀ ଶ୍ରୀମନ୍ଦିରର ରେଖ ଦେଉଳ ଶିଖର, ଅମଳକ ଓ ସିଂହଦ୍ୱାର ପ୍ରବେଶ ପଥ',
    taglineHi: 'पुरी श्रीमंदिर का भव्य रेख देउल शिखर व सिंहद्वार कलाकृति',
    taglineEn: 'Kalinga Rekha Deula spire & sanctum portal of Puri Srimandir',
    brandTop: 'SRĪMANDIR',
    brandSub: 'SIMHADWĀRA',
    caseStyle: 'gold_18k',
    dialPattern: 'rays',
    dialInner: '#472110',
    dialMid: '#210D06',
    dialOuter: '#0A0402',
    primaryColor: '#F59E0B',
    glowColor: '#EA580C',
    accentColor: '#FEF08A',
    handMetal: 'gold',
    lumeColor: '#FEF3C7',
    secondHandColor: '#EF4444',
    badgeGradient: 'from-amber-500 via-orange-600 to-rose-700',
    drawEmblem: drawSimhadwara,
  },
];

export const DEFAULT_WATCH_LOGO_ID = 'nilachakra';

/** Six watches are free; each of the others opens for a day with one ad, all with the Planner pass or PRO. */
export const FREE_WATCH_LOGO_IDS = new Set([
  'om_royal',
  'surya_disc',
  'chandra_soma',
  'nilachakra',
  'mayura_feather',
  'shankha_conch',
]);

export function getDefaultWatchLogoForState(stateEn?: string): string {
  const clean = (stateEn || '').trim().toLowerCase();
  if (clean === 'odisha') return 'nilachakra';
  return 'om_royal';
}

export function getWatchLogoById(id: string): VedicWatchLogo {
  return VEDIC_WATCH_LOGOS.find(l => l.id === id) || VEDIC_WATCH_LOGOS[0];
}

// ── Dial Background Texture Helpers ──
function drawDialPatternTexture(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  pattern: WatchDialPattern,
  accent: string
) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();

  if (pattern === 'sunburst' || pattern === 'rays') {
    const count = pattern === 'sunburst' ? 72 : 36;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.045)';
    ctx.lineWidth = pattern === 'sunburst' ? r * 0.008 : r * 0.014;
    for (let i = 0; i < count; i++) {
      const a = (i * Math.PI * 2) / count;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      ctx.stroke();
    }
  } else if (pattern === 'guilloche' || pattern === 'concentric') {
    const rings = pattern === 'guilloche' ? 18 : 10;
    for (let i = 1; i <= rings; i++) {
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(255, 255, 255, 0.042)' : 'rgba(0, 0, 0, 0.14)';
      ctx.lineWidth = r * 0.009;
      ctx.beginPath();
      ctx.arc(cx, cy, (r * i) / rings, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (pattern === 'aventurine') {
    // Deterministic cosmic star speckles (zero flicker across frames!)
    for (let i = 0; i < 65; i++) {
      const seed = (i + 1) * 2654435761;
      const u = ((seed >>> 0) % 1000) / 1000;
      const v = (((seed * 31) >>> 0) % 1000) / 1000;
      const dist = Math.sqrt(u) * r * 0.92;
      const ang = v * Math.PI * 2;
      const sx = cx + Math.cos(ang) * dist;
      const sy = cy + Math.sin(ang) * dist;
      const rad = i % 7 === 0 ? r * 0.012 : r * 0.006;
      ctx.fillStyle = i % 5 === 0 ? accent : 'rgba(248, 250, 252, 0.65)';
      ctx.globalAlpha = 0.25 + (i % 5) * 0.14;
      ctx.beginPath();
      ctx.arc(sx, sy, rad, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  } else if (pattern === 'lotus_wave') {
    ctx.strokeStyle = 'rgba(251, 207, 232, 0.06)';
    ctx.lineWidth = r * 0.01;
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * r * 0.45, cy + Math.sin(a) * r * 0.45, r * 0.45, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  ctx.restore();
}

// ── Real Astronomical Moon Phase Sub-Dial (6 o'clock) ──
function drawMoonPhaseSubDial(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  subR: number,
  panchanga?: DayPanchangaSummary
) {
  ctx.save();
  // Recessed cosmic night-sky disc
  const bg = ctx.createRadialGradient(cx, cy - subR * 0.2, subR * 0.1, cx, cy, subR);
  bg.addColorStop(0, '#172554');
  bg.addColorStop(0.75, '#09102A');
  bg.addColorStop(1, '#020617');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(cx, cy, subR, 0, Math.PI * 2);
  ctx.fill();

  // Golden beveled rim
  ctx.strokeStyle = 'rgba(245, 198, 72, 0.72)';
  ctx.lineWidth = Math.max(1, subR * 0.08);
  ctx.stroke();

  // Tiny gold stars inside sub-dial
  const stars: Array<[number, number]> = [
    [-0.55, -0.35],
    [0.52, -0.32],
    [-0.42, 0.42],
    [0.48, 0.36],
    [0.02, -0.62],
  ];
  ctx.fillStyle = '#FEF08A';
  for (const [sx, sy] of stars) {
    ctx.beginPath();
    ctx.arc(cx + sx * subR, cy + sy * subR, subR * 0.045, 0, Math.PI * 2);
    ctx.fill();
  }

  // Real lunar illumination rendered mathematically from real Tithi (1..30)
  const tithiNum = panchanga ? panchanga.tithiNumber : 10;
  const tithiPct = panchanga ? panchanga.tithiPercentage : 50;
  const phase = ((Math.max(1, Math.min(30, tithiNum)) - 1 + tithiPct / 100) / 30); // 0=New, 0.5=Full, 1=New
  const mr = subR * 0.44;

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, mr, 0, Math.PI * 2);
  ctx.clip();

  // Dark unlit moon hemisphere
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(cx - mr, cy - mr, mr * 2, mr * 2);

  // Illuminated lunar hemisphere using exact cosine terminator
  const moonLit = ctx.createRadialGradient(cx - mr * 0.25, cy - mr * 0.25, mr * 0.05, cx, cy, mr);
  moonLit.addColorStop(0, '#FFFBEB');
  moonLit.addColorStop(0.7, '#FDE68A');
  moonLit.addColorStop(1, '#D97706');
  ctx.fillStyle = moonLit;

  const waxing = phase <= 0.5;
  const cosP = Math.cos(phase * Math.PI * 2); // +1 at New, -1 at Full
  ctx.beginPath();
  if (waxing) {
    // Right half lit from New (0) -> Full (0.5): cosP > 0 is crescent, cosP < 0 is gibbous
    ctx.arc(cx, cy, mr, -Math.PI / 2, Math.PI / 2, false);
    ctx.ellipse(cx, cy, Math.abs(cosP) * mr, mr, 0, Math.PI / 2, -Math.PI / 2, cosP > 0);
  } else {
    // Left half lit from Full (0.5) -> New (1.0): cosP < 0 is gibbous, cosP > 0 is crescent
    ctx.arc(cx, cy, mr, Math.PI / 2, -Math.PI / 2, false);
    ctx.ellipse(cx, cy, Math.abs(cosP) * mr, mr, 0, -Math.PI / 2, Math.PI / 2, cosP > 0);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Subtle outline around moon disc
  ctx.strokeStyle = 'rgba(254, 240, 138, 0.5)';
  ctx.lineWidth = Math.max(0.8, subR * 0.04);
  ctx.beginPath();
  ctx.arc(cx, cy, mr, 0, Math.PI * 2);
  ctx.stroke();

  ctx.restore();
}

// ── Master Luxury Horology Renderer (Used by BOTH Live Watch & 20-Wallpaper Modal) ──
export function renderLuxuryVedicWatch(
  ctx: CanvasRenderingContext2D,
  size: number,
  logo: VedicWatchLogo,
  opts: LuxuryWatchRenderOptions
) {
  const { now, language, smoothSweep = true, windows, panchanga, compact = false } = opts;
  const cx = size / 2;
  const cy = size / 2;
  const R = size * 0.455; // Leave space for fluted crown at 3 o'clock & subtle drop glow
  const palette = CASE_PALETTES[logo.caseStyle];

  ctx.clearRect(0, 0, size, size);
  ctx.save();

  // 1. Subtle Knurled Winding Crown at 3 o'clock
  if (!compact) {
    const crownX = cx + R * 0.975;
    const crownW = R * 0.088;
    const crownH = R * 0.22;
    const cg = ctx.createLinearGradient(crownX, cy - crownH / 2, crownX, cy + crownH / 2);
    cg.addColorStop(0, '#FFFBEB');
    cg.addColorStop(0.25, palette.crown);
    cg.addColorStop(0.55, '#47300A');
    cg.addColorStop(0.8, palette.crown);
    cg.addColorStop(1, '#1E1B18');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.roundRect(crownX - crownW * 0.25, cy - crownH / 2, crownW, crownH, crownW * 0.32);
    ctx.fill();
    // Knurled crown grooves
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = Math.max(1, size * 0.0025);
    for (let k = -3; k <= 3; k++) {
      const ky = cy + (k * crownH) / 9;
      ctx.beginPath();
      ctx.moveTo(crownX + crownW * 0.05, ky);
      ctx.lineTo(crownX + crownW * 0.72, ky);
      ctx.stroke();
    }
  }

  // 2. Sculpted Multi-Layered Luxury Metallic Case & Fluted Bezel
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
  ctx.shadowBlur = size * 0.04;
  ctx.shadowOffsetY = size * 0.015;
  const caseGrad = ctx.createLinearGradient(cx - R, cy - R, cx + R, cy + R);
  caseGrad.addColorStop(0, palette.stops[0]);
  caseGrad.addColorStop(0.25, palette.stops[1]);
  caseGrad.addColorStop(0.5, palette.stops[2]);
  caseGrad.addColorStop(0.76, palette.stops[3]);
  caseGrad.addColorStop(1, palette.stops[4]);
  ctx.fillStyle = caseGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Rolex-inspired Fluted Bezel Facets (60 light-catching metallic ridges)
  const fluteOuter = R * 0.985;
  const fluteInner = R * 0.905;
  for (let i = 0; i < 60; i++) {
    const a1 = (i * Math.PI * 2) / 60;
    const a2 = ((i + 0.5) * Math.PI * 2) / 60;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(255, 255, 255, 0.28)' : 'rgba(0, 0, 0, 0.34)';
    ctx.lineWidth = Math.max(1, (R * 2 * Math.PI) / 140);
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a1) * fluteInner, cy + Math.sin(a1) * fluteInner);
    ctx.lineTo(cx + Math.cos(a2) * fluteOuter, cy + Math.sin(a2) * fluteOuter);
    ctx.stroke();
  }

  // Inner chamfered bezel ring
  const innerBezel = ctx.createLinearGradient(cx + R * 0.85, cy + R * 0.85, cx - R * 0.85, cy - R * 0.85);
  innerBezel.addColorStop(0, palette.stops[0]);
  innerBezel.addColorStop(0.5, palette.stops[2]);
  innerBezel.addColorStop(1, palette.stops[4]);
  ctx.fillStyle = innerBezel;
  ctx.beginPath();
  ctx.arc(cx, cy, R * 0.908, 0, Math.PI * 2);
  ctx.fill();

  // 3. Recessed Enamel / Sunburst / Aventurine Dial Plate
  const dialR = R * 0.865;
  const dialGrad = ctx.createRadialGradient(cx, cy - dialR * 0.14, dialR * 0.04, cx, cy, dialR);
  dialGrad.addColorStop(0, logo.dialInner);
  dialGrad.addColorStop(0.62, logo.dialMid);
  dialGrad.addColorStop(1, logo.dialOuter);
  ctx.fillStyle = dialGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, dialR, 0, Math.PI * 2);
  ctx.fill();

  // Subtle dial guilloché / sunburst / starfield texture
  drawDialPatternTexture(ctx, cx, cy, dialR, logo.dialPattern, logo.accentColor);

  // Inner rehaut depth shadow
  const rehautShadow = ctx.createRadialGradient(cx, cy, dialR * 0.84, cx, cy, dialR);
  rehautShadow.addColorStop(0, 'rgba(0,0,0,0)');
  rehautShadow.addColorStop(1, 'rgba(0,0,0,0.52)');
  ctx.fillStyle = rehautShadow;
  ctx.beginPath();
  ctx.arc(cx, cy, dialR, 0, Math.PI * 2);
  ctx.fill();

  // 4. Real Live Muhurta Bezel Arcs on Outer Rehaut Track (AM/PM-Aware so Windows Never Collide!)
  if (windows && !compact) {
    const isNowPM = now.getHours() >= 12;
    const arcR = dialR * 0.955;
    const drawMuhurtaArc = (startStr: string, endStr: string, color: string) => {
      const sMin = timeStrToMinutes(startStr);
      const eMin = timeStrToMinutes(endStr);
      if (sMin < 0 || eMin < 0) return;
      const winIsPM = sMin >= 720;
      const isSameHalf = winIsPM === isNowPM;
      const startAngle = ((sMin % 720) / 720) * Math.PI * 2 - Math.PI / 2;
      let endAngle = ((eMin % 720) / 720) * Math.PI * 2 - Math.PI / 2;
      if (endAngle <= startAngle) endAngle += Math.PI * 2;

      ctx.save();
      ctx.strokeStyle = color;
      ctx.globalAlpha = isSameHalf ? 0.92 : 0.28;
      ctx.lineWidth = isSameHalf ? dialR * 0.044 : dialR * 0.022;
      ctx.lineCap = 'round';
      if (isSameHalf) {
        ctx.shadowColor = color;
        ctx.shadowBlur = dialR * 0.06;
      }
      ctx.beginPath();
      ctx.arc(cx, cy, arcR, startAngle, endAngle);
      ctx.stroke();
      ctx.restore();
    };

    drawMuhurtaArc(windows.brahma.start, windows.brahma.end, '#10B981');
    if (windows.abhijit.isAuspicious) {
      drawMuhurtaArc(windows.abhijit.start, windows.abhijit.end, '#F59E0B');
    }
    drawMuhurtaArc(windows.vijaya.start, windows.vijaya.end, '#38BDF8');
    drawMuhurtaArc(windows.rahu.start, windows.rahu.end, '#F43F5E');
  }

  // 5. Crisp 60-Minute Precision Chapter Ring & Applied Faceted Metallic Hour Indices
  const trackOuter = dialR * 0.89;
  const trackInner = dialR * 0.84;
  for (let i = 0; i < 60; i++) {
    const a = (i * Math.PI) / 30 - Math.PI / 2;
    const isHour = i % 5 === 0;
    const hourNum = i / 5;
    // Leave clean breathing room at 3 o'clock for Date Window (non-compact)
    if (!compact && hourNum === 3) continue;

    ctx.save();
    if (isHour) {
      // Applied faceted luxury gold/silver baton index with Super-LumiNova core
      const isCardinal = hourNum === 0 || hourNum === 6 || hourNum === 9;
      const len = isCardinal ? dialR * 0.14 : dialR * 0.105;
      const w = isCardinal ? dialR * 0.04 : dialR * 0.026;
      ctx.translate(cx + Math.cos(a) * (trackOuter - len / 2), cy + Math.sin(a) * (trackOuter - len / 2));
      ctx.rotate(a + Math.PI / 2);

      // Metallic bezel of baton
      ctx.fillStyle = logo.handMetal === 'silver' ? '#E2E8F0' : logo.handMetal === 'rose_gold' ? '#F2B9A1' : '#FDE047';
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.55)';
      ctx.lineWidth = Math.max(0.7, size * 0.002);
      if (hourNum === 0) {
        // Double baton at 12 o'clock (signature luxury chronometer marker)
        const gap = w * 0.25;
        ctx.fillRect(-w * 0.85, -len / 2, w * 0.65, len);
        ctx.strokeRect(-w * 0.85, -len / 2, w * 0.65, len);
        ctx.fillRect(gap * 0.6, -len / 2, w * 0.65, len);
        ctx.strokeRect(gap * 0.6, -len / 2, w * 0.65, len);
      } else {
        ctx.beginPath();
        ctx.roundRect(-w / 2, -len / 2, w, len, w * 0.28);
        ctx.fill();
        ctx.stroke();
        // Lume center inset
        ctx.fillStyle = logo.lumeColor;
        ctx.fillRect(-w * 0.2, -len * 0.34, w * 0.4, len * 0.68);
      }
    } else {
      // Fine precision minute/second tick
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.38)';
      ctx.lineWidth = Math.max(0.75, dialR * 0.008);
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * trackInner, cy + Math.sin(a) * trackInner);
      ctx.lineTo(cx + Math.cos(a) * trackOuter, cy + Math.sin(a) * trackOuter);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Hairline inner chapter ring border
  ctx.strokeStyle = 'rgba(253, 224, 71, 0.24)';
  ctx.lineWidth = Math.max(0.8, dialR * 0.007);
  ctx.beginPath();
  ctx.arc(cx, cy, dialR * 0.895, 0, Math.PI * 2);
  ctx.stroke();

  // 6. Custom Sacred Watch Face Emblem (Subtle Horology Depth Behind Hands)
  ctx.save();
  ctx.globalAlpha = compact ? 0.9 : 0.78;
  logo.drawEmblem(ctx, cx, cy, dialR * (compact ? 0.46 : 0.43));
  ctx.restore();

  // 7. Luxury Brand Signature Typography (Above Center — 100% Localized for Odia, Hindi & English!)
  if (!compact) {
    const dialTopLabel =
      language === 'or'
        ? logo.nameOr
        : language === 'hi'
          ? logo.nameHi
          : logo.brandTop;
    const dialSubLabel =
      language === 'or'
        ? logo.categoryLabelOr
        : language === 'hi'
          ? logo.categoryLabelHi
          : logo.brandSub;

    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = logo.accentColor;
    // The whole name, made smaller when it is long: a word is never cut in the middle
    const nameFont = (k: number) => `700 ${(dialR * k).toFixed(1)}px Georgia, "Noto Sans Oriya", "Noto Sans Devanagari", serif`;
    const nameSize = language === 'en' ? 0.072 : 0.068;
    ctx.font = nameFont(nameSize);
    const nameWide = ctx.measureText(dialTopLabel).width;
    if (nameWide > dialR * 0.92) ctx.font = nameFont((nameSize * dialR * 0.92) / nameWide);
    ctx.fillText(dialTopLabel, cx, cy - dialR * 0.56);

    ctx.fillStyle = 'rgba(226, 232, 240, 0.75)';
    ctx.font = `600 ${Math.round(dialR * 0.044)}px system-ui, "Noto Sans Oriya", "Noto Sans Devanagari", sans-serif`;
    ctx.fillText(dialSubLabel, cx, cy - dialR * 0.465);
    ctx.restore();
  }

  // 8. Real Live Date Window at 3 o'clock (100% Real System Date — NEVER Hardcoded!)
  if (!compact) {
    const dayStr = localizeDigits(String(now.getDate()).padStart(2, '0'), language);
    const monStr = MONTHS_SHORT[language][now.getMonth()];
    const dw = dialR * 0.34;
    const dh = dialR * 0.145;
    const dx = cx + dialR * 0.505;
    const dy = cy - dh / 2;

    ctx.save();
    ctx.fillStyle = '#060B18';
    ctx.strokeStyle = palette.innerRim;
    ctx.lineWidth = Math.max(1.2, dialR * 0.012);
    ctx.beginPath();
    ctx.roundRect(dx, dy, dw, dh, dh * 0.24);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FEF08A';
    ctx.font = `800 ${Math.round(dh * 0.58)}px "Noto Sans Oriya", "Noto Sans Devanagari", system-ui, sans-serif`;
    ctx.fillText(`${dayStr} ${monStr}`, dx + dw / 2, cy + dh * 0.04);
    ctx.restore();
  }

  // 9. Real Live Astronomical Moon Phase Sub-Dial at 6 o'clock
  if (!compact) {
    drawMoonPhaseSubDial(ctx, cx, cy + dialR * 0.48, dialR * 0.165, panchanga);
  }

  // 10. Real AM / PM & Precision Chronometer Indicator at 9 o'clock
  if (!compact) {
    const isPM = now.getHours() >= 12;
    const tag =
      language === 'or'
        ? isPM
          ? 'ଅପ'
          : 'ପୂର୍ବ'
        : language === 'hi'
          ? isPM
            ? 'अप'
            : 'पू'
          : isPM
            ? 'PM'
            : 'AM';
    ctx.save();
    const px = cx - dialR * 0.56;
    const py = cy;
    ctx.fillStyle = 'rgba(6, 11, 24, 0.72)';
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.4)';
    ctx.lineWidth = Math.max(1, dialR * 0.009);
    ctx.beginPath();
    ctx.arc(px, py, dialR * 0.105, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#E2E8F0';
    ctx.font = `700 ${Math.round(dialR * 0.068)}px "Noto Sans Oriya", "Noto Sans Devanagari", system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(tag, px, py + dialR * 0.008);
    ctx.restore();
  }

  // 11. Millisecond-Accurate Sculpted Faceted Dauphine Hands (100% Real System Time)
  const ms = now.getMilliseconds();
  const secExact = now.getSeconds() + (smoothSweep ? ms / 1000 : 0);
  const minExact = now.getMinutes() + secExact / 60;
  const hrExact = (now.getHours() % 12) + minExact / 60;

  const hrAngle = (hrExact / 12) * Math.PI * 2;
  const minAngle = (minExact / 60) * Math.PI * 2;
  const secAngle = (secExact / 60) * Math.PI * 2;

  const metalLight =
    logo.handMetal === 'silver' ? '#FFFFFF' : logo.handMetal === 'rose_gold' ? '#FFE4D6' : '#FFFBEB';
  const metalDark =
    logo.handMetal === 'silver' ? '#94A3B8' : logo.handMetal === 'rose_gold' ? '#C07358' : '#C88D1B';

  const drawDauphineHand = (angle: number, length: number, tail: number, halfWidth: number) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    ctx.shadowColor = 'rgba(0, 0, 0, 0.65)';
    ctx.shadowBlur = dialR * 0.055;
    ctx.shadowOffsetX = dialR * 0.018;
    ctx.shadowOffsetY = dialR * 0.025;

    // Left illuminated bevel facet
    ctx.fillStyle = metalLight;
    ctx.beginPath();
    ctx.moveTo(0, -length);
    ctx.lineTo(-halfWidth, -length * 0.12);
    ctx.lineTo(0, tail);
    ctx.closePath();
    ctx.fill();

    // Right shaded metallic bevel facet (gives razor-sharp 3D horological depth!)
    ctx.fillStyle = metalDark;
    ctx.beginPath();
    ctx.moveTo(0, -length);
    ctx.lineTo(halfWidth, -length * 0.12);
    ctx.lineTo(0, tail);
    ctx.closePath();
    ctx.fill();

    // Glowing Super-LumiNova center spine
    ctx.shadowBlur = 0;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;
    ctx.strokeStyle = logo.lumeColor;
    ctx.lineWidth = Math.max(1.2, halfWidth * 0.42);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -length * 0.22);
    ctx.lineTo(0, -length * 0.78);
    ctx.stroke();

    ctx.restore();
  };

  // Hour Hand
  drawDauphineHand(hrAngle, dialR * 0.52, dialR * 0.13, dialR * 0.052);
  // Minute Hand
  drawDauphineHand(minAngle, dialR * 0.77, dialR * 0.15, dialR * 0.04);

  // Precision Needle Second Hand with Balanced Counterweight
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(secAngle);
  ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
  ctx.shadowBlur = dialR * 0.035;
  ctx.shadowOffsetY = dialR * 0.015;
  ctx.strokeStyle = logo.secondHandColor;
  ctx.lineWidth = Math.max(1.2, dialR * 0.014);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, dialR * 0.22);
  ctx.lineTo(0, -dialR * 0.83);
  ctx.stroke();

  // Counterweight ring near tail
  ctx.fillStyle = logo.secondHandColor;
  ctx.beginPath();
  ctx.arc(0, dialR * 0.17, dialR * 0.032, 0, Math.PI * 2);
  ctx.fill();
  // Lume lollipop near tip
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = logo.secondHandColor;
  ctx.lineWidth = Math.max(1, dialR * 0.01);
  ctx.beginPath();
  ctx.arc(0, -dialR * 0.64, dialR * 0.025, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Center Pinion Jewel Cap
  const capGrad = ctx.createRadialGradient(cx - dialR * 0.02, cy - dialR * 0.02, 0, cx, cy, dialR * 0.068);
  capGrad.addColorStop(0, '#FFFBEB');
  capGrad.addColorStop(0.55, palette.crown);
  capGrad.addColorStop(1, '#3B2306');
  ctx.fillStyle = capGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, dialR * 0.064, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.arc(cx, cy, dialR * 0.022, 0, Math.PI * 2);
  ctx.fill();

  // 12. Subtle Anti-Reflective Domed Sapphire Crystal Glare
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, dialR * 0.99, 0, Math.PI * 2);
  ctx.clip();
  const glare = ctx.createLinearGradient(cx - dialR, cy - dialR, cx + dialR * 0.3, cy + dialR * 0.25);
  glare.addColorStop(0, 'rgba(255, 255, 255, 0.16)');
  glare.addColorStop(0.42, 'rgba(255, 255, 255, 0.04)');
  glare.addColorStop(0.45, 'rgba(255, 255, 255, 0)');
  glare.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = glare;
  ctx.beginPath();
  ctx.arc(cx, cy, dialR, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.restore();
}
