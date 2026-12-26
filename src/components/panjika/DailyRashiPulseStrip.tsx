// ============================================================================
//  RASHIFAL — the day for the user's own birth Moon sign (Chandrabala)
//  • Until a Rashi is picked no reading is shown (nothing is guessed for the user)
//  • A dot on every Rashi button shows how the day is for it (good / average / take care)
//  • Links to Kundali, palm reading and 108 japa
// ============================================================================
import React, { useMemo, useState } from 'react';
import { ArrowRight, Clock, Compass, Hand, Info, MoonStar, Sparkles } from 'lucide-react';
import { useI18n } from '../../localization/i18n';
import type { NavTab } from '../layout/navTab';
import { SevaBadge } from '../layout/SevaIcons';
import { TwinkleStars } from '../common/TwinkleStars';
import {
  RASHI_TONE_LABEL,
  TWELVE_RASHIS,
  computeDailyRashiReading,
  hasSavedUserRashi,
  loadSavedUserRashiIndex,
  saveUserRashiIndex,
  type DailyRashiAstroContext,
  type DailyRashiTone,
} from '../../core/panjika/dailyRashiEngine';

interface Props {
  chandraRashiIndex: number;
  /** "until 09:12 PM, then Kumbha" — already localized. */
  moonRashiUntil?: string;
  /** Window shown as the good time of the day, with its name. */
  bestWindowLabel: string;
  bestWindowName?: string;
  selectedDate?: string;
  formattedDateLabel?: string;
  isViewingToday?: boolean;
  ghataChecker?: (rashiIndex: number) => DailyRashiAstroContext;
  onNavigate: (tab: NavTab) => void;
}

const TONE_DOT: Record<DailyRashiTone, string> = { shubha: 'bg-dj-good', madhyama: 'bg-dj-accent', caution: 'bg-dj-bad' };
const TONE_BADGE: Record<DailyRashiTone, string> = {
  shubha: 'bg-dj-good/15 text-dj-good',
  madhyama: 'bg-dj-accent/15 text-dj-accent',
  caution: 'bg-dj-bad/15 text-dj-bad',
};

const OR_ORD = ['୧ମ', '୨ୟ', '୩ୟ', '୪ର୍ଥ', '୫ମ', '୬ଷ୍ଠ', '୭ମ', '୮ମ', '୯ମ', '୧୦ମ', '୧୧ଶ', '୧୨ଶ'];
const HI_ORD = ['पहले', 'दूसरे', 'तीसरे', 'चौथे', 'पाँचवें', 'छठे', 'सातवें', 'आठवें', 'नौवें', 'दसवें', 'ग्यारहवें', 'बारहवें'];

export const DailyRashiPulseStrip: React.FC<Props> = ({
  chandraRashiIndex,
  moonRashiUntil,
  bestWindowLabel,
  bestWindowName,
  selectedDate,
  formattedDateLabel,
  isViewingToday = true,
  ghataChecker,
  onNavigate,
}) => {
  const { language, formatNumber } = useI18n();
  const L = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);

  const [selected, setSelected] = useState<number | null>(() => (hasSavedUserRashi() ? loadSavedUserRashiIndex() : null));
  const pickRashi = (idx: number) => {
    setSelected(idx);
    saveUserRashiIndex(idx);
  };

  const readings = useMemo(
    () => TWELVE_RASHIS.map((r) => computeDailyRashiReading(r.index, chandraRashiIndex, ghataChecker?.(r.index))),
    [chandraRashiIndex, ghataChecker]
  );
  const reading = selected === null ? null : readings[selected];
  const moonName = TWELVE_RASHIS[((chandraRashiIndex % 12) + 12) % 12].name[language].split(' (')[0];
  const dayLabel = formattedDateLabel || formatNumber(selectedDate || '');

  return (
    <section
      data-testid="panjika-daily-rashi-pulse"
      className="dj-gloss rounded-3xl border border-dj-line bg-dj-surface text-dj-text p-4 sm:p-5"
    >
      <h3 data-card-title="" className="text-base font-semibold flex items-center gap-2">
        <SevaBadge id="rashi" />
        {isViewingToday
          ? L('ମୋର ଦିନ କିପରି ରହିବ?', 'मेरा दिन कैसा रहेगा?', 'How is my day?')
          : L(`ରାଶିଫଳ · ${dayLabel}`, `राशिफल · ${dayLabel}`, `Rashifal for ${dayLabel}`)}
        <TwinkleStars seed={22} />
      </h3>
      <p className="mt-1 flex items-start gap-1.5 text-sm text-dj-muted leading-snug">
        <MoonStar className="h-4 w-4 shrink-0 text-dj-info" aria-hidden="true" />
        <span>
        {isViewingToday
          ? L(`ଚନ୍ଦ୍ର ଏବେ ${moonName} ରାଶିରେ ଅଛନ୍ତି`, `चंद्रमा अभी ${moonName} राशि में हैं`, `The Moon is in ${moonName} now`)
          : L(`ଏହି ଦିନ ଚନ୍ଦ୍ର ${moonName} ରାଶିରେ`, `इस दिन चंद्रमा ${moonName} राशि में`, `The Moon is in ${moonName} on this day`)}
        {moonRashiUntil && ` · ${moonRashiUntil}`}
        </span>
      </p>

      {reading && (
        <div data-testid="rashi-reading" className="mt-3 rounded-2xl border border-dj-line bg-dj-surface-2 p-3.5 sm:p-4 space-y-3">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-lg font-semibold">{reading.rashi.name[language]}</span>
              <span data-testid="rashi-tone" className={`rounded-full px-2.5 py-0.5 text-sm font-semibold ${TONE_BADGE[reading.tone]}`}>
                {reading.statusBadge[language]}
              </span>
            </div>
            <h4 className="text-base font-semibold leading-snug">{reading.headline[language]}</h4>
            <p className="text-sm text-dj-muted leading-relaxed">{reading.guidance[language]}</p>
            {reading.ghataNote && (
              <p data-testid="rashi-ghata-note" className="text-sm text-dj-bad leading-snug">
                {reading.ghataNote[language]}
              </p>
            )}
          </div>

          <dl className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-sm">
            <div className="rounded-xl border border-dj-line bg-dj-surface px-3 py-2.5">
              <dt className="text-xs font-semibold text-dj-good">{bestWindowName || L('ଶୁଭ ସମୟ', 'शुभ समय', 'Good time')}</dt>
              <dd className="mt-0.5 flex items-start gap-1.5 font-semibold">
                <Clock className="h-4 w-4 mt-0.5 shrink-0 text-dj-good" aria-hidden="true" />
                <span className="min-w-0 break-words tabular-nums">{bestWindowLabel}</span>
              </dd>
            </div>
            <div className="rounded-xl border border-dj-line bg-dj-surface px-3 py-2.5">
              <dt className="text-xs font-semibold text-dj-accent">{L('ସହଜ ଉପାୟ', 'सरल उपाय', 'Simple remedy')}</dt>
              <dd className="mt-0.5 leading-snug">{reading.remedy[language]}</dd>
            </div>
            <div className="rounded-xl border border-dj-line bg-dj-surface px-3 py-2.5">
              <dt className="text-xs font-semibold text-dj-muted">{L('ରାଶି ସ୍ୱାମୀ ଓ ରଙ୍ଗ', 'राशि स्वामी व रंग', 'Sign lord & colour')}</dt>
              <dd className="mt-0.5 flex items-center gap-1.5 font-semibold">
                <span
                  className="h-4 w-4 rounded-full border border-dj-line shrink-0"
                  style={{ backgroundColor: reading.rashi.colour.hex }}
                  aria-hidden="true"
                />
                <span className="min-w-0 break-words">
                  {reading.rashi.lord[language]} · {reading.rashi.colour[language]}
                </span>
              </dd>
            </div>
          </dl>
        </div>
      )}

      {/* All 12 Rashis: tap = my Rashi; the dot shows how the day is */}
      <div className="mt-4">
        <div className="text-sm font-semibold">
          {reading
            ? L('ସବୁ ରାଶି · ବଦଳାଇବାକୁ ଛୁଅଁନ୍ତୁ', 'सभी राशियाँ · बदलने के लिए छुएँ', 'All Rashis · tap to change')
            : L('ଆପଣଙ୍କ ଜନ୍ମ ରାଶି ବାଛନ୍ତୁ', 'अपनी जन्म राशि चुनें', 'Pick your birth Rashi')}
        </div>
        {!reading && (
          <p data-testid="rashi-pick-prompt" className="mt-0.5 text-sm text-dj-muted leading-snug">
            {L(
              'ଜନ୍ମ ସମୟରେ ଚନ୍ଦ୍ର ଯେଉଁ ରାଶିରେ ଥିଲେ। ଜଣା ନଥିଲେ କୁଣ୍ଡଳୀରେ ଦେଖିପାରିବେ।',
              'जन्म के समय चंद्रमा जिस राशि में थे। पता न हो तो कुंडली में देख सकते हैं।',
              'The sign the Moon was in at your birth. Not sure? Your Kundali shows it.'
            )}
          </p>
        )}
        <div
          role="radiogroup"
          aria-label={L('ରାଶି ବାଛନ୍ତୁ', 'राशि चुनें', 'Select Rashi')}
          className="mt-2 grid grid-cols-3 min-[400px]:grid-cols-4 sm:grid-cols-6 gap-1.5 sm:gap-2"
        >
          {TWELVE_RASHIS.map((r) => {
            const active = r.index === selected;
            const tone = readings[r.index].tone;
            return (
              <button
                key={r.key}
                type="button"
                role="radio"
                aria-checked={active}
                aria-label={`${r.name[language]} — ${RASHI_TONE_LABEL[tone][language]}`}
                data-testid={`rashi-btn-${r.key.toLowerCase()}`}
                onClick={() => pickRashi(r.index)}
                className={`flex min-h-[2.75rem] min-w-0 items-center justify-center gap-1.5 rounded-xl border px-1.5 py-1.5 text-sm font-semibold transition-colors cursor-pointer active:scale-[0.97] ${
                  active ? 'border-dj-accent bg-dj-accent text-dj-on-accent' : 'border-dj-line bg-dj-surface-2 text-dj-text hover:border-dj-accent/60'
                }`}
              >
                <span className={`h-2.5 w-2.5 shrink-0 rounded-full ring-1 ring-dj-surface ${TONE_DOT[tone]}`} aria-hidden="true" />
                <span className="min-w-0 break-words leading-tight">{language === 'en' ? r.key : r.name[language]}</span>
              </button>
            );
          })}
        </div>
        <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-dj-muted">
          {(['shubha', 'madhyama', 'caution'] as const).map((tone) => (
            <span key={tone} className="inline-flex items-center gap-1">
              <span className={`h-2.5 w-2.5 rounded-full ${TONE_DOT[tone]}`} aria-hidden="true" />
              {RASHI_TONE_LABEL[tone][language]}
            </span>
          ))}
        </div>
      </div>

      <p data-testid="rashi-how" className="mt-3 flex items-start gap-1.5 text-xs text-dj-muted leading-snug">
        <Info className="h-3.5 w-3.5 mt-0.5 shrink-0" aria-hidden="true" />
        <span>
          {reading
            ? L(
                `କିପରି: ଚନ୍ଦ୍ର ଆପଣଙ୍କ ରାଶିରୁ ${OR_ORD[reading.transitHouse - 1]} ସ୍ଥାନରେ ଅଛନ୍ତି (ଚନ୍ଦ୍ରବଳ)। ଗ୍ରନ୍ଥ: ବୃହତ୍ ସଂହିତା; ମଧ୍ୟମ ସ୍ଥାନ ୨, ୫, ୯ ଧର୍ମସିନ୍ଧୁ ଅନୁସାରେ। ଏହା ସାଧାରଣ ପାରମ୍ପରିକ ମତ, ନିଜ କୁଣ୍ଡଳୀର ଫଳ ନୁହେଁ।`,
                `कैसे: चंद्रमा आपकी राशि से ${HI_ORD[reading.transitHouse - 1]} स्थान में हैं (चंद्रबल)। ग्रंथ: बृहत्संहिता; मध्यम स्थान 2, 5, 9 धर्मसिंधु के अनुसार। यह सामान्य पारंपरिक मत है, आपकी अपनी कुंडली का फल नहीं।`,
                `How: the Moon is in place ${reading.transitHouse} from your sign (Chandrabala). The book: Brihat Samhita; the middling places 2, 5 and 9 follow Dharmasindhu. This is the general traditional view, not a reading of your own Kundali.`
              )
            : L(
                'ଚନ୍ଦ୍ର କେଉଁ ରାଶିରେ ଅଛନ୍ତି ତାହା ଦେଖି ଦିନର ଫଳ କୁହାଯାଏ (ଚନ୍ଦ୍ରବଳ)।',
                'चंद्रमा किस राशि में हैं, यह देखकर दिन का फल बताया जाता है (चंद्रबल)।',
                'The day is read from the sign the Moon is in (Chandrabala).'
              )}
        </span>
      </p>

      <div className="mt-3 pt-3 border-t border-dj-line grid grid-cols-1 sm:grid-cols-3 gap-2">
        <button
          type="button"
          data-testid="rashi-cta-jataka"
          onClick={() => onNavigate('jataka')}
          className="inline-flex min-h-[2.75rem] items-center justify-center gap-1.5 rounded-xl bg-dj-accent px-3.5 py-2 text-sm font-semibold text-dj-on-accent cursor-pointer active:scale-[0.98]"
        >
          <Compass className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="min-w-0 text-left leading-snug">{L('ନିଜ କୁଣ୍ଡଳୀ ଦେଖନ୍ତୁ', 'अपनी कुंडली देखें', 'Open my Kundali')}</span>
          <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
        </button>
        <button
          type="button"
          data-testid="rashi-cta-palm"
          onClick={() => onNavigate('palm')}
          className="inline-flex min-h-[2.75rem] items-center justify-center gap-1.5 rounded-xl border border-dj-line bg-dj-surface hover:border-dj-accent/60 px-3 py-2 text-sm font-semibold cursor-pointer active:scale-[0.98]"
        >
          <Hand className="h-4 w-4 shrink-0 text-dj-accent" aria-hidden="true" />
          <span className="min-w-0 text-left leading-snug">{L('ହସ୍ତରେଖା ଦେଖନ୍ତୁ', 'हस्तरेखा देखें', 'Palm reading')}</span>
        </button>
        <button
          type="button"
          data-testid="rashi-cta-mala"
          onClick={() => onNavigate('mala')}
          className="inline-flex min-h-[2.75rem] items-center justify-center gap-1.5 rounded-xl border border-dj-line bg-dj-surface hover:border-dj-accent/60 px-3 py-2 text-sm font-semibold cursor-pointer active:scale-[0.98]"
        >
          <Sparkles className="h-4 w-4 shrink-0 text-dj-accent" aria-hidden="true" />
          <span className="min-w-0 text-left leading-snug break-words">
            {reading
              ? L(`୧୦୮ ଜପ: ${reading.rashi.mantra.or}`, `१०८ जप: ${reading.rashi.mantra.hi}`, `108 japa: ${reading.rashi.mantra.en}`)
              : L('୧୦୮ ଜପ', '१०८ जप', '108 japa')}
          </span>
        </button>
      </div>
    </section>
  );
};

export default DailyRashiPulseStrip;
