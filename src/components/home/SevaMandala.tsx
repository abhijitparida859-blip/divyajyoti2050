// ============================================================================
//  SEVA MANDALA — 9 Navaratna Sacred Portals (Advanced 3D Interactive Grid)
//  • Custom 3D-lit Sacred Vector Emblems with Orbital Rings for all 9 modules
//  • Interactive 3D Perspective Tilt + Cursor-Tracked Specular Spotlight
//  • Complete Trilingual Metadata (Odia / Hindi / English) + Feature Chips
// ============================================================================
import React from 'react';
import { ArrowUpRight, Sparkles } from 'lucide-react';

export interface SevaItem {
  id: string;
  emoji: string;
  labelOr: string;
  labelHi: string;
  labelEn: string;
  descOr: string;
  descHi: string;
  descEn: string;
  badgeOr: string;
  badgeHi: string;
  badgeEn: string;
  chipsOr: string[];
  chipsHi: string[];
  chipsEn: string[];
  tab: string;
  glow: string;
  accentHex: string;
  secondaryHex: string;
  border: string;
  bgGradient: string;
}

export const SEVA_ITEMS: SevaItem[] = [
  {
    id: 'jataka',
    emoji: '🔮',
    labelOr: 'ଜନ୍ମ କୁଣ୍ଡଳୀ ଓ ଜାତକ',
    labelHi: 'जन्म कुंडली व जातक',
    labelEn: 'Vedic Birth Chart (Kundali)',
    descOr: '୨୭-ଅଧ୍ୟାୟ ବୈଦିକ ଜାତକ ଗ୍ରନ୍ଥ, ଷୋଡ଼ଶ ବର୍ଗ, ବିଂଶୋତ୍ତରୀ ଦଶା ଓ ଯୋଗ ବିଚାର',
    descHi: '२७-अध्याय वैदिक जातक ग्रंथ, षोडश वर्ग, विंशोत्तरी दशा व राजयोग विचार',
    descEn: '27-chapter horoscope suite with Shodashvarga, Vimshottari Dasha & Yogas',
    badgeOr: '୨୭-ଅଧ୍ୟାୟ ଗ୍ରନ୍ଥ',
    badgeHi: '२७-अध्याय ग्रंथ',
    badgeEn: '27-Tab Grantha',
    chipsOr: ['ଷୋଡ଼ଶ ବର୍ଗ', 'ବିଂଶୋତ୍ତରୀ ଦଶା', 'ଜାତକ ଗ୍ରନ୍ଥ ମୁଦ୍ରଣ'],
    chipsHi: ['षोडश वर्ग', 'विंशोत्तरी दशा', 'जातक ग्रंथ PDF'],
    chipsEn: ['16 Divisional Charts', 'Dasha Timeline', 'Book Print PDF'],
    tab: 'jataka',
    glow: 'rgba(168,85,247,0.42)',
    accentHex: '#c084fc',
    secondaryHex: '#818cf8',
    border: 'border-purple-400/45 hover:border-purple-300/80',
    bgGradient: 'linear-gradient(135deg, rgba(46,16,101,0.55) 0%, rgba(15,12,38,0.92) 55%, rgba(30,27,75,0.65) 100%)',
  },
  {
    id: 'milan',
    emoji: '❤️',
    labelOr: 'ବିବାହ ଯୋଟକ ମେଳକ',
    labelHi: 'विवाह कुंडली मिलान',
    labelEn: 'Kundali Milan (36 Guna)',
    descOr: '୩୬-ଗୁଣ ଅଷ୍ଟକୂଟ ମେଳକ, ମଙ୍ଗଳ ଦୋଷ, ନାଡ଼ୀ-ଭକୂଟ ଓ ଦଶା ସନ୍ଧି ବିଚାର',
    descHi: '३६-गुण अष्टकूट मिलान, मंगल दोष, नाड़ी-भकूट व दशा संधि विश्लेषण',
    descEn: '36-Guna Ashtakoota matching, Kuja Dosha, Navamsha overlay & remedies',
    badgeOr: '୩୬-ଗୁଣ ଅଷ୍ଟକୂଟ',
    badgeHi: '३६-गुण अष्टकूट',
    badgeEn: '36-Guna Match',
    chipsOr: ['ଅଷ୍ଟକୂଟ ୩୬ ଗୁଣ', 'ମଙ୍ଗଳ ଦୋଷ ଯାଞ୍ଚ', 'ନବାଂଶ ତୁଳନା'],
    chipsHi: ['अष्टकूट ३६ गुण', 'मंगल दोष जांच', 'नवांश तुलना'],
    chipsEn: ['Ashtakoota 36', 'Mangal Dosha', 'Navamsha Sync'],
    tab: 'milan',
    glow: 'rgba(244,63,94,0.42)',
    accentHex: '#fb7185',
    secondaryHex: '#f59e0b',
    border: 'border-rose-400/45 hover:border-rose-300/80',
    bgGradient: 'linear-gradient(135deg, rgba(76,5,25,0.55) 0%, rgba(15,12,34,0.92) 55%, rgba(69,10,25,0.65) 100%)',
  },
  {
    id: 'mala',
    emoji: '📿',
    labelOr: '୧୦୮ ରୁଦ୍ରାକ୍ଷ ଜପ ମାଳା',
    labelHi: '१०८ रुद्राक्ष जप माला',
    labelEn: '108 Rudraksha Japa Mala',
    descOr: '୧୦୮ ରୁଦ୍ରାକ୍ଷ ମନ୍ତ୍ର ଜପ, ଶ୍ରୀମନ୍ଦିର ଦିବ୍ୟ ନାଦ ଓ ନିତ୍ୟ ସଂକଳ୍ପ ଗଣନା',
    descHi: '१०८ रुद्राक्ष मंत्र जप, ४३२ Hz मंदिर नाद व नित्य संकल्प गणना',
    descEn: 'Interactive 3D Rudraksha bead physics, 432 Hz resonance & chant tracker',
    badgeOr: '୧୦୮ ମନ୍ତ୍ର ସାଧନା',
    badgeHi: '१०८ मंत्र साधना',
    badgeEn: '108 Bead Sadhana',
    chipsOr: ['୧୦୮ ରୁଦ୍ରାକ୍ଷ', 'ଦିବ୍ୟ ଓଁକାର ନାଦ', 'ସଂକଳ୍ପ ମାଳା'],
    chipsHi: ['१०८ रुद्राक्ष', '४३२ Hz नाद', 'संकल्प माला'],
    chipsEn: ['108 Rudraksha', '432 Hz Chime', 'Mala Counter'],
    tab: 'mala',
    glow: 'rgba(251,191,36,0.42)',
    accentHex: '#fbbf24',
    secondaryHex: '#f97316',
    border: 'border-amber-400/45 hover:border-amber-300/80',
    bgGradient: 'linear-gradient(135deg, rgba(69,26,3,0.58) 0%, rgba(15,12,32,0.92) 55%, rgba(67,20,7,0.65) 100%)',
  },
  {
    id: 'meditation',
    emoji: '🧘',
    labelOr: 'ପ୍ରଶାନ୍ତ ଧ୍ୟାନ ଓ ପ୍ରାଣାୟାମ',
    labelHi: 'प्रशांत ध्यान व प्राणायाम',
    labelEn: 'Dhyana & Pranayama Studio',
    descOr: 'ଶ୍ୱାସ-ପ୍ରଶ୍ୱାସ ମଣ୍ଡଳ, ଶାସ୍ତ୍ରୋକ୍ତ ପ୍ରାଣାୟାମ ଓ ୧୨ଟି ପବିତ୍ର ବୈଦିକ ଧ୍ୱନି ତରଙ୍ଗ',
    descHi: 'श्वास मण्डल, शास्त्रोक्त प्राणायाम व १२ पवित्र वैदिक ध्वनि तरंगें',
    descEn: '3D Breath Mandala, guided Pranayama cycles & 12 sacred sound frequencies',
    badgeOr: 'ପ୍ରାଣାୟାମ ଓ ନାଦ',
    badgeHi: 'प्राणायाम व नाद',
    badgeEn: 'Prana & Nada',
    chipsOr: ['ଶ୍ୱାସ ମଣ୍ଡଳ', '୧୨ ଧ୍ୱନି ତରଙ୍ଗ', 'ଧ୍ୟାନ ଟାଇମର'],
    chipsHi: ['श्वास मण्डल', '१२ ध्वनि तरंग', 'ध्यान टाइमर'],
    chipsEn: ['Breath Mandala', '12 Frequencies', 'Dhyana Timer'],
    tab: 'meditation',
    glow: 'rgba(52,211,153,0.42)',
    accentHex: '#34d399',
    secondaryHex: '#2dd4bf',
    border: 'border-emerald-400/45 hover:border-emerald-300/80',
    bgGradient: 'linear-gradient(135deg, rgba(6,78,59,0.55) 0%, rgba(12,16,34,0.92) 55%, rgba(19,78,74,0.65) 100%)',
  },
  {
    id: 'cosmos',
    emoji: '🪐',
    labelOr: 'ବ୍ରହ୍ମାଣ୍ଡ ଓ ନବଗ୍ରହ ଦର୍ଶନ',
    labelHi: 'ब्रह्मांड व नवग्रह दर्शन',
    labelEn: '3D Brahmanda Observatory',
    descOr: 'ସୌରମଣ୍ଡଳ କକ୍ଷପଥ, ୨୭ ନକ୍ଷତ୍ର ମଣ୍ଡଳ, ସୃଷ୍ଟି ତତ୍ତ୍ୱ ଓ ପୃଥିବୀ ପରିଭ୍ରମଣ ଦର୍ଶନ',
    descHi: 'सौरमंडल कक्षाएं, २७ नक्षत्र मण्डल, सृष्टि तत्त्व व पृथ्वी परिभ्रमण दर्शन',
    descEn: 'Interactive 3D solar system, 27 Nakshatra sphere, Big Bang & Earth globe',
    badgeOr: 'ତ୍ରି-ଆୟାମୀ ମଣ୍ଡଳ',
    badgeHi: 'त्रि-आयामी मण्डल',
    badgeEn: '3D Planetarium',
    chipsOr: ['ନବଗ୍ରହ କକ୍ଷପଥ', '୨୭ ନକ୍ଷତ୍ର', 'ଭୂ-ମଣ୍ଡଳ ଦର୍ଶନ'],
    chipsHi: ['नवग्रह कक्षा', '२७ नक्षत्र', 'भू-मण्डल दर्शन'],
    chipsEn: ['9 Planet Orbits', '27 Nakshatras', '3D Earth Globe'],
    tab: 'cosmos',
    glow: 'rgba(56,189,248,0.42)',
    accentHex: '#38bdf8',
    secondaryHex: '#818cf8',
    border: 'border-sky-400/45 hover:border-sky-300/80',
    bgGradient: 'linear-gradient(135deg, rgba(12,74,110,0.58) 0%, rgba(10,14,34,0.92) 55%, rgba(30,58,138,0.65) 100%)',
  },
  {
    id: 'todo',
    emoji: '✅',
    labelOr: 'ଶୁଭ କାର୍ଯ୍ୟ ଓ ନିତ୍ୟକର୍ମ ଯୋଜନା',
    labelHi: 'शुभ कार्य व नित्यकर्म योजना',
    labelEn: 'Vedic Karma & Hora Planner',
    descOr: 'ଗ୍ରହ ହୋରା, ତ୍ରିଗୁଣ ଶକ୍ତି (ସତ୍ତ୍ୱ-ରଜ-ତମ) ଓ ଶୁଭ ମୁହୂର୍ତ୍ତ ସଂଯୋଜିତ ଦୈନିକ କାର୍ଯ୍ୟ',
    descHi: 'ग्रह होरा, त्रिगुण ऊर्जा (सत्त्व-रज-तम) व शुभ मुहूर्त संयोजित दैनिक कार्य',
    descEn: 'Muhurta-synced daily tasks, Triguna balance & 3D Vedic Ghati-Pala clock',
    badgeOr: 'ହୋରା ଓ ଘଡ଼ି-ପଳ',
    badgeHi: 'होरा व घटी-पल',
    badgeEn: 'Hora & Ghati',
    chipsOr: ['ବୈଦିକ କାଳ ଘଣ୍ଟା', 'ମୁହୂର୍ତ୍ତ ସ୍ମାରକ', 'ତ୍ରିଗୁଣ ସନ୍ତୁଳନ'],
    chipsHi: ['वैदिक काल घड़ी', 'मुहूर्त स्मारक', 'त्रिगुण संतुलन'],
    chipsEn: ['3D Vedic Watch', 'Muhurta Alarms', 'Triguna Balance'],
    tab: 'todo',
    glow: 'rgba(251,146,60,0.42)',
    accentHex: '#fb923c',
    secondaryHex: '#facc15',
    border: 'border-orange-400/45 hover:border-orange-300/80',
    bgGradient: 'linear-gradient(135deg, rgba(124,45,18,0.55) 0%, rgba(15,12,32,0.92) 55%, rgba(113,63,18,0.65) 100%)',
  },
  {
    id: 'palm',
    emoji: '🖐️',
    labelOr: 'ହସ୍ତରେଖା ଓ ସାମୁଦ୍ରିକ ବିଚାର',
    labelHi: 'हस्तरेखा व सामुद्रिक विचार',
    labelEn: 'Vedic Palm Reading (Hastarekha)',
    descOr: 'ହସ୍ତରେଖା ସ୍କାନ୍, ଗ୍ରହ ପର୍ବତ, ଜୀବନ-ମସ୍ତିଷ୍କ-ହୃଦୟ ରେଖା ଓ ଶାସ୍ତ୍ରୋକ୍ତ ପ୍ରତିକାର',
    descHi: 'हस्तरेखा स्कैन, ग्रह पर्वत, जीवन-मस्तिष्क-हृदय रेखा व शास्त्रोक्त प्रतिकार',
    descEn: 'Live palm line scanner, planetary mounts, life/heart/fate lines & remedies',
    badgeOr: 'ସାମୁଦ୍ରିକ ଶାସ୍ତ୍ର',
    badgeHi: 'सामुद्रिक शास्त्र',
    badgeEn: 'Samudrika AI',
    chipsOr: ['ହସ୍ତରେଖା ସ୍କାନ୍', 'ଗ୍ରହ ପର୍ବତ', 'ଭାଗ୍ୟ ଓ ପ୍ରତିକାର'],
    chipsHi: ['हस्तरेखा स्कैन', 'ग्रह पर्वत', 'भाग्य व प्रतिकार'],
    chipsEn: ['Palm Line Scan', 'Planetary Mounts', 'Vedic Remedies'],
    tab: 'palm',
    glow: 'rgba(236,72,153,0.42)',
    accentHex: '#f472b6',
    secondaryHex: '#c084fc',
    border: 'border-pink-400/45 hover:border-pink-300/80',
    bgGradient: 'linear-gradient(135deg, rgba(131,24,67,0.55) 0%, rgba(15,12,34,0.92) 55%, rgba(88,28,135,0.65) 100%)',
  },
  {
    id: 'panjika',
    emoji: '📜',
    labelOr: 'ଦୈନିକ ବୈଦିକ ପାଞ୍ଜି',
    labelHi: 'दैनिक वैदिक पंजिका',
    labelEn: 'Live Daily Vedic Panjika',
    descOr: 'ଜୀବନ୍ତ ପଞ୍ଚାଙ୍ଗ ୫ ଅଙ୍ଗ, ଶ୍ରୀମନ୍ଦିର କାଳଚକ୍ର, ଚନ୍ଦ୍ର ଦର୍ଶନ ଓ ଅଷ୍ଟଦଳ ଚୌଘଡ଼ିଆ',
    descHi: 'जीवंत पंचांग ५ अंग, श्रीमंदिर कालचक्र, चंद्र दर्शन व अष्टदल चौघड़िया',
    descEn: 'Real-time Panchanga 5 limbs, 3D Srimandir Kalachakra, Moon & Choghadiya',
    badgeOr: 'ଜୀବନ୍ତ ପଞ୍ଚାଙ୍ଗ',
    badgeHi: 'जीवंत पंचांग',
    badgeEn: 'Live Ephemeris',
    chipsOr: ['ପଞ୍ଚାଙ୍ଗ ୫ ଅଙ୍ଗ', 'ଚନ୍ଦ୍ର ଦର୍ଶନ', 'ଚୌଘଡ଼ିଆ ଚକ୍ର'],
    chipsHi: ['पंचांग ५ अंग', 'चंद्र दर्शन', 'चौघड़िया चक्र'],
    chipsEn: ['5 Panchanga Limbs', '3D Moon Globe', 'Choghadiya Dial'],
    tab: 'panjika',
    glow: 'rgba(250,204,21,0.45)',
    accentHex: '#facc15',
    secondaryHex: '#fb923c',
    border: 'border-yellow-400/50 hover:border-yellow-300/85',
    bgGradient: 'linear-gradient(135deg, rgba(113,63,18,0.58) 0%, rgba(15,12,32,0.92) 55%, rgba(124,45,18,0.65) 100%)',
  },
  {
    id: 'calendar',
    emoji: '🗓️',
    labelOr: 'ବୈଦିକ ସୌର-ଚାନ୍ଦ୍ର କ୍ୟାଲେଣ୍ଡର',
    labelHi: 'वैदिक सौर-चन्द्र कैलेंडर',
    labelEn: 'Vedic Solar-Lunar Calendar',
    descOr: 'ଚିରନ୍ତନ (୧୯୦୦–୨୧୫୦+) ଓଡ଼ିଆ ପାଞ୍ଜି, ୬ ପାଞ୍ଜି ତୁଳନା, ପର୍ବପର୍ବାଣି ଓ ଶ୍ରୀମନ୍ଦିର ନୀତି',
    descHi: 'चिरंतन (१९००–२१५०+) ओड़िया पंचांग, ६ पंजिका तुलना, पर्व-त्योहार व श्रीमंदिर नीति',
    descEn: 'Perpetual lifetime (1900–2150+) Odia almanac, 6-Panjika comparison, festivals & Niti',
    badgeOr: '୧୯୦୦–୨୧୫୦+ ଚିରନ୍ତନ',
    badgeHi: '१९००–२१५०+ चिरंतन',
    badgeEn: '1900–2150+ Lifetime',
    chipsOr: ['୬ ପାଞ୍ଜି ତୁଳନା', 'ଶ୍ରୀମନ୍ଦିର ନୀତି', '୫୬ ଭୋଗ ଓ ବେଶ'],
    chipsHi: ['६ पंजिका तुलना', 'श्रीमंदिर नीति', '५६ भोग व वेश'],
    chipsEn: ['6 Panjikas Sync', 'Srimandir Niti', '56 Bhoga & Besha'],
    tab: 'calendar',
    glow: 'rgba(45,212,191,0.42)',
    accentHex: '#2dd4bf',
    secondaryHex: '#38bdf8',
    border: 'border-teal-400/45 hover:border-teal-300/80',
    bgGradient: 'linear-gradient(135deg, rgba(19,78,74,0.58) 0%, rgba(12,16,34,0.92) 55%, rgba(12,74,110,0.65) 100%)',
  },
];

// ============================================================================
//  BESPOKE 3D-LIT SACRED VECTOR EMBLEMS FOR EACH OF THE 9 PORTALS
// ============================================================================
const SacredPortalEmblem3D: React.FC<{ id: string; accent: string; secondary: string }> = ({
  id,
  accent,
  secondary,
}) => {
  const gradId = `seva-grad-${id}`;
  const coreId = `seva-core-${id}`;

  return (
    <div
      className="relative flex h-13 w-13 sm:h-14 sm:w-14 shrink-0 items-center justify-center rounded-2xl border border-white/15 shadow-inner transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3"
      style={{
        background: `radial-gradient(circle at 30% 25%, ${accent}38, rgba(10,12,28,0.95) 75%)`,
        boxShadow: `0 10px 25px -6px ${accent}55, inset 0 1px 2px rgba(255,255,255,0.35)`,
        transform: 'translateZ(22px)',
      }}
    >
      {/* Slowly rotating outer sacred dashed ring */}
      <svg
        viewBox="0 0 64 64"
        className="pointer-events-none absolute inset-0.5 h-[calc(100%-4px)] w-[calc(100%-4px)] animate-spin-slow opacity-65"
        aria-hidden="true"
      >
        <circle
          cx="32"
          cy="32"
          r="29"
          fill="none"
          stroke={accent}
          strokeWidth="1"
          strokeDasharray="3 3.5"
        />
        <circle cx="32" cy="3" r="1.8" fill={secondary} />
        <circle cx="32" cy="61" r="1.8" fill={accent} />
      </svg>

      {/* Main 3D Sacred Symbol SVG */}
      <svg viewBox="0 0 64 64" className="relative z-10 h-9 w-9 sm:h-10 sm:w-10 drop-shadow-[0_4px_8px_rgba(0,0,0,0.7)]">
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#fff7ed" />
            <stop offset="45%" stopColor={accent} />
            <stop offset="100%" stopColor={secondary} />
          </linearGradient>
          <radialGradient id={coreId} cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="50%" stopColor={accent} />
            <stop offset="100%" stopColor={secondary} />
          </radialGradient>
        </defs>

        {id === 'jataka' && (
          <g>
            {/* 12-House Kundali Diamond Matrix */}
            <rect x="12" y="12" width="40" height="40" rx="4" fill="rgba(15,23,42,0.75)" stroke={`url(#${gradId})`} strokeWidth="2.2" />
            <polygon points="32,12 52,32 32,52 12,32" fill="none" stroke={`url(#${gradId})`} strokeWidth="1.8" />
            <line x1="12" y1="12" x2="52" y2="52" stroke={accent} strokeWidth="1.2" strokeOpacity="0.7" />
            <line x1="52" y1="12" x2="12" y2="52" stroke={accent} strokeWidth="1.2" strokeOpacity="0.7" />
            <circle cx="32" cy="32" r="5.5" fill={`url(#${coreId})`} />
            <circle cx="32" cy="20" r="2.2" fill="#fde047" />
            <circle cx="44" cy="32" r="2.2" fill="#38bdf8" />
            <circle cx="32" cy="44" r="2.2" fill="#f472b6" />
            <circle cx="20" cy="32" r="2.2" fill="#34d399" />
          </g>
        )}

        {id === 'milan' && (
          <g>
            {/* Twin Interlocked Sacred Rings + Lotus Flame */}
            <circle cx="25" cy="34" r="11.5" fill="none" stroke={`url(#${gradId})`} strokeWidth="2.8" />
            <circle cx="39" cy="34" r="11.5" fill="none" stroke="#fde047" strokeWidth="2.6" />
            <path
              d="M32 11 C35 16, 39 19, 39 23.5 C39 27.5, 35.8 30, 32 30 C28.2 30, 25 27.5, 25 23.5 C25 19, 29 16, 32 11 Z"
              fill={`url(#${coreId})`}
            />
            <circle cx="32" cy="23.5" r="2.8" fill="#fffbeb" />
          </g>
        )}

        {id === 'mala' && (
          <g>
            {/* 3D 108 Rudraksha Mala Ring + Sumeru Crown */}
            {Array.from({ length: 12 }, (_, i) => {
              const a = ((i * 30 - 90) * Math.PI) / 180;
              const cx = 32 + 16.5 * Math.cos(a);
              const cy = 30 + 16.5 * Math.sin(a);
              return (
                <circle
                  key={i}
                  cx={cx}
                  cy={cy}
                  r={i === 6 ? 4.3 : 3.2}
                  fill={`url(#${coreId})`}
                  stroke="#78350f"
                  strokeWidth="0.8"
                />
              );
            })}
            {/* Sumeru Tassel */}
            <path d="M32 50 L28 57 L36 57 Z" fill="#f97316" />
            <circle cx="32" cy="30" r="6.5" fill="rgba(251,191,36,0.18)" stroke={accent} strokeWidth="1.2" />
            <circle cx="32" cy="30" r="2.8" fill="#fef08a" />
          </g>
        )}

        {id === 'meditation' && (
          <g>
            {/* 3D Sahasrara Lotus & Prana Aura Rings */}
            <circle cx="32" cy="32" r="20" fill="none" stroke={accent} strokeWidth="1.1" strokeDasharray="2 2" opacity="0.6" />
            <path
              d="M32 13 C36 21, 41 26, 39 35 C37 41, 27 41, 25 35 C23 26, 28 21, 32 13 Z"
              fill={`url(#${gradId})`}
            />
            <path
              d="M17 24 C24 25, 29 30, 29 37 C23 38, 17 34, 17 24 Z"
              fill={accent}
              opacity="0.85"
            />
            <path
              d="M47 24 C40 25, 35 30, 35 37 C41 38, 47 34, 47 24 Z"
              fill={secondary}
              opacity="0.85"
            />
            <ellipse cx="32" cy="43" rx="16" ry="4.5" fill="none" stroke="#a7f3d0" strokeWidth="2" />
            <circle cx="32" cy="28" r="3.5" fill="#ffffff" />
          </g>
        )}

        {id === 'cosmos' && (
          <g>
            {/* 3D Armillary Planetary Orbits & Ringed Sphere */}
            <ellipse
              cx="32"
              cy="32"
              rx="23"
              ry="9"
              transform="rotate(-24 32 32)"
              fill="none"
              stroke={`url(#${gradId})`}
              strokeWidth="2.2"
            />
            <ellipse
              cx="32"
              cy="32"
              rx="21"
              ry="8"
              transform="rotate(32 32 32)"
              fill="none"
              stroke="#fde047"
              strokeWidth="1.4"
              strokeOpacity="0.75"
            />
            <circle cx="32" cy="32" r="9.5" fill={`url(#${coreId})`} />
            <circle cx="15" cy="24" r="2.6" fill="#fde047" />
            <circle cx="49" cy="39" r="2.3" fill="#38bdf8" />
          </g>
        )}

        {id === 'todo' && (
          <g>
            {/* 3D Vedic Ghati-Pala Sundial Clock & Dharma Check */}
            <circle cx="32" cy="32" r="20" fill="rgba(15,23,42,0.8)" stroke={`url(#${gradId})`} strokeWidth="2.6" />
            {Array.from({ length: 8 }, (_, i) => {
              const a = (i * 45 * Math.PI) / 180;
              return (
                <line
                  key={i}
                  x1={32 + 15.5 * Math.cos(a)}
                  y1={32 + 15.5 * Math.sin(a)}
                  x2={32 + 19 * Math.cos(a)}
                  y2={32 + 19 * Math.sin(a)}
                  stroke="#fde047"
                  strokeWidth="1.5"
                />
              );
            })}
            <path
              d="M23 32.5 L29.5 39 L42 25.5"
              fill="none"
              stroke="#4ade80"
              strokeWidth="3.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        )}

        {id === 'palm' && (
          <g>
            {/* Sacred Abhaya Palm with Glowing Golden Rekha Lines */}
            <path
              d="M22 36 L22 21 A2.5 2.5 0 0 1 27 21 L27 31 M27 31 L27 17 A2.5 2.5 0 0 1 32 17 L32 30 M32 30 L32 18.5 A2.5 2.5 0 0 1 37 18.5 L37 31 M37 31 L37 22 A2.5 2.5 0 0 1 42 22 L42 38 C42 46, 37 51, 30.5 51 C24 51, 18 46, 18 39 L18 31 A2.5 2.5 0 0 1 22 31 Z"
              fill="rgba(30,15,45,0.85)"
              stroke={`url(#${gradId})`}
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            {/* Heart, Head & Life Rekhas */}
            <path d="M23 35 Q31 33 40 36" fill="none" stroke="#fde047" strokeWidth="1.6" strokeLinecap="round" />
            <path d="M23 39 Q31 38 38 42" fill="none" stroke="#38bdf8" strokeWidth="1.5" strokeLinecap="round" />
            <path d="M26 34 Q29 41 27 48" fill="none" stroke="#fb7185" strokeWidth="1.6" strokeLinecap="round" />
            <circle cx="31.5" cy="39" r="2.2" fill="#fffbeb" />
          </g>
        )}

        {id === 'panjika' && (
          <g>
            {/* 3D Srimandir Shikhara & Sudarshana Kalachakra */}
            <circle cx="32" cy="32" r="21" fill="none" stroke={`url(#${gradId})`} strokeWidth="2.2" />
            <polygon points="32,14 43,39 21,39" fill={`url(#${coreId})`} />
            <rect x="19" y="39" width="26" height="5" rx="2" fill="#f59e0b" />
            {/* Neelachakra & Pataka at apex */}
            <circle cx="32" cy="12.5" r="2.6" fill="#fef08a" stroke="#dc2626" strokeWidth="1" />
            <path d="M33.5 11 L43 8.5 L35 14 Z" fill="#ef4444" />
          </g>
        )}

        {id === 'calendar' && (
          <g>
            {/* 3D Temple Solar-Lunar Almanac Matrix */}
            <rect x="13" y="15" width="38" height="35" rx="5" fill="rgba(15,23,42,0.85)" stroke={`url(#${gradId})`} strokeWidth="2.3" />
            <path d="M13 24 L51 24" stroke={accent} strokeWidth="2" />
            <circle cx="22" cy="19.5" r="2" fill="#fde047" />
            <circle cx="42" cy="19.5" r="2" fill="#fde047" />
            {/* Grid cells */}
            <rect x="18" y="28" width="6.5" height="5.5" rx="1.2" fill="#fbbf24" />
            <rect x="28.5" y="28" width="6.5" height="5.5" rx="1.2" fill={accent} />
            <rect x="39" y="28" width="6.5" height="5.5" rx="1.2" fill="rgba(255,255,255,0.22)" />
            <rect x="18" y="37" width="6.5" height="5.5" rx="1.2" fill="rgba(255,255,255,0.22)" />
            <rect x="28.5" y="37" width="6.5" height="5.5" rx="1.2" fill="#f43f5e" />
            <rect x="39" y="37" width="6.5" height="5.5" rx="1.2" fill={secondary} />
          </g>
        )}
      </svg>
    </div>
  );
};

const handleCardTilt = (e: React.MouseEvent<HTMLButtonElement>) => {
  const el = e.currentTarget;
  const r = el.getBoundingClientRect();
  const px = (e.clientX - r.left) / r.width;
  const py = (e.clientY - r.top) / r.height;
  const x = px - 0.5;
  const y = py - 0.5;
  el.style.transform = `perspective(900px) rotateY(${(x * 10).toFixed(2)}deg) rotateX(${(-y * 10).toFixed(2)}deg) translateY(-4px)`;
  el.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
  el.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
};

const handleCardUntilt = (e: React.MouseEvent<HTMLButtonElement>) => {
  e.currentTarget.style.transform = '';
};

export const SevaMandala: React.FC<{ language: 'or' | 'hi' | 'en'; isOdishaState?: boolean }> = ({
  language,
  isOdishaState = true,
}) => {
  const go = (tab: string) => {
    try {
      window.location.hash = tab;
    } catch {
      /* noop */
    }
    try {
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    } catch {
      /* noop */
    }
  };

  return (
    <section className="relative overflow-hidden rounded-3xl border border-amber-400/35 bg-gradient-to-b from-[#0d1329]/95 via-[#090d20]/95 to-[#0b1024]/95 p-4 sm:p-6 shadow-[0_24px_70px_-15px_rgba(0,0,0,0.85)] backdrop-blur-xl">
      {/* Subtle ambient corner temple lights */}
      <div className="pointer-events-none absolute -top-24 -left-24 h-64 w-64 rounded-full bg-amber-500/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -right-24 h-64 w-64 rounded-full bg-indigo-500/10 blur-3xl" />

      {/* Section Header */}
      <div className="relative z-10 mb-4 sm:mb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 border-b border-amber-400/20 pb-3.5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-amber-400/45 bg-gradient-to-br from-amber-500/25 to-orange-600/20 shadow-[0_0_20px_rgba(245,158,11,0.3)]">
            <Sparkles className="h-5 w-5 text-amber-300" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-serif text-lg sm:text-xl font-black text-amber-100 leading-[1.45]">
                {language === 'or'
                  ? 'ସେବା ମଣ୍ଡଳ — ନବରତ୍ନ ବୈଦିକ ସେବା ଦ୍ୱାର'
                  : language === 'hi'
                    ? 'सेवा मण्डल — नवरत्न वैदिक सेवा द्वार'
                    : 'Seva Mandala — 9 Sacred Vedic Portals'}
              </h3>
              <span className="rounded-full border border-amber-400/40 bg-amber-500/15 px-2.5 py-0.5 text-[10px] font-bold text-amber-200">
                {language === 'or' ? '୯ଟି ପ୍ରମୁଖ ବିଭାଗ' : language === 'hi' ? '९ प्रमुख विभाग' : '9 Core Suites'}
              </span>
            </div>
            <p className="text-[11px] sm:text-xs text-slate-300 leading-relaxed">
              {isOdishaState
                ? language === 'or'
                  ? 'ଜନ୍ମ କୁଣ୍ଡଳୀ, ଯୋଟକ ମେଳକ, ୧୦୮ ଜପ ମାଳା, ଧ୍ୟାନ, ବ୍ରହ୍ମାଣ୍ଡ, ହସ୍ତରେଖା ଓ ଓଡ଼ିଆ ପାଞ୍ଜିର ସମ୍ପୂର୍ଣ୍ଣ ଦ୍ୱାର'
                  : language === 'hi'
                    ? 'जन्म कुंडली, कुंडली मिलान, १०८ जप माला, ध्यान, ब्रह्मांड, हस्तरेखा व ओड़िया पंचांग के प्रमुख द्वार'
                    : 'Direct interactive portals to Kundali, Matching, 108 Mala, Dhyana, 3D Cosmos, Palm Reader & Panjika'
                : language === 'or'
                  ? 'ଜନ୍ମ କୁଣ୍ଡଳୀ, ଯୋଟକ ମେଳକ, ୧୦୮ ଜପ ମାଳା, ଧ୍ୟାନ, ବ୍ରହ୍ମାଣ୍ଡ, ହସ୍ତରେଖା ଓ ବୈଦିକ ପଞ୍ଚାଙ୍ଗର ସମ୍ପୂର୍ଣ୍ଣ ଦ୍ୱାର'
                  : language === 'hi'
                    ? 'जन्म कुंडली, कुंडली मिलान, १०८ जप माला, ध्यान, ब्रह्मांड, हस्तरेखा व वैदिक पंचांग के प्रमुख द्वार'
                    : 'Direct interactive portals to Kundali, Matching, 108 Mala, Dhyana, 3D Cosmos, Palm Reader & Panchang'}
            </p>
          </div>
        </div>

        <div className="hidden md:flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-semibold text-amber-200/90 shrink-0">
          <span>✨</span>
          <span>
            {language === 'or'
              ? 'ଯେକୌଣସି ସେବା କାର୍ଡ ଉପରେ କ୍ଲିକ୍ କରନ୍ତୁ'
              : language === 'hi'
                ? 'किसी भी सेवा कार्ड पर क्लिक करें'
                : 'Click any portal card to open'}
          </span>
        </div>
      </div>

      {/* 3x3 Navaratna 3D Portal Grid */}
      <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
        {SEVA_ITEMS.map((rawItem) => {
          const s = !isOdishaState && rawItem.id === 'mala'
            ? {
                ...rawItem,
                descOr: '୧୦୮ ରୁଦ୍ରାକ୍ଷ ମନ୍ତ୍ର ଜପ, ୪୩୨ Hz ଦିବ୍ୟ ମନ୍ଦିର ନାଦ ଓ ନିତ୍ୟ ସଂକଳ୍ପ ଗଣନା',
              }
            : !isOdishaState && rawItem.id === 'panjika'
            ? {
                ...rawItem,
                descOr: 'ଜୀବନ୍ତ ପଞ୍ଚାଙ୍ଗ ୫ ଅଙ୍ଗ, ବୈଦିକ କାଳଚକ୍ର, ଚନ୍ଦ୍ର ଦର୍ଶନ ଓ ଅଷ୍ଟଦଳ ଚୌଘଡ଼ିଆ',
                descHi: 'जीवंत पंचांग ५ अंग, वैदिक कालचक्र, चंद्र दर्शन व अष्टदल चौघड़िया',
                descEn: 'Real-time Panchanga 5 limbs, 3D Vedic Kalachakra, Moon & Choghadiya',
              }
            : !isOdishaState && rawItem.id === 'calendar'
            ? {
                ...rawItem,
                descOr: 'ଚିରନ୍ତନ (୧୯୦୦–୨୧୫୦+) ଭାରତୀୟ ବୈଦିକ ପଞ୍ଚାଙ୍ଗ, ୩୬ ରାଜ୍ୟ ପର୍ବପର୍ବାଣି ଓ ପ୍ରିଣ୍ଟ ଷ୍ଟୁଡିଓ',
                descHi: 'चिरंतन (१९००–२१५०+) भारतीय वैदिक पंचांग, ३६ राज्य पर्व-त्योहार व प्रिंट स्टूडियो',
                descEn: 'Perpetual (1900–2150+) All-India Vedic Panchang, 36-state festivals & Print Studio',
                chipsOr: ['୩୬ ରାଜ୍ୟ ପର୍ବ', 'ପଞ୍ଚାଙ୍ଗ ତୁଳନା', '୧୨ ମାସ ପ୍ରିଣ୍ଟ'],
                chipsHi: ['३६ राज्य पर्व', 'पंचांग तुलना', '१२ माह प्रिंट'],
                chipsEn: ['36-State Festivals', 'Panchang Compare', '12-Month Print'],
              }
            : rawItem;
          const title = language === 'or' ? s.labelOr : language === 'hi' ? s.labelHi : s.labelEn;
          const desc = language === 'or' ? s.descOr : language === 'hi' ? s.descHi : s.descEn;
          const badge = language === 'or' ? s.badgeOr : language === 'hi' ? s.badgeHi : s.badgeEn;
          const chips = language === 'or' ? s.chipsOr : language === 'hi' ? s.chipsHi : s.chipsEn;

          return (
            <button
              key={s.id}
              type="button"
              onMouseMove={handleCardTilt}
              onMouseLeave={handleCardUntilt}
              onClick={() => go(s.tab)}
              style={{
                background: s.bgGradient,
                boxShadow: `0 14px 34px -12px ${s.glow}, inset 0 1px 1px rgba(255,255,255,0.15)`,
                transformStyle: 'preserve-3d',
              }}
              className={`group relative flex flex-col justify-between overflow-hidden rounded-2xl border ${s.border} p-4 text-left transition-colors duration-200 cursor-pointer active:scale-[0.98]`}
            >
              {/* Cursor-tracked radial specular glare */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                style={{
                  background: `radial-gradient(260px circle at var(--mx, 50%) var(--my, 30%), ${s.accentHex}28, transparent 70%)`,
                }}
              />

              {/* Top bevel highlight bar */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-6 top-0 h-[1.5px] opacity-75 transition-opacity group-hover:opacity-100"
                style={{
                  background: `linear-gradient(90deg, transparent, ${s.accentHex}, transparent)`,
                }}
              />

              {/* Faint rotating sacred mandala watermark in bottom-right corner */}
              <svg
                viewBox="0 0 100 100"
                aria-hidden="true"
                className="pointer-events-none absolute -right-8 -bottom-8 h-32 w-32 opacity-[0.08] transition-transform duration-700 group-hover:rotate-45 group-hover:scale-110"
              >
                <circle cx="50" cy="50" r="44" fill="none" stroke={s.accentHex} strokeWidth="2" strokeDasharray="4 4" />
                <circle cx="50" cy="50" r="30" fill="none" stroke={s.accentHex} strokeWidth="1.5" />
                <polygon points="50,8 92,50 50,92 8,50" fill="none" stroke={s.accentHex} strokeWidth="1.5" />
              </svg>

              {/* Top Row: 3D Emblem Orb + Category Pill + Launch Arrow */}
              <div className="relative z-10 flex items-start justify-between gap-3 w-full">
                <SacredPortalEmblem3D id={s.id} accent={s.accentHex} secondary={s.secondaryHex} />

                <div className="flex flex-col items-end gap-1.5 min-w-0">
                  <span
                    className="inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-bold tracking-wide shadow-xs leading-relaxed"
                    style={{
                      borderColor: `${s.accentHex}55`,
                      backgroundColor: 'rgba(9,13,30,0.75)',
                      color: s.accentHex,
                    }}
                  >
                    <span>✦</span>
                    <span className="truncate">{badge}</span>
                  </span>

                  <span className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-white/15 bg-white/5 text-slate-300 transition-all duration-200 group-hover:border-amber-300/60 group-hover:bg-amber-400/20 group-hover:text-amber-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </div>

              {/* Middle Row: Feature Title & Detailed Shastric Description */}
              <div className="relative z-10 mt-3 space-y-1">
                <h4 className="font-serif text-base sm:text-[17px] font-black text-white group-hover:text-amber-200 transition-colors leading-[1.45]">
                  {title}
                </h4>
                <p className="text-[11px] sm:text-xs text-slate-300/95 leading-relaxed line-clamp-2">
                  {desc}
                </p>
              </div>

              {/* Bottom Row: 3 Feature Highlight Micro-Chips */}
              <div className="relative z-10 mt-3.5 pt-2.5 border-t border-white/10 flex flex-wrap items-center gap-1.5">
                {chips.map((chip, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center rounded-lg border border-white/10 bg-black/35 px-2 py-0.5 text-[9.5px] sm:text-[10px] font-semibold text-slate-200 leading-relaxed transition-colors group-hover:border-white/20"
                  >
                    {chip}
                  </span>
                ))}
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
};
