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
    <div className="bg-cosmic-900/85 border border-cosmic-gold/30 rounded-3xl p-4 sm:p-6 shadow-2xl space-y-6">
      {/* Header */}
      <div className="border-b border-slate-800 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-slate-100 flex items-center gap-2 font-serif">
            <Building2 className="w-5 h-5 text-cosmic-gold" />
            <span>{pick({
              en: '12 Bhavas Comprehensive Predictive Analysis',
              hi: 'द्वादश भाव विस्तृत फलादेश विश्लेषण',
              or: 'ଦ୍ୱାଦଶ ଭାବ ବିସ୍ତୃତ ଫଳାଫଳ ବିଶ୍ଳେଷଣ'
            })}</span>
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            {pick({
              en: 'Exhaustive analysis of all 12 houses integrating Lord dignity, occupancy, and Sarvashtakavarga strength.',
              hi: 'भावाधिपति की स्थिति, स्थित ग्रह एवं सर्वाष्टकवर्ग बल के आधार पर सभी १२ भावों का विश्लेषण।',
              or: 'ଭାବାଧିପତି ସ୍ଥିତି, ସ୍ଥିତ ଗ୍ରହ ଓ ସର୍ବାଷ୍ଟକବର୍ଗ ବଳ ଆଧାରରେ ସମସ୍ତ ୧୨ଟି ଭାବର ବିଶ୍ଳେଷଣ।'
            })}
          </p>
        </div>

        {/* Quick Highlights */}
        <div className="flex gap-2 flex-wrap text-xs">
          <div className="bg-emerald-950/75 border border-emerald-500/40 text-emerald-300 px-3 py-1 rounded-xl flex items-center gap-1.5 font-medium">
            <Trophy className="w-3.5 h-3.5 text-emerald-400" />
            <span>
              {pick({ en: 'Strongest', hi: 'सर्वाधिक बली', or: 'ସର୍ବବଳବାନ' })}:{' '}
              {formatHouseOrdinal(bhavaAnalysis.strongestHouse, language)}{' '}
              {pick({ en: 'House', hi: 'भाव', or: 'ଭାବ' })}
            </span>
          </div>
          <div className="bg-amber-950/75 border border-amber-500/40 text-amber-300 px-3 py-1 rounded-xl flex items-center gap-1.5 font-medium">
            <AlertCircle className="w-3.5 h-3.5 text-amber-400" />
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
              ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30'
              : bhava.strengthScore >= 48
              ? 'text-amber-400 bg-amber-500/10 border-amber-500/30'
              : 'text-rose-400 bg-rose-500/10 border-rose-500/30';

          const progressBarColor =
            bhava.strengthScore >= 70
              ? 'bg-emerald-500'
              : bhava.strengthScore >= 48
              ? 'bg-amber-500'
              : 'bg-rose-500';

          return (
            <div
              key={bhava.houseNumber}
              className={`border rounded-2xl transition-colors ${
                isExpanded
                  ? 'bg-cosmic-950/95 border-cosmic-gold/50 shadow-xl'
                  : 'bg-cosmic-950/60 border-slate-800/80 hover:border-slate-700'
              }`}
            >
              <button
                type="button"
                onClick={() => toggleHouse(bhava.houseNumber)}
                className="w-full p-3.5 sm:p-4 text-left flex items-center justify-between gap-3 select-none cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-8 h-8 rounded-xl bg-slate-800/80 border border-slate-700 flex items-center justify-center text-sm font-bold text-slate-200 shrink-0">
                    {formatNumber(bhava.houseNumber)}
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-slate-100 flex items-center gap-2">
                      <span className="truncate">{bhava.houseName[language]}</span>
                      {bhava.houseNumber === bhavaAnalysis.strongestHouse && (
                        <span className="text-[10px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 px-1.5 py-0.5 rounded font-semibold shrink-0">
                          {pick({ en: 'Apex House', hi: 'सर्वश्रेष्ठ भाव', or: 'ସର୍ବଶ୍ରେଷ୍ଠ ଭାବ' })}
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-400 flex items-center gap-2 flex-wrap">
                      <span>{pick({ en: 'Sign', hi: 'राशि', or: 'ରାଶି' })}: <b className="text-slate-300">{tRashi(bhava.sign)}</b></span>
                      <span>•</span>
                      <span>
                        {pick({ en: 'Lord', hi: 'भावाधिपति', or: 'ଭାବାଧିପତି' })}:{' '}
                        <b className="text-amber-300">{tGraha(bhava.lord)}</b> ({pick({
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
                            <b className="text-indigo-300">{bhava.occupants.map(o => tGraha(o)).join(', ')}</b>
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <div className={`text-xs font-bold px-2.5 py-1 rounded-xl border flex items-center gap-1.5 ${scoreColor}`}>
                    <span>SAV: {formatNumber(bhava.savBindus)}</span>
                    <span className="text-[10px] opacity-75">|</span>
                    <span>{formatNumber(bhava.strengthScore)}%</span>
                  </div>
                  {isExpanded ? (
                    <ChevronUp className="w-4 h-4 text-slate-400" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-slate-400" />
                  )}
                </div>
              </button>

              {isExpanded && (
                <div className="px-3.5 pb-4 sm:px-4 sm:pb-5 pt-1 border-t border-slate-800/80 space-y-3">
                  <div>
                    <div className="flex justify-between text-[11px] text-slate-400 mb-1">
                      <span>{pick({ en: 'Bhava Potency Score', hi: 'भाव शक्ति सूचकांक', or: 'ଭାବ ଶକ୍ତି ସୂଚକାଙ୍କ' })}</span>
                      <span className="font-bold text-slate-200">{formatNumber(bhava.strengthScore)} / {formatNumber(100)}</span>
                    </div>
                    <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${progressBarColor}`}
                        style={{ width: `${bhava.strengthScore}%` }}
                      />
                    </div>
                  </div>

                  <div className="bg-slate-900/70 p-2.5 rounded-xl border border-slate-800">
                    <span className="text-[10px] uppercase font-bold text-cosmic-gold block mb-1">
                      {pick({ en: 'Key Life Domains', hi: 'मुख्य विषय क्षेत्र', or: 'ମୁଖ୍ୟ ବିଷୟ କ୍ଷେତ୍ର' })}
                    </span>
                    <p className="text-xs text-slate-300">{bhava.keyThemes[language]}</p>
                  </div>

                  <div className="bg-gradient-to-r from-slate-900/90 to-cosmic-950/85 p-3.5 rounded-xl border border-cosmic-gold/20">
                    <div className="flex items-center gap-1.5 mb-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-cosmic-gold" />
                      <span className="text-xs font-bold text-amber-300 uppercase tracking-wider">
                        {pick({ en: 'Predictive Astrological Synthesis', hi: 'भाव फलादेश विश्लेषण', or: 'ଭାବ ଫଳାଫଳ ବିଶ୍ଳେଷଣ' })}
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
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
