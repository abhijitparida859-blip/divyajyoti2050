// Panchak, Bhadra and Gand Mool: is it running, until when, and the next ones.
// Times come from core/panjika/doshaWindows.ts; the meanings are tradition and said to be so.
import React, { useMemo } from 'react';
import { FlowBook, type FlowItem } from '../book/FlowBook';
import type { Language } from '../../localization/i18n';
import { formatIstClock, getCivilWeekday, getIstCivilDateParts, istInstantFromMinutes } from '../../core/astronomy/istTime';
import { doshaWindows, type BhadraLoka, type DoshaKind, type DoshaWindow, type PanchakType } from '../../core/panjika/doshaWindows';
import { NAKSHATRA_NAMES } from '../../core/panjika/panjika_engine';
import { timeRange } from '../../core/ui/timeRange';
import { MONTH_NAMES, WEEKDAY_SHORT } from '../calendar/calendarShared';

type Tri = { or: string; hi: string; en: string };
const DAY_MS = 86400000;

/** The part of a stretch that matters on the day shown: "09:18 AM – 08:15 PM", "until 08:15 AM", "all day" … */
export function doshaDaySpan(language: Language, formatTime: (clock: string) => string, w: { from: number; to: number }, dayStart: number): string {
  const L = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);
  const clock = (ms: number) => formatTime(formatIstClock(new Date(ms)));
  const before = w.from <= dayStart;
  const after = w.to >= dayStart + DAY_MS;
  if (before && after) return L('ସାରା ଦିନ', 'पूरे दिन', 'all day');
  if (before) return L(`${clock(w.to)} ପର୍ଯ୍ୟନ୍ତ`, `${clock(w.to)} तक`, `until ${clock(w.to)}`);
  if (!after) return timeRange(clock(w.from), clock(w.to));
  return w.to < dayStart + 2 * DAY_MS
    ? L(`${clock(w.from)} ରୁ ପରଦିନ ${clock(w.to)} ପର୍ଯ୍ୟନ୍ତ`, `${clock(w.from)} से अगले दिन ${clock(w.to)} तक`, `from ${clock(w.from)} to ${clock(w.to)} the next day`)
    : L(`${clock(w.from)} ରୁ`, `${clock(w.from)} से`, `from ${clock(w.from)}`);
}

export const DOSHA_NAME: Record<DoshaKind, Tri> = {
  panchak: { or: 'ପଞ୍ଚକ', hi: 'पंचक', en: 'Panchak' },
  bhadra: { or: 'ଭଦ୍ରା', hi: 'भद्रा', en: 'Bhadra' },
  gandmool: { or: 'ଗଣ୍ଡମୂଳ', hi: 'गंडमूल', en: 'Gand Mool' },
};

const ABOUT: Record<DoshaKind, Tri> = {
  panchak: {
    or: 'ଚନ୍ଦ୍ର କୁମ୍ଭ ଓ ମୀନ ରାଶିରେ ଥିବା ପ୍ରାୟ ୫ ଦିନ। ପରମ୍ପରାରେ ଏହି ସମୟରେ କାଠ-ଘାସ ସଂଗ୍ରହ, ଛାତ ପକାଇବା, ଖଟ ବୁଣିବା ଓ ଦକ୍ଷିଣ ଦିଗକୁ ଯାତ୍ରା ଟାଳନ୍ତି।',
    hi: 'चंद्र के कुंभ और मीन राशि में रहने के क़रीब ५ दिन। परंपरा में इन दिनों लकड़ी-घास इकट्ठा करना, छत डालना, खाट बुनना और दक्षिण की यात्रा टालते हैं।',
    en: 'The five days or so when the Moon is in Kumbha and Meena. By tradition people avoid gathering wood or straw, laying a roof, weaving a cot and travelling south.',
  },
  bhadra: {
    or: 'ବିଷ୍ଟି କରଣର ସମୟ, ପ୍ରାୟ ଅଧା ଦିନ। ଏଥିରେ ବିବାହ, ଗୃହ ପ୍ରବେଶ, ରାକ୍ଷୀ ଭଳି ଶୁଭ କାମ କରନ୍ତି ନାହିଁ। ଭଦ୍ରା ପୃଥିବୀରେ ଥିଲେ ଅଧିକ ମାନନ୍ତି।',
    hi: 'विष्टि करण का समय, क़रीब आधा दिन। इसमें विवाह, गृह प्रवेश, राखी जैसे शुभ काम नहीं करते। भद्रा धरती पर हो तो ज़्यादा मानते हैं।',
    en: 'The time of Vishti Karana, about half a day. Weddings, housewarming, tying Rakhi and other good beginnings are not done in it. It counts most when Bhadra is on the earth.',
  },
  gandmool: {
    or: 'ଅଶ୍ୱିନୀ, ଅଶ୍ଳେଷା, ମଘା, ଜ୍ୟେଷ୍ଠା, ମୂଳା ଓ ରେବତୀ ନକ୍ଷତ୍ର। ଏଥିରେ ଜନ୍ମ ହେଲେ ଅନେକ ପରିବାର ୨୭ ଦିନ ପରେ, ସେହି ନକ୍ଷତ୍ର ଫେରିଲେ, ଶାନ୍ତି ପୂଜା କରନ୍ତି।',
    hi: 'अश्विनी, अश्लेषा, मघा, ज्येष्ठा, मूल और रेवती नक्षत्र। इनमें जन्म होने पर कई परिवार २७ दिन बाद, वही नक्षत्र लौटने पर, शांति पूजा कराते हैं।',
    en: 'The nakshatras Ashwini, Ashlesha, Magha, Jyeshtha, Mula and Revati. When a child is born in them, many families hold a Shanti puja about 27 days later, when the same nakshatra returns.',
  },
};

const PANCHAK_TYPE: Record<PanchakType, Tri> = {
  rog: { or: 'ରୋଗ ପଞ୍ଚକ', hi: 'रोग पंचक', en: 'Rog Panchak' },
  raja: { or: 'ରାଜ ପଞ୍ଚକ (ଶୁଭ ମାନନ୍ତି)', hi: 'राज पंचक (शुभ मानते हैं)', en: 'Raja Panchak (held to be good)' },
  agni: { or: 'ଅଗ୍ନି ପଞ୍ଚକ', hi: 'अग्नि पंचक', en: 'Agni Panchak' },
  chor: { or: 'ଚୋର ପଞ୍ଚକ', hi: 'चोर पंचक', en: 'Chor Panchak' },
  mrityu: { or: 'ମୃତ୍ୟୁ ପଞ୍ଚକ', hi: 'मृत्यु पंचक', en: 'Mrityu Panchak' },
};
const LOKA: Record<BhadraLoka, Tri> = {
  swarga: { or: 'ସ୍ୱର୍ଗରେ', hi: 'स्वर्ग में', en: 'in heaven' },
  patala: { or: 'ପାତାଳରେ', hi: 'पाताल में', en: 'in the world below' },
  prithvi: { or: 'ପୃଥିବୀରେ', hi: 'धरती पर', en: 'on the earth' },
};
const KINDS: readonly DoshaKind[] = ['panchak', 'bhadra', 'gandmool'];
const SHOWN: Record<DoshaKind, number> = { panchak: 3, bhadra: 5, gandmool: 4 };

interface Props {
  language: Language;
  /** YYYY-MM-DD of the page. */
  dateIso: string;
  /** The running time when the page shows today, else undefined. */
  nowMs?: number;
  formatNumber: (n: number | string) => string;
  formatTime: (clock: string) => string;
  nakshatraName: (key: string) => string;
}

export const DoshaWindowsCard: React.FC<Props> = ({ language, dateIso, nowMs, formatNumber, formatTime, nakshatraName }) => {
  const L = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);
  const minute = nowMs === undefined ? undefined : Math.floor(nowMs / 60000) * 60000;
  const start = useMemo(() => {
    const [y, m, d] = dateIso.split('-').map(Number);
    return istInstantFromMinutes({ year: y, month: m - 1, day: d }, 0).getTime();
  }, [dateIso]);
  const at = minute ?? start;
  const lists = useMemo(() => KINDS.map((kind) => ({ kind, windows: doshaWindows(kind, at, SHOWN[kind]) })), [at]);

  const clock = (ms: number) => formatTime(formatIstClock(new Date(ms)));
  const day = (ms: number) => {
    const p = getIstCivilDateParts(new Date(ms));
    return `${formatNumber(p.day)} ${MONTH_NAMES[language][p.month]}`;
  };
  const weekday = (ms: number) => WEEKDAY_SHORT[language][getCivilWeekday(getIstCivilDateParts(new Date(ms)))];
  const when = (ms: number) => `${day(ms)} (${weekday(ms)}), ${clock(ms)}`;
  const span = (w: DoshaWindow) =>
    L(`${when(w.from)} ରୁ ${when(w.to)} ପର୍ଯ୍ୟନ୍ତ`, `${when(w.from)} से ${when(w.to)} तक`, `${when(w.from)} to ${when(w.to)}`);

  const extra = (w: DoshaWindow): string => {
    if (w.kind === 'panchak') return w.panchakType ? PANCHAK_TYPE[w.panchakType][language] : '';
    if (w.kind === 'gandmool' && w.nakshatras && w.middle) {
      const [a, b] = w.nakshatras.map((n) => nakshatraName(NAKSHATRA_NAMES[n]));
      return L(`${a}, ${when(w.middle)} ରୁ ${b}`, `${a}, फिर ${when(w.middle)} से ${b}`, `${a}, then ${b} from ${when(w.middle)}`);
    }
    if (!w.loka) return '';
    const here = `${DOSHA_NAME.bhadra[language]} ${LOKA[w.loka][language]}`;
    return w.lokaAfter && w.lokaChangeAt
      ? L(`${here}, ${clock(w.lokaChangeAt)} ରୁ ${LOKA[w.lokaAfter].or}`, `${here}, ${clock(w.lokaChangeAt)} से ${LOKA[w.lokaAfter].hi}`, `${here}, ${LOKA[w.lokaAfter].en} from ${clock(w.lokaChangeAt)}`)
      : here;
  };

  const items: FlowItem[] = lists.flatMap(({ kind, windows }) => {
    const running = windows[0].from <= at;
    // Today: what runs now, or still comes today. Another date: whatever touches that day.
    const onDay = windows.filter((w) => w.from < start + DAY_MS);
    const shown = running && minute !== undefined ? windows.slice(0, 1) : onDay;
    const rest = windows.slice(shown.length);
    const active = shown.length > 0;
    const status =
      minute !== undefined
        ? running
          ? L('ଏବେ ଚାଲିଛି', 'अभी चल रहा है', 'Running now')
          : active
            ? L('ଏବେ ନାହିଁ, ଆଜି ପରେ ଅଛି', 'अभी नहीं, आज आगे है', 'Not now, later today')
            : L('ଏବେ ନାହିଁ', 'अभी नहीं है', 'Not running now')
        : active
          ? L('ଏହି ଦିନ ଅଛି', 'इस दिन है', 'On this day')
          : L('ଏହି ଦିନ ନାହିଁ', 'इस दिन नहीं है', 'Not on this day');
    const times = (w: DoshaWindow) =>
      running && minute !== undefined
        ? L(`${when(w.to)} ପର୍ଯ୍ୟନ୍ତ`, `${when(w.to)} तक`, `until ${when(w.to)}`)
        : doshaDaySpan(language, formatTime, w, start);
    return [
      {
        key: `${kind}|now|${status}|${shown.map(times).join()}`,
        group: kind,
        node: (
          <div data-testid={`dosha-${kind}`} data-running={active}>
            <div className={`rounded-2xl bg-dj-surface-2 px-3 py-2.5 ${active ? 'border border-dj-bad' : ''}`}>
              <div className={`text-base font-semibold ${active ? 'text-dj-bad' : 'text-dj-good'}`}>
                {DOSHA_NAME[kind][language]}: {status}
              </div>
              {shown.map((w) => (
                <div key={w.from} data-testid={`dosha-${kind}-span`} className="mt-0.5 text-sm">
                  <span className="font-semibold tabular-nums">{times(w)}</span>
                  {!(running && minute !== undefined) && (w.from < start || w.to > start + DAY_MS) && (
                    <span className="block text-dj-muted">{span(w)}</span>
                  )}
                  {extra(w) && <span className="block text-dj-muted">{extra(w)}</span>}
                </div>
              ))}
            </div>
            <p className="mt-2 text-sm leading-relaxed text-dj-muted">{ABOUT[kind][language]}</p>
            <h4 className="mt-2.5 text-sm font-semibold">{L('ଆଗକୁ', 'आगे', 'Coming up')}</h4>
          </div>
        ),
      },
      ...rest.map((w) => ({
        key: `${kind}|${span(w)}`,
        group: kind,
        node: (
          <div className="border-b border-dj-line pb-1.5 text-sm">
            <span className="font-semibold">{span(w)}</span>
            {extra(w) && <span className="block text-dj-muted">{extra(w)}</span>}
          </div>
        ),
      })),
    ];
  });

  return (
    <div data-testid="panjika-dosha">
      <FlowBook testId="dosha-book" items={items} groupTitle={(g) => DOSHA_NAME[g as DoshaKind][language]} />
    </div>
  );
};
