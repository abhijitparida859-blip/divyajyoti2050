// A full screen whose top is the sky of this minute over the shrine of the user's own state; the page
// itself is a round-cornered sheet that slides up over the picture. Used by the first page of Settings
// and by "My name and photo". The owner of the open state adds useBackToClose(), as with DetailScreen.
import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft } from 'lucide-react';
import type { Language } from '../../localization/i18n';
import { LiveSky } from '../home/LiveSky';
import type { SettingsSky } from './settingsSky';

interface Props {
  language: Language;
  title: string;
  sky: SettingsSky;
  onClose: () => void;
  testId: string;
  /** Round button at the right end of the bar. */
  action?: { label: string; icon: React.ReactNode; onClick: () => void; testId: string; pressed?: boolean };
  /** Large words on the sky, left of the shrine. */
  greeting?: string;
  /** Height of the picture. */
  height: string;
  zClass?: string;
  /** Another window lies over this one: the sky rests. */
  paused?: boolean;
  children: React.ReactNode;
}

export const SkyPage: React.FC<Props> = ({ language, title, sky, onClose, testId, action, greeting, height, zClass = 'z-[10030]', paused, children }) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const picture = useRef<HTMLDivElement | null>(null);
  const room = useRef<HTMLDivElement | null>(null);
  const [away, setAway] = useState(false);
  const [moved, setMoved] = useState(false);

  useEffect(() => {
    const before = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    ref.current?.focus();
    return () => {
      document.body.style.overflow = before;
    };
  }, []);

  if (typeof document === 'undefined') return null;
  const round = `inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full cursor-pointer active:scale-95 ${away ? 'hover:bg-dj-surface-2' : 'bg-black/35 text-white'}`;
  return createPortal(
    <div
      ref={ref}
      role="dialog"
      aria-modal="true"
      aria-label={title}
      tabIndex={-1}
      data-testid={testId}
      data-detail-screen=""
      onKeyDown={(e) => {
        if (e.key === 'Escape') onClose();
      }}
      className={`dj-page fixed inset-0 ${zClass} bg-dj-bg text-dj-text outline-none print:hidden`}
    >
      <div
        className="absolute inset-0 flex flex-col overflow-y-auto overscroll-contain"
        onScroll={(e) => {
          const gone = e.currentTarget.scrollTop > (picture.current?.offsetHeight ?? 200) - 88;
          if (gone !== away) setAway(gone);
          // The greeting goes before it would slide under the title
          const step = e.currentTarget.scrollTop > 6;
          if (step !== moved) setMoved(step);
        }}
      >
        <div ref={picture} className="relative shrink-0 overflow-hidden" style={{ height }}>
          <LiveSky
            language={language}
            at={sky.at}
            now={sky.now}
            sunrise={sky.rise}
            sunset={sky.set}
            latitude={sky.lat}
            longitude={sky.lon}
            stateEn={sky.stateEn}
            festivalsEn={[]}
            sceneRef={room}
            paused={paused || away}
          />
          <div ref={room} aria-hidden="true" className="absolute inset-x-0 -bottom-2 top-[3.25rem]" />
          {greeting && (
            <p data-testid={`${testId}-greeting`} style={{ opacity: moved ? 0 : 1 }} className="dj-sky-words dj-sky-hello absolute left-4 top-[4.1rem] max-w-[34%] text-white transition-opacity duration-200">
              {greeting}
            </p>
          )}
        </div>
        <div className="relative -mt-7 flex-1 shrink-0 basis-auto rounded-t-[1.75rem] bg-dj-bg px-3 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-[0_-8px_26px_rgba(5,5,30,0.35)]">
          <div className="mx-auto w-full max-w-2xl">{children}</div>
        </div>
      </div>

      <div
        data-detail-bar=""
        className={`absolute inset-x-0 top-0 flex items-center gap-2.5 px-3 py-1.5 pt-[max(0.375rem,env(safe-area-inset-top))] ${away ? 'border-b border-dj-line bg-dj-surface text-dj-text' : 'text-white'}`}
      >
        <button type="button" data-testid={`${testId}-back`} onClick={onClose} aria-label={language === 'or' ? 'ପଛକୁ ଯାଆନ୍ତୁ' : language === 'hi' ? 'वापस जाएँ' : 'Go back'} className={round}>
          <ArrowLeft className="h-6 w-6" aria-hidden="true" />
        </button>
        <h2 className={`min-w-0 flex-1 truncate text-lg font-semibold leading-tight ${away ? '' : 'dj-sky-words'}`}>{title}</h2>
        {action && (
          <button type="button" data-testid={action.testId} onClick={action.onClick} aria-label={action.label} aria-pressed={action.pressed} className={round}>
            {action.icon}
          </button>
        )}
      </div>
    </div>,
    document.body
  );
};
