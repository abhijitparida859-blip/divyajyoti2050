// ============================================================================
//  JEEVAN SAAR — the chart in short: the six areas of life with the house, its
//  lord, where the lord sits and the bindus, and the next five Antardashas with
//  their real dates. Facts of this chart only: no scores, no "golden years".
// ============================================================================
import React, { useMemo } from 'react';
import { Briefcase, Coins, Compass, GraduationCap, Heart, Sun, type LucideIcon } from 'lucide-react';
import { useI18n } from '../../localization/i18n';
import type { BirthChartData, PlanetName } from '../../types/jataka';
import { RASHI_LORDS } from '../../core/jataka/kundali_engine';
import { dateText, formatHouseOrdinal } from '../../core/jataka/jataka_localization';
import { HOUSE_MATTERS, SAV_AVERAGE } from '../../core/jataka/traditionWords';

interface Props {
  chartData: BirthChartData;
  onGoTab: (tabId: string) => void;
}

type Tri = { en: string; hi: string; or: string };

const AREAS: { id: string; house: number; icon: LucideIcon; tone: string; title: Tri }[] = [
  { id: 'nature', house: 1, icon: Sun, tone: 'text-dj-accent', title: { or: 'ଶରୀର ଓ ସ୍ୱଭାବ', hi: 'शरीर व स्वभाव', en: 'Body & nature' } },
  { id: 'career', house: 10, icon: Briefcase, tone: 'text-dj-info', title: { or: 'କର୍ମ ଓ ଆଜୀବିକା', hi: 'कर्म व आजीविका', en: 'Work' } },
  { id: 'wealth', house: 2, icon: Coins, tone: 'text-dj-good', title: { or: 'ଧନ', hi: 'धन', en: 'Money' } },
  { id: 'marriage', house: 7, icon: Heart, tone: 'text-dj-bad', title: { or: 'ବିବାହ', hi: 'विवाह', en: 'Marriage' } },
  { id: 'education', house: 5, icon: GraduationCap, tone: 'text-dj-info', title: { or: 'ବିଦ୍ୟା ଓ ସନ୍ତାନ', hi: 'विद्या व संतान', en: 'Learning & children' } },
  { id: 'dharma', house: 9, icon: Compass, tone: 'text-dj-accent', title: { or: 'ଧର୍ମ ଓ ଭାଗ୍ୟ', hi: 'धर्म व भाग्य', en: 'Dharma & fortune' } },
];

const DIGNITY: Record<string, Tri> = {
  Exalted: { or: 'ଉଚ୍ଚ', hi: 'उच्च', en: 'exalted' },
  Moolatrikona: { or: 'ମୂଳତ୍ରିକୋଣ', hi: 'मूलत्रिकोण', en: 'Moolatrikona' },
  Own: { or: 'ସ୍ୱରାଶି', hi: 'स्वराशि', en: 'own sign' },
  Friendly: { or: 'ମିତ୍ର ରାଶି', hi: 'मित्र राशि', en: "friend's sign" },
  Neutral: { or: 'ସମ ରାଶି', hi: 'सम राशि', en: 'neutral sign' },
  Enemy: { or: 'ଶତ୍ରୁ ରାଶି', hi: 'शत्रु राशि', en: "enemy's sign" },
  Debilitated: { or: 'ନୀଚ', hi: 'नीच', en: 'debilitated' },
};

/** The next Antardashas from today, with the houses their planet rules. */
export function comingAntardashas(chart: BirthChartData, now: number, count = 5) {
  const rows: { maha: PlanetName; antar: PlanetName; startDate: string; endDate: string; running: boolean; rules: number[]; sits: number }[] = [];
  for (const m of chart.dashas) {
    for (const a of m.subDashas ?? []) {
      const start = a.startMs ?? Date.parse(`${a.startDate}T00:00:00Z`);
      const end = a.endMs ?? Date.parse(`${a.endDate}T23:59:59Z`);
      if (end <= now || rows.length >= count) continue;
      rows.push({
        maha: m.planet,
        antar: a.planet,
        startDate: a.startDate,
        endDate: a.endDate,
        running: start <= now,
        rules: chart.houses.map((h, i) => (RASHI_LORDS[h.sign] === a.planet ? i + 1 : 0)).filter(Boolean),
        sits: chart.planets[a.planet].house,
      });
    }
  }
  return rows;
}

export const PlainLifeSummaryAndTimeline: React.FC<Props> = ({ chartData, onGoTab }) => {
  const { language, tGraha, tRashi, formatNumber } = useI18n();
  const L = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);
  const areas = useMemo(
    () =>
      AREAS.map((a) => {
        const sign = chartData.houses[a.house - 1]?.sign ?? chartData.ascendantSign;
        const lord = RASHI_LORDS[sign];
        const pos = chartData.planets[lord];
        return {
          ...a,
          sign,
          lord,
          pos,
          inside: Object.values(chartData.planets).filter((p) => p.house === a.house).map((p) => p.planet),
          bindus: chartData.ashtakavarga.sarvashtakavarga[(chartData.ascendantSignIndex + a.house - 1) % 12],
        };
      }),
    [chartData]
  );
  const periods = useMemo(() => comingAntardashas(chartData, Date.now()), [chartData]);

  return (
    <section data-testid="jataka-plain-life-summary" className="space-y-4">
      <div className="rounded-3xl border border-dj-accent/35 bg-dj-surface p-4 sm:p-5 shadow-lg">
        <h3 className="font-bold text-dj-text text-base">{L('ଜୀବନର ଛଅ କ୍ଷେତ୍ର', 'जीवन के छह क्षेत्र', 'Six areas of life')}</h3>
        <p className="mt-0.5 text-xs leading-relaxed text-dj-muted">
          {L(
            'ପରମ୍ପରାରେ ପ୍ରତ୍ୟେକ କ୍ଷେତ୍ର ଯେଉଁ ଭାବରୁ ଦେଖାଯାଏ, ଆପଣଙ୍କ କୁଣ୍ଡଳୀରେ ତାହାର ଅବସ୍ଥା।',
            'परंपरा में हर क्षेत्र जिस भाव से देखा जाता है, आपकी कुंडली में उसकी स्थिति।',
            'The house tradition reads each area from, and how it stands in your chart.'
          )}
        </p>
        <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {areas.map(({ id, icon: Icon, tone, title, house, sign, lord, pos, inside, bindus }) => (
            <div key={id} data-testid={`jeevan-area-${id}`} className="rounded-2xl border border-dj-line bg-dj-surface-2/70 p-3">
              <div className="flex items-center justify-between gap-2">
                <span className={`flex min-w-0 items-center gap-2 text-sm font-bold ${tone}`}>
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{title[language]}</span>
                </span>
                <span className="shrink-0 text-[0.6875rem] font-bold text-dj-muted">
                  {formatNumber(formatHouseOrdinal(house, language))} {L('ଭାବ', 'भाव', 'house')}
                </span>
              </div>
              <p className="mt-1.5 text-[0.8125rem] leading-snug text-dj-text">
                {tRashi(sign)} • {L('ସ୍ୱାମୀ', 'स्वामी', 'lord')} <b>{tGraha(lord)}</b>:{' '}
                {L(`${formatHouseOrdinal(pos.house, 'or')} ଭାବରେ`, `${formatHouseOrdinal(pos.house, 'hi')} भाव में`, `in the ${formatHouseOrdinal(pos.house, 'en')} house`)
                  .replace(/\d+/g, (n) => String(formatNumber(n)))}
                {DIGNITY[pos.dignity] ? `, ${DIGNITY[pos.dignity][language]}` : ''}
              </p>
              {inside.length > 0 && (
                <p className="mt-0.5 text-xs leading-snug text-dj-muted">
                  {L('ଏଠାରେ ଗ୍ରହ', 'यहाँ ग्रह', 'Planets here')}: {inside.map((p) => tGraha(p)).join(', ')}
                </p>
              )}
              <div className="mt-2 flex items-center gap-2">
                <span className="relative h-1.5 flex-1 rounded-full bg-dj-line/60">
                  <span className={`absolute inset-y-0 left-0 rounded-full ${bindus >= SAV_AVERAGE ? 'bg-dj-good' : 'bg-dj-accent'}`} style={{ width: `${Math.min(100, (bindus / 56) * 100)}%` }} />
                  <span className="absolute -inset-y-0.5 w-0.5 bg-dj-text/60" style={{ left: '50%' }} />
                </span>
                <span className="shrink-0 text-xs font-bold text-dj-text">
                  {formatNumber(bindus)} {L('ବିନ୍ଦୁ', 'बिंदु', 'bindus')}
                </span>
              </div>
            </div>
          ))}
        </div>
        <p className="mt-2.5 text-[0.75rem] leading-snug text-dj-muted">
          {formatNumber(
            L(
              `ବିନ୍ଦୁ = ସର୍ବାଷ୍ଟକବର୍ଗ। ମଝି ରେଖା = ହାରାହାରି ${SAV_AVERAGE}।`,
              `बिंदु = सर्वाष्टकवर्ग। बीच की रेखा = औसत ${SAV_AVERAGE}।`,
              `Bindus = Sarvashtakavarga. The middle line = the average, ${SAV_AVERAGE}.`
            )
          )}
        </p>
      </div>

      {periods.length > 0 && (
        <div data-testid="jeevan-periods" className="rounded-3xl border border-dj-accent/35 bg-dj-surface p-4 sm:p-5 shadow-lg">
          <h3 className="font-bold text-dj-text text-base">{L('ଚାଲୁ ଓ ଆଗାମୀ ଅନ୍ତର୍ଦ୍ଦଶା', 'चालू और आने वाली अंतर्दशा', 'Running and coming Antardashas')}</h3>
          <p className="mt-0.5 text-xs leading-relaxed text-dj-muted">
            {L(
              'ପରମ୍ପରାରେ ଦଶାର ଗ୍ରହ ଯେଉଁ ଭାବର ସ୍ୱାମୀ, ସେହି ବିଷୟ ଦେଖାଯାଏ।',
              'परंपरा में दशा का ग्रह जिन भावों का स्वामी है, उन्हीं विषयों को देखा जाता है।',
              'Tradition looks at the matters of the houses the planet of the period rules.'
            )}
          </p>
          <ol className="mt-3 space-y-2">
            {periods.map((p) => {
              const houses = p.rules.length ? p.rules : [p.sits];
              return (
                <li key={`${p.maha}-${p.antar}-${p.startDate}`} className={`rounded-2xl border p-3 ${p.running ? 'border-dj-accent bg-dj-accent/10' : 'border-dj-line bg-dj-surface-2/70'}`}>
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                    <span className="text-sm font-bold text-dj-text">
                      {tGraha(p.maha)} / {tGraha(p.antar)}
                      {p.running && <span className="ml-2 text-[0.6875rem] font-bold text-dj-accent">{L('ଚାଲୁଛି', 'चल रही है', 'running')}</span>}
                    </span>
                    <span className="text-xs font-semibold text-dj-muted">
                      {formatNumber(dateText(p.startDate, language))} – {formatNumber(dateText(p.endDate, language))}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-dj-muted">
                    {p.rules.length
                      ? L(`${p.rules.join(', ')} ଭାବର ସ୍ୱାମୀ`, `भाव ${p.rules.join(', ')} के स्वामी`, `Lord of house ${p.rules.join(', ')}`).replace(/\d+/g, (n) => String(formatNumber(n)))
                      : L(`${p.sits} ଭାବରେ ଅଛନ୍ତି`, `भाव ${p.sits} में हैं`, `Stands in house ${p.sits}`).replace(/\d+/g, (n) => String(formatNumber(n)))}
                    : {houses.map((h) => HOUSE_MATTERS[h - 1][language]).join('; ')}
                  </p>
                </li>
              );
            })}
          </ol>
          <button
            type="button"
            onClick={() => onGoTab('dashas')}
            className="mt-3 min-h-[2.75rem] rounded-xl bg-dj-accent px-4 text-sm font-bold text-dj-on-accent cursor-pointer"
          >
            {L('ପୂରା ଦଶା ଦେଖନ୍ତୁ', 'पूरी दशा देखें', 'See all periods')}
          </button>
        </div>
      )}
    </section>
  );
};
