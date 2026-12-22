import { inspectMp4, toProgressiveMp4 } from './mp4Faststart';
import { addWebmDuration, isWebm } from './webmDuration';

/**
 * Makes a recorded clip safe to hand to other apps, above all WhatsApp, which otherwise sends
 * only about 1 second of a MediaRecorder video (the header says the clip has no length).
 *  - fragmented MP4 (Chrome / Android WebView 126+) → plain MP4, header first, real duration
 *  - MP4 with the header at the end → header moved first
 *  - WebM (older WebView) → real Duration written into the header
 * The frames are copied, never re-encoded, so this takes milliseconds even on low-end phones.
 * Never throws: on anything unexpected the original clip is returned.
 */
export async function makeVideoShareable(blob: Blob): Promise<Blob> {
  try {
    const bytes = new Uint8Array(await readBlob(blob));
    return fixVideoBytes(bytes, blob) ?? blob;
  } catch {
    return blob;
  }
}

/** Same as makeVideoShareable on bytes; null when nothing needed fixing. */
export function fixVideoBytes(bytes: Uint8Array, original?: Blob): Blob | null {
  if (inspectMp4(bytes)) {
    const fixed = toProgressiveMp4(bytes);
    return fixed ? new Blob([fixed as Uint8Array<ArrayBuffer>], { type: 'video/mp4' }) : null;
  }
  if (isWebm(bytes)) {
    const fixed = addWebmDuration(bytes);
    return fixed ? new Blob([fixed as Uint8Array<ArrayBuffer>], { type: original?.type?.startsWith('video/') ? original.type : 'video/webm' }) : null;
  }
  return null;
}

function readBlob(blob: Blob): Promise<ArrayBuffer> {
  if (typeof blob.arrayBuffer === 'function') return blob.arrayBuffer();
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result as ArrayBuffer);
    r.onerror = () => reject(r.error);
    r.readAsArrayBuffer(blob);
  });
}
