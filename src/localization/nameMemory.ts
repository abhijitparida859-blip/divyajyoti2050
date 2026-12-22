/** Spellings of names the user picked, kept on this phone only. */
export const NAME_SPELLINGS_KEY = 'divyajyoti_name_spellings_v1';
const MAX_KEPT = 300;

interface Picked {
  /** The English spelling as the user typed it. */
  en: string;
  hi?: string;
  or?: string;
}

let cache: Map<string, Picked> | null = null;
let cachedRaw: string | null = null;

function store(): Storage | null {
  try {
    return typeof window !== 'undefined' && window.localStorage ? window.localStorage : null;
  } catch {
    return null;
  }
}

function load(): Map<string, Picked> {
  let raw: string | null = null;
  try {
    raw = store()?.getItem(NAME_SPELLINGS_KEY) ?? null;
  } catch {
    /* storage blocked */
  }
  if (cache && raw === cachedRaw) return cache;
  const map = new Map<string, Picked>();
  try {
    const list = JSON.parse(raw || '[]');
    if (Array.isArray(list)) {
      for (const p of list.slice(-MAX_KEPT)) {
        if (!p || typeof p.en !== 'string' || !/^[A-Za-z]{2,40}$/.test(p.en)) continue;
        map.set(p.en.toLowerCase(), {
          en: p.en,
          hi: typeof p.hi === 'string' && p.hi ? p.hi.slice(0, 40) : undefined,
          or: typeof p.or === 'string' && p.or ? p.or.slice(0, 40) : undefined,
        });
      }
    }
  } catch {
    /* broken list: start again */
  }
  cache = map;
  cachedRaw = raw;
  return map;
}

export function rememberedSpelling(word: string): { en: string; hi?: string; or?: string } | undefined {
  return load().get(word.toLowerCase());
}

/** The word the user typed for a spelling they picked: सुनीता -> Sunita. */
export function rememberedByNative(native: string): { en: string; hi?: string; or?: string } | undefined {
  let hit: Picked | undefined;
  for (const p of load().values()) if (p.hi === native || p.or === native) hit = p;
  return hit;
}

export function rememberSpelling(word: string, lang: 'en' | 'hi' | 'or', spelling: string): void {
  if (lang === 'en' || !/^[A-Za-z]{2,40}$/.test(word) || !spelling) return;
  const map = new Map(load());
  const key = word.toLowerCase();
  const next: Picked = { ...map.get(key), en: word, [lang]: spelling };
  map.delete(key);
  map.set(key, next);
  const raw = JSON.stringify([...map.values()].slice(-MAX_KEPT));
  try {
    store()?.setItem(NAME_SPELLINGS_KEY, raw);
  } catch {
    /* storage full: the name itself is still written */
  }
}

/** Odia writes the nasal before a consonant with that consonant's own nasal: ରଂଜନ -> ରଞ୍ଜନ. */
export function odiaNasals(or: string): string {
  return or
    .replace(/ଂ(?=[କଖଗଘ])/g, 'ଙ୍')
    .replace(/ଂ(?=[ଚଛଜଝ])/g, 'ଞ୍')
    .replace(/ଂ(?=[ଟଠଡଢ])/g, 'ଣ୍')
    .replace(/ଂ(?=[ତଥଦଧ])/g, 'ନ୍')
    .replace(/ଂ(?=[ପଫବଭ])/g, 'ମ୍');
}
