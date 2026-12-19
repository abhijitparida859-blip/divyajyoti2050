// Phones: the finished rows of a list of times wait behind this button, so the running one is on top.
import React from 'react';
import { ChevronDown } from 'lucide-react';
import { useI18n, type Language } from '../../localization/i18n';

export const FinishedToggle: React.FC<{ language: Language; count: number; open: boolean; onToggle: () => void; testId: string }> = ({ language, count, open, onToggle, testId }) => {
  const { formatNumber } = useI18n();
  const L = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);
  return (
    <button
      type="button"
      data-testid={testId}
      aria-expanded={open}
      onClick={onToggle}
      className="mb-1.5 inline-flex min-h-[2.75rem] w-full items-center justify-center gap-1.5 rounded-xl border border-dj-line px-3 text-sm font-semibold text-dj-accent cursor-pointer active:scale-[0.99] md:hidden"
    >
      {open ? L('ସରିଥିବା ସମୟ ଲୁଚାନ୍ତୁ', 'बीते हुए समय छिपाएँ', 'Hide finished times') : L(`ସରିଥିବା ସମୟ (${formatNumber(count)})`, `बीते हुए समय (${formatNumber(count)})`, `Finished times (${count})`)}
      <ChevronDown className={`h-4 w-4 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
    </button>
  );
};
