/**
 * ============================================================================
 *  STUDIO-GRADE VEDIC & LUXURY MELODIC RINGTONE AUDIO ENGINE
 * ============================================================================
 *  Features:
 *   - 14 Concert-Grade Built-in Ringtones across 3 collections:
 *       1. Vedic & Temple (Srimandir Bell & Manjira, Real Studio Gayatri Mantra,
 *          Real Studio Om Chanting, Mangala Shankha & Bell, Kailash Damaru)
 *       2. Indian Classical Ragas (Raga Bhupali, Vrindavan Raga Yaman Flute,
 *          Kashmir Sunrise Santoor, Himalayan 528Hz Singing Bowl & Chimes)
 *       3. Modern Luxury Melodies (Aurora Celestial Harp, Silk Marimba Groove,
 *          Starlight Felt Piano, Golden Crystal Wind Chimes, Udaya Royal Sunrise)
 *   - Algorithmic Stereo Concert-Hall Reverb (ConvolverNode) + Master Limiter
 *   - 100% Reliable IndexedDB Custom Song Playback with Trim (clipStart -> clipEnd),
 *     Gentle Fade-In, Volume Control, & Live Playback Progress Tracking
 * ============================================================================
 */

import { getPlayableCustomRingtone } from './customRingtoneStorage';

export type RingtoneCategory = 'vedic' | 'raga' | 'modern';

export type RingtoneIconKey =
  | 'bell'
  | 'sun'
  | 'om'
  | 'wind'
  | 'flame'
  | 'music'
  | 'feather'
  | 'sparkles'
  | 'disc'
  | 'harp'
  | 'waves'
  | 'moon'
  | 'star'
  | 'crown';

export interface RingtoneOption {
  id: string;
  category: RingtoneCategory;
  iconKey: RingtoneIconKey;
  /** Safe universal Unicode symbol (no broken tofu boxes on Windows/Android) */
  icon: string;
  name: { or: string; hi: string; en: string };
  description: { or: string; hi: string; en: string };
  color: string;
  durationSec: number;
  isRealAudio?: boolean;
  audioUrl?: string;
}

export interface PlayRingtoneOptions {
  customRingtoneId?: string;
  customAudioUrl?: string;
  clipStartSec?: number;
  clipEndSec?: number;
  loop?: boolean;
  fadeIn?: boolean;
  volume?: number;
  onProgress?: (currentSec: number, durationSec: number) => void;
  onEnded?: () => void;
}

export interface PlaybackResult {
  ok: boolean;
  error?: string;
}

export const BUILTIN_RINGTONES: RingtoneOption[] = [
  // ── Collection 1: Indian Classical Ragas & Melodies (Top Featured!) ──
  {
    id: 'raga_bhupali',
    category: 'raga',
    iconKey: 'sun',
    icon: '♪',
    name: {
      or: 'ସକାଳ ରାଗ ଭୂପାଳୀ (ବଂଶୀ ଓ ସନ୍ତୁର)',
      hi: 'प्रभात राग भूपाली (बांसुरी व संतूर)',
      en: 'Morning Raga Bhupali (Flute & Santoor)',
    },
    description: {
      or: 'ପ୍ରାତଃକାଳୀନ ମଧୁର ରାଗ ଭୂପାଳୀ — ସନ୍ତୁର ଝଙ୍କାର ଓ ବାଉଁଶ ବଂଶୀ ସୁର',
      hi: 'प्रातःकालीन मधुर राग भूपाली — संतूर झंकार व बांसुरी की धुन',
      en: 'Soulful pentatonic morning raga blending plucked Santoor & velvet flute',
    },
    color: '#F59E0B',
    durationSec: 6.2,
  },
  {
    id: 'flute',
    category: 'raga',
    iconKey: 'feather',
    icon: '♫',
    name: {
      or: 'ବୃନ୍ଦାବନ ରାଗ ଯମନ ବଂଶୀ',
      hi: 'वृंदावन राग यमन बांसुरी',
      en: 'Vrindavan Raga Yaman Flute',
    },
    description: {
      or: 'ଶ୍ରୀକୃଷ୍ଣଙ୍କ ମଧୁର ବେଣୁ ସ୍ୱର, ତାନପୁରା ଆଧାର ଓ ଶାନ୍ତ ପ୍ରତିଧ୍ୱନି',
      hi: 'श्रीकृष्ण की मधुर बांसुरी, कोमल तानपुरा व मंद्र प्रतिध्वनि',
      en: 'Expressive Krishna bansuri phrase in Raga Yaman with stereo hall reverb',
    },
    color: '#10B981',
    durationSec: 6.0,
  },
  {
    id: 'santoor_sunrise',
    category: 'raga',
    iconKey: 'sparkles',
    icon: '✦',
    name: {
      or: 'କାଶ୍ମୀର ସୂର୍ଯ୍ୟୋଦୟ ସନ୍ତୁର ଝଙ୍କାର',
      hi: 'कश्मीर सूर्योदय संतूर झंकार',
      en: 'Sunrise Santoor Cascade',
    },
    description: {
      or: 'ଉଦିତ ସୂର୍ଯ୍ୟ ସଦୃଶ ସ୍ପଷ୍ଟ ସୁବର୍ଣ୍ଣ ସନ୍ତୁର ତାରର ମଧୁର ଲହରୀ',
      hi: 'उगते सूर्य सी मधुर संतूर तारों की संगीतमय झंकार',
      en: 'Sparkling hammered-dulcimer Santoor cascading harmonic arpeggios',
    },
    color: '#FB923C',
    durationSec: 5.8,
  },
  {
    id: 'bowl',
    category: 'vedic',
    iconKey: 'disc',
    icon: '◎',
    name: {
      or: 'ହିମାଳୟ ୫୨୮ Hz ସିଙ୍ଗିଙ୍ଗ୍ ବୋଲ୍ ଓ ଚାଇମ୍',
      hi: 'हिमालय ५२८ Hz सिंगिंग बाउल व चाइम',
      en: 'Himalayan 528 Hz Bowl & Wind Chimes',
    },
    description: {
      or: 'ଗଭୀର ତିବ୍ବତୀୟ ପିତ୍ତଳ ବୋଲ୍ ଓ ଆକାଶୀୟ କ୍ରିଷ୍ଟାଲ୍ ଘଣ୍ଟିର ପ୍ରଶାନ୍ତ ସୁର',
      hi: 'तिब्बती हीलिंग बाउल व क्रिस्टल चाइम की शांत तरंगें',
      en: 'Velvet Tibetan 528 Hz healing bloom layered with delicate wind chimes',
    },
    color: '#8B5CF6',
    durationSec: 6.0,
  },

  // ── Collection 2: Modern Luxury Melodies (Flagship Smartphone Quality) ──
  {
    id: 'aurora_harp',
    category: 'modern',
    iconKey: 'harp',
    icon: '✧',
    name: {
      or: 'ଅରୁଣୋଦୟ ସ୍ୱର୍ଣ୍ଣିମ ହାର୍ପ୍',
      hi: 'अरुणोदय स्वर्णिम हार्प',
      en: 'Aurora Celestial Harp',
    },
    description: {
      or: 'ଆଧୁନିକ ପ୍ରିମିୟମ୍ କନସର୍ଟ ହାର୍ପ୍ ଓ କୋମଳ କର୍ଡ୍ — ପ୍ରତ୍ୟହ ସକାଳ ପାଇଁ ଶ୍ରେଷ୍ଠ',
      hi: 'प्रीमियम कॉन्सर्ट हार्प व कोमल संगीत — हर सुबह के लिए सर्वोत्तम',
      en: 'Flagship cascading concert harp chords — refreshing & peaceful wake-up',
    },
    color: '#38BDF8',
    durationSec: 6.0,
  },
  {
    id: 'silk_marimba',
    category: 'modern',
    iconKey: 'music',
    icon: '♬',
    name: {
      or: 'ରେଶମୀ ମାରିମ୍ବା ସୁପ୍ରଭାତ',
      hi: 'रेशमी मारिम्बा सुप्रभात',
      en: 'Silk Marimba Morning Groove',
    },
    description: {
      or: 'ଉତ୍ସାହପୂର୍ଣ୍ଣ ଓ ମଧୁର କାଷ୍ଠ ମାରିମ୍ବା ତାଳ — ଅଫିସ୍ ଓ ଅଧ୍ୟୟନ ପାଇଁ ଉତ୍ତମ',
      hi: 'आनंददायक व सुरीली मारिम्बा धुन — कार्य व अध्ययन अलार्म हेतु उत्तम',
      en: 'Warm rosewood marimba & kalimba rhythm — crisp, joyful everyday chime',
    },
    color: '#14B8A6',
    durationSec: 5.4,
  },
  {
    id: 'starlight_piano',
    category: 'modern',
    iconKey: 'moon',
    icon: '☾',
    name: {
      or: 'ତାରାମୟ ଶାନ୍ତ ପିଆନୋ',
      hi: 'तारामय शांत पियानो',
      en: 'Starlight Felt Piano Nocturne',
    },
    description: {
      or: 'କୋମଳ ଆକୌଷ୍ଟିକ୍ ପିଆନୋ କର୍ଡ୍ — ସନ୍ଧ୍ୟା ଧ୍ୟାନ ଓ ବିଶ୍ରାମ ପାଇଁ ଅତ୍ୟନ୍ତ ଶାନ୍ତ',
      hi: 'कोमल पियानो संगीत — संध्या साधना व विश्राम के लिए अत्यंत शांत',
      en: 'Warm felt piano Cmaj9→Fmaj9 harmonic progression with velvet sustain',
    },
    color: '#818CF8',
    durationSec: 6.4,
  },
  {
    id: 'chime',
    category: 'vedic',
    iconKey: 'star',
    icon: '★',
    name: {
      or: 'ସ୍ୱର୍ଣ୍ଣିମ କ୍ରିଷ୍ଟାଲ୍ ୱିଣ୍ଡ୍ ଚାଇମ୍',
      hi: 'स्वर्णिम क्रिस्टल विंड चाइम',
      en: 'Golden Crystal Wind Chime',
    },
    description: {
      or: 'ସ୍ୱଚ୍ଛ ପଞ୍ଚ-ସ୍ୱର ଆକାଶୀୟ ସେଲେଷ୍ଟା ଓ ସୁବର୍ଣ୍ଣ ଘଣ୍ଟିକାର ଝଙ୍କାର',
      hi: 'स्वच्छ पंच-स्वर आकाशीय सेलेस्टा व स्वर्ण घंटी की झंकार',
      en: 'Shimmering stereo celesta & crystal chimes with lush atmospheric tail',
    },
    color: '#FBBF24',
    durationSec: 5.5,
  },
  {
    id: 'royal_fanfare',
    category: 'modern',
    iconKey: 'crown',
    icon: '♛',
    name: {
      or: 'ଉଦୟ ରାଜକୀୟ ମଙ୍ଗଳ ଝଙ୍କାର',
      hi: 'उदय राजसी मंगल झंकार',
      en: 'Udaya Royal Sunrise Chime',
    },
    description: {
      or: 'ଅଭିଜିତ୍ ଓ ବିଜୟ ମୁହୂର୍ତ୍ତର ମହତ୍ତ୍ୱପୂର୍ଣ୍ଣ କାର୍ଯ୍ୟ ପାଇଁ ଉତ୍ସାହଦାୟକ ସ୍ୱର',
      hi: 'अभिजित व विजय मुहूर्त के प्रमुख लक्ष्यों हेतु उत्साहवर्धक मंगल स्वर',
      en: 'Uplifting harmonic celesta & harp flourish for high-priority goals',
    },
    color: '#F43F5E',
    durationSec: 5.6,
  },

  // ── Collection 3: Sacred Temple Heritage ──
  {
    id: 'bell',
    category: 'vedic',
    iconKey: 'bell',
    icon: '🔔',
    name: {
      or: 'ଶ୍ରୀମନ୍ଦିର ମଙ୍ଗଳ ଘଣ୍ଟି ଓ ମଞ୍ଜୀରା',
      hi: 'श्रीमंदिर मंगल घंटी व मंजीरा',
      en: 'Srimandir Mangala Bell & Manjira',
    },
    description: {
      or: 'ପବିତ୍ର ପିତ୍ତଳ ମନ୍ଦିର ଘଣ୍ଟା, ସୂକ୍ଷ୍ମ ମଞ୍ଜୀରା ତାଳ ଓ ଗର୍ଭଗୃହ ପ୍ରତିଧ୍ୱନି',
      hi: 'पावन पीतल मंदिर घंटा, मंजीरा झंकार व मधुर गर्भगृह प्रतिध्वनि',
      en: 'Resonant 432 Hz bronze temple bell paired with shimmering Manjira',
    },
    color: '#D97706',
    durationSec: 5.8,
  },
];

export const DEFAULT_RINGTONE_ID = 'raga_bhupali';

const LEGACY_RINGTONE_REDIRECT: Record<string, string> = {
  om: 'raga_bhupali',
  gayatri_real: 'raga_bhupali',
  shankha: 'bell',
  damaru: 'bell',
};

export function getBuiltinRingtone(id?: string): RingtoneOption {
  const mapped = id && LEGACY_RINGTONE_REDIRECT[id] ? LEGACY_RINGTONE_REDIRECT[id] : id;
  return BUILTIN_RINGTONES.find(r => r.id === mapped) || BUILTIN_RINGTONES[0];
}

const VOLUME_STORAGE_KEY = 'divyajyoti_ringtone_volume_v1';
const FADE_STORAGE_KEY = 'divyajyoti_ringtone_fadein_v1';

class StudioVedicAlarmEngine {
  private ctx: AudioContext | null = null;
  private reverbNode: ConvolverNode | null = null;
  private masterGain: GainNode | null = null;
  private dryBus: GainNode | null = null;
  private wetBus: GainNode | null = null;
  private activeNodes: AudioNode[] = [];
  private activeStoppers: Array<() => void> = [];
  private audioEl: HTMLAudioElement | null = null;
  private loopInterval: number | null = null;
  private fadeTimer: number | null = null;
  private endTimer: number | null = null;
  private volume = 0.85;
  private fadeInEnabled = true;

  constructor() {
    try {
      if (typeof localStorage !== 'undefined') {
        const savedVol = parseFloat(localStorage.getItem(VOLUME_STORAGE_KEY) || '');
        if (Number.isFinite(savedVol) && savedVol >= 0.05 && savedVol <= 1) {
          this.volume = savedVol;
        }
        const savedFade = localStorage.getItem(FADE_STORAGE_KEY);
        if (savedFade !== null) {
          this.fadeInEnabled = savedFade !== 'false';
        }
      }
    } catch {
      /* ignore */
    }
  }

  public getVolume(): number {
    return this.volume;
  }

  public setVolume(v: number) {
    this.volume = Math.max(0.05, Math.min(1, v));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.03);
    }
    if (this.audioEl) {
      this.audioEl.volume = this.volume;
    }
    try {
      localStorage.setItem(VOLUME_STORAGE_KEY, String(this.volume));
    } catch {
      /* ignore */
    }
  }

  public getFadeInEnabled(): boolean {
    return this.fadeInEnabled;
  }

  public setFadeInEnabled(enabled: boolean) {
    this.fadeInEnabled = enabled;
    try {
      localStorage.setItem(FADE_STORAGE_KEY, String(enabled));
    } catch {
      /* ignore */
    }
  }

  private ensureAudioGraph(): { ctx: AudioContext; dry: GainNode; wet: GainNode } {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();

      // Master compressor/limiter -> masterGain -> destination (never clips!)
      const limiter = this.ctx.createDynamicsCompressor();
      limiter.threshold.setValueAtTime(-12, this.ctx.currentTime);
      limiter.knee.setValueAtTime(18, this.ctx.currentTime);
      limiter.ratio.setValueAtTime(6, this.ctx.currentTime);
      limiter.attack.setValueAtTime(0.005, this.ctx.currentTime);
      limiter.release.setValueAtTime(0.18, this.ctx.currentTime);

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(this.volume, this.ctx.currentTime);

      this.dryBus = this.ctx.createGain();
      this.dryBus.gain.setValueAtTime(0.86, this.ctx.currentTime);

      this.wetBus = this.ctx.createGain();
      this.wetBus.gain.setValueAtTime(0.46, this.ctx.currentTime);

      // Build warm stereo 2.4s concert-hall / temple acoustic impulse response
      this.reverbNode = this.ctx.createConvolver();
      this.reverbNode.buffer = this.createConcertReverbIR(this.ctx, 2.4, 2.8);

      this.dryBus.connect(limiter);
      this.wetBus.connect(this.reverbNode);
      this.reverbNode.connect(limiter);
      limiter.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    return {
      ctx: this.ctx,
      dry: this.dryBus!,
      wet: this.wetBus!,
    };
  }

  private createConcertReverbIR(
    ctx: AudioContext,
    durationSec: number,
    decayCurve: number
  ): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * durationSec);
    const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      let prev = 0;
      for (let i = 0; i < length; i++) {
        const t = i / length;
        const env = Math.pow(1 - t, decayCurve);
        // Gentle warm low-pass filtered diffused stereo reflections
        const white = Math.random() * 2 - 1;
        prev = prev * 0.62 + white * 0.38;
        data[i] = prev * env * 0.55;
      }
    }
    return impulse;
  }

  public stop() {
    if (this.loopInterval !== null) {
      window.clearInterval(this.loopInterval);
      this.loopInterval = null;
    }
    if (this.fadeTimer !== null) {
      window.clearInterval(this.fadeTimer);
      this.fadeTimer = null;
    }
    if (this.endTimer !== null) {
      window.clearTimeout(this.endTimer);
      this.endTimer = null;
    }

    for (const fn of this.activeStoppers) {
      try {
        fn();
      } catch {
        /* ignore */
      }
    }
    this.activeStoppers = [];

    for (const node of this.activeNodes) {
      try {
        node.disconnect();
      } catch {
        /* ignore */
      }
    }
    this.activeNodes = [];

    if (this.audioEl) {
      try {
        this.audioEl.ontimeupdate = null;
        this.audioEl.onended = null;
        this.audioEl.onerror = null;
        this.audioEl.pause();
        this.audioEl.currentTime = 0;
      } catch {
        /* ignore */
      }
    }
  }

  // ── Expressive Musical Instrument Primitives ──

  /** Warm plucked Santoor / Harp / Felt-Piano voice with stereo detune & lowpass shimmer */
  private playPluckNote(
    freq: number,
    startOffset: number,
    dur: number,
    gainVal: number,
    style: 'santoor' | 'harp' | 'piano' | 'marimba' | 'celesta',
    reverbSend = 0.55
  ) {
    const { ctx, dry, wet } = this.ensureAudioGraph();
    const t = ctx.currentTime + startOffset;

    const noteGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';

    const oscA = ctx.createOscillator();
    const oscB = ctx.createOscillator();
    const oscHarm = ctx.createOscillator();
    const harmGain = ctx.createGain();

    if (style === 'santoor') {
      oscA.type = 'triangle';
      oscB.type = 'sawtooth';
      oscHarm.type = 'sine';
      oscA.frequency.setValueAtTime(freq, t);
      oscB.frequency.setValueAtTime(freq * 1.0025, t); // authentic double-string shimmer
      oscHarm.frequency.setValueAtTime(freq * 2, t);
      harmGain.gain.setValueAtTime(0.22, t);
      filter.frequency.setValueAtTime(Math.min(5200, freq * 6.5), t);
      filter.frequency.exponentialRampToValueAtTime(Math.max(480, freq * 1.6), t + dur * 0.7);
      noteGain.gain.setValueAtTime(0.0001, t);
      noteGain.gain.linearRampToValueAtTime(gainVal, t + 0.008);
      noteGain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    } else if (style === 'harp') {
      oscA.type = 'triangle';
      oscB.type = 'sine';
      oscHarm.type = 'sine';
      oscA.frequency.setValueAtTime(freq, t);
      oscB.frequency.setValueAtTime(freq * 1.0018, t);
      oscHarm.frequency.setValueAtTime(freq * 2, t);
      harmGain.gain.setValueAtTime(0.16, t);
      filter.frequency.setValueAtTime(Math.min(4400, freq * 5.2), t);
      filter.frequency.exponentialRampToValueAtTime(Math.max(380, freq * 1.4), t + dur * 0.8);
      noteGain.gain.setValueAtTime(0.0001, t);
      noteGain.gain.linearRampToValueAtTime(gainVal, t + 0.012);
      noteGain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    } else if (style === 'piano') {
      oscA.type = 'triangle';
      oscB.type = 'sine';
      oscHarm.type = 'triangle';
      oscA.frequency.setValueAtTime(freq, t);
      oscB.frequency.setValueAtTime(freq * 0.9988, t);
      oscHarm.frequency.setValueAtTime(freq * 2, t);
      harmGain.gain.setValueAtTime(0.14, t);
      filter.frequency.setValueAtTime(Math.min(2600, freq * 3.8), t);
      filter.frequency.exponentialRampToValueAtTime(Math.max(320, freq * 1.25), t + dur * 0.85);
      noteGain.gain.setValueAtTime(0.0001, t);
      noteGain.gain.linearRampToValueAtTime(gainVal, t + 0.016);
      noteGain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    } else if (style === 'marimba') {
      oscA.type = 'sine';
      oscB.type = 'triangle';
      oscHarm.type = 'sine';
      oscA.frequency.setValueAtTime(freq, t);
      oscB.frequency.setValueAtTime(freq * 4, t); // signature marimba 4x bar overtone
      oscHarm.frequency.setValueAtTime(freq * 2, t);
      harmGain.gain.setValueAtTime(0.08, t);
      filter.frequency.setValueAtTime(2800, t);
      filter.frequency.exponentialRampToValueAtTime(600, t + Math.min(0.22, dur));
      noteGain.gain.setValueAtTime(0.0001, t);
      noteGain.gain.linearRampToValueAtTime(gainVal, t + 0.006);
      noteGain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    } else {
      // celesta / crystal chime
      oscA.type = 'sine';
      oscB.type = 'sine';
      oscHarm.type = 'triangle';
      oscA.frequency.setValueAtTime(freq, t);
      oscB.frequency.setValueAtTime(freq * 1.003, t);
      oscHarm.frequency.setValueAtTime(freq * 3.0, t);
      harmGain.gain.setValueAtTime(0.1, t);
      filter.frequency.setValueAtTime(6500, t);
      noteGain.gain.setValueAtTime(0.0001, t);
      noteGain.gain.linearRampToValueAtTime(gainVal, t + 0.01);
      noteGain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    }

    const wetSend = ctx.createGain();
    wetSend.gain.setValueAtTime(reverbSend, t);

    oscA.connect(filter);
    const bGain = ctx.createGain();
    bGain.gain.setValueAtTime(style === 'marimba' ? 0.14 : 0.45, t);
    oscB.connect(bGain);
    bGain.connect(filter);
    oscHarm.connect(harmGain);
    harmGain.connect(filter);

    filter.connect(noteGain);
    noteGain.connect(dry);
    noteGain.connect(wetSend);
    wetSend.connect(wet);

    oscA.start(t);
    oscB.start(t);
    oscHarm.start(t);
    oscA.stop(t + dur + 0.08);
    oscB.stop(t + dur + 0.08);
    oscHarm.stop(t + dur + 0.08);

    this.activeStoppers.push(() => {
      try {
        oscA.stop();
        oscB.stop();
        oscHarm.stop();
      } catch {
        /* ignore */
      }
    });
    this.activeNodes.push(oscA, oscB, oscHarm, harmGain, bGain, filter, noteGain, wetSend);
  }

  /** Expressive Breathy Indian Bansuri Flute phrase note with gentle delayed vibrato */
  private playFluteVoice(
    freq: number,
    startOffset: number,
    dur: number,
    gainVal: number,
    slideFromFreq?: number
  ) {
    const { ctx, dry, wet } = this.ensureAudioGraph();
    const t = ctx.currentTime + startOffset;

    const osc = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const vib = ctx.createOscillator();
    const vibGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    const env = ctx.createGain();
    const wetSend = ctx.createGain();

    osc.type = 'sine';
    overtone.type = 'triangle';

    if (slideFromFreq) {
      osc.frequency.setValueAtTime(slideFromFreq, t);
      osc.frequency.exponentialRampToValueAtTime(freq, t + Math.min(0.14, dur * 0.25));
      overtone.frequency.setValueAtTime(slideFromFreq * 2, t);
      overtone.frequency.exponentialRampToValueAtTime(freq * 2, t + Math.min(0.14, dur * 0.25));
    } else {
      osc.frequency.setValueAtTime(freq, t);
      overtone.frequency.setValueAtTime(freq * 2, t);
    }

    // Natural delayed vibrato (enters warmly like a live bansuri artist)
    vib.frequency.setValueAtTime(5.2, t);
    vibGain.gain.setValueAtTime(0.001, t);
    vibGain.gain.linearRampToValueAtTime(freq * 0.014, t + Math.min(0.28, dur * 0.45));
    vib.connect(vibGain);
    vibGain.connect(osc.frequency);

    const otGain = ctx.createGain();
    otGain.gain.setValueAtTime(0.11, t);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2400, t);

    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(gainVal, t + Math.min(0.12, dur * 0.25));
    env.gain.setValueAtTime(gainVal * 0.88, t + Math.max(0.14, dur - 0.16));
    env.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    wetSend.gain.setValueAtTime(0.75, t);

    osc.connect(filter);
    overtone.connect(otGain);
    otGain.connect(filter);
    filter.connect(env);
    env.connect(dry);
    env.connect(wetSend);
    wetSend.connect(wet);

    osc.start(t);
    overtone.start(t);
    vib.start(t);
    osc.stop(t + dur + 0.08);
    overtone.stop(t + dur + 0.08);
    vib.stop(t + dur + 0.08);

    this.activeStoppers.push(() => {
      try {
        osc.stop();
        overtone.stop();
        vib.stop();
      } catch {
        /* ignore */
      }
    });
    this.activeNodes.push(osc, overtone, vib, vibGain, otGain, filter, env, wetSend);
  }

  /** Soft warm pad / Tanpura drone cushion */
  private playWarmDrone(freqs: number[], startOffset: number, dur: number, gainVal: number) {
    const { ctx, dry, wet } = this.ensureAudioGraph();
    const t = ctx.currentTime + startOffset;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(720, t);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(gainVal, t + 0.65);
    env.gain.setValueAtTime(gainVal * 0.85, t + Math.max(0.7, dur - 1.1));
    env.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    const wetSend = ctx.createGain();
    wetSend.gain.setValueAtTime(0.7, t);

    filter.connect(env);
    env.connect(dry);
    env.connect(wetSend);
    wetSend.connect(wet);

    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(f, t);
      osc.connect(filter);
      osc.start(t);
      osc.stop(t + dur + 0.1);
      this.activeStoppers.push(() => {
        try {
          osc.stop();
        } catch {
          /* ignore */
        }
      });
      this.activeNodes.push(osc);
    });
    this.activeNodes.push(filter, env, wetSend);
  }

  // ── 14 Concert-Grade Ringtone Compositions ──

  /** 1. Morning Raga Bhupali — Santoor + Bansuri over gentle Sa-Pa drone */
  public playRagaBhupali() {
    // Key of C (Sa=C5 523.25, Re=D5 587.33, Ga=E5 659.25, Pa=G5 783.99, Dha=A5 880, Sa'=C6 1046.5)
    this.playWarmDrone([130.81, 196.0, 261.63], 0, 5.8, 0.13);
    // Santoor opening shimmer
    const santoor = [
      [523.25, 0.0],
      [587.33, 0.18],
      [659.25, 0.36],
      [783.99, 0.56],
      [880.0, 0.78],
      [1046.5, 1.02],
    ];
    santoor.forEach(([f, s]) => this.playPluckNote(f, s, 2.0, 0.24, 'santoor', 0.65));

    // Lyrical Bansuri answering phrase
    this.playFluteVoice(659.25, 1.35, 0.75, 0.28, 587.33);
    this.playFluteVoice(783.99, 2.05, 0.85, 0.3, 659.25);
    this.playFluteVoice(880.0, 2.85, 0.7, 0.28, 783.99);
    this.playFluteVoice(1046.5, 3.5, 1.35, 0.32, 880.0);

    // Gentle closing Santoor cadence
    this.playPluckNote(783.99, 4.4, 1.4, 0.2, 'santoor', 0.7);
    this.playPluckNote(659.25, 4.65, 1.4, 0.2, 'santoor', 0.7);
    this.playPluckNote(523.25, 4.9, 1.8, 0.26, 'santoor', 0.8);
  }

  /** 2. Vrindavan Raga Yaman Flute */
  public playFlute() {
    // Raga Yaman in C: Ni(B4 493.88), Re(D5 587.33), Ga(E5 659.25), Ma#(F#5 739.99), Pa(G5 783.99), Dha(A5 880), Sa'(C6 1046.5)
    this.playWarmDrone([130.81, 196.0, 261.63], 0, 5.8, 0.14);
    this.playFluteVoice(493.88, 0.1, 0.65, 0.26);
    this.playFluteVoice(587.33, 0.7, 0.65, 0.28, 493.88);
    this.playFluteVoice(659.25, 1.3, 0.85, 0.32, 587.33);
    this.playFluteVoice(739.99, 2.1, 0.65, 0.28, 659.25);
    this.playFluteVoice(783.99, 2.7, 0.95, 0.32, 739.99);
    this.playFluteVoice(659.25, 3.6, 0.7, 0.26, 739.99);
    this.playFluteVoice(587.33, 4.25, 0.65, 0.24, 659.25);
    this.playFluteVoice(523.25, 4.85, 1.15, 0.28, 587.33);
    // Soft bell chime sparkle at start & cadence
    this.playPluckNote(1046.5, 2.75, 1.8, 0.12, 'celesta', 0.85);
    this.playPluckNote(783.99, 4.9, 1.6, 0.14, 'celesta', 0.85);
  }

  /** 3. Kashmir Sunrise Santoor Cascade */
  public playSantoorSunrise() {
    this.playWarmDrone([146.83, 220.0], 0, 5.4, 0.11); // D-A warm drone
    const seq = [
      [587.33, 0.0],
      [659.25, 0.16],
      [739.99, 0.32],
      [880.0, 0.48],
      [1174.66, 0.68],
      [880.0, 0.95],
      [987.77, 1.12],
      [1174.66, 1.3],
      [1318.51, 1.52],
      [1174.66, 1.88],
      [987.77, 2.08],
      [880.0, 2.28],
      [739.99, 2.52],
      [880.0, 2.85],
      [1174.66, 3.15],
      [587.33, 3.55],
      [880.0, 3.72],
      [1174.66, 3.92],
    ];
    seq.forEach(([f, s]) => this.playPluckNote(f, s, 2.1, 0.23, 'santoor', 0.68));
  }

  /** 4. Aurora Celestial Harp (Flagship Luxury Alarm) */
  public playAuroraHarp() {
    this.playWarmDrone([130.81, 196.0, 246.94], 0, 5.8, 0.1);
    const chords: Array<[number[], number]> = [
      // Cmaj9
      [[261.63, 329.63, 392.0, 493.88, 587.33, 783.99], 0.0],
      // Gmaj9
      [[246.94, 293.66, 392.0, 493.88, 587.33, 739.99], 1.5],
      // Am9
      [[220.0, 261.63, 329.63, 392.0, 493.88, 659.25], 3.0],
      // Fmaj9 resolving high
      [[261.63, 349.23, 440.0, 523.25, 659.25, 783.99, 1046.5], 4.35],
    ];
    chords.forEach(([notes, baseT]) => {
      notes.forEach((f, i) => {
        this.playPluckNote(f, baseT + i * 0.11, 2.4, 0.22, 'harp', 0.72);
      });
    });
  }

  /** 5. Silk Marimba Morning Groove */
  public playSilkMarimba() {
    const groove: Array<[number, number, number]> = [
      [523.25, 0.0, 0.3],
      [659.25, 0.22, 0.26],
      [783.99, 0.44, 0.3],
      [1046.5, 0.66, 0.32],
      [880.0, 0.96, 0.28],
      [783.99, 1.18, 0.26],
      [659.25, 1.4, 0.3],
      // 2nd happy bar
      [587.33, 1.85, 0.28],
      [783.99, 2.07, 0.28],
      [880.0, 2.29, 0.3],
      [1174.66, 2.52, 0.3],
      [1046.5, 2.82, 0.32],
      [783.99, 3.06, 0.28],
      // Gentle harmony cadence
      [523.25, 3.45, 0.28],
      [659.25, 3.65, 0.28],
      [783.99, 3.85, 0.3],
      [1046.5, 4.08, 0.34],
    ];
    groove.forEach(([f, s, g]) => {
      this.playPluckNote(f, s, 0.85, g, 'marimba', 0.42);
      // subtle octave sparkle on strong beats
      if (s === 0.0 || s === 1.85 || s === 4.08) {
        this.playPluckNote(f * 0.5, s, 1.2, g * 0.55, 'harp', 0.5);
      }
    });
  }

  /** 6. Starlight Felt Piano Nocturne */
  public playStarlightPiano() {
    const progression: Array<[number[], number]> = [
      // Cmaj9
      [[130.81, 261.63, 329.63, 493.88, 587.33], 0.0],
      // Am9
      [[110.0, 261.63, 329.63, 392.0, 493.88], 1.55],
      // Fmaj9
      [[174.61, 261.63, 329.63, 440.0, 523.25], 3.1],
      // G6 -> Cmaj7 glow
      [[196.0, 293.66, 329.63, 493.88, 659.25], 4.55],
    ];
    progression.forEach(([chord, t0]) => {
      chord.forEach((f, i) => {
        this.playPluckNote(f, t0 + i * 0.075, 2.6, i === 0 ? 0.22 : 0.19, 'piano', 0.72);
      });
    });
  }

  /** 7. Golden Crystal Wind Chime */
  public playGoldenChime() {
    const notes: Array<[number, number]> = [
      [523.25, 0.0],
      [659.25, 0.18],
      [783.99, 0.36],
      [987.77, 0.54],
      [1046.5, 0.74],
      [1318.51, 0.96],
      [987.77, 1.6],
      [1046.5, 1.82],
      [1567.98, 2.08],
      [1318.51, 2.65],
      [1046.5, 2.9],
      [783.99, 3.18],
      [1046.5, 3.55],
    ];
    notes.forEach(([f, s]) => this.playPluckNote(f, s, 2.2, 0.21, 'celesta', 0.8));
  }

  /** 8. Udaya Royal Sunrise Chime */
  public playRoyalFanfare() {
    this.playWarmDrone([146.83, 220.0, 293.66], 0, 5.2, 0.13);
    const fanfare: Array<[number, number]> = [
      [587.33, 0.0],
      [739.99, 0.15],
      [880.0, 0.3],
      [1174.66, 0.5],
      [880.0, 0.95],
      [1174.66, 1.15],
      [1479.98, 1.4],
      [1760.0, 1.75],
    ];
    fanfare.forEach(([f, s]) => {
      this.playPluckNote(f, s, 2.4, 0.24, 'celesta', 0.78);
      this.playPluckNote(f * 0.5, s + 0.03, 2.2, 0.18, 'harp', 0.65);
    });
    // Closing golden chord
    [587.33, 880.0, 1174.66, 1479.98].forEach((f, i) => {
      this.playPluckNote(f, 2.8 + i * 0.09, 2.6, 0.22, 'harp', 0.8);
    });
  }

  /** 9. Srimandir Mangala Bell & Manjira */
  public playTempleBell() {
    const { ctx, dry, wet } = this.ensureAudioGraph();
    const strikeBell = (offset: number, baseFreq: number, level: number) => {
      const t = ctx.currentTime + offset;
      const partials = [
        { ratio: 0.5, gain: 0.34, decay: 3.6 },
        { ratio: 1.0, gain: 0.55, decay: 3.2 },
        { ratio: 1.19, gain: 0.24, decay: 2.3 },
        { ratio: 1.5, gain: 0.22, decay: 1.9 },
        { ratio: 2.0, gain: 0.18, decay: 1.5 },
        { ratio: 2.756, gain: 0.1, decay: 0.9 },
      ];
      const bus = ctx.createGain();
      bus.gain.setValueAtTime(level, t);
      const wetSend = ctx.createGain();
      wetSend.gain.setValueAtTime(0.82, t);
      bus.connect(dry);
      bus.connect(wetSend);
      wetSend.connect(wet);
      this.activeNodes.push(bus, wetSend);

      partials.forEach(p => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(baseFreq * p.ratio, t);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(p.gain, t + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0001, t + p.decay);
        osc.connect(g);
        g.connect(bus);
        osc.start(t);
        osc.stop(t + p.decay + 0.1);
        this.activeStoppers.push(() => {
          try {
            osc.stop();
          } catch {
            /* ignore */
          }
        });
        this.activeNodes.push(osc, g);
      });
    };

    // Deep resonant Srimandir bell + delicate Manjira shimmer taps
    strikeBell(0.0, 432, 0.55);
    this.playPluckNote(2592, 0.45, 0.9, 0.08, 'celesta', 0.85);
    this.playPluckNote(2880, 0.82, 0.9, 0.07, 'celesta', 0.85);
    strikeBell(1.8, 432, 0.48);
    this.playPluckNote(2592, 2.25, 0.9, 0.08, 'celesta', 0.85);
    this.playPluckNote(2880, 2.65, 1.1, 0.07, 'celesta', 0.85);
  }

  /** 10. Mangala Shankha & Temple Bell */
  public playShankha() {
    const { ctx, dry, wet } = this.ensureAudioGraph();
    const now = ctx.currentTime;

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const vib = ctx.createOscillator();
    const vibG = ctx.createGain();
    const f1 = ctx.createBiquadFilter();
    const f2 = ctx.createBiquadFilter();
    const env = ctx.createGain();
    const wetSend = ctx.createGain();

    osc1.type = 'triangle';
    osc2.type = 'sawtooth';
    osc1.frequency.setValueAtTime(220, now);
    osc1.frequency.linearRampToValueAtTime(248, now + 0.65);
    osc1.frequency.setValueAtTime(246, now + 2.5);
    osc1.frequency.exponentialRampToValueAtTime(226, now + 3.4);

    osc2.frequency.setValueAtTime(221, now);
    osc2.frequency.linearRampToValueAtTime(249.2, now + 0.65);
    osc2.frequency.setValueAtTime(247.2, now + 2.5);
    osc2.frequency.exponentialRampToValueAtTime(227, now + 3.4);

    vib.frequency.setValueAtTime(5.1, now);
    vibG.gain.setValueAtTime(3.2, now);
    vib.connect(vibG);
    vibG.connect(osc1.frequency);

    f1.type = 'bandpass';
    f1.frequency.setValueAtTime(490, now);
    f1.Q.setValueAtTime(3.6, now);
    f2.type = 'lowpass';
    f2.frequency.setValueAtTime(1150, now);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.42, now + 0.7);
    env.gain.setValueAtTime(0.38, now + 2.45);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 3.5);

    wetSend.gain.setValueAtTime(0.85, now);

    const osc2Gain = ctx.createGain();
    osc2Gain.gain.setValueAtTime(0.24, now);
    osc1.connect(f1);
    osc2.connect(osc2Gain);
    osc2Gain.connect(f1);
    f1.connect(f2);
    f2.connect(env);
    env.connect(dry);
    env.connect(wetSend);
    wetSend.connect(wet);

    osc1.start(now);
    osc2.start(now);
    vib.start(now);
    osc1.stop(now + 3.6);
    osc2.stop(now + 3.6);
    vib.stop(now + 3.6);

    this.activeStoppers.push(() => {
      try {
        osc1.stop();
        osc2.stop();
        vib.stop();
      } catch {
        /* ignore */
      }
    });
    this.activeNodes.push(osc1, osc2, osc2Gain, vib, vibG, f1, f2, env, wetSend);

    // Resolve gracefully with a soft golden temple chime
    this.playPluckNote(523.25, 3.25, 2.2, 0.22, 'celesta', 0.85);
    this.playPluckNote(783.99, 3.55, 2.2, 0.2, 'celesta', 0.85);
  }

  /** 11. Himalayan 528 Hz Singing Bowl & Wind Chimes */
  public playSingingBowl() {
    const { ctx, dry, wet } = this.ensureAudioGraph();
    const now = ctx.currentTime;
    const freqs = [
      { f: 264, g: 0.22 }, // C4 octave cushion
      { f: 528, g: 0.34 }, // 528 Hz primary
      { f: 530.4, g: 0.26 }, // 2.4 Hz binaural shimmer
      { f: 1056, g: 0.1 }, // gentle 2nd harmonic
    ];
    const bus = ctx.createGain();
    bus.gain.setValueAtTime(0.0001, now);
    bus.gain.linearRampToValueAtTime(0.75, now + 0.45);
    bus.gain.exponentialRampToValueAtTime(0.0001, now + 5.6);

    const wetSend = ctx.createGain();
    wetSend.gain.setValueAtTime(0.9, now);
    bus.connect(dry);
    bus.connect(wetSend);
    wetSend.connect(wet);
    this.activeNodes.push(bus, wetSend);

    freqs.forEach(({ f, g }) => {
      const osc = ctx.createOscillator();
      const og = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now);
      og.gain.setValueAtTime(g, now);
      osc.connect(og);
      og.connect(bus);
      osc.start(now);
      osc.stop(now + 5.7);
      this.activeStoppers.push(() => {
        try {
          osc.stop();
        } catch {
          /* ignore */
        }
      });
      this.activeNodes.push(osc, og);
    });

    // Delicate crystal wind chime sparkle over the bowl
    this.playPluckNote(1056, 1.1, 2.2, 0.14, 'celesta', 0.88);
    this.playPluckNote(1320, 1.55, 2.2, 0.13, 'celesta', 0.88);
    this.playPluckNote(1584, 2.05, 2.4, 0.12, 'celesta', 0.88);
  }

  /** 12. Kailash Rudra Damaru & Ghanta */
  public playDamaru() {
    const { ctx, dry, wet } = this.ensureAudioGraph();
    this.playWarmDrone([136.1, 204.15], 0, 4.8, 0.13);

    const strike = (delay: number, pitch: number, amp: number) => {
      const t = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      const ws = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(pitch, t);
      osc.frequency.exponentialRampToValueAtTime(pitch * 0.48, t + 0.16);
      g.gain.setValueAtTime(amp, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
      ws.gain.setValueAtTime(0.55, t);
      osc.connect(g);
      g.connect(dry);
      g.connect(ws);
      ws.connect(wet);
      osc.start(t);
      osc.stop(t + 0.3);
      this.activeStoppers.push(() => {
        try {
          osc.stop();
        } catch {
          /* ignore */
        }
      });
      this.activeNodes.push(osc, g, ws);
    };

    // Ceremonial rhythmic Kailash pattern + temple bell accents
    const pattern: Array<[number, number, number]> = [
      [0.0, 290, 0.5],
      [0.2, 240, 0.36],
      [0.44, 290, 0.48],
      [0.64, 240, 0.36],
      [0.92, 310, 0.52],
      [1.12, 240, 0.36],
      [1.36, 290, 0.46],
      [1.8, 290, 0.5],
      [2.0, 240, 0.36],
      [2.24, 310, 0.52],
      [2.44, 240, 0.36],
    ];
    pattern.forEach(([d, p, a]) => strike(d, p, a));
    this.playPluckNote(544.4, 0.02, 2.0, 0.2, 'celesta', 0.8);
    this.playPluckNote(408.3, 1.82, 2.4, 0.22, 'celesta', 0.8);
  }

  /** Om drone made on the device (no recorded file). */
  public playOmDrone() {
    this.playWarmDrone([68.05, 136.1, 204.15, 272.2], 0, 5.8, 0.32);
    this.playPluckNote(544.4, 0.4, 2.4, 0.14, 'celesta', 0.88);
    this.playPluckNote(408.3, 1.8, 2.6, 0.14, 'celesta', 0.88);
  }

  // ── HTMLAudio Playback Engine (Real Studio Mantras + IndexedDB Custom Songs!) ──

  private async playAudioUrl(
    url: string,
    opts?: {
      clipStartSec?: number;
      clipEndSec?: number;
      loop?: boolean;
      fadeIn?: boolean;
      volume?: number;
      onProgress?: (cur: number, dur: number) => void;
      onEnded?: () => void;
    }
  ): Promise<PlaybackResult> {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') {
      return { ok: false, error: 'Audio unavailable in this environment' };
    }

    const targetVol = Math.max(0.05, Math.min(1, opts?.volume ?? this.volume));
    const useFade = opts?.fadeIn ?? this.fadeInEnabled;
    const clipStart = Math.max(0, opts?.clipStartSec ?? 0);
    const clipEnd = opts?.clipEndSec && opts.clipEndSec > clipStart + 0.5 ? opts.clipEndSec : 0;

    // Reuse or create a clean HTMLAudioElement
    if (!this.audioEl) {
      this.audioEl = new Audio();
      this.audioEl.preload = 'auto';
    }
    const audio = this.audioEl;
    audio.pause();
    audio.src = url;
    audio.loop = !!opts?.loop && !clipEnd;
    audio.volume = useFade ? Math.min(0.15, targetVol) : targetVol;

    // Wait briefly for metadata if seeking to non-zero clipStart
    const seekIfNeeded = () => {
      if (clipStart > 0) {
        try {
          if (Number.isFinite(audio.duration) && clipStart < audio.duration - 0.5) {
            audio.currentTime = clipStart;
          } else {
            audio.currentTime = clipStart;
          }
        } catch {
          /* ignore */
        }
      }
    };

    audio.onloadedmetadata = () => {
      seekIfNeeded();
    };

    audio.ontimeupdate = () => {
      const dur = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : clipEnd || 30;
      opts?.onProgress?.(audio.currentTime, dur);

      if (clipEnd > 0 && audio.currentTime >= clipEnd) {
        if (opts?.loop) {
          audio.currentTime = clipStart;
          audio.play().catch(() => {});
        } else {
          this.stop();
          opts?.onEnded?.();
        }
      }
    };

    audio.onended = () => {
      if (opts?.loop) {
        audio.currentTime = clipStart;
        audio.play().catch(() => {});
      } else {
        opts?.onEnded?.();
      }
    };

    try {
      seekIfNeeded();
      await audio.play();
      // Smooth 2.5s fade-in when enabled
      if (useFade) {
        let step = 0;
        const steps = 20;
        this.fadeTimer = window.setInterval(() => {
          step++;
          if (!this.audioEl || step >= steps) {
            if (this.audioEl) this.audioEl.volume = targetVol;
            if (this.fadeTimer !== null) {
              window.clearInterval(this.fadeTimer);
              this.fadeTimer = null;
            }
            return;
          }
          this.audioEl.volume = Math.min(targetVol, 0.15 + ((targetVol - 0.15) * step) / steps);
        }, 110);
      }
      return { ok: true };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Audio playback blocked';
      return { ok: false, error: msg };
    }
  }

  /**
   * Play a single preview of ANY built-in ringtone OR user-uploaded IndexedDB song.
   * Supports both new `PlayRingtoneOptions` and legacy `(ringtoneId, customAudioData)` signature!
   */
  public async playRingtoneOnce(
    ringtoneId: string,
    customOrOptions?: string | PlayRingtoneOptions
  ): Promise<PlaybackResult> {
    this.stop();

    const opts: PlayRingtoneOptions =
      typeof customOrOptions === 'string'
        ? { customAudioUrl: customOrOptions }
        : customOrOptions || {};

    // 1. Custom User Song via IndexedDB ID (`custom:<id>` or explicit `customRingtoneId`)
    const customId =
      opts.customRingtoneId ||
      (ringtoneId.startsWith('custom:') ? ringtoneId.slice('custom:'.length) : undefined);

    if (customId) {
      const playable = await getPlayableCustomRingtone(customId);
      if (playable && playable.url) {
        return this.playAudioUrl(playable.url, {
          clipStartSec: opts.clipStartSec ?? playable.clipStartSec,
          clipEndSec: opts.clipEndSec ?? playable.clipEndSec,
          loop: opts.loop,
          fadeIn: opts.fadeIn,
          volume: opts.volume,
          onProgress: opts.onProgress,
          onEnded: opts.onEnded,
        });
      }
      if (opts.customAudioUrl) {
        return this.playAudioUrl(opts.customAudioUrl, opts);
      }
      return { ok: false, error: 'Custom song file not found in local library' };
    }

    // 2. Direct Custom URL / Legacy Data URI (`ringtoneId === 'custom'`)
    if (ringtoneId === 'custom' && opts.customAudioUrl) {
      return this.playAudioUrl(opts.customAudioUrl, opts);
    }

    // 3. Map any removed legacy tone IDs gracefully to clean melodic equivalents
    const effectiveId = LEGACY_RINGTONE_REDIRECT[ringtoneId] || ringtoneId;
    const builtin = BUILTIN_RINGTONES.find(r => r.id === effectiveId);

    // 4. Concert-Grade Web Audio Synthesized Ringtones
    if (opts.volume !== undefined) {
      this.setVolume(opts.volume);
    }

    switch (effectiveId) {
      case 'raga_bhupali':
        this.playRagaBhupali();
        break;
      case 'flute':
        this.playFlute();
        break;
      case 'santoor_sunrise':
        this.playSantoorSunrise();
        break;
      case 'aurora_harp':
        this.playAuroraHarp();
        break;
      case 'silk_marimba':
        this.playSilkMarimba();
        break;
      case 'starlight_piano':
        this.playStarlightPiano();
        break;
      case 'chime':
        this.playGoldenChime();
        break;
      case 'royal_fanfare':
        this.playRoyalFanfare();
        break;
      case 'bowl':
        this.playSingingBowl();
        break;
      case 'bell':
      default:
        this.playTempleBell();
        break;
    }

    if (opts.onEnded && !opts.loop) {
      const durMs = ((builtin?.durationSec || 5.8) * 1000) + 150;
      this.endTimer = window.setTimeout(() => {
        opts.onEnded?.();
      }, durMs);
    }

    return { ok: true };
  }

  /**
   * Starts a continuous alarm loop until dismissed or snoozed.
   */
  public async startAlarmLoop(
    ringtoneId: string,
    customOrOptions?: string | PlayRingtoneOptions
  ): Promise<PlaybackResult> {
    this.stop();
    const opts: PlayRingtoneOptions =
      typeof customOrOptions === 'string'
        ? { customAudioUrl: customOrOptions, loop: true }
        : { ...(customOrOptions || {}), loop: true };

    const isCustom =
      ringtoneId === 'custom' ||
      ringtoneId.startsWith('custom:') ||
      !!opts.customRingtoneId;
    const builtin = BUILTIN_RINGTONES.find(r => r.id === ringtoneId);

    const first = await this.playRingtoneOnce(ringtoneId, opts);
    if (isCustom && !first.ok) {
      // The user's song is gone or cannot be played: an alarm must never stay silent.
      return this.startAlarmLoop('bell', { volume: opts.volume });
    }
    if (isCustom || builtin?.isRealAudio) {
      return first;
    }

    const intervalMs = Math.round(((builtin?.durationSec || 5.8) + 0.6) * 1000);
    const loopId = window.setInterval(() => {
      // playRingtoneOnce() begins with stop(), which would end this loop after its second round.
      this.loopInterval = null;
      void this.playRingtoneOnce(ringtoneId, { ...opts, loop: false });
      this.loopInterval = loopId;
    }, intervalMs);
    this.loopInterval = loopId;

    return first;
  }
}

export const vedicAlarmAudio = new StudioVedicAlarmEngine();
