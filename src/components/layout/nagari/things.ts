// ============================================================================
//  THE 24 THINGS OF DIVYA NAGARI — one small 3D model for each service, all made by the app
//  (no model file). A thing stands on a round plate of radius 1, looks towards +z and is about
//  2 to 3 units high. bakeThing() joins its parts, so a thing costs two to four draws.
// ============================================================================
import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** Same ids as the services (SevaMenu.tsx). */
export type ThingId =
  | 'muhurat' | 'choghadiya' | 'hora' | 'lagna' | 'compass' | 'disha' | 'dosha' | 'book'
  | 'festivals' | 'calendar' | 'print' | 'todo' | 'status' | 'vivah' | 'family'
  | 'rashi' | 'kundali' | 'milan' | 'palm'
  | 'mala' | 'meditation' | 'puja' | 'journey' | 'sky';
type Kind = 'matte' | 'gold' | 'glow' | 'glass';
type Move = 'flame' | 'spin' | 'orbit';
type Colour = string | { c: string; kind: Kind; k?: number };

const GOLD: Colour = { c: '#f4b93a', kind: 'gold' };
const BRASS: Colour = { c: '#d0922e', kind: 'gold' };
const GLASS: Colour = { c: '#dff4ff', kind: 'glass' };
const glow = (c: string, k = 1.5): Colour => ({ c, kind: 'glow', k });
const SAND = '#e8b57c', SAND2 = '#cf8f55', RED = '#b3263a', SAF = '#f07a1f', CREAM = '#fff0d4', BLUE = '#2461a8', NIGHT = '#1d2f63';
const LEAF = '#4f9d45', WOOD = '#8a5230', PINK = '#ef7f9f', TEAL = '#1d8a86', LAMP = '#ffcf55';

/** Parts of one thing while it is built. */
class Kit {
  readonly root = new T.Group();
  constructor(private at: T.Object3D = new T.Group()) {
    this.root.add(this.at);
  }

  /** A part of its own group (a wheel, a planet) inside this thing. */
  sub(x: number, y: number, z: number, move?: Move): Kit {
    const k = new Kit();
    k.root.position.set(x, y, z);
    if (move) k.root.userData.move = move;
    this.at.add(k.root);
    return k;
  }

  add(g: T.BufferGeometry, c: Colour, x = 0, y = 0, z = 0): T.Mesh {
    const m = new T.Mesh(g);
    m.userData.paint = typeof c === 'string' ? { c, kind: 'matte' } : c;
    m.position.set(x, y, z);
    this.at.add(m);
    return m;
  }

  box(w: number, h: number, d: number, c: Colour, x = 0, y = 0, z = 0) { return this.add(new T.BoxGeometry(w, h, d), c, x, y + h / 2, z); }
  cyl(a: number, b: number, h: number, c: Colour, x = 0, y = 0, z = 0, s = 24) { return this.add(new T.CylinderGeometry(a, b, h, s), c, x, y + h / 2, z); }
  ball(r: number, c: Colour, x = 0, y = 0, z = 0) { const s = r < 0.13 ? 8 : r < 0.3 ? 14 : 22; return this.add(new T.SphereGeometry(r, s, Math.round(s * 0.7)), c, x, y, z); }
  turn(pts: number[][], c: Colour, x = 0, y = 0, z = 0, s = 24) { return this.add(new T.LatheGeometry(pts.map((p) => new T.Vector2(p[0], p[1])), s), c, x, y, z); }
  ring(r: number, t: number, c: Colour, x = 0, y = 0, z = 0) { return this.add(new T.TorusGeometry(r, t, 8, 36), c, x, y, z); }
  tube(pts: number[][], r: number, c: Colour) { return this.add(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(p[0], p[1], p[2]))), 14, r, 7), c); }
  slab(s: T.Shape, depth: number, c: Colour, x: number, y: number, z: number, round = 0) {
    return this.add(new T.ExtrudeGeometry(s, { depth, bevelEnabled: round > 0, bevelSize: round, bevelThickness: round, bevelSegments: 2, curveSegments: 14 }), c, x, y, z);
  }

  /** A picture painted on a flat piece. */
  face(g: T.BufferGeometry, draw: (c: CanvasRenderingContext2D, n: number) => void, x: number, y: number, z: number) {
    const m = this.add(g, '#ffffff', x, y, z);
    m.userData.draw = draw;
    return m;
  }

  plate(c = CREAM) {
    this.cyl(1.05, 1.13, 0.16, c, 0, 0, 0, 36);
    this.cyl(0.96, 0.96, 0.06, SAND, 0, 0.16, 0, 36);
  }

  flag(x: number, y: number, z: number, c = SAF, s = 1) {
    this.cyl(0.025 * s, 0.025 * s, 0.7 * s, WOOD, x, y, z, 6);
    const t = new T.Shape([new T.Vector2(0, 0), new T.Vector2(0.5 * s, -0.14 * s), new T.Vector2(0, -0.3 * s)]);
    this.slab(t, 0.015, c, x, y + 0.7 * s, z).rotation.y = -0.2;
  }

  flame(x: number, y: number, z: number, s = 1) {
    const f = this.sub(x, y, z, 'flame');
    f.turn([[0, 0], [0.16 * s, 0.12 * s], [0.17 * s, 0.24 * s], [0.08 * s, 0.46 * s], [0, 0.62 * s]], glow('#ff9d1c', 1.25), 0, 0, 0, 14);
    f.turn([[0, 0.04 * s], [0.08 * s, 0.13 * s], [0.03 * s, 0.32 * s], [0, 0.38 * s]], glow('#fff2b0', 1.6), 0, 0, 0.12 * s, 10);
  }

  spire(r: number, h: number, c: Colour, x: number, y: number, z: number) {
    const pts: number[][] = [];
    for (let i = 0; i <= 14; i++) {
      const t = i / 14;
      pts.push([r * (1 - 0.12 * t - 0.62 * t ** 3) * (i % 2 ? 1 : 0.95), h * t]);
    }
    this.turn(pts, c, x, y, z, 16);
    this.cyl(r * 0.42, r * 0.42, 0.1, SAND2, x, y + h, z);
    this.ball(r * 0.16, GOLD, x, y + h + 0.18, z);
    this.turn([[0.03, 0], [0.05, 0.05], [0, 0.22]], GOLD, x, y + h + 0.28, z, 8);
  }
}

const shape = (pts: number[][]) => new T.Shape(pts.map((p) => new T.Vector2(p[0], p[1])));
const heart = () => {
  const s = new T.Shape();
  s.moveTo(0, -0.22);
  s.bezierCurveTo(-0.42, 0.06, -0.24, 0.36, 0, 0.16);
  s.bezierCurveTo(0.24, 0.36, 0.42, 0.06, 0, -0.22);
  return s;
};
const round = (n: number, f: (a: number, i: number) => void) => {
  for (let i = 0; i < n; i++) f((i / n) * Math.PI * 2, i);
};

const MAKE: Record<ThingId, (g: Kit) => void> = {
  muhurat(g) {
    g.box(2.2, 0.18, 2.2, SAND2);
    g.box(1.2, 0.95, 1.2, SAND, 0, 0.18, -0.2);
    g.spire(0.72, 1.55, '#e9a45e', 0, 1.1, -0.2);
    g.box(0.95, 0.7, 0.7, CREAM, 0, 0.18, 0.6);
    g.turn([[0.66, 0], [0.5, 0.22], [0.2, 0.36], [0, 0.42]], SAF, 0, 0.88, 0.6, 4).rotation.y = Math.PI / 4;
    g.box(0.32, 0.5, 0.06, '#5b1626', 0, 0.18, 0.96);
    g.flag(0, 2.9, -0.2, RED, 0.9);
  },
  choghadiya(g) {
    g.plate();
    g.box(0.95, 1.7, 0.95, CREAM, 0, 0.2);
    g.box(1.15, 0.12, 1.15, RED, 0, 1.85);
    g.cyl(0, 0.86, 0.7, RED, 0, 1.97, 0, 4).rotation.y = Math.PI / 4;
    g.ball(0.09, GOLD, 0, 2.72);
    const dial = (c: CanvasRenderingContext2D, n: number) => {
      ['#2f9e63', '#f5b942', '#b3263a', '#2f9e63', '#f07a1f', '#f5b942', '#b3263a', '#2f9e63'].forEach((f, i) => {
        c.fillStyle = f;
        c.beginPath();
        c.moveTo(n / 2, n / 2);
        c.arc(n / 2, n / 2, n / 2, (i * Math.PI) / 4, ((i + 1) * Math.PI) / 4);
        c.fill();
      });
      c.fillStyle = '#fff';
      c.beginPath();
      c.arc(n / 2, n / 2, n * 0.3, 0, 7);
      c.fill();
      c.strokeStyle = '#3a1020';
      c.lineWidth = n * 0.055;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(n / 2, n * 0.27);
      c.lineTo(n / 2, n / 2);
      c.lineTo(n * 0.67, n * 0.58);
      c.stroke();
    };
    g.face(new T.CircleGeometry(0.42, 32), dial, 0, 1.32, 0.49);
    g.face(new T.CircleGeometry(0.42, 32), dial, 0.49, 1.32, 0).rotation.y = Math.PI / 2;
  },
  hora(g) {
    g.plate();
    for (const y of [0.22, 2.1]) g.cyl(0.7, 0.7, 0.14, WOOD, 0, y);
    round(4, (a) => g.cyl(0.05, 0.05, 1.8, GOLD, 0.58 * Math.cos(a + 0.78), 0.34, 0.58 * Math.sin(a + 0.78), 8));
    g.turn([[0, 0], [0.46, 0], [0.44, 0.2], [0, 0.52]], SAF, 0, 0.37);
    g.turn([[0, 0], [0.32, 0.36], [0, 0.38]], SAF, 0, 1.27);
    g.cyl(0.025, 0.025, 0.5, SAF, 0, 0.82, 0, 6);
    g.turn([[0.5, 0], [0.5, 0.35], [0.07, 0.87], [0.5, 1.4], [0.5, 1.75]], GLASS, 0, 0.35);
  },
  lagna(g) {
    g.plate();
    g.add(new T.CylinderGeometry(0.7, 0.7, 0.16, 40), glow('#ffc233', 1), 0, 1.02, -0.1).rotation.x = Math.PI / 2;
    for (let i = 0; i < 9; i++) {
      const a = (i / 8) * Math.PI;
      g.add(new T.ConeGeometry(0.09, 0.32, 4), SAF, 0.95 * Math.cos(a), 1.02 + 0.95 * Math.sin(a), -0.1).rotation.z = a - Math.PI / 2;
    }
    g.ball(0.5, TEAL, -0.45, 0.22, 0.32).scale.y = 0.9;
    g.ball(0.62, '#2f9e63', 0.4, 0.22, 0.32).scale.y = 0.9;
    g.ball(0.42, '#246f5c', 0.05, 0.22, 0.42).scale.y = 0.9;
  },
  compass(g) {
    g.cyl(1.1, 1.18, 0.22, BRASS, 0, 0, 0, 40);
    g.face(new T.CircleGeometry(1, 40), (c, n) => {
      c.fillStyle = '#fff4dc';
      c.fillRect(0, 0, n, n);
      c.translate(n / 2, n / 2);
      c.strokeStyle = BLUE;
      c.lineWidth = n * 0.024;
      c.beginPath();
      c.arc(0, 0, n * 0.4, 0, 7);
      c.stroke();
      for (let i = 0; i < 8; i++) {
        c.rotate(Math.PI / 4);
        c.fillStyle = i % 2 ? BLUE : '#9db9dc';
        c.beginPath();
        c.moveTo(0, -n * (i % 2 ? 0.36 : 0.24));
        c.lineTo(n * 0.05, 0);
        c.lineTo(-n * 0.05, 0);
        c.fill();
      }
    }, 0, 0.235, 0).rotation.x = -Math.PI / 2;
    const needle = g.sub(0, 0.5, 0);
    needle.add(new T.ConeGeometry(0.17, 0.85, 4), RED, 0, 0, -0.42).rotation.x = -Math.PI / 2;
    needle.add(new T.ConeGeometry(0.17, 0.85, 4), '#f7f3ea', 0, 0, 0.42).rotation.x = Math.PI / 2;
    needle.root.rotation.y = -0.6;
    g.ball(0.15, GOLD, 0, 0.5);
  },
  disha(g) {
    g.plate();
    g.cyl(0.08, 0.1, 2.3, WOOD, 0, 0.2);
    const s = () => shape([[-0.75, -0.17], [0.55, -0.17], [0.85, 0], [0.55, 0.17], [-0.75, 0.17]]);
    ([[1.95, 0.35, SAF], [1.45, -0.6, TEAL], [0.95, 1, RED]] as const).forEach(([y, a, c]) => { g.slab(s(), 0.1, c, 0, y, 0.04).rotation.y = a; });
    g.ball(0.13, GOLD, 0, 2.58);
  },
  dosha(g) {
    g.plate();
    g.box(1.1, 0.85, 1.1, '#6d5aa8', 0, 0.2);
    g.box(0.34, 0.55, 0.06, '#2a1c55', 0, 0.2, 0.56);
    g.cyl(0.5, 0.5, 0.14, CREAM, 0, 1.05);
    // Half-moon with the horns to the right: outer arc, then the inner one back
    const s = new T.Shape();
    s.absarc(0, 0, 0.66, 1.05, Math.PI * 2 - 1.05, false);
    s.absarc(0.33, 0, 0.573, Math.PI * 2 - 1.57, 1.57, true);
    g.slab(s, 0.16, { c: '#ffd45c', kind: 'glow', k: 1.1 }, 0, 1.84, -0.08, 0.03).rotation.z = 0.3;
  },
  book(g) {
    g.box(1.9, 0.3, 1.3, SAND2);
    const b = g.sub(0, 0.62, 0);
    for (const k of [-1, 1]) {
      b.box(1.12, 0.07, 1.45, RED, 0.56 * k, -0.02, 0);
      const s = new T.Shape();
      s.moveTo(0, 0);
      s.bezierCurveTo(0.3 * k, 0.2, 0.7 * k, 0.2, 1.05 * k, 0.1);
      s.lineTo(1.05 * k, 0);
      s.lineTo(0, 0);
      b.slab(s, 1.34, CREAM, 0, 0.05, -0.67);
      for (let i = 0; i < 4; i++) b.box(0.66, 0.012, 0.055, '#c88b5c', 0.58 * k, 0.225, -0.42 + i * 0.27).rotation.z = -0.05 * k;
    }
    b.root.rotation.x = 0.55;
  },
  festivals(g) {
    g.plate();
    g.turn([[0, 0], [0.42, 0.03], [0.86, 0.36], [0.95, 0.55], [0.86, 0.55], [0.6, 0.34], [0, 0.26]], '#d2622a', 0, 0.22);
    round(16, (a) => g.ball(0.055, GOLD, 0.86 * Math.cos(a), 0.62, 0.86 * Math.sin(a)));
    g.cyl(0.76, 0.76, 0.03, LAMP, 0, 0.66);
    g.flame(0, 0.68, 0, 2);
  },
  calendar(g) {
    g.plate();
    g.box(1.5, 1.6, 0.4, RED, 0, 0.22);
    g.face(new T.PlaneGeometry(1.3, 1.1), (c, n) => {
      c.fillStyle = '#fffaf0';
      c.fillRect(0, 0, n, n);
      const q = n / 256;
      for (let r = 0; r < 4; r++) for (let k = 0; k < 5; k++) {
        c.fillStyle = r === 2 && k === 3 ? RED : k === 0 ? SAF : '#d9cdb8';
        c.fillRect((22 + k * 45) * q, (20 + r * 56) * q, 32 * q, 40 * q);
      }
    }, 0, 0.86, 0.21);
    for (const x of [-0.4, 0.4]) g.ring(0.13, 0.04, GOLD, x, 1.86, 0).rotation.y = Math.PI / 2;
  },
  print(g) {
    g.plate();
    g.box(1.6, 0.75, 1, BLUE, 0, 0.22);
    g.box(1.2, 0.25, 0.7, NIGHT, 0, 0.97);
    g.box(1, 1, 0.04, CREAM, 0, 1.05, -0.35).rotation.x = -0.25;
    const o = g.sub(0, 0.42, 0.72);
    o.box(1, 0.04, 0.95, CREAM);
    [SAF, RED, TEAL].forEach((c, i) => o.box(0.7, 0.02, 0.09, c, 0, 0.04, -0.2 + i * 0.22));
    o.root.rotation.x = 0.35;
    g.ball(0.07, glow('#5dff9a', 1), 0.6, 0.82, 0.51);
  },
  todo(g) {
    g.plate();
    g.box(1.3, 1.7, 0.22, WOOD, 0, 0.22);
    g.face(new T.PlaneGeometry(1.1, 1.4), (c, n) => {
      const q = n / 256;
      c.scale(q, q);
      c.fillStyle = '#fffaf0';
      c.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 4; i++) {
        const y = 38 + i * 60;
        c.fillStyle = '#d9cdb8';
        c.fillRect(92, y - 7, 134, 15);
        c.fillStyle = i < 3 ? '#2f9e63' : '#e4d8c4';
        c.beginPath();
        c.arc(48, y, 21, 0, 7);
        c.fill();
        if (i > 2) continue;
        c.strokeStyle = '#fff';
        c.lineWidth = 7;
        c.beginPath();
        c.moveTo(38, y);
        c.lineTo(46, y + 8);
        c.lineTo(59, y - 9);
        c.stroke();
      }
    }, 0, 1.02, 0.12);
    g.box(0.5, 0.16, 0.3, GOLD, 0, 1.84);
  },
  status(g) {
    g.plate();
    g.box(1.3, 1.75, 0.18, GOLD, 0, 0.22);
    g.face(new T.PlaneGeometry(1.08, 1.5), (c, n) => {
      const q = n / 256;
      c.scale(q, q);
      const s = c.createLinearGradient(0, 0, 0, 256);
      s.addColorStop(0, '#ff9f4a');
      s.addColorStop(1, '#ffe0a0');
      c.fillStyle = s;
      c.fillRect(0, 0, 256, 256);
      c.fillStyle = '#fff6d0';
      c.beginPath();
      c.arc(170, 85, 34, 0, 7);
      c.fill();
      c.fillStyle = '#7a1f3d';
      c.beginPath();
      [[0, 256], [0, 190], [70, 120], [135, 185], [190, 145], [256, 210], [256, 256]].forEach(([x, y]) => c.lineTo(x, y));
      c.fill();
    }, 0, 1.08, 0.1);
    round(6, (a) => g.ball(0.13, PINK, 0.58 + 0.17 * Math.cos(a), 0.42 + 0.17 * Math.sin(a), 0.18));
    g.ball(0.11, GOLD, 0.58, 0.42, 0.26);
  },
  vivah(g) {
    g.box(2.1, 0.2, 2.1, RED);
    g.box(1.8, 0.08, 1.8, GOLD, 0, 0.2);
    for (const x of [-0.8, 0.8]) for (const z of [-0.8, 0.8]) {
      g.cyl(0.07, 0.07, 1.45, CREAM, x, 0.28, z, 10);
      g.ball(0.12, SAF, x, 1, z);
      g.ball(0.12, GOLD, x, 0.55, z);
    }
    g.turn([[1.38, 0], [0.95, 0.24], [0.42, 0.42], [0.16, 0.8], [0, 0.9]], RED, 0, 1.7, 0, 4).rotation.y = Math.PI / 4;
    for (let k = 0; k < 2; k++) for (let i = 0; i <= 12; i++) {
      const u = -0.9 + i * 0.15;
      g.ball(0.075, i % 2 ? SAF : GOLD, k ? 0.95 : u, 1.7 - 0.2 * Math.abs(Math.sin(i * 0.785)), k ? u : 0.95);
    }
    g.box(0.5, 0.16, 0.5, SAND2, 0, 0.28);
    g.flame(0, 0.44, 0, 0.8);
    g.ball(0.1, GOLD, 0, 2.66);
  },
  family(g) {
    g.plate();
    g.box(1.3, 0.85, 1, CREAM, 0, 0.2);
    // A gable roof along the front
    g.slab(shape([[-0.68, 0], [0.68, 0], [0, 0.62]]), 1.5, SAF, -0.75, 1.05, 0).rotation.y = Math.PI / 2;
    g.box(0.32, 0.5, 0.05, RED, 0, 0.2, 0.51);
    for (const x of [-0.42, 0.42]) g.box(0.22, 0.24, 0.05, glow('#ffd98a', 0.9), x, 0.55, 0.5);
    g.slab(heart(), 0.12, glow('#ff5d7c', 1), 0, 2.1, -0.06, 0.03);
  },
  rashi(g) {
    g.plate();
    for (const k of [-1, 1]) g.cyl(0.05, 0.07, 1.35, WOOD, 0.28 * k, 0.2, -0.12, 8).rotation.z = 0.35 * k;
    const w = g.sub(0, 1.42, 0.05, 'spin');
    w.ring(0.95, 0.07, GOLD);
    w.ring(0.5, 0.05, RED);
    w.ball(0.17, glow('#ffb21f', 1.1));
    const C = [RED, SAF, '#f5c542', '#2f9e63', TEAL, BLUE];
    round(12, (a, i) => {
      const s = w.cyl(0.025, 0.025, 0.9, GOLD, 0, 0, 0, 5);
      s.position.set(0.5 * Math.cos(a), 0.5 * Math.sin(a), 0);
      s.rotation.z = a - Math.PI / 2;
      w.ball(0.15, C[i % 6], 0.95 * Math.cos(a), 0.95 * Math.sin(a), 0.03);
    });
  },
  kundali(g) {
    g.plate();
    g.box(1.75, 1.75, 0.16, GOLD, 0, 0.3, 0);
    g.face(new T.PlaneGeometry(1.55, 1.55), (c, n) => {
      const q = n / 256;
      c.scale(q, q);
      c.fillStyle = '#fff1cf';
      c.fillRect(0, 0, 256, 256);
      c.strokeStyle = RED;
      c.lineWidth = 9;
      c.strokeRect(8, 8, 240, 240);
      c.beginPath();
      [[8, 8, 248, 248], [248, 8, 8, 248], [128, 8, 248, 128], [248, 128, 128, 248], [128, 248, 8, 128], [8, 128, 128, 8]].forEach(([a, b, d, e]) => {
        c.moveTo(a, b);
        c.lineTo(d, e);
      });
      c.stroke();
      ([[128, 66, SAF], [66, 128, BLUE], [190, 128, '#2f9e63'], [128, 190, RED]] as const).forEach(([x, y, f]) => {
        c.fillStyle = f;
        c.beginPath();
        c.arc(x, y, 15, 0, 7);
        c.fill();
      });
    }, 0, 1.175, 0.09);
  },
  milan(g) {
    g.plate();
    g.ring(0.62, 0.1, GOLD, -0.34, 1, 0).rotation.y = 0.35;
    g.ring(0.62, 0.1, { c: '#e4ebf3', kind: 'gold' }, 0.38, 1, 0).rotation.y = -0.45;
    g.add(new T.OctahedronGeometry(0.2), glow('#ff5d7c', 1.1), -0.34, 1.78, 0);
    g.add(new T.OctahedronGeometry(0.2), glow('#58b7ff', 1.1), 0.38, 1.78, 0);
  },
  palm(g) {
    const c = '#eeb387';
    g.plate();
    g.add(new T.CapsuleGeometry(0.42, 0.42, 6, 18), c, 0, 0.98, 0).scale.z = 0.45;
    g.cyl(0.3, 0.34, 0.4, RED, 0, 0.2);
    [[-0.31, 0.62, 0.12], [-0.1, 0.78, 0.03], [0.12, 0.74, -0.05], [0.33, 0.56, -0.15]].forEach(([x, l, r]) => {
      g.add(new T.CapsuleGeometry(0.095, l, 4, 10), c, x * 1.08, 1.42 + l / 2, 0).rotation.z = r;
    });
    g.add(new T.CapsuleGeometry(0.11, 0.5, 4, 10), c, 0.58, 1.12, 0.05).rotation.z = -0.75;
    g.tube([[-0.36, 1.2, 0.2], [0, 1.12, 0.24], [0.3, 1.32, 0.2]], 0.02, RED);
    g.tube([[-0.34, 0.95, 0.2], [0.05, 0.98, 0.24], [0.36, 1.13, 0.2]], 0.02, RED);
    g.tube([[0.05, 0.66, 0.2], [0.08, 0.95, 0.24], [0.36, 1.13, 0.2]], 0.02, RED);
  },
  mala(g) {
    g.plate();
    round(26, (t, i) => {
      const a = t - Math.PI / 2;
      const r = 0.86 + 0.06 * Math.cos(2 * a);
      g.ball(0.118, i % 2 ? '#7a3418' : '#94451f', r * 0.88 * Math.cos(a), 1.32 + r * 0.95 * Math.sin(a), 0);
    });
    g.ball(0.17, GOLD, 0, 0.45, 0.04);
    g.cyl(0.03, 0.13, 0.32, RED, 0, 0.14, 0.12, 10);
  },
  meditation(g) {
    const c = '#e9a977';
    g.plate();
    const legs = g.add(new T.TorusGeometry(0.42, 0.17, 10, 26), SAF, 0, 0.42, 0.08);
    legs.rotation.x = Math.PI / 2;
    legs.scale.set(1.25, 0.95, 0.9);
    g.turn([[0.4, 0], [0.32, 0.3], [0.36, 0.62], [0.12, 0.76]], SAF, 0, 0.42, -0.04);
    g.ball(0.24, c, 0, 1.4, -0.02);
    g.ball(0.12, '#33190f', 0, 1.66, -0.04);
    for (const k of [-1, 1]) g.tube([[0.32 * k, 1.05, -0.02], [0.52 * k, 0.8, 0.1], [0.55 * k, 0.56, 0.3]], 0.075, c);
    g.ring(0.55, 0.035, glow('#ffd873', 1.1), 0, 1.42, -0.3);
    round(10, (a) => {
      const p = g.ball(0.24, PINK, 0.78 * Math.cos(a), 0.28, 0.78 * Math.sin(a));
      p.scale.set(1, 0.5, 0.65);
      p.rotation.y = -a;
    });
  },
  puja(g) {
    g.plate();
    g.turn([[0, 0], [0.5, 0.05], [0.14, 0.2], [0.1, 0.7], [0.2, 0.8], [0.1, 0.9], [0.1, 1.2], [0.55, 1.32], [0.62, 1.46], [0, 1.4]], GOLD, 0, 0.2);
    round(5, (a) => g.flame(0.46 * Math.cos(a + 0.3), 1.62, 0.46 * Math.sin(a + 0.3), 0.62));
    g.flame(0, 1.6, 0, 1);
    round(9, (a, i) => g.ball(0.1, i % 2 ? SAF : '#ffd34f', 0.8 * Math.cos(a), 0.28, 0.8 * Math.sin(a)));
  },
  journey(g) {
    g.plate();
    g.add(new T.ConeGeometry(0.95, 1.7, 7), '#5f8f6a', 0, 1.05, -0.1);
    g.add(new T.ConeGeometry(0.36, 0.64, 7), '#f8fbff', 0, 1.6, -0.1);
    g.add(new T.ConeGeometry(0.55, 0.95, 6), '#477a58', -0.55, 0.68, 0.3);
    g.flag(0, 1.85, -0.1, SAF, 1.2);
    [[0.62, 0.32, 0.62], [0.3, 0.5, 0.72], [0.48, 0.72, 0.5], [0.22, 0.95, 0.45]].forEach((p) => g.ball(0.09, GOLD, p[0], p[1], p[2]));
  },
  sky(g) {
    g.plate();
    g.cyl(0.72, 0.78, 0.8, CREAM, 0, 0.2, 0, 28);
    g.box(0.3, 0.5, 0.08, BLUE, 0, 0.2, 0.74);
    g.add(new T.SphereGeometry(0.76, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2), BLUE, 0, 1);
    g.box(0.22, 0.6, 0.6, NIGHT, 0.2, 1.22, 0.32).rotation.x = -0.5;
    g.cyl(0.12, 0.16, 0.85, GOLD, 0.2, 1.35, 0.55, 14).rotation.x = 0.9;
    const o = g.sub(0, 2.02, 0, 'orbit');
    o.ball(0.2, SAF, -0.85, 0, 0);
    o.ring(0.32, 0.03, GOLD, -0.85, 0, 0).rotation.x = 1.2;
  },
};

export const THING_IDS = Object.keys(MAKE) as ThingId[];

/** The colours of all things: four materials in all. Shared by the whole city, freed with it. */
export class Paints {
  readonly matte = new T.MeshLambertMaterial({ vertexColors: true });
  readonly gold = new T.MeshPhongMaterial({ vertexColors: true, shininess: 70, specular: '#ffe9b0', emissive: '#3a2200' });
  readonly glow = new T.MeshBasicMaterial({ vertexColors: true });
  readonly glass = new T.MeshPhongMaterial({ vertexColors: true, transparent: true, opacity: 0.3, shininess: 120, depthWrite: false });
  private faces: T.Material[] = [];

  face(draw: (c: CanvasRenderingContext2D, n: number) => void): T.Material {
    const n = 192;
    const el = document.createElement('canvas');
    el.width = el.height = n;
    const c = el.getContext('2d');
    if (c) draw(c, n);
    const map = new T.CanvasTexture(el);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    const m = new T.MeshLambertMaterial({ map });
    this.faces.push(m);
    return m;
  }

  dispose() {
    for (const m of [this.matte, this.gold, this.glow, this.glass, ...this.faces]) {
      (m as T.MeshLambertMaterial).map?.dispose();
      m.dispose();
    }
  }
}

/** Joins the parts of a group that do not move on their own. Moving parts stay groups with `userData.move`. */
export function bake(src: T.Object3D, paints: Paints): T.Group {
  const out = new T.Group();
  out.position.copy(src.position);
  out.quaternion.copy(src.quaternion);
  out.scale.copy(src.scale);
  out.userData = src.userData;
  const piles: Partial<Record<Kind, T.BufferGeometry[]>> = {};
  const col = new T.Color();
  const walk = (o: T.Object3D, at: T.Matrix4) => {
    for (const ch of o.children) {
      if (ch.userData.move) {
        // Moving groups are always direct parts of the thing, so their own place is enough
        out.add(bake(ch, paints));
        continue;
      }
      ch.updateMatrix();
      const m = at.clone().multiply(ch.matrix);
      const mesh = ch as T.Mesh;
      if (mesh.isMesh) {
        let g = mesh.geometry as T.BufferGeometry;
        if (g.index) g = g.toNonIndexed();
        g.applyMatrix4(m);
        if (mesh.userData.draw) {
          const f = new T.Mesh(g, paints.face(mesh.userData.draw));
          f.receiveShadow = true;
          out.add(f);
          continue;
        }
        const p = mesh.userData.paint as { c: string; kind: Kind; k?: number };
        col.set(p.c).multiplyScalar(p.k ?? 1);
        const n = g.attributes.position.count;
        const a = new Float32Array(n * 3);
        for (let i = 0; i < n; i++) col.toArray(a, i * 3);
        g.setAttribute('color', new T.BufferAttribute(a, 3));
        g.deleteAttribute('uv');
        (piles[p.kind] ??= []).push(g);
      }
      walk(ch, m);
    }
  };
  walk(src, new T.Matrix4());
  for (const kind of Object.keys(piles) as Kind[]) {
    const list = piles[kind]!;
    const g = mergeGeometries(list);
    list.forEach((x) => x.dispose());
    const mesh = new T.Mesh(g, paints[kind]);
    mesh.castShadow = kind === 'matte' || kind === 'gold';
    mesh.receiveShadow = mesh.castShadow;
    if (kind === 'glass') mesh.renderOrder = 3;
    out.add(mesh);
  }
  return out;
}

export function makeThing(id: ThingId, paints: Paints): T.Group {
  const k = new Kit();
  MAKE[id](k);
  // The temple and the mandap stand on wide square floors: a little smaller, so that names and flag have room
  if (id === 'muhurat' || id === 'vivah') k.root.scale.setScalar(id === 'vivah' ? 0.9 : 0.84);
  return bake(k.root, paints);
}

/** Lamp-post, boat, bridge and tree crown are made of the same parts. */
export function makeProp(paints: Paints, build: (k: Pick<Kit, 'add' | 'box' | 'cyl' | 'ball' | 'turn' | 'ring' | 'slab'>) => void): T.Group {
  const k = new Kit();
  build(k);
  return bake(k.root, paints);
}
export const PROP = { WOOD, CREAM, LEAF, GOLD, SAND, glow };
