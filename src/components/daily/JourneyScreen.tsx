// "My vrat and japa journey" (मेरा व्रत और जप का सफ़र): the year at a glance from what the user
// really did on this phone (japa counts, meditation minutes, vrats ticked here), milestones, and the
// fast days of the past week and the coming month with an "I kept it" tick. Opened with openJourney().
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check } from 'lucide-react';
import { useI18n } from '../../localization/i18n';
import { DetailScreen } from '../ui/DetailScreen';
import { buildJourney, loadVratKept, toggleVratKept, upcomingVrats, type UpcomingVratDay, type VratKept } from '../../core/daily/sadhanaJourney';
import { DAILY_DATA_CHANGED_EVENT, addDays, dailyPlace, dateKey, fromKey, localDigits, longDate } from '../../core/daily/dailyCommon';
import { useToday } from './useToday';
import { FULL_MONTHS_I18N } from '../../core/perf/useFrameThrottle';

const DAYS = 371; // 53 full weeks

/** Fills a 53 × 7 grid, Sunday at the top, today in the last column. */
function YearMap({ days, language }: { days: ReturnType<typeof buildJourney>['days']; language: 'or' | 'hi' | 'en' }) {
  const cell = 11;
  const gap = 2;
  const top = 16; // room for month names at 11 px
  const first = fromKey(days[0].key).getDay();
  const cols = Math.ceil((days.length + first) / 7);
  const w = cols * (cell + gap);
  const h = 7 * (cell + gap) + top;
  const months: { x: number; label: string }[] = [];
  days.forEach((d, i) => {
    const dt = fromKey(d.key);
    if (dt.getDate() === 1) {
      const col = Math.floor((i + first) / 7);
      const full = FULL_MONTHS_I18N[language][dt.getMonth()];
      months.push({ x: col * (cell + gap), label: language === 'en' ? full.slice(0, 3) : full });
    }
  });
  // Opens on the latest weeks (today sits in the last column); older months are a swipe away.
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current;
    if (el) el.scrollLeft = el.scrollWidth;
  }, [w]);
  return (
    <div ref={box} className="overflow-x-auto no-scrollbar" data-no-drag-scroll="">
      <svg
        data-testid="journey-year-map"
        width={w}
        height={h}
        viewBox={`0 0 ${w} ${h}`}
        role="img"
        aria-label={language === 'or' ? 'ଗତ ୧୨ ମାସର ଦିନ' : language === 'hi' ? 'पिछले १२ महीनों के दिन' : 'Days of the last 12 months'}
      >
        {months.map((m) => (
          <text key={m.x} x={m.x} y={11} fontSize="11" fill="rgb(var(--dj-muted))">
            {m.label}
          </text>
        ))}
        {days.map((d, i) => {
          const col = Math.floor((i + first) / 7);
          const row = (i + first) % 7;
          const kinds = (d.japa > 0 ? 1 : 0) + (d.dhyanSec > 0 ? 1 : 0) + (d.vrats > 0 ? 1 : 0);
          const op = kinds === 0 ? 0 : kinds === 1 ? 0.45 : kinds === 2 ? 0.72 : 1;
          return (
            <rect
              key={d.key}
              x={col * (cell + gap)}
              y={top + row * (cell + gap)}
              width={cell}
              height={cell}
              rx="2.5"
              fill={kinds ? 'rgb(var(--dj-accent))' : 'rgb(var(--dj-line))'}
              fillOpacity={kinds ? op : 0.6}
            >
              <title>{longDate(language, d.key, true)}</title>
            </rect>
          );
        })}
      </svg>
    </div>
  );
}

export const JourneyScreen: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const { language } = useI18n();
  const L = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);
  const n = (v: number) => localDigits(language, v.toLocaleString('en-IN'));
  const today = useToday();
  const [kept, setKept] = useState<VratKept>(() => loadVratKept());
  const [rev, setRev] = useState(0);
  const journey = useMemo(() => buildJourney(today, DAYS), [today, kept, rev]);
  const [vratDays, setVratDays] = useState<UpcomingVratDay[] | null>(null);

  useEffect(() => {
    const t = window.setTimeout(() => {
      const place = dailyPlace();
      setVratDays(upcomingVrats(dateKey(addDays(fromKey(today), -7)), 38, place));
    }, 60);
    return () => window.clearTimeout(t);
  }, [today]);

  useEffect(() => {
    const onChange = () => {
      setKept(loadVratKept());
      setRev((r) => r + 1);
    };
    window.addEventListener(DAILY_DATA_CHANGED_EVENT, onChange);
    return () => window.removeEventListener(DAILY_DATA_CHANGED_EVENT, onChange);
  }, []);

  const go = (hash: string) => {
    onClose();
    window.setTimeout(() => {
      window.location.hash = hash;
    }, 0);
  };

  const past = (vratDays || []).filter((d) => d.date <= today).reverse();
  const coming = (vratDays || []).filter((d) => d.date > today);
  const t = journey.totals;
  const stats = [
    { id: 'streak', value: n(journey.streaks.current), label: L('ଦିନ ଲଗାତାର', 'दिन लगातार', 'days in a row') },
    { id: 'japa', value: n(t.japa), label: L('ଜପ', 'जप', 'chants') },
    { id: 'dhyan', value: n(t.dhyanMin), label: L('ମିନିଟ୍ ଧ୍ୟାନ', 'मिनट ध्यान', 'minutes meditated') },
    { id: 'vrat', value: n(t.vrats), label: L('ବ୍ରତ ରଖିଲେ', 'व्रत रखे', 'vrats kept') },
  ];
  const nothingYet = t.activeDays === 0;

  const VratRow = ({ d, canTick }: { d: UpcomingVratDay; canTick: boolean }) => (
    <li className="rounded-xl bg-dj-surface-2 px-3 py-2" data-testid={`journey-vrat-${d.date}`}>
      <div className="text-xs font-semibold text-dj-muted">
        {d.date === today ? L('ଆଜି', 'आज', 'Today') : longDate(language, d.date)}
      </div>
      {d.vrats.map((v) => {
        const on = (kept[d.date] || []).includes(v.id);
        return (
          <div key={v.id} className="mt-1 flex items-center gap-2">
            <span className="min-w-0 flex-1 text-sm font-semibold break-words">{v.name[language]}</span>
            {canTick && (
              <button
                type="button"
                aria-pressed={on}
                data-testid={`journey-tick-${d.date}-${v.id}`}
                onClick={() => setKept(toggleVratKept(d.date, v.id, today))}
                className={`inline-flex min-h-[2.75rem] shrink-0 items-center gap-1 rounded-xl border px-3 text-sm font-semibold cursor-pointer active:scale-95 ${
                  on ? 'border-dj-good bg-dj-good/15 text-dj-good' : 'border-dj-line text-dj-text'
                }`}
              >
                <Check className="h-4 w-4" aria-hidden="true" />
                {on ? L('ରଖିଲି', 'रखा', 'Kept') : L('ମୁଁ ରଖିଲି', 'मैंने रखा', 'I kept it')}
              </button>
            )}
          </div>
        );
      })}
    </li>
  );

  return (
    <DetailScreen language={language} title={L('ମୋ ବ୍ରତ ଓ ଜପ ଯାତ୍ରା', 'मेरा व्रत और जप का सफ़र', 'My vrat and japa journey')} onClose={onClose} testId="journey-screen">
      <section className="grid grid-cols-2 gap-2" data-testid="journey-stats">
        {stats.map((s) => (
          <div key={s.id} className="rounded-2xl border border-dj-line bg-dj-surface p-3" data-testid={`journey-stat-${s.id}`}>
            <div className="text-2xl font-bold text-dj-accent">{s.value}</div>
            <div className="text-sm text-dj-muted">{s.label}</div>
          </div>
        ))}
      </section>

      {nothingYet && (
        <p className="rounded-2xl border border-dj-line bg-dj-surface p-3 text-sm" data-testid="journey-empty">
          {L(
            'ଏଠାରେ କେବଳ ଆପଣ ଏହି ଫୋନରେ ଯାହା କରିଛନ୍ତି ତାହା ଯୋଗ ହୁଏ: ଜପ ମାଳାର ଗଣନା, ଧ୍ୟାନର ସମୟ ଓ ତଳେ ଟିକ୍ କରିଥିବା ବ୍ରତ।',
            'यहाँ सिर्फ़ वही जुड़ता है जो आपने इस फ़ोन पर किया: जप माला की गिनती, ध्यान का समय और नीचे टिक किए व्रत।',
            'Only what you did on this phone adds up here: Japa Mala counts, meditation time and the vrats you tick below.'
          )}
        </p>
      )}

      <section className="rounded-2xl border border-dj-line bg-dj-surface p-3">
        <h3 className="mb-2 text-base font-bold">{L('ଗତ ୧୨ ମାସ', 'पिछले १२ महीने', 'The last 12 months')}</h3>
        <YearMap days={journey.days} language={language} />
        <p className="mt-2 text-xs text-dj-muted">
          {L('ଯେତେ ଗାଢ଼, ସେଦିନ ସେତେ ଅଧିକ: ଜପ, ଧ୍ୟାନ, ବ୍ରତ।', 'जितना गहरा, उस दिन उतना ज़्यादा: जप, ध्यान, व्रत।', 'Darker means more that day: japa, meditation, vrat.')}{' '}
          {L(`ସବୁଠୁ ଲମ୍ବା ଧାରା: ${n(journey.streaks.any)} ଦିନ`, `सबसे लंबा क्रम: ${n(journey.streaks.any)} दिन`, `Longest run: ${n(journey.streaks.any)} days`)}
        </p>
      </section>

      <section className="rounded-2xl border border-dj-line bg-dj-surface p-3" data-testid="journey-vrats">
        <h3 className="mb-2 text-base font-bold">{L('ବ୍ରତ', 'व्रत', 'Vrats')}</h3>
        {vratDays === null && <p className="text-sm text-dj-muted">{L('ପାଞ୍ଜି ଦେଖୁଛି…', 'पंचांग देख रहे हैं…', 'Reading the Panchang…')}</p>}
        {vratDays && past.length > 0 && (
          <>
            <div className="mb-1 text-xs font-bold text-dj-muted">{L('ଆଜି ଓ ଗତ ସପ୍ତାହ', 'आज और पिछला हफ़्ता', 'Today and the past week')}</div>
            <ul className="space-y-1.5">{past.map((d) => <VratRow key={d.date} d={d} canTick />)}</ul>
          </>
        )}
        {vratDays && coming.length > 0 && (
          <>
            <div className="mb-1 mt-3 text-xs font-bold text-dj-muted">{L('ଆସନ୍ତା ୩୦ ଦିନ', 'अगले ३० दिन', 'The next 30 days')}</div>
            <ul className="space-y-1.5">{coming.map((d) => <VratRow key={d.date} d={d} canTick={false} />)}</ul>
          </>
        )}
      </section>

      <section className="rounded-2xl border border-dj-line bg-dj-surface p-3" data-testid="journey-milestones">
        <h3 className="mb-2 text-base font-bold">{L('ପଡ଼ାଅ', 'पड़ाव', 'Milestones')}</h3>
        <ul className="space-y-2">
          {journey.milestones.map((m) => (
            <li key={m.id} data-testid={`journey-milestone-${m.id}`} data-reached={m.reached ? '1' : '0'}>
              <div className="flex items-center gap-2 text-sm">
                <span
                  className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${m.reached ? 'bg-dj-good text-white' : 'border border-dj-line'}`}
                  aria-hidden="true"
                >
                  {m.reached && <Check className="h-4 w-4" />}
                </span>
                <span className={`flex-1 ${m.reached ? 'font-bold' : ''}`}>{m.name[language]}</span>
                {!m.reached && <span className="text-xs text-dj-muted">{n(m.done)} / {n(m.goal)}</span>}
              </div>
              {!m.reached && (
                <div className="ml-8 mt-1 h-1.5 overflow-hidden rounded-full bg-dj-surface-2">
                  <div className="h-full rounded-full bg-dj-accent" style={{ width: `${Math.round((m.done / m.goal) * 100)}%` }} />
                </div>
              )}
            </li>
          ))}
        </ul>
      </section>

      <div className="grid grid-cols-2 gap-2">
        <button type="button" data-testid="journey-open-mala" onClick={() => go('mala')} className="min-h-[3rem] rounded-2xl border border-dj-line bg-dj-surface px-3 text-sm font-bold cursor-pointer active:scale-[0.98]">
          {L('ଜପ ମାଳା ଖୋଲନ୍ତୁ', 'जप माला खोलें', 'Open Japa Mala')}
        </button>
        <button type="button" data-testid="journey-open-dhyan" onClick={() => go('meditation')} className="min-h-[3rem] rounded-2xl border border-dj-line bg-dj-surface px-3 text-sm font-bold cursor-pointer active:scale-[0.98]">
          {L('ଧ୍ୟାନ ଖୋଲନ୍ତୁ', 'ध्यान खोलें', 'Open meditation')}
        </button>
      </div>
    </DetailScreen>
  );
};
