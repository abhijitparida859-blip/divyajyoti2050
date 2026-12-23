// ============================================================================
//  ALARM TUNES — what the Planner's alarm plays (sound check, 23 Dec 2026).
//  Composed for this app in sargam and played by the app's own instruments
//  (originalMusicSynth.ts), like the DivyaJyoti Originals. Each tune is four
//  bars long and repeats without a gap. No recording of anyone else is used.
//  The ids are kept from the older oscillator tones, so saved alarms stay valid.
// ============================================================================
import type { OriginalTrackDef } from './originalMusicScore';
import { RINGTONE_TUNE_DEFS } from './ringtoneTunes';

const BHUPALI = [0, 2, 4, 7, 9];
const YAMAN = [0, 2, 4, 6, 7, 9, 11];
const BILAWAL = [0, 2, 4, 5, 7, 9, 11];

/** The alarm sheet has its own names; these are only for the code that reads a track. */
const plain = (en: string) => ({ or: en, hi: en, en });

type Tune = Omit<OriginalTrackDef, 'name' | 'moodTag'>;

const OWN: readonly Tune[] = [
  {
    id: 'raga_bhupali',
    raga: 'Bhupali',
    bpm: 88,
    beatsPerBar: 4,
    tonic: 74,
    scale: BHUPALI,
    lead: 'bansuri',
    leadGain: 0.85,
    melody: "-:2 G:1 P:1 | D:1.5 P:0.5 G:2 | P:0.5 D:0.5 S':2 D:1 | P:0.5 G:0.5 R:0.5 G:0.5 S:2",
    second: {
      voice: 'santoor',
      gain: 0.5,
      melody: "S:0.5 R:0.5 G:0.5 P:0.5 D:0.5 S':0.5 -:1 | -:2 P:0.5 G:0.5 R:0.5 G:0.5 | -:2.5 S':0.5 D:0.5 P:0.5 | -:2 S:0.5 P:0.5 S':1",
    },
    tanpura: [-5, 0, 0, -12],
  },
  {
    id: 'flute',
    raga: 'Yaman',
    bpm: 80,
    beatsPerBar: 4,
    tonic: 74,
    scale: YAMAN,
    lead: 'bansuri',
    leadGain: 0.9,
    melody: '.N:1 R:1 G:2 | M:1 D:0.5 P:0.5 P:2 | G:1 M:0.5 P:0.5 R:1 G:1 | .N:0.5 R:0.5 S:3',
    tanpura: [-5, 0, 0, -12],
    bells: { voice: 'bell', hits: [[0, 0, 12]] },
  },
  {
    id: 'bowl',
    raga: 'Bhupali',
    bpm: 72,
    beatsPerBar: 4,
    tonic: 74,
    scale: BHUPALI,
    lead: 'crystal',
    leadGain: 0.6,
    melody: "-:1 S':0.5 R':0.5 G':1 P':1 | -:1 P':0.5 G':0.5 R':2 | -:1 D:0.5 S':0.5 R':1 G':1 | -:1 R':0.5 D:0.5 S':2",
    bells: { voice: 'bowl', hits: [[0, 0, 0], [1, 0, -5], [2, 0, 0], [3, 0, -5]] },
  },
  {
    id: 'aurora_harp',
    raga: 'Bilawal',
    bpm: 96,
    beatsPerBar: 4,
    tonic: 72,
    scale: BILAWAL,
    lead: 'harp',
    leadGain: 0.95,
    melody:
      "S:0.5 G:0.5 P:0.5 S':0.5 G':0.5 S':0.5 P:0.5 G:0.5 | .D:0.5 S:0.5 G:0.5 D:0.5 S':0.5 D:0.5 G:0.5 S:0.5 | m:0.5 D:0.5 S':0.5 m':0.5 S':0.5 D:0.5 m:0.5 S:0.5 | P:0.5 N:0.5 R':0.5 N:0.5 S':2",
    second: { voice: 'crystal', gain: 0.35, melody: "-:2 P':2 | -:2 G':2 | -:2 D':2 | -:2 S':2" },
    pad: [[0, 4, 7], [-3, 0, 4], [-7, 0, 5], [-5, 2, 7]],
  },
  {
    id: 'silk_marimba',
    raga: 'Bhupali',
    bpm: 126,
    beatsPerBar: 4,
    tonic: 74,
    scale: BHUPALI,
    lead: 'marimba',
    leadGain: 0.95,
    melody:
      "S:0.5 G:0.5 P:0.5 S':1 D:0.5 P:0.5 G:0.5 | R:0.5 P:0.5 D:0.5 R':1 S':0.5 D:0.5 P:0.5 | G:0.5 P:0.5 D:0.5 S':1 G':0.5 R':0.5 S':0.5 | D:0.5 P:0.5 G:0.5 P:0.5 S':2",
    second: { voice: 'crystal', gain: 0.25, melody: "-:3 S':1 | -:3 R':1 | -:3 G':1 | -:2 S':1 P':1" },
    bass: { roots: [0, 7, 9, 0], pattern: 'x..x..x.' },
    drums: { slotsPerBar: 8, shaker: 'oxoxoxox', clap: '....x...' },
  },
  {
    id: 'starlight_piano',
    raga: 'Bilawal',
    bpm: 72,
    beatsPerBar: 4,
    tonic: 74,
    scale: BILAWAL,
    lead: 'piano',
    leadGain: 1,
    melody:
      "G:0.5 P:0.5 S':0.5 P:0.5 G':1 R':1 | N:0.5 P:0.5 N:0.5 R':0.5 D:1 P:1 | D:0.5 S:0.5 m:0.5 D:0.5 S':1 D:1 | P:0.5 N:0.5 R':1 S':2",
    second: { voice: 'harp', gain: 0.4, melody: ".S:0.5 .P:0.5 S:1 -:2 | .P:0.5 .N:0.5 R:1 -:2 | .m:0.5 S:0.5 m:1 -:2 | .P:0.5 .N:0.5 R:1 .S:1 -:1" },
    bass: { roots: [0, 7, 5, 7], pattern: 'x.......' },
  },
  {
    id: 'chime',
    raga: 'Bhupali',
    bpm: 104,
    beatsPerBar: 4,
    tonic: 81,
    scale: BHUPALI,
    lead: 'crystal',
    leadGain: 0.9,
    melody:
      "S:0.5 G:0.5 P:0.5 D:0.5 S':1 P:1 | R:0.5 G:0.5 D:0.5 S':0.5 R':1 D:1 | G:0.5 P:0.5 S':0.5 R':0.5 G':1 S':1 | D:0.5 P:0.5 G:0.5 R:0.5 S:2",
    pad: [[0, 4, 7], [-3, 2, 7], [-3, 0, 4], [-5, 0, 4]],
  },
  {
    id: 'royal_fanfare',
    raga: 'Bilawal',
    bpm: 100,
    beatsPerBar: 4,
    tonic: 74,
    scale: BILAWAL,
    lead: 'crystal',
    leadGain: 0.9,
    melody:
      "S:0.5 G:0.5 P:1 S':2 | P:0.5 S':0.5 G':1 R':1 S':1 | D:0.5 S':0.5 R':0.5 S':0.5 N:1 P:1 | m:0.5 P:0.5 D:0.5 N:0.5 S':2",
    second: {
      voice: 'harp',
      gain: 0.6,
      melody:
        "S:0.5 P:0.5 S':0.5 P:0.5 G:0.5 P:0.5 S':0.5 P:0.5 | S:0.5 P:0.5 S':0.5 P:0.5 G:0.5 P:0.5 S':0.5 P:0.5 | m:0.5 D:0.5 S':0.5 D:0.5 P:0.5 N:0.5 R':0.5 N:0.5 | m:0.5 D:0.5 P:0.5 N:0.5 S:0.5 P:0.5 S':1",
    },
    drums: { slotsPerBar: 8, dha: 'x...x...', manjira: 'x.x.x.x.' },
    bells: { voice: 'bell', hits: [[0, 0, 12], [2, 0, 12]] },
  },
  {
    id: 'bell',
    raga: 'Bhupali',
    bpm: 84,
    beatsPerBar: 4,
    tonic: 74,
    scale: BHUPALI,
    lead: 'crystal',
    leadGain: 0.3,
    melody: '-:4 | -:4 | -:4 | -:4',
    drums: { slotsPerBar: 8, manjira: 'x.x.x.xx' },
    bells: { voice: 'bell', hits: [[0, 0, 0], [0, 2, 0], [1, 0, 0], [1, 2, 7], [2, 0, 0], [2, 2, 0], [3, 0, 0], [3, 2, 7]] },
  },
];

const READY: Record<string, string> = {
  santoor_sunrise: 'dj_ring_santoor_prabhat',
  aarti: 'dj_ring_aarti',
  shehnai: 'dj_ring_shehnai',
  bhairav: 'dj_ring_bhairav',
  utsav: 'dj_ring_utsav',
};

/** Alarm id of the Planner -> the tune it plays. */
export const ALARM_TUNES: ReadonlyMap<string, OriginalTrackDef> = new Map([
  ...OWN.map((t): [string, OriginalTrackDef] => [t.id, { ...t, name: plain(t.id), moodTag: plain(t.raga) }]),
  ...Object.entries(READY).map(([id, tune]): [string, OriginalTrackDef] => {
    const d = RINGTONE_TUNE_DEFS.find((x) => x.id === tune)!;
    // A phone speaker hardly gives the low notes of the shehnai: the alarm plays it a fifth higher.
    return [id, id === 'shehnai' ? { ...d, tonic: d.tonic + 7 } : d];
  }),
]);

/** Length of one round in seconds. */
export function alarmTuneSeconds(id: string): number {
  const d = ALARM_TUNES.get(id);
  return d ? (d.melody.split('|').length * d.beatsPerBar * 60) / d.bpm : 0;
}
