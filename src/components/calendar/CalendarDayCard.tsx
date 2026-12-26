// The picked date in short: Tithi, Nakshatra, sunrise and sunset, festivals and vrats, and what can
// be done with the day. The full Panchang of the day lives on the Panchang page (one tap).
import React from 'react';
import { BookOpen, ChevronRight, Moon, Star, Sun, Sunset } from 'lucide-react';
import { useI18n } from '../../localization/i18n';
import type { DayPanjika } from '../../types/panjika';
import type { DynamicOdiaDayInfo } from '../../core/panjika/odia_calendar_engine';
import type { MonthlyVrat } from '../../core/panjika/monthlyVrats';
import { isVratFestival } from '../../core/panjika/monthlyVrats';
import type { EkadashiParana } from '../../core/panjika/ekadashiParana';
import { ParanaLine } from '../common/ParanaLine';
import { limbUntilLabel } from '../home/LimbProgressTile';
import { TwinkleStars } from '../common/TwinkleStars';
import { LunarSphereMini3D } from './CelestialPanchangaStage3D';
import { festName, festNote, isGovtHoliday, MONTH_NAMES, pickTri, solarDateLine } from './calendarShared';

/** "Today", "Tomorrow", "in 5 days", "5 days ago". */
export function awayLabel(language: 'or' | 'hi' | 'en', n: (v: number | string) => string, days: number): string {
  const L = (or: string, hi: string, en: string) => pickTri(language, or, hi, en);
  if (days === 0) return L('ଆଜି', 'आज', 'Today');
  if (days === 1) return L('ଆସନ୍ତାକାଲି', 'कल', 'Tomorrow');
  if (days === -1) return L('ଗତକାଲି', 'बीता कल', 'Yesterday');
  return days > 0
    ? L(`${n(days)} ଦିନ ପରେ`, `${n(days)} दिन बाद`, `in ${days} days`)
    : L(`${n(-days)} ଦିନ ପୂର୍ବେ`, `${n(-days)} दिन पहले`, `${-days} days ago`);
}

export const DayTag: React.FC<{ tone: 'bad' | 'info' | 'good' | 'accent'; children: React.ReactNode }> = ({ tone, children }) => (
  <span
    className={`inline-block rounded-full px-2 py-0.5 text-xs font-semibold leading-snug ${
      tone === 'bad' ? 'bg-dj-bad/15 text-dj-bad' : tone === 'info' ? 'bg-dj-info/15 text-dj-info' : tone === 'good' ? 'bg-dj-good/15 text-dj-good' : 'bg-dj-accent/15 text-dj-accent'
    }`}
  >
    {children}
  </span>
);

interface Props {
  day: DynamicOdiaDayInfo;
  vrats: MonthlyVrat[];
  /** Parana of the Ekadashi fast, on an Ekadashi day. */
  parana?: EkadashiParana | null;
  /** Panchang to show: at this moment for today after sunrise, otherwise at sunrise. */
  panjika: DayPanjika;
  /** Now, only while the picked date is today. */
  nowMs?: number;
  daysAway: number;
  isOdisha: boolean;
  onFullPanchang: () => void;
  onMoon: () => void;
}

export const CalendarDayCard: React.FC<Props> = (p) => {
  const { language, formatNumber, formatTime, tTithiFromKey, tNakshatra, tVaara } = useI18n();
  const L = (or: string, hi: string, en: string) => pickTri(language, or, hi, en);
  const { day, panjika } = p;
  const solar = solarDateLine(day, p.isOdisha, language, formatNumber);
  const lunar = day.lunarMonthName[language];
  const govt = isGovtHoliday(day);
  const times = [
    { id: 'sunrise', icon: <Sun className="h-4 w-4 text-dj-accent" aria-hidden="true" />, name: L('ସୂର୍ଯ୍ୟୋଦୟ', 'सूर्योदय', 'Sunrise'), value: formatTime(day.panjika.sunrise) },
    { id: 'sunset', icon: <Sunset className="h-4 w-4 text-dj-accent-2" aria-hidden="true" />, name: L('ସୂର୍ଯ୍ୟାସ୍ତ', 'सूर्यास्त', 'Sunset'), value: formatTime(day.panjika.sunset) },
  ];

  return (
    <section data-testid="calendar-day-card" aria-live="polite" className="dj-gloss rounded-3xl border border-dj-line bg-dj-surface p-3.5 text-dj-text sm:p-5">
      <div className="flex items-start gap-3">
        <div className="flex w-[4.5rem] shrink-0 flex-col items-center rounded-2xl bg-dj-accent px-1 py-2 text-dj-on-accent">
          <span className="text-3xl font-bold leading-none tabular-nums">{formatNumber(day.dayOfMonth)}</span>
          <span className="mt-1 max-w-full break-words text-center text-xs font-semibold leading-tight">{MONTH_NAMES[language][day.gregorianMonth]}</span>
        </div>
        <div className="min-w-0 flex-1">
          <h3 data-testid="calendar-day-title" className="flex flex-wrap items-center gap-x-2 gap-y-1 text-lg font-bold leading-tight">
            {tVaara(day.panjika.vaara)}
            <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${p.daysAway === 0 ? 'bg-dj-good/15 text-dj-good' : 'bg-dj-surface-2 text-dj-muted'}`}>
              {awayLabel(language, formatNumber, p.daysAway)}
            </span>
            <TwinkleStars seed={41} />
          </h3>
          <p className="mt-0.5 text-sm leading-snug text-dj-muted">{[solar, lunar].filter(Boolean).join(' · ')}</p>
        </div>
      </div>

      <div className="mt-3 flex items-center gap-3 rounded-2xl bg-dj-surface-2 p-2.5">
        <button
          type="button"
          data-testid="calendar-day-moon"
          onClick={p.onMoon}
          aria-label={L('ଚନ୍ଦ୍ରକୁ 3D ରେ ଦେଖନ୍ତୁ', 'चंद्रमा को 3D में देखें', 'See the Moon in 3D')}
          className="dj-stage flex h-16 w-16 shrink-0 flex-col items-center justify-center overflow-hidden rounded-2xl cursor-pointer active:scale-95"
        >
          <LunarSphereMini3D moonPhase={panjika.moonPhase} isShukla={panjika.tithi.paksha === 'Shukla'} size={40} isHighlighted />
          <span className="text-[0.6875rem] font-semibold leading-none text-amber-200">3D</span>
        </button>
        <dl className="min-w-0 flex-1 space-y-1.5 text-sm leading-snug">
          <div>
            <dt className="sr-only">{L('ତିଥି', 'तिथि', 'Tithi')}</dt>
            <dd>
              <Moon className="inline h-4 w-4 -mt-0.5 text-dj-accent" aria-hidden="true" />{' '}
              <span className="text-base font-semibold" data-testid="calendar-day-tithi">{tTithiFromKey(panjika.tithi.nameKey)}</span>{' '}
              <span className="text-dj-muted">{limbUntilLabel(language, formatTime, panjika.tithi, p.nowMs)}</span>
              {/* The date box names the Tithi of sunrise: say so when another one runs now */}
              {panjika.tithi.nameKey !== day.panjika.tithi.nameKey && (
                <span data-testid="calendar-day-sunrise-tithi" className="mt-0.5 block text-xs text-dj-muted">
                  {L(
                    `ସୂର୍ଯ୍ୟୋଦୟରେ: ${tTithiFromKey(day.panjika.tithi.nameKey)}। କ୍ୟାଲେଣ୍ଡରରେ ଏହି ତିଥି ଲେଖା ଅଛି।`,
                    `सूर्योदय पर: ${tTithiFromKey(day.panjika.tithi.nameKey)}। कैलेंडर में यही तिथि लिखी है।`,
                    `At sunrise: ${tTithiFromKey(day.panjika.tithi.nameKey)}, the Tithi written in the calendar.`
                  )}
                </span>
              )}
            </dd>
          </div>
          <div>
            <dt className="sr-only">{L('ନକ୍ଷତ୍ର', 'नक्षत्र', 'Nakshatra')}</dt>
            <dd>
              <Star className="inline h-4 w-4 -mt-0.5 text-dj-accent" aria-hidden="true" />{' '}
              <span className="text-base font-semibold">{tNakshatra(panjika.nakshatra.nameKey)}</span>{' '}
              <span className="text-dj-muted">{limbUntilLabel(language, formatTime, panjika.nakshatra, p.nowMs)}</span>
            </dd>
          </div>
        </dl>
      </div>

      <dl className="mt-2 grid grid-cols-2 gap-2 text-sm">
        {times.map((t) => (
          <div key={t.id} className="rounded-2xl bg-dj-surface-2 px-2.5 py-2">
            <dt className="flex items-center gap-1.5 text-xs font-semibold text-dj-muted">{t.icon}{t.name}</dt>
            <dd className="mt-0.5 text-base font-semibold tabular-nums">{t.value}</dd>
          </div>
        ))}
      </dl>

      {(day.festivals.length > 0 || p.vrats.length > 0 || (p.isOdisha && day.jagannathBesha) || day.isSecondOrFourthSaturday) && (
        <ul data-testid="calendar-day-parva" className="mt-2 space-y-2">
          {day.festivals.map((f) => (
            <li key={f.id} className="rounded-2xl border border-dj-accent/40 bg-dj-accent/10 px-3 py-2">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="text-base font-semibold leading-snug break-words">{festName(f, language)}</span>
                {isVratFestival(f) && <DayTag tone="accent">{L('ବ୍ରତ', 'व्रत', 'Vrat')}</DayTag>}
                {f.isGovernmentHoliday && <DayTag tone="bad">{L('ସରକାରୀ ଛୁଟି', 'सरकारी छुट्टी', 'Govt holiday')}</DayTag>}
              </div>
              {festNote(f, language) && <p className="mt-0.5 whitespace-pre-line text-sm leading-snug text-dj-muted">{festNote(f, language)}</p>}
            </li>
          ))}
          {p.parana && (
            <li className="rounded-2xl bg-dj-good/10 px-3 py-2">
              <ParanaLine parana={p.parana} testId="calendar-day-parana" />
            </li>
          )}
          {p.vrats.map((v) => (
            <li key={v.id} className="rounded-2xl bg-dj-surface-2 px-3 py-2">
              <span className="text-base font-semibold leading-snug">{v.name[language]}</span>
              <p className="text-sm leading-snug text-dj-muted">
                {v.note[language]}
                {v.moonrise && ` · ${L('ଚନ୍ଦ୍ରୋଦୟ', 'चंद्रोदय', 'Moonrise')} ${formatTime(v.moonrise)}`}
              </p>
            </li>
          ))}
          {p.isOdisha && day.jagannathBesha && (
            <li className="rounded-2xl bg-dj-surface-2 px-3 py-2">
              <DayTag tone="accent">{L('ଶ୍ରୀମନ୍ଦିର ବେଶ', 'श्रीमंदिर वेश', 'Srimandir Besha')}</DayTag>{' '}
              <span className="text-base font-semibold leading-snug">{day.jagannathBesha[language]}</span>
            </li>
          )}
          {!govt && day.isSecondOrFourthSaturday && (
            <li className="px-1">
              <DayTag tone="info">{day.bankHolidayReason?.[language] || L('ବ୍ୟାଙ୍କ ଛୁଟି', 'बैंक छुट्टी', 'Bank holiday')}</DayTag>
            </li>
          )}
        </ul>
      )}

      <button
        type="button"
        data-testid="calendar-full-panchang"
        onClick={p.onFullPanchang}
        className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl bg-dj-accent px-3 min-h-[3rem] text-base font-semibold text-dj-on-accent cursor-pointer active:scale-[0.99]"
      >
        <BookOpen className="h-5 w-5" aria-hidden="true" />
        {p.daysAway === 0 ? L('ଆଜିର ପୂରା ପାଞ୍ଜି', 'आज का पूरा पंचांग', 'Full Panchang of today') : L('ଏହି ଦିନର ପୂରା ପାଞ୍ଜି', 'इस दिन का पूरा पंचांग', 'Full Panchang of this day')}
        <ChevronRight className="h-5 w-5" aria-hidden="true" />
      </button>
    </section>
  );
};
