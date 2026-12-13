// ============================================================================
//  UPCOMING FESTIVALS — scanner for the next festival days (poster studio; one per day).
//  The list on the Panchang page is FestivalVratList.tsx.
//  Uses the canonical `calculateOdiaCalendarDay` engine (76 authentic Odisha
//  festivals, Ekadashis, Sankrantis & Jatras) for the selected location & edition.
// ============================================================================
import { calculateOdiaCalendarDay } from '../../core/panjika/odia_calendar_engine';
import { addCivilDays, civilDate, getIstCivilDateParts } from '../../core/astronomy/istTime';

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
