export type MalaSkinId =
  | 'rudraksha'
  | 'tulasi'
  | 'sphatika'
  | 'kamal_gatta'
  | 'rakta_chandan'
  | 'navaratna';

export interface MalaSkinDef {
  id: MalaSkinId;
  emoji: string;
  isFree: boolean;
  name: { or: string; hi: string; en: string };
  tradition: { or: string; hi: string; en: string };
  offStops: [string, string, string];
  onStops: [string, string, string];
  offStroke: string;
  onStroke: string;
  quarterStroke: string;
  arcColor: string;
  orbBgClass: string;
  orbBorderClass: string;
  swatchClass: string;
  /** Optional 9-gem alternating colors for Imperial Navaratna */
  navaratnaColors?: [string, string, string][];
}

export const FREE_MALA_SKIN_IDS = new Set<string>(['rudraksha', 'tulasi']);

export const VEDIC_MALA_SKINS: MalaSkinDef[] = [
  {
    id: 'rudraksha',
    emoji: '🟤',
    isFree: true,
    name: { or: '୫-ମୁଖୀ ରୁଦ୍ରାକ୍ଷ', hi: '५-मुखी रुद्राक्ष', en: '5-Mukhi Rudraksha' },
    tradition: { or: 'ଶୈବ ଓ ସର୍ବଦେବତା ସାଧନା', hi: 'शैव एवं सर्वदेवता साधना', en: 'Shiva and every deity' },
    offStops: ['#a1623b', '#6b3416', '#260f04'],
    onStops: ['#fef9c3', '#f59e0b', '#92400e'],
    offStroke: '#3e1e0d',
    onStroke: '#fef08a',
    quarterStroke: '#fde047',
    arcColor: '#f59e0b',
    orbBgClass: 'from-[#3b1c0c] via-[#130b14] to-cosmic-950',
    orbBorderClass: 'border-cosmic-gold/65',
    swatchClass: 'from-amber-700 to-stone-900',
  },
  {
    id: 'tulasi',
    emoji: '🌿',
    isFree: true,
    name: { or: 'ବୃନ୍ଦାବନ ତୁଳସୀ ମାଳା', hi: 'वृंदावन तुलसी माला', en: 'Vrindavan Tulasi Mala' },
    tradition: { or: 'ବିଷ୍ଣୁ, କୃଷ୍ଣ, ରାମ ଓ ଜଗନ୍ନାଥ', hi: 'विष्णु, कृष्ण, राम एवं जगन्नाथ', en: 'Vishnu, Krishna, Rama & Jagannath' },
    offStops: ['#d6c29f', '#8c724b', '#3a2c18'],
    onStops: ['#ecfccb', '#84cc16', '#365314'],
    offStroke: '#4d3c23',
    onStroke: '#d9f99d',
    quarterStroke: '#bef264',
    arcColor: '#84cc16',
    orbBgClass: 'from-[#283316] via-[#0d1409] to-cosmic-950',
    orbBorderClass: 'border-lime-400/65',
    swatchClass: 'from-amber-200 via-lime-700 to-stone-900',
  },
  {
    id: 'sphatika',
    emoji: '💎',
    isFree: false,
    name: { or: 'ହିମାଳୟ ସ୍ଫଟିକ ମାଳା', hi: 'हिमालय स्फटिक माला', en: 'Himalayan Sphatika' },
    tradition: { or: 'ଶୀତଳ ଚନ୍ଦ୍ର, ଶିବ ଓ ସରସ୍ୱତୀ', hi: 'शीतल चंद्र, शिव एवं सरस्वती', en: 'Moon, Shiva & Saraswati' },
    offStops: ['#e0f2fe', '#7dd3fc', '#0369a1'],
    onStops: ['#ffffff', '#38bdf8', '#0284c7'],
    offStroke: '#075985',
    onStroke: '#bae6fd',
    quarterStroke: '#ffffff',
    arcColor: '#38bdf8',
    orbBgClass: 'from-[#0c2742] via-[#071324] to-cosmic-950',
    orbBorderClass: 'border-sky-300/70',
    swatchClass: 'from-white via-sky-300 to-cyan-700',
  },
  {
    id: 'kamal_gatta',
    emoji: '🌸',
    isFree: false,
    name: { or: 'କମଳଗଟ୍ଟା (ମହାଲକ୍ଷ୍ମୀ)', hi: 'कमलगट्टा (महालक्ष्मी)', en: 'Kamal Gatta Lotus Gold' },
    tradition: { or: 'ମହାଲକ୍ଷ୍ମୀ, କନକଧାରା ଓ ଶ୍ରୀସୂକ୍ତ', hi: 'महालक्ष्मी, कनकधारा एवं श्रीसूक्त', en: 'Mahalakshmi, Kanakadhara & Shri Sukta' },
    offStops: ['#5c3a47', '#2f1922', '#14080d'],
    onStops: ['#ffe4e6', '#fb7185', '#9f1239'],
    offStroke: '#4c1d30',
    onStroke: '#fecdd3',
    quarterStroke: '#fde047',
    arcColor: '#fb7185',
    orbBgClass: 'from-[#421227] via-[#1b0812] to-cosmic-950',
    orbBorderClass: 'border-rose-400/70',
    swatchClass: 'from-rose-400 via-pink-800 to-amber-400',
  },
  {
    id: 'rakta_chandan',
    emoji: '🔴',
    isFree: false,
    name: { or: 'ମହୀଶୂର ରକ୍ତ ଚନ୍ଦନ', hi: 'मैसूर रक्त चंदन', en: 'Mysore Rakta-Chandan' },
    tradition: { or: 'ଦୁର୍ଗା, ହନୁମାନ, ଗଣେଶ ଓ ମଙ୍ଗଳ', hi: 'दुर्गा, हनुमान, गणेश एवं मंगल', en: 'Durga, Hanuman, Ganesha & Mangal' },
    offStops: ['#9a3412', '#5c180a', '#240702'],
    onStops: ['#fed7aa', '#f97316', '#9a3412'],
    offStroke: '#450a0a',
    onStroke: '#fdba74',
    quarterStroke: '#fde047',
    arcColor: '#f97316',
    orbBgClass: 'from-[#4a150b] via-[#1c0806] to-cosmic-950',
    orbBorderClass: 'border-orange-400/70',
    swatchClass: 'from-orange-400 via-red-700 to-rose-950',
  },
  {
    id: 'navaratna',
    emoji: '👑',
    isFree: false,
    name: { or: 'ରାଜକୀୟ ନବରତ୍ନ ମାଳା', hi: 'राजसी नवरत्न माला', en: 'Imperial Navaratna 9-Gems' },
    tradition: { or: 'ସମ୍ପୂର୍ଣ୍ଣ ନବଗ୍ରହ ଶାନ୍ତି ଅନୁଷ୍ଠାନ', hi: 'संपूर्ण नवग्रह शांति अनुष्ठान', en: 'Japa for all nine grahas' },
    offStops: ['#a78bfa', '#4c1d95', '#1e1b4b'],
    onStops: ['#fef9c3', '#f59e0b', '#7c3aed'],
    offStroke: '#312e81',
    onStroke: '#fde68a',
    quarterStroke: '#ffffff',
    arcColor: '#c084fc',
    orbBgClass: 'from-[#2e1065] via-[#130b2e] to-cosmic-950',
    orbBorderClass: 'border-violet-300/70',
    swatchClass: 'from-rose-400 via-amber-300 to-violet-500',
    navaratnaColors: [
      ['#fecaca', '#dc2626', '#7f1d1d'], // Ruby - Surya
      ['#f8fafc', '#cbd5e1', '#64748b'], // Pearl - Chandra
      ['#fed7aa', '#ea580c', '#7c2d12'], // Coral - Mangala
      ['#bbf7d0', '#16a34a', '#14532d'], // Emerald - Budha
      ['#fef08a', '#eab308', '#713f12'], // Yellow Sapphire - Guru
      ['#e0f2fe', '#93c5fd', '#1e3a8a'], // Diamond - Shukra
      ['#c7d2fe', '#4f46e5', '#1e1b4b'], // Blue Sapphire - Shani
      ['#fde68a', '#b45309', '#451a03'], // Hessonite - Rahu
      ['#a7f3d0', '#0d9488', '#134e4a'], // Cat's Eye - Ketu
    ],
  },
];

export function getMalaSkinById(id: string): MalaSkinDef {
  return VEDIC_MALA_SKINS.find(s => s.id === id) || VEDIC_MALA_SKINS[0];
}
