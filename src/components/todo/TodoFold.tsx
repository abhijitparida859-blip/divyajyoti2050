// ============================================================================
//  TODO FOLD — one tool of the Planner
//  • On the page: a small tile (icon, name, one live fact), four in a row.
//    `hideTile` leaves the tile out: the New task tool is opened by the + button.
//  • A tap opens the tool on its own full screen with a back arrow; Esc and the Android back
//    button close it.
//  • The body stays mounted while closed (hidden attribute), so the focus timer, the new-task
//    form and the filters survive closing.
// ============================================================================
import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, Hourglass, ListChecks, Sunrise, TrendingUp, type LucideIcon } from 'lucide-react';
import { useI18n } from '../../localization/i18n';
import { useBackToClose } from '../../core/ui/useBackToClose';
import { PlannerIcon, type PlannerIconId } from './PlannerIcons';
import { plannerScreenSkin, usePlannerLook } from './plannerSkin';

/** The river and the lotus have plain line icons on their tiles, the watch the drawn ones. */
const LINE_ICON: Partial<Record<PlannerIconId, LucideIcon>> = { tasks: ListChecks, routine: Sunrise, timer: Hourglass, progress: TrendingUp };

export interface TodoFoldProps {
  id: string;
  art: PlannerIconId;
  /** Full name, shown at the top of the open screen. */
  title: string;
  /** Short name on the tile (one or two words). Falls back to the title. */
  tileLabel?: string;
  /** Live fact on the tile, e.g. "3 left". */
  value?: string;
  hideTile?: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: React.ReactNode;
}

export const TodoFold: React.FC<TodoFoldProps> = ({ id, art, title, tileLabel, value, hideTile = false, open, onOpenChange, children }) => {
  const { language } = useI18n();
  const look = usePlannerLook();
  const Line = look === 'ghadi' ? undefined : LINE_ICON[art];
  const close = () => onOpenChange(false);
  const bodyId = `todo-fold-body-${id}`;
  // The tool screen lives on <body> (like DetailScreen) so the fixed app header and bottom bar
  // cannot cover it. Server render / tests keep it inline (no document, no portal).
  const [onBody, setOnBody] = useState(false);
  useEffect(() => setOnBody(true), []);

  useBackToClose(open, `djPlanner_${id}`, close);
  useEffect(() => {
    if (!open || typeof document === 'undefined') return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.getElementById(bodyId)?.focus();
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open, bodyId]);

  const screenEl = (
    <div
      id={bodyId}
      hidden={!open}
      role="dialog"
      aria-modal="true"
      aria-label={title}
      tabIndex={-1}
      onKeyDown={(e) => {
        if (e.key !== 'Escape') return;
        const windows = document.querySelectorAll('[role="dialog"][aria-modal="true"]:not([hidden])');
        if (windows[windows.length - 1] === e.currentTarget) close();
      }}
      data-tool={id}
      className={`${open ? 'flex' : ''} ${plannerScreenSkin(look)} dj-page fixed inset-0 z-[10030] flex-col text-dj-text outline-none print:hidden`}
    >
      <div data-testid={`todo-fold-head-${id}`} className="dj-pl-head flex items-center gap-2.5 px-3 py-2 pt-[max(0.5rem,env(safe-area-inset-top))]">
        <button
          type="button"
          data-testid={`todo-fold-back-${id}`}
          onClick={close}
          aria-label={language === 'or' ? 'ପଛକୁ ଯାଆନ୍ତୁ' : language === 'hi' ? 'वापस जाएँ' : 'Go back'}
          className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-dj-text/12 active:scale-95"
        >
          <ArrowLeft className="h-6 w-6" aria-hidden="true" />
        </button>
        <h2 className="min-w-0 flex-1 text-[1.25rem] font-bold leading-tight">{title}</h2>
      </div>
      <div className="flex-1 overflow-y-auto overflow-x-hidden overscroll-contain px-3 pt-1 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <div className="mx-auto w-full max-w-2xl space-y-3">{children}</div>
      </div>
    </div>
  );

  return (
    <section id={`todo-fold-${id}`} data-testid={`todo-fold-${id}`} className={hideTile ? 'hidden' : 'min-w-0'}>
      {!hideTile && (
        <button
          type="button"
          aria-expanded={open}
          aria-controls={bodyId}
          aria-label={[title, value].filter(Boolean).join(': ')}
          data-testid={`todo-fold-toggle-${id}`}
          onClick={() => onOpenChange(!open)}
          className="dj-3d-press dj-pl-tile flex h-full w-full cursor-pointer flex-col items-center gap-1 px-0.5 pb-1.5 pt-2 text-center"
        >
          {Line ? (
            <Line className="dj-pl-tile-icon h-[1.375rem] w-[1.375rem]" aria-hidden="true" />
          ) : (
            <span className="dj-pl-coin grid h-10 w-10 place-items-center rounded-full" aria-hidden="true">
              <PlannerIcon id={art} className="h-6 w-6" />
            </span>
          )}
          <span className="block w-full text-[min(0.8125rem,3.7vw)] font-bold leading-tight">{tileLabel || title}</span>
          {value && (
            <span data-testid={`todo-fold-value-${id}`} className="dj-pl-tile-fact block w-full text-[min(0.75rem,3.4vw)] leading-tight">
              {value}
            </span>
          )}
        </button>
      )}
      {onBody && typeof document !== 'undefined' ? createPortal(screenEl, document.body) : screenEl}
    </section>
  );
};
