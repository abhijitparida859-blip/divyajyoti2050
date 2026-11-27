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
  const { language, tGraha } = useI18n();
  const pick = <T,>(obj: { en: T; hi: T; or: T }): T => obj[language] || obj.or;

  const pillars = [
    {
      pillar: janmaPanchanga.tithi,
      icon: Droplets,
      color: 'text-cyan-400 border-cyan-500/30 bg-cyan-950/40',
      badge: pick({ en: 'Jala Tatwa', hi: 'जल तत्त्व', or: 'ଜଳ ତତ୍ତ୍ୱ' })
    },
    {
      pillar: janmaPanchanga.vara,
      icon: Flame,
      color: 'text-amber-400 border-amber-500/30 bg-amber-950/40',
      badge: pick({ en: 'Agni Tatwa', hi: 'अग्नि तत्त्व', or: 'ଅଗ୍ନି ତତ୍ତ୍ୱ' })
    },
    {
      pillar: janmaPanchanga.nakshatra,
      icon: Wind,
      color: 'text-indigo-400 border-indigo-500/30 bg-indigo-950/40',
      badge: pick({ en: 'Vayu Tatwa', hi: 'वायु तत्त्व', or: 'ବାୟୁ ତତ୍ତ୍ୱ' })
    },
    {
      pillar: janmaPanchanga.yoga,
      icon: Sparkles,
      color: 'text-purple-400 border-purple-500/30 bg-purple-950/40',
      badge: pick({ en: 'Akasha Tatwa', hi: 'आकाश तत्त्व', or: 'ଆକାଶ ତତ୍ତ୍ୱ' })
    },
    {
      pillar: janmaPanchanga.karana,
      icon: Mountain,
      color: 'text-emerald-400 border-emerald-500/30 bg-emerald-950/40',
      badge: pick({ en: 'Prithvi Tatwa', hi: 'पृथ्वी तत्त्व', or: 'ପୃଥିବୀ ତତ୍ତ୍ୱ' })
    }
  ];

  return (
    <div className="bg-cosmic-900/85 border border-cosmic-gold/30 rounded-3xl p-4 sm:p-6 shadow-2xl space-y-6">
      <div className="border-b border-slate-800 pb-4">
        <h3 className="text-base font-bold text-slate-100 flex items-center gap-2 font-serif">
          <BookOpen className="w-5 h-5 text-cosmic-gold" />
          <span>{pick({
            en: 'Janma Panchanga: 5 Primordial Birth Pillars',
            hi: 'जन्म पंचांग: पंचतत्त्व जन्म स्तंभ',
            or: 'ଜନ୍ମ ପଞ୍ଚାଙ୍ଗ: ପଞ୍ଚତତ୍ତ୍ୱ ଜନ୍ମ ସ୍ତମ୍ଭ'
          })}</span>
        </h3>
        <p className="text-xs text-slate-400 mt-1">
          {pick({
            en: 'The 5 classical Vedic limbs of time at birth shaping vitality, temperament, and fortune.',
            hi: 'जन्म के समय के ५ वैदिक पंचांग अंग जो प्राणशक्ति, मानसिकता और भाग्य को आकार देते हैं।',
            or: 'ଜନ୍ମ ସମୟର ୫ଟି ବୈଦିକ ପଞ୍ଚାଙ୍ଗ ଅଙ୍ଗ ଯାହା ପ୍ରାଣଶକ୍ତି, ମାନସିକତା ଓ ଭାଗ୍ୟକୁ ଗଢ଼ିଥାଏ।'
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
                    <span className="text-xs uppercase font-bold tracking-wider text-slate-200">
                      {item.pillar.name[language]}
                    </span>
                  </div>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-900/85 border border-slate-700/60 text-slate-200">
                    {item.badge}
                  </span>
                </div>

                <div className="text-base font-bold text-slate-100 mb-1 font-serif">
                  {item.pillar.value[language]}
                </div>

                <div className="text-xs text-slate-300 mb-2">
                  {pick({ en: 'Ruler', hi: 'स्वामी', or: 'ଅଧିପତି' })}: <b className="text-cosmic-gold">{rulerStr}</b>
                </div>

                <p className="text-xs text-slate-300 leading-relaxed border-t border-slate-800/80 pt-2">
                  {item.pillar.significance[language]}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="bg-gradient-to-r from-cosmic-950/90 via-slate-900 to-cosmic-950/90 border border-cosmic-gold/30 rounded-2xl p-4 sm:p-5 space-y-2">
        <h4 className="text-xs font-bold text-cosmic-gold uppercase tracking-wider flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-cosmic-gold" />
          <span>{pick({ en: 'Pancha-Mahabhuta Elemental Balance', hi: 'पंचमहाभूत तत्त्व संतुलन', or: 'ପଞ୍ଚମହାଭୂତ ତତ୍ତ୍ୱ ସନ୍ତୁଳନ' })}</span>
        </h4>
        <p className="text-xs text-slate-300 leading-relaxed">
          {janmaPanchanga.elementalBalance.summary[language]}
        </p>
      </div>
    </div>
  );
};
