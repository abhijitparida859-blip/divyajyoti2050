// ============================================================================
//  LIVE SKY — picture behind the first screen of the Panchang page (phones and tablets)
//  • Fills its parent (absolute). The painting is in sky/skyPaint.ts, the places of the Sun, Moon and
//    planets come from core/astronomy/skyNow.ts for the shown day at this minute.
//  • Sky and land are painted once a minute; only a light layer (stars, birds, water, lamps) runs at
//    about 24 frames a second. It stops off screen, in the background and under an open window, and
//    everything holds still for 3D Lite, low-end phones and reduced motion.
// ============================================================================
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { moonElongationAt, skyBodiesAt, type SkyBodyId } from '../../core/astronomy/skyNow';
import { getSafePixelRatio } from '../../core/ui/appearance';
import { paintCloud, paintLand, paintMotion, paintSky, skyMood, type SkyBox, type SkyScene } from './sky/skyPaint';
import { festivalDress, stateLook } from './sky/stateLooks';

interface Props {
  language: 'or' | 'hi' | 'en';
  /** The shown day at this minute. */
  at: Date;
  /** Minutes of the day (IST). */
  now: number;
  sunrise: number;
  sunset: number;
  latitude: number;
  longitude: number;
  stateEn: string;
  festivalsEn: readonly string[];
  /** Free room between the words and the page below: the shrine and the Sun's way stay inside it. */
  sceneRef: React.RefObject<HTMLElement | null>;
  /** A window lies over the page: nothing needs to move. */
  paused?: boolean;
  /** Dark shade behind words at the top (default). Off where no words lie on the sky. */
  shade?: boolean;
}

const PLANET_NAME: Partial<Record<SkyBodyId, Record<'or' | 'hi' | 'en', string>>> = {
  venus: { or: 'ଶୁକ୍ର', hi: 'शुक्र', en: 'Venus' },
  jupiter: { or: 'ଗୁରୁ', hi: 'गुरु', en: 'Jupiter' },
  mars: { or: 'ମଙ୍ଗଳ', hi: 'मंगल', en: 'Mars' },
  saturn: { or: 'ଶନି', hi: 'शनि', en: 'Saturn' },
};

const FRAME_MS = 1000 / 24;
const CLOUDS = [
  { x: 2, y: 0.42, w: 0.52, s: 90 },
  { x: 58, y: 0.28, w: 0.46, s: 118 },
  { x: 30, y: 0.62, w: 0.6, s: 140 },
];

const pictures = new Map<string, HTMLImageElement>();
/** A picture once loaded is kept, so the page comes back without a blink. */
function usePicture(src: string | null): HTMLImageElement | null {
  const [, redraw] = useState(0);
  useEffect(() => {
    if (!src || pictures.get(src)?.complete) return;
    const img = pictures.get(src) ?? new Image();
    pictures.set(src, img);
    const done = () => redraw((n) => n + 1);
    img.addEventListener('load', done);
    if (!img.src) img.src = src;
    return () => img.removeEventListener('load', done);
  }, [src]);
  const img = src ? pictures.get(src) : undefined;
  return img?.complete && img.naturalWidth ? img : null;
}

let moonPixels: ImageData | null = null;
function moonTexture(img: HTMLImageElement | null): ImageData | null {
  if (moonPixels || !img) return moonPixels;
  const c = document.createElement('canvas');
  c.width = 192;
  c.height = 96;
  const x = c.getContext('2d', { willReadFrequently: true });
  if (!x) return null;
  x.drawImage(img, 0, 0, 192, 96);
  moonPixels = x.getImageData(0, 0, 192, 96);
  return moonPixels;
}

const motionIsCalm = () =>
  document.documentElement.getAttribute('data-dj-motion') === 'calm' ||
  (typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

/** Where the horizon, the shrine and the Sun's way stand for a picture of this size. */
export function skyBox(w: number, h: number, sceneTop: number, sceneBottom: number): SkyBox {
  const water = Math.min(74, Math.max(44, h * 0.09));
  const horizon = sceneBottom - water;
  const room = Math.max(90, horizon - sceneTop - 6);
  const shrine = Math.round(Math.min(room, w * 0.52, 380));
  // The Sun passes just over the shrine; with room to spare its way rises higher
  const arcTop = Math.max(sceneTop + Math.min(44, room * 0.24), horizon - shrine * 1.14);
  return { w, h, horizon, shrine, arcTop };
}

function setCanvas(canvas: HTMLCanvasElement, w: number, h: number, ratio: number): CanvasRenderingContext2D | null {
  const c = canvas.getContext('2d');
  const pw = Math.round(w * ratio);
  const ph = Math.round(h * ratio);
  if (canvas.width !== pw || canvas.height !== ph) {
    canvas.width = pw;
    canvas.height = ph;
  }
  c?.setTransform(ratio, 0, 0, ratio, 0, 0);
  c?.clearRect(0, 0, w, h);
  return c;
}

export const LiveSky: React.FC<Props> = (p) => {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const skyRef = useRef<HTMLCanvasElement | null>(null);
  const landRef = useRef<HTMLCanvasElement | null>(null);
  const moveRef = useRef<HTMLCanvasElement | null>(null);
  const cloudRefs = useRef<Array<HTMLCanvasElement | null>>([]);
  const [box, setBox] = useState<SkyBox | null>(null);
  const [calm, setCalm] = useState(true);

  const look = stateLook(p.stateEn);
  const shrine = usePicture('picture' in look.art ? look.art.picture : null);
  const moonImg = usePicture('/textures/moon_1024.jpg');
  const dress = festivalDress(p.festivalsEn);
  const minute = Math.floor(p.at.getTime() / 60000);

  const scene = useMemo<SkyScene | null>(() => {
    if (typeof document === 'undefined') return null;
    const at = new Date(minute * 60000);
    return {
      time: { now: p.now, sunrise: p.sunrise, sunset: p.sunset },
      bodies: skyBodiesAt(at, p.latitude, p.longitude),
      elongation: moonElongationAt(at),
      moonTexture: moonTexture(moonImg),
      look,
      shrine,
      dress,
      planetName: (id) => PLANET_NAME[id]?.[p.language] ?? '',
      font: "'Noto Sans Oriya','Noto Sans Devanagari',Outfit,sans-serif",
    };
  }, [minute, p.now, p.sunrise, p.sunset, p.latitude, p.longitude, p.language, look, shrine, moonImg, dress]);

  // Size of the picture and the free room in it
  useEffect(() => {
    const root = rootRef.current;
    const room = p.sceneRef.current;
    if (!root || !room) return;
    const measure = () => {
      const r = root.getBoundingClientRect();
      const s = room.getBoundingClientRect();
      if (r.width < 10 || r.height < 10) return;
      const next = skyBox(Math.round(r.width), Math.round(r.height), Math.round(s.top - r.top), Math.round(s.bottom - r.top));
      setBox((was) => (was && (Object.keys(next) as Array<keyof SkyBox>).every((k) => Math.abs(was[k] - next[k]) < 1) ? was : next));
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(root);
    ro.observe(room);
    return () => ro.disconnect();
  }, [p.sceneRef]);

  // Still picture for 3D Lite, low-end phones and reduced motion
  useEffect(() => {
    const read = () => setCalm(motionIsCalm());
    read();
    if (typeof MutationObserver === 'undefined') return;
    const mo = new MutationObserver(read);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-dj-motion', 'data-dj-3d'] });
    return () => mo.disconnect();
  }, []);

  useEffect(() => {
    if (!box || !scene || !skyRef.current || !landRef.current) return;
    const ratio = getSafePixelRatio(2.5, 1.75);
    const sky = setCanvas(skyRef.current, box.w, box.h, ratio);
    const land = setCanvas(landRef.current, box.w, box.h, ratio);
    if (sky) paintSky(sky, box, scene, ratio);
    if (land) paintLand(land, box, scene, ratio);
    const mood = skyMood(scene.time);
    CLOUDS.forEach((cl, i) => {
      const el = cloudRefs.current[i];
      if (!el) return;
      const w = Math.round(cl.w * box.w);
      const h = Math.round(w * 0.36);
      const c = setCanvas(el, w, h, 1);
      if (c) paintCloud(c, w, h, mood, i * 7 + 3);
    });
  }, [box, scene]);

  // The moving layer
  useEffect(() => {
    const canvas = moveRef.current;
    if (!box || !scene || !canvas) return;
    const c = setCanvas(canvas, box.w, box.h, getSafePixelRatio(1.5, 1));
    if (!c) return;
    if (calm || p.paused) {
      paintMotion(c, box, scene, calm ? 0 : performance.now() / 1000);
      return;
    }
    let raf = 0;
    let last = 0;
    let onScreen = true;
    const loop = (t: number) => {
      raf = requestAnimationFrame(loop);
      if (t - last < FRAME_MS) return;
      last = t;
      paintMotion(c, box, scene, t / 1000);
    };
    const sync = () => {
      const run = onScreen && !document.hidden;
      if (run && !raf) raf = requestAnimationFrame(loop);
      if (!run && raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    };
    const io =
      typeof IntersectionObserver === 'undefined'
        ? null
        : new IntersectionObserver((e) => {
            onScreen = e[e.length - 1].isIntersecting;
            sync();
          });
    io?.observe(canvas);
    document.addEventListener('visibilitychange', sync);
    paintMotion(c, box, scene, performance.now() / 1000);
    sync();
    return () => {
      if (raf) cancelAnimationFrame(raf);
      io?.disconnect();
      document.removeEventListener('visibilitychange', sync);
    };
  }, [box, scene, calm, p.paused]);

  const mood = skyMood({ now: p.now, sunrise: p.sunrise, sunset: p.sunset });
  return (
    <div
      ref={rootRef}
      aria-hidden="true"
      data-testid="live-sky"
      data-dress={dress ?? ''}
      data-sky={mood.night ? 'night' : mood.glow > 0.3 ? 'glow' : 'day'}
      className="pointer-events-none absolute inset-0 overflow-hidden"
      style={{ background: `linear-gradient(${mood.colours.join(',')})` }}
    >
      <canvas ref={skyRef} className="absolute inset-0 h-full w-full" />
      {CLOUDS.map((cl, i) => (
        <canvas
          key={cl.s}
          ref={(el) => {
            cloudRefs.current[i] = el;
          }}
          className="dj-sky-cloud absolute"
          style={{
            left: `${cl.x}%`,
            top: box ? box.arcTop + (box.horizon - box.arcTop) * (cl.y - 0.3) : 0,
            width: `${cl.w * 100}%`,
            animationDuration: `${cl.s}s`,
            animationPlayState: p.paused ? 'paused' : undefined,
          }}
        />
      ))}
      <canvas ref={landRef} className="absolute inset-0 h-full w-full" />
      <canvas ref={moveRef} className="absolute inset-0 h-full w-full" />
      {/* Shade behind the words, gone before the Sun's way begins */}
      {p.shade !== false && (
        <div
          className="absolute inset-x-0 top-0"
          style={{ height: box ? box.arcTop + 10 : '45%', background: 'linear-gradient(rgba(8,10,50,.5),rgba(8,10,50,.34) 60%,rgba(8,10,50,0))' }}
        />
      )}
    </div>
  );
};
