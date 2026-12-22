import { ZodiacSign, AvakhadaData, GhatakaData } from '../../types/jataka';
import { NAKSHATRA_NAMES } from '../panjika/panjika_engine';

// 27 Nakshatras 4 Pada Syllables (Nama Aksharas)
const NAKSHATRA_PADA_SYLLABLES: string[][] = [
  ['ଚୁ', 'ଚେ', 'ଚୋ', 'ଲା'], // 1. Ashwini (Chu, Che, Cho, La)
  ['ଲୀ', 'ଲୁ', 'ଲେ', 'ଲୋ'], // 2. Bharani (Li, Lu, Le, Lo)
  ['ଅ', 'ଇ', 'ଉ', 'ଏ'],   // 3. Krittika (A, I, U, E)
  ['ଓ', 'ବା', 'ବୀ', 'ବୁ'], // 4. Rohini (O, Va, Vi, Vu)
  ['ବେ', 'ବୋ', 'କା', 'କୀ'], // 5. Mrigashira (Ve, Vo, Ka, Ki)
  ['କୁ', 'ଘ', 'ଙ', 'ଛ'],   // 6. Ardra (Ku, Gha, Nga, Chha)
  ['କେ', 'କୋ', 'ହା', 'ହୀ'], // 7. Punarvasu (Ke, Ko, Ha, Hi)
  ['ହୁ', 'ହେ', 'ହୋ', 'ଡା'], // 8. Pushya (Hu, He, Ho, Da)
  ['ଡୀ', 'ଡୁ', 'ଡେ', 'ଡୋ'], // 9. Ashlesha (Di, Du, De, Do)
  ['ମା', 'ମୀ', 'ମୁ', 'ମେ'], // 10. Magha (Ma, Mi, Mu, Me)
  ['ମୋ', 'ଟା', 'ଟୀ', 'ଟୁ'], // 11. Purva Phalguni (Mo, Ta, Ti, Tu)
  ['ଟେ', 'ଟୋ', 'ପା', 'ପୀ'], // 12. Uttara Phalguni (Te, To, Pa, Pi)
  ['ପୁ', 'ଷ', 'ଣ', 'ଠ'],   // 13. Hasta (Pu, Sha, Na, Tha)
  ['ପେ', 'ପୋ', 'ରା', 'ରୀ'], // 14. Chitra (Pe, Po, Ra, Ri)
  ['ରୁ', 'ରେ', 'ରୋ', 'ତା'], // 15. Swati (Ru, Re, Ro, Ta)
  ['ତୀ', 'ତୁ', 'ତେ', 'ତୋ'], // 16. Vishakha (Ti, Tu, Te, To)
  ['ନା', 'ନୀ', 'ନୁ', 'ନେ'], // 17. Anuradha (Na, Ni, Nu, Ne)
  ['ନୋ', 'ୟା', 'ୟୀ', 'ୟୁ'], // 18. Jyeshtha (No, Ya, Yi, Yu)
  ['ୟେ', 'ୟୋ', 'ଭା', 'ଭୀ'], // 19. Mula (Ye, Yo, Bha, Bhi)
  ['ଭୁ', 'ଧା', 'ଫା', 'ଢା'], // 20. Purva Ashadha (Bhu, Dha, Pha, Dha)
  ['ଭେ', 'ଭୋ', 'ଜା', 'ଜୀ'], // 21. Uttara Ashadha (Bhe, Bho, Ja, Ji)
  ['ଖୀ', 'ଖୁ', 'ଖେ', 'ଖୋ'], // 22. Shravana (Khi, Khu, Khe, Kho)
  ['ଗା', 'ଗୀ', 'ଗୁ', 'ଗେ'], // 23. Dhanishta (Ga, Gi, Gu, Ge)
  ['ଗୋ', 'ସା', 'ସୀ', 'ସୁ'], // 24. Shatabhisha (Go, Sa, Si, Su)
  ['ସେ', 'ସୋ', 'ଦା', 'ଦୀ'], // 25. Purva Bhadrapada (Se, So, Da, Di)
  ['ଦୁ', 'ଥ', 'ଝ', 'ଞ'],   // 26. Uttara Bhadrapada (Du, Tha, Jha, Nya)
  ['ଦେ', 'ଦୋ', 'ଚା', 'ଚୀ']  // 27. Revati (De, Do, Cha, Chi)
];

const NAKSHATRA_PADA_SYLLABLES_HI: string[][] = [
  ['चु', 'चे', 'चो', 'ला'],
  ['ली', 'लू', 'ले', 'लो'],
  ['अ', 'इ', 'उ', 'ए'],
  ['ओ', 'वा', 'वी', 'वु'],
  ['वे', 'वो', 'का', 'की'],
  ['कु', 'घ', 'ङ', 'छ'],
  ['के', 'को', 'हा', 'ही'],
  ['हु', 'हे', 'हो', 'डा'],
  ['डी', 'डू', 'डे', 'डो'],
  ['मा', 'मी', 'मू', 'मे'],
  ['मो', 'टा', 'टी', 'टू'],
  ['टे', 'टो', 'पा', 'पी'],
  ['पू', 'ष', 'ण', 'ठ'],
  ['पे', 'पो', 'रा', 'री'],
  ['रु', 'रे', 'रो', 'ता'],
  ['ती', 'तू', 'ते', 'तो'],
  ['ना', 'नी', 'नू', 'ने'],
  ['नो', 'या', 'यी', 'यू'],
  ['ये', 'यो', 'भा', 'भी'],
  ['भू', 'धा', 'फा', 'ढा'],
  ['भे', 'भो', 'जा', 'जी'],
  ['खी', 'खू', 'खे', 'खो'],
  ['गा', 'गी', 'गू', 'गे'],
  ['गो', 'सा', 'सी', 'सू'],
  ['से', 'सो', 'दा', 'दी'],
  ['दु', 'थ', 'झ', 'ञ'],
  ['दे', 'दो', 'चा', 'ची']
];

const NAKSHATRA_PADA_SYLLABLES_EN: string[][] = [
  ['Chu', 'Che', 'Cho', 'La'],
  ['Li', 'Lu', 'Le', 'Lo'],
  ['A', 'I', 'U', 'E'],
  ['O', 'Va', 'Vi', 'Vu'],
  ['Ve', 'Vo', 'Ka', 'Ki'],
  ['Ku', 'Gha', 'Nga', 'Chha'],
  ['Ke', 'Ko', 'Ha', 'Hi'],
  ['Hu', 'He', 'Ho', 'Da'],
  ['Di', 'Du', 'De', 'Do'],
  ['Ma', 'Mi', 'Mu', 'Me'],
  ['Mo', 'Ta', 'Ti', 'Tu'],
  ['Te', 'To', 'Pa', 'Pi'],
  ['Pu', 'Sha', 'Na', 'Tha'],
  ['Pe', 'Po', 'Ra', 'Ri'],
  ['Ru', 'Re', 'Ro', 'Ta'],
  ['Ti', 'Tu', 'Te', 'To'],
  ['Na', 'Ni', 'Nu', 'Ne'],
  ['No', 'Ya', 'Yi', 'Yu'],
  ['Ye', 'Yo', 'Bha', 'Bhi'],
  ['Bhu', 'Dha', 'Pha', 'Dha'],
  ['Bhe', 'Bho', 'Ja', 'Ji'],
  ['Khi', 'Khu', 'Khe', 'Kho'],
  ['Ga', 'Gi', 'Gu', 'Ge'],
  ['Go', 'Sa', 'Si', 'Su'],
  ['Se', 'So', 'Da', 'Di'],
  ['Du', 'Tha', 'Jha', 'Nya'],
  ['De', 'Do', 'Cha', 'Chi']
];

// Yoni Animals and Natural Enemies
const NAKSHATRA_YONIS: { nameEn: string; nameHi: string; nameOr: string; animal: string; enemy: string }[] = [
  { nameEn: 'Horse (Ashwa)', nameHi: 'अश्व (घोड़ा)', nameOr: 'ଅଶ୍ୱ (ଘୋଡ଼ା)', animal: 'Ashwa', enemy: 'Mahisha (Buffalo)' },
  { nameEn: 'Elephant (Gaja)', nameHi: 'गज (हाथी)', nameOr: 'ଗଜ (ହାତୀ)', animal: 'Gaja', enemy: 'Simha (Lion)' },
  { nameEn: 'Sheep (Mesha)', nameHi: 'मेष (भेड़)', nameOr: 'ମେଷ (ମେଣ୍ଢା)', animal: 'Mesha', enemy: 'Vanara (Monkey)' },
  { nameEn: 'Serpent (Sarpa)', nameHi: 'सर्प (सांप)', nameOr: 'ସର୍ପ (ସାପ)', animal: 'Sarpa', enemy: 'Nakula (Mongoose)' },
  { nameEn: 'Serpent (Sarpa)', nameHi: 'सर्प (सांप)', nameOr: 'ସର୍ପ (ସାପ)', animal: 'Sarpa', enemy: 'Nakula (Mongoose)' },
  { nameEn: 'Dog (Shwana)', nameHi: 'श्वान (कुत्ता)', nameOr: 'ଶ୍ୱାନ (କୁକୁର)', animal: 'Shwana', enemy: 'Mriga (Deer)' },
  { nameEn: 'Cat (Marjara)', nameHi: 'मार्जार (बिल्ली)', nameOr: 'ମାର୍ଜାର (ବିରାଡ଼ି)', animal: 'Marjara', enemy: 'Mushaka (Rat)' },
  { nameEn: 'Sheep (Mesha)', nameHi: 'मेष (भेड़)', nameOr: 'ମେଷ (ମେଣ୍ଢା)', animal: 'Mesha', enemy: 'Vanara (Monkey)' },
  { nameEn: 'Cat (Marjara)', nameHi: 'मार्जार (बिल्ली)', nameOr: 'ମାର୍ଜାର (ବିରାଡ଼ି)', animal: 'Marjara', enemy: 'Mushaka (Rat)' },
  { nameEn: 'Rat (Mushaka)', nameHi: 'मूषक (चूहा)', nameOr: 'ମୂଷିକ (ମୂଷା)', animal: 'Mushaka', enemy: 'Marjara (Cat)' },
  { nameEn: 'Rat (Mushaka)', nameHi: 'मूषक (चूहा)', nameOr: 'ମୂଷିକ (ମୂଷା)', animal: 'Mushaka', enemy: 'Marjara (Cat)' },
  { nameEn: 'Cow (Gau)', nameHi: 'गौ (गाय)', nameOr: 'ଗୋ (ଗାଈ)', animal: 'Gau', enemy: 'Vyaghra (Tiger)' },
  { nameEn: 'Buffalo (Mahisha)', nameHi: 'महिष (भैंस)', nameOr: 'ମହିଷ (ମଇଁଷି)', animal: 'Mahisha', enemy: 'Ashwa (Horse)' },
  { nameEn: 'Tiger (Vyaghra)', nameHi: 'व्याघ्र (बाघ)', nameOr: 'ବ୍ୟାଘ୍ର (ବାଘ)', animal: 'Vyaghra', enemy: 'Gau (Cow)' },
  { nameEn: 'Buffalo (Mahisha)', nameHi: 'महिष (भैंस)', nameOr: 'ମହିଷ (ମଇଁଷି)', animal: 'Mahisha', enemy: 'Ashwa (Horse)' },
  { nameEn: 'Tiger (Vyaghra)', nameHi: 'व्याघ्र (बाघ)', nameOr: 'ବ୍ୟାଘ୍ର (ବାଘ)', animal: 'Vyaghra', enemy: 'Gau (Cow)' },
  { nameEn: 'Deer (Mriga)', nameHi: 'मृग (हिरण)', nameOr: 'ମୃଗ (ହରିଣ)', animal: 'Mriga', enemy: 'Shwana (Dog)' },
  { nameEn: 'Deer (Mriga)', nameHi: 'मृग (हिरण)', nameOr: 'ମୃଗ (ହରିଣ)', animal: 'Mriga', enemy: 'Shwana (Dog)' },
  { nameEn: 'Dog (Shwana)', nameHi: 'श्वान (कुत्ता)', nameOr: 'ଶ୍ୱାନ (କୁକୁର)', animal: 'Shwana', enemy: 'Mriga (Deer)' },
  { nameEn: 'Monkey (Vanara)', nameHi: 'वानर (बंदर)', nameOr: 'ବାନର (ମାଙ୍କଡ଼)', animal: 'Vanara', enemy: 'Mesha (Sheep)' },
  { nameEn: 'Mongoose (Nakula)', nameHi: 'नकुल (नेवला)', nameOr: 'ନକୁଳ (ନେଉଳ)', animal: 'Nakula', enemy: 'Sarpa (Serpent)' },
  { nameEn: 'Monkey (Vanara)', nameHi: 'वानर (बंदर)', nameOr: 'ବାନର (ମାଙ୍କଡ଼)', animal: 'Vanara', enemy: 'Mesha (Sheep)' },
  { nameEn: 'Lion (Simha)', nameHi: 'सिंह (शेर)', nameOr: 'ସିଂହ (ସିଂହ)', animal: 'Simha', enemy: 'Gaja (Elephant)' },
  { nameEn: 'Horse (Ashwa)', nameHi: 'अश्व (घोड़ा)', nameOr: 'ଅଶ୍ୱ (ଘୋଡ଼ା)', animal: 'Ashwa', enemy: 'Mahisha (Buffalo)' },
  { nameEn: 'Lion (Simha)', nameHi: 'सिंह (शेर)', nameOr: 'ସିଂହ (ସିଂହ)', animal: 'Simha', enemy: 'Gaja (Elephant)' },
  { nameEn: 'Cow (Gau)', nameHi: 'गौ (गाय)', nameOr: 'ଗୋ (ଗାଈ)', animal: 'Gau', enemy: 'Vyaghra (Tiger)' },
  { nameEn: 'Elephant (Gaja)', nameHi: 'गज (हाथी)', nameOr: 'ଗଜ (ହାତୀ)', animal: 'Gaja', enemy: 'Simha (Lion)' }
];

// Gana: Deva (0), Manushya (1), Rakshasa (2)
const NAKSHATRA_GANAS = [
  0, 1, 2, 1, 0, 1, 0, 0, 2, // 1-9
  2, 1, 1, 0, 2, 0, 2, 0, 2, // 10-18
  2, 1, 1, 0, 2, 2, 1, 1, 0  // 19-27
];

// Nadi: 0: Adi (Vata), 1: Madhya (Pitta), 2: Antya (Kapha)
const NAKSHATRA_NADIS = [
  0, 1, 2, 2, 1, 0, 0, 1, 2,
  2, 1, 0, 0, 1, 2, 2, 1, 0,
  0, 1, 2, 2, 1, 0, 0, 1, 2
];

/**
 * Calculates Avakhada Chakra Data based on Natal Moon Position
 */
export function calculateAvakhadaChakra(moonDegree: number, moonSign: ZodiacSign): AvakhadaData {
  const normMoon = ((moonDegree % 360) + 360) % 360;
  const nakIndex = Math.min(26, Math.max(0, Math.floor(normMoon / (360 / 27))));
  const degInNak = normMoon % (360 / 27);
  const degInSign = normMoon % 30;
  const pada = Math.min(4, Math.floor(degInNak / (360 / 108)) + 1);

  // Varna (Brahmin, Kshatriya, Vaishya, Shudra)
  let varna = { en: 'Shudra', hi: 'शूद्र', or: 'ଶୂଦ୍ର' };
  if (['Karka', 'Vrischika', 'Meena'].includes(moonSign)) {
    varna = { en: 'Brahmin (Knowledge & Intellect)', hi: 'ब्राह्मण (ज्ञान एवं सात्विकता)', or: 'ବ୍ରାହ୍ମଣ (ଜ୍ଞାନ ଓ ଧାର୍ମିକତା)' };
  } else if (['Mesha', 'Simha', 'Dhanu'].includes(moonSign)) {
    varna = { en: 'Kshatriya (Leadership & Valour)', hi: 'क्षत्रिय (तेज एवं नेतृत्व)', or: 'କ୍ଷତ୍ରିୟ (ତେଜ ଓ ପରାକ୍ରମ)' };
  } else if (['Vrishabha', 'Kanya', 'Makara'].includes(moonSign)) {
    varna = { en: 'Vaishya (Commerce & Resourcefulness)', hi: 'वैश्य (व्यापार एवं प्रबंधन)', or: 'ବୈଶ୍ୟ (ବାଣିଜ୍ୟ ଓ ସମ୍ପଦ)' };
  } else {
    varna = { en: 'Shudra (Diligence & Service)', hi: 'शूद्र (कर्मठता एवं सेवा)', or: 'ଶୂଦ୍ର (କର୍ମଠତା ଓ ନିଷ୍ଠା)' };
  }

  // Vashya (Dhanu & Makara split at 15° of the sign, NOT Nakshatra)
  let vashya = { en: 'Manava (Human)', hi: 'मानव', or: 'ମାନବ' };
  if (['Mesha', 'Vrishabha'].includes(moonSign)) {
    vashya = { en: 'Chatushpada (Quadruped)', hi: 'चतुष्पद (पशु)', or: 'ଚତୁଷ୍ପଦ (ପଶୁ)' };
  } else if (['Mithuna', 'Kanya', 'Tula', 'Kumbha'].includes(moonSign)) {
    vashya = { en: 'Dvipada / Manava (Human)', hi: 'द्विपद (मानव)', or: 'ଦ୍ୱିପଦ (ମାନବ)' };
  } else if (['Karka', 'Meena'].includes(moonSign)) {
    vashya = { en: 'Jalachara (Aquatic)', hi: 'जलचर', or: 'ଜଳଚର' };
  } else if (moonSign === 'Simha') {
    vashya = { en: 'Vanachara / Simha (Wild Lion)', hi: 'वनचर (सिंह)', or: 'ବନଚର (ସିଂହ)' };
  } else if (moonSign === 'Vrischika') {
    vashya = { en: 'Keeta (Insect / Scorpion)', hi: 'कीट (वृश्चिक)', or: 'କୀଟ (ବିଚ୍ଛା)' };
  } else if (moonSign === 'Dhanu') {
    vashya = degInSign < 15
      ? { en: 'Dvipada / Manava (Human First Half)', hi: 'द्विपद (मानव पूर्वार्ध)', or: 'ଦ୍ୱିପଦ (ମାନବ ପ୍ରଥମାର୍ଦ୍ଧ)' }
      : { en: 'Chatushpada (Quadruped Second Half)', hi: 'चतुष्पद (पशु उत्तरार्ध)', or: 'ଚତୁଷ୍ପଦ (ପଶୁ ଦ୍ୱିତୀୟାର୍ଦ୍ଧ)' };
  } else if (moonSign === 'Makara') {
    vashya = degInSign < 15
      ? { en: 'Chatushpada (Quadruped First Half)', hi: 'चतुष्पद (पशु पूर्वार्ध)', or: 'ଚତୁଷ୍ପଦ (ପଶୁ ପ୍ରଥମାର୍ଦ୍ଧ)' }
      : { en: 'Jalachara (Aquatic Crocodile Second Half)', hi: 'जलचर (मकर उत्तरार्ध)', or: 'ଜଳଚର (ମକର ଦ୍ୱିତୀୟାର୍ଦ୍ଧ)' };
  }

  // Yoni
  const YONI_ENEMY_I18N: Record<string, { en: string; hi: string; or: string }> = {
    'Mahisha (Buffalo)':  { en: 'Mahisha (Buffalo)',  hi: 'महिष (भैंस)',   or: 'ମହିଷ (ମଇଁଷି)' },
    'Simha (Lion)':       { en: 'Simha (Lion)',       hi: 'सिंह (शेर)',    or: 'ସିଂହ' },
    'Vanara (Monkey)':    { en: 'Vanara (Monkey)',    hi: 'वानर (बंदर)',   or: 'ବାନର (ମାଙ୍କଡ଼)' },
    'Nakula (Mongoose)':  { en: 'Nakula (Mongoose)',  hi: 'नकुल (नेवला)',  or: 'ନକୁଳ (ନେଉଳ)' },
    'Mriga (Deer)':       { en: 'Mriga (Deer)',       hi: 'मृग (हिरण)',    or: 'ମୃଗ (ହରିଣ)' },
    'Mushaka (Rat)':      { en: 'Mushaka (Rat)',      hi: 'मूषक (चूहा)',   or: 'ମୂଷିକ (ମୂଷା)' },
    'Vyaghra (Tiger)':    { en: 'Vyaghra (Tiger)',    hi: 'व्याघ्र (बाघ)',  or: 'ବ୍ୟାଘ୍ର (ବାଘ)' },
    'Ashwa (Horse)':      { en: 'Ashwa (Horse)',      hi: 'अश्व (घोड़ा)',   or: 'ଅଶ୍ୱ (ଘୋଡ଼ା)' },
    'Gau (Cow)':          { en: 'Gau (Cow)',          hi: 'गौ (गाय)',     or: 'ଗୋ (ଗାଈ)' },
    'Sarpa (Serpent)':    { en: 'Sarpa (Serpent)',    hi: 'सर्प (सांप)',   or: 'ସର୍ପ (ସାପ)' },
    'Shwana (Dog)':       { en: 'Shwana (Dog)',       hi: 'श्वान (कुत्ता)',  or: 'ଶ୍ୱାନ (କୁକୁର)' },
    'Mesha (Sheep)':      { en: 'Mesha (Sheep)',      hi: 'मेष (भेड़)',    or: 'ମେଷ (ମେଣ୍ଢା)' },
    'Marjara (Cat)':      { en: 'Marjara (Cat)',      hi: 'मार्जार (बिल्ली)', or: 'ମାର୍ଜାର (ବିରାଡ଼ି)' },
    'Gaja (Elephant)':    { en: 'Gaja (Elephant)',    hi: 'गज (हाथी)',    or: 'ଗଜ (ହାତୀ)' },
  };
  const yoniObj = NAKSHATRA_YONIS[nakIndex];
  const yoni = {
    en: yoniObj.nameEn,
    hi: yoniObj.nameHi,
    or: yoniObj.nameOr,
    animal: yoniObj.animal,
    enemyYoni: yoniObj.enemy,
    enemyYoniLocalized: YONI_ENEMY_I18N[yoniObj.enemy] || { en: yoniObj.enemy, hi: yoniObj.enemy, or: yoniObj.enemy },
  };

  // Gana
  const ganaIdx = NAKSHATRA_GANAS[nakIndex];
  let gana = {
    en: 'Deva Gana (Divine & Benevolent)',
    hi: 'देव गण (सात्विक, शांत एवं परोपकारी)',
    or: 'ଦେବ ଗଣ (ଶାନ୍ତ, ଦୟାଳୁ ଓ ସଦାଚାରୀ)',
    trait: {
      en: 'Virtuous, philanthropic, diplomatic and peaceful.',
      hi: 'सदाचारी, परोपकारी, धैर्यवान और शांत स्वभाव।',
      or: 'ପରୋପକାରୀ, ସଦାଚାରୀ, ଧୈର୍ଯ୍ୟବାନ ଓ ଶାନ୍ତ ଚରିତ୍ର।'
    }
  };
  if (ganaIdx === 1) {
    gana = {
      en: 'Manushya Gana (Human & Pragmatic)',
      hi: 'मनुष्य गण (कर्मठ, स्वाभिमानी एवं व्यावहारिक)',
      or: 'ମନୁଷ୍ୟ ଗଣ (କର୍ମଠ, ସ୍ୱାଭିମାନୀ ଓ ବ୍ୟାବହାରିକ)',
      trait: {
        en: 'Self-respecting, hardworking, family oriented and balanced.',
        hi: 'स्वाभिमानी, कर्मठ, कुटुंब-प्रेमी और संतुलित बुद्धि।',
        or: 'କର୍ମନିଷ୍ଠ, ଆତ୍ମସମ୍ମାନୀ, ପରିବାରପ୍ରିୟ ଓ ବ୍ୟାବହାରିକ।'
      }
    };
  } else if (ganaIdx === 2) {
    gana = {
      en: 'Rakshasa Gana (Dynamic, Fearless & Dominant)',
      hi: 'राक्षस गण (साहसी, प्रखर, निर्भीक एवं महत्वाकांक्षी)',
      or: 'ରାକ୍ଷସ ଗଣ (ସାହସୀ, ନିର୍ଭୀକ, ତେଜସ୍ୱୀ ଓ ମହତ୍ତ୍ୱାକାଂକ୍ଷୀ)',
      trait: {
        en: 'Fiercely independent, courageous, sharp intuition and uncompromising.',
        hi: 'अत्यंत साहसी, स्पष्टवादी, तीव्र अंतर्ज्ञान और दृढ़ संकल्पी।',
        or: 'ନିର୍ଭୟ, ଦୃଢ଼ ସଂକଳ୍ପୀ, ତୀକ୍ଷ୍ଣ ବୁଦ୍ଧି ଓ ପ୍ରଭାବଶାଳୀ ବ୍ୟକ୍ତିତ୍ୱ।'
      }
    };
  }

  // Nadi
  const nadiIdx = NAKSHATRA_NADIS[nakIndex];
  let nadi = {
    en: 'Adi Nadi (Vata / Air-Ethereal)',
    hi: 'आदि नाड़ी (वात प्रकृति)',
    or: 'ଆଦି ନାଡ଼ି (ବାତ ପ୍ରକୃତି)',
    dosha: 'Vata',
    doshaLocalized: { en: 'Vata', hi: 'वात', or: 'ବାତ' },
    ayurvedicGuidance: {
        en: 'Tradition links Adi Nadi with Vata nature. This is not a health finding: for health, food and medicine ask a doctor.',
        hi: 'परंपरा में आदि नाड़ी को वात प्रकृति से जोड़ा जाता है। यह स्वास्थ्य की जाँच नहीं है: स्वास्थ्य, भोजन और दवा के लिए डॉक्टर से पूछें।',
        or: 'ପରମ୍ପରାରେ ଆଦି ନାଡ଼ୀକୁ ବାତ ପ୍ରକୃତି ସହ ଯୋଡ଼ାଯାଏ। ଏହା ସ୍ୱାସ୍ଥ୍ୟ ପରୀକ୍ଷା ନୁହେଁ: ସ୍ୱାସ୍ଥ୍ୟ, ଖାଦ୍ୟ ଓ ଔଷଧ ପାଇଁ ଡାକ୍ତରଙ୍କୁ ପଚାରନ୍ତୁ।'
      }
  };
  if (nadiIdx === 1) {
    nadi = {
      en: 'Madhya Nadi (Pitta / Fiery-Metabolic)',
      hi: 'मध्य नाड़ी (पित्त प्रकृति)',
      or: 'ମଧ୍ୟ ନାଡ଼ି (ପିତ୍ତ ପ୍ରକୃତି)',
      dosha: 'Pitta',
      doshaLocalized: { en: 'Pitta', hi: 'पित्त', or: 'ପିତ୍ତ' },
      ayurvedicGuidance: {
        en: 'Tradition links Madhya Nadi with Pitta nature. This is not a health finding: for health, food and medicine ask a doctor.',
        hi: 'परंपरा में मध्य नाड़ी को पित्त प्रकृति से जोड़ा जाता है। यह स्वास्थ्य की जाँच नहीं है: स्वास्थ्य, भोजन और दवा के लिए डॉक्टर से पूछें।',
        or: 'ପରମ୍ପରାରେ ମଧ୍ୟ ନାଡ଼ୀକୁ ପିତ୍ତ ପ୍ରକୃତି ସହ ଯୋଡ଼ାଯାଏ। ଏହା ସ୍ୱାସ୍ଥ୍ୟ ପରୀକ୍ଷା ନୁହେଁ: ସ୍ୱାସ୍ଥ୍ୟ, ଖାଦ୍ୟ ଓ ଔଷଧ ପାଇଁ ଡାକ୍ତରଙ୍କୁ ପଚାରନ୍ତୁ।'
      }
    };
  } else if (nadiIdx === 2) {
    nadi = {
      en: 'Antya Nadi (Kapha / Water-Earth)',
      hi: 'अंत्य नाड़ी (कफ प्रकृति)',
      or: 'ଅନ୍ତ୍ୟ ନାଡ଼ି (କଫ ପ୍ରକୃତି)',
      dosha: 'Kapha',
      doshaLocalized: { en: 'Kapha', hi: 'कफ', or: 'କଫ' },
      ayurvedicGuidance: {
        en: 'Tradition links Antya Nadi with Kapha nature. This is not a health finding: for health, food and medicine ask a doctor.',
        hi: 'परंपरा में अन्त्य नाड़ी को कफ प्रकृति से जोड़ा जाता है। यह स्वास्थ्य की जाँच नहीं है: स्वास्थ्य, भोजन और दवा के लिए डॉक्टर से पूछें।',
        or: 'ପରମ୍ପରାରେ ଅନ୍ତ୍ୟ ନାଡ଼ୀକୁ କଫ ପ୍ରକୃତି ସହ ଯୋଡ଼ାଯାଏ। ଏହା ସ୍ୱାସ୍ଥ୍ୟ ପରୀକ୍ଷା ନୁହେଁ: ସ୍ୱାସ୍ଥ୍ୟ, ଖାଦ୍ୟ ଓ ଔଷଧ ପାଇଁ ଡାକ୍ତରଙ୍କୁ ପଚାରନ୍ତୁ।'
      }
    };
  }

  // Tatwa
  let tatwa = { en: 'Agni (Fire)', hi: 'अग्नि तत्त्व', or: 'ଅଗ୍ନି ତତ୍ତ୍ୱ' };
  if (['Vrishabha', 'Kanya', 'Makara'].includes(moonSign)) {
    tatwa = { en: 'Prithvi (Earth)', hi: 'पृथ्वी तत्त्व', or: 'ପୃଥିବୀ ତତ୍ତ୍ୱ' };
  } else if (['Mithuna', 'Tula', 'Kumbha'].includes(moonSign)) {
    tatwa = { en: 'Vayu (Air)', hi: 'वायु तत्त्व', or: 'ବାୟୁ ତତ୍ତ୍ୱ' };
  } else if (['Karka', 'Vrischika', 'Meena'].includes(moonSign)) {
    tatwa = { en: 'Jala (Water)', hi: 'जल तत्त्व', or: 'ଜଳ ତତ୍ତ୍ୱ' };
  }

  // Nama Aksharas
  const namaAksharas = NAKSHATRA_PADA_SYLLABLES[nakIndex] || ['ଓଁ', 'ଶ୍ରୀ', 'ରା', 'ମ'];
  const namaAksharasLocalized = {
    or: namaAksharas,
    hi: NAKSHATRA_PADA_SYLLABLES_HI[nakIndex] || ['ॐ', 'श्री', 'रा', 'म'],
    en: NAKSHATRA_PADA_SYLLABLES_EN[nakIndex] || ['Om', 'Shri', 'Ra', 'Ma'],
  };

  return {
    varna,
    vashya,
    yoni,
    gana,
    nadi,
    tatwa,
    namaAksharas,
    namaAksharasLocalized,
    pada
  };
}

/**
 * Ghataka (Ghata) Chakra of the birth Moon sign.
 * Month, tithi group, weekday, nakshatra and prahar: Date Panchang, as listed on jyotishmitramilind.in
 * ("राशींचे घात चक्र", 21 Feb 2025, "संदर्भ : दाते पंचांग"); the same values are in the table of
 * sanjayprabhakaran.blogspot.com ("Ghaata Chakra", Oct 2025). Ghata Moon sign, which differs for men and
 * women: the blog table (male / female columns); Mesha and Vrishabha agree with panchang.karmkandsikhen.in.
 * Use (nivaran4u.blogspot.com, "Rashi Ghaat Chakra"): leave these out when starting something new
 * (travel, government work, a case, a vehicle, a job); marriage, upanayana, yajna and pilgrimage are exempt.
 */
type Tri = { en: string; hi: string; or: string };
const MASA: Tri[] = [
  { en: 'Chaitra', hi: 'चैत्र', or: 'ଚୈତ୍ର' }, { en: 'Vaishakha', hi: 'वैशाख', or: 'ବୈଶାଖ' },
  { en: 'Jyeshtha', hi: 'ज्येष्ठ', or: 'ଜ୍ୟେଷ୍ଠ' }, { en: 'Ashadha', hi: 'आषाढ़', or: 'ଆଷାଢ଼' },
  { en: 'Shravana', hi: 'श्रावण', or: 'ଶ୍ରାବଣ' }, { en: 'Bhadrapada', hi: 'भाद्रपद', or: 'ଭାଦ୍ରବ' },
  { en: 'Ashwina', hi: 'आश्विन', or: 'ଆଶ୍ୱିନ' }, { en: 'Kartika', hi: 'कार्तिक', or: 'କାର୍ତ୍ତିକ' },
  { en: 'Margashirsha', hi: 'मार्गशीर्ष', or: 'ମାର୍ଗଶିର' }, { en: 'Pausha', hi: 'पौष', or: 'ପୌଷ' },
  { en: 'Magha', hi: 'माघ', or: 'ମାଘ' }, { en: 'Phalguna', hi: 'फाल्गुन', or: 'ଫାଲ୍ଗୁନ' },
];
const TITHI_GROUP: Record<'nanda' | 'bhadra' | 'jaya' | 'rikta' | 'purna', Tri> = {
  nanda: { en: '1, 6, 11 (Nanda)', hi: '१, ६, ११ (नंदा)', or: '୧, ୬, ୧୧ (ନନ୍ଦା)' },
  bhadra: { en: '2, 7, 12 (Bhadra)', hi: '२, ७, १२ (भद्रा)', or: '୨, ୭, ୧୨ (ଭଦ୍ରା)' },
  jaya: { en: '3, 8, 13 (Jaya)', hi: '३, ८, १३ (जया)', or: '୩, ୮, ୧୩ (ଜୟା)' },
  rikta: { en: '4, 9, 14 (Rikta)', hi: '४, ९, १४ (रिक्ता)', or: '୪, ୯, ୧୪ (ରିକ୍ତା)' },
  purna: { en: '5, 10, 15 (Purna)', hi: '५, १०, १५ (पूर्णा)', or: '୫, ୧୦, ୧୫ (ପୂର୍ଣ୍ଣା)' },
};
const VARA: Tri[] = [
  { en: 'Sunday', hi: 'रविवार', or: 'ରବିବାର' }, { en: 'Monday', hi: 'सोमवार', or: 'ସୋମବାର' },
  { en: 'Tuesday', hi: 'मंगलवार', or: 'ମଙ୍ଗଳବାର' }, { en: 'Wednesday', hi: 'बुधवार', or: 'ବୁଧବାର' },
  { en: 'Thursday', hi: 'गुरुवार', or: 'ଗୁରୁବାର' }, { en: 'Friday', hi: 'शुक्रवार', or: 'ଶୁକ୍ରବାର' },
  { en: 'Saturday', hi: 'शनिवार', or: 'ଶନିବାର' },
];
const NAK: Record<string, Tri> = {
  magha: { en: 'Magha', hi: 'मघा', or: 'ମଘା' }, hasta: { en: 'Hasta', hi: 'हस्त', or: 'ହସ୍ତା' },
  swati: { en: 'Swati', hi: 'स्वाती', or: 'ସ୍ୱାତୀ' }, anuradha: { en: 'Anuradha', hi: 'अनुराधा', or: 'ଅନୁରାଧା' },
  mula: { en: 'Mula', hi: 'मूल', or: 'ମୂଳା' }, shravana: { en: 'Shravana', hi: 'श्रवण', or: 'ଶ୍ରବଣା' },
  shatabhisha: { en: 'Shatabhisha', hi: 'शतभिषा', or: 'ଶତଭିଷା' }, revati: { en: 'Revati', hi: 'रेवती', or: 'ରେବତୀ' },
  bharani: { en: 'Bharani', hi: 'भरणी', or: 'ଭରଣୀ' }, rohini: { en: 'Rohini', hi: 'रोहिणी', or: 'ରୋହିଣୀ' },
  ardra: { en: 'Ardra', hi: 'आर्द्रा', or: 'ଆର୍ଦ୍ରା' }, ashlesha: { en: 'Ashlesha', hi: 'आश्लेषा', or: 'ଅଶ୍ଳେଷା' },
};
const PRAHAR: Tri[] = [
  { en: '1st prahar of the day', hi: 'दिन का पहला प्रहर', or: 'ଦିନର ପ୍ରଥମ ପ୍ରହର' },
  { en: '2nd prahar of the day', hi: 'दिन का दूसरा प्रहर', or: 'ଦିନର ଦ୍ୱିତୀୟ ପ୍ରହର' },
  { en: '3rd prahar of the day', hi: 'दिन का तीसरा प्रहर', or: 'ଦିନର ତୃତୀୟ ପ୍ରହର' },
  { en: '4th prahar of the day', hi: 'दिन का चौथा प्रहर', or: 'ଦିନର ଚତୁର୍ଥ ପ୍ରହର' },
];
type GhataRow = { masa: number; tithi: keyof typeof TITHI_GROUP; vara: number; nak: string; prahar: number; male: ZodiacSign; female: ZodiacSign };
/** By Moon sign, Mesha … Meena (masa 0 = Chaitra, vara 0 = Sunday, prahar 1–4). */
export const GHATA_CHAKRA: Record<ZodiacSign, GhataRow> = {
  Mesha: { masa: 7, tithi: 'nanda', vara: 0, nak: 'magha', prahar: 1, male: 'Mesha', female: 'Mesha' },
  Vrishabha: { masa: 8, tithi: 'purna', vara: 6, nak: 'hasta', prahar: 4, male: 'Simha', female: 'Vrischika' },
  Mithuna: { masa: 3, tithi: 'bhadra', vara: 1, nak: 'swati', prahar: 3, male: 'Dhanu', female: 'Tula' },
  Karka: { masa: 9, tithi: 'bhadra', vara: 3, nak: 'anuradha', prahar: 1, male: 'Vrishabha', female: 'Dhanu' },
  Simha: { masa: 2, tithi: 'jaya', vara: 6, nak: 'mula', prahar: 1, male: 'Kanya', female: 'Karka' },
  Kanya: { masa: 5, tithi: 'purna', vara: 6, nak: 'shravana', prahar: 1, male: 'Makara', female: 'Mithuna' },
  Tula: { masa: 10, tithi: 'rikta', vara: 4, nak: 'shatabhisha', prahar: 4, male: 'Mithuna', female: 'Kanya' },
  Vrischika: { masa: 6, tithi: 'nanda', vara: 5, nak: 'revati', prahar: 1, male: 'Tula', female: 'Vrishabha' },
  Dhanu: { masa: 4, tithi: 'jaya', vara: 5, nak: 'bharani', prahar: 1, male: 'Karka', female: 'Makara' },
  Makara: { masa: 1, tithi: 'rikta', vara: 2, nak: 'rohini', prahar: 4, male: 'Vrischika', female: 'Kumbha' },
  Kumbha: { masa: 0, tithi: 'jaya', vara: 4, nak: 'ardra', prahar: 3, male: 'Kumbha', female: 'Simha' },
  Meena: { masa: 11, tithi: 'purna', vara: 5, nak: 'ashlesha', prahar: 4, male: 'Meena', female: 'Meena' },
};

export const GHATA_USE_NOTE: Tri = {
  en: 'Tradition (Rashi Ghaat Chakra): avoid starting something new on these (travel, government work, a court case, a new vehicle or job). Marriage, upanayana, yajna and pilgrimage are not judged by it, nor is work already running.',
  hi: 'परंपरा (राशि घात चक्र): इन दिनों नया काम शुरू न करें (यात्रा, सरकारी काम, मुकदमा, नया वाहन या नौकरी)। विवाह, उपनयन, यज्ञ और तीर्थ यात्रा पर यह नहीं देखा जाता, और चल रहे काम पर भी नहीं।',
  or: 'ପରମ୍ପରା (ରାଶି ଘାତ ଚକ୍ର): ଏହି ଦିନମାନଙ୍କରେ ନୂଆ କାମ ଆରମ୍ଭ କରନ୍ତୁ ନାହିଁ (ଯାତ୍ରା, ସରକାରୀ କାମ, ମକଦ୍ଦମା, ନୂଆ ଗାଡ଼ି ବା ଚାକିରି)। ବିବାହ, ଉପନୟନ, ଯଜ୍ଞ ଓ ତୀର୍ଥଯାତ୍ରାରେ ଏହା ଦେଖାଯାଏ ନାହିଁ, ଚାଲୁଥିବା କାମରେ ମଧ୍ୟ ନୁହେଁ।',
};

export function calculateGhatakaChakra(moonSign: ZodiacSign, gender?: string): GhatakaData {
  const r = GHATA_CHAKRA[moonSign];
  const masa = MASA[r.masa];
  const tithi = TITHI_GROUP[r.tithi];
  const vara = VARA[r.vara];
  const nakshatra = NAK[r.nak];
  const prahar = PRAHAR[r.prahar - 1];
  return {
    ghatakaRashi: gender === 'female' ? r.female : r.male,
    ghatakaMasa: `${masa.or} (${masa.en})`,
    ghatakaTithi: `${tithi.or} (${tithi.en})`,
    ghatakaVara: `${vara.or} (${vara.en})`,
    ghatakaNakshatra: `${nakshatra.or} (${nakshatra.en})`,
    ghatakaPrahar: `${prahar.or} (${prahar.en})`,
    ghatakaMasaLocalized: masa,
    ghatakaTithiLocalized: tithi,
    ghatakaVaraLocalized: vara,
    ghatakaNakshatraLocalized: nakshatra,
    ghatakaPraharLocalized: prahar,
    cautionGuidance: GHATA_USE_NOTE,
  };
}
