import React from 'react';
import { useI18n } from '../../localization/i18n';
import { BhavaChalitData, ZodiacSign } from '../../types/jataka';
import { formatSignDMS } from '../../core/jataka/jataka_localization';
import { Compass, AlertCircle } from 'lucide-react';

interface Props {
  bhavaChalit: BhavaChalitData;
}

const SIGNS_LIST: ZodiacSign[] = [
  'Mesha', 'Vrishabha', 'Mithuna', 'Karka', 'Simha', 'Kanya',
  'Tula', 'Vrischika', 'Dhanu', 'Makara', 'Kumbha', 'Meena'
];

export const BhavaChalitView: React.FC<Props> = ({ bhavaChalit }) => {
  const { t, formatNumber, tRashi, tGraha, language } = useI18n();
  const pick = <T,>(obj: { en: T; hi: T; or: T }): T => obj[language] || obj.or;

  const formatDegWithSign = (deg: number) => {
    const norm = ((deg % 360) + 360) % 360;
    const sign = SIGNS_LIST[Math.floor(norm / 30) % 12];
    return `${tRashi(sign)} ${formatSignDMS(norm, false, formatNumber)}`;
  };

  return (
    <div className="bg-cosmic-900/85 border border-cosmic-gold/30 rounded-3xl p-4 sm:p-6 shadow-2xl space-y-6">
      <div className="border-b border-slate-800 pb-4">
        <h3 className="text-base font-bold text-slate-100 flex items-center gap-2 font-serif">
          <Compass className="w-5 h-5 text-cosmic-gold" />
          <span>{pick({
            en: 'Sripati Bhava Chalit Cusps & Shifts',
            hi: 'श्रीपति भाव चलित संधि एवं ग्रह स्थानांतरण',
            or: 'ଶ୍ରୀପତି ଭାବ ଚଳିତ ସନ୍ଧି ଓ ଗ୍ରହ ସ୍ଥାନାନ୍ତରଣ'
          })}</span>
        </h3>
        <p className="text-xs text-slate-400 mt-1">
          {pick({
            en: 'True Sripati quadrant-trisected Bhava Arambha (Start), Bhava Madhya (Peak Cusp), and Bhava Anta (End).',
            hi: 'सटीक श्रीपति चतुर्थांश गणना द्वारा भाव आरंभ, भाव मध्य एवं भाव अंत।',
            or: 'ସଠିକ୍ ଶ୍ରୀପତି ଚତୁର୍ଥାଂଶ ଗଣନା ଅନୁଯାୟୀ ଭାବ ଆରମ୍ଭ, ଭାବ ମଧ୍ୟ ଓ ଭାବ ଅନ୍ତ।'
          })}
        </p>
      </div>

      {bhavaChalit.shiftedPlanets.length > 0 && (
        <div className="p-3.5 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-start gap-2.5">
          <AlertCircle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div className="text-xs text-amber-200 leading-relaxed">
            <span className="font-bold">
              {pick({ en: 'Shifted Planets Detected: ', hi: 'भाव चलित में स्थानांतरित ग्रह: ', or: 'ଭାବ ଚଳିତରେ ସ୍ଥାନାନ୍ତରିତ ଗ୍ରହ: ' })}
            </span>
            {bhavaChalit.shiftedPlanets.map(sp => (
              <span key={sp.planet} className="mr-2.5 font-semibold inline-block">
                {tGraha(sp.planet)} ({pick({ en: 'Rashi', hi: 'राशि', or: 'ରାଶି' })}: {pick({ en: `H${sp.rashiHouse}`, hi: `भाव ${formatNumber(sp.rashiHouse)}`, or: `ଭାବ ${formatNumber(sp.rashiHouse)}` })} ➔ {pick({ en: 'Chalit', hi: 'चलित', or: 'ଚଳିତ' })}: {pick({ en: `H${sp.chalitHouse}`, hi: `भाव ${formatNumber(sp.chalitHouse)}`, or: `ଭାବ ${formatNumber(sp.chalitHouse)}` })})
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Mobile Bhava Chalit Cusp Cards */}
      <div className="md:hidden grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {bhavaChalit.cusps.map(c => (
          <div key={c.houseNumber} className="rounded-2xl border border-slate-800 bg-cosmic-950/80 p-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-cosmic-gold">
                {pick({ en: `Bhava ${c.houseNumber}`, hi: `भाव ${formatNumber(c.houseNumber)}`, or: `ଭାବ ${formatNumber(c.houseNumber)}` })}
              </span>
              <span className="text-xs font-semibold text-cosmic-celestial">{tRashi(c.sign)}</span>
            </div>
            <div className="grid grid-cols-3 gap-1.5 text-[10px] font-mono bg-slate-900/70 rounded-xl p-2">
              <div>
                <span className="text-slate-400 block font-sans">{pick({ en: 'Start', hi: 'आरंभ', or: 'ଆରମ୍ଭ' })}</span>
                <span className="text-slate-300">{formatDegWithSign(c.bhavaArambha)}</span>
              </div>
              <div>
                <span className="text-amber-300/80 block font-sans">{pick({ en: 'Peak', hi: 'मध्य', or: 'ମଧ୍ୟ' })}</span>
                <span className="text-amber-300 font-bold">{formatDegWithSign(c.bhavaMadhya)}</span>
              </div>
              <div>
                <span className="text-slate-400 block font-sans">{pick({ en: 'End', hi: 'अंत', or: 'ଅନ୍ତ' })}</span>
                <span className="text-slate-300">{formatDegWithSign(c.bhavaAnta)}</span>
              </div>
            </div>
            <div className="text-xs flex items-center justify-between gap-2">
              <span className="text-[10px] text-slate-400">{pick({ en: 'Grahas:', hi: 'ग्रह:', or: 'ଗ୍ରହ:' })}</span>
              {c.planetsInBhava.length > 0 ? (
                <span className="font-bold text-amber-300">{c.planetsInBhava.map(p => tGraha(p)).join(', ')}</span>
              ) : (
                <span className="text-slate-600">—</span>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Desktop Table */}
      <div className="hidden md:block overflow-x-auto mobile-touch-scroll">
        <table className="w-full text-left text-xs text-slate-200 min-w-[620px]">
          <thead>
            <tr className="border-b border-slate-800 text-slate-400 font-semibold">
              <th className="pb-3">{t('house_col')}</th>
              <th className="pb-3">{pick({ en: 'Cusp Sign', hi: 'मध्य राशि', or: 'ମଧ୍ୟ ରାଶି' })}</th>
              <th className="pb-3">{pick({ en: 'Arambha (Start)', hi: 'भाव आरंभ', or: 'ଭାବ ଆରମ୍ଭ' })}</th>
              <th className="pb-3">{pick({ en: 'Madhya (Peak)', hi: 'भाव मध्य', or: 'ଭାବ ମଧ୍ୟ' })}</th>
              <th className="pb-3">{pick({ en: 'Anta (End)', hi: 'भाव अंत', or: 'ଭାବ ଅନ୍ତ' })}</th>
              <th className="pb-3">{pick({ en: 'Planets in Chalit', hi: 'चलित स्थित ग्रह', or: 'ଚଳିତ ସ୍ଥିତ ଗ୍ରହ' })}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60">
            {bhavaChalit.cusps.map(c => (
              <tr key={c.houseNumber} className="hover:bg-white/5 transition-colors">
                <td className="py-2.5 font-bold text-cosmic-gold">
                  {pick({ en: `Bhava ${c.houseNumber}`, hi: `भाव ${formatNumber(c.houseNumber)}`, or: `ଭାବ ${formatNumber(c.houseNumber)}` })}
                </td>
                <td className="py-2.5 text-cosmic-celestial font-semibold">{tRashi(c.sign)}</td>
                <td className="py-2.5 text-slate-400 font-mono text-[11px]">{formatDegWithSign(c.bhavaArambha)}</td>
                <td className="py-2.5 text-amber-300 font-bold font-mono text-[11px]">{formatDegWithSign(c.bhavaMadhya)}</td>
                <td className="py-2.5 text-slate-400 font-mono text-[11px]">{formatDegWithSign(c.bhavaAnta)}</td>
                <td className="py-2.5 text-slate-200">
                  {c.planetsInBhava.length > 0 ? (
                    <span className="font-bold text-amber-300">
                      {c.planetsInBhava.map(p => tGraha(p)).join(', ')}
                    </span>
                  ) : (
                    <span className="text-slate-600">—</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
