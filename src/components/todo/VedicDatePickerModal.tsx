import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { useI18n } from '../../localization/i18n';
import { ChevronLeft, ChevronRight, Check, X } from 'lucide-react';
import { WEEKDAY_METADATA, dayKey } from '../../core/todo/todoPlanner';
import { useBackToClose } from '../../core/ui/useBackToClose';
import { MONTH_NAMES } from './TodoTodayCard';
import { plannerSkin, usePlannerLook } from './plannerSkin';
import { useEscape } from './useEscape';

interface VedicDatePickerModalProps {
  initialDate?: string; // YYYY-MM-DD
  onConfirm: (dateStr: string) => void;
  onClose: () => void;
}

export const VedicDatePickerModal: React.FC<VedicDatePickerModalProps> = ({
  initialDate,
  onConfirm,
  onClose,
}) => {
  const { language, formatNumber } = useI18n();
  const skin = plannerSkin(usePlannerLook());
  const L = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);
  useBackToClose(true, 'djPlannerDate', onClose);
  useEscape(onClose);

  const parseInitial = () => {
    if (initialDate && /^\d{4}-\d{2}-\d{2}$/.test(initialDate)) {
      const [y, m, d] = initialDate.split('-').map(Number);
      return new Date(y, m - 1, d);
    }
    return new Date();
  };

  const [currentMonth, setCurrentMonth] = useState<Date>(parseInitial);
  const [selectedDate, setSelectedDate] = useState<Date>(parseInitial);

  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth(); // 0-indexed

  // Month navigation
  const prevMonth = () => setCurrentMonth(new Date(year, month - 1, 1));
  const nextMonth = () => setCurrentMonth(new Date(year, month + 1, 1));

  // Compute calendar grid
  const firstDayOfWeek = new Date(year, month, 1).getDay(); // 0 = Sun
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const days: Array<Date | null> = [];
  for (let i = 0; i < firstDayOfWeek; i++) {
    days.push(null);
  }
  for (let d = 1; d <= daysInMonth; d++) {
    days.push(new Date(year, month, d));
  }

  const today = new Date();
  const isSameDay = (d1: Date, d2: Date) => dayKey(d1) === dayKey(d2);

  const handleConfirm = () => {
    onConfirm(dayKey(selectedDate));
    onClose();
  };

  const goTo = (d: Date) => {
    setSelectedDate(d);
    setCurrentMonth(new Date(d.getFullYear(), d.getMonth(), 1));
  };
  const isPast = (d: Date) => dayKey(d) < dayKey(today);
  const arrow = 'grid h-11 w-11 cursor-pointer place-items-center rounded-full text-dj-accent disabled:opacity-40';
  const select = 'dj-pl-field min-h-[2.75rem] cursor-pointer px-2 text-[0.9375rem] font-bold [&>option]:bg-dj-surface';

  const sheet = (
    <div className={`${skin} dj-page fixed inset-0 z-[10050] flex items-center justify-center bg-black/75 p-3 animate-fade-in`} onClick={e => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-label={L('ତାରିଖ ବାଛନ୍ତୁ', 'तारीख चुनें', 'Choose a date')} data-testid="planner-date-picker" className="dj-pl-window max-h-[94dvh] w-full max-w-sm space-y-3 overflow-y-auto rounded-3xl p-4 text-center shadow-2xl">
        <div className="flex items-center justify-between">
          <h3 className="text-[1.125rem] font-bold text-dj-text">{L('ତାରିଖ ବାଛନ୍ତୁ', 'तारीख चुनें', 'Choose a date')}</h3>
          <button type="button" onClick={onClose} aria-label={L('ବନ୍ଦ କରନ୍ତୁ', 'बंद करें', 'Close')} className="grid h-11 w-11 cursor-pointer place-items-center rounded-full text-dj-muted">
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        <div className="flex items-center justify-between gap-1">
          <button type="button" onClick={prevMonth} disabled={year <= 1900 && month === 0} aria-label={L('ପୂର୍ବ ମାସ', 'पिछला महीना', 'Previous month')} className={arrow}>
            <ChevronLeft className="h-6 w-6" aria-hidden="true" />
          </button>
          <div className="flex items-center gap-1.5">
            <select aria-label={L('ମାସ', 'महीना', 'Month')} value={month} onChange={e => setCurrentMonth(new Date(year, Number(e.target.value), 1))} className={select}>
              {MONTH_NAMES.map((m, i) => (
                <option key={i} value={i}>
                  {m[language]}
                </option>
              ))}
            </select>
            <select aria-label={L('ବର୍ଷ', 'साल', 'Year')} value={Math.min(2150, Math.max(1900, year))} onChange={e => setCurrentMonth(new Date(Number(e.target.value), month, 1))} className={select}>
              {Array.from({ length: 251 }, (_, i) => 1900 + i).map(yr => (
                <option key={yr} value={yr}>
                  {formatNumber(yr)}
                </option>
              ))}
            </select>
          </div>
          <button type="button" onClick={nextMonth} disabled={year >= 2150 && month === 11} aria-label={L('ପର ମାସ', 'अगला महीना', 'Next month')} className={arrow}>
            <ChevronRight className="h-6 w-6" aria-hidden="true" />
          </button>
        </div>
        <div className="grid grid-cols-7 text-[min(0.75rem,3.2vw)] font-semibold text-dj-muted">
          {WEEKDAY_METADATA.map(w => (
            <span key={w.index}>{w.short[language]}</span>
          ))}
        </div>
        <div className="grid grid-cols-7">
          {days.map((d, i) =>
            d ? (
              <button
                key={i}
                type="button"
                aria-pressed={isSameDay(d, selectedDate)}
                onClick={() => setSelectedDate(d)}
                className={`mx-auto grid h-11 w-full max-w-[2.75rem] cursor-pointer place-items-center rounded-full text-[1rem] font-semibold ${
                  isSameDay(d, selectedDate) ? 'dj-pl-gold' : isSameDay(d, today) ? 'border-2 border-dj-accent text-dj-accent' : isPast(d) ? 'text-dj-muted opacity-60' : 'text-dj-text'
                }`}
              >
                {formatNumber(d.getDate())}
              </button>
            ) : (
              <span key={i} />
            )
          )}
        </div>
        <div className="flex justify-center gap-2">
          <button type="button" onClick={() => goTo(new Date())} className="dj-pl-chip">
            {L('ଆଜି', 'आज', 'Today')}
          </button>
          <button type="button" onClick={() => goTo(new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1))} className="dj-pl-chip">
            {L('ଆସନ୍ତାକାଲି', 'कल', 'Tomorrow')}
          </button>
        </div>
        <button type="button" data-testid="planner-date-ok" onClick={handleConfirm} className="dj-pl-gold flex min-h-[3.25rem] w-full cursor-pointer items-center justify-center gap-2 rounded-2xl text-[1rem] font-bold">
          <Check className="h-5 w-5" aria-hidden="true" />
          {formatNumber(selectedDate.getDate())} {MONTH_NAMES[selectedDate.getMonth()][language]} {L('ରଖନ୍ତୁ', 'रखें', 'Set')}
        </button>
      </div>
    </div>
  );
  // Over the Planner's full-screen tools (z 10030): portal to <body> on top.
  return typeof document !== 'undefined' ? createPortal(sheet, document.body) : sheet;
};
