// ============================================================================
//  DIVYAJYOTI RINGTONE TUNES — short phone-ringtone tunes composed for this app.
//  Written in sargam on a raga, in the same format as the six DivyaJyoti
//  Originals (originalMusicScore.ts), and played by the same in-app synthesiser
//  (originalMusicSynth.ts). Four bars each, so they repeat like a ringtone.
//  No recording or melody of anyone else is used.
// ============================================================================

import type { OriginalTrackDef } from './originalMusicScore';

const DURGA = [0, 2, 5, 7, 9];
const BHUPALI = [0, 2, 4, 7, 9];
const KHAMAJ = [0, 2, 4, 5, 7, 9, 10, 11];
const BILAWAL = [0, 2, 4, 5, 7, 9, 11];
const BHAIRAV = [0, 1, 4, 5, 7, 8, 11];
const KAFI = [0, 2, 3, 5, 7, 9, 10];

export const RINGTONE_TUNE_DEFS: readonly OriginalTrackDef[] = [
  {
    id: 'dj_ring_aarti',
    name: { or: 'ଆଳତି ରିଙ୍ଗ (ଘଣ୍ଟି ଓ ମଞ୍ଜିରା)', hi: 'आरती रिंग (घंटी व मंजीरा)', en: 'Aarti Ring (Bells & Manjira)' },
    moodTag: { or: 'ସନ୍ତୁର, ରାଗ ଦୁର୍ଗା', hi: 'संतूर, राग दुर्गा', en: 'Santoor, Raga Durga' },
    raga: 'Durga',
    bpm: 104,
    beatsPerBar: 4,
    tonic: 74,
    scale: DURGA,
    lead: 'santoor',
    leadGain: 0.85,
    melody: "S:0.5 R:0.5 m:0.5 P:0.5 D:1 P:1 | m:0.5 P:0.5 D:0.5 S':0.5 R':1 S':1 | D:0.5 P:0.5 m:0.5 R:0.5 m:1 P:1 | R:0.5 m:0.5 R:0.5 S:0.5 S:2",
    tanpura: [-5, 0, 0, -12],
    drums: { slotsPerBar: 8, dha: 'x...x...', na: '..x...x.', manjira: 'x.x.x.x.' },
    bells: { voice: 'bell', hits: [[0, 0, 12], [2, 0, 12]] },
  },
  {
    id: 'dj_ring_bansuri',
    name: { or: 'ବଂଶୀ ଡାକ (ରାଗ ଭୂପାଳୀ)', hi: 'बाँसुरी की पुकार (राग भूपाली)', en: 'Bansuri Call (Raga Bhupali)' },
    moodTag: { or: 'ବଂଶୀ ଓ ତାନପୁରା', hi: 'बाँसुरी व तानपुरा', en: 'Bansuri & tanpura' },
    raga: 'Bhupali',
    bpm: 84,
    beatsPerBar: 4,
    tonic: 74,
    scale: BHUPALI,
    lead: 'bansuri',
    leadGain: 0.9,
    melody: "G:1 P:0.5 D:0.5 S':1.5 D:0.5 | P:1 G:0.5 R:0.5 G:2 | G:0.5 P:0.5 D:0.5 P:0.5 G:1 R:0.5 S:0.5 | R:1 .D:0.5 S:2.5",
    tanpura: [-5, 0, 0, -12],
    bells: { voice: 'bell', hits: [[0, 0, 12]] },
  },
  {
    id: 'dj_ring_shehnai',
    name: { or: 'ଶୁଭ ସାହାନାଇ', hi: 'शुभ शहनाई', en: 'Shubh Shehnai' },
    moodTag: { or: 'ସାହାନାଇ ଓ ଢୋଲକ, ରାଗ ଖମାଜ', hi: 'शहनाई व ढोलक, राग खमाज', en: 'Shehnai & dholak, Raga Khamaj' },
    raga: 'Khamaj',
    bpm: 92,
    beatsPerBar: 4,
    tonic: 62,
    scale: KHAMAJ,
    lead: 'shehnai',
    leadGain: 0.62,
    melody: "S:0.5 R:0.5 G:0.5 m:0.5 P:2 | D:0.5 n:0.5 D:0.5 P:0.5 m:1 G:1 | m:0.5 P:0.5 D:0.5 N:0.5 S':1.5 n:0.5 | D:0.5 P:0.5 m:0.5 G:0.5 R:0.5 G:0.5 S:1",
    pad: [[0, 7, 12]],
    drums: { slotsPerBar: 8, dha: 'x..x..x.', na: '..x.x..x' },
  },
  {
    id: 'dj_ring_santoor_prabhat',
    name: { or: 'ସନ୍ତୁର ପ୍ରଭାତ', hi: 'संतूर प्रभात', en: 'Santoor Prabhat' },
    moodTag: { or: 'ଚଞ୍ଚଳ ସନ୍ତୁର, ରାଗ ବିଲାବଲ', hi: 'चंचल संतूर, राग बिलावल', en: 'Lively santoor, Raga Bilawal' },
    raga: 'Bilawal',
    bpm: 120,
    beatsPerBar: 4,
    tonic: 72,
    scale: BILAWAL,
    lead: 'santoor',
    leadGain: 0.85,
    melody: "S:0.5 G:0.5 P:0.5 S':0.5 G':0.5 S':0.5 P:0.5 G:0.5 | R:0.5 m:0.5 D:0.5 R':0.5 m':0.5 R':0.5 D:0.5 m:0.5 | G:0.5 P:0.5 N:0.5 R':0.5 S':1 P:1 | m:0.5 G:0.5 R:0.5 G:0.5 S:2",
    pad: [[0, 4, 7], [2, 5, 9], [-1, 2, 7], [0, 4, 7]],
    bass: { roots: [0, 2, 7, 0], pattern: 'x...x...' },
    drums: { slotsPerBar: 8, shaker: 'oxoxoxox', clap: '....x...' },
  },
  {
    id: 'dj_ring_bhairav',
    name: { or: 'ପ୍ରାତଃ ଭୈରବ', hi: 'प्रातः भैरव', en: 'Pratah Bhairav' },
    moodTag: { or: 'ବଂଶୀ ଓ ତାନପୁରା, ରାଗ ଭୈରବ', hi: 'बाँसुरी व तानपुरा, राग भैरव', en: 'Bansuri & tanpura, Raga Bhairav' },
    raga: 'Bhairav',
    bpm: 64,
    beatsPerBar: 4,
    tonic: 72,
    scale: BHAIRAV,
    lead: 'bansuri',
    leadGain: 0.85,
    melody: 'S:1 r:1 G:1 m:1 | P:1.5 d:0.5 P:1 m:1 | G:1 m:0.5 G:0.5 r:1 G:0.5 r:0.5 | S:3 -:1',
    tanpura: [-5, 0, 0, -12],
    bells: { voice: 'bowl', hits: [[0, 0, -12], [2, 0, -5]] },
  },
  {
    id: 'dj_ring_utsav',
    name: { or: 'ଉତ୍ସବ ଢୋଲକ (ରାଗ କାଫି)', hi: 'उत्सव ढोलक (राग काफ़ी)', en: 'Utsav Dholak (Raga Kafi)' },
    moodTag: { or: 'ବଂଶୀ, ଢୋଲକ ଓ ମଞ୍ଜିରା', hi: 'बाँसुरी, ढोलक व मंजीरा', en: 'Bansuri, dholak & manjira' },
    raga: 'Kafi',
    bpm: 112,
    beatsPerBar: 4,
    tonic: 74,
    scale: KAFI,
    lead: 'bansuri',
    leadGain: 0.85,
    melody: 'S:0.5 R:0.5 g:0.5 m:0.5 P:1 P:1 | m:0.5 P:0.5 D:0.5 n:0.5 P:1 m:1 | g:0.5 m:0.5 P:0.5 m:0.5 g:0.5 R:0.5 g:1 | R:0.5 g:0.5 R:0.5 S:0.5 S:2',
    pad: [[0, 3, 7], [5, 9, 12], [3, 7, 10], [0, 3, 7]],
    bass: { roots: [0, 5, 3, 0], pattern: 'x...x.o.' },
    drums: { slotsPerBar: 8, dha: 'x..x..x.', na: '.x..x.x.', manjira: 'x.x.x.x.', clap: '....x...' },
  },
];
