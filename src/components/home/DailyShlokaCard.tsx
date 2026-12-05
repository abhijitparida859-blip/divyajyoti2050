// ============================================================================
//  DAILY COMPLETE BHAGAVAD GITA SHLOKA CARD
//  • 36 Complete 4-Pada (2-Line) Authentic Gita Shlokas rotating automatically daily
//  • Synchronized with Hero Shloka & responds live to selectedDate (1950–2100+)
//  • Pure Odia Sanskrit, Devanagari Sanskrit, and Romanized Sanskrit + Full Meaning
// ============================================================================
import React, { useMemo } from 'react';
import { BookOpen, Share2, Sparkles } from 'lucide-react';
import { useI18n } from '../../localization/i18n';
import { formatGitaReference, getSecondaryDailyGitaShloka } from '../../core/panjika/daily_gita_shlokas';
import { getIstCivilDateParts } from '../../core/astronomy/istTime';

interface Props {
  language: 'or' | 'hi' | 'en';
  selectedDate?: string;
  isViewingToday?: boolean;
  onSharePoster?: () => void;
}

export const DailyShlokaCard: React.FC<Props> = React.memo(({ language, selectedDate, isViewingToday, onSharePoster }) => {
  const { formatNumber } = useI18n();
  const L = (or: string, hi: string, en: string) =>
    language === 'or' ? or : language === 'hi' ? hi : en;

  const resolvedViewingToday = useMemo(() => {
    if (typeof isViewingToday === 'boolean') return isViewingToday;
    if (!selectedDate) return true;
    const ist = getIstCivilDateParts(new Date());
    const todayIso = `${ist.year}-${String(ist.month + 1).padStart(2, '0')}-${String(ist.day).padStart(2, '0')}`;
    return selectedDate === todayIso;
  }, [isViewingToday, selectedDate]);

  // Distinct Swadhyaya verse (half-cycle offset) so this lower card never repeats the Hero verse verbatim!
  const shloka = useMemo(() => getSecondaryDailyGitaShloka(selectedDate), [selectedDate]);

  const sanskritVerse =
    language === 'or' ? shloka.saOr : language === 'hi' ? shloka.saHi : shloka.saEn;
  const meaning =
    language === 'or'
      ? shloka.meaningOr
      : language === 'hi'
        ? shloka.meaningHi
        : shloka.meaningEn;
  const refBadge = formatGitaReference(shloka, language, formatNumber);

  return (
    <section
      data-testid="daily-gita-shloka-card"
      className="relative overflow-hidden rounded-3xl border border-amber-300/25 p-5 sm:p-6 shadow-[0_18px_48px_-20px_rgba(3,6,20,0.92)]"
      style={{
        background:
          'radial-gradient(ellipse 55% 60% at 92% 10%, rgba(168, 85, 247, 0.16), transparent 65%), radial-gradient(ellipse 45% 50% at 10% 90%, rgba(245, 158, 11, 0.12), transparent 65%), linear-gradient(145deg, #0f0d24 0%, #090b1d 100%)',
      }}
    >
      {/* Top Champagne-Gold Hairline */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px]"
        style={{
          background:
            'linear-gradient(90deg, transparent 5%, rgba(251,191,36,0.5) 35%, rgba(232,121,249,0.55) 65%, transparent 95%)',
        }}
      />

      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/[0.08]">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-amber-300/35 bg-amber-400/10">
            <BookOpen className="h-3.5 w-3.5 text-amber-300" />
          </div>
          <h3 className="text-xs font-black uppercase tracking-[0.2em] text-amber-200">
            {resolvedViewingToday
              ? L('ଆଜିର ଗୀତା ସ୍ୱାଧ୍ୟାୟ ଓ ଚିନ୍ତନ', 'आज का गीता स्वाध्याय व चिंतन', 'Daily Gita Swadhyaya & Reflection')
              : L('ଦିବ୍ୟ ଗୀତା ସ୍ୱାଧ୍ୟାୟ ଓ ଚିନ୍ତନ', 'दिव्य गीता स्वाध्याय व चिंतन', 'Sacred Gita Swadhyaya & Reflection')}
          </h3>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/35 bg-amber-500/12 px-3 py-0.5 text-[0.6875rem] font-bold text-amber-200">
          <Sparkles className="h-3 w-3 text-amber-300" />
          <span>{refBadge}</span>
        </span>
      </div>

      {/* Full Complete 4-Pada (2-Line) Shloka */}
      <p className="mt-3.5 whitespace-pre-line font-serif text-base sm:text-lg leading-[1.8] text-amber-100 tracking-wide">
        {sanskritVerse}
      </p>

      {/* Complete Meaning */}
      <p className="mt-2.5 text-xs sm:text-sm leading-relaxed text-slate-300 border-l-2 border-amber-400/60 pl-3">
        “{meaning}”
      </p>

      <div className="mt-3 pt-2.5 border-t border-white/[0.06] flex flex-wrap items-center justify-between gap-2 text-[0.6875rem] text-slate-400">
        <span>
          ✦{' '}
          {L(
            'ପ୍ରତିଦିନ ସ୍ୱତଃ ନୂତନ ପୂର୍ଣ୍ଣ ଶ୍ରୀମଦ୍ଭଗବଦ୍ଗୀତା ଶ୍ଳୋକ',
            'प्रतिदिन स्वतः नवीन पूर्ण श्रीमद्भगवद्गीता श्लोक',
            'Automatically rotates to a fresh complete Bhagavad Gita verse every day'
          )}
        </span>
        {onSharePoster && (
          <button
            type="button"
            onClick={onSharePoster}
            className="inline-flex min-h-[2.75rem] items-center gap-1.5 rounded-full border border-emerald-400/45 bg-emerald-500/15 hover:bg-emerald-500/25 px-3.5 py-1.5 text-[0.6875rem] font-black text-emerald-200 cursor-pointer transition-colors"
          >
            <Share2 className="h-3 w-3" />
            <span>{L('ଶ୍ଳୋକ ଓ ପଞ୍ଚାଙ୍ଗ ପୋଷ୍ଟର ଶେୟାର', 'श्लोक व पंचांग पोस्टर शेयर', 'Share Gita & Panchang Poster')}</span>
          </button>
        )}
      </div>
    </section>
  );
});
export default DailyShlokaCard;
