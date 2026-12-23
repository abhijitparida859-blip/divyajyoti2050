import { describe, it, expect } from 'vitest';
import { ORIGINAL_TRACK_DEFS, buildOriginalScore, parseMelody } from '../core/audio/originalMusicScore';
import { ORIGINAL_SAMPLE_RATE, encodeWav, getSilentWavDataUrl, renderOriginalTrack } from '../core/audio/originalMusicSynth';
import {
  MUSIC_CATEGORIES,
  ORIGINAL_MUSIC_TRACKS,
  ROYAL_MUSIC_TRACKS,
  STUDIO_MUSIC_TRACKS,
  getRoyalMusicTrack,
  isOriginalMusicTrackId,
} from '../core/social/royalMusicStudio';

const ODIA = /[଀-୿]/;
const DEVANAGARI = /[ऀ-ॣ०-ॿ]/;
const mod12 = (n: number) => ((n % 12) + 12) % 12;

describe('DivyaJyoti Originals — the app’s own music', () => {
  it('1. eight original tunes join the 25 recorded tracks, named in Odia, Hindi and English', () => {
    expect(ORIGINAL_TRACK_DEFS.length).toBe(8);
    expect(ROYAL_MUSIC_TRACKS.length).toBe(25);
    expect(STUDIO_MUSIC_TRACKS.length).toBe(33);
    expect(STUDIO_MUSIC_TRACKS.slice(0, 8).every((t) => t.category === 'original')).toBe(true);
    expect(new Set(STUDIO_MUSIC_TRACKS.map((t) => t.id)).size).toBe(33);
    expect(MUSIC_CATEGORIES.map((c) => c.id)).toContain('original');
    for (const t of [...ORIGINAL_MUSIC_TRACKS, ...MUSIC_CATEGORIES.map((c) => ({ name: c.label, moodTag: c.label }))]) {
      for (const txt of [t.name, t.moodTag]) {
        expect(ODIA.test(txt.or)).toBe(true);
        expect(DEVANAGARI.test(txt.hi)).toBe(true);
        expect(ODIA.test(txt.hi) || ODIA.test(txt.en)).toBe(false);
        expect(DEVANAGARI.test(txt.or) || DEVANAGARI.test(txt.en)).toBe(false);
      }
    }
    for (const t of ORIGINAL_MUSIC_TRACKS) {
      expect(isOriginalMusicTrackId(t.id)).toBe(true);
      expect(getRoyalMusicTrack(t.id).id).toBe(t.id);
      // No file is shipped or downloaded for an original.
      expect(t.audioPath.startsWith('original:')).toBe(true);
    }
    expect(isOriginalMusicTrackId(ROYAL_MUSIC_TRACKS[0].id)).toBe(false);
  });

  it('2. every bar adds up, and every note, drone and chord stays inside its raga', () => {
    for (const def of ORIGINAL_TRACK_DEFS) {
      const bars = parseMelody(def.melody);
      expect(bars.length).toBeGreaterThanOrEqual(8);
      for (const bar of bars) {
        expect(bar.reduce((s, n) => s + n.beats, 0)).toBeCloseTo(def.beatsPerBar, 6);
        for (const n of bar) if (n.semi !== null) expect(def.scale).toContain(mod12(n.semi));
      }
      for (const s of def.tanpura || []) expect(def.scale).toContain(mod12(s));
      for (const chord of def.pad || []) for (const s of chord) expect(def.scale).toContain(mod12(s));
      for (const r of def.bass?.roots || []) expect(def.scale).toContain(mod12(r));
      for (const [, , s] of def.bells?.hits || []) expect(def.scale).toContain(mod12(s));
      const score = buildOriginalScore(def);
      expect(score.loopSec).toBeGreaterThan(15);
      expect(score.loopSec).toBeLessThan(40);
      for (const n of score.notes) {
        expect(n.time).toBeGreaterThanOrEqual(0);
        expect(n.time).toBeLessThan(score.loopSec);
        expect(n.dur).toBeGreaterThan(0);
        expect(n.vel).toBeGreaterThan(0);
        expect(n.vel).toBeLessThanOrEqual(1);
      }
      // The same tune every time.
      expect(buildOriginalScore(def)).toEqual(score);
    }
    expect(() => parseMelody('S X:1')).toThrow();
  });

  it('3. renders clean, even, seamless audio for all eight tunes', { timeout: 120_000 }, async () => {
    for (const def of ORIGINAL_TRACK_DEFS) {
      const r = await renderOriginalTrack(def);
      expect(r.sampleRate).toBe(ORIGINAL_SAMPLE_RATE);
      expect(r.channels.length).toBe(2);
      const n = r.channels[0].length;
      expect(n).toBe(Math.round(r.loopSec * r.sampleRate));
      let peak = 0;
      let sum = 0;
      let bad = 0;
      for (const c of r.channels) {
        for (let i = 0; i < n; i++) {
          const v = c[i];
          if (!Number.isFinite(v)) bad++;
          peak = Math.max(peak, Math.abs(v));
          sum += v * v;
        }
      }
      expect(bad).toBe(0);
      expect(peak).toBeLessThan(0.99);
      const rmsDb = 10 * Math.log10(sum / (2 * n));
      expect(rmsDb).toBeGreaterThan(-16.5);
      expect(rmsDb).toBeLessThan(-13.5);
      // No silent stretch anywhere in the loop.
      const win = Math.round(r.sampleRate * 0.25);
      const c0 = r.channels[0];
      for (let w = 0; w + win <= n; w += win) {
        let e = 0;
        for (let i = w; i < w + win; i++) e += c0[i] * c0[i];
        expect(Math.sqrt(e / win)).toBeGreaterThan(0.003);
      }
    }
  });

  it('4. the bansuri plays the written notes in tune (Bhupali: Ga, then Sa)', async () => {
    const def = ORIGINAL_TRACK_DEFS.find((d) => d.id === 'dj_orig_prabhat_bansuri')!;
    const r = await renderOriginalTrack({ ...def, tanpura: undefined, bells: undefined });
    const sr = r.sampleRate;
    const pitchAt = (sec: number) => {
      const x = r.channels[0].subarray(Math.round(sec * sr), Math.round(sec * sr) + 4096);
      let best = -1;
      let bestLag = 0;
      for (let lag = Math.floor(sr / 1500); lag <= Math.ceil(sr / 200); lag++) {
        let s = 0;
        for (let i = 0; i < x.length - lag; i++) s += x[i] * x[i + lag];
        if (s > best) {
          best = s;
          bestLag = lag;
        }
      }
      return sr / bestLag;
    };
    const cents = (f: number, midi: number) => 1200 * Math.log2(f / (440 * Math.pow(2, (midi - 69) / 12)));
    const spb = 60 / def.bpm;
    expect(Math.abs(cents(pitchAt(0.6), def.tonic + 4))).toBeLessThan(25);
    expect(Math.abs(cents(pitchAt(spb * 2.3), def.tonic))).toBeLessThan(25);
  });

  it('5. WAV encoding and the silent unlock clip are valid', () => {
    const wav = new DataView(encodeWav([new Float32Array([0, 0.5, -0.5]), new Float32Array([1, -1, 0])], 32000));
    const tag = (o: number) => String.fromCharCode(wav.getUint8(o), wav.getUint8(o + 1), wav.getUint8(o + 2), wav.getUint8(o + 3));
    expect(tag(0)).toBe('RIFF');
    expect(tag(8)).toBe('WAVE');
    expect(tag(36)).toBe('data');
    expect(wav.getUint16(22, true)).toBe(2);
    expect(wav.getUint32(24, true)).toBe(32000);
    expect(wav.getUint32(40, true)).toBe(3 * 2 * 2);
    expect(wav.getInt16(44 + 2, true)).toBe(32767);
    expect(wav.getInt16(44 + 6, true)).toBe(-32768);
    expect(getSilentWavDataUrl().startsWith('data:audio/wav;base64,UklGR')).toBe(true);
  });
});
