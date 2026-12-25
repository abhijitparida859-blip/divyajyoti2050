// ============================================================================
//  ZOOM LENS — hold a finger anywhere for a moment and a magnifying glass opens there,
//  on every page, sheet and book. It stays until the red switch on its handle is tapped;
//  opened in a book, it goes away with the book (the phone's back button closes both).
//  • Slide it by the glass or the handle; with the first hold the finger can slide on at once.
//  • The button on the rim (1.5× / 2× / 3×) or two fingers change how much it enlarges.
//  • A tap on the glass presses the thing that is seen there.
//  • Outside the glass the page works and scrolls as always.
//  Size, shape (round, or a long glass for a line of text) and off for good: Settings, and the settings of a
//  book. A book also has a button that opens it (askForLens). Mounted once in App.tsx.
// ============================================================================
import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Power } from 'lucide-react';
import { useI18n } from '../../localization/i18n';
import { startPageMirror, type PageMirror } from '../../core/ui/pageMirror';
import {
  LENS_ASKED,
  LENS_HOLD_MS,
  LENS_HOLD_SLOP,
  clampLensCentre,
  clampLensZoom,
  handleAngle,
  lensHalf,
  lensTransform,
  nextLensZoom,
  readLensSetting,
  saveLensSetting,
  throughLens,
  useLensOn,
  useLensSetting,
  wideHandleAngle,
} from '../../core/ui/zoomLens';

/** Places where a held finger already means something else. */
const NOT_HERE = 'input, textarea, select, [contenteditable="true"], [draggable="true"], [data-no-lens], [data-zoom-lens]';
const HANDLE = 92;
/** Handle of the long glass: short, so it covers little of the text below. */
const HANDLE_WIDE = 52;
const RIM = 9;
const HINT_KEY = 'divyajyoti_zoom_lens_hint_v1';

interface Pose {
  x: number;
  y: number;
  zoom: number;
  angle: number;
}

/** The glass is drawn outside <body>: the page copy inside it is never found by app code. */
function lensHost(): HTMLElement {
  let host = document.querySelector<HTMLElement>('html > [data-zoom-lens]');
  if (!host) {
    host = document.createElement('div');
    host.setAttribute('data-zoom-lens', '');
    document.documentElement.appendChild(host);
  }
  return host;
}

export const ZoomLens: React.FC = () => {
  const enabled = useLensOn();
  const [openAt, setOpenAt] = useState<{ x: number; y: number } | null>(null);
  /** The finger that opened the glass keeps sliding it until it is lifted. */
  const holdRef = useRef<{ id: number; dx: number; dy: number } | null>(null);
  const moveRef = useRef<((x: number, y: number) => void) | null>(null);
  const close = useCallback(() => setOpenAt(null), []);

  // The button of a book: open there, or put away when it is open
  useEffect(() => {
    const asked = (e: Event) => {
      const at = (e as CustomEvent<{ x: number; y: number }>).detail;
      setOpenAt((was) => (was ? null : at));
    };
    window.addEventListener(LENS_ASKED, asked);
    return () => window.removeEventListener(LENS_ASKED, asked);
  }, []);

  useEffect(() => {
    if (!enabled) {
      setOpenAt(null);
      return;
    }
    let timer = 0;
    let press: { id: number; x: number; y: number; target: Element } | null = null;
    let quiet = 0; // until when the click of the holding finger is ignored
    const drop = () => {
      window.clearTimeout(timer);
      press = null;
    };
    const stop = (e: Event) => {
      e.stopPropagation();
      if (e.cancelable) e.preventDefault();
    };
    const open = () => {
      if (!press) return;
      const { id, x, y, target } = press;
      press = null;
      holdRef.current = { id, dx: 0, dy: 0 };
      // Whatever began to drag under the finger lets go
      target.dispatchEvent(new PointerEvent('pointercancel', { bubbles: true, pointerId: id, clientX: x, clientY: y }));
      document.documentElement.classList.add('dj-lens-hold');
      window.getSelection()?.removeAllRanges();
      try {
        navigator.vibrate?.(18);
      } catch {
        /* no vibration */
      }
      setOpenAt({ x, y });
    };
    const down = (e: PointerEvent) => {
      drop();
      const target = e.target;
      if (!e.isPrimary || e.button !== 0 || holdRef.current || !(target instanceof Element) || target.closest(NOT_HERE)) return;
      if (document.querySelector('html > [data-zoom-lens] [data-lens-glass]')) return; // one glass is enough
      press = { id: e.pointerId, x: e.clientX, y: e.clientY, target };
      timer = window.setTimeout(open, LENS_HOLD_MS);
    };
    const move = (e: PointerEvent) => {
      const hold = holdRef.current;
      if (hold) {
        if (e.pointerId !== hold.id) return;
        moveRef.current?.(e.clientX, e.clientY);
        e.stopPropagation();
      } else if (press && Math.hypot(e.clientX - press.x, e.clientY - press.y) > LENS_HOLD_SLOP) drop();
    };
    const up = (e: PointerEvent) => {
      drop();
      if (!e.isTrusted || !holdRef.current || e.pointerId !== holdRef.current.id) return;
      holdRef.current = null;
      quiet = Date.now() + 350;
      document.documentElement.classList.remove('dj-lens-hold');
      e.stopPropagation();
    };
    const touch = (e: TouchEvent) => {
      if (e.touches.length > 1) drop();
      if (holdRef.current || Date.now() < quiet) stop(e);
    };
    const click = (e: Event) => {
      if (Date.now() < quiet && e.isTrusted) stop(e);
    };
    const menu = (e: Event) => {
      if (holdRef.current) stop(e);
    };
    window.addEventListener('pointerdown', down, true);
    window.addEventListener('pointermove', move, true);
    window.addEventListener('pointerup', up, true);
    window.addEventListener('pointercancel', up, true);
    window.addEventListener('scroll', drop, { capture: true, passive: true });
    window.addEventListener('touchmove', touch, { capture: true, passive: false });
    window.addEventListener('touchend', touch, { capture: true, passive: false });
    window.addEventListener('click', click, true);
    window.addEventListener('contextmenu', menu, true);
    return () => {
      drop();
      holdRef.current = null;
      document.documentElement.classList.remove('dj-lens-hold');
      window.removeEventListener('pointerdown', down, true);
      window.removeEventListener('pointermove', move, true);
      window.removeEventListener('pointerup', up, true);
      window.removeEventListener('pointercancel', up, true);
      window.removeEventListener('scroll', drop, true);
      window.removeEventListener('touchmove', touch, true);
      window.removeEventListener('touchend', touch, true);
      window.removeEventListener('click', click, true);
      window.removeEventListener('contextmenu', menu, true);
    };
  }, [enabled]);

  if (!openAt) return null;
  return createPortal(<Glass start={openAt} onClose={close} moveRef={moveRef} />, lensHost());
};

const Glass: React.FC<{
  start: { x: number; y: number };
  onClose: () => void;
  moveRef: React.MutableRefObject<((x: number, y: number) => void) | null>;
}> = ({ start, onClose, moveRef }) => {
  const { language, formatNumber } = useI18n();
  const L = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const zoomerRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const { size: wanted, shape, zoom: savedZoom } = useLensSetting();
  const [screen, setScreen] = useState(() => ({ vw: window.innerWidth, vh: window.innerHeight }));
  const { rx, ry } = lensHalf(screen.vw, screen.vh, wanted, shape);
  const wide = shape === 'wide';
  const arm = wide ? HANDLE_WIDE : HANDLE;
  const [zoom, setZoom] = useState(() => readLensSetting().zoom);
  const [hint, setHint] = useState(() => {
    try {
      return Number(localStorage.getItem(HINT_KEY) || 0) < 2;
    } catch {
      return false;
    }
  });
  const pose = useRef<Pose>({ ...start, zoom, angle: 45 });
  const pinch = useRef<{ d: number; zoom: number } | null>(null);
  // A book opened or closed under the glass: the page behind it is drawn (or not) again, so the copy is made afresh
  const [book, setBook] = useState(() => document.documentElement.dataset.djBookOpen);
  useEffect(() => {
    const inBook = Boolean(document.documentElement.dataset.djBookOpen);
    const mo = new MutationObserver(() => {
      const now = document.documentElement.dataset.djBookOpen;
      if (inBook && !now) onClose(); // its book was closed: it must not float over the page behind
      else setBook(now);
    });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-dj-book-open'] });
    return () => mo.disconnect();
  }, [onClose]);

  const place = useCallback(() => {
    const p = pose.current;
    const vw = document.documentElement.clientWidth;
    const vh = window.innerHeight;
    Object.assign(p, clampLensCentre(p.x, p.y, vw, vh));
    p.angle = wide ? wideHandleAngle({ y: p.y, vh, ry: ry + RIM, arm: arm + 12 }) : handleAngle({ x: p.x, y: p.y, vw, vh, reach: rx + RIM + arm, before: p.angle });
    if (rootRef.current) rootRef.current.style.transform = `translate(${p.x - rx}px, ${p.y - ry}px)`;
    if (zoomerRef.current) {
      zoomerRef.current.style.transform = lensTransform(p.x, p.y, rx, p.zoom, ry);
      zoomerRef.current.style.width = `${vw}px`;
      zoomerRef.current.style.height = `${vh}px`;
    }
    rootRef.current?.style.setProperty('--arm', `${p.angle}deg`);
  }, [rx, ry, wide, arm]);
  useLayoutEffect(place, [place]);

  // The hold that opened the glass goes on sliding it
  useEffect(() => {
    const from = { x: start.x, y: start.y };
    moveRef.current = (x, y) => {
      pose.current.x += x - from.x;
      pose.current.y += y - from.y;
      from.x = x;
      from.y = y;
      place();
    };
    return () => {
      moveRef.current = null;
    };
  }, [start, place, moveRef]);

  // ── The page inside the glass ──
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    // <body> passes these on; the glass lies outside it
    const from = window.getComputedStyle(document.body);
    const page = window.getComputedStyle(document.documentElement);
    const clear = (c: string) => c === 'transparent' || c === 'rgba(0, 0, 0, 0)';
    Object.assign(stage.style, {
      fontFamily: from.fontFamily,
      fontSize: from.fontSize,
      fontWeight: from.fontWeight,
      // as a ratio, so that smaller letters keep their own line height
      lineHeight: String(parseFloat(from.lineHeight) / parseFloat(from.fontSize) || 'normal'),
      letterSpacing: from.letterSpacing,
      color: from.color,
      backgroundColor: clear(from.backgroundColor) ? page.backgroundColor : from.backgroundColor,
    });
    const mirror: PageMirror = startPageMirror(stage);
    let timer = 0;
    let frame = 0;
    const paint = () => {
      const p = pose.current;
      mirror.paint({ left: p.x - rx / p.zoom, right: p.x + rx / p.zoom, top: p.y - ry / p.zoom, bottom: p.y + ry / p.zoom });
      timer = window.setTimeout(next, 110);
    };
    // Asked for between two frames, so it runs after the 3D scene has drawn: its picture is still there
    const next = () => {
      frame = window.requestAnimationFrame(paint);
    };
    next();
    return () => {
      window.clearTimeout(timer);
      window.cancelAnimationFrame(frame);
      mirror.stop();
    };
  }, [rx, ry, book]);

  useEffect(() => {
    const onResize = () => {
      setScreen({ vw: window.innerWidth, vh: window.innerHeight });
      place();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      onClose();
    };
    window.addEventListener('resize', onResize);
    window.addEventListener('keydown', onKey, true);
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('keydown', onKey, true);
    };
  }, [onClose, place]);

  useEffect(() => {
    if (!hint) return;
    try {
      localStorage.setItem(HINT_KEY, String(Number(localStorage.getItem(HINT_KEY) || 0) + 1));
    } catch {
      /* shown again next time */
    }
    const t = window.setTimeout(() => setHint(false), 6000);
    return () => window.clearTimeout(t);
  }, [hint]);

  const applyZoom = (z: number, save = true) => {
    const next = clampLensZoom(z);
    pose.current.zoom = next;
    setZoom(next);
    place();
    if (save) saveLensSetting({ zoom: next });
  };

  // Changed in the settings while the glass is open
  useEffect(() => {
    if (pinch.current || Math.abs(savedZoom - pose.current.zoom) < 0.01) return;
    pose.current.zoom = savedZoom;
    setZoom(savedZoom);
    place();
  }, [savedZoom, place]);

  // ── Fingers on the glass or the handle ──
  const fingers = useRef(new Map<number, { x: number; y: number }>());
  const tap = useRef<{ x: number; y: number; at: number; glass: boolean } | null>(null);
  const apart = () => {
    const [a, b] = Array.from(fingers.current.values());
    return Math.max(1, Math.hypot(a.x - b.x, a.y - b.y));
  };
  const onDown = (e: React.PointerEvent<HTMLElement>) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    tap.current = fingers.current.size === 1 ? { x: e.clientX, y: e.clientY, at: Date.now(), glass: e.currentTarget.hasAttribute('data-lens-glass') } : null;
    pinch.current = fingers.current.size === 2 ? { d: apart(), zoom: pose.current.zoom } : null;
  };
  const onMove = (e: React.PointerEvent<HTMLElement>) => {
    const was = fingers.current.get(e.pointerId);
    if (!was) return;
    const [dx, dy] = [e.clientX - was.x, e.clientY - was.y];
    was.x = e.clientX;
    was.y = e.clientY;
    if (tap.current && Math.hypot(e.clientX - tap.current.x, e.clientY - tap.current.y) > 8) tap.current = null;
    if (pinch.current && fingers.current.size === 2) applyZoom((pinch.current.zoom * apart()) / pinch.current.d, false);
    else if (!tap.current) {
      pose.current.x += dx;
      pose.current.y += dy;
      place();
    }
  };
  const onUp = (e: React.PointerEvent<HTMLElement>) => {
    fingers.current.delete(e.pointerId);
    if (pinch.current) {
      saveLensSetting({ zoom: pose.current.zoom });
      pinch.current = null;
    }
    const t = tap.current;
    tap.current = null;
    if (!t?.glass || e.type !== 'pointerup' || Date.now() - t.at > 350) return;
    // Press what is seen at this point of the glass
    const p = throughLens(e.clientX, e.clientY, pose.current.x, pose.current.y, pose.current.zoom);
    const under = document.elementsFromPoint(p.x, p.y).find((el) => !el.closest('[data-zoom-lens]'));
    const control = under?.closest<HTMLElement>('input, textarea, select');
    control?.focus();
    under?.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, clientX: p.x, clientY: p.y, view: window }));
  };
  const drag = { onPointerDown: onDown, onPointerMove: onMove, onPointerUp: onUp, onPointerCancel: onUp, style: { touchAction: 'none' as const } };
  const box = { width: rx * 2, height: ry * 2 };

  return (
    <div className="print:hidden" style={{ position: 'fixed', inset: 0, zIndex: 129000, pointerEvents: 'none' }}>
      <div ref={rootRef} data-testid="zoom-lens" className={`dj-lens ${wide ? 'dj-lens-wide' : ''}`} style={{ position: 'absolute', left: 0, top: 0, ...box }}>
        {/* Handle with the switch, and the zoom button on the other side of the rim */}
        <div className="dj-lens-arm">
          <div className="dj-lens-handle" {...drag} style={{ ...drag.style, height: arm, top: `calc(100% + ${RIM - 3}px)` }}>
            <span className="dj-lens-ferrule" />
            <button type="button" data-testid="zoom-lens-off" onClick={onClose} onPointerDown={(e) => e.stopPropagation()} aria-label={L('ଲେନ୍ସ ବନ୍ଦ କରନ୍ତୁ', 'लेंस बंद करें', 'Switch the lens off')} className="dj-lens-switch">
              <Power className="dj-lens-upright" strokeWidth={3} aria-hidden="true" />
            </button>
          </div>
        </div>
        <div
          data-lens-glass=""
          aria-hidden="true"
          {...drag}
          className="dj-lens-glass"
          style={{ ...drag.style, ...box }}
        >
          <div ref={zoomerRef} style={{ position: 'absolute', left: 0, top: 0, transformOrigin: '0 0' }}>
            <div ref={stageRef} className="dj-lens-stage" />
          </div>
          <span className="dj-lens-shine" />
        </div>
        <span className="dj-lens-rim" style={{ inset: -RIM }} />
        <div className="dj-lens-arm">
          <button
            type="button"
            data-testid="zoom-lens-power"
            onClick={() => applyZoom(nextLensZoom(zoom))}
            aria-label={L('କେତେ ବଡ଼ ଦେଖିବେ', 'कितना बड़ा दिखे', 'How much to enlarge')}
            className="dj-lens-badge"
          >
            <span className="dj-lens-upright">{formatNumber(Number(zoom.toFixed(1)))}×</span>
          </button>
        </div>
      </div>
      {hint && (
        <p role="status" className="dj-lens-hint" style={pose.current.y > window.innerHeight / 2 ? { top: 84 } : { bottom: 108 }}>
          {L('ଲେନ୍ସକୁ ଘୁଞ୍ଚାଇ ଦେଖନ୍ତୁ · ନାଲି ବଟନ୍‌ରେ ବନ୍ଦ ହେବ', 'लेंस को खिसकाकर देखें · लाल बटन से बंद होगा', 'Slide the lens around · the red button switches it off')}
        </p>
      )}
    </div>
  );
};

export default ZoomLens;
