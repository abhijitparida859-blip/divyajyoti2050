// ============================================================================
//  LANDMARKS — temples and holy places drawn by the app itself (Canvas2D) for the states that have
//  no cut-out picture in public/textures/skyline. Each is a simple drawing in the building style
//  of that state's own shrine (see stateSacredShrines.ts); nothing is traced from a photo.
//  Units: the origin is the middle of the base, y goes up as negative numbers, 100 = full height.
// ============================================================================
type Ctx = CanvasRenderingContext2D;

/** Light side, middle, shade side, line. */
type Stone = readonly [string, string, string, string];

const SAND: Stone = ['#f3cf96', '#d09a5c', '#7d4c2c', '#5b3320'];
const PINK: Stone = ['#f2b18a', '#cf7a57', '#7c3a2c', '#5c261f'];
const GREY: Stone = ['#c9bda8', '#8e806f', '#4b4239', '#332c26'];
const WHITE: Stone = ['#fffaf0', '#e6dccb', '#a3968c', '#7e7068'];
const RED: Stone = ['#e27a55', '#b23c28', '#64190f', '#4a100a'];
const CREAM: Stone = ['#fff0c4', '#ecd08c', '#a37b45', '#7c5a30'];
const GOLD: Stone = ['#fff1a8', '#f2bf3a', '#a96c12', '#7d4c0a'];
const WOOD: Stone = ['#c9a27c', '#8a6345', '#4b3223', '#321f15'];
const TILE: Stone = ['#e08a5a', '#b2532f', '#672a18', '#4c1c10'];
const SLATE: Stone = ['#cfd4da', '#98a0aa', '#535b68', '#3b424d'];

export type LandmarkId =
  | 'kamakhya' | 'navaratna' | 'matabari' | 'pagoda' | 'shankaracharya' | 'gompa' | 'mahakal' | 'bhoramdeo' | 'baidyanath'
  | 'akshardham' | 'sarovar' | 'mangueshi' | 'padmanabha' | 'marble' | 'govindajee' | 'kachari' | 'matrimandir' | 'shore' | 'lighthouse';

const across = (c: Ctx, x: number, w: number, s: Stone) => {
  const g = c.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
  g.addColorStop(0, s[1]);
  g.addColorStop(0.28, s[0]);
  g.addColorStop(0.62, s[1]);
  g.addColorStop(1, s[2]);
  return g;
};

/** Wall from y0 (bottom) up by h, with a base and a cornice. */
function wall(c: Ctx, x: number, w: number, y0: number, h: number, s: Stone, bands = 2): void {
  c.fillStyle = across(c, x, w, s);
  c.fillRect(x - w / 2, -y0 - h, w, h);
  c.fillStyle = s[0];
  c.globalAlpha = 0.75;
  c.fillRect(x - w / 2 - 0.8, -y0 - h, w + 1.6, 0.9);
  c.globalAlpha = 0.5;
  c.fillStyle = s[3];
  c.fillRect(x - w / 2 - 0.8, -y0 - h + 0.9, w + 1.6, 0.6);
  c.globalAlpha = 0.35;
  for (let i = 1; i <= bands; i++) c.fillRect(x - w / 2, -y0 - (h * i) / (bands + 1), w, 0.45);
  c.globalAlpha = 1;
}

/** Pointed-arch opening; lit from inside with a lamp when `glow`. */
function opening(c: Ctx, x: number, y0: number, w: number, h: number, glow: boolean, s: Stone): void {
  const path = (k: number) => {
    c.beginPath();
    c.moveTo(x - (w / 2) * k, -y0);
    c.lineTo(x - (w / 2) * k, -y0 - h * 0.6);
    c.quadraticCurveTo(x - (w / 2) * k, -y0 - h * 0.86 * k, x, -y0 - h * k);
    c.quadraticCurveTo(x + (w / 2) * k, -y0 - h * 0.86 * k, x + (w / 2) * k, -y0 - h * 0.6);
    c.lineTo(x + (w / 2) * k, -y0);
    c.closePath();
  };
  path(1.16);
  c.fillStyle = s[0];
  c.fill();
  path(1);
  if (glow) {
    const g = c.createRadialGradient(x, -y0 - h * 0.3, 0.2, x, -y0 - h * 0.35, h * 0.85);
    g.addColorStop(0, '#fff3b8');
    g.addColorStop(0.3, '#ffb53c');
    g.addColorStop(1, '#7c2a08');
    c.fillStyle = g;
  } else c.fillStyle = s[3];
  c.fill();
}

/** A row of n openings between pillars. */
function arcade(c: Ctx, x: number, w: number, y0: number, h: number, n: number, s: Stone, glowAt = -1): void {
  const step = w / n;
  for (let i = 0; i < n; i++) opening(c, x - w / 2 + step * (i + 0.5), y0, step * 0.6, h, i === glowAt, s);
}

function finial(c: Ctx, x: number, y0: number, h: number, s: Stone = GOLD): void {
  c.fillStyle = across(c, x, h * 0.6, s);
  c.beginPath();
  c.ellipse(x, -y0 - h * 0.22, h * 0.26, h * 0.2, 0, 0, 7);
  c.ellipse(x, -y0 - h * 0.5, h * 0.16, h * 0.12, 0, 0, 7);
  c.fill();
  c.beginPath();
  c.moveTo(x - h * 0.08, -y0 - h * 0.55);
  c.lineTo(x, -y0 - h);
  c.lineTo(x + h * 0.08, -y0 - h * 0.55);
  c.fill();
}

function flag(c: Ctx, x: number, y0: number, h: number, color = '#d8321f'): void {
  c.strokeStyle = '#7a5520';
  c.lineWidth = 0.5;
  c.beginPath();
  c.moveTo(x, -y0);
  c.lineTo(x, -y0 - h);
  c.stroke();
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(x, -y0 - h);
  c.quadraticCurveTo(x + h * 0.45, -y0 - h * 1.08, x + h * 0.95, -y0 - h * 0.8);
  c.quadraticCurveTo(x + h * 0.5, -y0 - h * 0.75, x, -y0 - h * 0.62);
  c.fill();
}

/** Round dome: `rise` > 1 = taller than half a ball. Ribs run from the top. */
function dome(c: Ctx, x: number, y0: number, w: number, h: number, s: Stone, ribs = 7, tip = true): void {
  const r = w / 2;
  const shape = () => {
    c.beginPath();
    c.moveTo(x - r, -y0);
    c.bezierCurveTo(x - r * 1.14, -y0 - h * 0.55, x - r * 0.5, -y0 - h * 0.92, x, -y0 - h);
    c.bezierCurveTo(x + r * 0.5, -y0 - h * 0.92, x + r * 1.14, -y0 - h * 0.55, x + r, -y0);
    c.closePath();
  };
  shape();
  c.fillStyle = across(c, x, w * 1.1, s);
  c.fill();
  c.save();
  shape();
  c.clip();
  c.strokeStyle = s[3];
  c.globalAlpha = 0.3;
  c.lineWidth = 0.4;
  for (let i = 1; i < ribs; i++) {
    const k = -1 + (2 * i) / ribs;
    c.beginPath();
    c.moveTo(x, -y0 - h);
    c.quadraticCurveTo(x + r * k * 1.3, -y0 - h * 0.6, x + r * k, -y0);
    c.stroke();
  }
  c.restore();
  if (tip) finial(c, x, y0 + h - 0.6, Math.max(3, h * 0.34));
}

/** Curved temple tower (shikhara) with ribs, rings, the ribbed disc on top and a finial. */
function tower(c: Ctx, x: number, y0: number, w: number, h: number, s: Stone, opts: { belly?: number; top?: number; rings?: number; disc?: boolean } = {}): void {
  const { belly = 0.94, top = 0.34, rings = 13, disc = true } = opts;
  const r = w / 2;
  const t = r * top;
  const half = (k: number) => {
    const u = 1 - k;
    return u * u * u * r + 3 * u * u * k * r * 1.02 + 3 * u * k * k * r * belly * 0.86 + k * k * k * t;
  };
  const shape = () => {
    c.beginPath();
    for (let i = 0; i <= 20; i++) c.lineTo(x - half(i / 20), -y0 - h * (i / 20));
    for (let i = 20; i >= 0; i--) c.lineTo(x + half(i / 20), -y0 - h * (i / 20));
    c.closePath();
  };
  shape();
  c.fillStyle = across(c, x, w, s);
  c.fill();
  c.save();
  shape();
  c.clip();
  // vertical folds
  for (const [a, b, alpha] of [[-0.62, -0.5, 0.28], [-0.27, -0.2, 0.34], [0.2, 0.27, 0.42], [0.5, 0.62, 0.42]] as const) {
    c.fillStyle = s[3];
    c.globalAlpha = alpha;
    c.beginPath();
    for (let i = 0; i <= 14; i++) c.lineTo(x + half(i / 14) * a, -y0 - h * (i / 14));
    for (let i = 14; i >= 0; i--) c.lineTo(x + half(i / 14) * b, -y0 - h * (i / 14));
    c.fill();
  }
  // rings of stone
  for (let i = 1; i < rings; i++) {
    const y = -y0 - (h * i) / rings;
    c.globalAlpha = 0.3;
    c.fillStyle = s[3];
    c.fillRect(x - r * 1.1, y, w * 1.1, h * 0.011);
    c.globalAlpha = 0.4;
    c.fillStyle = s[0];
    c.fillRect(x - r * 1.1, y - h * 0.01, w * 0.7, h * 0.008);
  }
  c.restore();
  c.globalAlpha = 1;
  if (!disc) return;
  const dy = y0 + h;
  c.fillStyle = across(c, x, t * 3, s);
  c.fillRect(x - t * 0.8, -dy - h * 0.03, t * 1.6, h * 0.04);
  c.beginPath();
  c.ellipse(x, -dy - h * 0.055, t * 1.42, h * 0.036, 0, 0, 7);
  c.fill();
  c.strokeStyle = s[3];
  c.globalAlpha = 0.4;
  c.lineWidth = 0.35;
  for (let i = -4; i <= 4; i++) {
    c.beginPath();
    c.moveTo(x + i * t * 0.3, -dy - h * 0.085);
    c.lineTo(x + i * t * 0.32, -dy - h * 0.025);
    c.stroke();
  }
  c.globalAlpha = 1;
  finial(c, x, dy + h * 0.085, h * 0.13);
}

/** Sloping roof: wide eaves below, narrower on top, with tile lines. */
function roof(c: Ctx, x: number, y0: number, wide: number, narrow: number, h: number, s: Stone, sag = 0.18): void {
  const shape = () => {
    c.beginPath();
    c.moveTo(x - wide / 2, -y0);
    c.quadraticCurveTo(x - (wide + narrow) / 4 + (wide - narrow) * sag * 0.5, -y0 - h * 0.42, x - narrow / 2, -y0 - h);
    c.lineTo(x + narrow / 2, -y0 - h);
    c.quadraticCurveTo(x + (wide + narrow) / 4 - (wide - narrow) * sag * 0.5, -y0 - h * 0.42, x + wide / 2, -y0);
    c.closePath();
  };
  shape();
  c.fillStyle = across(c, x, wide, s);
  c.fill();
  c.save();
  shape();
  c.clip();
  c.strokeStyle = s[3];
  c.lineWidth = 0.35;
  c.globalAlpha = 0.4;
  const n = Math.max(6, Math.round(wide / 3.4));
  for (let i = 0; i <= n; i++) {
    const k = -0.5 + i / n;
    c.beginPath();
    c.moveTo(x + k * wide, -y0);
    c.lineTo(x + k * narrow, -y0 - h);
    c.stroke();
  }
  c.restore();
  c.globalAlpha = 1;
  c.fillStyle = s[3];
  c.fillRect(x - wide / 2, -y0 - 0.2, wide, 1);
}

function windows(c: Ctx, x0: number, x1: number, y: number, n: number, w: number, h: number, frame: string): void {
  for (let i = 0; i < n; i++) {
    const x = x0 + ((x1 - x0) * (i + 0.5)) / n;
    c.fillStyle = frame;
    c.fillRect(x - w * 0.72, -y - h - 0.8, w * 1.44, 1);
    c.fillStyle = '#2b1712';
    c.fillRect(x - w / 2, -y - h, w, h);
    c.fillStyle = '#ffbf57';
    c.globalAlpha = i % 3 === 1 ? 0.85 : 0.25;
    c.fillRect(x - w / 2 + 0.25, -y - h + 0.3, w - 0.5, h - 0.5);
    c.globalAlpha = 1;
  }
}

function boulder(c: Ctx, x: number, w: number, h: number, s: Stone): void {
  c.fillStyle = across(c, x, w, s);
  c.beginPath();
  c.moveTo(x - w / 2, 1);
  c.bezierCurveTo(x - w * 0.55, -h * 0.7, x - w * 0.28, -h * 1.04, x, -h);
  c.bezierCurveTo(x + w * 0.3, -h * 0.98, x + w * 0.52, -h * 0.55, x + w / 2, 1);
  c.fill();
}

const DRAW: Record<LandmarkId, (c: Ctx) => void> = {
  // Assam: beehive dome over the shrine, small domed spires, long hall with a curved roof
  kamakhya: (c) => {
    wall(c, 26, 62, 0, 17, PINK);
    c.fillStyle = across(c, 28, 66, PINK);
    c.beginPath();
    c.moveTo(-6, -17);
    c.quadraticCurveTo(26, -40, 60, -17);
    c.fill();
    arcade(c, 28, 52, 0, 11, 6, PINK);
    wall(c, -24, 46, 0, 24, PINK);
    for (const [x, w, h] of [[-42, 11, 18], [-4, 12, 20]] as const) dome(c, x, 24, w, h, PINK, 6);
    dome(c, -23, 24, 38, 50, SAND, 16, false);
    for (let i = 1; i < 9; i++) {
      c.fillStyle = SAND[3];
      c.globalAlpha = 0.28;
      c.fillRect(-23 - 21 * Math.sqrt(1 - (i / 9.4) ** 2.2), -24 - i * 5.1, 42 * Math.sqrt(1 - (i / 9.4) ** 2.2), 0.7);
    }
    c.globalAlpha = 1;
    finial(c, -23, 73, 21);
    opening(c, -23, 0, 9, 16, true, PINK);
  },
  // West Bengal: nine-spired temple in the navaratna style
  navaratna: (c) => {
    wall(c, 0, 82, 0, 5, RED);
    wall(c, 0, 70, 5, 29, CREAM);
    c.fillStyle = CREAM[1];
    c.beginPath();
    c.moveTo(-37, -33);
    c.quadraticCurveTo(0, -43, 37, -33);
    c.lineTo(37, -30);
    c.quadraticCurveTo(0, -39, -37, -30);
    c.fill();
    c.strokeStyle = RED[1];
    c.lineWidth = 0.9;
    c.stroke();
    arcade(c, 0, 58, 5, 19, 5, CREAM, 2);
    for (const x of [-30, 30]) spire(c, x, 34, 10, 21);
    wall(c, 0, 46, 38, 15, CREAM);
    c.fillStyle = CREAM[1];
    c.beginPath();
    c.moveTo(-25, -52);
    c.quadraticCurveTo(0, -60, 25, -52);
    c.lineTo(25, -49.5);
    c.quadraticCurveTo(0, -57, -25, -49.5);
    c.fill();
    c.stroke();
    arcade(c, 0, 36, 38, 10, 5, CREAM);
    for (const x of [-19, 19]) spire(c, x, 53, 9.5, 21);
    for (const x of [-10, 10]) spire(c, x, 54, 7, 15);
    spire(c, 0, 56, 17, 40);
  },
  // Tripura: red temple with the Bengali hut roof and a rounded crown
  matabari: (c) => {
    wall(c, 0, 62, 0, 6, CREAM);
    wall(c, 0, 54, 6, 31, RED);
    opening(c, 0, 6, 11, 19, true, RED);
    for (const x of [-18, 18]) opening(c, x, 6, 7, 15, false, RED);
    c.fillStyle = across(c, 0, 66, RED);
    c.beginPath();
    c.moveTo(-34, -30);
    c.bezierCurveTo(-24, -42, -16, -50, -11, -57);
    c.lineTo(11, -57);
    c.bezierCurveTo(16, -50, 24, -42, 34, -30);
    c.quadraticCurveTo(0, -38, -34, -30);
    c.fill();
    c.strokeStyle = CREAM[0];
    c.lineWidth = 0.8;
    c.globalAlpha = 0.8;
    c.beginPath();
    c.moveTo(-34, -30);
    c.quadraticCurveTo(0, -38, 34, -30);
    c.stroke();
    c.globalAlpha = 1;
    wall(c, 0, 24, 56, 5, RED, 0);
    dome(c, 0, 61, 25, 21, RED, 9, false);
    finial(c, 0, 81, 14);
    flag(c, 0, 92, 8);
  },
  // Himachal: wooden temple with three square roofs and a cone on top
  pagoda: (c) => {
    wall(c, 0, 66, 0, 5, GREY);
    wall(c, 0, 48, 5, 16, WOOD, 4);
    opening(c, 0, 5, 9, 14, true, WOOD);
    windows(c, -21, -8, 9, 2, 3.4, 7, WOOD[0]);
    windows(c, 8, 21, 9, 2, 3.4, 7, WOOD[0]);
    roof(c, 0, 20, 92, 42, 17, SLATE);
    wall(c, 0, 36, 36, 6, WOOD, 1);
    roof(c, 0, 41, 68, 28, 15, SLATE);
    wall(c, 0, 23, 55, 5, WOOD, 1);
    roof(c, 0, 59, 44, 15, 12, SLATE);
    wall(c, 0, 11, 70, 4, WOOD, 0);
    roof(c, 0, 73, 26, 1.4, 17, SLATE, 0.05);
    finial(c, 0, 89, 11);
  },
  // Jammu and Kashmir: old stone temple on a high plinth with a flight of steps
  shankaracharya: (c) => {
    boulder(c, -40, 44, 12, GREY);
    boulder(c, 42, 40, 10, GREY);
    wall(c, 0, 76, 0, 32, CREAM, 5);
    for (let i = 0; i < 9; i++) {
      c.fillStyle = i % 2 ? CREAM[1] : CREAM[0];
      c.fillRect(-8 - (9 - i) * 0.8, -(i + 1) * 3.5, 16 + (9 - i) * 1.6, 3.5);
      c.fillStyle = CREAM[3];
      c.globalAlpha = 0.35;
      c.fillRect(-8 - (9 - i) * 0.8, -(i + 1) * 3.5 + 3, 16 + (9 - i) * 1.6, 0.5);
      c.globalAlpha = 1;
    }
    wall(c, 0, 50, 32, 20, SAND, 4);
    wall(c, 0, 40, 32, 24, SAND, 4);
    opening(c, 0, 32, 9, 17, true, SAND);
    tower(c, 0, 55, 44, 31, SAND, { belly: 1.05, top: 0.3, rings: 9, disc: false });
    finial(c, 0, 85, 13);
    flag(c, 17, 52, 15, '#f08a1c');
  },
  // Ladakh, Sikkim, Arunachal: monastery rising in steps on its hill
  gompa: (c) => {
    boulder(c, 0, 126, 36, GREY);
    boulder(c, -36, 56, 22, GREY);
    const block = (x: number, y: number, w: number, h: number, n: number, s: Stone = WHITE) => {
      wall(c, x, w, y, h, s, 0);
      c.fillStyle = '#7d2418';
      c.fillRect(x - w / 2 - 0.6, -y - h - 0.4, w + 1.2, 2.2);
      windows(c, x - w / 2 + 1, x + w / 2 - 1, y + h * 0.26, n, 2.1, 3.6, '#6e2417');
    };
    block(-38, 8, 28, 13, 5);
    block(40, 8, 26, 12, 5);
    block(-10, 10, 38, 15, 7);
    block(22, 13, 28, 14, 5);
    block(-26, 25, 24, 14, 4);
    block(14, 28, 32, 15, 6);
    block(-6, 38, 30, 15, 5);
    block(4, 52, 34, 14, 6, RED);
    roof(c, 4, 68, 42, 26, 6, GOLD);
    wall(c, 4, 20, 73, 6, RED, 0);
    roof(c, 4, 79, 30, 8, 8, GOLD);
    finial(c, 4, 86, 13);
    // prayer flags
    const tints = ['#2f6fd0', '#f4f4f4', '#d0382c', '#2f9a55', '#f2c230'];
    for (const side of [-1, 1]) for (let i = 1; i < 11; i++) {
      const k = i / 11;
      const x = 4 + side * (10 + k * 46);
      const y = 84 - k * 66 - Math.sin(k * Math.PI) * 9;
      c.fillStyle = tints[i % 5];
      c.fillRect(x, -y, 3, 2.6);
    }
  },
  // Madhya Pradesh: clustered rose tower, pillared hall in front
  mahakal: (c) => {
    wall(c, 0, 82, 0, 7, WHITE);
    for (const x of [-24, 24]) tower(c, x, 20, 17, 26, PINK, { rings: 8 });
    tower(c, 0, 20, 45, 58, PINK, { rings: 17, belly: 0.9, top: 0.26 });
    for (const x of [-12.5, 12.5]) tower(c, x, 24, 13, 26, PINK, { rings: 8 });
    wall(c, 0, 70, 7, 17, WHITE);
    arcade(c, 0, 62, 7, 12.5, 7, WHITE, 3);
    roof(c, 0, 24, 78, 62, 4, WHITE);
    flag(c, 0, 90, 10, '#e0541c');
  },
  // Chhattisgarh: weathered stone tower of the 11th century kind
  bhoramdeo: (c) => {
    wall(c, 0, 88, 0, 6, GREY);
    wall(c, 0, 66, 6, 22, GREY, 5);
    tower(c, 0, 27, 44, 48, GREY, { rings: 18, belly: 1.06, top: 0.44 });
    for (const x of [-19, 19]) tower(c, x, 27, 12, 21, GREY, { rings: 7 });
    roof(c, 0, 27, 40, 22, 10, GREY);
    arcade(c, 0, 26, 6, 17, 3, SAND, 1);
    for (const x of [-25, 25]) opening(c, x, 9, 7, 14, false, GREY);
  },
  // Jharkhand: tall plain white pyramid tower, five-pronged top
  baidyanath: (c) => {
    wall(c, 0, 90, 0, 9, WHITE);
    for (const x of [-35, 35]) tower(c, x, 9, 19, 26, WHITE, { rings: 6, belly: 0.9, top: 0.2, disc: false });
    for (const x of [-35, 35]) finial(c, x, 34, 7);
    wall(c, 0, 43, 9, 18, WHITE);
    tower(c, 0, 27, 43, 50, WHITE, { rings: 11, belly: 0.95, top: 0.22, disc: false });
    opening(c, 0, 9, 10, 15, true, WHITE);
    finial(c, 0, 76, 14);
    c.strokeStyle = '#d99a22';
    c.lineWidth = 0.8;
    for (const a of [-3.6, -1.8, 0, 1.8, 3.6]) {
      c.beginPath();
      c.moveTo(0, -89);
      c.quadraticCurveTo(a, -90.5, a, -96 + Math.abs(a) * 0.5);
      c.stroke();
    }
    c.strokeStyle = '#d3352b';
    c.lineWidth = 0.6;
    c.beginPath();
    c.moveTo(0, -88);
    c.quadraticCurveTo(-24, -58, -35, -41);
    c.moveTo(0, -88);
    c.quadraticCurveTo(24, -58, 35, -41);
    c.stroke();
  },
  // Delhi: wide carved temple with nine domes
  akshardham: (c) => {
    wall(c, 0, 128, 0, 8, PINK, 1);
    wall(c, 0, 114, 8, 25, SAND, 4);
    arcade(c, 0, 106, 8, 18, 13, SAND, 6);
    for (const x of [-49, 49]) dome(c, x, 33, 21, 14, SAND, 9);
    wall(c, 0, 72, 33, 10, SAND, 2);
    for (const x of [-28, 28]) dome(c, x, 43, 24, 17, SAND, 9);
    wall(c, 0, 40, 43, 11, SAND, 2);
    arcade(c, 0, 34, 43, 8, 5, SAND);
    dome(c, 0, 54, 38, 25, SAND, 11, false);
    finial(c, 0, 78, 14);
    flag(c, 0, 88, 9);
  },
  // Haryana: chhatris and steps on the holy tank of Kurukshetra
  sarovar: (c) => {
    wall(c, 0, 132, 0, 6, SAND, 1);
    wall(c, 0, 118, 6, 5, SAND, 0);
    const chhatri = (x: number, w: number, h: number) => {
      wall(c, x, w, 11, 3, SAND, 0);
      for (const k of [-0.42, -0.14, 0.14, 0.42]) wall(c, x + w * k, w * 0.09, 14, h * 0.42, SAND, 0);
      wall(c, x, w * 1.12, 14 + h * 0.42, 2.4, SAND, 0);
      dome(c, x, 16.4 + h * 0.42, w * 0.86, h * 0.34, WHITE, 8);
    };
    chhatri(-50, 20, 36);
    chhatri(50, 20, 36);
    chhatri(-26, 16, 30);
    chhatri(26, 16, 30);
    wall(c, 0, 32, 11, 24, WHITE, 2);
    opening(c, 0, 11, 11, 18, true, WHITE);
    tower(c, 0, 35, 28, 42, WHITE, { rings: 12 });
  },
  // Goa: white temple with a round dome and the tall lamp tower
  mangueshi: (c) => {
    wall(c, 6, 92, 0, 6, RED, 1);
    wall(c, 8, 80, 6, 22, CREAM, 2);
    arcade(c, 8, 72, 6, 15, 7, WHITE, 3);
    roof(c, 8, 28, 88, 62, 9, TILE);
    wall(c, 14, 36, 36, 12, CREAM, 1);
    arcade(c, 14, 31, 37, 8.5, 5, WHITE);
    dome(c, 14, 48, 34, 21, CREAM, 9, false);
    wall(c, 14, 9, 68, 6, WHITE, 1);
    dome(c, 14, 74, 9, 7, CREAM, 5);
    wall(c, -50, 20, 0, 6, WHITE, 0);
    for (let i = 0; i < 7; i++) {
      const w = 15 - i * 1.15;
      wall(c, -50, w, 6 + i * 9, 8, WHITE, 0);
      opening(c, -50, 6.8 + i * 9, w * 0.32, 5, true, WHITE);
      c.fillStyle = CREAM[1];
      c.fillRect(-50 - w * 0.6, -14.4 - i * 9, w * 1.2, 1.3);
    }
    dome(c, -50, 69, 8, 7, CREAM, 5);
  },
  // Kerala: broad carved gateway and tiled roofs
  padmanabha: (c) => {
    wall(c, 0, 112, 0, 13, WHITE, 1);
    roof(c, -38, 13, 46, 24, 11, TILE);
    roof(c, 38, 13, 46, 24, 11, TILE);
    for (let i = 0; i < 6; i++) {
      const w = 68 - i * 4.6;
      wall(c, 0, w, 13 + i * 9.4, 9.4, CREAM, 1);
      for (let k = 0; k < 9; k++) {
        const x = -w / 2 + (w * (k + 0.5)) / 9;
        c.fillStyle = k === 4 ? '#4a2614' : CREAM[2];
        c.globalAlpha = k === 4 ? 0.95 : 0.55;
        c.fillRect(x - w * 0.028, -13 - i * 9.4 - 7.2, w * 0.056, 5.6);
        c.globalAlpha = 1;
        dome(c, x, 13 + i * 9.4 + 7, w * 0.07, 2.4, CREAM, 2, false);
      }
    }
    opening(c, 0, 0, 17, 26, true, WOOD);
    wall(c, 0, 46, 69, 5, CREAM, 1);
    for (let i = 0; i < 7; i++) finial(c, -18 + i * 6, 74, 9);
  },
  // Telangana: marble tower with a stepped hall
  marble: (c) => {
    wall(c, 0, 104, 0, 9, WHITE, 1);
    wall(c, -8, 84, 9, 7, WHITE, 0);
    arcade(c, -8, 80, 9, 5, 14, WHITE);
    wall(c, 18, 38, 16, 17, WHITE, 3);
    tower(c, 18, 33, 38, 49, WHITE, { rings: 15, belly: 1.08, top: 0.4 });
    for (const x of [4, 32]) tower(c, x, 33, 10, 20, WHITE, { rings: 7 });
    wall(c, -22, 46, 16, 14, WHITE, 1);
    arcade(c, -22, 42, 16, 11, 5, WHITE, 2);
    roof(c, -22, 30, 52, 12, 17, WHITE);
    finial(c, -22, 46, 9);
  },
  // Manipur: white hall with two golden domes
  govindajee: (c) => {
    wall(c, 0, 116, 0, 5, WHITE, 0);
    wall(c, 0, 104, 5, 32, WHITE, 1);
    for (const x of [-33, 0, 33]) {
      opening(c, x, 5, 21, 23, x === 0, WHITE);
      for (const k of [-13.5, 13.5]) wall(c, x + k, 3.4, 5, 28, WHITE, 0);
    }
    for (let i = 0; i < 24; i++) wall(c, -50 + i * 4.35, 1.5, 37, 4, WHITE, 0);
    wall(c, 0, 106, 41, 1.6, WHITE, 0);
    for (const x of [-51, -17, 17, 51]) dome(c, x, 42, 7, 5, WHITE, 4);
    wall(c, 0, 72, 42, 7, WHITE, 1);
    for (const x of [-18, 18]) {
      wall(c, x, 31, 49, 3, GOLD, 0);
      dome(c, x, 52, 31, 20, GOLD, 11, false);
      finial(c, x, 71, 13);
    }
  },
  // Nagaland: the mushroom-shaped carved pillars of the old Kachari capital
  kachari: (c) => {
    const pillar = (x: number, w: number, h: number) => {
      wall(c, x, w * 1.25, 0, 4, SAND, 0);
      c.fillStyle = across(c, x, w, SAND);
      c.beginPath();
      c.moveTo(x - w * 0.5, -4);
      c.quadraticCurveTo(x - w * 0.3, -h * 0.4, x - w * 0.42, -h * 0.66);
      c.lineTo(x + w * 0.42, -h * 0.66);
      c.quadraticCurveTo(x + w * 0.3, -h * 0.4, x + w * 0.5, -4);
      c.fill();
      for (const k of [0.2, 0.34, 0.48, 0.62]) {
        c.fillStyle = SAND[3];
        c.globalAlpha = 0.4;
        c.fillRect(x - w * 0.42, -h * k, w * 0.84, 0.8);
        c.globalAlpha = 1;
      }
      dome(c, x, h * 0.66, w * 1.35, h * 0.3, SAND, 9, false);
      c.fillStyle = SAND[2];
      c.fillRect(x - w * 0.67, -h * 0.68, w * 1.34, 1.5);
    };
    pillar(-46, 15, 46);
    pillar(46, 15, 50);
    pillar(-24, 18, 62);
    pillar(25, 19, 68);
    pillar(0, 23, 92);
  },
  // Puducherry: the golden sphere among its petals
  matrimandir: (c) => {
    c.fillStyle = across(c, 0, 84, GOLD);
    c.beginPath();
    c.ellipse(0, -47, 41, 36, 0, 0, 7);
    c.fill();
    c.save();
    c.beginPath();
    c.ellipse(0, -47, 41, 36, 0, 0, 7);
    c.clip();
    for (let j = -8; j <= 8; j++) for (let i = -9; i <= 9; i++) {
      const la = (j / 9) * 1.45;
      const lo = ((i + (j % 2 ? 0.5 : 0)) / 9) * 1.5;
      const x = 41 * Math.cos(la) * Math.sin(lo);
      const y = -47 - 36 * Math.sin(la);
      const r = 2.3 * Math.max(0.25, Math.cos(lo) * Math.cos(la) ** 0.4);
      const g = c.createLinearGradient(x - r, y - 2, x + r, y + 2);
      g.addColorStop(0, '#fff8c9');
      g.addColorStop(1, '#a4660e');
      c.fillStyle = g;
      c.beginPath();
      c.ellipse(x, y, r, 2.1, 0, 0, 7);
      c.fill();
    }
    c.restore();
    for (const [x, w, h] of [[-46, 40, 14], [46, 40, 14], [-20, 34, 18], [22, 34, 18], [0, 22, 11]] as const) boulder(c, x, w, h, TILE);
  },
  // Andaman, Dadra and Nagar Haveli and Daman and Diu: small shrine on the shore
  shore: (c) => {
    boulder(c, -40, 40, 11, GREY);
    boulder(c, 40, 46, 9, GREY);
    wall(c, 0, 60, 0, 9, WHITE, 1);
    wall(c, 0, 42, 9, 20, CREAM, 2);
    opening(c, 0, 9, 11, 17, true, CREAM);
    for (const x of [-14.5, 14.5]) wall(c, x, 4, 9, 18, WHITE, 0);
    roof(c, 0, 29, 54, 40, 5, TILE);
    for (let i = 0; i < 4; i++) {
      const w = 34 - i * 6;
      wall(c, 0, w, 34 + i * 9, 9, CREAM, 1);
      for (let k = 0; k < 5; k++) dome(c, -w / 2 + (w * (k + 0.5)) / 5, 34 + i * 9 + 6.5, w * 0.12, 3, CREAM, 2, false);
    }
    dome(c, 0, 70, 15, 11, CREAM, 7, false);
    finial(c, 0, 80, 12);
    flag(c, 0, 90, 9, '#f08a1c');
  },
  // Lakshadweep: the lighthouse of Minicoy on its coral shore
  lighthouse: (c) => {
    boulder(c, 0, 116, 8, CREAM);
    wall(c, 24, 30, 5, 13, WHITE, 0);
    roof(c, 24, 18, 36, 18, 8, TILE);
    windows(c, 12, 36, 8, 3, 4, 6, WOOD[2]);
    c.fillStyle = across(c, 0, 18, WHITE);
    c.beginPath();
    c.moveTo(-9, -5);
    c.lineTo(-5.6, -78);
    c.lineTo(5.6, -78);
    c.lineTo(9, -5);
    c.fill();
    windows(c, -2, 2, 24, 1, 2.6, 5, WHITE[2]);
    windows(c, -2, 2, 44, 1, 2.4, 5, WHITE[2]);
    windows(c, -2, 2, 62, 1, 2.2, 4.4, WHITE[2]);
    wall(c, 0, 16, 78, 2, SLATE, 0);
    wall(c, 0, 8, 80, 8, GOLD, 0);
    dome(c, 0, 88, 10, 5, RED, 5, false);
    finial(c, 0, 92, 6);
  },
};

function spire(c: Ctx, x: number, y0: number, w: number, h: number): void {
  wall(c, x, w, y0, h * 0.4, CREAM, 1);
  opening(c, x, y0 + h * 0.04, w * 0.42, h * 0.28, false, CREAM);
  dome(c, x, y0 + h * 0.4, w * 1.12, h * 0.4, WOOD, 7, false);
  finial(c, x, y0 + h * 0.79, h * 0.24, RED);
}

/** Width of each drawing at its foot, in the same units. */
export const LANDMARK_BASE: Record<LandmarkId, number> = {
  kamakhya: 118, navaratna: 82, matabari: 64, pagoda: 68, shankaracharya: 122, gompa: 126, mahakal: 82, bhoramdeo: 88, baidyanath: 90,
  akshardham: 128, sarovar: 132, mangueshi: 114, padmanabha: 112, marble: 104, govindajee: 116, kachari: 114, matrimandir: 130, shore: 104, lighthouse: 116,
};

/** Draws one landmark with its base centre at (x, y), `height` px tall. */
export function drawLandmark(c: Ctx, id: LandmarkId, x: number, y: number, height: number): void {
  c.save();
  c.translate(x, y);
  c.scale(height / 100, height / 100);
  c.lineJoin = 'round';
  DRAW[id](c);
  c.restore();
}

export const LANDMARK_IDS = Object.keys(DRAW) as LandmarkId[];
