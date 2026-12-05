// ============================================================================
//  DIVYAJYOTI SHUBHA VIVAHA & SAGAI STUDIO CATALOG (UPGRADED PRO EDITION)
//  • 20 Stylish Modern + Heritage Card & Video Designs (NOT 1 repetitive style)
//  • 6 Distinct 9:16 Video Choreography Styles (Palace Doors, Velvet Curtains,
//    Lotus Bloom Mandala, 3D Book Flip, Botanical Vogue Parallax, Baraat Parade)
//  • 7 Selectable Photorealistic Sacred & Cultural Emblems (Lord Ganesha,
//    Vishnu-Laxmi, Mangal Kalasha, Royal Peacock, White Doves/Kabutar, Baraat)
//  • 6 Exact Video Durations: 5s, 10s, 15s, 20s, 30s, 60s (1 Minute)
//  • All 30 Modern / Baraat / Hip-Hop Lo-Fi / Bollywood / Flute MP3 Tracks
//  • Up to 10 Groom Family + 10 Bride Family Members • ZERO Hardcoded Names
// ============================================================================
import type { AdvancedMilanResult } from '../../types/milan';
import type { LangCode, TrilingualString } from './royalWishCatalog';
import { ROYAL_MUSIC_TRACKS, getRoyalMusicTrack, type RoyalMusicTrack } from './royalMusicStudio';

export type WeddingCeremonyId =
  | 'ring_ceremony'
  | 'save_the_date'
  | 'haldi_mehendi'
  | 'sangeet_night'
  | 'baraat_procession'
  | 'shubha_vivaha'
  | 'reception';

export type WeddingVideoStyleId =
  | 'palace_doors_tassel'
  | 'velvet_curtains_spotlight'
  | 'lotus_bloom_mandala'
  | 'gold_book_pages'
  | 'botanical_vogue_parallax'
  | 'baraat_parade_scroll';

export type WeddingSacredEmblemId =
  | 'ganesha'
  | 'vishnu_laxmi'
  | 'kalasha'
  | 'peacock'
  | 'doves'
  | 'baraat'
  | 'monogram';

export type WeddingDurationSec = 5 | 10 | 15 | 20 | 30 | 60;

export const WEDDING_DURATION_OPTIONS: readonly WeddingDurationSec[] = [5, 10, 15, 20, 30, 60];

export const MAX_FAMILY_MEMBERS_PER_SIDE = 10;

export type WeddingCardThemeId =
  | 'crimson_velvet_kalash'
  | 'rajwadi_havan_palace'
  | 'odia_kalinga_konark'
  | 'ganesha_script_ivory'
  | 'banarasi_brocade_maroon'
  | 'champagne_pearl_vogue'
  | 'emerald_sage_pistachio'
  | 'rose_gold_kabutar'
  | 'mocha_copper_minimal'
  | 'lavender_silver_bloom'
  | 'siddhi_vinayak_darbar'
  | 'vaikuntha_vishnu_laxmi'
  | 'purna_kumbha_vedic'
  | 'mayur_vrindavan_peacock'
  | 'kabutar_shanti_prem'
  | 'peacock_sapphire_baraat'
  | 'noir_tuxedo_gold'
  | 'haldi_marigold_sunshine'
  | 'amethyst_sangeet_glam'
  | 'udaipur_sunset_ghodi';

export type WeddingCardPanelId = 'cover' | 'patrika' | 'programme' | 'save_date_guna';

export type WeddingMusicGroupId =
  | 'all'
  | 'baraat_bollywood'
  | 'hiphop_lofi'
  | 'romantic_pop'
  | 'classic_flute'
  | 'celebration_extra';

export interface WeddingProgramItem {
  id: string;
  enabled: boolean;
  dateStr: string;
  timeStr: string;
  title: TrilingualString;
}

export interface WeddingFamilyMember {
  id: string;
  name: string;
  relation: string;
}

export interface WeddingInviteSpec {
  ceremonyId: WeddingCeremonyId;
  themeId: WeddingCardThemeId;
  videoStyle: WeddingVideoStyleId;
  sacredEmblem: WeddingSacredEmblemId;
  durationSec: WeddingDurationSec;
  language: LangCode;
  stateEn: string;
  cityLabel: string;
  // Groom details
  groomName: string;
  groomNickName?: string;
  groomParents: string;
  groomCity: string;
  groomPhotoDataUrl?: string;
  groomFamilyMembers: WeddingFamilyMember[];
  // Bride details
  brideName: string;
  brideNickName?: string;
  brideParents: string;
  brideCity: string;
  bridePhotoDataUrl?: string;
  brideFamilyMembers: WeddingFamilyMember[];
  // Invitation core
  hashtag: string;
  weddingDateStr: string;
  muhurtaTimeStr: string;
  dressCode: string;
  venueName: string;
  venueAddress: string;
  rsvpPhone: string;
  complimentsFrom: string;
  awaitingPresenceBy: string;
  includeMapsQr: boolean;
  programmes: WeddingProgramItem[];
  // Milan compatibility bridge
  totalGunaScore: number;
  holisticPct: number;
  groomRashiNakshatra: string;
  brideRashiNakshatra: string;
  // Audio
  musicTrackId: string;
  customAudioUrl?: string;
  customAudioName?: string;
  customAudioStartSec?: number;
  showPreviewWatermark?: boolean;
}

export interface WeddingCeremonyMeta {
  id: WeddingCeremonyId;
  emoji: string;
  label: TrilingualString;
  topBlessing: TrilingualString;
  sacredSlokaSanskrit: string;
  inviteVerb: TrilingualString;
  defaultDressCode: TrilingualString;
  recommendedTrackId: string;
}

export interface WeddingThemePalette {
  id: WeddingCardThemeId;
  category: 'royal_heritage' | 'modern_vogue' | 'divine_sacred' | 'glam_sangeet';
  defaultVideoStyle: WeddingVideoStyleId;
  defaultEmblem: WeddingSacredEmblemId;
  label: TrilingualString;
  subtitle: TrilingualString;
  swatchGradient: string;
  isLight: boolean;
  hasCalligraphyWatermark?: boolean;
  bgTop: string;
  bgMid: string;
  bgBot: string;
  innerPaperTop: string;
  innerPaperBot: string;
  goldMain: string;
  goldBright: string;
  goldSoft: string;
  inkTitle: string;
  inkBody: string;
  inkAccent: string;
  cardFill: string;
  cardBorder: string;
  footerBg: string;
  footerInk: string;
  floralA: string;
  floralB: string;
}

export const WEDDING_VIDEO_STYLES: ReadonlyArray<{
  id: WeddingVideoStyleId;
  emoji: string;
  label: TrilingualString;
  description: TrilingualString;
}> = [
  {
    id: 'palace_doors_tassel',
    emoji: '🚪',
    label: { or: 'ରାଜମହଲ ଦ୍ୱାର + ଟାସେଲ୍', hi: 'शाही महल द्वार + टैसल', en: '3D Palace Doors + Tassel' },
    description: { or: 'ଖୋଲା ଦ୍ୱାର ଓ ତାରିଖ ଟାସେଲ୍', hi: 'खुलते शाही द्वार व तारीख़', en: 'Carved doors sweep + date drop' },
  },
  {
    id: 'velvet_curtains_spotlight',
    emoji: '🎭',
    label: { or: 'ମଖମଲୀ ପରଦା ଓ ସ୍ପଟ୍‌ଲାଇଟ୍', hi: 'मखमली पर्दे व स्पॉटलाइट', en: 'Velvet Curtains + Glam' },
    description: { or: 'ସୁନେଲି କିରଣ ଓ ପରଦା', hi: 'थिएटर पर्दे व गोल्ड रेज़', en: 'Stage drapes & volumetric rays' },
  },
  {
    id: 'lotus_bloom_mandala',
    emoji: '🪷',
    label: { or: 'ପଦ୍ମ ଫୁଲ ଓ ଦିବ୍ୟ ମଣ୍ଡଳ', hi: 'खिलता कमल व दिव्य मंडल', en: 'Lotus Bloom + Chakra' },
    description: { or: 'ଘୂର୍ଣ୍ଣାୟମାନ ଚକ୍ର ଓ ପଦ୍ମ', hi: 'कमल पंखुड़ियाँ व मंत्र मंडल', en: 'Unfurling sacred lotus petals' },
  },
  {
    id: 'gold_book_pages',
    emoji: '📖',
    label: { or: 'ରାଜକୀୟ ପତ୍ରିକା ପୃଷ୍ଠା ଖୋଲା', hi: 'शाही वेडिंग कार्ड बुक फ्लिप', en: 'Royal Card Book Turn' },
    description: { or: 'ଅସଲି କାର୍ଡ ଭଳି ପୃଷ୍ଠା', hi: 'असली कार्ड जैसा पेज मोड़', en: '3D physical folder page turn' },
  },
  {
    id: 'botanical_vogue_parallax',
    emoji: '🌸',
    label: { or: 'ଆଧୁନିକ ଫ୍ଲୋରାଲ୍ ଭୋଗ୍ ଷ୍ଟାଇଲ୍', hi: 'मॉडर्न वोग फ्लोरल पैरलैक्स', en: 'Modern Botanical Vogue' },
    description: { or: 'ଏଡିଟୋରିଆଲ୍ ଜୁମ୍ ଓ ଗୋଲାପ', hi: 'एडिटोरियल जूम व गुलाब', en: 'Editorial zoom & falling petals' },
  },
  {
    id: 'baraat_parade_scroll',
    emoji: '🐎',
    label: { or: 'ବରଯାତ୍ରୀ ଶୋଭାଯାତ୍ରା ଓ ଆତସବାଜି', hi: 'शाही बारात व आतिशबाज़ी', en: 'Baraat Parade + Fireworks' },
    description: { or: 'ଚଳମାନ ବରଯାତ୍ରୀ ଓ ଦୀପ', hi: 'चलती बारात व गोल्डन स्पार्क्स', en: 'Animated Baraat & sparks' },
  },
];

export const WEDDING_SACRED_EMBLEMS: ReadonlyArray<{
  id: WeddingSacredEmblemId;
  emoji: string;
  texturePath?: string;
  label: TrilingualString;
}> = [
  { id: 'ganesha', emoji: '🐘', texturePath: './textures/wedding/ganesha_gold.jpg', label: { or: 'ଶ୍ରୀ ଗଣେଶ (ସ୍ୱର୍ଣ୍ଣ)', hi: 'श्री गणेश (स्वर्ण)', en: 'Lord Ganesha' } },
  { id: 'vishnu_laxmi', emoji: '🪷', texturePath: './textures/wedding/vishnu_laxmi.jpg', label: { or: 'ଶ୍ରୀ ବିଷ୍ଣୁ-ଲକ୍ଷ୍ମୀ', hi: 'श्री विष्णु-लक्ष्मी', en: 'Vishnu & Laxmi' } },
  { id: 'kalasha', emoji: '🏺', texturePath: './textures/wedding/kalasha_gold.jpg', label: { or: 'ମଙ୍ଗଳ କଳସ', hi: 'मंगल कलश', en: 'Mangal Kalasha' } },
  { id: 'peacock', emoji: '🦚', texturePath: './textures/wedding/peacock_royal.jpg', label: { or: 'ରାଜକୀୟ ମୟୂର', hi: 'राजसी मयूर (मोर)', en: 'Royal Peacock' } },
  { id: 'doves', emoji: '🕊️', texturePath: './textures/wedding/dove_kabutar.jpg', label: { or: 'ଶାନ୍ତି କପୋତ (କବୁତର)', hi: 'प्रेम कबूतर जोड़ी', en: 'White Doves (Kabutar)' } },
  { id: 'baraat', emoji: '🐎', texturePath: './textures/wedding/baraat_procession.jpg', label: { or: 'ରାଜକୀୟ ବରଯାତ୍ରୀ', hi: 'शाही बारात झाँकी', en: 'Royal Baraat' } },
  { id: 'monogram', emoji: '💞', label: { or: 'ଆଧୁନିକ ଯୋଡ଼ି ମନୋଗ୍ରାମ୍', hi: 'मॉडर्न कपल मोनोग्राम', en: 'Couple Monogram' } },
];

export function getSacredEmblemMeta(id: WeddingSacredEmblemId) {
  return WEDDING_SACRED_EMBLEMS.find((e) => e.id === id) || WEDDING_SACRED_EMBLEMS[0];
}

export const WEDDING_CEREMONIES: readonly WeddingCeremonyMeta[] = [
  {
    id: 'shubha_vivaha',
    emoji: '👑',
    label: { or: 'ଶୁଭ ବିବାହ ଓ ପାଣିଗ୍ରହଣ', hi: 'शुभ विवाह व पाणिग्रहण', en: 'Shubha Vivaha & Wedding' },
    topBlessing: {
      or: '॥ ଓଁ ଶ୍ରୀ ଶ୍ରୀ ପ୍ରଜାପତୟେ ନମଃ • ଶୁଭ ପରିଣୟ ॥',
      hi: '॥ ॐ श्री श्री प्रजापतये नमः • शुभ विवाह ॥',
      en: '|| OM SHREE SHREE PRAJAPATAYE NAMAH • SHUBHA VIVAHA ||',
    },
    sacredSlokaSanskrit: 'वक्रतुण्ड महाकाय सूर्यकोटि समप्रभ । निर्विघ्नं कुरु मे देव सर्वकार्येषु सर्वदा ॥',
    inviteVerb: {
      or: 'ବୈଦିକ ମତେ ଶୁଭ ପରିଣୟ ଓ ପାଣିଗ୍ରହଣ ମହୋତ୍ସବ',
      hi: 'वैदिक रीति से शुभ पाणिग्रहण संस्कार एवं परिणय उत्सव',
      en: 'the sacred Vedic Marriage & Panigrahan Ceremony',
    },
    defaultDressCode: { or: 'ଶୁଭ ଲାଲ୍ ଓ ସ୍ୱର୍ଣ୍ଣ ପାରମ୍ପରିକ ପୋଷାକ', hi: 'शाही लाल एवं स्वर्ण पारंपरिक परिधान', en: 'Royal Crimson & Gold Traditional' },
    recommendedTrackId: 'wed_bollywood_groove',
  },
  {
    id: 'ring_ceremony',
    emoji: '💍',
    label: { or: 'ନିର୍ବନ୍ଧ ଓ ମୁଦି ପିନ୍ଧା (Sagai)', hi: 'सगाई व रिंग सेरेमनी', en: 'Ring Ceremony & Sagai' },
    topBlessing: {
      or: '॥ ଶ୍ରୀ ଗଣେଶାୟ ନମଃ • ଶୁଭ ନିର୍ବନ୍ଧ ଓ ଆଶୀର୍ବାଦ ॥',
      hi: '॥ श्री गणेशाय नमः • शुभ सगाई समारोह ॥',
      en: '|| SHRI GANESHAYA NAMAH • RING CEREMONY & ENGAGEMENT ||',
    },
    sacredSlokaSanskrit: 'मङ्गलं भगवान् विष्णुः मङ्गलं गरुडध्वजः । मङ्गलं पुण्डरीकाक्षः मङ्गलायतनो हरिः ॥',
    inviteVerb: {
      or: 'ଶୁଭ ନିର୍ବନ୍ଧ ଓ ଅଙ୍ଗୁଠି ବଦଳ ମଙ୍ଗଳ ଉତ୍ସବ',
      hi: 'पावन सगाई एवं मुद्रिका-धारण शुभ समारोह',
      en: 'the auspicious Ring Ceremony & Engagement Celebration',
    },
    defaultDressCode: { or: 'ରୋଜ୍-ଗୋଲ୍ଡ ଓ ପେଷ୍ଟାଲ୍ ଏଥିନିକ୍', hi: 'पेस्टल रोज़-गोल्ड व एथनिक परिधान', en: 'Pastel Rose Gold & Festive Chic' },
    recommendedTrackId: 'wed_waltz_naseem',
  },
  {
    id: 'save_the_date',
    emoji: '📅',
    label: { or: 'ତାରିଖ ସୁରକ୍ଷିତ (Save Date)', hi: 'सेव द डेट (Save Date)', en: 'Save the Date' },
    topBlessing: {
      or: '॥ ଶୁଭ ଲଗ୍ନ ଘୋଷଣା • ତାରିଖ ସୁରକ୍ଷିତ ରଖନ୍ତୁ ॥',
      hi: '॥ शुभ लग्न घोषणा • तारीख़ सुरक्षित रखें ॥',
      en: '|| SAVE THE DATE • TWO SOULS, ONE ETERNAL BOND ||',
    },
    sacredSlokaSanskrit: 'वक्रतुण्ड महाकाय सूर्यकोटि समप्रभ । निर्विघ्नं कुरु मे देव सर्वकार्येषु सर्वदा ॥',
    inviteVerb: {
      or: 'ଆଗାମୀ ଶୁଭ ବିବାହ ମହୋତ୍ସବ (ତାରିଖ ସୁରକ୍ଷିତ ରଖନ୍ତୁ)',
      hi: 'हमारे आगामी शुभ विवाह महोत्सव की पावन तिथि',
      en: 'upcoming Wedding Celebrations — Kindly Save the Date',
    },
    defaultDressCode: { or: 'ଉତ୍ସବ ଆଇଭରି ଓ ସ୍ୱର୍ଣ୍ଣ', hi: 'उत्सव आइवरी एवं स्वर्ण', en: 'Ivory & Royal Gold Festive' },
    recommendedTrackId: 'rom_lofi_sweetheart',
  },
  {
    id: 'haldi_mehendi',
    emoji: '🌼',
    label: { or: 'ମଙ୍ଗଳକୃତ୍ୟ, ହଳଦୀ ଓ ମେହେନ୍ଦୀ', hi: 'मंगलकृत्य, हल्दी व मेहंदी', en: 'Haldi & Mehendi' },
    topBlessing: {
      or: '॥ ଶୁଭ ମଙ୍ଗଳକୃତ୍ୟ, ଗାତ୍ରହରିଦ୍ରା ଓ ମେହେନ୍ଦୀ ॥',
      hi: '॥ शुभ मंगलकृत्य, गात्रहरिद्रा, हल्दी व मेहंदी ॥',
      en: '|| SHUBHA HALDI, GATRA HARIDRA & MEHENDI UTSAV ||',
    },
    sacredSlokaSanskrit: 'ॐ भूर्भुवः स्वः तत्सवितुर्वरेण्यं भर्गो देवस्य धीमहि धियो यो नः प्रचोदयात् ॥',
    inviteVerb: {
      or: 'ପବିତ୍ର ମଙ୍ଗଳକୃତ୍ୟ, ଗାତ୍ରହରିଦ୍ରା (ହଳଦୀ) ଓ ମେହେନ୍ଦୀ ଉତ୍ସବ',
      hi: 'पावन मंगलकृत्य, हल्दी एवं मेहंदी रास उत्सव',
      en: 'the vibrant Haldi, Gatra Haridra & Mehendi Celebration',
    },
    defaultDressCode: { or: 'ହଳଦିଆ, ଗେଣ୍ଡୁ ଓ ସବୁଜ ପୋଷାକ', hi: 'पीला, गेंदा व मेहंदी हरा परिधान', en: 'Marigold Yellow & Mehendi Green' },
    recommendedTrackId: 'wed_bollywood_groove',
  },
  {
    id: 'sangeet_night',
    emoji: '🎶',
    label: { or: 'ସଙ୍ଗୀତ ସନ୍ଧ୍ୟା', hi: 'संगीत संध्या व नृत्य', en: 'Sangeet Musical Night' },
    topBlessing: {
      or: '॥ ଶୁଭ ସଙ୍ଗୀତ, ଢୋଲକ ଓ ଆନନ୍ଦ ସନ୍ଧ୍ୟା ॥',
      hi: '॥ शुभ संगीत संध्या • सुर, ताल व आनंदोत्सव ॥',
      en: '|| ROYAL SANGEET NIGHT • MELODIES, RHYTHM & JOY ||',
    },
    sacredSlokaSanskrit: 'मङ्गलं भगवान् विष्णुः मङ्गलं गरुडध्वजः । मङ्गलं पुण्डरीकाक्षः मङ्गलायतनो हरिः ॥',
    inviteVerb: {
      or: 'ସୁମଧୁର ସଙ୍ଗୀତ, ନୃତ୍ୟ ଓ ପରିବାର ମିଳନ ସନ୍ଧ୍ୟା',
      hi: 'मधुर संगीत, नृत्य एवं पारिवारिक आनंद संध्या',
      en: 'an unforgettable evening of Sangeet, Music & Dance',
    },
    defaultDressCode: { or: 'ରୟାଲ୍ ନୀଳମ ଓ ଶିମର୍ ଗାଉନ୍ / କୁର୍ତ୍ତା', hi: 'रॉयल नीलम एवं फेस्टिव ग्लैम परिधान', en: 'Midnight Sapphire & Festive Glam' },
    recommendedTrackId: 'wed_breaking_bollywood',
  },
  {
    id: 'baraat_procession',
    emoji: '🐎',
    label: { or: 'ବରାନୁଗମନ ଓ ବରଯାତ୍ରୀ', hi: 'बारात स्वागत व बरानुगमन', en: 'Baraat Welcome' },
    topBlessing: {
      or: '॥ ଶୁଭ ବରାନୁଗମନ • ରାଜକୀୟ ବରଯାତ୍ରୀ ସ୍ୱାଗତ ॥',
      hi: '॥ शुभ बारात आगमन • शाही स्वागत एवं द्वारचार ॥',
      en: '|| SHUBHA BARAAT PROCESSION • ROYAL WELCOME ||',
    },
    sacredSlokaSanskrit: 'वक्रतुण्ड महाकाय सूर्यकोटि समप्रभ । निर्विघ्नं कुरु मे देव सर्वकार्येषु सर्वदा ॥',
    inviteVerb: {
      or: 'ଆନନ୍ଦମୟ ବରାନୁଗମନ ଓ ରାଜକୀୟ ବରଯାତ୍ରୀ ଶୋଭାଯାତ୍ରା',
      hi: 'भव्य बारात स्वागत, वरमाला एवं द्वारचार महोत्सव',
      en: 'the Grand Royal Baraat Procession & Dwarachaar',
    },
    defaultDressCode: { or: 'ରାଜକୀୟ ଶେରୱାନି, ପଗଡ଼ି ଓ ଶାଢ଼ୀ', hi: 'शाही शेरवानी, पगड़ी व बनारसी साड़ी', en: 'Regal Safa, Sherwani & Silk Saree' },
    recommendedTrackId: 'wed_breaking_bollywood',
  },
  {
    id: 'reception',
    emoji: '🍽️',
    label: { or: 'ପ୍ରୀତିଭୋଜନ ଓ ରିସେପ୍ସନ୍', hi: 'प्रीतिभोज व ग्रैंड रिसेप्शन', en: 'Grand Reception' },
    topBlessing: {
      or: '॥ ଶୁଭ ପ୍ରୀତିଭୋଜନ ଓ ଆଶୀର୍ବାଦ ସମାରୋହ ॥',
      hi: '॥ शुभ प्रीतिभोज एवं भव्य आशीर्वाद रिसेप्शन ॥',
      en: '|| GRAND WEDDING RECEPTION & PRITI BHOJANA ||',
    },
    sacredSlokaSanskrit: 'मङ्गलं भगवान् विष्णुः मङ्गलं गरुडध्वजः । मङ्गलं पुण्डरीकाक्षः मङ्गलायतनो हरिः ॥',
    inviteVerb: {
      or: 'ନବଦମ୍ପତିଙ୍କ ଶୁଭ ପ୍ରୀତିଭୋଜନ ଓ ଆଶୀର୍ବାଦ ସମାରୋହ',
      hi: 'नवदंपति के सम्मान में शुभ प्रीतिभोज एवं रिसेप्शन',
      en: 'the Grand Wedding Reception & Blessings Dinner',
    },
    defaultDressCode: { or: 'ଆଭিজାତ୍ୟ ରିସେପ୍ସନ୍ ପୋଷାକ', hi: 'भव्य रिसेप्शन एवं राजसी परिधान', en: 'Elegant Evening Formal & Heritage Silk' },
    recommendedTrackId: 'wed_canon_piano',
  },
];

// ── 20 STYLISH STUDIO DESIGNS (5 Royal + 5 Modern Vogue + 5 Divine Sacred + 5 Glam & Baraat) ──
export const WEDDING_STUDIO_DESIGNS: readonly WeddingThemePalette[] = [
  // 1-5: ROYAL HERITAGE
  {
    id: 'crimson_velvet_kalash',
    category: 'royal_heritage',
    defaultVideoStyle: 'palace_doors_tassel',
    defaultEmblem: 'kalasha',
    label: { or: 'ସିନ୍ଦୂର ମଖମଲୀ ସ୍ୱର୍ଣ୍ଣ', hi: 'सिंदूर मखमली स्वर्ण', en: 'Crimson Velvet Kalash' },
    subtitle: { or: 'ସୁନା କଳସ ଓ ଶହନାଇ-ଢୋଲକ', hi: 'स्वर्ण कलश व शहनाई-ढोलक', en: 'Royal Crimson & 24K Foil' },
    swatchGradient: 'from-red-900 via-rose-700 to-amber-300',
    isLight: false,
    bgTop: '#4e050b', bgMid: '#7c0a15', bgBot: '#3a0408',
    innerPaperTop: '#6c0811', innerPaperBot: '#46050b',
    goldMain: '#f5c451', goldBright: '#fde68a', goldSoft: 'rgba(253, 230, 138, 0.42)',
    inkTitle: '#fef08a', inkBody: '#fff8e7', inkAccent: '#fcd34d',
    cardFill: 'rgba(65, 5, 11, 0.78)', cardBorder: 'rgba(245, 196, 81, 0.55)',
    footerBg: '#2e0306', footerInk: '#fde68a', floralA: '#fbbf24', floralB: '#fda4af',
  },
  {
    id: 'rajwadi_havan_palace',
    category: 'royal_heritage',
    defaultVideoStyle: 'gold_book_pages',
    defaultEmblem: 'ganesha',
    label: { or: 'ରାଜୱାଡ଼ି ମଣ୍ଡପ ଓ ବୁକ୍‌ଲେଟ୍', hi: 'रजवाड़ी महल व बुक फ्लिप', en: 'Rajwadi Marble Book' },
    subtitle: { or: 'ମାର୍ବଲ ଝରୋଖା ଓ ପବିତ୍ର ଅଗ୍ନି', hi: 'संगमरमर झरोखा व हवन', en: 'Ivory Stone Arch & Phere' },
    swatchGradient: 'from-stone-200 via-amber-100 to-rose-700',
    isLight: true,
    bgTop: '#e7dcc8', bgMid: '#d5c6ad', bgBot: '#c6b497',
    innerPaperTop: '#fffbf2', innerPaperBot: '#f5ead6',
    goldMain: '#b8862d', goldBright: '#d9a441', goldSoft: 'rgba(184, 134, 45, 0.35)',
    inkTitle: '#7f1d1d', inkBody: '#3d1c12', inkAccent: '#991b1b',
    cardFill: 'rgba(255, 250, 240, 0.88)', cardBorder: 'rgba(153, 27, 27, 0.32)',
    footerBg: '#5c1414', footerInk: '#fef3c7', floralA: '#be123c', floralB: '#f59e0b',
  },
  {
    id: 'odia_kalinga_konark',
    category: 'royal_heritage',
    defaultVideoStyle: 'palace_doors_tassel',
    defaultEmblem: 'vishnu_laxmi',
    label: { or: 'କଳିଙ୍ଗ ପଟ୍ଟଚିତ୍ର ସ୍ୱର୍ଣ୍ଣ', hi: 'कलिंग पट्टचित्र स्वर्ण', en: 'Kalinga Temple Silk' },
    subtitle: { or: 'ଜଗନ୍ନାଥ-କୋଣାର୍କ ସିନ୍ଦୂର-ହଳଦୀ', hi: 'उड़ीसा-कलिंग लाल व केसरिया', en: 'Terracotta Saffron & Gold' },
    swatchGradient: 'from-orange-900 via-red-700 to-yellow-300',
    isLight: false,
    bgTop: '#581108', bgMid: '#92200a', bgBot: '#3b0904',
    innerPaperTop: '#7f1b0c', innerPaperBot: '#4c0f06',
    goldMain: '#fbbf24', goldBright: '#fef08a', goldSoft: 'rgba(251, 191, 36, 0.46)',
    inkTitle: '#fef3c7', inkBody: '#fffbeb', inkAccent: '#fdba74',
    cardFill: 'rgba(66, 12, 6, 0.78)', cardBorder: 'rgba(251, 191, 36, 0.55)',
    footerBg: '#330804', footerInk: '#fde68a', floralA: '#f59e0b', floralB: '#fb7185',
  },
  {
    id: 'ganesha_script_ivory',
    category: 'royal_heritage',
    defaultVideoStyle: 'gold_book_pages',
    defaultEmblem: 'ganesha',
    label: { or: 'ଶ୍ରୀ ଗଣେଶାୟ ନମଃ କ୍ଲାସିକ୍', hi: 'श्री गणेशाय नमः हेरिटेज', en: 'Shree Ganeshaya Script' },
    subtitle: { or: 'ମନ୍ତ୍ର ପୃଷ୍ଠଭୂମି ଓ ସ୍ୱର୍ଣ୍ଣ ପଦ୍ମ', hi: 'पवित्र मंत्र पृष्ठभूमि', en: 'Calligraphy Foil & Lotus' },
    swatchGradient: 'from-amber-100 via-orange-100 to-rose-600',
    isLight: true,
    hasCalligraphyWatermark: true,
    bgTop: '#ede0ca', bgMid: '#e5d4b7', bgBot: '#d9c39e',
    innerPaperTop: '#fbf6ec', innerPaperBot: '#f3e7d1',
    goldMain: '#a16207', goldBright: '#d97706', goldSoft: 'rgba(161, 98, 7, 0.35)',
    inkTitle: '#881337', inkBody: '#3b1c0e', inkAccent: '#9f1239',
    cardFill: 'rgba(255, 251, 242, 0.88)', cardBorder: 'rgba(159, 18, 57, 0.34)',
    footerBg: '#7f1d1d', footerInk: '#fef3c7', floralA: '#e11d48', floralB: '#ca8a04',
  },
  {
    id: 'banarasi_brocade_maroon',
    category: 'royal_heritage',
    defaultVideoStyle: 'velvet_curtains_spotlight',
    defaultEmblem: 'vishnu_laxmi',
    label: { or: 'ବନାରସୀ ଜରି ମେରୁନ୍', hi: 'बनारसी ज़री मैरून', en: 'Banarasi Zari Brocade' },
    subtitle: { or: 'ରାଜକୀୟ ମେରୁନ୍ ଓ ବିଷ୍ଣୁ-ଲକ୍ଷ୍ମୀ', hi: 'बनारसी रेशम व स्वर्ण जरी', en: 'Silk Brocade Curtains' },
    swatchGradient: 'from-rose-950 via-red-900 to-amber-200',
    isLight: false,
    bgTop: '#360412', bgMid: '#59081d', bgBot: '#24020a',
    innerPaperTop: '#4a0718', innerPaperBot: '#2e040f',
    goldMain: '#f59e0b', goldBright: '#fde047', goldSoft: 'rgba(253, 224, 71, 0.4)',
    inkTitle: '#fde68a', inkBody: '#ffe4e6', inkAccent: '#fcd34d',
    cardFill: 'rgba(42, 4, 15, 0.8)', cardBorder: 'rgba(245, 158, 11, 0.5)',
    footerBg: '#1c0108', footerInk: '#fef3c7', floralA: '#f43f5e', floralB: '#fbbf24',
  },

  // 6-10: MODERN VOGUE & BOTANICAL
  {
    id: 'champagne_pearl_vogue',
    category: 'modern_vogue',
    defaultVideoStyle: 'botanical_vogue_parallax',
    defaultEmblem: 'doves',
    label: { or: 'ସାମ୍ପେନ୍ ପର୍ଲ ଭୋଗ୍', hi: 'शैम्पेन पर्ल मॉडर्न वोग', en: 'Champagne Pearl Vogue' },
    subtitle: { or: 'ମିନିମାଲ୍ ଆଇଭରି ଓ ପ୍ରେମ କପୋତ', hi: 'मॉडर्न आइवरी व लव डव्स', en: 'Editorial Pastel & Doves' },
    swatchGradient: 'from-stone-100 via-rose-100 to-amber-200',
    isLight: true,
    bgTop: '#ede3d7', bgMid: '#f6efe8', bgBot: '#dfd1c0',
    innerPaperTop: '#fffdfb', innerPaperBot: '#f8f0e7',
    goldMain: '#b0894a', goldBright: '#d4af37', goldSoft: 'rgba(176, 137, 74, 0.35)',
    inkTitle: '#5c3d2e', inkBody: '#292524', inkAccent: '#9f4f5a',
    cardFill: 'rgba(255, 255, 255, 0.88)', cardBorder: 'rgba(176, 137, 74, 0.35)',
    footerBg: '#4a3022', footerInk: '#faf3eb', floralA: '#f4a29e', floralB: '#e9d8a6',
  },
  {
    id: 'emerald_sage_pistachio',
    category: 'modern_vogue',
    defaultVideoStyle: 'botanical_vogue_parallax',
    defaultEmblem: 'peacock',
    label: { or: 'ପନ୍ନା ଓ ପିସ୍ତା ବଟାନିକାଲ୍', hi: 'पन्ना-पिस्ता फ्लोरल वोग', en: 'Emerald Sage Botanical' },
    subtitle: { or: 'ଗୋଲାପ ଫୁଲ ତୋରଣ ଓ ମୟୂର', hi: 'गुलाब तोरण व शाही मोर', en: 'Sage Velvet & White Roses' },
    swatchGradient: 'from-emerald-800 via-stone-100 to-rose-300',
    isLight: true,
    bgTop: '#dce6dc', bgMid: '#eaf0e8', bgBot: '#cfdcd0',
    innerPaperTop: '#fdfcf8', innerPaperBot: '#eff4ec',
    goldMain: '#8b6f35', goldBright: '#c9a14a', goldSoft: 'rgba(139, 111, 53, 0.35)',
    inkTitle: '#14532d', inkBody: '#1e293b', inkAccent: '#9f1239',
    cardFill: 'rgba(255, 255, 255, 0.88)', cardBorder: 'rgba(20, 83, 45, 0.28)',
    footerBg: '#14532d', footerInk: '#f0fdf4', floralA: '#f472b6', floralB: '#22c55e',
  },
  {
    id: 'rose_gold_kabutar',
    category: 'modern_vogue',
    defaultVideoStyle: 'velvet_curtains_spotlight',
    defaultEmblem: 'doves',
    label: { or: 'ରୋଜ୍-ଗୋଲ୍ଡ କବୁତର ସ୍ୱପ୍ନ', hi: 'रोज़-गोल्ड कबूतर ड्रीम', en: 'Rose-Gold Dove Dream' },
    subtitle: { or: 'ନିର୍ବନ୍ଧ ଓ ଆଧୁନିକ ଯୋଡ଼ି', hi: 'सगाई व कपल ग्लैमर थीम', en: 'Blush Velvet & Love Doves' },
    swatchGradient: 'from-pink-900 via-rose-400 to-amber-200',
    isLight: false,
    bgTop: '#4a0d26', bgMid: '#781d42', bgBot: '#310719',
    innerPaperTop: '#5e1432', innerPaperBot: '#3d091f',
    goldMain: '#f9a8d4', goldBright: '#fde68a', goldSoft: 'rgba(249, 168, 212, 0.42)',
    inkTitle: '#fce7f3', inkBody: '#fff1f2', inkAccent: '#fde047',
    cardFill: 'rgba(54, 8, 28, 0.8)', cardBorder: 'rgba(249, 168, 212, 0.5)',
    footerBg: '#260412', footerInk: '#fce7f3', floralA: '#f472b6', floralB: '#fde047',
  },
  {
    id: 'mocha_copper_minimal',
    category: 'modern_vogue',
    defaultVideoStyle: 'botanical_vogue_parallax',
    defaultEmblem: 'kalasha',
    label: { or: 'ମୋକା ଓ କପର୍-ଗୋଲ୍ଡ ଲକ୍ସ', hi: 'मोका कॉफ़ी व कॉपर फ़ॉइल', en: 'Mocha Luxe & Copper Foil' },
    subtitle: { or: 'ଆଭিজାତ୍ୟ ରିସେପ୍ସନ୍ ଷ୍ଟାଇଲ୍', hi: 'ट्रेंडी रिसेप्शन व सेव द डेट', en: 'Warm Cocoa & Rose Copper' },
    swatchGradient: 'from-stone-900 via-amber-900 to-orange-200',
    isLight: false,
    bgTop: '#2a1810', bgMid: '#472a1c', bgBot: '#1c0f09',
    innerPaperTop: '#382116', innerPaperBot: '#24130b',
    goldMain: '#e5a97c', goldBright: '#fbd38d', goldSoft: 'rgba(229, 169, 124, 0.42)',
    inkTitle: '#fed7aa', inkBody: '#fef3c7', inkAccent: '#fb923c',
    cardFill: 'rgba(38, 20, 12, 0.82)', cardBorder: 'rgba(229, 169, 124, 0.48)',
    footerBg: '#140a05', footerInk: '#fed7aa', floralA: '#fb923c', floralB: '#fde68a',
  },
  {
    id: 'lavender_silver_bloom',
    category: 'modern_vogue',
    defaultVideoStyle: 'lotus_bloom_mandala',
    defaultEmblem: 'doves',
    label: { or: 'ଲାଭେଣ୍ଡର୍ ଓ ରୂପା ପଦ୍ମ', hi: 'लैवेंडर मिस्ट व सिल्वर लोटस', en: 'Lavender Silver Blossom' },
    subtitle: { or: 'ସଫ୍ଟ ପାଷ୍ଟେଲ୍ ଓ ପଦ୍ମ ଚକ୍ର', hi: 'पेस्टल लैवेंडर व खिलता कमल', en: 'Soft Lilac & Diamond Glow' },
    swatchGradient: 'from-purple-200 via-fuchsia-100 to-indigo-400',
    isLight: true,
    bgTop: '#e7dff6', bgMid: '#f4effc', bgBot: '#d9cef0',
    innerPaperTop: '#fcfaff', innerPaperBot: '#efe8fb',
    goldMain: '#7e22ce', goldBright: '#c084fc', goldSoft: 'rgba(126, 34, 206, 0.28)',
    inkTitle: '#4c1d95', inkBody: '#2e1065', inkAccent: '#86198f',
    cardFill: 'rgba(255, 255, 255, 0.9)', cardBorder: 'rgba(126, 34, 206, 0.28)',
    footerBg: '#4c1d95', footerInk: '#f5f3ff', floralA: '#c084fc', floralB: '#f472b6',
  },

  // 11-15: DIVINE SACRED MOTIF FOCUS
  {
    id: 'siddhi_vinayak_darbar',
    category: 'divine_sacred',
    defaultVideoStyle: 'lotus_bloom_mandala',
    defaultEmblem: 'ganesha',
    label: { or: 'ଶ୍ରୀ ସିଦ୍ଧିବିନାୟକ ଦରବାର', hi: 'श्री सिद्धिविनायक स्वर्ण दरबार', en: 'Siddhivinayak Gold Darbar' },
    subtitle: { or: '୨୪ କ୍ୟାରେଟ୍ ସୁନା ଗଣପତି', hi: 'दिव्य स्वर्ण गणपति व कमल चक्र', en: 'Pure Gold Ganapati Spotlight' },
    swatchGradient: 'from-amber-950 via-yellow-600 to-amber-200',
    isLight: false,
    bgTop: '#1c1004', bgMid: '#3a2208', bgBot: '#120a02',
    innerPaperTop: '#2b1906', innerPaperBot: '#180d03',
    goldMain: '#f59e0b', goldBright: '#fef08a', goldSoft: 'rgba(245, 158, 11, 0.48)',
    inkTitle: '#fef08a', inkBody: '#fffbeb', inkAccent: '#fbbf24',
    cardFill: 'rgba(28, 16, 4, 0.84)', cardBorder: 'rgba(251, 191, 36, 0.58)',
    footerBg: '#110802', footerInk: '#fef08a', floralA: '#fbbf24', floralB: '#f97316',
  },
  {
    id: 'vaikuntha_vishnu_laxmi',
    category: 'divine_sacred',
    defaultVideoStyle: 'palace_doors_tassel',
    defaultEmblem: 'vishnu_laxmi',
    label: { or: 'ଶ୍ରୀ ବିଷ୍ଣୁ-ଲକ୍ଷ୍ମୀ କଲ୍ୟାଣ', hi: 'श्री विष्णु-लक्ष्मी वैकुंठ', en: 'Vishnu–Laxmi Vaikuntha' },
    subtitle: { or: 'ମଙ୍ଗଳଂ ଭଗବାନ୍ ବିଷ୍ଣୁ ଓ ପଦ୍ମ', hi: 'राजा रवि वर्मा स्टाइल विष्णु-लक्ष्मी', en: 'Divine Blessings Heritage' },
    swatchGradient: 'from-emerald-950 via-teal-700 to-amber-300',
    isLight: false,
    bgTop: '#042b24', bgMid: '#0a4d40', bgBot: '#021c17',
    innerPaperTop: '#073c32', innerPaperBot: '#03241d',
    goldMain: '#fbbf24', goldBright: '#fef08a', goldSoft: 'rgba(251, 191, 36, 0.45)',
    inkTitle: '#fef08a', inkBody: '#ecfdf5', inkAccent: '#fde047',
    cardFill: 'rgba(4, 38, 31, 0.82)', cardBorder: 'rgba(251, 191, 36, 0.52)',
    footerBg: '#021712', footerInk: '#fef3c7', floralA: '#34d399', floralB: '#fbbf24',
  },
  {
    id: 'purna_kumbha_vedic',
    category: 'divine_sacred',
    defaultVideoStyle: 'gold_book_pages',
    defaultEmblem: 'kalasha',
    label: { or: 'ବୈଦିକ ପୂର୍ଣ୍ଣ-କୁମ୍ଭ ଆମନ୍ତ୍ରଣ', hi: 'वैदिक पूर्ण-कुंभ व तुलसी पत्र', en: 'Vedic Purna Kalasha Scroll' },
    subtitle: { or: 'ସୁଗନ୍ଧିତ ଚନ୍ଦନ ଓ କଳସ ପୂଜା', hi: 'चंदन, आम्रपल्लव व कलश', en: 'Sandalwood Paper & Sacred Pot' },
    swatchGradient: 'from-amber-200 via-orange-200 to-amber-700',
    isLight: true,
    bgTop: '#f3dfc1', bgMid: '#ebd1a9', bgBot: '#dec091',
    innerPaperTop: '#fffcf5', innerPaperBot: '#f8edd8',
    goldMain: '#b45309', goldBright: '#f59e0b', goldSoft: 'rgba(180, 83, 9, 0.36)',
    inkTitle: '#7c2d12', inkBody: '#451a03', inkAccent: '#b91c1c',
    cardFill: 'rgba(255, 252, 245, 0.9)', cardBorder: 'rgba(180, 83, 9, 0.35)',
    footerBg: '#78350f', footerInk: '#fffbeb', floralA: '#f59e0b', floralB: '#16a34a',
  },
  {
    id: 'mayur_vrindavan_peacock',
    category: 'divine_sacred',
    defaultVideoStyle: 'lotus_bloom_mandala',
    defaultEmblem: 'peacock',
    label: { or: 'ବୃନ୍ଦାବନ ମୟୂରପଙ୍ଖ', hi: 'वृंदावन मयूरपंख व बंसी', en: 'Vrindavan Mayur Peacock' },
    subtitle: { or: 'ମୟୂର ନୃତ୍ୟ ଓ ପଦ୍ମ ମଣ୍ଡଳ', hi: 'रंगीन मयूर व दिव्य चक्र', en: 'Royal Turquoise & Gold Mayur' },
    swatchGradient: 'from-cyan-950 via-teal-700 to-emerald-300',
    isLight: false,
    bgTop: '#062c38', bgMid: '#0b4a5e', bgBot: '#041f29',
    innerPaperTop: '#083b4d', innerPaperBot: '#052632',
    goldMain: '#fde047', goldBright: '#fef9c3', goldSoft: 'rgba(253, 224, 71, 0.42)',
    inkTitle: '#fef08a', inkBody: '#ecfeff', inkAccent: '#5eead4',
    cardFill: 'rgba(5, 36, 48, 0.8)', cardBorder: 'rgba(94, 234, 212, 0.45)',
    footerBg: '#02171f', footerInk: '#fef9c3', floralA: '#2dd4bf', floralB: '#fde047',
  },
  {
    id: 'kabutar_shanti_prem',
    category: 'divine_sacred',
    defaultVideoStyle: 'botanical_vogue_parallax',
    defaultEmblem: 'doves',
    label: { or: 'ଶାନ୍ତି କପୋତ (କବୁତର) ଆଶୀର୍ବାଦ', hi: 'सफेद कबूतर व स्वर्ग पुष्प', en: 'Peace Doves Sanctuary' },
    subtitle: { or: 'ଶୁଭ୍ର କପୋତ ଯୋଡ଼ି ଓ ଆକାଶୀ ସ୍ୱର୍ଣ୍ଣ', hi: 'दो प्यारे सफेद कबूतर व गुलाब', en: 'Sky Ivory & Twin White Doves' },
    swatchGradient: 'from-sky-100 via-white to-amber-200',
    isLight: true,
    bgTop: '#dcebf7', bgMid: '#edf5fc', bgBot: '#cde0f2',
    innerPaperTop: '#ffffff', innerPaperBot: '#f0f7fd',
    goldMain: '#0369a1', goldBright: '#eab308', goldSoft: 'rgba(3, 105, 161, 0.28)',
    inkTitle: '#0c4a6e', inkBody: '#1e293b', inkAccent: '#b45309',
    cardFill: 'rgba(255, 255, 255, 0.92)', cardBorder: 'rgba(3, 105, 161, 0.28)',
    footerBg: '#0c4a6e', footerInk: '#f0f9ff', floralA: '#38bdf8', floralB: '#f59e0b',
  },

  // 16-20: GLAM SANGEET & BARAAT PARADE
  {
    id: 'peacock_sapphire_baraat',
    category: 'glam_sangeet',
    defaultVideoStyle: 'baraat_parade_scroll',
    defaultEmblem: 'baraat',
    label: { or: 'ମୟୂର ନୀଳ ବରଯାତ୍ରୀ', hi: 'मयूर नील बारात उत्सव', en: 'Sapphire Baraat Parade' },
    subtitle: { or: 'ରାଜକୀୟ ହାତୀ-ଘୋଡ଼ି ଶୋଭାଯାତ୍ରା', hi: 'शाही हाथी-घोड़ी व बारात', en: 'Royal Blue & Baraat Scroll' },
    swatchGradient: 'from-blue-950 via-indigo-700 to-amber-300',
    isLight: false,
    bgTop: '#0b2256', bgMid: '#183f8f', bgBot: '#091840',
    innerPaperTop: '#133172', innerPaperBot: '#0a1e4b',
    goldMain: '#fbbf24', goldBright: '#fef08a', goldSoft: 'rgba(251, 191, 36, 0.45)',
    inkTitle: '#fde047', inkBody: '#f1f5f9', inkAccent: '#fcd34d',
    cardFill: 'rgba(9, 25, 62, 0.78)', cardBorder: 'rgba(251, 191, 36, 0.5)',
    footerBg: '#061230', footerInk: '#fef3c7', floralA: '#38bdf8', floralB: '#fbbf24',
  },
  {
    id: 'noir_tuxedo_gold',
    category: 'glam_sangeet',
    defaultVideoStyle: 'velvet_curtains_spotlight',
    defaultEmblem: 'monogram',
    label: { or: 'ବ୍ଲାକ୍-ଟାଇ ଓ ସାମ୍ପେନ୍ ଗୋଲ୍ଡ', hi: 'ब्लैक-टाई व गोल्ड सगाई', en: 'Midnight Noir & 24K Gold' },
    subtitle: { or: 'ରିସେପ୍ସନ୍, ସଙ୍ଗୀତ ଓ ରିଙ୍ଗ୍ ପାର୍ଟି', hi: 'मॉडर्न सगाई व कॉकटेल नाइट', en: 'Luxury Black Velvet & Spark' },
    swatchGradient: 'from-neutral-950 via-zinc-800 to-amber-300',
    isLight: false,
    bgTop: '#0a0a0c', bgMid: '#18181f', bgBot: '#050507',
    innerPaperTop: '#14141a', innerPaperBot: '#09090d',
    goldMain: '#e5b84b', goldBright: '#fef08a', goldSoft: 'rgba(229, 184, 75, 0.45)',
    inkTitle: '#fef08a', inkBody: '#f4f4f5', inkAccent: '#f59e0b',
    cardFill: 'rgba(18, 18, 24, 0.85)', cardBorder: 'rgba(229, 184, 75, 0.55)',
    footerBg: '#000000', footerInk: '#fef08a', floralA: '#fbbf24', floralB: '#f4f4f5',
  },
  {
    id: 'haldi_marigold_sunshine',
    category: 'glam_sangeet',
    defaultVideoStyle: 'lotus_bloom_mandala',
    defaultEmblem: 'kalasha',
    label: { or: 'ହଳଦୀ ଗେଣ୍ଡୁ ସନ୍‌ସାଇନ୍', hi: 'पीला हल्दी गेंदा उत्सव', en: 'Haldi Marigold Sunshine' },
    subtitle: { or: 'ମଙ୍ଗଳକୃତ୍ୟ, ହଳଦୀ ଓ ମେହେନ୍ଦୀ', hi: 'मंगलकृत्य, हल्दी व मेहंदी स्पेशल', en: 'Turmeric Gold & Festive Joy' },
    swatchGradient: 'from-amber-300 via-yellow-200 to-lime-500',
    isLight: true,
    bgTop: '#fde68a', bgMid: '#fef3c7', bgBot: '#fcd34d',
    innerPaperTop: '#fffdf2', innerPaperBot: '#fef3c7',
    goldMain: '#d97706', goldBright: '#f59e0b', goldSoft: 'rgba(217, 119, 6, 0.35)',
    inkTitle: '#9a3412', inkBody: '#431407', inkAccent: '#15803d',
    cardFill: 'rgba(255, 255, 255, 0.88)', cardBorder: 'rgba(217, 119, 6, 0.38)',
    footerBg: '#9a3412', footerInk: '#fef3c7', floralA: '#f59e0b', floralB: '#16a34a',
  },
  {
    id: 'amethyst_sangeet_glam',
    category: 'glam_sangeet',
    defaultVideoStyle: 'velvet_curtains_spotlight',
    defaultEmblem: 'peacock',
    label: { or: 'ଆମେଥିଷ୍ଟ ବାଇଗଣୀ ସଙ୍ଗୀତ', hi: 'रॉयल बैंगनी संगीत ग्लैम', en: 'Amethyst Sangeet Glam' },
    subtitle: { or: 'ସଙ୍ଗୀତ ନାଇଟ୍ ଓ ଡିଜେ ସ୍ପଟ୍‌ଲାଇଟ୍', hi: 'संगीत नाइट व स्टारडस्ट', en: 'Royal Purple & Fireworks' },
    swatchGradient: 'from-purple-950 via-fuchsia-800 to-amber-300',
    isLight: false,
    bgTop: '#24053a', bgMid: '#4c0b72', bgBot: '#170326',
    innerPaperTop: '#360854', innerPaperBot: '#1d0330',
    goldMain: '#f59e0b', goldBright: '#fde68a', goldSoft: 'rgba(245, 158, 11, 0.45)',
    inkTitle: '#fde68a', inkBody: '#fae8ff', inkAccent: '#f472b6',
    cardFill: 'rgba(30, 5, 48, 0.82)', cardBorder: 'rgba(244, 114, 182, 0.5)',
    footerBg: '#140221', footerInk: '#fde68a', floralA: '#f472b6', floralB: '#fbbf24',
  },
  {
    id: 'udaipur_sunset_ghodi',
    category: 'glam_sangeet',
    defaultVideoStyle: 'baraat_parade_scroll',
    defaultEmblem: 'baraat',
    label: { or: 'ଉଦୟପୁର ଗୁଲାବୀ ମହଲ ବରଯାତ୍ରୀ', hi: 'उदयपुर पिंक पैलेस व बारात', en: 'Jaipur Pink Palace Baraat' },
    subtitle: { or: 'ସଜା ଘୋଡ଼ି, ହାତୀ ଓ ଆତସବାଜି', hi: 'सजी घोड़ी, हाथी व शाही स्वागत', en: 'Coral Terracotta & Royal Arch' },
    swatchGradient: 'from-rose-400 via-orange-200 to-amber-600',
    isLight: true,
    bgTop: '#f4c7b8', bgMid: '#fae0d6', bgBot: '#e8aa96',
    innerPaperTop: '#fffaf7', innerPaperBot: '#fceae3',
    goldMain: '#b45309', goldBright: '#f59e0b', goldSoft: 'rgba(180, 83, 9, 0.35)',
    inkTitle: '#881337', inkBody: '#4a121b', inkAccent: '#b45309',
    cardFill: 'rgba(255, 252, 250, 0.9)', cardBorder: 'rgba(136, 19, 55, 0.32)',
    footerBg: '#881337', footerInk: '#fff1f2', floralA: '#fb7185', floralB: '#f59e0b',
  },
];

export const WEDDING_CARD_THEMES: Record<WeddingCardThemeId, WeddingThemePalette> = WEDDING_STUDIO_DESIGNS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<WeddingCardThemeId, WeddingThemePalette>
);

export function getWeddingDesignMeta(id: WeddingCardThemeId): WeddingThemePalette {
  return WEDDING_CARD_THEMES[id] || WEDDING_STUDIO_DESIGNS[0];
}

// ── ALL 30 MODERN / HIP-HOP LO-FI / BARAAT / BOLLYWOOD / CLASSICAL WEDDING TRACKS ──
export interface CuratedWeddingTrack extends RoyalMusicTrack {
  musicGroup: Exclude<WeddingMusicGroupId, 'all'>;
  vibeBadge: TrilingualString;
}

const WEDDING_TRACK_META_MAP: Record<
  string,
  { group: Exclude<WeddingMusicGroupId, 'all'>; vibeBadge: TrilingualString }
> = {
  wed_breaking_bollywood: {
    group: 'baraat_bollywood',
    vibeBadge: { or: 'ବରଯାତ୍ରୀ DJ ଓ ବଲିଉଡ୍ ବିଟ୍', hi: 'बारात DJ व बॉलीवुड बीट (इंस्ट्रुमेंटल)', en: 'Baraat DJ & High-Energy Bollywood' },
  },
  wed_bollywood_groove: {
    group: 'baraat_bollywood',
    vibeBadge: { or: 'ବଲିଉଡ୍ ଢୋଲକ୍ ଓ ଶହନାଇ ଗ୍ରୁଭ୍', hi: 'बॉलीवुड देसी ढोलक व शहनाई स्टाइल', en: 'Desi Wedding Groove & Dholak' },
  },
  bday_celebration: {
    group: 'baraat_bollywood',
    vibeBadge: { or: 'ସଙ୍ଗୀତ ଡ୍ୟାନ୍ସ ପାର୍ଟି ଗ୍ରୁଭ୍', hi: 'संगीत व बारात डांस बीट', en: 'Upbeat Sangeet Dance Floor' },
  },
  bday_magic_fireworks: {
    group: 'baraat_bollywood',
    vibeBadge: { or: 'ବରଯାତ୍ରୀ ଆତସବାଜି ଏଣ୍ଟ୍ରି', hi: 'बारात आतिशबाज़ी ग्रैंड एंट्री', en: 'Grand Baraat Fireworks Fanfare' },
  },
  wed_royal_coupling: {
    group: 'baraat_bollywood',
    vibeBadge: { or: 'ଉଦୟପୁର ରାଜମହଲ ଷ୍ଟ୍ରିଙ୍ଗ୍ସ', hi: 'उदयपुर शाही महल ऑर्केस्ट्रा', en: 'Royal Palace Procession Strings' },
  },
  bday_happy_clappy: {
    group: 'baraat_bollywood',
    vibeBadge: { or: 'ହଳଦୀ-ମେହେନ୍ଦୀ କ୍ଲାପ୍ ବିଟ୍', hi: 'हल्दी-मेहंदी क्लैप व ढोल बीट', en: 'Haldi Fun Clapping Groove' },
  },
  pce_holizna_morning: {
    group: 'hiphop_lofi',
    vibeBadge: { or: 'ମଡର୍ଣ୍ଣ ହିପ୍-ହପ୍ ଚିଲ୍ ବିଟ୍', hi: 'मॉडर्न हिप-हॉप लो-फ़ाई (Reels)', en: 'Modern Hip-Hop Lo-Fi Groove' },
  },
  pce_holizna_sunny: {
    group: 'hiphop_lofi',
    vibeBadge: { or: 'ହିପ୍-ହପ୍ ସନ୍‌ସାଇନ୍ ଗ୍ରୁଭ୍', hi: 'कूल हिप-हॉप गोल्डन बीट', en: 'Golden Hour Chillhop Beat' },
  },
  pce_holizna_daydreams: {
    group: 'hiphop_lofi',
    vibeBadge: { or: 'ଡ୍ରିମି Lo-Fi ହିପ୍-ହପ୍', hi: 'ड्रीमी Lo-Fi हिप-हॉप कपल थीम', en: 'Dreamy Couples Chillhop' },
  },
  rom_lofi_sweetheart: {
    group: 'hiphop_lofi',
    vibeBadge: { or: 'ସ୍ୱିଟ୍‌ହାର୍ଟ୍ ହିପ୍-ହପ୍ ଲଭ୍ ବିଟ୍', hi: 'रोमांटिक हिप-हॉप रील्स बीट', en: 'Sweetheart Hip-Hop Love Beat' },
  },
  bhk_meditating_beat: {
    group: 'hiphop_lofi',
    vibeBadge: { or: 'ଫ୍ୟୁଜନ୍ ଟ୍ରାପ୍-ସ୍ପିରିଚୁଆଲ୍ ବିଟ୍', hi: 'मॉडर्न फ्यूज़न बीट (बिना लिरिक्स)', en: 'Modern Atmospheric Fusion Beat' },
  },
  bday_city_sunshine: {
    group: 'hiphop_lofi',
    vibeBadge: { or: 'ସିଟି ଅର୍ବାନ୍ ପପ୍-ହିପ୍ ବିଟ୍', hi: 'अर्बन मॉडर्न पॉप व रील्स बीट', en: 'Urban Modern Save-the-Date Vibe' },
  },
  wed_canon_piano: {
    group: 'romantic_pop',
    vibeBadge: { or: 'ବ୍ରାଇଡାଲ୍ ଏଣ୍ଟ୍ରି ଗ୍ରାଣ୍ଡ ପିଆନୋ', hi: 'ब्राइडल एंट्री शाही पियानो', en: 'Bridal Entry Grand Piano' },
  },
  rom_inspiration: {
    group: 'romantic_pop',
    vibeBadge: { or: 'ସିନେମାଟିକ୍ ଲଭ୍ ଭାଓଲିନ୍', hi: 'सिनेमैटिक लव स्टोरी वायोलिन', en: 'Cinematic Love Violin & Keys' },
  },
  rom_dream_pop: {
    group: 'romantic_pop',
    vibeBadge: { or: 'ଆଧୁନିକ ଡ୍ରିମ୍-ପପ୍ ରିଲ୍ସ', hi: 'मॉडर्न ड्रीम पॉप रिसेप्शन', en: 'Modern Dream-Pop Sparkle' },
  },
  rom_guitar_mellow: {
    group: 'romantic_pop',
    vibeBadge: { or: 'ଅନପ୍ଲଗ୍‌ଡ୍ ଆକାଉଷ୍ଟିକ୍ ଗିଟାର୍', hi: 'अनप्लग्ड अकॉस्टिक गिटार वाइब', en: 'Unplugged Guitar Romantic' },
  },
  rom_hold_love: {
    group: 'romantic_pop',
    vibeBadge: { or: 'ହୃଦୟସ୍ପର୍ଶୀ କପଲ୍ ପିଆନୋ', hi: 'दिल छू लेने वाला कपल पियानो', en: 'Heartfelt Couple Ballad' },
  },
  rom_sincere_love: {
    group: 'romantic_pop',
    vibeBadge: { or: 'ମଧୁର ସନ୍ଧ୍ୟା ପ୍ରେମ ଧୁନ୍', hi: 'कोमल संध्या लव मेलोडी', en: 'Soft Evening Love Theme' },
  },
  bhk_auspicious_flutes: {
    group: 'classic_flute',
    vibeBadge: { or: 'ମଙ୍ଗଳମୟ ଅସଲି ବାଂସୁରୀ', hi: 'शुभ मंगल असली बाँसुरी', en: 'Live Sacred Bansuri Flute' },
  },
  bhk_pan_flute: {
    group: 'classic_flute',
    vibeBadge: { or: 'ମଧୁର ପ୍ୟାନ୍-ବଂଶୀ ଆଶୀର୍ବାଦ', hi: 'मधुर पैन-बाँसुरी आशीर्वाद', en: 'Expressive Ceremonial Flute' },
  },
  bhk_serenity_temple: {
    group: 'classic_flute',
    vibeBadge: { or: 'ମନ୍ଦିର ମଙ୍ଗଳ ଘଣ୍ଟା ଓ ନାଦ', hi: 'मंदिर मंगल ध्वनि व आरती', en: 'South/East Temple Serenade' },
  },
  wed_nomadic_sunset: {
    group: 'classic_flute',
    vibeBadge: { or: 'ରାଜସ୍ଥାନୀ ସିତାର୍ ଓ ସନ୍ଧ୍ୟା', hi: 'राजस्थानी महल सितार शाम', en: 'Heritage Dusk & Sitar Feel' },
  },
  wed_waltz_naseem: {
    group: 'classic_flute',
    vibeBadge: { or: 'ନିର୍ବନ୍ଧ ଓ ରିସେପ୍ସନ୍ ୱାଲ୍ଟଜ୍', hi: 'सगाई व रिसेप्शन मधुर वाल्ट्ज़', en: 'Graceful Sagai Waltz Strings' },
  },
  bhk_kalimba_relax: {
    group: 'classic_flute',
    vibeBadge: { or: 'ମଧୁର ଜଳତରଙ୍ଗ ଝଙ୍କାର', hi: 'शीतल कालिम्बा झंकार', en: 'Crystal Chimes & Blessings' },
  },
  bhk_shiva_blossom: {
    group: 'celebration_extra',
    vibeBadge: { or: 'ଶିବ-ଶକ୍ତି ପବିତ୍ର ମନ୍ତ୍ର ନାଦ', hi: 'पावन शिव-गौरी ध्यान वाद्य', en: 'Mystical Devotional Halo' },
  },
  pce_lovely_piano: {
    group: 'celebration_extra',
    vibeBadge: { or: 'ଭାବପୂର୍ଣ୍ଣ ସୋଲୋ ପିଆନୋ', hi: 'सुंदर सोलो ग्रैंड पियानो', en: 'Tender Solo Grand Piano' },
  },
  pce_nostalgic_piano: {
    group: 'celebration_extra',
    vibeBadge: { or: 'ପରିବାର ସ୍ମୃତି ମଧୁର ପିଆନୋ', hi: 'परिवार स्नेह भावनात्मक पियानो', en: 'Warm Family Memory Keys' },
  },
  pce_infinite_peace: {
    group: 'celebration_extra',
    vibeBadge: { or: 'ଶାନ୍ତି ধ্যାନ ଓ ମଙ୍ଗଳ ଆଶୀର୍ବାଦ', hi: 'असीम शांति आशीर्वाद थीम', en: 'Infinite Peace Sanctuary' },
  },
  bday_happy_song: {
    group: 'celebration_extra',
    vibeBadge: { or: 'ଖୁସି ଉତ୍ସବ କ୍ଲାସିକ୍ ଧୁନ୍', hi: 'उत्सव क्लासिक सेलिब्रेशन', en: 'Joyful Classic Celebration' },
  },
  bday_happy_ukulele: {
    group: 'celebration_extra',
    vibeBadge: { or: 'ହସଖୁସି ଉକୁଲେଲେ ଭାଇବ୍', hi: 'हँसी-खुशी उकुलेले वाइब', en: 'Bright Happy Ukulele Strum' },
  },
};

export const WEDDING_MUSIC_GROUPS: ReadonlyArray<{
  id: WeddingMusicGroupId;
  emoji: string;
  label: TrilingualString;
}> = [
  { id: 'all', emoji: '🎶', label: { or: 'ସମସ୍ତ ୩୦ ସଙ୍ଗୀତ', hi: 'सभी ३० संगीत', en: 'All 30 Tracks' } },
  { id: 'baraat_bollywood', emoji: '🥁', label: { or: 'ବରଯାତ୍ରୀ ଓ ବଲିଉଡ୍ DJ', hi: 'बारात DJ व बॉलीवुड', en: 'Baraat & Bollywood' } },
  { id: 'hiphop_lofi', emoji: '🎧', label: { or: 'ହିପ୍-ହପ୍ ଓ Lo-Fi', hi: 'मॉडर्न हिप-हॉप व Lo-Fi', en: 'Hip-Hop & Lo-Fi' } },
  { id: 'romantic_pop', emoji: '💖', label: { or: 'ରୋମାଣ୍ଟିକ୍ ପିଆନୋ', hi: 'रोमांटिक पियानो व पॉप', en: 'Romantic & Piano' } },
  { id: 'classic_flute', emoji: '🪈', label: { or: 'ବାଂସୁରୀ ଓ ରାଜମହଲ', hi: 'मंगल बाँसुरी व महल', en: 'Flute & Heritage' } },
];

export interface RegionalMusicRecommendation {
  regionTitle: TrilingualString;
  instrumentHighlight: TrilingualString;
  recommendedTrackId: string;
  tracks: CuratedWeddingTrack[];
}

const REGION_LEADERS: readonly {
  states: Set<string>;
  regionTitle: TrilingualString;
  instrumentHighlight: TrilingualString;
  leadTrackId: string;
  topTrackIds: string[];
}[] = [
  {
    states: new Set(['Odisha', 'West Bengal', 'Assam', 'Bihar', 'Jharkhand', 'Tripura', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Arunachal Pradesh', 'Sikkim']),
    regionTitle: { or: 'ପୂର୍ବ ଭାରତ • ଓଡ଼ିଆ-ବଙ୍ଗଳା ବରଯାତ୍ରୀ, ବାଂସୁରୀ ଓ ହିପ୍-ହପ୍', hi: 'पूर्व भारत विशेष • मंगल बाँसुरी, बारात ढोल व हिप-हॉप', en: 'East India Mix • Mangal Flute, Baraat Beat & Hip-Hop' },
    instrumentHighlight: { or: '୩୦ଟି କପିରାଇଟ୍-ମୁକ୍ତ ସଙ୍ଗୀତ (ବରଯାତ୍ରୀ ଢୋଲ୍ + ହିପ୍-ହପ୍ + ବାଂସୁରୀ)', hi: '३० कॉपीराइट-मुक्त स्टूडियो ट्रैक (बारात ढोल + हिप-हॉप + बाँसुरी)', en: '30 Copyright-Safe Studio Tracks (Baraat Beats + Modern Hip-Hop + Flute)' },
    leadTrackId: 'wed_bollywood_groove',
    topTrackIds: ['wed_bollywood_groove', 'wed_breaking_bollywood', 'pce_holizna_morning', 'rom_lofi_sweetheart', 'bhk_auspicious_flutes', 'wed_canon_piano'],
  },
  {
    states: new Set(['Punjab', 'Delhi', 'Haryana', 'Chandigarh', 'Uttar Pradesh', 'Uttarakhand', 'Himachal Pradesh', 'Jammu and Kashmir', 'Ladakh', 'Madhya Pradesh', 'Chhattisgarh']),
    regionTitle: { or: 'ଉତ୍ତର ଭାରତ • ପଞ୍ଜାବୀ ବରଯାତ୍ରୀ ଢୋଲ୍ ଓ ହିପ୍-ହପ୍ DJ', hi: 'उत्तर भारत विशेष • बारात DJ ढोल, हिप-हॉप व बॉलीवुड', en: 'North India Mix • Baraat Dhol DJ, Hip-Hop & Bollywood' },
    instrumentHighlight: { or: '୩୦ଟି ଜୋଶିଲା ବରଯାତ୍ରୀ ଢୋଲ୍, ହିପ୍-ହପ୍ ଓ ରୋମାଣ୍ଟିକ୍ ସଙ୍ଗୀତ', hi: '३० धमाकेदार बारात ढोल, हिप-हॉप रील्स व रोमांटिक ट्रैक', en: '30 High-Energy Baraat Dhol, Chill Hip-Hop & Bridal Piano Tracks' },
    leadTrackId: 'wed_breaking_bollywood',
    topTrackIds: ['wed_breaking_bollywood', 'bday_celebration', 'pce_holizna_sunny', 'wed_bollywood_groove', 'rom_lofi_sweetheart', 'wed_canon_piano'],
  },
  {
    states: new Set(['Rajasthan', 'Gujarat', 'Maharashtra', 'Goa', 'Dadra and Nagar Haveli and Daman and Diu']),
    regionTitle: { or: 'ପଶ୍ଚିମ ଭାରତ • ରାଜୱାଡ଼ି ମହଲ, ବରଯାତ୍ରୀ ଓ ହିପ୍-ହପ୍', hi: 'पश्चिम भारत विशेष • रजवाड़ी महल, सितार, बारात व हिप-हॉप', en: 'West India Mix • Rajwadi Palace, Baraat & Modern Hip-Hop' },
    instrumentHighlight: { or: '୩୦ଟି ରାଜମହଲ ଷ୍ଟ୍ରିଙ୍ଗ୍ସ, ବରଯାତ୍ରୀ ଗ୍ରୁଭ୍ ଓ ମଡର୍ଣ୍ଣ ହିପ୍-ହପ୍', hi: '३० रजवाड़ी सितार, बारात ढोलक व मॉडर्न हिप-हॉप ट्रैक', en: '30 Udaipur Palace Strings, Baraat Groove & Hip-Hop Tracks' },
    leadTrackId: 'wed_nomadic_sunset',
    topTrackIds: ['wed_nomadic_sunset', 'wed_royal_coupling', 'wed_breaking_bollywood', 'pce_holizna_daydreams', 'wed_bollywood_groove', 'rom_dream_pop'],
  },
  {
    states: new Set(['Tamil Nadu', 'Andhra Pradesh', 'Telangana', 'Karnataka', 'Kerala', 'Puducherry', 'Lakshadweep', 'Andaman and Nicobar Islands']),
    regionTitle: { or: 'ଦକ୍ଷିଣ ଭାରତ • ମନ୍ଦିର ବାଦ୍ୟ, ବଂଶୀ, ପିଆନୋ ଓ ହିପ୍-ହପ୍', hi: 'दक्षिण भारत विशेष • मंदिर बाँसुरी, क्लासिकल व मॉडर्न बीट', en: 'South India Mix • Temple Flute, Classical & Modern Beats' },
    instrumentHighlight: { or: '୩୦ଟି ମନ୍ଦିର ବାଂସୁରୀ, କ୍ଲାସିକାଲ୍ ଓ ଆଧୁନିକ ହିପ୍-ହପ୍ ବିଟ୍', hi: '३० मंदिर मधुर बाँसुरी, शास्त्रीय वायोलिन व आधुनिक बीट्स', en: '30 Temple Flute, Classical Strings & Modern Beat Tracks' },
    leadTrackId: 'wed_royal_coupling',
    topTrackIds: ['wed_royal_coupling', 'bhk_serenity_temple', 'wed_canon_piano', 'bhk_auspicious_flutes', 'pce_holizna_morning', 'wed_bollywood_groove'],
  },
];

/**
 * Returns ALL 30 genuine CC0 MP3 tracks from ROYAL_MUSIC_TRACKS, smartly ordered
 * so the region + ceremony top recommendations appear right at the top.
 */
export function getRegionalWeddingMusicRecommendation(
  stateEn: string,
  ceremonyId: WeddingCeremonyId
): RegionalMusicRecommendation {
  const prof = REGION_LEADERS.find((p) => p.states.has(stateEn)) || REGION_LEADERS[0];
  const ceremonyOverride: Partial<Record<WeddingCeremonyId, string>> = {
    ring_ceremony: 'rom_lofi_sweetheart',
    save_the_date: 'pce_holizna_morning',
    haldi_mehendi: 'wed_bollywood_groove',
    sangeet_night: 'wed_breaking_bollywood',
    baraat_procession: 'wed_breaking_bollywood',
    reception: 'wed_canon_piano',
  };

  const recommendedTrackId = ceremonyOverride[ceremonyId] || prof.leadTrackId;
  const prioritized = new Set<string>([recommendedTrackId, ...prof.topTrackIds]);

  const toCurated = (tr: RoyalMusicTrack): CuratedWeddingTrack => {
    const meta = WEDDING_TRACK_META_MAP[tr.id];
    return {
      ...tr,
      musicGroup: meta?.group || 'celebration_extra',
      vibeBadge: meta?.vibeBadge || tr.moodTag,
    };
  };

  const topTracks: CuratedWeddingTrack[] = [];
  for (const id of prioritized) {
    topTracks.push(toCurated(getRoyalMusicTrack(id)));
  }
  const restTracks: CuratedWeddingTrack[] = ROYAL_MUSIC_TRACKS.filter((t) => !prioritized.has(t.id)).map(toCurated);

  return {
    regionTitle: prof.regionTitle,
    instrumentHighlight: prof.instrumentHighlight,
    recommendedTrackId,
    tracks: [...topTracks, ...restTracks], // Exactly all 30 tracks!
  };
}

export function getWeddingCeremonyMeta(id: WeddingCeremonyId): WeddingCeremonyMeta {
  return WEDDING_CEREMONIES.find((c) => c.id === id) || WEDDING_CEREMONIES[0];
}

function addDaysIso(baseIso: string, days: number): string {
  const m = baseIso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const dt = m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : new Date();
  dt.setDate(dt.getDate() + days);
  const y = dt.getFullYear();
  const mo = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${mo}-${d}`;
}

export function buildDefaultProgrammes(weddingDateIso: string, lagnaTime = '07:30 PM'): WeddingProgramItem[] {
  return [
    {
      id: 'ring_ceremony',
      enabled: true,
      dateStr: addDaysIso(weddingDateIso, -15),
      timeStr: '06:00 PM',
      title: { or: 'ଶୁଭ ନିର୍ବନ୍ଧ ଓ ମୁଦି ପିନ୍ଧା (Ring Ceremony)', hi: 'सगाई व रिंग सेरेमनी', en: 'Ring Ceremony & Sagai' },
    },
    {
      id: 'haldi',
      enabled: true,
      dateStr: addDaysIso(weddingDateIso, -1),
      timeStr: '10:30 AM',
      title: { or: 'ମଙ୍ଗଳକୃତ୍ୟ, ଗାତ୍ରହରିଦ୍ରା ଓ ମେହେନ୍ଦୀ', hi: 'मंगलकृत्य, हल्दी व मेहंदी', en: 'Mangalkrutya, Haldi & Mehendi' },
    },
    {
      id: 'sangeet',
      enabled: false,
      dateStr: addDaysIso(weddingDateIso, -1),
      timeStr: '07:30 PM',
      title: { or: 'ସଙ୍ଗୀତ ସନ୍ଧ୍ୟା ଓ ନୃତ୍ୟ', hi: 'संगीत संध्या व नृत्य', en: 'Sangeet Musical Night' },
    },
    {
      id: 'baraat',
      enabled: true,
      dateStr: weddingDateIso,
      timeStr: '06:30 PM',
      title: { or: 'ବରାନୁଗମନ ଓ ବରଯାତ୍ରୀ ସ୍ୱାଗତ', hi: 'बारात स्वागत व वरमाला', en: 'Baranugaman (Baraat Arrival)' },
    },
    {
      id: 'vivaha',
      enabled: true,
      dateStr: weddingDateIso,
      timeStr: lagnaTime,
      title: { or: 'ଶୁଭ ବିବାହ ଓ ପାଣିଗ୍ରହଣ', hi: 'शुभ विवाह एवं पाणिग्रहण', en: 'Marriage & Panigrahan' },
    },
    {
      id: 'reception',
      enabled: true,
      dateStr: addDaysIso(weddingDateIso, 2),
      timeStr: '07:00 PM',
      title: { or: 'ଶୁଭ ପ୍ରୀତିଭୋଜନ (Reception)', hi: 'शुभ प्रीतिभोज (रिसेप्शन)', en: 'Reception & Priti Bhojana' },
    },
  ];
}

export function buildCoupleHashtag(groomName: string, brideName: string): string {
  const cleanFirst = (raw: string) =>
    (raw || '')
      .replace(/\(.*?\)/g, '')
      .trim()
      .split(/\s+/)[0]
      ?.replace(/[^a-zA-Z\u0900-\u097F\u0B00-\u0B7F]/g, '') || '';
  const g = cleanFirst(groomName) || 'Groom';
  const b = cleanFirst(brideName) || 'Bride';
  return `#${g}Weds${b}`;
}

export function buildDefaultWeddingInviteSpec(params: {
  result: AdvancedMilanResult;
  language: LangCode;
  groomCity: string;
  brideCity: string;
  stateEn: string;
  groomPhotoDataUrl?: string;
  bridePhotoDataUrl?: string;
}): WeddingInviteSpec {
  const { result, language, groomCity, brideCity, stateEn, groomPhotoDataUrl, bridePhotoDataUrl } = params;
  const firstMuhurta = result.muhurta?.upcomingVivahaDates?.[0];
  const fallbackDate = new Date(Date.now() + 45 * 86400 * 1000).toISOString().slice(0, 10);
  const weddingDateStr = firstMuhurta?.dateIso || fallbackDate;
  const regionRec = getRegionalWeddingMusicRecommendation(stateEn, 'shubha_vivaha');
  const cityClean = groomCity.split(',')[0].trim() || brideCity.split(',')[0].trim() || '';
  const leadDesign = WEDDING_STUDIO_DESIGNS[0];

  return {
    ceremonyId: 'shubha_vivaha',
    themeId: leadDesign.id,
    videoStyle: leadDesign.defaultVideoStyle,
    sacredEmblem: leadDesign.defaultEmblem,
    durationSec: 15,
    language,
    stateEn,
    cityLabel: cityClean,
    groomName: result.groomName,
    groomNickName: '',
    groomParents: '',
    groomCity: groomCity || cityClean,
    groomPhotoDataUrl,
    groomFamilyMembers: [],
    brideName: result.brideName,
    brideNickName: '',
    brideParents: '',
    brideCity: brideCity || cityClean,
    bridePhotoDataUrl,
    brideFamilyMembers: [],
    hashtag: buildCoupleHashtag(result.groomName, result.brideName),
    weddingDateStr,
    muhurtaTimeStr: '07:30 PM',
    dressCode: WEDDING_CEREMONIES[0].defaultDressCode[language],
    venueName: cityClean,
    venueAddress: `${cityClean}${stateEn ? `, ${stateEn}` : ''}`,
    rsvpPhone: '',
    complimentsFrom: '',
    awaitingPresenceBy: '',
    includeMapsQr: true,
    programmes: buildDefaultProgrammes(weddingDateStr, '07:30 PM'),
    totalGunaScore: result.totalScore,
    holisticPct: result.loveMarriageAnalysis?.soulmateScore ?? result.compatibilityIndex,
    groomRashiNakshatra: `${result.groomMoon.sign} (${result.groomMoon.nakshatra})`,
    brideRashiNakshatra: `${result.brideMoon.sign} (${result.brideMoon.nakshatra})`,
    musicTrackId: regionRec.recommendedTrackId,
    customAudioStartSec: 0,
    showPreviewWatermark: true,
  };
}
