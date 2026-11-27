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
    <div className="bg-cosmic-900/85 border border-cosmic-gold/30 rounded-3xl p-4 sm:p-6 shadow-2xl space-y-6">
      <div className="border-b border-slate-800 pb-4">
        <h3 className="text-base font-bold text-slate-100 flex items-center gap-2 font-serif">
          <Zap className="w-5 h-5 text-cosmic-gold" />
          <span>{pick({
            en: 'Planetary Avasthas (Baladi, Deeptadi & Jagradadi)',
            hi: 'ग्रह अवस्थाएं (बालादि, दीप्तादि एवं जाग्रतादि)',
            or: 'ଗ୍ରହ ଅବସ୍ଥା (ବଳାଦି, ଦୀପ୍ତାଦି ଓ ଜାଗ୍ରତାଦି ଅବସ୍ଥା)'
          })}</span>
        </h3>
        <p className="text-xs text-slate-400 mt-1">
          {pick({
            en: 'Classical 3-tier maturity states: Baladi (age & fruit %), Deeptadi (radiance & dignity), and Jagradadi (awareness).',
            hi: 'शास्त्रीय त्रिस्तरीय ग्रह अवस्था: बालादि (फल क्षमता %), दीप्तादि (तेज एवं गरिमा) तथा जाग्रतादि (चेतना स्तर)।',
            or: 'ଶାସ୍ତ୍ରୀୟ ତ୍ରିସ୍ତରୀୟ ଗ୍ରହ ଅବସ୍ଥା: ବଳାଦି (ଫଳ କ୍ଷମତା %), ଦୀପ୍ତାଦି (ତେଜ ଓ ଗରିମା) ଏବଂ ଜାଗ୍ରତାଦି (ଚେତନା ସ୍ତର)।'
          })}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {planetList.map((pName) => {
          const avastha = planetaryAvasthas.avasthas[pName];
          if (!avastha) return null;

          const fruitColor =
            avastha.fruitPercentage >= 75
              ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30'
              : avastha.fruitPercentage >= 40
              ? 'text-amber-400 bg-amber-500/10 border-amber-500/30'
              : 'text-rose-400 bg-rose-500/10 border-rose-500/30';

          const deeptadiBadge =
            avastha.deeptadiAvastha === 'Deepta' || avastha.deeptadiAvastha === 'Swastha'
              ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
              : avastha.deeptadiAvastha === 'Mudita' || avastha.deeptadiAvastha === 'Shanta'
              ? 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40'
              : 'bg-rose-500/20 text-rose-300 border-rose-500/40';

          return (
            <div
              key={pName}
              className="bg-cosmic-950/85 border border-slate-800 hover:border-cosmic-gold/40 rounded-2xl p-4 flex flex-col justify-between transition-colors"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-cosmic-gold" />
                    <span className="text-sm font-bold text-slate-100 font-serif">{tGraha(pName)}</span>
                  </div>
                  <span className={`text-xs font-bold px-2 py-0.5 rounded-lg border ${fruitColor}`}>
                    {formatNumber(avastha.fruitPercentage)}% {pick({ en: 'Fruit', hi: 'फल', or: 'ଫଳ' })}
                  </span>
                </div>

                <div className="space-y-2 mb-3 text-xs">
                  <div className="bg-slate-900/90 p-2 rounded-xl border border-slate-800 flex items-center justify-between">
                    <span className="text-[10px] uppercase font-bold text-slate-400">{pick({ en: 'Baladi:', hi: 'बालादि:', or: 'ବଳାଦି:' })}</span>
                    <span className="font-semibold text-slate-200">{avastha.baladiName[language]}</span>
                  </div>

                  <div className="bg-slate-900/90 p-2 rounded-xl border border-slate-800 flex items-center justify-between">
                    <span className="text-[10px] uppercase font-bold text-slate-400">{pick({ en: 'Deeptadi:', hi: 'दीप्तादि:', or: 'ଦୀପ୍ତାଦି:' })}</span>
                    <span className={`px-2 py-0.5 rounded-md text-[11px] font-semibold border ${deeptadiBadge}`}>
                      {avastha.deeptadiName[language]}
                    </span>
                  </div>

                  <div className="bg-slate-900/90 p-2 rounded-xl border border-slate-800 flex items-center justify-between">
                    <span className="text-[10px] uppercase font-bold text-slate-400">{pick({ en: 'Awareness:', hi: 'जाग्रतादि:', or: 'ଜାଗ୍ରତାଦି:' })}</span>
                    <span className="font-semibold text-cyan-300">{avastha.jagradadiName[language]}</span>
                  </div>
                </div>

                <p className="text-[11px] text-slate-300 leading-relaxed border-t border-slate-800/80 pt-2.5">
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
