// The music under the recited mantras (Jap Mala), played by the app's own instruments.
//   npx vite-node scripts/mantra-music/music.ts -- <folder>     writes <style>.f32 (stereo, 32 kHz) and prints the map
// Everything is tuned to the Sa of the recorded voice (169.6 Hz). A style is a handful of strips of eight beats that
// fit together in any order: core/audio/mantraPlayer.ts lays them under one japa after another, always a little
// differently, so 1008 japa have no seam and no short loop. Every strip holds its own echo after its end.
import fs from 'node:fs';
import { Biquad, bell, bowl, dha, hallReverb, harp, ksString, manjira, na, outFor, put, santoor, sinP, tanpura, type Out } from '../../src/core/audio/originalMusicSynth';

const SR = 32000;
const SA = 169.6;
const M0 = 69 + 12 * Math.log2(SA / 440);
const TAIL = 2.6;
let sd = 7;
const rnd = () => (sd = (sd * 1664525 + 1013904223) >>> 0) / 4294967296;
const hz = (s: number) => SA * Math.pow(2, s / 12);

type Base = { L: Float32Array; R: Float32Array; S: Float32Array };
type Phrase = [number, number][];
const nt = (t: number, s: number, vel: number, dur = 0.5) => ({ voice: 'bell' as const, time: t, dur, midi: M0 + s, vel });

/** A whole flute phrase on one breath: the pitch slides from note to note, with small touches of the note above. */
function flute(o: Out, t0: number, notes: Phrase, vel: number) {
  const len = notes.reduce((a, n) => a + n[1], 0);
  const n = Math.round((len + 0.5) * SR);
  const s0 = Math.round(t0 * SR);
  const starts: number[] = [];
  let c = 0;
  for (const x of notes) {
    starts.push(c);
    c += x[1];
  }
  const br = new Biquad('bandpass', hz(notes[0][0]) * 2.1, 0.8);
  const air = new Biquad('highpass', 3200, 0.7);
  let ph = 0, vph = rnd(), p = notes[0][0] - 0.35, env = 0, k = 0, dip = 0;
  for (let i = 0; i < n && s0 + i < o.L.length; i++) {
    const t = i / SR;
    while (k + 1 < notes.length && t >= starts[k + 1]) {
      k++;
      dip = 0.22;
    }
    const inNote = t - starts[k];
    const d = notes[k][1];
    let goal = notes[k][0];
    if (inNote < 0.055 && k > 0 && notes[k][0] < notes[k - 1][0] && d > 0.6) goal += 1.6;
    p += (goal - p) * (1 - Math.exp(-1 / (SR * (d > 0.8 ? 0.045 : 0.022))));
    dip *= 1 - 1 / (SR * 0.06);
    const vib = d > 0.7 && inNote > 0.35 ? Math.min(1, (inNote - 0.35) / 0.7) : 0;
    vph += (4.6 + 0.5 * vib) / SR;
    const shape = Math.min(1, t / 0.12) * (t > len ? Math.exp(-(t - len) / 0.11) : 1) * (0.86 + 0.14 * Math.sin((Math.PI * t) / len));
    env += (shape * (1 - dip) - env) * 0.004;
    ph += hz(p + 0.16 * vib * sinP(vph)) / SR;
    const w = rnd() * 2 - 1;
    const a = env * vel;
    put(o, s0 + i, a * (1 + 0.1 * vib * sinP(vph + 0.2)) * (0.3 * sinP(ph) + (0.05 + 0.05 * a) * sinP(2 * ph) + 0.03 * sinP(3 * ph) + 0.008 * sinP(4 * ph)) + a * (0.055 * br.run(w) + 0.006 * air.run(w)));
  }
}

/** Bowed strings, many players: soft, wide, swelling with the phrase. */
function strings(b: Base, t0: number, dur: number, semis: number[], vel: number, bright = 1100, att = 1.2, rel = 1.6) {
  const n = Math.round((dur + rel * 2) * SR);
  const s0 = Math.round(t0 * SR);
  for (const s of semis) {
    for (let v = 0; v < 5; v++) {
      const o = outFor(b, (0.034 * vel) / (1 + Math.max(0, s) * 0.02), (v - 2) * 0.38, 0.55);
      const f = hz(s) * (1 + (v - 2) * 0.0022 + (rnd() - 0.5) * 0.0012);
      let ph = rnd(), vp = rnd(), l1 = 0, l2 = 0;
      const vr = 4.4 + rnd() * 1.3;
      for (let i = 0; i < n && s0 + i < o.L.length; i++) {
        const t = i / SR;
        const e = (t < dur ? 1 - Math.exp(-t / (att * 0.5)) : (1 - Math.exp(-dur / (att * 0.5))) * Math.exp(-(t - dur) / (rel * 0.5))) * Math.min(1, (dur + rel * 2 - t) / 0.8);
        vp += vr / SR;
        const dt = (f * (1 + 0.0028 * sinP(vp))) / SR;
        ph += dt;
        ph -= Math.floor(ph);
        let x = 2 * ph - 1;
        if (ph < dt) {
          const q = ph / dt;
          x -= q + q - q * q - 1;
        } else if (ph > 1 - dt) {
          const q = (ph - 1) / dt;
          x -= q * q + q + q + 1;
        }
        const c = 1 - Math.exp((-6.2832 * bright * (0.55 + 0.45 * e)) / SR);
        l1 += (x - l1) * c;
        l2 += (l1 - l2) * c;
        put(o, s0 + i, l2 * e);
      }
    }
  }
}

/** Low temple drum, felt more than heard. */
function drum(o: Out, t0: number, vel: number, f = 62) {
  let ph = 0;
  const s0 = Math.round(t0 * SR);
  const lp = new Biquad('lowpass', 420, 0.7);
  for (let i = 0; i < SR * 1.6 && s0 + i < o.L.length; i++) {
    const t = i / SR;
    ph += (f * (1 + 0.55 * Math.exp(-t / 0.035))) / SR;
    put(o, s0 + i, vel * (0.8 * sinP(ph) * Math.exp(-t / 0.42) + 0.5 * lp.run(rnd() * 2 - 1) * Math.exp(-t / 0.018)) * Math.min(1, t / 0.003));
  }
}

/** Veena: a plucked string with weight. */
function veena(o: Out, t: number, s: number, v: number, d = 1.6) {
  ksString(o, Math.round(t * SR), hz(s), 0.34 * v, d, 3.2, rnd);
  ksString(o, Math.round(t * SR), hz(s) * 1.0013, 0.2 * v, d, 3, rnd);
}

/** What a strip writes with: times in beats. */
class Desk {
  constructor(readonly m: Base, readonly B: number) {}
  tan(from: number, to: number, g: number) {
    const o = outFor(this.m, g, -0.25, 0.4);
    for (let b = from; b < to; b += 4) [-5, 0, 0, -12].forEach((s, i) => tanpura({ ...nt((b + i) * this.B, s, i ? 0.5 : 0.6), dur: 3.4 }, o, rnd));
  }
  str(list: [number, number, number[], number][], bright: number, att = 1.2) {
    for (const [b, d, c, v] of list) strings(this.m, b * this.B, d * this.B, c, v, bright, att);
  }
  flute(b: number, ns: Phrase, v: number) {
    flute(outFor(this.m, 0.56, 0.14, 0.55), b * this.B, ns.map(([s, d]) => [s, d * this.B]), v);
  }
  arp(kind: 'harp' | 'santoor', at: number, step: number, ss: number[], v: number) {
    const o = outFor(this.m, 0.8, kind === 'harp' ? -0.3 : 0.3, 0.45);
    ss.forEach((s, i) => (kind === 'harp' ? harp : santoor)({ ...nt(Math.max(0, (at + i * step) * this.B + (rnd() - 0.5) * 0.012), s, v * (i % 4 === 0 ? 1 : 0.72) * (0.94 + rnd() * 0.12)) }, o));
  }
  veena(b: number, ns: Phrase, v: number) {
    const o = outFor(this.m, 0.62, -0.28, 0.3);
    let t = b;
    for (const [s, d] of ns) {
      veena(o, t * this.B, s, v * (0.92 + rnd() * 0.14), Math.max(1, d * this.B + 0.7));
      t += d;
    }
  }
  bell(b: number, v: number, s = 24) {
    bell(nt(b * this.B, s, v, 4), outFor(this.m, s < 20 ? 0.5 : 0.32, s < 20 ? 0 : 0.3, 0.85));
  }
  bowl(b: number, s = 0, v = 0.5) {
    bowl(nt(b * this.B, s, v), outFor(this.m, 0.38, -0.22, 0.65));
  }
  drum(b: number, v: number, f = 62) {
    drum(outFor(this.m, 0.42, 0, 0.35), b * this.B, v, f);
  }
  taal(full: boolean) {
    const dh = outFor(this.m, 0.34, 0.05, 0.25);
    const nn = outFor(this.m, 0.24, 0.2, 0.3);
    const mj = outFor(this.m, 0.2, -0.35, 0.4);
    for (let b = 0; b < 8; b += 4) {
      dha(nt(b * this.B, 0, full ? 0.8 : 0.55), dh, rnd);
      if (full) {
        dha(nt((b + 2.5) * this.B, 0, 0.55), dh, rnd);
        for (const [x, y] of [[1, 0.5], [1.5, 0.32], [2, 0.4], [3, 0.55], [3.5, 0.32]]) na(nt((b + x) * this.B + (rnd() - 0.5) * 0.01, 0, y), nn, rnd);
      } else na(nt((b + 2) * this.B, 0, 0.35), nn, rnd);
      for (const x of full ? [1, 3] : [3]) manjira(nt((b + x) * this.B, 24, 0.5), mj, rnd);
    }
  }
}

type Strip = { beats: number; tail?: number; play: (d: Desk) => void };
/** `level`: loudness of the bed in dB, so that the voice stands about 10 dB above it. */
interface Style { beat: number; level: number; strips: Record<string, Strip> }
const eight = (play: (d: Desk) => void): Strip => ({ beats: 8, play });
const answer = (ns: Phrase, v = 0.5): Strip => ({ beats: ns.reduce((a, n) => a + n[1], 0), tail: 1.8, play: (d) => d.flute(0, ns, v) });

export const STYLES: Record<string, Style> = {
  // Dawn: Bhupali (S R G P D). Flute, santoor like first light, strings.
  bhor: {
    beat: 0.96,
    level: -24,
    strips: {
      intro: eight((d) => {
        d.tan(0, 8, 0.3);
        d.str([[0, 8, [-12, -5, 0], 0.55]], 800);
        d.flute(1, [[7, 0.5], [9, 0.5], [12, 1.5], [9, 0.5], [7, 1.6]], 0.75);
        for (const b of [2, 4, 6]) d.arp('santoor', b + 1, 0.5, [12, 16, 19, 21].slice(0, 2 + (b % 4)), 0.42);
        d.bell(0, 0.5);
      }),
      base1: eight((d) => {
        d.tan(0, 8, 0.3);
        d.str([[0, 4, [-12, -5, 0], 0.7], [4, 4, [-12, -5, 0, 7], 0.75]], 1000);
        d.bowl(0);
      }),
      base2: eight((d) => {
        d.tan(0, 8, 0.3);
        d.str([[0, 2.6, [-3, 0, 4], 0.75], [2.6, 2.6, [-5, 2, 7], 0.75], [5.2, 2.8, [-12, -5, 0, 7], 0.7]], 1050);
      }),
      fig1: eight((d) => { for (const b of [0, 2, 4, 6]) d.arp('santoor', b + 1, 0.5, [12, 7], 0.3); }),
      fig2: eight((d) => { for (const b of [0, 4]) d.arp('santoor', b, 0.5, b ? [19, 16, 14, 12, 9, 7] : [7, 9, 12, 16, 19, 21], 0.26); }),
      fig3: eight((d) => { for (const b of [0, 4]) d.arp('harp', b, 1, b ? [-5, 2, 7, 14] : [0, 7, 12, 16], 0.4); }),
      ans1: answer([[4, 0.4], [7, 1]], 0.55),
      ans2: answer([[9, 0.33], [7, 0.33], [4, 0.8]]),
      ans3: answer([[7, 0.4], [9, 0.9]], 0.55),
      rest: eight((d) => {
        d.tan(0, 8, 0.3);
        d.str([[0, 2.6, [-3, 0, 4, 9], 0.85], [2.6, 2.6, [-5, 2, 7], 0.85], [5.2, 2.8, [-12, -5, 0, 7], 0.8]], 1150);
        d.flute(0.4, [[2, 0.4], [4, 0.5], [7, 1.1], [9, 0.5], [12, 1.4], [14, 0.4], [12, 0.9], [9, 0.4], [7, 1.2]], 0.8);
        for (const b of [0, 2, 4]) d.arp('santoor', b + 1, 0.5, [12, 16, 19, 21].slice(0, 2 + (b % 4)), 0.4);
        d.bell(0, 0.4);
      }),
      outro: { beats: 11, tail: 4, play: (d) => {
        d.tan(0, 8, 0.3);
        d.str([[0, 2, [-3, 0, 4, 9], 0.85], [2, 2, [-5, 2, 7], 0.85], [4, 6, [-12, -5, 0, 4], 0.85]], 1150);
        d.flute(0, [[7, 0.5], [9, 0.5], [12, 1.2], [16, 1.3], [14, 0.4], [12, 0.5], [9, 0.6], [7, 1.6], [4, 0.5], [2, 0.5], [0, 2.4]], 0.8);
        d.arp('santoor', 1, 0.5, [12, 16, 19, 21], 0.42);
        d.bell(2.5, 0.5);
        d.bowl(6);
      } },
    },
  },
  // Temple: Bhairav (S r G m P d N). Great bell, bowls, a drum like a heartbeat, low flute.
  mandir: {
    beat: 1,
    level: -23,
    strips: {
      intro: eight((d) => {
        d.tan(0, 8, 0.34);
        d.str([[0, 8, [-12, -5], 0.7]], 850);
        d.bell(0, 0.8, 0);
        d.bell(0.004, 0.28, 12);
        d.flute(2, [[0, 1.2], [1, 0.5], [4, 1.1], [1, 0.4], [0, 1.2]], 0.8);
        d.bowl(3, -5, 0.55);
      }),
      base1: eight((d) => {
        d.tan(0, 8, 0.34);
        d.str([[0, 8, [-12, -5, 0], 0.75]], 850);
        d.bowl(4, -5, 0.55);
      }),
      base2: eight((d) => {
        d.tan(0, 8, 0.34);
        d.str([[0, 2.7, [-19, -7, 0, 5], 0.8], [2.7, 2.7, [-16, -4, 0, 8], 0.8], [5.4, 2.6, [-12, -5, 0, 7], 0.85]], 850);
      }),
      beat1: eight((d) => { for (const b of [0, 2, 4, 6]) d.drum(b, 0.5); }),
      beat2: eight((d) => {
        for (const b of [0, 2, 4, 6]) {
          d.drum(b, 0.68);
          d.drum(b + 0.34, 0.32, 58);
          if (b % 4 === 2) d.drum(b + 1.5, 0.28, 74);
        }
      }),
      fig1: eight((d) => {
        d.bell(0, 0.42, 0);
        d.bell(0.004, 0.16, 12);
        d.bowl(3, 0, 0.5);
      }),
      fig2: eight((d) => { d.veena(0, [[-12, 1], [-5, 1], [0, 2]], 0.4); d.veena(4, [[-12, 1], [-8, 1], [-5, 2]], 0.4); }),
      ans1: answer([[7, 0.35], [8, 0.35], [7, 0.8]]),
      ans2: answer([[5, 0.35], [4, 0.35], [1, 0.4], [0, 0.6]]),
      ans3: answer([[4, 0.4], [5, 0.3], [4, 0.8]]),
      rest: eight((d) => {
        d.tan(0, 8, 0.34);
        d.str([[0, 3, [-12, -4, 1], 0.95], [3, 5, [-12, -5, 0, 7], 0.95]], 850);
        d.flute(0.3, [[7, 0.8], [8, 0.9], [11, 0.4], [12, 1.8], [11, 0.4], [8, 0.5], [7, 1.9]], 0.85);
        d.bell(0, 0.7, 0);
        d.bell(0.004, 0.26, 12);
        for (const b of [4, 6]) d.drum(b, 0.6);
      }),
      outro: { beats: 11, tail: 4, play: (d) => {
        d.tan(0, 8, 0.34);
        d.str([[0, 2.5, [-11, -4, 1], 0.95], [2.5, 7, [-12, -5, 0], 0.9]], 850);
        d.flute(0.2, [[12, 1.4], [11, 0.4], [8, 0.6], [7, 1.2], [5, 0.4], [4, 1], [1, 0.8], [0, 3]], 0.85);
        d.bell(0.5, 0.8, 0);
        d.bell(0.504, 0.3, 12);
        d.bowl(6, 0, 0.55);
      } },
    },
  },
  // Veena: Hamsadhwani (S R G P N). Veena, harp, a gentle taal with small cymbals, flute.
  veena: {
    beat: 0.72,
    level: -26.5,
    strips: {
      intro: eight((d) => {
        d.tan(0, 8, 0.26);
        d.str([[4, 4, [-12, -5, 0], 0.5]], 1200, 0.9);
        d.veena(0, [[0, 0.5], [2, 0.5], [4, 0.5], [7, 0.5], [11, 1], [12, 1]], 0.7);
        d.veena(4, [[14, 0.5], [12, 0.5], [11, 0.5], [7, 0.5], [4, 0.5], [2, 0.5], [0, 1]], 0.7);
        d.flute(2.5, [[7, 0.5], [11, 1], [12, 1.6]], 0.55);
        d.bell(0, 0.5);
      }),
      base1: eight((d) => {
        d.tan(0, 8, 0.26);
        d.str([[0, 4, [-12, -5, 0], 0.7], [4, 4, [-12, -5, 0, 7], 0.75]], 1200, 0.9);
      }),
      base2: eight((d) => {
        d.tan(0, 8, 0.26);
        d.str([[0, 4, [-8, -5, 0, 7], 0.75], [4, 4, [-17, -5, 0, 7], 0.75]], 1200, 0.9);
      }),
      beat1: eight((d) => d.taal(false)),
      beat2: eight((d) => d.taal(true)),
      fig1: eight((d) => { for (const b of [0, 4]) d.veena(b, [[-12, 1], [-5, 1], [0, 1], [-5, 0.5], [b ? 2 : -1, 0.5]], 0.42); }),
      fig2: eight((d) => { for (const b of [0, 4]) d.arp('harp', b, 0.5, b ? [7, 11, 14, 19, 23, 19, 14, 11] : [12, 16, 19, 23, 24, 23, 19, 16], 0.3); }),
      fig3: eight((d) => { d.veena(0, [[0, 1], [4, 0.5], [7, 1.5], [4, 1]], 0.4); d.veena(4, [[2, 1], [7, 0.5], [4, 0.5], [0, 2]], 0.4); }),
      ans1: answer([[4, 0.25], [7, 0.9]], 0.46),
      ans2: answer([[11, 0.4], [7, 0.4], [4, 1]], 0.46),
      ans3: answer([[7, 0.4], [11, 0.4], [12, 1]], 0.46),
      rest: eight((d) => {
        d.tan(0, 8, 0.26);
        d.str([[0, 4, [-12, 0, 4, 7], 0.8], [4, 4, [-5, 2, 7, 11], 0.8]], 1200, 0.9);
        d.flute(0, [[7, 1], [11, 0.5], [12, 1.5], [14, 0.5], [12, 0.5], [11, 0.5], [7, 1.5], [4, 0.5], [2, 0.5], [4, 1]], 0.85);
        d.veena(0, [[4, 0.5], [7, 0.5], [4, 0.5], [2, 0.5], [0, 0.5], [2, 0.5], [4, 1]], 0.55);
        d.veena(4, [[7, 0.5], [11, 0.5], [12, 0.5], [14, 0.5], [12, 0.5], [11, 0.5], [7, 1]], 0.55);
        d.taal(true);
        d.bell(0, 0.4);
      }),
      outro: { beats: 13, tail: 4, play: (d) => {
        d.tan(0, 12, 0.26);
        d.str([[0, 3, [-12, 0, 4, 7], 0.95], [3, 3, [-5, 2, 7, 11], 0.95], [6, 6, [-12, -5, 0, 4], 0.9]], 1200, 0.9);
        d.flute(0, [[7, 0.9], [11, 0.5], [12, 1], [16, 1.6], [14, 0.5], [12, 0.5], [11, 0.5], [7, 1.5], [4, 0.5], [2, 0.5], [0, 3]], 0.85);
        d.arp('harp', 0, 0.5, [12, 16, 19, 23, 24, 23, 19, 16], 0.45);
        d.veena(4, [[11, 0.5], [7, 0.5], [4, 0.5], [2, 0.5], [0, 2]], 0.6);
        d.veena(10, [[-12, 0.1], [-5, 0.1], [0, 2]], 0.6);
        d.bell(0, 0.5);
        d.bell(10, 0.5);
      } },
    },
  },
};

const dir = process.argv.filter((a) => a !== '--')[2];
if (dir) {
  for (const [id, st] of Object.entries(STYLES)) {
    const parts: { name: string; b: Base; n: number }[] = [];
    for (const [name, s] of Object.entries(st.strips)) {
      const n = Math.round((s.beats * st.beat + (s.tail ?? TAIL)) * SR);
      const m: Base = { L: new Float32Array(n), R: new Float32Array(n), S: new Float32Array(n) };
      s.play(new Desk(m, st.beat));
      hallReverb(m.S, m.L, m.R, 2.6);
      const fade = Math.round(1.2 * SR);
      for (let i = 0; i < fade; i++) {
        const g = (1 - i / fade) ** 2;
        m.L[n - fade + i] *= g;
        m.R[n - fade + i] *= g;
      }
      parts.push({ name, b: m, n });
    }
    // Loudness of the bed as it is heard under the voice (base + figure + beat).
    const bed = ['base1', 'fig1', st.strips.beat2 ? 'beat2' : 'base1'].filter((x, i, a) => a.indexOf(x) === i).map((x) => parts.find((p) => p.name === x)!);
    let e = 0;
    const nb = Math.round(8 * st.beat * SR);
    for (let i = 0; i < nb; i++) e += bed.reduce((a, p) => a + p.b.L[i], 0) ** 2 + bed.reduce((a, p) => a + p.b.R[i], 0) ** 2;
    const g = Math.pow(10, st.level / 20) / Math.sqrt(e / (2 * nb));
    const gap = Math.round(0.12 * SR);
    const total = parts.reduce((a, p) => a + p.n + gap, 0);
    const out = new Float32Array(2 * total);
    const map: Record<string, [number, number]> = {};
    let at = 0, peak = 0;
    for (const p of parts) {
      for (let i = 0; i < p.n; i++) {
        out[2 * (at + i)] = g * p.b.L[i];
        out[2 * (at + i) + 1] = g * p.b.R[i];
        peak = Math.max(peak, Math.abs(out[2 * (at + i)]), Math.abs(out[2 * (at + i) + 1]));
      }
      map[p.name] = [+(at / SR).toFixed(4), +(p.n / SR).toFixed(4)];
      at += p.n + gap;
    }
    fs.writeFileSync(`${dir}/${id}.f32`, Buffer.from(out.buffer));
    console.log(id, (total / SR).toFixed(1), 's peak', peak.toFixed(2), JSON.stringify(map));
  }
}
