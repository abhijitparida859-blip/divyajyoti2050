import { describe, expect, it } from 'vitest';
import * as K from '../core/audio/soundKit';
import { renderPaper } from '../core/audio/paperSound';
import { ALARM_TUNES, alarmTuneSeconds } from '../core/audio/alarmTunes';
import { ORIGINAL_TRACK_DEFS, buildOriginalScore, parseMelody } from '../core/audio/originalMusicScore';
import { renderOriginalTrack } from '../core/audio/originalMusicSynth';
import { SACRED_RINGTONE_CATALOG, renderNotificationSound } from '../core/audio/sacredRingtoneEngine';
import { levelTrack } from '../core/audio/levelTrack';
import { BUILTIN_RINGTONES } from '../core/todo/vedicAlarmAudio';
import { ROYAL_WISH_OCCASIONS } from '../core/social/royalWishCatalog';

const peakOf = (channels: readonly Float32Array[]) => {
  let peak = 0;
  for (const c of channels) for (let i = 0; i < c.length; i++) {
    const v = Math.abs(c[i]);
    if (!(v <= peak)) peak = v; // NaN also comes through
  }
  return peak;
};

// The old bead click measured -59 dB and the old Om drone -51 dB through a phone speaker: nobody heard them.
const QUIETEST_ON_PHONE = -32;

describe('every sound of the app', () => {
  const SOUNDS: [string, () => K.KitSound][] = [
    ...SACRED_RINGTONE_CATALOG.map((t): [string, () => K.KitSound] => [`bell ${t.id}`, () => renderNotificationSound(t)]),
    ['temple bell', K.renderMandirBell],
    ['quarter bell', K.renderQuarterBell],
    ...(['inhale', 'exhale', 'hold', 'done'] as const).map((c): [string, () => K.KitSound] => [`breath ${c}`, () => K.renderBreathCue(c)]),
    ...Array.from({ length: K.BEAD_VARIANTS }, (_, i): [string, () => K.KitSound] => [`bead ${i}`, () => K.renderBead(i)]),
    ...(['pothi', 'patla', 'karara'] as const).flatMap((id) =>
      [0, 1, 2].map((v): [string, () => K.KitSound] => [`page ${id} ${v}`, () => renderPaper(id, v, 0.69)])
    ),
    ['om', K.renderOm],
    ['low tone', () => K.renderDrone(126.2)],
    ['high tone', () => K.renderDrone(963)],
    ...(['rain', 'ganga', 'forest', 'tanpura', 'bowl'] as const).map((a): [string, () => K.KitSound] => [a, () => K.renderAmbient(a)]),
    ['scan', () => K.renderScan(1.6)],
    ['shutter', K.renderShutter],
    ['ready', K.renderReady],
  ];

  it.each(SOUNDS)('%s is heard on a phone speaker, is not cut and loops without a click', (_name, make) => {
    const s = make();
    expect(peakOf(s.channels)).toBeGreaterThan(0.05);
    expect(peakOf(s.channels)).toBeLessThanOrEqual(1);
    expect(K.phoneLoudness(s.channels)).toBeGreaterThan(QUIETEST_ON_PHONE);
    if (!s.loop) return;
    for (const c of s.channels) {
      let usual = 0;
      for (let i = c.length - 4000; i < c.length; i++) usual = Math.max(usual, Math.abs(c[i] - c[i - 1]));
      expect(Math.abs(c[0] - c[c.length - 1])).toBeLessThanOrEqual(usual * 1.2 + 0.002);
    }
  });

  it('the two-ear tone is for earphones: left and right are two different notes', () => {
    const [l, r] = K.renderTwoEar(200, 6).channels;
    expect(peakOf([l.map((v, i) => v - r[i])])).toBeGreaterThan(0.1);
  });
});

describe('alarm tunes', () => {
  it('has a tune for each alarm of the Planner, with full bars and notes of its raga', () => {
    expect([...ALARM_TUNES.keys()].sort()).toEqual(BUILTIN_RINGTONES.map((t) => t.id).sort());
    for (const [id, d] of ALARM_TUNES) {
      for (const bar of parseMelody(d.melody)) expect(bar.reduce((q, n) => q + n.beats, 0), id).toBeCloseTo(d.beatsPerBar, 5);
      expect(alarmTuneSeconds(id), id).toBeCloseTo(buildOriginalScore(d).loopSec, 1);
      expect(BUILTIN_RINGTONES.find((t) => t.id === id)!.durationSec, id).toBeCloseTo(alarmTuneSeconds(id), 0);
    }
  });

  it('rings loud on a phone speaker and never falls silent', async () => {
    for (const [id, d] of ALARM_TUNES) {
      const { channels, sampleRate } = await renderOriginalTrack(d);
      expect(peakOf(channels), id).toBeLessThanOrEqual(1);
      expect(K.phoneLoudness(channels), id).toBeGreaterThan(-19);
      const w = sampleRate >> 1;
      for (let i = 0; i + w <= channels[0].length; i += w) expect(K.loudness([channels[0].subarray(i, i + w)]), id).toBeGreaterThan(-36);
    }
  }, 60_000);
});

describe('songs of the greetings', () => {
  it('brings a quiet and a loud song to the same loudness, uncut, with a smooth join', () => {
    const rate = 22_050;
    const song = (level: number) =>
      [0, 1].map((ch) => Float32Array.from({ length: rate * 6 }, (_, i) => level * Math.sin(i * 0.06 + ch) * (0.5 + 0.5 * Math.sin(i / 3000))));
    const quiet = levelTrack(song(0.12), rate);
    const loud = levelTrack(song(1), rate);
    expect(Math.abs(K.loudness(quiet) - K.loudness(loud))).toBeLessThan(1);
    expect(K.loudness(loud)).toBeGreaterThan(-17);
    for (const s of [quiet, loud]) {
      expect(peakOf(s)).toBeLessThan(1);
      expect(s[0].length).toBeCloseTo(rate * 5.5, -1);
      expect(Math.abs(s[0][0] - s[0][s[0].length - 1])).toBeLessThan(0.08);
    }
  });

  it('starts each occasion with a tune of the app that suits it', () => {
    const own = new Set(ORIGINAL_TRACK_DEFS.map((t) => t.id));
    for (const o of ROYAL_WISH_OCCASIONS) expect(own.has(o.defaultTrackId), o.id).toBe(true);
    // Remembrance has its own quiet tune, used for nothing else.
    expect(ROYAL_WISH_OCCASIONS.filter((o) => o.defaultTrackId === 'dj_orig_smaran').map((o) => o.id)).toEqual(['shraddhanjali']);
  });
});
