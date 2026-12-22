// What a pandit, acharya or marriage bureau can put on a PDF: checks for the typed details, the QR
// codes made from them, ready words to pick from, and the pictures (logo, photo, signature) made
// small enough to stay on the phone. Everything is the person's own word: the app adds nothing.
import { fitsInQr, resolveSmartQrTarget } from '../qr/offlineQrGenerator';
import type { AcharyaBranding } from './entitlementService';

type Tri = { or: string; hi: string; en: string };

export const MAX_SERVICES = 10;
export const MAX_SERVICE_LENGTH = 40;

export const BRAND_SERVICES: readonly Tri[] = [
  { or: 'କୁଣ୍ଡଳୀ ମେଳକ', hi: 'कुंडली मिलान', en: 'Kundali matching' },
  { or: 'ଜନ୍ମ କୁଣ୍ଡଳୀ', hi: 'जन्म कुंडली', en: 'Birth chart' },
  { or: 'ବିବାହ ସଂସ୍କାର', hi: 'विवाह संस्कार', en: 'Wedding ceremony' },
  { or: 'ଗୃହ ପ୍ରବେଶ', hi: 'गृह प्रवेश', en: 'Griha Pravesh' },
  { or: 'ସତ୍ୟନାରାୟଣ ପୂଜା', hi: 'सत्यनारायण पूजा', en: 'Satyanarayan Puja' },
  { or: 'ନାମକରଣ', hi: 'नामकरण', en: 'Naming ceremony' },
  { or: 'ଉପନୟନ', hi: 'उपनयन', en: 'Upanayana' },
  { or: 'ମୁହୂର୍ତ୍ତ ବିଚାର', hi: 'मुहूर्त विचार', en: 'Muhurta selection' },
  { or: 'ଗ୍ରହ ଶାନ୍ତି', hi: 'ग्रह शांति', en: 'Graha Shanti' },
  { or: 'ବାସ୍ତୁ', hi: 'वास्तु', en: 'Vastu' },
  { or: 'ଭୂମି ପୂଜା', hi: 'भूमि पूजन', en: 'Bhoomi Puja' },
  { or: 'ବର-କନ୍ୟା ସନ୍ଧାନ', hi: 'रिश्ते खोजना', en: 'Matrimonial search' },
];

export const BRAND_MESSAGES: readonly Tri[] = [
  {
    or: 'ଦୁହିଁଙ୍କ ଦାମ୍ପତ୍ୟ ଜୀବନ ସୁଖମୟ ହେଉ।',
    hi: 'आप दोनों का दाम्पत्य जीवन सुखमय हो।',
    en: 'May your married life be a happy one.',
  },
  {
    or: 'ଭଗବାନଙ୍କ କୃପା ଆପଣଙ୍କ ପରିବାର ଉପରେ ରହୁ।',
    hi: 'ईश्वर की कृपा आपके परिवार पर बनी रहे।',
    en: 'May God’s grace stay with your family.',
  },
];

export const isUpiId = (s?: string) => /^[a-z0-9._-]{2,}@[a-z][a-z0-9]{1,}$/i.test((s || '').trim());
export const isEmail = (s?: string) => /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test((s || '').trim());
export const hasPhone = (s?: string) => (s || '').replace(/\D/g, '').length >= 10;

/** The name that is printed: the centre's, or the pandit's own when there is no centre. */
export const brandName = (b: AcharyaBranding) => b.studioName.trim() || b.astrologerName.trim();

/** The details as they are printed: with no centre, the pandit's name takes its place and is not repeated. */
export const printedBrand = (b: AcharyaBranding): AcharyaBranding => (b.studioName.trim() || !b.astrologerName.trim() ? b : { ...b, studioName: b.astrologerName.trim(), astrologerName: '' });

/** Own services, cleaned: no empty or repeated lines, never more than fit on the page. */
export function cleanServices(list?: readonly string[]): string[] {
  const out: string[] = [];
  for (const raw of list || []) {
    const s = String(raw).replace(/\s+/g, ' ').trim().slice(0, MAX_SERVICE_LENGTH);
    if (s && !out.includes(s)) out.push(s);
  }
  return out.slice(0, MAX_SERVICES);
}

export interface BrandQr {
  id: 'whatsapp' | 'upi' | 'website';
  value: string;
  caption: Tri;
  /** The number, UPI ID or address the code opens: printed below it, so nobody scans blindly. */
  shown: string;
}

/** The QR codes the typed details allow. A detail that is not complete gives no code. */
export function brandQrs(b: AcharyaBranding): BrandQr[] {
  const out: BrandQr[] = [];
  const wa = hasPhone(b.phone) ? resolveSmartQrTarget('', b.phone) : '';
  if (wa) out.push({ id: 'whatsapp', value: wa, caption: { or: 'WhatsApp ରେ କଥା ହୁଅନ୍ତୁ', hi: 'WhatsApp पर बात करें', en: 'Chat on WhatsApp' }, shown: b.phone.trim() });
  if (isUpiId(b.upiId)) {
    const name = encodeURIComponent((b.astrologerName.trim() || b.studioName.trim()).slice(0, 24).trim());
    out.push({
      id: 'upi',
      value: `upi://pay?pa=${b.upiId!.trim()}&pn=${name}&cu=INR`,
      caption: { or: 'UPI ରେ ଦକ୍ଷିଣା ଦିଅନ୍ତୁ', hi: 'UPI से दक्षिणा दें', en: 'Pay by UPI' },
      shown: b.upiId!.trim(),
    });
  }
  const site = (b.website || '').trim() || (/^https?:/i.test(b.qrLink || '') ? b.qrLink!.trim() : '');
  const web = /^(https?:\/\/)?[a-z0-9-]+(\.[a-z0-9-]+)+(\/\S*)?$/i.test(site) ? (/^https?:/i.test(site) ? site : `https://${site}`) : '';
  if (web) out.push({ id: 'website', value: web, caption: { or: 'ୱେବସାଇଟ୍ ଖୋଲନ୍ତୁ', hi: 'वेबसाइट खोलें', en: 'Open the website' }, shown: site.replace(/^https?:\/\//i, '') });
  return out.filter((q) => fitsInQr(q.value));
}

/** The page at the end of the PDF is drawn only when it has more to say than the name. */
export function hasCardPage(b: AcharyaBranding | null | undefined): boolean {
  if (!b || b.cardPage === false || !brandName(b)) return false;
  return [b.phone, b.phone2, b.email, b.website, b.upiId, b.address, b.message, b.title].some((s) => (s || '').trim()) || cleanServices(b.services).length > 0 || !!b.photoDataUrl;
}

// ── Pictures ─────────────────────────────────────────────────────────────────

/**
 * How much ink is at each point of a photographed signature (0 = paper, 1 = ink). The paper's
 * brightness is read block by block, so a shadow across the page does not turn into ink.
 */
export function inkMask(lum: ArrayLike<number>, w: number, h: number, block = 32): Float32Array {
  const bw = Math.max(1, Math.ceil(w / block));
  const bh = Math.max(1, Math.ceil(h / block));
  const paper = new Float32Array(bw * bh);
  for (let by = 0; by < bh; by++) {
    for (let bx = 0; bx < bw; bx++) {
      const vals: number[] = [];
      for (let y = by * block; y < Math.min(h, (by + 1) * block); y += 2) {
        for (let x = bx * block; x < Math.min(w, (bx + 1) * block); x += 2) vals.push(lum[y * w + x]);
      }
      vals.sort((a, b) => a - b);
      paper[by * bw + bx] = vals[Math.floor(vals.length * 0.85)] ?? 255;
    }
  }
  const at = (x: number, y: number) => paper[Math.min(bh - 1, Math.max(0, y)) * bw + Math.min(bw - 1, Math.max(0, x))];
  const out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    const fy = y / block - 0.5;
    const y0 = Math.floor(fy);
    for (let x = 0; x < w; x++) {
      const fx = x / block - 0.5;
      const x0 = Math.floor(fx);
      const tx = fx - x0;
      const ty = fy - y0;
      const p = (at(x0, y0) * (1 - tx) + at(x0 + 1, y0) * tx) * (1 - ty) + (at(x0, y0 + 1) * (1 - tx) + at(x0 + 1, y0 + 1) * tx) * ty;
      const dark = (p - lum[y * w + x]) / Math.max(40, p);
      const t = Math.min(1, Math.max(0, (dark - 0.16) / 0.2));
      out[y * w + x] = t * t * (3 - 2 * t);
    }
  }
  return out;
}

/** The smallest box round the ink; null when there is no writing on the picture. */
export function inkBox(mask: ArrayLike<number>, w: number, h: number): { x: number; y: number; w: number; h: number } | null {
  const cols = new Uint32Array(w);
  const rows = new Uint32Array(h);
  let n = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (mask[y * w + x] > 0.5) { cols[x]++; rows[y]++; n++; }
  if (n < 60) return null;
  const first = (a: Uint32Array) => a.findIndex((v) => v > 1);
  const last = (a: Uint32Array) => a.length - 1 - Array.from(a).reverse().findIndex((v) => v > 1);
  if (first(cols) < 0 || first(rows) < 0) return null;
  const x0 = Math.max(0, first(cols) - 6);
  const y0 = Math.max(0, first(rows) - 6);
  return { x: x0, y: y0, w: Math.min(w, last(cols) + 7) - x0, h: Math.min(h, last(rows) + 7) - y0 };
}

async function pictureOf(file: File): Promise<HTMLImageElement | null> {
  if (typeof document === 'undefined') return null;
  const url = URL.createObjectURL(file);
  try {
    return await new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = url;
    });
  } finally {
    // the decoded picture stays usable after this
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }
}

function canvasOf(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] | null {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  const ctx = c.getContext('2d', { willReadFrequently: true });
  return ctx ? [c, ctx] : null;
}

/** The whole logo in a square (nothing cut off); clear ground kept when the file stays small. */
export async function logoFromFile(file: File): Promise<string> {
  const img = await pictureOf(file);
  if (!img || !img.width) return '';
  for (const size of [320, 220]) {
    for (const type of ['image/png', 'image/jpeg'] as const) {
      const made = canvasOf(size, size);
      if (!made) return '';
      const [c, ctx] = made;
      if (type === 'image/jpeg') {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, size, size);
      }
      const k = size / Math.max(img.width, img.height);
      ctx.drawImage(img, (size - img.width * k) / 2, (size - img.height * k) / 2, img.width * k, img.height * k);
      const out = c.toDataURL(type, 0.86);
      if (out.length <= 120_000) return out;
    }
  }
  return '';
}

/** Only the ink of a signature photographed on paper, cut close. '' when no writing was found. */
export async function signatureFromFile(file: File): Promise<string> {
  const img = await pictureOf(file);
  if (!img || !img.width) return '';
  const k = Math.min(1, 900 / Math.max(img.width, img.height));
  const made = canvasOf(img.width * k, img.height * k);
  if (!made) return '';
  const [c, ctx] = made;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(img, 0, 0, c.width, c.height);
  const d = ctx.getImageData(0, 0, c.width, c.height);
  const lum = new Float32Array(c.width * c.height);
  for (let i = 0; i < lum.length; i++) lum[i] = d.data[i * 4] * 0.299 + d.data[i * 4 + 1] * 0.587 + d.data[i * 4 + 2] * 0.114;
  const mask = inkMask(lum, c.width, c.height);
  const box = inkBox(mask, c.width, c.height);
  if (!box) return '';
  for (let i = 0; i < lum.length; i++) {
    // the ink keeps its own colour (a stamp may be red), only a little deeper
    for (let k2 = 0; k2 < 3; k2++) d.data[i * 4 + k2] = Math.round(d.data[i * 4 + k2] * 0.82);
    d.data[i * 4 + 3] = Math.round(mask[i] * 255);
  }
  ctx.putImageData(d, 0, 0);
  for (const max of [520, 360, 240]) {
    const s = Math.min(1, max / box.w);
    const cut = canvasOf(box.w * s, box.h * s);
    if (!cut) return '';
    cut[1].drawImage(c, box.x, box.y, box.w, box.h, 0, 0, cut[0].width, cut[0].height);
    const out = cut[0].toDataURL('image/png');
    if (out.length <= 110_000) return out;
  }
  return '';
}
