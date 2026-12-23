// Look "Hast Dweep" on the stage: the heights of landTerrain.ts as an island in the sea. When the reading changes,
// mountains grow and rivers find their way within a second; then only the water moves. The ground (light, long
// shadows, grass, trees, rock, snow) is painted once into a picture by the graphics chip, and once more, sharper,
// for the part the camera is close to.
import * as THREE from 'three';
import type { ParvatKey, RekhaKey } from '../palmShastra1';
import { evenPath, LINE_PATH, MOUNT_AT } from '../palmGeometry';
import { PARVAT_KEYS, REKHA_KEYS } from '../palmReading';
import { band, type PalmFocus, type StageDrawing } from './stage';
import { buildLand, LAND_H, LAND_PX, LAND_W, landHeight, landOf } from './landTerrain';

const W = LAND_W * 2;
const H = LAND_H * 2;

const NOISE = /* glsl */ `
uint uh(uvec2 q){ q *= uvec2(1597334673u, 3812015801u); uint n = (q.x ^ q.y) * 1597334673u; n ^= n >> 15; n *= 2246822519u; return n ^ (n >> 13); }
float h1(vec2 p){ return float(uh(uvec2(ivec2(floor(p)) + 100000)) >> 8) / 16777215.0; }
float vn(vec2 p){ vec2 i = floor(p), f = p - i; f = f * f * (3.0 - 2.0 * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { s += a * vn(p); p = p * 2.03 + vec2(17, 9); a *= 0.5; } return s; }
uniform highp sampler2D was, now;
uniform float turn;
vec4 dat(vec2 p){ vec2 q = (p + 1.0) / vec2(${W}.0, ${H}.0); return mix(textureLod(was, q, 0.0), textureLod(now, q, 0.0), turn); }
`;

const PAINT = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform vec4 win;
uniform float fine;
${NOISE}
// a tree: x = height of its crown, y = 1 inside it
vec2 tree(vec2 p, float many){
  vec2 c = floor(p / 8.0), best = vec2(0.0);
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 k = c + vec2(i, j);
    if (h1(k + 31.0) > many) continue;
    vec2 o = (k + 0.5 + (vec2(h1(k), h1(k + 57.0)) - 0.5) * 0.8) * 8.0;
    float r = 2.4 + 2.2 * h1(k + 91.0), d = length(p - o) / r;
    if (d < 1.0) best = max(best, vec2(sqrt(1.0 - d * d) * r, 1.0));
  }
  return best;
}
float wood(vec2 p, float v, float river){ return smoothstep(0.43, 0.56, fbm(p / 26.0)) * smoothstep(13.0, 20.0, v) * (1.0 - smoothstep(38.0, 54.0, v)) * smoothstep(9.0, 15.0, river); }
void main(){
  vec2 p = win.xy + vUv * win.zw;
  vec4 d = dat(p);
  float v = d.r;
  float sh = 1.0;
  for (int k = 1; k < 30; k++) {
    float s = 1.4 * float(k) + 0.075 * float(k * k);
    float q = max(dat(p - vec2(0.75, 0.66) * s).r, 0.0) - max(v, 0.0) - s * 0.62;
    sh = min(sh, 1.0 - smoothstep(0.0, 7.0, q));
  }
  if (v <= 0.0) { gl_FragColor = vec4(vec3(0.72 + 0.28 * sh), 1.0); return; }
  float e = 1.4, rocky = smoothstep(24.0, 46.0, v);
  #define HT(q) (dat(q).r + rocky * 5.0 * fbm((q) / 9.0) + fine * rocky * 2.2 * vn((q) / 2.6))
  float hx = HT(p + vec2(e, 0)) - HT(p - vec2(e, 0)), hy = HT(p + vec2(0, e)) - HT(p - vec2(0, e));
  vec3 n = normalize(vec3(-hx / (2.0 * e), -hy / (2.0 * e), 1.0)), L = normalize(vec3(-0.56, -0.5, 0.66));
  float dif = max(0.0, dot(n, L)), slope = 1.0 - n.z;
  float f = fbm(p / 26.0), g = vn(p / 2.1);
  vec3 c = mix(vec3(0.95, 0.85, 0.62), vec3(0.50, 0.71, 0.28), smoothstep(5.0, 12.0, v + f * 5.0));
  c = mix(c, vec3(0.36, 0.60, 0.24), smoothstep(0.35, 0.6, f) * smoothstep(12.0, 20.0, v));
  c *= 0.93 + 0.14 * g;
  c = mix(c, mix(vec3(0.60, 0.47, 0.36), vec3(0.44, 0.33, 0.27), g), smoothstep(46.0, 62.0, v + f * 14.0 + slope * 26.0));
  c = mix(c, vec3(0.97, 0.98, 1.0), smoothstep(68.0, 80.0, v + (f - 0.5) * 34.0 - slope * 20.0));
  c = mix(c, vec3(0.97, 0.89, 0.64), (1.0 - smoothstep(0.5, 6.0, d.g)) * 0.85);
  float w = wood(p, v, d.g);
  if (w > 0.12) {
    float many = 0.12 + 0.88 * w;
    vec2 a = tree(p, many);
    float sd = tree(p - vec2(2.6, 2.3), many).y;
    if (a.y > 0.0) {
      float tx = tree(p + vec2(0.7, 0), many).x - tree(p - vec2(0.7, 0), many).x, ty = tree(p + vec2(0, 0.7), many).x - tree(p - vec2(0, 0.7), many).x;
      float td = max(0.0, dot(normalize(vec3(-tx, -ty, 1.4)), L));
      c = mix(c, mix(vec3(0.10, 0.27, 0.12), vec3(0.36, 0.62, 0.22), td), smoothstep(0.12, 0.3, w));
    } else c *= 1.0 - 0.38 * sd * smoothstep(0.12, 0.3, w);
  }
  float lit = 0.36 + 0.88 * dif * (0.32 + 0.68 * sh);
  gl_FragColor = vec4(c * lit * mix(vec3(0.90, 0.96, 1.12), vec3(1.08, 1.02, 0.93), sh), 1.0);
}`;

const SHOW_V = /* glsl */ `
varying vec2 vP;
varying float vFar;
${NOISE}
uniform float high;
void main(){
  vP = vec2((position.x + 0.9) * ${LAND_PX}.0, (1.2 - position.y) * ${LAND_PX}.0);
  vec3 p = position;
  p.z += high * max(dat(vP).r, 0.0) / ${LAND_PX}.0;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`;

const SHOW_F = /* glsl */ `
precision highp float;
varying vec2 vP;
uniform sampler2D ground, close;
uniform vec4 win;
uniform float near, time;
${NOISE}
void main(){
  vec2 box = vec2(${W}.0, ${H}.0), in_ = clamp(vP, vec2(1.0), box - 2.0);
  vec4 d = dat(in_);
  float out_ = length(vP - in_), aa = max(fwidth(d.r), 0.02);
  float land = out_ > 0.0 ? 0.0 : smoothstep(-aa, aa, d.r - 0.6);
  vec4 g = texture2D(ground, clamp(vP / box, 0.0, 1.0));
  vec2 z = (vP - win.xy) / win.zw;
  float inside = near * step(0.0, z.x) * step(0.0, z.y) * step(z.x, 1.0) * step(z.y, 1.0) * smoothstep(0.0, 0.06, min(min(z.x, z.y), min(1.0 - z.x, 1.0 - z.y)));
  if (inside > 0.0) g = mix(g, texture2D(close, z), inside);
  float drift = smoothstep(0.42, 0.7, vn(vP / 210.0 + vec2(time * 0.03, time * 0.014)));
  vec3 c = g.rgb * (1.0 - 0.13 * drift);
  if (land < 1.0) {
    float far = max(d.a, 0.0) + out_, f = fbm(vec2(vP.x / 40.0 + vP.y / 90.0 + time * 0.05, vP.y / 22.0 - time * 0.035));
    vec3 s = mix(vec3(0.40, 0.88, 0.82), vec3(0.07, 0.46, 0.62), smoothstep(2.0, 58.0, far + f * 16.0));
    s = mix(s, vec3(0.035, 0.27, 0.44), smoothstep(50.0, 190.0, far));
    float wave = smoothstep(0.55, 1.0, sin(far * 0.36 - f * 5.0 + time * 1.1)) * (1.0 - smoothstep(5.0, 40.0, far)) * 0.5;
    float foam = (1.0 - smoothstep(0.0, 3.5 + 2.0 * sin(time * 1.1 + f * 9.0), far)) * 0.75;
    s = mix(s, vec3(1.0), clamp(wave + foam + smoothstep(0.5, 0.74, f) * 0.11, 0.0, 1.0));
    s *= out_ > 0.0 ? 1.0 : mix(1.0, g.r, step(d.r, 0.0));
    c = mix(s, c, land);
  }
  if (d.g < 4.0 && land > 0.0) {
    float ra = max(fwidth(d.g), 0.02), wet = (1.0 - smoothstep(-ra, ra, d.g)) * land;
    float run = d.b * 60.0 - time * 1.5;
    float f = vn(vec2(run * 1.4 + vP.x * 0.02, d.g * 0.7)) * 0.6 + vn(vP / 6.0 - vec2(0.0, time * 0.7)) * 0.4;
    vec3 r = mix(vec3(0.10, 0.50, 0.80), vec3(0.42, 0.86, 0.97), smoothstep(-4.5, 0.0, d.g));
    r = mix(r, vec3(1.0), smoothstep(0.62, 0.8, f) * 0.65 + smoothstep(-1.4, -0.2, d.g) * 0.22);
    c = mix(c, r, wet);
  }
  gl_FragColor = vec4(c, 1.0);
}`;

const MARK_F = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform float time, dash;
void main(){
  float a = 1.0 - abs(vUv.y * 2.0 - 1.0);
  float end = smoothstep(0.0, 0.03, vUv.x) * smoothstep(1.0, 0.97, vUv.x);
  float edge = smoothstep(0.02, 0.12, a) * (1.0 - smoothstep(0.12, 0.26, a));
  float k = dash > 0.5 ? step(0.42, fract(vUv.x * 26.0 - time * 0.35)) * smoothstep(0.62, 0.72, a) * 0.95 : 0.16 * smoothstep(0.0, 0.3, a) + edge * (0.55 + 0.25 * sin(time * 2.2));
  gl_FragColor = vec4(1.0, 0.95, 0.72, k * end);
}`;
const PLAIN_V = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const FULL_V = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';

const half = (land: Float32Array) => {
  const h = new Uint16Array(land.length);
  for (let i = 0; i < h.length; i++) h[i] = THREE.DataUtils.toHalfFloat(land[i]);
  const t = new THREE.DataTexture(h, LAND_W, LAND_H, THREE.RGBAFormat, THREE.HalfFloatType);
  t.magFilter = t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
};
const GROW_MS = 900;

export function dweepDrawing(): StageDrawing {
  const scene = new THREE.Scene();
  const root = new THREE.Group();
  scene.add(root);
  let land = buildLand(landOf(null));
  let was = half(land);
  let now = was;
  let grown = 1;
  let growFrom = 0;
  let begun = false;
  let paint = true;
  let focus: PalmFocus = { type: 'all' };
  let markedFor = '';

  const target = (w: number, h: number) => new THREE.WebGLRenderTarget(w, h, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter });
  const wide = target(W, H);
  const small = target(W / 2, H / 2);
  const sharp = target(1024, 1024);
  let sharpFor = '';

  const paintU = { was: { value: was }, now: { value: now }, turn: { value: 1 }, win: { value: new THREE.Vector4(0, 0, W, H) }, fine: { value: 0 } };
  const paintMat = new THREE.ShaderMaterial({ vertexShader: FULL_V, fragmentShader: PAINT, uniforms: paintU, depthTest: false, depthWrite: false });
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), paintMat);
  sheet.frustumCulled = false;
  const paintScene = new THREE.Scene();
  paintScene.add(sheet);
  const eye = new THREE.Camera();

  const showU = { was: paintU.was, now: paintU.now, turn: paintU.turn, ground: { value: wide.texture }, close: { value: sharp.texture }, win: { value: new THREE.Vector4(0, 0, 1, 1) }, near: { value: 0 }, time: { value: 0 }, high: { value: 1 } };
  const show = (high: number) => new THREE.ShaderMaterial({ vertexShader: SHOW_V, fragmentShader: SHOW_F, uniforms: { ...showU, high: { value: high } }, side: THREE.DoubleSide });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 2.4, 216, 288), show(1));
  ground.frustumCulled = false;
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(16, 16), show(0));
  sea.position.z = -0.004;
  sea.frustumCulled = false;
  root.add(ground, sea);

  const markU = { time: showU.time, dash: { value: 0 } };
  const mark = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial({ vertexShader: PLAIN_V, fragmentShader: MARK_F, uniforms: markU, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide }));
  mark.renderOrder = 3;
  mark.frustumCulled = false;
  mark.visible = false;
  root.add(mark);

  const on = (x: number, y: number, up = 0) => new THREE.Vector3(x, y, landHeight(land, x, y) + up);
  const top = (k: ParvatKey) => {
    const m = MOUNT_AT[k];
    let best = on(m.x, m.y);
    for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) {
      const p = on(m.x + (i * m.r) / 7, m.y + (j * m.r) / 7);
      if (p.z > best.z) best = p;
    }
    return best;
  };
  let tops = {} as Record<ParvatKey, THREE.Vector3>;
  let runs = {} as Record<RekhaKey, THREE.Vector3[]>;
  let there = {} as Record<RekhaKey, boolean>;
  const measure = () => {
    tops = Object.fromEntries(PARVAT_KEYS.map((k) => [k, top(k)])) as typeof tops;
    runs = Object.fromEntries(REKHA_KEYS.map((k) => [k, evenPath(LINE_PATH[k], 60).map(([x, y]) => on(x, y, 0.004))])) as typeof runs;
  };
  measure();
  there = Object.fromEntries(REKHA_KEYS.map((k) => [k, true])) as typeof there;

  const setMark = () => {
    const f = focus;
    mark.visible = f.type !== 'all';
    if (f.type === 'all') return;
    const id = `${f.type}${f.k}${there[f.k as RekhaKey]}${landId}`;
    if (id === markedFor) return;
    markedFor = id;
    mark.geometry.dispose();
    if (f.type === 'line') {
      // Where the line lies on every hand, dotted while the user has not said how it looks
      mark.geometry = band(runs[f.k], there[f.k] ? (f.k === 'vivaha' ? 0.03 : 0.045) : 0.02);
      markU.dash.value = there[f.k] ? 0 : 1;
    } else {
      const m = MOUNT_AT[f.k];
      mark.geometry = band(Array.from({ length: 65 }, (_, i) => on(m.x + Math.cos((i * Math.PI) / 32) * m.r * 1.12, m.y + Math.sin((i * Math.PI) / 32) * m.r * 1.12, 0.004)), 0.016);
      markU.dash.value = 0;
    }
  };
  let landId = 0;

  const windowOf = (f: PalmFocus): THREE.Vector4 | null => {
    if (f.type === 'all') return null;
    const c = f.type === 'line' ? centre(f.k) : MOUNT_AT[f.k];
    const size = Math.min(W, (f.type === 'line' ? reach(f.k)[0] : MOUNT_AT[f.k].r * 4.4) * 1.5 * LAND_PX);
    return new THREE.Vector4(Math.max(0, Math.min(W - size, (c.x + 0.9) * LAND_PX - size / 2)), Math.max(0, Math.min(H - size, (1.2 - c.y) * LAND_PX - size / 2)), size, size);
  };
  const centre = (k: RekhaKey) => {
    const p = runs[k];
    const xs = p.map((q) => q.x);
    const ys = p.map((q) => q.y);
    return { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2 };
  };
  const reach = (k: RekhaKey): [number, number] => {
    const p = runs[k];
    const xs = p.map((q) => q.x);
    const ys = p.map((q) => q.y);
    return [Math.max(0.5, (Math.max(...xs) - Math.min(...xs)) * 1.3), Math.max(0.32, (Math.max(...ys) - Math.min(...ys)) * 1.08)];
  };

  const bake = (r: THREE.WebGLRenderer, into: THREE.WebGLRenderTarget, win: THREE.Vector4, fine: number) => {
    paintU.win.value.copy(win);
    paintU.fine.value = fine;
    const before = r.getRenderTarget();
    r.setRenderTarget(into);
    r.render(paintScene, eye);
    r.setRenderTarget(before);
  };

  return {
    scene,
    root,
    tilt: 0.58,
    turnLimit: 0.6,
    turn: (yaw) => {
      root.rotation.z = yaw;
    },
    at: (f) => {
      if (f.type === 'mount') return tops[f.k].clone();
      if (f.type === 'line') {
        const c = centre(f.k);
        return new THREE.Vector3(c.x, c.y, 0.03);
      }
      return new THREE.Vector3(-0.005, 0.03, 0);
    },
    span: (f) => (f.type === 'all' ? [1.72, 2.02] : f.type === 'line' ? reach(f.k) : [MOUNT_AT[f.k].r * 4.4, MOUNT_AT[f.k].r * 3.4]),
    marks: () => [
      ...PARVAT_KEYS.map((k) => ({ focus: { type: 'mount', k } as PalmFocus, at: [tops[k], on(MOUNT_AT[k].x, MOUNT_AT[k].y)] })),
      ...REKHA_KEYS.map((k) => ({ focus: { type: 'line', k } as PalmFocus, at: runs[k] })),
    ],
    read: (r, hand) => {
      const spec = landOf(r);
      root.scale.x = hand === 'left' ? -1 : 1;
      there = Object.fromEntries(REKHA_KEYS.map((k) => [k, spec.lines[k].visible !== 'absent'])) as typeof there;
      const next = buildLand(spec);
      if (was !== now) was.dispose();
      was = now;
      land = next;
      now = half(next);
      paintU.was.value = was;
      paintU.now.value = now;
      grown = begun ? 0 : 1;
      growFrom = 0;
      landId++;
      measure();
      setMark();
      paint = true;
    },
    look: (f) => {
      focus = f;
      setMark();
      paint = true;
    },
    frame: (ms, still, renderer) => {
      showU.time.value = still ? 4 : (ms / 1000) % 10000;
      if (grown < 1) {
        if (!growFrom) growFrom = ms;
        grown = still ? 1 : Math.min(1, (ms - growFrom) / GROW_MS);
        paint = true;
      }
      const t = grown * grown * (3 - 2 * grown);
      paintU.turn.value = t;
      if (paint) {
        begun = true;
        const done = grown >= 1;
        // while it grows a smaller picture is enough
        bake(renderer, done ? wide : small, new THREE.Vector4(0, 0, W, H), 0);
        showU.ground.value = done ? wide.texture : small.texture;
        const win = done ? windowOf(focus) : null;
        const id = win ? `${landId}|${win.toArray().map(Math.round).join()}` : '';
        if (win && id !== sharpFor) {
          bake(renderer, sharp, win, 1);
          sharpFor = id;
        }
        if (win) showU.win.value.copy(win);
        if (win || !done) showU.near.value = win ? 1 : 0;
        paint = !done;
      }
      return grown < 1;
    },
    dispose: () => {
      for (const t of [wide, small, sharp]) t.dispose();
      was.dispose();
      now.dispose();
      for (const m of [ground, sea, mark, sheet]) {
        m.geometry.dispose();
        (m.material as THREE.Material).dispose();
      }
    },
  };
}
