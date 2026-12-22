// One live line under each tile of the Calendar page: what comes next, worked out for the saved place.
// Only facts the app already has: a tile without one simply shows its name.
import { useEffect, useMemo, useState } from 'react';
import type { DynamicOdiaDayInfo } from '../../core/panjika/odia_calendar_engine';
import { calculateEclipsesForYear } from '../../core/panjika/eclipse_engine';
import { loadTithiYaad } from '../../core/family/tithiYaad';
import { useI18n, type Language } from '../../localization/i18n';
import { compactLabel, festName, MONTH_NAMES, pickTri, type CalendarPlace, type MonthData } from './calendarShared';

type N = (v: number | string) => string;
type Facts = Partial<Record<string, string>>;
type Ahead = { year?: string; muhurta?: string };

const DAY_MS = 86400000;
const gapDays = (from: Date, to: Date) =>
  Math.round((Date.UTC(to.getFullYear(), to.getMonth(), to.getDate()) - Date.UTC(from.getFullYear(), from.getMonth(), from.getDate())) / DAY_MS);

/** "today", "tomorrow", "in 5 days". */
export function inDays(n: number, language: Language, num: N): string {
  if (n === 0) return pickTri(language, 'ଆଜି', 'आज', 'today');
  if (n === 1) return pickTri(language, 'ଆସନ୍ତାକାଲି', 'कल', 'tomorrow');
  return pickTri(language, `ଆଉ ${num(n)} ଦିନ`, `${num(n)} दिन बाद`, `in ${n} days`);
}

/** The next festival and the next ceremony day from today on, in the months already worked out. */
export function nextFromMonths(months: Array<MonthData | undefined>, today: Date, language: Language, num: N): Ahead {
  const out: Ahead = {};
  for (const m of months) {
    if (!m) break; // a gap would name a later one as "next"
    if (!out.year) {
      const d = m.days.find((x) => x.festivals.length > 0 && gapDays(today, x.date) >= 0);
      if (d) out.year = `${compactLabel(festName(d.festivals[0], language))} · ${inDays(gapDays(today, d.date), language, num)}`;
    }
    if (!out.muhurta) {
      const w = [...m.muhurtas].filter((x) => gapDays(today, x.date) >= 0).sort((a, b) => a.date.getTime() - b.date.getTime())[0];
      if (w) out.muhurta = `${pickTri(language, w.typeOr, w.typeHi, w.typeEn)} · ${num(w.date.getDate())} ${MONTH_NAMES[language][w.date.getMonth()]}`;
    }
  }
  return out;
}

/** The next eclipse seen from the place in this year and the two after it. */
export function nextEclipseHere(place: CalendarPlace, today: Date): { date: Date; type: 'solar' | 'lunar' } | null {
  for (let y = today.getFullYear(); y <= today.getFullYear() + 2; y++) {
    const hit = calculateEclipsesForYear(y, place.lat, place.lon, place.editionId === 'amanta_west_south')
      .filter((e) => e.visibleInOdisha)
      .map((e) => ({ date: new Date(`${e.dateStr}T00:00:00`), type: e.type }))
      .filter((e) => gapDays(today, e.date) >= 0)
      .sort((a, b) => a.date.getTime() - b.date.getTime())[0];
    if (hit) return hit;
  }
  return null;
}

export function useTileFacts({ place, isOdisha, today, now, next, picked }: {
  place: CalendarPlace;
  isOdisha: boolean;
  today: Date;
  now: MonthData | undefined;
  next: MonthData | undefined;
  picked: DynamicOdiaDayInfo;
}): Facts {
  const { language, formatNumber } = useI18n();
  const L = (or: string, hi: string, en: string) => pickTri(language, or, hi, en);
  // Worked out after the page is on screen: it needs the Sun and Moon of a whole year.
  const [eclipse, setEclipse] = useState<ReturnType<typeof nextEclipseHere>>(null);
  useEffect(() => {
    setEclipse(null);
    const t = window.setTimeout(() => setEclipse(nextEclipseHere(place, today)), 1200);
    return () => window.clearTimeout(t);
  }, [place, today]);
  const [family, setFamily] = useState(0);
  useEffect(() => {
    const read = () => setFamily(loadTithiYaad().length);
    read();
    window.addEventListener('focus', read);
    return () => window.removeEventListener('focus', read);
  }, [picked]);
  const ahead = useMemo(() => nextFromMonths([now, next], today, language, formatNumber), [now, next, today, language, formatNumber]);

  return {
    ...ahead,
    eclipse: eclipse
      ? `${eclipse.type === 'solar' ? L('ସୂର୍ଯ୍ୟ', 'सूर्य', 'Solar') : L('ଚନ୍ଦ୍ର', 'चंद्र', 'Lunar')} · ${formatNumber(eclipse.date.getDate())} ${MONTH_NAMES[language][eclipse.date.getMonth()]} ${formatNumber(eclipse.date.getFullYear())}`
      : undefined,
    family: family > 0 ? L(`${formatNumber(family)}ଟି ନାମ`, `${formatNumber(family)} नाम`, `${family} ${family === 1 ? 'name' : 'names'}`) : L('ଜନ୍ମଦିନ, ଶ୍ରାଦ୍ଧ', 'जन्मदिन, श्राद्ध', 'Birthday, Shraddha'),
    puja: L('ସଙ୍କଳ୍ପ, ସାମଗ୍ରୀ, ସ୍ତୋତ୍ର', 'संकल्प, सामग्री, स्तोत्र', 'Sankalpa, items, stotras'),
    srimandir: isOdisha ? L('ନୀତି, ଭୋଗ, ବେଶ', 'नीति, भोग, वेश', 'Niti, Bhoga, Besha') : undefined,
    ghata: L('ଆପଣଙ୍କ ରାଶି ପାଇଁ', 'आपकी राशि के लिए', 'For your Rashi'),
    greeting: L('ଫଟୋ ଓ ଭିଡ଼ିଓ', 'फ़ोटो व वीडियो', 'Photo & video'),
    print: L('ଘର ବା ଦୋକାନ ନାମରେ', 'घर या दुकान के नाम से', 'With your or your shop’s name'),
  };
}
