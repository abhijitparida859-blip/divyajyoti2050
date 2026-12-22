// Writes the six notification sounds of Settings as small WAV files for Android (native/android/res/raw),
// so a reminder rings with the bell the user picked. The same strike as playTempleChime() in
// src/core/audio/meditation_synthesizer.ts: a sine that fades over 3.5 s and a triangle 2.76 times as
// high that fades over 2 s. Run: node scripts/build_notification_sounds.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const RATE = 22050;
const SECONDS = 1.9;
/** Keep equal to SACRED_RINGTONE_CATALOG (settingsSky.test.tsx checks). */
export const BELLS = {
  temple_bell_432: { strikes: [432], gapMs: 0 },
  temple_bell_528: { strikes: [528], gapMs: 0 },
  aarti_twin_bell: { strikes: [432, 639], gapMs: 240 },
  notify_ding: { strikes: [792], gapMs: 0 },
  notify_two_tone: { strikes: [528, 792], gapMs: 150 },
  notify_three_tone: { strikes: [432, 528, 648], gapMs: 140 },
};

function samples({ strikes, gapMs }) {
  const n = Math.round(RATE * (SECONDS + ((strikes.length - 1) * gapMs) / 1000));
  const out = new Float64Array(n);
  strikes.forEach((hz, k) => {
    const from = Math.round((k * gapMs * RATE) / 1000);
    for (let i = from; i < n; i++) {
      const t = (i - from) / RATE;
      const bell = 0.4 * (0.0001 / 0.4) ** (t / 3.5) * Math.sin(2 * Math.PI * hz * t);
      const ring = t < 2 ? 0.15 * (0.0001 / 0.15) ** (t / 2) * (2 / Math.PI) * Math.asin(Math.sin(2 * Math.PI * hz * 2.76 * t)) : 0;
      out[i] += bell + ring;
    }
  });
  const peak = out.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
  const fade = Math.round(RATE * 0.25);
  return out.map((v, i) => (v / peak) * 0.89 * Math.min(1, (n - i) / fade));
}

export function wavOf(bell) {
  const pcm = samples(bell);
  const b = Buffer.alloc(44 + pcm.length * 2);
  b.write('RIFF', 0);
  b.writeUInt32LE(36 + pcm.length * 2, 4);
  b.write('WAVEfmt ', 8);
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20);
  b.writeUInt16LE(1, 22);
  b.writeUInt32LE(RATE, 24);
  b.writeUInt32LE(RATE * 2, 28);
  b.writeUInt16LE(2, 32);
  b.writeUInt16LE(16, 34);
  b.write('data', 36);
  b.writeUInt32LE(pcm.length * 2, 40);
  pcm.forEach((v, i) => b.writeInt16LE(Math.round(v * 32767), 44 + i * 2));
  return b;
}

if (process.argv[1] && process.argv[1].endsWith('build_notification_sounds.mjs')) {
  const dir = join(dirname(fileURLToPath(import.meta.url)), '../native/android/res/raw');
  mkdirSync(dir, { recursive: true });
  for (const [id, bell] of Object.entries(BELLS)) writeFileSync(join(dir, `dj_bell_${id}.wav`), wavOf(bell));
}
