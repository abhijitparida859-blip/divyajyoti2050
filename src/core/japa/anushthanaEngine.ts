import type { Mantra } from './mantra_types';
import { getMantraById } from './mantra_library';

export interface AnushthanaVow {
  id: string;
  title: string;
  mantraId: string;
  mantraName: string;
  targetDays: number;
  targetChants: number;
  completedChants: number;
  startDateKey: string;
  daysLogged: string[];
  kind: 'mandala' | 'navagraha' | 'custom';
}

export interface CustomGuruMantraRecord {
  id: string;
  name: string;
  devata: string;
  sanskrit: string;
  meaning: string;
  targetCount: number;
  createdAt: number;
}

export interface AnushthanaTemplate {
  id: string;
  days: number;
  chants: number;
  mantraId?: string;
  kind: 'mandala' | 'navagraha';
  title: { or: string; hi: string; en: string };
  subtitle: { or: string; hi: string; en: string };
}

export const ANUSHTHANA_TEMPLATES: AnushthanaTemplate[] = [
  {
    id: 'mandala_11',
    days: 11,
    chants: 1188,
    kind: 'mandala',
    title: { or: '୧୧-ଦିନ ସଂକଳ୍ପ ଅନୁଷ୍ଠାନ', hi: '११-दिन संकल्प अनुष्ठान', en: '11-Day Sankalpa Vow' },
    subtitle: { or: '୧,୧୮୮ ଜପ (ଦୈନିକ ୧ ମାଳା × ୧୧ ଦିନ)', hi: '१,१८८ जप (दैनिक १ माला × ११ दिन)', en: '1,188 Chants (1 Mala/day × 11 Days)' },
  },
  {
    id: 'mandala_21',
    days: 21,
    chants: 2268,
    kind: 'mandala',
    title: { or: '୨୧-ଦିନ ସିଦ୍ଧି ଅନୁଷ୍ଠାନ', hi: '२१-दिन सिद्धि अनुष्ठान', en: '21-Day Siddhi Anushthana' },
    subtitle: { or: '୨,୨୬୮ ଜପ (ଦୈନିକ ୧ ମାଳା × ୨୧ ଦିନ)', hi: '२,२६८ जप (दैनिक १ माला × २१ दिन)', en: '2,268 Chants (1 Mala/day × 21 Days)' },
  },
  {
    id: 'mandala_40',
    days: 40,
    chants: 4320,
    kind: 'mandala',
    title: { or: '୪୦-ଦିନ ମହାମଣ୍ଡଳ ସାଧନା', hi: '४०-दिन महामंडल साधना', en: '40-Day Maha Mandala Vow' },
    subtitle: { or: '୪,୩୨୦ ଜପ (ଦୈନିକ ୧ ମାଳା × ୪୦ ଦିନ)', hi: '४,३२० जप (दैनिक १ माला × ४० दिन)', en: '4,320 Chants (1 Mala/day × 40 Days)' },
  },
  {
    id: 'graha_shani_23k',
    days: 43,
    chants: 23000,
    mantraId: 'graha-shani',
    kind: 'navagraha',
    title: { or: 'ଶନି ଶାନ୍ତି ୨୩,୦୦୦ ଜପ', hi: 'शनि शांति २३,००० जप', en: 'Shani Shanti 23,000 Japa' },
    subtitle: { or: 'ପରମ୍ପରାରେ ସାଢ଼େସାତୀରେ କରାଯାଏ (~୫ ମାଳା/ଦିନ)', hi: 'परंपरा में साढ़ेसाती में किया जाता है (~५ माला/दिन)', en: 'By tradition, during Sade Sati (~5 malas a day)' },
  },
  {
    id: 'graha_rahu_18k',
    days: 34,
    chants: 18000,
    mantraId: 'graha-rahu',
    kind: 'navagraha',
    title: { or: 'ରାହୁ ଶାନ୍ତି ୧୮,୦୦୦ ଜପ', hi: 'राहु शांति १८,००० जप', en: 'Rahu Shanti 18,000 Japa' },
    subtitle: { or: 'ପରମ୍ପରାରେ ରାହୁ ଦଶାରେ କରାଯାଏ (~୫ ମାଳା/ଦିନ)', hi: 'परंपरा में राहु की दशा में किया जाता है (~५ माला/दिन)', en: 'By tradition, during the Dasha of Rahu (~5 malas a day)' },
  },
  {
    id: 'graha_guru_19k',
    days: 35,
    chants: 19000,
    mantraId: 'graha-guru',
    kind: 'navagraha',
    title: { or: 'ଗୁରୁ ବୃହସ୍ପତି ୧୯,୦୦୦ ଜପ', hi: 'गुरु बृहस्पति १९,००० जप', en: 'Guru Brihaspati 19,000 Japa' },
    subtitle: { or: 'ପରମ୍ପରାରେ ଗୁରୁ ଗ୍ରହଙ୍କ ପାଇଁ (~୫ ମାଳା/ଦିନ)', hi: 'परंपरा में गुरु ग्रह के लिए (~५ माला/दिन)', en: 'By tradition, for the planet Jupiter (~5 malas a day)' },
  },
  {
    id: 'graha_mangala_10k',
    days: 20,
    chants: 10000,
    mantraId: 'graha-mangala',
    kind: 'navagraha',
    title: { or: 'ମଙ୍ଗଳ ଶାନ୍ତି ୧୦,୦୦୦ ଜପ', hi: 'मंगल शांति १०,००० जप', en: 'Mangala Shanti 10,000 Japa' },
    subtitle: { or: 'ପରମ୍ପରାରେ ମଙ୍ଗଳ ଗ୍ରହଙ୍କ ପାଇଁ (~୫ ମାଳା/ଦିନ)', hi: 'परंपरा में मंगल ग्रह के लिए (~५ माला/दिन)', en: 'By tradition, for the planet Mars (~5 malas a day)' },
  },
];

type Lang = 'or' | 'hi' | 'en';

/** The template a vow was started from (its id carries it), or undefined. */
export const vowTemplate = (v: AnushthanaVow): AnushthanaTemplate | undefined =>
  ANUSHTHANA_TEMPLATES.find(t => v.id.startsWith(`vow_${t.id}_`));

/** Name of the vow's mantra in the language of now (it was kept in the language of the day it began). */
export function vowMantraName(v: AnushthanaVow, language: Lang): string {
  const m = getMantraById(v.mantraId);
  return m ? m.name[language] || m.name.en : v.mantraName;
}

export function vowTitle(v: AnushthanaVow, language: Lang): string {
  const t = vowTemplate(v);
  return t ? `${t.title[language]} — ${vowMantraName(v, language)}` : v.title;
}

export const isVowDone = (v: AnushthanaVow): boolean => v.completedChants >= v.targetChants;

/** A list kept on the phone; anything that is not a list counts as empty, so a broken value cannot stop the page. */
function readList<T>(key: string): T[] {
  try {
    if (typeof localStorage === 'undefined') return [];
    const v: unknown = JSON.parse(localStorage.getItem(key) || '[]');
    return Array.isArray(v) ? (v.filter(x => x && typeof x === 'object') as T[]) : [];
  } catch {
    return [];
  }
}

const VOWS_KEY = 'divyajyoti_anushthana_vows_v1';
const CUSTOM_MANTRAS_KEY = 'divyajyoti_custom_guru_mantras_v1';
const HISTORY_KEY = 'divyajyoti_japa_daily_history_v1';

export function formatLocalDateKey(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function loadAnushthanaVows(): AnushthanaVow[] {
  return readList<AnushthanaVow>(VOWS_KEY);
}

export function saveAnushthanaVows(vows: AnushthanaVow[]): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(VOWS_KEY, JSON.stringify(vows));
    }
  } catch {
    /* ignore */
  }
}

export function loadCustomGuruMantras(): CustomGuruMantraRecord[] {
  return readList<CustomGuruMantraRecord>(CUSTOM_MANTRAS_KEY);
}

export function saveCustomGuruMantras(list: CustomGuruMantraRecord[]): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(CUSTOM_MANTRAS_KEY, JSON.stringify(list));
    }
  } catch {
    /* ignore */
  }
}

/**
 * Puts the edited own mantra in place of the one with the same id (its id, place in the list and
 * creation time stay); an unknown id changes nothing. Added 19 Dec 2026 on the owner's yes.
 */
export function replaceCustomGuruMantra(list: CustomGuruMantraRecord[], edited: CustomGuruMantraRecord): CustomGuruMantraRecord[] {
  if (!list.some(x => x.id === edited.id)) return list;
  return list.map(x => (x.id === edited.id ? { ...edited, id: x.id, createdAt: x.createdAt } : x));
}

export function customRecordToMantra(rec: CustomGuruMantraRecord): Mantra {
  return {
    id: rec.id,
    category: 'deity',
    name: { or: rec.name, hi: rec.name, en: rec.name },
    devata: { or: rec.devata || 'ଇଷ୍ଟଦେବ / ଗୁରୁଦେବ', hi: rec.devata || 'इष्टदेव / गुरुदेव', en: rec.devata || 'Personal Ishta Devata' },
    // No seer, metre, source, rudraksha or mudra: the user did not say them, so none is shown
    bestTime: { or: 'ବ୍ରହ୍ମ ମୁହୂର୍ତ୍ତ ଓ ସନ୍ଧ୍ୟା', hi: 'ब्रह्म मुहूर्त व संध्या', en: 'Brahma Muhurta & dusk' },
    recommendedCount: rec.targetCount || 108,
    benefit: { or: rec.meaning || 'ଆତ୍ମିକ ଉନ୍ନତି ଓ ଗୁରୁ କୃପା', hi: rec.meaning || 'आत्मिक उन्नति व गुरु कृपा', en: rec.meaning || 'Spiritual growth & Guru grace' },
    text: {
      original: rec.sanskrit,
      translit: rec.sanskrit,
      meaningOr: rec.meaning || 'ଆତ୍ମିକ ସାଧନା ଓ ଭକ୍ତି।',
      meaningHi: rec.meaning || 'आत्मिक साधना एवं भक्ति।',
      meaningEn: rec.meaning || 'Personal mantra practice.',
    },
    verses: [
      {
        verseNumber: 1,
        label: { or: 'ଗୁରୁ ମନ୍ତ୍ର', hi: 'गुरु मंत्र', en: 'Personal Mantra' },
        sanskrit: rec.sanskrit,
        translit: rec.sanskrit,
        meaningOr: rec.meaning || 'ଆତ୍ମିକ ସାଧନା ଓ ଭକ୍ତି।',
        meaningHi: rec.meaning || 'आत्मिक साधना एवं भक्ति।',
        meaningEn: rec.meaning || 'Personal mantra practice.',
      },
    ],
  };
}

export function loadJapaDailyHistory(): Record<string, number> {
  try {
    if (typeof localStorage === 'undefined') return {};
    const raw = localStorage.getItem(HISTORY_KEY);
    return raw ? (JSON.parse(raw) as Record<string, number>) : {};
  } catch {
    return {};
  }
}

export function recordDailyJapaHistory(chantsDelta = 1, todayKey = formatLocalDateKey()): Record<string, number> {
  const hist = loadJapaDailyHistory();
  const next = {
    ...hist,
    [todayKey]: (hist[todayKey] || 0) + chantsDelta,
  };
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
    }
  } catch {
    /* ignore */
  }
  return next;
}

export function computeJapaStreakDays(history: Record<string, number>, refDate = new Date()): number {
  let streak = 0;
  const cursor = new Date(refDate.getFullYear(), refDate.getMonth(), refDate.getDate());
  // Allow streak to continue if today hasn't started yet but yesterday was active
  const todayK = formatLocalDateKey(cursor);
  if ((history[todayK] || 0) === 0) {
    cursor.setDate(cursor.getDate() - 1);
  }
  while (streak < 1000) {
    const k = formatLocalDateKey(cursor);
    if ((history[k] || 0) > 0) {
      streak += 1;
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
  }
  return streak;
}
