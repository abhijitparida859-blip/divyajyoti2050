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
import { formatIstClock, getIstCivilDateParts, getIstClockMinutes, istInstantFromMinutes } from '../../core/astronomy/istTime';
import {
  GOCHARA_FAVOURABLE_FROM_MOON,
  INGRESS_PRECISION,
  PATH_DAYS,
  findNextStation,
  findSignChange,
  findTrueNodeSignChange,
  findYutis,
  grahaStatesAt,
  houseFromRashi,
  pathAhead,
  rashiIndexOf,
  shaniPhase,
  trueNodeLongitudeAt,
  upcomingIngresses,
  type Dignity,
  type GrahaField,
  type GrahaState,
  type ShaniPhase,
  type UpcomingIngress,
} from '../../core/astronomy/grahaGochar';
import { hasSavedUserRashi, loadSavedUserRashiIndex, saveUserRashiIndex } from '../../core/panjika/dailyRashiEngine';
import { SHORT_MONTHS_I18N, observeCanvasVisibility, useVisibilitySafeInterval } from '../../core/perf/useFrameThrottle';
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Compass,
  Eye,
  Orbit,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import type { NavTab } from '../layout/navTab';
import { FlowBook, type FlowItem } from '../book/FlowBook';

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

const DAY_MS = 86400000;
/** Time travel reaches one year either side of the page date. */
const TIME_TRAVEL_MAX_DAYS = 365;
/** Dots in the 3D path trail of the spotlighted graha. */
const PATH_SAMPLES = 120;

const HOUSE_ORDINALS: Record<'or' | 'hi' | 'en', readonly string[]> = {
  or: ['୧ମ', '୨ୟ', '୩ୟ', '୪ର୍ଥ', '୫ମ', '୬ଷ୍ଠ', '୭ମ', '୮ମ', '୯ମ', '୧୦ମ', '୧୧ଶ', '୧୨ଶ'],
  hi: ['पहला', 'दूसरा', 'तीसरा', 'चौथा', 'पाँचवाँ', 'छठा', 'सातवाँ', 'आठवाँ', 'नौवाँ', 'दसवाँ', 'ग्यारहवाँ', 'बारहवाँ'],
  en: ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th', '10th', '11th', '12th'],
};

interface Props {
  selectedDate?: string;
  sunrise?: string;
  onNavigate?: (tab: NavTab) => void;
  /** Graha shown first in the detail card (default Surya). */
  initialGrahaKey?: string;
  /** Phones: the details are read as a book, one page for each graha. */
  asBook?: boolean;
}

export const GrahaTransitStrip: React.FC<Props> = ({ selectedDate, sunrise, onNavigate, initialGrahaKey, asBook = false }) => {
  /** The book is sent to a graha's page from the list of coming changes. */
  const [goTo, setGoTo] = useState<{ key: string; n: number } | undefined>();
  const { language, formatNumber, formatTime, tRashi, tGraha, tNakshatra } = useI18n();
  const L = (or: string, hi: string, en: string) =>
    language === 'or' ? or : language === 'hi' ? hi : en;

  const [liveNow, setLiveNow] = useState<Date>(() => new Date());
  useEffect(() => {
    setLiveNow(new Date());
  }, [selectedDate]);
  const [selectedKey, setSelectedKey] = useState<string>(() =>
    initialGrahaKey && GRAHAS.some((g) => g.key === initialGrahaKey) ? initialGrahaKey : 'Surya'
  );
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'3d' | 'top'>('3d');
  const [autoOrbit, setAutoOrbit] = useState<boolean>(true);
  /** This phone cannot draw 3D (no WebGL): say so in place of an empty dark box. */
  const [glFailed, setGlFailed] = useState(false);
  /** Time travel: days added to the page date (the 3D view and every reading follow it). */
  const [offsetDays, setOffsetDays] = useState<number>(0);
  const [playing, setPlaying] = useState<boolean>(false);
  /** The user's Moon sign, shared with the Rashifal cards (null until they pick one). */
  const [userRashi, setUserRashi] = useState<number | null>(() => (hasSavedUserRashi() ? loadSavedUserRashiIndex() : null));

  useEffect(() => {
    setOffsetDays(0);
    setPlaying(false);
  }, [selectedDate]);

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => setOffsetDays((d) => Math.min(TIME_TRAVEL_MAX_DAYS, d + 1)), 160);
    return () => window.clearInterval(id);
  }, [playing]);

  useEffect(() => {
    if (playing && offsetDays >= TIME_TRAVEL_MAX_DAYS) setPlaying(false);
  }, [playing, offsetDays]);

  const isViewingToday = useMemo(() => {
    if (!selectedDate) return true;
    const istToday = getIstCivilDateParts(liveNow);
    const todayIso = `${istToday.year}-${String(istToday.month + 1).padStart(2, '0')}-${String(istToday.day).padStart(2, '0')}`;
    return selectedDate === todayIso;
  }, [selectedDate, liveNow]);

  useVisibilitySafeInterval(() => setLiveNow(new Date()), isViewingToday ? 30000 : null);

  const baseDate = useMemo(() => {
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

  const evalDate = useMemo(
    () => (offsetDays === 0 ? baseDate : new Date(baseDate.getTime() + offsetDays * DAY_MS)),
    [baseDate, offsetDays]
  );
  const isLive = isViewingToday && offsetDays === 0;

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
  const activeField: GrahaField = GRAHAS[activeIdx].field;
  const selectedField: GrahaField = (GRAHAS.find((g) => g.key === selectedKey) || GRAHAS[0]).field;

  // Gochar readings for the shown moment — all searched from the ephemeris (grahaGochar.ts)
  const states = useMemo(() => grahaStatesAt(evalDate), [evalDate]);
  const statesByField = useMemo(
    () => Object.fromEntries(states.map((s) => [s.field, s])) as Record<GrahaField, GrahaState>,
    [states]
  );
  const ingresses = useMemo(() => upcomingIngresses(evalDate), [evalDate]);
  const ingressByField = useMemo(
    () => Object.fromEntries(ingresses.map((x) => [x.field, x])) as Partial<Record<GrahaField, UpcomingIngress>>,
    [ingresses]
  );
  // Searches of one graha, done only when its page or row is drawn and remembered for the moment shown
  const detailOf = useMemo(() => {
    const done = new Map<GrahaField, ReturnType<typeof search>>();
    const search = (field: GrahaField) => {
      // Spashta (true) Rahu / Ketu next to the Madhyam (mean) one the app uses everywhere else
      const node = field === 'rahu' || field === 'ketu' ? field : null;
      return {
        prev: findSignChange(field, evalDate, -1),
        station: findNextStation(field, evalDate),
        node,
        trueNode: node && {
          lon: trueNodeLongitudeAt(node, evalDate),
          prev: findTrueNodeSignChange(node, evalDate, -1),
          next: findTrueNodeSignChange(node, evalDate, 1),
        },
      };
    };
    return (field: GrahaField) => {
      const known = done.get(field);
      if (known) return known;
      const fresh = search(field);
      done.set(field, fresh);
      return fresh;
    };
  }, [evalDate]);
  const yutis = useMemo(() => findYutis(states), [states]);
  const shaniPhaseNow: ShaniPhase = userRashi === null ? null : shaniPhase(statesByField.saturn.rashi, userRashi);
  const favourableCount =
    userRashi === null
      ? 0
      : states.filter((s) => GOCHARA_FAVOURABLE_FROM_MOON[s.field].includes(houseFromRashi(s.rashi, userRashi))).length;

  // Real path of the spotlighted graha over its coming days, drawn as a dotted trail in 3D
  const pathPoints = useMemo(
    () => pathAhead(activeField, evalDate, PATH_DAYS[activeField], PATH_SAMPLES),
    [activeField, evalDate]
  );
  const pathRef = useRef<{ version: number; index: number; points: { lon: number; frac: number }[] }>({
    version: 0,
    index: 0,
    points: [],
  });
  if (pathRef.current.points !== pathPoints) {
    pathRef.current = { version: pathRef.current.version + 1, index: activeIdx, points: pathPoints };
  }

  const nudge = (days: number) => {
    setPlaying(false);
    setOffsetDays((d) => Math.max(-TIME_TRAVEL_MAX_DAYS, Math.min(TIME_TRAVEL_MAX_DAYS, d + days)));
  };

  const fmtDay = (d: Date) => {
    const p = getIstCivilDateParts(d);
    return `${formatNumber(p.day)} ${SHORT_MONTHS_I18N[language][p.month]} ${formatNumber(p.year)}`;
  };
  /** Date of a Rashi change, as precise as the ephemeris allows for that graha. */
  const fmtWhen = (d: Date, field: GrahaField) =>
    INGRESS_PRECISION[field] === 'time' ? `${fmtDay(d)}, ${formatTime(formatIstClock(d))}` : fmtDay(d);
  const fmtIn = (d: Date) => {
    const ms = d.getTime() - evalDate.getTime();
    const ahead = ms >= 0;
    if (Math.abs(ms) < DAY_MS) {
      const h = Math.max(1, Math.round(Math.abs(ms) / 3600000));
      return ahead
        ? L(`${formatNumber(h)} ଘଣ୍ଟା ପରେ`, `${formatNumber(h)} घंटे बाद`, `in ${h} h`)
        : L(`${formatNumber(h)} ଘଣ୍ଟା ପୂର୍ବେ`, `${formatNumber(h)} घंटे पहले`, `${h} h ago`);
    }
    const n = Math.round(Math.abs(ms) / DAY_MS);
    return ahead
      ? L(`${formatNumber(n)} ଦିନ ପରେ`, `${formatNumber(n)} दिन बाद`, `in ${n} ${n === 1 ? 'day' : 'days'}`)
      : L(`${formatNumber(n)} ଦିନ ପୂର୍ବେ`, `${formatNumber(n)} दिन पहले`, `${n} ${n === 1 ? 'day' : 'days'} ago`);
  };
  const fmtSpeed = (deg: number) => {
    const a = Math.abs(deg);
    let whole = Math.floor(a);
    let min = Math.round((a - whole) * 60);
    if (min === 60) {
      whole += 1;
      min = 0;
    }
    return `${formatNumber(whole)}°${formatNumber(String(min).padStart(2, '0'))}′ ${L('/ଦିନ', '/दिन', '/day')}`;
  };
  const dignityLabel = (d: Dignity) =>
    d === 'uchcha' ? L('ଉଚ୍ଚ', 'उच्च', 'Exalted') : d === 'neecha' ? L('ନୀଚ', 'नीच', 'Debilitated') : L('ସ୍ୱକ୍ଷେତ୍ର', 'स्वगृही', 'Own sign');
  const houseLabel = (h: number) =>
    L(
      `${HOUSE_ORDINALS.or[h - 1]} ଭାବ`,
      `${HOUSE_ORDINALS.hi[h - 1]} भाव`,
      `${HOUSE_ORDINALS.en[h - 1]} house`
    );
  const shaniPhaseLabel = (ph: ShaniPhase) => {
    switch (ph) {
      case 'sade_sati_1':
        return L('ଶନି ସାଢ଼େସାତି — ପ୍ରଥମ ଚରଣ', 'शनि साढ़ेसाती — पहला चरण', 'Shani Sade Sati — phase 1');
      case 'sade_sati_2':
        return L('ଶନି ସାଢ଼େସାତି — ଦ୍ୱିତୀୟ ଚରଣ', 'शनि साढ़ेसाती — दूसरा चरण', 'Shani Sade Sati — phase 2');
      case 'sade_sati_3':
        return L('ଶନି ସାଢ଼େସାତି — ତୃତୀୟ ଚରଣ', 'शनि साढ़ेसाती — तीसरा चरण', 'Shani Sade Sati — phase 3');
      case 'kantaka':
        return L('ଶନି ଅଢ଼େଇ (ଚତୁର୍ଥ ଭାବ)', 'शनि की ढैया (चौथा भाव)', 'Shani Dhaiya (4th house)');
      case 'ashtama':
        return L('ଶନି ଅଢ଼େଇ (ଅଷ୍ଟମ ଭାବ)', 'शनि की ढैया (आठवाँ भाव)', 'Shani Dhaiya (8th house)');
      default:
        return L('ଶନି ସାଢ଼େସାତି / ଅଢ଼େଇ ନାହିଁ', 'शनि साढ़ेसाती / ढैया नहीं', 'No Shani Sade Sati / Dhaiya');
    }
  };
  const grahaName = (field: GrahaField) => tGraha((GRAHAS.find((g) => g.field === field) || GRAHAS[0]).key);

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
      setGlFailed(true);
      return;
    }
    setGlFailed(false);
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

    // 6b. Real path of the spotlighted graha over its coming days (dots fade with time).
    //     Longitudes come from the ephemeris; the radius grows a little with time so a
    //     Vakri (retrograde) loop shows as a visible kink instead of hiding on one circle.
    const pathCount = PATH_SAMPLES + 1;
    const pathGeo = trackDisp(new THREE.BufferGeometry());
    pathGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pathCount * 3), 3));
    pathGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(pathCount * 3), 3));
    pathGeo.setDrawRange(0, 0);
    const pathMat = trackDisp(
      new THREE.PointsMaterial({
        size: 0.13,
        map: starTex || undefined,
        vertexColors: true,
        transparent: true,
        opacity: 1,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        sizeAttenuation: true,
      })
    );
    const pathDots = new THREE.Points(pathGeo, pathMat);
    systemGroup.add(pathDots);
    let pathVersionDrawn = -1;
    const pathColor = new THREE.Color();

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

      // Refresh the path trail when the spotlighted graha or the date changes
      const path = pathRef.current;
      if (path.version !== pathVersionDrawn) {
        pathVersionDrawn = path.version;
        const pg = GRAHAS[path.index] || GRAHAS[0];
        const posAttr = pathGeo.getAttribute('position') as THREE.BufferAttribute;
        const colAttr = pathGeo.getAttribute('color') as THREE.BufferAttribute;
        pathColor.set(pg.accentHex);
        const n = Math.min(pathCount, path.points.length);
        for (let k = 0; k < n; k++) {
          const pt = path.points[k];
          const pr = (pt.lon * Math.PI) / 180;
          const radius = pg.orbitRadius - 0.08 + pt.frac * 0.14;
          posAttr.setXYZ(k, Math.cos(pr) * radius, Math.sin(pr) * radius, pg.tiltZ);
          const fade = 1.25 - pt.frac * 0.75;
          colAttr.setXYZ(k, pathColor.r * fade, pathColor.g * fade, pathColor.b * fade);
        }
        posAttr.needsUpdate = true;
        colAttr.needsUpdate = true;
        pathGeo.setDrawRange(0, n);
        pathGeo.computeBoundingSphere();
      }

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

  const offsetLabel =
    offsetDays === 0
      ? isViewingToday
        ? L('ଏବେ', 'अभी', 'Now')
        : L('ସୂର୍ଯ୍ୟୋଦୟ', 'सूर्योदय', 'Sunrise')
      : offsetDays > 0
      ? L(`+${formatNumber(offsetDays)} ଦିନ`, `+${formatNumber(offsetDays)} दिन`, `+${offsetDays} ${offsetDays === 1 ? 'day' : 'days'}`)
      : L(`${formatNumber(offsetDays)} ଦିନ`, `${formatNumber(offsetDays)} दिन`, `${offsetDays} ${offsetDays === -1 ? 'day' : 'days'}`);

  const stepBtn =
    'inline-flex h-11 min-w-[2.75rem] items-center justify-center gap-0.5 rounded-xl border border-white/15 bg-slate-950/80 px-2 text-[0.75rem] font-bold text-slate-200 hover:border-amber-300/50 hover:text-amber-200 transition-colors cursor-pointer active:scale-95';

  const userHouse = (field: GrahaField) =>
    userRashi === null ? null : houseFromRashi(statesByField[field].rashi, userRashi);

  /** 'all' on the list; in the book the Spashta Rahu / Ketu block is a row of its own. */
  const renderDetail = (item: (typeof telemetry)[number], part: 'all' | 'main' | 'node' = 'all') => {
    const field = item.graha.field;
    const selState = statesByField[field];
    const selNext = ingressByField[field];
    const { prev: selPrev, station: selStation, node: selNode, trueNode } = detailOf(field);
    const trueNodeBlock = trueNode && selNode && (
      <div data-testid="graha-true-node" className="sm:col-span-2 rounded-xl border border-dj-line bg-dj-surface px-3 py-2.5">
        <dt className="text-xs text-dj-muted">
          {selNode === 'rahu'
            ? L('ସ୍ପଷ୍ଟ (True) ରାହୁ', 'स्पष्ट (True) राहु', 'Spashta (true) Rahu')
            : L('ସ୍ପଷ୍ଟ (True) କେତୁ', 'स्पष्ट (True) केतु', 'Spashta (true) Ketu')}
        </dt>
        <dd className="font-semibold">
          {tRashi(RASHIS[rashiIndexOf(trueNode.lon)])} {formatNumber(Math.floor(trueNode.lon % 30))}°
          {formatNumber(String(Math.floor(((trueNode.lon % 30) % 1) * 60)).padStart(2, '0'))}′
        </dd>
        {(trueNode.prev || trueNode.next) && (
          <dd className="text-xs text-dj-muted leading-relaxed mt-0.5">
            {trueNode.prev &&
              L(
                `${fmtDay(trueNode.prev.at)} ଠାରୁ`,
                `${fmtDay(trueNode.prev.at)} से`,
                `since ${fmtDay(trueNode.prev.at)}`
              )}
            {trueNode.prev && trueNode.next && ' · '}
            {trueNode.next &&
              `${L('ପରବର୍ତ୍ତୀ:', 'अगला:', 'next:')} ${tRashi(RASHIS[trueNode.next.toRashi])} ${fmtDay(trueNode.next.at)}`}
          </dd>
        )}
        <dd className="mt-1.5 text-xs text-dj-muted leading-relaxed">
          {selNode === 'rahu'
            ? L(
                'ଉପରେ ଦିଆଯାଇଥିବା ରାହୁ ହେଉଛି ମଧ୍ୟମ ରାହୁ — ଅଧିକାଂଶ ପାଞ୍ଜି ଓ କୁଣ୍ଡଳୀ ଏହାକୁ ହିଁ ନିଅନ୍ତି। ସ୍ପଷ୍ଟ ରାହୁ ସେହି ମୁହୂର୍ତ୍ତରେ ଚନ୍ଦ୍ରଙ୍କ ପଥର ପ୍ରକୃତ କଟା ସ୍ଥାନ; ଏହା ମଧ୍ୟମ ରାହୁର ଆଗପଛ ଦୋହଲେ, ତେଣୁ ଏହାର ରାଶି ପରିବର୍ତ୍ତନ ତାରିଖ କିଛି ଦିନରୁ କିଛି ସପ୍ତାହ ଅଲଗା ହୁଏ। ଦୁହେଁ ଠିକ୍ — କେବଳ ଗଣନା ପଦ୍ଧତି ଭିନ୍ନ।',
                'ऊपर दिया राहु मध्यम राहु है — ज़्यादातर पंचांग और कुंडली यही लेते हैं। स्पष्ट राहु उस पल चंद्रमा के पथ का असली कटान-बिंदु है; यह मध्यम राहु के आगे-पीछे डोलता है, इसलिए इसकी राशि बदलने की तारीख़ कुछ दिन से कुछ हफ़्ते तक अलग होती है। दोनों सही हैं — बस गिनने का तरीका अलग है।',
                'The Rahu above is Madhyam (mean) Rahu, the one most Panchangs and Kundalis use. Spashta Rahu is where the Moon’s path really crosses at this moment; it swings around the mean one, so its Rashi-change date can differ by days or weeks. Both are correct — they are two ways of counting.'
              )
            : L(
                'ଉପରେ ଦିଆଯାଇଥିବା କେତୁ ହେଉଛି ମଧ୍ୟମ କେତୁ — ଅଧିକାଂଶ ପାଞ୍ଜି ଓ କୁଣ୍ଡଳୀ ଏହାକୁ ହିଁ ନିଅନ୍ତି। ସ୍ପଷ୍ଟ କେତୁ ସେହି ମୁହୂର୍ତ୍ତରେ ଚନ୍ଦ୍ରଙ୍କ ପଥର ପ୍ରକୃତ କଟା ସ୍ଥାନ; ଏହା ମଧ୍ୟମ କେତୁର ଆଗପଛ ଦୋହଲେ, ତେଣୁ ଏହାର ରାଶି ପରିବର୍ତ୍ତନ ତାରିଖ କିଛି ଦିନରୁ କିଛି ସପ୍ତାହ ଅଲଗା ହୁଏ। ଦୁହେଁ ଠିକ୍ — କେବଳ ଗଣନା ପଦ୍ଧତି ଭିନ୍ନ।',
                'ऊपर दिया केतु मध्यम केतु है — ज़्यादातर पंचांग और कुंडली यही लेते हैं। स्पष्ट केतु उस पल चंद्रमा के पथ का असली कटान-बिंदु है; यह मध्यम केतु के आगे-पीछे डोलता है, इसलिए इसकी राशि बदलने की तारीख़ कुछ दिन से कुछ हफ़्ते तक अलग होती है। दोनों सही हैं — बस गिनने का तरीका अलग है।',
                'The Ketu above is Madhyam (mean) Ketu, the one most Panchangs and Kundalis use. Spashta Ketu is where the Moon’s path really crosses at this moment; it swings around the mean one, so its Rashi-change date can differ by days or weeks. Both are correct — they are two ways of counting.'
              )}
        </dd>
      </div>
    );
    if (part === 'node') return <dl className="text-sm">{trueNodeBlock}</dl>;
    return (
    <dl data-testid="graha-detail" className="px-3 pb-3 pt-0.5 grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 text-sm">
      <div>
        <dt className="text-xs text-dj-muted">{L('ଗତି', 'गति', 'Motion')}</dt>
        <dd className="font-semibold">
          {fmtSpeed(selState.speed)} · {selState.retro ? L('ବକ୍ରୀ', 'वक्री', 'Vakri (retro)') : L('ମାର୍ଗୀ', 'मार्गी', 'Margi (direct)')}
        </dd>
      </div>
      {selState.sunGap !== null && (
        <div>
          <dt className="text-xs text-dj-muted">{L('ସୂର୍ଯ୍ୟଙ୍କ ଠାରୁ ଦୂରତା', 'सूर्य से दूरी', 'Distance from the Sun')}</dt>
          <dd className="font-semibold">
            {formatNumber(selState.sunGap.toFixed(1))}°
            {selState.asta ? ` · ${L('ଅସ୍ତ', 'अस्त', 'combust')}` : ''}
          </dd>
        </div>
      )}
      {selPrev && (
        <div>
          <dt className="text-xs text-dj-muted">
            {L(`${tRashi(item.rashiKey)}ରେ କେବେଠାରୁ`, `${tRashi(item.rashiKey)} में कब से`, `In ${tRashi(item.rashiKey)} since`)}
          </dt>
          <dd className="font-semibold">{fmtWhen(selPrev.at, field)}</dd>
        </div>
      )}
      {selNext && (
        <div data-testid="graha-next-ingress">
          <dt className="text-xs text-dj-muted">
            {L('ପରବର୍ତ୍ତୀ:', 'अगला:', 'Next:')} {tRashi(RASHIS[selNext.toRashi])}
          </dt>
          <dd className="font-semibold">
            {fmtWhen(selNext.at, field)} <span className="text-dj-muted font-normal">({fmtIn(selNext.at)})</span>
          </dd>
        </div>
      )}
      {selStation && (
        <div data-testid="graha-next-station">
          <dt className="text-xs text-dj-muted">
            {selStation.becomes === 'retro' ? L('ବକ୍ରୀ ହେବେ', 'वक्री होंगे', 'Turns Vakri') : L('ମାର୍ଗୀ ହେବେ', 'मार्गी होंगे', 'Turns Margi')}
          </dt>
          <dd className="font-semibold">
            {fmtDay(selStation.at)} <span className="text-dj-muted font-normal">({fmtIn(selStation.at)})</span>
          </dd>
        </div>
      )}
      {userRashi !== null && (
        <div>
          <dt className="text-xs text-dj-muted">
            {L(`ଆପଣଙ୍କ ରାଶି (${tRashi(RASHIS[userRashi])}) ରୁ`, `आपकी राशि (${tRashi(RASHIS[userRashi])}) से`, `From your Rashi (${tRashi(RASHIS[userRashi])})`)}
          </dt>
          <dd className="font-semibold">
            {houseLabel(userHouse(field)!)} ·{' '}
            {GOCHARA_FAVOURABLE_FROM_MOON[field].includes(userHouse(field)!) ? (
              <span className="text-dj-good">{L('ଅନୁକୂଳ', 'अनुकूल', 'favourable')}</span>
            ) : (
              <span className="text-dj-bad">{L('ପ୍ରତିକୂଳ', 'प्रतिकूल', 'unfavourable')}</span>
            )}
          </dd>
        </div>
      )}
      {part === 'all' && trueNodeBlock}
    </dl>
    );
  };
  const accuracyNote = (
      <p className="text-[0.6875rem] text-dj-muted leading-relaxed">
        {L(
          'ରାଶି ପରିବର୍ତ୍ତନ: ସୂର୍ଯ୍ୟ, ଚନ୍ଦ୍ର ଓ ଶୁକ୍ରଙ୍କ ସମୟ ମିନିଟ୍ ପର୍ଯ୍ୟନ୍ତ; ଅନ୍ୟ ଗ୍ରହଙ୍କ ତାରିଖ (ମଧ୍ୟରାତ୍ରି ପାଖରେ ପରିବର୍ତ୍ତନ ଏକ ଦିନ ଆଗପଛ ହୋଇପାରେ)। ଗୁରୁ ଓ ଶନିଙ୍କ ସ୍ଥିତି NASA/JPL ତଥ୍ୟ ସହ ମିଳାଯାଇଛି। ଅୟନାଂଶ: ରାଷ୍ଟ୍ରୀୟ ପଞ୍ଚାଙ୍ଗର ଲାହିଡ଼ୀ; କିଛି ପାଞ୍ଜି ଟିକେ ଅଲଗା ଅୟନାଂଶ ନିଅନ୍ତି, ତେଣୁ ସେଠାରେ ଧୀର ଗ୍ରହଙ୍କ ସମୟ କିଛି ଘଣ୍ଟା ଅଲଗା ଦେଖାଯାଇପାରେ। ରାହୁ-କେତୁ ମଧ୍ୟମ; ସ୍ପଷ୍ଟ ରାହୁ-କେତୁ ସେମାନଙ୍କ ବିବରଣୀରେ।',
          'राशि परिवर्तन: सूर्य, चंद्र व शुक्र का समय मिनट तक; बाकी ग्रहों की तारीख़ (आधी रात के पास का बदलाव एक दिन आगे-पीछे हो सकता है)। गुरु व शनि की स्थिति NASA/JPL के आँकड़ों से जाँची गई है। अयनांश: राष्ट्रीय पंचांग वाला लाहिड़ी; कुछ पंचांग थोड़ा अलग अयनांश लेते हैं, इसलिए वहाँ धीमे ग्रहों का समय कुछ घंटे अलग दिख सकता है। राहु-केतु मध्यम हैं; स्पष्ट राहु-केतु उनके विवरण में।',
          'Rashi changes: Sun, Moon and Venus to the minute; other grahas by date (a change near midnight can be a day off). Guru and Shani positions are checked against NASA/JPL data. Ayanamsha: Lahiri, as in India’s Rashtriya Panchang; some Panchangs use a slightly different ayanamsha, so slow grahas can show a few hours apart there. Rahu and Ketu are Madhyam (mean); Spashta (true) Rahu-Ketu are in their details.'
        )}
      </p>
  );
  const nextCard = (
    <div data-testid="graha-upcoming-ingress" className={asBook ? '' : 'rounded-2xl border border-dj-line bg-dj-surface-2 p-3.5'}>
      <h3 className={asBook ? 'hidden' : 'text-sm font-semibold mb-2'}>{L('ଆଗାମୀ ରାଶି ପରିବର୍ତ୍ତନ', 'आने वाले राशि परिवर्तन', 'Coming Rashi changes')}</h3>
      <ol className="space-y-1">
        {ingresses.map((ing) => {
          const g = GRAHAS.find((x) => x.field === ing.field)!;
          return (
            <li key={ing.field}>
              <button
                type="button"
                onClick={() => {
                  setSelectedKey(g.key);
                  setGoTo((x) => ({ key: g.key, n: (x?.n ?? 0) + 1 }));
                }}
                className="w-full flex items-center gap-2.5 min-h-[2.75rem] rounded-xl px-2 text-left hover:bg-dj-surface cursor-pointer"
              >
                <GrahaOrbPreview graha={g} size={24} />
                <span className="flex-1 min-w-0 text-sm leading-snug">
                  <span className="font-semibold">{tGraha(g.key)}</span> → {tRashi(RASHIS[ing.toRashi])}
                  <span className="block text-xs text-dj-muted">{fmtWhen(ing.at, ing.field)}</span>
                </span>
                <span className="shrink-0 text-xs text-dj-muted">{fmtIn(ing.at)}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
  const mineCard = (
    <div data-testid="graha-gochar-summary" className={asBook ? 'space-y-2.5' : 'rounded-2xl border border-dj-line bg-dj-surface-2 p-3.5 space-y-3'}>
      <h3 className={asBook ? 'hidden' : 'text-sm font-semibold'}>{L('ଗୋଚର ସାରାଂଶ', 'गोचर सार', 'Gochar summary')}</h3>

      <div className="text-sm space-y-1">
        <div>
          <span className="text-dj-muted">{L('ଯୁତି:', 'युति:', 'Yuti:')}</span>{' '}
          {yutis.length === 0
            ? L('କୌଣସି ଦୁଇ ଗ୍ରହ ଗୋଟିଏ ରାଶିରେ ନାହାନ୍ତି', 'कोई दो ग्रह एक राशि में नहीं', 'no two grahas share a Rashi')
            : yutis.map((y, i) => (
                <span key={y.rashi}>
                  {i > 0 && '; '}
                  <strong>{tRashi(RASHIS[y.rashi])}</strong> — {y.fields.map((f) => grahaName(f)).join(' + ')}
                </span>
              ))}
        </div>
        <div>
          <span className="text-dj-muted">{L('ବକ୍ରୀ:', 'वक्री:', 'Vakri:')}</span>{' '}
          {[...states.filter((s) => s.retro && s.field !== 'rahu' && s.field !== 'ketu').map((s) => grahaName(s.field)), L('ରାହୁ-କେତୁ (ସଦା)', 'राहु-केतु (सदा)', 'Rahu-Ketu (always)')].join(', ')}
        </div>
        <div>
          <span className="text-dj-muted">{L('ଅସ୍ତ:', 'अस्त:', 'Asta:')}</span>{' '}
          {states.some((s) => s.asta) ? states.filter((s) => s.asta).map((s) => grahaName(s.field)).join(', ') : L('କେହି ନାହାନ୍ତି', 'कोई नहीं', 'none')}
        </div>
      </div>

      <div className="rounded-xl border border-dj-line bg-dj-surface p-3 space-y-2">
        <label className="block">
          <span className="block text-xs text-dj-muted mb-1">{L('ଆପଣଙ୍କ ଚନ୍ଦ୍ର ରାଶି', 'आपकी चंद्र राशि', 'Your Moon sign (Rashi)')}</span>
          <select
            data-testid="graha-user-rashi"
            value={userRashi === null ? '' : String(userRashi)}
            onChange={(e) => {
              if (e.target.value === '') return;
              const idx = Number(e.target.value);
              saveUserRashiIndex(idx);
              setUserRashi(idx);
            }}
            className="w-full min-h-[2.75rem] rounded-xl border border-dj-line bg-dj-bg px-3 text-sm text-dj-text cursor-pointer"
          >
            {userRashi === null && <option value="">{L('ରାଶି ବାଛନ୍ତୁ', 'राशि चुनें', 'Choose your Rashi')}</option>}
            {RASHIS.map((r, i) => (
              <option key={r} value={i}>
                {tRashi(r)}
              </option>
            ))}
          </select>
        </label>
        {userRashi !== null ? (
          <div className="text-sm space-y-1" data-testid="graha-user-gochar">
            <div className={shaniPhaseNow ? 'font-semibold text-dj-bad' : 'font-semibold text-dj-good'}>{shaniPhaseLabel(shaniPhaseNow)}</div>
            <div className="text-dj-muted">
              {L(
                `୯ ଗ୍ରହରୁ ${formatNumber(favourableCount)} ଜଣ ଆପଣଙ୍କ ରାଶି ପାଇଁ ଅନୁକୂଳ ଗୋଚରରେ (ଫଳଦୀପିକା)`,
                `${formatNumber(9)} में से ${formatNumber(favourableCount)} ग्रह आपकी राशि के लिए अनुकूल गोचर में (फलदीपिका)`,
                `${favourableCount} of 9 grahas are in a favourable transit for your Rashi (Phaladeepika)`
              )}
            </div>
          </div>
        ) : (
          <p className="text-xs text-dj-muted">
            {L(
              'ରାଶି ବାଛିଲେ ଶନି ସାଢ଼େସାତି / ଅଢ଼େଇ ଓ ପ୍ରତି ଗ୍ରହର ଗୋଚର ଫଳ ଦେଖିବେ।',
              'राशि चुनें तो शनि साढ़ेसाती / ढैया और हर ग्रह का गोचर फल दिखेगा।',
              'Pick your Rashi to see Shani Sade Sati / Dhaiya and each graha’s transit effect.'
            )}
          </p>
        )}
      </div>

      {!asBook && accuracyNote}
    </div>
  );

  // Phones: one page for each graha, then the coming changes and the user's own gochar. Turning the page
  // also turns the 3D view to that graha.
  const pageKey = (key: string) => {
    const item = telemetry.find((x) => x.graha.key === key);
    const st = item && statesByField[item.graha.field];
    return [key, item?.rashiKey, st?.dignity ?? '', st?.asta ? 'asta' : ''].join('|');
  };
  const bookItems: FlowItem[] = !asBook
    ? []
    : [
        ...telemetry.flatMap((item): FlowItem[] => {
          const { graha } = item;
          const st = statesByField[graha.field];
          const page: FlowItem = {
            key: pageKey(graha.key),
            group: graha.key,
            node: (
              <div data-testid={`graha-page-${graha.key}`}>
                <div className="flex items-center gap-3 rounded-2xl bg-dj-surface-2 px-3 py-2.5">
                  <GrahaOrbPreview graha={graha} size={44} active={activeKey === graha.key} />
                  <div className="min-w-0 flex-1">
                    <div className="text-base font-semibold leading-snug">
                      {tRashi(item.rashiKey)}{' '}
                      <span className="tabular-nums">
                        {formatNumber(item.degWhole)}°{formatNumber(String(item.arcMin).padStart(2, '0'))}′
                      </span>
                    </div>
                    <div className="text-sm leading-snug text-dj-muted">
                      {tNakshatra(item.nakKey)} · {L('ପାଦ', 'पाद', 'Pada')} {formatNumber(item.nakPada)}
                    </div>
                    {(st.dignity || st.asta) && (
                      <div className="mt-1 flex flex-wrap gap-1.5">
                        {st.dignity && (
                          <span className={`rounded-full px-2 text-xs font-semibold ${st.dignity === 'neecha' ? 'bg-dj-bad/15 text-dj-bad' : 'bg-dj-good/15 text-dj-good'}`}>{dignityLabel(st.dignity)}</span>
                        )}
                        {st.asta && <span className="rounded-full bg-dj-info/15 px-2 text-xs font-semibold text-dj-info">{L('ଅସ୍ତ', 'अस्त', 'Combust')}</span>}
                      </div>
                    )}
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-dj-line" aria-hidden="true">
                      <div className="h-full rounded-full" style={{ width: `${item.transitPct.toFixed(1)}%`, background: graha.barGradient }} />
                    </div>
                  </div>
                </div>
                <div className="mt-2.5">{renderDetail(item, 'main')}</div>
              </div>
            ),
          };
          return graha.shadowNode ? [page, { key: `${pageKey(graha.key)}|node`, group: graha.key, node: renderDetail(item, 'node') }] : [page];
        }),
        { key: 'next', group: 'next', node: nextCard },
        { key: `mine|${userRashi}|${yutis.length}`, group: 'mine', node: mineCard },
        { key: 'note', group: 'mine', node: accuracyNote },
      ];
  const bookTitle = (g: string) =>
    g === 'next' ? L('ଆଗାମୀ ରାଶି ପରିବର୍ତ୍ତନ', 'आने वाले राशि परिवर्तन', 'Coming Rashi changes') : g === 'mine' ? L('ମୋ ଗୋଚର', 'मेरा गोचर', 'My gochar') : tGraha(g);
  const bookTab = (g: string) => (g === 'next' ? L('ରାଶି ବଦଳ', 'राशि बदलाव', 'Changes') : bookTitle(g));

  return (
    <section
      data-testid="graha-observatory-section"
      className="dj-gloss relative overflow-hidden rounded-3xl border border-dj-line bg-dj-surface text-dj-text p-4 sm:p-5"
    >
      {/* Section Header */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 mb-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-dj-accent/10">
            <Orbit className="h-5 w-5 text-dj-accent animate-spin-slower" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-dj-text leading-snug">
              {L('ନବଗ୍ରହ ଗୋଚର — 3D ବେଧଶାଳା', 'नवग्रह गोचर — 3D वेधशाला', 'Navagraha Gochar — 3D Observatory')}
            </h2>
            <p className="text-sm text-dj-muted mt-0.5 leading-snug max-md:hidden">
              {L(
                'ଗ୍ରହ କେଉଁ ରାଶିରେ, କେବେ ବଦଳିବେ, ବକ୍ରୀ / ଅସ୍ତ — ସବୁ ଜ୍ୟୋତିଷ ଗଣନାରୁ',
                'ग्रह किस राशि में, कब बदलेंगे, वक्री / अस्त — सब खगोलीय गणना से',
                'Where each graha is, when it changes Rashi, Vakri / Asta — all calculated'
              )}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-dj-line bg-dj-surface-2 px-3 py-1 text-xs font-semibold text-dj-text">
            <Compass className="h-3.5 w-3.5 text-dj-accent" aria-hidden="true" />
            <span>
              {L('ଲାହିଡ଼ୀ ଅୟନାଂଶ:', 'लाहिड़ी अयनांश:', 'Lahiri Ayanamsa:')}{' '}
              <span className="text-dj-accent tabular-nums">{formatNumber(positions.ayanamsa.toFixed(4))}°</span>
            </span>
          </span>

        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* LEFT: 3D observatory + time travel */}
        <div
          className="dj-stage lg:col-span-5 relative flex flex-col justify-between rounded-2xl border border-amber-300/25 overflow-hidden shadow-[inset_0_0_50px_rgba(3,7,20,0.9)]"
          style={{
            background:
              'radial-gradient(circle at 50% 45%, rgba(30, 58, 138, 0.28) 0%, rgba(7, 13, 34, 0.94) 58%, #040714 100%)',
          }}
        >
          {/* Floating Top HUD */}
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5 px-3 pt-3">
            <div className="inline-flex items-center gap-1.5 min-w-0 rounded-full border border-amber-300/30 bg-slate-950/80 backdrop-blur-md px-2.5 py-1 text-[0.6875rem] font-bold text-amber-200">
              {isLive && <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse shrink-0" />}
              <Sparkles className="h-3 w-3 text-amber-300 shrink-0" />
              <span className="leading-tight">
                {tGraha(GRAHAS[activeIdx].key)} — {L(
                  `ଆଗାମୀ ${formatNumber(PATH_DAYS[activeField])} ଦିନର ପଥ`,
                  `अगले ${formatNumber(PATH_DAYS[activeField])} दिन का पथ`,
                  `path over the next ${PATH_DAYS[activeField]} days`
                )}
              </span>
            </div>

            {!glFailed && <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setViewMode((v) => (v === '3d' ? 'top' : '3d'))}
                className="inline-flex min-h-[2.75rem] items-center gap-1 rounded-full border border-white/15 bg-slate-950/80 hover:border-amber-300/50 px-3 py-1 text-[0.6875rem] font-bold text-slate-200 hover:text-amber-200 transition-colors cursor-pointer"
                title={L('ଦୃଶ୍ୟ ବଦଳାନ୍ତୁ', 'दृश्य बदलें', 'Switch 3D / Top-Down Zodiac View')}
              >
                <Eye className="h-3 w-3 text-cyan-300" />
                <span>{viewMode === '3d' ? L('ଶୀର୍ଷ ଚକ୍ର', 'शीर्ष चक्र', 'Top View') : L('3D ଦୃଶ୍ୟ', '3D दृश्य', '3D Orbit')}</span>
              </button>

              <button
                type="button"
                onClick={() => setAutoOrbit((a) => !a)}
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-slate-950/80 hover:border-amber-300/50 text-slate-200 hover:text-amber-200 transition-colors cursor-pointer"
                aria-label={autoOrbit ? L('ଘୂର୍ଣ୍ଣନ ରୋକନ୍ତୁ', 'घूर्णन रोकें', 'Pause rotation') : L('ଘୂର୍ଣ୍ଣନ ଚାଲୁ କରନ୍ତୁ', 'घूर्णन चालू करें', 'Resume rotation')}
              >
                {autoOrbit ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
              </button>
            </div>}
          </div>

          {/* 3D WebGL Canvas Viewport */}
          <div
            ref={mountRef}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            className={glFailed ? 'hidden' : 'h-[300px] sm:h-[340px] lg:h-[365px] w-full cursor-grab active:cursor-grabbing touch-none'}
          />
          {glFailed && (
            <div data-testid="graha-3d-unavailable" className="flex flex-col items-center gap-2 px-6 py-8 text-center">
              <p className="text-sm font-bold text-slate-100">
                {L('ଏହି ଫୋନରେ ୩D ଖୋଲିପାରିଲା ନାହିଁ', 'इस फ़ोन पर 3D नहीं खुल पाया', '3D could not open on this phone')}
              </p>
              <p className="text-xs leading-relaxed text-slate-300">
                {L(
                  'ଗ୍ରହମାନଙ୍କ ରାଶି, ନକ୍ଷତ୍ର ଓ ସମୟ ତଳେ ଠିକ୍ ଅଛି।',
                  'ग्रहों की राशि, नक्षत्र और समय नीचे सही दिए हैं।',
                  'The sign, Nakshatra and times of every planet are given below.'
                )}
              </p>
            </div>
          )}

          {/* Time travel: move the date and watch the real positions change */}
          <div
            data-testid="graha-time-travel"
            className="relative z-10 mx-2.5 mb-2.5 rounded-xl border border-amber-300/25 bg-[#060c20]/90 backdrop-blur-md px-3 py-2.5 space-y-2"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[0.6875rem] font-semibold text-slate-300">
                  {L('ସମୟ ଯାତ୍ରା', 'समय यात्रा', 'Time travel')}
                </div>
                <div className="text-sm font-bold text-amber-100 truncate" data-testid="graha-time-label">
                  {fmtDay(evalDate)}{' '}
                  <span className={offsetDays === 0 ? 'text-emerald-300' : 'text-cyan-300'}>({offsetLabel})</span>
                </div>
              </div>
              {offsetDays !== 0 && (
                <button
                  type="button"
                  data-testid="graha-time-reset"
                  onClick={() => {
                    setPlaying(false);
                    setOffsetDays(0);
                  }}
                  className="inline-flex h-11 items-center gap-1 rounded-xl border border-emerald-400/40 bg-emerald-500/10 px-3 text-[0.75rem] font-bold text-emerald-200 cursor-pointer active:scale-95"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  {isViewingToday ? L('ଏବେ', 'अभी', 'Now') : L('ସେହି ଦିନ', 'उसी दिन', 'That day')}
                </button>
              )}
            </div>

            <input
              type="range"
              data-testid="graha-time-slider"
              min={-TIME_TRAVEL_MAX_DAYS}
              max={TIME_TRAVEL_MAX_DAYS}
              step={1}
              value={offsetDays}
              onChange={(e) => {
                setPlaying(false);
                setOffsetDays(Number(e.target.value));
              }}
              aria-label={L('ଦିନ ବଦଳାନ୍ତୁ', 'दिन बदलें', 'Change day')}
              className="w-full h-8 accent-amber-400 cursor-pointer"
            />

            <div className="flex items-center justify-between gap-1">
              <button type="button" className={stepBtn} onClick={() => nudge(-30)} aria-label={L('୧ ମାସ ପଛକୁ', '1 महीना पीछे', '1 month back')}>
                <ChevronsLeft className="h-4 w-4" />
                <span>{L('ମାସ', 'माह', 'Mo')}</span>
              </button>
              <button type="button" className={stepBtn} onClick={() => nudge(-1)} aria-label={L('୧ ଦିନ ପଛକୁ', '1 दिन पीछे', '1 day back')}>
                <ChevronLeft className="h-4 w-4" />
                <span>{L('ଦିନ', 'दिन', 'Day')}</span>
              </button>
              <button
                type="button"
                data-testid="graha-time-play"
                onClick={() => setPlaying((p) => !p)}
                aria-pressed={playing}
                aria-label={playing ? L('ରୋକନ୍ତୁ', 'रोकें', 'Pause') : L('ଦିନ ଆଗକୁ ଚଳାନ୍ତୁ', 'दिन आगे चलाएँ', 'Play days forward')}
                className="inline-flex h-11 min-w-[3.25rem] items-center justify-center rounded-xl bg-amber-400 px-3 text-slate-950 font-black cursor-pointer active:scale-95"
              >
                {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              </button>
              <button type="button" className={stepBtn} onClick={() => nudge(1)} aria-label={L('୧ ଦିନ ଆଗକୁ', '1 दिन आगे', '1 day ahead')}>
                <span>{L('ଦିନ', 'दिन', 'Day')}</span>
                <ChevronRight className="h-4 w-4" />
              </button>
              <button type="button" className={stepBtn} onClick={() => nudge(30)} aria-label={L('୧ ମାସ ଆଗକୁ', '1 महीना आगे', '1 month ahead')}>
                <span>{L('ମାସ', 'माह', 'Mo')}</span>
                <ChevronsRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* RIGHT: the 9 grahas — tap one to see its gochar details and its path in 3D */}
        {!asBook && (
        <div data-testid="graha-planet-list" className={`lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-1.5 content-start`}>
          {telemetry.map((item) => {
            const { graha } = item;
            const st = statesByField[graha.field];
            const isSelected = selectedKey === graha.key;
            const isActive = activeKey === graha.key;
            const next = ingressByField[graha.field];

            return (
              <div
                key={graha.key}
                className={`rounded-2xl border transition-colors ${
                  isSelected ? 'sm:col-span-2 border-dj-accent bg-dj-accent/10' : isActive ? 'border-dj-accent/60 bg-dj-surface-2' : 'border-dj-line bg-dj-surface-2'
                }`}
              >
                <button
                  type="button"
                  aria-pressed={isSelected}
                  aria-expanded={isSelected}
                  data-testid={`graha-row-${graha.key}`}
                  onClick={() => setSelectedKey(graha.key)}
                  onMouseEnter={() => setHoveredKey(graha.key)}
                  onMouseLeave={() => setHoveredKey(null)}
                  className="w-full flex items-center gap-2.5 px-3 py-2 min-h-[3.25rem] text-left cursor-pointer"
                >
                  <GrahaOrbPreview graha={graha} size={30} active={isActive} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                      <span className="text-sm font-semibold text-dj-text leading-snug">{tGraha(graha.key)}</span>
                      {item.isRetro && (
                        <span className="rounded-full bg-dj-bad/15 px-1.5 text-xs font-semibold text-dj-bad">℞ {L('ବକ୍ରୀ', 'वक्री', 'Retro')}</span>
                      )}
                      {st.dignity && (
                        <span className={`rounded-full px-1.5 text-xs font-semibold ${st.dignity === 'neecha' ? 'bg-dj-bad/15 text-dj-bad' : 'bg-dj-good/15 text-dj-good'}`}>
                          {dignityLabel(st.dignity)}
                        </span>
                      )}
                      {st.asta && (
                        <span className="rounded-full bg-dj-info/15 px-1.5 text-xs font-semibold text-dj-info">{L('ଅସ୍ତ', 'अस्त', 'Combust')}</span>
                      )}
                    </div>
                    <div className="text-xs text-dj-muted leading-snug">
                      {tRashi(item.rashiKey)} · {tNakshatra(item.nakKey)} ({L('ପାଦ', 'पाद', 'P')}-{formatNumber(item.nakPada)})
                    </div>
                    {next && !isSelected && (
                      <div className="text-xs text-dj-muted leading-snug break-words">
                        → {tRashi(RASHIS[next.toRashi])} · {fmtIn(next.at)}
                      </div>
                    )}
                  </div>
                  <div className="shrink-0 text-right">
                    <div className="text-sm font-semibold text-dj-text tabular-nums">
                      {formatNumber(item.degWhole)}°{formatNumber(String(item.arcMin).padStart(2, '0'))}′
                    </div>
                    <div className="mt-1 ml-auto h-1 w-12 rounded-full bg-dj-line overflow-hidden" aria-hidden="true">
                      <div className="h-full rounded-full" style={{ width: `${item.transitPct.toFixed(1)}%`, background: graha.barGradient }} />
                    </div>
                  </div>
                </button>

                {isSelected && renderDetail(item)}
              </div>
            );
          })}
        </div>
        )}
      </div>

      {asBook ? (
        <div data-testid="graha-book-wrap" className="mt-3">
          <FlowBook
            testId="graha-book"
            items={bookItems}
            groupTitle={bookTitle}
            groupTab={bookTab}
            startKey={pageKey(selectedKey)}
            goTo={goTo && { key: pageKey(goTo.key), n: goTo.n }}
            onShowGroup={(g, all) => {
              if (!all.includes(selectedKey) && GRAHAS.some((x) => x.key === g)) setSelectedKey(g);
            }}
          />
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
          {nextCard}
          {mineCard}
        </div>
      )}
    </section>
  );
};

export default GrahaTransitStrip;
