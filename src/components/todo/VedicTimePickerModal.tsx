// Exact time on a round clock. The quick times under it are the day's own (sunrise and the good muhurtas),
// worked out for the place and the day; none is shown when that day is not known.
import React, { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, X } from 'lucide-react';
import { useI18n } from '../../localization/i18n';
import { evaluateTaskTimeSafety, formatMinutesTo12hTime, timeStrToMinutes, type DayWindows } from '../../core/todo/todoPlanner';
import { useBackToClose } from '../../core/ui/useBackToClose';
import { plannerSkin, usePlannerLook } from './plannerSkin';
import { useEscape } from './useEscape';

interface VedicTimePickerModalProps {
  initialTime?: string; // e.g. "06:00 AM" or "18:00"
  windows?: DayWindows;
  onConfirm: (timeStr: string) => void;
  onClose: () => void;
}

const HOURS = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const MINUTES = HOURS.map((_, i) => i * 5);

export const VedicTimePickerModal: React.FC<VedicTimePickerModalProps> = ({ initialTime = '06:00 AM', windows, onConfirm, onClose }) => {
  const { language, formatNumber, formatTime } = useI18n();
  const L = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);
  const [minutes, setMinutes] = useState(() => Math.max(0, timeStrToMinutes(initialTime)));
  const [mode, setMode] = useState<'hour' | 'minute'>('hour');
  const skin = plannerSkin(usePlannerLook());
  useBackToClose(true, 'djPlannerTime', onClose);
  useEscape(onClose);

  const h24 = Math.floor(minutes / 60);
  const hour = h24 % 12 || 12;
  const min = minutes % 60;
  const pm = h24 >= 12;
  const two = (n: number) => formatNumber(String(n).padStart(2, '0'));
  const setHour = (h: number) => {
    setMinutes(((h % 12) + (pm ? 12 : 0)) * 60 + min);
    setMode('minute');
  };

  const quick = useMemo(() => {
    if (!windows) return [];
    const good = (time: string) => evaluateTaskTimeSafety(time, windows)?.level === 'auspicious';
    return [
      { id: 'brahma', time: windows.brahma.start, show: good(windows.brahma.start), name: L('ବ୍ରହ୍ମ ମୁହୂର୍ତ୍ତ', 'ब्रह्म मुहूर्त', 'Brahma Muhurta') },
      { id: 'sunrise', time: windows.sunrise, show: true, name: L('ସୂର୍ଯ୍ୟୋଦୟ', 'सूर्योदय', 'Sunrise') },
      { id: 'abhijit', time: windows.abhijit.start, show: windows.abhijit.isAuspicious && good(windows.abhijit.start), name: L('ଅଭିଜିତ୍', 'अभिजित', 'Abhijit') },
      { id: 'vijaya', time: windows.vijaya.start, show: good(windows.vijaya.start), name: L('ବିଜୟ', 'विजय', 'Vijaya') },
      { id: 'sunset', time: windows.sunset, show: true, name: L('ସୂର୍ଯ୍ୟାସ୍ତ', 'सूर्यास्त', 'Sunset') },
    ].filter((q) => q.show && timeStrToMinutes(q.time) >= 0);
  }, [windows, language]);

  const digit = (on: boolean) => `min-h-[3.25rem] min-w-[3.75rem] cursor-pointer rounded-2xl px-2 text-[2rem] font-bold leading-none ${on ? 'dj-pl-gold' : 'text-dj-text'}`;
  const angle = mode === 'hour' ? (hour % 12) * 30 : min * 6;

  const sheet = (
    <div className={`${skin} dj-page fixed inset-0 z-[10050] flex items-center justify-center bg-black/75 p-3 animate-fade-in`} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-label={L('ସମୟ ବାଛନ୍ତୁ', 'समय चुनें', 'Choose a time')} data-testid="planner-time-picker" className="dj-pl-window max-h-[94dvh] w-full max-w-sm space-y-3.5 overflow-y-auto rounded-3xl p-4 text-center shadow-2xl">
        <div className="flex items-center justify-between">
          <h3 className="text-[1.125rem] font-bold text-dj-text">{L('ସମୟ ବାଛନ୍ତୁ', 'समय चुनें', 'Choose a time')}</h3>
          <button type="button" onClick={onClose} aria-label={L('ବନ୍ଦ କରନ୍ତୁ', 'बंद करें', 'Close')} className="grid h-11 w-11 cursor-pointer place-items-center rounded-full text-dj-muted">
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        <div className="flex items-center justify-center gap-2">
          <button type="button" aria-pressed={mode === 'hour'} aria-label={L('ଘଣ୍ଟା', 'घंटा', 'Hour')} onClick={() => setMode('hour')} className={digit(mode === 'hour')}>
            {two(hour)}
          </button>
          <span className="text-[1.75rem] font-bold text-dj-accent">:</span>
          <button type="button" aria-pressed={mode === 'minute'} aria-label={L('ମିନିଟ୍', 'मिनट', 'Minute')} onClick={() => setMode('minute')} className={digit(mode === 'minute')}>
            {two(min)}
          </button>
          <div className="ml-1 flex flex-col gap-1">
            {[
              { on: !pm, set: () => setMinutes(minutes % 720), label: L('ଦିନ ୧୨ ପୂର୍ବରୁ', 'दोपहर से पहले', 'AM') },
              { on: pm, set: () => setMinutes((minutes % 720) + 720), label: L('ଦିନ ୧୨ ପରେ', 'दोपहर के बाद', 'PM') },
            ].map((x) => (
              <button key={x.label} type="button" aria-pressed={x.on} onClick={x.set} className="dj-pl-chip !px-3 !text-[0.75rem]">
                {x.label}
              </button>
            ))}
          </div>
        </div>

        <div className="relative mx-auto h-[15rem] w-[15rem] select-none rounded-full dj-pl-dial">
          <div
            aria-hidden="true"
            className="absolute left-1/2 top-1/2 h-[37%] w-0.5 origin-bottom bg-dj-accent transition-transform duration-200"
            style={{ transform: `translate(-50%, -100%) rotate(${angle}deg)` }}
          />
          <span aria-hidden="true" className="absolute left-1/2 top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-dj-accent" />
          {(mode === 'hour' ? HOURS : MINUTES).map((val, i) => {
            const a = ((i * 30 - 90) * Math.PI) / 180;
            const on = mode === 'hour' ? hour === val : min === val;
            return (
              <button
                key={val}
                type="button"
                aria-pressed={on}
                onClick={() => (mode === 'hour' ? setHour(val) : setMinutes(h24 * 60 + val))}
                style={{ left: `${50 + 40 * Math.cos(a)}%`, top: `${50 + 40 * Math.sin(a)}%` }}
                className={`absolute grid h-11 w-11 -translate-x-1/2 -translate-y-1/2 cursor-pointer place-items-center rounded-full text-[1rem] font-bold ${on ? 'dj-pl-gold' : 'text-dj-text'}`}
              >
                {mode === 'minute' ? two(val) : formatNumber(val)}
              </button>
            );
          })}
        </div>

        {quick.length > 0 && (
          <div className="flex flex-wrap justify-center gap-1.5">
            {quick.map((q) => (
              <button key={q.id} type="button" data-testid={`time-preset-${q.id}`} aria-pressed={timeStrToMinutes(q.time) === minutes} onClick={() => setMinutes(timeStrToMinutes(q.time))} className="dj-pl-chip !px-3">
                {q.name} {formatTime(q.time)}
              </button>
            ))}
          </div>
        )}
        <button
          type="button"
          data-testid="planner-time-ok"
          onClick={() => {
            onConfirm(formatMinutesTo12hTime(minutes));
            onClose();
          }}
          className="dj-pl-gold flex min-h-[3.25rem] w-full cursor-pointer items-center justify-center gap-2 rounded-2xl text-[1rem] font-bold"
        >
          <Check className="h-5 w-5" aria-hidden="true" />
          {formatTime(formatMinutesTo12hTime(minutes))} {L('ରଖନ୍ତୁ', 'रखें', 'Set')}
        </button>
      </div>
    </div>
  );
  // Over the Planner's full-screen tools (z 10030): portal to <body> on top.
  return typeof document !== 'undefined' ? createPortal(sheet, document.body) : sheet;
};
