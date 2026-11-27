import React from 'react';
import { useI18n } from '../../localization/i18n';
import { SpecialLagnasData } from '../../types/jataka';
import { formatSignDMS } from '../../core/jataka/jataka_localization';
import { Sparkles, Coins, Crown, Zap, Flame, ShieldAlert, Award, Compass } from 'lucide-react';

interface Props {
  specialLagnas: SpecialLagnasData;
}

export const SpecialLagnasView: React.FC<Props> = ({ specialLagnas }) => {
  const { formatNumber, tRashi, tGraha, language } = useI18n();
  const pick = <T,>(obj: { en: T; hi: T; or: T }): T => obj[language] || obj.or;
  const { sriLagna, induLagna, horaLagna, ghatiLagna, pranapadaLagna, karakamshaLagna, mandi, gulika, upagrahas } = specialLagnas;

  const coreLagnas = [
    { item: sriLagna, icon: Coins, color: 'text-amber-400', border: 'border-amber-500/30', bg: 'bg-amber-500/10' },
    { item: horaLagna, icon: Compass, color: 'text-emerald-400', border: 'border-emerald-500/30', bg: 'bg-emerald-500/10' },
    { item: ghatiLagna, icon: Crown, color: 'text-yellow-400', border: 'border-yellow-500/30', bg: 'bg-yellow-500/10' },
    { item: pranapadaLagna, icon: Zap, color: 'text-cyan-400', border: 'border-cyan-500/30', bg: 'bg-cyan-500/10' },
    { item: karakamshaLagna, icon: Award, color: 'text-purple-400', border: 'border-purple-500/30', bg: 'bg-purple-500/10' },
    { item: mandi, icon: Flame, color: 'text-rose-400', border: 'border-rose-500/30', bg: 'bg-rose-500/10' },
    { item: gulika, icon: ShieldAlert, color: 'text-orange-400', border: 'border-orange-500/30', bg: 'bg-orange-500/10' },
  ];

  const wealthTierLabel = (tier: typeof induLagna.wealthTier) => {
    if (tier.includes('Koti')) return pick({ en: 'Koti Yoga (Billionaire)', hi: 'कोटि धन योग (अतुल्य समृद्धि)', or: 'କୋଟି ଧନ ଯୋଗ (ଅତୁଳନୀୟ ସମୃଦ୍ଧି)' });
    if (tier.includes('Maha')) return pick({ en: 'Maha Dhana (High Wealth)', hi: 'महाधन योग (उच्च समृद्धि)', or: 'ମହାଧନ ଯୋଗ (ଉଚ୍ଚ ସମୃଦ୍ଧି)' });
    if (tier.includes('Madhyama')) return pick({ en: 'Madhyama Dhana (Stable)', hi: 'मध्यम धन योग (सुस्थिर)', or: 'ମଧ୍ୟମ ଧନ ଯୋଗ (ସୁସ୍ଥିର)' });
    return pick({ en: 'Self-Made Wealth', hi: 'परिश्रमजन्य धन योग', or: 'ପରିଶ୍ରମଜନ୍ୟ ଧନ ଯୋଗ' });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-cosmic-900/85 border border-cosmic-gold/30 rounded-3xl p-4 sm:p-6 shadow-2xl">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-slate-800/80 pb-4">
          <div>
            <div className="flex items-center gap-2 text-cosmic-gold text-xs font-bold uppercase tracking-wider mb-1">
              <Sparkles className="w-4 h-4 text-cosmic-saffron" />
              <span>{pick({ en: 'Special Lagnas & Upagraha Astrometry', hi: 'विशेष लग्न एवं उपग्रह गणित', or: 'ବିଶେଷ ଲଗ୍ନ ଓ ଉପଗ୍ରହ ଗଣିତ' })}</span>
            </div>
            <h2 className="text-lg sm:text-2xl font-bold font-serif text-slate-100">
              {pick({
                en: 'Parashari Special Lagnas, Indu Lagna & Aprakasha Upagrahas',
                hi: 'पाराशरी विशेष लग्न, इन्दु लग्न एवं अप्रकाश उपग्रह स्फुट',
                or: 'ବିଶେଷ ଲଗ୍ନ, ଇନ୍ଦୁ ଲଗ୍ନ ଓ ଅପ୍ରକାଶିତ ଉପଗ୍ରହ ସ୍ଫୁଟ'
              })}
            </h2>
          </div>
          <span className="text-xs px-3 py-1 rounded-full bg-cosmic-950 border border-cosmic-gold/40 text-cosmic-gold font-bold shrink-0">
            {pick({ en: 'Classical BPHS Formulae', hi: 'बृहत्पाराशर होराशास्त्र', or: 'ବୃହତ୍ ପାରାଶର ହୋରାଶାସ୍ତ୍ର' })}
          </span>
        </div>

        {/* 1. Indu Lagna Spotlight */}
        <div className="mt-5 p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-amber-950/40 via-cosmic-950 to-cosmic-900 border border-amber-500/40 shadow-xl">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-amber-500/20 border border-amber-500/50 flex items-center justify-center text-amber-300 shadow-lg shrink-0">
                <Coins className="w-5 h-5" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-base sm:text-lg font-bold text-amber-300 font-serif">
                    {pick({ en: 'Indu Lagna (Wealth Point)', hi: 'इन्दु लग्न (धन बिंदु)', or: 'ଇନ୍ଦୁ ଲଗ୍ନ (ଧନ ବିନ୍ଦୁ)' })}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black tracking-wide bg-amber-400 text-cosmic-950 uppercase shadow-md">
                    {wealthTierLabel(induLagna.wealthTier)}
                  </span>
                </div>
                <p className="text-xs text-slate-300 mt-0.5">
                  {tRashi(induLagna.sign)} ({formatSignDMS(induLagna.degreeInSign, false, formatNumber)}) •{' '}
                  {pick({ en: 'From Lagna', hi: 'लग्न से भाव', or: 'ଲଗ୍ନରୁ ଭାବ' })} {formatNumber(induLagna.houseFromLagna)} •{' '}
                  {pick({ en: 'From Moon', hi: 'चंद्र से भाव', or: 'ଚନ୍ଦ୍ରରୁ ଭାବ' })} {formatNumber(induLagna.houseFromMoon)}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <div className="px-3 py-1.5 rounded-xl bg-cosmic-950/85 border border-slate-800 text-slate-300">
                <span className="text-slate-400">{pick({ en: 'Lagna 9th', hi: 'लग्न नवमेश', or: 'ଲଗ୍ନ ନବମେଶ' })} ({tGraha(induLagna.lagna9thLord)}): </span>
                <strong className="text-amber-400 font-mono">{formatNumber(induLagna.lagnaRays)}</strong>
              </div>
              <div className="px-3 py-1.5 rounded-xl bg-cosmic-950/85 border border-slate-800 text-slate-300">
                <span className="text-slate-400">{pick({ en: 'Moon 9th', hi: 'चंद्र नवमेश', or: 'ଚନ୍ଦ୍ର ନବମେଶ' })} ({tGraha(induLagna.moon9thLord)}): </span>
                <strong className="text-amber-400 font-mono">{formatNumber(induLagna.moonRays)}</strong>
              </div>
              <div className="px-3 py-1.5 rounded-xl bg-amber-500/20 border border-amber-500/40 text-amber-300 font-bold">
                {pick({ en: 'Total Kala', hi: 'कुल कला', or: 'ମୋଟ କଳା' })}: {formatNumber(induLagna.totalRays)}
              </div>
            </div>
          </div>

          <p className="text-xs sm:text-sm text-slate-200 leading-relaxed bg-cosmic-950/70 p-3.5 rounded-xl border border-slate-800/80">
            {induLagna.wealthPrediction[language]}
          </p>

          <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-slate-400">
            <span>
              {pick({ en: 'Lord', hi: 'स्वामी', or: 'ଅଧିପତି' })}: <strong className="text-cosmic-gold">{tGraha(induLagna.signLord)}</strong>
            </span>
            <span>•</span>
            <span>
              {pick({ en: 'Occupants', hi: 'स्थित ग्रह', or: 'ସ୍ଥିତ ଗ୍ରହ' })}:{' '}
              {induLagna.occupants.length > 0 ? (
                induLagna.occupants.map(p => (
                  <span key={p} className="inline-block px-2 py-0.5 ml-1 rounded bg-cosmic-900 border border-slate-700 text-amber-300 font-bold">
                    {tGraha(p)}
                  </span>
                ))
              ) : (
                <span className="text-slate-400 italic">
                  {pick({ en: 'Unoccupied (evaluated by aspects & lord)', hi: 'रिक्त (दृष्टि व स्वामी द्वारा धन निर्णय)', or: 'କୌଣସି ଗ୍ରହ ନାହାନ୍ତି (ଶୁଭ ଦୃଷ୍ଟି ଦ୍ୱାରା ଧନ ନିର୍ଣ୍ଣୟ)' })}
                </span>
              )}
            </span>
            {induLagna.aspectingPlanets.length > 0 && (
              <>
                <span>•</span>
                <span>
                  {pick({ en: 'Aspecting', hi: 'दृष्टिदाता ग्रह', or: 'ଦୃଷ୍ଟିଦାତା ଗ୍ରହ' })}:{' '}
                  {induLagna.aspectingPlanets.map(p => (
                    <span key={p} className="inline-block px-2 py-0.5 ml-1 rounded bg-cosmic-900 border border-emerald-500/40 text-emerald-300 font-bold">
                      {tGraha(p)}
                    </span>
                  ))}
                </span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* 2. Core Parashari Special Lagnas */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {coreLagnas.map(({ item, icon: Icon, color, border, bg }) => (
          <div
            key={item.id}
            className={`bg-cosmic-900/85 border rounded-2xl p-4 shadow-xl flex flex-col justify-between transition-colors ${border}`}
          >
            <div>
              <div className="flex items-start justify-between gap-2 mb-2.5">
                <div className="flex items-center gap-2">
                  <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${bg} ${color}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-100 leading-tight">{item.name[language]}</h4>
                    <span className="text-[10px] text-slate-400 font-mono">
                      {item.shortName} • {pick({ en: 'House', hi: 'भाव', or: 'ଭାବ' })} {formatNumber(item.house)}
                    </span>
                  </div>
                </div>

                <span className={`text-xs font-mono font-bold px-2 py-0.5 rounded shrink-0 ${bg} ${color}`}>
                  {formatSignDMS(item.degreeInSign, false, formatNumber)}
                </span>
              </div>

              <div className="p-2.5 rounded-xl bg-cosmic-950/75 border border-slate-800/80 space-y-1 mb-2.5 text-xs">
                <div className="flex justify-between items-center text-slate-300">
                  <span className="text-slate-400">{pick({ en: 'Sign', hi: 'राशि', or: 'ରାଶି' })}:</span>
                  <span className="font-bold text-cosmic-gold">{tRashi(item.sign)}</span>
                </div>
                <div className="flex justify-between items-center text-slate-300">
                  <span className="text-slate-400">{pick({ en: 'Lord', hi: 'स्वामी', or: 'ଅଧିପତି' })}:</span>
                  <span className="font-semibold text-slate-200">{tGraha(item.signLord)}</span>
                </div>
              </div>

              <p className="text-[11px] text-slate-300 leading-relaxed">{item.significance[language]}</p>
            </div>

            <div className="mt-3 pt-2.5 border-t border-slate-800/80 text-[11px] text-amber-200/90 italic">
              {item.prediction[language]}
            </div>
          </div>
        ))}
      </div>

      {/* 3. Five Invisible Combustion Upagrahas */}
      <div className="bg-cosmic-900/85 border border-cosmic-gold/30 rounded-3xl p-4 sm:p-6 shadow-2xl">
        <h3 className="text-base font-bold text-slate-100 mb-2 flex items-center gap-2 font-serif">
          <Flame className="w-4 h-4 text-orange-400" />
          <span>{pick({
            en: '5 Aprakasha (Invisible) Parashari Upagrahas',
            hi: '५ अप्रकाश (अदृश्य) पाराशरी उपग्रह',
            or: '୫ଟି ଅପ୍ରକାଶିତ ପାରାଶରୀ ଉପଗ୍ରହ'
          })}</span>
        </h3>
        <p className="text-xs text-slate-400 mb-4 leading-relaxed">
          {pick({
            en: 'Five subtle solar mathematical shadow points from Brihat Parashara Hora Shastra indicating hidden drives, karmic shifts, and intuitive depth.',
            hi: 'बृहत्पाराशर होराशास्त्र के अनुसार सूर्य गति से उत्पन्न ५ सूक्ष्म छाया बिंदु — जो अंतर्प्रेरणा व आकस्मिक परिवर्तनों के सूचक हैं।',
            or: 'ମହର୍ଷି ପରାଶରଙ୍କ ଅନୁଯାୟୀ ସୂର୍ଯ୍ୟଙ୍କ ଗତିରୁ ଉଦ୍ଭବ ୫ଟି ସୂକ୍ଷ୍ମ ଛାୟା ବିନ୍ଦୁ — ଯାହା ଅନ୍ତଃସ୍ଥ ପ୍ରେରଣା, ଗୂଢ଼ ରହସ୍ୟ ଓ ଆକସ୍ମିକ ପରିବର୍ତ୍ତନର ସୂଚକ।'
          })}
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {upagrahas.map((u, i) => (
            <div key={i} className="p-3.5 bg-cosmic-950/85 border border-slate-800 rounded-2xl flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-bold text-slate-200">{u.name[language]}</span>
                  <span className="text-[10px] text-amber-400 font-mono">H{formatNumber(u.house)}</span>
                </div>
                <div className="text-[11px] text-cosmic-gold font-semibold mb-2">
                  {tRashi(u.sign)} ({formatSignDMS(u.degreeInSign, false, formatNumber)})
                </div>
              </div>
              <p className="text-[11px] text-slate-300 leading-snug">{u.effect[language]}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
