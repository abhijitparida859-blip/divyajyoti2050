// ============================================================================
//  WEDDING CARD: SAVING, SHARING AND THE WEDDING DAY CHECK
//  Photo card (PNG), the 4-page card book (PDF), the moving card and the video (recorded on
//  the phone with the chosen tune) and, for the date picker, whether that day has a Vivah muhurta at
//  the user's place (the same rule the Calendar's ceremony days use).
// ============================================================================
import { addCivilDays, getCivilWeekday, IST_OFFSET_MS, type CivilDateParts } from '../astronomy/istTime';
import { ceremonyWindow } from '../muhurta/muhurta_finder_engine';
import { encodeCanvasToMp4, hasWebCodecs, RECORDER_MIMES } from '../share/mp4Encode';
import { createRichMusicExportTrack, renderRichMusicBuffer } from '../social/royalMusicStudio';
import {
  savePdfBlob,
  savePosterImage,
  saveVideoBlob,
  sharePdfBlob,
  sharePosterImage,
  shareVideoBlob,
} from '../share/mobilePosterShare';
import { CARD_H, CARD_W, drawVivahPage, type PhotoImage } from './vivahArt';
import { loadCardFonts } from './vivahDecor';
import { MOVING_H, MOVING_SEC, MOVING_W, VIDEO_H, VIDEO_W, drawMovingCardFrame, drawVivahVideoFrame, movingCardBase } from './vivahVideo';
import { fileSafe, inviteMessage, isIsoDate, occasionTitle, VIVAH_PAGES, type VivahInvite, type VivahPage } from './vivahInvite';

// ── Wedding day check ────────────────────────────────────────────────────────

export interface VivahDayCheck {
  /** Start and end of the good stretch, IST "HH:MM" (end may read past midnight). */
  from: string;
  to: string;
  /** True when the stretch ends after midnight, on the next date. */
  endsNextDay: boolean;
}

const civilOf = (iso: string): CivilDateParts => {
  const [y, m, d] = iso.split('-').map(Number);
  return { year: y, month: m - 1, day: d };
};
const isoOfCivil = (c: CivilDateParts): string =>
  `${c.year}-${String(c.month + 1).padStart(2, '0')}-${String(c.day).padStart(2, '0')}`;

function istClock(ms: number): string {
  const d = new Date(ms + IST_OFFSET_MS);
  return `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
}
const istDay = (ms: number): number => Math.floor((ms + IST_OFFSET_MS) / 86400000);

/** Vivah muhurta of a date at a place, or null when that day has none. */
export function vivahMuhurtaOn(iso: string, lat: number, lon: number): VivahDayCheck | null {
  if (!isIsoDate(iso)) return null;
  const civil = civilOf(iso);
  const win = ceremonyWindow('vivaha', civil, getCivilWeekday(civil), lat, lon);
  if (!win) return null;
  return { from: istClock(win.from), to: istClock(win.to), endsNextDay: istDay(win.to) > istDay(win.from) };
}

/** Next dates with a Vivah muhurta from `fromIso` on (at most `count`, looking `maxDays` ahead). */
export async function nextVivahDays(fromIso: string, lat: number, lon: number, count = 3, maxDays = 240, cancel?: { cancelled: boolean }): Promise<string[]> {
  if (!isIsoDate(fromIso)) return [];
  const base = civilOf(fromIso);
  const out: string[] = [];
  for (let i = 0; i < maxDays && out.length < count; i++) {
    if (cancel?.cancelled) return out;
    const day = addCivilDays(base, i);
    if (ceremonyWindow('vivaha', day, getCivilWeekday(day), lat, lon)) out.push(isoOfCivil(day));
    if (i % 8 === 7) await new Promise((r) => setTimeout(r, 0));
  }
  return out;
}

// ── Photo of the couple ──────────────────────────────────────────────────────

export function loadImage(src: string): Promise<HTMLImageElement | null> {
  if (!src || typeof Image === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/** Shrinks a picked photo to a square-ish JPEG of at most 1080 px (the card's width), so it fits in the phone's storage. */
export async function shrinkPhoto(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await loadImage(url);
    if (!img) return '';
    const s = Math.min(1, 1080 / Math.max(img.width, img.height));
    const c = document.createElement('canvas');
    c.width = Math.round(img.width * s);
    c.height = Math.round(img.height * s);
    c.getContext('2d')?.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.82);
  } finally {
    URL.revokeObjectURL(url);
  }
}

// ── Card pages ───────────────────────────────────────────────────────────────

export function renderPageCanvas(inv: VivahInvite, page: VivahPage, guest: string, photo: PhotoImage, scale = 1): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = Math.round(CARD_W * scale);
  c.height = Math.round(CARD_H * scale);
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  drawVivahPage(ctx, inv, page, guest, photo, c.width, c.height);
  return c;
}

function baseName(inv: VivahInvite, guest: string): string {
  const couple = [inv.groom, inv.bride].map(fileSafe).filter((s) => s !== 'card').join('_') || 'vivah';
  return guest.trim() ? `${couple}_${fileSafe(guest)}` : couple;
}

/** The fonts of the card are ready before it is drawn, so no letter comes out in a fallback font. */
export const cardFonts = (inv: VivahInvite, guest = ''): Promise<void> =>
  loadCardFonts(inv.nameStyle, `${inv.groom} ${inv.bride}`, `${occasionTitle(inv)} ${guest} ${inv.venue}`);

/** Hands over or keeps one page; false when the family closed the list of apps without sending. */
export async function sharePageImage(inv: VivahInvite, page: VivahPage, guest: string, photo: PhotoImage, action: 'share' | 'save'): Promise<boolean> {
  await cardFonts(inv, guest);
  const c = renderPageCanvas(inv, page, guest, photo);
  if (!c) return false;
  const dataUrl = c.toDataURL('image/png');
  const fileName = `${baseName(inv, guest)}_${page}.png`;
  if (action === 'save') {
    await savePosterImage(dataUrl, fileName);
    return true;
  }
  return (await sharePosterImage({ dataUrl, fileName, title: occasionTitle(inv), caption: inviteMessage(inv, guest) })) !== 'cancelled';
}

/** The 4 pages as one A5-shaped PDF (4:5 pages, 148 × 185 mm). */
export async function buildVivahPdf(inv: VivahInvite, guest: string, photo: PhotoImage): Promise<Blob | null> {
  if (typeof document === 'undefined') return null;
  const [{ jsPDF }] = await Promise.all([import('jspdf'), cardFonts(inv, guest)]);
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: [148, 185], compress: true });
  let first = true;
  for (const page of VIVAH_PAGES) {
    const c = renderPageCanvas(inv, page, guest, photo);
    if (!c) return null;
    if (!first) pdf.addPage([148, 185], 'portrait');
    first = false;
    pdf.addImage(c.toDataURL('image/jpeg', 0.92), 'JPEG', 0, 0, 148, 185);
    await new Promise((r) => setTimeout(r, 0));
  }
  return pdf.output('blob');
}

export async function shareVivahPdf(inv: VivahInvite, guest: string, photo: PhotoImage, action: 'share' | 'save'): Promise<boolean> {
  const blob = await buildVivahPdf(inv, guest, photo);
  if (!blob) return false;
  const fileName = `${baseName(inv, guest)}.pdf`;
  if (action === 'save') {
    await savePdfBlob(blob, fileName);
    return true;
  }
  return (await sharePdfBlob({ blob, fileName, title: occasionTitle(inv), caption: inviteMessage(inv, guest) })) !== 'cancelled';
}

// ── Video ────────────────────────────────────────────────────────────────────

export function canRecordVideo(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  const rec = (window as unknown as { MediaRecorder?: typeof MediaRecorder }).MediaRecorder;
  const c = document.createElement('canvas') as HTMLCanvasElement & { captureStream?: unknown };
  return Boolean(rec) && typeof c.captureStream === 'function';
}

export type VivahClip = { blob: Blob; ext: 'mp4' | 'webm' };

/** Records the video in real time with the chosen tune; null when the phone cannot record. */
export async function recordVivahVideo(inv: VivahInvite, guest: string, photo: PhotoImage, onProgress?: (pct: number) => void, cancel?: { cancelled: boolean }): Promise<VivahClip | null> {
  await cardFonts(inv, guest);
  const sec = inv.videoSec;
  return recordFrames(VIDEO_W, VIDEO_H, sec, inv.music, (ctx, t) => drawVivahVideoFrame(ctx, inv, guest, photo, t, sec), onProgress, cancel);
}

/** The photo card as a short clip: petals or sparks move over it, with the chosen tune. */
export async function recordMovingCard(inv: VivahInvite, guest: string, photo: PhotoImage, onProgress?: (pct: number) => void, cancel?: { cancelled: boolean }): Promise<VivahClip | null> {
  await cardFonts(inv, guest);
  const card = movingCardBase(inv, guest, photo);
  if (!card) return null;
  return recordFrames(MOVING_W, MOVING_H, MOVING_SEC, inv.music, (ctx, t) => drawMovingCardFrame(ctx, card, inv, t, MOVING_SEC), onProgress, cancel);
}

async function recordFrames(
  width: number,
  height: number,
  duration: number,
  tune: string,
  draw: (ctx: CanvasRenderingContext2D, t: number) => void,
  onProgress?: (pct: number) => void,
  cancel?: { cancelled: boolean },
): Promise<VivahClip | null> {
  // First choice: a real H.264 + AAC MP4 made frame by frame (WhatsApp sends it whole).
  if (hasWebCodecs()) {
    const audio = await renderRichMusicBuffer(tune, duration);
    if (cancel?.cancelled) return null;
    const blob = await encodeCanvasToMp4({ width, height, durationSec: duration, draw, audio, onProgress, isCancelled: () => Boolean(cancel?.cancelled) });
    if (cancel?.cancelled) return null;
    if (blob) return { blob, ext: 'mp4' };
  }
  if (!canRecordVideo()) return null;
  const canvas = document.createElement('canvas') as HTMLCanvasElement & { captureStream: (fps?: number) => MediaStream };
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const stream = canvas.captureStream(30);
  const music = await createRichMusicExportTrack(tune, duration);
  if (music.track) stream.addTrack(music.track);
  const mime = RECORDER_MIMES.find((m) => typeof MediaRecorder.isTypeSupported === 'function' && MediaRecorder.isTypeSupported(m)) || 'video/webm';
  const ext: 'mp4' | 'webm' = mime.includes('mp4') ? 'mp4' : 'webm';
  const recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 4_500_000 });
  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) chunks.push(e.data);
  };
  return new Promise((resolve) => {
    let raf = 0;
    const start = performance.now();
    const finish = () => {
      if (raf) cancelAnimationFrame(raf);
      music.stop();
      stream.getTracks().forEach((t) => t.stop());
    };
    recorder.onstop = () => {
      finish();
      if (cancel?.cancelled) return resolve(null);
      onProgress?.(100);
      const blob = new Blob(chunks, { type: mime.split(';')[0] });
      resolve(blob.size > 0 ? { blob, ext } : null);
    };
    recorder.onerror = () => {
      finish();
      resolve(null);
    };
    const tick = () => {
      if (cancel?.cancelled) {
        if (recorder.state !== 'inactive') recorder.stop();
        return;
      }
      const t = Math.min(duration, (performance.now() - start) / 1000);
      draw(ctx, t);
      onProgress?.(Math.min(99, Math.round((t / duration) * 100)));
      if (t < duration) raf = requestAnimationFrame(tick);
      else if (recorder.state !== 'inactive') recorder.stop();
    };
    draw(ctx, 0);
    recorder.start(250);
    raf = requestAnimationFrame(tick);
  });
}

export async function shareVivahVideo(inv: VivahInvite, guest: string, video: VivahClip, action: 'share' | 'save'): Promise<boolean> {
  const fileName = `${baseName(inv, guest)}.${video.ext}`;
  if (action === 'save') {
    await saveVideoBlob(video.blob, fileName);
    return true;
  }
  return (await shareVideoBlob({ blob: video.blob, fileName, title: occasionTitle(inv), caption: inviteMessage(inv, guest) })) !== 'cancelled';
}
