import { FRUIT_SHARE } from '../../core/jataka/planetary_avasthas_engine';
import React from 'react';
import { useI18n } from '../../localization/i18n';
import { PlanetaryAvasthasData, PlanetName } from '../../types/jataka';
import { Zap } from 'lucide-react';

interface Props {
  planetaryAvasthas: PlanetaryAvasthasData;
}

export const PlanetaryAvasthasView: React.FC<Props> = ({ planetaryAvasthas }) => {
  const { language, tGraha, formatNumber } = useI18n();
  const pick = <T,>(obj: { en: T; hi: T; or: T }): T => obj[language] || obj.or;

  const planetList: PlanetName[] = [
    'Surya', 'Chandra', 'Mangala', 'Budha', 'Guru', 'Shukra', 'Shani', 'Rahu', 'Ketu'
  ];

  return (
    <div className="bg-dj-surface-2/85 border border-dj-accent/30 rounded-3xl p-4 sm:p-6 shadow-2xl space-y-6">
      <div className="border-b border-dj-line pb-4">
        <h3 className="text-base font-bold text-dj-text flex items-center gap-2 font-serif">
          <Zap className="w-5 h-5 text-dj-accent" />
          <span>{pick({
            en: 'Planetary Avasthas (Baladi, Deeptadi & Jagradadi)',
            hi: 'ग्रह अवस्थाएं (बालादि, दीप्तादि एवं जाग्रतादि)',
            or: 'ଗ୍ରହ ଅବସ୍ଥା (ବଳାଦି, ଦୀପ୍ତାଦି ଓ ଜାଗ୍ରତାଦି ଅବସ୍ଥା)'
          })}</span>
        </h3>
        <p className="text-xs text-dj-muted mt-1">
          {pick({
            en: 'Three kinds of planet states from Brihat Parashara Hora Shastra (ch. 45): Baladi (share of results), Deeptadi (dignity) and Jagradadi (awareness).',
            hi: 'बृहत् पाराशर होरा शास्त्र (अध्याय ४५) की तीन ग्रह अवस्थाएँ: बालादि (कितना फल), दीप्तादि (गरिमा) तथा जाग्रतादि (चेतना)।',
            or: 'ବୃହତ୍ ପାରାଶର ହୋରା ଶାସ୍ତ୍ର (ଅଧ୍ୟାୟ ୪୫)ର ତିନି ଗ୍ରହ ଅବସ୍ଥା: ବାଲାଦି (କେତେ ଫଳ), ଦୀପ୍ତାଦି (ଗରିମା) ଓ ଜାଗ୍ରତାଦି (ଚେତନା)।'
          })}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {planetList.map((pName) => {
          const avastha = planetaryAvasthas.avasthas[pName];
          if (!avastha) return null;

          const fruitColor =
            avastha.fruitPercentage >= 75
              ? 'text-dj-good bg-dj-good/10 border-dj-good/30'
              : avastha.fruitPercentage >= 40
              ? 'text-dj-accent bg-dj-accent/10 border-dj-accent/30'
              : 'text-dj-bad bg-dj-bad/10 border-dj-bad/30';

          const deeptadiBadge =
            avastha.deeptadiAvastha === 'Deepta' || avastha.deeptadiAvastha === 'Swastha'
              ? 'bg-dj-accent/20 text-dj-accent border-dj-accent/40'
              : avastha.deeptadiAvastha === 'Mudita' || avastha.deeptadiAvastha === 'Shanta'
              ? 'bg-dj-info/20 text-dj-info border-dj-info/40'
              : 'bg-dj-bad/20 text-dj-bad border-dj-bad/40';

          return (
            <div
              key={pName}
              className="bg-dj-surface/85 border border-dj-line hover:border-dj-accent/40 rounded-2xl p-4 flex flex-col justify-between transition-colors"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-dj-accent" />
                    <span className="text-sm font-bold text-dj-text font-serif">{tGraha(pName)}</span>
                  </div>
                  <span className={`text-xs font-bold px-2 py-0.5 rounded-lg border ${fruitColor}`}>
                    {FRUIT_SHARE[avastha.baladiAvastha][language as 'en' | 'hi' | 'or']} {pick({ en: 'share', hi: 'फल', or: 'ଫଳ' })}
                  </span>
                </div>

                <div className="space-y-2 mb-3 text-xs">
                  <div className="bg-dj-surface-2/90 p-2 rounded-xl border border-dj-line flex items-center justify-between">
                    <span className="text-[0.6875rem] uppercase font-bold text-dj-muted">{pick({ en: 'Baladi:', hi: 'बालादि:', or: 'ବଳାଦି:' })}</span>
                    <span className="font-semibold text-dj-text">{avastha.baladiName[language]}</span>
                  </div>

                  <div className="bg-dj-surface-2/90 p-2 rounded-xl border border-dj-line flex items-center justify-between">
                    <span className="text-[0.6875rem] uppercase font-bold text-dj-muted">{pick({ en: 'Deeptadi:', hi: 'दीप्तादि:', or: 'ଦୀପ୍ତାଦି:' })}</span>
                    <span className={`px-2 py-0.5 rounded-md text-[0.6875rem] font-semibold border ${deeptadiBadge}`}>
                      {avastha.deeptadiName[language]}
                    </span>
                  </div>

                  <div className="bg-dj-surface-2/90 p-2 rounded-xl border border-dj-line flex items-center justify-between">
                    <span className="text-[0.6875rem] uppercase font-bold text-dj-muted">{pick({ en: 'Awareness:', hi: 'जाग्रतादि:', or: 'ଜାଗ୍ରତାଦି:' })}</span>
                    <span className="font-semibold text-dj-info">{avastha.jagradadiName[language]}</span>
                  </div>
                </div>

                <p className="text-[0.6875rem] text-dj-muted leading-relaxed border-t border-dj-line/80 pt-2.5">
                  {avastha.interpretation[language]}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
