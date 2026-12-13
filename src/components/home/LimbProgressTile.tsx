// One Panchang limb (Tithi / Nakshatra / Yoga / Karana): name, end time, time left with a bar,
// and what comes next. "Time left" needs the engine's exact end instant (endAt) and is shown
// only while the user is looking at today.
import React from 'react';
import type { Language } from '../../localization/i18n';
import { getIstCivilDateParts } from '../../core/astronomy/istTime';

const DAY_MS = 86400000;

/** Whole IST civil days from `fromMs` to `toMs`. */
export function istDaysBetween(fromMs: number, toMs: number): number {
  const a = getIstCivilDateParts(new Date(fromMs));
  const b = getIstCivilDateParts(new Date(toMs));
  return Math.round((Date.UTC(b.year, b.month, b.day) - Date.UTC(a.year, a.month, a.day)) / DAY_MS);
}

export function formatTimeLeft(language: Language, formatNumber: (n: number | string) => string, ms: number): string {
  const mins = Math.max(1, Math.round(ms / 60000));
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  const n = formatNumber;
  if (language === 'or') return h > 0 ? `${n(h)} ଘଣ୍ଟା ${n(m)} ମିନିଟ୍ ବାକି` : `${n(m)} ମିନିଟ୍ ବାକି`;
  if (language === 'hi') return h > 0 ? `${n(h)} घंटे ${n(m)} मिनट बाकी` : `${n(m)} मिनट बाकी`;
  return h > 0 ? `${h} h ${m} min left` : `${m} min left`;
}

interface Props {
  testId: string;
  language: Language;
  formatNumber: (n: number | string) => string;
  formatTime: (s: string) => string;
  icon: React.ReactNode;
  title: string;
  badge?: React.ReactNode;
  value: string;
  /** Small line under the name (pada, sunrise limb …). */
  note?: string;
  endTime?: string;
  endTimeNextDay?: boolean;
  endAt?: number;
  percentage?: number;
  next?: string;
  /** Current instant when viewing today; undefined on other dates. */
  nowMs?: number;
}

export const LimbProgressTile: React.FC<Props> = (p) => {
  const { language, formatNumber } = p;
  const L = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);
  const leftMs = p.nowMs !== undefined && p.endAt !== undefined ? p.endAt - p.nowMs : null;
  // A limb can last over 24 hours, so late at night it may end two dates ahead.
  const twoDays = p.nowMs !== undefined && p.endAt !== undefined && istDaysBetween(p.nowMs, p.endAt) === 2;
  const daySuffix = !p.endTimeNextDay
    ? ''
    : twoDays
      ? L(' (+୨ ଦିନ)', ' (+२ दिन)', ' (+2d)')
      : L(' (+ପରଦିନ)', ' (+अगला दिन)', ' (+1d)');
  const endLabel = p.endTime ? `${p.formatTime(p.endTime)}${daySuffix}` : '';

  return (
    <div data-testid={p.testId} className="rounded-2xl bg-dj-surface-2 px-3 py-2.5 min-w-0 flex flex-col">
      <div className="flex flex-wrap items-center justify-between gap-1.5 text-xs font-semibold text-dj-muted">
        <span className="flex items-center gap-1.5">
          {p.icon}
          <span>{p.title}</span>
        </span>
        {p.badge}
      </div>
      <div className="mt-1 text-lg font-semibold leading-snug break-words text-dj-accent">{p.value}</div>
      {p.note && <div className="text-xs text-dj-muted leading-snug break-words">{p.note}</div>}
      {endLabel && (
        <div className="mt-0.5 text-sm leading-snug break-words">
          {L(`${endLabel} ପର୍ଯ୍ୟନ୍ତ`, `${endLabel} तक`, `until ${endLabel}`)}
        </div>
      )}
      <div className="mt-auto pt-2">
        {leftMs !== null && leftMs > 0 && typeof p.percentage === 'number' && (
          <>
            <div className="h-1.5 w-full rounded-full bg-dj-line overflow-hidden" aria-hidden="true">
              <div className="h-full rounded-full bg-dj-accent" style={{ width: `${Math.min(100, Math.max(3, p.percentage))}%` }} />
            </div>
            <div className="mt-1 text-xs font-semibold tabular-nums">{formatTimeLeft(language, formatNumber, leftMs)}</div>
          </>
        )}
        {p.next && (
          <div className="mt-1.5 border-t border-dj-line pt-1.5 text-xs text-dj-muted leading-snug break-words">
            {L('ତା’ପରେ', 'इसके बाद', 'Next')}: <span className="font-semibold text-dj-text">{p.next}</span>
          </div>
        )}
      </div>
    </div>
  );
};
