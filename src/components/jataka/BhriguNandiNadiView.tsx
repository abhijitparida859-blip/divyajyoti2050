import React from 'react';
import { useI18n } from '../../localization/i18n';
import { BhriguNandiNadiData, NadiCombination } from '../../types/jataka';
import { Orbit, Clock, Target } from 'lucide-react';

interface Props {
  nadiAstrology: BhriguNandiNadiData;
}

export const BhriguNandiNadiView: React.FC<Props> = ({ nadiAstrology }) => {
  const { language, tGraha } = useI18n();
  const pick = <T,>(obj: { en: T; hi: T; or: T }): T => obj[language] || obj.or;

  const typeLabel = (t: NadiCombination['type']) => {
    if (t === 'Conjunction') return pick({ en: 'Conjunction', hi: 'युति संगम', or: 'ଯୁତି ସଙ୍ଗମ' });
    if (t === 'Trinal') return pick({ en: 'Trinal (1-5-9)', hi: 'त्रिकोण (१-५-९)', or: 'ତ୍ରିକୋଣ (୧-୫-୯)' });
    return pick({ en: 'Opposition (1-7)', hi: 'सप्तम दृष्टि', or: 'ସପ୍ତମ ଦୃଷ୍ଟି' });
  };

  return (
    <div className="bg-cosmic-900/85 border border-cosmic-gold/30 rounded-3xl p-4 sm:p-6 shadow-2xl space-y-6">
      <div className="border-b border-slate-800 pb-4">
        <h3 className="text-base font-bold text-slate-100 flex items-center gap-2 font-serif">
          <Orbit className="w-5 h-5 text-cosmic-gold" />
          <span>{pick({
            en: 'Bhrigu Nandi Nadi (BNN) Karmic Confluences',
            hi: 'भृगु नंदी नाड़ी (BNN) कर्म योग संगम',
            or: 'ଭୃଗୁ ନନ୍ଦୀ ନାଡ଼ୀ (BNN) କର୍ମ ଯୋଗ ସଙ୍ଗମ'
          })}</span>
        </h3>
        <p className="text-xs text-slate-400 mt-1">
          {pick({
            en: 'Classical Nadi principles analyzing planetary confluences in the same sign and 1-5-9 trines to reveal karmic direction.',
            hi: 'एक ही राशि और १-५-९ त्रिकोण में ग्रह संगम के आधार पर प्राचीन नाड़ी कर्म विश्लेषण।',
            or: 'ସମାନ ରାଶି ଓ ୧-୫-୯ ତ୍ରିକୋଣରେ ଗ୍ରହ ସଙ୍ଗମ ଆଧାରରେ ପ୍ରାଚୀନ ନାଡ଼ୀ କର୍ମ ବିଶ୍ଳେଷଣ।'
          })}
        </p>
      </div>

      {/* Soul Mission Summary Banner */}
      <div className="bg-gradient-to-r from-cosmic-950/90 via-slate-900 to-cosmic-950/90 border border-cosmic-gold/40 rounded-2xl p-4 sm:p-5 flex items-start gap-3">
        <Target className="w-5 h-5 text-cosmic-gold shrink-0 mt-0.5" />
        <div>
          <span className="text-xs uppercase font-bold text-cosmic-gold tracking-wider block mb-1">
            {pick({ en: 'Karmic Soul Blueprint', hi: 'कार्मिक जीवन उद्देश्य', or: 'କାର୍ମିକ ଜୀବନ ଉଦ୍ଦେଶ୍ୟ' })}
          </span>
          <p className="text-xs text-slate-200 leading-relaxed font-serif">
            {nadiAstrology.karmicMissionSummary[language]}
          </p>
        </div>
      </div>

      {/* Combinations List */}
      <div className="space-y-4">
        {nadiAstrology.combinations.map((comb) => (
          <div
            key={comb.id}
            className="bg-cosmic-950/85 border border-slate-800 hover:border-cosmic-gold/40 rounded-2xl p-4 sm:p-5 transition-colors space-y-3"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800/80 pb-2.5">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="w-2.5 h-2.5 rounded-full bg-cosmic-gold" />
                <span className="text-sm font-bold text-amber-300 font-serif">{comb.title[language]}</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[10px] font-semibold uppercase px-2.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/40">
                  {typeLabel(comb.type)}
                </span>
                <div className="flex gap-1">
                  {comb.planets.map((p) => (
                    <span
                      key={p}
                      className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-800 text-slate-200 border border-slate-700"
                    >
                      {tGraha(p)}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
                {pick({ en: 'Karmic Manifestation & Talents', hi: 'कर्म फलाफल एवं प्रतिभा', or: 'କର୍ମ ଫଳାଫଳ ଓ ପ୍ରତିଭା' })}
              </span>
              <p className="text-xs text-slate-200 leading-relaxed">{comb.karmicManifestation[language]}</p>
            </div>

            <div className="bg-slate-900/70 border border-slate-800 p-3 rounded-xl flex items-start gap-2">
              <Clock className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <div>
                <span className="text-[10px] uppercase font-bold text-amber-400 block mb-0.5">
                  {pick({ en: 'Destiny Pattern & Activation', hi: 'भाग्योदय क्रम एवं समय', or: 'ଭାଗ୍ୟୋଦୟ କ୍ରମ ଓ ସମୟ' })}
                </span>
                <p className="text-xs text-slate-300 leading-relaxed">{comb.destinyPattern[language]}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
