// ============================================================================
//  UNIVERSAL MOBILE & ANDROID APK POSTER SHARE / DOWNLOAD BRIDGE (₹0 Offline)
//  1. Native Android APK (`window.AndroidShareBridge`) -> MediaStore + Intent.ACTION_SEND
//  2. Mobile Web / PWA (`navigator.share` with PNG File)
//  3. No fresh tap, or a browser without file sharing -> the share sheet (shareSheet.ts).
//     "Send" never saves a file by itself.
// ============================================================================
import { askShareSheet, canSendFile, openAppList, type ShareOutcome } from './shareSheet';
import { makeVideoShareable } from './shareableVideo';

export interface PosterSharePayload {
  dataUrl: string;
  fileName: string;
  title: string;
  caption: string;
}

interface AndroidShareBridgeGlobal {
  savePngToGallery?: (base64Png: string, fileName: string) => boolean;
  sharePngImage?: (base64Png: string, fileName: string, caption: string) => boolean;
  savePdfToDownloads?: (base64Pdf: string, fileName: string) => boolean;
  sharePdfFile?: (base64Pdf: string, fileName: string, caption: string) => boolean;
  saveVideoToGallery?: (base64Video: string, fileName: string, mimeType: string) => boolean;
  shareVideoFile?: (base64Video: string, fileName: string, mimeType: string, caption: string) => boolean;
  saveRingtoneToDevice?: (base64Audio: string, fileName: string, mimeType: string) => boolean;
  shareAudioFile?: (base64Audio: string, fileName: string, mimeType: string, caption: string) => boolean;
}

interface AndroidPrintBridgeGlobal {
  printCurrentPage?: (jobName: string) => void;
  triggerPrint?: () => void;
}

function getAndroidShareBridge(): AndroidShareBridgeGlobal | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as { AndroidShareBridge?: AndroidShareBridgeGlobal };
  return w.AndroidShareBridge || null;
}

const PRINT_PICTURE_ID = 'dj-print-picture';

/** Takes the picture of the last `printImageDataUrl` away, so the next print shows the page again. */
function dropPrintPicture() {
  if (typeof document === 'undefined') return;
  document.getElementById(PRINT_PICTURE_ID)?.remove();
  document.body?.removeAttribute('data-dj-print-picture');
}

export function triggerNativeOrBrowserPrint(jobName: string, fallbackPrint: () => void): void {
  dropPrintPicture();
  startPrint(jobName, fallbackPrint);
}

function startPrint(jobName: string, fallbackPrint: () => void): void {
  if (typeof window !== 'undefined') {
    const w = window as unknown as {
      AndroidPrintBridge?: AndroidPrintBridgeGlobal;
      AndroidPrint?: AndroidPrintBridgeGlobal;
    };
    if (typeof w.AndroidPrintBridge?.printCurrentPage === 'function') {
      w.AndroidPrintBridge.printCurrentPage(jobName || 'DivyaJyoti_Print');
      return;
    }
    if (typeof w.AndroidPrintBridge?.triggerPrint === 'function') {
      w.AndroidPrintBridge.triggerPrint();
      return;
    }
    if (typeof w.AndroidPrint?.triggerPrint === 'function') {
      w.AndroidPrint.triggerPrint();
      return;
    }
  }
  fallbackPrint();
}

async function blobToBase64(blob: Blob): Promise<string> {
  if (typeof FileReader !== 'undefined') {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const res = typeof reader.result === 'string' ? reader.result : '';
        const idx = res.indexOf(',');
        resolve(idx >= 0 ? res.slice(idx + 1) : res);
      };
      reader.onerror = () => reject(reader.error || new Error('FileReader failed'));
      reader.readAsDataURL(blob);
    });
  }
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  if (typeof btoa === 'function') return btoa(binary);
  return Buffer.from(bytes).toString('base64');
}

function stripDataUrlPrefix(dataUrl: string): string {
  const idx = dataUrl.indexOf(',');
  return idx >= 0 ? dataUrl.slice(idx + 1) : dataUrl;
}

async function dataUrlToBlob(dataUrl: string): Promise<Blob> {
  const res = await fetch(dataUrl);
  return res.blob();
}

function triggerBrowserBlobDownload(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 12000);
}

/** Opens the list of apps, else the share sheet; saves the file only where neither exists. */
async function handOver(file: File, title: string, caption: string): Promise<ShareOutcome> {
  const canSend = canSendFile(file);
  if (canSend) {
    const how = await openAppList(file, title, caption);
    if (how !== 'refused') return how;
  }
  const asked = askShareSheet({ file, title, caption, canSend });
  if (asked) return asked;
  triggerBrowserBlobDownload(file, file.name);
  return 'downloaded';
}

/** "Save" of the share sheet: the gallery or Downloads in the Android app, else a browser download. */
export async function saveFileToDevice(file: File, fileName: string): Promise<'native_android' | 'downloaded'> {
  if (file.type.startsWith('video')) return saveVideoBlob(file, fileName);
  if (file.type.startsWith('audio')) return saveAudioRingtone(file, fileName);
  if (file.type.startsWith('image')) {
    const bridge = getAndroidShareBridge();
    if (bridge && typeof bridge.savePngToGallery === 'function' && bridge.savePngToGallery(await blobToBase64(file), fileName)) return 'native_android';
    triggerBrowserBlobDownload(file, fileName);
    return 'downloaded';
  }
  return savePdfBlob(file, fileName);
}

export async function savePosterImage(
  dataUrl: string,
  fileName: string
): Promise<'native_android' | 'downloaded'> {
  const bridge = getAndroidShareBridge();
  if (bridge && typeof bridge.savePngToGallery === 'function') {
    const ok = bridge.savePngToGallery(stripDataUrlPrefix(dataUrl), fileName);
    if (ok) return 'native_android';
  }
  const blob = await dataUrlToBlob(dataUrl);
  triggerBrowserBlobDownload(blob, fileName);
  return 'downloaded';
}

export async function sharePosterImage(
  payload: PosterSharePayload
): Promise<'native_android' | 'web_share' | 'downloaded' | 'cancelled'> {
  const { dataUrl, fileName, title, caption } = payload;

  // 1. Native Android APK WebView Share Sheet (WhatsApp / Status / Telegram / Gallery)
  const bridge = getAndroidShareBridge();
  if (bridge && typeof bridge.sharePngImage === 'function') {
    const ok = bridge.sharePngImage(stripDataUrlPrefix(dataUrl), fileName, caption);
    if (ok) return 'native_android';
  }

  const blob = await dataUrlToBlob(dataUrl);
  return handOver(new File([blob], fileName, { type: 'image/png' }), title, caption);
}

export async function savePdfBlob(
  blob: Blob,
  fileName: string
): Promise<'native_android' | 'downloaded'> {
  const bridge = getAndroidShareBridge();
  if (bridge && typeof bridge.savePdfToDownloads === 'function') {
    try {
      const base64 = await blobToBase64(blob);
      const ok = bridge.savePdfToDownloads(base64, fileName);
      if (ok) return 'native_android';
    } catch {
      /* fallback to browser download */
    }
  }
  triggerBrowserBlobDownload(blob, fileName);
  return 'downloaded';
}

export async function sharePdfBlob(payload: {
  blob: Blob;
  fileName: string;
  title: string;
  caption: string;
}): Promise<'native_android' | 'web_share' | 'downloaded' | 'cancelled'> {
  const { blob, fileName, title, caption } = payload;

  // 1. Native Android APK WebView Share Sheet (direct PDF attachment to WhatsApp / Telegram / Gmail)
  const bridge = getAndroidShareBridge();
  if (bridge && typeof bridge.sharePdfFile === 'function') {
    try {
      const base64 = await blobToBase64(blob);
      const ok = bridge.sharePdfFile(base64, fileName, caption);
      if (ok) return 'native_android';
    } catch {
      /* fallback below */
    }
  }

  return handOver(new File([blob], fileName, { type: 'application/pdf' }), title, caption);
}

export async function saveVideoBlob(
  rawBlob: Blob,
  fileName: string
): Promise<'native_android' | 'downloaded'> {
  // MediaRecorder clips have no length in their header; WhatsApp then sends only ~1 s.
  const blob = await makeVideoShareable(rawBlob);
  const mime = blob.type || (fileName.endsWith('.mp4') ? 'video/mp4' : 'video/webm');
  const bridge = getAndroidShareBridge();
  if (bridge && typeof bridge.saveVideoToGallery === 'function') {
    try {
      const base64 = await blobToBase64(blob);
      const ok = bridge.saveVideoToGallery(base64, fileName, mime);
      if (ok) return 'native_android';
    } catch {
      /* fallback to browser download */
    }
  }
  triggerBrowserBlobDownload(blob, fileName);
  return 'downloaded';
}

export async function shareVideoBlob(payload: {
  blob: Blob;
  fileName: string;
  title: string;
  caption: string;
}): Promise<'native_android' | 'web_share' | 'downloaded' | 'cancelled'> {
  const { fileName, title, caption } = payload;
  // MediaRecorder clips have no length in their header; WhatsApp then sends only ~1 s.
  const blob = await makeVideoShareable(payload.blob);
  const mime = blob.type || (fileName.endsWith('.mp4') ? 'video/mp4' : 'video/webm');

  // 1. Native Android APK WebView Share Sheet (WhatsApp Status / Reels / Gallery)
  const bridge = getAndroidShareBridge();
  if (bridge && typeof bridge.shareVideoFile === 'function') {
    try {
      const base64 = await blobToBase64(blob);
      const ok = bridge.shareVideoFile(base64, fileName, mime, caption);
      if (ok) return 'native_android';
    } catch {
      /* fallback below */
    }
  }

  return handOver(new File([blob], fileName, { type: mime }), title, caption);
}

export async function saveAudioRingtone(
  blob: Blob,
  fileName: string
): Promise<'native_android' | 'downloaded'> {
  const mime =
    blob.type || (fileName.toLowerCase().endsWith('.wav') ? 'audio/wav' : 'audio/mpeg');
  const bridge = getAndroidShareBridge();
  if (bridge && typeof bridge.saveRingtoneToDevice === 'function') {
    try {
      const base64 = await blobToBase64(blob);
      const ok = bridge.saveRingtoneToDevice(base64, fileName, mime);
      if (ok) return 'native_android';
    } catch {
      /* fallback to browser download */
    }
  }
  triggerBrowserBlobDownload(blob, fileName);
  return 'downloaded';
}

export async function shareAudioRingtone(payload: {
  blob: Blob;
  fileName: string;
  title: string;
  caption: string;
}): Promise<'native_android' | 'web_share' | 'downloaded' | 'cancelled'> {
  const { blob, fileName, title, caption } = payload;
  const mime =
    blob.type || (fileName.toLowerCase().endsWith('.wav') ? 'audio/wav' : 'audio/mpeg');

  const bridge = getAndroidShareBridge();
  if (bridge && typeof bridge.shareAudioFile === 'function') {
    try {
      const base64 = await blobToBase64(blob);
      const ok = bridge.shareAudioFile(base64, fileName, mime, caption);
      if (ok) return 'native_android';
    } catch {
      /* fallback below */
    }
  }

  return handOver(new File([blob], fileName, { type: mime }), title, caption);
}

/**
 * Prints one drawn A4 card and nothing else of the page. The picture lies hidden on the page and only
 * the printer sees it: a new window would be blocked in the Android app and stayed empty in browsers.
 * It is taken away by the next print or, in a browser, when printing is over.
 */
export function printImageDataUrl(
  dataUrl: string | null | undefined,
  title: string,
  fallbackPrint: () => void
): void {
  if (typeof window === 'undefined' || !dataUrl) {
    triggerNativeOrBrowserPrint(title, fallbackPrint);
    return;
  }
  dropPrintPicture();
  const host = document.createElement('div');
  host.id = PRINT_PICTURE_ID;
  const style = document.createElement('style');
  style.textContent = `
    @media screen { #${PRINT_PICTURE_ID} { display: none !important; } }
    @media print {
      @page { size: A4 portrait; margin: 0; }
      html, body { margin: 0 !important; padding: 0 !important; background: #fff !important; }
      body[data-dj-print-picture] > *:not(#${PRINT_PICTURE_ID}) { display: none !important; }
      #${PRINT_PICTURE_ID} { display: block !important; }
      #${PRINT_PICTURE_ID} img { display: block !important; width: 210mm !important; height: 296.5mm !important; object-fit: contain; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    }`;
  const img = document.createElement('img');
  img.alt = title;
  img.src = dataUrl;
  host.append(style, img);
  document.body.append(host);
  document.body.setAttribute('data-dj-print-picture', '1');
  window.addEventListener('afterprint', dropPrintPicture, { once: true });
  const go = () => startPrint(title, fallbackPrint);
  void (typeof img.decode === 'function' ? img.decode() : Promise.resolve()).then(go, go);
}
