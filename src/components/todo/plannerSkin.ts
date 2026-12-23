// Colours of the Planner page and of every window opened from it (index.css, "Planner, three looks").
// The windows are drawn on <body>, so each takes the class itself; the look comes through the context.
import { createContext, useContext } from 'react';
import { DEFAULT_PLANNER_LOOK, type PlannerLook } from '../../core/todo/plannerLook';

export const PlannerLookContext = createContext<PlannerLook>(DEFAULT_PLANNER_LOOK);
export const usePlannerLook = (): PlannerLook => useContext(PlannerLookContext);

/** Small windows and notes. */
export const plannerSkin = (look: PlannerLook): string => `dj-planner dj-${look}`;
export const plannerPageSkin = (look: PlannerLook): string => `${plannerSkin(look)} dj-planner-page dj-${look}-page`;
/** Full screens. */
export const plannerScreenSkin = (look: PlannerLook): string => `${plannerSkin(look)} dj-${look}-screen`;
/** Letters and icons in the colour of a task stand on dark velvet or on light paper. */
export const isPaperLook = (look: PlannerLook): boolean => look !== 'ghadi';
