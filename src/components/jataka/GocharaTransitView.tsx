import React from 'react';
import { useI18n } from '../../localization/i18n';
import { GocharaData, GocharaTransitPlanet } from '../../types/jataka';
import { formatSignDMS } from '../../core/jataka/jataka_localization';
import { Compass } from 'lucide-react';

interface Props {
  gochara: GocharaData;
}

export const GocharaTransitView: React.FC<Props> = ({ gochara }) => {
  const { t, formatNumber, tRashi, tGraha, language } = useI18n();
  const pick = <T,>(obj: { en: T; hi: T; or: T }): T => obj[language] || obj.or;

  const effectLabel = (eff: GocharaTransitPlanet['transitEffect']) => {
    if (eff === 'Auspicious') return pick({ en: 'Auspicious', hi: 'शुभ', or: 'ଶୁଭ' });
    if (eff === 'Inauspicious') return pick({ en: 'Caution', hi: 'सावधानी', or: 'ସତର୍କତା' });
    return pick({ en: 'Neutral', hi: 'सामान्य', or: 'ସାମାନ୍ୟ' });
  };

  return (
    <div className="bg-cosmic-900/85 border border-cosmic-gold/30 rounded-3xl p-4 sm:p-6 shadow-2xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div>
          <h3 className="text-base font-bold text-slate-100 flex items-center gap-2 font-serif">
            <Compass className="w-5 h-5 text-cosmic-gold" />
            <span>{pick({
              en: 'Live Gochara Transit & Sade Sati',
              hi: 'वर्तमान ग्रह गोचर एवं शनि साढ़ेसाती',
              or: 'ବର୍ତ୍ତମାନ ଗ୍ରହ ଗୋଚର ଓ ଶନି ସାଢ଼େସାତୀ'
            })}</span>
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            {pick({
              en: 'Real-time planetary transits overlaid on your natal horoscope with Ashtakavarga & Moon-house evaluation.',
              hi: 'जन्म कुंडली एवं अष्टकवर्ग बिंदु के आधार पर वर्तमान ग्रह गोचर फल।',
              or: 'ଜନ୍ମ କୁଣ୍ଡଳୀ ଓ ଅଷ୍ଟକବର୍ଗ ବିନ୍ଦୁ ଆଧାରରେ ବର୍ତ୍ତମାନ ଗ୍ରହ ଗୋଚର ଫଳ।'
            })}
          </p>
        </div>
        <span className="text-xs text-amber-300 bg-amber-500/15 border border-amber-500/30 px-3 py-1 rounded-full font-mono self-start sm:self-auto">
          {pick({ en: 'Transit Date', hi: 'गोचर तिथि', or: 'ଗୋଚର ତାରିଖ' })}: {formatNumber(gochara.transitDate)}
        </span>
      </div>

      <div className={`p-4 rounded-2xl border ${
        gochara.sadeSati.isActive
          ? 'bg-amber-500/15 border-amber-500/40 text-amber-200'
          : 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200'
      }`}>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
          <span className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5">
            🪐 {pick({ en: 'Saturn Transit Status', hi: 'शनि गोचर / साढ़ेसाती स्थिति', or: 'ଶନି ଗୋଚର / ସାଢ଼େସାତୀ ସ୍ଥିତି' })}
          </span>
          <span className="text-xs font-black px-2.5 py-0.5 rounded bg-black/45">
            {gochara.sadeSati.phaseLocalized?.[language] ?? gochara.sadeSati.phaseOr}
          </span>
        </div>
        <p className="text-xs leading-relaxed opacity-90">
          {gochara.sadeSati.description[language]}
        </p>
        <div className="mt-2 text-[11px] font-semibold text-amber-300 border-t border-white/10 pt-2">
          ✦ {pick({ en: 'Shanti Remedy', hi: 'शांति उपाय', or: 'ଶାନ୍ତି ଉପଚାର' })}: {gochara.sadeSati.remedy[language]}
        </div>
      </div>

      {/* Mobile Phone Card View (<768px) — zero sideways scrolling */}
      <div className="md:hidden space-y-2.5" data-testid="gochara-mobile-cards">
        {Object.values(gochara.planets).map((p) => (
          <div
            key={`mob-${p.planet}`}
            className="rounded-2xl bg-cosmic-950/90 border border-slate-800/90 p-3 space-y-2"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="text-sm font-black text-slate-100">{tGraha(p.planet)}</span>
                {p.isRetrograde && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40 font-bold">
                    {pick({ en: 'Rx', hi: 'वक्री', or: 'ବକ୍ରୀ' })}
                  </span>
                )}
              </div>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md shrink-0 ${
                p.transitEffect === 'Auspicious' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' :
                p.transitEffect === 'Inauspicious' ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30' :
                'bg-slate-800 text-slate-300 border border-slate-700'
              }`}>
                {effectLabel(p.transitEffect)}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-[11px]">
              <div className="rounded-xl bg-slate-900/75 border border-slate-800/80 px-2.5 py-1.5">
                <div className="text-[9.5px] text-slate-400">{pick({ en: 'Transit Rashi', hi: 'गोचर राशि', or: 'ଗୋଚର ରାଶି' })}</div>
                <div className="font-bold text-cosmic-celestial">{tRashi(p.sign)}</div>
                <div className="font-mono text-[10px] text-slate-300">{formatSignDMS(p.degreeInSign, false, formatNumber)}</div>
              </div>
              <div className="rounded-xl bg-slate-900/75 border border-slate-800/80 px-2.5 py-1.5">
                <div className="text-[9.5px] text-slate-400">{pick({ en: 'House Transit', hi: 'गोचर भाव', or: 'ଗୋଚର ଭାବ' })}</div>
                <div className="font-bold text-amber-300">
                  {pick({ en: `Lagna H${p.houseFromLagna}`, hi: `लग्न: भाव ${formatNumber(p.houseFromLagna)}`, or: `ଲଗ୍ନ: ${formatNumber(p.houseFromLagna)} ଭାବ` })}
                </div>
                <div className="text-[10px] font-bold text-cosmic-gold">
                  {pick({ en: `Moon H${p.houseFromMoon}`, hi: `चंद्र: भाव ${formatNumber(p.houseFromMoon)}`, or: `ଚନ୍ଦ୍ର: ${formatNumber(p.houseFromMoon)} ଭାବ` })}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between text-[10.5px] pt-1 border-t border-slate-800/70">
              <span className="text-slate-400">{pick({ en: 'SAV Bindus', hi: 'सर्वाष्टक बिंदु', or: 'ସର୍ବାଷ୍ଟକ ବିନ୍ଦୁ' })}</span>
              <span className="font-black font-mono text-emerald-400">
                {formatNumber(p.savPointsInHouse)} {pick({ en: 'pts', hi: 'बिंदु', or: 'ବିନ୍ଦୁ' })}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Desktop & Tablet Transit Table (md+) */}
      <div className="hidden md:block overflow-x-auto mobile-touch-scroll">
        <table className="w-full text-left text-xs text-slate-200 min-w-[600px]">
          <thead>
            <tr className="border-b border-slate-800 text-slate-400 font-semibold">
              <th className="pb-3">{t('planet_col')}</th>
              <th className="pb-3">{pick({ en: 'Transit Rashi', hi: 'गोचर राशि', or: 'ଗୋଚର ରାଶି' })}</th>
              <th className="pb-3">{pick({ en: 'Degree', hi: 'अंश', or: 'ଅଂଶ' })}</th>
              <th className="pb-3">{pick({ en: 'From Lagna', hi: 'लग्न से भाव', or: 'ଲଗ୍ନରୁ ଭାବ' })}</th>
              <th className="pb-3">{pick({ en: 'From Moon', hi: 'चंद्र से भाव', or: 'ଚନ୍ଦ୍ରରୁ ଭାବ' })}</th>
              <th className="pb-3">{pick({ en: 'SAV Bindus', hi: 'सर्वाष्टक बिंदु', or: 'ସର୍ବାଷ୍ଟକ ବିନ୍ଦୁ' })}</th>
              <th className="pb-3">{pick({ en: 'Transit Result', hi: 'गोचर फल', or: 'ଗୋଚର ଫଳ' })}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60 font-mono">
            {Object.values(gochara.planets).map(p => (
              <tr key={p.planet} className="hover:bg-white/5 transition-colors">
                <td className="py-2.5 font-bold text-slate-100 font-sans">
                  <span>{tGraha(p.planet)}</span>
                  {p.isRetrograde && (
                    <span className="ml-1.5 text-[10px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40 font-bold">
                      {pick({ en: 'Rx', hi: 'वक्री', or: 'ବକ୍ରୀ' })}
                    </span>
                  )}
                </td>
                <td className="py-2.5 text-cosmic-celestial font-semibold font-sans">{tRashi(p.sign)}</td>
                <td className="py-2.5 text-slate-300">{formatSignDMS(p.degreeInSign, false, formatNumber)}</td>
                <td className="py-2.5 font-bold text-amber-300">
                  {pick({ en: `H${p.houseFromLagna}`, hi: `${formatNumber(p.houseFromLagna)} भाव`, or: `${formatNumber(p.houseFromLagna)} ଭାବ` })}
                </td>
                <td className="py-2.5 font-bold text-cosmic-gold">
                  {pick({ en: `H${p.houseFromMoon}`, hi: `${formatNumber(p.houseFromMoon)} भाव`, or: `${formatNumber(p.houseFromMoon)} ଭାବ` })}
                </td>
                <td className="py-2.5 font-bold text-emerald-400">
                  {formatNumber(p.savPointsInHouse)} {pick({ en: 'pts', hi: 'बिंदु', or: 'ବିନ୍ଦୁ' })}
                </td>
                <td className="py-2.5 font-sans">
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                    p.transitEffect === 'Auspicious' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' :
                    p.transitEffect === 'Inauspicious' ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30' :
                    'bg-slate-800 text-slate-300 border border-slate-700'
                  }`}>
                    {effectLabel(p.transitEffect)}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
