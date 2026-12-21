// Makes the app's videos as a real MP4 that WhatsApp takes whole: H.264 picture + AAC sound,
// steady 30 frames a second, header with the real length at the front of the file.
//
// Why not MediaRecorder: on phones it often gives VP9 or Opus inside the MP4 (or a WebM), split
// into pieces with no length in the header. Other apps play that, but WhatsApp sends ~1 second.
// Here every frame is drawn for an exact time and encoded by the phone's own video encoder
// (WebCodecs), so the clip does not depend on the screen keeping up, and it is often faster than
// real time. Returns null where the phone cannot do this; the caller then records the old way.
import { ArrayBufferTarget, Muxer } from 'mp4-muxer';

/**
 * For phones without WebCodecs (old recorder path): H.264 first, because a bare 'video/mp4'
 * lets the browser pick VP9 + Opus, which WhatsApp does not take whole.
 */
export const RECORDER_MIMES = [
  'video/mp4;codecs=avc1,mp4a.40.2',
  'video/mp4;codecs=avc1.42E01F,mp4a.40.2',
  'video/mp4;codecs=avc1,opus',
  'video/mp4;codecs=avc1',
  'video/mp4',
  'video/webm;codecs=vp9,opus',
  'video/webm;codecs=vp8,opus',
  'video/webm',
];

export type CanvasClipSpec = {
  width: number;
  height: number;
  durationSec: number;
  fps?: number;
  videoBitrate?: number;
  /** Draws the frame for time t (seconds). */
  draw: (ctx: CanvasRenderingContext2D, t: number) => void;
  /** Sound for the whole clip, already faded; null for a silent clip. */
  audio?: AudioBuffer | null;
  onProgress?: (pct: number) => void;
  isCancelled?: () => boolean;
};

type VideoChoice = { codec: string; config: VideoEncoderConfig };
type AudioChoice = { codec: 'aac' | 'opus'; config: AudioEncoderConfig };

// Constrained Baseline first: every phone and WhatsApp itself plays it. Level 4.0 covers 1080×1350.
const AVC_CODECS = ['avc1.42E028', 'avc1.42E01F', 'avc1.4D0028', 'avc1.640028'];

export function hasWebCodecs(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof (window as unknown as { VideoEncoder?: unknown }).VideoEncoder === 'function' &&
    typeof (window as unknown as { VideoFrame?: unknown }).VideoFrame === 'function'
  );
}

async function pickVideo(width: number, height: number, fps: number, bitrate: number): Promise<VideoChoice | null> {
  for (const codec of AVC_CODECS) {
    for (const hardwareAcceleration of ['prefer-hardware', 'no-preference'] as const) {
      const config: VideoEncoderConfig = {
        codec,
        width,
        height,
        bitrate,
        framerate: fps,
        hardwareAcceleration,
        avc: { format: 'avc' },
      };
      try {
        const res = await VideoEncoder.isConfigSupported(config);
        if (res.supported) return { codec, config: res.config ?? config };
      } catch {
        /* try the next one */
      }
    }
  }
  return null;
}

async function pickAudio(sampleRate: number, channels: number): Promise<AudioChoice | null> {
  if (typeof (window as unknown as { AudioEncoder?: unknown }).AudioEncoder !== 'function') return null;
  const tries: AudioChoice[] = [
    { codec: 'aac', config: { codec: 'mp4a.40.2', sampleRate, numberOfChannels: channels, bitrate: 128_000 } },
    { codec: 'opus', config: { codec: 'opus', sampleRate, numberOfChannels: channels, bitrate: 128_000 } },
  ];
  for (const t of tries) {
    try {
      const res = await AudioEncoder.isConfigSupported(t.config);
      if (res.supported) return t;
    } catch {
      /* next */
    }
  }
  return null;
}

/** What this phone can make: 'aac' is the WhatsApp-safe sound; null = no MP4 encoder here. */
export async function mp4EncoderSupport(width: number, height: number): Promise<{ video: string; audio: 'aac' | 'opus' | null } | null> {
  if (!hasWebCodecs()) return null;
  const v = await pickVideo(width, height, 30, 3_000_000);
  if (!v) return null;
  const a = await pickAudio(48_000, 2);
  return { video: v.codec, audio: a?.codec ?? null };
}

const nextTick = () => new Promise<void>((r) => setTimeout(r, 0));

/** The clip as an MP4 Blob, or null when this phone cannot encode it (or it was cancelled). */
export async function encodeCanvasToMp4(spec: CanvasClipSpec): Promise<Blob | null> {
  if (!hasWebCodecs() || typeof document === 'undefined') return null;
  const fps = spec.fps ?? 30;
  const { width, height } = spec;
  const video = await pickVideo(width, height, fps, spec.videoBitrate ?? 4_000_000);
  if (!video) return null;
  const sound = spec.audio && spec.audio.length > 0 ? spec.audio : null;
  const channels = sound ? Math.min(2, sound.numberOfChannels) : 2;
  const audio = sound ? await pickAudio(sound.sampleRate, channels) : null;
  // Sound that no encoder here can make: better a whole silent clip than a broken one.

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const muxer = new Muxer({
    target: new ArrayBufferTarget(),
    video: { codec: 'avc', width, height, frameRate: fps },
    audio: audio && sound ? { codec: audio.codec, numberOfChannels: channels, sampleRate: sound.sampleRate } : undefined,
    fastStart: 'in-memory',
    firstTimestampBehavior: 'offset',
  });

  let failed = false;
  const venc = new VideoEncoder({
    output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
    error: () => {
      failed = true;
    },
  });
  const aenc =
    audio && sound
      ? new AudioEncoder({
          output: (chunk, meta) => muxer.addAudioChunk(chunk, meta),
          error: () => {
            failed = true;
          },
        })
      : null;

  try {
    venc.configure(video.config);
    if (aenc && audio) aenc.configure(audio.config);

    // Sound first: it is quick, and the muxer wants both tracks from the start.
    if (aenc && sound) {
      const total = Math.min(sound.length, Math.round(spec.durationSec * sound.sampleRate));
      const block = 1024 * 8;
      const planes = Array.from({ length: channels }, (_, c) => sound.getChannelData(Math.min(c, sound.numberOfChannels - 1)));
      for (let start = 0; start < total; start += block) {
        if (failed || spec.isCancelled?.()) break;
        const n = Math.min(block, total - start);
        const data = new Float32Array(n * channels);
        for (let c = 0; c < channels; c++) data.set(planes[c].subarray(start, start + n), c * n);
        const ad = new AudioData({
          format: 'f32-planar',
          sampleRate: sound.sampleRate,
          numberOfFrames: n,
          numberOfChannels: channels,
          timestamp: Math.round((start / sound.sampleRate) * 1e6),
          data,
        });
        aenc.encode(ad);
        ad.close();
      }
    }

    const frames = Math.max(1, Math.round(spec.durationSec * fps));
    const frameUs = 1e6 / fps;
    const keyEvery = fps * 2;
    for (let i = 0; i < frames; i++) {
      if (failed || spec.isCancelled?.()) break;
      spec.draw(ctx, Math.min(spec.durationSec, i / fps));
      const frame = new VideoFrame(canvas, { timestamp: Math.round(i * frameUs), duration: Math.round(frameUs) });
      venc.encode(frame, { keyFrame: i % keyEvery === 0 });
      frame.close();
      // Keep the phone's encoder queue short (memory on low-end phones) and let the screen update.
      while (venc.encodeQueueSize > 3 && !failed) await nextTick();
      if (i % 3 === 0) {
        spec.onProgress?.(Math.min(98, Math.round(((i + 1) / frames) * 100)));
        await nextTick();
      }
    }
    if (failed || spec.isCancelled?.()) return null;
    await venc.flush();
    if (aenc) await aenc.flush();
    if (failed) return null;
    muxer.finalize();
    spec.onProgress?.(100);
    const buf = (muxer.target as ArrayBufferTarget).buffer;
    return buf.byteLength > 0 ? new Blob([buf], { type: 'video/mp4' }) : null;
  } catch {
    return null;
  } finally {
    try {
      if (venc.state !== 'closed') venc.close();
    } catch {
      /* ignore */
    }
    try {
      if (aenc && aenc.state !== 'closed') aenc.close();
    } catch {
      /* ignore */
    }
  }
}
