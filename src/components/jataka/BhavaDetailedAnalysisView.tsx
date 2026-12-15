import React, { useState } from 'react';
import { useI18n } from '../../localization/i18n';
import { BhavaDetailedAnalysis } from '../../types/jataka';
import { formatHouseOrdinal } from '../../core/jataka/jataka_localization';
import { Building2, Trophy, AlertCircle, ChevronDown, ChevronUp, Sparkles } from 'lucide-react';

interface Props {
  bhavaAnalysis: BhavaDetailedAnalysis;
}

export const BhavaDetailedAnalysisView: React.FC<Props> = ({ bhavaAnalysis }) => {
  const { language, tGraha, tRashi, formatNumber } = useI18n();
  const [expandedHouse, setExpandedHouse] = useState<number | null>(1);
  const pick = <T,>(obj: { en: T; hi: T; or: T }): T => obj[language] || obj.or;

  const toggleHouse = (num: number) => {
    setExpandedHouse(expandedHouse === num ? null : num);
  };

  return (
    <div className="bg-dj-surface-2/85 border border-dj-accent/30 rounded-3xl p-4 sm:p-6 shadow-2xl space-y-6">
      {/* Header */}
      <div className="border-b border-dj-line pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-dj-text flex items-center gap-2 font-serif">
            <Building2 className="w-5 h-5 text-dj-accent" />
            <span>{pick({
              en: '12 Bhavas Comprehensive Predictive Analysis',
              hi: 'द्वादश भाव विस्तृत फलादेश विश्लेषण',
              or: 'ଦ୍ୱାଦଶ ଭାବ ବିସ୍ତୃତ ଫଳାଫଳ ବିଶ୍ଳେଷଣ'
            })}</span>
          </h3>
          <p className="text-xs text-dj-muted mt-1">
            {pick({
              en: 'Exhaustive analysis of all 12 houses integrating Lord dignity, occupancy, and Sarvashtakavarga strength.',
              hi: 'भावाधिपति की स्थिति, स्थित ग्रह एवं सर्वाष्टकवर्ग बल के आधार पर सभी १२ भावों का विश्लेषण।',
              or: 'ଭାବାଧିପତି ସ୍ଥିତି, ସ୍ଥିତ ଗ୍ରହ ଓ ସର୍ବାଷ୍ଟକବର୍ଗ ବଳ ଆଧାରରେ ସମସ୍ତ ୧୨ଟି ଭାବର ବିଶ୍ଳେଷଣ।'
            })}
          </p>
        </div>

        {/* Quick Highlights */}
        <div className="flex gap-2 flex-wrap text-xs">
          <div className="bg-dj-good/10 border border-dj-good/40 text-dj-good px-3 py-1 rounded-xl flex items-center gap-1.5 font-medium">
            <Trophy className="w-3.5 h-3.5 text-dj-good" />
            <span>
              {pick({ en: 'Strongest', hi: 'सर्वाधिक बली', or: 'ସର୍ବବଳବାନ' })}:{' '}
              {formatHouseOrdinal(bhavaAnalysis.strongestHouse, language)}{' '}
              {pick({ en: 'House', hi: 'भाव', or: 'ଭାବ' })}
            </span>
          </div>
          <div className="bg-dj-accent/10 border border-dj-accent/40 text-dj-accent px-3 py-1 rounded-xl flex items-center gap-1.5 font-medium">
            <AlertCircle className="w-3.5 h-3.5 text-dj-accent" />
            <span>
              {pick({ en: 'Focus Area', hi: 'विशेष ध्यान', or: 'ବିଶେଷ ଧ୍ୟାନ' })}:{' '}
              {formatHouseOrdinal(bhavaAnalysis.challengingHouse, language)}{' '}
              {pick({ en: 'House', hi: 'भाव', or: 'ଭାବ' })}
            </span>
          </div>
        </div>
      </div>

      {/* Houses Accordion */}
      <div className="space-y-3">
        {bhavaAnalysis.bhavas.map((bhava) => {
          const isExpanded = expandedHouse === bhava.houseNumber;
          const scoreColor =
            bhava.strengthScore >= 70
              ? 'text-dj-good bg-dj-good/10 border-dj-good/30'
              : bhava.strengthScore >= 48
              ? 'text-dj-accent bg-dj-accent/10 border-dj-accent/30'
              : 'text-dj-bad bg-dj-bad/10 border-dj-bad/30';

          const progressBarColor =
            bhava.strengthScore >= 70
              ? 'bg-dj-good'
              : bhava.strengthScore >= 48
              ? 'bg-dj-accent'
              : 'bg-dj-bad';

          return (
            <div
              key={bhava.houseNumber}
              className={`border rounded-2xl transition-colors ${
                isExpanded
                  ? 'bg-dj-surface/95 border-dj-accent/50 shadow-xl'
                  : 'bg-dj-surface/60 border-dj-line/80 hover:border-dj-line'
              }`}
            >
              <button
                type="button"
                onClick={() => toggleHouse(bhava.houseNumber)}
                className="w-full p-3.5 sm:p-4 text-left flex items-center justify-between gap-3 select-none cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-8 h-8 rounded-xl bg-dj-surface-2/80 border border-dj-line flex items-center justify-center text-sm font-bold text-dj-text shrink-0">
                    {formatNumber(bhava.houseNumber)}
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-dj-text flex items-center gap-2">
                      <span className="truncate">{bhava.houseName[language]}</span>
                      {bhava.houseNumber === bhavaAnalysis.strongestHouse && (
                        <span className="text-[0.6875rem] bg-dj-good/20 text-dj-good border border-dj-good/40 px-1.5 py-0.5 rounded font-semibold shrink-0">
                          {pick({ en: 'Apex House', hi: 'सर्वश्रेष्ठ भाव', or: 'ସର୍ବଶ୍ରେଷ୍ଠ ଭାବ' })}
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-dj-muted flex items-center gap-2 flex-wrap">
                      <span>{pick({ en: 'Sign', hi: 'राशि', or: 'ରାଶି' })}: <b className="text-dj-muted">{tRashi(bhava.sign)}</b></span>
                      <span>•</span>
                      <span>
                        {pick({ en: 'Lord', hi: 'भावाधिपति', or: 'ଭାବାଧିପତି' })}:{' '}
                        <b className="text-dj-accent">{tGraha(bhava.lord)}</b> ({pick({
                          en: `House ${bhava.lordPlacementHouse}`,
                          hi: `भाव ${formatNumber(bhava.lordPlacementHouse)}`,
                          or: `ଭାବ ${formatNumber(bhava.lordPlacementHouse)}`
                        })})
                      </span>
                      {bhava.occupants.length > 0 && (
                        <>
                          <span>•</span>
                          <span>
                            {pick({ en: 'Occupants', hi: 'स्थित ग्रह', or: 'ସ୍ଥିତ ଗ୍ରହ' })}:{' '}
                            <b className="text-dj-info">{bhava.occupants.map(o => tGraha(o)).join(', ')}</b>
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <div className={`text-xs font-bold px-2.5 py-1 rounded-xl border flex items-center gap-1.5 ${scoreColor}`}>
                    <span>SAV: {formatNumber(bhava.savBindus)}</span>
                    <span className="text-[0.6875rem] opacity-75">|</span>
                    <span>{formatNumber(bhava.strengthScore)}%</span>
                  </div>
                  {isExpanded ? (
                    <ChevronUp className="w-4 h-4 text-dj-muted" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-dj-muted" />
                  )}
                </div>
              </button>

              {isExpanded && (
                <div className="px-3.5 pb-4 sm:px-4 sm:pb-5 pt-1 border-t border-dj-line/80 space-y-3">
                  <div>
                    <div className="flex justify-between text-[0.6875rem] text-dj-muted mb-1">
                      <span>{pick({ en: 'Bhava Potency Score', hi: 'भाव शक्ति सूचकांक', or: 'ଭାବ ଶକ୍ତି ସୂଚକାଙ୍କ' })}</span>
                      <span className="font-bold text-dj-text">{formatNumber(bhava.strengthScore)} / {formatNumber(100)}</span>
                    </div>
                    <div className="h-1.5 bg-dj-surface-2 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${progressBarColor}`}
                        style={{ width: `${bhava.strengthScore}%` }}
                      />
                    </div>
                  </div>

                  <div className="bg-dj-surface-2/70 p-2.5 rounded-xl border border-dj-line">
                    <span className="text-[0.6875rem] uppercase font-bold text-dj-accent block mb-1">
                      {pick({ en: 'Key Life Domains', hi: 'मुख्य विषय क्षेत्र', or: 'ମୁଖ୍ୟ ବିଷୟ କ୍ଷେତ୍ର' })}
                    </span>
                    <p className="text-xs text-dj-muted">{bhava.keyThemes[language]}</p>
                  </div>

                  <div className="bg-gradient-to-r from-dj-surface-2/90 to-dj-surface/85 p-3.5 rounded-xl border border-dj-accent/20">
                    <div className="flex items-center gap-1.5 mb-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-dj-accent" />
                      <span className="text-xs font-bold text-dj-accent uppercase tracking-wider">
                        {pick({ en: 'Predictive Astrological Synthesis', hi: 'भाव फलादेश विश्लेषण', or: 'ଭାବ ଫଳାଫଳ ବିଶ୍ଳେଷଣ' })}
                      </span>
                    </div>
                    <p className="text-xs text-dj-muted leading-relaxed">
                      {bhava.detailedPrediction[language]}
                    </p>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
