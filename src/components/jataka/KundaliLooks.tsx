// Look switch of the phone Kundali page and the pictures of the Ratna and Patrika looks (the birth sky is in look/).
// Every number comes from the chart; nothing here is a reading.
import React from 'react';
import { useI18n } from '../../localization/i18n';
import type { BirthChartData, PlanetName } from '../../types/jataka';
import { getPlanetShortCode } from '../../core/jataka/jataka_localization';
import {
  BAL_GRAHAS,
  GRAHA_COLOUR,
  KUNDALI_LOOKS,
  MANDAL_GRAHAS,
  SIGN_COLOUR,
  dashaRibbon,
  mandalPoint,
  moonElongation,
  savByHouse,
  type KundaliLook,
} from '../../core/jataka/kundaliLook';
import type { KundaliHubId } from './JatakaPhoneHome';

type Lang = 'or' | 'hi' | 'en';
const lang3 = (l: string): Lang => (l === 'or' || l === 'hi' ? l : 'en');
const pick = (l: Lang, or: string, hi: string, en: string) => (l === 'or' ? or : l === 'hi' ? hi : en);

const SIGN_SHORT: Record<Lang, string[]> = {
  or: ['ମେଷ', 'ବୃଷ', 'ମିଥୁନ', 'କର୍କଟ', 'ସିଂହ', 'କନ୍ୟା', 'ତୁଳା', 'ବିଛା', 'ଧନୁ', 'ମକର', 'କୁମ୍ଭ', 'ମୀନ'],
  hi: ['मेष', 'वृष', 'मिथुन', 'कर्क', 'सिंह', 'कन्या', 'तुला', 'वृश्चिक', 'धनु', 'मकर', 'कुंभ', 'मीन'],
  en: ['Ari', 'Tau', 'Gem', 'Can', 'Leo', 'Vir', 'Lib', 'Sco', 'Sag', 'Cap', 'Aqu', 'Pis'],
};
const MONTH_SHORT: Record<Lang, string[]> = {
  or: ['ଜାନୁ', 'ଫେବ୍ରୁ', 'ମାର୍ଚ୍ଚ', 'ଅପ୍ରେଲ', 'ମେ', 'ଜୁନ', 'ଜୁଲାଇ', 'ଅଗ', 'ସେପ୍ଟ', 'ଅକ୍ଟୋ', 'ନଭେ', 'ଡିସେ'],
  hi: ['जन', 'फ़र', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुल', 'अग', 'सित', 'अक्टू', 'नव', 'दिस'],
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
};

export const LOOK_LABEL: Record<KundaliLook, Record<Lang, string>> = {
  aakash: { or: 'ଜନ୍ମ ଆକାଶ', hi: 'जन्म आकाश', en: 'Birth sky' },
  ratna: { or: 'ରତ୍ନ ମଣ୍ଡଳ', hi: 'रत्न मंडल', en: 'Gem mandala' },
  patrika: { or: 'ପତ୍ରିକା', hi: 'पत्रिका', en: 'Patrika' },
};

/** Three small buttons that change the look of the page; the pick is kept on the phone. */
export const KundaliLookSwitch: React.FC<{ look: KundaliLook; onChange: (l: KundaliLook) => void }> = ({ look, onChange }) => {
  const { language } = useI18n();
  const l = lang3(language);
  return (
    <div data-testid="kundali-look-switch" className="flex items-center gap-2">
      <span className="shrink-0 text-xs font-semibold text-dj-muted">{pick(l, 'ରୂପ', 'रूप', 'Look')}</span>
      <div role="radiogroup" aria-label={pick(l, 'ପୃଷ୍ଠାର ରୂପ', 'पेज का रूप', 'Page look')} className="flex flex-1 gap-1.5">
        {KUNDALI_LOOKS.map(id => (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={look === id}
            data-testid={`kundali-look-${id}`}
            onClick={() => onChange(id)}
            className={`min-h-[2.75rem] flex-1 rounded-xl border px-2 text-sm font-bold transition-colors ${
              look === id ? 'border-transparent bg-gradient-to-r from-dj-accent to-dj-accent-2 text-dj-on-accent shadow' : 'border-dj-line bg-dj-surface text-dj-text'
            }`}
          >
            {LOOK_LABEL[id][l]}
          </button>
        ))}
      </div>
    </div>
  );
};

/** The Mandal wheel: the 12 signs as a coloured ring, the Lagna on the left, every graha at its true longitude. */
export const KundaliMandala: React.FC<{ chart: BirthChartData; size?: number }> = ({ chart, size = 360 }) => {
  const { language, formatNumber, tRashi, tNakshatra } = useI18n();
  const l = lang3(language);
  const asc = chart.ascendantDegree;
  const R1 = 140;
  const R2 = 106;
  const ring = SIGN_COLOUR.map((col, i) => {
    const a0 = i * 30;
    const p0 = mandalPoint(a0, asc, R1);
    const p1 = mandalPoint(a0 + 30, asc, R1);
    const q1 = mandalPoint(a0 + 30, asc, R2);
    const q0 = mandalPoint(a0, asc, R2);
    const mid = mandalPoint(a0 + 15, asc, (R1 + R2) / 2);
    const isLagna = i === chart.ascendantSignIndex;
    return (
      <g key={i} data-testid={`mandal-sign-${i}`}>
        <path
          d={`M${p0.x.toFixed(1)},${p0.y.toFixed(1)} A${R1},${R1} 0 0 0 ${p1.x.toFixed(1)},${p1.y.toFixed(1)} L${q1.x.toFixed(1)},${q1.y.toFixed(1)} A${R2},${R2} 0 0 1 ${q0.x.toFixed(1)},${q0.y.toFixed(1)}Z`}
          fill={col}
          fillOpacity={isLagna ? 0.42 : 0.16}
          stroke={col}
          strokeOpacity={0.8}
          strokeWidth={isLagna ? 2 : 1}
        />
        <text x={mid.x} y={mid.y + 4} textAnchor="middle" fontSize={11} fontWeight={700} className="fill-dj-text">
          {SIGN_SHORT[l][i]}
        </text>
      </g>
    );
  });
  // Grahas that stand close together are moved inwards so their circles do not cover each other.
  const placed: number[] = [];
  const orbs = MANDAL_GRAHAS.map(p => {
    const lon = chart.planets[p].longitude;
    let r = 86;
    for (const u of placed) if (Math.abs(((lon - u + 540) % 360) - 180) < 10) r -= 22;
    placed.push(lon);
    const pt = mandalPoint(lon, asc, Math.max(r, 30));
    const col = GRAHA_COLOUR[p];
    const retro = chart.planets[p].isRetrograde && p !== 'Rahu' && p !== 'Ketu';
    return (
      <g key={p} data-testid={`mandal-graha-${p}`}>
        <circle cx={pt.x} cy={pt.y} r={12} fill={col} fillOpacity={0.24} stroke={col} strokeWidth={1.8} />
        <text x={pt.x} y={pt.y + 4.2} textAnchor="middle" fontSize={11.5} fontWeight={800} className="fill-dj-text">
          {getPlanetShortCode(p, l)}
        </text>
        {retro && (
          <text x={pt.x + 11} y={pt.y - 8} fontSize={8.5} fontWeight={800} fill={col}>
            {pick(l, 'ବ', 'व', 'R')}
          </text>
        )}
      </g>
    );
  });
  const gid = `dj-mandal-${React.useId().replace(/:/g, '_')}`;
  const lp = mandalPoint(asc, asc, R1 + 5);
  const moon = chart.planets.Chandra;
  const nak = tNakshatra(moon.nakshatra);
  return (
    <svg data-testid="kundali-mandala" viewBox="0 0 300 300" className="h-auto w-full" style={{ maxWidth: size }} role="img"
      aria-label={pick(l, 'ମଣ୍ଡଳ ଚକ୍ର', 'मंडल चक्र', 'Mandal wheel')}>
      <defs>
        <radialGradient id={gid}>
          <stop offset="0" stopColor="rgb(var(--dj-accent))" stopOpacity="0.28" />
          <stop offset="1" stopColor="rgb(var(--dj-accent))" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx={150} cy={150} r={R2} fill={`url(#${gid})`} />
      {ring}
      <circle cx={150} cy={150} r={R2} fill="none" className="stroke-dj-accent/50" />
      {orbs}
      <path d={`M${(lp.x - 11).toFixed(1)},${lp.y.toFixed(1)} l11,-6.5 v13z`} className="fill-dj-accent" />
      <text x={150} y={146} textAnchor="middle" fontSize={13} fontWeight={800} className="fill-dj-text">
        {pick(l, `${SIGN_SHORT.or[chart.ascendantSignIndex]} ଲଗ୍ନ`, `${SIGN_SHORT.hi[chart.ascendantSignIndex]} लग्न`, `Lagna ${tRashi(chart.ascendantSign).split(' (')[0]}`)}
      </text>
      <text x={150} y={163} textAnchor="middle" fontSize={10} className="fill-dj-muted">
        {`${nak} ${formatNumber(moon.pada)}`}
      </text>
    </svg>
  );
};

export function formatShortDate(ms: number, language: string, formatNumber: (n: number | string) => string): string {
  const l = lang3(language);
  const d = new Date(ms + 5.5 * 3600_000);
  return `${formatNumber(d.getUTCDate())} ${MONTH_SHORT[l][d.getUTCMonth()]} ${formatNumber(d.getUTCFullYear())}`;
}

/** Running Mahadasha and Antardasha, with a ribbon of the coming Mahadashas and a mark for today. */
export const DashaRibbonCard: React.FC<{ chart: BirthChartData; nowMs?: number; onOpen?: () => void; tone?: 'plain' | 'bright' }> = ({ chart, nowMs, onOpen, tone = 'plain' }) => {
  const { language, formatNumber, tGraha } = useI18n();
  const l = lang3(language);
  const now = nowMs ?? Date.now();
  const r = dashaRibbon(chart, now);
  if (!r.parts.length) return null;
  return (
    <button
      type="button"
      data-testid="kundali-dasha-ribbon"
      onClick={onOpen}
      className={`dj-3d-press block w-full rounded-3xl border p-3.5 text-left shadow-md ${tone === 'bright' ? 'border-dj-line bg-dj-surface' : 'border-dj-accent/40 bg-gradient-to-br from-dj-accent/15 via-dj-surface to-dj-surface'}`}
    >
      <span className="block text-xs font-semibold text-dj-muted">{pick(l, 'ଏବେ ଚାଲିଥିବା ଦଶା', 'अभी चल रही दशा', 'Running dasha')}</span>
      {r.maha && (
        <span data-testid="kundali-dasha-now" className="mt-0.5 block text-lg font-bold leading-snug text-dj-text">
          {pick(l, `${tGraha(r.maha)} ମହାଦଶା`, `${tGraha(r.maha)} महादशा`, `${tGraha(r.maha)} Mahadasha`)}
          {r.antar ? ` • ${pick(l, `${tGraha(r.antar)} ଅନ୍ତର`, `${tGraha(r.antar)} अंतर`, `${tGraha(r.antar)} Antar`)}` : ''}
        </span>
      )}
      {r.antarStartMs !== undefined && r.antarEndMs !== undefined && (
        <span className="mt-0.5 block text-xs text-dj-muted">
          {formatShortDate(r.antarStartMs, language, formatNumber)} – {formatShortDate(r.antarEndMs, language, formatNumber)} •{' '}
          {pick(l, `${formatNumber(r.antarDone ?? 0)}% ବିତିଲା`, `${formatNumber(r.antarDone ?? 0)}% बीता`, `${formatNumber(r.antarDone ?? 0)}% passed`)}
        </span>
      )}
      <span className="relative mt-2.5 flex h-7 w-full overflow-hidden rounded-full">
        {r.parts.map(p => (
          <span
            key={p.planet + p.startMs}
            className="flex items-center justify-center text-xs font-bold text-white"
            style={{ flex: p.share, background: GRAHA_COLOUR[p.planet] }}
          >
            {p.share > 0.08 ? getPlanetShortCode(p.planet, l) : ''}
          </span>
        ))}
        {r.nowAt !== null && (
          <span data-testid="kundali-dasha-today" className="absolute -top-0.5 h-8 w-[3px] rounded bg-white shadow-[0_0_6px_rgba(0,0,0,0.6)]" style={{ left: `calc(${(r.nowAt * 100).toFixed(2)}% - 1.5px)` }} />
        )}
      </span>
      <span className="mt-1.5 flex justify-between text-[0.6875rem] text-dj-muted">
        <span>{formatNumber(new Date(r.parts[0].startMs).getUTCFullYear())}</span>
        <span>{pick(l, 'ଧଳା ଗାର = ଆଜି', 'सफ़ेद रेखा = आज', 'white line = today')}</span>
        <span>{formatNumber(new Date(r.parts[r.parts.length - 1].endMs).getUTCFullYear())}</span>
      </span>
    </button>
  );
};

/** Shadbala of the seven grahas against what each one needs (100 % = just enough). */
export const ShadbalaBars: React.FC<{ chart: BirthChartData; compact?: boolean }> = ({ chart, compact }) => {
  const { language, formatNumber, tGraha } = useI18n();
  const l = lang3(language);
  const max = Math.max(150, ...BAL_GRAHAS.map(p => chart.shadbala.planets[p]?.strengthPercentage ?? 0));
  if (compact) {
    return (
      <span data-testid="kundali-bal-bars" className="mt-2 flex h-14 items-end gap-1" aria-hidden="true">
        {BAL_GRAHAS.map(p => {
          const v = chart.shadbala.planets[p]?.strengthPercentage ?? 0;
          return (
            <span key={p} className="flex flex-col items-center gap-0.5">
              <span className="block w-3 rounded-t" style={{ height: `${Math.max(4, (v / max) * 40)}px`, background: GRAHA_COLOUR[p] }} />
              <span className="text-[0.6875rem] font-bold leading-none">{getPlanetShortCode(p, l)}</span>
            </span>
          );
        })}
      </span>
    );
  }
  return (
    <div data-testid="kundali-bal-bars" className="space-y-1.5">
      {BAL_GRAHAS.map(p => {
        const v = chart.shadbala.planets[p]?.strengthPercentage ?? 0;
        return (
          <div key={p} className="grid grid-cols-[4.25rem_1fr_3rem] items-center gap-2 text-sm">
            <span className="truncate text-dj-text">{tGraha(p)}</span>
            <span className="h-2.5 overflow-hidden rounded-full bg-dj-surface-2">
              <span className="block h-full rounded-full" style={{ width: `${(v / max) * 100}%`, background: GRAHA_COLOUR[p] }} />
            </span>
            <span className="text-right font-bold text-dj-text">{formatNumber(v)}%</span>
          </div>
        );
      })}
      <p className="pt-0.5 text-[0.6875rem] text-dj-muted">
        {pick(l, '୧୦୦% = ଯେତିକି ବଳ ଦରକାର (ଷଡ଼ବଳ)', '१००% = जितना बल चाहिए (षड्बल)', '100% = the strength it needs (Shadbala)')}
      </p>
    </div>
  );
};

const GEM_TINT: Record<PlanetName, [string, string]> = {
  Surya: ['#ffe4e6', '#e11d48'], // ruby
  Chandra: ['#ffffff', '#94a3b8'], // pearl
  Mangala: ['#fed7aa', '#ea580c'], // coral
  Budha: ['#bbf7d0', '#16a34a'], // emerald
  Guru: ['#fef9c3', '#ca8a04'], // yellow sapphire
  Shukra: ['#ffffff', '#cbd5e1'], // diamond
  Shani: ['#bfdbfe', '#1d4ed8'], // blue sapphire
  Rahu: ['#fde68a', '#a16207'], // hessonite
  Ketu: ['#e5e7eb', '#6b7280'], // cat's eye
};

/** A small live picture for an option tile, from this chart. */
export const HubGraphic: React.FC<{ hub: KundaliHubId; chart: BirthChartData }> = ({ hub, chart }) => {
  const { language, formatNumber, tGraha } = useI18n();
  const l = lang3(language);
  const clipId = `dj-moon-${React.useId().replace(/:/g, '_')}`;
  if (hub === 'janma') {
    // Moon phase at birth from the Sun–Moon angle: the lit part grows towards full moon.
    const e = moonElongation(chart);
    const lit = (1 - Math.cos((e * Math.PI) / 180)) / 2; // 0 new, 1 full
    const waxing = e < 180;
    const dx = (1 - 2 * lit) * 22;
    return (
      <svg data-testid="kundali-hub-art-janma" viewBox="0 0 56 56" width={52} height={52} className="mt-2" aria-hidden="true">
        <circle cx={28} cy={28} r={22} fill="#1f1235" />
        <clipPath id={clipId}><circle cx={28} cy={28} r={22} /></clipPath>
        <g clipPath={`url(#${clipId})`}>
          <rect x={waxing ? 28 : 6} y={6} width={22} height={44} fill="#fef3c7" />
          <ellipse cx={28} cy={28} rx={Math.abs(dx)} ry={22} fill={lit > 0.5 ? '#fef3c7' : '#1f1235'} />
        </g>
        <circle cx={28} cy={28} r={22} fill="none" stroke="#fde68a" strokeOpacity={0.7} />
      </svg>
    );
  }
  if (hub === 'chakra') {
    const sav = savByHouse(chart);
    return (
      <span data-testid="kundali-hub-art-chakra" className="mt-1.5 block" aria-hidden="true">
        <span className="block text-[0.6875rem] font-semibold opacity-90">{pick(l, 'ଅଷ୍ଟକବର୍ଗ ବିନ୍ଦୁ, ଭାବ ଅନୁସାରେ', 'अष्टकवर्ग बिंदु, भाव अनुसार', 'Ashtakavarga points by house')}</span>
        <span className="mt-1 grid grid-cols-6 gap-[3px]">
          {sav.map((v, h) => (
            <span key={h} className="rounded-md py-px text-center text-[0.6875rem] font-bold text-white"
              style={{ background: `hsl(${Math.round(Math.min(1, Math.max(0, (v - 18) / 22)) * 120)} 65% 40%)` }}
              title={`${formatNumber(h + 1)}: ${formatNumber(v)}`}>
              {formatNumber(h + 1)}
            </span>
          ))}
        </span>
      </span>
    );
  }
  if (hub === 'bal') return <ShadbalaBars chart={chart} compact />;
  if (hub === 'dasha') {
    const r = dashaRibbon(chart, Date.now());
    return (
      <span data-testid="kundali-hub-art-dasha" className="relative mt-3 flex h-3.5 w-full overflow-hidden rounded-full" aria-hidden="true">
        {r.parts.map(p => <span key={p.planet + p.startMs} style={{ flex: p.share, background: GRAHA_COLOUR[p.planet] }} />)}
        {r.nowAt !== null && <span className="absolute top-0 h-full w-[3px] bg-white" style={{ left: `${(r.nowAt * 100).toFixed(1)}%` }} />}
      </span>
    );
  }
  if (hub === 'phal') {
    const names = chart.yogas.slice(0, 3).map(y => (y.name as unknown as Record<Lang, string>)[l] ?? '').filter(Boolean);
    if (!names.length) return null;
    return (
      <span data-testid="kundali-hub-art-phal" className="mt-2 flex flex-wrap gap-1" aria-hidden="true">
        {names.map(n => (
          <span key={n} className="max-w-full truncate rounded-lg bg-white/20 px-1.5 py-0.5 text-[0.6875rem] font-semibold">{n.split(' (')[0]}</span>
        ))}
      </span>
    );
  }
  const gem = chart.remedies.gemstones[0];
  if (!gem) return null;
  const [c1, c2] = GEM_TINT[gem.rulingPlanet] ?? GEM_TINT.Chandra;
  return (
    <span data-testid="kundali-hub-art-upay" className="mt-2 flex items-center gap-2" aria-hidden="true">
      <span className="block h-11 w-11 rounded-full shadow-lg" style={{ background: `radial-gradient(circle at 35% 30%, #fff, ${c1} 38%, ${c2} 85%)` }} />
      <span className="text-[0.6875rem] font-semibold opacity-90">{tGraha(gem.rulingPlanet)}</span>
    </span>
  );
};
