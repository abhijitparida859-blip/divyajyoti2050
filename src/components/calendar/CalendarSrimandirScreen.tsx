// Puri Srimandir (Odisha only): the daily nitis, the 56 bhogas and the beshas of the year.
import React, { useMemo, useState } from 'react';
import { useI18n } from '../../localization/i18n';
import { CHHAPANA_BHOGA_LIST, findSrimandirBeshaDay, LUNAR_MONTH_TO_GREGORIAN_APPROX, SRIMANDIR_32_BESHAS, SRIMANDIR_DAILY_NITI, type ChhapanaBhogaItem, type SrimandirBeshaInfo } from '../../core/panjika/odia_calendar_engine';
import { localizeChhapanaBhoga, localizeSrimandirBesha, localizeSrimandirNiti } from '../../core/panjika/srimandirLocalization';
import { cardClass, Chips, rowButtonClass, SearchBox, Segments } from './calendarUi';
import { MONTH_NAMES, pickTri, type CalendarPlace } from './calendarShared';

export type SrimandirPart = 'niti' | 'bhoga' | 'besha';
type BhogaKind = 'all' | ChhapanaBhogaItem['category'];

interface Props {
  place: CalendarPlace;
  year: number;
  initialPart?: SrimandirPart;
  onSelectDate: (date: Date) => void;
}

export const CalendarSrimandirScreen: React.FC<Props> = ({ place, year, initialPart = 'niti', onSelectDate }) => {
  const { language, formatNumber } = useI18n();
  const L = (or: string, hi: string, en: string) => pickTri(language, or, hi, en);
  const name = (x: { nameOr: string; nameHi: string; nameEn: string }) => L(x.nameOr, x.nameHi, x.nameEn);
  const [part, setPart] = useState<SrimandirPart>(initialPart);
  const [kind, setKind] = useState<BhogaKind>('all');
  const [query, setQuery] = useState('');
  /** Day of a besha this year: found when asked for (null = the engine has no day rule). */
  const [found, setFound] = useState<Record<string, Date | null>>({});
  const q = query.trim().toLowerCase();

  const bhogas = useMemo(
    () =>
      CHHAPANA_BHOGA_LIST.filter((b) => {
        if (kind !== 'all' && b.category !== kind) return false;
        const loc = localizeChhapanaBhoga(b, language);
        return !q || [b.nameOr, b.nameHi, b.nameEn, loc.ingredients].some((s) => s.toLowerCase().includes(q));
      }),
    [kind, q, language]
  );
  const beshas = useMemo(
    () =>
      SRIMANDIR_32_BESHAS.filter((b) => {
        const loc = localizeSrimandirBesha(b, language);
        return !q || [b.nameOr, b.nameHi, b.nameEn, loc.occasion, loc.season].some((s) => s.toLowerCase().includes(q));
      }),
    [q, language]
  );
  const openBesha = (b: SrimandirBeshaInfo) => {
    const known = found[b.id];
    if (known) return onSelectDate(known);
    const hit = findSrimandirBeshaDay(b, year, place.lat, place.lon, place.editionId as 'kohinoor');
    setFound((f) => ({ ...f, [b.id]: hit ? hit.date : null }));
  };

  return (
    <div className="space-y-3">
      <Segments
        testId="srimandir-part"
        label={L('ବାଛନ୍ତୁ', 'चुनें', 'Choose')}
        value={part}
        onChange={(v) => {
          setPart(v);
          setQuery('');
        }}
        items={[
          { id: 'niti', label: L('ଦୈନିକ ନୀତି', 'दैनिक नीति', 'Daily nitis') },
          { id: 'bhoga', label: L('୫୬ ଭୋଗ', '५६ भोग', '56 bhogas') },
          { id: 'besha', label: L('୩୨ ବେଶ', '३२ वेश', '32 beshas') },
        ]}
      />

      {part === 'niti' && (
        <>
          <p className="text-sm leading-snug text-dj-muted">
            {L(
              'ପୁରୀ ଶ୍ରୀମନ୍ଦିରର ପ୍ରଚଳିତ ଦୈନିକ କ୍ରମ। ସମୟ ଆନୁମାନିକ — ପର୍ବ ଦିନ ଓ ଭିଡ଼ ଅନୁସାରେ ବଦଳେ।',
              'पुरी श्रीमंदिर का प्रचलित दैनिक क्रम। समय लगभग हैं — पर्व और भीड़ के अनुसार बदलते हैं।',
              'The usual order of the day at Puri Srimandir. Times are approximate and change on festival days.'
            )}
          </p>
          <ol className="space-y-2" data-testid="srimandir-niti-list">
            {SRIMANDIR_DAILY_NITI.map((n) => {
              const loc = localizeSrimandirNiti(n, language);
              return (
                <li key={n.id} className={`${cardClass} flex gap-3 !p-3`}>
                  <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-dj-accent text-sm font-bold text-dj-on-accent">{formatNumber(n.order)}</span>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-base font-bold leading-snug">{name(n)}</h3>
                    <p className="text-sm font-semibold text-dj-accent tabular-nums">{formatNumber(loc.timeApprox)}</p>
                    <p className="mt-0.5 text-sm leading-snug">{L(n.descriptionOr, n.descriptionHi, n.descriptionEn)}</p>
                    <p className="mt-0.5 text-xs leading-snug text-dj-muted">{L('ସେବକ', 'सेवक', 'Servitors')}: {formatNumber(loc.sevaka)}</p>
                  </div>
                </li>
              );
            })}
          </ol>
        </>
      )}

      {part === 'bhoga' && (
        <>
          <SearchBox testId="bhoga-search" value={query} onChange={setQuery} placeholder={L('ଭୋଗ ଖୋଜନ୍ତୁ', 'भोग खोजें', 'Search a bhoga')} clearLabel={L('ଖୋଜା ହଟାନ୍ତୁ', 'खोज हटाएँ', 'Clear search')} />
          <Chips
            testId="bhoga-kind"
            label={L('ପ୍ରକାର', 'प्रकार', 'Kind')}
            value={kind}
            onChange={setKind}
            items={[
              { id: 'all', label: L('ସବୁ', 'सभी', 'All') },
              { id: 'sukhila', label: L('ଶୁଖିଲା', 'सूखा', 'Dry') },
              { id: 'sankhudi', label: L('ସଙ୍ଖୁଡ଼ି', 'पका अन्न', 'Cooked') },
              { id: 'dugdhajata', label: L('ଦୁଗ୍ଧଜାତ', 'दूध का', 'Milk') },
            ]}
          />
          <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2" data-testid="srimandir-bhoga-list">
            {bhogas.map((b) => {
              const loc = localizeChhapanaBhoga(b, language);
              return (
                <li key={b.id} className="rounded-2xl border border-dj-line bg-dj-surface p-3 text-dj-text">
                  <h3 className="text-base font-bold leading-snug">{name(b)}</h3>
                  <p className="text-xs font-semibold text-dj-accent">{loc.category}</p>
                  <p className="mt-1 text-sm leading-snug"><span className="text-dj-muted">{L('ଉପାଦାନ', 'सामग्री', 'Made of')}: </span>{loc.ingredients}</p>
                  <p className="mt-0.5 text-sm leading-snug text-dj-muted">{loc.significance}</p>
                </li>
              );
            })}
          </ul>
        </>
      )}

      {part === 'besha' && (
        <>
          <SearchBox testId="besha-search" value={query} onChange={setQuery} placeholder={L('ବେଶ ବା ତିଥି ଖୋଜନ୍ତୁ', 'वेश या तिथि खोजें', 'Search a besha or Tithi')} clearLabel={L('ଖୋଜା ହଟାନ୍ତୁ', 'खोज हटाएँ', 'Clear search')} />
          <ul className="space-y-2" data-testid="srimandir-besha-list">
            {beshas.map((b) => {
              const loc = localizeSrimandirBesha(b, language);
              const date = found[b.id];
              const month = LUNAR_MONTH_TO_GREGORIAN_APPROX[b.monthId];
              return (
                <li key={b.id} className={cardClass}>
                  <h3 className="text-base font-bold leading-snug">{name(b)}</h3>
                  <p className="text-sm font-semibold leading-snug text-dj-accent">{loc.occasion}</p>
                  <dl className="mt-1 space-y-1 text-sm leading-snug">
                    <div><dt className="inline text-dj-muted">{L('ଋତୁ', 'ऋतु', 'Season')}: </dt><dd className="inline">{loc.season}</dd></div>
                    <div><dt className="inline text-dj-muted">{L('ଦର୍ଶନ', 'दर्शन', 'Darshan')}: </dt><dd className="inline">{formatNumber(loc.darshanTime)}</dd></div>
                    <div><dt className="inline text-dj-muted">{L('ବସ୍ତ୍ର ଓ ଅଳଙ୍କାର', 'वस्त्र व आभूषण', 'Dress & ornaments')}: </dt><dd className="inline">{formatNumber(loc.attire)}</dd></div>
                  </dl>
                  <p className="mt-1 text-sm leading-snug text-dj-muted">{loc.significance}</p>
                  {date === null ? (
                    <p className="mt-2 rounded-2xl bg-dj-surface-2 px-3 py-2 text-sm leading-snug text-dj-muted">
                      {L(
                        `ଏହି ବେଶର ଠିକ୍ ତାରିଖ ମନ୍ଦିର ସ୍ଥିର କରେ; ସାଧାରଣତଃ ${month !== undefined ? MONTH_NAMES.or[month] : ''} ପାଖାପାଖି ପଡ଼େ।`,
                        `इस वेश की सही तारीख मंदिर तय करता है; आम तौर पर ${month !== undefined ? MONTH_NAMES.hi[month] : ''} के आसपास पड़ती है।`,
                        `The temple decides the exact date of this besha; it usually falls around ${month !== undefined ? MONTH_NAMES.en[month] : ''}.`
                      )}
                    </p>
                  ) : (
                    <button type="button" data-testid={`besha-date-${b.id}`} onClick={() => openBesha(b)} className={`${rowButtonClass} mt-2 w-full text-dj-accent`}>
                      {date
                        ? `${formatNumber(date.getDate())} ${MONTH_NAMES[language][date.getMonth()]} ${formatNumber(date.getFullYear())} — ${L('କ୍ୟାଲେଣ୍ଡରରେ ଖୋଲନ୍ତୁ', 'कैलेंडर में खोलें', 'open in the calendar')}`
                        : L(`${formatNumber(year)}ରେ କେବେ?`, `${formatNumber(year)} में कब है?`, `When is it in ${year}?`)}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
};
