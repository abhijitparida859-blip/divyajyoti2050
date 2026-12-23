import { dateText } from '../../core/jataka/jataka_localization';
import React, { useMemo } from 'react';
import { useI18n } from '../../localization/i18n';
import { GocharaData, GocharaTransitPlanet } from '../../types/jataka';
import { formatSignDMS } from '../../core/jataka/jataka_localization';
import { Compass } from 'lucide-react';
import { lifeSteps, sadeSatiRounds } from '../../core/jataka/lifeTransits';
import { LockedPart } from '../commerce/ToolLock';

interface Props {
  gochara: GocharaData;
  /** With both given, the Sade Sati rounds of the whole life are listed below the table. */
  birthMs?: number;
  moonSign?: number;
  /** Clock offset of the birth place in hours, so the dates are the same as in the PDF books. */
  tz?: number;
}

/** Every Sade Sati from the birth to the 100th year (never past 2150), from the ephemeris. */
const LifeSadeSati: React.FC<{ birthMs: number; moonSign: number; tz: number }> = ({ birthMs, moonSign, tz }) => {
  const { language, formatNumber } = useI18n();
  const L = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);
  const rounds = useMemo(() => sadeSatiRounds(lifeSteps('saturn', birthMs, moonSign)), [birthMs, moonSign]);
  const day = (ms: number) => formatNumber(dateText(new Date(ms + Math.round(tz * 3600000)).toISOString().slice(0, 10), language));
  const now = Date.now();
  return (
    <section data-testid="gochara-life-sadesati" className="rounded-2xl border border-dj-line bg-dj-surface p-4">
      <h4 className="text-base font-bold text-dj-text">{L('ଜୀବନର ସବୁ ସାଢ଼େସାତୀ', 'जीवन की हर साढ़ेसाती', 'Every Sade Sati of the life')}</h4>
      <p className="mt-0.5 text-sm leading-snug text-dj-muted">
        {L('ଚନ୍ଦ୍ର ରାଶିରୁ ୧୨ଶ, ୧ମ ଓ ୨ୟ ରାଶିରେ ଶନିଙ୍କ ସମୟ।', 'चंद्र राशि से १२वीं, पहली और दूसरी राशि में शनि का समय।', 'The time of Shani in the 12th, 1st and 2nd sign from the Moon.')}
      </p>
      <ol className="mt-2 divide-y divide-dj-line">
        {rounds.map((r, i) => {
          const on = r.from <= now && (r.to === null || now < r.to);
          return (
            <li key={r.from} className={`flex min-h-[2.75rem] items-center gap-3 px-2 py-1.5 text-sm ${on ? 'rounded-xl bg-dj-accent/15 font-bold' : ''}`}>
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-dj-accent/15 text-[0.8125rem] font-bold text-dj-accent">{formatNumber(i + 1)}</span>
              <span className="min-w-0 flex-1 text-dj-text">
                {r.from === birthMs ? L('ଜନ୍ମରୁ', 'जन्म से', 'from birth') : day(r.from)} – {r.to ? day(r.to) : L('ଏହି ତାଲିକା ପରେ', 'इस तालिका के बाद', 'past this table')}
              </span>
              {on && <span className="shrink-0 text-dj-accent">{L('ଏବେ', 'अभी', 'now')}</span>}
            </li>
          );
        })}
      </ol>
    </section>
  );
};

export const GocharaTransitView: React.FC<Props> = ({ gochara, birthMs, moonSign, tz = 5.5 }) => {
  const { t, formatNumber, tRashi, tGraha, language } = useI18n();
  const pick = <T,>(obj: { en: T; hi: T; or: T }): T => obj[language] || obj.or;

  const effectLabel = (eff: GocharaTransitPlanet['transitEffect']) => {
    if (eff === 'Auspicious') return pick({ en: 'Auspicious', hi: 'शुभ', or: 'ଶୁଭ' });
    if (eff === 'Inauspicious') return pick({ en: 'Caution', hi: 'सावधानी', or: 'ସତର୍କତା' });
    return pick({ en: 'Neutral', hi: 'सामान्य', or: 'ସାମାନ୍ୟ' });
  };

  return (
    <div className="bg-dj-surface-2/85 border border-dj-accent/30 rounded-3xl p-4 sm:p-6 shadow-2xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-dj-line pb-4">
        <div>
          <h3 className="text-base font-bold text-dj-text flex items-center gap-2 font-serif">
            <Compass className="w-5 h-5 text-dj-accent" />
            <span>{pick({
              en: 'Live Gochara Transit & Sade Sati',
              hi: 'वर्तमान ग्रह गोचर एवं शनि साढ़ेसाती',
              or: 'ବର୍ତ୍ତମାନ ଗ୍ରହ ଗୋଚର ଓ ଶନି ସାଢ଼େସାତୀ'
            })}</span>
          </h3>
          <p className="text-xs text-dj-muted mt-1">
            {pick({
              en: 'Planetary transits overlaid on your natal horoscope with Ashtakavarga & Moon-house evaluation.',
              hi: 'जन्म कुंडली एवं अष्टकवर्ग बिंदु के आधार पर वर्तमान ग्रह गोचर फल।',
              or: 'ଜନ୍ମ କୁଣ୍ଡଳୀ ଓ ଅଷ୍ଟକବର୍ଗ ବିନ୍ଦୁ ଆଧାରରେ ବର୍ତ୍ତମାନ ଗ୍ରହ ଗୋଚର ଫଳ।'
            })}
          </p>
        </div>
        <span className="text-xs text-dj-accent bg-dj-accent/15 border border-dj-accent/30 px-3 py-1 rounded-full font-mono self-start sm:self-auto">
          {pick({ en: 'Transit Date', hi: 'गोचर तिथि', or: 'ଗୋଚର ତାରିଖ' })}: {formatNumber(dateText(gochara.transitDate, language))}
        </span>
      </div>

      <div className={`p-4 rounded-2xl border ${
        gochara.sadeSati.isActive
          ? 'bg-dj-accent/15 border-dj-accent/40 text-dj-accent'
          : 'bg-dj-good/15 border-dj-good/40 text-dj-good'
      }`}>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
          <span className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5">
            {pick({ en: 'Saturn Transit Status', hi: 'शनि गोचर / साढ़ेसाती स्थिति', or: 'ଶନି ଗୋଚର / ସାଢ଼େସାତୀ ସ୍ଥିତି' })}
          </span>
          <span className="text-xs font-black px-2.5 py-0.5 rounded bg-dj-surface/45">
            {gochara.sadeSati.phaseLocalized?.[language] ?? gochara.sadeSati.phaseOr}
          </span>
        </div>
        <p className="text-xs leading-relaxed opacity-90">
          {gochara.sadeSati.description[language]}
        </p>
        <div className="mt-2 text-[0.6875rem] font-semibold text-dj-accent border-t border-dj-text/10 pt-2">
          ✦ {pick({ en: 'Shanti Remedy', hi: 'शांति उपाय', or: 'ଶାନ୍ତି ଉପଚାର' })}: {gochara.sadeSati.remedy[language]}
        </div>
      </div>

      {/* Mobile Phone Card View (<768px) — zero sideways scrolling */}
      <div className="md:hidden space-y-2.5" data-testid="gochara-mobile-cards">
        {Object.values(gochara.planets).map((p) => (
          <div
            key={`mob-${p.planet}`}
            className="rounded-2xl bg-dj-surface/90 border border-dj-line/90 p-3 space-y-2"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="text-sm font-black text-dj-text">{tGraha(p.planet)}</span>
                {p.isRetrograde && (
                  <span className="text-[0.6875rem] px-1.5 py-0.5 rounded bg-dj-accent/20 text-dj-accent border border-dj-accent/40 font-bold">
                    {pick({ en: 'Rx', hi: 'वक्री', or: 'ବକ୍ରୀ' })}
                  </span>
                )}
              </div>
              <span className={`text-[0.6875rem] font-bold px-2 py-0.5 rounded-md shrink-0 ${
                p.transitEffect === 'Auspicious' ? 'bg-dj-good/20 text-dj-good border border-dj-good/30' :
                p.transitEffect === 'Inauspicious' ? 'bg-dj-bad/20 text-dj-bad border border-dj-bad/30' :
                'bg-dj-surface-2 text-dj-muted border border-dj-line'
              }`}>
                {effectLabel(p.transitEffect)}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-[0.6875rem]">
              <div className="rounded-xl bg-dj-surface-2/75 border border-dj-line/80 px-2.5 py-1.5">
                <div className="text-[0.6875rem] text-dj-muted">{pick({ en: 'Transit Rashi', hi: 'गोचर राशि', or: 'ଗୋଚର ରାଶି' })}</div>
                <div className="font-bold text-dj-info">{tRashi(p.sign)}</div>
                <div className="font-mono text-[0.6875rem] text-dj-muted">{formatSignDMS(p.degreeInSign, false, formatNumber)}</div>
              </div>
              <div className="rounded-xl bg-dj-surface-2/75 border border-dj-line/80 px-2.5 py-1.5">
                <div className="text-[0.6875rem] text-dj-muted">{pick({ en: 'House Transit', hi: 'गोचर भाव', or: 'ଗୋଚର ଭାବ' })}</div>
                <div className="font-bold text-dj-accent">
                  {pick({ en: `Lagna H${p.houseFromLagna}`, hi: `लग्न: भाव ${formatNumber(p.houseFromLagna)}`, or: `ଲଗ୍ନ: ${formatNumber(p.houseFromLagna)} ଭାବ` })}
                </div>
                <div className="text-[0.6875rem] font-bold text-dj-accent">
                  {pick({ en: `Moon H${p.houseFromMoon}`, hi: `चंद्र: भाव ${formatNumber(p.houseFromMoon)}`, or: `ଚନ୍ଦ୍ର: ${formatNumber(p.houseFromMoon)} ଭାବ` })}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between text-[0.6875rem] pt-1 border-t border-dj-line/70">
              <span className="text-dj-muted">{pick({ en: 'SAV Bindus', hi: 'सर्वाष्टक बिंदु', or: 'ସର୍ବାଷ୍ଟକ ବିନ୍ଦୁ' })}</span>
              <span className="font-black font-mono text-dj-good">
                {formatNumber(p.savPointsInHouse)} {pick({ en: 'pts', hi: 'बिंदु', or: 'ବିନ୍ଦୁ' })}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Desktop & Tablet Transit Table (md+) */}
      <div className="hidden md:block overflow-x-auto mobile-touch-scroll">
        <table className="w-full text-left text-xs text-dj-text min-w-[600px]">
          <thead>
            <tr className="border-b border-dj-line text-dj-muted font-semibold">
              <th className="pb-3">{t('planet_col')}</th>
              <th className="pb-3">{pick({ en: 'Transit Rashi', hi: 'गोचर राशि', or: 'ଗୋଚର ରାଶି' })}</th>
              <th className="pb-3">{pick({ en: 'Degree', hi: 'अंश', or: 'ଅଂଶ' })}</th>
              <th className="pb-3">{pick({ en: 'From Lagna', hi: 'लग्न से भाव', or: 'ଲଗ୍ନରୁ ଭାବ' })}</th>
              <th className="pb-3">{pick({ en: 'From Moon', hi: 'चंद्र से भाव', or: 'ଚନ୍ଦ୍ରରୁ ଭାବ' })}</th>
              <th className="pb-3">{pick({ en: 'SAV Bindus', hi: 'सर्वाष्टक बिंदु', or: 'ସର୍ବାଷ୍ଟକ ବିନ୍ଦୁ' })}</th>
              <th className="pb-3">{pick({ en: 'Transit Result', hi: 'गोचर फल', or: 'ଗୋଚର ଫଳ' })}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-dj-line/60 font-mono">
            {Object.values(gochara.planets).map(p => (
              <tr key={p.planet} className="hover:bg-dj-text/5 transition-colors">
                <td className="py-2.5 font-bold text-dj-text font-sans">
                  <span>{tGraha(p.planet)}</span>
                  {p.isRetrograde && (
                    <span className="ml-1.5 text-[0.6875rem] px-1.5 py-0.5 rounded bg-dj-accent/20 text-dj-accent border border-dj-accent/40 font-bold">
                      {pick({ en: 'Rx', hi: 'वक्री', or: 'ବକ୍ରୀ' })}
                    </span>
                  )}
                </td>
                <td className="py-2.5 text-dj-info font-semibold font-sans">{tRashi(p.sign)}</td>
                <td className="py-2.5 text-dj-muted">{formatSignDMS(p.degreeInSign, false, formatNumber)}</td>
                <td className="py-2.5 font-bold text-dj-accent">
                  {pick({ en: `H${p.houseFromLagna}`, hi: `${formatNumber(p.houseFromLagna)} भाव`, or: `${formatNumber(p.houseFromLagna)} ଭାବ` })}
                </td>
                <td className="py-2.5 font-bold text-dj-accent">
                  {pick({ en: `H${p.houseFromMoon}`, hi: `${formatNumber(p.houseFromMoon)} भाव`, or: `${formatNumber(p.houseFromMoon)} ଭାବ` })}
                </td>
                <td className="py-2.5 font-bold text-dj-good">
                  {formatNumber(p.savPointsInHouse)} {pick({ en: 'pts', hi: 'बिंदु', or: 'ବିନ୍ଦୁ' })}
                </td>
                <td className="py-2.5 font-sans">
                  <span className={`text-[0.6875rem] font-bold px-2 py-0.5 rounded-md ${
                    p.transitEffect === 'Auspicious' ? 'bg-dj-good/20 text-dj-good border border-dj-good/30' :
                    p.transitEffect === 'Inauspicious' ? 'bg-dj-bad/20 text-dj-bad border border-dj-bad/30' :
                    'bg-dj-surface-2 text-dj-muted border border-dj-line'
                  }`}>
                    {effectLabel(p.transitEffect)}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {birthMs !== undefined && moonSign !== undefined && (
        <LockedPart id="kundali:gochar">
          <LifeSadeSati birthMs={birthMs} moonSign={moonSign} tz={tz} />
        </LockedPart>
      )}
    </div>
  );
};
