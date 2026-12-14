// ============================================================================
//  TODO FOLD — one tool card on the phone-first Planner page
//  • The page shows only a small card per tool (drawn colour icon, name, one live
//    value and one line), in an even 2-column grid, like the smart lists of the
//    best to-do apps (Reminders, Things, TickTick). `wide` is the one full-width
//    action card (New task).
//  • A tap opens the tool on its own full screen with a coloured top band in the
//    tool's own colour and a back arrow; Esc and the Android back button close it.
//  • The body stays mounted while closed (hidden attribute) so state such as the
//    focus timer, the new-task form and the filters survives closing.
//  • `stage` wraps a not-yet-themed dark panel in .dj-stage (dark canvas in light
//    themes). Themed tools pass stage={false}.
// ============================================================================
import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, ChevronRight } from "lucide-react";
import { useI18n } from "../../localization/i18n";
import { useBackToClose } from "../../core/ui/useBackToClose";
import { PlannerIcon, PLANNER_TONE, type PlannerIconId } from "./PlannerIcons";

export interface TodoFoldProps {
  id: string;
  /** Drawn colour icon of the tool (also picks the tool's colour). */
  art: PlannerIconId;
  /** Full name, shown at the top of the open screen. */
  title: string;
  /** Short name under the tile (one or two words). Falls back to the title. */
  tileLabel?: string;
  /** One line under the title on the open screen. */
  hint?: string;
  /** One short line under the name on the card (a live fact). */
  subline?: string;
  /** Big live value on the card's top right (e.g. "6", "24:00", "40%"). */
  value?: string;
  /** Full-width action card (used for New task). */
  wide?: boolean;
  defaultOpen?: boolean;
  /** Controlled open state (optional). */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Wrap the body in .dj-stage (dark panels that are not themed yet). */
  stage?: boolean;
  children: React.ReactNode;
}

export const TodoFold: React.FC<TodoFoldProps> = ({
  id,
  art,
  title,
  tileLabel,
  hint,
  subline,
  value,
  wide = false,
  defaultOpen = false,
  open,
  onOpenChange,
  stage = true,
  children,
}) => {
  const { language } = useI18n();
  const [innerOpen, setInnerOpen] = useState(defaultOpen);
  const isOpen = open ?? innerOpen;
  const setOpen = (next: boolean) => {
    if (open === undefined) setInnerOpen(next);
    onOpenChange?.(next);
  };
  const close = () => setOpen(false);
  const bodyId = `todo-fold-body-${id}`;
  const tone = PLANNER_TONE[art];
  // The tool screen lives on <body> (like DetailScreen) so the fixed app header and bottom bar
  // cannot cover it. Server render / tests keep it inline (no document, no portal).
  const [onBody, setOnBody] = useState(false);
  useEffect(() => setOnBody(true), []);

  useBackToClose(isOpen, `djPlanner_${id}`, close);
  useEffect(() => {
    if (!isOpen || typeof document === "undefined") return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.getElementById(bodyId)?.focus();
    return () => {
      document.body.style.overflow = prev;
    };
  }, [isOpen, bodyId]);

  const screenEl = (
    <div
      id={bodyId}
      hidden={!isOpen}
      role="dialog"
      aria-modal="true"
      aria-label={title}
      tabIndex={-1}
      onKeyDown={(e) => {
        if (e.key === "Escape") close();
      }}
      className={`${isOpen ? "flex" : ""} dj-page fixed inset-0 z-[10030] flex-col bg-dj-bg text-dj-text outline-none print:hidden`}
    >
      <div
        data-testid={`todo-fold-head-${id}`}
        className="relative flex items-center gap-2 border-b border-dj-line bg-dj-surface px-2 py-2 pt-[max(0.5rem,env(safe-area-inset-top))] overflow-hidden"
      >
        {/* The tool's own colour, as a soft band behind the title */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-30"
          style={{ background: `linear-gradient(110deg, ${tone} 0%, transparent 70%)` }}
        />
        <button
          type="button"
          data-testid={`todo-fold-back-${id}`}
          onClick={close}
          aria-label={
            language === "or"
              ? "ପଛକୁ ଯାଆନ୍ତୁ"
              : language === "hi"
                ? "वापस जाएँ"
                : "Go back"
          }
          className="relative inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full hover:bg-dj-surface-2 cursor-pointer active:scale-95"
        >
          <ArrowLeft className="h-6 w-6" aria-hidden="true" />
        </button>
        <span className="relative rounded-xl bg-[#fff4dc] p-0.5 shadow-sm shrink-0" aria-hidden="true">
          <PlannerIcon id={art} className="w-8 h-8" />
        </span>
        <div className="relative min-w-0 flex-1">
          <h2 className="truncate text-[1.125rem] font-bold leading-tight">
            {title}
          </h2>
          {hint && (
            <div className="truncate text-[0.75rem] text-dj-muted">{hint}</div>
          )}
        </div>
      </div>
      <div className="flex-1 overflow-y-auto overscroll-contain px-3 pt-3 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <div className={`${stage ? "dj-stage" : ""} mx-auto w-full max-w-2xl`}>
          <div className="space-y-4">{children}</div>
        </div>
      </div>
    </div>
  );

  return (
    <section
      id={`todo-fold-${id}`}
      data-testid={`todo-fold-${id}`}
      className="min-w-0"
    >
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls={bodyId}
        aria-label={[title, value, subline].filter(Boolean).join(": ")}
        data-testid={`todo-fold-toggle-${id}`}
        onClick={() => setOpen(!isOpen)}
        className={`dj-3d-press dj-gloss relative w-full overflow-hidden rounded-2xl border border-dj-line bg-dj-surface text-left cursor-pointer ${
          wide
            ? "min-h-[3.25rem] flex items-center gap-2.5 px-3 py-1.5"
            : "min-h-[5.5rem] flex flex-col justify-between gap-1 p-2.5"
        }`}
      >
        {/* Soft wash of the tool's own colour */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.22]"
          style={{ background: `radial-gradient(120% 90% at 0% 0%, ${tone} 0%, transparent 65%)` }}
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-1"
          style={{ background: tone }}
        />
        {wide ? (
          <>
            <span className="relative rounded-xl bg-[#fff4dc] p-0.5 shadow-sm shrink-0" aria-hidden="true">
              <PlannerIcon id={art} className="w-8 h-8" />
            </span>
            <span className="relative min-w-0 flex-1">
              <span className="block text-[1rem] font-bold leading-tight text-dj-text">
                {tileLabel || title}
              </span>
              {subline && (
                <span className="block truncate text-[0.75rem] text-dj-muted">{subline}</span>
              )}
            </span>
            <ChevronRight className="relative h-5 w-5 shrink-0 text-dj-muted" aria-hidden="true" />
          </>
        ) : (
          <>
            <span className="relative flex items-start justify-between gap-1">
              <span className="rounded-xl bg-[#fff4dc] p-0.5 shadow-sm" aria-hidden="true">
                <PlannerIcon id={art} className="w-8 h-8" />
              </span>
              {value && (
                <span
                  data-testid={`todo-fold-value-${id}`}
                  className="text-[1.5rem] font-extrabold leading-none tabular-nums text-dj-text"
                >
                  {value}
                </span>
              )}
            </span>
            <span className="relative min-w-0">
              <span className="block text-[0.9375rem] font-bold leading-tight text-dj-text line-clamp-2">
                {tileLabel || title}
              </span>
              {subline && (
                <span className="block truncate text-[0.75rem] text-dj-muted">{subline}</span>
              )}
            </span>
          </>
        )}
      </button>

      {onBody && typeof document !== "undefined"
        ? createPortal(screenEl, document.body)
        : screenEl}
    </section>
  );
};
