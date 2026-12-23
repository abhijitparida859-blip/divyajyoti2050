// Divya Nagari on the screen: the 3D city (or its still pictures) with real buttons over the islands
// and over the things, so every service has its name, is reachable by a screen reader and by keyboard.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { Language } from '../../../localization/i18n';
import { localDigits } from '../../../core/daily/dailyCommon';
import type { NavTab } from '../navTab';
import { SEVA_GROUPS, thingPicture, type SevaItem } from '../SevaMenu';
import type { SevaIconId } from '../SevaIcons';
import type { City } from './city';
import { isleSpots, overviewBounds, planFor, thingSpots, toPx, type Box, type Shape } from './plan';
import type { ThingId } from './things';

/** The whole city as a picture, made from the 3D scene (scripts/nagari-art). */
const CITY_PICTURE: Record<Shape, Record<'day' | 'night', string>> = {
  tall: { day: '/textures/nagari/city-tall-day.webp', night: '/textures/nagari/city-tall-night.webp' },
  wide: { day: '/textures/nagari/city-wide-day.webp', night: '/textures/nagari/city-wide-night.webp' },
};
const IDS = SEVA_GROUPS.map((g) => g.items.map((i) => i.icon));
const COUNTS = IDS.map((l) => l.length);

/** Pictures instead of 3D: "Lite", a weak phone, or a user who wants no motion. */
export const wantsPictures = (): boolean => {
  if (typeof document === 'undefined') return true;
  const d = document.documentElement.dataset;
  return d.djMotion === 'calm' || d.dj3d === 'lite' || (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);
};

interface Props {
  language: Language;
  night: boolean;
  /** Opened island, or null for the whole city. */
  focus: number | null;
  onFocus: (i: number | null) => void;
  activeTab: NavTab;
  onOpen: (item: SevaItem) => void;
  /** px covered above and below. */
  top: number;
  bottom: number;
}

export const NagariMap: React.FC<Props> = ({ language, night, focus, onFocus, activeTab, onOpen, top, bottom }) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const cityRef = useRef<City | null>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [live, setLive] = useState(false);
  const box: Box = useMemo(() => ({ ...size, top, bottom }), [size, top, bottom]);
  const plan = useMemo(() => planFor(box, COUNTS), [box]);
  const ready = size.w > 0;
  // On a small phone with large letters the names need the room of the numbers
  const rem = ready ? parseFloat(getComputedStyle(document.documentElement).fontSize) || 16 : 16;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => setSize((s) => (s.w === el.clientWidth && s.h === el.clientHeight ? s : { w: el.clientWidth, h: el.clientHeight }));
    read();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // The 3D city comes when its code is there; until then, and whenever it fails, the pictures stay
  const latest = useRef({ plan, box, focus });
  latest.current = { plan, box, focus };
  const shape = plan.shape;
  useEffect(() => {
    if (!ready || wantsPictures()) return;
    let off = false;
    let city: City | null = null;
    const end = () => {
      city?.dispose();
      if (cityRef.current === city) cityRef.current = null;
      city = null;
      setLive(false);
    };
    // The page is drawn first, the city is built after it
    const timer = window.setTimeout(() => {
      import('./city')
        .then(({ City: Make }) => {
          if (off || !ref.current) return;
          const now = latest.current;
          city = new Make(now.plan, IDS as ThingId[][], night);
          city.onLost = end;
          city.fit(now.plan, now.box);
          city.look(now.focus, false);
          ref.current.prepend(city.canvas);
          cityRef.current = city;
          setLive(true);
        })
        .catch(end);
    }, 60);
    return () => {
      off = true;
      window.clearTimeout(timer);
      end();
    };
  }, [ready, night, shape]);

  useEffect(() => {
    cityRef.current?.fit(plan, box);
  }, [plan, box, live]);
  useEffect(() => {
    cityRef.current?.look(focus);
  }, [focus]);

  // A swipe on an open island goes to the next one
  const start = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false);
  const onUp = (e: React.PointerEvent) => {
    const s = start.current;
    start.current = null;
    if (!s || focus === null) return;
    const dx = e.clientX - s.x;
    if (Math.abs(dx) < 56 || Math.abs(dx) < Math.abs(e.clientY - s.y) * 1.4) return;
    swiped.current = true;
    onFocus((focus + (dx < 0 ? 1 : COUNTS.length - 1)) % COUNTS.length);
  };

  const picture = overviewBounds(plan.shape);
  const corner = toPx(plan.overview, box, picture.u0, 0, 0).x;
  const unit = plan.overview.unit;
  const mid = box.top + (box.h - box.top - box.bottom) / 2;
  const view = focus === null ? null : plan.views[focus];
  const centre = view && toPx(view.cam, box, 0, 0, 0);

  return (
    <div
      ref={ref}
      data-testid="nagari-map"
      data-live={live || undefined}
      className="absolute inset-0 overflow-hidden"
      style={{ touchAction: 'none' }}
      onPointerDown={(e) => {
        start.current = { x: e.clientX, y: e.clientY };
        swiped.current = false;
      }}
      onPointerUp={onUp}
      onPointerCancel={() => { start.current = null; }}
      onClickCapture={(e) => {
        if (swiped.current) e.stopPropagation();
        swiped.current = false;
      }}
    >
      {ready && !live && focus === null && (
        <img
          src={CITY_PICTURE[plan.shape][night ? 'night' : 'day']}
          alt=""
          draggable={false}
          className="absolute max-w-none"
          style={{ left: corner, top: mid - (picture.v1 - plan.overview.v) * unit, width: (picture.u1 - picture.u0) * unit, height: (picture.v1 - picture.v0) * unit }}
        />
      )}
      {view && centre && !live && (
        <span
          aria-hidden="true"
          className="dj-nagari-isle absolute"
          style={{ left: centre.x - view.rx * view.cam.unit, top: centre.y - view.rz * 0.69 * view.cam.unit, width: 2 * view.rx * view.cam.unit, height: 2 * view.rz * 0.69 * view.cam.unit }}
        />
      )}
      {ready && focus === null && (
        <div key="city" className="dj-nagari-names absolute inset-0">
          {isleSpots(plan, box).map((s, i) => (
            <button
              key={SEVA_GROUPS[i].id}
              type="button"
              data-testid={`seva-chip-${SEVA_GROUPS[i].id}`}
              data-seva-group={SEVA_GROUPS[i].id}
              onClick={() => onFocus(i)}
              className="absolute flex items-end justify-center rounded-[50%] cursor-pointer active:scale-[0.98]"
              style={s}
            >
              <span className="dj-seva-pill -mb-3 whitespace-nowrap rounded-2xl px-3 py-1 text-center text-[min(0.9375rem,4.3vw)] font-bold leading-tight shadow-[0_3px_9px_rgba(0,0,0,0.35)]">
                {SEVA_GROUPS[i].title[language]}
                {s.height > 4.8 * Math.min(rem, 18) && <span className="block text-[0.8em] font-semibold">{localDigits(language, COUNTS[i])} {language === 'or' ? 'ସେବା' : language === 'hi' ? 'सेवाएँ' : 'services'} ›</span>}
              </span>
            </button>
          ))}
        </div>
      )}
      {ready && view && focus !== null && (
        <div key={SEVA_GROUPS[focus].id} data-testid={`nagari-isle-${SEVA_GROUPS[focus].id}`} className="dj-nagari-names absolute inset-0">
          {thingSpots(view, IDS[focus] as SevaIconId[], box).map((s, i) => {
            const item = SEVA_GROUPS[focus].items[i];
            const here = !item.target && !item.action && !item.calendarScreen && item.tab === activeTab;
            return (
              <button
                key={s.id}
                type="button"
                data-testid={`seva-tile-${s.id}`}
                aria-current={here ? 'page' : undefined}
                onClick={() => onOpen(item)}
                className="absolute flex flex-col items-center justify-start cursor-pointer rounded-3xl active:scale-[0.96]"
                style={{ left: s.left, top: s.top, width: s.width, minHeight: s.height }}
              >
                <span aria-hidden="true" className="relative block w-full shrink-0" style={{ height: s.label }}>
                  {!live && <img src={thingPicture(s.id)} alt="" draggable={false} className="absolute bottom-0 left-1/2 max-w-none -translate-x-1/2" style={{ width: 3.9 * view.cam.unit }} />}
                </span>
                <span className={`relative max-w-full rounded-xl px-2 py-0.5 text-center text-[0.8125rem] font-bold leading-tight shadow-[0_2px_6px_rgba(0,0,0,0.28)] ${here ? 'bg-dj-accent text-dj-on-accent' : 'dj-nagari-name'}`}>
                  {item.label[language]}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
