// First page of the "Chitrit Patrika" look: a painted horoscope scroll with a flower border. The chart stands on
// it in the style of the birth state (tap a house: who sits there is read below), then the key facts, the
// running dasha and the six options. The page around it (JatakaPhoneHome) owns the data.
import React from 'react';
import { BookmarkPlus, PenLine } from 'lucide-react';
import { useI18n } from '../../../localization/i18n';
import type { BirthChartData, PlanetName } from '../../../types/jataka';
import { BAL_GRAHAS, MANDAL_GRAHAS, dashaRibbon, moonElongation } from '../../../core/jataka/kundaliLook';
import { KUNDALI_HUBS, type KundaliHubId } from '../JatakaPhoneHome';
import { GrahaGem, GrahaGlobe, GrahaIcon } from './GrahaArt';
import { PAINT, PaintedChart, PaintedColumn, PaintedMoon, PaintedSun, PaintedVine } from './PaintArt';
import { BHAVA_NAME, GRAHA_NAME, SIGN_LORD, SIGN_NAME, dayText, lang3, say } from './lookWords';
import { paintedStyleOf, type PaintedStyle } from './patrikaChart';
import { useSkyTopBar } from './useSkyTopBar';

export type AppChartStyle = 'north' | 'south' | 'east' | 'west' | '3d';

const MINI_CHART: Record<PaintedStyle, string> = {
  north: 'M20 4H64V48H20zM20 4L64 48M64 4L20 48M42 4L64 26L42 48L20 26z',
  south: 'M20 4H64V48H20zM31 4V48M53 4V48M20 15H64M20 37H64M42 4V15M42 37V48M20 26H31M53 26H64',
  east: 'M20 4H64V48H20zM34.7 4V48M49.3 4V48M20 18.7H64M20 33.3H64M20 4L34.7 18.7M64 4L49.3 18.7M20 48L34.7 33.3M64 48L49.3 33.3',
};

/** The small painted picture of an option, from this Kundali. */
const TilePicture: React.FC<{ hub: KundaliHubId; chart: BirthChartData; style: PaintedStyle; now: number }> = ({ hub, chart, style, now }) => {
  let art: React.ReactNode = null;
  if (hub === 'janma') art = <GrahaGlobe planet="Chandra" x={42} y={26} r={19} phase={moonElongation(chart)} />;
  if (hub === 'chakra') art = <path d={MINI_CHART[style]} fill={PAINT.cream} stroke={PAINT.red} strokeWidth={1.7} strokeLinejoin="round" />;
  if (hub === 'bal') {
    const v = BAL_GRAHAS.map((p) => chart.shadbala.planets[p]?.strengthPercentage ?? 0);
    const max = Math.max(...v, 1);
    art = v.map((x, i) => <PaintedColumn key={i} x={8 + i * 11.4} top={48 - (x / max) * 42} foot={48} w={7.6} colour={i % 2 ? PAINT.green : PAINT.red} />);
  }
  if (hub === 'dasha') {
    const maha = dashaRibbon(chart, now).maha ?? chart.currentDasha.mahadasha;
    art = (
      <>
        <path d="M10 50Q14 28 36 24M74 50Q70 28 48 24" fill="none" stroke="#6b3a17" strokeWidth={3} strokeLinecap="round" />
        {[[12, 38, -120], [22, 28, -100], [72, 38, -60], [62, 28, -80]].map(([x, y, a]) => <path key={x} transform={`translate(${x} ${y}) rotate(${a})`} d="M0 0Q6 -5 13 0Q6 5 0 0" fill="#2b7d49" />)}
        <GrahaGlobe planet={maha} x={42} y={26} r={maha === 'Shani' ? 11 : maha === 'Ketu' ? 10 : 15} glow={false} />
      </>
    );
  }
  if (hub === 'phal') {
    art = (
      <>
        <path d="M10 10Q28 3 42 11V47Q28 39 10 45zM74 10Q56 3 42 11V47Q56 39 74 45z" fill={PAINT.paper} stroke={PAINT.red} strokeWidth={2} strokeLinejoin="round" />
        {[0, 1, 2].map((i) => <path key={i} d={`M17 ${18 + i * 8}q10 -4 19 1M67 ${18 + i * 8}q-10 -4 -19 1`} stroke={PAINT.green} strokeWidth={1.4} fill="none" />)}
      </>
    );
  }
  const gem = chart.remedies.gemstones[0]?.rulingPlanet;
  if (hub === 'upay' && gem) art = <GrahaGem planet={gem} x={42} y={26} r={16} />;
  return (
    <svg viewBox="0 0 84 52" className="mx-auto block h-[3.1rem] w-auto max-w-full" aria-hidden="true" data-testid={`kundali-hub-art-${hub}`}>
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
  /** Chart style in use (that of the birth state until the user picks one). */
  chartStyle?: AppChartStyle;
  onChangeChartStyle?: (style: PaintedStyle) => void;
  hubFacts?: Partial<Record<KundaliHubId, string>>;
  onEdit: () => void;
  onSave: () => void;
  onOpenHub: (id: KundaliHubId) => void;
  /** Sample banner and "saved" message. */
  notes?: React.ReactNode;
  /** Quick actions and the look switch, below the options. */
  children: React.ReactNode;
}

export const PatrikaHome: React.FC<Props> = ({ name, birthLine, photoUrl, chart, chartSlot, chartStyle, onChangeChartStyle, hubFacts, onEdit, onSave, onOpenHub, notes, children }) => {
  const { language, formatNumber, tNakshatra } = useI18n();
  const l = lang3(language);
  const [view, setView] = React.useState<'painted' | 'all'>('painted');
  const [house, setHouse] = React.useState(1);
  const [now] = React.useState(() => Date.now());
  useSkyTopBar();
  const style = paintedStyleOf(chartStyle);
  const run = dashaRibbon(chart, now);
  const phase = moonElongation(chart);
  const sign = (chart.ascendantSignIndex + house - 1) % 12;
  const here = MANDAL_GRAHAS.filter((p) => chart.planets[p].signIndex === sign);
  const moon = chart.planets.Chandra;
  const degree = (p: PlanetName) => `${formatNumber(chart.planets[p].deg)}°${formatNumber(String(chart.planets[p].min).padStart(2, '0'))}′`;
  const facts: Array<[string, string]> = [
    [say(l, 'ଲଗ୍ନ', 'लग्न', 'Lagna'), SIGN_NAME[l][chart.ascendantSignIndex]],
    [say(l, 'ରାଶି', 'राशि', 'Moon sign'), SIGN_NAME[l][moon.signIndex]],
    [say(l, 'ନକ୍ଷତ୍ର', 'नक्षत्र', 'Nakshatra'), `${tNakshatra(moon.nakshatra)} ${formatNumber(moon.pada)}`],
  ];
  const styles: Array<[PaintedStyle | 'all', string]> = [
    ['north', say(l, 'ଉତ୍ତର ଭାରତ', 'उत्तर भारत', 'North India')],
    ['south', say(l, 'ଦକ୍ଷିଣ ଭାରତ', 'दक्षिण भारत', 'South India')],
    ['east', say(l, 'ପୂର୍ବ ଭାରତ', 'पूर्व भारत', 'East India')],
    ['all', say(l, 'ସବୁ ଚକ୍ର', 'सभी चक्र', 'All charts')],
  ];
  const button = 'dj-patrika-line inline-flex min-h-[2.75rem] items-center justify-center gap-1.5 px-3 text-sm font-bold text-dj-text active:scale-95 cursor-pointer';
  return (
    <div data-testid="kundali-look-patrika-page" className="dj-patrika dj-sky-hero dj-patrika-cloth">
      <div className="dj-patrika-frame min-h-[calc(100dvh-var(--dj-bottom-nav-h,4rem)-var(--dj-head-h,3.75rem))]">
        <div className="dj-patrika-toran" aria-hidden="true" />
        <div className="mx-auto max-w-[42rem] space-y-3 px-2 pb-4">
          <header className="text-center">
            <div className="flex items-center justify-between gap-1">
              <svg viewBox="0 0 60 60" className="h-[3.4rem] w-[3.4rem] shrink-0" aria-hidden="true"><PaintedSun x={30} y={30} r={29} /></svg>
              <p className="min-w-0 text-sm font-bold leading-snug text-dj-accent">{say(l, '॥ ଶ୍ରୀ ଗଣେଶାୟ ନମଃ ॥', '॥ श्री गणेशाय नमः ॥', '॥ Shri Ganeshaya Namah ॥')}</p>
              <svg viewBox="0 0 60 60" className="h-[3.4rem] w-[3.4rem] shrink-0" role="img" aria-label={say(l, 'ଜନ୍ମ ସମୟର ଚନ୍ଦ୍ର', 'जन्म के समय का चंद्र', 'The Moon at birth')}><PaintedMoon x={30} y={30} r={29} phase={phase} /></svg>
            </div>
            <button type="button" data-testid="jataka-mobile-profile-pill" onClick={onEdit} aria-label={say(l, 'ଜନ୍ମ ବିବରଣୀ ବଦଳାନ୍ତୁ', 'जन्म विवरण बदलें', 'Change birth details')} className="mx-auto block w-full cursor-pointer">
              {photoUrl && <img src={photoUrl} alt="" width={64} height={64} className="mx-auto h-16 w-16 rounded-full border-[3px] border-dj-accent object-cover outline outline-2 outline-offset-2 outline-[#d9982b]" />}
              <span className="dj-patrika-title mt-1 block text-[1.6rem] leading-[1.32] text-dj-accent [overflow-wrap:anywhere]">
                {say(l, `${name}ଙ୍କ ଜନ୍ମ ପତ୍ରିକା`, `${name} की जन्म पत्रिका`, `Birth patrika of ${name}`)}
              </span>
            </button>
            <PaintedVine className="mx-auto mt-1 h-[1.2rem] w-[min(16rem,80%)]" />
            <p className="mt-1 text-[0.8125rem] font-semibold leading-snug text-dj-text">{birthLine}</p>
            <div className="mt-2 flex justify-center gap-2">
              <button type="button" data-testid="kundali-tool-save" onClick={onSave} aria-label={say(l, 'ପରିବାର ତାଲିକାରେ ସେଭ୍ କରନ୍ତୁ', 'परिवार की सूची में सहेजें', 'Save to family list')} className={button}>
                <BookmarkPlus className="h-4 w-4" aria-hidden="true" />
                {say(l, 'ସେଭ୍', 'सहेजें', 'Save')}
              </button>
              <button type="button" data-testid="jataka-pill-edit-btn" onClick={onEdit} className={button}>
                <PenLine className="h-4 w-4" aria-hidden="true" />
                {say(l, 'ବଦଳାନ୍ତୁ', 'बदलें', 'Edit')}
              </button>
            </div>
          </header>
          {notes}

          <div data-testid="kundali-look-hero">
            {view === 'painted' ? (
              <>
                <div className="mx-auto max-w-[29rem]">
                  <PaintedChart chart={chart} style={style} l={l} num={formatNumber} phase={phase} picked={house} onPick={setHouse} />
                </div>
                {/* The picked house in words */}
                <div data-testid="kundali-house-facts" aria-live="polite" className="dj-patrika-card mx-auto mt-2 max-w-[29rem] px-3 py-2.5 text-center">
                  <p className="text-[0.9375rem] font-bold leading-snug text-dj-accent">
                    {say(l, `ଭାବ ${formatNumber(house)} (${BHAVA_NAME.or[house - 1]})`, `भाव ${formatNumber(house)} (${BHAVA_NAME.hi[house - 1]})`, `House ${house} (${BHAVA_NAME.en[house - 1]})`)}
                    {' • '}
                    {SIGN_NAME[l][sign]}
                    <span className="block text-xs font-semibold text-dj-muted">
                      {say(l, 'ସ୍ୱାମୀ', 'स्वामी', 'Lord')} {GRAHA_NAME[l][SIGN_LORD[sign]]}
                    </span>
                  </p>
                  {here.length > 0 ? (
                    <ul className="mt-1.5 flex flex-wrap justify-center gap-x-3 gap-y-1">
                      {here.map((p) => (
                        <li key={p} className="inline-flex items-center gap-1 text-sm font-semibold text-dj-text">
                          <GrahaIcon planet={p} size={22} className="shrink-0" />
                          {GRAHA_NAME[l][p]} {degree(p)}
                          {chart.planets[p].isRetrograde && p !== 'Rahu' && p !== 'Ketu' ? ` ${say(l, '(ବକ୍ରୀ)', '(वक्री)', '(R)')}` : ''}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-1 text-sm font-semibold text-dj-text">{say(l, 'ଏହି ଭାବରେ କୌଣସି ଗ୍ରହ ନାହିଁ', 'इस भाव में कोई ग्रह नहीं', 'No graha in this house')}</p>
                  )}
                </div>
              </>
            ) : (
              chartSlot
            )}
            <div role="group" aria-label={say(l, 'ଚକ୍ରର ଶୈଳୀ', 'चक्र की शैली', 'Chart style')} className="mx-auto mt-2 grid max-w-[29rem] grid-cols-4 gap-1.5">
              {styles.map(([id, text]) => {
                const on = id === 'all' ? view === 'all' : view === 'painted' && style === id;
                return (
                  <button
                    key={id}
                    type="button"
                    data-testid={id === 'all' ? 'kundali-hero-view-chart' : `kundali-paint-${id}`}
                    aria-pressed={on}
                    onClick={() => {
                      setView(id === 'all' ? 'all' : 'painted');
                      if (id !== 'all') onChangeChartStyle?.(id);
                    }}
                    className={`min-h-[2.75rem] min-w-0 px-0.5 text-[min(0.8125rem,3.5vw)] font-bold leading-tight cursor-pointer active:scale-95 ${on ? 'dj-patrika-on' : 'dj-patrika-line text-dj-text'}`}
                  >
                    {text}
                  </button>
                );
              })}
            </div>
          </div>

          <dl data-testid="kundali-patrika-facts" className="grid grid-cols-3 text-center">
            {facts.map(([k, v], i) => (
              <div key={k} className={`min-w-0 px-1 ${i ? 'border-l border-dotted border-dj-accent/60' : ''}`}>
                <dt className="text-xs font-bold text-dj-good">{k}</dt>
                <dd className="text-[0.9375rem] font-bold leading-snug text-dj-text [overflow-wrap:anywhere]">{v}</dd>
              </div>
            ))}
          </dl>

          {run.maha && (
            <button type="button" data-testid="kundali-dasha-ribbon" onClick={() => onOpenHub('dasha')} className="dj-patrika-card dj-3d-press flex w-full items-center gap-3 p-3 text-left cursor-pointer">
              <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full border-2 border-dj-accent bg-dj-surface-2 outline outline-1 outline-offset-2 outline-[#d9982b]">
                <GrahaIcon planet={run.maha} size={44} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-xs font-semibold text-dj-good">{say(l, 'ଏବେ ଚାଲିଥିବା ଦଶା', 'अभी चल रही दशा', 'Running dasha')}</span>
                <span data-testid="kundali-dasha-now" className="block text-base font-bold leading-snug text-dj-text">
                  {GRAHA_NAME[l][run.maha]} {say(l, 'ମହାଦଶା', 'महादशा', 'Mahadasha')}
                  {run.antar ? ` • ${GRAHA_NAME[l][run.antar]} ${say(l, 'ଅନ୍ତର', 'अंतर', 'Antar')}` : ''}
                </span>
                {run.antarEndMs !== undefined && (
                  <>
                    <span className="mt-1.5 block h-2.5 border border-dj-accent bg-dj-surface">
                      <span className="dj-patrika-bar block h-full" style={{ width: `${run.antarDone ?? 0}%` }} />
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
                className="dj-patrika-card dj-3d-press flex min-h-[7.5rem] min-w-0 flex-col items-center overflow-hidden px-1.5 py-2.5 text-center cursor-pointer"
              >
                <TilePicture hub={hub.id} chart={chart} style={style} now={now} />
                <span className="mt-1.5 block w-full text-[min(0.875rem,3.6vw)] font-bold leading-tight text-dj-text">{hub.title[l]}</span>
                {hubFacts?.[hub.id] && (
                  <span data-testid={`kundali-hub-fact-${hub.id}`} className="mt-0.5 line-clamp-2 w-full text-[0.6875rem] font-semibold leading-snug text-dj-muted">
                    {hubFacts[hub.id]}
                  </span>
                )}
              </button>
            ))}
          </div>
          <PaintedVine className="mx-auto h-[1.2rem] w-[min(16rem,80%)]" />
          {children}
        </div>
      </div>
    </div>
  );
};
