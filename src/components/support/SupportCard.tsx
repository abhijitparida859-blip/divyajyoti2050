// The quiet way to "Support the app" on a page: one row, never a popup, never above the tools
// people came for. Places: Panchang "See all" sheet (below everything) and the Services menu.
import React from 'react';
import { ChevronRight } from 'lucide-react';
import type { Language } from '../../localization/i18n';
import { SevaIcon } from '../layout/SevaIcons';

const TITLE = { or: 'ଆପ୍‌କୁ ସହଯୋଗ କରନ୍ତୁ', hi: 'ऐप को सहयोग दें', en: 'Support the app' };
const NOTE = {
  or: 'ଆପଣଙ୍କ ସହଯୋଗରେ ଏହି ଆପ୍ ଆହୁରି ଉନ୍ନତ ହୁଏ',
  hi: 'आपके सहयोग से यह ऐप और बेहतर बनता है',
  en: 'Your support helps make this app better',
};

export const SupportCard: React.FC<{ language: Language; testId: string; onOpen: () => void; className?: string }> = ({ language, testId, onOpen, className = '' }) => (
  <button
    type="button"
    data-testid={testId}
    onClick={onOpen}
    className={`flex w-full items-center gap-3 rounded-2xl border border-dj-accent/40 bg-dj-accent/10 p-3 text-left text-dj-text shadow-sm cursor-pointer active:scale-[0.99] ${className}`}
  >
    <span className="shrink-0 rounded-xl bg-[#fff1d6] p-1.5">
      <SevaIcon id="support" className="w-9 h-9" />
    </span>
    <span className="min-w-0 flex-1">
      <span className="block text-base font-bold leading-snug">{TITLE[language]}</span>
      <span className="block text-sm leading-snug text-dj-muted">{NOTE[language]}</span>
    </span>
    <ChevronRight className="h-5 w-5 shrink-0 text-dj-muted" aria-hidden="true" />
  </button>
);
