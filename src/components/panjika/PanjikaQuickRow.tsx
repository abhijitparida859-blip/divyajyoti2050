// Five picture shortcuts under the "Now" card, for things that sit further down the page
// or behind a sub-tab. Names, icons and targets come from the Services menu list.
import React from 'react';
import type { Language } from '../../localization/i18n';
import { requestPanjikaTarget } from '../../core/ui/panjikaTarget';
import { SEVA_GROUPS } from '../layout/SevaMenu';
import { SevaIcon, type SevaIconId } from '../layout/SevaIcons';

const QUICK_IDS: readonly SevaIconId[] = ['choghadiya', 'disha', 'lagna', 'book', 'status'];
const QUICK_ITEMS = QUICK_IDS.map((id) => SEVA_GROUPS.flatMap((g) => g.items).find((i) => i.icon === id)!);

export const PanjikaQuickRow: React.FC<{ language: Language }> = ({ language }) => (
  <nav
    data-testid="panjika-quick-row"
    aria-label={language === 'or' ? 'ଶୀଘ୍ର ସେବା' : language === 'hi' ? 'झटपट सेवाएँ' : 'Quick links'}
    className="flex flex-wrap justify-center gap-1.5"
  >
    {QUICK_ITEMS.map((item) => (
      <button
        key={item.icon}
        type="button"
        data-testid={`quick-${item.icon}`}
        onClick={() => item.target && requestPanjikaTarget(item.target)}
        className="flex flex-col items-center basis-[3.75rem] grow max-w-[8rem] gap-1.5 rounded-2xl py-1.5 min-h-[5rem] text-center text-dj-text cursor-pointer active:scale-95"
      >
        <span className="rounded-full border border-dj-line bg-[#fff1d6] p-2.5 shadow-sm">
          <SevaIcon id={item.icon} className="w-8 h-8" />
        </span>
        <span className="text-xs font-semibold leading-tight break-words max-w-full">{item.label[language]}</span>
      </button>
    ))}
  </nav>
);
