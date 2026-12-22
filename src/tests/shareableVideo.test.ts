// WhatsApp sent only ~1 s of the app's videos: MediaRecorder writes a fragmented MP4 (or a WebM)
// whose header says the clip has no length. These tests check the fix on real recorder-style files
// made with ffmpeg (fragmented H.264 + AAC, a live WebM with no Duration, an MP4 with moov last).
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { inspectMp4, toProgressiveMp4 } from '../core/share/mp4Faststart';
import { addWebmDuration, isWebm } from '../core/share/webmDuration';
import { fixVideoBytes, makeVideoShareable } from '../core/share/shareableVideo';

const dir = join(__dirname, 'fixtures', 'video');
const load = (name: string) => new Uint8Array(readFileSync(join(dir, name)));

type TopBox = { type: string; start: number; size: number };
function topBoxes(b: Uint8Array): TopBox[] {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  const out: TopBox[] = [];
  let p = 0;
  while (p + 8 <= b.length) {
    let size = v.getUint32(p);
    if (size === 1) size = Number(v.getBigUint64(p + 8));
    if (size === 0) size = b.length - p;
    out.push({ type: String.fromCharCode(...b.subarray(p + 4, p + 8)), start: p, size });
    p += size;
  }
  return out;
}

function mdatPayload(b: Uint8Array): Uint8Array {
  const parts = topBoxes(b)
    .filter((x) => x.type === 'mdat')
    .map((x) => b.subarray(x.start + 8, x.start + x.size));
  const out = new Uint8Array(parts.reduce((s, x) => s + x.length, 0));
  let p = 0;
  for (const x of parts) {
    out.set(x, p);
    p += x.length;
  }
  return out;
}

/** Every stsz sample count in the file, in track order. */
function sampleCounts(b: Uint8Array): number[] {
  const out: number[] = [];
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  for (let i = 0; i + 20 < b.length; i++) {
    if (b[i] === 0x73 && b[i + 1] === 0x74 && b[i + 2] === 0x73 && b[i + 3] === 0x7a) out.push(v.getUint32(i + 12));
  }
  return out;
}

function webmDurationMs(b: Uint8Array): number | null {
  for (let i = 0; i + 11 <= b.length; i++) {
    if (b[i] === 0x44 && b[i + 1] === 0x89 && b[i + 2] === 0x88) return new DataView(b.buffer, b.byteOffset + i + 3, 8).getFloat64(0);
  }
  return null;
}

describe('videos shared from the app have their real length (WhatsApp 1-second bug)', () => {
  it('a recorder-style fragmented MP4 says it is 0 s long before the fix', () => {
    const shape = inspectMp4(load('recorder-fragmented.mp4'));
    expect(shape?.kind).toBe('fragmented');
    expect(shape?.headerDurationSec).toBe(0);
  });

  it('turns it into a plain MP4: header first, about 3 s, same frames and sound', () => {
    const input = load('recorder-fragmented.mp4');
    const out = toProgressiveMp4(input);
    expect(out).not.toBeNull();
    const fixed = out!;
    const shape = inspectMp4(fixed);
    expect(shape?.kind).toBe('ok');
    expect(shape!.headerDurationSec).toBeGreaterThan(2.9);
    expect(shape!.headerDurationSec).toBeLessThan(3.2);
    const types = topBoxes(fixed).map((x) => x.type);
    expect(types).toEqual(['ftyp', 'moov', 'mdat']);
    expect(types.includes('moof')).toBe(false);
    // 45 video frames (3 s × 15 fps) and 66 AAC frames, every byte kept in the same order.
    expect(sampleCounts(fixed)).toEqual([45, 66]);
    expect(Buffer.from(mdatPayload(fixed)).equals(Buffer.from(mdatPayload(input)))).toBe(true);
    // A second pass has nothing left to fix.
    expect(toProgressiveMp4(fixed)).toBeNull();
  });

  it('keeps the whole pieces of a recording that was cut off mid-write', () => {
    const input = load('recorder-fragmented.mp4');
    const cut = input.slice(0, input.length - 3000);
    const fixed = toProgressiveMp4(cut);
    expect(fixed).not.toBeNull();
    const shape = inspectMp4(fixed!);
    expect(shape?.kind).toBe('ok');
    expect(shape!.headerDurationSec).toBeGreaterThan(1.5);
  });

  it('moves a header that sits at the end of a plain MP4 to the front', () => {
    const input = load('header-at-end.mp4');
    expect(inspectMp4(input)?.kind).toBe('moov-last');
    const fixed = toProgressiveMp4(input)!;
    expect(inspectMp4(fixed)?.kind).toBe('ok');
    expect(topBoxes(fixed).map((x) => x.type).indexOf('moov')).toBeLessThan(topBoxes(fixed).map((x) => x.type).indexOf('mdat'));
    expect(fixed.length).toBe(input.length);
  });

  it('writes the real Duration into a recorder WebM that has none', () => {
    const input = load('recorder-no-duration.webm');
    expect(isWebm(input)).toBe(true);
    expect(webmDurationMs(input)).toBeNull();
    const fixed = addWebmDuration(input)!;
    expect(fixed).not.toBeNull();
    const ms = webmDurationMs(fixed)!;
    expect(ms).toBeGreaterThan(2900);
    expect(ms).toBeLessThan(3150);
    expect(addWebmDuration(fixed)).toBeNull();
  });

  it('never breaks a file it cannot read: the share keeps the original clip', async () => {
    const junk = new Blob([new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8, 9])], { type: 'video/mp4' });
    expect(await makeVideoShareable(junk)).toBe(junk);
    expect(fixVideoBytes(new Uint8Array(0))).toBeNull();
    const good = new Blob([load('recorder-fragmented.mp4')], { type: 'video/mp4' });
    const out = await makeVideoShareable(good);
    expect(out).not.toBe(good);
    expect(out.type).toBe('video/mp4');
    expect(inspectMp4(new Uint8Array(await out.arrayBuffer()))?.kind).toBe('ok');
  });
});

describe('videos are made as H.264 MP4 where the phone can (WhatsApp takes them whole)', () => {
  it('without WebCodecs the encoder steps aside, so the old recorder path still makes a clip', async () => {
    const { encodeCanvasToMp4, hasWebCodecs, mp4EncoderSupport } = await import('../core/share/mp4Encode');
    expect(hasWebCodecs()).toBe(false);
    expect(await mp4EncoderSupport(720, 1280)).toBeNull();
    expect(await encodeCanvasToMp4({ width: 720, height: 1280, durationSec: 1, draw: () => {} })).toBeNull();
  });

  it('the old recorder path asks for H.264 before a bare "video/mp4" (which gives VP9 + Opus in Chrome)', async () => {
    const { RECORDER_MIMES } = await import('../core/share/mp4Encode');
    const bare = RECORDER_MIMES.indexOf('video/mp4');
    const avc = RECORDER_MIMES.filter((m) => m.includes('avc1')).map((m) => RECORDER_MIMES.indexOf(m));
    expect(avc.length).toBeGreaterThan(0);
    expect(Math.max(...avc)).toBeLessThan(bare);
    expect(RECORDER_MIMES.findIndex((m) => m.startsWith('video/webm'))).toBeGreaterThan(bare);
  });
});
