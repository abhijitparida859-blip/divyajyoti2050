// ============================================================================
//  SEARCH IN THE APP — the search box at the top of the Services menu.
//  • Tools: every Services tile plus a few places that have no tile (Ghata Chakra, the year's
//    festivals, ceremony days, settings), found by their name in or / hi / en and by everyday
//    spellings people type (kundli, rahu kaal, panchak…).
//  • Festivals: names of the coming 12 months at the saved place, from the calendar engine,
//    worked out a few days at a time only once the user starts to type.
// ============================================================================
import { SEVA_GROUPS, SUPPORT_ITEM, type SevaItem } from '../../components/layout/SevaMenu';
import { supportReady } from '../support/support';
import { calculateOdiaCalendarDay } from '../panjika/odia_calendar_engine';
import { addCivilDays, civilDate, type CivilDateParts } from '../astronomy/istTime';
import type { DailyPlace, Lang } from '../daily/dailyCommon';

type Tri = { or: string; hi: string; en: string };

/** A search result that opens a tool: a Services tile, or one of the extra places below. */
export interface SearchTool extends Omit<SevaItem, 'action'> {
  id: string;
  action?: SevaItem['action'] | 'settings';
  /** Other words that find it (Latin, Hindi or Odia), space separated. */
  keys: string;
}

/** Everyday words per Services tile (the tile's own names in three languages are always used). */
const TILE_KEYS: Record<string, string> = {
  muhurat: 'muhurt muhurta mahurat shubh time good time abhijit rahu kaal rahukal rahu kalam yamaganda gulika राहु काल शुभ समय ରାହୁ କାଳ',
  choghadiya: 'chogadiya chaughadiya choghadia amrit labh shubh',
  hora: 'hora planetary hour graha hora',
  lagna: 'lagan lagna ascendant',
  compass: 'compass direction disha north कम्पास दिशा',
  disha: 'dishashool dishashul disha shool travel yatra yogini direction यात्रा',
  dosha: 'panchak bhadra gand mool gandmool पंचक भद्रा गंडमूल',
  book: 'panchang book panjika pdf pustak',
  festivals: 'festival festivals parv parva tyohar vrat vrata upvas fast ekadashi purnima amavasya pradosh sankashti त्योहार व्रत',
  calendar: 'calendar calender month tithi date कैलेंडर',
  print: 'print calendar wall calendar shop calendar pdf chhap',
  todo: 'planner todo to do task alarm reminder kaam काम अलार्म',
  status: 'greeting greetings status photo video whatsapp poster good morning suprabhat',
  vivah: 'wedding card invitation shaadi shadi vivah nimantran card video',
  family: 'family tithi birthday anniversary shraddha shradh barsi janmdin जन्मदिन श्राद्ध',
  rashi: 'rashifal horoscope rashi zodiac rasi राशि',
  kundali: 'कुंडली kundli kundali janam kundli birth chart horoscope jataka janmapatri janampatri dasha',
  milan: 'ବିବାହ ମିଳନ ଯୋଟକ कुंडली मिलान milan matching kundli milan gun milan guna marriage match shaadi',
  palm: 'palm hasta rekha hastrekha palmistry hand',
  mala: 'japa jap mala mantra counter 108 naam jap',
  meditation: 'meditation dhyan dhyana breath pranayam calm',
  puja: 'puja pooja vidhi samagri guide',
  journey: 'journey streak record vrat record',
  sky: 'planets graha gochar transit moon 3d sky navagraha',
};

/** Places with no tile of their own. */
const EXTRA_TOOLS: SearchTool[] = [
  {
    id: 'ghata',
    icon: 'rashi',
    tab: 'panjika',
    target: 'ghata',
    label: { or: 'ଘାତ ଚକ୍ର', hi: 'घात चक्र', en: 'Ghata Chakra' },
    keys: 'ghat ghata chakra ghaat',
  },
  {
    id: 'year',
    icon: 'festivals',
    tab: 'calendar',
    calendarScreen: 'year',
    label: { or: 'ବର୍ଷର ସବୁ ପର୍ବ', hi: 'साल भर के पर्व', en: 'Festivals of the year' },
    keys: 'year list all festivals holiday holidays chhutti chutti saal',
  },
  {
    id: 'ceremony',
    icon: 'muhurat',
    tab: 'calendar',
    calendarScreen: 'muhurta',
    label: { or: 'ବିବାହ, ଗୃହପ୍ରବେଶ ଓ ଅନ୍ୟ ଶୁଭ ଦିନ', hi: 'विवाह, गृह प्रवेश व अन्य शुभ दिन', en: 'Wedding, housewarming & other good days' },
    keys: 'wedding date shaadi date vivah muhurat griha pravesh grih pravesh housewarming mundan chudakarana first haircut namkaran naming karnavedh ear piercing upanayan janeu bhoomi puja vehicle car bike gaadi property land plot house registry registration flat jameen zameen makaan business shop मुंडन कर्णवेध नामकरण जनेऊ उपनयन भूमि पूजन वाहन गाड़ी ज़मीन जमीन मकान रजिस्ट्री ମୁଣ୍ଡନ କର୍ଣ୍ଣବେଧ ନାମକରଣ ବ୍ରତଘର ଭୂମି ପୂଜା ଗାଡ଼ି ଜମି ଘର କିଣା',
  },
  {
    id: 'settings',
    icon: 'rules',
    tab: 'panjika',
    action: 'settings',
    label: { or: 'ସେଟିଂସ', hi: 'सेटिंग्स', en: 'Settings' },
    keys: 'setting settings theme colour color text size font language bhasha backup drive notification sound bell feedback rate privacy',
  },
];

/** Found only once the owner's UPI ID is set. */
export const SUPPORT_TOOL: SearchTool = {
  ...SUPPORT_ITEM,
  id: 'support',
  keys: 'donate donation daan dan sahyog sahayog support tip gift contribute help developer upi दान सहयोग मदद ଦାନ ସହଯୋଗ ସାହାଯ୍ୟ',
};

let allTools: SearchTool[] | null = null;
/** Every tool that search can find (built on first use). */
export function searchableTools(): SearchTool[] {
  if (!allTools) {
    allTools = [
      ...SEVA_GROUPS.flatMap((g) => g.items.map((it) => ({ ...it, id: it.icon, keys: TILE_KEYS[it.icon] ?? '' }) as SearchTool)),
      ...EXTRA_TOOLS,
      ...(supportReady() ? [SUPPORT_TOOL] : []),
    ];
  }
  return allTools;
}

/**
 * Lower case, no accents, spaces or signs, so "Rahu-Kaal", "rahu kaal" and "rahukaal" meet. In Hindi and
 * Odia the dot below (सफ़र / सफर) and the two ways to write a nasal (कुण्डली / कुंडली, पाँच / पांच) count as the same.
 */
export function normalizeQuery(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f\u093c\u0b3c\u200c\u200d]/g, '')
    .replace(/[ङञणनम]\u094d(?=[क-ह])|\u0901/g, '\u0902')
    .replace(/[ଙଞଣନମ]\u0b4d(?=[କ-ହ])|\u0b01/g, '\u0b02')
    .replace(/[\s\-_.,'’"()/·:;!?]+/g, '');
}

const textsOf = (label: Tri, keys = '') => [label.or, label.hi, label.en, ...keys.split(/\s+/)].map(normalizeQuery).filter(Boolean);

/** Tools matching the query, best first: a name that starts with it, then one that holds it. */
export function searchTools(query: string, max = 8): SearchTool[] {
  const q = normalizeQuery(query);
  if (!q) return [];
  const words = query.split(/\s+/).map(normalizeQuery).filter(Boolean);
  const scored: { tool: SearchTool; score: number }[] = [];
  for (const tool of searchableTools()) {
    const names = textsOf(tool.label);
    const keys = textsOf({ or: '', hi: '', en: '' }, tool.keys);
    // Keys can be several words: "rahu kaal" is matched as one run too.
    const runs = tool.keys.split(/\s+/).map((_, i, a) => normalizeQuery(a.slice(i, i + 3).join('')));
    let score = 0;
    if (names.some((n) => n.startsWith(q))) score = 3;
    else if (names.some((n) => n.includes(q))) score = 2;
    else if (keys.some((k) => k.startsWith(q)) || runs.some((r) => r.startsWith(q))) score = 1;
    else if (words.length > 1 && words.every((w) => keys.some((k) => k.startsWith(w)) || names.some((n) => n.includes(w)))) score = 1;
    if (score) scored.push({ tool, score });
  }
  return scored.sort((a, b) => b.score - a.score).slice(0, max).map((s) => s.tool);
}

// ── Festivals of the coming year ───────────────────────────────────────────────

export interface FestivalHit {
  /** 'YYYY-MM-DD' of the day. */
  iso: string;
  parts: CivilDateParts;
  name: Tri;
}

export const FESTIVAL_SEARCH_DAYS = 366;

const pad = (n: number) => String(n).padStart(2, '0');

/** Festival names of one day at the place (Ekadashi included, which the engine keeps apart). */
export function festivalsOfDay(place: DailyPlace, parts: CivilDateParts): FestivalHit[] {
  const day = calculateOdiaCalendarDay(civilDate(parts.year, parts.month, parts.day), place.lat, place.lon, place.editionId, place.stateEn);
  const iso = `${parts.year}-${pad(parts.month + 1)}-${pad(parts.day)}`;
  const out: FestivalHit[] = day.festivals.map((f) => ({ iso, parts, name: { or: f.nameOr, hi: f.nameHi || f.nameEn, en: f.nameEn } }));
  if (day.isEkadashi && day.ekadashiName && !out.some((h) => h.name.en === day.ekadashiName?.en)) {
    out.push({ iso, parts, name: day.ekadashiName });
  }
  return out;
}

/** Builds the festival list a few days per call, so typing never freezes a small phone. */
export class FestivalIndex {
  readonly hits: FestivalHit[] = [];
  private next = 0;
  constructor(private readonly place: DailyPlace, private readonly start: CivilDateParts, private readonly days = FESTIVAL_SEARCH_DAYS) {}
  get done(): boolean {
    return this.next >= this.days;
  }
  /** Share of the days worked out, 0 to 1. */
  get progress(): number {
    return Math.min(1, this.next / this.days);
  }
  step(count = 6): void {
    const end = Math.min(this.days, this.next + count);
    for (; this.next < end; this.next += 1) this.hits.push(...festivalsOfDay(this.place, addCivilDays(this.start, this.next)));
  }
  /** Matching festivals, the nearest date first, one row per name and date. */
  search(query: string, max = 8): FestivalHit[] {
    const q = normalizeQuery(query);
    if (q.length < 2) return [];
    const seen = new Set<string>();
    const out: FestivalHit[] = [];
    for (const h of this.hits) {
      if (!textsOf(h.name).some((n) => n.includes(q))) continue;
      const key = `${h.iso}|${h.name.en}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(h);
      if (out.length >= max) break;
    }
    return out;
  }
}

export type { Lang };
