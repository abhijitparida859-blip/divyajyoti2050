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

  const byBindus = [...bhavaAnalysis.bhavas].sort((a, b) => b.savBindus - a.savBindus);
  const most = byBindus[0]?.houseNumber ?? 1;
  const least = byBindus[byBindus.length - 1]?.houseNumber ?? 1;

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
              en: 'The 12 houses',
              hi: 'बारह भाव',
              or: 'ବାର ଭାବ'
            })}</span>
          </h3>
          <p className="text-xs text-dj-muted mt-1">
            {pick({
              en: 'Each house with its lord, the planets in it and its Sarvashtakavarga bindus (average 28).',
              hi: 'हर भाव: उसका स्वामी, उसमें बैठे ग्रह और सर्वाष्टकवर्ग के बिंदु (औसत २८)।',
              or: 'ପ୍ରତ୍ୟେକ ଭାବ: ତାହାର ସ୍ୱାମୀ, ଏଥିରେ ଥିବା ଗ୍ରହ ଓ ସର୍ବାଷ୍ଟକବର୍ଗ ବିନ୍ଦୁ (ହାରାହାରି ୨୮)।'
            })}
          </p>
        </div>

        {/* Quick Highlights */}
        <div className="flex gap-2 flex-wrap text-xs">
          <div className="bg-dj-good/10 border border-dj-good/40 text-dj-good px-3 py-1 rounded-xl flex items-center gap-1.5 font-medium">
            <Trophy className="w-3.5 h-3.5 text-dj-good" />
            <span>
              {pick({ en: 'Most bindus', hi: 'सबसे अधिक बिंदु', or: 'ସବୁଠାରୁ ଅଧିକ ବିନ୍ଦୁ' })}:{' '}
              {formatNumber(formatHouseOrdinal(most, language))}{' '}
              {pick({ en: 'House', hi: 'भाव', or: 'ଭାବ' })}
            </span>
          </div>
          <div className="bg-dj-accent/10 border border-dj-accent/40 text-dj-accent px-3 py-1 rounded-xl flex items-center gap-1.5 font-medium">
            <AlertCircle className="w-3.5 h-3.5 text-dj-accent" />
            <span>
              {pick({ en: 'Fewest bindus', hi: 'सबसे कम बिंदु', or: 'ସବୁଠାରୁ କମ୍ ବିନ୍ଦୁ' })}:{' '}
              {formatNumber(formatHouseOrdinal(least, language))}{' '}
              {pick({ en: 'House', hi: 'भाव', or: 'ଭାବ' })}
            </span>
          </div>
        </div>
      </div>

      {/* Houses Accordion */}
      <div className="space-y-3">
        {bhavaAnalysis.bhavas.map((bhava) => {
          const isExpanded = expandedHouse === bhava.houseNumber;
          const scoreColor = bhava.savBindus >= 28 ? 'text-dj-good bg-dj-good/10 border-dj-good/30' : 'text-dj-accent bg-dj-accent/10 border-dj-accent/30';
          const progressBarColor = bhava.savBindus >= 28 ? 'bg-dj-good' : 'bg-dj-accent';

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
                      {bhava.houseNumber === most && (
                        <span className="text-[0.6875rem] bg-dj-good/20 text-dj-good border border-dj-good/40 px-1.5 py-0.5 rounded font-semibold shrink-0">
                          {pick({ en: 'Most bindus', hi: 'सबसे अधिक बिंदु', or: 'ସବୁଠାରୁ ଅଧିକ ବିନ୍ଦୁ' })}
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
                    <span>{formatNumber(bhava.savBindus)} {pick({ en: 'bindus', hi: 'बिंदु', or: 'ବିନ୍ଦୁ' })}</span>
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
                      <span>{pick({ en: 'Bindus (line = average 28)', hi: 'बिंदु (रेखा = औसत २८)', or: 'ବିନ୍ଦୁ (ରେଖା = ହାରାହାରି ୨୮)' })}</span>
                      <span className="font-bold text-dj-text">{formatNumber(bhava.savBindus)}</span>
                    </div>
                    <div className="relative h-1.5 bg-dj-surface-2 rounded-full">
                      <div
                        className={`h-full rounded-full ${progressBarColor}`}
                        style={{ width: `${Math.min(100, (bhava.savBindus / 56) * 100)}%` }}
                      />
                      <span className="absolute -inset-y-0.5 left-1/2 w-0.5 bg-dj-text/60" />
                    </div>
                  </div>

                  <div className="bg-dj-surface-2/70 p-2.5 rounded-xl border border-dj-line">
                    <span className="text-[0.6875rem] uppercase font-bold text-dj-accent block mb-1">
                      {pick({ en: 'Matters of this house', hi: 'इस भाव के विषय', or: 'ଏହି ଭାବର ବିଷୟ' })}
                    </span>
                    <p className="text-xs text-dj-muted">{bhava.keyThemes[language]}</p>
                  </div>

                  <div className="bg-gradient-to-r from-dj-surface-2/90 to-dj-surface/85 p-3.5 rounded-xl border border-dj-accent/20">
                    <div className="flex items-center gap-1.5 mb-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-dj-accent" />
                      <span className="text-xs font-bold text-dj-accent uppercase tracking-wider">
                        {pick({ en: 'In this chart', hi: 'इस कुंडली में', or: 'ଏହି କୁଣ୍ଡଳୀରେ' })}
                      </span>
                    </div>
                    <p className="text-xs text-dj-muted leading-relaxed">
                      {formatNumber(bhava.detailedPrediction[language])}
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
