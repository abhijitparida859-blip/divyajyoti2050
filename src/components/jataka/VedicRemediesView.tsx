import React from 'react';
import { useI18n } from '../../localization/i18n';
import { VedicRemediesData } from '../../types/jataka';
import type { NavTab } from '../layout/NavigationBar';
import { Sparkles, HeartHandshake } from 'lucide-react';

interface Props {
  remedies: VedicRemediesData;
  onNavigate?: (tab: NavTab) => void;
}

export const VedicRemediesView: React.FC<Props> = ({ remedies, onNavigate }) => {
  const { tGraha, language } = useI18n();
  const pick = <T,>(obj: { en: T; hi: T; or: T }): T => obj[language] || obj.or;

  const beshaText = remedies.jagannathRemedy.beshaLocalized?.[language] ?? remedies.jagannathRemedy.besha;
  const stotraText = remedies.jagannathRemedy.stotraLocalized?.[language] ?? remedies.jagannathRemedy.stotra;
  const prasadText = remedies.jagannathRemedy.prasadLocalized?.[language] ?? remedies.jagannathRemedy.prasad;
  const isOdishaSrimandirSeva = /besha|jagannath|srimandir|ବେଶ|ଜଗନ୍ନାଥ/i.test(
    `${remedies.jagannathRemedy.beshaLocalized?.en || ''} ${remedies.jagannathRemedy.stotraLocalized?.en || ''} ${remedies.jagannathRemedy.besha || ''}`
  );

  return (
    <div className="bg-cosmic-900/85 border border-cosmic-gold/30 rounded-3xl p-4 sm:p-6 shadow-2xl space-y-6">
      <div className="border-b border-slate-800 pb-4">
        <h3 className="text-base font-bold text-slate-100 flex items-center gap-2 font-serif">
          <Sparkles className="w-5 h-5 text-cosmic-gold" />
          <span>{pick({
            en: 'Shastric Gemstone, Rudraksha & Temple Upachara',
            hi: 'शास्त्रीय रत्न, रुद्राक्ष एवं देवालय उपचार',
            or: 'ଶାସ୍ତ୍ରୀୟ ରତ୍ନ, ରୁଦ୍ରାକ୍ଷ ଓ ଦେବାଳୟ ଉପଚାର'
          })}</span>
        </h3>
        <p className="text-xs text-slate-400 mt-1">
          {pick({
            en: 'Authentic gemstones, consecrated Rudrakshas, sacred temple seva, and charitable Daana remedies.',
            hi: 'लग्न के अनुसार शुभ रत्न, रुद्राक्ष, इष्ट देव सेवा एवं शास्त्रीय दान उपचार।',
            or: 'ଲଗ୍ନ ଅନୁଯାୟୀ ଶୁଭ ରତ୍ନ, ରୁଦ୍ରାକ୍ଷ, ଇଷ୍ଟ ଦେବ ସେବା ଓ ଶାସ୍ତ୍ରୀୟ ଦାନ ଉପଚାର।'
          })}
        </p>
      </div>

      <div>
        <h4 className="text-xs font-bold text-cosmic-gold uppercase tracking-wider mb-3">
          💎 {pick({ en: 'Prescribed Auspicious Gemstones', hi: 'अनुशंसित शुभ रत्न', or: 'ଶୁଭ ରତ୍ନ ସୁପାରିଶ' })}
        </h4>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {remedies.gemstones.map(g => (
            <div
              key={g.type}
              className="bg-cosmic-950/85 border border-cosmic-gold/30 rounded-2xl p-4 flex flex-col justify-between"
            >
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-cosmic-gold bg-cosmic-gold/15 px-2 py-0.5 rounded-full inline-block mb-2">
                  {g.typeName[language]}
                </span>
                <div className="text-base font-black text-amber-300 mb-1">
                  {g.gemstone[language]}
                </div>
                <div className="text-xs text-slate-300 font-medium mb-3">
                  {pick({ en: 'Planet', hi: 'ग्रह', or: 'ଗ୍ରହ' })}: {tGraha(g.rulingPlanet)} • {pick({ en: 'Metal', hi: 'धातु', or: 'ଧାତୁ' })}: {g.metal[language]}
                </div>
                <p className="text-xs text-slate-400 leading-relaxed mb-3">
                  {g.benefits[language]}
                </p>
              </div>

              <div className="border-t border-slate-800 pt-2.5 text-[11px] text-amber-300 space-y-1.5">
                <div>✦ {pick({ en: 'Wear', hi: 'धारण', or: 'ଧାରଣ' })}: {g.finger[language]} • {g.dayToWear[language]}</div>
                <div className="text-[11px] text-slate-300 font-serif">
                  {pick({ en: 'Mantra', hi: 'मंत्र', or: 'ମନ୍ତ୍ର' })}: {g.mantraLocalized?.[language] ?? g.mantra}
                </div>
                {g.safetyNote && (
                  <div
                    className={`mt-1 rounded-lg px-2.5 py-1.5 text-[10.5px] leading-snug font-medium border ${
                      g.wearingMode === 'trial_or_mantra'
                        ? 'bg-amber-500/12 border-amber-400/45 text-amber-200'
                        : 'bg-emerald-500/12 border-emerald-400/40 text-emerald-200'
                    }`}
                  >
                    {g.wearingMode === 'trial_or_mantra' ? '⚠️ ' : '✓ '}
                    {g.safetyNote[language]}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div>
        <h4 className="text-xs font-bold text-amber-400 uppercase tracking-wider mb-3">
          📿 {pick({ en: 'Divine Rudraksha Recommendations', hi: 'दिव्य रुद्राक्ष धारण', or: 'ଦିବ୍ୟ ରୁଦ୍ରାକ୍ଷ ଧାରଣ' })}
        </h4>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {remedies.rudrakshas.map(r => (
            <div
              key={r.mukhi}
              className="bg-cosmic-950/85 border border-slate-800/80 rounded-2xl p-4 flex flex-col justify-between"
            >
              <div>
                <div className="text-sm font-bold text-amber-300 mb-1">
                  {r.name[language]}
                </div>
                <div className="text-xs text-slate-400 mb-2">
                  {pick({ en: 'Deity', hi: 'देवता', or: 'ଦେବତା' })}: {r.deity[language]} • {pick({ en: 'Planet', hi: 'ग्रह', or: 'ଗ୍ରହ' })}: {tGraha(r.rulingPlanet)}
                </div>
                <p className="text-xs text-slate-300 leading-relaxed mb-3">
                  {r.benefits[language]}
                </p>
              </div>
              <div className="text-[11px] text-cosmic-gold font-serif border-t border-slate-800 pt-2">
                {pick({ en: 'Mantra', hi: 'मंत्र', or: 'ମନ୍ତ୍ର' })}: {r.mantraLocalized?.[language] ?? r.mantra}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Sacred Temple & Ishta Devata Seva */}
      <div className="bg-gradient-to-r from-amber-500/15 via-cosmic-950 to-amber-500/15 border border-amber-400/40 rounded-2xl p-4 space-y-2">
        <span className="text-xs font-bold text-amber-300 block">
          🛕 {isOdishaSrimandirSeva
            ? pick({ en: 'Sacred Temple & Sri Jagannath Remedial Seva', hi: 'पावन देवालय एवं श्रीजगन्नाथ सेवा उपचार', or: 'ପବିତ୍ର ଦେବାଳୟ ଓ ଶ୍ରୀଜଗନ୍ନାଥ ଦିବ୍ୟ ସେବା ଉପଚାର' })
            : pick({ en: 'Sacred Temple & Ishta Devata Remedial Seva', hi: 'पावन देवालय एवं इष्ट देव सेवा उपचार', or: 'ପବିତ୍ର ଦେବାଳୟ ଓ ଇଷ୍ଟଦେବ ସେବା ଉପଚାର' })}
        </span>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
          <div className="bg-cosmic-950/75 border border-amber-500/25 rounded-xl p-2.5">
            <span className="text-[10px] text-slate-400 uppercase block">
              {isOdishaSrimandirSeva
                ? pick({ en: 'Recommended Besha', hi: 'शुभ वेश दर्शन', or: 'ଶୁଭ ବେଶ ଦର୍ଶନ' })
                : pick({ en: 'Recommended Ishta Upasana', hi: 'शुभ इष्ट आराधना', or: 'ଶୁଭ ଇଷ୍ଟ ଆରାଧନା' })}
            </span>
            <span className="font-bold text-amber-300">{beshaText}</span>
          </div>
          <div className="bg-cosmic-950/75 border border-amber-500/25 rounded-xl p-2.5">
            <span className="text-[10px] text-slate-400 uppercase block">{pick({ en: 'Recommended Stotra', hi: 'शुभ स्तोत्र पाठ', or: 'ଶୁଭ ସ୍ତୋତ୍ର ପାଠ' })}</span>
            <span className="font-bold text-cosmic-gold">{stotraText}</span>
          </div>
          <div className="bg-cosmic-950/75 border border-amber-500/25 rounded-xl p-2.5">
            <span className="text-[10px] text-slate-400 uppercase block">
              {isOdishaSrimandirSeva
                ? pick({ en: 'Sacred Offering (Mahaprasad)', hi: 'पवित्र महाप्रसाद', or: 'ପବିତ୍ର ମହାପ୍ରସାଦ' })
                : pick({ en: 'Sacred Offering (Naivedya / Prasad)', hi: 'पवित्र नैवेद्य / प्रसाद', or: 'ପବିତ୍ର ନୈବେଦ୍ୟ / ପ୍ରସାଦ' })}
            </span>
            <span className="font-bold text-emerald-300">{prasadText}</span>
          </div>
        </div>
        <p className="text-xs text-slate-200 leading-relaxed pt-1">
          {remedies.jagannathRemedy.guidance[language]}
        </p>
        {onNavigate && (
          <div className="flex flex-wrap gap-2 pt-2 border-t border-amber-400/20">
            <button
              type="button"
              data-testid="remedy-open-mala-btn"
              onClick={() => onNavigate('mala')}
              className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-400 text-slate-950 font-extrabold text-xs shadow hover:brightness-105 transition-all cursor-pointer"
            >
              📿 {pick({ en: 'Chant 108× in Japa Mala →', hi: '१०८ जप माला में मंत्र जप करें →', or: '୧୦୮ ଜପ ମାଳାରେ ମନ୍ତ୍ର ଜପ କରନ୍ତୁ →' })}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('todo')}
              className="px-3.5 py-2 rounded-xl bg-emerald-500/15 border border-emerald-400/40 text-emerald-200 font-bold text-xs hover:bg-emerald-500/25 transition-all cursor-pointer"
            >
              ✅ {pick({ en: 'Plan Remedy in Muhurta Todo →', hi: 'शुभ मुहूर्त कार्य सूची में जोड़ें →', or: 'ଶୁଭ କାର୍ଯ୍ୟ ଯୋଜନାରେ ଯୋଡ଼ନ୍ତୁ →' })}
            </button>
          </div>
        )}
      </div>

      {/* Shastric Daana Remedies */}
      {remedies.daanaRemedies && remedies.daanaRemedies.length > 0 && (
        <div>
          <h4 className="text-xs font-bold text-emerald-400 uppercase tracking-wider mb-3 flex items-center gap-1.5">
            <HeartHandshake className="w-4 h-4" />
            <span>{pick({ en: 'Shastric Daana (Charitable Remedies)', hi: 'शास्त्रीय दान उपचार', or: 'ଶାସ୍ତ୍ରୀୟ ଦାନ ଉପଚାର' })}</span>
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {remedies.daanaRemedies.map((d, i) => (
              <div key={i} className="bg-cosmic-950/85 border border-emerald-500/25 rounded-2xl p-3.5 space-y-1">
                <div className="text-xs font-bold text-emerald-300">{d.item[language]}</div>
                <div className="text-[11px] text-amber-300 font-semibold">
                  {pick({ en: 'Day', hi: 'दिन', or: 'ବାର' })}: {d.day[language]}
                </div>
                <div className="text-[11px] text-slate-400">
                  {pick({ en: 'Offer to', hi: 'दान पात्र', or: 'ଦାନ ପାତ୍ର' })}: {d.target[language]}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
