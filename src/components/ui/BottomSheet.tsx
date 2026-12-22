import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { useBackToClose } from '../../core/ui/useBackToClose';

interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  closeLabel: string;
  children: React.ReactNode;
  /** Optional sticky footer (e.g. a primary button). */
  footer?: React.ReactNode;
  testId?: string;
  /** Own key: the Android back button then closes this sheet first. */
  backKey?: string;
  /** Above a full screen that lies higher than the usual sheet (first launch). */
  zClass?: string;
  /** Colours of the page it belongs to (first launch: 'dj-sunrise'). */
  skin?: string;
}

/**
 * Phone-first bottom sheet: slides up from the bottom on phones,
 * becomes a centred card on tablets. Uses the user's theme tokens.
 */
export const BottomSheet: React.FC<BottomSheetProps> = ({ open, onClose, title, closeLabel, children, footer, testId, backKey, zClass = 'z-[10040]', skin = '' }) => {
  useBackToClose(Boolean(backKey) && open, backKey || 'djSheet', onClose);
  useEffect(() => {
    if (!open || typeof window === 'undefined') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onClose]);

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div
      data-testid={testId}
      className={`${skin} fixed inset-0 ${zClass} flex items-end sm:items-center justify-center bg-black/60 print:hidden`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="w-full sm:max-w-lg max-h-[90vh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-dj-bg text-dj-text border border-dj-line shadow-2xl"
        style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
      >
        <div className="shrink-0 flex items-center justify-between gap-3 px-5 pt-3 pb-2">
          <h2 className="text-lg font-semibold">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={closeLabel}
            className="w-11 h-11 -mr-2 rounded-full flex items-center justify-center text-dj-muted hover:bg-dj-surface active:scale-95 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-4 pb-4">{children}</div>
        {footer && <div className="shrink-0 px-4 pb-4 pt-2 border-t border-dj-line">{footer}</div>}
      </div>
    </div>,
    document.body
  );
};
