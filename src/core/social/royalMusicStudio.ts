// ============================================================================
//  DIVYAJYOTI STUDIO MUSIC — background music for Status Studio and Milan
//  • "DivyaJyoti Originals": eight raga tunes composed for this app and played
//    by the in-app synthesiser (core/audio/originalMusic*.ts) — the app's own
//    music, so no outside rights holder exists.
//  • 25 recorded tracks, bundled as public/audio/studio/<id>.mp3 (~16 s cuts,
//    work offline). Each one was traced in Dec 2026 to a source that releases
//    it under CC0 1.0 (anyone may use it, no credit needed):
//      – FreePD.com (closed in 2025). Its music was CC0 1.0 — checked through
//        the FreePD mirror at https://a.ocv.me/pub/stuff/music/freepd/ (its
//        README quotes FreePD's licence; every title below is in it) and
//        Wikipedia's Kevin MacLeod article. `artist` = the file's Artist
//        field in that mirror, left out where the field is empty.
//      – Free Music Archive: each track page (`pageUrl`) shows
//        "CC0 1.0 Universal".
//    The files came from the SoundSafari/CC0-1.0-Music collection on GitHub
//    (folders freepd.com / freemusicarchive.org) and were matched by title.
//  • Taken out in Dec 2026 because the licence could not be proved:
//    REMOVED_UNVERIFIED_TRACK_IDS (two Pixabay tracks — the Pixabay Content
//    License is not CC0 —, a "Happy Birthday" MIDI rendering from Chosic, a
//    "Canon in D" recording whose source page could not be found, and an
//    ukulele cut whose title matched no source).
//  • Promise users no more than CC0 gives: anyone may use these tracks, but
//    nobody can guarantee a video platform will never flag one by mistake.
//  • Before it is heard or put into a video, a recorded song is brought to the
//    loudness of the others and its cut end is smoothed (core/audio/levelTrack.ts).
//  • Users can also attach their own song from the phone (played as it is).
// ============================================================================
import { ORIGINAL_TRACK_DEFS, type OriginalTrackDef } from '../audio/originalMusicScore';
import { encodeWav, getOriginalTrackUrl, getRenderedTuneUrl, getSilentWavDataUrl } from '../audio/originalMusicSynth';
import { levelTrack } from '../audio/levelTrack';

export type MusicCategoryId = 'all' | 'original' | 'romantic' | 'wedding' | 'birthday' | 'bhakti' | 'peace';

/** Where a recorded track comes from (traced Dec 2026, see the header). */
export interface MusicCredit {
  /** The title exactly as the source publishes it. */
  title: string;
  /** The artist as the source lists it; left out where the source names nobody. */
  artist?: string;
  source: 'FreePD' | 'Free Music Archive';
  /** The track's own page, where one still exists (FreePD.com closed in 2025). */
  pageUrl?: string;
}

export interface RoyalMusicTrack {
  id: string;
  category: Exclude<MusicCategoryId, 'all'>;
  audioPath: string;
  name: { or: string; hi: string; en: string };
  /** Recorded tracks: "Artist • Source". The app's own tunes: what the tune suits. */
  moodTag: { or: string; hi: string; en: string };
  /** Set for every recorded track; the app's own tunes have none. */
  credit?: MusicCredit;
}

export const MUSIC_CATEGORIES: readonly {
  id: MusicCategoryId;
  emoji: string;
  label: { or: string; hi: string; en: string };
}[] = [
  { id: 'all', emoji: '🎶', label: { or: 'ସମସ୍ତ ସଙ୍ଗୀତ', hi: 'सभी संगीत', en: 'All music' } },
  { id: 'original', emoji: '✨', label: { or: 'ଦିବ୍ୟଜ୍ୟୋତି ମୌଳିକ', hi: 'दिव्यज्योति ओरिजिनल', en: 'DivyaJyoti Originals' } },
  { id: 'romantic', emoji: '💖', label: { or: 'ରୋମାଣ୍ଟିକ୍ ଓ ରିଲ୍ସ', hi: 'रोमांटिक व रील्स', en: 'Romantic Reels' } },
  { id: 'wedding', emoji: '💍', label: { or: 'ରାଜକୀୟ ଓ ବଲିଉଡ୍', hi: 'शाही व बॉलीवुड', en: 'Royal & Bollywood' } },
  { id: 'birthday', emoji: '🎂', label: { or: 'ଜନ୍ମଦିନ ଓ ପାର୍ଟି', hi: 'जन्मदिन व पार्टी', en: 'Birthday & Party' } },
  { id: 'bhakti', emoji: '🕉️', label: { or: 'ଭକ୍ତି ଓ ଧ୍ୟାନ', hi: 'भक्ति व ध्यान', en: 'Devotion & calm' } },
  { id: 'peace', emoji: '🌙', label: { or: 'ଶାନ୍ତ ଓ Lo-Fi', hi: 'शांत व Lo-Fi', en: 'Calm & Lo-Fi' } },
];

const freePd = (title: string, artist?: string): MusicCredit => ({ title, ...(artist ? { artist } : {}), source: 'FreePD' });
const fma = (title: string, artist: string, pageUrl: string): MusicCredit => ({
  title,
  artist,
  source: 'Free Music Archive',
  pageUrl,
});
const FMA = 'https://freemusicarchive.org/music/';

/** "Artist • Source" — shown next to a recorded track so the user can see where it comes from. */
export function musicCreditLine(credit: MusicCredit): string {
  return credit.artist ? `${credit.artist} • ${credit.source}` : credit.source;
}

function recorded(
  id: string,
  category: Exclude<MusicCategoryId, 'all' | 'original'>,
  name: { or: string; hi: string },
  credit: MusicCredit
): RoyalMusicTrack {
  const line = musicCreditLine(credit);
  return {
    id,
    category,
    audioPath: `./audio/studio/${id}.mp3`,
    name: { or: name.or, hi: name.hi, en: credit.title },
    moodTag: { or: line, hi: line, en: line },
    credit,
  };
}

/**
 * The 25 recorded tracks (about 16 s each), bundled under `public/audio/studio/<id>.mp3`.
 * The Odia / Hindi name is the published title written in that script; the English
 * name is the title exactly as the source publishes it.
 */
export const ROYAL_MUSIC_TRACKS: readonly RoyalMusicTrack[] = [
  // ── Romantic ──
  recorded('rom_inspiration', 'romantic', { or: 'ରୋମାଣ୍ଟିକ୍ ଇନ୍‌ସ୍ପିରେସନ୍', hi: 'रोमांटिक इंस्पिरेशन' }, freePd('Romantic Inspiration')),
  recorded(
    'rom_lofi_sweetheart',
    'romantic',
    { or: 'ସ୍ୱିଟ୍‌ହାର୍ଟ୍', hi: 'स्वीटहार्ट' },
    fma('Sweetheart', 'HoliznaCC0', `${FMA}holiznacc0/shooting-ghost-dirty-driving-death-part-2/sweetheart/`)
  ),
  recorded(
    'rom_dream_pop',
    'romantic',
    { or: 'ଡ୍ରିମ୍ ପପ୍', hi: 'ड्रीम पॉप' },
    fma('Dream Pop', 'HoliznaCC0', `${FMA}holiznacc0/only-in-the-milky-way-part-3/dream-pop/`)
  ),
  recorded('rom_hold_love', 'romantic', { or: 'ହୋଲ୍ଡ୍ ମି, ଲଭ୍ ମି', hi: 'होल्ड मी, लव मी' }, freePd('Hold Me, Love Me', 'Bryan Teoh')),
  recorded(
    'rom_sincere_love',
    'romantic',
    { or: 'ସିନ୍‌ସିଅର୍ ଲଭ୍', hi: 'सिंसियर लव' },
    fma('Sincere Love', 'Monplaisir', `${FMA}Monplaisir/Relaxing_Ukulele/Monplaisir_-_Relaxing_Ukulele_-_02_Sincere_Love/`)
  ),

  // ── Wedding ──
  recorded('wed_bollywood_groove', 'wedding', { or: 'ବଲିଉଡ୍ ଗ୍ରୁଭ୍', hi: 'बॉलीवुड ग्रूव' }, freePd('Bollywood Groove', 'Kevin MacLeod')),
  recorded('wed_breaking_bollywood', 'wedding', { or: 'ବ୍ରେକିଂ ବଲିଉଡ୍', hi: 'ब्रेकिंग बॉलीवुड' }, freePd('Breaking Bollywood', 'Kevin MacLeod')),
  recorded('wed_royal_coupling', 'wedding', { or: 'ରୟାଲ୍ କପ୍‌ଲିଂ', hi: 'रॉयल कपलिंग' }, freePd('Royal Coupling', 'Kevin MacLeod')),
  recorded('wed_waltz_naseem', 'wedding', { or: 'ଏ ୱାଲ୍ଟ୍ଜ୍ ଫର୍ ନସୀମ୍', hi: 'अ वॉल्ट्ज़ फ़ॉर नसीम' }, freePd('A Waltz For Naseem', 'dogsounds')),
  recorded('wed_nomadic_sunset', 'wedding', { or: 'ନୋମାଡିକ୍ ସନ୍‌ସେଟ୍', hi: 'नोमैडिक सनसेट' }, freePd('Nomadic Sunset', 'Alexander Nakarada')),

  // ── Birthday ──
  recorded('bday_celebration', 'birthday', { or: 'ସେଲିବ୍ରେସନ୍', hi: 'सेलिब्रेशन' }, freePd('Celebration', 'Alexander Nakarada')),
  recorded('bday_city_sunshine', 'birthday', { or: 'ସିଟି ସନ୍‌ସାଇନ୍', hi: 'सिटी सनशाइन' }, freePd('City Sunshine', 'Kevin MacLeod')),
  recorded(
    'bday_happy_clappy',
    'birthday',
    { or: 'ହ୍ୟାପି କ୍ଲାପି', hi: 'हैप्पी क्लैपी' },
    fma('Happy Clappy', 'John Bartmann', `${FMA}John_Bartmann/Public_Domain_Soundtrack_Music_Album_One/happy-clappy/`)
  ),
  recorded('bday_magic_fireworks', 'birthday', { or: 'ଫାୟାରୱର୍କ୍ସ', hi: 'फ़ायरवर्क्स' }, freePd('Fireworks', 'Alexander Nakarada')),

  // ── Devotion & calm ──
  recorded(
    'bhk_auspicious_flutes',
    'bhakti',
    { or: 'ଅସ୍‌ପିସିଅସ୍ ଫ୍ଲୁଟ୍ସ', hi: 'ऑस्पिशियस फ़्लूट्स' },
    fma(
      'Auspicious Flutes',
      'John Bartmann',
      `${FMA}John_Bartmann/100-ambient-atmospheric-soundtracks-straylight-drones-collection/auspicious-flutes-master/`
    )
  ),
  recorded(
    'bhk_shiva_blossom',
    'bhakti',
    { or: 'ଶିଭାଜ୍ ବ୍ଲସମ୍', hi: 'शिवाज़ ब्लॉसम' },
    fma("Shiva's blossom", 'Koi-discovery', `${FMA}koi-discovery/hypercube/shiva-s-blossom/`)
  ),
  recorded(
    'bhk_serenity_temple',
    'bhakti',
    { or: 'ସେରେନିଟି ଟେମ୍ପଲ୍', hi: 'सेरेनिटी टेम्पल' },
    fma('Serenity Temple', 'Komiku', `${FMA}Komiku/Poupis_incredible_adventures_/Komiku_-_Poupis_incredible_adventures__-_34_Serenity_Temple/`)
  ),
  recorded(
    'bhk_kalimba_relax',
    'bhakti',
    { or: 'କାଲିମ୍ବା ରିଲାକ୍ସେସନ୍ ମ୍ୟୁଜିକ୍', hi: 'कालिम्बा रिलैक्सेशन म्यूज़िक' },
    freePd('Kalimba Relaxation Music', 'Kevin MacLeod')
  ),
  recorded('bhk_meditating_beat', 'bhakti', { or: 'ମେଡିଟେଟିଂ ବିଟ୍', hi: 'मेडिटेटिंग बीट' }, freePd('Meditating Beat', 'Kevin MacLeod')),

  // ── Calm & Lo-Fi ──
  recorded(
    'pce_holizna_morning',
    'peace',
    { or: 'ମର୍ଣ୍ଣିଂ କଫି', hi: 'मॉर्निंग कॉफ़ी' },
    fma('Morning Coffee', 'HoliznaCC0', `${FMA}holiznacc0/lo-fi-and-chill/morning-coffee/`)
  ),
  recorded(
    'pce_holizna_sunny',
    'peace',
    { or: 'ସନି ଆଫ୍ଟର୍‌ନୁନ୍', hi: 'सनी आफ़्टरनून' },
    fma('Sunny Afternoon', 'HoliznaCC0', `${FMA}holiznacc0/chiptunes/sunny-afternoon/`)
  ),
  recorded(
    'pce_holizna_daydreams',
    'peace',
    { or: 'ଡେ ଡ୍ରିମ୍ସ', hi: 'डे ड्रीम्स' },
    fma('Day Dreams', 'HoliznaCC0', `${FMA}holiznacc0/power-pop/day-dreams/`)
  ),
  recorded('pce_lovely_piano', 'peace', { or: 'ଲଭ୍‌ଲି ପିଆନୋ ସଙ୍ଗ୍', hi: 'लवली पियानो सॉन्ग' }, freePd('Lovely Piano Song')),
  recorded('pce_nostalgic_piano', 'peace', { or: 'ନୋଷ୍ଟାଲଜିକ୍ ପିଆନୋ', hi: 'नॉस्टैल्जिक पियानो' }, freePd('Nostalgic Piano')),
  recorded('pce_infinite_peace', 'peace', { or: 'ଇନ୍‌ଫିନାଇଟ୍ ପିସ୍', hi: 'इनफ़िनाइट पीस' }, freePd('Infinite Peace', 'Kevin MacLeod')),
];

/** Recorded tracks taken out in Dec 2026 because their licence could not be proved (see the header). */
export const REMOVED_UNVERIFIED_TRACK_IDS = [
  'rom_guitar_mellow',
  'bhk_pan_flute',
  'bday_happy_song',
  'wed_canon_piano',
  'bday_happy_ukulele',
] as const;

/** The app's own tunes (category "original"); played by the in-app synthesiser, no file on disk. */
export const ORIGINAL_MUSIC_TRACKS: readonly RoyalMusicTrack[] = ORIGINAL_TRACK_DEFS.map((d) => ({
  id: d.id,
  category: 'original' as const,
  audioPath: `original:${d.id}`,
  name: d.name,
  moodTag: d.moodTag,
}));

/** Everything the Status Studio music picker offers: the originals first, then the recorded tracks. */
export const STUDIO_MUSIC_TRACKS: readonly RoyalMusicTrack[] = [...ORIGINAL_MUSIC_TRACKS, ...ROYAL_MUSIC_TRACKS];

export function isOriginalMusicTrackId(trackId?: string): boolean {
  return ORIGINAL_MUSIC_TRACKS.some((t) => t.id === trackId);
}

export function getRoyalMusicTrack(trackId?: string): RoyalMusicTrack {
  return STUDIO_MUSIC_TRACKS.find((t) => t.id === trackId) || ROYAL_MUSIC_TRACKS[0];
}

// ── Recorded songs, brought to one loudness ──
const levelled = new Map<string, Promise<string>>();

/** Blob URL of a recorded song at the common loudness; its plain file where that cannot be made. */
function recordedTrackUrl(track: RoyalMusicTrack): Promise<string> {
  const old = levelled.get(track.id);
  if (old) return old;
  const made = (async () => {
    const resp = await fetch(track.audioPath);
    if (!resp.ok) throw new Error('no file');
    const Offline = window.OfflineAudioContext || (window as unknown as { webkitOfflineAudioContext: typeof OfflineAudioContext }).webkitOfflineAudioContext;
    const b = await new Offline(2, 1, 44_100).decodeAudioData(await resp.arrayBuffer());
    const channels = Array.from({ length: Math.min(2, b.numberOfChannels) }, (_, i) => b.getChannelData(i));
    return URL.createObjectURL(new Blob([encodeWav(levelTrack(channels, b.sampleRate), b.sampleRate)], { type: 'audio/wav' }));
  })().catch(() => {
    levelled.delete(track.id);
    return track.audioPath;
  });
  // About 3 MB each: the last few only.
  if (levelled.size >= 6) {
    const [first, url] = [...levelled][0];
    levelled.delete(first);
    void url.then((u) => u.startsWith('blob:') && setTimeout(() => URL.revokeObjectURL(u), 120_000));
  }
  levelled.set(track.id, made);
  return made;
}

/** What a video or a preview plays for a track of the list. */
const trackUrl = (trackId?: string): Promise<string | null> =>
  isOriginalMusicTrackId(trackId) ? getOriginalTrackUrl(trackId as string) : recordedTrackUrl(getRoyalMusicTrack(trackId));

// ── Preview: one song at a time ──
let activeAudioEl: HTMLAudioElement | null = null;
let activeLiveSrc: string | null = null;
/** Bumped on every stop, so an original tune that finishes rendering late does not start. */
let previewToken = 0;
let originalPreparing = false;
const preparingListeners = new Set<(preparing: boolean) => void>();

function setOriginalPreparing(v: boolean) {
  if (originalPreparing === v) return;
  originalPreparing = v;
  preparingListeners.forEach((cb) => cb(v));
}

/** Tells the UI while an original tune is being made on the phone (about a second, first time only). */
export function subscribeOriginalMusicPreparing(cb: (preparing: boolean) => void): () => void {
  preparingListeners.add(cb);
  cb(originalPreparing);
  return () => {
    preparingListeners.delete(cb);
  };
}

/** Starts making an original tune in the background so it is ready when the user taps Listen. */
export function prepareOriginalMusicTrack(trackId: string): void {
  if (isOriginalMusicTrackId(trackId)) void getOriginalTrackUrl(trackId);
}

export function stopLiveMusicPreview(): void {
  previewToken += 1;
  setOriginalPreparing(false);
  if (activeAudioEl) {
    try {
      activeAudioEl.pause();
      activeAudioEl.currentTime = 0;
      activeAudioEl.src = '';
    } catch {
      /* ignore */
    }
    activeAudioEl = null;
  }
  activeLiveSrc = null;
}

export function startLiveMusicPreview(
  trackId: string,
  customAudioUrl?: string,
  startOffsetSec = 0
): boolean {
  try {
    if (!customAudioUrl) {
      return startRenderedPreview(`track:${getRoyalMusicTrack(trackId).id}`, () => trackUrl(trackId), startOffsetSec);
    }
    const src = customAudioUrl;
    if (activeLiveSrc === src && activeAudioEl && !activeAudioEl.paused) {
      return true;
    }
    stopLiveMusicPreview();
    if (typeof Audio === 'undefined') return false;

    const audio = new Audio(src);
    audio.loop = true;
    audio.volume = 0.85;
    audio.preload = 'auto';
    if (startOffsetSec > 0) {
      audio.addEventListener(
        'loadedmetadata',
        () => {
          try {
            if (Number.isFinite(audio.duration) && startOffsetSec < audio.duration - 1) {
              audio.currentTime = startOffsetSec;
            }
          } catch {
            /* ignore */
          }
        },
        { once: true }
      );
    }
    activeAudioEl = audio;
    activeLiveSrc = src;

    const p = audio.play();
    if (p && typeof p.catch === 'function') {
      p.catch(() => {
        /* autoplay policy blocked without gesture — harmless */
      });
    }
    return true;
  } catch {
    return false;
  }
}

/** Plays any app-made sargam tune (e.g. a ringtone tune) the same way as the originals. */
export function startSynthTunePreview(def: OriginalTrackDef, startOffsetSec = 0): boolean {
  try {
    return startRenderedPreview(`tune:${def.id}`, () => getRenderedTuneUrl(def), startOffsetSec);
  } catch {
    return false;
  }
}

/**
 * A tune is made (or a song levelled) on the phone first, about a second. The audio element is
 * created and unlocked with a silent clip inside the user's tap, so Android WebView (which needs a
 * gesture for sound) still plays it when ready.
 */
function startRenderedPreview(key: string, getUrl: () => Promise<string | null>, startOffsetSec: number): boolean {
  if (activeLiveSrc === key && activeAudioEl && (!activeAudioEl.paused || activeAudioEl.dataset.djPending === '1')) {
    return true;
  }
  stopLiveMusicPreview();
  if (typeof Audio === 'undefined') return false;
  const token = previewToken;
  const audio = new Audio(getSilentWavDataUrl());
  audio.dataset.djPending = '1';
  audio.volume = 0.85;
  const unlock = audio.play();
  if (unlock && typeof unlock.catch === 'function') unlock.catch(() => {});
  activeAudioEl = audio;
  activeLiveSrc = key;
  setOriginalPreparing(true);
  void getUrl().then((url) => {
    if (token !== previewToken || activeAudioEl !== audio) return;
    setOriginalPreparing(false);
    if (!url) {
      stopLiveMusicPreview();
      return;
    }
    try {
      delete audio.dataset.djPending;
      audio.loop = true;
      audio.src = url;
      if (startOffsetSec > 0) {
        audio.addEventListener(
          'loadedmetadata',
          () => {
            try {
              if (Number.isFinite(audio.duration) && startOffsetSec < audio.duration - 1) audio.currentTime = startOffsetSec;
            } catch {
              /* ignore */
            }
          },
          { once: true }
        );
      }
      const p = audio.play();
      if (p && typeof p.catch === 'function') p.catch(() => {});
    } catch {
      /* ignore */
    }
  });
  return true;
}

/**
 * Decodes the recorded MP3 (or user's uploaded phone audio!) via WebAudio decodeAudioData
 * with smooth fade-in/fade-out and optional start offset (e.g. chorus hook) into MediaStreamAudioDestinationNode.
 */
/**
 * The same music as createRichMusicExportTrack (same tune, loop, fade in / out), rendered at once
 * into a buffer for the MP4 encoder (core/share/mp4Encode.ts). Null when it cannot be made.
 */
export async function renderRichMusicBuffer(
  trackId: string | undefined,
  durationSec: number,
  customAudioUrl?: string,
  startOffsetSec = 0
): Promise<AudioBuffer | null> {
  try {
    const Offline =
      typeof window !== 'undefined'
        ? (window.OfflineAudioContext || (window as unknown as { webkitOfflineAudioContext?: typeof OfflineAudioContext }).webkitOfflineAudioContext)
        : undefined;
    if (!Offline || typeof fetch === 'undefined' || !(durationSec > 0)) return null;
    const srcUrl =
      customAudioUrl || (await trackUrl(trackId));
    if (!srcUrl) return null;
    const resp = await fetch(srcUrl);
    if (!resp.ok) return null;
    const arrBuf = await resp.arrayBuffer();
    const sampleRate = 48_000;
    const ctx = new Offline(2, Math.ceil(durationSec * sampleRate), sampleRate);
    const decoded = await ctx.decodeAudioData(arrBuf);
    const srcNode = ctx.createBufferSource();
    srcNode.buffer = decoded;
    srcNode.loop = true;
    const safeOffset =
      startOffsetSec > 0 && decoded.duration > 2 ? Math.min(startOffsetSec, Math.max(0, decoded.duration - 2)) : 0;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, 0);
    gain.gain.linearRampToValueAtTime(0.88, 0.35);
    gain.gain.setValueAtTime(0.88, Math.max(0.4, durationSec - 0.65));
    gain.gain.linearRampToValueAtTime(0.001, durationSec);
    srcNode.connect(gain);
    gain.connect(ctx.destination);
    srcNode.start(0, safeOffset);
    return await ctx.startRendering();
  } catch {
    return null;
  }
}

export async function createRichMusicExportTrack(
  trackId: string | undefined,
  durationSec: number,
  customAudioUrl?: string,
  startOffsetSec = 0
): Promise<{ track: MediaStreamTrack | null; stop: () => void }> {
  try {
    const AudioCtx =
      typeof window !== 'undefined'
        ? (window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext)
        : undefined;
    if (!AudioCtx || typeof fetch === 'undefined') return { track: null, stop: () => {} };

    const srcUrl =
      customAudioUrl || (await trackUrl(trackId));
    if (!srcUrl) return { track: null, stop: () => {} };
    const resp = await fetch(srcUrl);
    if (!resp.ok) return { track: null, stop: () => {} };
    const arrBuf = await resp.arrayBuffer();

    const ctx = new AudioCtx();
    if (ctx.state === 'suspended') {
      await ctx.resume().catch(() => {});
    }
    const decoded = await ctx.decodeAudioData(arrBuf);
    const dest = ctx.createMediaStreamDestination();

    const srcNode = ctx.createBufferSource();
    srcNode.buffer = decoded;
    srcNode.loop = true;

    const safeOffset =
      startOffsetSec > 0 && decoded.duration > 2
        ? Math.min(startOffsetSec, Math.max(0, decoded.duration - 2))
        : 0;

    const gain = ctx.createGain();
    const now = ctx.currentTime;
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.88, now + 0.35);
    gain.gain.setValueAtTime(0.88, Math.max(now + 0.4, now + durationSec - 0.65));
    gain.gain.linearRampToValueAtTime(0.001, now + durationSec);

    srcNode.connect(gain);
    gain.connect(dest);
    srcNode.start(now, safeOffset);
    srcNode.stop(now + durationSec + 0.05);

    const audioTrack = dest.stream.getAudioTracks()[0] || null;
    return {
      track: audioTrack,
      stop: () => {
        try { srcNode.stop(); } catch { /* ignore */ }
        try { void ctx.close(); } catch { /* ignore */ }
      },
    };
  } catch {
    return { track: null, stop: () => {} };
  }
}
