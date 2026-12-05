// ============================================================================
//  DAILY 12-RASHI PERSONAL PULSE STRIP ("आज मेरा दिन कैसा है?")
//  • Interactive 12-Rashi selector persisted in localStorage
//  • Uses live Sidereal Moon Rashi to compute real Vedic Chandrabala (1..12)
//  • Bridges directly into Kundali (#jataka), 3D Palm Scan (#palm) & 108 Mala (#mala)
// ============================================================================
import React, { useMemo, useState } from 'react';
import { ArrowRight, Compass, Hand, Sparkles, Star } from 'lucide-react';
import { useI18n } from '../../localization/i18n';
import type { NavTab } from '../layout/NavigationBar';
import {
  TWELVE_RASHIS,
  DailyRashiAstroContext,
  computeDailyRashiReading,
  loadSavedUserRashiIndex,
  saveUserRashiIndex,
} from '../../core/panjika/dailyRashiEngine';

interface Props {
  chandraRashiIndex: number;
  tithiNumber: number;
  abhijitWindowLabel: string;
  bestWindowName?: string;
  selectedDate?: string;
  formattedDateLabel?: string;
  isViewingToday?: boolean;
  astroContext?: DailyRashiAstroContext;
  ghataChecker?: (rashiIndex: number) => { isGhataVara: boolean; isGhataTithi: boolean };
  onNavigate: (tab: NavTab) => void;
}

export const DailyRashiPulseStrip: React.FC<Props> = ({
  chandraRashiIndex,
  tithiNumber,
  abhijitWindowLabel,
  bestWindowName,
  selectedDate,
  formattedDateLabel,
  isViewingToday = true,
  astroContext,
  ghataChecker,
  onNavigate,
}) => {
  const { language, formatNumber } = useI18n();
  const L = (orText: string, hiText: string, enText: string) =>
    language === 'or' ? orText : language === 'hi' ? hiText : enText;

  const [selectedRashiIdx, setSelectedRashiIdx] = useState<number>(() => loadSavedUserRashiIndex());

  const handleSelectRashi = (idx: number) => {
    setSelectedRashiIdx(idx);
    saveUserRashiIndex(idx);
  };

  const reading = useMemo(() => {
    const ghata = ghataChecker ? ghataChecker(selectedRashiIdx) : undefined;
    const mergedCtx: DailyRashiAstroContext | undefined =
      astroContext || ghata || !isViewingToday
        ? {
            ...astroContext,
            isViewingToday,
            ...(ghata ? { isGhataVara: ghata.isGhataVara, isGhataTithi: ghata.isGhataTithi } : {}),
          }
        : undefined;
    return computeDailyRashiReading(selectedRashiIdx, chandraRashiIndex, tithiNumber, mergedCtx);
  }, [selectedRashiIdx, chandraRashiIndex, tithiNumber, astroContext, ghataChecker, isViewingToday]);

  const toneStyle =
    reading.tone === 'shubha'
      ? {
          ring: 'border-emerald-400/55 bg-emerald-500/15 text-emerald-200',
          bar: 'from-emerald-400 via-teal-300 to-amber-300',
          badge: 'border-emerald-400/45 bg-emerald-500/20 text-emerald-200',
        }
      : reading.tone === 'madhyama'
        ? {
            ring: 'border-amber-400/55 bg-amber-500/15 text-amber-200',
            bar: 'from-amber-400 via-yellow-300 to-cyan-300',
            badge: 'border-amber-400/45 bg-amber-500/20 text-amber-200',
          }
        : {
            ring: 'border-rose-400/55 bg-rose-500/15 text-rose-200',
            bar: 'from-rose-400 via-amber-400 to-indigo-300',
            badge: 'border-rose-400/45 bg-rose-500/20 text-rose-200',
          };

  return (
    <section
      data-testid="panjika-daily-rashi-pulse"
      className="relative overflow-hidden rounded-3xl border border-amber-400/35 p-3.5 sm:p-5 shadow-[0_20px_60px_-20px_rgba(245,158,11,0.28)]"
      style={{
        background:
          'radial-gradient(ellipse 60% 55% at 88% 12%, rgba(168,85,247,0.16), transparent 65%), radial-gradient(ellipse 55% 55% at 10% 90%, rgba(251,191,36,0.13), transparent 65%), linear-gradient(145deg, #090f26 0%, #0d122d 55%, #070b1c 100%)',
      }}
    >
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-amber-400/20">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-xl border border-amber-300/40 bg-amber-500/15">
            <Star className="h-4 w-4 sm:h-4.5 sm:w-4.5 text-amber-300" />
          </div>
          <div>
            <h3 className="font-serif text-[0.9375rem] sm:text-lg font-black text-amber-100 leading-snug">
              {isViewingToday
                ? L(
                    'ଆଜି ମୋର ଦିନ କିପରି ରହିବ? (୧୨ ରାଶି ଦୈନିକ ଚନ୍ଦ୍ରବଳ)',
                    'आज मेरा दिन कैसा रहेगा? (१२ राशि दैनिक चंद्रबल)',
                    'How Is My Day Today? (12-Rashi Live Chandrabala)'
                  )
                : L(
                    `ଚୟନିତ ତାରିଖ (${formattedDateLabel || formatNumber(selectedDate || '')}) ର ରାଶି ଚନ୍ଦ୍ରବଳ`,
                    `चयनित तिथि (${formattedDateLabel || formatNumber(selectedDate || '')}) का राशि चंद्रबल`,
                    `12-Rashi Chandrabala for ${formattedDateLabel || selectedDate || 'Selected Date'}`
                  )}
            </h3>
            <p className="text-[0.6875rem] sm:text-[0.6875rem] text-slate-300">
              {L(
                'ନିଜ ଜନ୍ମ ରାଶି ବାଛନ୍ତୁ — ପ୍ରକୃତ ଗୋଚର ଚନ୍ଦ୍ରରୁ ଶୁଭ ଅଙ୍କ, ରଙ୍ଗ ଓ ପ୍ରତିକାର ଜାଣନ୍ତୁ',
                'अपनी राशि चुनें — वास्तविक चंद्र गोचर से शुभ अंक, रंग और उपाय जानें',
                'Tap your Moon sign for sidereal Chandrabala score, lucky color & action advice'
              )}
            </p>
          </div>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/35 bg-cyan-500/10 px-2.5 py-0.5 text-[0.6875rem] sm:text-[0.6875rem] font-bold text-cyan-200">
          <span>🌙</span>
          <span>
            {isViewingToday
              ? L(
                  `ଆଜିର ଚନ୍ଦ୍ର: ${reading.transitMoonRashi.name.or}`,
                  `आज चंद्रमा: ${reading.transitMoonRashi.name.hi}`,
                  `Today's Moon: ${reading.transitMoonRashi.name.en.split(' ')[0]}`
                )
              : L(
                  `ଚନ୍ଦ୍ର ରାଶି: ${reading.transitMoonRashi.name.or}`,
                  `चंद्र राशि: ${reading.transitMoonRashi.name.hi}`,
                  `Moon Sign: ${reading.transitMoonRashi.name.en.split(' ')[0]}`
                )}
          </span>
        </span>
      </div>

      {/* 12 Rashi Quick Selector Grid (4x3 compact on phones -> 6x2 on desktop) */}
      <div
        role="radiogroup"
        aria-label={L('ରାଶି ବାଛନ୍ତୁ', 'राशि चुनें', 'Select Rashi')}
        className="mt-2.5 grid grid-cols-4 sm:grid-cols-6 gap-1.5 sm:gap-2"
      >
        {TWELVE_RASHIS.map((r) => {
          const active = r.index === selectedRashiIdx;
          const shortName = language === 'en' ? r.key : r.name[language];
          return (
            <button
              key={r.key}
              type="button"
              role="radio"
              aria-checked={active}
              data-testid={`rashi-btn-${r.key.toLowerCase()}`}
              onClick={() => handleSelectRashi(r.index)}
              className={`flex min-h-[2.75rem] items-center justify-center gap-1 rounded-xl border px-1.5 py-1.5 sm:px-2 sm:py-2 text-[0.6875rem] sm:text-xs font-bold transition-all cursor-pointer active:scale-[0.97] ${
                active
                  ? 'border-amber-300 bg-gradient-to-r from-amber-500/30 to-orange-500/20 text-amber-100 shadow-[0_0_16px_rgba(251,191,36,0.3)]'
                  : 'border-white/10 bg-[#070d20]/85 text-slate-300 hover:border-amber-300/40 hover:text-amber-100'
              }`}
            >
              <span className="text-xs sm:text-sm leading-none shrink-0">{r.symbol}</span>
              <span className="truncate">{shortName}</span>
            </button>
          );
        })}
      </div>

      {/* Personalized Live Verdict Card */}
      <div className="mt-3 rounded-2xl border border-white/12 bg-[#060b1c]/90 p-3 sm:p-4 space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-base sm:text-lg font-serif font-black text-white">
                {reading.rashi.symbol} {reading.rashi.name[language]}
              </span>
              <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[0.6875rem] font-black ${toneStyle.badge}`}>
                {reading.statusBadge[language]}
              </span>
              <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-[0.6875rem] font-bold text-slate-300">
                {(() => {
                  const h = Math.max(1, Math.min(12, reading.transitHouse));
                  const orOrd = ['୧ମ', '୨ୟ', '୩ୟ', '୪ର୍ଥ', '୫ମ', '୬ଷ୍ଠ', '୭ମ', '୮ମ', '୯ମ', '୧୦ମ', '୧୧ଶ', '୧୨ଶ'][h - 1];
                  const hiOrd = ['१ले', '२रे', '३रे', '४थे', '५वें', '६ठे', '७वें', '८वें', '९वें', '१०वें', '११वें', '१२वें'][h - 1];
                  return L(
                    `${orOrd} ଭାବରେ ଚନ୍ଦ୍ର`,
                    `${hiOrd} भाव में चंद्र`,
                    `Moon in House ${reading.transitHouse}`
                  );
                })()}
              </span>
            </div>
            <h4 className="text-sm sm:text-[0.9375rem] font-bold text-amber-200 leading-snug">
              {reading.headline[language]}
            </h4>
            <p className="text-xs text-slate-300 leading-relaxed">{reading.guidance[language]}</p>
          </div>

          {/* Live Chandrabala Luck Score Badge */}
          <div className={`shrink-0 flex md:flex-col items-center justify-between md:justify-center gap-2 rounded-2xl border px-4 py-2.5 min-w-[118px] ${toneStyle.ring}`}>
            <span className="text-[0.6875rem] font-black uppercase tracking-wider opacity-90">
              {isViewingToday
                ? L('ଆଜିର ଶୁଭ ବଳ', 'आज का शुभ बल', 'Today Score')
                : L('ଚନ୍ଦ୍ର ଶୁଭ ବଳ', 'चंद्र शुभ बल', 'Lunar Score')}
            </span>
            <span className="font-mono text-2xl font-black leading-none">
              {formatNumber(reading.score)}%
            </span>
            <div className="w-20 h-1.5 rounded-full bg-black/40 overflow-hidden">
              <div
                className={`h-full rounded-full bg-gradient-to-r ${toneStyle.bar}`}
                style={{ width: `${reading.score}%` }}
              />
            </div>
          </div>
        </div>

        {/* 3 Micro-Insights: Lucky Color + Lucky Number + Best Window + Remedy */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-[0.6875rem]">
          <div className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 flex items-center gap-2">
            <span
              className="h-3.5 w-3.5 rounded-full border border-white/40 shrink-0"
              style={{ backgroundColor: reading.rashi.colorHex }}
            />
            <div className="min-w-0">
              <div className="text-[0.59375rem] uppercase font-bold text-slate-400">
                {L('ଶୁଭ ରଙ୍ଗ ଓ ଅଙ୍କ', 'शुभ रंग व अंक', 'Lucky Color & Number')}
              </div>
              <div className="font-bold text-slate-100 truncate">
                {reading.rashi.luckyColor[language]} • {formatNumber(reading.luckyNumber)}
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2">
            <div className="text-[0.59375rem] uppercase font-bold text-emerald-300/85">
              {bestWindowName ||
                (isViewingToday
                  ? L('ଆଜିର ଶ୍ରେଷ୍ଠ ସମୟ', 'आज का श्रेष्ठ समय', 'Best Action Window')
                  : L('ଶ୍ରେଷ୍ଠ ଶୁଭ ସମୟ', 'श्रेष्ठ शुभ समय', 'Best Action Window'))}
            </div>
            <div className="font-bold text-slate-100 truncate">✨ {abhijitWindowLabel}</div>
          </div>

          <div className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2">
            <div className="text-[0.59375rem] uppercase font-bold text-amber-300/85">
              {isViewingToday
                ? L('ଆଜିର ସହଜ ଉପାୟ', 'आज का सरल उपाय', "Today's Vedic Remedy")
                : L('ସହଜ ବୈଦିକ ଉପାୟ', 'सरल वैदिक उपाय', 'Vedic Remedy')}
            </div>
            <div className="font-semibold text-slate-200 line-clamp-2 leading-snug">
              {reading.remedy[language]}
            </div>
          </div>
        </div>

        {/* Direct Curiosity & Conversion Bridges to Kundali, Palm Scan & 108 Mala */}
        <div className="pt-2.5 border-t border-white/10 flex flex-wrap items-center gap-2">
          <button
            type="button"
            data-testid="rashi-cta-jataka"
            onClick={() => onNavigate('jataka')}
            className="inline-flex min-h-[2.75rem] items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 px-3.5 py-2 text-xs font-black text-slate-950 shadow-md hover:brightness-105 transition-all cursor-pointer active:scale-[0.98]"
          >
            <Compass className="h-3.5 w-3.5" />
            <span>
              {L(
                'ମୋର ସମ୍ପୂର୍ଣ୍ଣ ଜନ୍ମ କୁଣ୍ଡଳୀ ଓ ଦଶା ଦେଖନ୍ତୁ',
                'अपनी पूरी जन्म कुंडली व महादशा देखें',
                'Open Full Birth Chart & Dasha'
              )}
            </span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            data-testid="rashi-cta-palm"
            onClick={() => onNavigate('palm')}
            className="inline-flex min-h-[2.75rem] items-center gap-1.5 rounded-xl border border-pink-400/50 bg-pink-500/15 hover:bg-pink-500/25 px-3 py-2 text-xs font-bold text-pink-200 transition-all cursor-pointer active:scale-[0.98]"
          >
            <Hand className="h-3.5 w-3.5" />
            <span>
              {L('୩ଡି ହସ୍ତରେଖା ସ୍କାନ୍', '३डी हस्तरेखा स्कैन', '10s Palm & 3D Scan')}
            </span>
          </button>

          <button
            type="button"
            data-testid="rashi-cta-mala"
            onClick={() => onNavigate('mala')}
            className="inline-flex min-h-[2.75rem] items-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-500/12 hover:bg-amber-500/22 px-3 py-2 text-xs font-bold text-amber-200 transition-all cursor-pointer active:scale-[0.98]"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>
              {L(
                `୧୦୮ ଜପ: ${reading.rashi.mantra.or}`,
                `१०८ जप: ${reading.rashi.mantra.hi}`,
                `Chant 108: ${reading.rashi.mantra.en}`
              )}
            </span>
          </button>
        </div>
      </div>
    </section>
  );
};

export default DailyRashiPulseStrip;
