import React from 'react';
import { useI18n } from '../../localization/i18n';
import { ShadbalaSummary } from '../../types/jataka';
import { Award, CheckCircle, AlertTriangle } from 'lucide-react';
import { LockCard, useToolOpen } from '../commerce/ToolLock';

interface Props {
  shadbala: ShadbalaSummary;
}

export const ShadbalaView: React.FC<Props> = ({ shadbala }) => {
  const { formatNumber, tGraha, language } = useI18n();
  const pick = <T,>(obj: { en: T; hi: T; or: T }): T => obj[language] || obj.or;
  const partsOpen = useToolOpen('kundali:shadbala');

  return (
    <div className="bg-dj-surface-2/85 border border-dj-accent/30 rounded-3xl p-4 sm:p-6 shadow-2xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-dj-line pb-4">
        <div>
          <h3 className="text-base font-bold text-dj-text flex items-center gap-2 font-serif">
            <Award className="w-5 h-5 text-dj-accent" />
            <span>{pick({
              en: 'Shadbala (Six-Fold Strength)',
              hi: 'षड्बल (छह तरह का ग्रह बल)',
              or: 'ଷଡ଼ବଳ (୬ ପ୍ରକାର ଗ୍ରହବଳ)'
            })}</span>
          </h3>
          <p className="text-xs text-dj-muted mt-1">
            {pick({
              en: 'Counted in virupas and rupas (60 virupas = 1 rupa). Method: B. V. Raman, Graha and Bhava Balas, resting on Brihat Parashara Hora Shastra, chapters 26–27.',
              hi: 'विरूप और रूप में गिना जाता है (६० विरूप = १ रूप)। पद्धति: बी. वी. रमन, Graha and Bhava Balas, बृहत् पाराशर होरा शास्त्र अध्याय २६–२७ पर आधारित।',
              or: 'ବିରୂପ ଓ ରୂପରେ ଗଣାଯାଏ (୬୦ ବିରୂପ = ୧ ରୂପ)। ପଦ୍ଧତି: ବି. ଭି. ରମଣ, Graha and Bhava Balas, ବୃହତ୍ ପାରାଶର ହୋରା ଶାସ୍ତ୍ର ଅଧ୍ୟାୟ ୨୬–୨୭ ଆଧାରରେ।'
            })}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[0.6875rem] bg-dj-good/15 border border-dj-good/30 text-dj-good px-3 py-1 rounded-full font-bold">
            {pick({ en: 'Strongest', hi: 'सर्वोच्च', or: 'ସର୍ବବଳବାନ' })}: {tGraha(shadbala.strongestPlanet)}
          </span>
          <span className="text-[0.6875rem] bg-dj-bad/15 border border-dj-bad/30 text-dj-bad px-3 py-1 rounded-full font-bold">
            {pick({ en: 'Lowest', hi: 'न्यूनतम', or: 'ସର୍ବନିମ୍ନ' })}: {tGraha(shadbala.weakestPlanet)}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {Object.values(shadbala.planets).map(p => {
          const isExceeding = p.isStrong;
          return (
            <div
              key={p.planet}
              className="bg-dj-surface/85 border border-dj-line/80 rounded-2xl p-4 flex flex-col justify-between hover:border-dj-accent/40 transition-colors shadow-md"
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-dj-accent/15 border border-dj-accent/30 text-dj-accent text-xs font-bold flex items-center justify-center font-mono">
                      #{formatNumber(p.rank)}
                    </span>
                    <span className="font-bold text-dj-text text-sm">{tGraha(p.planet)}</span>
                  </div>
                  <span className={`text-[0.6875rem] font-bold px-2 py-0.5 rounded-md flex items-center gap-1 ${
                    isExceeding
                      ? 'bg-dj-good/20 text-dj-good border border-dj-good/30'
                      : 'bg-dj-accent/20 text-dj-accent border border-dj-accent/30'
                  }`}>
                    {isExceeding ? <CheckCircle className="w-3 h-3" /> : <AlertTriangle className="w-3 h-3" />}
                    <span>{formatNumber(p.strengthPercentage)}%</span>
                  </span>
                </div>

                <div className="flex items-baseline justify-between mb-2">
                  <span className="text-xl font-black text-dj-accent font-mono">
                    {formatNumber(p.totalRupas)}{' '}
                    <span className="text-xs text-dj-muted font-normal">
                      {pick({ en: 'Rupas', hi: 'रूप', or: 'ରୂପ' })}
                    </span>
                  </span>
                  <span className="text-[0.6875rem] text-dj-muted">
                    {pick({ en: 'Needed', hi: 'आवश्यक', or: 'ଆବଶ୍ୟକ' })}: {formatNumber(p.requiredRupas)} {pick({ en: 'rupa', hi: 'रूप', or: 'ରୂପ' })} • {pick({ en: 'got', hi: 'प्राप्त', or: 'ପ୍ରାପ୍ତ' })} {formatNumber(p.totalVirupas)} {pick({ en: 'virupa', hi: 'विरूप', or: 'ବିରୂପ' })}
                  </span>
                </div>

                <div className="w-full bg-dj-surface-2 rounded-full h-2 overflow-hidden mb-3">
                  <div
                    className={`h-2 rounded-full ${
                      isExceeding
                        ? 'bg-gradient-to-r from-dj-good to-dj-accent'
                        : 'bg-gradient-to-r from-dj-accent to-dj-bad'
                    }`}
                    style={{ width: `${Math.min(100, (p.totalRupas / (p.requiredRupas * 1.5)) * 100)}%` }}
                  />
                </div>

                {/* 6 Bala Breakdown Badges */}
                {partsOpen && (
                <div className="grid grid-cols-3 gap-1.5 text-[0.6875rem] font-mono text-dj-muted">
                  <div className="bg-dj-surface-2/65 p-1.5 rounded border border-dj-line/60">
                    <span className="text-dj-muted block font-sans">{pick({ en: 'Sthana', hi: 'स्थान', or: 'ସ୍ଥାନ' })}</span>
                    {formatNumber(p.sthanaBala)}
                  </div>
                  <div className="bg-dj-surface-2/65 p-1.5 rounded border border-dj-line/60">
                    <span className="text-dj-muted block font-sans">{pick({ en: 'Dig', hi: 'दिग्', or: 'ଦିଗ୍' })}</span>
                    {formatNumber(p.digBala)}
                  </div>
                  <div className="bg-dj-surface-2/65 p-1.5 rounded border border-dj-line/60">
                    <span className="text-dj-muted block font-sans">{pick({ en: 'Kaala', hi: 'काल', or: 'କାଳ' })}</span>
                    {formatNumber(p.kaalaBala)}
                  </div>
                  <div className="bg-dj-surface-2/65 p-1.5 rounded border border-dj-line/60">
                    <span className="text-dj-muted block font-sans">{pick({ en: 'Chesta', hi: 'चेष्टा', or: 'ଚେଷ୍ଟା' })}</span>
                    {formatNumber(p.chestaBala)}
                  </div>
                  <div className="bg-dj-surface-2/65 p-1.5 rounded border border-dj-line/60">
                    <span className="text-dj-muted block font-sans">{pick({ en: 'Naisarg', hi: 'नैसर्गिक', or: 'ନୈସର୍ଗିକ' })}</span>
                    {formatNumber(p.naisargikaBala)}
                  </div>
                  <div className="bg-dj-surface-2/65 p-1.5 rounded border border-dj-line/60">
                    <span className="text-dj-muted block font-sans">{pick({ en: 'Drik', hi: 'दृक्', or: 'ଦୃକ୍' })}</span>
                    {p.drikBala >= 0 ? `+${formatNumber(p.drikBala)}` : formatNumber(p.drikBala)}
                  </div>
                </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
      {!partsOpen && <LockCard id="kundali:shadbala" />}
    </div>
  );
};
