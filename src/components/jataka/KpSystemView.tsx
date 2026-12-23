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
    <div className="bg-dj-surface-2/85 border border-dj-accent/30 rounded-3xl p-4 sm:p-6 shadow-2xl space-y-6">
      {/* Header */}
      <div className="border-b border-dj-line pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-dj-text flex items-center gap-2 font-serif">
            <Compass className="w-5 h-5 text-dj-accent" />
            <span>{pick({
              en: 'Krishnamurti Paddhati (KP System) Sub-Lords',
              hi: 'कृष्णमूर्ति पद्धति (KP सिस्टम) उप-स्वामी',
              or: 'କୃଷ୍ଣମୂର୍ତ୍ତି ପଦ୍ଧତି (KP) ଉପ-ପତି ବିଚାର'
            })}</span>
          </h3>
          <p className="text-xs text-dj-muted mt-1">
            {pick({
              en: 'KP ayanamsha, Placidus cusps and the 249 divisions: Sign Lord, Star Lord and Sub-Lord.',
              hi: 'KP अयनांश, प्लेसिडस भाव आरंभ और २४९ विभाग: राशि स्वामी, नक्षत्र स्वामी और उप-स्वामी।',
              or: 'KP ଅୟନାଂଶ, ପ୍ଲାସିଡସ୍ ଭାବ ଆରମ୍ଭ ଓ ୨୪୯ ବିଭାଗ: ରାଶିପତି, ନକ୍ଷତ୍ରପତି ଓ ଉପ-ପତି।'
            })}
          </p>
        </div>

        {/* Tab switch */}
        <div className="flex bg-dj-surface/90 p-1 rounded-xl border border-dj-line self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setActiveTab('planets')}
            className={`min-h-[2.75rem] min-w-[2.75rem] px-3 py-1 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
              activeTab === 'planets'
                ? 'bg-dj-accent text-dj-on-accent shadow-md'
                : 'text-dj-muted hover:text-dj-text'
            }`}
          >
            {pick({ en: 'Planets', hi: 'ग्रह', or: 'ଗ୍ରହ' })}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('cusps')}
            className={`min-h-[2.75rem] min-w-[2.75rem] px-3 py-1 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
              activeTab === 'cusps'
                ? 'bg-dj-accent text-dj-on-accent shadow-md'
                : 'text-dj-muted hover:text-dj-text'
            }`}
          >
            {pick({ en: '12 cusps', hi: '१२ भाव आरंभ', or: '୧୨ ଭାବ ଆରମ୍ଭ' })}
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
              <div key={pName} className="rounded-2xl border border-dj-line bg-dj-surface/80 p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-sm text-dj-text flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-dj-accent/80" />
                    {tGraha(pName)}
                  </span>
                  <span className="text-[0.6875rem] font-mono text-dj-muted">{tRashi(kp.sign)} • {formatSignDMS(kp.longitude, true, formatNumber)}</span>
                </div>
                <div className="grid grid-cols-3 gap-1.5 text-[0.6875rem] bg-dj-surface-2/70 rounded-xl p-2">
                  <div>
                    <span className="text-dj-muted block">{pick({ en: 'Sign Lord', hi: 'राशि स्वामी', or: 'ରାଶିପତି' })}</span>
                    <span className="font-bold text-dj-text">{tGraha(kp.signLord)}</span>
                  </div>
                  <div>
                    <span className="text-dj-info/80 block">{pick({ en: 'Star Lord', hi: 'नक्षत्र स्वामी', or: 'ନକ୍ଷତ୍ରପତି' })}</span>
                    <span className="font-bold text-dj-info">{tGraha(kp.starLord)}</span>
                  </div>
                  <div className="bg-dj-accent/15 rounded-lg px-1.5 py-0.5 border border-dj-accent/30">
                    <span className="text-dj-accent/80 block">{pick({ en: 'Sub-Lord', hi: 'उप-स्वामी', or: 'ଉପ-ପତି' })}</span>
                    <span className="font-black text-dj-accent">{tGraha(kp.subLord)}</span>
                  </div>
                </div>
              </div>
            );
          })
        ) : (
          kpSystem.cusps.map((c, idx) => (
            <div key={idx} className="rounded-2xl border border-dj-line bg-dj-surface/80 p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-sm text-dj-accent">
                  {pick({ en: `House ${idx + 1}`, hi: `भाव ${formatNumber(idx + 1)}`, or: `ଭାବ ${formatNumber(idx + 1)}` })}
                </span>
                <span className="text-[0.6875rem] font-mono text-dj-muted">{tRashi(c.sign)} • {formatSignDMS(c.longitude, true, formatNumber)}</span>
              </div>
              <div className="grid grid-cols-3 gap-1.5 text-[0.6875rem] bg-dj-surface-2/70 rounded-xl p-2">
                <div>
                  <span className="text-dj-muted block">{pick({ en: 'Sign Lord', hi: 'राशि स्वामी', or: 'ରାଶିପତି' })}</span>
                  <span className="font-bold text-dj-text">{tGraha(c.signLord)}</span>
                </div>
                <div>
                  <span className="text-dj-info/80 block">{pick({ en: 'Star Lord', hi: 'नक्षत्र स्वामी', or: 'ନକ୍ଷତ୍ରପତି' })}</span>
                  <span className="font-bold text-dj-info">{tGraha(c.starLord)}</span>
                </div>
                <div className="bg-dj-accent/15 rounded-lg px-1.5 py-0.5 border border-dj-accent/30">
                  <span className="text-dj-accent/80 block">{pick({ en: 'Sub-Lord', hi: 'उप-स्वामी', or: 'ଉପ-ପତି' })}</span>
                  <span className="font-black text-dj-accent">{tGraha(c.subLord)}</span>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Desktop KP Table */}
      <div className="hidden md:block overflow-x-auto mobile-touch-scroll rounded-2xl border border-dj-line">
        <table className="w-full text-left text-xs border-collapse min-w-[540px]">
          <thead>
            <tr className="bg-dj-surface text-dj-muted font-bold border-b border-dj-line uppercase tracking-wider text-[0.6875rem]">
              <th className="p-3">{pick({ en: 'Entity', hi: 'ग्रह / भाव', or: 'ଗ୍ରହ / ଭାବ' })}</th>
              <th className="p-3">{pick({ en: 'Longitude', hi: 'राशि अंश', or: 'ରାଶି ଅଂଶ' })}</th>
              <th className="p-3">{pick({ en: 'Sign', hi: 'राशि', or: 'ରାଶି' })}</th>
              <th className="p-3">{pick({ en: 'Sign Lord', hi: 'राशि स्वामी', or: 'ରାଶିପତି' })}</th>
              <th className="p-3">{pick({ en: 'Star Lord', hi: 'नक्षत्र स्वामी', or: 'ନକ୍ଷତ୍ରପତି' })}</th>
              <th className="p-3 text-dj-accent">{pick({ en: 'Sub-Lord', hi: 'उप-स्वामी', or: 'ଉପ-ପତି' })}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-dj-line/80 bg-dj-surface/75">
            {activeTab === 'planets' ? (
              planetKeys.map((pName) => {
                const kp = kpSystem.planets[pName];
                if (!kp) return null;
                return (
                  <tr key={pName} className="hover:bg-dj-surface-2/60 transition-colors">
                    <td className="p-3 font-bold text-dj-text flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-dj-accent/80" />
                      <span>{tGraha(pName)}</span>
                    </td>
                    <td className="p-3 font-mono text-dj-muted">
                      {formatSignDMS(kp.longitude, true, formatNumber)}
                    </td>
                    <td className="p-3 text-dj-muted">{tRashi(kp.sign)}</td>
                    <td className="p-3 text-dj-muted">{tGraha(kp.signLord)}</td>
                    <td className="p-3 text-dj-info font-medium">{tGraha(kp.starLord)}</td>
                    <td className="p-3 font-bold text-dj-accent bg-dj-accent/10">{tGraha(kp.subLord)}</td>
                  </tr>
                );
              })
            ) : (
              kpSystem.cusps.map((c, idx) => (
                <tr key={idx} className="hover:bg-dj-surface-2/60 transition-colors">
                  <td className="p-3 font-bold text-dj-text">
                    {pick({ en: `House ${idx + 1}`, hi: `भाव ${formatNumber(idx + 1)}`, or: `ଭାବ ${formatNumber(idx + 1)}` })}
                  </td>
                  <td className="p-3 font-mono text-dj-muted">
                    {formatSignDMS(c.longitude, true, formatNumber)}
                  </td>
                  <td className="p-3 text-dj-muted">{tRashi(c.sign)}</td>
                  <td className="p-3 text-dj-muted">{tGraha(c.signLord)}</td>
                  <td className="p-3 text-dj-info font-medium">{tGraha(c.starLord)}</td>
                  <td className="p-3 font-bold text-dj-accent bg-dj-accent/10">{tGraha(c.subLord)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* KP Rule Info */}
      <div className="bg-dj-surface/85 border border-dj-line rounded-2xl p-3.5 flex items-start gap-2.5 text-xs text-dj-muted leading-relaxed">
        <Info className="w-4 h-4 text-dj-accent shrink-0 mt-0.5" />
        <div>
          <span className="font-semibold text-dj-text">
            {pick({ en: 'KP Rule of Fruition: ', hi: 'KP फल-सिद्धि नियम: ', or: 'KP ଫଳସିଦ୍ଧି ନିୟମ: ' })}
          </span>
          {pick({
            en: 'A planet signifies matters governed by its Star Lord, while ultimate success, delay, or fruition quality is decisively governed by its Sub-Lord.',
            hi: 'कोई ग्रह अपने नक्षत्र स्वामी के भावों का संकेत देता है, जबकि घटना की अंतिम सिद्धि या विलंब का निर्णय उप-स्वामी करता है।',
            or: 'ଗ୍ରହ ନିଜ ନକ୍ଷତ୍ରପତିର ଭାବଫଳ ସୂଚାଏ, କିନ୍ତୁ ଘଟଣାର ଚୂଡ଼ାନ୍ତ ସଫଳତା ବା ବିଳମ୍ବ ଉପ-ପତି ଦ୍ୱାରା ନିର୍ଦ୍ଧାରିତ ହୁଏ।'
          })}
        </div>
      </div>
    </div>
  );
};
