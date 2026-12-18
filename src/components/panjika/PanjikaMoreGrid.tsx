// Phones and tablets: the picture tiles in the pull-up sheet of the Panchang page. Every other
// feature of the page is here, in three groups; each opens on its own screen, and back returns
// to the tiles. Rashifal, planets and festivals have their place in the top strip, not here.
import React from 'react';
import type { Language } from '../../localization/i18n';
import { SevaIcon, type SevaIconId } from '../layout/SevaIcons';
import { SHUBH_SANDESH_NAME } from '../../core/social/studioName';

type Tri = { or: string; hi: string; en: string };

/** Topics shown on their own full screen over the page. */
export type PanjikaDetailId = 
  | 'limbs' | 'shubh' | 'sun' | 'disha' | 'gita' | 'rules' | 'temple'
  | 'choghadiya' | 'hora' | 'lagna' | 'rashi' | 'festivals' | 'sky' | 'dosha' | 'ghata';
/** Topics with a window of their own. */
export type PanjikaMoreId = PanjikaDetailId | 'compass' | 'book' | 'status' | 'print';

interface Tile { id: PanjikaMoreId; icon: SevaIconId; label: Tri }

export const PANJIKA_MORE_GROUPS: readonly { id: string; title: Tri; tiles: readonly Tile[] }[] = [
  {
    id: 'time',
    title: { or: 'ଭଲ-ଖରାପ ସମୟ', hi: 'अच्छा-बुरा समय', en: 'Good and bad times' },
    tiles: [
      { id: 'shubh', icon: 'muhurat', label: { or: 'ରାହୁ କାଳ ଓ ମୁହୂର୍ତ୍ତ', hi: 'राहु काल व मुहूर्त', en: 'Rahu Kaal & Muhurat' } },
      { id: 'choghadiya', icon: 'choghadiya', label: { or: 'ଚୌଘଡ଼ିଆ', hi: 'चौघड़िया', en: 'Choghadiya' } },
      { id: 'hora', icon: 'hora', label: { or: 'ହୋରା', hi: 'होरा', en: 'Hora' } },
      { id: 'lagna', icon: 'lagna', label: { or: 'ଦୈନିକ ଲଗ୍ନ', hi: 'दैनिक लग्न', en: 'Daily Lagna' } },
    ],
  },
  {
    id: 'day',
    title: { or: 'ଦିନର ବିବରଣୀ', hi: 'दिन की जानकारी', en: 'About the day' },
    tiles: [
      { id: 'limbs', icon: 'calendar', label: { or: 'ପୂରା ପାଞ୍ଜି', hi: 'पूरा पंचांग', en: 'Full Panchang' } },
      { id: 'dosha', icon: 'dosha', label: { or: 'ପଞ୍ଚକ ଓ ଭଦ୍ରା', hi: 'पंचक व भद्रा', en: 'Panchak & Bhadra' } },
      { id: 'disha', icon: 'disha', label: { or: 'ଦିଗଶୂଳ', hi: 'दिशाशूल', en: 'Dishashool' } },
      { id: 'rules', icon: 'rules', label: { or: 'ଆଜିର ନିୟମ', hi: 'आज के नियम', en: 'Rules of the day' } },
    ],
  },
  {
    id: 'darshan',
    title: { or: 'ଦର୍ଶନ ଓ ପାଠ', hi: 'दर्शन व पाठ', en: 'Darshan and reading' },
    tiles: [
      { id: 'temple', icon: 'temple', label: { or: '3D ମନ୍ଦିର', hi: '3D मंदिर', en: '3D temple' } },
      { id: 'gita', icon: 'gita', label: { or: 'ଗୀତା ଶ୍ଳୋକ', hi: 'गीता श्लोक', en: 'Gita verse' } },
      { id: 'book', icon: 'book', label: { or: 'ପାଞ୍ଜି ବହି', hi: 'पंचांग पुस्तक', en: 'Panchang book' } },
      { id: 'compass', icon: 'compass', label: { or: 'କମ୍ପାସ୍', hi: 'कंपास', en: 'Compass' } },
    ],
  },
];

/** The two things people make and send to others: wide buttons above the tiles. */
export const PANJIKA_MAKE_TILES: readonly (Tile & { note: Tri })[] = [
  { id: 'status', icon: 'status', label: SHUBH_SANDESH_NAME, note: { or: 'ଫଟୋ ଓ ଭିଡିଓ ପଠାନ୍ତୁ', hi: 'फ़ोटो व वीडियो भेजें', en: 'Send a photo or video' } },
  { id: 'print', icon: 'print', label: { or: 'କ୍ୟାଲେଣ୍ଡର ଛାପନ୍ତୁ', hi: 'कैलेंडर छापें', en: 'Print a calendar' }, note: { or: 'ନିଜ ବା ଦୋକାନର ନାଁ ସହ', hi: 'अपने या दुकान के नाम से', en: 'With your or your shop’s name' } },
];

export const PANJIKA_MORE_TILES: readonly Tile[] = [...PANJIKA_MAKE_TILES, ...PANJIKA_MORE_GROUPS.flatMap((g) => g.tiles)];

export const PanjikaMoreGrid: React.FC<{ language: Language; onOpen: (id: PanjikaMoreId) => void }> = ({ language, onOpen }) => (
  <nav
    data-testid="panjika-more-grid"
    aria-label={language === 'or' ? 'ପାଞ୍ଜିର ସବୁ ବିଷୟ' : language === 'hi' ? 'पंचांग की सभी चीज़ें' : 'Everything in the Panchang'}
    className="space-y-3"
  >
    <div className="grid grid-cols-[repeat(auto-fit,minmax(9.25rem,1fr))] gap-2">
      {PANJIKA_MAKE_TILES.map((t) => (
        <button
          key={t.id}
          type="button"
          data-testid={`more-tile-${t.id}`}
          onClick={() => onOpen(t.id)}
          className="dj-gloss flex min-h-[4rem] items-center gap-2 rounded-2xl border border-dj-accent/60 bg-dj-surface px-2.5 py-2 text-left text-dj-text shadow-sm cursor-pointer active:scale-[0.98]"
        >
          <span className="shrink-0 rounded-xl bg-[#fff1d6] p-1.5">
            <SevaIcon id={t.icon} className="w-8 h-8" />
          </span>
          <span className="min-w-0">
            <span className="block text-sm font-semibold leading-tight break-words">{t.label[language]}</span>
            <span className="mt-0.5 block text-xs leading-tight text-dj-muted">{t.note[language]}</span>
          </span>
        </button>
      ))}
    </div>
    {PANJIKA_MORE_GROUPS.map((g) => (
      <section key={g.id} data-testid={`more-group-${g.id}`}>
        <h3 className="mb-1.5 text-sm font-semibold text-dj-muted">{g.title[language]}</h3>
        {/* Four in a row, or two and two when large text leaves no room for four */}
        <div className="grid grid-cols-[repeat(auto-fit,minmax(clamp(25%-0.5rem,(20.5rem-100%)*999,50%-0.25rem),1fr))] gap-2">
          {g.tiles.map((t) => (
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
        </div>
      </section>
    ))}
  </nav>
);
