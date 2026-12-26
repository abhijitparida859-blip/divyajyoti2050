import React from 'react';
import { useI18n } from '../../localization/i18n';
import { VedicYoga, LifePredictions, KalaSarpaInfo, ManglikInfo, SadeSatiInfo } from '../../types/jataka';
import { TRADITION_NOTE } from '../../core/jataka/traditionWords';
import type { NavTab } from '../layout/navTab';
import { ShieldCheck, BookOpen, AlertTriangle, ShieldAlert } from 'lucide-react';
import { LockedPart } from '../commerce/ToolLock';

interface Props {
  viewType: 'yogas' | 'predictions';
  yogas: VedicYoga[];
  predictions: LifePredictions;
  kalaSarpa?: KalaSarpaInfo;
  manglik?: ManglikInfo;
  sadeSati?: SadeSatiInfo;
  onNavigate?: (tab: NavTab) => void;
}

export const YogasAndPredictions: React.FC<Props> = ({
  viewType,
  yogas,
  predictions,
  kalaSarpa,
  manglik,
  sadeSati,
  onNavigate,
}) => {
  const { language, formatNumber } = useI18n();
  const pick = <T,>(obj: { en: T; hi: T; or: T }): T => obj[language] || obj.or;

  const yogaTypeLabel = (type: VedicYoga['type']) => {
    if (type === 'Rajayoga') return pick({ en: 'Rajayoga', hi: 'राजयोग', or: 'ରାଜଯୋଗ' });
    if (type === 'Auspicious') return pick({ en: 'Auspicious', hi: 'शुभ योग', or: 'ଶୁଭ ଯୋଗ' });
    return pick({ en: 'Caution / Dosha', hi: 'दोष / सावधानी', or: 'ଦୋଷ / ସତର୍କତା' });
  };

  if (viewType === 'yogas') {
    return (
      <div className="space-y-6">
        {/* Critical Doshas & Astrological Status Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* 1. Kala Sarpa Dosha */}
          {kalaSarpa && (
            <div className={`p-4 rounded-2xl border ${
              kalaSarpa.hasDosha && !kalaSarpa.isCancelled
                ? 'bg-dj-bad/10 border-dj-bad/40 text-dj-bad'
                : 'bg-dj-good/10 border-dj-good/40 text-dj-good'
            }`}>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4" />
                  <span>{pick({ en: 'Kala Sarpa Analysis', hi: 'कालसर्प योग विचार', or: 'କାଳସର୍ପ ଯୋଗ ବିଚାର' })}</span>
                </span>
                <span className={`text-[0.6875rem] font-bold px-2 py-0.5 rounded ${
                  kalaSarpa.hasDosha && !kalaSarpa.isCancelled ? 'bg-dj-bad/20 text-dj-bad' : 'bg-dj-good/20 text-dj-good'
                }`}>
                  {kalaSarpa.hasDosha
                    ? (kalaSarpa.isCancelled
                        ? pick({ en: 'Cancelled', hi: 'भंग / निरस्त', or: 'ଭଙ୍ଗ / ନିରସ୍ତ' })
                        : pick({ en: 'Present', hi: 'उपस्थित', or: 'ଉପସ୍ଥିତ' }))
                    : pick({ en: 'Not formed', hi: 'नहीं है', or: 'ନାହିଁ' })}
                </span>
              </div>
              <h4 className="text-sm font-bold mb-1">{kalaSarpa.name[language]}</h4>
              <p className="text-xs leading-relaxed opacity-90 mb-2">
                {formatNumber(kalaSarpa.description[language])}
              </p>
              {kalaSarpa.hasDosha && (
                <div className="text-[0.6875rem] font-medium text-dj-accent border-t border-dj-text/10 pt-2">
                  ✦ {pick({ en: 'Remedy', hi: 'उपाय', or: 'ଉପଚାର' })}: {formatNumber(kalaSarpa.remedy[language])}
                </div>
              )}
            </div>
          )}

          {/* 2. Manglik / Kuja Dosha */}
          {manglik && (
            <div className={`p-4 rounded-2xl border ${
              manglik.isManglik
                ? 'bg-dj-accent/10 border-dj-accent/40 text-dj-accent'
                : 'bg-dj-good/10 border-dj-good/40 text-dj-good'
            }`}>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4" />
                  <span>{pick({ en: 'Manglik (Kuja) Check', hi: 'मांगलिक (कुज) विचार', or: 'ମାଙ୍ଗଳିକ (କୁଜ) ବିଚାର' })}</span>
                </span>
                <span className={`text-[0.6875rem] font-bold px-2 py-0.5 rounded ${
                  manglik.isManglik ? 'bg-dj-accent/20 text-dj-accent' : 'bg-dj-good/20 text-dj-good'
                }`}>
                  {manglik.isManglik
                    ? pick({
                        en: `${manglik.severity} Manglik`,
                        hi: `${manglik.severity === 'High' ? 'उच्च' : manglik.severity === 'Moderate' ? 'मध्यम' : 'सामान्य'} मांगलिक`,
                        or: `${manglik.severity === 'High' ? 'ଉଚ୍ଚ' : manglik.severity === 'Moderate' ? 'ମଧ୍ୟମ' : 'ସାମାନ୍ୟ'} ମାଙ୍ଗଳିକ`
                      })
                    : pick({ en: 'Non-Manglik', hi: 'अमांगलिक', or: 'ଅମାଙ୍ଗଳିକ' })}
                </span>
              </div>
              <h4 className="text-sm font-bold mb-1">
                {manglik.isManglik
                  ? pick({ en: 'Kuja dosha is present', hi: 'मंगल दोष है', or: 'ମଙ୍ଗଳ ଦୋଷ ଅଛି' })
                  : pick({ en: 'No Kuja dosha', hi: 'मंगल दोष नहीं है', or: 'ମଙ୍ଗଳ ଦୋଷ ନାହିଁ' })}
              </h4>
              <p className="text-xs leading-relaxed opacity-90 mb-2">
                {formatNumber(manglik.description[language])}
              </p>
              {manglik.cancellationReasons.length > 0 && (
                <div className="text-[0.6875rem] font-medium text-dj-good border-t border-dj-text/10 pt-2 space-y-1">
                  {manglik.cancellationReasons.map((reason, idx) => (
                    <div key={idx}>✦ {formatNumber(reason[language])}</div>
                  ))}
                </div>
              )}
              {onNavigate && (
                <button
                  type="button"
                  data-testid="manglik-open-milan-btn"
                  onClick={() => onNavigate('milan')}
                  className="mt-3 w-full px-3 py-2 rounded-xl bg-dj-bad/20 border border-dj-bad/45 text-dj-bad hover:bg-dj-bad/30 font-bold text-xs transition-all cursor-pointer"
                >
                  {pick({ en: 'Check 36-Guna Compatibility →', hi: '३६-गुण विवाह मिलान जाँचें →', or: '୩୬-ଗୁଣ ବିବାହ ମେଳକ ଯାଞ୍ଚ କରନ୍ତୁ →' })}
                </button>
              )}
            </div>
          )}

          {/* 3. Sade Sati Status */}
          {sadeSati && (
            <div className={`p-4 rounded-2xl border ${
              sadeSati.isActive
                ? 'bg-dj-info/10 border-dj-info/40 text-dj-info'
                : 'bg-dj-good/10 border-dj-good/40 text-dj-good'
            }`}>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4" />
                  <span>{pick({ en: 'Shani Sade Sati', hi: 'शनि साढ़ेसाती', or: 'ଶନି ସାଢ଼େସାତୀ' })}</span>
                </span>
                <span className={`text-[0.6875rem] font-bold px-2 py-0.5 rounded ${
                  sadeSati.isActive ? 'bg-dj-accent/20 text-dj-accent' : 'bg-dj-good/20 text-dj-good'
                }`}>
                  {sadeSati.isActive
                    ? pick({ en: 'Running', hi: 'प्रचलित', or: 'ଚଳିତ' })
                    : pick({ en: 'Inactive', hi: 'नहीं है', or: 'ନାହିଁ' })}
                </span>
              </div>
              <h4 className="text-sm font-bold mb-1">
                {sadeSati.phaseLocalized?.[language] ?? sadeSati.phaseOr}
              </h4>
              <p className="text-xs leading-relaxed opacity-90 mb-2">
                {formatNumber(sadeSati.description[language])}
              </p>
              {sadeSati.isActive && (
                <div className="text-[0.6875rem] font-medium text-dj-accent border-t border-dj-text/10 pt-2">
                  ✦ {pick({ en: 'Upachara', hi: 'उपाय', or: 'ଉପଚାର' })}: {formatNumber(sadeSati.remedy[language])}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Classical Yogas Cards */}
        <LockedPart id="kundali:granth">
        <div className="bg-dj-surface-2/85 border border-dj-accent/30 rounded-3xl p-4 sm:p-6 shadow-2xl space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-bold text-dj-text flex items-center gap-2 font-serif">
              <ShieldCheck className="w-4 h-4 text-dj-accent" />
              <span>{pick({
                en: 'Yogas in this chart',
                hi: 'इस कुंडली के योग',
                or: 'ଏହି କୁଣ୍ଡଳୀର ଯୋଗ'
              })}</span>
            </h3>
            <span className="text-xs bg-dj-accent/15 border border-dj-accent/30 text-dj-accent px-3 py-1 rounded-full font-bold">
              {pick({
                en: `${formatNumber(yogas.length)} Yogas Detected`,
                hi: `कुल ${formatNumber(yogas.length)} योग`,
                or: `ମୋଟ ${formatNumber(yogas.length)} ଯୋଗ`
              })}
            </span>
          </div>

          <p className="text-xs leading-relaxed text-dj-muted">{formatNumber(TRADITION_NOTE[language])}</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {yogas.map((yoga) => (
              <div key={yoga.id} className="p-4 rounded-2xl bg-dj-surface/80 border border-dj-accent/30 shadow-lg flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <h4 className="text-sm font-bold text-dj-accent">{yoga.name[language]}</h4>
                    <span className={`text-[0.6875rem] uppercase font-bold px-2 py-0.5 rounded-md shrink-0 ${
                      yoga.type === 'Rajayoga' ? 'bg-dj-good/20 text-dj-good border border-dj-good/40' :
                      yoga.type === 'Auspicious' ? 'bg-dj-info/20 text-dj-info border border-dj-info/40' :
                      'bg-dj-accent/20 text-dj-accent border border-dj-accent/40'
                    }`}>
                      {yogaTypeLabel(yoga.type)}
                    </span>
                  </div>
                  <p className="text-xs text-dj-muted leading-relaxed mb-2">
                    {formatNumber(yoga.description[language])}
                  </p>
                </div>
                <div className="text-[0.6875rem] text-dj-accent font-medium border-t border-dj-line/80 pt-2">
                  ✦ {formatNumber(yoga.effect[language])}
                </div>
              </div>
            ))}
          </div>
        </div>
        </LockedPart>
      </div>
    );
  }

  return (
    <div className="bg-dj-surface-2/85 border border-dj-accent/30 rounded-3xl p-4 sm:p-6 shadow-2xl space-y-4">
      <h3 className="text-base font-bold text-dj-text flex items-center gap-2 font-serif">
        <BookOpen className="w-4 h-4 text-dj-accent" />
        <span>{pick({
          en: 'What the chart says, area by area',
          hi: 'कुंडली क्या कहती है: क्षेत्र के अनुसार',
          or: 'କୁଣ୍ଡଳୀ କ’ଣ କହେ: କ୍ଷେତ୍ର ଅନୁସାରେ'
        })}</span>
      </h3>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-4 rounded-2xl bg-dj-surface/75 border border-dj-line space-y-1.5">
          <span className="text-xs font-bold text-dj-accent flex items-center gap-1.5">
            {pick({ en: 'Personality & Life Force', hi: 'स्वभाव एवं व्यक्तित्व', or: 'ସ୍ୱଭାବ ଓ ବ୍ୟକ୍ତିତ୍ୱ' })}
          </span>
          <p className="text-xs text-dj-muted leading-relaxed">{formatNumber(predictions.personality[language])}</p>
        </div>

        <div className="p-4 rounded-2xl bg-dj-surface/75 border border-dj-line space-y-1.5">
          <span className="text-xs font-bold text-dj-accent flex items-center gap-1.5">
            {pick({ en: 'Career & Status', hi: 'कर्मक्षेत्र एवं प्रतिष्ठा', or: 'କର୍ମକ୍ଷେତ୍ର ଓ ପ୍ରତିଷ୍ଠା' })}
          </span>
          <p className="text-xs text-dj-muted leading-relaxed">{formatNumber(predictions.career[language])}</p>
        </div>

        <div className="p-4 rounded-2xl bg-dj-surface/75 border border-dj-line space-y-1.5">
          <span className="text-xs font-bold text-dj-good flex items-center gap-1.5">
            {pick({ en: 'Wealth & Assets', hi: 'धन एवं संपत्ति योग', or: 'ଧନ ଓ ସମ୍ପତ୍ତି ଯୋଗ' })}
          </span>
          <p className="text-xs text-dj-muted leading-relaxed">{formatNumber(predictions.wealth[language])}</p>
        </div>

        <div className="p-4 rounded-2xl bg-dj-surface/75 border border-dj-line space-y-1.5">
          <span className="text-xs font-bold text-dj-bad flex items-center gap-1.5">
            {pick({ en: 'Relationships & Marriage', hi: 'दांपत्य एवं परिवार', or: 'ଦାମ୍ପତ୍ୟ ଓ ପରିବାର' })}
          </span>
          <p className="text-xs text-dj-muted leading-relaxed">{formatNumber(predictions.relationships[language])}</p>
        </div>

        <div className="p-4 rounded-2xl bg-dj-surface/75 border border-dj-line space-y-1.5">
          <span className="text-xs font-bold text-dj-info flex items-center gap-1.5">
            {pick({ en: 'Body & vitality', hi: 'शरीर एवं ओज', or: 'ଶରୀର ଓ ଓଜ' })}
          </span>
          <p className="text-xs text-dj-muted leading-relaxed">{formatNumber(predictions.health[language])}</p>
        </div>

        <div className="p-4 rounded-2xl bg-dj-surface/75 border border-dj-line space-y-1.5">
          <span className="text-xs font-bold text-dj-info flex items-center gap-1.5">
            {pick({ en: 'Spiritual Sadhana & Moksha', hi: 'आध्यात्मिक साधना एवं मोक्ष', or: 'ଆଧ୍ୟାତ୍ମିକ ସାଧନା ଓ ମୋକ୍ଷ' })}
          </span>
          <p className="text-xs text-dj-muted leading-relaxed">{formatNumber(predictions.spirituality[language])}</p>
        </div>
      </div>
    </div>
  );
};
