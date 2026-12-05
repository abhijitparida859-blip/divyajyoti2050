import { getSafePixelRatio } from '../../core/ui/appearance';
import React, { useEffect, useRef, useState, useMemo } from 'react';
import * as THREE from 'three';
import { BirthChartData, PlanetName } from '../../types/jataka';
import { useI18n } from '../../localization/i18n';
import { NASA_SOLAR_PHYSICS, computeHeliocentricState } from './nasaPhysicsData';
import { LiveBigBangSimulator } from './LiveBigBangSimulator';
import { SafeErrorBoundary } from '../common/SafeErrorBoundary';
import {
  createSaturnRingTexture,
  loadRealPlanetTexture
} from './planetTextures';
import {
  Sparkles,
  Play,
  Pause,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  X,
  Flame,
  Layers,
  Compass,
  Atom,
  Radio,
  Activity,
  Crosshair,
  Maximize2,
  ChevronRight,
  ChevronLeft,
  Minus
} from 'lucide-react';

interface Props {
  chartData: BirthChartData;
  onExploreEncyclopedia?: () => void;
}

type CelestialBodyKey = PlanetName | 'Prithvi' | 'Aruna' | 'Varuna';

const ZODIAC_SIGNS = [
  { or: 'ମେଷ', hi: 'मेष', en: 'Aries', glyph: '♈', color: '#f97316' },
  { or: 'ବୃଷ', hi: 'वृषभ', en: 'Taurus', glyph: '♉', color: '#10b981' },
  { or: 'ମିଥୁନ', hi: 'मिथुन', en: 'Gemini', glyph: '♊', color: '#06b6d4' },
  { or: 'କର୍କଟ', hi: 'कर्क', en: 'Cancer', glyph: '♋', color: '#3b82f6' },
  { or: 'ସିଂହ', hi: 'सिंह', en: 'Leo', glyph: '♌', color: '#f59e0b' },
  { or: 'କନ୍ୟା', hi: 'कन्या', en: 'Virgo', glyph: '♍', color: '#059669' },
  { or: 'ତୁଳା', hi: 'तुला', en: 'Libra', glyph: '♎', color: '#0ea5e9' },
  { or: 'ବିଛା', hi: 'वृश्चिक', en: 'Scorpio', glyph: '♏', color: '#6366f1' },
  { or: 'ଧନୁ', hi: 'धनु', en: 'Sagittarius', glyph: '♐', color: '#ea580c' },
  { or: 'ମକର', hi: 'मकर', en: 'Capricorn', glyph: '♑', color: '#047857' },
  { or: 'କୁମ୍ଭ', hi: 'कुंभ', en: 'Aquarius', glyph: '♒', color: '#0284c7' },
  { or: 'ମୀନ', hi: 'मीन', en: 'Pisces', glyph: '♓', color: '#4f46e5' },
];

const displayOrbitRadius = (semiMajorAxisAU: number) =>
  2.5 + Math.sqrt(Math.max(semiMajorAxisAU, 0)) * 5;

const eclipticOrbitVector = (
  trueAnomalyRad: number,
  semiMajor: number,
  eccentricity: number,
  inclinationRad: number,
  argPerihelionRad: number,
  ascNodeRad: number
) => {
  const radius = (semiMajor * (1 - eccentricity * eccentricity)) /
    (1 + eccentricity * Math.cos(trueAnomalyRad));
  const u = argPerihelionRad + trueAnomalyRad;
  const cosO = Math.cos(ascNodeRad);
  const sinO = Math.sin(ascNodeRad);
  const cosU = Math.cos(u);
  const sinU = Math.sin(u);
  const cosI = Math.cos(inclinationRad);
  const sinI = Math.sin(inclinationRad);
  const xEcl = radius * (cosO * cosU - sinO * sinU * cosI);
  const yEcl = radius * (sinO * cosU + cosO * sinU * cosI);
  const zEcl = radius * (sinU * sinI);
  // Three.js right-handed Y-up: +X = 0 deg Aries, +Y = North Ecliptic Pole, -Z = +90 deg ecliptic longitude
  return new THREE.Vector3(xEcl, zEcl, -yEcl);
};

const PLANET_DATA: Record<CelestialBodyKey, { or: string; hi: string; en: string; symbol: string; radius: number; size: number; speed: number; rotSpeed: number; inclinationDeg: number }> = {
  Surya: { or: 'ସୂର୍ଯ୍ୟ', hi: 'सूर्य', en: 'Sun', symbol: '☀️', radius: 0, size: 2.2, speed: 0, rotSpeed: 0.004, inclinationDeg: 7.25 },
  Budha: { or: 'ବୁଧ', hi: 'बुध', en: 'Mercury', symbol: '☿', radius: 4.5, size: 0.36, speed: 0.024, rotSpeed: 0.01, inclinationDeg: 7.00 },
  Shukra: { or: 'ଶୁକ୍ର', hi: 'शुक्र', en: 'Venus', symbol: '♀', radius: 6.2, size: 0.50, speed: 0.016, rotSpeed: -0.006, inclinationDeg: 3.39 },
  Prithvi: { or: 'ପୃଥିବୀ', hi: 'पृथ्वी', en: 'Earth', symbol: '🌍', radius: 7.5, size: 0.55, speed: 0.003, rotSpeed: 0.02, inclinationDeg: 0.00 },
  Chandra: { or: 'ଚନ୍ଦ୍ର', hi: 'चन्द्र', en: 'Moon', symbol: '🌙', radius: 0.9, size: 0.22, speed: 0.012, rotSpeed: 0.02, inclinationDeg: 5.145 },
  Mangala: { or: 'ମଙ୍ଗଳ', hi: 'मंगल', en: 'Mars', symbol: '♂', radius: 10.0, size: 0.44, speed: 0.009, rotSpeed: 0.015, inclinationDeg: 1.85 },
  Guru: { or: 'ବୃହସ୍ପତି', hi: 'बृहस्पति', en: 'Jupiter', symbol: '♃', radius: 13.5, size: 1.15, speed: 0.005, rotSpeed: 0.03, inclinationDeg: 1.30 },
  Shani: { or: 'ଶନି', hi: 'शनि', en: 'Saturn', symbol: '♄', radius: 17.0, size: 0.95, speed: 0.003, rotSpeed: 0.025, inclinationDeg: 2.49 },
  Aruna: { or: 'ଅରୁଣ (ୟୁରେନସ୍)', hi: 'अरुण (यूरेनस)', en: 'Uranus', symbol: '♅', radius: 24.4, size: 0.68, speed: 0.001, rotSpeed: -0.018, inclinationDeg: 0.77 },
  Varuna: { or: 'ବରୁଣ (ନେପ୍‌ଚ୍ୟୁନ୍)', hi: 'वरुण (नेप्च्यून)', en: 'Neptune', symbol: '♆', radius: 29.9, size: 0.65, speed: 0.0006, rotSpeed: 0.019, inclinationDeg: 1.77 },
  Rahu: { or: 'ରାହୁ', hi: 'राहु', en: 'Rahu', symbol: '☊', radius: 0.9, size: 0.16, speed: -0.00016, rotSpeed: 0.01, inclinationDeg: 5.145 },
  Ketu: { or: 'କେତୁ', hi: 'केतु', en: 'Ketu', symbol: '☋', radius: 0.9, size: 0.16, speed: -0.00016, rotSpeed: 0.01, inclinationDeg: 5.145 }
};

export const CosmicOrbChart3D: React.FC<Props> = ({ chartData, onExploreEncyclopedia }) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const chartDataRef = useRef(chartData);
  chartDataRef.current = chartData;
  const { t, tGraha, tRashi, formatNumber, language } = useI18n();
  const tr = (orText: string, hiText: string, enText: string) =>
    language === 'or' ? orText : language === 'hi' ? hiText : enText;

  const [isPlaying, setIsPlaying] = useState(true);
  const [speedMultiplier, setSpeedMultiplier] = useState<number>(1);
  const [selectedPlanet, setSelectedPlanet] = useState<CelestialBodyKey | null>(null);
  const [activeHudTool, setActiveHudTool] = useState<'none' | 'radar' | 'asteroids' | 'zodiac'>('none');
  const [showTelemetryCoords, setShowTelemetryCoords] = useState(false);
  const [showBigBangLive, setShowBigBangLive] = useState<boolean>(false);
  const [measureTargetA, setMeasureTargetA] = useState<string>('Prithvi');
  const [measureTargetB, setMeasureTargetB] = useState<string>('Mangala');
  const [isMacroZoomActive, setIsMacroZoomActive] = useState<boolean>(false);
  const [isDrawerMinimized, setIsDrawerMinimized] = useState<boolean>(false);

  // Refs to avoid WebGL context thrashing on play/pause/speed changes
  const isPlayingRef = useRef(isPlaying);
  useEffect(() => { isPlayingRef.current = isPlaying; }, [isPlaying]);
  const speedMultRef = useRef(speedMultiplier);
  useEffect(() => { speedMultRef.current = speedMultiplier; }, [speedMultiplier]);
  const scrollTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Horizontal dock scrolling ref & states
  const dockScrollRef = useRef<HTMLDivElement>(null);
  const [canScrollDockLeft, setCanScrollDockLeft] = useState<boolean>(false);
  const [canScrollDockRight, setCanScrollDockRight] = useState<boolean>(true);
  const isDockDragging = useRef<boolean>(false);
  const dockStartX = useRef<number>(0);
  const dockScrollStart = useRef<number>(0);

  const updateDockScrollStatus = () => {
    const el = dockScrollRef.current;
    if (!el) return;
    setCanScrollDockLeft(el.scrollLeft > 6);
    setCanScrollDockRight(el.scrollLeft < el.scrollWidth - el.clientWidth - 6);
  };

  useEffect(() => {
    updateDockScrollStatus();
    const handleResize = () => updateDockScrollStatus();
    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
      if (scrollTimerRef.current) clearTimeout(scrollTimerRef.current);
    };
  }, []);

  // Smooth scroll left/right by direction
  const handleScrollDock = (direction: 'left' | 'right') => {
    const el = dockScrollRef.current;
    if (!el) return;
    const offset = direction === 'left' ? -220 : 220;
    el.scrollBy({ left: offset, behavior: 'smooth' });
    if (scrollTimerRef.current) clearTimeout(scrollTimerRef.current);
    scrollTimerRef.current = setTimeout(updateDockScrollStatus, 250);
  };

  // Mouse drag-to-scroll handlers
  const handleDockMouseDown = (e: React.MouseEvent) => {
    isDockDragging.current = true;
    dockStartX.current = e.pageX;
    if (dockScrollRef.current) {
      dockScrollStart.current = dockScrollRef.current.scrollLeft;
    }
  };

  const handleDockMouseMove = (e: React.MouseEvent) => {
    if (!isDockDragging.current || !dockScrollRef.current) return;
    const dx = e.pageX - dockStartX.current;
    dockScrollRef.current.scrollLeft = dockScrollStart.current - dx;
    updateDockScrollStatus();
  };

  const handleDockMouseUp = () => {
    isDockDragging.current = false;
  };

  // Auto-scroll planet dock horizontally ONLY (never pull main page vertically!)
  useEffect(() => {
    const dock = dockScrollRef.current;
    if (!selectedPlanet || !dock) return;
    const activeBtn = dock.querySelector(`[data-planet="${selectedPlanet}"]`) as HTMLElement | null;
    if (activeBtn && dock.scrollWidth > dock.clientWidth && typeof dock.scrollTo === 'function') {
      const targetLeft = activeBtn.offsetLeft - dock.clientWidth / 2 + activeBtn.clientWidth / 2;
      dock.scrollTo({ left: Math.max(0, targetLeft), behavior: 'smooth' });
      if (scrollTimerRef.current) clearTimeout(scrollTimerRef.current);
      scrollTimerRef.current = setTimeout(updateDockScrollStatus, 300);
    }
  }, [selectedPlanet]);

  // Real-time telemetry coordinates (X, Y, Z)
  const [telemetryPos, setTelemetryPos] = useState<Record<string, { x: number; y: number; z: number; speedKmS: number }>>({});

  // Communication refs with Three.js engine
  const controlsRef = useRef<{
    focusOn: (pName: CelestialBodyKey | null, macro?: boolean) => void;
    zoom: (factor: number) => void;
    resetCamera: () => void;
    syncFromChart?: (c: BirthChartData) => void;
  } | null>(null);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const width = mount.clientWidth || 400;
    const height = mount.clientHeight || 560;

    // 1. Three.js Scene, Camera, & High-Performance Renderer
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 2500);
    camera.position.set(0, 28, 40);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(getSafePixelRatio(2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.3;
    mount.appendChild(renderer.domElement);

    // 2. The Blazing Central Sun (Surya) - Brilliant Light Source
    const sunTex = loadRealPlanetTexture('Sun');
    const sunGeo = new THREE.SphereGeometry(2.2, 48, 48);
    const sunMat = new THREE.MeshBasicMaterial({ map: sunTex });
    const sunMesh = new THREE.Mesh(sunGeo, sunMat);
    scene.add(sunMesh);

    // Pulsating Solar Coronal Glow Halo
    const haloGeo = new THREE.SphereGeometry(2.8, 32, 32);
    const haloMat = new THREE.MeshBasicMaterial({
      color: 0xffa500,
      transparent: true,
      opacity: 0.35,
      side: THREE.BackSide
    });
    const haloMesh = new THREE.Mesh(haloGeo, haloMat);
    scene.add(haloMesh);

    // Outer Solar Flare Bloom
    const flareGeo = new THREE.SphereGeometry(3.6, 32, 32);
    const flareMat = new THREE.MeshBasicMaterial({
      color: 0xff7700,
      transparent: true,
      opacity: 0.14,
      side: THREE.BackSide
    });
    const flareMesh = new THREE.Mesh(flareGeo, flareMat);
    scene.add(flareMesh);

    // Primary Solar Light Source
    const sunPointLight = new THREE.PointLight(0xfff8ee, 6.0, 140, 0.5);
    sunPointLight.position.set(0, 0, 0);
    scene.add(sunPointLight);

    // Subtle Ambient Cosmic Glow
    const ambientLight = new THREE.AmbientLight(0x1e293b, 0.5);
    scene.add(ambientLight);

    // 3. MAIN ASTEROID BELT (3,000 Realistic Particles between Mars & Jupiter)
    const asteroidCount = 3000;
    const asteroidGeo = new THREE.BufferGeometry();
    const asteroidPos = new Float32Array(asteroidCount * 3);
    const asteroidColors = new Float32Array(asteroidCount * 3);

    for (let i = 0; i < asteroidCount; i++) {
      const radius = 11.2 + Math.random() * 1.8;
      const angle = Math.random() * Math.PI * 2;
      const heightSpread = (Math.random() - 0.5) * 0.7;

      asteroidPos[i * 3] = Math.cos(angle) * radius;
      asteroidPos[i * 3 + 1] = heightSpread;
      asteroidPos[i * 3 + 2] = Math.sin(angle) * radius;

      const c = 0.5 + Math.random() * 0.3;
      asteroidColors[i * 3] = c;
      asteroidColors[i * 3 + 1] = c * 0.9;
      asteroidColors[i * 3 + 2] = c * 0.8;
    }

    asteroidGeo.setAttribute('position', new THREE.BufferAttribute(asteroidPos, 3));
    asteroidGeo.setAttribute('color', new THREE.BufferAttribute(asteroidColors, 3));
    const asteroidMat = new THREE.PointsMaterial({
      size: 0.12,
      vertexColors: true,
      transparent: true,
      opacity: 0.65
    });
    const asteroidBelt = new THREE.Points(asteroidGeo, asteroidMat);
    scene.add(asteroidBelt);

    // 4. Planets Setup with True NASA JPL J2000 3D Orbital Elements & Inclinations
    const moonTex = loadRealPlanetTexture('Moon');
    const earthTex = loadRealPlanetTexture('Earth');
    const TEXTURES: Partial<Record<CelestialBodyKey, THREE.Texture>> = {
      Surya: sunTex,
      Prithvi: earthTex,
      Chandra: moonTex,
      Mangala: loadRealPlanetTexture('Mars'),
      Budha: loadRealPlanetTexture('Mercury'),
      Guru: loadRealPlanetTexture('Jupiter'),
      Shukra: loadRealPlanetTexture('Venus'),
      Shani: loadRealPlanetTexture('Saturn'),
      Aruna: loadRealPlanetTexture('Uranus'),
      Varuna: loadRealPlanetTexture('Neptune'),
    };

    interface PlanetNode {
      name: CelestialBodyKey;
      group: THREE.Group;
      mesh: THREE.Mesh;
      angle: number;
      speed: number;
      radius: number;
      rotSpeed: number;
      inclinationRad: number;
      eccentricity: number;
      argPerihelionRad: number;
      ascNodeRad: number;
    }

    const resolveInitialDate = () => {
      const parsed = chartDataRef.current.dateTime ? new Date(chartDataRef.current.dateTime) : new Date();
      return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
    };
    const initialDate = resolveInitialDate();

    const planetNodes: PlanetNode[] = [];
    const earthOrbitGroup = new THREE.Group();
    scene.add(earthOrbitGroup);

    // Earth Sphere
    const earthGeo = new THREE.SphereGeometry(0.55, 32, 32);
    const earthMat = new THREE.MeshStandardMaterial({ map: earthTex, roughness: 0.45, metalness: 0.1 });
    const earthMesh = new THREE.Mesh(earthGeo, earthMat);
    earthMesh.name = 'Prithvi';
    earthMesh.userData = { planetName: 'Prithvi' };
    earthMesh.rotation.z = (23.44 * Math.PI) / 180;
    earthOrbitGroup.add(earthMesh);

    // Tilted Geocentric Lunar Orbit Plane (5.145 deg to Ecliptic, intersected at Rahu/Ketu)
    const moonPhysics = NASA_SOLAR_PHYSICS.Chandra;
    const moonInclinationRad = THREE.MathUtils.degToRad(moonPhysics.inclinationDeg || 5.145);
    const moonEccentricity = moonPhysics.eccentricity || 0.0549;
    const moonOrbitRadius = 0.92;
    const lunarOrbitGroup = new THREE.Group();
    lunarOrbitGroup.rotation.order = 'YXZ';
    let rahuAngle = THREE.MathUtils.degToRad(chartDataRef.current.planets.Rahu?.longitude ?? 0);
    lunarOrbitGroup.rotation.y = rahuAngle;
    lunarOrbitGroup.rotation.x = moonInclinationRad;
    earthOrbitGroup.add(lunarOrbitGroup);

    // Moon orbiting Earth inside inclined lunar plane
    const moonGeo = new THREE.SphereGeometry(0.22, 24, 24);
    const moonMat = new THREE.MeshStandardMaterial({ map: moonTex, roughness: 0.8 });
    const moonMesh = new THREE.Mesh(moonGeo, moonMat);
    moonMesh.name = 'Chandra';
    moonMesh.userData = { planetName: 'Chandra' };
    lunarOrbitGroup.add(moonMesh);

    // Rahu (North Ascending Node) & Ketu (South Descending Node) on Earth-Moon Ecliptic Intersection
    const makeNodeGroup = (nodeKey: 'Rahu' | 'Ketu', colorHex: number, emissiveHex: number) => {
      const grp = new THREE.Group();
      const sphereGeo = new THREE.SphereGeometry(0.16, 20, 20);
      const sphereMat = new THREE.MeshStandardMaterial({
        color: colorHex,
        emissive: emissiveHex,
        emissiveIntensity: 0.75,
        roughness: 0.35
      });
      const mesh = new THREE.Mesh(sphereGeo, sphereMat);
      mesh.name = nodeKey;
      mesh.userData = { planetName: nodeKey };
      grp.add(mesh);

      const nodeRingGeo = new THREE.TorusGeometry(0.24, 0.018, 12, 36);
      const nodeRingMat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.7 });
      const nodeRing = new THREE.Mesh(nodeRingGeo, nodeRingMat);
      nodeRing.rotation.x = Math.PI / 2;
      grp.add(nodeRing);
      return { grp, mesh };
    };
    const { grp: rahuGroup, mesh: rahuMesh } = makeNodeGroup('Rahu', 0x8b5cf6, 0x4c1d95);
    const { grp: ketuGroup, mesh: ketuMesh } = makeNodeGroup('Ketu', 0x94a3b8, 0x334155);
    rahuGroup.position.set(Math.cos(rahuAngle) * moonOrbitRadius, 0, -Math.sin(rahuAngle) * moonOrbitRadius);
    ketuGroup.position.set(Math.cos(rahuAngle + Math.PI) * moonOrbitRadius, 0, -Math.sin(rahuAngle + Math.PI) * moonOrbitRadius);
    earthOrbitGroup.add(rahuGroup);
    earthOrbitGroup.add(ketuGroup);

    // ISRO Aditya-L1 (Sunward L1 ~1.5M km) & NASA JWST (Anti-Sunward L2 ~1.5M km)
    const adityaGeo = new THREE.BoxGeometry(0.08, 0.08, 0.12);
    const adityaMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    const adityaMesh = new THREE.Mesh(adityaGeo, adityaMat);
    adityaMesh.position.set(-0.75, 0.04, 0);
    earthOrbitGroup.add(adityaMesh);

    const jwstGeo = new THREE.OctahedronGeometry(0.09, 0);
    const jwstMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const jwstMesh = new THREE.Mesh(jwstGeo, jwstMat);
    jwstMesh.position.set(1.15, 0.04, 0);
    earthOrbitGroup.add(jwstMesh);

    const earthPhysics = NASA_SOLAR_PHYSICS.Prithvi;
    const earthOrbitRadius = displayOrbitRadius(earthPhysics.semiMajorAxisAU);
    const earthInclinationRad = THREE.MathUtils.degToRad(earthPhysics.inclinationDeg);
    const earthNodeRad = THREE.MathUtils.degToRad(earthPhysics.longitudeOfNodeDeg ?? 0);
    const earthArgPeriRad = THREE.MathUtils.degToRad(
      (earthPhysics.longitudeOfPerihelionDeg ?? 102.9377) - (earthPhysics.longitudeOfNodeDeg ?? 0)
    );
    const earthOrbitPoints: THREE.Vector3[] = [];
    for (let theta = 0; theta <= Math.PI * 2; theta += 0.025) {
      earthOrbitPoints.push(
        eclipticOrbitVector(theta, earthOrbitRadius, earthPhysics.eccentricity, earthInclinationRad, earthArgPeriRad, earthNodeRad)
      );
    }
    const earthOrbitGeometry = new THREE.BufferGeometry().setFromPoints(earthOrbitPoints);
    const earthOrbitMaterial = new THREE.LineBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.28
    });
    scene.add(new THREE.LineLoop(earthOrbitGeometry, earthOrbitMaterial));

    const moonOrbitPoints: THREE.Vector3[] = [];
    for (let theta = 0; theta <= Math.PI * 2; theta += 0.06) {
      const rMoon = (moonOrbitRadius * (1 - moonEccentricity * moonEccentricity)) /
        (1 + moonEccentricity * Math.cos(theta));
      moonOrbitPoints.push(new THREE.Vector3(Math.cos(theta) * rMoon, 0, -Math.sin(theta) * rMoon));
    }
    const moonOrbitGeometry = new THREE.BufferGeometry().setFromPoints(moonOrbitPoints);
    const moonOrbitMaterial = new THREE.LineBasicMaterial({
      color: 0xcbd5e1,
      transparent: true,
      opacity: 0.42
    });
    lunarOrbitGroup.add(new THREE.LineLoop(moonOrbitGeometry, moonOrbitMaterial));

    const HELIO_PLANETS: CelestialBodyKey[] = ['Budha', 'Shukra', 'Mangala', 'Guru', 'Shani', 'Aruna', 'Varuna'];
    for (const p of HELIO_PLANETS) {
      const cfg = PLANET_DATA[p];
      const physics = NASA_SOLAR_PHYSICS[p];
      if (!cfg || !physics) continue;

      const orbitRadius = displayOrbitRadius(physics.semiMajorAxisAU);
      const eccentricity = physics.eccentricity;
      const inclinationRad = THREE.MathUtils.degToRad(physics.inclinationDeg);
      const ascNodeRad = THREE.MathUtils.degToRad(physics.longitudeOfNodeDeg ?? 0);
      const argPerihelionRad = THREE.MathUtils.degToRad(
        (physics.longitudeOfPerihelionDeg ?? 0) - (physics.longitudeOfNodeDeg ?? 0)
      );

      const group = new THREE.Group();
      const trackPoints: THREE.Vector3[] = [];
      for (let theta = 0; theta <= Math.PI * 2; theta += 0.025) {
        trackPoints.push(eclipticOrbitVector(theta, orbitRadius, eccentricity, inclinationRad, argPerihelionRad, ascNodeRad));
      }
      const trackGeo = new THREE.BufferGeometry().setFromPoints(trackPoints);
      const trackMat = new THREE.LineBasicMaterial({
        color: p === 'Aruna' ? 0x22d3ee : p === 'Varuna' ? 0x3b82f6 : 0x64748b,
        transparent: true,
        opacity: p === 'Aruna' || p === 'Varuna' ? 0.25 : 0.22
      });
      const trackLine = new THREE.LineLoop(trackGeo, trackMat);
      scene.add(trackLine);

      const pGeo = new THREE.SphereGeometry(cfg.size, 32, 32);
      const tex = TEXTURES[p];
      const pMat = tex
        ? new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5, metalness: 0.1 })
        : new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.5 });

      const mesh = new THREE.Mesh(pGeo, pMat);
      mesh.name = p;
      mesh.rotation.z = THREE.MathUtils.degToRad(physics.axialTiltDeg);
      mesh.userData = { planetName: p };
      group.add(mesh);

      if (p === 'Shani') {
        const ringTex = createSaturnRingTexture();
        const ringGeo = new THREE.RingGeometry(1.3, 2.5, 96);
        const ringMat = new THREE.MeshStandardMaterial({
          map: ringTex,
          side: THREE.DoubleSide,
          transparent: true,
          roughness: 0.4,
          depthWrite: false
        });
        const satRing = new THREE.Mesh(ringGeo, ringMat);
        satRing.rotation.x = Math.PI / 2 - THREE.MathUtils.degToRad(26.73);
        group.add(satRing);
      } else if (p === 'Aruna') {
        const uRingGeo = new THREE.RingGeometry(0.86, 1.15, 64);
        const uRingMat = new THREE.MeshBasicMaterial({
          color: 0x67e8f9,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.35
        });
        const uRing = new THREE.Mesh(uRingGeo, uRingMat);
        uRing.rotation.z = THREE.MathUtils.degToRad(97.77);
        group.add(uRing);
      }

      const helio = computeHeliocentricState(p, initialDate);
      const chartLonFallback = (p in chartDataRef.current.planets)
        ? chartDataRef.current.planets[p as PlanetName].longitude
        : 0;
      const startAngle = helio
        ? THREE.MathUtils.degToRad(helio.trueAnomalyDeg)
        : THREE.MathUtils.degToRad(chartLonFallback);
      group.position.copy(
        eclipticOrbitVector(startAngle, orbitRadius, eccentricity, inclinationRad, argPerihelionRad, ascNodeRad)
      );

      scene.add(group);

      planetNodes.push({
        name: p,
        group,
        mesh,
        angle: startAngle,
        speed: 0.003 * (365.256 / physics.orbitalPeriodDays),
        radius: orbitRadius,
        rotSpeed: cfg.rotSpeed,
        inclinationRad,
        eccentricity,
        argPerihelionRad,
        ascNodeRad
      });
    }

    // 5. Far Outer Celestial Constellation Ring & Starfield
    const OUTER_RING_RADIUS = 33.0;

    // Outer Zodiac Sphere Frame
    const starGeo = new THREE.BufferGeometry();
    const starPos = [];
    for (let i = 0; i < 2000; i++) {
      const r = 45 + Math.random() * 45;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos((Math.random() * 2) - 1);
      starPos.push(r * Math.sin(phi) * Math.cos(theta), r * Math.sin(phi) * Math.sin(theta), r * Math.cos(phi));
    }
    starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPos, 3));
    const starMat = new THREE.PointsMaterial({ color: 0xffffff, size: 0.15, transparent: true, opacity: 0.8 });
    const stars = new THREE.Points(starGeo, starMat);
    scene.add(stars);

    // Raycaster for interacting with planets
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();

    // Camera interaction state
    let isDragging = false;
    let isPanning = false;
    let prevX = 0;
    let prevY = 0;
    let camTheta = 0.68; // Elevational angle
    let camPhi = 0;      // Azimuthal angle
    let camDistance = 54.0;
    let focusedTarget: CelestialBodyKey | null = null;
    let panOffset = new THREE.Vector3(0, 0, 0);

    const getFocusedWorldPos = () => {
      if (!focusedTarget) return panOffset;
      if (focusedTarget === 'Surya') return sunMesh.getWorldPosition(new THREE.Vector3());
      if (focusedTarget === 'Prithvi') return earthMesh.getWorldPosition(new THREE.Vector3());
      if (focusedTarget === 'Chandra') return moonMesh.getWorldPosition(new THREE.Vector3());
      if (focusedTarget === 'Rahu') return rahuMesh.getWorldPosition(new THREE.Vector3());
      if (focusedTarget === 'Ketu') return ketuMesh.getWorldPosition(new THREE.Vector3());
      const targetNode = planetNodes.find(n => n.name === focusedTarget);
      if (targetNode) {
        return targetNode.mesh.getWorldPosition(new THREE.Vector3());
      }
      return panOffset;
    };

    const onMouseDown = (e: MouseEvent) => {
      if (e.button === 0) isDragging = true;
      if (e.button === 2) isPanning = true;
      prevX = e.clientX;
      prevY = e.clientY;

      const rect = mount.getBoundingClientRect();
      mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(mouse, camera);

      const intersects = raycaster.intersectObjects(scene.children, true);
      const clickedPlanet = intersects.find(hit => hit.object.name && PLANET_DATA[hit.object.name as CelestialBodyKey]);

      if (clickedPlanet && e.button === 0) {
        const pName = clickedPlanet.object.name as CelestialBodyKey;
        setSelectedPlanet(pName);
        controlsRef.current?.focusOn(pName, false);
      }
    };

    const onContextMenu = (e: MouseEvent) => e.preventDefault();

    const onMouseMove = (e: MouseEvent) => {
      if (isPanning) {
        const dx = e.clientX - prevX;
        const dy = e.clientY - prevY;
        const panSpeed = camDistance * 0.0016;
        panOffset.x -= (dx * Math.cos(camPhi) - dy * Math.sin(camPhi) * Math.sin(camTheta)) * panSpeed;
        panOffset.z -= (-dx * Math.sin(camPhi) - dy * Math.cos(camPhi) * Math.sin(camTheta)) * panSpeed;
        prevX = e.clientX;
        prevY = e.clientY;
        return;
      }

      if (!isDragging) return;
      const dx = e.clientX - prevX;
      const dy = e.clientY - prevY;

      camPhi -= dx * 0.006;
      camTheta = THREE.MathUtils.clamp(camTheta - dy * 0.006, 0.04, Math.PI * 0.48);

      prevX = e.clientX;
      prevY = e.clientY;
    };

    const onMouseUp = () => {
      isDragging = false;
      isPanning = false;
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const zoomFactor = e.deltaY > 0 ? 1.08 : 0.92;
      const minD = focusedTarget ? 0.65 : 24.0;
      const maxD = focusedTarget ? 45.0 : 160.0;
      camDistance = THREE.MathUtils.clamp(camDistance * zoomFactor, minD, maxD);
    };

    mount.addEventListener('mousedown', onMouseDown);
    mount.addEventListener('contextmenu', onContextMenu);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    mount.addEventListener('wheel', onWheel, { passive: false });

    const updateViewportOffset = (hasDrawer: boolean) => {
      if (!mount) return;
      const w = mount.clientWidth;
      const h = mount.clientHeight;
      if (hasDrawer && w >= 1024) {
        camera.setViewOffset(w, h, 140, 0, w, h);
      } else {
        camera.clearViewOffset();
      }
      if (w > 0 && h > 0) {
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
      }
    };

    const initEarthHelio = computeHeliocentricState('Prithvi', initialDate);
    let earthAngle = initEarthHelio
      ? THREE.MathUtils.degToRad(initEarthHelio.trueAnomalyDeg)
      : THREE.MathUtils.degToRad(chartDataRef.current.planets.Surya.longitude + 180);
    let moonAngle = THREE.MathUtils.degToRad(
      (chartDataRef.current.planets.Chandra.longitude - (chartDataRef.current.planets.Rahu?.longitude ?? 0) + 360) % 360
    );

    const realEclipticAU = (
      phys: (typeof NASA_SOLAR_PHYSICS)[string],
      trueAnomalyRad: number,
      incRad: number,
      argPeriRad: number,
      nodeRad: number
    ) => {
      const a = phys.semiMajorAxisAU;
      const e = phys.eccentricity;
      const r = (a * (1 - e * e)) / (1 + e * Math.cos(trueAnomalyRad));
      const v = eclipticOrbitVector(trueAnomalyRad, r, 0, incRad, argPeriRad, nodeRad);
      const speedKmS = a > 0 ? 29.7847 * Math.sqrt(Math.max(0, 2 / r - 1 / a)) : 0;
      return {
        x: Number(v.x.toFixed(4)),
        y: Number(v.y.toFixed(4)),
        z: Number(v.z.toFixed(4)),
        speedKmS: Number(speedKmS.toFixed(2))
      };
    };

    controlsRef.current = {
      focusOn: (pName: CelestialBodyKey | null, macro = false) => {
        focusedTarget = pName;
        panOffset.set(0, 0, 0);
        updateViewportOffset(Boolean(pName));
        if (!pName) {
          camDistance = 54.0;
          camTheta = 0.68;
          return;
        }
        camDistance = macro ? 0.95 : 2.6;
      },
      zoom: (factor: number) => {
        const minD = focusedTarget ? 0.65 : 24.0;
        const maxD = focusedTarget ? 45.0 : 160.0;
        camDistance = THREE.MathUtils.clamp(camDistance * factor, minD, maxD);
      },
      resetCamera: () => {
        focusedTarget = null;
        panOffset.set(0, 0, 0);
        updateViewportOffset(false);
        camDistance = 54.0;
        camTheta = 0.68;
        camPhi = 0;
      },
      syncFromChart: (c: BirthChartData) => {
        const dt = c.dateTime ? new Date(c.dateTime) : new Date();
        const targetDate = Number.isNaN(dt.getTime()) ? new Date() : dt;
        const earthSt = computeHeliocentricState('Prithvi', targetDate);
        if (earthSt) {
          earthAngle = THREE.MathUtils.degToRad(earthSt.trueAnomalyDeg);
          earthOrbitGroup.position.copy(
            eclipticOrbitVector(earthAngle, earthOrbitRadius, earthPhysics.eccentricity, earthInclinationRad, earthArgPeriRad, earthNodeRad)
          );
        }
        const rahuLon = c.planets.Rahu?.longitude ?? 0;
        rahuAngle = THREE.MathUtils.degToRad(rahuLon);
        moonAngle = THREE.MathUtils.degToRad((c.planets.Chandra.longitude - rahuLon + 360) % 360);
        lunarOrbitGroup.rotation.y = rahuAngle;
        rahuGroup.position.set(Math.cos(rahuAngle) * moonOrbitRadius, 0, -Math.sin(rahuAngle) * moonOrbitRadius);
        ketuGroup.position.set(Math.cos(rahuAngle + Math.PI) * moonOrbitRadius, 0, -Math.sin(rahuAngle + Math.PI) * moonOrbitRadius);
        for (const node of planetNodes) {
          const st = computeHeliocentricState(node.name, targetDate);
          if (st) {
            node.angle = THREE.MathUtils.degToRad(st.trueAnomalyDeg);
            node.group.position.copy(
              eclipticOrbitVector(node.angle, node.radius, node.eccentricity, node.inclinationRad, node.argPerihelionRad, node.ascNodeRad)
            );
          }
        }
      }
    };

    // Animation Loop
    let animId: number;
    const clock = new THREE.Clock();
    let telemetryElapsed = 0.5;
    let targetLookAt = new THREE.Vector3(0, 0, 0);

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const deltaSeconds = Math.min(clock.getDelta(), 0.1);
      const frameScale = deltaSeconds * 60;
      telemetryElapsed += deltaSeconds;

      sunMesh.rotation.y += 0.003 * frameScale;
      haloMesh.rotation.y -= 0.001 * frameScale;
      stars.rotation.y += 0.00004 * frameScale;
      asteroidBelt.rotation.y += 0.0006 * frameScale;

      const liveTarget = getFocusedWorldPos();
      const cameraSmoothing = 1 - Math.exp(-8 * deltaSeconds);
      targetLookAt.lerp(liveTarget, cameraSmoothing);

      const desiredCamPos = new THREE.Vector3(
        targetLookAt.x + camDistance * Math.sin(camTheta) * Math.sin(camPhi),
        targetLookAt.y + camDistance * Math.cos(camTheta),
        targetLookAt.z + camDistance * Math.sin(camTheta) * Math.cos(camPhi)
      );
      camera.position.lerp(desiredCamPos, cameraSmoothing);
      camera.lookAt(targetLookAt);

      if (isPlayingRef.current) {
        const mult = speedMultRef.current;
        earthAngle += 0.003 * frameScale * mult;
        earthOrbitGroup.position.copy(
          eclipticOrbitVector(earthAngle, earthOrbitRadius, earthPhysics.eccentricity, earthInclinationRad, earthArgPeriRad, earthNodeRad)
        );
        moonAngle += 0.003 * (365.256 / NASA_SOLAR_PHYSICS.Chandra.orbitalPeriodDays) * frameScale * mult;
        const moonRadius = (moonOrbitRadius * (1 - moonEccentricity * moonEccentricity)) /
          (1 + moonEccentricity * Math.cos(moonAngle));
        moonMesh.position.set(Math.cos(moonAngle) * moonRadius, 0, -Math.sin(moonAngle) * moonRadius);
        rahuAngle -= 0.003 * (365.256 / 6798.383) * frameScale * mult;
        lunarOrbitGroup.rotation.y = rahuAngle;
        rahuGroup.position.set(Math.cos(rahuAngle) * moonOrbitRadius, 0, -Math.sin(rahuAngle) * moonOrbitRadius);
        ketuGroup.position.set(Math.cos(rahuAngle + Math.PI) * moonOrbitRadius, 0, -Math.sin(rahuAngle + Math.PI) * moonOrbitRadius);
        earthMesh.rotation.y += 0.02 * frameScale * mult;

        for (const node of planetNodes) {
          node.angle += node.speed * frameScale * mult;
          node.group.position.copy(
            eclipticOrbitVector(node.angle, node.radius, node.eccentricity, node.inclinationRad, node.argPerihelionRad, node.ascNodeRad)
          );
          node.mesh.rotation.y += node.rotSpeed * frameScale * mult;
        }
      }

      if (telemetryElapsed >= 0.5) {
        telemetryElapsed = 0;
        const telemetryMap: Record<string, { x: number; y: number; z: number; speedKmS: number }> = {
          Surya: { x: 0, y: 0, z: 0, speedKmS: 0 }
        };
        for (const node of planetNodes) {
          const phys = NASA_SOLAR_PHYSICS[node.name];
          if (phys && phys.semiMajorAxisAU > 0) {
            telemetryMap[node.name] = realEclipticAU(
              phys,
              node.angle,
              node.inclinationRad,
              node.argPerihelionRad,
              node.ascNodeRad
            );
          }
        }
        const earthAU = realEclipticAU(
          earthPhysics,
          earthAngle,
          earthInclinationRad,
          earthArgPeriRad,
          earthNodeRad
        );
        telemetryMap.Prithvi = earthAU;

        const moonAU = realEclipticAU(
          NASA_SOLAR_PHYSICS.Chandra,
          moonAngle,
          moonInclinationRad,
          0,
          rahuAngle
        );
        telemetryMap.Chandra = {
          x: Number((earthAU.x + moonAU.x).toFixed(4)),
          y: Number((earthAU.y + moonAU.y).toFixed(4)),
          z: Number((earthAU.z + moonAU.z).toFixed(4)),
          speedKmS: NASA_SOLAR_PHYSICS.Chandra.orbitalSpeedKmS
        };
        const nodeDistAU = NASA_SOLAR_PHYSICS.Chandra.semiMajorAxisAU;
        telemetryMap.Rahu = {
          x: Number((earthAU.x + Math.cos(rahuAngle) * nodeDistAU).toFixed(4)),
          y: earthAU.y,
          z: Number((earthAU.z - Math.sin(rahuAngle) * nodeDistAU).toFixed(4)),
          speedKmS: 1.02
        };
        telemetryMap.Ketu = {
          x: Number((earthAU.x - Math.cos(rahuAngle) * nodeDistAU).toFixed(4)),
          y: earthAU.y,
          z: Number((earthAU.z + Math.sin(rahuAngle) * nodeDistAU).toFixed(4)),
          speedKmS: 1.02
        };
        setTelemetryPos(telemetryMap);
      }

      renderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
      const w = mount.clientWidth;
      const h = mount.clientHeight;
      updateViewportOffset(Boolean(focusedTarget));
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      mount.removeEventListener('mousedown', onMouseDown);
      mount.removeEventListener('contextmenu', onContextMenu);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      mount.removeEventListener('wheel', onWheel);
      cancelAnimationFrame(animId);
      
      scene.traverse((obj: any) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) obj.material.forEach((m: any) => { if (m.map) m.map.dispose(); m.dispose(); });
          else { if (obj.material.map) obj.material.map.dispose(); obj.material.dispose(); }
        }
      });
      scene.clear();
      
      if (mount.contains(renderer.domElement)) {
        mount.removeChild(renderer.domElement);
      }
      renderer.dispose();
      renderer.forceContextLoss();
    };
  }, []);

  useEffect(() => {
    controlsRef.current?.syncFromChart?.(chartData);
  }, [chartData.dateTime, chartData.planets.Chandra.longitude, chartData.planets.Rahu.longitude]);

  const handlePlanetSelect = (p: CelestialBodyKey) => {
    setSelectedPlanet(p);
    setIsMacroZoomActive(false);
    setIsDrawerMinimized(false);
    setActiveHudTool('none');
    controlsRef.current?.focusOn(p, false);
  };

  const handleMacroToggle = () => {
    if (!selectedPlanet) return;
    const nextState = !isMacroZoomActive;
    setIsMacroZoomActive(nextState);
    controlsRef.current?.focusOn(selectedPlanet, nextState);
  };

  const handleReset = () => {
    setSelectedPlanet(null);
    setIsMacroZoomActive(false);
    setIsDrawerMinimized(false);
    setActiveHudTool('none');
    controlsRef.current?.resetCamera();
  };

  const activePlanetInfo =
    selectedPlanet && selectedPlanet in chartData.planets
      ? chartData.planets[selectedPlanet as PlanetName]
      : null;
  const activeNasaData = selectedPlanet ? NASA_SOLAR_PHYSICS[selectedPlanet] : null;

  // Real-time live distance measurement calculation
  const liveDistanceMetric = useMemo(() => {
    const posA = telemetryPos[measureTargetA];
    const posB = telemetryPos[measureTargetB];
    if (!posA || !posB) return null;

    const dx = posA.x - posB.x;
    const dy = posA.y - posB.y;
    const dz = posA.z - posB.z;
    const distAU = Math.sqrt(dx * dx + dy * dy + dz * dz);
    const distKm = distAU * 149597870.7; // 1 AU = 149.6M km
    const lightTravelSeconds = distKm / 299792.458; // c in km/s

    return {
      distAU: distAU.toFixed(3),
      distMlnKm: (distKm / 1e6).toFixed(2),
      lightTravelMin: (lightTravelSeconds / 60).toFixed(1)
    };
  }, [measureTargetA, measureTargetB, telemetryPos]);

  const RADAR_BODY_KEYS: CelestialBodyKey[] = [
    'Surya', 'Budha', 'Shukra', 'Prithvi', 'Chandra', 'Mangala', 'Guru', 'Shani', 'Aruna', 'Varuna', 'Rahu', 'Ketu'
  ];

  const getBodyLabel = (key: CelestialBodyKey) => {
    const cfg = PLANET_DATA[key];
    return `${cfg.symbol} ${key in chartData.planets ? tGraha(key as PlanetName) : tr(cfg.or, cfg.hi, cfg.en)}`;
  };

  return (
    <div className="relative w-full h-[580px] sm:h-[660px] md:h-[720px] rounded-3xl overflow-hidden bg-gradient-to-b from-[#010409] via-[#050b18] to-[#02040a] border-2 border-cosmic-gold/40 shadow-2xl backdrop-blur-2xl select-none group">
      {/* 3D WebGL Canvas */}
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {/* Top Header Bar: Clean, Zero-Overlap Controls */}
      <div className="absolute top-3 left-3 right-3 flex flex-col lg:flex-row lg:items-start lg:justify-between gap-2 z-20 pointer-events-none">
        {/* Left: Motion badge & speed */}
        <div
          className="flex w-full lg:max-w-[40%] flex-wrap items-center gap-1.5 pointer-events-auto"
        >
          <div className="flex-shrink-0 flex items-center gap-2 whitespace-nowrap bg-cosmic-950/90 border border-cosmic-gold/40 px-3 py-1.5 rounded-2xl backdrop-blur-md shadow-xl text-xs font-bold text-cosmic-gold">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
            <span>{tr('NASA J2000 • ତ୍ୱରିତ ଗତି', 'NASA J2000 • त्वरित गति', 'NASA J2000 • Live')}</span>
          </div>

          <div className="flex flex-shrink-0 items-center bg-cosmic-950/90 border border-slate-800 p-1 rounded-2xl backdrop-blur-md shadow-lg">
            <button
              type="button"
              onClick={() => setIsPlaying(!isPlaying)}
              className={`p-1.5 rounded-xl transition-all cursor-pointer ${
                isPlaying ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'
              }`}
              title={isPlaying ? tr('ସ୍ଥଗିତ କରନ୍ତୁ', 'रोकें', 'Pause Motion') : tr('ଚାଲୁ କରନ୍ତୁ', 'चलाएँ', 'Play Live Motion')}
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            </button>

            <button
              type="button"
              onClick={() => setSpeedMultiplier(speedMultiplier === 1 ? 2 : speedMultiplier === 2 ? 5 : 1)}
              className="px-2.5 py-1 text-xs font-bold text-cosmic-gold hover:text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              {formatNumber(speedMultiplier)}x
            </button>
          </div>

          {/* Always Visible "Show All Planets" button */}
          <button
            type="button"
            onClick={handleReset}
            className={`flex-shrink-0 whitespace-nowrap px-3 py-1.5 rounded-2xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 border shadow-lg ${
              !selectedPlanet
                ? 'bg-gradient-to-r from-cosmic-gold to-yellow-400 text-cosmic-950 border-white shadow-cosmic-gold/20'
                : 'bg-cosmic-950/80 text-cosmic-gold border-cosmic-gold/50 hover:bg-cosmic-900'
            }`}
            title={tr('ସମସ୍ତ ଗ୍ରହ ଦେଖନ୍ତୁ', 'सभी ग्रह देखें', 'Overview: Show all planets in perspective')}
          >
            <span>🪐</span>
            <span>{tr('ସମସ୍ତ ଗ୍ରହ ଏକତ୍ର', 'सभी ग्रह एक साथ', 'All Planets')}</span>
          </button>

          {/* Targeted Planet Indicator */}
          {selectedPlanet && (
            <div className="flex flex-shrink-0 items-center gap-1.5 whitespace-nowrap bg-cosmic-900/90 border border-cosmic-gold/50 px-2.5 py-1 rounded-xl text-xs text-cosmic-gold font-bold">
              <span>🎯 {getBodyLabel(selectedPlanet)}</span>
              {isMacroZoomActive && (
                <span className="text-[10px] bg-emerald-500/20 text-emerald-300 px-1.5 py-0.5 rounded-md border border-emerald-500/40">
                  {tr('୧୦୦% ଜୁମ୍', '१००% ज़ूम', 'Macro 100%')}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Center / Right: Non-Overlapping Tool Bar */}
        <div
          className="flex w-full lg:max-w-[58%] flex-wrap items-center gap-1.5 pointer-events-auto lg:justify-end"
        >
          {/* Radar Distance Tool Toggle */}
          <button
            type="button"
            onClick={() => setActiveHudTool(prev => prev === 'radar' ? 'none' : 'radar')}
            className={`flex-shrink-0 whitespace-nowrap px-2.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1 border ${
              activeHudTool === 'radar'
                ? 'bg-sky-600 text-white border-sky-300 shadow-lg shadow-sky-500/30'
                : 'bg-cosmic-950/80 text-slate-300 border-slate-800 hover:border-slate-600'
            }`}
            title={tr('ରାଡାର୍ ଦୂରତା ମାପକ', 'राडार दूरी मापक', 'Radar Distance Measurer')}
          >
            <Radio className="w-3.5 h-3.5 text-sky-400" />
            <span>{tr('ରାଡାର୍', 'राडार', 'Radar')}</span>
          </button>

          {/* Asteroid Belt Info Toggle */}
          <button
            type="button"
            onClick={() => setActiveHudTool(prev => prev === 'asteroids' ? 'none' : 'asteroids')}
            className={`flex-shrink-0 whitespace-nowrap px-2.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1 border ${
              activeHudTool === 'asteroids'
                ? 'bg-amber-600 text-white border-amber-300 shadow-lg shadow-amber-500/30'
                : 'bg-cosmic-950/80 text-slate-300 border-slate-800 hover:border-slate-600'
            }`}
            title={tr('ମୁଖ୍ୟ ଗ୍ରହାଣୁ ବଳୟ', 'मुख्य क्षुद्रग्रह बेल्ट', 'Main Asteroid Belt Info')}
          >
            <Crosshair className="w-3.5 h-3.5 text-amber-400" />
            <span>{tr('ଗ୍ରହାଣୁ ବଳୟ', 'क्षुद्रग्रह बेल्ट', 'Asteroids')}</span>
          </button>

          {/* 12 Zodiac Constellations Toggle */}
          <button
            type="button"
            onClick={() => setActiveHudTool(prev => prev === 'zodiac' ? 'none' : 'zodiac')}
            className={`flex-shrink-0 whitespace-nowrap px-2.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1 border ${
              activeHudTool === 'zodiac'
                ? 'bg-indigo-600 text-white border-indigo-300 shadow-lg shadow-indigo-500/30'
                : 'bg-cosmic-950/80 text-slate-300 border-slate-800 hover:border-slate-600'
            }`}
            title={tr('୧୨ ରାଶି ନକ୍ଷତ୍ରମଣ୍ଡଳ', '१२ राशि चक्र', '12 Zodiac Constellations')}
          >
            <Compass className="w-3.5 h-3.5 text-indigo-400" />
            <span>{tr('୧୨ ରାଶି', '१२ राशि', 'Zodiac')}</span>
          </button>

          {/* Telemetry Coordinates Toggle */}
          <button
            type="button"
            onClick={() => setShowTelemetryCoords(prev => !prev)}
            className={`p-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
              showTelemetryCoords
                ? 'bg-emerald-600 text-white border-emerald-300'
                : 'bg-cosmic-950/80 text-slate-400 border-slate-800 hover:text-slate-200'
            }`}
            title={tr('(X, Y, Z) ସ୍ଥିତି ଦେଖନ୍ତୁ', '(X, Y, Z) निर्देशांक देखें', 'Toggle (X, Y, Z) Coordinates')}
          >
            <Activity className="w-3.5 h-3.5" />
          </button>

          {/* Zoom In/Out & Reset */}
          <div className="flex flex-shrink-0 items-center bg-cosmic-950/90 border border-slate-800 p-1 rounded-2xl backdrop-blur-md shadow-lg">
            <button
              type="button"
              onClick={() => controlsRef.current?.zoom(0.85)}
              title={tr('ବଡ଼ କରନ୍ତୁ', 'ज़ूम इन', 'Zoom In')}
              className="p-1.5 text-slate-300 hover:text-cosmic-gold cursor-pointer"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => controlsRef.current?.zoom(1.15)}
              title={tr('ଛୋଟ କରନ୍ତୁ', 'ज़ूम आउट', 'Zoom Out')}
              className="p-1.5 text-slate-300 hover:text-cosmic-gold cursor-pointer"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleReset}
              title={tr('ପୁନଃସେଟ୍', 'रीसेट', 'Reset System View')}
              className="p-1.5 text-slate-300 hover:text-cosmic-gold cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* LIVE BIG BANG SIMULATOR TRIGGER */}
          <button
            type="button"
            onClick={() => setShowBigBangLive(true)}
            className="flex-shrink-0 whitespace-nowrap px-3.5 py-1.5 rounded-2xl text-xs font-bold bg-gradient-to-r from-amber-500 to-cosmic-gold text-cosmic-950 shadow-lg shadow-amber-500/25 border border-white hover:scale-105 transition-all cursor-pointer flex items-center gap-1.5 animate-pulse"
          >
            <span>💥</span>
            <span>{tr('ବିଗ୍ ବ୍ୟାଙ୍ଗ୍ ଲାଇଭ୍', 'बिग बैंग लाइव', 'Big Bang Live')}</span>
          </button>
        </div>
      </div>

      {/* DISMISSIBLE TOOL POPUP 1: RADAR DISTANCE TOOL (Top-Left, Clean & Non-Overlapping) */}
      {activeHudTool === 'radar' && (
        <div className="absolute top-16 left-3 w-72 sm:w-80 bg-cosmic-950/95 border border-sky-500/50 p-3 rounded-2xl backdrop-blur-2xl shadow-2xl z-30 animate-in fade-in space-y-2">
          <div className="flex items-center justify-between border-b border-slate-800 pb-1.5">
            <span className="font-bold text-sky-300 flex items-center gap-1.5 text-xs">
              <Radio className="w-3.5 h-3.5 text-sky-400 animate-pulse" />
              <span>{tr('ଲାଇଭ୍ ରାଡାର୍ ଦୂରତା', 'लाइव राडार दूरी', 'Live Radar Distance')}</span>
            </span>
            <button
              type="button"
              onClick={() => setActiveHudTool('none')}
              className="p-1 text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={measureTargetA}
              onChange={(e) => setMeasureTargetA(e.target.value)}
              className="flex-1 bg-cosmic-900 border border-slate-700 rounded-lg px-2 py-1 text-slate-200 text-xs font-bold outline-none"
            >
              {RADAR_BODY_KEYS.map((key) => (
                <option key={key} value={key}>{getBodyLabel(key)}</option>
              ))}
            </select>

            <span className="text-slate-400 font-bold">↔</span>

            <select
              value={measureTargetB}
              onChange={(e) => setMeasureTargetB(e.target.value)}
              className="flex-1 bg-cosmic-900 border border-slate-700 rounded-lg px-2 py-1 text-slate-200 text-xs font-bold outline-none"
            >
              {RADAR_BODY_KEYS.map((key) => (
                <option key={key} value={key}>{getBodyLabel(key)}</option>
              ))}
            </select>
          </div>

          {liveDistanceMetric && (
            <div className="space-y-1 pt-1 border-t border-slate-800 font-mono text-[11px]">
              <div className="flex items-center justify-between">
                <span className="text-slate-400">{tr('ପ୍ରକୃତ ଦୂରତା:', 'वास्तविक दूरी:', 'Real-Time Distance:')}</span>
                <span className="text-cosmic-gold font-bold">
                  {formatNumber(liveDistanceMetric.distAU)} AU ({formatNumber(liveDistanceMetric.distMlnKm)} {tr('ନିୟୁତ କିମି', 'मिलियन किमी', 'M km')})
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">{tr('ଆଲୋକ ଗତି ସମୟ:', 'प्रकाश यात्रा समय:', 'Light / Radio Travel:')}</span>
                <span className="text-cyan-300 font-bold">
                  {formatNumber(liveDistanceMetric.lightTravelMin)} {tr('ଆଲୋକ ମିନିଟ୍', 'प्रकाश मिनट', 'Light Minutes')}
                </span>
              </div>
            </div>
          )}
        </div>
      )}

      {/* DISMISSIBLE TOOL POPUP 2: MAIN ASTEROID BELT (Top-Left, Clean) */}
      {activeHudTool === 'asteroids' && (
        <div className="absolute top-16 left-3 max-w-xs bg-cosmic-950/95 border border-amber-500/50 p-3 rounded-2xl backdrop-blur-2xl shadow-2xl z-30 animate-in fade-in space-y-1.5 text-xs">
          <div className="flex items-center justify-between border-b border-slate-800 pb-1">
            <span className="font-bold text-amber-400 flex items-center gap-1.5">
              <Crosshair className="w-3.5 h-3.5 text-amber-400" />
              <span>{tr('ମୁଖ୍ୟ ଗ୍ରହାଣୁ ବଳୟ', 'मुख्य क्षुद्रग्रह बेल्ट', 'Main Asteroid Belt')}</span>
            </span>
            <button
              type="button"
              onClick={() => setActiveHudTool('none')}
              className="p-1 text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <p className="text-slate-300 text-[11px] leading-relaxed">
            {tr(
              'ମଙ୍ଗଳ ଏବଂ ବୃହସ୍ପତି ମଧ୍ୟରେ ୩,୦୦୦+ ସକ୍ରିୟ ଗ୍ରହାଣୁ କ୍ଷେତ୍ର (ସେରେସ୍, ଭେଷ୍ଟା, ପାଲ୍ଲାସ୍) ବାସ୍ତବ କେପଲରୀୟ କକ୍ଷପଥରେ ସୂର୍ଯ୍ୟଙ୍କ ଚାରିପାଖରେ ପରିକ୍ରମଣ କରୁଛି।',
              'मंगल और बृहस्पति के बीच ३,०००+ सक्रिय क्षुद्रग्रह (सेरेस, वेस्ता, पल्लास) वास्तविक केपलरियन कक्षा में सूर्य की परिक्रमा कर रहे हैं।',
              'Over 3,000 simulated bodies representing the Main Asteroid Belt (Ceres, Vesta, Pallas) orbiting the Sun in Keplerian motion between Mars and Jupiter.'
            )}
          </p>
        </div>
      )}

      {/* DISMISSIBLE TOOL POPUP 3: 12 ZODIAC BELT (Top-Right, Clean) */}
      {activeHudTool === 'zodiac' && (
        <div className="absolute top-16 right-3 max-w-xs bg-cosmic-950/95 border border-indigo-500/50 p-3 rounded-2xl backdrop-blur-2xl shadow-2xl z-30 animate-in fade-in space-y-2 text-xs">
          <div className="flex items-center justify-between border-b border-slate-800 pb-1">
            <span className="font-bold text-indigo-300 flex items-center gap-1.5">
              <Compass className="w-3.5 h-3.5 text-indigo-400" />
              <span>{tr('୧୨ ରାଶି ବଳୟ', '१२ राशि चक्र', '12 Zodiac Belt')}</span>
            </span>
            <button
              type="button"
              onClick={() => setActiveHudTool('none')}
              className="p-1 text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-4 gap-1 text-[10px]">
            {ZODIAC_SIGNS.map((s, idx) => (
              <div key={idx} className="flex items-center gap-1 px-1.5 py-1 rounded bg-cosmic-900/80 border border-slate-800">
                <span style={{ color: s.color }}>{s.glyph}</span>
                <span className="text-slate-200">{language === 'or' ? s.or : language === 'hi' ? s.hi : s.en}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* FLOATING SUBTLE TELEMETRY CHIP (Bottom-Left, Above Dock) */}
      {showTelemetryCoords && selectedPlanet && telemetryPos[selectedPlanet] && (
        <div className="absolute bottom-20 left-3 bg-cosmic-950/80 border border-slate-800 px-3 py-1.5 rounded-xl font-mono text-[10px] text-slate-300 z-20">
          <span className="text-emerald-400 font-bold block">
            {getBodyLabel(selectedPlanet)} {tr('ସ୍ଥିତି:', 'टेलीमेट्री:', 'Telemetry:')}
          </span>
          <span>
            X: {formatNumber(telemetryPos[selectedPlanet].x)} AU • Y: {formatNumber(telemetryPos[selectedPlanet].y)} AU • Z: {formatNumber(telemetryPos[selectedPlanet].z)} AU • {formatNumber(telemetryPos[selectedPlanet].speedKmS)} km/s
          </span>
        </div>
      )}

      {/* SCIENTIST PLANETARY DOSSIER DRAWER (Docked Right, ZERO OVERLAP WITH 3D CENTER & ZERO OVERLAP WITH BOTTOM DOCK!) */}
      {(activePlanetInfo || activeNasaData) && selectedPlanet && (
        <>
          {isDrawerMinimized ? (
            /* Minimized Sleek Pill (Top-Right, Unobtrusive) */
            <div className="absolute top-16 right-3 bg-cosmic-950/95 border-2 border-cosmic-gold/50 rounded-2xl p-2 px-3.5 flex items-center gap-3 backdrop-blur-2xl shadow-2xl z-30 animate-in fade-in">
              <span className="text-xl">{PLANET_DATA[selectedPlanet].symbol}</span>
              <div>
                <span className="text-xs font-bold text-cosmic-gold block">
                  {selectedPlanet in chartData.planets
                    ? tGraha(selectedPlanet as PlanetName)
                    : tr(PLANET_DATA[selectedPlanet].or, PLANET_DATA[selectedPlanet].hi, PLANET_DATA[selectedPlanet].en)}
                </span>
                <span className="text-[10px] font-mono text-slate-400">
                  {PLANET_DATA[selectedPlanet].en}{activePlanetInfo ? ` • H${formatNumber(activePlanetInfo.house)}` : ''}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setIsDrawerMinimized(false)}
                className="px-2.5 py-1 bg-gradient-to-r from-cosmic-gold to-amber-500 text-cosmic-950 text-[10px] font-bold rounded-lg transition-all cursor-pointer flex items-center gap-1 shadow-md hover:scale-105"
                title={tr('ବିସ୍ତୃତ ତଥ୍ୟ ଦେଖନ୍ତୁ', 'विस्तृत डोजियर खोलें', 'Expand Scientific Dossier')}
              >
                <Maximize2 className="w-3 h-3" />
                <span>{tr('ବିସ୍ତାର', 'विस्तार', 'Dossier')}</span>
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="p-1 text-slate-400 hover:text-white cursor-pointer"
                title={tr('ବନ୍ଦ କରନ୍ତୁ', 'बंद करें', 'Close Inspector')}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            /* Full Scientific Dossier (Stops before dock on desktop; floats above dock on mobile) */
            <div className="absolute top-16 right-3 bottom-3 lg:bottom-3 max-lg:bottom-[76px] w-80 sm:w-96 bg-cosmic-950/95 border-2 border-cosmic-gold/50 rounded-3xl p-4 sm:p-5 text-xs backdrop-blur-2xl shadow-2xl z-30 overflow-y-auto space-y-4 animate-in slide-in-from-right no-scrollbar">
              {/* Header with Name, Symbol & Close */}
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2.5">
                  <span className="text-2xl">{PLANET_DATA[selectedPlanet].symbol}</span>
                  <div>
                    <h4 className="text-base font-bold text-cosmic-gold font-serif">
                      {selectedPlanet in chartData.planets
                        ? tGraha(selectedPlanet as PlanetName)
                        : tr(PLANET_DATA[selectedPlanet].or, PLANET_DATA[selectedPlanet].hi, PLANET_DATA[selectedPlanet].en)}
                    </h4>
                    <span className="text-[10px] font-mono text-slate-400">
                      {PLANET_DATA[selectedPlanet].en}
                      {activePlanetInfo ? ` • ${tr('ଭାବ', 'भाव', 'House')} ${formatNumber(activePlanetInfo.house)}` : ' • NASA JPL J2000'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  {activePlanetInfo && (
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      activePlanetInfo.dignity === 'Exalted' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' :
                      activePlanetInfo.dignity === 'Own' ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/40' :
                      activePlanetInfo.dignity === 'Debilitated' ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40' :
                      'bg-slate-800 text-slate-300'
                    }`}>
                      {activePlanetInfo.dignity}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => setIsDrawerMinimized(true)}
                    className="p-1 text-slate-400 hover:text-cosmic-gold cursor-pointer"
                    title={tr('ଛୋଟ କରନ୍ତୁ', 'छोटा करें', 'Minimize Panel')}
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={handleReset}
                    className="p-1 text-slate-400 hover:text-white cursor-pointer"
                    title={tr('ବନ୍ଦ କରନ୍ତୁ', 'बंद करें', 'Close Inspector')}
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Action Control: Macro Surface Zoom / Reset Orbit */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleMacroToggle}
                  className={`flex-1 py-2 px-3 rounded-xl font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 border text-xs ${
                    isMacroZoomActive
                      ? 'bg-emerald-600 text-white border-emerald-300 shadow-lg shadow-emerald-500/20'
                      : 'bg-gradient-to-r from-amber-500 to-cosmic-gold text-cosmic-950 border-white'
                  }`}
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                  <span>
                    {isMacroZoomActive
                      ? tr('🪐 କକ୍ଷପଥ ଦୃଶ୍ୟ', '🪐 कक्षा दृश्य', 'Orbit View')
                      : tr('🔍 ୧୦୦% ନିକଟ ଦର୍ଶନ', '🔍 १००% सतह ज़ूम', 'Macro Surface Zoom (100%)')}
                  </span>
                </button>
              </div>

              {/* NASA JPL Scientific Telemetry Grid */}
              {activeNasaData && (
                <div className="space-y-2">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-cyan-400 block font-mono">
                    {tr('NASA JPL ଭୌତିକ ଓ କକ୍ଷୀୟ ସ୍ଥିରାଙ୍କ:', 'NASA JPL भौतिक एवं कक्षीय स्थिरांक:', 'NASA JPL Physical & Orbital Constants:')}
                  </span>
                  <div className="grid grid-cols-2 gap-2 bg-cosmic-900/80 p-3 rounded-xl border border-slate-800 text-[11px] font-mono">
                    <div>
                      <span className="text-slate-400 block text-[9px]">{tr('ବସ୍ତୁତ୍ୱ:', 'द्रव्यमान:', 'Mass:')}</span>
                      <span className="text-slate-100 font-bold">{activeNasaData.massKg}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[9px]">{tr('ମାଧ୍ୟାକର୍ଷଣ:', 'गुरुत्वाकर्षण:', 'Surface Gravity:')}</span>
                      <span className="text-amber-300 font-bold">{formatNumber(activeNasaData.surfaceGravityMs2)} m/s²</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[9px]">{tr('ପଳାୟନ ବେଗ:', 'पलायन वेग:', 'Escape Velocity:')}</span>
                      <span className="text-cyan-300 font-bold">{formatNumber(activeNasaData.escapeVelocityKmS)} km/s</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[9px]">{tr('କକ୍ଷୀୟ ବେଗ:', 'कक्षीय वेग:', 'Orbital Velocity:')}</span>
                      <span className="text-emerald-400 font-bold">{formatNumber(activeNasaData.orbitalSpeedKmS)} km/s</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[9px]">{tr('ବିଷୁବୀୟ ବ୍ୟାସାର୍ଦ୍ଧ:', 'भूमध्यरेखीय त्रिज्या:', 'Equatorial Radius:')}</span>
                      <span className="text-slate-200 font-bold">{formatNumber(activeNasaData.equatorialRadiusKm.toLocaleString())} km</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[9px]">{tr('ହାରାହାରି ତାପମାତ୍ରା:', 'औसत तापमान:', 'Mean Temperature:')}</span>
                      <span className="text-rose-300 font-bold">{formatNumber(activeNasaData.meanTempC)}°C</span>
                    </div>
                  </div>

                  {/* Atmospheric Composition */}
                  <div className="bg-cosmic-900/60 p-2.5 rounded-xl border border-slate-800 space-y-1">
                    <span className="text-[10px] text-slate-400 block font-mono">
                      {tr('ବାୟୁମଣ୍ଡଳ ରସାୟନ:', 'वायुमंडलीय संरचना:', 'Atmospheric Chemistry:')}
                    </span>
                    <p className="text-[11px] text-slate-200 leading-normal font-sans">
                      {activeNasaData.atmosphereComposition}
                    </p>
                  </div>

                  {/* Space Missions */}
                  <div className="bg-cosmic-900/60 p-2.5 rounded-xl border border-slate-800 space-y-1">
                    <span className="text-[10px] text-emerald-400 block font-mono">
                      {tr('ମହାକାଶ ଅଭିଯାନ:', 'अंतरिक्ष मिशन:', 'Space Exploration Missions:')}
                    </span>
                    <p className="text-[11px] text-slate-300 leading-normal font-sans">
                      {activeNasaData.isroNasaMissions}
                    </p>
                  </div>
                </div>
              )}

              {/* Vedic Astrological Positions */}
              {activePlanetInfo && (
                <div className="space-y-1.5 bg-cosmic-900/70 p-3 rounded-xl border border-slate-800 text-[11px]">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-cosmic-gold block font-mono mb-1">
                    {tr('ବୈଦିକ କୁଣ୍ଡଳୀ ସ୍ଥିତି:', 'वैदिक कुंडली स्थिति:', 'Vedic Kundali Ephemeris:')}
                  </span>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">{tr('ରାଶି:', 'राशि:', 'Rashi (Sign):')}</span>
                    <span className="font-bold text-slate-100">{tRashi(activePlanetInfo.sign)} ({formatNumber(activePlanetInfo.degreeInSign.toFixed(2))}°)</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">{tr('ଭାବ:', 'भाव:', 'Bhava (House):')}</span>
                    <span className="font-bold text-cosmic-gold">{formatNumber(activePlanetInfo.house)} {tr('ଭାବ', 'भाव', 'House')}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">{tr('ନକ୍ଷତ୍ର:', 'नक्षत्र:', 'Nakshatra:')}</span>
                    <span className="font-bold text-emerald-400">{activePlanetInfo.nakshatra} ({tr('ପାଦ', 'चरण', 'Pada')} {formatNumber(activePlanetInfo.pada)})</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">{tr('ନିରୟନ ଦ୍ରାଘିମା:', 'निरयण देशांतर:', 'Sidereal Longitude:')}</span>
                    <span className="font-mono text-slate-300">{formatNumber(activePlanetInfo.longitude.toFixed(3))}°</span>
                  </div>
                  {activePlanetInfo.isCombust && (
                    <div className="flex items-center gap-1.5 text-rose-400 font-bold text-[10px] bg-rose-950/60 p-2 rounded-xl border border-rose-500/30 mt-2">
                      <Flame className="w-4 h-4" />
                      <span>{tr('ଅସ୍ତଙ୍ଗତ (ସୂର୍ଯ୍ୟ ସହିତ ଅସ୍ତ)', 'अस्तंगत (सूर्य के साथ अस्त)', 'Astangata (Combust with Sun)')}</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </>
      )}

      {/* FULL-SCREEN IMMERSIVE LIVE BIG BANG SIMULATOR OVERLAY */}
      {showBigBangLive && (
        <div className="absolute inset-0 z-50 bg-black/95 p-3 sm:p-5 overflow-y-auto backdrop-blur-3xl animate-in zoom-in-95 duration-200">
          <SafeErrorBoundary
            fallbackTitle={tr('ବିଗ୍ ବ୍ୟାଙ୍ଗ୍ 3D ଲାବ୍', 'बिग बैंग 3D लैब', 'Big Bang 3D Lab')}
            onReset={() => setShowBigBangLive(false)}
          >
            <LiveBigBangSimulator onClose={() => setShowBigBangLive(false)} />
          </SafeErrorBoundary>
        </div>
      )}

      {/* Bottom Planet Selection Dock (With Interactive Left/Right Scroll Buttons & Mouse Wheel Scroll) */}
      <div className={`absolute bottom-2.5 left-3 transition-all duration-300 z-20 ${
        (activePlanetInfo || activeNasaData) && !isDrawerMinimized
          ? 'right-3 lg:right-[410px]'
          : 'right-3'
      }`}>
        <div className="relative flex items-center bg-cosmic-950/95 backdrop-blur-2xl border-2 border-cosmic-gold/40 rounded-2xl shadow-2xl p-1 sm:p-1.5 gap-1 group/dock">
          {/* Scroll Left Button */}
          <button
            type="button"
            onClick={() => handleScrollDock('left')}
            disabled={!canScrollDockLeft}
            className={`flex-shrink-0 p-1.5 sm:p-2 rounded-xl transition-all border flex items-center justify-center ${
              canScrollDockLeft
                ? 'bg-cosmic-900/90 text-cosmic-gold border-cosmic-gold/50 hover:bg-cosmic-gold hover:text-cosmic-950 cursor-pointer shadow-md hover:scale-105 active:scale-95'
                : 'opacity-25 text-slate-600 border-transparent cursor-not-allowed pointer-events-none'
            }`}
            title={tr('ବାମକୁ ସ୍କ୍ରଲ୍', 'बाएँ स्क्रॉल', 'Scroll Left')}
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          {/* Scrollable Planets Track with Visible Custom Cosmic Scrollbar */}
          <div
            ref={dockScrollRef}
            onScroll={updateDockScrollStatus}
            onWheel={(e) => {
              if (e.deltaY !== 0 && dockScrollRef.current) {
                e.stopPropagation();
                dockScrollRef.current.scrollLeft += e.deltaY;
                updateDockScrollStatus();
              }
            }}
            onMouseDown={handleDockMouseDown}
            onMouseMove={handleDockMouseMove}
            onMouseUp={handleDockMouseUp}
            onMouseLeave={handleDockMouseUp}
            className="flex-1 flex items-center gap-1.5 sm:gap-2 px-2 py-1 overflow-x-auto select-none flex-nowrap scroll-smooth cursor-grab active:cursor-grabbing pb-2"
            style={{
              scrollbarWidth: 'thin',
              scrollbarColor: '#eab308 rgba(15, 23, 42, 0.6)'
            }}
          >
            {Object.values(chartData.planets).map((p) => {
              const isSelected = selectedPlanet === p.planet;
              const cfg = PLANET_DATA[p.planet];
              return (
                <button
                  key={p.planet}
                  data-planet={p.planet}
                  type="button"
                  onClick={() => handlePlanetSelect(p.planet)}
                  className={`flex-shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer border ${
                    isSelected
                      ? 'bg-gradient-to-r from-cosmic-gold to-yellow-400 text-cosmic-950 font-bold border-white shadow-lg shadow-cosmic-gold/30 scale-105 ring-2 ring-amber-300'
                      : 'bg-cosmic-900/80 text-slate-200 border-slate-800 hover:border-cosmic-gold/60 hover:text-cosmic-gold hover:bg-cosmic-900'
                  }`}
                >
                  <span className="text-sm">{cfg.symbol}</span>
                  <span>{tGraha(p.planet)}</span>
                  <span className="text-[10px] font-mono text-cosmic-saffron font-bold">
                    {formatNumber(p.degreeInSign.toFixed(1))}°
                  </span>
                  <span className="text-[9px] font-mono opacity-80 px-1 py-0.5 rounded bg-black/40">
                    H{formatNumber(p.house)}
                  </span>
                </button>
              );
            })}
            {(['Prithvi', 'Aruna', 'Varuna'] as CelestialBodyKey[]).map((bodyKey) => {
              const isSelected = selectedPlanet === bodyKey;
              const cfg = PLANET_DATA[bodyKey];
              return (
                <button
                  key={bodyKey}
                  data-planet={bodyKey}
                  type="button"
                  onClick={() => handlePlanetSelect(bodyKey)}
                  className={`flex-shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer border ${
                    isSelected
                      ? 'bg-gradient-to-r from-cyan-400 to-sky-500 text-cosmic-950 font-bold border-white shadow-lg shadow-cyan-500/30 scale-105 ring-2 ring-cyan-300'
                      : 'bg-cosmic-900/80 text-slate-300 border-slate-800 hover:border-cyan-400/60 hover:text-cyan-300 hover:bg-cosmic-900'
                  }`}
                >
                  <span className="text-sm">{cfg.symbol}</span>
                  <span>{tr(cfg.or, cfg.hi, cfg.en)}</span>
                </button>
              );
            })}
          </div>

          {/* Scroll Right Button */}
          <button
            type="button"
            onClick={() => handleScrollDock('right')}
            disabled={!canScrollDockRight}
            className={`flex-shrink-0 p-1.5 sm:p-2 rounded-xl transition-all border flex items-center justify-center ${
              canScrollDockRight
                ? 'bg-cosmic-900/90 text-cosmic-gold border-cosmic-gold/50 hover:bg-cosmic-gold hover:text-cosmic-950 cursor-pointer shadow-md hover:scale-105 active:scale-95'
                : 'opacity-25 text-slate-600 border-transparent cursor-not-allowed pointer-events-none'
            }`}
            title={tr('ଡାହାଣକୁ ସ୍କ୍ରଲ୍', 'दाएँ स्क्रॉल', 'Scroll Right')}
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};