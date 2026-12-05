// ============================================================================
//  UPCOMING FESTIVALS — 100% Real Odia Panjika & Srimandir Festival Scanner
//  Uses the canonical `calculateOdiaCalendarDay` engine (76 authentic Odisha
//  festivals, Ekadashis, Sankrantis & Jatras) for the selected location & edition.
// ============================================================================
import React, { useMemo } from 'react';
import { useI18n } from '../../localization/i18n';
import {
  calculateOdiaCalendarDay,
  getStateTrilingualName,
} from '../../core/panjika/odia_calendar_engine';
import { formatShortDateI18n } from '../../core/perf/useFrameThrottle';
import { addCivilDays, civilDate, getIstCivilDateParts } from '../../core/astronomy/istTime';
import { Sparkles, Calendar, Award, ArrowUpRight, Moon } from 'lucide-react';
import type { NavTab } from '../layout/NavigationBar';

interface Props {
  latitude: number;
  longitude: number;
  selectedDate?: string;
  editionId?: string;
  stateEn?: string;
  onNavigate?: (tab: NavTab) => void;
  onSelectDate?: (dateIso: string) => void;
}

export interface UpcomingFestivalCard {
  date: Date;
  /** IST civil date YYYY-MM-DD */
  iso: string;
  dateStr: string;
  daysAway: number;
  titleOr: string;
  titleHi: string;
  titleEn: string;
  descOr: string;
  descHi: string;
  descEn: string;
  solarLabelOr: string;
  solarLabelHi: string;
  solarLabelEn: string;
  regionalSolarLineOr?: string;
  regionalSolarLineHi?: string;
  regionalSolarLineEn?: string;
  lunarLabelOr: string;
  lunarLabelHi: string;
  lunarLabelEn: string;
  extraCount: number;
  tithiKey: string;
  type: 'major' | 'puja' | 'jatra' | 'vrata' | 'sankranti' | 'holiday';
  isHoliday: boolean;
}

/**
 * Scans forward from `selectedDate` (or IST today) with the real calendar engine and returns
 * the next festival days for the given state/edition — one primary festival per day,
 * government holidays and major festivals first.
 */
export function scanUpcomingFestivals(opts: {
  latitude: number;
  longitude: number;
  selectedDate?: string;
  editionId?: string;
  stateEn?: string;
  /** How many festival days to collect (default 6). */
  maxCount?: number;
  /** Day offset to start from (0 = the selected day itself). */
  startOffset?: number;
  /** How many days ahead to search (default 45). */
  maxDays?: number;
}): { upcoming: UpcomingFestivalCard[]; isBaseToday: boolean } {
  const {
    latitude,
    longitude,
    selectedDate,
    editionId = 'srimandir',
    stateEn = 'Odisha',
    maxCount = 6,
    startOffset = 0,
    maxDays = 45,
  } = opts;
    const out: UpcomingFestivalCard[] = [];
    const istToday = getIstCivilDateParts(new Date());
    const todayIso = `${istToday.year}-${String(istToday.month + 1).padStart(2, '0')}-${String(istToday.day).padStart(2, '0')}`;
    const baseParts = selectedDate
      ? (() => {
          const [y, m, d] = selectedDate.split('-').map(Number);
          return y && m && d ? { year: y, month: m - 1, day: d } : istToday;
        })()
      : istToday;
    const baseIso = `${baseParts.year}-${String(baseParts.month + 1).padStart(2, '0')}-${String(baseParts.day).padStart(2, '0')}`;
    const baseIsToday = baseIso === todayIso;

    const seenIds = new Set<string>();

    for (let i = startOffset; i <= maxDays && out.length < maxCount; i++) {
      const targetParts = addCivilDays(baseParts, i);
      const iso = `${targetParts.year}-${String(targetParts.month + 1).padStart(2, '0')}-${String(targetParts.day).padStart(2, '0')}`;
      const d = civilDate(targetParts.year, targetParts.month, targetParts.day);
      try {
        const dayInfo = calculateOdiaCalendarDay(d, latitude, longitude, editionId, stateEn);

        if (dayInfo.festivals && dayInfo.festivals.length > 0) {
          // Pick primary festival(s) not yet shown, prioritizing govt holidays and major festivals over weekly vratas
          const TYPE_RANK: Record<UpcomingFestivalCard['type'], number> = {
            major: 0,
            jatra: 1,
            holiday: 2,
            puja: 3,
            sankranti: 4,
            vrata: 5,
          };
          const fresh = dayInfo.festivals
            .filter((f) => !seenIds.has(f.id))
            .sort((a, b) => {
              const holDiff = Number(Boolean(b.isGovernmentHoliday)) - Number(Boolean(a.isGovernmentHoliday));
              if (holDiff !== 0) return holDiff;
              return (TYPE_RANK[a.type] ?? 6) - (TYPE_RANK[b.type] ?? 6);
            });
          if (fresh.length > 0) {
            fresh.forEach((f) => seenIds.add(f.id));
            const primary = fresh[0];
            const extraCount = fresh.length - 1;
            const regCal = dayInfo.regionalCalendar;

            out.push({
              date: d,
              iso,
              dateStr: dayInfo.dateStr,
              daysAway: i,
              titleOr: primary.nameOr,
              titleHi: primary.nameHi || primary.nameOr,
              titleEn: primary.nameEn,
              descOr: primary.descriptionOr,
              descHi: primary.descriptionHi || primary.descriptionEn,
              descEn: primary.descriptionEn,
              solarLabelOr: `${dayInfo.odiaSolarMonth.nameOr} ${dayInfo.odiaSolarDay} ଦିନ`,
              solarLabelHi: `${dayInfo.odiaSolarMonth.nameHi} ${dayInfo.odiaSolarDay} दिन`,
              solarLabelEn: `${dayInfo.odiaSolarMonth.nameEn} Day ${dayInfo.odiaSolarDay}`,
              regionalSolarLineOr: regCal?.isSolarPrimary ? regCal.fullDateLine.or : undefined,
              regionalSolarLineHi: regCal?.isSolarPrimary ? regCal.fullDateLine.hi : undefined,
              regionalSolarLineEn: regCal?.isSolarPrimary ? regCal.fullDateLine.en : undefined,
              lunarLabelOr: dayInfo.lunarMonthName.or,
              lunarLabelHi: dayInfo.lunarMonthName.hi,
              lunarLabelEn: dayInfo.lunarMonthName.en,
              extraCount,
              tithiKey: dayInfo.panjika.tithi.nameKey,
              type: primary.type,
              isHoliday: !!primary.isGovernmentHoliday,
            });
          }
        }
      } catch {
        // Ignore individual date failure
      }
    }
    return { upcoming: out, isBaseToday: baseIsToday };
}

export const UpcomingFestivals: React.FC<Props> = React.memo(({
  latitude,
  longitude,
  selectedDate,
  editionId = 'srimandir',
  stateEn = 'Odisha',
  onNavigate,
  onSelectDate,
}) => {
  const { language, formatNumber, tTithiFromKey } = useI18n();
  const isOdishaState = !stateEn || stateEn === 'Odisha';
  const stateLabel = getStateTrilingualName(stateEn);
  const L = (or: string, hi: string, en: string) =>
    language === 'or' ? or : language === 'hi' ? hi : en;

  const { upcoming, isBaseToday } = useMemo<{ upcoming: UpcomingFestivalCard[]; isBaseToday: boolean }>(
    () => scanUpcomingFestivals({ latitude, longitude, selectedDate, editionId, stateEn }),
    [latitude, longitude, selectedDate, editionId, stateEn]
  );

  if (!upcoming.length) return null;

  return (
    <section
      data-testid="upcoming-festivals-card"
      className="dj-gloss rounded-3xl border border-dj-line bg-dj-surface text-dj-text p-4 sm:p-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-x-3 gap-y-2.5 mb-3">
        <div className="min-w-0 sm:flex-1">
          <h3 className="flex items-start gap-2 text-base font-semibold leading-snug">
            <Sparkles className="h-5 w-5 shrink-0 text-dj-accent mt-0.5" aria-hidden="true" />
            <span className="min-w-0">
              {isOdishaState
                ? L('ଆଗାମୀ ଓଡ଼ିଆ ପର୍ବପର୍ବାଣି ଓ ଯାତ୍ରା', 'आगामी ओड़िया पर्व व यात्रा', 'Upcoming Odia festivals & jatras')
                : L(`${stateLabel.or} ଆଗାମୀ ପର୍ବପର୍ବାଣି ଓ ବ୍ରତ`, `${stateLabel.hi} आगामी पर्व एवं व्रत`, `Upcoming ${stateLabel.en} festivals & vrats`)}
            </span>
          </h3>
          <p className="mt-0.5 text-sm text-dj-muted">
            {L(
              `ଆଗାମୀ ${formatNumber(upcoming.length)} ପ୍ରମୁଖ ପର୍ବ · ଦିନ ଦେଖିବାକୁ ଟ୍ୟାପ୍ କରନ୍ତୁ`,
              `अगले ${formatNumber(upcoming.length)} प्रमुख पर्व · दिन देखने के लिए टैप करें`,
              `Next ${formatNumber(upcoming.length)} major festivals · tap to open the day`
            )}
          </p>
        </div>
        {onNavigate && (
          <button
            type="button"
            data-testid="festivals-bridge-calendar"
            onClick={() => onNavigate('calendar')}
            className="inline-flex w-full sm:w-auto shrink-0 justify-center min-h-[2.75rem] items-center gap-1.5 rounded-full border border-dj-info/40 bg-dj-info/10 hover:bg-dj-info/20 px-3.5 text-sm font-semibold text-dj-info transition-colors cursor-pointer"
          >
            <Calendar className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{L('ସମ୍ପୂର୍ଣ୍ଣ ମାସିକ କ୍ୟାଲେଣ୍ଡର', 'पूरा मासिक कैलेंडर', 'Full monthly calendar')}</span>
            <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
        {upcoming.map((f) => {
          const extraSuffix = f.extraCount > 0 ? ` (+${formatNumber(f.extraCount)})` : '';
          const title =
            (language === 'or' ? f.titleOr : language === 'hi' ? f.titleHi : f.titleEn) + extraSuffix;
          const desc = language === 'or' ? f.descOr : language === 'hi' ? f.descHi : f.descEn;
          const secondaryDateLabel = isOdishaState
            ? language === 'or'
              ? formatNumber(f.solarLabelOr)
              : language === 'hi'
                ? formatNumber(f.solarLabelHi)
                : f.solarLabelEn
            : f.regionalSolarLineEn
              ? language === 'or'
                ? f.regionalSolarLineOr || f.lunarLabelOr
                : language === 'hi'
                  ? f.regionalSolarLineHi || f.lunarLabelHi
                  : f.regionalSolarLineEn
              : language === 'or'
                ? f.lunarLabelOr
                : language === 'hi'
                  ? f.lunarLabelHi
                  : f.lunarLabelEn;
          const isDayZero = f.daysAway === 0;

          return (
            <div
              key={f.dateStr}
              data-testid={`upcoming-festival-${f.dateStr}`}
              role={onSelectDate ? 'button' : undefined}
              tabIndex={onSelectDate ? 0 : undefined}
              onClick={onSelectDate ? () => onSelectDate(f.dateStr) : undefined}
              onKeyDown={
                onSelectDate
                  ? (e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelectDate(f.dateStr);
                      }
                    }
                  : undefined
              }
              className={`rounded-2xl border p-3.5 flex flex-col justify-between transition-colors ${
                isDayZero ? 'border-dj-good/50 bg-dj-good/10' : 'border-dj-line bg-dj-surface-2'
              } ${onSelectDate ? 'cursor-pointer hover:border-dj-accent/60 active:scale-[0.99]' : ''}`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-dj-accent min-w-0">
                    <Calendar className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="truncate">{formatShortDateI18n(f.date, language, formatNumber)}</span>
                  </span>

                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ${
                      isDayZero ? 'bg-dj-good/15 text-dj-good' : 'bg-dj-accent/15 text-dj-accent'
                    }`}
                  >
                    {isDayZero
                      ? isBaseToday
                        ? L('ଆଜି', 'आज', 'Today')
                        : L('ଚୟନିତ ଦିନ', 'चयनित दिन', 'Selected Date')
                      : isBaseToday
                        ? `${formatNumber(f.daysAway)} ${L('ଦିନ ବାକି', 'दिन शेष', 'days left')}`
                        : `+${formatNumber(f.daysAway)} ${L('ଦିନ', 'दिन', 'd')}`}
                  </span>
                </div>

                <h4 className="mt-2 text-base font-semibold text-dj-text leading-snug">
                  {title}
                </h4>

                <p className="mt-1 text-sm text-dj-muted line-clamp-2 leading-snug">
                  {desc}
                </p>
              </div>

              <div className="mt-2.5 pt-2 border-t border-dj-line space-y-1.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5">
                  <span className="inline-flex items-center gap-1 font-semibold text-dj-info min-w-0">
                    <Moon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span className="truncate">{tTithiFromKey(f.tithiKey)}</span>
                  </span>
                  <span className="text-dj-muted font-medium truncate max-w-full">
                    {secondaryDateLabel}
                  </span>
                </div>
                {f.isHoliday && (
                  <div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-dj-bad/15 px-2 py-0.5 text-xs font-semibold text-dj-bad">
                      <Award className="h-3.5 w-3.5" aria-hidden="true" />
                      {L('ସରକାରୀ ଛୁଟି', 'सरकारी अवकाश', 'Govt Holiday')}
                    </span>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
});
export default UpcomingFestivals;
