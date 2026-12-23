// Search box at the top of the Services menu (core/search/appSearch.ts): tools by name or an
// everyday word, and the coming year's festivals at the saved place with their date.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CalendarDays, Search, X } from 'lucide-react';
import { useI18n } from '../../localization/i18n';
import { dailyPlace } from '../../core/daily/dailyCommon';
import { FestivalIndex, searchTools, type FestivalHit, type SearchTool } from '../../core/search/appSearch';
import { SevaIcon } from './SevaIcons';

const MONTHS = {
  or: ['ଜାନୁଆରୀ', 'ଫେବୃଆରୀ', 'ମାର୍ଚ୍ଚ', 'ଏପ୍ରିଲ୍', 'ମେ', 'ଜୁନ୍', 'ଜୁଲାଇ', 'ଅଗଷ୍ଟ', 'ସେପ୍ଟେମ୍ବର', 'ଅକ୍ଟୋବର', 'ନଭେମ୍ବର', 'ଡିସେମ୍ବର'],
  hi: ['जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'],
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
} as const;

interface Props {
  query: string;
  onQuery: (q: string) => void;
  onTool: (tool: SearchTool) => void;
  onFestival: (hit: FestivalHit) => void;
  /** A button at the right of the box. */
  aside?: React.ReactNode;
  inputRef?: React.Ref<HTMLInputElement>;
}

/** Search results only (the box is in SevaSearchBox); split so tests can draw them. */
export const SevaSearchResults: React.FC<{
  tools: SearchTool[];
  festivals: FestivalHit[];
  scanning: boolean;
  onTool: (tool: SearchTool) => void;
  onFestival: (hit: FestivalHit) => void;
}> = ({ tools, festivals, scanning, onTool, onFestival }) => {
  const { language, formatNumber } = useI18n();
  const L = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);
  const lang = language === 'or' || language === 'hi' ? language : 'en';
  const row = 'flex w-full items-center gap-3 rounded-2xl border border-dj-line bg-dj-surface px-3 py-2 min-h-[3rem] text-left cursor-pointer active:scale-[0.99]';
  return (
    <div data-testid="seva-search-results" className="mt-3 space-y-4">
      {tools.length > 0 && (
        <section>
          <h3 className="mb-2 text-sm font-semibold text-dj-muted">{L('ସେବା', 'सेवाएँ', 'Services')}</h3>
          <div className="space-y-2">
            {tools.map((t) => (
              <button key={t.id} type="button" data-testid={`seva-search-tool-${t.id}`} onClick={() => onTool(t)} className={row}>
                <span className="shrink-0 rounded-xl bg-[#fff1d6] p-1">
                  <SevaIcon id={t.icon} className="w-7 h-7" />
                </span>
                <span className="text-base font-semibold leading-snug">{t.label[language]}</span>
              </button>
            ))}
          </div>
        </section>
      )}
      {festivals.length > 0 && (
        <section>
          <h3 className="mb-2 text-sm font-semibold text-dj-muted">{L('ପର୍ବ', 'पर्व', 'Festivals')}</h3>
          <div className="space-y-2">
            {festivals.map((f) => (
              <button key={`${f.iso}|${f.name.en}`} type="button" data-testid={`seva-search-festival-${f.iso}`} onClick={() => onFestival(f)} className={row}>
                <CalendarDays className="h-6 w-6 shrink-0 text-dj-accent" aria-hidden="true" />
                <span className="min-w-0 flex-1">
                  <span className="block text-base font-semibold leading-snug break-words">{f.name[language]}</span>
                  <span className="block text-sm text-dj-muted tabular-nums">
                    {formatNumber(f.parts.day)} {MONTHS[lang][f.parts.month]} {formatNumber(f.parts.year)}
                  </span>
                </span>
              </button>
            ))}
          </div>
        </section>
      )}
      {scanning && (
        <p data-testid="seva-search-scanning" className="text-sm text-dj-muted">
          {L('ପର୍ବ ଖୋଜୁଛି…', 'पर्व खोज रहे हैं…', 'Looking through festivals…')}
        </p>
      )}
      {!scanning && tools.length === 0 && festivals.length === 0 && (
        <p data-testid="seva-search-empty" className="text-sm text-dj-muted">
          {L('କିଛି ମିଳିଲା ନାହିଁ। ଅନ୍ୟ ଶବ୍ଦ ଲେଖନ୍ତୁ।', 'कुछ नहीं मिला। दूसरा शब्द लिखें।', 'Nothing found. Try another word.')}
        </p>
      )}
    </div>
  );
};

export const SevaSearch: React.FC<Props> = ({ query, onQuery, onTool, onFestival, aside, inputRef }) => {
  const { language } = useI18n();
  const L = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);
  const index = useRef<FestivalIndex | null>(null);
  const [tick, setTick] = useState(0);
  const active = query.trim().length > 0;

  // The festival list is worked out only once the user types, a few days per step.
  useEffect(() => {
    if (!active) return;
    if (!index.current) {
      const now = new Date();
      index.current = new FestivalIndex(dailyPlace(), { year: now.getFullYear(), month: now.getMonth(), day: now.getDate() });
    }
    const idx = index.current;
    if (idx.done) return;
    let timer = 0;
    const run = () => {
      idx.step(6);
      setTick((n) => n + 1);
      if (!idx.done) timer = window.setTimeout(run, 0);
    };
    timer = window.setTimeout(run, 0);
    return () => window.clearTimeout(timer);
  }, [active]);

  const tools = useMemo(() => searchTools(query), [query]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const festivals = useMemo(() => index.current?.search(query) ?? [], [query, tick]);
  const scanning = active && !(index.current?.done ?? false);

  return (
    <div>
      <div className="flex items-center gap-2">
      <label className="flex min-w-0 flex-1 items-center gap-2 rounded-full border border-dj-line bg-dj-surface px-4 min-h-[2.875rem] shadow-[0_3px_10px_rgba(0,0,0,0.18)] focus-within:border-dj-accent">
        <Search className="h-5 w-5 shrink-0 text-dj-muted" aria-hidden="true" />
        <span className="sr-only">{L('ଖୋଜନ୍ତୁ', 'खोजें', 'Search')}</span>
        <input
          ref={inputRef}
          type="search"
          data-testid="seva-search-input"
          value={query}
          onChange={(e) => onQuery(e.target.value)}
          placeholder={L('ସେବା ବା ପର୍ବ ଖୋଜନ୍ତୁ', 'सेवा या पर्व खोजें', 'Search a service or festival')}
          className="min-w-0 flex-1 bg-transparent py-2 text-base text-dj-text placeholder:text-dj-muted outline-none"
        />
        {active && (
          <button
            type="button"
            data-testid="seva-search-clear"
            onClick={() => onQuery('')}
            aria-label={L('ଲିଭାନ୍ତୁ', 'मिटाएँ', 'Clear')}
            className="-mr-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-dj-muted cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        )}
      </label>
      {aside}
      </div>
      {active && <SevaSearchResults tools={tools} festivals={festivals} scanning={scanning} onTool={onTool} onFestival={onFestival} />}
    </div>
  );
};
