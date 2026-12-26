import React from 'react';
import { useI18n } from '../../localization/i18n';
import { BirthChartData, PlanetName, PlanetPosition } from '../../types/jataka';
import { DIGNITY_NAMES_TRILINGUAL } from '../../core/jataka/jataka_localization';
import { Gem, Crown, Flame, RotateCcw, TrendingUp, Info, ShieldAlert, Sparkles } from 'lucide-react';

interface Props {
  chartData: BirthChartData;
}

export const VargottamaPowerMatrixView: React.FC<Props> = ({ chartData }) => {
  const { language, tGraha, tRashi, formatNumber } = useI18n();

  const planetList: PlanetName[] = [
    'Surya', 'Chandra', 'Mangala', 'Budha', 'Guru', 'Shukra', 'Shani', 'Rahu', 'Ketu'
  ];

  const rows = planetList.map((pName) => {
    const p: PlanetPosition = chartData.planets[pName];
    const isVargottama = p.sign === p.navamshaSign;
    const shadbala = chartData.shadbala?.planets?.[pName];
    // Shadbala is worked out for the seven grahas; the nodes have none
    return { pName, p, isVargottama, strengthPct: shadbala ? Math.round(shadbala.strengthPercentage) : null };
  });

  const ranked = rows.filter((r) => r.strengthPct !== null).sort((a, b) => (b.strengthPct as number) - (a.strengthPct as number));
  const vargottamaPlanets = rows.filter((r) => r.isVargottama).map((r) => r.pName);
  const strongest = ranked[0];
  const weakest = ranked[ranked.length - 1];
  const longest = Math.max(100, strongest?.strengthPct ?? 100);

  const powerBarColor = (idx: number) =>
    idx >= 100 ? 'from-dj-good to-dj-good' : 'from-dj-bad to-dj-bad';

  const dignityBadge = (d: PlanetPosition['dignity']) =>
    d === 'Exalted' ? 'bg-dj-good/20 text-dj-good border-dj-good/40'
    : d === 'Moolatrikona' || d === 'Own' ? 'bg-dj-accent/20 text-dj-accent border-dj-accent/40'
    : d === 'Debilitated' ? 'bg-dj-bad/20 text-dj-bad border-dj-bad/40'
    : d === 'Enemy' ? 'bg-dj-accent-2/20 text-dj-accent border-dj-accent/40'
    : 'bg-dj-muted/20 text-dj-muted border-dj-line/40';

  const T = {
    title: language === 'or' ? 'ବର୍ଗୋତ୍ତମ ଗ୍ରହ' : language === 'hi' ? 'वर्गोत्तम ग्रह' : 'Vargottama grahas',
    subtitle: language === 'or' ? 'ନବାଂଶ (D9) ସହିତ ସମାନ ରାଶିରେ ଥିବା ଗ୍ରହ — ଏହାକୁ ବର୍ଗୋତ୍ତମ କହନ୍ତି।' : language === 'hi' ? 'नवांश (D9) में वही राशि — इसे वर्गोत्तम कहते हैं।' : 'Planets occupying the SAME sign in D9 (Navamsha) as D1 — called Vargottama.',
    vargottama: language === 'or' ? 'ବର୍ଗୋତ୍ତମ' : language === 'hi' ? 'वर्गोत्तम' : 'Vargottama',
    motionCol: language === 'or' ? 'ବକ୍ରୀ / ଅସ୍ତ' : language === 'hi' ? 'वक्री / अस्त' : 'Rx / Asta',
    strongest: language === 'or' ? 'ସର୍ବାଧିକ ପ୍ରବଳ' : language === 'hi' ? 'सर्वाधिक प्रबल' : 'Strongest',
    weakest: language === 'or' ? 'ଅପେକ୍ଷାକୃତ ଦୁର୍ବଳ' : language === 'hi' ? 'अपेक्षाकृत दुर्बल' : 'Weakest',
    powerIdx: language === 'or' ? 'ଷଡ଼ବଳ (ଆବଶ୍ୟକର %)' : language === 'hi' ? 'षड्बल (ज़रूरत का %)' : 'Shadbala (% of need)',
    dignity: language === 'or' ? 'ଅବସ୍ଥା' : language === 'hi' ? 'स्थिति / गरिमा' : 'Dignity',
    d1: language === 'or' ? 'ରାଶି (D1)' : language === 'hi' ? 'राशि (D1)' : 'D1 Rashi',
    d9: language === 'or' ? 'ନବାଂଶ (D9)' : language === 'hi' ? 'नवांश (D9)' : 'D9 Navamsha',
    planet: language === 'or' ? 'ଗ୍ରହ' : language === 'hi' ? 'ग्रह' : 'Graha',
    none: language === 'or' ? 'କୌଣସି ବର୍ଗୋତ୍ତମ ଗ୍ରହ ନାହିଁ' : language === 'hi' ? 'कोई वर्गोत्तम ग्रह नहीं' : 'None in this chart',
    note: language === 'or'
      ? 'ପରମ୍ପରାରେ ବର୍ଗୋତ୍ତମ ଗ୍ରହକୁ ସବଳ, ବକ୍ରୀ ଗ୍ରହକୁ ଅଧିକ ଚେଷ୍ଟା ବଳର ଓ ଅସ୍ତ ଗ୍ରହକୁ ଦୁର୍ବଳ ମାନନ୍ତି। ଗାର = ଷଡ଼ବଳ: ୧୦୦% ଅର୍ଥ ଯେତିକି ବଳ ଦରକାର ସେତିକି ଅଛି। ରାହୁ-କେତୁଙ୍କ ଷଡ଼ବଳ ହୁଏ ନାହିଁ।'
      : language === 'hi'
      ? 'परंपरा में वर्गोत्तम ग्रह को सबल, वक्री ग्रह को अधिक चेष्टा बल वाला और अस्त ग्रह को दुर्बल मानते हैं। पट्टी = षड्बल: १००% यानी जितना बल चाहिए उतना है। राहु-केतु का षड्बल नहीं होता।'
      : "Tradition takes a Vargottama planet as strong, a retrograde one as having more Chesta Bala and a combust one as weak. The bar is the Shadbala: 100% means as much strength as is needed. Rahu and Ketu have no Shadbala.",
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
                <div className={`h-full rounded-full bg-gradient-to-r ${powerBarColor(r.strengthPct ?? 0)}`} style={{ width: `${((r.strengthPct ?? 0) / longest) * 100}%` }} />
              </div>
              <span className="text-[0.6875rem] font-black text-dj-text shrink-0" data-testid={`vargottama-shadbala-${r.pName}`}>{r.strengthPct === null ? '—' : `${formatNumber(r.strengthPct)}%`}</span>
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
                      <div className={`h-full rounded-full bg-gradient-to-r ${powerBarColor(r.strengthPct ?? 0)}`} style={{ width: `${((r.strengthPct ?? 0) / longest) * 100}%` }} />
                    </div>
                    <span className="text-[0.6875rem] font-black text-dj-text w-8 text-right">{r.strengthPct === null ? '—' : `${formatNumber(r.strengthPct)}%`}</span>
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
            <div className="text-sm font-black text-dj-text">{strongest ? `${tGraha(strongest.pName)} (${formatNumber(strongest.strengthPct ?? 0)}%)` : '—'}</div>
          </div>
        </div>
        <div className="bg-dj-bad/10 border border-dj-bad/30 rounded-2xl p-3 flex items-center gap-3">
          <ShieldAlert className="w-6 h-6 text-dj-bad shrink-0" />
          <div>
            <div className="text-[0.6875rem] uppercase tracking-wider text-dj-bad/80 font-bold">{T.weakest}</div>
            <div className="text-sm font-black text-dj-text">{weakest ? `${tGraha(weakest.pName)} (${formatNumber(weakest.strengthPct ?? 0)}%)` : '—'}</div>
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
