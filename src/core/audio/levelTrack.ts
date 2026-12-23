// The 25 recorded songs of the studio came from different makers: the loudest was 20 dB louder than
// the quietest (a video with a quiet one seemed silent), a few were cut at full level, and all were
// chopped after 16 seconds. Before a song is played or put into a video it is therefore brought to
// the loudness of the app's own tunes, and its end is laid over its beginning.

/** Same loudness as the DivyaJyoti Originals: about -15 dB RMS. */
const TARGET_DB = -15;
/** A very quiet song is not lifted without limit, or its hiss would come up too. */
const MOST_GAIN_DB = 17;
const CEILING = 0.92;
const OVERLAP_SEC = 0.5;

const rmsDb = (channels: readonly Float32Array[]): number => {
  let sum = 0;
  let n = 0;
  for (const c of channels) {
    for (let i = 0; i < c.length; i++) sum += c[i] * c[i];
    n += c.length;
  }
  return sum > 0 ? 10 * Math.log10(sum / n) : -120;
};

/** Turns the level down smoothly around each peak that would be cut (looks 10 ms ahead). */
function limit(channels: readonly Float32Array[], sampleRate: number): void {
  const n = channels[0].length;
  const block = Math.max(1, Math.round(sampleRate * 0.005));
  const blocks = Math.ceil(n / block);
  const need = new Float32Array(blocks).fill(1);
  for (let b = 0; b < blocks; b++) {
    let peak = 0;
    const end = Math.min(n, (b + 1) * block);
    for (const c of channels) for (let i = b * block; i < end; i++) peak = Math.max(peak, Math.abs(c[i]));
    if (peak > CEILING) need[b] = CEILING / peak;
  }
  // The gain at each block edge: the least that the blocks around it need, then an even slope back.
  const edge = new Float32Array(blocks + 1);
  for (let b = 0; b <= blocks; b++) edge[b] = Math.min(need[Math.max(0, b - 2)], need[Math.max(0, b - 1)], need[Math.min(blocks - 1, b)], need[Math.min(blocks - 1, b + 1)]);
  const back = Math.pow(10, 0.6 / 20); // 0.6 dB each 5 ms
  for (let b = 1; b <= blocks; b++) edge[b] = Math.min(edge[b], edge[b - 1] * back);
  for (let b = blocks - 1; b >= 0; b--) edge[b] = Math.min(edge[b], edge[b + 1] * back * back);
  for (const c of channels) {
    for (let i = 0; i < n; i++) {
      const b = Math.floor(i / block);
      c[i] *= edge[b] + (edge[b + 1] - edge[b]) * ((i - b * block) / block);
    }
  }
}

/** New channels at the common loudness, whose end flows into the start. */
export function levelTrack(channels: readonly Float32Array[], sampleRate: number): Float32Array[] {
  const n = channels[0]?.length ?? 0;
  const f = Math.min(Math.round(OVERLAP_SEC * sampleRate), n >> 2);
  const out = channels.map((c) => {
    const x = c.slice(0, n - f);
    for (let i = 0; i < f; i++) {
      const a = (Math.PI / 2) * (i / f);
      x[i] = c[i] * Math.sin(a) + c[n - f + i] * Math.cos(a);
    }
    return x;
  });
  // Twice: the limiter takes a little loudness away.
  for (let round = 0; round < 2; round++) {
    const gain = Math.pow(10, Math.min(round ? 3 : MOST_GAIN_DB, TARGET_DB - rmsDb(out)) / 20);
    for (const c of out) for (let i = 0; i < c.length; i++) c[i] *= gain;
    limit(out, sampleRate);
  }
  return out;
}
