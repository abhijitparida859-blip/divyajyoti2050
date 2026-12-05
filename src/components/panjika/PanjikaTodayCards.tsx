// ============================================================================
//  AAJ (TODAY) OVERVIEW CARDS — phone-first, theme-aware (dj-* tokens)
//  • Now card: live Choghadiya + Rahu Kaal status
//  • Shubh / Ashubh timings list with live status
//  • My Rashifal summary (12-Rashi Chandrabala engine)
//  • Next festivals preview
//  All text uses rem sizes so the user's text-size setting applies.
// ============================================================================
import React from 'react';
import {
  ChevronRight,
  CircleCheck,
  Flame,
  Navigation,
  ShieldAlert,
  Star,
  TriangleAlert,
} from 'lucide-react';
import type { Language } from '../../localization/i18n';
import {
  CHOGHADIYA_NAME_TR,
  CHOGHADIYA_QUALITY,
  type ChoghadiyaClockSlot,
  type ChoghadiyaQuality,
} from '../home/choghadiyaClock';
import { toClockLabel } from '../home/divineTime';
import {
  computeDailyRashiReading,
  hasSavedUserRashi,
  loadSavedUserRashiIndex,
  type DailyRashiAstroContext,
} from '../../core/panjika/dailyRashiEngine';

type Tr = { or: string; hi: string; en: string };
const pick = (language: Language, t: Tr) => (language === 'or' ? t.or : language === 'hi' ? t.hi : t.en);

/** "05:40 AM" style label from IST minutes after midnight. */
export function istMinutesToClock(totalMin: number): string {
  const m = ((Math.round(totalMin) % 1440) + 1440) % 1440;
  const h24 = Math.floor(m / 60);
  const period = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${String(h12).padStart(2, '0')}:${String(m % 60).padStart(2, '0')} ${period}`;
}

export type WindowStatus = 'live' | 'done' | 'upcoming';

/** Status of an IST minute window [start, end) relative to now (handles windows crossing midnight). */
export function getWindowStatus(startMin: number, endMin: number, nowMin: number): WindowStatus {
  if (startMin <= endMin) {
    if (nowMin >= startMin && nowMin < endMin) return 'live';
    return nowMin >= endMin ? 'done' : 'upcoming';
  }
  // crosses midnight (e.g. 11:40 PM – 12:25 AM)
  if (nowMin >= startMin || nowMin < endMin) return 'live';
  return 'upcoming';
}

function formatRemaining(language: Language, formatNumber: (n: number | string) => string, totalSec: number): string {
  const mins = Math.max(1, Math.ceil(totalSec / 60));
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h > 0) {
    return pick(language, {
      or: `${formatNumber(h)} ଘଣ୍ଟା ${formatNumber(m)} ମିନିଟ୍ ବାକି`,
      hi: `${formatNumber(h)} घं ${formatNumber(m)} मि बाकी`,
      en: `${h} h ${m} min left`,
    });
  }
  return pick(language, {
    or: `${formatNumber(m)} ମିନିଟ୍ ବାକି`,
    hi: `${formatNumber(m)} मिनट बाकी`,
    en: `${m} min left`,
  });
}

const QUALITY_TEXT: Record<ChoghadiyaQuality, Tr> = {
  good: {
    or: 'ଶୁଭ ସମୟ — ନୂଆ କାମ ଆରମ୍ଭ କରିପାରିବେ',
    hi: 'शुभ समय — नया काम शुरू कर सकते हैं',
    en: 'Good time — fine to start new work',
  },
  travel: {
    or: 'ମଧ୍ୟମ ସମୟ — ଯାତ୍ରା ପାଇଁ ଠିକ୍',
    hi: 'मध्यम समय — यात्रा के लिए ठीक',
    en: 'Neutral — fine for travel',
  },
  bad: {
    or: 'ଅଶୁଭ ସମୟ — ନୂଆ କାମ ଟାଳନ୍ତୁ',
    hi: 'अशुभ समय — नया काम टालें',
    en: 'Inauspicious — postpone new work',
  },
};

const QUALITY_STYLE: Record<ChoghadiyaQuality, { ring: string; icon: React.ReactNode; bar: string }> = {
  good: {
    ring: 'bg-emerald-500/15 text-emerald-500',
    icon: <CircleCheck className="w-6 h-6" aria-hidden="true" />,
    bar: 'bg-emerald-500',
  },
  travel: {
    ring: 'bg-sky-500/15 text-sky-500',
    icon: <Navigation className="w-6 h-6" aria-hidden="true" />,
    bar: 'bg-sky-500',
  },
  bad: {
    ring: 'bg-rose-500/15 text-rose-500',
    icon: <TriangleAlert className="w-6 h-6" aria-hidden="true" />,
    bar: 'bg-rose-500',
  },
};

const cardCls = 'rounded-3xl border border-dj-line bg-dj-surface text-dj-text p-4 sm:p-5';

const SeeAllButton: React.FC<{ label: string; onClick: () => void; testId?: string }> = ({ label, onClick, testId }) => (
  <button
    type="button"
    data-testid={testId}
    onClick={onClick}
    className="shrink-0 inline-flex items-center gap-0.5 rounded-full px-3 min-h-[2.75rem] text-sm font-semibold text-dj-accent hover:bg-dj-surface-2 cursor-pointer active:scale-95"
  >
    <span>{label}</span>
    <ChevronRight className="w-4 h-4" aria-hidden="true" />
  </button>
);

// ─────────────────────────────────────────────────────────────────────────────
// 1. NOW card
// ─────────────────────────────────────────────────────────────────────────────
interface NowCardProps {
  language: Language;
  formatNumber: (n: number | string) => string;
  formatTime: (s: string) => string;
  slot: ChoghadiyaClockSlot;
  nowLabel: string;
  nowIstMinutes: number;
  rahu?: { window: string; startMin: number; endMin: number };
  onOpenTimings: () => void;
}

export const PanjikaNowCard: React.FC<NowCardProps> = ({
  language,
  formatNumber,
  formatTime,
  slot,
  nowLabel,
  nowIstMinutes,
  rahu,
  onOpenTimings,
}) => {
  const q: ChoghadiyaQuality = CHOGHADIYA_QUALITY[slot.name] || 'travel';
  const st = QUALITY_STYLE[q];
  const rahuStatus = rahu ? getWindowStatus(rahu.startMin, rahu.endMin, nowIstMinutes) : null;

  return (
    <section data-testid="panjika-now-card" className={cardCls} aria-live="polite">
      <div className="flex flex-wrap items-center justify-between gap-x-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="relative flex h-2.5 w-2.5 shrink-0" aria-hidden="true">
            <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-60 animate-ping" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
          </span>
          <h3 className="text-base font-semibold">
            {pick(language, { or: 'ବର୍ତ୍ତମାନ', hi: 'अभी', en: 'Right now' })}
            <span className="text-dj-muted font-normal"> · {nowLabel}</span>
          </h3>
        </div>
        <SeeAllButton
          testId="panjika-now-see-all"
          label={pick(language, { or: 'ସବୁ ମୁହୂର୍ତ୍ତ', hi: 'सभी मुहूर्त', en: 'All timings' })}
          onClick={onOpenTimings}
        />
      </div>

      <div className="mt-3 flex items-start gap-3">
        <div className={`w-12 h-12 shrink-0 rounded-2xl flex items-center justify-center ${st.ring}`}>{st.icon}</div>
        <div className="min-w-0 flex-1">
          <div className="text-lg font-semibold leading-snug">{pick(language, CHOGHADIYA_NAME_TR[slot.name] || { or: slot.name, hi: slot.name, en: slot.name })}</div>
          <div className="text-sm text-dj-muted leading-snug">{pick(language, QUALITY_TEXT[q])}</div>
          <div className="mt-1 text-sm font-medium tabular-nums">
            {formatTime(toClockLabel(slot.start))} – {formatTime(toClockLabel(slot.end))}
            <span className="text-dj-muted font-normal"> · {formatRemaining(language, formatNumber, slot.remainingSec)}</span>
          </div>
          <div className="mt-2 h-1.5 w-full rounded-full bg-dj-surface-2 overflow-hidden" aria-hidden="true">
            <div className={`h-full rounded-full ${st.bar}`} style={{ width: `${Math.max(4, slot.progressPct)}%` }} />
          </div>
        </div>
      </div>

      {rahu && rahuStatus && (
        <div
          data-testid="panjika-now-rahu"
          className={`mt-3 flex items-start gap-2.5 rounded-2xl px-3 py-2.5 text-sm ${
            rahuStatus === 'live' ? 'bg-rose-500/15 text-dj-text' : 'bg-dj-surface-2 text-dj-text'
          }`}
        >
          <ShieldAlert
            className={`w-5 h-5 shrink-0 mt-0.5 ${rahuStatus === 'live' ? 'text-rose-500' : 'text-dj-muted'}`}
            aria-hidden="true"
          />
          <span className="leading-snug">
            {rahuStatus === 'live'
              ? pick(language, {
                  or: `ରାହୁ କାଳ ଚାଲିଛି — ${formatTime(istMinutesToClock(rahu.endMin))} ପର୍ଯ୍ୟନ୍ତ ନୂଆ କାମ ଟାଳନ୍ତୁ`,
                  hi: `राहु काल चल रहा है — ${formatTime(istMinutesToClock(rahu.endMin))} तक नया काम टालें`,
                  en: `Rahu Kaal is on — avoid new work until ${formatTime(istMinutesToClock(rahu.endMin))}`,
                })
              : rahuStatus === 'upcoming'
                ? pick(language, {
                    or: `ଆଜି ରାହୁ କାଳ: ${rahu.window}`,
                    hi: `आज राहु काल: ${rahu.window}`,
                    en: `Rahu Kaal today: ${rahu.window}`,
                  })
                : pick(language, {
                    or: `ଆଜିର ରାହୁ କାଳ ସରିଗଲା (${rahu.window})`,
                    hi: `आज का राहु काल बीत गया (${rahu.window})`,
                    en: `Today's Rahu Kaal is over (${rahu.window})`,
                  })}
          </span>
        </div>
      )}
    </section>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// 2. Shubh / Ashubh timings list
// ─────────────────────────────────────────────────────────────────────────────
export interface TimingItem {
  key: string;
  label: string;
  window: string;
  tone: 'good' | 'bad' | 'neutral';
  note?: string;
  startMin?: number;
  endMin?: number;
}

interface ShubhAshubhProps {
  language: Language;
  items: TimingItem[];
  isViewingToday: boolean;
  nowIstMinutes: number;
  onSeeAll: () => void;
}

export const PanjikaShubhAshubhCard: React.FC<ShubhAshubhProps> = ({
  language,
  items,
  isViewingToday,
  nowIstMinutes,
  onSeeAll,
}) => (
  <section data-testid="panjika-shubh-ashubh-card" className={cardCls}>
    <div className="flex items-center justify-between gap-2">
      <h3 className="text-base font-semibold">
        {pick(language, { or: 'ଶୁଭ ଓ ଅଶୁଭ ସମୟ', hi: 'शुभ व अशुभ समय', en: 'Good & bad times' })}
      </h3>
      <SeeAllButton
        testId="panjika-shubh-see-all"
        label={pick(language, { or: 'ସବୁ', hi: 'सभी', en: 'All' })}
        onClick={onSeeAll}
      />
    </div>
    <ul className="mt-2 divide-y divide-dj-line">
      {items.map((it) => {
        const status =
          isViewingToday && typeof it.startMin === 'number' && typeof it.endMin === 'number'
            ? getWindowStatus(it.startMin, it.endMin, nowIstMinutes)
            : null;
        const dot =
          it.tone === 'good' ? 'bg-emerald-500' : it.tone === 'bad' ? 'bg-rose-500' : 'bg-dj-muted';
        return (
          <li key={it.key} data-testid={`panjika-timing-${it.key}`} className="flex items-center gap-3 py-2.5 min-h-[3rem]">
            <span className={`w-2.5 h-2.5 shrink-0 rounded-full ${dot}`} aria-hidden="true" />
            <div className={`min-w-0 flex-1 ${status === 'done' ? 'opacity-60' : ''}`}>
              <div className="text-base font-medium leading-snug">{it.label}</div>
              <div className="text-sm text-dj-muted tabular-nums leading-snug">{it.window}</div>
              {it.note && <div className="text-xs text-dj-muted leading-snug mt-0.5">{it.note}</div>}
            </div>
            {status === 'live' && (
              <span
                className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${
                  it.tone === 'bad' ? 'bg-rose-500/15 text-rose-600' : 'bg-emerald-500/15 text-emerald-600'
                }`}
              >
                {pick(language, { or: 'ଏବେ ଚାଲିଛି', hi: 'अभी चल रहा', en: 'Now' })}
              </span>
            )}
            {status === 'done' && (
              <span className="shrink-0 text-xs text-dj-muted">
                {pick(language, { or: 'ସରିଗଲା', hi: 'बीत गया', en: 'Over' })}
              </span>
            )}
          </li>
        );
      })}
    </ul>
  </section>
);

// ─────────────────────────────────────────────────────────────────────────────
// 3. My Rashifal summary
// ─────────────────────────────────────────────────────────────────────────────
interface MyRashiProps {
  language: Language;
  formatNumber: (n: number | string) => string;
  chandraRashiIndex: number;
  tithiNumber: number;
  astroContext?: DailyRashiAstroContext;
  onOpen: () => void;
}

export const PanjikaMyRashiCard: React.FC<MyRashiProps> = ({
  language,
  formatNumber,
  chandraRashiIndex,
  tithiNumber,
  astroContext,
  onOpen,
}) => {
  // Read on every render so a Rashi picked in the Rashifal section shows up immediately.
  const hasRashi = hasSavedUserRashi();
  const reading = computeDailyRashiReading(loadSavedUserRashiIndex(), chandraRashiIndex, tithiNumber, astroContext);
  const bar =
    reading.tone === 'shubha' ? 'bg-emerald-500' : reading.tone === 'madhyama' ? 'bg-amber-500' : 'bg-rose-500';

  return (
    <section data-testid="panjika-my-rashi-card" className={cardCls}>
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-base font-semibold flex items-center gap-2">
          <Star className="w-5 h-5 text-dj-accent" aria-hidden="true" />
          {pick(language, { or: 'ମୋ ରାଶିଫଳ', hi: 'मेरा राशिफल', en: 'My Rashifal' })}
        </h3>
        <SeeAllButton
          testId="panjika-rashi-see-all"
          label={
            hasRashi
              ? pick(language, { or: 'ପୂରା ପଢ଼ନ୍ତୁ', hi: 'पूरा पढ़ें', en: 'Read more' })
              : pick(language, { or: 'ରାଶି ବାଛନ୍ତୁ', hi: 'राशि चुनें', en: 'Pick Rashi' })
          }
          onClick={onOpen}
        />
      </div>

      {hasRashi ? (
        <div className="mt-2 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-lg font-semibold">{reading.rashi.name[language]}</span>
            <span className="text-sm font-semibold tabular-nums">
              {formatNumber(reading.score)}/{formatNumber(100)}
            </span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-dj-surface-2 overflow-hidden" aria-hidden="true">
            <div className={`h-full rounded-full ${bar}`} style={{ width: `${reading.score}%` }} />
          </div>
          <p className="text-sm leading-relaxed">{reading.headline[language]}</p>
          <p className="text-xs text-dj-muted">{reading.statusBadge[language]}</p>
        </div>
      ) : (
        <p className="mt-2 text-sm text-dj-muted leading-relaxed">
          {pick(language, {
            or: 'ଆପଣଙ୍କ ରାଶି ବାଛନ୍ତୁ — ପ୍ରତିଦିନର ରାଶିଫଳ ଏଠାରେ ଦେଖାଯିବ।',
            hi: 'अपनी राशि चुनें — रोज़ का राशिफल यहीं दिखेगा।',
            en: 'Pick your Rashi — your daily reading will show here.',
          })}
        </p>
      )}
    </section>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// 4. Next festivals preview
// ─────────────────────────────────────────────────────────────────────────────
export interface FestivalPreviewItem {
  iso: string;
  title: string;
  dateLabel: string;
  daysAway: number;
  isHoliday: boolean;
}

interface NextFestivalsProps {
  language: Language;
  formatNumber: (n: number | string) => string;
  items: FestivalPreviewItem[] | null;
  fromToday: boolean;
  onSeeAll: () => void;
  onSelectDate: (iso: string) => void;
}

export const PanjikaNextFestivalsCard: React.FC<NextFestivalsProps> = ({
  language,
  formatNumber,
  items,
  fromToday,
  onSeeAll,
  onSelectDate,
}) => {
  if (items && items.length === 0) return null;
  const awayLabel = (n: number) =>
    n === 1 && fromToday
      ? pick(language, { or: 'କାଲି', hi: 'कल', en: 'Tomorrow' })
      : pick(language, {
          or: `${formatNumber(n)} ଦିନ ପରେ`,
          hi: `${formatNumber(n)} दिन बाद`,
          en: `in ${n} days`,
        });

  return (
    <section data-testid="panjika-next-festivals-card" className={cardCls}>
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-base font-semibold flex items-center gap-2">
          <Flame className="w-5 h-5 text-dj-accent" aria-hidden="true" />
          {pick(language, { or: 'ଆଗାମୀ ପର୍ବ', hi: 'आगामी पर्व', en: 'Coming festivals' })}
        </h3>
        <SeeAllButton
          testId="panjika-festivals-see-all"
          label={pick(language, { or: 'ସବୁ', hi: 'सभी', en: 'All' })}
          onClick={onSeeAll}
        />
      </div>
      {!items ? (
        <div className="mt-2 space-y-2" aria-hidden="true">
          <div className="h-12 rounded-2xl bg-dj-surface-2 animate-pulse" />
          <div className="h-12 rounded-2xl bg-dj-surface-2 animate-pulse" />
        </div>
      ) : (
        <ul className="mt-2 space-y-2">
          {items.map((f) => (
            <li key={`${f.iso}-${f.title}`}>
              <button
                type="button"
                onClick={() => onSelectDate(f.iso)}
                className="w-full text-left flex items-center gap-3 rounded-2xl bg-dj-surface-2 px-3 py-2.5 min-h-[3rem] hover:bg-dj-line cursor-pointer active:scale-[0.99]"
              >
                <div className="min-w-0 flex-1">
                  <div className="text-base font-medium leading-snug">{f.title}</div>
                  <div className="text-sm text-dj-muted leading-snug">
                    {f.dateLabel} · {awayLabel(f.daysAway)}
                  </div>
                </div>
                {f.isHoliday && (
                  <span className="shrink-0 rounded-full bg-dj-accent/15 text-dj-accent px-2.5 py-1 text-xs font-semibold">
                    {pick(language, { or: 'ଛୁଟି', hi: 'छुट्टी', en: 'Holiday' })}
                  </span>
                )}
                <ChevronRight className="w-4 h-4 shrink-0 text-dj-muted" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};
