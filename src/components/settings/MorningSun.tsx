// The time of the morning note: a Sun that is moved along its way over the hills. The sky behind it is
// the real sky of that minute at the user's place, and below stands the note as the phone shows it.
import React, { useEffect, useId, useRef, useState } from 'react';
import { useI18n } from '../../localization/i18n';
import { DAILY_DATA_CHANGED_EVENT, dailyPlace, localDigits } from '../../core/daily/dailyCommon';
import { MORNING_TIMES, morningReminders, morningTimeLabel } from '../../core/daily/dailyReminders';
import { LOCATION_CHANGED_EVENT } from '../../core/geo/mobileLocationService';
import { useReminderSettings } from '../daily/ReminderSwitches';
import { skyMood } from '../home/sky/skyPaint';
import { useSettingsSky } from './settingsSky';

const W = 320;
const H = 196;
const LAST = MORNING_TIMES.length - 1;
export const minutesOf = (t: string): number => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));

/** Where the Sun stands for a time of the list: low at the left, high at the right. */
export function sunPlace(i: number): [number, number] {
  const t = i / LAST;
  return [32 + 256 * t, 132 - 82 * Math.sin((t * Math.PI) / 2)];
}

/** The time nearest to a place across the picture (0 – 1). */
export function timeAtX(share: number): (typeof MORNING_TIMES)[number] {
  const i = Math.round((share * W - 32) / (256 / LAST));
  return MORNING_TIMES[Math.min(LAST, Math.max(0, i))];
}

/** A saved time that is not on the list stands at the nearest one. */
export const timeIndex = (time: string): number => {
  const m = minutesOf(time);
  return MORNING_TIMES.reduce((best, t, i) => (Math.abs(minutesOf(t) - m) < Math.abs(minutesOf(MORNING_TIMES[best]) - m) ? i : best), 0);
};

export const MorningSun: React.FC = () => {
  const { language } = useI18n();
  const id = useId().replace(/:/g, '');
  const [s, save] = useReminderSettings();
  const sky = useSettingsSky();
  const box = useRef<SVGSVGElement | null>(null);
  const [drag, setDrag] = useState<number | null>(null);
  const L = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);

  const now = drag ?? timeIndex(s.morningTime);
  const time = MORNING_TIMES[now];
  const mood = skyMood({ now: minutesOf(time), sunrise: sky.rise, sunset: sky.set });
  const [x, y] = sunPlace(now);
  const set = (i: number) => {
    const next = MORNING_TIMES[Math.min(LAST, Math.max(0, i))];
    if (next !== s.morningTime) save({ morningTime: next });
  };
  const indexAt = (clientX: number): number => {
    const r = box.current!.getBoundingClientRect();
    return timeIndex(timeAtX((clientX - r.left) / r.width));
  };
  const way = Array.from({ length: 25 }, (_, i) => sunPlace((i / 24) * LAST)).map(([a, b], i) => `${i ? 'L' : 'M'}${a.toFixed(1)} ${b.toFixed(1)}`).join('');

  return (
    <svg
      ref={box}
      viewBox={`0 0 ${W} ${H}`}
      role="slider"
      tabIndex={0}
      data-no-lens=""
      data-testid="settings-morning-sun"
      aria-label={L('ସକାଳ ସୂଚନାର ସମୟ', 'सुबह की सूचना का समय', 'Time of the morning note')}
      aria-valuemin={0}
      aria-valuemax={LAST}
      aria-valuenow={now}
      aria-valuetext={morningTimeLabel(language, time)}
      style={{ touchAction: 'pan-y' }}
      onKeyDown={(e) => {
        const step = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : 0;
        if (!step) return;
        e.preventDefault();
        set(now + step);
      }}
      onPointerDown={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        const far = Math.hypot(((e.clientX - r.left) / r.width) * W - x, ((e.clientY - r.top) / r.height) * H - y);
        if (far > 40) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        setDrag(now);
      }}
      onPointerMove={(e) => {
        if (drag !== null) setDrag(indexAt(e.clientX));
      }}
      onPointerUp={() => {
        if (drag !== null) set(drag);
        setDrag(null);
      }}
      onPointerCancel={() => setDrag(null)}
      onClick={(e) => set(indexAt(e.clientX))}
      className="block h-auto w-full cursor-pointer select-none rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-dj-accent"
    >
      <defs>
        <linearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2="1">
          {mood.colours.map((c, i) => (
            <stop key={i} offset={i * 0.42} stopColor={c} />
          ))}
        </linearGradient>
        <radialGradient id={`${id}g`}>
          <stop stopColor="#fff2b8" stopOpacity="0.95" />
          <stop offset="0.45" stopColor="#ffd98a" stopOpacity="0.4" />
          <stop offset="1" stopColor="#ffd98a" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${id}d`} cx="0" cy="0" r="1">
          <stop stopColor="#0a1040" stopOpacity="0.6" />
          <stop offset="0.45" stopColor="#0a1040" stopOpacity="0.4" />
          <stop offset="1" stopColor="#0a1040" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width={W} height={H} fill={`url(#${id}s)`} />
      {/* A little shade behind the words, so they read on a bright morning too */}
      <rect width="250" height="120" fill={`url(#${id}d)`} />
      <path d={way} fill="none" stroke="#fff" strokeOpacity="0.8" strokeWidth="2" strokeLinecap="round" strokeDasharray="0.5 7" />
      {MORNING_TIMES.map((t, i) => {
        const [a, b] = sunPlace(i);
        return <circle key={t} cx={a} cy={b} r="3.4" fill="#fff" fillOpacity="0.95" />;
      })}
      <g style={{ transform: `translate(${x}px, ${y}px)`, transition: 'transform 0.25s ease-out' }}>
        <circle r="42" fill={`url(#${id}g)`} />
        <circle r="17" fill="#ffd45e" stroke="#fff6d2" strokeWidth="2.5" />
        <path d="M-6 0h12M-6 0l3-3M-6 0l3 3M6 0l-3-3M6 0l-3 3" stroke="#9a5a08" strokeWidth="1.8" fill="none" strokeLinecap="round" />
      </g>
      <path d={`M0 164Q60 138 130 152T${W} 146V${H}H0z`} fill={mood.tone('#141a3c', '#4a2f52', '#2f6a48')} />
      <path d={`M0 176Q90 156 180 168T${W} 164V${H}H0z`} fill={mood.tone('#0b1030', '#2e1c3c', '#1d4a35')} />
      {MORNING_TIMES.map((t, i) => (
        <text key={t} x={sunPlace(i)[0]} y="187" textAnchor="middle" fill="#fff" fillOpacity={i === now ? 1 : 0.8} fontWeight={i === now ? 800 : 500} style={{ fontSize: '0.75rem' }}>
          {localDigits(language, `${Number(t.slice(0, 2))}:${t.slice(3)}`)}
        </text>
      ))}
      <text x="16" y="42" fill="#fff" fontWeight="800" style={{ fontSize: '1.7rem' }}>{morningTimeLabel(language, time)}</text>
      <text x="17" y="64" fill="#fff" fontWeight="600" style={{ fontSize: '0.8125rem' }}>
        {L('ସୂର୍ଯ୍ୟଙ୍କୁ ଘୁଞ୍ଚାନ୍ତୁ', 'सूरज को खिसकाएँ', 'Move the Sun')}
      </text>
    </svg>
  );
};

/** The next morning note, with its real words, as it will stand on the phone. */
export const MorningNoteExample: React.FC = () => {
  const { language } = useI18n();
  const [s] = useReminderSettings();
  const [note, setNote] = useState<{ title: string; body: string } | null>(null);
  const [turn, setTurn] = useState(0);
  useEffect(() => {
    const again = () => setTurn((n) => n + 1);
    window.addEventListener(LOCATION_CHANGED_EVENT, again);
    window.addEventListener(DAILY_DATA_CHANGED_EVENT, again);
    return () => {
      window.removeEventListener(LOCATION_CHANGED_EVENT, again);
      window.removeEventListener(DAILY_DATA_CHANGED_EVENT, again);
    };
  }, []);
  useEffect(() => {
    // After the page has drawn: a day of the calendar takes a moment on a slow phone
    const t = window.setTimeout(() => {
      try {
        setNote(morningReminders(language, new Date(), dailyPlace(), s.morningTime, 1)[0] ?? null);
      } catch {
        setNote(null);
      }
    }, 80);
    return () => window.clearTimeout(t);
  }, [language, s.morningTime, turn]);
  const L = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);
  return (
    <div data-testid="settings-morning-example" className="min-h-[6.5rem]">
      <p className="mb-1.5 text-sm text-dj-muted">{L('ସୂଚନା ଏମିତି ଦେଖାଯିବ', 'सूचना ऐसी दिखेगी', 'The note will look like this')}</p>
      {note && (
        <div className="flex items-start gap-3 rounded-2xl bg-[#1d2033] p-3 text-white shadow-lg">
          <img src="/splash-logo.jpg" alt="" className="h-10 w-10 shrink-0 rounded-xl object-cover" />
          <div className="min-w-0">
            <p className="text-xs text-white/75">{L('ଦିବ୍ୟଜ୍ୟୋତି', 'दिव्यज्योति', 'DivyaJyoti')} · {morningTimeLabel(language, s.morningTime)}</p>
            <p className="text-sm font-bold leading-snug">{note.title}</p>
            <p className="text-sm leading-snug text-white/85">{note.body}</p>
          </div>
        </div>
      )}
    </div>
  );
};
