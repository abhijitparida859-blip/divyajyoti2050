// A recited mantra, told again and again, with music that never stops under it.
//   opening (once) | japa, japa, japa … | after every 27th a short piece for the instruments | ending (once)
// The voice clip holds the mantra once. Each japa starts it once and is counted once, at its last word. The music is
// laid from strips of eight beats in an order that keeps changing, so it has no seam however long it goes. Everything
// is placed on the clock of the sound card ahead of time: a busy or dimmed phone changes neither the beat nor the count.
import { cycleBeats, cycleSeconds, PHRASE_BEATS, type MantraMusic, type MantraVoice } from '../japa/mantraVoices';
import { soundContext, soundOutput } from './soundPlayer';

const RATE = 32000;
/** A piece of music is placed so long before it is heard (a hidden page looks only once a second). */
const AHEAD = 2.6;
/** The instruments alone, after so many japa. */
const REST_EVERY = 27;
const DUCK = 0.6;

export type LaidStrip = { strip: string; gain: number };

/** What sounds in the next eight beats: a bed always, most times a figure over it, and the rhythm. */
export function nextPhrase(m: MantraMusic, index: number, before: readonly LaidStrip[], rnd: () => number): LaidStrip[] {
  const was = new Set(before.map((s) => s.strip));
  const soft = () => 0.88 + 0.2 * rnd();
  const out: LaidStrip[] = [{ strip: was.has('base1') && rnd() < 0.7 ? 'base2' : 'base1', gain: 1 }];
  const figures = ['fig1', 'fig2', 'fig3'].filter((f) => f in m.strips && !was.has(f));
  if (index === 1 || rnd() < 0.84) out.push({ strip: figures[Math.floor(rnd() * figures.length)], gain: soft() });
  if ('beat1' in m.strips) {
    // It comes in softly, is full most of the time, and now and then rests for a phrase.
    if (index <= 2) out.push({ strip: 'beat1', gain: 0.9 });
    else if (rnd() < 0.86 || !(was.has('beat1') || was.has('beat2'))) out.push({ strip: rnd() < 0.72 ? 'beat2' : 'beat1', gain: soft() });
  }
  return out;
}

// ---------------------------------------------------------------- the files
const files = new Map<string, Promise<AudioBuffer>>();

function decode(ac: AudioContext, data: ArrayBuffer): Promise<AudioBuffer> {
  // At the rate of the file: a long music file then takes a third less memory than at 48 kHz.
  const O = window.OfflineAudioContext || (window as unknown as { webkitOfflineAudioContext?: typeof OfflineAudioContext }).webkitOfflineAudioContext;
  const by = O ? new O(2, 1, RATE) : ac;
  return new Promise((ok, no) => {
    const p = by.decodeAudioData(data, ok, no) as Promise<AudioBuffer> | undefined;
    p?.then?.(ok, no);
  });
}

function load(ac: AudioContext, url: string): Promise<AudioBuffer> {
  const kept = files.get(url);
  if (kept) return kept;
  const p = fetch(url)
    .then((r) => {
      if (!r.ok) throw new Error(`${url} ${r.status}`);
      return r.arrayBuffer();
    })
    .then((d) => decode(ac, d));
  // One music and three voices are kept, no more.
  const same = [...files.keys()].filter((k) => k.includes('/music-') === url.includes('/music-'));
  if (same.length >= (url.includes('/music-') ? 1 : 3)) files.delete(same[0]);
  files.set(url, p);
  p.catch(() => files.delete(url));
  return p;
}

// ---------------------------------------------------------------- the player
export type MantraPlayerState = 'idle' | 'loading' | 'playing' | 'ending';

export interface MantraPlayerEvents {
  /** A japa was told to its last word. */
  onJapa: () => void;
  /** Japa still to tell, after onJapa was heard (the thumb may count along). */
  left: () => number;
  /** Japa told in this round. */
  told: () => number;
  onState: (s: MantraPlayerState) => void;
  onProblem: () => void;
}

interface Sung {
  at: number;
  end: number;
  counted: boolean;
  src: AudioBufferSourceNode;
  gain: GainNode;
}

export class MantraPlayer {
  private ac: AudioContext | null = null;
  private state: MantraPlayerState = 'idle';
  private run = 0;
  private timer: ReturnType<typeof setInterval> | null = null;
  private voice: MantraVoice | null = null;
  private voiceBuf: AudioBuffer | null = null;
  private music: MantraMusic | null = null;
  private musicBuf: AudioBuffer | null = null;
  /** Everything of this run hangs here: one fade ends it all. */
  private master: GainNode | null = null;
  private bed: GainNode | null = null;
  private duck: GainNode | null = null;
  private level: GainNode | null = null;
  private laid: { src: AudioBufferSourceNode; at: number }[] = [];
  private sung: Sung[] = [];
  private phrase = 0;
  private phraseAt = 0;
  private restAt = -1;
  private last: LaidStrip[] = [];
  private zero = 0;
  private volume = 1;
  private overAt = 0;

  constructor(private ev: MantraPlayerEvents, private rnd: () => number = Math.random) {}

  get now(): MantraPlayerState {
    return this.state;
  }
  get hasMusic(): boolean {
    return this.state !== 'idle' && this.music !== null;
  }

  private to(s: MantraPlayerState) {
    if (this.state === s) return;
    this.state = s;
    this.ev.onState(s);
  }

  /** Call inside the tap: a browser gives sound only then. */
  async start(voice: MantraVoice, music: MantraMusic | null, volume: number): Promise<void> {
    this.stop(0.25);
    const ac = soundContext();
    if (!ac) {
      this.ev.onProblem();
      return;
    }
    const run = ++this.run;
    this.to('loading');
    try {
      const [v, m] = await Promise.all([load(ac, voice.url), music ? load(ac, music.url) : null]);
      if (run !== this.run) return;
      Object.assign(this, { ac, voice, voiceBuf: v, volume });
      this.begin(music, m, ac.currentTime + 0.12, this.ev.told() === 0);
      this.to('playing');
      this.timer = setInterval(() => this.tick(), 100);
      this.tick();
    } catch {
      if (run !== this.run) return;
      this.stop(0);
      this.ev.onProblem();
    }
  }

  private begin(music: MantraMusic | null, buf: AudioBuffer | null, at: number, opening: boolean) {
    const ac = this.ac!;
    this.music = music;
    this.musicBuf = buf;
    this.master = ac.createGain();
    this.master.connect(soundOutput() ?? ac.destination);
    this.bed = ac.createGain();
    this.duck = ac.createGain();
    this.level = ac.createGain();
    this.level.gain.value = this.volume;
    this.bed.connect(this.duck);
    this.duck.connect(this.level);
    this.level.connect(this.master);
    this.laid = [];
    this.sung = [];
    this.last = [];
    this.restAt = -1;
    this.zero = at;
    this.phraseAt = at;
    this.phrase = 0;
    let first = at + 0.2;
    if (music) {
      if (opening) this.lay('intro', at, 1);
      else this.layPhrase(at);
      this.phrase = 1;
      this.phraseAt = at + PHRASE_BEATS * music.beat;
      first = at + (opening ? PHRASE_BEATS : 4) * music.beat;
    }
    this.sing(first);
  }

  private lay(strip: string, at: number, gain: number) {
    const ac = this.ac!;
    const [from, len] = this.music!.strips[strip];
    const src = ac.createBufferSource();
    src.buffer = this.musicBuf;
    const g = ac.createGain();
    g.gain.value = gain;
    src.connect(g);
    g.connect(this.bed!);
    // Late (the phone was busy): come in where the music is by now.
    const late = Math.max(0, ac.currentTime + 0.02 - at);
    if (late < len) src.start(at + late, from + late, len - late);
    const entry = { src, at };
    this.laid.push(entry);
    src.onended = () => {
      g.disconnect();
      this.laid = this.laid.filter((x) => x !== entry);
    };
  }
  private layPhrase(at: number) {
    this.last = nextPhrase(this.music!, Math.max(1, this.phrase), this.last, this.rnd);
    for (const s of this.last) this.lay(s.strip, at, s.gain);
  }

  /** One japa: the clip once, the music a step back while it is heard. */
  private sing(at: number) {
    const ac = this.ac!;
    const src = ac.createBufferSource();
    src.buffer = this.voiceBuf;
    // No two japa of a person are quite alike; four cents up or down are felt, not heard.
    src.playbackRate.value = 1 + (this.rnd() - 0.5) * 0.005;
    const gain = ac.createGain();
    src.connect(gain);
    gain.connect(this.master!);
    src.onended = () => gain.disconnect();
    const t = Math.max(at, ac.currentTime + 0.02);
    src.start(t);
    const end = t + this.voice!.spoken / src.playbackRate.value;
    this.duck!.gain.setTargetAtTime(DUCK, Math.max(ac.currentTime, t - 0.12), 0.09);
    this.duck!.gain.setTargetAtTime(1, end, 0.45);
    this.sung.push({ at: t, end, counted: false, src, gain });
  }

  private tick() {
    const ac = this.ac;
    if (!ac) return;
    if (ac.state !== 'running') {
      // A phone call held the sound back: go on where it stopped.
      void ac.resume().catch(() => undefined);
      return;
    }
    const now = ac.currentTime;
    if (this.state === 'ending') {
      if (now >= this.overAt) this.stop(0);
      return;
    }
    for (const s of this.sung) {
      if (s.counted || s.end > now) continue;
      s.counted = true;
      this.ev.onJapa();
      if (this.state !== 'playing') return; // the round is full, or the page stopped it
      if (this.ev.left() <= 0) {
        this.finish();
        return;
      }
    }
    this.sung = this.sung.filter((s) => !s.counted || s.end + 3 > now);
    const running = this.sung[this.sung.length - 1];
    if (running && running.at <= now) this.next(running);
    while (this.music && this.phraseAt < now + AHEAD) {
      if (this.phraseAt + 0.5 < now) {
        // The phone slept: go on with the phrase of this moment.
        this.phraseAt += PHRASE_BEATS * this.music.beat;
        this.phrase++;
        continue;
      }
      if (this.phraseAt === this.restAt) {
        this.lay('rest', this.phraseAt, 1);
        this.last = [];
      } else this.layPhrase(this.phraseAt);
      this.phrase++;
      this.phraseAt = this.zero + this.phrase * PHRASE_BEATS * this.music.beat;
    }
  }

  /** While a japa is told, the next one takes its place; after the last one there is none. */
  private next(running: Sung) {
    if (this.ev.left() - (running.counted ? 0 : 1) <= 0) return;
    const m = this.music;
    const told = this.ev.told() + (running.counted ? 0 : 1);
    if (!m) {
      this.sing(Math.max(running.at + cycleSeconds(this.voice!.spoken, null), running.end + 0.5));
      return;
    }
    const beatOf = (t: number) => Math.round((t - this.zero) / m.beat);
    let beat = beatOf(running.at) + cycleBeats(this.voice!.spoken, m);
    if (told > 0 && told % REST_EVERY === 0) {
      const p = Math.max(Math.ceil(beat / PHRASE_BEATS), this.phrase);
      this.restAt = this.zero + p * PHRASE_BEATS * m.beat;
      beat = (p + 1) * PHRASE_BEATS;
    } else {
      // Between two japa the flute gives a short answer now and then.
      const free = beat * m.beat + this.zero - running.end;
      const from = this.zero + Math.ceil((running.end - 0.1 - this.zero) / (m.beat / 2)) * (m.beat / 2);
      const fits = ['ans1', 'ans2', 'ans3'].filter((a) => m.strips[a][1] - 1.8 <= free + 0.5);
      if (free > 1.1 && fits.length && this.rnd() < 0.5) this.lay(fits[Math.floor(this.rnd() * fits.length)], from, 0.9);
    }
    this.sing(this.zero + beat * m.beat);
  }

  /** The round is full: what was laid ahead goes, the ending is played once. */
  finish() {
    const ac = this.ac;
    if (this.state !== 'playing' || !ac) {
      if (this.state === 'loading') this.stop();
      return;
    }
    const now = ac.currentTime;
    this.dropVoice(now);
    const m = this.music;
    if (!m) {
      this.overAt = now + 1.9;
      this.to('ending');
      return;
    }
    const at = this.zero + Math.ceil((now + 0.15 - this.zero) / m.beat) * m.beat;
    for (const x of this.laid) {
      try {
        x.src.stop(x.at > now ? now : at + 3.2);
      } catch {
        /* ended */
      }
    }
    const g = this.bed!.gain;
    g.setValueAtTime(1, at);
    g.linearRampToValueAtTime(0, at + 3);
    this.duck!.gain.cancelScheduledValues(now);
    this.duck!.gain.setTargetAtTime(1, now, 0.45);
    // The ending has its own way past the bed that fades away.
    const src = ac.createBufferSource();
    src.buffer = this.musicBuf;
    src.connect(this.level!);
    src.start(at, m.strips.outro[0], m.strips.outro[1]);
    this.overAt = at + m.strips.outro[1];
    this.to('ending');
  }

  /** Takes away the japa that has not begun; one that is half told (the thumb was quicker) fades out. */
  private dropVoice(now: number) {
    for (const s of this.sung) {
      if (s.counted) continue;
      try {
        s.gain.gain.setValueAtTime(1, now);
        s.gain.gain.linearRampToValueAtTime(0, now + 0.3);
        s.src.stop(s.at > now ? now : now + 0.35);
      } catch {
        /* ended */
      }
    }
    this.sung = [];
  }

  setVolume(v: number) {
    this.volume = v;
    if (this.ac && this.level) this.level.gain.setTargetAtTime(v, this.ac.currentTime, 0.08);
  }

  /** Stops with a short fade. The japa that was half told is not counted. */
  stop(fade = 0.5) {
    this.run++;
    if (this.timer !== null) clearInterval(this.timer);
    this.timer = null;
    const { ac, master, laid, sung } = this;
    if (ac && master) {
      const now = ac.currentTime;
      master.gain.setValueAtTime(1, now);
      master.gain.linearRampToValueAtTime(0, now + Math.max(0.03, fade));
      for (const src of [...laid.map((x) => x.src), ...sung.map((x) => x.src)]) {
        try {
          src.stop(now + fade + 0.05);
        } catch {
          /* ended */
        }
      }
      setTimeout(() => master.disconnect(), (fade + 0.2) * 1000);
    }
    this.master = this.bed = this.duck = this.level = null;
    this.laid = [];
    this.sung = [];
    this.voiceBuf = this.musicBuf = null;
    this.to('idle');
  }
}
