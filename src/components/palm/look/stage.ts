// The stage of the two 3D looks (island, glass hand): one canvas for the whole Palm page. It moves from the first
// screen into the screen of a line or a mount and back, so there is only one WebGL context and the camera flies
// from the whole hand to the river or planet and does not jump. It rests when nothing moves, off screen, behind
// another app, and for users who want no motion.
import * as THREE from 'three';
import { getSafePixelRatio } from '../../../core/ui/appearance';
import type { PalmHand, PalmReading } from '../palmReading';
import type { ParvatKey, RekhaKey } from '../palmShastra1';

export type PalmFocus = { type: 'all' } | { type: 'line'; k: RekhaKey } | { type: 'mount'; k: ParvatKey };
export interface StageView {
  focus: PalmFocus;
  /** px of the box that something else lies on. */
  top: number;
  bottom: number;
}
export interface Placed {
  x: number;
  y: number;
  /** 0 = turned away from the viewer. */
  shown: number;
}
export interface StageHost {
  el: HTMLElement;
  view: StageView;
  /** The box of a tool screen lies over the page: it keeps the picture when the page behind it changes. */
  over?: boolean;
  onTap?: (f: PalmFocus) => void;
  /** Where the mounts are now, in px of the box; called whenever they moved. */
  onPlace?: (at: (k: ParvatKey) => Placed) => void;
}

/** What a look puts on the stage. Points are in units of the hand model, right hand. */
export interface StageDrawing {
  scene: THREE.Scene;
  /** Turns with the finger; mirrored for a left hand. */
  root: THREE.Group;
  /** Angle from which the hand is seen, 0 = straight on. */
  tilt: number;
  turnLimit: number;
  turn(yaw: number): void;
  at(f: PalmFocus): THREE.Vector3;
  /** Width and height that have to be in the picture. */
  span(f: PalmFocus): [number, number];
  /** What a finger can touch. */
  marks(): { focus: PalmFocus; at: THREE.Vector3[] }[];
  read(r: PalmReading | null, hand: PalmHand): void;
  look(f: PalmFocus): void;
  /** Prepares a frame; true while a change is still running. */
  frame(ms: number, still: boolean, renderer: THREE.WebGLRenderer): boolean;
  dispose(): void;
}

const FOV = 26;
const TAN = Math.tan((FOV * Math.PI) / 360);

export const wantsStill = (): boolean => {
  if (typeof document === 'undefined') return true;
  const d = document.documentElement.dataset;
  return d.djMotion === 'calm' || d.dj3d === 'lite' || (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);
};

export class PalmStage {
  readonly canvas = document.createElement('canvas');
  private renderer: THREE.WebGLRenderer;
  private camera = new THREE.PerspectiveCamera(FOV, 1, 0.05, 60);
  private hosts: StageHost[] = [];
  private raf = 0;
  private last = 0;
  private dirty = true;
  private seen = true;
  private yaw = 0;
  private yawWant = 0;
  private aim = new THREE.Vector3(-0.05, 0.05, 0);
  /** px to one unit of the hand, and the shift of the picture up. */
  private ppu = 0;
  private lift = 0;
  private w = 0;
  private h = 0;
  private sizes: ResizeObserver | null = null;
  private eyes: IntersectionObserver | null = null;
  private grab: { id: number; x: number; y: number; yaw: number; moved: boolean } | null = null;
  private gone = false;
  private held = false;
  private v = new THREE.Vector3();

  constructor(private drawing: StageDrawing) {
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.setClearColor(0, 0);
    this.renderer.toneMapping = THREE.NoToneMapping;
    this.canvas.className = 'absolute inset-0 block h-full w-full';
    this.canvas.style.touchAction = 'pan-y';
    this.canvas.setAttribute('aria-hidden', 'true');
    this.canvas.setAttribute('data-no-lens', '');
    this.canvas.addEventListener('pointerdown', this.down);
    this.canvas.addEventListener('pointermove', this.move);
    this.canvas.addEventListener('pointerup', this.up);
    this.canvas.addEventListener('pointercancel', this.lost);
    document.addEventListener('visibilitychange', this.wake);
    if (typeof ResizeObserver === 'function') this.sizes = new ResizeObserver(() => this.fit());
    if (typeof IntersectionObserver === 'function') {
      this.eyes = new IntersectionObserver((list) => {
        this.seen = list[list.length - 1].isIntersecting;
        if (this.seen) this.wake();
      });
      this.eyes.observe(this.canvas);
    }
  }

  private get host(): StageHost | undefined {
    const over = this.hosts.filter((x) => x.over);
    return (over.length ? over : this.hosts)[(over.length || this.hosts.length) - 1];
  }

  /** Shows the picture in this box until the returned function is called; then the box before it gets it back. */
  attach(host: StageHost): () => void {
    this.hosts.push(host);
    if (this.host === host) this.seat();
    return () => {
      const top = this.host === host;
      this.hosts = this.hosts.filter((x) => x !== host);
      if (top && !this.gone) this.seat();
    };
  }

  private seat() {
    const el = this.host?.el;
    this.sizes?.disconnect();
    this.canvas.remove();
    if (!el) return this.stop();
    el.prepend(this.canvas);
    this.sizes?.observe(el);
    this.seen = true;
    this.fit();
    this.drawing.look(this.host!.view.focus);
    this.wake();
  }

  private fit() {
    const el = this.host?.el;
    if (!el || this.gone) return;
    const w = el.clientWidth;
    const h = el.clientHeight;
    if (w < 2 || h < 2) return;
    if (w !== this.w || h !== this.h) {
      this.w = w;
      this.h = h;
      this.renderer.setPixelRatio(getSafePixelRatio(2, 1.5));
      this.renderer.setSize(w, h, false);
      this.camera.aspect = w / h;
    }
    // drawn at once: a canvas with a new size is empty until the next frame
    this.paint(performance.now());
    this.wake();
  }

  /** The view of a box changed. */
  update(host: StageHost) {
    if (this.host === host) this.drawing.look(host.view.focus);
    this.wake();
  }

  read(r: PalmReading | null, hand: PalmHand) {
    this.drawing.read(r, hand);
    this.wake();
  }

  /** Something lies over the picture: it rests. */
  rest(on: boolean) {
    this.held = on;
    if (!on) this.wake();
  }

  wake = () => {
    this.dirty = true;
    if (!this.raf && !this.gone && this.host && !document.hidden) this.raf = requestAnimationFrame(this.tick);
  };
  private stop() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  private tick = (ms: number) => {
    this.raf = 0;
    if (this.gone || this.held || !this.host || document.hidden || !this.seen) return;
    // about 30 pictures a second are enough for water and light
    if (ms - this.last < 30) {
      this.raf = requestAnimationFrame(this.tick);
      return;
    }
    const again = this.paint(ms);
    if (again || !wantsStill()) this.raf = requestAnimationFrame(this.tick);
  };

  /** Draws one picture; true while something still moves towards its place. */
  private paint(ms: number): boolean {
    const host = this.host;
    if (!host || !this.w) return false;
    const still = wantsStill();
    const dt = Math.min(0.08, Math.max(0.001, (ms - this.last) / 1000));
    this.last = ms;
    const { focus, top, bottom } = host.view;
    const [sw, sh] = this.drawing.span(focus);
    const free = Math.max(80, this.h - top - bottom);
    const wantPpu = Math.min((this.w * 0.96) / sw, free / sh);
    const wantLift = this.h / 2 - top - free / 2;
    const aim = this.v.copy(this.drawing.at(focus));
    aim.x *= this.drawing.root.scale.x;
    const first = this.ppu === 0;
    const k = still || first ? 1 : 1 - Math.exp(-dt * 5.5);
    this.aim.lerp(aim, k);
    this.ppu = first ? wantPpu : this.ppu * Math.pow(wantPpu / this.ppu, k);
    this.lift += (wantLift - this.lift) * k;
    this.yaw += (this.yawWant - this.yaw) * (still ? 1 : 1 - Math.exp(-dt * 10));
    const moving = Math.abs(wantPpu / this.ppu - 1) > 0.002 || this.aim.distanceTo(aim) > 0.0015 || Math.abs(wantLift - this.lift) > 0.4 || Math.abs(this.yawWant - this.yaw) > 0.002;
    if (!moving) {
      this.ppu = wantPpu;
      this.lift = wantLift;
      this.aim.copy(aim);
    }
    this.drawing.turn(this.yaw);
    const far = this.h / (this.ppu * 2 * TAN);
    const t = this.drawing.tilt;
    this.camera.position.set(this.aim.x, this.aim.y - far * Math.sin(t), this.aim.z + far * Math.cos(t));
    this.camera.lookAt(this.aim);
    this.camera.near = Math.max(0.05, far - 4);
    this.camera.far = far + 8;
    this.camera.setViewOffset(this.w, this.h, 0, this.lift, this.w, this.h);
    this.camera.updateProjectionMatrix();
    this.camera.updateMatrixWorld();
    this.drawing.root.updateMatrixWorld(true);
    const changing = this.drawing.frame(ms, still, this.renderer);
    this.renderer.render(this.drawing.scene, this.camera);
    if (host.onPlace && (moving || changing || this.dirty)) host.onPlace((m) => this.place(this.drawing.at({ type: 'mount', k: m })));
    this.dirty = false;
    return moving || changing;
  }

  private place(p: THREE.Vector3): Placed {
    const q = p.clone().applyMatrix4(this.drawing.root.matrixWorld);
    q.project(this.camera);
    const c = Math.cos(this.yaw);
    return { x: ((q.x + 1) / 2) * this.w, y: ((1 - q.y) / 2) * this.h, shown: this.drawing.tilt > 0 ? 1 : Math.max(0, Math.min(1, (c - 0.35) * 5)) };
  }

  private down = (e: PointerEvent) => {
    if (this.grab) return;
    this.grab = { id: e.pointerId, x: e.clientX, y: e.clientY, yaw: this.yawWant, moved: false };
  };
  private move = (e: PointerEvent) => {
    const g = this.grab;
    if (!g || g.id !== e.pointerId) return;
    const dx = e.clientX - g.x;
    if (!g.moved && Math.abs(dx) < 8) return;
    if (!g.moved) {
      g.moved = true;
      try {
        this.canvas.setPointerCapture(e.pointerId);
      } catch {
        /* no capture: the finger must stay on the picture */
      }
    }
    const lim = this.drawing.turnLimit;
    this.yawWant = Math.max(-lim, Math.min(lim, g.yaw + (dx / Math.max(200, this.w)) * lim * 2));
    this.wake();
  };
  private up = (e: PointerEvent) => {
    const g = this.grab;
    this.grab = null;
    if (!g || g.id !== e.pointerId || g.moved || Math.abs(e.clientY - g.y) > 10 || !this.host?.onTap) return;
    const box = this.canvas.getBoundingClientRect();
    const x = e.clientX - box.left;
    const y = e.clientY - box.top;
    let best = 34;
    let hit: PalmFocus | null = null;
    for (const m of this.drawing.marks()) {
      for (const p of m.at) {
        const q = this.place(p);
        // a mount is a larger thing to touch than a line
        const d = Math.hypot(q.x - x, q.y - y) * (m.focus.type === 'mount' ? 0.8 : 1);
        if (d < best) {
          best = d;
          hit = m.focus;
        }
      }
    }
    if (hit) this.host.onTap(hit);
  };
  private lost = () => {
    this.grab = null;
  };

  dispose() {
    this.gone = true;
    this.stop();
    this.sizes?.disconnect();
    this.eyes?.disconnect();
    document.removeEventListener('visibilitychange', this.wake);
    this.canvas.remove();
    this.drawing.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
}

/** A flat band along points that lie on the hand; uv.x runs along it, uv.y across. */
export function band(pts: THREE.Vector3[], half: number): THREE.BufferGeometry {
  const pos = new Float32Array(pts.length * 6);
  const uv = new Float32Array(pts.length * 4);
  const idx: number[] = [];
  const d = new THREE.Vector3();
  pts.forEach((p, i) => {
    d.subVectors(pts[Math.min(pts.length - 1, i + 1)], pts[Math.max(0, i - 1)]);
    const l = Math.hypot(d.x, d.y) || 1;
    const nx = (-d.y / l) * half;
    const ny = (d.x / l) * half;
    pos.set([p.x - nx, p.y - ny, p.z, p.x + nx, p.y + ny, p.z], i * 6);
    uv.set([i / (pts.length - 1), 0, i / (pts.length - 1), 1], i * 4);
    if (i) idx.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}
