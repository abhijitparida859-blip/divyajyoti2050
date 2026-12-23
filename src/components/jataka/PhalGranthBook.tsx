// ============================================================================
//  PHAL GRANTH — every written reading of the Kundali as one small book with a
//  gold frame: life readings, life areas, the 12 houses, yogas and doshas, Nadi and
//  gems. All words come from the chart engine (chartData); nothing is made up here.
// ============================================================================
import React, { useMemo } from 'react';
import { useI18n } from '../../localization/i18n';
import { getLocalizedNativeName } from '../../localization/nameTransliteration';
import { getDashaPhala } from '../../core/jataka/yearly_forecast_engine';
import { TRADITION_NOTE } from '../../core/jataka/traditionWords';
import type { BirthChartData } from '../../types/jataka';
import { FlowBook, type FlowItem } from '../book/FlowBook';
import { LockCard, useToolOpen } from '../commerce/ToolLock';

type Tri = { en: string; hi: string; or: string };

export const GRANTH_CHAPTERS = ['parichay', 'kshetra', 'bhava', 'dosha', 'nadi', 'ratna'] as const;
export type GranthChapter = (typeof GRANTH_CHAPTERS)[number];

const CHAPTER_TITLE: Record<GranthChapter, Tri> = {
  parichay: { or: 'ଜନ୍ମ ପରିଚୟ', hi: 'जन्म परिचय', en: 'Birth at a glance' },
  kshetra: { or: 'ଜୀବନ କ୍ଷେତ୍ର', hi: 'जीवन क्षेत्र', en: 'Areas of life' },
  bhava: { or: '୧୨ ଭାବ', hi: '१२ भाव', en: 'The 12 houses' },
  dosha: { or: 'ଯୋଗ ଓ ଦୋଷ', hi: 'योग व दोष', en: 'Yogas & doshas' },
  nadi: { or: 'ଭୃଗୁ ନାଡ଼ୀ', hi: 'भृगु नाड़ी', en: 'Bhrigu Nadi' },
  ratna: { or: 'ରତ୍ନ', hi: 'रत्न', en: 'Gems' },
};

const Head: React.FC<{ children: React.ReactNode; tag?: React.ReactNode }> = ({ children, tag }) => (
  <div className="flex items-start justify-between gap-2">
    <h4 className="text-[0.9375rem] font-bold leading-snug text-dj-accent">{children}</h4>
    {tag}
  </div>
);
const Para: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <p className="mt-0.5 text-sm leading-relaxed text-dj-text">{children}</p>
);
const Note: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <p className="mt-1 text-[0.8125rem] leading-snug text-dj-muted">
    <span className="font-bold text-dj-accent-2">{label}: </span>
    {children}
  </p>
);
const Tag: React.FC<{ tone: 'good' | 'bad' | 'info' | 'muted'; children: React.ReactNode }> = ({ tone, children }) => {
  const cls = {
    good: 'border-dj-good/50 text-dj-good',
    bad: 'border-dj-bad/50 text-dj-bad',
    info: 'border-dj-info/50 text-dj-info',
    muted: 'border-dj-line text-dj-muted',
  }[tone];
  return <span className={`shrink-0 rounded-full border px-2 py-px text-[0.6875rem] font-bold leading-tight ${cls}`}>{children}</span>;
};

/** The items of the book, one short block each, so every block fits on a page at any text size. */
export function buildGranthItems(
  chart: BirthChartData,
  language: 'or' | 'hi' | 'en',
  tx: { tRashi: (s: string) => string; tGraha: (s: string) => string; tNakshatra: (s: string) => string; formatNumber: (n: number | string) => string; padaLabel: string },
  birthLine: string
): FlowItem[] {
  const L = (tri: Tri | undefined) => (tri ? String(tx.formatNumber(tri[language] || tri.en)) : '');
  const t3 = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);
  const { tRashi, tGraha, tNakshatra, formatNumber } = tx;
  const items: FlowItem[] = [];
  const moon = chart.planets.Chandra;
  const maha = chart.currentDasha.mahadasha;
  const antar = chart.currentDasha.antardasha;

  // ── Birth at a glance ──
  const name = (getLocalizedNativeName(chart.nativeName, language) || chart.nativeName || '').trim();
  items.push({
    key: 'parichay-name',
    group: 'parichay',
    node: (
      <div className="text-center">
        {name && <div className="text-lg font-bold leading-snug text-dj-text">{name}</div>}
        <div className="mt-0.5 text-[0.8125rem] leading-snug text-dj-muted">{birthLine.replace(/\d+/g, (n) => tx.formatNumber(Number(n)))}</div>
        <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1.5 text-left text-[0.8125rem] leading-snug">
          {[
            [t3('ଜନ୍ମ ଲଗ୍ନ', 'जन्म लग्न', 'Ascendant'), tRashi(chart.ascendantSign)],
            [t3('ଚନ୍ଦ୍ର ରାଶି', 'चन्द्र राशि', 'Moon sign'), tRashi(moon.sign)],
            [t3('ନକ୍ଷତ୍ର', 'नक्षत्र', 'Nakshatra'), `${tNakshatra(moon.nakshatra)} (${tx.padaLabel} ${formatNumber(moon.pada)})`],
            [t3('ଚାଲୁ ଦଶା', 'चालू दशा', 'Running dasha'), `${tGraha(maha)} / ${tGraha(antar)}`],
          ].map(([k, v]) => (
            <div key={k} className="border-b border-dotted border-dj-line pb-1">
              <span className="block text-[0.6875rem] font-semibold text-dj-muted">{k}</span>
              <span className="font-bold text-dj-text">{v}</span>
            </div>
          ))}
        </div>
      </div>
    ),
  });
  items.push({
    key: 'parichay-dasha',
    group: 'parichay',
    node: (
      <div>
        <Head>{t3(`${tGraha(maha)} ମହାଦଶା`, `${tGraha(maha)} महादशा`, `${tGraha(maha)} Mahadasha`)}</Head>
        <Para>{L(getDashaPhala(maha))}</Para>
      </div>
    ),
  });

  if (chart.predictions?.personality) {
    items.push({
      key: 'parichay-nature',
      group: 'parichay',
      node: <div><Head>{t3('ସ୍ୱଭାବ', 'स्वभाव', 'Nature')}</Head><Para>{L(chart.predictions.personality)}</Para></div>,
    });
  }

  // ── Areas of life ──
  for (const d of chart.lifeDomains?.domains ?? []) {
    items.push({
      key: `kshetra-${d.domainId}`,
      group: 'kshetra',
      node: (
        <div>
          <Head>{L(d.title)}</Head>
          <Para>{L(d.analysis)}</Para>
          {d.milestoneYears.length > 0 && (
            <Note label={t3('ଏହି ଗ୍ରହଙ୍କ ଦଶା ଆରମ୍ଭ ବୟସ', 'इन ग्रहों की दशा शुरू होने की आयु', 'Ages at which a dasha of these planets begins')}>{d.milestoneYears.map(y => formatNumber(y)).join(', ')}</Note>
          )}
          {L(d.strategicRemedy) && <Note label={t3('ପରମ୍ପରାର ପୂଜା', 'परंपरा की पूजा', 'Worship by tradition')}>{L(d.strategicRemedy)}</Note>}
        </div>
      ),
    });
  }

  // ── The 12 houses ──
  for (const b of chart.bhavaAnalysis?.bhavas ?? []) {
    items.push({
      key: `bhava-${b.houseNumber}`,
      group: 'bhava',
      node: (
        <div>
          <Head tag={<Tag tone={b.savBindus >= 28 ? 'good' : 'muted'}>{formatNumber(b.savBindus)} {t3('ବିନ୍ଦୁ', 'बिंदु', 'bindus')}</Tag>}>{L(b.houseName)}</Head>
          <p className="text-[0.75rem] leading-snug text-dj-muted">
            {tRashi(b.sign)} • {t3('ସ୍ୱାମୀ', 'स्वामी', 'lord')} {tGraha(b.lord)} • {L(b.keyThemes)}
          </p>
          <Para>{L(b.detailedPrediction)}</Para>
        </div>
      ),
    });
  }

  // ── Yogas & doshas ──
  const mg = chart.manglik;
  items.push({
    key: 'dosha-manglik',
    group: 'dosha',
    node: (
      <div>
        <Head
          tag={
            <Tag tone={mg.isManglik ? 'bad' : 'good'}>
              {mg.isManglik
                ? t3(
                    mg.severity === 'High' ? 'ଉଚ୍ଚ' : mg.severity === 'Moderate' ? 'ମଧ୍ୟମ' : 'ସାମାନ୍ୟ',
                    mg.severity === 'High' ? 'उच्च' : mg.severity === 'Moderate' ? 'मध्यम' : 'सामान्य',
                    mg.severity === 'High' ? 'High' : mg.severity === 'Moderate' ? 'Moderate' : 'Mild'
                  )
                : t3('ନାହିଁ', 'नहीं', 'No')}
            </Tag>
          }
        >
          {t3('ମାଙ୍ଗଳିକ ଦୋଷ', 'मांगलिक दोष', 'Manglik dosha')}
        </Head>
        <Para>{L(mg.description)}</Para>
        {mg.cancellationReasons.length > 0 && (
          <Note label={t3('ଦୋଷ ଭଙ୍ଗ', 'दोष भंग', 'Cancelled by')}>{mg.cancellationReasons.map(r => L(r)).join(' • ')}</Note>
        )}
      </div>
    ),
  });
  const ks = chart.kalaSarpa;
  items.push({
    key: 'dosha-kalasarpa',
    group: 'dosha',
    node: (
      <div>
        <Head tag={<Tag tone={ks.hasDosha && !ks.isCancelled ? 'bad' : 'good'}>{ks.hasDosha ? (ks.isCancelled ? t3('ଭଙ୍ଗ', 'भंग', 'Cancelled') : t3('ଅଛି', 'है', 'Yes')) : t3('ନାହିଁ', 'नहीं', 'No')}</Tag>}>
          {ks.hasDosha && L(ks.name) ? L(ks.name) : t3('କାଳସର୍ପ ଯୋଗ', 'कालसर्प योग', 'Kala Sarpa yoga')}
        </Head>
        <Para>{L(ks.description)}</Para>
        {ks.hasDosha && L(ks.remedy) && <Note label={t3('ପୂଜା', 'पूजा', 'Worship')}>{L(ks.remedy)}</Note>}
      </div>
    ),
  });
  const ss = chart.gochara?.sadeSati;
  if (ss) {
    items.push({
      key: 'dosha-sadesati',
      group: 'dosha',
      node: (
        <div>
          <Head tag={<Tag tone={ss.isActive ? 'bad' : 'good'}>{ss.isActive ? L(ss.phaseLocalized) || ss.phase : t3('ନାହିଁ', 'नहीं', 'Not now')}</Tag>}>
            {t3('ସାଢ଼େସାତୀ', 'साढ़ेसाती', 'Sade Sati')}
          </Head>
          <Para>{L(ss.description)}</Para>
          {ss.isActive && L(ss.remedy) && <Note label={t3('ପୂଜା', 'पूजा', 'Worship')}>{L(ss.remedy)}</Note>}
        </div>
      ),
    });
  }
  items.push({ key: 'dosha-note', group: 'dosha', node: <p className="text-[0.8125rem] leading-snug text-dj-muted">{L(TRADITION_NOTE)}</p> });
  for (const y of chart.yogas ?? []) {
    const typeTag =
      y.type === 'Rajayoga'
        ? <Tag tone="good">{t3('ରାଜଯୋଗ', 'राजयोग', 'Rajayoga')}</Tag>
        : y.type === 'Auspicious'
        ? <Tag tone="info">{t3('ଶୁଭ', 'शुभ', 'Good')}</Tag>
        : <Tag tone="bad">{t3('ଅଶୁଭ', 'अशुभ', 'Hard')}</Tag>;
    items.push({
      key: `dosha-yoga-${y.id}`,
      group: 'dosha',
      node: (
        <div>
          <Head tag={typeTag}>{L(y.name)}</Head>
          <Para>{L(y.description)}</Para>
          {L(y.effect) && <Note label={t3('ପରମ୍ପରାରେ', 'परंपरा में', 'Tradition')}>{L(y.effect)}</Note>}
        </div>
      ),
    });
  }

  // ── Bhrigu Nadi ──
  const nadi = chart.nadiAstrology;
  if (nadi) {
    if (L(nadi.karmicMissionSummary)) {
      items.push({
        key: 'nadi-summary',
        group: 'nadi',
        node: <div><Head>{t3('ନାଡ଼ୀ ପରମ୍ପରା', 'नाड़ी परंपरा', 'The Nadi tradition')}</Head><Para>{L(nadi.karmicMissionSummary)}</Para></div>,
      });
    }
    nadi.combinations.forEach((c, i) => {
      items.push({
        key: `nadi-${i}`,
        group: 'nadi',
        node: (
          <div>
            <Head>{L(c.title)}</Head>
            <Para>{L(c.karmicManifestation)}</Para>
            {L(c.destinyPattern) && <Note label={t3('ପରମ୍ପରାରେ', 'परंपरा में', 'Tradition')}>{L(c.destinyPattern)}</Note>}
          </div>
        ),
      });
    });
  }

  // ── Gems ──
  (chart.remedies?.gemstones ?? []).forEach((g, i) => {
    items.push({
      key: `ratna-${i}`,
      group: 'ratna',
      node: (
        <div>
          <Head tag={<Tag tone="info">{L(g.typeName)}</Tag>}>{L(g.gemstone)}</Head>
          <p className="text-[0.75rem] leading-snug text-dj-muted">
            {tGraha(g.rulingPlanet)} • {L(g.metal)} • {L(g.finger)} • {L(g.dayToWear)}
          </p>
          {L(g.benefits) && <Para>{L(g.benefits)}</Para>}
          {L(g.safetyNote) && <Note label={t3('ଧ୍ୟାନ ଦିଅନ୍ତୁ', 'ध्यान दें', 'Please note')}>{L(g.safetyNote)}</Note>}
        </div>
      ),
    });
  });

  return items;
}

/**
 * What everybody reads: the introduction, the doshas with their cancellation and remedy, and the gems.
 * A dosha is never shown without its remedy, and neither is ever sold.
 */
export const isFreeGranthItem = (item: { key: string; group: string }): boolean =>
  item.group === 'parichay' || item.group === 'ratna' || (item.group === 'dosha' && !item.key.startsWith('dosha-yoga-'));

/** The book of readings of one Kundali. */
export const PhalGranthBook: React.FC<{ chartData: BirthChartData; birthLine: string; startChapter?: string }> = ({
  chartData,
  birthLine,
  startChapter,
}) => {
  const { language, tRashi, tGraha, tNakshatra, formatNumber, t } = useI18n();
  const open = useToolOpen('kundali:granth');
  const all = useMemo(
    () =>
      buildGranthItems(chartData, language, { tRashi, tGraha, tNakshatra, formatNumber: n => formatNumber(n), padaLabel: t('pada_label') }, birthLine),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [chartData, language, birthLine]
  );
  const items = open ? all : all.filter(isFreeGranthItem);
  return (
    <div className="space-y-3">
    <FlowBook
      key={open ? 'all' : 'free'}
      items={items}
      paper="granth"
      testId="kundali-granth"
      startKey={startChapter ? items.find(i => i.group === startChapter)?.key : undefined}
      groupTitle={g => CHAPTER_TITLE[g as GranthChapter]?.[language] ?? g}
    />
    {!open && <LockCard id="kundali:granth" />}
    </div>
  );
};

export default PhalGranthBook;
