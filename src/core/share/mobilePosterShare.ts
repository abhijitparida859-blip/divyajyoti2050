// ============================================================================
//  UNIVERSAL MOBILE & ANDROID APK POSTER SHARE / DOWNLOAD BRIDGE (₹0 Offline)
//  1. Native Android APK (`window.AndroidShareBridge`) -> MediaStore + Intent.ACTION_SEND
//  2. Mobile Web / PWA (`navigator.share` with PNG File)
//  3. Desktop / Fallback -> Blob PNG download + WhatsApp caption deeplink
// ============================================================================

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

export function triggerNativeOrBrowserPrint(jobName: string, fallbackPrint: () => void): void {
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
): Promise<'native_android' | 'web_share' | 'downloaded'> {
  const { dataUrl, fileName, title, caption } = payload;

  // 1. Native Android APK WebView Share Sheet (WhatsApp / Status / Telegram / Gallery)
  const bridge = getAndroidShareBridge();
  if (bridge && typeof bridge.sharePngImage === 'function') {
    const ok = bridge.sharePngImage(stripDataUrlPrefix(dataUrl), fileName, caption);
    if (ok) return 'native_android';
  }

  // 2. Mobile Browser Web Share API with PNG File
  const blob = await dataUrlToBlob(dataUrl);
  const file = new File([blob], fileName, { type: 'image/png' });
  const nav = (typeof navigator !== 'undefined' ? navigator : null) as
    | (Navigator & { canShare?: (d: ShareData) => boolean })
    | null;

  if (nav && typeof nav.share === 'function') {
    const canShareFiles = typeof nav.canShare === 'function' ? nav.canShare({ files: [file] }) : true;
    if (canShareFiles) {
      try {
        await nav.share({ title, text: caption, files: [file] });
        return 'web_share';
      } catch (err) {
        // User cancelled share sheet — do not force unwanted download
        if (err instanceof Error && err.name === 'AbortError') {
          return 'web_share';
        }
      }
    }
  }

  // 3. Desktop / Unsupported WebView fallback: download PNG + open WhatsApp caption
  triggerBrowserBlobDownload(blob, fileName);
  if (typeof window !== 'undefined' && typeof window.open === 'function') {
    try {
      window.open(
        `https://api.whatsapp.com/send?text=${encodeURIComponent(caption)}`,
        '_blank',
        'noopener,noreferrer'
      );
    } catch {
      /* ignore popup blocker */
    }
  }
  return 'downloaded';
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
}): Promise<'native_android' | 'web_share' | 'downloaded'> {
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

  // 2. Mobile Browser Web Share API with PDF File
  const file = new File([blob], fileName, { type: 'application/pdf' });
  const nav = (typeof navigator !== 'undefined' ? navigator : null) as
    | (Navigator & { canShare?: (d: ShareData) => boolean })
    | null;
  if (nav && typeof nav.share === 'function') {
    const canShareFiles = typeof nav.canShare === 'function' ? nav.canShare({ files: [file] }) : true;
    if (canShareFiles) {
      try {
        await nav.share({ files: [file], title, text: caption });
        return 'web_share';
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') {
          return 'web_share';
        }
      }
    }
  }

  // 3. Desktop / Unsupported browser fallback
  triggerBrowserBlobDownload(blob, fileName);
  return 'downloaded';
}

export async function saveVideoBlob(
  blob: Blob,
  fileName: string
): Promise<'native_android' | 'downloaded'> {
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
}): Promise<'native_android' | 'web_share' | 'downloaded'> {
  const { blob, fileName, title, caption } = payload;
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

  // 2. Mobile Browser Web Share API with Video File
  const file = new File([blob], fileName, { type: mime });
  const nav = (typeof navigator !== 'undefined' ? navigator : null) as
    | (Navigator & { canShare?: (d: ShareData) => boolean })
    | null;
  if (nav && typeof nav.share === 'function') {
    const canShareFiles = typeof nav.canShare === 'function' ? nav.canShare({ files: [file] }) : true;
    if (canShareFiles) {
      try {
        await nav.share({ files: [file], title, text: caption });
        return 'web_share';
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') {
          return 'web_share';
        }
      }
    }
  }

  // 3. Desktop / Unsupported browser fallback
  triggerBrowserBlobDownload(blob, fileName);
  return 'downloaded';
}
