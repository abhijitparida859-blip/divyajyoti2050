import React, { useMemo } from 'react';
import { useI18n } from '../../localization/i18n';
import { BirthChartData, DailyPersonalGuideData } from '../../types/jataka';
import { formatHouseOrdinal } from '../../core/jataka/jataka_localization';
import { buildDailyDestinyBriefing, getCivilDateInTimezone, getLocalDateStr } from '../../core/jataka/daily_horoscope_service';
import { DAY_COUNT_NOTE } from '../../core/jataka/traditionWords';
import { Sparkles, Moon, Star, Award, Clock, ShieldAlert, CheckCircle2, XCircle } from 'lucide-react';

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
    <div className="bg-dj-surface-2/85 border border-dj-accent/30 rounded-3xl p-4 sm:p-6 shadow-2xl space-y-6">
      {/* Header */}
      <div className="border-b border-dj-line pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-dj-text flex items-center gap-2 font-serif">
            <Sparkles className="w-5 h-5 text-dj-accent" />
            <span>{pick({
              en: 'Your Tara and Moon today',
              hi: 'आज आपका तारा और चंद्र',
              or: 'ଆଜି ଆପଣଙ୍କ ତାରା ଓ ଚନ୍ଦ୍ର'
            })}</span>
          </h3>
          <p className="text-xs text-dj-muted mt-1">
            {pick({
              en: 'Counted from your birth star and birth Moon to where the Moon stands now.',
              hi: 'आपके जन्म नक्षत्र और जन्म राशि से, चंद्र अभी जहाँ हैं वहाँ तक गिनकर।',
              or: 'ଆପଣଙ୍କ ଜନ୍ମ ନକ୍ଷତ୍ର ଓ ଜନ୍ମ ରାଶିରୁ, ଚନ୍ଦ୍ର ବର୍ତ୍ତମାନ ଯେଉଁଠି ଅଛନ୍ତି ସେଠା ପର୍ଯ୍ୟନ୍ତ ଗଣି।'
            })}
          </p>
        </div>

        {/* Live Moon Info Badge */}
        <div className="bg-dj-surface/90 border border-dj-accent/40 px-3.5 py-1.5 rounded-2xl flex items-center gap-2.5 text-xs self-start sm:self-auto">
          <Moon className="w-4 h-4 text-dj-accent" />
          <div>
            <span className="text-dj-muted">{pick({ en: 'Moon now', hi: 'अभी चंद्र', or: 'ଏବେ ଚନ୍ଦ୍ର' })}: </span>
            <span className="font-bold text-dj-text">{tRashi(dailyGuide.transitMoonSign)}</span>
            <span className="text-dj-accent ml-1.5 font-medium">({transitNak})</span>
          </div>
        </div>
      </div>

      {/* Grid: Tarabala & Chandrabala */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Tarabala Card */}
        <div className="bg-dj-surface/80 border border-dj-line rounded-2xl p-4 sm:p-5 flex flex-col justify-between space-y-3">
          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-xs uppercase font-bold text-dj-info flex items-center gap-1.5 tracking-wider">
                <Star className="w-4 h-4" />
                <span>{pick({ en: 'Tarabala now', hi: 'अभी का ताराबल', or: 'ଏବେର ତାରାବଳ' })}</span>
              </span>
              <span
                className={`text-[0.6875rem] font-bold px-2.5 py-0.5 rounded-full border ${
                  dailyGuide.tarabala.isAuspicious
                    ? 'bg-dj-good/15 text-dj-good border-dj-good/40'
                    : 'bg-dj-bad/15 text-dj-bad border-dj-bad/40'
                }`}
              >
                {dailyGuide.tarabala.isAuspicious
                  ? pick({ en: '✓ Auspicious', hi: '✓ शुभ तारा', or: '✓ ଶୁଭ ତାରା' })
                  : pick({ en: 'Not good', hi: 'शुभ नहीं', or: 'ଶୁଭ ନୁହେଁ' })}
              </span>
            </div>

            <div className="text-base font-bold text-dj-text mb-1">
              {dailyGuide.tarabala.taraName[language]}
            </div>
            <p className="text-xs text-dj-muted leading-relaxed">
              {formatNumber(dailyGuide.tarabala.guidance[language])}
            </p>
          </div>
        </div>

        {/* Chandrabala Card */}
        <div className="bg-dj-surface/80 border border-dj-line rounded-2xl p-4 sm:p-5 flex flex-col justify-between space-y-3">
          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-xs uppercase font-bold text-dj-accent flex items-center gap-1.5 tracking-wider">
                <Moon className="w-4 h-4" />
                <span>{pick({ en: 'Chandrabala now', hi: 'अभी का चंद्रबल', or: 'ଏବେର ଚନ୍ଦ୍ରବଳ' })}</span>
              </span>
              <span
                className={`text-[0.6875rem] font-bold px-2.5 py-0.5 rounded-full border ${
                  dailyGuide.chandrabala.houseFromNatalMoon === 8
                    ? 'bg-dj-bad/20 text-dj-bad border-dj-bad'
                    : dailyGuide.chandrabala.isAuspicious
                    ? 'bg-dj-good/15 text-dj-good border-dj-good/40'
                    : 'bg-dj-accent/15 text-dj-accent border-dj-accent/40'
                }`}
              >
                {dailyGuide.chandrabala.houseFromNatalMoon === 8
                  ? pick({ en: 'Ashtama Chandra', hi: 'अष्टम चंद्र', or: 'ଅଷ୍ଟମ ଚନ୍ଦ୍ର' })
                  : dailyGuide.chandrabala.isAuspicious
                  ? pick({ en: '✓ Auspicious', hi: '✓ शुभ चंद्र', or: '✓ ଶୁଭ ଚନ୍ଦ୍ର' })
                  : pick({ en: 'Moderate', hi: 'मध्यम', or: 'ମଧ୍ୟମ' })}
              </span>
            </div>

            <div className="text-base font-bold text-dj-text mb-1">
              {pick({
                en: `${formatHouseOrdinal(dailyGuide.chandrabala.houseFromNatalMoon, 'en')} from the birth Moon`,
                hi: formatNumber(`जन्म राशि से ${formatHouseOrdinal(dailyGuide.chandrabala.houseFromNatalMoon, 'hi')}`),
                or: `ଜନ୍ମ ରାଶିରୁ ${formatHouseOrdinal(dailyGuide.chandrabala.houseFromNatalMoon, 'or')}`
              })}
            </div>
            <p className="text-xs text-dj-muted leading-relaxed">
              {formatNumber(dailyGuide.chandrabala.guidance[language])}
            </p>
          </div>
        </div>
      </div>

      {/* Lucky Guidelines Card */}
      <div className="bg-gradient-to-r from-dj-surface/90 via-dj-surface-2 to-dj-surface/90 border border-dj-accent/30 rounded-2xl p-4 sm:p-5 space-y-4">
        <h4 className="text-xs font-bold text-dj-accent uppercase tracking-wider flex items-center gap-2">
          <Award className="w-4 h-4 text-dj-accent" />
          <span>{pick({
            en: "What custom gives to the lord of today's weekday",
            hi: 'आज के वार के स्वामी से जुड़ी रीति',
            or: 'ଆଜିର ବାରର ସ୍ୱାମୀଙ୍କ ସହ ଜଡ଼ିତ ରୀତି'
          })}</span>
        </h4>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="bg-dj-surface-2/80 p-3 rounded-xl border border-dj-line">
            <span className="text-[0.6875rem] uppercase font-bold text-dj-muted block mb-1">
              {pick({ en: 'Colour', hi: 'रंग', or: 'ରଙ୍ଗ' })}
            </span>
            <span className="font-bold text-dj-accent">{briefing ? briefing.wearColor[langKey] : dailyGuide.luckyGuidelines.color[language]}</span>
          </div>

          <div className="bg-dj-surface-2/80 p-3 rounded-xl border border-dj-line">
            <span className="text-[0.6875rem] uppercase font-bold text-dj-muted block mb-1">
              {pick({ en: 'Number', hi: 'अंक', or: 'ଅଙ୍କ' })}
            </span>
            <span className="font-bold text-dj-good text-sm">{formatNumber(briefing ? briefing.luckyNumber : dailyGuide.luckyGuidelines.number)}</span>
          </div>

          <div className="bg-dj-surface-2/80 p-3 rounded-xl border border-dj-line">
            <span className="text-[0.6875rem] uppercase font-bold text-dj-muted block mb-1">
              {pick({ en: 'Direction', hi: 'दिशा', or: 'ଦିଗ' })}
            </span>
            <span className="font-bold text-dj-info">{briefing ? briefing.luckyDirection[langKey] : dailyGuide.luckyGuidelines.direction[language]}</span>
          </div>

          <div className="bg-dj-surface-2/80 p-3 rounded-xl border border-dj-line">
            <span className="text-[0.6875rem] uppercase font-bold text-dj-muted block mb-1">
              {pick({ en: 'Worship', hi: 'स्मरण', or: 'ସ୍ମରଣ' })}
            </span>
            <span className="font-bold text-dj-info">
              {pick({ en: 'Ishta Devata / Shiva-Vishnu Smarana', hi: 'इष्ट देव / शिव-विष्णु स्मरण', or: 'ଇଷ୍ଟ ଦେବତା / ହରି-ହର ସ୍ମରଣ' })}
            </span>
          </div>
        </div>

        <p data-testid="weekday-lord-source" className="text-xs leading-snug text-dj-muted">
          {pick({
            en: 'Colour and direction: Brihat Jataka. The number is of today’s custom, no old book was found for it.',
            hi: 'रंग और दिशा: बृहज्जातक। अंक आज के चलन से है, इसका पुराना ग्रंथ नहीं मिला।',
            or: 'ରଙ୍ଗ ଓ ଦିଗ: ବୃହଜ୍ଜାତକ। ଅଙ୍କ ଆଜିର ଚଳଣି, ଏହାର ପୁରୁଣା ଗ୍ରନ୍ଥ ମିଳି ନାହିଁ।',
          })}
        </p>

        {/* Daily Mantra */}
        <div className="bg-dj-surface/80 border border-dj-accent/20 p-3 rounded-xl flex items-center justify-between gap-3 text-xs">
          <span className="text-[0.6875rem] text-dj-muted font-medium">
            {pick({ en: 'Daily Chanting Mantra:', hi: 'दैनिक जप मंत्र:', or: 'ଦୈନିକ ଜପ ମନ୍ତ୍ର:' })}
          </span>
          <span className="font-bold text-dj-accent font-serif">
            {dailyGuide.luckyGuidelines.mantraLocalized?.[language] || dailyGuide.luckyGuidelines.mantra}
          </span>
        </div>
      </div>

      {/* Rich Daily Actionable Rashifala (Wear, Best Time, Avoid Time, Do's/Don'ts, 4 Domains) */}
      {showDailyBriefing && briefing && (
        <div className="space-y-4 border-t border-dj-line pt-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="rounded-2xl border border-dj-good/30 bg-dj-surface/80 p-3.5">
              <div className="text-[0.6875rem] font-bold uppercase text-dj-muted flex items-center gap-1.5 mb-1">
                <Clock className="w-3.5 h-3.5 text-dj-good" />
                {pick({ en: 'Abhijit (middle of the day)', hi: 'अभिजित् (दिन का मध्य)', or: 'ଅଭିଜିତ୍ (ଦିନର ମଧ୍ୟ)' })}
              </div>
              <div className="font-mono font-black text-dj-good text-sm">{formatNumber(briefing.bestTimeWindow)}</div>
              {briefing.weekday === 3 && (
                <div className="mt-0.5 text-[0.6875rem] text-dj-muted">{pick({ en: 'Not taken on a Wednesday', hi: 'बुधवार को नहीं लेते', or: 'ବୁଧବାର ନିଅନ୍ତି ନାହିଁ' })}</div>
              )}
            </div>

            <div className="rounded-2xl border border-dj-bad/30 bg-dj-surface/80 p-3.5">
              <div className="text-[0.6875rem] font-bold uppercase text-dj-muted flex items-center gap-1.5 mb-1">
                <ShieldAlert className="w-3.5 h-3.5 text-dj-bad" />
                {pick({ en: 'Avoid Window (Rahu Kaal)', hi: 'वर्जित समय (राहुकाल)', or: 'ବର୍ଜନୀୟ ସମୟ (ରାହୁକାଳ)' })}
              </div>
              <div className="font-mono font-black text-dj-bad text-sm">{formatNumber(briefing.avoidTimeWindow)}</div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div className="rounded-2xl border border-dj-good/35 bg-dj-good/10 p-4 space-y-1">
              <div className="font-black text-dj-good flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{pick({ en: 'Taken as good today', hi: 'आज क्या शुभ माना जाता है', or: 'ଆଜି କ’ଣ ଶୁଭ ମାନନ୍ତି' })}</span>
              </div>
              <p className="text-dj-text leading-relaxed">{formatNumber(briefing.whatToDo[langKey])}</p>
            </div>
            <div className="rounded-2xl border border-dj-bad/35 bg-dj-bad/10 p-4 space-y-1">
              <div className="font-black text-dj-bad flex items-center gap-1.5">
                <XCircle className="w-4 h-4 shrink-0" />
                <span>{pick({ en: 'Put off today', hi: 'आज क्या टालते हैं', or: 'ଆଜି କ’ଣ ଟାଳନ୍ତି' })}</span>
              </div>
              <p className="text-dj-text leading-relaxed">{formatNumber(briefing.whatToAvoid[langKey])}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            {([
              ['dasha', pick({ en: 'Dasha', hi: 'दशा', or: 'ଦଶା' }), briefing.dashaFact],
              ['tara', pick({ en: 'Tara', hi: 'तारा', or: 'ତାରା' }), briefing.taraFact],
              ['moon', pick({ en: 'Moon', hi: 'चंद्र बल', or: 'ଚନ୍ଦ୍ର ବଳ' }), briefing.moonFact],
              ['tithi', pick({ en: 'Tithi', hi: 'तिथि', or: 'ତିଥି' }), briefing.tithiFact],
            ] as const).map(([id, label, fact]) => (
              <div key={id} data-testid={`day-fact-${id}`} className="rounded-xl border border-dj-line bg-dj-surface/75 p-3">
                <div className="font-bold text-dj-accent mb-1">{label}</div>
                <div className="text-dj-muted leading-relaxed">{formatNumber(fact[langKey])}</div>
              </div>
            ))}
          </div>
          <p className="text-[0.75rem] leading-snug text-dj-muted">{formatNumber(DAY_COUNT_NOTE[langKey])}</p>
        </div>
      )}
    </div>
  );
};
