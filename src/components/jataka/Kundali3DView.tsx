import { getSafePixelRatio } from '../../core/ui/appearance';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { PlanetName, PlanetPosition, HouseInfo, VargaType, ZodiacSign } from '../../types/jataka';
import { useI18n } from '../../localization/i18n';
import {
  DIGNITY_NAMES_TRILINGUAL,
  evaluatePlanetSignDignity,
  formatSignDMS,
  getLocalizedPlanet,
  getPlanetShortCode,
  JatakaLang
} from '../../core/jataka/jataka_localization';
import {
  Sparkles, RotateCcw, Play, Pause,
  Compass, Flame, X, Maximize2, ZoomIn, ZoomOut, Eye, Orbit
} from 'lucide-react';

interface Props {
  planetsRecord?: Record<PlanetName, PlanetPosition>;
  houses: HouseInfo[];
  ascendantDegree?: number;
  vargaCode?: VargaType;
  compact?: boolean;
  onOpenFull3D?: () => void;
}

const ALL_GRAHAS: PlanetName[] = ['Surya', 'Chandra', 'Mangala', 'Budha', 'Guru', 'Shukra', 'Shani', 'Rahu', 'Ketu'];

const ZODIAC_METADATA: Array<{ sign: ZodiacSign; glyph: string; color: string }> = [
  { sign: 'Mesha',     glyph: '♈', color: '#f97316' },
  { sign: 'Vrishabha', glyph: '♉', color: '#10b981' },
  { sign: 'Mithuna',   glyph: '♊', color: '#06b6d4' },
  { sign: 'Karka',     glyph: '♋', color: '#3b82f6' },
  { sign: 'Simha',     glyph: '♌', color: '#f59e0b' },
  { sign: 'Kanya',     glyph: '♍', color: '#059669' },
  { sign: 'Tula',      glyph: '♎', color: '#0ea5e9' },
  { sign: 'Vrischika', glyph: '♏', color: '#6366f1' },
  { sign: 'Dhanu',     glyph: '♐', color: '#ea580c' },
  { sign: 'Makara',    glyph: '♑', color: '#047857' },
  { sign: 'Kumbha',    glyph: '♒', color: '#0284c7' },
  { sign: 'Meena',     glyph: '♓', color: '#4f46e5' }
];

const PLANET_SPECS: Record<PlanetName, {
  color: number;
  glowColor: string;
  size: number;
  symbol: string;
  textureUrl: string;
  baseRadius: number;
  spinSpeed: number;
  inclination: number;
}> = {
  Surya:   { color: 0xffaa00, glowColor: '#f59e0b', size: 1.08, symbol: '☀️', textureUrl: '/textures/sun.jpg',       baseRadius: 6.4, spinSpeed: 0.25, inclination: 0.04 },
  Chandra: { color: 0xe2e8f0, glowColor: '#cbd5e1', size: 0.72, symbol: '🌙', textureUrl: '/textures/moon_1024.jpg', baseRadius: 7.0, spinSpeed: 0.18, inclination: 0.12 },
  Mangala: { color: 0xef4444, glowColor: '#f87171', size: 0.70, symbol: '♂',  textureUrl: '/textures/mars.jpg',      baseRadius: 7.6, spinSpeed: 0.42, inclination: 0.06 },
  Budha:   { color: 0x10b981, glowColor: '#34d399', size: 0.64, symbol: '☿',  textureUrl: '/textures/mercury.jpg',   baseRadius: 8.2, spinSpeed: 0.35, inclination: 0.08 },
  Guru:    { color: 0xfbbf24, glowColor: '#fbbf24', size: 1.22, symbol: '♃',  textureUrl: '/textures/jupiter.jpg',   baseRadius: 8.9, spinSpeed: 0.55, inclination: 0.04 },
  Shukra:  { color: 0xf8fafc, glowColor: '#e2e8f0', size: 0.78, symbol: '♀',  textureUrl: '/textures/venus.jpg',     baseRadius: 9.6, spinSpeed: -0.22, inclination: 0.07 },
  Shani:   { color: 0x818cf8, glowColor: '#a5b4fc', size: 1.04, symbol: '♄',  textureUrl: '/textures/saturn.jpg',    baseRadius: 10.3, spinSpeed: 0.48, inclination: 0.09 },
  Rahu:    { color: 0x64748b, glowColor: '#94a3b8', size: 0.68, symbol: '☊',  textureUrl: '/textures/neptune.jpg',   baseRadius: 11.0, spinSpeed: -0.30, inclination: 0.24 },
  Ketu:    { color: 0xc2410c, glowColor: '#fb923c', size: 0.68, symbol: '☋',  textureUrl: '/textures/uranus.jpg',    baseRadius: 11.0, spinSpeed: -0.30, inclination: -0.24 }
};

const JATAKA_NASA_TEX_CACHE = new Map<string, THREE.Texture>();
let jatakaTexLoader: THREE.TextureLoader | null = null;

function loadNasaTexture(url: string, onLoad: (tex: THREE.Texture) => void): void {
  if (typeof window === 'undefined') return;
  const cached = JATAKA_NASA_TEX_CACHE.get(url);
  if (cached) {
    onLoad(cached);
    return;
  }
  if (!jatakaTexLoader) jatakaTexLoader = new THREE.TextureLoader();
  const tex = jatakaTexLoader.load(
    url,
    loaded => {
      loaded.colorSpace = THREE.SRGBColorSpace;
      loaded.needsUpdate = true;
      onLoad(loaded);
    },
    undefined,
    () => { /* fallback procedural texture remains active */ }
  );
  tex.colorSpace = THREE.SRGBColorSpace;
  JATAKA_NASA_TEX_CACHE.set(url, tex);
}

/** Deterministic Mulberry32 PRNG so textures and starfields never flicker or use unseeded randomness. */
function createSeededRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function getDrishtiHouses(planet: PlanetName): number[] {
  if (planet === 'Mangala') return [4, 7, 8];
  if (planet === 'Guru' || planet === 'Rahu' || planet === 'Ketu') return [5, 7, 9];
  if (planet === 'Shani') return [3, 7, 10];
  return [7];
}

function computeVargaLongitude(
  d1Lon: number,
  vargaCode: VargaType,
  houseSignIndex?: number
): number {
  if (vargaCode === 'D1') return ((d1Lon % 360) + 360) % 360;
  const degInSign = ((d1Lon % 30) + 30) % 30;
  const fallbackSignIdx = Math.floor((((d1Lon % 360) + 360) % 360) / 30);
  const signIdx = typeof houseSignIndex === 'number' ? houseSignIndex : fallbackSignIdx;

  const divisorMap: Partial<Record<VargaType, number>> = {
    D2: 2, D3: 3, D4: 4, D7: 7, D9: 9, D10: 10, D12: 12,
    D16: 16, D20: 20, D24: 24, D27: 27, D30: 30, D40: 40, D45: 45, D60: 60
  };
  const n = divisorMap[vargaCode] || 9;
  const partSpan = 30 / n;
  const expandedDeg = ((degInSign % partSpan) / partSpan) * 30;
  return ((signIdx * 30 + expandedDeg) % 360 + 360) % 360;
}

function createEarthTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);

  const ocean = ctx.createLinearGradient(0, 0, 0, 128);
  ocean.addColorStop(0, '#0f172a');
  ocean.addColorStop(0.25, '#1d4ed8');
  ocean.addColorStop(0.5, '#0284c7');
  ocean.addColorStop(0.75, '#1e40af');
  ocean.addColorStop(1, '#0f172a');
  ctx.fillStyle = ocean;
  ctx.fillRect(0, 0, 256, 128);

  const rand = createSeededRng(10801);
  for (let i = 0; i < 24; i++) {
    ctx.fillStyle = i % 3 === 0 ? 'rgba(16, 185, 129, 0.55)' : 'rgba(52, 211, 153, 0.42)';
    ctx.beginPath();
    ctx.ellipse(
      rand() * 256,
      22 + rand() * 84,
      8 + rand() * 22,
      5 + rand() * 14,
      rand() * Math.PI,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(241, 245, 249, 0.6)';
  ctx.fillRect(0, 0, 256, 8);
  ctx.fillRect(0, 120, 256, 8);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createPlanetTexture(type: PlanetName): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);

  const seedOffset = ALL_GRAHAS.indexOf(type) * 7919 + 4242;
  const rand = createSeededRng(seedOffset);
  const grad = ctx.createLinearGradient(0, 0, 256, 128);

  switch (type) {
    case 'Surya':
      grad.addColorStop(0, '#ea580c');
      grad.addColorStop(0.5, '#f59e0b');
      grad.addColorStop(1, '#fde047');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 256, 128);
      for (let i = 0; i < 32; i++) {
        ctx.fillStyle = i % 4 === 0 ? 'rgba(154, 52, 18, 0.45)' : 'rgba(255, 255, 255, 0.38)';
        ctx.beginPath();
        ctx.arc(rand() * 256, rand() * 128, rand() * 8 + 2, 0, Math.PI * 2);
        ctx.fill();
      }
      break;

    case 'Chandra':
      grad.addColorStop(0, '#94a3b8');
      grad.addColorStop(0.5, '#f8fafc');
      grad.addColorStop(1, '#cbd5e1');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 256, 128);
      for (let i = 0; i < 36; i++) {
        ctx.fillStyle = i % 3 === 0 ? 'rgba(71, 85, 105, 0.35)' : 'rgba(148, 163, 184, 0.4)';
        ctx.beginPath();
        ctx.arc(rand() * 256, rand() * 128, rand() * 7 + 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
      break;

    case 'Mangala':
      grad.addColorStop(0, '#7f1d1d');
      grad.addColorStop(0.5, '#dc2626');
      grad.addColorStop(1, '#fb7185');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 256, 128);
      for (let i = 0; i < 24; i++) {
        ctx.fillStyle = 'rgba(69, 10, 10, 0.48)';
        ctx.beginPath();
        ctx.arc(rand() * 256, rand() * 128, rand() * 7 + 2, 0, Math.PI * 2);
        ctx.fill();
      }
      break;

    case 'Guru':
      for (let y = 0; y < 128; y += 8) {
        ctx.fillStyle = y % 16 === 0 ? '#b45309' : (y % 24 === 0 ? '#f59e0b' : '#fef3c7');
        ctx.fillRect(0, y, 256, 8);
      }
      ctx.fillStyle = '#b91c1c';
      ctx.beginPath();
      ctx.ellipse(144, 72, 22, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      break;

    case 'Shani':
      for (let y = 0; y < 128; y += 6) {
        ctx.fillStyle = y % 12 === 0 ? '#6366f1' : (y % 18 === 0 ? '#d97706' : '#fde68a');
        ctx.fillRect(0, y, 256, 6);
      }
      break;

    case 'Budha':
      grad.addColorStop(0, '#047857');
      grad.addColorStop(0.5, '#10b981');
      grad.addColorStop(1, '#6ee7b7');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 256, 128);
      for (let i = 0; i < 16; i++) {
        ctx.fillStyle = 'rgba(6, 78, 59, 0.35)';
        ctx.beginPath();
        ctx.arc(rand() * 256, rand() * 128, rand() * 5 + 2, 0, Math.PI * 2);
        ctx.fill();
      }
      break;

    case 'Shukra':
      grad.addColorStop(0, '#cbd5e1');
      grad.addColorStop(0.5, '#ffffff');
      grad.addColorStop(1, '#bae6fd');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 256, 128);
      for (let y = 12; y < 120; y += 18) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
        ctx.fillRect(0, y, 256, 5);
      }
      break;

    case 'Rahu':
      grad.addColorStop(0, '#0f172a');
      grad.addColorStop(0.5, '#475569');
      grad.addColorStop(1, '#1e293b');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 256, 128);
      break;

    case 'Ketu':
      grad.addColorStop(0, '#451a03');
      grad.addColorStop(0.5, '#9a3412');
      grad.addColorStop(1, '#ea580c');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 256, 128);
      break;
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createRingTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 32;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);

  const grad = ctx.createLinearGradient(0, 0, 256, 0);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0)');
  grad.addColorStop(0.15, 'rgba(129, 140, 248, 0.45)');
  grad.addColorStop(0.4, 'rgba(253, 230, 138, 0.85)');
  grad.addColorStop(0.52, 'rgba(0, 0, 0, 0.12)');
  grad.addColorStop(0.68, 'rgba(245, 158, 11, 0.72)');
  grad.addColorStop(0.9, 'rgba(129, 140, 248, 0.35)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 32);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createShriYantraTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);

  ctx.clearRect(0, 0, 512, 512);
  const cx = 256;
  const cy = 256;

  const radGrad = ctx.createRadialGradient(cx, cy, 18, cx, cy, 246);
  radGrad.addColorStop(0, 'rgba(245, 158, 11, 0.25)');
  radGrad.addColorStop(0.55, 'rgba(99, 102, 241, 0.09)');
  radGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = radGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, 246, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(251, 191, 36, 0.55)';
  ctx.lineWidth = 2;
  [120, 175, 224, 242].forEach(r => {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  });

  // 16 sacred lotus petals
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.4)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI * 2) / 16;
    const x1 = cx + Math.cos(a) * 175;
    const y1 = cy + Math.sin(a) * 175;
    const x2 = cx + Math.cos(a + Math.PI / 16) * 218;
    const y2 = cy + Math.sin(a + Math.PI / 16) * 218;
    const x3 = cx + Math.cos(a + Math.PI / 8) * 175;
    const y3 = cy + Math.sin(a + Math.PI / 8) * 175;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo(x2, y2, x3, y3);
    ctx.stroke();
  }

  // Dual Sacred Shatkona Triangles
  const drawTri = (r: number, offsetRad: number) => {
    ctx.beginPath();
    for (let k = 0; k < 3; k++) {
      const a = offsetRad + (k * Math.PI * 2) / 3;
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      if (k === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.stroke();
  };
  ctx.strokeStyle = 'rgba(253, 224, 71, 0.55)';
  drawTri(162, -Math.PI / 2);
  drawTri(162, Math.PI / 2);
  drawTri(116, -Math.PI / 2);
  drawTri(116, Math.PI / 2);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Field of view of the 3D Kundali camera (degrees). */
export const KUNDALI_3D_FOV = 44;

/**
 * Camera distance that keeps about `targetWidth` world units of the zodiac wheel in view across the
 * canvas. A phone canvas is taller than wide, so at the old fixed distance most of the wheel and its
 * labels were cut off at the sides.
 */
export function fitKundaliCameraDistance(baseDist: number, aspect: number, targetWidth: number, fovDeg = KUNDALI_3D_FOV): number {
  const halfTan = Math.tan((fovDeg * Math.PI) / 360);
  return Math.max(baseDist, targetWidth / (2 * halfTan * Math.max(0.2, aspect)));
}

/** World height that shows a label `px` CSS pixels tall on a canvas `viewH` pixels tall, seen from `dist`. */
export function kundaliLabelWorldHeight(px: number, viewH: number, dist: number, fovDeg = KUNDALI_3D_FOV): number {
  const halfTan = Math.tan((fovDeg * Math.PI) / 360);
  return (px * 2 * dist * halfTan) / Math.max(1, viewH);
}

/**
 * Screen size of the 3D labels. Phones get one short line (name only) at a size that can be read;
 * wider screens keep the second line with the degrees.
 */
export function kundaliLabelPlan(viewW: number): { oneLine: boolean; px: number; lagnaPx: number } {
  return viewW < 640 ? { oneLine: true, px: 20, lagnaPx: 22 } : { oneLine: false, px: 34, lagnaPx: 38 };
}

function fitFont(ctx: CanvasRenderingContext2D, text: string, weight: string, size: number, family: string, maxW: number): void {
  let s = size;
  ctx.font = `${weight} ${s}px ${family}`;
  while (s > 18 && ctx.measureText(text).width > maxW) {
    s -= 2;
    ctx.font = `${weight} ${s}px ${family}`;
  }
}

/**
 * A label that always faces the camera. `oneLine` draws only `text` (phones); otherwise `subText`
 * goes on a second line. The sprite's scale is set by the caller from `userData.aspect` so that the
 * label has a fixed size on screen.
 */
function createTextSprite(text: string, subText: string, color: string, oneLine = false): THREE.Sprite {
  const H = oneLine ? 150 : 210;
  const family = 'system-ui, "Noto Sans", "Noto Sans Devanagari", "Noto Sans Oriya", sans-serif';
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.Sprite();
  // The box is as wide as its words (a short name gets a short box), 640 px at most.
  ctx.font = `800 ${oneLine ? 84 : 66}px ${family}`;
  let textW = ctx.measureText(text).width;
  if (!oneLine) {
    ctx.font = `700 46px ${family}`;
    textW = Math.max(textW, ctx.measureText(subText).width);
  }
  const W = Math.round(Math.min(640, Math.max(oneLine ? 220 : 300, textW + 90)));
  canvas.width = W;
  canvas.height = H;

  const pad = 10;
  ctx.fillStyle = 'rgba(4, 7, 16, 0.94)';
  ctx.strokeStyle = color;
  ctx.lineWidth = 6;
  ctx.beginPath();
  if (ctx.roundRect) {
    ctx.roundRect(pad, pad, W - pad * 2, H - pad * 2, oneLine ? 52 : 40);
  } else {
    ctx.rect(pad, pad, W - pad * 2, H - pad * 2);
  }
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (oneLine) {
    ctx.fillStyle = color;
    fitFont(ctx, text, '800', 84, family, W - 70);
    ctx.fillText(text, W / 2, H / 2 + 3);
  } else {
    ctx.fillStyle = color;
    fitFont(ctx, text, '800', 66, family, W - 70);
    ctx.fillText(text, W / 2, 78);
    ctx.fillStyle = '#f1f5f9';
    fitFont(ctx, subText, '700', 46, family, W - 70);
    ctx.fillText(subText, W / 2, 146);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.SpriteMaterial({
    map: texture,
    depthTest: true,
    depthWrite: false,
    transparent: true,
    // Same size on screen near and far, and when the user zooms: the front labels no longer grow
    // over the planets and the back ones no longer shrink into dots.
    sizeAttenuation: false
  });
  const sprite = new THREE.Sprite(material);
  sprite.userData.aspect = W / H;
  sprite.scale.set(2.4, 2.4 / (W / H), 1);
  return sprite;
}

function sizeLabel(sprite: THREE.Sprite, worldH: number): void {
  const aspect = Number(sprite.userData.aspect || 3.2);
  sprite.scale.set(worldH * aspect, worldH, 1);
}

export const Kundali3DView: React.FC<Props> = ({
  planetsRecord,
  houses,
  ascendantDegree = 0,
  vargaCode = 'D1',
  compact = false,
  onOpenFull3D
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const { t, formatNumber, tRashi, tNakshatra, language } = useI18n();
  const lang = language as JatakaLang;

  const [isRotating, setIsRotating] = useState(true);
  const [selectedPlanet, setSelectedPlanet] = useState<PlanetName | null>(null);
  const [cameraView, setCameraView] = useState<'perspective' | 'topdown' | 'lagna'>('perspective');
  // WebGL can be missing or lost on some phones: show a small card instead of breaking the page.
  const [glFailed, setGlFailed] = useState(false);
  const [glAttempt, setGlAttempt] = useState(0);

  const isRotatingRef = useRef(isRotating);
  useEffect(() => {
    isRotatingRef.current = isRotating;
  }, [isRotating]);

  const latestPropsRef = useRef({ planetsRecord, tRashi, formatNumber });
  latestPropsRef.current = { planetsRecord, tRashi, formatNumber };

  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const celestialGroupRef = useRef<THREE.Group | null>(null);
  const drishtiGroupRef = useRef<THREE.Group | null>(null);
  const selectionRingRef = useRef<THREE.Mesh | null>(null);
  const baseRingScaleRef = useRef<number>(1.2);
  const planetMeshesRef = useRef<Map<PlanetName, THREE.Mesh>>(new Map());
  const planetOrbitMetaRef = useRef<Map<PlanetName, { rad: number; radius: number; y: number }>>(new Map());

  const isDraggingRef = useRef(false);
  const dragDistanceRef = useRef(0);
  const activePointerIdRef = useRef<number | null>(null);
  const previousPointerRef = useRef({ x: 0, y: 0 });
  const rotVelocityRef = useRef({ x: 0, y: 0 });

  // Compute effective sidereal longitudes for active Varga (D1 exact, D9/Dxx exact expanded divisional positions)
  const effectiveChartCoords = useMemo(() => {
    const ascSignIdx = houses[0]?.signIndex ?? Math.floor((((ascendantDegree % 360) + 360) % 360) / 30);
    const effAscDeg = computeVargaLongitude(ascendantDegree, vargaCode, ascSignIdx);

    const planetLongitudes = new Map<PlanetName, { lon: number; signIndex: number; houseNumber: number }>();
    if (planetsRecord) {
      ALL_GRAHAS.forEach(pName => {
        const pPos = planetsRecord[pName];
        if (!pPos) return;
        const houseObj = houses.find(h => h.planets.includes(pName));
        const signIndex = vargaCode === 'D1' ? pPos.signIndex : (houseObj?.signIndex ?? pPos.signIndex);
        const houseNumber = vargaCode === 'D1' ? pPos.house : (houseObj?.houseNumber ?? pPos.house);
        const lon = computeVargaLongitude(pPos.longitude, vargaCode, signIndex);
        planetLongitudes.set(pName, { lon, signIndex, houseNumber });
      });
    }
    return { effAscDeg, planetLongitudes };
  }, [planetsRecord, houses, ascendantDegree, vargaCode]);

  // Astronomical signature key so typing/deleting nativeName NEVER tears down WebGL context!
  const astroSceneKey = [
    effectiveChartCoords.effAscDeg.toFixed(4),
    ...ALL_GRAHAS.map(p => effectiveChartCoords.planetLongitudes.get(p)?.lon.toFixed(4) || '0'),
    lang,
    vargaCode,
    compact ? '1' : '0',
    String(glAttempt),
  ].join('|');

  /** Where the camera starts: the old angle, pulled back on a tall phone canvas so the wheel fits. */
  const basePerspectivePosition = (aspect: number): THREE.Vector3 => {
    const dir = new THREE.Vector3(0, compact ? 14.5 : 16, compact ? 20.5 : 22);
    const dist = fitKundaliCameraDistance(dir.length(), aspect, compact ? 27 : 28);
    return dir.setLength(dist);
  };

  const adjustZoom = (delta: number) => {
    if (!cameraRef.current) return;
    const currentDist = cameraRef.current.position.length();
    const minDist = compact ? 10 : 8.5;
    const maxDist = 46;
    const newDist = Math.max(minDist, Math.min(maxDist, currentDist + delta));
    cameraRef.current.position.setLength(newDist);
  };

  const switchCameraView = (view: 'perspective' | 'topdown' | 'lagna') => {
    setCameraView(view);
    if (!cameraRef.current) return;
    const cam = cameraRef.current;

    if (view === 'perspective') {
      cam.position.copy(basePerspectivePosition(cam.aspect));
      cam.lookAt(0, 0, 0);
      if (celestialGroupRef.current) {
        celestialGroupRef.current.rotation.set(0, 0, 0);
      }
    } else if (view === 'topdown') {
      cam.position.set(0, compact ? 26.5 : 29, 0.01);
      cam.lookAt(0, 0, 0);
      if (celestialGroupRef.current) {
        celestialGroupRef.current.rotation.x = 0;
      }
    } else if (view === 'lagna') {
      const ascRad = (effectiveChartCoords.effAscDeg * Math.PI) / 180;
      const dist = compact ? 19 : 21;
      cam.position.set(Math.cos(ascRad) * dist, 5.2, Math.sin(ascRad) * dist);
      cam.lookAt(0, 0, 0);
      if (celestialGroupRef.current) {
        celestialGroupRef.current.rotation.set(0, 0, 0);
      }
    }
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const minH = compact ? 350 : 560;
    const width = container.clientWidth || 800;
    const height = Math.max(container.clientHeight || minH, minH);

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(KUNDALI_3D_FOV, width / height, 0.1, 1000);
    camera.position.copy(basePerspectivePosition(width / height));
    camera.lookAt(0, 0, 0);
    cameraRef.current = camera;
    // Labels keep a fixed size on screen (see kundaliLabelPlan).
    const labelPlan = kundaliLabelPlan(width);
    const camDist = camera.position.length();
    // World height of a label at the camera's distance (to place it above a planet) and its sprite
    // scale (sizeAttenuation off: the scale is measured at distance 1).
    const labelH = kundaliLabelWorldHeight(labelPlan.px, height, camDist);
    const labelScale = kundaliLabelWorldHeight(labelPlan.px, height, 1);
    const lagnaLabelScale = kundaliLabelWorldHeight(labelPlan.lagnaPx, height, 1);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch {
      setGlFailed(true);
      return;
    }
    setGlFailed(false);
    renderer.setSize(width, height);
    // Text on a small canvas: allow 2x even on a low-end phone in "Auto" (Lite stays 1x).
    renderer.setPixelRatio(getSafePixelRatio(2.5, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.28;
    rendererRef.current = renderer;

    container.replaceChildren(renderer.domElement);

    // Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 1.35);
    scene.add(ambientLight);
    const dirLight = new THREE.DirectionalLight(0xfff0d4, 1.85);
    dirLight.position.set(12, 22, 16);
    scene.add(dirLight);
    const pointLight = new THREE.PointLight(0xfcd34d, 2.8, 55);
    pointLight.position.set(0, 3, 0);
    scene.add(pointLight);
    const rimLight = new THREE.PointLight(0x6366f1, 1.6, 50);
    rimLight.position.set(-14, -8, -14);
    scene.add(rimLight);

    // Deterministic Starfield
    const rand = createSeededRng(2050108);
    const starCount = 1500;
    const starGeo = new THREE.BufferGeometry();
    const starPositions = new Float32Array(starCount * 3);
    const starColors = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount * 3; i += 3) {
      const radius = 58 + rand() * 38;
      const theta = rand() * Math.PI * 2;
      const phi = Math.acos(rand() * 2 - 1);
      starPositions[i] = radius * Math.sin(phi) * Math.cos(theta);
      starPositions[i + 1] = radius * Math.sin(phi) * Math.sin(theta);
      starPositions[i + 2] = radius * Math.cos(phi);

      const tone = rand();
      if (tone > 0.78) {
        starColors[i] = 0.99; starColors[i + 1] = 0.86; starColors[i + 2] = 0.45;
      } else if (tone > 0.42) {
        starColors[i] = 0.68; starColors[i + 1] = 0.86; starColors[i + 2] = 1.0;
      } else {
        starColors[i] = 0.92; starColors[i + 1] = 0.93; starColors[i + 2] = 0.98;
      }
    }
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(starColors, 3));
    const starMat = new THREE.PointsMaterial({ size: 0.75, vertexColors: true, transparent: true, opacity: 0.88 });
    const starField = new THREE.Points(starGeo, starMat);
    scene.add(starField);

    const celestialGroup = new THREE.Group();
    scene.add(celestialGroup);
    celestialGroupRef.current = celestialGroup;

    // Track disposable textures/geometries/materials created in this effect
    const disposables: Array<{ dispose: () => void }> = [starGeo, starMat];

    // Sacred Shri-Chakra Hologram Floor
    const yantraTex = createShriYantraTexture();
    const yantraGeo = new THREE.PlaneGeometry(11.6, 11.6);
    const yantraMat = new THREE.MeshBasicMaterial({
      map: yantraTex,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const yantraMesh = new THREE.Mesh(yantraGeo, yantraMat);
    yantraMesh.rotation.x = -Math.PI / 2;
    yantraMesh.position.y = -0.35;
    celestialGroup.add(yantraMesh);
    disposables.push(yantraTex, yantraGeo, yantraMat);

    // Center Prithvi (Photorealistic 4K NASA Earth + Clouds + Atmosphere + 24K Gold Armillary Ring)
    const earthTex = createEarthTexture();
    const earthGeo = new THREE.SphereGeometry(1.34, 64, 48);
    const earthMat = new THREE.MeshStandardMaterial({
      map: earthTex,
      roughness: 0.38,
      metalness: 0.14,
      emissive: 0x0c4a6e,
      emissiveIntensity: 0.18
    });
    loadNasaTexture('/textures/earth_day_4096.jpg', loaded => {
      earthMat.map = loaded;
      earthMat.needsUpdate = true;
    });
    loadNasaTexture('/textures/earth_specular_2048.jpg', loaded => {
      earthMat.roughnessMap = loaded;
      earthMat.needsUpdate = true;
    });
    const earthMesh = new THREE.Mesh(earthGeo, earthMat);
    earthMesh.rotation.z = (23.44 * Math.PI) / 180;
    celestialGroup.add(earthMesh);
    disposables.push(earthTex, earthGeo, earthMat);

    // Rotating 3D Cloud Layer + Rayleigh Atmospheric Rim Halo + 24K Gold Armillary Gimbal
    const cloudGeo = new THREE.SphereGeometry(1.375, 48, 36);
    const cloudMat = new THREE.MeshStandardMaterial({
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    loadNasaTexture('/textures/earth_clouds_1024.png', loaded => {
      cloudMat.map = loaded;
      cloudMat.alphaMap = loaded;
      cloudMat.opacity = 0.54;
      cloudMat.needsUpdate = true;
    });
    const atmosphereMesh = new THREE.Mesh(cloudGeo, cloudMat);
    celestialGroup.add(atmosphereMesh);
    disposables.push(cloudGeo, cloudMat);

    const rayleighGeo = new THREE.SphereGeometry(1.48, 48, 36);
    const rayleighMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.18,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending
    });
    celestialGroup.add(new THREE.Mesh(rayleighGeo, rayleighMat));
    disposables.push(rayleighGeo, rayleighMat);

    const armillaryGeo = new THREE.TorusGeometry(1.66, 0.036, 20, 96);
    const armillaryMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xb45309,
      emissiveIntensity: 0.45,
      metalness: 0.88,
      roughness: 0.18
    });
    const armillaryMesh = new THREE.Mesh(armillaryGeo, armillaryMat);
    armillaryMesh.rotation.x = Math.PI / 2 - (23.44 * Math.PI) / 180;
    celestialGroup.add(armillaryMesh);
    disposables.push(armillaryGeo, armillaryMat);

    // Tilted 23.44 deg celestial equator guide torus
    const tiltRingGeo = new THREE.TorusGeometry(12.45, 0.03, 12, 128);
    const tiltRingMat = new THREE.MeshBasicMaterial({
      color: 0x818cf8,
      transparent: true,
      opacity: 0.34
    });
    const tiltRing = new THREE.Mesh(tiltRingGeo, tiltRingMat);
    tiltRing.rotation.x = Math.PI / 2 + (23.44 * Math.PI) / 180;
    celestialGroup.add(tiltRing);
    disposables.push(tiltRingGeo, tiltRingMat);

    // Outer 360 Sidereal Lahiri Bhachakra Golden Band
    const ringGeo = new THREE.RingGeometry(12.15, 12.68, 128);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.88
    });
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.rotation.x = Math.PI / 2;
    celestialGroup.add(ringMesh);
    disposables.push(ringGeo, ringMat);

    // 27 Nakshatra 13deg20' outer radial ticks
    const nakPoints: THREE.Vector3[] = [];
    for (let k = 0; k < 27; k++) {
      const nAngle = ((k * (360 / 27)) * Math.PI) / 180;
      nakPoints.push(
        new THREE.Vector3(Math.cos(nAngle) * 12.68, 0, Math.sin(nAngle) * 12.68),
        new THREE.Vector3(Math.cos(nAngle) * 13.02, 0, Math.sin(nAngle) * 13.02)
      );
    }
    const nakGeo = new THREE.BufferGeometry().setFromPoints(nakPoints);
    const nakMat = new THREE.LineBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.55 });
    celestialGroup.add(new THREE.LineSegments(nakGeo, nakMat));
    disposables.push(nakGeo, nakMat);

    // 12 Zodiac Dividers + Localized Labels
    const zodiacRadius = 12.42;
    for (let i = 0; i < 12; i++) {
      const startAngle = (i * 30 * Math.PI) / 180;
      const midAngle = startAngle + (15 * Math.PI) / 180;
      const lineGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(Math.cos(startAngle) * 4.6, 0, Math.sin(startAngle) * 4.6),
        new THREE.Vector3(Math.cos(startAngle) * zodiacRadius, 0, Math.sin(startAngle) * zodiacRadius)
      ]);
      const lineMat = new THREE.LineBasicMaterial({ color: 0x64748b, transparent: true, opacity: 0.42 });
      celestialGroup.add(new THREE.Line(lineGeo, lineMat));
      disposables.push(lineGeo, lineMat);

      const meta = ZODIAC_METADATA[i];
      const signName = tRashi(meta.sign);
      const degRange = `${formatNumber(i * 30)}°-${formatNumber((i + 1) * 30)}°`;
      // Phones: "♒ कुंभ" without the word for sign, so twelve labels fit round the wheel.
      const shortSign = labelPlan.oneLine ? signName.replace(/\s*(राशि|ରାଶି)$/u, '') : signName;
      const glyphSprite = createTextSprite(`${meta.glyph} ${shortSign}`, degRange, meta.color, labelPlan.oneLine);
      glyphSprite.position.set(
        Math.cos(midAngle) * (zodiacRadius + 1.38),
        0.38,
        Math.sin(midAngle) * (zodiacRadius + 1.38)
      );
      sizeLabel(glyphSprite, labelScale);
      celestialGroup.add(glyphSprite);
      if (glyphSprite.material.map) disposables.push(glyphSprite.material.map);
      disposables.push(glyphSprite.material);
    }

    // Rising Lagna (Ascendant) Horizon Ray (respects active Varga!)
    const ascDeg = effectiveChartCoords.effAscDeg;
    const ascRad = (ascDeg * Math.PI) / 180;
    const lagnaGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(Math.cos(ascRad) * (zodiacRadius + 2.55), 0, Math.sin(ascRad) * (zodiacRadius + 2.55))
    ]);
    const lagnaMat = new THREE.LineBasicMaterial({ color: 0xf59e0b });
    celestialGroup.add(new THREE.Line(lagnaGeo, lagnaMat));
    disposables.push(lagnaGeo, lagnaMat);

    const lagnaLabel = lang === 'or' ? '🚩 ଲଗ୍ନ (ASC)' : lang === 'hi' ? '🚩 लग्न (ASC)' : '🚩 Lagna (ASC)';
    const lagnaSprite = createTextSprite(
      labelPlan.oneLine ? lagnaLabel.replace(' (ASC)', '') : lagnaLabel,
      `${formatSignDMS(ascDeg, false, formatNumber)} (${vargaCode})`,
      '#fbbf24',
      labelPlan.oneLine
    );
    lagnaSprite.position.set(
      Math.cos(ascRad) * (zodiacRadius + 2.7),
      0.58,
      Math.sin(ascRad) * (zodiacRadius + 2.7)
    );
    sizeLabel(lagnaSprite, lagnaLabelScale);
    celestialGroup.add(lagnaSprite);
    if (lagnaSprite.material.map) disposables.push(lagnaSprite.material.map);
    disposables.push(lagnaSprite.material);

    // Pulsing 3D Selection Halo Torus
    const selRingGeo = new THREE.TorusGeometry(1.5, 0.065, 16, 48);
    const selRingMat = new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.92 });
    const selRingMesh = new THREE.Mesh(selRingGeo, selRingMat);
    selRingMesh.rotation.x = Math.PI / 2;
    selRingMesh.visible = false;
    celestialGroup.add(selRingMesh);
    selectionRingRef.current = selRingMesh;
    disposables.push(selRingGeo, selRingMat);

    // Group dedicated to dynamic 3D Drishti beams
    const drishtiGroup = new THREE.Group();
    celestialGroup.add(drishtiGroup);
    drishtiGroupRef.current = drishtiGroup;

    // 9 Navagraha 3D Spheres
    const planetMeshes = new Map<PlanetName, THREE.Mesh>();
    const planetOrbitMeta = new Map<PlanetName, { rad: number; radius: number; y: number }>();

    if (planetsRecord) {
      const signGroups: Record<number, PlanetName[]> = {};
      ALL_GRAHAS.forEach(pName => {
        const eff = effectiveChartCoords.planetLongitudes.get(pName);
        if (!eff) return;
        if (!signGroups[eff.signIndex]) signGroups[eff.signIndex] = [];
        signGroups[eff.signIndex].push(pName);
      });

      ALL_GRAHAS.forEach(pName => {
        const pPos = planetsRecord[pName];
        const eff = effectiveChartCoords.planetLongitudes.get(pName);
        if (!pPos || !eff) return;

        const spec = PLANET_SPECS[pName];
        const signGroup = signGroups[eff.signIndex] || [];
        const indexInSign = Math.max(0, signGroup.indexOf(pName));

        const orbitRadius = spec.baseRadius + indexInSign * 0.56;
        const rad = (eff.lon * Math.PI) / 180;
        const x = Math.cos(rad) * orbitRadius;
        const z = Math.sin(rad) * orbitRadius;
        const y = Math.sin(rad * 2) * spec.inclination * 2.2;

        planetOrbitMeta.set(pName, { rad, radius: orbitRadius, y });

        // Orbital Track Ring
        const orbitRingGeo = new THREE.RingGeometry(orbitRadius - 0.028, orbitRadius + 0.028, 96);
        const orbitRingMat = new THREE.MeshBasicMaterial({
          color: spec.color,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.18
        });
        const orbitRing = new THREE.Mesh(orbitRingGeo, orbitRingMat);
        orbitRing.rotation.x = Math.PI / 2;
        celestialGroup.add(orbitRing);
        disposables.push(orbitRingGeo, orbitRingMat);

        // Graha Sphere (Photorealistic NASA Planetary Surface + Immediate Procedural Fallback)
        const planetGeo = new THREE.SphereGeometry(spec.size, 48, 36);
        const planetTex = createPlanetTexture(pName);
        const planetMat = new THREE.MeshStandardMaterial({
          map: planetTex,
          roughness: 0.34,
          metalness: 0.22,
          emissive: spec.color,
          emissiveIntensity: pName === 'Surya' ? 0.68 : 0.14
        });
        loadNasaTexture(spec.textureUrl, loaded => {
          planetMat.map = loaded;
          planetMat.needsUpdate = true;
        });
        const mesh = new THREE.Mesh(planetGeo, planetMat);
        mesh.position.set(x, y, z);
        mesh.userData = { planetName: pName, spinSpeed: spec.spinSpeed };
        celestialGroup.add(mesh);
        planetMeshes.set(pName, mesh);
        disposables.push(planetGeo, planetTex, planetMat);

        // Surya / Chandra Corona Halo
        if (pName === 'Surya' || pName === 'Chandra') {
          const haloGeo = new THREE.SphereGeometry(spec.size * 1.28, 24, 24);
          const haloMat = new THREE.MeshBasicMaterial({
            color: spec.color,
            transparent: true,
            opacity: pName === 'Surya' ? 0.22 : 0.14,
            side: THREE.BackSide
          });
          const halo = new THREE.Mesh(haloGeo, haloMat);
          mesh.add(halo);
          disposables.push(haloGeo, haloMat);
        }

        // Earth -> Graha Drishti Spokes
        const rayGeo = new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3(x, y, z)
        ]);
        const rayMat = new THREE.LineBasicMaterial({ color: spec.color, transparent: true, opacity: 0.3 });
        celestialGroup.add(new THREE.Line(rayGeo, rayMat));
        disposables.push(rayGeo, rayMat);

        // Saturn Rings
        if (pName === 'Shani') {
          const sRingGeo = new THREE.RingGeometry(spec.size * 1.38, spec.size * 2.38, 64);
          const sRingTex = createRingTexture();
          const sRingMat = new THREE.MeshBasicMaterial({
            map: sRingTex,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.94
          });
          const sRingMesh = new THREE.Mesh(sRingGeo, sRingMat);
          sRingMesh.rotation.x = (Math.PI / 180) * 65;
          mesh.add(sRingMesh);
          disposables.push(sRingGeo, sRingTex, sRingMat);
        }

        // Billboard Text Sprite
        const retroStr = pPos.isRetrograde ? ' Ⓡ' : '';
        const combustStr = pPos.isCombust && !labelPlan.oneLine ? ' 🔥' : '';
        const localizedGraha = getLocalizedPlanet(pName, lang);
        const effDegInSign = ((eff.lon % 30) + 30) % 30;
        const signMeta = ZODIAC_METADATA[eff.signIndex] || ZODIAC_METADATA[0];
        const localizedSign = tRashi(signMeta.sign);
        const labelSprite = createTextSprite(
          `${spec.symbol} ${localizedGraha}${retroStr}${combustStr}`,
          `${formatNumber(effDegInSign.toFixed(1))}° • ${localizedSign}`,
          spec.glowColor,
          labelPlan.oneLine
        );
        sizeLabel(labelSprite, labelScale);
        // Grahas in one sign stand one behind the other, so their labels step up one row each.
        labelSprite.position.set(x, y + spec.size + labelH * (0.62 + indexInSign * 1.1) + 0.12, z);
        celestialGroup.add(labelSprite);
        if (labelSprite.material.map) disposables.push(labelSprite.material.map);
        disposables.push(labelSprite.material);
      });
    }

    planetMeshesRef.current = planetMeshes;
    planetOrbitMetaRef.current = planetOrbitMeta;

    // Unified Pointer Events for Seamless Desktop Mouse + Mobile Touch Orbit
    const domElement = renderer.domElement;
    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setGlFailed(true);
    };
    domElement.addEventListener('webglcontextlost', handleContextLost);
    const handlePointerDown = (e: PointerEvent) => {
      isDraggingRef.current = true;
      dragDistanceRef.current = 0;
      activePointerIdRef.current = e.pointerId;
      previousPointerRef.current = { x: e.clientX, y: e.clientY };
      if (domElement.setPointerCapture) {
        try { domElement.setPointerCapture(e.pointerId); } catch { /* ignore */ }
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (!isDraggingRef.current || activePointerIdRef.current !== e.pointerId || !celestialGroupRef.current) return;
      const dx = e.clientX - previousPointerRef.current.x;
      const dy = e.clientY - previousPointerRef.current.y;
      dragDistanceRef.current += Math.hypot(dx, dy);

      celestialGroupRef.current.rotation.y += dx * 0.0072;
      celestialGroupRef.current.rotation.x = Math.max(
        -0.65,
        Math.min(1.22, celestialGroupRef.current.rotation.x + dy * 0.0045)
      );
      rotVelocityRef.current = { x: dy * 0.0018, y: dx * 0.0028 };
      previousPointerRef.current = { x: e.clientX, y: e.clientY };
    };

    const raycaster = new THREE.Raycaster();
    const pointerVec = new THREE.Vector2();

    const handlePointerUp = (e: PointerEvent) => {
      if (activePointerIdRef.current !== e.pointerId) return;
      isDraggingRef.current = false;
      activePointerIdRef.current = null;

      if (dragDistanceRef.current < 7) {
        const rect = domElement.getBoundingClientRect();
        pointerVec.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointerVec.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointerVec, camera);
        const hits = raycaster.intersectObjects(Array.from(planetMeshes.values()), false);
        if (hits.length > 0) {
          const hitPlanet = hits[0].object.userData.planetName as PlanetName | undefined;
          if (hitPlanet) {
            setSelectedPlanet(prev => (prev === hitPlanet ? null : hitPlanet));
          }
        }
      }
    };

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      adjustZoom(e.deltaY * 0.018);
    };

    domElement.addEventListener('pointerdown', handlePointerDown);
    domElement.addEventListener('pointermove', handlePointerMove);
    domElement.addEventListener('pointerup', handlePointerUp);
    domElement.addEventListener('pointercancel', handlePointerUp);
    domElement.addEventListener('wheel', handleWheel, { passive: false });

    // Animation Loop (visibility-gated & throttled to ~35 FPS for smooth zero-lag scrolling)
    let animationId = 0;
    let isCanvasVisible = true;
    let lastRenderMs = 0;
    const MIN_FRAME_MS = 1000 / 35;
    const clock = new THREE.Clock();

    const handleVisibilityChange = () => {
      if (!document.hidden) {
        clock.getDelta();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    let observer: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(
        entries => {
          const entry = entries[0];
          isCanvasVisible = Boolean(entry?.isIntersecting);
          if (isCanvasVisible) {
            clock.getDelta();
            const cw = container.clientWidth;
            const ch = container.clientHeight;
            if (cw > 20 && ch > 20) {
              camera.aspect = cw / ch;
              camera.updateProjectionMatrix();
              renderer.setSize(cw, ch);
            }
            renderer.render(scene, camera);
          }
        },
        { threshold: 0.01 }
      );
      observer.observe(container);
    }

    let resizeObs: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObs = new ResizeObserver(() => {
        const cw = container.clientWidth;
        const ch = container.clientHeight;
        if (cw > 20 && ch > 20) {
          camera.aspect = cw / ch;
          camera.updateProjectionMatrix();
          renderer.setSize(cw, ch);
          renderer.render(scene, camera);
        }
      });
      resizeObs.observe(container);
    }

    // Immediate first paint so mobile WebGL canvas never opens as blank black frame
    renderer.render(scene, camera);

    const animate = (nowMs = 0) => {
      animationId = requestAnimationFrame(animate);
      if (document.hidden || !isCanvasVisible) return;
      if (nowMs > 0 && nowMs - lastRenderMs < MIN_FRAME_MS) return;
      lastRenderMs = nowMs;

      const delta = Math.min(clock.getDelta(), 0.06);
      const elapsed = clock.elapsedTime;

      if (celestialGroupRef.current) {
        if (!isDraggingRef.current) {
          if (Math.abs(rotVelocityRef.current.y) > 0.0001 || Math.abs(rotVelocityRef.current.x) > 0.0001) {
            celestialGroupRef.current.rotation.y += rotVelocityRef.current.y;
            celestialGroupRef.current.rotation.x = Math.max(
              -0.65,
              Math.min(1.22, celestialGroupRef.current.rotation.x + rotVelocityRef.current.x)
            );
            rotVelocityRef.current.x *= 0.92;
            rotVelocityRef.current.y *= 0.92;
          } else if (isRotatingRef.current) {
            celestialGroupRef.current.rotation.y += delta * (compact ? 0.11 : 0.085);
          }
        }
      }

      earthMesh.rotation.y += delta * 0.24;
      atmosphereMesh.rotation.y += delta * 0.18;
      yantraMesh.rotation.z -= delta * 0.06;

      planetMeshes.forEach(mesh => {
        const s = Number(mesh.userData.spinSpeed || 0.3);
        mesh.rotation.y += delta * s;
      });

      if (selectionRingRef.current && selectionRingRef.current.visible) {
        selectionRingRef.current.rotation.z += delta * 1.4;
        const pulse = 1 + 0.12 * Math.sin(elapsed * 4.5);
        const scaled = baseRingScaleRef.current * pulse;
        selectionRingRef.current.scale.set(scaled, scaled, 1);
      }

      renderer.render(scene, camera);
    };

    animate(0);

    const handleResize = () => {
      if (!container || !renderer || !camera) return;
      const w = container.clientWidth || 800;
      const h = Math.max(container.clientHeight || minH, minH);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animationId);
      observer?.disconnect();
      resizeObs?.disconnect();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('resize', handleResize);
      domElement.removeEventListener('pointerdown', handlePointerDown);
      domElement.removeEventListener('pointermove', handlePointerMove);
      domElement.removeEventListener('pointerup', handlePointerUp);
      domElement.removeEventListener('pointercancel', handlePointerUp);
      domElement.removeEventListener('wheel', handleWheel);
      domElement.removeEventListener('webglcontextlost', handleContextLost);
      if (drishtiGroupRef.current) {
        while (drishtiGroupRef.current.children.length > 0) {
          const child = drishtiGroupRef.current.children[0] as THREE.Mesh;
          drishtiGroupRef.current.remove(child);
          if (child.geometry) child.geometry.dispose();
          if (child.material && !Array.isArray(child.material)) child.material.dispose();
        }
      }
      renderer.dispose();
      disposables.forEach(d => d.dispose());
      drishtiGroupRef.current = null;
      selectionRingRef.current = null;
    };
  }, [astroSceneKey]);

  // Dynamic 3D Parashari Drishti Beams + Pulsing Halo when user selects a Graha
  useEffect(() => {
    const drishtiGroup = drishtiGroupRef.current;
    const selRing = selectionRingRef.current;
    if (!drishtiGroup || !selRing) return;

    // Clear prior drishti geometries/materials safely
    while (drishtiGroup.children.length > 0) {
      const child = drishtiGroup.children[0] as THREE.Mesh;
      drishtiGroup.remove(child);
      if (child.geometry) child.geometry.dispose();
      if (child.material && !Array.isArray(child.material)) child.material.dispose();
    }

    if (!selectedPlanet) {
      selRing.visible = false;
      return;
    }

    const mesh = planetMeshesRef.current.get(selectedPlanet);
    const eff = effectiveChartCoords.planetLongitudes.get(selectedPlanet);
    if (!mesh || !eff) {
      selRing.visible = false;
      return;
    }

    const spec = PLANET_SPECS[selectedPlanet];
    selRing.visible = true;
    selRing.position.copy(mesh.position);
    const ringScale = spec.size * 1.15;
    baseRingScaleRef.current = ringScale;
    selRing.scale.set(ringScale, ringScale, 1);

    // Draw glowing Parashari 3D Bezier arcs to every house/sign aspected by this Graha
    const origin = mesh.position.clone();
    const aspectOffsets = getDrishtiHouses(selectedPlanet);
    aspectOffsets.forEach((aspectStep, idx) => {
      const targetSignIdx = (eff.signIndex + aspectStep - 1) % 12;
      const targetRad = ((targetSignIdx * 30 + 15) * Math.PI) / 180;
      const target = new THREE.Vector3(
        Math.cos(targetRad) * 12.15,
        0.15,
        Math.sin(targetRad) * 12.15
      );
      const mid = origin.clone().add(target).multiplyScalar(0.5);
      mid.y += 2.6 + idx * 0.55;

      const curve = new THREE.QuadraticBezierCurve3(origin, mid, target);
      const tubeGeo = new THREE.TubeGeometry(curve, 32, 0.045, 8, false);
      const tubeMat = new THREE.MeshBasicMaterial({
        color: aspectStep === 7 ? 0xfbbf24 : spec.color,
        transparent: true,
        opacity: 0.78
      });
      drishtiGroup.add(new THREE.Mesh(tubeGeo, tubeMat));

      const nodeGeo = new THREE.SphereGeometry(0.24, 16, 16);
      const nodeMat = new THREE.MeshBasicMaterial({ color: aspectStep === 7 ? 0xfde047 : spec.color });
      const nodeMesh = new THREE.Mesh(nodeGeo, nodeMat);
      nodeMesh.position.copy(target);
      drishtiGroup.add(nodeMesh);
    });
  }, [selectedPlanet, effectiveChartCoords]);

  const selectedData = selectedPlanet && planetsRecord ? planetsRecord[selectedPlanet] : null;
  const selectedSpec = selectedPlanet ? PLANET_SPECS[selectedPlanet] : null;
  const selectedEff = selectedPlanet ? effectiveChartCoords.planetLongitudes.get(selectedPlanet) : null;
  const selectedVargaSign = selectedEff ? (ZODIAC_METADATA[selectedEff.signIndex]?.sign ?? selectedData?.sign) : selectedData?.sign;
  const selectedVargaDignity = selectedData && selectedEff
    ? evaluatePlanetSignDignity(
        selectedData.planet,
        selectedEff.signIndex,
        vargaCode === 'D1' ? selectedData.degreeInSign : undefined
      )
    : selectedData?.dignity;

  const lbl = {
    title: lang === 'or' ? '୩D ବୈଦିକ ଭାଚକ୍ର ଓ ନବଗ୍ରହ ମଣ୍ଡଳ' : lang === 'hi' ? '3D वैदिक भचक्र एवं नवग्रह मंडल' : '3D Vedic Bhachakra & Navagraha',
    orbit: lang === 'or' ? '୩D କକ୍ଷପଥ' : lang === 'hi' ? '3D कक्षा' : '3D Orbit',
    topdown: lang === 'or' ? 'ଶୀର୍ଷ ଦୃଶ୍ୟ' : lang === 'hi' ? 'शीर्ष दृश्य' : 'Top-Down',
    lagnaView: lang === 'or' ? 'ଲଗ୍ନ ଦୃଶ୍ୟ' : lang === 'hi' ? 'लग्न दृश्य' : 'Lagna View',
    full3D: lang === 'or' ? 'ପୂର୍ଣ୍ଣ ୩D ଦର୍ଶନ' : lang === 'hi' ? 'पूर्ण 3D दर्शन' : 'Full 3D Stage',
    noGl: lang === 'or' ? 'ଏହି ଫୋନରେ ୩D ଖୋଲିପାରିଲା ନାହିଁ' : lang === 'hi' ? 'इस फ़ोन पर 3D नहीं खुल पाया' : '3D could not open on this phone',
    noGlHint: lang === 'or'
      ? 'ଉପରୁ ଅନ୍ୟ କୁଣ୍ଡଳୀ ଶୈଳୀ ବାଛନ୍ତୁ, କିମ୍ବା ପୁଣି ଚେଷ୍ଟା କରନ୍ତୁ।'
      : lang === 'hi'
      ? 'ऊपर से कुण्डली की कोई और शैली चुनें, या फिर से कोशिश करें।'
      : 'Pick another chart style above, or try again.',
    retry: lang === 'or' ? 'ପୁଣି ଚେଷ୍ଟା କରନ୍ତୁ' : lang === 'hi' ? 'फिर से कोशिश करें' : 'Try again',
    hint: lang === 'or'
      ? 'ମହାକାଶ ଘୂରାନ୍ତୁ କିମ୍ବା ଦୃଷ୍ଟି ଦେଖିବାକୁ ଗ୍ରହ ଚୟନ କରନ୍ତୁ'
      : lang === 'hi'
      ? 'खगोल घुमाएं अथवा दृष्टि देखने के लिए ग्रह चुनें'
      : 'Drag to orbit or select a Graha to inspect 3D Drishti',
    retro: lang === 'or' ? 'Ⓡ ବକ୍ରୀ' : lang === 'hi' ? 'Ⓡ वक्री' : 'Ⓡ Vakri',
    combust: lang === 'or' ? 'ଅସ୍ତ' : lang === 'hi' ? 'अस्त' : 'Asta',
    footerLeft: lang === 'or' ? 'ଡ୍ରାଗ୍ କରି ଘୂରାନ୍ତୁ • ସ୍କ୍ରୋଲ୍ କରି ଜୁମ୍ କରନ୍ତୁ' : lang === 'hi' ? 'ड्रैग कर घुमाएं • स्क्रॉल से ज़ूम करें' : 'Drag to Orbit • Scroll / Pinch to Zoom',
    footerRight: lang === 'or' ? 'କ୍ରାନ୍ତି ବୃତ୍ତ: ୨୩°୨୬\' • ଲାହିରୀ ଅୟନାଂଶ' : lang === 'hi' ? 'क्रांतिवृत्त: २३°२६\' • लाहिरी अयनांश' : 'Ecliptic: 23°26\' • Lahiri Ayanamsha'
  };

  return (
    <div
      className={`relative w-full ${
        compact ? 'h-[420px] sm:h-[395px]' : 'h-[560px] sm:h-[620px]'
      } bg-gradient-to-b from-[#060913] via-[#090d1c] to-[#04060c] border-2 border-cosmic-gold/45 rounded-3xl overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,0.65)] flex flex-col justify-between select-none`}
    >
      {/* WebGL Canvas Mount with pointer touch-none so mobile orbit works cleanly */}
      <div ref={mountRef} className="absolute inset-0 w-full h-full cursor-grab active:cursor-grabbing touch-none" />

      {glFailed && (
        <div
          data-testid="kundali-3d-unavailable"
          className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-3 p-6 text-center bg-[#050913]"
        >
          <Orbit className="w-9 h-9 text-cosmic-gold" />
          <p className="text-[0.875rem] font-bold text-slate-100 max-w-[18rem] leading-snug">{lbl.noGl}</p>
          <p className="text-[0.75rem] text-slate-400 max-w-[18rem] leading-snug">{lbl.noGlHint}</p>
          <button
            type="button"
            data-testid="kundali-3d-retry"
            onClick={() => setGlAttempt(n => n + 1)}
            className="min-h-[2.75rem] px-4 rounded-xl bg-cosmic-gold text-cosmic-950 text-[0.8125rem] font-bold cursor-pointer"
          >
            {lbl.retry}
          </button>
        </div>
      )}

      {/* Top Floating HUD Bar (solid opaque surface — zero backdrop-blur lag over WebGL) */}
      <div className="relative z-10 p-2 sm:p-4 flex flex-wrap items-center justify-between gap-1.5 sm:gap-2 pointer-events-none">
        {/* On a phone the card above already names this view, so the small 3D stage keeps its room for the sky. */}
        <div className={`${compact ? 'hidden sm:flex' : 'flex'} items-center gap-1.5 sm:gap-2 bg-[#070b18]/95 border border-cosmic-gold/40 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-2xl shadow-xl pointer-events-auto`}>
          <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-cosmic-saffron shrink-0" />
          <span className="text-[11px] sm:text-xs font-bold text-slate-100 font-serif tracking-wide">
            {lbl.title}
          </span>
          <span className="text-[10px] font-bold text-cosmic-gold bg-cosmic-gold/15 px-2 py-0.5 rounded-full border border-cosmic-gold/30">
            {vargaCode}
          </span>
        </div>

        {/* Navagraha Drishti Selector Pill Bar (works cleanly on mobile & desktop) */}
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar max-w-full bg-[#070b18]/95 border border-slate-800 p-1 rounded-2xl shadow-xl pointer-events-auto">
          {ALL_GRAHAS.map(p => {
            const spec = PLANET_SPECS[p];
            const isSel = selectedPlanet === p;
            const gName = getLocalizedPlanet(p, lang);
            const gShort = getPlanetShortCode(p, lang);
            return (
              <button
                key={p}
                type="button"
                onClick={() => setSelectedPlanet(prev => (prev === p ? null : p))}
                className={`px-2 py-1 rounded-xl text-xs font-bold transition-colors cursor-pointer flex items-center gap-1 shrink-0 ${
                  isSel
                    ? 'bg-cosmic-gold text-cosmic-950 shadow-md ring-1 ring-yellow-300'
                    : 'text-slate-300 hover:text-slate-100 hover:bg-slate-800/70'
                }`}
                title={gName}
              >
                <span>{spec.symbol}</span>
                <span className="text-[10px]">{gShort}</span>
              </button>
            );
          })}
        </div>

        {/* Camera Presets & Zoom Controls */}
        <div className="flex flex-wrap items-center gap-1 bg-[#070b18]/95 border border-slate-800 p-1 rounded-2xl shadow-xl pointer-events-auto">
          <button
            type="button"
            onClick={() => switchCameraView('perspective')}
            className={`px-2 py-1 text-[11px] rounded-xl font-bold transition-all cursor-pointer ${
              cameraView === 'perspective' ? 'bg-cosmic-gold text-cosmic-950 shadow-md' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {lbl.orbit}
          </button>
          <button
            type="button"
            onClick={() => switchCameraView('topdown')}
            className={`px-2 py-1 text-[11px] rounded-xl font-bold transition-all cursor-pointer ${
              cameraView === 'topdown' ? 'bg-cosmic-gold text-cosmic-950 shadow-md' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {lbl.topdown}
          </button>
          <button
            type="button"
            onClick={() => switchCameraView('lagna')}
            className={`${compact ? 'hidden sm:inline-flex' : 'inline-flex'} px-2 py-1 text-[11px] rounded-xl font-bold transition-all cursor-pointer ${
              cameraView === 'lagna' ? 'bg-cosmic-gold text-cosmic-950 shadow-md' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {lbl.lagnaView}
          </button>

          <div className={`${compact ? 'hidden sm:block' : 'block'} w-[1px] h-4 bg-slate-800 mx-0.5`} />

          <button
            type="button"
            onClick={() => adjustZoom(-2.5)}
            className={`${compact ? 'hidden sm:inline-flex' : 'inline-flex'} p-1.5 text-slate-400 hover:text-cosmic-gold transition-all cursor-pointer`}
            aria-label="Zoom in"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => adjustZoom(2.5)}
            className={`${compact ? 'hidden sm:inline-flex' : 'inline-flex'} p-1.5 text-slate-400 hover:text-cosmic-gold transition-all cursor-pointer`}
            aria-label="Zoom out"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setIsRotating(!isRotating)}
            className={`p-1.5 rounded-xl transition-all cursor-pointer ${
              isRotating ? 'bg-cosmic-saffron text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
            aria-label="Toggle auto-orbit"
          >
            {isRotating ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          </button>

          <button
            type="button"
            onClick={() => switchCameraView('perspective')}
            className={`${compact ? 'hidden sm:inline-flex' : 'inline-flex'} p-1.5 text-slate-400 hover:text-cosmic-gold transition-all cursor-pointer`}
            aria-label="Reset camera"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          {onOpenFull3D && (
            <button
              type="button"
              onClick={onOpenFull3D}
              className={`${compact ? 'hidden sm:flex' : 'flex'} ml-0.5 px-2.5 py-1 rounded-xl bg-indigo-500/25 hover:bg-indigo-500/40 border border-indigo-400/40 text-indigo-200 text-[11px] font-bold items-center gap-1 transition-all cursor-pointer`}
            >
              <Maximize2 className="w-3 h-3" />
              <span>{lbl.full3D}</span>
            </button>
          )}
        </div>
      </div>

      {/* Guidance Pill when no planet is selected — centered safely above bottom footer with zero text overlap */}
      {!selectedPlanet && (
        <div className="pointer-events-none absolute bottom-10 left-1/2 -translate-x-1/2 z-10 max-w-[92%] bg-[#070b18]/92 border border-cosmic-gold/30 px-3 py-1 rounded-full text-[10.5px] sm:text-[11px] text-slate-200 shadow-lg flex items-center gap-1.5 text-center">
          <Compass className="w-3.5 h-3.5 text-cosmic-gold shrink-0" />
          <span className="truncate">{lbl.hint}</span>
        </div>
      )}

      {/* Selected Planet 3D Telemetry + Drishti Summary Card */}
      {selectedData && selectedSpec && selectedEff && selectedVargaSign && selectedVargaDignity && (
        <div className="relative z-20 m-2.5 sm:m-4 p-3.5 sm:p-4 bg-[#070b18]/96 border-2 border-cosmic-gold/50 rounded-2xl shadow-[0_10px_35px_rgba(0,0,0,0.85)] flex flex-col md:flex-row items-start md:items-center justify-between gap-3 pointer-events-auto">
          <div className="flex items-center gap-3">
            <div
              className="w-11 h-11 rounded-2xl flex items-center justify-center text-2xl shadow-lg border border-white/20 shrink-0"
              style={{ backgroundColor: selectedSpec.glowColor + '33', color: selectedSpec.glowColor }}
            >
              {selectedSpec.symbol}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-1.5">
                <h4 className="text-sm sm:text-base font-bold text-slate-100 font-serif">
                  {getLocalizedPlanet(selectedData.planet, lang)}
                </h4>
                {selectedData.isRetrograde && (
                  <span className="px-2 py-0.5 text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40 rounded-full">
                    {lbl.retro}
                  </span>
                )}
                {selectedData.isCombust && (
                  <span className="px-2 py-0.5 text-[10px] font-bold bg-red-500/20 text-red-300 border border-red-500/40 rounded-full flex items-center gap-1">
                    <Flame className="w-3 h-3 text-red-400" /> {lbl.combust}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                {t('house_col')}: <strong className="text-slate-200">{formatNumber(selectedEff.houseNumber)}</strong> • {tRashi(selectedVargaSign)} ({formatSignDMS(selectedEff.lon, true, formatNumber)})
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <div className="bg-cosmic-900/90 border border-slate-800 px-2.5 py-1.5 rounded-xl">
              <span className="text-slate-400 text-[10px] uppercase block">{t('nakshatra_col')}</span>
              <span className="font-bold text-cosmic-gold">{tNakshatra(selectedData.nakshatra)} ({t('pada_label')} {formatNumber(selectedData.pada)})</span>
            </div>

            <div className="bg-cosmic-900/90 border border-slate-800 px-2.5 py-1.5 rounded-xl">
              <span className="text-slate-400 text-[10px] uppercase block">{t('dignity_col')}</span>
              <span className={`font-bold ${
                selectedVargaDignity === 'Exalted' ? 'text-emerald-400' :
                selectedVargaDignity === 'Moolatrikona' || selectedVargaDignity === 'Own' ? 'text-blue-400' :
                selectedVargaDignity === 'Debilitated' ? 'text-red-400' : 'text-slate-300'
              }`}>
                {DIGNITY_NAMES_TRILINGUAL[selectedVargaDignity]?.[lang] ?? selectedVargaDignity}
              </span>
            </div>

            <div className="bg-cosmic-900/90 border border-amber-500/30 px-2.5 py-1.5 rounded-xl">
              <span className="text-amber-300/80 text-[10px] uppercase flex items-center gap-1">
                <Eye className="w-3 h-3" /> {lang === 'or' ? 'ଦୃଷ୍ଟି' : lang === 'hi' ? 'दृष्टि' : 'Drishti'}
              </span>
              <span className="font-bold text-amber-200">
                {getDrishtiHouses(selectedData.planet).map(h => formatNumber(((selectedEff.houseNumber - 1 + h - 1) % 12) + 1)).join(', ')}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setSelectedPlanet(null)}
              className="p-2 rounded-xl bg-slate-800/90 hover:bg-slate-700 text-slate-300 hover:text-white transition-all cursor-pointer border border-slate-700 shadow-md"
              aria-label="Close telemetry"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Localized Bottom Telemetry Footer */}
      <div className="relative z-10 px-3 sm:px-4 pb-2 text-[10px] text-slate-400 flex items-center justify-between gap-2 pointer-events-none">
        <span className="hidden sm:flex items-center gap-1.5">
          <Compass className="w-3.5 h-3.5 text-cosmic-gold shrink-0" />
          <span>{lbl.footerLeft}</span>
        </span>
        <span className="text-cosmic-gold font-mono mx-auto sm:mx-0">
          {lbl.footerRight}
        </span>
      </div>
    </div>
  );
};
