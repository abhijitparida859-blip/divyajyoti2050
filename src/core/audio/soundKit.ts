// ============================================================================
//  SOUND KIT — every short sound and every background sound of the app, made on
//  the phone by the same plain-JavaScript synthesiser as the DivyaJyoti
//  Originals (originalMusicSynth.ts). No recording is used.
//  Rule of the kit (sound check, 23 Dec 2026): a phone speaker gives almost
//  nothing below about 500 Hz, so a sound must carry enough above that. The old
//  bead click (180 Hz), Om drone (136 Hz) and graha tones were 50 to 67 dB down
//  there: they could not be heard without earphones. `phoneLoudness()` measures
//  exactly that and soundKit.test.ts holds every sound to it.
//  This file is pure (no Web Audio), so it runs in node tests and in
//  scripts/build_notification_sounds.ts, which writes the Android bells.
// ============================================================================
import { Biquad, ORIGINAL_SAMPLE_RATE, hallReverb, modal, noiseHit, outFor, put, sinP, type Out, type Rnd } from './originalMusicSynth';

const SR = ORIGINAL_SAMPLE_RATE;

export interface KitSound {
  channels: Float32Array[];
  sampleRate: number;
  /** True when the end joins the start without a seam. */
  loop: boolean;
}

export type AmbientId = 'rain' | 'ganga' | 'forest' | 'tanpura' | 'bowl';
export type BreathCue = 'inhale' | 'exhale' | 'hold' | 'done';

// ── Helpers ─────────────────────────────────────────────────────────────────

function seeded(text: string): Rnd {
  let s = 7;
  for (let i = 0; i < text.length; i++) s = (Math.imul(s, 31) + text.charCodeAt(i)) >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface Desk {
  L: Float32Array;
  R: Float32Array;
  S: Float32Array;
}

const desk = (sec: number): Desk => {
  const n = Math.round(sec * SR);
  return { L: new Float32Array(n), R: new Float32Array(n), S: new Float32Array(n) };
};

/** Loudest 0.4 s of a sound, in dB RMS (both channels together). */
export function loudness(channels: readonly Float32Array[]): number {
  const n = channels[0]?.length ?? 0;
  const w = Math.min(n, Math.round(0.4 * SR));
  if (!w) return -120;
  const step = Math.max(1, w >> 2);
  let best = 0;
  for (let at = 0; at + w <= n; at += step) {
    let sum = 0;
    for (const c of channels) for (let i = at; i < at + w; i++) sum += c[i] * c[i];
    best = Math.max(best, sum / (w * channels.length));
  }
  return best > 0 ? 10 * Math.log10(best) : -120;
}

/** The same, but only what a small phone speaker gives back (steep cut below 500 Hz). */
export function phoneLoudness(channels: readonly Float32Array[]): number {
  return loudness(
    channels.map((c) => {
      const a = new Biquad('highpass', 500, 0.7071);
      const b = new Biquad('highpass', 500, 0.7071);
      return c.map((x) => b.run(a.run(x)));
    })
  );
}

/** Brings the loudest part to `db`; peaks above 0.85 are rounded off, never cut. */
function finish(channels: Float32Array[], db: number, loop: boolean): KitSound {
  const g = Math.pow(10, (db - loudness(channels)) / 20);
  for (const c of channels) {
    for (let i = 0; i < c.length; i++) {
      const x = c[i] * g;
      const a = Math.abs(x);
      c[i] = a > 0.85 ? Math.sign(x) * (0.85 + 0.12 * Math.tanh((a - 0.85) / 0.12)) : x;
    }
  }
  return { channels, sampleRate: SR, loop };
}

/** One-shot: hall, then a short fade so the end is silent. */
function oneShot(d: Desk, db: number, wet = 1.6, fadeSec = 0.3): KitSound {
  if (wet > 0) hallReverb(d.S, d.L, d.R, wet);
  const n = d.L.length;
  const f = Math.min(n, Math.round(fadeSec * SR));
  for (const c of [d.L, d.R]) for (let i = 0; i < f; i++) c[n - 1 - i] *= i / f;
  return finish([d.L, d.R], db, false);
}

/** Loop: hall, then everything after the loop point is laid over the start. */
function looped(d: Desk, loopSec: number, db: number, wet = 1.6): KitSound {
  if (wet > 0) hallReverb(d.S, d.L, d.R, wet);
  const n = Math.round(loopSec * SR);
  const out = [d.L, d.R].map((c) => {
    const x = c.slice(0, n);
    for (let i = n; i < c.length; i++) x[(i - n) % n] += c[i];
    return x;
  });
  return finish(out, db, true);
}

// ── Bells ───────────────────────────────────────────────────────────────────

type Partial3 = readonly [ratio: number, amp: number, ring: number];

/** Cast bronze temple bell: hum note, prime, tierce, quint, nominal and the bright upper ones. */
const GHANTA: readonly Partial3[] = [
  [0.5, 0.2, 2.2],
  [0.5016, 0.14, 2.1],
  [1, 0.36, 1.7],
  [1.0026, 0.26, 1.6],
  [1.19, 0.17, 1.15],
  [1.5, 0.14, 0.9],
  [2, 0.36, 0.95],
  [2.005, 0.24, 0.9],
  [2.51, 0.13, 0.5],
  [2.66, 0.12, 0.45],
  [3.01, 0.17, 0.38],
  [4.17, 0.12, 0.22],
  [5.43, 0.08, 0.13],
  [6.79, 0.05, 0.08],
];
/** Small brass hand bell of a puja: few, widely spaced partials that beat quickly. */
const GHANTI: readonly Partial3[] = [
  [1, 0.42, 1.15],
  [1.0042, 0.32, 1.05],
  [2.74, 0.24, 0.5],
  [2.756, 0.17, 0.46],
  [5.38, 0.12, 0.2],
  [8.9, 0.05, 0.08],
];
/** Glass chime. */
const TING: readonly Partial3[] = [
  [1, 0.42, 0.9],
  [1.002, 0.3, 0.85],
  [2.76, 0.09, 0.36],
  [4.02, 0.07, 0.24],
  [5.4, 0.035, 0.12],
];
/** Singing bowl: pairs a little apart give its slow "waa-waa". */
const KATORA: readonly Partial3[] = [
  [1, 0.34, 4.2],
  [1.0032, 0.28, 4.1],
  [2.71, 0.25, 2.3],
  [2.7155, 0.18, 2.2],
  [5.18, 0.1, 1.05],
  [8.3, 0.035, 0.4],
];

function strike(d: Desk, parts: readonly Partial3[], sec: number, hz: number, vel: number, rnd: Rnd, soft = 0.0015, pan = 0, send = 0.4) {
  const o = outFor(d, 1, pan, send);
  const s0 = Math.round(sec * SR);
  for (const [r, a, tau] of parts) modal(o, s0, hz * r, a * vel, tau, soft, 6);
  // The clapper: a very short metallic tick that tells the ear "struck".
  if (soft < 0.006) noiseHit(o, s0, new Biquad('bandpass', Math.min(9000, hz * 6), 0.9), 0.16 * vel, 0.006, 0.05, rnd);
}

export type BellKind = 'ghanta' | 'ghanti' | 'ting';
const BELL_PARTS: Record<BellKind, readonly Partial3[]> = { ghanta: GHANTA, ghanti: GHANTI, ting: TING };

/** One to three bells, struck one after the other. */
export function renderBells(kind: BellKind, strikes: readonly number[], gapMs = 0, sec = 3.6, db = -15): KitSound {
  const gap = gapMs / 1000;
  const d = desk(sec + (strikes.length - 1) * gap);
  const rnd = seeded(kind + strikes.join());
  strikes.forEach((hz, i) => strike(d, BELL_PARTS[kind], i * gap, hz, 0.9 - 0.06 * i, rnd, 0.0015, strikes.length > 1 ? (i - (strikes.length - 1) / 2) * 0.35 : 0));
  return oneShot(d, db);
}

/** Start and end of a sitting, a full mala: the temple bell with a bowl under it. */
export function renderMandirBell(): KitSound {
  const d = desk(5);
  const rnd = seeded('mandir');
  strike(d, GHANTA, 0, 440, 0.95, rnd);
  strike(d, KATORA, 0.02, 220, 0.4, rnd, 0.03);
  return oneShot(d, -14, 2);
}

/** A quarter of the mala: a small bell, quieter than the full one. */
export const renderQuarterBell = (): KitSound => renderBells('ghanti', [1175], 0, 2.6, -20);

// ── Breath: what to do is heard with closed eyes ────────────────────────────

/** In = two notes going up, out = the same two going down, hold = one still note, done = three and a bell. */
export function renderBreathCue(kind: BreathCue): KitSound {
  const SA = 523.25;
  const PA = 783.99;
  const notes: [number, number, number][] =
    kind === 'inhale' ? [[0, SA, 0.7], [0.26, PA, 0.8]]
    : kind === 'exhale' ? [[0, PA, 0.8], [0.26, SA, 0.75]]
    : kind === 'hold' ? [[0, 659.25, 0.6]]
    : [[0, SA, 0.7], [0.3, PA, 0.75], [0.6, SA * 2, 0.8]];
  const d = desk(kind === 'done' ? 5 : 2.6);
  const rnd = seeded(kind);
  for (const [at, hz, v] of notes) {
    strike(d, TING, at, hz, v * 0.8, rnd, 0.012, 0, 0.5);
    strike(d, KATORA, at, hz / 2, v * 0.45, rnd, 0.03, 0, 0.4);
  }
  if (kind === 'done') strike(d, GHANTA, 1.1, 440, 0.8, rnd);
  return oneShot(d, kind === 'done' ? -15 : kind === 'hold' ? -23 : -20, 2);
}

// ── Mala bead ───────────────────────────────────────────────────────────────

export const BEAD_VARIANTS = 4;
/** One rudraksha bead sliding against the next: two dry wooden taps, never twice quite the same. */
export function renderBead(variant = 0): KitSound {
  const rnd = seeded(`bead${variant % BEAD_VARIANTS}`);
  const d = desk(0.14);
  const o = outFor(d, 1, 0, 0);
  const tune = 0.94 + rnd() * 0.12;
  const tap = (at: number, v: number, t: number) => {
    const s0 = Math.round(at * SR);
    modal(o, s0, 1130 * t, 0.5 * v, 0.011, 0.0004);
    modal(o, s0, 1870 * t, 0.42 * v, 0.008, 0.0003);
    modal(o, s0, 3150 * t, 0.24 * v, 0.004, 0.0002);
    modal(o, s0, 620 * t, 0.3 * v, 0.014, 0.0006);
    noiseHit(o, s0, new Biquad('bandpass', 2600, 0.8), 0.35 * v, 0.003, 0.03, rnd);
  };
  tap(0.001, 1, tune);
  tap(0.017 + rnd() * 0.008, 0.36, tune * 1.09);
  return oneShot(d, -25, 0, 0.03);
}

// ── Drones that never end ───────────────────────────────────────────────────

const DRONE_SEC = 8;
/** Only pitches that fit the loop a whole number of times: the seam cannot be heard. */
const fit = (hz: number) => Math.max(1, Math.round(hz * DRONE_SEC)) / DRONE_SEC;

interface Tone {
  hz: number;
  amp: number;
}

/** Adds one steady voice: three reeds a hair apart, each swelling slowly by itself. */
function reeds(d: Desk, tone: Tone, rnd: Rnd) {
  const n = d.L.length;
  const STEP = 64;
  for (const side of [-1, 0, 1]) {
    const w = (2 * Math.PI * fit(tone.hz + (side * Math.max(1, Math.round(tone.hz / 260))) / DRONE_SEC)) / SR;
    // A turning pair of numbers instead of a sine table: many reeds, and a slow phone waits for them.
    const c = Math.cos(w);
    const s = Math.sin(w);
    const start = 2 * Math.PI * rnd();
    let x = Math.sin(start);
    let y = Math.cos(start);
    const swell = (1 + Math.floor(rnd() * 2)) / n;
    const sw = rnd();
    const level = tone.amp * (side === 0 ? 0.5 : 0.34);
    const left = level * (1 - side * 0.35);
    const right = level * (1 + side * 0.35);
    for (let i = 0; i < n; i += STEP) {
      const e = 0.72 + 0.28 * sinP(sw + swell * i);
      const step = (0.72 + 0.28 * sinP(sw + swell * (i + STEP)) - e) / STEP;
      const end = Math.min(n, i + STEP);
      for (let j = i; j < end; j++) {
        const v = x * (e + step * (j - i));
        d.L[j] += left * v;
        d.R[j] += right * v;
        const nx = x * c + y * s;
        y = y * c - x * s;
        x = nx;
      }
    }
  }
}

/**
 * Drone on `hz`: the reeds of a shruti box. A low pitch gets its harmonics (a phone speaker lets the
 * ear hear the low note through them); a high one gets lower notes under it, so it is never a beep.
 */
export function renderDrone(hz: number, opts: { fifth?: number; bright?: number } = {}): KitSound {
  const d = desk(DRONE_SEC);
  const rnd = seeded(`drone${hz}`);
  const tones: Tone[] = [];
  const body = (f: number) => (1 + 1.6 * Math.exp(-Math.pow((f - 640) / 300, 2)) + 0.5 * Math.exp(-Math.pow((f - 1050) / 260, 2))) / (1 + Math.pow(f / 1700, 4));
  const stack = (base: number, level: number) => {
    for (let h = 1; h <= 14 && base * h < 3200; h++) tones.push({ hz: base * h, amp: (level * body(base * h) * (opts.bright ?? 1)) / Math.pow(h, 0.85) });
  };
  if (hz < 300) {
    stack(hz, 0.5);
    if (opts.fifth) stack(hz * 1.5, 0.5 * opts.fifth);
  } else {
    let low = hz;
    while (low > 260) low /= 2;
    stack(low, 0.34);
    tones.push({ hz, amp: 0.3 / (1 + Math.pow(hz / 900, 2)) }, { hz: hz * 1.5, amp: 0.05 });
  }
  for (const t of tones) reeds(d, t, rnd);
  return finish([d.L, d.R], -17, true);
}

/** Om: the drone on low Sa with its fifth. */
export const renderOm = (): KitSound => renderDrone(136.1, { fifth: 0.32 });

/** A pitch a little different in each ear (earphones only): the slow wave is made by the listener. */
export function renderTwoEar(hz: number, beat: number): KitSound {
  const d = desk(DRONE_SEC);
  const n = d.L.length;
  const left = fit(hz) / SR;
  const right = fit(hz + beat) / SR;
  const low = fit(hz / 2) / SR;
  let swell = 0;
  for (let i = 0; i < n; i++) {
    swell += 1 / n;
    const under = 0.3 * sinP(low * i) * (0.8 + 0.2 * sinP(swell));
    d.L[i] = 0.5 * sinP(left * i) + under;
    d.R[i] = 0.5 * sinP(right * i) + under;
  }
  return finish([d.L, d.R], -20, true);
}

// ── Tanpura ─────────────────────────────────────────────────────────────────

/**
 * One tanpura string. The curved bridge (jawari) makes the harmonics bloom one after the other from
 * the top down; each harmonic here has its own moment of blooming.
 */
function tanpuraString(hz: number, sec: number): Float32Array {
  const n = Math.round(sec * SR);
  const out = new Float32Array(n);
  const count = Math.min(30, Math.floor(4600 / hz));
  const STEP = 64;
  for (let h = 1; h <= count; h++) {
    const f = (hz * h * Math.sqrt(1 + 0.00002 * h * h)) / SR;
    const amp = 0.2 / Math.pow(h, 0.32) / (1 + Math.pow((hz * h) / 3000, 4));
    const tau = 2.6 / Math.pow(h, 0.38);
    const bloomAt = 0.05 + 1.15 * Math.pow(1 - h / (count + 1), 1.6);
    const level = (t: number) => amp * Math.exp(-t / tau) * Math.min(1, t / 0.012) * (0.34 + 1.05 * Math.exp(-Math.pow((t - bloomAt) / 0.42, 2)));
    let a = level(0);
    for (let i = 0; i < n; i += STEP) {
      const b = level((i + STEP) / SR);
      const slope = (b - a) / STEP;
      const end = Math.min(n, i + STEP);
      for (let j = i; j < end; j++) out[j] += (a + slope * (j - i)) * sinP(f * j);
      a = b;
    }
  }
  return out;
}

function renderTanpura(): KitSound {
  const cycle = 4.6;
  const loop = cycle * 2;
  const ring = 4.4;
  const d = desk(loop + ring + 1.5);
  const SA = 138.59;
  const kharaj = tanpuraString(SA / 2, ring);
  const jodi = tanpuraString(SA, ring);
  const jodi2 = tanpuraString(SA * 1.0012, ring);
  const pa = tanpuraString(SA * 0.75, ring);
  // Pa, Sa, Sa, low Sa: the player's unhurried round.
  const round: [number, Float32Array, number, number][] = [
    [0, pa, 0.75, -0.3],
    [1.15, jodi, 0.95, -0.1],
    [2.15, jodi2, 0.9, 0.12],
    [3.1, kharaj, 1, 0.3],
  ];
  for (let c = 0; c < 2; c++) {
    round.forEach(([at, s, v, pan], i) => {
      const o = outFor(d, v, pan, 0.3);
      const s0 = Math.round((c * cycle + at + (c ? 0.02 * (i - 1) : 0)) * SR + 200);
      const fade = Math.round(0.4 * SR);
      for (let j = 0; j < s.length; j++) put(o, s0 + j, j > s.length - fade ? (s[j] * (s.length - j)) / fade : s[j]);
    });
  }
  return looped(d, loop, -17, 1.4);
}

// ── Rain, river, forest ─────────────────────────────────────────────────────

/** Noise that repeats after the loop, already run through `make()`: filters are warmed up one round. */
function noiseBed(n: number, rnd: Rnd, make: () => (x: number) => number): Float32Array {
  const src = new Float32Array(n);
  for (let i = 0; i < n; i++) src[i] = rnd() * 2 - 1;
  const f = make();
  for (let i = Math.max(0, n - SR); i < n; i++) f(src[i]);
  return src.map((x) => f(x));
}

/** A drop or bubble: a tiny sine that rises as it dies (what moving water really is). */
function bubble(d: Desk, at: number, hz: number, amp: number, tau: number, rise: number, pan: number) {
  const loop = d.L.length;
  const o = outFor(d, amp, pan, 0);
  const n = Math.round(tau * 6 * SR);
  const k = Math.exp(-1 / (tau * SR));
  const attack = Math.max(8, Math.round(tau * 0.12 * SR));
  let e = 1;
  let ph = 0;
  const s0 = Math.round(at * SR);
  for (let i = 0; i < n; i++) {
    ph += (hz * (1 + (rise * i) / (tau * SR))) / SR;
    e *= k;
    put(o, (s0 + i) % loop, (i < attack ? i / attack : 1) * e * sinP(ph));
  }
}

function renderRain(): KitSound {
  const sec = 12;
  const d = desk(sec);
  const n = d.L.length;
  const rnd = seeded('rain');
  const bed = () => {
    const hp = new Biquad('highpass', 650, 0.6);
    const lp = new Biquad('lowpass', 5200, 0.5);
    const roof = new Biquad('bandpass', 420, 0.7);
    return (x: number) => 0.6 * lp.run(hp.run(x)) + 0.5 * roof.run(x);
  };
  [d.L, d.R].forEach((c, ch) => {
    const b = noiseBed(n, rnd, bed);
    for (let i = 0; i < n; i++) c[i] += b[i] * (0.13 + 0.02 * sinP(i / n + ch * 0.2) + 0.015 * sinP((3 * i) / n + ch * 0.4));
  });
  // Drops on stone, then the slower ones that fall from the eaves into a puddle.
  for (let i = 0; i < 95 * sec; i++) bubble(d, rnd() * sec, 1700 + 4200 * rnd(), 0.03 + 0.22 * Math.pow(rnd(), 5), 0.0014 + 0.003 * rnd(), 0.05, rnd() * 1.8 - 0.9);
  for (let i = 0; i < 5 * sec; i++) bubble(d, rnd() * sec, 620 + 900 * rnd(), 0.05 + 0.16 * Math.pow(rnd(), 2), 0.012 + 0.016 * rnd(), 0.12, rnd() * 1.4 - 0.7);
  return finish([d.L, d.R], -21, true);
}

function renderGanga(): KitSound {
  const sec = 14;
  const d = desk(sec);
  const n = d.L.length;
  const rnd = seeded('ganga');
  const bed = () => {
    const lp = new Biquad('lowpass', 900, 0.5);
    const hp = new Biquad('highpass', 140, 0.6);
    const air = new Biquad('bandpass', 2300, 0.5);
    return (x: number) => lp.run(hp.run(x)) + 0.16 * air.run(x);
  };
  [d.L, d.R].forEach((c, ch) => {
    const b = noiseBed(n, rnd, bed);
    for (let i = 0; i < n; i++) c[i] += b[i] * (0.22 + 0.07 * sinP((2 * i) / n + ch * 0.23) + 0.05 * sinP((5 * i) / n + ch * 0.41));
  });
  // The gurgle: big slow bubbles low, many small ones higher, in little rushes.
  for (let i = 0; i < 70 * sec; i++) {
    const at = rnd() * sec;
    const rush = 0.55 + 0.45 * sinP((3 * at) / sec) * sinP((7 * at) / sec + 0.2);
    const hz = 330 * Math.pow(2, 2.4 * rnd());
    bubble(d, at, hz, rush * (0.02 + 0.15 * Math.pow(rnd(), 3)), (0.02 * 500) / hz + 0.006 * rnd(), 0.05 + 0.12 * rnd(), rnd() * 1.6 - 0.8);
  }
  return finish([d.L, d.R], -20, true);
}

/** Whistled bird notes: start pitch, end pitch, length; a bird is far away, so it goes to the hall. */
function whistle(d: Desk, at: number, from: number, to: number, len: number, amp: number, pan: number, warble = 0) {
  const o = outFor(d, amp * 0.35, pan, 2.2);
  const n = Math.round(len * SR);
  const s0 = Math.round(at * SR);
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const x = i / n;
    const f = from * Math.pow(to / from, x) * (1 + warble * sinP(x * len * 26));
    ph += f / SR;
    const e = Math.sin(Math.PI * Math.min(1, Math.pow(x, 0.7)));
    put(o, s0 + i, e * e * (sinP(ph) + 0.06 * sinP(2 * ph)));
  }
}

function renderForest(): KitSound {
  const sec = 20;
  const d = desk(sec + 2.5);
  const n = Math.round(sec * SR);
  const rnd = seeded('forest');
  const wind = () => {
    const low = new Biquad('bandpass', 480, 0.55);
    const mid = new Biquad('bandpass', 1150, 0.7);
    return (x: number) => low.run(x) + 0.55 * mid.run(x);
  };
  const leaves = () => {
    const a = new Biquad('highpass', 2600, 0.6);
    const b = new Biquad('lowpass', 7000, 0.6);
    return (x: number) => b.run(a.run(x));
  };
  [d.L, d.R].forEach((c, ch) => {
    const w = noiseBed(n, rnd, wind);
    const l = noiseBed(n, rnd, leaves);
    for (let i = 0; i < n; i++) {
      const p = i / n;
      const gust = 0.5 + 0.28 * sinP(2 * p + ch * 0.08) + 0.17 * sinP(3 * p + 0.3 + ch * 0.1);
      c[i] += 0.2 * gust * w[i] + 0.07 * gust * gust * l[i];
    }
  });
  // Dawn birds, few and far: a slow four-note call, a thrush phrase, small chirps.
  [[2.2, 1010], [2.62, 1010], [3.04, 830], [3.44, 700]].forEach(([at, f]) => whistle(d, at, f, f * 0.97, 0.3, 0.13, -0.55));
  [[12.4, 1010], [12.82, 1010], [13.24, 830], [13.64, 700]].forEach(([at, f]) => whistle(d, at, f, f * 0.97, 0.3, 0.1, -0.6));
  const thrush = (t: number, pan: number, v: number) => {
    whistle(d, t, 2100, 2700, 0.16, v, pan);
    whistle(d, t + 0.2, 2900, 2400, 0.14, v, pan);
    whistle(d, t + 0.4, 2350, 3150, 0.26, v, pan, 0.02);
  };
  thrush(6.3, 0.6, 0.1);
  thrush(8.1, 0.6, 0.08);
  thrush(17, 0.35, 0.07);
  for (const t0 of [0.7, 5, 10.2, 15.3]) {
    const pan = rnd() * 1.4 - 0.7;
    const f = 3700 + 900 * rnd();
    for (let i = 0; i < 4; i++) whistle(d, t0 + i * 0.13, f, f * 1.25, 0.06, 0.05, pan);
  }
  return looped(d, sec, -21, 1.5);
}

function renderBowlBed(): KitSound {
  const sec = 24;
  const d = desk(sec + 9);
  const rnd = seeded('bowls');
  const strikes: [number, number, number, number][] = [
    [0.01, 220, 0.9, -0.2],
    [6, 330, 0.6, 0.3],
    [12, 220, 0.8, -0.1],
    [18, 293.7, 0.65, 0.2],
  ];
  for (const [at, hz, v, pan] of strikes) strike(d, KATORA, at, hz, v, rnd, 0.04, pan, 0.6);
  return looped(d, sec, -17, 2.2);
}

export function renderAmbient(id: AmbientId): KitSound {
  switch (id) {
    case 'rain':
      return renderRain();
    case 'ganga':
      return renderGanga();
    case 'forest':
      return renderForest();
    case 'tanpura':
      return renderTanpura();
    default:
      return renderBowlBed();
  }
}

// ── Palm scan, book page ────────────────────────────────────────────────────

/** While the palm is read: small glass notes climbing over a soft breath of air. */
export function renderScan(seconds: number): KitSound {
  const d = desk(seconds + 0.9);
  const rnd = seeded('scan');
  const up = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
  const steps = Math.max(6, Math.round(seconds / 0.12));
  for (let i = 0; i < steps; i++) {
    const note = up[Math.min(up.length - 1, Math.floor((i / steps) * up.length))] + (i % 2 ? 12 : 0);
    strike(d, TING, 0.02 + (i * seconds) / steps, 523.25 * Math.pow(2, note / 12), 0.3 + (0.35 * i) / steps, rnd, 0.007, i % 2 ? 0.4 : -0.4, 0.5);
  }
  const n = Math.round(seconds * SR);
  const o = outFor(d, 0.05, 0, 0.3);
  const lp = new Biquad('bandpass', 1500, 0.5);
  for (let i = 0; i < n; i++) put(o, i, lp.run(rnd() * 2 - 1) * Math.sin((Math.PI * i) / n));
  return oneShot(d, -23, 1.6, 0.4);
}

/** Camera shutter: two quick clicks of the curtain. */
export function renderShutter(): KitSound {
  const d = desk(0.3);
  const o = outFor(d, 1, 0, 0.15);
  const rnd = seeded('shutter');
  for (const [at, v] of [[0.001, 1], [0.082, 0.75]] as const) {
    const s0 = Math.round(at * SR);
    noiseHit(o, s0, new Biquad('bandpass', 3000, 0.7), 1.2 * v, 0.009, 0.08, rnd);
    modal(o, s0, 940, 0.3 * v, 0.008, 0.0005);
    modal(o, s0, 210, 0.3 * v, 0.018, 0.001);
  }
  return oneShot(d, -22, 0.8, 0.05);
}

/** The reading is ready: Sa, Pa, high Sa. */
export function renderReady(): KitSound {
  const d = desk(2);
  const rnd = seeded('ready');
  [523.25, 783.99, 1046.5].forEach((hz, i) => strike(d, TING, i * 0.13, hz, 0.7 + 0.1 * i, rnd, 0.003, 0, 0.5));
  return oneShot(d, -20, 1.8);
}

export const PAGE_VARIANTS = 3;
/** A paper page: the edge is lifted, the sheet slides over, it lands. */
export function renderPageTurn(variant = 0): KitSound {
  const rnd = seeded(`page${variant % PAGE_VARIANTS}`);
  const len = 0.4 + 0.05 * rnd();
  const d = desk(len + 0.12);
  const n = Math.round(len * SR);
  const o = outFor(d, 1, 0.1, 0.12);
  const low = new Biquad('bandpass', 1300, 0.6);
  const high = new Biquad('bandpass', 4200, 0.7);
  let crackle = 0;
  for (let i = 0; i < n; i++) {
    const x = i / n;
    if (rnd() < 0.006) crackle = 0.6 + rnd();
    crackle *= 0.985;
    const lift = Math.exp(-Math.pow((x - 0.12) / 0.09, 2));
    const slide = 0.8 * Math.exp(-Math.pow((x - 0.55) / 0.2, 2));
    const w = rnd() * 2 - 1;
    put(o, i, (lift + slide) * (0.5 + crackle) * ((1 - x * 0.5) * low.run(w) + (0.35 + 0.8 * x) * high.run(w)));
  }
  noiseHit(o, Math.round(0.86 * len * SR), new Biquad('lowpass', 900, 0.7), 0.9, 0.012, 0.09, rnd, 0.002);
  return oneShot(d, -30, 0.6, 0.05);
}
