import { getSafePixelRatio } from '../../core/ui/appearance';
import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import type { BreathPhaseKind } from '../../core/meditation/sadhanaCatalog';
import type { VisualizerThemeId } from '../../core/meditation/dhyanaCatalogPro';

interface Props {
  phase: BreathPhaseKind;
  progress: number;
  running: boolean;
  theme?: VisualizerThemeId;
  /** True while something covers the card (a phone tool screen): no frames are drawn then. */
  paused?: boolean;
}

function createStarTexture(sparkle: boolean): THREE.CanvasTexture | null {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 30);
  g.addColorStop(0, 'rgba(255, 255, 255, 1)');
  g.addColorStop(0.28, 'rgba(255, 248, 225, 0.85)');
  g.addColorStop(0.65, 'rgba(186, 230, 253, 0.22)');
  g.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);

  if (sparkle) {
    ctx.save();
    ctx.translate(32, 32);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
    for (const rot of [0, Math.PI / 2]) {
      ctx.save();
      ctx.rotate(rot);
      ctx.beginPath();
      ctx.ellipse(0, 0, 2.1, 27, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createLunarSurfaceTexture(): THREE.CanvasTexture | null {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  const bg = ctx.createLinearGradient(0, 0, 256, 128);
  bg.addColorStop(0, '#f8fafc');
  bg.addColorStop(0.55, '#e2e8f0');
  bg.addColorStop(1, '#cbd5e1');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 128);

  // Subtle natural lunar maria patches & tiny craters
  const patches = [
    [42, 36, 22, 0.16],
    [110, 52, 28, 0.14],
    [176, 42, 20, 0.17],
    [76, 86, 18, 0.13],
    [208, 84, 24, 0.15],
  ];
  for (const [cx, cy, r, a] of patches) {
    const cg = ctx.createRadialGradient(cx, cy, 1, cx, cy, r);
    cg.addColorStop(0, `rgba(100, 116, 139, ${a})`);
    cg.addColorStop(1, 'rgba(100, 116, 139, 0)');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Breath-reactive 3D mandala orb + Trataka Flame + Sri Yantra + 7-Chakra Spine + Live 3D Moon & Twinkling Stars (SSR-safe). */
export const BreathOrb3D: React.FC<Props> = ({ phase, progress, running, theme = 'orb', paused = false }) => {
  const hostRef = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const progressRef = useRef(progress);
  progressRef.current = progress;
  const runningRef = useRef(running);
  runningRef.current = running;
  const themeRef = useRef<VisualizerThemeId>(theme);
  themeRef.current = theme;
  const pausedRef = useRef(paused);
  pausedRef.current = paused;

  useEffect(() => {
    const host = hostRef.current;
    if (!host || typeof window === 'undefined') return;
    let renderer: THREE.WebGLRenderer | null = null;
    let raf = 0;
    let ro: ResizeObserver | null = null;
    let group: THREE.Group | null = null;
    let cosmosGroup: THREE.Group | null = null;
    const backdropTextures: THREE.Texture[] = [];
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setPixelRatio(getSafePixelRatio(2));
      const w0 = host.clientWidth || 300;
      const h0 = host.clientHeight || 300;
      renderer.setSize(w0, h0, false);
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      renderer.domElement.style.display = 'block';
      host.appendChild(renderer.domElement);
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(40, w0 / h0, 0.1, 50);
      camera.position.set(0, 0, 5);

      // ─── Surrounding 3D Celestial Space: Live Twinkling Stars, Shooting Starlet & Crescent Moon ───
      cosmosGroup = new THREE.Group();
      scene.add(cosmosGroup);

      const softStarTex = createStarTexture(false);
      const flareStarTex = createStarTexture(true);
      const lunarTex = createLunarSurfaceTexture();
      if (softStarTex) backdropTextures.push(softStarTex);
      if (flareStarTex) backdropTextures.push(flareStarTex);
      if (lunarTex) backdropTextures.push(lunarTex);

      const starPalette = [
        new THREE.Color(0xffffff),
        new THREE.Color(0xfef3c7),
        new THREE.Color(0xbae6fd),
        new THREE.Color(0xe0e7ff),
      ];

      // Deterministic cosmic distribution biased nicely around the outer space around the orb
      let seed = 108108;
      const rand = () => {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        return seed / 4294967296;
      };

      const buildStarLayer = (
        count: number,
        size: number,
        useFlare: boolean,
        baseOpacity: number,
        zMin: number,
        zMax: number
      ) => {
        const positions = new Float32Array(count * 3);
        const colors = new Float32Array(count * 3);
        for (let i = 0; i < count; i++) {
          let x = (rand() - 0.5) * 11.4;
          let y = (rand() - 0.5) * 5.6;
          // Push close stars gently out toward surrounding space so center countdown stays clear & crisp
          if (Math.hypot(x, y) < 1.55) {
            const ang = rand() * Math.PI * 2;
            const rOut = 1.65 + rand() * 3.4;
            x = Math.cos(ang) * rOut * 1.45;
            y = Math.sin(ang) * rOut * 0.72;
          }
          const z = zMin + rand() * (zMax - zMin);
          positions[i * 3] = x;
          positions[i * 3 + 1] = y;
          positions[i * 3 + 2] = z;

          const col = starPalette[i % starPalette.length];
          colors[i * 3] = col.r;
          colors[i * 3 + 1] = col.g;
          colors[i * 3 + 2] = col.b;
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
        const mat = new THREE.PointsMaterial({
          size,
          map: (useFlare ? flareStarTex : softStarTex) || undefined,
          vertexColors: true,
          transparent: true,
          opacity: baseOpacity,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          sizeAttenuation: true,
        });
        const pts = new THREE.Points(geo, mat);
        cosmosGroup!.add(pts);
        return { pts, mat, baseOpacity };
      };

      const starLayerA = buildStarLayer(135, 0.14, false, 0.82, -6.5, -1.6);
      const starLayerB = buildStarLayer(115, 0.19, false, 0.75, -5.8, -1.4);
      const starLayerFlares = buildStarLayer(42, 0.34, true, 0.9, -4.8, -1.3);

      // 3D Sculpted Crescent Moon ("Chand") with Soft Additive Glow in upper-right celestial sky
      const moonPivot = new THREE.Group();
      const moonShape = new THREE.Shape();
      moonShape.absarc(0, 0, 0.34, -Math.PI * 0.48, Math.PI * 0.48, true);
      moonShape.absarc(0.14, 0, 0.27, Math.PI * 0.44, -Math.PI * 0.44, false);
      const crescentGeo = new THREE.ExtrudeGeometry(moonShape, {
        depth: 0.08,
        bevelEnabled: true,
        bevelThickness: 0.032,
        bevelSize: 0.022,
        bevelSegments: 6,
        curveSegments: 36,
      });
      crescentGeo.center();
      const moonSphere = new THREE.Mesh(
        crescentGeo,
        new THREE.MeshStandardMaterial({
          map: lunarTex || undefined,
          color: 0xfefce8,
          emissive: 0xfde68a,
          emissiveIntensity: 0.55,
          roughness: 0.38,
          metalness: 0.16,
        })
      );
      moonSphere.rotation.z = -0.22;

      const moonHalo = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: softStarTex || undefined,
          color: 0xe0f2fe,
          transparent: true,
          opacity: 0.36,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      moonHalo.scale.set(1.55, 1.55, 1);
      moonHalo.position.set(-0.04, 0, -0.1);
      const moonSideLight = new THREE.PointLight(0xfef9c3, 4.5, 4);
      moonSideLight.position.set(-0.9, 0.5, 0.8);
      moonPivot.add(moonHalo, moonSphere, moonSideLight);
      cosmosGroup.add(moonPivot);

      // Opposite Distant Ringed Planetoid & Companion Pearl Moonlet in left cosmic space
      const miniSaturnPivot = new THREE.Group();
      const miniSaturnCore = new THREE.Mesh(
        new THREE.SphereGeometry(0.14, 24, 24),
        new THREE.MeshStandardMaterial({
          color: 0xfde68a,
          emissive: 0xb45309,
          emissiveIntensity: 0.4,
          roughness: 0.4,
        })
      );
      const miniSaturnRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.24, 0.011, 12, 48),
        new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.72 })
      );
      miniSaturnRing.rotation.x = Math.PI / 2.6;
      miniSaturnRing.rotation.y = 0.35;
      miniSaturnPivot.add(miniSaturnCore, miniSaturnRing);
      cosmosGroup.add(miniSaturnPivot);

      const tinyMoonletPivot = new THREE.Group();
      const tinyMoonlet = new THREE.Mesh(
        new THREE.SphereGeometry(0.095, 20, 20),
        new THREE.MeshStandardMaterial({
          color: 0x7dd3fc,
          emissive: 0x0284c7,
          emissiveIntensity: 0.45,
          roughness: 0.35,
        })
      );
      tinyMoonletPivot.add(tinyMoonlet);
      cosmosGroup.add(tinyMoonletPivot);

      // Subtle Live Shooting Star ("Ulka" streak) gliding slowly across background sky
      const shootingStarMat = new THREE.MeshBasicMaterial({
        color: 0xfef3c7,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const shootingStar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.002, 0.02, 0.85, 8),
        shootingStarMat
      );
      shootingStar.rotation.z = -Math.PI / 3;
      cosmosGroup.add(shootingStar);

      const layoutBackdropByAspect = (aspect: number) => {
        const safeAspect = Math.max(0.95, Math.min(2.15, aspect || 1.3));
        moonPivot.position.set(1.68 * safeAspect, 1.12, -2.1);
        miniSaturnPivot.position.set(-1.66 * safeAspect, 0.96, -2.25);
        tinyMoonletPivot.position.set(-1.42 * safeAspect, -1.04, -1.9);
      };
      layoutBackdropByAspect(w0 / h0);

      group = new THREE.Group();
      scene.add(group);

      // Mode 1: Classic Breath Orb
      const orbGroup = new THREE.Group();
      const coreMat = new THREE.MeshStandardMaterial({
        color: 0xffd700,
        emissive: 0x8a6d00,
        emissiveIntensity: 0.55,
        roughness: 0.3,
        metalness: 0.2,
        transparent: true,
        opacity: 0.94,
      });
      const core = new THREE.Mesh(new THREE.SphereGeometry(0.85, 48, 48), coreMat);
      orbGroup.add(core);
      const shellMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, wireframe: true, transparent: true, opacity: 0.22 });
      const shell = new THREE.Mesh(new THREE.SphereGeometry(1.25, 32, 32), shellMat);
      orbGroup.add(shell);
      const ringGeo = new THREE.TorusGeometry(1.62, 0.022, 14, 96);
      const ringMat = new THREE.MeshBasicMaterial({ color: 0xa855f7, transparent: true, opacity: 0.65 });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = Math.PI / 2.4;
      orbGroup.add(ring);
      const outerHalo = new THREE.Mesh(
        new THREE.TorusGeometry(1.9, 0.012, 12, 96),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.32 })
      );
      outerHalo.rotation.y = Math.PI / 3;
      outerHalo.rotation.x = -Math.PI / 3;
      orbGroup.add(outerHalo);
      group.add(orbGroup);

      // Mode 2: Trataka Sacred Diya Flame
      const tratakaGroup = new THREE.Group();
      const diyaBowl = new THREE.Mesh(
        new THREE.CylinderGeometry(0.85, 0.42, 0.32, 36),
        new THREE.MeshStandardMaterial({ color: 0xb45309, metalness: 0.65, roughness: 0.3, emissive: 0x451a03 })
      );
      diyaBowl.position.y = -0.68;
      tratakaGroup.add(diyaBowl);
      const flameMat = new THREE.MeshStandardMaterial({
        color: 0xffd166,
        emissive: 0xff6b00,
        emissiveIntensity: 1.4,
        transparent: true,
        opacity: 0.92,
      });
      const flameOuter = new THREE.Mesh(new THREE.ConeGeometry(0.36, 1.32, 24), flameMat);
      flameOuter.position.y = 0.25;
      tratakaGroup.add(flameOuter);
      const flameInner = new THREE.Mesh(
        new THREE.ConeGeometry(0.18, 0.78, 20),
        new THREE.MeshBasicMaterial({ color: 0xfffbeb, transparent: true, opacity: 0.95 })
      );
      flameInner.position.y = 0.08;
      tratakaGroup.add(flameInner);
      const tratakaHalo = new THREE.Mesh(
        new THREE.TorusGeometry(1.45, 0.016, 12, 72),
        new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.45 })
      );
      tratakaGroup.add(tratakaHalo);
      group.add(tratakaGroup);

      // Mode 3: Cosmic Sri Yantra Sacred Octagram Geometry
      const yantraGroup = new THREE.Group();
      const tri1 = new THREE.Mesh(
        new THREE.TetrahedronGeometry(1.18, 0),
        new THREE.MeshBasicMaterial({ color: 0xfbbf24, wireframe: true, transparent: true, opacity: 0.78 })
      );
      const tri2 = new THREE.Mesh(
        new THREE.TetrahedronGeometry(1.18, 0),
        new THREE.MeshBasicMaterial({ color: 0xf59e0b, wireframe: true, transparent: true, opacity: 0.78 })
      );
      tri2.rotation.y = Math.PI;
      tri2.rotation.x = Math.PI;
      const lotusRing1 = new THREE.Mesh(
        new THREE.TorusGeometry(1.58, 0.025, 8, 16),
        new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.65 })
      );
      const lotusRing2 = new THREE.Mesh(
        new THREE.TorusGeometry(1.88, 0.018, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.55 })
      );
      const bindu = new THREE.Mesh(
        new THREE.SphereGeometry(0.24, 24, 24),
        new THREE.MeshStandardMaterial({ color: 0xfffbeb, emissive: 0xf59e0b, emissiveIntensity: 1.5 })
      );
      yantraGroup.add(tri1, tri2, lotusRing1, lotusRing2, bindu);
      group.add(yantraGroup);

      // Mode 4: 7-Chakra Sushumna Spine Resonance
      const chakraGroup = new THREE.Group();
      const chakraColors = [0xef4444, 0xf97316, 0xeab308, 0x10b981, 0x0ea5e9, 0x6366f1, 0xa855f7];
      const chakraSpheres: THREE.Mesh[] = [];
      chakraColors.forEach((hex, idx) => {
        const sp = new THREE.Mesh(
          new THREE.SphereGeometry(0.17, 24, 24),
          new THREE.MeshStandardMaterial({ color: hex, emissive: hex, emissiveIntensity: 0.7 })
        );
        sp.position.y = -1.2 + idx * 0.4;
        chakraGroup.add(sp);
        chakraSpheres.push(sp);
      });
      const spineLine = new THREE.Mesh(
        new THREE.CylinderGeometry(0.025, 0.025, 2.75, 12),
        new THREE.MeshBasicMaterial({ color: 0xfde68a, transparent: true, opacity: 0.45 })
      );
      chakraGroup.add(spineLine);
      group.add(chakraGroup);

      scene.add(new THREE.AmbientLight(0x33405c, 0.9));
      const key = new THREE.DirectionalLight(0xfff2cc, 2.2);
      key.position.set(2.5, 2, 4);
      scene.add(key);
      const rim = new THREE.PointLight(0x38bdf8, 18, 20);
      rim.position.set(-3, -1.5, 2.5);
      scene.add(rim);

      const phaseColors: Record<BreathPhaseKind, { core: number; emissive: number; ring: number }> = {
        inhale: { core: 0xffd700, emissive: 0x996500, ring: 0xf59e0b },
        hold: { core: 0x60a5fa, emissive: 0x312e81, ring: 0x818cf8 },
        exhale: { core: 0x38bdf8, emissive: 0x0e7490, ring: 0xa855f7 },
        holdEmpty: { core: 0x818cf8, emissive: 0x3730a3, ring: 0x6366f1 },
        rest: { core: 0x34d399, emissive: 0x065f46, ring: 0x10b981 },
      };
      const targetColor = new THREE.Color();
      const targetEmissive = new THREE.Color();
      const targetRing = new THREE.Color();

      const clock = new THREE.Clock();
      const render = () => {
        raf = requestAnimationFrame(render);
        if (!group || pausedRef.current) return;
        const t = clock.getElapsedTime();
        const ph = phaseRef.current;
        const pr = progressRef.current;
        const run = runningRef.current;
        const mode = themeRef.current;

        orbGroup.visible = mode === 'orb';
        tratakaGroup.visible = mode === 'trataka';
        yantraGroup.visible = mode === 'sriyantra';
        chakraGroup.visible = mode === 'chakra';

        const target = !run
          ? 1
          : ph === 'inhale'
          ? 1 + pr * 0.34
          : ph === 'exhale'
          ? 1.34 - pr * 0.34
          : ph === 'hold'
          ? 1.34
          : 1;
        const s = group.scale.x + (target - group.scale.x) * 0.08;
        group.scale.setScalar(s);

        if (mode === 'orb') {
          group.rotation.y += run ? 0.0035 : 0.0012;
          ring.rotation.z += 0.004;
          outerHalo.rotation.z -= 0.003;
          shell.rotation.x = t * 0.12;
          shell.rotation.y = t * 0.18;
        } else if (mode === 'trataka') {
          group.rotation.y = Math.sin(t * 0.5) * 0.14;
          flameOuter.scale.set(1 + Math.sin(t * 6) * 0.04, 1 + Math.cos(t * 5.2) * 0.09, 1);
          flameOuter.rotation.z = Math.sin(t * 3.1) * 0.06;
          tratakaHalo.rotation.z = t * 0.25;
        } else if (mode === 'sriyantra') {
          group.rotation.y += 0.0025;
          tri1.rotation.z = t * 0.22;
          tri2.rotation.z = -t * 0.22;
          lotusRing1.rotation.z = t * 0.18;
          lotusRing2.rotation.z = -t * 0.12;
        } else {
          group.rotation.y = t * 0.35;
          chakraSpheres.forEach((sp, i) => {
            const pulse = 1 + 0.26 * Math.sin(t * 2.8 - i * 0.65);
            sp.scale.setScalar(pulse);
          });
        }

        const palette = run ? phaseColors[ph] : phaseColors.inhale;
        targetColor.setHex(palette.core);
        targetEmissive.setHex(palette.emissive);
        targetRing.setHex(palette.ring);
        coreMat.color.lerp(targetColor, 0.06);
        coreMat.emissive.lerp(targetEmissive, 0.06);
        ringMat.color.lerp(targetRing, 0.06);
        rim.color.lerp(targetRing, 0.06);

        coreMat.emissiveIntensity = 0.45 + Math.sin(t * (ph === 'hold' || ph === 'holdEmpty' ? 4.5 : 2.2)) * 0.18;

        // Live twinkling stars, gentle 3D moon float & shooting starlet across surrounding space
        starLayerA.mat.opacity = 0.56 + 0.34 * Math.sin(t * 1.9);
        starLayerB.mat.opacity = 0.5 + 0.36 * Math.cos(t * 1.45 + 1.1);
        starLayerFlares.mat.opacity = 0.62 + 0.36 * Math.sin(t * 2.7 + 0.4);
        starLayerFlares.mat.size = 0.32 + 0.08 * Math.sin(t * 2.3);
        starLayerA.pts.rotation.y = Math.sin(t * 0.05) * 0.04;
        starLayerB.pts.rotation.z = t * 0.008;
        starLayerFlares.pts.rotation.z = -t * 0.006;

        moonSphere.rotation.y = Math.sin(t * 0.42) * 0.28;
        moonPivot.position.y = 1.12 + Math.sin(t * 0.7) * 0.06;
        const haloPulse = 1.55 + Math.sin(t * 1.5) * 0.14;
        moonHalo.scale.set(haloPulse, haloPulse, 1);
        miniSaturnPivot.rotation.y = t * 0.4;
        miniSaturnPivot.position.y = 0.96 + Math.cos(t * 0.65) * 0.05;
        tinyMoonletPivot.position.y = -1.04 + Math.sin(t * 0.85 + 1.2) * 0.06;

        const cycle = (t * 0.22) % 1;
        if (cycle < 0.28) {
          const p = cycle / 0.28;
          shootingStar.position.set(2.8 - p * 5.6, 1.85 - p * 2.2, -3.2);
          shootingStarMat.opacity = Math.sin(p * Math.PI) * 0.78;
        } else {
          shootingStarMat.opacity = 0;
        }

        renderer!.render(scene, camera);
      };
      render();
      ro = new ResizeObserver(() => {
        const nw = host.clientWidth;
        const nh = host.clientHeight;
        if (nw > 0 && nh > 0) {
          renderer!.setSize(nw, nh, false);
          camera.aspect = nw / nh;
          camera.updateProjectionMatrix();
          layoutBackdropByAspect(camera.aspect);
        }
      });
      ro.observe(host);
    } catch {
      setFailed(true);
    }
    return () => {
      cancelAnimationFrame(raf);
      if (ro) ro.disconnect();
      const disposeGroupTree = (g: THREE.Group | null) => {
        if (!g) return;
        g.traverse((o) => {
          const m = o as THREE.Mesh;
          if (m.geometry) m.geometry.dispose();
          const mat = m.material as THREE.Material | THREE.Material[] | undefined;
          if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
          else if (mat) mat.dispose();
        });
      };
      disposeGroupTree(group);
      disposeGroupTree(cosmosGroup);
      backdropTextures.forEach((tex) => tex.dispose());
      if (renderer) {
        renderer.dispose();
        if (renderer.domElement.parentElement === host) host.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div ref={hostRef} className="relative h-[300px] w-full sm:h-[340px]">
      {failed && (
        <div className="absolute left-1/2 top-1/2 h-40 w-40 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle_at_50%_40%,rgba(255,215,0,0.5),rgba(56,189,248,0.18)_55%,transparent_75%)] blur-[1px]" />
      )}
    </div>
  );
};
