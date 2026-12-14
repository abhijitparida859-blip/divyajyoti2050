// ============================================================================
//  NOTIFICATION SOUND (Settings → सूचना की ध्वनि)
//  Owner (14 Dec 2026): "jo real notification sound hai sirf usko hi rakho, baki
//  sab hatao". So this list holds only short notification sounds: one strike of a
//  bell or a quick chime of two or three bells, about a second or two long.
//  Music (the ringtone tunes, the DivyaJyoti Originals) and the user's own audio
//  files are no longer offered here; alarm tones stay in the Planner's alarm.
//  Every sound is struck live by the Web Audio synthesiser (meditation_synthesizer.ts):
//  no recording made by anyone else is bundled, so nothing here needs a licence note.
// ============================================================================

import { audioSynth } from './meditation_synthesizer';
import type { TriText } from './originalMusicScore';
import { deleteCustomAudio } from '../japa/custom_audio_storage';

export interface NotificationSoundItem {
  id: string;
  /** Pitches of the bells, struck one after the other `gapMs` apart. */
  strikes: readonly number[];
  gapMs: number;
  name: TriText;
  /** What you hear. */
  moodTag: TriText;
}
/** Older name, kept for the code that still imports it. */
export type SacredRingtoneItem = NotificationSoundItem;

export interface BellRingtoneSettings {
  activeToneId: string;
  playQuickChimeOnOpen: boolean;
}

export const RINGTONE_STORAGE_KEY = 'divyajyoti_bell_ringtone_v1';
export const RINGTONE_CHANGED_EVENT = 'divyajyoti-bell-ringtone-changed';
/** Where an own audio file used to be kept (removed with the own-file choice). */
const OLD_CUSTOM_AUDIO_KEY = 'settings_bell_custom_audio';

/** Shown under every sound: who made it. */
export const RINGTONE_MADE_BY: TriText = {
  or: 'ଦିବ୍ୟଜ୍ୟୋତି ମୌଳିକ',
  hi: 'दिव्यज्योति ओरिजिनल',
  en: 'DivyaJyoti Original',
};

/** The notification sounds, shortest feel first after the default temple bell. */
export const SACRED_RINGTONE_CATALOG: readonly NotificationSoundItem[] = [
  {
    id: 'temple_bell_432',
    strikes: [432],
    gapMs: 0,
    name: { or: 'ମନ୍ଦିରର ପିତ୍ତଳ ଘଣ୍ଟି', hi: 'मंदिर की पीतल घंटी', en: 'Brass temple bell' },
    moodTag: { or: 'ଗୋଟିଏ ଗମ୍ଭୀର ଟଣ୍', hi: 'एक गहरी टन', en: 'One deep ring' },
  },
  {
    id: 'temple_bell_528',
    strikes: [528],
    gapMs: 0,
    name: { or: 'ପୂଜାର ଛୋଟ ଘଣ୍ଟି', hi: 'पूजा की छोटी घंटी', en: 'Small puja bell' },
    moodTag: { or: 'ଟିକିଏ ଉଚ୍ଚ, ମିଠା ଟଣ୍', hi: 'ऊँची, मीठी टन', en: 'Higher, sweet ring' },
  },
  {
    id: 'aarti_twin_bell',
    strikes: [432, 639],
    gapMs: 240,
    name: { or: 'ଆଳତିର ଯୁଗଳ ଘଣ୍ଟି', hi: 'आरती की दो घंटियाँ', en: 'Aarti twin bells' },
    moodTag: { or: 'ଦୁଇଟି ଘଣ୍ଟି, ଗୋଟିଏ ପରେ ଗୋଟିଏ', hi: 'दो घंटियाँ, एक के बाद एक', en: 'Two bells, one after the other' },
  },
  {
    id: 'notify_ding',
    strikes: [792],
    gapMs: 0,
    name: { or: 'ଛୋଟ ଟିଙ୍ଗ୍', hi: 'हल्की टिंग', en: 'Light ding' },
    moodTag: { or: 'ଗୋଟିଏ ଉଚ୍ଚ, ହାଲୁକା ଟଣ୍', hi: 'एक ऊँची, हल्की टन', en: 'One high, light ring' },
  },
  {
    id: 'notify_two_tone',
    strikes: [528, 792],
    gapMs: 150,
    name: { or: 'ଦୁଇ ସ୍ୱରର ଟିଙ୍ଗ୍', hi: 'दो सुर की टिंग', en: 'Two-note chime' },
    moodTag: { or: 'ତଳୁ ଉପରକୁ ଦୁଇ ସ୍ୱର', hi: 'नीचे से ऊपर दो सुर', en: 'Two notes going up' },
  },
  {
    id: 'notify_three_tone',
    strikes: [432, 528, 648],
    gapMs: 140,
    name: { or: 'ତିନି ଘଣ୍ଟିର ଝଣ୍ଟ', hi: 'तीन घंटियों की झंकार', en: 'Three-bell chime' },
    moodTag: { or: 'ତିନି ଛୋଟ ଘଣ୍ଟି, ଶୀଘ୍ର', hi: 'तीन छोटी घंटियाँ, झट से', en: 'Three quick little bells' },
  },
];

/** Longest a sound lasts from the first strike (ms): bells, not music. */
export function notificationSoundLengthMs(item: NotificationSoundItem): number {
  return (item.strikes.length - 1) * item.gapMs + 3500;
}

export const DEFAULT_BELL_SETTINGS: BellRingtoneSettings = {
  activeToneId: 'temple_bell_432',
  playQuickChimeOnOpen: true,
};

let memorySettings: BellRingtoneSettings = { ...DEFAULT_BELL_SETTINGS };

function emitSettingsChanged(): void {
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
    window.dispatchEvent(new CustomEvent(RINGTONE_CHANGED_EVENT));
  }
}

function sanitizeBellSettings(raw: Partial<BellRingtoneSettings>): BellRingtoneSettings {
  const candidateId = typeof raw.activeToneId === 'string' ? raw.activeToneId : '';
  // A tune, an own file or anything else no longer offered falls back to the temple bell.
  const activeToneId = SACRED_RINGTONE_CATALOG.some((t) => t.id === candidateId) ? candidateId : DEFAULT_BELL_SETTINGS.activeToneId;
  return {
    activeToneId,
    playQuickChimeOnOpen:
      typeof raw.playQuickChimeOnOpen === 'boolean' ? raw.playQuickChimeOnOpen : DEFAULT_BELL_SETTINGS.playQuickChimeOnOpen,
  };
}

export function getBellRingtoneSettings(): BellRingtoneSettings {
  if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') {
    return { ...memorySettings };
  }
  try {
    const raw = window.localStorage.getItem(RINGTONE_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_BELL_SETTINGS };
    return sanitizeBellSettings(JSON.parse(raw) as Partial<BellRingtoneSettings>);
  } catch {
    return { ...memorySettings };
  }
}

export function saveBellRingtoneSettings(partial: Partial<BellRingtoneSettings>): BellRingtoneSettings {
  const next = sanitizeBellSettings({ ...getBellRingtoneSettings(), ...partial });
  memorySettings = { ...next };
  if (typeof window !== 'undefined' && typeof window.localStorage !== 'undefined') {
    try {
      window.localStorage.setItem(RINGTONE_STORAGE_KEY, JSON.stringify(next));
    } catch {
      /* ignore quota errors */
    }
  }
  emitSettingsChanged();
  return next;
}

export function subscribeBellRingtone(listener: () => void): () => void {
  if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') {
    return () => {};
  }
  const onChange = () => listener();
  window.addEventListener(RINGTONE_CHANGED_EVENT, onChange);
  window.addEventListener('storage', onChange);
  return () => {
    window.removeEventListener(RINGTONE_CHANGED_EVENT, onChange);
    window.removeEventListener('storage', onChange);
  };
}

export function getRingtoneById(toneId?: string): NotificationSoundItem {
  if (toneId) {
    const found = SACRED_RINGTONE_CATALOG.find((item) => item.id === toneId);
    if (found) return found;
  }
  return SACRED_RINGTONE_CATALOG[0];
}

/**
 * An own audio file chosen before 14 Dec 2026 is no longer offered: free the phone's
 * space it took (once; nothing happens when there is none).
 */
export function forgetOldCustomRingtone(): void {
  deleteCustomAudio(OLD_CUSTOM_AUDIO_KEY).catch(() => undefined);
}

// ── Playback ────────────────────────────────────────────────────────────────

let strikeTimers: ReturnType<typeof setTimeout>[] = [];
let endTimer: ReturnType<typeof setTimeout> | null = null;

export function stopRingtonePreview(): void {
  strikeTimers.forEach(clearTimeout);
  strikeTimers = [];
  if (endTimer) clearTimeout(endTimer);
  endTimer = null;
}

function strike(item: NotificationSoundItem): void {
  item.strikes.forEach((hz, i) => {
    if (i === 0) audioSynth.playTempleChime(hz);
    else strikeTimers.push(setTimeout(() => audioSynth.playTempleChime(hz), i * item.gapMs));
  });
}

/**
 * The sound once, the way a notification sounds, when they tap "Bell and
 * notification sound" in Settings (if they keep that switched on).
 */
export function playQuickHeaderBellChime(): void {
  const settings = getBellRingtoneSettings();
  if (!settings.playQuickChimeOnOpen) return;
  try {
    stopRingtonePreview();
    strike(getRingtoneById(settings.activeToneId));
  } catch {
    /* no Web Audio here */
  }
}

/** Plays the sound once, like a notification; onEnded when it has faded. Must start inside a tap. */
export function startRingtonePreview(toneId: string, options?: { onEnded?: () => void }): boolean {
  stopRingtonePreview();
  try {
    const item = getRingtoneById(toneId);
    strike(item);
    endTimer = setTimeout(() => {
      stopRingtonePreview();
      options?.onEnded?.();
    }, notificationSoundLengthMs(item));
    return true;
  } catch {
    stopRingtonePreview();
    return false;
  }
}

/**
 * Encodes an AudioBuffer into a 16-bit PCM RIFF WAVE Blob.
 */
export function encodeAudioBufferToWavBlob(buffer: AudioBuffer): Blob {
  const numChannels = Math.min(2, Math.max(1, buffer.numberOfChannels));
  const sampleRate = buffer.sampleRate;
  const numFrames = buffer.length;
  const bitsPerSample = 16;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const byteRate = sampleRate * blockAlign;
  const dataSize = numFrames * blockAlign;
  const outBuffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(outBuffer);

  const writeAscii = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeAscii(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeAscii(8, 'WAVE');
  writeAscii(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitsPerSample, true);
  writeAscii(36, 'data');
  view.setUint32(40, dataSize, true);

  const channelArrays: Float32Array[] = [];
  for (let ch = 0; ch < numChannels; ch++) {
    channelArrays.push(buffer.getChannelData(ch));
  }

  let writeOffset = 44;
  for (let i = 0; i < numFrames; i++) {
    for (let ch = 0; ch < numChannels; ch++) {
      const clamped = Math.max(-1, Math.min(1, channelArrays[ch][i] || 0));
      view.setInt16(writeOffset, clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff, true);
      writeOffset += 2;
    }
  }

  return new Blob([outBuffer], { type: 'audio/wav' });
}
