// ============================================================================
//  ALARM SOUNDS of the Planner: the app's own tunes and the user's own songs.
//  The tunes are composed for the app (core/audio/alarmTunes.ts) and played by
//  its own instruments; each is one seamless loop, so an alarm rings on without
//  a timer. While a tune is still being made, a temple bell rings: an alarm is
//  never silent. Own songs lie in IndexedDB and keep their chosen part.
// ============================================================================

import { alarmTuneSeconds, ALARM_TUNES } from '../audio/alarmTunes';
import { renderOriginalTrack } from '../audio/originalMusicSynth';
import { renderBells } from '../audio/soundKit';
import { playBuffer, playKit, soundContext, type Playing } from '../audio/soundPlayer';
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
  // ── Ragas ──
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
      or: 'ବଂଶୀର ଧୀର ସୁର, ମଝିରେ ସନ୍ତୁର ଓ ତଳେ ତାନପୁରା',
      hi: 'बाँसुरी की धीमी धुन, बीच-बीच में संतूर, नीचे तानपुरा',
      en: 'A slow flute tune answered by santoor, over a tanpura',
    },
    color: '#F59E0B',
    durationSec: alarmTuneSeconds('raga_bhupali'),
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
      or: 'ଏକୁଟିଆ ବଂଶୀ ଓ ତାନପୁରା, ରାଗ ଯମନ',
      hi: 'अकेली बाँसुरी और तानपुरा, राग यमन',
      en: 'A single flute over a tanpura, in Raga Yaman',
    },
    color: '#10B981',
    durationSec: alarmTuneSeconds('flute'),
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
      or: 'ଚଞ୍ଚଳ ସନ୍ତୁର, ରାଗ ବିଲାବଲ',
      hi: 'चंचल संतूर, राग बिलावल',
      en: 'Lively santoor in Raga Bilawal',
    },
    color: '#FB923C',
    durationSec: alarmTuneSeconds('santoor_sunrise'),
  },
  {
    id: 'bowl',
    category: 'vedic',
    iconKey: 'disc',
    icon: '◎',
    name: {
      or: 'ହିମାଳୟ ସିଙ୍ଗିଙ୍ଗ୍ ବୋଲ୍ ଓ ଚାଇମ୍',
      hi: 'हिमालय सिंगिंग बाउल व चाइम',
      en: 'Himalayan Bowl & Wind Chimes',
    },
    description: {
      or: 'କଂସା ପାତ୍ରର ଗଭୀର ଗୁଞ୍ଜନ ଓ ହାଲୁକା ଘଣ୍ଟି',
      hi: 'काँसे के पात्र की गहरी गूँज और हल्की घंटियाँ',
      en: 'Deep singing bowls with small wind chimes',
    },
    color: '#8B5CF6',
    durationSec: alarmTuneSeconds('bowl'),
  },

  // ── Melodies ──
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
      or: 'ହାର୍ପର ଧୀର ଲହରୀ, କୋମଳ ଆରମ୍ଭ ପାଇଁ',
      hi: 'हार्प की बहती लहरें, कोमल शुरुआत के लिए',
      en: 'Flowing harp for a gentle start',
    },
    color: '#38BDF8',
    durationSec: alarmTuneSeconds('aurora_harp'),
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
      or: 'କାଠ ମାରିମ୍ବାର ଖୁସି ତାଳ',
      hi: 'लकड़ी के मारिम्बा की खुशनुमा ताल',
      en: 'A happy beat on wooden marimba',
    },
    color: '#14B8A6',
    durationSec: alarmTuneSeconds('silk_marimba'),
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
      or: 'ଶାନ୍ତ, କୋମଳ ପିଆନୋ',
      hi: 'शांत, कोमल पियानो',
      en: 'Quiet, soft piano',
    },
    color: '#818CF8',
    durationSec: alarmTuneSeconds('starlight_piano'),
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
      or: 'କାଚ ଓ ଧାତୁର ଛୋଟ ଘଣ୍ଟିର ଝଙ୍କାର',
      hi: 'काँच और धातु की छोटी घंटियों की झंकार',
      en: 'Small bells of glass and metal',
    },
    color: '#FBBF24',
    durationSec: alarmTuneSeconds('chime'),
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
      or: 'ଘଣ୍ଟି, ହାର୍ପ ଓ ମଞ୍ଜୀରାର ଉତ୍ସାହ ଭରା ସୁର',
      hi: 'घंटी, हार्प और मंजीरे की उत्साह भरी धुन',
      en: 'A bright tune of bells, harp and manjira',
    },
    color: '#F43F5E',
    durationSec: alarmTuneSeconds('royal_fanfare'),
  },

  // ── Temple ──
  {
    id: 'bell',
    category: 'vedic',
    iconKey: 'bell',
    icon: '🔔',
    name: {
      or: 'ମନ୍ଦିର ଘଣ୍ଟି ଓ ମଞ୍ଜୀରା',
      hi: 'मंदिर की घंटी व मंजीरा',
      en: 'Temple Bell & Manjira',
    },
    description: {
      or: 'ପିତ୍ତଳ ଘଣ୍ଟା ଓ ମଞ୍ଜୀରା, ଆଳତି ପରି',
      hi: 'पीतल का घंटा और मंजीरा, आरती जैसा',
      en: 'A bronze bell with manjira, as in an aarti',
    },
    color: '#D97706',
    durationSec: alarmTuneSeconds('bell'),
  },
  {
    id: 'aarti',
    category: 'vedic',
    iconKey: 'flame',
    icon: '✺',
    name: { or: 'ଆଳତି ବେଳ', hi: 'आरती की बेला', en: 'Aarti time' },
    description: { or: 'ସନ୍ତୁର, ଢୋଲକ, ଘଣ୍ଟି ଓ ମଞ୍ଜୀରା, ରାଗ ଦୁର୍ଗା', hi: 'संतूर, ढोलक, घंटी और मंजीरा, राग दुर्गा', en: 'Santoor, dholak, bells and manjira in Raga Durga' },
    color: '#EA580C',
    durationSec: alarmTuneSeconds('aarti'),
  },
  {
    id: 'shehnai',
    category: 'raga',
    iconKey: 'music',
    icon: '♩',
    name: { or: 'ଶୁଭ ସାହାନାଇ', hi: 'शुभ शहनाई', en: 'Shubh Shehnai' },
    description: { or: 'ସାହାନାଇ ଓ ଢୋଲକ, ରାଗ ଖମାଜ', hi: 'शहनाई और ढोलक, राग खमाज', en: 'Shehnai and dholak in Raga Khamaj' },
    color: '#DC2626',
    durationSec: alarmTuneSeconds('shehnai'),
  },
  {
    id: 'bhairav',
    category: 'raga',
    iconKey: 'moon',
    icon: '☼',
    name: { or: 'ପ୍ରାତଃ ଭୈରବ', hi: 'प्रातः भैरव', en: 'Pratah Bhairav' },
    description: { or: 'ବହୁତ ଧୀର ବଂଶୀ ଓ କଂସା ପାତ୍ର, ବ୍ରାହ୍ମ ମୁହୂର୍ତ୍ତ ପାଇଁ', hi: 'बहुत धीमी बाँसुरी और काँसे का पात्र, ब्रह्म मुहूर्त के लिए', en: 'Very slow flute and bowls, for before sunrise' },
    color: '#7C3AED',
    durationSec: alarmTuneSeconds('bhairav'),
  },
  {
    id: 'utsav',
    category: 'raga',
    iconKey: 'star',
    icon: '✪',
    name: { or: 'ଉତ୍ସବ ଢୋଲକ', hi: 'उत्सव ढोलक', en: 'Utsav Dholak' },
    description: { or: 'ବଂଶୀ, ଢୋଲକ ଓ ମଞ୍ଜୀରାର ଚଞ୍ଚଳ ତାଳ', hi: 'बाँसुरी, ढोलक और मंजीरे की चंचल ताल', en: 'Flute, dholak and manjira, quick and joyful' },
    color: '#DB2777',
    durationSec: alarmTuneSeconds('utsav'),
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

/** An alarm is louder than a tune played for pleasure; soundPlayer's limiter keeps it clean. */
const ALARM_GAIN = 1.7;

class StudioVedicAlarmEngine {
  private playing: Playing | null = null;
  /** The bell that rings while the tune is being made. */
  private bell: Playing | null = null;
  /** Grows with every stop: a tune that was still being made then does not start any more. */
  private turn = 0;
  private tunes = new Map<string, Promise<AudioBuffer>>();
  private progressTimer: number | null = null;
  private audioEl: HTMLAudioElement | null = null;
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
    this.playing?.setVolume(this.volume * ALARM_GAIN);
    this.bell?.setVolume(this.volume);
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

  /** A tune of the app, made once and kept (about 4 MB each: the last three). */
  private tune(ac: AudioContext, id: string): Promise<AudioBuffer> {
    const old = this.tunes.get(id);
    if (old) return old;
    const made = renderOriginalTrack(ALARM_TUNES.get(id)!).then((r) => {
      const b = ac.createBuffer(2, r.channels[0].length, r.sampleRate);
      r.channels.forEach((c, i) => b.getChannelData(i).set(c));
      return b;
    });
    if (this.tunes.size >= 3) this.tunes.delete([...this.tunes.keys()][0]);
    this.tunes.set(id, made);
    made.catch(() => this.tunes.delete(id));
    return made;
  }

  public stop() {
    this.turn++;
    this.playing?.stop(0.25);
    this.playing = null;
    this.bell?.stop(0.25);
    this.bell = null;
    if (this.progressTimer !== null) window.clearInterval(this.progressTimer);
    this.progressTimer = null;
    if (this.fadeTimer !== null) {
      window.clearInterval(this.fadeTimer);
      this.fadeTimer = null;
    }
    if (this.endTimer !== null) {
      window.clearTimeout(this.endTimer);
      this.endTimer = null;
    }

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

  // ── The user's own songs ──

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

    // 3. A tune of the app
    const tone = getBuiltinRingtone(ringtoneId === 'custom' ? 'bell' : ringtoneId);
    const volume = Math.max(0.05, Math.min(1, opts.volume ?? this.volume));
    const ac = soundContext();
    if (!ac) return { ok: false, error: 'No sound on this device' };
    const turn = this.turn;
    const waiting = !this.tunes.has(tone.id);
    if (opts.loop && waiting) {
      this.bell = playKit('loop:alarm-bell', () => ({ ...renderBells('ghanta', [523], 0, 2.6, -13), loop: true }), { volume, loop: true });
    }
    let buffer: AudioBuffer;
    try {
      buffer = await this.tune(ac, tone.id);
    } catch {
      // The bell keeps ringing for an alarm; a preview says that it failed.
      return this.bell ? { ok: true } : { ok: false, error: 'The tune could not be made' };
    }
    if (turn !== this.turn) return { ok: true };
    this.bell?.stop(0.8);
    this.bell = null;
    const soft = opts.fadeIn ?? this.fadeInEnabled;
    const full = volume * ALARM_GAIN;
    this.playing = playBuffer(ac, buffer, { volume: full, loop: true, fadeIn: soft ? (opts.loop ? 8 : 2.5) : 0.03, from: soft ? full * 0.12 : 0 });

    const length = tone.durationSec;
    const began = Date.now();
    if (opts.onProgress) {
      this.progressTimer = window.setInterval(() => opts.onProgress?.(((Date.now() - began) / 1000) % length, length), 200);
    }
    if (!opts.loop) {
      this.endTimer = window.setTimeout(() => {
        this.playing?.stop(1.2);
        this.playing = null;
        this.stop();
        opts.onEnded?.();
      }, length * 1000);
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
    const first = await this.playRingtoneOnce(ringtoneId, opts);
    if (isCustom && !first.ok) {
      // The user's song is gone or cannot be played: an alarm must never stay silent.
      return this.startAlarmLoop('bell', { volume: opts.volume });
    }
    return first;
  }
}

export const vedicAlarmAudio = new StudioVedicAlarmEngine();
