import { getSafePixelRatio } from '../../core/ui/appearance';
import { loopWhileSeen } from '../../core/perf/frameLoop';
import { releaseGl, sceneGapMs } from '../../core/perf/webgl';
import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import type { BreathPhaseKind } from '../../core/meditation/sadhanaCatalog';
import type { VisualizerThemeId } from '../../core/meditation/dhyanaCatalogPro';
import { SRI_YANTRA, cornersOf } from '../../core/meditation/sriYantra';

interface Props {
  phase: BreathPhaseKind;
  progress: number;
  running: boolean;
  theme?: VisualizerThemeId;
  /** True while something covers the card (a phone tool screen): no frames are drawn then. */
  paused?: boolean;
  /** Asks the page where the breath is, for every picture; smoother than `progress` alone. */
  read?: () => { kind: BreathPhaseKind; progress: number };
  /** Size of the box (default: the height of the breath card). */
  className?: string;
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

/** The picture at its largest stays inside the box, also in a tall narrow one. */
const cameraDistance = (aspect: number) => (5 * 2.12) / (1.82 * Math.min(1, aspect));

/** A flame as a turned drop: round below, a point on top, its colour going from `low` to `high`. */
function flameGeometry(radius: number, height: number, low: number, high: number): THREE.BufferGeometry {
  const points: THREE.Vector2[] = [];
  for (let i = 0; i <= 40; i++) {
    const u = i / 40;
    points.push(new THREE.Vector2(Math.max(0.0001, radius * Math.sin(Math.PI * Math.pow(u, 0.58))), u * height));
  }
  const geo = new THREE.LatheGeometry(points, 40);
  const pos = geo.getAttribute('position');
  const colours = new Float32Array(pos.count * 3);
  const a = new THREE.Color(low);
  const b = new THREE.Color(high);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    c.copy(a).lerp(b, pos.getY(i) / height);
    c.toArray(colours, i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  return geo;
}

/** The 43 small triangles, filled: where an odd number of the nine lie over each other. */
function yantraFill(): THREE.CanvasTexture | null {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d');
  if (!g) return null;
  g.translate(256, 256);
  g.scale(256, -256);
  g.beginPath();
  for (const tri of SRI_YANTRA) {
    const [p, q, r] = cornersOf(tri);
    g.moveTo(p[0], p[1]);
    g.lineTo(q[0], q[1]);
    g.lineTo(r[0], r[1]);
    g.closePath();
  }
  const f = g.createRadialGradient(0, 0, 0, 0, 0, 1);
  f.addColorStop(0, '#ffd98a');
  f.addColorStop(0.3, '#f0692f');
  f.addColorStop(1, '#a3162f');
  g.fillStyle = f;
  g.fill('evenodd');
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** The four pictures of "Visual focus" in 3D: breathing orb, lamp flame, Sri Yantra, seven chakras, among stars (SSR-safe). */
export const BreathOrb3D: React.FC<Props> = ({ phase, progress, running, theme = 'orb', paused = false, read, className = 'h-[300px] sm:h-[340px]' }) => {
  const readRef = useRef(read);
  readRef.current = read;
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
    let endLoop: (() => void) | null = null;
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
      camera.position.set(0, 0, cameraDistance(w0 / h0));

      // Stars round the picture. No Moon and no planets: nothing in this sky is a real place in the sky.
      cosmosGroup = new THREE.Group();
      scene.add(cosmosGroup);

      const softStarTex = createStarTexture(false);
      const flareStarTex = createStarTexture(true);
      if (softStarTex) backdropTextures.push(softStarTex);
      if (flareStarTex) backdropTextures.push(flareStarTex);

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
      const bowlShape = [[0.0001, -0.98], [0.34, -0.97], [0.62, -0.88], [0.86, -0.7], [0.98, -0.5], [0.96, -0.46], [0.9, -0.47], [0.78, -0.58]].map(([x, y]) => new THREE.Vector2(x, y));
      const diyaBowl = new THREE.Mesh(
        new THREE.LatheGeometry(bowlShape, 56),
        new THREE.MeshStandardMaterial({ color: 0xd08a3c, metalness: 0.35, roughness: 0.42, emissive: 0x4a1c04, side: THREE.DoubleSide })
      );
      tratakaGroup.add(diyaBowl);
      const oil = new THREE.Mesh(new THREE.CircleGeometry(0.79, 48), new THREE.MeshStandardMaterial({ color: 0x8a4a08, emissive: 0x6b2f02, roughness: 0.15 }));
      oil.rotation.x = -Math.PI / 2;
      oil.position.y = -0.575;
      tratakaGroup.add(oil);
      const wick = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.2, 12), new THREE.MeshBasicMaterial({ color: 0x3a1a08 }));
      wick.position.y = -0.5;
      tratakaGroup.add(wick);
      const flame = new THREE.Group();
      flame.position.y = -0.46;
      const flameSkin = (geo: THREE.BufferGeometry, opacity: number) =>
        new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity, depthWrite: false }));
      flame.add(
        flameSkin(flameGeometry(0.33, 1.62, 0xff7a1a, 0xff9d2e), 0.5),
        flameSkin(flameGeometry(0.25, 1.28, 0xffa62b, 0xffc94d), 0.75),
        flameSkin(flameGeometry(0.15, 0.86, 0xffe9a8, 0xfff8e0), 0.95)
      );
      const glowMat = new THREE.SpriteMaterial({ map: softStarTex ?? undefined, color: 0xff9a3c, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false });
      const flameGlow = new THREE.Sprite(glowMat);
      flameGlow.scale.set(3.4, 3.8, 1);
      flameGlow.position.y = 0.2;
      tratakaGroup.add(flameGlow, flame);
      const tratakaHalo = new THREE.Mesh(
        new THREE.TorusGeometry(1.45, 0.016, 12, 72),
        new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.45 })
      );
      tratakaGroup.add(tratakaHalo);
      group.add(tratakaGroup);

      // Mode 3: Sri Yantra: nine triangles, lotuses of 8 and 16 petals, the square with four gates
      const yantraGroup = new THREE.Group();
      const gold = new THREE.MeshStandardMaterial({ color: 0xffcf5c, emissive: 0x9a5a08, emissiveIntensity: 0.9, metalness: 0.45, roughness: 0.35 });
      const bar = (x1: number, y1: number, x2: number, y2: number, z: number, r = 0.011) => {
        const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, Math.hypot(x2 - x1, y2 - y1) + r, 8), gold);
        m.position.set((x1 + x2) / 2, (y1 + y2) / 2, z);
        m.rotation.z = Math.atan2(y2 - y1, x2 - x1) - Math.PI / 2;
        yantraGroup.add(m);
      };
      const YR = 0.92;
      SRI_YANTRA.forEach((tri, i) => {
        const p = cornersOf(tri);
        // The smaller a triangle, the nearer it stands
        const z = [0.03, 0.02, 0.01, 0.06, 0.08, 0.07, 0.015, 0.025, 0.035][i];
        p.forEach(([x, y], k) => bar(x * YR, y * YR, p[(k + 1) % 3][0] * YR, p[(k + 1) % 3][1] * YR, z));
      });
      const fillTex = yantraFill();
      if (fillTex) {
        backdropTextures.push(fillTex);
        yantraGroup.add(new THREE.Mesh(new THREE.PlaneGeometry(YR * 2, YR * 2), new THREE.MeshBasicMaterial({ map: fillTex, transparent: true, opacity: 0.8, depthWrite: false })));
      }
      for (const [r, tube] of [[YR, 0.012], [1.13, 0.009], [1.34, 0.009]]) yantraGroup.add(new THREE.Mesh(new THREE.TorusGeometry(r, tube, 10, 96), gold));
      const petals = (count: number, from: number, to: number, colour: number) => {
        const half = Math.PI / count;
        const s = new THREE.Shape();
        const at = (a: number, r: number) => [Math.sin(a) * r, Math.cos(a) * r] as const;
        const [ax, ay] = at(-half, from);
        const [bx, by] = at(half, from);
        const mid = from + (to - from) * 0.62;
        s.moveTo(ax, ay);
        s.quadraticCurveTo(...at(-half * 0.92, mid), 0, to);
        s.quadraticCurveTo(...at(half * 0.92, mid), bx, by);
        const face = new THREE.ShapeGeometry(s, 10);
        const faceMat = new THREE.MeshBasicMaterial({ color: colour, transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide });
        const edge = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(s.getPoints(12).map((v) => new THREE.Vector3(v.x, v.y, 0.01))), 28, 0.008, 6);
        for (let i = 0; i < count; i++) {
          const g = new THREE.Group();
          g.add(new THREE.Mesh(face, faceMat), new THREE.Mesh(edge, gold));
          g.rotation.z = (i * 2 * Math.PI) / count;
          yantraGroup.add(g);
        }
      };
      petals(8, YR, 1.13, 0xe0527a);
      petals(16, 1.13, 1.34, 0x5b7bf0);
      for (const a of [1.4, 1.47]) {
        const e = a - 1.4;
        const side: [number, number][] = [[-a, a], [-0.3 - e, a], [-0.3 - e, a + 0.08], [0.3 + e, a + 0.08], [0.3 + e, a], [a, a]];
        for (let q = 0; q < 4; q++) {
          const c = Math.round(Math.cos((q * Math.PI) / 2));
          const s = Math.round(Math.sin((q * Math.PI) / 2));
          for (let k = 1; k < side.length; k++) {
            const [x1, y1] = side[k - 1];
            const [x2, y2] = side[k];
            bar(x1 * c - y1 * s, x1 * s + y1 * c, x2 * c - y2 * s, x2 * s + y2 * c, 0, 0.009);
          }
        }
      }
      const bindu = new THREE.Mesh(
        new THREE.SphereGeometry(0.03, 20, 20),
        new THREE.MeshStandardMaterial({ color: 0xfffbeb, emissive: 0xffe0a0, emissiveIntensity: 1.2 })
      );
      bindu.position.set(0, 0, 0.09);
      yantraGroup.add(bindu);
      yantraGroup.scale.setScalar(0.9);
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
      let before = 0;
      const render = (at = performance.now()) => {
        if (!group || pausedRef.current) return;
        // Everything below moves by 1/60 second at a time; a picture that comes later takes as many steps
        const steps = before ? Math.min(6, (at - before) / (1000 / 60)) : 1;
        before = at;
        const near = 1 - Math.pow(1 - 0.08, steps);
        const blend = 1 - Math.pow(1 - 0.06, steps);
        const t = clock.getElapsedTime();
        const now = readRef.current?.();
        const ph = now?.kind ?? phaseRef.current;
        const pr = now?.progress ?? progressRef.current;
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
        if (mode !== 'sriyantra') group.rotation.x = 0;
        const s = group.scale.x + (target - group.scale.x) * near;
        group.scale.setScalar(s);

        if (mode === 'orb') {
          group.rotation.y += (run ? 0.0035 : 0.0012) * steps;
          ring.rotation.z += 0.004 * steps;
          outerHalo.rotation.z -= 0.003 * steps;
          shell.rotation.x = t * 0.12;
          shell.rotation.y = t * 0.18;
        } else if (mode === 'trataka') {
          group.rotation.y = Math.sin(t * 0.5) * 0.14;
          // Almost still, as a flame for trataka should be
          flame.scale.set(1 + Math.sin(t * 5) * 0.015, 1 + Math.sin(t * 3.7) * 0.03, 1);
          flame.rotation.z = Math.sin(t * 1.3) * 0.02;
          glowMat.opacity = 0.5 + Math.sin(t * 2.3) * 0.06;
          tratakaHalo.rotation.z = t * 0.25;
        } else if (mode === 'sriyantra') {
          // Turns a little to both sides, never round to its back
          group.rotation.y = Math.sin(t * 0.35) * 0.28;
          group.rotation.x = Math.sin(t * 0.27) * 0.12;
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
        coreMat.color.lerp(targetColor, blend);
        coreMat.emissive.lerp(targetEmissive, blend);
        ringMat.color.lerp(targetRing, blend);
        rim.color.lerp(targetRing, blend);

        coreMat.emissiveIntensity = 0.45 + Math.sin(t * (ph === 'hold' || ph === 'holdEmpty' ? 4.5 : 2.2)) * 0.18;

        // Live twinkling stars, and now and then a shooting star
        starLayerA.mat.opacity = 0.56 + 0.34 * Math.sin(t * 1.9);
        starLayerB.mat.opacity = 0.5 + 0.36 * Math.cos(t * 1.45 + 1.1);
        starLayerFlares.mat.opacity = 0.62 + 0.36 * Math.sin(t * 2.7 + 0.4);
        starLayerFlares.mat.size = 0.32 + 0.08 * Math.sin(t * 2.3);
        starLayerA.pts.rotation.y = Math.sin(t * 0.05) * 0.04;
        starLayerB.pts.rotation.z = t * 0.008;
        starLayerFlares.pts.rotation.z = -t * 0.006;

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
      endLoop = loopWhileSeen(host, render, sceneGapMs());
      ro = new ResizeObserver(() => {
        const nw = host.clientWidth;
        const nh = host.clientHeight;
        if (nw > 0 && nh > 0) {
          renderer!.setSize(nw, nh, false);
          camera.aspect = nw / nh;
          camera.position.z = cameraDistance(nw / nh);
          camera.updateProjectionMatrix();
        }
      });
      ro.observe(host);
    } catch {
      setFailed(true);
    }
    return () => {
      endLoop?.();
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
      releaseGl(renderer);
    };
  }, []);

  return (
    <div ref={hostRef} className={`relative w-full ${className}`}>
      {failed && (
        <div className="absolute left-1/2 top-1/2 h-40 w-40 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle_at_50%_40%,rgba(255,215,0,0.5),rgba(56,189,248,0.18)_55%,transparent_75%)]" />
      )}
    </div>
  );
};
