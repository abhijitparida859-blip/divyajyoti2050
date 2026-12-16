import { getSafePixelRatio } from '../../core/ui/appearance';
import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { calculatePlanetaryPositions, normalizeDegrees } from '../../core/astronomy/ephemeris';
import { getIstCivilDateParts, getIstClockMinutes, istInstantFromMinutes } from '../../core/astronomy/istTime';
import { observeCanvasVisibility, useVisibilitySafeInterval } from '../../core/perf/useFrameThrottle';
import { brandLogoUrl } from '../common/DivyaJyotiBrandLogo';
import { getStateSacredShrine } from '../../core/panjika/stateSacredShrines';
import { renderProceduralShrineMedallionDataUrl } from '../../core/panjika/proceduralShrineMedallion';

interface SacredHeroEmblem3DProps {
  isShukla: boolean;
  tithiNumber: number;
  language: 'or' | 'hi' | 'en';
  isOdishaState?: boolean;
  stateEn?: string;
  selectedDate?: string;
  sunriseMinutes?: number;
  /** Small size for the first screen of the phone; the name is shown by the caller. */
  compact?: boolean;
  /** Own screen of the temple: as large as the phone allows. */
  large?: boolean;
  /** Compact only: the size in px that the first screen has room for (default 160). */
  sizePx?: number;
}

const NAVAGRAHA_META = [
  { key: 'sun', color: 0xffd166, glow: '#F59E0B', size: 0.088 },
  { key: 'moon', color: 0xf8fafc, glow: '#BAE6FD', size: 0.078 },
  { key: 'mars', color: 0xfb7185, glow: '#E11D48', size: 0.062 },
  { key: 'mercury', color: 0x34d399, glow: '#10B981', size: 0.058 },
  { key: 'jupiter', color: 0xfde047, glow: '#F59E0B', size: 0.08 },
  { key: 'venus', color: 0x67e8f9, glow: '#06B6D4', size: 0.068 },
  { key: 'saturn', color: 0x93c5fd, glow: '#6366F1', size: 0.072 },
  { key: 'rahu', color: 0xc4b5fd, glow: '#8B5CF6', size: 0.056 },
  { key: 'ketu', color: 0xfdba74, glow: '#EA580C', size: 0.056 },
] as const;

function createRadialGlowTexture(innerHex: string, outerRgba: string): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 32);
  g.addColorStop(0, '#FFFFFF');
  g.addColorStop(0.28, innerHex);
  g.addColorStop(0.65, outerRgba);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Cinema-Grade Interactive 3D Srimandir Sanctum & Live Real-Time Navagraha Kalachakra
 * Combines museum-grade sculpted Puri Srimandir Rekha Deula architecture with a true
 * interactive Three.js 3D Celestial Armillary Orrery tracking real live planetary longitudes
 * and soft rising sacred diya embers.
 */
export const SacredHeroEmblem3D: React.FC<SacredHeroEmblem3DProps> = React.memo(({
  isShukla,
  tithiNumber,
  language,
  isOdishaState = true,
  stateEn,
  selectedDate,
  sunriseMinutes = 360,
  compact = false,
  large = false,
  sizePx,
}) => {
  const fitted = compact && typeof sizePx === 'number' && sizePx > 0 ? Math.round(sizePx) : undefined;
  const mountRef = useRef<HTMLDivElement | null>(null);
  const medallionRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef({ active: false, lastX: 0, lastY: 0 });
  const userRotRef = useRef({ x: 0.08, y: 0 });
  const astroRef = useRef({
    sunLon: 0,
    moonLon: 0,
    elongationDeg: 0,
    istMinutes: 720,
    longitudes: [0, 40, 80, 120, 160, 200, 240, 280, 320],
  });

  const isViewingToday = (() => {
    if (!selectedDate) return true;
    const istToday = getIstCivilDateParts(new Date());
    const todayIso = `${istToday.year}-${String(istToday.month + 1).padStart(2, '0')}-${String(istToday.day).padStart(2, '0')}`;
    return selectedDate === todayIso;
  })();

  // Update sidereal planetary longitudes (live when viewing today; anchored to local Sunrise for past/future dates)
  const updateAstro = () => {
    const now = new Date();
    const istToday = getIstCivilDateParts(now);
    const todayIso = `${istToday.year}-${String(istToday.month + 1).padStart(2, '0')}-${String(istToday.day).padStart(2, '0')}`;
    let evalInstant = now;
    if (selectedDate && selectedDate !== todayIso) {
      const [y, m, d] = selectedDate.split('-').map(Number);
      if (y && m && d) {
        evalInstant = istInstantFromMinutes({ year: y, month: m - 1, day: d }, sunriseMinutes);
      }
    }
    const p = calculatePlanetaryPositions(evalInstant);
    const el = normalizeDegrees(p.moon - p.sun);
    const istMin = getIstClockMinutes(evalInstant);
    astroRef.current = {
      sunLon: p.sun,
      moonLon: p.moon,
      elongationDeg: el,
      istMinutes: istMin,
      longitudes: [
        p.sun,
        p.moon,
        p.mars,
        p.mercury,
        p.jupiter,
        p.venus,
        p.saturn,
        p.rahu,
        p.ketu,
      ],
    };
  };

  useEffect(() => {
    updateAstro();
  }, [isShukla, tithiNumber, selectedDate, sunriseMinutes]);

  useVisibilitySafeInterval(updateAstro, isViewingToday ? 30000 : null);

  // Subtle WebGL 3D Celestial Armillary Orrery & Floating Sacred Diya Sparks
  useEffect(() => {
    const mount = mountRef.current;
    if (!mount || typeof window === 'undefined') return;

    const width = mount.clientWidth || 288;
    const height = mount.clientHeight || 288;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 100);
    camera.position.set(0, 0.1, 5.2);
    camera.lookAt(0, 0, 0);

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
    renderer.toneMappingExposure = 1.18;
    mount.innerHTML = '';
    mount.appendChild(renderer.domElement);

    // The first screen can grow or shrink the temple (text size, phone height): keep the
    // drawing sharp at its new size instead of stretching the first canvas.
    let resizeObs: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObs = new ResizeObserver(() => {
        const w = mount.clientWidth;
        const h = mount.clientHeight;
        if (!w || !h) return;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.render(scene, camera);
      });
      resizeObs.observe(mount);
    }

    const disposables: Array<{ dispose: () => void }> = [];
    const track = <T extends { dispose: () => void }>(obj: T): T => {
      disposables.push(obj);
      return obj;
    };

    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    // 1. Precision Brushed-Gold Ecliptic Celestial Armillary Ring (Tilted gracefully around Srimandir)
    const eclipticGroup = new THREE.Group();
    eclipticGroup.rotation.x = 1.18;
    eclipticGroup.rotation.y = 0.22;
    rootGroup.add(eclipticGroup);

    const goldRingMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xfde68a,
        emissive: 0xd97706,
        emissiveIntensity: 0.45,
        metalness: 0.88,
        roughness: 0.18,
        transparent: true,
        opacity: 0.82,
      })
    );

    const eclipticRing = new THREE.Mesh(
      track(new THREE.TorusGeometry(1.44, 0.011, 16, 128)),
      goldRingMat
    );
    eclipticGroup.add(eclipticRing);

    // Inner delicate sapphire celestial meridian ring
    const meridianGroup = new THREE.Group();
    meridianGroup.rotation.x = -1.08;
    meridianGroup.rotation.z = 0.44;
    rootGroup.add(meridianGroup);

    const meridianRing = new THREE.Mesh(
      track(new THREE.TorusGeometry(1.36, 0.007, 12, 112)),
      track(
        new THREE.MeshBasicMaterial({
          color: 0x7dd3fc,
          transparent: true,
          opacity: 0.34,
        })
      )
    );
    meridianGroup.add(meridianRing);

    // 2. Live Real-Time Navagraha Luminous Celestial Orbs with Soft Additive Halo Sprites
    const grahaNodes: THREE.Object3D[] = [];
    for (let i = 0; i < NAVAGRAHA_META.length; i++) {
      const g = NAVAGRAHA_META[i];
      const holder = new THREE.Group();

      const core = new THREE.Mesh(
        track(new THREE.SphereGeometry(g.size * 0.62, 18, 18)),
        track(
          new THREE.MeshStandardMaterial({
            color: g.color,
            emissive: g.color,
            emissiveIntensity: 0.9,
            roughness: 0.15,
            metalness: 0.25,
          })
        )
      );
      holder.add(core);

      const haloTex = createRadialGlowTexture(g.glow, 'rgba(251,191,36,0.22)');
      if (haloTex) {
        track(haloTex);
        const spriteMat = track(
          new THREE.SpriteMaterial({
            map: haloTex,
            transparent: true,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            opacity: 0.85,
          })
        );
        const sprite = new THREE.Sprite(spriteMat);
        sprite.scale.set(g.size * 3.8, g.size * 3.8, 1);
        holder.add(sprite);
      }

      eclipticGroup.add(holder);
      grahaNodes.push(holder);
    }

    // 3. Soft Rising Golden Sacred Diya Sparks (Smooth Additive Glow Sprites — Zero Harsh Pixels!)
    const sparkCount = 46;
    const sparkPos = new Float32Array(sparkCount * 3);
    const sparkSpeed = new Float32Array(sparkCount);
    const sparkRadius = new Float32Array(sparkCount);
    const sparkAngle = new Float32Array(sparkCount);
    for (let i = 0; i < sparkCount; i++) {
      const r = 0.88 + Math.random() * 0.65;
      const a = Math.random() * Math.PI * 2;
      const y = (Math.random() - 0.5) * 2.4;
      sparkRadius[i] = r;
      sparkAngle[i] = a;
      sparkSpeed[i] = 0.12 + Math.random() * 0.22;
      sparkPos[i * 3] = Math.cos(a) * r;
      sparkPos[i * 3 + 1] = y;
      sparkPos[i * 3 + 2] = Math.sin(a) * r * 0.45;
    }
    const sparkGeom = track(new THREE.BufferGeometry());
    sparkGeom.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
    const sparkTex = createRadialGlowTexture('#FEF08A', 'rgba(245,158,11,0.35)');
    if (sparkTex) track(sparkTex);
    const sparkMat = track(
      new THREE.PointsMaterial({
        size: 0.11,
        map: sparkTex || undefined,
        transparent: true,
        opacity: 0.78,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    const sparks = new THREE.Points(sparkGeom, sparkMat);
    rootGroup.add(sparks);

    // Subtle Studio Rim Lighting
    const ambient = new THREE.AmbientLight(0xfef3c7, 0.9);
    scene.add(ambient);
    const keyLight = new THREE.DirectionalLight(0xfde68a, 2.2);
    keyLight.position.set(3, 4, 5);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.4);
    rimLight.position.set(-4, -2, 3);
    scene.add(rimLight);

    let rafId = 0;
    let isCanvasVisible = true;
    let lastDrawMs = 0;
    const clock = new THREE.Clock();

    const animate = (nowMs = performance.now()) => {
      if (!isCanvasVisible) {
        rafId = 0;
        return;
      }
      if (lastDrawMs !== 0 && nowMs - lastDrawMs < 28) {
        rafId = requestAnimationFrame(animate);
        return;
      }
      lastDrawMs = nowMs;
      const dt = Math.min(clock.getDelta(), 0.08);
      const elapsed = clock.getElapsedTime();

      // Smooth damped tilt toward user cursor/drag
      rootGroup.rotation.x += (userRotRef.current.x - rootGroup.rotation.x) * 0.07;
      rootGroup.rotation.y += (userRotRef.current.y - rootGroup.rotation.y) * 0.07;

      // Gentle serene orbital drift
      eclipticGroup.rotation.z = elapsed * 0.045;
      meridianGroup.rotation.z = 0.44 - elapsed * 0.03;

      // Place all 9 Navagraha orbs at their REAL live sidereal longitudes
      const lons = astroRef.current.longitudes;
      for (let i = 0; i < grahaNodes.length; i++) {
        const rad = ((lons[i] || 0) * Math.PI) / 180;
        const r = 1.44;
        grahaNodes[i].position.set(Math.cos(rad) * r, Math.sin(rad) * r, 0);
      }

      // Gently lift golden temple diya embers upward
      const posAttr = sparkGeom.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < sparkCount; i++) {
        let y = posAttr.getY(i) + sparkSpeed[i] * dt;
        if (y > 1.35) y = -1.35;
        const a = sparkAngle[i] + elapsed * 0.08 * (i % 2 === 0 ? 1 : -1);
        posAttr.setXYZ(
          i,
          Math.cos(a) * sparkRadius[i],
          y,
          Math.sin(a) * sparkRadius[i] * 0.45
        );
      }
      posAttr.needsUpdate = true;

      renderer.render(scene, camera);
      rafId = requestAnimationFrame(animate);
    };

    const stopVisObserver = observeCanvasVisibility(mount, (visible) => {
      isCanvasVisible = visible;
      if (visible && rafId === 0) {
        clock.getDelta();
        rafId = requestAnimationFrame(animate);
      } else if (!visible && rafId !== 0) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    });

    return () => {
      resizeObs?.disconnect();
      stopVisObserver();
      if (rafId !== 0) cancelAnimationFrame(rafId);
      disposables.forEach(d => {
        try {
          d.dispose();
        } catch {
          /* ignore */
        }
      });
      renderer.dispose();
      if (mount.contains(renderer.domElement)) {
        mount.removeChild(renderer.domElement);
      }
    };
  }, []);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    if (dragRef.current.active) {
      const dx = e.clientX - dragRef.current.lastX;
      const dy = e.clientY - dragRef.current.lastY;
      dragRef.current.lastX = e.clientX;
      dragRef.current.lastY = e.clientY;
      userRotRef.current.y = Math.max(-0.55, Math.min(0.55, userRotRef.current.y + dx * 0.006));
      userRotRef.current.x = Math.max(-0.35, Math.min(0.45, userRotRef.current.x + dy * 0.006));
    } else {
      userRotRef.current.y = nx * 0.22;
      userRotRef.current.x = 0.08 - ny * 0.14;
    }
    if (medallionRef.current) {
      medallionRef.current.style.transform = `rotateX(${(-ny * 6.5).toFixed(2)}deg) rotateY(${(nx * 6.5).toFixed(2)}deg)`;
    }
  };

  const handlePointerLeave = () => {
    dragRef.current.active = false;
    userRotRef.current = { x: 0.08, y: 0 };
    if (medallionRef.current) {
      medallionRef.current.style.transform = 'rotateX(0deg) rotateY(0deg)';
    }
  };

  const shrineMeta = getStateSacredShrine(stateEn || (isOdishaState ? 'Odisha' : 'Delhi'));
  const badgeText = isOdishaState
    ? language === 'or'
      ? 'ଶ୍ରୀମନ୍ଦିର ଦିବ୍ୟ କାଳଚକ୍ର'
      : language === 'hi'
        ? 'श्रीमंदिर दिव्य कालचक्र'
        : 'Srimandir 3D Kalachakra'
    : language === 'or'
      ? 'ବୈଦିକ ଦିବ୍ୟ କାଳଚକ୍ର'
      : language === 'hi'
        ? 'वैदिक दिव्य कालचक्र'
        : 'Vedic 3D Kalachakra';
  const [imgFallback, setImgFallback] = React.useState<boolean>(false);
  useEffect(() => {
    setImgFallback(false);
  }, [shrineMeta.slug, shrineMeta.texturePath]);

  const resolvedEmblemSrc = React.useMemo(() => {
    if (!imgFallback && shrineMeta.hasDedicatedTexture && shrineMeta.texturePath) {
      return shrineMeta.texturePath;
    }
    return renderProceduralShrineMedallionDataUrl(shrineMeta) || brandLogoUrl;
  }, [imgFallback, shrineMeta]);

  return (
    <div
      className="relative flex flex-col items-center select-none"
      onPointerDown={e => {
        dragRef.current = { active: true, lastX: e.clientX, lastY: e.clientY };
      }}
      onPointerUp={() => {
        dragRef.current.active = false;
      }}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      {/* Interactive 3D Sanctuary Stage */}
      <div
        className={`relative ${fitted ? '' : compact ? 'w-[160px] h-[160px] md:w-[220px] md:h-[220px]' : large ? 'w-[min(300px,82vw)] h-[min(300px,82vw)] md:w-[420px] md:h-[420px]' : 'w-[220px] h-[220px] sm:w-[292px] sm:h-[292px]'} flex items-center justify-center cursor-grab active:cursor-grabbing`}
        style={{
          perspective: '1000px',
          ...(fitted ? { width: fitted, height: fitted } : null),
        }}
      >
        {/* Soft Warm State-Tuned Sanctum Halo */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-3 rounded-full blur-2xl opacity-75"
          style={{
            background: isShukla
              ? `radial-gradient(circle, rgba(${shrineMeta.haloRgb},0.32) 0%, rgba(245,158,11,0.10) 48%, rgba(56,189,248,0.06) 72%, transparent 86%)`
              : `radial-gradient(circle, rgba(${shrineMeta.haloRgb},0.22) 0%, rgba(99,102,241,0.14) 52%, transparent 82%)`,
          }}
        />

        {/* Precision Outer 27-Nakshatra Gold Astrolabe Bezel (SVG Architectural Dial) */}
        <svg
          viewBox="0 0 320 320"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 w-full h-full animate-spin-slower [animation-direction:reverse]"
        >
          <defs>
            <linearGradient id="srimandirRingGold" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FEF08A" stopOpacity="0.85" />
              <stop offset="50%" stopColor="#D97706" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#FDE68A" stopOpacity="0.85" />
            </linearGradient>
          </defs>
          <circle
            cx="160"
            cy="160"
            r="153"
            fill="none"
            stroke="url(#srimandirRingGold)"
            strokeWidth="1.2"
          />
          <circle
            cx="160"
            cy="160"
            r="144"
            fill="none"
            stroke="rgba(253, 224, 71, 0.26)"
            strokeWidth="0.9"
            strokeDasharray="3 5"
          />
          {/* 27 Real Nakshatra Precision Ticks */}
          {Array.from({ length: 27 }, (_, i) => {
            const a = ((i * 360) / 27 - 90) * (Math.PI / 180);
            const major = i % 9 === 0;
            const r1 = major ? 144 : 148;
            const r2 = 155;
            return (
              <line
                key={i}
                x1={160 + Math.cos(a) * r1}
                y1={160 + Math.sin(a) * r1}
                x2={160 + Math.cos(a) * r2}
                y2={160 + Math.sin(a) * r2}
                stroke={major ? '#FDE047' : 'rgba(251, 191, 36, 0.45)'}
                strokeWidth={major ? 1.8 : 1}
                strokeLinecap="round"
              />
            );
          })}
          {/* 4 Cardinal Diamond Jewels */}
          {[0, 90, 180, 270].map(deg => {
            const rad = ((deg - 90) * Math.PI) / 180;
            const cx = 160 + Math.cos(rad) * 153;
            const cy = 160 + Math.sin(rad) * 153;
            return (
              <circle
                key={deg}
                cx={cx}
                cy={cy}
                r="2.6"
                fill="#FEF08A"
              />
            );
          })}
        </svg>

        {/* Sculpted 3D State Sacred Sanctuary Medallion (Seamless Dark Sapphire Vignette) */}
        <div
          ref={medallionRef}
          data-testid="state-shrine-medallion"
          data-state-slug={shrineMeta.slug}
          className={`relative ${fitted ? '' : compact ? 'w-[132px] h-[132px] md:w-[180px] md:h-[180px]' : large ? 'w-[82%] h-[82%]' : 'w-[180px] h-[180px] sm:w-[238px] sm:h-[238px]'} rounded-full overflow-hidden border border-amber-300/35 shadow-[0_0_48px_rgba(245,158,11,0.22),inset_0_0_26px_rgba(4,9,25,0.92)]`}
          style={{
            ...(fitted ? { width: Math.round(fitted * 0.825), height: Math.round(fitted * 0.825) } : null),
            backgroundColor: '#050A1B',
            transform: 'rotateX(0deg) rotateY(0deg)',
            transition: 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
            willChange: 'transform',
          }}
        >
          <img
            src={resolvedEmblemSrc}
            alt={`${shrineMeta.shrineName[language]} — ${badgeText}`}
            data-testid="state-shrine-emblem-img"
            draggable={false}
            onError={() => setImgFallback(true)}
            className="w-full h-full object-cover scale-[1.03] select-none pointer-events-none"
            style={{
              WebkitMaskImage:
                'radial-gradient(circle at 50% 50%, black 66%, rgba(0,0,0,0.72) 82%, transparent 100%)',
              maskImage:
                'radial-gradient(circle at 50% 50%, black 66%, rgba(0,0,0,0.72) 82%, transparent 100%)',
            }}
          />
          {/* Subtle domed sapphire inner glass sheen */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-full"
            style={{
              background:
                'radial-gradient(circle at 32% 22%, rgba(255,255,255,0.11) 0%, transparent 45%), radial-gradient(circle at 50% 50%, transparent 62%, rgba(4,9,25,0.72) 100%)',
            }}
          />
        </div>

        {/* Live Interactive Three.js 3D Navagraha Armillary Orrery & Diya Embers Overlay */}
        <div
          ref={mountRef}
          data-testid="srimandir-3d-orrery"
          className="pointer-events-none absolute inset-0 w-full h-full z-20 [&>canvas]:!w-full [&>canvas]:!h-full"
        />
      </div>

      {/* Serene Minimal Kalachakra + Regional Sacred Shrine Pill */}
      {!compact && !large && (
      <div className="mt-2 flex flex-col items-center gap-1 max-w-[290px] text-center">
        <div className="inline-flex items-center gap-1.5 rounded-full border border-dj-line bg-dj-surface-2 px-3 py-1 text-[0.6875rem] font-bold tracking-wide text-dj-text">
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              isViewingToday ? 'bg-emerald-400 shadow-[0_0_8px_#34d399]' : 'bg-amber-300/80'
            }`}
          />
          <span>{badgeText}</span>
        </div>
        <div
          data-testid="state-sacred-shrine-pill"
          className="text-[0.6875rem] font-bold tracking-wide text-dj-accent px-2.5 py-0.5 rounded-full bg-dj-surface-2 border border-dj-line truncate max-w-full"
          title={shrineMeta.sacredPlace[language]}
        >
          {shrineMeta.shrineName[language]}
        </div>
      </div>
      )}
    </div>
  );
});
