// Which mantras can be heard in Jap Mala, and the music that goes under them.
// The voice is made by a computer (the free Sanskrit voice "Vagdhenu", see Sources) and was checked word by
// word before it came in; a clip holds the mantra exactly once. The music is played by the app's own
// instruments (scripts/mantra-music). How they are laid together: core/audio/mantraPlayer.ts.

type Tri = { or: string; hi: string; en: string };

export type MantraMusicId = 'bhor' | 'mandir' | 'veena';
export type MantraMusicChoice = 'auto' | 'none' | MantraMusicId;

/** Where a strip lies in the music file: from which second, how many seconds (its echo included). */
export type StripMap = Record<string, readonly [number, number]>;

export interface MantraMusic {
  id: MantraMusicId;
  name: Tri;
  what: Tri;
  url: string;
  /** Seconds of one beat. */
  beat: number;
  /** A japa takes a multiple of so many beats, so that the drums stay in step. */
  grid: number;
  /** Beats of the ending until its last note. */
  outroBeats: number;
  strips: StripMap;
}

/** Beats of every strip but the short answers and the ending. */
export const PHRASE_BEATS = 8;

// prettier-ignore
export const MANTRA_MUSIC: readonly MantraMusic[] = [
  {
    id: 'bhor', beat: 0.96, grid: 2, outroBeats: 11, url: '/audio/mantra/music-bhor.mp3',
    name: { or: 'ଭୋର', hi: 'भोर', en: 'Dawn' },
    what: { or: 'ବଂଶୀ ଓ ସନ୍ତୁର', hi: 'बाँसुरी और संतूर', en: 'Flute and santoor' },
    strips: { intro: [0, 10.28], base1: [10.4, 10.28], base2: [20.8, 10.28], fig1: [31.2, 10.28], fig2: [41.6, 10.28], fig3: [52, 10.28], ans1: [62.4, 3.144], ans2: [65.664, 3.2016], ans3: [68.9856, 3.048], rest: [72.1536, 10.28], outro: [82.5536, 14.56] },
  },
  {
    id: 'mandir', beat: 1, grid: 2, outroBeats: 11, url: '/audio/mantra/music-mandir.mp3',
    name: { or: 'ମନ୍ଦିର', hi: 'मंदिर', en: 'Temple' },
    what: { or: 'ଘଣ୍ଟା ଓ ଧୀର ଢୋଲ', hi: 'घंटा और धीमा ढोल', en: 'Great bell and a slow drum' },
    strips: { intro: [0, 10.6], base1: [10.72, 10.6], base2: [21.44, 10.6], beat1: [32.16, 10.6], beat2: [42.88, 10.6], fig1: [53.6, 10.6], fig2: [64.32, 10.6], ans1: [75.04, 3.3], ans2: [78.46, 3.5], ans3: [82.08, 3.3], rest: [85.5, 10.6], outro: [96.22, 15] },
  },
  {
    id: 'veena', beat: 0.72, grid: 4, outroBeats: 13, url: '/audio/mantra/music-veena.mp3',
    name: { or: 'ବୀଣା', hi: 'वीणा', en: 'Veena' },
    what: { or: 'ବୀଣା ଓ ହାଲୁକା ତାଳ', hi: 'वीणा और हल्की ताल', en: 'Veena and a light rhythm' },
    strips: { intro: [0, 8.36], base1: [8.48, 8.36], base2: [16.96, 8.36], beat1: [25.44, 8.36], beat2: [33.92, 8.36], fig1: [42.4, 8.36], fig2: [50.88, 8.36], fig3: [59.36, 8.36], ans1: [67.84, 2.628], ans2: [70.588, 3.096], ans3: [73.804, 3.096], rest: [77.02, 8.36], outro: [85.5, 13.36] },
  },
];

export const mantraMusic = (id: MantraMusicId): MantraMusic => MANTRA_MUSIC.find((m) => m.id === id)!;

export interface MantraVoice {
  id: string;
  mantraId: string;
  /** Where a mantra of the library has more than one: its name on the button. */
  name?: Tri;
  url: string;
  /** What is recited, word for word. */
  text: string;
  /** Second at which the last word ends: the japa is counted there. */
  spoken: number;
  /** The music that suits it, until the user picks another. */
  music: MantraMusicId;
}

// prettier-ignore
export const MANTRA_VOICES: readonly MantraVoice[] = [
  { id: 'gayatri', mantraId: 'suktam-gayatri', url: '/audio/mantra/gayatri.mp3', spoken: 11.22, music: 'bhor', text: 'ॐ भूर्भुवः स्वः तत्सवितुर्वरेण्यं\nभर्गो देवस्य धीमहि धियो यो नः प्रचोदयात्॥' },
  { id: 'mrityunjaya', mantraId: 'suktam-mrityunjaya', url: '/audio/mantra/mahamrityunjaya.mp3', spoken: 14.79, music: 'mandir', text: 'ॐ त्र्यम्बकं यजामहे सुगन्धिं पुष्टिवर्धनम्।\nउर्वारुकमिव बन्धनान् मृत्योर्मुक्षीय मामृतात्॥' },
  { id: 'shivaya', mantraId: 'deity-shivaya', url: '/audio/mantra/namah-shivaya.mp3', spoken: 2.05, music: 'mandir', text: 'ॐ नमः शिवाय' },
  { id: 'ganapati', mantraId: 'deity-ganapati', name: { or: 'ଓଁ ଗଂ ଗଣପତୟେ', hi: 'ॐ गं गणपतये', en: 'Om Gam Ganapataye' }, url: '/audio/mantra/ganapati.mp3', spoken: 3.82, music: 'veena', text: 'ॐ गं गणपतये नमः' },
  { id: 'vakratunda', mantraId: 'deity-ganapati', name: { or: 'ବକ୍ରତୁଣ୍ଡ ମହାକାୟ', hi: 'वक्रतुण्ड महाकाय', en: 'Vakratunda Mahakaya' }, url: '/audio/mantra/vakratunda.mp3', spoken: 11.08, music: 'veena', text: 'वक्रतुण्ड महाकाय सूर्यकोटि समप्रभ।\nनिर्विघ्नं कुरु मे देव सर्वकार्येषु सर्वदा॥' },
  { id: 'harekrishna', mantraId: 'deity-harekrishna', url: '/audio/mantra/hare-krishna.mp3', spoken: 10.92, music: 'bhor', text: 'हरे कृष्ण हरे कृष्ण कृष्ण कृष्ण हरे हरे\nहरे राम हरे राम राम राम हरे हरे॥' },
  { id: 'vasudevaya', mantraId: 'deity-vasudevaya', url: '/audio/mantra/vasudevaya.mp3', spoken: 4.64, music: 'bhor', text: 'ॐ नमो भगवते वासुदेवाय॥' },
  { id: 'hanuman', mantraId: 'deity-hanuman', url: '/audio/mantra/hanuman.mp3', spoken: 3.51, music: 'mandir', text: 'ॐ हं हनुमते नमः' },
  { id: 'saraswati', mantraId: 'deity-saraswati', url: '/audio/mantra/saraswati.mp3', spoken: 4.02, music: 'veena', text: 'ॐ ऐं सरस्वत्यै नमः' },
  { id: 'jagannath', mantraId: 'deity-jagannath', url: '/audio/mantra/jagannath.mp3', spoken: 7.36, music: 'mandir', text: 'जय जगन्नाथ॥\nजगन्नाथः स्वामी नयनपथगामी भवतु मे॥' },
];

export const voicesOf = (mantraId: string): MantraVoice[] => MANTRA_VOICES.filter((v) => v.mantraId === mantraId);
/** The one to be heard: the user's pick, else the first (the root mantra). */
export const mantraVoiceOf = (mantraId: string, picked?: string): MantraVoice | undefined => {
  const all = voicesOf(mantraId);
  return all.find((v) => v.id === picked) ?? all[0];
};

/** The quiet after a mantra before it begins again, at least. */
const BREATH = 0.9;

/** Beats from one japa to the next: the mantra, a breath, and up to the next step of the rhythm. */
export function cycleBeats(spoken: number, m: Pick<MantraMusic, 'beat' | 'grid'>): number {
  return Math.ceil((spoken + BREATH) / m.beat / m.grid - 1e-9) * m.grid;
}
/** Seconds from one japa to the next, with or without music. */
export const cycleSeconds = (spoken: number, m: MantraMusic | null): number => (m ? cycleBeats(spoken, m) * m.beat : spoken + BREATH + 0.3);

// ---------------------------------------------------------------- the user's choice
export const MANTRA_MUSIC_KEY = 'divyajyoti_mala_music_prefs_v1';
export interface MantraMusicPrefs {
  music: MantraMusicChoice;
  /** 0.3 (very soft) to 1.4; 1 = as it was tuned: well under the voice. */
  volume: number;
}
export const DEFAULT_MANTRA_MUSIC: MantraMusicPrefs = { music: 'auto', volume: 1 };

export function loadMantraMusic(): MantraMusicPrefs {
  try {
    const p = JSON.parse(localStorage.getItem(MANTRA_MUSIC_KEY) || '{}') as Partial<MantraMusicPrefs>;
    const known = p.music === 'none' || MANTRA_MUSIC.some((m) => m.id === p.music);
    const v = Number(p.volume);
    return { music: known ? p.music! : 'auto', volume: v >= 0.3 && v <= 1.4 ? v : 1 };
  } catch {
    return DEFAULT_MANTRA_MUSIC;
  }
}
export function saveMantraMusic(p: MantraMusicPrefs): void {
  try {
    localStorage.setItem(MANTRA_MUSIC_KEY, JSON.stringify(p));
  } catch {
    /* kept for this visit only */
  }
}
/** The music that will be heard: the user's pick, else the one that suits the mantra. */
export const musicFor = (voice: MantraVoice, choice: MantraMusicChoice): MantraMusic | null =>
  choice === 'none' ? null : mantraMusic(choice === 'auto' ? voice.music : choice);
