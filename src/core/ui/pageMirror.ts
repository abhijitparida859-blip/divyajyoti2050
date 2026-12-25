// ============================================================================
//  PAGE MIRROR — a live copy of everything on the screen, for the zoom lens.
//  The page is copied once when the lens opens. After that only what changes is
//  changed in the copy (a ticking clock, a new sheet, a scrolled list), and the
//  3D / canvas pictures are painted over a few times a second.
//  The copy lies outside <body>, so app code never finds it by mistake.
// ============================================================================

const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'LINK', 'NOSCRIPT', 'TEMPLATE', 'IFRAME', 'OBJECT', 'EMBED']);
/** `name` would let a copied radio button switch off the real one. */
const SKIP_ATTRS = ['id', 'name', 'for', 'autofocus', 'autoplay', 'data-testid', 'aria-live', 'role'];
/** Full-size sheets that lie outside the screen for printing. */
const SKIP_SELECTOR = '.dj-book-source, [id$="offscreen-print-wrapper"]';

export interface PageMirror {
  /** Repaint the canvases that lie inside this part of the screen. */
  paint: (area: { left: number; top: number; right: number; bottom: number }) => void;
  stop: () => void;
}

export function startPageMirror(stage: HTMLElement): PageMirror {
  const copies = new WeakMap<Node, Node>();
  const canvases = new Set<HTMLCanvasElement>();
  let scrolled: Element[] = [];
  /** Far above or below the screen: only an empty box of the same height until it comes near. */
  const far = new Set<HTMLElement>();
  const isFar = (el: Element) => {
    const r = el.getBoundingClientRect();
    return r.height > 0 && (r.bottom < -window.innerHeight || r.top > 2 * window.innerHeight);
  };

  const copy = (node: Node): Node | null => {
    if (node.nodeType === Node.TEXT_NODE) {
      const text = node.cloneNode(false);
      copies.set(node, text);
      return text;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return null;
    const el = node as HTMLElement;
    if (SKIP_TAGS.has(el.tagName) || el.matches(SKIP_SELECTOR)) return null;
    const twin = el.cloneNode(false) as HTMLElement;
    for (const a of SKIP_ATTRS) twin.removeAttribute(a);
    copies.set(el, twin);
    if (el instanceof HTMLCanvasElement) canvases.add(el);
    else if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement) {
      twin.setAttribute('tabindex', '-1');
    } else if (el instanceof HTMLImageElement) twin.removeAttribute('loading');
    else if (el instanceof HTMLVideoElement || el instanceof HTMLAudioElement) twin.removeAttribute('src');
    // Under an open book the page itself is not drawn (index.css): nothing of it is needed in the glass.
    if (el.tagName === 'MAIN' && document.documentElement.dataset.djBookOpen) return twin;
    if (el.scrollTop || el.scrollLeft) scrolled.push(el);
    if (el instanceof HTMLElement && el.childElementCount > 0 && isFar(el)) {
      far.add(el);
      Object.assign(twin.style, { height: `${el.offsetHeight}px`, minHeight: '0', boxSizing: 'border-box', overflow: 'hidden' });
      return twin;
    }
    for (let child = el.firstChild; child; child = child.nextSibling) {
      const c = copy(child);
      if (c) twin.appendChild(c);
    }
    copyValue(el);
    return twin;
  };

  const copyValue = (el: Node) => {
    const twin = copies.get(el);
    if (el instanceof HTMLInputElement && twin instanceof HTMLInputElement) {
      if (el.type === 'file') return;
      twin.value = el.value;
      twin.checked = el.checked;
    } else if (el instanceof HTMLTextAreaElement && twin instanceof HTMLTextAreaElement) twin.value = el.value;
    else if (el instanceof HTMLSelectElement && twin instanceof HTMLSelectElement) twin.selectedIndex = el.selectedIndex;
  };

  /** Scroll positions can only be set once the copy has a size. */
  const copyScroll = (el: Element) => {
    const twin = copies.get(el);
    if (twin instanceof Element) {
      twin.scrollTop = el.scrollTop;
      twin.scrollLeft = el.scrollLeft;
    }
  };
  const copyPageScroll = () => {
    stage.scrollTop = window.scrollY;
    stage.scrollLeft = window.scrollX;
  };
  const bringNear = () => {
    far.forEach((el) => {
      if (el.isConnected && isFar(el)) return;
      far.delete(el);
      const twin = copies.get(el) as HTMLElement | undefined;
      if (!twin || !el.isConnected) return;
      twin.setAttribute('style', el.getAttribute('style') ?? '');
      for (let child = el.firstChild; child; child = child.nextSibling) {
        const c = copy(child);
        if (c) twin.appendChild(c);
      }
    });
    settle();
  };
  const settle = () => {
    scrolled.forEach(copyScroll);
    scrolled = [];
  };

  // ── First copy ──
  const body = document.body;
  const page = document.createElement('div');
  page.className = body.className;
  page.style.minHeight = '100%';
  copies.set(body, page);
  for (let child = body.firstChild; child; child = child.nextSibling) {
    const c = copy(child);
    if (c) page.appendChild(c);
  }
  stage.replaceChildren(page);
  copyPageScroll();
  settle();

  // ── What changes later ──
  const observer = new MutationObserver((records) => {
    for (const r of records) {
      const twin = copies.get(r.target);
      if (!twin || (far.has(r.target as HTMLElement) && r.type !== 'characterData')) continue;
      if (r.type === 'characterData') {
        (twin as Text).data = (r.target as Text).data;
      } else if (r.type === 'attributes') {
        const name = r.attributeName as string;
        if (r.target === body || SKIP_ATTRS.includes(name)) continue;
        const value = (r.target as Element).getAttribute(name);
        if (value === null) (twin as Element).removeAttribute(name);
        else if (name !== 'src' || !(r.target instanceof HTMLMediaElement)) (twin as Element).setAttribute(name, value);
        copyValue(r.target);
      } else {
        r.removedNodes.forEach((n) => {
          const old = copies.get(n);
          if (old && old.parentNode === twin) twin.removeChild(old);
        });
        r.addedNodes.forEach((n) => {
          if (n.parentNode !== r.target) return; // moved on or gone again
          const old = copies.get(n);
          old?.parentNode?.removeChild(old);
          const c = copy(n);
          if (!c) return;
          let next = n.nextSibling;
          while (next && copies.get(next)?.parentNode !== twin) next = next.nextSibling;
          twin.insertBefore(c, next ? (copies.get(next) as Node) : null);
        });
      }
    }
    settle();
  });
  observer.observe(body, { subtree: true, childList: true, attributes: true, characterData: true });

  const onScroll = (e: Event) => {
    if (e.target === document) copyPageScroll();
    else if (e.target instanceof Element) copyScroll(e.target);
    bringNear();
  };
  const onInput = (e: Event) => copyValue(e.target as Node);
  document.addEventListener('scroll', onScroll, { capture: true, passive: true });
  document.addEventListener('input', onInput, true);

  return {
    paint: (area) => {
      canvases.forEach((from) => {
        const to = copies.get(from);
        if (!from.isConnected) canvases.delete(from);
        if (!from.isConnected || !(to instanceof HTMLCanvasElement) || !from.width || !from.height) return;
        const r = from.getBoundingClientRect();
        if (r.right < area.left || r.left > area.right || r.bottom < area.top || r.top > area.bottom) return;
        if (to.width !== from.width || to.height !== from.height) {
          to.width = from.width;
          to.height = from.height;
        }
        const ctx = to.getContext('2d');
        if (!ctx) return;
        ctx.clearRect(0, 0, to.width, to.height);
        ctx.drawImage(from, 0, 0);
      });
    },
    stop: () => {
      observer.disconnect();
      document.removeEventListener('scroll', onScroll, true);
      document.removeEventListener('input', onInput, true);
      stage.replaceChildren();
    },
  };
}
