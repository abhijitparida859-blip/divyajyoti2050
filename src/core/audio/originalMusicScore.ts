// ============================================================================
//  DIVYAJYOTI ORIGINALS — the app's own music, composed for this app.
//  Each tune is written here in sargam (S r R g G m M P d D n N) on a raga,
//  with its own rhythm, and is played by the in-app synthesiser
//  (originalMusicSynth.ts). No recording or melody of anyone else is used,
//  so there is nothing for a copyright claim to match.
//  This file is pure (no audio), so the scores are checked in node tests.
// ============================================================================

export interface TriText {
  or: string;
  hi: string;
  en: string;
}

export type OriginalVoice =
  | 'bansuri'
  | 'shehnai'
  | 'santoor'
  | 'bell'
  | 'bowl'
  | 'tanpura'
  | 'pad'
  | 'bass'
  | 'dha'
  | 'na'
  | 'clap'
  | 'shaker'
  | 'manjira'
  | 'harp'
  | 'piano'
  | 'marimba'
  | 'crystal';

export type LeadVoice = 'bansuri' | 'shehnai' | 'santoor' | 'harp' | 'piano' | 'marimba' | 'crystal';

/** Per-bar hit pattern: 'x' = hit, 'o' = soft hit, '.' = rest. */
export interface OriginalDrums {
  slotsPerBar: number;
  dha?: string;
  na?: string;
  clap?: string;
  shaker?: string;
  manjira?: string;
}

export interface OriginalTrackDef {
  id: string;
  name: TriText;
  moodTag: TriText;
  bpm: number;
  beatsPerBar: number;
  /** MIDI note of the lead's Sa. */
  tonic: number;
  /** Raga notes as semitones above Sa (0–11). */
  scale: readonly number[];
  raga: string;
  lead: LeadVoice;
  leadGain: number;
  /** Bars separated by "|"; tokens like ".n", "G:1.5", "S'", "-:2" (rest). */
  melody: string;
  /** A second instrument with its own line (same Sa, same bars). */
  second?: { voice: LeadVoice; gain: number; melody: string };
  /** Tanpura strings, semitones from the lead's Sa two octaves down. */
  tanpura?: readonly number[];
  /** Pad chord per bar (semitones from the lead's Sa one octave down); repeats if shorter. */
  pad?: readonly (readonly number[])[];
  /** Bass root per bar (semitones from Sa three octaves down) and its per-bar pattern. */
  bass?: { roots: readonly number[]; pattern: string };
  /** Plucked chord stabs from the pad chords, per-bar pattern. */
  stabs?: string;
  drums?: OriginalDrums;
  /** Bell or singing-bowl strokes: [bar, beat, semitones from Sa]. */
  bells?: { voice: 'bell' | 'bowl'; hits: readonly (readonly [number, number, number])[] };
}

export interface ScoreNote {
  voice: OriginalVoice;
  time: number;
  dur: number;
  midi: number;
  vel: number;
}

export interface OriginalScore {
  loopSec: number;
  notes: ScoreNote[];
}

const SWARA: Record<string, number> = { S: 0, r: 1, R: 2, g: 3, G: 4, m: 5, M: 6, P: 7, d: 8, D: 9, n: 10, N: 11 };
const TOKEN = /^(\.*)([SrRgGmMPdDnN]|-)('*)(?::(\d+(?:\.\d+)?))?$/;

export interface MelodyNote {
  /** Semitones from Sa (negative = lower octave); null for a rest. */
  semi: number | null;
  beats: number;
}

/** Parses a sargam line into bars of notes. Throws on a bad token. */
export function parseMelody(src: string): MelodyNote[][] {
  return src
    .split('|')
    .map((bar) => bar.trim())
    .filter(Boolean)
    .map((bar) =>
      bar
        .split(/\s+/)
        .filter(Boolean)
        .map((tok) => {
          const m = TOKEN.exec(tok);
          if (!m) throw new Error(`Bad sargam token: ${tok}`);
          const beats = m[4] ? Number(m[4]) : 1;
          if (m[2] === '-') return { semi: null, beats };
          const octave = m[3].length - m[1].length;
          return { semi: SWARA[m[2]] + 12 * octave, beats };
        })
    );
}

/** Small deterministic random source (same tune every time). */
function seeded(seedText: string): () => number {
  let h = 2166136261;
  for (let i = 0; i < seedText.length; i++) {
    h ^= seedText.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hits(pattern: string | undefined, slots: number): { slot: number; soft: boolean }[] {
  if (!pattern) return [];
  const p = pattern.replace(/\s+/g, '');
  const out: { slot: number; soft: boolean }[] = [];
  for (let i = 0; i < Math.min(p.length, slots); i++) {
    if (p[i] === 'x' || p[i] === 'o') out.push({ slot: i, soft: p[i] === 'o' });
  }
  return out;
}

/** Turns a track definition into timed notes for one seamless loop. */
export function buildOriginalScore(def: OriginalTrackDef): OriginalScore {
  const spb = 60 / def.bpm;
  const bars = parseMelody(def.melody);
  const barSec = def.beatsPerBar * spb;
  const loopSec = bars.length * barSec;
  const rnd = seeded(def.id);
  const jitter = () => (rnd() - 0.5) * 0.012;
  const notes: ScoreNote[] = [];
  const at = (t: number) => Math.min(Math.max(0, t), loopSec - 0.001);

  // Lead melody, then the second instrument.
  const playLine = (voice: LeadVoice, line: MelodyNote[][]) => line.forEach((bar, b) => {
    let beat = 0;
    bar.forEach((n) => {
      if (n.semi !== null) {
        const onBeat = Math.abs(beat - Math.round(beat)) < 1e-6;
        const accent = beat === 0 ? 0.95 : onBeat ? 0.82 : 0.72;
        notes.push({
          voice,
          time: at(b * barSec + beat * spb + jitter()),
          dur: n.beats * spb,
          midi: def.tonic + n.semi,
          vel: Math.min(1, accent + (rnd() - 0.5) * 0.08),
        });
      }
      beat += n.beats;
    });
  });
  playLine(def.lead, bars);
  if (def.second) playLine(def.second.voice, parseMelody(def.second.melody));

  // Tanpura: four strings per cycle, cycle fitted to the loop so it repeats cleanly.
  if (def.tanpura && def.tanpura.length) {
    const cycles = Math.max(1, Math.round(loopSec / 2.6));
    const cyc = loopSec / cycles;
    const offs = [0, 0.32, 0.52, 0.72];
    for (let c = 0; c < cycles; c++) {
      def.tanpura.forEach((semi, i) => {
        notes.push({
          voice: 'tanpura',
          time: at(c * cyc + offs[i % offs.length] * cyc),
          dur: 3.4,
          midi: def.tonic - 24 + semi,
          vel: i === 0 ? 0.62 : 0.55,
        });
      });
    }
  }

  // Pad chords, one per bar.
  if (def.pad && def.pad.length) {
    for (let b = 0; b < bars.length; b++) {
      const chord = def.pad[b % def.pad.length];
      chord.forEach((semi) => {
        notes.push({ voice: 'pad', time: b * barSec, dur: barSec, midi: def.tonic - 12 + semi, vel: 0.5 });
      });
    }
  }

  // Bass and chord stabs follow the bar grid.
  const slots = def.drums?.slotsPerBar ?? def.beatsPerBar * 2;
  const slotSec = barSec / slots;
  if (def.bass) {
    for (let b = 0; b < bars.length; b++) {
      const root = def.bass.roots[b % def.bass.roots.length];
      hits(def.bass.pattern, slots).forEach((h) => {
        notes.push({ voice: 'bass', time: at(b * barSec + h.slot * slotSec), dur: slotSec * 1.8, midi: def.tonic - 36 + root, vel: h.soft ? 0.55 : 0.8 });
      });
    }
  }
  if (def.stabs && def.pad && def.pad.length) {
    for (let b = 0; b < bars.length; b++) {
      const chord = def.pad[b % def.pad.length];
      hits(def.stabs, slots).forEach((h) => {
        chord.forEach((semi) => {
          notes.push({ voice: 'santoor', time: at(b * barSec + h.slot * slotSec + jitter()), dur: slotSec, midi: def.tonic + semi, vel: h.soft ? 0.32 : 0.42 });
        });
      });
    }
  }

  // Percussion.
  if (def.drums) {
    const d = def.drums;
    const kinds: ['dha' | 'na' | 'clap' | 'shaker' | 'manjira', string | undefined][] = [
      ['dha', d.dha],
      ['na', d.na],
      ['clap', d.clap],
      ['shaker', d.shaker],
      ['manjira', d.manjira],
    ];
    for (let b = 0; b < bars.length; b++) {
      for (const [voice, pat] of kinds) {
        hits(pat, d.slotsPerBar).forEach((h) => {
          notes.push({
            voice,
            time: at(b * barSec + h.slot * (barSec / d.slotsPerBar) + jitter() * 0.6),
            dur: barSec / d.slotsPerBar,
            midi: voice === 'na' ? def.tonic - 12 : def.tonic,
            vel: Math.min(1, (h.soft ? 0.5 : 0.85) + (rnd() - 0.5) * 0.1),
          });
        });
      }
    }
  }

  // Temple bell / singing bowl.
  if (def.bells) {
    for (const [bar, beat, semi] of def.bells.hits) {
      if (bar >= bars.length) continue;
      notes.push({ voice: def.bells.voice, time: at(bar * barSec + beat * spb), dur: 4, midi: def.tonic + semi, vel: 0.7 });
    }
  }

  notes.sort((a, b) => a.time - b.time);
  return { loopSec, notes };
}

// ── The original tunes ──────────────────────────────────────────────────

const BHUPALI = [0, 2, 4, 7, 9];
const KHAMAJ = [0, 2, 4, 5, 7, 9, 10, 11];
const BILAWAL = [0, 2, 4, 5, 7, 9, 11];
const YAMAN = [0, 2, 4, 6, 7, 9, 11];
const MALKAUNS = [0, 3, 5, 8, 10];
const DURGA = [0, 2, 5, 7, 9];
const SHIVARANJANI = [0, 2, 3, 7, 9];

export const ORIGINAL_TRACK_DEFS: readonly OriginalTrackDef[] = [
  {
    id: 'dj_orig_prabhat_bansuri',
    name: { or: 'ପ୍ରଭାତୀ ବଂଶୀ (ରାଗ ଭୂପାଳୀ)', hi: 'प्रभाती बाँसुरी (राग भूपाली)', en: 'Morning Bansuri (Raga Bhupali)' },
    moodTag: { or: 'ସକାଳ ଓ ଗୀତା ଶ୍ଳୋକ', hi: 'सुबह व गीता श्लोक', en: 'Morning & Gita verse' },
    raga: 'Bhupali',
    bpm: 66,
    beatsPerBar: 4,
    tonic: 74,
    scale: BHUPALI,
    lead: 'bansuri',
    leadGain: 0.9,
    melody:
      "G:1.5 R:0.5 S:1 .D:1 | S:1 R:1 G:2 | P:1 G:0.5 P:0.5 D:1.5 P:0.5 | G:3 -:1 | G:1 P:1 D:1 S':1 | R':1 S':0.5 D:0.5 P:2 | G:1 P:0.5 G:0.5 R:1 G:0.5 R:0.5 | S:3 -:1",
    tanpura: [-5, 0, 0, -12],
    bells: { voice: 'bell', hits: [[0, 0, 12], [4, 0, 19]] },
  },
  {
    id: 'dj_orig_mangal_shehnai',
    name: { or: 'ମଙ୍ଗଳ ସାହାନାଇ (ବିବାହ ଉତ୍ସବ)', hi: 'मंगल शहनाई (शादी उत्सव)', en: 'Mangal Shehnai (Wedding)' },
    moodTag: { or: 'ବିବାହ ଓ ବରଯାତ୍ରୀ', hi: 'शादी व बारात', en: 'Wedding & baraat' },
    raga: 'Khamaj',
    bpm: 96,
    beatsPerBar: 4,
    tonic: 62,
    scale: KHAMAJ,
    lead: 'shehnai',
    leadGain: 0.62,
    melody:
      "S:0.5 G:0.5 m:0.5 P:0.5 D:1 N:1 | S':2 n:0.5 D:0.5 P:1 | m:0.5 P:0.5 D:1 m:0.5 G:0.5 R:1 | S:1 G:1 m:2 | P:1 D:0.5 N:0.5 S':1 R':1 | S':0.5 n:0.5 D:1 P:2 | G:0.5 m:0.5 P:1 m:0.5 G:0.5 R:0.5 G:0.5 | S:3 -:1",
    pad: [[0, 7, 12]],
    drums: { slotsPerBar: 8, dha: 'x..x..x.', na: '..x.x..x', manjira: '.o.o.o.o' },
  },
  {
    id: 'dj_orig_janmotsav',
    name: { or: 'ଜନ୍ମୋତ୍ସବ (ସନ୍ତୁର ଓ ତାଳି)', hi: 'जन्मोत्सव (संतूर व ताली)', en: 'Janmotsav (Santoor & Claps)' },
    moodTag: { or: 'ଜନ୍ମଦିନ ଓ ଅଭିନନ୍ଦନ', hi: 'जन्मदिन व बधाई', en: 'Birthday & congrats' },
    raga: 'Bilawal',
    bpm: 116,
    beatsPerBar: 4,
    tonic: 77,
    scale: BILAWAL,
    lead: 'santoor',
    leadGain: 0.85,
    melody:
      "S:0.5 G:0.5 P:1 G:0.5 P:0.5 D:1 | P:0.5 G:0.5 R:0.5 G:0.5 S:2 | R:0.5 G:0.5 m:1 R:0.5 m:0.5 P:1 | m:0.5 G:0.5 R:0.5 S:0.5 R:2 | S:0.5 G:0.5 P:1 S':1 D:0.5 P:0.5 | D:0.5 N:0.5 S':1 R':0.5 S':0.5 N:1 | D:0.5 P:0.5 m:0.5 G:0.5 R:0.5 G:0.5 m:1 | G:1 R:1 S:2",
    pad: [[0, 4, 7], [-5, -1, 2], [-7, -3, 0], [-5, -1, 2], [0, 4, 7], [-7, -3, 0], [-5, -1, 2], [0, 4, 7]],
    bass: { roots: [0, 7, 5, 7, 0, 5, 7, 0], pattern: 'x...x.o.' },
    stabs: '..x...x.',
    drums: { slotsPerBar: 8, clap: '..x...x.', shaker: 'oxoxoxox', dha: 'x.......' },
  },
  {
    id: 'dj_orig_prem_sandhya',
    name: { or: 'ପ୍ରେମ ସନ୍ଧ୍ୟା (ରାଗ ୟମନ)', hi: 'प्रेम संध्या (राग यमन)', en: 'Prem Sandhya (Raga Yaman)' },
    moodTag: { or: 'ପ୍ରେମ ଓ ବିବାହ ବାର୍ଷିକୀ', hi: 'प्रेम व सालगिरह', en: 'Love & anniversary' },
    raga: 'Yaman',
    bpm: 72,
    beatsPerBar: 3,
    tonic: 76,
    scale: YAMAN,
    lead: 'santoor',
    leadGain: 0.8,
    melody:
      '.N:0.5 R:0.5 G:2 | M:1 G:0.5 R:0.5 G:1 | P:1.5 M:0.5 G:1 | R:3 | G:0.5 M:0.5 D:1 N:1 | S\':2 N:0.5 D:0.5 | P:1 M:1 G:1 | M:0.5 G:0.5 R:2 | .N:0.5 R:0.5 G:1 M:1 | D:1 N:0.5 D:0.5 P:1 | M:0.5 G:0.5 R:1 .N:0.5 R:0.5 | S:3',
    pad: [[0, 4, 7], [0, 4, 7], [2, 6, 9], [2, 6, 9], [-3, 0, 4], [-3, 0, 4], [2, 6, 9], [2, 6, 9], [0, 4, 7], [0, 4, 7], [-5, -1, 2], [0, 4, 7]],
    bass: { roots: [0, 0, 2, 2, -3, -3, 2, 2, 0, 0, -5, 0], pattern: 'x.....' },
    drums: { slotsPerBar: 6, dha: 'x..o..', na: '.oo..o' },
  },
  {
    id: 'dj_orig_shiv_dhyan',
    name: { or: 'ଶିବ ଧ୍ୟାନ (ରାଗ ମାଲକୋଷ)', hi: 'शिव ध्यान (राग मालकौंस)', en: 'Shiv Dhyan (Raga Malkauns)' },
    moodTag: { or: 'ଧ୍ୟାନ ଓ ଶାନ୍ତି', hi: 'ध्यान व शांति', en: 'Meditation & peace' },
    raga: 'Malkauns',
    bpm: 56,
    beatsPerBar: 4,
    tonic: 72,
    scale: MALKAUNS,
    lead: 'bansuri',
    leadGain: 0.8,
    melody:
      "S:2 .n:1 S:1 | g:1.5 m:0.5 g:1 S:1 | m:1 d:1 n:1 d:1 | m:3 -:1 | g:1 m:1 d:0.5 n:0.5 S':1 | n:0.5 d:0.5 m:1 g:1 S:1 | .d:1 .n:1 S:1 g:1 | m:0.5 g:0.5 S:3",
    tanpura: [-7, 0, 0, -12],
    pad: [[-12, -7, 0]],
    bells: { voice: 'bowl', hits: [[0, 0, -12], [4, 0, -7]] },
  },
  {
    id: 'dj_orig_deep_aarti',
    name: { or: 'ଦୀପ ଆରତି (ଘଣ୍ଟି ଓ ମଞ୍ଜିରା)', hi: 'दीप आरती (घंटी व मंजीरा)', en: 'Deep Aarti (Bells & Manjira)' },
    moodTag: { or: 'ପର୍ବ ଓ ପୂଜା', hi: 'पर्व व पूजा', en: 'Festival & puja' },
    raga: 'Khamaj',
    bpm: 92,
    beatsPerBar: 4,
    tonic: 74,
    scale: KHAMAJ,
    lead: 'bansuri',
    leadGain: 0.85,
    melody:
      "S:1 R:0.5 G:0.5 G:1 G:1 | G:0.5 R:0.5 G:0.5 m:0.5 G:1 R:1 | R:1 G:0.5 m:0.5 P:1 P:1 | m:0.5 G:0.5 R:1 S:2 | P:1 D:0.5 P:0.5 m:1 P:1 | D:0.5 n:0.5 D:0.5 P:0.5 m:1 G:1 | G:0.5 m:0.5 P:1 m:0.5 G:0.5 R:1 | S:2 -:2",
    tanpura: [-5, 0, 0, -12],
    drums: { slotsPerBar: 8, dha: 'x...x..o', na: '..x...x.', manjira: 'x.x.x.x.' },
    bells: { voice: 'bell', hits: [[0, 0, 12], [2, 0, 12], [4, 0, 12], [6, 0, 12], [7, 2, 19]] },
  },
  {
    id: 'dj_orig_utsav',
    name: { or: 'ଉତ୍ସବ (ରାଗ ଦୁର୍ଗା)', hi: 'उत्सव (राग दुर्गा)', en: 'Utsav (Raga Durga)' },
    moodTag: { or: 'ପର୍ବ ଓ ମେଳା', hi: 'पर्व व मेला', en: 'Festival & fair' },
    raga: 'Durga',
    bpm: 108,
    beatsPerBar: 4,
    tonic: 74,
    scale: DURGA,
    lead: 'bansuri',
    leadGain: 0.8,
    melody:
      "S:0.5 R:0.5 m:0.5 P:0.5 D:1 P:1 | m:0.5 P:0.5 D:0.5 S':0.5 D:1 P:1 | m:0.5 P:0.5 m:0.5 R:0.5 S:1 .D:1 | S:1 R:0.5 m:0.5 R:2 | P:0.5 P:0.5 D:0.5 S':0.5 R':1 S':1 | D:0.5 S':0.5 D:0.5 P:0.5 m:1 P:1 | D:0.5 P:0.5 m:0.5 R:0.5 m:0.5 P:0.5 m:1 | R:0.5 m:0.5 R:0.5 .D:0.5 S:2",
    second: {
      voice: 'shehnai',
      gain: 0.3,
      melody:
        "-:4 | -:3 S:1 | -:4 | .P:2 .D:2 | -:2 m:1 P:1 | -:4 | -:2 R:1 m:1 | -:2 S:2",
    },
    pad: [[0, 7, 12]],
    drums: { slotsPerBar: 8, dha: 'x..x..x.', na: '.x..x.xx', manjira: 'x.x.x.x.', clap: '....x...' },
    bells: { voice: 'bell', hits: [[0, 0, 12], [4, 0, 12]] },
  },
  {
    id: 'dj_orig_smaran',
    name: { or: 'ସ୍ମରଣ (ରାଗ ଶିବରଞ୍ଜନୀ)', hi: 'स्मरण (राग शिवरंजनी)', en: 'Smaran (Raga Shivaranjani)' },
    moodTag: { or: 'ଶ୍ରଦ୍ଧାଞ୍ଜଳି ଓ ସ୍ମୃତି', hi: 'श्रद्धांजलि व स्मृति', en: 'Tribute & remembrance' },
    raga: 'Shivaranjani',
    bpm: 58,
    beatsPerBar: 4,
    tonic: 72,
    scale: SHIVARANJANI,
    lead: 'bansuri',
    leadGain: 0.78,
    melody:
      "S:1.5 R:0.5 g:2 | R:1 g:0.5 R:0.5 S:2 | .D:1 S:1 R:1 g:1 | P:2.5 g:0.5 R:1 | g:1 P:1 D:1.5 P:0.5 | S':2 D:0.5 P:0.5 g:1 | R:1 g:0.5 R:0.5 S:1 .D:1 | S:3 -:1",
    tanpura: [-5, 0, 0, -12],
    pad: [[-12, -5, 0]],
    bells: { voice: 'bowl', hits: [[0, 0, -12], [4, 0, -5]] },
  },
];

export function getOriginalTrackDef(id: string | undefined): OriginalTrackDef | undefined {
  return ORIGINAL_TRACK_DEFS.find((d) => d.id === id);
}
