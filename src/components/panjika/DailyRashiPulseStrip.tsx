// ============================================================================
//  DAILY 12-RASHI PERSONAL PULSE STRIP ("आज मेरा दिन कैसा है?")
//  • Interactive 12-Rashi selector persisted in localStorage
//  • Uses live Sidereal Moon Rashi to compute real Vedic Chandrabala (1..12)
//  • Bridges directly into Kundali (#jataka), 3D Palm Scan (#palm) & 108 Mala (#mala)
//  • Themed with the dj-* tokens so it reads well in all 5 user colour themes
// ============================================================================
import React, { useMemo, useState } from 'react';
import { ArrowRight, Clock, Compass, Hand, MoonStar, Sparkles, Star } from 'lucide-react';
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
          ring: 'border-dj-good/45 bg-dj-good/10 text-dj-good',
          bar: 'bg-dj-good',
          badge: 'bg-dj-good/15 text-dj-good',
        }
      : reading.tone === 'madhyama'
        ? {
            ring: 'border-dj-accent/45 bg-dj-accent/10 text-dj-accent',
            bar: 'bg-dj-accent',
            badge: 'bg-dj-accent/15 text-dj-accent',
          }
        : {
            ring: 'border-dj-bad/45 bg-dj-bad/10 text-dj-bad',
            bar: 'bg-dj-bad',
            badge: 'bg-dj-bad/15 text-dj-bad',
          };

  return (
    <section
      data-testid="panjika-daily-rashi-pulse"
      className="dj-gloss rounded-3xl border border-dj-line bg-dj-surface text-dj-text p-4 sm:p-5"
    >
      {/* Header Row */}
      <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2 pb-3 border-b border-dj-line">
        <div className="flex items-start gap-2.5 min-w-0 flex-1">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-dj-accent/10">
            <Star className="h-5 w-5 text-dj-accent" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h3 className="text-base font-semibold text-dj-text leading-snug">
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
            <p className="mt-0.5 text-sm text-dj-muted leading-snug">
              {L(
                'ନିଜ ଜନ୍ମ ରାଶି ବାଛନ୍ତୁ — ପ୍ରକୃତ ଗୋଚର ଚନ୍ଦ୍ରରୁ ଶୁଭ ଅଙ୍କ, ରଙ୍ଗ ଓ ପ୍ରତିକାର ଜାଣନ୍ତୁ',
                'अपनी राशि चुनें — वास्तविक चंद्र गोचर से शुभ अंक, रंग और उपाय जानें',
                'Tap your Moon sign for sidereal Chandrabala score, lucky color & action advice'
              )}
            </p>
          </div>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-full bg-dj-info/10 px-2.5 py-1 text-xs font-semibold text-dj-info">
          <MoonStar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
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

      {/* 12 Rashi Quick Selector Grid (3x4 on small phones -> 4x3 -> 6x2 on tablets) */}
      <div
        role="radiogroup"
        aria-label={L('ରାଶି ବାଛନ୍ତୁ', 'राशि चुनें', 'Select Rashi')}
        className="mt-3 grid grid-cols-3 min-[400px]:grid-cols-4 sm:grid-cols-6 gap-1.5 sm:gap-2"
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
              className={`flex min-h-[2.75rem] min-w-0 items-center justify-center gap-1 rounded-xl border px-1.5 py-1.5 text-sm font-semibold transition-colors cursor-pointer active:scale-[0.97] ${
                active
                  ? 'border-dj-accent bg-dj-accent text-dj-on-accent'
                  : 'border-dj-line bg-dj-surface-2 text-dj-text hover:border-dj-accent/60'
              }`}
            >
              <span className="leading-none shrink-0" aria-hidden="true">{r.symbol}</span>
              <span className="truncate">{shortName}</span>
            </button>
          );
        })}
      </div>

      {/* Personalized Live Verdict Card */}
      <div className="mt-3 rounded-2xl border border-dj-line bg-dj-surface-2 p-3.5 sm:p-4 space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-lg font-semibold text-dj-text">
                {reading.rashi.symbol} {reading.rashi.name[language]}
              </span>
              <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${toneStyle.badge}`}>
                {reading.statusBadge[language]}
              </span>
              <span className="rounded-full border border-dj-line bg-dj-surface px-2.5 py-0.5 text-xs font-medium text-dj-muted">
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
            <h4 className="text-base font-semibold text-dj-text leading-snug">
              {reading.headline[language]}
            </h4>
            <p className="text-sm text-dj-muted leading-relaxed">{reading.guidance[language]}</p>
          </div>

          {/* Live Chandrabala Luck Score Badge */}
          <div className={`shrink-0 flex md:flex-col items-center justify-between md:justify-center gap-2 rounded-2xl border px-4 py-2.5 md:min-w-[7.5rem] ${toneStyle.ring}`}>
            <span className="text-xs font-semibold">
              {isViewingToday
                ? L('ଆଜିର ଶୁଭ ବଳ', 'आज का शुभ बल', 'Today Score')
                : L('ଚନ୍ଦ୍ର ଶୁଭ ବଳ', 'चंद्र शुभ बल', 'Lunar Score')}
            </span>
            <span className="text-2xl font-bold leading-none tabular-nums">
              {formatNumber(reading.score)}%
            </span>
            <div className="w-20 h-1.5 rounded-full bg-dj-line overflow-hidden" aria-hidden="true">
              <div
                className={`h-full rounded-full ${toneStyle.bar}`}
                style={{ width: `${reading.score}%` }}
              />
            </div>
          </div>
        </div>

        {/* Micro-insights: Lucky Color & Number + Best Window + Remedy */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <div className="rounded-xl border border-dj-line bg-dj-surface px-3 py-2.5 flex items-center gap-2.5">
            <span
              className="h-4 w-4 rounded-full border border-dj-line shrink-0"
              style={{ backgroundColor: reading.rashi.colorHex }}
              aria-hidden="true"
            />
            <div className="min-w-0">
              <div className="text-xs font-semibold text-dj-muted">
                {L('ଶୁଭ ରଙ୍ଗ ଓ ଅଙ୍କ', 'शुभ रंग व अंक', 'Lucky Color & Number')}
              </div>
              <div className="text-sm font-semibold text-dj-text break-words">
                {reading.rashi.luckyColor[language]} • {formatNumber(reading.luckyNumber)}
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-dj-line bg-dj-surface px-3 py-2.5">
            <div className="text-xs font-semibold text-dj-good">
              {bestWindowName ||
                (isViewingToday
                  ? L('ଆଜିର ଶ୍ରେଷ୍ଠ ସମୟ', 'आज का श्रेष्ठ समय', 'Best Action Window')
                  : L('ଶ୍ରେଷ୍ଠ ଶୁଭ ସମୟ', 'श्रेष्ठ शुभ समय', 'Best Action Window'))}
            </div>
            <div className="mt-0.5 inline-flex items-center gap-1.5 text-sm font-semibold text-dj-text">
              <Clock className="h-3.5 w-3.5 shrink-0 text-dj-good" aria-hidden="true" />
              <span className="break-words">{abhijitWindowLabel}</span>
            </div>
          </div>

          <div className="rounded-xl border border-dj-line bg-dj-surface px-3 py-2.5">
            <div className="text-xs font-semibold text-dj-accent">
              {isViewingToday
                ? L('ଆଜିର ସହଜ ଉପାୟ', 'आज का सरल उपाय', "Today's Vedic Remedy")
                : L('ସହଜ ବୈଦିକ ଉପାୟ', 'सरल वैदिक उपाय', 'Vedic Remedy')}
            </div>
            <div className="mt-0.5 text-sm text-dj-text leading-snug">
              {reading.remedy[language]}
            </div>
          </div>
        </div>

        {/* Direct bridges to Kundali, Palm Scan & 108 Mala */}
        <div className="pt-3 border-t border-dj-line grid grid-cols-1 sm:grid-cols-3 gap-2">
          <button
            type="button"
            data-testid="rashi-cta-jataka"
            onClick={() => onNavigate('jataka')}
            className="inline-flex min-h-[2.75rem] items-center justify-center gap-1.5 rounded-xl bg-dj-accent px-3.5 py-2 text-sm font-semibold text-dj-on-accent hover:brightness-105 transition-all cursor-pointer active:scale-[0.98]"
          >
            <Compass className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="min-w-0 text-left leading-snug">
              {L(
                'ମୋର ସମ୍ପୂର୍ଣ୍ଣ ଜନ୍ମ କୁଣ୍ଡଳୀ ଓ ଦଶା ଦେଖନ୍ତୁ',
                'अपनी पूरी जन्म कुंडली व महादशा देखें',
                'Open Full Birth Chart & Dasha'
              )}
            </span>
            <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
          </button>

          <button
            type="button"
            data-testid="rashi-cta-palm"
            onClick={() => onNavigate('palm')}
            className="inline-flex min-h-[2.75rem] items-center justify-center gap-1.5 rounded-xl border border-dj-line bg-dj-surface hover:border-dj-accent/60 px-3 py-2 text-sm font-semibold text-dj-text transition-colors cursor-pointer active:scale-[0.98]"
          >
            <Hand className="h-4 w-4 shrink-0 text-dj-accent" aria-hidden="true" />
            <span className="min-w-0 text-left leading-snug">
              {L('୩ଡି ହସ୍ତରେଖା ସ୍କାନ୍', '३डी हस्तरेखा स्कैन', '10s Palm & 3D Scan')}
            </span>
          </button>

          <button
            type="button"
            data-testid="rashi-cta-mala"
            onClick={() => onNavigate('mala')}
            className="inline-flex min-h-[2.75rem] items-center justify-center gap-1.5 rounded-xl border border-dj-line bg-dj-surface hover:border-dj-accent/60 px-3 py-2 text-sm font-semibold text-dj-text transition-colors cursor-pointer active:scale-[0.98]"
          >
            <Sparkles className="h-4 w-4 shrink-0 text-dj-accent" aria-hidden="true" />
            <span className="min-w-0 text-left leading-snug break-words">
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
