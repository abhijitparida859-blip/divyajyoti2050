import React, { useState } from 'react';
import { useI18n } from '../../localization/i18n';
import { KpSystemData, PlanetName } from '../../types/jataka';
import { formatSignDMS } from '../../core/jataka/jataka_localization';
import { Compass, Info } from 'lucide-react';

interface Props {
  kpSystem: KpSystemData;
}

export const KpSystemView: React.FC<Props> = ({ kpSystem }) => {
  const { language, tGraha, tRashi, formatNumber } = useI18n();
  const [activeTab, setActiveTab] = useState<'planets' | 'cusps'>('planets');
  const pick = <T,>(obj: { en: T; hi: T; or: T }): T => obj[language] || obj.or;

  const planetKeys: PlanetName[] = [
    'Surya', 'Chandra', 'Mangala', 'Budha', 'Guru', 'Shukra', 'Shani', 'Rahu', 'Ketu'
  ];

  return (
    <div className="bg-cosmic-900/85 border border-cosmic-gold/30 rounded-3xl p-4 sm:p-6 shadow-2xl space-y-6">
      {/* Header */}
      <div className="border-b border-slate-800 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-slate-100 flex items-center gap-2 font-serif">
            <Compass className="w-5 h-5 text-cosmic-gold" />
            <span>{pick({
              en: 'Krishnamurti Paddhati (KP System) Sub-Lords',
              hi: 'कृष्णमूर्ति पद्धति (KP सिस्टम) उप-स्वामी',
              or: 'କୃଷ୍ଣମୂର୍ତ୍ତି ପଦ୍ଧତି (KP) ଉପ-ପତି ବିଚାର'
            })}</span>
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            {pick({
              en: 'Authentic 249 KP sub-divisions with KP Ayanamsha: Sign Lord, Star Lord, and event-deciding Sub-Lord.',
              hi: 'KP अयनांश सहित २४९ उप-विभाग: राशि स्वामी, नक्षत्र स्वामी और फल-निर्णायक उप-स्वामी।',
              or: 'KP ଅୟନାଂଶ ସହିତ ୨୪୯ ଉପ-ବିଭାଗ: ରାଶିପତି, ନକ୍ଷତ୍ରପତି ଓ ଫଳ ନିର୍ଣ୍ଣାୟକ ଉପ-ପତି।'
            })}
          </p>
        </div>

        {/* Tab switch */}
        <div className="flex bg-slate-950/90 p-1 rounded-xl border border-slate-800 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setActiveTab('planets')}
            className={`px-3 py-1 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
              activeTab === 'planets'
                ? 'bg-cosmic-gold text-slate-950 shadow-md'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {pick({ en: 'Planets', hi: 'ग्रह', or: 'ଗ୍ରହ' })}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('cusps')}
            className={`px-3 py-1 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
              activeTab === 'cusps'
                ? 'bg-cosmic-gold text-slate-950 shadow-md'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {pick({ en: '12 Cusps', hi: '१२ भाव संधि', or: '୧୨ ଭାବ ସନ୍ଧି' })}
          </button>
        </div>
      </div>

      {/* Mobile KP Sub-Lord Cards */}
      <div className="md:hidden grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {activeTab === 'planets' ? (
          planetKeys.map((pName) => {
            const kp = kpSystem.planets[pName];
            if (!kp) return null;
            return (
              <div key={pName} className="rounded-2xl border border-slate-800 bg-cosmic-950/80 p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-sm text-slate-100 flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-cosmic-gold/80" />
                    {tGraha(pName)}
                  </span>
                  <span className="text-[11px] font-mono text-slate-300">{tRashi(kp.sign)} • {formatSignDMS(kp.longitude, true, formatNumber)}</span>
                </div>
                <div className="grid grid-cols-3 gap-1.5 text-[10px] bg-slate-900/70 rounded-xl p-2">
                  <div>
                    <span className="text-slate-400 block">{pick({ en: 'Sign Lord', hi: 'राशि स्वामी', or: 'ରାଶିପତି' })}</span>
                    <span className="font-bold text-slate-200">{tGraha(kp.signLord)}</span>
                  </div>
                  <div>
                    <span className="text-indigo-300/80 block">{pick({ en: 'Star Lord', hi: 'नक्षत्र स्वामी', or: 'ନକ୍ଷତ୍ରପତି' })}</span>
                    <span className="font-bold text-indigo-300">{tGraha(kp.starLord)}</span>
                  </div>
                  <div className="bg-amber-500/15 rounded-lg px-1.5 py-0.5 border border-amber-500/30">
                    <span className="text-amber-300/80 block">{pick({ en: 'Sub-Lord', hi: 'उप-स्वामी', or: 'ଉପ-ପତି' })}</span>
                    <span className="font-black text-amber-300">{tGraha(kp.subLord)}</span>
                  </div>
                </div>
              </div>
            );
          })
        ) : (
          kpSystem.cusps.map((c, idx) => (
            <div key={idx} className="rounded-2xl border border-slate-800 bg-cosmic-950/80 p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-sm text-cosmic-gold">
                  {pick({ en: `House ${idx + 1}`, hi: `भाव ${formatNumber(idx + 1)}`, or: `ଭାବ ${formatNumber(idx + 1)}` })}
                </span>
                <span className="text-[11px] font-mono text-slate-300">{tRashi(c.sign)} • {formatSignDMS(c.longitude, true, formatNumber)}</span>
              </div>
              <div className="grid grid-cols-3 gap-1.5 text-[10px] bg-slate-900/70 rounded-xl p-2">
                <div>
                  <span className="text-slate-400 block">{pick({ en: 'Sign Lord', hi: 'राशि स्वामी', or: 'ରାଶିପତି' })}</span>
                  <span className="font-bold text-slate-200">{tGraha(c.signLord)}</span>
                </div>
                <div>
                  <span className="text-indigo-300/80 block">{pick({ en: 'Star Lord', hi: 'नक्षत्र स्वामी', or: 'ନକ୍ଷତ୍ରପତି' })}</span>
                  <span className="font-bold text-indigo-300">{tGraha(c.starLord)}</span>
                </div>
                <div className="bg-amber-500/15 rounded-lg px-1.5 py-0.5 border border-amber-500/30">
                  <span className="text-amber-300/80 block">{pick({ en: 'Sub-Lord', hi: 'उप-स्वामी', or: 'ଉପ-ପତି' })}</span>
                  <span className="font-black text-amber-300">{tGraha(c.subLord)}</span>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Desktop KP Table */}
      <div className="hidden md:block overflow-x-auto mobile-touch-scroll rounded-2xl border border-slate-800">
        <table className="w-full text-left text-xs border-collapse min-w-[540px]">
          <thead>
            <tr className="bg-slate-950 text-slate-400 font-bold border-b border-slate-800 uppercase tracking-wider text-[10px]">
              <th className="p-3">{pick({ en: 'Entity', hi: 'ग्रह / भाव', or: 'ଗ୍ରହ / ଭାବ' })}</th>
              <th className="p-3">{pick({ en: 'Longitude', hi: 'राशि अंश', or: 'ରାଶି ଅଂଶ' })}</th>
              <th className="p-3">{pick({ en: 'Sign', hi: 'राशि', or: 'ରାଶି' })}</th>
              <th className="p-3">{pick({ en: 'Sign Lord', hi: 'राशि स्वामी', or: 'ରାଶିପତି' })}</th>
              <th className="p-3">{pick({ en: 'Star Lord', hi: 'नक्षत्र स्वामी', or: 'ନକ୍ଷତ୍ରପତି' })}</th>
              <th className="p-3 text-amber-300">{pick({ en: 'Sub-Lord', hi: 'उप-स्वामी', or: 'ଉପ-ପତି' })}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/80 bg-cosmic-950/75">
            {activeTab === 'planets' ? (
              planetKeys.map((pName) => {
                const kp = kpSystem.planets[pName];
                if (!kp) return null;
                return (
                  <tr key={pName} className="hover:bg-slate-900/60 transition-colors">
                    <td className="p-3 font-bold text-slate-200 flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-cosmic-gold/80" />
                      <span>{tGraha(pName)}</span>
                    </td>
                    <td className="p-3 font-mono text-slate-300">
                      {formatSignDMS(kp.longitude, true, formatNumber)}
                    </td>
                    <td className="p-3 text-slate-300">{tRashi(kp.sign)}</td>
                    <td className="p-3 text-slate-300">{tGraha(kp.signLord)}</td>
                    <td className="p-3 text-indigo-300 font-medium">{tGraha(kp.starLord)}</td>
                    <td className="p-3 font-bold text-amber-300 bg-amber-500/10">{tGraha(kp.subLord)}</td>
                  </tr>
                );
              })
            ) : (
              kpSystem.cusps.map((c, idx) => (
                <tr key={idx} className="hover:bg-slate-900/60 transition-colors">
                  <td className="p-3 font-bold text-slate-200">
                    {pick({ en: `House ${idx + 1}`, hi: `भाव ${formatNumber(idx + 1)}`, or: `ଭାବ ${formatNumber(idx + 1)}` })}
                  </td>
                  <td className="p-3 font-mono text-slate-300">
                    {formatSignDMS(c.longitude, true, formatNumber)}
                  </td>
                  <td className="p-3 text-slate-300">{tRashi(c.sign)}</td>
                  <td className="p-3 text-slate-300">{tGraha(c.signLord)}</td>
                  <td className="p-3 text-indigo-300 font-medium">{tGraha(c.starLord)}</td>
                  <td className="p-3 font-bold text-amber-300 bg-amber-500/10">{tGraha(c.subLord)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* KP Rule Info */}
      <div className="bg-slate-950/85 border border-slate-800 rounded-2xl p-3.5 flex items-start gap-2.5 text-xs text-slate-300 leading-relaxed">
        <Info className="w-4 h-4 text-cosmic-gold shrink-0 mt-0.5" />
        <div>
          <span className="font-semibold text-slate-100">
            {pick({ en: 'KP Rule of Fruition: ', hi: 'KP फल-सिद्धि नियम: ', or: 'KP ଫଳସିଦ୍ଧି ନିୟମ: ' })}
          </span>
          {pick({
            en: 'A planet signifies matters governed by its Star Lord, while ultimate success, delay, or fruition quality is decisively governed by its Sub-Lord.',
            hi: 'कोई ग्रह अपने नक्षत्र स्वामी के भावों का संकेत देता है, जबकि घटना की अंतिम सिद्धि या विलंब का निर्णय उप-स्वामी (Sub-Lord) करता है।',
            or: 'ଗ୍ରହ ନିଜ ନକ୍ଷତ୍ରପତିର ଭାବଫଳ ସୂଚାଏ, କିନ୍ତୁ ଘଟଣାର ଚୂଡ଼ାନ୍ତ ସଫଳତା ବା ବିଳମ୍ବ ଉପ-ପତି (Sub-Lord) ଦ୍ୱାରା ନିର୍ଦ୍ଧାରିତ ହୁଏ।'
          })}
        </div>
      </div>
    </div>
  );
};
