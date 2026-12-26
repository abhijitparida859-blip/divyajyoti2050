// ============================================================================
//  PAGE-TURN SOUND — the paper sound of every book and of the calendar's months
//  (paperSound.ts makes it, soundPlayer.ts plays it).
//  • It lasts as long as the page moves, so the landing is heard when it is seen.
//  • A page held by the finger: the lift is heard first, the fall when it is let go.
//  • Only one page is heard at a time: the next one takes over from the last.
//  • The reader chooses on / off, the paper and how loud (book/BookSettings.tsx).
// ============================================================================
import { useEffect, useState } from 'react';
import { paperSteps, type PaperId, type PaperPart } from './paperSound';
import type { KitSound } from './soundKit';
import { playBuffer, soundContext, toBuffer, type Playing } from './soundPlayer';

/** '0' = off. */
const ON_KEY = 'dj_book_page_sound_v1';
/** Which paper and how loud. */
const KIND_KEY = 'dj_book_page_paper_v1';
const CHANGED = 'dj:page-sound-changed';

export const PAGE_PAPERS: ReadonlyArray<{ id: PaperId; name: { or: string; hi: string; en: string } }> = [
  { id: 'pothi', name: { or: 'ପୁରୁଣା ପୋଥି', hi: 'पुरानी पोथी', en: 'Old book' } },
  { id: 'patla', name: { or: 'ପତଳା କାଗଜ', hi: 'पतला काग़ज़', en: 'Thin paper' } },
  { id: 'karara', name: { or: 'ମୋଟା କାଗଜ', hi: 'मोटा काग़ज़', en: 'Thick paper' } },
];
export const PAGE_VOLUME_MIN = 0.25;
export const PAGE_VOLUME_MAX = 2;

export interface PageSoundSetting {
  on: boolean;
  paper: PaperId;
  /** 1 = as made. */
  volume: number;
}
export const DEFAULT_PAGE_SOUND: PageSoundSetting = { on: true, paper: 'pothi', volume: 1 };

const clampVolume = (v: unknown): number =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(PAGE_VOLUME_MAX, Math.max(PAGE_VOLUME_MIN, v)) : DEFAULT_PAGE_SOUND.volume;

export function readPageSound(): PageSoundSetting {
  try {
    if (typeof localStorage === 'undefined') return { ...DEFAULT_PAGE_SOUND };
    const kept = JSON.parse(localStorage.getItem(KIND_KEY) || '{}') as Partial<PageSoundSetting>;
    return {
      on: localStorage.getItem(ON_KEY) !== '0',
      paper: PAGE_PAPERS.find((p) => p.id === kept.paper)?.id ?? DEFAULT_PAGE_SOUND.paper,
      volume: clampVolume(kept.volume),
    };
  } catch {
    return { ...DEFAULT_PAGE_SOUND };
  }
}

export function savePageSound(patch: Partial<PageSoundSetting>): void {
  const next = { ...readPageSound(), ...patch };
  next.volume = clampVolume(next.volume);
  try {
    localStorage.setItem(ON_KEY, next.on ? '1' : '0');
    localStorage.setItem(KIND_KEY, JSON.stringify({ paper: next.paper, volume: next.volume }));
  } catch {
    /* storage unavailable */
  }
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') window.dispatchEvent(new CustomEvent(CHANGED, { detail: next }));
}

export function usePageSound(): PageSoundSetting {
  const [s, setS] = useState(readPageSound);
  useEffect(() => {
    const sync = (e: Event) => setS((e as CustomEvent<PageSoundSetting>).detail ?? readPageSound());
    window.addEventListener(CHANGED, sync);
    return () => window.removeEventListener(CHANGED, sync);
  }, []);
  return s;
}

export const isPageTurnSoundOn = (): boolean => readPageSound().on;
export const setPageTurnSoundOn = (on: boolean): void => savePageSound({ on });

// ── Making and keeping ──────────────────────────────────────────────────────

const VARIANTS: Record<PaperPart, number> = { full: 3, lift: 2, fall: 2 };
/** Lengths a sound is made in (ms); the page's own time lies close to one of them and the rest is a hair of speed. */
const LENGTHS: Record<PaperPart, readonly number[]> = {
  full: [210, 242, 280, 322, 366, 414, 460, 530, 600, 690, 790, 910, 1050, 1200, 1380, 1520],
  lift: [250],
  fall: [160, 220, 300, 400, 520, 700, 950],
};
const nearest = (list: readonly number[], ms: number) => list.reduce((a, b) => (Math.abs(b - ms) < Math.abs(a - ms) ? b : a));

interface Job {
  steps: Generator<void, KitSound, void>;
  /** Made, not played yet. */
  sound: KitSound | null;
  /** Played before: only this is kept. */
  buffer: AudioBuffer | null;
}
/** Made or being made; the oldest are let go. */
const jobs = new Map<string, Job>();
const KEEP = 14;

function jobFor(paper: PaperId, part: PaperPart, length: number, variant: number): Job {
  const key = [paper, part, length, variant].join();
  let job = jobs.get(key);
  if (job) jobs.delete(key);
  else job = { steps: paperSteps(paper, variant, length / 1000, part), sound: null, buffer: null };
  jobs.set(key, job); // newest last
  if (jobs.size > KEEP) jobs.delete(jobs.keys().next().value as string);
  return job;
}
const isReady = (job: Job) => !!(job.sound || job.buffer);

/** Works on a sound for about `ms` milliseconds; true when it is ready. */
function workOn(job: Job, ms: number): boolean {
  const until = performance.now() + ms;
  while (!isReady(job)) {
    const step = job.steps.next();
    if (step.done) job.sound = step.value;
    else if (performance.now() >= until) return false;
  }
  return true;
}

let warming = 0;
/**
 * Makes the sounds of the coming turns ready, a few milliseconds at a time, so that the first page
 * already sounds and nothing stutters. Called when a book is opened or touched; `ms` = a whole turn.
 */
export function warmPageSound(ms: number): void {
  if (typeof window === 'undefined' || warming || !readPageSound().on) return;
  const { paper } = readPageSound();
  const list: Job[] = [
    jobFor(paper, 'full', nearest(LENGTHS.full, ms), turned.full % VARIANTS.full),
    jobFor(paper, 'lift', LENGTHS.lift[0], turned.lift % VARIANTS.lift),
    jobFor(paper, 'fall', nearest(LENGTHS.fall, ms * 0.5), turned.fall % VARIANTS.fall),
  ].filter((j) => !isReady(j));
  const go = () => {
    warming = 0;
    while (list.length && isReady(list[0])) list.shift();
    if (!list.length) return;
    workOn(list[0], 4);
    warming = window.setTimeout(go, 8);
  };
  if (list.length) warming = window.setTimeout(go, 0);
}

// ── Playing ─────────────────────────────────────────────────────────────────

const turned: Record<PaperPart, number> = { full: 0, lift: 0, fall: 0 };
let now: Playing | null = null;
let asked = 0;

/**
 * The page begins to move and will lie still in `ms`. Safe anywhere; does nothing without sound
 * or while the app is in the background.
 */
export function playPageTurnSound(ms = 690, part: PaperPart = 'full', softer = 1): void {
  const { on, paper, volume } = readPageSound();
  if (!on || (typeof document !== 'undefined' && document.hidden)) return;
  const ac = soundContext();
  if (!ac) return;
  const length = nearest(LENGTHS[part], ms);
  const variant = turned[part]++ % VARIANTS[part];
  const job = jobFor(paper, part, length, variant);
  const mine = ++asked;
  const t0 = performance.now();
  // The page turned before goes quiet as this one starts: quick turns never pile up.
  now?.stop(0.07);
  now = null;
  const start = (late: number) => {
    const rate = part === 'lift' ? 1 : length / ms;
    try {
      job.buffer ??= toBuffer(ac, job.sound as KitSound);
      job.sound = null;
      now = playBuffer(ac, job.buffer, { volume: volume * softer, rate, skip: (late / 1000) * rate, fadeIn: late > 20 ? 0.03 : undefined });
    } catch {
      /* this phone cannot play it */
    }
  };
  if (workOn(job, 10)) start(0);
  else {
    // Not ready on a slow phone: the page moves on, and the sound joins it at the right place.
    const go = () => {
      const late = performance.now() - t0;
      if (mine !== asked || late > ms * 0.75) return;
      if (workOn(job, 8)) start(performance.now() - t0);
      else window.setTimeout(go, 8);
    };
    window.setTimeout(go, 8);
  }
  // The next one of this kind is made ready while this one is heard.
  if (typeof window !== 'undefined') window.setTimeout(() => warmPageSound(part === 'full' ? ms : 690), Math.min(ms, 400));
}
