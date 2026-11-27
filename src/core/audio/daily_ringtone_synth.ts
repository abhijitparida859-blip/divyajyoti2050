/**
 * Modern Melodic Vedic & Chill Web Audio Ringtone Synthesizer (10 Distinct Studio-Tuned Ringtones)
 * Zero external audio assets needed — works 100% offline & in all modern browsers with graceful SSR guard.
 */

export type RingtoneId =
  | 'suryodaya_chimes'
  | 'shankha_temple'
  | 'bansuri_breeze'
  | 'aurora_harp'
  | 'lotus_piano'
  | 'velvet_kalimba'
  | 'om_resonance'
  | 'starlight_lofi'
  | 'nirmal_jalatarang'
  | 'jagannath_mangala';

export interface RingtoneMeta {
  id: RingtoneId;
  durationSec: number;
  title: { en: string; hi: string; or: string };
  mood: { en: string; hi: string; or: string };
}

export const RINGTONE_CATALOG: RingtoneMeta[] = [
  {
    id: 'suryodaya_chimes',
    durationSec: 2.6,
    title: {
      en: '1. Suryodaya Crystal Chimes',
      hi: '१. सूर्योदय क्रिस्टल चाइम्स',
      or: '୧. ସୂର୍ଯ୍ୟୋଦୟ କ୍ରିଷ୍ଟାଲ୍ ଘଣ୍ଟି',
    },
    mood: { en: 'Bright Sunrise', hi: 'मधुर प्रभात', or: 'ଶୁଭ ପ୍ରଭାତ' },
  },
  {
    id: 'shankha_temple',
    durationSec: 2.9,
    title: {
      en: '2. Shankha & Temple Bell',
      hi: '२. शंख व दिव्य मंदिर घंटी',
      or: '୨. ଶଙ୍ଖ ଓ ମନ୍ଦିର ଘଣ୍ଟା',
    },
    mood: { en: 'Sacred Temple', hi: 'पावन मंदिर', or: 'ଶ୍ରୀମନ୍ଦିର ଭକ୍ତି' },
  },
  {
    id: 'bansuri_breeze',
    durationSec: 2.8,
    title: {
      en: '3. Bansuri Raga Bhupali',
      hi: '३. बांसुरी राग भूपाली',
      or: '୩. ବଂଶୀ ରାଗ ଭୂପାଳୀ',
    },
    mood: { en: 'Peaceful Flute', hi: 'सुकून बंसी', or: 'ମଧୁର ବଂଶୀ' },
  },
  {
    id: 'aurora_harp',
    durationSec: 2.7,
    title: {
      en: '4. Cosmic Aurora Harp',
      hi: '४. कॉस्मिक ऑरोरा हार्प',
      or: '୪. ଦିବ୍ୟ ନକ୍ଷତ୍ର ବୀଣା',
    },
    mood: { en: 'Modern Celesta', hi: 'आधुनिक मधुर', or: 'ଆଧୁନିକ ସ୍ୱର' },
  },
  {
    id: 'lotus_piano',
    durationSec: 2.8,
    title: {
      en: '5. Lotus Dewdrop Piano',
      hi: '५. कमल ओस पियानो',
      or: '୫. ପଦ୍ମ କାକର ପିଆନୋ',
    },
    mood: { en: 'Warm Ambient', hi: 'सौम्य पियानो', or: 'ଶାନ୍ତ ପିଆନୋ' },
  },
  {
    id: 'velvet_kalimba',
    durationSec: 2.5,
    title: {
      en: '6. Velvet Zen Kalimba',
      hi: '६. वेलवेट ज़ेन कलिम्बा',
      or: '୬. ଧ୍ୟାନ କାଳିମ୍ବା ସ୍ୱର',
    },
    mood: { en: 'Soothing Pluck', hi: 'सुरीली झंकार', or: 'ସୁମଧୁର ଝଙ୍କାର' },
  },
  {
    id: 'om_resonance',
    durationSec: 3.1,
    title: {
      en: '7. Vedic 432Hz Om Chime',
      hi: '७. वैदिक ४३२Hz ॐ नाद',
      or: '୭. ବୈଦିକ ୪୩୨Hz ଓଁ ନାଦ',
    },
    mood: { en: 'Meditative 432Hz', hi: 'ध्यान नाद', or: 'ଧ୍ୟାତ୍ମିକ ୪୩୨Hz' },
  },
  {
    id: 'starlight_lofi',
    durationSec: 2.7,
    title: {
      en: '8. Starlight Modern Lo-Fi',
      hi: '८. स्टारलाइट मॉडर्न लो-फाई',
      or: '୮. ତାରକା ମଡର୍ଣ୍ଣ ଲୋ-ଫାଇ',
    },
    mood: { en: 'Trendy Modern', hi: 'मॉडर्न ट्रेंडी', or: 'ମଡର୍ଣ୍ଣ ଧୁନ୍' },
  },
  {
    id: 'nirmal_jalatarang',
    durationSec: 2.6,
    title: {
      en: '9. Nirmal Jalatarang',
      hi: '९. निर्मल जलतरंग',
      or: '୯. ନିର୍ମଳ ଜଳତରଙ୍ଗ',
    },
    mood: { en: 'Sparkling Drops', hi: 'जल तरंग', or: 'ଜଳ ତରଙ୍ଗ' },
  },
  {
    id: 'jagannath_mangala',
    durationSec: 3.0,
    title: {
      en: '10. Mangala Shubha Arati',
      hi: '१०. मंगल शुभ आरती नाद',
      or: '୧୦. ମଙ୍ଗଳ ଆଳତି ଶୁଭନାଦ',
    },
    mood: { en: 'Festive Uplift', hi: 'मांगलिक आरती', or: 'ଶୁଭ ମଙ୍ଗଳ' },
  },
];

let activeCtx: AudioContext | null = null;
let activeNodes: AudioNode[] = [];
let activeCustomAudio: HTMLAudioElement | null = null;
let stopTimer: ReturnType<typeof setTimeout> | null = null;

function getAudioContextCtor(): (new () => AudioContext) | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext };
  return w.AudioContext || w.webkitAudioContext || null;
}

export function stopRingtone(): void {
  if (stopTimer) {
    clearTimeout(stopTimer);
    stopTimer = null;
  }
  if (activeCustomAudio) {
    try {
      activeCustomAudio.pause();
      activeCustomAudio.currentTime = 0;
    } catch { /* ignore */ }
    activeCustomAudio = null;
  }
  for (const node of activeNodes) {
    try {
      if ('stop' in node && typeof (node as OscillatorNode).stop === 'function') {
        (node as OscillatorNode).stop();
      }
      node.disconnect();
    } catch { /* ignore */ }
  }
  activeNodes = [];
}

interface ToneStep {
  at: number;
  freq: number;
  dur: number;
  type?: OscillatorType;
  gain?: number;
  harmonicRatio?: number;
  harmonicGain?: number;
  slideToFreq?: number;
}

const RINGTONE_SCORES: Record<RingtoneId, ToneStep[]> = {
  // Pentatonic bright sunrise shimmer (C5-E5-G5-A5-C6)
  suryodaya_chimes: [
    { at: 0.00, freq: 523.25, dur: 0.7, type: 'sine', gain: 0.22, harmonicRatio: 2, harmonicGain: 0.08 },
    { at: 0.22, freq: 659.25, dur: 0.7, type: 'sine', gain: 0.22, harmonicRatio: 2, harmonicGain: 0.08 },
    { at: 0.44, freq: 783.99, dur: 0.8, type: 'sine', gain: 0.24, harmonicRatio: 2, harmonicGain: 0.08 },
    { at: 0.68, freq: 880.00, dur: 0.9, type: 'sine', gain: 0.22, harmonicRatio: 2, harmonicGain: 0.07 },
    { at: 0.94, freq: 1046.50, dur: 1.4, type: 'sine', gain: 0.26, harmonicRatio: 2, harmonicGain: 0.09 },
    { at: 1.45, freq: 783.99, dur: 0.8, type: 'triangle', gain: 0.14 },
    { at: 1.72, freq: 1046.50, dur: 1.0, type: 'sine', gain: 0.20 },
  ],
  // Temple bronze bell partials + calm drone
  shankha_temple: [
    { at: 0.00, freq: 216.0, dur: 2.2, type: 'sine', gain: 0.16, slideToFreq: 218.0 },
    { at: 0.08, freq: 432.0, dur: 2.4, type: 'sine', gain: 0.28, harmonicRatio: 2.756, harmonicGain: 0.11 },
    { at: 0.65, freq: 648.0, dur: 1.8, type: 'sine', gain: 0.18, harmonicRatio: 2, harmonicGain: 0.06 },
    { at: 1.25, freq: 432.0, dur: 1.8, type: 'sine', gain: 0.25, harmonicRatio: 2.756, harmonicGain: 0.09 },
  ],
  // Bansuri Raga Bhupali gentle glide (Sa Re Ga Pa Dha Sa)
  bansuri_breeze: [
    { at: 0.00, freq: 523.25, dur: 0.55, type: 'triangle', gain: 0.20, slideToFreq: 587.33 },
    { at: 0.45, freq: 659.25, dur: 0.60, type: 'triangle', gain: 0.22, harmonicRatio: 2, harmonicGain: 0.04 },
    { at: 0.92, freq: 783.99, dur: 0.70, type: 'triangle', gain: 0.24, slideToFreq: 880.00 },
    { at: 1.45, freq: 659.25, dur: 0.55, type: 'triangle', gain: 0.20 },
    { at: 1.85, freq: 523.25, dur: 1.00, type: 'sine', gain: 0.24 },
  ],
  // Ethereal fast cosmic harp arpeggio
  aurora_harp: [
    { at: 0.00, freq: 392.00, dur: 1.2, type: 'sine', gain: 0.18, harmonicRatio: 2, harmonicGain: 0.05 },
    { at: 0.14, freq: 493.88, dur: 1.2, type: 'sine', gain: 0.18, harmonicRatio: 2, harmonicGain: 0.05 },
    { at: 0.28, freq: 587.33, dur: 1.3, type: 'sine', gain: 0.20 },
    { at: 0.42, freq: 783.99, dur: 1.4, type: 'sine', gain: 0.21 },
    { at: 0.56, freq: 987.77, dur: 1.5, type: 'sine', gain: 0.21 },
    { at: 0.70, freq: 1174.66, dur: 1.8, type: 'sine', gain: 0.22 },
    { at: 1.25, freq: 783.99, dur: 1.3, type: 'triangle', gain: 0.14 },
  ],
  // Warm Lotus Dewdrop Electric Piano chords (FM7 -> GM6 -> Cmaj9)
  lotus_piano: [
    { at: 0.00, freq: 349.23, dur: 0.95, type: 'triangle', gain: 0.16 },
    { at: 0.04, freq: 440.00, dur: 0.95, type: 'sine', gain: 0.14 },
    { at: 0.08, freq: 523.25, dur: 0.95, type: 'sine', gain: 0.14 },
    { at: 0.12, freq: 659.25, dur: 0.95, type: 'sine', gain: 0.14 },
    { at: 0.90, freq: 392.00, dur: 0.95, type: 'triangle', gain: 0.16 },
    { at: 0.94, freq: 493.88, dur: 0.95, type: 'sine', gain: 0.14 },
    { at: 0.98, freq: 587.33, dur: 0.95, type: 'sine', gain: 0.14 },
    { at: 1.02, freq: 783.99, dur: 1.10, type: 'sine', gain: 0.15 },
    { at: 1.75, freq: 523.25, dur: 1.10, type: 'sine', gain: 0.20, harmonicRatio: 1.5, harmonicGain: 0.09 },
  ],
  // Soothing wooden kalimba pluck sequence
  velvet_kalimba: [
    { at: 0.00, freq: 587.33, dur: 0.45, type: 'triangle', gain: 0.24 },
    { at: 0.20, freq: 739.99, dur: 0.45, type: 'triangle', gain: 0.22 },
    { at: 0.40, freq: 880.00, dur: 0.50, type: 'triangle', gain: 0.24 },
    { at: 0.65, freq: 739.99, dur: 0.45, type: 'triangle', gain: 0.20 },
    { at: 0.85, freq: 1174.66, dur: 0.85, type: 'sine', gain: 0.25 },
    { at: 1.35, freq: 880.00, dur: 0.55, type: 'triangle', gain: 0.20 },
    { at: 1.60, freq: 587.33, dur: 0.85, type: 'sine', gain: 0.22 },
  ],
  // Deep meditative 432Hz Om drone + overtones
  om_resonance: [
    { at: 0.00, freq: 136.1, dur: 3.0, type: 'sine', gain: 0.22, harmonicRatio: 2, harmonicGain: 0.10 },
    { at: 0.25, freq: 272.2, dur: 2.7, type: 'sine', gain: 0.15 },
    { at: 0.60, freq: 432.0, dur: 2.2, type: 'sine', gain: 0.22, harmonicRatio: 1.5, harmonicGain: 0.08 },
    { at: 1.40, freq: 544.4, dur: 1.6, type: 'sine', gain: 0.16 },
  ],
  // Trendy lo-fi dreamy synths
  starlight_lofi: [
    { at: 0.00, freq: 440.00, dur: 0.70, type: 'triangle', gain: 0.18 },
    { at: 0.06, freq: 523.25, dur: 0.70, type: 'sine', gain: 0.15 },
    { at: 0.12, freq: 659.25, dur: 0.70, type: 'sine', gain: 0.15 },
    { at: 0.68, freq: 783.99, dur: 0.55, type: 'sine', gain: 0.19, slideToFreq: 760.0 },
    { at: 1.15, freq: 587.33, dur: 0.90, type: 'triangle', gain: 0.18 },
    { at: 1.21, freq: 698.46, dur: 0.90, type: 'sine', gain: 0.16 },
    { at: 1.27, freq: 880.00, dur: 1.10, type: 'sine', gain: 0.18 },
  ],
  // Sparkling Jalatarang water-cup cascade
  nirmal_jalatarang: [
    { at: 0.00, freq: 783.99, dur: 0.48, type: 'sine', gain: 0.22, harmonicRatio: 2.4, harmonicGain: 0.05 },
    { at: 0.18, freq: 880.00, dur: 0.48, type: 'sine', gain: 0.22 },
    { at: 0.36, freq: 1046.50, dur: 0.50, type: 'sine', gain: 0.24 },
    { at: 0.56, freq: 1174.66, dur: 0.52, type: 'sine', gain: 0.24 },
    { at: 0.78, freq: 1318.51, dur: 0.75, type: 'sine', gain: 0.24 },
    { at: 1.25, freq: 1046.50, dur: 0.55, type: 'sine', gain: 0.20 },
    { at: 1.52, freq: 1567.98, dur: 0.95, type: 'sine', gain: 0.22 },
  ],
  // Auspicious joyful Mangala chime fanfare
  jagannath_mangala: [
    { at: 0.00, freq: 523.25, dur: 0.45, type: 'triangle', gain: 0.22, harmonicRatio: 2, harmonicGain: 0.09 },
    { at: 0.20, freq: 523.25, dur: 0.45, type: 'triangle', gain: 0.20 },
    { at: 0.42, freq: 659.25, dur: 0.55, type: 'sine', gain: 0.24, harmonicRatio: 2, harmonicGain: 0.09 },
    { at: 0.72, freq: 783.99, dur: 0.75, type: 'sine', gain: 0.26, harmonicRatio: 2, harmonicGain: 0.10 },
    { at: 1.15, freq: 1046.50, dur: 1.45, type: 'sine', gain: 0.28, harmonicRatio: 1.5, harmonicGain: 0.12 },
    { at: 1.18, freq: 523.25, dur: 1.45, type: 'triangle', gain: 0.14 },
  ],
};

export async function playRingtone(id: RingtoneId | 'custom', customAudioDataUrl?: string): Promise<void> {
  stopRingtone();
  if (typeof window === 'undefined') return;

  if (id === 'custom' && customAudioDataUrl && typeof Audio !== 'undefined') {
    try {
      const audio = new Audio(customAudioDataUrl);
      audio.volume = 0.82;
      activeCustomAudio = audio;
      await audio.play();
      return;
    } catch {
      // Fall back to gentle crystal chime if browser refuses custom URL
    }
  }

  const Ctor = getAudioContextCtor();
  if (!Ctor) return;

  try {
    if (!activeCtx || activeCtx.state === 'closed') {
      activeCtx = new Ctor();
    }
    if (activeCtx.state === 'suspended') {
      await activeCtx.resume();
    }
  } catch {
    return;
  }

  const ctx = activeCtx;
  const now = ctx.currentTime + 0.03;
  const score = RINGTONE_SCORES[(id === 'custom' ? 'suryodaya_chimes' : id)] || RINGTONE_SCORES.suryodaya_chimes;

  let maxEnd = 0;
  for (const step of score) {
    const start = now + step.at;
    const end = start + step.dur;
    if (end - now > maxEnd) maxEnd = end - now;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = step.type || 'sine';
    osc.frequency.setValueAtTime(step.freq, start);
    if (step.slideToFreq) {
      osc.frequency.exponentialRampToValueAtTime(step.slideToFreq, end);
    }

    const peak = step.gain ?? 0.2;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(peak, start + 0.025);
    gain.gain.exponentialRampToValueAtTime(peak * 0.45, start + step.dur * 0.45);
    gain.gain.exponentialRampToValueAtTime(0.0001, end);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(end + 0.02);
    activeNodes.push(osc, gain);

    if (step.harmonicRatio && step.harmonicGain) {
      const hOsc = ctx.createOscillator();
      const hGain = ctx.createGain();
      hOsc.type = 'sine';
      hOsc.frequency.setValueAtTime(step.freq * step.harmonicRatio, start);
      hGain.gain.setValueAtTime(0.0001, start);
      hGain.gain.exponentialRampToValueAtTime(step.harmonicGain, start + 0.02);
      hGain.gain.exponentialRampToValueAtTime(0.0001, end);
      hOsc.connect(hGain);
      hGain.connect(ctx.destination);
      hOsc.start(start);
      hOsc.stop(end + 0.02);
      activeNodes.push(hOsc, hGain);
    }
  }

  stopTimer = setTimeout(() => {
    activeNodes = [];
    stopTimer = null;
  }, Math.ceil((maxEnd + 0.15) * 1000));
}
