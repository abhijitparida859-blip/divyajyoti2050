// What the Palm page may say, and where each sentence comes from (owner, 18 Dec 2026: "jhoot nehi
// bolna hai… konsi jaga se kia data lia gaya hai wo bhi mention karenge").
//
// Rules for this file:
// - Every meaning is written as what a book says ("is linked with…"), never as a promise.
// - Every meaning names its book and chapter / verse. Only books that were read in a public copy:
//     * Varahamihira, Brihat Samhita, English translation by N. Chidambaram Iyer (1884),
//       chapter 68 (features of men, 36-49; printed there as "Chapter XXI (68)", Part II, pp. 104-106),
//       chapter 69 (signs of the five great men) and chapter 70 (features of women).
//     * Garuda Purana, English translation by Manmatha Nath Dutt (1908), chapters 63-65, pp. 162-170
//       (features of men and women "as described by Samudra").
//     * Cheiro, "Palmistry for All" (1916), public domain. Chapter numbers are its own
//       table of contents (Part I lines, Part II shape of the hand and mounts).
// - What is said about what was seen on a hand (each line, mount, mark and figure) stands in palmBook.ts.
// - No age, illness, death or children's lifespan, even where an old book has it: such
//   passages are named as left out, never shown.
// - No invented Sanskrit verse. The element names of the hand are the app's own grouping of a
//   measured ratio and say so.
import type { HastaType, ParvatKey, RekhaKey } from './palmShastra1';

export type PalmLang = 'or' | 'hi' | 'en';
export type Tri = { or: string; hi: string; en: string };
export const pick = (lang: PalmLang, t: Tri) => (lang === 'or' ? t.or : lang === 'hi' ? t.hi : t.en);

/** Numbers in the digits of the language. */
export const palmDigits = (lang: PalmLang, x: number | string): string =>
  lang === 'en' ? String(x) : String(x).replace(/[0-9]/g, d => (lang === 'or' ? '୦୧୨୩୪୫୬୭୮୯' : '०१२३४५६७८९')[Number(d)]);

export type PalmSourceId = 'bs' | 'garuda' | 'cheiro' | 'app';

export interface PalmSourceBook {
  id: PalmSourceId;
  name: Tri;
  detail: Tri;
}

export const PALM_BOOKS: PalmSourceBook[] = [
  {
    id: 'bs',
    name: { or: 'ବୃହତ୍ ସଂହିତା (ବରାହମିହିର)', hi: 'बृहत् संहिता (वराहमिहिर)', en: 'Brihat Samhita (Varahamihira)' },
    detail: {
      or: 'ଅଧ୍ୟାୟ ୬୮, ୬୯ ଓ ୭୦ · ଇଂରାଜୀ ଅନୁବାଦ: ଏନ୍. ଚିଦମ୍ବରମ୍ ଆୟର୍ (୧୮୮୪)',
      hi: 'अध्याय ६८, ६९ और ७० · अंग्रेज़ी अनुवाद: एन. चिदंबरम अय्यर (१८८४)',
      en: 'Chapters 68, 69 and 70 · English translation: N. Chidambaram Iyer (1884)',
    },
  },
  {
    id: 'garuda',
    name: { or: 'ଗରୁଡ଼ ପୁରାଣ', hi: 'गरुड़ पुराण', en: 'Garuda Purana' },
    detail: {
      or: 'ଅଧ୍ୟାୟ ୬୩ ରୁ ୬୫ (ସମୁଦ୍ରଙ୍କ କହିବା ଲକ୍ଷଣ) · ଇଂରାଜୀ ଅନୁବାଦ: ମନ୍ମଥ ନାଥ ଦତ୍ତ (୧୯୦୮), ପୃଷ୍ଠା ୧୬୨-୧୭୦',
      hi: 'अध्याय ६३ से ६५ (समुद्र के बताए लक्षण) · अंग्रेज़ी अनुवाद: मन्मथ नाथ दत्त (१९०८), पृष्ठ १६२-१७०',
      en: 'Chapters 63 to 65 (features as told by Samudra) · English translation: Manmatha Nath Dutt (1908), pages 162-170',
    },
  },
  {
    id: 'cheiro',
    name: { or: 'କାଇରୋ: “Palmistry for All”', hi: 'कीरो: “Palmistry for All”', en: 'Cheiro: “Palmistry for All”' },
    detail: {
      or: '୧୯୧୬ ର ପଶ୍ଚିମୀ ହସ୍ତରେଖା ପୁସ୍ତକ · ରେଖା, ପର୍ବତ, ଆଙ୍ଗୁଠି ଓ ରେଖା ଉପର ଚିହ୍ନର ଅର୍ଥ ଏଠାରୁ',
      hi: '१९१६ की पश्चिमी हस्तरेखा पुस्तक · रेखाओं, पर्वतों, उँगलियों और रेखा पर बने निशानों के अर्थ यहीं से',
      en: 'Western palmistry book of 1916 · meanings of the lines, mounts, fingers and the marks on them',
    },
  },
  {
    id: 'app',
    name: { or: 'ଦିବ୍ୟଜ୍ୟୋତି ଆପ୍‌ର ମାପ', hi: 'दिव्यज्योति ऐप का माप', en: 'Measured by the DivyaJyoti app' },
    detail: {
      or: 'ଫଟୋରୁ ରେଖାର ଲମ୍ବ, ଗଭୀରତା ଓ ହାତର ଅନୁପାତ। ଏହା କୌଣସି ଗ୍ରନ୍ଥର କଥା ନୁହେଁ।',
      hi: 'फोटो से रेखा की लंबाई, गहराई और हाथ का अनुपात। यह किसी ग्रंथ की बात नहीं है।',
      en: 'Line length, depth and hand proportions from the photo. This is not from any book.',
    },
  },
];

export interface PalmRef {
  src: PalmSourceId;
  where: Tri;
}

export const cheiro = (part: 1 | 2, ch: string, title: string): PalmRef => ({
  src: 'cheiro',
  where: {
    or: `ଭାଗ ${part === 1 ? '୧' : '୨'}, ଅଧ୍ୟାୟ ${ch} · ${title}`,
    hi: `भाग ${palmDigits('hi', part)}, अध्याय ${ch} · ${title}`,
    en: `Part ${part === 1 ? 'I' : 'II'}, ch. ${ch} · ${title}`,
  },
});

export const bs = (verses: string): PalmRef => ({
  src: 'bs',
  where: { or: `ଶ୍ଳୋକ ${palmDigits('or', verses)}`, hi: `श्लोक ${palmDigits('hi', verses)}`, en: `verse ${verses}` },
});

/** Garuda Purana (tr. Dutt 1908): chapter and page of the printed book. */
export const gp = (ch: string, page: string): PalmRef => ({
  src: 'garuda',
  where: { or: `ଅଧ୍ୟାୟ ${palmDigits('or', ch)}, ପୃଷ୍ଠା ${palmDigits('or', page)}`, hi: `अध्याय ${palmDigits('hi', ch)}, पृष्ठ ${palmDigits('hi', page)}`, en: `ch. ${ch}, page ${page}` },
});

/** Cheiro's own "Rules for rapid observation" in front of the American edition. */
export const CHEIRO_RULES: PalmRef = {
  src: 'cheiro',
  where: { or: 'ଭୂମିକା: ଶୀଘ୍ର ଦେଖିବାର ନିୟମ', hi: 'भूमिका: झट देखने के नियम', en: 'Preface: rules for rapid observation' },
};

/** The same without the chapter's title, for narrow places such as the PDF. */
export const refShort = (lang: PalmLang, ref: PalmRef): string => refLabel(lang, { ...ref, where: { or: ref.where.or.split(' · ')[0], hi: ref.where.hi.split(' · ')[0], en: ref.where.en.split(' · ')[0] } });

/** Short line of the book and place, e.g. "Cheiro · Part I, ch. II · …". */
export function refLabel(lang: PalmLang, ref: PalmRef): string {
  const book = PALM_BOOKS.find(b => b.id === ref.src);
  const short =
    ref.src === 'cheiro'
      ? pick(lang, { or: 'କାଇରୋ (୧୯୧୬)', hi: 'कीरो (१९१६)', en: 'Cheiro (1916)' })
      : ref.src === 'bs'
      ? pick(lang, { or: 'ବୃହତ୍ ସଂହିତା', hi: 'बृहत् संहिता', en: 'Brihat Samhita' })
      : ref.src === 'garuda'
      ? pick(lang, { or: 'ଗରୁଡ଼ ପୁରାଣ', hi: 'गरुड़ पुराण', en: 'Garuda Purana' })
      : book
      ? pick(lang, book.name)
      : '';
  return `${short} · ${pick(lang, ref.where)}`;
}

// ---------------------------------------------------------------- lines

export const LINE_NAME: Record<RekhaKey, Tri> = {
  ayu: { or: 'ଜୀବନ ରେଖା', hi: 'जीवन रेखा', en: 'Life line' },
  buddhi: { or: 'ମସ୍ତିଷ୍କ ରେଖା', hi: 'मस्तिष्क रेखा', en: 'Head line' },
  hridaya: { or: 'ହୃଦୟ ରେଖା', hi: 'हृदय रेखा', en: 'Heart line' },
  bhagya: { or: 'ଭାଗ୍ୟ ରେଖା', hi: 'भाग्य रेखा', en: 'Fate line' },
  surya: { or: 'ସୂର୍ଯ୍ୟ ରେଖା', hi: 'सूर्य रेखा', en: 'Sun line' },
  vivaha: { or: 'ବିବାହ ରେଖା', hi: 'विवाह रेखा', en: 'Marriage lines' },
  swasthya: { or: 'ବୁଧ ରେଖା', hi: 'बुध रेखा', en: 'Mercury line' },
};

export const LINE_WHERE: Record<RekhaKey, Tri> = {
  ayu: { or: 'ବୁଢ଼ା ଆଙ୍ଗୁଠିର ମୂଳକୁ ଘେରି', hi: 'अँगूठे की जड़ को घेरती हुई', en: 'round the base of the thumb' },
  buddhi: { or: 'ହାତର ମଝିରେ ଆଡ଼କୁ', hi: 'हथेली के बीच से आड़ी', en: 'across the middle of the palm' },
  hridaya: { or: 'ଆଙ୍ଗୁଠି ତଳେ ଆଡ଼କୁ', hi: 'उँगलियों के नीचे आड़ी', en: 'across, just under the fingers' },
  bhagya: { or: 'ମଣିବନ୍ଧରୁ ମଧ୍ୟମା ଆଡ଼କୁ', hi: 'कलाई से मध्यमा की ओर', en: 'from the wrist towards the middle finger' },
  surya: { or: 'ଅନାମିକା ତଳକୁ', hi: 'अनामिका के नीचे', en: 'up to the ring finger' },
  vivaha: { or: 'କନିଷ୍ଠା ତଳେ ହାତର କଡ଼ରେ', hi: 'छोटी उँगली के नीचे, हथेली के किनारे', en: 'on the edge under the little finger' },
  swasthya: { or: 'କନିଷ୍ଠା ଆଡ଼କୁ ଉପରକୁ', hi: 'छोटी उँगली की ओर ऊपर', en: 'up towards the little finger' },
};

export interface LineTradition {
  /** What the book links the line with, as the book's view. */
  meaning: Tri;
  refs: PalmRef[];
  /** A book passage we leave out on purpose (age, illness…), said in one line. */
  leftOut?: Tri;
}

export const LINE_TRADITION: Record<RekhaKey, LineTradition> = {
  ayu: {
    meaning: {
      or: 'କାଇରୋ ଏହାକୁ ବ୍ୟକ୍ତିର ଶକ୍ତି ଓ ଜୀବନଧାରା ସହ ଯୋଡ଼ନ୍ତି।',
      hi: 'कीरो इसे व्यक्ति की ऊर्जा और जीवन-शैली से जोड़ते हैं।',
      en: 'Cheiro links it with a person’s energy and way of living.',
    },
    refs: [cheiro(1, 'III', 'The Line of Life')],
    leftOut: {
      or: 'ପୁରୁଣା ଗ୍ରନ୍ଥ ଏହି ରେଖାକୁ ଆୟୁ ସହ ଯୋଡ଼ନ୍ତି। ଏପରି କଥା ଆମେ ଦେଖାଉ ନାହିଁ।',
      hi: 'पुराने ग्रंथ इस रेखा को आयु से जोड़ते हैं। ऐसी बात हम नहीं दिखाते।',
      en: 'Old books tie this line to lifespan. We do not show that.',
    },
  },
  buddhi: {
    meaning: {
      or: 'କାଇରୋ ଏହାକୁ ଚିନ୍ତା କରିବା ଢଙ୍ଗ ଓ ମନ ସହ ଯୋଡ଼ନ୍ତି।',
      hi: 'कीरो इसे सोचने के ढंग और मन से जोड़ते हैं।',
      en: 'Cheiro links it with the way a person thinks.',
    },
    refs: [cheiro(1, 'II', 'The Line of Head')],
  },
  hridaya: {
    meaning: {
      or: 'କାଇରୋ ଏହାକୁ ଭାବନା ଓ ସ୍ନେହ ସହ ଯୋଡ଼ନ୍ତି।',
      hi: 'कीरो इसे भावनाओं और स्नेह से जोड़ते हैं।',
      en: 'Cheiro links it with feelings and affection.',
    },
    refs: [cheiro(1, 'VII', 'The Line of Heart')],
  },
  bhagya: {
    meaning: {
      or: 'କାଇରୋ ଏହାକୁ କାମ ଓ ଜୀବନର ଦିଗ ସହ ଯୋଡ଼ନ୍ତି। ବୃହତ୍ ସଂହିତା ମଣିବନ୍ଧରୁ ମଧ୍ୟମା ପର୍ଯ୍ୟନ୍ତ ରେଖାକୁ ରାଜସୀ ସୌଭାଗ୍ୟ ସହ ଯୋଡ଼େ।',
      hi: 'कीरो इसे काम-काज और जीवन की दिशा से जोड़ते हैं। बृहत् संहिता कलाई से मध्यमा तक जाने वाली रेखा को राजसी सौभाग्य से जोड़ती है।',
      en: 'Cheiro links it with work and the direction of life. Brihat Samhita links a line from the wrist to the middle finger with royal fortune.',
    },
    refs: [cheiro(1, 'V', 'The Line of Destiny'), bs('70.12')],
  },
  surya: {
    meaning: {
      or: 'କାଇରୋ ଏହାକୁ ସଫଳତା ଓ ନାମ ସହ ଯୋଡ଼ନ୍ତି। ପୁରୁଣା ଭାରତୀୟ ଗ୍ରନ୍ଥରେ ଏହି ରେଖା ନାହିଁ।',
      hi: 'कीरो इसे सफलता और नाम से जोड़ते हैं। पुराने भारतीय ग्रंथों में यह रेखा नहीं है।',
      en: 'Cheiro links it with success and name. This line is not in the old Indian books.',
    },
    refs: [cheiro(1, 'VI', 'The Line of the Sun')],
  },
  vivaha: {
    meaning: {
      or: 'କାଇରୋ ଏହାକୁ ବିବାହ ଓ ଗଭୀର ସମ୍ପର୍କର ସଙ୍କେତ ବୋଲି କହନ୍ତି। କେବେ ହେବ, ତାହା ଆମେ କହୁ ନାହିଁ।',
      hi: 'कीरो इन्हें विवाह और गहरे रिश्तों के संकेत कहते हैं। कब होगा, यह हम नहीं बताते।',
      en: 'Cheiro calls these signs of marriage and close bonds. We do not say when.',
    },
    refs: [cheiro(1, 'VIII', 'Signs Relating to Marriage')],
  },
  swasthya: {
    meaning: {
      or: 'ଏହା ପଶ୍ଚିମୀ ହସ୍ତରେଖାର ରେଖା। ପୁରୁଣା ଭାରତୀୟ ଗ୍ରନ୍ଥରେ ନାହିଁ।',
      hi: 'यह पश्चिमी हस्तरेखा की रेखा है। पुराने भारतीय ग्रंथों में नहीं है।',
      en: 'This is a line of Western palmistry. It is not in the old Indian books.',
    },
    refs: [cheiro(1, 'X', 'The Line of Health')],
    leftOut: {
      or: 'କାଇରୋ ଏହାକୁ ସ୍ୱାସ୍ଥ୍ୟ ସହ ଯୋଡ଼ନ୍ତି। ସ୍ୱାସ୍ଥ୍ୟ ବିଷୟରେ ଆମେ କିଛି କହୁ ନାହିଁ।',
      hi: 'कीरो इसे स्वास्थ्य से जोड़ते हैं। स्वास्थ्य के बारे में हम कुछ नहीं बताते।',
      en: 'Cheiro ties it to health. We say nothing about health.',
    },
  },
};

/** How books read a clear or a faint line in general (Cheiro, Part I ch. XVII). */
export const LINE_QUALITY_NOTE: { text: Tri; ref: PalmRef } = {
  text: {
    or: 'ପୁସ୍ତକ ସ୍ପଷ୍ଟ ଓ ଗଭୀର ରେଖାକୁ ସେହି ଗୁଣର ଦୃଢ଼ତା, ହାଲୁକା ବା ଭଙ୍ଗା ରେଖାକୁ ଦୁର୍ବଳତା ବା ପରିବର୍ତ୍ତନ ବୋଲି ପଢ଼େ।',
    hi: 'किताबें साफ़ और गहरी रेखा को उस गुण की मज़बूती, हल्की या टूटी रेखा को कमज़ोरी या बदलाव मानती हैं।',
    en: 'Books read a clear, deep line as that quality being strong, and a faint or broken one as weaker or changing.',
  },
  ref: cheiro(1, 'XVII', 'Different Classes of Lines'),
};

// ---------------------------------------------------------------- mounts

export const MOUNT_NAME: Record<ParvatKey, Tri> = {
  guru: { or: 'ଗୁରୁ ପର୍ବତ', hi: 'गुरु पर्वत', en: 'Jupiter mount' },
  shani: { or: 'ଶନି ପର୍ବତ', hi: 'शनि पर्वत', en: 'Saturn mount' },
  surya: { or: 'ସୂର୍ଯ୍ୟ ପର୍ବତ', hi: 'सूर्य पर्वत', en: 'Sun mount' },
  budha: { or: 'ବୁଧ ପର୍ବତ', hi: 'बुध पर्वत', en: 'Mercury mount' },
  mangalPos: { or: 'ଉପର ମଙ୍ଗଳ', hi: 'ऊपरी मंगल', en: 'Upper Mars' },
  mangalNeg: { or: 'ତଳ ମଙ୍ଗଳ', hi: 'निचला मंगल', en: 'Lower Mars' },
  chandra: { or: 'ଚନ୍ଦ୍ର ପର୍ବତ', hi: 'चंद्र पर्वत', en: 'Moon mount' },
  shukra: { or: 'ଶୁକ୍ର ପର୍ବତ', hi: 'शुक्र पर्वत', en: 'Venus mount' },
  ketuRahu: { or: 'ହାତର ମଝି', hi: 'हथेली का बीच', en: 'Centre of the palm' },
};

export const MOUNT_WHERE: Record<ParvatKey, Tri> = {
  guru: { or: 'ତର୍ଜନୀ ତଳେ', hi: 'तर्जनी के नीचे', en: 'under the index finger' },
  shani: { or: 'ମଧ୍ୟମା ତଳେ', hi: 'मध्यमा के नीचे', en: 'under the middle finger' },
  surya: { or: 'ଅନାମିକା ତଳେ', hi: 'अनामिका के नीचे', en: 'under the ring finger' },
  budha: { or: 'କନିଷ୍ଠା ତଳେ', hi: 'छोटी उँगली के नीचे', en: 'under the little finger' },
  mangalPos: { or: 'ବୁଧ ପର୍ବତ ତଳେ କଡ଼ରେ', hi: 'बुध पर्वत के नीचे, किनारे पर', en: 'below the Mercury mount, on the edge' },
  mangalNeg: { or: 'ଅଙ୍ଗୁଠି ଉପରେ, ଗୁରୁ ତଳେ', hi: 'अँगूठे के ऊपर, गुरु के नीचे', en: 'above the thumb, below Jupiter' },
  chandra: { or: 'କନିଷ୍ଠା ପଟେ ତଳ କଡ଼ରେ', hi: 'छोटी उँगली की ओर, नीचे किनारे पर', en: 'low on the little-finger side' },
  shukra: { or: 'ଅଙ୍ଗୁଠି ମୂଳରେ', hi: 'अँगूठे की जड़ में', en: 'at the root of the thumb' },
  ketuRahu: { or: 'ପାପୁଲିର ମଝି', hi: 'हथेली का बीच वाला हिस्सा', en: 'the middle of the palm' },
};

export const MOUNT_TRADITION: Record<ParvatKey, { meaning: Tri; refs: PalmRef[] }> = {
  guru: {
    meaning: { or: 'ମହତ୍ତ୍ୱାକାଂକ୍ଷା ଓ ନେତୃତ୍ୱ ସହ ଯୋଡ଼ାଯାଏ।', hi: 'महत्वाकांक्षा और नेतृत्व से जोड़ा जाता है।', en: 'Linked with ambition and leading others.' },
    refs: [cheiro(2, 'VII', 'The Mount of Jupiter')],
  },
  shani: {
    meaning: { or: 'ଗମ୍ଭୀରତା ଓ ଏକାନ୍ତ ପ୍ରୀତି ସହ ଯୋଡ଼ାଯାଏ।', hi: 'गंभीरता और एकांत-प्रियता से जोड़ा जाता है।', en: 'Linked with seriousness and liking for solitude.' },
    refs: [cheiro(2, 'VIII', 'The Mount of Saturn')],
  },
  surya: {
    meaning: { or: 'କଳା ଓ ସଫଳତା ସହ ଯୋଡ଼ାଯାଏ।', hi: 'कला और सफलता से जोड़ा जाता है।', en: 'Linked with art and success.' },
    refs: [cheiro(2, 'IX', 'The Mount of the Sun')],
  },
  budha: {
    meaning: { or: 'ବ୍ୟବସାୟ, ବିଜ୍ଞାନ ଓ କହିବା କଳା ସହ ଯୋଡ଼ାଯାଏ।', hi: 'व्यापार, विज्ञान और बोलने की कला से जोड़ा जाता है।', en: 'Linked with trade, science and skill with words.' },
    refs: [cheiro(2, 'X', 'The Mount of Mercury')],
  },
  mangalPos: {
    meaning: { or: 'ସହିବା ଶକ୍ତି ଓ ଧୈର୍ଯ୍ୟ ସହ ଯୋଡ଼ାଯାଏ।', hi: 'सहने की शक्ति और धैर्य से जोड़ा जाता है।', en: 'Linked with endurance and patience.' },
    refs: [cheiro(2, 'VI', 'The Mount of Mars')],
  },
  mangalNeg: {
    meaning: { or: 'ସାହସ ସହ ଯୋଡ଼ାଯାଏ।', hi: 'साहस से जोड़ा जाता है।', en: 'Linked with courage.' },
    refs: [cheiro(2, 'VI', 'The Mount of Mars')],
  },
  chandra: {
    meaning: { or: 'କଳ୍ପନା ସହ ଯୋଡ଼ାଯାଏ।', hi: 'कल्पना-शक्ति से जोड़ा जाता है।', en: 'Linked with imagination.' },
    refs: [cheiro(2, 'XI', 'The Mount of the Moon')],
  },
  shukra: {
    meaning: { or: 'ସ୍ନେହ ଓ ଦୟା ସହ ଯୋଡ଼ାଯାଏ।', hi: 'प्रेम और सहानुभूति से जोड़ा जाता है।', en: 'Linked with love and sympathy.' },
    refs: [cheiro(2, 'XII', 'The Mount of Venus')],
  },
  ketuRahu: {
    meaning: {
      or: 'ପାପୁଲିର ମଝି ଗଭୀର କି ଉଠା, ତାହାର ଅର୍ଥ ବୃହତ୍ ସଂହିତାରେ ଅଛି।',
      hi: 'हथेली का बीच गहरा है या उठा हुआ, इसका अर्थ बृहत् संहिता में है।',
      en: 'Brihat Samhita says what a hollow or a high palm means.',
    },
    refs: [bs('68.39')],
  },
};

export const MOUNT_LEVEL_NOTE: { text: Tri; ref: PalmRef } = {
  text: {
    or: 'ଉଠା ପର୍ବତକୁ ସେହି ଗୁଣ ବେଶି, ସମତଳକୁ କମ୍ ବୋଲି ପଢ଼ାଯାଏ।',
    hi: 'उभरे पर्वत को उस गुण का ज़्यादा होना, सपाट को कम होना माना जाता है।',
    en: 'A raised mount is read as more of that quality, a flat one as less.',
  },
  ref: cheiro(2, 'V', 'The Mounts of the Hand'),
};

// ---------------------------------------------------------------- shape of the hand

/** The app's names for the measured length : width ratio of the hand (palm + fingers). */
export const HASTA_SHAPE: Record<HastaType, { name: Tri; shape: Tri }> = {
  jala: {
    name: { or: 'ଜଳ ପ୍ରକାର', hi: 'जल प्रकार', en: 'Water type' },
    shape: { or: 'ହାତ ବହୁତ ଲମ୍ବା ଓ ପତଳା', hi: 'हाथ बहुत लंबा और पतला', en: 'hand very long and narrow' },
  },
  vayu: {
    name: { or: 'ବାୟୁ ପ୍ରକାର', hi: 'वायु प्रकार', en: 'Air type' },
    shape: { or: 'ହାତ ଲମ୍ବା', hi: 'हाथ लंबा', en: 'hand long' },
  },
  agni: {
    name: { or: 'ଅଗ୍ନି ପ୍ରକାର', hi: 'अग्नि प्रकार', en: 'Fire type' },
    shape: { or: 'ଲମ୍ବ ଓ ଓସାର ମଧ୍ୟମ', hi: 'लंबाई-चौड़ाई मध्यम', en: 'length and width medium' },
  },
  prithvi: {
    name: { or: 'ପୃଥ୍ୱୀ ପ୍ରକାର', hi: 'पृथ्वी प्रकार', en: 'Earth type' },
    shape: { or: 'ହାତ ଓସାରିଆ', hi: 'हाथ चौड़ा', en: 'hand broad' },
  },
  akasha: {
    name: { or: 'ଜଣା ପଡ଼ିଲା ନାହିଁ', hi: 'पता नहीं चला', en: 'Not known' },
    shape: { or: 'ଫଟୋରୁ ନାପି ହେଲା ନାହିଁ', hi: 'फोटो से नापा नहीं जा सका', en: 'could not be measured from the photo' },
  },
};

export const HASTA_NOTE: Tri = {
  or: 'ଏହି ତତ୍ତ୍ୱର ନାମ ଆପ୍ ନିଜେ ଦେଇଛି, ହାତର ଲମ୍ବ ଓ ଓସାରର ଅନୁପାତରୁ। ପୁରୁଣା ଭାରତୀୟ ଗ୍ରନ୍ଥରେ ଏହି ବିଭାଜନ ନାହିଁ। କାଇରୋ ସାତ ପ୍ରକାର ହାତ ଗଣନ୍ତି।',
  hi: 'तत्वों के ये नाम ऐप ने खुद दिए हैं, हाथ की लंबाई और चौड़ाई के अनुपात से। पुराने भारतीय ग्रंथों में यह बाँट नहीं है। कीरो हाथ के सात प्रकार गिनते हैं।',
  en: 'These element names are the app’s own, given from the hand’s length to width ratio. The old Indian books have no such grouping. Cheiro counts seven types of hand.',
};
export const HASTA_REF: PalmRef = cheiro(2, 'I', 'The Shape of the Hands');
export const THUMB_REF: PalmRef = cheiro(2, 'II', 'The Thumb');
export const FINGERS_REF: PalmRef = cheiro(2, 'III', 'The Fingers');
export const MARKS_REFS: PalmRef[] = [
  cheiro(1, 'XV', 'The Island, the Circle, the Spot and the Grille'),
  cheiro(1, 'XVI', 'The Star, the Cross, the Square'),
];

export const THUMB_MEANING: Tri = {
  or: 'କାଇରୋ ବୁଢ଼ା ଆଙ୍ଗୁଠିକୁ ଇଚ୍ଛାଶକ୍ତି ସହ ଯୋଡ଼ନ୍ତି।',
  hi: 'कीरो अँगूठे को इच्छा-शक्ति से जोड़ते हैं।',
  en: 'Cheiro links the thumb with will power.',
};

export const FLEX_LABEL: Record<'flexible' | 'medium' | 'stiff', Tri> = {
  flexible: { or: 'ପଛକୁ ସହଜରେ ବଙ୍କା ହୁଏ', hi: 'पीछे की ओर आसानी से मुड़ता है', en: 'bends back easily' },
  medium: { or: 'ମଧ୍ୟମ', hi: 'मध्यम', en: 'medium' },
  stiff: { or: 'ସିଧା ଓ ଦୃଢ଼', hi: 'सीधा और कड़ा', en: 'straight and firm' },
};

export const TIP_LABEL: Record<'pointed' | 'conic' | 'square' | 'spatulate' | 'mixed', Tri> = {
  pointed: { or: 'ସରୁ', hi: 'नुकीले', en: 'pointed' },
  conic: { or: 'ଗୋଲାକାର', hi: 'गोल', en: 'rounded (conic)' },
  square: { or: 'ଚାରିକୋଣିଆ', hi: 'चौकोर', en: 'square' },
  spatulate: { or: 'ଚେପଟା', hi: 'चपटे', en: 'spatulate' },
  mixed: { or: 'ମିଶ୍ରିତ', hi: 'मिले-जुले', en: 'mixed' },
};

export const KNOT_LABEL: Record<'smooth' | 'knotted' | 'mixed', Tri> = {
  smooth: { or: 'ଗଣ୍ଠି ସମତଳ', hi: 'जोड़ सपाट', en: 'smooth joints' },
  knotted: { or: 'ଗଣ୍ଠି ଉଠା', hi: 'जोड़ उभरे', en: 'knotted joints' },
  mixed: { or: 'ମିଶ୍ରିତ', hi: 'मिले-जुले', en: 'mixed' },
};

// ---------------------------------------------------------------- marks

export const MARK_NAME: Record<string, Tri> = {
  cross: { or: 'କ୍ରସ୍ (+)', hi: 'क्रॉस (+)', en: 'Cross (+)' },
  star: { or: 'ତାରା', hi: 'तारा', en: 'Star' },
  island: { or: 'ଦ୍ୱୀପ', hi: 'द्वीप', en: 'Island' },
  triangle: { or: 'ତ୍ରିଭୁଜ', hi: 'त्रिकोण', en: 'Triangle' },
  square: { or: 'ଚତୁର୍ଭୁଜ', hi: 'चौकोर', en: 'Square' },
  dot: { or: 'ବିନ୍ଦୁ', hi: 'बिंदु', en: 'Dot' },
  chain: { or: 'ଶିକୁଳି', hi: 'ज़ंजीर', en: 'Chain' },
  fork: { or: 'ଦୁଇ ଫାଙ୍କ', hi: 'दो-शाखा', en: 'Fork' },
};

/** One line for the card. */
export const PALM_SOURCES_LINE: Tri = { or: 'ଅର୍ଥର ଗ୍ରନ୍ଥ: ବୃହତ୍ ସଂହିତା · ଗରୁଡ଼ ପୁରାଣ · କାଇରୋ (୧୯୧୬)', hi: 'अर्थ के ग्रंथ: बृहत् संहिता · गरुड़ पुराण · कीरो (१९१६)', en: 'Meanings from: Brihat Samhita · Garuda Purana · Cheiro (1916)' };

/** What stands in these books and is not shown, said openly. */
export const PALM_LEFT_OUT: Tri = {
  or: 'ଏହି ପୁସ୍ତକମାନଙ୍କରେ ଆୟୁ, ରୋଗ, ମୃତ୍ୟୁ, ଦୁର୍ଘଟଣା, ସନ୍ତାନ, ଗରିବୀ ଓ କାହାର ଚରିତ୍ର ବିଷୟରେ କଟୁ କଥା ମଧ୍ୟ ଅଛି। ତାହା ଆମେ ଜାଣିଶୁଣି ଦେଖାଉ ନାହିଁ।',
  hi: 'इन किताबों में आयु, बीमारी, मृत्यु, दुर्घटना, संतान, गरीबी और किसी के चरित्र पर कड़वी बातें भी हैं। उन्हें हम जान-बूझकर नहीं दिखाते।',
  en: 'These books also speak of lifespan, illness, death, accidents, children and poverty, and have hard words about people’s character. We leave those out on purpose.',
};

/** Said above the meanings: whose words they are. */
export const PALM_BOOK_VOICE: Tri = {
  or: 'ଏହା ପୁରୁଣା ପୁସ୍ତକର କଥା, ସହଜ ଭାଷାରେ। ପ୍ରତି କଥା ତଳେ ପୁସ୍ତକ ଓ ସ୍ଥାନ ଲେଖା ଅଛି।',
  hi: 'यह पुरानी किताबों की बात है, आसान शब्दों में। हर बात के नीचे किताब और जगह लिखी है।',
  en: 'This is what old books say, in simple words. The book and the place stand under each line.',
};

// ---------------------------------------------------------------- notice

export const PALM_NOTICE: Tri[] = [
  {
    or: 'ହସ୍ତରେଖା ଏକ ପୁରୁଣା ପରମ୍ପରା। ବିଜ୍ଞାନ ଏହାକୁ ପ୍ରମାଣିତ କରିନାହିଁ।',
    hi: 'हस्तरेखा एक पुरानी परंपरा है। विज्ञान ने इसे साबित नहीं किया है।',
    en: 'Palm reading is an old tradition. Science has not proven it.',
  },
  {
    or: 'ଏହାକୁ ଜାଣିବା ଓ ଆଗ୍ରହ ପାଇଁ ପଢ଼ନ୍ତୁ। କେବଳ ଏହା ଉପରେ ସ୍ୱାସ୍ଥ୍ୟ, ଟଙ୍କା, ପଢ଼ା ବା ବିବାହର ବଡ଼ ନିଷ୍ପତ୍ତି ନିଅନ୍ତୁ ନାହିଁ।',
    hi: 'इसे जानकारी और रुचि के लिए पढ़ें। सिर्फ़ इसके भरोसे सेहत, पैसा, पढ़ाई या शादी के बड़े फ़ैसले न लें।',
    en: 'Read it for interest. Do not make big decisions about health, money, studies or marriage on it alone.',
  },
  {
    or: 'ସ୍ୱାସ୍ଥ୍ୟ ପାଇଁ ଡାକ୍ତରଙ୍କୁ, ଅନ୍ୟ କଥା ପାଇଁ ବିଶେଷଜ୍ଞଙ୍କୁ ପଚାରନ୍ତୁ।',
    hi: 'सेहत के लिए डॉक्टर से, बाकी बातों के लिए जानकार से बात करें।',
    en: 'For health talk to a doctor, for anything else to an expert.',
  },
];

export const PALM_NEVER: Tri[] = [
  { or: 'ଆୟୁ, ରୋଗ ବା ମୃତ୍ୟୁର କଥା', hi: 'आयु, बीमारी या मृत्यु की बात', en: 'Lifespan, illness or death' },
  { or: '“୧୦୦% ଠିକ୍” ବା “ନିଶ୍ଚୟ ହେବ”', hi: '“१००% सही” या “पक्का होगा”', en: '“100% accurate” or “this will surely happen”' },
  { or: 'ଗ୍ରନ୍ଥରେ ନ ଥିବା କୌଣସି କଥା', hi: 'ग्रंथ में न लिखी कोई बात', en: 'Anything that is not in the books' },
];

export const PALM_PHOTO_NOTE: Tri = {
  or: 'ଆପଣଙ୍କ ଫଟୋ ଏହି ଫୋନରେ ହିଁ ରହେ, କୁଆଡ଼େ ପଠାଯାଏ ନାହିଁ। ଚାହିଁଲେ ପୁରୁଣା ପଢ଼ା ସହ ଡିଲିଟ୍ କରନ୍ତୁ।',
  hi: 'आपकी फोटो इसी फोन पर रहती है, कहीं भेजी नहीं जाती। चाहें तो पुरानी पढ़ाई के साथ मिटा दें।',
  en: 'Your photo stays on this phone and is sent nowhere. You can delete it with your old readings.',
};
