import { getSafePixelRatio } from '../../core/ui/appearance';
// ============================================================================
//  MOON ORB 3D — Photorealistic NASA-Textured 3D Lunar Observatory
//  • Zero main-thread lag: loads pre-baked NASA LRO albedo/relief texture asynchronously
//  • Offscreen & hidden-tab WebGL pausing via observeCanvasVisibility
//  • Continuous 3D axial rotation (6.68° lunar obliquity) + 100% Live-Time Accuracy
// ============================================================================
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import * as THREE from 'three';
import { Moon, Compass, Sparkles, Eye, X, Orbit, Sun, Pause, Play, Clock } from 'lucide-react';
import { DayPanjika } from '../../types/panjika';
import { useI18n } from '../../localization/i18n';
import { useBackToClose } from '../../core/ui/useBackToClose';
import { MoonPhaseDisc } from './SunMoonPicture';
import { calculatePlanetaryPositions, normalizeDegrees } from '../../core/astronomy/ephemeris';
import { calculatePanjika } from '../../core/panjika/panjika_engine';
import {
  formatIstClock,
  getIstCivilDateParts,
  getIstClockMinutes,
  istInstantFromMinutes,
} from '../../core/astronomy/istTime';
import { observeCanvasVisibility, useVisibilitySafeInterval } from '../../core/perf/useFrameThrottle';

const MOON_TEXTURE_BASE =
  ((import.meta as unknown as { env?: { BASE_URL?: string } }).env?.BASE_URL || '/');

interface Props {
  panjika: DayPanjika;
  selectedDate?: string;
  latitude?: number;
  longitude?: number;
  syncedLivePanjika?: DayPanjika;
  syncedLiveNow?: Date;
}

function getPhaseNomenclature(
  tithiNumber: number,
  isShukla: boolean,
  L: (or: string, hi: string, en: string) => string
) {
  if (tithiNumber === 30) return L('ଅମାବାସ୍ୟା (ନବଚନ୍ଦ୍ର)', 'अमावस्या (नवचंद्र)', 'Amavasya · New Moon');
  if (tithiNumber === 15) return L('ପୂର୍ଣ୍ଣିମା (ପୂର୍ଣ୍ଣଚନ୍ଦ୍ର)', 'पूर्णिमा (पूर्णचंद्र)', 'Purnima · Full Moon');
  if (tithiNumber === 1) return L('ଶୁକ୍ଳ ପ୍ରତିପଦା (ନବଚନ୍ଦ୍ର କଳା)', 'शुक्ल प्रतिपदा (नवचंद्र कला)', 'Shukla Pratipada · New Crescent');
  if (tithiNumber === 2) return L('ଶୁକ୍ଳ ଦ୍ୱିତୀୟା (ଚନ୍ଦ୍ର ଦର୍ଶନ)', 'शुक्ल द्वितीया (चंद्र दर्शन)', 'Shukla Dwitiya · Young Crescent');
  if (isShukla && tithiNumber >= 3 && tithiNumber <= 6) return L('ବର୍ଦ୍ଧିଷ୍ଣୁ ବାଳଚନ୍ଦ୍ର (ଶୁକ୍ଳ)', 'वर्धिष्णु बालचंद्र (शुक्ल)', 'Waxing Crescent');
  if (tithiNumber === 7) return L('ଶୁକ୍ଳ ସପ୍ତମୀ (ଅର୍ଦ୍ଧୋନ୍ମୁଖ ଚନ୍ଦ୍ର)', 'शुक्ल सप्तमी (अर्धोन्मुख चंद्र)', 'Shukla Saptami · Near First Quarter');
  if (tithiNumber === 8) return L('ଶୁକ୍ଳ ଅଷ୍ଟମୀ (ଅର୍ଦ୍ଧଚନ୍ଦ୍ର)', 'शुक्ल अष्टमी (अर्धचंद्र)', 'First Quarter · Half Moon');
  if (isShukla && tithiNumber >= 9 && tithiNumber <= 14) return L('ବର୍ଦ୍ଧିଷ୍ଣୁ ପୂର୍ଣ୍ଣୋନ୍ମୁଖ ଚନ୍ଦ୍ର', 'वर्धिष्णु पूर्णोन्मुख चंद्र', 'Waxing Gibbous');
  if (!isShukla && tithiNumber >= 16 && tithiNumber <= 21) return L('କ୍ଷୟିଷ୍ଣୁ ଚନ୍ଦ୍ର (କୃଷ୍ଣ ପକ୍ଷ)', 'क्षयिष्णु चंद्र (कृष्ण पक्ष)', 'Waning Gibbous');
  if (tithiNumber === 22) return L('କୃଷ୍ଣ ସପ୍ତମୀ (ଅର୍ଦ୍ଧୋନ୍ମୁଖ କ୍ଷୟ)', 'कृष्ण सप्तमी (अर्धोन्मुख क्षय)', 'Krishna Saptami · Near Third Quarter');
  if (tithiNumber === 23) return L('କୃଷ୍ଣ ଅଷ୍ଟମୀ (ଅର୍ଦ୍ଧଚନ୍ଦ୍ର)', 'कृष्ण अष्टमी (अर्धचंद्र)', 'Third Quarter · Half Moon');
  return L('କ୍ଷୟିଷ୍ଣୁ ଶେଷ ଚନ୍ଦ୍ରକଳା', 'क्षयिष्णु शेष चंद्रकला', 'Waning Crescent');
}

export const MoonOrb3D: React.FC<Props> = ({
  panjika,
  selectedDate,
  latitude = 19.8135,
  longitude = 85.8312,
  syncedLivePanjika,
  syncedLiveNow,
}) => {
  const { language, formatNumber, formatTime, tNakshatra, tTithiFromKey } = useI18n();
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [open, setOpen] = useState(false);
  /** This phone cannot draw 3D (no WebGL): a flat Moon with the same phase takes the place. */
  const [glFailed, setGlFailed] = useState(false);
  useBackToClose(open, 'djMoonDetail', () => setOpen(false));
  const [autoRotate, setAutoRotate] = useState(true);
  const autoRotateRef = useRef(true);
  autoRotateRef.current = autoRotate;

  // Real-time visibility-safe clock ticker (pauses when tab is hidden, viewing non-today dates, or synced from parent)
  const [liveNow, setLiveNow] = useState<Date>(() => new Date());
  useEffect(() => {
    setLiveNow(new Date());
  }, [selectedDate, panjika.date, syncedLivePanjika]);
  const effectiveNow = syncedLivePanjika && syncedLiveNow ? syncedLiveNow : liveNow;
  const isViewingToday = useMemo(() => {
    const targetDateStr = selectedDate || panjika.date;
    const istToday = getIstCivilDateParts(effectiveNow);
    const todayIso = `${istToday.year}-${String(istToday.month + 1).padStart(2, '0')}-${String(istToday.day).padStart(2, '0')}`;
    return !targetDateStr || targetDateStr === todayIso;
  }, [effectiveNow, selectedDate, panjika.date]);

  useVisibilitySafeInterval(() => setLiveNow(new Date()), isViewingToday && !syncedLivePanjika ? 30000 : null);

  const liveLunarState = useMemo(() => {
    const targetDateStr = selectedDate || panjika.date;
    const isToday = isViewingToday;

    let evalInstant = effectiveNow;
    if (!isToday && targetDateStr) {
      const [y, m, d] = targetDateStr.split('-').map(Number);
      if (y && m && d) {
        // Anchor historical/future dates to local Sunrise (not today's live wall clock!)
        const srMatch = panjika.sunrise.match(/(\d+):(\d+)\s*(AM|PM)/i);
        let srMin = 360;
        if (srMatch) {
          let h = parseInt(srMatch[1], 10) % 12;
          if (srMatch[3].toUpperCase() === 'PM') h += 12;
          srMin = h * 60 + parseInt(srMatch[2], 10);
        }
        evalInstant = istInstantFromMinutes({ year: y, month: m - 1, day: d }, srMin);
      }
    }

    const planets = calculatePlanetaryPositions(evalInstant);
    const livePanjika = isToday ? (syncedLivePanjika || calculatePanjika(evalInstant, latitude, longitude)) : panjika;
    const elongationDeg = normalizeDegrees(planets.moon - planets.sun);
    const elongationRad = (elongationDeg * Math.PI) / 180;
    const illum = Math.max(0, Math.min(1, (1 - Math.cos(elongationRad)) / 2));
    const tithiExact = elongationDeg / 12;
    const tithiNumber = Math.floor(tithiExact) + 1;
    const tithiProgressPct = Math.round((tithiExact - Math.floor(tithiExact)) * 100);
    const isShukla = tithiNumber <= 15;
    const lunarAgeDays = (elongationDeg / 360) * 29.530588853;
    const istTimeStr = formatIstClock(evalInstant);

    const rawPct = illum * 100;
    const illumDisplayStr =
      rawPct > 0.05 && rawPct < 10
        ? rawPct.toFixed(1)
        : String(Math.round(rawPct));

    return {
      isToday,
      evalInstant,
      istTimeStr,
      livePanjika,
      elongationDeg,
      elongationRad,
      illum,
      illumDisplayStr,
      tithiNumber,
      tithiProgressPct,
      isShukla,
      lunarAgeDays,
      moonSiderealLon: planets.moon,
    };
  }, [effectiveNow, syncedLivePanjika, isViewingToday, selectedDate, panjika, latitude, longitude]);

  const L = (or: string, hi: string, en: string) =>
    language === 'or' ? or : language === 'hi' ? hi : en;

  const phaseName = getPhaseNomenclature(
    liveLunarState.tithiNumber,
    liveLunarState.isShukla,
    L
  );
  const liveTithiTranslated = tTithiFromKey(liveLunarState.livePanjika.tithi.nameKey);
  const liveNakshatraTranslated = tNakshatra(liveLunarState.livePanjika.nakshatra.nameKey);

  const dragRef = useRef<{ active: boolean; lastX: number; lastY: number }>({
    active: false,
    lastX: 0,
    lastY: 0,
  });
  const rotRef = useRef<{ x: number; y: number }>({ x: 0.05, y: 0 });
  const liveLightRef = useRef({
    illum: liveLunarState.illum,
    isShukla: liveLunarState.isShukla,
    tithiNumber: liveLunarState.tithiNumber,
  });
  liveLightRef.current = {
    illum: liveLunarState.illum,
    isShukla: liveLunarState.isShukla,
    tithiNumber: liveLunarState.tithiNumber,
  };

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const width = mount.clientWidth || 280;
    const height = mount.clientHeight || 220;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 100);
    camera.position.set(0, 0.04, 3.35);
    camera.lookAt(0, 0, 0);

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

    // Load real NASA photorealistic lunar texture asynchronously (ZERO CPU freeze on mount!)
    const loader = new THREE.TextureLoader();
    const moonUrl = `${MOON_TEXTURE_BASE}textures/moon_1024.jpg`;
    const albedoTex = loader.load(moonUrl);
    albedoTex.colorSpace = THREE.SRGBColorSpace;
    albedoTex.anisotropy = 4;

    const bumpTex = loader.load(moonUrl);
    bumpTex.anisotropy = 4;

    // Master Moon Axial Group (tilted at 6.68° true lunar axial obliquity)
    const moonAxisGroup = new THREE.Group();
    moonAxisGroup.rotation.z = (6.68 * Math.PI) / 180;
    scene.add(moonAxisGroup);

    // 1. Photorealistic 3D Lunar Sphere (High-Roughness Regolith, Zero Blue Tint)
    const geom = new THREE.SphereGeometry(1.0, 56, 56);
    const mat = new THREE.MeshStandardMaterial({
      map: albedoTex,
      bumpMap: bumpTex,
      bumpScale: 0.032,
      roughness: 0.94,
      metalness: 0.02,
      emissive: new THREE.Color(0x262523),
      emissiveMap: albedoTex,
      emissiveIntensity: 0.12, // the dark side stays faintly visible (earthshine)
    });
    const sphere = new THREE.Mesh(geom, mat);
    moonAxisGroup.add(sphere);

    // 2. Subtle Warm-Silver Lunar Limb Atmospheric Halo (BackSide only)
    const glowGeom = new THREE.SphereGeometry(1.038, 36, 36);
    const glowMat = new THREE.MeshBasicMaterial({
      color: 0xfef3c7,
      transparent: true,
      opacity: 0.11,
      side: THREE.BackSide,
    });
    const glowMesh = new THREE.Mesh(glowGeom, glowMat);
    moonAxisGroup.add(glowMesh);

    // 3. True Astronomical Solar Phase Lighting + Neutral Ash-Silver Earthshine
    const sunLight = new THREE.DirectionalLight(0xfffaf0, 3.8);
    scene.add(sunLight);

    // Neutral warm-grey Earthshine light (NO artificial blue color!)
    const earthshineLight = new THREE.DirectionalLight(0xd6d3d1, 0.1);
    scene.add(earthshineLight);

    // Soft rim light to trace the 3D spherical silhouette
    const rimBackLight = new THREE.DirectionalLight(0xfde68a, 0.2);
    rimBackLight.position.set(0, 1.8, -3.5);
    scene.add(rimBackLight);

    const hemiLight = new THREE.HemisphereLight(0xe7e5e4, 0x1c1917, 0.05);
    scene.add(hemiLight);

    let lastLightKey = '';
    const updateLunarLighting = () => {
      const { illum, isShukla, tithiNumber } = liveLightRef.current;
      const key = `${illum.toFixed(4)}|${isShukla}|${tithiNumber}`;
      if (key === lastLightKey) return;
      lastLightKey = key;

      const rawPhaseAngle = Math.acos(1 - 2 * Math.max(0, Math.min(1, illum)));
      // Ensure young crescents (Pratipada / Dwitiya) cast a crisp, realistic sunlit crescent rim
      const minCrescentAngle = tithiNumber === 30 ? 0.28 : 0.54;
      const visualAngle = Math.max(rawPhaseAngle, minCrescentAngle);
      const waxingSign = isShukla ? 1 : -1;

      const sunX = Math.sin(visualAngle) * waxingSign * 6.0;
      const sunZ = -Math.cos(visualAngle) * 6.0;
      sunLight.position.set(sunX, 0.25, sunZ);

      // Neutral Earthshine from opposite side
      earthshineLight.position.set(-waxingSign * 3.5, 0.8, 4.5);
      // faint, so the lit part on screen matches the percentage below it
      earthshineLight.intensity = 0.06 + (1 - illum) * 0.1;
    };
    updateLunarLighting();

    let frameId = 0;
    let isCanvasVisible = true;
    let lastTime = performance.now();

    const animate = (now: number) => {
      if (!isCanvasVisible) {
        frameId = 0;
        return;
      }
      if (!dragRef.current.active && now - lastTime < 28) {
        frameId = requestAnimationFrame(animate);
        return;
      }
      const delta = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;

      if (!dragRef.current.active && autoRotateRef.current) {
        rotRef.current.y += delta * 0.42; // Smooth continuous 3D axial spin
      }

      sphere.rotation.y = rotRef.current.y;
      sphere.rotation.x = rotRef.current.x;

      updateLunarLighting();
      renderer.render(scene, camera);
      frameId = requestAnimationFrame(animate);
    };

    const stopVisObserver = observeCanvasVisibility(mount, (visible) => {
      isCanvasVisible = visible;
      if (visible && frameId === 0) {
        lastTime = performance.now();
        frameId = requestAnimationFrame(animate);
      } else if (!visible && frameId !== 0) {
        cancelAnimationFrame(frameId);
        frameId = 0;
      }
    });

    const handleResize = () => {
      if (!mount) return;
      const w = mount.clientWidth || 280;
      const h = mount.clientHeight || 220;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      stopVisObserver();
      window.removeEventListener('resize', handleResize);
      if (frameId !== 0) cancelAnimationFrame(frameId);
      geom.dispose();
      mat.dispose();
      glowGeom.dispose();
      glowMat.dispose();
      albedoTex.dispose();
      bumpTex.dispose();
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
    rotRef.current.y += dx * 0.012;
    rotRef.current.x = Math.max(-0.8, Math.min(0.8, rotRef.current.x + dy * 0.01));
  };
  const onPointerUp = () => {
    dragRef.current.active = false;
  };

  return (
    <div
      data-testid="moon-orb-card"
      className="dj-gloss relative overflow-hidden rounded-3xl border border-dj-line bg-dj-surface text-dj-text p-4 sm:p-5 flex flex-col justify-between"
    >
      {/* Top Header Bar: Pure Odia/Hindi/English Title + Live/Sunrise Clock + Moonrise */}
      <div className="flex flex-wrap items-center justify-between gap-x-1.5 gap-y-1.5 text-xs relative z-10">
        <h3 className="flex items-center gap-1.5 min-w-0 text-base font-semibold text-dj-text">
          <Moon className="h-4 w-4 text-dj-accent shrink-0" aria-hidden="true" />
          <span>
            {liveLunarState.isToday
              ? L('ପ୍ରତ୍ୟକ୍ଷ ଚନ୍ଦ୍ର ଦର୍ଶନ (3D)', 'प्रत्यक्ष चंद्र दर्शन (3D)', 'Live 3D Moon')
              : L('ଚନ୍ଦ୍ର ଦର୍ଶନ (ସୂର୍ଯ୍ୟୋଦୟ)', 'चंद्र दर्शन (सूर्योदय)', '3D Moon (at sunrise)')}
          </span>
        </h3>
        <div className="flex flex-wrap items-center gap-1.5">
          {liveLunarState.isToday ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-dj-good/40 bg-dj-good/10 px-2 py-0.5 text-xs font-semibold text-dj-good tabular-nums">
              <span className="h-1.5 w-1.5 rounded-full bg-dj-good animate-ping" aria-hidden="true" />
              <span>{formatTime(liveLunarState.istTimeStr)}</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full border border-dj-info/35 bg-dj-info/10 px-2 py-0.5 text-xs font-semibold text-dj-info">
              <span>{L('ସୂର୍ଯ୍ୟୋଦୟ', 'सूर्योदय', 'Sunrise')} {formatTime(liveLunarState.istTimeStr)}</span>
            </span>
          )}
          <span className="rounded-full border border-dj-line bg-dj-surface-2 px-2 py-0.5 text-xs font-semibold text-dj-text">
            {liveLunarState.livePanjika.noMoonrise
              ? `${L('ଚନ୍ଦ୍ରୋଦୟ ନାହିଁ', 'चंद्रोदय नहीं', 'No Rise')} (${formatTime(liveLunarState.livePanjika.moonrise)}${L(' +୧ଦ', ' +१दि', ' +1d')})`
              : `${L('ଚନ୍ଦ୍ରୋଦୟ', 'चंद्रोदय', 'Rise')} ${formatTime(liveLunarState.livePanjika.moonrise)}${
                  liveLunarState.livePanjika.moonriseNextDay ? L(' (+୧ଦ)', ' (+१दि)', ' (+1d)') : ''
                }`}
          </span>
        </div>
      </div>

      {/* Photorealistic 3D Lunar Observatory Stage */}
      <div className="relative mt-2 flex items-center justify-center rounded-2xl border border-white/10 bg-[#04060f] overflow-hidden shadow-inner">
        {/* Deep-space starfield */}
        <div
          className="pointer-events-none absolute inset-0 opacity-80"
          style={{
            backgroundImage:
              'radial-gradient(1.2px 1.2px at 14% 22%, #fff, transparent), radial-gradient(1px 1px at 82% 18%, #fde68a, transparent), radial-gradient(1.2px 1.2px at 24% 78%, #e2e8f0, transparent), radial-gradient(1px 1px at 76% 74%, #fff, transparent), radial-gradient(1px 1px at 52% 12%, #fef3c7, transparent), radial-gradient(1px 1px at 88% 52%, #f1f5f9, transparent)',
          }}
        />

        {/* Top-right Pause/Resume Spin Control (nothing spins on the flat Moon) */}
        {!glFailed && <button
          type="button"
          onClick={() => setAutoRotate((v) => !v)}
          title={autoRotate ? L('ଘୂର୍ଣ୍ଣନ ରୋକନ୍ତୁ', 'घूर्णन रोकें', 'Pause Rotation') : L('ଘୂର୍ଣ୍ଣନ ଆରମ୍ଭ କରନ୍ତୁ', 'घूर्णन शुरू करें', 'Resume Rotation')}
          className="absolute top-2 right-2 z-20 flex min-h-[2.75rem] items-center gap-1.5 rounded-full border border-amber-400/35 bg-[#060918]/92 px-3.5 text-xs font-bold text-amber-200 hover:bg-amber-500/20 transition cursor-pointer"
        >
          {autoRotate ? <Pause className="h-3.5 w-3.5" aria-hidden="true" /> : <Play className="h-3.5 w-3.5" aria-hidden="true" />}
          <span>{autoRotate ? L('ଘୂର୍ଣ୍ଣନ', 'घूर्णन', 'Spin') : L('ସ୍ଥିର', 'स्थिर', 'Paused')}</span>
        </button>}

        {/* Three.js WebGL Mount */}
        <div
          ref={mountRef}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          title={L('ଚନ୍ଦ୍ର ଗୋଲକ ଘୂରାଇବା ପାଇଁ ଡ୍ରାଗ୍ କରନ୍ତୁ', 'चंद्र गोलक घुमाने के लिए ड्रैग करें', 'Drag to rotate Moon')}
          className="relative z-10 h-[240px] sm:h-[280px] w-full cursor-grab active:cursor-grabbing touch-none"
        />

        {glFailed && (
          <div data-testid="moon-flat" className="pointer-events-none absolute inset-0 z-10 p-8">
            <MoonPhaseDisc
              large
              illum={liveLunarState.illum}
              waxing={liveLunarState.isShukla}
              ariaLabel={L('ଆଜିର ଚନ୍ଦ୍ର କଳା', 'चंद्रमा की आज की कला', "The Moon's phase now")}
            />
          </div>
        )}

        {/* Bottom Overlay inside 3D Viewport: Live Active Tithi & Phase Name */}
        <div className="pointer-events-none absolute inset-x-2.5 bottom-2 z-20 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/45 bg-[#060918]/94 px-2.5 py-1 text-[0.6875rem] font-bold text-amber-200 shadow-lg truncate">
            <Sparkles className="h-3 w-3 text-amber-300 shrink-0" />
            <span className="truncate">{phaseName}</span>
          </span>
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="pointer-events-auto inline-flex min-h-[2.75rem] items-center gap-1.5 rounded-full border border-cyan-300/45 bg-[#060918]/94 px-3.5 text-xs font-bold text-cyan-200 hover:bg-cyan-500/20 transition cursor-pointer shrink-0"
          >
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            {L('ପୂରା ବିବରଣୀ', 'पूरा विवरण', 'Details')}
          </button>
        </div>
      </div>

      {/* Live Astronomical Telemetry Bar */}
      <div className="mt-3 space-y-2.5 relative z-10">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-x-2 text-sm mb-1">
            <span className="font-semibold text-dj-text">
              {liveTithiTranslated}
            </span>
            <span className="font-semibold text-dj-accent shrink-0 tabular-nums">
              {formatNumber(liveLunarState.illumDisplayStr)}% {L('ଆଲୋକିତ', 'आलोकित', 'Lit')}
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-dj-surface-2" aria-hidden="true">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-500 via-amber-300 to-yellow-100 transition-all duration-700"
              style={{ width: `${Math.max(4, liveLunarState.illum * 100)}%` }}
            />
          </div>
        </div>

        {/* 3 Compact Telemetry Pills: Nakshatra, Lunar Age, Elongation */}
        <div className="grid grid-cols-3 gap-1.5 text-center">
          <div className="rounded-xl bg-dj-surface-2 px-2 py-2 min-w-0">
            <div className="text-xs text-dj-muted">{L('ନକ୍ଷତ୍ର', 'नक्षत्र', 'Nakshatra')}</div>
            <div className="text-sm font-semibold text-dj-text break-words leading-snug mt-0.5">{liveNakshatraTranslated}</div>
          </div>
          <div className="rounded-xl bg-dj-surface-2 px-2 py-2 min-w-0">
            <div className="text-xs text-dj-muted">{L('ଚନ୍ଦ୍ର ଆୟୁ', 'चंद्र आयु', 'Lunar Age')}</div>
            <div className="text-sm font-semibold text-dj-text mt-0.5 tabular-nums">
              {formatNumber(liveLunarState.lunarAgeDays.toFixed(1))} {L('ଦିନ', 'दिन', 'd')}
            </div>
          </div>
          <div className="rounded-xl bg-dj-surface-2 px-2 py-2 min-w-0">
            <div className="text-xs text-dj-muted">{L('ସୂର୍ଯ୍ୟ-ଚନ୍ଦ୍ର କୋଣ', 'सूर्य-चंद्र कोण', 'Elongation')}</div>
            <div className="text-sm font-semibold text-dj-text mt-0.5 tabular-nums">
              {formatNumber(liveLunarState.elongationDeg.toFixed(1))}°
            </div>
          </div>
        </div>
      </div>

      {/* Full-Screen 3D Lunar Observatory Modal */}
      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-[10045] flex items-center justify-center bg-black/85 p-3 sm:p-6 backdrop-blur-md overflow-y-auto"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative my-auto w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-3xl border border-amber-300/40 bg-gradient-to-br from-[#070a1c] via-[#101736] to-[#1a1034] p-5 sm:p-6 text-slate-100 shadow-2xl"
            >
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label={L('ବନ୍ଦ କରନ୍ତୁ', 'बंद करें', 'Close')}
                className="sticky top-1 float-right z-10 rounded-full border border-white/25 bg-slate-900/90 w-11 h-11 flex items-center justify-center text-slate-100 hover:bg-rose-500/30 hover:border-rose-300/50 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>

              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-amber-300">
                <Sparkles className="h-4 w-4" />
                {liveLunarState.isToday
                  ? L('ପ୍ରତ୍ୟକ୍ଷ ଚନ୍ଦ୍ର ମାନମନ୍ଦିର • ସୂକ୍ଷ୍ମ ଗଣନା', 'प्रत्यक्ष चंद्र वेधशाला • सूक्ष्म गणना', 'Live 3D Lunar Observatory')
                  : L('ଚନ୍ଦ୍ର ମାନମନ୍ଦିର • ଉଦୟକାଳୀନ ଗଣନା', 'चंद्र वेधशाला • सूर्योदय गणना', '3D Lunar Observatory (Sunrise)')}
              </div>
              <h3 className="mt-1 font-serif text-xl sm:text-2xl font-black text-amber-100">
                {liveTithiTranslated} — {phaseName}
              </h3>
              <p className="mt-1 text-xs text-emerald-300 font-semibold flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5" />
                <span>
                  {L('ଗଣନା ସମୟ (ଭାରତୀୟ ମାନକ ସମୟ):', 'गणना समय (भारतीय मानक समय):', 'Evaluated Time (IST):')}{' '}
                  {formatTime(liveLunarState.istTimeStr)} • {L('ସୂର୍ଯ୍ୟ-ଚନ୍ଦ୍ର ଦୂରତା:', 'सूर्य-चंद्र कोण:', 'Elongation:')}{' '}
                  {formatNumber(liveLunarState.elongationDeg.toFixed(2))}°
                </span>
              </p>

              <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                <div className="rounded-2xl border border-amber-400/25 bg-amber-950/25 p-3">
                  <div className="text-[0.6875rem] uppercase text-amber-300/80 font-bold">
                    {liveLunarState.isToday
                      ? L('ବର୍ତ୍ତମାନ ସକ୍ରିୟ ତିଥି', 'वर्तमान सक्रिय तिथि', 'Live Active Tithi')
                      : L('ଉଦୟକାଳୀନ ତିଥି', 'सूर्योदय तिथि', 'Sunrise Tithi')}
                  </div>
                  <div className="mt-1 font-serif text-sm font-black text-amber-100">{liveTithiTranslated}</div>
                  <div className="text-[0.6875rem] text-amber-300/90 mt-0.5">
                    {formatNumber(liveLunarState.tithiProgressPct)}% {L('ଭୋଗ ସମ୍ପନ୍ନ', 'भोग संपन्न', 'traversed')}
                  </div>
                </div>
                <div className="rounded-2xl border border-cyan-400/25 bg-cyan-950/25 p-3">
                  <div className="text-[0.6875rem] uppercase text-cyan-300/80 font-bold">
                    {L('ଚନ୍ଦ୍ର ଆଲୋକୀକରଣ', 'चंद्र आलोकीकरण', 'Disk Illumination')}
                  </div>
                  <div className="mt-1 font-serif text-base font-black text-cyan-200">
                    {formatNumber(liveLunarState.illumDisplayStr)}%
                  </div>
                  <div className="text-[0.6875rem] text-cyan-300/80 mt-0.5">
                    {L('ଚନ୍ଦ୍ର ଆୟୁ:', 'चंद्र आयु:', 'Lunar Age:')}{' '}
                    {formatNumber(liveLunarState.lunarAgeDays.toFixed(2))} {L('ଦିନ', 'दिन', 'days')}
                  </div>
                </div>
                <div className="rounded-2xl border border-indigo-400/25 bg-indigo-950/25 p-3">
                  <div className="text-[0.6875rem] uppercase text-indigo-300/80 font-bold">
                    {L('ଚନ୍ଦ୍ର ନକ୍ଷତ୍ର ଓ ପାଦ', 'चंद्र नक्षत्र व पाद', 'Lunar Nakshatra')}
                  </div>
                  <div className="mt-1 font-serif text-sm font-black text-indigo-200">
                    {liveNakshatraTranslated} ({L('ପାଦ', 'पाद', 'Pada')}{' '}
                    {formatNumber(liveLunarState.livePanjika.nakshatra.pada)})
                  </div>
                  <div className="text-[0.6875rem] text-indigo-300/80 mt-0.5">
                    {L('ଚନ୍ଦ୍ର ସ୍ଫୁଟ:', 'चंद्र स्पष्ट:', 'Sidereal Lon:')}{' '}
                    {formatNumber(liveLunarState.moonSiderealLon.toFixed(2))}°
                  </div>
                </div>
                <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-3">
                  <div className="flex items-center gap-1 text-[0.6875rem] uppercase text-slate-400">
                    <Orbit className="h-3 w-3 text-amber-300" />
                    {L('ଚନ୍ଦ୍ରୋଦୟ / ଚନ୍ଦ୍ରାସ୍ତ', 'चंद्रोदय / चंद्रास्त', 'Moonrise / Moonset')}
                  </div>
                  <div className="mt-1 font-serif text-sm font-black text-emerald-300">
                    {liveLunarState.livePanjika.noMoonrise
                      ? `${L('ଚନ୍ଦ୍ରୋଦୟ ନାହିଁ', 'चंद्रोदय नहीं', 'No Rise')} (${formatTime(liveLunarState.livePanjika.moonrise)}${L(' +୧ଦ', ' +१दि', ' +1d')})`
                      : `${formatTime(liveLunarState.livePanjika.moonrise)}${
                          liveLunarState.livePanjika.moonriseNextDay ? L(' (+ପରଦିନ)', ' (+अगला दिन)', ' (+1d)') : ''
                        }`}
                  </div>
                  {liveLunarState.livePanjika.noMoonset && (
                    <div className="text-[0.6875rem] text-slate-300 mt-0.5">
                      {L('ଆଜି ଚନ୍ଦ୍ରାସ୍ତ ନାହିଁ', 'आज चंद्रास्त नहीं', 'No moonset today')}
                    </div>
                  )}
                  {liveLunarState.livePanjika.moonset && (
                    <div className="text-[0.6875rem] text-slate-300 mt-0.5">
                      {L('ଚନ୍ଦ୍ରାସ୍ତ:', 'चंद्रास्त:', 'Moonset:')} {formatTime(liveLunarState.livePanjika.moonset)}
                      {liveLunarState.livePanjika.moonsetNextDay ? L(' (+ପରଦିନ)', ' (+अगला दिन)', ' (+1d)') : ''}
                    </div>
                  )}
                </div>
                <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-3">
                  <div className="flex items-center gap-1 text-[0.6875rem] uppercase text-slate-400">
                    <Sun className="h-3 w-3 text-amber-300" />
                    {L('ସୂର୍ଯ୍ୟୋଦୟ / ସୂର୍ଯ୍ୟାସ୍ତ', 'सूर्योदय / सूर्यास्त', 'Sunrise / Sunset')}
                  </div>
                  <div className="mt-1 font-serif text-xs font-bold text-slate-200">
                    {formatTime(liveLunarState.livePanjika.sunrise)} •{' '}
                    {formatTime(liveLunarState.livePanjika.sunset)}
                  </div>
                </div>
                <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-3">
                  <div className="flex items-center gap-1 text-[0.6875rem] uppercase text-slate-400">
                    <Compass className="h-3 w-3 text-cyan-300" />
                    {L('ଅୟନାଂଶ (ଲାହିଡ଼ୀ)', 'अयनांश (लाहिड़ी)', 'Lahiri Ayanamsa')}
                  </div>
                  <div className="mt-1 font-serif text-sm font-black text-amber-200">
                    {formatNumber(liveLunarState.livePanjika.ayanamsa.toFixed(4))}°
                  </div>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
export default MoonOrb3D;
