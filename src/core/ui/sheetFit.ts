// ============================================================================
//  Fits every sheet of a report (Kundali, Milan) on its A4 page, for the screen and the PDF alike.
//  Too much on a page: it gets smaller. Free space: letters and graphs grow (up to 1.4x),
//  so there is no empty half page. The covers ('front' and 'cover') lay themselves out and only ever shrink.
//  Every step writes to all pages first and measures after, so the browser lays the book out
//  about ten times in all, not ten times per page (the full edition has more than 40 pages).
// ============================================================================
interface SheetNames {
  page: string;
  frame: string;
  /** The box that is scaled. */
  fit: string;
  /** The content inside it, when `fit` itself is stretched over the whole page. */
  inner?: string;
  footer: string;
  /** Class for a page with little on it: more air between the rows. */
  airy?: string;
}

const KUNDALI: SheetNames = {
  page: '.kundali-sheet-page',
  frame: '.kundali-page-border-frame',
  fit: '.kundali-page-content-fit',
  inner: '.kundali-page-inner',
  footer: '.kundali-page-footer',
  airy: 'kundali-page-spacious',
};
const MILAN: SheetNames = {
  page: '.milan-sheet-page',
  frame: '.milan-page-border-frame',
  fit: '.milan-page-content-fit',
  footer: '.footer-seal',
};

export const fitKundaliPages = (root: HTMLElement) => fitPages(Array.from(root.querySelectorAll<HTMLElement>(KUNDALI.page)), KUNDALI);
export const fitMilanPages = (pages: HTMLElement[]) => fitPages(pages, MILAN);

function fitPages(sheets: HTMLElement[], names: SheetNames): void {
  const pages = sheets.flatMap((pg) => {
    const frame = pg.querySelector<HTMLElement>(names.frame);
    const fit = pg.querySelector<HTMLElement>(names.fit);
    if (!frame || !fit) return [];
    const inner = (names.inner && pg.querySelector<HTMLElement>(names.inner)) || fit;
    const footer = pg.querySelector<HTMLElement>(names.footer);
    return [{ pg, frame, fit, inner, footer, cover: pg.dataset.pageId === 'cover' || pg.dataset.pageId === 'front', availH: 0, availW: 0, scale: 1 }];
  });
  const setScale = (fit: HTMLElement, k: number) => {
    fit.style.transform = k === 1 ? '' : `scale(${k.toFixed(4)})`;
    fit.style.width = k === 1 ? '' : `${(100 / k).toFixed(3)}%`;
  };

  pages.forEach(({ pg, fit }) => {
    if (names.airy) pg.classList.remove(names.airy);
    fit.style.transformOrigin = 'top left';
    fit.style.marginBottom = '';
    setScale(fit, 1);
  });

  // The front cover draws itself to the exact page size: it is never scaled.
  const live = pages.filter(({ pg, frame }) => pg.dataset.pageId !== 'front' && frame.clientHeight >= 250 && frame.clientWidth >= 250);
  const sparse = live.filter((p) => {
    const cs = window.getComputedStyle(p.frame);
    const padV = (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0);
    const padH = (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0);
    const footerH = p.footer ? p.footer.offsetHeight + 10 : 28;
    p.availH = Math.max(120, p.frame.clientHeight - padV - footerH);
    p.availW = Math.max(120, p.frame.clientWidth - padH);
    return !p.cover && p.inner.scrollHeight < p.availH * 0.8;
  });
  sparse.forEach(({ pg }) => names.airy && pg.classList.add(names.airy));

  // Too full: make it smaller. The second pass corrects for lines that wrap differently.
  const fitting = (p: (typeof live)[number]) =>
    Math.min(1, (p.availH - 4) / Math.max(1, p.fit.scrollHeight), (p.availW - 2) / Math.max(1, p.fit.scrollWidth));
  live.forEach((p) => {
    p.scale = fitting(p);
  });
  const tight = live.filter((p) => p.scale < 0.995);
  live.forEach((p) => {
    if (p.scale >= 0.995) p.scale = 1;
    setScale(p.fit, p.scale);
  });
  tight.forEach((p) => {
    p.scale = Math.min(p.scale, fitting(p));
  });
  tight.forEach((p) => setScale(p.fit, p.scale));
  const heights = tight.map((p) => p.fit.scrollHeight);
  tight.forEach((p, i) => {
    p.fit.style.marginBottom = `-${Math.ceil(heights[i] * (1 - p.scale))}px`;
  });

  // Free space: bigger letters and graphs (up to 1.4x) instead of an empty half page.
  const growing = live
    .filter((p) => !p.cover && p.inner.scrollHeight * p.scale < p.availH * 0.985)
    .map((p) => ({ p, lo: p.scale, hi: 1.4, k: 1.4, best: p.scale }));
  for (let round = 0; round < 6; round++) {
    growing.forEach((g) => {
      g.p.fit.style.marginBottom = '';
      setScale(g.p.fit, g.k);
    });
    const fits = growing.map(({ p, k }) => p.inner.scrollHeight * k <= p.availH - 8 && p.inner.scrollWidth * k <= p.availW + 1);
    growing.forEach((g, i) => {
      if (fits[i]) g.lo = g.best = g.k;
      else g.hi = g.k;
      g.k = fits[i] && g.k === 1.4 ? 1.4 : (g.lo + g.hi) / 2;
    });
  }
  growing.forEach(({ p, best }) => setScale(p.fit, best));
  // A page that stays below full size takes less room than its layout box: without this the footer slips off the sheet.
  const grown = growing.map(({ p }) => p.fit.scrollHeight);
  growing.forEach(({ p, best }, i) => {
    p.fit.style.marginBottom = best < 1 ? `-${Math.ceil(grown[i] * (1 - best))}px` : '';
  });
}
