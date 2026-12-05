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
