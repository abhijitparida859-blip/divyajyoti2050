// Look "Shvaas Rangoli": one unbroken line round the dots of a kolam. Each breath draws it a little further;
// when the practice is over the rangoli is whole.
import React, { useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { dhyanDayKey, rangoliSize } from '../../../core/meditation/dhyanLook';
import { kolamOf, kolamPath, type Kolam } from '../../../core/meditation/kolam';
import { dhyanaMinutes } from '../../../core/meditation/dhyanaHistory';
import { useBreathLoop } from './breathLoop';
import type { JourneyProps, SceneProps } from './lookTypes';

const U = 40;
const boxOf = (k: Kolam) => {
  const s = (2 * k.n + 1.3) * U;
  return `${-s / 2} ${-s / 2} ${s} ${s}`;
};

/** A finished kolam, small or large. */
export const KolamMark: React.FC<{ size: 2 | 3 | 4; which: number; width?: number; dots?: boolean; className?: string }> = ({ size, which, width = 4.4, dots, className }) => {
  const k = kolamOf(size, which);
  return (
    <svg viewBox={boxOf(k)} aria-hidden="true" className={className}>
      {dots && k.dots.map(([x, y]) => <circle key={`${x},${y}`} cx={x * U} cy={y * U} r="2.6" fill="#ffd58a" />)}
      <path d={kolamPath(k, U)} fill="none" stroke="#fff8ec" strokeWidth={width} strokeLinejoin="round" />
    </svg>
  );
};

export const RangoliScene: React.FC<SceneProps> = ({ read, paused, which }) => {
  const k = kolamOf(4, which);
  const d = useMemo(() => kolamPath(k, U), [k]);
  const host = useRef<SVGSVGElement | null>(null);
  const line = useRef<SVGPathElement | null>(null);
  const shade = useRef<SVGPathElement | null>(null);
  const tip = useRef<SVGGElement | null>(null);
  const long = useRef(0);
  const live = Boolean(read);
  useBreathLoop(
    host,
    (now, t, still) => {
      const el = line.current;
      if (!el) return;
      long.current ||= el.getTotalLength();
      // Resting: the hand draws the whole rangoli once when the page opens
      const u = live ? now.done : still ? 1 : Math.min(1, (t / 3.4) ** 0.9);
      for (const p of [el, shade.current]) p?.setAttribute('stroke-dasharray', `${(u * long.current).toFixed(1)} ${(long.current + 1).toFixed(1)}`);
      const g = tip.current;
      if (!g) return;
      const drawing = u < 1;
      g.setAttribute('visibility', drawing ? 'visible' : 'hidden');
      if (!drawing) return;
      const p = el.getPointAtLength(u * long.current);
      // The light at the hand is large with full lungs, small when they are empty
      const s = !live ? 1 : now.kind === 'inhale' ? 0.75 + 0.6 * now.progress : now.kind === 'hold' ? 1.35 + (still ? 0 : 0.08 * Math.sin(t * 4)) : now.kind === 'exhale' ? 1.35 - 0.6 * now.progress : 0.75;
      g.setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) scale(${s.toFixed(3)})`);
    },
    { read, paused, fps: 30, redraw: which },
  );
  return (
    <svg ref={host} viewBox={boxOf(k)} aria-hidden="true" className="block h-full w-full" style={{ overflow: 'visible' }}>
      <defs>
        <radialGradient id="dhyan-tip">
          <stop offset="0" stopColor="#ffe9b0" />
          <stop offset=".35" stopColor="#ffb84a" stopOpacity=".55" />
          <stop offset="1" stopColor="#ff8a1a" stopOpacity="0" />
        </radialGradient>
      </defs>
      {live && <path d={d} fill="none" stroke="#ffe3c4" strokeOpacity=".28" strokeWidth="1.4" />}
      {k.dots.map(([x, y]) => (
        <circle key={`${x},${y}`} cx={x * U} cy={y * U} r="2.6" fill="#ffd58a" />
      ))}
      <path ref={shade} d={d} fill="none" stroke="#2a0a04" strokeOpacity=".34" strokeWidth="5.6" transform="translate(0 2)" strokeDasharray="0 9999" strokeLinejoin="round" />
      <path ref={line} d={d} fill="none" stroke="#fff8ec" strokeWidth="3.8" strokeDasharray="0 9999" strokeLinejoin="round" />
      <g ref={tip} visibility="hidden">
        <circle r="24" fill="url(#dhyan-tip)" />
        <circle r="4.6" fill="#fff" />
      </g>
    </svg>
  );
};

const MARIGOLD = ['#ffb52e', '#ff8a1a', '#ffd84a', '#ff6a3c'];
const Flower: React.FC<{ x: number; y: number; s: number; c: number }> = ({ x, y, s, c }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <ellipse cx="0" cy="3" rx="16" ry="15" fill="#2a0a04" opacity=".3" />
    {[16, 12, 8].map((r, k) =>
      Array.from({ length: 14 - k * 3 }, (_, i) => (
        <ellipse key={`${r}-${i}`} cx="0" cy={-r * 0.62} rx={r * 0.24} ry={r * 0.42} fill={MARIGOLD[c]} stroke="#000" strokeOpacity=".13" strokeWidth=".6" transform={`rotate(${(i * 360) / (14 - k * 3) + k * 13})`} />
      )),
    )}
    <circle r="3.2" fill="#7a2c08" opacity=".5" />
  </g>
);

/** Lamps and marigolds in the two corners below the rangoli. */
export const RangoliCorners: React.FC = () => (
  <>
    {(['left', 'right'] as const).map((side) => (
      <div key={side} aria-hidden="true" className={`pointer-events-none absolute bottom-0 h-[7rem] w-[4.5rem] ${side === 'left' ? 'left-0' : 'right-0 -scale-x-100'}`}>
        <span className="dj-dhyan-lampglow absolute -left-3 -top-8 h-24 w-24 rounded-full" />
        <img src="/textures/mala/diya.webp" alt="" draggable={false} className="absolute -left-9 -top-11 w-36 max-w-none" />
        <svg viewBox="0 0 72 60" className="absolute bottom-0 left-0 w-[4.5rem]">
          <Flower x={22} y={18} s={0.88} c={0} />
          <Flower x={47} y={30} s={0.7} c={1} />
          <Flower x={20} y={44} s={0.66} c={2} />
        </svg>
      </div>
    ))}
  </>
);

const MONTHS = {
  or: ['ଜାନୁଆରୀ', 'ଫେବୃଆରୀ', 'ମାର୍ଚ୍ଚ', 'ଅପ୍ରେଲ', 'ମେ', 'ଜୁନ୍', 'ଜୁଲାଇ', 'ଅଗଷ୍ଟ', 'ସେପ୍ଟେମ୍ବର', 'ଅକ୍ଟୋବର', 'ନଭେମ୍ବର', 'ଡିସେମ୍ବର'],
  hi: ['जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
};

/** My courtyard: the month, with a rangoli on every day of practice; the longer the day, the larger it is. */
export const RangoliJourney: React.FC<JourneyProps> = ({ days, today, language, formatNumber, label }) => {
  const [back, setBack] = useState(0);
  const t = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);
  const first = new Date(today.getFullYear(), today.getMonth() - back, 1);
  const count = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const cells = Array.from({ length: count }, (_, i) => {
    const d = new Date(first.getFullYear(), first.getMonth(), i + 1);
    const sec = days[dhyanDayKey(d)] || 0;
    return { day: i + 1, sec, size: rangoliSize(sec), today: dhyanDayKey(d) === dhyanDayKey(today), ahead: d > today };
  });
  const done = cells.filter((c) => c.size > 0);
  const minutes = dhyanaMinutes(done.reduce((s, c) => s + c.sec, 0));
  const name = MONTHS[language][first.getMonth()];
  const turn = 'grid h-11 w-11 shrink-0 place-items-center rounded-full bg-black/25 text-white disabled:opacity-30 cursor-pointer';
  return (
    <div data-testid="dhyana-journey-picture" role="group" aria-label={label} className="dj-dhyan-floor -mx-3 px-3 pb-4 pt-1">
      <div className="flex items-center gap-2 text-white">
        <button type="button" data-testid="dhyana-court-prev" onClick={() => setBack((b) => Math.min(24, b + 1))} disabled={back >= 24} aria-label={t('ପୂର୍ବ ମାସ', 'पिछला महीना', 'Month before')} className={turn}>
          <ChevronLeft className="h-5 w-5" aria-hidden="true" />
        </button>
        <div className="min-w-0 flex-1 text-center">
          <div className="text-lg font-bold leading-tight">
            {name} {formatNumber(first.getFullYear())}
          </div>
          <div className="text-[0.8125rem] text-[#ffe3cc]">
            {t(`${formatNumber(done.length)} ରଙ୍ଗୋଲି`, `${formatNumber(done.length)} रंगोली`, `${done.length} rangoli`)} · {formatNumber(minutes)} {t('ମିନିଟ୍', 'मिनट', 'min')}
          </div>
        </div>
        <button type="button" data-testid="dhyana-court-next" onClick={() => setBack((b) => Math.max(0, b - 1))} disabled={back === 0} aria-label={t('ପର ମାସ', 'अगला महीना', 'Month after')} className={turn}>
          <ChevronRight className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>
      <div className="mt-2 grid grid-cols-6 gap-1.5 sm:grid-cols-7">
        {cells.map((c) => (
          <div
            key={c.day}
            data-size={c.size}
            className={`flex aspect-[5/6] flex-col items-center justify-between rounded-xl pb-1 pt-1 text-[0.75rem] font-semibold leading-none ${c.today ? 'bg-[#ffd36a]/20 text-[#ffe2a0] ring-2 ring-[#ffd36a]' : 'bg-black/[0.14] text-[#ffe3cc]'}`}
          >
            <span className="grid min-h-0 w-full flex-1 place-items-center">
              {c.size ? (
                <KolamMark size={(c.size + 1) as 2 | 3 | 4} which={c.day + first.getMonth()} width={c.size === 1 ? 5.5 : c.size === 2 ? 6 : 6.4} className={c.size === 1 ? 'w-[62%]' : c.size === 2 ? 'w-[78%]' : 'w-[92%]'} />
              ) : c.ahead ? null : (
                <i className="h-1 w-1 rounded-full bg-[#ffe3cc]/50" />
              )}
            </span>
            <span className={c.ahead ? 'opacity-50' : ''}>{c.today ? t('ଆଜି', 'आज', 'Today') : formatNumber(c.day)}</span>
          </div>
        ))}
      </div>
      <p className="mt-2 text-center text-[0.8125rem] font-semibold text-[#ffe9d2]">{t('ଯେତେ ଅଧିକ ଧ୍ୟାନ, ସେତେ ବଡ଼ ରଙ୍ଗୋଲି', 'जितना लंबा ध्यान, उतनी बड़ी रंगोली', 'The longer the practice, the larger the rangoli')}</p>
    </div>
  );
};
