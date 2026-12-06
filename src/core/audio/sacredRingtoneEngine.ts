// ============================================================================
//  BELL & RINGTONE (Settings → घंटी व रिंगटोन)
//  Every built-in sound here is made by the app itself, on the phone:
//   • bells — struck live by the Web Audio synthesiser (meditation_synthesizer.ts)
//   • tunes — sargam tunes composed for the app (ringtoneTunes.ts and the six
//     DivyaJyoti Originals in originalMusicScore.ts), rendered by originalMusicSynth.ts
//  No recording made by anyone else is bundled here, so nothing on this screen
//  needs a licence note. The user may also add their own audio file; it stays on
//  this phone (IndexedDB) and is never uploaded.
// ============================================================================

import { audioSynth } from './meditation_synthesizer';
import { ORIGINAL_TRACK_DEFS, buildOriginalScore, type OriginalTrackDef, type TriText } from './originalMusicScore';
import { RINGTONE_TUNE_DEFS } from './ringtoneTunes';
import {
  startLiveMusicPreview,
  startSynthTunePreview,
  stopLiveMusicPreview,
  subscribeOriginalMusicPreparing,
} from '../social/royalMusicStudio';
import { deleteCustomAudio, getCustomAudio, saveCustomAudio } from '../japa/custom_audio_storage';

export type RingtoneCategoryId = 'all' | 'bell' | 'tune';

export type RingtoneSourceType = 'synth_bell' | 'app_tune';

/** How long a tap on "Listen" plays, in seconds. */
export type RingtoneClipLength = 15 | 30 | 60;

export const RINGTONE_CLIP_LENGTHS: readonly RingtoneClipLength[] = [15, 30, 60];

export interface SacredRingtoneItem {
  id: string;
  category: Exclude<RingtoneCategoryId, 'all'>;
  sourceType: RingtoneSourceType;
  /** Bells: pitch of the struck bell. */
  synthFreqHz?: number;
  /** Bells: a second bell struck just after the first. */
  synthTwinFreqHz?: number;
  /** Tunes: the sargam score the app plays. */
  tune?: OriginalTrackDef;
  name: TriText;
  /** What you hear (instrument, raga). */
  moodTag: TriText;
}

export interface BellRingtoneSettings {
  activeToneId: string;
  clipDurationSec: RingtoneClipLength;
  startOffsetSec: number;
  playQuickChimeOnOpen: boolean;
  customTrackName?: string;
}

export const RINGTONE_STORAGE_KEY = 'divyajyoti_bell_ringtone_v1';
export const RINGTONE_CHANGED_EVENT = 'divyajyoti-bell-ringtone-changed';
export const CUSTOM_TONE_ID = 'custom_user_upload';
/** Own files bigger than this are not stored (phones keep app storage small). */
export const CUSTOM_RINGTONE_MAX_BYTES = 20 * 1024 * 1024;
const CUSTOM_AUDIO_KEY = 'settings_bell_custom_audio';

/** Shown under every built-in sound: who made it. */
export const RINGTONE_MADE_BY: TriText = {
  or: 'ଦିବ୍ୟଜ୍ୟୋତି ମୌଳିକ',
  hi: 'दिव्यज्योति ओरिजिनल',
  en: 'DivyaJyoti Original',
};

export const RINGTONE_CATEGORIES: readonly { id: RingtoneCategoryId; label: TriText }[] = [
  { id: 'all', label: { or: 'ସବୁ', hi: 'सभी', en: 'All' } },
  { id: 'bell', label: { or: 'ଘଣ୍ଟି', hi: 'घंटी', en: 'Bells' } },
  { id: 'tune', label: { or: 'ଧୁନ୍', hi: 'धुन', en: 'Tunes' } },
] as const;

const SACRED_BELL_ITEMS: readonly SacredRingtoneItem[] = [
  {
    id: 'temple_bell_432',
    category: 'bell',
    sourceType: 'synth_bell',
    synthFreqHz: 432,
    name: { or: 'ମନ୍ଦିରର ପିତ୍ତଳ ଘଣ୍ଟି', hi: 'मंदिर की पीतल घंटी', en: 'Brass temple bell' },
    moodTag: { or: 'ଗମ୍ଭୀର, ଲମ୍ବା ଗୁଞ୍ଜନ', hi: 'गहरी, लंबी गूँज', en: 'Deep, long ring' },
  },
  {
    id: 'temple_bell_528',
    category: 'bell',
    sourceType: 'synth_bell',
    synthFreqHz: 528,
    name: { or: 'ପୂଜାର ଛୋଟ ଘଣ୍ଟି', hi: 'पूजा की छोटी घंटी', en: 'Small puja bell' },
    moodTag: { or: 'ଟିକିଏ ଉଚ୍ଚ, ମିଠା ସ୍ୱର', hi: 'ऊँची, मीठी टन', en: 'Higher, sweet ring' },
  },
  {
    id: 'aarti_twin_bell',
    category: 'bell',
    sourceType: 'synth_bell',
    synthFreqHz: 432,
    synthTwinFreqHz: 639,
    name: { or: 'ଆଳତିର ଯୁଗଳ ଘଣ୍ଟି', hi: 'आरती की दो घंटियाँ', en: 'Aarti twin bells' },
    moodTag: { or: 'ଦୁଇଟି ଘଣ୍ଟି, ଗୋଟିଏ ପରେ ଗୋଟିଏ', hi: 'दो घंटियाँ, एक के बाद एक', en: 'Two bells, one after the other' },
  },
];

function tuneItem(def: OriginalTrackDef): SacredRingtoneItem {
  return { id: def.id, category: 'tune', sourceType: 'app_tune', tune: def, name: def.name, moodTag: def.moodTag };
}

/** 3 bells, the 6 short ringtone tunes, then the 6 longer DivyaJyoti Originals. */
export const SACRED_RINGTONE_CATALOG: readonly SacredRingtoneItem[] = [
  ...SACRED_BELL_ITEMS,
  ...RINGTONE_TUNE_DEFS.map(tuneItem),
  ...ORIGINAL_TRACK_DEFS.map(tuneItem),
];

const loopCache = new Map<string, number>();

/** Length of one round of a tune in whole seconds (bells: null). */
export function ringtoneLoopSeconds(item: SacredRingtoneItem): number | null {
  if (!item.tune) return null;
  let s = loopCache.get(item.id);
  if (s === undefined) {
    s = Math.round(buildOriginalScore(item.tune).loopSec);
    loopCache.set(item.id, s);
  }
  return s;
}

export const DEFAULT_BELL_SETTINGS: BellRingtoneSettings = {
  activeToneId: 'temple_bell_432',
  clipDurationSec: 30,
  startOffsetSec: 0,
  playQuickChimeOnOpen: true,
};

let memorySettings: BellRingtoneSettings = { ...DEFAULT_BELL_SETTINGS };

function emitSettingsChanged(): void {
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
    window.dispatchEvent(new CustomEvent(RINGTONE_CHANGED_EVENT));
  }
}

function sanitizeBellSettings(raw: Partial<BellRingtoneSettings>): BellRingtoneSettings {
  const clipDurationSec: RingtoneClipLength = RINGTONE_CLIP_LENGTHS.includes(raw.clipDurationSec as RingtoneClipLength)
    ? (raw.clipDurationSec as RingtoneClipLength)
    : DEFAULT_BELL_SETTINGS.clipDurationSec;
  const startOffsetSec =
    typeof raw.startOffsetSec === 'number' && Number.isFinite(raw.startOffsetSec)
      ? Math.max(0, Math.min(60, Math.round(raw.startOffsetSec)))
      : DEFAULT_BELL_SETTINGS.startOffsetSec;
  const customTrackName = typeof raw.customTrackName === 'string' && raw.customTrackName ? raw.customTrackName : undefined;
  const candidateId =
    typeof raw.activeToneId === 'string' && raw.activeToneId.length > 0 ? raw.activeToneId : DEFAULT_BELL_SETTINGS.activeToneId;
  // A tone that is no longer offered (e.g. a removed recording) falls back to the temple bell.
  const activeToneId =
    (candidateId === CUSTOM_TONE_ID && customTrackName) || SACRED_RINGTONE_CATALOG.some((t) => t.id === candidateId)
      ? candidateId
      : DEFAULT_BELL_SETTINGS.activeToneId;
  return {
    activeToneId,
    clipDurationSec,
    startOffsetSec,
    playQuickChimeOnOpen:
      typeof raw.playQuickChimeOnOpen === 'boolean' ? raw.playQuickChimeOnOpen : DEFAULT_BELL_SETTINGS.playQuickChimeOnOpen,
    customTrackName,
  };
}

export function getBellRingtoneSettings(): BellRingtoneSettings {
  if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') {
    return { ...memorySettings };
  }
  try {
    const raw = window.localStorage.getItem(RINGTONE_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_BELL_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<BellRingtoneSettings>;
    return sanitizeBellSettings(parsed);
  } catch {
    return { ...memorySettings };
  }
}

export function saveBellRingtoneSettings(partial: Partial<BellRingtoneSettings>): BellRingtoneSettings {
  const next = sanitizeBellSettings({
    ...getBellRingtoneSettings(),
    ...partial,
  });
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

export function getRingtoneById(toneId?: string): SacredRingtoneItem {
  if (toneId) {
    const found = SACRED_RINGTONE_CATALOG.find((item) => item.id === toneId);
    if (found) return found;
  }
  return SACRED_RINGTONE_CATALOG[0];
}

/** Tells the UI while a tune is being made on the phone (about a second, first time only). */
export const subscribeTunePreparing = subscribeOriginalMusicPreparing;

// ── The user's own audio file (kept on this phone only) ─────────────────────

export interface CustomRingtoneAudio {
  url: string;
  fileName: string;
  /** false when the phone would not store it: it then plays only until the app is closed. */
  persisted: boolean;
}

export async function loadCustomRingtoneAudio(): Promise<CustomRingtoneAudio | null> {
  const found = await getCustomAudio(CUSTOM_AUDIO_KEY);
  return found ? { url: found.url, fileName: found.fileName, persisted: true } : null;
}

export async function saveCustomRingtoneAudio(file: Blob, fileName: string): Promise<CustomRingtoneAudio> {
  try {
    const saved = await saveCustomAudio(CUSTOM_AUDIO_KEY, file, 0, 1, fileName);
    return { url: saved.url, fileName: saved.fileName, persisted: true };
  } catch {
    return { url: URL.createObjectURL(file), fileName, persisted: false };
  }
}

export async function removeCustomRingtoneAudio(): Promise<void> {
  await deleteCustomAudio(CUSTOM_AUDIO_KEY);
  const s = getBellRingtoneSettings();
  saveBellRingtoneSettings({
    customTrackName: undefined,
    activeToneId: s.activeToneId === CUSTOM_TONE_ID ? DEFAULT_BELL_SETTINGS.activeToneId : s.activeToneId,
  });
}

// ── Playback ────────────────────────────────────────────────────────────────

let synthLoopTimer: ReturnType<typeof setInterval> | null = null;
let synthTwinTimer: ReturnType<typeof setTimeout> | null = null;
let clipAutoStopTimer: ReturnType<typeof setTimeout> | null = null;

function clearRingtoneTimers(): void {
  if (synthLoopTimer) {
    clearInterval(synthLoopTimer);
    synthLoopTimer = null;
  }
  if (synthTwinTimer) {
    clearTimeout(synthTwinTimer);
    synthTwinTimer = null;
  }
  if (clipAutoStopTimer) {
    clearTimeout(clipAutoStopTimer);
    clipAutoStopTimer = null;
  }
}

export function stopRingtonePreview(): void {
  clearRingtoneTimers();
  stopLiveMusicPreview();
}

function triggerSingleSynthBell(item: SacredRingtoneItem): void {
  audioSynth.playTempleChime(item.synthFreqHz ?? 432);
  if (item.synthTwinFreqHz) {
    const twinFreq = item.synthTwinFreqHz;
    synthTwinTimer = setTimeout(() => {
      audioSynth.playTempleChime(twinFreq);
    }, 240);
  }
}

/**
 * One strike of the user's bell, played when they tap "Bell and ringtones" in
 * Settings (if they keep that switched on). A tune or own file is too long for
 * this, so then the temple bell rings.
 */
export function playQuickHeaderBellChime(): void {
  const settings = getBellRingtoneSettings();
  if (!settings.playQuickChimeOnOpen) return;
  try {
    const activeItem = getRingtoneById(settings.activeToneId);
    triggerSingleSynthBell(activeItem.sourceType === 'synth_bell' ? activeItem : SACRED_BELL_ITEMS[0]);
  } catch {
    /* no Web Audio here */
  }
}

/** Plays a sound for `clipDurationSec` seconds (default 30), then calls onEnded. Must start inside a tap. */
export function startRingtonePreview(
  toneId: string,
  options?: {
    customAudioUrl?: string;
    startOffsetSec?: number;
    clipDurationSec?: RingtoneClipLength;
    onEnded?: () => void;
  }
): boolean {
  stopRingtonePreview();
  const clipSec = options?.clipDurationSec ?? DEFAULT_BELL_SETTINGS.clipDurationSec;
  const armAutoStop = () => {
    clipAutoStopTimer = setTimeout(() => {
      stopRingtonePreview();
      options?.onEnded?.();
    }, clipSec * 1000);
  };

  try {
    if (toneId === CUSTOM_TONE_ID) {
      if (!options?.customAudioUrl) return false;
      const ok = startLiveMusicPreview('', options.customAudioUrl, options.startOffsetSec ?? 0);
      if (ok) armAutoStop();
      return ok;
    }

    const item = getRingtoneById(toneId);
    if (item.sourceType === 'synth_bell') {
      triggerSingleSynthBell(item);
      synthLoopTimer = setInterval(() => triggerSingleSynthBell(item), 2600);
      armAutoStop();
      return true;
    }
    if (item.tune) {
      const ok = startSynthTunePreview(item.tune, 0);
      if (ok) armAutoStop();
      return ok;
    }
  } catch {
    stopRingtonePreview();
  }
  return false;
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
