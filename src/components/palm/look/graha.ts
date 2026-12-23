// Look "Graha Hast" on the stage: the app's own hand model as glass at night, a planet over every mount (large and
// high when the mount is raised, small and low when it is sunken) and a stream of light for every line.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { ParvatKey, ParvatObs, RekhaKey, RekhaObs } from '../palmShastra1';
import { evenPath, LINE_PATH, lineParts, MOUNT_AT } from '../palmGeometry';
import { drawnLine, mountLevel, PARVAT_KEYS, REKHA_KEYS, type PalmHand, type PalmReading } from '../palmReading';
import { band, type PalmFocus, type StageDrawing } from './stage';

export const LINE_LIGHT: Record<RekhaKey, string> = { ayu: '#ffc94d', buddhi: '#5ff0b0', hridaya: '#ff7fa6', bhagya: '#62c8ff', surya: '#ffe27a', vivaha: '#ff9fc0', swasthya: '#6fe6ee' };
export const GRAHA_OF: Partial<Record<ParvatKey, string>> = { guru: 'guru', shani: 'shani', surya: 'surya', budha: 'budha', mangalPos: 'mangala', mangalNeg: 'mangala', chandra: 'chandra', shukra: 'shukra' };
export const GRAHA_LIGHT: Record<ParvatKey, string> = { guru: '#ffcf7a', shani: '#e6c98f', surya: '#ffa53d', budha: '#8fe0b8', mangalPos: '#ff7a5c', mangalNeg: '#ff7a5c', chandra: '#dfe6ff', shukra: '#ffd9e6', ketuRahu: '#c9c2ff' };
/** Size, height over the hand and strength of light of a planet. */
export const LEVEL_POSE: Record<ParvatObs['level'] | 'open', [number, number, number]> = { raised: [1.28, 0.1, 1], normal: [1, 0.055, 1], flat: [0.74, 0.03, 0.85], depressed: [0.56, 0.012, 0.6], open: [0.5, 0.03, 0.34] };

const GLASS_V = /* glsl */ `
varying vec3 vN, vP, vO;
void main(){ vN = normalize(normalMatrix * normal); vO = normal; vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const GLASS_F = /* glsl */ `
precision highp float;
varying vec3 vN, vP, vO;
uniform sampler2D skin;
void main(){
  vec3 n = normalize(vN);
  if (!gl_FrontFacing) n = -n;
  vec3 l1 = normalize(vec3(-0.6, 0.65, 0.6)), l2 = normalize(vec3(0.75, 0.1, 0.35));
  float q = dot(n, l1), d1 = max(0.0, q), d2 = max(0.0, dot(n, l2)), nz = max(0.0, n.z);
  float rim = pow(1.0 - nz, 1.7), sp = pow(max(0.0, 2.0 * q * nz - l1.z), 26.0);
  vec2 uv = (vP.xy + 1.32) / 2.64;
  vec3 g = vec3(0.3, 0.59, 0.11);
  float c = clamp((dot(textureLod(skin, uv, 4.6).rgb, g) - dot(texture2D(skin, uv).rgb, g)) * 5.5, 0.0, 1.0) * smoothstep(0.0, 0.3, vO.z);
  vec3 col = vec3(0.075, 0.075, 0.24) + d1 * vec3(0.16, 0.15, 0.36) + d2 * vec3(0.14, 0.07, 0.24) + rim * vec3(0.52, 0.5, 0.62) + sp * vec3(0.32, 0.34, 0.4) + c * vec3(0.42, 0.3, 0.34);
  gl_FragColor = vec4(col, smoothstep(-1.116, -0.86, vP.y) * mix(0.9, 1.0, rim));
}`;
const LINE_F = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform vec3 ink;
uniform float time, bright, from, to, dash;
void main(){
  float a = abs(vUv.y * 2.0 - 1.0);
  float glow = exp(-a * a * 9.0) * 0.55 + exp(-a * a * 60.0) * 0.8, core = exp(-a * a * 260.0);
  float t = mix(from, to, vUv.x), end = smoothstep(0.0, 0.03, vUv.x) * smoothstep(1.0, 0.97, vUv.x);
  float run = pow(0.5 + 0.5 * sin(t * 16.0 - time * 2.4), 10.0);
  float k = (glow * (0.75 + 0.5 * run) + core) * bright * end * (dash > 0.5 ? step(0.45, fract(t * 22.0 - time * 0.3)) : 1.0);
  gl_FragColor = vec4(mix(ink, vec3(1.0), core * 0.85) * k, k);
}`;
const PLAIN_V = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const STAR_V = 'attribute float s; varying float vS; uniform float time, px; void main(){ vS = 0.45 + 0.55 * sin(time * (0.4 + fract(s * 7.3)) + s * 40.0); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_PointSize = px * (0.8 + 2.4 * fract(s * 13.7) * fract(s * 3.1)); }';
const STAR_F = 'precision highp float; varying float vS; uniform vec3 ink; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(ink, (1.0 - smoothstep(0.35, 1.0, d)) * vS); }';

const halo = () => {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d')!;
  const g = x.createRadialGradient(64, 64, 12, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,0.75)');
  g.addColorStop(0.4, 'rgba(255,255,255,0.3)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
};

export function grahaDrawing(wake: () => void): StageDrawing {
  const scene = new THREE.Scene();
  const root = new THREE.Group();
  scene.add(root);
  const loader = new THREE.TextureLoader();
  const time = { value: 0 };
  let gone = false;
  let focus: PalmFocus = { type: 'all' };
  let reading: PalmReading | null = null;
  let hand: THREE.Mesh | null = null;
  const trash: { dispose(): void }[] = [];

  // ---- night: stars and dotted ways of planets far behind the hand
  const seeds = (n: number) => new THREE.BufferAttribute(Float32Array.from({ length: n }, (_, i) => ((i * 0.6180339) % 1) + 0.001), 1);
  const dots = (pos: Float32Array, ink: string, px: number) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('s', seeds(pos.length / 3));
    const m = new THREE.ShaderMaterial({ vertexShader: STAR_V, fragmentShader: STAR_F, uniforms: { time, px: { value: px }, ink: { value: new THREE.Color(ink) } }, transparent: true, depthWrite: false });
    trash.push(g, m);
    const p = new THREE.Points(g, m);
    p.frustumCulled = false;
    scene.add(p);
  };
  let r0 = 7;
  const rnd = () => (r0 = (r0 * 16807) % 2147483647) / 2147483647;
  dots(Float32Array.from({ length: 260 * 3 }, (_, i) => (i % 3 === 2 ? -1.2 - rnd() * 2 : (rnd() - 0.5) * (i % 3 ? 7 : 5))), '#ffffff', 2.4);
  for (const r of [0.86, 1.2, 1.56]) dots(Float32Array.from({ length: Math.round(r * 150) * 3 }, (_, i) => [Math.cos(((i - (i % 3)) / 3 / Math.round(r * 150)) * Math.PI * 2) * r, Math.sin(((i - (i % 3)) / 3 / Math.round(r * 150)) * Math.PI * 2) * r * 0.94, -0.75][i % 3]), '#b9b0ff', 1.3);

  // ---- the hand
  const skin = loader.load('/textures/palm_front_real.jpg', wake);
  const glass = new THREE.ShaderMaterial({ vertexShader: GLASS_V, fragmentShader: GLASS_F, uniforms: { skin: { value: skin } }, transparent: true, side: THREE.DoubleSide });
  trash.push(skin, glass);
  new GLTFLoader().load('/models/human_hand_right.glb', (g) => {
    if (gone) return;
    g.scene.updateMatrixWorld(true);
    g.scene.traverse((o) => {
      if (!hand && (o as THREE.Mesh).isMesh) hand = o as THREE.Mesh;
    });
    if (!hand) return;
    const geo = hand.geometry;
    geo.applyMatrix4(hand.matrixWorld);
    hand = new THREE.Mesh(geo, glass);
    trash.push(geo);
    root.add(hand);
    measure();
    draw();
    wake();
  });

  // ---- heights of the skin under lines and mounts
  const ray = new THREE.Raycaster();
  const down = new THREE.Vector3(0, 0, -1);
  const skinAt = (x: number, y: number): number => {
    if (!hand) return 0.12;
    ray.set(new THREE.Vector3(x, y, 3), down);
    const keep = hand.parent;
    // measured on the model as it lies in its file, not as the finger has turned it
    keep?.remove(hand);
    hand.updateMatrixWorld(true);
    const hit = ray.intersectObject(hand, false)[0];
    keep?.add(hand);
    return hit ? hit.point.z : 0.05;
  };
  let runs = {} as Record<RekhaKey, THREE.Vector3[]>;
  let feet = {} as Record<ParvatKey, THREE.Vector3>;
  const measure = () => {
    runs = Object.fromEntries(
      REKHA_KEYS.map((k) => {
        const p = evenPath(LINE_PATH[k], 48).map(([x, y]) => new THREE.Vector3(x, y, skinAt(x, y)));
        const z = p.map((_, i) => (p[Math.max(0, i - 1)].z + p[i].z + p[Math.min(p.length - 1, i + 1)].z) / 3);
        return [k, p.map((q, i) => new THREE.Vector3(q.x, q.y, z[i] + 0.012))];
      })
    ) as typeof runs;
    feet = Object.fromEntries(PARVAT_KEYS.map((k) => [k, new THREE.Vector3(MOUNT_AT[k].x, MOUNT_AT[k].y, skinAt(MOUNT_AT[k].x, MOUNT_AT[k].y))])) as typeof feet;
  };
  measure();

  // ---- lines
  const lights = new THREE.Group();
  root.add(lights);
  const draw = () => {
    for (const m of lights.children as THREE.Mesh[]) {
      m.geometry.dispose();
      (m.material as THREE.Material).dispose();
    }
    lights.clear();
    for (const k of REKHA_KEYS) {
      const picked = focus.type === 'line' && focus.k === k;
      const o: { visible: RekhaObs['visible']; length?: RekhaObs['length']; depth?: RekhaObs['depth'] } = reading ? drawnLine(reading, k) : { visible: k === 'ayu' || k === 'buddhi' || k === 'hridaya' || k === 'bhagya' ? 'clear' : 'absent' };
      const parts = lineParts(o);
      const dim = focus.type === 'all' || picked ? 1 : 0.45;
      const minor = k === 'ayu' || k === 'buddhi' || k === 'hridaya' ? 1 : 0.8;
      const add = (from: number, to: number, bright: number, wide: number, dash: number) => {
        const a = Math.round(from * 47);
        const b = Math.max(a + 2, Math.round(to * 47));
        const m = new THREE.Mesh(
          band(runs[k].slice(a, b + 1), wide),
          new THREE.ShaderMaterial({ vertexShader: PLAIN_V, fragmentShader: LINE_F, uniforms: { time, ink: { value: new THREE.Color(LINE_LIGHT[k]).convertLinearToSRGB() }, bright: { value: bright }, from: { value: from }, to: { value: to }, dash: { value: dash } }, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })
        );
        m.renderOrder = 4;
        m.frustumCulled = false;
        lights.add(m);
      };
      const deep = o.depth === 'deep' ? 1.3 : o.depth === 'shallow' ? 0.72 : 1;
      for (const [a, b] of parts) add(a, b, (o.visible === 'faint' ? 0.42 : 1) * dim, 0.042 * deep * minor * (o.visible === 'faint' ? 0.7 : 1), 0);
      if (!parts.length && picked) add(0, 1, 0.8, 0.02, 1);
    }
  };

  // ---- planets
  const haloTex = halo();
  trash.push(haloTex);
  const pics = new Map<string, THREE.Texture>();
  const planets = PARVAT_KEYS.map((k) => {
    const light = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, color: GRAHA_LIGHT[k], transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending }));
    light.renderOrder = 5;
    const g = GRAHA_OF[k];
    if (g && !pics.has(g)) {
      const t = loader.load(`/textures/graha/${g}.webp`, () => wake());
      t.colorSpace = THREE.SRGBColorSpace;
      pics.set(g, t);
      trash.push(t);
    }
    // The middle of the palm has no planet of its own: only a small ring of light
    const ball = new THREE.Sprite(new THREE.SpriteMaterial({ map: g ? pics.get(g) : haloTex, color: g ? '#ffffff' : GRAHA_LIGHT[k], transparent: true, depthTest: false, depthWrite: false }));
    ball.renderOrder = 6;
    root.add(light, ball);
    trash.push(light.material, ball.material);
    const pose = [...LEVEL_POSE.open, 1] as [number, number, number, number];
    return { k, light, ball, pose };
  });
  const wantPose = (k: ParvatKey): [number, number, number, number] => {
    const level = reading ? mountLevel(reading, k) : 'normal';
    const p = LEVEL_POSE[level ?? 'open'];
    const me = focus.type === 'mount' && focus.k === k;
    return [p[0], p[1], me ? 1 : focus.type === 'all' ? p[2] : p[2] * 0.6, me ? 1.9 : 1];
  };
  const placeAll = (step: number): boolean => {
    let moving = false;
    for (const p of planets) {
      const want = wantPose(p.k);
      for (let i = 0; i < 4; i++) {
        const d = want[i] - p.pose[i];
        if (Math.abs(d) > 0.004) moving = true;
        p.pose[i] += d * step;
      }
      const [s, up, o, near] = p.pose;
      const base = (p.k === 'guru' || p.k === 'surya' ? 0.15 : p.k.startsWith('mangal') ? 0.1 : p.k === 'ketuRahu' ? 0.07 : 0.13) * s * near;
      const f = feet[p.k];
      p.ball.position.set(f.x, f.y, f.z + up);
      p.light.position.copy(p.ball.position);
      p.ball.scale.set(p.k === 'shani' ? base * 1.5 : base, p.k === 'shani' ? base * 1.5 * ratio(p.ball) : base, 1);
      p.light.scale.setScalar(base * 2.5);
      p.ball.material.opacity = o;
      p.light.material.opacity = 0.5 * o;
    }
    return moving;
  };
  const ratio = (s: THREE.Sprite) => {
    const im = s.material.map?.image as { width?: number; height?: number } | undefined;
    return im?.width && im.height ? im.height / im.width : 1;
  };
  placeAll(1);
  draw();

  const box = (k: RekhaKey) => {
    const xs = runs[k].map((q) => q.x);
    const ys = runs[k].map((q) => q.y);
    return { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2, w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) };
  };
  let last = 0;

  return {
    scene,
    root,
    tilt: 0,
    turnLimit: 1.15,
    turn: (yaw) => {
      root.rotation.y = yaw;
    },
    at: (f) => {
      if (f.type === 'mount') return planets.find((p) => p.k === f.k)!.ball.position.clone();
      if (f.type === 'line') {
        const b = box(f.k);
        return new THREE.Vector3(b.x, b.y, 0.1);
      }
      return new THREE.Vector3(-0.005, 0.12, 0);
    },
    span: (f) => {
      if (f.type === 'all') return [1.72, 2.2];
      if (f.type === 'mount') return [0.95, 0.62];
      const b = box(f.k);
      return [Math.max(0.62, b.w * 1.3), Math.max(0.4, b.h * 1.12)];
    },
    marks: () => [
      ...planets.map((p) => ({ focus: { type: 'mount', k: p.k } as PalmFocus, at: [p.ball.position] })),
      ...REKHA_KEYS.map((k) => ({ focus: { type: 'line', k } as PalmFocus, at: runs[k] })),
    ],
    read: (r: PalmReading | null, h: PalmHand) => {
      reading = r;
      root.scale.x = h === 'left' ? -1 : 1;
      draw();
    },
    look: (f) => {
      focus = f;
      draw();
    },
    frame: (ms, still) => {
      time.value = still ? 3 : (ms / 1000) % 10000;
      const dt = Math.min(0.08, Math.max(0.001, (ms - last) / 1000));
      last = ms;
      return placeAll(still ? 1 : 1 - Math.exp(-dt * 6));
    },
    dispose: () => {
      gone = true;
      for (const m of lights.children as THREE.Mesh[]) {
        m.geometry.dispose();
        (m.material as THREE.Material).dispose();
      }
      for (const t of trash) t.dispose();
    },
  };
}
