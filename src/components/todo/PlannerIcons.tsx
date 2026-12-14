// Colour icons for the Planner tool cards, drawn for this app in the same flat style and
// palette as the Services menu icons (layout/SevaIcons.tsx). No image files.
import React from 'react';

const O = '#ea7317'; // saffron
const Y = '#f5b942'; // gold
const M = '#9b1c31'; // maroon
const G = '#2f855a'; // leaf
const B = '#1e4e8c'; // sky blue
const T = '#0f766e'; // teal
const C = '#fff4dc'; // cream

export type PlannerIconId = 'tasks' | 'routine' | 'timer' | 'progress' | 'add' | 'muhurat' | 'calendar';

const ICONS: Record<PlannerIconId, React.ReactNode> = {
  // A palm-leaf list with three ticks: the full task list
  tasks: (
    <>
      <rect x="8" y="6" width="32" height="37" rx="6" fill={B} />
      <rect x="11.5" y="9.5" width="25" height="30" rx="3.5" fill={C} />
      {[17, 25, 33].map((y, i) => (
        <g key={y}>
          <rect x="14.5" y={y - 3} width="6" height="6" rx="1.6" fill={i < 2 ? G : '#d9cdb4'} />
          {i < 2 && <path d={`M15.8 ${y}l1.5 1.5 2.4-3`} stroke={C} strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />}
          <path d={`M24 ${y}h9.5`} stroke={i < 2 ? B : M} strokeWidth="2.4" strokeLinecap="round" />
        </g>
      ))}
    </>
  ),
  // Rising sun over a loop arrow: a routine that comes back every day
  routine: (
    <>
      <path d="M8 28a16 16 0 0 1 32 0z" fill={O} />
      <path d="M24 5v5M10.5 11.5l3.5 3.5M37.5 11.5L34 15M5 24h4M39 24h4" stroke={Y} strokeWidth="3" strokeLinecap="round" />
      <path d="M9 35.5h24" stroke={M} strokeWidth="3.4" strokeLinecap="round" />
      <path d="M29 30.5l5.5 5-5.5 5" stroke={M} strokeWidth="3.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M39 41H15" stroke={G} strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  // Ghati jal-ghadi: the old Indian water clock bowl (1 ghati = 24 minutes)
  timer: (
    <>
      <path d="M7 19h34c0 12-7 21-17 21S7 31 7 19z" fill={T} />
      <path d="M7 19h34" stroke={Y} strokeWidth="3.4" strokeLinecap="round" />
      <path d="M13 26c3 2 6 2 9 0s6-2 9 0 5 2 5 2" stroke={C} strokeWidth="2.2" fill="none" strokeLinecap="round" />
      <circle cx="24" cy="36" r="2.4" fill={Y} />
      <path d="M24 4v9" stroke={B} strokeWidth="2.6" strokeLinecap="round" />
      <path d="M24 13c-2.6 0-4 1.6-4 3.4 0 1.8 1.6 2.6 4 2.6s4-.8 4-2.6c0-1.8-1.4-3.4-4-3.4z" fill={B} />
    </>
  ),
  // Three rings of a chakra, filled part way: progress
  progress: (
    <>
      <circle cx="24" cy="24" r="18" fill="none" stroke="#e9dcc0" strokeWidth="4.2" />
      <path d="M24 6a18 18 0 0 1 17.1 23.6" stroke={M} strokeWidth="4.2" fill="none" strokeLinecap="round" />
      <circle cx="24" cy="24" r="11.5" fill="none" stroke="#e9dcc0" strokeWidth="4" />
      <path d="M24 12.5a11.5 11.5 0 1 1-10.9 15.2" stroke={O} strokeWidth="4" fill="none" strokeLinecap="round" />
      <circle cx="24" cy="24" r="5.2" fill={Y} />
      <path d="M21.6 24l1.7 1.7 3-3.4" stroke={M} strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  // A lotus with a plus: add a new task
  add: (
    <>
      <path d="M24 9c5 5 6 11 0 19-6-8-5-14 0-19z" fill={O} />
      <path d="M22 28c-8 0-12-5-13-11 7 0 12 4 13 11zM26 28c8 0 12-5 13-11-7 0-12 4-13 11z" fill={M} />
      <path d="M10 31h28c-2 6-7 9-14 9s-12-3-14-9z" fill={G} />
      <circle cx="37" cy="37" r="8.5" fill={Y} stroke={C} strokeWidth="2" />
      <path d="M37 33v8M33 37h8" stroke={M} strokeWidth="2.6" strokeLinecap="round" />
    </>
  ),
  // Kalash with a sun: good times (opens the Panchang page)
  muhurat: (
    <>
      <path d="M12 24h24l-3 14a4 4 0 0 1-4 3H19a4 4 0 0 1-4-3z" fill={O} />
      <path d="M11 21h26v5H11z" fill={Y} />
      <path d="M24 6c5 4 6 8 0 15-6-7-5-11 0-15z" fill={M} />
      <path d="M22 21c-7 0-10-4-11-9 6 0 10 3 11 9zM26 21c7 0 10-4 11-9-6 0-10 3-11 9z" fill={G} />
    </>
  ),
  // Wall calendar with a marked day: good days (opens the Calendar page)
  calendar: (
    <>
      <rect x="7" y="10" width="34" height="31" rx="5" fill={C} stroke={B} strokeWidth="2.4" />
      <path d="M7 15a5 5 0 0 1 5-5h24a5 5 0 0 1 5 5v4H7z" fill={M} />
      <path d="M16 6v8M32 6v8" stroke={Y} strokeWidth="3" strokeLinecap="round" />
      <circle cx="30" cy="31" r="5" fill={O} />
      <path d="M13 26h6M13 32h6M21 26h4" stroke={B} strokeWidth="2.2" strokeLinecap="round" />
    </>
  ),
};

/** Accent colour of each Planner tool, used for the card tint and the screen's top band. */
export const PLANNER_TONE: Record<PlannerIconId, string> = {
  tasks: B,
  routine: O,
  timer: T,
  progress: M,
  add: Y,
  muhurat: O,
  calendar: B,
};

export const PlannerIcon: React.FC<{ id: PlannerIconId; className?: string }> = ({ id, className = 'w-8 h-8' }) => (
  <svg viewBox="0 0 48 48" className={className} aria-hidden="true" focusable="false">
    {ICONS[id]}
  </svg>
);
