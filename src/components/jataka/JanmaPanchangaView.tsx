import React from 'react';
import { useI18n } from '../../localization/i18n';
import { JanmaPanchangaData, PlanetName } from '../../types/jataka';
import { BookOpen, Flame, Droplets, Wind, Sparkles, Mountain } from 'lucide-react';

interface Props {
  janmaPanchanga: JanmaPanchangaData;
}

const VALID_PLANETS: Set<string> = new Set([
  'Surya', 'Chandra', 'Mangala', 'Budha', 'Guru', 'Shukra', 'Shani', 'Rahu', 'Ketu'
]);

export const JanmaPanchangaView: React.FC<Props> = ({ janmaPanchanga }) => {
  const { language, tGraha, formatNumber } = useI18n();
  const pick = <T,>(obj: { en: T; hi: T; or: T }): T => obj[language] || obj.or;

  const pillars = [
    {
      pillar: janmaPanchanga.tithi,
      icon: Droplets,
      color: 'text-dj-info border-dj-info/30 bg-dj-info/10',
      badge: pick({ en: 'Jala Tatwa', hi: 'जल तत्त्व', or: 'ଜଳ ତତ୍ତ୍ୱ' })
    },
    {
      pillar: janmaPanchanga.vara,
      icon: Flame,
      color: 'text-dj-accent border-dj-accent/30 bg-dj-accent/10',
      badge: pick({ en: 'Agni Tatwa', hi: 'अग्नि तत्त्व', or: 'ଅଗ୍ନି ତତ୍ତ୍ୱ' })
    },
    {
      pillar: janmaPanchanga.nakshatra,
      icon: Wind,
      color: 'text-dj-info border-dj-info/30 bg-dj-info/10',
      badge: pick({ en: 'Vayu Tatwa', hi: 'वायु तत्त्व', or: 'ବାୟୁ ତତ୍ତ୍ୱ' })
    },
    {
      pillar: janmaPanchanga.yoga,
      icon: Sparkles,
      color: 'text-dj-info border-dj-info/30 bg-dj-info/10',
      badge: pick({ en: 'Akasha Tatwa', hi: 'आकाश तत्त्व', or: 'ଆକାଶ ତତ୍ତ୍ୱ' })
    },
    {
      pillar: janmaPanchanga.karana,
      icon: Mountain,
      color: 'text-dj-good border-dj-good/30 bg-dj-good/10',
      badge: pick({ en: 'Prithvi Tatwa', hi: 'पृथ्वी तत्त्व', or: 'ପୃଥିବୀ ତତ୍ତ୍ୱ' })
    }
  ];

  return (
    <div className="bg-dj-surface-2/85 border border-dj-accent/30 rounded-3xl p-4 sm:p-6 shadow-2xl space-y-6">
      <div className="border-b border-dj-line pb-4">
        <h3 className="text-base font-bold text-dj-text flex items-center gap-2 font-serif">
          <BookOpen className="w-5 h-5 text-dj-accent" />
          <span>{pick({
            en: 'Birth Panchang: the five limbs',
            hi: 'जन्म पंचांग: पाँच अंग',
            or: 'ଜନ୍ମ ପଞ୍ଚାଙ୍ଗ: ପାଞ୍ଚ ଅଙ୍ଗ'
          })}</span>
        </h3>
        <p className="text-xs text-dj-muted mt-1">
          {pick({
            en: 'What each limb was at the moment of birth, its lord, and the element tradition ties to it.',
            hi: 'जन्म के क्षण हर अंग क्या था, उसका स्वामी, और वह तत्त्व जिससे परंपरा उसे जोड़ती है।',
            or: 'ଜନ୍ମ ମୁହୂର୍ତ୍ତରେ ପ୍ରତ୍ୟେକ ଅଙ୍ଗ କ’ଣ ଥିଲା, ତାହାର ସ୍ୱାମୀ, ଏବଂ ପରମ୍ପରା ଯେଉଁ ତତ୍ତ୍ୱ ସହ ଯୋଡ଼େ।'
          })}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {pillars.map((item, idx) => {
          const Icon = item.icon;
          const rulerStr = VALID_PLANETS.has(String(item.pillar.rulingLord))
            ? tGraha(item.pillar.rulingLord as PlanetName)
            : String(item.pillar.rulingLord);
          return (
            <div
              key={idx}
              className={`border rounded-2xl p-4 flex flex-col justify-between transition-colors ${item.color}`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2">
                    <Icon className="w-4 h-4" />
                    <span className="text-xs uppercase font-bold tracking-wider text-dj-text">
                      {item.pillar.name[language]}
                    </span>
                  </div>
                  <span className="text-[0.6875rem] font-semibold px-2 py-0.5 rounded-full bg-dj-surface-2/85 border border-dj-line/60 text-dj-text">
                    {item.badge}
                  </span>
                </div>

                <div className="text-base font-bold text-dj-text mb-1 font-serif">
                  {item.pillar.value[language]}
                </div>

                <div className="text-xs text-dj-muted mb-2">
                  {pick({ en: 'Ruler', hi: 'स्वामी', or: 'ଅଧିପତି' })}: <b className="text-dj-accent">{rulerStr}</b>
                </div>

                <p className="text-xs text-dj-muted leading-relaxed border-t border-dj-line/80 pt-2">
                  {formatNumber(item.pillar.significance[language])}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="bg-gradient-to-r from-dj-surface/90 via-dj-surface-2 to-dj-surface/90 border border-dj-accent/30 rounded-2xl p-4 sm:p-5 space-y-2">
        <h4 className="text-xs font-bold text-dj-accent uppercase tracking-wider flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-dj-accent" />
          <span>{pick({ en: 'The four elements in the chart', hi: 'कुंडली में चार तत्त्व', or: 'କୁଣ୍ଡଳୀରେ ଚାରି ତତ୍ତ୍ୱ' })}</span>
        </h4>
        <p className="text-xs text-dj-muted leading-relaxed">
          {formatNumber(janmaPanchanga.elementalBalance.summary[language])}
        </p>
      </div>
    </div>
  );
};
