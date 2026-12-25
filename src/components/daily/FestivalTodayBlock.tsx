// "What to do today" on a festival day, at the top of "For you today": each festival of today
// with the engine's note, the Puja guide's steps when the app has a kit for it, a way to the Puja
// guide and to today's good times, and the Parana time after an Ekadashi.
import React, { useEffect, useState } from 'react';
import { ChevronRight, Clock } from 'lucide-react';
import type { Language } from '../../localization/i18n';
import { SevaIcon } from '../layout/SevaIcons';
import { ParanaLine } from '../common/ParanaLine';
import { calculateOdiaCalendarDay } from '../../core/panjika/odia_calendar_engine';
import { civilDate } from '../../core/astronomy/istTime';
import type { DailyPlace } from '../../core/daily/dailyCommon';
import { festivalDayPlan, type FestivalDayPlan } from '../../core/daily/festivalToday';

/** Drawn from a ready plan (split so tests can draw it). */
export const FestivalTodayView: React.FC<{
  language: Language;
  plan: FestivalDayPlan;
  skipNames?: string[];
  onOpenPuja?: () => void;
  onOpenShubh?: () => void;
}> = ({ language, plan, skipNames = [], onOpenPuja, onOpenShubh }) => {
  const L = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);
  // An Ekadashi already listed as today's vrat (with its tick) is not named twice.
  const festivals = plan.festivals.filter((f) => !skipNames.includes(f.name.en)).slice(0, 2);
  if (!festivals.length && !plan.parana) return null;
  const btn = 'inline-flex min-h-[2.75rem] items-center gap-1.5 rounded-xl border border-dj-line bg-dj-surface px-3 text-sm font-semibold cursor-pointer active:scale-[0.98]';
  return (
    <div data-testid="festival-today" className="mb-2 rounded-2xl border border-dj-accent-2/50 bg-dj-accent-2/10 p-3">
      <p className="text-xs font-semibold text-dj-muted">{L('ଆଜି କ’ଣ କରିବେ', 'आज क्या करें', 'What to do today')}</p>
      {festivals.map((f) => (
        <div key={f.id} className="mt-1.5" data-testid={`festival-today-${f.id}`}>
          <p className="flex items-center gap-2 text-base font-bold leading-snug">
            <SevaIcon id="festivals" className="h-6 w-6 shrink-0" />
            <span className="min-w-0 break-words">{f.name[language]}</span>
          </p>
          {f.note[language] && <p className="mt-0.5 whitespace-pre-line text-sm leading-snug text-dj-muted">{f.note[language]}</p>}
          {f.kit && (
            <ol data-testid={`festival-today-steps-${f.id}`} className="mt-1.5 list-decimal space-y-0.5 pl-5 text-sm leading-snug">
              {f.kit.vidhiSteps.map((st, i) => (
                <li key={i}>{st[language]}</li>
              ))}
            </ol>
          )}
        </div>
      ))}
      {plan.parana && (
        <div className="mt-1.5">
          <ParanaLine parana={plan.parana} testId="festival-today-parana" />
        </div>
      )}
      {(onOpenPuja || onOpenShubh) && festivals.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {onOpenPuja && (
            <button type="button" data-testid="festival-today-puja" onClick={onOpenPuja} className={btn}>
              <SevaIcon id="puja" className="h-5 w-5" />
              {L('ପୂଜା ସହାୟକ', 'पूजा गाइड', 'Puja guide')}
              <ChevronRight className="h-4 w-4 text-dj-muted" aria-hidden="true" />
            </button>
          )}
          {onOpenShubh && (
            <button type="button" data-testid="festival-today-shubh" onClick={onOpenShubh} className={btn}>
              <Clock className="h-5 w-5 text-dj-accent" aria-hidden="true" />
              {L('ଆଜିର ଶୁଭ ସମୟ', 'आज के शुभ समय', "Today's good times")}
              <ChevronRight className="h-4 w-4 text-dj-muted" aria-hidden="true" />
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export const FestivalTodayBlock: React.FC<{
  language: Language;
  place: DailyPlace;
  now: Date;
  skipNames?: string[];
  onOpenPuja?: () => void;
  onOpenShubh?: () => void;
}> = ({ language, place, now, skipNames, onOpenPuja, onOpenShubh }) => {
  const [plan, setPlan] = useState<FestivalDayPlan | null>(null);
  useEffect(() => {
    // After the sheet has drawn.
    const t = window.setTimeout(() => {
      const day = calculateOdiaCalendarDay(civilDate(now.getFullYear(), now.getMonth(), now.getDate()), place.lat, place.lon, place.editionId, place.stateEn);
      setPlan(festivalDayPlan(day, place.lat, place.lon));
    }, 60);
    return () => window.clearTimeout(t);
  }, [now, place]);
  if (!plan) return null;
  return <FestivalTodayView language={language} plan={plan} skipNames={skipNames} onOpenPuja={onOpenPuja} onOpenShubh={onOpenShubh} />;
};
