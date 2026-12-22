// The QR code as a picture for the gallery: someone with one phone cannot scan their own screen,
// but every payment app can read a code from a saved picture.
import { generateQrMatrix } from '../../core/qr/offlineQrGenerator';

export interface SupportCardWords {
  title: string;
  amount: string | null;
  name: string;
  upiId: string;
  foot: string;
}

const FONT = '"Outfit", "Noto Sans Oriya", "Noto Sans Devanagari", sans-serif';

export async function drawSupportQrCard(link: string, words: SupportCardWords): Promise<string | null> {
  const matrix = generateQrMatrix(link);
  if (!matrix.length) return null;
  try {
    await document.fonts?.ready;
  } catch {
    /* the phone's own letters are used */
  }
  const W = 1080, H = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext('2d');
  if (!c) return null;
  const bg = c.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#0d1238');
  bg.addColorStop(0.6, '#3a2465');
  bg.addColorStop(1, '#7a3553');
  c.fillStyle = bg;
  c.fillRect(0, 0, W, H);
  c.strokeStyle = '#f0c15a';
  c.lineWidth = 6;
  c.strokeRect(36, 36, W - 72, H - 72);

  c.textAlign = 'center';
  c.textBaseline = 'middle';
  /** One line, made smaller until it fits. */
  const line = (text: string, y: number, size: number, colour: string, weight = 700) => {
    let s = size;
    do {
      c.font = `${weight} ${s}px ${FONT}`;
      s -= 2;
    } while (c.measureText(text).width > W - 160 && s > 24);
    c.fillStyle = colour;
    c.fillText(text, W / 2, y);
  };
  line(words.title, 130, 60, '#ffe3a1');
  if (words.amount) line(words.amount, 222, 76, '#ffffff', 800);

  const box = 720, x0 = (W - box) / 2, y0 = 286;
  c.fillStyle = '#ffffff';
  c.fillRect(x0, y0, box, box);
  const quiet = 4;
  const cell = Math.floor(box / (matrix.length + quiet * 2));
  const off = Math.floor((box - cell * matrix.length) / 2);
  c.fillStyle = '#000000';
  matrix.forEach((row, r) => row.forEach((on, k) => on && c.fillRect(x0 + off + k * cell, y0 + off + r * cell, cell, cell)));

  line(words.name, 1078, 50, '#ffffff');
  line(words.upiId, 1150, 44, '#ffe3a1', 600);
  line(words.foot, 1238, 34, '#e9dcf5', 500);
  return canvas.toDataURL('image/png');
}
