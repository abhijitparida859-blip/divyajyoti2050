// ============================================================================
//  TODO FOLD — one closed row per tool on the phone-first To-do page
//  • Row: icon, title, one-line hint, chevron (≥ 44px tap target, dj-* tokens)
//  • Body stays mounted while closed (hidden attribute) so state such as the
//    focus timer, the new-task form and the filters survives folding.
//  • `stage` wraps not-yet-redesigned dark panels in .dj-stage so they keep a
//    dark canvas in light themes.
// ============================================================================
import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

export interface TodoFoldProps {
  id: string;
  icon: React.ReactNode;
  title: string;
  hint?: string;
  /** Small value shown on the right of the row (e.g. "3/5"). */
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
  hint,
  badge,
  defaultOpen = false,
  open,
  onOpenChange,
  stage = true,
  children,
}) => {
  const [innerOpen, setInnerOpen] = useState(defaultOpen);
  const isOpen = open ?? innerOpen;
  const toggle = () => {
    const next = !isOpen;
    if (open === undefined) setInnerOpen(next);
    onOpenChange?.(next);
  };
  const bodyId = `todo-fold-body-${id}`;

  return (
    <section
      id={`todo-fold-${id}`}
      data-testid={`todo-fold-${id}`}
      className="rounded-3xl border border-dj-line bg-dj-surface dj-gloss scroll-mt-20"
    >
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls={bodyId}
        data-testid={`todo-fold-toggle-${id}`}
        onClick={toggle}
        className="dj-3d-press w-full min-h-[3.25rem] flex items-center gap-3 px-4 py-3 text-left rounded-3xl"
      >
        <span className="dj-3d-tile w-10 h-10 rounded-2xl grid place-items-center shrink-0" aria-hidden="true">
          {icon}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[0.9375rem] font-bold text-dj-text leading-tight">{title}</span>
          {hint && <span className="block text-[0.75rem] text-dj-muted leading-snug mt-0.5 truncate">{hint}</span>}
        </span>
        {badge && (
          <span className="text-[0.75rem] font-bold text-dj-accent bg-dj-accent/10 rounded-full px-2 py-0.5 shrink-0">
            {badge}
          </span>
        )}
        <ChevronDown
          aria-hidden="true"
          className={`w-5 h-5 text-dj-muted shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`}
        />
      </button>
      <div id={bodyId} hidden={!isOpen}>
        <div className={`${stage ? 'dj-stage' : ''} px-1.5 pb-1.5 sm:px-2 sm:pb-2`}>
          <div className="space-y-4">{children}</div>
        </div>
      </div>
    </section>
  );
};
