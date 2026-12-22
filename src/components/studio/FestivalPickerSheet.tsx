import React, { useEffect, useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { useI18n } from '../../localization/i18n';
import { BottomSheet } from '../ui/BottomSheet';
import { FestivalIndex, type FestivalHit } from '../../core/search/appSearch';
import { civilDate, getIstCivilDateParts } from '../../core/astronomy/istTime';
import { FULL_MONTHS_I18N, WEEKDAYS_FULL_I18N } from '../../core/perf/useFrameThrottle';

/** A festival picked for a greeting: its own date and name, never a made-up one. */
export interface FestivalPick {
  iso: string;
  name: string;
  nameEn: string;
}

interface Props {
  open: boolean;
  onClose: () => void;
  onPick: (f: FestivalPick) => void;
  place: { lat: number; lon: number; editionId: string; stateEn: string };
  cityLabel: string;
}

/** "Thu", "गुरु", "ଗୁରୁ": the app's own day names, because many phones have no Odia ones. */
const shortWeekday = (y: number, m: number, d: number, language: 'or' | 'hi' | 'en') => {
  const full = WEEKDAYS_FULL_I18N[language][civilDate(y, m, d).getDay()];
  return language === 'en' ? full.slice(0, 3) : full.replace(/(ବାର|वार)$/, '');
};

/** Every festival of the coming twelve months at the user's place, by month, with a search box. */
export const FestivalPickerSheet: React.FC<Props> = ({ open, onClose, onPick, place, cityLabel }) => {
  const { language, formatNumber } = useI18n();
  const L = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);
  const [query, setQuery] = useState('');
  const [hits, setHits] = useState<FestivalHit[]>([]);
  const [done, setDone] = useState(false);
  const { lat, lon, editionId, stateEn } = place;
  const index = useMemo(
    () => new FestivalIndex({ lat, lon, editionId, stateEn, name: { or: cityLabel, hi: cityLabel, en: cityLabel } }, getIstCivilDateParts(new Date())),
    [lat, lon, editionId, stateEn, cityLabel]
  );

  // Worked out a few days at a time while the sheet is open; what is ready can be picked at once
  useEffect(() => {
    if (!open) return;
    let timer = 0;
    const show = () => {
      setHits([...index.hits]);
      setDone(index.done);
    };
    const run = () => {
      for (let i = 0; i < 3 && !index.done; i += 1) index.step(6);
      show();
      if (!index.done) timer = window.setTimeout(run, 30);
    };
    show();
    timer = window.setTimeout(run, 60);
    return () => window.clearTimeout(timer);
  }, [open, index]);

  const months = useMemo(() => {
    const q = query.trim();
    const list = q.length >= 2 ? index.search(q, 40) : hits;
    const seen = new Set<string>();
    const out: { key: string; label: string; rows: FestivalHit[] }[] = [];
    for (const h of list) {
      const id = `${h.iso}|${h.name.en}`;
      if (seen.has(id)) continue;
      seen.add(id);
      const key = h.iso.slice(0, 7);
      if (out[out.length - 1]?.key !== key) {
        out.push({ key, label: `${FULL_MONTHS_I18N[language][h.parts.month]} ${formatNumber(h.parts.year)}`, rows: [] });
      }
      out[out.length - 1].rows.push(h);
    }
    return out;
    // `hits` grows as the year is worked out, and the search must see the new days
  }, [hits, query, index, language, formatNumber]);

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={L('ବର୍ଷର ସବୁ ପର୍ବ', 'साल के सारे त्योहार', 'Festivals of the year')}
      closeLabel={L('ବନ୍ଦ କରନ୍ତୁ', 'बंद करें', 'Close')}
      testId="studio-festival-sheet"
      backKey="djStudioFestivals"
    >
      <label className="sticky top-0 z-10 -mx-1 flex min-h-[2.75rem] items-center gap-2 rounded-2xl border border-dj-line bg-dj-surface px-3">
        <Search className="h-5 w-5 shrink-0 text-dj-muted" aria-hidden="true" />
        <input
          type="search"
          data-testid="studio-festival-search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={L('ପର୍ବର ନାମ ଲେଖନ୍ତୁ', 'त्योहार का नाम लिखें', 'Type a festival name')}
          aria-label={L('ପର୍ବ ଖୋଜନ୍ତୁ', 'त्योहार खोजें', 'Search festivals')}
          className="min-w-0 flex-1 bg-transparent py-2 text-[0.9375rem] text-dj-text placeholder:text-dj-muted focus:outline-none"
        />
      </label>
      {months.map((m) => (
        <section key={m.key} className="mt-3">
          <h3 className="px-1 text-[0.875rem] font-bold text-dj-accent">{m.label}</h3>
          <ul className="mt-1 divide-y divide-dj-line overflow-hidden rounded-2xl border border-dj-line bg-dj-surface">
            {m.rows.map((h) => (
              <li key={`${h.iso}|${h.name.en}`}>
                <button
                  type="button"
                  data-testid={`studio-festival-row-${h.iso}`}
                  onClick={() => onPick({ iso: h.iso, name: h.name[language], nameEn: h.name.en })}
                  className="flex min-h-[3rem] w-full cursor-pointer items-center gap-3 px-3 py-2 text-left active:bg-dj-surface-2"
                >
                  <span className="w-[2.75rem] shrink-0 text-center">
                    <span className="block text-[1.125rem] font-bold leading-tight text-dj-accent">{formatNumber(h.parts.day)}</span>
                    <span className="block text-[0.75rem] font-semibold leading-tight text-dj-muted">
                      {shortWeekday(h.parts.year, h.parts.month, h.parts.day, language)}
                    </span>
                  </span>
                  <span className="min-w-0 flex-1 text-[0.9375rem] font-semibold leading-snug text-dj-text">{h.name[language]}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <p role="status" className="px-1 py-4 text-center text-[0.875rem] text-dj-muted">
        {!done
          ? L('ଆଗାମୀ ମାସଗୁଡ଼ିକ ଆସୁଛି…', 'आगे के महीने आ रहे हैं…', 'The coming months are on their way…')
          : months.length === 0
          ? L('ଏହି ନାମରେ କିଛି ମିଳିଲା ନାହିଁ', 'इस नाम से कुछ नहीं मिला', 'Nothing found with this name')
          : L(`${cityLabel} ପାଇଁ`, `${cityLabel} के लिए`, `For ${cityLabel}`)}
      </p>
    </BottomSheet>
  );
};
