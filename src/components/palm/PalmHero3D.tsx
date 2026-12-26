import { getSafePixelRatio } from '../../core/ui/appearance';
import { loopWhileSeen } from '../../core/perf/frameLoop';
import { releaseGl, sceneGapMs } from '../../core/perf/webgl';
import React, { useRef, useState, useEffect } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RekhaKey, ParvatKey, PalmLang, HastaType } from './palmShastra1';
import type { PalmHand } from './palmReading';
import { evenPath, LINE_PATH, lineParts, MOUNT_AT } from './palmGeometry';
import { Hand } from 'lucide-react';

/** The small view buttons on the 3D hand keep their look; an invisible frame makes each one about 44 px tall to tap. */
const HUD_HIT = "relative before:absolute before:-inset-x-0.5 before:-inset-y-3 before:content-['']";

export function usePalmCamera(videoRef: React.RefObject<HTMLVideoElement>, lang?: string) {
  const [on, setOn] = useState(false);
  const [err, setErr] = useState('');
  const start = async () => {
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } });
      const v = videoRef.current;
      if (!v) return;
      v.srcObject = s;
      await v.play();
      setOn(true);
      setErr('');
    } catch {
      setErr(
        lang === 'or'
          ? 'କ୍ୟାମେରା ବନ୍ଦ — ଫଟୋ ଅପଲୋଡ୍ ବ୍ୟବହାର କରନ୍ତୁ।'
          : lang === 'hi'
          ? 'कैमरा बंद — फोटो अपलोड उपयोग करें।'
          : 'Camera blocked — use photo upload.'
      );
    }
  };
  const stop = () => {
    const v = videoRef.current as HTMLVideoElement | null;
    const s = v?.srcObject as MediaStream | undefined;
    s?.getTracks().forEach((t) => t.stop());
    if (v) v.srcObject = null;
    setOn(false);
  };
  return { on, err, start, stop };
}

export interface Palm3DProps {
  mounts: Record<string, { level: string; marks?: string[] }>;
  lines: Record<string, { conf?: number; visible: string; length?: string; depth?: string }>;
  scanning?: boolean;
  hasData?: boolean;
  hasta?: HastaType;
  /** The model is a right hand; a left one is its mirror picture. */
  hand?: PalmHand;
  selectedElement?: { type: 'rekha' | 'parvat'; key: string } | null;
  onSelectElement?: (el: { type: 'rekha' | 'parvat'; key: string }) => void;
  lang?: PalmLang;
  heightClass?: string;
  canUsePro3D?: boolean;
  onRequestUnlock3D?: () => void;
}

type VisualMode = 'skin' | 'relief' | 'holo';
type ViewPreset = 'front' | 'relief' | 'dorsal';

interface MountMeta3D {
  color: string;
  symbol: string;
  nameOr: string;
  nameHi: string;
  nameEn: string;
}

// Names and colours; where each one lies on the hand stands in palmGeometry.ts
const MOUNT_META_3D: Record<ParvatKey, MountMeta3D> = {
  guru: {
    color: '#eab308',
    symbol: '♃',
    nameOr: 'ଗୁରୁ ପର୍ବତ',
    nameHi: 'गुरु पर्वत',
    nameEn: 'Jupiter Mount',
  },
  shani: {
    color: '#38bdf8',
    symbol: '♄',
    nameOr: 'ଶନି ପର୍ବତ',
    nameHi: 'शनि पर्वत',
    nameEn: 'Saturn Mount',
  },
  surya: {
    color: '#f59e0b',
    symbol: '☉',
    nameOr: 'ସୂର୍ଯ୍ୟ ପର୍ବତ',
    nameHi: 'सूर्य पर्वत',
    nameEn: 'Sun Mount',
  },
  budha: {
    color: '#10b981',
    symbol: '☿',
    nameOr: 'ବୁଧ ପର୍ବତ',
    nameHi: 'बुध पर्वत',
    nameEn: 'Mercury Mount',
  },
  mangalPos: {
    color: '#ef4444',
    symbol: '♂+',
    nameOr: 'ଉପର ମଙ୍ଗଳ',
    nameHi: 'ऊपरी मंगल',
    nameEn: 'Upper Mars',
  },
  mangalNeg: {
    color: '#f97316',
    symbol: '♂-',
    nameOr: 'ତଳ ମଙ୍ଗଳ',
    nameHi: 'निचला मंगल',
    nameEn: 'Lower Mars',
  },
  chandra: {
    color: '#c084fc',
    symbol: '☽',
    nameOr: 'ଚନ୍ଦ୍ର ପର୍ବତ',
    nameHi: 'चन्द्र पर्वत',
    nameEn: 'Moon Mount',
  },
  shukra: {
    color: '#f43f5e',
    symbol: '♀',
    nameOr: 'ଶୁକ୍ର ପର୍ବତ',
    nameHi: 'शुक्र पर्वत',
    nameEn: 'Venus Mount',
  },
  ketuRahu: {
    color: '#94a3b8',
    symbol: '☊',
    nameOr: 'ହାତର ମଝି',
    nameHi: 'हथेली का बीच',
    nameEn: 'Centre of the palm',
  },
};

const REKHA_META_3D: Record<
  RekhaKey,
  { color: string; nameOr: string; nameHi: string; nameEn: string }
> = {
  ayu: {
    color: '#f59e0b',
    nameOr: 'ଜୀବନ ରେଖା',
    nameHi: 'जीवन रेखा',
    nameEn: 'Life Line',
  },
  buddhi: {
    color: '#10b981',
    nameOr: 'ମସ୍ତିଷ୍କ ରେଖା',
    nameHi: 'मस्तिष्क रेखा',
    nameEn: 'Head Line',
  },
  hridaya: {
    color: '#f43f5e',
    nameOr: 'ହୃଦୟ ରେଖା',
    nameHi: 'हृदय रेखा',
    nameEn: 'Heart Line',
  },
  bhagya: {
    color: '#38bdf8',
    nameOr: 'ଭାଗ୍ୟ ରେଖା',
    nameHi: 'भाग्य रेखा',
    nameEn: 'Fate Line',
  },
  surya: {
    color: '#fbbf24',
    nameOr: 'ସୂର୍ଯ୍ୟ ରେଖା',
    nameHi: 'सूर्य रेखा',
    nameEn: 'Sun Line',
  },
  vivaha: {
    color: '#fb7185',
    nameOr: 'ବିବାହ ରେଖା',
    nameHi: 'विवाह रेखा',
    nameEn: 'Marriage Line',
  },
  swasthya: {
    color: '#06b6d4',
    nameOr: 'ବୁଧ ରେଖା',
    nameHi: 'बुध रेखा',
    nameEn: 'Mercury Line',
  },
};

function makeCompactGlyphSprite(symbol: string, hexColor: string): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 96;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 96, 96);
    ctx.fillStyle = 'rgba(7, 10, 24, 0.84)';
    ctx.strokeStyle = hexColor;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(48, 48, 36, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.font = 'bold 34px "Noto Sans Oriya", "Noto Sans Devanagari", sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(symbol, 48, 50);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, opacity: 0.92 });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(0.16, 0.16, 1);
  return sprite;
}

export const Palm3D: React.FC<Palm3DProps> = ({
  mounts,
  lines,
  scanning = false,
  hasData = true,
  hasta = 'akasha',
  hand = 'right',
  selectedElement = null,
  onSelectElement,
  lang = 'or',
  heightClass = 'h-[400px] sm:h-[440px]',
  canUsePro3D = true,
  onRequestUnlock3D,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const holderRef = useRef<HTMLDivElement>(null);
  const [visualMode, setVisualMode] = useState<VisualMode>('skin');
  const [autoOrbit, setAutoOrbit] = useState(true);
  const [showLabels, setShowLabels] = useState(false);
  const [showOverlayLines, setShowOverlayLines] = useState(true);
  const [viewPreset, setViewPreset] = useState<ViewPreset>('front');
  const [hoveredInfo, setHoveredInfo] = useState<{ label: string; color: string } | null>(null);
  const [meshLoaded, setMeshLoaded] = useState(false);
  // No WebGL on this phone: a still drawing and a line in place of the 3D hand (not an endless
  // "loading" pill).
  const [glFailed, setGlFailed] = useState(false);

  const mountsRef = useRef(mounts);
  const linesRef = useRef(lines);
  const scanningRef = useRef(scanning);
  const hasDataRef = useRef(hasData);
  const hastaRef = useRef(hasta);
  const handRef = useRef(hand);
  const selectedRef = useRef(selectedElement);
  const modeRef = useRef<VisualMode>(visualMode);
  const orbitRef = useRef(autoOrbit);
  const labelsRef = useRef(showLabels);
  const linesToggleRef = useRef(showOverlayLines);
  const presetRef = useRef<ViewPreset>(viewPreset);
  const langRef = useRef<PalmLang>(lang);
  const onSelectRef = useRef(onSelectElement);

  useEffect(() => { mountsRef.current = mounts; }, [mounts]);
  useEffect(() => { linesRef.current = lines; }, [lines]);
  useEffect(() => { scanningRef.current = scanning; }, [scanning]);
  useEffect(() => { hasDataRef.current = hasData; }, [hasData]);
  useEffect(() => { hastaRef.current = hasta; }, [hasta]);
  useEffect(() => { handRef.current = hand; }, [hand]);
  useEffect(() => { selectedRef.current = selectedElement; }, [selectedElement]);
  useEffect(() => { modeRef.current = visualMode; }, [visualMode]);
  useEffect(() => { orbitRef.current = autoOrbit; }, [autoOrbit]);
  useEffect(() => { labelsRef.current = showLabels; }, [showLabels]);
  useEffect(() => { linesToggleRef.current = showOverlayLines; }, [showOverlayLines]);
  useEffect(() => { presetRef.current = viewPreset; }, [viewPreset]);
  useEffect(() => { langRef.current = lang; }, [lang]);
  useEffect(() => { onSelectRef.current = onSelectElement; }, [onSelectElement]);

  const tx = (or: string, hi: string, en: string) => (lang === 'or' ? or : lang === 'hi' ? hi : en);

  useEffect(() => {
    const holder = holderRef.current;
    const container = containerRef.current;
    if (!holder || !container) return;
    // A canvas of its own for every run: releaseGl takes the canvas and its context away with it
    const canvas = document.createElement('canvas');
    canvas.className = 'block h-full w-full touch-none';
    holder.appendChild(canvas);

    const width = container.clientWidth || 520;
    const height = container.clientHeight || 420;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, width / height, 0.1, 100);
    camera.position.set(0, 0.06, 5.35);

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
      renderer.setPixelRatio(getSafePixelRatio(2));
      renderer.setSize(width, height);
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.06;
      renderer.outputColorSpace = THREE.SRGBColorSpace;
    } catch {
      setGlFailed(true);
      return;
    }

    // Photoreal Portrait Studio 3-Point + Warm Subsurface Fill Lighting
    const hemiLight = new THREE.HemisphereLight(0xfff6ee, 0x2a1a24, 1.32);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff4e8, 1.25);
    keyLight.position.set(2.2, 2.8, 5.2);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xcbe0ff, 0.58);
    fillLight.position.set(-3.2, 0.6, 3.0);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xfbbf24, 0.95);
    rimLight.position.set(-1.5, 2.2, -4.5);
    scene.add(rimLight);

    const warmBounce = new THREE.PointLight(0xff8e6c, 0.34, 7);
    warmBounce.position.set(0.2, -0.6, 2.2);
    scene.add(warmBounce);

    // Subtle sacred astrolabe ambient ring behind hand
    const auraGroup = new THREE.Group();
    auraGroup.position.set(0, 0.0, -1.25);
    const outerRing = new THREE.Mesh(
      new THREE.RingGeometry(1.52, 1.54, 96),
      new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.16, side: THREE.DoubleSide })
    );
    const innerRing = new THREE.Mesh(
      new THREE.RingGeometry(1.20, 1.215, 96),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.11, side: THREE.DoubleSide })
    );
    auraGroup.add(outerRing, innerRing);
    scene.add(auraGroup);

    // Ambient cosmic dust
    const starCount = 80;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      starPos[i * 3] = (Math.random() - 0.5) * 9.0;
      starPos[i * 3 + 1] = (Math.random() - 0.5) * 7.0;
      starPos[i * 3 + 2] = -2.0 - Math.random() * 2.5;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const starMat = new THREE.PointsMaterial({ color: 0xfde68a, size: 0.024, transparent: true, opacity: 0.38 });
    scene.add(new THREE.Points(starGeo, starMat));

    const handGroup = new THREE.Group();
    handGroup.position.set(0, -0.09, 0);
    handGroup.scale.x = handRef.current === 'left' ? -1 : 1;
    scene.add(handGroup);

    // === LOAD REAL PHOTOREALISTIC HUMAN PALM & DORSAL TEXTURES ===
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const texLoader = new THREE.TextureLoader();

    const palmTex = texLoader.load('/textures/palm_front_real.jpg');
    palmTex.colorSpace = THREE.SRGBColorSpace;
    palmTex.anisotropy = Math.min(8, maxAniso);
    palmTex.wrapS = THREE.ClampToEdgeWrapping;
    palmTex.wrapT = THREE.ClampToEdgeWrapping;

    const backTex = texLoader.load('/textures/hand_back_real.jpg');
    backTex.colorSpace = THREE.SRGBColorSpace;
    backTex.anisotropy = Math.min(8, maxAniso);
    backTex.wrapS = THREE.ClampToEdgeWrapping;
    backTex.wrapT = THREE.ClampToEdgeWrapping;

    // Custom Seamless Bi-Planar Photorealistic Human Skin Shader on MeshPhysicalMaterial!
    const shaderUniforms = {
      uPalmTex: { value: palmTex },
      uBackTex: { value: backTex },
      uOrthoHalf: { value: 1.32 },
      uVisualMode: { value: 0.0 }, // 0 = Real Skin Photo, 1 = Bronze Sculpt Relief, 2 = Holo
    };

    const skinMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(0xffffff),
      roughness: 0.78,
      metalness: 0.0,
      clearcoat: 0.0,
      sheen: 0.38,
      sheenColor: new THREE.Color(0xffc8aa),
      sheenRoughness: 0.85,
    });

    skinMat.onBeforeCompile = (shader) => {
      shader.uniforms.uPalmTex = shaderUniforms.uPalmTex;
      shader.uniforms.uBackTex = shaderUniforms.uBackTex;
      shader.uniforms.uOrthoHalf = shaderUniforms.uOrthoHalf;
      shader.uniforms.uVisualMode = shaderUniforms.uVisualMode;

      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
           varying vec3 vObjPos;
           varying vec3 vObjNorm;`
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
           vObjPos = position;
           vObjNorm = normalize(normal);`
        );

      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
           uniform sampler2D uPalmTex;
           uniform sampler2D uBackTex;
           uniform float uOrthoHalf;
           uniform float uVisualMode;
           varying vec3 vObjPos;
           varying vec3 vObjNorm;`
        )
        .replace(
          '#include <map_fragment>',
          `#include <map_fragment>
           if (uVisualMode < 0.5) {
             // Exact 1:1 orthographic bi-planar projection of REAL human palm & dorsal photographs
             vec2 uvFront = clamp(vec2((vObjPos.x + uOrthoHalf) / (2.0 * uOrthoHalf), (vObjPos.y + uOrthoHalf) / (2.0 * uOrthoHalf)), 0.002, 0.998);
             vec2 uvBack  = clamp(vec2((-vObjPos.x + uOrthoHalf) / (2.0 * uOrthoHalf), (vObjPos.y + uOrthoHalf) / (2.0 * uOrthoHalf)), 0.002, 0.998);

             vec3 frontCol = texture2D(uPalmTex, uvFront).rgb;
             vec3 backCol  = texture2D(uBackTex, uvBack).rgb;

             // Seamless smooth blend across the rounded anatomical edges of palm & fingers
             float frontWeight = smoothstep(-0.22, 0.22, vObjNorm.z);
             vec3 realSkin = mix(backCol, frontCol, frontWeight);

             // Subtle micro-contrast relief accent from actual dermal creases/pores/knuckles
             float eps = 0.0014;
             float lC = dot(realSkin, vec3(0.299, 0.587, 0.114));
             vec3 sRight = mix(
               texture2D(uBackTex, uvBack + vec2(eps, 0.0)).rgb,
               texture2D(uPalmTex, uvFront + vec2(eps, 0.0)).rgb,
               frontWeight
             );
             vec3 sUp = mix(
               texture2D(uBackTex, uvBack + vec2(0.0, eps)).rgb,
               texture2D(uPalmTex, uvFront + vec2(0.0, eps)).rgb,
               frontWeight
             );
             float microRelief = (lC - 0.5 * (dot(sRight, vec3(0.299, 0.587, 0.114)) + dot(sUp, vec3(0.299, 0.587, 0.114)))) * 0.55;
             realSkin = clamp(realSkin + vec3(microRelief), 0.0, 1.0);

             // Subtle warm studio vignette fade at the very bottom wrist cutoff rim (y < -1.03)
             float wristRim = smoothstep(-1.14, -1.00, vObjPos.y);
             realSkin *= mix(0.42, 1.0, wristRim);

             diffuseColor.rgb = realSkin;
           }`
        );
    };

    // === STATE FOR REAL-TIME SCULPT MORPHING, RAYCAST-SNAPPED REKHAS & MOUNT PINS ===
    let handMesh: THREE.Mesh | null = null;
    let basePositions: Float32Array | null = null;
    let baseNormals: Float32Array | null = null;

    const currentMountScales: Record<ParvatKey, number> = {
      guru: 1, shani: 1, surya: 1, budha: 1,
      mangalPos: 1, mangalNeg: 1, chandra: 1, shukra: 1, ketuRahu: 1,
    };

    const clickableMeshes: THREE.Object3D[] = [];
    const mountNodes: {
      key: ParvatKey;
      core: THREE.Mesh;
      ring: THREE.Mesh;
      hit: THREE.Mesh;
      glyph: THREE.Sprite;
      coreMat: THREE.MeshStandardMaterial;
      ringMat: THREE.MeshBasicMaterial;
      x: number;
      y: number;
      baseZ: number;
    }[] = [];

    /** One line: its places on the skin, the pieces drawn now, and an unseen thicker one to tap. */
    const rekhaNodes: {
      key: RekhaKey;
      at: THREE.Vector3[];
      pieces: THREE.Group;
      mat: THREE.MeshStandardMaterial;
      auraMat: THREE.MeshBasicMaterial;
      baseColor: string;
      drawn: string;
    }[] = [];

    /** How far the skin stands out here for the levels of the mounts. */
    const bulge = (x: number, y: number) => {
      let dz = 0;
      for (const k of Object.keys(MOUNT_AT) as ParvatKey[]) {
        const delta = currentMountScales[k] - 1;
        if (Math.abs(delta) < 0.002) continue;
        const m = MOUNT_AT[k];
        const q = ((x - m.x) ** 2 + (y - m.y) ** 2) / (m.r * 1.15) ** 2;
        if (q < 6) dz += delta * 0.055 * Math.exp(-q);
      }
      return dz;
    };

    const applyPalmSculpt = () => {
      if (!handMesh || !basePositions || !baseNormals) return;
      const geo = handMesh.geometry;
      const posAttr = geo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < posAttr.count; i++) {
        const by = basePositions[i * 3 + 1];
        const nz = baseNormals[i * 3 + 2];
        if (nz > 0.25 && by < 0.38 && by > -0.95) {
          posAttr.setZ(i, basePositions[i * 3 + 2] + bulge(basePositions[i * 3], by) * Math.min(1, (nz - 0.25) / 0.45));
        }
      }
      posAttr.needsUpdate = true;
      geo.computeVertexNormals();
    };

    /** Draws a line as the reading says: shorter, thinner or in two pieces, always on the skin. */
    const drawRekha = (node: (typeof rekhaNodes)[number], o: { visible: string; length?: string; depth?: string }, big: boolean) => {
      for (const m of node.pieces.children) (m as THREE.Mesh).geometry.dispose();
      node.pieces.clear();
      const r = (o.depth === 'deep' ? 0.0125 : o.depth === 'shallow' ? 0.007 : 0.0095) * (big ? 1.25 : 1);
      for (const [a, b] of lineParts(o)) {
        const last = node.at.length - 1;
        const pts = node.at.slice(Math.round(a * last), Math.round(b * last) + 1).map((p) => new THREE.Vector3(p.x, p.y, p.z + bulge(p.x, p.y)));
        if (pts.length < 3) continue;
        const curve = new THREE.CatmullRomCurve3(pts);
        node.pieces.add(new THREE.Mesh(new THREE.TubeGeometry(curve, pts.length * 2, r, 8, false), node.mat), new THREE.Mesh(new THREE.TubeGeometry(curve, pts.length, r * 2.2, 8, false), node.auraMat));
      }
    };

    // === LOAD REAL ANATOMICAL LOOP-SUBDIVIDED HUMAN RIGHT HAND GLB ===
    let isDisposed = false;
    const loader = new GLTFLoader();
    loader.load('/models/human_hand_right.glb', (gltf) => {
      if (isDisposed) return;
      let foundMesh: THREE.Mesh | null = null;
      gltf.scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh && !foundMesh) {
          foundMesh = obj as THREE.Mesh;
        }
      });
      if (!foundMesh) return;

      handMesh = foundMesh as THREE.Mesh;
      handMesh.material = skinMat;
      handMesh.geometry.computeVertexNormals();
      const posAttr = handMesh.geometry.attributes.position as THREE.BufferAttribute;
      const normAttr = handMesh.geometry.attributes.normal as THREE.BufferAttribute;
      basePositions = new Float32Array(posAttr.array as Float32Array);
      baseNormals = new Float32Array(normAttr.array as Float32Array);

      // Rays straight down on the palm give the height of every mount and line. The hand is not in its turning,
      // floating group yet: measured inside it, everything lay about 0.1 units too low.
      handMesh.removeFromParent();
      handMesh.updateMatrixWorld(true);
      const surfRay = new THREE.Raycaster();
      const rayDir = new THREE.Vector3(0, 0, -1);
      const rayOrigin = new THREE.Vector3();

      const snapToPalmZ = (x: number, y: number, lift: number): number => {
        if (!handMesh) return 0.14 + lift;
        rayOrigin.set(x, y, 2.0);
        surfRay.set(rayOrigin, rayDir);
        const hits = surfRay.intersectObject(handMesh, false);
        if (hits.length > 0) {
          return hits[0].point.z + lift;
        }
        return 0.12 + lift;
      };

      // Build 9 surface-snapped Planetary Mount pins
      (Object.keys(MOUNT_META_3D) as ParvatKey[]).forEach((key) => {
        const meta = MOUNT_META_3D[key];
        const at = MOUNT_AT[key];
        const baseZ = snapToPalmZ(at.x, at.y, 0.014);

        const coreMat = new THREE.MeshStandardMaterial({
          color: meta.color,
          emissive: meta.color,
          emissiveIntensity: 0.55,
          roughness: 0.25,
          metalness: 0.35,
          transparent: true,
          opacity: 0.65,
        });
        const core = new THREE.Mesh(new THREE.SphereGeometry(0.017, 14, 14), coreMat);
        core.position.set(at.x, at.y, baseZ);

        const ringMat = new THREE.MeshBasicMaterial({
          color: meta.color,
          transparent: true,
          opacity: 0.32,
          side: THREE.DoubleSide,
        });
        const ring = new THREE.Mesh(new THREE.RingGeometry(0.028, 0.038, 28), ringMat);
        ring.position.set(at.x, at.y, baseZ + 0.002);

        const hit = new THREE.Mesh(
          new THREE.SphereGeometry(0.105, 10, 10),
          new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
        );
        hit.position.set(at.x, at.y, baseZ + 0.015);
        hit.userData = { type: 'parvat', key };
        clickableMeshes.push(hit);

        const glyph = makeCompactGlyphSprite(meta.symbol, meta.color);
        glyph.position.set(at.x, at.y + 0.06, baseZ + 0.065);
        glyph.visible = false;

        handGroup.add(core, ring, hit, glyph);
        mountNodes.push({ key, core, ring, hit, glyph, coreMat, ringMat, x: at.x, y: at.y, baseZ });
      });

      // The seven lines, each on its real crease
      (Object.keys(REKHA_META_3D) as RekhaKey[]).forEach((key) => {
        const cfg = REKHA_META_3D[key];
        const at = evenPath(LINE_PATH[key], 61).map(([x, y]) => new THREE.Vector3(x, y, snapToPalmZ(x, y, 0.008)));
        const mat = new THREE.MeshStandardMaterial({ color: cfg.color, emissive: cfg.color, emissiveIntensity: 0.65, roughness: 0.25, metalness: 0.2, transparent: true, opacity: 0.85 });
        const auraMat = new THREE.MeshBasicMaterial({ color: cfg.color, transparent: true, opacity: 0, depthWrite: false });
        const hit = new THREE.Mesh(
          new THREE.TubeGeometry(new THREE.CatmullRomCurve3(at), 40, 0.034, 6, false),
          new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
        );
        hit.userData = { type: 'rekha', key };
        clickableMeshes.push(hit);
        const pieces = new THREE.Group();
        handGroup.add(pieces, hit);
        rekhaNodes.push({ key, at, pieces, mat, auraMat, baseColor: cfg.color, drawn: '' });
      });

      handGroup.add(handMesh);
      setMeshLoaded(true);
    });

    // === SCANNING PLANE (picture only) ===
    const scanBeam = new THREE.Mesh(
      new THREE.PlaneGeometry(2.1, 0.028),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.85, side: THREE.DoubleSide })
    );
    scanBeam.position.set(0, 0, 0.48);
    scanBeam.visible = false;
    handGroup.add(scanBeam);

    // === INTERACTION: 360° ORBIT DRAG + WHEEL ZOOM + RAYCAST HOVER/CLICK ===
    let isDragging = false;
    let movedDistance = 0;
    let prevX = 0;
    let prevY = 0;
    let userRotY = 0;
    let userRotX = 0;
    let targetZoom = 5.35;

    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();

    const getLocalizedNodeInfo = (type: 'parvat' | 'rekha', key: string): { label: string; color: string } | null => {
      const L = langRef.current;
      if (type === 'parvat') {
        const m = MOUNT_META_3D[key as ParvatKey];
        if (!m) return null;
        return { label: `${m.symbol} ${L === 'or' ? m.nameOr : L === 'hi' ? m.nameHi : m.nameEn}`, color: m.color };
      }
      const r = REKHA_META_3D[key as RekhaKey];
      if (!r) return null;
      return { label: L === 'or' ? r.nameOr : L === 'hi' ? r.nameHi : r.nameEn, color: r.color };
    };

    const getPointerCoords = (e: MouseEvent | TouchEvent) => {
      const rect = canvas.getBoundingClientRect();
      const clientX = 'touches' in e ? e.touches[0]?.clientX ?? 0 : e.clientX;
      const clientY = 'touches' in e ? e.touches[0]?.clientY ?? 0 : e.clientY;
      return { clientX, clientY, rect };
    };

    const onPointerDown = (e: MouseEvent | TouchEvent) => {
      const { clientX, clientY } = getPointerCoords(e);
      isDragging = true;
      movedDistance = 0;
      prevX = clientX;
      prevY = clientY;
    };

    const onPointerMove = (e: MouseEvent | TouchEvent) => {
      const { clientX, clientY, rect } = getPointerCoords(e);
      if (isDragging) {
        const dx = clientX - prevX;
        const dy = clientY - prevY;
        movedDistance += Math.abs(dx) + Math.abs(dy);
        userRotY += dx * 0.0085;
        userRotX = Math.max(-0.95, Math.min(0.95, userRotX + dy * 0.0085));
        prevX = clientX;
        prevY = clientY;
      } else if (!('touches' in e) && rect.width > 0 && rect.height > 0 && clickableMeshes.length > 0) {
        mouse.x = ((clientX - rect.left) / rect.width) * 2 - 1;
        mouse.y = -((clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(mouse, camera);
        const hits = raycaster.intersectObjects(clickableMeshes, false);
        if (hits.length > 0) {
          const ud = hits[0].object.userData as { type: 'parvat' | 'rekha'; key: string };
          setHoveredInfo(getLocalizedNodeInfo(ud.type, ud.key));
          canvas.style.cursor = 'pointer';
        } else {
          setHoveredInfo(null);
          canvas.style.cursor = 'grab';
        }
      }
    };

    const onPointerUp = (e: MouseEvent | TouchEvent) => {
      if (isDragging && movedDistance < 8 && !('touches' in e) && clickableMeshes.length > 0) {
        const rect = canvas.getBoundingClientRect();
        mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(mouse, camera);
        const hits = raycaster.intersectObjects(clickableMeshes, false);
        if (hits.length > 0) {
          const ud = hits[0].object.userData as { type: 'rekha' | 'parvat'; key: string };
          onSelectRef.current?.({ type: ud.type, key: ud.key });
        }
      }
      isDragging = false;
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      targetZoom = Math.max(2.9, Math.min(6.2, targetZoom + e.deltaY * 0.003));
    };

    canvas.addEventListener('mousedown', onPointerDown);
    window.addEventListener('mousemove', onPointerMove);
    window.addEventListener('mouseup', onPointerUp);
    canvas.addEventListener('touchstart', onPointerDown, { passive: true });
    window.addEventListener('touchmove', onPointerMove, { passive: true });
    window.addEventListener('touchend', onPointerUp);
    canvas.addEventListener('wheel', onWheel, { passive: false });

    // === ANIMATION LOOP ===
    const clock = new THREE.Clock();
    let before = 0;

    const animate = (at = performance.now()) => {
      const elapsed = clock.getElapsedTime();
      // Written for 60 pictures a second: a picture that comes later goes as many steps at once
      const steps = before ? Math.min(6, (at - before) / (1000 / 60)) : 1;
      before = at;
      const k = (perFrame: number) => 1 - Math.pow(1 - perFrame, steps);

      camera.position.z += (targetZoom - camera.position.z) * k(0.08);
      outerRing.rotation.z = elapsed * 0.08;
      innerRing.rotation.z = -elapsed * 0.11;

      // Subtle elemental proportion reflection when real scan/manual data active
      const activeData = hasDataRef.current;
      const hType = hastaRef.current;
      const targetScaleX = !activeData ? 1.0 : hType === 'prithvi' ? 1.05 : hType === 'jala' ? 0.95 : 1.0;
      const targetScaleY = !activeData ? 1.0 : hType === 'agni' || hType === 'jala' ? 1.04 : hType === 'prithvi' ? 0.97 : 1.0;
      const side = handRef.current === 'left' ? -1 : 1;
      const wide = Math.abs(handGroup.scale.x);
      handGroup.scale.x = side * (wide + (targetScaleX - wide) * k(0.06));
      handGroup.scale.y += (targetScaleY - handGroup.scale.y) * k(0.06);

      // Visual Shader Modes: Real Photographic Skin vs Sculpted Bronze Relief vs glow view
      const mode = modeRef.current;
      if (mode === 'holo') {
        shaderUniforms.uVisualMode.value = 2.0;
        skinMat.wireframe = true;
        skinMat.color.setHex(0x38bdf8);
        skinMat.emissive.setHex(0x075985);
        skinMat.emissiveIntensity = 0.85;
        skinMat.roughness = 0.35;
        skinMat.metalness = 0.25;
        skinMat.transparent = true;
        skinMat.opacity = 0.45;
      } else if (mode === 'relief') {
        shaderUniforms.uVisualMode.value = 1.0;
        skinMat.wireframe = false;
        skinMat.color.setHex(0xd4a373);
        skinMat.emissive.setHex(0x221206);
        skinMat.emissiveIntensity = 0.22;
        skinMat.roughness = 0.36;
        skinMat.metalness = 0.52;
        skinMat.transparent = false;
        skinMat.opacity = 1.0;
      } else {
        shaderUniforms.uVisualMode.value = 0.0;
        skinMat.wireframe = false;
        skinMat.color.setHex(0xffffff);
        skinMat.emissive.setHex(0x160804);
        skinMat.emissiveIntensity = 0.08;
        skinMat.roughness = 0.80;
        skinMat.metalness = 0.0;
        skinMat.transparent = false;
        skinMat.opacity = 1.0;
      }

      // Real-time subtle 3D palmar mount elevation morphing
      const currentMounts = mountsRef.current;
      let needsSculpt = false;
      (Object.keys(MOUNT_META_3D) as ParvatKey[]).forEach((mount) => {
        const level = activeData ? currentMounts[mount]?.level || 'normal' : 'normal';
        const targetMult = level === 'raised' ? 1.55 : level === 'depressed' ? 0.55 : level === 'flat' ? 0.8 : 1.0;
        const diff = targetMult - currentMountScales[mount];
        if (Math.abs(diff) > 0.004) {
          currentMountScales[mount] += diff * k(0.1);
          needsSculpt = true;
        }
      });
      if (needsSculpt) applyPalmSculpt();
      const shape = (Object.keys(currentMountScales) as ParvatKey[]).map((mount) => currentMountScales[mount].toFixed(2)).join();

      // View Presets
      const preset = presetRef.current;
      const targetPresetX = preset === 'relief' ? -0.44 : preset === 'dorsal' ? -0.04 : 0.0;
      const targetPresetY = preset === 'relief' ? 0.48 * side : preset === 'dorsal' ? Math.PI : 0.0;

      if (!isDragging) {
        const orbitOffset = orbitRef.current ? Math.sin(elapsed * 0.48) * 0.16 : 0;
        handGroup.rotation.y += (targetPresetY + userRotY + orbitOffset - handGroup.rotation.y) * k(0.08);
        handGroup.rotation.x += (targetPresetX + userRotX - handGroup.rotation.x) * k(0.08);
        handGroup.position.y = -0.09 + Math.sin(elapsed * 1.3) * 0.014;
      } else {
        handGroup.rotation.y = targetPresetY + userRotY;
        handGroup.rotation.x = targetPresetX + userRotX;
      }

      // Update Mount Pins
      const sel = selectedRef.current;
      const labelsOn = labelsRef.current;
      const linesOn = linesToggleRef.current;
      mountNodes.forEach(({ key, core, ring, hit, glyph, coreMat, ringMat, baseZ, x, y }) => {
        const level = activeData ? currentMounts[key]?.level || 'normal' : 'normal';
        const isSelected = sel?.type === 'parvat' && sel?.key === key;
        const elevLift = bulge(x, y);

        core.position.z = baseZ + elevLift;
        ring.position.z = baseZ + elevLift + 0.002;
        hit.position.z = baseZ + elevLift + 0.015;
        glyph.position.z = baseZ + elevLift + 0.065;
        glyph.visible = labelsOn;

        // Keep real human palm completely clean & natural when unscanned unless Pins toggled or hovered/selected!
        const showPin = isSelected || labelsOn || (activeData && linesOn);
        core.visible = showPin;
        ring.visible = showPin;

        const baseScale = isSelected ? 1.45 : level === 'raised' && activeData ? 1.15 : 0.82;
        const pulse = 1 + Math.sin(elapsed * 3.0 + x * 3) * (isSelected ? 0.16 : 0.06);
        core.scale.setScalar(baseScale * pulse);
        ring.scale.setScalar(isSelected ? 1.65 : level === 'raised' && activeData ? 1.2 : 0.85);
        ring.rotation.z = elapsed * (isSelected ? 1.8 : 0.45);

        coreMat.opacity = isSelected ? 0.95 : level === 'raised' && activeData ? 0.85 : 0.45;
        coreMat.emissiveIntensity = isSelected ? 1.35 : level === 'raised' && activeData ? 0.8 : 0.35;
        ringMat.opacity = isSelected ? 0.88 : level === 'raised' && activeData ? 0.55 : 0.22;
      });

      // The lines
      const currentLines = linesRef.current;
      rekhaNodes.forEach((node) => {
        const { key, mat, auraMat } = node;
        const isSelected = sel?.type === 'rekha' && sel?.key === key;
        node.pieces.visible = linesOn || isSelected;
        if (!node.pieces.visible) return;
        // Nothing read yet: only a breath of colour over the real creases of the photo
        const o = activeData ? currentLines[key] ?? { visible: 'absent' } : { visible: 'clear', length: 'long', depth: 'medium' };
        const now = `${o.visible}|${o.length}|${o.depth}|${isSelected}|${shape}`;
        if (now !== node.drawn) {
          node.drawn = now;
          drawRekha(node, o, isSelected);
        }
        if (!activeData && !isSelected) {
          mat.opacity = mode === 'holo' ? 0.65 : 0.22;
          mat.emissiveIntensity = mode === 'holo' ? 0.85 : 0.25;
          auraMat.opacity = 0;
          return;
        }
        const faint = o.visible === 'faint';
        mat.opacity = isSelected ? 0.95 : faint ? 0.5 : 0.92;
        mat.emissiveIntensity = (isSelected ? 1.25 : faint ? 0.4 : 0.75) + Math.sin(elapsed * 2.5 + key.charCodeAt(0) * 0.3) * 0.12;
        auraMat.opacity = isSelected ? 0.3 : faint ? 0 : 0.1;
      });

      scanBeam.visible = scanningRef.current;
      if (scanningRef.current) {
        scanBeam.position.y = Math.sin(elapsed * 4.2) * 0.95;
      }

      renderer?.render(scene, camera);
    };

    animate();
    const gap = sceneGapMs();
    const endLoop = loopWhileSeen(container, animate, () => (isDragging ? 0 : gap));

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width: w, height: h } = entry.contentRect;
        if (w > 0 && h > 0) {
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          renderer?.setSize(w, h);
        }
      }
    });
    resizeObserver.observe(container);

    return () => {
      isDisposed = true;
      endLoop();
      resizeObserver.disconnect();
      canvas.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('mousemove', onPointerMove);
      window.removeEventListener('mouseup', onPointerUp);
      canvas.removeEventListener('touchstart', onPointerDown);
      window.removeEventListener('touchmove', onPointerMove);
      window.removeEventListener('touchend', onPointerUp);
      canvas.removeEventListener('wheel', onWheel);
      palmTex.dispose();
      backTex.dispose();
      skinMat.dispose();
      starGeo.dispose();
      starMat.dispose();
      scene.traverse((o) => {
        const mesh = o as THREE.Mesh;
        mesh.geometry?.dispose();
        for (const mat of [mesh.material].flat()) mat?.dispose();
      });
      releaseGl(renderer);
    };
  }, []);

  const activeCallout =
    hoveredInfo ||
    (selectedElement
      ? selectedElement.type === 'parvat' && MOUNT_META_3D[selectedElement.key as ParvatKey]
        ? {
            label: `${MOUNT_META_3D[selectedElement.key as ParvatKey].symbol} ${
              lang === 'or'
                ? MOUNT_META_3D[selectedElement.key as ParvatKey].nameOr
                : lang === 'hi'
                ? MOUNT_META_3D[selectedElement.key as ParvatKey].nameHi
                : MOUNT_META_3D[selectedElement.key as ParvatKey].nameEn
            }`,
            color: MOUNT_META_3D[selectedElement.key as ParvatKey].color,
          }
        : selectedElement.type === 'rekha' && REKHA_META_3D[selectedElement.key as RekhaKey]
        ? {
            label:
              lang === 'or'
                ? REKHA_META_3D[selectedElement.key as RekhaKey].nameOr
                : lang === 'hi'
                ? REKHA_META_3D[selectedElement.key as RekhaKey].nameHi
                : REKHA_META_3D[selectedElement.key as RekhaKey].nameEn,
            color: REKHA_META_3D[selectedElement.key as RekhaKey].color,
          }
        : null
      : null);

  return (
    <div
      ref={containerRef}
      className={`relative w-full ${heightClass} rounded-3xl overflow-hidden bg-[radial-gradient(ellipse_at_50%_42%,rgba(44,28,72,0.52)_0%,rgba(9,12,26,0.96)_60%,rgba(4,6,14,1)_100%)] border border-amber-400/25 shadow-[0_20px_50px_rgba(0,0,0,0.6)] flex items-center justify-center select-none`}
    >
      {/* Top 3D Viewport HUD Controls (Single-row sleek framing — zero overlap with fingertips) */}
      <div className="absolute top-2.5 inset-x-3 z-10 flex items-start justify-between gap-1.5 pointer-events-none">
        <div className="flex items-center gap-1.5 bg-slate-950/75 border border-white/15 rounded-full px-2.5 py-1 text-[0.6875rem] font-bold text-amber-200 pointer-events-auto shrink-0">
          <span className={`w-1.5 h-1.5 rounded-full ${hasData ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`} />
          <span>
            {hasData
              ? tx('ଆପଣଙ୍କ ପଢ଼ା', 'आपकी पढ़ाई', 'Your reading')
              : tx('3D ହାତ', '3D हाथ', '3D hand')}
          </span>
        </div>

        {/* The rows stand 1.5rem apart, so the tap area of one row never covers the buttons of the other. */}
        <div className="flex flex-wrap items-center justify-end gap-x-1 gap-y-6 pointer-events-auto">
          {(
            [
              ['front', tx('ସମ୍ମୁଖ', 'सम्मुख', 'Front')],
              ['relief', tx('3D କୋଣ', '3D कोण', '3D Angle')],
              ['dorsal', tx('ପୃଷ୍ଠ', 'पृष्ठ', 'Back')],
            ] as [ViewPreset, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setViewPreset(id)}
              className={`${HUD_HIT} px-2 py-0.5 rounded-full text-[0.6875rem] font-bold border transition cursor-pointer ${
                viewPreset === id
                  ? 'bg-amber-400 text-slate-950 border-amber-300 shadow'
                  : 'bg-slate-950/75 text-slate-200 border-white/15 hover:border-amber-400/50'
              }`}
            >
              {label}
            </button>
          ))}

          <button
            type="button"
            onClick={() => {
              setVisualMode((m) => (m === 'skin' ? 'relief' : m === 'relief' ? 'holo' : 'skin'));
            }}
            className={`${HUD_HIT} px-2 py-0.5 rounded-full text-[0.6875rem] font-bold border transition cursor-pointer ${
              visualMode === 'holo'
                ? 'bg-sky-400 text-slate-950 border-sky-300 shadow'
                : visualMode === 'relief'
                ? 'bg-amber-500/30 text-amber-100 border-amber-400/50'
                : 'bg-slate-950/75 text-sky-200 border-sky-400/30 hover:bg-sky-500/20'
            }`}
          >
            {visualMode === 'skin'
              ? tx('ତ୍ୱଚା', 'त्वचा', 'Skin')
              : visualMode === 'relief'
              ? tx('ମୂର୍ତ୍ତି', 'मूर्ति', 'Sculpt')
              : tx('ରେଖା ଚମକ', 'रेखा चमक', 'Glow')}
          </button>

          <button
            type="button"
            onClick={() => setShowOverlayLines((v) => !v)}
            className={`${HUD_HIT} px-2 py-0.5 rounded-full text-[0.6875rem] font-bold border transition cursor-pointer ${
              showOverlayLines
                ? 'bg-amber-500/25 text-amber-200 border-amber-400/45'
                : 'bg-slate-950/75 text-slate-400 border-white/15'
            }`}
          >
            {tx('ରେଖା', 'रेखा', 'Lines')}
          </button>

          <button
            type="button"
            onClick={() => setShowLabels((v) => !v)}
            className={`${HUD_HIT} px-2 py-0.5 rounded-full text-[0.6875rem] font-bold border transition cursor-pointer ${
              showLabels
                ? 'bg-violet-500/30 text-violet-100 border-violet-400/50'
                : 'bg-slate-950/75 text-slate-300 border-white/15 hover:border-white/30'
            }`}
          >
            {tx('ପର୍ବତ', 'पर्वत', 'Mounts')}
          </button>

          <button
            type="button"
            onClick={() => setAutoOrbit((v) => !v)}
            className={`${HUD_HIT} px-2 py-0.5 rounded-full text-[0.6875rem] font-bold border transition cursor-pointer ${
              autoOrbit
                ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40'
                : 'bg-slate-950/75 text-slate-400 border-white/15'
            }`}
          >
            {autoOrbit ? '⟳' : '❚❚'}
          </button>
        </div>
      </div>

      {glFailed && (
        <div data-testid="palm-3d-still" className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 px-6 text-center pointer-events-none">
          <Hand className="h-24 w-24 text-amber-200/80" strokeWidth={1.25} aria-hidden="true" />
          <div className="rounded-full bg-slate-950/80 border border-amber-400/30 px-3 py-1 text-xs font-bold text-amber-100">
            {tx('ଏହି ଫୋନରେ 3D ଖୋଲିଲା ନାହିଁ। ରେଖା ଓ ପର୍ବତ ତଳେ ଦେଖନ୍ତୁ।', 'इस फ़ोन पर 3D नहीं खुला। रेखाएँ और पर्वत नीचे देखें।', '3D does not open on this phone. See the lines and mounts below.')}
          </div>
        </div>
      )}

      {!meshLoaded && !glFailed && (
        <div className="absolute inset-0 z-10 flex items-center justify-center pointer-events-none">
          <div className="px-4 py-2 rounded-full bg-slate-950/80 border border-amber-400/30 text-xs font-bold text-amber-200 animate-pulse">
            {tx('3D ହସ୍ତ ଲୋଡ୍ ହେଉଛି...', '3D हस्त लोड हो रहा है...', 'Loading 3D Human Hand...')}
          </div>
        </div>
      )}

      <div ref={holderRef} className="h-full w-full cursor-grab touch-none active:cursor-grabbing" />

      {/* Clean Floating Localized Callout Pill */}
      {activeCallout && (
        <div className="absolute bottom-11 left-1/2 -translate-x-1/2 z-10 flex items-center gap-2 px-3.5 py-1 rounded-full bg-slate-950/85 border border-white/15 shadow-lg pointer-events-none">
          <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: activeCallout.color }} />
          <span className="text-xs font-bold text-slate-100 whitespace-nowrap">{activeCallout.label}</span>
        </div>
      )}

      {/* Bottom Interactive Help Strip */}
      <div className="absolute bottom-2.5 inset-x-3 flex items-center justify-center pointer-events-none">
        <div className="text-[0.6875rem] text-slate-300/90 bg-slate-950/75 px-3 py-1 rounded-2xl border border-white/10 text-center leading-tight max-w-full">
          {tx(
            'ଘୁରାଇବାକୁ ଟାଣନ୍ତୁ • ଜୁମ୍ କରନ୍ତୁ • ରେଖା ବା ପର୍ବତ ଛୁଅନ୍ତୁ',
            'घुमाने के लिए खींचें • ज़ूम करें • रेखा या पर्वत छुएँ',
            'Drag to turn • Zoom • Tap a line or mount'
          )}
        </div>
      </div>
    </div>
  );
};

export const PalmHero3D = Palm3D;
export default Palm3D;
