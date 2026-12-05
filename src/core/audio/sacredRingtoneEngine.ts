import { audioSynth } from './meditation_synthesizer';
import {
  ROYAL_MUSIC_TRACKS,
  startLiveMusicPreview,
  stopLiveMusicPreview,
  type RoyalMusicTrack,
} from '../social/royalMusicStudio';

export type RingtoneCategoryId =
  | 'all'
  | 'temple_mantra'
  | 'lofi_phone'
  | 'piano_peace'
  | 'festive';

export type RingtoneSourceType = 'synth_bell' | 'mantra_audio' | 'studio_mp3' | 'custom_upload';

export type RingtoneClipLength = 0 | 15 | 30;

export interface SacredRingtoneItem {
  id: string;
  category: Exclude<RingtoneCategoryId, 'all'>;
  sourceType: RingtoneSourceType;
  audioPath?: string;
  synthFreqHz?: number;
  synthTwinFreqHz?: number;
  durationLabel: string;
  copyrightBadge: {
    or: string;
    hi: string;
    en: string;
  };
  name: {
    or: string;
    hi: string;
    en: string;
  };
  moodTag: {
    or: string;
    hi: string;
    en: string;
  };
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

export const RINGTONE_CATEGORIES: readonly {
  id: RingtoneCategoryId;
  emoji: string;
  label: { or: string; hi: string; en: string };
}[] = [
  { id: 'all', emoji: '🔔', label: { or: 'ସବୁ ରିଙ୍ଗଟୋନ୍ (୩୩)', hi: 'सभी रिंगटोन (३३)', en: 'All Tones (33)' } },
  { id: 'temple_mantra', emoji: '🛕', label: { or: 'ମନ୍ଦିର ଓ ଭକ୍ତି', hi: 'मंदिर व भक्ति', en: 'Temple & Bhakti' } },
  { id: 'lofi_phone', emoji: '🎧', label: { or: 'ଲୋ-ଫାଇ ଓ ମଡର୍ଣ୍ଣ', hi: 'लो-फ़ाई व मॉडर्न', en: 'Lo-Fi & Modern' } },
  { id: 'piano_peace', emoji: '🎹', label: { or: 'ପିଆନୋ ଓ ଆଲାର୍ମ', hi: 'पियानो व अलार्म', en: 'Piano & Alarm' } },
  { id: 'festive', emoji: '✨', label: { or: 'ଉତ୍ସବ ଓ ବ୍ୟାଣ୍ଡ', hi: 'उत्सव व बीट्स', en: 'Festive & Beats' } },
] as const;

const SACRED_BELL_ITEMS: readonly SacredRingtoneItem[] = [
  {
    id: 'temple_bell_432',
    category: 'temple_mantra',
    sourceType: 'synth_bell',
    synthFreqHz: 432,
    durationLabel: '12s Chime',
    copyrightBadge: {
      or: 'ମୌଳିକ ୪୩୨Hz ଧ୍ୱନି • କପିରାଇଟ୍-ମୁକ୍ତ',
      hi: 'मूल ४३२Hz ध्वनि • कॉपीराइट-मुक्त',
      en: 'Original 432Hz Synth • Zero Claim',
    },
    name: {
      or: 'ମନ୍ଦିର ପିତ୍ତଳ ଘଣ୍ଟି (୪୩୨ Hz)',
      hi: 'मंदिर पीतल घंटी (४३२ Hz)',
      en: 'Brass Temple Bell (432Hz Sacred)',
    },
    moodTag: {
      or: 'ସକାଳ ଆଳତି ଓ ଫୋନ୍ ଆଲର୍ଟ',
      hi: 'प्रातः आरती व फ़ोन कॉल रिंगटोन',
      en: 'Crystal Call Chime • No Copyright',
    },
  },
  {
    id: 'temple_bell_528',
    category: 'temple_mantra',
    sourceType: 'synth_bell',
    synthFreqHz: 528,
    durationLabel: '12s Chime',
    copyrightBadge: {
      or: 'ମୌଳିକ ୫୨୮Hz ଧ୍ୱନି • କପିରାଇଟ୍-ମୁକ୍ତ',
      hi: 'मूल ५२८Hz ध्वनि • कॉपीराइट-मुक्त',
      en: 'Original 528Hz Synth • Zero Claim',
    },
    name: {
      or: 'ଶାନ୍ତି ହିଲିଂ ବେଲ୍ (୫୨୮ Hz)',
      hi: 'शांति हीलिंग बेल (५२८ Hz)',
      en: 'Solfeggio Peace Bell (528Hz)',
    },
    moodTag: {
      or: 'ମଧୁର ମେସେଜ୍ ଓ ଆଲାର୍ମ ଧ୍ୱନି',
      hi: 'मधुर अलार्म व शांत रिंगटोन',
      en: 'Golden Harmonic • Morning Alarm',
    },
  },
  {
    id: 'aarti_twin_bell',
    category: 'temple_mantra',
    sourceType: 'synth_bell',
    synthFreqHz: 432,
    synthTwinFreqHz: 639,
    durationLabel: '12s Chime',
    copyrightBadge: {
      or: 'ମୌଳିକ ଯୁଗଳ ଘଣ୍ଟି • କପିରାଇଟ୍-ମୁକ୍ତ',
      hi: 'मूल युगल घंटी • कॉपीराइट-मुक्त',
      en: 'Original Twin Chime • Zero Claim',
    },
    name: {
      or: 'ମଙ୍ଗଳ ଆଳତି ଯୁଗଳ ଘଣ୍ଟି',
      hi: 'मंगल आरती युगल घंटी',
      en: 'Mangal Aarti Twin Bell',
    },
    moodTag: {
      or: 'ଦୁଇ ସ୍ତରୀୟ ମନ୍ଦିର ଝଙ୍କାର',
      hi: 'दोहरी दिव्य मंदिर झंकार',
      en: 'Dual 432Hz + 639Hz Call Ringtone',
    },
  },
  {
    id: 'om_sacred_wav',
    category: 'temple_mantra',
    sourceType: 'mantra_audio',
    audioPath: './audio/mantras/om.wav',
    durationLabel: 'Studio WAV',
    copyrightBadge: {
      or: 'CC0 ପବ୍ଲିକ୍ ଡୋମେନ୍ • କପିରାଇଟ୍-ମୁକ୍ତ',
      hi: 'CC0 पब्लिक डोमेन • कॉपीराइट-मुक्त',
      en: 'CC0 Public Domain • Zero Claim',
    },
    name: {
      or: 'ପ୍ରଣବ ଓଁକାର ନାଦ (Om Chime)',
      hi: 'प्रणव ओंकार नाद (Om Chime)',
      en: 'Pranava Om Resonance',
    },
    moodTag: {
      or: 'ଗଭୀର ବୈଦିକ ଧ୍ୱନି',
      hi: 'गहन वैदिक नाद रिंगटोन',
      en: 'Deep Sacred Vedic Vibration',
    },
  },
];

const EXCLUDED_STUDIO_RINGTONE_IDS = new Set<string>(['wed_canon_piano']);

function mapStudioTrackToRingtone(track: RoyalMusicTrack): SacredRingtoneItem {
  const mappedCategory: Exclude<RingtoneCategoryId, 'all'> =
    track.category === 'bhakti'
      ? 'temple_mantra'
      : track.category === 'romantic'
      ? 'lofi_phone'
      : track.category === 'peace'
      ? 'piano_peace'
      : 'festive';

  return {
    id: track.id,
    category: mappedCategory,
    sourceType: 'studio_mp3',
    audioPath: track.audioPath,
    durationLabel: 'HQ MP3',
    copyrightBadge: {
      or: 'CC0 1.0 • ୧୦୦% କପିରାଇଟ୍-ମୁକ୍ତ',
      hi: 'CC0 1.0 • 100% कॉपीराइट-मुक्त',
      en: 'CC0 1.0 • Zero Copyright Claim',
    },
    name: track.name,
    moodTag: track.moodTag,
  };
}

export const SACRED_RINGTONE_CATALOG: readonly SacredRingtoneItem[] = [
  ...SACRED_BELL_ITEMS,
  ...ROYAL_MUSIC_TRACKS.filter((t) => !EXCLUDED_STUDIO_RINGTONE_IDS.has(t.id)).map(
    mapStudioTrackToRingtone
  ),
];

export const DEFAULT_BELL_SETTINGS: BellRingtoneSettings = {
  activeToneId: 'temple_bell_432',
  clipDurationSec: 30,
  startOffsetSec: 0,
  playQuickChimeOnOpen: true,
};

const CUSTOM_TONE_ID = 'custom_user_upload';
let memorySettings: BellRingtoneSettings = { ...DEFAULT_BELL_SETTINGS };

function emitSettingsChanged(): void {
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
    window.dispatchEvent(new CustomEvent(RINGTONE_CHANGED_EVENT));
  }
}

function sanitizeBellSettings(raw: Partial<BellRingtoneSettings>): BellRingtoneSettings {
  const clipDurationSec: RingtoneClipLength =
    raw.clipDurationSec === 15 || raw.clipDurationSec === 30 || raw.clipDurationSec === 0
      ? raw.clipDurationSec
      : DEFAULT_BELL_SETTINGS.clipDurationSec;
  const startOffsetSec =
    typeof raw.startOffsetSec === 'number' && Number.isFinite(raw.startOffsetSec)
      ? Math.max(0, Math.min(60, Math.round(raw.startOffsetSec)))
      : DEFAULT_BELL_SETTINGS.startOffsetSec;
  const candidateId =
    typeof raw.activeToneId === 'string' && raw.activeToneId.length > 0
      ? raw.activeToneId
      : DEFAULT_BELL_SETTINGS.activeToneId;
  const activeToneId =
    candidateId === CUSTOM_TONE_ID || SACRED_RINGTONE_CATALOG.some((t) => t.id === candidateId)
      ? candidateId
      : DEFAULT_BELL_SETTINGS.activeToneId;
  return {
    activeToneId,
    clipDurationSec,
    startOffsetSec,
    playQuickChimeOnOpen:
      typeof raw.playQuickChimeOnOpen === 'boolean'
        ? raw.playQuickChimeOnOpen
        : DEFAULT_BELL_SETTINGS.playQuickChimeOnOpen,
    customTrackName: typeof raw.customTrackName === 'string' ? raw.customTrackName : undefined,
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
  const freq = item.synthFreqHz ?? 432;
  audioSynth.playTempleChime(freq);
  if (item.synthTwinFreqHz) {
    const twinFreq = item.synthTwinFreqHz;
    synthTwinTimer = setTimeout(() => {
      audioSynth.playTempleChime(twinFreq);
    }, 240);
  }
}

/**
 * Tactile temple chime played when the header Bell button is tapped
 * (honors the user's selected temple chime frequency and mute preference).
 */
export function playQuickHeaderBellChime(): void {
  const settings = getBellRingtoneSettings();
  if (!settings.playQuickChimeOnOpen) return;
  const activeItem = getRingtoneById(settings.activeToneId);
  if (activeItem.sourceType === 'synth_bell') {
    triggerSingleSynthBell(activeItem);
  } else {
    audioSynth.playTempleChime(432);
  }
}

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
  const startOffsetSec = options?.startOffsetSec ?? 0;
  const clipDurationSec = options?.clipDurationSec ?? 0;

  if (toneId === CUSTOM_TONE_ID && options?.customAudioUrl) {
    const ok = startLiveMusicPreview('', options.customAudioUrl, startOffsetSec);
    if (ok && clipDurationSec > 0) {
      clipAutoStopTimer = setTimeout(() => {
        stopRingtonePreview();
        options?.onEnded?.();
      }, clipDurationSec * 1000);
    }
    return ok;
  }

  const item = getRingtoneById(toneId);
  if (item.sourceType === 'synth_bell') {
    triggerSingleSynthBell(item);
    synthLoopTimer = setInterval(() => {
      triggerSingleSynthBell(item);
    }, 2600);
    const maxSec = clipDurationSec > 0 ? clipDurationSec : 12;
    clipAutoStopTimer = setTimeout(() => {
      stopRingtonePreview();
      options?.onEnded?.();
    }, maxSec * 1000);
    return true;
  }

  if (item.audioPath) {
    const ok = startLiveMusicPreview(item.id, item.audioPath, startOffsetSec);
    if (ok && clipDurationSec > 0) {
      clipAutoStopTimer = setTimeout(() => {
        stopRingtonePreview();
        options?.onEnded?.();
      }, clipDurationSec * 1000);
    }
    return ok;
  }

  return false;
}

/**
 * Encodes an AudioBuffer into a standard 16-bit PCM Stereo/Mono RIFF WAVE Blob
 * so trimmed clips and synthesized temple bells save as real phone ringtones (.wav).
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

function getOfflineAudioContextCtor():
  | (new (numberOfChannels: number, length: number, sampleRate: number) => OfflineAudioContext)
  | undefined {
  if (typeof window === 'undefined') return undefined;
  return (
    window.OfflineAudioContext ||
    (window as unknown as { webkitOfflineAudioContext?: typeof OfflineAudioContext })
      .webkitOfflineAudioContext
  );
}

function getAudioContextCtor(): (new () => AudioContext) | undefined {
  if (typeof window === 'undefined') return undefined;
  return (
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  );
}

function scheduleTempleChimeStrike(
  ctx: OfflineAudioContext,
  startTime: number,
  baseFreq: number
): void {
  const harmonics = [
    { mult: 1.0, peak: 0.42, decay: 2.2 },
    { mult: 2.01, peak: 0.22, decay: 1.45 },
    { mult: 2.98, peak: 0.14, decay: 0.95 },
    { mult: 0.5, peak: 0.12, decay: 2.0 },
  ];
  for (const h of harmonics) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseFreq * h.mult, startTime);
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.exponentialRampToValueAtTime(h.peak, startTime + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + h.decay);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + h.decay + 0.05);
  }
}

async function synthesizeTempleBellRingtoneWav(item: SacredRingtoneItem): Promise<Blob | null> {
  const OfflineCtx = getOfflineAudioContextCtor();
  if (!OfflineCtx) return null;
  const sampleRate = 44100;
  const durationSec = 12;
  const offline = new OfflineCtx(2, sampleRate * durationSec, sampleRate);
  const strikeTimes = [0.08, 3.05, 6.05, 9.05];
  const baseFreq = item.synthFreqHz ?? 432;
  for (const t of strikeTimes) {
    scheduleTempleChimeStrike(offline, t, baseFreq);
    if (item.synthTwinFreqHz) {
      scheduleTempleChimeStrike(offline, t + 0.26, item.synthTwinFreqHz);
    }
  }
  const rendered = await offline.startRendering();
  return encodeAudioBufferToWavBlob(rendered);
}

export async function exportRingtoneBlob(
  toneId: string,
  options?: {
    clipDurationSec?: RingtoneClipLength;
    startOffsetSec?: number;
    customAudioUrl?: string;
    customFileName?: string;
  }
): Promise<{ blob: Blob; fileName: string; mimeType: string }> {
  const clipSec = options?.clipDurationSec ?? 0;
  const startOffset = Math.max(0, options?.startOffsetSec ?? 0);

  if (toneId === CUSTOM_TONE_ID && options?.customAudioUrl) {
    const cleanBase = (options.customFileName || 'DivyaJyoti_Custom_Ringtone')
      .replace(/\.[^/.]+$/, '')
      .replace(/[^a-zA-Z0-9_-]+/g, '_');
    const resp = await fetch(options.customAudioUrl);
    if (!resp.ok) throw new Error('Unable to read custom audio file');
    const sourceBlob = await resp.blob();

    if (clipSec > 0) {
      const sliced = await sliceAudioBlobToWav(sourceBlob, clipSec, startOffset);
      if (sliced) {
        return {
          blob: sliced,
          fileName: `${cleanBase}_${clipSec}s_Ringtone.wav`,
          mimeType: 'audio/wav',
        };
      }
    }
    return {
      blob: sourceBlob,
      fileName: `${cleanBase}_Ringtone.mp3`,
      mimeType: sourceBlob.type || 'audio/mpeg',
    };
  }

  const item = getRingtoneById(toneId);
  if (item.sourceType === 'synth_bell') {
    const wav = await synthesizeTempleBellRingtoneWav(item);
    if (!wav) throw new Error('Offline audio synthesizer unavailable');
    return {
      blob: wav,
      fileName: `DivyaJyoti_${item.id}_Ringtone.wav`,
      mimeType: 'audio/wav',
    };
  }

  if (!item.audioPath || typeof fetch === 'undefined') {
    throw new Error('Ringtone audio path unavailable');
  }
  const resp = await fetch(item.audioPath);
  if (!resp.ok) throw new Error('Unable to load bundled ringtone audio');
  const sourceBlob = await resp.blob();
  const isWavSource = item.audioPath.toLowerCase().endsWith('.wav');

  if (clipSec > 0) {
    const sliced = await sliceAudioBlobToWav(sourceBlob, clipSec, startOffset);
    if (sliced) {
      return {
        blob: sliced,
        fileName: `DivyaJyoti_${item.id}_${clipSec}s_Ringtone.wav`,
        mimeType: 'audio/wav',
      };
    }
  }

  return {
    blob: sourceBlob,
    fileName: `DivyaJyoti_${item.id}_Ringtone.${isWavSource ? 'wav' : 'mp3'}`,
    mimeType: isWavSource ? 'audio/wav' : 'audio/mpeg',
  };
}

async function sliceAudioBlobToWav(
  sourceBlob: Blob,
  clipDurationSec: number,
  startOffsetSec: number
): Promise<Blob | null> {
  const AudioCtx = getAudioContextCtor();
  const OfflineCtx = getOfflineAudioContextCtor();
  if (!AudioCtx || !OfflineCtx) return null;

  let decodeCtx: AudioContext | null = null;
  try {
    const rawArr = await sourceBlob.arrayBuffer();
    decodeCtx = new AudioCtx();
    const decoded = await decodeCtx.decodeAudioData(rawArr.slice(0));
    const sampleRate = decoded.sampleRate || 44100;
    const channels = Math.min(2, Math.max(1, decoded.numberOfChannels));
    const offline = new OfflineCtx(channels, Math.floor(sampleRate * clipDurationSec), sampleRate);

    const src = offline.createBufferSource();
    src.buffer = decoded;
    src.loop = true;

    const safeStart =
      decoded.duration > 2 ? Math.min(startOffsetSec, Math.max(0, decoded.duration - 2)) : 0;

    const gain = offline.createGain();
    gain.gain.setValueAtTime(0.001, 0);
    gain.gain.linearRampToValueAtTime(0.95, Math.min(0.25, clipDurationSec * 0.1));
    gain.gain.setValueAtTime(0.95, Math.max(0.3, clipDurationSec - 0.65));
    gain.gain.linearRampToValueAtTime(0.001, clipDurationSec);

    src.connect(gain);
    gain.connect(offline.destination);
    src.start(0, safeStart);
    src.stop(clipDurationSec);

    const rendered = await offline.startRendering();
    return encodeAudioBufferToWavBlob(rendered);
  } catch {
    return null;
  } finally {
    if (decodeCtx) {
      try {
        await decodeCtx.close();
      } catch {
        /* ignore */
      }
    }
  }
}
