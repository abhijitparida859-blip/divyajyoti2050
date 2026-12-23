// Each look of the Planner is a chunk of its own; only the one in use is loaded. "Rajsi Ghadi" needs none:
// its ring is drawn round the watch itself (DayRing).
import React, { lazy, Suspense } from 'react';
import { useI18n } from '../../../localization/i18n';
import { PLANNER_LOOKS, type PlannerLook } from '../../../core/todo/plannerLook';
import type { ProgressPictureProps, SceneProps, TimePictureProps } from './lookTypes';

type DrawnLook = Exclude<PlannerLook, 'ghadi'>;
const nadi = () => import('./nadi');
const kamal = () => import('./kamal');

const SCENE = {
  nadi: lazy(() => nadi().then((m) => ({ default: m.NadiScene }))),
  kamal: lazy(() => kamal().then((m) => ({ default: m.KamalScene }))),
};
const TIME = {
  nadi: lazy(() => nadi().then((m) => ({ default: m.NadiTime }))),
  kamal: lazy(() => kamal().then((m) => ({ default: m.KamalTime }))),
};
const PROGRESS = {
  nadi: lazy(() => nadi().then((m) => ({ default: m.NadiProgress }))),
  kamal: lazy(() => kamal().then((m) => ({ default: m.KamalProgress }))),
};
const Rows = lazy(() => kamal().then((m) => ({ default: m.KamalRows })));

export const LookScene: React.FC<SceneProps & { look: DrawnLook }> = ({ look, ...p }) => {
  const Part = SCENE[look];
  return (
    <Suspense fallback={<div className="min-h-[34rem]" />}>
      <Part {...p} />
    </Suspense>
  );
};
export const LookTime: React.FC<TimePictureProps & { look: DrawnLook }> = ({ look, ...p }) => {
  const Part = TIME[look];
  return (
    <Suspense fallback={<div className="min-h-[19rem]" />}>
      <Part {...p} />
    </Suspense>
  );
};
export const LookProgress: React.FC<ProgressPictureProps & { look: DrawnLook }> = ({ look, ...p }) => {
  const Part = PROGRESS[look];
  return (
    <Suspense fallback={<div className="min-h-[28rem]" />}>
      <Part {...p} />
    </Suspense>
  );
};
export const LookRows: React.FC<Pick<SceneProps, 'tasks' | 'nowMinutes' | 'L' | 'onToggle' | 'onOpenAll'>> = (p) => (
  <Suspense fallback={<div className="min-h-[11rem]" />}>
    <Rows {...p} />
  </Suspense>
);

const NAME: Record<PlannerLook, { or: string; hi: string; en: string }> = {
  ghadi: { or: 'ରାଜସୀ ଘଡ଼ି', hi: 'राजसी घड़ी', en: 'Royal watch' },
  nadi: { or: 'ସମୟର ନଦୀ', hi: 'समय की नदी', en: 'River of time' },
  kamal: { or: 'କମଳ ସରୋବର', hi: 'कमल सरोवर', en: 'Lotus pond' },
};

/** A small picture of the look for its button. */
const Mini: React.FC<{ look: PlannerLook }> = ({ look }) => (
  <svg viewBox="0 0 96 56" preserveAspectRatio="xMidYMid slice" className="block h-14 w-full" aria-hidden="true">
    {look === 'ghadi' && (
      <>
        <rect width="96" height="56" fill="#0f1c4c" />
        <circle cx="48" cy="28" r="22" fill="#0a1330" stroke="#d9a53c" strokeWidth="2.4" />
        <path d="M48 10A18 18 0 0 1 65 23" fill="none" stroke="#35d38c" strokeWidth="4" />
        <path d="M65 34A18 18 0 0 1 55 45" fill="none" stroke="#ff6a5e" strokeWidth="4" />
        <path d="M48 17V28L56 33" fill="none" stroke="#ffe29a" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="31" cy="34" r="4.5" fill="#7c6cf0" stroke="#fff" strokeWidth="1.2" />
      </>
    )}
    {look === 'nadi' && (
      <>
        <rect width="96" height="56" fill="#8fc4ea" />
        <circle cx="76" cy="11" r="6" fill="#ffd45c" />
        <path d="M0 20Q26 10 50 18T96 15V56H0z" fill="#5a9c5c" />
        <path d="M44 17Q30 26 46 34T40 56H70Q72 44 58 34T54 17z" fill="#4aa6dc" stroke="#e8cf96" strokeWidth="1.6" />
        <path d="M40 40Q41 47 48 47T56 40z" fill="#d98a35" />
        <path d="M48 40Q42 34 48 25Q54 34 48 40z" fill="#ffb21f" />
      </>
    )}
    {look === 'kamal' && (
      <>
        <rect width="96" height="56" fill="#9fdce0" />
        <circle cx="12" cy="46" r="10" fill="#5fae76" />
        <g transform="translate(48 29)">
          {Array.from({ length: 10 }, (_, i) => (
            <path key={i} d="M0-4C8-10 7-18 0-25C-7-18-8-10 0-4z" fill={i % 2 ? '#fbd0df' : i < 5 ? '#e0487f' : '#fff'} stroke="#d97a9f" strokeWidth="0.8" transform={`rotate(${i * 36})`} />
          ))}
          <circle r="6" fill="#f7d774" stroke="#c98a22" />
        </g>
      </>
    )}
  </svg>
);

/** Three buttons that change the look; the pick is kept on the phone. */
export const PlannerLookSwitch: React.FC<{ look: PlannerLook; onChange: (l: PlannerLook) => void }> = ({ look, onChange }) => {
  const { language } = useI18n();
  const title = { or: 'ପ୍ଲାନରର ରୂପ', hi: 'प्लानर का रूप', en: 'Look of the Planner' }[language];
  return (
    <section data-testid="planner-look-switch" className="space-y-2 pt-1">
      <h2 className="text-[0.9375rem] font-bold text-dj-text">{title}</h2>
      <div role="radiogroup" aria-label={title} className="grid grid-cols-3 gap-2">
        {PLANNER_LOOKS.map((id) => (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={look === id}
            data-testid={`planner-look-${id}`}
            onClick={() => onChange(id)}
            className={`min-w-0 cursor-pointer overflow-hidden rounded-2xl border-2 text-center active:scale-[0.98] ${look === id ? 'border-dj-accent' : 'border-dj-line'}`}
          >
            <Mini look={id} />
            <span className={`block px-1 py-2 text-[min(0.8125rem,3.5vw)] font-bold leading-tight ${look === id ? 'text-dj-accent' : 'text-dj-text'}`}>{NAME[id][language]}</span>
          </button>
        ))}
      </div>
    </section>
  );
};
