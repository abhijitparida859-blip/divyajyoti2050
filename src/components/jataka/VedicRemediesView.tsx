import React from 'react';
import { useI18n } from '../../localization/i18n';
import { VedicRemediesData } from '../../types/jataka';
import type { NavTab } from '../layout/navTab';
import { Sparkles, HeartHandshake } from 'lucide-react';

interface Props {
  remedies: VedicRemediesData;
  onNavigate?: (tab: NavTab) => void;
}

export const VedicRemediesView: React.FC<Props> = ({ remedies, onNavigate }) => {
  const { tGraha, language, formatNumber } = useI18n();
  const pick = <T,>(obj: { en: T; hi: T; or: T }): T => obj[language] || obj.or;

  const beshaText = remedies.jagannathRemedy.beshaLocalized?.[language] ?? remedies.jagannathRemedy.besha;
  const stotraText = remedies.jagannathRemedy.stotraLocalized?.[language] ?? remedies.jagannathRemedy.stotra;
  const prasadText = remedies.jagannathRemedy.prasadLocalized?.[language] ?? remedies.jagannathRemedy.prasad;
  const isOdishaSrimandirSeva = /besha|jagannath|srimandir|ବେଶ|ଜଗନ୍ନାଥ/i.test(
    `${remedies.jagannathRemedy.beshaLocalized?.en || ''} ${remedies.jagannathRemedy.stotraLocalized?.en || ''} ${remedies.jagannathRemedy.besha || ''}`
  );

  return (
    <div className="bg-dj-surface-2/85 border border-dj-accent/30 rounded-3xl p-4 sm:p-6 shadow-2xl space-y-6">
      <div className="border-b border-dj-line pb-4">
        <h3 className="text-base font-bold text-dj-text flex items-center gap-2 font-serif">
          <Sparkles className="w-5 h-5 text-dj-accent" />
          <span>{pick({
            en: 'Gems, Rudraksha and worship',
            hi: 'रत्न, रुद्राक्ष और पूजा',
            or: 'ରତ୍ନ, ରୁଦ୍ରାକ୍ଷ ଓ ପୂଜା'
          })}</span>
        </h3>
        <p className="text-xs text-dj-muted mt-1">
          {pick({
            en: 'Gems, Rudrakshas, temple worship and charity by your Lagna, as tradition gives them.',
            hi: 'लग्न के अनुसार रत्न, रुद्राक्ष, इष्ट देव की पूजा और दान, जैसा परंपरा बताती है।',
            or: 'ଲଗ୍ନ ଅନୁଯାୟୀ ରତ୍ନ, ରୁଦ୍ରାକ୍ଷ, ଇଷ୍ଟ ଦେବଙ୍କ ପୂଜା ଓ ଦାନ, ଯେପରି ପରମ୍ପରା କହେ।'
          })}
        </p>
      </div>

      <div>
        <h4 className="text-xs font-bold text-dj-accent uppercase tracking-wider mb-3">
          {pick({ en: 'Gems by the Lagna', hi: 'लग्न के अनुसार रत्न', or: 'ଲଗ୍ନ ଅନୁସାରେ ରତ୍ନ' })}
        </h4>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {remedies.gemstones.map(g => (
            <div
              key={g.type}
              className="bg-dj-surface/85 border border-dj-accent/30 rounded-2xl p-4 flex flex-col justify-between"
            >
              <div>
                <span className="text-[0.6875rem] font-bold uppercase tracking-wider text-dj-accent bg-dj-accent/15 px-2 py-0.5 rounded-full inline-block mb-2">
                  {g.typeName[language]}
                </span>
                <div className="text-base font-black text-dj-accent mb-1">
                  {g.gemstone[language]}
                </div>
                <div className="text-xs text-dj-muted font-medium mb-3">
                  {pick({ en: 'Planet', hi: 'ग्रह', or: 'ଗ୍ରହ' })}: {tGraha(g.rulingPlanet)} • {pick({ en: 'Metal', hi: 'धातु', or: 'ଧାତୁ' })}: {g.metal[language]}
                </div>
                <p className="text-xs text-dj-muted leading-relaxed mb-3">
                  {formatNumber(g.benefits[language])}
                </p>
              </div>

              <div className="border-t border-dj-line pt-2.5 text-[0.6875rem] text-dj-accent space-y-1.5">
                <div>✦ {pick({ en: 'Wear', hi: 'धारण', or: 'ଧାରଣ' })}: {g.finger[language]} • {g.dayToWear[language]}</div>
                <div className="text-[0.6875rem] text-dj-muted font-serif">
                  {pick({ en: 'Mantra', hi: 'मंत्र', or: 'ମନ୍ତ୍ର' })}: {g.mantraLocalized?.[language] ?? g.mantra}
                </div>
                {g.safetyNote && (
                  <div
                    className={`mt-1 rounded-lg px-2.5 py-1.5 text-[0.6875rem] leading-snug font-medium border ${
                      g.wearingMode === 'trial_or_mantra'
                        ? 'bg-dj-accent/12 border-dj-accent/45 text-dj-accent'
                        : 'bg-dj-good/12 border-dj-good/40 text-dj-good'
                    }`}
                  >
                    {formatNumber(g.safetyNote[language])}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div>
        <h4 className="text-xs font-bold text-dj-accent uppercase tracking-wider mb-3">
          {pick({ en: 'Rudraksha', hi: 'रुद्राक्ष', or: 'ରୁଦ୍ରାକ୍ଷ' })}
        </h4>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {remedies.rudrakshas.map(r => (
            <div
              key={r.mukhi}
              className="bg-dj-surface/85 border border-dj-line/80 rounded-2xl p-4 flex flex-col justify-between"
            >
              <div>
                <div className="text-sm font-bold text-dj-accent mb-1">
                  {r.name[language]}
                </div>
                <div className="text-xs text-dj-muted mb-2">
                  {pick({ en: 'Deity', hi: 'देवता', or: 'ଦେବତା' })}: {r.deity[language]} • {pick({ en: 'Planet', hi: 'ग्रह', or: 'ଗ୍ରହ' })}: {tGraha(r.rulingPlanet)}
                </div>
                <p className="text-xs text-dj-muted leading-relaxed mb-3">
                  {r.benefits[language]}
                </p>
              </div>
              <div className="text-[0.6875rem] text-dj-accent font-serif border-t border-dj-line pt-2">
                {pick({ en: 'Mantra', hi: 'मंत्र', or: 'ମନ୍ତ୍ର' })}: {r.mantraLocalized?.[language] ?? r.mantra}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Sacred Temple & Ishta Devata Seva */}
      <div className="bg-gradient-to-r from-dj-accent/15 via-dj-surface to-dj-accent/15 border border-dj-accent/40 rounded-2xl p-4 space-y-2">
        <span className="text-xs font-bold text-dj-accent block">
          {isOdishaSrimandirSeva
            ? pick({ en: 'Worship of Shri Jagannath', hi: 'श्रीजगन्नाथ की पूजा', or: 'ଶ୍ରୀଜଗନ୍ନାଥଙ୍କ ପୂଜା' })
            : pick({ en: 'Worship of the Ishta Devata', hi: 'इष्ट देव की पूजा', or: 'ଇଷ୍ଟଦେବଙ୍କ ପୂଜା' })}
        </span>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
          <div className="bg-dj-surface/75 border border-dj-accent/25 rounded-xl p-2.5">
            <span className="text-[0.6875rem] text-dj-muted uppercase block">
              {isOdishaSrimandirSeva
                ? pick({ en: 'Recommended Besha', hi: 'शुभ वेश दर्शन', or: 'ଶୁଭ ବେଶ ଦର୍ଶନ' })
                : pick({ en: 'Recommended Ishta Upasana', hi: 'शुभ इष्ट आराधना', or: 'ଶୁଭ ଇଷ୍ଟ ଆରାଧନା' })}
            </span>
            <span className="font-bold text-dj-accent">{beshaText}</span>
          </div>
          <div className="bg-dj-surface/75 border border-dj-accent/25 rounded-xl p-2.5">
            <span className="text-[0.6875rem] text-dj-muted uppercase block">{pick({ en: 'Recommended Stotra', hi: 'शुभ स्तोत्र पाठ', or: 'ଶୁଭ ସ୍ତୋତ୍ର ପାଠ' })}</span>
            <span className="font-bold text-dj-accent">{stotraText}</span>
          </div>
          <div className="bg-dj-surface/75 border border-dj-accent/25 rounded-xl p-2.5">
            <span className="text-[0.6875rem] text-dj-muted uppercase block">
              {isOdishaSrimandirSeva
                ? pick({ en: 'Sacred Offering (Mahaprasad)', hi: 'पवित्र महाप्रसाद', or: 'ପବିତ୍ର ମହାପ୍ରସାଦ' })
                : pick({ en: 'Sacred Offering (Naivedya / Prasad)', hi: 'पवित्र नैवेद्य / प्रसाद', or: 'ପବିତ୍ର ନୈବେଦ୍ୟ / ପ୍ରସାଦ' })}
            </span>
            <span className="font-bold text-dj-good">{prasadText}</span>
          </div>
        </div>
        <p className="text-xs text-dj-text leading-relaxed pt-1">
          {remedies.jagannathRemedy.guidance[language]}
        </p>
        {onNavigate && (
          <div className="flex flex-wrap gap-2 pt-2 border-t border-dj-accent/20">
            <button
              type="button"
              data-testid="remedy-open-mala-btn"
              onClick={() => onNavigate('mala')}
              className="min-h-[2.75rem] px-3.5 py-2 rounded-xl bg-gradient-to-r from-dj-accent to-dj-accent text-dj-on-accent font-extrabold text-xs shadow hover:brightness-105 transition-all cursor-pointer"
            >
              {pick({ en: 'Chant 108× in Japa Mala →', hi: '१०८ जप माला में मंत्र जप करें →', or: '୧୦୮ ଜପ ମାଳାରେ ମନ୍ତ୍ର ଜପ କରନ୍ତୁ →' })}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('todo')}
              className="min-h-[2.75rem] px-3.5 py-2 rounded-xl bg-dj-good/15 border border-dj-good/40 text-dj-good font-bold text-xs hover:bg-dj-good/25 transition-all cursor-pointer"
            >
              {pick({ en: 'Plan Remedy in Muhurta Todo →', hi: 'शुभ मुहूर्त कार्य सूची में जोड़ें →', or: 'ଶୁଭ କାର୍ଯ୍ୟ ଯୋଜନାରେ ଯୋଡ଼ନ୍ତୁ →' })}
            </button>
          </div>
        )}
      </div>

      {/* Shastric Daana Remedies */}
      {remedies.daanaRemedies && remedies.daanaRemedies.length > 0 && (
        <div>
          <h4 className="text-xs font-bold text-dj-good uppercase tracking-wider mb-3 flex items-center gap-1.5">
            <HeartHandshake className="w-4 h-4" />
            <span>{pick({ en: 'Charity (Daana)', hi: 'दान', or: 'ଦାନ' })}</span>
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {remedies.daanaRemedies.map((d, i) => (
              <div key={i} className="bg-dj-surface/85 border border-dj-good/25 rounded-2xl p-3.5 space-y-1">
                <div className="text-xs font-bold text-dj-good">{d.item[language]}</div>
                <div className="text-[0.6875rem] text-dj-accent font-semibold">
                  {pick({ en: 'Day', hi: 'दिन', or: 'ବାର' })}: {d.day[language]}
                </div>
                <div className="text-[0.6875rem] text-dj-muted">
                  {d.target[language]}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
