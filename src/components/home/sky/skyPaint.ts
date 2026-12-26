// ============================================================================
//  LIVE SKY — the painting behind the first screen of the Panchang page (Canvas2D, all by the app).
//  • The colour of the sky follows the minutes before / after this place's own sunrise and sunset.
//  • The Sun stands where it is on its way from sunrise to sunset; the Moon and the bright planets
//    where core/astronomy/skyNow.ts finds them; the Moon has the shape of this very hour.
//  • Stars, clouds, birds, trees and water are only there for beauty.
//  Two still layers (sky, land) are painted once a minute; everything that moves is drawn by
//  paintMotion on a third, light layer.
// ============================================================================
import type { SkyBody, SkyBodyId } from '../../../core/astronomy/skyNow';
import { seededRandom } from '../../../core/ui/starfield';
import { drawLandmark, LANDMARK_BASE } from './landmarks';
import type { FestivalDress, StateLook } from './stateLooks';

type Ctx = CanvasRenderingContext2D;

export interface SkyTime {
  /** Minutes of the day (IST) now, at sunrise and at sunset. */
  now: number;
  sunrise: number;
  sunset: number;
}

export interface SkyBox {
  w: number;
  h: number;
  /** y of the horizon. */
  horizon: number;
  /** Height of the shrine. */
  shrine: number;
  /** y of the highest point of the Sun's way. */
  arcTop: number;
}

export interface SkyMood {
  /** Top, middle, horizon. */
  colours: [string, string, string];
  /** 0 – 1: full daylight. */
  day: number;
  /** 0 – 1: near sunrise or sunset. */
  glow: number;
  night: boolean;
  /** One colour of the land for this minute, between its night, twilight and day colours. */
  tone: (night: string, twilight: string, day: string) => string;
}

const NIGHT = ['#060a26', '#171d56', '#3d3880'];
const DAWN = ['#37347f', '#cc667e', '#ffcb8b'];
const MORNING = ['#1c64b4', '#6db2e4', '#fdeccb'];
const NOON = ['#1161b0', '#54a8e2', '#cdeafa'];
const DUSK = ['#2e1c5e', '#c4456a', '#ffb060'];

const rgb = (hex: string) => [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16));
const mix = (a: string, b: string, t: number) => {
  const p = rgb(a);
  const q = rgb(b);
  return `#${p.map((v, i) => Math.round(v + (q[i] - v) * t).toString(16).padStart(2, '0')).join('')}`;
};
const clamp = (v: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));

/** Colours and light of the sky at a minute of the day. */
export function skyMood({ now, sunrise, sunset }: SkyTime): SkyMood {
  const stops: Array<[number, string[]]> = [
    [sunrise - 80, NIGHT],
    [sunrise, DAWN],
    [sunrise + 80, MORNING],
    [(sunrise + sunset) / 2, NOON],
    [sunset - 100, MORNING],
    [sunset - 5, DUSK],
    [sunset + 65, NIGHT],
  ];
  let c = NIGHT;
  for (let i = 0; i < stops.length - 1; i++) {
    const [a, from] = stops[i];
    const [b, to] = stops[i + 1];
    if (now >= a && now < b) c = from.map((v, k) => mix(v, to[k], (now - a) / (b - a)));
  }
  const edge = Math.min(now - sunrise, sunset - now);
  return {
    tone: (n, g, d) => (edge >= 0 ? mix(g, d, clamp(edge / 55)) : mix(n, g, clamp((edge + 50) / 50))),
    colours: [c[0], c[1], c[2]],
    day: clamp(Math.min((now - sunrise - 10) / 60, (sunset - 40 - now) / 60)),
    glow: clamp(Math.max(0, 1 - Math.abs(now - sunset + 8) / 55) + Math.max(0, 1 - Math.abs(now - sunrise) / 55)),
    night: now > sunset + 40 || now < sunrise - 50,
  };
}

/** Place on the arc from the eastern (left) to the western (right) horizon. */
export function arcPoint(b: SkyBox, path: number): [number, number] {
  const rx = b.w * 0.42;
  return [b.w / 2 - rx * Math.cos(Math.PI * path), b.horizon - (b.horizon - b.arcTop) * Math.sin(Math.PI * path)];
}

const unit = (b: SkyBox) => clamp(b.w / 390, 0.92, 1.7);

function halo(c: Ctx, x: number, y: number, r: number, colour: string, a: number): void {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${colour},${a})`);
  g.addColorStop(0.35, `rgba(${colour},${a * 0.4})`);
  g.addColorStop(1, `rgba(${colour},0)`);
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
}

/** The Moon with the light of this hour. `elongation` = Moon minus Sun in degrees; `dark` = how much of
 *  the unlit side is seen (0 by day: only the lit part stands in the blue sky). */
export function moonPicture(texture: ImageData, radius: number, elongation: number, dark = 1): HTMLCanvasElement {
  const s = Math.ceil(radius * 2 + 4);
  const out = document.createElement('canvas');
  out.width = out.height = s;
  const x = out.getContext('2d')!;
  const px = x.createImageData(s, s);
  const el = (elongation * Math.PI) / 180;
  const lx = Math.sin(el);
  const lz = -Math.cos(el);
  const { width: tw, height: th, data } = texture;
  for (let j = 0; j < s; j++) {
    for (let i = 0; i < s; i++) {
      const nx = (i - s / 2 + 0.5) / radius;
      const ny = (j - s / 2 + 0.5) / radius;
      const rr = nx * nx + ny * ny;
      if (rr > 1.03) continue;
      const nz = Math.sqrt(Math.max(0, 1 - rr));
      const u = Math.floor(((Math.atan2(nx, nz) / (2 * Math.PI) + 0.5) * tw) % tw);
      const v = Math.min(th - 1, Math.floor((Math.asin(clamp(ny, -1, 1)) / Math.PI + 0.5) * th));
      const k = (v * tw + u) * 4;
      const lit = clamp((nx * lx + nz * lz) * 2.6 + 0.12);
      const b = 0.1 + lit * 1.35;
      const q = (j * s + i) * 4;
      px.data[q] = data[k] * b * 1.05;
      px.data[q + 1] = data[k + 1] * b;
      px.data[q + 2] = data[k + 2] * b * 0.88 + (1 - lit) * 10;
      px.data[q + 3] = clamp((1 - Math.sqrt(rr)) * radius + 0.5) * (dark + (1 - dark) * clamp(lit * 1.5 - 0.18)) * 255;
    }
  }
  x.putImageData(px, 0, 0);
  return out;
}

const PLANET_LOOK: Partial<Record<SkyBodyId, [string, number]>> = {
  venus: ['255,252,235', 2.5],
  jupiter: ['255,238,205', 2.1],
  mars: ['255,150,110', 1.6],
  saturn: ['245,225,170', 1.5],
};

export interface SkyScene {
  time: SkyTime;
  bodies: Record<SkyBodyId, SkyBody>;
  elongation: number;
  moonTexture: ImageData | null;
  look: StateLook;
  shrine: HTMLImageElement | null;
  dress: FestivalDress | null;
  /** Names of the planets in the page's language. */
  planetName: (id: SkyBodyId) => string;
  font: string;
}

/** Where the light on the water comes from: the Sun, else the Moon, else nothing. */
function lightSource(b: SkyBox, s: SkyScene): { x: number; y: number; kind: 'sun' | 'moon' } | null {
  const { now, sunrise, sunset } = s.time;
  if (now >= sunrise - 4 && now <= sunset + 4) {
    const [x, y] = arcPoint(b, clamp((now - sunrise) / (sunset - sunrise), 0.03, 0.97));
    return { x, y, kind: 'sun' };
  }
  if (moonShows(s) && skyMood(s.time).night) {
    const [x, y] = arcPoint(b, clamp(s.bodies.moon.path, 0.04, 0.96));
    return { x, y, kind: 'moon' };
  }
  return null;
}

/** The Moon is above the horizon and far enough from the Sun to be seen (a thin crescent only in the dusk). */
export function moonShows(s: Pick<SkyScene, 'bodies' | 'elongation' | 'time'>): boolean {
  const from = s.time.now > s.time.sunrise && s.time.now < s.time.sunset ? 32 : 14;
  return s.bodies.moon.altitude > 0 && s.elongation > from && s.elongation < 360 - from;
}

/** First layer: sky, stars, planets, the Sun or the Moon on its way. */
export function paintSky(c: Ctx, b: SkyBox, s: SkyScene, pixelRatio: number): void {
  const m = skyMood(s.time);
  const u = unit(b);
  const rnd = seededRandom(11);
  const g = c.createLinearGradient(0, 0, 0, b.horizon);
  g.addColorStop(0, m.colours[0]);
  g.addColorStop(0.58, m.colours[1]);
  g.addColorStop(1, m.colours[2]);
  c.fillStyle = g;
  c.fillRect(0, 0, b.w, b.h);

  if (m.day < 0.25) {
    const many = Math.round(170 * u);
    for (let i = 0; i < many; i++) {
      const y = rnd() * b.horizon * 0.85;
      const a = (1 - y / b.horizon) * (0.35 + rnd() * 0.65) * (m.night ? 1 : 0.22);
      c.fillStyle = `rgba(255,250,232,${a.toFixed(3)})`;
      c.beginPath();
      c.arc(rnd() * b.w, y, rnd() < 0.08 ? 1.4 : 0.35 + rnd() * 0.6, 0, 7);
      c.fill();
    }
  }

  const { now, sunrise, sunset } = s.time;
  const up = now >= sunrise - 4 && now <= sunset + 4;
  const f = (now - sunrise) / (sunset - sunrise);
  c.lineCap = 'round';
  if (!m.night) {
    c.setLineDash([1.5, 5]);
    c.lineWidth = 1.5;
    c.strokeStyle = 'rgba(255,255,255,.5)';
    c.beginPath();
    for (let i = 0; i <= 60; i++) c.lineTo(...arcPoint(b, i / 60));
    c.stroke();
    c.setLineDash([]);
    if (up && f > 0.01) {
      c.strokeStyle = 'rgba(255,214,110,.95)';
      c.lineWidth = 2.2;
      c.beginPath();
      for (let i = 0; i <= 60; i++) c.lineTo(...arcPoint(b, (Math.min(1, f) * i) / 60));
      c.stroke();
    }
  }

  if (up) {
    const [x, y] = arcPoint(b, clamp(f, 0.03, 0.97));
    const low = m.glow > 0.3;
    halo(c, x, y, b.w * 0.55, low ? '255,190,110' : '255,244,205', 0.6);
    halo(c, x, y, 62 * u, '255,240,190', 0.95);
    c.save();
    c.translate(x, y);
    c.scale(u, u);
    for (let i = 0; i < 24; i++) {
      c.rotate(Math.PI / 12);
      const q = c.createLinearGradient(0, 18, 0, i % 2 ? 62 : 44);
      q.addColorStop(0, 'rgba(255,236,170,.4)');
      q.addColorStop(1, 'rgba(255,236,170,0)');
      c.fillStyle = q;
      c.beginPath();
      c.moveTo(-1.7, 18);
      c.lineTo(0, 62);
      c.lineTo(1.7, 18);
      c.fill();
    }
    const disc = c.createRadialGradient(-4, -5, 1, 0, 0, 17);
    disc.addColorStop(0, '#fffdf0');
    disc.addColorStop(0.6, low ? '#ffd27a' : '#fff0b0');
    disc.addColorStop(1, low ? '#ff8a3c' : '#ffd564');
    c.fillStyle = disc;
    c.beginPath();
    c.arc(0, 0, 17, 0, 7);
    c.fill();
    c.restore();
  }

  if (moonShows(s)) {
    const [x, y] = arcPoint(b, clamp(s.bodies.moon.path, 0.04, 0.96));
    const r = (m.night ? 21 : 12) * u;
    if (m.night) {
      halo(c, x, y, 130 * u, '190,205,255', 0.45);
      halo(c, x, y, 48 * u, '255,250,225', 0.55);
    }
    if (s.moonTexture) {
      c.globalAlpha = m.day > 0.5 ? 0.65 : 1;
      c.drawImage(moonPicture(s.moonTexture, r * pixelRatio, s.elongation, m.night ? 0.7 : 0), x - r, y - r, r * 2, r * 2);
      c.globalAlpha = 1;
    }
  }

  // The bright planets, once it is dark
  if (m.night) {
    c.textAlign = 'center';
    c.font = `600 ${Math.round(11 * u)}px ${s.font}`;
    const taken: Array<[number, number]> = moonShows(s) ? [arcPoint(b, s.bodies.moon.path)] : [];
    for (const id of ['venus', 'jupiter', 'mars', 'saturn'] as const) {
      const body = s.bodies[id];
      if (body.altitude < 9) continue;
      const [x, y] = arcPoint(b, body.path);
      const [colour, r] = PLANET_LOOK[id]!;
      halo(c, x, y, r * 6 * u, colour, 0.6);
      c.fillStyle = `rgb(${colour})`;
      c.beginPath();
      c.arc(x, y, r * u, 0, 7);
      c.fill();
      // the name only where it does not run into another one, behind the shrine or down behind the hills
      const clear = taken.every(([a, d]) => Math.abs(a - x) > 34 * u || Math.abs(d - y) > 18 * u) && Math.abs(x - b.w / 2) > b.shrine * 0.36 && y + 34 * u < b.horizon;
      if (clear) {
        c.fillStyle = 'rgba(255,248,225,.9)';
        c.fillText(s.planetName(id), x, y + 16 * u);
        taken.push([x, y]);
      }
    }
  }
}

/** A soft cloud on its own little canvas; the page lets it drift by moving the canvas. */
export function paintCloud(c: Ctx, w: number, h: number, m: SkyMood, seed: number): void {
  const rnd = seededRandom(seed);
  const colour = rgb(m.tone('#787dbe', '#ffb092', '#ffffff')).join(',');
  const a = m.night ? 0.1 : 0.2;
  for (let i = 0; i < 30; i++) {
    const t = rnd() * 2 - 1;
    const r = h * (0.2 + 0.26 * (1 - Math.abs(t)) * rnd());
    const x = w / 2 + t * (w / 2 - r);
    const y = h * 0.62 - (1 - t * t) * h * 0.26 * rnd() + rnd() * h * 0.08;
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${colour},${a})`);
    g.addColorStop(1, `rgba(${colour},0)`);
    c.fillStyle = g;
    c.beginPath();
    c.arc(x, y, r, 0, 7);
    c.fill();
  }
}

// ── land ────────────────────────────────────────────────────────────────────
function ridge(c: Ctx, b: SkyBox, height: number, colour: string, seed: number, rough: number): void {
  const p = seed * 1.7;
  c.fillStyle = colour;
  c.beginPath();
  c.moveTo(0, b.horizon + 1);
  for (let x = 0; x <= b.w + 6; x += 6) {
    const k = (x / b.w) * 390;
    const y = 0.58 + 0.26 * Math.sin(k * 0.016 + p) + 0.12 * Math.sin(k * 0.043 + p * 2) + rough * 0.05 * Math.sin(k * 0.19 + p);
    c.lineTo(x, b.horizon - height * y);
  }
  c.lineTo(b.w, b.horizon + 1);
  c.fill();
}

function snowPeaks(c: Ctx, b: SkyBox, m: SkyMood): void {
  const rock = [m.tone('#2a3170', '#8d5f8f', '#7f9fc4'), m.tone('#171b4a', '#4c3468', '#4f7097')];
  const snow = m.tone('#aab6ee', '#ffd2b0', '#ffffff');
  const peaks: Array<[number, number, number]> = [
    [0.05, 0.62, 0.2],
    [0.24, 0.86, 0.23],
    [0.46, 0.7, 0.2],
    [0.72, 0.98, 0.26],
    [0.95, 0.74, 0.22],
  ];
  const H = b.shrine * 0.82;
  for (const [x, h, w] of peaks) {
    const cx = x * b.w;
    const top = b.horizon - H * h;
    const half = w * b.w;
    const g = c.createLinearGradient(cx - half * 0.4, 0, cx + half * 0.5, 0);
    g.addColorStop(0, rock[0]);
    g.addColorStop(1, rock[1]);
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(cx - half, b.horizon + 1);
    c.lineTo(cx - half * 0.42, b.horizon - H * h * 0.52);
    c.lineTo(cx, top);
    c.lineTo(cx + half * 0.36, b.horizon - H * h * 0.6);
    c.lineTo(cx + half, b.horizon + 1);
    c.fill();
    c.fillStyle = snow;
    c.globalAlpha = 0.92;
    c.beginPath();
    c.moveTo(cx, top);
    c.lineTo(cx - half * 0.3, b.horizon - H * h * 0.66);
    c.lineTo(cx - half * 0.17, b.horizon - H * h * 0.7);
    c.lineTo(cx - half * 0.09, b.horizon - H * h * 0.58);
    c.lineTo(cx + half * 0.02, b.horizon - H * h * 0.72);
    c.lineTo(cx + half * 0.12, b.horizon - H * h * 0.62);
    c.lineTo(cx + half * 0.24, b.horizon - H * h * 0.74);
    c.fill();
    c.fillStyle = rock[1];
    c.globalAlpha = 0.28;
    c.beginPath();
    c.moveTo(cx, top);
    c.lineTo(cx + half * 0.05, b.horizon - H * h * 0.6);
    c.lineTo(cx + half * 0.36, b.horizon - H * h * 0.6);
    c.fill();
    c.globalAlpha = 1;
  }
}

function paintHills(c: Ctx, b: SkyBox, look: StateLook, m: SkyMood): void {
  const near = m.tone('#171a45', '#5a2c5e', '#5d8fae');
  const far = m.tone('#262a62', '#93506f', '#8fb9d2');
  const s = b.shrine;
  if (look.hills === 'snow') {
    snowPeaks(c, b, m);
    ridge(c, b, s * 0.26, m.tone('#14204a', '#4a2c5a', '#4c7f79'), 3, 1);
  } else if (look.hills === 'ghats') {
    ridge(c, b, s * 0.52, far, 2, 0.4);
    ridge(c, b, s * 0.32, near, 5, 0.6);
  } else if (look.hills === 'soft') {
    ridge(c, b, s * 0.34, far, 4, 0.3);
    ridge(c, b, s * 0.19, near, 7, 0.6);
  } else if (look.hills === 'dunes') {
    ridge(c, b, s * 0.3, m.tone('#3a3566', '#a85f62', '#d9b47c'), 1, 0);
    ridge(c, b, s * 0.17, m.tone('#2a2752', '#7d3f58', '#c39a62'), 6, 0);
  } else if (look.hills === 'rocks') {
    ridge(c, b, s * 0.2, far, 4, 0.5);
    const rnd = seededRandom(5);
    const stone = [m.tone('#3a3664', '#a5635f', '#c5a582'), m.tone('#201d45', '#542c50', '#7f6450')];
    for (let i = 0; i < 26; i++) {
      const side = i % 2 ? 1 : -1;
      const k = 0.5 + side * (0.24 + rnd() * 0.3);
      const r = s * (0.03 + rnd() * 0.06);
      const y = b.horizon - r * 0.5 - rnd() * s * 0.12 * (Math.abs(k - 0.5) * 2);
      const g = c.createLinearGradient(k * b.w - r, y - r, k * b.w + r, y + r);
      g.addColorStop(0, stone[0]);
      g.addColorStop(1, stone[1]);
      c.fillStyle = g;
      c.beginPath();
      c.ellipse(k * b.w, y, r * 1.25, r, 0, 0, 7);
      c.fill();
    }
  } else ridge(c, b, 17, near, 1, 1.6);
}

function palm(c: Ctx, x: number, y: number, h: number, lean: number, colour: string): void {
  c.strokeStyle = colour;
  c.lineCap = 'round';
  const tx = x + lean;
  const ty = y - h;
  c.lineWidth = h * 0.035;
  c.beginPath();
  c.moveTo(x, y);
  c.quadraticCurveTo(x + lean * 0.15, y - h * 0.55, tx, ty);
  c.stroke();
  for (let i = 0; i < 17; i++) {
    const a = -Math.PI * (-0.06 + (i / 16) * 1.12);
    const len = h * (0.36 + 0.06 * ((i * 7) % 3));
    const ex = tx + Math.cos(a) * len;
    const ey = ty + Math.sin(a) * len * 0.55 + len * 0.33;
    const mx = tx + Math.cos(a) * len * 0.55;
    const my = ty + Math.sin(a) * len * 0.75;
    c.lineWidth = 1.1;
    c.beginPath();
    c.moveTo(tx, ty);
    c.quadraticCurveTo(mx, my, ex, ey);
    c.stroke();
    c.lineWidth = 0.6;
    for (let t = 0.12; t < 1; t += 0.045) {
      const px = (1 - t) ** 2 * tx + 2 * (1 - t) * t * mx + t * t * ex;
      const py = (1 - t) ** 2 * ty + 2 * (1 - t) * t * my + t * t * ey;
      const q = h * 0.1 * Math.sin(Math.PI * Math.min(1, t + 0.2));
      c.beginPath();
      c.moveTo(px, py);
      c.lineTo(px + Math.cos(a) * q * 0.4 - 1.5, py + q);
      c.moveTo(px, py);
      c.lineTo(px + Math.cos(a) * q * 0.5 + 1.5, py + q * 0.8);
      c.stroke();
    }
  }
}

function deodar(c: Ctx, x: number, y: number, h: number, colour: string): void {
  c.fillStyle = colour;
  c.fillRect(x - h * 0.02, y - h * 0.16, h * 0.04, h * 0.17);
  for (let i = 0; i < 8; i++) {
    const w = h * (0.25 - i * 0.028);
    const top = y - h * (0.24 + i * 0.105);
    c.beginPath();
    c.moveTo(x, top - h * 0.1);
    c.quadraticCurveTo(x + w * 0.35, top - h * 0.01, x + w, top + h * 0.105);
    c.quadraticCurveTo(x + w * 0.4, top + h * 0.06, x, top + h * 0.075);
    c.quadraticCurveTo(x - w * 0.4, top + h * 0.06, x - w, top + h * 0.105);
    c.quadraticCurveTo(x - w * 0.35, top - h * 0.01, x, top - h * 0.1);
    c.fill();
  }
}

function roundTree(c: Ctx, x: number, y: number, h: number, colour: string, seed: number): void {
  const rnd = seededRandom(seed);
  c.strokeStyle = colour;
  c.fillStyle = colour;
  c.lineWidth = h * 0.06;
  c.beginPath();
  c.moveTo(x, y);
  c.quadraticCurveTo(x + h * 0.03, y - h * 0.3, x - h * 0.02, y - h * 0.55);
  c.stroke();
  for (let i = 0; i < 26; i++) {
    const a = rnd() * 6.283;
    const q = Math.sqrt(rnd());
    c.beginPath();
    c.arc(x + Math.cos(a) * q * h * 0.32, y - h * 0.66 + Math.sin(a) * q * h * 0.23, h * (0.07 + rnd() * 0.07), 0, 7);
    c.fill();
  }
}

function bamboo(c: Ctx, x: number, y: number, h: number, lean: number, colour: string): void {
  c.strokeStyle = colour;
  c.fillStyle = colour;
  for (let k = 0; k < 6; k++) {
    const l = lean * (0.5 + k * 0.32);
    const hh = h * (0.7 + ((k * 5) % 4) * 0.1);
    const x0 = x + k * 2.2;
    c.lineWidth = 1.5;
    c.beginPath();
    c.moveTo(x0, y);
    c.quadraticCurveTo(x0 + l * 0.1, y - hh * 0.7, x0 + l, y - hh);
    c.stroke();
    for (let i = 0; i < 13; i++) {
      const t = 0.42 + (i / 13) * 0.58;
      const px = (1 - t) ** 2 * x0 + 2 * (1 - t) * t * (x0 + l * 0.1) + t * t * (x0 + l);
      const py = (1 - t) ** 2 * y + 2 * (1 - t) * t * (y - hh * 0.7) + t * t * (y - hh);
      const side = i % 2 ? 1 : -1;
      c.beginPath();
      c.moveTo(px, py);
      c.quadraticCurveTo(px + side * h * 0.06, py - h * 0.01, px + side * h * 0.1, py + h * 0.05);
      c.quadraticCurveTo(px + side * h * 0.04, py + h * 0.03, px, py);
      c.fill();
    }
  }
}

function paintTrees(c: Ctx, b: SkyBox, look: StateLook, m: SkyMood): void {
  const colour = m.tone('#0b0c2a', '#2c1238', '#1c4a38');
  const back = m.tone('#12143a', '#45204c', '#2f6a50');
  const h = b.shrine;
  const y = b.horizon + 6;
  // [place across, height, lean]
  const spots: Array<[number, number, number]> = [[0.17, 0.42, 10], [0.86, 0.36, -7], [0.08, 0.6, -8], [0.965, 0.54, 6]];
  spots.forEach(([x, k, lean], i) => {
    const col = i < 2 ? back : colour;
    if (look.tree === 'palm') palm(c, x * b.w, y, h * k, lean, col);
    else if (look.tree === 'deodar') deodar(c, x * b.w, y, h * k * 1.05, col);
    else if (look.tree === 'round') roundTree(c, x * b.w, y, h * k * 0.9, col, i + 3);
    else if (look.tree === 'bamboo') bamboo(c, x * b.w, y, h * k, lean * 2.6, col);
  });
}

/** The shrine alone, lit for the hour, on its own canvas (`k` = canvas pixels per CSS pixel). */
function shrinePicture(b: SkyBox, s: SkyScene, m: SkyMood, k: number): { canvas: HTMLCanvasElement; w: number; h: number; base: number } | null {
  let w: number;
  let h = b.shrine;
  const canvas = document.createElement('canvas');
  if ('picture' in s.look.art) {
    if (!s.shrine || !s.shrine.naturalWidth) return null;
    w = (h * s.shrine.naturalWidth) / s.shrine.naturalHeight;
    const most = b.w * 0.62;
    if (w > most) {
      h *= most / w;
      w = most;
    }
  } else {
    const most = Math.min(h, (b.w * 0.7) / 1.3);
    h = most;
    w = most * 1.36;
  }
  canvas.width = Math.max(1, Math.ceil(w * k));
  canvas.height = Math.max(1, Math.ceil(h * k));
  const c = canvas.getContext('2d')!;
  c.scale(k, k);
  if ('picture' in s.look.art) c.drawImage(s.shrine!, 0, 0, w, h);
  else drawLandmark(c, s.look.art.drawing, w / 2, h, h * 0.955);
  // light of the hour on the stone only
  const photo = 'picture' in s.look.art;
  c.globalCompositeOperation = 'source-atop';
  const wash = (a: string, mid: string, z: string) => {
    const g = c.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, a);
    g.addColorStop(0.55, mid);
    g.addColorStop(1, z);
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  };
  const morning = s.time.now < (s.time.sunrise + s.time.sunset) / 2;
  if (m.day > 0) {
    const warm = `rgba(255,238,200,${0.3 * m.day})`;
    const cool = `rgba(40,30,80,${0.22 * m.day})`;
    if (photo) {
      c.globalCompositeOperation = 'soft-light';
      c.fillStyle = `rgba(255,250,235,${0.55 * m.day})`;
      c.fillRect(0, 0, w, h);
      // soft-light also touched the empty part: cut it back to the shrine
      c.globalCompositeOperation = 'destination-in';
      c.drawImage(s.shrine!, 0, 0, w, h);
      c.globalCompositeOperation = 'source-atop';
    }
    wash(morning ? warm : cool, 'rgba(255,238,200,0)', morning ? cool : warm);
  }
  if (m.glow > 0) {
    const lit = `rgba(255,140,60,${0.36 * m.glow})`;
    const dark = `rgba(40,10,60,${0.34 * m.glow})`;
    wash(morning ? lit : dark, 'rgba(120,40,60,0.06)', morning ? dark : lit);
  }
  if (m.night && !photo) {
    c.fillStyle = 'rgba(18,16,70,.48)';
    c.fillRect(0, 0, w, h);
  } else if (!photo && m.day < 0.6) {
    c.fillStyle = `rgba(50,20,70,${0.22 * (1 - m.day)})`;
    c.fillRect(0, 0, w, h);
  }
  return { canvas, w, h, base: 'picture' in s.look.art ? w : (h * LANDMARK_BASE[s.look.art.drawing]) / 104 };
}

/** The Rath Yatra goes along a road, so the water makes room for it. */
const hasWater = (s: SkyScene) => s.look.front === 'water' && s.dress !== 'ratha';

/** Second layer: hills, trees, the shrine of the state and the water or meadow before it. */
export function paintLand(c: Ctx, b: SkyBox, s: SkyScene, pixelRatio: number): void {
  const m = skyMood(s.time);
  const u = unit(b);
  const rnd = seededRandom(23);
  const cx = b.w / 2;
  const { horizon: hz } = b;
  const depth = b.h - hz;
  paintHills(c, b, s.look, m);

  const pic = shrinePicture(b, s, m, pixelRatio);
  if (hasWater(s)) {
    const g = c.createLinearGradient(0, hz, 0, b.h);
    g.addColorStop(0, m.colours[2]);
    g.addColorStop(0.35, m.colours[1]);
    g.addColorStop(1, m.colours[0]);
    c.fillStyle = g;
    c.fillRect(0, hz, b.w, depth);
    if (pic) {
      c.save();
      c.beginPath();
      c.rect(0, hz, b.w, depth);
      c.clip();
      c.globalAlpha = 0.45;
      c.translate(0, (hz + 9) * 2);
      c.scale(1, -1);
      c.drawImage(pic.canvas, cx - pic.w / 2, hz + 4 - pic.h, pic.w, pic.h);
      c.restore();
    }
    const tint = rgb(m.tone('#aab9ff', '#ffcd96', '#ffffff')).join(',');
    for (let i = 0; i < 130 * u; i++) {
      const y = hz + 5 + rnd() ** 1.3 * depth;
      const q = (y - hz) / depth;
      c.fillStyle = `rgba(${tint},${(0.05 + rnd() * 0.15).toFixed(3)})`;
      c.fillRect(rnd() * b.w - 10, y, 8 + q * 46 * rnd(), 0.7 + q * 0.9);
    }
    const light = lightSource(b, s);
    if (light) {
      const n = Math.round(depth / 1.6);
      for (let i = 0; i < n; i++) {
        const w = (4 + i * 0.8) * u;
        c.fillStyle = `rgba(${light.kind === 'moon' ? '225,232,255' : '255,226,150'},${Math.max(0, 0.5 - (i / n) * 0.36).toFixed(3)})`;
        c.fillRect(light.x - w / 2 + (rnd() - 0.5) * w * 1.6, hz + 6 + i * 1.6, w, 1.1);
      }
    }
  } else {
    const grass = [m.tone('#1a2a4c', '#6d4a5a', '#8cba5e'), m.tone('#0f1836', '#39264a', '#4d8a45')];
    const g = c.createLinearGradient(0, hz, 0, b.h);
    g.addColorStop(0, grass[0]);
    g.addColorStop(1, grass[1]);
    c.fillStyle = g;
    c.fillRect(0, hz, b.w, depth);
    const blooms = [m.tone('#6f78b8', '#d9a878', '#ffe27a'), m.tone('#8f80b8', '#c87f98', '#ff9ec0'), m.tone('#8f98d8', '#e0b8b8', '#ffffff')];
    for (let i = 0; i < 80 * u; i++) {
      const y = hz + 5 + rnd() * depth;
      const x = rnd() * b.w;
      const r = 0.6 + ((y - hz) / depth) * 1.3;
      c.strokeStyle = grass[1];
      c.lineWidth = 0.7;
      c.beginPath();
      c.moveTo(x, y + r * 3);
      c.lineTo(x + (rnd() - 0.5) * 2, y);
      c.stroke();
      c.fillStyle = blooms[i % blooms.length];
      c.globalAlpha = 0.85;
      c.beginPath();
      c.arc(x, y, r, 0, 7);
      c.fill();
      c.globalAlpha = 1;
    }
  }

  // Stone steps under the shrine
  const base = pic ? pic.base : b.shrine * 0.5;
  const stone = [m.tone('#2a2340', '#6a4058', '#e5cfa8'), m.tone('#6a4a40', '#a26a58', '#c9ab80'), m.tone('#1d1936', '#7e4a50', '#94795f')];
  for (let i = 0; i < 4; i++) {
    const w = base * 1.04 + i * 15 * u;
    const y = hz + 2 + i * 4;
    const g = c.createLinearGradient(cx - w / 2, 0, cx + w / 2, 0);
    stone.forEach((v, k) => g.addColorStop(k / 2, v));
    c.fillStyle = g;
    c.fillRect(cx - w / 2, y, w, 4.1);
    c.fillStyle = 'rgba(255,240,210,.35)';
    c.fillRect(cx - w / 2, y, w, 0.7);
  }
  paintTrees(c, b, s.look, m);
  if (pic) c.drawImage(pic.canvas, cx - pic.w / 2, hz + 3 - pic.h, pic.w, pic.h);
  if (m.day < 0.6 && b.shrine > 0) halo(c, cx, hz - b.shrine * 0.09, b.shrine * 0.2, '255,170,60', 0.55 * (1 - m.day));
  if (s.dress === 'ratha') chariots(c, b, u);
}

/** The three chariots of the Rath Yatra: Taladhwaja, Darpadalana and Nandighosha by their colours. */
function chariots(c: Ctx, b: SkyBox, u: number): void {
  const h = b.shrine * 0.5;
  const list: Array<[number, string]> = [[0.12, '#1f8f4e'], [0.27, '#26262b'], [0.8, '#f2c230']];
  for (const [k, second] of list) {
    const x = k * b.w;
    const y = b.horizon + 13;
    const w = h * 0.5;
    for (let i = 0; i < 9; i++) {
      c.fillStyle = i % 2 ? second : '#cf2a22';
      c.beginPath();
      c.moveTo(x, y - h);
      c.lineTo(x - w * 0.42 + (w * 0.84 * i) / 9, y - h * 0.46);
      c.lineTo(x - w * 0.42 + (w * 0.84 * (i + 1)) / 9, y - h * 0.46);
      c.fill();
    }
    c.fillStyle = '#cf2a22';
    c.fillRect(x - w * 0.46, y - h * 0.47, w * 0.92, h * 0.05);
    c.fillStyle = second;
    c.fillRect(x - w * 0.46, y - h * 0.42, w * 0.92, h * 0.025);
    c.fillStyle = '#8a4a1d';
    for (const q of [-0.4, -0.15, 0.15, 0.4]) c.fillRect(x + w * q - 1, y - h * 0.4, 2, h * 0.24);
    halo(c, x, y - h * 0.28, w * 0.3, '255,190,80', 0.7);
    c.fillStyle = '#a8611f';
    c.fillRect(x - w * 0.54, y - h * 0.17, w * 1.08, h * 0.06);
    for (const q of [-0.4, -0.13, 0.13, 0.4]) {
      c.fillStyle = '#7a2d12';
      c.beginPath();
      c.arc(x + w * q, y - h * 0.07, h * 0.07, 0, 7);
      c.fill();
      c.fillStyle = '#ffd36a';
      c.beginPath();
      c.arc(x + w * q, y - h * 0.07, h * 0.026, 0, 7);
      c.fill();
    }
    c.fillStyle = '#e8b63c';
    c.beginPath();
    c.arc(x, y - h * 1.01, 2 * u, 0, 7);
    c.fill();
  }
}

// ── what moves ──────────────────────────────────────────────────────────────
function lamp(c: Ctx, x: number, y: number, s: number, flicker: number): void {
  halo(c, x, y - s, s * (6 + flicker), '255,176,70', 0.62 + flicker * 0.12);
  c.fillStyle = '#8a4a1d';
  c.beginPath();
  c.ellipse(x, y, s * 1.5, s * 0.75, 0, 0, Math.PI);
  c.fill();
  c.fillStyle = '#ffd36a';
  c.beginPath();
  c.moveTo(x + flicker * 0.3, y - s * (2.4 + flicker * 0.4));
  c.quadraticCurveTo(x + s * 0.9, y - s * 0.7, x, y - 0.1 * s);
  c.quadraticCurveTo(x - s * 0.9, y - s * 0.7, x + flicker * 0.3, y - s * (2.4 + flicker * 0.4));
  c.fill();
  c.fillStyle = '#fffbe2';
  c.beginPath();
  c.ellipse(x, y - s * 0.75, s * 0.28, s * 0.65, 0, 0, 7);
  c.fill();
}

/** One firework; `k` runs from 0 (start) to 1 (gone). */
function firework(c: Ctx, x: number, y: number, r: number, colour: string, k: number): void {
  const open = 1 - (1 - k) ** 3;
  const a = clamp((1 - k) * 1.6);
  halo(c, x, y, r * 1.2, colour, 0.28 * a);
  for (let i = 0; i < 28; i++) {
    const t = (i / 28) * Math.PI * 2;
    const q = r * open * (0.8 + ((i * 7) % 5) * 0.06);
    const fall = r * 0.24 * k * k;
    const ex = x + Math.cos(t) * q;
    const ey = y + Math.sin(t) * q + fall;
    c.strokeStyle = `rgba(${colour},${(a * 0.9).toFixed(3)})`;
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(x + Math.cos(t) * q * 0.55, y + Math.sin(t) * q * 0.55 + fall * 0.5);
    c.lineTo(ex, ey);
    c.stroke();
    c.fillStyle = `rgba(255,255,255,${a.toFixed(3)})`;
    c.fillRect(ex - 0.8, ey - 0.8, 1.6, 1.6);
  }
}

function bird(c: Ctx, x: number, y: number, s: number, flap: number): void {
  c.beginPath();
  c.moveTo(x - s, y - s * 0.55 * flap);
  c.quadraticCurveTo(x - s * 0.4, y - s * 0.7 * flap - s * 0.1, x, y);
  c.quadraticCurveTo(x + s * 0.4, y - s * 0.7 * flap - s * 0.1, x + s, y - s * 0.55 * flap);
  c.stroke();
}

function kite(c: Ctx, x: number, y: number, s: number, a: string, z: string, tilt: number): void {
  c.save();
  c.translate(x, y);
  c.rotate(tilt);
  c.fillStyle = a;
  c.beginPath();
  c.moveTo(0, -s);
  c.lineTo(s * 0.8, 0);
  c.lineTo(0, s);
  c.lineTo(-s * 0.8, 0);
  c.fill();
  c.fillStyle = z;
  c.beginPath();
  c.moveTo(0, -s);
  c.lineTo(s * 0.8, 0);
  c.lineTo(0, 0);
  c.fill();
  c.beginPath();
  c.moveTo(0, s);
  c.lineTo(s * 0.3, s * 1.5);
  c.lineTo(-s * 0.3, s * 1.5);
  c.fill();
  c.restore();
  c.strokeStyle = 'rgba(60,40,60,.4)';
  c.lineWidth = 0.5;
  c.beginPath();
  c.moveTo(x, y);
  c.quadraticCurveTo(x - s * 2, y + s * 7, x - s * 7, y + s * 11);
  c.stroke();
}

/** Third layer, about 24 times a second (once, at t = 0, when motion is calm). `t` in seconds. */
export function paintMotion(c: Ctx, b: SkyBox, s: SkyScene, t: number): void {
  const m = skyMood(s.time);
  const u = unit(b);
  const { horizon: hz } = b;
  const depth = b.h - hz;
  c.clearRect(0, 0, b.w, b.h);

  if (m.day < 0.25) {
    const rnd = seededRandom(77);
    for (let i = 0; i < 26; i++) {
      const x = rnd() * b.w;
      const y = rnd() * hz * 0.62;
      const a = Math.max(0, Math.sin(t * (0.6 + rnd()) + i * 2.1)) * (m.night ? 0.95 : 0.3);
      if (a < 0.05) continue;
      const r = (1.2 + rnd() * 1.8) * u;
      c.fillStyle = `rgba(255,250,225,${a.toFixed(3)})`;
      c.fillRect(x - r, y - 0.3, r * 2, 0.6);
      c.fillRect(x - 0.3, y - r, 0.6, r * 2);
      c.beginPath();
      c.arc(x, y, 0.9, 0, 7);
      c.fill();
    }
  }

  if (hasWater(s)) {
    const light = lightSource(b, s);
    const rnd = seededRandom(31);
    for (let i = 0; i < 24; i++) {
      const y = hz + 7 + rnd() * (depth - 8);
      const near = light && i % 3 ? light.x + (rnd() - 0.5) * (18 + (y - hz) * 1.5) * u : rnd() * b.w;
      const a = Math.max(0, Math.sin(t * (1 + rnd() * 1.4) + i * 1.7)) * 0.85;
      if (a < 0.06) continue;
      c.fillStyle = `rgba(${m.night ? '232,238,255' : '255,246,214'},${a.toFixed(3)})`;
      const w = (3 + rnd() * 7) * u;
      c.fillRect(near - w / 2, y, w, 1);
    }
  }

  if (!m.night) {
    c.strokeStyle = m.glow > 0.4 ? 'rgba(50,15,50,.7)' : 'rgba(25,50,90,.55)';
    c.lineWidth = 1.2;
    const flock: Array<[number, number, number]> = [[0, 0, 6], [22, -9, 5], [40, 6, 4.4], [60, -4, 5], [80, 8, 4]];
    const from = ((t * 7 + b.w * 0.16) % (b.w + 160)) - 100;
    flock.forEach(([dx, dy, k], i) => bird(c, from + dx * u, hz - b.shrine * 0.9 + dy + Math.sin(t * 0.8 + i) * 3, k * u, 0.75 + 0.45 * Math.sin(t * 6 + i * 1.3)));
  }

  const dark = m.day < 0.35;
  const lamps = (n: number) => {
    for (let i = 0; i < n; i++) {
      const x = 14 + (i * (b.w - 28)) / (n - 1) + (i % 3) * 5 - 5;
      lamp(c, x, hz + 22 + ((i * 7) % 4) * Math.max(3, (depth - 34) / 5), (2 + (i % 3) * 0.45) * u, Math.sin(t * 7 + i * 2.3));
    }
  };
  // Everything that flies stays under the words: 0 = top of the Sun's way, 1 = horizon
  const fly = (k: number) => b.arcTop + (hz - b.arcTop) * k;
  if (s.dress === 'diwali' && dark) {
    lamps(15);
    const shots: Array<[number, number, number, string]> = [[0.17, 0.3, 46, '255,196,90'], [0.84, 0.22, 52, '255,120,150'], [0.72, 0.58, 32, '130,220,255'], [0.28, 0.62, 34, '190,255,150']];
    shots.forEach(([x, y, r, colour], i) => {
      const k = t === 0 ? 0.42 : ((t + i * 1.15) % 4.6) / 2.4;
      if (k < 1) firework(c, x * b.w, fly(y), r * u, colour, k);
    });
  } else if ((s.dress === 'lamps' || s.dress === 'flowers' || s.dress === 'ratha') && dark) lamps(11);
  else if (s.dress === 'kites' && !dark) {
    const list: Array<[number, number, number, string, string]> = [[0.13, 0.16, 9, '#e5352d', '#ffd23c'], [0.28, 0.4, 7, '#1f9d62', '#fff'], [0.8, 0.12, 10, '#2f63d6', '#ff9d2e'], [0.69, 0.34, 6, '#c42f8f', '#ffe27a'], [0.91, 0.42, 7, '#ff7a1a', '#fff']];
    list.forEach(([x, y, k, a, z], i) => kite(c, x * b.w + Math.sin(t * 0.7 + i) * 7, fly(y) + Math.cos(t * 0.9 + i * 2) * 5, k * u, a, z, 0.25 * Math.sin(t + i)));
  } else if (s.dress === 'holi') {
    const colours = ['236,64,122', '255,193,7', '76,175,80', '33,150,243', '255,112,67', '156,39,176'];
    colours.forEach((colour, i) => {
      const k = ((t * 0.09 + i / 6) % 1);
      halo(c, b.w * (0.08 + (i * 0.84) / 5), hz - b.shrine * (0.08 + k * 0.42), (34 + k * 34) * u, colour, 0.5 * (1 - k));
    });
  }
  if ((s.dress === 'flowers' && !dark) || s.dress === 'holi' || (s.dress === 'ratha' && !dark)) {
    const rnd = seededRandom(5);
    const tints = s.dress === 'holi' ? ['#ec407a', '#ffc107', '#4caf50', '#2196f3'] : ['#ff9a1f', '#ffc53a', '#f2682a', '#ff8fb0'];
    for (let i = 0; i < 20; i++) {
      const y = fly(((rnd() * hz + t * (12 + rnd() * 12)) % (hz - b.arcTop)) / (hz - b.arcTop));
      const x = rnd() * b.w + Math.sin(t * 0.8 + i) * 9;
      c.save();
      c.translate(x, y);
      c.rotate(t * 0.8 + i);
      c.fillStyle = tints[i % 4];
      c.globalAlpha = 0.9;
      c.beginPath();
      c.ellipse(0, 0, 3.1 * u, 1.7 * u, 0, 0, 7);
      c.fill();
      c.restore();
    }
  }
}
