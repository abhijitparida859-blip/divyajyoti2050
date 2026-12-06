// ============================================================================
//  DIVYAJYOTI ROYAL STUDIO MUSIC ENGINE — 30 REAL CC0 1.0 RECORDED STUDIO MP3s
//  • Zero Synthetic Atari Beeps! Every built-in track is a genuine studio MP3
//    file from verified Creative Commons Zero (CC0 1.0 Public Domain) sources
//    (SoundSafari CC0-1.0 / FreePD / Open Music Archive / Pixabay CC0).
//  • Zero Copyright Claims • 100% Offline in Android APK & Web • ₹0 Cost!
//  • PLUS 1-Tap "Phone Song / Own MP3" support so users can attach any audio
//    file directly from their own phone/PC gallery!
//  • PLUS "DivyaJyoti Originals": six raga tunes composed for this app and
//    played by the in-app synthesiser (core/audio/originalMusic*.ts) — the
//    app's own music, so no outside rights holder exists to claim it.
// ============================================================================
import { ORIGINAL_TRACK_DEFS, type OriginalTrackDef } from '../audio/originalMusicScore';
import { getOriginalTrackUrl, getRenderedTuneUrl, getSilentWavDataUrl } from '../audio/originalMusicSynth';

export type MusicCategoryId = 'all' | 'original' | 'romantic' | 'wedding' | 'birthday' | 'bhakti' | 'peace';

export interface RoyalMusicTrack {
  id: string;
  category: Exclude<MusicCategoryId, 'all'>;
  audioPath: string;
  name: { or: string; hi: string; en: string };
  moodTag: { or: string; hi: string; en: string };
}

export const MUSIC_CATEGORIES: readonly {
  id: MusicCategoryId;
  emoji: string;
  label: { or: string; hi: string; en: string };
}[] = [
  { id: 'all', emoji: '🎶', label: { or: 'ସମସ୍ତ ସଙ୍ଗୀତ', hi: 'सभी संगीत', en: 'All music' } },
  { id: 'original', emoji: '✨', label: { or: 'ଦିବ୍ୟଜ୍ୟୋତି ମୌଳିକ', hi: 'दिव्यज्योति ओरिजिनल', en: 'DivyaJyoti Originals' } },
  { id: 'romantic', emoji: '💖', label: { or: 'ରୋମାଣ୍ଟିକ୍ ଓ ରିଲ୍ସ', hi: 'रोमांटिक व रील्स', en: 'Romantic Reels' } },
  { id: 'wedding', emoji: '💍', label: { or: 'ବିବାହ ଓ ବଲିଉଡ୍', hi: 'शादी व बॉलीवुड', en: 'Wedding & Royal' } },
  { id: 'birthday', emoji: '🎂', label: { or: 'ଜନ୍ମଦିନ ଓ ପାର୍ଟି', hi: 'जन्मदिन व पार्टी', en: 'Birthday & Party' } },
  { id: 'bhakti', emoji: '🕉️', label: { or: 'ଭକ୍ତି ଓ ବଂଶୀ', hi: 'भक्ति व बाँसुरी', en: 'Bhakti & Flute' } },
  { id: 'peace', emoji: '🌙', label: { or: 'ଟ୍ରେଣ୍ଡିଂ Lo-Fi ଓ ଶାନ୍ତି', hi: 'ट्रेंडिंग Lo-Fi व शांति', en: 'Lo-Fi & Peace' } },
];

/**
 * 30 Genuine Recorded Studio MP3 Tracks (100% CC0 1.0 Public Domain)
 * Bundled locally under `public/audio/studio/<id>.mp3`
 */
export const ROYAL_MUSIC_TRACKS: readonly RoyalMusicTrack[] = [
  // ── 1. ROMANTIC & MODERN REELS (6 Real Studio Tracks) ──
  {
    id: 'rom_inspiration',
    category: 'romantic',
    audioPath: './audio/studio/rom_inspiration.mp3',
    name: { or: 'ରୋମାଣ୍ଟିକ୍ ଇନ୍‌ସ୍ପିରେସନ୍ (ପିଆନୋ ଓ ଷ୍ଟ୍ରିଙ୍ଗ୍ସ)', hi: 'रोमांटिक इंस्पिरेशन (पियानो व वायोलिन)', en: 'Romantic Inspiration (Piano & Strings)' },
    moodTag: { or: 'ସିନେମାଟିକ୍ ଲଭ୍ ଷ୍ଟୁଡିଓ', hi: 'सिनेमैटिक लव थीम • असली ऑडियो', en: 'Cinematic Love Ballad • Real Studio' },
  },
  {
    id: 'rom_lofi_sweetheart',
    category: 'romantic',
    audioPath: './audio/studio/rom_lofi_sweetheart.mp3',
    name: { or: 'ସ୍ୱିଟ୍‌ହାର୍ଟ୍ Lo-Fi (ଟ୍ରେଣ୍ଡିଂ ଇନଷ୍ଟା ରିଲ୍ସ)', hi: 'स्वीटहार्ट Lo-Fi (ट्रेंडिंग रील्स लव बीट)', en: 'Sweetheart Lo-Fi (Trending Reels Vibe)' },
    moodTag: { or: 'ଆଧୁନିକ Lo-Fi ପ୍ରେମ', hi: 'मॉडर्न Lo-Fi चिल रोमांस', en: 'Modern Chillhop Love Beat' },
  },
  {
    id: 'rom_dream_pop',
    category: 'romantic',
    audioPath: './audio/studio/rom_dream_pop.mp3',
    name: { or: 'ଡ୍ରିମ୍ ପପ୍ ମେଲୋଡି (ଆଧୁନିକ ରୋମାନ୍ସ)', hi: 'ड्रीम पॉप मेलोडी (मॉडर्न एस्थेटिक)', en: 'Dream Pop Melody (Modern Aesthetic)' },
    moodTag: { or: 'ଆଧୁନିକ ରିଲ୍ସ ଭାଇବ୍', hi: 'मॉडर्न इंस्टाग्राम वाइब', en: 'Trending Aesthetic Dream Pop' },
  },
  {
    id: 'rom_guitar_mellow',
    category: 'romantic',
    audioPath: './audio/studio/rom_guitar_mellow.mp3',
    name: { or: 'ଆକାଉଷ୍ଟିକ୍ ଗିଟାର୍ ମେଲୋ ବିଟ୍', hi: 'अकॉस्टिक गिटार मेलो बीट (प्यारा सा संगीत)', en: 'Acoustic Guitar Mellow Beat' },
    moodTag: { or: 'ଅନପ୍ଲଗ୍‌ଡ୍ ଗିଟାର୍', hi: 'रोमांटिक अनप्लग्ड गिटार', en: 'Warm Unplugged Guitar Groove' },
  },
  {
    id: 'rom_hold_love',
    category: 'romantic',
    audioPath: './audio/studio/rom_hold_love.mp3',
    name: { or: 'ହୋଲ୍ଡ୍ ମି ଲଭ୍ (ଭାବପୂର୍ଣ୍ଣ ରୋମାନ୍ସ)', hi: 'होल्ड मी लव (दिल छू लेने वाला पियानो)', en: 'Hold Me, Love Me (Heartfelt Ballad)' },
    moodTag: { or: 'ବିବାହ ବାର୍ଷିକୀ ଓ ପ୍ରେମ', hi: 'एनिवर्सरी व कपल स्पेशल', en: 'Couple & Anniversary Warmth' },
  },
  {
    id: 'rom_sincere_love',
    category: 'romantic',
    audioPath: './audio/studio/rom_sincere_love.mp3',
    name: { or: 'ସିନସିଅର୍ ଲଭ୍ (ମଧୁର ସନ୍ଧ୍ୟା ଧୁନ୍)', hi: 'सिंसियर लव (कोमल संध्या पियानो)', en: 'Sincere Love (Soft Evening Melody)' },
    moodTag: { or: 'ଶାନ୍ତ ପ୍ରେମମୟ ପରିବେଶ', hi: 'सॉफ्ट रोमांटिक बैकग्राउंड', en: 'Tender Romantic Atmosphere' },
  },

  // ── 2. WEDDING, BOLLYWOOD & ROYAL PALACE (6 Real Studio Tracks) ──
  {
    id: 'wed_bollywood_groove',
    category: 'wedding',
    audioPath: './audio/studio/wed_bollywood_groove.mp3',
    name: { or: 'ବଲିଉଡ୍ ୱେଡିଂ ଗ୍ରୁଭ୍ (ଭାରତୀୟ ବିଟ୍)', hi: 'बॉलीवुड वेडिंग ग्रूव (इंडियन रिदम)', en: 'Bollywood Wedding Groove (Desi Rhythm)' },
    moodTag: { or: 'ଶୁଭ ବିବାହ ନମ୍ବର-୧', hi: 'शादी व हल्दी-मेहंदी स्पेशल', en: 'Authentic Indian Wedding Beat' },
  },
  {
    id: 'wed_breaking_bollywood',
    category: 'wedding',
    audioPath: './audio/studio/wed_breaking_bollywood.mp3',
    name: { or: 'ବ୍ରେକିଂ ବଲିଉଡ୍ ବିଟ୍ (ଉତ୍ସବ ଓ ବରଯାତ୍ରୀ)', hi: 'ब्रेकिंग बॉलीवुड बीट (धमाकेदार संगीत)', en: 'Breaking Bollywood Beat (Baraat & Sangeet)' },
    moodTag: { or: 'ଜୋଶିଲା ସଙ୍ଗୀତ ବିଟ୍', hi: 'संगीत व बारात पार्टी ग्रूव', en: 'High-Energy Bollywood Fusion' },
  },
  {
    id: 'wed_canon_piano',
    category: 'wedding',
    audioPath: './audio/studio/wed_canon_piano.mp3',
    name: { or: 'କ୍ୟାନନ୍ ଇନ୍ ଡି — ରୟାଲ୍ ୱେଡିଂ ପିଆନୋ', hi: 'रॉयल वेडिंग पियानो — कैनन इन डी', en: 'Royal Wedding Canon in D (Grand Piano)' },
    moodTag: { or: 'ବିଶ୍ୱପ୍ରସିଦ୍ଧ ବିବାହ ଧୁନ୍', hi: 'शाही शादी निमंत्रण नंबर-१', en: 'Timeless Royal Bridal Processional' },
  },
  {
    id: 'wed_royal_coupling',
    category: 'wedding',
    audioPath: './audio/studio/wed_royal_coupling.mp3',
    name: { or: 'ରୟାଲ୍ କପ୍‌ଲିଂ (ରାଜକୀୟ ଉତ୍ସବ)', hi: 'रॉयल कपलिंग (शाही राजमहल समारोह)', en: 'Royal Coupling (Palace Celebration)' },
    moodTag: { or: 'ରାଜୱାଡ଼ି ଆମନ୍ତ୍ରଣ', hi: 'उदयपुर महल रॉयल एंट्री', en: 'Regal Strings & Palace Fanfare' },
  },
  {
    id: 'wed_waltz_naseem',
    category: 'wedding',
    audioPath: './audio/studio/wed_waltz_naseem.mp3',
    name: { or: 'ନସୀମ୍ ୱାଲ୍ଟଜ୍ (ମଧୁର ବିବାହ ଷ୍ଟ୍ରିଙ୍ଗ୍ସ)', hi: 'नसीम वाल्ट्ज़ (सुंदर सगाई व रिसेप्शन)', en: 'A Waltz For Naseem (Romantic Strings)' },
    moodTag: { or: 'ରିସେପ୍ସନ୍ ଓ ନିର୍ବନ୍ଧ', hi: 'सगाई व रिसेप्शन एलिगेंस', en: 'Graceful Reception & Engagement' },
  },
  {
    id: 'wed_nomadic_sunset',
    category: 'wedding',
    audioPath: './audio/studio/wed_nomadic_sunset.mp3',
    name: { or: 'ନୋମାଡିକ୍ ସନ୍‌ସେଟ୍ (ରାଜସ୍ଥାନୀ ମହଲ ସନ୍ଧ୍ୟା)', hi: 'नोमैडिक सनसेट (राजस्थानी पैलेस शाम)', en: 'Nomadic Sunset (Rajasthani Dusk)' },
    moodTag: { or: 'ସୂର୍ଯ୍ୟାସ୍ତ ବିବାହ ଥିମ୍', hi: 'जरोखा व महल बैकग्राउंड', en: 'Evocative Heritage Sunset' },
  },

  // ── 3. BIRTHDAY, PARTY & CELEBRATIONS (6 Real Studio Tracks) ──
  {
    id: 'bday_happy_song',
    category: 'birthday',
    audioPath: './audio/studio/bday_happy_song.mp3',
    name: { or: 'ହ୍ୟାପି ବର୍ଥଡେ ଟୁ ୟୁ (ଅଫିସିଆଲ୍ ଧୁନ୍)', hi: 'हैप्पी बर्थडे टू यू (असली जन्मदिन धुन)', en: 'Happy Birthday To You (Classic Melody)' },
    moodTag: { or: 'ଜନ୍ମଦିନ ନମ୍ବର-୧', hi: 'बर्थडे विश परफेक्ट ट्यून', en: 'Everyone’s Favorite Birthday Song' },
  },
  {
    id: 'bday_celebration',
    category: 'birthday',
    audioPath: './audio/studio/bday_celebration.mp3',
    name: { or: 'ସେଲିବ୍ରେସନ୍ (ପର୍ବ ଓ ପାର୍ଟି ଧମାକା)', hi: 'सेलिब्रेशन (खुशियों भरा पार्टी म्यूज़िक)', en: 'Celebration (Upbeat Party Groove)' },
    moodTag: { or: 'ଖୁସି ଓ ଅଭିନନ୍ଦନ', hi: 'पर्व, बधाई व ग्रैंड पार्टी', en: 'Vibrant Festive Celebration' },
  },
  {
    id: 'bday_city_sunshine',
    category: 'birthday',
    audioPath: './audio/studio/bday_city_sunshine.mp3',
    name: { or: 'ସିଟି ସନ୍‌ସାଇନ୍ (ମଡର୍ଣ୍ଣ ପପ୍ ବିଟ୍)', hi: 'सिटी सनशाइन (मॉडर्न हैप्पी पॉप बीट)', en: 'City Sunshine (Modern Feel-Good Pop)' },
    moodTag: { or: 'ତାଜା ଓ ଆଧୁନିକ', hi: 'ट्रेंडी रील्स व सफलता बधाई', en: 'Bright Modern Instagram Uplift' },
  },
  {
    id: 'bday_happy_clappy',
    category: 'birthday',
    audioPath: './audio/studio/bday_happy_clappy.mp3',
    name: { or: 'ହ୍ୟାପି କ୍ଲାପି (ତାଳି ଓ ମଜାଦାର ବିଟ୍)', hi: 'हैप्पी क्लैपी (ताली व ज़बरदस्त पार्टी बीट)', en: 'Happy Clappy (Fun Party Beat)' },
    moodTag: { or: 'ଜନ୍ମଦିନ ଓ ଗୃହପ୍ରବେଶ', hi: 'जोशीला पार्टी व जन्मदिन', en: 'Energetic Clapping Party Beat' },
  },
  {
    id: 'bday_happy_ukulele',
    category: 'birthday',
    audioPath: './audio/studio/bday_happy_ukulele.mp3',
    name: { or: 'ହ୍ୟାପି ଉକୁଲେଲେ (ଶିଶୁ ଓ ନାମକରଣ)', hi: 'हैप्पी उकुलेले (क्यूट बेबी व नामकरण)', en: 'Happy Acoustic Ukulele (Cute Vibe)' },
    moodTag: { or: 'ଶିଶୁ ଜନ୍ମଦିନ ଓ ଖୁସି', hi: 'बच्चों के जन्मदिन व नामकरण', en: 'Cheerful Cute Acoustic Strum' },
  },
  {
    id: 'bday_magic_fireworks',
    category: 'birthday',
    audioPath: './audio/studio/bday_magic_fireworks.mp3',
    name: { or: 'ଫାୟାରୱର୍କ୍ସ (ଦୀପାବଳି ଓ ନବବର୍ଷ ଉତ୍ସବ)', hi: 'फायरवर्क्स (उत्सव, दिवाली व नववर्ष)', en: 'Fireworks (Festive Grand Finale)' },
    moodTag: { or: 'ମହୋତ୍ସବ ଓ ନବବର୍ଷ', hi: 'दीपावली व भव्य शुभकामना', en: 'Sparkling Festival Anthem' },
  },

  // ── 4. BHAKTI, FLUTE & SACRED SPIRITUAL (6 Real Studio Tracks) ──
  {
    id: 'bhk_auspicious_flutes',
    category: 'bhakti',
    audioPath: './audio/studio/bhk_auspicious_flutes.mp3',
    name: { or: 'ମଙ୍ଗଳମୟ ବଂଶୀ (ଅସଲି ବାଂସୁରୀ ସଙ୍ଗୀତ)', hi: 'मंगलमय बाँसुरी (दिव्य गीता व कृष्ण धुन)', en: 'Auspicious Flutes (Sacred Bansuri)' },
    moodTag: { or: 'ଦୈନିକ ଗୀତା ଶ୍ଳୋକ', hi: 'गीता श्लोक व जन्माष्टमी बेस्ट', en: 'Live Recorded Auspicious Flutes' },
  },
  {
    id: 'bhk_shiva_blossom',
    category: 'bhakti',
    audioPath: './audio/studio/bhk_shiva_blossom.mp3',
    name: { or: 'ଶିବା’ଜ୍ ବ୍ଲୋସମ୍ (ଆଧ୍ୟାତ୍ମିକ ଭକ୍ତି ନାଦ)', hi: 'शिवाज़ ब्लॉसम (गहन भक्ति व शिव ध्यान)', en: "Shiva's Blossom (Spiritual Devotion)" },
    moodTag: { or: 'ଶିବରାତ୍ରି ଓ ପବିତ୍ର ପର୍ବ', hi: 'महाशिवरात्रि व एकादशी स्पेशल', en: 'Mystical Sacred Temple Sound' },
  },
  {
    id: 'bhk_serenity_temple',
    category: 'bhakti',
    audioPath: './audio/studio/bhk_serenity_temple.mp3',
    name: { or: 'ସେରେନିଟି ଟେମ୍ପଲ୍ (ମନ୍ଦିର ଶାନ୍ତି ସଙ୍ଗୀତ)', hi: 'सेरेनिटी टेम्पल (मंदिर दर्शन व प्रभात)', en: 'Serenity Temple (Peaceful Shrine)' },
    moodTag: { or: 'ସୁପ୍ରଭାତ ପଞ୍ଚାଙ୍ଗ', hi: 'प्रातः पंचांग व शुभ आशीर्वाद', en: 'Calm Devotional Temple Glow' },
  },
  {
    id: 'bhk_kalimba_relax',
    category: 'bhakti',
    audioPath: './audio/studio/bhk_kalimba_relax.mp3',
    name: { or: 'କାଲିମ୍ବା ରିଲାକ୍ସେସନ୍ (ମଧୁର ଜଳତରଙ୍ଗ ଅନୁଭବ)', hi: 'कालिम्बा ध्यान (मधुर झंकार व सुकून)', en: 'Kalimba Sacred Chimes (Soothing)' },
    moodTag: { or: 'ପୂଜା ଓ ଶାନ୍ତି', hi: 'सकारात्मक प्रातः ऊर्जा', en: 'Crystalline Calming Chimes' },
  },
  {
    id: 'bhk_meditating_beat',
    category: 'bhakti',
    audioPath: './audio/studio/bhk_meditating_beat.mp3',
    name: { or: 'ମେଡିଟେଟିଂ ବିଟ୍ (ଆଧୁନିକ ଆଧ୍ୟାତ୍ମିକ ଗ୍ରୁଭ୍)', hi: 'मेडिटेटिंग बीट (आधुनिक गीता व ध्यान)', en: 'Meditating Beat (Modern Spiritual)' },
    moodTag: { or: 'ମଡର୍ଣ୍ଣ ଭକ୍ତି ରିଲ୍ସ', hi: 'मॉडर्न स्पिरिचुअल लो-फ़ाई', en: 'Modern Devotional Chill Beat' },
  },
  {
    id: 'bhk_pan_flute',
    category: 'bhakti',
    audioPath: './audio/studio/bhk_pan_flute.mp3',
    name: { or: 'ମଧୁର ପ୍ୟାନ୍ ଫ୍ଲୁଟ୍ (ପବିତ୍ର ବଂଶୀ ସ୍ୱର)', hi: 'मधुर पैन फ़्लूट (सुमधुर बाँसुरी संगीत)', en: 'Soft Pan Flute (Live Acoustic)' },
    moodTag: { or: 'ଆଶୀର୍ବାଦ ଓ ସକାଳ', hi: 'कोमल बाँसुरी व सुप्रभात', en: 'Expressive Acoustic Wind Melody' },
  },

  // ── 5. TRENDING LO-FI, AESTHETIC & PEACE (6 Real Studio Tracks) ──
  {
    id: 'pce_holizna_morning',
    category: 'peace',
    audioPath: './audio/studio/pce_holizna_morning.mp3',
    name: { or: 'ମର୍ଣ୍ଣିଂ କଫି Lo-Fi (ଭାଇରାଲ୍ ରିଲ୍ସ ବିଟ୍)', hi: 'मॉर्निंग कॉफ़ी Lo-Fi (ट्रेंडिंग रील्स बीट)', en: 'Morning Coffee Lo-Fi (Aesthetic Beat)' },
    moodTag: { or: 'ଟ୍ରେଣ୍ଡିଂ Lo-Fi ନମ୍ବର-୧', hi: 'सुबह के स्टेटस हेतु बेस्ट Lo-Fi', en: 'Warm Trending Lo-Fi Hip-Hop' },
  },
  {
    id: 'pce_holizna_sunny',
    category: 'peace',
    audioPath: './audio/studio/pce_holizna_sunny.mp3',
    name: { or: 'ସନି ଆଫ୍ଟର୍‌ନୁନ୍ Lo-Fi (ତାଜା ଚିଲ୍ ଗ୍ରୁଭ୍)', hi: 'सनी आफ्टरनून Lo-Fi (चिल व कूल बीट)', en: 'Sunny Afternoon Lo-Fi (Fresh Chill)' },
    moodTag: { or: 'ଯୁବ ପସନ୍ଦ ଚିଲହପ୍', hi: 'यंग जनरेशन कूल Lo-Fi', en: 'Golden Hour Chillhop Groove' },
  },
  {
    id: 'pce_holizna_daydreams',
    category: 'peace',
    audioPath: './audio/studio/pce_holizna_daydreams.mp3',
    name: { or: 'ଡେ ଡ୍ରିମ୍ସ Lo-Fi (ସ୍ୱପ୍ନିଳ ଆଧୁନିକ)', hi: 'डे ड्रीम्स Lo-Fi (सपनों जैसा सुकून)', en: 'Day Dreams Lo-Fi (Dreamy Keys)' },
    moodTag: { or: 'ସୁବିଚାର ଓ କବିତା', hi: 'सुविचार व रोमांटिक स्लो मोशन', en: 'Dreamy Warm Rhodes & Beat' },
  },
  {
    id: 'pce_lovely_piano',
    category: 'peace',
    audioPath: './audio/studio/pce_lovely_piano.mp3',
    name: { or: 'ଲଭ୍‌ଲି ପିଆନୋ ସଙ୍ଗ୍ (ଭାବପୂର୍ଣ୍ଣ ସୋଲୋ ପିଆନୋ)', hi: 'लवली पियानो (भावुक व कोमल पियानो)', en: 'Lovely Solo Piano (Emotional & Pure)' },
    moodTag: { or: 'ଭାବପୂର୍ଣ୍ଣ ଶ୍ରଦ୍ଧାଞ୍ଜଳି / ପ୍ରେମ', hi: 'कोमल भावनात्मक पियानो', en: 'Tender Acoustic Grand Piano' },
  },
  {
    id: 'pce_nostalgic_piano',
    category: 'peace',
    audioPath: './audio/studio/pce_nostalgic_piano.mp3',
    name: { or: 'ନୋଷ୍ଟାଲଜିକ୍ ପିଆନୋ (ସ୍ମୃତି ଓ ଶ୍ରଦ୍ଧାଞ୍ଜଳି)', hi: 'नॉस्टैल्जिक पियानो (पुण्य स्मरण व श्रद्धांजलि)', en: 'Nostalgic Piano (Loving Memory)' },
    moodTag: { or: 'ବିନମ୍ର ଶ୍ରଦ୍ଧାଞ୍ଜଳି', hi: 'भावपूर्ण श्रद्धांजलि स्पेशल', en: 'Respectful Memorial Solo Piano' },
  },
  {
    id: 'pce_infinite_peace',
    category: 'peace',
    audioPath: './audio/studio/pce_infinite_peace.mp3',
    name: { or: 'ଇନ୍‌ଫିନାଇଟ୍ ପିସ୍ (ଅନନ୍ତ ଶାନ୍ତି)', hi: 'इनफ़िनाइट पीस (गहन ध्यान व शांति)', en: 'Infinite Peace (Deep Serene Ambient)' },
    moodTag: { or: 'ଓଁ ଶାନ୍ତି ଓ ଧ୍ୟାନ', hi: 'शांति संदेश व गीता ज्ञान', en: 'Pure Peaceful Reflection' },
  },
];

/** The app's own tunes (category "original"); played by the in-app synthesiser, no file on disk. */
export const ORIGINAL_MUSIC_TRACKS: readonly RoyalMusicTrack[] = ORIGINAL_TRACK_DEFS.map((d) => ({
  id: d.id,
  category: 'original' as const,
  audioPath: `original:${d.id}`,
  name: d.name,
  moodTag: d.moodTag,
}));

/** Everything the Status Studio music picker offers: the originals first, then the 30 recorded tracks. */
export const STUDIO_MUSIC_TRACKS: readonly RoyalMusicTrack[] = [...ORIGINAL_MUSIC_TRACKS, ...ROYAL_MUSIC_TRACKS];

export function isOriginalMusicTrackId(trackId?: string): boolean {
  return ORIGINAL_MUSIC_TRACKS.some((t) => t.id === trackId);
}

export function getRoyalMusicTrack(trackId?: string): RoyalMusicTrack {
  return STUDIO_MUSIC_TRACKS.find((t) => t.id === trackId) || ROYAL_MUSIC_TRACKS[0];
}

// ── Live Browser Preview Player Singleton (Plays Real Recorded MP3 or Phone Song!) ──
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
    if (!customAudioUrl && isOriginalMusicTrackId(trackId)) {
      return startOriginalPreview(trackId, startOffsetSec);
    }
    const src = customAudioUrl || getRoyalMusicTrack(trackId).audioPath;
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

/**
 * An original tune is rendered on the phone first (about a second). The audio
 * element is created and unlocked with a silent clip inside the user's tap, so
 * Android WebView (which needs a gesture for sound) still plays it when ready.
 */
function startOriginalPreview(trackId: string, startOffsetSec: number): boolean {
  return startRenderedPreview(`original:${trackId}`, () => getOriginalTrackUrl(trackId), startOffsetSec);
}

/** Plays any app-made sargam tune (e.g. a ringtone tune) the same way as the originals. */
export function startSynthTunePreview(def: OriginalTrackDef, startOffsetSec = 0): boolean {
  try {
    return startRenderedPreview(`tune:${def.id}`, () => getRenderedTuneUrl(def), startOffsetSec);
  } catch {
    return false;
  }
}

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
 * Decodes the real recorded CC0 MP3 (or user's uploaded phone audio!) via WebAudio decodeAudioData
 * with smooth fade-in/fade-out and optional start offset (e.g. chorus hook) into MediaStreamAudioDestinationNode.
 */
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
      customAudioUrl ||
      (isOriginalMusicTrackId(trackId) ? await getOriginalTrackUrl(trackId as string) : getRoyalMusicTrack(trackId).audioPath);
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
