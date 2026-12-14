// ============================================================================
//  STARFIELD — small drifting stars and an occasional shooting star (meteor)
//  Pure maths and drawing for common/StarfieldCanvas.tsx (owner, 14 Dec 2026:
//  "3D watch ke charo taraf chote chote star, meteroids live jese chalenge").
//  Decoration only: nothing here is astronomy and nothing is read by the Panchang maths.
// ============================================================================

export interface FieldStar {
  /** Position as a share of the canvas (0–1), so a resize keeps the picture. */
  x: number;
  y: number;
  /** Radius in CSS px. */
  r: number;
  /** Brightness 0–1 before the twinkle. */
  base: number;
  /** Twinkle speed (radians per second) and phase. */
  speed: number;
  phase: number;
  /** Slow drift in canvas shares per second (sideways and a touch upward). */
  vx: number;
  vy: number;
  /** A few larger stars get four soft rays. */
  sparkle: boolean;
  /**
   * Stars that circle the watch: angle (radians), distance as a multiple of the dial radius
   * and angular speed (radians per second). When set, x / y are worked out from the focus.
   */
  orbit?: { a: number; d: number; w: number };
}

/** Centre and radius (CSS px) of the thing the orbiting stars circle (the watch dial). */
export interface StarFocus {
  x: number;
  y: number;
  r: number;
}

export interface Meteor {
  x: number;
  y: number;
  /** Direction (unit vector) and speed in CSS px per second. */
  dx: number;
  dy: number;
  speed: number;
  /** Tail length in CSS px. */
  tail: number;
  /** Seconds since it appeared, and how long it lives. */
  age: number;
  life: number;
}

/** Small deterministic random source, so the same card always gets the same sky. */
export function seededRandom(seed: number): () => number {
  let s = (Math.floor(Math.abs(seed)) % 2147483646) + 1;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/** Number of stars for a canvas of this size: about one per 2,600 px², 14 to 70. */
export function starCountFor(width: number, height: number): number {
  const area = Math.max(0, width) * Math.max(0, height);
  return Math.max(14, Math.min(70, Math.round(area / 2600)));
}

export function createStars(seed: number, count: number): FieldStar[] {
  const rnd = seededRandom(seed);
  const stars: FieldStar[] = [];
  for (let i = 0; i < count; i++) {
    const sparkle = i % 11 === 0;
    stars.push({
      x: rnd(),
      y: rnd(),
      r: sparkle ? 1.5 + rnd() * 0.7 : 0.45 + rnd() * 0.95,
      base: 0.35 + rnd() * 0.55,
      speed: 0.6 + rnd() * 1.8,
      phase: rnd() * Math.PI * 2,
      vx: (rnd() - 0.5) * 0.008,
      vy: -(0.002 + rnd() * 0.006),
      sparkle,
    });
  }
  return stars;
}

/**
 * Stars in a loose ring around the watch, 1.05 to 1.6 dial radii out, all turning slowly the
 * same way (one turn in about 2–4 minutes) so the sky seems to move round the dial.
 */
export function createOrbitStars(seed: number, count: number): FieldStar[] {
  const rnd = seededRandom(seed * 7 + 3);
  const stars: FieldStar[] = [];
  for (let i = 0; i < count; i++) {
    const sparkle = i % 6 === 0;
    stars.push({
      x: 0,
      y: 0,
      r: sparkle ? 1.4 + rnd() * 0.7 : 0.5 + rnd() * 1.0,
      base: 0.45 + rnd() * 0.5,
      speed: 0.8 + rnd() * 2,
      phase: rnd() * Math.PI * 2,
      vx: 0,
      vy: 0,
      sparkle,
      orbit: { a: rnd() * Math.PI * 2, d: 1.05 + Math.pow(rnd(), 1.4) * 0.55, w: 0.025 + rnd() * 0.025 },
    });
  }
  return stars;
}

/** Where a star sits now, in CSS px. */
export function starPosition(star: FieldStar, width: number, height: number, focus?: StarFocus | null): { x: number; y: number } {
  if (star.orbit && focus) {
    const d = star.orbit.d * focus.r;
    return { x: focus.x + Math.cos(star.orbit.a) * d, y: focus.y + Math.sin(star.orbit.a) * d };
  }
  return { x: star.x * width, y: star.y * height };
}

/** Move every star by `dt` seconds; a star that leaves one edge comes back at the other. */
export function driftStars(stars: FieldStar[], dt: number): void {
  for (const s of stars) {
    if (s.orbit) {
      s.orbit.a = (s.orbit.a + s.orbit.w * dt) % (Math.PI * 2);
      continue;
    }
    s.x = wrap01(s.x + s.vx * dt);
    s.y = wrap01(s.y + s.vy * dt);
  }
}

function wrap01(v: number): number {
  return v - Math.floor(v);
}

/** Brightness of a star at time `t` seconds (twinkle between 45% and 100% of its base). */
export function starAlpha(star: FieldStar, t: number): number {
  return star.base * (0.725 + 0.275 * Math.sin(star.phase + star.speed * t));
}

/** Seconds until the next shooting star: 3.5 to 8 s. */
export function nextMeteorDelay(rnd: () => number): number {
  return 3.5 + rnd() * 4.5;
}

/**
 * A new shooting star that starts near the top and crosses the card at a slant. With a focus
 * (the watch dial) it falls beside the dial, steeply and outward, so the dial never hides it.
 */
export function spawnMeteor(rnd: () => number, width: number, height: number, focus?: StarFocus | null): Meteor {
  if (focus && focus.r > 0) {
    const left = rnd() < 0.5;
    const room = left ? focus.x - focus.r : width - (focus.x + focus.r);
    if (room > 24) {
      const angle = 0.95 + rnd() * 0.3; // 54°–72° below the horizontal
      const edge = Math.max(8, room * 0.35);
      return {
        x: left ? focus.x - focus.r * 0.8 - rnd() * edge : focus.x + focus.r * 0.8 + rnd() * edge,
        y: Math.max(0, focus.y - focus.r * (1.05 + rnd() * 0.15)),
        dx: (left ? -1 : 1) * Math.cos(angle),
        dy: Math.sin(angle),
        speed: 150 + rnd() * 90,
        tail: 40 + rnd() * 40,
        age: 0,
        life: 1.0 + rnd() * 0.5,
      };
    }
  }
  const fromLeft = rnd() < 0.5;
  const angle = (fromLeft ? 1 : -1) * (0.45 + rnd() * 0.35); // 26°–46° below the horizontal
  const dx = fromLeft ? Math.cos(Math.abs(angle)) : -Math.cos(Math.abs(angle));
  const dy = Math.sin(Math.abs(angle));
  return {
    x: fromLeft ? width * (0.05 + rnd() * 0.45) : width * (0.5 + rnd() * 0.45),
    y: height * (rnd() * 0.3),
    dx,
    dy,
    speed: 260 + rnd() * 220,
    tail: 50 + rnd() * 60,
    age: 0,
    life: 0.8 + rnd() * 0.6,
  };
}

/** Advance a meteor; returns false once it has faded out. */
export function stepMeteor(m: Meteor, dt: number): boolean {
  m.age += dt;
  m.x += m.dx * m.speed * dt;
  m.y += m.dy * m.speed * dt;
  return m.age < m.life;
}

/** 0 → 1 → 0 over the meteor's life (quick fade in, slower fade out). */
export function meteorAlpha(m: Meteor): number {
  const p = m.age / m.life;
  if (p <= 0 || p >= 1) return 0;
  return p < 0.15 ? p / 0.15 : (1 - p) / 0.85;
}

/** Draw one frame. `rgb` is "r g b" (the --dj-star value). */
export function drawStarfield(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  stars: FieldStar[],
  meteors: Meteor[],
  t: number,
  rgb: string,
  strength = 1,
  focus: StarFocus | null = null
): void {
  const [r, g, b] = rgb.trim().split(/[\s,]+/).map(Number);
  const col = (a: number) => `rgba(${r},${g},${b},${Math.max(0, Math.min(1, a * strength)).toFixed(3)})`;
  ctx.clearRect(0, 0, width, height);

  for (const s of stars) {
    if (s.orbit && !focus) continue;
    const a = starAlpha(s, t);
    const { x, y } = starPosition(s, width, height, focus);
    ctx.fillStyle = col(a);
    ctx.beginPath();
    ctx.arc(x, y, s.r, 0, Math.PI * 2);
    ctx.fill();
    if (s.sparkle) {
      const ray = s.r * 3.4;
      ctx.strokeStyle = col(a * 0.55);
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(x - ray, y);
      ctx.lineTo(x + ray, y);
      ctx.moveTo(x, y - ray);
      ctx.lineTo(x, y + ray);
      ctx.stroke();
    }
  }

  for (const m of meteors) {
    const a = meteorAlpha(m);
    if (a <= 0) continue;
    const tx = m.x - m.dx * m.tail;
    const ty = m.y - m.dy * m.tail;
    const grad = ctx.createLinearGradient(m.x, m.y, tx, ty);
    grad.addColorStop(0, col(a));
    grad.addColorStop(1, col(0));
    ctx.strokeStyle = grad;
    ctx.lineWidth = 1.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(m.x, m.y);
    ctx.lineTo(tx, ty);
    ctx.stroke();
    ctx.fillStyle = col(a);
    ctx.beginPath();
    ctx.arc(m.x, m.y, 1.3, 0, Math.PI * 2);
    ctx.fill();
  }
}
