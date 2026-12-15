import React from 'react';
import { useI18n } from '../../localization/i18n';
import { VimsopakaBalaData, PlanetName } from '../../types/jataka';
import { Shield, Award, Sparkles, Info } from 'lucide-react';

interface Props {
  vimsopakaBala: VimsopakaBalaData;
}

export const VimsopakaBalaView: React.FC<Props> = ({ vimsopakaBala }) => {
  const { language, tGraha, formatNumber } = useI18n();
  const pick = <T,>(obj: { en: T; hi: T; or: T }): T => obj[language] || obj.or;

  const planetList: PlanetName[] = [
    'Surya', 'Chandra', 'Mangala', 'Budha', 'Guru', 'Shukra', 'Shani', 'Rahu', 'Ketu'
  ];

  return (
    <div className="bg-dj-surface-2/85 border border-dj-accent/30 rounded-3xl p-4 sm:p-6 shadow-2xl space-y-6">
      {/* Header */}
      <div className="border-b border-dj-line pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-dj-text flex items-center gap-2 font-serif">
            <Shield className="w-5 h-5 text-dj-accent" />
            <span>{pick({
              en: 'Parashari Vimsopaka Bala & Ishta/Kashta Phala',
              hi: 'पाराशरी विंशोपक बल एवं इष्ट/कष्ट फल',
              or: 'ପାରାଶରୀ ବିଂଶୋପକ ବଳ ଓ ଇଷ୍ଟ/କଷ୍ଟ ଫଳ'
            })}</span>
          </h3>
          <p className="text-xs text-dj-muted mt-1">
            {pick({
              en: '20-point Shodashavarga dignity score and the exact ratio of benefic rewards (Ishta) vs karmic trials (Kashta).',
              hi: 'षोडशवर्ग के आधार पर २० अंकों का विंशोपक बल तथा शुभ (इष्ट) बनाम संघर्ष (कष्ट) फल।',
              or: 'ଷୋଡ଼ଶବର୍ଗ ଆଧାରରେ ୨୦ ଅଙ୍କର ବିଂଶୋପକ ବଳ ଓ ଶୁଭ (ଇଷ୍ଟ) ବନାମ ସଂଘର୍ଷ (କଷ୍ଟ) ଫଳ।'
            })}
          </p>
        </div>

        {/* Apex Badges */}
        <div className="flex gap-2 flex-wrap text-xs">
          <div className="bg-dj-good/10 border border-dj-good/40 text-dj-good px-3 py-1 rounded-xl flex items-center gap-1.5 font-medium">
            <Award className="w-3.5 h-3.5 text-dj-good" />
            <span>{pick({ en: 'Apex Vimsopaka', hi: 'सर्वोच्च विंशोपक', or: 'ସର୍ବୋଚ୍ଚ ବିଂଶୋପକ' })}: {tGraha(vimsopakaBala.highestVimsopakaPlanet)}</span>
          </div>
          <div className="bg-dj-accent/10 border border-dj-accent/40 text-dj-accent px-3 py-1 rounded-xl flex items-center gap-1.5 font-medium">
            <Sparkles className="w-3.5 h-3.5 text-dj-accent" />
            <span>{pick({ en: 'Apex Ishta', hi: 'सर्वोच्च इष्ट फल', or: 'ସର୍ବୋଚ୍ଚ ଇଷ୍ଟ ଫଳ' })}: {tGraha(vimsopakaBala.highestIshtaPlanet)}</span>
          </div>
        </div>
      </div>

      {/* Grid of All 9 Navagraha */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {planetList.map((pName) => {
          const p = vimsopakaBala.planets[pName];
          if (!p) return null;

          const gradeBadgeColor =
            p.vimsopakaGrade === 'Purna'
              ? 'bg-dj-good/20 text-dj-good border-dj-good/40'
              : p.vimsopakaGrade === 'Uttama'
              ? 'bg-dj-accent/20 text-dj-accent border-dj-accent/40'
              : p.vimsopakaGrade === 'Madhyama'
              ? 'bg-dj-info/20 text-dj-info border-dj-info/40'
              : 'bg-dj-bad/20 text-dj-bad border-dj-bad/40';

          const vimsopakaPct = Math.min(100, Math.max(0, (p.vimsopakaScore / 20) * 100));

          return (
            <div
              key={pName}
              className="bg-dj-surface/85 border border-dj-line hover:border-dj-accent/40 rounded-2xl p-4 flex flex-col justify-between transition-colors space-y-3"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-sm font-bold text-dj-text font-serif flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-dj-accent" />
                    <span>{tGraha(pName)}</span>
                  </span>
                  <span className={`text-[0.6875rem] font-bold px-2 py-0.5 rounded-full border ${gradeBadgeColor}`}>
                    {p.gradeName[language]}
                  </span>
                </div>

                {/* Vimsopaka Score Bar */}
                <div className="space-y-1 mb-3">
                  <div className="flex justify-between text-xs">
                    <span className="text-dj-muted">{pick({ en: 'Vimsopaka Bala', hi: 'विंशोपक बल', or: 'ବିଂଶୋପକ ବଳ' })}:</span>
                    <span className="font-bold text-dj-text">{formatNumber(p.vimsopakaScore)} / {formatNumber(20)}</span>
                  </div>
                  <div className="h-1.5 bg-dj-surface-2 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-dj-accent to-dj-accent"
                      style={{ width: `${vimsopakaPct}%` }}
                    />
                  </div>
                </div>

                {/* Ishta vs Kashta Phala */}
                <div className="grid grid-cols-2 gap-2 text-xs mb-3">
                  <div className="bg-dj-good/10 border border-dj-good/30 p-2 rounded-xl">
                    <span className="text-[0.6875rem] uppercase font-bold text-dj-good block mb-0.5">
                      {pick({ en: 'Ishta Phala', hi: 'इष्ट फल', or: 'ଇଷ୍ଟ ଫଳ' })}
                    </span>
                    <span className="font-bold text-dj-good text-sm">{formatNumber(p.ishtaPhala)}</span>
                    <span className="text-[0.6875rem] text-dj-muted block mt-0.5">
                      {pick({ en: 'Benefic Grace', hi: 'शुभ प्राप्ति', or: 'ଶୁଭ ପ୍ରାପ୍ତି' })}
                    </span>
                  </div>

                  <div className="bg-dj-bad/10 border border-dj-bad/30 p-2 rounded-xl">
                    <span className="text-[0.6875rem] uppercase font-bold text-dj-bad block mb-0.5">
                      {pick({ en: 'Kashta Phala', hi: 'कष्ट फल', or: 'କଷ୍ଟ ଫଳ' })}
                    </span>
                    <span className="font-bold text-dj-bad text-sm">{formatNumber(p.kashtaPhala)}</span>
                    <span className="text-[0.6875rem] text-dj-muted block mt-0.5">
                      {pick({ en: 'Karmic Effort', hi: 'कर्म परिश्रम', or: 'କର୍ମ ପରିଶ୍ରମ' })}
                    </span>
                  </div>
                </div>

                {/* Significance Text */}
                <p className="text-[0.6875rem] text-dj-muted leading-relaxed border-t border-dj-line/80 pt-2">
                  {p.significance[language]}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Informational Guidance */}
      <div className="bg-dj-surface/85 border border-dj-line rounded-2xl p-3.5 flex items-start gap-2.5 text-xs text-dj-muted leading-relaxed">
        <Info className="w-4 h-4 text-dj-accent shrink-0 mt-0.5" />
        <div>
          <span className="font-semibold text-dj-text">
            {pick({ en: 'Parashari Shastra Principle: ', hi: 'पाराशरी शास्त्र सिद्धांत: ', or: 'ପାରାଶରୀ ଶାସ୍ତ୍ର ସିଦ୍ଧାନ୍ତ: ' })}
          </span>
          {pick({
            en: 'When a planet holds a Vimsopaka score above 16 and Ishta Phala exceeds Kashta Phala, its Dasha and Gochara transits manifest smooth prosperity, status, and divine protection.',
            hi: 'जब किसी ग्रह का विंशोपक बल १६ से अधिक और इष्ट फल कष्ट फल से श्रेष्ठ होता है, तब उसकी दशा व गोचर में सहज समृद्धि और संरक्षण मिलता है।',
            or: 'ଯେତେବେଳେ କୌଣସି ଗ୍ରହର ବିଂଶୋପକ ବଳ ୧୬ ରୁ ଅଧିକ ଓ ଇଷ୍ଟ ଫଳ କଷ୍ଟ ଫଳଠାରୁ ବଳବାନ ହୁଏ, ସେତେବେଳେ ତା’ର ଦଶା ଓ ଗୋଚରରେ ସହଜ ସମୃଦ୍ଧି ଓ ସୁରକ୍ଷା ମିଳେ।'
          })}
        </div>
      </div>
    </div>
  );
};
