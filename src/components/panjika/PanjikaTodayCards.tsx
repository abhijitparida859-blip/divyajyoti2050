// ============================================================================
//  AAJ (TODAY) OVERVIEW CARDS — phone-first, theme-aware (dj-* tokens)
//  • Now card: live Choghadiya, next good time + Rahu Kaal status
//  • Shubh / Ashubh timings list with live status (live → upcoming → over)
//  • Rules of the day (vrat, Rahu Kaal, Dishashool, Bhadra, food rule); directions: YatraDishaCard.tsx
//  • My Rashifal summary (12-Rashi Chandrabala engine) with an inline Rashi picker
//  • Next festivals preview
//  • Panchang book card (opens the page-turn reader / PDF)
//  Cards carry .dj-gloss (glossy sheen) and small TwinkleStars beside their titles.
//  All text uses rem sizes so the user's text-size setting applies.
// ============================================================================
import React, { useState } from 'react';
import {
  BookOpen,
  Check,
  ChevronDown,
  ChevronRight,
  CircleCheck,
  Download,
  Navigation,
  ShieldAlert,
  Sparkles,
  TriangleAlert,
  Utensils,
} from 'lucide-react';
import type { Language } from '../../localization/i18n';
import {
  CHOGHADIYA_NAME_TR,
  CHOGHADIYA_QUALITY,
  type ChoghadiyaClockSlot,
  type ChoghadiyaQuality,
} from '../home/choghadiyaClock';
import { toClockLabel } from '../home/divineTime';
import { timeRange } from '../../core/ui/timeRange';
import { KeepTaskButton } from '../common/KeepTaskButton';
import {
  TWELVE_RASHIS,
  computeDailyRashiReading,
  hasSavedUserRashi,
  loadSavedUserRashiIndex,
  saveUserRashiIndex,
  type DailyRashiAstroContext,
} from '../../core/panjika/dailyRashiEngine';
import { BottomSheet } from '../ui/BottomSheet';
import { TwinkleStars } from '../common/TwinkleStars';
import { DayRibbon, type RibbonPart } from './dayRibbon';
import { SevaBadge, SevaIcon } from '../layout/SevaIcons';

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
    ring: 'bg-dj-good/15 text-dj-good',
    icon: <CircleCheck className="w-6 h-6" aria-hidden="true" />,
    bar: 'bg-dj-good',
  },
  travel: {
    ring: 'bg-dj-info/15 text-dj-info',
    icon: <Navigation className="w-6 h-6" aria-hidden="true" />,
    bar: 'bg-dj-info',
  },
  bad: {
    ring: 'bg-dj-bad/15 text-dj-bad',
    icon: <TriangleAlert className="w-6 h-6" aria-hidden="true" />,
    bar: 'bg-dj-bad',
  },
};

const cardCls = 'dj-gloss rounded-3xl border border-dj-line bg-dj-surface text-dj-text p-4 sm:p-5';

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
  /** Yamagandam of the day; the time is not called good while it (or Rahu Kaal) runs. */
  yama?: { window: string; startMin: number; endMin: number };
  /** Next Amrit / Shubh / Labh Choghadiya after the running one. */
  nextShubh?: { name: string; start: Date; end: Date } | null;
  /** Left out on the screen that already lists the timings. */
  onOpenTimings?: () => void;
  /** First screen of the phone: the whole card is one short button. */
  compact?: boolean;
  /** Compact: when the good (or bad) time that runs now ends; the slot's own end when left out. */
  until?: Date;
  /** Compact: the day on one line, under the words. */
  ribbon?: { parts: readonly RibbonPart[]; night: boolean };
}

const QUALITY_BADGE: Record<ChoghadiyaQuality, string> = {
  good: 'bg-dj-good ring-dj-good/20',
  travel: 'bg-dj-info ring-dj-info/20',
  bad: 'bg-dj-bad ring-dj-bad/20',
};
const QUALITY_INK: Record<ChoghadiyaQuality, string> = { good: 'text-dj-good', travel: 'text-dj-info', bad: 'text-dj-bad' };

/** Where a time of the day lies on the ribbon, 0–100. */
const ribbonPlace = (parts: readonly RibbonPart[], t: number) =>
  Math.max(0, Math.min(100, ((t - parts[0].from) / (parts[parts.length - 1].to - parts[0].from)) * 100));

export const PanjikaNowCard: React.FC<NowCardProps> = ({
  language,
  formatNumber,
  formatTime,
  slot,
  nowLabel,
  nowIstMinutes,
  rahu,
  yama,
  nextShubh,
  onOpenTimings,
  compact = false,
  until,
  ribbon,
}) => {
  const rahuStatus = rahu ? getWindowStatus(rahu.startMin, rahu.endMin, nowIstMinutes) : null;
  const yamaLive = !!yama && getWindowStatus(yama.startMin, yama.endMin, nowIstMinutes) === 'live';
  const blocked = rahuStatus === 'live' || yamaLive;
  const q: ChoghadiyaQuality = blocked ? 'bad' : CHOGHADIYA_QUALITY[slot.name] || 'travel';
  const st = QUALITY_STYLE[q];
  const yamaText = yama && yamaLive
    ? pick(language, {
        or: `ଯମଗଣ୍ଡ ଚାଲିଛି — ${formatTime(istMinutesToClock(yama.endMin))} ପର୍ଯ୍ୟନ୍ତ ନୂଆ କାମ ଟାଳନ୍ତୁ`,
        hi: `यमगण्ड चल रहा है — ${formatTime(istMinutesToClock(yama.endMin))} तक नया काम टालें`,
        en: `Yamagandam is on — avoid new work until ${formatTime(istMinutesToClock(yama.endMin))}`,
      })
    : null;

  if (compact) {
    const slotName = pick(language, CHOGHADIYA_NAME_TR[slot.name] || { or: slot.name, hi: slot.name, en: slot.name });
    const end = until ?? slot.end;
    const nowMs = slot.end.getTime() - slot.remainingSec * 1000;
    const endText = formatTime(toClockLabel(end));
    const avoid = ribbon?.parts.find((x) => x.tone === 'avoid' && rahu && Math.abs(((Math.round(x.from / 60000) + 330) % 1440) - rahu.startMin) < 3);
    const rahuAt = avoid && ribbon ? ribbonPlace(ribbon.parts, (avoid.from + avoid.to) / 2) : 50;
    return (
      <button
        type="button"
        data-testid="panjika-now-card"
        data-quality={q}
        onClick={onOpenTimings}
        className="block w-full rounded-2xl text-left text-dj-text cursor-pointer active:scale-[0.99]"
      >
        <span className="flex items-center gap-3">
          <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-dj-surface ring-4 ${QUALITY_BADGE[q]}`}>{st.icon}</span>
          <span className="min-w-0 flex-1">
            <span className={`block text-[1.1875rem] font-bold leading-tight ${QUALITY_INK[q]}`}>
              {pick(language, { or: 'ଏବେ', hi: 'अभी', en: 'Now' })}: {pick(language, QUALITY_TEXT[q]).split(' — ')[0]}
            </span>
            <span className="mt-0.5 block text-sm leading-snug text-dj-muted tabular-nums">
              {rahuStatus === 'live' ? (
                <span data-testid="panjika-now-rahu" className="font-semibold text-dj-bad">
                  {pick(language, { or: 'ରାହୁ କାଳ ଚାଲିଛି', hi: 'राहु काल चल रहा है', en: 'Rahu Kaal is on' })} ·{' '}
                </span>
              ) : yamaLive ? (
                <span data-testid="panjika-now-yama" className="font-semibold text-dj-bad">
                  {pick(language, { or: 'ଯମଗଣ୍ଡ ଚାଲିଛି', hi: 'यमगण्ड चल रहा है', en: 'Yamagandam is on' })} ·{' '}
                </span>
              ) : null}
              <span className="inline-block">
                {ribbon
                  ? pick(language, { or: `${endText} ପର୍ଯ୍ୟନ୍ତ`, hi: `${endText} तक`, en: `until ${endText}` })
                  : slotName}
              </span>{' '}
              <span className="inline-block">({formatRemaining(language, formatNumber, (end.getTime() - nowMs) / 1000)})</span>
            </span>
          </span>
          {nextShubh && (
            <span data-testid="panjika-now-next-shubh" className="block max-w-[38%] shrink-0 text-right leading-tight">
              <span className="block text-xs text-dj-muted">{pick(language, { or: 'ପରବର୍ତ୍ତୀ ଶୁଭ', hi: 'अगला शुभ', en: 'Next good' })}</span>
              <span className="mt-0.5 block text-[0.9375rem] font-bold tabular-nums">{formatTime(toClockLabel(nextShubh.start))}</span>
            </span>
          )}
        </span>
        {rahu && rahuStatus === 'upcoming' && (
          <span
            data-testid="panjika-now-rahu"
            className="relative mt-1 block w-max max-w-full text-[0.8125rem] font-semibold leading-tight text-dj-bad tabular-nums"
            style={ribbon ? { left: `${rahuAt}%`, transform: `translateX(-${rahuAt}%)` } : undefined}
          >
            {pick(language, { or: 'ରାହୁ କାଳ', hi: 'राहु काल', en: 'Rahu Kaal' })} {rahu.window}
          </span>
        )}
        {ribbon && <DayRibbon parts={ribbon.parts} night={ribbon.night} now={nowMs} />}
      </button>
    );
  }

  return (
    <section data-testid="panjika-now-card" className={cardCls} aria-live="polite">
      <div className="flex flex-wrap items-center justify-between gap-x-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="relative flex h-2.5 w-2.5 shrink-0" aria-hidden="true">
            <span className="absolute inline-flex h-full w-full rounded-full bg-dj-good opacity-60 animate-ping" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-dj-good" />
          </span>
          <h3 className="text-base font-semibold">
            {pick(language, { or: 'ବର୍ତ୍ତମାନ', hi: 'अभी', en: 'Right now' })}
            <span className="text-dj-muted font-normal"> · {nowLabel}</span>
          </h3>
        </div>
        {onOpenTimings && (
          <SeeAllButton
            testId="panjika-now-see-all"
            label={pick(language, { or: 'ସବୁ ମୁହୂର୍ତ୍ତ', hi: 'सभी मुहूर्त', en: 'All timings' })}
            onClick={onOpenTimings}
          />
        )}
      </div>

      <div className="mt-3 flex items-start gap-3">
        <div className={`w-12 h-12 shrink-0 rounded-2xl flex items-center justify-center ${st.ring}`}>{st.icon}</div>
        <div className="min-w-0 flex-1">
          <div className="text-lg font-semibold leading-snug">{pick(language, CHOGHADIYA_NAME_TR[slot.name] || { or: slot.name, hi: slot.name, en: slot.name })}</div>
          <div className="text-sm text-dj-muted leading-snug">{pick(language, QUALITY_TEXT[q])}</div>
          <div className="mt-1 text-sm font-medium tabular-nums">
            {timeRange(formatTime(toClockLabel(slot.start)), formatTime(toClockLabel(slot.end)))}
            <span className="text-dj-muted font-normal"> · {formatRemaining(language, formatNumber, slot.remainingSec)}</span>
          </div>
          <div className="mt-2 h-1.5 w-full rounded-full bg-dj-surface-2 overflow-hidden" aria-hidden="true">
            <div className={`h-full rounded-full ${st.bar}`} style={{ width: `${Math.max(4, slot.progressPct)}%` }} />
          </div>
        </div>
      </div>

      {nextShubh && (
        <div
          data-testid="panjika-now-next-shubh"
          className="mt-3 flex items-start gap-2.5 rounded-2xl bg-dj-good/10 px-3 py-2.5 text-sm text-dj-text"
        >
          <Sparkles className="w-5 h-5 shrink-0 mt-0.5 text-dj-good" aria-hidden="true" />
          <span className="leading-snug">
            <span className="font-semibold">
              {pick(language, { or: 'ପରବର୍ତ୍ତୀ ଶୁଭ ସମୟ', hi: 'अगला शुभ समय', en: 'Next good time' })}:
            </span>{' '}
            {pick(language, CHOGHADIYA_NAME_TR[nextShubh.name] || { or: nextShubh.name, hi: nextShubh.name, en: nextShubh.name })}
            <span className="tabular-nums">
              {' · '}
              {timeRange(formatTime(toClockLabel(nextShubh.start)), formatTime(toClockLabel(nextShubh.end)))}
            </span>
          </span>
        </div>
      )}

      {rahu && rahuStatus && (
        <div
          data-testid="panjika-now-rahu"
          className={`mt-2 flex items-start gap-2.5 rounded-2xl px-3 py-2.5 text-sm ${
            rahuStatus === 'live' ? 'bg-dj-bad/15 text-dj-text' : 'bg-dj-surface-2 text-dj-text'
          }`}
        >
          <ShieldAlert
            className={`w-5 h-5 shrink-0 mt-0.5 ${rahuStatus === 'live' ? 'text-dj-bad' : 'text-dj-muted'}`}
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
      {yamaText && (
        <div data-testid="panjika-now-yama" className="mt-2 flex items-start gap-2.5 rounded-2xl bg-dj-bad/15 px-3 py-2.5 text-sm text-dj-text">
          <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5 text-dj-bad" aria-hidden="true" />
          <span className="leading-snug">{yamaText}</span>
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

type AdvWindow = { or: string; hi: string; en: string; startMin: number; endMin: number };
type MuWindow = { start: string; end: string };

/** "05:40 AM" → minutes after midnight (undefined if the text is not a clock). */
function clockTextToMinutes(s: string): number | undefined {
  const m = /(\d{1,2}):(\d{2})\s*(AM|PM)/i.exec(s || '');
  if (!m) return undefined;
  let h = parseInt(m[1], 10) % 12;
  if (m[3].toUpperCase() === 'PM') h += 12;
  return h * 60 + parseInt(m[2], 10);
}

/** Rahu Kaal and Yamaganda, the two times in which nothing new is begun. Minutes after midnight. */
export interface AvoidWindow {
  label: string;
  startMin: number;
  endMin: number;
}
export function avoidWindowsOf(language: Language, adv?: Partial<Record<'rahuKaal' | 'yamaganda', { startMin: number; endMin: number }>>): AvoidWindow[] {
  const out: AvoidWindow[] = [];
  if (adv?.rahuKaal) out.push({ label: pick(language, { or: 'ରାହୁ କାଳ', hi: 'राहु काल', en: 'Rahu Kaal' }), startMin: adv.rahuKaal.startMin, endMin: adv.rahuKaal.endMin });
  if (adv?.yamaganda) out.push({ label: pick(language, { or: 'ଯମଗଣ୍ଡ', hi: 'यमगण्ड', en: 'Yamaganda' }), startMin: adv.yamaganda.startMin, endMin: adv.yamaganda.endMin });
  return out;
}
/** The parts of a window that lie in them. Two minutes of touching edges do not count. */
export function avoidPartsIn(startMin: number | undefined, endMin: number | undefined, avoid: AvoidWindow[]): AvoidWindow[] {
  if (startMin === undefined || endMin === undefined) return [];
  return avoid
    .map((w) => ({ label: w.label, startMin: Math.max(startMin, w.startMin), endMin: Math.min(endMin, w.endMin) }))
    .filter((w) => w.endMin - w.startMin > 2);
}
export const badPartsIn = (w: MuWindow, adv?: Parameters<typeof avoidWindowsOf>[1]) =>
  avoidPartsIn(clockTextToMinutes(w.start), clockTextToMinutes(w.end), avoidWindowsOf('en', adv));

/** "Yamaganda is in it (12:05 – 12:28 PM): leave that part out" under a good time. */
function withAvoidNotes(items: TimingItem[], avoid: AvoidWindow[], language: Language, formatTime: (s: string) => string): TimingItem[] {
  return items.map((it) => {
    const parts = it.tone === 'good' ? avoidPartsIn(it.startMin, it.endMin, avoid) : [];
    if (!parts.length) return it;
    const text = parts
      .map((w) => {
        // Vijaya Muhurta on a Thursday, for one: nothing of it is left, so do not say "that part"
        if (w.startMin <= (it.startMin ?? 0) + 2 && w.endMin >= (it.endMin ?? 0) - 2) {
          return pick(language, {
            or: `ଏହି ପୂରା ସମୟ ${w.label}ରେ ପଡ଼େ, ନୂଆ କାମ ଟାଳନ୍ତୁ`,
            hi: `यह पूरा समय ${w.label} में है, नया काम टालें`,
            en: `All of it is in ${w.label}: start nothing new`,
          });
        }
        const when = timeRange(formatTime(istMinutesToClock(w.startMin)), formatTime(istMinutesToClock(w.endMin)));
        return pick(language, { or: `${when} ${w.label}, ସେତିକି ଛାଡ଼ନ୍ତୁ`, hi: `${when} ${w.label} है, उतना छोड़ दें`, en: `${w.label} ${when}: leave that part out` });
      })
      .join('; ');
    return { ...it, note: it.note ? `${it.note}${language === 'en' ? '.' : '।'} ${text}` : text };
  });
}

/**
 * Shubh / Ashubh list of the day (Abhijit, Vijaya, Rahu, Yamaganda, Gulika).
 * Shared by the Aaj card and the Panchang book so both always show the same windows.
 * Prefers the engine's regional windows (advanceMuhurtas), else the core muhurta windows.
 */
export function buildShubhAshubhItems(args: {
  language: Language;
  adv?: Partial<Record<'abhijit' | 'vijaya' | 'rahuKaal' | 'yamaganda' | 'gulikaKaal', AdvWindow>>;
  mu: { abhijit: MuWindow; rahuKaal: MuWindow; yamaganda: MuWindow; gulika: MuWindow };
  isAbhijitAuspicious: boolean;
  formatTime: (s: string) => string;
}): TimingItem[] {
  const { language, adv, mu, isAbhijitAuspicious, formatTime } = args;
  const fromAdv = (
    key: 'abhijit' | 'vijaya' | 'rahuKaal' | 'yamaganda' | 'gulikaKaal',
    fallback?: MuWindow
  ): { window: string; startMin?: number; endMin?: number } | null => {
    const a = adv?.[key];
    if (a) return { window: a[language], startMin: a.startMin, endMin: a.endMin };
    return fallback
      ? {
          window: timeRange(formatTime(fallback.start), formatTime(fallback.end)),
          startMin: clockTextToMinutes(fallback.start),
          endMin: clockTextToMinutes(fallback.end),
        }
      : null;
  };
  const items: TimingItem[] = [];
  const abhijit = fromAdv('abhijit', mu.abhijit);
  if (abhijit) {
    items.push({
      key: 'abhijit',
      label: pick(language, { or: 'ଅଭିଜିତ୍ ମୁହୂର୍ତ୍ତ', hi: 'अभिजित मुहूर्त', en: 'Abhijit Muhurta' }),
      tone: isAbhijitAuspicious ? 'good' : 'neutral',
      note: isAbhijitAuspicious
        ? undefined
        : pick(language, { or: 'ବୁଧବାରରେ ଶୁଭ ନୁହେଁ', hi: 'बुधवार को शुभ नहीं', en: 'Not auspicious on Wednesday' }),
      ...abhijit,
    });
  }
  const vijaya = fromAdv('vijaya');
  if (vijaya) items.push({ key: 'vijaya', label: pick(language, { or: 'ବିଜୟ ମୁହୂର୍ତ୍ତ', hi: 'विजय मुहूर्त', en: 'Vijaya Muhurta' }), tone: 'good', ...vijaya });
  const rahu = fromAdv('rahuKaal', mu.rahuKaal);
  if (rahu) items.push({ key: 'rahu', label: pick(language, { or: 'ରାହୁ କାଳ', hi: 'राहु काल', en: 'Rahu Kaal' }), tone: 'bad', ...rahu });
  const yama = fromAdv('yamaganda', mu.yamaganda);
  if (yama) items.push({ key: 'yamaganda', label: pick(language, { or: 'ଯମଗଣ୍ଡ', hi: 'यमगण्ड', en: 'Yamaganda' }), tone: 'bad', ...yama });
  const gulika = fromAdv('gulikaKaal', mu.gulika);
  if (gulika) items.push({ key: 'gulika', label: pick(language, { or: 'ଗୁଳିକ କାଳ', hi: 'गुलिक काल', en: 'Gulika Kaal' }), tone: 'bad', ...gulika });
  return withAvoidNotes(items, avoidWindowsOf(language, avoidOf(items)), language, formatTime);
}
const avoidOf = (items: TimingItem[]) => {
  const w = (key: string) => {
    const i = items.find((x) => x.key === key);
    return i?.startMin !== undefined && i.endMin !== undefined ? { startMin: i.startMin, endMin: i.endMin } : undefined;
  };
  return { rahuKaal: w('rahu'), yamaganda: w('yamaganda') };
};

/**
 * Everything on the "Good & bad times" screen: the list above plus Brahma Muhurta, Godhuli and,
 * in Odisha, Kala Bela (Saturday has two) and Vara Bela.
 */
export function buildAllTimings(args: {
  items: TimingItem[];
  language: Language;
  adv?: {
    brahmaMuhurta: AdvWindow;
    godhuli: AdvWindow;
    kalaBela: AdvWindow & { windows: { startMin: number; endMin: number }[] };
    varaBela: AdvWindow;
  };
  isOdishaState: boolean;
  formatTime: (s: string) => string;
}): TimingItem[] {
  const { items, language, adv, isOdishaState, formatTime } = args;
  if (!adv) return items;
  const one = (key: string, label: string, tone: TimingItem['tone'], w: AdvWindow, note?: string): TimingItem => ({
    key, label, tone, note, window: w[language], startMin: w.startMin, endMin: w.endMin,
  });
  const avoid = avoidWindowsOf(language, avoidOf(items));
  const out = [
    one('brahma', pick(language, { or: 'ବ୍ରହ୍ମ ମୁହୂର୍ତ୍ତ', hi: 'ब्रह्म मुहूर्त', en: 'Brahma Muhurta' }), 'good', adv.brahmaMuhurta,
      pick(language, { or: 'ପୂଜା, ଧ୍ୟାନ ଓ ପଢ଼ା ପାଇଁ', hi: 'पूजा, ध्यान और पढ़ाई के लिए', en: 'For worship, meditation and study' })),
    ...items,
    one('godhuli', pick(language, { or: 'ଗୋଧୂଳି ମୁହୂର୍ତ୍ତ', hi: 'गोधूलि मुहूर्त', en: 'Godhuli Muhurta' }), 'good', adv.godhuli,
      pick(language, { or: 'ସନ୍ଧ୍ୟା ଆଳତି ଓ ଦୀପ ପାଇଁ', hi: 'संध्या आरती और दीप के लिए', en: 'For evening aarti and lamps' })),
  ];
  if (isOdishaState) {
    adv.kalaBela.windows.forEach((w, i) =>
      out.push({
        key: i ? `kalabela${i + 1}` : 'kalabela',
        label: pick(language, { or: 'କାଳ ବେଳା', hi: 'काल बेला', en: 'Kala Bela' }),
        tone: 'bad',
        window: timeRange(formatTime(istMinutesToClock(w.startMin)), formatTime(istMinutesToClock(w.endMin))),
        startMin: w.startMin,
        endMin: w.endMin,
      })
    );
    out.push(one('varabela', pick(language, { or: 'ବାର ବେଳା', hi: 'वार बेला', en: 'Vara Bela' }), 'bad', adv.varaBela));
  }
  // the items handed in carry their notes already
  const noted = out.map((it) => (it.key === 'brahma' || it.key === 'godhuli' ? withAvoidNotes([it], avoid, language, formatTime)[0] : it));
  return noted.sort((a, b) => (a.startMin ?? 0) - (b.startMin ?? 0));
}

/** First screen of the phone on any other date (there is no "now"): one good window and Rahu Kaal. */
export const PanjikaDayTimesCard: React.FC<{ language: Language; items: TimingItem[]; onOpen: () => void; parts?: readonly RibbonPart[] }> = ({ language, items, onOpen, parts }) => {
  const rahu = items.find((i) => i.key === 'rahu');
  const avoid = avoidWindowsOf(language, avoidOf(items));
  const goods = items.filter((i) => i.tone === 'good');
  // one line only: a good time without Rahu Kaal or Yamaganda in it, when there is one
  const good = goods.find((i) => avoidPartsIn(i.startMin, i.endMin, avoid).length === 0) ?? goods[0];
  if (!good && !rahu) return null;
  return (
    <button
      type="button"
      data-testid="panjika-day-times"
      onClick={onOpen}
      className="block w-full min-h-[3.5rem] rounded-2xl text-left text-dj-text cursor-pointer active:scale-[0.99]"
    >
      <span className="flex items-center gap-3">
      <span className="min-w-0 flex-1 space-y-1 text-[0.9375rem] leading-snug tabular-nums">
        {good && (
          <span className="block">
            <span className="font-semibold text-dj-good">{good.label}:</span> {good.window}
          </span>
        )}
        {rahu && (
          <span className="block">
            <span className="font-semibold text-dj-bad">{rahu.label}:</span> {rahu.window}
          </span>
        )}
      </span>
      <ChevronRight className="w-5 h-5 shrink-0 text-dj-muted" aria-hidden="true" />
      </span>
      {parts && <DayRibbon parts={parts} night={false} />}
    </button>
  );
};

interface ShubhAshubhProps {
  language: Language;
  formatNumber: (n: number | string) => string;
  items: TimingItem[];
  isViewingToday: boolean;
  nowIstMinutes: number;
  onSeeAll?: () => void;
  /** Own screen: the finished times are listed too (dimmed), not folded. */
  showFinished?: boolean;
  /** Shown as a button once every time of today is over. */
  onNextDay?: () => void;
  /** The day shown (YYYY-MM-DD), when it is today or later: a good time then offers to keep a task at it. */
  planDate?: string;
}

/** Something of a good time is still ahead and outside Rahu Kaal and Yamagandam. */
export function canPlanAt(it: TimingItem, items: TimingItem[]): boolean {
  if (it.tone !== 'good' || it.startMin === undefined || it.endMin === undefined || it.endMin <= it.startMin) return false;
  const bad = avoidPartsIn(it.startMin, it.endMin, avoidWindowsOf('en', avoidOf(items)));
  return it.endMin - it.startMin - bad.reduce((sum, w) => sum + w.endMin - w.startMin, 0) >= 5;
}

const STATUS_ORDER: Record<WindowStatus, number> = { live: 0, upcoming: 1, done: 2 };

export const PanjikaShubhAshubhCard: React.FC<ShubhAshubhProps> = ({
  language,
  formatNumber,
  items,
  isViewingToday,
  nowIstMinutes,
  onSeeAll,
  showFinished = false,
  onNextDay,
  planDate,
}) => {
  // Today: what is running now first, then what is still to come, finished windows last (dimmed).
  const rows = items
    .map((it, idx) => ({
      it,
      idx,
      status:
        isViewingToday && typeof it.startMin === 'number' && typeof it.endMin === 'number'
          ? getWindowStatus(it.startMin, it.endMin, nowIstMinutes)
          : null,
    }))
    .sort((a, b) =>
      a.status && b.status && a.status !== b.status ? STATUS_ORDER[a.status] - STATUS_ORDER[b.status] : a.idx - b.idx
    );

  const [unfolded, setShowDone] = useState(false);
  const showDone = showFinished || unfolded;
  const doneCount = rows.filter((r) => r.status === 'done').length;

  return (
  <section data-testid="panjika-shubh-ashubh-card" className={cardCls}>
    <div className="flex items-center justify-between gap-2">
      <h3 data-card-title="" className="text-base font-semibold flex items-center gap-2 min-w-0">
        <SevaBadge id="choghadiya" />
        {pick(language, { or: 'ଶୁଭ ଓ ଅଶୁଭ ସମୟ', hi: 'शुभ व अशुभ समय', en: 'Good & bad times' })}
        <TwinkleStars seed={4} />
      </h3>
      {onSeeAll && (
        <SeeAllButton
          testId="panjika-shubh-see-all"
          label={pick(language, { or: 'ସବୁ', hi: 'सभी', en: 'All' })}
          onClick={onSeeAll}
        />
      )}
    </div>
    <ul className="mt-2 divide-y divide-dj-line">
      {rows.map(({ it, status }) => {
        const dot = it.tone === 'good' ? 'bg-dj-good' : it.tone === 'bad' ? 'bg-dj-bad' : 'bg-dj-muted';
        return (
          <li
            key={it.key}
            data-testid={`panjika-timing-${it.key}`}
            className={`${status === 'done' && !showDone ? 'hidden' : 'flex'} flex-wrap items-center gap-x-3 gap-y-2 py-2.5 min-h-[3rem]`}
          >
            <span className={`w-2.5 h-2.5 shrink-0 rounded-full ${dot}`} aria-hidden="true" />
            <div className={`min-w-0 flex-1 ${status === 'done' ? 'opacity-60' : ''}`}>
              <div className="text-base font-medium leading-snug">{it.label}</div>
              <div className="text-sm text-dj-muted tabular-nums leading-snug">{it.window}</div>
              {it.note && <div className="text-xs text-dj-muted leading-snug mt-0.5">{it.note}</div>}
            </div>
            {status === 'live' && (
              <span
                className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${
                  it.tone === 'bad' ? 'bg-dj-bad/15 text-dj-bad' : 'bg-dj-good/15 text-dj-good'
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
            {planDate && status !== 'done' && canPlanAt(it, items) && (
              <KeepTaskButton
                language={language}
                testId={`panjika-keep-task-${it.key}`}
                name={it.label}
                start={{ date: planDate, from: it.startMin!, to: it.endMin! }}
                className="ml-[1.375rem]"
              />
            )}
          </li>
        );
      })}
    </ul>
    {onNextDay && doneCount > 0 && doneCount === rows.length && (
      <button
        type="button"
        data-testid="panjika-shubh-next-day"
        onClick={onNextDay}
        className="mt-1 w-full inline-flex items-center justify-center gap-1.5 rounded-2xl bg-dj-accent px-3 min-h-[2.75rem] text-sm font-semibold text-dj-on-accent cursor-pointer active:scale-[0.99]"
      >
        {pick(language, { or: 'କାଲିର ସମୟ ଦେଖନ୍ତୁ', hi: 'कल के समय देखें', en: "See tomorrow's times" })}
        <ChevronRight className="w-4 h-4" aria-hidden="true" />
      </button>
    )}
    {doneCount > 0 && !showFinished && (
      <button
        type="button"
        data-testid="panjika-shubh-done-toggle"
        aria-expanded={showDone}
        onClick={() => setShowDone((v) => !v)}
        className="mt-1 w-full inline-flex items-center justify-center gap-1.5 rounded-2xl border border-dj-line px-3 min-h-[2.75rem] text-sm font-semibold text-dj-accent hover:bg-dj-surface-2 cursor-pointer active:scale-[0.99]"
      >
        {showDone
          ? pick(language, { or: 'ସରିଥିବା ସମୟ ଲୁଚାନ୍ତୁ', hi: 'बीते हुए समय छिपाएँ', en: 'Hide finished times' })
          : pick(language, {
              or: `ସରିଥିବା ସମୟ ଦେଖନ୍ତୁ (${formatNumber(doneCount)})`,
              hi: `बीते हुए समय देखें (${formatNumber(doneCount)})`,
              en: `Show finished times (${doneCount})`,
            })}
        <ChevronDown className={`w-4 h-4 transition-transform ${showDone ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>
    )}
  </section>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// 2b. Rules of the day: what to do and what to avoid
// ─────────────────────────────────────────────────────────────────────────────
export interface DayRule {
  key: 'vrat' | 'rahu' | 'disha' | 'bhadra' | 'ahara';
  label: string;
  value: string;
  note?: string;
}

const RULE_ICON: Record<DayRule['key'], React.ReactNode> = {
  vrat: <Sparkles className="w-5 h-5 text-dj-good" aria-hidden="true" />,
  rahu: <ShieldAlert className="w-5 h-5 text-dj-bad" aria-hidden="true" />,
  disha: <Navigation className="w-5 h-5 text-dj-bad" aria-hidden="true" />,
  bhadra: <TriangleAlert className="w-5 h-5 text-dj-bad" aria-hidden="true" />,
  ahara: <Utensils className="w-5 h-5 text-dj-accent" aria-hidden="true" />,
};

export const PanjikaRulesCard: React.FC<{ language: Language; rules: DayRule[] }> = ({ language, rules }) => {
  if (rules.length === 0) return null;
  return (
    <section data-testid="panjika-rules-card" className={cardCls}>
      <h3 data-card-title="" className="text-base font-semibold flex items-center gap-2">
        <SevaBadge id="todo" />
        {pick(language, { or: 'ଦିନର ନିୟମ', hi: 'दिन के नियम', en: 'Daily rules' })}
        <TwinkleStars seed={5} />
      </h3>
      <ul className="mt-2 divide-y divide-dj-line">
        {rules.map((r) => (
          <li key={`${r.key}-${r.label}`} data-testid={`panjika-rule-${r.key}`} className="flex items-start gap-3 py-2.5">
            <span className="mt-0.5 w-9 h-9 shrink-0 rounded-xl bg-dj-surface-2 flex items-center justify-center">{RULE_ICON[r.key]}</span>
            <div className="min-w-0 flex-1">
              <div className="text-sm text-dj-muted leading-snug">{r.label}</div>
              <div className="text-base font-medium leading-snug break-words">{r.value}</div>
              {r.note && <div className="mt-0.5 whitespace-pre-line text-sm text-dj-muted leading-snug break-words">{r.note}</div>}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// 3. My Rashifal summary
// ─────────────────────────────────────────────────────────────────────────────
interface MyRashiProps {
  language: Language;
  chandraRashiIndex: number;
  /** Ghata Vaara / Ghata Tithi of a Rashi on this day. */
  ghataOf?: (rashiIndex: number) => DailyRashiAstroContext;
  /** Opens Ghata Chakra & Chandrashtama of all 12 Rashis for the shown day. */
  onOpenGhata?: () => void;
  onOpen: () => void;
}

export const PanjikaMyRashiCard: React.FC<MyRashiProps> = ({
  language,
  chandraRashiIndex,
  ghataOf,
  onOpen,
  onOpenGhata,
}) => {
  // Read on every render so a Rashi picked here or in the Rashifal section shows up immediately.
  const [pickerOpen, setPickerOpen] = useState(false);
  const [, setSavedTick] = useState(0);
  const hasRashi = hasSavedUserRashi();
  const savedIdx = loadSavedUserRashiIndex();
  const reading = computeDailyRashiReading(savedIdx, chandraRashiIndex, ghataOf?.(savedIdx));
  const badge =
    reading.tone === 'shubha'
      ? 'bg-dj-good/15 text-dj-good'
      : reading.tone === 'madhyama'
        ? 'bg-dj-accent/15 text-dj-accent'
        : 'bg-dj-bad/15 text-dj-bad';
  const pickLabel = pick(language, { or: 'ରାଶି ବାଛନ୍ତୁ', hi: 'राशि चुनें', en: 'Pick Rashi' });

  return (
    <section data-testid="panjika-my-rashi-card" className={cardCls}>
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-base font-semibold flex items-center gap-2">
          <SevaBadge id="rashi" />
          {pick(language, { or: 'ମୋ ରାଶିଫଳ', hi: 'मेरा राशिफल', en: 'My Rashifal' })}
          <TwinkleStars seed={6} />
        </h3>
        {hasRashi ? (
          <SeeAllButton
            testId="panjika-rashi-see-all"
            label={pick(language, { or: 'ପୂରା ପଢ଼ନ୍ତୁ', hi: 'पूरा पढ़ें', en: 'Read more' })}
            onClick={onOpen}
          />
        ) : (
          <SeeAllButton testId="panjika-rashi-pick" label={pickLabel} onClick={() => setPickerOpen(true)} />
        )}
      </div>

      {hasRashi ? (
        <div className="mt-2 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              data-testid="panjika-rashi-change"
              onClick={() => setPickerOpen(true)}
              aria-label={pick(language, { or: 'ରାଶି ବଦଳାନ୍ତୁ', hi: 'राशि बदलें', en: 'Change Rashi' })}
              className="-ml-2 inline-flex items-center gap-1.5 rounded-full px-2 min-h-[2.75rem] text-lg font-semibold hover:bg-dj-surface-2 cursor-pointer active:scale-[0.98]"
            >
              <span>{reading.rashi.name[language]}</span>
              <span className="text-sm font-medium text-dj-accent">
                {pick(language, { or: 'ବଦଳାନ୍ତୁ', hi: 'बदलें', en: 'Change' })}
              </span>
            </button>
            <span data-testid="panjika-rashi-tone" className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${badge}`}>
              {reading.statusBadge[language]}
            </span>
          </div>
          <p className="text-sm leading-relaxed">{reading.headline[language]}</p>
          {onOpenGhata && (
            <button
              type="button"
              data-testid="panjika-rashi-ghata"
              onClick={onOpenGhata}
              className="-ml-2 inline-flex min-h-[2.75rem] items-center gap-1.5 rounded-full px-2 text-sm font-semibold text-dj-accent hover:bg-dj-surface-2 cursor-pointer active:scale-[0.98]"
            >
              {pick(language, { or: 'ଘାତ ଚକ୍ର ଓ ଚନ୍ଦ୍ରାଷ୍ଟମ', hi: 'घात चक्र व चंद्राष्टम', en: 'Ghata Chakra & Chandrashtama' })}
            </button>
          )}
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

      <BottomSheet
        backKey="djRashiSheet"
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        title={pick(language, { or: 'ଆପଣଙ୍କ ରାଶି ବାଛନ୍ତୁ', hi: 'अपनी राशि चुनें', en: 'Pick your Rashi' })}
        closeLabel={pick(language, { or: 'ବନ୍ଦ କରନ୍ତୁ', hi: 'बंद करें', en: 'Close' })}
        testId="panjika-rashi-picker"
      >
        <p className="mb-3 text-sm text-dj-muted leading-relaxed">
          {pick(language, {
            or: 'ଜନ୍ମ ସମୟର ଚନ୍ଦ୍ର ରାଶି ବାଛନ୍ତୁ। ଜଣା ନଥିଲେ କୁଣ୍ଡଳୀରୁ ଜାଣିପାରିବେ।',
            hi: 'जन्म के समय की चंद्र राशि चुनें। पता न हो तो कुंडली से जान सकते हैं।',
            en: 'Choose your Moon sign at birth. Not sure? Your Kundali shows it.',
          })}
        </p>
        <div role="radiogroup" className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {TWELVE_RASHIS.map((r) => {
            const active = hasRashi && r.index === savedIdx;
            return (
              <button
                key={r.key}
                type="button"
                role="radio"
                aria-checked={active}
                data-testid={`panjika-rashi-option-${r.index}`}
                onClick={() => {
                  saveUserRashiIndex(r.index);
                  setSavedTick((n) => n + 1);
                  setPickerOpen(false);
                }}
                className={`flex items-center gap-2 rounded-2xl border px-3 py-2.5 min-h-[3.25rem] text-left cursor-pointer transition-colors ${
                  active ? 'border-dj-accent bg-dj-accent/10' : 'border-dj-line bg-dj-surface hover:border-dj-accent/50'
                }`}
              >
                <span className="min-w-0 flex-1">
                  <span className="block text-base font-medium leading-snug">{r.name[language]}</span>
                  <span className="block text-xs text-dj-muted leading-snug">{r.lord[language]}</span>
                </span>
                {active && <Check className="w-4 h-4 shrink-0 text-dj-accent" aria-hidden="true" />}
              </button>
            );
          })}
        </div>
      </BottomSheet>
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
          en: `in ${n} ${n === 1 ? 'day' : 'days'}`,
        });

  return (
    <section data-testid="panjika-next-festivals-card" className={cardCls}>
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-base font-semibold flex items-center gap-2">
          <SevaBadge id="festivals" />
          {pick(language, { or: 'ଆଗାମୀ ପର୍ବ', hi: 'आगामी पर्व', en: 'Coming festivals' })}
          <TwinkleStars seed={7} />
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

// ─────────────────────────────────────────────────────────────────────────────
// 5. Panchang book — read the whole day like a book, save it as PDF
// ─────────────────────────────────────────────────────────────────────────────
interface BookCardProps {
  language: Language;
  formatNumber: (n: number | string) => string;
  pageCount: number;
  isViewingToday: boolean;
  dateLabel: string;
  onOpen: () => void;
  onOpenPdf: () => void;
}

export const PanjikaBookCard: React.FC<BookCardProps> = ({
  language,
  formatNumber,
  pageCount,
  isViewingToday,
  dateLabel,
  onOpen,
  onOpenPdf,
}) => (
  <section data-testid="panjika-book-card" className={cardCls}>
    <div className="flex items-start gap-3">
      <span
        aria-hidden="true"
        className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#fff1d6]"
      >
        <SevaIcon id="book" className="h-9 w-9" />
      </span>
      <div className="min-w-0 flex-1">
        <h3 className="text-base font-semibold flex items-center gap-2">
          {isViewingToday
            ? pick(language, { or: 'ଆଜିର ପାଞ୍ଜି ପୁସ୍ତକ', hi: 'आज की पंचांग पुस्तक', en: "Today's Panchang book" })
            : pick(language, { or: 'ପାଞ୍ଜି ପୁସ୍ତକ', hi: 'पंचांग पुस्तक', en: 'Panchang book' })}
          <TwinkleStars seed={8} />
        </h3>
        <p className="mt-0.5 text-sm leading-snug text-dj-muted">
          {pick(language, {
            or: `${dateLabel} · ${formatNumber(pageCount)} ପୃଷ୍ଠା — ପଞ୍ଚାଙ୍ଗ, ମୁହୂର୍ତ୍ତ, ହୋରା, ଲଗ୍ନ, ପର୍ବ ଓ ଗୀତା ଶ୍ଳୋକ ବହି ପରି ପଢ଼ନ୍ତୁ`,
            hi: `${dateLabel} · ${formatNumber(pageCount)} पृष्ठ — पंचांग, मुहूर्त, होरा, लग्न, पर्व व गीता श्लोक किताब की तरह पढ़ें`,
            en: `${dateLabel} · ${pageCount} pages — read the Panchang, muhurats, horas, lagnas, festivals and Gita verse like a book`,
          })}
        </p>
      </div>
    </div>
    <div className="mt-3 grid grid-cols-1 min-[400px]:grid-cols-2 gap-2">
      <button
        type="button"
        data-testid="panjika-book-open"
        onClick={onOpen}
        className="inline-flex items-center justify-center gap-2 rounded-full bg-dj-accent text-dj-on-accent px-4 min-h-[2.75rem] text-sm font-semibold cursor-pointer active:scale-[0.98]"
      >
        <BookOpen className="h-4 w-4" aria-hidden="true" />
        {pick(language, { or: 'ପୁସ୍ତକ ଖୋଲନ୍ତୁ', hi: 'पुस्तक खोलें', en: 'Open the book' })}
      </button>
      <button
        type="button"
        data-testid="panjika-book-pdf"
        onClick={onOpenPdf}
        className="inline-flex items-center justify-center gap-2 rounded-full border border-dj-line bg-dj-surface-2 text-dj-text px-4 min-h-[2.75rem] text-sm font-semibold cursor-pointer hover:border-dj-accent/60 active:scale-[0.98]"
      >
        <Download className="h-4 w-4 text-dj-accent" aria-hidden="true" />
        {pick(language, { or: 'PDF ସେଭ୍ କରନ୍ତୁ', hi: 'PDF सेव करें', en: 'Save as PDF' })}
      </button>
    </div>
  </section>
);
