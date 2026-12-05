import React, { useMemo } from 'react';
import { useI18n } from '../../localization/i18n';
import { BirthChartData, DailyPersonalGuideData } from '../../types/jataka';
import { formatHouseOrdinal } from '../../core/jataka/jataka_localization';
import { buildDailyDestinyBriefing, getCivilDateInTimezone, getLocalDateStr } from '../../core/jataka/daily_horoscope_service';
import { Sparkles, Moon, Star, Award, Shirt, Clock, ShieldAlert, CheckCircle2, XCircle, Briefcase, Wallet, TrendingUp, Heart } from 'lucide-react';

interface Props {
  dailyGuide: DailyPersonalGuideData;
  chartData?: BirthChartData;
  showDailyBriefing?: boolean;
}

export const PersonalDailyAuspiciousView: React.FC<Props> = ({ dailyGuide, chartData, showDailyBriefing = true }) => {
  const { language, tRashi, formatNumber } = useI18n();
  const langKey = (language === 'or' || language === 'hi' ? language : 'en') as 'or' | 'hi' | 'en';
  const pick = <T,>(obj: { en: T; hi: T; or: T }): T => obj[langKey] || obj.or;
  const transitNak = dailyGuide.transitMoonNakshatraLocalized?.[langKey] || dailyGuide.transitMoonNakshatra;
  const todayCivilKey = getLocalDateStr(getCivilDateInTimezone(chartData?.timezone ?? 5.5));

  const briefing = useMemo(
    () => (chartData ? buildDailyDestinyBriefing(chartData) : null),
    [chartData?.planets.Chandra.signIndex, chartData?.planets.Chandra.nakshatraIndex, chartData?.dashas, chartData?.latitude, chartData?.longitude, chartData?.timezone, todayCivilKey]
  );

  return (
    <div className="bg-cosmic-900/85 border border-cosmic-gold/30 rounded-3xl p-4 sm:p-6 shadow-2xl space-y-6">
      {/* Header */}
      <div className="border-b border-slate-800 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-slate-100 flex items-center gap-2 font-serif">
            <Sparkles className="w-5 h-5 text-cosmic-gold" />
            <span>{pick({
              en: 'Personalized Daily Astro-Guide & Transit Timing',
              hi: 'दैनिक व्यक्तिगत गोचर एवं शुभाशुभ मार्गदर्शिका',
              or: 'ଆଜିର ବ୍ୟକ୍ତିଗତ ଶୁଭାଶୁଭ ଗାଇଡ୍ ଓ ଗୋଚର'
            })}</span>
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            {pick({
              en: 'Real-time personalized Gochara assessment calculated from your natal Moon degree.',
              hi: 'आपकी जन्म चंद्र राशि और अंश के आधार पर सटीक दैनिक गोचर मूल्यांकन।',
              or: 'ଆପଣଙ୍କ ଜନ୍ମ ଚନ୍ଦ୍ର ଅଂଶ ଆଧାରରେ ଗଣିତ ଆଜିର ସଠିକ୍ ଗୋଚର ଫଳାଫଳ।'
            })}
          </p>
        </div>

        {/* Live Moon Info Badge */}
        <div className="bg-cosmic-950/90 border border-cosmic-gold/40 px-3.5 py-1.5 rounded-2xl flex items-center gap-2.5 text-xs self-start sm:self-auto">
          <Moon className="w-4 h-4 text-amber-300" />
          <div>
            <span className="text-slate-400">{pick({ en: 'Transit Moon', hi: 'गोचर चंद्र', or: 'ଗୋଚର ଚନ୍ଦ୍ର' })}: </span>
            <span className="font-bold text-slate-100">{tRashi(dailyGuide.transitMoonSign)}</span>
            <span className="text-cosmic-gold ml-1.5 font-medium">({transitNak})</span>
          </div>
        </div>
      </div>

      {/* Grid: Tarabala & Chandrabala */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Tarabala Card */}
        <div className="bg-cosmic-950/80 border border-slate-800 rounded-2xl p-4 sm:p-5 flex flex-col justify-between space-y-3">
          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-xs uppercase font-bold text-indigo-400 flex items-center gap-1.5 tracking-wider">
                <Star className="w-4 h-4" />
                <span>{pick({ en: "Today's Tarabala", hi: 'आज का ताराबल', or: 'ଆଜିର ତାରାବଳ' })}</span>
              </span>
              <span
                className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${
                  dailyGuide.tarabala.isAuspicious
                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                    : 'bg-rose-500/15 text-rose-300 border-rose-500/40'
                }`}
              >
                {dailyGuide.tarabala.isAuspicious
                  ? pick({ en: '✓ Auspicious', hi: '✓ शुभ तारा', or: '✓ ଶୁଭ ତାରା' })
                  : pick({ en: '⚠ Caution', hi: '⚠ सावधानी', or: '⚠ ସତର୍କ' })}
              </span>
            </div>

            <div className="text-base font-bold text-slate-100 mb-1">
              {dailyGuide.tarabala.taraName[language]}
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              {dailyGuide.tarabala.guidance[language]}
            </p>
          </div>
        </div>

        {/* Chandrabala Card */}
        <div className="bg-cosmic-950/80 border border-slate-800 rounded-2xl p-4 sm:p-5 flex flex-col justify-between space-y-3">
          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-xs uppercase font-bold text-amber-400 flex items-center gap-1.5 tracking-wider">
                <Moon className="w-4 h-4" />
                <span>{pick({ en: "Today's Chandrabala", hi: 'आज का चंद्रबल', or: 'ଆଜିର ଚନ୍ଦ୍ରବଳ' })}</span>
              </span>
              <span
                className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${
                  dailyGuide.chandrabala.houseFromNatalMoon === 8
                    ? 'bg-rose-600/20 text-rose-300 border-rose-500'
                    : dailyGuide.chandrabala.isAuspicious
                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                    : 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                }`}
              >
                {dailyGuide.chandrabala.houseFromNatalMoon === 8
                  ? pick({ en: '⚡ Ashtama Chandra', hi: '⚡ अष्टम चंद्र', or: '⚡ ଅଷ୍ଟମ ଚନ୍ଦ୍ର' })
                  : dailyGuide.chandrabala.isAuspicious
                  ? pick({ en: '✓ Auspicious', hi: '✓ शुभ चंद्र', or: '✓ ଶୁଭ ଚନ୍ଦ୍ର' })
                  : pick({ en: '⚠ Moderate', hi: '⚠ मध्यम', or: '⚠ ମଧ୍ୟମ' })}
              </span>
            </div>

            <div className="text-base font-bold text-slate-100 mb-1">
              {pick({
                en: `${formatHouseOrdinal(dailyGuide.chandrabala.houseFromNatalMoon, 'en')} House from Natal Moon`,
                hi: `जन्म चंद्र से ${formatHouseOrdinal(dailyGuide.chandrabala.houseFromNatalMoon, 'hi')} भाव`,
                or: `ଜନ୍ମ ରାଶିରୁ ${formatHouseOrdinal(dailyGuide.chandrabala.houseFromNatalMoon, 'or')} ଭାବ`
              })}
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              {dailyGuide.chandrabala.guidance[language]}
            </p>
          </div>
        </div>
      </div>

      {/* Lucky Guidelines Card */}
      <div className="bg-gradient-to-r from-cosmic-950/90 via-slate-900 to-cosmic-950/90 border border-cosmic-gold/30 rounded-2xl p-4 sm:p-5 space-y-4">
        <h4 className="text-xs font-bold text-cosmic-gold uppercase tracking-wider flex items-center gap-2">
          <Award className="w-4 h-4 text-cosmic-gold" />
          <span>{pick({
            en: "Today's Personal Lucky Guidelines",
            hi: 'आज के व्यक्तिगत शुभ निर्देश',
            or: 'ଆଜିର ଶୁଭ ନିର୍ଦ୍ଦେଶିକା'
          })}</span>
        </h4>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="bg-slate-900/80 p-3 rounded-xl border border-slate-800">
            <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
              {pick({ en: 'Lucky Color', hi: 'शुभ रंग', or: 'ଶୁଭ ରଙ୍ଗ' })}
            </span>
            <span className="font-bold text-amber-300">{briefing ? briefing.wearColor[langKey] : dailyGuide.luckyGuidelines.color[language]}</span>
          </div>

          <div className="bg-slate-900/80 p-3 rounded-xl border border-slate-800">
            <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
              {pick({ en: 'Lucky Number', hi: 'शुभ अंक', or: 'ଶୁଭ ଅଙ୍କ' })}
            </span>
            <span className="font-bold text-emerald-300 text-sm">{formatNumber(briefing ? briefing.luckyNumber : dailyGuide.luckyGuidelines.number)}</span>
          </div>

          <div className="bg-slate-900/80 p-3 rounded-xl border border-slate-800">
            <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
              {pick({ en: 'Auspicious Direction', hi: 'शुभ दिशा', or: 'ଶୁଭ ଦିଗ' })}
            </span>
            <span className="font-bold text-cyan-300">{briefing ? briefing.luckyDirection[langKey] : dailyGuide.luckyGuidelines.direction[language]}</span>
          </div>

          <div className="bg-slate-900/80 p-3 rounded-xl border border-slate-800">
            <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
              {pick({ en: 'Daily Protection', hi: 'दैनिक इष्ट स्मरण', or: 'ଦୈନିକ ଇଷ୍ଟ ସ୍ମରଣ' })}
            </span>
            <span className="font-bold text-indigo-300">
              {pick({ en: 'Ishta Devata / Shiva-Vishnu Smarana', hi: 'इष्ट देव / शिव-विष्णु स्मरण', or: 'ଇଷ୍ଟ ଦେବତା / ହରି-ହର ସ୍ମରଣ' })}
            </span>
          </div>
        </div>

        {/* Daily Mantra */}
        <div className="bg-slate-950/80 border border-cosmic-gold/20 p-3 rounded-xl flex items-center justify-between gap-3 text-xs">
          <span className="text-[11px] text-slate-400 font-medium">
            {pick({ en: 'Daily Chanting Mantra:', hi: 'दैनिक जप मंत्र:', or: 'ଦୈନିକ ଜପ ମନ୍ତ୍ର:' })}
          </span>
          <span className="font-bold text-cosmic-gold font-serif">
            {dailyGuide.luckyGuidelines.mantraLocalized?.[language] || dailyGuide.luckyGuidelines.mantra}
          </span>
        </div>
      </div>

      {/* Rich Daily Actionable Rashifala (Wear, Best Time, Avoid Time, Do's/Don'ts, 4 Domains) */}
      {showDailyBriefing && briefing && (
        <div className="space-y-4 border-t border-slate-800 pt-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="rounded-2xl border border-amber-400/30 bg-slate-950/80 p-3.5">
              <div className="text-[10px] font-bold uppercase text-slate-400 flex items-center gap-1.5 mb-1">
                <Shirt className="w-3.5 h-3.5 text-amber-300" />
                {pick({ en: 'Wear Today', hi: 'आज क्या पहनें', or: 'ଆଜିର ଶୁଭ ବସ୍ତ୍ର ରଙ୍ଗ' })}
              </div>
              <div className="flex items-center gap-2 font-black text-amber-200 text-sm">
                <span className="w-3.5 h-3.5 rounded-full border border-white/40 shrink-0" style={{ backgroundColor: briefing.wearColor.hex }} />
                <span>{briefing.wearColor[langKey]}</span>
              </div>
            </div>

            <div className="rounded-2xl border border-emerald-400/30 bg-slate-950/80 p-3.5">
              <div className="text-[10px] font-bold uppercase text-slate-400 flex items-center gap-1.5 mb-1">
                <Clock className="w-3.5 h-3.5 text-emerald-400" />
                {pick({ en: 'Best Muhurta (Abhijit)', hi: 'श्रेष्ठ समय (अभिजित्)', or: 'ଶ୍ରେଷ୍ଠ ସମୟ (ଅଭିଜିତ୍)' })}
              </div>
              <div className="font-mono font-black text-emerald-300 text-sm">{formatNumber(briefing.bestTimeWindow)}</div>
            </div>

            <div className="rounded-2xl border border-rose-400/30 bg-slate-950/80 p-3.5">
              <div className="text-[10px] font-bold uppercase text-slate-400 flex items-center gap-1.5 mb-1">
                <ShieldAlert className="w-3.5 h-3.5 text-rose-400" />
                {pick({ en: 'Avoid Window (Rahu Kaal)', hi: 'वर्जित समय (राहुकाल)', or: 'ବର୍ଜନୀୟ ସମୟ (ରାହୁକାଳ)' })}
              </div>
              <div className="font-mono font-black text-rose-300 text-sm">{formatNumber(briefing.avoidTimeWindow)}</div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div className="rounded-2xl border border-emerald-500/35 bg-emerald-950/25 p-4 space-y-1">
              <div className="font-black text-emerald-300 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{pick({ en: 'What To Do Today', hi: 'आज क्या करें', or: 'ଆଜି କ’ଣ କରିବେ' })}</span>
              </div>
              <p className="text-slate-200 leading-relaxed">{formatNumber(briefing.whatToDo[langKey])}</p>
            </div>
            <div className="rounded-2xl border border-rose-500/35 bg-rose-950/25 p-4 space-y-1">
              <div className="font-black text-rose-300 flex items-center gap-1.5">
                <XCircle className="w-4 h-4 shrink-0" />
                <span>{pick({ en: 'What To Avoid Today', hi: 'आज क्या न करें', or: 'ଆଜି କ’ଣ କରିବେ ନାହିଁ' })}</span>
              </div>
              <p className="text-slate-200 leading-relaxed">{formatNumber(briefing.whatToAvoid[langKey])}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-[11px]">
            <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-3">
              <div className="font-bold text-sky-300 flex items-center gap-1 mb-1"><Briefcase className="w-3.5 h-3.5" /> {pick({ en: 'Career', hi: 'करियर', or: 'କର୍ମ' })}</div>
              <div className="text-slate-300">{briefing.career[langKey]}</div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-3">
              <div className="font-bold text-amber-300 flex items-center gap-1 mb-1"><Wallet className="w-3.5 h-3.5" /> {pick({ en: 'Wealth', hi: 'धन', or: 'ଧନ' })}</div>
              <div className="text-slate-300">{briefing.wealth[langKey]}</div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-3">
              <div className="font-bold text-emerald-300 flex items-center gap-1 mb-1"><TrendingUp className="w-3.5 h-3.5" /> {pick({ en: 'Health', hi: 'स्वास्थ्य', or: 'ସ୍ୱାସ୍ଥ୍ୟ' })}</div>
              <div className="text-slate-300">{briefing.health[langKey]}</div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-3">
              <div className="font-bold text-pink-300 flex items-center gap-1 mb-1"><Heart className="w-3.5 h-3.5" /> {pick({ en: 'Relations', hi: 'संबंध', or: 'ସମ୍ପର୍କ' })}</div>
              <div className="text-slate-300">{briefing.relation[langKey]}</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
