import React from 'react';
import { useI18n } from '../../localization/i18n';
import { BirthChartData, PlanetName, PlanetPosition } from '../../types/jataka';
import { DIGNITY_NAMES_TRILINGUAL } from '../../core/jataka/jataka_localization';
import { Gem, Crown, Flame, RotateCcw, TrendingUp, Info, ShieldAlert, Sparkles } from 'lucide-react';

interface Props {
  chartData: BirthChartData;
}

const DIGNITY_WEIGHT: Record<PlanetPosition['dignity'], number> = {
  Exalted: 20,
  Moolatrikona: 16,
  Own: 14,
  Friendly: 10,
  Neutral: 8,
  Enemy: 5,
  Debilitated: 2,
};

export const VargottamaPowerMatrixView: React.FC<Props> = ({ chartData }) => {
  const { language, tGraha, tRashi, formatNumber } = useI18n();

  const planetList: PlanetName[] = [
    'Surya', 'Chandra', 'Mangala', 'Budha', 'Guru', 'Shukra', 'Shani', 'Rahu', 'Ketu'
  ];

  const rows = planetList.map((pName) => {
    const p: PlanetPosition = chartData.planets[pName];
    const isVargottama = p.sign === p.navamshaSign;
    const shadbala = chartData.shadbala?.planets?.[pName];
    const strengthPct = shadbala ? shadbala.strengthPercentage : 80;

    // Classical Parashari composite: Dignity + Vargottama (+15) + Shadbala + Chesta Vakri (+4 for true planets) - Asta (-8)
    const dignityScore = DIGNITY_WEIGHT[p.dignity] ?? 8;
    const vargottamaBonus = isVargottama ? 15 : 0;
    const retroBonus = p.isRetrograde && pName !== 'Rahu' && pName !== 'Ketu' ? 4 : 0;
    const combustPenalty = p.isCombust ? -8 : 0;
    const powerIndex = Math.max(
      0,
      Math.min(
        100,
        Math.round(dignityScore * 2 + vargottamaBonus + Math.min(125, strengthPct) * 0.36 + retroBonus + combustPenalty)
      )
    );

    return { pName, p, isVargottama, strengthPct, powerIndex };
  });

  const ranked = [...rows].sort((a, b) => b.powerIndex - a.powerIndex);
  const vargottamaPlanets = rows.filter((r) => r.isVargottama).map((r) => r.pName);
  const strongest = ranked[0];
  const weakest = ranked[ranked.length - 1];

  const powerBarColor = (idx: number) =>
    idx >= 75 ? 'from-dj-good to-dj-good'
      : idx >= 55 ? 'from-dj-accent to-dj-accent'
      : idx >= 35 ? 'from-dj-info to-dj-info'
      : 'from-dj-bad to-dj-bad';

  const dignityBadge = (d: PlanetPosition['dignity']) =>
    d === 'Exalted' ? 'bg-dj-good/20 text-dj-good border-dj-good/40'
    : d === 'Moolatrikona' || d === 'Own' ? 'bg-dj-accent/20 text-dj-accent border-dj-accent/40'
    : d === 'Debilitated' ? 'bg-dj-bad/20 text-dj-bad border-dj-bad/40'
    : d === 'Enemy' ? 'bg-dj-accent-2/20 text-dj-accent border-dj-accent/40'
    : 'bg-dj-muted/20 text-dj-muted border-dj-line/40';

  const T = {
    title: language === 'or' ? 'ବର୍ଗୋତ୍ତମ ଓ ଗ୍ରହ ଶକ୍ତି ମାଟ୍ରିକ୍ସ' : language === 'hi' ? 'वर्गोत्तम एवं ग्रह शक्ति मैट्रिक्स' : 'Vargottama & Planetary Power Matrix',
    subtitle: language === 'or' ? 'ନବଂଶ (D9) ସହିତ ସମାନ ରାଶିରେ ଥିବା ଗ୍ରହ — ଶାସ୍ତ୍ରୀୟ ବର୍ଗୋତ୍ତମ ବଳ।' : language === 'hi' ? 'नवंश (D9) में वही राशि — शास्त्रीय वर्गोत्तम एवं समग्र ग्रह बल।' : 'Planets occupying the SAME sign in D9 (Navamsha) as D1 — a prime classical Parashari strength marker.',
    vargottama: language === 'or' ? 'ବର୍ଗୋତ୍ତମ' : language === 'hi' ? 'वर्गोत्तम' : 'Vargottama',
    motionCol: language === 'or' ? 'ବକ୍ରୀ / ଅସ୍ତ' : language === 'hi' ? 'वक्री / अस्त' : 'Rx / Asta',
    strongest: language === 'or' ? 'ସର୍ବାଧିକ ପ୍ରବଳ' : language === 'hi' ? 'सर्वाधिक प्रबल' : 'Strongest',
    weakest: language === 'or' ? 'ଅପେକ୍ଷାକୃତ ଦୁର୍ବଳ' : language === 'hi' ? 'अपेक्षाकृत दुर्बल' : 'Weakest',
    powerIdx: language === 'or' ? 'ଶକ୍ତି ସୂଚକ' : language === 'hi' ? 'शक्ति सूचक' : 'Power Index',
    dignity: language === 'or' ? 'ଅବସ୍ଥା' : language === 'hi' ? 'स्थिति / गरिमा' : 'Dignity',
    d1: language === 'or' ? 'ଲଗ୍ନ (D1)' : language === 'hi' ? 'लग्न (D1)' : 'D1 Rashi',
    d9: language === 'or' ? 'ନବଂଶ (D9)' : language === 'hi' ? 'नवंश (D9)' : 'D9 Navamsha',
    planet: language === 'or' ? 'ଗ୍ରହ' : language === 'hi' ? 'ग्रह' : 'Graha',
    none: language === 'or' ? 'କୌଣସି ବର୍ଗୋତ୍ତମ ଗ୍ରହ ନାହିଁ' : language === 'hi' ? 'कोई वर्गोत्तम ग्रह नहीं' : 'None in this chart',
    note: language === 'or'
      ? 'ବର୍ଗୋତ୍ତମ ଗ୍ରହ ଅତ୍ୟନ୍ତ ପ୍ରବଳ ଓ ଶୁଭଫଳଦାୟୀ ହୁଏ; ବକ୍ରୀ ଗ୍ରହର ଚେଷ୍ଟା ବଳ ଅଧିକ ରହେ କିନ୍ତୁ ଅସ୍ତ ଗ୍ରହ ଦୁର୍ବଳ ହୁଏ।'
      : language === 'hi'
      ? 'वर्गोत्तम ग्रह अत्यंत प्रबल एवं शुभफलदायी होता है; वक्री ग्रह में चेष्टा बल अधिक रहता है जबकि अस्त ग्रह की शक्ति क्षीण होती है।'
      : 'A Vargottama planet acts with exalted stability; retrograde true planets gain Chesta Bala while combust planets lose external radiance.',
  };

  return (
    <div className="bg-dj-surface-2/85 border border-dj-accent/30 rounded-3xl p-4 sm:p-6 shadow-2xl space-y-6">
      {/* Header */}
      <div className="border-b border-dj-line pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-dj-text flex items-center gap-2 font-serif">
            <Gem className="w-5 h-5 text-dj-accent" />
            <span>{T.title}</span>
          </h3>
          <p className="text-xs text-dj-muted mt-1">{T.subtitle}</p>
        </div>
        <div className="flex gap-2 flex-wrap text-xs">
          <div className="bg-dj-good/10 border border-dj-good/40 text-dj-good px-3 py-1 rounded-xl flex items-center gap-1.5 font-medium">
            <Crown className="w-3.5 h-3.5 text-dj-good" />
            <span>{T.strongest}: {strongest ? tGraha(strongest.pName) : '—'}</span>
          </div>
          <div className="bg-dj-accent/10 border border-dj-accent/40 text-dj-accent px-3 py-1 rounded-xl flex items-center gap-1.5 font-medium">
            <Sparkles className="w-3.5 h-3.5 text-dj-accent" />
            <span>{T.vargottama}: {vargottamaPlanets.length ? vargottamaPlanets.map(p => tGraha(p)).join(', ') : T.none}</span>
          </div>
        </div>
      </div>

      {/* Mobile Power Matrix Cards */}
      <div className="md:hidden grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {rows.map((r) => (
          <div key={r.pName} className="rounded-2xl border border-dj-line bg-dj-surface/80 p-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 font-bold text-sm text-dj-text font-serif">
                <span className="w-2.5 h-2.5 rounded-full bg-dj-accent shrink-0" />
                <span>{tGraha(r.pName)}</span>
                {r.isVargottama && (
                  <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-dj-good/20 border border-dj-good/40 text-dj-good text-[0.6875rem] font-sans">
                    <Gem className="w-3 h-3" /> {T.vargottama}
                  </span>
                )}
              </div>
              <span className={`px-2 py-0.5 rounded-lg border text-[0.6875rem] font-bold shrink-0 ${dignityBadge(r.p.dignity)}`}>
                {DIGNITY_NAMES_TRILINGUAL[r.p.dignity]?.[language] ?? r.p.dignity}
              </span>
            </div>

            <div className="flex items-center justify-between text-xs text-dj-muted bg-dj-surface-2/65 rounded-xl px-2.5 py-1.5">
              <span>{T.d1}: <strong className="text-dj-text">{tRashi(r.p.sign)}</strong></span>
              <span className="text-dj-muted">➔</span>
              <span>{T.d9}: <strong className={r.isVargottama ? 'text-dj-good' : 'text-dj-text'}>{tRashi(r.p.navamshaSign)}</strong></span>
            </div>

            <div className="flex items-center gap-2">
              <div className="flex-1 h-2 rounded-full bg-dj-surface-2 overflow-hidden">
                <div className={`h-full rounded-full bg-gradient-to-r ${powerBarColor(r.powerIndex)}`} style={{ width: `${r.powerIndex}%` }} />
              </div>
              <span className="text-[0.6875rem] font-black text-dj-text shrink-0">{formatNumber(r.powerIndex)}</span>
              {r.p.isRetrograde && <RotateCcw className="w-3.5 h-3.5 text-dj-accent shrink-0" />}
              {r.p.isCombust && <Flame className="w-3.5 h-3.5 text-dj-accent shrink-0" />}
            </div>
          </div>
        ))}
      </div>

      {/* Desktop Power Matrix Table */}
      <div className="hidden md:block overflow-x-auto mobile-touch-scroll">
        <table className="w-full text-xs sm:text-sm border-collapse min-w-[600px]">
          <thead>
            <tr className="text-dj-muted border-b border-dj-line">
              <th className="text-left py-2 px-2 font-semibold">{T.planet}</th>
              <th className="text-center py-2 px-2 font-semibold">{T.d1}</th>
              <th className="text-center py-2 px-2 font-semibold">{T.d9}</th>
              <th className="text-center py-2 px-2 font-semibold">{T.dignity}</th>
              <th className="text-center py-2 px-2 font-semibold">{T.vargottama}</th>
              <th className="text-center py-2 px-2 font-semibold">{T.motionCol}</th>
              <th className="text-left py-2 px-2 font-semibold w-40">{T.powerIdx}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.pName} className="border-b border-dj-line/60 hover:bg-dj-surface/40 transition-colors">
                <td className="py-2.5 px-2 font-bold text-dj-text font-serif whitespace-nowrap">
                  <span className="w-2.5 h-2.5 rounded-full bg-dj-accent inline-block mr-1.5" />
                  {tGraha(r.pName)}
                </td>
                <td className="py-2.5 px-2 text-center text-dj-muted">{tRashi(r.p.sign)}</td>
                <td className={`py-2.5 px-2 text-center ${r.isVargottama ? 'text-dj-good font-bold' : 'text-dj-muted'}`}>
                  {tRashi(r.p.navamshaSign)}
                </td>
                <td className="py-2.5 px-2 text-center">
                  <span className={`px-2 py-0.5 rounded-lg border text-[0.6875rem] font-bold ${dignityBadge(r.p.dignity)}`}>
                    {DIGNITY_NAMES_TRILINGUAL[r.p.dignity]?.[language] ?? r.p.dignity}
                  </span>
                </td>
                <td className="py-2.5 px-2 text-center">
                  {r.isVargottama ? (
                    <span className="inline-flex items-center gap-1 text-dj-good font-black" title={T.vargottama}>
                      <Gem className="w-3.5 h-3.5" />✓
                    </span>
                  ) : <span className="text-dj-muted">—</span>}
                </td>
                <td className="py-2.5 px-2 text-center">
                  <span className="inline-flex items-center gap-1.5">
                    {r.p.isRetrograde ? <RotateCcw className="w-3.5 h-3.5 text-dj-accent" /> : null}
                    {r.p.isCombust ? <Flame className="w-3.5 h-3.5 text-dj-accent" /> : null}
                    {!r.p.isRetrograde && !r.p.isCombust ? <span className="text-dj-muted">—</span> : null}
                  </span>
                </td>
                <td className="py-2.5 px-2">
                  <div className="flex items-center gap-2">
                    <div className="flex-1 h-2 rounded-full bg-dj-surface-2 overflow-hidden">
                      <div className={`h-full rounded-full bg-gradient-to-r ${powerBarColor(r.powerIndex)}`} style={{ width: `${r.powerIndex}%` }} />
                    </div>
                    <span className="text-[0.6875rem] font-black text-dj-text w-8 text-right">{formatNumber(r.powerIndex)}</span>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Ranking + Insight Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-dj-good/10 border border-dj-good/30 rounded-2xl p-3 flex items-center gap-3">
          <Crown className="w-6 h-6 text-dj-good shrink-0" />
          <div>
            <div className="text-[0.6875rem] uppercase tracking-wider text-dj-good/80 font-bold">{T.strongest}</div>
            <div className="text-sm font-black text-dj-text">{strongest ? `${tGraha(strongest.pName)} (${formatNumber(strongest.powerIndex)})` : '—'}</div>
          </div>
        </div>
        <div className="bg-dj-bad/10 border border-dj-bad/30 rounded-2xl p-3 flex items-center gap-3">
          <ShieldAlert className="w-6 h-6 text-dj-bad shrink-0" />
          <div>
            <div className="text-[0.6875rem] uppercase tracking-wider text-dj-bad/80 font-bold">{T.weakest}</div>
            <div className="text-sm font-black text-dj-text">{weakest ? `${tGraha(weakest.pName)} (${formatNumber(weakest.powerIndex)})` : '—'}</div>
          </div>
        </div>
        <div className="bg-dj-info/10 border border-dj-info/30 rounded-2xl p-3 flex items-center gap-3">
          <TrendingUp className="w-6 h-6 text-dj-info shrink-0" />
          <div>
            <div className="text-[0.6875rem] uppercase tracking-wider text-dj-info/80 font-bold">{T.vargottama}</div>
            <div className="text-sm font-black text-dj-text">{formatNumber(vargottamaPlanets.length)} / {formatNumber(planetList.length)}</div>
          </div>
        </div>
      </div>

      {/* Classical Note */}
      <div className="bg-dj-surface/75 border border-dj-line rounded-2xl p-3 flex items-start gap-2.5">
        <Info className="w-4 h-4 text-dj-accent shrink-0 mt-0.5" />
        <p className="text-xs text-dj-muted leading-relaxed">{T.note}</p>
      </div>
    </div>
  );
};
