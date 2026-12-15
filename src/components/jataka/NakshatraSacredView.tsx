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
              en: 'Sacred Nakshatra Lore, Tree & Pada Destiny',
              hi: 'नक्षत्र वृक्ष, आराध्य देवता एवं पाद विचार',
              or: 'ନକ୍ଷତ୍ର ବୃକ୍ଷ, ଆରାଧ୍ୟ ଦେବତା ଓ ପାଦ ବିଚାର'
            })}</span>
          </h3>
          <p className="text-xs text-dj-muted mt-1">
            {pick({
              en: 'Astrological bio-resonance through your birth star’s sacred tree, presiding Vedic deity, and quarter destiny.',
              hi: 'जन्म नक्षत्र के पवित्र वृक्ष, आराध्य वैदिक देवता और पाद फल का शास्त्रीय विश्लेषण।',
              or: 'ଜନ୍ମ ନକ୍ଷତ୍ରର ପବିତ୍ର ବୃକ୍ଷ, ଆରାଧ୍ୟ ବୈଦିକ ଦେବତା ଓ ପାଦ ଭାଗ୍ୟର ଶାସ୍ତ୍ରୀୟ ବିଶ୍ଳେଷଣ।'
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
              <span>{pick({ en: 'Sacred Astrological Tree', hi: 'नक्षत्र वृक्ष', or: 'ନକ୍ଷତ୍ର ବୃକ୍ଷ' })}</span>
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
          <div className="bg-dj-good/10 border border-dj-good/20 rounded-xl p-2.5 text-[0.6875rem] text-dj-good">
            🌱 <b>{pick({ en: 'Shastric Recommendation:', hi: 'शास्त्रीय सुझाव:', or: 'ଶାସ୍ତ୍ରୀୟ ପରାମର୍ଶ:' })}</b>{' '}
            {pick({
              en: 'Planting, caring for, or touching this sacred tree on your birth nakshatra dispels planetary afflictions.',
              hi: 'अपने जन्म नक्षत्र के दिन इस पवित्र वृक्ष का रोपण या सेवा करने से ग्रह दोष शांत होते हैं।',
              or: 'ଜନ୍ମ ନକ୍ଷତ୍ର ଦିନ ଏହି ପବିତ୍ର ବୃକ୍ଷ ରୋପଣ, ସେବା ବା ସ୍ପର୍ଶ କଲେ ଗ୍ରହ ଦୋଷ ଶାନ୍ତ ହୁଏ।'
            })}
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

      {/* Totems & Pada Destiny */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Symbol */}
        <div className="bg-dj-surface/80 border border-dj-line rounded-2xl p-4 space-y-1">
          <span className="text-[0.6875rem] uppercase font-bold text-dj-muted block">
            {pick({ en: 'Cosmic Symbol', hi: 'नक्षत्र प्रतीक', or: 'ନକ୍ଷତ୍ର ପ୍ରତୀକ' })}
          </span>
          <span className="text-sm font-bold text-dj-text block font-serif">{nakshatraSacred.symbol[language]}</span>
          <p className="text-[0.6875rem] text-dj-muted">{pick({
            en: 'Esoteric gateway of the asterism',
            hi: 'नक्षत्र का गूढ़ आध्यात्मिक चिह्न',
            or: 'ନକ୍ଷତ୍ରର ଗୂଢ଼ ଆଧ୍ୟାତ୍ମିକ ପ୍ରତୀକ'
          })}</p>
        </div>

        {/* Sacred Bird */}
        <div className="bg-dj-surface/80 border border-dj-line rounded-2xl p-4 space-y-1">
          <span className="text-[0.6875rem] uppercase font-bold text-dj-muted block">
            {pick({ en: 'Sacred Bird', hi: 'नक्षत्र पक्षी', or: 'ନକ୍ଷତ୍ର ପକ୍ଷୀ' })}
          </span>
          <span className="text-sm font-bold text-dj-text block font-serif">{nakshatraSacred.bird[language]}</span>
          <p className="text-[0.6875rem] text-dj-muted">{pick({
            en: 'Air totem & instinctive grace',
            hi: 'प्राकृतिक संतुलन एवं संवेदनशीलता',
            or: 'ପ୍ରାକୃତିକ ସନ୍ତୁଳନ ଓ ଶୁଭ ଚିହ୍ନ'
          })}</p>
        </div>

        {/* Pada Destiny Quarter */}
        <div className="bg-dj-surface/80 border border-dj-accent/30 rounded-2xl p-4 space-y-1">
          <span className="text-[0.6875rem] uppercase font-bold text-dj-accent block">
            {pick({
              en: `Pada ${nakshatraSacred.pada} Soul Path`,
              hi: `चरण ${formatNumber(nakshatraSacred.pada)} फल विचार`,
              or: `ପାଦ ${formatNumber(nakshatraSacred.pada)} ଭାଗ୍ୟ ବିଚାର`
            })}
          </span>
          <p className="text-xs text-dj-text leading-relaxed">
            {nakshatraSacred.padaDestiny[language]}
          </p>
        </div>
      </div>
    </div>
  );
};
