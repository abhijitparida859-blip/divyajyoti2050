// ============================================================================
//  HORA & LAGNA CARDS — Muhurat tab of the Panchang page (phone-first, dj-* theme)
//  • 24 planetary Horas (12 day + 12 night, Chaldean order from the weekday lord)
//  • 12 daily Lagnas (rising signs) from sunrise to next sunrise, with their nature
//  Data comes from the astronomical engine (calculatePlanetaryHoras / calculateDailyLagnas);
//  this file only presents it. Hindi & English guidance mirrors the engine's Odia text.
// ============================================================================
import React, { Suspense, useEffect, useState } from 'react';
import { ChevronDown, Moon, Orbit, Sun, Sunrise } from 'lucide-react';
import type { Language } from '../../localization/i18n';
import type { DailyLagnaInfo, PlanetaryHoraSlot } from '../../core/panjika/odia_calendar_engine';
import { TWELVE_RASHIS } from '../../core/panjika/dailyRashiEngine';
import { avoidPartsIn, istMinutesToClock, type AvoidWindow } from './PanjikaTodayCards';
import { FlowBook } from '../book/FlowBook';
import { FinishedToggle } from '../home/FinishedToggle';
import { timeRange } from '../../core/ui/timeRange';
import { TwinkleStars } from '../common/TwinkleStars';

const BhachakraLagnaRing3D = React.lazy(() => import('../calendar/CelestialPanchangaStage3D').then((m) => ({ default: m.BhachakraLagnaRing3D })));

type Tr = { or: string; hi: string; en: string };
const pick = (language: Language, t: Tr) => (language === 'or' ? t.or : language === 'hi' ? t.hi : t.en);

const cardCls = 'dj-gloss rounded-3xl border border-dj-line bg-dj-surface text-dj-text p-4 sm:p-5';

type RowStatus = 'live' | 'upcoming' | 'done';

/**
 * Status of a window on the "sunrise → next sunrise" timeline.
 * `startRel`/`endRel` are minutes after sunrise; `nowRel` is null when the day is not today
 * or when it is still before today's sunrise (then every window of this list is still ahead).
 */
function relStatus(startRel: number, endRel: number, nowRel: number | null): RowStatus | null {
  if (nowRel === null) return null;
  if (nowRel >= startRel && nowRel < endRel) return 'live';
  return nowRel >= endRel ? 'done' : 'upcoming';
}

/** Minutes after sunrise for a clock minute (0..1439 or unwrapped), on the sunrise → next-sunrise day. */
function toRel(min: number, sunriseMin: number): number {
  return (((min - sunriseMin) % 1440) + 1440) % 1440;
}

const StatusBadge: React.FC<{ language: Language; status: RowStatus | null }> = ({ language, status }) =>
  status === 'live' ? (
    <span className="shrink-0 rounded-full bg-dj-accent/15 px-2 py-0.5 text-xs font-semibold text-dj-accent">
      {pick(language, { or: 'ଏବେ', hi: 'अभी', en: 'Now' })}
    </span>
  ) : null;

const HalfToggle: React.FC<{
  language: Language;
  half: 'day' | 'night';
  onPick: (h: 'day' | 'night') => void;
  testIdPrefix: string;
}> = ({ language, half, onPick, testIdPrefix }) => (
  <div
    role="tablist"
    aria-label={pick(language, { or: 'ଦିବା ବା ରାତ୍ରି', hi: 'दिन या रात', en: 'Day or night' })}
    className="md:hidden mb-3 flex gap-1 rounded-full border border-dj-line bg-dj-surface-2 p-1"
  >
    {(['day', 'night'] as const).map((id) => (
      <button
        key={id}
        type="button"
        role="tab"
        aria-selected={half === id}
        data-testid={`${testIdPrefix}-${id}`}
        onClick={() => onPick(id)}
        className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-full px-3 min-h-[2.75rem] text-sm font-semibold cursor-pointer transition-colors ${
          half === id ? 'bg-dj-accent text-dj-on-accent' : 'text-dj-text hover:bg-dj-surface'
        }`}
      >
        {id === 'day' ? <Sun className="h-4 w-4" aria-hidden="true" /> : <Moon className="h-4 w-4" aria-hidden="true" />}
        {id === 'day'
          ? pick(language, { or: 'ଦିବା', hi: 'दिन', en: 'Day' })
          : pick(language, { or: 'ରାତ୍ରି', hi: 'रात', en: 'Night' })}
      </button>
    ))}
  </div>
);

// ─────────────────────────────────────────────────────────────────────────────
// HORA
// ─────────────────────────────────────────────────────────────────────────────
const HORA_GUIDE: Record<PlanetaryHoraSlot['planetKey'], { hi: string; en: string }> = {
  sun: {
    hi: 'सरकारी काम, बड़े अधिकारियों से भेंट, दवा शुरू करना व माणिक्य धारण के लिए अच्छा।',
    en: 'Good for government work, meeting officials, starting medicine and wearing ruby.',
  },
  venus: {
    hi: 'नए वस्त्र, आभूषण, सुगंध, सौंदर्य, कला, संगीत व विवाह की बात के लिए शुभ।',
    en: 'New clothes, jewellery, perfume, beauty, arts, music and marriage talks.',
  },
  mercury: {
    hi: 'व्यापार, नए अनुबंध पर हस्ताक्षर, हिसाब-किताब, पढ़ाई व लेखन।',
    en: 'Business, signing new contracts, accounts, study and writing.',
  },
  moon: {
    hi: 'जल से जुड़े काम, लंबी यात्रा, गृह प्रवेश, दूध/भोजन का व्यापार व पारिवारिक कार्य।',
    en: 'Water-related work, long journeys, housewarming, dairy/food business and family matters.',
  },
  saturn: {
    hi: 'कोई नया शुभ काम न करें। लोहा, तेल, मशीनरी व पेड़ लगाने के लिए ठीक।',
    en: 'Avoid new auspicious work. Fine for iron, oil, machinery and planting trees.',
  },
  jupiter: {
    hi: 'सभी शुभ कार्य, पूजा, यज्ञ, विद्यारंभ, सोना खरीदना व धार्मिक अनुष्ठान।',
    en: 'All auspicious work, puja, yajna, starting studies, buying gold and religious rites.',
  },
  mars: {
    hi: 'भूमि खरीद, शस्त्र, अग्नि से जुड़े काम, कर्ज़ चुकाना व साहसिक कदम।',
    en: 'Buying land, weapons, fire-related work, repaying loans and bold steps.',
  },
};

const HORA_NATURE: Record<PlanetaryHoraSlot['nature'], { label: Tr; cls: string; dot: string }> = {
  shubh: { label: { or: 'ଶୁଭ', hi: 'शुभ', en: 'Good' }, cls: 'bg-dj-good/15 text-dj-good', dot: 'bg-dj-good' },
  ashubh: { label: { or: 'ଅଶୁଭ', hi: 'अशुभ', en: 'Avoid' }, cls: 'bg-dj-bad/15 text-dj-bad', dot: 'bg-dj-bad' },
  sam: { label: { or: 'ସାଧାରଣ', hi: 'सामान्य', en: 'Neutral' }, cls: 'bg-dj-info/15 text-dj-info', dot: 'bg-dj-info' },
};

interface HoraCardProps {
  language: Language;
  formatTime: (s: string) => string;
  horas: PlanetaryHoraSlot[];
  /** Rahu Kaal and Yamaganda: named on every hour they touch. */
  avoid?: AvoidWindow[];
  /** IST minutes after midnight when the selected day is today; null for other days. */
  nowIstMinutes: number | null;
}

export const PanjikaHoraCard: React.FC<HoraCardProps> = ({ language, formatTime, horas, avoid = [], nowIstMinutes }) => {
  const [showDone, setShowDone] = useState(false);
  const sunriseMin = horas[0]?.startMinutes ?? 360;
  const nowRel =
    nowIstMinutes === null ? null : nowIstMinutes < sunriseMin ? null : nowIstMinutes - sunriseMin;
  const rows = horas.map((h) => {
    const s = toRel(h.startMinutes, sunriseMin);
    let e = toRel(h.endMinutes, sunriseMin);
    if (e <= s) e = 1440;
    return { h, status: relStatus(s, e, nowRel) };
  });
  const liveRow = rows.find((r) => r.status === 'live');

  const [picked, setPicked] = useState<'day' | 'night' | null>(null);
  useEffect(() => setPicked(null), [sunriseMin, horas.length]);
  const half: 'day' | 'night' = picked ?? (liveRow?.h.period === 'night' ? 'night' : 'day');

  const name = (h: PlanetaryHoraSlot) =>
    language === 'or' ? h.planetNameOr : language === 'hi' ? h.planetNameHi : h.planetNameEn;
  const guide = (h: PlanetaryHoraSlot) =>
    language === 'or' ? h.recommendationOr : HORA_GUIDE[h.planetKey][language === 'hi' ? 'hi' : 'en'];

  const renderList = (period: 'day' | 'night') => {
    const list = rows.filter((r) => r.h.period === period);
    // On phones the running hour comes first: finished ones wait behind one button
    const doneCount = list.filter((r) => r.status === 'done').length;
    const foldable = doneCount > 0 && doneCount < list.length;
    return (
    <div
      data-testid={`panjika-hora-${period}-list`}
      className={`rounded-2xl border border-dj-line bg-dj-surface-2 p-2 ${half === period ? '' : 'hidden md:block'}`}
    >
      <div className="flex items-center gap-1.5 px-1.5 pb-1.5 text-sm font-semibold">
        {period === 'day' ? (
          <Sun className="h-4 w-4 text-dj-accent" aria-hidden="true" />
        ) : (
          <Moon className="h-4 w-4 text-dj-info" aria-hidden="true" />
        )}
        {period === 'day'
          ? pick(language, { or: 'ଦିବା ହୋରା (୧୨)', hi: 'दिन की होरा (१२)', en: 'Day Horas (12)' })
          : pick(language, { or: 'ରାତ୍ରି ହୋରା (୧୨)', hi: 'रात की होरा (१२)', en: 'Night Horas (12)' })}
      </div>
      {foldable && <FinishedToggle language={language} count={doneCount} open={showDone} onToggle={() => setShowDone((v) => !v)} testId={`hora-finished-${period}`} />}
      <ul className="space-y-1">
        {list.map(({ h, status }) => {
            const nat = HORA_NATURE[h.nature];
            const inBad = avoidPartsIn(h.startMinutes, h.endMinutes, avoid);
            return (
              <li key={h.index} data-testid={`panjika-hora-row-${h.index}`} className={foldable && status === 'done' && !showDone ? 'max-md:hidden' : undefined}>
                <details
                  open={status === 'live' || undefined}
                  className={`group rounded-xl border ${
                    status === 'live' ? 'border-dj-accent bg-dj-accent/10' : 'border-dj-line bg-dj-surface'
                  } ${status === 'done' ? 'opacity-60' : ''}`}
                >
                  <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-2 gap-y-0.5 px-3 py-2 min-h-[2.75rem] [&::-webkit-details-marker]:hidden">
                    <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${nat.dot}`} aria-hidden="true" />
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                        <span className="text-sm font-semibold leading-snug">{name(h)}</span>
                        <span className={`rounded-full px-1.5 text-xs font-semibold ${nat.cls}`}>{pick(language, nat.label)}</span>
                        <StatusBadge language={language} status={status} />
                      </span>
                    </span>
                    <span className="shrink-0 text-sm font-medium tabular-nums">
                      {timeRange(formatTime(istMinutesToClock(h.startMinutes)), formatTime(istMinutesToClock(h.endMinutes)))}
                    </span>
                    <ChevronDown
                      className="h-4 w-4 shrink-0 text-dj-muted transition-transform group-open:rotate-180"
                      aria-hidden="true"
                    />
                    {/* On a line of its own, under the name and the time */}
                    {inBad.map((w) => (
                      <span key={w.label} data-testid={`panjika-hora-avoid-${h.index}`} className="basis-full pl-[1.125rem] text-xs font-semibold leading-snug text-dj-bad">
                        {w.label} {timeRange(formatTime(istMinutesToClock(w.startMin)), formatTime(istMinutesToClock(w.endMin)))}
                      </span>
                    ))}
                  </summary>
                  <p className="px-3 pb-2.5 pl-[2.125rem] text-sm leading-snug text-dj-muted">{guide(h)}</p>
                </details>
              </li>
            );
          })}
      </ul>
    </div>
    );
  };

  return (
    <section data-testid="panjika-hora-card" className={cardCls}>
      <h3 data-card-title="" className="flex items-center gap-2 text-base font-semibold">
        <Orbit className="h-4 w-4 text-dj-accent" aria-hidden="true" />
        {pick(language, { or: 'ଗ୍ରହ ହୋରା (୨୪ ଘଣ୍ଟା)', hi: 'ग्रह होरा (२४ घंटे)', en: 'Planetary Hora (24 hours)' })}
        <TwinkleStars seed={9} />
      </h3>
      <p className="mt-1 mb-3 text-sm leading-snug text-dj-muted">
        {pick(language, {
          or: 'ସୂର୍ଯ୍ୟୋଦୟରୁ ପ୍ରତି ହୋରାର ଅଧିପତି ଗ୍ରହ। ଶୁଭ ଗ୍ରହର ହୋରାରେ କାମ ଆରମ୍ଭ କରନ୍ତୁ — ଧାଡ଼ି ଛୁଇଁଲେ କ’ଣ କରିବେ ଦେଖାଯିବ।',
          hi: 'सूर्योदय से हर होरा का स्वामी ग्रह। शुभ ग्रह की होरा में काम शुरू करें — पंक्ति छूने पर उसमें क्या करें, दिखेगा।',
          en: 'The ruling planet of each hour from sunrise. Start work in a good planet’s Hora — tap a row to see what suits it.',
        })}
      </p>
      <HalfToggle language={language} half={half} onPick={setPicked} testIdPrefix="hora-toggle" />
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {renderList('day')}
        {renderList('night')}
      </div>
    </section>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// LAGNA
// ─────────────────────────────────────────────────────────────────────────────
const LAGNA_NATURE: Record<DailyLagnaInfo['nature'], { label: Tr; hint: Tr }> = {
  chara: {
    label: { or: 'ଚର', hi: 'चर', en: 'Movable' },
    hint: { or: 'ଯାତ୍ରା ଓ ଗତିଶୀଳ କାମ', hi: 'यात्रा व चलने वाले काम', en: 'travel & moving work' },
  },
  sthira: {
    label: { or: 'ସ୍ଥିର', hi: 'स्थिर', en: 'Fixed' },
    hint: { or: 'ବିବାହ, ଗୃହପ୍ରବେଶ ଓ ସ୍ଥାୟୀ କାମ', hi: 'विवाह, गृह प्रवेश व स्थायी काम', en: 'marriage, housewarming & lasting work' },
  },
  dwiswabhava: {
    label: { or: 'ଦ୍ୱିସ୍ୱଭାବ', hi: 'द्विस्वभाव', en: 'Dual' },
    hint: { or: 'ଶିକ୍ଷା, ପୂଜା ଓ ସଂସ୍କାର', hi: 'शिक्षा, पूजा व संस्कार', en: 'study, puja & samskaras' },
  },
};

const LAGNA_GUIDE: Array<{ hi: string; en: string }> = [
  { hi: 'यात्रा, वाहन खरीद व नए उद्यम के लिए उत्तम।', en: 'Good for travel, buying vehicles and new ventures.' },
  { hi: 'विवाह, गृह प्रवेश, मंदिर प्रतिष्ठा व स्थायी संपत्ति खरीद के लिए श्रेष्ठ।', en: 'Best for marriage, housewarming, temple consecration and buying property.' },
  { hi: 'विद्यारंभ, उपनयन, पूजा व शिक्षा के लिए शुभ।', en: 'Good for starting studies, sacred thread, puja and education.' },
  { hi: 'जल यात्रा, स्थान परिवर्तन व रचनात्मक काम के लिए अनुकूल।', en: 'Favourable for water journeys, relocation and creative work.' },
  { hi: 'राजकीय काम, नौकरी जॉइन करना, प्रतिष्ठा व गृह प्रवेश के लिए श्रेष्ठ।', en: 'Best for official work, joining a job, consecration and housewarming.' },
  { hi: 'बैंकिंग, हिसाब, व्यापार अनुबंध व व्रत के लिए शुभ।', en: 'Good for banking, accounts, business deals and vrats.' },
  { hi: 'व्यापार, विवाह की बात, कला व संगीत के लिए अनुकूल।', en: 'Favourable for trade, marriage talks, arts and music.' },
  { hi: 'साधना, यंत्र स्थापना व गृह प्रतिष्ठा के लिए श्रेष्ठ।', en: 'Best for spiritual practice, installing yantras and house rituals.' },
  { hi: 'गुरु दीक्षा, यज्ञ, देव पूजा व तीर्थयात्रा के लिए अति शुभ।', en: 'Very good for guru diksha, yajna, worship and pilgrimage.' },
  { hi: 'खेती, निर्माण कार्य व वाहन चलाने के लिए शुभ।', en: 'Good for farming, construction and driving.' },
  { hi: 'घर बनाना, स्थायी संस्था व समाज सेवा के लिए श्रेष्ठ।', en: 'Best for building a home, lasting organisations and social service.' },
  { hi: 'साधना, दान-धर्म, विवाह व उपनयन के लिए उत्तम।', en: 'Good for spiritual practice, charity, marriage and sacred thread.' },
];

interface LagnaCardProps {
  language: Language;
  formatNumber: (n: number | string) => string;
  formatTime: (s: string) => string;
  lagnas: DailyLagnaInfo[];
  /** Sunset, minutes after midnight: the book has a chapter for the day and one for the night. */
  sunsetMin?: number;
  /** IST minutes after midnight when the selected day is today; null for other days. */
  nowIstMinutes: number | null;
}

export const PanjikaLagnaCard: React.FC<LagnaCardProps> = ({ language, formatNumber, formatTime, lagnas, sunsetMin = 1080, nowIstMinutes }) => {
  const sunriseMin = lagnas[0]?.startMinutes ?? 360;
  const nowRel =
    nowIstMinutes === null ? null : nowIstMinutes < sunriseMin ? null : nowIstMinutes - sunriseMin;

  const durationLabel = (mins: number) => {
    const h = Math.floor(mins / 60);
    const m = Math.round(mins % 60);
    if (h === 0) return pick(language, { or: `${formatNumber(m)} ମି`, hi: `${formatNumber(m)} मि`, en: `${m} min` });
    return pick(language, {
      or: `${formatNumber(h)} ଘଣ୍ଟା ${formatNumber(m)} ମି`,
      hi: `${formatNumber(h)} घं ${formatNumber(m)} मि`,
      en: `${h} h ${m} min`,
    });
  };
  const guide = (l: DailyLagnaInfo) => {
    if (language === 'or') {
      const parts = l.suitabilityOr.split(' - ');
      return parts.length > 1 ? parts.slice(1).join(' - ') : l.suitabilityOr;
    }
    return LAGNA_GUIDE[l.rashiIdx]?.[language === 'hi' ? 'hi' : 'en'] ?? '';
  };
  const statusOf = (l: DailyLagnaInfo) => relStatus(l.startMinutes - sunriseMin, l.endMinutes - sunriseMin, nowRel);
  const keyOf = (l: DailyLagnaInfo) => `${l.index}|${l.rashiIdx}|${l.startMinutes}|${statusOf(l) === 'live'}`;
  const live = lagnas.find((l) => statusOf(l) === 'live');
  const liveKey = live && keyOf(live);
  const lord = (l: DailyLagnaInfo) => (language === 'or' ? l.lordOr : language === 'hi' ? l.lordHi : l.lordEn);

  return (
    <section data-testid="panjika-lagna-card" className={cardCls}>
      <h3 data-card-title="" className="flex items-center gap-2 text-base font-semibold">
        <Sunrise className="h-4 w-4 text-dj-accent" aria-hidden="true" />
        {pick(language, { or: 'ଲଗ୍ନ ସାରଣୀ', hi: 'लग्न सारणी', en: 'Lagna table (rising signs)' })}
        <TwinkleStars seed={10} />
      </h3>
      <p className="mt-1 mb-3 text-sm leading-snug text-dj-muted">
        {pick(language, {
          or: 'ସୂର୍ଯ୍ୟୋଦୟରୁ ପରଦିନ ସୂର୍ଯ୍ୟୋଦୟ ପର୍ଯ୍ୟନ୍ତ ପୂର୍ବ ଦିଗରେ ଉଦୟ ହେଉଥିବା ରାଶି। ସ୍ଥିର ଲଗ୍ନ ବିବାହ ଓ ଗୃହପ୍ରବେଶ ପାଇଁ ଶ୍ରେଷ୍ଠ।',
          hi: 'सूर्योदय से अगले सूर्योदय तक पूर्व में उदय होने वाली राशि। स्थिर लग्न विवाह व गृह प्रवेश के लिए श्रेष्ठ।',
          en: 'The sign rising in the east from sunrise to the next sunrise. Fixed Lagnas are best for marriage and housewarming.',
        })}
      </p>
      <FlowBook
        testId="panjika-lagna-book"
        startKey={liveKey}
        groupTitle={(g) => (g === 'day' ? pick(language, { or: 'ଦିନର ଲଗ୍ନ', hi: 'दिन के लग्न', en: 'Lagnas of the day' }) : pick(language, { or: 'ରାତିର ଲଗ୍ନ', hi: 'रात के लग्न', en: 'Lagnas of the night' }))}
        groupTab={(g) => (g === 'day' ? pick(language, { or: 'ଦିନ', hi: 'दिन', en: 'Day' }) : pick(language, { or: 'ରାତି', hi: 'रात', en: 'Night' }))}
        items={lagnas.map((l) => {
          const status = statusOf(l);
          const nat = LAGNA_NATURE[l.nature];
          return { key: keyOf(l), group: l.startMinutes < sunsetMin ? 'day' : 'night', node: (
            <div data-testid={`panjika-lagna-row-${l.index}`}>
              <div
                className={`rounded-xl border ${
                  status === 'live' ? 'border-dj-accent bg-dj-accent/10' : 'border-dj-line bg-dj-surface-2'
                } ${status === 'done' ? 'opacity-60' : ''}`}
              >
                <div className="flex items-center gap-2 px-3 pt-2 pb-1">
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                      <span className="text-sm font-semibold leading-snug">
                        {TWELVE_RASHIS[l.rashiIdx]?.name[language] ?? l.rashiNameEn}
                      </span>
                      <span
                        className={`rounded-full px-1.5 text-xs font-semibold ${
                          l.nature === 'sthira' ? 'bg-dj-good/15 text-dj-good' : 'bg-dj-line text-dj-text'
                        }`}
                      >
                        {pick(language, nat.label)}
                      </span>
                      <StatusBadge language={language} status={status} />
                    </span>
                    <span className="block text-xs text-dj-muted leading-snug">
                      {pick(language, { or: 'ସ୍ୱାମୀ', hi: 'स्वामी', en: 'Lord' })}: {lord(l)} · {durationLabel(l.durationMinutes)}
                    </span>
                  </span>
                  <span className="shrink-0 text-sm font-medium tabular-nums">
                    {timeRange(formatTime(istMinutesToClock(l.startMinutes)), formatTime(istMinutesToClock(l.endMinutes)))}
                  </span>
                </div>
                <p className="px-3 pb-2 text-sm leading-snug text-dj-muted">
                  <span className="font-medium text-dj-text">
                    {pick(language, nat.label)} {pick(language, { or: 'ଲଗ୍ନ', hi: 'लग्न', en: 'Lagna' })}
                  </span>{' '}
                  ({pick(language, nat.hint)}) — {guide(l)}
                </p>
              </div>
            </div>
          ) };
        })}
      />
      <Suspense fallback={null}>
        <div data-testid="panjika-lagna-wheel" className="dj-stage mt-3 overflow-hidden rounded-2xl p-2">
          <BhachakraLagnaRing3D lagnas={lagnas} isToday={nowIstMinutes !== null} language={language} formatNumber={formatNumber} />
        </div>
      </Suspense>
    </section>
  );
};
