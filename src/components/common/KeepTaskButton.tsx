// "Keep a task at this time": beside a good time of the Panchang and on a good day of the Calendar.
// It opens the Planner's New task form with that day and time (core/ui/plannerTarget.ts).
import React from 'react';
import { ListPlus } from 'lucide-react';
import type { Language } from '../../localization/i18n';
import { requestPlannerTask, type PlannerTaskStart } from '../../core/ui/plannerTarget';

export const KeepTaskButton: React.FC<{ language: Language; start: PlannerTaskStart; testId: string; name?: string; className?: string }> = ({ language, start, testId, name, className = '' }) => {
  const label = { or: 'ଏହି ସମୟରେ କାମ ରଖନ୍ତୁ', hi: 'इस समय काम रखें', en: 'Keep a task at this time' }[language];
  return (
    <button
      type="button"
      data-testid={testId}
      aria-label={name ? `${label}: ${name}` : undefined}
      onClick={() => requestPlannerTask(start)}
      className={`inline-flex min-h-[2.75rem] cursor-pointer items-center justify-center gap-1.5 rounded-2xl border border-dj-line bg-dj-surface-2 px-3 text-sm font-semibold text-dj-text active:scale-[0.98] ${className}`}
    >
      <ListPlus className="h-4 w-4 shrink-0 text-dj-good" aria-hidden="true" />
      <span className="min-w-0 leading-tight">{label}</span>
    </button>
  );
};
