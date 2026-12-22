import React from 'react';
import { useI18n } from '../../localization/i18n';
import { BhriguNandiNadiData, NadiCombination } from '../../types/jataka';
import { Orbit, BookOpen, Target } from 'lucide-react';

interface Props {
  nadiAstrology: BhriguNandiNadiData;
}

export const BhriguNandiNadiView: React.FC<Props> = ({ nadiAstrology }) => {
  const { language, tGraha, formatNumber } = useI18n();
  const pick = <T,>(obj: { en: T; hi: T; or: T }): T => obj[language] || obj.or;

  const typeLabel = (t: NadiCombination['type']) => {
    if (t === 'Conjunction') return pick({ en: 'Conjunction', hi: 'युति', or: 'ଯୁତି' });
    if (t === 'Trinal') return pick({ en: 'Trinal (1-5-9)', hi: 'त्रिकोण (१-५-९)', or: 'ତ୍ରିକୋଣ (୧-୫-୯)' });
    return pick({ en: 'Opposition (1-7)', hi: 'सप्तम दृष्टि', or: 'ସପ୍ତମ ଦୃଷ୍ଟି' });
  };

  return (
    <div className="bg-dj-surface-2/85 border border-dj-accent/30 rounded-3xl p-4 sm:p-6 shadow-2xl space-y-6">
      <div className="border-b border-dj-line pb-4">
        <h3 className="text-base font-bold text-dj-text flex items-center gap-2 font-serif">
          <Orbit className="w-5 h-5 text-dj-accent" />
          <span>{pick({
            en: 'Bhrigu Nandi Nadi: linked planets',
            hi: 'भृगु नंदी नाड़ी: जुड़े हुए ग्रह',
            or: 'ଭୃଗୁ ନନ୍ଦୀ ନାଡ଼ୀ: ଯୋଡ଼ା ଗ୍ରହ'
          })}</span>
        </h3>
        <p className="text-xs text-dj-muted mt-1">
          {pick({
            en: 'In the Nadi tradition, planets in one sign or in trine (1-5-9) are read together.',
            hi: 'नाड़ी परंपरा में एक राशि या त्रिकोण (१-५-९) में बैठे ग्रह साथ पढ़े जाते हैं।',
            or: 'ନାଡ଼ୀ ପରମ୍ପରାରେ ଏକ ରାଶି ବା ତ୍ରିକୋଣରେ (୧-୫-୯) ଥିବା ଗ୍ରହ ଏକାଠି ପଢ଼ାଯାଆନ୍ତି।'
          })}
        </p>
      </div>

      {/* Soul Mission Summary Banner */}
      <div className="bg-gradient-to-r from-dj-surface/90 via-dj-surface-2 to-dj-surface/90 border border-dj-accent/40 rounded-2xl p-4 sm:p-5 flex items-start gap-3">
        <Target className="w-5 h-5 text-dj-accent shrink-0 mt-0.5" />
        <div>
          <span className="text-xs uppercase font-bold text-dj-accent tracking-wider block mb-1">
            {pick({ en: 'In short', hi: 'सार', or: 'ସାର' })}
          </span>
          <p className="text-xs text-dj-text leading-relaxed font-serif">
            {formatNumber(nadiAstrology.karmicMissionSummary[language])}
          </p>
        </div>
      </div>

      {/* Combinations List */}
      <div className="space-y-4">
        {nadiAstrology.combinations.map((comb) => (
          <div
            key={comb.id}
            className="bg-dj-surface/85 border border-dj-line hover:border-dj-accent/40 rounded-2xl p-4 sm:p-5 transition-colors space-y-3"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-dj-line/80 pb-2.5">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="w-2.5 h-2.5 rounded-full bg-dj-accent" />
                <span className="text-sm font-bold text-dj-accent font-serif">{comb.title[language]}</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[0.6875rem] font-semibold uppercase px-2.5 py-0.5 rounded-full bg-dj-info/20 text-dj-info border border-dj-info/40">
                  {typeLabel(comb.type)}
                </span>
                <div className="flex gap-1">
                  {comb.planets.map((p) => (
                    <span
                      key={p}
                      className="text-[0.6875rem] font-bold px-2 py-0.5 rounded-md bg-dj-surface-2 text-dj-text border border-dj-line"
                    >
                      {tGraha(p)}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <span className="text-[0.6875rem] uppercase font-bold text-dj-muted block mb-1">
                {pick({ en: 'In the chart', hi: 'कुंडली में', or: 'କୁଣ୍ଡଳୀରେ' })}
              </span>
              <p className="text-xs text-dj-text leading-relaxed">{formatNumber(comb.karmicManifestation[language])}</p>
            </div>

            <div className="bg-dj-surface-2/70 border border-dj-line p-3 rounded-xl flex items-start gap-2">
              <BookOpen className="w-4 h-4 text-dj-accent shrink-0 mt-0.5" />
              <div>
                <span className="text-[0.6875rem] uppercase font-bold text-dj-accent block mb-0.5">
                  {pick({ en: 'In the tradition', hi: 'परंपरा में', or: 'ପରମ୍ପରାରେ' })}
                </span>
                <p className="text-xs text-dj-muted leading-relaxed">{formatNumber(comb.destinyPattern[language])}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
