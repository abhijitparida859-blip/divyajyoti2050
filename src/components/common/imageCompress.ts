import { findPhotoFocus, type PhotoFocus } from '../../core/photo/photoFocus';

/**
 * Compresses and center-crops a user-selected image file into a compact
 * square JPEG Data URL safe for persistent localStorage & quick UI avatars.
 */
export async function compressProfilePhotoFile(
  file: File,
  targetSize = 240,
  maxDataUrlBytes = 160_000
): Promise<string | undefined> {
  if (typeof document === 'undefined' || !file) return undefined;
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = targetSize;
        canvas.height = targetSize;
        const ctx = canvas.getContext('2d');
        if (!ctx) return resolve(undefined);
        const sMin = Math.min(img.width || 1, img.height || 1);
        const sx = ((img.width || sMin) - sMin) / 2;
        const sy = ((img.height || sMin) - sMin) / 2;
        ctx.drawImage(img, sx, sy, sMin, sMin, 0, 0, targetSize, targetSize);

        for (const q of [0.84, 0.72, 0.58]) {
          const out = canvas.toDataURL('image/jpeg', q);
          if (out.length <= maxDataUrlBytes) {
            resolve(out);
            return;
          }
        }
        resolve(canvas.toDataURL('image/jpeg', 0.48));
      };
      img.onerror = () => resolve(undefined);
      img.src = String(reader.result || '');
    };
    reader.onerror = () => resolve(undefined);
    reader.readAsDataURL(file);
  });
}

/** Where to cut a square out of a photo: round the faces with room to spare, else round its liveliest part. */
export function squareRound(w: number, h: number, focus: PhotoFocus): { x: number; y: number; side: number } {
  const whole = Math.min(w, h);
  const part = Math.max(focus.w * w, focus.h * h) * 1.45;
  const side = focus.kind === 'face' ? Math.min(whole, Math.max(part, whole * 0.35)) : whole;
  const at = (middle: number, size: number) => Math.min(Math.max(middle - side / 2, 0), size - side);
  return { x: at((focus.x + focus.w / 2) * w, w), y: at((focus.y + focus.h / 2) * h, h), side };
}

/** The user's own photo as a square JPEG for a round frame; undefined when the file is no picture. */
export async function facePhotoFromFile(file: File, size = 420, mostChars = 200_000): Promise<string | undefined> {
  if (typeof document === 'undefined' || !file) return undefined;
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const cut = squareRound(img.naturalWidth, img.naturalHeight, await findPhotoFocus(img));
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, size, size);
    ctx.drawImage(img, cut.x, cut.y, cut.side, cut.side, 0, 0, size, size);
    for (const q of [0.88, 0.76, 0.62, 0.48]) {
      const out = canvas.toDataURL('image/jpeg', q);
      if (out.length <= mostChars) return out;
    }
    return undefined;
  } catch {
    return undefined;
  } finally {
    URL.revokeObjectURL(url);
  }
}
