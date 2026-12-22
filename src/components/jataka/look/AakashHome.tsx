// First page of the "Janm ka Aakash" look: the sky of the birth behind the top bar, and a sheet with the
// three key facts, the running dasha and the six options. The page around it (JatakaPhoneHome) owns the data.
import React from 'react';
import { BookmarkPlus, Grid, Orbit, PenLine } from 'lucide-react';
import { useI18n } from '../../../localization/i18n';
import type { BirthChartData } from '../../../types/jataka';
import { BAL_GRAHAS, dashaRibbon, moonElongation } from '../../../core/jataka/kundaliLook';
import { KUNDALI_HUBS, type KundaliHubId } from '../JatakaPhoneHome';
import { BirthSky } from './BirthSky';
import { GrahaGem, GrahaGlobe } from './GrahaArt';
import { GRAHA_NAME, SIGN_NAME, dayText, lang3, say } from './lookWords';

/** The top bar is see-through while the page is at its top (index.css, as on the Panchang page). */
function useSkyTopBar(): void {
  React.useEffect(() => {
    const root = document.documentElement;
    const wide = window.matchMedia('(min-width: 1024px)');
    const sync = () => {
      if (wide.matches) root.removeAttribute('data-dj-sky');
      else {
        root.setAttribute('data-dj-sky', window.scrollY < 24 ? 'top' : 'under');
        // The sky starts behind the top bar, whose height follows the text size and the phone's notch.
        const bar = document.querySelector('[data-testid="app-sticky-header"]');
        const h = bar ? Math.ceil(bar.getBoundingClientRect().height) : 0;
        if (h > 0) root.style.setProperty('--dj-head-h', `${h}px`);
      }
    };
    sync();
    window.addEventListener('scroll', sync, { passive: true });
    window.addEventListener('resize', sync);
    return () => {
      window.removeEventListener('scroll', sync);
      window.removeEventListener('resize', sync);
      root.removeAttribute('data-dj-sky');
      root.style.removeProperty('--dj-head-h');
    };
  }, []);
}

const TILE: Record<KundaliHubId, string> = {
  janma: 'linear-gradient(155deg,#17386f,#3a78bd)',
  chakra: 'linear-gradient(155deg,#5b2a86,#9a4fbc)',
  bal: 'linear-gradient(155deg,#8a3b08,#c9750f)',
  dasha: 'linear-gradient(155deg,#0c5a4c,#1f8a6c)',
  phal: 'linear-gradient(155deg,#7b1f3a,#c0455a)',
  upay: 'linear-gradient(155deg,#1f3f5c,#4a7b9d)',
};

/** The small picture in the corner of an option, from this Kundali. */
const TileArt: React.FC<{ hub: KundaliHubId; chart: BirthChartData; now: number }> = ({ hub, chart, now }) => {
  let art: React.ReactNode = null;
  if (hub === 'janma') art = <GrahaGlobe planet="Chandra" x={56} y={26} r={20} phase={moonElongation(chart)} />;
  if (hub === 'chakra') art = <path d="M34 4H78V48H34zM34 4L78 48M78 4L34 48M56 4L78 26L56 48L34 26z" stroke="#fff" strokeOpacity={0.9} strokeWidth={1.5} fill="none" />;
  if (hub === 'bal') {
    const v = BAL_GRAHAS.map((p) => chart.shadbala.planets[p]?.strengthPercentage ?? 0);
    const max = Math.max(...v, 1);
    art = v.map((x, i) => <rect key={i} x={8 + i * 10.4} y={48 - (x / max) * 42} width={7} height={(x / max) * 42} rx={3} fill="#fff" fillOpacity={0.88} />);
  }
  if (hub === 'dasha') {
    const maha = dashaRibbon(chart, now).maha ?? chart.currentDasha.mahadasha;
    art = (
      <>
        <path d="M6 46Q22 26 42 30T78 6" stroke="#fff" strokeOpacity={0.9} strokeWidth={2.2} strokeDasharray="1 6" strokeLinecap="round" fill="none" />
        <GrahaGlobe planet={maha} x={46} y={29} r={maha === 'Shani' ? 9 : 12} glow={false} />
      </>
    );
  }
  if (hub === 'phal') art = <path d="M28 12Q43 6 54 13V46Q43 39 28 44zM80 12Q65 6 54 13V46Q65 39 80 44z" fill="#fff" fillOpacity={0.92} stroke="#7b1f3a" />;
  const gem = chart.remedies.gemstones[0]?.rulingPlanet;
  if (hub === 'upay' && gem) art = <GrahaGem planet={gem} x={58} y={27} r={15} />;
  return (
    <svg viewBox="0 0 84 52" className="ml-auto mt-auto block h-[3.1rem] w-auto max-w-full" aria-hidden="true" data-testid={`kundali-hub-art-${hub}`}>
      {art}
    </svg>
  );
};

interface Props {
  name: string;
  birthLine: string;
  photoUrl?: string;
  stateEn?: string;
  chart: BirthChartData;
  chartSlot: React.ReactNode;
  hubFacts?: Partial<Record<KundaliHubId, string>>;
  onEdit: () => void;
  onSave: () => void;
  onOpenHub: (id: KundaliHubId) => void;
  /** Sample banner and "saved" message, shown on top of the sheet. */
  notes?: React.ReactNode;
  /** Quick actions and the look switch, below the options. */
  children: React.ReactNode;
}

export const AakashHome: React.FC<Props> = ({ name, birthLine, photoUrl, stateEn, chart, chartSlot, hubFacts, onEdit, onSave, onOpenHub, notes, children }) => {
  const { language, formatNumber, tNakshatra } = useI18n();
  const l = lang3(language);
  const [view, setView] = React.useState<'mandala' | 'chart'>('mandala');
  const [now] = React.useState(() => Date.now());
  useSkyTopBar();
  const run = dashaRibbon(chart, now);
  const moon = chart.planets.Chandra;
  const facts: Array<[string, string]> = [
    [say(l, 'ଲଗ୍ନ', 'लग्न', 'Lagna'), SIGN_NAME[l][chart.ascendantSignIndex]],
    [say(l, 'ଜନ୍ମ ରାଶି', 'जन्म राशि', 'Moon sign'), SIGN_NAME[l][moon.signIndex]],
    [say(l, 'ନକ୍ଷତ୍ର', 'नक्षत्र', 'Nakshatra'), `${tNakshatra(moon.nakshatra)} ${formatNumber(moon.pada)}`],
  ];
  const glass = 'inline-flex min-h-[2.75rem] items-center justify-center rounded-2xl border border-white/35 bg-[#0b1a4a]/55 font-bold text-white active:scale-95 cursor-pointer';
  return (
    <div data-testid="kundali-look-aakash" className="dj-bsky">
      <div className="dj-sky-hero relative overflow-hidden bg-[#0f1030]" data-testid="kundali-look-hero">
        <div data-testid="jataka-mobile-profile-pill" className="dj-sky-words relative z-10 mx-auto flex max-w-[44rem] items-center gap-2 px-3 pt-1 text-white">
          <button type="button" onClick={onEdit} aria-label={say(l, 'ଜନ୍ମ ବିବରଣୀ ବଦଳାନ୍ତୁ', 'जन्म विवरण बदलें', 'Change birth details')} className="flex min-w-0 flex-1 items-center gap-2.5 text-left cursor-pointer">
            {photoUrl && <img src={photoUrl} alt="" width={44} height={44} className="h-11 w-11 shrink-0 rounded-full border-2 border-white/70 object-cover" />}
            <span className="min-w-0">
              <span className="block truncate text-xl font-bold leading-snug">{name}</span>
              <span className="line-clamp-2 text-xs leading-snug">{birthLine}</span>
            </span>
          </button>
          <button type="button" data-testid="kundali-tool-save" onClick={onSave} aria-label={say(l, 'ପରିବାର ତାଲିକାରେ ସେଭ୍ କରନ୍ତୁ', 'परिवार की सूची में सहेजें', 'Save to family list')} className={`${glass} w-11 shrink-0`}>
            <BookmarkPlus className="h-5 w-5" aria-hidden="true" />
          </button>
          <button type="button" data-testid="jataka-pill-edit-btn" onClick={onEdit} className={`${glass} shrink-0 gap-1.5 px-3 text-sm`}>
            <PenLine className="h-4 w-4" aria-hidden="true" />
            {say(l, 'ବଦଳାନ୍ତୁ', 'बदलें', 'Edit')}
          </button>
        </div>
        {view === 'mandala' ? (
          <div className="relative mx-auto max-w-[34rem] pb-6">
            <BirthSky chart={chart} language={l} stateEn={stateEn} />
            <button
              type="button"
              data-testid="kundali-hero-view-chart"
              onClick={() => setView('chart')}
              className={`${glass} absolute bottom-7 right-1.5 z-10 w-[min(4.6rem,17.5vw)] flex-col gap-0.5 px-0.5 py-1 text-center text-[min(0.75rem,3.3vw)] leading-tight`}
            >
              <Grid className="h-5 w-5" aria-hidden="true" />
              {say(l, 'କୁଣ୍ଡଳୀ ଚକ୍ର', 'कुण्डली चक्र', 'Chart')}
            </button>
          </div>
        ) : (
          <div className="relative mx-auto max-w-[44rem] px-3 pb-9 pt-3">
            {chartSlot}
            <button type="button" data-testid="kundali-hero-view-mandala" onClick={() => setView('mandala')} className={`${glass} mx-auto mt-3 flex gap-2 px-4 text-sm`}>
              <Orbit className="h-5 w-5" aria-hidden="true" />
              {say(l, 'ଜନ୍ମର ଆକାଶ ଦେଖନ୍ତୁ', 'जन्म का आकाश देखें', 'See the birth sky')}
            </button>
          </div>
        )}
      </div>

      <div className="dj-sky-sheet relative z-10 -mt-6 space-y-3 rounded-t-[1.75rem] bg-dj-bg px-3 pb-4 pt-3" data-testid="kundali-aakash-sheet">
        {notes}
        <dl className="mx-auto grid max-w-[44rem] grid-cols-3 gap-1 text-center" data-testid="kundali-aakash-facts">
          {facts.map(([k, v], i) => (
            <div key={k} className={`min-w-0 px-1 ${i ? 'border-l border-dj-line' : ''}`}>
              <dt className="text-xs text-dj-muted">{k}</dt>
              <dd className="text-[0.9375rem] font-bold leading-snug text-dj-text">{v}</dd>
            </div>
          ))}
        </dl>
        <div data-testid="kundali-hub-grid" className="mx-auto grid max-w-[44rem] grid-cols-3 gap-2">
          {KUNDALI_HUBS.map((hub) => (
            <button
              key={hub.id}
              type="button"
              data-testid={`kundali-hub-${hub.id}`}
              onClick={() => onOpenHub(hub.id)}
              style={{ background: TILE[hub.id] }}
              className="dj-3d-press flex min-h-[7rem] min-w-0 flex-col overflow-hidden rounded-[1.25rem] p-2 text-left text-white shadow-md cursor-pointer"
            >
              <span className="block text-[min(0.875rem,3.9vw)] font-bold leading-tight">{hub.title[l]}</span>
              {hubFacts?.[hub.id] && (
                <span data-testid={`kundali-hub-fact-${hub.id}`} className="mt-0.5 line-clamp-2 text-[0.6875rem] font-semibold leading-snug text-white/95">
                  {hubFacts[hub.id]}
                </span>
              )}
              <TileArt hub={hub.id} chart={chart} now={now} />
            </button>
          ))}
        </div>
        {run.maha && (
          <button
            type="button"
            data-testid="kundali-dasha-ribbon"
            onClick={() => onOpenHub('dasha')}
            className="dj-3d-press mx-auto flex w-full max-w-[44rem] items-center gap-3 rounded-2xl border border-dj-line bg-dj-surface p-3 text-left shadow-sm cursor-pointer"
          >
            <svg viewBox="0 0 52 52" className="h-12 w-12 shrink-0" aria-hidden="true">
              <circle cx={26} cy={26} r={25} fill="#141a4d" />
              <GrahaGlobe planet={run.maha} x={run.maha === 'Ketu' ? 21 : 26} y={run.maha === 'Ketu' ? 31 : 26} r={run.maha === 'Shani' ? 11 : run.maha === 'Ketu' ? 10 : 16} glow={false} />
            </svg>
            <span className="min-w-0 flex-1">
              <span className="block text-xs text-dj-muted">{say(l, 'ଏବେ ଚାଲିଥିବା ଦଶା', 'अभी चल रही दशा', 'Running dasha')}</span>
              <span data-testid="kundali-dasha-now" className="block text-base font-bold leading-snug text-dj-text">
                {GRAHA_NAME[l][run.maha]} {say(l, 'ମହାଦଶା', 'महादशा', 'Mahadasha')}
                {run.antar ? ` • ${GRAHA_NAME[l][run.antar]} ${say(l, 'ଅନ୍ତର', 'अंतर', 'Antar')}` : ''}
              </span>
              {run.antarEndMs !== undefined && (
                <>
                  <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-dj-surface-2">
                    <span className="block h-full rounded-full bg-dj-accent" style={{ width: `${run.antarDone ?? 0}%` }} />
                  </span>
                  <span className="mt-1 block text-xs text-dj-muted">
                    {say(l, `ଅନ୍ତର ${dayText(run.antarEndMs, l, formatNumber)} ପର୍ଯ୍ୟନ୍ତ`, `अंतर ${dayText(run.antarEndMs, l, formatNumber)} तक`, `Antar until ${dayText(run.antarEndMs, l, formatNumber)}`)}
                  </span>
                </>
              )}
            </span>
          </button>
        )}
        <div className="mx-auto max-w-[44rem] space-y-3">{children}</div>
      </div>
    </div>
  );
};
