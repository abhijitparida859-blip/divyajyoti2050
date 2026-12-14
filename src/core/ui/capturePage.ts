// Draws one part of the page into a canvas, for PDFs and pictures. Use this, never html2canvas
// directly; it works around two of its faults:
//  • It finds the text baseline with a 1 × 1 picture that Tailwind turns into a block, and then
//    every line of text sits too low. `dj-page-capture` (index.css) undoes that while it draws.
//  • It paints the background of an inline-flex / inline-block box over block children such as a
//    logo. A `position: relative` in the copy it draws from gives the box its own layer.
import type { Options } from 'html2canvas';

let running = 0;

export function layerInlineBoxes(doc: Document, el: HTMLElement): void {
  const view = doc.defaultView;
  if (!view) return;
  el.querySelectorAll<HTMLElement>('*').forEach((box) => {
    const s = view.getComputedStyle(box);
    if (!/^inline-(flex|block|grid)$/.test(s.display) || s.position !== 'static' || !box.firstElementChild) return;
    // A child placed from an outer box would move
    if (Array.from(box.querySelectorAll('*')).some((c) => view.getComputedStyle(c).position === 'absolute')) return;
    box.style.position = 'relative';
  });
}

export async function capturePage(el: HTMLElement, options: Partial<Options> = {}): Promise<HTMLCanvasElement> {
  const { default: html2canvas } = await import('html2canvas');
  const root = document.documentElement;
  running++;
  root.classList.add('dj-page-capture');
  try {
    return await html2canvas(el, {
      logging: false,
      useCORS: true,
      ...options,
      onclone: async (doc, copy) => {
        await options.onclone?.(doc, copy);
        layerInlineBoxes(doc, copy);
      },
    });
  } finally {
    running--;
    if (running === 0) root.classList.remove('dj-page-capture');
  }
}
