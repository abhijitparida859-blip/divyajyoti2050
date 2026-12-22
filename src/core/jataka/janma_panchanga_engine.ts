import { JanmaPanchangaData, PlanetName, PlanetPosition } from '../../types/jataka';
import { normalizeDegrees } from '../astronomy/ephemeris';
import { getLocalSolarDayInfo } from '../astronomy/solar_lunar';
import { NAKSHATRA_NAMES_TRILINGUAL } from './jataka_localization';

const TITHI_NAMES = [
  { en: 'Shukla Pratipada', hi: 'शुक्ल प्रतिपदा', or: 'ଶୁକ୍ଳ ପ୍ରତିପଦା' },
  { en: 'Shukla Dwitiya', hi: 'शुक्ल द्वितीया', or: 'ଶୁକ୍ଳ ଦ୍ୱିତୀୟା' },
  { en: 'Shukla Tritiya', hi: 'शुक्ल तृतीया', or: 'ଶୁକ୍ଳ ତୃତୀୟା' },
  { en: 'Shukla Chaturthi', hi: 'शुक्ल चतुर्थी', or: 'ଶୁକ୍ଳ ଚତୁର୍ଥୀ' },
  { en: 'Shukla Panchami', hi: 'शुक्ल पंचमी', or: 'ଶୁକ୍ଳ ପଞ୍ଚମୀ' },
  { en: 'Shukla Shashthi', hi: 'शुक्ल षष्ठी', or: 'ଶୁକ୍ଳ ଷଷ୍ଠୀ' },
  { en: 'Shukla Saptami', hi: 'शुक्ल सप्तमी', or: 'ଶୁକ୍ଳ ସପ୍ତମୀ' },
  { en: 'Shukla Ashtami', hi: 'शुक्ल अष्टमी', or: 'ଶୁକ୍ଳ ଅଷ୍ଟମୀ' },
  { en: 'Shukla Navami', hi: 'शुक्ल नवमी', or: 'ଶୁକ୍ଳ ନବମୀ' },
  { en: 'Shukla Dashami', hi: 'शुक्ल दशमी', or: 'ଶୁକ୍ଳ ଦଶମୀ' },
  { en: 'Shukla Ekadashi', hi: 'शुक्ल एकादशी', or: 'ଶୁକ୍ଳ ଏକାଦଶୀ' },
  { en: 'Shukla Dwadashi', hi: 'शुक्ल द्वादशी', or: 'ଶୁକ୍ଳ ଦ୍ୱାଦଶୀ' },
  { en: 'Shukla Trayodashi', hi: 'शुक्ल त्रयोदशी', or: 'ଶୁକ୍ଳ ତ୍ରୟୋଦଶୀ' },
  { en: 'Shukla Chaturdashi', hi: 'शुक्ल चतुर्दशी', or: 'ଶୁକ୍ଳ ଚତୁର୍ଦ୍ଦଶୀ' },
  { en: 'Purnima', hi: 'पूर्णिमा', or: 'ପୂର୍ଣ୍ଣିମା' },
  { en: 'Krishna Pratipada', hi: 'कृष्ण प्रतिपदा', or: 'କୃଷ୍ଣ ପ୍ରତିପଦା' },
  { en: 'Krishna Dwitiya', hi: 'कृष्ण द्वितीया', or: 'କୃଷ୍ଣ ଦ୍ୱିତୀୟା' },
  { en: 'Krishna Tritiya', hi: 'कृष्ण तृतीया', or: 'କୃଷ୍ଣ ତୃତୀୟା' },
  { en: 'Krishna Chaturthi', hi: 'कृष्ण चतुर्थी', or: 'କୃଷ୍ଣ ଚତୁର୍ଥୀ' },
  { en: 'Krishna Panchami', hi: 'कृष्ण पंचमी', or: 'କୃଷ୍ଣ ପଞ୍ଚମୀ' },
  { en: 'Krishna Shashthi', hi: 'कृष्ण षष्ठी', or: 'କୃଷ୍ଣ ଷଷ୍ଠୀ' },
  { en: 'Krishna Saptami', hi: 'कृष्ण सप्तमी', or: 'କୃଷ୍ଣ ସପ୍ତମୀ' },
  { en: 'Krishna Ashtami', hi: 'कृष्ण अष्टमी', or: 'କୃଷ୍ଣ ଅଷ୍ଟମୀ' },
  { en: 'Krishna Navami', hi: 'कृष्ण नवमी', or: 'କୃଷ୍ଣ ନବମୀ' },
  { en: 'Krishna Dashami', hi: 'कृष्ण दशमी', or: 'କୃଷ୍ଣ ଦଶମୀ' },
  { en: 'Krishna Ekadashi', hi: 'कृष्ण एकादशी', or: 'କୃଷ୍ଣ ଏକାଦଶୀ' },
  { en: 'Krishna Dwadashi', hi: 'कृष्ण द्वादशी', or: 'କୃଷ୍ଣ ଦ୍ୱାଦଶୀ' },
  { en: 'Krishna Trayodashi', hi: 'कृष्ण त्रयोदशी', or: 'କୃଷ୍ଣ ତ୍ରୟୋଦଶୀ' },
  { en: 'Krishna Chaturdashi', hi: 'कृष्ण चतुर्दशी', or: 'କୃଷ୍ଣ ଚତୁର୍ଦ୍ଦଶୀ' },
  { en: 'Amavasya', hi: 'अमावस्या', or: 'ଅମାବାସ୍ୟା' }
];

const TITHI_LORDS: PlanetName[] = [
  'Surya', 'Chandra', 'Mangala', 'Budha', 'Guru', 'Shukra', 'Shani', 'Rahu',
  'Surya', 'Chandra', 'Mangala', 'Budha', 'Guru', 'Shukra', 'Shani',
  'Surya', 'Chandra', 'Mangala', 'Budha', 'Guru', 'Shukra', 'Shani', 'Rahu',
  'Surya', 'Chandra', 'Mangala', 'Budha', 'Guru', 'Shukra', 'Rahu'
];

const VARA_INFO = [
  { name: { en: 'Sunday (Ravivara)', hi: 'रविवार', or: 'ରବିବାର' }, lord: 'Surya' as PlanetName },
  { name: { en: 'Monday (Somavara)', hi: 'सोमवार', or: 'ସୋମବାର' }, lord: 'Chandra' as PlanetName },
  { name: { en: 'Tuesday (Mangalavara)', hi: 'मंगलवार', or: 'ମଙ୍ଗଳବାର' }, lord: 'Mangala' as PlanetName },
  { name: { en: 'Wednesday (Budhavara)', hi: 'बुधवार', or: 'ବୁଧବାର' }, lord: 'Budha' as PlanetName },
  { name: { en: 'Thursday (Guruvara)', hi: 'गुरुवार', or: 'ଗୁରୁବାର' }, lord: 'Guru' as PlanetName },
  { name: { en: 'Friday (Shukravara)', hi: 'शुक्रवार', or: 'ଶୁକ୍ରବାର' }, lord: 'Shukra' as PlanetName },
  { name: { en: 'Saturday (Shanivara)', hi: 'शनिवार', or: 'ଶନିବାର' }, lord: 'Shani' as PlanetName }
];

const NITYA_YOGAS = [
  { en: 'Vishkambha', hi: 'विष्कम्भ', or: 'ବିଷ୍କମ୍ଭ', lord: 'Shani' },
  { en: 'Priti', hi: 'प्रीति', or: 'ପ୍ରୀତି', lord: 'Budha' },
  { en: 'Ayushman', hi: 'आयुष्मान', or: 'ଆୟୁଷ୍ମାନ', lord: 'Ketu' },
  { en: 'Saubhagya', hi: 'सौभाग्य', or: 'ସୌଭାଗ୍ୟ', lord: 'Shukra' },
  { en: 'Shobhana', hi: 'शोभन', or: 'ଶୋଭନ', lord: 'Surya' },
  { en: 'Atiganda', hi: 'अतिगण्ड', or: 'ଅତିଗଣ୍ଡ', lord: 'Chandra' },
  { en: 'Sukarma', hi: 'सुकर्मा', or: 'ସୁକର୍ମା', lord: 'Mangala' },
  { en: 'Dhriti', hi: 'धृति', or: 'ଧୃତି', lord: 'Rahu' },
  { en: 'Shula', hi: 'शूल', or: 'ଶୂଳ', lord: 'Guru' },
  { en: 'Ganda', hi: 'गण्ड', or: 'ଗଣ୍ଡ', lord: 'Shani' },
  { en: 'Vriddhi', hi: 'वृद्धि', or: 'ବୃଦ୍ଧି', lord: 'Budha' },
  { en: 'Dhruva', hi: 'ध्रुव', or: 'ଧ୍ରୁବ', lord: 'Ketu' },
  { en: 'Vyaghata', hi: 'व्याघात', or: 'ବ୍ୟାଘାତ', lord: 'Shukra' },
  { en: 'Harshana', hi: 'हर्षण', or: 'ହର୍ଷଣ', lord: 'Surya' },
  { en: 'Vajra', hi: 'वज्र', or: 'ବଜ୍ର', lord: 'Chandra' },
  { en: 'Siddhi', hi: 'सिद्धि', or: 'ସିଦ୍ଧି', lord: 'Mangala' },
  { en: 'Vyatipata', hi: 'व्यतीपात', or: 'ବ୍ୟତୀପାତ', lord: 'Rahu' },
  { en: 'Variyana', hi: 'वरीयान', or: 'ବରୀୟାନ', lord: 'Guru' },
  { en: 'Parigha', hi: 'परिघ', or: 'ପରିଘ', lord: 'Shani' },
  { en: 'Shiva', hi: 'शिव', or: 'ଶିବ', lord: 'Budha' },
  { en: 'Siddha', hi: 'सिद्ध', or: 'ସିଦ୍ଧ', lord: 'Ketu' },
  { en: 'Sadhya', hi: 'साध्य', or: 'ସାଧ୍ୟ', lord: 'Shukra' },
  { en: 'Shubha', hi: 'शुभ', or: 'ଶୁଭ', lord: 'Surya' },
  { en: 'Shukla', hi: 'शुक्ल', or: 'ଶୁକ୍ଳ', lord: 'Chandra' },
  { en: 'Brahma', hi: 'ब्रह्म', or: 'ବ୍ରହ୍ମ', lord: 'Mangala' },
  { en: 'Indra', hi: 'इन्द्र', or: 'ଇନ୍ଦ୍ର', lord: 'Rahu' },
  { en: 'Vaidhriti', hi: 'वैधृति', or: 'ବୈଧୃତି', lord: 'Guru' }
];

const MOVABLE_KARANAS = [
  { en: 'Bava', hi: 'बव', or: 'ବବ', deity: 'Indra' },
  { en: 'Balava', hi: 'बालव', or: 'ବାଳବ', deity: 'Brahma' },
  { en: 'Kaulava', hi: 'कौलव', or: 'କୌଳବ', deity: 'Mitra' },
  { en: 'Taitila', hi: 'तैतिल', or: 'ତୈତିଳ', deity: 'Aryama' },
  { en: 'Gara', hi: 'गर', or: 'ଗର', deity: 'Bhumi' },
  { en: 'Vanija', hi: 'वणिज', or: 'ବଣିଜ', deity: 'Shri' },
  { en: 'Vishti (Bhadra)', hi: 'विष्टि (भद्रा)', or: 'ବିଷ୍ଟି (ଭଦ୍ରା)', deity: 'Yama' }
];

export function calculateJanmaPanchanga(
  sunLongitude: number,
  moonLongitude: number,
  birthDate: Date,
  latitude: number = 20.2961,
  longitude: number = 85.8245,
  tzOffsetHours: number = 5.5,
  planets?: Record<PlanetName, PlanetPosition>,
  ascSignIndex?: number
): JanmaPanchangaData {
  // 1. Tithi
  const diffDeg = normalizeDegrees(moonLongitude - sunLongitude);
  const tithiIndex = Math.min(29, Math.floor(diffDeg / 12));
  const tithiName = TITHI_NAMES[tithiIndex];
  const tithiLord = TITHI_LORDS[tithiIndex];

  // 2. Vedic Vara (anchored to birth location sunrise & timezone)
  const solar = getLocalSolarDayInfo(birthDate, latitude, longitude, tzOffsetHours);
  const vara = VARA_INFO[solar.vedicWeekday] || VARA_INFO[0];

  // 3. Nakshatra (trilingual)
  const nakIndex = ((Math.floor(normalizeDegrees(moonLongitude) / (360 / 27)) % 27) + 27) % 27;
  const nakNames = NAKSHATRA_NAMES_TRILINGUAL[nakIndex] || NAKSHATRA_NAMES_TRILINGUAL[0];
  const VIMSHOTTARI_LORDS: PlanetName[] = [
    'Ketu', 'Shukra', 'Surya', 'Chandra', 'Mangala', 'Rahu', 'Guru', 'Shani', 'Budha'
  ];
  const nakLord = VIMSHOTTARI_LORDS[nakIndex % 9];

  // 4. Nitya Yoga (Sum of Sun and Moon longitudes)
  const sumDeg = normalizeDegrees(sunLongitude + moonLongitude);
  const yogaIndex = Math.min(26, Math.floor(sumDeg / (360 / 27)));
  const yoga = NITYA_YOGAS[yogaIndex];

  // 5. Karana
  const karanaNum = Math.floor(diffDeg / 6) + 1; // 1 to 60
  let karanaObj = { en: 'Bava', hi: 'बव', or: 'ବବ', deity: 'Indra' };
  let karanaLord = 'Surya';

  if (karanaNum === 1) {
    karanaObj = { en: 'Kinstughna', hi: 'किंस्तुघ्न', or: 'କିଂସ୍ତୁଘ୍ନ', deity: 'Marut' };
    karanaLord = 'Budha';
  } else if (karanaNum >= 58) {
    if (karanaNum === 58) {
      karanaObj = { en: 'Shakuni', hi: 'शकुनि', or: 'ଶକୁନି', deity: 'Kali' };
      karanaLord = 'Shani';
    } else if (karanaNum === 59) {
      karanaObj = { en: 'Chatushpada', hi: 'चतुष्पद', or: 'ଚତୁଷ୍ପଦ', deity: 'Rudra' };
      karanaLord = 'Rahu';
    } else {
      karanaObj = { en: 'Naga', hi: 'नाग', or: 'ନାଗ', deity: 'Sarpa' };
      karanaLord = 'Ketu';
    }
  } else {
    // 7 movable karanas repeating 8 times
    const movableIdx = (karanaNum - 2) % 7;
    karanaObj = MOVABLE_KARANAS[movableIdx];
    karanaLord = ['Surya', 'Chandra', 'Mangala', 'Budha', 'Guru', 'Shukra', 'Shani'][movableIdx % 7];
  }

  return {
    tithi: {
      name: { en: 'Janma Tithi', hi: 'जन्म तिथि', or: 'ଜନ୍ମ ତିଥି' },
      value: tithiName,
      rulingLord: tithiLord,
      element: { en: 'Water', hi: 'जल तत्त्व', or: 'ଜଳ ତତ୍ତ୍ୱ' },
      significance: { en: "The distance of the Moon from the Sun, 12 degrees to a Tithi. Tradition ties this limb to Water and to feelings and relations.", hi: "सूर्य से चंद्र की दूरी; हर 12 अंश पर एक तिथि। परंपरा इस अंग को जल तत्त्व, भाव और संबंधों से जोड़ती है।", or: "ସୂର୍ଯ୍ୟଙ୍କଠାରୁ ଚନ୍ଦ୍ରଙ୍କ ଦୂରତା; ପ୍ରତି 12 ଅଂଶରେ ଗୋଟିଏ ତିଥି। ପରମ୍ପରା ଏହି ଅଙ୍ଗକୁ ଜଳ ତତ୍ତ୍ୱ, ଭାବ ଓ ସମ୍ପର୍କ ସହ ଯୋଡ଼େ।" }
    },
    vara: {
      name: { en: 'Janma Vara (Weekday)', hi: 'जन्म वार', or: 'ଜନ୍ମ ବାର' },
      value: vara.name,
      rulingLord: vara.lord,
      element: { en: 'Fire', hi: 'अग्नि तत्त्व', or: 'ଅଗ୍ନି ତତ୍ତ୍ୱ' },
      significance: { en: "The weekday, counted from sunrise to sunrise at the birth place. Tradition ties this limb to Fire and to vigour.", hi: "जन्म स्थान के सूर्योदय से अगले सूर्योदय तक का दिन। परंपरा इस अंग को अग्नि तत्त्व और तेज से जोड़ती है।", or: "ଜନ୍ମ ସ୍ଥାନର ସୂର୍ଯ୍ୟୋଦୟରୁ ପରବର୍ତ୍ତୀ ସୂର୍ଯ୍ୟୋଦୟ ପର୍ଯ୍ୟନ୍ତ ଦିନ। ପରମ୍ପରା ଏହି ଅଙ୍ଗକୁ ଅଗ୍ନି ତତ୍ତ୍ୱ ଓ ତେଜ ସହ ଯୋଡ଼େ।" }
    },
    nakshatra: {
      name: { en: 'Janma Nakshatra', hi: 'जन्म नक्षत्र', or: 'ଜନ୍ମ ନକ୍ଷତ୍ର' },
      value: { en: nakNames.en, hi: nakNames.hi, or: nakNames.or },
      rulingLord: nakLord,
      element: { en: 'Air', hi: 'वायु तत्त्व', or: 'ବାୟୁ ତତ୍ତ୍ୱ' },
      significance: { en: "The star group in which the Moon stood. The Vimshottari Dasha begins from it. Tradition ties this limb to Air and to the mind.", hi: "वह नक्षत्र जिसमें चंद्र थे। विंशोत्तरी दशा इसी से शुरू होती है। परंपरा इस अंग को वायु तत्त्व और मन से जोड़ती है।", or: "ଯେଉଁ ନକ୍ଷତ୍ରରେ ଚନ୍ଦ୍ର ଥିଲେ। ବିଂଶୋତ୍ତରୀ ଦଶା ଏଇଠାରୁ ଆରମ୍ଭ ହୁଏ। ପରମ୍ପରା ଏହି ଅଙ୍ଗକୁ ବାୟୁ ତତ୍ତ୍ୱ ଓ ମନ ସହ ଯୋଡ଼େ।" }
    },
    yoga: {
      name: { en: 'Janma Yoga', hi: 'जन्म योग', or: 'ଜନ୍ମ ଯୋଗ' },
      value: { en: yoga.en, hi: yoga.hi, or: yoga.or },
      rulingLord: yoga.lord,
      element: { en: 'Ether', hi: 'आकाश तत्त्व', or: 'ଆକାଶ ତତ୍ତ୍ୱ' },
      significance: { en: "The places of the Sun and the Moon added together, in 27 parts. Tradition ties this limb to Ether.", hi: "सूर्य और चंद्र के अंशों का जोड़, 27 भागों में। परंपरा इस अंग को आकाश तत्त्व से जोड़ती है।", or: "ସୂର୍ଯ୍ୟ ଓ ଚନ୍ଦ୍ରଙ୍କ ଅଂଶର ଯୋଗଫଳ, 27 ଭାଗରେ। ପରମ୍ପରା ଏହି ଅଙ୍ଗକୁ ଆକାଶ ତତ୍ତ୍ୱ ସହ ଯୋଡ଼େ।" }
    },
    karana: {
      name: { en: 'Janma Karana', hi: 'जन्म करण', or: 'ଜନ୍ମ କରଣ' },
      value: { en: karanaObj.en, hi: karanaObj.hi, or: karanaObj.or },
      rulingLord: karanaLord,
      element: { en: 'Earth', hi: 'पृथ्वी तत्त्व', or: 'ପୃଥିବୀ ତତ୍ତ୍ୱ' },
      significance: { en: "Half of a Tithi. Tradition ties this limb to Earth and to work.", hi: "तिथि का आधा भाग। परंपरा इस अंग को पृथ्वी तत्त्व और कर्म से जोड़ती है।", or: "ତିଥିର ଅଧା ଭାଗ। ପରମ୍ପରା ଏହି ଅଙ୍ଗକୁ ପୃଥିବୀ ତତ୍ତ୍ୱ ଓ କର୍ମ ସହ ଯୋଡ଼େ।" }
    },
    elementalBalance: (() => {
      // Real mathematical Pancha-Tattva distribution across 9 Grahas + Lagna (weight 2) + Moon (weight 1 bonus)
      const counts = { Agni: 0, Prithvi: 0, Vayu: 0, Jala: 0 };
      const addBySignIdx = (sIdx: number, w = 1) => {
        const mod = ((sIdx % 4) + 4) % 4;
        if (mod === 0) counts.Agni += w;
        else if (mod === 1) counts.Prithvi += w;
        else if (mod === 2) counts.Vayu += w;
        else counts.Jala += w;
      };
      if (planets) {
        (Object.values(planets) as PlanetPosition[]).forEach(p => addBySignIdx(p.signIndex, 1));
      } else {
        addBySignIdx(Math.floor(normalizeDegrees(sunLongitude) / 30), 2);
        addBySignIdx(Math.floor(normalizeDegrees(moonLongitude) / 30), 2);
      }
      if (typeof ascSignIndex === 'number') addBySignIdx(ascSignIndex, 2);
      addBySignIdx(Math.floor(normalizeDegrees(moonLongitude) / 30), 1);

      const totalW = Math.max(1, counts.Agni + counts.Prithvi + counts.Vayu + counts.Jala);
      const pct = {
        Agni: Math.round((counts.Agni / totalW) * 100),
        Prithvi: Math.round((counts.Prithvi / totalW) * 100),
        Vayu: Math.round((counts.Vayu / totalW) * 100),
        Jala: Math.round((counts.Jala / totalW) * 100),
      };
      const entries: [keyof typeof pct, number][] = [
        ['Agni', pct.Agni],
        ['Prithvi', pct.Prithvi],
        ['Vayu', pct.Vayu],
        ['Jala', pct.Jala],
      ];
      entries.sort((a, b) => b[1] - a[1]);
      const [topKey, topPct] = entries[0];
      const LABELS: Record<keyof typeof pct, { en: string; hi: string; or: string }> = {
        Agni: {
          en: `Agni (Fire) Dominant • ${topPct}%`,
          hi: `अग्नि तत्त्व प्रधान (${topPct}%)`,
          or: `ଅଗ୍ନି ତତ୍ତ୍ୱ ପ୍ରଧାନ (${topPct}%)`,
        },
        Prithvi: {
          en: `Prithvi (Earth) Dominant • ${topPct}%`,
          hi: `पृथ्वी तत्त्व प्रधान (${topPct}%)`,
          or: `ପୃଥିବୀ ତତ୍ତ୍ୱ ପ୍ରଧାନ (${topPct}%)`,
        },
        Vayu: {
          en: `Vayu (Air) Dominant • ${topPct}%`,
          hi: `वायु तत्त्व प्रधान (${topPct}%)`,
          or: `ବାୟୁ ତତ୍ତ୍ୱ ପ୍ରଧାନ (${topPct}%)`,
        },
        Jala: {
          en: `Jala (Water) Dominant • ${topPct}%`,
          hi: `जल तत्त्व प्रधान (${topPct}%)`,
          or: `ଜଳ ତତ୍ତ୍ୱ ପ୍ରଧାନ (${topPct}%)`,
        },
      };
      // Two or more Tattvas with the same share: name them all, not just the first one.
      const top = entries.filter(([, v]) => v === topPct).map(([k]) => k);
      const NAMES: Record<keyof typeof pct, { en: string; hi: string; or: string }> = {
        Agni: { en: 'Agni (Fire)', hi: 'अग्नि', or: 'ଅଗ୍ନି' },
        Prithvi: { en: 'Prithvi (Earth)', hi: 'पृथ्वी', or: 'ପୃଥିବୀ' },
        Vayu: { en: 'Vayu (Air)', hi: 'वायु', or: 'ବାୟୁ' },
        Jala: { en: 'Jala (Water)', hi: 'जल', or: 'ଜଳ' },
      };
      const equal = {
        en: `${top.map((k) => NAMES[k].en).join(' & ')} Equal • ${topPct}% each`,
        hi: `${top.map((k) => NAMES[k].hi).join(' व ')} तत्त्व बराबर (${topPct}%)`,
        or: `${top.map((k) => NAMES[k].or).join(' ଓ ')} ତତ୍ତ୍ୱ ସମାନ (${topPct}%)`,
      };
      return {
        dominantElement: top.length > 1 ? equal : LABELS[topKey],
        summary: {
          en: `Fire ${pct.Agni}% • Earth ${pct.Prithvi}% • Air ${pct.Vayu}% • Water ${pct.Jala}%. Counted from the signs of the nine Grahas, with the Lagna counted twice and the Moon once more.`,
          hi: `अग्नि ${pct.Agni}% • पृथ्वी ${pct.Prithvi}% • वायु ${pct.Vayu}% • जल ${pct.Jala}%। गिनती नौ ग्रहों की राशियों से है; लग्न दो बार और चंद्र एक बार और गिना गया है।`,
          or: `ଅଗ୍ନି ${pct.Agni}% • ପୃଥିବୀ ${pct.Prithvi}% • ବାୟୁ ${pct.Vayu}% • ଜଳ ${pct.Jala}%। ଗଣନା ନଅ ଗ୍ରହଙ୍କ ରାଶିରୁ; ଲଗ୍ନ ଦୁଇଥର ଓ ଚନ୍ଦ୍ର ଆଉ ଥରେ ଗଣାଯାଇଛି।`,
        },
      };
    })()
  };
}
