import { getSafePixelRatio } from '../../core/ui/appearance';
import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { BirthChartData, PlanetName, ZodiacSign } from '../../types/jataka';
import { AdvancedMilanResult, ExtendedKootaDetail } from '../../types/milan';
import { useI18n } from '../../localization/i18n';
import { gunText, gunVaries, gunVariesLabel } from '../../core/milan/gunText';
import { formatSignDMS } from '../../core/jataka/jataka_localization';
import {
  Sparkles,
  RotateCcw,
  ZoomIn,
  ZoomOut,
  Play,
  Pause,
  Orbit,
  Heart,
  Flame,
  Eye,
  Compass,
  Tag,
  X,
} from 'lucide-react';

interface MilanSynastry3DProps {
  groomChart: BirthChartData;
  brideChart: BirthChartData;
  result: AdvancedMilanResult;
}

type CameraPreset = 'synastry' | 'moon' | 'venusMars' | 'top';
type NodeKey = 'lagna' | PlanetName;

interface SelectedNodeInfo {
  partner: 'groom' | 'bride';
  key: NodeKey;
  label: string;
  sign: ZodiacSign;
  longitude: number;
  counterpartLon: number;
  counterpartSign: ZodiacSign;
}

// Deterministic Mulberry32 PRNG — never uses Math.random()
function createSeededRng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const RASHI_SHORT: Record<'or' | 'hi' | 'en', string[]> = {
  or: ['ମେଷ', 'ବୃଷ', 'ମିଥୁନ', 'କର୍କଟ', 'ସିଂହ', 'କନ୍ୟା', 'ତୁଳା', 'ବିଛା', 'ଧନୁ', 'ମକର', 'କୁମ୍ଭ', 'ମୀନ'],
  hi: ['मेष', 'वृष', 'मिथुन', 'कर्क', 'सिंह', 'कन्या', 'तुला', 'वृश्चिक', 'धनु', 'मकर', 'कुंभ', 'मीन'],
  en: ['ARI', 'TAU', 'GEM', 'CAN', 'LEO', 'VIR', 'LIB', 'SCO', 'SAG', 'CAP', 'AQU', 'PIS'],
};

const RASHI_GLYPHS = ['♈', '♉', '♊', '♋', '♌', '♍', '♎', '♏', '♐', '♑', '♒', '♓'];

const KOOTA_COLOR: Record<string, string> = {
  auspicious: '#10b981',
  good: '#fbbf24',
  mixed: '#f97316',
  dosha: '#f43f5e',
};

const NODE_META: {
  id: string;
  key: NodeKey;
  symbol: string;
  textureUrl?: string;
  or: string;
  hi: string;
  en: string;
  size: number;
  hex: number;
  glow: string;
  keyLabel: boolean;
}[] = [
  { id: 'Chandra', key: 'Chandra', symbol: '🌙', textureUrl: '/textures/moon_1024.jpg', or: 'ଚନ୍ଦ୍ର', hi: 'चंद्र', en: 'Moon', size: 0.28, hex: 0xe2e8f0, glow: '#7dd3fc', keyLabel: true },
  { id: 'lagna', key: 'lagna', symbol: '✦', or: 'ଲଗ୍ନ', hi: 'लग्न', en: 'Lagna', size: 0.20, hex: 0xfbbf24, glow: '#fde047', keyLabel: false },
  { id: 'Shukra', key: 'Shukra', symbol: '♀', textureUrl: '/textures/venus.jpg', or: 'ଶୁକ୍ର', hi: 'शुक्र', en: 'Venus', size: 0.24, hex: 0xfde68a, glow: '#f472b6', keyLabel: true },
  { id: 'Mangala', key: 'Mangala', symbol: '♂', textureUrl: '/textures/mars.jpg', or: 'ମଙ୍ଗଳ', hi: 'मंगल', en: 'Mars', size: 0.23, hex: 0xea580c, glow: '#fb7185', keyLabel: true },
  { id: 'Guru', key: 'Guru', symbol: '♃', textureUrl: '/textures/jupiter.jpg', or: 'ଗୁରୁ', hi: 'गुरु', en: 'Jupiter', size: 0.31, hex: 0xf59e0b, glow: '#fbbf24', keyLabel: false },
  { id: 'Surya', key: 'Surya', symbol: '☀', textureUrl: '/textures/sun.jpg', or: 'ସୂର୍ଯ୍ୟ', hi: 'सूर्य', en: 'Sun', size: 0.29, hex: 0xffb703, glow: '#fb923c', keyLabel: false },
  { id: 'Shani', key: 'Shani', symbol: '♄', textureUrl: '/textures/saturn.jpg', or: 'ଶନି', hi: 'शनि', en: 'Saturn', size: 0.25, hex: 0xd4b483, glow: '#a5b4fc', keyLabel: false },
];

const SHARED_TEXTURE_CACHE = new Map<string, THREE.Texture>();
const SHARED_TEXTURE_LOADED = new Set<string>();
const SHARED_TEXTURE_CALLBACKS = new Map<string, Array<(tex: THREE.Texture) => void>>();
let sharedLoader: THREE.TextureLoader | null = null;

function loadCachedTexture(url: string, onLoad?: (tex: THREE.Texture) => void): THREE.Texture | null {
  if (typeof window === 'undefined') return null;
  const cached = SHARED_TEXTURE_CACHE.get(url);
  if (cached) {
    if (SHARED_TEXTURE_LOADED.has(url)) {
      onLoad?.(cached);
    } else if (onLoad) {
      const list = SHARED_TEXTURE_CALLBACKS.get(url) || [];
      list.push(onLoad);
      SHARED_TEXTURE_CALLBACKS.set(url, list);
    }
    return cached;
  }
  if (!sharedLoader) sharedLoader = new THREE.TextureLoader();
  if (onLoad) {
    SHARED_TEXTURE_CALLBACKS.set(url, [onLoad]);
  }
  const tex = sharedLoader.load(
    url,
    loaded => {
      loaded.colorSpace = THREE.SRGBColorSpace;
      loaded.needsUpdate = true;
      SHARED_TEXTURE_LOADED.add(url);
      const cbs = SHARED_TEXTURE_CALLBACKS.get(url) || [];
      SHARED_TEXTURE_CALLBACKS.delete(url);
      cbs.forEach(cb => cb(loaded));
    },
    undefined,
    () => {
      SHARED_TEXTURE_CALLBACKS.delete(url);
    }
  );
  tex.colorSpace = THREE.SRGBColorSpace;
  SHARED_TEXTURE_CACHE.set(url, tex);
  return tex;
}

// Pre-warm NASA textures in browser mode so frame 1 renders real 4K planetary surfaces
if (typeof window !== 'undefined' && typeof Image !== 'undefined') {
  [
    '/textures/earth_day_4096.jpg',
    '/textures/earth_specular_2048.jpg',
    '/textures/earth_clouds_1024.png',
    '/textures/moon_1024.jpg',
    '/textures/sun.jpg',
    '/textures/mars.jpg',
    '/textures/venus.jpg',
    '/textures/jupiter.jpg',
    '/textures/saturn.jpg',
    '/textures/mercury.jpg',
  ].forEach(u => loadCachedTexture(u));
}

function createGlowTexture(innerHex: string, outerHex?: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 3, 64, 64, 62);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.24, innerHex);
  grad.addColorStop(0.58, outerHex || innerHex);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSaturnRingTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 32;
  const ctx = c.getContext('2d')!;
  const g = ctx.createLinearGradient(0, 0, 256, 0);
  g.addColorStop(0.0, 'rgba(0,0,0,0)');
  g.addColorStop(0.18, 'rgba(217, 119, 6, 0.45)');
  g.addColorStop(0.45, 'rgba(254, 240, 138, 0.92)');
  g.addColorStop(0.62, 'rgba(15, 23, 42, 0.18)');
  g.addColorStop(0.84, 'rgba(251, 191, 36, 0.78)');
  g.addColorStop(1.0, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 32);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSoftStarTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(32, 32, 0.5, 32, 32, 30);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.28, 'rgba(241,245,249,0.85)');
  grad.addColorStop(0.65, 'rgba(148,163,184,0.18)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * High-resolution 1024x1024 Deep-Space Obsidian & 24K Gold Celestial Astrolabe Dial (Translucent — Zero Flat Cardboard Look)
 */
function createKonarkAstrolabeFloorTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 1024;
  const ctx = c.getContext('2d')!;
  const cx = 512;
  const cy = 512;

  ctx.clearRect(0, 0, 1024, 1024);

  // Subtle translucent deep-space sapphire lens veil (so stars & cosmic depth shine right through)
  const bg = ctx.createRadialGradient(cx, cy, 42, cx, cy, 498);
  bg.addColorStop(0, 'rgba(56, 189, 248, 0.10)');
  bg.addColorStop(0.26, 'rgba(7, 13, 30, 0.44)');
  bg.addColorStop(0.62, 'rgba(4, 8, 22, 0.34)');
  bg.addColorStop(0.88, 'rgba(15, 23, 42, 0.22)');
  bg.addColorStop(0.96, 'rgba(217, 119, 6, 0.08)');
  bg.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(cx, cy, 498, 0, Math.PI * 2);
  ctx.fill();

  // Razor-crisp astronomical precision concentric rings
  const rings: [number, string, number][] = [
    [492, 'rgba(251, 191, 36, 0.65)', 2.2],
    [468, 'rgba(253, 224, 71, 0.28)', 1.2],
    [396, 'rgba(56, 189, 248, 0.28)', 1.4], // Groom orbital guide
    [258, 'rgba(244, 114, 182, 0.28)', 1.4], // Bride orbital guide
    [186, 'rgba(251, 191, 36, 0.26)', 1.2],
    [136, 'rgba(125, 211, 252, 0.32)', 1.3],
  ];
  for (const [r, col, lw] of rings) {
    ctx.strokeStyle = col;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // 360 degree precision vernier ticks around outer astrolabe rim
  for (let deg = 0; deg < 360; deg += 2) {
    const a = (deg * Math.PI) / 180;
    const isMajor = deg % 30 === 0;
    const isMid = deg % 10 === 0;
    const rIn = isMajor ? 186 : isMid ? 452 : 460;
    const rOut = 468;
    ctx.strokeStyle = isMajor
      ? 'rgba(251, 191, 36, 0.42)'
      : isMid
      ? 'rgba(253, 224, 71, 0.30)'
      : 'rgba(148, 163, 184, 0.16)';
    ctx.lineWidth = isMajor ? 1.5 : 0.9;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * rIn, cy + Math.sin(a) * rIn);
    ctx.lineTo(cx + Math.cos(a) * rOut, cy + Math.sin(a) * rOut);
    ctx.stroke();
  }

  // 27 Nakshatra Lunar Mansion Vernier Divisions (between 468 and 492)
  for (let i = 0; i < 27; i++) {
    const a = (i * Math.PI * 2) / 27;
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.36)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 468, cy + Math.sin(a) * 468);
    ctx.lineTo(cx + Math.cos(a) * 492, cy + Math.sin(a) * 492);
    ctx.stroke();
  }

  // Delicate Sacred 8-Petal Lotus & 12-Spoke Meridian Core
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI * 2) / 12;
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.22)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 98, cy + Math.sin(a) * 98);
    ctx.lineTo(cx + Math.cos(a) * 186, cy + Math.sin(a) * 186);
    ctx.stroke();
  }

  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI * 2) / 8;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(a);
    const petalGrad = ctx.createLinearGradient(0, -92, 0, -184);
    petalGrad.addColorStop(0, 'rgba(56, 189, 248, 0.28)');
    petalGrad.addColorStop(0.55, 'rgba(251, 191, 36, 0.28)');
    petalGrad.addColorStop(1, 'rgba(244, 114, 182, 0.22)');
    ctx.strokeStyle = petalGrad;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, -92);
    ctx.quadraticCurveTo(36, -138, 0, -184);
    ctx.quadraticCurveTo(-36, -138, 0, -92);
    ctx.stroke();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Rich high-resolution procedural planetary fallback texture (used immediately at 0ms and for Lagna gold orb)
 */
function createFallbackPlanetTexture(key: NodeKey): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const rng = createSeededRng(key.charCodeAt(0) * 9137 + 108);

  if (key === 'lagna') {
    const g = ctx.createLinearGradient(0, 0, 512, 256);
    g.addColorStop(0, '#78350f');
    g.addColorStop(0.3, '#d97706');
    g.addColorStop(0.5, '#fef08a');
    g.addColorStop(0.7, '#d97706');
    g.addColorStop(1, '#78350f');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 256);
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 3;
    for (let y = 32; y < 256; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
    }
  } else if (key === 'Chandra') {
    const g = ctx.createLinearGradient(0, 0, 512, 256);
    g.addColorStop(0, '#94a3b8');
    g.addColorStop(0.5, '#f8fafc');
    g.addColorStop(1, '#cbd5e1');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 90; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(71, 85, 105, 0.32)' : 'rgba(255, 255, 255, 0.35)';
      ctx.beginPath();
      ctx.arc(rng() * 512, rng() * 256, 3 + rng() * 14, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (key === 'Mangala') {
    const g = ctx.createLinearGradient(0, 0, 512, 256);
    g.addColorStop(0, '#7f1d1d');
    g.addColorStop(0.5, '#dc2626');
    g.addColorStop(1, '#991b1b');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 65; i++) {
      ctx.fillStyle = 'rgba(69, 10, 10, 0.42)';
      ctx.beginPath();
      ctx.arc(rng() * 512, rng() * 256, 5 + rng() * 18, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (key === 'Shukra') {
    const g = ctx.createLinearGradient(0, 0, 512, 256);
    g.addColorStop(0, '#be185d');
    g.addColorStop(0.5, '#fbcfe8');
    g.addColorStop(1, '#f472b6');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 256);
    for (let y = 0; y < 256; y += 12) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
      ctx.fillRect(0, y, 512, 5);
    }
  } else if (key === 'Guru') {
    const bands = ['#92400e', '#f59e0b', '#fef3c7', '#d97706', '#78350f', '#fde68a'];
    for (let y = 0; y < 256; y += 10) {
      ctx.fillStyle = bands[(y / 10) % bands.length];
      ctx.fillRect(0, y, 512, 10);
    }
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.ellipse(290, 148, 36, 18, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    const g = ctx.createLinearGradient(0, 0, 512, 256);
    g.addColorStop(0, '#ea580c');
    g.addColorStop(0.5, '#fbbf24');
    g.addColorStop(1, '#fef08a');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 256);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createEarthFallbackTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  const ocean = ctx.createLinearGradient(0, 0, 0, 512);
  ocean.addColorStop(0, '#041326');
  ocean.addColorStop(0.5, '#072a4f');
  ocean.addColorStop(1, '#041326');
  ctx.fillStyle = ocean;
  ctx.fillRect(0, 0, 1024, 512);

  const rng = createSeededRng(20261121);
  for (let i = 0; i < 85; i++) {
    ctx.fillStyle = i % 3 === 0 ? 'rgba(101, 133, 82, 0.72)' : 'rgba(161, 136, 94, 0.65)';
    ctx.beginPath();
    ctx.ellipse(rng() * 1024, 55 + rng() * 400, 22 + rng() * 68, 14 + rng() * 38, rng() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * High-DPI 2-Line Glass & Gold Planet/Rashi Billboard Sprite (Crisp Retina Typography)
 */
function createRichBillboardSprite(
  topLine: string,
  bottomLine: string,
  accentColor: string,
  scaleX = 1.95,
  scaleY = 0.60
): THREE.Sprite {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 156;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, c.width, c.height);

  // Outer metallic pill frame
  const pad = 10;
  const r = 28;
  const w = c.width - pad * 2;
  const h = c.height - pad * 2;

  const bgGrad = ctx.createLinearGradient(0, pad, 0, pad + h);
  bgGrad.addColorStop(0, 'rgba(7, 11, 25, 0.96)');
  bgGrad.addColorStop(1, 'rgba(3, 6, 16, 0.98)');
  ctx.fillStyle = bgGrad;
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 4.5;

  ctx.beginPath();
  if (ctx.roundRect) {
    ctx.roundRect(pad, pad, w, h, r);
  } else {
    ctx.rect(pad, pad, w, h);
  }
  ctx.fill();
  ctx.stroke();

  // Inner top highlight bar
  ctx.fillStyle = accentColor;
  ctx.globalAlpha = 0.22;
  ctx.beginPath();
  if (ctx.roundRect) {
    ctx.roundRect(pad + 6, pad + 6, w - 12, 46, 18);
  } else {
    ctx.rect(pad + 6, pad + 6, w - 12, 46);
  }
  ctx.fill();
  ctx.globalAlpha = 1;

  // Top primary text
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 37px "Outfit", "Noto Sans Oriya", "Noto Sans Devanagari", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(topLine, c.width / 2, 54);

  // Bottom subtext (Rashi + DMS / Score)
  ctx.fillStyle = accentColor;
  ctx.font = '800 30px "Outfit", "Noto Sans Oriya", "Noto Sans Devanagari", monospace';
  ctx.fillText(bottomLine, c.width / 2, 108);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(scaleX, scaleY, 1);
  return sprite;
}

function createMinimalRashiSprite(label: string, accentColor = '#f5d08a'): THREE.Sprite {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 68;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, c.width, c.height);

  // Subtle dark glass capsule without chunky box borders
  ctx.fillStyle = 'rgba(4, 9, 22, 0.72)';
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.38)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  if (ctx.roundRect) {
    ctx.roundRect(10, 10, c.width - 20, c.height - 20, 24);
  } else {
    ctx.rect(10, 10, c.width - 20, c.height - 20);
  }
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = accentColor;
  ctx.font = '800 28px "Outfit", "Noto Sans Oriya", "Noto Sans Devanagari", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, c.width / 2, c.height / 2 + 1);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthTest: true,
    depthWrite: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(0.96, 0.26, 1);
  return sprite;
}

const degToPos = (deg: number, radius: number, y = 0): THREE.Vector3 => {
  const rad = ((90 - deg) * Math.PI) / 180;
  return new THREE.Vector3(Math.cos(rad) * radius, y, Math.sin(rad) * radius);
};

export const MilanSynastry3D: React.FC<MilanSynastry3DProps> = ({ groomChart, brideChart, result }) => {
  const { language, formatNumber, tNakshatra, tRashi, tVerdict } = useI18n();
  const langKey = (language === 'or' || language === 'hi' ? language : 'en') as 'or' | 'hi' | 'en';
  const containerRef = useRef<HTMLDivElement>(null);

  const [preset, setPreset] = useState<CameraPreset>('synastry');
  const [paused, setPaused] = useState(false);
  const [showAllLabels, setShowAllLabels] = useState(false);
  const [webglSupported, setWebglSupported] = useState(true);
  const [selectedKoota, setSelectedKoota] = useState<ExtendedKootaDetail | null>(null);
  const [selectedNode, setSelectedNode] = useState<SelectedNodeInfo | null>(null);

  const presetRef = useRef<{ theta: number; phi: number; radius: number }>({ theta: 0.42, phi: 0.98, radius: 13.4 });
  const pausedRef = useRef(false);
  pausedRef.current = paused;

  // Keep latest chart/result refs so WebGL scene ONLY rebuilds when astronomical coordinates or toggle change — NEVER on name typing!
  const latestRef = useRef({ groomChart, brideChart, result, formatNumber });
  latestRef.current = { groomChart, brideChart, result, formatNumber };

  // Without a birth time there is no Lagna: it is then drawn for neither, as it is compared with the other
  const noLagna = Boolean(result.groomSummary?.manglikUnsure || result.brideSummary?.manglikUnsure);

  const astroKey = [
    noLagna ? 'noLagna' : 'lagna',
    groomChart.ascendantDegree.toFixed(4),
    groomChart.planets.Chandra.longitude.toFixed(4),
    groomChart.planets.Shukra.longitude.toFixed(4),
    groomChart.planets.Mangala.longitude.toFixed(4),
    groomChart.planets.Guru.longitude.toFixed(4),
    groomChart.planets.Surya.longitude.toFixed(4),
    groomChart.planets.Shani.longitude.toFixed(4),
    brideChart.ascendantDegree.toFixed(4),
    brideChart.planets.Chandra.longitude.toFixed(4),
    brideChart.planets.Shukra.longitude.toFixed(4),
    brideChart.planets.Mangala.longitude.toFixed(4),
    brideChart.planets.Guru.longitude.toFixed(4),
    brideChart.planets.Surya.longitude.toFixed(4),
    brideChart.planets.Shani.longitude.toFixed(4),
    result.totalScore.toFixed(2),
    result.percentage,
    langKey,
    showAllLabels ? '1' : '0',
  ].join('|');

  const pick = (o: { en: string; hi: string; or: string }) => o[langKey] || o.en;

  const applyPreset = (p: CameraPreset) => {
    setPreset(p);
    if (p === 'synastry') presetRef.current = { theta: 0.42, phi: 0.98, radius: 13.4 };
    else if (p === 'moon') presetRef.current = { theta: 0.85, phi: 0.80, radius: 9.6 };
    else if (p === 'venusMars') presetRef.current = { theta: -0.75, phi: 0.86, radius: 10.4 };
    else presetRef.current = { theta: 0.0, phi: 0.16, radius: 14.8 };
  };

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const { groomChart: gChart, brideChart: bChart, result: res, formatNumber: fmtNum } = latestRef.current;

    const width = Math.max(container.clientWidth || 720, 300);
    const height = Math.max(container.clientHeight || 480, 340);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch {
      setWebglSupported(false);
      return;
    }

    renderer.setPixelRatio(getSafePixelRatio(2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 160);

    // Cinematic NASA Observatory Day/Night Terminator Lighting (Realistic shading on spheres!)
    scene.add(new THREE.HemisphereLight(0xdbeafe, 0x090d1f, 0.52));
    const sunKeyLight = new THREE.DirectionalLight(0xfff5e4, 2.75);
    sunKeyLight.position.set(14, 16, 12);
    scene.add(sunKeyLight);

    const coolBackRim = new THREE.DirectionalLight(0x38bdf8, 0.72);
    coolBackRim.position.set(-12, 5, -14);
    scene.add(coolBackRim);

    const roseSideFill = new THREE.PointLight(0xf472b6, 0.95, 34);
    roseSideFill.position.set(10, 3.5, -9);
    scene.add(roseSideFill);

    const disposables: { dispose: () => void }[] = [];
    const track = <T extends { dispose: () => void }>(item: T): T => {
      disposables.push(item);
      return item;
    };

    // Deep-Space Multi-Magnitude Soft Starfield + Subtle Galactic Band (Deterministic PRNG)
    const starTex = track(createSoftStarTexture());
    const starRng = createSeededRng(2026108);
    const starCount = 1350;
    const starPositions = new Float32Array(starCount * 3);
    const starColors = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const inBand = i < 420;
      const r = 24 + starRng() * 44;
      const th = starRng() * Math.PI * 2;
      const ph = inBand
        ? Math.PI / 2 + (starRng() - 0.5) * 0.42 + Math.sin(th * 2) * 0.16
        : Math.acos(2 * starRng() - 1);
      starPositions[i * 3] = r * Math.sin(ph) * Math.cos(th);
      starPositions[i * 3 + 1] = r * Math.cos(ph);
      starPositions[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);

      const brightness = 0.55 + starRng() * 0.45;
      const tint =
        i % 5 === 0
          ? [1.0 * brightness, 0.88 * brightness, 0.68 * brightness]
          : i % 3 === 0
          ? [0.74 * brightness, 0.88 * brightness, 1.0 * brightness]
          : [0.96 * brightness, 0.97 * brightness, 1.0 * brightness];
      starColors[i * 3] = tint[0];
      starColors[i * 3 + 1] = tint[1];
      starColors[i * 3 + 2] = tint[2];
    }
    const starGeo = track(new THREE.BufferGeometry());
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(starColors, 3));
    const starMat = track(
      new THREE.PointsMaterial({
        size: 0.26,
        map: starTex,
        vertexColors: true,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    scene.add(new THREE.Points(starGeo, starMat));

    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    // 1. Translucent Deep-Space Celestial Glass & Gold Vernier Astrolabe Plane (No flat brown disc!)
    const mandalaTex = track(createKonarkAstrolabeFloorTexture());
    const mandalaPlane = new THREE.Mesh(
      track(new THREE.PlaneGeometry(12.8, 12.8)),
      track(
        new THREE.MeshBasicMaterial({
          map: mandalaTex,
          transparent: true,
          opacity: 0.92,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      )
    );
    mandalaPlane.rotation.x = -Math.PI / 2;
    mandalaPlane.position.y = -0.34;
    rootGroup.add(mandalaPlane);

    // 2. Photorealistic 4K NASA Blue Marble Earth + Fluffy Cloud Layer + GLSL Fresnel Rayleigh Atmosphere
    const earthFallback = track(createEarthFallbackTexture());
    const earthMat = track(
      new THREE.MeshStandardMaterial({
        map: earthFallback,
        roughness: 0.56,
        metalness: 0.08,
      })
    );
    loadCachedTexture('/textures/earth_day_4096.jpg', tex => {
      earthMat.map = tex;
      earthMat.needsUpdate = true;
    });
    loadCachedTexture('/textures/earth_specular_2048.jpg', tex => {
      earthMat.roughnessMap = tex;
      earthMat.needsUpdate = true;
    });

    const earthMesh = new THREE.Mesh(track(new THREE.SphereGeometry(1.06, 64, 48)), earthMat);
    earthMesh.rotation.z = (23.44 * Math.PI) / 180;
    rootGroup.add(earthMesh);

    // Realistic Cloud Deck (Normal blending so oceans stay crisp & clouds feel volumetric)
    const cloudMat = track(
      new THREE.MeshStandardMaterial({
        transparent: true,
        opacity: 0.0,
        roughness: 0.9,
        metalness: 0.0,
        depthWrite: false,
      })
    );
    loadCachedTexture('/textures/earth_clouds_1024.png', tex => {
      cloudMat.map = tex;
      cloudMat.alphaMap = tex;
      cloudMat.opacity = 0.62;
      cloudMat.needsUpdate = true;
    });
    const cloudMesh = new THREE.Mesh(track(new THREE.SphereGeometry(1.084, 48, 36)), cloudMat);
    cloudMesh.rotation.z = (23.44 * Math.PI) / 180;
    rootGroup.add(cloudMesh);

    // True Physics-Inspired GLSL Fresnel Rayleigh Scattering Atmosphere Limb Glow
    const atmoMat = track(
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.BackSide,
        blending: THREE.AdditiveBlending,
        uniforms: {
          glowColor: { value: new THREE.Color(0x38bdf8) },
        },
        vertexShader: `
          varying vec3 vNormal;
          varying vec3 vViewPos;
          void main() {
            vNormal = normalize(normalMatrix * normal);
            vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
            vViewPos = -mvPos.xyz;
            gl_Position = projectionMatrix * mvPos;
          }
        `,
        fragmentShader: `
          uniform vec3 glowColor;
          varying vec3 vNormal;
          varying vec3 vViewPos;
          void main() {
            vec3 viewDir = normalize(vViewPos);
            float fresnel = pow(clamp(0.72 - dot(vNormal, viewDir), 0.0, 1.0), 3.2);
            gl_FragColor = vec4(glowColor, fresnel * 0.85);
          }
        `,
      })
    );
    const atmoMesh = new THREE.Mesh(track(new THREE.SphereGeometry(1.20, 48, 36)), atmoMat);
    rootGroup.add(atmoMesh);

    // Brushed 24K Gold & Dark Obsidian Astrolabe Hardware Materials
    const armillaryGoldMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xeab308,
        emissive: 0x713f12,
        emissiveIntensity: 0.22,
        metalness: 0.92,
        roughness: 0.22,
      })
    );
    const obsidianRingMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x0f172a,
        emissive: 0x020617,
        emissiveIntensity: 0.2,
        metalness: 0.78,
        roughness: 0.28,
      })
    );

    // Delicate Precision 24K-Gold Armillary Gimbal Rings around Earth
    const armillaryEq = new THREE.Mesh(track(new THREE.TorusGeometry(1.30, 0.014, 18, 96)), armillaryGoldMat);
    armillaryEq.rotation.x = Math.PI / 2 - (23.44 * Math.PI) / 180;
    rootGroup.add(armillaryEq);

    const armillaryMeridian = new THREE.Mesh(track(new THREE.TorusGeometry(1.38, 0.011, 16, 96)), armillaryGoldMat);
    armillaryMeridian.rotation.y = Math.PI / 4;
    rootGroup.add(armillaryMeridian);

    // 3. Sculpted 3D Machined Obsidian-and-Gold Bhachakra Astrolabe Rim (Double Beveled Ring)
    const obsidianCasing = new THREE.Mesh(
      track(new THREE.TorusGeometry(5.78, 0.14, 18, 160)),
      obsidianRingMat
    );
    obsidianCasing.rotation.x = Math.PI / 2;
    obsidianCasing.scale.set(1, 1, 0.34);
    obsidianCasing.position.y = -0.04;
    rootGroup.add(obsidianCasing);

    const outerGoldRim = new THREE.Mesh(
      track(new THREE.TorusGeometry(5.96, 0.036, 20, 160)),
      armillaryGoldMat
    );
    outerGoldRim.rotation.x = Math.PI / 2;
    rootGroup.add(outerGoldRim);

    const innerGoldRim = new THREE.Mesh(
      track(new THREE.TorusGeometry(5.56, 0.024, 18, 140)),
      armillaryGoldMat
    );
    innerGoldRim.rotation.x = Math.PI / 2;
    rootGroup.add(innerGoldRim);

    const rashiLabels = RASHI_SHORT[langKey];
    for (let s = 0; s < 12; s++) {
      // Machined 3D Gold Divider Pin between 30° Rashis
      const divPos = degToPos(s * 30, 5.76, 0);
      const spoke = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.015, 0.015, 0.40, 10)),
        armillaryGoldMat
      );
      spoke.position.copy(divPos);
      spoke.rotation.z = Math.PI / 2;
      spoke.rotation.y = ((90 - s * 30) * Math.PI) / 180;
      rootGroup.add(spoke);

      // Sleek minimal Rashi capsule outside the gold rim (unobtrusive!)
      const midDeg = s * 30 + 15;
      const pos = degToPos(midDeg, 6.46, 0.02);
      const badge = createMinimalRashiSprite(`${RASHI_GLYPHS[s]} ${rashiLabels[s]}`, '#fde68a');
      badge.material = track(badge.material);
      if (badge.material.map) track(badge.material.map);
      badge.position.copy(pos);
      rootGroup.add(badge);
    }

    // 4. Precision Hairline Groom Orbit (Sapphire R=4.62) & Bride Orbit (Royal Rose R=2.98)
    const GROOM_R = 4.62;
    const BRIDE_R = 2.98;

    const groomTrackMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0369a1,
        emissiveIntensity: 0.55,
        metalness: 0.82,
        roughness: 0.22,
      })
    );
    const groomTrack = new THREE.Mesh(track(new THREE.TorusGeometry(GROOM_R, 0.018, 16, 160)), groomTrackMat);
    groomTrack.rotation.x = Math.PI / 2;
    groomTrack.position.y = 0.04;
    rootGroup.add(groomTrack);

    const brideTrackMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xf472b6,
        emissive: 0xbe185d,
        emissiveIntensity: 0.55,
        metalness: 0.82,
        roughness: 0.22,
      })
    );
    const brideTrack = new THREE.Mesh(track(new THREE.TorusGeometry(BRIDE_R, 0.018, 16, 140)), brideTrackMat);
    brideTrack.rotation.x = Math.PI / 2;
    brideTrack.position.y = -0.04;
    rootGroup.add(brideTrack);

    const getLon = (chart: BirthChartData, key: NodeKey) =>
      key === 'lagna' ? chart.ascendantDegree : chart.planets[key].longitude;
    const getSign = (chart: BirthChartData, key: NodeKey): ZodiacSign =>
      key === 'lagna' ? chart.ascendantSign : chart.planets[key].sign;

    const nodes = noLagna ? NODE_META.filter((n) => n.key !== 'lagna') : NODE_META;
    const interactiveMeshes: THREE.Object3D[] = [];
    const spinningPlanets: THREE.Mesh[] = [];

    // Circular angular de-clustering: spreads nearby planets radially & vertically so ZERO spheres ever clip!
    const RADIAL_SPREAD = [0, 0.34, -0.34, 0.52, -0.52];
    const VERTICAL_SPREAD = [0.06, 0.36, -0.14, 0.58, 0.22];

    const placePartnerNodes = (
      partner: 'groom' | 'bride',
      chart: BirthChartData,
      otherChart: BirthChartData,
      baseRadius: number,
      prefix: string,
      accentHexStr: string,
      bezelColorHex: number,
      yBase: number
    ) => {
      const positions: Record<string, THREE.Vector3> = {};
      const sorted = [...nodes]
        .map(n => ({ meta: n, lon: ((getLon(chart, n.key) % 360) + 360) % 360 }))
        .sort((a, b) => a.lon - b.lon);

      const clusterSlot = new Map<string, number>();
      let slot = 0;
      sorted.forEach((item, idx) => {
        if (idx === 0) {
          clusterSlot.set(item.meta.id, 0);
          return;
        }
        const prev = sorted[idx - 1];
        const diff = item.lon - prev.lon;
        if (diff < 24) {
          slot = (slot + 1) % RADIAL_SPREAD.length;
        } else {
          slot = 0;
        }
        clusterSlot.set(item.meta.id, slot);
      });
      // Handle 360° -> 0° wrap-around collision between last and first planet
      if (sorted.length > 1) {
        const first = sorted[0];
        const last = sorted[sorted.length - 1];
        const wrapDiff = 360 - last.lon + first.lon;
        if (wrapDiff < 24 && clusterSlot.get(last.meta.id) === clusterSlot.get(first.meta.id)) {
          clusterSlot.set(last.meta.id, 1);
        }
      }

      nodes.forEach(n => {
        const lon = getLon(chart, n.key);
        const sign = getSign(chart, n.key);
        const cSlot = clusterSlot.get(n.id) || 0;
        const rNode = baseRadius + RADIAL_SPREAD[cSlot];
        const yNode = yBase + VERTICAL_SPREAD[cSlot];
        const pos = degToPos(lon, rNode, yNode);
        const trackAnchor = degToPos(lon, baseRadius, yBase);
        positions[n.id] = pos;

        // Real NASA Planet Surface Texture with Realistic Lighting Contrast (Zero Neon Washout!)
        const fallbackTex = track(createFallbackPlanetTexture(n.key));
        const pMat = track(
          new THREE.MeshStandardMaterial({
            map: fallbackTex,
            roughness: n.key === 'lagna' ? 0.2 : n.key === 'Surya' ? 0.4 : 0.62,
            metalness: n.key === 'lagna' ? 0.88 : 0.08,
            emissive: n.key === 'Surya' ? 0xff9500 : n.hex,
            emissiveIntensity: n.key === 'Surya' ? 0.85 : n.key === 'lagna' ? 0.22 : 0.05,
          })
        );
        if (n.textureUrl) {
          loadCachedTexture(n.textureUrl, loaded => {
            pMat.map = loaded;
            pMat.needsUpdate = true;
          });
        }

        const sphere = new THREE.Mesh(track(new THREE.SphereGeometry(n.size, 48, 36)), pMat);
        sphere.position.copy(pos);
        sphere.userData = {
          kind: 'planet',
          info: {
            partner,
            key: n.key,
            label: `${prefix} • ${n.symbol} ${n[langKey]}`,
            sign,
            longitude: lon,
            counterpartLon: getLon(otherChart, n.key),
            counterpartSign: getSign(otherChart, n.key),
          } satisfies SelectedNodeInfo,
        };
        rootGroup.add(sphere);
        interactiveMeshes.push(sphere);
        spinningPlanets.push(sphere);

        // Razor-Fine Partner-Colored Equatorial Locator Halo Ring
        const bezelRing = new THREE.Mesh(
          track(new THREE.TorusGeometry(n.size * 1.28, 0.010, 14, 48)),
          track(
            new THREE.MeshStandardMaterial({
              color: bezelColorHex,
              emissive: bezelColorHex,
              emissiveIntensity: 0.65,
              metalness: 0.88,
              roughness: 0.2,
            })
          )
        );
        bezelRing.rotation.x = Math.PI / 2;
        sphere.add(bezelRing);

        // Saturn's Realistic Tilted 3D Cassini Ring
        if (n.key === 'Shani') {
          const sRingTex = track(createSaturnRingTexture());
          const sRing = new THREE.Mesh(
            track(new THREE.RingGeometry(n.size * 1.42, n.size * 2.28, 48)),
            track(
              new THREE.MeshBasicMaterial({
                map: sRingTex,
                side: THREE.DoubleSide,
                transparent: true,
                opacity: 0.88,
              })
            )
          );
          sRing.rotation.x = (66 * Math.PI) / 180;
          sphere.add(sRing);
        }

        // Subtle Realistic Atmospheric Corona (Strong for Sun, Delicate for Planets)
        const glow = new THREE.Sprite(
          track(
            new THREE.SpriteMaterial({
              map: track(createGlowTexture(n.glow, accentHexStr)),
              transparent: true,
              opacity: n.key === 'Surya' ? 0.68 : 0.22,
              blending: THREE.AdditiveBlending,
              depthWrite: false,
            })
          )
        );
        const glowMult = n.key === 'Surya' ? 3.5 : 2.15;
        glow.scale.set(n.size * glowMult, n.size * glowMult, 1);
        glow.position.copy(pos);
        rootGroup.add(glow);

        // Precision Gold Astronomical Pin connecting planet to its EXACT longitude on the orbital track
        const pinGeo = track(new THREE.BufferGeometry().setFromPoints([trackAnchor, pos]));
        const pinMat = track(
          new THREE.LineBasicMaterial({ color: bezelColorHex, transparent: true, opacity: 0.42 })
        );
        rootGroup.add(new THREE.Line(pinGeo, pinMat));

        const anchorDot = new THREE.Mesh(
          track(new THREE.SphereGeometry(0.036, 12, 12)),
          track(new THREE.MeshBasicMaterial({ color: bezelColorHex }))
        );
        anchorDot.position.copy(trackAnchor);
        rootGroup.add(anchorDot);

        // ZERO cluttered billboard boxes by default! Show clean staggered tags ONLY when user toggles "All Labels"
        if (showAllLabels) {
          const signShort = RASHI_SHORT[langKey][Math.floor((((lon % 360) + 360) % 360) / 30)];
          const dmsShort = fmtNum ? formatSignDMS(lon, false, fmtNum) : formatSignDMS(lon, false);
          const badge = createRichBillboardSprite(
            `${prefix} • ${n.symbol} ${n[langKey]}`,
            `${signShort} ${dmsShort}`,
            accentHexStr,
            1.42,
            0.42
          );
          badge.material = track(badge.material);
          if (badge.material.map) track(badge.material.map);
          badge.position.set(pos.x, pos.y + n.size + 0.42 + (cSlot % 3) * 0.28, pos.z);
          rootGroup.add(badge);
        }
      });
      return positions;
    };

    const gPrefix = langKey === 'or' ? 'ବର' : langKey === 'hi' ? 'वर' : 'Groom';
    const bPrefix = langKey === 'or' ? 'କନ୍ୟା' : langKey === 'hi' ? 'वधू' : 'Bride';
    const gPos = placePartnerNodes('groom', gChart, bChart, GROOM_R, gPrefix, '#38bdf8', 0x38bdf8, 0.04);
    const bPos = placePartnerNodes('bride', bChart, gChart, BRIDE_R, bPrefix, '#f472b6', 0xf472b6, -0.04);

    // 5. Sleek Crystalline Luminous 3D Synastry Energy Bridges (Unobstructed — No Blocking Floating Box!)
    const bridgeColorHex =
      res.totalScore >= 28 ? 0x10b981 : res.totalScore >= 21 ? 0xfbbf24 : res.totalScore >= 18 ? 0xf97316 : 0xf43f5e;

    const moonMid = gPos.Chandra.clone().add(bPos.Chandra).multiplyScalar(0.5);
    moonMid.y += 2.45;
    const moonCurve = new THREE.QuadraticBezierCurve3(gPos.Chandra, moonMid, bPos.Chandra);
    const moonArc = new THREE.Mesh(
      track(new THREE.TubeGeometry(moonCurve, 72, 0.028, 14, false)),
      track(
        new THREE.MeshStandardMaterial({
          color: bridgeColorHex,
          emissive: bridgeColorHex,
          emissiveIntensity: 1.05,
          roughness: 0.12,
          metalness: 0.35,
          transparent: true,
          opacity: 0.92,
        })
      )
    );
    rootGroup.add(moonArc);

    // Delicate golden harmonic aura thread curving above Moon-Moon bridge
    const moonMidUpper = moonMid.clone();
    moonMidUpper.y += 0.18;
    const moonUpperCurve = new THREE.QuadraticBezierCurve3(gPos.Chandra, moonMidUpper, bPos.Chandra);
    rootGroup.add(
      new THREE.Mesh(
        track(new THREE.TubeGeometry(moonUpperCurve, 56, 0.009, 10, false)),
        track(new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.62 }))
      )
    );

    // 3 Luminous Photons travelling along the Primary Moon-Moon Synastry Bridge
    const pulseBeads: THREE.Mesh[] = [0, 1, 2].map(() => {
      const b = new THREE.Mesh(
        track(new THREE.SphereGeometry(0.085, 16, 16)),
        track(new THREE.MeshBasicMaterial({ color: 0xffffff }))
      );
      rootGroup.add(b);
      return b;
    });

    // Translucent Secondary Attraction & Blessing Filaments (Venus-Mars, Mars-Venus, Guru-Chandra, Lagna-Lagna)
    const buildSecondaryArc = (from: THREE.Vector3, to: THREE.Vector3, lift: number, hex: number) => {
      const mid = from.clone().add(to).multiplyScalar(0.5);
      mid.y += lift;
      const curve = new THREE.QuadraticBezierCurve3(from, mid, to);
      const geo = track(new THREE.TubeGeometry(curve, 52, 0.015, 10, false));
      const mat = track(
        new THREE.MeshStandardMaterial({
          color: hex,
          emissive: hex,
          emissiveIntensity: 0.85,
          transparent: true,
          opacity: 0.66,
          roughness: 0.2,
        })
      );
      rootGroup.add(new THREE.Mesh(geo, mat));
      return curve;
    };
    const vmCurve1 = buildSecondaryArc(gPos.Shukra, bPos.Mangala, 1.55, 0xf472b6);
    const vmCurve2 = buildSecondaryArc(gPos.Mangala, bPos.Shukra, 1.32, 0xf97316);
    buildSecondaryArc(gPos.Guru, bPos.Chandra, 1.72, 0xfbbf24);
    if (!noLagna) buildSecondaryArc(gPos.lagna, bPos.lagna, 1.88, 0xfde047);

    const vmBead1 = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.062, 12, 12)),
      track(new THREE.MeshBasicMaterial({ color: 0xfbcfe8 }))
    );
    const vmBead2 = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.062, 12, 12)),
      track(new THREE.MeshBasicMaterial({ color: 0xfed7aa }))
    );
    rootGroup.add(vmBead1, vmBead2);

    // 6. 8 Flush-Mounted Faceted 3D Ashtakoota Ratna Jewels set in 24K-Gold Bezels on the Outer Astrolabe Rim
    const kootaGems: THREE.Mesh[] = [];
    res.kootas.forEach((k, idx) => {
      const ang = (idx * Math.PI * 2) / 8 - Math.PI / 2;
      const hexStr = KOOTA_COLOR[k.status] || '#fbbf24';
      const pillarRadius = 5.76;
      const px = Math.cos(ang) * pillarRadius;
      const pz = Math.sin(ang) * pillarRadius;

      const collar = new THREE.Mesh(
        track(new THREE.TorusGeometry(0.20, 0.026, 16, 36)),
        armillaryGoldMat
      );
      collar.rotation.x = Math.PI / 2;
      collar.position.set(px, 0.04, pz);
      rootGroup.add(collar);

      const gemSize = 0.14 + (k.points / Math.max(1, k.maxPoints)) * 0.045;
      const gem = new THREE.Mesh(
        track(new THREE.OctahedronGeometry(gemSize, 1)),
        track(
          new THREE.MeshStandardMaterial({
            color: hexStr,
            emissive: hexStr,
            emissiveIntensity: 0.65,
            metalness: 0.25,
            roughness: 0.08,
          })
        )
      );
      gem.position.set(px, 0.14, pz);
      gem.userData = { kind: 'koota', koota: k };
      rootGroup.add(gem);
      interactiveMeshes.push(gem);
      kootaGems.push(gem);

      if (showAllLabels) {
        const kShortName = (k.name[langKey] || k.name.en).split(' ')[0];
        const kScoreStr = `${fmtNum(k.points)}/${fmtNum(k.maxPoints)}`;
        const kSprite = createRichBillboardSprite(`💎 ${kShortName}`, kScoreStr, hexStr, 1.16, 0.36);
        kSprite.material = track(kSprite.material);
        if (kSprite.material.map) track(kSprite.material.map);
        kSprite.position.set(px, 0.54, pz);
        rootGroup.add(kSprite);
      }
    });

    // Interactive Pointer Orbit + Click-to-Inspect Raycaster + Wheel Zoom
    let camTheta = presetRef.current.theta;
    let camPhi = presetRef.current.phi;
    let camRadius = presetRef.current.radius;
    let velTheta = 0;
    let velPhi = 0;
    let dragging = false;
    let dragDist = 0;
    let lastX = 0;
    let lastY = 0;

    const canvas = renderer.domElement;
    canvas.style.touchAction = 'none';
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();

    const onPointerDown = (e: PointerEvent) => {
      dragging = true;
      dragDist = 0;
      lastX = e.clientX;
      lastY = e.clientY;
      canvas.setPointerCapture?.(e.pointerId);
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      dragDist += Math.hypot(dx, dy);
      lastX = e.clientX;
      lastY = e.clientY;
      velTheta = -dx * 0.0075;
      velPhi = -dy * 0.0055;
      camTheta += velTheta;
      camPhi = Math.max(0.16, Math.min(1.42, camPhi + velPhi));
    };
    const onPointerUp = (e: PointerEvent) => {
      if (!dragging) return;
      dragging = false;
      canvas.releasePointerCapture?.(e.pointerId);
      if (dragDist < 6) {
        const rect = canvas.getBoundingClientRect();
        pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointerNdc, camera);
        const hits = raycaster.intersectObjects(interactiveMeshes, false);
        if (hits.length > 0) {
          const ud = hits[0].object.userData;
          if (ud?.kind === 'koota' && ud.koota) {
            setSelectedNode(null);
            setSelectedKoota(ud.koota);
          } else if (ud?.kind === 'planet' && ud.info) {
            setSelectedKoota(null);
            setSelectedNode(ud.info);
          }
        }
      }
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      camRadius = Math.max(6.4, Math.min(20.5, camRadius + e.deltaY * 0.006));
      presetRef.current.radius = camRadius;
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('wheel', onWheel, { passive: false });

    const ro = new ResizeObserver(() => {
      const w = Math.max(container.clientWidth || 720, 300);
      const h = Math.max(container.clientHeight || 480, 340);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    ro.observe(container);

    // Visibility-gated 35-FPS loop for silky smooth scroll & low GPU load
    let isVisible = true;
    let io: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== 'undefined') {
      io = new IntersectionObserver(
        entries => {
          isVisible = Boolean(entries[0]?.isIntersecting);
        },
        { threshold: 0.02 }
      );
      io.observe(container);
    }

    let rafId = 0;
    let clock = 0;
    let lastRenderMs = 0;
    const MIN_FRAME_MS = 1000 / 35;
    let lastPreset = presetRef.current;

    const animate = (nowMs = 0) => {
      rafId = requestAnimationFrame(animate);
      if (document.hidden || !isVisible) return;
      if (nowMs > 0 && nowMs - lastRenderMs < MIN_FRAME_MS) return;
      lastRenderMs = nowMs;

      if (lastPreset !== presetRef.current) {
        camTheta += (presetRef.current.theta - camTheta) * 0.09;
        camPhi += (presetRef.current.phi - camPhi) * 0.09;
        camRadius += (presetRef.current.radius - camRadius) * 0.09;
        if (Math.abs(presetRef.current.theta - camTheta) < 0.005 && Math.abs(presetRef.current.phi - camPhi) < 0.005) {
          lastPreset = presetRef.current;
        }
      }

      if (!dragging) {
        camTheta += velTheta;
        camPhi = Math.max(0.16, Math.min(1.42, camPhi + velPhi));
        velTheta *= 0.92;
        velPhi *= 0.92;
        if (!pausedRef.current) {
          clock += 0.022;
          camTheta += 0.0018;
        }
      }

      if (!pausedRef.current) {
        earthMesh.rotation.y += 0.0038;
        cloudMesh.rotation.y += 0.0052;
        armillaryEq.rotation.z += 0.0020;
        armillaryMeridian.rotation.y -= 0.0024;
        spinningPlanets.forEach(p => {
          p.rotation.y += 0.007;
        });
        kootaGems.forEach(gem => {
          gem.rotation.y += 0.014;
        });
      }

      pulseBeads.forEach((bead, i) => {
        const tPulse = (clock * 0.28 + i / 3) % 1;
        bead.position.copy(moonCurve.getPoint(tPulse));
      });
      vmBead1.position.copy(vmCurve1.getPoint((clock * 0.24) % 1));
      vmBead2.position.copy(vmCurve2.getPoint((clock * 0.24 + 0.5) % 1));

      camera.position.set(
        camRadius * Math.sin(camPhi) * Math.sin(camTheta),
        camRadius * Math.cos(camPhi),
        camRadius * Math.sin(camPhi) * Math.cos(camTheta)
      );
      camera.lookAt(0, 0.22, 0);
      renderer.render(scene, camera);
    };
    animate(0);

    return () => {
      cancelAnimationFrame(rafId);
      io?.disconnect();
      ro.disconnect();
      canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('wheel', onWheel);
      disposables.forEach(d => d.dispose());
      renderer.dispose();
    };
  }, [astroKey]);

  const zoom = (delta: number) => {
    presetRef.current = {
      ...presetRef.current,
      radius: Math.max(6.4, Math.min(20.5, presetRef.current.radius + delta)),
    };
  };

  const scoreToneClass =
    result.totalScore >= 28
      ? 'border-emerald-400/50 text-emerald-300'
      : result.totalScore >= 21
      ? 'border-amber-400/50 text-amber-300'
      : result.totalScore >= 18
      ? 'border-orange-400/50 text-orange-300'
      : 'border-rose-400/50 text-rose-300';

  return (
    <div className="relative overflow-hidden rounded-[1.8rem] border-2 border-amber-400/40 bg-gradient-to-br from-[#050814] via-[#04060f] to-[#0d0718] shadow-[0_24px_65px_-20px_rgba(0,0,0,0.85)]">
      {/* Header Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-amber-400/20 bg-[#060a16]/95 px-4 py-3 sm:px-5">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-amber-400/45 bg-gradient-to-br from-amber-500/25 to-amber-700/15 text-amber-300 shadow-inner">
              <Orbit className="h-4 w-4" />
            </span>
            <div>
              <h3 className="text-sm font-black text-slate-100 sm:text-base font-serif tracking-wide">
                {langKey === 'or'
                  ? 'ଦୁହିଁଙ୍କ ଗ୍ରହ 3D ରେ'
                  : langKey === 'hi'
                  ? 'दोनों के ग्रह 3D में'
                  : 'Both charts in 3D'}
              </h3>
              <p className="text-[11px] text-slate-400">
                {langKey === 'or'
                  ? `${result.groomName} (${tNakshatra(result.groomMoon.nakshatra)}) ↔ ${result.brideName} (${tNakshatra(result.brideMoon.nakshatra)}) • ଗ୍ରହ ଓ ୮ କୁଟର ସ୍ତମ୍ଭ`
                  : langKey === 'hi'
                  ? `${result.groomName} (${tNakshatra(result.groomMoon.nakshatra)}) ↔ ${result.brideName} (${tNakshatra(result.brideMoon.nakshatra)}) • ग्रह और ८ कूट के स्तंभ`
                  : `${result.groomName} (${tNakshatra(result.groomMoon.nakshatra)}) ↔ ${result.brideName} (${tNakshatra(result.brideMoon.nakshatra)}) • planets and 8 Koota pillars`}
              </p>
            </div>
          </div>
        </div>

        {/* Camera Preset Pills + Controls */}
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'synastry', icon: Sparkles, or: '୩D ମଣ୍ଡଳ', hi: '3D मण्डल', en: '3D Synastry' },
              { id: 'moon', icon: Heart, or: 'ଚନ୍ଦ୍ର ସେତୁ', hi: 'चंद्र सेतु', en: 'Moon Bridge' },
              { id: 'venusMars', icon: Flame, or: 'ଶୁକ୍ର-ମଙ୍ଗଳ', hi: 'शुक्र-मंगल', en: 'Venus-Mars' },
              { id: 'top', icon: Eye, or: 'ଶୀର୍ଷ ଚକ୍ର', hi: 'शीर्ष चक्र', en: 'Top Chakra' },
            ] as const
          ).map(tab => {
            const Icon = tab.icon;
            const active = preset === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => applyPreset(tab.id)}
                className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-[11px] font-bold transition-colors cursor-pointer ${
                  active
                    ? 'border-amber-300 bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 shadow-md'
                    : 'border-white/10 bg-white/5 text-slate-300 hover:border-amber-400/40 hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab[langKey]}</span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setShowAllLabels(v => !v)}
            title="Toggle all planet labels"
            className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-[11px] font-bold transition-colors cursor-pointer ${
              showAllLabels
                ? 'border-cyan-400/60 bg-cyan-500/20 text-cyan-200'
                : 'border-white/10 bg-white/5 text-slate-300 hover:text-white'
            }`}
          >
            <Tag className="h-3 w-3" />
            <span>{langKey === 'or' ? 'ସବୁ ନାମ' : langKey === 'hi' ? 'सभी नाम' : 'All Labels'}</span>
          </button>

          <div className="flex items-center gap-1 rounded-xl border border-white/10 bg-slate-900/90 p-1">
            <button type="button" onClick={() => zoom(-1.4)} title="Zoom in" className="rounded-lg p-1 text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer">
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
            <button type="button" onClick={() => zoom(1.4)} title="Zoom out" className="rounded-lg p-1 text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer">
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <button type="button" onClick={() => setPaused(p => !p)} title={paused ? 'Play' : 'Pause'} className="rounded-lg p-1 text-amber-300 hover:bg-white/10 cursor-pointer">
              {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
            </button>
            <button type="button" onClick={() => applyPreset('synastry')} title="Reset view" className="rounded-lg p-1 text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer">
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* 3D WebGL Viewport OR Vector Fallback */}
      <div className="relative h-[360px] sm:h-[480px] lg:h-[520px] w-full">
        {webglSupported ? (
          <div ref={containerRef} className="h-full w-full cursor-grab active:cursor-grabbing" />
        ) : (
          <div className="flex h-full w-full items-center justify-center p-4">
            <MilanSynastryMandalaSvg groomChart={groomChart} brideChart={brideChart} result={result} dark />
          </div>
        )}

        {/* Top-Left Partner Orbit Legend Overlay */}
        <div className="pointer-events-none absolute left-3 top-3 flex max-w-[66%] flex-wrap gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-400/45 bg-[#050a18]/88 px-3 py-1 text-[11px] font-bold text-sky-200 backdrop-blur-md shadow-lg">
            <span className="h-2.5 w-2.5 rounded-full bg-sky-400 ring-2 ring-sky-300/40" />
            {result.groomName}: {tRashi(groomChart.planets.Chandra.sign)} • {tNakshatra(result.groomMoon.nakshatra)}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-pink-400/45 bg-[#050a18]/88 px-3 py-1 text-[11px] font-bold text-pink-200 backdrop-blur-md shadow-lg">
            <span className="h-2.5 w-2.5 rounded-full bg-pink-400 ring-2 ring-pink-300/40" />
            {result.brideName}: {tRashi(brideChart.planets.Chandra.sign)} • {tNakshatra(result.brideMoon.nakshatra)}
          </span>
        </div>

        {/* Top-Right Clean Glassmorphic Synastry Score Crest HUD (Never blocks Earth or Planets!) */}
        <div className={`pointer-events-none absolute right-3 top-3 hidden sm:flex flex-col items-end rounded-2xl border bg-[#050a18]/88 px-3.5 py-2 backdrop-blur-md shadow-xl ${scoreToneClass}`}>
          <div className="flex items-center gap-1.5 text-[11px] font-black tracking-wide">
            <Sparkles className="h-3.5 w-3.5" />
            <span>
              {langKey === 'or'
                ? `ଗୁଣ ମେଳକ: ${formatNumber(gunText(result))}/${formatNumber(36)}`
                : langKey === 'hi'
                ? `गुण मिलान: ${formatNumber(gunText(result))}/${formatNumber(36)}`
                : `Guna Score: ${formatNumber(gunText(result))}/${formatNumber(36)}`}
            </span>
          </div>
          <div className="mt-0.5 text-[0.6875rem] font-bold text-slate-300">
            {gunVaries(result) ? gunVariesLabel(langKey) : `${formatNumber(result.percentage)}% • ${tVerdict(result.verdict)}`}
          </div>
        </div>

        {/* Selected Planet 3D Telemetry Card */}
        {selectedNode && (
          <div className="absolute bottom-3 left-3 right-3 sm:right-auto sm:max-w-md rounded-2xl border-2 border-amber-400/50 bg-[#060a17]/95 p-3.5 text-xs shadow-2xl">
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <span className="font-black text-amber-300 text-sm">{selectedNode.label}</span>
              <button
                type="button"
                onClick={() => setSelectedNode(null)}
                className="rounded-lg bg-slate-800/80 p-1 text-slate-300 hover:text-white cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="text-slate-200 space-y-1">
              <div>
                {tRashi(selectedNode.sign)} ({formatSignDMS(selectedNode.longitude, true, formatNumber)})
              </div>
              <div className="text-[11px] text-slate-400">
                {langKey === 'or' ? 'ସହଭାଗୀ ଗ୍ରହ ସ୍ଥିତି' : langKey === 'hi' ? 'सहभागी ग्रह स्थिति' : 'Partner Counterpart'}:{' '}
                <strong className="text-slate-200">
                  {tRashi(selectedNode.counterpartSign)} ({formatSignDMS(selectedNode.counterpartLon, false, formatNumber)})
                </strong>{' '}
                • Δ{' '}
                {formatNumber(
                  Math.round(
                    Math.min(
                      Math.abs(selectedNode.longitude - selectedNode.counterpartLon),
                      360 - Math.abs(selectedNode.longitude - selectedNode.counterpartLon)
                    )
                  )
                )}
                °
              </div>
            </div>
          </div>
        )}

        {/* Bottom Hint */}
        <div className="pointer-events-none absolute bottom-3 right-3 rounded-xl border border-amber-400/25 bg-[#060a17]/90 px-3 py-1.5 text-[0.6875rem] text-slate-300 shadow-lg flex items-center gap-1.5">
          <Compass className="h-3.5 w-3.5 text-amber-400" />
          <span>
            {langKey === 'or'
              ? 'ଡ୍ରାଗ୍ କରି ୩D ଘୂରାନ୍ତୁ • ଗ୍ରହ ବା ରତ୍ନ ସ୍ତମ୍ଭ କ୍ଲିକ୍ କରନ୍ତୁ'
              : langKey === 'hi'
              ? 'ड्रैग कर 3D घुमाएँ • ग्रह या रत्न स्तंभ पर क्लिक करें'
              : 'Drag to orbit 3D • Click any Planet or Koota Gem Pillar'}
          </span>
        </div>
      </div>

      {/* Bottom Interactive 8-Ashtakoota Ratna Strip */}
      <div className="border-t border-amber-400/20 bg-[#060a16]/95 px-4 py-3">
        <div className="flex flex-wrap items-center justify-center gap-1.5 sm:justify-start">
          {result.kootas.map(k => {
            const active = selectedKoota?.key === k.key;
            const col = KOOTA_COLOR[k.status] || '#fbbf24';
            return (
              <button
                key={k.key}
                type="button"
                onClick={() => {
                  setSelectedNode(null);
                  setSelectedKoota(active ? null : k);
                }}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-[11px] font-bold transition-colors cursor-pointer ${
                  active
                    ? 'border-amber-400 bg-amber-500/20 text-white shadow'
                    : 'border-white/10 bg-white/[0.04] text-slate-200 hover:border-amber-400/35'
                }`}
              >
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: col }} />
                <span>
                  {k.key === 'grahaMaitri'
                    ? (langKey === 'or' ? 'ମୈତ୍ରୀ' : langKey === 'hi' ? 'मैत्री' : 'Maitri')
                    : pick(k.name).split(' ')[0]}
                </span>
                <span className="text-amber-300 font-mono">{formatNumber(k.points)}/{formatNumber(k.maxPoints)}</span>
              </button>
            );
          })}
        </div>

        {selectedKoota && (
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-400/35 bg-[#0b1124] px-3.5 py-2.5 text-xs">
            <div>
              <span className="font-black text-amber-300">{pick(selectedKoota.name)}: </span>
              <span className="font-semibold text-slate-100">{pick(selectedKoota.headline)}</span>
              <span className="ml-2 text-slate-300">({pick(selectedKoota.detail)})</span>
            </div>
            {selectedKoota.remedy && (
              <span className="text-[11px] font-bold text-amber-300">✦ {pick(selectedKoota.remedy)}</span>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

/**
 * Pure SVG Vector Synastry Mandala (used identically as 3D fallback & inside Page 2 of A4 PDF/Print).
 */
export const MilanSynastryMandalaSvg: React.FC<{
  groomChart: BirthChartData;
  brideChart: BirthChartData;
  result: AdvancedMilanResult;
  dark?: boolean;
}> = ({ groomChart, brideChart, result, dark = false }) => {
  const { language, formatNumber } = useI18n();
  const langKey = (language === 'or' || language === 'hi' ? language : 'en') as 'or' | 'hi' | 'en';
  const cx = 130;
  const cy = 124;
  const rOuter = 94;
  const rGroom = 74;
  const rBride = 53;

  const pt = (deg: number, r: number) => {
    const a = ((deg - 90) * Math.PI) / 180;
    return { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) };
  };

  const gMoon = pt(groomChart.planets.Chandra.longitude, rGroom);
  const bMoon = pt(brideChart.planets.Chandra.longitude, rBride);
  const gVenus = pt(groomChart.planets.Shukra.longitude, rGroom);
  const bMars = pt(brideChart.planets.Mangala.longitude, rBride);
  const gMars = pt(groomChart.planets.Mangala.longitude, rGroom);
  const bVenus = pt(brideChart.planets.Shukra.longitude, rBride);
  const noLagna = Boolean(result.groomSummary?.manglikUnsure || result.brideSummary?.manglikUnsure);
  const gLagna = pt(groomChart.ascendantDegree, rGroom);
  const bLagna = pt(brideChart.ascendantDegree, rBride);

  const ink = dark ? '#f8fafc' : '#78350f';
  const sub = dark ? '#94a3b8' : '#57534e';
  const ringCol = dark ? '#334155' : '#d97706';
  const signs = RASHI_SHORT[langKey];

  const moonStroke =
    result.totalScore >= 28 ? '#059669' : result.totalScore >= 21 ? '#0284c7' : result.totalScore >= 18 ? '#d97706' : '#dc2626';

  return (
    <svg viewBox="0 0 260 250" className="w-full h-full max-h-[168px]">
      <defs>
        <radialGradient id={dark ? 'synBgDark' : 'synBgLight'} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={dark ? '#1e1b4b' : '#fef3c7'} />
          <stop offset="62%" stopColor={dark ? '#0f172a' : '#fffbeb'} />
          <stop offset="100%" stopColor={dark ? '#060a17' : '#ffedd5'} />
        </radialGradient>
        <radialGradient id={dark ? 'synCoreDark' : 'synCoreLight'} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={dark ? '#312e81' : '#fde68a'} />
          <stop offset="100%" stopColor={dark ? '#1e293b' : '#fef3c7'} />
        </radialGradient>
      </defs>
      {/* Outer Zodiac Halo Ring */}
      <circle cx={cx} cy={cy} r={rOuter + 18} fill={dark ? '#090e1f' : '#fff7ed'} stroke={dark ? '#475569' : '#e11d48'} strokeOpacity="0.28" strokeWidth="1" />
      <circle cx={cx} cy={cy} r={rOuter} fill={`url(#${dark ? 'synBgDark' : 'synBgLight'})`} stroke="#b45309" strokeWidth="1.8" />
      <circle cx={cx} cy={cy} r={rGroom} fill="none" stroke="#0284c7" strokeOpacity="0.58" strokeWidth="1.2" strokeDasharray="3.5 2" />
      <circle cx={cx} cy={cy} r={rBride} fill="none" stroke="#db2777" strokeOpacity="0.58" strokeWidth="1.2" strokeDasharray="3.5 2" />
      <circle cx={cx} cy={cy} r="23" fill={`url(#${dark ? 'synCoreDark' : 'synCoreLight'})`} stroke="#b45309" strokeWidth="1.3" />

      {signs.map((s, i) => {
        const divP1 = pt(i * 30, rBride - 10);
        const divP2 = pt(i * 30, rOuter);
        const lblP = pt(i * 30 + 15, rOuter + 10);
        return (
          <g key={s}>
            <line x1={divP1.x} y1={divP1.y} x2={divP2.x} y2={divP2.y} stroke={ringCol} strokeOpacity="0.45" strokeWidth="0.7" />
            <text x={lblP.x} y={lblP.y + 2.5} fontSize="6.8" fontWeight="800" fill={ink} textAnchor="middle">
              {s}
            </text>
          </g>
        );
      })}

      {/* Synastry Chords */}
      {!noLagna && <line x1={gLagna.x} y1={gLagna.y} x2={bLagna.x} y2={bLagna.y} stroke="#ca8a04" strokeWidth="1.2" strokeDasharray="2.5 2" />}
      <line x1={gVenus.x} y1={gVenus.y} x2={bMars.x} y2={bMars.y} stroke="#ec4899" strokeWidth="1.25" strokeOpacity="0.8" />
      <line x1={gMars.x} y1={gMars.y} x2={bVenus.x} y2={bVenus.y} stroke="#f97316" strokeWidth="1.25" strokeOpacity="0.8" />
      <line x1={gMoon.x} y1={gMoon.y} x2={bMoon.x} y2={bMoon.y} stroke={moonStroke} strokeWidth="2.6" strokeLinecap="round" />

      {/* Center Guna Core */}
      <text x={cx} y={cy - 1} fontSize="11" fontWeight="900" fill={dark ? '#fbbf24' : '#7c1d18'} textAnchor="middle">
        {formatNumber(gunText(result))}/{formatNumber(36)}
      </text>
      <text x={cx} y={cy + 10} fontSize="6.8" fontWeight="800" fill={sub} textAnchor="middle">
        {gunVaries(result) ? '' : `${formatNumber(result.percentage)}%`}
      </text>

      {/* Nodes */}
      {[
        { p: gMoon, col: '#0284c7', lbl: '☽' },
        { p: bMoon, col: '#db2777', lbl: '☽' },
        { p: gVenus, col: '#0ea5e9', lbl: '♀' },
        { p: bVenus, col: '#e11d48', lbl: '♀' },
        { p: gMars, col: '#1d4ed8', lbl: '♂' },
        { p: bMars, col: '#9d174d', lbl: '♂' },
        ...(noLagna
          ? []
          : [
              { p: gLagna, col: '#b45309', lbl: 'L' },
              { p: bLagna, col: '#7c3aed', lbl: 'L' },
            ]),
      ].map((n, idx) => (
        <g key={idx}>
          <circle cx={n.p.x} cy={n.p.y} r="6.4" fill={n.col} stroke="#ffffff" strokeWidth="1.2" />
          <text x={n.p.x} y={n.p.y + 2.3} fontSize="6.2" fontWeight="900" fill="#ffffff" textAnchor="middle">
            {n.lbl}
          </text>
        </g>
      ))}
    </svg>
  );
};
