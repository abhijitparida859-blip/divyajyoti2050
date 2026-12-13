// Phones and tablets: the second part of the Panchang page (swipe up). Every other feature of
// the page as a picture tile; each opens on its own screen, and back returns here.
import React from 'react';
import { ChevronsUp } from 'lucide-react';
import type { Language } from '../../localization/i18n';
import { SevaIcon, type SevaIconId } from '../layout/SevaIcons';

type Tri = { or: string; hi: string; en: string };

/** Topics shown on their own full screen over the page. */
export type PanjikaDetailId = 'limbs' | 'shubh' | 'sun' | 'disha' | 'gita' | 'rules' | 'temple';
/** Topics that are a section of the page, or a window of their own. */
export type PanjikaMoreId = PanjikaDetailId | 'choghadiya' | 'hora' | 'lagna' | 'rashi' | 'festivals' | 'sky' | 'compass' | 'book' | 'status';

export const PANJIKA_MORE_TILES: readonly { id: PanjikaMoreId; icon: SevaIconId; label: Tri }[] = [
  { id: 'limbs', icon: 'calendar', label: { or: 'ପୂରା ପାଞ୍ଜି', hi: 'पूरा पंचांग', en: 'Full Panchang' } },
  { id: 'shubh', icon: 'muhurat', label: { or: 'ଶୁଭ-ଅଶୁଭ ସମୟ', hi: 'शुभ-अशुभ समय', en: 'Good & bad times' } },
  { id: 'choghadiya', icon: 'choghadiya', label: { or: 'ଚୌଘଡ଼ିଆ', hi: 'चौघड़िया', en: 'Choghadiya' } },
  { id: 'rashi', icon: 'rashi', label: { or: 'ରାଶିଫଳ', hi: 'राशिफल', en: 'Rashifal' } },
  { id: 'festivals', icon: 'festivals', label: { or: 'ପର୍ବ ଓ ବ୍ରତ', hi: 'पर्व व व्रत', en: 'Festivals' } },
  { id: 'sun', icon: 'sun', label: { or: 'ସୂର୍ଯ୍ୟ ଓ ଚନ୍ଦ୍ର', hi: 'सूर्य व चंद्र', en: 'Sun & Moon' } },
  { id: 'hora', icon: 'hora', label: { or: 'ହୋରା', hi: 'होरा', en: 'Hora' } },
  { id: 'lagna', icon: 'lagna', label: { or: 'ଦୈନିକ ଲଗ୍ନ', hi: 'दैनिक लग्न', en: 'Daily Lagna' } },
  { id: 'disha', icon: 'disha', label: { or: 'ଯାତ୍ରା ଦିଗ', hi: 'यात्रा दिशा', en: 'Travel direction' } },
  { id: 'compass', icon: 'compass', label: { or: 'କମ୍ପାସ୍', hi: 'कंपास', en: 'Compass' } },
  { id: 'book', icon: 'book', label: { or: 'ପାଞ୍ଜି ବହି', hi: 'पंचांग पुस्तक', en: 'Panchang book' } },
  { id: 'gita', icon: 'gita', label: { or: 'ଗୀତା ଶ୍ଳୋକ', hi: 'गीता श्लोक', en: 'Gita verse' } },
  { id: 'rules', icon: 'rules', label: { or: 'ଆଜିର ନିୟମ', hi: 'आज के नियम', en: 'Rules of the day' } },
  { id: 'temple', icon: 'temple', label: { or: '3D ମନ୍ଦିର', hi: '3D मंदिर', en: '3D temple' } },
  { id: 'sky', icon: 'sky', label: { or: '3D ଆକାଶ', hi: '3D आकाश', en: '3D sky' } },
  { id: 'status', icon: 'status', label: { or: 'ଷ୍ଟାଟସ୍ ଫଟୋ', hi: 'स्टेटस फ़ोटो', en: 'Status photo' } },
];

export const PanjikaMoreHandle: React.FC<{ language: Language; onOpen: () => void }> = ({ language, onOpen }) => (
  <button
    type="button"
    data-testid="panjika-more-handle"
    onClick={onOpen}
    className="md:hidden mt-auto w-full min-h-[2.75rem] inline-flex items-center justify-center gap-1.5 text-sm font-semibold text-dj-accent cursor-pointer active:scale-[0.99]"
  >
    <ChevronsUp className="w-5 h-5 shrink-0 motion-safe:animate-bounce" aria-hidden="true" />
    {language === 'or' ? 'ଉପରକୁ ଟାଣନ୍ତୁ — ଆହୁରି ଦେଖନ୍ତୁ' : language === 'hi' ? 'ऊपर खिसकाएँ — और देखें' : 'Swipe up for more'}
  </button>
);

export const PanjikaMoreGrid: React.FC<{ language: Language; onOpen: (id: PanjikaMoreId) => void }> = ({ language, onOpen }) => (
  <nav
    data-testid="panjika-more-grid"
    aria-label={language === 'or' ? 'ପାଞ୍ଜିର ସବୁ ବିଷୟ' : language === 'hi' ? 'पंचांग की सभी चीज़ें' : 'Everything in the Panchang'}
    className="grid grid-cols-[repeat(auto-fill,minmax(4.75rem,1fr))] gap-2"
  >
    {PANJIKA_MORE_TILES.map((t) => (
      <button
        key={t.id}
        type="button"
        data-testid={`more-tile-${t.id}`}
        onClick={() => onOpen(t.id)}
        className="flex flex-col items-center gap-1.5 rounded-2xl border border-dj-line bg-dj-surface px-1 py-2 min-h-[5.5rem] text-center text-dj-text shadow-sm cursor-pointer active:scale-[0.97]"
      >
        <span className="rounded-xl bg-[#fff1d6] p-1.5">
          <SevaIcon id={t.icon} className="w-8 h-8" />
        </span>
        <span className="text-xs font-semibold leading-tight break-words max-w-full">{t.label[language]}</span>
      </button>
    ))}
  </nav>
);
