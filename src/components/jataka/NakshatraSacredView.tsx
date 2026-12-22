import React from 'react';
import { useI18n } from '../../localization/i18n';
import { NakshatraSacredData } from '../../types/jataka';
import { TreePine, Flame } from 'lucide-react';

interface Props {
  nakshatraSacred: NakshatraSacredData;
}

export const NakshatraSacredView: React.FC<Props> = ({ nakshatraSacred }) => {
  const { language, formatNumber } = useI18n();
  const pick = <T,>(obj: { en: T; hi: T; or: T }): T => obj[language] || obj.or;

  const treeTitle = nakshatraSacred.sacredTree.localizedName?.[language]
    ?? (language === 'or' ? nakshatraSacred.sacredTree.odiaName : nakshatraSacred.sacredTree.englishName);
  const deityMantra = nakshatraSacred.deity.mantraLocalized?.[language] ?? nakshatraSacred.deity.mantra;

  return (
    <div className="bg-dj-surface-2/85 border border-dj-accent/30 rounded-3xl p-4 sm:p-6 shadow-2xl space-y-6">
      {/* Header */}
      <div className="border-b border-dj-line pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-dj-text flex items-center gap-2 font-serif">
            <TreePine className="w-5 h-5 text-dj-good" />
            <span>{pick({
              en: 'Birth star: tree, deity and quarter',
              hi: 'नक्षत्र वृक्ष, आराध्य देवता एवं पाद विचार',
              or: 'ନକ୍ଷତ୍ର ବୃକ୍ଷ, ଆରାଧ୍ୟ ଦେବତା ଓ ପାଦ ବିଚାର'
            })}</span>
          </h3>
          <p className="text-xs text-dj-muted mt-1">
            {pick({
              en: 'The tree, the deity, the signs and the quarter that tradition names for your birth star.',
              hi: 'आपके जन्म नक्षत्र के लिए परंपरा में बताए गए वृक्ष, देवता, प्रतीक और चरण।',
              or: 'ଆପଣଙ୍କ ଜନ୍ମ ନକ୍ଷତ୍ର ପାଇଁ ପରମ୍ପରାରେ କୁହାଯାଇଥିବା ବୃକ୍ଷ, ଦେବତା, ପ୍ରତୀକ ଓ ପାଦ।'
            })}
          </p>
        </div>

        <div className="bg-dj-surface/95 border border-dj-accent/40 px-3 py-1 rounded-xl text-xs font-bold text-dj-accent self-start sm:self-auto">
          {nakshatraSacred.nakshatraName[language]} • {pick({ en: 'Pada', hi: 'चरण', or: 'ପାଦ' })} {formatNumber(nakshatraSacred.pada)}
        </div>
      </div>

      {/* Grid: Sacred Tree & Deity */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Sacred Tree Card */}
        <div className="bg-gradient-to-br from-dj-good/10 via-dj-surface-2 to-dj-surface border border-dj-good/40 rounded-2xl p-4 sm:p-5 flex flex-col justify-between space-y-3">
          <div>
            <div className="flex items-center gap-2 text-dj-good text-xs uppercase font-bold tracking-wider mb-2">
              <TreePine className="w-4 h-4" />
              <span>{pick({ en: 'Tree of the star', hi: 'नक्षत्र वृक्ष', or: 'ନକ୍ଷତ୍ର ବୃକ୍ଷ' })}</span>
            </div>
            <div className="text-lg font-bold text-dj-good mb-0.5 font-serif">
              {treeTitle}
            </div>
            {language === 'en' && (
              <div className="text-xs text-dj-muted font-mono italic mb-2">
                {nakshatraSacred.sacredTree.botanicalName} • {nakshatraSacred.sacredTree.englishName}
              </div>
            )}
            <p className="text-xs text-dj-muted leading-relaxed border-t border-dj-line/80 pt-2.5">
              {nakshatraSacred.sacredTree.spiritualSignificance[language]}
            </p>
          </div>
        </div>

        {/* Presiding Deity Card */}
        <div className="bg-gradient-to-br from-dj-accent/10 via-dj-surface-2 to-dj-surface border border-dj-accent/40 rounded-2xl p-4 sm:p-5 flex flex-col justify-between space-y-3">
          <div>
            <div className="flex items-center gap-2 text-dj-accent text-xs uppercase font-bold tracking-wider mb-2">
              <Flame className="w-4 h-4" />
              <span>{pick({ en: 'Presiding Vedic Deity', hi: 'आराध्य वैदिक देवता', or: 'ଆରାଧ୍ୟ ବୈଦିକ ଦେବତା' })}</span>
            </div>
            <div className="text-lg font-bold text-dj-accent mb-1 font-serif">
              {nakshatraSacred.deity.name[language]}
            </div>
            <div className="bg-dj-surface/80 border border-dj-accent/30 rounded-xl p-2.5 my-2 text-xs text-dj-accent font-serif">
              {pick({ en: 'Mantra', hi: 'मंत्र', or: 'ମନ୍ତ୍ର' })}: <b className="font-bold">{deityMantra}</b>
            </div>
            <p className="text-xs text-dj-muted leading-relaxed border-t border-dj-line/80 pt-2">
              {nakshatraSacred.deity.blessing[language]}
            </p>
          </div>
        </div>
      </div>

      {/* Symbol & Pada */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Symbol */}
        <div className="bg-dj-surface/80 border border-dj-line rounded-2xl p-4 space-y-1">
          <span className="text-[0.6875rem] uppercase font-bold text-dj-muted block">
            {pick({ en: 'Symbol', hi: 'नक्षत्र प्रतीक', or: 'ନକ୍ଷତ୍ର ପ୍ରତୀକ' })}
          </span>
          <span className="text-sm font-bold text-dj-text block font-serif">{nakshatraSacred.symbol[language]}</span>
        </div>

        {/* Pada Destiny Quarter */}
        <div className="bg-dj-surface/80 border border-dj-accent/30 rounded-2xl p-4 space-y-1">
          <span className="text-[0.6875rem] uppercase font-bold text-dj-accent block">
            {pick({
              en: `Quarter ${nakshatraSacred.pada}`,
              hi: `चरण ${formatNumber(nakshatraSacred.pada)}`,
              or: `ପାଦ ${formatNumber(nakshatraSacred.pada)}`
            })}
          </span>
          <p className="text-xs text-dj-text leading-relaxed">
            {formatNumber(nakshatraSacred.padaDestiny[language])}
          </p>
        </div>
      </div>
    </div>
  );
};
