// Writes the six notification sounds of Settings as small WAV files for Android (native/android/res/raw),
// so a reminder rings with the very bell the user picked: both come from renderNotificationSound().
// Run after any change of a bell: npx vite-node scripts/build_notification_sounds.ts
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { encodeWav } from '../src/core/audio/originalMusicSynth';
import { SACRED_RINGTONE_CATALOG, renderNotificationSound, type NotificationSoundItem } from '../src/core/audio/sacredRingtoneEngine';

/** Long enough for the ring, short enough for a small app. */
const SECONDS = 2.3;
const FADE = 0.7;

export function androidBell(item: NotificationSoundItem): Uint8Array {
  const s = renderNotificationSound(item);
  const n = Math.round(SECONDS * s.sampleRate);
  const f = Math.round(FADE * s.sampleRate);
  const mono = new Float32Array(n);
  for (let i = 0; i < n; i++) mono[i] = (s.channels[0][i] + s.channels[1][i]) / 2;
  const peak = mono.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
  for (let i = 0; i < n; i++) mono[i] *= (0.89 / peak) * Math.pow(Math.min(1, (n - 1 - i) / f), 1.5);
  return new Uint8Array(encodeWav([mono], s.sampleRate));
}

if (!process.env.VITEST) {
  const dir = join(process.cwd(), 'native/android/res/raw');
  mkdirSync(dir, { recursive: true });
  for (const item of SACRED_RINGTONE_CATALOG) writeFileSync(join(dir, `dj_bell_${item.id}.wav`), androidBell(item));
  console.log(`${SACRED_RINGTONE_CATALOG.length} bells written`);
}
