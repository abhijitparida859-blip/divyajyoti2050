import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import type { BreathPhaseKind } from '../../core/meditation/sadhanaCatalog';
import type { VisualizerThemeId } from '../../core/meditation/dhyanaCatalogPro';

interface Props {
  phase: BreathPhaseKind;
  progress: number;
  running: boolean;
  theme?: VisualizerThemeId;
}

/** Breath-reactive 3D mandala orb + Trataka Flame + Sri Yantra + 7-Chakra Spine (SSR-safe). */
export const BreathOrb3D: React.FC<Props> = ({ phase, progress, running, theme = 'orb' }) => {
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

  useEffect(() => {
    const host = hostRef.current;
    if (!host || typeof window === 'undefined') return;
    let renderer: THREE.WebGLRenderer | null = null;
    let raf = 0;
    let ro: ResizeObserver | null = null;
    let group: THREE.Group | null = null;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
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
        if (!group) return;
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
        }
      });
      ro.observe(host);
    } catch {
      setFailed(true);
    }
    return () => {
      cancelAnimationFrame(raf);
      if (ro) ro.disconnect();
      if (group) {
        group.traverse((o) => {
          const m = o as THREE.Mesh;
          if (m.geometry) m.geometry.dispose();
          const mat = m.material as THREE.Material | THREE.Material[] | undefined;
          if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
          else if (mat) mat.dispose();
        });
      }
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
