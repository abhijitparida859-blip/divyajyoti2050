// One breath practice from its first in-breath to its end: which step runs now, how much is done, and what
// the user is told to do. Pure maths and words only; the page (CalmStudio) keeps the clock.
import type { BreathPhaseKind, BreathProgram } from './sadhanaCatalog';

type Tri = Record<'or' | 'hi' | 'en', string>;

export interface RoundStep {
  kind: BreathPhaseKind;
  seconds: number;
  rapidStroke?: boolean;
  strokeIndex?: number;
}

export interface RunState {
  /** 1 … program.rounds */
  round: number;
  /** Step inside the round. */
  idx: number;
  /** Seconds done of that step. */
  elapsed: number;
  /** How many whole practices were finished since the page was opened. */
  completed: number;
}
export const RUN_START: RunState = { round: 1, idx: 0, elapsed: 0, completed: 0 };

export function getRoundSequence(program: BreathProgram, includeRest: boolean): RoundStep[] {
  const cycles = program.cyclesPerRound ?? 1;
  const out: RoundStep[] = [];
  for (let c = 0; c < cycles; c++) {
    for (const ph of program.phases) {
      out.push({ kind: ph.kind, seconds: ph.seconds, rapidStroke: cycles > 1, strokeIndex: cycles > 1 ? c + 1 : undefined });
    }
  }
  if (program.holdAfterCyclesSec && program.holdAfterCyclesSec > 0) out.push({ kind: 'hold', seconds: program.holdAfterCyclesSec });
  if (includeRest && program.restSec > 0) out.push({ kind: 'rest', seconds: program.restSec });
  return out;
}

/** The practice `dt` seconds later. At its end it stands at the start again with `completed` one higher. */
export function advanceRun(program: BreathProgram, st: RunState, dt: number): RunState {
  let { round, idx, elapsed } = st;
  let left = Math.max(0, dt);
  let seq = getRoundSequence(program, round < program.rounds);
  if (!seq.length) return st;
  idx = Math.min(idx, seq.length - 1);
  for (;;) {
    const need = seq[idx].seconds - elapsed;
    if (left < need - 1e-6) return { round, idx, elapsed: elapsed + left, completed: st.completed };
    left -= Math.max(0, need);
    elapsed = 0;
    idx += 1;
    if (idx >= seq.length) {
      if (round >= program.rounds) return { ...RUN_START, completed: st.completed + 1 };
      round += 1;
      idx = 0;
      seq = getRoundSequence(program, round < program.rounds);
    }
  }
}

/** Seconds of this practice that are really done. */
export function runSeconds(program: BreathProgram, st: RunState): number {
  const full = getRoundSequence(program, true).reduce((s, x) => s + x.seconds, 0);
  const seq = getRoundSequence(program, st.round < program.rounds);
  return full * (st.round - 1) + seq.slice(0, st.idx).reduce((s, x) => s + x.seconds, 0) + st.elapsed;
}

/** Seconds of the whole practice (the last round has no rest after it). */
export function programSeconds(program: BreathProgram): number {
  const full = getRoundSequence(program, true).reduce((s, x) => s + x.seconds, 0);
  return full * (program.rounds - 1) + getRoundSequence(program, false).reduce((s, x) => s + x.seconds, 0);
}

/** 0 … 1: how much of the breathing is done. It rests while the breath is held, so a line drawn by it rests too. */
export function lineDone(program: BreathProgram, st: RunState): number {
  const moves = (x: RoundStep) => x.kind === 'inhale' || x.kind === 'exhale';
  const seq = getRoundSequence(program, false);
  const perRound = seq.filter(moves).reduce((s, x) => s + x.seconds, 0);
  const cur = seq[st.idx];
  const here = seq.slice(0, st.idx).filter(moves).reduce((s, x) => s + x.seconds, 0) + (cur && moves(cur) ? Math.min(cur.seconds, st.elapsed) : 0);
  return perRound ? Math.min(1, ((st.round - 1) * perRound + here) / (perRound * program.rounds)) : 0;
}
/** How full the lungs are now, 0 empty … 1 full; the pictures move with it. */
export function breathLevel(kind: BreathPhaseKind, progress: number): number {
  const p = Math.max(0, Math.min(1, progress));
  const ease = p * p * (3 - 2 * p);
  if (kind === 'inhale') return ease;
  if (kind === 'hold') return 1;
  if (kind === 'exhale') return 1 - ease;
  return 0;
}

export type AirWay = 'left' | 'right' | 'both' | 'mouth' | 'closed';

/** Where the air goes. Alternate breathing: odd rounds in left, out right; even rounds in right, out left. */
export function airWay(programId: string, round: number, kind: BreathPhaseKind): AirWay {
  if (kind === 'hold' || kind === 'holdEmpty') return 'closed';
  if (kind === 'rest') return 'both';
  if (programId === 'nadi-shodhana') return (round % 2 === 1) === (kind === 'inhale') ? 'left' : 'right';
  if ((programId === 'sheetali' || programId === 'sheetkari') && kind === 'inhale') return 'mouth';
  if (programId === 'p478' && kind === 'exhale') return 'mouth';
  return 'both';
}

const SAY: Record<BreathPhaseKind, Tri> = {
  inhale: { or: 'ଶ୍ୱାସ ନିଅନ୍ତୁ', hi: 'साँस भरें', en: 'Breathe in' },
  hold: { or: 'ଶ୍ୱାସ ଧରି ରଖନ୍ତୁ', hi: 'साँस रोकें', en: 'Hold' },
  exhale: { or: 'ଶ୍ୱାସ ଛାଡ଼ନ୍ତୁ', hi: 'साँस छोड़ें', en: 'Breathe out' },
  holdEmpty: { or: 'ବାହାରେ ରୋକନ୍ତୁ', hi: 'बाहर ही रोकें', en: 'Stay empty' },
  rest: { or: 'ସାଧାରଣ ଶ୍ୱାସ ନିଅନ୍ତୁ', hi: 'सामान्य साँस लें', en: 'Breathe normally' },
};

const OWN_WORDS: Record<string, Partial<Record<BreathPhaseKind, Tri>>> = {
  bhramari: { exhale: { or: 'ଗୁଞ୍ଜନ କରି ଛାଡ଼ନ୍ତୁ', hi: 'गुंजन करते हुए छोड़ें', en: 'Hum as you breathe out' } },
  ujjayi: {
    inhale: { or: 'କଣ୍ଠର ମୃଦୁ ଶବ୍ଦ ସହ ନିଅନ୍ତୁ', hi: 'गले की हल्की आवाज़ से भरें', en: 'In, with a soft throat sound' },
    exhale: { or: 'କଣ୍ଠର ମୃଦୁ ଶବ୍ଦ ସହ ଛାଡ଼ନ୍ତୁ', hi: 'गले की हल्की आवाज़ से छोड़ें', en: 'Out, with a soft throat sound' },
  },
  p478: { exhale: { or: 'ପାଟିରୁ ଧୀରେ ଛାଡ଼ନ୍ତୁ', hi: 'मुँह से धीरे छोड़ें', en: 'Out slowly through the mouth' } },
  kapalabhati: {
    inhale: { or: 'ଶ୍ୱାସ ଆପେ ଆସୁ', hi: 'साँस अपने आप आने दें', en: 'Let the breath come in' },
    exhale: { or: 'ଝଟକାରେ ବାହାରକୁ', hi: 'झटके से बाहर', en: 'Sharp breath out' },
  },
  bhastrika: {
    inhale: { or: 'ବେଗରେ ନିଅନ୍ତୁ', hi: 'तेज़ी से भरें', en: 'Quick breath in' },
    exhale: { or: 'ବେଗରେ ଛାଡ଼ନ୍ତୁ', hi: 'तेज़ी से छोड़ें', en: 'Quick breath out' },
  },
  sheetali: {
    inhale: { or: 'ଜିଭ ନଳୀରୁ ନିଅନ୍ତୁ', hi: 'जीभ की नली से भरें', en: 'In through the rolled tongue' },
    exhale: { or: 'ନାକରୁ ଧୀରେ ଛାଡ଼ନ୍ତୁ', hi: 'नाक से धीरे छोड़ें', en: 'Out slowly through the nose' },
  },
  sheetkari: {
    inhale: { or: 'ଦାନ୍ତ ମଝିରୁ ନିଅନ୍ତୁ', hi: 'दाँतों के बीच से भरें', en: 'In between the teeth' },
    exhale: { or: 'ନାକରୁ ଧୀରେ ଛାଡ଼ନ୍ତୁ', hi: 'नाक से धीरे छोड़ें', en: 'Out slowly through the nose' },
  },
  dirgha: {
    inhale: { or: 'ପେଟ, ପଞ୍ଜରା, ଛାତି ଭରନ୍ତୁ', hi: 'पेट, पसलियाँ, छाती भरें', en: 'Fill belly, ribs, chest' },
    exhale: { or: 'ଛାତି, ପଞ୍ଜରା, ପେଟ ଖାଲି', hi: 'छाती, पसलियाँ, पेट खाली', en: 'Empty chest, ribs, belly' },
  },
};

const NOSTRIL: Record<'inhale' | 'exhale', Record<'left' | 'right', Tri>> = {
  inhale: {
    left: { or: 'ବାମ ନାକପୁଡ଼ାରୁ ନିଅନ୍ତୁ', hi: 'बायीं नासिका से भरें', en: 'In through the left nostril' },
    right: { or: 'ଡାହାଣ ନାକପୁଡ଼ାରୁ ନିଅନ୍ତୁ', hi: 'दायीं नासिका से भरें', en: 'In through the right nostril' },
  },
  exhale: {
    left: { or: 'ବାମ ନାକପୁଡ଼ାରୁ ଛାଡ଼ନ୍ତୁ', hi: 'बायीं नासिका से छोड़ें', en: 'Out through the left nostril' },
    right: { or: 'ଡାହାଣ ନାକପୁଡ଼ାରୁ ଛାଡ଼ନ୍ତୁ', hi: 'दायीं नासिका से छोड़ें', en: 'Out through the right nostril' },
  },
};

/** The one line that tells the user what to do now, for this practice and this round. */
export function phaseSays(programId: string, round: number, kind: BreathPhaseKind, language: 'or' | 'hi' | 'en'): string {
  const way = airWay(programId, round, kind);
  if ((way === 'left' || way === 'right') && (kind === 'inhale' || kind === 'exhale')) return NOSTRIL[kind][way][language];
  return (OWN_WORDS[programId]?.[kind] ?? SAY[kind])[language];
}

/** Short names of the steps for counts such as "In 4 · Hold 7 · Out 8". */
export const PHASE_SHORT: Record<BreathPhaseKind, Tri> = {
  inhale: { or: 'ନିଅନ୍ତୁ', hi: 'भरें', en: 'In' },
  hold: { or: 'ଧରନ୍ତୁ', hi: 'रोकें', en: 'Hold' },
  exhale: { or: 'ଛାଡ଼ନ୍ତୁ', hi: 'छोड़ें', en: 'Out' },
  holdEmpty: { or: 'ରୋକନ୍ତୁ', hi: 'ठहरें', en: 'Empty' },
  rest: { or: 'ବିଶ୍ରାମ', hi: 'विश्राम', en: 'Rest' },
};
