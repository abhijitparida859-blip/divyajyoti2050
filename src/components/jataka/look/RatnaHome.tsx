// First page of the "Ratna Mandal" look: velvet, a gold wheel with a gem for every graha, a row of the nine
// gems (tap one: its place in this Kundali is read below the wheel), the running dasha and the six options.
// The page around it (JatakaPhoneHome) owns the data; every number here comes from the chart.
import React from 'react';
import { BookmarkPlus, Grid, Orbit, PenLine } from 'lucide-react';
import { useI18n } from '../../../localization/i18n';
import type { BirthChartData, PlanetName } from '../../../types/jataka';
import { BAL_GRAHAS, MANDAL_GRAHAS, dashaRibbon } from '../../../core/jataka/kundaliLook';
import { KUNDALI_HUBS, type KundaliHubId } from '../JatakaPhoneHome';
import { GoldCorners, GoldGradient, Petals, Pillar, useGoldId } from './GoldArt';
import { GrahaGem, GrahaIcon } from './GrahaArt';
import { KundaliWheel, bodiesOf } from './KundaliWheel';
import { GRAHA_NAME, SIGN_NAME, dayText, lang3, say } from './lookWords';
import { useSkyTopBar } from './useSkyTopBar';
import { isCrowded } from './wheelLayout';

const W = 390;
const CX = 195;
const CY = 203;
const R = 131;

/** The jewelled wheel. The outer petals are a picture of their own, so that they can turn slowly without the wheel being drawn again. */
const JewelWheel: React.FC<{ chart: BirthChartData; picked: PlanetName }> = ({ chart, picked }) => {
  const { language } = useI18n();
  const l = lang3(language);
  const gold = useGoldId();
  const gold2 = useGoldId();
  const bodies = React.useMemo(() => bodiesOf(chart.planets, l), [chart, l]);
  const lagna = SIGN_NAME[l][chart.ascendantSignIndex];
  // Many grahas side by side need the room of the middle plate; the Lagna is the gold sign with the arrow
  const crowded = React.useMemo(() => isCrowded(bodies.map((b) => b.longitude)), [bodies]);
  return (
    <div className="relative" data-testid="kundali-jewel-wheel">
      <svg viewBox={`0 0 ${W} ${CY * 2}`} className="dj-ratna-petals block h-auto w-full" aria-hidden="true">
        <GoldGradient id={gold} />
        <Petals cx={CX} cy={CY} r={R + 43} count={32} length={18} fill={`url(#${gold})`} />
      </svg>
      <svg viewBox={`0 0 ${W} ${CY * 2}`} className="absolute inset-0 block h-full w-full" role="img" aria-label={say(l, 'ରତ୍ନ ମଣ୍ଡଳ: ଜନ୍ମ ସମୟରେ ଗ୍ରହଙ୍କ ସ୍ଥାନ', 'रत्न मंडल: जन्म के समय ग्रहों के स्थान', 'Gem mandala: where the grahas stood at birth')}>
        <GoldGradient id={gold2} />
        <GoldCorners width={W} y={3} scale={0.72} fill={`url(#${gold2})`} />
        <circle cx={CX} cy={CY} r={R + 41} fill="#33081b" stroke={`url(#${gold2})`} strokeWidth={4} />
        {Array.from({ length: 72 }, (_, i) => {
          const a = (i * 5 * Math.PI) / 180;
          return <circle key={i} cx={(CX + (R + 38) * Math.cos(a)).toFixed(1)} cy={(CY + (R + 38) * Math.sin(a)).toFixed(1)} r={i % 6 ? 0.9 : 1.6} fill="#ffe9a8" />;
        })}
        <KundaliWheel
          language={l}
          ascendant={chart.ascendantDegree}
          litSign={chart.ascendantSignIndex}
          look="ratna"
          cx={CX}
          cy={CY}
          r={R}
          bodies={bodies}
          picked={picked}
          hubRadius={crowded ? 0 : 29}
          hub={crowded ? undefined : (
            <g>
              <Petals cx={CX} cy={CY} r={27} count={16} length={14} fill={`url(#${gold2})`} opacity={0.6} />
              <circle cx={CX} cy={CY} r={28} fill="#2f0719" stroke={`url(#${gold2})`} strokeWidth={2.4} />
              <text x={CX} y={CY - 2} textAnchor="middle" fontSize={lagna.length > 7 ? 10.5 : 14.5} fontWeight={700} fill="#ffe9a8">{lagna}</text>
              <text x={CX} y={CY + 13} textAnchor="middle" fontSize={11} fontWeight={600} fill="#ffe9a8">{say(l, 'ଲଗ୍ନ', 'लग्न', 'Lagna')}</text>
            </g>
          )}
        />
        <path d={`M${CX - R - 36} ${CY}l9 -5.5v11z`} fill="#fff6d6" stroke="#2f0719" strokeWidth={0.8} />
      </svg>
    </div>
  );
};

/** The small gold picture in the corner of an option, from this Kundali. */
const TilePicture: React.FC<{ hub: KundaliHubId; chart: BirthChartData; now: number }> = ({ hub, chart, now }) => {
  const gold = useGoldId();
  const shaft = useGoldId();
  let art: React.ReactNode = null;
  if (hub === 'janma') art = <GrahaGem planet="Chandra" x={58} y={29} r={15} />;
  if (hub === 'chakra') art = <path d="M34 6H78V50H34zM34 6L78 50M78 6L34 50M56 6L78 28L56 50L34 28z" stroke={`url(#${gold})`} strokeWidth={1.8} fill="none" />;
  if (hub === 'bal') {
    const v = BAL_GRAHAS.map((p) => chart.shadbala.planets[p]?.strengthPercentage ?? 0);
    const max = Math.max(...v, 1);
    art = v.map((x, i) => <Pillar key={i} x={9 + i * 11} top={48 - (x / max) * 42} foot={48} w={6.4} shaft={`url(#${shaft})`} gold={`url(#${gold})`} />);
  }
  if (hub === 'dasha') art = <GrahaGem planet={dashaRibbon(chart, now).maha ?? chart.currentDasha.mahadasha} x={58} y={29} r={15} />;
  if (hub === 'phal') art = <path d="M30 14Q44 8 55 15V49Q44 42 30 47zM80 14Q66 8 55 15V49Q66 42 80 47z" fill={`url(#${gold})`} stroke="#5a340c" strokeWidth={0.8} />;
  const gem = chart.remedies.gemstones[0]?.rulingPlanet;
  if (hub === 'upay' && gem) art = <GrahaGem planet={gem} x={58} y={29} r={15} />;
  return (
    <svg viewBox="0 0 84 56" className="ml-auto mt-auto block h-[3.1rem] w-auto max-w-full" aria-hidden="true" data-testid={`kundali-hub-art-${hub}`}>
      <GoldGradient id={gold} />
      <GoldGradient id={shaft} across />
      {art}
    </svg>
  );
};

interface Props {
  name: string;
  birthLine: string;
  photoUrl?: string;
  chart: BirthChartData;
  chartSlot: React.ReactNode;
  hubFacts?: Partial<Record<KundaliHubId, string>>;
  onEdit: () => void;
  onSave: () => void;
  onOpenHub: (id: KundaliHubId) => void;
  /** Sample banner and "saved" message. */
  notes?: React.ReactNode;
  /** Quick actions and the look switch, below the options. */
  children: React.ReactNode;
}

export const RatnaHome: React.FC<Props> = ({ name, birthLine, photoUrl, chart, chartSlot, hubFacts, onEdit, onSave, onOpenHub, notes, children }) => {
  const { language, formatNumber, tNakshatra } = useI18n();
  const l = lang3(language);
  const [view, setView] = React.useState<'mandala' | 'chart'>('mandala');
  const [picked, setPicked] = React.useState<PlanetName>('Chandra');
  const [now] = React.useState(() => Date.now());
  useSkyTopBar();
  const run = dashaRibbon(chart, now);
  const pos = chart.planets[picked];
  const house = ((pos.signIndex - chart.ascendantSignIndex + 12) % 12) + 1;
  const node = picked === 'Rahu' || picked === 'Ketu';
  const facts: Array<[string, string]> = [
    [say(l, 'ରାଶି', 'राशि', 'Sign'), `${SIGN_NAME[l][pos.signIndex]} ${formatNumber(pos.deg)}°${formatNumber(String(pos.min).padStart(2, '0'))}′`],
    [say(l, 'ନକ୍ଷତ୍ର', 'नक्षत्र', 'Nakshatra'), `${tNakshatra(pos.nakshatra)} ${formatNumber(pos.pada)}`],
    [say(l, 'ଭାବ', 'भाव', 'House'), formatNumber(house)],
  ];
  const button = 'dj-gold-line inline-flex min-h-[2.75rem] items-center justify-center rounded-2xl font-bold text-dj-text active:scale-95 cursor-pointer';
  return (
    <div data-testid="kundali-look-ratna-page" className="dj-ratna dj-sky-hero dj-ratna-velvet relative min-h-[calc(100dvh-var(--dj-bottom-nav-h,4rem))] overflow-hidden">
      <div className="mx-auto max-w-[44rem] space-y-3 px-3 pb-4">
        <div data-testid="jataka-mobile-profile-pill" className="relative z-10 flex items-center gap-2 pt-1">
          <button type="button" onClick={onEdit} aria-label={say(l, 'ଜନ୍ମ ବିବରଣୀ ବଦଳାନ୍ତୁ', 'जन्म विवरण बदलें', 'Change birth details')} className="flex min-w-0 flex-1 items-center gap-2.5 text-left cursor-pointer">
            {photoUrl && <img src={photoUrl} alt="" width={44} height={44} className="h-11 w-11 shrink-0 rounded-full border-2 border-dj-accent object-cover" />}
            <span className="min-w-0">
              <span className="block truncate text-xl font-bold leading-snug">{name}</span>
              <span className="line-clamp-2 text-xs leading-snug text-dj-muted">{birthLine}</span>
            </span>
          </button>
          <button type="button" data-testid="kundali-tool-save" onClick={onSave} aria-label={say(l, 'ପରିବାର ତାଲିକାରେ ସେଭ୍ କରନ୍ତୁ', 'परिवार की सूची में सहेजें', 'Save to family list')} className={`${button} w-11 shrink-0`}>
            <BookmarkPlus className="h-5 w-5" aria-hidden="true" />
          </button>
          <button type="button" data-testid="jataka-pill-edit-btn" onClick={onEdit} className={`${button} shrink-0 gap-1.5 px-3 text-sm`}>
            <PenLine className="h-4 w-4" aria-hidden="true" />
            {say(l, 'ବଦଳାନ୍ତୁ', 'बदलें', 'Edit')}
          </button>
        </div>
        {notes}

        <div data-testid="kundali-look-hero">
          {view === 'mandala' ? (
            <>
              <div className="relative -mx-3 mx-auto max-w-[31rem]">
                <JewelWheel chart={chart} picked={picked} />
              </div>
              {/* The nine gems: the picked one is lit on the wheel and read below */}
              <div className="dj-gold-card mt-1 rounded-[1.25rem] p-2" data-testid="kundali-gem-plate">
                <div role="radiogroup" aria-label={say(l, 'ଗ୍ରହ ବାଛନ୍ତୁ', 'ग्रह चुनें', 'Choose a graha')} className="grid grid-cols-9">
                  {MANDAL_GRAHAS.map((p) => (
                    <button
                      key={p}
                      type="button"
                      role="radio"
                      aria-checked={picked === p}
                      aria-label={GRAHA_NAME[l][p]}
                      data-testid={`kundali-gem-${p}`}
                      onClick={() => setPicked(p)}
                      className={`grid min-h-[2.75rem] min-w-0 place-items-center rounded-xl cursor-pointer active:scale-95 ${picked === p ? 'bg-dj-accent/25 ring-1 ring-dj-accent' : ''}`}
                    >
                      <GrahaIcon planet={p} as="gem" className="h-[2.1rem] w-full max-w-[2.1rem]" />
                    </button>
                  ))}
                </div>
                <div className="mt-1.5 grid grid-cols-[auto_1fr] items-center gap-x-3 px-1" aria-live="polite" data-testid="kundali-gem-facts">
                  <span className="text-base font-bold leading-snug text-dj-accent">
                    {GRAHA_NAME[l][picked]}
                    {pos.isRetrograde && !node && <span className="block text-xs font-semibold text-dj-muted">{say(l, 'ବକ୍ରୀ', 'वक्री', 'Retrograde')}</span>}
                  </span>
                  <dl className="grid grid-cols-[1.2fr_1.2fr_0.55fr] text-center">
                    {facts.map(([k, v]) => (
                      <div key={k} className="min-w-0 border-l border-dj-line px-1">
                        <dt className="text-[0.6875rem] text-dj-muted">{k}</dt>
                        <dd className="break-words text-sm font-bold leading-snug text-dj-text">{v}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              </div>
              <button type="button" data-testid="kundali-hero-view-chart" onClick={() => setView('chart')} className={`${button} mt-2 w-full gap-2 px-4 text-sm`}>
                <Grid className="h-5 w-5" aria-hidden="true" />
                {say(l, 'କୁଣ୍ଡଳୀ ଚକ୍ର ଦେଖନ୍ତୁ', 'कुण्डली चक्र देखें', 'See the Kundali chart')}
              </button>
            </>
          ) : (
            <>
              {chartSlot}
              <button type="button" data-testid="kundali-hero-view-mandala" onClick={() => setView('mandala')} className={`${button} mt-3 w-full gap-2 px-4 text-sm`}>
                <Orbit className="h-5 w-5" aria-hidden="true" />
                {say(l, 'ରତ୍ନ ମଣ୍ଡଳ ଦେଖନ୍ତୁ', 'रत्न मंडल देखें', 'See the gem mandala')}
              </button>
            </>
          )}
        </div>

        {run.maha && (
          <button type="button" data-testid="kundali-dasha-ribbon" onClick={() => onOpenHub('dasha')} className="dj-gold-card dj-3d-press flex w-full items-center gap-3 rounded-[1.25rem] p-3 text-left cursor-pointer">
            <GrahaIcon planet={run.maha} as="gem" size={50} className="shrink-0" />
            <span className="min-w-0 flex-1">
              <span className="block text-xs text-dj-muted">{say(l, 'ଏବେ ଚାଲିଥିବା ଦଶା', 'अभी चल रही दशा', 'Running dasha')}</span>
              <span data-testid="kundali-dasha-now" className="block text-base font-bold leading-snug text-dj-text">
                {GRAHA_NAME[l][run.maha]} {say(l, 'ମହାଦଶା', 'महादशा', 'Mahadasha')}
                {run.antar ? ` • ${GRAHA_NAME[l][run.antar]} ${say(l, 'ଅନ୍ତର', 'अंतर', 'Antar')}` : ''}
              </span>
              {run.antarEndMs !== undefined && (
                <>
                  <span className="mt-1.5 block h-2 overflow-hidden rounded-full border border-dj-line bg-[#16030c]">
                    <span className="block h-full rounded-full bg-gradient-to-r from-[#a8691a] to-[#ffe9a8]" style={{ width: `${run.antarDone ?? 0}%` }} />
                  </span>
                  <span className="mt-1 block text-xs text-dj-muted">
                    {say(l, `ଅନ୍ତର ${dayText(run.antarEndMs, l, formatNumber)} ପର୍ଯ୍ୟନ୍ତ`, `अंतर ${dayText(run.antarEndMs, l, formatNumber)} तक`, `Antar until ${dayText(run.antarEndMs, l, formatNumber)}`)}
                  </span>
                </>
              )}
            </span>
          </button>
        )}

        <div data-testid="kundali-hub-grid" className="grid grid-cols-3 gap-2">
          {KUNDALI_HUBS.map((hub) => (
            <button
              key={hub.id}
              type="button"
              data-testid={`kundali-hub-${hub.id}`}
              onClick={() => onOpenHub(hub.id)}
              className="dj-gold-card dj-3d-press flex min-h-[7.25rem] min-w-0 flex-col overflow-hidden rounded-[1.25rem] p-2 text-left cursor-pointer"
            >
              <span className="block text-[min(0.875rem,3.9vw)] font-bold leading-tight text-dj-text">{hub.title[l]}</span>
              {hubFacts?.[hub.id] && (
                <span data-testid={`kundali-hub-fact-${hub.id}`} className="mt-0.5 line-clamp-2 text-[0.6875rem] font-semibold leading-snug text-dj-muted">
                  {hubFacts[hub.id]}
                </span>
              )}
              <TilePicture hub={hub.id} chart={chart} now={now} />
            </button>
          ))}
        </div>
        {children}
      </div>
    </div>
  );
};
