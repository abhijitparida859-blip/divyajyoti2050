// The six notification sounds as gold bells drawn by the app: a tap rings one and keeps it.
import React, { useEffect, useId, useState } from 'react';
import { Check } from 'lucide-react';
import type { Language } from '../../localization/i18n';
import {
  SACRED_RINGTONE_CATALOG,
  getBellRingtoneSettings,
  saveBellRingtoneSettings,
  startRingtonePreview,
  stopRingtonePreview,
  subscribeBellRingtone,
} from '../../core/audio/sacredRingtoneEngine';

export const NOTIFICATION_SOUND_TITLE = { or: 'ସୂଚନା ଧ୍ୱନି', hi: 'सूचना की ध्वनि', en: 'Notification sound' } as const;

/** [x, y, size] of each bell of a sound: one big, one small, two, or three. */
const BELLS: Record<string, ReadonlyArray<readonly [number, number, number]>> = {
  temple_bell_432: [[40, 30, 1.25]],
  temple_bell_528: [[40, 31, 0.85]],
  aarti_twin_bell: [[25, 31, 0.9], [56, 31, 0.9]],
  notify_ding: [[40, 32, 0.6]],
  notify_two_tone: [[28, 30, 0.85], [55, 33, 0.6]],
  notify_three_tone: [[17, 30, 0.75], [41, 31, 0.65], [63, 33, 0.52]],
};

export const BellArt: React.FC<{ sound: string; ringing?: boolean }> = ({ sound, ringing }) => {
  const id = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 80 62" aria-hidden="true" className="h-auto w-full max-w-[6rem]">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="0.3">
          <stop stopColor="#a86a12" />
          <stop offset="0.32" stopColor="#ffe59a" />
          <stop offset="0.62" stopColor="#dc9c2e" />
          <stop offset="1" stopColor="#85500c" />
        </linearGradient>
      </defs>
      {(BELLS[sound] ?? BELLS.temple_bell_432).map(([x, y, s], i) => (
        <g key={i} transform={`translate(${x} ${y}) scale(${s})`}>
          <g className={ringing ? 'dj-bell-swing' : undefined} style={{ animationDelay: `${i * 0.14}s` }}>
            <circle cy="-20" r="3.6" fill="none" stroke={`url(#${id})`} strokeWidth="2.6" />
            <path d="M-3-17h6v4h-6z" fill="#b97a1c" />
            <circle cy="16" r="3.8" fill="#8a5410" />
            <path d="M0-14c9 0 11 8 11.500 15 .4 5 2 7.500 5.500 10v2.500H-17V11c3.500-2.500 5.100-5 5.500-10C-11-6-9-14 0-14z" fill={`url(#${id})`} />
            <path d="M-11.800 3h23.600M-13.600 8.500h27.200" stroke="#7d4a0a" strokeOpacity="0.55" strokeWidth="1.1" />
          </g>
        </g>
      ))}
    </svg>
  );
};

/** The saved sound, kept in step on every page that shows it. */
export function useBellSound(): string {
  const [id, setId] = useState(() => getBellRingtoneSettings().activeToneId);
  useEffect(() => subscribeBellRingtone(() => setId(getBellRingtoneSettings().activeToneId)), []);
  return id;
}

export const BellPicker: React.FC<{ language: Language; idPrefix?: string }> = ({ language, idPrefix = 'settings-bell' }) => {
  const active = useBellSound();
  const [ringing, setRinging] = useState<string | null>(null);
  useEffect(() => stopRingtonePreview, []);
  return (
    <div data-testid={`${idPrefix}-list`} className="grid grid-cols-3 gap-2">
      {SACRED_RINGTONE_CATALOG.map((b) => {
        const on = b.id === active;
        return (
          <button
            key={b.id}
            type="button"
            data-testid={`${idPrefix}-${b.id}`}
            aria-pressed={on}
            onClick={() => {
              saveBellRingtoneSettings({ activeToneId: b.id });
              setRinging(b.id);
              if (!startRingtonePreview(b.id, { onEnded: () => setRinging(null) })) setRinging(null);
            }}
            className={`relative flex min-h-[6.5rem] min-w-0 cursor-pointer flex-col items-center rounded-2xl border px-1.5 pb-2 pt-1.5 text-center active:scale-[0.97] ${
              on ? 'border-dj-accent bg-dj-accent/12 font-bold' : 'border-dj-line bg-dj-bg font-medium'
            }`}
          >
            <BellArt sound={b.id} ringing={ringing === b.id} />
            <span className="mt-auto block text-xs leading-snug">{b.name[language]}</span>
            {on && (
              <span className="absolute right-1.5 top-1.5 grid h-5 w-5 place-items-center rounded-full bg-dj-accent text-dj-on-accent">
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
};
