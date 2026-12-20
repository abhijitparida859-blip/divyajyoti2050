// Swipe a task card to the right to tick it (or open it again). The round tick button on the
// card still works, so the swipe is only a shortcut (owner-approved mockup, Dec 2026).
import React, { useRef, useState } from 'react';
import { Check } from 'lucide-react';
import { clampSwipe, swipeTicks } from '../../core/todo/plannerView';

export interface SwipeToDoneProps {
  done: boolean;
  doneLabel: string;
  undoLabel: string;
  onSwipe: () => void;
  testId?: string;
  children: React.ReactNode;
}

const IGNORE = 'input, textarea, select, [contenteditable="true"]';

export const SwipeToDone: React.FC<SwipeToDoneProps> = ({ done, doneLabel, undoLabel, onSwipe, testId, children }) => {
  const [dx, setDx] = useState(0);
  const start = useRef<{ x: number; y: number; id: number } | null>(null);
  const moved = useRef(false);
  const horizontal = useRef<boolean | null>(null);

  const reset = () => {
    start.current = null;
    horizontal.current = null;
    setDx(0);
  };

  return (
    <div className="relative rounded-2xl overflow-hidden" data-testid={testId}>
      <div
        aria-hidden="true"
        className="absolute inset-0 flex items-center gap-1.5 pl-4 text-[0.8125rem] font-bold text-dj-good bg-dj-good/15"
        style={{ opacity: dx > 4 ? 1 : 0 }}
      >
        <Check className="w-4 h-4" strokeWidth={3} />
        {done ? undoLabel : doneLabel}
      </div>
      <div
        className="relative"
        style={{
          transform: dx ? `translateX(${dx}px)` : undefined,
          transition: start.current ? 'none' : 'transform 0.25s ease',
          touchAction: 'pan-y',
        }}
        onPointerDown={e => {
          if (e.button !== 0 || (e.target as HTMLElement).closest(IGNORE)) return;
          start.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
          moved.current = false;
          horizontal.current = null;
        }}
        onPointerMove={e => {
          const s = start.current;
          if (!s || s.id !== e.pointerId) return;
          const ddx = e.clientX - s.x;
          const ddy = e.clientY - s.y;
          if (horizontal.current === null && (Math.abs(ddx) > 8 || Math.abs(ddy) > 8)) {
            horizontal.current = Math.abs(ddx) > Math.abs(ddy);
            if (horizontal.current) {
              try {
                (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
              } catch {
                /* older WebViews */
              }
            }
          }
          if (!horizontal.current) return;
          moved.current = true;
          setDx(clampSwipe(ddx));
        }}
        onPointerUp={() => {
          const fire = horizontal.current && swipeTicks(dx);
          reset();
          if (fire) onSwipe();
        }}
        onPointerCancel={reset}
        onClickCapture={e => {
          if (moved.current) {
            e.stopPropagation();
            e.preventDefault();
            moved.current = false;
          }
        }}
      >
        {children}
      </div>
    </div>
  );
};
