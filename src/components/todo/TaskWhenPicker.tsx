// On which days a task stands: one day, every day, some weekdays, or a muhurta. Used by "New task" and by the
// changing of a task, so both offer the same.
import React, { useState } from 'react';
import { useI18n } from '../../localization/i18n';
import { WEEKDAY_METADATA } from '../../core/todo/todoPlanner';
import type { NamedMuhurta, TaskWhen } from '../../core/todo/taskPlan';
import { VedicDatePickerModal } from './VedicDatePickerModal';

/** Names of the choices; `date` is written once it is picked. */
export function whenLabels(L: (or: string, hi: string, en: string) => string, dateText?: string): Array<{ id: TaskWhen; label: string }> {
  return [
    { id: 'today', label: L('କେବଳ ଆଜି', 'सिर्फ़ आज', 'Only today') },
    { id: 'tomorrow', label: L('କାଲି', 'कल', 'Tomorrow') },
    { id: 'date', label: dateText ?? L('ତାରିଖ ବାଛନ୍ତୁ', 'तारीख चुनें', 'Pick a date') },
    { id: 'daily', label: L('ପ୍ରତିଦିନ', 'हर दिन', 'Every day') },
    { id: 'weekly', label: L('ସପ୍ତାହର ବାର', 'सप्ताह के दिन', 'Days of the week') },
    { id: 'muhurta', label: L('ପ୍ରତିଦିନ, ମୁହୂର୍ତ୍ତ ସହ', 'हर दिन, मुहूर्त पर', 'Every day at a muhurta') },
  ];
}

export interface TaskWhenPickerProps {
  /** Test ids: `${testId}-options`, `${testId}-daily`… */
  testId: string;
  className?: string;
  when: TaskWhen;
  onWhen: (w: TaskWhen) => void;
  dateText?: string;
  /** Day the calendar opens at, YYYY-MM-DD. */
  date: string;
  onDate: (key: string) => void;
  weekdays: number[];
  onWeekdays: (days: number[]) => void;
  muhurta: NamedMuhurta;
  onMuhurta: (m: NamedMuhurta) => void;
  muhurtaTime: (m: NamedMuhurta) => string;
}

export const TaskWhenPicker: React.FC<TaskWhenPickerProps> = ({ testId, className = '', when, onWhen, dateText, date, onDate, weekdays, onWeekdays, muhurta, onMuhurta, muhurtaTime }) => {
  const { language, formatTime } = useI18n();
  const L = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);
  const [datePicker, setDatePicker] = useState(false);
  return (
    <div data-testid={`${testId}-options`} className={`space-y-2.5 ${className}`}>
      {datePicker && (
        <VedicDatePickerModal
          initialDate={date}
          onConfirm={(d) => {
            onDate(d);
            onWhen('date');
          }}
          onClose={() => setDatePicker(false)}
        />
      )}
      <div className="flex flex-wrap gap-1.5">
        {whenLabels(L, dateText).map((w) => (
          <button key={w.id} type="button" data-testid={`${testId}-${w.id}`} aria-pressed={when === w.id} onClick={() => (w.id === 'date' ? setDatePicker(true) : onWhen(w.id))} className="dj-pl-chip">
            {w.label}
          </button>
        ))}
      </div>
      {when === 'weekly' && (
        <div className="grid grid-cols-7 gap-1" role="group" aria-label={L('ସପ୍ତାହର ବାର', 'सप्ताह के दिन', 'Days of the week')}>
          {WEEKDAY_METADATA.map((w) => (
            <button
              key={w.index}
              type="button"
              aria-pressed={weekdays.includes(w.index)}
              onClick={() => onWeekdays(weekdays.includes(w.index) ? (weekdays.length > 1 ? weekdays.filter((d) => d !== w.index) : weekdays) : [...weekdays, w.index].sort())}
              className="dj-pl-chip !px-0 !text-[min(0.75rem,3.2vw)]"
            >
              {w.short[language]}
            </button>
          ))}
        </div>
      )}
      {when === 'muhurta' && (
        <>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ['brahma', L('ବ୍ରହ୍ମ ମୁହୂର୍ତ୍ତ', 'ब्रह्म मुहूर्त', 'Brahma Muhurta')],
                ['abhijit', L('ଅଭିଜିତ୍', 'अभिजित', 'Abhijit')],
                ['vijaya', L('ବିଜୟ', 'विजय', 'Vijaya')],
              ] as Array<[NamedMuhurta, string]>
            ).map(([id, label]) => (
              <button key={id} type="button" aria-pressed={muhurta === id} onClick={() => onMuhurta(id)} className="dj-pl-chip">
                {label} {formatTime(muhurtaTime(id))}
              </button>
            ))}
          </div>
          <p className="text-[0.75rem] leading-snug text-dj-muted">
            {L('ମୁହୂର୍ତ୍ତର ସମୟ ଦିନକୁ ଦିନ ବଦଳେ; ପ୍ଲାନର୍ ଖୋଲିଲେ କାମର ସମୟ ସେହି ଦିନର ହୋଇଯାଏ।', 'मुहूर्त का समय हर दिन थोड़ा बदलता है; प्लानर खोलने पर काम का समय उस दिन का हो जाता है।', 'A muhurta moves a little every day; opening the Planner sets the task to that day’s time.')}
            {muhurta === 'abhijit' && ` ${L('ବୁଧବାର ଅଭିଜିତ୍ ଶୁଭ ଧରାଯାଏ ନାହିଁ।', 'बुधवार को अभिजित शुभ नहीं माना जाता।', 'On Wednesdays Abhijit is not taken as a good time.')}`}
          </p>
        </>
      )}
    </div>
  );
};
