// ============================================================================
//  DIVYAJYOTI ORIGINALS — in-app synthesiser (plain JavaScript DSP)
//  Plays the scores from originalMusicScore.ts with modelled Indian
//  instruments, sample by sample, into Float32Arrays:
//   • bansuri / shehnai — oscillators with meend scoop, delayed vibrato, breath
//   • santoor, temple bell, singing bowl, tabla "na", manjira — modal
//     synthesis (damped resonators, one per partial)
//   • tanpura — Karplus-Strong plucked strings with a buzzy bridge tone
//   • dholak "dha", clap, shaker — pitched / filtered noise hits
//  then a Freeverb-style hall, a gentle compressor and the reverb tail folded
//  back to the start so the loop is seamless. Runs the same in the browser,
//  the Android WebView and node tests; nothing is downloaded and no outside
//  recording is used.
// ============================================================================
import { OriginalTrackDef, ScoreNote, buildOriginalScore, getOriginalTrackDef } from './originalMusicScore';

export const ORIGINAL_SAMPLE_RATE = 32000;
const SR = ORIGINAL_SAMPLE_RATE;
const TAIL_SEC = 3.5;
const TARGET_RMS = Math.pow(10, -15 / 20);
const TWO_PI = Math.PI * 2;

const mtof = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

// ── Oscillator helpers ──────────────────────────────────────────────────────

const SINE_N = 4096;
const SINE = new Float32Array(SINE_N + 1);
for (let i = 0; i <= SINE_N; i++) SINE[i] = Math.sin((i / SINE_N) * TWO_PI);

/** Sine of a phase given in cycles (table lookup). */
export function sinP(ph: number): number {
  const x = (ph - Math.floor(ph)) * SINE_N;
  const i = x | 0;
  return SINE[i] + (SINE[i + 1] - SINE[i]) * (x - i);
}

/** PolyBLEP correction for band-limited saw / square. */
function blep(t: number, dt: number): number {
  if (t < dt) {
    const x = t / dt;
    return x + x - x * x - 1;
  }
  if (t > 1 - dt) {
    const x = (t - 1) / dt;
    return x * x + x + x + 1;
  }
  return 0;
}

export class Biquad {
  private b0 = 1;
  private b1 = 0;
  private b2 = 0;
  private a1 = 0;
  private a2 = 0;
  private x1 = 0;
  private x2 = 0;
  private y1 = 0;
  private y2 = 0;

  constructor(type: 'lowpass' | 'highpass' | 'bandpass' | 'peaking', freq: number, q: number, gainDb = 0) {
    const f = Math.min(freq, SR * 0.45);
    const w = (TWO_PI * f) / SR;
    const cw = Math.cos(w);
    const alpha = Math.sin(w) / (2 * q);
    const A = Math.pow(10, gainDb / 40);
    let b0: number, b1: number, b2: number, a0: number, a1: number, a2: number;
    if (type === 'lowpass') {
      b0 = (1 - cw) / 2;
      b1 = 1 - cw;
      b2 = (1 - cw) / 2;
      a0 = 1 + alpha;
      a1 = -2 * cw;
      a2 = 1 - alpha;
    } else if (type === 'highpass') {
      b0 = (1 + cw) / 2;
      b1 = -(1 + cw);
      b2 = (1 + cw) / 2;
      a0 = 1 + alpha;
      a1 = -2 * cw;
      a2 = 1 - alpha;
    } else if (type === 'bandpass') {
      b0 = alpha;
      b1 = 0;
      b2 = -alpha;
      a0 = 1 + alpha;
      a1 = -2 * cw;
      a2 = 1 - alpha;
    } else {
      b0 = 1 + alpha * A;
      b1 = -2 * cw;
      b2 = 1 - alpha * A;
      a0 = 1 + alpha / A;
      a1 = -2 * cw;
      a2 = 1 - alpha / A;
    }
    this.b0 = b0 / a0;
    this.b1 = b1 / a0;
    this.b2 = b2 / a0;
    this.a1 = a1 / a0;
    this.a2 = a2 / a0;
  }

  run(x: number): number {
    const y = this.b0 * x + this.b1 * this.x1 + this.b2 * this.x2 - this.a1 * this.y1 - this.a2 * this.y2;
    this.x2 = this.x1;
    this.x1 = x;
    this.y2 = this.y1;
    this.y1 = y;
    return y;
  }
}

/** Exponential smoothing coefficient for a time constant in seconds. */
const k = (tau: number) => 1 - Math.exp(-1 / (Math.max(tau, 1e-4) * SR));

// ── Output buses ────────────────────────────────────────────────────────────

export interface Out {
  L: Float32Array;
  R: Float32Array;
  /** Reverb send (mono). */
  S: Float32Array;
  pl: number;
  pr: number;
  send: number;
}

export function outFor(base: { L: Float32Array; R: Float32Array; S: Float32Array }, gain: number, pan: number, send: number): Out {
  const th = ((pan + 1) * Math.PI) / 4;
  return { ...base, pl: gain * Math.cos(th), pr: gain * Math.sin(th), send: gain * send };
}

export function put(o: Out, i: number, v: number) {
  o.L[i] += v * o.pl;
  o.R[i] += v * o.pr;
  o.S[i] += v * o.send;
}

/** One decaying sine partial (damped resonator), the core of every struck sound. */
export function modal(o: Out, s0: number, freq: number, amp: number, tau: number, attack: number, taus = 7) {
  if (freq >= SR * 0.45 || amp <= 0) return;
  const w = (TWO_PI * freq) / SR;
  const r = Math.exp(-1 / (tau * SR));
  const c = 2 * r * Math.cos(w);
  const r2 = r * r;
  const n = Math.min(Math.ceil(tau * SR * taus), o.L.length - s0);
  const atkN = Math.max(1, attack * SR);
  let y1 = 0;
  let y2 = 0;
  for (let i = 0; i < n; i++) {
    const y = (i === 0 ? amp * Math.sin(w) : 0) + c * y1 - r2 * y2;
    y2 = y1;
    y1 = y;
    put(o, s0 + i, i < atkN ? (y * i) / atkN : y);
  }
}

export type Rnd = () => number;

// ── Instruments ─────────────────────────────────────────────────────────────

export function bansuri(n: ScoreNote, o: Out, rnd: Rnd) {
  const f0 = mtof(n.midi);
  const s0 = Math.round(n.time * SR);
  const onN = Math.round(n.dur * SR);
  const total = Math.min(onN + Math.round(0.5 * SR), o.L.length - s0);
  const peak = 0.34 * n.vel;
  const atkN = 0.075 * SR;
  const relAt = Math.max(0.09 * SR, onN - 0.03 * SR);
  const kSus = k(0.35);
  const kRel = k(0.05);
  const kScoop = k(0.03);
  const vibOn = Math.min(0.22, n.dur * 0.4) * SR;
  const vibFull = Math.max(vibOn + 1, Math.min(0.65, n.dur * 0.85) * SR);
  const breath = new Biquad('bandpass', f0 * 2.2, 0.9);
  const kBreath = k(0.08);
  let env = 0;
  let benv = 0;
  let scoop = -0.025;
  let ph = 0;
  let vph = 0;
  for (let i = 0; i < total; i++) {
    if (i < atkN) env = (peak * i) / atkN;
    else if (i < relAt) env += (peak * 0.8 - env) * kSus;
    else {
      env -= env * kRel;
      if (env < 1e-5) break;
    }
    scoop -= scoop * kScoop;
    vph += 5.1 / SR;
    const vd = i > vibOn ? 0.0065 * Math.min(1, (i - vibOn) / (vibFull - vibOn)) : 0;
    ph += (f0 * (1 + scoop + vd * sinP(vph))) / SR;
    const tone = 1.13 * sinP(ph) + 0.13 * sinP(2 * ph) + 0.06 * sinP(3 * ph) + 0.015 * sinP(4 * ph);
    const bTarget = i < 0.03 * SR ? 0.16 : i < relAt ? 0.05 : 0;
    benv += (bTarget * n.vel - benv) * (i < 0.03 * SR ? 0.02 : kBreath);
    put(o, s0 + i, env * tone + benv * breath.run(rnd() * 2 - 1));
  }
}

function shehnai(n: ScoreNote, o: Out) {
  const f0 = mtof(n.midi);
  const s0 = Math.round(n.time * SR);
  const onN = Math.round(n.dur * SR);
  const total = Math.min(onN + Math.round(0.4 * SR), o.L.length - s0);
  const peak = 0.2 * n.vel;
  const atkN = 0.045 * SR;
  const relAt = Math.max(0.06 * SR, onN - 0.03 * SR);
  const kSus = k(0.25);
  const kRel = k(0.04);
  const kScoop = k(0.025);
  const vibOn = Math.min(0.18, n.dur * 0.4) * SR;
  const vibFull = Math.max(vibOn + 1, Math.min(0.5, n.dur * 0.8) * SR);
  const hp = new Biquad('highpass', 230, 0.7);
  const nasal = new Biquad('peaking', 1350, 1.4, 9);
  const bite = new Biquad('peaking', 2900, 2, 4);
  const lp = new Biquad('lowpass', 4300, 0.6);
  let env = 0;
  let scoop = -0.045;
  let p1 = 0;
  let p2 = 0.37;
  let vph = 0;
  for (let i = 0; i < total; i++) {
    if (i < atkN) env = (peak * i) / atkN;
    else if (i < relAt) env += (peak * 0.86 - env) * kSus;
    else {
      env -= env * kRel;
      if (env < 1e-5) break;
    }
    scoop -= scoop * kScoop;
    vph += 5.7 / SR;
    const vd = i > vibOn ? 0.008 * Math.min(1, (i - vibOn) / (vibFull - vibOn)) : 0;
    const f = f0 * (1 + scoop + vd * sinP(vph));
    const dt1 = f / SR;
    const dt2 = (f * 1.0035) / SR;
    p1 += dt1;
    p1 -= Math.floor(p1);
    p2 += dt2;
    p2 -= Math.floor(p2);
    const saw1 = 2 * p1 - 1 - blep(p1, dt1);
    const saw2 = 2 * p2 - 1 - blep(p2, dt2);
    let p3 = p1 + 0.5;
    p3 -= Math.floor(p3);
    const sq = (p1 < 0.5 ? 1 : -1) + blep(p1, dt1) - blep(p3, dt1);
    const x = 0.6 * saw1 + 0.4 * saw2 + 0.14 * sq;
    put(o, s0 + i, env * lp.run(bite.run(nasal.run(hp.run(x)))));
  }
}

export function santoorStrike(o: Out, s0: number, f: number, vel: number, taus = 7) {
  const a = 0.3 * vel;
  modal(o, s0, f, a * 0.7, 0.42, 0.004, taus);
  modal(o, s0, f * 1.0016, a * 0.5, 0.38, 0.004, taus);
  modal(o, s0, f * 2.004, a * 0.28, 0.26, 0.003, taus);
  modal(o, s0, f * 3.01, a * 0.14, 0.11, 0.002, taus);
  modal(o, s0, f * 4.2, a * 0.06, 0.05, 0.002, taus);
}

export function santoor(n: ScoreNote, o: Out) {
  const f = mtof(n.midi);
  if (n.dur < 0.8) {
    santoorStrike(o, Math.round(n.time * SR), f, n.vel);
    return;
  }
  // Long notes: the santoor player's tremolo of quick, softening strokes.
  const step = 0.115;
  const last = n.time + n.dur - 0.06;
  let i = 0;
  for (let t = n.time; t < last; t += step, i++) {
    const v = n.vel * (i === 0 ? 1 : Math.max(0.45, 0.78 - i * 0.025)) * (i % 2 ? 0.88 : 1);
    // Overlapping strokes mask each other's far tail, so they ring a little shorter.
    santoorStrike(o, Math.round(t * SR), f, v, i === 0 ? 7 : 5);
  }
}

export function bell(n: ScoreNote, o: Out) {
  const f = mtof(n.midi);
  const s0 = Math.round(n.time * SR);
  const v = n.vel;
  const parts: [number, number, number][] = [
    [1, 0.42, 1.1],
    [1.0028, 0.2, 1.0],
    [2.0, 0.2, 0.8],
    [2.76, 0.26, 0.6],
    [4.07, 0.11, 0.35],
    [5.4, 0.07, 0.2],
  ];
  for (const [r, a, tau] of parts) modal(o, s0, f * r, a * v, tau, 0.002);
}

export function bowl(n: ScoreNote, o: Out) {
  const f = mtof(n.midi);
  const s0 = Math.round(n.time * SR);
  const v = n.vel;
  const parts: [number, number, number][] = [
    [1, 0.36, 3.0],
    [2.71, 0.16, 1.6],
    [5.15, 0.07, 0.8],
  ];
  for (const [r, a, tau] of parts) {
    modal(o, s0, f * r, a * v, tau, 0.03);
    // A slightly detuned twin gives the slow "wah-wah" beat of a real bowl.
    modal(o, s0, f * r + 0.7, a * v * 0.8, tau, 0.03);
  }
}

/** Karplus-Strong string with a fractional-delay tuner and a buzzy bridge. */
export function ksString(o: Out, s0: number, f: number, amp: number, lenSec: number, t60: number, rnd: Rnd) {
  const bright = 0.3;
  const period = SR / f;
  const L = Math.max(2, Math.floor(period - bright - 0.1));
  const d = period - bright - L;
  const C = (1 - d) / (1 + d);
  const loss = Math.pow(10, (-3 * (1 / f)) / t60);
  const line = new Float32Array(L);
  let lp = 0;
  for (let i = 0; i < L; i++) {
    lp += (rnd() * 2 - 1 - lp) * 0.55;
    line[i] = lp;
  }
  const n = Math.min(Math.round(lenSec * SR), o.L.length - s0);
  const fadeN = Math.round(0.3 * SR);
  let p = 0;
  let prev = 0;
  let apX = 0;
  let apY = 0;
  let lastOut = 0;
  for (let i = 0; i < n; i++) {
    const x = line[p];
    const avg = (1 - bright) * x + bright * prev;
    prev = x;
    const ap = C * avg + apX - C * apY;
    apX = avg;
    apY = ap;
    line[p] = ap * loss;
    p = p + 1 === L ? 0 : p + 1;
    // First-difference boost: the jawari's bright buzz.
    const y = x + 0.35 * (x - lastOut);
    lastOut = x;
    const fade = i > n - fadeN ? (n - i) / fadeN : 1;
    put(o, s0 + i, y * amp * fade);
  }
}

export function tanpura(n: ScoreNote, o: Out, rnd: Rnd) {
  const f = mtof(n.midi);
  const s0 = Math.round(n.time * SR);
  const len = n.dur + 0.6;
  ksString(o, s0, f, 0.3 * n.vel, len, 5, rnd);
  ksString(o, s0, f * 1.0018, 0.22 * n.vel, len, 5, rnd);
}

export function pad(n: ScoreNote, o: Out) {
  const f = mtof(n.midi);
  const s0 = Math.round(n.time * SR);
  const onN = Math.round(n.dur * SR);
  const total = Math.min(onN + Math.round(1.8 * SR), o.L.length - s0);
  const atkN = Math.min(0.6, n.dur * 0.3) * SR;
  const peak = 0.065 * n.vel;
  const kRel = k(0.35);
  const lpA = k(1 / (TWO_PI * 1100));
  let env = 0;
  let l1 = 0;
  let l2 = 0;
  let p1 = 0;
  let p2 = 0.5;
  let p3 = 0;
  const dt1 = (f * 0.9965) / SR;
  const dt2 = (f * 1.0035) / SR;
  for (let i = 0; i < total; i++) {
    if (i < atkN) env = (peak * i) / atkN;
    else if (i < onN) env = peak;
    else {
      env -= env * kRel;
      if (env < 1e-5) break;
    }
    p1 += dt1;
    p1 -= Math.floor(p1);
    p2 += dt2;
    p2 -= Math.floor(p2);
    p3 += f / 2 / SR;
    const x = 0.5 * (2 * p1 - 1 - blep(p1, dt1)) + 0.5 * (2 * p2 - 1 - blep(p2, dt2)) + 0.3 * sinP(p3);
    l1 += (x - l1) * lpA;
    l2 += (l1 - l2) * lpA;
    put(o, s0 + i, env * l2);
  }
}

export function bass(n: ScoreNote, o: Out) {
  const f = mtof(n.midi);
  const s0 = Math.round(n.time * SR);
  const onN = Math.round(n.dur * SR);
  const total = Math.min(onN + Math.round(0.4 * SR), o.L.length - s0);
  const atkN = 0.008 * SR;
  const kDec = k(0.12);
  const kRel = k(0.05);
  let env = 0;
  let ph = 0;
  for (let i = 0; i < total; i++) {
    if (i < atkN) env = (0.42 * n.vel * i) / atkN;
    else if (i < onN) env += (0.24 * n.vel - env) * kDec;
    else {
      env -= env * kRel;
      if (env < 1e-5) break;
    }
    ph += f / SR;
    put(o, s0 + i, env * (sinP(ph) + 0.12 * sinP(3 * ph)));
  }
}

export function dha(n: ScoreNote, o: Out, rnd: Rnd) {
  const s0 = Math.round(n.time * SR);
  const total = Math.min(Math.round(0.9 * SR), o.L.length - s0);
  const kDec = k(0.17);
  const kClick = k(0.015);
  const lpA = k(1 / (TWO_PI * 1500));
  const atkN = 0.003 * SR;
  let env = 0;
  let click = 0.25 * n.vel;
  let lp = 0;
  let ph = 0;
  for (let i = 0; i < total; i++) {
    const t = i / SR;
    if (i < atkN) env = (0.75 * n.vel * i) / atkN;
    else env -= env * kDec;
    ph += (68 + 82 * Math.exp(-t / 0.06)) / SR;
    lp += (rnd() * 2 - 1 - lp) * lpA;
    click -= click * kClick;
    put(o, s0 + i, env * sinP(ph) + click * lp);
  }
}

export function na(n: ScoreNote, o: Out, rnd: Rnd) {
  let f = mtof(n.midi);
  while (f < 260) f *= 2;
  while (f > 520) f /= 2;
  const s0 = Math.round(n.time * SR);
  const v = n.vel;
  modal(o, s0, f, 0.3 * v, 0.16, 0.002);
  modal(o, s0, f * 2, 0.14 * v, 0.1, 0.002);
  modal(o, s0, f * 2.98, 0.07 * v, 0.06, 0.002);
  noiseHit(o, s0, new Biquad('bandpass', 3200, 1.2), 0.18 * v * 3, 0.012, 0.1, rnd);
}

export function noiseHit(o: Out, s0: number, filter: Biquad, amp: number, tau: number, lenSec: number, rnd: Rnd, attack = 0) {
  const n = Math.min(Math.round(lenSec * SR), o.L.length - s0);
  const kD = k(tau);
  const atkN = attack * SR;
  let env = amp;
  for (let i = 0; i < n; i++) {
    let e: number;
    if (i < atkN) e = (amp * i) / atkN;
    else {
      env -= env * kD;
      e = env;
    }
    put(o, s0 + i, e * filter.run(rnd() * 2 - 1));
  }
}

function clap(n: ScoreNote, o: Out, rnd: Rnd) {
  const s0 = Math.round(n.time * SR);
  const total = Math.min(Math.round(0.4 * SR), o.L.length - s0);
  const bp = new Biquad('bandpass', 1500, 0.9);
  const hp = new Biquad('highpass', 700, 0.7);
  const v = n.vel * 2.2;
  for (let i = 0; i < total; i++) {
    const t = i / SR;
    let e: number;
    if (t < 0.033) {
      const burst = t % 0.011;
      e = 0.5 * Math.exp(-burst / 0.004);
    } else {
      e = 0.42 * Math.exp(-(t - 0.033) / 0.05);
    }
    put(o, s0 + i, e * v * hp.run(bp.run(rnd() * 2 - 1)));
  }
}

export function shaker(n: ScoreNote, o: Out, rnd: Rnd) {
  noiseHit(o, Math.round(n.time * SR), new Biquad('highpass', 5500, 0.7), 0.12 * n.vel, 0.022, 0.2, rnd, 0.008);
}

export function manjira(n: ScoreNote, o: Out, rnd: Rnd) {
  const s0 = Math.round(n.time * SR);
  const v = n.vel;
  const parts: [number, number, number][] = [
    [2637, 0.06, 0.45],
    [3951, 0.05, 0.35],
    [5274, 0.035, 0.25],
    [6645, 0.02, 0.18],
  ];
  for (const [f, a, tau] of parts) modal(o, s0, f, a * v, tau, 0.001);
  noiseHit(o, s0, new Biquad('highpass', 7000, 0.7), 0.05 * v, 0.02, 0.15, rnd);
}

/** Concert harp: a soft finger pluck, upper partials gone before the note is. */
export function harp(n: ScoreNote, o: Out) {
  const f = mtof(n.midi);
  const s0 = Math.round(n.time * SR);
  const ring = 1.5 * Math.pow(262 / f, 0.35);
  for (let h = 1; h <= 8; h++) modal(o, s0, f * h * (1 + 0.00006 * h * h), (0.42 * n.vel) / Math.pow(h, 1.35), ring / Math.pow(h, 0.75), 0.003, 6);
  modal(o, s0, f * 1.0012, 0.2 * n.vel, ring * 0.9, 0.004, 6);
}

/** Felt piano: three slightly stretched strings a note, a quiet hammer, bass notes ring longer. */
function piano(n: ScoreNote, o: Out, rnd: Rnd) {
  const f = mtof(n.midi);
  const s0 = Math.round(n.time * SR);
  const ring = 1.7 * Math.pow(262 / f, 0.5);
  const amps = [1, 0.52, 0.3, 0.17, 0.11, 0.06, 0.035];
  amps.forEach((a, i) => {
    const h = i + 1;
    const fh = f * h * Math.sqrt(1 + 0.0004 * h * h);
    const v = 0.3 * a * Math.pow(n.vel, 1 + h * 0.12);
    modal(o, s0, fh, v * 0.6, ring / Math.pow(h, 0.6), 0.006, 6);
    modal(o, s0, fh * 1.0007, v * 0.45, (ring * 0.45) / Math.pow(h, 0.6), 0.006, 6);
  });
  noiseHit(o, s0, new Biquad('lowpass', 520, 0.7), 0.12 * n.vel, 0.018, 0.09, rnd, 0.002);
}

/** Rosewood marimba bar: fundamental, the tuned fourth harmonic and the mallet. */
function marimba(n: ScoreNote, o: Out, rnd: Rnd) {
  const f = mtof(n.midi);
  const s0 = Math.round(n.time * SR);
  const ring = 0.34 * Math.pow(523 / f, 0.7);
  modal(o, s0, f, 0.62 * n.vel, ring, 0.002);
  modal(o, s0, f * 3.93, 0.16 * n.vel, ring * 0.28, 0.001);
  modal(o, s0, f * 9.6, 0.05 * n.vel, ring * 0.1, 0.001);
  noiseHit(o, s0, new Biquad('bandpass', 1400, 0.8), 0.22 * n.vel, 0.006, 0.05, rnd);
}

/** Small glass or metal bar (wind chime, celesta). */
function crystal(n: ScoreNote, o: Out) {
  const f = mtof(n.midi);
  const s0 = Math.round(n.time * SR);
  const ring = 1.1 * Math.pow(1047 / f, 0.35);
  modal(o, s0, f, 0.34 * n.vel, ring, 0.002);
  modal(o, s0, f * 1.0022, 0.24 * n.vel, ring * 0.95, 0.002);
  modal(o, s0, f * 2.76, 0.08 * n.vel, ring * 0.45, 0.001);
  modal(o, s0, f * 4.02, 0.06 * n.vel, ring * 0.28, 0.001);
  modal(o, s0, f * 5.4, 0.03 * n.vel, ring * 0.14, 0.001);
}

// ── Mix layout per voice: [bus gain key, pan, reverb send] ──────────────────

type BusKey = 'lead' | 'tanpura' | 'pad' | 'bass' | 'perc' | 'bell';

const VOICE_MIX: Record<Exclude<ScoreNote['voice'], 'bansuri' | 'shehnai'>, [BusKey, number, number]> = {
  santoor: ['lead', 0.05, 0.3],
  bell: ['bell', 0.25, 0.5],
  bowl: ['bell', -0.15, 0.5],
  tanpura: ['tanpura', -0.3, 0.35],
  pad: ['pad', 0, 0.4],
  bass: ['bass', 0, 0.05],
  dha: ['perc', 0, 0.12],
  na: ['perc', 0.15, 0.12],
  clap: ['perc', 0, 0.15],
  shaker: ['perc', 0.35, 0.1],
  manjira: ['perc', -0.35, 0.15],
  harp: ['lead', -0.08, 0.35],
  piano: ['lead', 0, 0.3],
  marimba: ['lead', 0.06, 0.22],
  crystal: ['lead', 0.12, 0.45],
};

function busGain(def: OriginalTrackDef, bus: BusKey): number {
  switch (bus) {
    case 'lead':
      return def.leadGain;
    case 'tanpura':
      return 0.5;
    case 'pad':
      return 0.55;
    case 'bass':
      return 0.7;
    case 'perc':
      return 0.65;
    default:
      return 0.5;
  }
}

// ── Freeverb-style hall ─────────────────────────────────────────────────────

export function hallReverb(S: Float32Array, L: Float32Array, R: Float32Array, wet: number) {
  const scale = SR / 44100;
  const combT = [1116, 1188, 1277, 1356, 1422, 1491, 1557, 1617].map((x) => Math.round(x * scale));
  const apT = [556, 441, 341, 225].map((x) => Math.round(x * scale));
  const spread = Math.round(23 * scale);
  const room = 0.84;
  const damp = 0.3;
  const input = 0.015;
  const n = S.length;
  const acc = new Float32Array(n);
  // Each filter runs over the whole buffer in its own tight loop (same result, much faster).
  for (const [ch, off] of [
    [L, 0],
    [R, spread],
  ] as [Float32Array, number][]) {
    acc.fill(0);
    for (const t of combT) {
      const len = t + off;
      const buf = new Float32Array(len);
      let idx = 0;
      let store = 0;
      for (let i = 0; i < n; i++) {
        const y = buf[idx];
        store = y * (1 - damp) + store * damp;
        buf[idx] = S[i] * input + store * room;
        idx = idx + 1 === len ? 0 : idx + 1;
        acc[i] += y;
      }
    }
    for (const t of apT) {
      const len = t + off;
      const buf = new Float32Array(len);
      let idx = 0;
      for (let i = 0; i < n; i++) {
        const b = buf[idx];
        const x = acc[i];
        buf[idx] = x + b * 0.5;
        idx = idx + 1 === len ? 0 : idx + 1;
        acc[i] = b - x;
      }
    }
    for (let i = 0; i < n; i++) ch[i] += acc[i] * wet;
  }
}

/** Soft compressor whose detector starts from the loop's own end, so the seam stays smooth. */
function glueCompress(L: Float32Array, R: Float32Array) {
  let peak = 0;
  for (let i = 0; i < L.length; i++) peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
  if (peak <= 0) return;
  const pre = 1 / peak;
  const att = Math.exp(-1 / (0.005 * SR));
  const rel = Math.exp(-1 / (0.2 * SR));
  const thr = 0.35;
  const ratio = 3;
  let env = 0;
  const detect = (i: number) => {
    const x = Math.max(Math.abs(L[i]), Math.abs(R[i])) * pre;
    env = x > env ? att * env + (1 - att) * x : rel * env + (1 - rel) * x;
  };
  for (let i = Math.max(0, L.length - SR); i < L.length; i++) detect(i);
  for (let i = 0; i < L.length; i++) {
    detect(i);
    const gain = env > thr ? (thr * Math.pow(env / thr, 1 / ratio)) / env : 1;
    L[i] *= pre * gain;
    R[i] *= pre * gain;
  }
}

// ── Render ──────────────────────────────────────────────────────────────────

export interface RenderedTrack {
  channels: Float32Array[];
  sampleRate: number;
  loopSec: number;
}

/** Lets the page breathe between chunks of work (MessageChannel is not throttled like timers). */
export const yieldToUi = () =>
  new Promise<void>((resolve) => {
    if (typeof MessageChannel === 'function') {
      const ch = new MessageChannel();
      ch.port1.onmessage = () => {
        ch.port1.close();
        resolve();
      };
      ch.port2.postMessage(0);
    } else {
      setTimeout(resolve, 0);
    }
  });

export async function renderOriginalTrack(def: OriginalTrackDef): Promise<RenderedTrack> {
  const score = buildOriginalScore(def);
  const loopLen = Math.round(score.loopSec * SR);
  const fullLen = loopLen + Math.round(TAIL_SEC * SR);
  const base = { L: new Float32Array(fullLen), R: new Float32Array(fullLen), S: new Float32Array(fullLen) };

  let seed = 1;
  for (let i = 0; i < def.id.length; i++) seed = (seed * 31 + def.id.charCodeAt(i)) >>> 0;
  const rnd: Rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  const outs = new Map<string, Out>();
  const outOf = (voice: ScoreNote['voice']): Out => {
    let o = outs.get(voice);
    if (!o) {
      const [bus, pan, send] = voice === 'bansuri' || voice === 'shehnai' ? (['lead', 0, 0.3] as [BusKey, number, number]) : VOICE_MIX[voice];
      const level = def.second && voice === def.second.voice && voice !== def.lead ? def.second.gain : busGain(def, bus);
      o = outFor(base, level, pan, send);
      outs.set(voice, o);
    }
    return o;
  };

  let done = 0;
  for (const n of score.notes) {
    const o = outOf(n.voice);
    switch (n.voice) {
      case 'bansuri':
        bansuri(n, o, rnd);
        break;
      case 'shehnai':
        shehnai(n, o);
        break;
      case 'santoor':
        santoor(n, o);
        break;
      case 'bell':
        bell(n, o);
        break;
      case 'bowl':
        bowl(n, o);
        break;
      case 'tanpura':
        tanpura(n, o, rnd);
        break;
      case 'pad':
        pad(n, o);
        break;
      case 'bass':
        bass(n, o);
        break;
      case 'dha':
        dha(n, o, rnd);
        break;
      case 'na':
        na(n, o, rnd);
        break;
      case 'clap':
        clap(n, o, rnd);
        break;
      case 'shaker':
        shaker(n, o, rnd);
        break;
      case 'manjira':
        manjira(n, o, rnd);
        break;
      case 'harp':
        harp(n, o);
        break;
      case 'piano':
        piano(n, o, rnd);
        break;
      case 'marimba':
        marimba(n, o, rnd);
        break;
      case 'crystal':
        crystal(n, o);
        break;
    }
    if (++done % 40 === 0) await yieldToUi();
  }
  await yieldToUi();
  hallReverb(base.S, base.L, base.R, 2.6);
  await yieldToUi();

  // Fold the tail onto the start: the loop then joins without a gap or click.
  const channels = [base.L, base.R].map((src) => {
    const out = src.slice(0, loopLen);
    for (let i = loopLen; i < src.length; i++) out[(i - loopLen) % loopLen] += src[i];
    return out;
  });
  glueCompress(channels[0], channels[1]);
  // Same loudness for every tune (about −15 dB RMS); the rare peak above 0.85 is rounded off softly.
  let sum = 0;
  for (const c of channels) for (let i = 0; i < c.length; i++) sum += c[i] * c[i];
  const rms = Math.sqrt(sum / (channels.length * loopLen));
  const gain = rms > 0 ? TARGET_RMS / rms : 1;
  for (const c of channels) {
    for (let i = 0; i < c.length; i++) {
      const x = c[i] * gain;
      const ax = Math.abs(x);
      c[i] = ax > 0.85 ? Math.sign(x) * (0.85 + 0.13 * Math.tanh((ax - 0.85) / 0.13)) : x;
    }
  }
  return { channels, sampleRate: SR, loopSec: score.loopSec };
}

/** 16-bit PCM WAV (interleaved). */
export function encodeWav(channels: Float32Array[], sampleRate: number): ArrayBuffer {
  const numCh = channels.length;
  const len = channels[0]?.length ?? 0;
  const dataBytes = len * numCh * 2;
  const buf = new ArrayBuffer(44 + dataBytes);
  const v = new DataView(buf);
  const str = (off: number, s: string) => {
    for (let i = 0; i < s.length; i++) v.setUint8(off + i, s.charCodeAt(i));
  };
  str(0, 'RIFF');
  v.setUint32(4, 36 + dataBytes, true);
  str(8, 'WAVE');
  str(12, 'fmt ');
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, numCh, true);
  v.setUint32(24, sampleRate, true);
  v.setUint32(28, sampleRate * numCh * 2, true);
  v.setUint16(32, numCh * 2, true);
  v.setUint16(34, 16, true);
  str(36, 'data');
  v.setUint32(40, dataBytes, true);
  let off = 44;
  for (let i = 0; i < len; i++) {
    for (let ch = 0; ch < numCh; ch++) {
      const s = Math.max(-1, Math.min(1, channels[ch][i]));
      v.setInt16(off, s < 0 ? s * 0x8000 : s * 0x7fff, true);
      off += 2;
    }
  }
  return buf;
}

const urlCache = new Map<string, Promise<string | null>>();

/** Blob URL of an original tune, rendered once per session. Null if it cannot be made here. */
export function getOriginalTrackUrl(trackId: string): Promise<string | null> {
  const def = getOriginalTrackDef(trackId);
  return def ? getRenderedTuneUrl(def) : Promise.resolve(null);
}

/** Blob URL of any tune written in the sargam format (e.g. the ringtone tunes), rendered once per session. */
export function getRenderedTuneUrl(def: OriginalTrackDef): Promise<string | null> {
  if (typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function' || typeof Blob === 'undefined') {
    return Promise.resolve(null);
  }
  let p = urlCache.get(def.id);
  if (!p) {
    p = renderOriginalTrack(def)
      .then((r) => URL.createObjectURL(new Blob([encodeWav(r.channels, r.sampleRate)], { type: 'audio/wav' })))
      .catch(() => {
        urlCache.delete(def.id);
        return null;
      });
    urlCache.set(def.id, p);
  }
  return p;
}

let silentWavUrl: string | null = null;

/** A tiny silent clip, played inside the tap so the phone lets the tune start once it is ready. */
export function getSilentWavDataUrl(): string {
  if (!silentWavUrl) {
    const bytes = new Uint8Array(encodeWav([new Float32Array(400)], 8000));
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    silentWavUrl = `data:audio/wav;base64,${typeof btoa === 'function' ? btoa(bin) : ''}`;
  }
  return silentWavUrl;
}
