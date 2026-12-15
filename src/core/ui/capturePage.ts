// Draws one part of the page into a canvas, for PDFs and pictures. Use this, never html2canvas
// directly; it works around two of its faults:
//  • It finds the text baseline with a 1 × 1 picture that Tailwind turns into a block, and then
//    every line of text sits too low. `dj-page-capture` (index.css) undoes that while it draws.
//  • It paints the background of an inline-flex / inline-block box over block children such as a
//    logo. A `position: relative` in the copy it draws from gives the box its own layer.
//  • With any letter-spacing it draws text one piece at a time, and Odia / Hindi joined letters
//    (ନ୍ଦ୍ର, ब्दु) fall apart. Indian-script text is drawn with no letter-spacing.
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

const INDIC = /[\u0900-\u0DFF]/;

/** Removes letter-spacing from every box whose own text is in an Indian script (copy only). */
export function clearIndicLetterSpacing(doc: Document, el: HTMLElement): void {
  const view = doc.defaultView;
  if (!view) return;
  const boxes = [el, ...Array.from(el.querySelectorAll<HTMLElement>('*'))];
  for (const box of boxes) {
    const ownText = Array.from(box.childNodes).some((n) => n.nodeType === 3 && INDIC.test(n.nodeValue || ''));
    if (!ownText) continue;
    const ls = view.getComputedStyle(box).letterSpacing;
    if (ls && ls !== 'normal' && parseFloat(ls) !== 0) box.style.letterSpacing = '0px';
  }
}

/**
 * html2canvas copies the whole document for every picture: 40 pages of a book are copied 40 times.
 * This leaves out everything that is not on the way to `el`. The neighbours stay as empty boxes
 * (so :nth-child rules still hold), and so does every <style> of the page.
 */
export function outsideOf(el: HTMLElement): (node: Element) => boolean {
  const keep = new Set<Node>();
  document.body.querySelectorAll('style, link').forEach((s) => {
    for (let n: Node | null = s; n; n = n.parentNode) keep.add(n);
  });
  return (node) => {
    if (keep.has(node) || !document.body.contains(node)) return false;
    const parent = node.parentNode;
    return !!parent && !parent.contains(el) && !el.contains(node);
  };
}

export async function capturePage(el: HTMLElement, options: Partial<Options> = {}): Promise<HTMLCanvasElement> {
  const { default: html2canvas } = await import('html2canvas');
  const root = document.documentElement;
  running++;
  root.classList.add('dj-page-capture');
  const outside = outsideOf(el);
  try {
    return await html2canvas(el, {
      logging: false,
      useCORS: true,
      ...options,
      ignoreElements: (node) => outside(node) || !!options.ignoreElements?.(node),
      onclone: async (doc, copy) => {
        await options.onclone?.(doc, copy);
        layerInlineBoxes(doc, copy);
        clearIndicLetterSpacing(doc, copy);
      },
    });
  } finally {
    running--;
    if (running === 0) root.classList.remove('dj-page-capture');
  }
}
