// Gita page of the Panchang (opened from its tile): the verse of the day in large letters, every
// other verse of the app's collection with ‹ › or a sideways swipe, copy, and a photo of the verse.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, Copy, Image as ImageIcon } from 'lucide-react';
import type { Language } from '../../localization/i18n';
import { DAILY_GITA_SHLOKAS, formatGitaReference, getDailyGitaShloka, type DailyGitaShloka } from '../../core/panjika/daily_gita_shlokas';
import { TwinkleStars } from '../common/TwinkleStars';

export interface GitaVerseText {
  sanskrit: string;
  meaning: string;
  reference: string;
}

export function gitaVerseText(s: DailyGitaShloka, language: Language, formatNumber: (n: number | string) => string): GitaVerseText {
  return {
    sanskrit: language === 'or' ? s.saOr : language === 'hi' ? s.saHi : s.saEn,
    meaning: language === 'or' ? s.meaningOr : language === 'hi' ? s.meaningHi : s.meaningEn,
    reference: formatGitaReference(s, language, formatNumber),
  };
}

interface Props {
  language: Language;
  formatNumber: (n: number | string) => string;
  dateStr: string;
  isViewingToday: boolean;
  /** Opens the photo studio with this verse. */
  onSharePhoto: (verse: GitaVerseText) => void;
}

export const GitaVersePage: React.FC<Props> = ({ language, formatNumber, dateStr, isViewingToday, onSharePhoto }) => {
  const L = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);
  const total = DAILY_GITA_SHLOKAS.length;
  const dayIdx = useMemo(() => DAILY_GITA_SHLOKAS.indexOf(getDailyGitaShloka(dateStr)), [dateStr]);
  const [step, setStep] = useState(0);
  const [copied, setCopied] = useState(false);
  useEffect(() => setStep(0), [dateStr]);
  useEffect(() => setCopied(false), [step]);

  const verse = gitaVerseText(DAILY_GITA_SHLOKAS[(((dayIdx + step) % total) + total) % total], language, formatNumber);
  const go = (by: number) => setStep((s) => (s + by + total) % total);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const canCopy = typeof navigator !== 'undefined' && Boolean(navigator.clipboard?.writeText);

  const arrow = 'inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-dj-line bg-dj-surface-2 text-dj-accent cursor-pointer active:scale-95';
  return (
    <div data-testid="gita-verse-page" className="space-y-3">
      <blockquote
        data-testid="gita-verse-card"
        className="dj-gloss relative rounded-3xl border border-dj-accent/50 bg-dj-surface px-4 py-6 text-center sm:px-8"
        onTouchStart={(e) => {
          touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
        }}
        onTouchEnd={(e) => {
          const t = touch.current;
          touch.current = null;
          if (!t) return;
          const dx = e.changedTouches[0].clientX - t.x;
          if (Math.abs(dx) > 50 && Math.abs(dx) > 1.5 * Math.abs(e.changedTouches[0].clientY - t.y)) go(dx < 0 ? 1 : -1);
        }}
      >
        <div className="flex items-center justify-center gap-2 text-sm font-semibold text-dj-accent">
          {step === 0
            ? isViewingToday
              ? L('ଆଜିର ଶ୍ଳୋକ', 'आज का श्लोक', 'Verse of the day')
              : L('ଏହି ଦିନର ଶ୍ଳୋକ', 'इस दिन का श्लोक', 'Verse of this day')
            : L('ଗୀତା ଶ୍ଳୋକ', 'गीता श्लोक', 'Gita verse')}
          <TwinkleStars seed={3} />
        </div>
        {/* The display font has no Odia letters and its fallback breaks the joined ones. */}
        <p data-testid="gita-verse-text" className={`mt-4 whitespace-pre-line [overflow-wrap:anywhere] ${language === 'or' ? 'font-sans' : 'font-serif'} text-[1.375rem] font-semibold leading-relaxed sm:text-2xl`}>
          {verse.sanskrit}
        </p>
        <p className="mt-3 text-sm font-semibold text-dj-accent">{verse.reference}</p>
        <div aria-hidden="true" className="mx-auto my-4 h-px w-24 bg-dj-accent/60" />
        <p className="text-xs font-semibold text-dj-muted">{L('ଅର୍ଥ', 'अर्थ', 'Meaning')}</p>
        <p className="mt-1 text-[1.0625rem] leading-relaxed">{verse.meaning}</p>
      </blockquote>

      <div className="flex items-center justify-between gap-3">
        <button type="button" data-testid="gita-verse-prev" onClick={() => go(-1)} aria-label={L('ପୂର୍ବ ଶ୍ଳୋକ', 'पिछला श्लोक', 'Previous verse')} className={arrow}>
          <ChevronLeft className="h-6 w-6" aria-hidden="true" />
        </button>
        {step === 0 ? (
          <span className="text-center text-sm text-dj-muted">{L('ଅନ୍ୟ ଶ୍ଳୋକ ଦେଖନ୍ତୁ', 'और श्लोक देखें', 'See more verses')}</span>
        ) : (
          <button type="button" data-testid="gita-verse-today" onClick={() => setStep(0)} className="min-h-[2.75rem] rounded-full px-4 text-sm font-semibold text-dj-accent cursor-pointer active:scale-95">
            {isViewingToday ? L('ଆଜିର ଶ୍ଳୋକକୁ ଫେରନ୍ତୁ', 'आज के श्लोक पर लौटें', 'Back to the verse of the day') : L('ଏହି ଦିନର ଶ୍ଳୋକକୁ ଫେରନ୍ତୁ', 'इस दिन के श्लोक पर लौटें', 'Back to the verse of this day')}
          </button>
        )}
        <button type="button" data-testid="gita-verse-next" onClick={() => go(1)} aria-label={L('ପରବର୍ତ୍ତୀ ଶ୍ଳୋକ', 'अगला श्लोक', 'Next verse')} className={arrow}>
          <ChevronRight className="h-6 w-6" aria-hidden="true" />
        </button>
      </div>

      <button
        type="button"
        data-testid="gita-verse-photo"
        onClick={() => onSharePhoto(verse)}
        className="inline-flex min-h-[3.25rem] w-full items-center justify-center gap-2 rounded-full bg-dj-accent px-5 text-base font-semibold text-dj-on-accent shadow-md cursor-pointer active:scale-[0.98]"
      >
        <ImageIcon className="h-5 w-5 shrink-0" aria-hidden="true" />
        {L('ଏହି ଶ୍ଳୋକର ଫଟୋ ପଠାନ୍ତୁ', 'इस श्लोक की फ़ोटो भेजें', 'Send a photo of this verse')}
      </button>
      {canCopy && (
        <button
          type="button"
          data-testid="gita-verse-copy"
          onClick={() => {
            navigator.clipboard.writeText(`${verse.sanskrit}\n\n${verse.meaning}\n— ${verse.reference}`).then(() => setCopied(true), () => setCopied(false));
          }}
          className="inline-flex min-h-[2.75rem] w-full items-center justify-center gap-2 rounded-full border border-dj-line bg-dj-surface px-5 text-sm font-semibold cursor-pointer active:scale-[0.98]"
        >
          {copied ? <Check className="h-4 w-4 text-dj-good" aria-hidden="true" /> : <Copy className="h-4 w-4 text-dj-accent" aria-hidden="true" />}
          <span aria-live="polite">{copied ? L('କପି ହେଲା', 'कॉपी हो गया', 'Copied') : L('ଲେଖା କପି କରନ୍ତୁ', 'लिखा हुआ कॉपी करें', 'Copy the text')}</span>
        </button>
      )}
    </div>
  );
};
