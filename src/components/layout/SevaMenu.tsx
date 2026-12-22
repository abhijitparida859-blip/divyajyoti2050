// Services menu (the "More" sheet): every service of the app as a picture tile, by topic.
// Panchang tiles open the exact part of the Panchang page (core/ui/panjikaTarget.ts).
import React, { useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { supportReady } from '../../core/support/support';
import { SHUBH_SANDESH_NAME } from '../../core/social/studioName';
import type { Language } from '../../localization/i18n';
import type { PanjikaTarget } from '../../core/ui/panjikaTarget';
import type { CalendarTargetScreen } from '../../core/ui/calendarTarget';
import type { NavTab } from './navTab';
import { SevaIcon, type SevaIconId } from './SevaIcons';

type Tri = { or: string; hi: string; en: string };

export interface SevaItem {
  icon: SevaIconId;
  label: Tri;
  tab: NavTab;
  target?: PanjikaTarget;
  /** Opens this screen of the Calendar page. */
  calendarScreen?: CalendarTargetScreen;
  /** Opens over the current page instead of changing it. */
  action?: 'compass' | 'print' | 'tithiYaad' | 'journey' | 'vivah' | 'support';
}
export interface SevaGroup {
  id: string;
  title: Tri;
  items: SevaItem[];
}

export const SEVA_GROUPS: readonly SevaGroup[] = [
  {
    id: 'panchang',
    title: { or: 'ପାଞ୍ଜି ଓ ମୁହୂର୍ତ୍ତ', hi: 'पंचांग व मुहूर्त', en: 'Panchang & Muhurat' },
    items: [
      { icon: 'muhurat', tab: 'panjika', target: 'muhurat', label: { or: 'ଶୁଭ ମୁହୂର୍ତ୍ତ', hi: 'शुभ मुहूर्त', en: 'Muhurat' } },
      { icon: 'choghadiya', tab: 'panjika', target: 'choghadiya', label: { or: 'ଚୌଘଡ଼ିଆ', hi: 'चौघड़िया', en: 'Choghadiya' } },
      { icon: 'hora', tab: 'panjika', target: 'hora', label: { or: 'ହୋରା', hi: 'होरा', en: 'Hora' } },
      { icon: 'lagna', tab: 'panjika', target: 'lagna', label: { or: 'ଦୈନିକ ଲଗ୍ନ', hi: 'दैनिक लग्न', en: 'Daily Lagna' } },
      { icon: 'compass', tab: 'panjika', action: 'compass', label: { or: 'କମ୍ପାସ୍', hi: 'कंपास', en: 'Compass' } },
      { icon: 'disha', tab: 'panjika', target: 'disha', label: { or: 'ଦିଗଶୂଳ', hi: 'दिशाशूल', en: 'Dishashool' } },
      { icon: 'dosha', tab: 'panjika', target: 'dosha', label: { or: 'ପଞ୍ଚକ ଓ ଭଦ୍ରା', hi: 'पंचक व भद्रा', en: 'Panchak & Bhadra' } },
      { icon: 'book', tab: 'panjika', target: 'book', label: { or: 'ପାଞ୍ଜି ବହି', hi: 'पंचांग पुस्तक', en: 'Panchang book' } },
    ],
  },
  {
    id: 'festivals',
    title: { or: 'ପର୍ବ ଓ ଯୋଜନା', hi: 'पर्व व योजना', en: 'Festivals & Planning' },
    items: [
      { icon: 'festivals', tab: 'panjika', target: 'festivals', label: { or: 'ପର୍ବ ଓ ବ୍ରତ', hi: 'पर्व व व्रत', en: 'Festivals' } },
      { icon: 'calendar', tab: 'calendar', label: { or: 'କ୍ୟାଲେଣ୍ଡର', hi: 'कैलेंडर', en: 'Calendar' } },
      { icon: 'print', tab: 'calendar', action: 'print', label: { or: 'କ୍ୟାଲେଣ୍ଡର ଛାପନ୍ତୁ', hi: 'कैलेंडर छापें', en: 'Print a calendar' } },
      { icon: 'todo', tab: 'todo', label: { or: 'ଶୁଭ ପ୍ଲାନର୍', hi: 'शुभ प्लानर', en: 'Shubh Planner' } },
      { icon: 'status', tab: 'panjika', target: 'status', label: SHUBH_SANDESH_NAME },
      { icon: 'vivah', tab: 'panjika', action: 'vivah', label: { or: 'ବିବାହ ନିମନ୍ତ୍ରଣ', hi: 'विवाह निमंत्रण', en: 'Wedding invitation' } },
      { icon: 'family', tab: 'panjika', action: 'tithiYaad', label: { or: 'ପରିବାରର ତିଥି', hi: 'परिवार की तिथि', en: 'Family Tithi dates' } },
    ],
  },
  {
    id: 'jyotish',
    title: { or: 'ଜ୍ୟୋତିଷ', hi: 'ज्योतिष', en: 'Jyotish' },
    items: [
      { icon: 'rashi', tab: 'panjika', target: 'rashi', label: { or: 'ରାଶିଫଳ', hi: 'राशिफल', en: 'Rashifal' } },
      { icon: 'kundali', tab: 'jataka', label: { or: 'ଜନ୍ମ କୁଣ୍ଡଳୀ', hi: 'जन्म कुंडली', en: 'Kundali' } },
      { icon: 'milan', tab: 'milan', label: { or: 'ବିବାହ ମିଳନ', hi: 'विवाह मिलान', en: 'Marriage match' } },
      { icon: 'palm', tab: 'palm', label: { or: 'ହସ୍ତରେଖା', hi: 'हस्तरेखा', en: 'Palm reading' } },
    ],
  },
  {
    id: 'sadhana',
    title: { or: 'ସାଧନା ଓ ଆକାଶ', hi: 'साधना व आकाश', en: 'Sadhana & Sky' },
    items: [
      { icon: 'mala', tab: 'mala', label: { or: 'ଜପ ମାଳା', hi: 'जप माला', en: 'Japa Mala' } },
      { icon: 'meditation', tab: 'meditation', label: { or: 'ଧ୍ୟାନ', hi: 'ध्यान', en: 'Meditation' } },
      { icon: 'puja', tab: 'calendar', calendarScreen: 'puja', label: { or: 'ପୂଜା ସହାୟକ', hi: 'पूजा गाइड', en: 'Puja guide' } },
      { icon: 'journey', tab: 'mala', action: 'journey', label: { or: 'ମୋ ବ୍ରତ-ଜପ ଯାତ୍ରା', hi: 'मेरा व्रत-जप सफ़र', en: 'My vrat & japa journey' } },
      { icon: 'sky', tab: 'panjika', target: 'sky', label: { or: 'ଗ୍ରହ-ଚନ୍ଦ୍ର 3D', hi: 'ग्रह-चंद्र 3D', en: 'Planets & Moon 3D' } },
    ],
  },
];

/** Not one of the services: a quiet card under them, shown only once the owner's UPI ID is set. */
export const SUPPORT_ITEM: SevaItem = {
  icon: 'support',
  tab: 'panjika',
  action: 'support',
  label: { or: 'ଆପ୍‌କୁ ସହଯୋଗ', hi: 'ऐप को सहयोग', en: 'Support the app' },
};

interface Props {
  language: Language;
  activeTab: NavTab;
  onOpen: (item: SevaItem) => void;
  /** Shows the support card (default: when the owner's UPI ID is set). */
  support?: boolean;
}

export const SevaMenu: React.FC<Props> = ({ language, activeTab, onOpen, support = supportReady() }) => {
  const [filter, setFilter] = useState<string>('all');
  const chips = [{ id: 'all', title: { or: 'ସବୁ', hi: 'सभी', en: 'All' } }, ...SEVA_GROUPS];
  return (
    <div data-testid="dj-seva-menu">
      <div className="-mx-4 px-4 pb-1 flex gap-2 overflow-x-auto no-scrollbar">
        {chips.map((c) => (
          <button
            key={c.id}
            type="button"
            aria-pressed={filter === c.id}
            data-testid={`seva-chip-${c.id}`}
            onClick={() => setFilter(c.id)}
            className={`shrink-0 rounded-full border px-4 min-h-[2.75rem] text-sm font-semibold whitespace-nowrap cursor-pointer active:scale-95 ${
              filter === c.id ? 'bg-dj-accent border-dj-accent text-dj-on-accent' : 'bg-dj-surface border-dj-line text-dj-text'
            }`}
          >
            {c.title[language]}
          </button>
        ))}
      </div>
      {SEVA_GROUPS.filter((g) => filter === 'all' || g.id === filter).map((g) => (
        <section key={g.id} className="mt-3">
          <h3 className="mb-2 text-sm font-semibold text-dj-muted">{g.title[language]}</h3>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(4.75rem,1fr))] gap-2">
            {g.items.map((item) => (
              <button
                key={item.icon}
                type="button"
                data-testid={`seva-tile-${item.icon}`}
                aria-current={!item.target && !item.action && !item.calendarScreen && item.tab === activeTab ? 'page' : undefined}
                onClick={() => onOpen(item)}
                className={`flex flex-col items-center gap-1.5 rounded-2xl border px-1 py-2.5 min-h-[6rem] text-center cursor-pointer active:scale-[0.97] shadow-sm ${
                  !item.target && !item.action && !item.calendarScreen && item.tab === activeTab ? 'border-dj-accent bg-dj-accent/10' : 'border-dj-line bg-dj-surface'
                }`}
              >
                {/* Cream plate so the same icon colours stay clear on dark themes too */}
                <span className="rounded-xl bg-[#fff1d6] p-1.5">
                  <SevaIcon id={item.icon} className="w-9 h-9" />
                </span>
                <span className="text-xs font-semibold leading-tight break-words max-w-full">{item.label[language]}</span>
              </button>
            ))}
          </div>
        </section>
      ))}
      {support && filter === 'all' && (
        <button
          type="button"
          data-testid="seva-support"
          onClick={() => onOpen(SUPPORT_ITEM)}
          className="mt-4 flex w-full items-center gap-3 rounded-2xl border border-dj-line bg-dj-surface p-3 text-left shadow-sm cursor-pointer active:scale-[0.99]"
        >
          <span className="shrink-0 rounded-xl bg-[#fff1d6] p-1.5">
            <SevaIcon id="support" className="w-9 h-9" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-base font-bold leading-snug">{SUPPORT_ITEM.label[language]}</span>
            <span className="block text-sm leading-snug text-dj-muted">
              {language === 'or' ? 'ନିଜ ଇଚ୍ଛାରେ, ଯେତିକି ମନ' : language === 'hi' ? 'अपनी इच्छा से, जितना मन हो' : 'If you wish, any amount'}
            </span>
          </span>
          <ChevronRight className="h-5 w-5 shrink-0 text-dj-muted" aria-hidden="true" />
        </button>
      )}
    </div>
  );
};
