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
import { Sparkles, Calendar, Award, ArrowUpRight } from 'lucide-react';
import type { NavTab } from '../layout/NavigationBar';

interface Props {
  latitude: number;
  longitude: number;
  selectedDate?: string;
  editionId?: string;
  stateEn?: string;
  onNavigate?: (tab: NavTab) => void;
}

interface UpcomingFestivalCard {
  date: Date;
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
  lunarLabelOr: string;
  lunarLabelHi: string;
  lunarLabelEn: string;
  extraCount: number;
  tithiKey: string;
  type: 'major' | 'puja' | 'jatra' | 'vrata' | 'sankranti' | 'holiday';
  isHoliday: boolean;
}

export const UpcomingFestivals: React.FC<Props> = React.memo(({
  latitude,
  longitude,
  selectedDate,
  editionId = 'srimandir',
  stateEn = 'Odisha',
  onNavigate,
}) => {
  const { language, formatNumber, tTithiFromKey } = useI18n();
  const isOdishaState = !stateEn || stateEn === 'Odisha';
  const stateLabel = getStateTrilingualName(stateEn);
  const L = (or: string, hi: string, en: string) =>
    language === 'or' ? or : language === 'hi' ? hi : en;

  const upcoming = useMemo<UpcomingFestivalCard[]>(() => {
    const out: UpcomingFestivalCard[] = [];
    const baseDate = selectedDate
      ? (() => {
          const [y, m, d] = selectedDate.split('-').map(Number);
          return y && m && d ? new Date(y, m - 1, d) : new Date();
        })()
      : new Date();
    baseDate.setHours(0, 0, 0, 0);

    const seenIds = new Set<string>();

    for (let i = 0; i <= 45 && out.length < 6; i++) {
      const d = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate() + i);
      try {
        const dayInfo = calculateOdiaCalendarDay(d, latitude, longitude, editionId, stateEn);

        if (dayInfo.festivals && dayInfo.festivals.length > 0) {
          // Pick primary festival(s) not yet shown in this window
          const fresh = dayInfo.festivals.filter((f) => !seenIds.has(f.id));
          if (fresh.length > 0) {
            fresh.forEach((f) => seenIds.add(f.id));
            const primary = fresh[0];
            const extraCount = fresh.length - 1;

            out.push({
              date: d,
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
    return out;
  }, [latitude, longitude, selectedDate, editionId, stateEn]);

  if (!upcoming.length) return null;

  return (
    <section
      className="relative overflow-hidden rounded-3xl border border-amber-400/35 p-4 sm:p-5 shadow-2xl"
      style={{
        background:
          'radial-gradient(ellipse at 80% 10%, rgba(244,63,94,0.14), transparent 60%), radial-gradient(ellipse at 20% 90%, rgba(245,158,11,0.14), transparent 55%), linear-gradient(145deg, #090c1e, #100e26)',
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4 border-b border-amber-400/20 pb-2.5">
        <span className="flex items-center gap-2 text-xs font-black uppercase tracking-[0.22em] text-amber-200">
          <Sparkles className="h-4 w-4 text-amber-300" />
          {isOdishaState
            ? L('ଆଗାମୀ ଓଡ଼ିଆ ପର୍ବପର୍ବାଣି ଓ ଯାତ୍ରା (ପ୍ରାମାଣିକ ପାଞ୍ଜି)', 'आगामी ओड़िया पर्व व यात्रा (प्रामाणिक पंचांग)', 'Upcoming Authentic Odia Festivals & Jatras')
            : L(`${stateLabel.or} ଆଗାମୀ ପର୍ବପର୍ବାଣି ଓ ବ୍ରତ`, `${stateLabel.hi} आगामी पर्व एवं व्रत`, `Upcoming ${stateLabel.en} Festivals & Vratas`)}
        </span>
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full border border-rose-400/40 bg-rose-500/15 px-3 py-0.5 text-[10px] font-black uppercase tracking-widest text-rose-200">
            {L(
              `ଆଗାମୀ ${formatNumber(upcoming.length)} ପ୍ରମୁଖ ପର୍ବ`,
              `आगामी ${formatNumber(upcoming.length)} प्रमुख पर्व`,
              `Next ${formatNumber(upcoming.length)} Major Festivals`
            )}
          </span>
          {onNavigate && (
            <button
              type="button"
              data-testid="festivals-bridge-calendar"
              onClick={() => onNavigate('calendar')}
              className="inline-flex items-center gap-1 rounded-full border border-teal-400/45 bg-teal-500/15 hover:bg-teal-500/28 px-3 py-1 text-[10.5px] font-black text-teal-200 transition-colors cursor-pointer"
            >
              <span>🗓️ {L('ସମ୍ପୂର୍ଣ୍ଣ ମାସିକ କ୍ୟାଲେଣ୍ଡର', 'पूरा मासिक कैलेंडर', 'Full Monthly Calendar')}</span>
              <ArrowUpRight className="h-3 w-3" />
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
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
            : language === 'or'
              ? f.lunarLabelOr
              : language === 'hi'
                ? f.lunarLabelHi
                : f.lunarLabelEn;

          return (
            <div
              key={f.dateStr}
              className="group relative overflow-hidden rounded-2xl border border-amber-400/25 bg-gradient-to-b from-slate-900/90 to-[#080b1c] p-3.5 hover:-translate-y-0.5 hover:border-amber-400/60 transition-all duration-200 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-amber-300">
                    <Calendar className="h-3.5 w-3.5 text-amber-400" />
                    <span>{formatShortDateI18n(f.date, language, formatNumber)}</span>
                  </span>

                  <span
                    className={`rounded-full px-2 py-0.5 text-[9px] font-black uppercase ${
                      f.daysAway === 0
                        ? 'border border-emerald-400/60 bg-emerald-500/25 text-emerald-200'
                        : 'border border-amber-400/35 bg-amber-500/15 text-amber-200'
                    }`}
                  >
                    {f.daysAway === 0
                      ? L('🎉 ଆଜି', '🎉 आज', '🎉 Today')
                      : `${formatNumber(f.daysAway)} ${L('ଦିନ ବାକି', 'दिन शेष', 'days left')}`}
                  </span>
                </div>

                <h4 className="mt-2 font-serif text-sm sm:text-base font-black text-amber-100 leading-snug group-hover:text-amber-300 transition-colors">
                  {title}
                </h4>

                <p className="mt-1 text-[11px] text-slate-300/85 line-clamp-2 leading-relaxed">
                  {desc}
                </p>
              </div>

              <div className="mt-2.5 pt-2 border-t border-white/10 flex items-center justify-between gap-2 text-[10px]">
                <span className="font-semibold text-cyan-300 truncate">
                  🌙 {tTithiFromKey(f.tithiKey)}
                </span>
                {f.isHoliday ? (
                  <span className="shrink-0 inline-flex items-center gap-1 rounded-full bg-rose-500/20 border border-rose-400/40 px-2 py-0.5 text-[9px] font-bold text-rose-200">
                    <Award className="h-2.5 w-2.5" />
                    {L('ସରକାରୀ ଛୁଟି', 'सरकारी अवकाश', 'Govt Holiday')}
                  </span>
                ) : (
                  <span className="shrink-0 text-amber-300/80 font-medium">
                    {secondaryDateLabel}
                  </span>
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
