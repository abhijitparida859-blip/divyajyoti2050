// Look "Pran Yogi": the body shows where the breath goes. Light on it follows the practice: which nostril,
// how full the lungs are, when to hold.
import React, { useRef } from 'react';
import { airWay, breathLevel } from '../../../core/meditation/breathRun';
import { alongPath } from '../../../core/meditation/dhyanLook';
import { useBreathLoop } from './breathLoop';
import { Air, CENTRES, Channels, Centres, FIG_H, FIG_W, Figure, Hum, LEFT, MouthAir, RIGHT, Rings, Throat, channelPath } from './YogiFigure';
import type { JourneyProps, SceneProps } from './lookTypes';

const C = FIG_W / 2;
const show = (el: Element | null, a: number) => el?.setAttribute('opacity', a.toFixed(3));

export const YogiScene: React.FC<SceneProps> = ({ read, programId, paused }) => {
  const host = useRef<SVGSVGElement | null>(null);
  const air = useRef<(SVGGElement | null)[]>([]);
  const way = useRef<(SVGGElement | null)[]>([]);
  const halo = useRef<(SVGCircleElement | null)[]>([]);
  const parts = useRef<(SVGEllipseElement | null)[]>([]);
  const light = useRef<SVGCircleElement | null>(null);
  const mouthIn = useRef<SVGGElement | null>(null);
  const mouthOut = useRef<SVGGElement | null>(null);
  const marks = useRef<SVGGElement | null>(null);
  const live = Boolean(read);

  useBreathLoop(
    host,
    (now, t, still) => {
      const level = breathLevel(now.kind, now.progress);
      const moving = now.kind === 'inhale' || now.kind === 'exhale';
      const air0 = airWay(now.programId, now.round, now.kind);
      // Soft at both ends of the step, so that nothing jumps
      const soft = moving ? Math.min(1, now.progress * 7, (1 - now.progress) * 7) : 0;
      [-1, 1].forEach((s, i) => {
        const on = live && moving && (air0 === 'both' || air0 === (s < 0 ? 'left' : 'right'));
        const g = air.current[i];
        show(g, on ? soft : 0);
        g?.lastElementChild?.setAttribute('stroke-dashoffset', still ? '0' : String(((now.kind === 'inhale' ? -1 : 1) * t * 74) % 23));
        // The light runs down the channel with the in-breath and up again with the out-breath
        const w = way.current[i];
        const held = now.kind === 'hold' && live;
        show(w, on ? 1 : held ? 0.55 : 0);
        const len = held ? 1 : now.kind === 'inhale' ? now.progress : 1 - now.progress;
        w?.querySelectorAll('path').forEach((p) => p.setAttribute('stroke-dasharray', `0 ${(1 - len).toFixed(3)} ${len.toFixed(3)} 1`));
      });
      halo.current.forEach((c, i) => {
        const on = Math.max(0, Math.min(1, level * 7.6 - i * 0.95));
        show(c, 0.16 + 0.44 * on);
        c?.setAttribute('r', (17 + 15 * on).toFixed(1));
      });
      show(light.current, 0.1 + 0.42 * level);
      light.current?.setAttribute('r', (95 + 70 * level).toFixed(1));
      show(mouthIn.current, live && air0 === 'mouth' && now.kind === 'inhale' ? soft : 0);
      show(mouthOut.current, live && air0 === 'mouth' && now.kind === 'exhale' ? soft : 0);
      for (const [g, dir] of [[mouthIn.current, -1], [mouthOut.current, 1]] as const)
        g?.firstElementChild?.setAttribute('stroke-dashoffset', still ? '0' : String((dir * t * 58) % 18));
      if (marks.current) {
        const hum = programId === 'bhramari' ? now.kind === 'exhale' : moving;
        show(marks.current, live && hum ? soft * (still ? 1 : 0.72 + 0.28 * Math.sin(t * (programId === 'bhramari' ? 13 : 5))) : 0);
      }
      parts.current.forEach((e, i) => show(e, live ? 0.75 * Math.max(0, Math.min(1, level * 3 - i)) : 0));
    },
    { read, paused, fps: live ? 30 : 20, redraw: programId },
  );

  return (
    <Figure ref={host} box={live ? '-14 -18 568 664' : `0 0 ${FIG_W} ${FIG_H}`} className="block h-full w-full">
      <defs>
        <radialGradient id="dhyan-light">
          <stop offset="0" stopColor="#bfeaff" />
          <stop offset=".45" stopColor="#7ab8ff" stopOpacity=".5" />
          <stop offset="1" stopColor="#5a7bff" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle ref={light} cx={C} cy={0.41 * FIG_H} r="120" fill="url(#dhyan-light)" opacity=".2" />
      <Channels />
      {([-1, 1] as const).map((s, i) => (
        <g key={s} ref={(e) => { way.current[i] = e; }} opacity="0" fill="none" strokeLinecap="round" stroke={s < 0 ? LEFT : RIGHT}>
          <path d={channelPath(s)} pathLength={1} strokeWidth="15" strokeOpacity=".25" />
          <path d={channelPath(s)} pathLength={1} strokeWidth="5.6" />
        </g>
      ))}
      {CENTRES.map(([col, y], i) => (
        <circle key={y} ref={(e) => { halo.current[i] = e; }} cx={C} cy={y} r="18" fill={col} opacity=".28" />
      ))}
      <g>
        {CENTRES.map(([col, y]) => (
          <circle key={y} cx={C} cy={y} r="7" fill={col} stroke="#fff" strokeWidth="1.6" />
        ))}
      </g>
      {live && (
        <>
          {([-1, 1] as const).map((s, i) => (
            <g key={s} ref={(e) => { air.current[i] = e?.firstElementChild as SVGGElement | null; }}>
              <Air side={s} />
            </g>
          ))}
          <g ref={mouthIn} opacity="0"><MouthAir /></g>
          <g ref={mouthOut} opacity="0"><MouthAir out /></g>
          <g ref={marks} opacity="0">
            {programId === 'bhramari' && <Hum />}
            {programId === 'ujjayi' && <Throat />}
            {programId === 'kapalabhati' && <Rings y={0.6 * FIG_H} col="#ffb35a" />}
            {programId === 'bhastrika' && <Rings y={0.42 * FIG_H} col="#ff9a5a" step={34} />}
          </g>
          {programId === 'dirgha' &&
            ([['#ffb35a', 0.6], ['#7fe0a8', 0.48], ['#7fe0ff', 0.37]] as const).map(([c, y], i) => (
              <ellipse key={y} ref={(e) => { parts.current[i] = e; }} cx={C} cy={y * FIG_H} rx="64" ry="30" fill={c} opacity="0" />
            ))}
        </>
      )}
    </Figure>
  );
};

/** One lamp for each day of the sankalpa, standing round the figure from its left knee to its right one. */
export const YogiJourney: React.FC<JourneyProps> = ({ target, done, formatNumber, label }) => {
  const arc: [number, number][] = Array.from({ length: 49 }, (_, i) => {
    const a = (150 + (240 * i) / 48) * (Math.PI / 180);
    return [300 + 262 * Math.cos(a), 292 + 262 * Math.sin(a)];
  });
  const at = alongPath(arc, target);
  const r = target > 21 ? 9 : 13;
  return (
    <div data-testid="dhyana-journey-picture" className="mx-auto w-full max-w-[22rem]">
      <svg viewBox="0 0 600 500" role="img" aria-label={label} className="block w-full" style={{ overflow: 'visible' }}>
        <image href="/textures/dhyan/yogi.webp" x="132" y="78" width="336" height="401" />
        <g transform="translate(132 78) scale(.6222)">
          <Channels />
          <Centres />
        </g>
        {at.map(([x, y], i) => {
          const on = i < done;
          return (
            <g key={i}>
              {on && <circle cx={x} cy={y} r={r * 2.1} fill="#ffc65a" opacity=".22" />}
              <circle cx={x} cy={y} r={on ? r : r * 0.62} fill={on ? '#ffd98a' : '#2a2f86'} stroke="#fff" strokeOpacity={on ? 1 : 0.6} strokeWidth="2" />
              {on && target <= 21 && (
                <text x={x} y={y + 6} textAnchor="middle" fontSize="16" fontWeight="700" fill="#4a2a00">
                  {formatNumber(i + 1)}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
};
