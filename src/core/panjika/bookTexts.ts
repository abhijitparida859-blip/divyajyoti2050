/**
 * What suits an hour, a direction or a rising sign: one place for the whole app, and only what a book says.
 * Read in 2026 for this file (report docs/cloud/audit-rashifal-hora.md has the pages):
 *  - Brihat Samhita, tr. N. Chidambaram Iyer (1884), ch. 57 of the translation = ch. 104, stanzas 61 to 63:
 *    the works of the weekdays. Muhurta Chintamani 1.56: work told for a weekday may be done in the Hora of its
 *    lord on any day.
 *  - Muhurta Chintamani, chapter on journeys: stanza 10 (Dishashool), 87 (what is eaten before leaving, by
 *    weekday), 43, 44 and 46 (Kumbha and Mina rising left out for journeys; a water sign for a boat); chapter on
 *    entering a house, stanza 1 (a fixed sign rising).
 *  - Brihat Jataka, tr. N. Chidambaram Iyer (1885), 1.11 (movable, fixed, dual; direction of the signs) and 2.5
 *    (colour and direction of the planets).
 * Works of theft, cheating and the like that the old list also names are left out. Choghadiya was not found in
 * these books: it is the custom of the almanacs and is called that.
 */
type Tri = { or: string; hi: string; en: string };
export type GrahaKey = 'sun' | 'moon' | 'mars' | 'mercury' | 'jupiter' | 'venus' | 'saturn';

export const HORA_WORKS: Record<GrahaKey, Tri> = {
  sun: {
    or: 'ସୁନା, ତମ୍ବା, ଔଷଧ, ସରକାରୀ ସେବା, ନିଆଁର କାମ ଓ ବିକ୍ରିବଟା।',
    hi: 'सोना, ताँबा, दवा, राजकीय सेवा, आग से जुड़े काम और बिक्री।',
    en: 'Gold, copper, medicine, government service, work with fire and selling.',
  },
  moon: {
    or: 'ରତ୍ନ, ମୋତି, ରୂପା, ଜଳ ଓ କ୍ଷୀରର କାମ, ଭୋଜନ, ଚାଷ, ଫୁଲ ଓ ବସ୍ତ୍ର।',
    hi: 'रत्न, मोती, चाँदी, जल और दूध के काम, भोजन, खेती, फूल और वस्त्र।',
    en: 'Jewels, pearls, silver, work with water and milk, food, farming, flowers and cloth.',
  },
  mars: {
    or: 'ଖଣି, ସୁନା, ନିଆଁର କାମ, ପ୍ରବାଳ, ଅସ୍ତ୍ରଶସ୍ତ୍ର, ସେନା ଓ ଲାଲ ଜିନିଷ।',
    hi: 'खान, सोना, आग के काम, मूँगा, शस्त्र, सेना और लाल चीज़ें।',
    en: 'Mines, gold, work with fire, coral, weapons, the army and red things.',
  },
  mercury: {
    or: 'ପାଠପଢ଼ା, ଲେଖାଲେଖି, କଳା, ଜମି, ବସ୍ତ୍ର, ସୁଗନ୍ଧ, ମନ୍ତ୍ର ଓ ବିକ୍ରିବଟା।',
    hi: 'पढ़ाई, लेखन, कला, भूमि, वस्त्र, सुगंध, मंत्र और बिक्री।',
    en: 'Study, writing, arts, land, cloth, perfume, mantras and selling.',
  },
  jupiter: {
    or: 'ଶୁଭ କାମ, ପୂଜା, ଯଜ୍ଞ, ମନ୍ଦିର, ବିଦ୍ୟା, ଔଷଧ, ସୁନା, ରୂପା ଓ ଅଳଙ୍କାର।',
    hi: 'शुभ कार्य, पूजा, यज्ञ, मंदिर, विद्या, औषधि, सोना, चाँदी और आभूषण।',
    en: 'Auspicious work, worship, sacred fire, temples, learning, medicine, gold, silver and ornaments.',
  },
  venus: {
    or: 'ଚିତ୍ରକଳା, ବସ୍ତ୍ର, ରୂପା, ଫୁଲ, ସୁଗନ୍ଧ, ଗାଡ଼ି, ଗାଈ, ବେପାର ଓ ଚାଷ।',
    hi: 'चित्रकला, वस्त्र, चाँदी, फूल, सुगंध, वाहन, गाय, व्यापार और खेती।',
    en: 'Painting, cloth, silver, flowers, perfume, vehicles, cows, trade and farming.',
  },
  saturn: {
    or: 'ଲୁହା, ଦଉଡ଼ି ଓ ସେବକଙ୍କ କାମ। ପରମ୍ପରାରେ ନୂଆ ଶୁଭ କାମ ଟାଳନ୍ତି।',
    hi: 'लोहा, रस्सी और सेवकों से जुड़े काम। परंपरा में नया शुभ काम टालते हैं।',
    en: 'Iron, rope and work with servants. By custom new auspicious work is left out.',
  },
};

export const HORA_SOURCE: Tri = {
  or: 'କାମ ତାଲିକା: ବୃହତ୍ ସଂହିତା (ବାରର କାମ) ଓ ମୁହୂର୍ତ୍ତ ଚିନ୍ତାମଣି। ଶୁଭ-ଅଶୁଭ ଚିହ୍ନ ପାଞ୍ଜିର ପରମ୍ପରା।',
  hi: 'कामों की सूची: बृहत्संहिता (वार के काम) और मुहूर्त चिंतामणि। शुभ-अशुभ का निशान पंचांगों की परंपरा है।',
  en: 'List of works: Brihat Samhita (works of the weekdays) and Muhurta Chintamani. The good / avoid mark is the custom of the almanacs.',
};

/** What the traveller takes when he must go in the direction of the Dishashool, Sunday first. */
export const DISHA_FOOD: readonly Tri[] = [
  { or: 'ଶିଖରିଣୀ (ମିଠା ଦହି)', hi: 'शिखरन (मीठा दही)', en: 'shikharan (sweetened curd)' },
  { or: 'କ୍ଷୀରି', hi: 'खीर', en: 'kheer (rice in milk)' },
  { or: 'କାଞ୍ଜି', hi: 'कांजी', en: 'kanji (sour rice water)' },
  { or: 'ଫୁଟା କ୍ଷୀର', hi: 'उबला दूध', en: 'boiled milk' },
  { or: 'ଦହି', hi: 'दही', en: 'curd' },
  { or: 'କଞ୍ଚା କ୍ଷୀର', hi: 'कच्चा दूध', en: 'unboiled milk' },
  { or: 'ରାଶି ମିଶା ଭାତ', hi: 'तिल मिला भात', en: 'rice with sesame' },
];

/** The same as a whole sentence, with its book. */
export const dishaRemedy = (weekday: number): Tri => {
  const f = DISHA_FOOD[((weekday % 7) + 7) % 7];
  return {
    or: `${f.or} ଖାଇ ବାହାରନ୍ତୁ (ମୁହୂର୍ତ୍ତ ଚିନ୍ତାମଣି)`,
    hi: `${f.hi} लेकर निकलें (मुहूर्त चिंतामणि)`,
    en: `Take ${f.en} before leaving (Muhurta Chintamani)`,
  };
};

export const CHOGHADIYA_WORDS: Record<'amrita' | 'shubha' | 'labha' | 'chara' | 'udvega' | 'roga' | 'kaala', Tri> = {
  amrita: { or: 'ସବୁ ଶୁଭ କାମ ପାଇଁ ଭଲ।', hi: 'सभी शुभ कामों के लिए अच्छा।', en: 'Good for all auspicious work.' },
  shubha: { or: 'ପୂଜା ଓ ଶୁଭ ଆରମ୍ଭ ପାଇଁ ଭଲ।', hi: 'पूजा और शुभ आरंभ के लिए अच्छा।', en: 'Good for worship and good beginnings.' },
  labha: { or: 'ବେପାର ଓ ବିଦ୍ୟା ପାଇଁ ଭଲ।', hi: 'व्यापार और विद्या के लिए अच्छा।', en: 'Good for trade and learning.' },
  chara: { or: 'ଯାତ୍ରା ପାଇଁ ଭଲ।', hi: 'यात्रा के लिए अच्छा।', en: 'Good for travel.' },
  udvega: { or: 'ନୂଆ ଶୁଭ କାମ ଟାଳନ୍ତି।', hi: 'नया शुभ काम टालते हैं।', en: 'New auspicious work is left out.' },
  roga: { or: 'ନୂଆ ଶୁଭ କାମ ଟାଳନ୍ତି।', hi: 'नया शुभ काम टालते हैं।', en: 'New auspicious work is left out.' },
  kaala: { or: 'ନୂଆ ଶୁଭ କାମ ଟାଳନ୍ତି।', hi: 'नया शुभ काम टालते हैं।', en: 'New auspicious work is left out.' },
};

/** Food rule by Tithi (the lists stand in odia_calendar_engine.ts): Tithi 1 to 14 as in Brahma Khanda, chapter 27. */
export const TITHI_FOOD_SOURCE: Tri = {
  or: 'ବ୍ରହ୍ମବୈବର୍ତ୍ତ ପୁରାଣ ଅନୁସାରେ',
  hi: 'ब्रह्मवैवर्त पुराण के अनुसार',
  en: 'After the Brahma Vaivarta Purana',
};

export const CHOGHADIYA_SOURCE: Tri = {
  or: 'ଚୌଘଡ଼ିଆ ପାଞ୍ଜିର ପ୍ରଚଳିତ ପରମ୍ପରା।',
  hi: 'चौघड़िया पंचांगों की प्रचलित परंपरा है।',
  en: 'Choghadiya is a living custom of the almanacs.',
};

/** Colour of the lord of a sign or weekday (Brihat Jataka 2.5; the white of Venus: Brihat Samhita 104.47). */
export const GRAHA_COLOUR: Record<GrahaKey, Tri & { hex: string }> = {
  sun: { or: 'ତମ୍ବା ରଙ୍ଗ', hi: 'ताँबई', en: 'Copper', hex: '#c2662d' },
  moon: { or: 'ଧଳା', hi: 'सफ़ेद', en: 'White', hex: '#f1f5f9' },
  mars: { or: 'ଲାଲ', hi: 'लाल', en: 'Red', hex: '#dc2626' },
  mercury: { or: 'ସବୁଜ', hi: 'हरा', en: 'Green', hex: '#10b981' },
  jupiter: { or: 'ହଳଦିଆ', hi: 'पीला', en: 'Yellow', hex: '#facc15' },
  venus: { or: 'ଧଳା', hi: 'सफ़ेद', en: 'White', hex: '#f1f5f9' },
  saturn: { or: 'କଳା', hi: 'काला', en: 'Black', hex: '#1f2937' },
};

const SIGN_DIRECTION: readonly Tri[] = [
  { or: 'ପୂର୍ବ', hi: 'पूर्व', en: 'east' },
  { or: 'ଦକ୍ଷିଣ', hi: 'दक्षिण', en: 'south' },
  { or: 'ପଶ୍ଚିମ', hi: 'पश्चिम', en: 'west' },
  { or: 'ଉତ୍ତର', hi: 'उत्तर', en: 'north' },
];
const FIXED = [1, 4, 7, 10];
const NO_JOURNEY = [10, 11];
/** Karka and Mina; the second half of Makara, also counted by some, is left out. */
const WATER = [3, 11];

/** What the books say of the sign that is rising (0 = Mesha). */
export function lagnaWords(rashiIdx: number): Tri {
  const d = SIGN_DIRECTION[rashiIdx % 4];
  const out = { or: [`ରାଶିର ଦିଗ ${d.or}।`], hi: [`राशि की दिशा ${d.hi}।`], en: [`Direction of the sign: ${d.en}.`] };
  const add = (or: string, hi: string, en: string) => {
    out.or.push(or);
    out.hi.push(hi);
    out.en.push(en);
  };
  if (FIXED.includes(rashiIdx)) add('ନୂଆ ଘରେ ପ୍ରବେଶ ପାଇଁ ଭଲ।', 'नए घर में प्रवेश के लिए अच्छा।', 'Good for entering a new house.');
  if (WATER.includes(rashiIdx)) add('ଡଙ୍ଗା ଯାତ୍ରା ପାଇଁ ଭଲ।', 'नाव की यात्रा के लिए अच्छा।', 'Good for a journey by boat.');
  if (NO_JOURNEY.includes(rashiIdx))
    add(
      rashiIdx === 11 ? 'ଅନ୍ୟ ଯାତ୍ରା ଏଥିରେ ଟାଳନ୍ତି।' : 'ଯାତ୍ରା ଏଥିରେ ଟାଳନ୍ତି।',
      rashiIdx === 11 ? 'दूसरी यात्राएँ इसमें टालते हैं।' : 'यात्रा इसमें टालते हैं।',
      rashiIdx === 11 ? 'Other journeys are left out.' : 'Journeys are left out.'
    );
  return { or: out.or.join(' '), hi: out.hi.join(' '), en: out.en.join(' ') };
}

export const LAGNA_SOURCE: Tri = {
  or: 'ଚର-ସ୍ଥିର ଓ ଦିଗ: ବୃହଜ୍ଜାତକ। ଗୃହପ୍ରବେଶ ଓ ଯାତ୍ରା: ମୁହୂର୍ତ୍ତ ଚିନ୍ତାମଣି। ବାକି କାମ ପରମ୍ପରା ଅନୁସାରେ।',
  hi: 'चर-स्थिर और दिशा: बृहज्जातक। गृह प्रवेश और यात्रा: मुहूर्त चिंतामणि। बाकी काम परंपरा के अनुसार।',
  en: 'Movable, fixed and direction: Brihat Jataka. House entry and journeys: Muhurta Chintamani. Other works by custom.',
};
