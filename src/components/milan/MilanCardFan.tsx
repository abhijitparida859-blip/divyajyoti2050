// Three wedding cards drawn by the app, for the first page of Marriage Match. They say "groom's name"
// and "bride's name": no made-up couple. A chunk of its own, so the page itself opens first.
import React, { useEffect, useState } from 'react';
import { PageCanvas } from '../wedding/VivahPreview';
import { emptyInvite, type VivahInvite, type VivahLookId } from '../../core/wedding/vivahInvite';
import { cardFonts } from '../../core/wedding/vivahExport';
import type { Language } from '../../localization/i18n';

const NAMES: Record<Language, [string, string]> = {
  or: ['ବରଙ୍କ ନାମ', 'କନ୍ୟାଙ୍କ ନାମ'],
  hi: ['वर का नाम', 'वधू का नाम'],
  en: ["Groom's name", "Bride's name"],
};

const card = (language: Language, look: VivahLookId): VivahInvite => ({
  ...emptyInvite(language),
  look,
  groom: NAMES[language][0],
  bride: NAMES[language][1],
});

const MilanCardFan: React.FC<{ language: Language }> = ({ language }) => {
  const [cards, setCards] = useState(() => (['phool', 'mahal', 'jharokha'] as const).map((l) => card(language, l)));
  const [fonts, setFonts] = useState(0);
  useEffect(() => {
    let live = true;
    const next = (['phool', 'mahal', 'jharokha'] as const).map((l) => card(language, l));
    setCards(next);
    void cardFonts(next[0]).then(() => live && setFonts((n) => n + 1));
    return () => {
      live = false;
    };
  }, [language]);
  const place = [
    'h-[83%] top-[9%] -translate-x-[112%] -rotate-[8deg]',
    'h-[83%] top-[9%] translate-x-[12%] rotate-[8deg]',
    'h-[97%] top-[1%] -translate-x-1/2',
  ];
  return (
    <>
      {cards.map((inv, i) => (
        <PageCanvas
          key={inv.look}
          inv={inv}
          page="cover"
          guest=""
          photo={null}
          fonts={fonts}
          width={i === 2 ? 432 : 360}
          className={`absolute left-1/2 w-auto max-w-none rounded-xl shadow-lg ${place[i]}`}
        />
      ))}
    </>
  );
};

export default MilanCardFan;
