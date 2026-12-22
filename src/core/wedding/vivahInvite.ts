// ============================================================================
//  WEDDING INVITATION (शुभ विवाह निमंत्रण): what the family types in the 4-step maker
//  (Who · When and where · Design · Send) and the words the card and the video print.
//  Nothing here is made up for the user: names, dates, times and places start blank,
//  a ceremony only gets a date that follows from the wedding date the user picked, and
//  a time only when the user types one (the Pheras take the Lagna time they set).
//  The draft stays on the phone (localStorage), never on a server.
// ============================================================================
import { fitsInQr } from '../qr/offlineQrGenerator';
import type { Language } from '../../localization/i18n';

export type VivahOccasion = 'vivah' | 'sagai' | 'save_date' | 'reception';
export type VivahLookId = 'jharokha' | 'rajwadi' | 'pastel' | 'alpana' | 'mandir' | 'pattachitra' | 'mahal' | 'phool' | 'photo';
/** Colours of a look: its own, and two more (vivahLooks.ts). */
export type VivahTone = 0 | 1 | 2;
/** Letters of the couple's names. */
export type VivahNameStyle = 'serif' | 'royal' | 'soft';
/** What moves over the moving card and the video. */
export type VivahEffect = 'petals' | 'dust' | 'fireworks' | 'none';
export type VivahPage = 'cover' | 'programme' | 'venue' | 'family';
export type RitualId = 'tilak' | 'haldi' | 'mehendi' | 'sangeet' | 'baraat' | 'phere' | 'vidai' | 'reception';
export type VideoLength = 15 | 30 | 60;
/**
 * How the video is built: 'classic' is the original scene order (doors, flower wipes); every other
 * id is an advance format with its own structure and motion (vivahVideoFormats.ts).
 */
export const VIDEO_FORMAT_IDS = [
  'classic',
  'cinema',
  'calendar',
  'farman',
  'kolam',
  'alpana',
  'phulkari',
  'haveli',
  'pattachitra',
  'paithani',
  'bandhani',
  'saat_phere',
  'storybook',
  'minimal',
  'bloom',
  'peacock',
  'diya_night',
  'polaroid',
  'reel',
  'baraat_map',
  'akhbar',
] as const;
export type VivahVideoFormat = (typeof VIDEO_FORMAT_IDS)[number];
export const VIDEO_LENGTHS: readonly VideoLength[] = [15, 30, 60];

export interface VivahRitual {
  id: RitualId;
  on: boolean;
  /** yyyy-mm-dd, or '' */
  date: string;
  /** HH:MM (24 h), or '' when the family has not given one */
  time: string;
  place: string;
}

export interface VivahInvite {
  v: 1;
  occasion: VivahOccasion;
  /** Language the card is written in (the app language at first). */
  lang: Language;
  look: VivahLookId;
  tone: VivahTone;
  nameStyle: VivahNameStyle;
  effect: VivahEffect;
  groom: string;
  bride: string;
  groomParents: string;
  brideParents: string;
  /** One person a line, e.g. "दादाजी: श्री हरि शर्मा". */
  groomFamily: string;
  brideFamily: string;
  /** yyyy-mm-dd */
  date: string;
  /** Lagna (wedding moment), HH:MM 24 h, or '' */
  lagna: string;
  venue: string;
  address: string;
  mapQr: boolean;
  phone: string;
  rituals: VivahRitual[];
  /** Guests, one card each ("शर्मा परिवार"). */
  guests: string[];
  /** Guests whose card was handed to an app from here. */
  sent: string[];
  music: string;
  videoSec: VideoLength;
  /** The video's format ('classic' or an advance one). */
  videoFormat: VivahVideoFormat;
  /** Which of the advance format's three colour sets. */
  videoTone: VivahTone;
}

export const VIVAH_INVITE_KEY = 'divyajyoti_vivah_invite_v1';
export const VIVAH_PHOTO_KEY = 'divyajyoti_vivah_photo_v1';
export const MAX_GUESTS = 200;
export const MAX_FAMILY_LINES = 12;
export const VIVAH_PAGES: readonly VivahPage[] = ['cover', 'programme', 'venue', 'family'];
export const DEFAULT_VIVAH_MUSIC = 'dj_orig_mangal_shehnai';

type Tri = { or: string; hi: string; en: string };
export const pick = (t: Tri, lang: Language): string => t[lang] || t.en;

/** Order in which the ceremonies are listed and printed, with the day they fall on (from the wedding day). */
export const RITUALS: readonly { id: RitualId; dayOffset: number; label: Tri; tone: string }[] = [
  { id: 'tilak', dayOffset: -2, label: { or: 'ତିଳକ', hi: 'तिलक', en: 'Tilak' }, tone: '#c2410c' },
  { id: 'haldi', dayOffset: -1, label: { or: 'ହଳଦୀ', hi: 'हल्दी', en: 'Haldi' }, tone: '#d99a00' },
  { id: 'mehendi', dayOffset: -1, label: { or: 'ମେହେନ୍ଦି', hi: 'मेहंदी', en: 'Mehendi' }, tone: '#3f8f3a' },
  { id: 'sangeet', dayOffset: -1, label: { or: 'ସଙ୍ଗୀତ', hi: 'संगीत', en: 'Sangeet' }, tone: '#b03a8a' },
  { id: 'baraat', dayOffset: 0, label: { or: 'ବରଯାତ୍ରୀ', hi: 'बारात', en: 'Baraat' }, tone: '#c9572a' },
  { id: 'phere', dayOffset: 0, label: { or: 'ବିବାହ ଓ ହାତଗଣ୍ଠି', hi: 'फेरे', en: 'Pheras' }, tone: '#9a1426' },
  { id: 'vidai', dayOffset: 1, label: { or: 'ବିଦାୟ', hi: 'विदाई', en: 'Vidai' }, tone: '#5a4a8a' },
  { id: 'reception', dayOffset: 2, label: { or: 'ପ୍ରୀତିଭୋଜ', hi: 'प्रीतिभोज', en: 'Reception' }, tone: '#1f6f8b' },
];

export const OCCASIONS: readonly { id: VivahOccasion; label: Tri; title: Tri }[] = [
  { id: 'vivah', label: { or: 'ବିବାହ', hi: 'विवाह', en: 'Wedding' }, title: { or: 'ଶୁଭ ବିବାହ', hi: 'शुभ विवाह', en: 'Wedding Invitation' } },
  { id: 'sagai', label: { or: 'ନିର୍ବନ୍ଧ', hi: 'सगाई', en: 'Engagement' }, title: { or: 'ଶୁଭ ନିର୍ବନ୍ଧ', hi: 'शुभ सगाई', en: 'Engagement' } },
  { id: 'save_date', label: { or: 'ତାରିଖ ମନେରଖନ୍ତୁ', hi: 'तारीख़ याद रखें', en: 'Save the date' }, title: { or: 'ତାରିଖ ମନେରଖନ୍ତୁ', hi: 'तारीख़ याद रखें', en: 'Save the Date' } },
  { id: 'reception', label: { or: 'ପ୍ରୀତିଭୋଜ', hi: 'प्रीतिभोज', en: 'Reception' }, title: { or: 'ଶୁଭ ପ୍ରୀତିଭୋଜ', hi: 'शुभ प्रीतिभोज', en: 'Reception' } },
];

const pad = (n: number) => String(n).padStart(2, '0');
export const isoOf = (d: Date): string => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export function addDays(iso: string, days: number): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return '';
  return isoOf(new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]) + days));
}
export const isIsoDate = (s: string): boolean => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(new Date(`${s}T00:00:00`).getTime());
export const isClock = (s: string): boolean => /^([01]\d|2[0-3]):[0-5]\d$/.test(s);

export function emptyRituals(): VivahRitual[] {
  const on: RitualId[] = ['haldi', 'baraat', 'phere'];
  return RITUALS.map((r) => ({ id: r.id, on: on.includes(r.id), date: '', time: '', place: '' }));
}

export function emptyInvite(lang: Language): VivahInvite {
  return {
    v: 1,
    occasion: 'vivah',
    lang,
    look: 'jharokha',
    tone: 0,
    nameStyle: 'serif',
    effect: 'petals',
    groom: '',
    bride: '',
    groomParents: '',
    brideParents: '',
    groomFamily: '',
    brideFamily: '',
    date: '',
    lagna: '',
    venue: '',
    address: '',
    mapQr: true,
    phone: '',
    rituals: emptyRituals(),
    guests: [],
    sent: [],
    music: DEFAULT_VIVAH_MUSIC,
    videoSec: 30,
    videoFormat: 'classic',
    videoTone: 0,
  };
}

const LOOK_IDS: VivahLookId[] = ['jharokha', 'rajwadi', 'pastel', 'alpana', 'mandir', 'pattachitra', 'mahal', 'phool', 'photo'];
const NAME_STYLES: VivahNameStyle[] = ['serif', 'royal', 'soft'];
const EFFECTS: VivahEffect[] = ['petals', 'dust', 'fireworks', 'none'];
const str = (v: unknown, max: number): string => (typeof v === 'string' ? v.slice(0, max) : '');

/** Reads a stored draft; anything broken or missing falls back to blank. */
export function cleanInvite(raw: unknown, lang: Language): VivahInvite {
  const base = emptyInvite(lang);
  if (!raw || typeof raw !== 'object') return base;
  const o = raw as Record<string, unknown>;
  const occasion = OCCASIONS.some((x) => x.id === o.occasion) ? (o.occasion as VivahOccasion) : base.occasion;
  const look = LOOK_IDS.includes(o.look as VivahLookId) ? (o.look as VivahLookId) : base.look;
  const cardLang = o.lang === 'or' || o.lang === 'hi' || o.lang === 'en' ? o.lang : lang;
  const ritualsIn = Array.isArray(o.rituals) ? (o.rituals as Record<string, unknown>[]) : [];
  const rituals = base.rituals.map((r) => {
    const hit = ritualsIn.find((x) => x && x.id === r.id);
    if (!hit) return r;
    const date = str(hit.date, 10);
    const time = str(hit.time, 5);
    return { id: r.id, on: hit.on === true, date: isIsoDate(date) ? date : '', time: isClock(time) ? time : '', place: str(hit.place, 80) };
  });
  const date = str(o.date, 10);
  const lagna = str(o.lagna, 5);
  const names = (v: unknown) => (Array.isArray(v) ? v.map((g) => str(g, 60).trim()).filter(Boolean).slice(0, MAX_GUESTS) : []);
  const guests = names(o.guests);
  return {
    v: 1,
    occasion,
    lang: cardLang,
    look,
    tone: o.tone === 1 || o.tone === 2 ? o.tone : 0,
    nameStyle: NAME_STYLES.includes(o.nameStyle as VivahNameStyle) ? (o.nameStyle as VivahNameStyle) : base.nameStyle,
    effect: EFFECTS.includes(o.effect as VivahEffect) ? (o.effect as VivahEffect) : base.effect,
    groom: str(o.groom, 60),
    bride: str(o.bride, 60),
    groomParents: str(o.groomParents, 120),
    brideParents: str(o.brideParents, 120),
    groomFamily: str(o.groomFamily, 900),
    brideFamily: str(o.brideFamily, 900),
    date: isIsoDate(date) ? date : '',
    lagna: isClock(lagna) ? lagna : '',
    venue: str(o.venue, 80),
    address: str(o.address, 160),
    mapQr: o.mapQr !== false,
    phone: str(o.phone, 20),
    rituals,
    guests,
    sent: names(o.sent).filter((g) => guests.includes(g)),
    music: str(o.music, 60) || DEFAULT_VIVAH_MUSIC,
    videoSec: VIDEO_LENGTHS.includes(o.videoSec as VideoLength) ? (o.videoSec as VideoLength) : base.videoSec,
    videoFormat: (VIDEO_FORMAT_IDS as readonly string[]).includes(o.videoFormat as string) ? (o.videoFormat as VivahVideoFormat) : base.videoFormat,
    videoTone: o.videoTone === 1 || o.videoTone === 2 ? o.videoTone : 0,
  };
}

function storage(): Storage | null {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}

export function loadInvite(lang: Language): VivahInvite {
  const s = storage();
  if (!s) return emptyInvite(lang);
  try {
    return cleanInvite(JSON.parse(s.getItem(VIVAH_INVITE_KEY) || 'null'), lang);
  } catch {
    return emptyInvite(lang);
  }
}

export function saveInvite(inv: VivahInvite): void {
  try {
    storage()?.setItem(VIVAH_INVITE_KEY, JSON.stringify(inv));
  } catch {
    /* phone storage full: the draft lives on in memory */
  }
}

export function loadPhoto(): string {
  try {
    const v = storage()?.getItem(VIVAH_PHOTO_KEY) || '';
    return v.startsWith('data:image/') ? v : '';
  } catch {
    return '';
  }
}

export function savePhoto(dataUrl: string): void {
  try {
    const s = storage();
    if (!s) return;
    if (dataUrl) s.setItem(VIVAH_PHOTO_KEY, dataUrl);
    else s.removeItem(VIVAH_PHOTO_KEY);
  } catch {
    /* too big to keep: it still shows until the screen closes */
  }
}

/** Where the maker was opened from, and what that place already knows. */
export interface VivahStart {
  /** Wedding, engagement, save the date or reception. */
  occasion?: VivahOccasion;
  groom?: string;
  bride?: string;
  /** yyyy-mm-dd */
  date?: string;
  /** HH:MM */
  lagna?: string;
}

/** Fills only what the place that opened the maker knows; the family's own words stay. */
export function applyStart(inv: VivahInvite, start: VivahStart | null): VivahInvite {
  if (!start) return inv;
  const next = { ...inv };
  const sameCouple = (!start.groom || start.groom === inv.groom) && (!start.bride || start.bride === inv.bride);
  if (start.occasion) next.occasion = start.occasion;
  if (start.groom) next.groom = start.groom.slice(0, 60);
  if (start.bride) next.bride = start.bride.slice(0, 60);
  if (start.date && isIsoDate(start.date) && (!inv.date || !sameCouple || start.lagna)) {
    next.date = start.date;
    next.lagna = start.lagna && isClock(start.lagna) ? start.lagna : inv.date === start.date ? inv.lagna : '';
  }
  return next;
}

/** True when the maker is opened for another couple while the card of an earlier one is still filled in. */
export function isOtherCouple(saved: VivahInvite, start: VivahStart | null): boolean {
  if (!start?.groom || !start.bride || !saved.groom || !saved.bride) return false;
  if (start.groom.slice(0, 60) === saved.groom || start.bride.slice(0, 60) === saved.bride) return false;
  return Boolean(
    saved.groomParents || saved.brideParents || saved.groomFamily || saved.brideFamily || saved.date || saved.venue || saved.address || saved.phone || saved.guests.length,
  );
}

/** A clean card for a new couple: only the chosen design, music and language stay. */
export function cardForNewCouple(saved: VivahInvite, start: VivahStart | null): VivahInvite {
  const { look, tone, nameStyle, effect, music, videoSec } = saved;
  return applyStart({ ...emptyInvite(saved.lang), look: look === 'photo' ? 'jharokha' : look, tone, nameStyle, effect, music, videoSec }, start);
}

/** A ceremony's date: the one typed, else the day that follows from the wedding date. */
export function ritualDate(inv: VivahInvite, r: VivahRitual): string {
  if (r.date) return r.date;
  const meta = RITUALS.find((m) => m.id === r.id);
  return inv.date && meta ? addDays(inv.date, meta.dayOffset) : '';
}

/** The Pheras happen at the Lagna time unless the family typed another. */
export const ritualTime = (inv: VivahInvite, r: VivahRitual): string => r.time || (r.id === 'phere' ? inv.lagna : '');

export const activeRituals = (inv: VivahInvite): VivahRitual[] => inv.rituals.filter((r) => r.on);

export const familyLines = (text: string): string[] =>
  text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(0, MAX_FAMILY_LINES);

/** What is still missing before the next step makes sense; [] when the step is complete. */
export function missingFor(inv: VivahInvite, step: 1 | 2 | 3 | 4): ('groom' | 'bride' | 'date' | 'venue')[] {
  const out: ('groom' | 'bride' | 'date' | 'venue')[] = [];
  if (step >= 1) {
    if (!inv.groom.trim()) out.push('groom');
    if (!inv.bride.trim()) out.push('bride');
  }
  if (step >= 2) {
    if (!inv.date) out.push('date');
    if (!inv.venue.trim()) out.push('venue');
  }
  return out;
}

// ── Words on the card ────────────────────────────────────────────────────────

const DEV = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];
const ODIA = ['୦', '୧', '୨', '୩', '୪', '୫', '୬', '୭', '୮', '୯'];
export function digits(v: string | number, lang: Language): string {
  const s = String(v);
  if (lang === 'hi') return s.replace(/\d/g, (d) => DEV[Number(d)]);
  if (lang === 'or') return s.replace(/\d/g, (d) => ODIA[Number(d)]);
  return s;
}

const MONTHS: Record<Language, string[]> = {
  hi: ['जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'],
  or: ['ଜାନୁଆରୀ', 'ଫେବୃଆରୀ', 'ମାର୍ଚ୍ଚ', 'ଏପ୍ରିଲ', 'ମେ', 'ଜୁନ', 'ଜୁଲାଇ', 'ଅଗଷ୍ଟ', 'ସେପ୍ଟେମ୍ବର', 'ଅକ୍ଟୋବର', 'ନଭେମ୍ବର', 'ଡିସେମ୍ବର'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
};
const WEEKDAYS: Record<Language, string[]> = {
  hi: ['रविवार', 'सोमवार', 'मंगलवार', 'बुधवार', 'गुरुवार', 'शुक्रवार', 'शनिवार'],
  or: ['ରବିବାର', 'ସୋମବାର', 'ମଙ୍ଗଳବାର', 'ବୁଧବାର', 'ଗୁରୁବାର', 'ଶୁକ୍ରବାର', 'ଶନିବାର'],
  en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
};

export interface DateWords {
  day: string;
  month: string;
  year: string;
  weekday: string;
  /** "शुक्रवार, 12 फ़रवरी 2027" */
  long: string;
  /** "12 फ़रवरी" */
  short: string;
}

export function dateWords(iso: string, lang: Language): DateWords | null {
  if (!isIsoDate(iso)) return null;
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const day = digits(d, lang);
  const month = MONTHS[lang][m - 1];
  const year = digits(y, lang);
  const weekday = WEEKDAYS[lang][dt.getDay()];
  const long = lang === 'en' ? `${weekday}, ${d} ${month} ${y}` : `${weekday}, ${day} ${month} ${year}`;
  return { day, month, year, weekday, long, short: `${day} ${month}` };
}

/** "रात्रि 9:42" / "ରାତି ୯:୪୨" / "9:42 PM" */
export function clockWords(hhmm: string, lang: Language): string {
  if (!isClock(hhmm)) return '';
  const [h, m] = hhmm.split(':').map(Number);
  const h12 = h % 12 === 0 ? 12 : h % 12;
  const tail = `${h12}:${String(m).padStart(2, '0')}`;
  if (lang === 'en') return `${tail} ${h < 12 ? 'AM' : 'PM'}`;
  const part =
    h < 4 ? ['ରାତି', 'रात्रि'] : h < 12 ? ['ସକାଳ', 'सुबह'] : h < 16 ? ['ଦିନ', 'दोपहर'] : h < 19 ? ['ସନ୍ଧ୍ୟା', 'शाम'] : ['ରାତି', 'रात्रि'];
  return `${lang === 'or' ? part[0] : part[1]} ${digits(tail, lang)}`;
}

/** Words that every card shares, in the card's language. */
export const CARD_WORDS = {
  and: { or: 'ଓ', hi: 'संग', en: '&' },
  lagna: { or: 'ଶୁଭ ଲଗ୍ନ', hi: 'शुभ लग्न', en: 'Muhurat' },
  programme: { or: 'ଶୁଭ କାର୍ଯ୍ୟକ୍ରମ', hi: 'शुभ कार्यक्रम', en: 'Celebrations' },
  venue: { or: 'ବିବାହ ସ୍ଥଳ', hi: 'विवाह स्थल', en: 'Venue' },
  family: { or: 'ଆଶୀର୍ବାଦ ଓ ସ୍ୱାଗତ', hi: 'आशीर्वाद व स्वागत', en: 'With Blessings' },
  groomSide: { or: 'ବର ପକ୍ଷ', hi: 'वर पक्ष', en: "Groom's family" },
  brideSide: { or: 'କନ୍ୟା ପକ୍ଷ', hi: 'वधू पक्ष', en: "Bride's family" },
  map: { or: 'ରାସ୍ତା', hi: 'रास्ता', en: 'Directions' },
  scanMap: { or: 'କ୍ୟାମେରାରେ ସ୍କାନ କରନ୍ତୁ: ରାସ୍ତା ଖୋଲିବ', hi: 'कैमरे से स्कैन करें: रास्ता खुलेगा', en: 'Scan with your camera for directions' },
  contact: { or: 'ଯୋଗାଯୋଗ', hi: 'संपर्क', en: 'Contact' },
  blessing: {
    or: 'ଆପଣଙ୍କ ଉପସ୍ଥିତି ହିଁ ଆମ ପାଇଁ ସବୁଠୁ ବଡ଼ ଆଶୀର୍ବାଦ।',
    hi: 'आपकी उपस्थिति ही हमारा सबसे बड़ा आशीर्वाद होगी।',
    en: 'Your presence will be our greatest blessing.',
  },
  invocation: { or: '॥ ଶ୍ରୀ ଗଣେଶାୟ ନମଃ ॥', hi: '॥ श्री गणेशाय नमः ॥', en: '|| Shri Ganeshaya Namah ||' },
  allInvited: { or: 'ଆପଣ ସପରିବାର ସାଦର ନିମନ୍ତ୍ରିତ', hi: 'आप सपरिवार सादर आमंत्रित हैं', en: 'You and your family are warmly invited' },
} as const;

/** The line that names the guest ("शर्मा परिवार को सादर आमंत्रण"); without a guest, the general line. */
export function guestLine(guest: string, lang: Language): string {
  const g = guest.trim();
  if (!g) return pick(CARD_WORDS.allInvited, lang);
  if (lang === 'or') return `${g}ଙ୍କୁ ସାଦର ନିମନ୍ତ୍ରଣ`;
  if (lang === 'hi') return `${g} को सादर आमंत्रण`;
  return `Dear ${g}, please join us`;
}

/** "प्रिय शर्मा परिवार," for the family page and the last video scene. */
export function dearLine(guest: string, lang: Language): string {
  const g = guest.trim();
  if (!g) return '';
  return lang === 'or' ? `ପ୍ରିୟ ${g},` : lang === 'hi' ? `प्रिय ${g},` : `Dear ${g},`;
}

export function occasionTitle(inv: VivahInvite): string {
  return pick((OCCASIONS.find((o) => o.id === inv.occasion) || OCCASIONS[0]).title, inv.lang);
}

export function ritualLabel(id: RitualId, lang: Language): string {
  return pick((RITUALS.find((r) => r.id === id) || RITUALS[0]).label, lang);
}

/**
 * Address the map QR opens (typed by the family; nothing is looked up). An address too long for one
 * QR code loses whole words from its start: the hall's name, the town and the PIN code stay.
 */
export function venueMapUrl(inv: VivahInvite): string {
  const venue = inv.venue.trim();
  const words = inv.address.trim().split(/\s+/).filter(Boolean);
  for (let from = 0; from <= words.length; from++) {
    const q = [venue, words.slice(from).join(' ')].filter(Boolean).join(', ');
    const url = q ? `https://maps.google.com/?q=${encodeURIComponent(q)}` : '';
    if (fitsInQr(url)) return url;
  }
  return '';
}

/** File name part from a name, kept to letters and digits of any script. */
export const fileSafe = (s: string): string =>
  s
    .trim()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 40) || 'card';

/**
 * The message that goes with the card: who, when, where and how to get there. Everything the family
 * typed is in it, so a guest can read it even without opening the picture.
 */
export function inviteMessage(inv: VivahInvite, guest: string): string {
  const { lang } = inv;
  const g = guest.trim();
  const dw = dateWords(inv.date, lang);
  const map = venueMapUrl(inv);
  return [
    g ? dearLine(g, lang) : '',
    `🌸 ${occasionTitle(inv)} 🌸`,
    [inv.groom.trim(), inv.bride.trim()].filter(Boolean).join(` ${pick(CARD_WORDS.and, lang)} `),
    '',
    dw ? `📅 ${dw.long}` : '',
    inv.lagna ? `🕉️ ${pick(CARD_WORDS.lagna, lang)}: ${clockWords(inv.lagna, lang)}` : '',
    inv.venue.trim() ? `📍 ${[inv.venue.trim(), inv.address.trim()].filter(Boolean).join(', ')}` : '',
    map && inv.venue.trim() ? `${pick(CARD_WORDS.map, lang)}: ${map}` : '',
    inv.phone.trim() ? `📞 ${inv.phone.trim()}` : '',
    '',
    pick(CARD_WORDS.blessing, lang),
  ]
    .filter((l, i, all) => l !== '' || (i > 0 && all[i - 1] !== ''))
    .join('\n')
    .trim();
}
