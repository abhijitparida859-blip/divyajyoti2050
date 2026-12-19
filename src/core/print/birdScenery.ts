// Bird scenery for the printed calendar's top picture (Dec 2026, owner: "peacock, parrot, pigeon ...
// sundar scenery jesa pic"). Every shape here is drawn by the app with Canvas2D: no photo, no
// clip-art and no other calendar's picture. Each region of the print styles (calendarPrint.ts,
// PRINT_STYLES) has its own landscape (sea and palms for Odisha, backwaters for Kerala, mustard
// fields for Punjab, snow peaks for the north …) and the month sets the season: sky, flowers, rain.
// A peacock, a pair of parrots on a flowering branch and flying pigeons are in every scene.

export type SceneryRegion = 'odia' | 'purba' | 'tamil' | 'kerala' | 'deccan' | 'marathi' | 'gujarati' | 'punjabi' | 'north';
export type Season = 'winter' | 'spring' | 'summer' | 'monsoon' | 'autumn';

type Ctx = CanvasRenderingContext2D;
type TreeKind = 'coconut' | 'palmyra' | 'banana' | 'mango' | 'banyan' | 'deodar' | 'neem';
type Land = 'sea' | 'backwater' | 'lake' | 'river' | 'mustard' | 'paddy' | 'grass';
type Hills = 'none' | 'peaks' | 'soft' | 'ghats' | 'boulders' | 'low';

interface Recipe {
  land: Land;
  hills: Hills;
  trees: { kind: TreeKind; x: number; s: number; lean?: number }[];
  peacock: { x: number; fan: boolean; face: 1 | -1 };
  branch: 'left' | 'right';
  wader: 'egret' | 'crane' | null;
  boat: 'sail' | 'house' | 'country' | null;
  ground: string[];
}

/** One scene per print region. x is a share of the width, s a share of the height. */
export const SCENERY_RECIPES: Record<SceneryRegion, Recipe> = {
  odia: {
    land: 'sea', hills: 'none', branch: 'right', wader: null, boat: 'sail',
    trees: [{ kind: 'coconut', x: 0.07, s: 0.78, lean: -0.12 }, { kind: 'coconut', x: 0.15, s: 0.62, lean: 0.1 }, { kind: 'coconut', x: 0.9, s: 0.7, lean: 0.14 }],
    peacock: { x: 0.36, fan: false, face: 1 }, ground: ['#d9c08a', '#c7a86a'],
  },
  purba: {
    land: 'paddy', hills: 'soft', branch: 'left', wader: 'egret', boat: 'country',
    trees: [{ kind: 'banana', x: 0.9, s: 0.42 }, { kind: 'mango', x: 0.8, s: 0.52 }, { kind: 'coconut', x: 0.97, s: 0.68, lean: 0.06 }],
    peacock: { x: 0.33, fan: false, face: 1 }, ground: ['#7fb24f', '#5d9440'],
  },
  tamil: {
    land: 'lake', hills: 'low', branch: 'right', wader: 'egret', boat: null,
    trees: [{ kind: 'palmyra', x: 0.06, s: 0.8 }, { kind: 'palmyra', x: 0.13, s: 0.64 }, { kind: 'coconut', x: 0.93, s: 0.66, lean: 0.12 }],
    peacock: { x: 0.4, fan: true, face: -1 }, ground: ['#8db25a', '#6c9a45'],
  },
  kerala: {
    land: 'backwater', hills: 'soft', branch: 'left', wader: 'egret', boat: 'house',
    trees: [{ kind: 'coconut', x: 0.72, s: 0.8, lean: -0.18 }, { kind: 'coconut', x: 0.84, s: 0.92, lean: 0.08 }, { kind: 'coconut', x: 0.95, s: 0.72, lean: 0.2 }, { kind: 'banana', x: 0.62, s: 0.36 }],
    peacock: { x: 0.3, fan: false, face: 1 }, ground: ['#5fa043', '#468236'],
  },
  deccan: {
    land: 'lake', hills: 'boulders', branch: 'right', wader: null, boat: null,
    trees: [{ kind: 'mango', x: 0.1, s: 0.62 }, { kind: 'neem', x: 0.9, s: 0.5 }],
    peacock: { x: 0.42, fan: true, face: 1 }, ground: ['#a8a55a', '#8a8a46'],
  },
  marathi: {
    land: 'river', hills: 'ghats', branch: 'left', wader: 'egret', boat: null,
    trees: [{ kind: 'banyan', x: 0.86, s: 0.66 }, { kind: 'mango', x: 0.66, s: 0.44 }],
    peacock: { x: 0.36, fan: false, face: 1 }, ground: ['#78a84c', '#5c8c3c'],
  },
  gujarati: {
    land: 'grass', hills: 'low', branch: 'right', wader: 'crane', boat: null,
    trees: [{ kind: 'neem', x: 0.1, s: 0.56 }, { kind: 'neem', x: 0.2, s: 0.38 }],
    peacock: { x: 0.5, fan: true, face: -1 }, ground: ['#c9b46a', '#ad9650'],
  },
  punjabi: {
    land: 'mustard', hills: 'none', branch: 'left', wader: null, boat: null,
    trees: [{ kind: 'neem', x: 0.86, s: 0.58 }, { kind: 'mango', x: 0.95, s: 0.44 }],
    peacock: { x: 0.34, fan: false, face: 1 }, ground: ['#7aa845', '#5f8c35'],
  },
  north: {
    land: 'river', hills: 'peaks', branch: 'right', wader: null, boat: null,
    trees: [{ kind: 'deodar', x: 0.06, s: 0.72 }, { kind: 'deodar', x: 0.13, s: 0.56 }, { kind: 'mango', x: 0.24, s: 0.46 }],
    peacock: { x: 0.46, fan: true, face: 1 }, ground: ['#73a44a', '#588a39'],
  },
};

/** The season of a month in India (0 = January). */
export function seasonOfMonth(month: number): Season {
  const m = ((month % 12) + 12) % 12;
  if (m === 11 || m <= 1) return 'winter';
  if (m <= 3) return 'spring';
  if (m <= 5) return 'summer';
  if (m <= 8) return 'monsoon';
  return 'autumn';
}

const SKY: Record<Season, [string, string, string]> = {
  winter: ['#8fc6ec', '#cfe8f7', '#fbe7cc'],
  spring: ['#86c3ee', '#c9e6f7', '#fde0c2'],
  summer: ['#f39c4f', '#f8c882', '#fdecc2'],
  monsoon: ['#768ea5', '#a6bbcb', '#dce6ea'],
  autumn: ['#68b3e8', '#bde0f5', '#f5f0d9'],
};

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface Env {
  c: Ctx;
  W: number;
  H: number;
  u: number;
  hz: number;
  season: Season;
  r: () => number;
}

// ── Sky, sun, clouds, rain ──────────────────────────────────────────────────
function paintSky(e: Env) {
  const { c, W, hz, season } = e;
  const [a, b, d] = SKY[season];
  const g = c.createLinearGradient(0, 0, 0, hz);
  g.addColorStop(0, a);
  g.addColorStop(0.6, b);
  g.addColorStop(1, d);
  c.fillStyle = g;
  c.fillRect(0, 0, W, hz + 2);
  if (season !== 'monsoon') {
    const sx = W * 0.58;
    const sy = hz * (season === 'summer' ? 0.5 : 0.36);
    const sr = e.u * 13;
    const glow = c.createRadialGradient(sx, sy, sr * 0.6, sx, sy, sr * 6);
    glow.addColorStop(0, season === 'summer' ? 'rgba(255,236,170,0.85)' : 'rgba(255,246,214,0.8)');
    glow.addColorStop(1, 'rgba(255,246,214,0)');
    c.fillStyle = glow;
    c.fillRect(0, 0, W, hz);
    c.fillStyle = season === 'summer' ? '#fff1c4' : '#fff9e6';
    c.beginPath();
    c.arc(sx, sy, sr, 0, Math.PI * 2);
    c.fill();
  }
  const n = season === 'monsoon' ? 7 : season === 'summer' ? 2 : 4;
  for (let i = 0; i < n; i++) cloud(e, e.W * (0.08 + (i / n) * 0.9 + e.r() * 0.05), hz * (0.15 + e.r() * 0.35), e.u * (10 + e.r() * 9), season === 'monsoon');
  if (season === 'monsoon') {
    c.strokeStyle = 'rgba(255,255,255,0.28)';
    c.lineWidth = Math.max(1, e.u * 0.45);
    for (let i = 0; i < 90; i++) {
      const x = e.r() * W;
      const y = e.r() * e.H * 0.8;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x - e.u * 3, y + e.u * 11);
      c.stroke();
    }
  }
}

function cloud(e: Env, x: number, y: number, s: number, grey: boolean) {
  const { c } = e;
  const puffs = [[0, 0, 1], [-1.1, 0.25, 0.75], [1.15, 0.2, 0.8], [0.5, -0.45, 0.7], [-0.5, -0.35, 0.65], [1.9, 0.35, 0.5], [-1.8, 0.4, 0.5]];
  c.fillStyle = grey ? 'rgba(236,240,244,0.82)' : 'rgba(255,255,255,0.88)';
  c.beginPath();
  for (const [dx, dy, k] of puffs) {
    c.moveTo(x + dx * s + k * s, y + dy * s);
    c.arc(x + dx * s, y + dy * s, k * s, 0, Math.PI * 2);
  }
  c.fill();
  c.fillStyle = grey ? 'rgba(150,165,180,0.35)' : 'rgba(190,210,230,0.35)';
  c.beginPath();
  c.ellipse(x + 0.1 * s, y + 0.55 * s, 2.3 * s, 0.32 * s, 0, 0, Math.PI * 2);
  c.fill();
}

// ── Hills ───────────────────────────────────────────────────────────────────
function ridge(e: Env, base: number, amp: number, color: string, freq: number, seed: number) {
  const { c, W } = e;
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(0, e.H);
  for (let x = 0; x <= W; x += W / 80) {
    const t = x / W;
    const y = base - amp * (0.55 + 0.45 * Math.sin(t * freq * 6.283 + seed) * Math.sin(t * freq * 2.1 + seed * 1.7));
    c.lineTo(x, y);
  }
  c.lineTo(W, e.H);
  c.closePath();
  c.fill();
}

function paintHills(e: Env, kind: Hills) {
  const { c, W, hz, u } = e;
  const far = e.season === 'monsoon' ? '#8fa9a6' : '#9cb9c9';
  if (kind === 'soft' || kind === 'low') {
    ridge(e, hz, u * (kind === 'soft' ? 26 : 14), far, 1.3, 1.1);
    ridge(e, hz + u * 2, u * (kind === 'soft' ? 16 : 9), e.season === 'summer' ? '#9aa46a' : '#6f9e63', 2.1, 2.7);
    if (kind === 'soft') {
      // rows of tea bushes on the near hill
      c.strokeStyle = 'rgba(40,100,45,0.35)';
      c.lineWidth = Math.max(1, u * 0.7);
      for (let i = 0; i < 6; i++) {
        c.beginPath();
        c.ellipse(W * 0.7, hz + u * (6 + i * 3.2), W * 0.32, u * 6, 0, Math.PI * 1.05, Math.PI * 1.95);
        c.stroke();
      }
    }
  } else if (kind === 'peaks') {
    const peaks = [[0.3, 62], [0.45, 80], [0.6, 70], [0.78, 88], [0.92, 66]];
    for (const [px, ph] of peaks) {
      const x = W * px;
      const top = hz - u * ph;
      const half = u * ph * 1.25;
      const g = c.createLinearGradient(x - half, top, x + half, hz);
      g.addColorStop(0, '#8aa3bd');
      g.addColorStop(1, '#5d7896');
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(x - half, hz);
      c.lineTo(x - u * 4, top + u * 3);
      c.lineTo(x, top);
      c.lineTo(x + u * 5, top + u * 4);
      c.lineTo(x + half, hz);
      c.closePath();
      c.fill();
      c.fillStyle = '#f7fbff';
      c.beginPath();
      c.moveTo(x - u * ph * 0.34, top + u * ph * 0.3);
      c.lineTo(x - u * 4, top + u * 3);
      c.lineTo(x, top);
      c.lineTo(x + u * 5, top + u * 4);
      c.lineTo(x + u * ph * 0.36, top + u * ph * 0.3);
      c.lineTo(x + u * ph * 0.16, top + u * ph * 0.24);
      c.lineTo(x + u * 2, top + u * ph * 0.34);
      c.lineTo(x - u * ph * 0.14, top + u * ph * 0.22);
      c.closePath();
      c.fill();
    }
    ridge(e, hz + u * 2, u * 12, '#5f8f5a', 2.4, 0.6);
  } else if (kind === 'ghats') {
    c.fillStyle = '#7f9a87';
    c.beginPath();
    c.moveTo(W * 0.25, hz);
    c.lineTo(W * 0.3, hz - u * 44);
    c.lineTo(W * 0.58, hz - u * 48);
    c.lineTo(W * 0.64, hz - u * 30);
    c.lineTo(W * 0.8, hz - u * 34);
    c.lineTo(W * 0.86, hz);
    c.closePath();
    c.fill();
    c.fillStyle = 'rgba(70,95,80,0.35)';
    for (let i = 0; i < 4; i++) c.fillRect(W * 0.31, hz - u * (40 - i * 9), W * 0.26, u * 1.2);
    // waterfall
    const wg = c.createLinearGradient(0, hz - u * 46, 0, hz);
    wg.addColorStop(0, 'rgba(255,255,255,0.95)');
    wg.addColorStop(1, 'rgba(235,248,255,0.7)');
    c.fillStyle = wg;
    c.beginPath();
    c.moveTo(W * 0.47, hz - u * 47);
    c.bezierCurveTo(W * 0.465, hz - u * 25, W * 0.46, hz - u * 12, W * 0.455, hz);
    c.lineTo(W * 0.49, hz);
    c.bezierCurveTo(W * 0.485, hz - u * 12, W * 0.483, hz - u * 25, W * 0.482, hz - u * 47);
    c.closePath();
    c.fill();
    ridge(e, hz + u * 2, u * 9, '#5f9150', 2.3, 4.2);
  } else if (kind === 'boulders') {
    ridge(e, hz, u * 12, far, 1.2, 3.3);
    const stones = [[0.55, 16, 11], [0.62, 12, 9], [0.585, 8, 6], [0.72, 20, 14], [0.8, 14, 10], [0.76, 4, 7], [0.88, 10, 8]];
    for (const [sx, sy, sr] of stones) {
      const x = W * sx;
      const y = hz - u * sy;
      const g = c.createRadialGradient(x - u * sr * 0.4, y - u * sr * 0.4, u, x, y, u * sr * 1.3);
      g.addColorStop(0, '#d6b48a');
      g.addColorStop(1, '#8a6a4c');
      c.fillStyle = g;
      c.beginPath();
      c.ellipse(x, y, u * sr * 1.25, u * sr, 0, 0, Math.PI * 2);
      c.fill();
    }
    ridge(e, hz + u * 2, u * 7, '#9a9d55', 2.6, 1.9);
  }
}

// ── Land and water ──────────────────────────────────────────────────────────
function paintLand(e: Env, land: Land, recipe: Recipe) {
  const { c, W, H, hz, u } = e;
  const waterBottom = hz + (H - hz) * (land === 'sea' ? 0.5 : 0.45);
  if (land === 'sea' || land === 'backwater' || land === 'lake' || land === 'river') {
    const g = c.createLinearGradient(0, hz, 0, waterBottom);
    const deep = e.season === 'monsoon' ? '#6f8fa0' : land === 'backwater' ? '#4f8f84' : '#4f97c4';
    g.addColorStop(0, land === 'sea' ? '#7cb8de' : '#8cc3dd');
    g.addColorStop(1, deep);
    c.fillStyle = g;
    if (land === 'river') {
      c.beginPath();
      c.moveTo(W * 0.38, hz);
      c.bezierCurveTo(W * 0.5, hz + u * 8, W * 0.2, hz + u * 20, W * 0.32, waterBottom + u * 6);
      c.lineTo(W * 0.92, waterBottom + u * 6);
      c.bezierCurveTo(W * 0.66, hz + u * 22, W * 0.82, hz + u * 7, W * 0.62, hz);
      c.closePath();
      c.fill();
    } else {
      c.fillRect(0, hz, W, waterBottom - hz);
    }
    // light on the water
    c.strokeStyle = 'rgba(255,255,255,0.55)';
    c.lineWidth = Math.max(1, u * 0.6);
    for (let i = 0; i < 26; i++) {
      const y = hz + u * 2 + e.r() * (waterBottom - hz - u * 4);
      const x = W * (0.3 + e.r() * 0.6);
      const len = u * (4 + e.r() * 10);
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + len, y);
      c.stroke();
    }
    if (land === 'sea') {
      // breaking waves and the sandy shore
      c.fillStyle = 'rgba(255,255,255,0.85)';
      c.beginPath();
      c.moveTo(0, waterBottom - u * 2);
      for (let x = 0; x <= W; x += u * 8) c.quadraticCurveTo(x + u * 4, waterBottom - u * 5, x + u * 8, waterBottom - u * 2);
      c.lineTo(W, waterBottom + u * 2);
      c.lineTo(0, waterBottom + u * 2);
      c.closePath();
      c.fill();
    }
    if (land !== 'sea' && land !== 'river') lotuses(e, waterBottom);
  }
  // fields reach the horizon
  if (land === 'mustard' || land === 'paddy' || land === 'grass') {
    const g = c.createLinearGradient(0, hz, 0, H);
    const top = land === 'mustard' ? '#e8cf3a' : land === 'paddy' ? (e.season === 'autumn' || e.season === 'winter' ? '#c9b94a' : '#8cc04f') : e.season === 'monsoon' ? '#7fb050' : '#c8b46a';
    g.addColorStop(0, top);
    g.addColorStop(1, recipe.ground[1]);
    c.fillStyle = g;
    c.fillRect(0, hz, W, H - hz);
    // rows running to the horizon
    c.strokeStyle = land === 'mustard' ? 'rgba(120,140,30,0.45)' : 'rgba(60,110,40,0.3)';
    c.lineWidth = Math.max(1, u * 0.6);
    for (let i = -12; i <= 12; i++) {
      c.beginPath();
      c.moveTo(W * 0.5 + i * W * 0.012, hz);
      c.lineTo(W * 0.5 + i * W * 0.16, H);
      c.stroke();
    }
    if (land === 'mustard') {
      for (let i = 0; i < 700; i++) {
        const y = hz + Math.pow(e.r(), 0.8) * (H - hz);
        const k = (y - hz) / (H - hz);
        c.fillStyle = e.r() > 0.5 ? '#ffe14a' : '#f6c71c';
        c.beginPath();
        c.arc(e.r() * W, y, u * (0.4 + k * 1.6), 0, Math.PI * 2);
        c.fill();
      }
    }
    if (land === 'paddy' && recipe.boat) {
      // a village pond on the right
      const px = W * 0.66;
      const py = hz + (H - hz) * 0.3;
      const pg = c.createLinearGradient(0, py - u * 8, 0, py + u * 8);
      pg.addColorStop(0, '#8ccbe4');
      pg.addColorStop(1, '#4f8fb0');
      c.fillStyle = pg;
      c.beginPath();
      c.ellipse(px, py, W * 0.16, u * 9, 0, 0, Math.PI * 2);
      c.fill();
      lotuses(e, py + u * 6, px - W * 0.14, px + W * 0.14);
    }
  }
  // the near bank, sand or grass
  const bankTop = land === 'sea' ? waterBottom + u * 1 : land === 'mustard' || land === 'paddy' || land === 'grass' ? H - u * 30 : waterBottom;
  const bg = c.createLinearGradient(0, bankTop, 0, H);
  bg.addColorStop(0, recipe.ground[0]);
  bg.addColorStop(1, recipe.ground[1]);
  c.fillStyle = bg;
  c.beginPath();
  c.moveTo(0, bankTop + u * 3);
  c.bezierCurveTo(W * 0.3, bankTop - u * 3, W * 0.6, bankTop + u * 5, W, bankTop - u * 1);
  c.lineTo(W, H);
  c.lineTo(0, H);
  c.closePath();
  c.fill();
  if (land !== 'sea') {
    c.strokeStyle = 'rgba(40,90,30,0.55)';
    c.lineWidth = Math.max(1, u * 0.55);
    for (let i = 0; i < 160; i++) {
      const x = e.r() * W;
      const y = bankTop + u * 4 + e.r() * (H - bankTop - u * 4);
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo(x + u * 0.8, y - u * 2.5, x + u * (e.r() - 0.5) * 3, y - u * (3 + e.r() * 3));
      c.stroke();
    }
  }
  return bankTop;
}

function lotuses(e: Env, y: number, x0 = e.W * 0.3, x1 = e.W * 0.6) {
  const { c, u } = e;
  for (let i = 0; i < 5; i++) {
    const x = x0 + ((i + 0.5) / 5) * (x1 - x0) + (e.r() - 0.5) * u * 8;
    const yy = y - u * (2 + e.r() * 6);
    c.fillStyle = '#3f8f45';
    c.beginPath();
    c.ellipse(x + u * 4, yy + u * 1.5, u * 5, u * 1.6, 0, 0, Math.PI * 2);
    c.fill();
    if (i % 2 === 0) {
      for (let p = -2; p <= 2; p++) {
        c.save();
        c.translate(x, yy);
        c.rotate(p * 0.38);
        const g = c.createLinearGradient(0, -u * 5, 0, 0);
        g.addColorStop(0, '#f472a8');
        g.addColorStop(1, '#fde2ee');
        c.fillStyle = g;
        c.beginPath();
        c.ellipse(0, -u * 2.6, u * 1.3, u * 2.8, 0, 0, Math.PI * 2);
        c.fill();
        c.restore();
      }
    }
  }
}

// ── Boats and wading birds ──────────────────────────────────────────────────
function paintBoat(e: Env, kind: NonNullable<Recipe['boat']>) {
  const { c, W, hz, u } = e;
  const x = kind === 'country' ? W * 0.62 : W * 0.55;
  const y = kind === 'country' ? hz + (e.H - hz) * 0.32 : hz + u * (kind === 'house' ? 16 : 8);
  const s = kind === 'house' ? u * 1.25 : u * 0.9;
  c.fillStyle = '#6b3f22';
  c.beginPath();
  c.moveTo(x - s * 22, y - s * 3);
  c.quadraticCurveTo(x, y + s * 7, x + s * 22, y - s * 4);
  c.quadraticCurveTo(x, y + s * 2, x - s * 22, y - s * 3);
  c.fill();
  if (kind === 'sail') {
    c.strokeStyle = '#5a3a20';
    c.lineWidth = Math.max(1, s * 0.8);
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x, y - s * 26);
    c.stroke();
    c.fillStyle = '#fbf1dc';
    c.beginPath();
    c.moveTo(x + s, y - s * 25);
    c.quadraticCurveTo(x + s * 14, y - s * 14, x + s, y - s * 3);
    c.closePath();
    c.fill();
    c.fillStyle = '#c2410c';
    c.beginPath();
    c.moveTo(x - s, y - s * 22);
    c.lineTo(x - s * 11, y - s * 4);
    c.lineTo(x - s, y - s * 4);
    c.closePath();
    c.fill();
  } else if (kind === 'house') {
    c.fillStyle = '#c9a25a';
    c.beginPath();
    c.moveTo(x - s * 14, y - s * 3);
    c.bezierCurveTo(x - s * 13, y - s * 15, x + s * 13, y - s * 15, x + s * 14, y - s * 3);
    c.closePath();
    c.fill();
    c.strokeStyle = 'rgba(110,75,30,0.7)';
    c.lineWidth = Math.max(1, s * 0.5);
    for (let i = -3; i <= 3; i++) {
      c.beginPath();
      c.moveTo(x + i * s * 3.6, y - s * 3);
      c.lineTo(x + i * s * 3, y - s * 11.5);
      c.stroke();
    }
  } else {
    c.fillStyle = '#d6b37a';
    c.beginPath();
    c.ellipse(x - s * 3, y - s * 5, s * 7, s * 3.5, 0, Math.PI, Math.PI * 2);
    c.fill();
  }
  // reflection
  c.fillStyle = 'rgba(60,40,20,0.18)';
  c.beginPath();
  c.ellipse(x, y + s * 3, s * 18, s * 1.6, 0, 0, Math.PI * 2);
  c.fill();
}

function egret(e: Env, x: number, y: number, s: number, face: 1 | -1, grey = false) {
  const { c } = e;
  c.save();
  c.translate(x, y);
  c.scale(face, 1);
  c.strokeStyle = '#2b2b2b';
  c.lineWidth = Math.max(1, s * 0.05);
  c.beginPath();
  c.moveTo(-s * 0.05, -s * 0.6);
  c.lineTo(-s * 0.08, 0);
  c.moveTo(s * 0.08, -s * 0.6);
  c.lineTo(s * 0.12, 0);
  c.stroke();
  c.fillStyle = grey ? '#a9b3bf' : '#ffffff';
  c.beginPath();
  c.ellipse(0, -s * 0.78, s * 0.34, s * 0.2, -0.25, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = grey ? '#a9b3bf' : '#ffffff';
  c.lineWidth = s * 0.09;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(s * 0.2, -s * 0.88);
  c.bezierCurveTo(s * 0.42, -s * 1.05, s * 0.12, -s * 1.25, s * 0.3, -s * 1.42);
  c.stroke();
  c.fillStyle = grey ? '#c0392b' : '#ffffff';
  c.beginPath();
  c.arc(s * 0.32, -s * 1.44, s * 0.08, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#e0a526';
  c.beginPath();
  c.moveTo(s * 0.38, -s * 1.47);
  c.lineTo(s * 0.68, -s * 1.42);
  c.lineTo(s * 0.38, -s * 1.4);
  c.closePath();
  c.fill();
  c.fillStyle = '#1f1f1f';
  c.beginPath();
  c.arc(s * 0.34, -s * 1.46, s * 0.018, 0, Math.PI * 2);
  c.fill();
  c.restore();
}

// ── Trees ───────────────────────────────────────────────────────────────────
function coconut(e: Env, x: number, base: number, h: number, lean: number) {
  const { c, u } = e;
  const tx = x + lean * h;
  const ty = base - h;
  c.strokeStyle = '#8a6a45';
  c.lineWidth = Math.max(2, u * 2.4);
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(x, base);
  c.quadraticCurveTo(x + lean * h * 0.2, base - h * 0.55, tx, ty);
  c.stroke();
  c.strokeStyle = 'rgba(70,50,30,0.45)';
  c.lineWidth = Math.max(1, u * 0.5);
  for (let i = 1; i < 12; i++) {
    const t = i / 12;
    const px = x + (tx - x) * t * t * 0.9 + lean * h * 0.2 * 2 * t * (1 - t);
    const py = base - h * t;
    c.beginPath();
    c.moveTo(px - u * 1.2, py);
    c.lineTo(px + u * 1.2, py - u * 0.4);
    c.stroke();
  }
  const fronds = 9;
  for (let i = 0; i < fronds; i++) {
    const a = -Math.PI + (i / (fronds - 1)) * Math.PI + (e.r() - 0.5) * 0.25;
    const len = h * (0.34 + e.r() * 0.08);
    const ex = tx + Math.cos(a) * len;
    const ey = ty + Math.sin(a) * len * 0.5 + len * 0.42;
    const mx = tx + Math.cos(a) * len * 0.55;
    const my = ty + Math.sin(a) * len * 0.55 - len * 0.05;
    c.strokeStyle = '#3d7a2e';
    c.lineWidth = Math.max(1, u * 0.7);
    c.beginPath();
    c.moveTo(tx, ty);
    c.quadraticCurveTo(mx, my, ex, ey);
    c.stroke();
    for (let k = 1; k <= 14; k++) {
      const t = k / 15;
      const qx = (1 - t) * (1 - t) * tx + 2 * (1 - t) * t * mx + t * t * ex;
      const qy = (1 - t) * (1 - t) * ty + 2 * (1 - t) * t * my + t * t * ey;
      const leaf = len * 0.22 * (1 - t * 0.6);
      c.strokeStyle = k % 2 ? '#4a9a38' : '#2f6f26';
      c.beginPath();
      c.moveTo(qx, qy);
      c.lineTo(qx + Math.cos(a + 1.9) * leaf * 0.4, qy + leaf);
      c.moveTo(qx, qy);
      c.lineTo(qx + Math.cos(a - 1.9) * leaf * 0.4, qy + leaf * 0.9);
      c.stroke();
    }
  }
  c.fillStyle = '#7a5a2a';
  for (const [dx, dy] of [[-1, 1], [1.2, 1.3], [0, 2.4]]) {
    c.beginPath();
    c.arc(tx + dx * u * 1.6, ty + dy * u * 1.6, u * 1.7, 0, Math.PI * 2);
    c.fill();
  }
}

function palmyra(e: Env, x: number, base: number, h: number) {
  const { c, u } = e;
  c.strokeStyle = '#4b3b2c';
  c.lineWidth = Math.max(2, u * 2.2);
  c.beginPath();
  c.moveTo(x, base);
  c.lineTo(x, base - h);
  c.stroke();
  const cy = base - h;
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    c.save();
    c.translate(x, cy);
    c.rotate(a);
    c.fillStyle = i % 2 ? '#3a6f2c' : '#2c5a23';
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(h * 0.2, -u * 1.4);
    c.lineTo(h * 0.23, 0);
    c.lineTo(h * 0.2, u * 1.4);
    c.closePath();
    c.fill();
    c.restore();
  }
}

function banana(e: Env, x: number, base: number, h: number) {
  const { c, u } = e;
  c.fillStyle = '#7d9a43';
  c.fillRect(x - u * 1.6, base - h * 0.55, u * 3.2, h * 0.55);
  const leaves = [[-2.4, 0.9], [-1.9, 1], [-1.2, 1.05], [-0.6, 0.95], [-0.15, 0.85], [-2.9, 0.75]];
  for (const [a, k] of leaves) {
    c.save();
    c.translate(x, base - h * 0.55);
    c.rotate(a);
    const len = h * 0.55 * k;
    const g = c.createLinearGradient(0, 0, len, 0);
    g.addColorStop(0, '#5aa33a');
    g.addColorStop(1, '#8cc657');
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(0, 0);
    c.quadraticCurveTo(len * 0.5, -len * 0.22, len, 0);
    c.quadraticCurveTo(len * 0.5, len * 0.16, 0, 0);
    c.fill();
    c.strokeStyle = '#3f7a2a';
    c.lineWidth = Math.max(1, u * 0.45);
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(len, 0);
    c.stroke();
    c.restore();
  }
}

function roundTree(e: Env, x: number, base: number, h: number, kind: 'mango' | 'neem' | 'banyan') {
  const { c, u } = e;
  const r = h * (kind === 'banyan' ? 0.42 : 0.33);
  const cy = base - h + r;
  c.fillStyle = '#5b3d25';
  c.beginPath();
  c.moveTo(x - u * 2.6, base);
  c.lineTo(x - u * 1.4, cy);
  c.lineTo(x + u * 1.4, cy);
  c.lineTo(x + u * 2.6, base);
  c.closePath();
  c.fill();
  if (kind === 'banyan') {
    c.strokeStyle = 'rgba(90,62,38,0.8)';
    c.lineWidth = Math.max(1, u * 0.6);
    for (let i = 0; i < 14; i++) {
      const rx = x + (i / 13 - 0.5) * r * 1.9;
      c.beginPath();
      c.moveTo(rx, cy + r * 0.2);
      c.lineTo(rx + (e.r() - 0.5) * u * 2, base - e.r() * u * 4);
      c.stroke();
    }
  }
  const tones = kind === 'neem' ? ['#2f6a2e', '#3f8a3a', '#5aa64a'] : kind === 'banyan' ? ['#2c5e2b', '#3a7a34', '#55984a'] : ['#24572a', '#2f7034', '#4a8f43'];
  const blobs = kind === 'banyan' ? 16 : 11;
  for (let layer = 0; layer < 3; layer++) {
    c.fillStyle = tones[layer];
    for (let i = 0; i < blobs; i++) {
      const a = (i / blobs) * Math.PI * 2 + layer;
      const d = r * (0.55 - layer * 0.12) * (0.6 + e.r() * 0.4);
      const bx = x + Math.cos(a) * d * (kind === 'banyan' ? 1.6 : 1.1) - layer * u * 1.5;
      const by = cy + Math.sin(a) * d * 0.75 - layer * u * 2;
      c.beginPath();
      c.arc(bx, by, r * (0.42 - layer * 0.08), 0, Math.PI * 2);
      c.fill();
    }
  }
  if (kind === 'mango' && (e.season === 'summer' || e.season === 'spring')) {
    for (let i = 0; i < 9; i++) {
      c.fillStyle = e.season === 'summer' ? '#f2b630' : '#e8d58a';
      c.beginPath();
      c.ellipse(x + (e.r() - 0.5) * r * 1.6, cy + (e.r() - 0.3) * r, u * 1.3, u * 1.8, 0.4, 0, Math.PI * 2);
      c.fill();
    }
  }
}

function deodar(e: Env, x: number, base: number, h: number) {
  const { c, u } = e;
  c.fillStyle = '#4a3423';
  c.fillRect(x - u * 1.2, base - h * 0.18, u * 2.4, h * 0.18);
  for (let i = 0; i < 6; i++) {
    const t = i / 6;
    const y = base - h * 0.15 - t * h * 0.85;
    const w = h * 0.3 * (1 - t * 0.8);
    c.fillStyle = i % 2 ? '#2a5a3a' : '#1f4a30';
    c.beginPath();
    c.moveTo(x - w, y);
    c.quadraticCurveTo(x, y - h * 0.2, x, y - h * 0.24);
    c.quadraticCurveTo(x, y - h * 0.2, x + w, y);
    c.quadraticCurveTo(x, y - u * 2, x - w, y);
    c.fill();
    if (e.season === 'winter') {
      c.fillStyle = 'rgba(255,255,255,0.75)';
      c.beginPath();
      c.ellipse(x - w * 0.4, y - u * 1.5, w * 0.35, u * 1.2, 0.2, 0, Math.PI * 2);
      c.fill();
    }
  }
}

function tree(e: Env, t: Recipe['trees'][number], base: number) {
  const x = t.x * e.W;
  const h = t.s * e.H;
  if (t.kind === 'coconut') coconut(e, x, base, h, t.lean ?? 0);
  else if (t.kind === 'palmyra') palmyra(e, x, base, h);
  else if (t.kind === 'banana') banana(e, x, base, h);
  else if (t.kind === 'deodar') deodar(e, x, base, h);
  else roundTree(e, x, base, h, t.kind);
}

// ── Birds ───────────────────────────────────────────────────────────────────
/** The peacock: s is the height of its body. fan = dancing with the train raised. */
export function peacock(c: Ctx, x: number, foot: number, s: number, face: 1 | -1, fan: boolean) {
  c.save();
  c.translate(x, foot);
  c.scale(face, 1);
  c.lineCap = 'round';
  const eye = (ex: number, ey: number, k: number, rot: number) => {
    c.save();
    c.translate(ex, ey);
    c.rotate(rot);
    const rings: [number, string][] = [[1, '#c79a2e'], [0.8, '#2f8f4e'], [0.62, '#17a3a6'], [0.42, '#1f56a8'], [0.24, '#0e1d48']];
    for (const [f, col] of rings) {
      c.fillStyle = col;
      c.beginPath();
      c.ellipse(0, 0, k * f * 1.25, k * f, 0, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();
  };
  if (fan) {
    const cx = -s * 0.12;
    const cy = -s * 1.15;
    const R = s * 2.5;
    const base = c.createRadialGradient(cx, cy, s * 0.2, cx, cy, R * 1.02);
    base.addColorStop(0, '#6c8f2e');
    base.addColorStop(0.55, '#3f7d3a');
    base.addColorStop(0.85, 'rgba(46,110,70,0.85)');
    base.addColorStop(1, 'rgba(46,110,70,0)');
    c.fillStyle = base;
    c.beginPath();
    c.moveTo(cx, cy);
    c.arc(cx, cy, R * 1.02, Math.PI * 1.02, Math.PI * 1.98);
    c.closePath();
    c.fill();
    const n = 31;
    for (let i = 0; i < n; i++) {
      const a = Math.PI * (1.04 + (i / (n - 1)) * 0.92);
      c.save();
      c.translate(cx, cy);
      c.rotate(a);
      c.strokeStyle = '#c9b25a';
      c.lineWidth = Math.max(1, s * 0.025);
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(R * 0.96, 0);
      c.stroke();
      c.fillStyle = 'rgba(78,150,70,0.55)';
      c.beginPath();
      c.ellipse(R * 0.68, 0, R * 0.3, R * 0.06, 0, 0, Math.PI * 2);
      c.fill();
      c.restore();
      eye(cx + Math.cos(a) * R * 0.92, cy + Math.sin(a) * R * 0.92, s * 0.13, a);
      if (i % 2 === 0) eye(cx + Math.cos(a) * R * 0.64, cy + Math.sin(a) * R * 0.64, s * 0.095, a);
      if (i % 3 === 1) eye(cx + Math.cos(a) * R * 0.4, cy + Math.sin(a) * R * 0.4, s * 0.07, a);
    }
  } else {
    // train resting along the ground: one tapering sheaf of feathers with staggered eyes
    const R = { x: -s * 0.3, y: -s * 0.85 };
    const T = { x: -s * 3.4, y: -s * 0.06 };
    const C = { x: -s * 1.7, y: -s * 0.72 };
    const at = (t: number) => ({
      x: (1 - t) * (1 - t) * R.x + 2 * (1 - t) * t * C.x + t * t * T.x,
      y: (1 - t) * (1 - t) * R.y + 2 * (1 - t) * t * C.y + t * t * T.y,
    });
    const normal = (t: number) => {
      const dx = 2 * (1 - t) * (C.x - R.x) + 2 * t * (T.x - C.x);
      const dy = 2 * (1 - t) * (C.y - R.y) + 2 * t * (T.y - C.y);
      const l = Math.hypot(dx, dy) || 1;
      return { x: -dy / l, y: dx / l, a: Math.atan2(dy, dx) };
    };
    const half = (t: number) => s * (0.06 + 0.34 * Math.pow(t, 0.8));
    const steps = 30;
    const left: { x: number; y: number }[] = [];
    const right: { x: number; y: number }[] = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const p = at(t);
      const nv = normal(t);
      left.push({ x: p.x + nv.x * half(t), y: p.y + nv.y * half(t) });
      right.push({ x: p.x - nv.x * half(t), y: p.y - nv.y * half(t) });
    }
    const sheaf = c.createLinearGradient(R.x, R.y, T.x, T.y);
    sheaf.addColorStop(0, '#7a8f2e');
    sheaf.addColorStop(0.4, '#3f8a3e');
    sheaf.addColorStop(1, '#2b6e4a');
    c.fillStyle = sheaf;
    c.beginPath();
    c.moveTo(left[0].x, left[0].y);
    for (const q of left) c.lineTo(q.x, q.y);
    const end = at(1);
    const nvEnd = normal(1);
    c.quadraticCurveTo(end.x + Math.cos(nvEnd.a) * s * 0.35, end.y + Math.sin(nvEnd.a) * s * 0.35, right[steps].x, right[steps].y);
    for (let i = steps; i >= 0; i--) c.lineTo(right[i].x, right[i].y);
    c.closePath();
    c.fill();
    // shafts fanning along the train
    c.strokeStyle = 'rgba(214,196,110,0.55)';
    c.lineWidth = Math.max(1, s * 0.012);
    for (let k = -6; k <= 6; k++) {
      c.beginPath();
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const p = at(t);
        const nv = normal(t);
        const off = (k / 6.5) * half(t);
        if (i === 0) c.moveTo(p.x + nv.x * off, p.y + nv.y * off);
        else c.lineTo(p.x + nv.x * off, p.y + nv.y * off);
      }
      c.stroke();
    }
    const rows: [number, number][] = [[0.42, 2], [0.56, 3], [0.7, 4], [0.84, 5], [0.98, 6]];
    rows.forEach(([t, count], row) => {
      const p = at(t);
      const nv = normal(t);
      for (let j = 0; j < count; j++) {
        const f = count === 1 ? 0 : (j / (count - 1)) * 2 - 1;
        const off = f * half(t) * 0.78 + (row % 2 ? half(t) * 0.08 : 0);
        eye(p.x + nv.x * off, p.y + nv.y * off, s * (0.06 + t * 0.06), nv.a + Math.PI / 2);
      }
    });
  }
  // legs
  c.strokeStyle = '#8a8178';
  c.lineWidth = s * 0.06;
  c.beginPath();
  c.moveTo(-s * 0.05, -s * 0.55);
  c.lineTo(-s * 0.1, 0);
  c.lineTo(-s * 0.25, s * 0.02);
  c.moveTo(-s * 0.1, 0);
  c.lineTo(s * 0.08, s * 0.02);
  c.moveTo(s * 0.15, -s * 0.55);
  c.lineTo(s * 0.2, 0);
  c.lineTo(s * 0.36, s * 0.02);
  c.stroke();
  // wing (bronze with bars)
  const wing = c.createLinearGradient(-s * 0.6, -s * 1.3, s * 0.1, -s * 0.7);
  wing.addColorStop(0, '#b88544');
  wing.addColorStop(1, '#7a5428');
  c.fillStyle = wing;
  c.beginPath();
  c.ellipse(-s * 0.2, -s * 1.0, s * 0.5, s * 0.3, -0.15, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = 'rgba(60,40,20,0.6)';
  c.lineWidth = s * 0.025;
  for (let i = 0; i < 5; i++) {
    c.beginPath();
    c.moveTo(-s * (0.55 - i * 0.12), -s * 1.18);
    c.lineTo(-s * (0.45 - i * 0.12), -s * 0.82);
    c.stroke();
  }
  // body and neck: royal blue
  const blue = c.createLinearGradient(0, -s * 2.4, s * 0.4, -s * 0.6);
  blue.addColorStop(0, '#2d7fe0');
  blue.addColorStop(1, '#0d3a8c');
  c.fillStyle = blue;
  c.beginPath();
  c.ellipse(s * 0.1, -s * 0.95, s * 0.34, s * 0.42, 0.25, 0, Math.PI * 2);
  c.fill();
  c.beginPath();
  c.moveTo(s * 0.02, -s * 1.25);
  c.bezierCurveTo(s * 0.0, -s * 1.7, s * 0.4, -s * 1.85, s * 0.3, -s * 2.2);
  c.lineTo(s * 0.48, -s * 2.24);
  c.bezierCurveTo(s * 0.58, -s * 1.8, s * 0.3, -s * 1.6, s * 0.42, -s * 1.1);
  c.closePath();
  c.fill();
  c.beginPath();
  c.arc(s * 0.4, -s * 2.3, s * 0.15, 0, Math.PI * 2);
  c.fill();
  // face: white stripe, eye, beak
  c.fillStyle = '#ffffff';
  c.beginPath();
  c.ellipse(s * 0.44, -s * 2.32, s * 0.08, s * 0.035, -0.2, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#111111';
  c.beginPath();
  c.arc(s * 0.45, -s * 2.32, s * 0.025, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#9a8f80';
  c.beginPath();
  c.moveTo(s * 0.53, -s * 2.3);
  c.lineTo(s * 0.68, -s * 2.26);
  c.lineTo(s * 0.53, -s * 2.22);
  c.closePath();
  c.fill();
  // crest
  c.strokeStyle = '#1d4f9a';
  c.lineWidth = s * 0.018;
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + (i - 2) * 0.18 + 0.15;
    const ex = s * 0.38 + Math.cos(a) * s * 0.32;
    const ey = -s * 2.42 + Math.sin(a) * s * 0.32;
    c.beginPath();
    c.moveTo(s * 0.38, -s * 2.42);
    c.lineTo(ex, ey);
    c.stroke();
    c.fillStyle = '#2b7ad8';
    c.beginPath();
    c.arc(ex, ey, s * 0.04, 0, Math.PI * 2);
    c.fill();
  }
  c.restore();
}

/** A rose-ringed parrot sitting at (x, y) on a branch; s is its height with the tail. */
export function parrot(c: Ctx, x: number, y: number, s: number, face: 1 | -1) {
  c.save();
  c.translate(x, y);
  c.scale(face, 1);
  // tail
  const tail = c.createLinearGradient(0, 0, -s * 0.2, s * 0.55);
  tail.addColorStop(0, '#3e9a3a');
  tail.addColorStop(1, '#2f8ab0');
  c.fillStyle = tail;
  c.beginPath();
  c.moveTo(-s * 0.08, -s * 0.05);
  c.lineTo(-s * 0.3, s * 0.55);
  c.lineTo(-s * 0.2, s * 0.56);
  c.lineTo(s * 0.06, -s * 0.02);
  c.closePath();
  c.fill();
  // body
  const g = c.createLinearGradient(-s * 0.2, -s * 0.55, s * 0.2, 0);
  g.addColorStop(0, '#7fd54d');
  g.addColorStop(1, '#2f8f2f');
  c.fillStyle = g;
  c.beginPath();
  c.ellipse(0, -s * 0.2, s * 0.13, s * 0.24, 0.35, 0, Math.PI * 2);
  c.fill();
  // wing
  c.fillStyle = '#2f7f2c';
  c.beginPath();
  c.ellipse(-s * 0.05, -s * 0.18, s * 0.09, s * 0.2, 0.45, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = 'rgba(30,80,40,0.7)';
  c.lineWidth = Math.max(1, s * 0.012);
  for (let i = 0; i < 3; i++) {
    c.beginPath();
    c.moveTo(-s * 0.1 + i * s * 0.03, -s * 0.28);
    c.lineTo(-s * 0.14 + i * s * 0.03, -s * 0.04);
    c.stroke();
  }
  // head
  c.fillStyle = '#86dc58';
  c.beginPath();
  c.arc(s * 0.1, -s * 0.46, s * 0.1, 0, Math.PI * 2);
  c.fill();
  // neck ring: black and rose
  c.strokeStyle = '#1b1b1b';
  c.lineWidth = Math.max(1, s * 0.016);
  c.beginPath();
  c.arc(s * 0.08, -s * 0.44, s * 0.1, 0.2, 1.6);
  c.stroke();
  c.strokeStyle = '#f08ab4';
  c.beginPath();
  c.arc(s * 0.08, -s * 0.44, s * 0.115, 0.3, 1.5);
  c.stroke();
  // hooked red beak
  c.fillStyle = '#d7263d';
  c.beginPath();
  c.moveTo(s * 0.17, -s * 0.5);
  c.quadraticCurveTo(s * 0.29, -s * 0.5, s * 0.25, -s * 0.38);
  c.quadraticCurveTo(s * 0.22, -s * 0.42, s * 0.17, -s * 0.41);
  c.closePath();
  c.fill();
  // eye
  c.fillStyle = '#fff3c0';
  c.beginPath();
  c.arc(s * 0.12, -s * 0.48, s * 0.026, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#111111';
  c.beginPath();
  c.arc(s * 0.125, -s * 0.48, s * 0.013, 0, Math.PI * 2);
  c.fill();
  // feet on the branch
  c.strokeStyle = '#8f8a8a';
  c.lineWidth = Math.max(1, s * 0.02);
  c.beginPath();
  c.moveTo(-s * 0.02, -s * 0.02);
  c.lineTo(-s * 0.03, s * 0.02);
  c.moveTo(s * 0.05, -s * 0.03);
  c.lineTo(s * 0.06, s * 0.02);
  c.stroke();
  c.restore();
}

/** A pigeon in flight at (x, y); s is its wingspan / 2. */
export function pigeon(c: Ctx, x: number, y: number, s: number, face: 1 | -1, wingUp: boolean, white: boolean) {
  c.save();
  c.translate(x, y);
  c.scale(face, 1);
  const body = white ? '#fbfbf8' : '#8e98ab';
  const dark = white ? '#c9ced8' : '#5b667c';
  // far wing
  c.fillStyle = dark;
  c.beginPath();
  c.moveTo(-s * 0.05, -s * 0.05);
  if (wingUp) c.quadraticCurveTo(s * 0.15, -s * 0.6, s * 0.35, -s * 0.72);
  else c.quadraticCurveTo(s * 0.2, s * 0.35, s * 0.35, s * 0.55);
  c.lineTo(s * 0.18, 0);
  c.closePath();
  c.fill();
  // tail
  c.fillStyle = dark;
  c.beginPath();
  c.moveTo(-s * 0.35, 0);
  c.lineTo(-s * 0.68, -s * 0.1);
  c.lineTo(-s * 0.68, s * 0.1);
  c.closePath();
  c.fill();
  // body
  c.fillStyle = body;
  c.beginPath();
  c.ellipse(0, 0, s * 0.42, s * 0.13, 0, 0, Math.PI * 2);
  c.fill();
  // neck sheen
  if (!white) {
    c.fillStyle = 'rgba(80,160,130,0.8)';
    c.beginPath();
    c.ellipse(s * 0.28, -s * 0.02, s * 0.1, s * 0.08, 0, 0, Math.PI * 2);
    c.fill();
  }
  c.fillStyle = body;
  c.beginPath();
  c.arc(s * 0.42, -s * 0.06, s * 0.1, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#d9a1a1';
  c.beginPath();
  c.moveTo(s * 0.5, -s * 0.07);
  c.lineTo(s * 0.6, -s * 0.04);
  c.lineTo(s * 0.5, -s * 0.02);
  c.closePath();
  c.fill();
  c.fillStyle = '#c0392b';
  c.beginPath();
  c.arc(s * 0.45, -s * 0.08, s * 0.018, 0, Math.PI * 2);
  c.fill();
  // near wing with bars
  c.fillStyle = body;
  c.beginPath();
  c.moveTo(-s * 0.1, 0);
  if (wingUp) c.bezierCurveTo(-s * 0.2, -s * 0.55, -s * 0.05, -s * 0.85, s * 0.1, -s * 0.95);
  else c.bezierCurveTo(-s * 0.15, s * 0.45, 0, s * 0.7, s * 0.12, s * 0.8);
  c.lineTo(s * 0.2, 0);
  c.closePath();
  c.fill();
  if (!white) {
    c.strokeStyle = '#3f4a5c';
    c.lineWidth = Math.max(1, s * 0.03);
    const sign = wingUp ? -1 : 1;
    for (const k of [0.3, 0.42]) {
      c.beginPath();
      c.moveTo(-s * 0.02, sign * s * k);
      c.lineTo(s * 0.12, sign * s * k);
      c.stroke();
    }
  }
  c.restore();
}

/** A flowering branch from a top corner with two parrots on it. */
function branch(e: Env, side: 'left' | 'right') {
  const { c, W, u } = e;
  c.save();
  if (side === 'right') {
    c.translate(W, 0);
    c.scale(-1, 1);
  }
  c.strokeStyle = '#5a3a22';
  c.lineCap = 'round';
  c.lineWidth = u * 5.5;
  c.beginPath();
  c.moveTo(-u * 4, u * 18);
  c.bezierCurveTo(W * 0.08, u * 30, W * 0.16, u * 46, W * 0.26, u * 50);
  c.stroke();
  c.lineWidth = u * 2;
  c.beginPath();
  c.moveTo(W * 0.11, u * 36);
  c.quadraticCurveTo(W * 0.14, u * 22, W * 0.19, u * 18);
  c.stroke();
  const flower = e.season === 'spring' ? '#f26b1d' : e.season === 'summer' ? '#f4b52a' : e.season === 'monsoon' ? '#e0457b' : e.season === 'autumn' ? '#fbfbf3' : '#d6336c';
  const leafAt = (lx: number, ly: number, a: number, k = 1) => {
    c.save();
    c.translate(lx, ly);
    c.rotate(a);
    const g = c.createLinearGradient(0, 0, u * 12 * k, 0);
    g.addColorStop(0, '#2f6f2a');
    g.addColorStop(1, '#5fa640');
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(0, 0);
    c.quadraticCurveTo(u * 6 * k, -u * 3.2 * k, u * 12 * k, 0);
    c.quadraticCurveTo(u * 6 * k, u * 3.2 * k, 0, 0);
    c.fill();
    c.restore();
  };
  for (let i = 0; i < 30; i++) {
    const t = i / 29;
    const bx = -u * 4 + t * (W * 0.26 + u * 4);
    const by = u * 18 + Math.sin(t * Math.PI * 0.9) * u * 26 + t * u * 6;
    leafAt(bx, by, (i % 2 ? 0.9 : -0.7) + (e.r() - 0.5) * 0.6, 0.9 + e.r() * 0.5);
    if (i % 4 === 1) {
      c.fillStyle = flower;
      for (let p = 0; p < 5; p++) {
        const a = (p / 5) * Math.PI * 2;
        c.beginPath();
        c.ellipse(bx + Math.cos(a) * u * 2.6, by + u * 4 + Math.sin(a) * u * 2.6, u * 2.3, u * 1.4, a, 0, Math.PI * 2);
        c.fill();
      }
      c.fillStyle = '#ffd34d';
      c.beginPath();
      c.arc(bx, by + u * 4, u * 1.3, 0, Math.PI * 2);
      c.fill();
    }
  }
  for (let i = 0; i < 6; i++) leafAt(W * 0.11 + i * u * 4, u * (34 - i * 3), -1.2 + e.r(), 0.7);
  // two parrots, one turned to the other
  parrot(c, W * 0.13, u * 38, u * 58, 1);
  parrot(c, W * 0.215, u * 48, u * 52, -1);
  c.restore();
}

function flock(e: Env, x: number, y: number, n: number) {
  const { c, u } = e;
  c.strokeStyle = 'rgba(60,60,70,0.7)';
  c.lineWidth = Math.max(1, u * 0.55);
  for (let i = 0; i < n; i++) {
    const bx = x + i * u * 7 + (e.r() - 0.5) * u * 4;
    const by = y + Math.abs(i - n / 2) * u * 2.4 + (e.r() - 0.5) * u * 2;
    const k = u * (2 + e.r());
    c.beginPath();
    c.moveTo(bx - k, by - k * 0.4);
    c.quadraticCurveTo(bx - k * 0.4, by - k * 0.9, bx, by);
    c.quadraticCurveTo(bx + k * 0.4, by - k * 0.9, bx + k, by - k * 0.4);
    c.stroke();
  }
}

function groundFlowers(e: Env, bankTop: number) {
  const { c, W, H, u, season } = e;
  const cols = season === 'autumn' ? ['#ffffff', '#f2f2e6'] : season === 'winter' ? ['#f59e0b', '#ea580c'] : season === 'spring' ? ['#f472b6', '#fde047'] : season === 'summer' ? ['#ef4444', '#f59e0b'] : ['#e879f9', '#f472b6'];
  for (let i = 0; i < 26; i++) {
    const x = e.r() * W;
    const y = bankTop + u * 8 + e.r() * (H - bankTop - u * 10);
    if (season === 'autumn') {
      // kash grass plumes
      c.strokeStyle = 'rgba(110,130,70,0.8)';
      c.lineWidth = Math.max(1, u * 0.5);
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo(x + u, y - u * 8, x + u * 3, y - u * 13);
      c.stroke();
      c.fillStyle = 'rgba(255,255,255,0.9)';
      c.beginPath();
      c.ellipse(x + u * 3.5, y - u * 15, u * 1.6, u * 4, 0.3, 0, Math.PI * 2);
      c.fill();
    } else {
      c.fillStyle = cols[i % 2];
      for (let p = 0; p < 6; p++) {
        const a = (p / 6) * Math.PI * 2;
        c.beginPath();
        c.arc(x + Math.cos(a) * u * 1.3, y + Math.sin(a) * u * 1.3, u * 1.1, 0, Math.PI * 2);
        c.fill();
      }
      c.fillStyle = '#7a3e0b';
      c.beginPath();
      c.arc(x, y, u * 0.8, 0, Math.PI * 2);
      c.fill();
    }
  }
}

/** A flowering bush in a bottom corner: frames the picture like a garden window. */
function bushes(e: Env, side: 'left' | 'right') {
  const { c, W, H, u, season } = e;
  const flower = season === 'winter' ? '#f59e0b' : season === 'spring' ? '#ec4899' : season === 'summer' ? '#dc2626' : season === 'monsoon' ? '#c026d3' : '#f97316';
  const x0 = side === 'left' ? -u * 6 : W + u * 6;
  const dir = side === 'left' ? 1 : -1;
  const tones = ['#1f5a2a', '#2c7334', '#3f8f40'];
  for (let layer = 0; layer < 3; layer++) {
    c.fillStyle = tones[layer];
    for (let i = 0; i < 9; i++) {
      const bx = x0 + dir * (i * u * 8 + e.r() * u * 4) * (1 - layer * 0.12);
      const by = H - u * (2 + Math.cos((i / 8) * Math.PI * 0.5) * 26 + layer * 5) + e.r() * u * 3;
      c.beginPath();
      c.arc(bx, by, u * (14 - layer * 2.5), 0, Math.PI * 2);
      c.fill();
    }
  }
  for (let i = 0; i < 12; i++) {
    const t = e.r();
    const bx = x0 + dir * (u * 4 + t * u * 60);
    const by = H - u * (6 + (1 - t) * 22 * e.r() + 4);
    c.fillStyle = flower;
    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * Math.PI * 2 + i;
      c.beginPath();
      c.ellipse(bx + Math.cos(a) * u * 1.9, by + Math.sin(a) * u * 1.9, u * 1.9, u * 1.2, a, 0, Math.PI * 2);
      c.fill();
    }
    c.fillStyle = '#fde68a';
    c.beginPath();
    c.arc(bx, by, u * 0.9, 0, Math.PI * 2);
    c.fill();
  }
}

/**
 * Paints the whole scene into a w × h box at (0, 0). `month` 0–11 picks the season; the region
 * picks the landscape. The same region and month always give the same picture.
 */
export function paintBirdScenery(c: Ctx, w: number, h: number, region: SceneryRegion, month: number): void {
  const recipe = SCENERY_RECIPES[region] ?? SCENERY_RECIPES.north;
  const season = seasonOfMonth(month);
  const regionIndex = Object.keys(SCENERY_RECIPES).indexOf(region);
  const e: Env = { c, W: w, H: h, u: h / 200, hz: h * 0.56, season, r: rng(1009 * (regionIndex + 1) + month * 7919) };
  c.save();
  c.beginPath();
  c.rect(0, 0, w, h);
  c.clip();
  paintSky(e);
  flock(e, w * 0.3, h * 0.12, 5);
  paintHills(e, recipe.hills);
  const bankTop = paintLand(e, recipe.land, recipe);
  if (recipe.boat) paintBoat(e, recipe.boat);
  const waterY = e.hz + (h - e.hz) * 0.42;
  if (recipe.wader === 'egret') {
    egret(e, w * 0.56, waterY, e.u * 26, -1);
    egret(e, w * 0.6, waterY + e.u * 3, e.u * 22, 1);
  } else if (recipe.wader === 'crane') {
    egret(e, w * 0.66, bankTop + e.u * 2, e.u * 40, -1, true);
    egret(e, w * 0.71, bankTop + e.u * 5, e.u * 36, 1, true);
  }
  for (const t of recipe.trees) tree(e, t, t.kind === 'coconut' || t.kind === 'palmyra' ? h - e.u * 12 : bankTop + e.u * 10);
  groundFlowers(e, bankTop);
  // a peacock: dancing with the train up in the rains, wherever it lives
  const fan = recipe.peacock.fan || season === 'monsoon';
  bushes(e, recipe.branch === 'left' ? 'right' : 'left');
  peacock(c, recipe.peacock.x * w, h - e.u * 14, e.u * (fan ? 32 : 40), recipe.peacock.face, fan);
  // pigeons crossing the sky, one pair white
  const px = recipe.branch === 'left' ? 0.62 : 0.24;
  const dir: 1 | -1 = recipe.branch === 'left' ? -1 : 1;
  pigeon(c, w * px, h * 0.2, e.u * 26, dir, true, false);
  pigeon(c, w * (px + 0.07), h * 0.3, e.u * 22, dir, false, false);
  pigeon(c, w * (px + 0.14), h * 0.14, e.u * 20, dir, true, true);
  pigeon(c, w * (px + 0.2), h * 0.24, e.u * 17, dir, false, true);
  branch(e, recipe.branch);
  // a soft frame of light so the picture sits on the page like a painting
  const v = c.createRadialGradient(w / 2, h * 0.55, Math.min(w, h) * 0.4, w / 2, h * 0.55, Math.max(w, h) * 0.75);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(40,20,0,0.22)');
  c.fillStyle = v;
  c.fillRect(0, 0, w, h);
  c.restore();
}
