import React from 'react';
import { BookOpen, CalendarDays, Check, ChevronDown, ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';
import type { Language } from '../../localization/i18n';
import { addCivilDays } from '../../core/astronomy/istTime';
import { BottomSheet } from '../ui/BottomSheet';

/** Supported Panchang range (matches the astronomical engine's verified window). */
export const PANJIKA_MIN_DATE = '1900-01-01';
export const PANJIKA_MAX_DATE = '2150-12-31';

/** Shift a YYYY-MM-DD civil date by whole days, clamped to 1900–2150. */
export function shiftIsoDate(iso: string, deltaDays: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return iso;
  const p = addCivilDays({ year: y, month: m - 1, day: d }, deltaDays);
  const next = `${String(p.year).padStart(4, '0')}-${String(p.month + 1).padStart(2, '0')}-${String(p.day).padStart(2, '0')}`;
  if (next < PANJIKA_MIN_DATE) return PANJIKA_MIN_DATE;
  if (next > PANJIKA_MAX_DATE) return PANJIKA_MAX_DATE;
  return next;
}

interface DateBarProps {
  language: Language;
  selectedDate: string;
  onChangeDate: (iso: string) => void;
  isViewingToday: boolean;
  onGoToday: () => void;
  weekdayLabel: string;
  dateLabel: string;
  /** On the live sky: white words, no card. */
  onSky?: boolean;
}

/**
 * One-line date bar of the Panchang page: ‹ previous day · date (tap = calendar) · next day ›,
 * plus a "Today" shortcut while another date is shown. The Panchang tradition chip lives in the
 * hero card, next to the month name it decides.
 */
export const PanjikaDateBar = React.forwardRef<HTMLDivElement, DateBarProps>(
  ({ language, selectedDate, onChangeDate, isViewingToday, onGoToday, weekdayLabel, dateLabel, onSky = false }, ref) => {
    const L = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);
    const atMin = selectedDate <= PANJIKA_MIN_DATE;
    const atMax = selectedDate >= PANJIKA_MAX_DATE;

    const arrowCls = `shrink-0 w-11 h-11 rounded-full flex items-center justify-center disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer active:scale-95 ${
      onSky ? 'text-white bg-white/15 hover:bg-white/25' : 'text-dj-text bg-dj-surface-2 hover:bg-dj-line'
    }`;

    return (
      <div
        ref={ref}
        data-testid="panjika-top-controls"
        className={onSky ? 'text-white' : 'dj-gloss rounded-3xl border border-dj-line bg-dj-surface text-dj-text p-1.5 sm:p-2'}
      >
        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            data-testid="panjika-prev-day-btn"
            onClick={() => onChangeDate(shiftIsoDate(selectedDate, -1))}
            disabled={atMin}
            aria-label={L('ପୂର୍ବ ଦିନ', 'पिछला दिन', 'Previous day')}
            className={arrowCls}
          >
            <ChevronLeft className="w-6 h-6" />
          </button>

          {/* Tapping the date opens the device's calendar picker */}
          <div className={`relative flex-1 min-w-0 rounded-2xl transition-colors ${onSky ? '' : 'hover:bg-dj-surface-2'}`}>
            <div className="flex items-center justify-center gap-2 min-h-[2.75rem] px-1 text-center pointer-events-none">
              {!onSky && <CalendarDays className="hidden min-[400px]:block w-5 h-5 shrink-0 text-dj-accent" aria-hidden="true" />}
              <div className="min-w-0 leading-tight">
                <div className="text-base font-semibold break-words">{weekdayLabel.split(' (')[0]}</div>
                <div className={`text-sm break-words ${onSky ? 'text-white/90' : 'text-dj-muted'}`}>{dateLabel}</div>
              </div>
              <ChevronDown className={`w-4 h-4 shrink-0 ${onSky ? 'text-white/80' : 'text-dj-muted'}`} aria-hidden="true" />
            </div>
            <input
              type="date"
              data-testid="panjika-date-input"
              aria-label={L('ତାରିଖ ବାଛନ୍ତୁ', 'तारीख चुनें', 'Choose date')}
              min={PANJIKA_MIN_DATE}
              max={PANJIKA_MAX_DATE}
              value={selectedDate}
              onClick={(e) => {
                try {
                  e.currentTarget.showPicker?.();
                } catch {
                  /* some WebViews block showPicker — the native tap still opens it */
                }
              }}
              onChange={(e) => {
                const v = e.target.value;
                if (v && v >= PANJIKA_MIN_DATE && v <= PANJIKA_MAX_DATE) onChangeDate(v);
              }}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            />
          </div>

          {!isViewingToday && (
            <button
              type="button"
              data-testid="panjika-today-btn"
              onClick={onGoToday}
              className="shrink-0 inline-flex items-center gap-1 rounded-full bg-dj-accent text-dj-on-accent px-3 min-h-[2.75rem] text-sm font-semibold cursor-pointer active:scale-95"
            >
              <RotateCcw className="hidden min-[400px]:block w-4 h-4" aria-hidden="true" />
              {L('ଆଜି', 'आज', 'Today')}
            </button>
          )}

          <button
            type="button"
            data-testid="panjika-next-day-btn"
            onClick={() => onChangeDate(shiftIsoDate(selectedDate, 1))}
            disabled={atMax}
            aria-label={L('ପରବର୍ତ୍ତୀ ଦିନ', 'अगला दिन', 'Next day')}
            className={arrowCls}
          >
            <ChevronRight className="w-6 h-6" />
          </button>
        </div>
      </div>
    );
  }
);
PanjikaDateBar.displayName = 'PanjikaDateBar';

interface PaddhatiChipProps {
  label: string;
  title: string;
  /** Id of the selected tradition/edition (exposed as data-paddhati-id). */
  paddhatiId?: string;
  onOpen: () => void;
}

/** Chip showing the Panchang tradition in use (Purnimanta, Amanta, Odia Panji …); opens the picker sheet. */
export const PanjikaPaddhatiChip: React.FC<PaddhatiChipProps> = ({ label, title, paddhatiId, onOpen }) => (
  <button
    type="button"
    data-testid="panjika-paddhati-btn"
    data-paddhati-id={paddhatiId}
    onClick={onOpen}
    aria-label={`${title}: ${label}`}
    className="max-w-full inline-flex items-center gap-2 rounded-full border border-dj-line bg-dj-surface-2 px-3.5 min-h-[2.75rem] text-sm font-medium text-dj-text hover:border-dj-accent/60 cursor-pointer active:scale-[0.98]"
  >
    <BookOpen className="w-4 h-4 shrink-0 text-dj-accent" aria-hidden="true" />
    <span className="min-w-0 py-1 text-left leading-snug line-clamp-2">{label}</span>
    <ChevronDown className="w-4 h-4 shrink-0 text-dj-muted" aria-hidden="true" />
  </button>
);

export interface PaddhatiOption {
  id: string;
  label: string;
  description?: string;
}

interface PaddhatiSheetProps {
  open: boolean;
  onClose: () => void;
  language: Language;
  title: string;
  options: PaddhatiOption[];
  selectedId: string;
  onSelect: (id: string) => void;
  /** Short note about how the chosen tradition differs (from the engine). */
  noteText?: string;
}

/** Bottom sheet to choose the Panchang tradition (Purnimanta, Amanta, Solar, Odia Panji …). */
export const PanjikaPaddhatiSheet: React.FC<PaddhatiSheetProps> = ({
  open,
  onClose,
  language,
  title,
  options,
  selectedId,
  onSelect,
  noteText,
}) => {
  const L = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);
  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={title}
      closeLabel={L('ବନ୍ଦ କରନ୍ତୁ', 'बंद करें', 'Close')}
      testId="panjika-paddhati-sheet"
      backKey="djPaddhatiSheet"
    >
      <div className="space-y-3">
        {noteText && (
          <div
            data-testid="panjika-edition-note"
            className="rounded-2xl border border-dj-line bg-dj-surface p-3 text-sm text-dj-muted space-y-1"
          >
            <p className="text-dj-text leading-relaxed">{noteText}</p>
          </div>
        )}
        <div role="radiogroup" aria-label={title} className="space-y-2">
          {options.map((opt) => {
            const active = opt.id === selectedId;
            return (
              <button
                key={opt.id}
                type="button"
                role="radio"
                aria-checked={active}
                data-testid={`panjika-paddhati-option-${opt.id}`}
                onClick={() => {
                  onSelect(opt.id);
                  onClose();
                }}
                className={`w-full text-left rounded-2xl border px-4 py-3 min-h-[3rem] flex items-start gap-3 cursor-pointer transition-colors ${
                  active ? 'border-dj-accent bg-dj-accent/10' : 'border-dj-line bg-dj-surface hover:border-dj-accent/50'
                }`}
              >
                <span
                  className={`mt-0.5 w-5 h-5 shrink-0 rounded-full border-2 flex items-center justify-center ${
                    active ? 'border-dj-accent bg-dj-accent text-dj-on-accent' : 'border-dj-muted'
                  }`}
                  aria-hidden="true"
                >
                  {active && <Check className="w-3 h-3" />}
                </span>
                <span className="min-w-0">
                  <span className="block text-base font-medium text-dj-text">{opt.label}</span>
                  {opt.description && (
                    <span className="block mt-0.5 text-sm text-dj-muted leading-snug">{opt.description}</span>
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </BottomSheet>
  );
};
