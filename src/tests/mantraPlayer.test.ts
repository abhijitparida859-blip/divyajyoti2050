// A mantra heard 11, 108 or 1008 times (26 Dec 2026): told once and counted once for each japa, one opening, one
// ending, music without a gap in between. The sound card is a made one: its clock is moved by the test.
import { existsSync, readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MANTRA_LIBRARY } from '../core/japa/mantra_library';
import { cycleBeats, cycleSeconds, loadMantraMusic, MANTRA_MUSIC, MANTRA_VOICES, musicFor, PHRASE_BEATS, type MantraMusic, type MantraVoice } from '../core/japa/mantraVoices';

type Started = { url: string; at: number; offset: number; len: number; stop: number };
let clock = 0;
let started: Started[] = [];
let state = 'running';
const param = () => ({ value: 1, setValueAtTime() {}, linearRampToValueAtTime() {}, setTargetAtTime() {}, cancelScheduledValues() {} });
const node = () => ({ gain: param(), connect() {}, disconnect() {} });
const ac = {
  get currentTime() { return clock; },
  get state() { return state; },
  resume: async () => { state = 'running'; },
  destination: {},
  createGain: node,
  createBufferSource() {
    const s: { buffer: { url: string } | null; playbackRate: { value: number }; connect(): void; onended: unknown; start(at: number, o?: number, d?: number): void; stop(at: number): void; me?: Started } = {
      buffer: null, playbackRate: { value: 1 }, connect() {}, onended: null,
      start(at, offset = 0, len = 99) { s.me = { url: s.buffer!.url, at, offset, len, stop: Infinity }; started.push(s.me); },
      stop(at) { if (s.me) s.me.stop = Math.min(s.me.stop, at); },
    };
    return s;
  },
};
vi.mock('../core/audio/soundPlayer', () => ({ soundContext: () => ac, soundOutput: () => null }));

import { MantraPlayer, nextPhrase, type MantraPlayerState } from '../core/audio/mantraPlayer';

beforeEach(() => {
  vi.useFakeTimers();
  clock = 5;
  started = [];
  state = 'running';
  vi.stubGlobal('window', { OfflineAudioContext: class { decodeAudioData(d: { url: string }) { return Promise.resolve({ url: d.url }); } } });
  vi.stubGlobal('fetch', async (url: string) => ({ ok: true, arrayBuffer: async () => ({ url }) }));
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const seeded = () => {
  let s = 3;
  return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
};
/** Lets the clock run; `step` = how often the page gets to look (0.1 s, 1 s when it is hidden). */
function run(player: MantraPlayer, maxSec: number, step = 0.1, each?: () => void) {
  const end = clock + maxSec;
  while (clock < end && player.now !== 'idle') {
    clock += step;
    each?.();
    vi.advanceTimersByTime(100);
  }
}
async function listen(voice: MantraVoice, music: MantraMusic | null, target: number, from = 0, step = 0.1, each?: (add: () => void, count: number) => void) {
  let count = from;
  const states: MantraPlayerState[] = [];
  const player: MantraPlayer = new MantraPlayer({ onJapa: () => { count++; }, told: () => count, left: () => target - count, onState: (s) => states.push(s), onProblem: () => states.push('idle') }, seeded());
  await player.start(voice, music, 1);
  run(player, target * 20 + 200, step, each && (() => each(() => { count++; if (count >= target) player.finish(); }, count)));
  const heard = started.filter((s) => s.url === voice.url && s.stop > s.at + 0.5);
  return { count, states, heard, beds: started.filter((s) => music && s.url === music.url && s.stop > s.at + 0.05), player };
}
const stripAt = (m: MantraMusic, offset: number) => Object.entries(m.strips).find(([, [f, l]]) => offset >= f - 1e-6 && offset < f + l)![0];

describe('a mantra heard many times', () => {
  for (const target of [11, 108, 1008]) {
    it(`${target} japa: the mantra ${target} times, counted ${target} times, one opening and one ending`, async () => {
      for (const v of target === 1008 ? [MANTRA_VOICES[2]] : MANTRA_VOICES) {
        started = [];
        const music = musicFor(v, 'auto')!;
        const r = await listen(v, music, target);
        expect(r.count).toBe(target);
        expect(r.heard.length).toBe(target);
        expect(r.states).toEqual(['loading', 'playing', 'ending', 'idle']);
        const strips = r.beds.map((b) => ({ ...b, strip: stripAt(music, b.offset) }));
        expect(strips.filter((s) => s.strip === 'intro').length).toBe(1);
        expect(strips.filter((s) => s.strip === 'outro').length).toBe(1);
        // the ending begins within a beat of the last word
        const lastWord = r.heard[target - 1].at + v.spoken;
        const outro = strips.find((s) => s.strip === 'outro')!;
        expect(outro.at - lastWord).toBeLessThan(music.beat + 0.6);
        // no two japa overlap, and no long hole but for the piece after every 27
        for (let i = 1; i < target; i++) {
          const gap = r.heard[i].at - (r.heard[i - 1].at + v.spoken);
          expect(gap).toBeGreaterThan(0.7);
          expect(gap).toBeLessThan(i % 27 === 0 ? 2.1 * PHRASE_BEATS * music.beat + 4 : 4.1);
        }
        expect(strips.filter((s) => s.strip === 'rest').length).toBe(Math.ceil(target / 27) - 1);
        // music without a hole: a new phrase every eight beats
        const starts = [...new Set(strips.filter((s) => /intro|base|rest/.test(s.strip)).map((s) => s.at.toFixed(3)))].map(Number);
        for (let i = 1; i < starts.length; i++) expect(starts[i] - starts[i - 1]).toBeCloseTo(PHRASE_BEATS * music.beat, 2);
      }
    }, 60_000);
  }

  it('never sounds like a short loop: many different phrases follow each other', () => {
    for (const m of MANTRA_MUSIC) {
      const rnd = seeded();
      let last: ReturnType<typeof nextPhrase> = [];
      const all: string[] = [];
      for (let i = 1; i < 200; i++) {
        last = nextPhrase(m, i, last, rnd);
        for (const s of last) expect(m.strips[s.strip], `${m.id} ${s.strip}`).toBeTruthy();
        all.push(last.map((s) => s.strip).join('+'));
      }
      expect(new Set(all).size).toBeGreaterThan(6);
      let same = 0;
      for (let i = 1; i < all.length; i++) if (all[i] === all[i - 1]) same++;
      expect(same).toBeLessThan(8);
    }
  });

  it('counts right when the page is hidden and looks only once a second', async () => {
    const v = MANTRA_VOICES[2];
    const r = await listen(v, musicFor(v, 'auto'), 108, 0, 1);
    expect([r.count, r.heard.length]).toEqual([108, 108]);
  });

  it('goes on at the count where it was left, without the opening', async () => {
    const v = MANTRA_VOICES[0];
    const music = musicFor(v, 'auto')!;
    const r = await listen(v, music, 108, 100);
    expect([r.count, r.heard.length]).toEqual([108, 8]);
    expect(r.beds.some((b) => stripAt(music, b.offset) === 'intro')).toBe(false);
  });

  it('ends when the thumb counts along and fills the round first', async () => {
    const v = MANTRA_VOICES[2];
    let taps = 0;
    const r = await listen(v, musicFor(v, 'auto'), 27, 0, 0.1, (add, count) => {
      if (clock > 5 + 12 + taps * 3 && count < 27) { taps++; add(); }
    });
    expect(r.count).toBe(27);
    expect(r.heard.length).toBeLessThan(27);
    expect(r.states.at(-1)).toBe('idle');
  });

  it('a stop in the middle leaves the half-told japa uncounted; music off: the voice alone', async () => {
    const v = MANTRA_VOICES[0];
    let count = 0;
    const p = new MantraPlayer({ onJapa: () => { count++; }, told: () => count, left: () => 108 - count, onState: () => {}, onProblem: () => {} }, seeded());
    await p.start(v, null, 1);
    run(p, 11.22 + 3);
    expect(count).toBe(1);
    p.stop();
    clock += 60;
    vi.advanceTimersByTime(5000);
    expect([count, p.now]).toEqual([1, 'idle']);
    expect(started.every((s) => s.url === v.url)).toBe(true);
    expect(cycleSeconds(v.spoken, null)).toBeGreaterThan(v.spoken + 1);
  });

  it('waits through a phone call and says when a file does not come', async () => {
    const v = MANTRA_VOICES[2];
    let count = 0;
    const p = new MantraPlayer({ onJapa: () => { count++; }, told: () => count, left: () => 5 - count, onState: () => {}, onProblem: () => { count = -1; } }, seeded());
    await p.start(v, musicFor(v, 'auto'), 1);
    state = 'interrupted';
    vi.advanceTimersByTime(100);
    expect(state).toBe('running');
    p.stop();
    vi.stubGlobal('fetch', async () => ({ ok: false, status: 404 }));
    await p.start({ ...v, url: '/audio/mantra/none.mp3' }, null, 1);
    expect([count, p.now]).toEqual([-1, 'idle']);
  });
});

describe('the files and the words', () => {
  it('are in the app, small, and say what the library says', () => {
    let all = 0;
    for (const f of [...MANTRA_VOICES, ...MANTRA_MUSIC]) {
      const p = resolve(__dirname, '../../public', f.url.slice(1));
      expect(existsSync(p), f.url).toBe(true);
      all += statSync(p).size;
    }
    expect(all).toBeLessThan(6_000_000);
    const plain = (s: string) => s.replace(/[\s।॥]/g, '');
    for (const v of MANTRA_VOICES) {
      const m = MANTRA_LIBRARY.find((x) => x.id === v.mantraId)!;
      const texts = [m.text.original, ...(m.verses ?? []).map((x) => x.sanskrit)].map(plain);
      expect(texts, v.mantraId).toContain(plain(v.text));
      for (const mu of MANTRA_MUSIC) expect(cycleBeats(v.spoken, mu) % mu.grid).toBe(0);
    }
  });
  it('keeps the choice of music, and wrong data does no harm', () => {
    const box = new Map<string, string>();
    vi.stubGlobal('localStorage', { getItem: (k: string) => box.get(k) ?? null, setItem: (k: string, v: string) => box.set(k, v) });
    expect(loadMantraMusic()).toEqual({ music: 'auto', volume: 1 });
    box.set('divyajyoti_mala_music_prefs_v1', '{"music":"rock","volume":90}');
    expect(loadMantraMusic()).toEqual({ music: 'auto', volume: 1 });
    expect(readFileSync(resolve(__dirname, '../core/backup/backupData.ts'), 'utf8')).toContain('divyajyoti_mala_music_prefs_v1');
  });
});

describe('the page', () => {
  const page = readFileSync(resolve(__dirname, '../components/mala/DigitalMala108.tsx'), 'utf8').replace(/\r\n/g, '\n');
  it('counts through the present counter and lets the music come to its end', () => {
    expect(page).toContain('onJapa: () => advanceRef.current()');
    expect(page).toContain('left: () => targetRef.current - beadRef.current');
    expect(page).toMatch(/if \(nextBead >= target && !celebratedRef\.current\) \{[\s\S]{0,200}endVoice\(\)/);
  });
  it('says that a computer made the voice, and names its source', () => {
    expect(readFileSync(resolve(__dirname, '../components/mala/MantraVoiceCard.tsx'), 'utf8')).toContain('The voice is made by a computer');
    expect(readFileSync(resolve(__dirname, '../components/settings/SourcesSheet.tsx'), 'utf8')).toContain('Vagdhenu');
  });
});
