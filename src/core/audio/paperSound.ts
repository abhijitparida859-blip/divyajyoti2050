// ============================================================================
//  PAPER SOUND — a page of a book being turned, made on the phone (no recording).
//  Real paper is not an even hiss. It is thousands of tiny touches of sheet on sheet,
//  little slips, and snaps where the bending sheet gives way; then the sheet lands on
//  the pages below. Each of these is made here for as long as the page on the screen
//  moves, so the landing is heard when the page is seen to land.
//  Three papers (owner's choice, 23 Dec 2026: the old book is the usual one).
//  Pure samples, no Web Audio: runs in tests. It is made in small slices
//  (`paperSteps`), so a slow phone never stops for it.
// ============================================================================
import { Biquad, ORIGINAL_SAMPLE_RATE } from './originalMusicSynth';
import { loudness, seeded, type KitSound } from './soundKit';

const SR = ORIGINAL_SAMPLE_RATE;

export type PaperId = 'pothi' | 'patla' | 'karara';
/** full = a whole turn; lift = the finger picks the page up; fall = the page let go in the middle. */
export type PaperPart = 'full' | 'lift' | 'fall';

interface Paper {
  /** Sheet on sheet: level, touches in a second, pitch (slow, fast), width, how unlike the touches are. */
  rub: number;
  touches: number;
  rubHz: readonly [number, number];
  rubQ: number;
  rubTail: number;
  air: number;
  /** Slips of a few milliseconds. */
  slip: number;
  slipRate: number;
  slipHz: readonly [number, number];
  slipSec: number;
  /** Snaps of the bending sheet; they come in little avalanches. */
  pops: number;
  popRate: number;
  popHz: readonly [number, number];
  popRing: number;
  popTail: number;
  popCluster: number;
  /** The sheet flapping in the air. */
  flap: number;
  flapHz: readonly [number, number];
  flutter: number;
  /** The edge is picked up. */
  pick: number;
  pickSec: number;
  /** The sheet lands. */
  land: number;
  landHz: number;
  landSec: number;
  after: number;
  /** When the page is quickest (0 to 1 of the turn), and for how long. */
  mid: number;
  wide: number;
  bright: number;
}

const PAPERS: Record<PaperId, Paper> = {
  // Old book: deep and dry, thick pages; lands with a soft thud.
  pothi: {
    rub: 0.3279, touches: 2631, rubHz: [739.1, 1586], rubQ: 0.7697, rubTail: 2.2, air: 0.04,
    slip: 1.218, slipRate: 73.31, slipHz: [1000, 2400], slipSec: 0.01,
    pops: 0.9543, popRate: 581.5, popHz: [800, 3300], popRing: 0.0009, popTail: 2.049, popCluster: 8.642,
    flap: 0.4, flapHz: [280, 1100], flutter: 0.08184, pick: 0.6, pickSec: 0.15,
    land: 1.3, landHz: 430, landSec: 0.034, after: 1.3, mid: 0.68, wide: 0.27, bright: 0.4,
  },
  // Thin soft page: a light rustle, no thud.
  patla: {
    rub: 0.2429, touches: 5524, rubHz: [1700, 2700], rubQ: 1, rubTail: 3.503, air: 0.32,
    slip: 0.6563, slipRate: 300, slipHz: [1700, 4300], slipSec: 0.006,
    pops: 0.4558, popRate: 265, popHz: [2639, 3649], popRing: 0.0005174, popTail: 2.3, popCluster: 9.598,
    flap: 0.42, flapHz: [520, 980], flutter: 0.4535, pick: 0.5, pickSec: 0.07,
    land: 0.14, landHz: 700, landSec: 0.018, after: 0.4889, mid: 0.55, wide: 0.2857, bright: 0.7,
  },
  // Stiff thick page: a clear snap at the edge, a light pat at the end.
  karara: {
    rub: 0.3397, touches: 3836, rubHz: [2082, 2321], rubQ: 0.6485, rubTail: 2.563, air: 0.2547,
    slip: 1.073, slipRate: 104.9, slipHz: [2137, 4899], slipSec: 0.006223,
    pops: 1.24, popRate: 528.4, popHz: [1677, 5345], popRing: 0.000951, popTail: 1.4, popCluster: 6.251,
    flap: 0.7576, flapHz: [507.4, 1713], flutter: 0.2266, pick: 0.85, pickSec: 0.085,
    land: 0.95, landHz: 800, landSec: 0.018, after: 0.9, mid: 0.68, wide: 0.25, bright: 0.65,
  },
};

const PART: Record<PaperPart, { patch: Partial<Paper>; db: number; tail: number }> = {
  full: { patch: {}, db: -25, tail: 0.3 },
  lift: { patch: { land: 0, after: 0, mid: 0.42, wide: 0.3, flap: 0.05 }, db: -31, tail: 0.05 },
  fall: { patch: { pick: 0, mid: 0.4, wide: 0.36 }, db: -26, tail: 0.3 },
};

/** Loudest a sample may be: a single snap must never prick the ear. */
export const PAPER_PEAK = 0.5;

/** Band-pass whose pitch moves while it runs (the sheet bends). */
class Sweep {
  private a = 0;
  private b = 0;
  private g = 0;
  private k = 1;
  private d = 1;
  constructor(hz: number, q: number) {
    this.set(hz, q);
  }
  set(hz: number, q: number) {
    this.g = Math.tan((Math.PI * Math.min(hz, SR * 0.44)) / SR);
    this.k = 1 / q;
    this.d = 1 / (1 + this.g * (this.g + this.k));
  }
  run(x: number): number {
    const v1 = (this.a + this.g * (x - this.b)) * this.d;
    const v2 = this.b + this.g * v1;
    this.a = 2 * v1 - this.a;
    this.b = 2 * v2 - this.b;
    return this.k * v1;
  }
}

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const bell = (x: number, at: number, width: number) => Math.exp(-(((x - at) / width) ** 2));

/** First echoes of a small room: seconds, level, side. */
const ROOM: readonly [number, number, number][] = [
  [0.0041, 0.2, 0.7],
  [0.0073, 0.16, -0.6],
  [0.0117, 0.11, 0.3],
  [0.0179, 0.08, -0.4],
  [0.0263, 0.05, 0.5],
];
const SLICE = 1024;

/**
 * Makes one page in slices: every `next()` does a little of the work, the last one returns the sound.
 * `turnSec` is how long the page on the screen moves; it lands at the end of that time.
 */
export function* paperSteps(id: PaperId, variant: number, turnSec: number, part: PaperPart = 'full'): Generator<void, KitSound, void> {
  const { patch, db, tail } = PART[part];
  const p: Paper = { ...PAPERS[id], ...patch };
  // Same seed, same page: pothi0-2, patla0-2 and karara0-2 are the ones the owner listened to and chose from.
  const rnd = seeded(`${id}${part === 'full' ? '' : part}${variant}`);
  /** A little more or less each time: no two pages sound the same. */
  const vary = (by: number) => 1 + by * (rnd() * 2 - 1);
  /** Mostly small, now and then a strong one, as in real paper. */
  const heavy = (alpha: number, top: number) => Math.min(top, (1 - rnd() * 0.9999) ** (-1 / alpha));
  const turn = Math.max(0.12, turnSec);
  const n = Math.round((turn + tail) * SR);
  const mono = new Float32Array(n);
  const mid = p.mid * vary(0.08);
  const wide = p.wide * vary(0.12);
  const pickAt = 0.02 * vary(0.3) + p.pickSec / 2;
  const landAt = turn * 0.985;
  const settling = (t: number, sec: number) => (t > landAt ? Math.exp(-(t - landAt) / sec) : 0);

  // An uneven hand: the rub comes in little rushes.
  const rush = new Float32Array(Math.ceil(n / 64) + 2);
  let r1 = 0;
  let r2 = 0;
  for (let i = 0; i < rush.length; i++) {
    r1 += (rnd() * 2 - 1 - r1) * 0.22;
    r2 += (rnd() * 2 - 1 - r2) * 0.05;
    rush[i] = Math.exp(2.6 * r1 + 2.2 * r2);
  }

  const rubLow = new Sweep(p.rubHz[0], p.rubQ);
  const rubHigh = new Sweep(p.rubHz[0] * 2.3, p.rubQ * 1.1);
  const flap = new Sweep(p.flapHz[0], 1.1);
  const air = new Biquad('highpass', 5200, 0.6);
  const floor = new Biquad('highpass', 260, 0.7);
  const thud = new Biquad('lowpass', p.landHz, 0.8);
  const pat = new Biquad('bandpass', p.landHz * 2.4, 0.7);
  const f1 = 27 * vary(0.2);
  const f2 = 41 * vary(0.2);
  const ph = rnd() * 6;
  let flutter = 1;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const x = t / turn;
    const speed = bell(x, mid, wide) * smooth(1.06, 0.93, x);
    const pick = bell(t, pickAt, p.pickSec * 0.42);
    if (i % 32 === 0) {
      const bend = Math.sin(Math.PI * Math.min(1, x));
      const hz = p.rubHz[0] + (p.rubHz[1] - p.rubHz[0]) * Math.max(speed, pick * 0.8) * (0.5 + 0.5 * bend);
      rubLow.set(hz, p.rubQ);
      rubHigh.set(hz * 2.3, p.rubQ * 1.1);
      flap.set(p.flapHz[0] + (p.flapHz[1] - p.flapHz[0]) * bend, 1.1);
      flutter = 1 + p.flutter * (0.6 * Math.sin(2 * Math.PI * f1 * t + ph) + 0.4 * Math.sin(2 * Math.PI * f2 * t));
    }
    const u = i / 64;
    const j = u | 0;
    const level = (speed + p.pick * pick) * (rush[j] + (rush[j + 1] - rush[j]) * (u - j)) + 0.35 * p.after * settling(t, 0.045);
    const dens = (p.touches * (0.25 + 0.75 * Math.min(1, speed + pick))) / SR;
    const touch = rnd() < dens ? ((rnd() < 0.5 ? -0.5 : 0.5) * heavy(p.rubTail, 7)) / Math.sqrt(dens) : 0;
    let s = p.rub * level * (rubLow.run(touch) + 0.8 * p.bright * rubHigh.run(touch) + p.air * air.run(touch));
    s += p.flap * speed ** 1.5 * flutter * flap.run(rnd() * 2 - 1);
    if (p.land && t > landAt) {
      const q = t - landAt;
      const z = rnd() * 2 - 1;
      s += p.land * Math.min(1, q / 0.002) * (2.2 * Math.exp(-q / p.landSec) * thud.run(z) + 1.1 * Math.exp(-q / (p.landSec * 0.6)) * pat.run(z));
    }
    mono[i] = floor.run(s);
    if (i % SLICE === SLICE - 1) yield;
  }

  // Snaps: each is a burst of about a millisecond, never a note.
  const snap = (at: number, amp: number, hz: number) => {
    const s0 = Math.round(at * SR);
    const tau = p.popRing * vary(0.6) * Math.sqrt(2500 / hz) * SR;
    const len = Math.min(n - s0, Math.ceil(tau * 5) + 8);
    if (len < 4) return;
    const low = new Biquad('bandpass', hz, 0.75);
    const high = new Biquad('bandpass', Math.min(13000, hz * 2.6), 0.7);
    for (let i = 0; i < len; i++) {
      const z = (i === 0 ? 1.5 : rnd() * 2 - 1) * Math.exp(-i / tau);
      mono[s0 + i] += amp * (low.run(z) + 0.6 * p.bright * high.run(z));
    }
  };
  let count = 0;
  for (let t = 0; t < turn + 0.2; ) {
    t += -Math.log(1 - rnd()) / p.popRate;
    const x = t / turn;
    const act = bell(x, mid, wide * 1.15) * smooth(1.05, 0.95, x) + 0.9 * p.pick * bell(t, pickAt, p.pickSec * 0.5) + p.after * settling(t, 0.06);
    if (rnd() >= act) continue;
    const size = heavy(p.popTail, 9);
    const hz = p.popHz[0] * (p.popHz[1] / p.popHz[0]) ** rnd();
    const many = 1 + Math.floor(rnd() * p.popCluster * Math.sqrt(size));
    for (let m = 0, q = t; m < many; m++) {
      snap(q, 0.3 * p.pops * Math.min(1.2, 0.4 + act) * size * rnd() ** 0.8 * 0.86 ** m, hz * vary(0.35));
      q += 0.0008 + 0.01 * rnd() * rnd();
    }
    if (++count % 12 === 0) yield;
  }

  // Slips: the sheet drags over the next one for a few milliseconds.
  for (let t = 0; t < turn + 0.12; ) {
    t += -Math.log(1 - rnd()) / p.slipRate;
    const x = t / turn;
    const act = bell(x, mid, wide) * smooth(1.06, 0.95, x) + p.pick * bell(t, pickAt, p.pickSec * 0.45) + 0.5 * p.after * settling(t, 0.05);
    if (rnd() >= act) continue;
    const amp = 0.22 * p.slip * Math.min(1.2, act) * heavy(2.6, 4);
    const hz = p.slipHz[0] * (p.slipHz[1] / p.slipHz[0]) ** rnd() * (0.8 + 0.4 * Math.min(1, act));
    const sec = p.slipSec * vary(0.6);
    const s0 = Math.round(t * SR);
    const rise = Math.max(4, sec * 0.18 * SR);
    const len = Math.min(n - s0, Math.round(sec * 4 * SR));
    if (len < 8) continue;
    const low = new Biquad('bandpass', hz, 0.6);
    const high = new Biquad('bandpass', Math.min(12500, hz * 2.4), 0.7);
    for (let i = 0; i < len; i++) {
      const z = rnd() * 2 - 1;
      const e = (i < rise ? i / rise : 1) * Math.exp(-i / (sec * SR)) * (1 - i / len);
      mono[s0 + i] += amp * e * (low.run(z) + 0.7 * p.bright * high.run(z));
    }
    if (++count % 6 === 0) yield;
  }

  // The page crosses from right to left; a small room round it.
  const L = new Float32Array(n);
  const R = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const side = ((1.35 - 0.7 * smooth(0, 1, i / SR / turn)) * Math.PI) / 4;
    L[i] += mono[i] * Math.cos(side);
    R[i] += mono[i] * Math.sin(side);
  }
  yield;
  for (const [sec, amp, side] of ROOM) {
    const d = Math.round(sec * SR);
    const l = amp * 0.7 * (1 - side * 0.5);
    const r = amp * 0.7 * (1 + side * 0.5);
    for (let i = d; i < n; i++) {
      L[i] += mono[i - d] * l;
      R[i] += mono[i - d] * r;
    }
  }
  yield;

  const fade = Math.round(Math.min(0.06, tail) * SR);
  const channels = [L, R];
  for (const c of channels) {
    for (let i = 0; i < fade; i++) c[n - 1 - i] *= i / fade;
    for (let i = 0; i < 48; i++) c[i] *= i / 48;
  }
  const g = 10 ** ((db - loudness(channels)) / 20);
  const soft = PAPER_PEAK * 0.68;
  const over = PAPER_PEAK - soft;
  for (const c of channels) {
    for (let i = 0; i < n; i++) {
      const v = c[i] * g;
      const a = Math.abs(v);
      c[i] = a > soft ? Math.sign(v) * (soft + over * Math.tanh((a - soft) / over)) : v;
    }
  }
  return { channels, sampleRate: SR, loop: false };
}

/** The whole page at once. */
export function renderPaper(id: PaperId, variant: number, turnSec: number, part: PaperPart = 'full'): KitSound {
  const steps = paperSteps(id, variant, turnSec, part);
  for (;;) {
    const s = steps.next();
    if (s.done) return s.value;
  }
}
