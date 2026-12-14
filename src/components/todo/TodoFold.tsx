// ============================================================================
//  TODO FOLD — one 3D tile per tool on the phone-first Planner page
//  • The page shows only a small raised tile (icon + short name), so the page
//    stays short: Aaj ke kaam, the 3D watch and one grid of tiles.
//  • A tap opens the tool on its own full screen (like the Panchang page's
//    picture tiles) with a back arrow; Esc and the Android back button close it.
//  • The body stays mounted while closed (hidden attribute) so state such as the
//    focus timer, the new-task form and the filters survives closing.
//  • `stage` wraps not-yet-redesigned dark panels in .dj-stage so they keep a
//    dark canvas in light themes.
// ============================================================================
import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft } from "lucide-react";
import { useI18n } from "../../localization/i18n";
import { useBackToClose } from "../../core/ui/useBackToClose";

export interface TodoFoldProps {
  id: string;
  icon: React.ReactNode;
  /** Full name, shown at the top of the open screen. */
  title: string;
  /** Short name under the tile (one or two words). Falls back to the title. */
  tileLabel?: string;
  hint?: string;
  /** Small value on the tile's corner (e.g. "6"). */
  badge?: string;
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
  icon,
  title,
  tileLabel,
  hint,
  badge,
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
      <div className="flex items-center gap-1 border-b border-dj-line bg-dj-surface px-2 py-1.5 pt-[max(0.375rem,env(safe-area-inset-top))]">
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
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full hover:bg-dj-surface-2 cursor-pointer active:scale-95"
        >
          <ArrowLeft className="h-6 w-6" aria-hidden="true" />
        </button>
        <span
          className="dj-3d-tile w-8 h-8 rounded-lg grid place-items-center shrink-0 [&>svg]:w-4 [&>svg]:h-4"
          aria-hidden="true"
        >
          {icon}
        </span>
        <div className="min-w-0 flex-1 pl-1.5">
          <h2 className="truncate text-[1.0625rem] font-bold leading-tight">
            {title}
          </h2>
          {hint && (
            <div className="truncate text-[0.75rem] text-dj-muted">{hint}</div>
          )}
        </div>
      </div>
      <div className="flex-1 overflow-y-auto overscroll-contain px-2 pt-2 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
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
        aria-label={hint ? `${title}: ${hint}` : title}
        data-testid={`todo-fold-toggle-${id}`}
        onClick={() => setOpen(!isOpen)}
        className="dj-3d-press relative w-full min-h-[5.25rem] rounded-2xl border border-dj-line bg-dj-surface dj-gloss flex flex-col items-center justify-center gap-1.5 px-1 py-2 cursor-pointer"
      >
        <span
          className="dj-3d-tile w-10 h-10 rounded-xl grid place-items-center"
          aria-hidden="true"
        >
          {icon}
        </span>
        <span className="text-[0.75rem] font-semibold text-dj-text leading-tight text-center line-clamp-2">
          {tileLabel || title}
        </span>
        {badge && (
          <span
            aria-hidden="true"
            className="absolute top-1.5 right-1.5 min-w-[1.25rem] h-5 px-1 rounded-full bg-dj-accent text-dj-on-accent text-[0.6875rem] font-bold grid place-items-center"
          >
            {badge}
          </span>
        )}
      </button>

      {onBody && typeof document !== "undefined"
        ? createPortal(screenEl, document.body)
        : screenEl}
    </section>
  );
};
