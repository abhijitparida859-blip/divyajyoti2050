// Look "Him Sarovar": the Moon rises and fills with the in-breath, sinks with the out-breath, and the water
// carries the breath away in rings. The road of the sankalpa goes up the mountain, one step for one day.
import React, { useEffect, useRef } from 'react';
import { breathLevel } from '../../../core/meditation/breathRun';
import { alongPath } from '../../../core/meditation/dhyanLook';
import { getSafePixelRatio } from '../../../core/ui/appearance';
import { useBreathLoop } from './breathLoop';
import { SarovarPainter } from './sarovarPainter';
import type { JourneyProps, SceneProps } from './lookTypes';

export const SarovarScene: React.FC<SceneProps> = ({ read, paused, elongation, shore = 0 }) => {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const painter = useRef<SarovarPainter | null>(null);
  const again = useRef<() => void>(() => {});
  const live = Boolean(read);
  useEffect(() => {
    if (!ref.current) return;
    painter.current = new SarovarPainter(ref.current, 'dusk', () => again.current());
    return () => {
      painter.current = null;
    };
  }, []);
  const paint = useRef({ t: 0, still: false });
  useBreathLoop(
    ref,
    (now, t, still) => {
      const c = ref.current;
      const p = painter.current;
      if (!c || !p || !shore) return;
      paint.current = { t, still };
      const w = c.clientWidth;
      const h = c.clientHeight;
      if (!w || !h) return;
      p.resize(w, h, Math.min(shore, h), getSafePixelRatio(1.75, 1.25));
      const level = live ? breathLevel(now.kind, now.progress) : 0;
      const out = live && now.kind === 'exhale' ? now.progress : null;
      const size = Math.min(1.4, shore / 420);
      const f = () =>
        p.draw({
          moonX: w / 2,
          moonY: live ? shore * (0.46 - 0.2 * level) : shore * 0.315,
          moonR: (live ? 30 + 20 * level : 27) * size,
          elongation: live ? 42 + 138 * level : elongation,
          glow: live ? 0.4 + 0.5 * level : 0.12 + 0.6 * (0.5 - 0.5 * Math.cos((elongation * Math.PI) / 180)),
          rings: out,
          t: still ? 0 : t,
        });
      again.current = f;
      f();
    },
    { read, paused, fps: live ? 26 : 14, redraw: `${shore}:${Math.round(elongation)}` },
  );
  return <canvas ref={ref} aria-hidden="true" className="absolute inset-0 block h-full w-full" />;
};

/** The road, in parts of the picture's width; y counts from the shore. */
const ROAD: [number, number][] = (
  [[62, 494], [104, 486], [150, 482], [198, 478], [240, 468], [270, 452], [252, 436], [214, 428], [176, 420], [146, 406], [160, 390], [196, 382], [228, 374], [240, 358], [214, 346], [186, 336], [176, 320], [194, 308], [206, 296], [196, 282], [186, 268]] as [number, number][]
).map(([x, y]) => [x, 296 + (y - 268) * 0.885 - 505]);

export const SarovarJourney: React.FC<JourneyProps> = ({ target, done, label, elongation }) => {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const p = new SarovarPainter(c, 'night', () => fit());
    const fit = () => {
      const w = c.clientWidth;
      const h = c.clientHeight;
      if (!w || !h) return;
      p.resize(w, h, (h * 330) / 400, getSafePixelRatio(2, 1.5));
      p.draw({ moonX: w * 0.84, moonY: h * 0.17, moonR: w * 0.06, elongation, glow: 0.5, rings: null, t: 0 });
    };
    fit();
    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(fit) : null;
    ro?.observe(c);
    return () => ro?.disconnect();
  }, [elongation]);
  const at = alongPath(ROAD, target).map(([x, y]) => [x, 330 + y] as const);
  const d = (list: readonly (readonly [number, number])[]) => `M${list.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('L')}`;
  const small = target > 21;
  const top = at[at.length - 1];
  return (
    <div data-testid="dhyana-journey-picture" role="img" aria-label={label} className="relative -mx-3 aspect-[360/400] overflow-hidden sm:mx-0 sm:rounded-3xl">
      <canvas ref={ref} className="absolute inset-0 block h-full w-full" />
      <svg viewBox="0 0 360 400" className="absolute inset-0 h-full w-full" aria-hidden="true">
        <path d={d(at)} fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="2" strokeDasharray="2 6" strokeLinecap="round" />
        {done > 1 && <path d={d(at.slice(0, done))} fill="none" stroke="#ffcf7a" strokeWidth="3" strokeLinecap="round" />}
        {at.map(([x, y], i) => {
          const on = i < done;
          const last = i === at.length - 1;
          const r = on ? (small ? 4.2 : 6) : last ? 7 : small ? 2.8 : 4.5;
          return (
            <g key={i}>
              {on && <circle cx={x} cy={y} r={small ? 8 : 13} fill="#ffb84a" opacity=".28" />}
              <circle cx={x} cy={y} r={r} fill={on ? '#ffd68a' : last ? '#ff8a4a' : '#1d2a66'} stroke="#fff" strokeWidth={small ? 1.1 : 1.5} />
            </g>
          );
        })}
        <path d={`M${top[0]} ${top[1] - 6}v-34l25 9-25 9`} fill="#ff7a3a" stroke="#fff" strokeWidth="1.5" strokeLinejoin="round" />
      </svg>
    </div>
  );
};
