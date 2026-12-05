import { getSafePixelRatio } from '../../core/ui/appearance';
// ============================================================================
//  GRAHA TRANSIT STRIP & CINEMA-GRADE 3D NAVAGRAHA RASHI CHAKRA OBSERVATORY
//  • Photorealistic NASA-Textured 3D Geocentric Earth + 9 Live Navagrahas
//  • Engraved 24K Gold 12-Rashi Celestial Astrolabe Wheel (Localized Or/Hi/En)
//  • 100% Real-Time Sidereal Ephemeris (Rashi, DMS, Nakshatra, Pada & Motion)
//  • Interactive Hover/Click 3D Targeting Reticle + Sightline Beam + 3D/Top View
// ============================================================================
import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useI18n } from '../../localization/i18n';
import { calculatePlanetaryPositions, normalizeDegrees } from '../../core/astronomy/ephemeris';
import { NAKSHATRA_NAMES } from '../../core/panjika/panjika_engine';
import { getIstCivilDateParts, getIstClockMinutes, istInstantFromMinutes } from '../../core/astronomy/istTime';
import { observeCanvasVisibility, useVisibilitySafeInterval } from '../../core/perf/useFrameThrottle';
import { ArrowUpRight, Compass, Eye, Orbit, Pause, Play, Sparkles } from 'lucide-react';
import type { NavTab } from '../layout/NavigationBar';

const RASHIS = [
  'Mesha', 'Vrishabha', 'Mithuna', 'Karka',
  'Simha', 'Kanya', 'Tula', 'Vrischika',
  'Dhanu', 'Makara', 'Kumbha', 'Meena',
] as const;

const RASHI_DIAL_LABELS: Record<'or' | 'hi' | 'en', readonly string[]> = {
  or: ['ମେଷ', 'ବୃଷ', 'ମିଥୁନ', 'କର୍କଟ', 'ସିଂହ', 'କନ୍ୟା', 'ତୁଳା', 'ବିଛା', 'ଧନୁ', 'ମକର', 'କୁମ୍ଭ', 'ମୀନ'],
  hi: ['मेष', 'वृषभ', 'मिथुन', 'कर्क', 'सिंह', 'कन्या', 'तुला', 'वृश्चिक', 'धनु', 'मकर', 'कुंभ', 'मीन'],
  en: ['MESHA', 'VRISHABHA', 'MITHUNA', 'KARKA', 'SIMHA', 'KANYA', 'TULA', 'VRISCHIKA', 'DHANU', 'MAKARA', 'KUMBHA', 'MEENA'],
};

interface GrahaDef {
  key: string;
  field: 'sun' | 'moon' | 'mars' | 'mercury' | 'jupiter' | 'venus' | 'saturn' | 'rahu' | 'ketu';
  textureFile?: string;
  accentHex: string;
  barGradient: string;
  glowCore: string;
  glowOuter: string;
  hexColor: number;
  orbitRadius: number;
  orbSize: number;
  tiltZ: number;
  spinSpeed: number;
  hasSaturnRing?: boolean;
  shadowNode?: 'rahu' | 'ketu';
}

const GRAHAS: GrahaDef[] = [
  {
    key: 'Surya',
    field: 'sun',
    textureFile: 'sun.jpg',
    accentHex: '#FBBF24',
    barGradient: 'linear-gradient(90deg, #F59E0B, #FDE68A)',
    glowCore: 'rgba(255, 224, 130, 0.95)',
    glowOuter: 'rgba(245, 130, 11, 0)',
    hexColor: 0xffc857,
    orbitRadius: 0.56,
    orbSize: 0.148,
    tiltZ: 0.04,
    spinSpeed: 0.38,
  },
  {
    key: 'Chandra',
    field: 'moon',
    textureFile: 'moon_1024.jpg',
    accentHex: '#BAE6FD',
    barGradient: 'linear-gradient(90deg, #38BDF8, #E0F2FE)',
    glowCore: 'rgba(224, 242, 254, 0.85)',
    glowOuter: 'rgba(56, 189, 248, 0)',
    hexColor: 0xdbeafe,
    orbitRadius: 0.76,
    orbSize: 0.102,
    tiltZ: 0.03,
    spinSpeed: 0.55,
  },
  {
    key: 'Mangala',
    field: 'mars',
    textureFile: 'mars.jpg',
    accentHex: '#FB7185',
    barGradient: 'linear-gradient(90deg, #DC2626, #FDA4AF)',
    glowCore: 'rgba(251, 113, 133, 0.8)',
    glowOuter: 'rgba(220, 38, 38, 0)',
    hexColor: 0xef5b4f,
    orbitRadius: 0.94,
    orbSize: 0.098,
    tiltZ: -0.02,
    spinSpeed: 0.62,
  },
  {
    key: 'Budha',
    field: 'mercury',
    textureFile: 'mercury.jpg',
    accentHex: '#34D399',
    barGradient: 'linear-gradient(90deg, #059669, #6EE7B7)',
    glowCore: 'rgba(110, 231, 183, 0.78)',
    glowOuter: 'rgba(16, 185, 129, 0)',
    hexColor: 0x34d399,
    orbitRadius: 1.11,
    orbSize: 0.088,
    tiltZ: 0.05,
    spinSpeed: 0.72,
  },
  {
    key: 'Guru',
    field: 'jupiter',
    textureFile: 'jupiter.jpg',
    accentHex: '#FDE047',
    barGradient: 'linear-gradient(90deg, #D97706, #FEF08A)',
    glowCore: 'rgba(254, 240, 138, 0.82)',
    glowOuter: 'rgba(217, 119, 6, 0)',
    hexColor: 0xfacc15,
    orbitRadius: 1.29,
    orbSize: 0.142,
    tiltZ: -0.03,
    spinSpeed: 0.85,
  },
  {
    key: 'Shukra',
    field: 'venus',
    textureFile: 'venus.jpg',
    accentHex: '#67E8F9',
    barGradient: 'linear-gradient(90deg, #06B6D4, #CFFAFE)',
    glowCore: 'rgba(165, 243, 252, 0.82)',
    glowOuter: 'rgba(8, 145, 178, 0)',
    hexColor: 0x67e8f9,
    orbitRadius: 1.46,
    orbSize: 0.106,
    tiltZ: 0.02,
    spinSpeed: -0.35,
  },
  {
    key: 'Shani',
    field: 'saturn',
    textureFile: 'saturn.jpg',
    accentHex: '#A5B4FC',
    barGradient: 'linear-gradient(90deg, #4F46E5, #C7D2FE)',
    glowCore: 'rgba(199, 210, 254, 0.8)',
    glowOuter: 'rgba(79, 70, 229, 0)',
    hexColor: 0x93a8ff,
    orbitRadius: 1.65,
    orbSize: 0.122,
    tiltZ: -0.04,
    spinSpeed: 0.78,
    hasSaturnRing: true,
  },
  {
    key: 'Rahu',
    field: 'rahu',
    accentHex: '#C084FC',
    barGradient: 'linear-gradient(90deg, #7E22CE, #E9D5FF)',
    glowCore: 'rgba(216, 180, 254, 0.92)',
    glowOuter: 'rgba(126, 34, 206, 0)',
    hexColor: 0xc084fc,
    orbitRadius: 1.82,
    orbSize: 0.095,
    tiltZ: 0.03,
    spinSpeed: -0.65,
    shadowNode: 'rahu',
  },
  {
    key: 'Ketu',
    field: 'ketu',
    accentHex: '#FB923C',
    barGradient: 'linear-gradient(90deg, #C2410C, #FED7AA)',
    glowCore: 'rgba(253, 186, 116, 0.92)',
    glowOuter: 'rgba(194, 65, 12, 0)',
    hexColor: 0xfb923c,
    orbitRadius: 1.82,
    orbSize: 0.095,
    tiltZ: -0.03,
    spinSpeed: -0.65,
    shadowNode: 'ketu',
  },
];

// ── Procedural High-DPI Textures for WebGL ──────────────────────────────────

function createGlowTexture(inner: string, mid: string, outer: string, size = 128): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const half = size / 2;
  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0, inner);
  grad.addColorStop(0.28, mid);
  grad.addColorStop(0.62, outer.replace(/,\s*0\)$/, ', 0.22)'));
  grad.addColorStop(1, outer);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

function createSolarCoronaTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const cx = size / 2;
  const cy = size / 2;

  // Radiant core bloom
  const base = ctx.createRadialGradient(cx, cy, 4, cx, cy, cx);
  base.addColorStop(0, 'rgba(255, 252, 230, 1)');
  base.addColorStop(0.18, 'rgba(255, 214, 102, 0.92)');
  base.addColorStop(0.42, 'rgba(245, 145, 18, 0.45)');
  base.addColorStop(0.75, 'rgba(217, 70, 12, 0.12)');
  base.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);

  // Delicate solar prominence rays
  ctx.save();
  ctx.translate(cx, cy);
  for (let i = 0; i < 24; i++) {
    const angle = (i * Math.PI * 2) / 24;
    const len = i % 2 === 0 ? cx * 0.92 : cx * 0.68;
    ctx.rotate(angle);
    const rg = ctx.createLinearGradient(0, 0, len, 0);
    rg.addColorStop(0, 'rgba(255, 236, 179, 0.42)');
    rg.addColorStop(0.55, 'rgba(251, 146, 60, 0.14)');
    rg.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.moveTo(0, -3.5);
    ctx.lineTo(len, 0);
    ctx.lineTo(0, 3.5);
    ctx.closePath();
    ctx.fill();
    ctx.rotate(-angle);
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

function createSaturnRingTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  const cx = size / 2;
  const cy = size / 2;
  const maxR = size / 2;
  // RingGeometry innerR/outerR ratio = 1.38 / 2.48 = 0.556
  const grad = ctx.createRadialGradient(cx, cy, maxR * 0.54, cx, cy, maxR);
  grad.addColorStop(0.0, 'rgba(203, 186, 152, 0.0)');
  grad.addColorStop(0.08, 'rgba(182, 165, 134, 0.32)'); // C Ring
  grad.addColorStop(0.22, 'rgba(246, 224, 176, 0.88)'); // B Ring inner
  grad.addColorStop(0.45, 'rgba(255, 240, 200, 0.95)'); // B Ring bright peak
  grad.addColorStop(0.60, 'rgba(222, 196, 146, 0.72)');
  grad.addColorStop(0.66, 'rgba(18, 20, 38, 0.12)'); // Cassini Division
  grad.addColorStop(0.71, 'rgba(218, 198, 162, 0.68)'); // A Ring
  grad.addColorStop(0.84, 'rgba(235, 218, 185, 0.56)');
  grad.addColorStop(0.88, 'rgba(20, 22, 40, 0.18)'); // Encke Gap
  grad.addColorStop(0.93, 'rgba(208, 190, 158, 0.44)');
  grad.addColorStop(1.0, 'rgba(180, 160, 130, 0.0)');

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, maxR, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

function createShadowNodeTexture(kind: 'rahu' | 'ketu'): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  const baseGrad = ctx.createLinearGradient(0, 0, 256, 128);
  if (kind === 'rahu') {
    baseGrad.addColorStop(0, '#130926');
    baseGrad.addColorStop(0.45, '#3b1578');
    baseGrad.addColorStop(0.7, '#1d0d3d');
    baseGrad.addColorStop(1, '#581c87');
  } else {
    baseGrad.addColorStop(0, '#1f0d06');
    baseGrad.addColorStop(0.45, '#7c2d12');
    baseGrad.addColorStop(0.7, '#2c1108');
    baseGrad.addColorStop(1, '#b45309');
  }
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, 256, 128);

  // Swirling celestial bands
  for (let i = 0; i < 16; i++) {
    ctx.beginPath();
    const y0 = (i / 16) * 128;
    ctx.moveTo(0, y0);
    for (let x = 0; x <= 256; x += 16) {
      const wave = Math.sin((x / 256) * Math.PI * 4 + i * 0.9) * 8;
      ctx.lineTo(x, y0 + wave);
    }
    ctx.strokeStyle =
      kind === 'rahu'
        ? `rgba(216, 180, 254, ${0.14 + (i % 3) * 0.08})`
        : `rgba(253, 186, 116, ${0.16 + (i % 3) * 0.08})`;
    ctx.lineWidth = 2.2;
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a crisp 1024×1024 24K Gold & Midnight-Sapphire Engraved 12-Rashi Astrolabe Ring.
 * Maps 1-to-1 with Three.js RingGeometry(1.94, 2.38, 128, 1):
 * angle θ (rad, counter-clockwise from +X) -> canvas (cx + r*cos(θ), cy - r*sin(θ))
 */
function createZodiacAstrolabeTexture(
  language: 'or' | 'hi' | 'en',
  innerR: number,
  outerR: number
): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const size = 1024;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  const cx = size / 2;
  const cy = size / 2;
  const outerPx = size / 2;
  const innerPx = outerPx * (innerR / outerR);
  const midPx = (innerPx + outerPx) / 2;

  ctx.clearRect(0, 0, size, size);

  // Subtle metallic obsidian-sapphire ring plate with champagne-gold bevel sheen
  const plateGrad = ctx.createRadialGradient(cx, cy, innerPx, cx, cy, outerPx);
  plateGrad.addColorStop(0.0, 'rgba(245, 190, 75, 0.55)');
  plateGrad.addColorStop(0.06, 'rgba(13, 22, 52, 0.94)');
  plateGrad.addColorStop(0.5, 'rgba(10, 17, 42, 0.92)');
  plateGrad.addColorStop(0.92, 'rgba(20, 31, 66, 0.95)');
  plateGrad.addColorStop(1.0, 'rgba(251, 204, 96, 0.72)');

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, outerPx - 1, 0, Math.PI * 2);
  ctx.arc(cx, cy, innerPx + 1, 0, Math.PI * 2, true);
  ctx.fillStyle = plateGrad;
  ctx.fill();
  ctx.restore();

  // Concentric engraved hairline gold tracks
  const drawCircle = (r: number, color: string, lw: number) => {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = color;
    ctx.lineWidth = lw;
    ctx.stroke();
  };
  drawCircle(outerPx - 3, 'rgba(253, 224, 130, 0.85)', 3);
  drawCircle(outerPx - 14, 'rgba(245, 185, 72, 0.35)', 1.2);
  drawCircle(innerPx + 12, 'rgba(245, 185, 72, 0.32)', 1.2);
  drawCircle(innerPx + 3, 'rgba(253, 224, 130, 0.75)', 2.5);

  // 360 precision degree ticks along inner rim
  for (let deg = 0; deg < 360; deg += 2) {
    const rad = (deg * Math.PI) / 180;
    const isHouse = deg % 30 === 0;
    const isTen = deg % 10 === 0;
    const r0 = innerPx + 4;
    const r1 = isHouse ? outerPx - 4 : isTen ? innerPx + 17 : innerPx + 10;

    ctx.beginPath();
    ctx.moveTo(cx + r0 * Math.cos(rad), cy - r0 * Math.sin(rad));
    ctx.lineTo(cx + r1 * Math.cos(rad), cy - r1 * Math.sin(rad));
    ctx.strokeStyle = isHouse
      ? 'rgba(251, 211, 114, 0.82)'
      : isTen
      ? 'rgba(245, 195, 92, 0.42)'
      : 'rgba(148, 163, 184, 0.24)';
    ctx.lineWidth = isHouse ? 2.4 : isTen ? 1.5 : 1;
    ctx.stroke();
  }

  // Engraved Localized 12 Rashi Names centered in each 30° sector
  const labels = RASHI_DIAL_LABELS[language];
  const fontSize = language === 'en' ? 19 : 23;
  ctx.font = `700 ${fontSize}px "Noto Sans Oriya", "Noto Sans Devanagari", "Inter", system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  for (let i = 0; i < 12; i++) {
    const midRad = ((i * 30 + 15) * Math.PI) / 180;
    const tx = cx + (midPx + 3) * Math.cos(midRad);
    const ty = cy - (midPx + 3) * Math.sin(midRad);

    ctx.save();
    ctx.translate(tx, ty);
    // Align text tangentially around the wheel (keep bottom half readable)
    let rot = -midRad + Math.PI / 2;
    if (midRad > Math.PI && midRad < Math.PI * 2) {
      rot += Math.PI;
    }
    ctx.rotate(rot);

    // Subtle warm golden embossed glow
    ctx.shadowColor = 'rgba(251, 191, 36, 0.55)';
    ctx.shadowBlur = 8;
    ctx.fillStyle = '#FEF0C7';
    ctx.fillText(labels[i], 0, 0);
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

// ── Photorealistic Miniature Planetary Orb for Cards (Zero Emojis!) ─────────

const TEXTURE_BASE =
  ((import.meta as unknown as { env?: { BASE_URL?: string } }).env?.BASE_URL || '/');

const GrahaOrbPreview: React.FC<{ graha: GrahaDef; size?: number; active?: boolean }> = ({
  graha,
  size = 38,
  active = false,
}) => {
  const texUrl = graha.textureFile ? `${TEXTURE_BASE}textures/${graha.textureFile}` : null;

  if (graha.shadowNode) {
    const isRahu = graha.shadowNode === 'rahu';
    return (
      <div
        className="relative shrink-0 flex items-center justify-center"
        style={{ width: size, height: size }}
      >
        {/* Outer cosmic eclipse corona */}
        <div
          className="absolute inset-0 rounded-full transition-transform duration-300"
          style={{
            background: isRahu
              ? 'radial-gradient(circle, rgba(168,85,247,0.45) 45%, rgba(126,34,206,0) 76%)'
              : 'radial-gradient(circle, rgba(251,146,60,0.48) 45%, rgba(194,65,12,0) 76%)',
            transform: active ? 'scale(1.22)' : 'scale(1.06)',
          }}
        />
        {/* Eclipse dark core + diamond luminous ring */}
        <div
          className="relative rounded-full overflow-hidden"
          style={{
            width: size * 0.78,
            height: size * 0.78,
            background: isRahu
              ? 'radial-gradient(circle at 32% 30%, #4c1d95 0%, #170930 58%, #070312 100%)'
              : 'radial-gradient(circle at 32% 30%, #9a3412 0%, #2b0f06 58%, #0c0402 100%)',
            boxShadow: isRahu
              ? '0 0 0 1.5px rgba(216,180,254,0.82), 0 0 12px rgba(168,85,247,0.65), inset 3px -3px 6px rgba(192,132,252,0.35)'
              : '0 0 0 1.5px rgba(254,215,170,0.85), 0 0 12px rgba(251,146,60,0.65), inset 3px -3px 6px rgba(251,146,60,0.4)',
          }}
        >
          {/* Diamond eclipse glint */}
          <span
            className="absolute rounded-full"
            style={{
              width: 5,
              height: 5,
              top: 3,
              right: 4,
              background: '#FFFFFF',
              boxShadow: isRahu
                ? '0 0 6px 2px rgba(233,213,255,0.95)'
                : '0 0 6px 2px rgba(254,215,170,0.95)',
            }}
          />
        </div>
      </div>
    );
  }

  const orbPx = graha.hasSaturnRing ? size * 0.64 : size * 0.8;

  return (
    <div
      className="relative shrink-0 flex items-center justify-center"
      style={{ width: size, height: size }}
    >
      {/* Ambient planetary glow */}
      <div
        className="absolute inset-0 rounded-full transition-transform duration-300"
        style={{
          background: `radial-gradient(circle, ${graha.accentHex}44 30%, transparent 72%)`,
          transform: active ? 'scale(1.25)' : 'scale(1.04)',
        }}
      />

      {/* Saturn back ring */}
      {graha.hasSaturnRing && (
        <div
          className="pointer-events-none absolute rounded-full"
          style={{
            width: size * 1.18,
            height: size * 0.42,
            border: '2.5px solid rgba(246, 224, 176, 0.78)',
            boxShadow: '0 0 6px rgba(246, 224, 176, 0.35)',
            transform: 'rotate(-24deg)',
          }}
        />
      )}

      {/* Photorealistic NASA-textured 3D-shaded spherical orb */}
      <div
        className="relative rounded-full overflow-hidden"
        style={{
          width: orbPx,
          height: orbPx,
          backgroundColor: '#0f172a',
          backgroundImage: texUrl ? `url("${texUrl}")` : undefined,
          backgroundSize: '185% 100%',
          backgroundPosition: graha.field === 'sun' ? '50% 50%' : '35% 50%',
          boxShadow:
            graha.field === 'sun'
              ? '0 0 14px rgba(251, 191, 36, 0.75), inset -3px -3px 7px rgba(180, 60, 0, 0.55), inset 3px 3px 6px rgba(255, 250, 210, 0.7)'
              : `0 0 10px ${graha.accentHex}40, inset -6px -5px 10px rgba(2, 6, 23, 0.82), inset 3px 3px 6px rgba(255, 255, 255, 0.25)`,
        }}
      />

      {/* Saturn front ring arc overlay */}
      {graha.hasSaturnRing && (
        <div
          className="pointer-events-none absolute rounded-full"
          style={{
            width: size * 1.18,
            height: size * 0.42,
            border: '2.5px solid transparent',
            borderBottomColor: 'rgba(255, 236, 188, 0.92)',
            borderLeftColor: 'rgba(235, 210, 155, 0.65)',
            transform: 'rotate(-24deg)',
          }}
        />
      )}
    </div>
  );
};

// ── Main Component ──────────────────────────────────────────────────────────

interface Props {
  selectedDate?: string;
  sunrise?: string;
  onNavigate?: (tab: NavTab) => void;
}

export const GrahaTransitStrip: React.FC<Props> = ({ selectedDate, sunrise, onNavigate }) => {
  const { language, formatNumber, tRashi, tGraha, tNakshatra } = useI18n();
  const L = (or: string, hi: string, en: string) =>
    language === 'or' ? or : language === 'hi' ? hi : en;

  const [liveNow, setLiveNow] = useState<Date>(() => new Date());
  useEffect(() => {
    setLiveNow(new Date());
  }, [selectedDate]);
  const [selectedKey, setSelectedKey] = useState<string>('Surya');
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'3d' | 'top'>('3d');
  const [autoOrbit, setAutoOrbit] = useState<boolean>(true);

  const isViewingToday = useMemo(() => {
    if (!selectedDate) return true;
    const istToday = getIstCivilDateParts(liveNow);
    const todayIso = `${istToday.year}-${String(istToday.month + 1).padStart(2, '0')}-${String(istToday.day).padStart(2, '0')}`;
    return selectedDate === todayIso;
  }, [selectedDate, liveNow]);

  useVisibilitySafeInterval(() => setLiveNow(new Date()), isViewingToday ? 30000 : null);

  const evalDate = useMemo(() => {
    if (isViewingToday || !selectedDate) return liveNow;
    const [y, m, d] = selectedDate.split('-').map(Number);
    if (!y || !m || !d) return liveNow;
    // Anchor historical/future date to local Sunrise (not today's live wall clock!)
    let srMin = 360;
    const srMatch = sunrise?.match(/(\d+):(\d+)\s*(AM|PM)/i);
    if (srMatch) {
      let h = parseInt(srMatch[1], 10) % 12;
      if (srMatch[3].toUpperCase() === 'PM') h += 12;
      srMin = h * 60 + parseInt(srMatch[2], 10);
    }
    return istInstantFromMinutes({ year: y, month: m - 1, day: d }, srMin);
  }, [isViewingToday, selectedDate, sunrise, liveNow]);

  const positions = useMemo(() => calculatePlanetaryPositions(evalDate), [evalDate]);

  // Precompute 100% real sidereal telemetry for all 9 Grahas
  const telemetry = useMemo(() => {
    const retroMap = positions.isRetrograde as Record<string, boolean> | undefined;
    return GRAHAS.map((g) => {
      const raw = positions[g.field] ?? 0;
      const norm = normalizeDegrees(raw);
      const rashiIdx = Math.floor(norm / 30) % 12;
      const degInRashi = norm % 30;
      const degWhole = Math.floor(degInRashi);
      const minFloat = (degInRashi - degWhole) * 60;
      const arcMin = Math.floor(minFloat);
      const arcSec = Math.floor((minFloat - arcMin) * 60);
      const transitPct = Math.max(2, Math.min(100, (degInRashi / 30) * 100));

      const nakSpan = 360 / 27;
      const nakExact = norm / nakSpan;
      const nakIdx = Math.floor(nakExact) % 27;
      const nakPada = Math.floor((nakExact - Math.floor(nakExact)) * 4) + 1;

      // Mean Lunar Nodes (Rahu & Ketu) always move retrograde astronomically & in Vedic Jyotisha
      const isRetro =
        g.field === 'rahu' || g.field === 'ketu' ? true : Boolean(retroMap?.[g.field]);

      return {
        graha: g,
        norm,
        rashiIdx,
        rashiKey: RASHIS[rashiIdx],
        degInRashi,
        degWhole,
        arcMin,
        arcSec,
        transitPct,
        nakKey: NAKSHATRA_NAMES[nakIdx],
        nakPada,
        isRetro,
      };
    });
  }, [positions]);

  const activeKey = hoveredKey || selectedKey;
  const activeIdx = useMemo(() => {
    const idx = GRAHAS.findIndex((g) => g.key === activeKey);
    return idx >= 0 ? idx : 0;
  }, [activeKey]);
  const activeEntry = telemetry[activeIdx];

  // Shared refs read synchronously by WebGL animation loop without re-creating scene
  const mountRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef({ active: false, lastX: 0, lastY: 0 });
  const rotRef = useRef({ x: 0.66, y: 0.08, zSpin: 0 });
  const targetViewRef = useRef<'3d' | 'top'>('3d');
  const autoOrbitRef = useRef<boolean>(true);
  const activeIdxRef = useRef<number>(0);
  const lonRef = useRef<number[]>([]);

  lonRef.current = telemetry.map((t) => t.norm);
  targetViewRef.current = viewMode;
  autoOrbitRef.current = autoOrbit;
  activeIdxRef.current = activeIdx;

  // Ref for zodiac ring material so language switches update engraved dial seamlessly
  const zodiacMatRef = useRef<THREE.MeshBasicMaterial | null>(null);
  const zodiacTexRef = useRef<THREE.CanvasTexture | null>(null);

  useEffect(() => {
    if (!zodiacMatRef.current) return;
    const nextTex = createZodiacAstrolabeTexture(language, 1.94, 2.40);
    if (!nextTex) return;
    zodiacTexRef.current?.dispose();
    zodiacTexRef.current = nextTex;
    zodiacMatRef.current.map = nextTex;
    zodiacMatRef.current.needsUpdate = true;
  }, [language]);

  // Main Photorealistic Three.js Geocentric Navagraha Observatory Scene
  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    const width = mount.clientWidth || 360;
    const height = mount.clientHeight || 360;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(39, width / height, 0.1, 100);
    const updateCameraFit = (w: number, h: number) => {
      const aspect = Math.max(0.5, w / Math.max(1, h));
      camera.aspect = aspect;
      const fitRadius = 2.24;
      const vFov = (camera.fov * Math.PI) / 180;
      const hFov = 2 * Math.atan(Math.tan(vFov / 2) * aspect);
      const distV = fitRadius / Math.tan(vFov / 2);
      const distH = fitRadius / Math.tan(hFov / 2);
      camera.position.set(0, 0, Math.max(distV, distH));
      camera.lookAt(0, 0, 0);
      camera.updateProjectionMatrix();
    };
    updateCameraFit(width, height);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }
    renderer.setSize(width, height);
    renderer.setPixelRatio(getSafePixelRatio(1.75));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    mount.innerHTML = '';
    mount.appendChild(renderer.domElement);

    const disposables: Array<{ dispose: () => void }> = [];
    const trackDisp = <T extends { dispose: () => void }>(item: T): T => {
      disposables.push(item);
      return item;
    };

    const texLoader = new THREE.TextureLoader();
    const loadTex = (file: string, srgb = true): THREE.Texture => {
      const t = texLoader.load(`${TEXTURE_BASE}textures/${file}`);
      if (srgb) t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 4;
      return trackDisp(t);
    };

    // 1. Deep Cosmic Parallax Starfield (soft additive glow points, never square blocks)
    const starTex = createGlowTexture('#FFFFFF', 'rgba(219, 234, 254, 0.8)', 'rgba(0,0,0,0)', 64);
    if (starTex) trackDisp(starTex);

    const starCount = 260;
    const starPositions = new Float32Array(starCount * 3);
    const starColors = new Float32Array(starCount * 3);
    const palette = [
      new THREE.Color('#FEF3C7'),
      new THREE.Color('#BAE6FD'),
      new THREE.Color('#FFFFFF'),
      new THREE.Color('#DDD6FE'),
    ];
    for (let i = 0; i < starCount; i++) {
      // Deterministic golden-angle spherical distribution (zero random flicker on re-mount)
      const phi = Math.acos(1 - (2 * (i + 0.5)) / starCount);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      const rad = 4.6 + ((i * 37) % 100) * 0.045;
      starPositions[i * 3] = rad * Math.sin(phi) * Math.cos(theta);
      starPositions[i * 3 + 1] = rad * Math.sin(phi) * Math.sin(theta);
      starPositions[i * 3 + 2] = rad * Math.cos(phi) - 1.4;
      const c = palette[i % palette.length];
      starColors[i * 3] = c.r;
      starColors[i * 3 + 1] = c.g;
      starColors[i * 3 + 2] = c.b;
    }
    const starGeo = trackDisp(new THREE.BufferGeometry());
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(starColors, 3));
    const starMat = trackDisp(
      new THREE.PointsMaterial({
        size: 0.14,
        map: starTex || undefined,
        vertexColors: true,
        transparent: true,
        opacity: 0.82,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    const starField = new THREE.Points(starGeo, starMat);
    scene.add(starField);

    // 1b. Deep Galactic Nebula Backdrop & Orbiting Nakshatra Stardust Belt
    const nebulaTex = createGlowTexture(
      'rgba(56, 189, 248, 0.22)',
      'rgba(99, 102, 241, 0.13)',
      'rgba(0, 0, 0, 0)',
      256
    );
    if (nebulaTex) {
      trackDisp(nebulaTex);
      const nebulaPlane = new THREE.Mesh(
        trackDisp(new THREE.PlaneGeometry(9.6, 9.6)),
        trackDisp(
          new THREE.MeshBasicMaterial({
            map: nebulaTex,
            transparent: true,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          })
        )
      );
      nebulaPlane.position.set(0, 0, -2.35);
      scene.add(nebulaPlane);
    }

    // 2. Main Tilted Geocentric Orrery System Group
    const systemGroup = new THREE.Group();
    scene.add(systemGroup);

    const dustCount = 190;
    const dustPositions = new Float32Array(dustCount * 3);
    const dustColors = new Float32Array(dustCount * 3);
    const dustPalette = [new THREE.Color('#fde68a'), new THREE.Color('#7dd3fc'), new THREE.Color('#f59e0b')];
    for (let i = 0; i < dustCount; i++) {
      const ang = ((i * 137.508) % 360) * (Math.PI / 180);
      const r = 1.66 + ((i * 29) % 100) * 0.0032;
      dustPositions[i * 3] = Math.cos(ang) * r;
      dustPositions[i * 3 + 1] = Math.sin(ang) * r;
      dustPositions[i * 3 + 2] = (((i * 17) % 21) - 10) * 0.007;
      const dc = dustPalette[i % dustPalette.length];
      dustColors[i * 3] = dc.r;
      dustColors[i * 3 + 1] = dc.g;
      dustColors[i * 3 + 2] = dc.b;
    }
    const dustGeo = trackDisp(new THREE.BufferGeometry());
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
    dustGeo.setAttribute('color', new THREE.BufferAttribute(dustColors, 3));
    const dustMat = trackDisp(
      new THREE.PointsMaterial({
        size: 0.068,
        map: starTex || undefined,
        vertexColors: true,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    const nakshatraDustBelt = new THREE.Points(dustGeo, dustMat);
    systemGroup.add(nakshatraDustBelt);

    // 3. Center Geocentric Earth (Prithvi — Astronomical Center of Vedic Sidereal Ecliptic)
    const earthGroup = new THREE.Group();
    const earthDayTex = loadTex('earth_day_4096.jpg', true);
    const earthSpecTex = loadTex('earth_specular_2048.jpg', false);
    const earthCloudTex = loadTex('earth_clouds_1024.png', true);

    const earthMesh = new THREE.Mesh(
      trackDisp(new THREE.SphereGeometry(0.275, 42, 42)),
      trackDisp(
        new THREE.MeshPhongMaterial({
          map: earthDayTex,
          specularMap: earthSpecTex,
          specular: new THREE.Color(0x60a5fa),
          shininess: 22,
          emissive: new THREE.Color(0x0c2454),
          emissiveIntensity: 0.32,
        })
      )
    );
    // Align Earth axis nicely so continents spin cleanly
    earthMesh.rotation.x = Math.PI / 2;
    earthGroup.add(earthMesh);

    const cloudMesh = new THREE.Mesh(
      trackDisp(new THREE.SphereGeometry(0.285, 36, 36)),
      trackDisp(
        new THREE.MeshStandardMaterial({
          map: earthCloudTex,
          transparent: true,
          opacity: 0.42,
          depthWrite: false,
          roughness: 0.9,
        })
      )
    );
    cloudMesh.rotation.x = Math.PI / 2;
    earthGroup.add(cloudMesh);

    // Sapphire Atmosphere Fresnel Glow around Earth
    const earthGlowTex = createGlowTexture(
      'rgba(186, 230, 253, 0.72)',
      'rgba(56, 189, 248, 0.35)',
      'rgba(14, 165, 233, 0)',
      128
    );
    if (earthGlowTex) {
      trackDisp(earthGlowTex);
      const earthHalo = new THREE.Sprite(
        trackDisp(
          new THREE.SpriteMaterial({
            map: earthGlowTex,
            transparent: true,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          })
        )
      );
      earthHalo.scale.set(0.86, 0.86, 1);
      earthGroup.add(earthHalo);
    }

    // Delicate 24K Gold Celestial Meridian Ring cradling Earth
    const earthMeridian = new THREE.Mesh(
      trackDisp(new THREE.TorusGeometry(0.355, 0.007, 10, 64)),
      trackDisp(
        new THREE.MeshStandardMaterial({
          color: 0xfcd34d,
          emissive: 0xb45309,
          emissiveIntensity: 0.45,
          metalness: 0.88,
          roughness: 0.22,
        })
      )
    );
    earthGroup.add(earthMeridian);
    systemGroup.add(earthGroup);

    // 4. Engraved 24K Brushed-Gold 12-Rashi Celestial Astrolabe Wheel
    const ZODIAC_INNER = 1.94;
    const ZODIAC_OUTER = 2.40;
    const zodiacTex = createZodiacAstrolabeTexture(language, ZODIAC_INNER, ZODIAC_OUTER);
    zodiacTexRef.current = zodiacTex;

    const zodiacMat = trackDisp(
      new THREE.MeshBasicMaterial({
        map: zodiacTex || undefined,
        transparent: true,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    zodiacMatRef.current = zodiacMat;

    const zodiacDial = new THREE.Mesh(
      trackDisp(new THREE.RingGeometry(ZODIAC_INNER, ZODIAC_OUTER, 128, 1)),
      zodiacMat
    );
    systemGroup.add(zodiacDial);

    // Metallic Double Bevel Gold Astrolabe Rims
    const goldMetalMat = trackDisp(
      new THREE.MeshStandardMaterial({
        color: 0xfde68a,
        emissive: 0xb45309,
        emissiveIntensity: 0.42,
        metalness: 0.88,
        roughness: 0.24,
      })
    );
    const outerRim = new THREE.Mesh(
      trackDisp(new THREE.TorusGeometry(ZODIAC_OUTER + 0.015, 0.022, 16, 128)),
      goldMetalMat
    );
    const innerRim = new THREE.Mesh(
      trackDisp(new THREE.TorusGeometry(ZODIAC_INNER - 0.008, 0.014, 12, 128)),
      goldMetalMat
    );
    const outerFiligreeRing = new THREE.Mesh(
      trackDisp(new THREE.TorusGeometry(ZODIAC_OUTER + 0.085, 0.0065, 10, 128)),
      trackDisp(
        new THREE.MeshBasicMaterial({
          color: 0x38bdf8,
          transparent: true,
          opacity: 0.38,
        })
      )
    );
    outerFiligreeRing.position.z = -0.025;
    const earthChakraRing = new THREE.Mesh(
      trackDisp(new THREE.TorusGeometry(0.54, 0.0045, 8, 64)),
      trackDisp(
        new THREE.MeshBasicMaterial({
          color: 0x38bdf8,
          transparent: true,
          opacity: 0.34,
        })
      )
    );
    systemGroup.add(outerRim, innerRim, outerFiligreeRing, earthChakraRing);

    // 12 Gleaming Cardinal Cusp Gemstones + Subtle Ecliptic Sector Dividers
    const gemGeo = trackDisp(new THREE.SphereGeometry(0.036, 14, 14));
    const spokeGeo = trackDisp(new THREE.CylinderGeometry(0.0032, 0.0032, 1.54, 6));
    const spokeMat = trackDisp(
      new THREE.MeshBasicMaterial({
        color: 0xf5c056,
        transparent: true,
        opacity: 0.17,
      })
    );
    for (let i = 0; i < 12; i++) {
      const a = (i * 30 * Math.PI) / 180;
      const spoke = new THREE.Mesh(spokeGeo, spokeMat);
      spoke.position.set(Math.cos(a) * 1.16, Math.sin(a) * 1.16, -0.004);
      spoke.rotation.z = a - Math.PI / 2;
      systemGroup.add(spoke);

      const gem = new THREE.Mesh(gemGeo, goldMetalMat);
      gem.position.set(Math.cos(a) * (ZODIAC_OUTER + 0.015), Math.sin(a) * (ZODIAC_OUTER + 0.015), 0.022);
      systemGroup.add(gem);
    }

    // 5. Concentric Orbit Tracks, Comet Wakes & 9 Photorealistic Textured 3D Navagrahas
    const orbitTrackMats: THREE.MeshBasicMaterial[] = [];
    const planetTrailMeshes: THREE.Mesh[] = [];
    const planetTrailMats: THREE.MeshBasicMaterial[] = [];
    const planetGroups: THREE.Group[] = [];
    const planetSpinMeshes: THREE.Mesh[] = [];
    const planetGlowSprites: THREE.Sprite[] = [];

    const saturnRingTex = createSaturnRingTexture();
    if (saturnRingTex) trackDisp(saturnRingTex);
    const solarCoronaTex = createSolarCoronaTexture();
    if (solarCoronaTex) trackDisp(solarCoronaTex);

    // Real Dynamic PointLight moving with Surya's live 3D position!
    const suryaLight = new THREE.PointLight(0xffd782, 4.2, 11.5);
    systemGroup.add(suryaLight);

    for (let i = 0; i < GRAHAS.length; i++) {
      const g = GRAHAS[i];

      // Subtle Orbital Track (Rahu & Ketu share the outer nodal orbit)
      if (g.field !== 'ketu') {
        const trackMat = trackDisp(
          new THREE.MeshBasicMaterial({
            color: g.hexColor,
            transparent: true,
            opacity: 0.22,
          })
        );
        const track = new THREE.Mesh(
          trackDisp(new THREE.TorusGeometry(g.orbitRadius, 0.0045, 8, 96)),
          trackMat
        );
        systemGroup.add(track);
        orbitTrackMats.push(trackMat);
      } else {
        // Ketu references Rahu's shared track material
        orbitTrackMats.push(orbitTrackMats[orbitTrackMats.length - 1]);
      }

      // Luminous 30-Degree Orbital Comet Wake Ribbon Trailing Each Graha
      const trailMat = trackDisp(
        new THREE.MeshBasicMaterial({
          color: g.hexColor,
          transparent: true,
          opacity: 0.34,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      const trailArc = new THREE.Mesh(
        trackDisp(new THREE.TorusGeometry(g.orbitRadius, 0.0085, 8, 24, Math.PI / 6)),
        trailMat
      );
      trailArc.position.z = g.tiltZ;
      systemGroup.add(trailArc);
      planetTrailMeshes.push(trailArc);
      planetTrailMats.push(trailMat);

      const pGroup = new THREE.Group();
      const sphereGeo = trackDisp(new THREE.SphereGeometry(g.orbSize, 32, 32));
      let pMat: THREE.Material;

      if (g.field === 'sun' && g.textureFile) {
        const sunTex = loadTex(g.textureFile, true);
        pMat = trackDisp(
          new THREE.MeshBasicMaterial({
            map: sunTex,
            color: 0xfff3d4,
          })
        );
      } else if (g.textureFile) {
        const pTex = loadTex(g.textureFile, true);
        pMat = trackDisp(
          new THREE.MeshStandardMaterial({
            map: pTex,
            roughness: g.field === 'moon' || g.field === 'mercury' ? 0.85 : 0.58,
            metalness: 0.08,
            emissive: new THREE.Color(g.hexColor),
            emissiveIntensity: 0.16,
          })
        );
      } else {
        const shadowTex = createShadowNodeTexture(g.shadowNode || 'rahu');
        if (shadowTex) trackDisp(shadowTex);
        pMat = trackDisp(
          new THREE.MeshStandardMaterial({
            map: shadowTex || undefined,
            roughness: 0.35,
            metalness: 0.45,
            emissive: new THREE.Color(g.hexColor),
            emissiveIntensity: 0.48,
          })
        );
      }

      const sphere = new THREE.Mesh(sphereGeo, pMat);
      sphere.rotation.x = Math.PI / 2;
      pGroup.add(sphere);

      // Volumetric Additive Halo Sprite for each planet
      if (g.field === 'sun' && solarCoronaTex) {
        const corona = new THREE.Sprite(
          trackDisp(
            new THREE.SpriteMaterial({
              map: solarCoronaTex,
              transparent: true,
              blending: THREE.AdditiveBlending,
              depthWrite: false,
              opacity: 0.92,
            })
          )
        );
        corona.scale.set(g.orbSize * 4.4, g.orbSize * 4.4, 1);
        pGroup.add(corona);
        planetGlowSprites.push(corona);
      } else {
        const glowTex = createGlowTexture('#FFFFFF', g.glowCore, g.glowOuter, 128);
        if (glowTex) trackDisp(glowTex);
        const halo = new THREE.Sprite(
          trackDisp(
            new THREE.SpriteMaterial({
              map: glowTex || undefined,
              transparent: true,
              blending: THREE.AdditiveBlending,
              depthWrite: false,
              opacity: g.shadowNode ? 0.82 : 0.52,
            })
          )
        );
        const scale = g.shadowNode ? g.orbSize * 4.0 : g.orbSize * 3.1;
        halo.scale.set(scale, scale, 1);
        pGroup.add(halo);
        planetGlowSprites.push(halo);
      }

      // Authentic Multi-Band Translucent Cassini Ring for Shani (Saturn)
      if (g.hasSaturnRing && saturnRingTex) {
        const ringGeo = trackDisp(
          new THREE.RingGeometry(g.orbSize * 1.38, g.orbSize * 2.48, 72, 1)
        );
        const ringMat = trackDisp(
          new THREE.MeshBasicMaterial({
            map: saturnRingTex,
            transparent: true,
            opacity: 0.94,
            side: THREE.DoubleSide,
            depthWrite: false,
          })
        );
        const saturnRing = new THREE.Mesh(ringGeo, ringMat);
        saturnRing.rotation.x = 0.62;
        saturnRing.rotation.y = 0.35;
        pGroup.add(saturnRing);
      }

      // Mystical Eclipse Rings around Shadow Nodes (Rahu & Ketu)
      if (g.shadowNode) {
        const eclipseRing = new THREE.Mesh(
          trackDisp(new THREE.TorusGeometry(g.orbSize * 1.48, 0.0085, 10, 48)),
          trackDisp(
            new THREE.MeshBasicMaterial({
              color: g.hexColor,
              transparent: true,
              opacity: 0.86,
            })
          )
        );
        eclipseRing.rotation.x = 0.85;
        pGroup.add(eclipseRing);
      }

      systemGroup.add(pGroup);
      planetGroups.push(pGroup);
      planetSpinMeshes.push(sphere);
    }

    // 6. Glowing 180° Rahu–Ketu Lunar Nodal Axis Line
    const nodalGeo = trackDisp(new THREE.BufferGeometry());
    nodalGeo.setAttribute(
      'position',
      new THREE.BufferAttribute(new Float32Array([0, 0, 0, 0, 0, 0]), 3)
    );
    const nodalMat = trackDisp(
      new THREE.LineBasicMaterial({
        color: 0xc084fc,
        transparent: true,
        opacity: 0.32,
      })
    );
    const nodalLine = new THREE.Line(nodalGeo, nodalMat);
    systemGroup.add(nodalLine);

    // 7. Interactive Active-Graha 3D Spotlight Reticle + Ecliptic Degree Sightline Beam
    const reticleGroup = new THREE.Group();
    const reticleOuter = new THREE.Mesh(
      trackDisp(new THREE.TorusGeometry(0.22, 0.009, 10, 56)),
      trackDisp(
        new THREE.MeshBasicMaterial({
          color: 0xfde68a,
          transparent: true,
          opacity: 0.92,
        })
      )
    );
    const reticleInner = new THREE.Mesh(
      trackDisp(new THREE.TorusGeometry(0.165, 0.0055, 8, 42)),
      trackDisp(
        new THREE.MeshBasicMaterial({
          color: 0x38bdf8,
          transparent: true,
          opacity: 0.78,
        })
      )
    );
    const hologramCone = new THREE.Mesh(
      trackDisp(new THREE.CylinderGeometry(0.015, 0.135, 0.44, 18, 1, true)),
      trackDisp(
        new THREE.MeshBasicMaterial({
          color: 0xfde68a,
          transparent: true,
          opacity: 0.22,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      )
    );
    hologramCone.rotation.x = Math.PI / 2;
    hologramCone.position.z = 0.22;
    reticleGroup.add(reticleOuter, reticleInner, hologramCone);
    systemGroup.add(reticleGroup);

    // Luminous 3D Golden Sightline Beam (CylinderGeometry avoids ANGLE 1px line cap!)
    const beamLen = ZODIAC_INNER - 0.01;
    const sightBeam = new THREE.Mesh(
      trackDisp(new THREE.CylinderGeometry(0.0085, 0.012, beamLen, 8)),
      trackDisp(
        new THREE.MeshBasicMaterial({
          color: 0xfcd34d,
          transparent: true,
          opacity: 0.72,
        })
      )
    );
    systemGroup.add(sightBeam);

    // Rim Degree Pointer Bead marking the exact active longitude on the 12-Rashi Astrolabe!
    const pointerBead = new THREE.Mesh(
      trackDisp(new THREE.SphereGeometry(0.056, 18, 18)),
      trackDisp(new THREE.MeshBasicMaterial({ color: 0xfef08a }))
    );
    systemGroup.add(pointerBead);

    // 8. Studio Celestial Lighting
    scene.add(new THREE.AmbientLight(0xdbeafe, 1.05));
    scene.add(new THREE.HemisphereLight(0xfef3c7, 0x1e293b, 0.88));
    const keyLight = new THREE.DirectionalLight(0xfff8eb, 1.45);
    keyLight.position.set(3.2, 2.4, 4.5);
    scene.add(keyLight);

    // 9. Viewport-Aware Animation Loop (0% GPU offscreen + 35 FPS idle budget for silky 144Hz+ scroll!)
    let frameId = 0;
    let isCanvasVisible = true;
    let lastDrawMs = 0;
    const clock = new THREE.Clock();

    const animate = (nowMs = performance.now()) => {
      if (!isCanvasVisible) {
        frameId = 0;
        return;
      }
      if (lastDrawMs !== 0 && nowMs - lastDrawMs < 28) {
        frameId = requestAnimationFrame(animate);
        return;
      }
      lastDrawMs = nowMs;
      const elapsed = clock.getElapsedTime();

      // Rotate Geocentric Earth, cloud deck & sacred filigree rings
      earthMesh.rotation.y = elapsed * 0.22;
      cloudMesh.rotation.y = elapsed * 0.29;
      earthMeridian.rotation.z = elapsed * 0.16;
      earthChakraRing.rotation.z = -elapsed * 0.14;
      outerFiligreeRing.rotation.z = -elapsed * 0.045;
      nakshatraDustBelt.rotation.z = elapsed * 0.032;
      starField.rotation.y = elapsed * 0.015;

      const lons = lonRef.current;
      const focusIdx = activeIdxRef.current;

      for (let i = 0; i < GRAHAS.length; i++) {
        const g = GRAHAS[i];
        const rad = ((lons[i] || 0) * Math.PI) / 180;
        const r = g.orbitRadius;
        const zBob = g.tiltZ + Math.sin(elapsed * 1.4 + i * 0.85) * 0.025;
        const px = Math.cos(rad) * r;
        const py = Math.sin(rad) * r;

        planetGroups[i].position.set(px, py, zBob);
        planetSpinMeshes[i].rotation.y = elapsed * g.spinSpeed;
        planetTrailMeshes[i].position.z = zBob;
        planetTrailMeshes[i].rotation.z = rad - Math.PI / 6;

        const isFocused = i === focusIdx;
        const targetScale = isFocused ? 1.26 : 1.0;
        const curS = planetGroups[i].scale.x;
        const nextS = curS + (targetScale - curS) * 0.12;
        planetGroups[i].scale.set(nextS, nextS, nextS);
        planetTrailMats[i].opacity = isFocused ? 0.82 : 0.28;

        // Pulse solar corona & highlight focused planetary aura
        if (g.field === 'sun') {
          suryaLight.position.set(px, py, zBob + 0.35);
          const pulse = 1 + Math.sin(elapsed * 2.4) * 0.08;
          planetGlowSprites[i].scale.set(g.orbSize * 4.8 * pulse, g.orbSize * 4.8 * pulse, 1);
        } else {
          const mat = planetGlowSprites[i].material as THREE.SpriteMaterial;
          mat.opacity = isFocused ? 0.94 : g.shadowNode ? 0.74 : 0.52;
        }
      }

      // Highlight active orbital track cleanly
      for (let i = 0; i < GRAHAS.length - 1; i++) {
        const isActiveTrack =
          i === focusIdx || (i === 7 && focusIdx === 8); // Rahu & Ketu share outer track
        orbitTrackMats[i].opacity = isActiveTrack ? 0.72 : 0.2;
      }

      // Update Rahu–Ketu 180° Nodal Axis line
      const rahuPos = planetGroups[7].position;
      const ketuPos = planetGroups[8].position;
      const nodalAttr = nodalGeo.getAttribute('position') as THREE.BufferAttribute;
      nodalAttr.setXYZ(0, rahuPos.x, rahuPos.y, rahuPos.z);
      nodalAttr.setXYZ(1, ketuPos.x, ketuPos.y, ketuPos.z);
      nodalAttr.needsUpdate = true;

      // Lock Targeting Reticle + Hologram Pillar + Sightline Beam + Rim Bead onto focused Graha
      const fp = planetGroups[focusIdx].position;
      const fRad = ((lons[focusIdx] || 0) * Math.PI) / 180;
      const fSize = GRAHAS[focusIdx].orbSize;
      reticleGroup.position.copy(fp);
      const retScale = (fSize / 0.12) * (1 + Math.sin(elapsed * 4.2) * 0.07);
      reticleGroup.scale.set(retScale, retScale, retScale);
      reticleOuter.rotation.z = elapsed * 1.1;
      reticleInner.rotation.z = -elapsed * 1.6;

      const rimX = Math.cos(fRad) * (ZODIAC_INNER - 0.01);
      const rimY = Math.sin(fRad) * (ZODIAC_INNER - 0.01);
      sightBeam.position.set(rimX * 0.5, rimY * 0.5, 0.012);
      sightBeam.rotation.z = fRad - Math.PI / 2;
      pointerBead.position.set(rimX, rimY, 0.032);

      // Smooth Camera Orientation Transition (3D Cinematic Tilt <-> Top-Down Zodiac Chart)
      if (!dragRef.current.active) {
        const targetX = targetViewRef.current === 'top' ? 0.02 : 0.66;
        rotRef.current.x += (targetX - rotRef.current.x) * 0.08;
        if (targetViewRef.current === 'top') {
          rotRef.current.y += (0 - rotRef.current.y) * 0.08;
          rotRef.current.zSpin += (0 - rotRef.current.zSpin) * 0.08;
        } else if (autoOrbitRef.current) {
          rotRef.current.y = Math.sin(elapsed * 0.28) * 0.18;
          rotRef.current.zSpin += 0.0014;
        }
      }

      systemGroup.rotation.x = -rotRef.current.x;
      systemGroup.rotation.y = rotRef.current.y;
      systemGroup.rotation.z = rotRef.current.zSpin;

      renderer.render(scene, camera);
      frameId = requestAnimationFrame(animate);
    };

    const stopVisObserver = observeCanvasVisibility(mount, (visible) => {
      isCanvasVisible = visible;
      if (visible && frameId === 0) {
        clock.getDelta();
        frameId = requestAnimationFrame(animate);
      } else if (!visible && frameId !== 0) {
        cancelAnimationFrame(frameId);
        frameId = 0;
      }
    });

    const handleResize = () => {
      if (!mount) return;
      const w = mount.clientWidth || 360;
      const h = mount.clientHeight || 360;
      updateCameraFit(w, h);
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      stopVisObserver();
      window.removeEventListener('resize', handleResize);
      if (frameId !== 0) cancelAnimationFrame(frameId);
      zodiacMatRef.current = null;
      zodiacTexRef.current?.dispose();
      zodiacTexRef.current = null;
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
    };
  }, []);

  const onPointerDown = (e: React.PointerEvent) => {
    dragRef.current = { active: true, lastX: e.clientX, lastY: e.clientY };
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.lastX;
    const dy = e.clientY - dragRef.current.lastY;
    dragRef.current.lastX = e.clientX;
    dragRef.current.lastY = e.clientY;
    rotRef.current.y += dx * 0.009;
    rotRef.current.x = Math.max(0.02, Math.min(1.18, rotRef.current.x + dy * 0.009));
  };
  const onPointerUp = () => {
    dragRef.current.active = false;
  };

  return (
    <section
      data-testid="graha-observatory-section"
      className="relative overflow-hidden rounded-3xl border border-amber-300/20 p-4 sm:p-6 shadow-[0_24px_65px_-20px_rgba(3,7,22,0.92)]"
      style={{
        background:
          'radial-gradient(ellipse 60% 55% at 22% 45%, rgba(30, 58, 138, 0.24), transparent 65%), radial-gradient(ellipse 45% 45% at 88% 15%, rgba(217, 119, 6, 0.14), transparent 60%), linear-gradient(155deg, #060b1c 0%, #09122b 52%, #050918 100%)',
      }}
    >
      {/* Subtle 24K Champagne-Gold Top Hairline Accent */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px]"
        style={{
          background:
            'linear-gradient(90deg, transparent 5%, rgba(251, 191, 36, 0.55) 35%, rgba(254, 240, 138, 0.85) 50%, rgba(251, 191, 36, 0.55) 65%, transparent 95%)',
        }}
      />

      {/* Section Header */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 mb-4 border-b border-white/[0.08] pb-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-amber-300/35 bg-amber-400/10 shadow-[0_0_18px_rgba(251,191,36,0.2)]">
            <Orbit className="h-4 w-4 text-amber-300 animate-spin-slower" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm sm:text-[0.9375rem] font-black tracking-wide text-amber-100 leading-tight">
              {isViewingToday
                ? L(
                    'ନବଗ୍ରହ ରାଶିଚକ୍ର ଓ ପ୍ରତ୍ୟକ୍ଷ ଗ୍ରହ-ସ୍ଫୁଟ',
                    'नवग्रह राशिचक्र व प्रत्यक्ष ग्रह-स्पष्ट',
                    '3D Navagraha Rashi Chakra & Live Sidereal Sputa'
                  )
                : L(
                    'ନବଗ୍ରହ ରାଶିଚକ୍ର ଓ ଉଦୟକାଳୀନ ଗ୍ରହ-ସ୍ଫୁଟ',
                    'नवग्रह राशिचक्र व सूर्योदय ग्रह-स्पष्ट',
                    '3D Navagraha Rashi Chakra & Sunrise Sidereal Sputa'
                  )}
            </h2>
            <p className="text-[0.6875rem] text-slate-400 mt-0.5">
              {isViewingToday
                ? L(
                    `${formatNumber(12)} ରାଶି ଚକ୍ରରେ ${formatNumber(9)} ଗ୍ରହଙ୍କ ପ୍ରତ୍ୟକ୍ଷ ଭ୍ରମଣ ସ୍ଥିତି`,
                    `${formatNumber(12)} राशि चक्र में ${formatNumber(9)} ग्रहों की प्रत्यक्ष स्थिति`,
                    `Real-time geocentric sidereal longitudes across ${formatNumber(12)} Vedic Rashis`
                  )
                : L(
                    `${formatNumber(12)} ରାଶି ଚକ୍ରରେ ${formatNumber(9)} ଗ୍ରହଙ୍କ ସୂର୍ଯ୍ୟୋଦୟକାଳୀନ ସ୍ଥିତି`,
                    `${formatNumber(12)} राशि चक्र में ${formatNumber(9)} ग्रहों की सूर्योदय स्थिति`,
                    `Sunrise geocentric sidereal longitudes across ${formatNumber(12)} Vedic Rashis`
                  )}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-300/25 bg-slate-950/75 px-3 py-1 text-[0.6875rem] font-bold text-cyan-200 shadow-inner">
            <Compass className="h-3.5 w-3.5 text-amber-300" />
            <span>
              {L('ଲାହିଡ଼ୀ ଅୟନାଂଶ:', 'लाहिड़ी अयनांश:', 'Lahiri Ayanamsa:')}{' '}
              <span className="font-mono text-amber-200">
                {formatNumber(positions.ayanamsa.toFixed(4))}°
              </span>
            </span>
          </span>

          {onNavigate && (
            <button
              type="button"
              data-testid="graha-bridge-cosmos"
              onClick={() => onNavigate('cosmos')}
              className="inline-flex min-h-[2.75rem] items-center gap-1 rounded-full border border-sky-400/45 bg-sky-500/15 hover:bg-sky-500/28 px-3.5 py-1.5 text-[0.6875rem] font-black text-sky-200 transition-colors cursor-pointer"
            >
              <span>🪐 {L('୩ଡି ବ୍ରହ୍ମାଣ୍ଡ ଖୋଲନ୍ତୁ', '३डी ब्रह्मांड दर्शन', '3D Cosmos Sky')}</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Main Split: Grand 3D Photorealistic Navagraha Observatory (Left) + 9 Sleek Telemetry Cards (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* LEFT: Cinema-Grade 3D Interactive Navagraha Observatory */}
        <div
          className="lg:col-span-5 relative flex flex-col justify-between rounded-2xl border border-amber-300/25 overflow-hidden shadow-[inset_0_0_50px_rgba(3,7,20,0.9)]"
          style={{
            background:
              'radial-gradient(circle at 50% 45%, rgba(30, 58, 138, 0.28) 0%, rgba(7, 13, 34, 0.94) 58%, #040714 100%)',
          }}
        >
          {/* Floating Top HUD */}
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5 px-3 pt-3">
            <div className="inline-flex items-center gap-1.5 min-w-0 rounded-full border border-amber-300/30 bg-slate-950/80 backdrop-blur-md px-2.5 py-1 text-[0.6875rem] font-bold text-amber-200">
              {isViewingToday && <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse shrink-0" />}
              <Sparkles className="h-3 w-3 text-amber-300 shrink-0" />
              <span className="truncate">
                {L('୩ଡି ନବଗ୍ରହ ବେଧଶାଳା', '३डी नवग्रह वेधशाला', '3D Navagraha Observatory')}
              </span>
            </div>

            {/* Interactive Camera View & Auto-Orbit Controls */}
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setViewMode((v) => (v === '3d' ? 'top' : '3d'))}
                className="inline-flex min-h-[2.75rem] items-center gap-1 rounded-full border border-white/15 bg-slate-950/80 hover:border-amber-300/50 px-3 py-1 text-[0.6875rem] font-bold text-slate-200 hover:text-amber-200 transition-colors cursor-pointer"
                title={L('ଦୃଶ୍ୟ ବଦଳାନ୍ତୁ', 'दृश्य बदलें', 'Switch 3D / Top-Down Zodiac View')}
              >
                <Eye className="h-3 w-3 text-cyan-300" />
                <span>
                  {viewMode === '3d'
                    ? L('ଶୀର୍ଷ ଚକ୍ର', 'शीर्ष चक्र', 'Top View')
                    : L('୩ଡି ଦୃଶ୍ୟ', '३डी दृश्य', '3D Orbit')}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setAutoOrbit((a) => !a)}
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-slate-950/80 hover:border-amber-300/50 text-slate-200 hover:text-amber-200 transition-colors cursor-pointer"
                aria-label={autoOrbit ? 'Pause rotation' : 'Resume rotation'}
                title={
                  autoOrbit
                    ? L('ଘୂର୍ଣ୍ଣନ ରୋକନ୍ତୁ', 'घूर्णन रोकें', 'Pause auto-orbit')
                    : L('ଘୂର୍ଣ୍ଣନ ଚାଲୁ କରନ୍ତୁ', 'घूर्णन चालू करें', 'Resume auto-orbit')
                }
              >
                {autoOrbit ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
              </button>
            </div>
          </div>

          {/* 3D WebGL Canvas Viewport */}
          <div
            ref={mountRef}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            className="h-[300px] sm:h-[340px] lg:h-[365px] w-full cursor-grab active:cursor-grabbing touch-none"
          />

          {/* Live Spotlighted Graha Readout Bar (Synced with Hover & Click!) */}
          <div className="relative z-10 mx-2.5 mb-2.5 rounded-xl border border-amber-300/25 bg-[#060c20]/90 backdrop-blur-md px-3 py-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <GrahaOrbPreview graha={activeEntry.graha} size={32} active />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-black text-amber-100 truncate">
                      {tGraha(activeEntry.graha.key)}
                    </span>
                    <span
                      className={`rounded-full px-1.5 py-0.2 text-[0.6875rem] font-bold border ${
                        activeEntry.isRetro
                          ? 'border-rose-400/45 bg-rose-500/20 text-rose-200'
                          : 'border-emerald-400/35 bg-emerald-500/15 text-emerald-300'
                      }`}
                    >
                      {activeEntry.isRetro
                        ? L('℞ ବକ୍ରୀ', '℞ वक्री', '℞ Retro')
                        : L('ମାର୍ଗୀ', 'मार्गी', 'Direct')}
                    </span>
                  </div>
                  <div className="text-[0.6875rem] text-slate-300 truncate">
                    {tRashi(activeEntry.rashiKey)} • {tNakshatra(activeEntry.nakKey)} (
                    {L('ପାଦ', 'पाद', 'P')}-{formatNumber(activeEntry.nakPada)})
                  </div>
                </div>
              </div>

              <div className="text-right shrink-0">
                <div className="font-mono text-xs font-black text-cyan-200">
                  {formatNumber(activeEntry.degWhole)}°
                  {formatNumber(String(activeEntry.arcMin).padStart(2, '0'))}′
                  {formatNumber(String(activeEntry.arcSec).padStart(2, '0'))}″
                </div>
                <div className="font-mono text-[0.59375rem] text-amber-300/80">
                  {L('ସ୍ଫୁଟ', 'स्पष्ट', 'Lon')}: {formatNumber(activeEntry.norm.toFixed(2))}°
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT: 9 Architectural Obsidian & 24K Gold Planetary Telemetry Cards */}
        <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-2.5 content-center">
          {telemetry.map((item) => {
            const { graha } = item;
            const isSelected = activeKey === graha.key;

            return (
              <button
                key={graha.key}
                type="button"
                onClick={() => setSelectedKey(graha.key)}
                onMouseEnter={() => setHoveredKey(graha.key)}
                onMouseLeave={() => setHoveredKey(null)}
                className={`group relative text-left overflow-hidden rounded-2xl border p-3 transition-all duration-300 cursor-pointer ${
                  isSelected
                    ? 'border-amber-300/65 bg-[#0c1736]/95 -translate-y-0.5 shadow-[0_14px_34px_-12px_rgba(251,191,36,0.42)]'
                    : 'border-white/[0.09] bg-[#071026]/88 hover:border-amber-300/45 hover:bg-[#0a1430]/95 hover:-translate-y-0.5'
                }`}
              >
                {/* Delicate Planetary Accent Top Edge Glow */}
                <div
                  className="pointer-events-none absolute inset-x-3 top-0 h-[1.5px] opacity-70 transition-opacity duration-300 group-hover:opacity-100"
                  style={{
                    background: `linear-gradient(90deg, transparent, ${graha.accentHex}, transparent)`,
                  }}
                />

                {/* Soft Corner Aura when Selected */}
                {isSelected && (
                  <div
                    className="pointer-events-none absolute -top-8 -right-8 h-20 w-20 rounded-full blur-2xl opacity-25"
                    style={{ background: graha.accentHex }}
                  />
                )}

                {/* Row 1: Photorealistic 3D Orb + Graha Name + Motion Status */}
                <div className="relative flex items-center justify-between gap-1.5">
                  <div className="flex items-center gap-2 min-w-0">
                    <GrahaOrbPreview graha={graha} size={36} active={isSelected} />
                    <div className="min-w-0">
                      <div className="truncate text-[0.78125rem] font-black text-slate-50 leading-tight">
                        {tGraha(graha.key)}
                      </div>
                      <div className="mt-0.5">
                        {item.isRetro ? (
                          <span className="inline-flex items-center gap-0.5 rounded-full border border-rose-400/45 bg-rose-500/20 px-1.5 py-[1px] text-[0.6875rem] font-black text-rose-200 leading-none">
                            ℞ {L('ବକ୍ରୀ', 'वक्री', 'Retro')}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/30 bg-emerald-500/12 px-1.5 py-[1px] text-[0.6875rem] font-bold text-emerald-300 leading-none">
                            <span className="h-1 w-1 rounded-full bg-emerald-400" />
                            {L('ମାର୍ଗୀ', 'मार्गी', 'Direct')}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Row 2: Rashi & Exact Degree-Minute */}
                <div className="relative mt-2.5 flex items-baseline justify-between gap-1">
                  <span className="truncate text-xs font-bold text-amber-200">
                    {tRashi(item.rashiKey)}
                  </span>
                  <span className="font-mono text-[0.71875rem] font-black text-cyan-200 shrink-0 tabular-nums">
                    {formatNumber(item.degWhole)}°
                    {formatNumber(String(item.arcMin).padStart(2, '0'))}′
                  </span>
                </div>

                {/* Row 3: Real 30° Rashi Transit Progress Micro-Bar */}
                <div className="relative mt-1.5 h-1 w-full rounded-full bg-white/[0.08] overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${item.transitPct.toFixed(1)}%`,
                      background: graha.barGradient,
                    }}
                  />
                </div>

                {/* Row 4: Nakshatra & Pada */}
                <div className="relative mt-2 flex items-center justify-between gap-1 border-t border-white/[0.07] pt-1.5 text-[0.6875rem] text-slate-300/95">
                  <span className="truncate">
                    <span className="text-amber-300/90 mr-1">✦</span>
                    {tNakshatra(item.nakKey)}
                  </span>
                  <span className="shrink-0 font-semibold text-slate-400">
                    {L('ପାଦ', 'पाद', 'P')}-{formatNumber(item.nakPada)}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default GrahaTransitStrip;
