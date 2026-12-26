// ============================================================================
//  DIVYA NAGARI IN 3D — four islands in the sea, one for each group of services. Its own chunk,
//  loaded only on phones that show 3D; everybody else sees the pictures made from the same scene
//  (public/textures/nagari, scripts/nagari-art). A touched island comes near: its things walk from
//  the ring into rows, so that each has room for its name, and the other islands drift away.
//  Draws up to 30 times a second (every frame during a flight), rests when hidden.
// ============================================================================
import * as T from 'three';
import { getSafePixelRatio } from '../../../core/ui/appearance';
import { frameLoop } from '../../../core/perf/frameLoop';
import { watchSeen } from '../../../core/perf/pageLife';
import { releaseGl } from '../../../core/perf/webgl';
import { EL, ISLE_R, poseOf, shore, type Box, type Cam, type Plan, type XZ } from './plan';
import { makeProp, makeThing, Paints, PROP, type ThingId } from './things';

const FLIGHT = 850;
const TURN = -0.35;
const RING_SCALE = 0.94;
const ROW_SCALE = 1.18;
const TREES = 24;
const LAMPS = 6;
const LEAVES = ['#3f8f45', '#5aa84c', '#7cbb4e', '#e58fae'];

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
/** The same city every time. */
const dice = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

interface Isle {
  group: T.Group;
  things: T.Group[];
  land: T.Group;
  grass: T.Mesh;
  path: T.Mesh;
  strips: T.Group;
  trunks: T.InstancedMesh;
  crowns: T.InstancedMesh;
  posts: T.InstancedMesh;
  bulbs: T.InstancedMesh;
  spots: { a: number; f: number; s: number }[];
  grove: number;
}
interface State {
  cam: Cam;
  isles: Array<XZ & { m: number }>;
}

export class City {
  readonly canvas = document.createElement('canvas');
  onLost?: () => void;
  readonly renderer: T.WebGLRenderer;
  private scene = new T.Scene();
  private camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 160);
  private sun = new T.DirectionalLight();
  private paints = new Paints();
  private isles: Isle[] = [];
  private bridges: T.Group[] = [];
  private boats: { g: T.Group; x: number; z: number; turn: number }[] = [];
  private birds: T.Group[] = [];
  private glints: T.InstancedMesh;
  private movers: { o: T.Object3D; kind: string; seed: number }[] = [];
  private junk: { dispose(): void }[] = [];
  private box: Box = { w: 360, h: 640, top: 60, bottom: 130 };
  private plan: Plan;
  private focus: number | null = null;
  private now: State;
  private from: State;
  private began = -1;
  private gone = false;
  private seen = true;
  private unwatch: (() => void) | null = null;
  // While the camera flies every frame counts; else about 30 pictures a second
  private loop = frameLoop((ms) => this.frame(ms), () => (this.began >= 0 ? 0 : 1000 / 30));

  constructor(plan: Plan, groups: readonly (readonly ThingId[])[], private night: boolean) {
    this.plan = plan;
    this.renderer = new T.WebGLRenderer({ canvas: this.canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.setClearColor(0, 0);
    this.renderer.toneMapping = T.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = night ? 1.05 : 1.12;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = T.PCFSoftShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    this.canvas.className = 'absolute inset-0 block h-full w-full';
    this.canvas.setAttribute('aria-hidden', 'true');
    this.canvas.addEventListener('webglcontextlost', this.lost);
    // Its page takes the canvas in right after this
    window.setTimeout(() => {
      if (this.gone) return;
      this.unwatch = watchSeen(this.canvas, (seen) => {
        this.seen = seen;
        if (seen) this.wake();
        else this.loop.stop();
      });
    }, 0);

    lightUp(this.scene, this.sun, night);
    const rnd = dice(7);
    const sea = new T.Mesh(new T.PlaneGeometry(260, 260), new T.ShadowMaterial({ opacity: night ? 0.34 : 0.26, color: '#063c4c' }));
    sea.rotation.x = -Math.PI / 2;
    sea.position.y = -0.62;
    sea.receiveShadow = true;
    this.scene.add(sea);
    this.keep(sea);

    this.glints = new T.InstancedMesh(new T.PlaneGeometry(1, 0.07), new T.MeshBasicMaterial({ color: night ? '#8fb7e8' : '#dffbf5', transparent: true, opacity: night ? 0.28 : 0.55 }), 80);
    this.keep(this.glints);
    this.scene.add(this.glints);
    const wide = plan.shape === 'wide';
    const m = new T.Matrix4();
    for (let i = 0; i < 80; i++) {
      m.makeRotationX(-Math.PI / 2).scale(new T.Vector3(0.4 + rnd() * 1.1, 1, 1));
      m.setPosition((rnd() - 0.5) * (wide ? 52 : 30), -0.6, (rnd() - 0.5) * (wide ? 30 : 52));
      this.glints.setMatrixAt(i, m);
    }

    const pool = night ? this.lightPool() : null;
    groups.forEach((ids, i) => this.isles.push(this.makeIsle(ids, i, rnd, pool)));
    for (let i = 0; i < 3; i++) this.bridges.push(this.makeBridge(plan.isles[i], plan.isles[i + 1]));
    const sails = wide ? [[-9.5, 6.4, 0.4], [9.6, 6.6, -0.6], [0.4, -7, 0.2]] : [[5, -13.4, 0.3], [-6.4, -4.2, -0.9], [-5.4, 13.2, 0.5]];
    for (const [x, z, turn] of sails) {
      const g = this.makeBoat();
      g.position.set(x, -0.5, z);
      g.rotation.y = turn;
      this.boats.push({ g, x, z, turn });
      this.scene.add(g);
    }
    if (!night) for (let i = 0; i < 3; i++) this.birds.push(this.makeBird());
    this.now = this.from = this.goal();
    this.place(this.now);
  }

  private keep(o: T.Mesh | T.InstancedMesh) {
    this.junk.push(o.geometry, o.material as T.Material);
    if ((o as T.InstancedMesh).isInstancedMesh) this.junk.push(o as T.InstancedMesh);
  }

  /** Warm light of a lamp on the ground round each thing (night). */
  private lightPool(): T.MeshBasicMaterial {
    const el = document.createElement('canvas');
    el.width = el.height = 64;
    const c = el.getContext('2d');
    if (c) {
      const g = c.createRadialGradient(32, 32, 4, 32, 32, 32);
      g.addColorStop(0, 'rgba(255,146,62,.62)');
      g.addColorStop(0.5, 'rgba(255,122,44,.24)');
      g.addColorStop(1, 'rgba(255,110,40,0)');
      c.fillStyle = g;
      c.fillRect(0, 0, 64, 64);
    }
    const map = new T.CanvasTexture(el);
    map.colorSpace = T.SRGBColorSpace;
    const mat = new T.MeshBasicMaterial({ map, transparent: true, blending: T.AdditiveBlending, depthWrite: false });
    this.junk.push(map, mat);
    return mat;
  }

  private makeIsle(ids: readonly ThingId[], at: number, rnd: () => number, pool: T.Material | null): Isle {
    const group = new T.Group();
    const land = new T.Group();
    const night = this.night;
    const flat = (geo: T.BufferGeometry, mat: T.Material, y: number, lie = false) => {
      if (lie) geo.rotateX(-Math.PI / 2);
      const o = new T.Mesh(geo, mat);
      o.frustumCulled = false;
      o.position.y = y;
      this.keep(o);
      land.add(o);
      return o;
    };
    flat(new T.CircleGeometry(ISLE_R + 0.55, 72), new T.MeshBasicMaterial({ color: night ? '#6fb3d8' : '#d9fbf4', transparent: true, opacity: night ? 0.3 : 0.55, depthWrite: false }), -0.58, true);
    const lam = (color: string) => new T.MeshLambertMaterial({ color });
    const beach = flat(new T.CylinderGeometry(ISLE_R + 0.22, ISLE_R + 0.3, 0.35, 72), lam('#f3d9a4'), -0.445);
    const grass = flat(new T.CylinderGeometry(ISLE_R, ISLE_R + 0.1, 0.4, 72), lam('#86c166'), -0.2);
    beach.receiveShadow = grass.receiveShadow = grass.castShadow = true;
    const paved = (opacity: number) => new T.MeshLambertMaterial({ color: '#f0dcb2', transparent: true, opacity, depthWrite: false });
    const r = ids.length > 6 ? 2.95 : 2.35;
    const path = flat(new T.RingGeometry(r - 0.5, r + 0.5, 64), paved(1), 0.012, true);
    path.receiveShadow = true;
    // Straight paths of the opened island: one down the middle, one along each row
    const strips = new T.Group();
    const stripMat = paved(0);
    this.junk.push(stripMat);
    const strip = (w: number, d: number, x: number, z: number, y: number) => {
      const o = new T.Mesh(new T.PlaneGeometry(w, d), stripMat);
      o.rotation.x = -Math.PI / 2;
      o.position.set(x, y, z);
      o.receiveShadow = true;
      this.junk.push(o.geometry);
      strips.add(o);
    };
    strips.userData.lay = (items: XZ[]) => {
      strips.clear();
      const rows = [...new Set(items.map((p) => p.z))];
      const spanZ = Math.max(...rows) - Math.min(...rows);
      if (spanZ > 0) strip(0.9, spanZ, 0, (Math.max(...rows) + Math.min(...rows)) / 2, 0.012);
      for (const z of rows) {
        const xs = items.filter((p) => p.z === z).map((p) => p.x);
        const w = Math.max(...xs) - Math.min(...xs);
        if (w > 0) strip(w, 0.9, 0, z, 0.016);
      }
    };
    strips.userData.mat = stripMat;
    group.add(land, strips);

    const things = ids.map((id, i) => {
      const g = makeThing(id, this.paints);
      g.rotation.y = TURN;
      const holder = new T.Group();
      holder.add(g);
      if (pool) {
        const p = new T.Mesh(new T.PlaneGeometry(4.4, 4.4), pool);
        p.rotation.x = -Math.PI / 2;
        p.position.y = 0.03;
        p.renderOrder = 1;
        this.junk.push(p.geometry);
        holder.add(p);
      }
      g.children.forEach((o) => { if (o.userData.move) this.movers.push({ o, kind: o.userData.move as string, seed: at * 9 + i * 1.7 + this.movers.length }); });
      group.add(holder);
      return holder;
    });

    // Trees and lamps on the rim, and a small grove in the middle where nothing stands
    const grove = ids.length > 6 ? 0 : 6;
    const spots: Isle['spots'] = [];
    for (let i = 0; i < TREES; i++) spots.push({ a: ((i + rnd() * 0.5) / TREES) * Math.PI * 2, f: 0.9 + rnd() * 0.05, s: 0.5 + rnd() * 0.36 });
    for (let i = 0; i < grove; i++) spots.push({ a: i * 1.047, f: 0.16, s: 0.66 });
    const inst = (geo: T.BufferGeometry, mat: T.Material, n: number) => {
      const o = new T.InstancedMesh(geo, mat, n);
      o.castShadow = true;
      o.frustumCulled = false;
      this.keep(o);
      group.add(o);
      return o;
    };
    const trunks = inst(new T.CylinderGeometry(0.06, 0.09, 0.5, 6).translate(0, 0.25, 0), lam('#8a5230'), spots.length);
    const crown = makeProp(this.paints, (k) => {
      k.ball(0.36, '#ffffff', 0, 0.72, 0);
      k.ball(0.26, '#ffffff', 0.14, 0.98, 0.08);
      k.ball(0.25, '#e8e8e8', -0.22, 0.86, 0.1);
    });
    const crowns = inst((crown.children[0] as T.Mesh).geometry, new T.MeshLambertMaterial({ vertexColors: true }), spots.length);
    const c = new T.Color();
    spots.forEach((_, i) => crowns.setColorAt(i, c.set(LEAVES[Math.floor(rnd() * LEAVES.length)])));
    const posts = inst(new T.CylinderGeometry(0.035, 0.05, 1.05, 6).translate(0, 0.52, 0), lam('#6b4a35'), LAMPS);
    const bulbs = inst(new T.SphereGeometry(0.13, 10, 8).translate(0, 1.12, 0), night ? new T.MeshBasicMaterial({ color: new T.Color('#ffbe4a').multiplyScalar(1.35) }) : lam('#fff3d2'), LAMPS);
    const isle: Isle = { group, things, land, grass, path, strips, trunks, crowns, posts, bulbs, spots, grove };
    this.scene.add(group);
    return isle;
  }

  /** Bends the round land of an island towards the rounded rectangle of the open one. */
  private bend(it: Isle, m: number) {
    if (it.land.userData.m === m) return;
    it.land.userData.m = m;
    for (const o of it.land.children as T.Mesh[]) {
      const p = o.geometry.attributes.position as T.BufferAttribute;
      const raw = (o.userData.raw ??= p.array.slice()) as Float32Array;
      for (let i = 0; i < p.count; i++) {
        const x = raw[i * 3];
        const z = raw[i * 3 + 2];
        const s = shore(Math.atan2(x, z), m);
        const r = Math.hypot(x, z);
        p.setX(i, r * s.x);
        p.setZ(i, r * s.z);
      }
      p.needsUpdate = true;
    }
  }

  private makeBridge(a: XZ, b: XZ): T.Group {
    const len = Math.hypot(b.x - a.x, b.z - a.z) - ISLE_R * 2 + 2.6;
    const g = makeProp(this.paints, (k) => {
      for (let i = 0; i < 16; i++) {
        const t = i / 15 - 0.5;
        k.box(len / 15 + 0.02, 0.1, 0.8, i % 2 ? '#c98a55' : '#b97744', t * len, 0.46 * (1 - 4 * t * t) - 0.08, 0);
      }
      for (const z of [-0.42, 0.42]) for (let i = 0; i < 6; i++) {
        const t = i / 5 - 0.5;
        k.cyl(0.035, 0.035, 0.42, PROP.WOOD, t * len, 0.46 * (1 - 4 * t * t), z, 5);
      }
    });
    g.position.set((a.x + b.x) / 2, 0, (a.z + b.z) / 2);
    g.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x);
    this.scene.add(g);
    return g;
  }

  private makeBoat(): T.Group {
    return makeProp(this.paints, (k) => {
      k.ball(0.5, '#a4552d', 0, 0, 0).scale.set(1.5, 0.42, 0.55);
      k.cyl(0.03, 0.03, 1.5, PROP.WOOD, 0, 0.1, 0, 5);
      k.slab(new T.Shape([new T.Vector2(0.06, 0), new T.Vector2(0.85, 0), new T.Vector2(0.06, 1.25)]), 0.02, '#fff3dd', 0, 0.3, 0);
      k.slab(new T.Shape([new T.Vector2(-0.06, 0), new T.Vector2(-0.5, 0), new T.Vector2(-0.06, 0.95)]), 0.02, '#f58a3c', 0, 0.3, 0);
      if (this.night) k.ball(0.12, PROP.glow('#ffd27a', 1.6), -0.62, 0.32, 0);
    });
  }

  private makeBird(): T.Group {
    const g = new T.Group();
    const mat = new T.MeshBasicMaterial({ color: '#ffffff', side: T.DoubleSide });
    this.junk.push(mat);
    for (const k of [-1, 1]) {
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.BufferAttribute(new Float32Array([0, 0, -0.12, 0, 0, 0.12, 0.62 * k, 0.05, 0.02]), 3));
      this.junk.push(geo);
      const w = new T.Mesh(geo, mat);
      w.userData.k = k;
      g.add(w);
    }
    this.scene.add(g);
    return g;
  }

  private goal(): State {
    return { cam: this.focus === null ? this.plan.overview : this.plan.views[this.focus].cam, isles: poseOf(this.plan, this.focus) };
  }

  /** New size, or another room for the picture; the city jumps to its place, it does not fly. */
  fit(plan: Plan, box: Box) {
    if (this.gone) return;
    this.plan = plan;
    this.box = box;
    this.renderer.setPixelRatio(getSafePixelRatio(2, 1.25));
    this.renderer.setSize(box.w, box.h, false);
    this.isles.forEach((s, i) => (s.strips.userData.lay as (p: XZ[]) => void)(plan.views[i].items));
    if (this.began < 0) {
      this.now = this.goal();
      this.place(this.now);
    }
    this.draw(performance.now());
    this.wake();
  }

  look(focus: number | null, fly = true) {
    if (focus === this.focus || this.gone) return;
    this.focus = focus;
    if (!fly) {
      this.now = this.goal();
      this.place(this.now);
      this.draw(performance.now());
      return;
    }
    this.from = this.now;
    this.began = performance.now();
    this.wake();
  }

  private place(s: State) {
    const { cam, isles } = s;
    const open = Math.max(...isles.map((p) => p.m));
    const m4 = new T.Matrix4();
    const q = new T.Quaternion();
    const v = new T.Vector3();
    const k = new T.Vector3();
    isles.forEach((p, i) => {
      const it = this.isles[i];
      const view = this.plan.views[i];
      const ring = this.plan.rings[i];
      const sx = mix(1, view.rx / ISLE_R, p.m);
      const sz = mix(1, view.rz / ISLE_R, p.m);
      it.group.position.set(p.x, 0, p.z);
      // Far away and out of the picture while another island is open
      it.group.visible = Math.abs(p.x - cam.u) < 34 && Math.abs(p.z) < 40;
      it.land.scale.set(sx, 1, sz);
      if (it.group.visible) this.bend(it, p.m);
      (it.path.material as T.Material).opacity = Math.max(0, 1 - p.m * 2.2);
      it.path.visible = p.m < 0.45;
      (it.strips.userData.mat as T.Material).opacity = Math.max(0, p.m * 2 - 1);
      it.strips.visible = p.m > 0.5;
      it.things.forEach((g, n) => {
        // A little hop on the way, one after the other
        const hop = Math.sin(Math.PI * p.m) * (0.5 + (n % 3) * 0.25);
        g.position.set(mix(ring[n].x, view.items[n].x, p.m), hop, mix(ring[n].z, view.items[n].z, p.m));
        g.scale.setScalar(mix(RING_SCALE, ROW_SCALE, p.m));
      });
      const rx = ISLE_R * sx;
      const rz = ISLE_R * sz;
      it.spots.forEach((t, n) => {
        const inGrove = n >= TREES;
        const size = inGrove ? t.s * (1 - p.m) : t.s * mix(1, 1.1, p.m);
        const s = shore(t.a, p.m);
        v.set(rx * t.f * s.x, 0, rz * t.f * s.z);
        m4.compose(v, q, k.setScalar(Math.max(0.0001, size)));
        it.trunks.setMatrixAt(n, m4);
        it.crowns.setMatrixAt(n, m4);
      });
      for (let n = 0; n < LAMPS; n++) {
        const a = ((n + 0.5) / LAMPS) * Math.PI * 2;
        const s = shore(a, p.m);
        const f = mix(0.83, 0.91, p.m);
        m4.compose(v.set(rx * f * s.x, 0, rz * f * s.z), q, k.setScalar(1));
        it.posts.setMatrixAt(n, m4);
        it.bulbs.setMatrixAt(n, m4);
      }
      for (const o of [it.trunks, it.crowns, it.posts, it.bulbs]) o.instanceMatrix.needsUpdate = true;
    });
    const near = Math.max(0, 1 - open * 5);
    this.bridges.forEach((b) => {
      b.visible = near > 0;
      b.scale.setScalar(Math.max(0.001, near));
    });
    for (const o of [...this.boats.map((b) => b.g), ...this.birds]) o.visible = open < 0.5;
    const c = this.camera;
    const { w, h, top, bottom } = this.box;
    const up = (bottom - top) / 2 / cam.unit; // the free room is not in the middle of the canvas
    c.left = cam.u - w / 2 / cam.unit;
    c.right = cam.u + w / 2 / cam.unit;
    c.top = cam.v - up + h / 2 / cam.unit;
    c.bottom = cam.v - up - h / 2 / cam.unit;
    c.position.set(0, 60 * Math.sin(EL), 60 * Math.cos(EL));
    c.lookAt(0, 0, 0);
    c.updateProjectionMatrix();
    const r = mix(this.plan.shape === 'wide' ? 21 : 19, 11.5, open);
    const sc = this.sun.shadow.camera;
    if (sc.right !== r) {
      Object.assign(sc, { left: -r, right: r, top: r, bottom: -r });
      sc.updateProjectionMatrix();
    }
    this.renderer.shadowMap.needsUpdate = true;
  }

  /** Little life: flames, the wheel of the Rashis, boats, birds, light on the water. */
  private live(ms: number) {
    const t = ms / 1000;
    for (const { o, kind, seed } of this.movers) {
      if (kind === 'flame') o.scale.set(1, 1 + 0.09 * Math.sin(t * 7 + seed) + 0.05 * Math.sin(t * 13 + seed * 3), 1);
      else if (kind === 'spin') o.rotation.z = -t * 0.18;
      else o.rotation.y = t * 0.45;
    }
    this.boats.forEach((b, i) => {
      const s = Math.sin(t * 0.11 + i * 2);
      b.g.position.set(b.x + s * 0.9 * Math.cos(b.turn), -0.5 + 0.05 * Math.sin(t * 1.4 + i), b.z - s * 0.9 * Math.sin(b.turn));
      b.g.rotation.x = 0.05 * Math.sin(t * 1.1 + i);
    });
    this.birds.forEach((b, i) => {
      const way = ((t * 0.9 + i * 0.7) % 34) - 17;
      b.position.set(way, 5 + i * 0.5, 2 - way * 0.35 + i * 1.3);
      b.children.forEach((w) => { w.rotation.z = (w.userData.k as number) * 0.55 * Math.sin(t * 6 + i); });
    });
    this.glints.position.x = 0.5 * Math.sin(t * 0.25);
  }

  /** One picture of this moment. */
  draw(ms: number) {
    this.live(ms);
    this.renderer.render(this.scene, this.camera);
  }

  private wake() {
    if (!this.gone && this.seen) this.loop.start();
  }

  private frame(ms: number) {
    if (this.gone) return;
    if (this.began >= 0) {
      const p = Math.min(1, (ms - this.began) / FLIGHT);
      const t = ease(Math.max(0, p));
      const to = this.goal();
      this.now = {
        cam: { u: mix(this.from.cam.u, to.cam.u, t), v: mix(this.from.cam.v, to.cam.v, t), unit: Math.exp(mix(Math.log(this.from.cam.unit), Math.log(to.cam.unit), t)) },
        isles: to.isles.map((g, i) => ({ x: mix(this.from.isles[i].x, g.x, t), z: mix(this.from.isles[i].z, g.z, t), m: mix(this.from.isles[i].m, g.m, t) })),
      };
      this.place(this.now);
      if (p >= 1) this.began = -1;
    }
    this.draw(ms);
  }

  private lost = (e: Event) => {
    e.preventDefault();
    if (!this.gone) this.onLost?.();
  };

  dispose() {
    this.gone = true;
    this.loop.stop();
    this.unwatch?.();
    this.canvas.removeEventListener('webglcontextlost', this.lost);
    this.scene.traverse((o) => (o as T.Mesh).geometry?.dispose());
    this.junk.forEach((x) => x.dispose());
    this.paints.dispose();
    this.sun.shadow.map?.dispose();
    releaseGl(this.renderer);
  }
}

/** Sun from the left by day; at night a pale Moon and warm light from the lamps below. */
export function lightUp(scene: T.Scene, sun: T.DirectionalLight, night: boolean, range = 19) {
  scene.add(night ? new T.HemisphereLight('#a9b8ff', '#ffb877', 2.1) : new T.HemisphereLight('#dff0ff', '#b98a5a', 1.7));
  sun.color.set(night ? '#b9caff' : '#fff0d0');
  sun.intensity = night ? 1.15 : 3;
  sun.position.set(-22, 32, 10);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0008;
  sun.shadow.normalBias = 0.04;
  sun.shadow.radius = 4;
  Object.assign(sun.shadow.camera, { left: -range, right: range, top: range, bottom: -range, near: 1, far: 90 });
  scene.add(sun, sun.target);
}
