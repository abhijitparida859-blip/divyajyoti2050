// The shrine of a state as a picture for an SVG <image> (Kundali "Janm ka Aakash", Milan "Deep Setu").
import { drawLandmark, LANDMARK_BASE } from './landmarks';
import { STATE_LOOKS } from './stateLooks';

/** The shrine of a state as a picture for an <image>; drawings of the app are painted once. */
const drawn = new Map<string, string>();
export function shrineOf(stateEn: string | undefined): { href: string; ratio: number } | null {
  const look = stateEn ? STATE_LOOKS[stateEn] : undefined;
  if (!look) return null;
  if ('picture' in look.art) return { href: look.art.picture, ratio: 1.15 };
  if (typeof document === 'undefined') return null;
  const id = look.art.drawing;
  if (!drawn.has(id)) {
    const canvas = document.createElement('canvas');
    canvas.width = 408;
    canvas.height = 300;
    const c = canvas.getContext('2d');
    if (!c || !LANDMARK_BASE[id]) return null;
    drawLandmark(c, id, 204, 300, 286);
    drawn.set(id, canvas.toDataURL('image/png'));
  }
  return { href: drawn.get(id)!, ratio: 1.36 };
}
