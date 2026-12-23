// Makes the still pictures of Divya Nagari from the same 3D scene the app shows (see README.md).
// Runs in a browser only, never in the app.
import * as T from 'three';
import { SEVA_GROUPS } from '../../src/components/layout/SevaMenu';
import { City, lightUp } from '../../src/components/layout/nagari/city';
import { EL, overviewBounds, planFor, type Box, type Shape } from '../../src/components/layout/nagari/plan';
import { makeThing, Paints, THING_IDS, type ThingId } from '../../src/components/layout/nagari/things';

const IDS = SEVA_GROUPS.map((g) => g.items.map((i) => i.icon)) as ThingId[][];
const webp = (from: HTMLCanvasElement, w: number, h: number, q: number): string => {
  const el = document.createElement('canvas');
  el.width = w;
  el.height = h;
  const c = el.getContext('2d')!;
  c.imageSmoothingQuality = 'high';
  c.drawImage(from, 0, 0, w, h);
  return el.toDataURL('image/webp', q);
};

/** One thing on a clear ground, its plate at the same place in every picture (3.9 units wide). */
export function paintThings(size = 256): Record<string, string> {
  const out: Record<string, string> = {};
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setClearColor(0, 0);
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.setSize(size * 2, size * 2, false);
  const paints = new Paints();
  for (const id of THING_IDS) {
    const scene = new T.Scene();
    const sun = new T.DirectionalLight();
    lightUp(scene, sun, false, 4);
    const g = makeThing(id, paints);
    g.rotation.y = -0.35;
    scene.add(g);
    // The front edge of the plate stands a little above the lower edge of the picture
    const half = 1.655;
    const v = -1.3 * Math.sin(EL) + half - 0.06;
    const cam = new T.OrthographicCamera(-half, half, v + half, v - half, 0.1, 60);
    cam.position.set(0, 30 * Math.sin(EL), 30 * Math.cos(EL));
    cam.lookAt(0, 0, 0);
    renderer.render(scene, cam);
    out[id] = webp(renderer.domElement, size, size, 0.86);
  }
  renderer.dispose();
  return out;
}

/** The whole city, exactly as large as overviewBounds() says, on a clear sea. */
export function paintCity(shape: Shape, night: boolean): string {
  const b = overviewBounds(shape);
  const unit = shape === 'tall' ? 46 : 34;
  const w = Math.round((b.u1 - b.u0) * unit);
  const h = Math.round((b.v1 - b.v0) * unit);
  const box: Box = { w: w * 2, h: h * 2, top: 0, bottom: 0 };
  const plan = planFor(box, IDS.map((l) => l.length));
  if (plan.shape !== shape) throw new Error(`plan is ${plan.shape}`);
  plan.overview = { u: (b.u0 + b.u1) / 2, v: (b.v0 + b.v1) / 2, unit: unit * 2 };
  const city = new City(plan, IDS, night);
  city.fit(plan, box);
  city.renderer.setPixelRatio(1);
  city.renderer.setSize(box.w, box.h, false);
  city.draw(1200);
  const url = webp(city.canvas, w, h, 0.82);
  city.dispose();
  return url;
}

declare global {
  interface Window { paintAll: () => Record<string, string> }
}
window.paintAll = () => ({
  ...paintThings(),
  'city-tall-day': paintCity('tall', false),
  'city-tall-night': paintCity('tall', true),
  'city-wide-day': paintCity('wide', false),
  'city-wide-night': paintCity('wide', true),
});
