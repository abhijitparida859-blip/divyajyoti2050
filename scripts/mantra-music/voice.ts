// One japa of a recited mantra as one clip: its lines at their places, a clearer tone, the echo of a temple hall.
//   npx vite-node scripts/mantra-music/voice.ts -- <out.f32> <second>:<line.f32> <second>:<line.f32> …
// The lines are mono, 32 kHz, levelled to -20 dB (made outside the app, see docs/cloud/mantra-voice.md).
// Prints the second at which the last word ends: that is where the japa is counted.
import fs from 'node:fs';
import { Biquad, hallReverb } from '../../src/core/audio/originalMusicSynth';

const SR = 32000;
const [, , outPath, ...lines] = process.argv.filter((a) => a !== '--');
const read = (p: string) => {
  const b = fs.readFileSync(p);
  return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
};
const parts = lines.map((l) => ({ at: Math.round(Number(l.split(':')[0]) * SR), y: read(l.slice(l.indexOf(':') + 1)) }));
const end = Math.max(...parts.map((p) => p.at + p.y.length));
const N = end + Math.round(1.8 * SR);
const dry = new Float32Array(N);
for (const p of parts) for (let i = 0; i < p.y.length; i++) dry[p.at + i] += p.y[i];

const L = new Float32Array(N);
const R = new Float32Array(N);
const S = new Float32Array(N);
const low = new Biquad('highpass', 85, 0.7);
const clear = new Biquad('bandpass', 3000, 0.8);
const box = new Biquad('bandpass', 330, 0.9);
const pre = Math.round(0.035 * SR);
for (let i = 0; i < N; i++) {
  const x = low.run(dry[i]);
  const v = x + 0.28 * clear.run(x) - 0.18 * box.run(x);
  L[i] = R[i] = v * 0.86;
  if (i + pre < N) S[i + pre] = v * 0.3;
}
hallReverb(S, L, R, 2.6);
let peak = 0;
for (let i = 0; i < N; i++) {
  const g = Math.min(1, (N - i) / (0.9 * SR)) ** 2;
  L[i] *= g;
  R[i] *= g;
}
let e = 0, n = 0;
for (let i = 0; i < end; i++) if (Math.abs(dry[i]) > 0.01) {
  e += (L[i] ** 2 + R[i] ** 2) / 2;
  n++;
}
const gain = Math.pow(10, -15.5 / 20) / Math.sqrt(e / n);
const out = new Float32Array(2 * N);
for (let i = 0; i < N; i++) {
  // soft top, so a strong syllable never cracks
  out[2 * i] = Math.tanh(L[i] * gain * 1.05) / 1.05;
  out[2 * i + 1] = Math.tanh(R[i] * gain * 1.05) / 1.05;
  peak = Math.max(peak, Math.abs(out[2 * i]));
}
fs.writeFileSync(outPath, Buffer.from(out.buffer));
console.log(outPath.split('/').pop(), 'spoken', (end / SR).toFixed(2), 'clip', (N / SR).toFixed(2), 'peak', peak.toFixed(2));
