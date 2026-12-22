// Switch between the three looks of the phone Kundali page (the looks themselves are in look/).
import React from 'react';
import { useI18n } from '../../localization/i18n';
import { KUNDALI_LOOKS, type KundaliLook } from '../../core/jataka/kundaliLook';

type Lang = 'or' | 'hi' | 'en';
const lang3 = (l: string): Lang => (l === 'or' || l === 'hi' ? l : 'en');
const pick = (l: Lang, or: string, hi: string, en: string) => (l === 'or' ? or : l === 'hi' ? hi : en);

export const LOOK_LABEL: Record<KundaliLook, Record<Lang, string>> = {
  aakash: { or: 'ଜନ୍ମ ଆକାଶ', hi: 'जन्म आकाश', en: 'Birth sky' },
  ratna: { or: 'ରତ୍ନ ମଣ୍ଡଳ', hi: 'रत्न मंडल', en: 'Gem mandala' },
  patrika: { or: 'ପତ୍ରିକା', hi: 'पत्रिका', en: 'Patrika' },
};

/** Three small buttons that change the look of the page; the pick is kept on the phone. */
export const KundaliLookSwitch: React.FC<{ look: KundaliLook; onChange: (l: KundaliLook) => void }> = ({ look, onChange }) => {
  const { language } = useI18n();
  const l = lang3(language);
  return (
    <div data-testid="kundali-look-switch" className="flex items-center gap-2">
      <span className="shrink-0 text-xs font-semibold text-dj-muted">{pick(l, 'ରୂପ', 'रूप', 'Look')}</span>
      <div role="radiogroup" aria-label={pick(l, 'ପୃଷ୍ଠାର ରୂପ', 'पेज का रूप', 'Page look')} className="flex flex-1 gap-1.5">
        {KUNDALI_LOOKS.map(id => (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={look === id}
            data-testid={`kundali-look-${id}`}
            onClick={() => onChange(id)}
            className={`min-h-[2.75rem] flex-1 rounded-xl border px-2 text-sm font-bold transition-colors ${
              look === id ? 'border-transparent bg-gradient-to-r from-dj-accent to-dj-accent-2 text-dj-on-accent shadow' : 'border-dj-line bg-dj-surface text-dj-text'
            }`}
          >
            {LOOK_LABEL[id][l]}
          </button>
        ))}
      </div>
    </div>
  );
};
