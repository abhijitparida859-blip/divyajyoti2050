import React from 'react';
import { useI18n } from '../../localization/i18n';
import { VedicYoga, LifePredictions, KalaSarpaInfo, ManglikInfo, SadeSatiInfo } from '../../types/jataka';
import type { NavTab } from '../layout/NavigationBar';
import { ShieldCheck, BookOpen, AlertTriangle, ShieldAlert } from 'lucide-react';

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
                ? 'bg-rose-950/45 border-rose-500/40 text-rose-200'
                : 'bg-emerald-950/35 border-emerald-500/40 text-emerald-200'
            }`}>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4" />
                  <span>{pick({ en: 'Kala Sarpa Analysis', hi: 'कालसर्प योग विचार', or: 'କାଳସର୍ପ ଯୋଗ ବିଚାର' })}</span>
                </span>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                  kalaSarpa.hasDosha && !kalaSarpa.isCancelled ? 'bg-rose-500/20 text-rose-300' : 'bg-emerald-500/20 text-emerald-300'
                }`}>
                  {kalaSarpa.hasDosha
                    ? (kalaSarpa.isCancelled
                        ? pick({ en: 'Cancelled', hi: 'भंग / निरस्त', or: 'ଭଙ୍ଗ / ନିରସ୍ତ' })
                        : pick({ en: 'Present', hi: 'उपस्थित', or: 'ଉପସ୍ଥିତ' }))
                    : pick({ en: 'Free', hi: 'दोष मुक्त', or: 'ଦୋଷ ମୁକ୍ତ' })}
                </span>
              </div>
              <h4 className="text-sm font-bold mb-1">{kalaSarpa.name[language]}</h4>
              <p className="text-xs leading-relaxed opacity-90 mb-2">
                {kalaSarpa.description[language]}
              </p>
              {kalaSarpa.hasDosha && (
                <div className="text-[11px] font-medium text-amber-300 border-t border-white/10 pt-2">
                  ✦ {pick({ en: 'Remedy', hi: 'उपाय', or: 'ଉପଚାର' })}: {kalaSarpa.remedy[language]}
                </div>
              )}
            </div>
          )}

          {/* 2. Manglik / Kuja Dosha */}
          {manglik && (
            <div className={`p-4 rounded-2xl border ${
              manglik.isManglik
                ? 'bg-amber-950/45 border-amber-500/40 text-amber-200'
                : 'bg-emerald-950/35 border-emerald-500/40 text-emerald-200'
            }`}>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4" />
                  <span>{pick({ en: 'Manglik (Kuja) Check', hi: 'मांगलिक (कुज) विचार', or: 'ମାଙ୍ଗଳିକ (କୁଜ) ବିଚାର' })}</span>
                </span>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                  manglik.isManglik ? 'bg-amber-500/20 text-amber-300' : 'bg-emerald-500/20 text-emerald-300'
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
                  ? pick({ en: 'Kuja Dosha Active', hi: 'मंगल दोष सक्रिय', or: 'ମଙ୍ଗଳ ଦୋଷ ସକ୍ରିୟ' })
                  : pick({ en: 'Shuddha Kundali (Non-Manglik)', hi: 'शुद्ध कुंडली (दोष मुक्त)', or: 'ଶୁଦ୍ଧ କୁଣ୍ଡଳୀ (ମଙ୍ଗଳ ଦୋଷ ମୁକ୍ତ)' })}
              </h4>
              <p className="text-xs leading-relaxed opacity-90 mb-2">
                {manglik.description[language]}
              </p>
              {manglik.cancellationReasons.length > 0 && (
                <div className="text-[11px] font-medium text-emerald-300 border-t border-white/10 pt-2 space-y-1">
                  {manglik.cancellationReasons.map((reason, idx) => (
                    <div key={idx}>✦ {reason[language]}</div>
                  ))}
                </div>
              )}
              {onNavigate && (
                <button
                  type="button"
                  data-testid="manglik-open-milan-btn"
                  onClick={() => onNavigate('milan')}
                  className="mt-3 w-full px-3 py-2 rounded-xl bg-rose-500/20 border border-rose-400/45 text-rose-200 hover:bg-rose-500/30 font-bold text-xs transition-all cursor-pointer"
                >
                  ❤️ {pick({ en: 'Check 36-Guna Compatibility →', hi: '३६-गुण विवाह मिलान जाँचें →', or: '୩୬-ଗୁଣ ବିବାହ ମିଳନ ଯାଞ୍ଚ କରନ୍ତୁ →' })}
                </button>
              )}
            </div>
          )}

          {/* 3. Sade Sati Status */}
          {sadeSati && (
            <div className={`p-4 rounded-2xl border ${
              sadeSati.isActive
                ? 'bg-indigo-950/45 border-indigo-500/40 text-indigo-200'
                : 'bg-emerald-950/35 border-emerald-500/40 text-emerald-200'
            }`}>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4" />
                  <span>{pick({ en: 'Shani Sade Sati', hi: 'शनि साढ़ेसाती', or: 'ଶନି ସାଢ଼େସାତୀ' })}</span>
                </span>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                  sadeSati.isActive ? 'bg-amber-500/20 text-amber-300' : 'bg-emerald-500/20 text-emerald-300'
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
                {sadeSati.description[language]}
              </p>
              {sadeSati.isActive && (
                <div className="text-[11px] font-medium text-amber-300 border-t border-white/10 pt-2">
                  ✦ {pick({ en: 'Upachara', hi: 'उपाय', or: 'ଉପଚାର' })}: {sadeSati.remedy[language]}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Classical Yogas Cards */}
        <div className="bg-cosmic-900/85 border border-cosmic-gold/30 rounded-3xl p-4 sm:p-6 shadow-2xl space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-bold text-slate-100 flex items-center gap-2 font-serif">
              <ShieldCheck className="w-4 h-4 text-cosmic-gold" />
              <span>{pick({
                en: 'Classical Vedic Yogas in Natal Horoscope',
                hi: 'जन्म कुंडली में प्रमुख राजयोग एवं वैदिक योग',
                or: 'ଜନ୍ମ କୁଣ୍ଡଳୀରେ ପ୍ରମୁଖ ରାଜଯୋଗ ଓ ବୈଦିକ ଯୋଗ'
              })}</span>
            </h3>
            <span className="text-xs bg-amber-500/15 border border-amber-500/30 text-amber-300 px-3 py-1 rounded-full font-bold">
              {pick({
                en: `${formatNumber(yogas.length)} Yogas Detected`,
                hi: `कुल ${formatNumber(yogas.length)} योग`,
                or: `ମୋଟ ${formatNumber(yogas.length)} ଯୋଗ`
              })}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {yogas.map((yoga) => (
              <div key={yoga.id} className="p-4 rounded-2xl bg-cosmic-950/80 border border-cosmic-gold/30 shadow-lg flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <h4 className="text-sm font-bold text-cosmic-gold">{yoga.name[language]}</h4>
                    <span className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-md shrink-0 ${
                      yoga.type === 'Rajayoga' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' :
                      yoga.type === 'Auspicious' ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40' :
                      'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                    }`}>
                      {yogaTypeLabel(yoga.type)}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed mb-2">
                    {yoga.description[language]}
                  </p>
                </div>
                <div className="text-[11px] text-cosmic-saffron font-medium border-t border-slate-800/80 pt-2">
                  ✦ {yoga.effect[language]}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-cosmic-900/85 border border-cosmic-gold/30 rounded-3xl p-4 sm:p-6 shadow-2xl space-y-4">
      <h3 className="text-base font-bold text-slate-100 flex items-center gap-2 font-serif">
        <BookOpen className="w-4 h-4 text-cosmic-gold" />
        <span>{pick({
          en: 'Classical Vedic Life Predictions',
          hi: 'शास्त्रीय वैदिक जीवन फलादेश',
          or: 'ଶାସ୍ତ୍ରୀୟ ବୈଦିକ ଜୀବନ ଫଳାଦେଶ'
        })}</span>
      </h3>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-4 rounded-2xl bg-cosmic-950/75 border border-slate-800 space-y-1.5">
          <span className="text-xs font-bold text-cosmic-gold flex items-center gap-1.5">
            👑 {pick({ en: 'Personality & Life Force', hi: 'स्वभाव एवं व्यक्तित्व', or: 'ସ୍ୱଭାବ ଓ ବ୍ୟକ୍ତିତ୍ୱ' })}
          </span>
          <p className="text-xs text-slate-300 leading-relaxed">{predictions.personality[language]}</p>
        </div>

        <div className="p-4 rounded-2xl bg-cosmic-950/75 border border-slate-800 space-y-1.5">
          <span className="text-xs font-bold text-cosmic-saffron flex items-center gap-1.5">
            💼 {pick({ en: 'Career & Status', hi: 'कर्मक्षेत्र एवं प्रतिष्ठा', or: 'କର୍ମକ୍ଷେତ୍ର ଓ ପ୍ରତିଷ୍ଠା' })}
          </span>
          <p className="text-xs text-slate-300 leading-relaxed">{predictions.career[language]}</p>
        </div>

        <div className="p-4 rounded-2xl bg-cosmic-950/75 border border-slate-800 space-y-1.5">
          <span className="text-xs font-bold text-emerald-400 flex items-center gap-1.5">
            💰 {pick({ en: 'Wealth & Assets', hi: 'धन एवं संपत्ति योग', or: 'ଧନ ଓ ସମ୍ପତ୍ତି ଯୋଗ' })}
          </span>
          <p className="text-xs text-slate-300 leading-relaxed">{predictions.wealth[language]}</p>
        </div>

        <div className="p-4 rounded-2xl bg-cosmic-950/75 border border-slate-800 space-y-1.5">
          <span className="text-xs font-bold text-rose-400 flex items-center gap-1.5">
            ❤️ {pick({ en: 'Relationships & Marriage', hi: 'दांपत्य एवं परिवार', or: 'ଦାମ୍ପତ୍ୟ ଓ ପରିବାର' })}
          </span>
          <p className="text-xs text-slate-300 leading-relaxed">{predictions.relationships[language]}</p>
        </div>

        <div className="p-4 rounded-2xl bg-cosmic-950/75 border border-slate-800 space-y-1.5">
          <span className="text-xs font-bold text-cyan-400 flex items-center gap-1.5">
            🌿 {pick({ en: 'Health & Vitality', hi: 'स्वास्थ्य एवं आयु', or: 'ସ୍ୱାସ୍ଥ୍ୟ ଓ ଆୟୁଷ' })}
          </span>
          <p className="text-xs text-slate-300 leading-relaxed">{predictions.health[language]}</p>
        </div>

        <div className="p-4 rounded-2xl bg-cosmic-950/75 border border-slate-800 space-y-1.5">
          <span className="text-xs font-bold text-cosmic-amethyst flex items-center gap-1.5">
            🛕 {pick({ en: 'Spiritual Sadhana & Moksha', hi: 'आध्यात्मिक साधना एवं मोक्ष', or: 'ଆଧ୍ୟାତ୍ମିକ ସାଧନା ଓ ମୋକ୍ଷ' })}
          </span>
          <p className="text-xs text-slate-300 leading-relaxed">{predictions.spirituality[language]}</p>
        </div>
      </div>
    </div>
  );
};
